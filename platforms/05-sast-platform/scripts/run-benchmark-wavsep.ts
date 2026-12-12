/**
 * XTRIKE-SAST Third-Party Benchmark Runner: sectooladdict/wavsep JSP Benchmark (commit-pinned).
 * Strict SHA-256 even/odd anti-leakage split: development failures inspectable, held-out aggregate-only.
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as zlib from "node:zlib";
import * as crypto from "node:crypto";
import { scanFilesWithEnterpriseEngines } from "../lib/enterprise-sast-engine";

const REPO = "sectooladdict/wavsep";
const SHA = "679a8fbbfc2c3ea928fb7295f8f749873f10e3bf";

const CAT_TO_CWE: Record<string, string> = {
  "SQL-Injection": "CWE-89",
  LFI: "CWE-22",
  "Reflected-XSS": "CWE-79",
  "Unvalidated-Redirect": "CWE-601",
};

type Split = "development" | "held_out";
type Tally = { tp: number; fp: number; tn: number; fn: number };

const emptyTally = (): Tally => ({ tp: 0, fp: 0, tn: 0, fn: 0 });

function summarize(t: Tally) {
  const total = t.tp + t.fp + t.tn + t.fn;
  const prec = t.tp + t.fp > 0 ? t.tp / (t.tp + t.fp) : 1;
  const rec = t.tp + t.fn > 0 ? t.tp / (t.tp + t.fn) : 1;
  const spec = t.tn + t.fp > 0 ? t.tn / (t.tn + t.fp) : 1;
  const fpr = t.tn + t.fp > 0 ? t.fp / (t.tn + t.fp) : 0;
  return {
    total,
    ...t,
    precisionPct: Number((prec * 100).toFixed(2)),
    recallPct: Number((rec * 100).toFixed(2)),
    specificityPct: Number((spec * 100).toFixed(2)),
    fprPct: Number((fpr * 100).toFixed(2)),
    youdenJPct: Number(((rec - fpr) * 100).toFixed(2)),
  };
}

async function loadWavsepTar(): Promise<{ pages: Map<string, string>; javaHelpers: Array<{ path: string; language: string; content: string }>; tarballSha256: string }> {
  const candidates = [
    path.resolve(__dirname, "../../../.benchmark-cache", `wavsep-${SHA}.tar.gz`),
    path.resolve(__dirname, "../../../.benchmark-cache", "wavsep.tar.gz"),
    path.join(os.tmpdir(), "xtrike-bench-cache", `wavsep-${SHA}.tar.gz`),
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
    const resp = await fetch(`https://codeload.github.com/${REPO}/tar.gz/${SHA}`, { signal: AbortSignal.timeout(45000) });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} downloading wavsep`);
    buf = Buffer.from(await resp.arrayBuffer());
  }
  const tarballSha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const tar = zlib.gunzipSync(buf);
  const pages = new Map<string, string>();
  const javaHelpers: Array<{ path: string; language: string; content: string }> = [];
  let off = 0;
  let pax: string | null = null;
  let longName: string | null = null;

  while (off + 512 <= tar.length) {
    const h = tar.subarray(off, off + 512);
    if (h.every((b) => b === 0)) break;
    const str = (a: number, b: number) => h.subarray(a, b).toString("utf8").replace(/\0.*$/, "");
    const size = parseInt(str(124, 136).trim() || "0", 8) || 0;
    const type = String.fromCharCode(h[156] || 48);
    const start = off + 512;
    const pre = str(345, 500);
    let name = pre ? `${pre}/${str(0, 100)}` : str(0, 100);
    if (longName) {
      name = longName;
      longName = null;
    } else if (pax) {
      name = pax;
      pax = null;
    }
    if (type === "x") {
      const m = tar.subarray(start, start + size).toString("utf8").match(/\d+ path=([^\n]+)\n/);
      pax = m ? m[1] : null;
    } else if (type === "L") {
      longName = tar.subarray(start, start + size).toString("utf8").replace(/\0.*$/, "");
    } else if (type === "0" || type === "\0") {
      const clean = name.replace(/^[^/]+\//, "");
      if (/\.(?:jsp|jspx|jspf)$/i.test(clean)) {
        pages.set(clean, tar.subarray(start, start + size).toString("utf8"));
      } else if (/\.java$/i.test(clean)) {
        javaHelpers.push({ path: clean, language: "Java", content: tar.subarray(start, start + size).toString("utf8") });
      }
    }
    off = start + Math.ceil(size / 512) * 512;
  }
  return { pages, javaHelpers, tarballSha256 };
}

async function main() {
  const outArg = process.argv[2];
  const devFailArg = process.argv[3];
  const { pages, javaHelpers, tarballSha256 } = await loadWavsepTar();
  const UNCONFIRMED = new Set(["NEEDS_MANUAL_VALIDATION", "MITIGATED_BY_GUARD", "INCONCLUSIVE"]);
  const totals: Record<Split | "all", Tally> = { development: emptyTally(), held_out: emptyTally(), all: emptyTally() };
  const byCat: Record<string, { cwe: string; development: Tally; held_out: Tally; all: Tally }> = {};
  const devFailures: Array<{ path: string; category: string; cwe: string; kind: "FN" | "FP"; emitted: string[] }> = [];
  const startMs = Date.now();

  const sorted = [...pages.entries()].sort(([a], [b]) => a.localeCompare(b));
  for (const [p, code] of sorted) {
    const m = /^WebContent\/(?:active|active-form-action-version)\/([^/]+)\/([^/]+)\//.exec(p);
    if (!m) continue;
    const cat = m[1];
    const dir = m[2];
    const cwe = CAT_TO_CWE[cat];
    const isFp = /FalsePositives/i.test(dir);
    const isPos = /Detection-Evaluation/i.test(dir) && !/JavaScript/i.test(dir);
    if (!cwe || (!isFp && !isPos)) continue;
    const base = p.split("/").pop() || "";
    if (!/^Case\d+/i.test(base)) continue;

    // Recursively resolve JSP include directives referenced from the page (and nested includes)
    const extraFiles: Array<{ path: string; language: string; content: string }> = [];
    const seenInc = new Set<string>([p]);
    const queueInc: Array<{ curPath: string; curCode: string }> = [{ curPath: p, curCode: code }];
    while (queueInc.length > 0) {
      const { curPath, curCode } = queueInc.shift()!;
      const dirPrefix = curPath.slice(0, curPath.lastIndexOf("/") + 1);
      for (const im of curCode.matchAll(/<%@\s*include\s+file\s*=\s*["']([^"']+)["']/gi)) {
        const incPath = path.posix.normalize(dirPrefix + im[1]);
        if (seenInc.has(incPath)) continue;
        seenInc.add(incPath);
        const incBody = pages.get(incPath);
        if (incBody) {
          extraFiles.push({ path: incPath, language: "Java", content: incBody });
          queueInc.push({ curPath: incPath, curCode: incBody });
        }
      }
    }

    const scan = scanFilesWithEnterpriseEngines({
      files: [{ path: p, language: "Java", content: code }, ...extraFiles, ...javaHelpers],
      repoUrl: `https://github.com/${REPO}`,
      branch: "master",
      commitSha: SHA,
      primaryLanguage: "Java",
      selectedEngines: [],
    });

    const pageFindings = scan.findings.filter((f) => f.file === p && !UNCONFIRMED.has(f.proofState || ""));
    const found = pageFindings.some((f) => f.cwe === cwe);
    const split: Split = crypto.createHash("sha256").update(p).digest()[0] % 2 === 0 ? "development" : "held_out";
    const key: "tp" | "fp" | "tn" | "fn" = isPos ? (found ? "tp" : "fn") : found ? "fp" : "tn";

    totals[split][key]++;
    totals.all[key]++;
    if (!byCat[cat]) byCat[cat] = { cwe, development: emptyTally(), held_out: emptyTally(), all: emptyTally() };
    byCat[cat][split][key]++;
    byCat[cat].all[key]++;

    if (split === "development" && (key === "fn" || key === "fp")) {
      devFailures.push({
        path: p,
        category: cat,
        cwe,
        kind: key === "fn" ? "FN" : "FP",
        emitted: Array.from(new Set(pageFindings.map((f) => `${f.cwe}:${f.proofState}`))),
      });
    }
  }

  const elapsedMs = Date.now() - startMs;
  const devSummary = summarize(totals.development);
  const heldSummary = summarize(totals.held_out);
  const allSummary = summarize(totals.all);

  console.log(`\n=== THIRD-PARTY BENCHMARK: ${REPO} (JSP) @ ${SHA.slice(0, 12)} ===`);
  console.log(`Evaluated=${allSummary.total}, Duration=${elapsedMs}ms`);
  console.log("Development split:", devSummary);
  console.log("Held-out split   :", heldSummary);
  console.log("Combined         :", allSummary);

  const table = Object.entries(byCat).map(([cat, s]) => {
    const d = summarize(s.development);
    const h = summarize(s.held_out);
    return {
      Category: `${cat} (${s.cwe})`,
      DevTP: d.tp,
      DevFP: d.fp,
      DevTN: d.tn,
      DevFN: d.fn,
      DevRec: d.recallPct,
      DevSpec: d.specificityPct,
      HeldTP: h.tp,
      HeldFP: h.fp,
      HeldTN: h.tn,
      HeldFN: h.fn,
      HeldRec: h.recallPct,
      HeldSpec: h.specificityPct,
    };
  });
  console.table(table);

  const report = {
    schema: "XTRIKE-WAVSEP-JSP-v1",
    benchmark: { repo: REPO, commitSha: SHA, tarballSha256, elapsedMs },
    development: devSummary,
    held_out: heldSummary,
    all: allSummary,
    byCategory: Object.fromEntries(
      Object.entries(byCat).map(([cat, s]) => [
        cat,
        { cwe: s.cwe, development: summarize(s.development), held_out: summarize(s.held_out), all: summarize(s.all) },
      ])
    ),
  };
  if (outArg) {
    fs.mkdirSync(path.dirname(path.resolve(outArg)), { recursive: true });
    fs.writeFileSync(path.resolve(outArg), JSON.stringify(report, null, 2), "utf8");
  }
  if (devFailArg) {
    fs.mkdirSync(path.dirname(path.resolve(devFailArg)), { recursive: true });
    fs.writeFileSync(path.resolve(devFailArg), JSON.stringify(devFailures, null, 2), "utf8");
  }
}

main().catch((err) => {
  console.error("[WAVSEP] FAILED:", err);
  process.exit(1);
});
