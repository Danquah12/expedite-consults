import { readPrivateJson } from './blobStore.js'

/**
 * TrePath — Scanner fleet health model shared by /api/workers/status, /api/workers/selftest,
 * /api/health/scanners and the scheduled scanner health check.
 */

export const WORKER_STATE_BLOB = 'trepath-workers/state.json'
export const SELFTEST_BLOB = 'trepath-workers/selftest.json'
export const HEALTH_LATEST_BLOB = 'trepath-health/latest.json'
export const HEALTH_HISTORY_BLOB = 'trepath-health/history.json'

export const HEARTBEAT_ONLINE_SECONDS = 120
export const SELFTEST_FRESH_SECONDS = 20 * 60
export const ACTIVE_ENGINE_IDS = ['ENG-NMAP', 'ENG-NUCLEI', 'ENG-ZAP', 'ENG-OPENVAS', 'ENG-EVE'] as const

export type WorkerLiveState = 'ONLINE_AUTHENTICATED' | 'STALE_HEARTBEAT_CURRENT_DEPLOYMENT' | 'RETIRED_PREVIOUS_DEPLOYMENT'

export interface ClassifiedWorker {
  worker_id: string
  deployment_id: string
  last_heartbeat_at: string
  heartbeat_age_seconds: number
  live_state: WorkerLiveState
  is_current_deployment: boolean
  capabilities: Record<string, string>
  [k: string]: unknown
}

export function currentDeploymentId(): string {
  return (process.env.VERCEL_DEPLOYMENT_ID || '').trim()
}

export function classifyWorkers(workers: Record<string, any>, nowMs = Date.now()): ClassifiedWorker[] {
  const current = currentDeploymentId()
  const mapped = Object.values(workers || {}).map((w: any) => {
    const lastMs = w.last_heartbeat_at ? Date.parse(w.last_heartbeat_at) : 0
    const age = lastMs > 0 ? Math.max(0, Math.floor((nowMs - lastMs) / 1000)) : 999999
    const isCurrent = !current || String(w.deployment_id || '') === current
    return { w, age, isCurrent }
  })
  const hasHealthyCurrent = mapped.some(x => x.isCurrent && x.age <= HEARTBEAT_ONLINE_SECONDS)

  return mapped
    .map(({ w, age, isCurrent }) => {
      // Container rollover on the same deployment leaves older dead workers >10m old; treat them as retired once replaced
      const effectiveCurrent = isCurrent && !(hasHealthyCurrent && age > 600)
      const live_state: WorkerLiveState =
        age <= HEARTBEAT_ONLINE_SECONDS
          ? 'ONLINE_AUTHENTICATED'
          : effectiveCurrent
          ? 'STALE_HEARTBEAT_CURRENT_DEPLOYMENT'
          : 'RETIRED_PREVIOUS_DEPLOYMENT'
      return { ...w, heartbeat_age_seconds: age, live_state, is_current_deployment: effectiveCurrent }
    })
    .sort((a, b) => a.heartbeat_age_seconds - b.heartbeat_age_seconds)
}

export interface EngineHealth {
  engine_id: string
  status: 'HEALTHY' | 'FAILING' | 'NO_RECENT_SELFTEST'
  detail: string
  last_tested_at: string | null
  worker_id: string | null
}

export async function loadFleetAndSelfTests() {
  const [state, selftests] = await Promise.all([
    readPrivateJson<{ workers: Record<string, any>; recent_heartbeats: any[] }>(WORKER_STATE_BLOB, { workers: {}, recent_heartbeats: [] }),
    readPrivateJson<{ reports: Record<string, any> }>(SELFTEST_BLOB, { reports: {} })
  ])
  const workers = classifyWorkers(state.workers || {})
  const online = workers.filter(w => w.live_state === 'ONLINE_AUTHENTICATED')
  const onlineIds = new Set(online.map(w => w.worker_id))
  const nowMs = Date.now()

  // Latest fresh self-test from an online worker
  const reports = Object.values(selftests.reports || {})
    .filter((r: any) => onlineIds.has(r.worker_id))
    .sort((a: any, b: any) => Date.parse(b.received_at) - Date.parse(a.received_at))
  const latest: any = reports[0] || null
  const latestAgeSec = latest ? Math.floor((nowMs - Date.parse(latest.received_at)) / 1000) : null
  const fresh = latest !== null && latestAgeSec !== null && latestAgeSec <= SELFTEST_FRESH_SECONDS

  const engines: EngineHealth[] = ACTIVE_ENGINE_IDS.map(id => {
    const r = fresh ? (latest.results || []).find((x: any) => x.engine_id === id) : null
    if (!r) {
      return {
        engine_id: id,
        status: 'NO_RECENT_SELFTEST',
        detail: latest ? `Latest self-test is ${latestAgeSec}s old (limit ${SELFTEST_FRESH_SECONDS}s) or lacks this engine` : 'No self-test received from an online worker yet',
        last_tested_at: latest?.received_at || null,
        worker_id: latest?.worker_id || null
      }
    }
    return {
      engine_id: id,
      status: r.ok ? 'HEALTHY' : 'FAILING',
      detail: String(r.detail || ''),
      last_tested_at: String(r.tested_at || latest.received_at),
      worker_id: latest.worker_id
    }
  })

  return { state, workers, online, latestSelfTest: latest, latestSelfTestAgeSec: latestAgeSec, engines }
}
