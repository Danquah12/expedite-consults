import fs from 'node:fs'
import { analyzeJavaDataflow } from '../src/javaDataflow.js'
for (const f of process.argv.slice(2)) {
  const code = fs.readFileSync(`scratch-java/cases/${f}.java`, 'utf8')
  const r = analyzeJavaDataflow(f + '.java', code)
  console.log(f, r.findings.map(x => `${x.cwe_id}@${x.line_number}(${x.finding_class})`).join(', '), '| clean:', [...r.suppressedSinkLines].join(','))
}
