import crypto from 'node:crypto'
import { createPersistentAssessmentRecord, listPersistentAssessments, saveCompletedAssessmentRecord } from '../../src/assessmentStore.js'
import { readPrivateJson } from '../../src/blobStore.js'
import { TREPATH_BUILD_MANIFEST } from '../../src/buildManifest.js'
import { evaluateAssessmentDiagnostics } from '../../src/diagnosticEvents.js'
import { AUTHZ_LEDGER_BLOB, verifyOwnerAuthorizationForTargets, type OwnerAuthorizationLedgerEntry } from '../../src/ownerAuthorization.js'

export const maxDuration = 90

export async function GET() {
  try {
    const assessments = await listPersistentAssessments()
    return Response.json(
      {
        platform_version: TREPATH_BUILD_MANIFEST.platform_version,
        release_id: TREPATH_BUILD_MANIFEST.release_id,
        count: assessments.length,
        assessments
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (err: unknown) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to list assessments' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const origin = new URL(request.url).origin
    const body: any = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return Response.json(
        { error: 'Invalid JSON request body', diagnostic_code: 'TP-ERR-1003', gate: 'AT-001' },
        { status: 400 }
      )
    }

    const targets: string[] = Array.isArray(body.targets)
      ? body.targets.map((t: unknown) => String(t || '').trim()).filter(Boolean)
      : []

    if (targets.length === 0) {
      return Response.json(
        {
          error: 'At least one target URL or hostname is required in targets[]',
          diagnostic_code: 'TP-ERR-1003',
          gate: 'AT-001'
        },
        { status: 400 }
      )
    }

    if (body.scan_id !== undefined && body.scan_id !== null) {
      const num = Number(body.scan_id)
      if (!Number.isFinite(num) || num <= 0) {
        return Response.json(
          {
            error: 'Invalid scan_id: assessment identifier must be a positive integer (> 0).',
            diagnostic_code: 'TP-ERR-1001',
            gate: 'SCAN-011 / AT-002'
          },
          { status: 400 }
        )
      }
    }

    const requestedMode = String(body.requested_mode || 'passive').toLowerCase()
    let verifiedActiveAuth = false
    if (requestedMode === 'active') {
      const ledgerState = await readPrivateJson<{ authorizations: OwnerAuthorizationLedgerEntry[] }>(AUTHZ_LEDGER_BLOB, { authorizations: [] })
      const revokedRefs = new Set((ledgerState.authorizations || []).filter(a => a.revoked).map(a => a.document_ref))
      const authCheck = verifyOwnerAuthorizationForTargets(String(body.authorization_token || ''), targets, revokedRefs)
      if (!authCheck.valid) {
        return Response.json(
          {
            blocked: true,
            disposition: 'ACTIVE_TESTING_BLOCKED_MISSING_AUTHORIZATION',
            gate: 'SCOPE-021 / TP222-AT-004',
            code: authCheck.code,
            error: authCheck.reason || 'Active testing requires a valid signed TrePath-OwnerAuth-v1 authorization_token.'
          },
          { status: 403 }
        )
      }
      verifiedActiveAuth = true
    }

    const scanId =
      body.scan_id !== undefined && body.scan_id !== null
        ? Math.floor(Number(body.scan_id))
        : crypto.randomInt(100000, 9999999)
    const engagementName = String(body.engagement_name || 'TrePath Assessment')
    const clientName = String(body.client_name || 'Internal Testing Lab')

    // 1. Persist CREATED assessment record & requested scope BEFORE execution (AT-003 / AT-006)
    const created = await createPersistentAssessmentRecord({
      scanId,
      requestedTargets: targets,
      engagementName,
      clientName,
      requestedMode,
      simulateFailure: Boolean(body.simulate_persistence_failure)
    })

    if (!created.persisted) {
      const failDiag = evaluateAssessmentDiagnostics({
        scanId,
        requestedTargetsCount: targets.length,
        recordedSubmittedTargets: targets.length,
        uniqueAssetsCount: 0,
        verifiedObservationsCount: 0,
        verifiedExecutedEnginesCount: 0,
        persistenceFailed: true,
        hasRealCryptoManifest: false,
        riskScore100: null
      })
      return Response.json(
        {
          error: 'Assessment persistence failure: unable to persist assessment record in durable storage.',
          scan_id: scanId,
          diagnostic_code: 'TP-ERR-1006',
          lifecycle_status: 'FAILED',
          diagnostic_events: failDiag.diagnostic_events
        },
        { status: 503 }
      )
    }

    // Allow lifecycle verification (CREATED -> STATUS_ONLY / 409 export block) without waiting for HTTP probes
    if (body.defer_execution === true) {
      return Response.json(
        {
          status: 'CREATED',
          scan_id: scanId,
          lifecycle_status: 'CREATED',
          export_behavior: 'STATUS_ONLY',
          export_eligible_as_completed_assessment: false,
          requested_targets: targets,
          assessment: created.record
        },
        { status: 201, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    // 2. Execute real assessment through /api/active-assess (when verified signed auth) or /api/passive-assess
    const targetEndpoint = verifiedActiveAuth ? `${origin}/api/active-assess` : `${origin}/api/passive-assess`
    const assessResp = await fetch(targetEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...body,
        scan_id: scanId,
        targets,
        requested_targets: targets,
        engagement_name: engagementName,
        client_name: clientName
      })
    })

    const assessData: any = await assessResp.json().catch(() => ({}))
    if (!assessResp.ok) {
      const failDiag = evaluateAssessmentDiagnostics({
        scanId,
        requestedTargetsCount: targets.length,
        recordedSubmittedTargets: targets.length,
        uniqueAssetsCount: 0,
        verifiedObservationsCount: 0,
        verifiedExecutedEnginesCount: 0,
        apiConnectionFailed: true,
        hasRealCryptoManifest: false,
        riskScore100: null
      })
      await saveCompletedAssessmentRecord({
        scanId,
        engagementName,
        clientName,
        requestedTargets: targets,
        payload: {
          lifecycle_status: 'FAILED',
          scan: {
            id: scanId,
            target_url: targets[0],
            profile: 'limited_non_intrusive_http_tls',
            status: 'FAILED',
            started_at: created.record.created_at,
            completed_at: new Date().toISOString()
          },
          diagnostic_events: failDiag.diagnostic_events
        }
      }).catch(() => null)
      return Response.json(
        {
          error: assessData?.error || `Execution backend returned HTTP ${assessResp.status}`,
          scan_id: scanId,
          lifecycle_status: 'FAILED',
          diagnostic_code: 'TP-ERR-1005',
          diagnostic_events: failDiag.diagnostic_events
        },
        { status: assessResp.status }
      )
    }

    return Response.json(assessData, { status: 200, headers: { 'Cache-Control': 'no-store' } })
  } catch (err: unknown) {
    return Response.json(
      {
        error: err instanceof Error ? err.message : 'Assessment creation failed',
        diagnostic_code: 'TP-ERR-1005'
      },
      { status: 500 }
    )
  }
}
