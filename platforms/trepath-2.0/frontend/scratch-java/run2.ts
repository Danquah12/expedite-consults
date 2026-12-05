import fs from 'node:fs'
import { analyzeFileContent } from '../src/xtrikeRepoEngine.js'
import { buildJavaProjectIndex } from '../src/javaDataflow.js'
const helpers = fs.readdirSync('scratch-java/helpers').map(f => ({ path: f, content: fs.readFileSync('scratch-java/helpers/' + f, 'utf8') }))
const javaIndex = buildJavaProjectIndex(helpers)
const projectProperties = { cryptoAlg1: 'DES/ECB/PKCS5Padding', cryptoAlg2: 'AES/CCM/NoPadding', hashAlg1: 'MD5', hashAlg2: 'SHA-256' }
for (const f of process.argv.slice(2)) {
  const code = fs.readFileSync(`scratch-java/cases/${f}.java`, 'utf8')
  const r = analyzeFileContent(f + '.java', code, { repositoryUrl: 'x', commitSha: 'y', xtrikeJobId: 'z', projectProperties, javaIndex })
  console.log(f, r.map((x: any) => `${x.rule_id}/${x.cwe_id}@${x.line_number}`).join(', '))
}
