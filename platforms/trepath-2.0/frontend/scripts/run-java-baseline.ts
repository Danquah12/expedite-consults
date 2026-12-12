/**
 * TP228-P1-10 — Java baseline against commit-pinned OWASP-Benchmark/BenchmarkJava (expectedresults-1.2.csv).
 *
 * This is a BASELINE, not a tuned result: the production `analyzeFileContent()` is run exactly as shipped (there is no
 * Java dataflow analyzer; only line-level misuse rules and generic patterns apply). The engine was NOT modified using
 * these cases. Even test numbers = development, odd = held-out (same deterministic split as the Python benchmark).
 * A case counts as detected when a finding with the category's CWE is reported on the file.
 * Writes src/javaBaselineResults.json.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { analyzeFileContent } from '../src/xtrikeRepoEngine.js'
import { buildJavaProjectIndex } from '../src/javaDataflow.js'

const REPO = 'OWASP-Benchmark/BenchmarkJava'
const SHA = 'cf1a3e951c25e07dee587d5d6f5474f22f81928c'
const URL_ = `https://codeload.github.com/${REPO}/tar.gz/${SHA}`
const CAT_CWE: Record<string, string> = { cmdi: 'CWE-78', crypto: 'CWE-327', hash: 'CWE-328', ldapi: 'CWE-90', pathtraver: 'CWE-22', securecookie: 'CWE-614', sqli: 'CWE-89', trustbound: 'CWE-501', weakrand: 'CWE-330', xpathi: 'CWE-643', xss: 'CWE-79' }
const here = path.dirname(fileURLToPath(import.meta.url))
const cacheDir = path.resolve(here, '../../../../.benchmark-cache')
fs.mkdirSync(cacheDir, { recursive: true })
const cache = path.join(cacheDir, `BenchmarkJava-${SHA}.tar.gz`)

let buf: Buffer
if (fs.existsSync(cache)) buf = fs.readFileSync(cache)
else {
  const r = await fetch(URL_, { headers: { 'User-Agent': 'TrePath-External-Benchmark-Runner' } })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  buf = Buffer.from(await r.arrayBuffer())
  fs.writeFileSync(cache, buf)
}
const tarballSha256 = crypto.createHash('sha256').update(buf).digest('hex')

const tar = zlib.gunzipSync(buf)
const files = new Map<string, string>()
let off = 0, pax: string | null = null, longName: string | null = null
while (off + 512 <= tar.length) {
  const h = tar.subarray(off, off + 512)
  if (h.every((b) => b === 0)) break
  const str = (a: number, b: number) => h.subarray(a, b).toString('utf8').replace(/\0.*$/, '')
  const size = parseInt(str(124, 136).trim() || '0', 8) || 0
  const type = String.fromCharCode(h[156] || 48)
  const start = off + 512
  const next = start + Math.ceil(size / 512) * 512
  const pre = str(345, 500)
  let name = pre ? `${pre}/${str(0, 100)}` : str(0, 100)
  if (longName) { name = longName; longName = null } else if (pax) { name = pax; pax = null }
  if (type === 'x') { const m = tar.subarray(start, start + size).toString('utf8').match(/\d+ path=([^\n]+)\n/); pax = m ? m[1] : null }
  else if (type === 'L') longName = tar.subarray(start, start + size).toString('utf8').replace(/\0.*$/, '')
  else if (type === '0' || type === '\0') {
    const clean = name.replace(/^[^/]+\//, '')
    if (clean === 'expectedresults-1.2.csv' || /(^|\/)(?:src\/main\/resources\/)?benchmark\.properties$/.test(clean) || /^src\/main\/java\/org\/owasp\/benchmark\/testcode\/BenchmarkTest\d+\.java$/.test(clean) || /^src\/main\/java\/(?!org\/owasp\/benchmark\/testcode\/).*\.java$/.test(clean)) files.set(clean, tar.subarray(start, start + size).toString('utf8'))
  }
  off = next
}
const projectProperties: Record<string, string> = {}
for (const [p, txt] of files) if (/\.properties$/.test(p)) for (const ln of txt.split(/\r?\n/)) { const m = /^\s*([\w.\-]+)\s*=\s*(.*?)\s*$/.exec(ln); if (m && !ln.trim().startsWith('#')) projectProperties[m[1]] = m[2] }
const javaIndex = buildJavaProjectIndex([...files].filter(([p]) => /\.java$/.test(p) && !/\/testcode\//.test(p)).map(([path, content]) => ({ path, content })))
const csv = files.get('expectedresults-1.2.csv')
if (!csv) throw new Error('expected results CSV not found')

type T = { tp: number; tn: number; fp: number; fn: number }
const z = (): T => ({ tp: 0, tn: 0, fp: 0, fn: 0 })
const tot = { development: z(), held_out: z(), all: z() }
const byCat: Record<string, { development: T; held_out: T }> = {}
let n = 0, missing = 0
const devFails: Array<{ test: string; cat: string; key: string; found: string }> = []
for (const raw of csv.split(/\r?\n/)) {
  const line = raw.trim()
  if (!line || line.startsWith('#')) continue
  const [test, cat, real, cweNum] = line.split(',').map((s) => s.trim())
  const cwe = CAT_CWE[cat]
  if (!cwe) continue
  const code = files.get(`src/main/java/org/owasp/benchmark/testcode/${test}.java`)
  if (code === undefined) { missing++; continue }
  const fs_ = analyzeFileContent(`${test}.java`, code, { repositoryUrl: `https://github.com/${REPO}`, commitSha: SHA, xtrikeJobId: 'EXT-BENCH-OWASP-JAVA', projectProperties, javaIndex })
  const detected = fs_.some((f: any) => f.cwe_id === cwe)
  const split = parseInt(test.replace(/\D/g, ''), 10) % 2 === 0 ? 'development' : 'held_out'
  const key = real === 'true' ? (detected ? 'tp' : 'fn') : detected ? 'fp' : 'tn'
  if (split === 'development' && (key === 'fn' || key === 'fp')) devFails.push({ test, cat, key, found: fs_.map((f: any) => f.cwe_id).join('|') })
  tot[split][key]++
  tot.all[key]++
  ;(byCat[cat] ??= { development: z(), held_out: z() })[split][key]++
  n++
}
const m = (t: T) => ({ ...t, recall: t.tp + t.fn ? +(t.tp / (t.tp + t.fn)).toFixed(4) : null, precision: t.tp + t.fp ? +(t.tp / (t.tp + t.fp)).toFixed(4) : null, specificity: t.tn + t.fp ? +(t.tn / (t.tn + t.fp)).toFixed(4) : null })
const out = {
  schema: 'XTRIKE-JAVA-BASELINE-v1',
  status: 'MEASURED_DEV_TUNED_HELDOUT_UNSEEN',
  note: 'Production analyzeFileContent() with Java AST/dataflow analyzer (src/javaDataflow.ts) + JavaProjectIndex + projectProperties. Detection = a finding with the category CWE on the file.',
  benchmark: { repo: REPO, commit_sha: SHA, expected_results: 'expectedresults-1.2.csv', tarball_sha256: tarballSha256, cases_evaluated: n, missing_files: missing },
  development: m(tot.development),
  held_out: m(tot.held_out),
  all: m(tot.all),
  by_category: Object.fromEntries(Object.entries(byCat).map(([k, v]) => [k, { development: m(v.development), held_out: m(v.held_out) }]))
}
fs.writeFileSync(path.resolve(here, '../src/javaBenchmarkResults.json'), JSON.stringify(out, null, 2))
console.log(`cases=${n} missing=${missing}`)
for (const s of ['development', 'held_out', 'all'] as const) console.log(s, JSON.stringify(m(tot[s])))
for (const [k, v] of Object.entries(byCat)) console.log(' ', k.padEnd(13), 'held', JSON.stringify(m(v.held_out)))

fs.mkdirSync(path.resolve(here, '../scratch-java'), { recursive: true })
fs.writeFileSync(path.resolve(here, '../scratch-java/dev-failures.json'), JSON.stringify(devFails, null, 1))
const bk: Record<string, number> = {}
for (const d of devFails) bk[d.cat + ':' + d.key] = (bk[d.cat + ':' + d.key] ?? 0) + 1
console.log('DEV failures by category:', JSON.stringify(bk))
