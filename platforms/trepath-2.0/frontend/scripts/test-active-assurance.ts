/**
 * Regression test suite for TrePath 2.27.0/2.28.0 Active Penetration Testing & Operational Validation fixes
 * (Scan #135150 audit items: TP227-A01, A02, A04, A05, A06, A07, A08, A09, A10, A11, A13, A14, A15).
 */
import crypto from 'node:crypto'
import {
  parseZapXmlAlerts,
  computeSafeBenchmarkMetrics,
  deduplicateFindingsByRootCause,
  detectDuplicateOrMisclassifiedFindings,
  validateCausalAttackPaths
} from '../src/activeAssuranceHelpers.js'
import { evaluateCanonicalRiskProfile } from '../src/riskEngine222.js'
import { calculateCvss31BaseScore } from '../src/cvss31.js'
import { analyzeFileContent } from '../src/xtrikeRepoEngine.js'
import { generateVerifiedClientPdfReport } from '../src/pdfReportBuilder.js'
import { TREPATH_BUILD_MANIFEST } from '../src/buildManifest.js'
import groundTruthResults from '../src/groundTruthResults.json'

let passed = 0
let failed = 0

function assert(cond: unknown, label: string, detail = '') {
  if (cond) {
    passed++
    console.log(`PASS  ${label}${detail ? ` (${detail})` : ''}`)
  } else {
    failed++
    console.error(`FAIL  ${label}${detail ? ` -> ${detail}` : ''}`)
  }
}

function sha256(s: string): string {
  return crypto.createHash('sha256').update(s, 'utf8').digest('hex')
}

async function main() {
  // 1. TP227-A11: Production analyzeFileContent() on Python f-string SQLi + HardenedAppHandler TN
  const labPySample = `
from urllib.parse import urlparse, parse_qs
class BenchmarkAppHandler:
    def do_GET(self):
        qs = parse_qs(urlparse(self.path).query)
        t = qs.get("tenant", ["tenant_alpha"])[0]
        rows = db.execute(f"SELECT id, tenant, item, amount FROM orders WHERE tenant = '{t}'").fetchall()
class HardenedAppHandler:
    def do_GET(self):
        rows = db.execute("SELECT id, tenant, item, amount FROM orders WHERE tenant = ?", (t,)).fetchall()
`
  const fullSast = analyzeFileContent('/vercel/sandbox/lab_app.py', labPySample, { repositoryUrl: 'lab://127.0.0.1' })
  const hardenedSast = analyzeFileContent(
    '/vercel/sandbox/lab_app.py#HardenedAppHandler',
    labPySample.slice(labPySample.indexOf('class HardenedAppHandler')),
    { repositoryUrl: 'lab://127.0.0.1' }
  )
  assert(fullSast.some(f => f.cwe_id === 'CWE-89' && (f.rule_id === 'XTRIKE-DF-001' || f.rule_id === 'XTRIKE-SAST-003')), 'TP227-A11: prod analyzeFileContent detects Python f-string CWE-89')
  assert(hardenedSast.filter(f => f.cwe_id === 'CWE-89').length === 0, 'TP227-A11: prod analyzeFileContent produces 0 CWE-89 on parameterized HardenedAppHandler')

  // 2. TP227-A06: Individual ZAP XML <alertitem> parsing
  const sampleZapXml = `<?xml version="1.0"?>
<OWASPZAPReport>
  <site name="http://127.0.0.1:8080">
    <alerts>
      <alertitem>
        <pluginid>40012</pluginid><alertRef>40012</alertRef>
        <name>Cross Site Scripting (Reflected)</name><riskcode>3</riskcode><confidence>2</confidence>
        <riskdesc>High (Medium)</riskdesc><cweid>79</cweid><wascid>8</wascid>
        <desc>&lt;p&gt;Reflected XSS in q query parameter.&lt;/p&gt;</desc>
        <solution>&lt;p&gt;HTML encode output in search view.&lt;/p&gt;</solution>
        <instances><instance><uri>http://127.0.0.1:8080/search?q=trepath_probe</uri><method>GET</method><param>q</param><evidence>trepath_probe</evidence></instance></instances>
      </alertitem>
      <alertitem>
        <pluginid>10038</pluginid><alertRef>10038-1</alertRef>
        <name>Content Security Policy (CSP) Header Not Set</name><riskcode>2</riskcode><confidence>3</confidence>
        <riskdesc>Medium (High)</riskdesc><cweid>693</cweid><wascid>15</wascid>
        <desc>&lt;p&gt;Content Security Policy header is missing.&lt;/p&gt;</desc>
        <solution>&lt;p&gt;Configure Content-Security-Policy header.&lt;/p&gt;</solution>
        <instances><instance><uri>http://127.0.0.1:8080/search</uri><method>GET</method></instance></instances>
      </alertitem>
      <alertitem>
        <pluginid>10021</pluginid><alertRef>10021</alertRef>
        <name>X-Content-Type-Options Header Missing</name><riskcode>1</riskcode><confidence>2</confidence>
        <riskdesc>Low (Medium)</riskdesc><cweid>693</cweid><wascid>15</wascid>
        <desc>&lt;p&gt;Anti-MIME-Sniffing header X-Content-Type-Options not set.&lt;/p&gt;</desc>
        <solution>&lt;p&gt;Set X-Content-Type-Options: nosniff.&lt;/p&gt;</solution>
        <instances><instance><uri>http://127.0.0.1:8080/search</uri><method>GET</method></instance></instances>
      </alertitem>
      <alertitem>
        <pluginid>10109</pluginid><alertRef>10109</alertRef>
        <name>Modern Web Application</name><riskcode>0</riskcode><confidence>2</confidence>
        <riskdesc>Informational (Medium)</riskdesc><cweid>-1</cweid>
        <desc>Informational tech notice.</desc><solution>No action needed.</solution>
      </alertitem>
    </alerts>
  </site>
</OWASPZAPReport>`
  const parsedZap = parseZapXmlAlerts(sampleZapXml, 'LAB-8080')
  assert(parsedZap.length === 4, 'TP227-A06: parses all 4 unique ZAP alerts instead of lumping them')
  assert(parsedZap.find(a => a.pluginid === '40012')?.cwe_id === 'CWE-79' && parsedZap.find(a => a.pluginid === '40012')?.proof_state === 'RUNTIME_REPRODUCED', 'TP227-A06: XSS mapped to CWE-79 RUNTIME_REPRODUCED')
  assert(parsedZap.find(a => a.pluginid === '10038')?.is_hardening_control === true && parsedZap.find(a => a.pluginid === '10038')?.cwe_id === 'CWE-693', 'TP227-A06: CSP missing classified as CWE-693 hardening gap')
  assert(parsedZap.find(a => a.pluginid === '10109')?.classification === 'INFORMATIONAL', 'TP227-A06: riskcode=0 routed to INFORMATIONAL')

  // 3. TP227-A01: Canonical root-cause deduplication (merge XTRIKE SAST CWE-89 + EVE CWE-89)
  const runtimeRaw = [
    {
      finding_key: 'EVE-BFLA-ADMIN-EXPORT-LAB-8080',
      title: 'Unauthenticated Admin Ledger Export (BFLA)',
      cwe_id: 'CWE-285',
      cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
      cvss_score: 7.5,
      severity: 'high',
      priority: 'P1-HIGH',
      proof_state: 'IMPACT_VERIFIED',
      hostname: '127.0.0.1',
      effective_origin: 'http://127.0.0.1:8080',
      host_port: '127.0.0.1:8080',
      endpoint: 'http://127.0.0.1:8080/api/admin/ledger-export',
      description: 'Unauthenticated GET to /api/admin/ledger-export returned tenant_beta ledger JSON.',
      remediation: 'Enforce admin role authorization check returning HTTP 403 for unauthenticated callers.',
      evidence_artifact_id: 'ART-1-EVE',
      evidence_sha256: sha256('bfla'),
      captured_evidence_transcript: 'GET /api/admin/ledger-export -> 200'
    },
    {
      finding_key: 'EVE-SQLI-CROSS-TENANT-LAB-8080',
      title: 'Unparameterized SQL Query Filter Exposes Cross-Tenant Order Records',
      cwe_id: 'CWE-89',
      cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
      cvss_score: 7.5,
      severity: 'high',
      priority: 'P1-HIGH',
      proof_state: 'IMPACT_VERIFIED',
      hostname: '127.0.0.1',
      effective_origin: 'http://127.0.0.1:8080',
      host_port: '127.0.0.1:8080',
      endpoint: 'http://127.0.0.1:8080/api/orders',
      description: 'GET /api/orders interpolated tenant parameter directly into SQLite SELECT query.',
      remediation: 'Use parameterized SQLite placeholders (WHERE tenant = ?).',
      evidence_artifact_id: 'ART-1-EVE',
      evidence_sha256: sha256('sqli'),
      captured_evidence_transcript: 'GET /api/orders -> 200 tenant_beta'
    },
    {
      finding_key: 'NUCLEI-EXPOSED-ENV-LAB-8080',
      title: 'Exposed Environment Configuration File (/.env)',
      cwe_id: 'CWE-200',
      cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N',
      cvss_score: 5.3,
      severity: 'medium',
      priority: 'P2-MEDIUM',
      proof_state: 'RUNTIME_REPRODUCED',
      hostname: '127.0.0.1',
      effective_origin: 'http://127.0.0.1:8080',
      host_port: '127.0.0.1:8080',
      endpoint: 'http://127.0.0.1:8080/.env',
      description: 'Exposed non-secret lab environment metadata markers at /.env.',
      remediation: 'Deny HTTP routing to dotfiles including /.env.',
      evidence_artifact_id: 'ART-1-NUCLEI',
      evidence_sha256: sha256('env'),
      captured_evidence_transcript: 'Nuclei match /.env'
    },
    {
      finding_key: 'OPENVAS-EXPOSED-DEBUG-LAB-8080',
      title: 'Exposed Debug Configuration Endpoint (/debug/config)',
      cwe_id: 'CWE-215',
      cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N',
      cvss_score: 5.3,
      severity: 'medium',
      priority: 'P2-MEDIUM',
      proof_state: 'RUNTIME_REPRODUCED',
      hostname: '127.0.0.1',
      effective_origin: 'http://127.0.0.1:8080',
      host_port: '127.0.0.1:8080',
      endpoint: 'http://127.0.0.1:8080/debug/config',
      description: 'OpenVAS NASL verified /debug/config exposure on port 8080 returning diagnostic JSON.',
      remediation: 'Disable /debug/config or enforce admin authentication.',
      evidence_artifact_id: 'ART-1-OPENVAS',
      evidence_sha256: sha256('dbg'),
      captured_evidence_transcript: 'NVT_CONFIRMED|CWE-215 | Body: {"debug": true}'
    },
    ...parsedZap
      .filter(z => z.classification !== 'INFORMATIONAL')
      .map(z => {
        const calc = calculateCvss31BaseScore(z.cvss_vector)
        return {
          finding_key: z.finding_key,
          title: z.title,
          cwe_id: z.cwe_id,
          cvss_vector: z.cvss_vector,
          cvss_score: calc.baseScore,
          severity: calc.severity.toLowerCase(),
          priority: calc.baseScore >= 4.0 ? 'P2-MEDIUM' : 'P3-LOW',
          proof_state: z.proof_state,
          proof_substate: z.proof_substate,
          is_hardening_control: z.is_hardening_control,
          hostname: '127.0.0.1',
          effective_origin: 'http://127.0.0.1:8080',
          host_port: '127.0.0.1:8080',
          endpoint: z.endpoint,
          description: z.description,
          remediation: z.remediation,
          evidence_artifact_id: 'ART-1-ZAP',
          evidence_sha256: sha256('zap'),
          captured_evidence_transcript: z.transcript
        }
      })
  ]

  const staticToMerge = fullSast.map(sf => ({
    ...sf,
    finding_key: 'XTRIKE-SAST-SQLI-LAB-APP-PY'
  }))
  const dedup = deduplicateFindingsByRootCause(runtimeRaw, staticToMerge)
  assert(dedup.mergedCount === 1 && dedup.standaloneStaticFindings.length === 0, 'TP227-A01: SAST CWE-89 merged onto EVE CWE-89 without duplicate vulnerability row')
  const mergedSqli = dedup.deduplicatedFindings.find(f => f.finding_key === 'EVE-SQLI-CROSS-TENANT-LAB-8080')
  assert(mergedSqli?.correlated_sast_findings?.length === 1 && mergedSqli?.evidence_sources?.includes('ENG-XTRIKE-SAST'), 'TP227-A01: EVE SQLi carries correlated_sast_findings and ENG-XTRIKE-SAST attribution')
  assert(detectDuplicateOrMisclassifiedFindings(dedup.deduplicatedFindings).valid === true, 'TP227-A01: deduplicated list passes duplicate/misclassification detector')

  // 4. TP227-A02, A04, A09, A10: RiskEngine checks (no double-counting, 0/15 threat intel, 0/10 causal attack path, full T1 breakdown)
  const risk0 = evaluateCanonicalRiskProfile({
    scanId: 900135150,
    verifiedObservationsCount: 11,
    findings: dedup.deduplicatedFindings,
    reachableOriginsCount: 3,
    retrieved2xxUrlsCount: 7,
    executedRetestsCount: 3,
    assessmentMode: 'authorized_isolated_active_benchmark',
    validatedAttackPathsCount: 0,
    remediatedFindingKeys: ['NUCLEI-EXPOSED-ENV-LAB-8080', 'EVE-BFLA-ADMIN-EXPORT-LAB-8080', 'EVE-SQLI-CROSS-TENANT-LAB-8080'],
    assetHostnames: ['http://127.0.0.1:8080', 'http://127.0.0.1:8081', 'https://127.0.0.1:8443'],
    confirmedCveCount: 0,
    confirmedKevCount: 0,
    cveIntelEvaluated: true
  })
  const intelDim = risk0.risk_dimensions_breakdown.find(d => d.dimension.includes('Threat Intelligence'))
  const pathDim = risk0.risk_dimensions_breakdown.find(d => d.dimension.includes('Attack Paths'))
  const hardDim = risk0.risk_dimensions_breakdown.find(d => d.dimension.includes('Hardening'))
  const explDim = risk0.risk_dimensions_breakdown.find(d => d.dimension.includes('Exploitability'))
  assert(intelDim?.score === 0 && intelDim?.state === 'ZERO_RISK_OBSERVED', 'TP227-A02: 0 CVE/KEV -> Threat Intel = 0/15 (never 14/15)')
  assert(pathDim?.score === 0 && pathDim?.state === 'ZERO_RISK_OBSERVED', 'TP227-A10: 0 causal chains -> Attack Paths = 0/10')
  assert(hardDim && hardDim.score !== null && hardDim.score < 10, `TP227-A04: active exploits excluded from Hardening (hardening=${hardDim?.score}/20)`)
  assert(explDim && explDim.score === 25, `TP227-A04: non-hardening active findings scored in Exploitability (${explDim?.score}/25)`)
  assert(Boolean(risk0.post_retest_t1_breakdown && risk0.post_retest_t1_breakdown.dimensions.length === 7), 'TP227-A09: T1 breakdown populated with all 7 dimensions')
  assert((risk0.verified_t1_risk_index_10 ?? 99) < (risk0.overall_risk_index_10 ?? 0), `TP227-A09: T1 (${risk0.verified_t1_risk_index_10}) < T0 (${risk0.overall_risk_index_10})`)

  // Verify CVE weighting works when actual CVEs/KEVs exist
  const riskWithCve = evaluateCanonicalRiskProfile({
    scanId: 900135151,
    verifiedObservationsCount: 5,
    findings: dedup.deduplicatedFindings.slice(0, 1),
    reachableOriginsCount: 1,
    retrieved2xxUrlsCount: 1,
    executedRetestsCount: 0,
    assessmentMode: 'authorized_isolated_active_benchmark',
    validatedAttackPathsCount: 0,
    confirmedCveCount: 1,
    confirmedKevCount: 1,
    cveIntelEvaluated: true
  })
  assert(riskWithCve.risk_dimensions_breakdown.find(d => d.dimension.includes('Threat Intelligence'))?.score === 8, 'TP227-A02: 1 CVE + 1 KEV = 8/15')

  // Verify passive bare-hostname hostMap does NOT duplicate origins
  const passiveRisk = evaluateCanonicalRiskProfile({
    scanId: 900135152,
    verifiedObservationsCount: 4,
    findings: [{ finding_key: 'HTTP-CSP-MISSING-A', hostname: 'owasp.org', effective_origin: 'https://owasp.org', severity: 'medium', proof_state: 'CONTROL_GAP_CONFIRMED' }],
    reachableOriginsCount: 1,
    retrieved2xxUrlsCount: 1,
    executedRetestsCount: 0,
    assessmentMode: 'limited_non_intrusive_http_tls',
    assetHostnames: ['owasp.org']
  })
  assert(passiveRisk.multi_level_risk_metrics?.individual_asset_risk.length === 1 && passiveRisk.multi_level_risk_metrics?.individual_asset_risk[0].hostname === 'owasp.org', 'Passive hostMap does not duplicate bare hostname vs effective_origin')

  // 5. TP227-A05: CVSS v3.1 scores match demonstrated read-only lab impact
  assert(calculateCvss31BaseScore('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N').baseScore === 7.5, 'TP227-A05: read-only SQLi/BFLA CVSS = 7.5 High')
  assert(calculateCvss31BaseScore('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N').baseScore === 5.3, 'TP227-A05: non-secret .env / debug CVSS = 5.3 Medium')

  // 6. TP227-A07: Safe benchmark metrics on 0/0 denominators
  const nmapMetrics = computeSafeBenchmarkMetrics({ tp: 1, fp: 0, tn: 0, fn: 0 })
  const httpMetrics = computeSafeBenchmarkMetrics({ tp: 0, fp: 0, tn: 1, fn: 0 })
  const zeroMetrics = computeSafeBenchmarkMetrics({ tp: 0, fp: 0, tn: 0, fn: 0 })
  assert(nmapMetrics.precision === 1 && nmapMetrics.recall === 1 && nmapMetrics.specificity === null, 'TP227-A07: Nmap 0 TN + 0 FP -> specificity === null (never 1)')
  assert(httpMetrics.precision === null && httpMetrics.recall === null && httpMetrics.specificity === 1, 'TP227-A07: HTTP 0 TP + 0 FP/FN -> prec/rec === null')
  assert(zeroMetrics.f1_score === null, 'TP227-A07: empty metrics -> F1 === null')

  // 7. TP227-A10: Causal AttackGraph rejection of non-causal chain
  const validKeySet = new Set(dedup.deduplicatedFindings.map(f => String(f.finding_key).toUpperCase()))
  const fakeNonCausal = [
    {
      path_key: 'PATH-FAKE-01',
      steps_json: [
        { step: 1, finding_key: 'OPENVAS-EXPOSED-DEBUG-LAB-8080' },
        { step: 2, finding_key: 'EVE-BFLA-ADMIN-EXPORT-LAB-8080' }
      ]
    }
  ]
  const causalCheck = validateCausalAttackPaths(fakeNonCausal, validKeySet)
  assert(causalCheck.supportedCausalPaths.length === 0 && causalCheck.nonCausalPaths.length === 1, 'TP227-A10: rejects unlinked multi-step path lacking verified preconditions')

  // 8. TP227-A08, A09, A13, A14, A15: Full PDF build + gate assertions
  const retests = [
    { retest_exec_key: 'RTEX-900135150-001', finding_key: 'NUCLEI-EXPOSED-ENV-LAB-8080', status: 'EXECUTED_REMEDIATION_VERIFIED', proof_state: 'REMEDIATION_VERIFIED', before_artifact_sha256: sha256('t0-env'), after_artifact_sha256: sha256('t1-env'), notes: '404 closed' },
    { retest_exec_key: 'RTEX-900135150-002', finding_key: 'EVE-BFLA-ADMIN-EXPORT-LAB-8080', status: 'EXECUTED_REMEDIATION_VERIFIED', proof_state: 'REMEDIATION_VERIFIED', before_artifact_sha256: sha256('t0-bfla'), after_artifact_sha256: sha256('t1-bfla'), notes: '403 denied' },
    { retest_exec_key: 'RTEX-900135150-003', finding_key: 'EVE-SQLI-CROSS-TENANT-LAB-8080', status: 'EXECUTED_REMEDIATION_VERIFIED', proof_state: 'REMEDIATION_VERIFIED', before_artifact_sha256: sha256('t0-sqli'), after_artifact_sha256: sha256('t1-sqli'), notes: '0 cross-tenant rows' }
  ]
  const dummyLedger = [
    { engine_id: 'ENG-HTTP-SEMANTIC', sensor_engine: 'TrePath Cloud Semantic HTTP', operational_status: 'EXECUTED', job_id: 'J-1', exit_status: '0', executed_scope: '127.0.0.1', targets_processed: 2, observations_recorded: 2, execution_state: 'COMPLETED_WITH_RESULTS', coverage_impact: 'ok' },
    { engine_id: 'ENG-TLS-DEEP', sensor_engine: 'TrePath Raw-Wire TLS', operational_status: 'EXECUTED', job_id: 'J-2', exit_status: '0', executed_scope: '127.0.0.1:8443', targets_processed: 1, observations_recorded: 1, execution_state: 'COMPLETED_NO_FINDINGS', coverage_impact: 'ok' },
    { engine_id: 'ENG-NMAP', sensor_engine: 'Nmap', operational_status: 'EXECUTED', job_id: 'J-3', exit_status: '0', executed_scope: '127.0.0.1', targets_processed: 1, observations_recorded: 3, execution_state: 'COMPLETED_WITH_RESULTS', coverage_impact: 'ok' },
    { engine_id: 'ENG-NUCLEI', sensor_engine: 'Nuclei', operational_status: 'EXECUTED', job_id: 'J-4', exit_status: '0', executed_scope: '127.0.0.1', targets_processed: 2, observations_recorded: 2, execution_state: 'COMPLETED_WITH_RESULTS', coverage_impact: 'ok' },
    { engine_id: 'ENG-ZAP', sensor_engine: 'OWASP ZAP', operational_status: 'EXECUTED', job_id: 'J-5', exit_status: '0', executed_scope: '127.0.0.1', targets_processed: 1, observations_recorded: 4, execution_state: 'COMPLETED_WITH_RESULTS', coverage_impact: 'ok' },
    { engine_id: 'ENG-EVE', sensor_engine: 'TrePath EVE', operational_status: 'EXECUTED', job_id: 'J-6', exit_status: '0', executed_scope: '127.0.0.1', targets_processed: 2, observations_recorded: 4, execution_state: 'COMPLETED_WITH_RESULTS', coverage_impact: 'ok' },
    { engine_id: 'ENG-OPENVAS', sensor_engine: 'OpenVAS', operational_status: 'EXECUTED', job_id: 'J-7', exit_status: '0', executed_scope: '127.0.0.1', targets_processed: 2, observations_recorded: 2, execution_state: 'COMPLETED_WITH_RESULTS', coverage_impact: 'ok' }
  ]
  const rawProcLogs = [
    ...dummyLedger.map((l, idx) => ({ engine: l.sensor_engine, command: 'run', exit_code: 0, started_at: '2026-12-03T00:00:00Z', completed_at: '2026-12-03T00:00:01Z', artifact_id: `ART-${idx}`, sha256: sha256(l.engine_id), stdout_excerpt: 'ok' })),
    { engine: 'XTRIKE SAST/SCA Production Analyzer', command: 'analyzeFileContent', exit_code: 0, started_at: '2026-12-03T00:00:00Z', completed_at: '2026-12-03T00:00:01Z', artifact_id: 'ART-8', sha256: sha256('xtrike'), stdout_excerpt: 'ok' }
  ]
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519')
  const manifest = JSON.stringify({ scan_id: 900135150 })
  const manifestSha = sha256(manifest)
  const sig = crypto.sign(null, Buffer.from(manifest, 'utf8'), privateKey).toString('base64')
  const pubPem = publicKey.export({ type: 'spki', format: 'pem' }).toString().trim()
  const pubDer = publicKey.export({ type: 'spki', format: 'der' })

  const benchAcc = {
    true_positives_detected: 7,
    false_positives: 0,
    true_negatives_verified: 6,
    false_negatives: 0,
    precision: 1,
    recall: 1,
    specificity: 1,
    f1_score: 1,
    per_scanner_accuracy: [
      { engine_id: 'ENG-NMAP', tp: 1, fp: 0, tn: 0, fn: 0, precision: 1, recall: 1, specificity: null },
      { engine_id: 'ENG-HTTP-SEMANTIC', tp: 0, fp: 0, tn: 1, fn: 0, precision: null, recall: null, specificity: 1 }
    ]
  }
  const colocated = [
    { finding_key: 'EVE-SQLI-CROSS-TENANT-LAB-8080', endpoint: 'http://127.0.0.1:8080/api/orders', artifact_id: 'ART-1-EVE', causal_chain_proven: false, note: 'Independent exposure' }
  ]

  const pdfOut = generateVerifiedClientPdfReport({
    scan: { id: 900135150, target_url: 'http://127.0.0.1:8080', profile: 'authorized_isolated_active_benchmark', started_at: '2026-12-03T00:00:00Z', completed_at: '2026-12-03T00:00:10Z' },
    asset: { id: 1, asset_key: 'ASSET-00001', hostname: '127.0.0.1', ip_address: '127.0.0.1', reachability_state: 'ORIGIN_REACHABLE', open_ports: [{ port: 8080, protocol: 'tcp', service: 'http', banner: 'Lab' }, { port: 8081, protocol: 'tcp', service: 'http', banner: 'Hardened' }, { port: 8443, protocol: 'tcp', service: 'https', banner: 'TLS' }] },
    assets: [{ id: 1, asset_key: 'ASSET-00001', hostname: '127.0.0.1', ip_address: '127.0.0.1', reachability_state: 'ORIGIN_REACHABLE', open_ports: [{ port: 8080, protocol: 'tcp', service: 'http', banner: 'Lab' }, { port: 8081, protocol: 'tcp', service: 'http', banner: 'Hardened' }, { port: 8443, protocol: 'tcp', service: 'https', banner: 'TLS' }] }],
    endpoints: [{ id: 1, asset_key: 'ASSET-00001', hostname: '127.0.0.1', url: 'http://127.0.0.1:8080/', status_code: 200 }],
    technologies: [],
    intelMatches: [],
    findings: dedup.deduplicatedFindings,
    attackPaths: [],
    independentColocatedExposures: colocated,
    remediations: [],
    retestExecutions: retests,
    riskProfile: {
      ...risk0,
      executive_counts: { submitted_targets_count: 3, unique_assets_count: 1, reachable_assets_count: 1, reachable_service_origins_count: 3, controls_verified_present: 1 }
    },
    sensorExecutionLedger: dummyLedger,
    rawScannerProcessLogs: rawProcLogs,
    benchmarkAccuracy: benchAcc,
    xtrikeWorkflowLifecycle: {
      source_target: '/vercel/sandbox/lab_app.py',
      production_engine_source_sha256: groundTruthResults.engine_source_sha256,
      stages: [{ stage: '2_SAST_SCA_EXECUTION', status: 'COMPLETED' }]
    },
    cryptographicEvidence: {
      bundle_filename: 'scan-900135150-evidence.bundle.json',
      canonical_manifest_sha256: manifestSha,
      manifest_byte_length: manifest.length,
      signature_self_verified: Boolean(sig),
      ed25519_public_key_spki_bytes: pubDer.length,
      ed25519_public_key_fingerprint_sha256: sha256(pubPem),
      ed25519_public_key_pem: pubPem,
      ed25519_signature_base64: sig,
      signing_key_id: TREPATH_BUILD_MANIFEST.trust_anchor_key_id,
      is_persistent_org_key: true,
      key_provenance: 'PERSISTENT_TEST_KEY',
      assurance_tier_1: 'PERSISTENT',
      assurance_tier_2: 'READY',
      assurance_tier_3: 'PENDING'
    },
    authorizationRecord: { document_ref: 'AUTH-TEST-01', signed_by: 'System Owner' }
  })

  const rawPdfText = Buffer.from(await pdfOut.blob.arrayBuffer()).toString('latin1')
  const pdfText = (rawPdfText.match(/\((?:\\.|[^\\)])*\)/g) || [])
    .map(s => s.slice(1, -1).replace(/\\([()\\])/g, '$1'))
    .join(' ')
    .replace(/\s+/g, ' ')
  assert(pdfOut.gateReport.total_gates === 40 && pdfOut.gateReport.failed === 0, `PDF 40 gates pass with 0 failures (failed=${pdfOut.gateReport.failed})`)
  assert(pdfText.includes('REMEDIATION_VERIFIED (RTEX-900135150-001)'), 'TP227-A08: Section 8 shows REMEDIATION_VERIFIED instead of hardcoded OPEN (0 Retests)')
  assert(pdfText.includes('1.3B Reproducible T0 -> T1 Post-Retest Residual Risk Decomposition'), 'TP227-A09: Section 1.3B T0 -> T1 decomposition rendered')
  assert(pdfText.includes('N/A (0 denom)'), 'TP227-A07: zero-denominator benchmark cells rendered as N/A (0 denom)')
  assert(pdfText.includes('0 validated multi-hop causal attack paths'), 'TP227-A10: Section 4 explicitly reports 0 causal attack paths')
  assert(pdfText.includes('Unified Executed Engines including XTRIKE SAST/SCA = 8/8'), 'TP227-A15: Section 2.3 reconciles to 8/8 unified engines')

  // Negative gate enforcement: missing description & duplicate SQLi MUST FAIL SCHEMA-019 and XTRIKE-036!
  const poisonedFindings = [
    ...dedup.deduplicatedFindings.map((f, i) => (i === 0 ? { ...f, description: '', remediation: '' } : f)),
    {
      finding_key: 'XTRIKE-SAST-SQLI-LAB-APP-PY',
      title: 'Duplicate SAST SQLi',
      cwe_id: 'CWE-89',
      cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
      cvss_score: 7.5,
      severity: 'high',
      priority: 'P1-HIGH',
      proof_state: 'RUNTIME_REPRODUCED',
      hostname: '127.0.0.1',
      effective_origin: 'http://127.0.0.1:8080',
      description: 'Valid description for duplicate check.',
      remediation: 'Valid remediation for duplicate check.',
      evidence_artifact_id: 'ART-X',
      evidence_sha256: sha256('dup'),
      captured_evidence_transcript: 'dup'
    }
  ]
  const negPdf = generateVerifiedClientPdfReport({
    scan: { id: 900135159, target_url: 'http://127.0.0.1:8080', profile: 'authorized_isolated_active_benchmark' },
    asset: { id: 1, asset_key: 'ASSET-00001', hostname: '127.0.0.1', open_ports: [{ port: 8080, protocol: 'tcp', service: 'http', banner: 'Lab' }] },
    assets: [{ id: 1, asset_key: 'ASSET-00001', hostname: '127.0.0.1', open_ports: [{ port: 8080, protocol: 'tcp', service: 'http', banner: 'Lab' }] }],
    endpoints: [{ id: 1, asset_key: 'ASSET-00001', hostname: '127.0.0.1', url: 'http://127.0.0.1:8080/', status_code: 200 }],
    technologies: [],
    intelMatches: [],
    findings: poisonedFindings,
    attackPaths: fakeNonCausal,
    remediations: [],
    riskProfile: risk0,
    sensorExecutionLedger: dummyLedger
  })
  const negMap = new Map(negPdf.gateReport.gates.map(g => [g.gate_id, g]))
  assert(negMap.get('SCHEMA-019')?.status === 'FAIL', 'TP227-A13/A14 negative: SCHEMA-019 fails on empty description/remediation')
  assert(negMap.get('XTRIKE-036')?.status === 'FAIL', 'TP227-A01 negative: XTRIKE-036 fails on duplicate/misclassified SAST SQLi')
  assert(negMap.get('GRAPH-016')?.status === 'LIMITED_PASS', 'TP227-A10 negative: non-causal fake AttackGraph path rejected by GRAPH-016')

  console.log(`\n=== ACTIVE ASSURANCE TESTS: ${passed} PASSED, ${failed} FAILED ===`)
  if (failed > 0) process.exit(1)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
