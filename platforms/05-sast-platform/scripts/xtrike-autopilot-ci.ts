/**
 * XTRIKE-SAST End-to-End Zero-Human-In-The-Loop Autopilot Pipeline (Offline -> Optional Deploy -> Live Verification).
 *
 * Designed for unattended CI/CD or scheduled automation with fail-closed gating:
 *   - Stage 1 (offline): Runs `scripts/xtrike-autopilot-eval.ts` (all 14 offline, unit, scale, 3rd-party & real-world OSS gates).
 *   - Stage 2 (deploy, optional `--deploy`): Deploys to Vercel production ONLY if Stage 1 passed 100%.
 *   - Stage 3 (live, default on or `--live-only`): Runs all 4 live production verification suites:
 *       1) verify-live-endpoints.ts
 *       2) verify-adversarial-fuzz.ts
 *       3) scan-worker.ts (--batch expressjs/cors + authorized DAST against target)
 *       4) verify-durable-queue.ts (Neon Postgres + Vercel Blob + Vercel Queues end-to-end)
 *
 * Usage:
 *   npm run autopilot:live
 *   npm run autopilot:full
 *   tsx --tsconfig tsconfig.json scripts/xtrike-autopilot-ci.ts [--live-only] [--deploy] [--base-url https://05-sast-platform.vercel.app] [--out report.json]
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(__dirname, "..");
const TSX_CLI = path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");

interface StageResult {
  id: string;
  stage: "offline" | "deploy" | "live";
  passed: boolean;
  durationMs: number;
  summary: string;
}

function getFlag(argv: string[], name: string): string | undefined {
  const idx = argv.indexOf(name);
  return idx >= 0 && idx + 1 < argv.length ? argv[idx + 1] : undefined;
}

function runTsx(scriptRel: string, args: string[], envExtra: Record<string, string> = {}) {
  const t0 = Date.now();
  const res = spawnSync(process.execPath, [TSX_CLI, "--tsconfig", "tsconfig.json", scriptRel, ...args], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, ...envExtra },
  });
  return {
    status: res.status ?? 1,
    stdout: res.stdout || "",
    stderr: res.stderr || "",
    durationMs: Date.now() - t0,
  };
}

function main() {
  const argv = process.argv.slice(2);
  const liveOnly = argv.includes("--live-only");
  const doDeploy = argv.includes("--deploy");
  const baseUrl = getFlag(argv, "--base-url") || process.env.XTRIKE_LIVE_URL || "https://05-sast-platform.vercel.app";
  const outPath = path.resolve(getFlag(argv, "--out") || path.join(os.tmpdir(), "xtrike-autopilot-full-report.json"));
  const offlineScorecardPath = path.join(os.tmpdir(), `xtrike-autopilot-offline-${Date.now()}.json`);

  const startAll = Date.now();
  const stages: StageResult[] = [];
  let offlineScorecard: Record<string, unknown> | null = null;

  const record = (s: StageResult) => {
    stages.push(s);
    console.log(
      `[AUTOPILOT-CI] ${(s.passed ? "PASS" : "FAIL").padEnd(4)} [${s.stage.padEnd(7)}] ${s.id.padEnd(26)} (${String(s.durationMs).padStart(6)}ms) ${s.summary}`
    );
  };

  // Stage 1: Offline 14-gate evaluation
  if (!liveOnly) {
    const r = runTsx("scripts/xtrike-autopilot-eval.ts", [offlineScorecardPath]);
    if (fs.existsSync(offlineScorecardPath)) {
      try {
        offlineScorecard = JSON.parse(fs.readFileSync(offlineScorecardPath, "utf8"));
      } catch {
        // keep null
      }
    }
    const passed = r.status === 0;
    const summaryLine =
      r.stdout
        .split(/\r?\n/)
        .find((l) => l.includes("AUTOPILOT VERDICT:")) || (passed ? "14/14 gates passed" : `exit=${r.status}`);
    record({ id: "offline-14-gates", stage: "offline", passed, durationMs: r.durationMs, summary: summaryLine.trim() });

    if (!passed) {
      writeReportAndExit(outPath, baseUrl, stages, offlineScorecard, startAll, false);
    }
  }

  // Stage 2: Optional unattended production deploy (fail-closed if offline failed)
  if (doDeploy) {
    const t0 = Date.now();
    const vercelBin = process.platform === "win32" ? "vercel.cmd" : "vercel";
    const res = spawnSync(vercelBin, ["deploy", ROOT, "--prod", "--yes"], {
      cwd: ROOT,
      encoding: "utf8",
      shell: process.platform === "win32",
      maxBuffer: 32 * 1024 * 1024,
      env: process.env,
    });
    const ok = (res.status ?? 1) === 0;
    const prodUrlMatch = (res.stdout + "\n" + res.stderr).match(/Aliased:\s*(https:\/\/\S+)/);
    record({
      id: "vercel-prod-deploy",
      stage: "deploy",
      passed: ok,
      durationMs: Date.now() - t0,
      summary: ok ? `Deployed -> ${prodUrlMatch?.[1] || baseUrl}` : `exit=${res.status}: ${(res.stderr || res.stdout).trim().slice(0, 180)}`,
    });
    if (!ok) {
      writeReportAndExit(outPath, baseUrl, stages, offlineScorecard, startAll, false);
    }
  }

  // Stage 3: Live production verification suites
  const liveSuites: Array<[string, string, string[]]> = [
    ["live-endpoints", "scripts/verify-live-endpoints.ts", []],
    ["live-adversarial-fuzz", "scripts/verify-adversarial-fuzz.ts", []],
    [
      "live-worker-batch-dast",
      "scripts/scan-worker.ts",
      ["--batch", `https://github.com/expressjs/cors,${baseUrl}`, "--dast-authorized", "--dast-max-pages", "6"],
    ],
    ["live-durable-queue", "scripts/verify-durable-queue.ts", []],
  ];

  for (const [id, script, args] of liveSuites) {
    const r = runTsx(script, args, { XTRIKE_BASE_URL: baseUrl, NEXT_PUBLIC_APP_URL: baseUrl });
    const passed = r.status === 0;
    const tail = (r.stdout || r.stderr).trim().split(/\r?\n/).filter(Boolean).slice(-1)[0] || "";
    record({
      id,
      stage: "live",
      passed,
      durationMs: r.durationMs,
      summary: passed ? tail.slice(0, 120) : `exit=${r.status}: ${(r.stderr || tail).slice(0, 180)}`,
    });
  }

  const allPassed = stages.every((s) => s.passed);
  writeReportAndExit(outPath, baseUrl, stages, offlineScorecard, startAll, allPassed);
}

function writeReportAndExit(
  outPath: string,
  baseUrl: string,
  stages: StageResult[],
  offlineScorecard: Record<string, unknown> | null,
  startAll: number,
  allPassed: boolean
): never {
  const report = {
    schema: "XTRIKE-AUTOPILOT-CI-REPORT-v1",
    generatedAt: new Date().toISOString(),
    targetBaseUrl: baseUrl,
    allPassed,
    passedStages: stages.filter((s) => s.passed).length,
    totalStages: stages.length,
    totalDurationMs: Date.now() - startAll,
    stages,
    offlineScorecard,
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");
  console.log(
    `\n=== XTRIKE-SAST ZERO-HITL PIPELINE: ${allPassed ? "ALL STAGES PASSED" : "FAILED"} (${report.passedStages}/${report.totalStages}) in ${(report.totalDurationMs / 1000).toFixed(1)}s ===`
  );
  console.log(`Report: ${outPath}`);
  process.exit(allPassed ? 0 : 1);
}

main();
