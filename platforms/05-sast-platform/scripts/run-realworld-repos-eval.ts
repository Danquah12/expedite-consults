/**
 * XTRIKE-SAST Real-World Open-Source Repository Evaluation Harness.
 * Evaluates precision (zero-FP target on clean production libraries/apps) AND
 * recall (real vulnerability detection on intentionally vulnerable multi-language apps).
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as zlib from "node:zlib";
import { detectLanguageFromPath, scanFilesWithEnterpriseEngines } from "../lib/enterprise-sast-engine";
import { classifyCodeRole } from "../lib/code-role-classifier";

interface RepoSpec {
  repo: string;
  tarballName: string;
  commitSha: string;
  primaryLanguage: string;
  kind: "clean_production" | "intentionally_vulnerable";
}

const REPOS: RepoSpec[] = [
  { repo: "spring-projects/spring-petclinic", tarballName: "spring-projects-spring-petclinic-1a87d2987d2cb7bd4247859db286b068cad1c40c.tar.gz", commitSha: "1a87d2987d2cb7bd4247859db286b068cad1c40c", primaryLanguage: "Java", kind: "clean_production" },
  { repo: "google/gson", tarballName: "google-gson-33f760fa9e8de65ea0baebd017bb16074025f9b5.tar.gz", commitSha: "33f760fa9e8de65ea0baebd017bb16074025f9b5", primaryLanguage: "Java", kind: "clean_production" },
  { repo: "gorilla/mux", tarballName: "gorilla-mux-db9d1d0073d27a0a2d9a8c1bc52aa0af4374d265.tar.gz", commitSha: "db9d1d0073d27a0a2d9a8c1bc52aa0af4374d265", primaryLanguage: "Go", kind: "clean_production" },
  { repo: "jbogard/MediatR", tarballName: "jbogard-MediatR-1fad4c7a35c8dd4e733a0f8d43e28eddc1aa5f5b.tar.gz", commitSha: "1fad4c7a35c8dd4e733a0f8d43e28eddc1aa5f5b", primaryLanguage: "C#", kind: "clean_production" },
  { repo: "OWASP/WebGoat", tarballName: "OWASP-WebGoat-5900119921433ecacbb02acde5ef0f2186d2626f.tar.gz", commitSha: "5900119921433ecacbb02acde5ef0f2186d2626f", primaryLanguage: "Java", kind: "intentionally_vulnerable" },
  { repo: "digininja/DVWA", tarballName: "digininja-DVWA-502ac150ce37c20ca6e04cab7c5ca959f315f2d0.tar.gz", commitSha: "502ac150ce37c20ca6e04cab7c5ca959f315f2d0", primaryLanguage: "PHP", kind: "intentionally_vulnerable" },
  { repo: "OWASP/NodeGoat", tarballName: "OWASP-NodeGoat-c5cb68a7084e4ae7dcc60e6a98768720a81841e8.tar.gz", commitSha: "c5cb68a7084e4ae7dcc60e6a98768720a81841e8", primaryLanguage: "JavaScript", kind: "intentionally_vulnerable" },
  { repo: "jerryhoff/WebGoat.NET", tarballName: "jerryhoff-WebGoat.NET-1c6cab19f9029673cd98ba8624bf9cc91d04bae9.tar.gz", commitSha: "1c6cab19f9029673cd98ba8624bf9cc91d04bae9", primaryLanguage: "C#", kind: "intentionally_vulnerable" },
  { repo: "OWASP/crAPI", tarballName: "OWASP-crAPI-b5fc307f3e5f875809b095b771108ef342a33724.tar.gz", commitSha: "b5fc307f3e5f875809b095b771108ef342a33724", primaryLanguage: "Python", kind: "intentionally_vulnerable" },
];

const SOURCE_EXT_RE = /\.(?:java|kt|kts|py|js|jsx|ts|tsx|mjs|cjs|go|cs|php|rb|rs|swift|jsp|jspx)$/i;
const SKIP_PATH_RE = /(?:^|\/)(?:node_modules|vendor|dist|build|target|\.git|__pycache__|migrations|assets|static\/js\/vendor|external|third_party|jquery|bootstrap|swagger-ui|webjars)\//i;

function extractSourceFiles(tarGzPath: string, primaryLanguage: string): Array<{ path: string; language: string; content: string }> {
  const tar = zlib.gunzipSync(fs.readFileSync(tarGzPath));
  const out: Array<{ path: string; language: string; content: string }> = [];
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
    } else if ((type === "0" || type === "\0") && size > 0 && size < 400_000) {
      const clean = name.replace(/^[^/]+\//, "");
      if (SOURCE_EXT_RE.test(clean) && !SKIP_PATH_RE.test(clean) && !/\.min\.(?:js|css)$/i.test(clean)) {
        out.push({
          path: clean,
          language: detectLanguageFromPath(clean, primaryLanguage),
          content: tar.subarray(start, start + size).toString("utf8"),
        });
      }
    }
    off = start + Math.ceil(size / 512) * 512;
  }
  return out;
}

async function main() {
  const outArg = process.argv[2];
  const cacheDirs = [
    path.resolve(__dirname, "../../../.benchmark-cache"),
    path.join(os.tmpdir(), "xtrike-bench-cache"),
  ];
  const UNCONFIRMED = new Set(["NEEDS_MANUAL_VALIDATION", "MITIGATED_BY_GUARD", "INCONCLUSIVE"]);
  const results: any[] = [];

  for (const spec of REPOS) {
    let files: Array<{ path: string; language: string; content: string }> | null = null;
    for (const dir of cacheDirs) {
      try {
        files = extractSourceFiles(path.join(dir, spec.tarballName), spec.primaryLanguage);
        break;
      } catch {
        // try next dir
      }
    }
    if (!files) {
      console.warn(`[REALWORLD] Missing or unreadable tarball: ${spec.tarballName}`);
      continue;
    }
    const t0 = Date.now();
    const fileMap = new Map(files.map((f) => [f.path, f.content]));
    const scan = scanFilesWithEnterpriseEngines({
      files,
      repoUrl: `https://github.com/${spec.repo}`,
      branch: "main",
      commitSha: spec.commitSha,
      primaryLanguage: spec.primaryLanguage,
      selectedEngines: [],
    });

    const prodConfirmed = scan.findings.filter((f) => {
      if (UNCONFIRMED.has(f.proofState || "")) return false;
      const role = classifyCodeRole({ filePath: f.file, repoUrl: `https://github.com/${spec.repo}`, content: fileMap.get(f.file) || f.codeSnippet });
      return role.countsTowardProductionRisk;
    });
    const nonTestConfirmed = scan.findings.filter((f) => {
      if (UNCONFIRMED.has(f.proofState || "")) return false;
      const role = classifyCodeRole({ filePath: f.file, repoUrl: `https://github.com/${spec.repo}`, content: fileMap.get(f.file) || f.codeSnippet });
      return role.role === "production" || role.role === "example";
    });
    const allProd = scan.findings.filter((f) => {
      const role = classifyCodeRole({ filePath: f.file, repoUrl: `https://github.com/${spec.repo}`, content: fileMap.get(f.file) || f.codeSnippet });
      return role.countsTowardProductionRisk;
    });

    const metricFindings = spec.kind === "clean_production" ? prodConfirmed : nonTestConfirmed;
    const byCwe: Record<string, number> = {};
    for (const f of metricFindings) byCwe[f.cwe] = (byCwe[f.cwe] || 0) + 1;

    const samples = metricFindings.slice(0, 12).map((f) => ({
      cwe: f.cwe,
      proofState: f.proofState,
      file: f.file,
      line: f.line,
      title: f.title,
      sink: String(f.sink || "").slice(0, 110),
    }));

    const entry = {
      repo: spec.repo,
      kind: spec.kind,
      primaryLanguage: spec.primaryLanguage,
      filesScanned: files.length,
      totalFindingsRaw: scan.findings.length,
      allProdFindings: allProd.length,
      confirmedProdFindings: prodConfirmed.length,
      confirmedAppFindings: nonTestConfirmed.length,
      byCwe,
      elapsedMs: Date.now() - t0,
      samples,
    };
    results.push(entry);
    console.log(
      `[REALWORLD] ${spec.repo.padEnd(34)} (${spec.kind === "clean_production" ? "CLEAN" : "VULN "}) files=${String(files.length).padStart(4)} raw=${String(scan.findings.length).padStart(4)} confirmedProd=${String(prodConfirmed.length).padStart(4)} confirmedApp=${String(nonTestConfirmed.length).padStart(4)} (${entry.elapsedMs}ms) CWEs=${JSON.stringify(byCwe)}`
    );
    if (spec.kind === "clean_production" && prodConfirmed.length > 0) {
      for (const s of samples) {
        console.log(`   FP -> ${s.cwe} [${s.proofState}] ${s.file}:${s.line} | ${s.sink}`);
      }
    }
  }

  if (outArg) {
    fs.mkdirSync(path.dirname(path.resolve(outArg)), { recursive: true });
    fs.writeFileSync(path.resolve(outArg), JSON.stringify({ evaluatedAt: new Date().toISOString(), repositories: results }, null, 2), "utf8");
  }
}

main().catch((err) => {
  console.error("[REALWORLD] FAILED:", err);
  process.exit(1);
});
