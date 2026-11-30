import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'
import { classifyEvidenceScoringTier } from './riskEngine222.js'

function csvEscape(val: unknown): string {
  const s = String(val ?? '').replace(/\r?\n/g, ' ')
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

/**
 * Generates an OASIS SARIF v2.1.0 machine-readable report from a completed TrePath assessment.
 */
export function buildSarif210Report(record: any): Record<string, unknown> {
  const assessment = record?.assessment || record || {}
  const scanId = assessment?.scan?.id ?? assessment?.scan_id ?? 0
  const findings: any[] = Array.isArray(assessment?.security_findings)
    ? assessment.security_findings
    : Array.isArray(assessment?.findings)
    ? assessment.findings.filter((f: any) => String(f?.finding_key || '').indexOf('RECON-') !== 0)
    : []

  const rulesMap = new Map<string, any>()
  const results = findings.map((f: any) => {
    const key = String(f.finding_key || `TP-RULE-${f.id || '0'}`)
    const tier = classifyEvidenceScoringTier(f)
    const sev = String(f.severity || 'low').toLowerCase()
    const sarifLevel = sev === 'critical' || sev === 'high' ? 'error' : sev === 'medium' ? 'warning' : 'note'

    if (!rulesMap.has(key)) {
      rulesMap.set(key, {
        id: key,
        name: String(f.title || key),
        shortDescription: { text: String(f.title || key) },
        fullDescription: { text: String(f.description || f.title || '') },
        help: { text: String(f.remediation || 'Review security configuration.') },
        properties: {
          tags: [f.cwe_id || 'CWE-16', tier.evidence_tier],
          scoring_approach: tier.scoring_approach,
          cvss_applicability: tier.cvss_applicability,
          'security-severity': String(f.cvss_score ?? 3.1)
        }
      })
    }

    return {
      ruleId: key,
      level: sarifLevel,
      message: {
        text: `${f.title || key} — ${f.description || ''}`
      },
      locations: [
        {
          physicalLocation: {
            artifactLocation: {
              uri: String(f.target_url || f.effective_origin || f.endpoint || f.hostname || `scan-${scanId}`)
            }
          }
        }
      ],
      properties: {
        scan_id: scanId,
        asset_id: f.asset_id || 'ASSET-00001',
        cwe_id: f.cwe_id || null,
        cvss_score: f.cvss_score ?? null,
        cvss_vector: f.cvss_vector || null,
        scoring_approach: f.scoring_approach || tier.scoring_approach,
        cvss_applicability: f.cvss_applicability || tier.cvss_applicability,
        proof_state: f.proof_state || 'CONTROL_GAP_CONFIRMED',
        evidence_artifact_id: f.evidence_artifact_id || null,
        evidence_sha256: f.evidence_sha256 || null,
        rtex_status: Array.isArray(assessment?.retest_executions) && assessment.retest_executions.some((r: any) => r.finding_key === key && r.proof_state === 'REMEDIATION_VERIFIED')
          ? 'REMEDIATION_VERIFIED'
          : 'OPEN'
      }
    }
  })

  return {
    $schema: 'https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: TREPATH_BUILD_MANIFEST.platform_name,
            semanticVersion: TREPATH_BUILD_MANIFEST.platform_version,
            fullName: TREPATH_BUILD_MANIFEST.release_title,
            informationUri: 'https://trepath-2-0.vercel.app/',
            organization: TREPATH_BUILD_MANIFEST.organization,
            rules: Array.from(rulesMap.values())
          }
        },
        invocations: [
          {
            executionSuccessful: true,
            properties: {
              scan_id: scanId,
              release_id: TREPATH_BUILD_MANIFEST.release_id,
              build_identifier: TREPATH_BUILD_MANIFEST.build_identifier,
              assessment_mode: assessment?.assessment_mode || assessment?.scan?.profile || 'unknown',
              overall_risk_index_100: assessment?.risk_profile?.overall_risk_index_100 ?? null
            }
          }
        ],
        results
      }
    ]
  }
}

/**
 * Generates an RFC 4180 CSV export of all verified findings with scoring approach and evidence SHA-256.
 */
export function buildCsvFindingsReport(record: any): string {
  const assessment = record?.assessment || record || {}
  const scanId = assessment?.scan?.id ?? assessment?.scan_id ?? 0
  const findings: any[] = Array.isArray(assessment?.security_findings)
    ? assessment.security_findings
    : Array.isArray(assessment?.findings)
    ? assessment.findings.filter((f: any) => String(f?.finding_key || '').indexOf('RECON-') !== 0)
    : []
  const retests: any[] = Array.isArray(assessment?.retest_executions) ? assessment.retest_executions : []

  const header = [
    'scan_id',
    'finding_key',
    'asset_id',
    'origin',
    'endpoint',
    'title',
    'scoring_approach',
    'severity',
    'cvss_score',
    'cvss_applicability',
    'cwe_id',
    'proof_state',
    'rtex_status',
    'evidence_artifact_id',
    'evidence_sha256'
  ]

  const rows = findings.map((f: any) => {
    const key = String(f.finding_key || '')
    const tier = classifyEvidenceScoringTier(f)
    const closed = retests.some((r: any) => r.finding_key === key && r.proof_state === 'REMEDIATION_VERIFIED')
    return [
      scanId,
      key,
      f.asset_id || '',
      f.effective_origin || f.hostname || '',
      f.target_url || f.endpoint || '',
      f.title || '',
      f.scoring_approach || tier.scoring_approach,
      f.severity || '',
      f.cvss_score ?? '',
      f.cvss_applicability || tier.cvss_applicability,
      f.cwe_id || '',
      f.proof_state || '',
      closed ? 'REMEDIATION_VERIFIED' : 'OPEN',
      f.evidence_artifact_id || '',
      f.evidence_sha256 || ''
    ]
      .map(csvEscape)
      .join(',')
  })

  return [header.join(','), ...rows].join('\r\n') + '\r\n'
}
