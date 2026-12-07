/**
 * XTRIKE Persistent Resumable Scan Job Queue Store
 *
 * Persists assessment job metadata, incremental checkpoint cursors, pause/resume/cancel state,
 * cumulative multi-batch findings, and full `ScanExecutionLedger` payloads in
 * `os.tmpdir()/xtrike-scan-jobs/` (plus optional Vercel Blob JSON artifact mirror when
 * `BLOB_READ_WRITE_TOKEN` is configured) so large-codebase assessments are genuinely
 * resumable across invocations, retryable, and non-blocking.
 */

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { get, put } from "@vercel/blob";
import { send as sendQueueMessage } from "@vercel/queue";
import {
  evaluateAssessmentCompletionGate,
  type ExecutionCategory,
  type ScanExecutionLedger,
} from "@/lib/scan-execution-ledger";
import type { SASTFinding } from "@/types/sast";
import {
  normalizeExecutionCategory,
  runScanAssessmentPipeline,
  type ScanAssessmentRequest,
  type ScanAssessmentResult,
} from "@/lib/scan-orchestrator";
import {
  getScanJobFromPostgres,
  isPostgresConfigured,
  listScanJobsFromPostgres,
  recordQueueEventInPostgres,
  upsertScanJobInPostgres,
} from "@/lib/postgres-store";

export type PersistentJobStatus =
  | "QUEUED"
  | "RUNNING"
  | "PAUSED"
  | "COMPLETED"
  | "PARTIAL_ASSESSMENT"
  | "INCOMPLETE_ACQUISITION"
  | "INSUFFICIENT_SOURCE_COVERAGE"
  | "NO_ELIGIBLE_SOURCE_FILES"
  | "NOT_AUTHORIZED"
  | "FAILED"
  | "CANCELLED";

export interface ScanJobCheckpoint {
  stage: string;
  timestampIso: string;
  detail: string;
}

export interface ScanJobProgressTelemetry {
  phase: string;
  pct: number;
  filesDiscovered: number;
  filesEligible: number;
  filesAcquired: number;
  filesAnalyzed: number;
  filesExcluded: number;
  filesFailed: number;
  filesPending: number;
  cursorOffset: number;
  batchLimit: number;
  currentBatchNumber: number;
  elapsedMs: number;
  retries: number;
}

export interface PersistentScanJob {
  jobId: string;
  createdAtIso: string;
  updatedAtIso: string;
  startedAtIso?: string;
  completedAtIso?: string;
  status: PersistentJobStatus;
  executionCategory: ExecutionCategory;
  persistenceMode: "neon-postgres+vercel-blob" | "neon-postgres" | "vercel-blob" | "filesystem-tmp";
  blobUrl?: string;
  queueMessageId?: string;
  request: ScanAssessmentRequest;
  attempts: number;
  checkpoints: ScanJobCheckpoint[];
  progress: ScanJobProgressTelemetry;
  error?: string;
  executionLedger?: ScanExecutionLedger;
  resultSummary?: {
    sessionId?: string;
    totalFindings: number;
    osvVulnerabilitiesFound: number;
    filesAnalyzed: number;
    totalEligibleFiles: number;
    linesScanned: number;
    durationSeconds?: number;
  };
  fullResult?: ScanAssessmentResult;
}

const JOB_STORE_DIR = path.join(os.tmpdir(), "xtrike-scan-jobs");
const runningJobs = new Map<string, Promise<PersistentScanJob>>();

function ensureJobStoreDir(): void {
  fs.mkdirSync(JOB_STORE_DIR, { recursive: true });
}

function safeJobFilePath(jobId: string): string {
  if (!/^[A-Za-z0-9_-]{4,80}$/.test(jobId)) {
    throw new Error("Invalid scan jobId format.");
  }
  const baseDir = path.resolve(JOB_STORE_DIR);
  const resolved = path.resolve(baseDir, `${jobId}.json`);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new Error("Blocked invalid job store path.");
  }
  return resolved;
}

function isTerminalStatus(status: PersistentJobStatus): boolean {
  return (
    status === "COMPLETED" ||
    status === "PARTIAL_ASSESSMENT" ||
    status === "INCOMPLETE_ACQUISITION" ||
    status === "INSUFFICIENT_SOURCE_COVERAGE" ||
    status === "NO_ELIGIBLE_SOURCE_FILES" ||
    status === "NOT_AUTHORIZED" ||
    status === "FAILED" ||
    status === "CANCELLED"
  );
}

function deduplicateFindings(existing: SASTFinding[], incoming: SASTFinding[]): SASTFinding[] {
  const seen = new Map<string, SASTFinding>();
  for (const item of [...existing, ...incoming]) {
    const fp = `${item.sinkId || item.cwe || ""}::${item.file || ""}::${item.line || 0}::${(item.title || "").slice(0, 60)}`;
    if (!seen.has(fp)) {
      seen.set(fp, item);
    } else {
      const prev = seen.get(fp)!;
      const mergedEngines = Array.from(new Set([...(prev.engines || []), ...(item.engines || [])]));
      seen.set(fp, {
        ...prev,
        engines: mergedEngines.length > 0 ? mergedEngines : prev.engines,
        deduplicatedCount: (prev.deduplicatedCount || 1) + 1,
      });
    }
  }
  return Array.from(seen.values());
}

function determinePersistenceMode(): PersistentScanJob["persistenceMode"] {
  const hasPg = isPostgresConfigured();
  const hasBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
  if (hasPg && hasBlob) return "neon-postgres+vercel-blob";
  if (hasPg) return "neon-postgres";
  if (hasBlob) return "vercel-blob";
  return "filesystem-tmp";
}

async function mirrorJobToVercelBlobIfConfigured(job: PersistentScanJob): Promise<string | undefined> {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!token) return undefined;
  try {
    const blob = await put(`xtrike-jobs/${encodeURIComponent(job.jobId)}.json`, JSON.stringify(job), {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });
    return blob?.url;
  } catch {
    return undefined;
  }
}

export async function publishScanJobStepToQueue(job: PersistentScanJob): Promise<string | undefined> {
  if (!(process.env.VERCEL || process.env.VERCEL_OIDC_TOKEN)) return undefined;
  try {
    const res = await sendQueueMessage(
      "xtrike-scans",
      {
        jobId: job.jobId,
        action: "step",
        batchLimit: job.progress.batchLimit,
        cursorOffset: job.progress.cursorOffset,
      },
      { idempotencyKey: `${job.jobId}-b${job.progress.currentBatchNumber}-${job.progress.cursorOffset}` }
    );
    const messageId = res.messageId ?? undefined;
    await recordQueueEventInPostgres({
      jobId: job.jobId,
      topic: "xtrike-scans",
      messageId,
      status: "PUBLISHED",
      detail: `Batch offset=${job.progress.cursorOffset}`,
    });
    return messageId;
  } catch {
    return undefined;
  }
}

async function hydrateJobFromVercelBlobIfMissingFullResult(
  job: PersistentScanJob
): Promise<PersistentScanJob> {
  if (job.fullResult || !job.blobUrl || !process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    return job;
  }
  try {
    const res = await get(job.blobUrl, { access: "private", useCache: false });
    if (res && res.statusCode === 200 && res.stream) {
      const text = await new Response(res.stream).text();
      const parsed = JSON.parse(text) as PersistentScanJob;
      if (parsed?.fullResult) {
        return { ...job, fullResult: parsed.fullResult };
      }
    }
  } catch {
    // non-fatal fallback if blob unavailable
  }
  return job;
}

export function saveScanJobLocal(job: PersistentScanJob): void {
  ensureJobStoreDir();
  const fp = safeJobFilePath(job.jobId);
  fs.writeFileSync(fp, JSON.stringify(job, null, 2), "utf8");
}

export async function saveScanJob(job: PersistentScanJob): Promise<void> {
  // Always persist large intermediate/final fullResult payloads to Private Vercel Blob
  // before compact Postgres JSONB persistence so stateless batch steps never lose history.
  if (job.fullResult && process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    const mirroredUrl = await mirrorJobToVercelBlobIfConfigured(job);
    if (mirroredUrl) {
      job.blobUrl = mirroredUrl;
      job.persistenceMode = determinePersistenceMode();
    }
  }
  saveScanJobLocal(job);
  if (isPostgresConfigured()) {
    await upsertScanJobInPostgres(job);
  }
}

export async function getScanJob(jobId: string): Promise<PersistentScanJob | null> {
  try {
    if (isPostgresConfigured()) {
      const rawPg = await getScanJobFromPostgres(jobId);
      if (rawPg) {
        const hydrated = await hydrateJobFromVercelBlobIfMissingFullResult(rawPg);
        saveScanJobLocal(hydrated);
        return hydrated;
      }
    }
    ensureJobStoreDir();
    const fp = safeJobFilePath(jobId);
    if (!fs.existsSync(fp)) return null;
    const raw = fs.readFileSync(fp, "utf8");
    return JSON.parse(raw) as PersistentScanJob;
  } catch {
    return null;
  }
}

export async function listScanJobs(limit = 30): Promise<PersistentScanJob[]> {
  if (isPostgresConfigured()) {
    const pgJobs = await listScanJobsFromPostgres(limit);
    if (pgJobs && pgJobs.length > 0) {
      return pgJobs;
    }
  }
  ensureJobStoreDir();
  const files = fs
    .readdirSync(JOB_STORE_DIR)
    .filter((f) => f.endsWith(".json"));
  const jobs: PersistentScanJob[] = [];
  for (const fn of files) {
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(JOB_STORE_DIR, fn), "utf8")) as PersistentScanJob;
      const { fullResult: _omit, ...summaryJob } = parsed;
      jobs.push(summaryJob);
    } catch {
      // skip corrupt job file
    }
  }
  return jobs
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso))
    .slice(0, limit);
}

export async function enqueueScanJob(request: ScanAssessmentRequest): Promise<PersistentScanJob> {
  const nowIso = new Date().toISOString();
  const jobId = `JOB-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const executionCategory = normalizeExecutionCategory({
    executionCategory: request.executionCategory,
    depthMode: request.depthMode,
  });

  const cleanRequest: ScanAssessmentRequest = {
    ...request,
    executionCategory,
    allowSyntheticSeedFallback:
      executionCategory === "SYNTHETIC_BENCHMARK"
        ? Boolean(request.allowSyntheticSeedFallback)
        : false,
  };

  const defaultBatchLimit =
    executionCategory === "RAPID_SECURITY_SCAN" || (cleanRequest.attachedFiles?.length ?? 0) > 0
      ? 0
      : cleanRequest.batchLimit && cleanRequest.batchLimit > 0
      ? cleanRequest.batchLimit
      : 220;

  const job: PersistentScanJob = {
    jobId,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    status: "QUEUED",
    executionCategory,
    persistenceMode: determinePersistenceMode(),
    request: cleanRequest,
    attempts: 0,
    progress: {
      phase: "QUEUED",
      pct: 0,
      filesDiscovered: 0,
      filesEligible: 0,
      filesAcquired: 0,
      filesAnalyzed: 0,
      filesExcluded: 0,
      filesFailed: 0,
      filesPending: 0,
      cursorOffset: cleanRequest.cursorOffset ?? 0,
      batchLimit: defaultBatchLimit,
      currentBatchNumber: 0,
      elapsedMs: 0,
      retries: 0,
    },
    checkpoints: [
      {
        stage: "QUEUED",
        timestampIso: nowIso,
        detail: `Queued ${executionCategory} job for ${cleanRequest.repoUrl || cleanRequest.localRootDir || "attached-workspace"} (batchLimit=${defaultBatchLimit || "full"})`,
      },
    ],
  };
  await saveScanJob(job);
  return job;
}

export async function pauseScanJob(jobId: string): Promise<PersistentScanJob | null> {
  const job = await getScanJob(jobId);
  if (!job) return null;
  if (job.status === "QUEUED" || job.status === "RUNNING") {
    const nowIso = new Date().toISOString();
    job.status = "PAUSED";
    job.updatedAtIso = nowIso;
    job.progress.phase = "PAUSED_AT_CHECKPOINT";
    job.checkpoints.push({
      stage: "PAUSED",
      timestampIso: nowIso,
      detail: `Paused by operator at cursorOffset=${job.progress.cursorOffset} (${job.progress.filesAnalyzed}/${job.progress.filesEligible || "?"} analyzed).`,
    });
    await saveScanJob(job);
  }
  return job;
}

export async function resumeScanJob(jobId: string): Promise<PersistentScanJob | null> {
  const job = await getScanJob(jobId);
  if (!job) return null;
  if (job.status === "PAUSED") {
    const nowIso = new Date().toISOString();
    job.status = "RUNNING";
    job.updatedAtIso = nowIso;
    job.progress.phase = "RESUMING_FROM_CHECKPOINT";
    job.checkpoints.push({
      stage: "RESUMED",
      timestampIso: nowIso,
      detail: `Resumed from cursorOffset=${job.progress.cursorOffset}.`,
    });
    await saveScanJob(job);
  }
  return job;
}

export async function cancelScanJob(jobId: string): Promise<PersistentScanJob | null> {
  const job = await getScanJob(jobId);
  if (!job) return null;
  if (!isTerminalStatus(job.status)) {
    const nowIso = new Date().toISOString();
    job.status = "CANCELLED";
    job.updatedAtIso = nowIso;
    job.completedAtIso = nowIso;
    job.progress.phase = "CANCELLED";
    job.checkpoints.push({
      stage: "CANCELLED",
      timestampIso: nowIso,
      detail: "Job cancelled by operator.",
    });
    await saveScanJob(job);
  }
  return job;
}

/**
 * Advances one checkpointed batch for `jobId`.
 * For multi-hundred/multi-thousand-file repositories, each invocation processes up to
 * `batchLimit` eligible files, merges findings/ledgers cumulatively, saves disk
 * checkpoint state, and returns `status: "RUNNING"` while `filesPending > 0`.
 * When `nextCursorOffset === null`, runs final gate reconciliation and finishes.
 */
export async function stepScanJob(jobId: string, batchLimitOverride?: number): Promise<PersistentScanJob> {
  const existingPromise = runningJobs.get(jobId);
  if (existingPromise) return existingPromise;

  const work = (async (): Promise<PersistentScanJob> => {
    const job = await getScanJob(jobId);
    if (!job) throw new Error(`Scan job '${jobId}' not found.`);
    if (job.status === "CANCELLED" || job.status === "PAUSED") return job;
    if (isTerminalStatus(job.status) && (job.progress?.filesPending ?? 0) === 0) {
      return job;
    }

    const stepStartMs = Date.now();
    const startIso = job.startedAtIso || new Date(stepStartMs).toISOString();
    const cursorOffset = job.progress?.cursorOffset ?? 0;
    const effectiveBatchLimit =
      typeof batchLimitOverride === "number" && batchLimitOverride >= 0
        ? batchLimitOverride
        : job.progress?.batchLimit ?? 0;

    job.status = "RUNNING";
    job.startedAtIso = startIso;
    job.updatedAtIso = new Date().toISOString();
    job.persistenceMode = determinePersistenceMode();
    job.attempts += 1;
    job.progress = {
      ...job.progress,
      phase:
        cursorOffset === 0
          ? "ACQUIRING_REPOSITORY_MANIFEST"
          : `RESUMING_BATCH_OFFSET_${cursorOffset}`,
      batchLimit: effectiveBatchLimit,
      currentBatchNumber: (job.progress?.currentBatchNumber || 0) + 1,
    };
    job.checkpoints.push({
      stage: `BATCH_${job.progress.currentBatchNumber}_START`,
      timestampIso: job.updatedAtIso,
      detail: `Started batch #${job.progress.currentBatchNumber} (cursorOffset=${cursorOffset}, batchLimit=${effectiveBatchLimit || "full"}).`,
    });
    await saveScanJob(job);

    try {
      const batchResult = await runScanAssessmentPipeline({
        ...job.request,
        executionCategory: job.executionCategory,
        allowSyntheticSeedFallback:
          job.executionCategory === "SYNTHETIC_BENCHMARK"
            ? Boolean(job.request.allowSyntheticSeedFallback)
            : false,
        cursorOffset,
        batchLimit: effectiveBatchLimit,
        startedAt: new Date(stepStartMs).toISOString(),
        maxWallClockMs:
          job.request.maxWallClockMs ??
          (job.executionCategory === "RAPID_SECURITY_SCAN" ? 25000 : 210000),
      });

      const refreshed = await getScanJob(jobId);
      if (refreshed?.status === "CANCELLED" || refreshed?.status === "PAUSED") {
        return refreshed;
      }

      const prevResult = job.fullResult;
      const mergedFindings = prevResult
        ? deduplicateFindings(prevResult.findings || [], batchResult.findings || [])
        : batchResult.findings || [];
      const mergedValidation = prevResult
        ? [...(prevResult.validationFindings || []), ...(batchResult.validationFindings || [])]
        : batchResult.validationFindings || [];
      const mergedLogs = prevResult
        ? [...(prevResult.logs || []), `--- Checkpoint Batch #${job.progress.currentBatchNumber} (offset=${cursorOffset}) ---`, ...(batchResult.logs || [])]
        : batchResult.logs || [];

      const priorAcquired = Math.max(
        prevResult?.executionLedger.filesAcquired || 0,
        cursorOffset > 0 ? job.progress?.filesAcquired || 0 : 0
      );
      const priorAnalyzed = Math.max(
        prevResult?.filesScanned || 0,
        cursorOffset > 0 ? job.progress?.filesAnalyzed || 0 : 0
      );
      const priorLines = Math.max(
        prevResult?.linesScanned || 0,
        cursorOffset > 0 ? job.resultSummary?.linesScanned || 0 : 0
      );

      const cumulativeAcquired = priorAcquired + batchResult.executionLedger.filesAcquired;
      const cumulativeParsed = Math.max(prevResult?.executionLedger.filesParsed || 0, priorAcquired) + batchResult.executionLedger.filesParsed;
      const cumulativeAnalyzed = priorAnalyzed + batchResult.filesScanned;
      const cumulativeFailed = (prevResult?.executionLedger.filesFailed || 0) + batchResult.executionLedger.filesFailed;
      const cumulativeTruncated = (prevResult?.executionLedger.filesTruncated || 0) + batchResult.executionLedger.filesTruncated;
      const cumulativeLines = priorLines + batchResult.linesScanned;
      const cumulativeRetries = (job.progress.retries || 0) + batchResult.executionLedger.retriesExecuted;

      const totalEligible = batchResult.executionLedger.totalEligibleFiles;
      const totalDiscovered = batchResult.executionLedger.totalFilesDiscovered;
      const excludedFiles = batchResult.executionLedger.excludedFiles;
      const nextCursor = batchResult.nextCursorOffset ?? null;
      const filesPending =
        nextCursor !== null
          ? Math.max(0, totalEligible - cumulativeAcquired)
          : 0;

      const endMs = Date.now();
      const endIso = new Date(endMs).toISOString();
      const totalElapsedMs = Math.max(1, endMs - Date.parse(startIso));
      const totalDurationSeconds = Number((totalElapsedMs / 1000).toFixed(3));

      // Evaluate completion gate strictly against cumulative multi-batch ledger once all batches finish
      const cumulativeGate = evaluateAssessmentCompletionGate({
        executionCategory: job.executionCategory,
        totalEligibleFiles: totalEligible,
        documentationOnlyFiles: batchResult.executionLedger.documentationOnlyFiles,
        filesAcquired: cumulativeAcquired,
        filesParsed: cumulativeParsed,
        filesAnalyzed: cumulativeAnalyzed,
        filesFailed: cumulativeFailed,
        filesTruncated: cumulativeTruncated,
        filesSkippedDueToCapOrBudget: nextCursor !== null ? filesPending : batchResult.executionLedger.filesSkippedDueToCapOrBudget,
        treeTruncated: batchResult.executionLedger.treeTruncated && nextCursor === null,
        syntheticFallbackUsed: batchResult.executionLedger.syntheticFallbackUsed,
        dastRequired: job.executionCategory === "AUTHORIZED_DAST" || Boolean(job.request.dastTargetUrl),
        dastExecuted: batchResult.executionLedger.dastExecuted,
        dastStatus: batchResult.executionLedger.dastStatus,
        runtimeRequired: job.executionCategory === "DEEP_SECURITY_ASSESSMENT" || job.executionCategory === "ISOLATED_RUNTIME_VALIDATION",
        runtimeJobsExecuted: batchResult.executionLedger.runtimeJobsExecuted,
      });

      const mergedLedger: ScanExecutionLedger = {
        ...batchResult.executionLedger,
        startedAtIso: startIso,
        completedAtIso: endIso,
        totalDurationMs: totalElapsedMs,
        filesAcquired: cumulativeAcquired,
        filesParsed: cumulativeParsed,
        filesAnalyzed: cumulativeAnalyzed,
        filesFailed: cumulativeFailed,
        filesTruncated: cumulativeTruncated,
        filesSkippedDueToCapOrBudget: nextCursor !== null ? filesPending : batchResult.executionLedger.filesSkippedDueToCapOrBudget,
        linesOfCodeAnalyzed: cumulativeLines,
        retriesExecuted: cumulativeRetries,
        completionStatus:
          nextCursor !== null
            ? "INCOMPLETE_ACQUISITION"
            : batchResult.completionStatus === "NOT_AUTHORIZED"
            ? "NOT_AUTHORIZED"
            : cumulativeGate.completionStatus,
        completionGatePassed:
          nextCursor !== null
            ? false
            : batchResult.completionStatus === "NOT_AUTHORIZED"
            ? false
            : cumulativeGate.completionGatePassed,
        completionGateFailures:
          nextCursor !== null
            ? [`Checkpoint batch ${job.progress.currentBatchNumber} finished; ${filesPending} eligible files pending resume.`]
            : batchResult.completionStatus === "NOT_AUTHORIZED"
            ? batchResult.completionGateFailures
            : cumulativeGate.completionGateFailures,
        acquisitionCoveragePercent:
          totalEligible > 0 ? Math.min(100, Math.round((cumulativeAcquired / totalEligible) * 100)) : cumulativeGate.acquisitionCoveragePercent,
      };

      const mergedResult: ScanAssessmentResult = {
        ...batchResult,
        startedAt: startIso,
        completedAt: endIso,
        durationSeconds: totalDurationSeconds,
        scannedAt: endIso,
        filesScanned: cumulativeAnalyzed,
        linesScanned: cumulativeLines,
        osvPackagesChecked: Math.max(prevResult?.osvPackagesChecked || 0, batchResult.osvPackagesChecked),
        osvVulnerabilitiesFound: Math.max(prevResult?.osvVulnerabilitiesFound || 0, batchResult.osvVulnerabilitiesFound),
        logs: mergedLogs,
        findings: mergedFindings,
        validationFindings: mergedValidation,
        executionLedger: mergedLedger,
        completionStatus: mergedLedger.completionStatus,
        completionGatePassed: mergedLedger.completionGatePassed,
        completionGateFailures: mergedLedger.completionGateFailures,
        nextCursorOffset: nextCursor,
      };

      const hasMoreBatches = nextCursor !== null && batchResult.completionStatus !== "NOT_AUTHORIZED" && filesPending > 0;
      const pct = hasMoreBatches
        ? Math.min(97, Math.max(2, Math.round((cumulativeAcquired / Math.max(1, totalEligible)) * 100)))
        : 100;

      job.updatedAtIso = endIso;
      job.executionLedger = mergedLedger;
      job.fullResult = mergedResult;
      job.resultSummary = {
        sessionId: mergedResult.sessionId,
        totalFindings: mergedFindings.length,
        osvVulnerabilitiesFound: mergedResult.osvVulnerabilitiesFound,
        filesAnalyzed: cumulativeAnalyzed,
        totalEligibleFiles: totalEligible,
        linesScanned: cumulativeLines,
        durationSeconds: totalDurationSeconds,
      };
      job.progress = {
        phase: hasMoreBatches
          ? `CHECKPOINT_READY_BATCH_${job.progress.currentBatchNumber}`
          : mergedLedger.completionStatus,
        pct,
        filesDiscovered: totalDiscovered,
        filesEligible: totalEligible,
        filesAcquired: cumulativeAcquired,
        filesAnalyzed: cumulativeAnalyzed,
        filesExcluded: excludedFiles,
        filesFailed: cumulativeFailed,
        filesPending,
        cursorOffset: nextCursor ?? totalEligible,
        batchLimit: effectiveBatchLimit,
        currentBatchNumber: job.progress.currentBatchNumber,
        elapsedMs: totalElapsedMs,
        retries: cumulativeRetries,
      };

      if (hasMoreBatches) {
        job.status = "RUNNING";
        job.checkpoints.push({
          stage: `BATCH_${job.progress.currentBatchNumber}_CHECKPOINT`,
          timestampIso: endIso,
          detail: `Processed ${cumulativeAcquired}/${totalEligible} eligible files (${pct}%); ${filesPending} pending at nextCursorOffset=${nextCursor}. Findings so far: ${mergedFindings.length}.`,
        });
      } else {
        job.completedAtIso = endIso;
        job.status = mergedLedger.completionStatus as PersistentJobStatus;
        if (job.request) {
          delete job.request.dastBearerToken;
          delete job.request.dastAuthCookie;
          delete job.request.dastAuthHeaders;
        }
        job.checkpoints.push({
          stage: mergedLedger.completionStatus,
          timestampIso: endIso,
          detail: `Finished with gate=${mergedLedger.completionGatePassed}, files=${cumulativeAcquired}/${totalEligible}, findings=${mergedFindings.length}, duration=${totalDurationSeconds}s.`,
        });
      }

      await saveScanJob(job);
      return job;
    } catch (err: any) {
      const failIso = new Date().toISOString();
      job.completedAtIso = failIso;
      job.updatedAtIso = failIso;
      job.status = "FAILED";
      if (job.request) {
        delete job.request.dastBearerToken;
        delete job.request.dastAuthCookie;
        delete job.request.dastAuthHeaders;
      }
      job.error = err?.message || "Pipeline execution error";
      job.progress.phase = "FAILED";
      job.checkpoints.push({
        stage: "FAILED",
        timestampIso: failIso,
        detail: job.error || "Unknown failure",
      });
      await saveScanJob(job);
      return job;
    } finally {
      runningJobs.delete(jobId);
    }
  })();

  runningJobs.set(jobId, work);
  return work;
}

export async function executeScanJob(jobId: string): Promise<PersistentScanJob> {
  // Run single full pass when invoked with executeScanJob directly (batchLimit = 0 -> acquire all eligible files)
  return stepScanJob(jobId, 0);
}

export async function createAndStartScanJob(
  request: ScanAssessmentRequest,
  awaitCompletion = false
): Promise<PersistentScanJob> {
  const job = await enqueueScanJob(request);
  if (awaitCompletion) {
    return executeScanJob(job.jobId);
  }
  const msgId = await publishScanJobStepToQueue(job);
  if (msgId) {
    job.queueMessageId = msgId;
    await saveScanJob(job);
  }
  return job;
}
