/**
 * Development-set ONLY failure analyzer. Prints metrics for the development split and lists dev-split
 * FN/FP (optionally filtered by category) with source excerpts. Held-out cases are NEVER printed or inspected here.
 *
 *   tsx scripts/analyze-dev-failures.ts [category] [FN|FP] [limit]
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { analyzeFileContent } from '../src/xtrikeRepoEngine.js'
import { loadBenchmarkPython, CATEGORY_TO_CWE, splitOf, BENCHMARK_COMMIT_SHA } from './lib/benchmarkPython.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const [catFilter, kindFilter, limitArg] = process.argv.slice(2)
const limit = Number(limitArg || 3)

const { rows, files } = await loadBenchmarkPython(path.resolve(here, '../../../../.benchmark-cache'))
const tally: Record<string, { tp: number; tn: number; fp: number; fn: number }> = {}
const shown: Record<string, number> = {}
for (const r of rows) {
  const cwe = CATEGORY_TO_CWE[r.category]
  if (!cwe || splitOf(r.testName) !== 'development') continue
  const code = files.get(`testcode/${r.testName}.py`)!
  const f = analyzeFileContent(`testcode/${r.testName}.py`, code, { commitSha: BENCHMARK_COMMIT_SHA })
  const pos = f.some((x) => x.cwe_id === cwe && x.severity !== 'INFO' && x.finding_class !== 'DANGEROUS_API_OBSERVATION')
  const t = (tally[r.category] ??= { tp: 0, tn: 0, fp: 0, fn: 0 })
  const kind = r.expectedRealVuln ? (pos ? 'tp' : 'fn') : pos ? 'fp' : 'tn'
  t[kind]++
  if ((kind === 'fn' || kind === 'fp') && (!catFilter || catFilter === r.category) && (!kindFilter || kindFilter.toLowerCase() === kind)) {
    const k = `${r.category}:${kind}`
    shown[k] = (shown[k] ?? 0) + 1
    if (shown[k] <= limit) {
      const i = code.indexOf('_post():')
      console.log(`\n===== DEV ${kind.toUpperCase()} ${r.category} ${r.testName} =====\n${code.slice(i, i + 1500)}`)
    }
  }
}
let T = { tp: 0, tn: 0, fp: 0, fn: 0 }
for (const [c, t] of Object.entries(tally)) {
  console.log(`DEV ${c.padEnd(16)} TP=${t.tp} TN=${t.tn} FP=${t.fp} FN=${t.fn}`)
  T = { tp: T.tp + t.tp, tn: T.tn + t.tn, fp: T.fp + t.fp, fn: T.fn + t.fn }
}
console.log(`DEV TOTAL TP=${T.tp} TN=${T.tn} FP=${T.fp} FN=${T.fn} recall=${(T.tp / (T.tp + T.fn)).toFixed(3)} precision=${(T.tp / (T.tp + T.fp)).toFixed(3)} spec=${(T.tn / (T.tn + T.fp)).toFixed(3)}`)
