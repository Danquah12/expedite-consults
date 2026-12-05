/**
 * TP228 - JSP benchmark: sectooladdict/wavsep (commit-pinned). Ground truth comes from the benchmark authors' own
 * directory scheme: every page under `*-Detection-Evaluation-*` is a deliberately vulnerable case of its category and
 * every page under `*-FalsePositives-*` is a deliberately safe one. Client-side-only redirect pages, obsolete/backup
 * file categories and RFI (no server-side sink modelled) are out of scope and reported as such.
 * Even/odd split by SHA-256 of the page path (content independent): development failures were inspected; held-out never.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { analyzeFileContent } from '../src/xtrikeRepoEngine.js'
import { buildJavaProjectIndex } from '../src/javaDataflow.js'

const REPO = 'sectooladdict/wavsep'
const SHA = '679a8fbbfc2c3ea928fb7295f8f749873f10e3bf'
const here = path.dirname(fileURLToPath(import.meta.url))
const cacheDir = path.resolve(here, '../../../../.benchmark-cache')
fs.mkdirSync(cacheDir, { recursive: true })
const cache = path.join(cacheDir, `wavsep-${SHA}.tar.gz`)
let buf: Buffer
if (fs.existsSync(cache)) buf = fs.readFileSync(cache)
else {
  const r = await fetch(`https://codeload.github.com/${REPO}/tar.gz/${SHA}`, { headers: { 'User-Agent': 'TrePath-External-Benchmark-Runner' } })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  buf = Buffer.from(await r.arrayBuffer())
  fs.writeFileSync(cache, buf)
}
const tarballSha256 = crypto.createHash('sha256').update(buf).digest('hex')
const tar = zlib.gunzipSync(buf)
const pages = new Map<string, string>()
const javaHelpers: Array<{ path: string; content: string }> = []
let off = 0
let pax: string | null = null
let longName: string | null = null
while (off + 512 <= tar.length) {
  const h = tar.subarray(off, off + 512)
  if (h.every((b) => b === 0)) break
  const str = (a: number, b: number) => h.subarray(a, b).toString('utf8').replace(/\0.*$/, '')
  const size = parseInt(str(124, 136).trim() || '0', 8) || 0
  const type = String.fromCharCode(h[156] || 48)
  const start = off + 512
  const pre = str(345, 500)
  let name = pre ? `${pre}/${str(0, 100)}` : str(0, 100)
  if (longName) { name = longName; longName = null } else if (pax) { name = pax; pax = null }
  if (type === 'x') {
    const m = tar.subarray(start, start + size).toString('utf8').match(/\d+ path=([^\n]+)\n/)
    pax = m ? m[1] : null
  } else if (type === 'L') longName = tar.subarray(start, start + size).toString('utf8').replace(/\0.*$/, '')
  else if (type === '0' || type === '\0') {
    const clean = name.replace(/^[^/]+\//, '')
    const content = tar.subarray(start, start + size).toString('utf8')
    if (/\.(?:jsp|jspx|jspf)$/i.test(clean)) pages.set(clean, content)
    else if (/\.java$/i.test(clean)) javaHelpers.push({ path: clean, content })
  }
  off = start + Math.ceil(size / 512) * 512
}
const javaIndex = buildJavaProjectIndex(javaHelpers)

const CAT: Record<string, string> = { 'SQL-Injection': 'CWE-89', LFI: 'CWE-22', 'Reflected-XSS': 'CWE-79', 'Unvalidated-Redirect': 'CWE-601' }
type T = { tp: number; tn: number; fp: number; fn: number }
const z = (): T => ({ tp: 0, tn: 0, fp: 0, fn: 0 })
const tot = { development: z(), held_out: z(), all: z() }
const byCat: Record<string, { development: T; held_out: T }> = {}
const devFails: Array<{ p: string; cat: string; key: string }> = []
const oos: Record<string, number> = {}
let n = 0
for (const [p, code] of [...pages].sort(([a], [b]) => a.localeCompare(b))) {
  const m = /^WebContent\/(?:active|active-form-action-version)\/([^/]+)\/([^/]+)\//.exec(p)
  if (!m) { oos['outside-active-tree'] = (oos['outside-active-tree'] ?? 0) + 1; continue }
  const cat = m[1]
  const dir = m[2]
  const cwe = CAT[cat]
  const isFp = /FalsePositives/i.test(dir)
  const isPos = /Detection-Evaluation/i.test(dir) && !/JavaScript/i.test(dir)
  if (!cwe || (!isFp && !isPos)) {
    const k = `out-of-scope:${cat}/${/JavaScript/i.test(dir) ? 'client-side-js' : 'other'}`
    oos[k] = (oos[k] ?? 0) + 1
    continue
  }
  const base = p.split('/').pop() || ''
  if (!/^Case\d+/i.test(base)) {
    oos['helper-or-index-page'] = (oos['helper-or-index-page'] ?? 0) + 1
    continue
  }
  const found = analyzeFileContent(p, code, { repositoryUrl: `https://github.com/${REPO}`, commitSha: SHA, xtrikeJobId: 'EXT-BENCH-WAVSEP', javaIndex, jspFiles: pages }).some((f: any) => f.cwe_id === cwe)
  const split = crypto.createHash('sha256').update(p).digest()[0] % 2 === 0 ? 'development' : 'held_out'
  const key = isPos ? (found ? 'tp' : 'fn') : found ? 'fp' : 'tn'
  tot[split][key]++
  tot.all[key]++
  ;(byCat[cat] ??= { development: z(), held_out: z() })[split][key]++
  if (split === 'development' && (key === 'fn' || key === 'fp')) devFails.push({ p, cat, key })
  n++
}
const m4 = (t: T) => ({
  ...t,
  recall: t.tp + t.fn ? +(t.tp / (t.tp + t.fn)).toFixed(4) : null,
  precision: t.tp + t.fp ? +(t.tp / (t.tp + t.fp)).toFixed(4) : null,
  specificity: t.tn + t.fp ? +(t.tn / (t.tn + t.fp)).toFixed(4) : null
})
const out = {
  schema: 'XTRIKE-WAVSEP-JSP-BENCHMARK-v1',
  status: 'MEASURED_DEV_TUNED_HELDOUT_UNSEEN',
  note: "Ground truth = benchmark authors' directory scheme (Detection-Evaluation = vulnerable, FalsePositives = safe). Detection = a finding with the category CWE on the page. Development failures were inspected; held-out cases were never inspected one by one.",
  benchmark: { repo: REPO, commit_sha: SHA, tarball_sha256: tarballSha256, cases_evaluated: n, jsp_pages_total: pages.size, out_of_scope: oos },
  development: m4(tot.development),
  held_out: m4(tot.held_out),
  all: m4(tot.all),
  by_category: Object.fromEntries(Object.entries(byCat).map(([k, v]) => [k, { cwe: CAT[k], development: m4(v.development), held_out: m4(v.held_out) }]))
}
fs.writeFileSync(path.resolve(here, '../src/wavsepBenchmarkResults.json'), JSON.stringify(out, null, 2))
fs.mkdirSync(path.resolve(here, '../scratch-java'), { recursive: true })
fs.writeFileSync(path.resolve(here, '../scratch-java/wavsep-dev-failures.json'), JSON.stringify(devFails, null, 1))
console.log(`cases=${n} pages=${pages.size} oos=${JSON.stringify(oos)}`)
for (const s of ['development', 'held_out', 'all'] as const) console.log(s, JSON.stringify(m4(tot[s])))
for (const [k, v] of Object.entries(byCat)) console.log(' ', k.padEnd(22), 'dev', JSON.stringify(m4(v.development)))
