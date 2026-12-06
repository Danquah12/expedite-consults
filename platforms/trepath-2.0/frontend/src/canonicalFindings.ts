/**
 * XTRIKE canonical finding schema + assurance component dispositions (TP228-P0-02 / P0-03 / P0-04).
 *
 * Pure module (no node:* imports) so it can be used by the browser PDF builder and the serverless APIs alike.
 *
 * Design rules:
 *  - A record without `finding_class` AND `semantic_basis` is QUARANTINED: it is never promoted to a verified class and
 *    is excluded from every "confirmed" count.
 *  - STATIC_VULNERABILITY_CONFIRMED means a static source->sink proof (no feasible sanitizer/guard). It is NEVER
 *    RUNTIME_REPRODUCED; that class is reserved for records carrying runtime proof.
 *  - Every report section, semantic gate and release decision must derive from the SAME canonical inventory.
 */

export const CANONICAL_FINDING_SCHEMA = 'XTRIKE-CanonicalFinding-v2'

export const VALID_ADVISORY_ID_RE =
  /^(?:CVE-\d{4}-\d{1,7}|GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}|GO-\d{4}-\d{4,}|PYSEC-\d{4}-\d+|RUSTSEC-\d{4}-\d{4,}|OSV-\d{4}-\d+|MAL-\d{4}-\d+)$/i

export type CanonicalClass =
  | 'STATIC_PATTERN_OBSERVATION'
  | 'STATIC_DATAFLOW_CANDIDATE'
  | 'STATIC_VULNERABILITY_CONFIRMED'
  | 'SANITIZED_FLOW'
  | 'SAFE_API_USAGE'
  | 'TEST_FIXTURE_CREDENTIAL'
  | 'DEVELOPMENT_CREDENTIAL'
  | 'HARDCODED_SECRET_CANDIDATE'
  | 'DEPENDENCY_POLICY_VIOLATION'
  | 'ADVISORY_MATCHED_VULNERABILITY'
  | 'RUNTIME_REPRODUCED'
  | 'QUARANTINED_UNCLASSIFIED'

export interface CanonicalFinding {
  schema_version: typeof CANONICAL_FINDING_SCHEMA
  canonical_class: CanonicalClass
  quarantined: boolean
  quarantine_reason: string | null
  finding_class: string | null
  semantic_basis: string | null
  source: string | null
  sink: string | null
  dataflow_path: string | null
  sanitizer_state: 'NO_EFFECTIVE_SANITIZER_ON_PATH' | 'SANITIZED_FOR_CWE' | 'NOT_ANALYZED'
  reachability_state: 'STATIC_PATH_CONFIRMED_NOT_RUNTIME_EXERCISED' | 'SAME_LINE_SOURCE_ONLY' | 'NOT_ESTABLISHED' | 'RUNTIME_REPRODUCED'
  confidence_basis: string
  evidence_id: string | null
  scanner_version: string | null
  category: string | null
  cwe_id: string | null
  rule_id: string | null
  severity: string | null
  file_path: string | null
  line_number: number | null
  /** True when this record may contribute to "verified/confirmed" counts. */
  counts_as_confirmed: boolean
}

export function canonicalizeFinding(raw: any): CanonicalFinding {
  const f = raw && typeof raw === 'object' && raw.finding && typeof raw.finding === 'object' ? raw.finding : raw || {}
  const fc: string | null = typeof f.finding_class === 'string' && f.finding_class ? f.finding_class : null
  const basis: string | null = typeof f.semantic_basis === 'string' && f.semantic_basis ? f.semantic_basis : null
  const trace = String(f.source_to_sink_trace || '')
  const traceM = /source\s+(\S+?)@L\d+\s*->\s*([\s\S]+)$/.exec(trace)
  const hops = traceM ? traceM[2] : null
  const sinkM = hops ? /L\d+:([\w.()]+)\s*$/.exec(hops) : null

  let cls: CanonicalClass = 'QUARANTINED_UNCLASSIFIED'
  let quarantineReason: string | null = null
  if (!fc || !basis) {
    quarantineReason = !fc && !basis ? 'MISSING_FINDING_CLASS_AND_SEMANTIC_BASIS (legacy or incompatible engine record)' : !fc ? 'MISSING_FINDING_CLASS' : 'MISSING_SEMANTIC_BASIS'
  } else if (fc === 'DATAFLOW_TAINT_CONFIRMED' || fc === 'INTERPROCEDURAL_TAINT_CONFIRMED') cls = 'STATIC_VULNERABILITY_CONFIRMED'
  else if (fc === 'SAME_LINE_TAINT_SOURCE') cls = 'STATIC_DATAFLOW_CANDIDATE'
  else if (fc === 'DANGEROUS_API_OBSERVATION') cls = 'SAFE_API_USAGE'
  else if (fc === 'FIXTURE_CREDENTIAL') cls = 'TEST_FIXTURE_CREDENTIAL'
  else if (fc === 'DEVELOPMENT_CREDENTIAL') cls = 'DEVELOPMENT_CREDENTIAL'
  else if (fc === 'DEPENDENCY_POLICY_OBSERVATION') cls = 'DEPENDENCY_POLICY_VIOLATION'
  else if (fc === 'PATTERN_CANDIDATE') {
    if (f.category === 'SECRET_SCAN') cls = 'HARDCODED_SECRET_CANDIDATE'
    else if (f.cwe_id === 'CWE-1395') {
      if (VALID_ADVISORY_ID_RE.test(String(f.advisory_ref || '').trim())) {
        cls = 'ADVISORY_MATCHED_VULNERABILITY'
      } else {
        cls = 'QUARANTINED_UNCLASSIFIED'
        quarantineReason = 'MISSING_VALID_ADVISORY_REFERENCE'
      }
    } else cls = 'STATIC_PATTERN_OBSERVATION'
  } else if (fc === 'SANITIZED_FLOW') cls = 'SANITIZED_FLOW'
  else if (fc === 'RUNTIME_REPRODUCED') cls = 'RUNTIME_REPRODUCED'
  else {
    quarantineReason = `UNRECOGNIZED_FINDING_CLASS:${fc}`
  }

  const quarantined = cls === 'QUARANTINED_UNCLASSIFIED'
  const confirmed = cls === 'STATIC_VULNERABILITY_CONFIRMED' || cls === 'ADVISORY_MATCHED_VULNERABILITY' || cls === 'RUNTIME_REPRODUCED'
  return {
    schema_version: CANONICAL_FINDING_SCHEMA,
    canonical_class: cls,
    quarantined,
    quarantine_reason: quarantineReason,
    finding_class: fc,
    semantic_basis: basis,
    source: traceM ? traceM[1] : fc === 'SAME_LINE_TAINT_SOURCE' ? 'same-line expression' : null,
    sink: sinkM ? sinkM[1] : f.rule_id ? String(f.rule_id) : null,
    dataflow_path: hops,
    sanitizer_state: confirmed || cls === 'STATIC_DATAFLOW_CANDIDATE' ? 'NO_EFFECTIVE_SANITIZER_ON_PATH' : cls === 'SANITIZED_FLOW' ? 'SANITIZED_FOR_CWE' : 'NOT_ANALYZED',
    reachability_state:
      cls === 'RUNTIME_REPRODUCED'
        ? 'RUNTIME_REPRODUCED'
        : cls === 'STATIC_VULNERABILITY_CONFIRMED'
        ? 'STATIC_PATH_CONFIRMED_NOT_RUNTIME_EXERCISED'
        : cls === 'STATIC_DATAFLOW_CANDIDATE'
        ? 'SAME_LINE_SOURCE_ONLY'
        : 'NOT_ESTABLISHED',
    confidence_basis: basis || 'NONE (quarantined)',
    evidence_id: typeof f.evidence_sha256 === 'string' ? f.evidence_sha256 : null,
    scanner_version: typeof f.scanner_version === 'string' ? f.scanner_version : null,
    category: f.category ?? null,
    cwe_id: f.cwe_id ?? null,
    rule_id: f.rule_id ?? null,
    severity: f.severity ?? null,
    file_path: f.file_path ?? null,
    line_number: typeof f.line_number === 'number' ? f.line_number : null,
    counts_as_confirmed: confirmed && !quarantined
  }
}

export interface CanonicalInventorySummary {
  total: number
  quarantined: number
  by_class: Record<string, number>
  secrets: number
  confirmed_static: number
  quarantine_reasons: Record<string, number>
}

export function summarizeCanonicalInventory(findings: CanonicalFinding[]): CanonicalInventorySummary {
  const by_class: Record<string, number> = {}
  const reasons: Record<string, number> = {}
  let quarantined = 0
  let secrets = 0
  let confirmed = 0
  for (const f of findings) {
    by_class[f.canonical_class] = (by_class[f.canonical_class] || 0) + 1
    if (f.quarantined) {
      quarantined++
      const r = f.quarantine_reason || 'UNKNOWN'
      reasons[r] = (reasons[r] || 0) + 1
    }
    if (f.category === 'SECRET_SCAN') secrets++
    if (f.counts_as_confirmed) confirmed++
  }
  return { total: findings.length, quarantined, by_class, secrets, confirmed_static: confirmed, quarantine_reasons: reasons }
}

// ---------------------------------------------------------------------------------------------------------
// Assurance component dispositions (release structure, TP228-P0-04)
// ---------------------------------------------------------------------------------------------------------
export interface AssuranceComponent {
  component: string
  disposition: string
  basis: string
}

export interface AssuranceInputs {
  isLimitedPassive: boolean
  reportConsistencyFailed: number
  blockingFailures: number
  staticFindingsTotal: number
  inventory: CanonicalInventorySummary
  evidenceIntegrityOk: boolean
  externalBenchmark: any | null
  activeEnginesExecuted: number
  activeEnginesRegistered: number
  hasValidExternalAttestation: boolean
  attestationRejected: boolean
  failedSemanticGates?: string[]
}

export const ACCEPTANCE_TARGETS = { recall: 0.7, precision: 0.8, specificity: 0.9, f1: 0.74, coverage: 0.8 } as const

export function computeAssuranceComponents(i: AssuranceInputs): AssuranceComponent[] {
  const out: AssuranceComponent[] = []
  out.push({
    component: 'HTTP/TLS report',
    disposition: i.blockingFailures > 0 || i.reportConsistencyFailed > 0 ? 'BLOCKED' : i.isLimitedPassive ? 'LIMITED_RELEASE' : 'RELEASE_ELIGIBLE',
    basis: `${i.reportConsistencyFailed} failed report-consistency gate(s); ${i.blockingFailures} blocking failure(s). Report-consistency gates verify document integrity, NOT detection accuracy.`
  })

  const hasStatic = i.staticFindingsTotal > 0
  out.push({
    component: 'SAST evidence integrity',
    disposition: !hasStatic ? 'NOT_APPLICABLE' : i.evidenceIntegrityOk ? 'SELF_VERIFIED' : 'FAILED',
    basis: hasStatic ? 'Per-finding file path, line, file SHA-256 and job linkage checked; self-verified only (no independent auditor).' : 'No static findings in this assessment.'
  })

  const sem = i.inventory
  const failedSemGates = (i.failedSemanticGates || []).filter(Boolean)
  const semValidationFailed = sem.quarantined > 0 || failedSemGates.length > 0
  out.push({
    component: 'SAST semantic validation',
    disposition: !hasStatic ? 'NOT_APPLICABLE' : !semValidationFailed ? 'PASSED' : 'FAILED',
    basis: hasStatic
      ? !semValidationFailed
        ? `All ${sem.total} static findings carry a canonical class and semantic basis (${Object.entries(sem.by_class).map(([k, v]) => `${k}=${v}`).join(', ')}).`
        : `${sem.quarantined}/${sem.total} findings QUARANTINED${failedSemGates.length ? `; failed mandatory semantic gate(s): ${failedSemGates.join(', ')}` : ' (missing finding_class/semantic_basis/advisory_ref)'}; invalid records are excluded from confirmed counts and must not be promoted.`
      : 'No static findings in this assessment.'
  })

  const eb = i.externalBenchmark
  const held = eb?.held_out_split?.aggregate
  const agg = eb?.aggregate_in_scope
  const use = held || agg
  let accuracy = 'NOT_EXERCISED'
  let accBasis = 'No independent external benchmark executed.'
  if (use && use.recall !== null && use.precision !== null) {
    const coverage = eb.in_scope_cases_evaluated / Math.max(1, eb.total_benchmark_cases)
    const meets = use.recall >= ACCEPTANCE_TARGETS.recall && use.precision >= ACCEPTANCE_TARGETS.precision && (use.specificity ?? 0) >= ACCEPTANCE_TARGETS.specificity && (use.f1 ?? 0) >= ACCEPTANCE_TARGETS.f1
    accuracy = !meets ? 'BELOW_ACCEPTANCE_THRESHOLD' : coverage >= ACCEPTANCE_TARGETS.coverage ? 'MEETS_MILESTONE_TARGETS' : 'MEETS_RECALL_PRECISION_TARGETS_COVERAGE_BELOW_TARGET'
    accBasis = `${held ? 'Held-out split' : 'All in-scope cases'} of ${eb.benchmark_name} v${eb.benchmark_version}: recall=${use.recall}, precision=${use.precision}, specificity=${use.specificity}, F1=${use.f1} (targets: recall>=${ACCEPTANCE_TARGETS.recall}, precision>=${ACCEPTANCE_TARGETS.precision}, specificity>=${ACCEPTANCE_TARGETS.specificity}, F1>=${ACCEPTANCE_TARGETS.f1}). Corpus coverage ${(coverage * 100).toFixed(1)}% of ${eb.total_benchmark_cases} cases (target >=${ACCEPTANCE_TARGETS.coverage * 100}%); single language; ${eb.out_of_scope_cases} cases in unimplemented CWE families.`
  }
  out.push({ component: 'SAST detection accuracy', disposition: accuracy, basis: accBasis })

  out.push({
    component: 'Active penetration testing',
    disposition: i.activeEnginesExecuted > 0 ? 'EXECUTED_ISOLATED_AUTHORIZED_LAB' : 'NOT_EXECUTED',
    basis: `${i.activeEnginesExecuted}/${i.activeEnginesRegistered} active engines executed.`
  })

  const overallInsufficient =
    !i.hasValidExternalAttestation ||
    semValidationFailed ||
    accuracy !== 'MEETS_MILESTONE_TARGETS' ||
    i.activeEnginesExecuted === 0
  out.push({
    component: 'Overall enterprise assurance',
    disposition: overallInsufficient ? 'INSUFFICIENT' : 'ELIGIBLE_FOR_REVIEW',
    basis: overallInsufficient
      ? 'Requires: zero quarantined findings, all mandatory semantic gates passing, benchmark targets met with >=80% corpus coverage, executed active testing, and independent attestation.'
      : 'All component preconditions satisfied; still subject to independent review.'
  })
  out.push({
    component: 'Independent attestation',
    disposition: i.hasValidExternalAttestation ? 'VERIFIED_EXTERNAL_ED25519' : i.attestationRejected ? 'REJECTED' : 'PENDING',
    basis: i.hasValidExternalAttestation ? 'Verified non-org Ed25519 co-signature on file.' : 'No verified independent co-signature (POST /api/evidence/attest).'
  })
  return out
}

/** Cross-section reconciliation: every gate/section must see the SAME unwrapped canonical inventory (TP228-P0-03). */
export function reconcileInventory(wrappedFindings: any[], routedFindingsCountSum: number) {
  const canonical = wrappedFindings.map((w) => canonicalizeFinding(w))
  const secretRaw = wrappedFindings.filter((w) => (w && w.finding ? w.finding : w)?.category === 'SECRET_SCAN').length
  const summary = summarizeCanonicalInventory(canonical)
  return {
    ok: routedFindingsCountSum === summary.total && secretRaw === summary.secrets,
    routed: routedFindingsCountSum,
    inventory: summary.total,
    secretRaw,
    secretCanonical: summary.secrets
  }
}
