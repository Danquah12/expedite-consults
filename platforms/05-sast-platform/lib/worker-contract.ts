/**
 * Canonical Worker Execution Contract (XTRIKE v6.3.0 — P0-03).
 * Isomorphic (browser + Node.js safe). Every build, runtime reproduction, and regression
 * claim must trace back to a real WorkerExecutionEvent or be explicitly marked NOT_RUN
 * with durationMs = 0 and no fabricated logs or durations.
 */

export type WorkerStageName =
  | "PRE_PATCH_BUILD"
  | "PRE_PATCH_RUNTIME_REPRO"
  | "PATCH_BUILD"
  | "SECURITY_REGRESSION"
  | "FUNCTIONAL_REGRESSION";

export type WorkerExecutionOutcome =
  | "PASSED"
  | "FAILED"
  | "NOT_RUN"
  | "UNAVAILABLE"
  | "BLOCKED_BY_POLICY";

export type WorkerExecutionOrigin =
  | "REAL_WORKER_SUBPROCESS"
  | "REAL_WORKER_CONTAINER"
  | "NOT_EXECUTED";

export type CodeRole =
  | "production"
  | "test"
  | "benchmark"
  | "example"
  | "generated"
  | "vendored"
  | "development-only"
  | "unreachable"
  | "unknown";

export interface WorkerExecutionEvent {
  jobId: string;
  workerId: string;
  workerImageDigest: string;
  stage: WorkerStageName;
  findingId: string;
  commitSha: string;
  language: string;
  executedCommand: string;
  toolchainVersion: string;
  startTimestamp: string;
  endTimestamp: string;
  /** Real measured execution duration in ms; MUST be 0 when outcome is NOT_RUN or UNAVAILABLE. */
  durationMs: number;
  /** OS process exit code; MUST be null when outcome is NOT_RUN or UNAVAILABLE. */
  exitCode: number | null;
  stdout: string;
  stderr: string;
  /** Real 64-hex SHA-256 digest of compiled artifact or worker execution transcript; empty when NOT_RUN. */
  artifactSha256: string;
  scopeReference: string;
  outcome: WorkerExecutionOutcome;
  executionOrigin: WorkerExecutionOrigin;
}

export interface WorkerExecutionStageSummary {
  stage: WorkerStageName;
  outcome: WorkerExecutionOutcome;
  executionOrigin: WorkerExecutionOrigin;
  durationMs: number;
  exitCode: number | null;
  jobId?: string;
  workerId?: string;
  workerImageDigest?: string;
  executedCommand?: string;
  toolchainVersion?: string;
  artifactSha256?: string;
}

export function isRealPassedWorkerEvent(ev?: WorkerExecutionEvent | null): ev is WorkerExecutionEvent {
  if (!ev) return false;
  return (
    (ev.executionOrigin === "REAL_WORKER_SUBPROCESS" ||
      ev.executionOrigin === "REAL_WORKER_CONTAINER") &&
    ev.outcome === "PASSED" &&
    ev.exitCode === 0 &&
    /^[0-9a-f]{64}$/i.test(ev.artifactSha256 || "")
  );
}

export function isRealExecutedWorkerEvent(ev?: WorkerExecutionEvent | null): ev is WorkerExecutionEvent {
  if (!ev) return false;
  return (
    (ev.executionOrigin === "REAL_WORKER_SUBPROCESS" ||
      ev.executionOrigin === "REAL_WORKER_CONTAINER") &&
    (ev.outcome === "PASSED" || ev.outcome === "FAILED")
  );
}

export function buildNotRunWorkerEvent(params: {
  findingId: string;
  commitSha: string;
  language: string;
  stage: WorkerStageName;
  scopeReference: string;
  reason?: string;
  outcome?: "NOT_RUN" | "UNAVAILABLE" | "BLOCKED_BY_POLICY";
  toolchainVersion?: string;
}): WorkerExecutionEvent {
  const outcome = params.outcome || "NOT_RUN";
  return {
    jobId: "NONE",
    workerId: "NONE",
    workerImageDigest: "NONE",
    stage: params.stage,
    findingId: params.findingId,
    commitSha: params.commitSha,
    language: params.language,
    executedCommand: "",
    toolchainVersion: params.toolchainVersion || (params.reason ? `UNAVAILABLE (${params.reason})` : "NOT_EXECUTED"),
    startTimestamp: "",
    endTimestamp: "",
    durationMs: 0,
    exitCode: null,
    stdout: "",
    stderr: "",
    artifactSha256: "",
    scopeReference: params.scopeReference,
    outcome,
    executionOrigin: "NOT_EXECUTED",
  };
}

export function summarizeWorkerEventsByStage(
  events: WorkerExecutionEvent[]
): Record<WorkerStageName, WorkerExecutionStageSummary> {
  const stages: WorkerStageName[] = [
    "PRE_PATCH_BUILD",
    "PRE_PATCH_RUNTIME_REPRO",
    "PATCH_BUILD",
    "SECURITY_REGRESSION",
    "FUNCTIONAL_REGRESSION",
  ];
  const out = {} as Record<WorkerStageName, WorkerExecutionStageSummary>;
  for (const st of stages) {
    const matching = events.filter((e) => e.stage === st);
    const real = matching.filter(isRealExecutedWorkerEvent);
    if (real.length === 0) {
      const firstNotRun = matching[0];
      out[st] = {
        stage: st,
        outcome: firstNotRun?.outcome || "NOT_RUN",
        executionOrigin: "NOT_EXECUTED",
        durationMs: 0,
        exitCode: null,
        toolchainVersion: firstNotRun?.toolchainVersion,
      };
    } else {
      const anyFailed = real.find((e) => e.outcome === "FAILED");
      const representative = anyFailed || real[0];
      const totalDuration = real.reduce((sum, e) => sum + (Number.isFinite(e.durationMs) ? e.durationMs : 0), 0);
      out[st] = {
        stage: st,
        outcome: anyFailed ? "FAILED" : "PASSED",
        executionOrigin: representative.executionOrigin,
        durationMs: Number(totalDuration.toFixed(1)),
        exitCode: representative.exitCode,
        jobId: representative.jobId,
        workerId: representative.workerId,
        workerImageDigest: representative.workerImageDigest,
        executedCommand: representative.executedCommand,
        toolchainVersion: representative.toolchainVersion,
        artifactSha256: representative.artifactSha256,
      };
    }
  }
  return out;
}
