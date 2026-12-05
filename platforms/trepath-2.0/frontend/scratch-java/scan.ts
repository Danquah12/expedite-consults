import { acquireRepoSourceFromTarGz, tarOptsForMode } from '../src/xtrikeRepoEngine.js'
const [owner, repo, ref] = process.argv.slice(2)
const t0 = Date.now()
const r = await acquireRepoSourceFromTarGz(owner, repo, ref, { repositoryUrl: `https://github.com/${owner}/${repo}`, commitSha: ref, xtrikeJobId: 'JAVA-SCAN' }, { ...tarOptsForMode('deep'), osv: false, maxFindingsPerRepo: 5000 })
console.log(owner + '/' + repo, 'walked', r.totalFilesWalked, 'eligible', r.eligibleFilesDiscovered, 'analyzed', r.filesAnalyzed.length, 'stop', r.stopReason, 'ms', Date.now() - t0)
console.log('java_project', JSON.stringify(r.javaProject))
const by: Record<string, number> = {}
for (const f of r.findings) by[`${f.rule_id}/${f.cwe_id}/${(f as any).finding_class}`] = (by[`${f.rule_id}/${f.cwe_id}/${(f as any).finding_class}`] ?? 0) + 1
console.log(JSON.stringify(by))
const df = r.findings.filter((f: any) => /^XTRIKE-DF/.test(f.rule_id) && /\.java$/.test(f.file_path)).slice(0, 6)
for (const f of df) console.log('-', f.file_path + ':' + f.line_number, f.cwe_id, '|', f.evidence_line, '|', (f as any).source_to_sink_trace.slice(0, 200))
