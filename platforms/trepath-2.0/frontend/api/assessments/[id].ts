import { loadPersistentAssessmentById } from '../../src/assessmentStore.js'
import { readPrivateText } from '../../src/blobStore.js'
import { TREPATH_BUILD_MANIFEST } from '../../src/buildManifest.js'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const segments = url.pathname.split('/').filter(Boolean)
  const idx = segments.indexOf('assessments')
  const idRaw = idx >= 0 ? segments[idx + 1] : segments[segments.length - 1]

  if (!idRaw || !/^\d+$/.test(idRaw) || Number(idRaw) <= 0) {
    return Response.json(
      {
        error: `Invalid assessment identifier '${idRaw || ''}': scan_id must be a positive integer (> 0).`,
        diagnostic_code: 'TP-ERR-1001',
        gate: 'AT-002'
      },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  const scanId = Number(idRaw)
  const [assessment, extRaw] = await Promise.all([
    loadPersistentAssessmentById(scanId),
    readPrivateText(`trepath-bundles/scan-${scanId}/external-attestation.json`).catch(() => null)
  ])
  if (!assessment) {
    return Response.json(
      {
        error: `Assessment Scan #${scanId} not found in durable store.`,
        scan_id: scanId,
        diagnostic_code: 'TP-ERR-1006'
      },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    )
  }
  if (extRaw && !(assessment as any).external_attestation) {
    try {
      ;(assessment as any).external_attestation = JSON.parse(extRaw)
    } catch {
      /* ignore malformed stored attestation */
    }
  }

  return Response.json(
    {
      status: 'ok',
      platform_version: TREPATH_BUILD_MANIFEST.platform_version,
      scan_id: scanId,
      assessment
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}
