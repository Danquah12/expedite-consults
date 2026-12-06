import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { analyzeFileContent } from '../src/xtrikeRepoEngine.js'
import { runGroundTruthSuite } from '../src/groundTruthSuite.js'
import {
  buildCanonicalAttestationPayload,
  verifyExternalReviewerAttestation
} from '../src/externalAttestation.js'
import { generateVerifiedClientPdfReport } from '../src/pdfReportBuilder.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(here, '..')

function test(name: string, fn: () => void | Promise<void>) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      console.log(`PASS  ${name}`)
    })
    .catch((err) => {
      console.error(`FAIL  ${name}: ${err?.stack || err}`)
      process.exitCode = 1
    })
}

function makeBaselinePdfParams() {
  const manifestSha = 'a'.repeat(64)
  return {
    manifestSha,
    params: {
      scan: { id: 910001, target_url: 'http://127.0.0.1:8080', profile: 'authorized_isolated_active_benchmark', status: 'completed', started_at: '2026-12-03T12:00:00.000Z', completed_at: '2026-12-03T12:01:00.000Z' },
      asset: { id: 1, asset_key: 'ASSET-00001', hostname: '127.0.0.1', open_ports: [{ port: 8080, protocol: 'tcp', service: 'http', banner: 'http' }] },
      assets: [{ id: 1, asset_key: 'ASSET-00001', hostname: '127.0.0.1', open_ports: [{ port: 8080, protocol: 'tcp', service: 'http', banner: 'http' }] }],
      endpoints: [{ id: 1, url: 'http://127.0.0.1:8080/api/orders', status_code: 200 }],
      technologies: [],
      intelMatches: [],
      findings: [
        {
          id: 1,
          finding_key: 'EVE-SQLI-ORDERS',
          asset_id: 'ASSET-00001',
          hostname: '127.0.0.1',
          port: 8080,
          effective_origin: 'http://127.0.0.1:8080',
          host_port: '127.0.0.1:8080',
          target_url: 'http://127.0.0.1:8080/api/orders',
          title: 'Unparameterized SQL Filter',
          priority: 'P1-HIGH',
          severity: 'high',
          cvss_score: 7.5,
          cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
          cwe_id: 'CWE-89',
          proof_category: 'RUNTIME_REPRODUCED',
          proof_substate: 'CONFIRMED_EXFILTRATION',
          description: 'SQL injection verified in lab_app.py.',
          remediation: 'Use parameterized ? SQLite bindings.',
          captured_evidence_transcript: 'GET /api/orders returned cross-tenant rows',
          evidence_artifact_id: 'ART-910001-EVE',
          evidence_sha256: 'b'.repeat(64)
        }
      ],
      attackPaths: [],
      independentColocatedExposures: [],
      remediations: [],
      retestExecutions: [],
      riskProfile: {
        overall_risk_index_100: 50,
        normalized_risk_10: 5,
        risk_tier: 'MEDIUM',
        dimension_breakdown: { exploitability: 10, impact: 10, exposure: 10, hardening: 10, attack_paths: 0, threat_intel: 0 }
      },
      sensorExecutionLedger: [
        { engine_id: 'ENG-EVE', sensor_engine: 'TrePath EVE', category: 'Dast', is_active_scanner: true, operational_status: 'EXECUTED_ISOLATED_FIRECRACKER', execution_state: 'COMPLETED_WITH_RESULTS', targets_processed: 1, observations_recorded: 1, job_id: 'JOB-1', exit_status: '0', executed_scope: '127.0.0.1:8080', coverage_impact: 'OK' }
      ],
      controlMatrix: [{ asset_key: 'ASSET-00001', hostname: '127.0.0.1:8080', control: 'Orders API', classification: 'CONTROL_GAP_CONFIRMED', observed_value: '200', artifact_id: 'ART-910001-EVE' }],
      cryptographicEvidence: {
        bundle_filename: 'scan-910001-evidence.bundle.json',
        canonical_manifest_sha256: manifestSha,
        ed25519_public_key_fingerprint_sha256: 'e'.repeat(64),
        is_persistent_org_key: true,
        signing_key_id: 'TP-ORG-ED25519-2026-01',
        trust_anchor_url: 'https://trepath-2-0.vercel.app/.well-known/trepath-pubkey.pem'
      },
      authorizationStatus: 'AUTHORIZED_ISOLATED_ACTIVE_BENCHMARK',
      authorizationRecord: { document_ref: 'AUTH-TEST', signed_by: 'System Owner' }
    }
  }
}

async function main() {
  await test('TP227-A19/A20: all ground-truth cases pass with 0 FP and 0 FN', () => {
    const gt = runGroundTruthSuite()
    assert.equal(gt.totals.fp, 0, 'Expected 0 FP')
    assert.equal(gt.totals.fn, 0, 'Expected 0 FN')
  })

  await test('TP227-A19: Exact LAB_APP_PY produces DATAFLOW_TAINT_CONFIRMED on CWE-89 and 0 CWE-89 on HardenedAppHandler', () => {
    const labRunSrc = fs.readFileSync(path.join(rootDir, 'api/benchmark/lab-run.ts'), 'utf8')
    const startMarker = 'const LAB_APP_PY = `'
    const start = labRunSrc.indexOf(startMarker)
    assert.ok(start >= 0, 'Could not find LAB_APP_PY')
    const bodyStart = start + startMarker.length
    const end = labRunSrc.indexOf('\n`', bodyStart)
    const labPy = labRunSrc.slice(bodyStart, end)
    const full = analyzeFileContent('/vercel/sandbox/lab_app.py', labPy)
    const sqli = full.filter((f) => f.cwe_id === 'CWE-89')
    assert.ok(sqli.some((f) => f.finding_class === 'DATAFLOW_TAINT_CONFIRMED'), `Expected DATAFLOW_TAINT_CONFIRMED on LAB_APP_PY, got: ${JSON.stringify(sqli)}`)

    const hIdx = labPy.indexOf('class HardenedAppHandler')
    const hardened = analyzeFileContent('/vercel/sandbox/lab_app.py#HardenedAppHandler', labPy.slice(hIdx))
    assert.equal(hardened.filter((f) => f.cwe_id === 'CWE-89').length, 0)
  })

  await test('TP227-A22: External Ed25519 co-signing verifies independent key, blocks self-attestation (403) and rejects tampering (400)', () => {
    const orgKeys = crypto.generateKeyPairSync('ed25519')
    const orgFp = crypto.createHash('sha256').update(orgKeys.publicKey.export({ type: 'spki', format: 'der' })).digest('hex')

    const extKeys = crypto.generateKeyPairSync('ed25519')
    const extPubPem = extKeys.publicKey.export({ type: 'spki', format: 'pem' }).toString().trim()
    const baseReq = {
      scan_id: 910001,
      canonical_manifest_sha256: 'a'.repeat(64),
      reviewer_name: 'Jane Independent Auditor',
      reviewer_org: 'External Assurance Partners LLP',
      disposition: 'APPROVED_WITH_CONDITIONS' as const,
      notes: 'Verified detached bundle & egress denial evidence.',
      reviewed_at: '2026-12-03T18:00:00.000Z'
    }
    const canonical = buildCanonicalAttestationPayload(baseReq)
    const validSig = crypto.sign(null, Buffer.from(canonical, 'utf8'), extKeys.privateKey).toString('base64')

    const okRes = verifyExternalReviewerAttestation(
      { ...baseReq, reviewer_public_key_pem: extPubPem, ed25519_cosignature_base64: validSig },
      orgFp
    )
    assert.equal(okRes.ok, true)
    if (okRes.ok) {
      assert.equal(okRes.attestation.signature_valid, true)
      assert.equal(okRes.attestation.verified_independently_from_org_key, true)
    }

    // Attempt self-attestation with org key
    const selfSig = crypto.sign(null, Buffer.from(canonical, 'utf8'), orgKeys.privateKey).toString('base64')
    const selfRes = verifyExternalReviewerAttestation(
      {
        ...baseReq,
        reviewer_public_key_pem: orgKeys.publicKey.export({ type: 'spki', format: 'pem' }).toString().trim(),
        ed25519_cosignature_base64: selfSig
      },
      orgFp
    )
    assert.equal(selfRes.ok, false)
    if (!selfRes.ok) {
      assert.equal(selfRes.httpStatus, 403)
      assert.equal(selfRes.code, 'SELF_ATTESTATION_FORBIDDEN')
    }

    // Tamper manifest hash
    const tampered = verifyExternalReviewerAttestation(
      { ...baseReq, canonical_manifest_sha256: 'b'.repeat(64), reviewer_public_key_pem: extPubPem, ed25519_cosignature_base64: validSig },
      orgFp
    )
    assert.equal(tampered.ok, false)
    if (!tampered.ok) {
      assert.equal(tampered.httpStatus, 400)
      assert.equal(tampered.code, 'INVALID_ED25519_COSIGNATURE')
    }
  })

  await test('PDF Gates & Sections: unattested stays PENDING; valid attestation PASSes SIGNOFF-023; org-spoof rejected; 2.3B & 2.9B render cleanly', async () => {
    const { manifestSha, params } = makeBaselinePdfParams()

    const defaultReport = generateVerifiedClientPdfReport(params)
    assert.equal(defaultReport.gateReport.total_gates, 40)
    assert.equal(defaultReport.gateReport.gate_groups?.length, 6)
    assert.equal(defaultReport.pdfTextViolations.length, 0)
    const signoffDefault = defaultReport.gateReport.gates.find((g) => g.gate_id === 'SIGNOFF-023')
    assert.equal(signoffDefault?.status, 'PENDING')

    const pdfDefaultText = await defaultReport.blob.text()
    assert.ok(pdfDefaultText.includes('2.9B Independent Third-Party SAST Benchmark'), 'Expected Section 2.9B in PDF')
    assert.ok(pdfDefaultText.includes('2.9B-Java'), 'Expected the Java benchmark paragraph in PDF')
    assert.ok(pdfDefaultText.includes('2.9B-JSP'), 'Expected the WAVSEP JSP benchmark paragraph in PDF')
    assert.ok(pdfDefaultText.includes('2.9B-MultiLang'), 'Expected the Multi-Language evaluation paragraph in PDF')

    // TP228: Section 2.7C execution telemetry renders from a job record and keeps the text-violation gate clean
    const telRecord = {
      routed_to_xtrike: true, xtrike_job_id: 'XTRIKE-JOB-TEL', original_url: 'https://github.com/o/r', lifecycle_status: 'SAST_SCA_COMPLETED', sast_sca_execution_state: 'SAST_PARTIAL_COMPLETED',
      repository_metadata: { repo_availability: 'REPOSITORY_AVAILABLE', http_status: 200, default_branch: 'main' },
      acquisition_and_inventory: {
        scan_mode: 'deep', stop_reason: 'COMPLETE', commit_sha: 'a'.repeat(40), files_analyzed_count: 22, eligible_files_count: 22, pending_files_count: 0, files_failed_count: 0,
        unsupported_security_relevant_files_count: 2164, total_files_in_archive_walked: 2399, source_files_analyzed_count: 20, manifest_files_analyzed_count: 2, bytes_analyzed: 53177,
        cross_file_analysis: { participants: 3, findings_count: 1 },
        cross_file_js_ts: { participants: 2, findings_count: 1 },
        cross_file_php: { participants: 2, findings_count: 1 },
        cross_file_go: { participants: 2, findings_count: 1 },
        cross_file_csharp: { participants: 2, findings_count: 1 },
        supply_chain: { components_count: 10, advisories_count: 2, osv: { ok: true } },
        java_project_analysis: { java_files: 5, files_reanalyzed: 2, property_keys: 4 },
        execution_telemetry: { acquisition_total_ms: 3298, analysis_ms: 32, bytes_analyzed: 53177, bytes_walked_uncompressed: 14858356, peak_rss_mb: 306 },
        checkpoint: { resumable: false }
      },
      sast_sca_results: { findings_count: 1, findings: [] }
    }
    const telReport = generateVerifiedClientPdfReport({ ...params, xtrikeRecords: [telRecord] } as any)
    assert.equal(telReport.pdfTextViolations.length, 0, `PDF text violations: ${JSON.stringify(telReport.pdfTextViolations.slice(0, 3))}`)
    assert.equal(telReport.gateReport.total_gates, 40)
    const telText = await telReport.blob.text()
    assert.ok(telText.includes('2.7C Execution Telemetry'), 'Expected Section 2.7C in PDF')
    assert.ok(telText.includes('go 2/1') && telText.includes('cs 2/1'), 'Expected Go and C# cross-file telemetry in Section 2.7C')

    // Valid external attestation + isolation verification
    const extKeys = crypto.generateKeyPairSync('ed25519')
    const extPubPem = extKeys.publicKey.export({ type: 'spki', format: 'pem' }).toString().trim()
    const baseReq = {
      scan_id: 910001,
      canonical_manifest_sha256: manifestSha,
      reviewer_name: 'External QA Auditor',
      reviewer_org: 'ThirdParty Sec Labs',
      disposition: 'APPROVED' as const,
      reviewed_at: '2026-12-03T18:05:00.000Z'
    }
    const sig = crypto.sign(null, Buffer.from(buildCanonicalAttestationPayload(baseReq), 'utf8'), extKeys.privateKey).toString('base64')
    const attested = verifyExternalReviewerAttestation({ ...baseReq, reviewer_public_key_pem: extPubPem, ed25519_cosignature_base64: sig }, 'e'.repeat(64))
    assert.equal(attested.ok, true)

    const attestedReport = generateVerifiedClientPdfReport({
      ...params,
      externalAttestation: attested.ok ? attested.attestation : null,
      runtimeIsolationVerification: {
        isolation_status: 'IN_GUEST_EGRESS_DENIED_VERIFIED',
        network_policy_requested: 'deny-all',
        snapshot_id: 'snap_test123',
        hostname: 'localhost',
        guest_kernel: 'Linux 6.1',
        guest_os: 'Ubuntu 22.04 LTS',
        network_interfaces: [{ iface: 'lo', rx_bytes: 1024, tx_bytes: 1024 }],
        route_count: 0,
        default_gateway_count: 0,
        egress_blocked_count: 3,
        egress_tested_count: 3,
        all_external_egress_blocked: true,
        loopback_target_reachable: true,
        probe_artifact_id: 'ART-910001-ISOLATION',
        probe_sha256: 'c'.repeat(64),
        egress_denial_tests: [{ target_ip: '1.1.1.1', target_port: 443, blocked: true, os_error: 'OSError: Network unreachable', latency_ms: 0.25 }],
        loopback_positive_control: { target_ip: '127.0.0.1', target_port: 8080, connected: true, latency_ms: 0.41, error: null },
        scanner_binary_digests: [{ tool: 'nmap', resolved_path: '/usr/bin/nmap', sha256: 'd'.repeat(64), bytes: 123456 }],
        attestation_boundary_note: 'In-guest verification only; host hypervisor attestation not exposed by Vercel Sandbox.'
      }
    })
    assert.equal(attestedReport.gateReport.total_gates, 40)
    assert.equal(attestedReport.gateReport.gate_groups?.length, 6)
    assert.equal(attestedReport.pdfTextViolations.length, 0)
    assert.equal(attestedReport.gateReport.gates.find((g) => g.gate_id === 'SIGNOFF-023')?.status, 'PASS')

    const pdfAttestedText = await attestedReport.blob.text()
    assert.ok(pdfAttestedText.includes('2.3B Firecracker MicroVM Runtime Isolation'), 'Expected Section 2.3B in PDF')

    // Org-key spoofed attestation must NOT pass SIGNOFF-023
    const spoofedReport = generateVerifiedClientPdfReport({
      ...params,
      externalAttestation: attested.ok ? { ...attested.attestation, reviewer_key_fingerprint_sha256: 'e'.repeat(64) } : null
    })
    assert.equal(spoofedReport.gateReport.gates.find((g) => g.gate_id === 'SIGNOFF-023')?.status, 'PENDING')
  })
}

main()
