/**
 * TP228 — Multi-Language Real-World Evaluation (`js_ts`, `php`, `go`, `csharp`).
 *
 * Evaluates expected-clean reference libraries (`gorilla/mux` in Go, `jbogard/MediatR` in C#)
 * alongside intentionally vulnerable applications (`OWASP/NodeGoat`, `digininja/DVWA`,
 * `OWASP/crAPI`, `jerryhoff/WebGoat.NET`) using exact commit-pinned GitHub tarballs cached under
 * `../../../../.benchmark-cache/`.
 *
 * Runs BOTH per-file `analyzeFileContent()` and whole-project cross-file passes (`analyzeJsTsProject`,
 * `analyzePhpProject`, `analyzeGoProject`, `analyzeCSharpProject`) with an explicit honesty boundary:
 * real-world repos do NOT carry line-level ground-truth labels, so this measures false-alarm control on
 * idiomatic production libraries and realistic CWE / `finding_class` / cross-file breakdowns on vulnerable apps.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { analyzeFileContent, classifyFileDisposition } from '../src/xtrikeRepoEngine.js'
import { analyzeJsTsProject, analyzePhpProject } from '../src/dataflowEngine.js'
import { analyzeGoProject } from '../src/goDataflow.js'
import { analyzeCSharpProject } from '../src/csharpDataflow.js'
import { buildJavaProjectIndex } from '../src/javaDataflow.js'

const TARGETS = [
  { repo: 'OWASP/NodeGoat', commit_sha: 'c5cb68a7084e4ae7dcc60e6a98768720a81841e8', primary_lang: 'js_ts', role: 'INTENTIONALLY_VULNERABLE_APP' },
  { repo: 'digininja/DVWA', commit_sha: '502ac150ce37c20ca6e04cab7c5ca959f315f2d0', primary_lang: 'php', role: 'INTENTIONALLY_VULNERABLE_APP' },
  { repo: 'gorilla/mux', commit_sha: 'db9d1d0073d27a0a2d9a8c1bc52aa0af4374d265', primary_lang: 'go', role: 'EXPECTED_CLEAN_REFERENCE' },
  { repo: 'OWASP/crAPI', commit_sha: 'b5fc307f3e5f875809b095b771108ef342a33724', primary_lang: 'go', role: 'INTENTIONALLY_VULNERABLE_APP' },
  { repo: 'jbogard/MediatR', commit_sha: '1fad4c7a35c8dd4e733a0f8d43e28eddc1aa5f5b', primary_lang: 'csharp', role: 'EXPECTED_CLEAN_REFERENCE' },
  { repo: 'jerryhoff/WebGoat.NET', commit_sha: '1c6cab19f9029673cd98ba8624bf9cc91d04bae9', primary_lang: 'csharp', role: 'INTENTIONALLY_VULNERABLE_APP' }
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
    const r = await fetch(url, { headers: { 'User-Agent': 'TrePath-MultiLang-Eval' } })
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

  const eligible: Array<{ path: string; content: string }> = []
  const jsFiles: Array<{ path: string; content: string }> = []
  const phpFiles: Array<{ path: string; content: string }> = []
  const goFiles: Array<{ path: string; content: string }> = []
  const csFiles: Array<{ path: string; content: string }> = []
  const javaFiles: Array<{ path: string; content: string }> = []
  const byLangCounts: Record<string, number> = { js_ts: 0, php: 0, go: 0, csharp: 0, python: 0, java: 0 }

  for (const [p, content] of files) {
    const disp = classifyFileDisposition(p)
    if (disp !== 'ANALYZABLE_SOURCE' && disp !== 'MANIFEST') continue
    eligible.push({ path: p, content })
    if (/\.(js|jsx|ts|tsx|mjs|cjs)$/i.test(p) && !p.endsWith('.d.ts')) {
      jsFiles.push({ path: p, content })
      byLangCounts.js_ts++
    } else if (/\.php$/i.test(p)) {
      phpFiles.push({ path: p, content })
      byLangCounts.php++
    } else if ((/\.go$/i.test(p) && !/_test\.go$/i.test(p)) || /(?:^|\/)go\.mod$/i.test(p)) {
      goFiles.push({ path: p, content })
      if (/\.go$/i.test(p)) byLangCounts.go++
    } else if (/\.cs$/i.test(p)) {
      csFiles.push({ path: p, content })
      byLangCounts.csharp++
    } else if (/\.py$/i.test(p)) {
      byLangCounts.python++
    } else if (/\.java$/i.test(p)) {
      javaFiles.push({ path: p, content })
      byLangCounts.java++
    }
  }

  const javaIndex = buildJavaProjectIndex(javaFiles)
  const allFindings: any[] = []
  for (const ef of eligible) {
    const res = analyzeFileContent(ef.path, ef.content, {
      repositoryUrl: `https://github.com/${tgt.repo}`,
      commitSha: tgt.commit_sha,
      xtrikeJobId: `ML-EVAL-${tgt.repo.split('/')[1].toUpperCase()}`,
      javaIndex
    })
    allFindings.push(...res)
  }

  const sumXf = (xf: ReturnType<typeof analyzeGoProject>) => {
    let total = 0
    for (const arr of xf.findings.values()) total += arr.length
    return {
      participants: xf.participants,
      rounds: xf.rounds,
      exported_functions: xf.exported_functions,
      xfile_findings: total,
      skipped_reason: xf.skipped_reason
    }
  }

  const crossFile = {
    js_ts: sumXf(analyzeJsTsProject(jsFiles)),
    php: sumXf(analyzePhpProject(phpFiles)),
    go: sumXf(analyzeGoProject(goFiles)),
    csharp: sumXf(analyzeCSharpProject(csFiles))
  }

  const byCwe: Record<string, number> = {}
  const byClass: Record<string, number> = {}
  for (const f of allFindings) {
    byCwe[f.cwe_id] = (byCwe[f.cwe_id] ?? 0) + 1
    const fc = f.finding_class || 'UNCLASSIFIED'
    byClass[fc] = (byClass[fc] ?? 0) + 1
  }

  const row = {
    repo: tgt.repo,
    commit_sha: tgt.commit_sha,
    tarball_sha256: tarballSha256,
    primary_language: tgt.primary_lang,
    role: tgt.role,
    archive_entries_walked: entriesWalked,
    eligible_files_analyzed: eligible.length,
    files_by_language: byLangCounts,
    total_findings: allFindings.length,
    findings_by_cwe: byCwe,
    findings_by_class: byClass,
    cross_file: crossFile,
    sample_findings: allFindings.slice(0, 12).map((f) => ({
      file_path: f.file_path,
      line: f.line_number,
      rule_id: f.rule_id,
      cwe_id: f.cwe_id,
      finding_class: f.finding_class,
      evidence_line: f.evidence_line
    }))
  }
  reposOut.push(row)
  console.log(
    `${tgt.repo} (${tgt.primary_lang}/${tgt.role}): eligible=${row.eligible_files_analyzed} findings=${row.total_findings} by_class=${JSON.stringify(byClass)} xfile=${JSON.stringify(crossFile)}`
  )
}

const out = {
  schema: 'XTRIKE-MULTILANG-REALWORLD-EVAL-v1',
  honesty_note:
    'Real-world repositories do NOT have per-line ground-truth vulnerability labels. Expected-clean reference libraries (`gorilla/mux`, `jbogard/MediatR`) test false-positive discipline on production Go and C# code; intentionally vulnerable repos (`OWASP/NodeGoat`, `digininja/DVWA`, `OWASP/crAPI`, `jerryhoff/WebGoat.NET`) show real-world per-file and cross-file breakdowns.',
  evaluated_at: new Date().toISOString(),
  repositories: reposOut
}
fs.writeFileSync(path.resolve(here, '../src/multiLangEvalResults.json'), JSON.stringify(out, null, 2))
console.log('Saved src/multiLangEvalResults.json')
