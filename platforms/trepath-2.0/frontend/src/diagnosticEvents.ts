import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'

/**
 * TrePath — Assessment Lifecycle State Machine & Diagnostic Failure Telemetry
 * (TP222-CRITICAL-001, TP222-CRITICAL-006 / AT-001..AT-016).
 */

export type DiagnosticEventCode =
  | 'TP-ERR-1001'
  | 'TP-ERR-1002'
  | 'TP-ERR-1003'
  | 'TP-ERR-1004'
  | 'TP-ERR-1005'
  | 'TP-ERR-1006'
  | 'TP-ERR-1007'
  | 'TP-ERR-1008'
  | 'TP-ERR-1009'
  | 'TP-ERR-1010'

export interface DiagnosticEvent {
  event_code: DiagnosticEventCode
  severity: 'CRITICAL' | 'HIGH' | 'WARN'
  title: string
  detail: string
  remediation: string
  timestamp: string
}

export type AssessmentLifecycleStatus =
  | 'CREATED'
  | 'QUEUED'
  | 'RUNNING'
  | 'FAILED'
  | 'COMPLETED_NO_WORK'
  | 'COMPLETED_UNVERIFIED'
  | 'COMPLETED_VERIFIED'
  | 'RELEASE_BLOCKED'

export type ReportExportBehavior =
  | 'STATUS_ONLY'
  | 'PROGRESS_REPORT'
  | 'DIAGNOSTIC_FAILURE_REPORT'
  | 'UNVERIFIED_ASSESSMENT_REPORT'
  | 'SECURITY_ASSESSMENT_REPORT'

export function getExportBehaviorForLifecycle(status: AssessmentLifecycleStatus): {
  export_behavior: ReportExportBehavior
  export_eligible_as_completed_assessment: boolean
  http_status_for_report_endpoint: number
} {
  switch (status) {
    case 'CREATED':
    case 'QUEUED':
      return {
        export_behavior: 'STATUS_ONLY',
        export_eligible_as_completed_assessment: false,
        http_status_for_report_endpoint: 409
      }
    case 'RUNNING':
      return {
        export_behavior: 'PROGRESS_REPORT',
        export_eligible_as_completed_assessment: false,
        http_status_for_report_endpoint: 409
      }
    case 'FAILED':
    case 'COMPLETED_NO_WORK':
    case 'RELEASE_BLOCKED':
      return {
        export_behavior: 'DIAGNOSTIC_FAILURE_REPORT',
        export_eligible_as_completed_assessment: false,
        http_status_for_report_endpoint: 200
      }
    case 'COMPLETED_UNVERIFIED':
      return {
        export_behavior: 'UNVERIFIED_ASSESSMENT_REPORT',
        export_eligible_as_completed_assessment: false,
        http_status_for_report_endpoint: 200
      }
    case 'COMPLETED_VERIFIED':
      return {
        export_behavior: 'SECURITY_ASSESSMENT_REPORT',
        export_eligible_as_completed_assessment: true,
        http_status_for_report_endpoint: 200
      }
  }
}

export function evaluateAssessmentDiagnostics(params: {
  scanId: number
  requestedTargetHint?: string | null
  requestedTargetsCount?: number
  recordedSubmittedTargets: number
  uniqueAssetsCount: number
  verifiedObservationsCount: number
  verifiedExecutedEnginesCount: number
  persistenceFailed?: boolean
  apiConnectionFailed?: boolean
  hasRealCryptoManifest: boolean
  riskScore100: number | null
  isReportGeneration?: boolean
  blockingFailuresCount?: number
  timestampIso?: string
}): {
  lifecycle_status: AssessmentLifecycleStatus
  export_behavior: ReportExportBehavior
  is_valid_assessment: boolean
  diagnostic_events: DiagnosticEvent[]
} {
  const ts = params.timestampIso || new Date().toISOString()
  const events: DiagnosticEvent[] = []
  const reqCount = Math.max(0, Number(params.requestedTargetsCount ?? (params.requestedTargetHint ? 1 : 0)))

  if (!Number.isFinite(params.scanId) || params.scanId <= 0) {
    events.push({
      event_code: 'TP-ERR-1001',
      severity: 'CRITICAL',
      title: 'Assessment identifier missing or invalid',
      detail: `Received scan_id=${params.scanId}; persistent scans require a positive backend-minted identifier.`,
      remediation: 'Create and persist the assessment via POST /api/assessments before triggering execution or export.',
      timestamp: ts
    })
  }

  if ((reqCount > 0 || Boolean((params.requestedTargetHint || '').trim())) && params.recordedSubmittedTargets === 0) {
    events.push({
      event_code: 'TP-ERR-1002',
      severity: 'CRITICAL',
      title: 'Requested scope not persisted',
      detail: `Requested scope (${params.requestedTargetHint || `${reqCount} target(s)`}) was not persisted in submitted_targets (recorded=0).`,
      remediation: 'Verify POST /api/assessments persists requested_targets before worker dispatch.',
      timestamp: ts
    })
  }

  if (params.recordedSubmittedTargets === 0 || params.uniqueAssetsCount === 0) {
    events.push({
      event_code: 'TP-ERR-1003',
      severity: 'CRITICAL',
      title: 'Empty target inventory',
      detail: `Authoritative dataset contains ${params.recordedSubmittedTargets} submitted target(s) and ${params.uniqueAssetsCount} asset(s).`,
      remediation: 'Provide >=1 valid HTTP/HTTPS target URL and confirm asset discovery completed.',
      timestamp: ts
    })
  }

  if (params.verifiedObservationsCount === 0) {
    events.push({
      event_code: 'TP-ERR-1004',
      severity: 'CRITICAL',
      title: 'No scanner observations',
      detail: '0 HTTP responses and 0 TLS handshakes were recorded for this assessment.',
      remediation: 'Inspect target reachability and cloud/worker execution telemetry.',
      timestamp: ts
    })
  }

  if (params.verifiedExecutedEnginesCount === 0 || params.apiConnectionFailed) {
    events.push({
      event_code: 'TP-ERR-1005',
      severity: 'CRITICAL',
      title: 'Worker execution unverified',
      detail: params.apiConnectionFailed
        ? 'API connection failure prevented assessment execution against any scanner worker.'
        : '0/7 registered engines proved target execution with persisted artifacts (0 targets processed).',
      remediation: 'Verify /api/workers/status and re-run through POST /api/assessments.',
      timestamp: ts
    })
  }

  if (params.persistenceFailed) {
    events.push({
      event_code: 'TP-ERR-1006',
      severity: 'CRITICAL',
      title: 'Assessment persistence failure',
      detail: 'Durable Vercel Private Blob storage failed to persist the assessment record or execution artifacts.',
      remediation: 'Check BLOB_READ_WRITE_TOKEN connectivity and retry assessment creation.',
      timestamp: ts
    })
  }

  if (!params.hasRealCryptoManifest) {
    events.push({
      event_code: 'TP-ERR-1007',
      severity: 'CRITICAL',
      title: 'Evidence manifest missing',
      detail: 'No verified scan-specific Ed25519 manifest or detached verification bundle is attached.',
      remediation: 'Sign completed scan artifacts via EvidenceCore Ed25519 after verified execution.',
      timestamp: ts
    })
  }

  if (params.riskScore100 === null) {
    events.push({
      event_code: 'TP-ERR-1008',
      severity: 'HIGH',
      title: 'Risk calculation unavailable',
      detail: 'Deterministic RiskEngine returned null (N/A) because valid target observations are absent.',
      remediation: `Complete target probing before computing RiskEngine ${TREPATH_BUILD_MANIFEST.platform_version} metrics.`,
      timestamp: ts
    })
  }

  if (
    params.isReportGeneration &&
    (params.scanId <= 0 || params.verifiedObservationsCount === 0 || !params.hasRealCryptoManifest)
  ) {
    events.push({
      event_code: 'TP-ERR-1009',
      severity: 'CRITICAL',
      title: 'Report generated from incomplete assessment',
      detail: 'Report builder invoked on an unexecuted, unpersisted, or empty assessment record; downgraded to Diagnostic Failure Report.',
      remediation: 'Block completed security report export until lifecycle reaches COMPLETED_VERIFIED.',
      timestamp: ts
    })
  }

  if ((params.blockingFailuresCount ?? 0) > 0) {
    events.push({
      event_code: 'TP-ERR-1010',
      severity: 'CRITICAL',
      title: 'Release validation blocked',
      detail: `${params.blockingFailuresCount} blocking release gate(s) failed; FAIL_RELEASE_BLOCKED enforced.`,
      remediation: 'Resolve all failing blocking gates and re-execute assessment.',
      timestamp: ts
    })
  }

  let lifecycleStatus: AssessmentLifecycleStatus
  if (params.apiConnectionFailed || params.persistenceFailed || params.scanId <= 0) {
    lifecycleStatus = 'FAILED'
  } else if (params.verifiedObservationsCount === 0) {
    lifecycleStatus = 'COMPLETED_NO_WORK'
  } else if (!params.hasRealCryptoManifest || params.verifiedExecutedEnginesCount === 0) {
    lifecycleStatus = 'COMPLETED_UNVERIFIED'
  } else if ((params.blockingFailuresCount ?? 0) > 0) {
    lifecycleStatus = 'RELEASE_BLOCKED'
  } else {
    lifecycleStatus = 'COMPLETED_VERIFIED'
  }

  const exportMeta = getExportBehaviorForLifecycle(lifecycleStatus)
  return {
    lifecycle_status: lifecycleStatus,
    export_behavior: exportMeta.export_behavior,
    is_valid_assessment: lifecycleStatus === 'COMPLETED_VERIFIED',
    diagnostic_events: events
  }
}
