#!/usr/bin/env npx tsx
/**
 * XTRIKE Standalone Unbounded Assessment Worker (CLI / Batch / Queue Consumer)
 *
 * Supports:
 *  - Unbounded `COMPREHENSIVE_SAST` / `DEEP_SECURITY_ASSESSMENT` on local repos or GitHub tarballs
 *  - Scope-gated `AUTHORIZED_DAST` dynamic web crawl & security control evaluation (`--dast-url`)
 *  - Multi-target `--batch` lists (URLs / GitHub repos / local paths) with consolidated ledgers
 *  - Persistent queue jobs (`--job <jobId>`)
 */

import * as fs from "fs";
import * as path from "path";
import { runScanAssessmentPipeline, type ScanAssessmentResult } from "../lib/scan-orchestrator";
import { executeScanJob } from "../lib/scan-job-store";

function parseArgs(argv: string[]): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        out[key] = true;
      } else {
        out[key] = next;
        i++;
      }
    }
  }
  return out;
}

function summarizeLedger(result: ScanAssessmentResult) {
  return {
    sessionId: result.sessionId,
    target: result.repoUrl,
    executionCategory: result.executionLedger.executionCategory,
    completionStatus: result.executionLedger.completionStatus,
    completionGatePassed: result.executionLedger.completionGatePassed,
    completionGateFailures: result.executionLedger.completionGateFailures,
    filesDiscovered: result.executionLedger.totalFilesDiscovered,
    filesEligible: result.executionLedger.totalEligibleFiles,
    filesAcquired: result.executionLedger.filesAcquired,
    filesAnalyzed: result.executionLedger.filesAnalyzed,
    filesTruncated: result.executionLedger.filesTruncated,
    filesSkipped: result.executionLedger.filesSkippedDueToCapOrBudget,
    linesAnalyzed: result.executionLedger.linesOfCodeAnalyzed,
    endpointsDiscovered: result.executionLedger.endpointsDiscovered,
    httpRequestsExecuted: result.executionLedger.httpRequestsExecuted,
    dastStatus: result.executionLedger.dastStatus,
    astMetrics: result.executionLedger.astMetrics,
    totalFindings: result.findings.length,
    osvVulns: result.osvVulnerabilitiesFound,
    durationSeconds: result.durationSeconds,
    stageDurationsMs: result.executionLedger.stageDurationsMs,
    workerResources: result.executionLedger.workerResources,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (typeof args.job === "string") {
    const completed = await executeScanJob(args.job);
    console.log(
      `[WORKER] Job ${completed.jobId}: status=${completed.status}, gate=${completed.executionLedger?.completionGatePassed}, files=${completed.executionLedger?.filesAcquired}/${completed.executionLedger?.totalEligibleFiles}, findings=${completed.resultSummary?.totalFindings}`
    );
    if (typeof args.out === "string") {
      fs.writeFileSync(args.out, JSON.stringify(completed, null, 2), "utf8");
    }
    process.exit(completed.executionLedger?.completionGatePassed ? 0 : 2);
  }

  // Multi-target batch mode: `--batch https://github.com/expressjs/cors,https://github.com/...`
  if (typeof args.batch === "string") {
    const targets = args.batch
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const batchResults: Array<{ target: string; summary: ReturnType<typeof summarizeLedger>; result: ScanAssessmentResult }> = [];
    for (const target of targets) {
      const isGh = /github\.com/i.test(target);
      const isHttp = /^https?:\/\//i.test(target) && !isGh;
      const res = await runScanAssessmentPipeline({
        ...(isHttp
          ? {
              dastTargetUrl: target,
              dastAuthorized: Boolean(args["dast-authorized"]),
              dastMaxPages: args["dast-max-pages"] ? Number(args["dast-max-pages"]) : 10,
              dastActiveProbing: args["dast-active"] === false ? false : true,
              dastAuthCookie: typeof args["dast-cookie"] === "string" ? args["dast-cookie"] : undefined,
              dastBearerToken: typeof args["dast-bearer"] === "string" ? args["dast-bearer"] : undefined,
              executionCategory: "AUTHORIZED_DAST",
              repoUrl: target,
            }
          : isGh
            ? {
                repoUrl: target,
                executionCategory: args.deep ? "DEEP_SECURITY_ASSESSMENT" : "COMPREHENSIVE_SAST",
                runRuntimeValidation: Boolean(args.deep),
              }
            : {
                localRootDir: path.resolve(target),
                executionCategory: args.deep ? "DEEP_SECURITY_ASSESSMENT" : "COMPREHENSIVE_SAST",
                runRuntimeValidation: Boolean(args.deep),
              }),
        branch: typeof args.branch === "string" ? args.branch : "main",
        language: typeof args.language === "string" ? args.language : "TypeScript",
        allowSyntheticSeedFallback: false,
        includeSyntheticHypotheses: false,
        bypassCache: Boolean(args.cold),
        maxWallClockMs: 600000,
        includeFullManifest: false,
      });
      batchResults.push({ target, summary: summarizeLedger(res), result: res });
    }
    console.log("=== XTRIKE BATCH ASSESSMENT LEDGER SUMMARY ===");
    console.log(JSON.stringify(batchResults.map((b) => b.summary), null, 2));
    if (typeof args.out === "string") {
      const outPath = path.resolve(args.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, JSON.stringify(batchResults, null, 2), "utf8");
      console.log(`[WORKER] Batch ledgers written to ${outPath}`);
    }
    process.exit(batchResults.every((b) => b.summary.completionGatePassed) ? 0 : 2);
  }

  const localRootDir = typeof args.local === "string" ? path.resolve(args.local) : undefined;
  const repoUrl = typeof args.repo === "string" ? args.repo : undefined;
  const dastTargetUrl = typeof args["dast-url"] === "string" ? args["dast-url"] : undefined;
  if (!localRootDir && !repoUrl && !dastTargetUrl) {
    console.error("Usage: npx tsx scripts/scan-worker.ts --local <dir> | --repo <githubUrl> | --dast-url <url> [--dast-authorized] | --batch <targets> | --job <jobId> [--deep] [--out <file.json>]");
    process.exit(1);
  }

  const executionCategory =
    !localRootDir && !repoUrl && dastTargetUrl
      ? "AUTHORIZED_DAST"
      : args.deep
        ? "DEEP_SECURITY_ASSESSMENT"
        : "COMPREHENSIVE_SAST";

  const result = await runScanAssessmentPipeline({
    localRootDir,
    repoUrl: repoUrl || dastTargetUrl,
    dastTargetUrl,
    dastAuthorized: Boolean(args["dast-authorized"]),
    dastMaxPages: args["dast-max-pages"] ? Number(args["dast-max-pages"]) : 12,
    dastActiveProbing: args["dast-active"] === false ? false : true,
    dastAuthCookie: typeof args["dast-cookie"] === "string" ? args["dast-cookie"] : undefined,
    dastBearerToken: typeof args["dast-bearer"] === "string" ? args["dast-bearer"] : undefined,
    branch: typeof args.branch === "string" ? args.branch : "main",
    language: typeof args.language === "string" ? args.language : "TypeScript",
    executionCategory,
    allowSyntheticSeedFallback: false,
    includeSyntheticHypotheses: false,
    runRuntimeValidation: Boolean(args.deep),
    bypassCache: Boolean(args.cold),
    maxWallClockMs: 600000,
    includeFullManifest: true,
  });

  console.log("=== XTRIKE STANDALONE WORKER EXECUTION LEDGER ===");
  console.log(JSON.stringify(summarizeLedger(result), null, 2));

  if (typeof args.out === "string") {
    const outPath = path.resolve(args.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(result, null, 2), "utf8");
    console.log(`[WORKER] Full assessment + acquisitionManifest ledger written to ${outPath}`);
  }

  process.exit(result.completionGatePassed ? 0 : 2);
}

main().catch((err) => {
  console.error("[WORKER-FATAL]", err);
  process.exit(1);
});
