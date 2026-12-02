import crypto from 'node:crypto'
import { send as sendVercelQueue } from '@vercel/queue'
import { isBlobConfigured, readPrivateJson, writePrivateJson } from '../../src/blobStore.js'
import { isTrePathPostgresConfigured } from '../../src/postgresStore.js'

export interface DurableScanJob {
  job_id: string
  scan_id: number | null
  target_host: string
  requested_mode: 'passive' | 'active'
  authorization_ref: string | null
  status: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'INTERRUPTED_PRESERVED' | 'BLOCKED_MISSING_AUTHORIZATION' | 'FAILED'
  assigned_worker_id: string | null
  created_at: string
  started_at: string | null
  completed_at: string | null
  interruption_reason?: string | null
  execution_records: any[]
}

const JOB_QUEUE_BLOB = 'trepath-jobs/queue.json'

function verifyWorkerHmac(rawBody: string, sigHeader: string): boolean {
  const secret = (process.env.TREPATH_WORKER_HMAC_SECRET || '').trim()
  if (!secret || !sigHeader) return false
  const expected = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex')
  return sigHeader.length === expected.length && crypto.timingSafeEqual(Buffer.from(sigHeader, 'utf8'), Buffer.from(expected, 'utf8'))
}

export async function GET() {
  const state = await readPrivateJson<{ jobs: DurableScanJob[] }>(JOB_QUEUE_BLOB, { jobs: [] })
  const jobs = state.jobs || []
  return Response.json(
    {
      durable_store: isTrePathPostgresConfigured() && isBlobConfigured()
        ? 'Neon PostgreSQL + Vercel Private Blob + Vercel Queues'
        : 'Vercel Private Blob (trepath-jobs/queue.json)',
      postgres_connected: isTrePathPostgresConfigured(),
      blob_connected: isBlobConfigured(),
      vercel_queues_topic: 'trepath-active-scans',
      total_jobs: jobs.length,
      counts: {
        queued: jobs.filter(j => j.status === 'QUEUED').length,
        running: jobs.filter(j => j.status === 'RUNNING').length,
        completed: jobs.filter(j => j.status === 'COMPLETED').length,
        interrupted_preserved: jobs.filter(j => j.status === 'INTERRUPTED_PRESERVED').length,
        blocked: jobs.filter(j => j.status === 'BLOCKED_MISSING_AUTHORIZATION').length
      },
      jobs: jobs.slice(0, 40)
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}

export async function POST(request: Request) {
  const rawBody = await request.text()
  let body: any = {}
  try {
    body = JSON.parse(rawBody)
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const action = String(body.action || 'enqueue')
  const sigHeader = (request.headers.get('x-trepath-worker-signature') || '').trim()
  const nowIso = new Date().toISOString()

  if (action === 'enqueue') {
    const requestedMode: 'passive' | 'active' = body.requested_mode === 'active' ? 'active' : 'passive'
    const authRef = String(body.authorization_ref || '').trim()
    if (requestedMode === 'active' && authRef.length < 8) {
      return Response.json(
        {
          error: 'ACTIVE_JOB_BLOCKED_MISSING_AUTHORIZATION',
          detail: 'Active scan jobs cannot be enqueued without a documented system-owner authorization reference.'
        },
        { status: 403 }
      )
    }

    const state = await readPrivateJson<{ jobs: DurableScanJob[] }>(JOB_QUEUE_BLOB, { jobs: [] })
    const job: DurableScanJob = {
      job_id: `JOB-Q-${crypto.randomUUID().slice(0, 10).toUpperCase()}`,
      scan_id: typeof body.scan_id === 'number' ? body.scan_id : null,
      target_host: String(body.target_host || ''),
      requested_mode: requestedMode,
      authorization_ref: authRef || null,
      status: 'QUEUED',
      assigned_worker_id: null,
      created_at: nowIso,
      started_at: null,
      completed_at: null,
      execution_records: []
    }
    state.jobs = [job, ...(state.jobs || [])].slice(0, 100)
    await writePrivateJson(JOB_QUEUE_BLOB, state)
    let queueMessageId: string | null = null
    if (process.env.VERCEL || process.env.VERCEL_OIDC_TOKEN) {
      const queued = await sendVercelQueue('trepath-active-scans', {
        job_id: job.job_id,
        scan_id: job.scan_id,
        target_host: job.target_host,
        requested_mode: job.requested_mode
      }, { idempotencyKey: job.job_id }).catch(() => null)
      if (queued?.messageId) queueMessageId = queued.messageId
    }
    return Response.json({ enqueued: true, queue_message_id: queueMessageId, job }, { status: 201 })
  }

  // Worker-authenticated actions: poll, complete, interrupt
  if (!verifyWorkerHmac(rawBody, sigHeader)) {
    return Response.json({ error: 'UNAUTHORIZED_WORKER_SIGNATURE' }, { status: 401 })
  }

  const workerId = String(body.worker_id || request.headers.get('x-trepath-worker-id') || 'cloud-worker')
  const state = await readPrivateJson<{ jobs: DurableScanJob[] }>(JOB_QUEUE_BLOB, { jobs: [] })

  if (action === 'poll') {
    const nextJob = (state.jobs || []).find(j => j.status === 'QUEUED')
    if (!nextJob) {
      return Response.json({ job: null }, { status: 200 })
    }
    nextJob.status = 'RUNNING'
    nextJob.assigned_worker_id = workerId
    nextJob.started_at = nowIso
    await writePrivateJson(JOB_QUEUE_BLOB, state)
    return Response.json({ job: nextJob }, { status: 200 })
  }

  if (action === 'interrupt') {
    const job = (state.jobs || []).find(j => j.job_id === body.job_id)
    if (!job) return Response.json({ error: 'Job not found' }, { status: 404 })
    job.status = 'INTERRUPTED_PRESERVED'
    job.interruption_reason = String(body.reason || 'Worker interrupted; partial state preserved.')
    job.completed_at = nowIso
    await writePrivateJson(JOB_QUEUE_BLOB, state)
    return Response.json({ updated: true, job }, { status: 200 })
  }

  if (action === 'complete') {
    const job = (state.jobs || []).find(j => j.job_id === body.job_id)
    if (!job) return Response.json({ error: 'Job not found' }, { status: 404 })
    job.status = body.status === 'BLOCKED_MISSING_AUTHORIZATION' ? 'BLOCKED_MISSING_AUTHORIZATION' : 'COMPLETED'
    job.completed_at = nowIso
    job.execution_records = Array.isArray(body.execution_records) ? body.execution_records : []
    await writePrivateJson(JOB_QUEUE_BLOB, state)
    return Response.json({ updated: true, job }, { status: 200 })
  }

  return Response.json({ error: `Unsupported action: ${action}` }, { status: 400 })
}
