import { NextRequest, NextResponse } from "next/server";
import {
  cancelScanJob,
  createAndStartScanJob,
  executeScanJob,
  getScanJob,
  listScanJobs,
  pauseScanJob,
  resumeScanJob,
  stepScanJob,
  type PersistentScanJob,
} from "@/lib/scan-job-store";
import {
  normalizeExecutionCategory,
  validateScanRepoUrl,
  type ScanAssessmentRequest,
} from "@/lib/scan-orchestrator";
import { validateDastTargetUrl } from "@/lib/authorized-dast-engine";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

function redactJobCredentials<T extends Partial<PersistentScanJob>>(job: T): T {
  if (!job?.request) return job;
  const req = { ...job.request };
  if (req.dastBearerToken) req.dastBearerToken = "[REDACTED]";
  if (req.dastAuthCookie) req.dastAuthCookie = "[REDACTED]";
  if (req.dastAuthHeaders && Object.keys(req.dastAuthHeaders).length > 0) {
    req.dastAuthHeaders = Object.fromEntries(
      Object.keys(req.dastAuthHeaders).map((k) => [k, "[REDACTED]"])
    );
  }
  return { ...job, request: req };
}

export async function GET(req: NextRequest) {
  const jobId = req.nextUrl.searchParams.get("jobId");
  const includeResult = req.nextUrl.searchParams.get("includeResult") === "true";
  const statusFilter = (req.nextUrl.searchParams.get("status") || "").trim().toUpperCase();
  const limitParam = Number(req.nextUrl.searchParams.get("limit") || "30");
  const limit = Number.isFinite(limitParam) ? Math.max(1, Math.min(100, Math.floor(limitParam))) : 30;

  if (jobId) {
    const job = await getScanJob(jobId);
    if (!job) {
      return NextResponse.json({ error: `Scan job '${jobId}' not found.` }, { status: 404 });
    }
    const safeJob = redactJobCredentials(job);
    if (!includeResult) {
      const { fullResult: _omit, ...summaryJob } = safeJob;
      return NextResponse.json(summaryJob);
    }
    return NextResponse.json(safeJob);
  }

  const allJobs = await listScanJobs(statusFilter ? 100 : limit);
  const filteredJobs = (
    statusFilter
      ? allJobs.filter((j) => String(j.status || "").toUpperCase() === statusFilter)
      : allJobs
  )
    .slice(0, limit)
    .map((j) => redactJobCredentials(j));

  return NextResponse.json({
    persistence: {
      postgres: Boolean((process.env.DATABASE_URL || process.env.POSTGRES_URL || "").trim()),
      blob: Boolean((process.env.BLOB_READ_WRITE_TOKEN || "").trim()),
      vercelQueuesTopic: "xtrike-scans",
    },
    ...(statusFilter ? { statusFilter } : {}),
    jobs: filteredJobs,
  });
}

export async function POST(req: NextRequest) {
  let raw: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
    }
    raw = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Malformed JSON request body." }, { status: 400 });
  }

  try {
    // Support direct checkpointed batch stepping via POST { action: "step", jobId }
    if (typeof raw.action === "string" && raw.jobId) {
      const targetJobId = String(raw.jobId);
      if (raw.action === "step") {
        const batchLimit = typeof raw.batchLimit === "number" ? raw.batchLimit : undefined;
        const stepped = redactJobCredentials(await stepScanJob(targetJobId, batchLimit));
        const includeFull = raw.includeResult === true;
        if (!includeFull && stepped.fullResult) {
          const { fullResult: _omit, ...summaryJob } = stepped;
          return NextResponse.json(summaryJob);
        }
        return NextResponse.json(stepped);
      }
      if (raw.action === "pause") {
        const paused = await pauseScanJob(targetJobId);
        if (!paused) return NextResponse.json({ error: "Job not found." }, { status: 404 });
        const { fullResult: _omit, ...summaryJob } = redactJobCredentials(paused);
        return NextResponse.json(summaryJob);
      }
      if (raw.action === "resume") {
        const resumed = await resumeScanJob(targetJobId);
        if (!resumed) return NextResponse.json({ error: "Job not found." }, { status: 404 });
        const { fullResult: _omit, ...summaryJob } = redactJobCredentials(resumed);
        return NextResponse.json(summaryJob);
      }
      if (raw.action === "cancel") {
        const cancelled = await cancelScanJob(targetJobId);
        if (!cancelled) return NextResponse.json({ error: "Job not found." }, { status: 404 });
        const { fullResult: _omit, ...summaryJob } = redactJobCredentials(cancelled);
        return NextResponse.json(summaryJob);
      }
    }

    const body = raw as unknown as ScanAssessmentRequest & {
      awaitCompletion?: boolean;
      stepImmediately?: boolean;
    };
    const rawAttached = Array.isArray(body.attachedFiles)
      ? body.attachedFiles
      : Array.isArray(body.files)
      ? body.files
      : [];

    const urlError = validateScanRepoUrl(
      typeof body.repoUrl === "string" ? body.repoUrl : "",
      rawAttached.length > 0,
      typeof body.localRootDir === "string" && body.localRootDir.trim().length > 0
    );
    if (urlError) {
      return NextResponse.json({ error: urlError }, { status: 400 });
    }

    const rawDastUrl = typeof body.dastTargetUrl === "string" ? body.dastTargetUrl.trim() : "";
    if (rawDastUrl) {
      const dastCheck = validateDastTargetUrl(
        rawDastUrl,
        Array.isArray(body.dastAllowedHosts)
          ? body.dastAllowedHosts.filter((h): h is string => typeof h === "string")
          : undefined
      );
      if (!dastCheck.ok) {
        return NextResponse.json(
          { error: dastCheck.reason || "Blocked unsafe dastTargetUrl." },
          { status: 400 }
        );
      }
    }

    const executionCategory = normalizeExecutionCategory({
      executionCategory: body.executionCategory,
      depthMode: body.depthMode,
    });

    const sanitizedBody: ScanAssessmentRequest = {
      ...body,
      executionCategory,
      allowSyntheticSeedFallback:
        executionCategory === "SYNTHETIC_BENCHMARK"
          ? Boolean(body.allowSyntheticSeedFallback)
          : false,
    };

    const job = await createAndStartScanJob(sanitizedBody, Boolean(body.awaitCompletion));
    const finalJob = redactJobCredentials(
      !body.awaitCompletion && body.stepImmediately
        ? await stepScanJob(job.jobId, typeof body.batchLimit === "number" ? body.batchLimit : undefined)
        : job
    );

    if (raw.includeResult === true || body.awaitCompletion) {
      return NextResponse.json(finalJob, { status: body.awaitCompletion ? 200 : 202 });
    }
    const { fullResult: _omit, ...summaryJob } = finalJob;
    return NextResponse.json(summaryJob, { status: body.awaitCompletion ? 200 : 202 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to enqueue scan job." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  let body: { jobId?: string; action?: string; batchLimit?: number; includeResult?: boolean };
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
    }
    body = parsed as { jobId?: string; action?: string; batchLimit?: number; includeResult?: boolean };
  } catch {
    return NextResponse.json({ error: "Malformed JSON request body." }, { status: 400 });
  }

  try {
    if (!body?.jobId) {
      return NextResponse.json({ error: "jobId is required." }, { status: 400 });
    }
    if (body.action === "cancel") {
      const updated = await cancelScanJob(body.jobId);
      if (!updated) return NextResponse.json({ error: "Job not found." }, { status: 404 });
      const { fullResult: _omit, ...summaryJob } = redactJobCredentials(updated);
      return NextResponse.json(summaryJob);
    }
    if (body.action === "pause") {
      const updated = await pauseScanJob(body.jobId);
      if (!updated) return NextResponse.json({ error: "Job not found." }, { status: 404 });
      const { fullResult: _omit, ...summaryJob } = redactJobCredentials(updated);
      return NextResponse.json(summaryJob);
    }
    if (body.action === "resume") {
      const updated = await resumeScanJob(body.jobId);
      if (!updated) return NextResponse.json({ error: "Job not found." }, { status: 404 });
      const { fullResult: _omit, ...summaryJob } = redactJobCredentials(updated);
      return NextResponse.json(summaryJob);
    }
    if (body.action === "step") {
      const updated = redactJobCredentials(await stepScanJob(body.jobId, body.batchLimit));
      if (body.includeResult) return NextResponse.json(updated);
      const { fullResult: _omit, ...summaryJob } = updated;
      return NextResponse.json(summaryJob);
    }
    if (body.action === "retry") {
      const updated = redactJobCredentials(await executeScanJob(body.jobId));
      if (body.includeResult) return NextResponse.json(updated);
      const { fullResult: _omit, ...summaryJob } = updated;
      return NextResponse.json(summaryJob);
    }
    return NextResponse.json(
      { error: "Unsupported action; use 'step', 'pause', 'resume', 'cancel', or 'retry'." },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update scan job." },
      { status: 500 }
    );
  }
}
