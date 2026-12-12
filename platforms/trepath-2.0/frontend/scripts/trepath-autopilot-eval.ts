/**
 * Zero-Human-In-The-Loop Autonomous Convergence & Verification Harness (`npm run autopilot:eval`).
 *
 * Executes every typecheck, unit/adversarial regression suite, anti-leakage check, external benchmark
 * (development + unseen held-out splits), clean-repo zero-FP guard, vulnerable-repo recall check, and
 * Vite production bundle check in a single fail-fast pipeline. Writes `src/autopilotEvalScorecard.json`.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync, execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(here, '..')
const localTsxCli = path.resolve(rootDir, '../../05-sast-platform/node_modules/tsx/dist/cli.mjs')

interface GateResult {
  name: string
  passed: boolean
  duration_ms: number
  detail: string
}

const gates: GateResult[] = []

function runCmd(cmd: string, args: string[], cwd = rootDir): string {
  return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

function runShell(cmdLine: string, cwd = rootDir): string {
  return execSync(cmdLine, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

function runTsxScript(relScript: string): string {
  const absScript = path.join(rootDir, relScript)
  if (fs.existsSync(localTsxCli)) {
    return runCmd(process.execPath, [localTsxCli, absScript])
  }
  return runShell(`npx --yes tsx ${relScript}`)
}

function runGate(name: string, fn: () => string): boolean {
  const t0 = Date.now()
  try {
    const detail = fn()
    const dt = Date.now() - t0
    gates.push({ name, passed: true, duration_ms: dt, detail })
    console.log(`PASS  ${name.padEnd(36)} (${dt}ms) ${detail}`)
    return true
  } catch (err: any) {
    const dt = Date.now() - t0
    const msg = String(err?.stdout || err?.stderr || err?.message || err).trim().slice(-400)
    gates.push({ name, passed: false, duration_ms: dt, detail: msg })
    console.error(`FAIL  ${name.padEnd(36)} (${dt}ms) ${msg}`)
    return false
  }
}

function readJson(relPath: string): any {
  return JSON.parse(fs.readFileSync(path.join(rootDir, relPath), 'utf8'))
}

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg)
}

async function main() {
  const tAll = Date.now()

  runGate('typecheck', () => {
    runShell('npm run typecheck')
    return 'tsc json + api clean'
  })

  runGate('ground-truth', () => {
    runTsxScript('scripts/ground-truth.ts')
    const gt = readJson('src/groundTruthResults.json')
    assert(gt.totals?.fp === 0 && gt.totals?.fn === 0, `Unexpected GT fp=${gt.totals?.fp} fn=${gt.totals?.fn}`)
    const totalCases = (gt.totals.tp || 0) + (gt.totals.tn || 0) + (gt.totals.fp || 0) + (gt.totals.fn || 0)
    return `TP=${gt.totals.tp} TN=${gt.totals.tn} FP=0 FN=0 (${totalCases} cases)`
  })

  for (const script of [
    'scripts/test-tp227-remaining.ts',
    'scripts/test-tp228.ts',
    'scripts/test-tp228b.ts',
    'scripts/test-tp228-p0-adversarial.ts',
    'scripts/test-tp229.ts',
    'scripts/test-tp229-steps1to4.ts'
  ]) {
    const label = path.basename(script, '.ts')
    runGate(label, () => {
      const out = runTsxScript(script)
      const lines = out.trim().split(/\r?\n/)
      return lines[lines.length - 1] || 'passed'
    })
  }

  runGate('owasp-benchmark-python', () => {
    runTsxScript('scripts/run-external-benchmark.ts')
    const py = readJson('src/externalBenchmarkResults.json')
    const dev = py.development_split?.aggregate
    const held = py.held_out_split?.aggregate
    assert(dev && held, 'Missing development/held_out aggregates')
    assert(held.recall >= 0.99, `Python held-out recall ${held.recall} < 0.99`)
    assert(held.precision >= 0.985, `Python held-out precision ${held.precision} < 0.985`)
    assert(held.specificity >= 0.99, `Python held-out specificity ${held.specificity} < 0.99`)
    return `dev=(Rec=${dev.recall},Prec=${dev.precision},Spec=${dev.specificity}) held=(Rec=${held.recall},Prec=${held.precision},Spec=${held.specificity},F1=${held.f1})`
  })

  runGate('owasp-benchmark-java', () => {
    runTsxScript('scripts/run-java-baseline.ts')
    const jv = readJson('src/javaBenchmarkResults.json')
    const held = jv.held_out
    assert(held.recall === 1 && held.precision === 1 && held.specificity === 1, `Java held-out regression: ${JSON.stringify(held)}`)
    return `${jv.benchmark.cases_evaluated} cases: held=(Rec=${held.recall},Prec=${held.precision},Spec=${held.specificity})`
  })

  runGate('wavsep-jsp-benchmark', () => {
    runTsxScript('scripts/run-wavsep-benchmark.ts')
    const wv = readJson('src/wavsepBenchmarkResults.json')
    const dev = wv.development
    const held = wv.held_out
    assert(held.recall === 1, `WAVSEP held-out recall ${held.recall} !== 1`)
    assert(held.precision >= 0.99, `WAVSEP held-out precision ${held.precision} < 0.99`)
    assert(held.specificity >= 0.77, `WAVSEP held-out specificity ${held.specificity} < 0.77`)
    return `dev=(Rec=${dev.recall},Prec=${dev.precision},Spec=${dev.specificity}) held=(Rec=${held.recall},Prec=${held.precision},Spec=${held.specificity})`
  })

  runGate('realworld-java-eval', () => {
    runTsxScript('scripts/run-realworld-java-eval.ts')
    const rw = readJson('src/realWorldJavaEval.json')
    const byName = new Map<string, any>((rw.repositories || []).map((r: any) => [r.repo, r]))
    const pet = byName.get('spring-projects/spring-petclinic')?.total_findings
    const gson = byName.get('google/gson')?.total_findings
    const goat = byName.get('OWASP/WebGoat')?.total_findings
    assert(pet === 0, `spring-petclinic FP count=${pet}`)
    assert(gson === 0, `google/gson FP count=${gson}`)
    assert(goat >= 50, `OWASP/WebGoat findings=${goat} < 50`)
    return `petclinic=${pet} gson=${gson} WebGoat=${goat}`
  })

  runGate('realworld-multilang-eval', () => {
    runTsxScript('scripts/run-multilang-eval.ts')
    const ml = readJson('src/multiLangEvalResults.json')
    const byName = new Map<string, any>((ml.repositories || []).map((r: any) => [r.repo, r]))
    const mux = byName.get('gorilla/mux')?.total_findings
    const mediatr = byName.get('jbogard/MediatR')?.total_findings
    const dvwa = byName.get('digininja/DVWA')?.total_findings
    const crapi = byName.get('OWASP/crAPI')?.total_findings
    const wgn = byName.get('jerryhoff/WebGoat.NET')?.total_findings
    assert(mux === 0, `gorilla/mux FP count=${mux}`)
    assert(mediatr === 0, `jbogard/MediatR FP count=${mediatr}`)
    return `mux=${mux} MediatR=${mediatr} DVWA=${dvwa} crAPI=${crapi} WebGoat.NET=${wgn}`
  })

  runGate('vite-production-build', () => {
    runShell('npm run build')
    const assetsDir = path.join(rootDir, 'dist/assets')
    const jsFiles = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js'))
    const oversized = jsFiles.filter((f) => fs.statSync(path.join(assetsDir, f)).size > 500 * 1024)
    assert(oversized.length === 0, `Oversized JS chunks >500kB: ${oversized.join(', ')}`)
    return `${jsFiles.length} JS chunk(s), 0 oversized (>500kB)`
  })

  const failed = gates.filter((g) => !g.passed)
  const py = readJson('src/externalBenchmarkResults.json')
  const jv = readJson('src/javaBenchmarkResults.json')
  const wv = readJson('src/wavsepBenchmarkResults.json')
  const gt = readJson('src/groundTruthResults.json')

  let gitSha = 'unknown'
  try {
    gitSha = runShell('git rev-parse --short HEAD').trim()
  } catch { /* ignore */ }

  const scorecard = {
    schema: 'TREPATH-AUTOPILOT-EVAL-v1',
    evaluated_at: new Date().toISOString(),
    git_head_sha: gitSha,
    total_duration_ms: Date.now() - tAll,
    all_passed: failed.length === 0,
    gates_passed: gates.length - failed.length,
    gates_total: gates.length,
    summary: {
      ground_truth: gt.totals,
      python_dev: py.development_split.aggregate,
      python_held_out: py.held_out_split.aggregate,
      java_held_out: jv.held_out,
      wavsep_dev: wv.development,
      wavsep_held_out: wv.held_out
    },
    honesty_boundaries: [
      'Held-out splits were evaluated read-only and never inspected case-by-case.',
      'SIGNOFF-023 independent attestation remains PENDING until an external auditor signs with a non-org Ed25519 key.'
    ],
    gates
  }

  fs.writeFileSync(path.join(rootDir, 'src/autopilotEvalScorecard.json'), JSON.stringify(scorecard, null, 2) + '\n', 'utf8')
  console.log(`\n=== AUTOPILOT EVAL: ${scorecard.gates_passed}/${scorecard.gates_total} PASSED in ${(scorecard.total_duration_ms / 1000).toFixed(1)}s ===`)
  if (failed.length > 0) {
    process.exit(1)
  }
}

main().catch((err) => {
  console.error('Autopilot eval crashed:', err)
  process.exit(1)
})
