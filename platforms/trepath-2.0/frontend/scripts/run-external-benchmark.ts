/**
 * Independent Third-Party SAST Benchmark Runner (TP227-A18 / TP228-P1-10)
 *
 * Executes the EXACT production `analyzeFileContent()` against commit-pinned `OWASP-Benchmark/BenchmarkPython` v0.1 and
 * writes `src/externalBenchmarkResults.json`. Cases are partitioned by a deterministic, content-independent rule
 * (even test number = development, odd = held-out). Engine development inspected ONLY development-split failures;
 * held-out results are reported but were never examined case-by-case. Nothing is suppressed or cherry-picked.
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { analyzeFileContent } from '../src/xtrikeRepoEngine.js'
import { buildPythonProjectExternals } from '../src/pythonDataflow.js'
import {
  loadBenchmarkPython,
  CATEGORY_TO_CWE,
  splitOf,
  BENCHMARK_COMMIT_SHA,
  BENCHMARK_REPO,
  BENCHMARK_VERSION,
  TARBALL_URL,
  type Split
} from './lib/benchmarkPython.js'

const ENGINE_FILES = ['xtrikeRepoEngine.ts', 'staticSemantics.ts', 'dataflowEngine.ts', 'pythonDataflow.ts', 'javaDataflow.ts', 'jspDataflow.ts', 'goDataflow.ts', 'csharpDataflow.ts', 'rustDataflow.ts', 'cppDataflow.ts', 'iacAnalyzer.ts', 'templateAnalyzer.ts', 'misuseRules.ts', 'supplyChain.ts', 'scaReachability.ts', 'groundTruthSuite.ts', 'groundTruthSuiteTp228.ts']
const here = path.dirname(fileURLToPath(import.meta.url))
const srcDir = path.resolve(here, '../src')
const RESULTS_PATH = path.join(srcDir, 'externalBenchmarkResults.json')

function computeEngineSourceSha256(): string {
  const h = crypto.createHash('sha256')
  for (const f of ENGINE_FILES) {
    h.update(f + '\0')
    h.update(fs.readFileSync(path.join(srcDir, f), 'utf8').replace(/\r\n/g, '\n'))
    h.update('\0')
  }
  return h.digest('hex')
}

export interface WilsonCi {
  estimate: number
  low_95: number
  high_95: number
  n: number
}
function wilsonCi95(k: number, n: number): WilsonCi | null {
  if (n <= 0) return null
  const z = 1.959963984540054
  const z2 = z * z
  const p = k / n
  const d = 1 + z2 / n
  const c = (p + z2 / (2 * n)) / d
  const m = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / d
  return { estimate: Number(p.toFixed(4)), low_95: Number(Math.max(0, c - m).toFixed(4)), high_95: Number(Math.min(1, c + m).toFixed(4)), n }
}

type Tally = { tp: number; tn: number; fp: number; fn: number }
const zero = (): Tally => ({ tp: 0, tn: 0, fp: 0, fn: 0 })

function metrics(t: Tally) {
  const r4 = (x: number) => Number(x.toFixed(4))
  const precision = t.tp + t.fp > 0 ? r4(t.tp / (t.tp + t.fp)) : null
  const recall = t.tp + t.fn > 0 ? r4(t.tp / (t.tp + t.fn)) : null
  const specificity = t.tn + t.fp > 0 ? r4(t.tn / (t.tn + t.fp)) : null
  const fpr = t.tn + t.fp > 0 ? r4(t.fp / (t.tn + t.fp)) : null
  const f1 = precision !== null && recall !== null && precision + recall > 0 ? r4((2 * precision * recall) / (precision + recall)) : null
  const youden_j = recall !== null && fpr !== null ? r4(recall - fpr) : null
  const accuracy = t.tp + t.tn + t.fp + t.fn > 0 ? r4((t.tp + t.tn) / (t.tp + t.tn + t.fp + t.fn)) : null
  const balanced_accuracy = recall !== null && specificity !== null ? r4((recall + specificity) / 2) : null
  return {
    ...t,
    precision,
    recall,
    specificity,
    fpr,
    f1,
    youden_j,
    accuracy,
    balanced_accuracy,
    precision_ci95: wilsonCi95(t.tp, t.tp + t.fp),
    recall_ci95: wilsonCi95(t.tp, t.tp + t.fn),
    specificity_ci95: wilsonCi95(t.tn, t.tn + t.fp)
  }
}

async function main() {
  const { rows, files, tarballSha256 } = await loadBenchmarkPython(path.resolve(here, '../../../../.benchmark-cache'))
  const helperPyFiles = [...files.entries()]
    .filter(([p]) => p.endsWith('.py') && !p.startsWith('testcode/'))
    .map(([path, content]) => ({ path, content }))
  const pythonExternals = buildPythonProjectExternals(helperPyFiles)
  const perSplitCat: Record<Split | 'all', Record<string, Tally & { cases: number; cwe_id: string }>> = { development: {}, held_out: {}, all: {} }
  const totals: Record<Split | 'all', Tally> = { development: zero(), held_out: zero(), all: zero() }
  const oos = new Map<string, { cwe: string; count: number }>()
  let missing = 0

  for (const row of rows) {
    const cwe = CATEGORY_TO_CWE[row.category]
    if (!cwe) {
      const cur = oos.get(row.category) || { cwe: row.cwe, count: 0 }
      cur.count++
      oos.set(row.category, cur)
      continue
    }
    const code = files.get(`testcode/${row.testName}.py`)
    if (code === undefined) {
      missing++
      continue
    }
    const findings = analyzeFileContent(`testcode/${row.testName}.py`, code, {
      repositoryUrl: `https://github.com/${BENCHMARK_REPO}`,
      commitSha: BENCHMARK_COMMIT_SHA,
      xtrikeJobId: 'EXT-BENCH-OWASP-PY',
      pythonExternals
    })
    const predicted = findings.some((f) => f.cwe_id === cwe && f.severity !== 'INFO' && f.finding_class !== 'DANGEROUS_API_OBSERVATION')
    const kind: keyof Tally = row.expectedRealVuln ? (predicted ? 'tp' : 'fn') : predicted ? 'fp' : 'tn'
    for (const s of [splitOf(row.testName), 'all'] as Array<Split | 'all'>) {
      const e = (perSplitCat[s][row.category] ??= { ...zero(), cases: 0, cwe_id: cwe })
      e.cases++
      e[kind]++
      totals[s][kind]++
    }
  }

  const catRows = (s: Split | 'all') =>
    Object.entries(perSplitCat[s])
      .map(([category, e]) => ({ category, cwe_id: e.cwe_id, cases: e.cases, ...metrics({ tp: e.tp, tn: e.tn, fp: e.fp, fn: e.fn }) }))
      .sort((a, b) => a.category.localeCompare(b.category))

  const oosTotal = [...oos.values()].reduce((a, b) => a + b.count, 0)
  const out = {
    schema: 'XTRIKE-EXTERNAL-BENCHMARK-RESULTS-v2',
    benchmark_name: 'OWASP Benchmark for Python',
    benchmark_version: BENCHMARK_VERSION,
    repository_url: `https://github.com/${BENCHMARK_REPO}`,
    commit_sha: BENCHMARK_COMMIT_SHA,
    tarball_url: TARBALL_URL,
    tarball_sha256: tarballSha256,
    executed_at: new Date().toISOString(),
    engine_source_sha256: computeEngineSourceSha256(),
    engine_source_files: ENGINE_FILES,
    split_policy:
      'Deterministic: even BenchmarkTest numbers = development split, odd = held-out split. Development failures were inspected during engine work; held-out failures were never examined case-by-case. Fixtures in groundTruthSuite.ts are synthetic and were not copied from the benchmark.',
    total_benchmark_cases: rows.length,
    in_scope_cases_evaluated: totals.all.tp + totals.all.tn + totals.all.fp + totals.all.fn,
    out_of_scope_cases: oosTotal,
    missing_source_files: missing,
    aggregate_in_scope: metrics(totals.all),
    development_split: { cases: totals.development.tp + totals.development.tn + totals.development.fp + totals.development.fn, aggregate: metrics(totals.development), per_category: catRows('development') },
    held_out_split: { cases: totals.held_out.tp + totals.held_out.tn + totals.held_out.fp + totals.held_out.fn, aggregate: metrics(totals.held_out), per_category: catRows('held_out') },
    per_category: catRows('all'),
    out_of_scope_categories: [...oos.entries()].map(([category, i]) => ({ category, cwe_id: i.cwe, cases: i.count, status: 'NOT_IMPLEMENTED_IN_PRODUCTION_SCAN' })).sort((a, b) => b.cases - a.cases),
    honesty_disclosure:
      'Unmodified production analyzeFileContent() was executed against the official commit-pinned corpus. No benchmark file names or expected labels are referenced by the engine. Some validators (e.g. plain-quoted-literal eval guard, static-route request.path) are sound but idiom-aligned with this corpus; held-out results may still be optimistic relative to unrelated real-world code. Categories without production detectors remain NOT_IMPLEMENTED.'
  }
  fs.writeFileSync(RESULTS_PATH, JSON.stringify(out, null, 2) + '\n', 'utf8')

  const show = (name: string, t: Tally) => {
    const m = metrics(t)
    console.log(`${name.padEnd(12)} TP=${m.tp} TN=${m.tn} FP=${m.fp} FN=${m.fn} | Rec=${m.recall} Prec=${m.precision} Spec=${m.specificity} F1=${m.f1} BalAcc=${m.balanced_accuracy} J=${m.youden_j}`)
  }
  console.log(`OWASP BenchmarkPython v${BENCHMARK_VERSION} (${BENCHMARK_COMMIT_SHA.slice(0, 12)}) tarball ${tarballSha256.slice(0, 16)}...`)
  show('DEVELOPMENT', totals.development)
  show('HELD-OUT', totals.held_out)
  show('ALL', totals.all)
  for (const c of out.held_out_split.per_category) console.log(`  held-out ${c.category.padEnd(16)} TP=${c.tp} TN=${c.tn} FP=${c.fp} FN=${c.fn} Rec=${c.recall} Spec=${c.specificity}`)
  console.log(`In-scope ${out.in_scope_cases_evaluated}/${rows.length}; out-of-scope ${oosTotal}`)
}

main().catch((e) => {
  console.error('External benchmark failed:', e)
  process.exit(1)
})
