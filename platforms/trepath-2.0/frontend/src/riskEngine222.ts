import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'

/**
 * TrePath 2.24.0 — Transparent, Deterministic RiskEngine 2.24.0
 * (P1-02 Multi-Level Normalized Risk + P1-04 / TP-04 5-Tier Evidence Scoring + T0->T1 RTEX Residual Risk).
 *
 * Every risk point is deterministically reproducible from a single versioned,
 * SHA-256-hashed 7-dimension (115-point ceiling) policy definition.
 * Size-monotonicity invariant: Adding secure/hardened assets NEVER increases normalized risk.
 * Invalid assessments (scan_id <= 0) or empty observation sets (0 verified observations)
 * ALWAYS return null risk scores (never 0/100 or ZERO_RISK_OBSERVED).
 */

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
])

export function sha256HexSync(input: string): string {
  const bytes = new TextEncoder().encode(input)
  const bitLen = bytes.length * 8
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64
  const padded = new Uint8Array(paddedLen)
  padded.set(bytes)
  padded[bytes.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false)
  view.setUint32(paddedLen - 4, bitLen >>> 0, false)

  let h0 = 0x6a09e667
  let h1 = 0xbb67ae85
  let h2 = 0x3c6ef372
  let h3 = 0xa54ff53a
  let h4 = 0x510e527f
  let h5 = 0x9b05688c
  let h6 = 0x1f83d9ab
  let h7 = 0x5be0cd19

  const w = new Uint32Array(64)
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false)
    }
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3)
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }

    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) >>> 0

      h = g
      g = f
      f = e
      e = (d + temp1) >>> 0
      d = c
      c = b
      b = a
      a = (temp1 + temp2) >>> 0
    }

    h0 = (h0 + a) >>> 0
    h1 = (h1 + b) >>> 0
    h2 = (h2 + c) >>> 0
    h3 = (h3 + d) >>> 0
    h4 = (h4 + e) >>> 0
    h5 = (h5 + f) >>> 0
    h6 = (h6 + g) >>> 0
    h7 = (h7 + h) >>> 0
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map(n => n.toString(16).padStart(8, '0'))
    .join('')
}

export const PER_ASSET_HARDENING_BASELINE = 2.6

export function round1(n: number): number {
  return Number(n.toFixed(1))
}

export function round2(n: number): number {
  return Number(n.toFixed(2))
}

export const RISK_POLICY_222 = {
  policy_version: TREPATH_BUILD_MANIFEST.risk_policy_version,
  total_dimension_max: 115.0,
  dimensions: [
    { id: 'CONFIRMED_EXPLOITABILITY', name: 'Confirmed Exploitability', max_score: 25.0 },
    { id: 'VERIFIED_TECHNICAL_IMPACT', name: 'Verified Technical Impact', max_score: 20.0 },
    { id: 'OBSERVED_HARDENING_POSTURE', name: 'Observed Hardening & Transport Posture', max_score: 20.0 },
    { id: 'OBSERVED_SURFACE_EXPOSURE', name: 'Observed Web/TLS Surface Exposure', max_score: 15.0 },
    { id: 'APPLICABLE_THREAT_INTEL', name: 'Applicable Threat Intelligence (CVEs/KEVs)', max_score: 15.0 },
    { id: 'EVIDENCE_BACKED_ATTACK_PATHS', name: 'Evidence-Backed Attack Paths', max_score: 10.0 },
    { id: 'ASSET_BUSINESS_CRITICALITY', name: 'Asset Business Criticality (Context)', max_score: 10.0 }
  ],
  hardening_dimension_max: 20.0,
  exposure_dimension_max: 15.0,
  exploitability_dimension_max: 25.0,
  impact_dimension_max: 20.0,
  threat_intel_dimension_max: 15.0,
  attack_paths_dimension_max: 10.0,
  business_criticality_dimension_max: 10.0,
  per_asset_hardening_baseline: PER_ASSET_HARDENING_BASELINE,
  per_finding_weights: {
    HTTP_CSP_MISSING: 0.6,
    HTTP_CSP_WEAK: 0.5,
    HTTP_HSTS_MISSING: 0.5,
    HTTP_HSTS_DUPLICATE: 0.25,
    HTTP_CLICKJACK_MISSING: 0.45,
    HTTP_XFO_DUPLICATE: 0.2,
    HTTP_NOSNIFF_MISSING: 0.35,
    TLS_PROTOCOL_WEAK: 2.0,
    TLS_CERT_DEFECT: 1.5,
    ACTIVE_EXPLOIT_CRITICAL: 4.0,
    ACTIVE_EXPLOIT_HIGH: 3.0,
    ACTIVE_DAST_MEDIUM: 1.8,
    SCORED_IN_EXPLOIT_IMPACT_EXCLUDED_FROM_HARDENING: 0,
    DEFAULT_HARDENING_LOW: 0.4,
    DEFAULT_HARDENING_MEDIUM: 1.8
  },
  hardening_formula: 'min(20.0, round2((sum(per_finding_weight[rule_id]) / max(1, reachable_origins * 2.60)) * 20.0))',
  exposure_formula: 'min(15.0, round2((weighted_risky_origins / max(1, reachable_origins)) * 15.0)) [weights: 1.0 crit/high/exploit, 0.65 medium, 0.35 low-only]',
  normalization_formula: 'observed_scope_risk_100 = round1((executed_dimension_sum / executed_dimension_max) * 100); observed_scope_risk_10 = Math.round(observed_scope_risk_100) / 10'
} as const

export const RISK_POLICY_223 = RISK_POLICY_222
export const RISK_POLICY_224 = RISK_POLICY_222
export const RISK_POLICY_225 = RISK_POLICY_222
export const CANONICAL_RISK_POLICY = RISK_POLICY_222
export const RISK_POLICY_SHA256 = sha256HexSync(JSON.stringify(RISK_POLICY_222))

export type EvidenceTier =
  | 'HARDENING_OBSERVATION'
  | 'CONFIGURATION_WEAKNESS'
  | 'SUSPECTED_VULNERABILITY'
  | 'VALIDATED_VULNERABILITY'
  | 'DEMONSTRATED_EXPLOITATION'

export interface EvidenceScoringClassification {
  evidence_tier: EvidenceTier
  scoring_approach: string
  display_severity_label: string
  cvss_applicability: string
}

/**
 * 5-Tier Evidence-to-Scoring Taxonomy (TP-04 / P1-04 / TP224-AT-009):
 * Separates hypothetical hardening/config observations from validated vulnerabilities
 * and demonstrated exploitation impact.
 */
export function classifyEvidenceScoringTier(finding: {
  finding_key?: string
  finding_category?: string
  proof_state?: string
  proof_substate?: string
  severity?: string
}): EvidenceScoringClassification {
  const proof = String(finding.proof_state || '').toUpperCase()
  const sub = String(finding.proof_substate || '').toUpperCase()
  const key = String(finding.finding_key || '').toUpperCase()
  const cat = String(finding.finding_category || '').toUpperCase()
  const sev = String(finding.severity || 'low').toUpperCase()

  if (proof === 'IMPACT_VERIFIED' || proof === 'CONFIRMED_ADMIN_AUTH') {
    return {
      evidence_tier: 'DEMONSTRATED_EXPLOITATION',
      scoring_approach: 'Verified Impact & Exploitability CVSS v3.1',
      display_severity_label: `VERIFIED IMPACT (${sev})`,
      cvss_applicability: 'VERIFIED_IMPACT_EXPLOITATION_CVSS'
    }
  }
  if (proof === 'RUNTIME_REPRODUCED') {
    return {
      evidence_tier: 'VALIDATED_VULNERABILITY',
      scoring_approach: 'Evidence-Supported CVSS v3.1',
      display_severity_label: `VALIDATED VULN (${sev})`,
      cvss_applicability: 'EVIDENCE_SUPPORTED_VULNERABILITY_CVSS'
    }
  }
  if (proof === 'SUSPECTED_VULNERABILITY' || cat.includes('SUSPECTED')) {
    return {
      evidence_tier: 'SUSPECTED_VULNERABILITY',
      scoring_approach: 'Provisional Vulnerability Severity',
      display_severity_label: `PROVISIONAL (${sev})`,
      cvss_applicability: 'PROVISIONAL_CVSS_PENDING_VERIFICATION'
    }
  }
  if (
    sub.includes('WEAK') ||
    sub.includes('DUPLICATE') ||
    cat.includes('MISCONFIGURATION') ||
    cat.includes('WEAK') ||
    key.includes('-WEAK-') ||
    key.includes('-DUPLICATE-')
  ) {
    return {
      evidence_tier: 'CONFIGURATION_WEAKNESS',
      scoring_approach: 'Configuration Risk',
      display_severity_label: `CONFIG RISK (${sev})`,
      cvss_applicability: 'HYPOTHETICAL_CONFIGURATION_ESTIMATE'
    }
  }
  return {
    evidence_tier: 'HARDENING_OBSERVATION',
    scoring_approach: 'Hardening Severity',
    display_severity_label: `HARDENING (${sev})`,
    cvss_applicability: 'HYPOTHETICAL_HARDENING_ESTIMATE_NOT_VULNERABILITY_CVSS'
  }
}

export interface PerFindingRiskContribution {
  finding_key: string
  rule_id: keyof typeof RISK_POLICY_222.per_finding_weights
  cvss_classification: 'HYPOTHETICAL_HARDENING_ESTIMATE' | 'CONFIRMED_VULNERABILITY_CVSS'
  scoring_approach: string
  weight_points: number
  hostname: string
}

export interface BusinessCriticalityProfile {
  tier: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  data_classification?: 'RESTRICTED_PII_PCI' | 'CONFIDENTIAL' | 'INTERNAL' | 'PUBLIC'
  internet_facing?: boolean
  owner?: string
  justification?: string
}

export function computeBusinessCriticalityScore(profile?: BusinessCriticalityProfile | null): number | null {
  if (!profile || !profile.tier) return null
  const tier = String(profile.tier).toUpperCase()
  if (tier === 'CRITICAL') return 10.0
  if (tier === 'HIGH') return 7.5
  if (tier === 'MEDIUM') return 5.0
  if (tier === 'LOW') return 2.5
  return null
}

export interface CanonicalRiskDimension {
  dimension: string
  state: string
  score: number | null
  max_score: number
  rationale: string
}

export interface MultiLevelRiskMetrics {
  individual_asset_risk: Array<{
    hostname: string
    findings_count: number
    hardening_points: number
    normalized_risk_100: number
    risk_band: 'NONE_OBSERVED' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  }>
  application_risk: {
    evaluated_applications: number
    risky_applications: number
    max_application_risk_100: number
  }
  enterprise_portfolio_risk: {
    risk_scope_label: string
    portfolio_risk_100: number | null
    max_asset_risk_100: number
    zero_observed_gap_assets_pct: number
    hardened_assets_pct: number
    assets_verified_hardened_pct: number | null
    zero_gap_classification_note: string
    size_monotonicity_invariant: 'ADDING_SECURE_ASSETS_NEVER_INCREASES_RISK'
  }
  exposure_inventory: {
    observed_hosts?: number
    reachable_origins: number
    retrieved_2xx_urls: number
    risky_origins: number
    inventory_excluded_from_risk_inflation: true
  }
  assessment_coverage: {
    assessment_mode: string
    executed_dimensions_count: number
    untested_dimensions_count: number
  }
  business_adjusted_risk: {
    status: 'NOT_ASSESSED'
    score: null
    note: string
  }
}

export interface PostRetestT1Breakdown {
  closed_finding_keys: string[]
  remaining_finding_keys: string[]
  raw_sum: number
  max_sum: number
  risk_100: number
  risk_10: number
  risk_reduction_pct: number
  dimensions: CanonicalRiskDimension[]
}

export interface CanonicalRiskEvaluationResult {
  status: 'INVALID_ASSESSMENT' | 'INSUFFICIENT_EVIDENCE' | 'EVALUATED_LIMITED_SCOPE' | 'EVALUATED_ACTIVE_SCOPED'
  risk_policy_version: string
  risk_policy_sha256: string
  total_dimension_max: number
  overall_risk_index_100: number | null
  overall_risk_index_10: number | null
  observed_scope_risk_raw_sum: number | null
  observed_scope_risk_max_sum: number | null
  untested_dimensions_count: number
  overall_security_posture: string
  post_retest_t1_state: 'NOT_RETESTED' | 'RETEST_VERIFIED'
  verified_t1_risk_index_10: number | null
  verified_t1_risk_index_100: number | null
  post_retest_t1_breakdown?: PostRetestT1Breakdown | null
  deterministic_formula_disclosure: {
    hardening: string
    exposure: string
    normalization: string
  } | null
  multi_level_risk_metrics: MultiLevelRiskMetrics | null
  rule_aggregation_summary: Array<{ rule_id: string; count: number; unit_weight: number; subtotal_points: number }>
  per_finding_contributions: PerFindingRiskContribution[]
  risk_dimensions_breakdown: CanonicalRiskDimension[]
}

export type RiskFindingInput = {
  finding_key?: string
  finding_category?: string
  severity?: string
  proof_state?: string
  proof_substate?: string
  hostname?: string
  effective_origin?: string
  asset_id?: string
  is_hardening_control?: boolean
  correlated_sast_findings?: Array<{ finding_key?: string; rule_id?: string }>
}

export function isHardeningOrControlFinding(finding: RiskFindingInput): boolean {
  if (finding.is_hardening_control === true) return true
  const key = String(finding.finding_key || '').toUpperCase()
  const proof = String(finding.proof_state || '').toUpperCase()
  const sub = String(finding.proof_substate || '').toUpperCase()
  return (
    key.startsWith('HTTP-') ||
    key.startsWith('TLS-') ||
    proof === 'CONTROL_GAP_CONFIRMED' ||
    proof === 'CONTROL_WEAK_CONFIRMED' ||
    proof === 'CONTROL_MISCONFIGURED' ||
    sub.includes('HEADER_GAP') ||
    sub.includes('WEAK_TLS') ||
    sub.includes('CONFIG_GAP')
  )
}

export function isActiveAssessmentMode(assessmentMode?: string, activeEnginesExecutedCount?: number): boolean {
  if (typeof activeEnginesExecutedCount === 'number' && activeEnginesExecutedCount > 0) return true
  const mode = String(assessmentMode || '').trim().toLowerCase()
  return (
    mode === 'authorized_isolated_active_benchmark' ||
    mode === 'active_authorized_pentest' ||
    mode === 'authorized_active_lab' ||
    mode === 'authorized_isolated_active_sandbox' ||
    mode === 'mode_3_deep_assurance'
  )
}

export function classifyFindingRiskWeight(finding: RiskFindingInput, isActiveMode = true): PerFindingRiskContribution {
  const key = String(finding.finding_key || '').toUpperCase()
  const sev = String(finding.severity || 'low').toLowerCase()
  const proof = String(finding.proof_state || '').toUpperCase()
  const isConfirmedExploit =
    proof === 'CONFIRMED_ADMIN_AUTH' || proof === 'IMPACT_VERIFIED' || proof === 'RUNTIME_REPRODUCED'
  const isHardening = isHardeningOrControlFinding(finding)
  const tierInfo = classifyEvidenceScoringTier(finding)

  let ruleId: keyof typeof RISK_POLICY_222.per_finding_weights = 'DEFAULT_HARDENING_LOW'
  if (key.includes('HTTP-CSP-MISSING')) ruleId = 'HTTP_CSP_MISSING'
  else if (key.includes('HTTP-CSP-WEAK')) ruleId = 'HTTP_CSP_WEAK'
  else if (key.includes('HTTP-HSTS-MISSING')) ruleId = 'HTTP_HSTS_MISSING'
  else if (key.includes('HTTP-HSTS-DUPLICATE')) ruleId = 'HTTP_HSTS_DUPLICATE'
  else if (key.includes('HTTP-CLICKJACK-MISSING')) ruleId = 'HTTP_CLICKJACK_MISSING'
  else if (key.includes('HTTP-XFO-DUPLICATE')) ruleId = 'HTTP_XFO_DUPLICATE'
  else if (key.includes('HTTP-NOSNIFF-MISSING')) ruleId = 'HTTP_NOSNIFF_MISSING'
  else if (key.includes('TLS-PROTO') || key.includes('TLS-DOWNGRADE')) ruleId = 'TLS_PROTOCOL_WEAK'
  else if (key.includes('TLS-CERT') || key.includes('TLS-CHAIN')) ruleId = 'TLS_CERT_DEFECT'
  else if (isConfirmedExploit && !isHardening) {
    if (isActiveMode) {
      // Active vulnerabilities score exclusively under Confirmed Exploitability & Verified Technical Impact
      // so they are NEVER double-counted inside Observed Hardening & Transport Posture (TP227-A04).
      ruleId = 'SCORED_IN_EXPLOIT_IMPACT_EXCLUDED_FROM_HARDENING'
    } else {
      // Guardrail: when active dimensions are not active, never exclude confirmed exploits from every dimension.
      ruleId = sev === 'critical' ? 'ACTIVE_EXPLOIT_CRITICAL' : sev === 'high' ? 'ACTIVE_EXPLOIT_HIGH' : 'ACTIVE_DAST_MEDIUM'
    }
  } else if (sev === 'medium') ruleId = 'DEFAULT_HARDENING_MEDIUM'

  return {
    finding_key: String(finding.finding_key || 'UNKNOWN'),
    rule_id: ruleId,
    cvss_classification: isConfirmedExploit && !isHardening ? 'CONFIRMED_VULNERABILITY_CVSS' : 'HYPOTHETICAL_HARDENING_ESTIMATE',
    scoring_approach: tierInfo.scoring_approach,
    weight_points: RISK_POLICY_222.per_finding_weights[ruleId],
    hostname: String(finding.hostname || finding.effective_origin || '')
  }
}

function resolveOriginKey(f: RiskFindingInput, knownHostSet?: Set<string>): string {
  const eff = String(f.effective_origin || '').trim()
  const host = String(f.hostname || '').trim()
  const asset = String(f.asset_id || '').trim()
  if (knownHostSet && knownHostSet.size > 0) {
    if (eff && knownHostSet.has(eff)) return eff
    if (host && knownHostSet.has(host)) return host
  }
  return eff || host || asset || 'risky_origin_0'
}

function computeSeverityWeightedExposure(
  findingsList: RiskFindingInput[],
  origins: number,
  exposureMax: number,
  knownHostSet?: Set<string>
): { riskyOriginsCount: number; weightedRiskyOrigins: number; exposureScore: number } {
  const hostTierWeight = new Map<string, number>()
  findingsList.forEach(f => {
    const h = resolveOriginKey(f, knownHostSet)
    const sev = String(f.severity || 'low').toLowerCase()
    const proof = String(f.proof_state || '').toUpperCase()
    const isSevere =
      sev === 'critical' ||
      sev === 'high' ||
      proof === 'CONFIRMED_ADMIN_AUTH' ||
      proof === 'IMPACT_VERIFIED' ||
      proof === 'RUNTIME_REPRODUCED'
    const tierW = isSevere ? 1.0 : sev === 'medium' ? 0.65 : 0.35
    hostTierWeight.set(h, Math.max(hostTierWeight.get(h) || 0, tierW))
  })
  const rawRiskyCount = findingsList.length === 0 ? 0 : Math.max(1, hostTierWeight.size)
  const riskyOriginsCount = origins > 0 ? Math.min(origins, rawRiskyCount) : 0
  const rawWeightedSum = round2(Array.from(hostTierWeight.values()).reduce((a, b) => a + b, 0))
  const weightedRiskyOrigins = origins > 0 ? Math.min(origins, rawWeightedSum) : 0
  const exposureScore =
    origins > 0 ? round2(Math.min(exposureMax, (weightedRiskyOrigins / origins) * exposureMax)) : 0
  return { riskyOriginsCount, weightedRiskyOrigins, exposureScore }
}

function evaluateTechnicalDimensionsForFindingSet(params: {
  findings: RiskFindingInput[]
  origins: number
  isActiveMode: boolean
  validatedAttackPathsCount: number
  confirmedCveCount: number
  confirmedKevCount: number
  cveIntelEvaluated: boolean
  knownHostSet?: Set<string>
  businessCriticalityScore?: number | null
}) {
  const contributions = params.findings.map(f => classifyFindingRiskWeight(f, params.isActiveMode))
  const rawHardeningSum = Number(contributions.reduce((acc, c) => acc + c.weight_points, 0).toFixed(2))
  const hardeningScore =
    params.origins > 0
      ? round2(
          Math.min(
            RISK_POLICY_222.hardening_dimension_max,
            (rawHardeningSum / (params.origins * PER_ASSET_HARDENING_BASELINE)) * RISK_POLICY_222.hardening_dimension_max
          )
        )
      : 0

  const { riskyOriginsCount, weightedRiskyOrigins, exposureScore } = computeSeverityWeightedExposure(
    params.findings,
    params.origins,
    RISK_POLICY_222.exposure_dimension_max,
    params.knownHostSet
  )

  let exploitabilityScore: number | null = null
  let impactScore: number | null = null
  let threatIntelScore: number | null = null
  let attackPathsScore: number | null = null

  let executedSum = round2(hardeningScore + exposureScore)
  let executedMax = RISK_POLICY_222.hardening_dimension_max + RISK_POLICY_222.exposure_dimension_max // 35.0

  if (params.isActiveMode) {
    const activeNonHardening = params.findings.filter(f => !isHardeningOrControlFinding(f))
    const reproCount = activeNonHardening.filter(f => String(f.proof_state || '').toUpperCase() === 'RUNTIME_REPRODUCED').length
    const impactCount = activeNonHardening.filter(f => {
      const p = String(f.proof_state || '').toUpperCase()
      return p === 'IMPACT_VERIFIED' || p === 'CONFIRMED_ADMIN_AUTH'
    }).length
    const pathsCount = Math.max(0, Number(params.validatedAttackPathsCount) || 0)

    exploitabilityScore = round2(Math.min(25.0, reproCount * 4.0 + impactCount * 7.5))
    impactScore = round2(Math.min(20.0, impactCount * 8.5))
    if (params.confirmedCveCount > 0 || params.confirmedKevCount > 0) {
      threatIntelScore = round2(Math.min(15.0, params.confirmedCveCount * 3.0 + params.confirmedKevCount * 5.0))
    } else if (params.cveIntelEvaluated) {
      threatIntelScore = 0
    } else {
      threatIntelScore = null
    }
    attackPathsScore = round2(Math.min(10.0, pathsCount * 5.0))

    executedSum = round2(
      hardeningScore +
        exposureScore +
        exploitabilityScore +
        impactScore +
        (threatIntelScore ?? 0) +
        attackPathsScore
    )
    executedMax =
      RISK_POLICY_222.hardening_dimension_max +
      RISK_POLICY_222.exposure_dimension_max +
      RISK_POLICY_222.exploitability_dimension_max +
      RISK_POLICY_222.impact_dimension_max +
      (threatIntelScore !== null ? RISK_POLICY_222.threat_intel_dimension_max : 0) +
      RISK_POLICY_222.attack_paths_dimension_max
  }

  const bcScore = typeof params.businessCriticalityScore === 'number' && Number.isFinite(params.businessCriticalityScore)
    ? params.businessCriticalityScore
    : null
  if (bcScore !== null) {
    executedSum = round2(executedSum + bcScore)
    executedMax = round2(executedMax + RISK_POLICY_222.business_criticality_dimension_max)
  }

  const risk100 = executedMax > 0 ? round1((executedSum / executedMax) * 100) : 0
  const risk10 = Math.round(risk100) / 10

  return {
    contributions,
    rawHardeningSum,
    hardeningScore,
    riskyOriginsCount,
    weightedRiskyOrigins,
    exposureScore,
    exploitabilityScore,
    impactScore,
    threatIntelScore,
    attackPathsScore,
    businessCriticalityScore: bcScore,
    executedSum,
    executedMax,
    risk100,
    risk10
  }
}

export function computeDeterministicObservedRisk(params: {
  findings: RiskFindingInput[]
  reachableOriginsCount: number
  retrieved2xxUrlsCount: number
  executedRetestsCount: number
  assessmentMode?: string
  activeEnginesExecutedCount?: number
  observedHostsCount?: number
  validatedAttackPathsCount?: number
  remediatedFindingKeys?: string[]
  assetHostnames?: string[]
  confirmedCveCount?: number
  confirmedKevCount?: number
  cveIntelEvaluated?: boolean
  businessCriticalityProfile?: BusinessCriticalityProfile | null
}) {
  const origins = Math.max(0, Number(params.reachableOriginsCount) || 0)
  const isActiveMode = isActiveAssessmentMode(params.assessmentMode, params.activeEnginesExecutedCount)
  const confirmedCveCount = Math.max(0, Number(params.confirmedCveCount) || 0)
  const confirmedKevCount = Math.max(0, Number(params.confirmedKevCount) || 0)
  const cveIntelEvaluated = Boolean(params.cveIntelEvaluated)
  const bcScore = computeBusinessCriticalityScore(params.businessCriticalityProfile)
  const knownHostSet = new Set((params.assetHostnames || []).map(h => String(h || '').trim()).filter(Boolean))

  const t0 = evaluateTechnicalDimensionsForFindingSet({
    findings: params.findings,
    origins,
    isActiveMode,
    validatedAttackPathsCount: Math.max(0, Number(params.validatedAttackPathsCount) || 0),
    confirmedCveCount,
    confirmedKevCount,
    cveIntelEvaluated,
    knownHostSet,
    businessCriticalityScore: bcScore
  })

  const {
    contributions,
    rawHardeningSum,
    hardeningScore,
    riskyOriginsCount,
    weightedRiskyOrigins,
    exposureScore,
    exploitabilityScore,
    impactScore,
    threatIntelScore,
    attackPathsScore,
    businessCriticalityScore,
    executedSum,
    executedMax,
    risk100,
    risk10
  } = t0

  // Compute deterministic Post-Retest T1 residual risk & full breakdown when RTEX retests actually ran (TP227-A09)
  let t1Risk100: number | null = null
  let t1Risk10: number | null = null
  let t1Breakdown: PostRetestT1Breakdown | null = null
  if (params.executedRetestsCount > 0) {
    const remSet = new Set((params.remediatedFindingKeys || []).map(k => k.toUpperCase()))
    const isClosedByRtex = (f: RiskFindingInput) => {
      const k = String(f.finding_key || '').toUpperCase()
      if (remSet.has(k)) return true
      return Array.isArray(f.correlated_sast_findings) && f.correlated_sast_findings.some(cs => remSet.has(String(cs.finding_key || '').toUpperCase()))
    }
    const remainingFindings = remSet.size > 0 ? params.findings.filter(f => !isClosedByRtex(f)) : [...params.findings]
    const closedKeys = params.findings.filter(isClosedByRtex).map(f => String(f.finding_key || ''))
    const remainingKeys = remainingFindings.map(f => String(f.finding_key || ''))

    // Zero validated causal attack paths remain when causal chain preconditions or validatedAttackPathsCount is 0
    const t1ActivePaths =
      (params.validatedAttackPathsCount || 0) > 0 &&
      remainingFindings.some(f => {
        const p = String(f.proof_state || '').toUpperCase()
        return p === 'IMPACT_VERIFIED' || p === 'RUNTIME_REPRODUCED'
      })
        ? Math.max(0, (params.validatedAttackPathsCount || 1) - 1)
        : 0

    const t1Eval = evaluateTechnicalDimensionsForFindingSet({
      findings: remainingFindings,
      origins,
      isActiveMode,
      validatedAttackPathsCount: t1ActivePaths,
      confirmedCveCount,
      confirmedKevCount,
      cveIntelEvaluated,
      knownHostSet,
      businessCriticalityScore: bcScore
    })
    t1Risk100 = t1Eval.risk100
    t1Risk10 = t1Eval.risk10
    const reductionPct = risk100 > 0 ? round1(((risk100 - t1Eval.risk100) / risk100) * 100) : 0

    t1Breakdown = {
      closed_finding_keys: closedKeys,
      remaining_finding_keys: remainingKeys,
      raw_sum: t1Eval.executedSum,
      max_sum: t1Eval.executedMax,
      risk_100: t1Eval.risk100,
      risk_10: t1Eval.risk10,
      risk_reduction_pct: reductionPct,
      dimensions: [
        {
          dimension: 'Confirmed Exploitability',
          state: isActiveMode ? (t1Eval.exploitabilityScore ? 'CONFIRMED_RISK' : 'ZERO_RISK_OBSERVED') : 'NOT_TESTED',
          score: t1Eval.exploitabilityScore,
          max_score: 25.0,
          rationale: isActiveMode
            ? `Remaining non-hardening active findings after ${closedKeys.length} RTEX closure(s): ${remainingKeys.join(', ') || 'None'} (${t1Eval.exploitabilityScore}/25.0).`
            : 'NOT_TESTED'
        },
        {
          dimension: 'Verified Technical Impact',
          state: isActiveMode ? (t1Eval.impactScore ? 'CONFIRMED_RISK' : 'ZERO_RISK_OBSERVED') : 'NOT_TESTED',
          score: t1Eval.impactScore,
          max_score: 20.0,
          rationale: isActiveMode
            ? `Post-retest remaining IMPACT_VERIFIED findings = ${t1Eval.impactScore}/20.0 (${closedKeys.length} closed by RTEX).`
            : 'NOT_TESTED'
        },
        {
          dimension: 'Observed Hardening & Transport Posture',
          state: t1Eval.hardeningScore > 0 ? 'CONFIRMED_RISK' : 'ZERO_RISK_OBSERVED',
          score: t1Eval.hardeningScore,
          max_score: 20.0,
          rationale: `min(20.0, (${t1Eval.rawHardeningSum} / (${Math.max(1, origins)} * ${PER_ASSET_HARDENING_BASELINE})) * 20.0) = ${t1Eval.hardeningScore}/20.0`
        },
        {
          dimension: 'Observed Web/TLS Surface Exposure',
          state: origins > 0 ? (t1Eval.exposureScore > 0 ? 'CONFIRMED_RISK' : 'ZERO_RISK_OBSERVED') : 'UNKNOWN',
          score: origins > 0 ? t1Eval.exposureScore : null,
          max_score: 15.0,
          rationale: `min(15.0, (${t1Eval.weightedRiskyOrigins} weighted [${t1Eval.riskyOriginsCount} raw] / ${Math.max(1, origins)}) * 15.0) = ${t1Eval.exposureScore}/15.0`
        },
        {
          dimension: 'Applicable Threat Intelligence (CVEs/KEVs)',
          state: isActiveMode
            ? t1Eval.threatIntelScore === null
              ? 'NOT_ASSESSED'
              : t1Eval.threatIntelScore > 0
              ? 'CONFIRMED_RISK'
              : 'ZERO_RISK_OBSERVED'
            : 'NOT_TESTED',
          score: t1Eval.threatIntelScore,
          max_score: 15.0,
          rationale:
            t1Eval.threatIntelScore !== null
              ? `${confirmedCveCount} verified CVE(s), ${confirmedKevCount} CISA KEV(s) (${t1Eval.threatIntelScore}/15.0).`
              : 'NOT_ASSESSED'
        },
        {
          dimension: 'Evidence-Backed Attack Paths',
          state: isActiveMode ? (t1Eval.attackPathsScore ? 'CONFIRMED_RISK' : 'ZERO_RISK_OBSERVED') : 'INSUFFICIENT_EVIDENCE',
          score: t1Eval.attackPathsScore,
          max_score: 10.0,
          rationale: isActiveMode
            ? `${t1ActivePaths} verified causal attack path(s) remaining (${t1Eval.attackPathsScore}/10.0).`
            : 'INSUFFICIENT_EVIDENCE'
        },
        {
          dimension: 'Asset Business Criticality (Context)',
          state: bcScore !== null ? 'CONTEXT_ASSESSED' : 'NOT_ASSESSED',
          score: bcScore,
          max_score: 10.0,
          rationale:
            bcScore !== null && params.businessCriticalityProfile
              ? `Assessed Tier=${params.businessCriticalityProfile.tier} (${bcScore}/10.0${params.businessCriticalityProfile.data_classification ? `, data=${params.businessCriticalityProfile.data_classification}` : ''}).`
              : 'NOT_ASSESSED — Context kept strictly separate from technical risk.'
        }
      ]
    }
  }

  const byRule = new Map<string, { rule_id: string; count: number; unit_weight: number; subtotal_points: number }>()
  for (const c of contributions) {
    const prev = byRule.get(c.rule_id) || { rule_id: c.rule_id, count: 0, unit_weight: c.weight_points, subtotal_points: 0 }
    prev.count += 1
    prev.subtotal_points = Number((prev.subtotal_points + c.weight_points).toFixed(2))
    byRule.set(c.rule_id, prev)
  }

  // Per-asset normalized breakdown (uses resolveOriginKey so passive hostname lists & active origin lists never duplicate)
  const hostMap = new Map<string, { findings_count: number; hardening_points: number }>()
  for (const h of knownHostSet) {
    hostMap.set(h, { findings_count: 0, hardening_points: 0 })
  }
  params.findings.forEach((f, idx) => {
    const c = contributions[idx]
    const h = resolveOriginKey(f, knownHostSet)
    const cur = hostMap.get(h) || { findings_count: 0, hardening_points: 0 }
    cur.findings_count += 1
    cur.hardening_points = Number((cur.hardening_points + c.weight_points).toFixed(2))
    hostMap.set(h, cur)
  })
  const individualAssetRisk = Array.from(hostMap.entries()).map(([hostname, stat]) => {
    const norm100 = Number(Math.min(100, (stat.hardening_points / PER_ASSET_HARDENING_BASELINE) * 100).toFixed(1))
    const band: 'NONE_OBSERVED' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' =
      stat.findings_count === 0 ? 'NONE_OBSERVED' : norm100 >= 75 ? 'HIGH' : norm100 >= 40 ? 'MEDIUM' : 'LOW'
    return {
      hostname,
      findings_count: stat.findings_count,
      hardening_points: stat.hardening_points,
      normalized_risk_100: norm100,
      risk_band: band
    }
  })
  const hardenedCount = individualAssetRisk.filter(a => a.findings_count === 0).length
  const maxAssetNorm = individualAssetRisk.length > 0 ? Math.max(...individualAssetRisk.map(a => a.normalized_risk_100)) : 0

  const zeroGapPct =
    individualAssetRisk.length > 0
      ? round1((hardenedCount / individualAssetRisk.length) * 100)
      : origins > 0 && riskyOriginsCount < origins
      ? round1(((origins - riskyOriginsCount) / origins) * 100)
      : 0

  return {
    policy_version: RISK_POLICY_222.policy_version,
    policy_sha256: RISK_POLICY_SHA256,
    hardening_score: hardeningScore,
    hardening_raw_uncapped_sum: rawHardeningSum,
    hardening_max: RISK_POLICY_222.hardening_dimension_max,
    exposure_score: exposureScore,
    risky_origins_count: riskyOriginsCount,
    exposure_max: RISK_POLICY_222.exposure_dimension_max,
    exploitability_score: exploitabilityScore,
    impact_score: impactScore,
    threat_intel_score: threatIntelScore,
    attack_paths_score: attackPathsScore,
    business_criticality_score: businessCriticalityScore,
    executed_observed_sum: executedSum,
    executed_max_sum: executedMax,
    observed_scope_risk_100: risk100,
    observed_scope_risk_10: risk10,
    post_retest_t1_state: params.executedRetestsCount > 0 ? ('RETEST_VERIFIED' as const) : ('NOT_RETESTED' as const),
    post_retest_t1_score_10: t1Risk10,
    post_retest_t1_score_100: t1Risk100,
    post_retest_t1_breakdown: t1Breakdown,
    per_finding_contributions: contributions,
    rule_aggregation_summary: Array.from(byRule.values()),
    multi_level_risk_metrics: {
      individual_asset_risk: individualAssetRisk,
      application_risk: {
        evaluated_applications: Math.max(origins, individualAssetRisk.length),
        risky_applications: riskyOriginsCount,
        max_application_risk_100: maxAssetNorm
      },
      enterprise_portfolio_risk: {
        risk_scope_label: isActiveMode ? 'Evaluated Active + Passive Scope Risk' : 'Observed HTTP/TLS Configuration Risk',
        portfolio_risk_100: risk100,
        max_asset_risk_100: maxAssetNorm,
        zero_observed_gap_assets_pct: zeroGapPct,
        hardened_assets_pct: zeroGapPct,
        assets_verified_hardened_pct: isActiveMode ? zeroGapPct : null,
        zero_gap_classification_note: isActiveMode
          ? 'Evaluated across authorized isolated active + passive checks.'
          : 'Assets with zero observed HTTP/TLS gaps are NOT verified hardened when active testing has not executed.',
        size_monotonicity_invariant: 'ADDING_SECURE_ASSETS_NEVER_INCREASES_RISK'
      },
      exposure_inventory: {
        observed_hosts:
          typeof params.observedHostsCount === 'number' && params.observedHostsCount >= 0
            ? params.observedHostsCount
            : Math.max(origins > 0 ? 1 : 0, individualAssetRisk.length),
        reachable_origins: origins,
        retrieved_2xx_urls: Math.max(0, Number(params.retrieved2xxUrlsCount) || 0),
        risky_origins: riskyOriginsCount,
        inventory_excluded_from_risk_inflation: true
      },
      assessment_coverage: {
        assessment_mode: params.assessmentMode || 'limited_non_intrusive_http_tls',
        executed_dimensions_count: (isActiveMode ? (threatIntelScore !== null ? 6 : 5) : 2) + (businessCriticalityScore !== null ? 1 : 0),
        untested_dimensions_count: (isActiveMode ? (threatIntelScore !== null ? 1 : 2) : 5) - (businessCriticalityScore !== null ? 1 : 0)
      },
      business_adjusted_risk:
        businessCriticalityScore !== null && params.businessCriticalityProfile
          ? {
              status: 'ASSESSED_FROM_ASSET_PROFILE',
              score: businessCriticalityScore,
              note: `Asset criticality tier=${params.businessCriticalityProfile.tier} (${businessCriticalityScore}/10.0)${params.businessCriticalityProfile.data_classification ? `; classification=${params.businessCriticalityProfile.data_classification}` : ''}${params.businessCriticalityProfile.owner ? `; owner=${params.businessCriticalityProfile.owner}` : ''}.`
            }
          : {
              status: 'NOT_ASSESSED',
              score: null,
              note: 'No business criticality weighting provided; kept strictly separate from technical risk.'
            }
    } as MultiLevelRiskMetrics,
    formula_disclosure: {
      hardening: `${RISK_POLICY_222.hardening_formula} => min(20.0, (${rawHardeningSum} / (${Math.max(1, origins)} * ${PER_ASSET_HARDENING_BASELINE})) * 20.0) = ${hardeningScore}/20.0`,
      exposure: `${RISK_POLICY_222.exposure_formula} => min(15.0, (${weightedRiskyOrigins} weighted [${riskyOriginsCount} raw] / ${Math.max(1, origins)}) * 15.0) = ${exposureScore}/15.0 [Inventory: ${origins} origins, ${params.retrieved2xxUrlsCount} HTTP 2xx URLs]`,
      normalization: `(${executedSum} / ${executedMax}) * 100 = ${risk100}/100 (${risk10}/10) within ${isActiveMode ? 'authorized isolated active scope' : 'executed non-intrusive scope only'}${t1Risk10 !== null ? ` | Post-Retest T1 Residual = ${t1Risk100}/100 (${t1Risk10}/10)` : ''}`
    }
  }
}

function buildUnknownSevenDimensions(reasonPrefix: string): CanonicalRiskDimension[] {
  return [
    {
      dimension: 'Confirmed Exploitability',
      state: 'NOT_TESTED',
      score: null,
      max_score: 25.0,
      rationale: `${reasonPrefix} — Active exploitation & DAST engines did not execute.`
    },
    {
      dimension: 'Verified Technical Impact',
      state: 'NOT_TESTED',
      score: null,
      max_score: 20.0,
      rationale: `${reasonPrefix} — Post-exploitation & impact validation did not execute.`
    },
    {
      dimension: 'Observed Hardening & Transport Posture',
      state: 'NOT_TESTED',
      score: null,
      max_score: 20.0,
      rationale: `${reasonPrefix} — No verified HTTP/TLS control observations recorded.`
    },
    {
      dimension: 'Observed Web/TLS Surface Exposure',
      state: 'UNKNOWN',
      score: null,
      max_score: 15.0,
      rationale: `${reasonPrefix} — Insufficient evidence to quantify attack surface exposure.`
    },
    {
      dimension: 'Applicable Threat Intelligence (CVEs/KEVs)',
      state: 'NOT_TESTED',
      score: null,
      max_score: 15.0,
      rationale: `${reasonPrefix} — Service fingerprinting and CVE validation did not execute.`
    },
    {
      dimension: 'Evidence-Backed Attack Paths',
      state: 'INSUFFICIENT_EVIDENCE',
      score: null,
      max_score: 10.0,
      rationale: `${reasonPrefix} — 0 verified observations available for path correlation.`
    },
    {
      dimension: 'Asset Business Criticality (Context)',
      state: 'NOT_ASSESSED',
      score: null,
      max_score: 10.0,
      rationale: 'NOT_ASSESSED — No documented business criticality assessment provided.'
    }
  ]
}

export function evaluateCanonicalRiskProfile(params: {
  scanId: number
  verifiedObservationsCount: number
  findings: RiskFindingInput[]
  reachableOriginsCount: number
  retrieved2xxUrlsCount: number
  executedRetestsCount: number
  assessmentMode?: string
  activeEnginesExecutedCount?: number
  observedHostsCount?: number
  validatedAttackPathsCount?: number
  remediatedFindingKeys?: string[]
  assetHostnames?: string[]
  confirmedCveCount?: number
  confirmedKevCount?: number
  cveIntelEvaluated?: boolean
  businessCriticalityProfile?: BusinessCriticalityProfile | null
}): CanonicalRiskEvaluationResult {
  // Guard 1: Reject missing or default scan_id <= 0 (AT-002 / AT-009 / AT-010 / AT-011)
  if (!Number.isFinite(params.scanId) || params.scanId <= 0) {
    const dims = buildUnknownSevenDimensions('INVALID_ASSESSMENT (Scan ID <= 0)')
    return {
      status: 'INVALID_ASSESSMENT',
      risk_policy_version: RISK_POLICY_222.policy_version,
      risk_policy_sha256: RISK_POLICY_SHA256,
      total_dimension_max: RISK_POLICY_222.total_dimension_max,
      overall_risk_index_100: null,
      overall_risk_index_10: null,
      observed_scope_risk_raw_sum: null,
      observed_scope_risk_max_sum: null,
      untested_dimensions_count: dims.length,
      overall_security_posture: 'INVALID_ASSESSMENT (MISSING OR DEFAULT SCAN ID)',
      post_retest_t1_state: 'NOT_RETESTED',
      verified_t1_risk_index_10: null,
      verified_t1_risk_index_100: null,
      post_retest_t1_breakdown: null,
      deterministic_formula_disclosure: null,
      multi_level_risk_metrics: null,
      rule_aggregation_summary: [],
      per_finding_contributions: [],
      risk_dimensions_breakdown: dims
    }
  }

  // Guard 2: Zero verified observations cannot produce a 0/100 score (AT-008 / AT-009 / AT-010)
  if (!Number.isFinite(params.verifiedObservationsCount) || params.verifiedObservationsCount <= 0) {
    const dims = buildUnknownSevenDimensions('INSUFFICIENT_EVIDENCE (0 verified observations)')
    return {
      status: 'INSUFFICIENT_EVIDENCE',
      risk_policy_version: RISK_POLICY_222.policy_version,
      risk_policy_sha256: RISK_POLICY_SHA256,
      total_dimension_max: RISK_POLICY_222.total_dimension_max,
      overall_risk_index_100: null,
      overall_risk_index_10: null,
      observed_scope_risk_raw_sum: null,
      observed_scope_risk_max_sum: null,
      untested_dimensions_count: dims.length,
      overall_security_posture: 'UNDETERMINED (INSUFFICIENT EVIDENCE — 0 VERIFIED OBSERVATIONS)',
      post_retest_t1_state: 'NOT_RETESTED',
      verified_t1_risk_index_10: null,
      verified_t1_risk_index_100: null,
      post_retest_t1_breakdown: null,
      deterministic_formula_disclosure: null,
      multi_level_risk_metrics: null,
      rule_aggregation_summary: [],
      per_finding_contributions: [],
      risk_dimensions_breakdown: dims
    }
  }

  const confirmedCveCount = Math.max(0, Number(params.confirmedCveCount) || 0)
  const confirmedKevCount = Math.max(0, Number(params.confirmedKevCount) || 0)
  const cveIntelEvaluated = Boolean(params.cveIntelEvaluated)

  const detRisk = computeDeterministicObservedRisk({
    findings: params.findings,
    reachableOriginsCount: params.reachableOriginsCount,
    retrieved2xxUrlsCount: params.retrieved2xxUrlsCount,
    executedRetestsCount: params.executedRetestsCount,
    assessmentMode: params.assessmentMode,
    activeEnginesExecutedCount: params.activeEnginesExecutedCount,
    observedHostsCount: params.observedHostsCount,
    validatedAttackPathsCount: params.validatedAttackPathsCount,
    remediatedFindingKeys: params.remediatedFindingKeys,
    assetHostnames: params.assetHostnames,
    confirmedCveCount,
    confirmedKevCount,
    cveIntelEvaluated,
    businessCriticalityProfile: params.businessCriticalityProfile ?? null
  })

  const medCount = params.findings.filter(f => String(f.severity || '').toLowerCase() === 'medium').length
  const lowCount = params.findings.filter(f => String(f.severity || '').toLowerCase() === 'low').length
  const hardeningState = detRisk.hardening_score > 0 ? 'CONFIRMED_RISK' : 'ZERO_RISK_OBSERVED'
  const isActiveMode = isActiveAssessmentMode(params.assessmentMode, params.activeEnginesExecutedCount)

  const dims: CanonicalRiskDimension[] = [
    {
      dimension: 'Confirmed Exploitability',
      state: isActiveMode ? (detRisk.exploitability_score ? 'CONFIRMED_RISK' : 'ZERO_RISK_OBSERVED') : 'NOT_TESTED',
      score: detRisk.exploitability_score,
      max_score: 25.0,
      rationale: isActiveMode
        ? `Evaluated via OWASP ZAP DAST + TrePath EVE bounded verification on non-hardening active findings (${detRisk.exploitability_score}/25.0).`
        : 'NOT_TESTED — Active exploitation & DAST engines (EVE, OWASP ZAP, Nuclei) did not execute. Unknown risk is NOT scored as zero.'
    },
    {
      dimension: 'Verified Technical Impact',
      state: isActiveMode ? (detRisk.impact_score ? 'CONFIRMED_RISK' : 'ZERO_RISK_OBSERVED') : 'NOT_TESTED',
      score: detRisk.impact_score,
      max_score: 20.0,
      rationale: isActiveMode
        ? `Evaluated via bounded EVE/PEVE non-destructive impact proofs (${detRisk.impact_score}/20.0).`
        : 'NOT_TESTED — Post-exploitation & impact validation (PEVE, EVE) did not execute. Hardening gaps are scored separately below.'
    },
    {
      dimension: 'Observed Hardening & Transport Posture',
      state: hardeningState,
      score: detRisk.hardening_score,
      max_score: 20.0,
      rationale:
        detRisk.hardening_score > 0
          ? `${detRisk.formula_disclosure.hardening} (${medCount} Medium, ${lowCount} Low findings; active exploits excluded to prevent double-counting; policy ${detRisk.policy_version}).`
          : isActiveMode
          ? '0.00/20.0 — Only hardening/transport controls score here; active exploits are scored under Exploitability & Impact.'
          : 'ZERO_RISK_OBSERVED within checked HTTP/TLS hardening controls across reachable origins.'
    },
    {
      dimension: 'Observed Web/TLS Surface Exposure',
      state: params.reachableOriginsCount > 0 ? (detRisk.exposure_score > 0 ? 'CONFIRMED_RISK' : 'ZERO_RISK_OBSERVED') : 'UNKNOWN',
      score: params.reachableOriginsCount > 0 ? detRisk.exposure_score : null,
      max_score: 15.0,
      rationale:
        params.reachableOriginsCount > 0
          ? `${detRisk.formula_disclosure.exposure}.${isActiveMode ? '' : ' Non-HTTP TCP/UDP port surface is NOT_TESTED (Nmap not executed).'}`
          : 'UNKNOWN — 0 reachable origins observed during HTTP/TLS execution.'
    },
    {
      dimension: 'Applicable Threat Intelligence (CVEs/KEVs)',
      state: isActiveMode
        ? detRisk.threat_intel_score === null
          ? 'NOT_ASSESSED'
          : detRisk.threat_intel_score > 0
          ? 'CONFIRMED_RISK'
          : 'ZERO_RISK_OBSERVED'
        : 'NOT_TESTED',
      score: detRisk.threat_intel_score,
      max_score: 15.0,
      rationale: isActiveMode
        ? detRisk.threat_intel_score === null
          ? 'NOT_ASSESSED — No verified CVE/KEV feed match records provided; custom lab logic defects without CVEs are not scored here.'
          : confirmedCveCount === 0 && confirmedKevCount === 0
          ? '0 verified CVE matches and 0 CISA KEV matches recorded across executed scanners (0/15.0). Custom vulnerabilities without verified CVE/KEV mappings are scored under Exploitability/Impact, never Threat Intelligence.'
          : `${confirmedCveCount} verified CVE(s) and ${confirmedKevCount} CISA KEV(s) matched (${detRisk.threat_intel_score}/15.0).`
        : 'NOT_TESTED — Active service fingerprinting (Nmap) and CVE template validation (Nuclei) did not execute.'
    },
    {
      dimension: 'Evidence-Backed Attack Paths',
      state: isActiveMode
        ? (detRisk.attack_paths_score ? 'CONFIRMED_RISK' : 'ZERO_RISK_OBSERVED')
        : 'INSUFFICIENT_EVIDENCE',
      score: detRisk.attack_paths_score,
      max_score: 10.0,
      rationale: isActiveMode
        ? (params.validatedAttackPathsCount || 0) > 0
          ? `${params.validatedAttackPathsCount} verified causal multi-hop attack path(s) confirmed (${detRisk.attack_paths_score}/10.0).`
          : '0 verified multi-hop causal attack paths confirmed (co-located independent exposures are not counted as causal chains; 0/10.0).'
        : 'INSUFFICIENT_EVIDENCE — 0 validated attack paths and 0 correlated exposure clusters supported by non-intrusive observations.'
    },
    {
      dimension: 'Asset Business Criticality (Context)',
      state: detRisk.business_criticality_score !== null ? 'CONTEXT_ASSESSED' : 'NOT_ASSESSED',
      score: detRisk.business_criticality_score,
      max_score: 10.0,
      rationale:
        detRisk.business_criticality_score !== null && params.businessCriticalityProfile
          ? `CONTEXT_ASSESSED — Tier=${params.businessCriticalityProfile.tier} (${detRisk.business_criticality_score}/10.0${params.businessCriticalityProfile.data_classification ? `, data=${params.businessCriticalityProfile.data_classification}` : ''}${params.businessCriticalityProfile.internet_facing !== undefined ? `, internet_facing=${params.businessCriticalityProfile.internet_facing}` : ''}).`
          : 'NOT_ASSESSED — No documented business criticality assessment provided (kept strictly separate from technical risk).'
    }
  ]

  return {
    status: isActiveMode ? 'EVALUATED_ACTIVE_SCOPED' : 'EVALUATED_LIMITED_SCOPE',
    risk_policy_version: detRisk.policy_version,
    risk_policy_sha256: detRisk.policy_sha256,
    total_dimension_max: RISK_POLICY_222.total_dimension_max,
    overall_risk_index_100: detRisk.observed_scope_risk_100,
    overall_risk_index_10: detRisk.observed_scope_risk_10,
    observed_scope_risk_raw_sum: detRisk.executed_observed_sum,
    observed_scope_risk_max_sum: detRisk.executed_max_sum,
    untested_dimensions_count: dims.filter(d => d.score === null).length,
    overall_security_posture: isActiveMode
      ? 'EVALUATED_AUTHORIZED_ISOLATED_ACTIVE_BENCHMARK'
      : 'UNDETERMINED (INSUFFICIENT ASSESSMENT COVERAGE)',
    post_retest_t1_state: detRisk.post_retest_t1_state,
    verified_t1_risk_index_10: detRisk.post_retest_t1_score_10,
    verified_t1_risk_index_100: detRisk.post_retest_t1_score_100,
    post_retest_t1_breakdown: detRisk.post_retest_t1_breakdown,
    deterministic_formula_disclosure: detRisk.formula_disclosure,
    multi_level_risk_metrics: detRisk.multi_level_risk_metrics,
    rule_aggregation_summary: detRisk.rule_aggregation_summary,
    per_finding_contributions: detRisk.per_finding_contributions,
    risk_dimensions_breakdown: dims
  }
}
