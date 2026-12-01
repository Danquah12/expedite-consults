import { readPrivateJson } from '../../src/blobStore.js'
import { HEALTH_HISTORY_BLOB, HEALTH_LATEST_BLOB } from '../../src/scannerHealth.js'

/**
 * GET /api/health/scanners — latest scheduled scanner health report + 24h availability summary.
 * Read-only; the check itself runs privately every 15 minutes (api/schedules/scanner-health).
 */
export async function GET() {
  const [latest, history] = await Promise.all([
    readPrivateJson<any>(HEALTH_LATEST_BLOB, null),
    readPrivateJson<{ entries: Array<{ checked_at: string; overall: string; failures: string[] }> }>(HEALTH_HISTORY_BLOB, { entries: [] })
  ])
  const dayAgo = Date.now() - 24 * 3600 * 1000
  const last24h = (history.entries || []).filter(e => Date.parse(e.checked_at) >= dayAgo)
  const healthy24h = last24h.filter(e => e.overall === 'HEALTHY').length
  const ageSec = latest?.checked_at ? Math.floor((Date.now() - Date.parse(latest.checked_at)) / 1000) : null
  return Response.json(
    {
      schedule: 'every 15 minutes (Vercel Schedules, private function api/schedules/scanner-health)',
      latest: latest || { overall: 'NOT_YET_RUN' },
      latest_age_seconds: ageSec,
      check_overdue: ageSec === null ? true : ageSec > 35 * 60,
      last_24h: {
        checks: last24h.length,
        healthy: healthy24h,
        availability_pct: last24h.length ? Math.round((healthy24h / last24h.length) * 1000) / 10 : null
      },
      recent: (history.entries || []).slice(0, 12)
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}
