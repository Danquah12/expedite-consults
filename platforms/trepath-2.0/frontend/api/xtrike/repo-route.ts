import { TREPATH_BUILD_MANIFEST } from '../../src/buildManifest.js'
import { readPrivateJson } from '../../src/blobStore.js'
import { executeXtrikeRepoRouting } from '../../src/xtrikeRepoEngine.js'

export const maxDuration = 300

/**
 * TrePath — Complete TrePath-to-XTRIKE Repository Workflow & SAST/SCA Lifecycle Endpoint
 * (TP-08 / P1-05 / TP222-AT-005 / TP224-AT-011 / TP225-AT-007).
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const jobId = (url.searchParams.get('job_id') || '').trim()
  if (!jobId) {
    return Response.json(
      { error: 'Provide ?job_id=<xtrike_job_id> to inspect a persisted XTRIKE repository analysis job.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    )
  }
  const job = await readPrivateJson<any>(`trepath-xtrike/jobs/${jobId}.json`, null)
  if (!job) {
    return Response.json(
      { error: `XTRIKE job '${jobId}' not found.` },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    )
  }
  return Response.json(job, { status: 200, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  let body: any = {}
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const rawUrls: string[] = Array.isArray(body?.targets)
    ? body.targets.map((s: unknown) => String(s || '').trim()).filter(Boolean)
    : body?.url
    ? [String(body.url).trim()]
    : []

  if (rawUrls.length === 0) {
    return Response.json({ error: 'Provide targets[] or url.' }, { status: 400 })
  }

  const executeSastSca = body?.execute_sast_sca !== false
  const deepMode = Boolean(body?.deep_mode)
  const scanMode: 'rapid' | 'comprehensive' | 'deep' =
    body?.scan_mode === 'rapid' || body?.rapid_mode === true
      ? 'rapid'
      : body?.scan_mode === 'deep' || deepMode
      ? 'deep'
      : 'comprehensive'
  const result = await executeXtrikeRepoRouting(rawUrls, {
    executeSastSca,
    scan_mode: scanMode,
    deep_mode: scanMode !== 'rapid',
    persistJobs: true,
    maxTargets: typeof body?.maxTargets === 'number' ? body.maxTargets : 40,
    maxAnalyzed: typeof body?.maxAnalyzed === 'number' ? body.maxAnalyzed : 30,
    eligibleBudget: typeof body?.eligible_budget === 'number' && body.eligible_budget > 0 ? Math.floor(body.eligible_budget) : undefined
  })

  return Response.json(
    {
      schema: `TrePath-XTRIKE-RepoRouter-v${TREPATH_BUILD_MANIFEST.platform_version}`,
      platform_version: TREPATH_BUILD_MANIFEST.platform_version,
      routing_alone_is_not_completed_sast: true,
      ...result.summary,
      workflow_lifecycle: result.workflow_lifecycle,
      records: result.records
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}
