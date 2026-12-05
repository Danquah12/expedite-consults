import { resumeXtrikeRepoJob } from '../../src/xtrikeRepoEngine.js'

export const maxDuration = 300

/** TP228-P1-05: continue a partially analyzed deep/comprehensive repo job from its persisted checkpoint. */
export async function POST(request: Request) {
  let body: any = {}
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  const jobId = String(body?.xtrike_job_id || '').trim()
  if (!/^[A-Za-z0-9._-]{4,128}$/.test(jobId)) {
    return Response.json({ error: 'Provide a valid xtrike_job_id.' }, { status: 400 })
  }
  const eligibleBudget = typeof body?.eligible_budget === 'number' && body.eligible_budget > 0 ? Math.floor(body.eligible_budget) : undefined
  const out = await resumeXtrikeRepoJob(jobId, { eligibleBudget })
  if (!out.ok) {
    const status = out.error === 'JOB_NOT_FOUND' ? 404 : 409
    return Response.json({ ok: false, error: out.error }, { status, headers: { 'Cache-Control': 'no-store' } })
  }
  return Response.json(
    {
      ok: true,
      xtrike_job_id: jobId,
      slice: out.slice,
      sast_sca_execution_state: out.record.sast_sca_execution_state,
      coverage_completeness: out.record.acquisition_and_inventory.coverage_completeness,
      findings_count: out.record.sast_sca_results.findings_count
    },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
