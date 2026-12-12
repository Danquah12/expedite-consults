/**
 * XTRIKE Scanner Integrity Benchmark (v6.4.0) — release-blocking.
 *
 * Maps the reviewer's 20-case Scanner Integrity checklist (XTRIKE-RPT-B106F4-2026 §11, SI-001..SI-020) to
 * executable checks. Each case is reported as one of:
 *   COVERED          — exercised by assertions in this file (pure/offline, deterministic)
 *   NOT_COVERED      — NOT exercised here; reason printed. Never counted as a pass.
 *
 * Offline unit-level checks of the gate, provenance validator, remediation builders and source-level
 * regression guards. This file does NOT hit the network and does NOT replace live acquisition tests.
 *
 * Run: tsx --tsconfig tsconfig.json scripts/test-scanner-integrity.ts
 */
import fs from "node:fs";
import path from "node:path";
import FINDINGS from "../data/findings";
import { BENCHMARK_32_REPOS } from "../data/benchmark-repos";
import {
  buildPhpHarnessSource,
  buildCSharpHarnessSource,
} from "../lib/server-worker-runner";
import type { SASTFinding } from "../types/sast";
import type { ScanExecutionLedger } from "../lib/scan-execution-ledger";
import {
  evaluateScanIntegrity,
  buildScanContract,
  deriveAcquisitionMode,
  isFixtureCorpusMember,
  type ScanIntegrityInput,
} from "../lib/scan-integrity-gate";
import { validateSourceProvenance } from "../lib/source-provenance";
import { consolidateAdjacentRootCauseFindings } from "../lib/live-sast-scanner";
import { synthesizeContextExactRemediation } from "../lib/controlled-verification-stage";
import {
  classifyCryptoPurpose,
  validateCryptoRemediation,
  buildJavaWeakDigestPatch,
} from "../lib/crypto-purpose";
import { scaProtocolForManifest, JS_ONLY_SCA_TOKENS } from "../lib/sca-verification";
import { scanFilesWithEnterpriseEngines } from "../lib/enterprise-sast-engine";

let failed = 0;
let total = 0;
const t = (name: string, cond: boolean, detail = "") => {
  total++;
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  " + detail}`);
  if (!cond) failed++;
};

// ---------------------------------------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------------------------------------
const baseFixtureFinding = FINDINGS[0];
const mkFinding = (over: Partial<SASTFinding> = {}): SASTFinding =>
  ({
    ...baseFixtureFinding,
    id: "SAST-001",
    title: "SQL built by string concatenation",
    cwe: "CWE-89",
    file: "app/db/queries.py",
    line: 12,
    language: "Python",
    sourceProvenance: { status: "VERIFIED", detail: "app/db/queries.py:12 matches the scanned file content." },
    ...over,
  }) as SASTFinding;

const mkLedger = (over: Partial<ScanExecutionLedger> = {}): ScanExecutionLedger =>
  ({
    ledgerVersion: "XTRIKE-EXEC-LEDGER-v1.0",
    executionCategory: "COMPREHENSIVE_SAST",
    completionStatus: "COMPLETED",
    completionGatePassed: true,
    completionGateFailures: [],
    repositoryCommitSha: "c5cb68a7084e4ae7dcc60e6a98768720a81841e8",
    commitImmutable: true,
    treeTruncated: false,
    totalFilesDiscovered: 40,
    totalEligibleFiles: 23,
    documentationOnlyFiles: 2,
    excludedFiles: 15,
    filesAcquired: 23,
    filesParsed: 23,
    filesAnalyzed: 23,
    filesFailed: 0,
    filesTruncated: 0,
    filesSkippedDueToCapOrBudget: 0,
    linesOfCodeAnalyzed: 3220,
    runtimeJobsExecuted: 0,
    syntheticFallbackUsed: false,
    acquisitionCoveragePercent: 100,
    acquisitionMethod: "GITHUB_TARBALL_STREAM_AT_COMMIT",
    ...over,
  }) as unknown as ScanExecutionLedger;

const mkSession = (over: Partial<ScanIntegrityInput> = {}): ScanIntegrityInput => ({
  repoUrl: "https://github.com/OWASP/BenchmarkPython",
  scanMode: "github-live",
  sastFindings: [mkFinding()],
  executionLedger: mkLedger(),
  completionStatus: "COMPLETED",
  ...over,
});

// ---------------------------------------------------------------------------------------------------------
// Sanity: gate is wired to the real fixture corpus
// ---------------------------------------------------------------------------------------------------------
t("fixture corpus is non-empty and detector recognises its members", FINDINGS.length >= 20 && FINDINGS.every((f) => isFixtureCorpusMember(f)));
t("a genuine finding is not misclassified as a fixture member", !isFixtureCorpusMember(mkFinding()));

// ---------------------------------------------------------------------------------------------------------
// SI-001 / SI-002 — failed acquisition & empty repository: zero accepted findings, risk NOT_ASSESSED
// ---------------------------------------------------------------------------------------------------------
{
  // Exact shape the live API returned for OWASP/BenchmarkPython and for a nonexistent repo.
  const failedLedger = mkLedger({
    completionStatus: "NO_ELIGIBLE_SOURCE_FILES",
    completionGatePassed: false,
    completionGateFailures: ["NO_ELIGIBLE_SOURCE_FILES: Zero eligible source files or dependency manifests acquired."],
    totalEligibleFiles: 0,
    filesAcquired: 0,
    filesAnalyzed: 0,
    linesOfCodeAnalyzed: 0,
    acquisitionCoveragePercent: 0,
    acquisitionMethod: "GITHUB_REST_TREE_FALLBACK",
  });
  const r = evaluateScanIntegrity(mkSession({ sastFindings: [], executionLedger: failedLedger, completionStatus: "NO_ELIGIBLE_SOURCE_FILES" }));
  t("SI-001/002 zero-file ledger => BLOCKED_ACQUISITION_FAILED", r.verdict === "BLOCKED_ACQUISITION_FAILED" && r.blocked);
  t("SI-001/002 zero accepted findings", r.acceptedFindings.length === 0);
  t("SI-001/002 repository risk NOT_ASSESSED (never 0 or 100)", r.risk.status === "NOT_ASSESSED" && r.risk.repositoryRiskScore === null);
  t("SI-001/002 production risk UNKNOWN", r.risk.productionRisk === "UNKNOWN");
  t("SI-001/002 acquisition mode ACQUISITION_FAILED", r.acquisitionMode === "ACQUISITION_FAILED");
  t("SI-001/002 release BLOCKED, synthetic fallback disallowed, Noctis has no promotion authority",
    r.releaseDecision === "BLOCKED" && r.syntheticFallbackAllowed === false && r.noctisPromotionAuthority === false);
  const contract = buildScanContract(r) as any;
  t("SI-001/002 contract: scan_status FAILED, repository_risk_score null",
    contract.scan_status === "FAILED" && contract.risk.repository_risk_score === null && contract.completion_gate.passed === false);

  // The reported incident: 27 contaminated findings + zero-file ledger => all quarantined, none accepted.
  const contaminated = evaluateScanIntegrity(
    mkSession({ sastFindings: FINDINGS, executionLedger: failedLedger, completionStatus: "NO_ELIGIBLE_SOURCE_FILES" })
  );
  t("INCIDENT zero-file ledger + 27 fixture findings => all quarantined", contaminated.quarantined.length === FINDINGS.length && contaminated.acceptedFindings.length === 0);
  t("INCIDENT contract exposes quarantined_candidates count", (buildScanContract(contaminated) as any).findings.quarantined_candidates === FINDINGS.length);
}

// ---------------------------------------------------------------------------------------------------------
// SI-020 — fixture corpus can never become repository-observed
// ---------------------------------------------------------------------------------------------------------
{
  // Even with a PASSING ledger and fabricated "VERIFIED" provenance, corpus members are quarantined.
  const stamped = FINDINGS.map((f) => ({ ...f, sourceProvenance: { status: "VERIFIED" as const, detail: "stamped" } }));
  const r = evaluateScanIntegrity(mkSession({ sastFindings: stamped }));
  t("SI-020 fixture members quarantined even when stamped VERIFIED with a passing ledger",
    r.acceptedFindings.length === 0 && r.quarantined.every((q) => q.code === "FIXTURE_CORPUS_MEMBER"));
  t("SI-020 all-fixture result => BLOCKED_EVIDENCE_INTEGRITY_FAILURE", r.verdict === "BLOCKED_EVIDENCE_INTEGRITY_FAILURE");

  const none = evaluateScanIntegrity(null);
  t("SI-020 no session => BLOCKED_NO_ACTIVE_SCAN with zero findings (no implicit fixture)", none.verdict === "BLOCKED_NO_ACTIVE_SCAN" && none.acceptedFindings.length === 0);

  const fx = evaluateScanIntegrity(null, { referenceFixtureMode: true });
  t("SI-020 explicit reference-fixture mode is labelled and never carries a risk score",
    fx.verdict === "REFERENCE_FIXTURE" && fx.acquisitionMode === "SYNTHETIC_FIXTURE" && fx.risk.status === "NOT_ASSESSED" && /NOT a repository scan/i.test(fx.targetRepository));

  const synth = evaluateScanIntegrity(mkSession({ executionLedger: mkLedger({ syntheticFallbackUsed: true }) }));
  t("SI-020 syntheticFallbackUsed => blocked, mode SYNTHETIC_FIXTURE",
    synth.blocked && synth.acquisitionMode === "SYNTHETIC_FIXTURE" && synth.quarantined[0]?.code === "SYNTHETIC_FALLBACK_USED");
}

// ---------------------------------------------------------------------------------------------------------
// SI-005 — a Python-only repo must not report unrelated Java/TypeScript findings
// ---------------------------------------------------------------------------------------------------------
{
  const pythonFinding = mkFinding({ id: "SAST-001" });
  const javaFromElsewhere = mkFinding({
    id: "SAST-002",
    title: "Hardcoded JDBC password",
    cwe: "CWE-798",
    file: "src/main/java/org/owasp/webgoat/lessons/sqlinjection/SqlInjectionLesson5a.java",
    line: 40,
    language: "Java",
    sourceProvenance: { status: "FILE_NOT_FOUND", detail: "file not present in scanned source tree" },
  });
  const noProv = mkFinding({ id: "SAST-003", file: "webhook.controller.ts", sourceProvenance: undefined });
  const r = evaluateScanIntegrity(mkSession({ sastFindings: [pythonFinding, javaFromElsewhere, noProv] }));
  t("SI-005 only the finding bound to acquired source is accepted", r.acceptedFindings.map((f) => f.id).join() === "SAST-001");
  t("SI-005 unrelated-language finding quarantined with provenance reason",
    r.quarantined.some((q) => q.id === "SAST-002" && q.code === "PROVENANCE_NOT_VERIFIED"));
  t("SI-005 finding with no provenance record quarantined (never auto-VERIFIED)",
    r.quarantined.some((q) => q.id === "SAST-003" && q.code === "NO_SOURCE_PROVENANCE"));
  t("SI-005 verdict VALID_PARTIAL_SCOPE and release BLOCKED while quarantine exists",
    r.verdict === "VALID_PARTIAL_SCOPE" && r.releaseDecision === "BLOCKED" && r.integrity.semantic === "FAIL");
  t("SI-005 provenance rate computed from repo-observed findings (1/3)", r.provenance.verified === 1 && r.provenance.unverified === 2 && Math.abs((r.provenance.rate ?? 0) - 1 / 3) < 1e-9);
}

// ---------------------------------------------------------------------------------------------------------
// SI-006 — clean repository: passing ledger, zero findings => VALID, nothing fabricated
// ---------------------------------------------------------------------------------------------------------
{
  const r = evaluateScanIntegrity(mkSession({ sastFindings: [] }));
  t("SI-006 clean repo => VALID with zero findings", r.verdict === "VALID" && r.acceptedFindings.length === 0 && r.quarantined.length === 0);
  t("SI-006 production risk still UNKNOWN (zero findings != zero production risk)", r.risk.productionRisk === "UNKNOWN" && r.risk.runtimeConfirmedRisk === "NOT_ASSESSED");
}

// ---------------------------------------------------------------------------------------------------------
// SI-007 (partial) — gate is a pure function: interleaved evaluations cannot contaminate each other
// ---------------------------------------------------------------------------------------------------------
{
  const a = mkSession({ repoUrl: "https://github.com/acme/a", sastFindings: [mkFinding({ id: "SAST-A1", file: "a/x.py" })] });
  const b = mkSession({ repoUrl: "https://github.com/acme/b", sastFindings: [mkFinding({ id: "SAST-B1", file: "b/y.py" })] });
  const ra1 = evaluateScanIntegrity(a);
  const rb = evaluateScanIntegrity(b);
  const ra2 = evaluateScanIntegrity(a);
  t("SI-007 interleaved evaluations stay isolated and deterministic",
    ra1.acceptedFindings[0].id === "SAST-A1" && rb.acceptedFindings[0].id === "SAST-B1" && ra2.acceptedFindings.length === 1 && ra2.targetRepository === "https://github.com/acme/a");
}

// ---------------------------------------------------------------------------------------------------------
// SI-010 — parser/acquisition failures must surface as incomplete coverage
// ---------------------------------------------------------------------------------------------------------
{
  const partial = mkLedger({ filesFailed: 3, acquisitionCoveragePercent: 87, filesAnalyzed: 20 });
  const r = evaluateScanIntegrity(mkSession({ executionLedger: partial }));
  t("SI-010 failed files => coverage PARTIAL, verdict VALID_PARTIAL_SCOPE, never VALID", r.integrity.coverage === "PARTIAL" && r.verdict === "VALID_PARTIAL_SCOPE");
  t("SI-010 acquisition mode PARTIAL_REPOSITORY_SCAN (not a full live scan)", r.acquisitionMode === "PARTIAL_REPOSITORY_SCAN");
  const truncated = deriveAcquisitionMode(mkSession({ executionLedger: mkLedger({ filesTruncated: 2 }) }));
  t("SI-010 truncated files => PARTIAL_REPOSITORY_SCAN", truncated === "PARTIAL_REPOSITORY_SCAN");
  const full = deriveAcquisitionMode(mkSession());
  t("complete verified acquisition => LIVE_GIT_API_ACQUISITION", full === "LIVE_GIT_API_ACQUISITION");
}

// ---------------------------------------------------------------------------------------------------------
// SI-011 / SI-012 — missing source file and modified excerpt are rejected by provenance validation
// ---------------------------------------------------------------------------------------------------------
{
  const fileText = ["import sqlite3", "def run(db, user):", '    q = "SELECT * FROM t WHERE u=" + user', "    return db.execute(q)", ""].join("\n");
  const good = validateSourceProvenance(
    { id: "SAST-001", cwe: "CWE-89", file: "app/db/queries.py", line: 3, sink: 'q = "SELECT * FROM t WHERE u=" + user', codeSnippet: 'q = "SELECT * FROM t WHERE u=" + user', language: "Python" },
    fileText
  );
  t("SI-011/012 unmodified excerpt at correct line => VERIFIED", good.status === "VERIFIED", JSON.stringify(good));
  const missing = validateSourceProvenance(
    { id: "SAST-002", cwe: "CWE-89", file: "does/not/exist.py", line: 3, sink: "x", codeSnippet: "x = 1", language: "Python" },
    undefined
  );
  t("SI-011 file absent from scanned set => FILE_NOT_FOUND", missing.status === "FILE_NOT_FOUND", JSON.stringify(missing));
  const tampered = validateSourceProvenance(
    { id: "SAST-003", cwe: "CWE-89", file: "app/db/queries.py", line: 3, sink: 'q = "SELECT * FROM t WHERE u=" + user', codeSnippet: 'q = parameterized_secret_unrelated_call(user)', language: "Python" },
    fileText
  );
  t("SI-012 modified/foreign excerpt => rejected (not VERIFIED)", tampered.status !== "VERIFIED", JSON.stringify(tampered));
  const mismatchGate = evaluateScanIntegrity(
    mkSession({ sastFindings: [mkFinding({ sourceProvenance: { status: tampered.status, detail: tampered.detail } as SASTFinding["sourceProvenance"] })] })
  );
  t("SI-012 rejected excerpt is quarantined by the gate", mismatchGate.quarantined.length === 1 && mismatchGate.acceptedFindings.length === 0);

  // Acquisition-manifest membership (when a full manifest is present).
  const withManifest = mkLedger({
    acquisitionManifest: [{ path: "app/db/queries.py", status: "ACQUIRED", byteLength: 100, analyzedByteLength: 100, truncated: false, attempts: 1 }],
  } as Partial<ScanExecutionLedger>);
  const r = evaluateScanIntegrity(
    mkSession({ executionLedger: withManifest, sastFindings: [mkFinding(), mkFinding({ id: "SAST-009", file: "other/never_acquired.py", line: 5 })] })
  );
  t("SI-011 VERIFIED finding whose file is not an ACQUIRED manifest entry is quarantined",
    r.quarantined.some((q) => q.id === "SAST-009" && q.code === "FILE_NOT_IN_ACQUISITION_MANIFEST") && r.acceptedFindings.map((f) => f.id).join() === "SAST-001");
}

// ---------------------------------------------------------------------------------------------------------
// XT-631-04 — no implicit promotion to VERIFIED in the session-load path
// ---------------------------------------------------------------------------------------------------------
{
  const unproven = mkFinding({ id: "SAST-050", sourceProvenance: undefined, file: "svc/a.py" });
  const out = consolidateAdjacentRootCauseFindings([unproven], []);
  t("finding without provenance is NOT auto-labelled VERIFIED on session load", out.findings[0]?.sourceProvenance?.status === "UNVERIFIED_NO_PROVENANCE", JSON.stringify(out.findings[0]?.sourceProvenance));
  const gate = evaluateScanIntegrity(mkSession({ sastFindings: out.findings }));
  t("…and the gate then quarantines it", gate.quarantined.length === 1 && gate.quarantined[0].code === "PROVENANCE_NOT_VERIFIED");
}

// ---------------------------------------------------------------------------------------------------------
// SI-015 — failed mandatory gate blocks certification
// ---------------------------------------------------------------------------------------------------------
{
  const bad = mkFinding({ id: "SAST-070", sourceProvenance: { status: "LINE_MISMATCH", detail: "line moved" } });
  const r = evaluateScanIntegrity(mkSession({ sastFindings: [mkFinding(), bad] }));
  t("SI-015 any AT-TRACE-02 failure => release BLOCKED", r.releaseDecision === "BLOCKED" && r.verdict !== "VALID");
  t("SI-015 cryptographic integrity is reported as NOT_EVALUATED (never inferred from semantic validity)", r.integrity.cryptographic === "NOT_EVALUATED");
}

// ---------------------------------------------------------------------------------------------------------
// SI-014 — incorrect remediation context rejected (F-010: MD5 password hashing must never get AES)
// ---------------------------------------------------------------------------------------------------------
{
  const f010 = FINDINGS.find((f) => f.id === "F-010")!;
  t("F-010 fixture present (MD5 password hashing, CWE-327)", !!f010 && f010.cwe === "CWE-327");
  const purpose = classifyCryptoPurpose(f010);
  t("F-010 purpose classified PASSWORD_HASHING", purpose === "PASSWORD_HASHING", purpose);
  const patch = synthesizeContextExactRemediation(f010);
  t("F-010 context-exact patch is produced", !!patch);
  const code = patch?.code ?? "";
  const executable = code.split(/\r?\n/).filter((l) => !/^\s*\/\//.test(l)).join("\n");
  t("F-010 patch uses an adaptive salted one-way hash (PBKDF2)", /PBKDF2WithHmacSHA256/.test(executable) && /SecureRandom/.test(executable));
  t("F-010 patch contains NO reversible AES/Cipher call in executable code", !/AES\/GCM|Cipher\.getInstance|GCMParameterSpec|ENCRYPT_MODE/.test(executable), executable.slice(0, 200));
  t("F-010 patch validator accepts the corrected remediation", validateCryptoRemediation(purpose, code) === null, String(validateCryptoRemediation(purpose, code)));
  t("F-010 patch uses the password variable present in the vulnerable source", /\bpassword\.toCharArray\(\)/.test(executable));

  const aesPatch = `// ✅ REMEDIATED\nbyte[] iv = new byte[12];\njavax.crypto.Cipher cipher = javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");\ncipher.init(javax.crypto.Cipher.ENCRYPT_MODE, key, new javax.crypto.spec.GCMParameterSpec(128, iv));`;
  const verdict = validateCryptoRemediation("PASSWORD_HASHING", aesPatch);
  t("NEGATIVE CONTROL: AES patch for password hashing is REJECTED", typeof verdict === "string" && /reversible/i.test(verdict), String(verdict));

  const des = { cwe: "CWE-327", sink: 'Cipher.getInstance("DES/ECB/PKCS5Padding")', codeSnippet: 'Cipher c = Cipher.getInstance("DES/ECB/PKCS5Padding");' };
  t("POSITIVE CONTROL: DES/ECB cipher classified SYMMETRIC_ENCRYPTION (AES-GCM remains appropriate)", classifyCryptoPurpose(des) === "SYMMETRIC_ENCRYPTION");
  t("symmetric cipher finding produces no digest patch", buildJavaWeakDigestPatch(des, "SYMMETRIC_ENCRYPTION", "X.java") === null);
  t("MD5 file checksum classified NON_SECURITY_CHECKSUM",
    classifyCryptoPurpose({ cwe: "CWE-328", sink: 'MessageDigest.getInstance("MD5")', codeSnippet: "// compute file checksum for cache key\nMessageDigest.getInstance(\"MD5\")" }) === "NON_SECURITY_CHECKSUM");
  t("weak PRNG for session token classified SECURITY_TOKEN_RANDOMNESS",
    classifyCryptoPurpose({ cwe: "CWE-338", sink: "new Random().nextInt()", codeSnippet: "String sessionToken = Long.toString(new Random().nextLong());" }) === "SECURITY_TOKEN_RANDOMNESS");
  const csPatch = buildJavaWeakDigestPatch(
    { cwe: "CWE-328", sink: 'MessageDigest.getInstance("MD5")', codeSnippet: "MessageDigest.getInstance(\"MD5\") // cache key checksum", line: 7 },
    "NON_SECURITY_CHECKSUM",
    "Cache.java"
  );
  t("non-password digest gets SHA-256 with an explicit 'not for passwords' warning", !!csPatch && /SHA-256/.test(csPatch.code) && /passwords?/i.test(csPatch.explanation));
}

// ---------------------------------------------------------------------------------------------------------
// XT-631-15/16 — CWE-502 patch must not hardcode a foreign DTO and must keep one limit constant
// ---------------------------------------------------------------------------------------------------------
{
  const withCast = mkFinding({
    id: "SAST-080",
    cwe: "CWE-502",
    language: "Java",
    file: "src/main/java/com/acme/SessionService.java",
    line: 30,
    sink: "SessionPayload p = (SessionPayload) ois.readObject();",
    codeSnippet: "ObjectInputStream ois = new ObjectInputStream(in);\nSessionPayload p = (SessionPayload) ois.readObject();",
  });
  const patch = synthesizeContextExactRemediation(withCast);
  const code = patch?.code ?? "";
  t("CWE-502 allowlist taken from the original cast type", /maxarray=32;SessionPayload;!\*/.test(code), code.slice(0, 400));
  t("CWE-502 patch preserves the declared type in the assignment", /SessionPayload obj = \(SessionPayload\) ois\.readObject\(\);/.test(code));
  t("CWE-502 patch contains no foreign demo DTO (SafeAccountDto / org.owasp.benchmark)", !/SafeAccountDto|org\.owasp\.benchmark/.test(code));
  const noCast = synthesizeContextExactRemediation({ ...withCast, sink: "Object o = ois.readObject();", codeSnippet: "Object o = ois.readObject();" } as SASTFinding);
  t("CWE-502 without a derivable type uses an explicit placeholder, not a guessed class", /REPLACE_WITH_EXPECTED_DTO_CLASS/.test(noCast?.code ?? ""));
}

// ---------------------------------------------------------------------------------------------------------
// XT-631-14 — SCA verification is ecosystem-specific
// ---------------------------------------------------------------------------------------------------------
{
  const mvn = scaProtocolForManifest("pom.xml");
  const mvnText = [mvn.resolutionNote, ...mvn.steps("commons-text 1.10.0")].join("\n");
  t("Maven manifest => Java / Maven protocol", mvn.ecosystem === "Java / Maven");
  t("Maven protocol uses mvn dependency:tree / effective POM", /mvn .*dependency:tree/.test(mvnText) && /effective-pom/.test(mvnText));
  t("Maven protocol contains NO npm / yarn / package-lock tokens", !JS_ONLY_SCA_TOKENS.test(mvnText), mvnText);
  const npm = scaProtocolForManifest("package.json");
  t("package.json => npm protocol incl. npm audit", npm.ecosystem === "JavaScript / npm" && /npm audit --omit=dev/.test(npm.steps("x@1").join("\n")));
  const py = scaProtocolForManifest("requirements.txt");
  t("requirements.txt => Python protocol (pip-audit), no npm tokens", py.ecosystem === "Python" && /pip-audit/.test(py.steps("x==1").join("\n")) && !JS_ONLY_SCA_TOKENS.test(py.steps("x==1").join("\n")));
  t("go.mod => Go protocol (govulncheck)", /govulncheck/.test(scaProtocolForManifest("go.mod").steps("m@v1").join("\n")));
  t("*.csproj => NuGet protocol", scaProtocolForManifest("src/App/App.csproj").ecosystem === ".NET / NuGet");
  t("unknown manifest => generic protocol with no JS-specific commands", !JS_ONLY_SCA_TOKENS.test(scaProtocolForManifest("weird.manifest").steps("x").join("\n")));
}

// ---------------------------------------------------------------------------------------------------------
// Source-level regression guards (static pattern checks — they prevent re-introduction, they do not prove
// runtime behaviour). Labelled as such on purpose.
// ---------------------------------------------------------------------------------------------------------
{
  const root = path.resolve(__dirname, "..");
  const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
  const reports = read("app/reports/page.tsx");
  t("[static] reports page has no `activeSession.sastFindings : FINDINGS` fallback", !/sastFindings\?\.length \? activeSession\.sastFindings : FINDINGS/.test(reports));
  t("[static] reports page has no demo-banking default target", !/activeSession\?\.repoUrl \|\| "xtrike-core\/enterprise-banking-api"/.test(reports));
  t("[static] reports page has no VERIFIED_BENCHMARK_CALIBRATION_SLICE literal fallback", !/VERIFIED_BENCHMARK_CALIBRATION_SLICE/.test(reports));
  t("[static] reports page has no `findings * 40` fabricated LOC", !/primaryRepoFindings\.length \* 40/.test(reports));
  t("[static] reports page renders the blocked panel when the gate blocks", /integrity\.blocked/.test(reports) && /ScanIntegrityBlockedPanel/.test(reports));
  const dash = read("components/dashboard/DashboardContent.tsx");
  t("[static] dashboard sources findings from the gate", /integrity\.acceptedFindings/.test(dash) && !/activeSession\.sastFindings\s*\n?\s*:\s*FINDINGS/.test(dash));
  const noctis = read("app/api/noctis/route.ts");
  t("[static] Noctis does not default current-scan findings to the fixture", !/clientFindings\.length > 0 \? clientFindings : FINDINGS/.test(noctis));
  const strike = read("app/api/v3/strike/verification-jobs/route.ts");
  t("[static] strike jobs no longer fall back to FINDINGS[0]", !/\|\|\s*FINDINGS\[0\]/.test(strike) && /FINDING_NOT_FOUND/.test(strike));
  const verify = read("app/api/v3/evidence/verify/route.ts");
  t("[static] evidence verify POST rejects empty findings instead of using the fixture", /NO_FINDINGS_SUPPLIED/.test(verify) && !/body\.findings\.length > 0 \? body\.findings : FINDINGS/.test(verify));
  const live = read("lib/live-sast-scanner.ts");
  t("[static] session upgrade path no longer stamps VERIFIED on unproven findings", /UNVERIFIED_NO_PROVENANCE/.test(live) && !/detail: `Verified against scanned source file \$\{f\.file\}:\$\{f\.line\}\.`/.test(live));
  const phpHarness = buildPhpHarnessSource(mkFinding({ id: "PHP-1", cwe: "CWE-89", language: "PHP", file: "index.php" }));
  t("PHP verification harness compiles SQLi PRE_PATCH_REPRO & SEC_REG branches", phpHarness.includes("PRE_PATCH_REPRODUCED_SQLI") && phpHarness.includes("SEC_BLOCKED_SQLI_PREPARED"));
  const csHarness = buildCSharpHarnessSource(mkFinding({ id: "CS-1", cwe: "CWE-79", language: "C#", file: "HomeController.cs" }));
  t("C# verification harness builds valid net8.0 csproj & WebUtility.HtmlEncode SEC_REG branch", csHarness.csproj.includes("<TargetFramework>net8.0</TargetFramework>") && csHarness.programCs.includes("SEC_BLOCKED_XSS_HTMLENCODE"));
  const deadJuice = BENCHMARK_32_REPOS.filter((r) => /github\.com\/(?:OWASP|bkimminich)\/juice-shop/i.test(r.url));
  t("benchmark presets contain zero dead OWASP/juice-shop or bkimminich/juice-shop 404 URLs", deadJuice.length === 0, JSON.stringify(deadJuice.map((r) => r.url)));
}

// ---------------------------------------------------------------------------------------------------------
// SI-013 — missing runtime worker record never yields runtime-confirmed risk
// ---------------------------------------------------------------------------------------------------------
{
  const staticOnly = evaluateScanIntegrity(mkSession({ executionLedger: mkLedger({ runtimeJobsExecuted: 0 }) }));
  t("SI-013 zero runtime worker jobs => runtimeConfirmedRisk remains NOT_ASSESSED and remediation NOT_VERIFIED",
    staticOnly.risk.runtimeConfirmedRisk === "NOT_ASSESSED" &&
      staticOnly.risk.remediationEffectiveness === "NOT_VERIFIED" &&
      staticOnly.execution.runtimeJobs === 0);
}

// ---------------------------------------------------------------------------------------------------------
// SI-016 — documentation/placeholder credential vs active hardcoded secret literal
// ---------------------------------------------------------------------------------------------------------
{
  const docScan = scanFilesWithEnterpriseEngines({
    files: [
      {
        path: "src/config/example.ts",
        language: "TypeScript",
        content: `// Documentation example\nconst password = process.env.DB_PASSWORD;\nconst apiKey = "YOUR_API_KEY_HERE";\n`,
      },
    ],
    repoUrl: "https://github.com/acme/service",
    branch: "main",
    commitSha: "a".repeat(40),
    primaryLanguage: "TypeScript",
    selectedEngines: [],
  });
  const activeScan = scanFilesWithEnterpriseEngines({
    files: [
      {
        path: "src/config/prod_auth.ts",
        language: "TypeScript",
        content: `export const AWS_KEY = "AKIAIOSFODNN7EXAMPLE99";\nexport const db_password = "ProdS3cr3t!P@ssw0rd_9981";\n`,
      },
    ],
    repoUrl: "https://github.com/acme/service",
    branch: "main",
    commitSha: "a".repeat(40),
    primaryLanguage: "TypeScript",
    selectedEngines: [],
  });
  t("SI-016 env lookup + placeholder credential in example emits zero CWE-798 findings",
    docScan.findings.filter((f) => f.cwe === "CWE-798").length === 0);
  t("SI-016 active hardcoded credential literal in production config emits CWE-798",
    activeScan.findings.some((f) => f.cwe === "CWE-798"));
}

// ---------------------------------------------------------------------------------------------------------
// Checklist coverage report — honest about what this suite does NOT test.
// ---------------------------------------------------------------------------------------------------------
const CHECKLIST: Array<[string, "COVERED" | "NOT_COVERED", string]> = [
  ["SI-001 Nonexistent repository", "COVERED", "gate-level on the exact ledger the live API returns; live API re-checked separately, not here"],
  ["SI-002 Empty repository", "COVERED", "zero eligible files => blocked, risk NOT_ASSESSED"],
  ["SI-003 Invalid commit SHA", "NOT_COVERED", "acquisition-layer behaviour; needs network/orchestrator test"],
  ["SI-004 Private repo without credentials", "NOT_COVERED", "needs network; GitHub returns 404 which maps to SI-001 behaviour"],
  ["SI-005 Python-only repo, no unrelated Java/TS findings", "COVERED", "provenance + fixture quarantine; no real multi-language repo was scanned here"],
  ["SI-006 Clean repository", "COVERED", "VALID with zero findings; production risk UNKNOWN"],
  ["SI-007 Two simultaneous scans", "NOT_COVERED", "only gate purity tested; no concurrent real scans or shared-store test"],
  ["SI-008 Two customer tenants", "NOT_COVERED", "application has no tenant model"],
  ["SI-009 Repo changed between scans", "NOT_COVERED", "needs commit-pinned acquisition test"],
  ["SI-010 Parser failure", "COVERED", "failed/truncated files => partial coverage, never VALID"],
  ["SI-011 Missing source file", "COVERED", "FILE_NOT_FOUND and manifest-membership quarantine"],
  ["SI-012 Modified source excerpt", "COVERED", "tampered excerpt rejected and quarantined"],
  ["SI-013 Missing runtime worker record", "COVERED", "zero runtime jobs keeps runtimeConfirmedRisk NOT_ASSESSED and remediation NOT_VERIFIED"],
  ["SI-014 Incorrect remediation context", "COVERED", "crypto purpose (F-010) + CWE-502 DTO only; other CWE families not audited"],
  ["SI-015 Failed acceptance gate blocks certification", "COVERED", "AT-TRACE-02 failure => release BLOCKED"],
  ["SI-016 Documentation credential vs active secret", "COVERED", "placeholder/env credential suppressed while active hardcoded literal emits CWE-798"],
  ["SI-017 Overlapping patches", "NOT_COVERED", "patch conflict detection not implemented in this release"],
  ["SI-018 Threat intel unavailable != zero risk", "NOT_COVERED", "not exercised"],
  ["SI-019 Cache replay from previous scan", "NOT_COVERED", "no cache-replay test"],
  ["SI-020 Fixture used as fallback", "COVERED", "fixture quarantine, no implicit fixture, labelled opt-in only"],
];
const covered = CHECKLIST.filter((c) => c[1] === "COVERED").length;
console.log("\n=== Scanner Integrity Checklist (SI-001..SI-020) ===");
for (const [id, state, note] of CHECKLIST) console.log(`${state === "COVERED" ? "[x]" : "[ ]"} ${id} — ${state}: ${note}`);
console.log(`Covered by this suite: ${covered}/20 · NOT covered: ${20 - covered}/20 (these are NOT passes)`);

console.log(`\n${total - failed}/${total} assertions passed, ${failed} failed.`);
if (failed > 0) {
  console.error(`SCANNER INTEGRITY BENCHMARK FAILED (${failed})`);
  process.exit(1);
}
console.log("SCANNER INTEGRITY ASSERTIONS PASSED (see checklist above for the cases NOT covered).");
