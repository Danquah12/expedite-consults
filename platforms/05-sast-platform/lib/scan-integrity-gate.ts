/**
 * XTRIKE Scan Integrity Gate (v6.4.0) — fail-closed source-provenance & scan-binding gate.
 *
 * Purpose: guarantee that ONLY findings bound to verified source bytes of the repository that was
 * actually scanned can reach reports, risk scores, SARIF, dashboards, Noctis or TrePath hand-off.
 *
 * Design rules (reference: XTRIKE-RPT-B106F4-2026, XT-631-01..25):
 *  1. A scan whose execution ledger shows zero eligible/acquired files NEVER yields accepted findings.
 *  2. A finding is accepted only when sourceProvenance.status === "VERIFIED" (or it is an explicitly
 *     labelled SYNTHETIC_TEMPLATE hypothesis, which is tracked separately and never counted as repo-observed).
 *  3. Findings that match the bundled reference-fixture corpus (data/findings.ts) are quarantined unless the
 *     caller explicitly opted in to REFERENCE_FIXTURE mode.
 *  4. Risk is NOT_ASSESSED (null) when acquisition or source verification fails. Zero confirmed production
 *     findings is reported as production risk UNKNOWN, never as zero.
 *  5. Cryptographic integrity of evidence records is a different question than semantic validity; this gate
 *     reports the four dimensions separately and never infers one from another.
 *
 * Pure module: no React, no I/O. Safe on client and server.
 */
import FIXTURE_FINDINGS from "@/data/findings";
import type { SASTFinding } from "@/types/sast";
import type { ScanExecutionLedger } from "@/lib/scan-execution-ledger";

export type AcquisitionMode =
  | "LIVE_GIT_CLONE"
  | "LIVE_GIT_API_ACQUISITION"
  | "UPLOADED_SOURCE_ARCHIVE"
  | "PARTIAL_REPOSITORY_SCAN"
  | "BENCHMARK_CALIBRATION_SLICE"
  | "SYNTHETIC_FIXTURE"
  | "ACQUISITION_FAILED"
  | "UNKNOWN_NO_LEDGER";

export type IntegrityVerdict =
  | "VALID"
  | "VALID_PARTIAL_SCOPE"
  | "BLOCKED_NO_ACTIVE_SCAN"
  | "BLOCKED_ACQUISITION_FAILED"
  | "BLOCKED_EVIDENCE_INTEGRITY_FAILURE"
  | "REFERENCE_FIXTURE";

export type QuarantineCode =
  | "NO_SOURCE_PROVENANCE"
  | "PROVENANCE_NOT_VERIFIED"
  | "FIXTURE_CORPUS_MEMBER"
  | "FILE_NOT_IN_ACQUISITION_MANIFEST"
  | "ACQUISITION_GATE_FAILED"
  | "SYNTHETIC_FALLBACK_USED";

export type DimensionState = "PASS" | "FAIL" | "PARTIAL" | "NOT_ESTABLISHED" | "NOT_EVALUATED";

export interface QuarantinedFinding {
  id: string;
  file: string;
  line: number;
  cwe: string;
  code: QuarantineCode;
  reason: string;
}

export interface ScanIntegrityInput {
  repoUrl?: string;
  scanMode?: "repo" | "code" | "github-live";
  sastFindings?: SASTFinding[];
  executionLedger?: ScanExecutionLedger;
  completionStatus?: string;
}

export interface ScanIntegrityOptions {
  /** Explicit, labelled opt-in to display the bundled reference corpus. Never implicit. */
  referenceFixtureMode?: boolean;
}

export interface ScanIntegrityReport {
  gateVersion: "XTRIKE-SCAN-INTEGRITY-GATE-v6.4.0";
  verdict: IntegrityVerdict;
  /** true when no report body / risk score / SARIF may be produced from this scan. */
  blocked: boolean;
  targetRepository: string;
  acquisitionMode: AcquisitionMode;
  acceptedFindings: SASTFinding[];
  /** Explicitly labelled architectural hypotheses (never repository-observed, never gating). */
  syntheticHypothesisCount: number;
  quarantined: QuarantinedFinding[];
  reportedFindingCount: number;
  provenance: { verified: number; unverified: number; rate: number | null };
  execution: {
    eligibleSourceFiles: number;
    acquiredSourceFiles: number;
    analyzedSourceFiles: number;
    linesAnalyzed: number;
    runtimeJobs: number;
    coveragePercent: number;
    completionStatus: string;
    completionGatePassed: boolean;
    gateFailures: string[];
  };
  integrity: {
    cryptographic: DimensionState;
    semantic: DimensionState;
    execution: DimensionState;
    coverage: DimensionState;
  };
  risk: {
    /** NOT_ASSESSED => no score may be shown. ELIGIBLE => the risk engine may score ONLY acceptedFindings. */
    status: "NOT_ASSESSED" | "ELIGIBLE_FOR_RISK_ENGINE";
    repositoryRiskScore: null;
    productionRisk: "UNKNOWN";
    runtimeConfirmedRisk: "NOT_ASSESSED";
    remediationEffectiveness: "NOT_VERIFIED";
  };
  releaseDecision: "BLOCKED";
  releaseDecisionReason: string;
  syntheticFallbackAllowed: false;
  noctisPromotionAuthority: false;
}

const FAILED_STATUSES = new Set([
  "NO_ELIGIBLE_SOURCE_FILES",
  "INCOMPLETE_ACQUISITION",
  "FAILED",
  "NOT_AUTHORIZED",
]);

function fixtureKey(f: { file: string; line: number; cwe: string; title: string }): string {
  return `${f.file}|${f.line}|${f.cwe}|${f.title}`;
}

let FIXTURE_KEYS: Set<string> | null = null;
function fixtureKeys(): Set<string> {
  if (!FIXTURE_KEYS) FIXTURE_KEYS = new Set(FIXTURE_FINDINGS.map(fixtureKey));
  return FIXTURE_KEYS;
}

/** Exposed so tests can prove the detector is wired to the real corpus. */
export function isFixtureCorpusMember(f: { file: string; line: number; cwe: string; title: string }): boolean {
  return fixtureKeys().has(fixtureKey(f));
}

export function deriveAcquisitionMode(input: ScanIntegrityInput): AcquisitionMode {
  const l = input.executionLedger;
  if (!l) return input.scanMode === "code" ? "UPLOADED_SOURCE_ARCHIVE" : "UNKNOWN_NO_LEDGER";
  if (l.syntheticFallbackUsed) return "SYNTHETIC_FIXTURE";
  if (l.filesAcquired === 0 || l.totalEligibleFiles === 0) return "ACQUISITION_FAILED";
  const method = (l.acquisitionMethod || "").toUpperCase();
  const complete =
    l.acquisitionCoveragePercent >= 100 &&
    l.filesFailed === 0 &&
    l.filesTruncated === 0 &&
    l.filesSkippedDueToCapOrBudget === 0 &&
    !l.treeTruncated;
  if (method === "ATTACHED" || method === "LOCAL_FILESYSTEM") return "UPLOADED_SOURCE_ARCHIVE";
  if (!complete) return "PARTIAL_REPOSITORY_SCAN";
  if (method.includes("CLONE")) return "LIVE_GIT_CLONE";
  return "LIVE_GIT_API_ACQUISITION";
}

function emptyReport(
  verdict: IntegrityVerdict,
  target: string,
  mode: AcquisitionMode,
  reason: string
): ScanIntegrityReport {
  return {
    gateVersion: "XTRIKE-SCAN-INTEGRITY-GATE-v6.4.0",
    verdict,
    blocked: verdict.startsWith("BLOCKED"),
    targetRepository: target,
    acquisitionMode: mode,
    acceptedFindings: [],
    syntheticHypothesisCount: 0,
    quarantined: [],
    reportedFindingCount: 0,
    provenance: { verified: 0, unverified: 0, rate: null },
    execution: {
      eligibleSourceFiles: 0,
      acquiredSourceFiles: 0,
      analyzedSourceFiles: 0,
      linesAnalyzed: 0,
      runtimeJobs: 0,
      coveragePercent: 0,
      completionStatus: "NOT_RUN",
      completionGatePassed: false,
      gateFailures: [reason],
    },
    integrity: {
      cryptographic: "NOT_EVALUATED",
      semantic: "NOT_ESTABLISHED",
      execution: "NOT_ESTABLISHED",
      coverage: "NOT_ESTABLISHED",
    },
    risk: {
      status: "NOT_ASSESSED",
      repositoryRiskScore: null,
      productionRisk: "UNKNOWN",
      runtimeConfirmedRisk: "NOT_ASSESSED",
      remediationEffectiveness: "NOT_VERIFIED",
    },
    releaseDecision: "BLOCKED",
    releaseDecisionReason: reason,
    syntheticFallbackAllowed: false,
    noctisPromotionAuthority: false,
  };
}

export function evaluateScanIntegrity(
  session: ScanIntegrityInput | null | undefined,
  options: ScanIntegrityOptions = {}
): ScanIntegrityReport {
  // ---- Explicit, labelled reference-fixture mode (never the default) --------------------------------
  if (options.referenceFixtureMode) {
    const r = emptyReport(
      "REFERENCE_FIXTURE",
      "REFERENCE_FIXTURE (bundled demonstration corpus — NOT a repository scan)",
      "SYNTHETIC_FIXTURE",
      "Reference fixture corpus: not derived from any acquired repository."
    );
    r.acceptedFindings = FIXTURE_FINDINGS;
    r.reportedFindingCount = FIXTURE_FINDINGS.length;
    r.risk.status = "NOT_ASSESSED";
    r.integrity.semantic = "NOT_ESTABLISHED";
    return r;
  }

  if (!session) {
    return emptyReport(
      "BLOCKED_NO_ACTIVE_SCAN",
      "NONE",
      "ACQUISITION_FAILED",
      "No active scan session. Run a scan from /scan; the bundled fixture corpus is never substituted."
    );
  }

  const target = session.repoUrl || "UNKNOWN";
  const mode = deriveAcquisitionMode(session);
  const ledger = session.executionLedger;
  const all = session.sastFindings || [];

  const exec: ScanIntegrityReport["execution"] = ledger
    ? {
        eligibleSourceFiles: ledger.totalEligibleFiles,
        acquiredSourceFiles: ledger.filesAcquired,
        analyzedSourceFiles: ledger.filesAnalyzed,
        linesAnalyzed: ledger.linesOfCodeAnalyzed,
        runtimeJobs: ledger.runtimeJobsExecuted,
        coveragePercent: ledger.acquisitionCoveragePercent,
        completionStatus: ledger.completionStatus,
        completionGatePassed: ledger.completionGatePassed,
        gateFailures: ledger.completionGateFailures || [],
      }
    : {
        eligibleSourceFiles: 0,
        acquiredSourceFiles: 0,
        analyzedSourceFiles: 0,
        linesAnalyzed: 0,
        runtimeJobs: 0,
        coveragePercent: 0,
        completionStatus: session.completionStatus || "NO_EXECUTION_LEDGER",
        completionGatePassed: false,
        gateFailures: session.scanMode === "code" ? [] : ["NO_EXECUTION_LEDGER: coverage cannot be established."],
      };

  const quarantined: QuarantinedFinding[] = [];
  const accepted: SASTFinding[] = [];
  let synthetic = 0;
  let verified = 0;

  const quarantine = (f: SASTFinding, code: QuarantineCode, reason: string) =>
    quarantined.push({ id: f.id, file: f.file, line: f.line, cwe: f.cwe, code, reason });

  // ---- Gate 1: acquisition. A failed acquisition quarantines EVERYTHING. ---------------------------------
  const acquisitionFailed =
    !!ledger &&
    (ledger.syntheticFallbackUsed ||
      ledger.filesAcquired === 0 ||
      ledger.totalEligibleFiles === 0 ||
      FAILED_STATUSES.has(ledger.completionStatus));

  if (acquisitionFailed) {
    const code: QuarantineCode = ledger!.syntheticFallbackUsed ? "SYNTHETIC_FALLBACK_USED" : "ACQUISITION_GATE_FAILED";
    for (const f of all) {
      quarantine(
        f,
        code,
        `Scan completion gate ${ledger!.completionStatus} (${ledger!.filesAcquired}/${ledger!.totalEligibleFiles} eligible files acquired); finding cannot be bound to acquired source.`
      );
    }
    const r = emptyReport(
      "BLOCKED_ACQUISITION_FAILED",
      target,
      mode,
      ledger!.completionGateFailures?.[0] ||
        `Acquisition gate failed: ${ledger!.completionStatus} (${ledger!.filesAcquired}/${ledger!.totalEligibleFiles} files).`
    );
    r.execution = exec;
    r.quarantined = quarantined;
    r.reportedFindingCount = all.length;
    r.provenance = { verified: 0, unverified: all.length, rate: all.length ? 0 : null };
    r.integrity = {
      cryptographic: "NOT_EVALUATED",
      semantic: all.length ? "FAIL" : "NOT_ESTABLISHED",
      execution: "FAIL",
      coverage: "FAIL",
    };
    return r;
  }

  // ---- Gate 2: per-finding source provenance & fixture-contamination ---------------------------------
  const manifestPaths =
    ledger?.acquisitionManifest && ledger.acquisitionManifest.some((e) => e.status === "ACQUIRED")
      ? new Set(ledger.acquisitionManifest.filter((e) => e.status === "ACQUIRED").map((e) => e.path.toLowerCase()))
      : null;

  for (const f of all) {
    if (isFixtureCorpusMember(f)) {
      quarantine(f, "FIXTURE_CORPUS_MEMBER", "Finding is a member of the bundled reference-fixture corpus, not of the scanned repository.");
      continue;
    }
    const prov = f.sourceProvenance;
    if (!prov) {
      quarantine(f, "NO_SOURCE_PROVENANCE", "No source-provenance record: file, line and excerpt were never verified against acquired bytes.");
      continue;
    }
    if (prov.status === "SYNTHETIC_TEMPLATE") {
      synthetic += 1;
      accepted.push(f);
      continue;
    }
    if (prov.status !== "VERIFIED") {
      quarantine(f, "PROVENANCE_NOT_VERIFIED", `Source provenance ${prov.status}: ${prov.detail}`);
      continue;
    }
    if (manifestPaths && !manifestPaths.has((f.file || "").toLowerCase())) {
      quarantine(f, "FILE_NOT_IN_ACQUISITION_MANIFEST", `File ${f.file} is not an ACQUIRED entry in the scan's acquisition manifest.`);
      continue;
    }
    verified += 1;
    accepted.push(f);
  }

  const repoObserved = all.length - synthetic;
  const rate = repoObserved > 0 ? verified / repoObserved : null;

  const coverage: DimensionState = !ledger
    ? session.scanMode === "code"
      ? "PARTIAL"
      : "NOT_ESTABLISHED"
    : ledger.acquisitionCoveragePercent >= 100 &&
        ledger.filesFailed === 0 &&
        ledger.filesTruncated === 0 &&
        ledger.filesSkippedDueToCapOrBudget === 0 &&
        !ledger.treeTruncated
      ? "PASS"
      : "PARTIAL";
  const execution: DimensionState = !ledger
    ? "NOT_ESTABLISHED"
    : ledger.completionGatePassed
      ? "PASS"
      : ledger.filesAnalyzed > 0
        ? "PARTIAL"
        : "FAIL";
  const semantic: DimensionState = quarantined.length > 0 ? "FAIL" : "PASS";

  // Every reported finding failed verification -> the scan produced no trustworthy result.
  let verdict: IntegrityVerdict;
  let reason: string;
  if (all.length > 0 && accepted.length === 0) {
    verdict = "BLOCKED_EVIDENCE_INTEGRITY_FAILURE";
    reason = `All ${all.length} reported findings failed source-provenance verification (${quarantined.length} quarantined).`;
  } else if (quarantined.length > 0 || coverage !== "PASS" || execution !== "PASS") {
    verdict = "VALID_PARTIAL_SCOPE";
    reason =
      quarantined.length > 0
        ? `${quarantined.length}/${all.length} findings quarantined (failed AT-TRACE-02 source provenance); release remains blocked until resolved.`
        : `Scope is partial (coverage ${coverage}, execution ${execution}); static-only, runtime unverified.`;
  } else {
    verdict = "VALID";
    reason = "Static-only assessment: findings bound to verified source; runtime verification, patch compilation and production posture not established.";
  }

  const blocked = verdict.startsWith("BLOCKED");
  return {
    gateVersion: "XTRIKE-SCAN-INTEGRITY-GATE-v6.4.0",
    verdict,
    blocked,
    targetRepository: target,
    acquisitionMode: mode,
    acceptedFindings: blocked ? [] : accepted,
    syntheticHypothesisCount: synthetic,
    quarantined,
    reportedFindingCount: all.length,
    provenance: { verified, unverified: repoObserved - verified, rate },
    execution: exec,
    integrity: { cryptographic: "NOT_EVALUATED", semantic, execution, coverage },
    risk: {
      status: blocked ? "NOT_ASSESSED" : "ELIGIBLE_FOR_RISK_ENGINE",
      repositoryRiskScore: null,
      productionRisk: "UNKNOWN",
      runtimeConfirmedRisk: "NOT_ASSESSED",
      remediationEffectiveness: "NOT_VERIFIED",
    },
    releaseDecision: "BLOCKED",
    releaseDecisionReason: reason,
    syntheticFallbackAllowed: false,
    noctisPromotionAuthority: false,
  };
}

/** Canonical machine-readable failure/validity contract (XT-631 §12.1). */
export function buildScanContract(report: ScanIntegrityReport): Record<string, unknown> {
  return {
    target_repository: report.targetRepository,
    scan_status: report.blocked ? "FAILED" : report.verdict === "REFERENCE_FIXTURE" ? "REFERENCE_FIXTURE" : "COMPLETED_STATIC_ONLY",
    acquisition_mode: report.acquisitionMode,
    completion_gate: {
      status: report.execution.completionStatus,
      passed: report.execution.completionGatePassed,
      failures: report.execution.gateFailures,
    },
    execution: {
      eligible_source_files: report.execution.eligibleSourceFiles,
      analyzed_source_files: report.execution.analyzedSourceFiles,
      lines_analyzed: report.execution.linesAnalyzed,
      runtime_jobs: report.execution.runtimeJobs,
    },
    findings: {
      accepted: report.acceptedFindings.map((f) => f.id),
      quarantined_candidates: report.quarantined.length,
      synthetic_hypotheses: report.syntheticHypothesisCount,
    },
    provenance: report.provenance,
    risk: {
      repository_risk_score: report.risk.status === "NOT_ASSESSED" ? null : "DELEGATED_TO_RISK_ENGINE_ACCEPTED_FINDINGS_ONLY",
      production_risk_score: null,
      status: report.risk.status,
      production_risk: report.risk.productionRisk,
    },
    integrity: report.integrity,
    release_decision: report.releaseDecision,
    release_decision_reason: report.releaseDecisionReason,
    synthetic_fallback_allowed: report.syntheticFallbackAllowed,
    noctis_promotion_authority: report.noctisPromotionAuthority,
  };
}
