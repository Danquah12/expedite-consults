import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { generateVerifiedClientPdfReport } from '../src/pdfReportBuilder.js'

const BASE_URL = (process.env.TREPATH_BASE_URL || 'https://trepath-2-0.vercel.app').replace(/\/+$/, '')

const FIVE_REPOS = [
  'https://github.com/bridgecrewio/terragoat',
  'https://github.com/Contrast-Security-OSS/NodeTestBench',
  'https://github.com/Contrast-Security-OSS/go-test-bench',
  'https://github.com/gothinkster/vue-realworld-example-app',
  'https://github.com/serde-rs/json'
]

async function fetchJson(url: string, init?: RequestInit): Promise<any> {
  const resp = await fetch(url, init)
  const text = await resp.text()
  let parsed: any = null
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error(`Non-JSON HTTP ${resp.status} from ${url}: ${text.slice(0, 300)}`)
  }
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} from ${url}: ${JSON.stringify(parsed).slice(0, 400)}`)
  }
  return parsed
}

async function main() {
  console.log(`\n=== TrePath Live Verification Suite against ${BASE_URL} ===\n`)

  // 1. TP225 Suite (10/10)
  console.log('[1/5] Checking /api/benchmark/tp225-suite ...')
  const tp225 = await fetchJson(`${BASE_URL}/api/benchmark/tp225-suite`)
  assert.equal(tp225?.summary?.total, 10, `Expected tp225 total=10, got ${tp225?.summary?.total}`)
  assert.equal(tp225?.summary?.passed, 10, `Expected tp225 passed=10, got ${tp225?.summary?.passed}`)
  assert.equal(tp225?.summary?.failed, 0, `Expected tp225 failed=0, got ${tp225?.summary?.failed}`)
  console.log(`  PASS  tp225-suite: ${tp225.summary.passed}/${tp225.summary.total} passed (0 failed)`)

  // 2. Acceptance Suite (20/20)
  console.log('[2/5] Checking /api/benchmark/acceptance-suite ...')
  const acc = await fetchJson(`${BASE_URL}/api/benchmark/acceptance-suite`)
  assert.equal(acc?.summary?.total, 20, `Expected acceptance total=20, got ${acc?.summary?.total}`)
  assert.equal(acc?.summary?.passed, 20, `Expected acceptance passed=20, got ${acc?.summary?.passed}`)
  assert.equal(acc?.summary?.failed, 0, `Expected acceptance failed=0, got ${acc?.summary?.failed}`)
  console.log(`  PASS  acceptance-suite: ${acc.summary.passed}/${acc.summary.total} passed (0 failed)`)

  // 3. 5-Repo Firecracker Active Penetration + SAST/SCA + Business Criticality
  console.log('[3/5] Running POST /api/xtrike/sandbox-active (5 repos + Firecracker 7-engine + business_criticality) ...')
  const sb = await fetchJson(`${BASE_URL}/api/xtrike/sandbox-active`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      targets: FIVE_REPOS,
      scan_mode: 'deep',
      engagement_name: 'TrePath Final Completion Live Verification',
      business_criticality: {
        tier: 'CRITICAL',
        data_classification: 'RESTRICTED_PII_PCI',
        internet_facing: true,
        owner: 'Security Engineering'
      }
    })
  })

  const scanId = Number(sb?.scan?.id || sb?.scan_id)
  assert.ok(Number.isFinite(scanId) && scanId > 0, `Invalid scanId from sandbox-active: ${scanId}`)
  assert.equal(sb?.status, 'completed', `sandbox-active did not return status=completed (got ${sb?.status})`)

  // Verify 4/4 external scanners > 0
  const byTool = sb?.external_sandbox_repo_sast?.by_tool || {}
  for (const tool of ['Semgrep', 'Gitleaks', 'Checkov', 'Trivy']) {
    assert.ok(
      Number(byTool[tool] || 0) > 0,
      `Expected external scanner ${tool} findings > 0, got ${byTool[tool]} (by_tool=${JSON.stringify(byTool)})`
    )
  }

  // Verify n=27 expanded active benchmark (14 TP, 13 TN, 0 FP, 0 FN)
  const ba = sb?.benchmark_accuracy || {}
  const tp = Number(ba.true_positives_detected)
  const tn = Number(ba.true_negatives_verified)
  const fp = Number(ba.false_positives)
  const fn = Number(ba.false_negatives)
  assert.equal(tp, 14, `Expected TP=14, got ${tp}`)
  assert.equal(tn, 13, `Expected TN=13, got ${tn}`)
  assert.equal(fp, 0, `Expected FP=0, got ${fp}`)
  assert.equal(fn, 0, `Expected FN=0, got ${fn}`)
  assert.equal(tp + fp + tn + fn, 27, `Expected active benchmark sample size n=27, got ${tp + fp + tn + fn}`)
  assert.equal(ba.precision, 1, `Expected precision=1, got ${ba.precision}`)
  assert.equal(ba.recall, 1, `Expected recall=1, got ${ba.recall}`)
  assert.equal(ba.specificity, 1, `Expected specificity=1, got ${ba.specificity}`)
  assert.equal(ba.accuracy, 1, `Expected accuracy=1, got ${ba.accuracy}`)

  // Verify 7/7 risk dimensions assessed (none NOT_ASSESSED)
  const dims: any[] = sb?.risk_profile?.risk_dimensions_breakdown || []
  assert.equal(dims.length, 7, `Expected 7 risk dimensions, got ${dims.length}`)
  assert.equal(
    sb?.risk_profile?.untested_dimensions_count,
    0,
    `Expected untested_dimensions_count=0, got ${sb?.risk_profile?.untested_dimensions_count}`
  )
  const unassessedDims = dims.filter((d) => !d?.state || String(d.state).includes('NOT_ASSESSED'))
  assert.equal(
    unassessedDims.length,
    0,
    `Expected 7/7 risk dimensions assessed, found NOT_ASSESSED: ${JSON.stringify(unassessedDims)}`
  )

  // Verify NodeTestBench is now SAST_FULL_COMPLETED
  const xRecords: any[] = sb?.xtrike_routed_repositories || []
  const nodeTb = xRecords.find((r) => String(r?.original_url || '').toLowerCase().includes('nodetestbench'))
  assert.ok(nodeTb, 'NodeTestBench missing from xtrike_records')
  assert.equal(
    nodeTb.sast_sca_execution_state,
    'SAST_FULL_COMPLETED',
    `Expected NodeTestBench SAST_FULL_COMPLETED, got ${nodeTb.sast_sca_execution_state}`
  )

  console.log(
    `  PASS  Scan #${scanId}: Semgrep=${byTool.Semgrep}, Gitleaks=${byTool.Gitleaks}, Checkov=${byTool.Checkov}, Trivy=${byTool.Trivy}`
  )
  console.log(`  PASS  Active Benchmark: n=27 (TP=${tp}, TN=${tn}, FP=${fp}, FN=${fn}, Prec/Rec/Spec/Acc=100%)`)
  console.log(`  PASS  Risk Dimensions: ${dims.length}/7 assessed (including Business Criticality)`)
  console.log(`  PASS  NodeTestBench disposition: ${nodeTb.sast_sca_execution_state}`)

  // 4. Verify persistence round-trip via /api/assessments/<scanId>/report
  console.log(`[4/5] Checking GET /api/assessments/${scanId}/report persistence round-trip ...`)
  const rep = await fetchJson(`${BASE_URL}/api/assessments/${scanId}/report`)
  const a = rep?.assessment || {}
  assert.equal(a.lifecycle_status, 'COMPLETED_VERIFIED', `Expected COMPLETED_VERIFIED, got ${a.lifecycle_status}`)
  assert.ok(a.external_sandbox_repo_sast, 'Persisted assessment missing external_sandbox_repo_sast')
  assert.ok(a.xtrike_workflow_lifecycle, 'Persisted assessment missing xtrike_workflow_lifecycle')
  assert.ok(a.capability_matrix, 'Persisted assessment missing capability_matrix')
  assert.ok(a.four_tier_sensor_coverage, 'Persisted assessment missing four_tier_sensor_coverage')
  assert.ok(Array.isArray(a.independent_colocated_exposures), 'Persisted assessment missing independent_colocated_exposures')
  assert.equal(
    Number(a.external_sandbox_repo_sast?.by_tool?.Semgrep || 0),
    Number(byTool.Semgrep),
    'Persisted Semgrep count mismatch'
  )
  console.log(`  PASS  Persistence round-trip confirmed for Scan #${scanId} (7/7 payload fields preserved)`)

  // 5. Generate & verify client PDF from persisted assessment
  console.log('[5/5] Generating & validating verified PDF report from persisted assessment ...')
  const pdf = generateVerifiedClientPdfReport({
    scan: a.scan || {
      id: scanId,
      target_url: a.target_url || FIVE_REPOS[0],
      profile: 'authorized_active_lab',
      status: 'completed',
      started_at: a.created_at,
      completed_at: a.completed_at
    },
    asset: (a.assets && a.assets[0]) || { id: 1, asset_key: 'ASSET-00001', hostname: '127.0.0.1' },
    assets: a.assets || [],
    endpoints: a.endpoints || [],
    technologies: [],
    intelMatches: a.intel_matches || [],
    findings: a.findings || [],
    attackPaths: a.attack_paths || [],
    independentColocatedExposures: a.independent_colocated_exposures || [],
    remediations: [],
    retestExecutions: a.retest_executions || [],
    riskProfile: a.risk_profile,
    workspaces: {},
    sensorExecutionLedger: a.sensor_execution_ledger || [],
    sensorHealthEvents: a.sensor_health_events || [],
    endpointExecutionInventory: a.endpoint_execution_inventory || [],
    targetDispositions: a.target_dispositions || [],
    controlMatrix: a.control_matrix || [],
    tlsHandshakeTranscripts: a.tls_handshake_transcripts || [],
    endpointControlObservations: a.endpoint_control_observations || [],
    originEndpointDrift: a.origin_endpoint_drift || [],
    xtrikeRecords: a.xtrike_routed_repositories || [],
    xtrikeWorkflowLifecycle: a.xtrike_workflow_lifecycle,
    rawScannerProcessLogs: a.raw_scanner_process_logs || [],
    benchmarkAccuracy: a.benchmark_accuracy,
    targetCompositionSummary: a.target_composition_summary || null,
    untrustedContentSignals: a.untrusted_content_signals || [],
    cryptographicEvidence: a.cryptographic_evidence,
    externalAttestation: a.external_attestation,
    runtimeIsolationVerification: a.runtime_isolation_verification,
    authorizationRecord: a.authorization_record,
    authorizationStatus: a.authorization_status,
    diagnosticEvents: a.diagnostic_events || [],
    requestedTargetsCount: a.requested_targets_count
  })

  const gates = pdf.gateReport.gates || []
  const passGates = gates.filter((g) => g.status === 'PASS')
  const limitedGates = gates.filter((g) => g.status === 'LIMITED_PASS')
  const pendingGates = gates.filter((g) => g.status === 'PENDING')
  const failGates = gates.filter((g) => g.status === 'FAIL')
  const signoff023 = gates.find((g) => g.gate_id === 'SIGNOFF-023')

  assert.equal(failGates.length, 0, `Expected 0 FAIL gates, got ${JSON.stringify(failGates)}`)
  assert.equal(pdf.pdfTextViolations.length, 0, `Expected 0 pdfTextViolations, got ${JSON.stringify(pdf.pdfTextViolations)}`)
  assert.equal(signoff023?.status, 'PENDING', `Expected SIGNOFF-023=PENDING, got ${signoff023?.status}`)

  const artifactDir = 'C:/Users/asied/.gemini/antigravity/brain/b74eac86-cae5-4cb9-add4-602e2ef40dd7'
  const outPath =
    process.env.TREPATH_LIVE_PDF_OUT ||
    path.join(fs.existsSync(artifactDir) ? artifactDir : process.cwd(), `trepath-229-final-live-scan-${scanId}.pdf`)
  const pdfBuf = Buffer.from(await pdf.blob.arrayBuffer())
  fs.writeFileSync(outPath, pdfBuf)

  console.log(
    `  PASS  PDF saved: ${outPath} (${pdfBuf.length.toLocaleString()} bytes) | Gates: ${passGates.length} PASS, ${limitedGates.length} LIMITED_PASS, ${pendingGates.length} PENDING (SIGNOFF-023=${signoff023?.status}), 0 FAIL, 0 violations`
  )
  console.log('\nALL LIVE VERIFICATION CHECKS PASSED!\n')
}

main().catch((err) => {
  console.error('\nLIVE VERIFICATION FAILED:', err)
  process.exit(1)
})
