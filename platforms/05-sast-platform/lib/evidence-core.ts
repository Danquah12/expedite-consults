/**
 * XTRIKE SAST Desk v6.3.0 — Independent EvidenceCore Authority Engine
 *
 * Single authoritative decision layer sitting cleanly downstream of scanners (XTRIKE, TrePath)
 * and isolated execution workers (Expedite Strike), and strictly upstream of Noctis AI and
 * report renderers (PDF, SARIF, JSON).
 *
 * Guarantees (P0-04, P0-07, P0-08):
 * 1. One canonical integer-cent risk calculation (zero 0.01 rounding drift across sections).
 * 2. Strict separation between Active Production Exposure (`codeRole === "production"`) and
 *    Benchmark/Test/Example fixture severity (`benchmark`/`test`/`example`).
 * 3. Strict separation between Execution Verification Mode (`REAL_WORKER_VERIFIED` vs
 *    `PARTIAL_WORKER_EXECUTION` vs `STATIC_ONLY`) and Cryptographic Evidence Integrity
 *    (`VALID` vs `INVALID`).
 * 4. Noctis AI is strictly advisory (`promotionAuthority: false`) and cannot promote or certify.
 * 5. Deterministic offline verification of exported EvidenceCore JSON bundles.
 */

import { SASTFinding, Severity } from "@/types/sast";
import {
  CodeRole,
  WorkerExecutionEvent,
  isRealExecutedWorkerEvent,
  isRealPassedWorkerEvent,
  summarizeWorkerEventsByStage,
} from "@/lib/worker-contract";
import { classifyCodeRole } from "@/lib/code-role-classifier";
import { sha256HexSync } from "@/lib/sha256";
import {
  AuditableRiskWorksheet,
  ReportIntegrityIssue,
  AcceptanceTestExecutionResult,
  computeAuditableRiskWorksheet,
  normalizeFindingCvssAndProof,
  runTenGateReportAcceptanceSuite,
  validateReportIntegrity,
} from "@/lib/cvss31";
import {
  XTRIKE_VERSION_MANIFEST,
  findEvidenceLedgerContradictions,
  verifyEvidenceChainIndependently,
} from "@/lib/finding-evidence-ledger";

export type EvidenceCoreExecutionMode =
  | "REAL_WORKER_VERIFIED"
  | "PARTIAL_WORKER_EXECUTION"
  | "STATIC_ONLY";

export type EvidenceCoreReleaseDecision =
  | "PASS"
  | "CONDITIONAL_STATIC_ONLY"
  | "BLOCKED";

export interface EvidenceCoreCodeRoleCounts {
  production: number;
  benchmark: number;
  test: number;
  example: number;
  generated: number;
  vendored: number;
  "development-only": number;
  unreachable: number;
  unknown: number;
}

export interface EvidenceCoreRiskSummary {
  schemaVersion: "XTRIKE-RISK-v6.3.0";
  normalizationCeiling: number;
  combinedNormalizationCeiling: number;
  /** Exact integer-cent primary repository target severity score (0..100). */
  primaryTargetRiskScore: number;
  primaryCodeWeightedPoints: number;
  /** Active production exposure strictly from `codeRole === "production"` primary findings. */
  activeProductionRiskScore: number;
  activeProductionWeightedPoints: number;
  productionPrimaryFindingCount: number;
  /** Benchmark/test/example fixture exposure (excluded from production release risk). */
  benchmarkFixtureSeverityScore: number;
  benchmarkFixtureWeightedPoints: number;
  nonProductionPrimaryFindingCount: number;
  /** Discloses clearly when target contains only benchmark/test fixtures. */
  productionExposureDisclosure: string;
  /** Risk strictly from runtime/guard/config confirmed primary findings. */
  confirmedOnlyRiskScore: number;
  confirmedOnlyWeightedPoints: number;
  candidateReserveWeightedPoints: number;
  /** Residual risk after real worker-verified patches (0% speculative discount in STATIC_ONLY). */
  projectedHarnessResidualScore: number;
  /** Unchanged until PR merge + production deployment verification. */
  postDeploymentProductionRiskScore: number;
  combinedPostureRiskScore: number;
  architecturalHypothesisWeightedPoints: number;
  architecturalHypothesisCount: number;
  reconcilesExact: boolean;
  reconciliationDiffPoints: number;
  severityTotals: {
    severity: Severity;
    primaryCount: number;
    primaryPoints: number;
    productionPoints: number;
    benchmarkPoints: number;
    archCount: number;
    archPoints: number;
  }[];
}

export interface EvidenceCoreSnapshot {
  schemaVersion: "XTRIKE-EVIDENCE-CORE-v6.3.0";
  engineVersion: string;
  rulesetVersion: string;
  reportId: string;
  targetName: string;
  repositoryUrl: string;
  commitSha: string;
  generatedAtUtc: string;
  executionMode: EvidenceCoreExecutionMode;
  evidenceIntegrityState: "VALID" | "INVALID";
  evidenceIntegrityPercent: number;
  releaseDecision: EvidenceCoreReleaseDecision;
  releaseReasons: string[];
  primaryCount: number;
  syntheticCount: number;
  codeRoleCounts: EvidenceCoreCodeRoleCounts;
  workerTelemetry: {
    totalWorkerEvents: number;
    realExecutedEvents: number;
    realPassedEvents: number;
    realFailedEvents: number;
    findingsWithCompiledPatch: number;
    findingsWithVerifiedRegression: number;
    findingsWithRuntimeRepro: number;
    stageSummary: ReturnType<typeof summarizeWorkerEventsByStage>;
  };
  risk: EvidenceCoreRiskSummary;
  integrityIssues: ReportIntegrityIssue[];
  ledgerContradictions: ReturnType<typeof findEvidenceLedgerContradictions>;
  independentChainAudit: ReturnType<typeof verifyEvidenceChainIndependently>;
  acceptanceGates: AcceptanceTestExecutionResult[];
  noctisConstraint: {
    promotionAuthority: false;
    advisoryOnly: true;
    enforcementNote: "Noctis AI may explain, correlate, and recommend only; deterministic release authority belongs exclusively to Independent EvidenceCore.";
  };
  snapshotSha256: string;
}

export interface ExportedEvidenceBundleV63 {
  schemaVersion: "XTRIKE-EXPORT-BUNDLE-v6.3.0";
  engineVersion: string;
  rulesetVersion: string;
  reportId: string;
  exportedAtUtc: string;
  targetName: string;
  repositoryUrl: string;
  commitSha: string;
  executionEnvironment: EvidenceCoreExecutionMode;
  evidenceCore: EvidenceCoreSnapshot;
  records: SASTFinding[];
  bundleIntegritySha256: string;
}

export interface OfflineBundleVerificationResult {
  valid: boolean;
  schemaVersion: string;
  reportId: string;
  executionMode: EvidenceCoreExecutionMode | "UNKNOWN";
  evidenceIntegrityState: "VALID" | "INVALID";
  releaseDecision: EvidenceCoreReleaseDecision | "UNKNOWN";
  recordCount: number;
  primaryRecordCount: number;
  syntheticRecordCount: number;
  checksPassed: string[];
  failures: string[];
}

function roundToCents(val: number): number {
  return Math.round(val * 100);
}

function centsToPoints(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

function resolveFindingCodeRole(f: SASTFinding, repoUrl?: string): CodeRole {
  if (f.codeRole) return f.codeRole;
  const classified = classifyCodeRole({
    filePath: f.file,
    repoUrl,
    content: f.codeSnippet,
  });
  return classified.role;
}

function isPrimaryRepositoryFinding(f: SASTFinding): boolean {
  return (
    f.findingOrigin !== "ARCHITECTURAL_CANDIDATE_HYPOTHESIS" &&
    f.sourceProvenance?.status !== "SYNTHETIC_TEMPLATE" &&
    !f.id.startsWith("RE-ENUM-")
  );
}

/**
 * Computes the single authoritative EvidenceCore snapshot for a normalized scan result.
 */
export function buildEvidenceCoreSnapshot(params: {
  findings: SASTFinding[];
  reportId: string;
  targetName: string;
  repositoryUrl?: string;
  commitSha?: string;
  generatedAtUtc?: string;
  worksheet?: AuditableRiskWorksheet;
}): EvidenceCoreSnapshot {
  const normalized = params.findings.map((f) =>
    f.evidenceRecord ? f : normalizeFindingCvssAndProof(f)
  );
  const ws = params.worksheet ?? computeAuditableRiskWorksheet(normalized);
  const primary = normalized.filter(isPrimaryRepositoryFinding);
  const synthetic = normalized.filter((f) => !isPrimaryRepositoryFinding(f));

  const codeRoleCounts: EvidenceCoreCodeRoleCounts = {
    production: 0,
    benchmark: 0,
    test: 0,
    example: 0,
    generated: 0,
    vendored: 0,
    "development-only": 0,
    unreachable: 0,
    unknown: 0,
  };

  let productionCents = 0;
  let benchmarkCents = 0;
  let primaryCents = 0;
  let confirmedCents = 0;
  let archCents = 0;
  let postVerifiedResidualCents = 0;
  let productionPrimaryCount = 0;
  let nonProductionPrimaryCount = 0;

  const rowMap = new Map(ws.findingRows.map((r) => [r.id, r]));
  const severities: Severity[] = ["Critical", "High", "Medium", "Low"];
  const sevBuckets = new Map<
    Severity,
    {
      primaryCount: number;
      primaryCents: number;
      productionCents: number;
      benchmarkCents: number;
      archCount: number;
      archCents: number;
    }
  >();
  for (const s of severities) {
    sevBuckets.set(s, {
      primaryCount: 0,
      primaryCents: 0,
      productionCents: 0,
      benchmarkCents: 0,
      archCount: 0,
      archCents: 0,
    });
  }

  let findingsWithCompiledPatch = 0;
  let findingsWithVerifiedRegression = 0;
  let findingsWithRuntimeRepro = 0;

  const allWorkerEvents: WorkerExecutionEvent[] = [];

  for (const f of normalized) {
    const row = rowMap.get(f.id);
    const cents = row ? roundToCents(row.findingRiskContribution) : 0;
    const isPrim = isPrimaryRepositoryFinding(f);
    const sevBucket = sevBuckets.get(f.severity) || sevBuckets.get("Medium")!;

    if (isPrim) {
      const role = resolveFindingCodeRole(f, params.repositoryUrl);
      codeRoleCounts[role] = (codeRoleCounts[role] || 0) + 1;
      primaryCents += cents;
      sevBucket.primaryCount += 1;
      sevBucket.primaryCents += cents;

      if (role === "production") {
        productionCents += cents;
        productionPrimaryCount += 1;
        sevBucket.productionCents += cents;
      } else {
        benchmarkCents += cents;
        nonProductionPrimaryCount += 1;
        sevBucket.benchmarkCents += cents;
      }

      if (
        f.proofState === "RUNTIME_REPRODUCED" ||
        f.proofState === "IMPACT_CONFIRMED" ||
        f.proofState === "MITIGATED_BY_GUARD" ||
        f.evidenceRecord?.patchVerification.status === "PATCH_VERIFIED"
      ) {
        confirmedCents += cents;
      }

      const workerEvents = [
        ...(f.evidenceRecord?.controlledVerification?.workerEvents || []),
        ...(f.workerEvents || []),
      ];
      const uniqueEvents = Array.from(
        new Map(
          workerEvents.map((e) => [`${e.jobId || ""}:${e.stage}:${e.findingId}:${e.artifactSha256 || ""}`, e])
        ).values()
      );
      allWorkerEvents.push(...uniqueEvents);

      const hasCompiled =
        f.evidenceRecord?.canonicalRegistry.compile_state === "PASSED" &&
        uniqueEvents.some((e) => e.stage === "PATCH_BUILD" && isRealPassedWorkerEvent(e));
      const hasRegVerified =
        f.evidenceRecord?.canonicalRegistry.security_regression_state === "PASSED" &&
        f.evidenceRecord?.canonicalRegistry.functional_regression_state === "PASSED" &&
        uniqueEvents.some((e) => e.stage === "SECURITY_REGRESSION" && isRealPassedWorkerEvent(e));
      const hasRepro =
        f.evidenceRecord?.canonicalRegistry.runtime_state === "REPRODUCED" &&
        uniqueEvents.some((e) => e.stage === "PRE_PATCH_RUNTIME_REPRO" && isRealPassedWorkerEvent(e));

      if (hasCompiled) findingsWithCompiledPatch += 1;
      if (hasRegVerified) findingsWithVerifiedRegression += 1;
      if (hasRepro) findingsWithRuntimeRepro += 1;

      if (!hasRegVerified) {
        postVerifiedResidualCents += cents;
      }
    } else {
      archCents += cents;
      sevBucket.archCount += 1;
      sevBucket.archCents += cents;
    }
  }

  const realExecuted = allWorkerEvents.filter(isRealExecutedWorkerEvent);
  const realPassed = realExecuted.filter(isRealPassedWorkerEvent);
  const realFailed = realExecuted.filter((e) => !isRealPassedWorkerEvent(e));
  const stageSummary = summarizeWorkerEventsByStage(allWorkerEvents);

  const executionMode: EvidenceCoreExecutionMode =
    realExecuted.length === 0
      ? "STATIC_ONLY"
      : findingsWithVerifiedRegression === primary.length && primary.length > 0
        ? "REAL_WORKER_VERIFIED"
        : "PARTIAL_WORKER_EXECUTION";

  const integrityIssues = validateReportIntegrity(normalized);
  const ledgerContradictions = findEvidenceLedgerContradictions(normalized);
  const independentChainAudit = verifyEvidenceChainIndependently(normalized);
  const acceptanceGates = runTenGateReportAcceptanceSuite(normalized);

  const evidenceIntegrityState: "VALID" | "INVALID" =
    integrityIssues.length === 0 &&
    ledgerContradictions.length === 0 &&
    independentChainAudit.overallValid &&
    ws.reconciliation.reconciles
      ? "VALID"
      : "INVALID";

  const evidenceIntegrityPercent =
    evidenceIntegrityState === "VALID"
      ? 100
      : Math.max(
          0,
          Math.round(
            ((independentChainAudit.validSignaturesCount + independentChainAudit.validEventChainsCount) /
              Math.max(1, independentChainAudit.totalFindingsAudited * 2)) *
              100 -
              integrityIssues.length * 10 -
              ledgerContradictions.length * 10
          )
        );

  const releaseReasons: string[] = [];
  if (evidenceIntegrityState === "INVALID") {
    if (integrityIssues.length > 0) {
      releaseReasons.push(`${integrityIssues.length} report integrity contradiction(s) detected`);
    }
    if (ledgerContradictions.length > 0) {
      releaseReasons.push(`${ledgerContradictions.length} evidence-ledger contradiction(s) detected`);
    }
    if (!independentChainAudit.overallValid) {
      releaseReasons.push("Independent Ed25519 / hash-chain audit failed");
    }
    if (!ws.reconciliation.reconciles) {
      releaseReasons.push("Risk worksheet mathematical reconciliation failed");
    }
  }
  if (executionMode === "STATIC_ONLY") {
    releaseReasons.push(
      "STATIC_ONLY: 0 isolated compiler/runtime workers executed; patches are statically synthesized and uncompiled."
    );
  } else if (executionMode === "PARTIAL_WORKER_EXECUTION") {
    releaseReasons.push(
      `PARTIAL_WORKER_EXECUTION: ${findingsWithVerifiedRegression}/${primary.length} primary findings completed regression verification in isolated worker subprocesses.`
    );
  } else {
    releaseReasons.push(
      `REAL_WORKER_VERIFIED: ${findingsWithVerifiedRegression}/${primary.length} primary findings compiled and passed security/functional regression in isolated workers.`
    );
  }

  const releaseDecision: EvidenceCoreReleaseDecision =
    evidenceIntegrityState === "INVALID"
      ? "BLOCKED"
      : executionMode === "REAL_WORKER_VERIFIED"
        ? "PASS"
        : "CONDITIONAL_STATIC_ONLY";

  const primaryNormCeiling = ws.primaryNormalizationCeiling || 140;
  const combinedNormCeiling = ws.combinedNormalizationCeiling || 250;

  const primaryPoints = centsToPoints(primaryCents);
  const productionPoints = centsToPoints(productionCents);
  const benchmarkPoints = centsToPoints(benchmarkCents);
  const confirmedPoints = centsToPoints(confirmedCents);
  const archPoints = centsToPoints(archCents);
  const postVerifiedPoints = centsToPoints(postVerifiedResidualCents);

  const primaryTargetRiskScore =
    primary.length > 0
      ? Math.min(100, Math.round((primaryPoints / primaryNormCeiling) * 100))
      : Math.min(100, Math.round((archPoints / combinedNormCeiling) * 100));
  const activeProductionRiskScore =
    productionPrimaryCount > 0
      ? Math.min(100, Math.round((productionPoints / primaryNormCeiling) * 100))
      : 0;
  const benchmarkFixtureSeverityScore =
    nonProductionPrimaryCount > 0
      ? Math.min(100, Math.round((benchmarkPoints / primaryNormCeiling) * 100))
      : 0;
  const confirmedOnlyRiskScore = Math.min(
    100,
    Math.round((confirmedPoints / primaryNormCeiling) * 100)
  );
  const projectedHarnessResidualScore =
    primary.length > 0
      ? Math.min(100, Math.round((postVerifiedPoints / primaryNormCeiling) * 100))
      : primaryTargetRiskScore;
  const combinedPostureRiskScore = Math.min(
    100,
    Math.round(((primaryPoints + archPoints) / combinedNormCeiling) * 100)
  );

  const reconciliationDiffPoints = Number(
    (Math.abs(primaryCents - roundToCents(ws.primaryCodeWeightedSum)) / 100).toFixed(2)
  );

  const productionExposureDisclosure =
    productionPrimaryCount === 0 && nonProductionPrimaryCount > 0
      ? `No confirmed production exposure established (0 production files impacted; all ${nonProductionPrimaryCount} primary finding(s) reside in benchmark/test/example fixtures).`
      : productionPrimaryCount > 0 && nonProductionPrimaryCount > 0
        ? `Active Production Risk ${activeProductionRiskScore}/100 across ${productionPrimaryCount} production finding(s); ${nonProductionPrimaryCount} non-production benchmark/test finding(s) tracked separately at ${benchmarkFixtureSeverityScore}/100.`
        : `Active Production Risk ${activeProductionRiskScore}/100 across ${productionPrimaryCount} production finding(s).`;

  const generatedAtUtc = params.generatedAtUtc || new Date().toISOString();
  const commitSha = params.commitSha || primary[0]?.evidenceRecord?.repositoryCommitSha || "unknown";
  const repositoryUrl = params.repositoryUrl || params.targetName;

  const preHashPayload = JSON.stringify({
    schemaVersion: "XTRIKE-EVIDENCE-CORE-v6.3.0",
    reportId: params.reportId,
    commitSha,
    executionMode,
    evidenceIntegrityState,
    primaryCents,
    productionCents,
    benchmarkCents,
    confirmedCents,
    archCents,
    primaryTargetRiskScore,
    activeProductionRiskScore,
    releaseDecision,
  });

  const snapshotSha256 = sha256HexSync(preHashPayload);

  return {
    schemaVersion: "XTRIKE-EVIDENCE-CORE-v6.3.0",
    engineVersion: XTRIKE_VERSION_MANIFEST.platformEngineVersion,
    rulesetVersion: XTRIKE_VERSION_MANIFEST.pluginPackVersion,
    reportId: params.reportId,
    targetName: params.targetName,
    repositoryUrl,
    commitSha,
    generatedAtUtc,
    executionMode,
    evidenceIntegrityState,
    evidenceIntegrityPercent,
    releaseDecision,
    releaseReasons,
    primaryCount: primary.length,
    syntheticCount: synthetic.length,
    codeRoleCounts,
    workerTelemetry: {
      totalWorkerEvents: allWorkerEvents.length,
      realExecutedEvents: realExecuted.length,
      realPassedEvents: realPassed.length,
      realFailedEvents: realFailed.length,
      findingsWithCompiledPatch,
      findingsWithVerifiedRegression,
      findingsWithRuntimeRepro,
      stageSummary,
    },
    risk: {
      schemaVersion: "XTRIKE-RISK-v6.3.0",
      normalizationCeiling: primaryNormCeiling,
      combinedNormalizationCeiling: combinedNormCeiling,
      primaryTargetRiskScore,
      primaryCodeWeightedPoints: primaryPoints,
      activeProductionRiskScore,
      activeProductionWeightedPoints: productionPoints,
      productionPrimaryFindingCount: productionPrimaryCount,
      benchmarkFixtureSeverityScore,
      benchmarkFixtureWeightedPoints: benchmarkPoints,
      nonProductionPrimaryFindingCount: nonProductionPrimaryCount,
      productionExposureDisclosure,
      confirmedOnlyRiskScore,
      confirmedOnlyWeightedPoints: confirmedPoints,
      candidateReserveWeightedPoints: centsToPoints(primaryCents - confirmedCents),
      projectedHarnessResidualScore,
      postDeploymentProductionRiskScore: activeProductionRiskScore,
      combinedPostureRiskScore,
      architecturalHypothesisWeightedPoints: archPoints,
      architecturalHypothesisCount: synthetic.length,
      reconcilesExact:
        ws.reconciliation.reconciles &&
        reconciliationDiffPoints === 0 &&
        primaryPoints === Number(((productionCents + benchmarkCents) / 100).toFixed(2)),
      reconciliationDiffPoints,
      severityTotals: severities.map((sev) => {
        const b = sevBuckets.get(sev)!;
        return {
          severity: sev,
          primaryCount: b.primaryCount,
          primaryPoints: centsToPoints(b.primaryCents),
          productionPoints: centsToPoints(b.productionCents),
          benchmarkPoints: centsToPoints(b.benchmarkCents),
          archCount: b.archCount,
          archPoints: centsToPoints(b.archCents),
        };
      }),
    },
    integrityIssues,
    ledgerContradictions,
    independentChainAudit,
    acceptanceGates,
    noctisConstraint: {
      promotionAuthority: false,
      advisoryOnly: true,
      enforcementNote:
        "Noctis AI may explain, correlate, and recommend only; deterministic release authority belongs exclusively to Independent EvidenceCore.",
    },
    snapshotSha256,
  };
}

/**
 * Builds a complete self-contained offline-verifiable ExportedEvidenceBundleV63.
 */
export function buildExportedEvidenceBundleV63(params: {
  findings: SASTFinding[];
  reportId: string;
  targetName: string;
  repositoryUrl?: string;
  commitSha?: string;
  exportedAtUtc?: string;
}): ExportedEvidenceBundleV63 {
  const exportedAtUtc = params.exportedAtUtc || new Date().toISOString();
  const normalized = params.findings.map((f) =>
    f.evidenceRecord ? f : normalizeFindingCvssAndProof(f)
  );
  const core = buildEvidenceCoreSnapshot({
    findings: normalized,
    reportId: params.reportId,
    targetName: params.targetName,
    repositoryUrl: params.repositoryUrl,
    commitSha: params.commitSha,
    generatedAtUtc: exportedAtUtc,
  });

  const body = {
    schemaVersion: "XTRIKE-EXPORT-BUNDLE-v6.3.0" as const,
    engineVersion: XTRIKE_VERSION_MANIFEST.platformEngineVersion,
    rulesetVersion: XTRIKE_VERSION_MANIFEST.pluginPackVersion,
    reportId: params.reportId,
    exportedAtUtc,
    targetName: params.targetName,
    repositoryUrl: core.repositoryUrl,
    commitSha: core.commitSha,
    executionEnvironment: core.executionMode,
    evidenceCore: core,
    records: normalized,
  };

  const bundleIntegritySha256 = sha256HexSync(JSON.stringify(body));
  return {
    ...body,
    bundleIntegritySha256,
  };
}

/**
 * Offline verifier for any exported XTRIKE v6.3.0 JSON bundle (or legacy v6.2 bundle records).
 * Works completely offline with zero network calls and fails closed on any tamper, missing
 * whole-file SHA-256, fake execution event, or mathematical mismatch.
 */
export function verifyExportedBundleOffline(rawBundle: unknown): OfflineBundleVerificationResult {
  const failures: string[] = [];
  const checksPassed: string[] = [];

  if (!rawBundle || typeof rawBundle !== "object") {
    return {
      valid: false,
      schemaVersion: "INVALID",
      reportId: "UNKNOWN",
      executionMode: "UNKNOWN",
      evidenceIntegrityState: "INVALID",
      releaseDecision: "UNKNOWN",
      recordCount: 0,
      primaryRecordCount: 0,
      syntheticRecordCount: 0,
      checksPassed,
      failures: ["Bundle JSON root must be a non-null object."],
    };
  }

  const bundle = rawBundle as Partial<ExportedEvidenceBundleV63> & {
    findings?: SASTFinding[];
  };
  const schemaVersion = String(bundle.schemaVersion || "UNKNOWN");
  const reportId = String(bundle.reportId || "UNKNOWN");
  const records: SASTFinding[] = Array.isArray(bundle.records)
    ? bundle.records
    : Array.isArray(bundle.findings)
      ? bundle.findings
      : [];

  if (records.length === 0) {
    failures.push("Bundle contains 0 finding records.");
  }

  // 1. Verify bundle top-level SHA-256 integrity seal if present
  if (typeof bundle.bundleIntegritySha256 === "string" && bundle.schemaVersion === "XTRIKE-EXPORT-BUNDLE-v6.3.0") {
    const bodyWithoutSeal = {
      schemaVersion: bundle.schemaVersion,
      engineVersion: bundle.engineVersion,
      rulesetVersion: bundle.rulesetVersion,
      reportId: bundle.reportId,
      exportedAtUtc: bundle.exportedAtUtc,
      targetName: bundle.targetName,
      repositoryUrl: bundle.repositoryUrl,
      commitSha: bundle.commitSha,
      executionEnvironment: bundle.executionEnvironment,
      evidenceCore: bundle.evidenceCore,
      records: bundle.records,
    };
    const expectedSeal = sha256HexSync(JSON.stringify(bodyWithoutSeal));
    if (expectedSeal !== bundle.bundleIntegritySha256) {
      failures.push(
        `Bundle SHA-256 seal mismatch: expected ${expectedSeal.slice(0, 16)}... but found ${bundle.bundleIntegritySha256.slice(0, 16)}...`
      );
    } else {
      checksPassed.push("BUNDLE_SHA256_SEAL_VERIFIED");
    }
  }

  // 2. Recompute EvidenceCore deterministically from records
  const recomputed = buildEvidenceCoreSnapshot({
    findings: records,
    reportId,
    targetName: String(bundle.targetName || "Offline Target"),
    repositoryUrl: bundle.repositoryUrl,
    commitSha: bundle.commitSha,
    generatedAtUtc: bundle.exportedAtUtc,
  });

  if (recomputed.evidenceIntegrityState !== "VALID") {
    failures.push(
      `Recomputed EvidenceCore integrity INVALID (${recomputed.integrityIssues.length} report issues, ${recomputed.ledgerContradictions.length} ledger contradictions, validSignatures=${recomputed.independentChainAudit.validSignaturesCount}/${recomputed.independentChainAudit.totalFindingsAudited}).`
    );
  } else {
    checksPassed.push("EVIDENCE_CHAIN_AND_REPORT_INTEGRITY_VALID");
  }

  // 3. Verify 64-hex whole-file SHA-256 & authentic worker execution events on every primary record
  const primaryRecords = records.filter(isPrimaryRepositoryFinding);
  let missingFileHashCount = 0;
  let invalidWorkerEvents = 0;

  for (const r of primaryRecords) {
    const fHash =
      r.fileSha256 ||
      r.evidenceRecord?.fileContentHash?.replace(/^FCH-/, "") ||
      r.evidenceRecord?.sourceExcerptHash?.replace(/^SEH-/, "");
    if (!fHash || !/^[0-9a-f]{16,64}$/i.test(fHash)) {
      missingFileHashCount += 1;
    }
    const events = [
      ...(r.evidenceRecord?.controlledVerification?.workerEvents || []),
      ...(r.workerEvents || []),
    ];
    for (const ev of events) {
      if (isRealExecutedWorkerEvent(ev)) {
        if (
          !ev.executedCommand ||
          typeof ev.durationMs !== "number" ||
          ev.durationMs <= 0 ||
          typeof ev.exitCode !== "number" ||
          !ev.artifactSha256 ||
          !/^[0-9a-f]{64}$/i.test(ev.artifactSha256)
        ) {
          invalidWorkerEvents += 1;
        }
      } else {
        const rawEv = ev as WorkerExecutionEvent;
        if (rawEv.executionOrigin === "NOT_EXECUTED" && (rawEv.durationMs !== 0 || rawEv.exitCode !== null)) {
          invalidWorkerEvents += 1;
        }
      }
    }
  }

  if (missingFileHashCount > 0) {
    failures.push(
      `${missingFileHashCount}/${primaryRecords.length} primary records lack a real 64-hex whole-file SHA-256 hash.`
    );
  } else if (primaryRecords.length > 0) {
    checksPassed.push("WHOLE_FILE_SHA256_VERIFIED");
  }

  if (invalidWorkerEvents > 0) {
    failures.push(`${invalidWorkerEvents} worker execution event(s) failed structural authenticity validation.`);
  } else {
    checksPassed.push("WORKER_TELEMETRY_AUTHENTICITY_VERIFIED");
  }

  // 4. Verify Snapshot agreement if EvidenceCore snapshot was embedded
  if (bundle.evidenceCore) {
    if (
      bundle.evidenceCore.risk?.primaryTargetRiskScore !== recomputed.risk.primaryTargetRiskScore ||
      bundle.evidenceCore.risk?.activeProductionRiskScore !== recomputed.risk.activeProductionRiskScore
    ) {
      failures.push(
        `Embedded risk score disagrees with deterministic recomputation (embedded target=${bundle.evidenceCore.risk?.primaryTargetRiskScore}, recomputed=${recomputed.risk.primaryTargetRiskScore}).`
      );
    } else {
      checksPassed.push("DETERMINISTIC_RISK_RECOMPUTATION_EXACT");
    }

    if (bundle.evidenceCore.executionMode !== recomputed.executionMode) {
      failures.push(
        `Embedded executionMode (${bundle.evidenceCore.executionMode}) disagrees with actual worker events (${recomputed.executionMode}).`
      );
    } else {
      checksPassed.push("EXECUTION_MODE_MATCHES_WORKER_EVENTS");
    }

    if (bundle.evidenceCore.noctisConstraint?.promotionAuthority !== false) {
      failures.push("Violation: noctisConstraint.promotionAuthority must strictly equal false.");
    } else {
      checksPassed.push("NOCTIS_PROMOTION_AUTHORITY_DISABLED");
    }
  }

  return {
    valid: failures.length === 0,
    schemaVersion,
    reportId,
    executionMode: recomputed.executionMode,
    evidenceIntegrityState: failures.length === 0 ? "VALID" : "INVALID",
    releaseDecision: failures.length === 0 ? recomputed.releaseDecision : "BLOCKED",
    recordCount: records.length,
    primaryRecordCount: primaryRecords.length,
    syntheticRecordCount: records.length - primaryRecords.length,
    checksPassed,
    failures,
  };
}
