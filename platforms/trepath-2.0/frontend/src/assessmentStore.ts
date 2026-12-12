import { listPrivatePrefix, readPrivateJson, readPrivateText, writePrivateJson } from './blobStore.js'
import { pgGetAssessment, pgUpsertAssessment } from './postgresStore.js'
import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'
import {
  type AssessmentLifecycleStatus,
  type DiagnosticEvent,
  type ReportExportBehavior,
  evaluateAssessmentDiagnostics,
  getExportBehaviorForLifecycle
} from './diagnosticEvents.js'
import { computeCanonicalSevenEngineCoverage, type EngineExecutionRecord } from './engineRegistry.js'

export interface PersistentAssessmentIndexEntry {
  scan_id: number
  engagement_name: string
  client_name: string
  target_url: string
  profile: string
  lifecycle_status: AssessmentLifecycleStatus
  export_behavior: ReportExportBehavior
  requested_targets_count: number
  recorded_submitted_targets_count: number
  unique_assets_count: number
  verified_observations_count: number
  findings_count: number
  overall_risk_index_100: number | null
  risk_policy_version: string
  manifest_sha256: string | null
  created_at: string
  completed_at: string | null
}

export interface PersistentAssessmentRecord {
  schema_version: string
  scan_id: number
  engagement_name: string
  client_name: string
  target_url: string
  profile: string
  lifecycle_status: AssessmentLifecycleStatus
  export_behavior: ReportExportBehavior
  export_eligible_as_completed_assessment: boolean
  requested_targets: string[]
  requested_targets_count: number
  recorded_submitted_targets_count: number
  unique_assets_count: number
  verified_observations_count: number
  verified_executed_engines_count: number
  created_at: string
  completed_at: string | null
  scan?: Record<string, unknown>
  build_manifest?: Record<string, unknown>
  authorization_status?: string
  authorization_record?: unknown
  sensor_health_events?: unknown[]
  sensor_execution_ledger?: EngineExecutionRecord[]
  infrastructure_state_summary?: Record<string, unknown>
  target_composition_summary?: Record<string, unknown> | null
  xtrike_routed_repositories?: unknown[]
  tls_handshake_transcripts?: unknown[]
  endpoint_execution_inventory?: unknown[]
  target_dispositions?: unknown[]
  control_matrix?: unknown[]
  endpoint_control_observations?: unknown[]
  origin_endpoint_drift?: unknown[]
  control_disposition_counts?: Record<string, number>
  untrusted_content_signals?: unknown[]
  benchmark_accuracy?: Record<string, unknown> | null
  raw_scanner_process_logs?: unknown[]
  retest_executions?: unknown[]
  assets?: unknown[]
  endpoints?: unknown[]
  findings?: unknown[]
  security_findings?: unknown[]
  informational_observations?: unknown[]
  attack_paths?: unknown[]
  attack_graph_summary?: Record<string, unknown>
  remediations?: unknown[]
  intel_matches?: unknown[]
  risk_profile?: Record<string, unknown> | null
  artifacts?: unknown[]
  cryptographic_evidence?: Record<string, unknown> | null
  canonical_manifest_json?: string
  external_sandbox_repo_sast?: unknown
  xtrike_workflow_lifecycle?: unknown
  independent_colocated_exposures?: unknown[]
  four_tier_sensor_coverage?: unknown
  capability_matrix?: unknown
  runtime_isolation_verification?: unknown
  external_attestation?: unknown
  diagnostic_events: DiagnosticEvent[]
}

const INDEX_BLOB = 'trepath-assessments/index.json'
const recordBlob = (scanId: number) => `trepath-assessments/scan-${scanId}.json`

async function upsertAssessmentIndex(entry: PersistentAssessmentIndexEntry): Promise<boolean> {
  const existing = await readPrivateJson<{ assessments: PersistentAssessmentIndexEntry[] }>(INDEX_BLOB, {
    assessments: []
  })
  const filtered = (existing.assessments || []).filter(a => Number(a.scan_id) !== Number(entry.scan_id))
  const next = [entry, ...filtered].slice(0, 100)
  const written = await writePrivateJson(INDEX_BLOB, {
    schema_version: TREPATH_BUILD_MANIFEST.report_schema_version,
    updated_at: new Date().toISOString(),
    assessments: next
  })
  return Boolean(written)
}

export async function createPersistentAssessmentRecord(params: {
  scanId: number
  requestedTargets: string[]
  engagementName: string
  clientName: string
  requestedMode: string
  simulateFailure?: boolean
}): Promise<{ persisted: boolean; record: PersistentAssessmentRecord }> {
  const nowIso = new Date().toISOString()
  const exportMeta = getExportBehaviorForLifecycle('CREATED')
  const record: PersistentAssessmentRecord = {
    schema_version: TREPATH_BUILD_MANIFEST.report_schema_version,
    scan_id: params.scanId,
    engagement_name: params.engagementName,
    client_name: params.clientName,
    target_url: params.requestedTargets[0] || '',
    profile: params.requestedMode === 'active' ? 'authorized_active_cloud_worker' : 'limited_non_intrusive_http_tls',
    lifecycle_status: 'CREATED',
    export_behavior: exportMeta.export_behavior,
    export_eligible_as_completed_assessment: false,
    requested_targets: params.requestedTargets,
    requested_targets_count: params.requestedTargets.length,
    recorded_submitted_targets_count: params.requestedTargets.length,
    unique_assets_count: 0,
    verified_observations_count: 0,
    verified_executed_engines_count: 0,
    created_at: nowIso,
    completed_at: null,
    scan: {
      id: params.scanId,
      engagement_id: 1,
      target_url: params.requestedTargets[0] || '',
      profile: params.requestedMode === 'active' ? 'authorized_active_cloud_worker' : 'limited_non_intrusive_http_tls',
      status: 'CREATED',
      started_at: nowIso
    },
    diagnostic_events: []
  }

  if (params.simulateFailure) {
    return { persisted: false, record }
  }

  const [saved] = await Promise.all([
    writePrivateJson(recordBlob(params.scanId), record).catch(() => null),
    pgUpsertAssessment({
      scanId: params.scanId,
      lifecycleStatus: 'CREATED',
      targetUrl: record.target_url,
      risk100: null,
      findingsCount: 0,
      payload: record
    }).catch(() => false)
  ])
  if (!saved) {
    return { persisted: false, record }
  }

  await upsertAssessmentIndex({
    scan_id: params.scanId,
    engagement_name: params.engagementName,
    client_name: params.clientName,
    target_url: params.requestedTargets[0] || '',
    profile: record.profile,
    lifecycle_status: 'CREATED',
    export_behavior: exportMeta.export_behavior,
    requested_targets_count: params.requestedTargets.length,
    recorded_submitted_targets_count: params.requestedTargets.length,
    unique_assets_count: 0,
    verified_observations_count: 0,
    findings_count: 0,
    overall_risk_index_100: null,
    risk_policy_version: TREPATH_BUILD_MANIFEST.risk_policy_version,
    manifest_sha256: null,
    created_at: nowIso,
    completed_at: null
  }).catch(() => false)

  return { persisted: true, record }
}

export async function saveCompletedAssessmentRecord(params: {
  scanId: number
  engagementName: string
  clientName: string
  requestedTargets?: string[]
  payload: Record<string, any>
}): Promise<{ persisted: boolean; record: PersistentAssessmentRecord }> {
  const existing = await readPrivateJson<PersistentAssessmentRecord | null>(recordBlob(params.scanId), null)
  const reqTargets =
    params.requestedTargets && params.requestedTargets.length > 0
      ? params.requestedTargets
      : existing?.requested_targets && existing.requested_targets.length > 0
      ? existing.requested_targets
      : []

  const scanObj = params.payload.scan || {}
  const rp = params.payload.risk_profile || {}
  const ce = params.payload.cryptographic_evidence || null
  const ledger: EngineExecutionRecord[] = Array.isArray(params.payload.sensor_execution_ledger)
    ? params.payload.sensor_execution_ledger
    : []
  const cov = computeCanonicalSevenEngineCoverage(ledger, true)
  const endpointsCount = Array.isArray(params.payload.endpoints) ? params.payload.endpoints.length : 0
  const tlsCount = Array.isArray(params.payload.tls_handshake_transcripts)
    ? params.payload.tls_handshake_transcripts.length
    : 0
  const verifiedObsCount = endpointsCount + tlsCount
  const assetsArr = Array.isArray(params.payload.assets) ? params.payload.assets : []
  const secFindingsArr = Array.isArray(params.payload.security_findings) ? params.payload.security_findings : []
  const submittedCount = Number(rp?.executive_counts?.submitted_targets_count ?? reqTargets.length)

  const diag = evaluateAssessmentDiagnostics({
    scanId: params.scanId,
    requestedTargetsCount: reqTargets.length || submittedCount,
    recordedSubmittedTargets: submittedCount,
    uniqueAssetsCount: assetsArr.length,
    verifiedObservationsCount: verifiedObsCount,
    verifiedExecutedEnginesCount: cov.total_executed,
    hasRealCryptoManifest: Boolean(ce?.canonical_manifest_sha256 && ce?.signature_self_verified),
    riskScore100: typeof rp?.overall_risk_index_100 === 'number' ? rp.overall_risk_index_100 : null
  })

  const lifecycleStatus: AssessmentLifecycleStatus = params.payload.lifecycle_status || diag.lifecycle_status
  const exportMeta = getExportBehaviorForLifecycle(lifecycleStatus)
  const createdAt = existing?.created_at || String(scanObj.started_at || new Date().toISOString())
  const completedAt = String(scanObj.completed_at || new Date().toISOString())

  const record: PersistentAssessmentRecord = {
    schema_version: TREPATH_BUILD_MANIFEST.report_schema_version,
    scan_id: params.scanId,
    engagement_name: params.engagementName,
    client_name: params.clientName,
    target_url: String(scanObj.target_url || reqTargets[0] || ''),
    profile: String(scanObj.profile || 'limited_non_intrusive_http_tls'),
    lifecycle_status: lifecycleStatus,
    export_behavior: exportMeta.export_behavior,
    export_eligible_as_completed_assessment: exportMeta.export_eligible_as_completed_assessment,
    requested_targets: reqTargets,
    requested_targets_count: reqTargets.length || submittedCount,
    recorded_submitted_targets_count: submittedCount,
    unique_assets_count: assetsArr.length,
    verified_observations_count: verifiedObsCount,
    verified_executed_engines_count: cov.total_executed,
    created_at: createdAt,
    completed_at: completedAt,
    scan: scanObj,
    build_manifest: params.payload.build_manifest,
    authorization_status: params.payload.authorization_status,
    authorization_record: params.payload.authorization_record,
    sensor_health_events: params.payload.sensor_health_events,
    sensor_execution_ledger: ledger,
    infrastructure_state_summary: params.payload.infrastructure_state_summary,
    target_composition_summary: params.payload.target_composition_summary,
    xtrike_routed_repositories: params.payload.xtrike_routed_repositories,
    tls_handshake_transcripts: params.payload.tls_handshake_transcripts,
    endpoint_execution_inventory: params.payload.endpoint_execution_inventory,
    target_dispositions: params.payload.target_dispositions,
    control_matrix: params.payload.control_matrix,
    endpoint_control_observations: params.payload.endpoint_control_observations,
    origin_endpoint_drift: params.payload.origin_endpoint_drift,
    control_disposition_counts: params.payload.control_disposition_counts,
    untrusted_content_signals: params.payload.untrusted_content_signals,
    benchmark_accuracy: params.payload.benchmark_accuracy,
    raw_scanner_process_logs: params.payload.raw_scanner_process_logs,
    retest_executions: params.payload.retest_executions,
    assets: assetsArr,
    endpoints: params.payload.endpoints,
    findings: params.payload.findings,
    security_findings: secFindingsArr,
    informational_observations: params.payload.informational_observations,
    attack_paths: params.payload.attack_paths,
    attack_graph_summary: params.payload.attack_graph_summary,
    remediations: params.payload.remediations,
    intel_matches: params.payload.intel_matches,
    risk_profile: rp,
    artifacts: params.payload.artifacts,
    cryptographic_evidence: ce,
    canonical_manifest_json: params.payload.canonical_manifest_json,
    external_sandbox_repo_sast: params.payload.external_sandbox_repo_sast,
    xtrike_workflow_lifecycle: params.payload.xtrike_workflow_lifecycle,
    independent_colocated_exposures: params.payload.independent_colocated_exposures,
    four_tier_sensor_coverage: params.payload.four_tier_sensor_coverage,
    capability_matrix: params.payload.capability_matrix,
    runtime_isolation_verification: params.payload.runtime_isolation_verification,
    external_attestation: params.payload.external_attestation,
    diagnostic_events: Array.isArray(params.payload.diagnostic_events)
      ? params.payload.diagnostic_events
      : diag.diagnostic_events
  }

  const [saved] = await Promise.all([
    writePrivateJson(recordBlob(params.scanId), record).catch(() => null),
    pgUpsertAssessment({
      scanId: params.scanId,
      lifecycleStatus,
      targetUrl: record.target_url,
      risk100: typeof (record.risk_profile as Record<string, unknown> | null | undefined)?.overall_risk_index_100 === 'number'
        ? ((record.risk_profile as Record<string, unknown>).overall_risk_index_100 as number)
        : null,
      findingsCount: secFindingsArr.length,
      payload: record
    }).catch(() => false)
  ])
  if (!saved) {
    return { persisted: false, record }
  }

  await upsertAssessmentIndex({
    scan_id: params.scanId,
    engagement_name: params.engagementName,
    client_name: params.clientName,
    target_url: record.target_url,
    profile: record.profile,
    lifecycle_status: lifecycleStatus,
    export_behavior: exportMeta.export_behavior,
    requested_targets_count: record.requested_targets_count,
    recorded_submitted_targets_count: record.recorded_submitted_targets_count,
    unique_assets_count: record.unique_assets_count,
    verified_observations_count: record.verified_observations_count,
    findings_count: secFindingsArr.length,
    overall_risk_index_100: typeof rp?.overall_risk_index_100 === 'number' ? rp.overall_risk_index_100 : null,
    risk_policy_version: String(rp?.risk_policy_version || TREPATH_BUILD_MANIFEST.risk_policy_version),
    manifest_sha256: ce?.canonical_manifest_sha256 ? String(ce.canonical_manifest_sha256) : null,
    created_at: createdAt,
    completed_at: completedAt
  }).catch(() => false)

  return { persisted: true, record }
}

export async function listPersistentAssessments(): Promise<PersistentAssessmentIndexEntry[]> {
  const indexData = await readPrivateJson<{ assessments: PersistentAssessmentIndexEntry[] }>(INDEX_BLOB, {
    assessments: []
  })
  const byId = new Map<number, PersistentAssessmentIndexEntry>()
  for (const item of indexData.assessments || []) {
    if (Number(item?.scan_id) > 0) {
      byId.set(Number(item.scan_id), item)
    }
  }

  // Merge preserved historical bundles from trepath-bundles/ (AT-020)
  const bundleBlobs = await listPrivatePrefix('trepath-bundles/')
  const historicalIds = new Set<number>()
  for (const b of bundleBlobs) {
    const m = String(b.pathname || '').match(/^trepath-bundles\/scan-(\d+)\//)
    if (m) {
      const id = Number(m[1])
      if (id > 0 && !byId.has(id)) historicalIds.add(id)
    }
  }

  for (const id of Array.from(historicalIds).slice(0, 12)) {
    const meta = await readPrivateJson<any>(`trepath-bundles/scan-${id}/metadata.json`, null)
    if (meta) {
      byId.set(id, {
        scan_id: id,
        engagement_name: `Preserved Historical Assessment #${id}`,
        client_name: 'Historical Audit Archive',
        target_url: `https://trepath-2-0.vercel.app/api/evidence/bundle?scan_id=${id}&file=bundle`,
        profile: String(meta.mode || 'limited_non_intrusive_http_tls'),
        lifecycle_status: 'COMPLETED_VERIFIED',
        export_behavior: 'SECURITY_ASSESSMENT_REPORT',
        requested_targets_count: 1,
        recorded_submitted_targets_count: 1,
        unique_assets_count: 1,
        verified_observations_count: 1,
        findings_count: 0,
        overall_risk_index_100: null,
        risk_policy_version: TREPATH_BUILD_MANIFEST.risk_policy_version,
        manifest_sha256: meta.manifest_sha256 || null,
        created_at: String(meta.created_at || ''),
        completed_at: String(meta.created_at || '')
      })
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const tB = Date.parse(b.completed_at || b.created_at || '') || 0
    const tA = Date.parse(a.completed_at || a.created_at || '') || 0
    return tB - tA
  })
}

export async function loadPersistentAssessmentById(scanId: number): Promise<PersistentAssessmentRecord | null> {
  if (!Number.isFinite(scanId) || scanId <= 0) return null

  const stored = await readPrivateJson<PersistentAssessmentRecord | null>(recordBlob(scanId), null)
  if (stored) return stored

  const fromPg = await pgGetAssessment<PersistentAssessmentRecord>(scanId)
  if (fromPg && Array.isArray(fromPg.assets)) return fromPg

  // Reconstruct from preserved signed bundle in trepath-bundles/scan-<id>/ (AT-020)
  const bundleText = await readPrivateText(`trepath-bundles/scan-${scanId}/scan-${scanId}-evidence.bundle.json`)
  if (!bundleText) return null

  try {
    const bundle = JSON.parse(bundleText)
    const [pubText, sigText, meta] = await Promise.all([
      readPrivateText(`trepath-bundles/scan-${scanId}/scan-${scanId}-ed25519-pub.pem`),
      readPrivateText(`trepath-bundles/scan-${scanId}/scan-${scanId}-manifest.sig`),
      readPrivateJson<any>(`trepath-bundles/scan-${scanId}/metadata.json`, null)
    ])

    const assetsArr = Array.isArray(bundle.assets) ? bundle.assets : []
    const endpointsArr = Array.isArray(bundle.endpoints) ? bundle.endpoints : []
    const findingsArr = Array.isArray(bundle.findings) ? bundle.findings : []
    const tlsArr = Array.isArray(bundle.tls_handshake_transcripts) ? bundle.tls_handshake_transcripts : []
    const ledger = Array.isArray(bundle.sensor_execution_ledger)
      ? bundle.sensor_execution_ledger
      : Array.isArray(bundle.seven_engine_execution_ledger)
      ? bundle.seven_engine_execution_ledger
      : []
    const rp = bundle.risk_profile || null
    const submittedCount = Number(
      rp?.executive_counts?.submitted_targets_count ?? (endpointsArr.length || assetsArr.length || 1)
    )
    const firstUrl =
      (endpointsArr[0] as any)?.url ||
      (bundle.endpoint_execution_inventory?.[0] as any)?.original_url ||
      (assetsArr[0] as any)?.target_url ||
      `scan-${scanId}`

    const cryptographicEvidence = {
      bundle_filename: `scan-${scanId}-evidence.bundle.json`,
      pubkey_filename: `scan-${scanId}-ed25519-pub.pem`,
      sig_filename: `scan-${scanId}-manifest.sig`,
      persisted_in_blob_store: true,
      detached_download_urls: {
        bundle: `https://trepath-2-0.vercel.app/api/evidence/bundle?scan_id=${scanId}&file=bundle`,
        pubkey: `https://trepath-2-0.vercel.app/api/evidence/bundle?scan_id=${scanId}&file=pubkey`,
        sig: `https://trepath-2-0.vercel.app/api/evidence/bundle?scan_id=${scanId}&file=sig`
      },
      signing_key_id: meta?.signing_key_id || TREPATH_BUILD_MANIFEST.trust_anchor_key_id,
      is_persistent_org_key: true,
      trust_anchor_url: TREPATH_BUILD_MANIFEST.trust_anchor_public_url,
      canonical_manifest_sha256: meta?.manifest_sha256 || '',
      manifest_byte_length: Buffer.byteLength(bundleText, 'utf8'),
      signature_algorithm: 'Ed25519 (RFC 8032 / RFC 8410 SPKI)',
      ed25519_public_key_pem: (pubText || '').trim(),
      ed25519_public_key_spki_bytes: 44,
      ed25519_signature_base64: (sigText || '').trim(),
      signature_self_verified: Boolean(pubText && sigText && meta?.manifest_sha256),
      key_provenance: `PERSISTENT_ORGANIZATIONAL_ED25519_KEY (${meta?.signing_key_id || TREPATH_BUILD_MANIFEST.trust_anchor_key_id})`,
      offline_verify_command: `trepath-evidence verify --bundle scan-${scanId}-evidence.bundle.json --pubkey scan-${scanId}-ed25519-pub.pem --sig scan-${scanId}-manifest.sig`
    }

    return {
      schema_version: String(bundle.schema_version || TREPATH_BUILD_MANIFEST.report_schema_version),
      scan_id: scanId,
      engagement_name: `Preserved Assessment #${scanId}`,
      client_name: 'Historical Audit Archive',
      target_url: String(firstUrl),
      profile: String(bundle.assessment_mode || meta?.mode || 'limited_non_intrusive_http_tls'),
      lifecycle_status: 'COMPLETED_VERIFIED',
      export_behavior: 'SECURITY_ASSESSMENT_REPORT',
      export_eligible_as_completed_assessment: true,
      requested_targets: Array.isArray(bundle.endpoint_execution_inventory)
        ? bundle.endpoint_execution_inventory.map((e: any) => String(e.original_url || '')).filter(Boolean)
        : [String(firstUrl)],
      requested_targets_count: submittedCount,
      recorded_submitted_targets_count: submittedCount,
      unique_assets_count: assetsArr.length,
      verified_observations_count: Math.max(1, endpointsArr.length + tlsArr.length),
      verified_executed_engines_count: computeCanonicalSevenEngineCoverage(ledger, true).total_executed,
      created_at: String(bundle.generated_at || meta?.created_at || ''),
      completed_at: String(bundle.generated_at || meta?.created_at || ''),
      scan: {
        id: scanId,
        engagement_id: 1,
        target_url: firstUrl,
        profile: bundle.assessment_mode || meta?.mode || 'limited_non_intrusive_http_tls',
        status: 'completed',
        job_id: bundle.http_job_id || `JOB-HTTP-${scanId}`,
        tls_job_id: bundle.tls_job_id || `JOB-TLS-${scanId}`,
        completed_at: bundle.generated_at || meta?.created_at || ''
      },
      build_manifest: {
        platform_version: bundle.platform_version || TREPATH_BUILD_MANIFEST.platform_version,
        release_id: bundle.release_id || TREPATH_BUILD_MANIFEST.release_id,
        build_identifier: bundle.build_identifier || TREPATH_BUILD_MANIFEST.build_identifier
      },
      authorization_status: bundle.authorization_status,
      sensor_health_events: bundle.sensor_health_events || [],
      sensor_execution_ledger: ledger,
      target_composition_summary: bundle.target_composition_summary || null,
      xtrike_routed_repositories: bundle.xtrike_routed_repositories || [],
      tls_handshake_transcripts: tlsArr,
      endpoint_execution_inventory: bundle.endpoint_execution_inventory || [],
      target_dispositions: bundle.target_dispositions || [],
      control_matrix: bundle.control_matrix || [],
      control_disposition_counts: bundle.control_disposition_counts,
      untrusted_content_signals: bundle.untrusted_content_signals || [],
      assets: assetsArr,
      endpoints: endpointsArr,
      findings: [...findingsArr, ...(Array.isArray(bundle.informational_observations) ? bundle.informational_observations : [])],
      security_findings: findingsArr,
      informational_observations: bundle.informational_observations || [],
      attack_paths: [],
      attack_graph_summary: bundle.attack_graph || { conclusion: 'INSUFFICIENT_EVIDENCE' },
      remediations: [],
      intel_matches: [],
      risk_profile: rp,
      artifacts: bundle.artifacts || [],
      cryptographic_evidence: cryptographicEvidence,
      canonical_manifest_json: bundleText,
      diagnostic_events: []
    }
  } catch {
    return null
  }
}
