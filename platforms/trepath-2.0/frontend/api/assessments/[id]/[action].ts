import { loadPersistentAssessmentById } from '../../../src/assessmentStore.js'
import { getExportBehaviorForLifecycle } from '../../../src/diagnosticEvents.js'
import { buildSarif210Report, buildCsvFindingsReport } from '../../../src/reportExporters.js'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const segments = url.pathname.split('/').filter(Boolean)
  const idx = segments.indexOf('assessments')
  const idRaw = idx >= 0 ? segments[idx + 1] : ''
  const action = idx >= 0 ? (segments[idx + 2] || '').toLowerCase() : ''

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
  const record = await loadPersistentAssessmentById(scanId)
  if (!record) {
    return Response.json(
      {
        error: `Assessment Scan #${scanId} not found.`,
        scan_id: scanId,
        diagnostic_code: 'TP-ERR-1006'
      },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  const exportPolicy = getExportBehaviorForLifecycle(record.lifecycle_status)

  switch (action) {
    case 'status':
      return Response.json(
        {
          scan_id: scanId,
          lifecycle_status: record.lifecycle_status,
          export_behavior: exportPolicy.export_behavior,
          export_eligible_as_completed_assessment: exportPolicy.export_eligible_as_completed_assessment,
          requested_targets_count: record.requested_targets_count,
          recorded_submitted_targets_count: record.recorded_submitted_targets_count,
          unique_assets_count: record.unique_assets_count,
          verified_observations_count: record.verified_observations_count,
          verified_executed_engines_count: record.verified_executed_engines_count,
          created_at: record.created_at,
          completed_at: record.completed_at
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      )

    case 'jobs':
      return Response.json(
        {
          scan_id: scanId,
          canonical_engine_count: 7,
          verified_executed_engines_count: record.verified_executed_engines_count,
          sensor_execution_ledger: record.sensor_execution_ledger || [],
          infrastructure_state_summary: record.infrastructure_state_summary || null
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      )

    case 'evidence':
      if (!record.cryptographic_evidence) {
        return Response.json(
          {
            error: `Cryptographic evidence manifest missing for Scan #${scanId}.`,
            scan_id: scanId,
            diagnostic_code: 'TP-ERR-1007'
          },
          { status: 404, headers: { 'Cache-Control': 'no-store' } }
        )
      }
      return Response.json(
        {
          scan_id: scanId,
          cryptographic_evidence: record.cryptographic_evidence
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      )

    case 'diagnostics':
      return Response.json(
        {
          scan_id: scanId,
          lifecycle_status: record.lifecycle_status,
          diagnostic_events: record.diagnostic_events || []
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      )

    case 'report':
      if (exportPolicy.http_status_for_report_endpoint === 409) {
        return Response.json(
          {
            blocked: true,
            code: 'EXPORT_BLOCKED_NOT_COMPLETED',
            scan_id: scanId,
            lifecycle_status: record.lifecycle_status,
            export_behavior: exportPolicy.export_behavior,
            export_eligible_as_completed_assessment: false,
            error: `Assessment Scan #${scanId} is in '${record.lifecycle_status}' state (${exportPolicy.export_behavior}) and cannot be exported as a completed security report.`
          },
          { status: 409, headers: { 'Cache-Control': 'no-store' } }
        )
      }
      return Response.json(
        {
          scan_id: scanId,
          report_type: exportPolicy.export_behavior,
          export_eligible_as_completed_assessment: exportPolicy.export_eligible_as_completed_assessment,
          lifecycle_status: record.lifecycle_status,
          diagnostic_events: record.diagnostic_events || [],
          assessment: record
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      )

    case 'sarif':
      if (exportPolicy.http_status_for_report_endpoint === 409) {
        return Response.json(
          {
            blocked: true,
            code: 'EXPORT_BLOCKED_NOT_COMPLETED',
            scan_id: scanId,
            lifecycle_status: record.lifecycle_status,
            export_behavior: exportPolicy.export_behavior
          },
          { status: 409, headers: { 'Cache-Control': 'no-store' } }
        )
      }
      return new Response(JSON.stringify(buildSarif210Report(record), null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/sarif+json; charset=utf-8',
          'Content-Disposition': `attachment; filename="trepath-scan-${scanId}.sarif.json"`,
          'Cache-Control': 'no-store'
        }
      })

    case 'csv':
      if (exportPolicy.http_status_for_report_endpoint === 409) {
        return Response.json(
          {
            blocked: true,
            code: 'EXPORT_BLOCKED_NOT_COMPLETED',
            scan_id: scanId,
            lifecycle_status: record.lifecycle_status,
            export_behavior: exportPolicy.export_behavior
          },
          { status: 409, headers: { 'Cache-Control': 'no-store' } }
        )
      }
      return new Response(buildCsvFindingsReport(record), {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="trepath-scan-${scanId}-findings.csv"`,
          'Cache-Control': 'no-store'
        }
      })

    default:
      return Response.json(
        { error: `Unknown assessment sub-resource '${action}'. Supported: status, jobs, evidence, diagnostics, report, sarif, csv.` },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      )
  }
}
