#!/usr/bin/env node
/**
 * XTRIKE SAST Desk v6.3.0 — Standalone Offline Evidence Bundle Verifier (P0-08)
 *
 * Verifies any exported XTRIKE v6.3.0 JSON bundle completely offline with zero network calls:
 * - SHA-256 bundle manifest integrity seal
 * - Independent Ed25519 signature + v1..v4 event-chain verification
 * - Whole-file 64-hex SHA-256 provenance verification
 * - Real worker execution telemetry vs STATIC_ONLY authenticity check
 * - Deterministic EvidenceCore risk recomputation (0.00 rounding discrepancy check)
 * - Noctis AI promotionAuthority === false enforcement
 *
 * Usage:
 *   npx tsx scripts/verify-evidence-bundle.ts <path-to-bundle.json>
 *   npx tsx scripts/verify-evidence-bundle.ts --self-test
 */

import fs from "node:fs";
import path from "node:path";
import { scanFilesWithEnterpriseEngines } from "@/lib/enterprise-sast-engine";
import {
  buildExportedEvidenceBundleV63,
  verifyExportedBundleOffline,
} from "@/lib/evidence-core";
import { sha256HexSync } from "@/lib/sha256";

function runSelfTest(): number {
  const sampleJava = [
    "package org.owasp.benchmark.testcode;",
    "import javax.servlet.http.*;",
    "import java.sql.*;",
    "public class BenchmarkTest00001 extends HttpServlet {",
    "  public void doGet(HttpServletRequest request, HttpServletResponse response) throws Exception {",
    '    String param = request.getParameter("BenchmarkTest00001");',
    '    String sql = "SELECT * FROM USERS WHERE USERNAME = \'" + param + "\'";',
    "    Connection conn = DriverManager.getConnection(\"jdbc:hsqldb:mem:test\");",
    "    Statement st = conn.createStatement();",
    "    st.execute(sql);",
    "  }",
    "}",
  ].join("\n");

  const scanRes = scanFilesWithEnterpriseEngines({
    files: [{ path: "src/main/java/org/owasp/benchmark/testcode/BenchmarkTest00001.java", language: "Java", content: sampleJava }],
    repoUrl: "https://github.com/OWASP/Benchmark",
    branch: "master",
    commitSha: "9f4c2a1b8e7d0312a4f5c6d7a1b2c3d4e5f60718",
    primaryLanguage: "Java",
    selectedEngines: ["XTRIKE XQL", "XTRIKE DeepFlow"],
  });
  const findings = scanRes.findings;
  const fileHash = sha256HexSync(sampleJava);
  const annotated = findings.map((f) => ({
    ...f,
    fileSha256: f.fileSha256 || fileHash,
  }));

  const bundle = buildExportedEvidenceBundleV63({
    findings: annotated,
    reportId: "XTRIKE-SELF-TEST-BUNDLE-v630",
    targetName: "OWASP/Benchmark",
    repositoryUrl: "https://github.com/OWASP/Benchmark",
    commitSha: "9f4c2a1b8e7d0312a4f5c6d7a1b2c3d4e5f60718",
  });

  const cleanResult = verifyExportedBundleOffline(bundle);
  console.log("1. Clean bundle verification:", JSON.stringify(cleanResult, null, 2));
  if (!cleanResult.valid) {
    console.error("FAIL: Expected clean bundle to verify cleanly.");
    return 1;
  }

  // Tamper test 1: mutate risk score without updating seal -> must FAIL closed
  const tamperedScoreBundle = JSON.parse(JSON.stringify(bundle));
  tamperedScoreBundle.evidenceCore.risk.primaryTargetRiskScore = 1;
  const tamperResult1 = verifyExportedBundleOffline(tamperedScoreBundle);
  console.log("2. Tampered score check (expect valid=false):", tamperResult1.valid, tamperResult1.failures);
  if (tamperResult1.valid) {
    console.error("FAIL: Expected tampered risk bundle to fail closed.");
    return 1;
  }

  // Tamper test 2: fabricated worker execution event with durationMs=0 -> must FAIL closed
  const tamperedWorkerBundle = JSON.parse(JSON.stringify(bundle));
  tamperedWorkerBundle.records[0].workerEvents = [
    {
      executionOrigin: "EXECUTED_IN_ISOLATED_WORKER",
      stage: "PATCH_BUILD",
      outcome: "PASSED",
      findingId: tamperedWorkerBundle.records[0].id,
      commitSha: bundle.commitSha,
      executedCommand: "javac Fake.java",
      toolchainVersion: "javac 25",
      startTimestamp: "2026-12-01T00:00:00Z",
      endTimestamp: "2026-12-01T00:00:00Z",
      durationMs: 0,
      exitCode: 0,
      stdout: "",
      stderr: "",
      artifactSha256: "0".repeat(64),
      scopeReference: "BenchmarkTest00001.java",
    },
  ];
  const tamperResult2 = verifyExportedBundleOffline(tamperedWorkerBundle);
  console.log("3. Fabricated telemetry check (expect valid=false):", tamperResult2.valid, tamperResult2.failures);
  if (tamperResult2.valid) {
    console.error("FAIL: Expected zero-duration fake worker telemetry to fail closed.");
    return 1;
  }

  console.log("ALL OFFLINE BUNDLE VERIFIER SELF-TESTS PASSED.");
  return 0;
}

function main(): number {
  const arg = process.argv[2];
  if (!arg || arg === "--self-test") {
    return runSelfTest();
  }

  const targetPath = path.resolve(process.cwd(), arg);
  if (!fs.existsSync(targetPath)) {
    console.error(`Error: Bundle file not found: ${targetPath}`);
    return 2;
  }

  const rawText = fs.readFileSync(targetPath, "utf8");
  const parsed = JSON.parse(rawText);
  const result = verifyExportedBundleOffline(parsed);
  console.log(JSON.stringify(result, null, 2));
  return result.valid ? 0 : 1;
}

if (require.main === module) {
  process.exit(main());
}
