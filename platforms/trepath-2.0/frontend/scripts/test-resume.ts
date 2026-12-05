import { acquireRepoSourceFromTarGz, tarOptsForMode } from '../src/xtrikeRepoEngine.js'

const owner = process.argv[2] || 'pallets', repo = process.argv[3] || 'markupsafe', ref = process.argv[4] || 'main'
const ctx = { repositoryUrl: `https://github.com/${owner}/${repo}`, commitSha: ref, xtrikeJobId: 'resume-test' }
const base = { ...tarOptsForMode('deep'), resumable: true, osv: false }
let pass = 0, fail = 0
const t = (n: string, ok: boolean, e = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${ok ? '' : e}`) }

const full = await acquireRepoSourceFromTarGz(owner, repo, ref, ctx, base)
t('full run completes', full.archiveComplete && full.stopReason === 'COMPLETE', full.stopReason)
console.log(`full: eligible=${full.eligibleFilesDiscovered} analyzed=${full.filesAnalyzed.length} findings=${full.findings.length}`)

const budget = Math.max(2, Math.floor(full.eligibleFilesDiscovered / 3))
let cursor = 0, slices = 0
const files: string[] = [], byFile = new Map<string, Set<string>>()
const addF = (f: any) => { if (!byFile.has(f.file_path)) byFile.set(f.file_path, new Set()); byFile.get(f.file_path)!.add(f.evidence_sha256) }
let py: any[] = [], locks: any[] = [], java: any[] = [], props: any[] = [], last: any = null
for (;;) {
  const r = await acquireRepoSourceFromTarGz(owner, repo, ref, ctx, { ...base, skipEligible: cursor, eligibleBudget: budget, preloaded: { py, locks, java, props } })
  slices++; 
  files.push(...r.filesAnalyzed)
  for (const f of r.findings) addF(f)
  // files from earlier slices whose findings changed once the whole Java project was visible: replace, as resume does
  for (const u of r.crossSliceUpdates ?? []) { byFile.set(u.path, new Set()); for (const f of u.findings) addF(f) }
  last = r
  if (r.stopReason !== 'SLICE_BUDGET' || r.nextCursor === null) break
  t(`slice ${slices} is partial and checkpointed`, !!r.checkpoint && !r.archiveComplete)
  cursor = r.nextCursor
  py = r.checkpoint!.py
  locks = r.checkpoint!.locks
  java = r.checkpoint!.java ?? []
  props = r.checkpoint!.props ?? []
  if (slices > 20) break
}
t('sliced run needed >1 slice', slices > 1, String(slices))
t('final slice reports complete archive', last.archiveComplete && last.eligibleFilesDiscovered === full.eligibleFilesDiscovered)
t('no file analyzed twice', new Set(files).size === files.length)
t('sliced file set == full file set', files.length === full.filesAnalyzed.length && files.every((f) => full.filesAnalyzed.includes(f)), `${files.length} vs ${full.filesAnalyzed.length}`)
const fullKeys = new Set(full.findings.map((f) => f.evidence_sha256))
const keys = new Set<string>([...byFile.values()].flatMap((s) => [...s]))
const missing = [...fullKeys].filter((k) => !keys.has(k)).length
const extra = [...keys].filter((k) => !fullKeys.has(k)).length
t('no findings invented by slicing', extra === 0, `extra=${extra}`)
t('every full-run finding appears in the sliced run (cross-slice updates applied)', missing === 0, `missing=${missing} full=${fullKeys.size} sliced=${keys.size}`)
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
