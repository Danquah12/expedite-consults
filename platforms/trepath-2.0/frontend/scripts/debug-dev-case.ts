import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { analyzeFileContent } from '../src/xtrikeRepoEngine.js'
import { loadBenchmarkPython, splitOf } from './lib/benchmarkPython.js'

// DEV-ONLY debug helper: refuses to load held-out cases.
const here = path.dirname(fileURLToPath(import.meta.url))
const { files } = await loadBenchmarkPython(path.resolve(here, '../../../../.benchmark-cache'))
for (const name of process.argv.slice(2)) {
  if (splitOf(name) !== 'development') {
    console.log(`${name}: REFUSED (held-out case)`)
    continue
  }
  const code = files.get(`testcode/${name}.py`)!
  const sup: any[] = []
  const f = analyzeFileContent(`testcode/${name}.py`, code, { onSemanticSuppression: (r) => sup.push(r) })
  console.log(`--- ${name}`)
  for (const x of f) console.log(`  FINDING ${x.cwe_id} ${x.rule_id} L${x.line_number} ${x.finding_class} | ${x.source_to_sink_trace.slice(0, 200)}`)
  for (const s of sup) console.log(`  SUPPRESSED ${s.rule_id} L${s.line_number} ${s.reason}`)
}
