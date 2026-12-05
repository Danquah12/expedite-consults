import { acquireRepoSourceFromTarGz, tarOptsForMode } from '../src/xtrikeRepoEngine.js'

const owner = process.argv[2] || 'pallets', repo = process.argv[3] || 'markupsafe', ref = process.argv[4] || 'main'
const ctx = { repositoryUrl: `https://github.com/${owner}/${repo}`, commitSha: ref, xtrikeJobId: 'resume-test' }
const base = { ...tarOptsForMode('deep'), resumable: true }
let pass = 0, fail = 0
const t = (n: string, ok: boolean, e = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${ok ? '' : e}`) }

const full = await acquireRepoSourceFromTarGz(owner, repo, ref, ctx, base)
t('full run completes', full.archiveComplete && full.stopReason === 'COMPLETE', full.stopReason)
console.log(`full: eligible=${full.eligibleFilesDiscovered} analyzed=${full.filesAnalyzed.length} findings=${full.findings.length}`)

const budget = Math.max(2, Math.floor(full.eligibleFilesDiscovered / 3))
let cursor = 0, slices = 0
const files: string[] = [], keys = new Set<string>()
let py: any[] = [], locks: any[] = [], last: any = null
for (;;) {
  const r = await acquireRepoSourceFromTarGz(owner, repo, ref, ctx, { ...base, skipEligible: cursor, eligibleBudget: budget, preloaded: { py, locks } })
  slices++; console.log(r.filesAnalyzed.join(','), r.filesFailed.length); console.log('slice', slices, 'skip', cursor, 'analyzed', r.filesAnalyzed.length, r.stopReason, r.nextCursor, r.eligibleFilesDiscovered, r.archiveComplete)
  files.push(...r.filesAnalyzed)
  for (const f of r.findings) keys.add(f.evidence_sha256)
  last = r
  if (r.stopReason !== 'SLICE_BUDGET' || r.nextCursor === null) break
  t(`slice ${slices} is partial and checkpointed`, !!r.checkpoint && !r.archiveComplete)
  cursor = r.nextCursor
  py = r.checkpoint!.py
  locks = r.checkpoint!.locks
  if (slices > 20) break
}
t('sliced run needed >1 slice', slices > 1, String(slices))
t('final slice reports complete archive', last.archiveComplete && last.eligibleFilesDiscovered === full.eligibleFilesDiscovered)
t('no file analyzed twice', new Set(files).size === files.length)
t('sliced file set == full file set', files.length === full.filesAnalyzed.length && files.every((f) => full.filesAnalyzed.includes(f)), `${files.length} vs ${full.filesAnalyzed.length}`)
const fullKeys = new Set(full.findings.map((f) => f.evidence_sha256))
const missing = [...fullKeys].filter((k) => !keys.has(k)).length
t('every full-run finding appears in the sliced run', missing === 0, `missing=${missing} full=${fullKeys.size} sliced=${keys.size}`)
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
