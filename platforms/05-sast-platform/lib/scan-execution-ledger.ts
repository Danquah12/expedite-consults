/**
 * XTRIKE / TrePath Canonical Scan Execution Ledger & Strict Completion Gate Authority
 *
 * Strictly separates software QA verification health (`API_HEALTH_CHECK`, `REGRESSION_TEST`, etc.)
 * from genuine security assessment coverage (`COMPREHENSIVE_SAST`, `AUTHORIZED_DAST`,
 * `ISOLATED_RUNTIME_VALIDATION`, `DEEP_SECURITY_ASSESSMENT`).
 *
 * Enforces fail-closed completion gates: never returns `COMPLETED` when eligible files are
 * skipped, truncated, failed to acquire, when Git trees are truncated, or when synthetic seed
 * templates substitute for real repository source files.
 */

import type { ToolchainProbeResult } from "@/lib/server-worker-runner";

export type ExecutionCategory =
  | "API_HEALTH_CHECK"
  | "UNIT_TEST"
  | "REGRESSION_TEST"
  | "SYNTHETIC_BENCHMARK"
  | "INDEPENDENT_GROUND_TRUTH_BENCHMARK"
  | "RAPID_SECURITY_SCAN"
  | "COMPREHENSIVE_SAST"
  | "AUTHORIZED_DAST"
  | "ISOLATED_RUNTIME_VALIDATION"
  | "DEEP_SECURITY_ASSESSMENT";

export type EngineExecutionStatus =
  | "EXECUTED"
  | "NOT_RUN"
  | "TOOLCHAIN_UNAVAILABLE"
  | "FAILED"
  | "PARTIAL"
  | "NOT_AUTHORIZED";

export type AssessmentCompletionStatus =
  | "COMPLETED"
  | "PARTIAL_ASSESSMENT"
  | "INCOMPLETE_ACQUISITION"
  | "INSUFFICIENT_SOURCE_COVERAGE"
  | "NO_ELIGIBLE_SOURCE_FILES"
  | "NOT_AUTHORIZED"
  | "FAILED"
  | "QUEUED"
  | "RUNNING";

export type FileAcquisitionStatus =
  | "ACQUIRED"
  | "EXCLUDED_VENDOR_OR_MINIFIED"
  | "EXCLUDED_NON_SOURCE"
  | "EXCLUDED_DOC_ONLY"
  | "EXCLUDED_SUBMODULE_POINTER"
  | "EXCLUDED_GIT_LFS_POINTER"
  | "FETCH_FAILED"
  | "TRUNCATED"
  | "SKIPPED_MODE_CAP"
  | "SKIPPED_TIMEOUT"
  | "PENDING_CHECKPOINT";

export interface FileAcquisitionEntry {
  path: string;
  status: FileAcquisitionStatus;
  byteLength: number;
  analyzedByteLength: number;
  truncated: boolean;
  sha256?: string;
  attempts: number;
  error?: string;
}

export interface EngineExecutionRecord {
  engine: string;
  category: ExecutionCategory;
  status: EngineExecutionStatus;
  durationMs: number;
  rulesExecuted: number;
  findingsCount: number;
  reason?: string;
}

export interface ScanAstStatistics {
  filesParsed: number;
  filesUnsupported: number;
  functionsExtracted: number;
  callEdgesResolved: number;
  statementsParsed: number;
  interproceduralPathsEvaluated: number;
  feasiblePaths: number;
  guardedPaths: number;
}

export interface WorkerResourceSnapshot {
  cpuUserUs: number;
  cpuSystemUs: number;
  rssMb: number;
  heapUsedMb: number;
  externalMb: number;
  workerRuntime: string;
}

export interface ScanExecutionLedger {
  ledgerVersion: "XTRIKE-EXEC-LEDGER-v1.0";
  executionCategory: ExecutionCategory;
  completionStatus: AssessmentCompletionStatus;
  completionGatePassed: boolean;
  completionGateFailures: string[];
  startedAtIso: string;
  completedAtIso: string;
  totalDurationMs: number;
  stageDurationsMs: {
    scopeValidation: number;
    repositoryAcquisition: number;
    astAndDataflow: number;
    dependencySca: number;
    crossEngineCorrelation: number;
    runtimeValidation: number;
    evidencePackaging: number;
  };
  perEngineStatus: EngineExecutionRecord[];
  repositoryCommitSha: string;
  commitImmutable: boolean;
  treeTruncated: boolean;
  totalFilesDiscovered: number;
  totalEligibleFiles: number;
  documentationOnlyFiles: number;
  excludedFiles: number;
  filesAcquired: number;
  filesParsed: number;
  filesAnalyzed: number;
  filesFailed: number;
  filesTruncated: number;
  filesSkippedDueToCapOrBudget: number;
  linesOfCodeAnalyzed: number;
  astMetrics: ScanAstStatistics;
  httpRequestsExecuted: number;
  retriesExecuted: number;
  cacheHits: number;
  cacheMisses: number;
  endpointsDiscovered: number;
  rulesExecuted: number;
  runtimeJobsExecuted: number;
  dastExecuted: boolean;
  dastStatus: EngineExecutionStatus;
  workerResources: WorkerResourceSnapshot;
  toolchainAvailability: Record<string, ToolchainProbeResult>;
  syntheticFallbackUsed: boolean;
  syntheticHypothesesIncluded: number;
  evidenceArtifactIds: string[];
  acquisitionCoveragePercent: number;
  acquisitionMethod?: string;
  submodulesDetected?: string[];
  lfsPointersDetected?: string[];
  languagesIdentified?: Record<string, number>;
  suppressionsCount?: number;
  capabilityMatrixVersion?: string;
  acquisitionManifestSummary: {
    totalManifestEntries: number;
    acquiredPathsSample: string[];
    failedFiles: FileAcquisitionEntry[];
    truncatedFiles: FileAcquisitionEntry[];
    skippedFiles: FileAcquisitionEntry[];
    docOnlyFilesCount: number;
    pendingFilesCount?: number;
    submodulePathsCount?: number;
    lfsPointersCount?: number;
  };
  acquisitionManifest?: FileAcquisitionEntry[];
}

export function captureWorkerResourceSnapshot(
  baselineCpu?: NodeJS.CpuUsage
): WorkerResourceSnapshot {
  const cpu = typeof process !== "undefined" && typeof process.cpuUsage === "function"
    ? process.cpuUsage(baselineCpu)
    : { user: 0, system: 0 };
  const mem = typeof process !== "undefined" && typeof process.memoryUsage === "function"
    ? process.memoryUsage()
    : { rss: 0, heapUsed: 0, external: 0 };

  return {
    cpuUserUs: cpu.user,
    cpuSystemUs: cpu.system,
    rssMb: Number((mem.rss / (1024 * 1024)).toFixed(2)),
    heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(2)),
    externalMb: Number((mem.external / (1024 * 1024)).toFixed(2)),
    workerRuntime: typeof process !== "undefined" ? `Node ${process.version} (${process.platform}/${process.arch})` : "browser",
  };
}

export function evaluateAssessmentCompletionGate(input: {
  executionCategory: ExecutionCategory;
  totalEligibleFiles: number;
  documentationOnlyFiles: number;
  filesAcquired: number;
  filesParsed: number;
  filesAnalyzed: number;
  filesFailed: number;
  filesTruncated: number;
  filesSkippedDueToCapOrBudget: number;
  treeTruncated: boolean;
  syntheticFallbackUsed: boolean;
  dastRequired?: boolean;
  dastExecuted?: boolean;
  dastStatus?: EngineExecutionStatus;
  runtimeRequired?: boolean;
  runtimeJobsExecuted?: number;
  failedEngines?: string[];
  scopeAuthorized?: boolean;
}): {
  completionStatus: AssessmentCompletionStatus;
  completionGatePassed: boolean;
  completionGateFailures: string[];
  acquisitionCoveragePercent: number;
} {
  const failures: string[] = [];

  if (input.scopeAuthorized === false) {
    failures.push("Scope/authorization validation failed or missing.");
    return {
      completionStatus: "NOT_AUTHORIZED",
      completionGatePassed: false,
      completionGateFailures: failures,
      acquisitionCoveragePercent: 0,
    };
  }

  if (input.syntheticFallbackUsed) {
    failures.push(
      "SYNTHETIC_FALLBACK_DISALLOWED: Local starter/benchmark seed files cannot satisfy a real repository scan."
    );
  }

  if (input.totalEligibleFiles === 0) {
    if (input.executionCategory === "AUTHORIZED_DAST") {
      if (input.dastExecuted) {
        return {
          completionStatus: "COMPLETED",
          completionGatePassed: true,
          completionGateFailures: [],
          acquisitionCoveragePercent: 100,
        };
      }
      if (input.dastStatus === "FAILED") {
        failures.push("AUTHORIZED_DAST target was unreachable or returned 0 successful HTTP responses.");
        return {
          completionStatus: "FAILED",
          completionGatePassed: false,
          completionGateFailures: failures,
          acquisitionCoveragePercent: 0,
        };
      }
      failures.push("AUTHORIZED_DAST target did not execute or lacked authorization.");
      return {
        completionStatus: "NOT_AUTHORIZED",
        completionGatePassed: false,
        completionGateFailures: failures,
        acquisitionCoveragePercent: 0,
      };
    }
    if (input.documentationOnlyFiles > 0) {
      failures.push(
        `INSUFFICIENT_SOURCE_COVERAGE: Only ${input.documentationOnlyFiles} documentation/non-executable file(s) discovered; 0 eligible source files analyzed.`
      );
      return {
        completionStatus: "INSUFFICIENT_SOURCE_COVERAGE",
        completionGatePassed: false,
        completionGateFailures: failures,
        acquisitionCoveragePercent: 0,
      };
    }
    failures.push("NO_ELIGIBLE_SOURCE_FILES: Zero eligible source files or dependency manifests acquired.");
    return {
      completionStatus: "NO_ELIGIBLE_SOURCE_FILES",
      completionGatePassed: false,
      completionGateFailures: failures,
      acquisitionCoveragePercent: 0,
    };
  }

  const coveragePct = Number(
    Math.min(100, (input.filesAcquired / Math.max(1, input.totalEligibleFiles)) * 100).toFixed(2)
  );

  if (input.treeTruncated) {
    failures.push("GitHub repository tree response was truncated without full recursive subtree resolution.");
  }
  if (input.executionCategory !== "RAPID_SECURITY_SCAN" && input.filesAcquired < input.totalEligibleFiles) {
    failures.push(
      `Incomplete source acquisition: acquired ${input.filesAcquired}/${input.totalEligibleFiles} eligible file(s).`
    );
  }
  if (input.filesSkippedDueToCapOrBudget > 0) {
    failures.push(
      `${input.filesSkippedDueToCapOrBudget} eligible source file(s) skipped due to cap or HTTP execution budget (acquired ${input.filesAcquired}/${input.totalEligibleFiles}).`
    );
  }
  if (input.filesFailed > 0) {
    failures.push(`${input.filesFailed} eligible source file(s) failed acquisition after retries.`);
  }
  if (input.filesTruncated > 0) {
    failures.push(`${input.filesTruncated} source file(s) were byte-truncated before AST analysis.`);
  }
  if (input.filesAnalyzed < input.filesAcquired || input.filesParsed < input.filesAcquired) {
    failures.push(
      `Analysis reconciliation incomplete: analyzed=${input.filesAnalyzed}, parsed=${input.filesParsed}, acquired=${input.filesAcquired}.`
    );
  }
  if ((input.failedEngines || []).length > 0) {
    failures.push(`Engine failure(s): ${(input.failedEngines || []).join(", ")}.`);
  }
  if (input.dastRequired && !input.dastExecuted) {
    failures.push("AUTHORIZED_DAST required for DEEP_SECURITY_ASSESSMENT did not execute.");
  }
  if (input.runtimeRequired && (input.runtimeJobsExecuted || 0) === 0) {
    failures.push("ISOLATED_RUNTIME_VALIDATION required for DEEP_SECURITY_ASSESSMENT executed 0 worker jobs.");
  }

  if (failures.length === 0) {
    return {
      completionStatus: "COMPLETED",
      completionGatePassed: true,
      completionGateFailures: [],
      acquisitionCoveragePercent: coveragePct,
    };
  }

  const acquisitionIncomplete =
    input.treeTruncated ||
    input.filesAcquired < input.totalEligibleFiles ||
    input.filesFailed > 0 ||
    input.filesTruncated > 0 ||
    input.filesSkippedDueToCapOrBudget > 0;

  return {
    completionStatus:
      input.executionCategory === "RAPID_SECURITY_SCAN"
        ? "PARTIAL_ASSESSMENT"
        : acquisitionIncomplete
        ? "INCOMPLETE_ACQUISITION"
        : "PARTIAL_ASSESSMENT",
    completionGatePassed: false,
    completionGateFailures: failures,
    acquisitionCoveragePercent: coveragePct,
  };
}
