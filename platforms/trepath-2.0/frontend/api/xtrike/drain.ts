import { drainPendingXtrikeCheckpoints, listPendingXtrikeCheckpoints } from '../../src/xtrikeRepoEngine.js'

export const maxDuration = 300

/**
 * Autonomous XTRIKE checkpoint queue inspection (`GET`) and bounded draining (`POST`).
 */
export async function GET() {
  const pending = await listPendingXtrikeCheckpoints()
  return Response.json(
    { ok: true, pending_count: pending.length, pending },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}

export async function POST(request: Request) {
  let body: any = {}
  try {
    const txt = await request.text()
    if (txt.trim()) body = JSON.parse(txt)
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  const maxJobs = typeof body?.max_jobs === 'number' && body.max_jobs > 0 ? Math.min(10, Math.floor(body.max_jobs)) : undefined
  const maxSlicesPerJob =
    typeof body?.max_slices_per_job === 'number' && body.max_slices_per_job > 0 ? Math.min(20, Math.floor(body.max_slices_per_job)) : undefined
  const timeBudgetMs =
    typeof body?.time_budget_ms === 'number' && body.time_budget_ms > 0 ? Math.min(240_000, Math.floor(body.time_budget_ms)) : undefined
  const eligibleBudget =
    typeof body?.eligible_budget === 'number' && body.eligible_budget > 0 ? Math.floor(body.eligible_budget) : undefined

  const result = await drainPendingXtrikeCheckpoints({ maxJobs, maxSlicesPerJob, timeBudgetMs, eligibleBudget })
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
}
