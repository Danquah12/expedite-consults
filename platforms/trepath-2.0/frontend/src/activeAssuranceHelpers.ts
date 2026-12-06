/**
 * Pure Active Assurance Helpers (TrePath 2.28.0 — Scan #135150 Remediation)
 *
 * Covers:
 *   - Individual OWASP ZAP XML <alertitem> parsing & accurate classification (TP227-A06)
 *   - Safe benchmark accuracy metrics returning null on 0/0 denominators (TP227-A07)
 *   - Canonical root-cause deduplication merging correlated SAST + DAST findings (TP227-A01)
 *   - Strict causal AttackGraph verification rejecting non-causal multi-hop chains (TP227-A10)
 */

export interface ZapAlertInstance {
  uri: string
  method: string
  param: string
  attack: string
  evidence: string
}

export interface ParsedZapAlert {
  pluginid: string
  alertRef: string
  finding_key: string
  name: string
  title: string
  riskcode: number
  confidence: string
  riskdesc: string
  cwe_id: string
  wasc_id: string | null
  classification: 'INFORMATIONAL' | 'HARDENING_CONTROL_GAP' | 'ACTIVE_REFLECTION' | 'DAST_OBSERVATION'
  proof_state: 'OBSERVATION_CONFIRMED' | 'CONTROL_GAP_CONFIRMED' | 'RUNTIME_REPRODUCED'
  proof_substate: string
  is_hardening_control: boolean
  cvss_vector: string
  cvss_assumption_note?: string
  endpoint: string
  description: string
  remediation: string
  transcript: string
  instances: ZapAlertInstance[]
}

const ZAP_HEADER_HARDENING_PLUGINS = new Set([
  '10015', // Re-examine Cache-control Directives
  '10017', // Cross-Domain JavaScript Source File Inclusion
  '10020', // Anti-clickjacking Header
  '10021', // X-Content-Type-Options Header Missing
  '10035', // Strict-Transport-Security Header Not Set
  '10036', // Server Leaks Version Information via "Server" HTTP Response Header Field
  '10038', // Content Security Policy (CSP) Header Not Set
  '10055', // CSP Scanner / Wildcard Directive
  '10063', // Permissions Policy Header Not Set
  '90004'  // Insufficient Site Isolation Against Spectre Vulnerability
])

const ZAP_XSS_PLUGINS = new Set(['40012', '40014', '40016', '40017', '40026'])

function decodeXmlAndStripHtml(raw: string): string {
  return String(raw || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/<\/?(?:p|br|li|ul|ol|div|code|pre)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractXmlTag(block: string, tagName: string): string {
  const rx = new RegExp(`<${tagName}>([\\s\\S]*?)<\\/${tagName}>`, 'i')
  const m = rx.exec(block)
  return m ? decodeXmlAndStripHtml(m[1]) : ''
}

function normalizePositiveCwe(rawCwe: string, pluginid: string): string {
  const clean = String(rawCwe || '').trim()
  if (/^\d+$/.test(clean) && Number(clean) > 0) return `CWE-${clean}`
  if (pluginid === '10020') return 'CWE-1021'
  if (pluginid === '10036') return 'CWE-200'
  if (ZAP_XSS_PLUGINS.has(pluginid)) return 'CWE-79'
  return 'CWE-693'
}

export function parseZapXmlAlerts(xml: string, originPortTag = 'LAB-8080'): ParsedZapAlert[] {
  const input = String(xml || '')
  const itemMatches = input.match(/<alertitem>[\s\S]*?<\/alertitem>/gi) || []
  const byPlugin = new Map<string, ParsedZapAlert>()

  for (const item of itemMatches) {
    const pluginid = extractXmlTag(item, 'pluginid') || extractXmlTag(item, 'alertRef') || 'ZAP-UNKNOWN'
    const alertRef = extractXmlTag(item, 'alertRef') || pluginid
    const name = extractXmlTag(item, 'name') || extractXmlTag(item, 'alert') || `OWASP ZAP Alert ${pluginid}`
    const riskcodeRaw = Number(extractXmlTag(item, 'riskcode'))
    const riskcode = Number.isFinite(riskcodeRaw) ? riskcodeRaw : 1
    const confidence = extractXmlTag(item, 'confidence') || 'Medium'
    const riskdesc = extractXmlTag(item, 'riskdesc') || `RiskCode ${riskcode}`
    const desc = extractXmlTag(item, 'desc')
    const solution = extractXmlTag(item, 'solution')
    const rawCwe = extractXmlTag(item, 'cweid')
    const wasc = extractXmlTag(item, 'wascid')
    const cwe_id = normalizePositiveCwe(rawCwe, pluginid)

    const instanceBlocks = item.match(/<instance>[\s\S]*?<\/instance>/gi) || []
    const instances: ZapAlertInstance[] = instanceBlocks.map(ib => ({
      uri: extractXmlTag(ib, 'uri'),
      method: extractXmlTag(ib, 'method') || 'GET',
      param: extractXmlTag(ib, 'param'),
      attack: extractXmlTag(ib, 'attack'),
      evidence: extractXmlTag(ib, 'evidence')
    }))

    const primaryUri = instances[0]?.uri || 'http://127.0.0.1:8080/search'
    const existing = byPlugin.get(pluginid)
    if (existing) {
      for (const inst of instances) {
        if (!existing.instances.some(ei => ei.uri === inst.uri && ei.param === inst.param && ei.evidence === inst.evidence)) {
          existing.instances.push(inst)
        }
      }
      continue
    }

    const isInfo = riskcode === 0 || pluginid === '10109' || pluginid === '10116'
    const isXss = !isInfo && (cwe_id === 'CWE-79' || ZAP_XSS_PLUGINS.has(pluginid))
    const isHardening = !isInfo && !isXss && (ZAP_HEADER_HARDENING_PLUGINS.has(pluginid) || riskcode <= 1)

    let classification: ParsedZapAlert['classification'] = 'DAST_OBSERVATION'
    let proof_state: ParsedZapAlert['proof_state'] = 'OBSERVATION_CONFIRMED'
    let proof_substate = 'ZAP_SCANNER_ALERT_DETECTED'
    let is_hardening_control = false
    let cvss_vector = 'CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:U/C:L/I:N/A:N'
    let cvss_assumption_note: string | undefined

    if (isInfo) {
      classification = 'INFORMATIONAL'
      proof_state = 'OBSERVATION_CONFIRMED'
      proof_substate = 'ZAP_INFORMATIONAL_OBSERVATION'
      is_hardening_control = true
      cvss_vector = 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:N/I:N/A:N'
    } else if (isXss) {
      classification = 'ACTIVE_REFLECTION'
      proof_state = 'RUNTIME_REPRODUCED'
      proof_substate = 'ZAP_ACTIVE_REFLECTION_CONFIRMED'
      is_hardening_control = false
      cvss_vector = 'CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N'
      cvss_assumption_note =
        'OWASP ZAP active DAST probe detected unencoded reflection in the HTTP response body; headless browser JavaScript execution was not separately run.'
    } else if (isHardening) {
      classification = 'HARDENING_CONTROL_GAP'
      proof_state = 'CONTROL_GAP_CONFIRMED'
      proof_substate = 'ZAP_PASSIVE_HEADER_GAP'
      is_hardening_control = true
      cvss_vector =
        riskcode >= 2
          ? 'CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:U/C:L/I:N/A:N'
          : 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:L/I:N/A:N'
      cvss_assumption_note =
        'HTTP defense-in-depth header or leakage alert reported by OWASP ZAP passive rules; scored under Hardening Posture as a hypothetical control estimate, not standalone exploitation.'
    } else {
      classification = 'DAST_OBSERVATION'
      proof_state = 'OBSERVATION_CONFIRMED'
      proof_substate = 'ZAP_SCANNER_ALERT_DETECTED'
      is_hardening_control = false
      cvss_vector =
        riskcode >= 3
          ? 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N'
          : riskcode === 2
          ? 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N'
          : 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:L/I:N/A:N'
    }

    const fallbackDesc = `OWASP ZAP plugin ${pluginid} (${name}) flagged ${cwe_id} (${riskdesc}) on ${primaryUri}.`
    const fallbackSolution = isXss
      ? 'Apply context-aware HTML output encoding on reflected query parameters and enforce a strict Content-Security-Policy without unsafe-inline.'
      : isHardening
      ? 'Configure the HTTP response to enforce strict browser/transport hardening headers (CSP, X-Frame-Options: DENY, X-Content-Type-Options: nosniff, minimal Server banner).'
      : `Remediate OWASP ZAP alert ${pluginid} (${name}) on ${primaryUri} according to ${cwe_id} guidance and verify via retest.`

    const instSummary = instances
      .slice(0, 3)
      .map(
        (inst, idx) =>
          `[Instance ${idx + 1}] ${inst.method} ${inst.uri}${inst.param ? ` param=${inst.param}` : ''}${inst.attack ? ` attack=${inst.attack}` : ''}${inst.evidence ? ` evidence=${inst.evidence.slice(0, 140)}` : ''}`
      )
      .join(' | ')

    byPlugin.set(pluginid, {
      pluginid,
      alertRef,
      finding_key: `ZAP-${pluginid}-${originPortTag}`,
      name,
      title: `OWASP ZAP (${pluginid}): ${name}`,
      riskcode,
      confidence,
      riskdesc,
      cwe_id,
      wasc_id: /^\d+$/.test(wasc) && Number(wasc) > 0 ? `WASC-${wasc}` : null,
      classification,
      proof_state,
      proof_substate,
      is_hardening_control,
      cvss_vector,
      ...(cvss_assumption_note ? { cvss_assumption_note } : {}),
      endpoint: primaryUri,
      description: desc && desc.length >= 10 ? desc : fallbackDesc,
      remediation: solution && solution.length >= 10 ? solution : fallbackSolution,
      transcript: `ZAP pluginid=${pluginid} alertRef=${alertRef} cwe=${cwe_id} risk=${riskdesc} | ${instSummary || primaryUri}`,
      instances
    })
  }

  return Array.from(byPlugin.values())
}

export interface WilsonCi {
  low_95: number
  high_95: number
}

export interface SafeBenchmarkMetrics {
  tp: number
  fp: number
  tn: number
  fn: number
  precision: number | null
  recall: number | null
  specificity: number | null
  accuracy: number | null
  fpr: number | null
  fnr: number | null
  f1_score: number | null
  balanced_accuracy: number | null
  youden_j: number | null
  precision_ci95: WilsonCi | null
  recall_ci95: WilsonCi | null
  specificity_ci95: WilsonCi | null
  sample_size: number
}

function round4(n: number): number {
  return Number(n.toFixed(4))
}

/** 95% Wilson score interval (z = 1.959964); returns null when n <= 0. */
export function wilsonInterval95(k: number, n: number): WilsonCi | null {
  if (!Number.isFinite(n) || n <= 0) return null
  const z = 1.959964
  const z2 = z * z
  const p = Math.min(1, Math.max(0, k / n))
  const denom = 1 + z2 / n
  const center = (p + z2 / (2 * n)) / denom
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom
  return {
    low_95: round4(Math.max(0, center - half)),
    high_95: round4(Math.min(1, center + half))
  }
}

/**
 * Computes benchmark classification metrics cleanly. Never divides by 0 and never
 * substitutes 1.0 when a denominator is zero (returns null -> N/A (0 denom)).
 */
export function computeSafeBenchmarkMetrics(s: { tp: number; fp: number; tn: number; fn: number }): SafeBenchmarkMetrics {
  const tp = Math.max(0, Number(s.tp) || 0)
  const fp = Math.max(0, Number(s.fp) || 0)
  const tn = Math.max(0, Number(s.tn) || 0)
  const fn = Math.max(0, Number(s.fn) || 0)
  const sampleSize = tp + fp + tn + fn

  const precision = tp + fp > 0 ? round4(tp / (tp + fp)) : null
  const recall = tp + fn > 0 ? round4(tp / (tp + fn)) : null
  const specificity = tn + fp > 0 ? round4(tn / (tn + fp)) : null
  const accuracy = sampleSize > 0 ? round4((tp + tn) / sampleSize) : null
  const fpr = tn + fp > 0 ? round4(fp / (tn + fp)) : null
  const fnr = tp + fn > 0 ? round4(fn / (tp + fn)) : null
  const f1_score =
    precision !== null && recall !== null && precision + recall > 0
      ? round4((2 * precision * recall) / (precision + recall))
      : null
  const balanced_accuracy =
    recall !== null && specificity !== null ? round4((recall + specificity) / 2) : null
  const youden_j =
    recall !== null && specificity !== null ? round4(recall + specificity - 1) : null

  return {
    tp,
    fp,
    tn,
    fn,
    precision,
    recall,
    specificity,
    accuracy,
    fpr,
    fnr,
    f1_score,
    balanced_accuracy,
    youden_j,
    precision_ci95: wilsonInterval95(tp, tp + fp),
    recall_ci95: wilsonInterval95(tp, tp + fn),
    specificity_ci95: wilsonInterval95(tn, tn + fp),
    sample_size: sampleSize
  }
}

/**
 * Validates any reported benchmark object against deterministic confusion-matrix math.
 * Rejects mismatched denominators, negative counts, or hardcoded overrides (e.g. Spec=0.6667 for TN=4, FP=0).
 */
export function validateBenchmarkStatsConsistency(b: any): { ok: boolean; errors: string[] } {
  const errors: string[] = []
  if (!b || typeof b !== 'object') return { ok: false, errors: ['Missing benchmark metrics object'] }
  const tpRaw = Number(b.true_positives_detected ?? b.tp)
  const fpRaw = Number(b.false_positives ?? b.fp)
  const tnRaw = Number(b.true_negatives_verified ?? b.tn)
  const fnRaw = Number(b.false_negatives ?? b.fn)
  for (const [label, v] of [
    ['TP', tpRaw],
    ['FP', fpRaw],
    ['TN', tnRaw],
    ['FN', fnRaw]
  ] as const) {
    if (!Number.isFinite(v) || v < 0) errors.push(`Invalid ${label} count: ${v}`)
  }
  if (errors.length > 0) return { ok: false, errors }
  const expected = computeSafeBenchmarkMetrics({ tp: tpRaw, fp: fpRaw, tn: tnRaw, fn: fnRaw })
  const check = (name: string, actualVal: unknown, expVal: number | null) => {
    if (actualVal === undefined || actualVal === null) return
    const num = Number(actualVal)
    if (!Number.isFinite(num)) {
      errors.push(`${name} is non-finite (${actualVal})`)
      return
    }
    if (expVal === null) {
      errors.push(`${name} reported as ${num} despite 0 denominator`)
      return
    }
    if (Math.abs(num - expVal) > 0.001) {
      errors.push(`${name} reported=${num} contradicts canonical confusion-matrix math expected=${expVal}`)
    }
  }
  check('precision', b.precision, expected.precision)
  check('recall', b.recall, expected.recall)
  check('specificity', b.specificity, expected.specificity)
  check('f1_score', b.f1_score ?? b.f1, expected.f1_score)
  check('accuracy', b.accuracy, expected.accuracy)
  check('false_positive_rate', b.false_positive_rate ?? b.fpr, expected.fpr)
  check('false_negative_rate', b.false_negative_rate ?? b.fnr, expected.fnr)
  return { ok: errors.length === 0, errors }
}

function normalizeEndpointPath(raw: string): string {
  const s = String(raw || '').trim()
  if (!s) return ''
  try {
    if (s.startsWith('http://') || s.startsWith('https://')) {
      return new URL(s).pathname.toLowerCase() || '/'
    }
  } catch {
    /* ignore */
  }
  return s.split('?')[0].toLowerCase()
}

export interface DeduplicationResult {
  deduplicatedFindings: any[]
  correlatedStaticMatches: any[]
  standaloneStaticFindings: any[]
  mergedCount: number
}

/**
 * Merges static SAST findings into matching runtime-confirmed vulnerabilities when they share the same root cause
 * (e.g., XTRIKE SAST CWE-89 in lab_app.py + EVE DAST CWE-89 on /api/orders), preventing double-counting in
 * inventory, risk, and CVSS tables while preserving complete multi-engine provenance.
 */
export function deduplicateFindingsByRootCause(runtimeFindings: any[], staticFindings: any[]): DeduplicationResult {
  const out = runtimeFindings.map(rf => ({
    ...rf,
    evidence_sources: Array.isArray(rf.evidence_sources) && rf.evidence_sources.length > 0
      ? [...rf.evidence_sources]
      : [String(rf.source_engine || rf.finding_key?.split('-')[0] || 'TREPATH-ENGINE')],
    correlated_sast_findings: Array.isArray(rf.correlated_sast_findings) ? [...rf.correlated_sast_findings] : []
  }))

  const correlatedStaticMatches: any[] = []
  const standaloneStaticFindings: any[] = []
  let mergedCount = 0

  for (const sf of staticFindings || []) {
    const sfCwe = String(sf.cwe_id || '').toUpperCase()
    const sfLineContext = `${sf.file_path || ''} ${sf.evidence_line || sf.evidence_snippet || ''} ${sf.source_to_sink_trace || ''}`.toLowerCase()
    const matchedRuntime = out.find(rf => {
      const rfCwe = String(rf.cwe_id || '').toUpperCase()
      if (!sfCwe || rfCwe !== sfCwe) return false
      const rfContext = `${rf.endpoint || ''} ${rf.title || ''} ${rf.finding_key || ''}`.toLowerCase()
      if (sfCwe === 'CWE-89' && (rfContext.includes('orders') || rfContext.includes('sql')) && (sfLineContext.includes('orders') || sfLineContext.includes('select'))) {
        return true
      }
      return Boolean(rf.file_path && sf.file_path && rf.file_path === sf.file_path)
    })

    if (matchedRuntime) {
      mergedCount += 1
      correlatedStaticMatches.push(sf)
      matchedRuntime.correlated_sast_findings.push({
        rule_id: sf.rule_id,
        finding_key: sf.finding_key || `${sf.rule_id}:${sf.line_number}`,
        file_path: sf.file_path,
        line_number: sf.line_number,
        file_sha256: sf.file_sha256,
        evidence_line: sf.evidence_line || sf.evidence_snippet || '',
        verification_status: sf.verification_status || 'STATIC_PATTERN_MATCHED_NOT_RUNTIME_EXPLOITED'
      })
      if (!matchedRuntime.evidence_sources.includes('ENG-XTRIKE-SAST')) {
        matchedRuntime.evidence_sources.push('ENG-XTRIKE-SAST')
      }
      if (!Array.isArray(matchedRuntime.supporting_finding_keys)) {
        matchedRuntime.supporting_finding_keys = [matchedRuntime.finding_key]
      }
      const corrKey = sf.finding_key || `${sf.rule_id}:${sf.line_number}`
      if (!matchedRuntime.supporting_finding_keys.includes(corrKey)) {
        matchedRuntime.supporting_finding_keys.push(corrKey)
      }
    } else {
      standaloneStaticFindings.push({
        ...sf,
        verification_status: sf.verification_status || 'STATIC_PATTERN_MATCHED_NOT_RUNTIME_EXPLOITED'
      })
    }
  }

  return {
    deduplicatedFindings: out,
    correlatedStaticMatches,
    standaloneStaticFindings,
    mergedCount
  }
}

export function detectDuplicateOrMisclassifiedFindings(findings: any[]): {
  valid: boolean
  violations: string[]
} {
  const violations: string[] = []
  const seenRootCauses = new Map<string, string>()

  for (const f of findings || []) {
    const key = String(f.finding_key || '')
    const proof = String(f.proof_category || f.proof_state || '').toUpperCase()

    if (key.toUpperCase().startsWith('XTRIKE-SAST-') && (proof === 'RUNTIME_REPRODUCED' || proof === 'IMPACT_VERIFIED')) {
      violations.push(`Static SAST finding ${key} is misclassified as ${proof} inside consolidated findings`)
    }

    const cwe = String(f.cwe_id || '').toUpperCase()
    const originPort = String(f.effective_origin || f.host_port || f.hostname || '').toLowerCase()
    const epPath = normalizeEndpointPath(f.endpoint || (Array.isArray(f.affected_endpoints) ? f.affected_endpoints[0] : ''))
    const zapMatch = /^ZAP-(\d+)-/i.exec(key)
    const controlSuffix = zapMatch ? `|zap:${zapMatch[1]}` : ''
    const rcKey = cwe === 'CWE-89' ? `${String(f.hostname || originPort)}|${cwe}` : `${originPort}|${epPath}|${cwe}${controlSuffix}`
    if (cwe && seenRootCauses.has(rcKey)) {
      const prev = seenRootCauses.get(rcKey)!
      if (cwe === 'CWE-89' || epPath !== '') {
        violations.push(`Duplicate root cause (${rcKey}) across ${prev} and ${key}`)
      }
    } else if (cwe) {
      seenRootCauses.set(rcKey, key)
    }
  }

  return { valid: violations.length === 0, violations }
}

export interface CausalAttackPathValidationResult {
  supportedCausalPaths: any[]
  nonCausalPaths: any[]
}

/**
 * Validates that every AttackGraph path in `supportedCausalPaths` has >=2 steps referencing
 * current-scan findings AND explicit verified causal precondition/postcondition links
 * from an earlier step (`causal_edge_verified === true`).
 */
export function validateCausalAttackPaths(
  attackPaths: any[],
  currentFindingKeySet: Set<string>
): CausalAttackPathValidationResult {
  const supportedCausalPaths: any[] = []
  const nonCausalPaths: any[] = []

  for (const ap of attackPaths || []) {
    const steps = Array.isArray(ap?.steps_json) ? ap.steps_json : []
    if (steps.length === 0) {
      nonCausalPaths.push({ ...ap, rejection_reason: 'EMPTY_STEPS' })
      continue
    }
    const allKeysInScan = steps.every((st: any) => {
      const fk = String(st?.finding_key || '').toUpperCase()
      return Boolean(fk && currentFindingKeySet.has(fk))
    })
    if (!allKeysInScan) {
      nonCausalPaths.push({ ...ap, rejection_reason: 'FINDING_KEY_OUT_OF_SCAN' })
      continue
    }
    if (steps.length < 2) {
      nonCausalPaths.push({ ...ap, rejection_reason: 'SINGLE_STEP_NOT_MULTI_HOP_CHAIN' })
      continue
    }

    const allEdgesCausal = steps.every((st: any, idx: number) => {
      if (idx === 0) return true
      const reqStep = Number(st?.requires_artifact_from_step)
      return (
        st?.causal_edge_verified === true &&
        Number.isFinite(reqStep) &&
        reqStep >= 1 &&
        reqStep < Number(st?.step || idx + 1) &&
        Boolean(String(st?.precondition_evidence || '').trim()) &&
        Boolean(String(st?.postcondition_output || '').trim())
      )
    })

    if (!allEdgesCausal) {
      nonCausalPaths.push({ ...ap, rejection_reason: 'NO_VERIFIED_CAUSAL_PRECONDITION_BETWEEN_STEPS' })
      continue
    }
    supportedCausalPaths.push(ap)
  }

  return { supportedCausalPaths, nonCausalPaths }
}
