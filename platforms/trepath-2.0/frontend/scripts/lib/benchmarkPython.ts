/**
 * Shared loader for the commit-pinned OWASP-Benchmark/BenchmarkPython corpus (used by the benchmark runner and the
 * development-set failure analyzer). Caches the tarball on disk keyed by commit so repeated runs are offline.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'

export const BENCHMARK_REPO = 'OWASP-Benchmark/BenchmarkPython'
export const BENCHMARK_COMMIT_SHA = 'f1291485808b66e20ddb6b01b10dc71b3df8c8ba'
export const BENCHMARK_VERSION = '0.1'
export const TARBALL_URL = `https://codeload.github.com/${BENCHMARK_REPO}/tar.gz/${BENCHMARK_COMMIT_SHA}`

export const CATEGORY_TO_CWE: Record<string, string> = {
  sqli: 'CWE-89',
  cmdi: 'CWE-78',
  codeinj: 'CWE-94',
  xss: 'CWE-79',
  deserialization: 'CWE-502',
  pathtraver: 'CWE-22',
  weakrand: 'CWE-330',
  hash: 'CWE-328',
  securecookie: 'CWE-614',
  trustbound: 'CWE-501',
  redirect: 'CWE-601',
  xpathi: 'CWE-643',
  ldapi: 'CWE-90',
  xxe: 'CWE-611'
}

export type Split = 'development' | 'held_out'

/** Deterministic, content-independent split: even test numbers = development, odd = held-out. */
export function splitOf(testName: string): Split {
  const n = parseInt(testName.replace(/\D/g, ''), 10)
  return n % 2 === 0 ? 'development' : 'held_out'
}

export interface BenchmarkRow {
  testName: string
  category: string
  expectedRealVuln: boolean
  cwe: string
}

function extractTarTextEntries(tarGzBuf: Buffer): Map<string, string> {
  const tar = zlib.gunzipSync(tarGzBuf)
  const files = new Map<string, string>()
  let offset = 0
  let paxPath: string | null = null
  while (offset + 512 <= tar.length) {
    const hdr = tar.subarray(offset, offset + 512)
    if (hdr.every((b) => b === 0)) break
    const rawName = hdr.subarray(0, 100).toString('utf8').replace(/\0.*$/, '')
    const rawSize = hdr.subarray(124, 136).toString('utf8').replace(/\0.*$/, '').trim()
    const typeFlag = String.fromCharCode(hdr[156] || 0)
    const prefix = hdr.subarray(345, 500).toString('utf8').replace(/\0.*$/, '')
    const size = rawSize ? parseInt(rawSize, 8) : 0
    const bodyStart = offset + 512
    const nextOffset = bodyStart + Math.ceil(size / 512) * 512
    const fullName = paxPath || (prefix ? `${prefix}/${rawName}` : rawName)
    if (typeFlag === 'x') {
      const m = tar.subarray(bodyStart, bodyStart + size).toString('utf8').match(/\d+ path=([^\n]+)\n/)
      paxPath = m ? m[1] : null
    } else {
      paxPath = null
      if (typeFlag === '0' || typeFlag === '\0') {
        const clean = fullName.replace(/^[^/]+\//, '')
        if (clean === 'expectedresults-0.1.csv' || /^testcode\/BenchmarkTest\d+\.py$/.test(clean)) {
          files.set(clean, tar.subarray(bodyStart, bodyStart + size).toString('utf8'))
        }
      }
    }
    offset = nextOffset
  }
  return files
}

export async function loadBenchmarkPython(cacheDir: string): Promise<{
  rows: BenchmarkRow[]
  files: Map<string, string>
  tarballSha256: string
}> {
  fs.mkdirSync(cacheDir, { recursive: true })
  const cachePath = path.join(cacheDir, `BenchmarkPython-${BENCHMARK_COMMIT_SHA}.tar.gz`)
  let buf: Buffer
  if (fs.existsSync(cachePath)) {
    buf = fs.readFileSync(cachePath)
  } else {
    const resp = await fetch(TARBALL_URL, { headers: { 'User-Agent': 'TrePath-External-Benchmark-Runner' } })
    if (!resp.ok) throw new Error(`HTTP ${resp.status} fetching ${TARBALL_URL}`)
    buf = Buffer.from(await resp.arrayBuffer())
    fs.writeFileSync(cachePath, buf)
  }
  const tarballSha256 = crypto.createHash('sha256').update(buf).digest('hex')
  const files = extractTarTextEntries(buf)
  const csv = files.get('expectedresults-0.1.csv')
  if (!csv) throw new Error('expectedresults-0.1.csv not found in archive')
  const rows: BenchmarkRow[] = []
  for (const rawLine of csv.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const [testName, category, realStr, cweNum] = line.split(',').map((s) => s.trim())
    if (!testName || !category) continue
    rows.push({ testName, category, expectedRealVuln: realStr === 'true', cwe: `CWE-${cweNum}` })
  }
  return { rows, files, tarballSha256 }
}
