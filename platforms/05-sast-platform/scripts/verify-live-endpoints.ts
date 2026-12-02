/**
 * XTRIKE SAST Desk v6.3.0 — Live Production Endpoint Verification Suite
 *
 * Exercises every HTML route and API endpoint against the deployed target
 * (defaults to https://05-sast-platform.vercel.app) with real multi-language payloads:
 *   - All UI pages (/ , /scan, /dashboard, /reports, /validation-engine, /finding/F-001, etc.)
 *   - GET & POST /api/v3/strike/verification-jobs (auth policy gate + honest toolchain/STATIC_ONLY)
 *   - POST /api/scan (Go BenchmarkGo, Java OWASP Benchmark, Node/TS Juice Shop, Production Go)
 *   - GET & POST /api/v3/evidence/verify (XTRIKE-EXPORT-BUNDLE-v6.3.0 clean + 422 tamper rejection)
 *   - POST /api/noctis (advisory-only promotionEligible === false verification)
 *   - GET /api/xtrike-package
 *
 * Usage:
 *   npx tsx scripts/verify-live-endpoints.ts [baseUrl]
 */

import { buildExportedEvidenceBundleV63 } from "@/lib/evidence-core";
import { synchronizeFindingWithEvidenceLedger } from "@/lib/finding-evidence-ledger";
import type { SASTFinding } from "@/types/sast";

const BASE_URL = (process.argv[2] || process.env.XTRIKE_LIVE_URL || "https://05-sast-platform.vercel.app").replace(/\/+$/, "");

async function assertPageOk(route: string) {
  const res = await fetch(`${BASE_URL}${route}`, { redirect: "follow" });
  const text = await res.text();
  if (!res.ok || /Application error: a client-side exception|__next_error__/i.test(text) && !res.ok) {
    throw new Error(`Page ${route} failed: status=${res.status}`);
  }
  if (!text.includes("<html") && !text.includes("<!DOCTYPE html")) {
    throw new Error(`Page ${route} did not return HTML document`);
  }
  return { route, status: res.status, bytes: text.length };
}

async function runLiveSuite() {
  console.log(`\n=== XTRIKE SAST v6.3.0 Live Endpoint Verification against ${BASE_URL} ===`);

  // 1. Verify all HTML routes return HTTP 200 cleanly
  const routes = [
    "/",
    "/scan",
    "/dashboard",
    "/reports",
    "/validation-engine",
    "/cyber-monitoring",
    "/ai-bom",
    "/fusion-engine",
    "/mcp-server",
    "/rule-editor",
    "/taint-graph",
    "/developer-assist",
    "/finding/F-001",
  ];
  const pageResults = await Promise.all(routes.map(assertPageOk));
  console.log(`1. UI Routes (${pageResults.length}/${routes.length} HTTP 200):`, pageResults.map((r) => `${r.route}:${r.status}`).join(", "));

  // 2. Verify /api/xtrike-package
  const pkgRes = await fetch(`${BASE_URL}/api/xtrike-package`);
  if (!pkgRes.ok) throw new Error(`/api/xtrike-package failed: ${pkgRes.status}`);
  const pkgBody = await pkgRes.text();
  if (!pkgBody.includes("XTRIKE SAST")) throw new Error("/api/xtrike-package unexpected body");
  console.log(`2. GET /api/xtrike-package: HTTP ${pkgRes.status} (${pkgBody.length} bytes)`);

  // 3. Verify GET /api/v3/strike/verification-jobs (honest installedToolchains on Vercel Lambda)
  const strikeGetRes = await fetch(`${BASE_URL}/api/v3/strike/verification-jobs`);
  if (!strikeGetRes.ok) throw new Error(`GET /api/v3/strike/verification-jobs failed: ${strikeGetRes.status}`);
  const strikeGet = (await strikeGetRes.json()) as {
    specVersion: string;
    workerMode: string;
    installedToolchains: Record<string, { available: boolean; command: string }>;
  };
  if (
    strikeGet.specVersion !== "XTRIKE-SAST-DESK-v6.3.0" ||
    strikeGet.installedToolchains?.Go?.available !== false
  ) {
    throw new Error(`Unexpected GET /api/v3/strike/verification-jobs response: ${JSON.stringify(strikeGet)}`);
  }
  console.log(`3. GET /api/v3/strike/verification-jobs: HTTP ${strikeGetRes.status} spec=${strikeGet.specVersion} Node=${strikeGet.installedToolchains?.Node?.available} Go=${strikeGet.installedToolchains?.Go?.available}`);

  // 4. Verify POST /api/v3/strike/verification-jobs policy gate (missing auth token -> BLOCKED_BY_POLICY)
  const strikeBlockedRes = await fetch(`${BASE_URL}/api/v3/strike/verification-jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ assessment_id: "LIVE-LIVE-CHK", finding_id: "F-001", authorization_token: "" }),
  });
  const strikeBlocked = (await strikeBlockedRes.json()) as { authorization_status: string; verdict: string };
  if (strikeBlocked.authorization_status !== "BLOCKED_BY_POLICY") {
    throw new Error(`Expected BLOCKED_BY_POLICY for missing token, got: ${JSON.stringify(strikeBlocked)}`);
  }
  console.log(`4. POST /api/v3/strike/verification-jobs (unauthorized gate): ${strikeBlocked.authorization_status}`);

  // 5. Verify POST /api/v3/strike/verification-jobs on Go finding returns honest NOT_RUN without fabricating logs
  const strikeGoRes = await fetch(`${BASE_URL}/api/v3/strike/verification-jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      assessment_id: "LIVE-GO-CHK",
      finding_id: "GO-SQLI-1",
      authorization_token: "xtrike-live-verified-token-2026",
      target_environment: "ISOLATED_SANDBOX",
      payload_policy: "SAFE_CANARY",
      finding: {
        id: "GO-SQLI-1",
        cwe: "CWE-89",
        language: "Go",
        file: "testcode/benchmark_test_00401.go",
        line: 6,
        title: "Go SQLi",
        severity: "Critical",
        cvss: 9.8,
        source: "r.URL.Query().Get(\"acct\")",
        sink: "db.Query(query)",
        proofState: "DATAFLOW_CONFIRMED",
        application: "BenchmarkGo",
        validationSteps: [],
        remediation: [],
      },
    }),
  });
  const strikeGo = (await strikeGoRes.json()) as { verdict: string; remediation_certified_by_runtime: boolean; worker_events: { durationMs: number; exitCode: number | null }[] };
  if (
    strikeGo.verdict !== "NOT_RUN" ||
    strikeGo.remediation_certified_by_runtime !== false ||
    strikeGo.worker_events.some((e) => e.durationMs !== 0 || e.exitCode !== null)
  ) {
    throw new Error(`Expected Go verification job on Lambda without Go to fail honest NOT_RUN (durationMs=0): ${JSON.stringify(strikeGo)}`);
  }
  console.log(`5. POST /api/v3/strike/verification-jobs (Go on Lambda): verdict=${strikeGo.verdict}, certified=${strikeGo.remediation_certified_by_runtime}`);

  // 5b. Verify POST /api/v3/strike/verification-jobs on Node.js executes real `node` worker on Lambda when Node is available
  if (strikeGet.installedToolchains?.Node?.available) {
    const strikeNodeRes = await fetch(`${BASE_URL}/api/v3/strike/verification-jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        assessment_id: "LIVE-NODE-CHK",
        finding_id: "NODE-SQLI-1",
        authorization_token: "xtrike-live-verified-token-2026",
        target_environment: "ISOLATED_SANDBOX",
        payload_policy: "SAFE_CANARY",
        finding: {
          id: "NODE-SQLI-1",
          cwe: "CWE-89",
          language: "Node.js",
          file: "routes/search.ts",
          line: 12,
          title: "Node.js Sequelize SQLi",
          severity: "Critical",
          cvss: 9.8,
          source: "req.query.q",
          sink: "models.sequelize.query",
          proofState: "DATAFLOW_CONFIRMED",
          application: "juice-shop",
          validationSteps: [],
          remediation: [
            {
              platform: "Node.js",
              explanation: "Parameterize query with replacements",
              code: "// ✅ FIXED\nawait models.sequelize.query('SELECT * FROM Products WHERE name LIKE :q', { replacements: { q } });",
            },
          ],
        },
      }),
    });
    const strikeNode = (await strikeNodeRes.json()) as {
      verdict: string;
      remediation_certified_by_runtime: boolean;
      worker_events: { executionOrigin: string; outcome: string; durationMs: number; artifactSha256: string }[];
    };
    const realEvents = (strikeNode.worker_events || []).filter((e) => e.executionOrigin === "REAL_WORKER_SUBPROCESS");
    if (strikeNode.verdict !== "REPRODUCED" || realEvents.length < 4 || realEvents.some((e) => e.durationMs <= 0 || !/^[0-9a-f]{64}$/i.test(e.artifactSha256))) {
      throw new Error(`Expected real Node.js subprocess worker verification on Lambda, got: ${JSON.stringify(strikeNode)}`);
    }
    console.log(`5b. POST /api/v3/strike/verification-jobs (Node.js real Lambda worker): verdict=${strikeNode.verdict}, realEvents=${realEvents.length}`);
  }

  // 6. Verify POST /api/scan on OWASP/BenchmarkGo, OWASP/Benchmark (Java), Juice Shop (TS), and BenchmarkDotNet (C#)
  const goScanRes = await fetch(`${BASE_URL}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      repoUrl: "https://github.com/OWASP/BenchmarkGo",
      branch: "main",
      language: "Go",
      engines: ["XTRIKE XQL", "XTRIKE DeepFlow", "XTRIKE AST-Query"],
      attachedFiles: [
        {
          path: "testcode/benchmark_test_00401.go",
          language: "Go",
          content: `package testcode
import ("crypto/md5"; "database/sql"; "fmt"; "net/http"; "os/exec")
func BenchmarkTest00401(w http.ResponseWriter, r *http.Request, db *sql.DB) {
  acct := r.URL.Query().Get("acct")
  host := r.URL.Query().Get("host")
  q := fmt.Sprintf("SELECT balance FROM wallets WHERE owner = '%s'", acct)
  db.Query(q)
  exec.Command("sh", "-c", "ping -c 1 " + host).Run()
  h := md5.New()
  h.Write([]byte(acct))
}`,
        },
      ],
    }),
  });
  if (!goScanRes.ok) throw new Error(`POST /api/scan BenchmarkGo failed: ${goScanRes.status}`);
  const goScan = (await goScanRes.json()) as {
    findings: SASTFinding[];
    commitSha: string;
    logs: string[];
  };
  const goJson = JSON.stringify(goScan);
  if (/\.csproj|mcr\.microsoft\.com\/dotnet|XtrikeHarness\.BenchmarkDotNet|T1190\.001|T1059\.003/i.test(goJson)) {
    throw new Error("Cross-repo/taxonomy contamination found in live Go scan response!");
  }
  if (!goScan.findings?.some((f) => f.cwe === "CWE-89") || !goScan.findings?.some((f) => f.cwe === "CWE-328")) {
    throw new Error(`Expected CWE-89 & CWE-328 in live Go scan, got: ${goScan.findings?.map((f) => f.cwe).join(",")}`);
  }
  console.log(`6a. POST /api/scan (OWASP/BenchmarkGo): HTTP ${goScanRes.status}, findings=${goScan.findings.length}, CWEs=[${goScan.findings.map((f) => f.cwe).join(",")}]`);

  // 6b-readme. Verify README-only repos (such as deprecated github.com/OWASP/Benchmark) FAIL CLOSED with 0 synthetic findings
  {
    const readmeOnlyRes = await fetch(`${BASE_URL}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        repoUrl: "https://github.com/OWASP/Benchmark",
        branch: "master",
        language: "Java",
        executionCategory: "RAPID_SECURITY_SCAN",
        allowSyntheticSeedFallback: false,
        includeSyntheticHypotheses: false,
      }),
    });
    const readmePayload = (await readmeOnlyRes.json()) as {
      findings?: unknown[];
      completionGatePassed?: boolean;
      completionStatus?: string;
      executionLedger?: { syntheticFallbackUsed?: boolean };
    };
    if (
      readmeOnlyRes.status !== 200 ||
      readmePayload.completionGatePassed !== false ||
      (readmePayload.findings?.length ?? 0) !== 0 ||
      readmePayload.executionLedger?.syntheticFallbackUsed !== false
    ) {
      throw new Error(`Expected README-only repo to fail closed, got: ${JSON.stringify(readmePayload)}`);
    }
    console.log(`6b-readme. README-only repo OWASP/Benchmark cleanly failed closed: status=${readmePayload.completionStatus}, findings=0, fallback=false`);
  }

  for (const preset of [
    { label: "OWASP-Benchmark/BenchmarkJava (Java)", repoUrl: "https://github.com/OWASP-Benchmark/BenchmarkJava", branch: "master", language: "Java" },
    { label: "juice-shop (TypeScript)", repoUrl: "https://github.com/juice-shop/juice-shop", branch: "master", language: "TypeScript" },
  ]) {
    const r = await fetch(`${BASE_URL}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        repoUrl: preset.repoUrl,
        branch: preset.branch,
        language: preset.language,
        engines: ["XTRIKE XQL", "XTRIKE DeepFlow"],
        executionCategory: "RAPID_SECURITY_SCAN",
        allowSyntheticSeedFallback: false,
        includeSyntheticHypotheses: false,
      }),
    });
    if (!r.ok) throw new Error(`POST /api/scan ${preset.label} failed: ${r.status}`);
    const payload = (await r.json()) as {
      findings: SASTFinding[];
      commitSha: string;
      executionLedger?: {
        executionCategory: string;
        completionStatus: string;
        syntheticFallbackUsed: boolean;
        filesAcquired: number;
        totalEligibleFiles: number;
      };
    };
    if (!payload.executionLedger || payload.executionLedger.syntheticFallbackUsed !== false) {
      throw new Error(`Expected honest ledger without syntheticFallbackUsed for ${preset.label}: ${JSON.stringify(payload.executionLedger)}`);
    }
    if (!Array.isArray(payload.findings) || payload.findings.length === 0) {
      throw new Error(`Expected real acquired findings for ${preset.label}, got 0`);
    }
    const synced = payload.findings.map((f) =>
      synchronizeFindingWithEvidenceLedger({ ...f }, payload.commitSha, preset.repoUrl)
    );
    const bundle = buildExportedEvidenceBundleV63({
      findings: synced,
      reportId: `LIVE-${preset.language.toUpperCase()}`,
      targetName: preset.label,
      repositoryUrl: preset.repoUrl,
      commitSha: payload.commitSha,
    });
    if (bundle.evidenceCore.evidenceIntegrityState !== "VALID" || bundle.evidenceCore.executionMode !== "STATIC_ONLY" || !bundle.evidenceCore.risk.reconcilesExact) {
      throw new Error(`Live EvidenceCore invariant failed for ${preset.label}: ${JSON.stringify(bundle.evidenceCore)}`);
    }
    console.log(`6b. POST /api/scan (${preset.label}): HTTP ${r.status}, findings=${payload.findings.length}, acquired=${payload.executionLedger.filesAcquired}/${payload.executionLedger.totalEligibleFiles}, gate=${payload.executionLedger.completionStatus}, integrity=${bundle.evidenceCore.evidenceIntegrityState}`);
  }

  // 6c. Fail-closed verification: non-existent repo alias without allowSyntheticSeedFallback MUST NOT fabricate findings
  const failClosedRes = await fetch(`${BASE_URL}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      repoUrl: "https://github.com/OWASP/BenchmarkDotNet",
      branch: "main",
      language: "C#",
      executionCategory: "COMPREHENSIVE_SAST",
    }),
  });
  const failClosedPayload = (await failClosedRes.json()) as {
    findings: SASTFinding[];
    executionLedger?: { completionStatus: string; completionGatePassed: boolean; syntheticFallbackUsed: boolean };
  };
  if (
    failClosedRes.status !== 200 ||
    failClosedPayload.findings.length !== 0 ||
    failClosedPayload.executionLedger?.completionGatePassed !== false ||
    failClosedPayload.executionLedger?.syntheticFallbackUsed !== false
  ) {
    throw new Error(`Expected fail-closed 0-finding ledger on unavailable repo without synthetic flag, got: ${JSON.stringify(failClosedPayload.executionLedger)} / findings=${failClosedPayload.findings?.length}`);
  }
  console.log(`6c. POST /api/scan fail-closed check (non-existent repo): status=${failClosedPayload.executionLedger.completionStatus}, findings=0, syntheticFallback=false`);

  // 6d. Persistent job store GET /api/scan/jobs availability check
  const jobsRes = await fetch(`${BASE_URL}/api/scan/jobs`);
  if (!jobsRes.ok) throw new Error(`GET /api/scan/jobs failed: ${jobsRes.status}`);
  console.log(`6d. GET /api/scan/jobs (Persistent Job Store API): HTTP ${jobsRes.status}`);

  // 6e. AUTHORIZED_DAST fail-closed (unauth -> NOT_AUTHORIZED) & live authorized crawl
  const unauthDastRes = await fetch(`${BASE_URL}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      dastTargetUrl: BASE_URL,
      dastAuthorized: false,
      executionCategory: "AUTHORIZED_DAST",
    }),
  });
  const unauthDast = (await unauthDastRes.json()) as {
    executionLedger?: { dastStatus: string; dastExecuted: boolean; completionGatePassed: boolean; httpRequestsExecuted: number };
  };
  if (
    unauthDastRes.status !== 200 ||
    unauthDast.executionLedger?.dastStatus !== "NOT_AUTHORIZED" ||
    unauthDast.executionLedger?.dastExecuted !== false ||
    unauthDast.executionLedger?.httpRequestsExecuted !== 0
  ) {
    throw new Error(`Expected unauthorized DAST to fail closed with 0 HTTP requests: ${JSON.stringify(unauthDast.executionLedger)}`);
  }

  const authDastRes = await fetch(`${BASE_URL}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      dastTargetUrl: BASE_URL,
      dastAuthorized: true,
      dastMaxPages: 4,
      executionCategory: "AUTHORIZED_DAST",
    }),
  });
  const authDast = (await authDastRes.json()) as {
    executionLedger?: { dastStatus: string; dastExecuted: boolean; completionGatePassed: boolean; httpRequestsExecuted: number; endpointsDiscovered: number };
  };
  if (
    authDastRes.status !== 200 ||
    authDast.executionLedger?.dastStatus !== "EXECUTED" ||
    authDast.executionLedger?.dastExecuted !== true ||
    authDast.executionLedger?.completionGatePassed !== true ||
    (authDast.executionLedger?.endpointsDiscovered || 0) < 2
  ) {
    throw new Error(`Expected authorized DAST crawl to discover endpoints & pass gate: ${JSON.stringify(authDast.executionLedger)}`);
  }
  console.log(`6e. POST /api/scan (AUTHORIZED_DAST): unauth=NOT_AUTHORIZED (0 req), auth=EXECUTED (endpoints=${authDast.executionLedger.endpointsDiscovered}, reqs=${authDast.executionLedger.httpRequestsExecuted})`);

  // 7. Verify POST /api/scan on Production Go microservice + Exported Bundle verification against POST /api/v3/evidence/verify
  const prodScanRes = await fetch(`${BASE_URL}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      repoUrl: "https://github.com/acme/orders-service",
      branch: "main",
      language: "Go",
      engines: ["XTRIKE XQL", "XTRIKE DeepFlow"],
      attachedFiles: [
        {
          path: "internal/api/orders.go",
          language: "Go",
          content: `package api
import ("database/sql"; "fmt"; "net/http")
func HandleOrderLookup(w http.ResponseWriter, r *http.Request, db *sql.DB) {
  acct := r.URL.Query().Get("acct")
  db.Query(fmt.Sprintf("SELECT * FROM orders WHERE acct = '%s'", acct))
}`,
        },
      ],
    }),
  });
  if (!prodScanRes.ok) throw new Error(`POST /api/scan production Go failed: ${prodScanRes.status}`);
  const prodScan = (await prodScanRes.json()) as { findings: SASTFinding[]; commitSha: string };
  const prodSynced = prodScan.findings.map((f) =>
    synchronizeFindingWithEvidenceLedger({ ...f }, prodScan.commitSha, "https://github.com/acme/orders-service")
  );
  const liveBundle = buildExportedEvidenceBundleV63({
    findings: prodSynced,
    reportId: "XTRIKE-LIVE-ENDPOINT-CHK",
    targetName: "acme/orders-service",
    repositoryUrl: "https://github.com/acme/orders-service",
    commitSha: prodScan.commitSha,
  });
  if (liveBundle.evidenceCore.risk.activeProductionRiskScore <= 0) {
    throw new Error(`Expected non-zero activeProductionRiskScore for production Go file, got ${liveBundle.evidenceCore.risk.activeProductionRiskScore}`);
  }

  // Send valid bundle to POST /api/v3/evidence/verify -> expect HTTP 200 valid=true
  const verifyPassRes = await fetch(`${BASE_URL}/api/v3/evidence/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(liveBundle),
  });
  const verifyPass = (await verifyPassRes.json()) as { valid: boolean; evidenceIntegrityState: string };
  if (verifyPassRes.status !== 200 || !verifyPass.valid || verifyPass.evidenceIntegrityState !== "VALID") {
    throw new Error(`Live bundle verify failed on clean bundle: status=${verifyPassRes.status} body=${JSON.stringify(verifyPass)}`);
  }

  // Tamper 1 risk field and re-submit -> expect HTTP 422 valid=false (fail closed)
  const tampered = JSON.parse(JSON.stringify(liveBundle));
  tampered.evidenceCore.risk.activeProductionRiskScore = 0;
  const verifyFailRes = await fetch(`${BASE_URL}/api/v3/evidence/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(tampered),
  });
  const verifyFail = (await verifyFailRes.json()) as { valid: boolean; failures: string[] };
  if (verifyFailRes.status !== 422 || verifyFail.valid !== false) {
    throw new Error(`Expected 422 fail-closed on tampered bundle, got status=${verifyFailRes.status} body=${JSON.stringify(verifyFail)}`);
  }
  console.log(`7. POST /api/v3/evidence/verify: clean=200 (VALID), tamper=422 (REJECTED: ${verifyFail.failures[0]?.slice(0, 50)}...)`);

  // 8. Verify GET /api/v3/evidence/verify & POST /api/noctis
  const evGetRes = await fetch(`${BASE_URL}/api/v3/evidence/verify`);
  if (!evGetRes.ok) throw new Error(`GET /api/v3/evidence/verify failed: ${evGetRes.status}`);

  const noctisRes = await fetch(`${BASE_URL}/api/noctis`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "Summarize current evidence integrity and active SAST modules." }),
  });
  const noctisData = (await noctisRes.json()) as {
    ok: boolean;
    v53Assurance: { promotionEligible: boolean; evidenceIntegrityValid: boolean };
  };
  if (!noctisRes.ok || !noctisData.ok || noctisData.v53Assurance?.promotionEligible !== false) {
    throw new Error(`POST /api/noctis failed or claimed promotion authority: ${JSON.stringify(noctisData)}`);
  }
  console.log(`8. POST /api/noctis: HTTP ${noctisRes.status}, ok=${noctisData.ok}, promotionEligible=${noctisData.v53Assurance.promotionEligible}`);

  console.log(`\nALL LIVE PRODUCTION ENDPOINT CHECKS PASSED AT ${new Date().toISOString()}!`);
}

runLiveSuite().catch((err) => {
  console.error("LIVE ENDPOINT VERIFICATION FAILED:", err);
  process.exit(1);
});
