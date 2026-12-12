/**
 * XTRIKE-SAST Third-Party Benchmark Runner: OWASP-Benchmark/BenchmarkPython (commit-pinned).
 * Strict anti-leakage split: even test numbers = development (failures inspectable),
 * odd test numbers = held_out (aggregate metrics ONLY — never inspected case-by-case).
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as zlib from "node:zlib";
import * as crypto from "node:crypto";
import { scanFilesWithEnterpriseEngines } from "../lib/enterprise-sast-engine";

const BENCHMARK_REPO = "OWASP-Benchmark/BenchmarkPython";
const BENCHMARK_COMMIT_SHA = "f1291485808b66e20ddb6b01b10dc71b3df8c8ba";
const TARBALL_URL = `https://codeload.github.com/${BENCHMARK_REPO}/tar.gz/${BENCHMARK_COMMIT_SHA}`;

interface PyRow {
  testName: string;
  category: string;
  vulnerable: boolean;
  cweId: string;
}

type Split = "development" | "held_out";
type Tally = { tp: number; fp: number; tn: number; fn: number };

const CWE_EQUIVALENCE: Record<string, Set<string>> = {
  "CWE-327": new Set(["CWE-327", "CWE-328"]),
  "CWE-328": new Set(["CWE-328", "CWE-327"]),
  "CWE-614": new Set(["CWE-614", "CWE-1004"]),
  "CWE-94": new Set(["CWE-94", "CWE-95", "CWE-1336"]),
  "CWE-78": new Set(["CWE-78", "CWE-77", "CWE-88"]),
};

function splitOf(testName: string): Split {
  const n = parseInt(testName.replace(/\D/g, ""), 10);
  return n % 2 === 0 ? "development" : "held_out";
}

function emptyTally(): Tally {
  return { tp: 0, fp: 0, tn: 0, fn: 0 };
}

function summarize(t: Tally) {
  const total = t.tp + t.fp + t.tn + t.fn;
  const prec = t.tp + t.fp > 0 ? t.tp / (t.tp + t.fp) : 1;
  const rec = t.tp + t.fn > 0 ? t.tp / (t.tp + t.fn) : 1;
  const spec = t.tn + t.fp > 0 ? t.tn / (t.tn + t.fp) : 1;
  const fpr = t.tn + t.fp > 0 ? t.fp / (t.tn + t.fp) : 0;
  const f1 = prec + rec > 0 ? (2 * prec * rec) / (prec + rec) : 0;
  return {
    total,
    ...t,
    precisionPct: Number((prec * 100).toFixed(2)),
    recallPct: Number((rec * 100).toFixed(2)),
    specificityPct: Number((spec * 100).toFixed(2)),
    fprPct: Number((fpr * 100).toFixed(2)),
    f1Pct: Number((f1 * 100).toFixed(2)),
    youdenJPct: Number(((rec - fpr) * 100).toFixed(2)),
  };
}

function extractTarTextEntries(tarGzBuf: Buffer): Map<string, string> {
  const tar = zlib.gunzipSync(tarGzBuf);
  const files = new Map<string, string>();
  let offset = 0;
  let paxPath: string | null = null;
  let longName: string | null = null;

  while (offset + 512 <= tar.length) {
    const hdr = tar.subarray(offset, offset + 512);
    if (hdr.every((b) => b === 0)) break;
    const rawName = hdr.subarray(0, 100).toString("utf8").replace(/\0.*$/, "");
    const rawSize = hdr.subarray(124, 136).toString("utf8").replace(/\0.*$/, "").trim();
    const typeFlag = String.fromCharCode(hdr[156] || 0);
    const prefix = hdr.subarray(345, 500).toString("utf8").replace(/\0.*$/, "");
    const size = rawSize ? parseInt(rawSize, 8) : 0;
    const bodyStart = offset + 512;
    const nextOffset = bodyStart + Math.ceil(size / 512) * 512;
    let fullName = prefix ? `${prefix}/${rawName}` : rawName;
    if (longName) {
      fullName = longName;
      longName = null;
    } else if (paxPath) {
      fullName = paxPath;
      paxPath = null;
    }

    if (typeFlag === "x") {
      const m = tar.subarray(bodyStart, bodyStart + size).toString("utf8").match(/\d+ path=([^\n]+)\n/);
      paxPath = m ? m[1] : null;
    } else if (typeFlag === "L") {
      longName = tar.subarray(bodyStart, bodyStart + size).toString("utf8").replace(/\0.*$/, "");
    } else if (typeFlag === "0" || typeFlag === "\0") {
      const clean = fullName.replace(/^[^/]+\//, "");
      if (clean.endsWith(".csv") || clean.endsWith(".py") || clean.endsWith(".properties") || clean.endsWith(".ini")) {
        files.set(clean, tar.subarray(bodyStart, bodyStart + size).toString("utf8"));
      }
    }
    offset = nextOffset;
  }
  return files;
}

async function loadTarball(): Promise<{ files: Map<string, string>; tarballSha256: string }> {
  const candidates = [
    path.resolve(__dirname, "../../../.benchmark-cache", `BenchmarkPython-${BENCHMARK_COMMIT_SHA}.tar.gz`),
    path.join(os.tmpdir(), "xtrike-bench-cache", `BenchmarkPython-${BENCHMARK_COMMIT_SHA}.tar.gz`),
  ];
  let buf: Buffer | null = null;
  for (const c of candidates) {
    try {
      buf = fs.readFileSync(c);
      break;
    } catch {
      // try next candidate
    }
  }
  if (!buf) {
    const cacheDir = path.join(os.tmpdir(), "xtrike-bench-cache");
    fs.mkdirSync(cacheDir, { recursive: true });
    const resp = await fetch(TARBALL_URL, { signal: AbortSignal.timeout(45000) });
    if (!resp.ok) throw new Error(`Failed downloading BenchmarkPython: HTTP ${resp.status}`);
    buf = Buffer.from(await resp.arrayBuffer());
    fs.writeFileSync(path.join(cacheDir, `BenchmarkPython-${BENCHMARK_COMMIT_SHA}.tar.gz`), buf);
  }
  const tarballSha256 = crypto.createHash("sha256").update(buf).digest("hex");
  return { files: extractTarTextEntries(buf), tarballSha256 };
}

async function main() {
  const outArg = process.argv[2];
  const devFailOutArg = process.argv[3];
  const { files, tarballSha256 } = await loadTarball();
  const csvEntry = Array.from(files.entries()).find(([p]) => /^expectedresults-.*\.csv$/i.test(p));
  if (!csvEntry) throw new Error("expectedresults-*.csv not found in BenchmarkPython tarball.");

  const rows: PyRow[] = [];
  for (const rawLine of csvEntry[1].split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const parts = line.split(",").map((s) => s.trim());
    if (parts.length < 4 || !parts[0].startsWith("BenchmarkTest")) continue;
    rows.push({
      testName: parts[0],
      category: parts[1],
      vulnerable: parts[2].toLowerCase() === "true",
      cweId: `CWE-${parts[3]}`,
    });
  }

  const testFiles = new Map<string, { path: string; content: string }>();
  const helperFiles: Array<{ path: string; language: string; content: string }> = [];
  for (const [p, content] of files.entries()) {
    const m = p.match(/(BenchmarkTest\d+)\.py$/);
    if (m?.[1]) {
      testFiles.set(m[1], { path: p, content });
    } else if (/^helpers\/.*\.py$/i.test(p) || /\/helpers\/.*\.py$/i.test(p) || /\.(?:properties|ini)$/i.test(p)) {
      helperFiles.push({ path: p, language: p.endsWith(".py") ? "Python" : "Properties", content });
    }
  }

  console.log(
    `[3P-PY] Loaded ${rows.length} cases (${testFiles.size} Python test files, ${helperFiles.length} helper/config files, SHA ${BENCHMARK_COMMIT_SHA.slice(0, 12)})`
  );

  const UNCONFIRMED = new Set(["NEEDS_MANUAL_VALIDATION", "MITIGATED_BY_GUARD", "INCONCLUSIVE"]);
  const totals: Record<Split | "all", Tally> = {
    development: emptyTally(),
    held_out: emptyTally(),
    all: emptyTally(),
  };
  const byCategory: Record<string, { cwe: string; development: Tally; held_out: Tally; all: Tally }> = {};
  const devFailures: Array<{ testName: string; path: string; category: string; cwe: string; expected: boolean; kind: "FN" | "FP"; emittedCwes: string[] }> = [];

  const startMs = Date.now();
  let missingSource = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const src = testFiles.get(row.testName);
    if (!src) {
      missingSource++;
      continue;
    }
    const split = splitOf(row.testName);
    const key = `${row.category} (${row.cweId})`;
    if (!byCategory[key]) {
      byCategory[key] = { cwe: row.cweId, development: emptyTally(), held_out: emptyTally(), all: emptyTally() };
    }

    const scan = scanFilesWithEnterpriseEngines({
      files: [{ path: src.path, language: "Python", content: src.content }, ...helperFiles],
      repoUrl: `https://github.com/${BENCHMARK_REPO}`,
      branch: "main",
      commitSha: BENCHMARK_COMMIT_SHA,
      primaryLanguage: "Python",
      selectedEngines: [],
    });

    const acceptedCwes = CWE_EQUIVALENCE[row.cweId] || new Set([row.cweId]);
    const fileFindings = scan.findings.filter((f) => f.file === src.path && !UNCONFIRMED.has(f.proofState || ""));
    const matched = fileFindings.filter((f) => acceptedCwes.has(f.cwe));
    const predicted = matched.length > 0;

    let outcome: "tp" | "fp" | "tn" | "fn";
    if (row.vulnerable) {
      outcome = predicted ? "tp" : "fn";
    } else {
      outcome = predicted ? "fp" : "tn";
    }
    totals[split][outcome]++;
    totals.all[outcome]++;
    byCategory[key][split][outcome]++;
    byCategory[key].all[outcome]++;

    if (split === "development" && (outcome === "fn" || outcome === "fp")) {
      devFailures.push({
        testName: row.testName,
        path: src.path,
        category: row.category,
        cwe: row.cweId,
        expected: row.vulnerable,
        kind: outcome === "fn" ? "FN" : "FP",
        emittedCwes: Array.from(new Set(fileFindings.map((f) => `${f.cwe}:${f.proofState}`))),
      });
    }

    if ((i + 1) % 300 === 0) {
      console.log(`[3P-PY] Progress ${i + 1}/${rows.length} (${Date.now() - startMs}ms)`);
    }
  }

  const elapsedMs = Date.now() - startMs;
  const devSummary = summarize(totals.development);
  const heldSummary = summarize(totals.held_out);
  const allSummary = summarize(totals.all);

  console.log(`\n=== THIRD-PARTY BENCHMARK: ${BENCHMARK_REPO} @ ${BENCHMARK_COMMIT_SHA.slice(0, 12)} ===`);
  console.log(`Evaluated=${allSummary.total}, MissingSource=${missingSource}, Duration=${elapsedMs}ms`);
  console.log("Development split (even):", devSummary);
  console.log("Held-out split    (odd) :", heldSummary);
  console.log("Combined          (all) :", allSummary);

  const table = Object.entries(byCategory).map(([cat, s]) => {
    const d = summarize(s.development);
    const h = summarize(s.held_out);
    return {
      Category: cat,
      DevTotal: d.total,
      DevTP: d.tp,
      DevFP: d.fp,
      DevTN: d.tn,
      DevFN: d.fn,
      DevJ: d.youdenJPct,
      HeldTotal: h.total,
      HeldTP: h.tp,
      HeldFP: h.fp,
      HeldTN: h.tn,
      HeldFN: h.fn,
      HeldJ: h.youdenJPct,
    };
  });
  console.table(table);

  const report = {
    schema: "XTRIKE-BENCHMARK-PYTHON-v1",
    benchmark: {
      repo: BENCHMARK_REPO,
      commitSha: BENCHMARK_COMMIT_SHA,
      tarballSha256,
      missingSource,
      elapsedMs,
    },
    development: devSummary,
    held_out: heldSummary,
    all: allSummary,
    byCategory: Object.fromEntries(
      Object.entries(byCategory).map(([cat, s]) => [
        cat,
        { cwe: s.cwe, development: summarize(s.development), held_out: summarize(s.held_out), all: summarize(s.all) },
      ])
    ),
  };

  if (outArg) {
    fs.mkdirSync(path.dirname(path.resolve(outArg)), { recursive: true });
    fs.writeFileSync(path.resolve(outArg), JSON.stringify(report, null, 2), "utf8");
  }
  if (devFailOutArg) {
    fs.mkdirSync(path.dirname(path.resolve(devFailOutArg)), { recursive: true });
    fs.writeFileSync(path.resolve(devFailOutArg), JSON.stringify(devFailures, null, 2), "utf8");
  }
}

main().catch((err) => {
  console.error("[3P-PY] FAILED:", err);
  process.exit(1);
});
