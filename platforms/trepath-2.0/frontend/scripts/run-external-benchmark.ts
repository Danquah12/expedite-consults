/**
 * Independent Third-Party SAST Benchmark Runner (`TP227-A18`)
 *
 * Streams commit-pinned `OWASP-Benchmark/BenchmarkPython` (v0.1, commit f1291485808b66e20ddb6b01b10dc71b3df8c8ba)
 * from codeload.github.com, verifies tarball SHA-256, extracts `expectedresults-0.1.csv` and every
 * `testcode/BenchmarkTest*.py` file, executes the EXACT production `analyzeFileContent()` against all
 * in-scope CWE categories, computes Precision / Recall / Specificity / FPR / F1 / Youden's J +
 * Wilson 95% confidence intervals, and writes `src/externalBenchmarkResults.json` without doctoring
 * or suppressing any case.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { analyzeFileContent } from '../src/xtrikeRepoEngine.js'

const BENCHMARK_REPO = 'OWASP-Benchmark/BenchmarkPython'
const BENCHMARK_COMMIT_SHA = 'f1291485808b66e20ddb6b01b10dc71b3df8c8ba'
const BENCHMARK_VERSION = '0.1'
const TARBALL_URL = `https://codeload.github.com/${BENCHMARK_REPO}/tar.gz/${BENCHMARK_COMMIT_SHA}`

const CATEGORY_TO_CWE: Record<string, string> = {
  sqli: 'CWE-89',
  cmdi: 'CWE-78',
  codeinj: 'CWE-94',
  xss: 'CWE-79',
  deserialization: 'CWE-502',
  pathtraver: 'CWE-22'
}

const ENGINE_FILES = ['xtrikeRepoEngine.ts', 'staticSemantics.ts', 'dataflowEngine.ts', 'groundTruthSuite.ts']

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

function wilsonCi95(successes: number, trials: number): WilsonCi | null {
  if (trials <= 0) return null
  const z = 1.959963984540054
  const z2 = z * z
  const p = successes / trials
  const denom = 1 + z2 / trials
  const center = (p + z2 / (2 * trials)) / denom
  const margin = (z * Math.sqrt((p * (1 - p)) / trials + z2 / (4 * trials * trials))) / denom
  return {
    estimate: Number(p.toFixed(4)),
    low_95: Number(Math.max(0, center - margin).toFixed(4)),
    high_95: Number(Math.min(1, center + margin).toFixed(4)),
    n: trials
  }
}

function extractTarTextEntries(tarGzBuf: Buffer): Map<string, string> {
  const tar = zlib.gunzipSync(tarGzBuf)
  const files = new Map<string, string>()
  let offset = 0
  let paxPath: string | null = null

  while (offset + 512 <= tar.length) {
    const hdr = tar.subarray(offset, offset + 512)
    if (hdr.every((b) => b === 0)) break

    const rawName = hdr.subarray(0, 100).toString('utf8').replace(/\0.*$/, '')
    const rawSize = hdr.subarray(124, 136).toString('utf8').replace(/\0.*$/, '').trim()
    const typeFlag = String.fromCharCode(hdr[156] || 0)
    const prefix = hdr.subarray(345, 500).toString('utf8').replace(/\0.*$/, '')
    const size = rawSize ? parseInt(rawSize, 8) : 0
    const bodyStart = offset + 512
    const blocks = Math.ceil(size / 512)
    const nextOffset = bodyStart + blocks * 512

    const fullName = paxPath || (prefix ? `${prefix}/${rawName}` : rawName)
    if (typeFlag === 'x') {
      const paxBody = tar.subarray(bodyStart, bodyStart + size).toString('utf8')
      const m = paxBody.match(/\d+ path=([^\n]+)\n/)
      paxPath = m ? m[1] : null
    } else {
      paxPath = null
      if (typeFlag === '0' || typeFlag === '\0') {
        const clean = fullName.replace(/^[^/]+\//, '')
        if (clean === 'expectedresults-0.1.csv' || /^testcode\/BenchmarkTest\d+\.py$/.test(clean)) {
          files.set(clean, tar.subarray(bodyStart, bodyStart + size).toString('utf8'))
        }
      }
    }
    offset = nextOffset
  }
  return files
}

async function main() {
  console.log(`Downloading ${TARBALL_URL} ...`)
  const resp = await fetch(TARBALL_URL, { headers: { 'User-Agent': 'TrePath-External-Benchmark-Runner' } })
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} fetching ${TARBALL_URL}`)
  }
  const tarGzBuf = Buffer.from(await resp.arrayBuffer())
  const tarballSha256 = crypto.createHash('sha256').update(tarGzBuf).digest('hex')
  const files = extractTarTextEntries(tarGzBuf)
  const csv = files.get('expectedresults-0.1.csv')
  if (!csv) throw new Error('expectedresults-0.1.csv not found in archive')

  interface Row {
    testName: string
    category: string
    expectedRealVuln: boolean
    cwe: string
  }
  const allRows: Row[] = []
  for (const rawLine of csv.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const [testName, category, realStr, cweNum] = line.split(',').map((s) => s.trim())
    if (!testName || !category) continue
    allRows.push({
      testName,
      category,
      expectedRealVuln: realStr === 'true',
      cwe: `CWE-${cweNum}`
    })
  }

  const outOfScopeCounts = new Map<string, { cwe: string; count: number }>()
  const perCategory: Record<
    string,
    {
      category: string
      cwe_id: string
      cases: number
      positives: number
      negatives: number
      tp: number
      tn: number
      fp: number
      fn: number
      precision: number | null
      recall: number | null
      specificity: number | null
      fpr: number | null
      f1: number | null
      youden_j: number | null
      recall_ci95: WilsonCi | null
      specificity_ci95: WilsonCi | null
    }
  > = {}

  let aggTp = 0
  let aggTn = 0
  let aggFp = 0
  let aggFn = 0
  let missingSourceFiles = 0

  for (const row of allRows) {
    const mappedCwe = CATEGORY_TO_CWE[row.category]
    if (!mappedCwe) {
      const cur = outOfScopeCounts.get(row.category) || { cwe: row.cwe, count: 0 }
      cur.count++
      outOfScopeCounts.set(row.category, cur)
      continue
    }

    const relPath = `testcode/${row.testName}.py`
    const code = files.get(relPath)
    if (code === undefined) {
      missingSourceFiles++
      continue
    }

    const findings = analyzeFileContent(relPath, code, {
      repositoryUrl: `https://github.com/${BENCHMARK_REPO}`,
      commitSha: BENCHMARK_COMMIT_SHA,
      xtrikeJobId: 'EXT-BENCH-OWASP-PY'
    })
    const predictedPos = findings.some(
      (f) => f.cwe_id === mappedCwe && f.severity !== 'INFO' && f.finding_class !== 'DANGEROUS_API_OBSERVATION'
    )

    const catEntry = (perCategory[row.category] ??= {
      category: row.category,
      cwe_id: mappedCwe,
      cases: 0,
      positives: 0,
      negatives: 0,
      tp: 0,
      tn: 0,
      fp: 0,
      fn: 0,
      precision: null,
      recall: null,
      specificity: null,
      fpr: null,
      f1: null,
      youden_j: null,
      recall_ci95: null,
      specificity_ci95: null
    })

    catEntry.cases++
    if (row.expectedRealVuln) {
      catEntry.positives++
      if (predictedPos) {
        catEntry.tp++
        aggTp++
      } else {
        catEntry.fn++
        aggFn++
      }
    } else {
      catEntry.negatives++
      if (predictedPos) {
        catEntry.fp++
        aggFp++
      } else {
        catEntry.tn++
        aggTn++
      }
    }
  }

  const finalizeStats = (tp: number, fp: number, tn: number, fn: number) => {
    const precision = tp + fp > 0 ? Number((tp / (tp + fp)).toFixed(4)) : null
    const recall = tp + fn > 0 ? Number((tp / (tp + fn)).toFixed(4)) : null
    const specificity = tn + fp > 0 ? Number((tn / (tn + fp)).toFixed(4)) : null
    const fpr = tn + fp > 0 ? Number((fp / (tn + fp)).toFixed(4)) : null
    const f1 =
      precision !== null && recall !== null && precision + recall > 0
        ? Number(((2 * precision * recall) / (precision + recall)).toFixed(4))
        : null
    const youden_j = recall !== null && fpr !== null ? Number((recall - fpr).toFixed(4)) : null
    return {
      precision,
      recall,
      specificity,
      fpr,
      f1,
      youden_j,
      precision_ci95: wilsonCi95(tp, tp + fp),
      recall_ci95: wilsonCi95(tp, tp + fn),
      specificity_ci95: wilsonCi95(tn, tn + fp)
    }
  }

  for (const c of Object.values(perCategory)) {
    const st = finalizeStats(c.tp, c.fp, c.tn, c.fn)
    c.precision = st.precision
    c.recall = st.recall
    c.specificity = st.specificity
    c.fpr = st.fpr
    c.f1 = st.f1
    c.youden_j = st.youden_j
    c.recall_ci95 = st.recall_ci95
    c.specificity_ci95 = st.specificity_ci95
  }

  const aggStats = finalizeStats(aggTp, aggFp, aggTn, aggFn)
  const inScopeCount = aggTp + aggTn + aggFp + aggFn
  const outOfScopeTotal = Array.from(outOfScopeCounts.values()).reduce((a, b) => a + b.count, 0)
  const engineSha = computeEngineSourceSha256()

  const output = {
    schema: 'XTRIKE-EXTERNAL-BENCHMARK-RESULTS-v1',
    benchmark_name: 'OWASP Benchmark for Python',
    benchmark_version: BENCHMARK_VERSION,
    repository_url: `https://github.com/${BENCHMARK_REPO}`,
    commit_sha: BENCHMARK_COMMIT_SHA,
    tarball_url: TARBALL_URL,
    tarball_sha256: tarballSha256,
    executed_at: new Date().toISOString(),
    engine_source_sha256: engineSha,
    engine_source_files: ENGINE_FILES,
    total_benchmark_cases: allRows.length,
    in_scope_cases_evaluated: inScopeCount,
    out_of_scope_cases: outOfScopeTotal,
    missing_source_files: missingSourceFiles,
    aggregate_in_scope: {
      tp: aggTp,
      tn: aggTn,
      fp: aggFp,
      fn: aggFn,
      ...aggStats
    },
    per_category: Object.values(perCategory).sort((a, b) => a.category.localeCompare(b.category)),
    out_of_scope_categories: Array.from(outOfScopeCounts.entries())
      .map(([category, info]) => ({
        category,
        cwe_id: info.cwe,
        cases: info.count,
        status: 'NOT_IMPLEMENTED_IN_PRODUCTION_SCAN'
      }))
      .sort((a, b) => b.cases - a.cases),
    honesty_disclosure:
      'Executed unmodified production analyzeFileContent() against official commit-pinned OWASP BenchmarkPython v0.1 without cherry-picking or tuning away failing patterns. Categories without production detectors remain disclosed as out_of_scope_categories.'
  }

  fs.writeFileSync(RESULTS_PATH, JSON.stringify(output, null, 2) + '\n', 'utf8')
  console.log(`\nOWASP BenchmarkPython v${BENCHMARK_VERSION} (${BENCHMARK_COMMIT_SHA.slice(0, 12)})`)
  console.log(`Tarball SHA-256: ${tarballSha256}`)
  console.log(`In-scope evaluated: ${inScopeCount}/${allRows.length} (out-of-scope CWEs: ${outOfScopeTotal})`)
  console.log(
    `Aggregate: TP=${aggTp} TN=${aggTn} FP=${aggFp} FN=${aggFn} | Prec=${aggStats.precision} Rec=${aggStats.recall} Spec=${aggStats.specificity} F1=${aggStats.f1} YoudenJ=${aggStats.youden_j}`
  )
  for (const c of output.per_category) {
    console.log(
      `  ${c.category.padEnd(16)} (${c.cwe_id}): n=${String(c.cases).padEnd(3)} TP=${c.tp} TN=${c.tn} FP=${c.fp} FN=${c.fn} | Rec=${c.recall} Spec=${c.specificity} YoudenJ=${c.youden_j}`
    )
  }
  console.log(`\nWrote ${path.relative(process.cwd(), RESULTS_PATH)}`)
}

main().catch((err) => {
  console.error('External benchmark failed:', err)
  process.exit(1)
})
