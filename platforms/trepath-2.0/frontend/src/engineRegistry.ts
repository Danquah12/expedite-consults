import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'

/**
 * TrePath — Canonical Seven-Engine Capability Registry & Execution-State Model
 * (TP222-CRITICAL-002, TP222-CRITICAL-006 / AT-007, AT-008, AT-017).
 *
 * Enforces strict separation between:
 *   - All 7 canonical scanner engines (EVE & OpenVAS never merged)
 *   - Execution outcome states (COMPLETED_WITH_RESULTS vs COMPLETED_NO_FINDINGS vs COMPLETED_NO_WORK vs NOT_EXECUTED vs UNVERIFIED)
 *   - 6 independent infrastructure dimensions (Deployment, Worker Health, Assessment Attachment, Authorization, Execution, Evidence)
 */

export type EngineCategory =
  | 'NON_INTRUSIVE'
  | 'NON_INTRUSIVE_HANDSHAKE'
  | 'ACTIVE_NETWORK'
  | 'ACTIVE_CVE_TEMPLATE'
  | 'ACTIVE_WEB_DAST'
  | 'ACTIVE_EXPLOITATION'
  | 'ACTIVE_NVT'

export type CanonicalEngineId =
  | 'ENG-HTTP-SEMANTIC'
  | 'ENG-TLS-DEEP'
  | 'ENG-NMAP'
  | 'ENG-NUCLEI'
  | 'ENG-ZAP'
  | 'ENG-EVE'
  | 'ENG-OPENVAS'

export type EngineExecutionState =
  | 'REGISTERED'
  | 'AVAILABLE'
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED_WITH_RESULTS'
  | 'COMPLETED_NO_FINDINGS'
  | 'COMPLETED_NO_WORK'
  | 'FAILED'
  | 'BLOCKED'
  | 'NOT_EXECUTED'
  | 'UNVERIFIED'

export interface InfrastructureStateDimensions {
  deployment: 'PROVISIONED' | 'UNPROVISIONED' | 'UNKNOWN_UNVERIFIED'
  worker_health: 'HEALTHY' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN_UNVERIFIED'
  assessment_attachment: 'ATTACHED' | 'NOT_ATTACHED'
  authorization: 'AUTHORIZED' | 'WITHHELD_NO_OWNER_AUTH' | 'NOT_EVALUATED'
  execution: EngineExecutionState
  evidence: 'VERIFIED' | 'UNVERIFIED' | 'MISSING'
}

export interface CanonicalEngineSpec {
  engine_id: CanonicalEngineId
  sensor_engine: string
  category: EngineCategory
  is_active_scanner: boolean
  execution_layer: 'cloud_fluid_compute' | 'isolated_cloud_worker'
  binary_name: string
  description: string
}

export const CANONICAL_SEVEN_ENGINE_REGISTRY: readonly CanonicalEngineSpec[] = [
  {
    engine_id: 'ENG-HTTP-SEMANTIC',
    sensor_engine: `TrePath Cloud Semantic HTTP Engine ${TREPATH_BUILD_MANIFEST.platform_version}`,
    category: 'NON_INTRUSIVE',
    is_active_scanner: false,
    execution_layer: 'cloud_fluid_compute',
    binary_name: `node-http-semantic-${TREPATH_BUILD_MANIFEST.platform_version}`,
    description: 'Full-header semantic CSP, HSTS, Clickjacking, nosniff, CORS, and cookie analysis'
  },
  {
    engine_id: 'ENG-TLS-DEEP',
    sensor_engine: `TrePath Raw-Wire TLS/X.509 Configuration Auditor ${TREPATH_BUILD_MANIFEST.platform_version}`,
    category: 'NON_INTRUSIVE_HANDSHAKE',
    is_active_scanner: false,
    execution_layer: 'cloud_fluid_compute',
    binary_name: `node-raw-tls-wire-${TREPATH_BUILD_MANIFEST.platform_version}`,
    description: 'TLS 1.0–1.3 protocol matrix, weak cipher probes, X.509 chain/key-strength inspection, OCSP/SCT checks, and raw TCP ClientHello server-rejection verification'
  },
  {
    engine_id: 'ENG-NMAP',
    sensor_engine: 'Nmap + NSE Service & Port Scanner',
    category: 'ACTIVE_NETWORK',
    is_active_scanner: true,
    execution_layer: 'isolated_cloud_worker',
    binary_name: 'nmap',
    description: 'Active TCP service version fingerprinting and NSE script execution'
  },
  {
    engine_id: 'ENG-NUCLEI',
    sensor_engine: 'ProjectDiscovery Nuclei v3 + httpx',
    category: 'ACTIVE_CVE_TEMPLATE',
    is_active_scanner: true,
    execution_layer: 'isolated_cloud_worker',
    binary_name: 'nuclei',
    description: 'Active YAML template vulnerability and misconfiguration validation'
  },
  {
    engine_id: 'ENG-ZAP',
    sensor_engine: 'OWASP ZAP Headless Active DAST',
    category: 'ACTIVE_WEB_DAST',
    is_active_scanner: true,
    execution_layer: 'isolated_cloud_worker',
    binary_name: 'zap.sh',
    description: 'Active web application spidering and injection/authentication DAST scanning'
  },
  {
    engine_id: 'ENG-EVE',
    sensor_engine: `TrePath EVE ${TREPATH_BUILD_MANIFEST.platform_version} Bounded Exploitation Verifier`,
    category: 'ACTIVE_EXPLOITATION',
    is_active_scanner: true,
    execution_layer: 'isolated_cloud_worker',
    binary_name: 'eve_verifier.py',
    description: 'Non-destructive bounded proof-of-concept exploit verification (SQLi, XSS, BFLA, IDOR, Path Traversal)'
  },
  {
    engine_id: 'ENG-OPENVAS',
    sensor_engine: 'OpenVAS / NASL & NVT Network Vulnerability Engine',
    category: 'ACTIVE_NVT',
    is_active_scanner: true,
    execution_layer: 'isolated_cloud_worker',
    binary_name: 'openvas-nasl',
    description: 'Active Network Vulnerability Tests (NASL / NVT / Nikto web-server vulnerability checks)'
  }
] as const

export type ScannerMaturityStageStatus = 'PASS' | 'LIMITED' | 'PENDING' | 'NOT_APPLICABLE' | 'FAIL'

export interface ScannerMaturityStages {
  stage_1_installed: ScannerMaturityStageStatus
  stage_2_started: ScannerMaturityStageStatus
  stage_3_target_acquired: ScannerMaturityStageStatus
  stage_4_tests_executed: ScannerMaturityStageStatus
  stage_5_results_parsed: ScannerMaturityStageStatus
  stage_6_controls_validated: ScannerMaturityStageStatus
  stage_7_independently_verified: ScannerMaturityStageStatus
}

export interface ScannerMaturitySummary {
  stages: ScannerMaturityStages
  completed_stages: number
  total_stages: 7
  tests_executed_count: number
  positive_controls_count: number
  negative_controls_count: number
  maturity_label: string
}

export interface EngineExecutionRecord {
  engine_id: CanonicalEngineId
  sensor_engine: string
  category: EngineCategory
  is_active_scanner: boolean
  operational_status: string
  execution_state?: EngineExecutionState
  targets_processed?: number
  observations_recorded?: number
  infrastructure_state?: InfrastructureStateDimensions
  binary_version: string
  worker_id: string
  job_id: string
  exit_status: string
  started_at: string | null
  completed_at: string | null
  executed_scope: string
  coverage_impact: string
  raw_artifact_id?: string | null
  maturity?: ScannerMaturitySummary
}

export interface SeparatedCoverageMetrics {
  registry_engine_total: 7
  non_intrusive_total: 2
  active_total: 5
  non_intrusive_executed: number
  active_executed: number
  total_executed: number
  non_intrusive_execution_pct: number
  active_execution_pct: number
  total_registered_execution_pct: number
  installed_coverage_pct: number
  operational_coverage_pct: number
  execution_coverage_pct: number
  applicable_coverage_pct: number
  installed_count: string
  operational_count: string
  executed_count: string
  applicable_executed_count: string
  coverage_distinction_notice: string
}

/**
 * Verifies whether an execution record proves actual target work occurred.
 * Processes that exited 0 with 0 processed targets (COMPLETED_NO_WORK),
 * synthetic JOB-*-0 IDs, or empty scopes NEVER count as verified execution.
 */
export function isEngineRecordVerifiedExecuted(rec: Partial<EngineExecutionRecord> | null | undefined): boolean {
  if (!rec) return false
  const jobId = String(rec.job_id || '').trim().toUpperCase()
  if (!jobId || jobId === 'NONE' || jobId === 'NOT_SCHEDULED' || jobId === 'JOB-HTTP-0' || jobId === 'JOB-TLS-0') {
    return false
  }
  const hasExplicitCounts = rec.targets_processed !== undefined || rec.observations_recorded !== undefined
  const processedAny = (rec.targets_processed ?? 0) > 0 || (rec.observations_recorded ?? 0) > 0

  if (rec.execution_state) {
    const validDone = rec.execution_state === 'COMPLETED_WITH_RESULTS' || rec.execution_state === 'COMPLETED_NO_FINDINGS'
    if (!validDone) return false
    return !hasExplicitCounts || processedAny
  }

  const opStatus = String(rec.operational_status || '')
  if (!opStatus.startsWith('EXECUTED')) return false
  if (hasExplicitCounts && !processedAny) return false
  const scope = String(rec.executed_scope || '')
  if (scope.startsWith('0 ') || scope.includes('0/0 URLs') || scope.includes('0 origin(s)')) return false
  return true
}

export function buildUnverifiedSevenEngineLedger(
  reason: string,
  activeInfraKnown?: { provisioned: boolean; healthy: boolean } | null
): EngineExecutionRecord[] {
  const deployState: InfrastructureStateDimensions['deployment'] =
    activeInfraKnown === undefined || activeInfraKnown === null
      ? 'UNKNOWN_UNVERIFIED'
      : activeInfraKnown.provisioned
      ? 'PROVISIONED'
      : 'UNPROVISIONED'
  const healthState: InfrastructureStateDimensions['worker_health'] =
    activeInfraKnown === undefined || activeInfraKnown === null
      ? 'UNKNOWN_UNVERIFIED'
      : activeInfraKnown.healthy
      ? 'HEALTHY'
      : 'OFFLINE'

  return CANONICAL_SEVEN_ENGINE_REGISTRY.map(spec => ({
    engine_id: spec.engine_id,
    sensor_engine: spec.sensor_engine,
    category: spec.category,
    is_active_scanner: spec.is_active_scanner,
    operational_status: 'NOT_EXECUTED (NO_VERIFIED_TARGET_EXECUTION)',
    execution_state: 'NOT_EXECUTED',
    targets_processed: 0,
    observations_recorded: 0,
    infrastructure_state: {
      deployment: spec.is_active_scanner ? deployState : 'UNKNOWN_UNVERIFIED',
      worker_health: spec.is_active_scanner ? healthState : 'UNKNOWN_UNVERIFIED',
      assessment_attachment: 'NOT_ATTACHED',
      authorization: 'NOT_EVALUATED',
      execution: 'NOT_EXECUTED',
      evidence: 'MISSING'
    },
    binary_version: spec.binary_name,
    worker_id: 'NOT_ASSIGNED',
    job_id: 'NONE',
    exit_status: 'NOT_EXECUTED',
    started_at: null,
    completed_at: null,
    executed_scope: '0 targets processed (0 verified observations)',
    coverage_impact: reason,
    raw_artifact_id: null
  }))
}

export function computeCanonicalSevenEngineCoverage(
  ledger: EngineExecutionRecord[],
  activeWorkerOnline: boolean
): SeparatedCoverageMetrics {
  const byId = new Map<string, EngineExecutionRecord>()
  for (const row of ledger) {
    byId.set(row.engine_id, row)
  }

  let nonIntrusiveExec = 0
  let activeExec = 0
  for (const spec of CANONICAL_SEVEN_ENGINE_REGISTRY) {
    const rec = byId.get(spec.engine_id)
    if (isEngineRecordVerifiedExecuted(rec)) {
      if (spec.is_active_scanner) activeExec++
      else nonIntrusiveExec++
    }
  }

  const totalExec = nonIntrusiveExec + activeExec
  const nonIntrusivePct = Number(((nonIntrusiveExec / 2) * 100).toFixed(1))
  const activePct = Number(((activeExec / 5) * 100).toFixed(1))
  const totalPct = Number(((totalExec / 7) * 100).toFixed(1))
  const operationalEngines = activeWorkerOnline ? 7 : 2
  const operationalPct = Number(((operationalEngines / 7) * 100).toFixed(1))

  return {
    registry_engine_total: 7,
    non_intrusive_total: 2,
    active_total: 5,
    non_intrusive_executed: nonIntrusiveExec,
    active_executed: activeExec,
    total_executed: totalExec,
    non_intrusive_execution_pct: nonIntrusivePct,
    active_execution_pct: activePct,
    total_registered_execution_pct: totalPct,
    installed_coverage_pct: 100.0,
    operational_coverage_pct: operationalPct,
    execution_coverage_pct: totalPct,
    applicable_coverage_pct: activeExec > 0 ? totalPct : nonIntrusivePct,
    installed_count: '7/7 Canonical Registered Capabilities (2 Cloud Non-Intrusive + 5 Isolated Active)',
    operational_count: `${operationalEngines}/7 (${activeWorkerOnline ? 'All 7 Cloud & Isolated Active Engines Operational' : '2 Cloud Non-Intrusive Online 24/7; 5 Active Engines Require Authorized Worker Run'})`,
    executed_count: `${totalExec}/7 Registered Engines (Non-Intrusive: ${nonIntrusiveExec}/2 [${nonIntrusivePct}%] | Active: ${activeExec}/5 [${activePct}%])`,
    applicable_executed_count:
      totalExec === 0
        ? '0/7 (NO_VERIFIED_TARGET_EXECUTION)'
        : activeExec > 0
        ? `${totalExec}/7 (Full Active + Non-Intrusive Scope)`
        : `${nonIntrusiveExec}/2 (Limited Non-Intrusive HTTP/TLS Only)`,
    coverage_distinction_notice:
      'Engine execution percentage reflects how many of the 7 registered scanner capabilities processed >=1 target with persisted evidence — NOT the percentage of all possible vulnerabilities assessed (Gate TP222-AT-019).'
  }
}

export function evaluateScannerMaturity(params: {
  installed: boolean
  started: boolean
  targetsProcessed: number
  testsExecutedCount: number
  resultsParsed: boolean
  positiveControlsCount: number
  negativeControlsCount: number
  externallyAttested: boolean
}): ScannerMaturitySummary {
  const s1: ScannerMaturityStageStatus = params.installed ? 'PASS' : 'FAIL'
  const s2: ScannerMaturityStageStatus = params.started ? 'PASS' : params.installed ? 'FAIL' : 'NOT_APPLICABLE'
  const s3: ScannerMaturityStageStatus = params.targetsProcessed > 0 ? 'PASS' : params.started ? 'FAIL' : 'NOT_APPLICABLE'
  const s4: ScannerMaturityStageStatus = params.testsExecutedCount > 0 ? 'PASS' : params.started ? 'LIMITED' : 'NOT_APPLICABLE'
  const s5: ScannerMaturityStageStatus = params.resultsParsed ? 'PASS' : params.started ? 'FAIL' : 'NOT_APPLICABLE'
  const s6: ScannerMaturityStageStatus =
    params.positiveControlsCount > 0 && params.negativeControlsCount > 0
      ? 'PASS'
      : params.positiveControlsCount > 0 || params.negativeControlsCount > 0
      ? 'LIMITED'
      : 'NOT_APPLICABLE'
  const s7: ScannerMaturityStageStatus = params.externallyAttested ? 'PASS' : 'PENDING'

  const stages: ScannerMaturityStages = {
    stage_1_installed: s1,
    stage_2_started: s2,
    stage_3_target_acquired: s3,
    stage_4_tests_executed: s4,
    stage_5_results_parsed: s5,
    stage_6_controls_validated: s6,
    stage_7_independently_verified: s7
  }
  const completedStages = Object.values(stages).filter((v) => v === 'PASS').length
  return {
    stages,
    completed_stages: completedStages,
    total_stages: 7,
    tests_executed_count: Math.max(0, Math.round(params.testsExecutedCount)),
    positive_controls_count: Math.max(0, Math.round(params.positiveControlsCount)),
    negative_controls_count: Math.max(0, Math.round(params.negativeControlsCount)),
    maturity_label: `STAGE_${completedStages}_OF_7 (${s7 === 'PASS' ? 'EXTERNALLY_ATTESTED' : 'AWAITING_EXTERNAL_ATTESTATION'})`
  }
}
