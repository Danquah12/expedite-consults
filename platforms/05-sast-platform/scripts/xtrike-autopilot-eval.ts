/**
 * XTRIKE-SAST Zero-Human-In-The-Loop Master Autopilot Evaluation & Release Gate.
 *
 * Runs every offline compiler check, unit suite, integrity gate, synthetic benchmark,
 * independent scale benchmark, third-party benchmark (BenchmarkJava, BenchmarkPython, WAVSEP JSP),
 * and real-world OSS repository evaluation (4 clean production repos + 5 intentionally vulnerable apps),
 * enforces strict precision/recall/FPR/zero-FP thresholds, and emits a machine-verifiable JSON scorecard.
 *
 * Usage:
 *   npm run autopilot:eval
 *   tsx --tsconfig tsconfig.json scripts/xtrike-autopilot-eval.ts [scorecard.json]
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(__dirname, "..");
const TSX_CLI = path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");
const TSC_CLI = path.join(ROOT, "node_modules", "typescript", "bin", "tsc");

interface GateResult {
  id: string;
  label: string;
  passed: boolean;
  durationMs: number;
  summary: string;
  metrics?: Record<string, unknown>;
}

function runNodeCli(cliPath: string, args: string[]): { status: number; stdout: string; stderr: string; durationMs: number } {
  const t0 = Date.now();
  const res = spawnSync(process.execPath, [cliPath, ...args], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    env: process.env,
  });
  return {
    status: res.status ?? 1,
    stdout: res.stdout || "",
    stderr: res.stderr || "",
    durationMs: Date.now() - t0,
  };
}

function runTsx(scriptRel: string, extraArgs: string[] = []) {
  return runNodeCli(TSX_CLI, ["--tsconfig", "tsconfig.json", scriptRel, ...extraArgs]);
}

function main() {
  const outArg = process.argv[2] || path.join(os.tmpdir(), "xtrike-autopilot-scorecard.json");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "xtrike-autopilot-"));
  const gates: GateResult[] = [];
  const startAll = Date.now();

  const record = (g: GateResult) => {
    gates.push(g);
    const badge = g.passed ? "PASS" : "FAIL";
    console.log(`[AUTOPILOT] ${badge.padEnd(4)} ${g.id.padEnd(28)} (${String(g.durationMs).padStart(6)}ms)  ${g.summary}`);
  };

  // 1. TypeScript strict typecheck
  {
    const r = runNodeCli(TSC_CLI, ["--noEmit", "--incremental", "false"]);
    record({
      id: "typecheck",
      label: "TypeScript strict check (tsc --noEmit)",
      passed: r.status === 0,
      durationMs: r.durationMs,
      summary: r.status === 0 ? "0 type errors" : (r.stdout + r.stderr).trim().slice(0, 240),
    });
  }

  // 2. Core deterministic unit & integrity suites
  const unitSuites: Array<[string, string, string[]]> = [
    ["unit-interprocedural", "scripts/test-interprocedural.ts", []],
    ["unit-context-checks", "scripts/test-context-checks.ts", []],
    ["unit-authorized-dast", "scripts/test-authorized-dast.ts", []],
    ["unit-scanner-integrity", "scripts/test-scanner-integrity.ts", []],
    ["unit-csharp-report", "scripts/test-csharp-report.ts", []],
    ["unit-evidence-bundle", "scripts/verify-evidence-bundle.ts", ["--self-test"]],
  ];
  for (const [id, script, args] of unitSuites) {
    const r = runTsx(script, args);
    const tail = (r.stdout || r.stderr).trim().split(/\r?\n/).slice(-1)[0] || "";
    record({
      id,
      label: script,
      passed: r.status === 0,
      durationMs: r.durationMs,
      summary: r.status === 0 ? tail.slice(0, 120) : `exit=${r.status}: ${(r.stderr || tail).slice(0, 180)}`,
    });
  }

  // 3. Internal synthetic multi-language benchmark
  {
    const r = runTsx("scripts/run-benchmark.ts");
    const devM = r.stdout.match(/development\s+confirmed\s+TP=(\d+)\s+FP=(\d+)\s+TN=(\d+)\s+FN=(\d+)\s+precision=(\d+)%\s+recall=(\d+)%/);
    const hoM = r.stdout.match(/held_out\s+confirmed\s+TP=(\d+)\s+FP=(\d+)\s+TN=(\d+)\s+FN=(\d+)\s+precision=(\d+)%\s+recall=(\d+)%/);
    const ok =
      r.status === 0 &&
      !!devM &&
      !!hoM &&
      Number(devM[2]) === 0 &&
      Number(devM[4]) === 0 &&
      Number(hoM[2]) === 0 &&
      Number(hoM[6]) >= 85;
    record({
      id: "bench-internal-multilang",
      label: "Internal multi-language benchmark (dev + held_out)",
      passed: ok,
      durationMs: r.durationMs,
      summary:
        devM && hoM
          ? `dev=${devM[5]}%/${devM[6]}% (FP=${devM[2]},FN=${devM[4]}), held_out=${hoM[5]}%/${hoM[6]}% (FP=${hoM[2]},FN=${hoM[4]})`
          : `exit=${r.status}`,
      metrics:
        devM && hoM
          ? {
              development: { tp: +devM[1], fp: +devM[2], tn: +devM[3], fn: +devM[4], precisionPct: +devM[5], recallPct: +devM[6] },
              held_out: { tp: +hoM[1], fp: +hoM[2], tn: +hoM[3], fn: +hoM[4], precisionPct: +hoM[5], recallPct: +hoM[6] },
            }
          : undefined,
    });
  }

  // 4. Independent Go benchmark (28 cases)
  {
    const r = runTsx("scripts/run-benchmark-go.ts");
    const ok = r.status === 0 && /fp:\s*0\b/.test(r.stdout) && /fn:\s*0\b/.test(r.stdout) && /youdenJPercent:\s*'100%'/.test(r.stdout);
    record({
      id: "bench-go-28",
      label: "BenchmarkGo (28 cases)",
      passed: ok,
      durationMs: r.durationMs,
      summary: ok ? "28/28 — Precision 100%, Recall 100%, FPR 0%, Youden J 100%" : `exit=${r.status}`,
    });
  }

  // 5. Independent 3,050-case corpus + 100..5,000-file scale stress suite
  {
    const r = runTsx("scripts/run-independent-benchmark-and-scale.ts");
    const ok = r.status === 0 && !/FAIL|INCOMPLETE/i.test(r.stdout);
    record({
      id: "bench-independent-scale",
      label: "Independent 3,050-case corpus + 5,000-file scale test",
      passed: ok,
      durationMs: r.durationMs,
      summary: ok ? "3,050-case corpus + 100..5,000-file scale PASSED" : `exit=${r.status}`,
    });
  }

  // 6. Third-party OWASP BenchmarkJava (2,740 cases — ZERO regression gate: 100% / 100% / 0% FPR)
  {
    const r = runTsx("scripts/run-third-party-benchmark.ts");
    const tp = Number(r.stdout.match(/tp:\s*(\d+)/)?.[1] ?? -1);
    const fp = Number(r.stdout.match(/fp:\s*(\d+)/)?.[1] ?? -1);
    const tn = Number(r.stdout.match(/tn:\s*(\d+)/)?.[1] ?? -1);
    const fn = Number(r.stdout.match(/fn:\s*(\d+)/)?.[1] ?? -1);
    const j = Number(r.stdout.match(/youdenJPct:\s*([\d.]+)/)?.[1] ?? -1);
    const ok = r.status === 0 && tp === 1415 && fp === 0 && tn === 1325 && fn === 0 && j === 100;
    record({
      id: "3p-owasp-benchmark-java",
      label: "OWASP-Benchmark/BenchmarkJava (2,740 cases)",
      passed: ok,
      durationMs: r.durationMs,
      summary: `TP=${tp}, FP=${fp}, TN=${tn}, FN=${fn}, YoudenJ=${j}%`,
      metrics: { total: tp + fp + tn + fn, tp, fp, tn, fn, youdenJPct: j },
    });
  }

  // 7. Third-party OWASP BenchmarkPython (1,230 cases — strict dev + unseen held-out gates)
  {
    const pyOut = path.join(tmpDir, "benchmark-python.json");
    const r = runTsx("scripts/run-benchmark-python.ts", [pyOut]);
    const data = r.status === 0 && fs.existsSync(pyOut) ? JSON.parse(fs.readFileSync(pyOut, "utf8")) : null;
    const d = data?.development;
    const h = data?.held_out;
    const ok =
      !!d &&
      !!h &&
      d.precisionPct >= 99 &&
      d.recallPct >= 99 &&
      d.youdenJPct >= 98 &&
      h.precisionPct >= 99 &&
      h.recallPct >= 99 &&
      h.youdenJPct >= 98;
    record({
      id: "3p-owasp-benchmark-python",
      label: "OWASP-Benchmark/BenchmarkPython (1,230 cases, 14 categories)",
      passed: ok,
      durationMs: r.durationMs,
      summary:
        d && h
          ? `dev: P=${d.precisionPct}% R=${d.recallPct}% FPR=${d.fprPct}% J=${d.youdenJPct}% | held_out: P=${h.precisionPct}% R=${h.recallPct}% FPR=${h.fprPct}% J=${h.youdenJPct}%`
          : `exit=${r.status}`,
      metrics: data ? { development: d, held_out: h, all: data.all } : undefined,
    });
  }

  // 8. Third-party WAVSEP JSP (1,099 cases — strict dev + unseen held-out gates)
  {
    const wOut = path.join(tmpDir, "benchmark-wavsep.json");
    const r = runTsx("scripts/run-benchmark-wavsep.ts", [wOut]);
    const data = r.status === 0 && fs.existsSync(wOut) ? JSON.parse(fs.readFileSync(wOut, "utf8")) : null;
    const d = data?.development;
    const h = data?.held_out;
    const ok =
      !!d &&
      !!h &&
      d.precisionPct >= 99 &&
      d.recallPct >= 99 &&
      h.precisionPct >= 99 &&
      h.recallPct >= 99 &&
      h.specificityPct >= 95 &&
      h.youdenJPct >= 95;
    record({
      id: "3p-wavsep-jsp",
      label: "sectooladdict/wavsep JSP (1,099 cases, 4 categories)",
      passed: ok,
      durationMs: r.durationMs,
      summary:
        d && h
          ? `dev: P=${d.precisionPct}% R=${d.recallPct}% Spec=${d.specificityPct}% | held_out: P=${h.precisionPct}% R=${h.recallPct}% Spec=${h.specificityPct}% J=${h.youdenJPct}%`
          : `exit=${r.status}`,
      metrics: data ? { development: d, held_out: h, all: data.all } : undefined,
    });
  }

  // 9. Real-world OSS repositories (4 clean production = 0 FP; 5 vulnerable apps >= recall floors)
  {
    const rwOut = path.join(tmpDir, "realworld-oss.json");
    const r = runTsx("scripts/run-realworld-repos-eval.ts", [rwOut]);
    const data = r.status === 0 && fs.existsSync(rwOut) ? JSON.parse(fs.readFileSync(rwOut, "utf8")) : null;
    const repos: any[] = data?.repositories || [];
    const clean = repos.filter((x) => x.kind === "clean_production");
    const vuln = repos.filter((x) => x.kind === "intentionally_vulnerable");
    const cleanFps = clean.reduce((sum, x) => sum + (x.confirmedProdFindings || 0), 0);
    const vulnFloors: Record<string, number> = {
      "OWASP/WebGoat": 25,
      "digininja/DVWA": 40,
      "OWASP/NodeGoat": 6,
      "jerryhoff/WebGoat.NET": 4,
      "OWASP/crAPI": 30,
    };
    const vulnOk =
      vuln.length === 5 &&
      vuln.every((x) => (x.confirmedAppFindings ?? x.confirmedProdFindings ?? 0) >= (vulnFloors[x.repo] ?? 1));
    const ok = r.status === 0 && clean.length === 4 && cleanFps === 0 && vulnOk;
    record({
      id: "realworld-9-oss-repos",
      label: "Real-world OSS repos (4 clean zero-FP + 5 vulnerable recall)",
      passed: ok,
      durationMs: r.durationMs,
      summary: `cleanFPs=${cleanFps} across ${clean.length} repos (${clean.reduce((a, b) => a + b.filesScanned, 0)} files) | vulnConfirmed=${vuln.map((v) => `${v.repo.split("/")[1]}:${v.confirmedAppFindings}`).join(", ")}`,
      metrics: {
        cleanProductionFps: cleanFps,
        repositories: repos.map((x) => ({
          repo: x.repo,
          kind: x.kind,
          files: x.filesScanned,
          confirmedProd: x.confirmedProdFindings,
          confirmedApp: x.confirmedAppFindings,
        })),
      },
    });
  }

  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // ignore cleanup error
  }

  const allPassed = gates.every((g) => g.passed);
  const scorecard = {
    schema: "XTRIKE-AUTOPILOT-SCORECARD-v1",
    generatedAt: new Date().toISOString(),
    allPassed,
    passedCount: gates.filter((g) => g.passed).length,
    totalCount: gates.length,
    totalDurationMs: Date.now() - startAll,
    gates,
  };

  fs.mkdirSync(path.dirname(path.resolve(outArg)), { recursive: true });
  fs.writeFileSync(path.resolve(outArg), JSON.stringify(scorecard, null, 2), "utf8");

  console.log(`\n=== XTRIKE-SAST AUTOPILOT VERDICT: ${allPassed ? "ALL GATES PASSED" : "FAILED"} (${scorecard.passedCount}/${scorecard.totalCount}) in ${(scorecard.totalDurationMs / 1000).toFixed(1)}s ===`);
  console.log(`Scorecard written to: ${path.resolve(outArg)}`);
  process.exit(allPassed ? 0 : 1);
}

main();
