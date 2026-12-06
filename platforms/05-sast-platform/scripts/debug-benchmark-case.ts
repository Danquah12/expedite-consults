import * as fs from "fs";
import * as os from "os";
import * as zlib from "zlib";
import * as path from "path";
import { analyzeInterprocedural } from "../lib/interprocedural-engine";
import { scanFilesWithEnterpriseEngines } from "../lib/enterprise-sast-engine";

const want = new Set(process.argv.slice(2));
const tar = zlib.gunzipSync(fs.readFileSync(path.join(os.tmpdir(), "xtrike-bench-cache", "owasp-benchmarkjava.tar.gz")));
let off = 0;
while (off + 512 <= tar.length) {
  const hdr = tar.subarray(off, off + 512);
  if (hdr[0] === 0) break;
  const name = hdr.subarray(0, 100).toString("utf8").split("\0")[0];
  const pref = hdr.subarray(345, 500).toString("utf8").split("\0")[0];
  const fn = pref ? `${pref}/${name}` : name;
  const sz = parseInt(hdr.subarray(124, 136).toString("utf8").split("\0")[0].trim() || "0", 8) || 0;
  const m = fn.match(/(BenchmarkTest\d+)\.java$/);
  if (m && want.has(m[1])) {
    const src = tar.subarray(off + 512, off + 512 + sz).toString("utf8");
    const ir = analyzeInterprocedural([{ path: fn, content: src }]);
    const sr = scanFilesWithEnterpriseEngines({
      files: [{ path: fn, language: "Java", content: src }],
      repoUrl: "x",
      branch: "m",
      commitSha: "0".repeat(40),
      primaryLanguage: "Java",
      selectedEngines: [],
    });
    const i = src.indexOf("public void doPost");
    console.log(`=== ${m[1]} ===`);
    console.log("irFlows:", ir.flows.map((f) => `${f.cwe}@${f.sinkLine}:${f.pathFeasibility.status}`));
    console.log("findings:", sr.findings.map((f) => `${f.cwe}@${f.line}=${f.proofState}`));
    console.log(src.slice(i, i + 1600));
  }
  off += 512 + Math.ceil(sz / 512) * 512;
}
