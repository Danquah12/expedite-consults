import fs from 'node:fs'
import { acquireRepoSourceFromTarGz, tarOptsForMode } from '../src/xtrikeRepoEngine.js'
const repos = ['digininja/DVWA','OWASP/crAPI','webpwnized/mutillidae','raesene/bWAPP','OWASP/SecurityShepherd','OWASP/NodeGoat','adeyosemanputra/pygoat','OWASP/railsgoat','stamparm/DSVW','adamdoupe/WackoPicko','OWASP/Benchmark','rapid7/hackazon','juice-shop/juice-shop','OWASP/WebGoat','OWASP/wrongsecrets','globocom/secDevLabs','SasanLabs/VulnerableApp','blabla1337/skf-labs','snoopysecurity/dvws','erev0s/VAmPI','appsecco/dvna','payatu/diva-android','dolevf/Black-Hat-GraphQL','rootxjs/grpc-goat','interference-security/DVWS','dolevf/Damn-Vulnerable-GraphQL-Application','sectooladdict/wavsep','google/security-testbeds']
const out: any[] = []
async function one(full: string) {
  const [owner, repo] = full.split('/')
  const t0 = Date.now()
  let ref = 'HEAD'
  try {
    const meta: any = await (await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers: { 'User-Agent': 'trepath-rescan', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) } })).json()
    ref = meta.default_branch || 'HEAD'
    const r = await acquireRepoSourceFromTarGz(owner, repo, ref, { repositoryUrl: `https://github.com/${full}`, commitSha: ref, xtrikeJobId: 'RESCAN' }, { ...tarOptsForMode('deep'), maxFindingsPerRepo: 5000 })
    const pend = Math.max(0, r.eligibleFilesDiscovered - r.filesAnalyzed.length - r.filesFailed.length)
    const full_ = r.archiveComplete && r.filesFailed.length === 0 && r.unsupportedSecurityRelevantCount === 0 && pend === 0
    const dfJava = r.findings.filter((f: any) => /^XTRIKE-DF/.test(f.rule_id) && /\.java$/.test(f.file_path)).length
    const row = { repo: full, ref, walked: r.totalFilesWalked, eligible: r.eligibleFilesDiscovered, analyzed: r.filesAnalyzed.length, pending: pend, failed: r.filesFailed.length, unsupported: r.unsupportedSecurityRelevantCount, complete: r.archiveComplete, stop: r.stopReason, state: r.totalFilesWalked === 0 ? 'ACQUISITION_FAILED' : full_ ? 'FULL' : 'PARTIAL', findings: r.findings.length, df_java: dfJava, xfile: r.crossFile ? `${r.crossFile.participants}/${r.crossFile.findings_count}` : '-', sbom: r.supplyChain ? `${r.supplyChain.components_count}c/${r.supplyChain.advisories_count}a/${r.supplyChain.osv ? (r.supplyChain.osv.ok ? 'osv-ok' : 'osv-FAIL') : 'osv-off'}` : '-', java: r.javaProject ? `${r.javaProject.files_reanalyzed}/${r.javaProject.java_files}` : '-', ms: Date.now() - t0, rss: r.telemetry.peak_rss_mb, unsupported_samples: r.unsupportedSecurityRelevantSamples.slice(0, 3) }
    out.push(row); console.log(JSON.stringify(row))
  } catch (e: any) { const row = { repo: full, error: String(e?.message || e).slice(0, 120), ms: Date.now() - t0 }; out.push(row); console.log(JSON.stringify(row)) }
}
const q = [...repos]
await Promise.all([0, 1, 2].map(async () => { while (q.length) await one(q.shift()!) }))
fs.mkdirSync('scratch-java', { recursive: true })
fs.writeFileSync('scratch-java/rescan.json', JSON.stringify(out, null, 1))
console.log('DONE', out.length)
