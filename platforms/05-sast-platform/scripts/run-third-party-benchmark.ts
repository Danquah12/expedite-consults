import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as zlib from "node:zlib";
import { scanFilesWithEnterpriseEngines } from "../lib/enterprise-sast-engine";

interface BenchmarkCaseRow {
  testName: string;
  category: string;
  vulnerable: boolean;
  cweNum: number;
  cweId: string;
}

function parseTarNullString(b: Buffer, start: number, end: number): string {
  const slice = b.subarray(start, end);
  const z = slice.indexOf(0);
  return slice.subarray(0, z >= 0 ? z : slice.length).toString("utf8");
}

function extractBenchmarkFilesFromTarGz(gzBuffer: Buffer): Map<string, string> {
  const tarBuf = zlib.gunzipSync(gzBuffer);
  const files = new Map<string, string>();
  let offset = 0;

  while (offset + 512 <= tarBuf.length) {
    const hdr = tarBuf.subarray(offset, offset + 512);
    let empty = true;
    for (let i = 0; i < 512; i++) {
      if (hdr[i] !== 0) {
        empty = false;
        break;
      }
    }
    if (empty) break;

    const name = parseTarNullString(hdr, 0, 100);
    const prefix = parseTarNullString(hdr, 345, 500);
    const fullName = prefix ? `${prefix}/${name}` : name;
    const sizeOctal = parseTarNullString(hdr, 124, 136).trim().replace(/\0/g, "");
    const typeFlag = hdr[156] === 0 ? "0" : String.fromCharCode(hdr[156]);
    const fileSize = parseInt(sizeOctal || "0", 8) || 0;
    const paddedSize = Math.ceil(fileSize / 512) * 512;
    const bodyStart = offset + 512;
    const bodyEnd = bodyStart + fileSize;

    if ((typeFlag === "0" || typeFlag === "\0") && fileSize > 0 && bodyEnd <= tarBuf.length) {
      const slash = fullName.indexOf("/");
      const rel = slash >= 0 ? fullName.slice(slash + 1) : fullName;
      if (rel.endsWith(".csv") || /BenchmarkTest\d+\.java$/i.test(rel) || /^src\/main\/resources\/[^/]+\.properties$/i.test(rel)) {
        files.set(rel, tarBuf.subarray(bodyStart, bodyEnd).toString("utf8"));
      }
    }
    offset = bodyStart + paddedSize;
  }
  return files;
}

async function loadBenchmarkJavaTarball(): Promise<{ commitSha: string; files: Map<string, string> }> {
  const cacheDir = path.join(os.tmpdir(), "xtrike-bench-cache");
  fs.mkdirSync(cacheDir, { recursive: true });
  const cachePath = path.join(cacheDir, "owasp-benchmarkjava.tar.gz");
  const shaPath = path.join(cacheDir, "owasp-benchmarkjava.sha");

  let commitSha = "";
  let gzBuffer: Buffer | null = null;

  if (fs.existsSync(cachePath) && fs.existsSync(shaPath)) {
    commitSha = fs.readFileSync(shaPath, "utf8").trim();
    gzBuffer = fs.readFileSync(cachePath);
  } else {
    const infoRes = await fetch("https://github.com/OWASP-Benchmark/BenchmarkJava.git/info/refs?service=git-upload-pack", {
      signal: AbortSignal.timeout(15000),
    });
    const infoText = await infoRes.text();
    const headMatch = infoText.match(/([0-9a-f]{40})\s+HEAD(?:\0|\s|$)/i);
    commitSha = headMatch?.[1]?.toLowerCase() || "master";

    const tarUrl = `https://codeload.github.com/OWASP-Benchmark/BenchmarkJava/tar.gz/${commitSha}`;
    console.log(`[3P-BENCH] Downloading OWASP-Benchmark/BenchmarkJava @ ${commitSha.slice(0, 12)}...`);
    const tarRes = await fetch(tarUrl, { signal: AbortSignal.timeout(60000) });
    if (!tarRes.ok) {
      throw new Error(`Failed to download BenchmarkJava tarball: HTTP ${tarRes.status}`);
    }
    gzBuffer = Buffer.from(await tarRes.arrayBuffer());
    fs.writeFileSync(cachePath, gzBuffer);
    fs.writeFileSync(shaPath, commitSha, "utf8");
  }

  return {
    commitSha,
    files: extractBenchmarkFilesFromTarGz(gzBuffer),
  };
}

function parseExpectedResultsCsv(csvText: string): BenchmarkCaseRow[] {
  const rows: BenchmarkCaseRow[] = [];
  for (const rawLine of csvText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const parts = line.split(",");
    if (parts.length < 4) continue;
    const testName = parts[0].trim();
    const category = parts[1].trim();
    const vulnerable = parts[2].trim().toLowerCase() === "true";
    const cweNum = Number(parts[3].trim());
    if (!testName.startsWith("BenchmarkTest") || !Number.isFinite(cweNum)) continue;
    rows.push({
      testName,
      category,
      vulnerable,
      cweNum,
      cweId: `CWE-${cweNum}`,
    });
  }
  return rows;
}

const CWE_EQUIVALENCE: Record<string, Set<string>> = {
  "CWE-327": new Set(["CWE-327", "CWE-328"]),
  "CWE-328": new Set(["CWE-328", "CWE-327"]),
  "CWE-614": new Set(["CWE-614", "CWE-1004"]),
};

async function main() {
  const outArg = process.argv[2];
  const { commitSha, files } = await loadBenchmarkJavaTarball();

  const csvEntry = Array.from(files.entries()).find(([p]) => /^expectedresults-.*\.csv$/i.test(p));
  if (!csvEntry) {
    throw new Error("Could not find expectedresults-*.csv in OWASP-Benchmark/BenchmarkJava tarball.");
  }

  const rows = parseExpectedResultsCsv(csvEntry[1]);
  const testCodeByBaseName = new Map<string, { path: string; content: string }>();
  for (const [p, content] of files.entries()) {
    const m = p.match(/(BenchmarkTest\d+)\.java$/);
    if (m?.[1]) {
      testCodeByBaseName.set(m[1], { path: p, content });
    }
  }

  const repoConfigFiles = Array.from(files.entries())
    .filter(([p]) => /\.properties$/i.test(p))
    .map(([p, content]) => ({ path: p, language: "Properties", content }));
  console.log(
    `[3P-BENCH] Loaded ${rows.length} labeled cases from ${csvEntry[0]} (${testCodeByBaseName.size} Java files, ${repoConfigFiles.length} repo config files, SHA ${commitSha.slice(0, 12)})`
  );

  const UNCONFIRMED = new Set(["NEEDS_MANUAL_VALIDATION", "MITIGATED_BY_GUARD", "INCONCLUSIVE"]);
  const byCategory: Record<
    string,
    { cwe: string; total: number; tp: number; fp: number; tn: number; fn: number }
  > = {};
  const sampleFn: Record<string, string[]> = {};
  const sampleFp: Record<string, string[]> = {};

  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  let missingSource = 0;
  const startMs = Date.now();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const src = testCodeByBaseName.get(row.testName);
    if (!src) {
      missingSource++;
      continue;
    }

    const bucketKey = `${row.category} (${row.cweId})`;
    if (!byCategory[bucketKey]) {
      byCategory[bucketKey] = { cwe: row.cweId, total: 0, tp: 0, fp: 0, tn: 0, fn: 0 };
      sampleFn[bucketKey] = [];
      sampleFp[bucketKey] = [];
    }
    const cat = byCategory[bucketKey];
    cat.total++;

    const scan = scanFilesWithEnterpriseEngines({
      files: [{ path: src.path, language: "Java", content: src.content }, ...repoConfigFiles],
      repoUrl: "https://github.com/OWASP-Benchmark/BenchmarkJava",
      branch: "master",
      commitSha,
      primaryLanguage: "Java",
      selectedEngines: [],
    });

    const acceptedCwes = CWE_EQUIVALENCE[row.cweId] || new Set([row.cweId]);
    const matched = scan.findings.filter(
      (f) => f.file === src.path && acceptedCwes.has(f.cwe) && !UNCONFIRMED.has(f.proofState || "")
    );
    const predictedVuln = matched.length > 0;

    if (row.vulnerable) {
      if (predictedVuln) {
        tp++;
        cat.tp++;
      } else {
        fn++;
        cat.fn++;
        if (sampleFn[bucketKey].length < 4) sampleFn[bucketKey].push(row.testName);
      }
    } else {
      if (predictedVuln) {
        fp++;
        cat.fp++;
        if (sampleFp[bucketKey].length < 4) sampleFp[bucketKey].push(row.testName);
      } else {
        tn++;
        cat.tn++;
      }
    }

    if ((i + 1) % 500 === 0) {
      console.log(`[3P-BENCH] Progress ${i + 1}/${rows.length} (${Date.now() - startMs}ms)`);
    }
  }

  const totalEvaluated = tp + fp + tn + fn;
  const tpr = tp + fn > 0 ? tp / (tp + fn) : 0;
  const fpr = fp + tn > 0 ? fp / (fp + tn) : 0;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const youdenJ = tpr - fpr;
  const elapsedMs = Date.now() - startMs;

  console.log(`\n=== THIRD-PARTY BENCHMARK: OWASP-Benchmark/BenchmarkJava @ ${commitSha.slice(0, 12)} ===`);
  console.log(`Evaluated=${totalEvaluated}, MissingSource=${missingSource}, Duration=${elapsedMs}ms`);

  const summaryTable = Object.entries(byCategory).map(([catName, s]) => {
    const cTpr = s.tp + s.fn > 0 ? Number(((s.tp / (s.tp + s.fn)) * 100).toFixed(1)) : 0;
    const cFpr = s.fp + s.tn > 0 ? Number(((s.fp / (s.fp + s.tn)) * 100).toFixed(1)) : 0;
    const cPrec = s.tp + s.fp > 0 ? Number(((s.tp / (s.tp + s.fp)) * 100).toFixed(1)) : 0;
    return {
      Category: catName,
      Total: s.total,
      TP: s.tp,
      FP: s.fp,
      TN: s.tn,
      FN: s.fn,
      PrecisionPct: cPrec,
      RecallPct: cTpr,
      FprPct: cFpr,
      YoudenJPct: Number((cTpr - cFpr).toFixed(1)),
    };
  });
  console.table(summaryTable);
  console.log("Overall Metrics:", {
    totalEvaluated,
    tp,
    fp,
    tn,
    fn,
    precisionPct: Number((precision * 100).toFixed(2)),
    recallTprPct: Number((tpr * 100).toFixed(2)),
    fprPct: Number((fpr * 100).toFixed(2)),
    specificityPct: Number(((1 - fpr) * 100).toFixed(2)),
    youdenJPct: Number((youdenJ * 100).toFixed(2)),
    elapsedMs,
  });

  if (outArg) {
    const outPath = path.resolve(outArg);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(
      outPath,
      JSON.stringify(
        {
          repository: "https://github.com/OWASP-Benchmark/BenchmarkJava",
          commitSha,
          csvFile: csvEntry[0],
          totalEvaluated,
          elapsedMs,
          overall: {
            tp,
            fp,
            tn,
            fn,
            precisionPct: Number((precision * 100).toFixed(2)),
            recallTprPct: Number((tpr * 100).toFixed(2)),
            fprPct: Number((fpr * 100).toFixed(2)),
            youdenJPct: Number((youdenJ * 100).toFixed(2)),
          },
          categories: summaryTable,
          sampleFalseNegatives: sampleFn,
          sampleFalsePositives: sampleFp,
        },
        null,
        2
      ),
      "utf8"
    );
    console.log(`[3P-BENCH] Report written to ${outPath}`);
  }
}

main().catch((err) => {
  console.error("[3P-BENCH-FATAL]", err);
  process.exit(1);
});
