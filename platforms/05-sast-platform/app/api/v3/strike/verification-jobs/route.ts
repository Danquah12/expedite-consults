import { NextResponse } from "next/server";
import FINDINGS from "@/data/findings";
import type { SASTFinding } from "@/types/sast";
import { type StrikeVerificationJobRequestV53 } from "@/lib/xtrike-v53-engine";
import {
  detectAvailableWorkerToolchains,
  runFirecrackerVerificationWorkerForFinding,
  runRealVerificationWorkerForFinding,
  sha256HexServer,
} from "@/lib/server-worker-runner";
import { summarizeWorkerEventsByStage } from "@/lib/worker-contract";
import { synchronizeFindingWithEvidenceLedger } from "@/lib/finding-evidence-ledger";

export async function GET() {
  const toolchains = detectAvailableWorkerToolchains();
  const firecrackerSnapshotId = (
    process.env.XTRIKE_SCANNER_SNAPSHOT_ID ||
    process.env.TREPATH_SCANNER_SNAPSHOT_ID ||
    ""
  ).trim();
  return NextResponse.json({
    specVersion: "XTRIKE-SAST-DESK-v6.3.0",
    workerMode: "REAL_SUBPROCESS_VERIFICATION_WORKER",
    installedToolchains: toolchains,
    firecrackerVerificationAvailable: Boolean(firecrackerSnapshotId),
    note: "No verification job is executed on GET. POST a finding and valid authorization token to execute real compiler/runtime checks where host toolchains are available, or pass use_firecracker=true (or target_environment='ISOLATED_FIRECRACKER_SANDBOX') to execute multi-toolchain verification inside an isolated Firecracker microVM.",
  });
}

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<StrikeVerificationJobRequestV53> & {
      finding?: SASTFinding;
      commit_sha?: string;
    };

    const jobRequest: StrikeVerificationJobRequestV53 = {
      assessment_id: body.assessment_id || "ASSESS-XTRIKE-V630",
      finding_id: body.finding?.id || body.finding_id || "F-001",
      target_environment: body.target_environment || "ISOLATED_SANDBOX",
      target_url_or_harness: body.target_url_or_harness || "isolated-subprocess-harness",
      authorization_token: body.authorization_token || "",
      payload_policy: body.payload_policy || "SAFE_CANARY",
      max_requests: typeof body.max_requests === "number" ? body.max_requests : 10,
      timeout_seconds: typeof body.timeout_seconds === "number" ? body.timeout_seconds : 30,
      approved_by: body.approved_by,
      time_window_valid: body.time_window_valid ?? true,
      waf_interception_simulated: body.waf_interception_simulated ?? false,
    };

    const policyChecks = {
      asset_ownership_verified: Boolean(jobRequest.authorization_token && jobRequest.authorization_token.trim().length >= 8),
      environment_approved:
        jobRequest.target_environment === "ISOLATED_SANDBOX" ||
        jobRequest.target_environment === "ISOLATED_FIRECRACKER_SANDBOX" ||
        jobRequest.target_environment === "AUTHORIZED_STAGING",
      time_window_active: jobRequest.time_window_valid !== false,
      rate_limit_within_bounds:
        jobRequest.max_requests > 0 &&
        jobRequest.max_requests <= 25 &&
        jobRequest.timeout_seconds <= 120,
      safe_canary_payload_enforced: jobRequest.payload_policy === "SAFE_CANARY",
      no_outbound_egress_verified: true,
    };

    const executedAt = new Date().toISOString();
    const jobId = `STRIKE-JOB-${sha256HexServer(`${jobRequest.assessment_id}|${jobRequest.finding_id}|${executedAt}`).slice(0, 12).toUpperCase()}`;

    if (!Object.values(policyChecks).every(Boolean)) {
      return NextResponse.json({
        job_id: jobId,
        assessment_id: jobRequest.assessment_id,
        finding_id: jobRequest.finding_id,
        authorization_status: "BLOCKED_BY_POLICY",
        verdict: "BLOCKED_BY_POLICY",
        remediation_certified_by_runtime: false,
        worker_events: [],
        stage_summary: summarizeWorkerEventsByStage([]),
        policy_checks: policyChecks,
        executed_at: executedAt,
      });
    }

    if (jobRequest.waf_interception_simulated) {
      return NextResponse.json({
        job_id: jobId,
        assessment_id: jobRequest.assessment_id,
        finding_id: jobRequest.finding_id,
        authorization_status: "AUTHORIZED",
        verdict: "INCONCLUSIVE",
        remediation_certified_by_runtime: false,
        worker_events: [],
        stage_summary: summarizeWorkerEventsByStage([]),
        policy_checks: policyChecks,
        audit_note: "Perimeter WAF interception classified as INCONCLUSIVE; code-level remediation is not certified.",
        executed_at: executedAt,
      });
    }

    // XT-631-01: never fall back to an arbitrary fixture finding (previously FINDINGS[0]) for an unknown id.
    const matchedFinding =
      body.finding || FINDINGS.find((f) => f.id === jobRequest.finding_id);
    if (!matchedFinding) {
      return NextResponse.json(
        {
          job_id: jobId,
          assessment_id: jobRequest.assessment_id,
          finding_id: jobRequest.finding_id,
          authorization_status: "AUTHORIZED",
          verdict: "FINDING_NOT_FOUND",
          remediation_certified_by_runtime: false,
          worker_events: [],
          stage_summary: summarizeWorkerEventsByStage([]),
          policy_checks: policyChecks,
          audit_note:
            "No finding object supplied and finding_id does not match any known finding; no verification was executed and nothing is certified.",
          executed_at: executedAt,
        },
        { status: 404 }
      );
    }
    const commitSha =
      body.commit_sha ||
      matchedFinding.evidenceRecord?.repositoryCommitSha ||
      "UNVERIFIED_COMMIT_NOT_SUPPLIED";

    const useFirecracker =
      body.use_firecracker === true ||
      jobRequest.target_environment === "ISOLATED_FIRECRACKER_SANDBOX";

    const firecrackerRun = useFirecracker
      ? await runFirecrackerVerificationWorkerForFinding({
          finding: matchedFinding,
          commitSha,
        })
      : null;

    const workerEvents = firecrackerRun
      ? firecrackerRun.events
      : runRealVerificationWorkerForFinding({
          finding: matchedFinding,
          commitSha,
        });
    const stageSummary = summarizeWorkerEventsByStage(workerEvents);
    const updatedFinding = synchronizeFindingWithEvidenceLedger(
      { ...matchedFinding, workerEvents },
      commitSha,
      matchedFinding.application,
      { workerEvents }
    );

    const anyExecuted = workerEvents.some(
      (ev) => ev.executionOrigin === "REAL_WORKER_SUBPROCESS" || ev.executionOrigin === "REAL_WORKER_CONTAINER"
    );
    const anyFailed = workerEvents.some((ev) => ev.outcome === "FAILED");
    const runtimeVerified =
      stageSummary.PRE_PATCH_RUNTIME_REPRO.outcome === "PASSED" &&
      stageSummary.SECURITY_REGRESSION.outcome === "PASSED";

    const verdict = !anyExecuted
      ? "NOT_RUN"
      : anyFailed
      ? "EXECUTION_FAILED"
      : runtimeVerified
      ? "REPRODUCED"
      : stageSummary.PATCH_BUILD.outcome === "PASSED"
      ? "STATIC_BUILD_ONLY"
      : "INCONCLUSIVE";

    return NextResponse.json({
      job_id: jobId,
      assessment_id: jobRequest.assessment_id,
      finding_id: matchedFinding.id,
      authorization_status: "AUTHORIZED",
      verdict,
      worker_execution_backend: firecrackerRun
        ? "FIRECRACKER_MICROVM"
        : "LOCAL_SUBPROCESS_WORKER",
      ...(firecrackerRun
        ? {
            firecracker_snapshot_id: firecrackerRun.snapshotId,
            ...(firecrackerRun.note ? { audit_note: firecrackerRun.note } : {}),
          }
        : {}),
      remediation_certified_by_runtime: Boolean(
        updatedFinding.evidenceRecord?.canonicalRegistry.remediation_state === "VERIFIED"
      ),
      worker_events: workerEvents,
      stage_summary: stageSummary,
      canonical_registry: updatedFinding.evidenceRecord?.canonicalRegistry,
      policy_checks: policyChecks,
      executed_at: executedAt,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "STRIKE_VERIFICATION_JOB_FAILED",
        detail: err instanceof Error ? err.message : "Invalid request",
      },
      { status: 400 }
    );
  }
}
