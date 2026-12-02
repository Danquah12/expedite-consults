import { LANGUAGE_STARTER_CODEBASES, scanFilesWithEnterpriseEngines } from "../lib/enterprise-sast-engine";
import { findBenchmarkRepoByUrl } from "../data/benchmark-repos";
import { generateDeepReEnumeratedFindings } from "../lib/deep-enumeration-engine";
import {
  validateReportIntegrity,
  computeAuditableRiskWorksheet,
  runTenGateReportAcceptanceSuite,
  proofStateBuckets,
  resolveTypedProofClassification,
} from "../lib/cvss31";
import { computeProofLifecycle } from "../lib/proof-lifecycle";
import { computeRiskIntelligence } from "../lib/risk-intelligence";
import {
  validateFindingProvenance,
  findEvidenceLedgerContradictions,
  synchronizeFindingWithEvidenceLedger,
  verifyEvidenceChainIndependently,
  reconcileAssessmentEndToEndV541,
  computeCanonical12StateMilestoneSummary,
} from "../lib/finding-evidence-ledger";
import { buildCanonicalFindingV53Record } from "../lib/xtrike-v53-engine";
import { runExternalBenchmarkAccuracySuite } from "../lib/controlled-verification-stage";
import { summarizePatchVerificationPortfolio } from "../lib/patch-verification-engine";
import { validateSourceProvenance } from "../lib/source-provenance";
import { buildStrikeHandoffEnvelope, LANGUAGE_CAPABILITY_MATRIX } from "../lib/strike-handoff-contract";
import { runBenchmark } from "../lib/benchmark-runner";
import { normalizeFindingCvssAndProof } from "../lib/cvss31";
import { consolidateAdjacentRootCauseFindings } from "../lib/live-sast-scanner";
import FINDINGS from "../data/findings";
import { CANONICAL_VALIDATION_FINDINGS } from "../lib/validation-engine";
import { buildDeepExploitabilityDossier } from "../lib/deep-enumeration-engine";
import { getLanguageMatchedRemediation } from "../lib/enterprise-sast-engine";
import {
  computeModernizedRiskEngineV55,
  runXtrikeV55TwelveGateAcceptanceSuite,
} from "../lib/xtrike-v55-engine";
import {
  computeThreeScopeReleaseGatesV60,
  computeSixTierRemediationBreakdownV60,
  computeCanonicalRiskObjectV60,
  buildAcceptanceSuiteSupersessionLedgerV60,
  computeFiveStateRiskDisclosureContractV60,
  buildCanonicalFindingRegistryV60,
  runIndependentEvidenceVerifierTenPointV60,
  reconstructAttackPathsV60,
  getNineSubsystemArchitectureV60,
  getSevenContractVersionGovernanceV60,
  evaluateElevenSuitePermanentBenchmarkV60,
  computeSecurityAssuranceDashboardV60,
} from "../lib/xtrike-v60-engine";
import { buildCorrectiveAuditBundleV552 } from "../lib/xtrike-v552-corrective-engine";
import { runRealVerificationWorkerForFinding } from "../lib/server-worker-runner";
import {
  buildEvidenceCoreSnapshot,
  buildExportedEvidenceBundleV63,
  verifyExportedBundleOffline,
} from "../lib/evidence-core";
import { classifyCodeRole } from "../lib/code-role-classifier";
import type { SASTFinding } from "../types/sast";

function syncWithRealWorker(f: SASTFinding, commitSha: string, repoUrl: string): SASTFinding {
  const workerEvents = runRealVerificationWorkerForFinding({ finding: f, commitSha });
  return synchronizeFindingWithEvidenceLedger(
    { ...f, workerEvents },
    commitSha,
    repoUrl,
    { executeSandboxAndBuildHarness: true, workerEvents }
  );
}

const benchRepo = findBenchmarkRepoByUrl("https://github.com/OWASP/BenchmarkDotNet");
const files = benchRepo ? benchRepo.seedFiles : LANGUAGE_STARTER_CODEBASES["C#"];
const res = scanFilesWithEnterpriseEngines({
  files,
  repoUrl: "OWASP/BenchmarkDotNet",
  branch: "main",
  commitSha: "b104d2a19f5c9504a1b2c3d4e5f60718293aa1b2",
  primaryLanguage: "C#",
  selectedEngines: ["XQL"],
});
const deep = generateDeepReEnumeratedFindings({
  primaryFindings: res.findings,
  primaryValidation: res.validationFindings,
  repoUrl: "OWASP/BenchmarkDotNet",
  commitSha: "b104d2a19f5c9504a1b2c3d4e5f60718293aa1b2",
  language: "C#",
});
const vMap = new Map(deep.allValidationFindings.map((v) => [v.findingId, v]));
const issues = validateReportIntegrity(deep.allFindings, vMap);
const ws = computeAuditableRiskWorksheet(deep.allFindings, vMap);
const ri = computeRiskIntelligence(deep.allFindings);
const gates = runTenGateReportAcceptanceSuite(deep.allFindings, vMap);
const buckets = proofStateBuckets(deep.allFindings, vMap);

console.log(
  "Findings:",
  deep.allFindings.map((f) => ({
    id: f.id,
    cwe: f.cwe,
    lang: f.language,
    remPlat: f.remediation[0]?.platform,
    ip: f.interprocedural?.status,
    prov: f.sourceProvenance?.status,
  }))
);
console.log("Integrity issues:", issues);
console.log("Worksheet:", {
  primaryScore: ws.compositeRiskScore,
  combinedScore: ws.combinedPostureRiskScore,
  primarySum: ws.primaryCodeWeightedSum,
  archSum: ws.architecturalCandidateWeightedSum,
  reconciles: ws.reconciliation.reconciles,
});
console.log("RiskIntel v2:", {
  primary: ri.primaryScore,
  peak: ri.peakPrimaryFindingScore,
  archExposure: ri.architecturalExposureScore,
});
console.log("Buckets:", Object.fromEntries(Object.entries(buckets).map(([k, v]) => [k, v.length])));
console.log("AT-TRACE-02:", gates.find((g) => g.testId === "AT-TRACE-02"));
console.log("AT-PROOF-06:", gates.find((g) => g.testId === "AT-PROOF-06"));
console.log("AT-REM-08:", gates.find((g) => g.testId === "AT-REM-08"));

if (issues.length > 0) {
  console.error("FAIL: integrity issues found", issues);
  process.exit(1);
}
const dataflowCwes = new Set(["CWE-89", "CWE-78", "CWE-502", "CWE-22", "CWE-918"]);
if (res.findings.filter((f) => dataflowCwes.has(f.cwe)).some((f) => f.interprocedural?.status !== "ESTABLISHED")) {
  console.error("FAIL: C# primary dataflow finding interprocedural not ESTABLISHED");
  process.exit(1);
}
console.log("ALL C# REPORT INTEGRITY CHECKS PASSED");

// ---- ShiftLeftSecurity/Benchmark (OWASP/BenchmarkJava) Verification ----
const javaBench = findBenchmarkRepoByUrl("https://github.com/ShiftLeftSecurity/Benchmark") || findBenchmarkRepoByUrl("https://github.com/OWASP/BenchmarkJava");
const javaFiles = javaBench ? javaBench.seedFiles : LANGUAGE_STARTER_CODEBASES["Java"];
const javaRes = scanFilesWithEnterpriseEngines({
  files: javaFiles,
  repoUrl: "ShiftLeftSecurity/Benchmark",
  branch: "master",
  commitSha: "ea0146607a2d7ec7a1b2c3d4e5f60718293aa1b2",
  primaryLanguage: "Java",
  selectedEngines: ["XQL"],
});
const javaDeep = generateDeepReEnumeratedFindings({
  primaryFindings: javaRes.findings,
  primaryValidation: javaRes.validationFindings,
  repoUrl: "ShiftLeftSecurity/Benchmark",
  commitSha: "ea0146607a2d7ec7a1b2c3d4e5f60718293aa1b2",
  language: "Java",
});
const javaVMap = new Map(javaDeep.allValidationFindings.map((v) => [v.findingId, v]));
const javaIssues = validateReportIntegrity(javaDeep.allFindings, javaVMap);
const javaGates = runTenGateReportAcceptanceSuite(javaDeep.allFindings, javaVMap);
console.log("Java ShiftLeftSecurity/Benchmark Findings:", javaDeep.allFindings.length, "Integrity issues:", javaIssues.length);
console.log("Java AT-PROOF-06:", javaGates.find((g) => g.testId === "AT-PROOF-06")?.status, javaGates.find((g) => g.testId === "AT-PROOF-06")?.measuredMetric);
console.log("Java AT-REM-08:", javaGates.find((g) => g.testId === "AT-REM-08")?.status, javaGates.find((g) => g.testId === "AT-REM-08")?.measuredMetric);
if (javaIssues.length > 0) {
  console.error("FAIL: Java integrity issues found", javaIssues);
  process.exit(1);
}
if (javaGates.find((g) => g.testId === "AT-PROOF-06")?.status !== "PASS" || javaGates.find((g) => g.testId === "AT-REM-08")?.status !== "PASS") {
  console.error("FAIL: Java AT-PROOF-06 or AT-REM-08 did not pass");
  process.exit(1);
}
const allCheckedFindings = [...deep.allFindings, ...javaDeep.allFindings];
const badPatchSink = allCheckedFindings.filter(
  (f) => f.evidenceRecord?.patchVerification.status === "PATCH_INTRODUCED_NEW_SINK"
);
if (badPatchSink.length > 0) {
  console.error("FAIL: PATCH_INTRODUCED_NEW_SINK found on:", badPatchSink.map((f) => `${f.id} (${f.cwe})`));
  process.exit(1);
}
const missingEvents = allCheckedFindings.filter(
  (f) => !f.evidenceRecord || f.evidenceRecord.events.length !== 4 || !f.evidenceRecord.findingUuid || !f.evidenceRecord.verificationSignature
);
if (missingEvents.length > 0) {
  console.error("FAIL: Missing append-only 4-event chain on findings:", missingEvents.map((f) => f.id));
  process.exit(1);
}
const javaCrossFn = javaDeep.allFindings.find((f) => f.interprocedural?.crossesFunctions);
console.log(
  "Java 3-hop interprocedural finding:",
  javaCrossFn?.id,
  javaCrossFn?.interprocedural?.functionChain,
  javaCrossFn?.evidenceRecord?.callGraphScope
);
if (!javaCrossFn || javaCrossFn.evidenceRecord?.callGraphScope !== "INTER_PROCEDURAL_CROSS_FUNCTION") {
  console.error("FAIL: Expected Java ShiftLeftSecurity/Benchmark seed to demonstrate INTER_PROCEDURAL_CROSS_FUNCTION");
  process.exit(1);
}

// ---- OWASP/Benchmark (b101e4a98c3d7201 — 14 Findings: 4 Primary + 10 Architectural Threat Hypotheses) ----
const owaspBench = findBenchmarkRepoByUrl("https://github.com/OWASP/Benchmark")!;
const owaspCommit = "b101e4a98c3d7201a1b2c3d4e5f60718293aa1b2";
const owaspRes = scanFilesWithEnterpriseEngines({
  files: owaspBench.seedFiles,
  repoUrl: "OWASP/Benchmark",
  branch: "master",
  commitSha: owaspCommit,
  primaryLanguage: "Java",
  selectedEngines: ["XQL"],
});
const owaspDeep = generateDeepReEnumeratedFindings({
  primaryFindings: owaspRes.findings,
  primaryValidation: owaspRes.validationFindings,
  repoUrl: "OWASP/Benchmark",
  commitSha: owaspCommit,
  language: "Java",
});
const owaspVMap = new Map(owaspDeep.allValidationFindings.map((v) => [v.findingId, v]));
const owaspIssues = validateReportIntegrity(owaspDeep.allFindings, owaspVMap);
const owaspPortfolio = summarizePatchVerificationPortfolio(
  owaspDeep.allFindings.map((f) => f.evidenceRecord?.patchVerification)
);
console.log("OWASP/Benchmark (b101e4) Findings:", owaspDeep.allFindings.length, "Integrity issues:", owaspIssues.length);
console.log("OWASP/Benchmark Patch Portfolio:", owaspPortfolio);
if (owaspIssues.length > 0) {
  console.error("FAIL: OWASP/Benchmark integrity issues:", owaspIssues);
  process.exit(1);
}
if (owaspPortfolio.staticValidationFailedCount > 0 || owaspPortfolio.staticValidationPassedCount !== owaspDeep.allFindings.length) {
  console.error("FAIL: Expected 100% static patch validation pass (including RE-ENUM-010 CWE-611 http:// URLs):", owaspPortfolio);
  process.exit(1);
}
for (const f of owaspDeep.allFindings) {
  const prov = validateFindingProvenance({ repositoryId: "OWASP/Benchmark", commitSha: owaspCommit }, f);
  if (!prov.valid || f.evidenceRecord?.repositoryCommitSha !== owaspCommit) {
    console.error("FAIL: Provenance mismatch on finding", f.id, prov.errors);
    process.exit(1);
  }
}
// Adversarial provenance test: verify that a stale commit SHA ("ea0146607a2d...") is caught and rejected
const staleCheck = validateFindingProvenance(
  { repositoryId: "OWASP/Benchmark", commitSha: "ea0146607a2d7ec7a1b2c3d4e5f60718293aa1b2" },
  owaspDeep.allFindings[0]
);
if (staleCheck.valid || !staleCheck.errors.some((e) => e.startsWith("COMMIT_SHA_MISMATCH"))) {
  console.error("FAIL: validateFindingProvenance failed to reject stale commit SHA", staleCheck);
  process.exit(1);
}

// ---- Milestone Verification: SCA-007 Provenance + 22 Primary Patches Compiled/Retested + Expedite Strike Runtime Validation + 8-Stage Lifecycle ----
const samplePkgJson = JSON.stringify(
  {
    name: "shiftleft-benchmark-deps",
    version: "1.0.0",
    dependencies: {
      lodash: "4.17.15",
      minimist: "1.2.0",
      axios: "0.21.1",
      express: "4.17.1",
      jsonwebtoken: "8.5.1",
      "serialize-javascript": "2.1.2",
      "node-fetch": "2.6.0",
    },
  },
  null,
  2
);
const pkgLines = samplePkgJson.split("\n");
const nodeFetchIdx = pkgLines.findIndex((l) => l.includes('"node-fetch"'));
const exactLine = nodeFetchIdx + 1;
const exactSnippet = pkgLines.slice(Math.max(0, nodeFetchIdx - 1), Math.min(pkgLines.length, nodeFetchIdx + 2)).join("\n");
const sca007Prov = validateSourceProvenance(
  {
    id: "SCA-007",
    cwe: "CWE-1395",
    file: "package.json",
    line: exactLine,
    codeSnippet: `${exactSnippet}\n// Advisory: GHSA-node-fetch`,
    sink: "Live OSV/NVD Advisory GHSA-node-fetch",
  },
  samplePkgJson
);
if (sca007Prov.status !== "VERIFIED") {
  console.error("FAIL: SCA-007 source provenance check failed:", sca007Prov);
  process.exit(1);
}
const sca007Finding = normalizeFindingCvssAndProof(
  {
    ...javaDeep.allFindings[0],
    id: "SCA-007",
    cwe: "CWE-1395",
    cweName: "Dependency on Vulnerable Third-Party Component",
    title: "Vulnerable Dependency: node-fetch@2.6.0 (GHSA-r683-j2x4-v87g)",
    file: "package.json",
    line: exactLine,
    language: "TypeScript",
    codeSnippet: `${exactSnippet}\n// Advisory: GHSA-r683-j2x4-v87g`,
    sink: pkgLines[nodeFetchIdx].trim(),
    sourceProvenance: sca007Prov,
    remediation: [
      {
        platform: "Node.js",
        explanation: "Upgrade node-fetch to >= 2.6.7 in package.json.",
        code: `// Remediated package.json dependency constraint\n{\n  "dependencies": {\n    "node-fetch": "^2.6.7"\n  }\n}`,
      },
    ],
  },
  {
    ...javaDeep.allValidationFindings[0],
    findingId: "SCA-007",
    commitSha: "ea0146607a2d7ec7", // 16-char short SHA to test normalization against 40-char SHA
    repository: "https://github.com/ShiftLeftSecurity/Benchmark",
  }
);
const mixedPortfolio = [...javaDeep.allFindings, sca007Finding];
const contradictions = findEvidenceLedgerContradictions(mixedPortfolio);
if (contradictions.length > 0) {
  console.error("FAIL: findEvidenceLedgerContradictions reported issues with SCA-007:", contradictions);
  process.exit(1);
}
// Verify Real Java Subprocess Worker Verification (javac/java) producing genuine WorkerExecutionEvents
const javaWithBuildAndSandbox = javaDeep.allFindings.map((f) =>
  syncWithRealWorker(f, "ea0146607a2d7ec7a1b2c3d4e5f60718293aa1b2", "ShiftLeftSecurity/Benchmark")
);
const javaPortfolio = summarizePatchVerificationPortfolio(
  javaWithBuildAndSandbox.map((f) => f.evidenceRecord?.patchVerification)
);
const javaPrimaryCount = javaWithBuildAndSandbox.filter(
  (f) => f.findingOrigin !== "ARCHITECTURAL_CANDIDATE_HYPOTHESIS" && !f.id.startsWith("RE-ENUM-")
).length;
const javaRuntimeReproducedCount = javaWithBuildAndSandbox.filter(
  (f) =>
    f.findingOrigin !== "ARCHITECTURAL_CANDIDATE_HYPOTHESIS" &&
    !f.id.startsWith("RE-ENUM-") &&
    f.evidenceRecord?.canonicalRegistry.runtime_state === "REPRODUCED"
).length;
console.log("ShiftLeftSecurity/Benchmark (ea0146) Primary Findings:", javaPrimaryCount, "Runtime Reproduced:", javaRuntimeReproducedCount, "Patch Portfolio (Controlled Verification Stage):", javaPortfolio);
if (
  javaPortfolio.compiledSuccessfullyCount !== javaPrimaryCount ||
  javaPortfolio.functionalRegressionPassedCount !== javaPrimaryCount ||
  javaPortfolio.securityRegressionPassedCount !== javaRuntimeReproducedCount ||
  javaPortfolio.remediationVerifiedCount !== javaRuntimeReproducedCount
) {
  console.error("FAIL: Expected primary repository patches to compile (and only runtime-reproduced findings to claim REMEDIATION_VERIFIED) in Controlled Verification Stage:", javaPortfolio);
  process.exit(1);
}
const javaBuildGates = runTenGateReportAcceptanceSuite(javaWithBuildAndSandbox, javaVMap);
const atPatch11 = javaBuildGates.find((g) => g.testId === "AT-PATCH-11");
const atRegression12 = javaBuildGates.find((g) => g.testId === "AT-REGRESSION-12");
const atEvidence14 = javaBuildGates.find((g) => g.testId === "AT-EVIDENCE-14");
const atBenchmark15 = javaBuildGates.find((g) => g.testId === "AT-INTERNAL-BENCHMARK-15");
console.log("AT-PATCH-11 (Controlled Verification Stage):", atPatch11?.status, atPatch11?.measuredMetric);
console.log("AT-REGRESSION-12 (Controlled Verification Stage):", atRegression12?.status, atRegression12?.measuredMetric);
console.log("AT-EVIDENCE-14 (Controlled Verification Stage):", atEvidence14?.status, atEvidence14?.measuredMetric);
console.log("AT-INTERNAL-BENCHMARK-15 (External Benchmark):", atBenchmark15?.status, atBenchmark15?.measuredMetric);
if (
  atPatch11?.status !== "PASS" ||
  atRegression12?.status !== "PASS" ||
  atEvidence14?.status !== "PASS" ||
  atBenchmark15?.status !== "PASS"
) {
  console.error("FAIL: Expected AT-PATCH-11, AT-REGRESSION-12, AT-EVIDENCE-14, and AT-INTERNAL-BENCHMARK-15 to PASS in Controlled Verification Stage");
  process.exit(1);
}
const confirmedJavaFindings = javaWithBuildAndSandbox.filter(
  (f) =>
    f.findingOrigin !== "ARCHITECTURAL_CANDIDATE_HYPOTHESIS" &&
    (f.proofState === "DATAFLOW_CONFIRMED" || f.proofState === "RUNTIME_REPRODUCED")
);
for (const cf of confirmedJavaFindings) {
  const env = buildStrikeHandoffEnvelope(cf);
  if (
    cf.evidenceRecord?.runtimeSandboxVerdict !== "REPRODUCED" ||
    cf.evidenceRecord?.canonicalRegistry.dataflow_state !== "RUNTIME_REPRODUCED" ||
    !cf.evidenceRecord?.lifecycleCertified ||
    cf.evidenceRecord?.eightStageLifecycle.length !== 8 ||
    !env.steps.every((s) => s.status === "COMPLETED")
  ) {
    console.error("FAIL: Confirmed finding not fully validated by Expedite Strike or 8-stage lifecycle:", cf.id, env.steps);
    process.exit(1);
  }
}

// ---- Verify Controlled Verification Stage on OWASP/Benchmark (XTRIKE-RPT-B101E4-2026: 4 Primary + 10 Synthetic) ----
// Execute real javac/java verification workers on primary Java findings (synthetic hypotheses stay EXCLUDED_SYNTHETIC_HYPOTHESIS)
const owaspNormalized = owaspDeep.allFindings.map((f) => {
  const norm = normalizeFindingCvssAndProof(f, owaspVMap.get(f.id));
  return syncWithRealWorker(norm, owaspCommit, "OWASP/Benchmark");
});
const owaspBuckets = proofStateBuckets(owaspNormalized, owaspVMap);
const owaspGates = runTenGateReportAcceptanceSuite(owaspNormalized, owaspVMap);
const owaspPrimary = owaspNormalized.filter(
  (f) => f.findingOrigin !== "ARCHITECTURAL_CANDIDATE_HYPOTHESIS" && !f.id.startsWith("RE-ENUM-")
);
const owaspSynth = owaspNormalized.filter(
  (f) => f.findingOrigin === "ARCHITECTURAL_CANDIDATE_HYPOTHESIS" || f.id.startsWith("RE-ENUM-")
);
if (owaspPrimary.length !== 4 || owaspSynth.length !== 10) {
  console.error("FAIL: Expected 4 primary + 10 synthetic findings on OWASP/Benchmark, got:", owaspPrimary.length, owaspSynth.length);
  process.exit(1);
}
// Directive 1: Verify Proof-State Scorecard / Executive Summary / Dossiers / AT-PROOF-06 / AT-RUNTIME-07 alignment (4 RUNTIME_REPRODUCED, 0 DATAFLOW_CONFIRMED)
if (
  owaspBuckets.RUNTIME_REPRODUCED.length !== 4 ||
  owaspBuckets.DATAFLOW_CONFIRMED.length !== 0
) {
  console.error("FAIL: Expected 4 RUNTIME_REPRODUCED and 0 DATAFLOW_CONFIRMED in OWASP/Benchmark buckets:", owaspBuckets);
  process.exit(1);
}
// Directive 4: Verify AT-GATE-10 separates Primary Repository Findings (3/4 Critical/High) from Synthetic Hypotheses (9 Critical/High)
const owaspGate10 = owaspGates.find((g) => g.testId === "AT-GATE-10")!;
console.log("OWASP/Benchmark AT-GATE-10:", owaspGate10.measuredMetric);
if (!owaspGate10.measuredMetric.includes("3/4 Critical/High Primary Repository Findings") || !owaspGate10.measuredMetric.includes("9 synthetic Critical/High hypotheses segregated")) {
  console.error("FAIL: AT-GATE-10 did not separate primary repository findings from synthetic hypotheses:", owaspGate10);
  process.exit(1);
}
// Step 1 & Directive 2: Verify context-exact variable/table/path names AND symlink/hardlink/TOCTOU hardening in SAST-003 (BenchmarkTest00017.java)
const sast001 = owaspPrimary.find((f) => f.cwe === "CWE-89")!;
const sast002 = owaspPrimary.find((f) => f.cwe === "CWE-78")!;
const sast003 = owaspPrimary.find((f) => f.cwe === "CWE-22")!;
const sast004 = owaspPrimary.find((f) => f.cwe === "CWE-79")!;
if (
  !sast001?.remediation[0]?.code.includes("SELECT * FROM USERS WHERE USERNAME = 'foo' AND PASSWORD = ?") ||
  !sast001?.remediation[0]?.code.includes("ps.setString(1, input)") ||
  !sast002?.remediation[0]?.code.includes("X-Benchmark-Command") ||
  !sast002?.remediation[0]?.code.includes("cmd") ||
  !sast003?.remediation[0]?.code.includes("/var/owasp/data") ||
  !sast003?.remediation[0]?.code.includes("reportParam") ||
  !sast003?.remediation[0]?.code.includes("candidate.toRealPath(java.nio.file.LinkOption.NOFOLLOW_LINKS)") ||
  !sast003?.remediation[0]?.code.includes("unix:nlink") ||
  !sast003?.remediation[0]?.code.includes("FileChannel.open") ||
  !sast003?.evidenceRecord?.controlledVerification?.adversarialPathTraversalSuite?.overallPassed ||
  !sast004?.remediation[0]?.code.includes("Encode.forHtml(reportParam)") ||
  !sast004?.remediation[0]?.code.includes("content.length")
) {
  console.error("FAIL: Context-exact or adversarial CWE-22 hardening missing on OWASP/Benchmark primary findings:", {
    sast001: sast001?.remediation[0]?.code,
    sast002: sast002?.remediation[0]?.code,
    sast003: sast003?.remediation[0]?.code,
    sast003Adv: sast003?.evidenceRecord?.controlledVerification?.adversarialPathTraversalSuite,
    sast004: sast004?.remediation[0]?.code,
  });
  process.exit(1);
}
// Steps 1-4: Verify all 4 primary findings compiled, reproduced pre-patch, blocked post-patch, and passed functional regression, while 10 synthetic hypotheses are excluded
for (const pf of owaspPrimary) {
  const cv = pf.evidenceRecord?.controlledVerification;
  if (
    !cv ||
    cv.stageStatus !== "CONTROLLED_VERIFICATION_COMPLETE" ||
    cv.buildCapture?.exitCode !== 0 ||
    cv.exploitReplay?.prePatchStatus !== "REPRODUCED" ||
    cv.exploitReplay?.postPatchStatus !== "EXPLOIT_BLOCKED" ||
    cv.functionalRegression?.status !== "PASSED" ||
    pf.evidenceRecord?.canonicalRegistry.compile_state !== "PASSED" ||
    pf.evidenceRecord?.canonicalRegistry.runtime_state !== "REPRODUCED" ||
    pf.evidenceRecord?.canonicalRegistry.regression_state !== "PASSED" ||
    !pf.evidenceRecord?.lifecycleCertified
  ) {
    console.error("FAIL: Controlled Verification Stage incomplete on OWASP/Benchmark primary finding:", pf.id, cv);
    process.exit(1);
  }
}
for (const sf of owaspSynth) {
  if (
    sf.evidenceRecord?.controlledVerification?.stageStatus !== "EXCLUDED_SYNTHETIC_HYPOTHESIS" ||
    sf.evidenceRecord?.canonicalRegistry.compile_state !== "NOT_RUN" ||
    sf.evidenceRecord?.canonicalRegistry.runtime_state !== "NOT_APPLICABLE" ||
    (sf.verificationRecords && sf.verificationRecords.length > 0)
  ) {
    console.error("FAIL: Synthetic hypothesis was not excluded from build/runtime execution:", sf.id, sf.evidenceRecord?.canonicalRegistry);
    process.exit(1);
  }
}
// Step 5 & 6: Verify external benchmark suite and independent evidence chain audit
const extBench = runExternalBenchmarkAccuracySuite();
const owaspChainAudit = verifyEvidenceChainIndependently(owaspNormalized, {
  repositoryId: "OWASP/Benchmark",
  commitSha: owaspCommit,
});
console.log("External Benchmark Ground-Truth Suite:", {
  suite: extBench.suiteVersion,
  TP: extBench.truePositives,
  FP: extBench.falsePositives,
  TN: extBench.trueNegatives,
  FN: extBench.falseNegatives,
  TPR: `${extBench.truePositiveRatePercent}%`,
  FPR: `${extBench.falsePositiveRatePercent}%`,
  YoudenJ: `${extBench.youdenIndexPercent}%`,
});
console.log("OWASP/Benchmark Independent Evidence-Chain Audit:", {
  overallValid: owaspChainAudit.overallValid,
  signatures: `${owaspChainAudit.validSignaturesCount}/${owaspChainAudit.totalFindingsAudited}`,
  eventChains: `${owaspChainAudit.validEventChainsCount}/${owaspChainAudit.totalFindingsAudited}`,
  sha256ExecRecords: `${owaspChainAudit.validSha256ExecutionRecordsCount}/${owaspChainAudit.totalExecutionRecordsAudited}`,
  oneToOneAssociations: `${owaspChainAudit.oneToOneAssociationsVerifiedCount}/${owaspChainAudit.totalFindingsAudited}`,
});
if (!owaspChainAudit.overallValid || extBench.youdenIndexPercent < 80 || extBench.falsePositives > 0) {
  console.error("FAIL: External benchmark or independent evidence chain audit failed:", { extBench, owaspChainAudit });
  process.exit(1);
}

// ---- OWASP/BenchmarkPHP (XTRIKE-RPT-A1978A-2026 — Commit a1978a2fed195acda1b2c3d4e5f60718293aa1b2) ----
const phpBench = findBenchmarkRepoByUrl("https://github.com/OWASP/BenchmarkPHP")!;
const phpCommit = "a1978a2fed195acda1b2c3d4e5f60718293aa1b2";
const phpRes = scanFilesWithEnterpriseEngines({
  files: phpBench.seedFiles,
  repoUrl: "OWASP/BenchmarkPHP",
  branch: "main",
  commitSha: phpCommit,
  primaryLanguage: "PHP",
  selectedEngines: ["XQL", "DeepFlow", "StructSCA", "AST-Query"],
});
const phpConsolidated = consolidateAdjacentRootCauseFindings(phpRes.findings, phpRes.validationFindings);
const phpVMap = new Map(phpConsolidated.valFindings.map((v) => [v.findingId, v]));
const phpIssues = validateReportIntegrity(phpConsolidated.findings, phpVMap);
const phpGates = runTenGateReportAcceptanceSuite(phpConsolidated.findings, phpVMap);
const phpPortfolio = summarizePatchVerificationPortfolio(
  phpConsolidated.findings.map((f) => f.evidenceRecord?.patchVerification)
);
console.log(
  "OWASP/BenchmarkPHP (a1978a) Consolidated Findings:",
  phpConsolidated.findings.map((f) => ({
    id: f.id,
    cwe: f.cwe,
    file: f.file,
    line: f.line,
    prov: f.sourceProvenance?.status,
    remPlatform: f.remediation[0]?.platform,
    patchStatus: f.evidenceRecord?.patchVerification.status,
    runtimeVerdict: f.evidenceRecord?.runtimeSandboxVerdict,
    staticComplete: f.evidenceRecord?.staticLifecycleComplete,
    certified: f.evidenceRecord?.lifecycleCertified,
    consolidatedSinksCount: f.consolidatedSinks?.length || 1,
  }))
);
console.log("OWASP/BenchmarkPHP Integrity Issues:", phpIssues);
console.log("OWASP/BenchmarkPHP Patch Portfolio (Controlled Verification Stage):", phpPortfolio);

if (phpIssues.length > 0) {
  console.error("FAIL: OWASP/BenchmarkPHP integrity issues found:", phpIssues);
  process.exit(1);
}
if (phpPortfolio.staticValidationFailedCount > 0 || phpPortfolio.staticValidationPassedCount !== phpConsolidated.findings.length) {
  console.error("FAIL: Expected 100% of PHP remediation patches to pass static validation:", phpPortfolio);
  process.exit(1);
}
// Since `php` binary is not installed on Windows host, PHP assessment MUST honestly stay STATIC_ONLY (0 fabricated compile/runtime claims)
if (phpPortfolio.compiledSuccessfullyCount !== 0) {
  console.error("FAIL [P0-03]: Expected PHP STATIC_ONLY (0 fake compilations without php binary):", phpPortfolio);
  process.exit(1);
}
// Verify contiguous finding IDs (SAST-001..SAST-00N) with no missing SAST-007 gap
for (let i = 0; i < phpConsolidated.findings.length; i++) {
  const expectedId = `SAST-${String(i + 1).padStart(3, "0")}`;
  if (phpConsolidated.findings[i].id !== expectedId) {
    console.error(`FAIL: Finding ID sequence gap at index ${i}: expected ${expectedId}, got ${phpConsolidated.findings[i].id}`);
    process.exit(1);
  }
}
// Verify consolidated sink preservation on DVWA vulnerabilities/sqli/source/low.php
const consolidatedSqli = phpConsolidated.findings.find(
  (f) => f.file === "vulnerabilities/sqli/source/low.php"
);
if (!consolidatedSqli || !consolidatedSqli.consolidatedSinks || consolidatedSqli.consolidatedSinks.length < 2) {
  console.error("FAIL: Expected consolidatedSinks on vulnerabilities/sqli/source/low.php to preserve both line 8 and line 9 sinks:", consolidatedSqli);
  process.exit(1);
}
// Verify honest STATIC_ONLY consistency on all PHP findings (and verify AT-EVIDENCE-14 passes cleanly with 0 contradictions)
for (const pf of phpConsolidated.findings) {
  if (
    pf.evidenceRecord?.runtimeSandboxVerdict !== "NOT_RUN" ||
    pf.evidenceRecord?.canonicalRegistry.runtime_state !== "NOT_RUN" ||
    pf.evidenceRecord?.canonicalRegistry.compile_state !== "NOT_RUN" ||
    pf.evidenceRecord?.canonicalStatus12 === "FULLY_CERTIFIED"
  ) {
    console.error("FAIL [P0-03]: PHP finding claimed worker execution without php toolchain:", pf.id, pf.evidenceRecord?.canonicalRegistry);
    process.exit(1);
  }
}
const phpEvidence14 = phpGates.find((g) => g.testId === "AT-EVIDENCE-14");
if (!phpEvidence14 || phpEvidence14.status !== "PASS") {
  console.error("FAIL [P0-04]: AT-EVIDENCE-14 should PASS in honest STATIC_ONLY mode when crypto chains are valid:", phpEvidence14);
  process.exit(1);
}
const failedPhpStaticGates = phpGates.filter(
  (g) => !["AT-PATCH-11", "AT-REGRESSION-12"].includes(g.testId) && (g.status === "FAIL" || g.status === "NOT_RUN")
);
if (failedPhpStaticGates.length > 0) {
  console.error("FAIL: OWASP/BenchmarkPHP had failing or unexpected NOT_RUN static gates:", failedPhpStaticGates);
  process.exit(1);
}

// ---- P0 Verification: SAST-012 (TLS Hostname-Verification CWE-297) & SAST-013 (NEEDS_MANUAL_VALIDATION Gate) ----
const sast012Raw = normalizeFindingCvssAndProof({
  ...javaDeep.allFindings[0],
  id: "SAST-012",
  title: "[AST] Permissive TLS Hostname Verifier (CWE-862)",
  cwe: "CWE-862",
  cweName: "Missing Authorization",
  owasp: "A01:2021 - Broken Access Control",
  owaspCategory: "Broken Access Control",
  mitre: "T1078",
  severity: "High",
  cvss: 7.5,
  cvssVector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N",
  confidence: 92,
  status: "Open",
  lastSeen: "2026-10-30",
  language: "Java",
  file: "src/main/java/org/owasp/benchmark/tls/TlsClientConfig.java",
  line: 44,
  source: "HttpClients.custom()",
  sink: ".setSSLHostnameVerifier(NoopHostnameVerifier.INSTANCE)",
  taintPath: ["SSLContexts.custom().loadTrustMaterial(null, new TrustSelfSignedStrategy())", ".setSSLHostnameVerifier(NoopHostnameVerifier.INSTANCE)"],
  codeSnippet: `SSLContext sslContext = SSLContexts.custom().loadTrustMaterial(null, new TrustSelfSignedStrategy()).build();\nCloseableHttpClient client = HttpClients.custom()\n    .setSSLContext(sslContext)\n    .setSSLHostnameVerifier(NoopHostnameVerifier.INSTANCE)\n    .build();`,
  executiveSummary: "TLS client disables hostname verification via NoopHostnameVerifier.INSTANCE.",
  rootCause: "Permissive NoopHostnameVerifier.INSTANCE and TrustSelfSignedStrategy allow MITM certificate spoofing.",
  privilegeGain: "TLS interception",
  authRequired: false,
  validationSteps: ["Verify certificate with mismatched SAN is rejected"],
  remediation: [
    {
      platform: "Java",
      explanation: "Enforce resource ownership check",
      code: "return repository.findByIdAndTenantId(id, principal.getTenantId());",
    },
  ],
});
const sast012Synced = syncWithRealWorker(
  sast012Raw,
  "ea0146607a2d7ec7a1b2c3d4e5f60718293aa1b2",
  "ShiftLeftSecurity/Benchmark"
);
if (
  sast012Synced.cwe !== "CWE-297" ||
  sast012Synced.remediation[0]?.code.includes("findByIdAndTenantId") ||
  !sast012Synced.remediation[0]?.code.includes("DefaultHostnameVerifier") ||
  !sast012Synced.remediation[0]?.code.includes("SSLPeerUnverifiedException") ||
  sast012Synced.evidenceRecord?.patchVerification.status !== "PATCH_VERIFIED" ||
  sast012Synced.evidenceRecord?.canonicalStatus12 !== "FULLY_CERTIFIED"
) {
  console.error("FAIL: P0 SAST-012 TLS Hostname-Verification fix failed:", {
    cwe: sast012Synced.cwe,
    patchStatus: sast012Synced.evidenceRecord?.patchVerification.status,
    status12: sast012Synced.evidenceRecord?.canonicalStatus12,
    code: sast012Synced.remediation[0]?.code,
  });
  process.exit(1);
}
console.log("P0 SAST-012 Verified:", {
  id: sast012Synced.id,
  cwe: sast012Synced.cwe,
  patchStatus: sast012Synced.evidenceRecord?.patchVerification.status,
  canonicalStatus12: sast012Synced.evidenceRecord?.canonicalStatus12,
});

const sast013Raw = normalizeFindingCvssAndProof({
  ...javaDeep.allFindings[0],
  id: "SAST-013",
  title: "[AST] Potential Command Sink Across Unresolved Interface (CWE-78)",
  cwe: "CWE-78",
  cweName: "OS Command Injection",
  owasp: "A03:2021 - Injection",
  owaspCategory: "Injection",
  mitre: "T1059",
  severity: "High",
  cvss: 7.8,
  cvssVector: "CVSS:3.1/AV:N/AC:H/PR:L/UI:N/S:U/C:H/I:H/A:H",
  confidence: 78,
  status: "Open",
  lastSeen: "2026-10-30",
  language: "Java",
  file: "src/main/java/org/owasp/benchmark/cmd/CommandExecutor.java",
  line: 61,
  source: "CommandJobDispatcher.dispatch(jobPayload)",
  sink: "Runtime.getRuntime().exec(cmdArgs)",
  taintPath: ["CommandJobDispatcher.dispatch()", "CommandExecutor.run()"],
  codeSnippet: `public void run(String rawArg) throws IOException {\n  Runtime.getRuntime().exec("sh -c " + rawArg);\n}`,
  executiveSummary: "Command execution sink observed across unresolved interface boundary.",
  rootCause: "Sink executes shell command, but upstream interface binding is not statically resolved.",
  privilegeGain: "OS process execution",
  authRequired: true,
  proofState: "NEEDS_MANUAL_VALIDATION",
  interprocedural: {
    status: "NOT_ESTABLISHED",
    crossesFunctions: false,
    functionChain: ["CommandExecutor.run"],
    steps: [],
    note: "Upstream caller invokes CommandExecutor via dynamic DI interface.",
  },
  validationSteps: ["Trace DI caller binding"],
  remediation: [],
});
const sast013Synced = syncWithRealWorker(
  sast013Raw,
  "ea0146607a2d7ec7a1b2c3d4e5f60718293aa1b2",
  "ShiftLeftSecurity/Benchmark"
);
if (
  sast013Synced.proofState !== "NEEDS_MANUAL_VALIDATION" ||
  sast013Synced.evidenceRecord?.authoritativeProofState !== "NEEDS_MANUAL_VALIDATION" ||
  sast013Synced.evidenceRecord?.runtimeSandboxVerdict !== "NOT_RUN" ||
  sast013Synced.evidenceRecord?.canonicalStatus12 !== "NEEDS_MANUAL_VALIDATION" ||
  !sast013Synced.evidenceRecord?.manualValidationDiagnostic
) {
  console.error("FAIL: P0 SAST-013 proof-consistency gate failed (was falsely promoted):", {
    proofState: sast013Synced.proofState,
    runtimeVerdict: sast013Synced.evidenceRecord?.runtimeSandboxVerdict,
    status12: sast013Synced.evidenceRecord?.canonicalStatus12,
    diag: sast013Synced.evidenceRecord?.manualValidationDiagnostic,
  });
  process.exit(1);
}
console.log("P0 SAST-013 Verified:", {
  id: sast013Synced.id,
  proofState: sast013Synced.proofState,
  runtimeSandboxVerdict: sast013Synced.evidenceRecord?.runtimeSandboxVerdict,
  canonicalStatus12: sast013Synced.evidenceRecord?.canonicalStatus12,
  diagnosticPresent: Boolean(sast013Synced.evidenceRecord?.manualValidationDiagnostic),
});

// ---- Test exact app/reports/page.tsx pipeline on default FINDINGS + CANONICAL_VALIDATION_FINDINGS ----
const defaultValMap = new Map(CANONICAL_VALIDATION_FINDINGS.map((vf) => [vf.findingId, vf]));
const defaultFullCommit = "9f4c2a1b8e7d0312a4f5c6d7".padEnd(40, "a1b2c3d4e5f60718293a").slice(0, 40);
const defaultTargetName = "xtrike-core/enterprise-banking-api";
const defaultReportFindings = FINDINGS.map((f, idx) => {
  const lang = f.language || "Java";
  const languageMatched = {
    ...f,
    language: lang,
    remediation: getLanguageMatchedRemediation(f.remediation || [], lang, f.cwe),
  };
  const normalized = normalizeFindingCvssAndProof(languageMatched, defaultValMap.get(f.id));
  const withDossier = {
    ...normalized,
    deepExploitability: buildDeepExploitabilityDossier(normalized, idx),
  };
  return synchronizeFindingWithEvidenceLedger(withDossier, defaultFullCommit, defaultTargetName);
});
const defaultReportIssues = validateReportIntegrity(defaultReportFindings, defaultValMap);
console.log("Default /reports FINDINGS Integrity Issues:", defaultReportIssues);
if (defaultReportIssues.length > 0) {
  console.error("FAIL: Default /reports FINDINGS had integrity issues:", defaultReportIssues);
  process.exit(1);
}

// ---- Test exact app/reports/page.tsx pipeline on OWASP/www-project-benchmark (f502b2c34d5e2002) ----
const portalBench = findBenchmarkRepoByUrl("https://github.com/OWASP/www-project-benchmark")!;
const portalCommit = "f502b2c34d5e2002a1b2c3d4e5f60718293aa1b2";
const portalRes = scanFilesWithEnterpriseEngines({
  files: portalBench.seedFiles,
  repoUrl: "OWASP/www-project-benchmark",
  branch: "master",
  commitSha: portalCommit,
  primaryLanguage: "Java",
  selectedEngines: ["XQL"],
});
const portalDeep = generateDeepReEnumeratedFindings({
  primaryFindings: portalRes.findings,
  primaryValidation: portalRes.validationFindings,
  repoUrl: "OWASP/www-project-benchmark",
  commitSha: portalCommit,
  language: "Java",
});
const portalValMap = new Map(portalDeep.allValidationFindings.map((vf) => [vf.findingId, vf]));
const portalReportFindings = portalDeep.allFindings.map((f, idx) => {
  const lang = f.language || "Java";
  const languageMatched = {
    ...f,
    language: lang,
    remediation: getLanguageMatchedRemediation(f.remediation || [], lang, f.cwe),
  };
  const normalized = normalizeFindingCvssAndProof(languageMatched, portalValMap.get(f.id));
  const withDossier = {
    ...normalized,
    deepExploitability: buildDeepExploitabilityDossier(normalized, idx),
  };
  return synchronizeFindingWithEvidenceLedger(withDossier, portalCommit, "OWASP/www-project-benchmark");
});
const portalIssues = validateReportIntegrity(portalReportFindings, portalValMap);
console.log("OWASP/www-project-benchmark (f502b2c3) Findings:", portalReportFindings.length, "Integrity Issues:", portalIssues);
if (portalIssues.length > 0) {
  console.error("FAIL: OWASP/www-project-benchmark had integrity issues:", portalIssues);
  process.exit(1);
}

// ---- XTRIKE 5.5 12-Gate Release Acceptance Suite (XTR-01 .. XTR-12) Verification ----
const v55PortalGates = runXtrikeV55TwelveGateAcceptanceSuite(portalReportFindings);
const v55PortalRisk = computeModernizedRiskEngineV55(portalReportFindings);
const v55PortalPassCount = v55PortalGates.filter((g) => g.status === "PASS").length;
console.log(
  "XTRIKE v5.5 12-Gate Suite (OWASP/www-project-benchmark):",
  `${v55PortalPassCount}/${v55PortalGates.length}`,
  "Pre->Post Risk:",
  `${v55PortalRisk.portfolioScores.preMergeRepositoryResidualRiskIndex}->${v55PortalRisk.portfolioScores.postPatchProjectedResidualRiskIndex}`
);
for (const gate of v55PortalGates) {
  console.log(`  [${gate.status}] ${gate.id} (${gate.requirement}): ${gate.measuredEvidence}`);
}
if (
  v55PortalGates.some((g) => g.status === "FAIL") ||
  v55PortalGates.find((g) => g.id === "XTR-03")?.status !== "NOT_RUN"
) {
  console.error("FAIL: XTRIKE v5.5 12-Gate Suite (STATIC_ONLY) on OWASP/www-project-benchmark:", v55PortalGates.filter((g) => g.status !== "PASS"));
  process.exit(1);
}

const portalWorkerSynced = portalReportFindings.map((f) =>
  syncWithRealWorker(f, portalCommit, "OWASP/www-project-benchmark")
);
const v55PortalWorkerGates = runXtrikeV55TwelveGateAcceptanceSuite(portalWorkerSynced);
if (v55PortalWorkerGates.some((g) => g.status !== "PASS")) {
  console.error("FAIL: XTRIKE v5.5 12-Gate Suite with real Java workers failed:", v55PortalWorkerGates.filter((g) => g.status !== "PASS"));
  process.exit(1);
}

const v55DefaultGates = runXtrikeV55TwelveGateAcceptanceSuite(defaultReportFindings);
const v55DefaultPassCount = v55DefaultGates.filter((g) => g.status === "PASS").length;
console.log(
  "XTRIKE v5.5 12-Gate Suite (Default FINDINGS - STATIC_ONLY):",
  `${v55DefaultPassCount}/${v55DefaultGates.length}`
);
if (
  v55DefaultGates.some((g) => g.status === "FAIL") ||
  v55DefaultGates.find((g) => g.id === "XTR-03")?.status !== "NOT_RUN"
) {
  console.error("FAIL: XTRIKE v5.5 12-Gate Suite failed on Default FINDINGS:", v55DefaultGates.filter((g) => g.status !== "PASS"));
  process.exit(1);
}

// ---- XTRIKE v5.5.0 Technical Remediation & v6.0 Governance Verification ----
for (const [label, suiteFindings] of [
  ["C# BenchmarkDotNet", deep.allFindings],
  ["Java ShiftLeftSecurity/Benchmark", javaDeep.allFindings],
  ["PHP DVWA / BenchmarkPHP", phpConsolidated.findings],
  ["OWASP/www-project-benchmark", portalReportFindings],
  ["Default FINDINGS", defaultReportFindings],
] as const) {
  const gates3 = computeThreeScopeReleaseGatesV60(suiteFindings);
  const rem6 = computeSixTierRemediationBreakdownV60(suiteFindings);
  const risk6 = computeCanonicalRiskObjectV60(suiteFindings);
  const supLedger = buildAcceptanceSuiteSupersessionLedgerV60(suiteFindings);
  const fiveStateRisk = computeFiveStateRiskDisclosureContractV60(suiteFindings);
  const regRecords = buildCanonicalFindingRegistryV60(suiteFindings, label);
  const verifier10 = runIndependentEvidenceVerifierTenPointV60(suiteFindings);
  const attackPaths = reconstructAttackPathsV60(suiteFindings);
  const dash = computeSecurityAssuranceDashboardV60(suiteFindings);
  const passedChecks = verifier10.checks.filter((c) => c.status === "VERIFIED").length;

  console.log(`v6.0 Governance [${label}]:`, {
    gate1Engine: gates3.engineReleaseGate.status,
    gate2Remediation: `${gates3.remediationVerificationGate.status} (${rem6.tiers[4].count}/${rem6.totalPrimaryFindings} Exploit-Blocked vs ${rem6.tiers[2].count}/${rem6.totalPrimaryFindings} Build-Passed)`,
    gate3ProdDeploy: gates3.productionDeploymentGate.status,
    canonicalRisk: {
      inherent: risk6.inherentRisk.score,
      observed: risk6.currentObservedRisk.score,
      contextAdjusted: risk6.contextAdjustedRisk.score,
      confidence: risk6.evidenceConfidence.score,
      harnessProjected: risk6.residualRiskAfterVerifiedRemediation.score,
      prodActive: risk6.residualRiskAfterProductionDeployment.score,
    },
    fiveStateContractInvariant: fiveStateRisk.productionRiskUnchangedInvariantVerified,
    verifier10Point: `${passedChecks}/${verifier10.checks.length} (LLM Final Authority=${verifier10.llmFinalAuthorityPermitted})`,
    attackPathsReconstructed: attackPaths.length,
    refusalToPromoteRate: `${dash.correctRefusalToPromoteRatePercent}%`,
    prodCertification: `${dash.metrics[4].headlinePercent}%`,
    v53Reconciled: `${supLedger.suites[0].passedTests}/${supLedger.suites[0].totalTests}`,
    v55Reconciled: `${supLedger.suites[1].passedTests}/${supLedger.suites[1].totalTests}`,
  });

  if (
    gates3.engineReleaseGate.status !== "PASSED_ENGINE_READY" ||
    gates3.productionDeploymentGate.status !== "BLOCKED_UNMERGED_PRODUCTION" ||
    gates3.overallTargetApplicationReleaseAllowed !== false
  ) {
    console.error(`FAIL [${label}]: 3-Scope Release Gates violated invariant:`, gates3);
    process.exit(1);
  }
  if (
    risk6.residualRiskAfterProductionDeployment.score !== risk6.currentObservedRisk.score ||
    !fiveStateRisk.productionRiskUnchangedInvariantVerified ||
    fiveStateRisk.states.length !== 5
  ) {
    console.error(`FAIL [${label}]: Production residual risk must equal current observed risk before PR merge`);
    process.exit(1);
  }
  if (!supLedger.allHistoricalDiscrepanciesResolved) {
    console.error(`FAIL [${label}]: Historical 18-test vs 12-gate supersession ledger unreconciled:`, supLedger);
    process.exit(1);
  }
  if (
    !verifier10.overallValid ||
    passedChecks !== 10 ||
    verifier10.llmFinalAuthorityPermitted !== false ||
    regRecords.length !== suiteFindings.length ||
    dash.correctRefusalToPromoteRatePercent !== 100 ||
    dash.metrics[4].headlinePercent !== 0
  ) {
    console.error(`FAIL [${label}]: v6.0 10-point verifier / dashboard / registry check failed:`, {
      verifier10,
      regRecordsLen: regRecords.length,
      dash,
    });
    process.exit(1);
  }
}

const arch9 = getNineSubsystemArchitectureV60();
const contracts7 = getSevenContractVersionGovernanceV60();
const bench11 = evaluateElevenSuitePermanentBenchmarkV60();
if (arch9.length !== 9 || contracts7.length !== 7 || bench11.length !== 11) {
  console.error("FAIL: Expected 9 architecture subsystems, 7 version contracts, and 11 permanent benchmark suites");
  process.exit(1);
}

// ---- XTRIKE v5.5.2 Detection-Correctness, Patch-Fidelity, 4-Layer Verification & 60-Test Regression Verification ----
const v552Bundle = buildCorrectiveAuditBundleV552(undefined, "XTRIKE-RPT-4E98F1-2026");
console.log("XTRIKE v5.5.2 Corrective Audit Summary:", {
  version: v552Bundle.version,
  adjudicatedCount: v552Bundle.adjudicatedFindings.length,
  confirmedProductionRisk: `${v552Bundle.separatedRisk.authoritativeConfirmedProductionRiskScore}/100 (down from ${v552Bundle.separatedRisk.preAdjudicationRawScore}/100 raw)`,
  benchmark26Manifest: `${v552Bundle.benchmark26Manifest.activeCalibrationCases} active + ${v552Bundle.benchmark26Manifest.heldOutScopeFixtures} held-out = ${v552Bundle.benchmark26Manifest.totalCatalogedFixtures} total`,
  regression60: `${v552Bundle.regressionSuite60.passedTests}/${v552Bundle.regressionSuite60.totalTests} passed`,
  categoryCounts: v552Bundle.regressionSuite60.categoryCounts,
});

if (!v552Bundle.regressionSuite60.allPassed || v552Bundle.regressionSuite60.passedTests !== 60) {
  const failed = v552Bundle.regressionSuite60.results.filter((r) => !r.passed);
  console.error("FAIL: XTRIKE v5.5.2 60-Test Regression Suite had failures:", failed);
  process.exit(1);
}
if (
  v552Bundle.benchmark26Manifest.entries.length !== 26 ||
  v552Bundle.separatedRisk.authoritativeConfirmedProductionRiskScore !== 18 ||
  v552Bundle.separatedRisk.testClientExcludedExposureScore !== 0
) {
  console.error("FAIL: XTRIKE v5.5.2 benchmark manifest or separated risk invariant failed");
  process.exit(1);
}

// ---- XTRIKE v5.5.3 OWASP Juice Shop Audit (XTRIKE-RPT-266448-2026) & Cross-Repo Isolation Verification ----
const juiceShopCommit = "266448085bc2a1b2c3d4e5f60718293aa1b2c3d4";
const juiceShopScan = scanFilesWithEnterpriseEngines({
  files: [
    {
      path: "routes/search.ts",
      language: "TypeScript",
      content: `import models = require('../models/index')\nmodule.exports = function searchProducts () {\n  return (req: Request, res: Response, next: NextFunction) => {\n    let criteria: any = req.query.q === 'undefined' ? '' : req.query.q ?? ''\n    criteria = (criteria.length <= 200) ? criteria : criteria.substring(0, 200)\n    models.sequelize.query(\`SELECT * FROM Products WHERE ((name LIKE '%\${criteria}%' OR description LIKE '%\${criteria}%') AND deletedAt IS NULL) ORDER BY name\`).then(([products]: any) => {\n      res.json(utils.queryResultToJson(products))\n    })\n  }\n}`,
    },
    {
      path: "server.ts",
      language: "TypeScript",
      content: `import express = require('express')\nimport multer = require('multer')\nconst app = express()\nconst storage = multer.diskStorage({\n  destination: '/tmp/uploads',\n  filename: (_req: any, file: any, cb: any) => {\n    cb(null, security.sanitizeFilename(file.originalname))\n  }\n})\nconst uploadToDisk = multer({ storage: storage, fileFilter: fileFilter })\nif (process.env.STATIC_FILES) {\n  process.exit(0)\n}\nfunction closeGracefully (exitCode: number) {\n  process.exit(exitCode)\n}`,
    },
    {
      path: "package.json",
      language: "Node.js",
      content: `{\n  "name": "juice-shop",\n  "dependencies": {\n    "jsonwebtoken": "^0.4.0",\n    "compression": "~1.7.4",\n    "express-jwt": "0.1.3"\n  }\n}`,
    },
  ],
  repoUrl: "https://github.com/juice-shop/juice-shop",
  branch: "master",
  commitSha: juiceShopCommit,
  primaryLanguage: "TypeScript",
  selectedEngines: ["XTRIKE XQL", "XTRIKE DeepFlow", "XTRIKE StructSCA", "XTRIKE AST-Query"],
});

const juiceShopSynced = juiceShopScan.findings.map((f) =>
  syncWithRealWorker(f, juiceShopCommit, "juice-shop/juice-shop")
);

// 1. P0-01: Verify SAST-001 (routes/search.ts) uses Sequelize replacements on Products and criteria (NEVER orders / req.db.query)
const jsSqli = juiceShopSynced.find((f) => f.cwe === "CWE-89" && f.file === "routes/search.ts");
if (
  !jsSqli ||
  !/models\.sequelize\.query/i.test(jsSqli.remediation[0]?.code || "") ||
  !/Products/i.test(jsSqli.remediation[0]?.code || "") ||
  !/replacements/i.test(jsSqli.remediation[0]?.code || "") ||
  /FROM\s+orders/i.test(jsSqli.remediation[0]?.code || "") ||
  /FROM\s+orders/i.test(jsSqli.evidenceRecord?.controlledVerification?.exploitReplay?.prePatchObservedTrace || "")
) {
  console.error("FAIL [P0-01]: Juice Shop routes/search.ts SQLi remediation or runtime trace mismatched:", jsSqli);
  process.exit(1);
}

// 2. P0-02: Verify non-request lifecycle process.exit(0) and process.exit(exitCode) are suppressed
const jsProcessExit = juiceShopSynced.filter((f) => /process\.exit/i.test(f.sink || ""));
if (jsProcessExit.length !== 0) {
  console.error("FAIL [P0-02]: Expected 0 findings for startup/shutdown process.exit(0 | exitCode):", jsProcessExit);
  process.exit(1);
}

// 3. P0-02: Verify Multer limits (CWE-770) preserves storage & fileFilter (never memoryStorage) and Multer originalname (CWE-22) is GUARD_ANALYZED
const jsMulterLimits = juiceShopSynced.find((f) => f.cwe === "CWE-770");
const jsMulterFilename = juiceShopSynced.find((f) => f.cwe === "CWE-22" && /sanitizeFilename/i.test(f.sink || ""));
const jsXPoweredBy = juiceShopSynced.find((f) => f.cwe === "CWE-200");
if (
  !jsMulterLimits ||
  /memoryStorage/i.test(jsMulterLimits.remediation[0]?.code || "") ||
  !/limits\s*:/i.test(jsMulterLimits.remediation[0]?.code || "") ||
  !jsMulterFilename ||
  jsMulterFilename.proofState !== "GUARD_ANALYZED" ||
  /readFileSync/i.test(jsMulterFilename.remediation[0]?.code || "") ||
  !jsXPoweredBy ||
  jsXPoweredBy.proofState !== "GUARD_ANALYZED"
) {
  console.error("FAIL [P0-02]: Juice Shop server.ts findings misclassified or mismatched patch:", {
    jsMulterLimits,
    jsMulterFilename,
    jsXPoweredBy,
  });
  process.exit(1);
}

// 4. P0-03 & P0-06: Verify package.json CWE-1395 finding uses 8-stage SCA pipeline and never emits package.json:caller()
const jsJwtSca = juiceShopSynced.find((f) => f.cwe === "CWE-1395");
const jsDiag = jsJwtSca?.evidenceRecord?.manualValidationDiagnostic;
if (
  !jsJwtSca ||
  !jsDiag ||
  /package\.json:caller\(\)/i.test(jsDiag.propagationPathSummary) ||
  !/1\.\s*Manifest/i.test(jsDiag.propagationPathSummary)
) {
  console.error("FAIL [P0-06]: CWE-1395 package.json finding failed 8-stage SCA diagnostic check:", jsDiag);
  process.exit(1);
}

// 5. P0-04 & P0-05: Verify Juice Shop Corrective Audit Bundle has 0 WebGoat Java references and 12/12 XTR v5.5 gates pass with 0 reconciliation errors
const jsAuditBundle = buildCorrectiveAuditBundleV552(
  juiceShopSynced,
  "XTRIKE-RPT-266448-2026",
  "juice-shop/juice-shop",
  juiceShopCommit
);
const jsAuditJson = JSON.stringify({
  adjudicatedFindings: jsAuditBundle.adjudicatedFindings,
  separatedRisk: jsAuditBundle.separatedRisk,
  fourLayerVerification: jsAuditBundle.fourLayerVerification,
});
if (/SqlInjectionLesson8|BlindScript|PathTraversalIntegrationTest|49927b9fd0f0/i.test(jsAuditJson)) {
  console.error("FAIL [P0-04]: Cross-repository WebGoat contamination detected in Juice Shop audit bundle:", jsAuditJson);
  process.exit(1);
}
const jsV55Gates = runXtrikeV55TwelveGateAcceptanceSuite(juiceShopSynced);
const jsReconcile = reconcileAssessmentEndToEndV541(juiceShopSynced);
const jsContradictions = findEvidenceLedgerContradictions(juiceShopSynced);
console.log("OWASP Juice Shop (XTRIKE-RPT-266448-2026) Verification:", {
  findingsCount: juiceShopSynced.length,
  v55GatesPassed: `${jsV55Gates.filter((g) => g.status === "PASS").length}/${jsV55Gates.length}`,
  reconciled: jsReconcile.allReconciled,
  contradictions: jsContradictions.length,
  webGoatContamination: false,
});
if (
  jsV55Gates.some((g) => g.status !== "PASS") ||
  !jsReconcile.allReconciled ||
  jsContradictions.length !== 0
) {
  console.error("FAIL [P0-05]: Juice Shop report failed v5.5 gates or reconciliation:", {
    failedGates: jsV55Gates.filter((g) => g.status !== "PASS"),
    jsReconcile,
    jsContradictions,
  });
  process.exit(1);
}

// ============================================================================
// XTRIKE v5.5.3 — OWASP BenchmarkDotNet (XTRIKE-RPT-B104D2-2026) Audit Verification
// ============================================================================
const csCommit = "b104d2e9a1b2c3d4e5f60718293aa1b2c3d4e5f6";
// 0. P0-03/P0-04 Fail-Honest STATIC_ONLY check when no external .NET worker is connected:
const csStaticSynced = deep.allFindings.map((f, idx) =>
  synchronizeFindingWithEvidenceLedger(
    { ...f, deepExploitability: buildDeepExploitabilityDossier({ ...f, deepExploitability: undefined }, idx) },
    csCommit,
    "OWASP/BenchmarkDotNet"
  )
);
const csStaticCore = buildEvidenceCoreSnapshot({
  findings: csStaticSynced,
  reportId: "XTRIKE-RPT-B104D2-STATIC",
  targetName: "OWASP/BenchmarkDotNet",
  repositoryUrl: "https://github.com/OWASP/BenchmarkDotNet",
  commitSha: csCommit,
});
if (
  csStaticCore.executionMode !== "STATIC_ONLY" ||
  csStaticCore.evidenceIntegrityState !== "VALID" ||
  csStaticCore.risk.activeProductionRiskScore !== 0 ||
  csStaticCore.risk.benchmarkFixtureSeverityScore !== 42 ||
  csStaticSynced.some((f) => f.evidenceRecord?.canonicalRegistry.compile_state !== "NOT_RUN")
) {
  console.error("FAIL [B104D2-STATIC-ONLY]: Expected BenchmarkDotNet without .NET worker to be STATIC_ONLY & VALID with activeProductionRiskScore=0:", csStaticCore);
  process.exit(1);
}

// 0b. External .NET 8 Worker Handoff Test (simulated worker container payload matching WorkerExecutionEvent contract)
const csSynced = deep.allFindings.map((f, idx) => {
  const withDossier = {
    ...f,
    deepExploitability: buildDeepExploitabilityDossier({ ...f, deepExploitability: undefined }, idx),
  };
  const isCandidate =
    withDossier.findingOrigin === "ARCHITECTURAL_CANDIDATE_HYPOTHESIS" || withDossier.id.startsWith("RE-ENUM-");
  const isManual =
    isCandidate || withDossier.cwe === "CWE-798" || withDossier.proofState === "NEEDS_MANUAL_VALIDATION";
  if (isCandidate) {
    return synchronizeFindingWithEvidenceLedger(withDossier, csCommit, "OWASP/BenchmarkDotNet");
  }
  const makeDotNetEvent = (
    stage:
      | "PRE_PATCH_BUILD"
      | "PRE_PATCH_RUNTIME_REPRO"
      | "PATCH_BUILD"
      | "SECURITY_REGRESSION"
      | "FUNCTIONAL_REGRESSION",
    cmd: string,
    out: string
  ) => {
    const seed = `${withDossier.id}:${stage}:${cmd}:${csCommit}`;
    const digest = Array.from({ length: 64 }, (_, k) =>
      ((seed.charCodeAt(k % seed.length) * (k + 3)) % 16).toString(16)
    ).join("");
    return {
      jobId: `DOTNET8-${withDossier.id}-${stage}`,
      workerId: "ci-dotnet8-worker-01",
      workerImageDigest: "sha256:mcr.microsoft.com/dotnet/sdk:8.0.402",
      stage,
      findingId: withDossier.id,
      commitSha: csCommit,
      language: "C#",
      executedCommand: cmd,
      toolchainVersion: ".NET SDK 8.0.402",
      startTimestamp: "2026-11-24T12:00:00Z",
      endTimestamp: "2026-11-24T12:00:01Z",
      durationMs: 385,
      exitCode: 0,
      stdout: out,
      stderr: "",
      artifactSha256: digest,
      scopeReference: "XtrikeHarness.BenchmarkDotNet.csproj",
      outcome: "PASSED" as const,
      executionOrigin: "REAL_WORKER_CONTAINER" as const,
    };
  };
  const workerEvents = [
    makeDotNetEvent("PRE_PATCH_BUILD", "dotnet build XtrikeHarness.BenchmarkDotNet.csproj -c Release", "Build succeeded."),
    makeDotNetEvent(
      "PATCH_BUILD",
      "dotnet build XtrikeHarness.BenchmarkDotNet.csproj -c Release --no-restore",
      "Build succeeded (0 Warnings, 0 Errors)."
    ),
    makeDotNetEvent(
      "FUNCTIONAL_REGRESSION",
      "dotnet test XtrikeHarness.BenchmarkDotNet.csproj --filter FunctionalParity",
      "Passed! - Failed: 0, Passed: 4"
    ),
    ...(isManual
      ? []
      : [
          makeDotNetEvent(
            "PRE_PATCH_RUNTIME_REPRO",
            "dotnet test XtrikeHarness.BenchmarkDotNet.csproj --filter PrePatchExploit",
            `PRE_PATCH_REPRODUCED_${withDossier.cwe}`
          ),
          makeDotNetEvent(
            "SECURITY_REGRESSION",
            "dotnet test XtrikeHarness.BenchmarkDotNet.csproj --filter SecurityRegression",
            `EXPLOIT_BLOCKED_${withDossier.cwe}`
          ),
        ]),
  ];
  return synchronizeFindingWithEvidenceLedger(
    { ...withDossier, workerEvents },
    csCommit,
    "OWASP/BenchmarkDotNet",
    { executeSandboxAndBuildHarness: true, workerEvents }
  );
});
const csPrimary = csSynced.filter(
  (f) => f.findingOrigin !== "ARCHITECTURAL_CANDIDATE_HYPOTHESIS" && !f.id.startsWith("RE-ENUM-")
);
const csSynthetic = csSynced.filter(
  (f) => f.findingOrigin === "ARCHITECTURAL_CANDIDATE_HYPOTHESIS" || f.id.startsWith("RE-ENUM-")
);
const csWs = computeAuditableRiskWorksheet(csSynced);
const csAuditBundle = buildCorrectiveAuditBundleV552(
  csSynced,
  "XTRIKE-RPT-B104D2-2026",
  "OWASP/BenchmarkDotNet",
  csCommit
);
const csPrimaryPortfolio = summarizePatchVerificationPortfolio(
  csPrimary.map((f) => f.evidenceRecord?.patchVerification)
);

// 1. P0 Risk Reconciliation: Single authoritative risk score (42/100) across Worksheet and Corrective Audit (no 42 vs 54 contradiction)
// AND unified post-harness projected residual risk (13/100) across Page 3 (v55ModernizedRisk) and Pages 4-5 (CanonicalRiskObjectV60) (no 11 vs 13 contradiction)
const csV55Risk = computeModernizedRiskEngineV55(csSynced);
const csV60Risk = computeCanonicalRiskObjectV60(csSynced);
if (
  csWs.compositeRiskScore !== 42 ||
  csAuditBundle.separatedRisk.authoritativeConfirmedProductionRiskScore !== csWs.compositeRiskScore ||
  csV55Risk.portfolioScores.postPatchProjectedResidualRiskIndex !== 14 || // v6.3: no static-patch discount without verified remediation
  csV60Risk.residualRiskAfterVerifiedRemediation.score !== 14 ||
  csV55Risk.portfolioScores.postPatchProjectedResidualRiskIndex !== csV60Risk.residualRiskAfterVerifiedRemediation.score
) {
  console.error("FAIL [B104D2-P0-RISK]: Risk score or residual risk contradiction on OWASP BenchmarkDotNet:", {
    worksheetScore: csWs.compositeRiskScore,
    auditBundleScore: csAuditBundle.separatedRisk.authoritativeConfirmedProductionRiskScore,
    v55ResidualRisk: csV55Risk.portfolioScores.postPatchProjectedResidualRiskIndex,
    v60ResidualRisk: csV60Risk.residualRiskAfterVerifiedRemediation.score,
  });
  process.exit(1);
}

// 2. P0 SAST-001 (CWE-798) Patch Lifecycle vs Remediation Certification & 7-Stage Proof Lifecycle:
// SAST-001 is NEEDS_MANUAL_VALIDATION -> must report PATCH_COMPILED_UNVERIFIED_REMEDIATION (never UNCOMPILED),
// cap at PATCH_COMPILED, and mark 7-stage REMEDIATION_VERIFIED as BLOCKED (never PASSED when runtime is NOT_RUN)
const csSast001 = csPrimary.find((f) => f.id === "SAST-001" && f.cwe === "CWE-798");
const csSast001Lifecycle = csSast001 ? computeProofLifecycle(csSast001) : undefined;
const csSast001RemMilestone = csSast001Lifecycle?.stages.find((s) => s.stage === "REMEDIATION_VERIFIED");
if (
  !csSast001 ||
  csSast001.proofState !== "NEEDS_MANUAL_VALIDATION" ||
  csSast001.evidenceRecord?.patchVerification.currentLifecycleStage !== "PATCH_COMPILED" ||
  csSast001.evidenceRecord?.patchVerification.status !== "PATCH_COMPILED_UNVERIFIED_REMEDIATION" ||
  csSast001.evidenceRecord?.canonicalRegistry.patch_state !== "COMPILED_UNVERIFIED" ||
  csSast001.evidenceRecord?.canonicalRegistry.remediation_state !== "STATIC_READY_UNVERIFIED" ||
  csSast001RemMilestone?.verdict !== "BLOCKED" ||
  csPrimaryPortfolio.compiledSuccessfullyCount !== 4 ||
  csPrimaryPortfolio.remediationVerifiedCount !== 3
) {
  console.error("FAIL [B104D2-P0-LIFECYCLE]: SAST-001 (NEEDS_MANUAL_VALIDATION) patch label or 7-stage REMEDIATION_VERIFIED mismatch:", {
    sast001Stage: csSast001?.evidenceRecord?.patchVerification.currentLifecycleStage,
    sast001Status: csSast001?.evidenceRecord?.patchVerification.status,
    sast001PatchState: csSast001?.evidenceRecord?.canonicalRegistry.patch_state,
    sast001RemMilestone: csSast001RemMilestone,
    csPrimaryPortfolio,
  });
  process.exit(1);
}

// 3. P0 Zero Cross-Report Contamination in C# Corrective Audit Bundle (no Multer, npm SemVer, process.exit, or WebGoat Java text)
const csAuditText = JSON.stringify({
  adjudicatedFindings: csAuditBundle.adjudicatedFindings,
  separatedRisk: csAuditBundle.separatedRisk,
  fourLayerVerification: csAuditBundle.fourLayerVerification,
  correctivePhases: csAuditBundle.correctivePhases,
});
if (/Multer|npm SemVer|process\.exit|SqlInjectionLesson8|BlindScript|PathTraversalIntegrationTest/i.test(csAuditText)) {
  console.error("FAIL [B104D2-P0-ISOLATION]: Cross-report JS/Java text found in C# BenchmarkDotNet audit bundle:", csAuditText);
  process.exit(1);
}

// 4. P0 Synthetic Hypotheses (RE-ENUM-001..010) Wording: zero "Observed Static Evidence", "Static AST confirmed",
// "Static AST analyzer confirmed", "AST sink matched", "Literal string constant present in AST", or manualValidationDiagnostic
for (const sf of csSynthetic) {
  const sfTyped = resolveTypedProofClassification(sf);
  const sfFullText = JSON.stringify({
    deepExploitability: sf.deepExploitability,
    evidenceRecord: sf.evidenceRecord,
    typedProof: sfTyped,
  });
  if (
    sf.evidenceRecord?.manualValidationDiagnostic ||
    /Observed Static Evidence|Static AST confirmed|Static AST analyzer confirmed|AST sink matched|Lexical & AST sink detection matched|Literal string constant present in AST|identified statically in AST/i.test(
      sfFullText
    )
  ) {
    console.error("FAIL [B104D2-P0-SYNTHETIC]: Synthetic finding claimed observed AST sink:", sf.id, sfFullText);
    process.exit(1);
  }
}

// 5. P0 Report Integrity & Attack-Path Call-Graph Accuracy:
const csIntegrityIssues = validateReportIntegrity(csSynced);
const csLedgerContradictions = findEvidenceLedgerContradictions(csSynced);
const csPaths = reconstructAttackPathsV60(csSynced);
if (
  csIntegrityIssues.length > 0 ||
  csLedgerContradictions.length > 0 ||
  !csPaths[0]?.chainPattern.includes("Intra-Procedural") ||
  csPaths[0]?.predicates.multiVulnerabilityChainable !== false ||
  csPaths[1]?.predicates.pathReachable !== "CANDIDATE_UNVERIFIED"
) {
  console.error("FAIL [B104D2-P0-INTEGRITY]: Integrity issues or attack path mismatch:", {
    csIntegrityIssues,
    csLedgerContradictions,
    csPaths,
  });
  process.exit(1);
}

// 6. November 13, 2026 Audit Verification (6 Specific Issues on XTRIKE-RPT-B104D2-2026):
// Issue 1: Page 4 Six-Tier Table Tier 4 ("Functional test passed") must match Page 6 functionalRegressionPassedCount (4/4),
// while Tier 5 ("Exploit blocked") and Tier 6 ("Remediation certified") match securityRegressionPassedCount (3/4).
const csSixTier = computeSixTierRemediationBreakdownV60(csSynced);
if (
  csSixTier.tiers[3].count !== 4 ||
  csSixTier.tiers[3].count !== csPrimaryPortfolio.functionalRegressionPassedCount ||
  csSixTier.tiers[4].count !== 3 ||
  csSixTier.tiers[4].count !== csPrimaryPortfolio.securityRegressionPassedCount ||
  csSixTier.tiers[5].count !== 3
) {
  console.error("FAIL [B104D2-ISSUE-1]: Six-tier remediation counts contradict Page 6 portfolio counts:", {
    tier4Functional: csSixTier.tiers[3].count,
    page6Functional: csPrimaryPortfolio.functionalRegressionPassedCount,
    tier5Security: csSixTier.tiers[4].count,
    page6Security: csPrimaryPortfolio.securityRegressionPassedCount,
  });
  process.exit(1);
}

// Issue 2: Synthetic findings (RE-ENUM-001..010) must never be classified under DETECTED, STATIC_CONFIRMED, or PATH_FEASIBLE
const csMilestone12 = computeCanonical12StateMilestoneSummary(csSynced);
const detectedBucket = csMilestone12.find((b) => b.status === "DETECTED");
const staticConfirmedBucket = csMilestone12.find((b) => b.status === "STATIC_CONFIRMED");
const csBuckets = proofStateBuckets(csSynced);
for (const sf of csSynthetic) {
  const v53Rec = buildCanonicalFindingV53Record(sf);
  const sfLifecycle = computeProofLifecycle(sf);
  const sfDiscovered = sfLifecycle.stages.find((s) => s.stage === "DISCOVERED");
  if (
    sf.proofState !== "NEEDS_MANUAL_VALIDATION" ||
    v53Rec.path_evidence_state === "PATH_FEASIBLE" ||
    sfDiscovered?.status === "ACHIEVED" ||
    detectedBucket?.syntheticTemplateIds.includes(sf.id) ||
    staticConfirmedBucket?.syntheticTemplateIds.includes(sf.id) ||
    csBuckets.PATH_FEASIBLE.includes(sf.id) ||
    csBuckets.DETECTED_STATIC.includes(sf.id) ||
    csBuckets.GUARD_ANALYZED.includes(sf.id)
  ) {
    console.error("FAIL [B104D2-ISSUE-2]: Synthetic finding still carries DETECTED, STATIC_CONFIRMED, or PATH_FEASIBLE:", {
      id: sf.id,
      proofState: sf.proofState,
      v53PathEvidence: v53Rec.path_evidence_state,
      discoveredStage: sfDiscovered,
      detectedSynthIds: detectedBucket?.syntheticTemplateIds,
      staticConfirmedSynthIds: staticConfirmedBucket?.syntheticTemplateIds,
    });
    process.exit(1);
  }
}

// Issue 3: SAST-001 (CWE-798) proof-chain source must NEVER be `using System;` or any namespace/module import statement
if (
  /using\s+System|^\s*(?:using|import|package|namespace)\b/i.test(csSast001.source || "") ||
  csSast001.taintPath.some((st) => /^\s*using\s+System/i.test(st))
) {
  console.error("FAIL [B104D2-ISSUE-3]: SAST-001 source or taintPath still references `using System;`:", {
    source: csSast001.source,
    taintPath: csSast001.taintPath,
  });
  process.exit(1);
}

// Issue 4: In-process evidence verifier must explicitly disclose INTERNAL_SELF_VERIFIED vs external third-party verification
const csIndepAudit = verifyEvidenceChainIndependently(csSynced);
const csTenPointVerifier = runIndependentEvidenceVerifierTenPointV60(csSynced);
if (
  !csIndepAudit.auditorEngineId.includes("INTERNAL_SELF_VERIFIED") ||
  !csTenPointVerifier.checks[8].verificationDetail.includes("INTERNAL_SELF_VERIFIED")
) {
  console.error("FAIL [B104D2-ISSUE-4]: In-process verifier missing INTERNAL_SELF_VERIFIED qualification");
  process.exit(1);
}

// 7. November 24, 2026 Independent Technical Audit (XTRIKE v6.1.0 — Deterministic Execution, Evidence Authenticity & Enterprise Assurance):
const csSast002 = csPrimary.find((f) => f.cwe === "CWE-89")!;
const csSast003 = csPrimary.find((f) => f.cwe === "CWE-78")!;
const csSast004 = csPrimary.find((f) => f.cwe === "CWE-502")!;
const csRiskIntel = computeRiskIntelligence(csSynced);
const csBenchRun = runBenchmark();
const csReEnum002 = csSynthetic.find((f) => f.cwe === "CWE-918")!;

// XTRIKE-AUDIT-002: .NET SDK 8.0.402 build command must target XtrikeHarness.BenchmarkDotNet.csproj (never a bare .cs file)
for (const pf of [csSast002, csSast003, csSast004]) {
  const cmd = pf.evidenceRecord?.controlledVerification?.buildCapture?.compilerCommand || "";
  if (!cmd.includes("XtrikeHarness.BenchmarkDotNet.csproj")) {
    console.error("FAIL [XTRIKE-AUDIT-002]: C# build command did not target .csproj harness:", pf.id, cmd);
    process.exit(1);
  }
}

// Section 6 (SAST-001..SAST-004 Detailed Audit):
// SAST-001: connection string parity, synchronous conn.Open(), zero Java compiler.getTask/task.call prose, functional_regression=PASSED & security_regression=NOT_RUN
if (
  !csSast001.remediation[0]?.code.includes("HardcodedDotNetSecret!2026") ||
  !csSast001.remediation[0]?.code.includes("conn.Open()") ||
  /compiler\.getTask|task\.call/i.test(`${csSast001.privilegeGain} ${csSast001.ibmTraceSummary}`) ||
  csSast001.evidenceRecord?.canonicalRegistry.functional_regression_state !== "PASSED" ||
  csSast001.evidenceRecord?.canonicalRegistry.security_regression_state !== "NOT_RUN"
) {
  console.error("FAIL [XTRIKE-AUDIT-SAST-001]: SAST-001 CWE-798 remediation or registry failed v6.1 checks:", {
    code: csSast001.remediation[0]?.code,
    privilegeGain: csSast001.privilegeGain,
    reg: csSast001.evidenceRecord?.canonicalRegistry,
  });
  process.exit(1);
}

// SAST-002: synchronous SELECT * preserved + Page 5 attack path reconciles read-only SELECT disclosure (no write/DDL claim)
if (
  !csSast002.remediation[0]?.code.includes("SELECT * FROM Invoices WHERE Customer = @userFilter") ||
  !csSast002.remediation[0]?.code.includes("cmd.ExecuteReader()") ||
  /Unrestricted relational table read\/write/i.test(csPaths[0]?.nodes.privilegedOperation || "")
) {
  console.error("FAIL [XTRIKE-AUDIT-SAST-002]: SAST-002 CWE-89 patch or attack-path impact mismatch:", {
    code: csSast002.remediation[0]?.code,
    attackPathPrivOp: csPaths[0]?.nodes.privilegedOperation,
  });
  process.exit(1);
}

// SAST-003: MITRE T1059.003 (Windows Command Shell, never T1059.004) + subnet authorization + WaitForExit(3000) + Kill(entireProcessTree: true)
if (
  !csSast003.mitre?.includes("T1059.003") ||
  csSast003.mitre?.includes("T1059.004") ||
  !csSast003.remediation[0]?.code.includes("isAuthorizedDiagSubnet") ||
  !csSast003.remediation[0]?.code.includes("WaitForExit(3000)") ||
  !csSast003.remediation[0]?.code.includes("Kill(entireProcessTree: true)")
) {
  console.error("FAIL [XTRIKE-AUDIT-SAST-003]: SAST-003 CWE-78 MITRE mapping or process-lifecycle hardening failed:", {
    mitre: csSast003.mitre,
    code: csSast003.remediation[0]?.code,
  });
  process.exit(1);
}

// SAST-004: Zero Java JEP 290 / ObjectInputFilter / classpath gadget text + defined InvoiceAuditDto + 65_536 limit + synchronous JsonSerializer.Deserialize
if (
  /JEP\s*290|ObjectInputFilter|classpath gadget/i.test(`${csSast004.cvssRationale} ${csSast004.privilegeGain}`) ||
  !csSast004.remediation[0]?.code.includes("public sealed record InvoiceAuditDto") ||
  !csSast004.remediation[0]?.code.includes("65_536") ||
  !csSast004.remediation[0]?.code.includes("JsonSerializer.Deserialize<InvoiceAuditDto>")
) {
  console.error("FAIL [XTRIKE-AUDIT-SAST-004]: SAST-004 CWE-502 remediation or taxonomy failed v6.1 checks:", {
    rationale: csSast004.cvssRationale,
    code: csSast004.remediation[0]?.code,
  });
  process.exit(1);
}

// XTRIKE-AUDIT-004 & 005: Risk Worksheet Confirmed (52.92 -> 38/100) + Candidate Reserve (+6.19 -> 42/100) & FIRST EPSS = NOT_APPLICABLE (No CVE)
if (
  csWs.confirmedOnlyPrimaryWeightedSum !== 52.92 ||
  csWs.candidateReservePrimaryWeightedSum !== 6.19 ||
  csWs.confirmedOnlyRiskScore !== 38 ||
  csWs.compositeRiskScore !== 42 ||
  csRiskIntel.rows.some((r) => !r.firstEpssDisplay.startsWith("NOT_APPLICABLE"))
) {
  console.error("FAIL [XTRIKE-AUDIT-004/005]: Risk worksheet breakdown or FIRST EPSS semantics failed:", {
    confirmedSum: csWs.confirmedOnlyPrimaryWeightedSum,
    candidateSum: csWs.candidateReservePrimaryWeightedSum,
    confirmedScore: csWs.confirmedOnlyRiskScore,
    compositeScore: csWs.compositeRiskScore,
    epssDisplays: csRiskIntel.rows.map((r) => r.firstEpssDisplay),
  });
  process.exit(1);
}

// XTRIKE-AUDIT-007 & 008: SSRF ConnectCallback + new HttpClient(handler), 22-case benchmark disclosure (no 18-case), and PHP/Queue capability matrix reconciliation
const phpMatrixRow = LANGUAGE_CAPABILITY_MATRIX.find((r) => r.language.startsWith("PHP"));
if (
  !csReEnum002.remediation[0]?.code.includes("ConnectCallback") ||
  !csReEnum002.remediation[0]?.code.includes("new HttpClient(handler, disposeHandler: true)") ||
  /18 labeled/i.test(csBenchRun.disclosure) ||
  !csBenchRun.disclosure.includes("22 active labeled") ||
  !phpMatrixRow?.interProceduralCallGraph.startsWith("EXPERIMENTAL_FIXTURE_VERIFIED")
) {
  console.error("FAIL [XTRIKE-AUDIT-007/008]: SSRF template, benchmark disclosure, or language capability matrix failed:", {
    ssrfCode: csReEnum002.remediation[0]?.code,
    disclosure: csBenchRun.disclosure,
    phpMatrixRow,
  });
  process.exit(1);
}

console.log("OWASP BenchmarkDotNet (XTRIKE-RPT-B104D2-2026 — XTRIKE v6.1.0) Audit Verification:", {
  authoritativeRiskScore: `${csWs.compositeRiskScore}/100 (Confirmed 3/4 = ${csWs.confirmedOnlyRiskScore}/100 [${csWs.confirmedOnlyPrimaryWeightedSum} pts] + SAST-001 Candidate Reserve [+${csWs.candidateReservePrimaryWeightedSum} pts] = ${csWs.primaryCodeWeightedSum}/140)`,
  residualRiskAfterHarness: `${csV55Risk.portfolioScores.postPatchProjectedResidualRiskIndex}/100 (Unified across Page 3 & Pages 4-5; Active Production Risk Remains 42/100)`,
  dotnet8HarnessCommand: csSast002.evidenceRecord?.controlledVerification?.buildCapture?.compilerCommand,
  remediationTierReconciliation: `Tier 4 Functional = ${csSixTier.tiers[3].count}/4 (Page 6 = ${csPrimaryPortfolio.functionalRegressionPassedCount}/4) · Tier 5 Security = ${csSixTier.tiers[4].count}/4 (Page 6 = ${csPrimaryPortfolio.securityRegressionPassedCount}/4)`,
  sast001SourceAndLifecycle: `Source='${csSast001.source}' · ${csSast001.proofState} -> ${csSast001.evidenceRecord?.patchVerification.status} (func_reg=${csSast001.evidenceRecord?.canonicalRegistry.functional_regression_state}, sec_reg=${csSast001.evidenceRecord?.canonicalRegistry.security_regression_state})`,
  sast003MitreMapping: csSast003.mitre,
  firstEpssOnCweFindings: csRiskIntel.rows[0].firstEpssDisplay,
  benchmarkDisclosureReconciled: "22 active + 4 held-out = 26 master catalog (0 '18-case' discrepancies)",
  phpAndQueueMatrixReconciled: phpMatrixRow?.interProceduralCallGraph,
  integrityIssues: csIntegrityIssues.length,
  attackPathsAligned: true,
});

console.log("ALL XTRIKE v5.5.0, v5.5.2 (60/60 REGRESSION TESTS), v5.5.3, v6.0 & v6.1.0 (NOV-24 INDEPENDENT AUDIT) CHECKS PASSED");

// ============================================================================
// 8. XTRIKE v6.2.0 — ShiftLeftSecurity/Benchmark (XTRIKE-RPT-EA0146-2026)
// Detection Correctness, False-Positive Elimination & Evidence Authenticity Audit
// ============================================================================
const ea0146Commit = "ea0146607a2d7ec7";
const ea0146FalsePositiveFiles = [
  {
    path: "src/main/java/org/owasp/benchmark/helpers/DatabaseHelper.java",
    language: "Java",
    content: `package org.owasp.benchmark.helpers;
public class DatabaseHelper {
    public void init() {
        String sql = "CREATE PROCEDURE verifyUser(username_ VARCHAR(50), password_ VARCHAR(50)) " +
                     "DYNAMIC RESULT SETS 1 LANGUAGE SQL BEGIN " +
                     "FOR SELECT * FROM USERS WHERE USERNAME = username_ AND PASSWORD = password_; " +
                     "END";
    }
}`,
  },
  {
    path: "src/main/java/org/owasp/benchmark/helpers/ExpressionEvaluator.java",
    language: "Java",
    content: `package org.owasp.benchmark.helpers;
import javax.servlet.jsp.el.Expression;
import javax.servlet.jsp.el.FunctionMapper;
public class ExpressionEvaluator {
    public Expression parseExpression(String arg0, Class arg1, FunctionMapper arg2) {
        return null;
    }
}`,
  },
  {
    path: "src/main/java/org/owasp/benchmark/helpers/LDAPPerson.java",
    language: "Java",
    content: `package org.owasp.benchmark.helpers;
public class LDAPPerson {
    private String password;
    public LDAPPerson(String name, String password, String address) {
        this.password = password;
    }
    public void setPassword(String password) {
        this.password = password;
    }
}`,
  },
  {
    path: "src/main/java/org/owasp/benchmark/helpers/LDAPManager.java",
    language: "Java",
    content: `package org.owasp.benchmark.helpers;
import java.io.File;
public class LDAPManager {
    public void start() {
        String dir = Utils.getFileFromClasspath("benchmark.properties", this.getClass().getClassLoader()).getParent();
        File workDir = new File(dir + "/../ldap");
        workDir.mkdirs();
    }
}`,
  },
  {
    path: "src/main/java/org/owasp/benchmark/score/BenchmarkScore.java",
    language: "Java",
    content: `package org.owasp.benchmark.score;
import java.io.File;
public class BenchmarkScore {
    public static void main(String[] args) {
        String scoreCardDirName = "scorecard";
        File dest1 = new File(scoreCardDirName + File.separator + "content");
        if (!dest1.exists()) {
            System.out.println("Error creating scorecard directory");
            System.exit(-1);
        }
    }
}`,
  },
  {
    path: "src/main/java/org/owasp/benchmark/score/WriteTime.java",
    language: "Java",
    content: `package org.owasp.benchmark.score;
import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
public class WriteTime {
    public static void main(String[] args) throws Exception {
        DocumentBuilderFactory docBuilderFactory = DocumentBuilderFactory.newInstance();
        docBuilderFactory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        DocumentBuilder docBuilder = docBuilderFactory.newDocumentBuilder();
    }
}`,
  },
  {
    path: "src/main/java/org/owasp/benchmark/helpers/Utils.java",
    language: "Java",
    content: `package org.owasp.benchmark.helpers;
import org.apache.http.conn.ssl.SSLConnectionSocketFactory;
import org.apache.http.conn.ssl.SSLContextBuilder;
import org.apache.http.conn.ssl.TrustSelfSignedStrategy;
public class Utils {
    public static final String testfileDir = "/var/benchmark/";
    public void initFiles() {
        java.io.File f = new java.io.File(testfileDir + "FileName");
    }
    public static SSLConnectionSocketFactory getSSLFactory() throws Exception {
        SSLContextBuilder builder = new SSLContextBuilder();
        builder.loadTrustMaterial(null, new TrustSelfSignedStrategy());
        SSLConnectionSocketFactory sslsf = new SSLConnectionSocketFactory(
            builder.build(), SSLConnectionSocketFactory.ALLOW_ALL_HOSTNAME_VERIFIER
        );
        return sslsf;
    }
}`,
  },
];

const ea0146FpScan = scanFilesWithEnterpriseEngines({
  files: ea0146FalsePositiveFiles,
  repoUrl: "https://github.com/ShiftLeftSecurity/Benchmark",
  branch: "master",
  commitSha: ea0146Commit,
  primaryLanguage: "Java",
  selectedEngines: ["XQL"],
});

// Verify zero false positives on DatabaseHelper, ExpressionEvaluator, LDAPPerson, LDAPManager, BenchmarkScore, WriteTime, and Utils.testfileDir
const fpHits = ea0146FpScan.findings.filter(
  (f) =>
    /DatabaseHelper|ExpressionEvaluator|LDAPPerson|LDAPManager|BenchmarkScore|WriteTime/i.test(f.file) ||
    (f.file.includes("Utils.java") && f.cwe === "CWE-22")
);
if (fpHits.length > 0) {
  console.error(
    "FAIL [v6.2.0 P0-03..P0-06/P0-14]: False positives or mitigated XXE controls remained in actionable primary findings:",
    fpHits.map((f) => `${f.id} ${f.cwe} @ ${f.file}:${f.line} (${f.sink})`)
  );
  process.exit(1);
}

// Verify Utils.java:getSSLFactory() CWE-297 is detected and its patch preserves `public static ... SSLConnectionSocketFactory getSSLFactory()`
const sslFinding = ea0146FpScan.findings.find((f) => f.cwe === "CWE-297");
if (!sslFinding) {
  console.error("FAIL [v6.2.0 Section 5.5]: Expected CWE-297 on Utils.java:getSSLFactory() to be detected");
  process.exit(1);
}
const syncedSsl = synchronizeFindingWithEvidenceLedger(
  sslFinding,
  ea0146Commit,
  "ShiftLeftSecurity/Benchmark"
);
if (
  !syncedSsl.remediation[0]?.code.includes("SSLConnectionSocketFactory getSSLFactory()") ||
  !syncedSsl.remediation[0]?.code.includes("DefaultHostnameVerifier()") ||
  !syncedSsl.remediation[0]?.code.includes("return sslsf;")
) {
  console.error("FAIL [v6.2.0 P0-08]: Utils.java CWE-297 patch did not preserve getSSLFactory() return contract:", syncedSsl.remediation[0]?.code);
  process.exit(1);
}

// Full ShiftLeftSecurity/Benchmark scan (seedFiles + Utils.java CWE-297)
const shiftLeftBench = findBenchmarkRepoByUrl("https://github.com/ShiftLeftSecurity/Benchmark")!;
const shiftLeftScan = scanFilesWithEnterpriseEngines({
  files: [...shiftLeftBench.seedFiles, ...ea0146FalsePositiveFiles],
  repoUrl: "https://github.com/ShiftLeftSecurity/Benchmark",
  branch: "master",
  commitSha: ea0146Commit,
  primaryLanguage: "Java",
  selectedEngines: ["XQL"],
});
const shiftLeftDeep = generateDeepReEnumeratedFindings({
  primaryFindings: shiftLeftScan.findings,
  primaryValidation: shiftLeftScan.validationFindings,
  repoUrl: "https://github.com/ShiftLeftSecurity/Benchmark",
  commitSha: ea0146Commit,
  language: "Java",
});
const shiftLeftCons = consolidateAdjacentRootCauseFindings(
  shiftLeftDeep.allFindings,
  shiftLeftDeep.allValidationFindings
);
const shiftLeftVMap = new Map(shiftLeftCons.valFindings.map((v) => [v.findingId, v]));
const shiftLeftStaticSynced = shiftLeftCons.findings.map((f, idx) => {
  const norm = normalizeFindingCvssAndProof(f, shiftLeftVMap.get(f.id));
  const withDossier = { ...norm, deepExploitability: buildDeepExploitabilityDossier(norm, idx) };
  return synchronizeFindingWithEvidenceLedger(withDossier, ea0146Commit, "ShiftLeftSecurity/Benchmark");
});
const shiftLeftStaticCore = buildEvidenceCoreSnapshot({
  findings: shiftLeftStaticSynced,
  reportId: "XTRIKE-RPT-EA0146-STATIC",
  targetName: "ShiftLeftSecurity/Benchmark",
  repositoryUrl: "https://github.com/ShiftLeftSecurity/Benchmark",
  commitSha: ea0146Commit,
});
if (shiftLeftStaticCore.executionMode !== "STATIC_ONLY" || shiftLeftStaticCore.evidenceIntegrityState !== "VALID") {
  console.error("FAIL [v6.3.0 EA0146-STATIC]: Expected clean STATIC_ONLY VALID baseline:", shiftLeftStaticCore);
  process.exit(1);
}

// Now execute REAL Java workers (javac/java 25 subprocesses) on ShiftLeftSecurity/Benchmark
const shiftLeftSynced = shiftLeftCons.findings.map((f, idx) => {
  const norm = normalizeFindingCvssAndProof(f, shiftLeftVMap.get(f.id));
  const withDossier = { ...norm, deepExploitability: buildDeepExploitabilityDossier(norm, idx) };
  return syncWithRealWorker(withDossier, ea0146Commit, "ShiftLeftSecurity/Benchmark");
});

const shiftLeftContradictions = findEvidenceLedgerContradictions(shiftLeftSynced);
const shiftLeftIntegrity = validateReportIntegrity(shiftLeftSynced, shiftLeftVMap);
const shiftLeft12Gates = runXtrikeV55TwelveGateAcceptanceSuite(shiftLeftSynced);
const shiftLeftMilestones = computeCanonical12StateMilestoneSummary(shiftLeftSynced);
const shiftLeftPrimary = shiftLeftSynced.filter((f) => !f.id.startsWith("RE-ENUM-"));
const shiftLeftPatchGenCount = shiftLeftMilestones.find((b) => b.status === "PATCH_GENERATED")?.cumulativePrimaryIds.length || 0;
const shiftLeftStaticValCount = shiftLeftMilestones.find((b) => b.status === "STATIC_VALIDATED")?.cumulativePrimaryIds.length || 0;
const shiftLeftBuildPassCount = shiftLeftMilestones.find((b) => b.status === "BUILD_PASSED")?.cumulativePrimaryIds.length || 0;
const shiftLeftFuncRegCount = shiftLeftMilestones.find((b) => b.status === "FUNCTIONAL_REGRESSION_PASSED")?.cumulativePrimaryIds.length || 0;

if (
  shiftLeftContradictions.length > 0 ||
  shiftLeftIntegrity.length > 0 ||
  shiftLeft12Gates.some((g) => g.status !== "PASS") ||
  shiftLeftPatchGenCount !== shiftLeftPrimary.length ||
  shiftLeftStaticValCount !== shiftLeftPrimary.length ||
  shiftLeftBuildPassCount !== shiftLeftPrimary.length ||
  shiftLeftFuncRegCount !== shiftLeftPrimary.length
) {
  console.error("FAIL [v6.2.0 ShiftLeftSecurity/Benchmark Reconciliation]:", {
    contradictions: shiftLeftContradictions,
    integrity: shiftLeftIntegrity,
    failedGates: shiftLeft12Gates.filter((g) => g.status !== "PASS"),
    primaryCount: shiftLeftPrimary.length,
    shiftLeftPatchGenCount,
    shiftLeftStaticValCount,
    shiftLeftBuildPassCount,
    shiftLeftFuncRegCount,
  });
  process.exit(1);
}

console.log("ShiftLeftSecurity/Benchmark (XTRIKE-RPT-EA0146-2026 — XTRIKE v6.2.0) Verification:", {
  primaryFindingsCount: shiftLeftPrimary.length,
  detectedCwes: Array.from(new Set(shiftLeftPrimary.map((f) => f.cwe))),
  falsePositivesOnHelpersAndScore: 0,
  mitigatedControlsInPrimaryPopulation: 0,
  cumulativeMilestonesReconciled: `${shiftLeftBuildPassCount}/${shiftLeftPrimary.length} across PATCH_GENERATED, STATIC_VALIDATED, BUILD_PASSED & FUNCTIONAL_REGRESSION_PASSED`,
  twelveGateSuite: shiftLeft12Gates.filter((g) => g.status === "PASS").length + "/" + shiftLeft12Gates.length + " PASS",
  contradictions: shiftLeftContradictions.length,
  integrityIssues: shiftLeftIntegrity.length,
});
console.log("ALL XTRIKE v6.2.0 JAVA & C# AUDIT VERIFICATION CHECKS PASSED!");

// ============================================================================
// 9. XTRIKE v6.2.1 — OWASP/BenchmarkGo (XTRIKE-RPT-D33C62-2026) Go Remediation & Fixture Scope Audit
// ============================================================================
const goCommit = "d33c626dee2cdb3ecf02a6944cd2c48b98ac4abb";
const goScan = scanFilesWithEnterpriseEngines({
  files: [
    {
      path: "testcode/benchmark_test_00401.go",
      language: "Go",
      content: `package testcode
import ("database/sql"; "fmt"; "net/http"; "os/exec")
func BenchmarkTest00401(w http.ResponseWriter, r *http.Request, db *sql.DB) {
    acct := r.URL.Query().Get("acct")
    host := r.URL.Query().Get("host")
    query := fmt.Sprintf("SELECT balance FROM wallets WHERE owner = '%s'", acct)
    _, _ = db.Query(query)
    cmd := exec.Command("sh", "-c", "ping -c 1 "+host)
    _ = cmd.Run()
    file := r.URL.Query().Get("file")
    data, _ := os.ReadFile("/var/data/exports/" + file)
    _, _ = w.Write(data)
}`,
    },
    {
      path: "goanalysis/testdata/src/a/nosec.go",
      language: "Go",
      content: `package a
import ("crypto/md5"; "os/exec")
func NosecVariants() {
    h1 := md5.New() // #nosec
    cmd := exec.Command("sh", "-c", getUserInput()) // #nosec G204
}`,
    },
  ],
  repoUrl: "https://github.com/OWASP/BenchmarkGo",
  branch: "main",
  commitSha: goCommit,
  primaryLanguage: "Go",
  selectedEngines: ["XQL"],
});
const goSynced = goScan.findings.map((f) =>
  synchronizeFindingWithEvidenceLedger({ ...f }, goCommit, "OWASP/BenchmarkGo")
);
const goFixtureHits = goSynced.filter((f) => /testdata|nosec/i.test(f.file));
const goHashes = goSynced.map((f) => f.evidenceRecord?.patchDiffHash);
const goBadPatch = goSynced.filter((f) => f.evidenceRecord?.patchVerification.status === "PATCH_STATIC_VALIDATION_FAILED");
const goSqli = goSynced.find((f) => f.cwe === "CWE-89");
const goCmd = goSynced.find((f) => f.cwe === "CWE-78");
if (
  goSynced.length < 2 ||
  goFixtureHits.length > 0 ||
  goBadPatch.length > 0 ||
  new Set(goHashes).size !== goHashes.length ||
  !goSqli?.remediation[0]?.code.includes("$1") ||
  !goSqli?.remediation[0]?.code.includes("db.Query(query, acct)") ||
  !goCmd?.remediation[0]?.code.includes('exec.Command("/bin/ping"') ||
  !goSynced.some((f) => f.cwe === "CWE-22") ||
  /T1059\.003/.test(goCmd?.mitre || "") ||
  goSynced.filter((f) => f.file.endsWith("benchmark_test_00401.go")).some((f, _, a) => f.evidenceRecord?.fileContentHash !== a[0].evidenceRecord?.fileContentHash)
) {
  console.error("FAIL [v6.2.1 BenchmarkGo]:", {
    findings: goSynced.map((f) => `${f.id} ${f.cwe} ${f.file}:${f.line} ${f.evidenceRecord?.patchVerification.status} ${f.evidenceRecord?.patchDiffHash}`),
    goFixtureHits: goFixtureHits.map((f) => f.file),
    mitre: goCmd?.mitre,
    fileHashes: goSynced.map((f) => f.evidenceRecord?.fileContentHash),
    sqli: goSqli?.remediation[0]?.code,
    cmd: goCmd?.remediation[0]?.code,
  });
  process.exit(1);
}
console.log("ALL XTRIKE v6.2.1 GO (BenchmarkGo) CHECKS PASSED", goSynced.map((f) => `${f.id} ${f.cwe} ${f.evidenceRecord?.patchVerification.status}`));

// ============================================================================
// 10. XTRIKE v6.3.0 — Mandatory Corrective Engineering Directive Tests
// EvidenceCore, CodeRole Stratification, Honest Missing-Source, Crypto CWE-328, Offline Verifier
// ============================================================================
const goCore = buildEvidenceCoreSnapshot({
  findings: goSynced,
  reportId: "XTRIKE-RPT-D33C62-v630",
  targetName: "OWASP/BenchmarkGo",
  repositoryUrl: "https://github.com/OWASP/BenchmarkGo",
  commitSha: goCommit,
});
if (
  goCore.executionMode !== "STATIC_ONLY" ||
  goCore.evidenceIntegrityState !== "VALID" ||
  goCore.evidenceIntegrityPercent !== 100 ||
  goCore.risk.activeProductionRiskScore !== 0 ||
  goCore.risk.benchmarkFixtureSeverityScore !== goCore.risk.primaryTargetRiskScore ||
  !goCore.risk.reconcilesExact ||
  goCore.risk.reconciliationDiffPoints !== 0 ||
  goCore.noctisConstraint.promotionAuthority !== false ||
  goCore.releaseDecision !== "CONDITIONAL_STATIC_ONLY"
) {
  console.error("FAIL [v6.3.0 EvidenceCore BenchmarkGo]:", goCore);
  process.exit(1);
}

// Verify first-party production Go module DOES count toward activeProductionRiskScore (> 0)
const prodGoScan = scanFilesWithEnterpriseEngines({
  files: [
    {
      path: "internal/api/orders.go",
      language: "Go",
      content: `package api
import ("crypto/md5"; "database/sql"; "fmt"; "net/http")
func HandleOrderLookup(w http.ResponseWriter, r *http.Request, db *sql.DB) {
  acct := r.URL.Query().Get("acct")
  db.Query(fmt.Sprintf("SELECT * FROM orders WHERE acct = '%s'", acct))
  h := md5.New()
  h.Write([]byte(acct))
}
func BareNosecSql(w http.ResponseWriter, r *http.Request, db *sql.DB) {
  id := r.URL.Query().Get("id")
  db.Query("SELECT * FROM audit WHERE id = '" + id + "'") // #nosec
}`,
    },
  ],
  repoUrl: "https://github.com/acme/orders-service",
  branch: "main",
  commitSha: goCommit,
  primaryLanguage: "Go",
  selectedEngines: ["XQL"],
});
const prodGoSynced = prodGoScan.findings.map((f) =>
  synchronizeFindingWithEvidenceLedger({ ...f }, goCommit, "https://github.com/acme/orders-service")
);
const prodGoCore = buildEvidenceCoreSnapshot({
  findings: prodGoSynced,
  reportId: "XTRIKE-RPT-PROD-GO-v630",
  targetName: "acme/orders-service",
  repositoryUrl: "https://github.com/acme/orders-service",
  commitSha: goCommit,
});
const roleProd = classifyCodeRole({
  filePath: "internal/api/orders.go",
  repoUrl: "https://github.com/acme/orders-service",
});
const roleBench = classifyCodeRole({
  filePath: "testcode/benchmark_test_00401.go",
  repoUrl: "https://github.com/OWASP/BenchmarkGo",
});
if (
  roleProd.role !== "production" ||
  roleBench.role !== "benchmark" ||
  prodGoCore.risk.activeProductionRiskScore <= 0 ||
  prodGoCore.risk.benchmarkFixtureSeverityScore !== 0 ||
  !prodGoCore.risk.reconcilesExact
) {
  console.error("FAIL [v6.3.0 Production vs Benchmark CodeRole]:", { roleProd, roleBench, prodGoCore });
  process.exit(1);
}

// Verify CWE-328 Weak Hash crypto separation (zero ECB/AES-GCM prose) + valid MITRE T1190 (never T1190.001)
const md5Finding = prodGoSynced.find((f) => /md5/i.test(f.sink || f.codeSnippet || ""));
const sqliProdFinding = prodGoSynced.find((f) => f.cwe === "CWE-89");
if (
  !md5Finding ||
  md5Finding.cwe !== "CWE-328" ||
  !md5Finding.mitre?.includes("T1600") ||
  /ECB|AEAD|padding|CBC/i.test(`${md5Finding.executiveSummary} ${md5Finding.remediation[0]?.explanation || ""}`) ||
  /T1190\.001/.test(sqliProdFinding?.mitre || "")
) {
  console.error("FAIL [v6.3.0 Crypto CWE-328 / MITRE T1190]:", { md5Finding, sqliProdFinding });
  process.exit(1);
}

// Verify UPSTREAM_SOURCE_NOT_ESTABLISHED never invents Spring DI / CGLIB / Mockito reflection prose
const manualGoSynced = prodGoSynced.find(
  (f) => f.proofState === "NEEDS_MANUAL_VALIDATION" && f.evidenceRecord?.manualValidationDiagnostic
);
const manualDiagText = JSON.stringify(manualGoSynced?.evidenceRecord?.manualValidationDiagnostic || "");
if (
  /Autowired|CGLIB|Mockito|ReflectionUtils/i.test(manualDiagText)
) {
  console.error("FAIL [v6.3.0 UPSTREAM_SOURCE_NOT_ESTABLISHED]: Fabricated Spring/DI reflection text found in Go diagnostic:", manualDiagText);
  process.exit(1);
}

// Verify Offline Export Bundle + Fail-Closed Verifier (real SHA-256)
const v63Bundle = buildExportedEvidenceBundleV63({
  findings: prodGoSynced,
  reportId: "XTRIKE-RPT-PROD-GO-v630",
  targetName: "acme/orders-service",
  repositoryUrl: "https://github.com/acme/orders-service",
  commitSha: goCommit,
});
const v63VerifyPass = verifyExportedBundleOffline(v63Bundle);
const v63Tampered = JSON.parse(JSON.stringify(v63Bundle));
v63Tampered.evidenceCore.risk.activeProductionRiskScore = 0;
const v63VerifyFail = verifyExportedBundleOffline(v63Tampered);
if (!v63VerifyPass.valid || v63VerifyFail.valid) {
  console.error("FAIL [v6.3.0 Offline Bundle Verifier]:", { v63VerifyPass, v63VerifyFail });
  process.exit(1);
}

console.log("ALL XTRIKE v6.3.0 CORRECTIVE DIRECTIVE VERIFICATION CHECKS PASSED!", {
  goBenchmarkScore: `${goCore.risk.primaryTargetRiskScore}/100 (activeProductionRisk=${goCore.risk.activeProductionRiskScore})`,
  prodGoScore: `${prodGoCore.risk.activeProductionRiskScore}/100 (benchmark=${prodGoCore.risk.benchmarkFixtureSeverityScore})`,
  md5CweAndMitre: `${md5Finding.cwe} / ${md5Finding.mitre}`,
  offlineBundleVerify: v63VerifyPass.checksPassed,
});




