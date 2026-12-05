/**
 * TP228 — Real-world Java evaluation (expected-clean reference repos vs deliberately vulnerable OWASP WebGoat).
 *
 * Unlike synthetic OWASP BenchmarkJava (where every test case has a ground-truth label), these real-world projects do
 * NOT have line-level ground-truth labels. We report them honestly to measure:
 *   - false-alarm rate on expected-clean reference Java code (`spring-petclinic`, `google/gson`), and
 *   - realistic finding breakdown (by CWE and finding_class) on a real Spring vulnerable app (`OWASP/WebGoat`).
 *
 * Tarballs are cached under `../../../../.benchmark-cache/` keyed by exact commit SHA for deterministic offline reruns.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { analyzeFileContent, classifyFileDisposition } from '../src/xtrikeRepoEngine.js'
import { buildJavaProjectIndex } from '../src/javaDataflow.js'

const TARGETS = [
  { repo: 'spring-projects/spring-petclinic', commit_sha: '1a87d2987d2cb7bd4247859db286b068cad1c40c', role: 'EXPECTED_CLEAN_SPRING_REFERENCE' },
  { repo: 'google/gson', commit_sha: '33f760fa9e8de65ea0baebd017bb16074025f9b5', role: 'EXPECTED_CLEAN_PURE_JAVA_LIBRARY' },
  { repo: 'OWASP/WebGoat', commit_sha: '5900119921433ecacbb02acde5ef0f2186d2626f', role: 'DELIBERATELY_VULNERABLE_SPRING_APP' }
] as const

const here = path.dirname(fileURLToPath(import.meta.url))
const cacheDir = path.resolve(here, '../../../../.benchmark-cache')
fs.mkdirSync(cacheDir, { recursive: true })

async function loadTar(repo: string, sha: string): Promise<{ buf: Buffer; tarballSha256: string }> {
  const safeName = `${repo.replace(/\//g, '-')}-${sha}.tar.gz`
  const cachePath = path.join(cacheDir, safeName)
  let buf: Buffer
  if (fs.existsSync(cachePath)) {
    buf = fs.readFileSync(cachePath)
  } else {
    const url = `https://codeload.github.com/${repo}/tar.gz/${sha}`
    const r = await fetch(url, { headers: { 'User-Agent': 'TrePath-RealWorld-Java-Eval' } })
    if (!r.ok) throw new Error(`HTTP ${r.status} fetching ${url}`)
    buf = Buffer.from(await r.arrayBuffer())
    fs.writeFileSync(cachePath, buf)
  }
  return { buf, tarballSha256: crypto.createHash('sha256').update(buf).digest('hex') }
}

function extractRepoEntries(tarGzBuf: Buffer) {
  const tar = zlib.gunzipSync(tarGzBuf)
  const files = new Map<string, string>()
  let off = 0
  let pax: string | null = null
  let longName: string | null = null
  let entriesWalked = 0
  while (off + 512 <= tar.length) {
    const h = tar.subarray(off, off + 512)
    if (h.every((b) => b === 0)) break
    const str = (a: number, b: number) => h.subarray(a, b).toString('utf8').replace(/\0.*$/, '')
    const size = parseInt(str(124, 136).trim() || '0', 8) || 0
    const type = String.fromCharCode(h[156] || 48)
    const start = off + 512
    const pre = str(345, 500)
    let name = pre ? `${pre}/${str(0, 100)}` : str(0, 100)
    if (longName) { name = longName; longName = null } else if (pax) { name = pax; pax = null }
    if (type === 'x') {
      const m = tar.subarray(start, start + size).toString('utf8').match(/\d+ path=([^\n]+)\n/)
      pax = m ? m[1] : null
    } else if (type === 'L') {
      longName = tar.subarray(start, start + size).toString('utf8').replace(/\0.*$/, '')
    } else if (type === '0' || type === '\0') {
      const clean = name.replace(/^[^/]+\//, '')
      if (clean && !clean.endsWith('/')) {
        entriesWalked++
        if (size > 0 && size <= 4 * 1024 * 1024) {
          files.set(clean, tar.subarray(start, start + size).toString('utf8'))
        }
      }
    }
    off = start + Math.ceil(size / 512) * 512
  }
  return { files, entriesWalked }
}

const reposOut: any[] = []
for (const tgt of TARGETS) {
  const { buf, tarballSha256 } = await loadTar(tgt.repo, tgt.commit_sha)
  const { files, entriesWalked } = extractRepoEntries(buf)
  const props: Record<string, string> = {}
  const javaFiles: Array<{ path: string; content: string }> = []
  const eligible: Array<{ path: string; content: string }> = []
  for (const [p, content] of files) {
    if (/\.properties$/i.test(p)) {
      for (const ln of content.split(/\r?\n/)) {
        const m = /^\s*([\w.\-]+)\s*[=:]\s*(.*?)\s*$/.exec(ln)
        if (m && !/^\s*[#!]/.test(ln)) props[m[1]] = m[2]
      }
    }
    const disp = classifyFileDisposition(p)
    if (disp === 'ANALYZABLE_SOURCE' || disp === 'MANIFEST') {
      eligible.push({ path: p, content })
      if (/\.java$/i.test(p)) javaFiles.push({ path: p, content })
    }
  }
  const javaIndex = buildJavaProjectIndex(javaFiles)
  const allFindings: any[] = []
  for (const ef of eligible) {
    const fs_ = analyzeFileContent(ef.path, ef.content, {
      repositoryUrl: `https://github.com/${tgt.repo}`,
      commitSha: tgt.commit_sha,
      xtrikeJobId: `RW-JAVA-${tgt.repo.split('/')[1].toUpperCase()}`,
      projectProperties: props,
      javaIndex
    })
    allFindings.push(...fs_)
  }
  const byCwe: Record<string, number> = {}
  const byClass: Record<string, number> = {}
  const javaDfCwe: Record<string, number> = {}
  for (const f of allFindings) {
    byCwe[f.cwe_id] = (byCwe[f.cwe_id] ?? 0) + 1
    const fc = f.finding_class || 'UNCLASSIFIED'
    byClass[fc] = (byClass[fc] ?? 0) + 1
    if (/^XTRIKE-DF/.test(f.rule_id) && /\.java$/i.test(f.file_path)) {
      javaDfCwe[f.cwe_id] = (javaDfCwe[f.cwe_id] ?? 0) + 1
    }
  }
  const row = {
    repo: tgt.repo,
    commit_sha: tgt.commit_sha,
    tarball_sha256: tarballSha256,
    role: tgt.role,
    archive_entries_walked: entriesWalked,
    eligible_files_analyzed: eligible.length,
    java_files_analyzed: javaFiles.length,
    classes_indexed: javaIndex.classes.size,
    property_keys: Object.keys(props).length,
    total_findings: allFindings.length,
    findings_by_cwe: byCwe,
    findings_by_class: byClass,
    java_dataflow_findings_by_cwe: javaDfCwe,
    sample_java_findings: allFindings
      .filter((f) => /\.java$/i.test(f.file_path))
      .slice(0, 8)
      .map((f) => ({ file_path: f.file_path, line: f.line_number, rule_id: f.rule_id, cwe_id: f.cwe_id, finding_class: f.finding_class }))
  }
  reposOut.push(row)
  console.log(`${tgt.repo}: walked=${row.archive_entries_walked} eligible=${row.eligible_files_analyzed} java=${row.java_files_analyzed} findings=${row.total_findings} by_class=${JSON.stringify(byClass)} java_df=${JSON.stringify(javaDfCwe)}`)
}

const out = {
  schema: 'XTRIKE-REALWORLD-JAVA-EVAL-v1',
  honesty_note:
    'These real-world Java repositories do NOT have per-line ground-truth vulnerability labels; this measurement is NOT a precision/recall ground-truth benchmark. Expected-clean reference repositories test false-alarm control on idiomatic production code, while OWASP WebGoat shows realistic finding breakdowns across Java and JS files.',
  evaluated_at: new Date().toISOString(),
  repositories: reposOut
}
fs.writeFileSync(path.resolve(here, '../src/realWorldJavaEval.json'), JSON.stringify(out, null, 2))
