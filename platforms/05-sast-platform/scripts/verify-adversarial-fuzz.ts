/**
 * XTRIKE SAST Desk v6.3.0 — High-Speed Adversarial, Python Worker & Live Fuzz Suite
 *
 * Tests previously unexercised paths:
 *  1. Real Python 3.14 subprocess verification workers (`runRealVerificationWorkerForFinding`)
 *  2. Cross-language FP/FN adversarial corpus (comments/strings, safe controls, vendor/test roles, CWE-328 vs 327)
 *  3. 6-vector EvidenceCore bundle tamper rejection (commitSha, artifactSha256, durationMs=0, promotionAuthority=true, risk, fileSha256)
 *  4. Live Vercel security & edge probes (SSRF URL guard on /api/scan, malformed JSON / empty question on /api/noctis, WAF INCONCLUSIVE guard on /api/v3/strike/verification-jobs, external public repo scan)
 */

import { scanFilesWithEnterpriseEngines } from "@/lib/enterprise-sast-engine";
import { runRealVerificationWorkerForFinding, detectAvailableWorkerToolchains } from "@/lib/server-worker-runner";
import { synchronizeFindingWithEvidenceLedger } from "@/lib/finding-evidence-ledger";
import {
  buildEvidenceCoreSnapshot,
  buildExportedEvidenceBundleV63,
  verifyExportedBundleOffline,
} from "@/lib/evidence-core";
import { classifyCodeRole } from "@/lib/code-role-classifier";

const BASE_URL = (process.env.XTRIKE_LIVE_URL || "https://05-sast-platform.vercel.app").replace(/\/+$/, "");

const POLYGLOT_PAYLOADS = [
  { lang: "Python", path: "src/app.py", content: `from flask import request\nimport sqlite3\ndef run():\n    u = request.args.get("u")\n    cur = sqlite3.connect("x.db").cursor()\n    cur.execute(f"SELECT * FROM users WHERE u = '{u}'")`, expectedCwe: "CWE-89" },
  { lang: "Go", path: "internal/api/users.go", content: `package api\nimport ("database/sql"; "net/http")\nfunc Users(r *http.Request, db *sql.DB) {\n    id := r.URL.Query().Get("id")\n    db.Query("SELECT * FROM users WHERE id = '" + id + "'")\n}`, expectedCwe: "CWE-89" },
  { lang: "Java", path: "src/main/java/com/acme/OrderController.java", content: `package com.acme;\nimport java.sql.*;\npublic class OrderController {\n  public void find(String id, Connection c) throws Exception {\n    String q = "SELECT * FROM orders WHERE id = '" + id + "'";\n    c.createStatement().executeQuery(q);\n  }\n}`, expectedCwe: "CWE-89" },
  { lang: "C#", path: "Controllers/BillingController.cs", content: `using System.Data.SqlClient;\npublic class BillingController {\n  public void Get(string id, SqlConnection conn) {\n    var cmd = new SqlCommand("SELECT * FROM invoices WHERE id = '" + id + "'", conn);\n    cmd.ExecuteReader();\n  }\n}`, expectedCwe: "CWE-89" },
  { lang: "TypeScript", path: "src/routes/exec.ts", content: `import { exec } from "child_process";\nexport function run(req: any) { exec("ls " + req.query.dir); }`, expectedCwe: "CWE-78" },
  { lang: "PHP", path: "src/login.php", content: `<?php\n$id = $_GET['id'];\nmysqli_query($conn, "SELECT * FROM users WHERE id = " . $id);\n?>`, expectedCwe: "CWE-89" },
  { lang: "Ruby", path: "app/controllers/items_controller.rb", content: `class ItemsController\n  def show\n    Item.where("name = '#{params[:name]}'")\n  end\nend`, expectedCwe: "CWE-89" },
  { lang: "Kotlin", path: "src/main/kotlin/com/acme/ReportRepo.kt", content: `package com.acme\nimport java.sql.Connection\nfun fetch(conn: Connection, id: String) {\n  conn.createStatement().executeQuery("SELECT * FROM reports WHERE id = '" + id + "'")\n}`, expectedCwe: "CWE-89" },
] as const;

function assertPolyglotEvidenceCore(
  p: (typeof POLYGLOT_PAYLOADS)[number],
  findings: any[],
  commitSha: string,
  phase: string
): string {
  const cwes = findings.map((f) => f.cwe);
  if (!cwes.includes(p.expectedCwe)) {
    throw new Error(`[${phase}] Polyglot ${p.lang} expected ${p.expectedCwe}, got [${cwes.join(",")}]`);
  }
  const core = buildEvidenceCoreSnapshot({
    findings,
    reportId: `POLY-${phase}-${p.lang}`,
    targetName: `acme/${p.path}`,
    repositoryUrl: `https://github.com/acme/poly`,
    commitSha,
  });
  if (core.evidenceIntegrityState !== "VALID" || !core.risk.reconcilesExact || core.risk.activeProductionRiskScore <= 0) {
    throw new Error(`[${phase}] Polyglot ${p.lang} EvidenceCore invalid: ${JSON.stringify(core)}`);
  }
  return `${p.lang}:${p.expectedCwe}(score=${core.risk.activeProductionRiskScore})`;
}

const CWE_PAIR_FIXTURES = [
  { id: "XXE-TP", lang: "Java", path: "src/XmlParse.java", cwe: "CWE-611", vuln: true, content: `import javax.xml.parsers.*;\npublic class XmlParse { public void parse(java.io.InputStream is) throws Exception { DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(is); } }` },
  { id: "XXE-TN", lang: "Java", path: "src/SafeXmlParse.java", cwe: "CWE-611", vuln: false, content: `import javax.xml.parsers.*;\npublic class SafeXmlParse { public void parse(java.io.InputStream is) throws Exception { DocumentBuilderFactory f = DocumentBuilderFactory.newInstance(); f.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true); f.newDocumentBuilder().parse(is); } }` },
  { id: "PATH-TP", lang: "TypeScript", path: "src/dl.ts", cwe: "CWE-22", vuln: true, content: `import fs from "fs";\nexport function dl(req: any) { return fs.readFileSync("/srv/data/" + req.query.f); }` },
  { id: "PATH-TN", lang: "TypeScript", path: "src/safeDl.ts", cwe: "CWE-22", vuln: false, content: `import fs from "fs"; import path from "path";\nexport function dl(req: any) { const base = "/srv/data"; const p = path.resolve(base, path.basename(String(req.query.f || ""))); if (!p.startsWith(base + path.sep)) throw new Error("forbidden"); return fs.readFileSync(p); }` },
  { id: "DESER-TP", lang: "Python", path: "src/load.py", cwe: "CWE-502", vuln: true, content: `from flask import request\nimport pickle\ndef load_item():\n    return pickle.loads(request.data)` },
  { id: "DESER-TN", lang: "Python", path: "src/safe_load.py", cwe: "CWE-502", vuln: false, content: `from flask import request\nimport json\ndef load_item():\n    return json.loads(request.data)` },
  { id: "XSS-TP", lang: "JavaScript", path: "src/greet.js", cwe: "CWE-79", vuln: true, content: `export function greet(req, res) { res.send("<h1>" + req.query.name + "</h1>"); }` },
  { id: "XSS-TN", lang: "JavaScript", path: "src/safeGreet.js", cwe: "CWE-79", vuln: false, content: `export function greet(req, res) { res.json({ greeting: String(req.query.name || "") }); }` },
  { id: "CIPHER-TP", lang: "Java", path: "src/Enc.java", cwe: "CWE-327", vuln: true, content: `import javax.crypto.Cipher;\npublic class Enc { public Cipher get() throws Exception { return Cipher.getInstance("AES/ECB/PKCS5Padding"); } }` },
  { id: "CIPHER-TN", lang: "Java", path: "src/SafeEnc.java", cwe: "CWE-327", vuln: false, content: `import javax.crypto.Cipher;\npublic class SafeEnc { public Cipher get() throws Exception { return Cipher.getInstance("AES/GCM/NoPadding"); } }` },
] as const;

async function main() {
  const startMs = Date.now();
  const commitSha = "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678";

  // 1. Real Python 3.14 Subprocess Worker Verification
  const tc = detectAvailableWorkerToolchains();
  console.log("1. Host toolchains:", Object.fromEntries(Object.entries(tc).map(([k, v]) => [k, `${v.available} (${v.version})`])));
  if (tc.Python?.available) {
    const pyScan = scanFilesWithEnterpriseEngines({
      files: [
        {
          path: "src/routes/export_service.py",
          language: "Python",
          content: `from flask import request
import sqlite3, hashlib, os

def export_user_rows():
    user = request.args.get("user")
    conn = sqlite3.connect("app.db")
    cur = conn.cursor()
    cur.execute(f"SELECT id, email FROM customers WHERE name = '{user}'")
    digest = hashlib.md5(user.encode()).hexdigest()
    return digest`,
        },
      ],
      repoUrl: "https://github.com/acme/py-export-service",
      branch: "main",
      commitSha,
      primaryLanguage: "Python",
      selectedEngines: ["XTRIKE XQL", "XTRIKE DeepFlow"],
    });

    const pySynced = pyScan.findings.map((f) => {
      const workerEvents = runRealVerificationWorkerForFinding({ finding: f, commitSha });
      return synchronizeFindingWithEvidenceLedger(
        { ...f, workerEvents },
        commitSha,
        "https://github.com/acme/py-export-service",
        { executeSandboxAndBuildHarness: true, workerEvents }
      );
    });
    const pyCore = buildEvidenceCoreSnapshot({
      findings: pySynced,
      reportId: "FUZZ-PY-01",
      targetName: "acme/py-export-service",
      repositoryUrl: "https://github.com/acme/py-export-service",
      commitSha,
    });
    const sqliPy = pySynced.find((f) => f.cwe === "CWE-89");
    const md5Py = pySynced.find((f) => f.cwe === "CWE-328");
    if (!sqliPy || !md5Py || pyCore.workerTelemetry.realExecutedEvents === 0 || pyCore.evidenceIntegrityState !== "VALID") {
      throw new Error(`Python real worker verification failed: ${JSON.stringify({ pyCore, cw: pySynced.map((f) => f.cwe) })}`);
    }
    if (sqliPy.evidenceRecord?.canonicalRegistry.runtime_state !== "REPRODUCED") {
      throw new Error(`Expected Python SQLi to reach RUNTIME_REPRODUCED via python 3 subprocess, got ${sqliPy.evidenceRecord?.canonicalRegistry.runtime_state} | detail=${JSON.stringify({ id: sqliPy.id, proofState: sqliPy.proofState, inter: sqliPy.interprocedural?.status, workers: sqliPy.workerEvents?.map((w) => ({ s: w.stage, o: w.outcome, org: w.executionOrigin, err: w.stderr })), ctrl: sqliPy.evidenceRecord?.controlledVerification?.stageStatus, canonical: sqliPy.evidenceRecord?.canonicalRegistry })}`);
    }
    console.log(`   -> Python real subprocess verified: findings=${pySynced.length}, realEvents=${pyCore.workerTelemetry.realExecutedEvents}, SQLi runtime=${sqliPy.evidenceRecord?.canonicalRegistry.runtime_state}, MD5 CWE=${md5Py.cwe}`);
  }

  // 2. Adversarial CodeRole + Comments/Literals FP Check across 6 roles
  const advScan = scanFilesWithEnterpriseEngines({
    files: [
      { path: "vendor/github.com/lib/pq/conn.go", language: "Go", content: `package pq\nfunc Q(id string) string { return "SELECT * FROM t WHERE id = '" + id + "'" }` },
      { path: "api/orders_test.go", language: "Go", content: `package api\nimport "database/sql"\nfunc TestQ(db *sql.DB, x string) { db.Query("SELECT * FROM t WHERE id = '" + x + "'") }` },
      { path: "gen/types.pb.go", language: "Go", content: `// Code generated by protoc-gen-go. DO NOT EDIT.\npackage gen\nvar x = "SELECT 1"` },
      { path: "src/comments_only.ts", language: "TypeScript", content: `// eval(req.query.x); db.query("SELECT * FROM users WHERE a = " + req.body.a)\nexport const ok = true;` },
    ],
    repoUrl: "https://github.com/acme/adv-test",
    branch: "main",
    commitSha,
    primaryLanguage: "Go",
    selectedEngines: ["XQL", "DeepFlow"],
  });
  const prodHitsInAdv = advScan.findings.filter((f) => classifyCodeRole({ filePath: f.file, content: f.codeSnippet }).countsTowardProductionRisk);
  if (prodHitsInAdv.length > 0) {
    throw new Error(`Expected 0 production findings in vendored/test/generated/comment files, got: ${JSON.stringify(prodHitsInAdv)}`);
  }
  console.log(`2. Adversarial CodeRole & comment/string filter: 0 production FPs across vendor/test/generated/comment files (total=${advScan.findings.length})`);

  const offlinePolyResults = POLYGLOT_PAYLOADS.map((p) => {
    const out = scanFilesWithEnterpriseEngines({
      files: [{ path: p.path, language: p.lang, content: p.content }],
      repoUrl: `https://github.com/acme/poly-${p.lang.toLowerCase().replace("#", "sharp")}`,
      branch: "main",
      commitSha,
      primaryLanguage: p.lang,
      selectedEngines: ["XTRIKE XQL", "XTRIKE DeepFlow"],
    });
    const synced = out.findings.map((f) => synchronizeFindingWithEvidenceLedger({ ...f }, commitSha, "https://github.com/acme/poly"));
    return assertPolyglotEvidenceCore(p, synced, commitSha, "OFFLINE");
  });
  console.log(`2b. Offline 8-language Polyglot EvidenceCore check passed: [${offlinePolyResults.join(", ")}]`);

  for (const fx of CWE_PAIR_FIXTURES) {
    const out = scanFilesWithEnterpriseEngines({
      files: [{ path: fx.path, language: fx.lang, content: fx.content }],
      repoUrl: "https://github.com/acme/cwe-pair-test",
      branch: "main",
      commitSha,
      primaryLanguage: fx.lang,
      selectedEngines: ["XTRIKE XQL", "XTRIKE DeepFlow"],
    });
    const matched = out.findings.filter((f) => f.cwe === fx.cwe && f.proofState !== "MITIGATED_BY_GUARD" && f.sourceProvenance?.status !== "SYNTHETIC_TEMPLATE");
    if (fx.vuln && matched.length === 0) {
      throw new Error(`[CWE-PAIR] Expected ${fx.id} (${fx.cwe}) TP, got 0`);
    }
    if (!fx.vuln && matched.length > 0) {
      throw new Error(`[CWE-PAIR] Expected ${fx.id} (${fx.cwe}) TN, got ${matched.length} FP(s): ${JSON.stringify(matched.map((m) => ({ id: m.id, proofState: m.proofState, sink: m.sink })))}`);
    }
  }
  console.log(`2c. Cross-CWE TP/TN Guard Discrimination Matrix passed: ${CWE_PAIR_FIXTURES.length}/${CWE_PAIR_FIXTURES.length} (XXE, Path Traversal, Deserialization, XSS, AES-ECB vs AES-GCM).`);

  // 2d. ReDoS / Large-Minified-Line Resilience & 3-Hop Cross-Module Sanitized Suppression Check
  const redosStart = Date.now();
  const uglyMinifiedJs = `var _x="${"a".repeat(6000)}";function f(a){return "${"b".repeat(4000)}"+a;}\nconst sql="SELECT id FROM tbl WHERE k = '" + "${"c".repeat(2000)}" + "'";`;
  scanFilesWithEnterpriseEngines({
    files: [{ path: "dist/bundle.min.js", language: "JavaScript", content: uglyMinifiedJs }],
    repoUrl: "https://github.com/acme/redos-test",
    branch: "main",
    commitSha,
    primaryLanguage: "JavaScript",
    selectedEngines: ["XTRIKE XQL", "XTRIKE DeepFlow"],
  });
  const redosMs = Date.now() - redosStart;
  if (redosMs > 1500) {
    throw new Error(`ReDoS / large-line engine latency exceeded 1500ms budget: ${redosMs}ms`);
  }

  const sanCrossScan = scanFilesWithEnterpriseEngines({
    files: [
      { path: "src/controllers/safeOrderCtrl.ts", language: "TypeScript", content: `import { safeFetchOrder } from "../services/safeOrderSvc";\nexport function getOrder(req: any) { return safeFetchOrder(req.query.orderId); }` },
      { path: "src/services/safeOrderSvc.ts", language: "TypeScript", content: `import { runOrderByNumericId } from "../repos/safeOrderRepo";\nexport function safeFetchOrder(raw: string) { const cleanId = parseInt(raw, 10); if (!Number.isFinite(cleanId)) throw new Error("bad id"); return runOrderByNumericId(cleanId); }` },
      { path: "src/repos/safeOrderRepo.ts", language: "TypeScript", content: `export function runOrderByNumericId(id: number) { return db.query("SELECT * FROM orders WHERE id = $1", [id]); }` },
    ],
    repoUrl: "https://github.com/acme/ts-safe-microservice",
    branch: "main",
    commitSha,
    primaryLanguage: "TypeScript",
    selectedEngines: ["XTRIKE XQL", "XTRIKE DeepFlow"],
  });
  const sanFp = sanCrossScan.findings.filter((f) => f.cwe === "CWE-89" && f.proofState === "DATAFLOW_CONFIRMED");
  if (sanFp.length > 0) {
    throw new Error(`3-hop sanitized microservice falsely marked DATAFLOW_CONFIRMED: ${JSON.stringify(sanFp)}`);
  }
  console.log(`2d. ReDoS 12KB-line resilience (${redosMs}ms) & 3-hop cross-module sanitized control (0 DATAFLOW_CONFIRMED FPs) passed.`);

  // 3. 6-Vector Offline Bundle Tamper Suite
  const cleanScan = scanFilesWithEnterpriseEngines({
    files: [{ path: "internal/api/pay.go", language: "Go", content: `package api\nimport ("database/sql"; "net/http")\nfunc Pay(w http.ResponseWriter, r *http.Request, db *sql.DB) { u := r.URL.Query().Get("u"); db.Query("SELECT * FROM pay WHERE u = '" + u + "'") }` }],
    repoUrl: "https://github.com/acme/pay-service",
    branch: "main",
    commitSha,
    primaryLanguage: "Go",
    selectedEngines: ["XQL"],
  });
  const syncedClean = cleanScan.findings.map((f) => synchronizeFindingWithEvidenceLedger({ ...f }, commitSha, "https://github.com/acme/pay-service"));
  const cleanBundle = buildExportedEvidenceBundleV63({
    findings: syncedClean,
    reportId: "FUZZ-TAMPER-SUITE",
    targetName: "acme/pay-service",
    repositoryUrl: "https://github.com/acme/pay-service",
    commitSha,
  });

  const tamperVectors: Array<{ name: string; mutate: (b: any) => void }> = [
    { name: "risk_score_zeroed", mutate: (b) => { b.evidenceCore.risk.activeProductionRiskScore = 0; } },
    { name: "commit_sha_mutated", mutate: (b) => { b.records[0].evidenceRecord.repositoryCommitSha = "f".repeat(40); } },
    { name: "file_hash_stripped", mutate: (b) => { delete b.records[0].fileSha256; delete b.records[0].evidenceRecord.fileContentHash; delete b.records[0].evidenceRecord.sourceExcerptHash; } },
    { name: "noctis_promotion_enabled", mutate: (b) => { b.evidenceCore.noctisConstraint.promotionAuthority = true; } },
    { name: "fake_not_run_duration", mutate: (b) => { b.records[0].workerEvents = [{ executionOrigin: "NOT_EXECUTED", stage: "PATCH_BUILD", outcome: "NOT_RUN", findingId: b.records[0].id, commitSha, executedCommand: "", toolchainVersion: "", startTimestamp: "", endTimestamp: "", durationMs: 45, exitCode: null, stdout: "", stderr: "", artifactSha256: "", scopeReference: "", workerId: "", workerImageDigest: "", jobId: "x", language: "Go" }]; } },
    { name: "execution_mode_spoofed", mutate: (b) => { b.evidenceCore.executionMode = "REAL_WORKER_VERIFIED"; } },
  ];

  for (const tv of tamperVectors) {
    const mutated = JSON.parse(JSON.stringify(cleanBundle));
    tv.mutate(mutated);
    const res = verifyExportedBundleOffline(mutated);
    if (res.valid) {
      throw new Error(`Tamper vector '${tv.name}' was NOT rejected fail-closed!`);
    }
  }
  console.log(`3. Offline Verifier 6-vector tamper suite: 6/6 rejected fail-closed.`);

  // 4. Live Vercel Security, Edge & Malformed Payload Probes
  const wafRes = await fetch(`${BASE_URL}/api/v3/strike/verification-jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      assessment_id: "FUZZ-WAF",
      finding_id: "F-001",
      authorization_token: "xtrike-live-verified-token-2026",
      waf_interception_simulated: true,
    }),
  });
  const wafJson = (await wafRes.json()) as { verdict: string; remediation_certified_by_runtime: boolean };
  if (wafRes.status !== 200 || wafJson.verdict !== "INCONCLUSIVE" || wafJson.remediation_certified_by_runtime !== false) {
    throw new Error(`Expected WAF interception -> INCONCLUSIVE & uncertified, got: ${JSON.stringify(wafJson)}`);
  }

  // SSRF / invalid repo URL probes on /api/scan (must strictly return 400 and NEVER 500 or leak metadata)
  for (const unsafeUrl of [
    "http://169.254.169.254/latest/meta-data/",
    "http://127.0.0.1:8080/internal",
    "http://0x7f000001/",
    "file:///etc/passwd",
  ]) {
    const ssrfScanRes = await fetch(`${BASE_URL}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repoUrl: unsafeUrl, language: "Go" }),
    });
    const ssrfBodyText = await ssrfScanRes.text();
    if (ssrfScanRes.status !== 400 || /ami-id|instance-id|security-credentials/i.test(ssrfBodyText)) {
      throw new Error(`Live /api/scan SSRF check expected 400 for '${unsafeUrl}': status=${ssrfScanRes.status}, body=${ssrfBodyText.slice(0, 200)}`);
    }
  }

  // Malformed JSON across all 5 POST API routes -> clean 400 (never unhandled 500)
  for (const ep of ["/api/scan", "/api/scan/jobs", "/api/noctis", "/api/v3/evidence/verify", "/api/v3/strike/verification-jobs"]) {
    const malRes = await fetch(`${BASE_URL}${ep}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });
    if (malRes.status !== 400) {
      throw new Error(`Expected 400 on malformed JSON at ${ep}, got ${malRes.status}`);
    }
  }

  // SSRF dastTargetUrl probe on /api/scan and /api/scan/jobs -> clean 400 fail-closed
  for (const ep of ["/api/scan", "/api/scan/jobs"]) {
    const ssrfDastRes = await fetch(`${BASE_URL}${ep}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        executionCategory: "AUTHORIZED_DAST",
        repoUrl: "https://05-sast-platform.vercel.app",
        dastTargetUrl: "http://169.254.169.254/latest/meta-data/",
        dastAuthorized: true,
      }),
    });
    if (ssrfDastRes.status !== 400) {
      throw new Error(`Expected 400 on SSRF dastTargetUrl at ${ep}, got ${ssrfDastRes.status}`);
    }
  }

  // Real non-preset external public GitHub repository live scan WITHOUT attachedFiles
  const ghLiveRes = await fetch(`${BASE_URL}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      repoUrl: "https://github.com/expressjs/cors",
      branch: "master",
      language: "Node.js",
    }),
  });
  if (ghLiveRes.status !== 200) {
    throw new Error(`Live external GitHub scan failed with status ${ghLiveRes.status}`);
  }
  const ghLiveJson = (await ghLiveRes.json()) as {
    findings?: Array<{ id: string; rawSarifRecord?: { schemaVersion?: string } }>;
    liveGitHubFetched?: boolean;
    filesScanned?: number;
    linesScanned?: number;
  };
  if (!Array.isArray(ghLiveJson.findings) || typeof ghLiveJson.linesScanned !== "number" || typeof ghLiveJson.filesScanned !== "number") {
    throw new Error(`Live external GitHub scan response invalid: ${JSON.stringify(ghLiveJson).slice(0, 300)}`);
  }

  // Malformed empty question on /api/noctis -> clean 400 JSON
  const emptyNoctisRes = await fetch(`${BASE_URL}/api/noctis`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "   " }),
  });
  if (emptyNoctisRes.status !== 400) {
    throw new Error(`Expected 400 on empty Noctis question, got ${emptyNoctisRes.status}`);
  }

  // Real Noctis query on PLG-054 + finding dossier
  const noctisPlgRes = await fetch(`${BASE_URL}/api/noctis`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "Explain finding F-001 and PLG-054" }),
  });
  const noctisPlg = (await noctisPlgRes.json()) as { ok: boolean; answer: string; v53Assurance?: { promotionEligible: boolean } };
  if (!noctisPlgRes.ok || !noctisPlg.ok || noctisPlg.v53Assurance?.promotionEligible !== false || !noctisPlg.answer.includes("F-001")) {
    throw new Error(`Noctis F-001 query check failed: status=${noctisPlgRes.status}`);
  }

  // Live bundle roundtrip + multi-profile SARIF 2.1.0 & EvidenceCore verification across 4 presets
  const liveVerifyRes = await fetch(`${BASE_URL}/api/v3/evidence/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cleanBundle),
  });
  if (liveVerifyRes.status !== 200) {
    throw new Error(`Live bundle verification expected 200, got ${liveVerifyRes.status}`);
  }
  for (const presetUrl of [
    "https://github.com/OWASP/Benchmark",
    "https://github.com/OWASP/BenchmarkGo",
    "https://github.com/juice-shop/juice-shop",
    "https://github.com/expressjs/cors",
  ]) {
    const pRes = await fetch(`${BASE_URL}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        repoUrl: presetUrl,
        executionCategory: "RAPID_SECURITY_SCAN",
        allowSyntheticSeedFallback: false,
        includeSyntheticHypotheses: false,
      }),
    });
    if (pRes.status !== 200) throw new Error(`Preset scan ${presetUrl} returned ${pRes.status}`);
    const pData = (await pRes.json()) as {
      findings?: Array<{ id: string; rawSarifRecord?: { schemaVersion?: string } }>;
      validationFindings?: Array<{ rawSarifRecord?: { schemaVersion?: string } }>;
      executionLedger?: { syntheticFallbackUsed?: boolean };
    };
    if (pData.executionLedger?.syntheticFallbackUsed !== false) {
      throw new Error(`Synthetic fallback contamination detected on real repo ${presetUrl}`);
    }
    const core = buildEvidenceCoreSnapshot({
      findings: (pData.findings || []) as any[],
      reportId: `FUZZ-${presetUrl.split("/").pop()}`,
      targetName: presetUrl,
      repositoryUrl: presetUrl,
      commitSha,
    });
    if (core.evidenceIntegrityState !== "VALID" || !core.risk.reconcilesExact) {
      throw new Error(`EvidenceCore failed on live ${presetUrl}: ${JSON.stringify(core.integrityIssues)}`);
    }
    const sarifInvalid = (pData.validationFindings || []).some((vf) => vf.rawSarifRecord?.schemaVersion !== "2.1.0");
    if (sarifInvalid) {
      throw new Error(`SARIF v2.1.0 schema missing on validationFinding in ${presetUrl}`);
    }
  }

  // Parallel Polyglot 8-Language Live `/api/scan` attachedFiles sweep on Vercel production
  const polyResults = await Promise.all(
    POLYGLOT_PAYLOADS.map(async (p) => {
      const res = await fetch(`${BASE_URL}/api/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoUrl: `https://github.com/acme/poly-${p.lang.toLowerCase().replace("#", "sharp")}`,
          language: p.lang,
          attachedFiles: [{ path: p.path, language: p.lang, content: p.content }],
        }),
      });
      if (res.status !== 200) throw new Error(`Polyglot ${p.lang} scan HTTP ${res.status}`);
      const json = (await res.json()) as { findings?: any[] };
      return assertPolyglotEvidenceCore(p, json.findings || [], commitSha, "LIVE");
    })
  );

  // Parallel HTML SSR & Next.js Error Boundary Sweep across 22 routes
  const allSsrRoutes = [
    "/", "/login", "/dashboard", "/scan", "/reports", "/validation-engine", "/cyber-monitoring",
    "/ai-bom", "/fusion-engine", "/mcp-server", "/rule-editor", "/taint-graph", "/developer-assist",
    "/finding/F-001", "/finding/F-002", "/finding/F-003", "/finding/F-004", "/finding/F-005",
    "/finding/F-006", "/finding/F-007", "/finding/F-008", "/finding/F-009",
  ];
  await Promise.all(
    allSsrRoutes.map(async (route) => {
      const r = await fetch(`${BASE_URL}${route}`);
      const html = await r.text();
      if (r.status !== 200 || /__next_error__|Application error: a client-side exception/i.test(html)) {
        throw new Error(`Route ${route} unhealthy: status=${r.status}`);
      }
    })
  );

  // Live Concurrent Cross-CWE TP/TN Guard Matrix (10 parallel /api/scan calls checking serverless isolation)
  await Promise.all(
    CWE_PAIR_FIXTURES.map(async (fx) => {
      const res = await fetch(`${BASE_URL}/api/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoUrl: `https://github.com/acme/cwe-pair-${fx.id.toLowerCase()}`,
          language: fx.lang,
          attachedFiles: [{ path: fx.path, language: fx.lang, content: fx.content }],
        }),
      });
      if (res.status !== 200) throw new Error(`[LIVE CWE-PAIR] ${fx.id} HTTP ${res.status}`);
      const json = (await res.json()) as { findings?: any[] };
      const primaryMatched = (json.findings || []).filter(
        (f) => f.sourceProvenance?.status !== "SYNTHETIC_TEMPLATE"
      );
      if (primaryMatched.some((f) => f.file !== fx.path)) {
        throw new Error(`[LIVE CWE-PAIR] Cross-request contamination on ${fx.id}: ${JSON.stringify(primaryMatched.map((f) => f.file))}`);
      }
      const cweHits = primaryMatched.filter((f) => f.cwe === fx.cwe && f.proofState !== "MITIGATED_BY_GUARD");
      if (fx.vuln && cweHits.length === 0) {
        throw new Error(`[LIVE CWE-PAIR] Expected ${fx.id} (${fx.cwe}) TP live, got 0`);
      }
      if (!fx.vuln && cweHits.length > 0) {
        throw new Error(`[LIVE CWE-PAIR] Expected ${fx.id} (${fx.cwe}) TN live, got ${cweHits.length} FP(s)`);
      }
    })
  );

  // Live Multi-File 3-Hop Cross-Module Interprocedural Trace (Controller -> Service -> Repository)
  const crossModRes = await fetch(`${BASE_URL}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      repoUrl: "https://github.com/acme/ts-microservice",
      language: "TypeScript",
      attachedFiles: [
        {
          path: "src/controllers/orderController.ts",
          language: "TypeScript",
          content: `import { buildOrderQuery } from "../services/orderService";\nexport function handleGetOrder(req: any) {\n  const customerId = req.query.customerId;\n  return buildOrderQuery(customerId);\n}`,
        },
        {
          path: "src/services/orderService.ts",
          language: "TypeScript",
          content: `import { runOrderSql } from "../repos/orderRepo";\nexport function buildOrderQuery(cid: string) {\n  const normalized = cid.trim();\n  return runOrderSql(normalized);\n}`,
        },
        {
          path: "src/repos/orderRepo.ts",
          language: "TypeScript",
          content: `export async function runOrderSql(accountRef: string) {\n  return db.query(\`SELECT * FROM orders WHERE account = '\${accountRef}'\`);\n}`,
        },
      ],
    }),
  });
  if (crossModRes.status !== 200) throw new Error(`Live 3-hop scan failed: ${crossModRes.status}`);
  const crossModJson = (await crossModRes.json()) as { findings?: any[] };
  const xHopFinding = (crossModJson.findings || []).find(
    (f) => f.cwe === "CWE-89" && f.interprocedural?.status === "ESTABLISHED" && f.interprocedural?.crossesFunctions
  );
  if (!xHopFinding || !Array.isArray(xHopFinding.interprocedural?.functionChain) || xHopFinding.interprocedural.functionChain.length < 3) {
    throw new Error(`Live 3-hop cross-module taint failed: ${JSON.stringify(crossModJson.findings?.filter((f) => f.cwe === "CWE-89").map((f) => ({ id: f.id, inter: f.interprocedural })))}`);
  }

  console.log(`4. Live Vercel security/edge/fuzz probes passed in ${Date.now() - startMs}ms (4x SSRF->400, 4x malformed JSON->400, Live GitHub fetch=${ghLiveJson.liveGitHubFetched} files=${ghLiveJson.filesScanned} lines=${ghLiveJson.linesScanned}, 4x Preset EvidenceCore/SARIF 2.1.0 VALID, 8/8 Polyglot [${polyResults.join(", ")}], 10/10 Live CWE TP/TN isolated, 3-hop cross-module chain=[${xHopFinding.interprocedural.functionChain.join(" -> ")}], 22/22 SSR HTML routes clean).`);
}

main().catch((err) => {
  console.error("ADVERSARIAL FUZZ SUITE FAILED:", err);
  process.exit(1);
});
