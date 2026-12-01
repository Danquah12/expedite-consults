import crypto from 'node:crypto'
import { readPrivateJson, writePrivateJson } from '../../src/blobStore.js'
import { SELFTEST_BLOB } from '../../src/scannerHealth.js'

/**
 * POST /api/workers/selftest — HMAC-authenticated functional self-test reports from the
 * always-on scanner worker (one real loopback check per active engine).
 * GET  /api/workers/selftest — latest report per worker (public, read-only).
 */

export interface WorkerSelfTestReport {
  worker_id: string
  deployment_id: string
  platform_version: string
  capabilities: Record<string, string>
  results: Array<{ engine_id: string; ok: boolean; detail: string; exit_code: number; duration_ms: number; evidence_sha256: string; tested_at: string }>
  passed: number
  total: number
  timestamp: string
  received_at: string
}

function validSignature(rawBody: string, sig: string): boolean {
  const secret = (process.env.TREPATH_WORKER_HMAC_SECRET || '').trim()
  if (!secret || !sig) return false
  const expected = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex')
  return sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expected, 'utf8'))
}

export async function GET() {
  const state = await readPrivateJson<{ reports: Record<string, WorkerSelfTestReport> }>(SELFTEST_BLOB, { reports: {} })
  return Response.json(state, { status: 200, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  const rawBody = await request.text()
  if (!validSignature(rawBody, (request.headers.get('x-trepath-worker-signature') || '').trim())) {
    return Response.json({ error: 'UNAUTHORIZED_WORKER_SIGNATURE' }, { status: 401 })
  }
  let body: any
  try {
    body = JSON.parse(rawBody)
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  const results = Array.isArray(body.results) ? body.results.slice(0, 20) : []
  const report: WorkerSelfTestReport = {
    worker_id: String(body.worker_id || 'unknown-worker'),
    deployment_id: String(body.deployment_id || ''),
    platform_version: String(body.platform_version || 'unknown'),
    capabilities: typeof body.capabilities === 'object' && body.capabilities ? body.capabilities : {},
    results,
    passed: results.filter((r: any) => r?.ok === true).length,
    total: results.length,
    timestamp: String(body.timestamp || ''),
    received_at: new Date().toISOString()
  }
  const state = await readPrivateJson<{ reports: Record<string, WorkerSelfTestReport> }>(SELFTEST_BLOB, { reports: {} })
  state.reports = state.reports || {}
  state.reports[report.worker_id] = report
  // Keep only reports from the last 48 hours
  const cutoff = Date.now() - 48 * 3600 * 1000
  for (const [k, v] of Object.entries(state.reports)) {
    if (Date.parse(v.received_at) < cutoff) delete state.reports[k]
  }
  await writePrivateJson(SELFTEST_BLOB, state)
  if (report.passed < report.total) {
    console.error(`TREPATH_SCANNER_ALERT worker=${report.worker_id} selftest=${report.passed}/${report.total} failing=${results.filter((r: any) => !r?.ok).map((r: any) => r.engine_id).join(',')}`)
  }
  return Response.json({ recorded: true, passed: report.passed, total: report.total }, { status: 200 })
}
