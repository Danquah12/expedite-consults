/**
 * TrePath 2.28 — P0 Active Assessment Integrity & Risk Engine Adversarial Verification Suite.
 *
 * Tests all 10 mandatory adversarial release supervisor rejections plus provider-aware IaC remediation,
 * CWE-284 vs CWE-311 split, Alibaba Cloud OSS awareness, centralized deterministic benchmark math,
 * VALID_ADVISORY_ID_RE quarantine, and RiskEngine active-mode integration & T1 residual non-wipe.
 */
import assert from 'node:assert/strict'
import { evaluateCanonicalRiskProfile } from '../src/riskEngine222.js'
import { computeSafeBenchmarkMetrics, validateBenchmarkStatsConsistency } from '../src/activeAssuranceHelpers.js'
import { analyzeFileContent } from '../src/xtrikeRepoEngine.js'
import { canonicalizeFinding, VALID_ADVISORY_ID_RE } from '../src/canonicalFindings.js'
import { VERIFIED_NPM_ADVISORIES, VERIFIED_PYPI_ADVISORIES } from '../src/staticSemantics.js'
import { getCapabilityMatrixSummary } from '../src/capabilityMatrix.js'
import { generateVerifiedClientPdfReport } from '../src/pdfReportBuilder.js'

let passed = 0
let failed = 0

async function check(name: string, fn: () => void | Promise<void>) {
  try {
    await fn()
    passed++
    console.log(`PASS  ${name}`)
  } catch (err: any) {
    failed++
    console.error(`FAIL  ${name}: ${err?.stack || err}`)
  }
}

const sha = (s: string) => {
  const hex = Buffer.from(s).toString('hex')
  return (hex + '0'.repeat(64)).slice(0, 64)
}

function baseActiveReport(over: Record<string, any> = {}) {
  const scanId = 88001122
  const findings = over.findings ?? [
    {
      id: 1,
      finding_key: 'SBX-EVE-SQLI-8080',
      asset_id: 'ASSET-00001',
      hostname: '127.0.0.1',
      port: 8080,
      effective_origin: 'http://127.0.0.1:8080',
      host_port: '127.0.0.1:8080',
      target_url: 'http://127.0.0.1:8080/api/orders',
      title: 'SQL Injection',
      finding_category: 'INJECTION_VALIDATION',
      priority: 'P1-HIGH',
      cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
      cvss_score: 7.5,
      severity: 'high',
      cwe_id: 'CWE-89',
      proof_state: 'IMPACT_VERIFIED',
      proof_category: 'IMPACT_VERIFIED',
      evidence_sha256: sha('sqli'),
      captured_evidence_transcript: 'cross-tenant row',
      description: 'Read-only SQLi verified.',
      remediation: 'Use parameterized prepared statements.',
      correlated_sast_findings: [{ finding_key: 'SAST-SQLI-1', rule_id: 'XTRIKE-DF-001', file_path: 'sandbox_app.py', line_number: 66 }]
    },
    {
      id: 2,
      finding_key: 'SBX-OPENVAS-DEBUG-8080',
      asset_id: 'ASSET-00001',
      hostname: '127.0.0.1',
      port: 8080,
      effective_origin: 'http://127.0.0.1:8080',
      host_port: '127.0.0.1:8080',
      target_url: 'http://127.0.0.1:8080/debug/config',
      title: 'Exposed Debug Config',
      finding_category: 'DEBUG_EXPOSURE',
      priority: 'P2-MEDIUM',
      cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N',
      cvss_score: 5.3,
      severity: 'medium',
      cwe_id: 'CWE-215',
      proof_state: 'OBSERVATION_CONFIRMED',
      proof_category: 'OBSERVATION_CONFIRMED',
      is_hardening_control: true,
      evidence_sha256: sha('debug'),
      captured_evidence_transcript: 'debug=true',
      description: 'Exposed /debug/config without credentials.',
      remediation: 'Disable debug endpoint in production.'
    }
  ]

  const retestExecutions = over.retestExecutions ?? [
    {
      retest_exec_key: 'RTEX-88001122-001',
      finding_key: 'SBX-EVE-SQLI-8080',
      status: 'EXECUTED_REMEDIATION_VERIFIED',
      proof_state: 'REMEDIATION_VERIFIED',
      before_artifact_sha256: sha('before-sqli'),
      after_artifact_sha256: sha('after-sqli'),
      notes: 'Closed SQLi'
    }
  ]

  const ledger = over.sensorExecutionLedger ?? [
    { engine_id: 'ENG-HTTP-SEMANTIC', sensor_engine: 'TrePath HTTP', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: false, job_id: 'JOB-HTTP', exit_status: '0', executed_scope: ':8080,:8081', observations_recorded: 2 },
    { engine_id: 'ENG-TLS-DEEP', sensor_engine: 'TrePath TLS', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: false, job_id: 'JOB-TLS', exit_status: '0', executed_scope: ':8443', observations_recorded: 1 },
    { engine_id: 'ENG-NMAP', sensor_engine: 'Nmap + NSE', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: true, job_id: 'JOB-NMAP', exit_status: '0', executed_scope: ':8080', observations_recorded: 3 },
    { engine_id: 'ENG-NUCLEI', sensor_engine: 'Nuclei + httpx', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: true, job_id: 'JOB-NUCLEI', exit_status: '0', executed_scope: ':8080', observations_recorded: 1 },
    { engine_id: 'ENG-ZAP', sensor_engine: 'OWASP ZAP', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: true, job_id: 'JOB-ZAP', exit_status: '0', executed_scope: ':8080', observations_recorded: 1 },
    { engine_id: 'ENG-OPENVAS', sensor_engine: 'OpenVAS NASL', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: true, job_id: 'JOB-OPENVAS', exit_status: '0', executed_scope: ':8080', observations_recorded: 1 },
    { engine_id: 'ENG-EVE', sensor_engine: 'TrePath EVE', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: true, job_id: 'JOB-EVE', exit_status: '0', executed_scope: ':8080', observations_recorded: 2 }
  ]

  const riskProfile =
    over.riskProfile ??
    evaluateCanonicalRiskProfile({
      scanId,
      verifiedObservationsCount: 15,
      findings,
      reachableOriginsCount: 2,
      retrieved2xxUrlsCount: 2,
      executedRetestsCount: 1,
      assessmentMode: 'authorized_active_lab',
      activeEnginesExecutedCount: 5,
      observedHostsCount: 1,
      remediatedFindingKeys: ['SBX-EVE-SQLI-8080'],
      confirmedCveCount: 0,
      confirmedKevCount: 0,
      cveIntelEvaluated: true
    })

  const goodStats = computeSafeBenchmarkMetrics({ tp: 6, fp: 0, tn: 4, fn: 1 })
  return {
    scan: {
      id: scanId,
      target_url: 'http://127.0.0.1:8080',
      profile: 'authorized_active_lab',
      status: 'completed',
      started_at: '2026-12-06T04:00:00Z',
      completed_at: '2026-12-06T04:05:00Z'
    },
    asset: {
      id: 1,
      asset_key: 'ASSET-00001',
      hostname: '127.0.0.1',
      open_ports: [
        { port: 8080, protocol: 'tcp', service: 'http', banner: 'http' },
        { port: 8081, protocol: 'tcp', service: 'http', banner: 'http' }
      ]
    },
    assets: [
      {
        id: 1,
        asset_key: 'ASSET-00001',
        hostname: '127.0.0.1',
        open_ports: [
          { port: 8080, protocol: 'tcp', service: 'http', banner: 'http' },
          { port: 8081, protocol: 'tcp', service: 'http', banner: 'http' }
        ]
      }
    ],
    endpoints: [
      { id: 1, asset_key: 'ASSET-00001', url: 'http://127.0.0.1:8080/', status_code: 200 },
      { id: 2, asset_key: 'ASSET-00001', url: 'http://127.0.0.1:8081/health', status_code: 200 }
    ],
    technologies: [],
    intelMatches: [],
    findings,
    attackPaths: [],
    remediations: [],
    retestExecutions,
    riskProfile,
    sensorExecutionLedger: ledger,
    controlMatrix: [],
    benchmarkAccuracy: over.benchmarkAccuracy ?? {
      true_positives_detected: goodStats.tp,
      false_positives: goodStats.fp,
      true_negatives_verified: goodStats.tn,
      false_negatives: goodStats.fn,
      precision: goodStats.precision,
      recall: goodStats.recall,
      specificity: goodStats.specificity,
      accuracy: goodStats.accuracy,
      false_positive_rate: goodStats.fpr,
      false_negative_rate: goodStats.fnr,
      f1_score: goodStats.f1_score,
      evidence_reproducibility: { deterministic_repro_verified: true, reproducibility_rate: 1, method: 'DUAL_PASS' }
    },
    rawScannerProcessLogs: over.rawScannerProcessLogs ?? [
      { engine: 'Nmap 7.98', command: 'nmap 127.0.0.1', exit_code: 0, started_at: '2026-12-06T04:01:00Z', completed_at: '2026-12-06T04:01:10Z', artifact_id: 'ART-88001122-NMAP', sha256: sha('nmap'), stdout_excerpt: '8080/tcp open' },
      { engine: 'OWASP ZAP 2.17.0', command: 'zap.sh -quickurl http://127.0.0.1:8080', exit_code: 0, started_at: '2026-12-06T04:01:00Z', completed_at: '2026-12-06T04:01:30Z', artifact_id: 'ART-88001122-ZAP', sha256: sha('zap'), stdout_excerpt: 'parsed_alerts=1 [40012:XSS]' }
    ],
    cryptographicEvidence: over.cryptographicEvidence ?? {
      canonical_manifest_sha256: sha('manifest-88001122'),
      signature_self_verified: true,
      ed25519_public_key_spki_bytes: 44,
      ed25519_public_key_pem: '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA0\n-----END PUBLIC KEY-----',
      ed25519_public_key_fingerprint_sha256: sha('org-pub-fp'),
      ed25519_signature_base64: 'AAA=',
      signing_key_id: 'TP-ORG-ED25519-2026-01',
      key_provenance: 'PERSISTENT_ORG_KEY',
      is_persistent_org_key: true,
      bundle_filename: `scan-${scanId}-evidence.bundle.json`,
      trust_anchor_url: 'https://trepath-2-0.vercel.app/.well-known/trepath-pubkey.pem'
    },
    authorizationRecord: over.authorizationRecord ?? {
      document_ref: 'EXPEDITE-LAB-AUTH-2026-01',
      signed_by: 'System Owner — Isolated Firecracker Lab'
    },
    xtrikeRecords: over.xtrikeRecords ?? [],
    ...over
  } as any
}

async function main() {
  // 1. P0-01: Residual risk never drops to 0 when F-04 remains open (even if remediatedFindingKeys is empty)
  await check('RiskEngine retains open finding F-04 in T1 residual risk (>0) with closed/open keys', () => {
    const base = baseActiveReport()
    const rp = base.riskProfile
    assert.ok(rp.overall_risk_index_100 !== null && rp.overall_risk_index_100 > 0)
    assert.ok(rp.verified_t1_risk_index_10 !== null && rp.verified_t1_risk_index_10 > 0, `expected T1 > 0, got ${rp.verified_t1_risk_index_10}`)
    assert.deepEqual(rp.post_retest_t1_breakdown?.closed_finding_keys, ['SBX-EVE-SQLI-8080'])
    assert.deepEqual(rp.post_retest_t1_breakdown?.remaining_finding_keys, ['SBX-OPENVAS-DEBUG-8080'])

    const missingKeysRisk = evaluateCanonicalRiskProfile({
      scanId: 88001123,
      verifiedObservationsCount: 15,
      findings: base.findings,
      reachableOriginsCount: 2,
      retrieved2xxUrlsCount: 2,
      executedRetestsCount: 1,
      assessmentMode: 'authorized_active_lab',
      activeEnginesExecutedCount: 5,
      remediatedFindingKeys: []
    })
    assert.equal(missingKeysRisk.post_retest_t1_breakdown?.remaining_finding_keys.length, 2, 'missing remediatedFindingKeys must not wipe findings')
    assert.ok((missingKeysRisk.verified_t1_risk_index_10 ?? 0) > 0)
  })

  // 2. P0-02: Adversarial rejection — Active execution paired with NOT_TESTED exploitability fails RISK-001
  await check('Adversarial: Active engines executed with NOT_TESTED exploitability FAILS RISK-001', () => {
    const stalePassiveRisk = evaluateCanonicalRiskProfile({
      scanId: 88001124,
      verifiedObservationsCount: 15,
      findings: baseActiveReport().findings,
      reachableOriginsCount: 2,
      retrieved2xxUrlsCount: 2,
      executedRetestsCount: 0,
      assessmentMode: 'limited_non_intrusive_http_tls'
    })
    const rep = generateVerifiedClientPdfReport(baseActiveReport({ riskProfile: stalePassiveRisk }))
    const g = rep.gateReport.gates.find((x: any) => x.gate_id === 'RISK-001')
    assert.equal(g?.status, 'FAIL')
    assert.ok(rep.gateReport.blocking_failures.includes('RISK-001'))
  })

  // 3. P0-01 Adversarial: Zero T1 residual risk with open finding fails RTEX-030
  await check('Adversarial: Zero T1 residual risk with open finding FAILS RTEX-030', () => {
    const fakeZeroRisk = { ...baseActiveReport().riskProfile, verified_t1_risk_index_10: 0, verified_t1_risk_index_100: 0 }
    const rep = generateVerifiedClientPdfReport(baseActiveReport({ riskProfile: fakeZeroRisk }))
    const g = rep.gateReport.gates.find((x: any) => x.gate_id === 'RTEX-030')
    assert.equal(g?.status, 'FAIL')
    assert.ok(rep.gateReport.blocking_failures.includes('RTEX-030'))
  })

  // 4. P0-03: Deterministic benchmark math + rejection of Spec=0.6667 for TP=6, FP=0, TN=4, FN=1
  await check('Adversarial: Specificity=0.6667 for TP=6, TN=4, FP=0, FN=1 FAILS validateBenchmarkStatsConsistency & ACCURACY-027/LAB-039', () => {
    const canon = computeSafeBenchmarkMetrics({ tp: 6, fp: 0, tn: 4, fn: 1 })
    assert.equal(canon.specificity, 1)
    assert.equal(canon.accuracy, 0.9091)
    assert.equal(canon.fpr, 0)
    assert.equal(canon.fnr, 0.1429)
    assert.ok(validateBenchmarkStatsConsistency({ tp: 6, fp: 0, tn: 4, fn: 1, precision: 1, recall: 0.8571, specificity: 0.6667 }).ok === false)

    const rep = generateVerifiedClientPdfReport(
      baseActiveReport({
        benchmarkAccuracy: { true_positives_detected: 6, false_positives: 0, true_negatives_verified: 4, false_negatives: 1, precision: 1, recall: 0.8571, specificity: 0.6667, f1_score: 0.9231 }
      })
    )
    assert.equal(rep.gateReport.gates.find((x: any) => x.gate_id === 'ACCURACY-027')?.status, 'FAIL')
    assert.equal(rep.gateReport.gates.find((x: any) => x.gate_id === 'LAB-039')?.status, 'FAIL')
    assert.ok(rep.gateReport.blocking_failures.includes('ACCURACY-027'))
  })

  // 5. P0-04 Adversarial: Missing raw execution artifact / ZAP startup-only / undefined retest ID
  await check('Adversarial: Missing artifact/sha256, ZAP startup-only, and undefined retest ID FAIL gates & RELEASE-025', () => {
    const repBadArt = generateVerifiedClientPdfReport(
      baseActiveReport({
        rawScannerProcessLogs: [{ engine: 'Nmap', command: '', exit_code: 0, artifact_id: undefined, sha256: '', stdout_excerpt: 'ok' }]
      })
    )
    assert.equal(repBadArt.gateReport.gates.find((x: any) => x.gate_id === 'EVIDENCE-012')?.status, 'FAIL')
    assert.equal(repBadArt.gateReport.gates.find((x: any) => x.gate_id === 'EXEC-026')?.status, 'FAIL')

    const repZapStartup = generateVerifiedClientPdfReport(
      baseActiveReport({
        rawScannerProcessLogs: [
          { engine: 'OWASP ZAP 2.17.0', command: 'zap.sh', exit_code: 0, started_at: '2026-12-06T04:00:00Z', completed_at: '2026-12-06T04:01:00Z', artifact_id: 'ART-1-ZAP', sha256: sha('z'), stdout_excerpt: 'Found Java version 25.0.5.1 Available memory: 8403 MB' }
        ]
      })
    )
    assert.equal(repZapStartup.gateReport.gates.find((x: any) => x.gate_id === 'EXEC-026')?.status, 'FAIL')

    const repNoRxId = generateVerifiedClientPdfReport(
      baseActiveReport({
        retestExecutions: [{ finding_key: 'SBX-EVE-SQLI-8080', proof_state: 'REMEDIATION_VERIFIED', before_artifact_sha256: sha('a'), after_artifact_sha256: sha('b') }]
      })
    )
    assert.equal(repNoRxId.gateReport.gates.find((x: any) => x.gate_id === 'RETEST-008')?.status, 'FAIL')
  })

  // 6. P0-05 Adversarial: SCA-050 failure propagates to SAST semantic validation=FAILED and blocks RELEASE-025
  await check('Adversarial: Failed SCA-050 propagates to SAST semantic validation=FAILED & RELEASE-025 blocking failure', async () => {
    const badScaRecord = {
      routed_to_xtrike: true,
      original_url: 'https://github.com/o/r',
      xtrike_job_id: 'XT-1',
      lifecycle_status: 'SAST_SCA_COMPLETED',
      sast_sca_execution_state: 'SAST_FULL_COMPLETED',
      acquisition_and_inventory: {
        commit_sha: 'c'.repeat(40),
        files_analyzed_count: 1,
        eligible_files_count: 1,
        total_files_in_archive_walked: 1,
        coverage_completeness: { fully_analyzed: true, partial_reason: null, pending: 0, failed: 0, unsupported_security_relevant: 0 }
      },
      sast_sca_results: {
        findings_count: 1,
        findings: [
          {
            rule_id: 'XTRIKE-SCA-010',
            category: 'SCA',
            severity: 'HIGH',
            cwe_id: 'CWE-1395',
            file_path: 'package-lock.json',
            line_number: 1,
            file_sha256: sha('pkg'),
            evidence_line: 'foo@1.0.0',
            source_to_sink_trace: 'foo@1.0.0 missing adv',
            dependency_name: 'foo',
            installed_version: '1.0.0',
            advisory_ref: '',
            finding_class: 'PATTERN_CANDIDATE',
            semantic_basis: 'matched',
            remediation: 'Upgrade foo'
          }
        ]
      }
    }
    assert.equal(VALID_ADVISORY_ID_RE.test('GO-2024-2687'), true, 'Go advisory ID recognized')
    for (const [pkg, entry] of [...Object.entries(VERIFIED_NPM_ADVISORIES), ...Object.entries(VERIFIED_PYPI_ADVISORIES)]) {
      assert.equal(VALID_ADVISORY_ID_RE.test(entry.advisory), true, `Curated advisory for ${pkg} must match VALID_ADVISORY_ID_RE: ${entry.advisory}`)
    }
    assert.equal(canonicalizeFinding(badScaRecord.sast_sca_results.findings[0]).quarantined, true)

    const rep = generateVerifiedClientPdfReport(baseActiveReport({ xtrikeRecords: [badScaRecord] }))
    const sem = rep.gateReport.assurance_components?.find((c) => c.component === 'SAST semantic validation')
    assert.equal(sem?.disposition, 'FAILED')
    assert.ok(rep.gateReport.blocking_failures.includes('SCA-050'))
    assert.equal(rep.gateReport.disposition, 'FAIL_RELEASE_BLOCKED')
  })

  // 7. Unsupported SAST correlation narrative fails XTRIKE-036
  await check('Adversarial: Unsupported SAST correlation narrative without correlated_sast_findings FAILS XTRIKE-036', () => {
    const base = baseActiveReport()
    const badF = base.findings.map((f: any) =>
      f.finding_key === 'SBX-EVE-SQLI-8080'
        ? { ...f, description: 'Correlated with XTRIKE SAST CWE-89 rules.', correlated_sast_findings: [] }
        : f
    )
    const rep = generateVerifiedClientPdfReport(baseActiveReport({ findings: badF }))
    assert.equal(rep.gateReport.gates.find((x: any) => x.gate_id === 'XTRIKE-036')?.status, 'FAIL')
  })

  // 8. Provider-aware Terraform / K8s / Alicloud remediation (zero injection text on IaC + CWE-284 vs CWE-311 split)
  await check('IaC remediation registry maps Alicloud OSS, AWS RDS encryption (TF-004), public DB (TF-007), SSH (TF-002), secrets (TF-005)', () => {
    const ali = analyzeFileContent(
      'terraform/alicloud/bucket.tf',
      'resource "alicloud_oss_bucket" "b" {\n  bucket = "x"\n  acl = "public-read-write"\n}\n'
    )
    assert.ok(ali.some((f) => f.rule_id === 'XTRIKE-IAC-TF-001' && /Alibaba Cloud OSS/i.test(f.remediation) && !/S3/i.test(f.source_to_sink_trace)))

    const db = analyzeFileContent(
      'terraform/aws/db-app.tf',
      'resource "aws_db_instance" "db" {\n  storage_encrypted = false\n  publicly_accessible = true\n}\nresource "aws_security_group" "sg" {\n  ingress {\n    from_port = 22\n    to_port = 22\n    protocol = "tcp"\n    cidr_blocks = ["0.0.0.0/0"]\n  }\n}\nresource "aws_iam_policy" "p" {\n  access_key = "AKIA1234567890123456"\n}\n'
    )
    const tf4 = db.find((f) => f.rule_id === 'XTRIKE-IAC-TF-004')
    const tf7 = db.find((f) => f.rule_id === 'XTRIKE-IAC-TF-007')
    const tf2 = db.find((f) => f.rule_id === 'XTRIKE-IAC-TF-002')
    const tf5 = db.find((f) => f.rule_id === 'XTRIKE-IAC-TF-005')
    assert.ok(tf4 && tf4.cwe_id === 'CWE-311' && /encryption at rest/i.test(tf4.remediation))
    assert.ok(tf7 && tf7.cwe_id === 'CWE-284' && /publicly_accessible = false/i.test(tf7.remediation))
    assert.ok(tf2 && /cidr_blocks/i.test(tf2.remediation))
    assert.ok(tf5 && /rotate|secret/i.test(tf5.remediation))
    for (const f of db) {
      assert.ok(!/parameterized queries/i.test(f.remediation), `generic SQLi remediation leaked into ${f.rule_id}: ${f.remediation}`)
    }
  })

  // 9. Capability matrix reflects executed active engines when provided
  await check('Capability matrix updates not_executed_by_production_scan when active engines executed', () => {
    const cap = getCapabilityMatrixSummary({ executedActiveEngines: ['Nmap + NSE', 'Nuclei + httpx', 'OWASP ZAP', 'OpenVAS NASL', 'TrePath EVE'] })
    const infra = cap.categories.find((c) => c.category === 'Infrastructure')!
    assert.equal(infra.not_executed_by_production_scan.length, 0)
    assert.ok(infra.engines.includes('Nmap + NSE'))
    assert.ok(!/were not executed/i.test(infra.notes))
  })

  // 10. Clean passing active report emits 40/40 gates passed/limited with 0 failures and 0 placeholders
  await check('Clean remediated active report passes 40 gates with 0 FAIL and 0 PDF text violations', async () => {
    const rep = generateVerifiedClientPdfReport(baseActiveReport())
    assert.equal(rep.gateReport.total_gates, 40)
    assert.equal(rep.gateReport.failed, 0, JSON.stringify(rep.gateReport.gates.filter((g) => g.status === 'FAIL')))
    assert.equal(rep.pdfTextViolations.length, 0, JSON.stringify(rep.pdfTextViolations))
    const text = await rep.blob.text()
    assert.ok(!/Artifact undefined|\(undefined\)/i.test(text))
  })

  console.log(`\n=== TP228 P0 ADVERSARIAL TESTS: ${passed} PASSED, ${failed} FAILED ===`)
  if (failed > 0) process.exit(1)
}

main()
