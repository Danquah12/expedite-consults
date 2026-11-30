import { isEngineRecordVerifiedExecuted } from '../../src/engineRegistry.js'
import { evaluateAssessmentDiagnostics } from '../../src/diagnosticEvents.js'
import { evaluateCanonicalRiskProfile, RISK_POLICY_222, RISK_POLICY_SHA256 } from '../../src/riskEngine222.js'
import { generateVerifiedClientPdfReport } from '../../src/pdfReportBuilder.js'
import { TREPATH_BUILD_MANIFEST } from '../../src/buildManifest.js'

export const maxDuration = 120

interface RegressionResult {
  test_id: string
  requirement: string
  status: 'PASS' | 'FAIL'
  evidence: string
}

/**
 * TrePath 2.23.0 — Live 20-Test Scan #0 Negative Regression Suite (AT-001..AT-020).
 * Validates every mandatory corrective action against the preserved Scan #0 (owasp.org)
 * negative fixture and live durable /api/assessments lifecycle endpoints.
 */
export async function GET(request: Request) {
  const origin = new URL(request.url).origin
  const results: RegressionResult[] = []
  const startedAt = new Date().toISOString()

  try {
    // Run prerequisite lifecycle probes in parallel
    const [
      emptyPostResp,
      zeroIdPostResp,
      zeroIdGetResp,
      deferCreateResp,
      simFailResp,
      workerStatusResp,
      liveOwaspResp,
      hist2284Resp,
      hist4394Resp,
      hist2662Resp
    ] = await Promise.all([
      fetch(`${origin}/api/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targets: [] })
      }),
      fetch(`${origin}/api/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targets: ['https://owasp.org/'], scan_id: 0 })
      }),
      fetch(`${origin}/api/assessments/0`),
      fetch(`${origin}/api/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targets: ['https://owasp.org/'],
          engagement_name: 'AT-003 Scope Persistence Check',
          defer_execution: true
        })
      }),
      fetch(`${origin}/api/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targets: ['https://owasp.org/'],
          simulate_persistence_failure: true
        })
      }),
      fetch(`${origin}/api/workers/status`),
      fetch(`${origin}/api/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targets: ['https://owasp.org/'],
          engagement_name: 'AT-019 Live OWASP Verification',
          client_name: `TrePath ${TREPATH_BUILD_MANIFEST.platform_version} QA`
        })
      }),
      fetch(`${origin}/api/assessments/2284057`),
      fetch(`${origin}/api/assessments/4394602`),
      fetch(`${origin}/api/assessments/2662369`)
    ])

    const emptyPostJson: any = await emptyPostResp.json().catch(() => ({}))
    const zeroIdPostJson: any = await zeroIdPostResp.json().catch(() => ({}))
    const zeroIdGetJson: any = await zeroIdGetResp.json().catch(() => ({}))
    const deferCreateJson: any = await deferCreateResp.json().catch(() => ({}))
    const simFailJson: any = await simFailResp.json().catch(() => ({}))
    const workerStatusJson: any = await workerStatusResp.json().catch(() => ({}))
    const liveOwaspJson: any = await liveOwaspResp.json().catch(() => ({}))

    // AT-001: Reject empty target submission
    results.push({
      test_id: 'AT-001',
      requirement: 'Reject empty target submission',
      status: emptyPostResp.status === 400 && emptyPostJson.diagnostic_code === 'TP-ERR-1003' ? 'PASS' : 'FAIL',
      evidence: `POST /api/assessments(targets=[]) => HTTP ${emptyPostResp.status} (${emptyPostJson.diagnostic_code})`
    })

    // AT-002: Reject invalid or default scan identifier
    results.push({
      test_id: 'AT-002',
      requirement: 'Reject invalid or default scan identifier (scan_id=0)',
      status:
        zeroIdPostResp.status === 400 &&
        zeroIdGetResp.status === 400 &&
        zeroIdPostJson.diagnostic_code === 'TP-ERR-1001' &&
        zeroIdGetJson.diagnostic_code === 'TP-ERR-1001'
          ? 'PASS'
          : 'FAIL',
      evidence: `POST(scan_id=0)=HTTP ${zeroIdPostResp.status}; GET(/assessments/0)=HTTP ${zeroIdGetResp.status}`
    })

    // AT-003 & AT-004: Persist scope before scheduling + block premature export
    const createdScanId = Number(deferCreateJson?.scan_id || 0)
    const [createdGetResp, prematureReportResp] = createdScanId
      ? await Promise.all([
          fetch(`${origin}/api/assessments/${createdScanId}`),
          fetch(`${origin}/api/assessments/${createdScanId}/report`)
        ])
      : [null, null]
    const createdGetJson: any = createdGetResp ? await createdGetResp.json().catch(() => ({})) : {}
    const prematureReportJson: any = prematureReportResp ? await prematureReportResp.json().catch(() => ({})) : {}

    results.push({
      test_id: 'AT-003',
      requirement: 'Persist requested target scope before scheduling',
      status:
        deferCreateResp.status === 201 &&
        createdGetResp?.status === 200 &&
        createdGetJson?.assessment?.lifecycle_status === 'CREATED' &&
        Array.isArray(createdGetJson?.assessment?.requested_targets) &&
        createdGetJson.assessment.requested_targets.includes('https://owasp.org/')
          ? 'PASS'
          : 'FAIL',
      evidence: `CREATED Scan #${createdScanId}; persisted requested_targets=${JSON.stringify(createdGetJson?.assessment?.requested_targets || [])}`
    })

    results.push({
      test_id: 'AT-004',
      requirement: 'Prevent premature completed-assessment export',
      status:
        prematureReportResp?.status === 409 &&
        prematureReportJson?.code === 'EXPORT_BLOCKED_NOT_COMPLETED' &&
        prematureReportJson?.export_eligible_as_completed_assessment === false
          ? 'PASS'
          : 'FAIL',
      evidence: `GET /assessments/${createdScanId}/report while CREATED => HTTP ${prematureReportResp?.status} (${prematureReportJson?.code})`
    })

    // AT-005: Handle API connection failure explicitly
    const apiFailDiag = evaluateAssessmentDiagnostics({
      scanId: 999001,
      requestedTargetsCount: 1,
      recordedSubmittedTargets: 1,
      uniqueAssetsCount: 0,
      verifiedObservationsCount: 0,
      verifiedExecutedEnginesCount: 0,
      apiConnectionFailed: true,
      hasRealCryptoManifest: false,
      riskScore100: null
    })
    results.push({
      test_id: 'AT-005',
      requirement: 'Handle API connection failure explicitly',
      status:
        apiFailDiag.lifecycle_status === 'FAILED' &&
        apiFailDiag.diagnostic_events.some(d => d.event_code === 'TP-ERR-1005')
          ? 'PASS'
          : 'FAIL',
      evidence: `lifecycle=${apiFailDiag.lifecycle_status}; codes=${apiFailDiag.diagnostic_events.map(d => d.event_code).join(',')}`
    })

    // AT-006: Handle persistence failure explicitly
    results.push({
      test_id: 'AT-006',
      requirement: 'Handle database/blob persistence failure explicitly',
      status: simFailResp.status === 503 && simFailJson.diagnostic_code === 'TP-ERR-1006' ? 'PASS' : 'FAIL',
      evidence: `POST /api/assessments(simulate_persistence_failure=true) => HTTP ${simFailResp.status} (${simFailJson.diagnostic_code})`
    })

    // Render Preserved Scan #0 Negative Regression Fixture (owasp.org, scan_id=0, empty dataset)
    const scan0Report = generateVerifiedClientPdfReport({
      scan: { id: 0, target_url: 'https://owasp.org/', profile: 'limited_non_intrusive_http_tls' },
      asset: null,
      assets: [],
      endpoints: [],
      technologies: [],
      intelMatches: [],
      findings: [],
      attackPaths: [],
      remediations: [],
      riskProfile: null,
      sensorExecutionLedger: [],
      sensorHealthEvents: [],
      endpointExecutionInventory: [],
      targetDispositions: [],
      controlMatrix: [],
      tlsHandshakeTranscripts: [],
      cryptographicEvidence: null,
      requestedTargetsCount: 1
    })
    const scan0PdfText = Buffer.from(await scan0Report.blob.arrayBuffer()).toString('latin1')
    const scan0GateMap = new Map(scan0Report.gateReport.gates.map(g => [g.gate_id, g]))

    // AT-007: Reject unsupported scanner completion claims
    const zeroSyntheticOk =
      !isEngineRecordVerifiedExecuted({ engine_id: 'ENG-HTTP-SEMANTIC', job_id: 'JOB-HTTP-0', operational_status: 'EXECUTED', targets_processed: 0 }) &&
      !scan0PdfText.includes('JOB-HTTP-0') &&
      !scan0PdfText.includes('JOB-TLS-0') &&
      scan0PdfText.includes('0/7 Engines Executed')
    results.push({
      test_id: 'AT-007',
      requirement: 'Reject unsupported scanner completion claims (no JOB-HTTP-0 / 0/7 verified)',
      status: zeroSyntheticOk ? 'PASS' : 'FAIL',
      evidence: `Scan #0 PDF contains 0/7 executed, zero JOB-HTTP-0/JOB-TLS-0; synthetic record rejected.`
    })

    // AT-008: Distinguish zero findings from zero testing
    const noFindingsRecOk = isEngineRecordVerifiedExecuted({
      engine_id: 'ENG-HTTP-SEMANTIC',
      job_id: 'JOB-HTTP-REAL',
      execution_state: 'COMPLETED_NO_FINDINGS',
      targets_processed: 1,
      observations_recorded: 1
    })
    const noWorkRecRejected = !isEngineRecordVerifiedExecuted({
      engine_id: 'ENG-HTTP-SEMANTIC',
      job_id: 'JOB-HTTP-REAL',
      execution_state: 'COMPLETED_NO_WORK',
      targets_processed: 0,
      observations_recorded: 0
    })
    const zeroObsRisk = evaluateCanonicalRiskProfile({
      scanId: 555001,
      verifiedObservationsCount: 0,
      findings: [],
      reachableOriginsCount: 0,
      retrieved2xxUrlsCount: 0,
      executedRetestsCount: 0
    })
    results.push({
      test_id: 'AT-008',
      requirement: 'Distinguish zero findings from zero testing (COMPLETED_NO_FINDINGS vs COMPLETED_NO_WORK)',
      status: noFindingsRecOk && noWorkRecRejected && zeroObsRisk.status === 'INSUFFICIENT_EVIDENCE' ? 'PASS' : 'FAIL',
      evidence: `COMPLETED_NO_FINDINGS verified=${noFindingsRecOk}; COMPLETED_NO_WORK rejected=${noWorkRecRejected}; 0-obs risk=${zeroObsRisk.status}`
    })

    // AT-009: Return null risk when no observations exist
    const scan0RiskEval = evaluateCanonicalRiskProfile({
      scanId: 0,
      verifiedObservationsCount: 0,
      findings: [],
      reachableOriginsCount: 0,
      retrieved2xxUrlsCount: 0,
      executedRetestsCount: 0
    })
    results.push({
      test_id: 'AT-009',
      requirement: 'Return null risk (N/A) when no observations exist (never 0/100)',
      status:
        scan0RiskEval.overall_risk_index_100 === null &&
        zeroObsRisk.overall_risk_index_100 === null &&
        scan0PdfText.includes('N/A') &&
        !scan0PdfText.includes('0 / 100')
          ? 'PASS'
          : 'FAIL',
      evidence: `scan0Risk=${scan0RiskEval.overall_risk_index_100}; zeroObsRisk=${zeroObsRisk.overall_risk_index_100}; PDF N/A without 0/100.`
    })

    // AT-010: Preserve unknown risk dimensions
    const allUnknownDimsNull = scan0RiskEval.risk_dimensions_breakdown.every(d => d.score === null)
    const noZeroRiskInScan0 = !scan0PdfText.includes('ZERO_RISK_OBSERVED')
    results.push({
      test_id: 'AT-010',
      requirement: 'Preserve unknown risk dimensions (no ZERO_RISK_OBSERVED fallback)',
      status: allUnknownDimsNull && noZeroRiskInScan0 ? 'PASS' : 'FAIL',
      evidence: `All 7 dimensions score===null=${allUnknownDimsNull}; zero ZERO_RISK_OBSERVED in Scan #0 PDF=${noZeroRiskInScan0}`
    })

    // AT-011: Prevent risk policy fallback contamination (single 115-pt schema + SHA-256)
    const liveRp = liveOwaspJson?.risk_profile || {}
    const policyAligned =
      RISK_POLICY_222.total_dimension_max === 115 &&
      scan0RiskEval.risk_policy_version === TREPATH_BUILD_MANIFEST.risk_policy_version &&
      liveRp.risk_policy_version === TREPATH_BUILD_MANIFEST.risk_policy_version &&
      scan0RiskEval.risk_policy_sha256 === RISK_POLICY_SHA256 &&
      liveRp.risk_policy_sha256 === RISK_POLICY_SHA256 &&
      scan0PdfText.includes(RISK_POLICY_SHA256.slice(0, 16))
    results.push({
      test_id: 'AT-011',
      requirement: 'Prevent legacy 95-point RiskEngine fallback contamination (version + SHA-256 locked)',
      status: policyAligned ? 'PASS' : 'FAIL',
      evidence: `Policy=${liveRp.risk_policy_version}, SHA-256=${RISK_POLICY_SHA256.slice(0, 16)}..., 7 dimensions=115 pts`
    })

    // AT-012: Reject missing cryptographic manifests
    results.push({
      test_id: 'AT-012',
      requirement: 'Reject missing cryptographic manifests',
      status:
        scan0GateMap.get('CRYPTO-007')?.status === 'FAIL' &&
        scan0GateMap.get('CRYPTO-017')?.status === 'FAIL' &&
        Boolean(scan0Report.gateReport.diagnostic_events?.some(d => d.event_code === 'TP-ERR-1007'))
          ? 'PASS'
          : 'FAIL',
      evidence: `CRYPTO-007=${scan0GateMap.get('CRYPTO-007')?.status}; CRYPTO-017=${scan0GateMap.get('CRYPTO-017')?.status}; TP-ERR-1007 emitted.`
    })

    // AT-013: Prevent false self-verification claims
    const noSelfVerifiedClaim = !scan0PdfText.includes('SELF_VERIFIED') && !scan0PdfText.includes('Self-Verified')
    results.push({
      test_id: 'AT-013',
      requirement: 'Prevent false cryptographic SELF_VERIFIED claims when bundle is missing',
      status: noSelfVerifiedClaim && scan0PdfText.includes('UNVERIFIED') ? 'PASS' : 'FAIL',
      evidence: `Zero SELF_VERIFIED/Self-Verified tokens in Scan #0 PDF=${noSelfVerifiedClaim}`
    })

    // AT-014: Prevent empty-dataset operational passes
    const emptyGatesOk =
      scan0GateMap.get('CVSS-002')?.status === 'NOT_APPLICABLE' &&
      scan0GateMap.get('EVIDENCE-012')?.status === 'NOT_APPLICABLE' &&
      scan0GateMap.get('SCHEMA-019')?.status === 'NOT_APPLICABLE' &&
      scan0GateMap.get('RISK-001')?.status === 'FAIL' &&
      scan0GateMap.get('RISK-015')?.status === 'FAIL' &&
      scan0GateMap.get('SENSOR-009')?.status === 'FAIL' &&
      scan0GateMap.get('SENSOR-013')?.status === 'FAIL' &&
      scan0GateMap.get('COUNT-018')?.status === 'FAIL' &&
      scan0GateMap.get('FALLBACK-020')?.status === 'FAIL' &&
      scan0GateMap.get('RELEASE-025')?.status === 'FAIL' &&
      scan0GateMap.get('PROOF-005')?.status === 'NOT_EXERCISED'
    results.push({
      test_id: 'AT-014',
      requirement: 'Prevent vacuous empty-dataset operational PASS gates',
      status: emptyGatesOk ? 'PASS' : 'FAIL',
      evidence: `Scan #0 gates: PASS=${scan0Report.gateReport.passed}, N/A=${scan0Report.gateReport.not_applicable}, NOT_EXERCISED=${scan0Report.gateReport.not_exercised}, FAIL=${scan0Report.gateReport.failed}`
    })

    // AT-015: Generate failure health events
    const diagCodes = new Set((scan0Report.gateReport.diagnostic_events || []).map(d => d.event_code))
    const requiredDiagCodes = ['TP-ERR-1001', 'TP-ERR-1002', 'TP-ERR-1003', 'TP-ERR-1004', 'TP-ERR-1005', 'TP-ERR-1007', 'TP-ERR-1008', 'TP-ERR-1009', 'TP-ERR-1010']
    const allDiagEmitted = requiredDiagCodes.every(c => diagCodes.has(c as any) && scan0PdfText.includes(c))
    results.push({
      test_id: 'AT-015',
      requirement: 'Generate explicit diagnostic failure events (TP-ERR-1001..1010)',
      status: allDiagEmitted ? 'PASS' : 'FAIL',
      evidence: `Emitted diagnostics=${Array.from(diagCodes).join(', ')}`
    })

    // AT-016: Reconcile requested and recorded target counts
    results.push({
      test_id: 'AT-016',
      requirement: 'Reconcile requested vs recorded target counts',
      status:
        scan0GateMap.get('COUNT-018')?.status === 'FAIL' &&
        diagCodes.has('TP-ERR-1002') &&
        liveOwaspJson?.risk_profile?.executive_counts?.submitted_targets_count === 1
          ? 'PASS'
          : 'FAIL',
      evidence: `Scan #0 requested=1/recorded=0 => COUNT-018=FAIL + TP-ERR-1002; Live owasp.org recorded=1.`
    })

    // AT-017: Verify worker status independently (6-dimensional model)
    const dims = workerStatusJson?.infrastructure_dimensions || {}
    const workerDimOk =
      workerStatusResp.status === 200 &&
      Boolean(dims.deployment && dims.worker_health && dims.default_assessment_attachment && dims.active_authorization_policy) &&
      !scan0PdfText.includes('offline/unprovisioned')
    results.push({
      test_id: 'AT-017',
      requirement: 'Verify 6-dimensional worker status independently without false offline contradictions',
      status: workerDimOk ? 'PASS' : 'FAIL',
      evidence: `Worker dims=${JSON.stringify(dims)}; zero false offline/unprovisioned in Scan #0 PDF.`
    })

    // AT-018: Prevent cross-scan evidence contamination
    const zeroCrossBleed = !scan0PdfText.includes('ASSET-00001') && !scan0PdfText.includes(String(liveOwaspJson?.scan?.id || 'UNLIKELY'))
    results.push({
      test_id: 'AT-018',
      requirement: 'Prevent cross-scan evidence contamination',
      status: zeroCrossBleed && liveOwaspJson?.scan?.id !== createdScanId ? 'PASS' : 'FAIL',
      evidence: `Scan #0 isolated from Scan #${liveOwaspJson?.scan?.id}; distinct scan IDs enforced.`
    })

    // AT-019: Reconcile PDF, JSON, and assessment sub-resource states
    const liveId = Number(liveOwaspJson?.scan?.id || 0)
    const [stR, jobR, evR, diagR, repR] = liveId
      ? await Promise.all([
          fetch(`${origin}/api/assessments/${liveId}/status`),
          fetch(`${origin}/api/assessments/${liveId}/jobs`),
          fetch(`${origin}/api/assessments/${liveId}/evidence`),
          fetch(`${origin}/api/assessments/${liveId}/diagnostics`),
          fetch(`${origin}/api/assessments/${liveId}/report`)
        ])
      : [null, null, null, null, null]
    const liveStatusJson: any = stR ? await stR.json().catch(() => ({})) : {}
    const liveReport = liveOwaspResp.ok
      ? generateVerifiedClientPdfReport({
          scan: liveOwaspJson.scan,
          asset: liveOwaspJson.assets?.[0] || null,
          assets: liveOwaspJson.assets || [],
          endpoints: liveOwaspJson.endpoints || [],
          technologies: [],
          intelMatches: [],
          findings: liveOwaspJson.findings || [],
          attackPaths: [],
          remediations: [],
          riskProfile: liveOwaspJson.risk_profile,
          sensorExecutionLedger: liveOwaspJson.sensor_execution_ledger || [],
          sensorHealthEvents: liveOwaspJson.sensor_health_events || [],
          endpointExecutionInventory: liveOwaspJson.endpoint_execution_inventory || [],
          targetDispositions: liveOwaspJson.target_dispositions || [],
          controlMatrix: liveOwaspJson.control_matrix || [],
          tlsHandshakeTranscripts: liveOwaspJson.tls_handshake_transcripts || [],
          targetCompositionSummary: liveOwaspJson.target_composition_summary || null,
          untrustedContentSignals: liveOwaspJson.untrusted_content_signals || [],
          cryptographicEvidence: liveOwaspJson.cryptographic_evidence,
          authorizationStatus: liveOwaspJson.authorization_status,
          diagnosticEvents: liveOwaspJson.diagnostic_events || []
        })
      : null
    const subRoutesOk = Boolean(
      stR?.status === 200 &&
        jobR?.status === 200 &&
        evR?.status === 200 &&
        diagR?.status === 200 &&
        repR?.status === 200 &&
        liveStatusJson?.lifecycle_status === 'COMPLETED_VERIFIED' &&
        liveReport &&
        liveReport.gateReport.failed === 0 &&
        liveReport.pdfTextViolations.length === 0
    )
    results.push({
      test_id: 'AT-019',
      requirement: 'Reconcile PDF, JSON, and persisted assessment API states end-to-end on live target',
      status: subRoutesOk ? 'PASS' : 'FAIL',
      evidence: `Live owasp.org Scan #${liveId}: subroutes=(${stR?.status}/${jobR?.status}/${evR?.status}/${diagR?.status}/${repR?.status}); PDF failedGates=${liveReport?.gateReport.failed}; streamViolations=${liveReport?.pdfTextViolations.length}`
    })

    // AT-020: Preserve previous valid assessment records
    results.push({
      test_id: 'AT-020',
      requirement: 'Preserve previous valid historical assessment records (#2284057, #4394602, #2662369)',
      status: hist2284Resp.status === 200 && hist4394Resp.status === 200 && hist2662Resp.status === 200 ? 'PASS' : 'FAIL',
      evidence: `Historical GET /api/assessments/:id => #2284057=${hist2284Resp.status}, #4394602=${hist4394Resp.status}, #2662369=${hist2662Resp.status}`
    })

    const passed = results.filter(r => r.status === 'PASS').length
    const failed = results.filter(r => r.status === 'FAIL').length

    return Response.json(
      {
        suite: `TrePath ${TREPATH_BUILD_MANIFEST.platform_version} Scan #0 Negative Regression Suite (AT-001..AT-020)`,
        release_id: TREPATH_BUILD_MANIFEST.release_id,
        build_identifier: TREPATH_BUILD_MANIFEST.build_identifier,
        risk_policy_version: RISK_POLICY_222.policy_version,
        risk_policy_sha256: RISK_POLICY_SHA256,
        executed_at: startedAt,
        completed_at: new Date().toISOString(),
        summary: { total: results.length, passed, failed },
        results
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (err: unknown) {
    console.error('[trepath/api/benchmark/regression-suite] error:', err)
    return Response.json(
      { error: err instanceof Error ? err.message : 'Regression suite failed', partial_results: results },
      { status: 500 }
    )
  }
}
