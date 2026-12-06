/**
 * TrePath 2.29.0 (TP229.0) — Verification Suite for Improvements 1 → 4:
 *   1. Real Firecracker external repo scanner parsers (Semgrep / Gitleaks redaction / Checkov / Trivy) + capabilityMatrix sync
 *   2. 7-stage scanner execution maturity matrix (S1–S7) + PDF Section 2.3A rendering
 *   3. Business Criticality Risk Dimension #7 (CONTEXT_ASSESSED, 115.0 max sum) + Version Alignment 2.29.0
 *   4. Independent External Ed25519 Co-Signing round-trip (SIGNOFF-023 PASS vs HTTP 403 self-attest / HTTP 400 tamper)
 */
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { TREPATH_BUILD_MANIFEST } from '../src/buildManifest.js'
import {
  parseSemgrepJson,
  parseGitleaksJson,
  parseCheckovJson,
  parseTrivyJson,
  summarizeExternalRepoFindings
} from '../src/externalScannerParsers.js'
import { evaluateScannerMaturity } from '../src/engineRegistry.js'
import { evaluateCanonicalRiskProfile } from '../src/riskEngine222.js'
import { getCapabilityMatrixSummary } from '../src/capabilityMatrix.js'
import { computeSafeBenchmarkMetrics } from '../src/activeAssuranceHelpers.js'
import { generateVerifiedClientPdfReport } from '../src/pdfReportBuilder.js'
import { buildCanonicalAttestationPayload, verifyExternalReviewerAttestation } from '../src/externalAttestation.js'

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

async function run() {
  // Step 1: External Firecracker repo scanner parsers + Gitleaks redaction + Capability Matrix sync
  await check('Step 1: Semgrep / Gitleaks (redacted) / Checkov / Trivy parsers & summary', () => {
    const slugToUrl = {
      bridgecrewio__terragoat: 'https://github.com/bridgecrewio/terragoat',
      serde_rs__json: 'https://github.com/serde-rs/json'
    }
    const rawSecret = 'AKIAIOSFODNN7EXAMPLEKEY999'
    const semgrep = parseSemgrepJson(
      JSON.stringify({
        results: [
          {
            check_id: 'python.lang.security.audit.sqli',
            path: '/vercel/sandbox/repos/bridgecrewio__terragoat/app.py',
            start: { line: 42 },
            extra: { severity: 'ERROR', message: 'SQL injection', metadata: { cwe: ['CWE-89'] } }
          }
        ]
      }),
      slugToUrl
    )
    const gitleaks = parseGitleaksJson(
      JSON.stringify([
        {
          RuleID: 'aws-access-token',
          File: '/vercel/sandbox/repos/bridgecrewio__terragoat/main.tf',
          StartLine: 11,
          Secret: rawSecret,
          Match: `aws_access_key = "${rawSecret}"`
        }
      ]),
      slugToUrl
    )
    const checkov = parseCheckovJson(
      JSON.stringify([
        {
          results: {
            failed_checks: [
              {
                check_id: 'CKV_AWS_20',
                check_name: 'S3 Bucket has an ACL defined which allows public READ access',
                file_path: '/vercel/sandbox/repos/bridgecrewio__terragoat/s3.tf',
                file_line_range: [5, 14]
              }
            ]
          }
        }
      ]),
      slugToUrl
    )
    const trivy = parseTrivyJson(
      JSON.stringify({
        Results: [
          {
            Target: '/vercel/sandbox/repos/serde_rs__json/Cargo.lock',
            Vulnerabilities: [
              {
                VulnerabilityID: 'RUSTSEC-2024-0001',
                PkgName: 'demo-crate',
                InstalledVersion: '0.1.0',
                Severity: 'HIGH',
                Title: 'Demo vulnerability',
                CweIDs: ['CWE-400']
              }
            ]
          }
        ]
      }),
      slugToUrl
    )

    assert.equal(semgrep.length, 1)
    assert.equal(semgrep[0].cwe_id, 'CWE-89')
    assert.equal(semgrep[0].file_path, 'app.py')

    assert.equal(gitleaks.length, 1)
    assert.equal(gitleaks[0].evidence_redacted, true)
    assert.ok(!gitleaks[0].message.includes(rawSecret), 'Gitleaks secret value MUST be redacted')
    assert.ok(gitleaks[0].message.includes('[REDACTED'), 'Gitleaks output must carry redaction marker')

    assert.equal(checkov.length, 1)
    assert.equal(checkov[0].rule_id, 'CKV_AWS_20')

    assert.equal(trivy.length, 1)
    assert.equal(trivy[0].advisory_ref, 'RUSTSEC-2024-0001')

    const summaries = summarizeExternalRepoFindings(
      [...semgrep, ...gitleaks, ...checkov, ...trivy],
      {
        bridgecrewio__terragoat: { repo_url: slugToUrl.bridgecrewio__terragoat, files_staged: 40 },
        serde_rs__json: { repo_url: slugToUrl.serde_rs__json, files_staged: 18 }
      },
      ['Semgrep', 'Gitleaks', 'Checkov', 'Trivy']
    )
    assert.equal(summaries.length, 2)
    assert.equal(summaries[0].total_findings, 3)
    assert.equal(summaries[1].trivy_findings, 1)

    const cap = getCapabilityMatrixSummary({
      executedActiveEngines: ['Nmap + NSE', 'Nuclei', 'OWASP ZAP', 'OpenVAS NASL', 'TrePath EVE'],
      externalRepoScannersExecuted: ['Semgrep', 'Gitleaks', 'Checkov', 'Trivy']
    })
    const cloud = cap.categories.find((c) => c.category === 'Cloud security')!
    assert.ok(cloud.engines.includes('Checkov') && cloud.engines.includes('Trivy IaC') && cloud.engines.includes('Semgrep IaC'))
    const secrets = cap.categories.find((c) => c.category === 'Secrets')!
    assert.ok(secrets.engines.includes('Gitleaks') && secrets.engines.includes('Trivy'))
  })

  // Step 2: 7-stage scanner execution maturity model
  await check('Step 2: 7-stage scanner execution maturity defaults S7=PENDING (6/7) until external attestation (7/7)', () => {
    const mUnattested = evaluateScannerMaturity({
      installed: true,
      started: true,
      targetsProcessed: 2,
      testsExecutedCount: 5,
      resultsParsed: true,
      positiveControlsCount: 1,
      negativeControlsCount: 1,
      externallyAttested: false
    })
    assert.equal(mUnattested.completed_stages, 6)
    assert.equal(mUnattested.total_stages, 7)
    assert.equal(mUnattested.stages.stage_6_controls_validated, 'PASS')
    assert.equal(mUnattested.stages.stage_7_independently_verified, 'PENDING')

    const mAttested = evaluateScannerMaturity({
      installed: true,
      started: true,
      targetsProcessed: 2,
      testsExecutedCount: 5,
      resultsParsed: true,
      positiveControlsCount: 1,
      negativeControlsCount: 1,
      externallyAttested: true
    })
    assert.equal(mAttested.completed_stages, 7)
    assert.equal(mAttested.stages.stage_7_independently_verified, 'PASS')
  })

  // Step 3: Business Criticality Dimension #7 + 2.29.0 buildManifest alignment
  await check('Step 3: Business Criticality Profile scores Dimension #7 (115.0 max sum) & preserves NOT_ASSESSED when omitted', () => {
    const sampleFindings = [
      {
        finding_key: 'SBX-EVE-SQLI-8080',
        hostname: '127.0.0.1',
        severity: 'high',
        proof_state: 'IMPACT_VERIFIED',
        finding_category: 'INJECTION_VALIDATION'
      },
      {
        finding_key: 'SBX-OPENVAS-DEBUG-8080',
        hostname: '127.0.0.1',
        severity: 'medium',
        proof_state: 'OBSERVATION_CONFIRMED',
        finding_category: 'DEBUG_EXPOSURE',
        is_hardening_control: true
      }
    ]
    const omitted = evaluateCanonicalRiskProfile({
      scanId: 901,
      verifiedObservationsCount: 10,
      findings: sampleFindings,
      reachableOriginsCount: 2,
      retrieved2xxUrlsCount: 2,
      executedRetestsCount: 1,
      assessmentMode: 'authorized_active_lab',
      activeEnginesExecutedCount: 5,
      remediatedFindingKeys: ['SBX-EVE-SQLI-8080'],
      cveIntelEvaluated: true
    })
    const dimOmitted = omitted.risk_dimensions_breakdown.find((d) => d.dimension.includes('Business Criticality'))!
    assert.equal(dimOmitted.state, 'NOT_ASSESSED')
    assert.equal(dimOmitted.score, null)
    assert.equal(omitted.observed_scope_risk_max_sum, 105)

    const withCrit = evaluateCanonicalRiskProfile({
      scanId: 902,
      verifiedObservationsCount: 10,
      findings: sampleFindings,
      reachableOriginsCount: 2,
      retrieved2xxUrlsCount: 2,
      executedRetestsCount: 1,
      assessmentMode: 'authorized_active_lab',
      activeEnginesExecutedCount: 5,
      remediatedFindingKeys: ['SBX-EVE-SQLI-8080'],
      cveIntelEvaluated: true,
      businessCriticalityProfile: { tier: 'HIGH', data_classification: 'CONFIDENTIAL', internet_facing: true }
    })
    const dimWith = withCrit.risk_dimensions_breakdown.find((d) => d.dimension.includes('Business Criticality'))!
    assert.equal(dimWith.state, 'CONTEXT_ASSESSED')
    assert.equal(dimWith.score, 7.5)
    assert.equal(withCrit.observed_scope_risk_max_sum, 115)
    assert.equal(withCrit.untested_dimensions_count, 0)
    assert.equal(withCrit.multi_level_risk_metrics?.business_adjusted_risk.status, 'ASSESSED_FROM_ASSET_PROFILE')
    assert.equal(TREPATH_BUILD_MANIFEST.platform_version, '2.29.0')
    assert.equal(TREPATH_BUILD_MANIFEST.release_id, 'TP229.0')
  })

  // Step 4: External Ed25519 co-signing verification + PDF Section 2.3A + SIGNOFF-023 PASS + External Repo Corroboration
  await check('Step 4: External Ed25519 co-signing passes SIGNOFF-023, forbids org self-key, rejects tamper & renders clean 2.29.0 PDF', () => {
    const scanId = 99441122
    const manifestSha = sha('manifest-99441122')
    const orgPair = crypto.generateKeyPairSync('ed25519')
    const orgPubPem = orgPair.publicKey.export({ type: 'spki', format: 'pem' }).toString()
    const orgFp = crypto.createHash('sha256').update(orgPair.publicKey.export({ type: 'spki', format: 'der' })).digest('hex')

    const extPair = crypto.generateKeyPairSync('ed25519')
    const extPubPem = extPair.publicKey.export({ type: 'spki', format: 'pem' }).toString()
    const reviewedAt = '2026-12-06T23:40:00.000Z'
    const payload = buildCanonicalAttestationPayload({
      scan_id: scanId,
      canonical_manifest_sha256: manifestSha,
      reviewer_name: 'Dr. Jane Auditor',
      reviewer_org: 'Independent Assurance LLP',
      disposition: 'APPROVED',
      notes: 'Verified active scan artifacts offline',
      reviewed_at: reviewedAt
    })
    const extSig = crypto.sign(null, Buffer.from(payload, 'utf8'), extPair.privateKey).toString('base64')
    const selfSig = crypto.sign(null, Buffer.from(payload, 'utf8'), orgPair.privateKey).toString('base64')

    // Reject self-attestation
    const selfAttempt = verifyExternalReviewerAttestation(
      {
        scan_id: scanId,
        canonical_manifest_sha256: manifestSha,
        reviewer_name: 'Self Reviewer',
        reviewer_org: 'Internal',
        disposition: 'APPROVED',
        notes: 'self',
        reviewed_at: reviewedAt,
        reviewer_public_key_pem: orgPubPem,
        ed25519_cosignature_base64: selfSig
      },
      orgFp
    )
    assert.equal(selfAttempt.ok, false)
    if (!selfAttempt.ok) assert.equal(selfAttempt.httpStatus, 403)

    // Reject tampered signature
    const tamperAttempt = verifyExternalReviewerAttestation(
      {
        scan_id: scanId,
        canonical_manifest_sha256: manifestSha,
        reviewer_name: 'Dr. Jane Auditor (Tampered)',
        reviewer_org: 'Independent Assurance LLP',
        disposition: 'APPROVED',
        notes: 'Verified active scan artifacts offline',
        reviewed_at: reviewedAt,
        reviewer_public_key_pem: extPubPem,
        ed25519_cosignature_base64: extSig
      },
      orgFp
    )
    assert.equal(tamperAttempt.ok, false)
    if (!tamperAttempt.ok) assert.equal(tamperAttempt.httpStatus, 400)

    // Accept valid independent co-signature
    const okOutcome = verifyExternalReviewerAttestation(
      {
        scan_id: scanId,
        canonical_manifest_sha256: manifestSha,
        reviewer_name: 'Dr. Jane Auditor',
        reviewer_org: 'Independent Assurance LLP',
        disposition: 'APPROVED',
        notes: 'Verified active scan artifacts offline',
        reviewed_at: reviewedAt,
        reviewer_public_key_pem: extPubPem,
        ed25519_cosignature_base64: extSig
      },
      orgFp
    )
    assert.equal(okOutcome.ok, true)
    if (!okOutcome.ok) return

    const findings = [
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
        remediation: 'Use parameterized queries.',
        correlated_sast_findings: [{ finding_key: 'SAST-SQLI-1', rule_id: 'XTRIKE-DF-001', file_path: 'sandbox_app.py', line_number: 66 }]
      }
    ]
    const maturity = evaluateScannerMaturity({
      installed: true,
      started: true,
      targetsProcessed: 2,
      testsExecutedCount: 5,
      resultsParsed: true,
      positiveControlsCount: 1,
      negativeControlsCount: 1,
      externallyAttested: false
    })
    const ledger = [
      { engine_id: 'ENG-HTTP-SEMANTIC', sensor_engine: 'TrePath HTTP', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: false, job_id: 'JOB-HTTP', exit_status: '0', executed_scope: ':8080,:8081', observations_recorded: 2, maturity },
      { engine_id: 'ENG-TLS-DEEP', sensor_engine: 'TrePath TLS', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: false, job_id: 'JOB-TLS', exit_status: '0', executed_scope: ':8443', observations_recorded: 1, maturity },
      { engine_id: 'ENG-NMAP', sensor_engine: 'Nmap + NSE', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: true, job_id: 'JOB-NMAP', exit_status: '0', executed_scope: ':8080', observations_recorded: 3, maturity },
      { engine_id: 'ENG-NUCLEI', sensor_engine: 'Nuclei + httpx', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: true, job_id: 'JOB-NUCLEI', exit_status: '0', executed_scope: ':8080', observations_recorded: 1, maturity },
      { engine_id: 'ENG-ZAP', sensor_engine: 'OWASP ZAP', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: true, job_id: 'JOB-ZAP', exit_status: '0', executed_scope: ':8080', observations_recorded: 1, maturity },
      { engine_id: 'ENG-OPENVAS', sensor_engine: 'OpenVAS NASL', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: true, job_id: 'JOB-OPENVAS', exit_status: '0', executed_scope: ':8080', observations_recorded: 1, maturity },
      { engine_id: 'ENG-EVE', sensor_engine: 'TrePath EVE', operational_status: 'EXECUTED_ISOLATED_SANDBOX', is_active_scanner: true, job_id: 'JOB-EVE', exit_status: '0', executed_scope: ':8080', observations_recorded: 2, maturity }
    ]
    const riskProfile = evaluateCanonicalRiskProfile({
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
      cveIntelEvaluated: true,
      businessCriticalityProfile: { tier: 'HIGH', data_classification: 'CONFIDENTIAL' }
    })

    const rep = generateVerifiedClientPdfReport({
      scan: { id: scanId, target_url: 'http://127.0.0.1:8080', profile: 'authorized_active_lab', status: 'completed', started_at: '2026-12-06T04:00:00Z', completed_at: '2026-12-06T04:05:00Z' },
      asset: { id: 1, asset_key: 'ASSET-00001', hostname: '127.0.0.1', open_ports: [{ port: 8080, protocol: 'tcp', service: 'http', banner: 'http' }, { port: 8081, protocol: 'tcp', service: 'http', banner: 'http' }] },
      assets: [{ id: 1, asset_key: 'ASSET-00001', hostname: '127.0.0.1', open_ports: [{ port: 8080, protocol: 'tcp', service: 'http', banner: 'http' }, { port: 8081, protocol: 'tcp', service: 'http', banner: 'http' }] }],
      endpoints: [{ id: 1, asset_key: 'ASSET-00001', url: 'http://127.0.0.1:8080/', status_code: 200 }, { id: 2, asset_key: 'ASSET-00001', url: 'http://127.0.0.1:8081/health', status_code: 200 }],
      technologies: [],
      intelMatches: [],
      findings,
      attackPaths: [],
      remediations: [],
      retestExecutions: [{ retest_exec_key: 'RTEX-99441122-001', finding_key: 'SBX-EVE-SQLI-8080', status: 'EXECUTED_REMEDIATION_VERIFIED', proof_state: 'REMEDIATION_VERIFIED', before_artifact_sha256: sha('b1'), after_artifact_sha256: sha('a1'), notes: 'Closed SQLi' }],
      riskProfile,
      workspaces: {},
      sensorExecutionLedger: ledger,
      controlMatrix: [{ asset_key: 'ASSET-00001', control: 'Hardened Baseline', classification: 'CONTROL_PRESENT', observed_value: 'HSTS+CSP', artifact_id: 'ART-HTTP' }],
      rawScannerProcessLogs: [
        { engine: 'Nmap 7.98', job_id: 'JOB-NMAP', scanner_version: '7.98', command: 'nmap 127.0.0.1', exit_code: 0, started_at: '2026-12-06T04:00:00Z', completed_at: '2026-12-06T04:01:00Z', artifact_id: 'ART-NMAP', sha256: sha('nmap'), stdout_excerpt: '8080/tcp open' },
        { engine: 'OWASP ZAP 2.17.0', job_id: 'JOB-ZAP', scanner_version: 'OWASP ZAP 2.17.0', command: 'zap.sh -quickurl http://127.0.0.1:8080/', exit_code: 0, started_at: '2026-12-06T04:00:00Z', completed_at: '2026-12-06T04:01:30Z', artifact_id: 'ART-ZAP', sha256: sha('zap'), stdout_excerpt: 'parsed_alerts=1 [40012:XSS]' }
      ],
      benchmarkAccuracy: (() => {
        const m = computeSafeBenchmarkMetrics({ tp: 6, fp: 0, tn: 4, fn: 1 })
        return {
          true_positives_detected: m.tp,
          false_positives: m.fp,
          true_negatives_verified: m.tn,
          false_negatives: m.fn,
          precision: m.precision,
          recall: m.recall,
          specificity: m.specificity,
          accuracy: m.accuracy,
          false_positive_rate: m.fpr,
          false_negative_rate: m.fnr,
          f1_score: m.f1_score,
          evidence_reproducibility: { deterministic_repro_verified: true, reproducibility_rate: 1, method: 'DUAL_PASS' }
        }
      })(),
      cryptographicEvidence: {
        schema_version: TREPATH_BUILD_MANIFEST.evidence_bundle_schema,
        canonical_manifest_sha256: manifestSha,
        ed25519_public_key_spki_bytes: 44,
        ed25519_public_key_pem: orgPubPem,
        ed25519_public_key_fingerprint_sha256: orgFp,
        ed25519_signature_base64: 'AAA=',
        signing_key_id: 'TP-ORG-ED25519-2026-01',
        key_provenance: 'PERSISTENT_ORG_KEY',
        is_persistent_org_key: true,
        bundle_filename: `scan-${scanId}-evidence.bundle.json`,
        trust_anchor_url: 'https://trepath-2-0.vercel.app/.well-known/trepath-pubkey.pem',
        signature_self_verified: true
      },
      externalAttestation: okOutcome.attestation,
      authorizationRecord: { document_ref: 'EXPEDITE-LAB-AUTH-2026-01', signed_by: 'System Owner' },
      authorizationStatus: 'ISOLATED_FIRECRACKER_LOOPBACK_AUTHORIZED_BY_SYSTEM_OWNER'
    } as any)

    assert.equal(rep.gateReport.failed, 0, `PDF gates failed: ${JSON.stringify(rep.gateReport.gates.filter((g) => g.status === 'FAIL'))}`)
    assert.equal(rep.pdfTextViolations.length, 0, `PDF violations: ${JSON.stringify(rep.pdfTextViolations)}`)
    const signoff23 = rep.gateReport.gates.find((g) => g.gate_id === 'SIGNOFF-023')
    assert.equal(signoff23?.status, 'PASS')
    const extComp = rep.gateReport.assurance_components?.find((c) => c.component === 'Independent attestation')
    assert.equal(extComp?.disposition, 'VERIFIED_EXTERNAL_ED25519')
  })

  console.log(`\n=== TP229 STEPS 1-4 TESTS: ${passed} PASSED, ${failed} FAILED ===`)
  if (failed > 0) process.exit(1)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
