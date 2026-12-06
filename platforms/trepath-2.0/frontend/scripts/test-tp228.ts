/**
 * TP228 regression tests: canonical finding schema + quarantine, gate/dataset reconciliation (the SEMANTIC-042 /
 * SECRET-044 wrapper-object defect), file-disposition accounting, assurance component dispositions, and the
 * held-out benchmark acceptance gate. Runs against the same functions production uses.
 */
import assert from 'node:assert/strict'
import { canonicalizeFinding, summarizeCanonicalInventory, computeAssuranceComponents, reconcileInventory, ACCEPTANCE_TARGETS } from '../src/canonicalFindings.js'
import { classifyFileDisposition, analyzeFileContent } from '../src/xtrikeRepoEngine.js'
import { generateVerifiedClientPdfReport } from '../src/pdfReportBuilder.js'
import { GROUND_TRUTH_CASES, runGroundTruthSuite } from '../src/groundTruthSuite.js'
import external from '../src/externalBenchmarkResults.json' with { type: 'json' }

let failed = 0
async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn()
    console.log(`PASS  ${name}`)
  } catch (e: any) {
    failed++
    console.error(`FAIL  ${name}: ${e?.stack || e}`)
  }
}

const good = (over: any = {}) => ({
  rule_id: 'XTRIKE-DF-001', category: 'SAST', severity: 'HIGH', cwe_id: 'CWE-89', file_path: 'a.py', line_number: 3,
  file_sha256: 'a'.repeat(64), evidence_line: 'x', source_to_sink_trace: 'Intraprocedural Python dataflow confirmed in a.py:3: source request.args@L1 -> L1:t -> L3:db.execute',
  finding_class: 'DATAFLOW_TAINT_CONFIRMED', semantic_basis: 'proved', evidence_sha256: 'b'.repeat(64), ...over
})

function pdfParams(records: any[]) {
  return {
    scan: { id: 910002, target_url: 'https://example.com', profile: 'limited_non_intrusive_http_tls', status: 'completed', started_at: '2026-12-05T12:00:00.000Z', completed_at: '2026-12-05T12:01:00.000Z' },
    asset: { id: 1, asset_key: 'ASSET-00001', hostname: 'example.com', open_ports: [{ port: 443, protocol: 'tcp', service: 'https', banner: 'https' }] },
    assets: [{ id: 1, asset_key: 'ASSET-00001', hostname: 'example.com', open_ports: [{ port: 443, protocol: 'tcp', service: 'https', banner: 'https' }] }],
    endpoints: [{ id: 1, url: 'https://example.com/', status_code: 200 }],
    technologies: [], intelMatches: [], findings: [], attackPaths: [], remediations: [], retestExecutions: [],
    riskProfile: { overall_risk_index_100: 10, normalized_risk_10: 1, risk_tier: 'LOW', dimension_breakdown: {} },
    sensorExecutionLedger: [], controlMatrix: [],
    xtrikeRecords: records
  } as any
}

const rec = (findings: any[]) => ({
  routed_to_xtrike: true,
  original_url: 'https://github.com/o/r',
  xtrike_job_id: 'XT-1',
  lifecycle_status: 'SAST_SCA_COMPLETED',
  sast_sca_execution_state: 'SAST_PARTIAL_COMPLETED',
  acquisition_and_inventory: {
    commit_sha: 'c'.repeat(40), files_analyzed_count: 1, eligible_files_count: 1, total_files_in_archive_walked: 3,
    coverage_completeness: { fully_analyzed: false, partial_reason: 'RAPID_MODE_FILE_BUDGET', pending: 0, failed: 0, unsupported_security_relevant: 0 }
  },
  sast_sca_results: { findings_count: findings.length, findings }
})

async function main() {
  await test('canonical schema: engine classes map to the required taxonomy; legacy records are QUARANTINED', () => {
    assert.equal(canonicalizeFinding(good()).canonical_class, 'STATIC_VULNERABILITY_CONFIRMED')
    assert.equal(canonicalizeFinding(good({ finding_class: 'SAME_LINE_TAINT_SOURCE' })).canonical_class, 'STATIC_DATAFLOW_CANDIDATE')
    assert.equal(canonicalizeFinding(good({ category: 'SECRET_SCAN', finding_class: 'PATTERN_CANDIDATE' })).canonical_class, 'HARDCODED_SECRET_CANDIDATE')
    assert.equal(canonicalizeFinding(good({ finding_class: 'FIXTURE_CREDENTIAL' })).canonical_class, 'TEST_FIXTURE_CREDENTIAL')
    assert.equal(canonicalizeFinding(good({ finding_class: 'DEPENDENCY_POLICY_OBSERVATION' })).canonical_class, 'DEPENDENCY_POLICY_VIOLATION')
    assert.equal(canonicalizeFinding(good({ finding_class: 'PATTERN_CANDIDATE', cwe_id: 'CWE-1395', advisory_ref: 'CVE-2021-1' })).canonical_class, 'ADVISORY_MATCHED_VULNERABILITY')
    const legacy = canonicalizeFinding(good({ finding_class: undefined, semantic_basis: undefined }))
    assert.equal(legacy.quarantined, true)
    assert.equal(legacy.counts_as_confirmed, false)
    assert.equal(canonicalizeFinding(good({ finding_class: 'MADE_UP' })).quarantined, true)
  })

  await test('canonical schema: static proof is never RUNTIME_REPRODUCED and carries source/sink/path', () => {
    const c = canonicalizeFinding(good())
    assert.equal(c.reachability_state, 'STATIC_PATH_CONFIRMED_NOT_RUNTIME_EXERCISED')
    assert.equal(c.source, 'request.args')
    assert.equal(c.sink, 'db.execute')
    assert.ok(c.dataflow_path && c.dataflow_path.includes('L3:db.execute'))
  })

  await test('SEMANTIC-042 defect repro: wrapped findings are unwrapped (no UNCLASSIFIED), legacy records are quarantined and FAIL the gate', async () => {
    const wrapped = generateVerifiedClientPdfReport(pdfParams([rec([good(), good({ line_number: 9 }), good({ category: 'SECRET_SCAN', finding_class: 'PATTERN_CANDIDATE', rule_id: 'XTRIKE-SEC-001', cwe_id: 'CWE-798', line_number: 12, evidence_redacted: true })])]))
    const t1 = await wrapped.blob.text()
    assert.ok(!t1.includes('UNCLASSIFIED'), 'wrapper objects must not be counted as UNCLASSIFIED')
    assert.ok(t1.includes('Canonical classes'), 'canonical class summary expected')
    const withLegacy = generateVerifiedClientPdfReport(pdfParams([rec([good(), good({ finding_class: undefined, semantic_basis: undefined, line_number: 7 })])]))
    const t2 = await withLegacy.blob.text()
    assert.ok(t2.includes('QUARANTINED 1/2'), 'legacy record must be quarantined')
    assert.equal(withLegacy.gateReport.total_gates, 40)
    const sem = withLegacy.gateReport.assurance_components?.find((c) => c.component === 'SAST semantic validation')
    assert.equal(sem?.disposition, 'FAILED')
    const ok = wrapped.gateReport.assurance_components?.find((c) => c.component === 'SAST semantic validation')
    assert.equal(ok?.disposition, 'PASSED')
  })

  await test('SECRET-044 defect repro: secret findings inside {repo,commit,jobId,finding} wrappers are counted and reconcile', () => {
    const wrapped = [{ repo: 'r', commit: 'c', jobId: 'j', finding: good({ category: 'SECRET_SCAN', finding_class: 'PATTERN_CANDIDATE', rule_id: 'XTRIKE-SEC-001', cwe_id: 'CWE-798', evidence_redacted: true }) }, { repo: 'r', commit: 'c', jobId: 'j', finding: good() }]
    const r = reconcileInventory(wrapped, 2)
    assert.equal(r.secretRaw, 1)
    assert.equal(r.secretCanonical, 1)
    assert.equal(r.ok, true)
    assert.equal(reconcileInventory(wrapped, 3).ok, false, 'a count mismatch between sections must fail reconciliation')
  })

  await test('release structure: semantic failure and benchmark are reported per component; overall stays INSUFFICIENT', () => {
    const comps = computeAssuranceComponents({
      isLimitedPassive: true, reportConsistencyFailed: 0, blockingFailures: 0, staticFindingsTotal: 397,
      inventory: summarizeCanonicalInventory(Array.from({ length: 397 }, () => canonicalizeFinding({}))), evidenceIntegrityOk: true,
      externalBenchmark: external, activeEnginesExecuted: 0, activeEnginesRegistered: 5, hasValidExternalAttestation: false, attestationRejected: false
    })
    const get = (n: string) => comps.find((c) => c.component === n)!.disposition
    assert.equal(get('HTTP/TLS report'), 'LIMITED_RELEASE')
    assert.equal(get('SAST evidence integrity'), 'SELF_VERIFIED')
    assert.equal(get('SAST semantic validation'), 'FAILED')
    assert.equal(get('Active penetration testing'), 'NOT_EXECUTED')
    assert.equal(get('Overall enterprise assurance'), 'INSUFFICIENT')
    assert.equal(get('Independent attestation'), 'PENDING')
  })

  await test('file-disposition accounting: every entry gets exactly one reason; JSP is ANALYZABLE and templates/ASP remain UNSUPPORTED', () => {
    const cases: Array<[string, string]> = [
      ['src/main/webapp/active/index.jsp', 'ANALYZABLE_SOURCE'],
      ['views/page.aspx', 'UNSUPPORTED_SECURITY_RELEVANT_LANGUAGE'],
      ['views/page.html', 'UNSUPPORTED_SECURITY_RELEVANT_LANGUAGE'],
      ['src/App.tsx', 'ANALYZABLE_SOURCE'],
      ['app/models.py', 'ANALYZABLE_SOURCE'],
      ['package.json', 'MANIFEST'],
      ['node_modules/x/index.js', 'EXCLUDED_VENDOR_OR_BUILD_DIRECTORY'],
      ['static/app.min.js', 'EXCLUDED_GENERATED_OR_MINIFIED'],
      ['img/logo.png', 'EXCLUDED_BINARY_OR_MEDIA'],
      ['README.md', 'EXCLUDED_DOCUMENTATION'],
      ['tests/test_a.py', 'EXCLUDED_TEST_DIRECTORY']
    ]
    for (const [p, expected] of cases) assert.equal(classifyFileDisposition(p), expected, p)
  })

  await test('regression suite is fully green with 0 FP / 0 FN (count derived, not hardcoded)', () => {
    const gt = runGroundTruthSuite()
    assert.equal(gt.cases.length, GROUND_TRUTH_CASES.length)
    assert.equal(gt.totals.fp, 0)
    assert.equal(gt.totals.fn, 0)
  })

  await test('held-out benchmark acceptance: recall/precision/specificity/F1 meet the next milestone (>=70/80/90/74)', () => {
    const h = (external as any).held_out_split.aggregate
    assert.ok(h.recall >= ACCEPTANCE_TARGETS.recall, `recall ${h.recall}`)
    assert.ok(h.precision >= ACCEPTANCE_TARGETS.precision, `precision ${h.precision}`)
    assert.ok(h.specificity >= ACCEPTANCE_TARGETS.specificity, `specificity ${h.specificity}`)
    assert.ok(h.f1 >= ACCEPTANCE_TARGETS.f1, `f1 ${h.f1}`)
    // development and held-out must be disjoint and exhaustive
    const d = (external as any).development_split.cases
    const o = (external as any).held_out_split.cases
    assert.equal(d + o, (external as any).in_scope_cases_evaluated)
  })

  await test('engine does not reference benchmark artifacts (no hardcoded file names / labels)', async () => {
    const fs = await import('node:fs')
    for (const f of ['pythonDataflow.ts', 'javaDataflow.ts', 'jspDataflow.ts', 'goDataflow.ts', 'csharpDataflow.ts', 'rustDataflow.ts', 'cppDataflow.ts', 'iacAnalyzer.ts', 'templateAnalyzer.ts', 'remediationRegistry.ts', 'dataflowEngine.ts', 'xtrikeRepoEngine.ts', 'staticSemantics.ts', 'misuseRules.ts', 'supplyChain.ts', 'scaReachability.ts']) {
      const src = fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')
      assert.ok(!/BenchmarkTest\d|expectedresults|OWASP-Benchmark|BenchmarkPython|BenchmarkJava|wavsep|inclusion-logic/i.test(src), `${f} references benchmark artifacts`)
    }
  })

  await test('detection spot checks: previously-missed classes are now detected without false alarms on safe twins', () => {
    const has = (code: string, cwe: string, p = 'x.py') => analyzeFileContent(p, code).some((f) => f.cwe_id === cwe && f.severity !== 'INFO' && f.finding_class !== 'DANGEROUS_API_OBSERVATION')
    assert.equal(has("@app.route('/a')\ndef a():\n    v = request.args.get('v')\n    return v\n", 'CWE-79'), true)
    assert.equal(has("@app.route('/a')\ndef a():\n    v = request.args.get('v')\n    return 'ok'\n", 'CWE-79'), false)
    assert.equal(has("import subprocess\ndef a(request):\n    h = request.args.get('h')\n    subprocess.run(f'ping {h}', shell=True)\n", 'CWE-78'), true)
    assert.equal(has("import subprocess\ndef a(request):\n    subprocess.run('ping localhost', shell=True)\n", 'CWE-78'), false)
  })

  if (failed > 0) {
    console.error(`\nTP228 TESTS FAILED: ${failed}`)
    process.exit(1)
  }
  console.log('\nTP228 TESTS PASSED')
}
main()
