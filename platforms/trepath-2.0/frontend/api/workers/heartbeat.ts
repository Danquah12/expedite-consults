import crypto from 'node:crypto'
import { readPrivateJson, writePrivateJson } from '../../src/blobStore.js'

interface WorkerRegistrationRecord {
  worker_id: string
  hostname: string
  region: string
  deployment_id: string
  runtime: string
  status: string
  uptime_seconds: number
  capabilities: Record<string, string>
  platform_version?: string
  first_registered_at: string
  last_heartbeat_at: string
  heartbeat_count: number
}

interface WorkerFleetState {
  workers: Record<string, WorkerRegistrationRecord>
  recent_heartbeats: Array<{
    worker_id: string
    region: string
    status: string
    uptime_seconds: number
    timestamp: string
    hmac_verified: boolean
  }>
}

const WORKER_STATE_BLOB = 'trepath-workers/state.json'

export async function POST(request: Request) {
  const secret = (process.env.TREPATH_WORKER_HMAC_SECRET || '').trim()
  if (!secret) {
    return Response.json(
      { error: 'TREPATH_WORKER_HMAC_SECRET not configured on control plane.' },
      { status: 503 }
    )
  }

  const rawBody = await request.text()
  const sigHeader = (request.headers.get('x-trepath-worker-signature') || '').trim()
  const expectedSig = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex')

  const validSig =
    sigHeader.length === expectedSig.length &&
    crypto.timingSafeEqual(Buffer.from(sigHeader, 'utf8'), Buffer.from(expectedSig, 'utf8'))

  if (!validSig) {
    return Response.json(
      {
        authenticated: false,
        error: 'INVALID_WORKER_HMAC_SIGNATURE',
        detail: 'Worker heartbeat rejected: X-TrePath-Worker-Signature HMAC-SHA256 mismatch.'
      },
      { status: 401 }
    )
  }

  let body: any = {}
  try {
    body = JSON.parse(rawBody)
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const nowIso = new Date().toISOString()
  const workerId = String(body.worker_id || request.headers.get('x-trepath-worker-id') || 'unknown-worker')
  const state = await readPrivateJson<WorkerFleetState>(WORKER_STATE_BLOB, {
    workers: {},
    recent_heartbeats: []
  })

  const prev = state.workers[workerId]
  const record: WorkerRegistrationRecord = {
    worker_id: workerId,
    hostname: String(body.hostname || 'cloud-container'),
    region: String(body.region || 'iad1'),
    deployment_id: String(body.deployment_id || 'prod'),
    runtime: String(body.runtime || 'Isolated Cloud Active Scanner Worker'),
    status: String(body.status || 'ONLINE_READY'),
    uptime_seconds: Number(body.uptime_seconds || 0),
    capabilities: typeof body.capabilities === 'object' && body.capabilities ? body.capabilities : {},
    platform_version: String(body.platform_version || 'unknown'),
    first_registered_at: prev?.first_registered_at || nowIso,
    last_heartbeat_at: nowIso,
    heartbeat_count: (prev?.heartbeat_count || 0) + 1
  }

  state.workers[workerId] = record
  // Prune records from previous deployments that have not checked in for 24 hours
  const pruneCutoff = Date.now() - 24 * 3600 * 1000
  for (const [wid, w] of Object.entries(state.workers)) {
    if (wid !== workerId && Date.parse(w.last_heartbeat_at || '') < pruneCutoff) delete state.workers[wid]
  }
  state.recent_heartbeats = [
    {
      worker_id: workerId,
      region: record.region,
      status: record.status,
      uptime_seconds: record.uptime_seconds,
      timestamp: nowIso,
      hmac_verified: true
    },
    ...(state.recent_heartbeats || [])
  ].slice(0, 50)

  const persisted = await writePrivateJson(WORKER_STATE_BLOB, state)

  return Response.json(
    {
      authenticated: true,
      persisted_in_blob: Boolean(persisted),
      worker_id: workerId,
      heartbeat_count: record.heartbeat_count,
      registered_at: record.first_registered_at,
      recorded_at: nowIso
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}
