/**
 * TrePath + XTRIKE versioned 13-category detection capability matrix (TrePath 2.28.0).
 *
 * HONESTY CONTRACT
 *  - Counts (TP/TN/FP/FN) are NOT typed in here. For categories the production static scanner implements they are
 *    read from `groundTruthResults.json`, which is produced by `scripts/ground-truth.ts` by executing the exact
 *    production `analyzeFileContent()` against the cases in `groundTruthSuite.ts`. `scripts/ground-truth.ts`
 *    fails if that file is stale relative to the scanner source (engine_source_sha256).
 *  - `engines` lists only engines the production scan actually executes for that category.
 *    Everything else is `not_executed_by_production_scan`.
 *  - Static support stays `PARTIALLY_SUPPORTED`: while single-file intraprocedural & interprocedural dataflow +
 *    guard dominance is now implemented (`dataflowEngine.ts`), whole-program cross-file taint and SMT solver
 *    reasoning remain out of scope, as reflected honestly in `externalBenchmarkResults.json`.
 *  - `verified_by_benchmark` is true only when the category has >=1 executed positive AND >=1 executed negative
 *    case with zero false positives and zero false negatives in the regression ground-truth suite.
 *  - Independent recall/precision/specificity on unseen code is reported separately via
 *    `externalBenchmarkResults.json` (OWASP-Benchmark/BenchmarkPython v0.1).
 */
import groundTruth from './groundTruthResults.json' with { type: 'json' }
import externalBenchmark from './externalBenchmarkResults.json' with { type: 'json' }

export type CapabilitySupportLevel = 'SUPPORTED' | 'PARTIALLY_SUPPORTED' | 'UNSUPPORTED'

export type CapabilityEvidenceBasis =
  | 'PRODUCTION_STATIC_GROUND_TRUTH_EXECUTED'
  | 'HTTP_TLS_ENGINE_EXECUTES_NO_GROUND_TRUTH_SUITE'
  | 'NOT_IMPLEMENTED_IN_PRODUCTION_SCAN'

export interface SecurityCapabilityEntry {
  category:
    | 'Injection'
    | 'Authentication'
    | 'Authorization'
    | 'Browser security'
    | 'Server-side security'
    | 'API security'
    | 'Cryptography'
    | 'Business logic'
    | 'Secrets'
    | 'Supply chain'
    | 'Cloud security'
    | 'AI security'
    | 'Infrastructure'
  cwes: string[]
  support_level: CapabilitySupportLevel
  /** Engines the production scan actually executes for this category. */
  engines: string[]
  /** Engines listed in earlier matrices that the production scan does NOT run for this category. */
  not_executed_by_production_scan: string[]
  /** Executed positive / negative cases (tp+fn / tn+fp). */
  demonstrated_positive_cases: number
  demonstrated_negative_cases: number
  false_positives: number
  false_negatives: number
  verified_by_benchmark: boolean
  evidence_basis: CapabilityEvidenceBasis
  notes: string
}

export const CAPABILITY_MATRIX_VERSION = '2026.12.3-xtrike-trepath-v10-dataflow-external-bench'

const STATIC_ENGINES = [
  'XTRIKE line-level rules + same-line semantic layer',
  'TypeScript Compiler AST (typescript-estree, JS/TS)',
  'XTRIKE Single-File Intraprocedural/Interprocedural Dataflow & Guard-Dominance Engine (JS/TS AST + Python/PHP structured)'
]

type Tally = { tp: number; tn: number; fp: number; fn: number }
const tally = (cat: string): Tally | undefined => (groundTruth.by_category as Record<string, Tally>)[cat]

interface Spec {
  category: SecurityCapabilityEntry['category']
  cwes: string[]
  /** Category implemented by the production static scanner (ground truth executed). */
  staticDerived: boolean
  /** Executed outside the static scan (HTTP/TLS engines) but without a ground-truth suite in this repo. */
  httpTls?: string[]
  not_executed: string[]
  scope: string
}

const SPECS: Spec[] = [
  {
    category: 'Injection', cwes: ['CWE-89', 'CWE-78', 'CWE-94', 'CWE-676'], staticDerived: true,
    not_executed: ['Cross-file Whole-Program Alias Engine', 'CodeQL', 'Joern CPG', 'Semgrep', 'Tree-sitter'],
    scope: 'SQL string construction, OS command and code-eval sinks with single-file intraprocedural def-use, single-file interprocedural function summaries, dominating guard checks, and dead-branch suppression. Whole-program cross-file call graphs and LDAP/XPath/template/NoSQL injection remain out of scope.'
  },
  {
    category: 'Authentication', cwes: ['CWE-287', 'CWE-384', 'CWE-613', 'CWE-306'], staticDerived: false,
    not_executed: ['Semgrep', 'OWASP ZAP', 'TrePath EVE'],
    scope: 'No authentication rules in the production static scan.'
  },
  {
    category: 'Authorization', cwes: ['CWE-285', 'CWE-639', 'CWE-862', 'CWE-863'], staticDerived: false,
    not_executed: ['Cross-file Whole-Program Taint Engine', 'Semgrep', 'TrePath EVE'],
    scope: 'No authorization (IDOR/BOLA/BFLA) rules in the production static scan.'
  },
  {
    category: 'Browser security', cwes: ['CWE-79'], staticDerived: true,
    httpTls: ['TrePath Semantic HTTP (CSP / X-Frame-Options / nosniff header evaluation)'],
    not_executed: ['Semgrep', 'Playwright Chromium DOM Fuzzer'],
    scope: 'Static: innerHTML / outerHTML / document.write / render_template_string / dangerouslySetInnerHTML with def-use propagation, sanitizer recognition, and sound branch-join checks (single-branch sanitize still flagged). CSRF and DOM-clobbering are NOT implemented.'
  },
  {
    category: 'Server-side security', cwes: ['CWE-22', 'CWE-502'], staticDerived: true,
    not_executed: ['Cross-file Whole-Program Taint Engine', 'Semgrep'],
    scope: 'Path traversal (including dataflow paths to file APIs) and unsafe deserialization (pickle / yaml.load without safe loader / ObjectInputStream). Arbitrary heap-aliasing, SSRF, and XXE are NOT implemented.'
  },
  {
    category: 'API security', cwes: ['CWE-200', 'CWE-284', 'CWE-770'], staticDerived: false,
    not_executed: ['Nuclei', 'OWASP ZAP', 'Playwright', 'TrePath EVE', 'Semgrep'],
    scope: 'No API-security rules in the production static scan; active API testing requires owner authorization and was not executed.'
  },
  {
    category: 'Cryptography', cwes: ['CWE-327', 'CWE-328', 'CWE-326', 'CWE-295'], staticDerived: false,
    httpTls: ['Raw-Wire TLS Auditor (ServerHello cipher selection; no completed authenticated handshakes)'],
    not_executed: ['OpenSSL Completed Handshake Verifier', 'Semgrep', 'XTRIKE Context Analyzer'],
    scope: 'The production static scanner has NO cryptographic-API rules (weak hash/cipher/PRNG). TLS evidence is ServerHello cipher selection only; it does not prove completed authenticated handshakes.'
  },
  {
    category: 'Business logic', cwes: ['CWE-362', 'CWE-840', 'CWE-841'], staticDerived: false,
    not_executed: ['Interprocedural Control-Flow Analyzer', 'Semgrep'],
    scope: 'No business-logic or race-condition analysis in the production scan.'
  },
  {
    category: 'Secrets', cwes: ['CWE-798'], staticDerived: true,
    not_executed: ['Gitleaks', 'TruffleHog', 'Trivy', 'Semgrep'],
    scope: 'Credential-named identifier assigned a string literal. Excludes masked values, variables/bind placeholders (incl. SQL column references), environment reads and documented placeholder words; test/fixture paths are classified as fixture credentials; secret values are redacted in reported evidence. No entropy analysis, no provider-format validation, no live verification.'
  },
  {
    category: 'Supply chain', cwes: ['CWE-1395', 'CWE-1104'], staticDerived: true,
    not_executed: ['OSV-Scanner', 'Live OSV.dev Batch API', 'Syft SBOM', 'Grype', 'Trivy'],
    scope: 'package.json / requirements.txt checked against a SMALL table of advisories with verified affected ranges (npm: lodash, express, jsonwebtoken, ejs; PyPI: flask, pyyaml, werkzeug, jinja2); unpinned specs are reported as policy observations (CWE-1104), not vulnerabilities; Maven reports a version-branch heuristic as a policy observation only. No lockfile resolution, no transitive graph, no SBOM, no reachability.'
  },
  {
    category: 'Cloud security', cwes: ['CWE-250'], staticDerived: true,
    not_executed: ['Checkov', 'Trivy IaC', 'Semgrep IaC'],
    scope: 'Dockerfile/compose line checks only (USER root, privileged: true, :latest base). Terraform, Kubernetes manifests and cloud IAM are NOT analyzed.'
  },
  {
    category: 'AI security', cwes: ['CWE-77'], staticDerived: false,
    not_executed: ['RULE-AI-077 AI Agent Tool Boundary Validator', 'Untrusted Content Policy Gate', 'CodeQL', 'Semgrep'],
    scope: 'No AI-security rules in the TrePath production static scan (the XTRIKE SAST platform has its own, separate implementation that this scan does not invoke).'
  },
  {
    category: 'Infrastructure', cwes: ['CWE-16', 'CWE-200', 'CWE-215', 'CWE-693'], staticDerived: false,
    httpTls: ['TrePath Semantic HTTP', 'Raw-Wire TLS Auditor'],
    not_executed: ['Nmap + NSE', 'Nuclei + httpx', 'OpenVAS NASL'],
    scope: 'Passive HTTP/TLS control evaluation executes in production assessments. Nmap/Nuclei/OpenVAS/ZAP require signed owner authorization and were not executed; no ground-truth suite for the HTTP/TLS engines exists in this repository.'
  }
]

function build(spec: Spec): SecurityCapabilityEntry {
  const t = spec.staticDerived ? tally(spec.category) : undefined
  const positives = t ? t.tp + t.fn : 0
  const negatives = t ? t.tn + t.fp : 0
  const clean = !!t && positives > 0 && negatives > 0 && t.fp === 0 && t.fn === 0
  const engines = [...(spec.staticDerived ? STATIC_ENGINES : []), ...(spec.httpTls ?? [])]
  const support: CapabilitySupportLevel =
    (spec.staticDerived && clean) ? 'PARTIALLY_SUPPORTED' : engines.length > 0 ? 'PARTIALLY_SUPPORTED' : 'UNSUPPORTED'
  const evidence: CapabilityEvidenceBasis = spec.staticDerived
    ? 'PRODUCTION_STATIC_GROUND_TRUTH_EXECUTED'
    : engines.length > 0
      ? 'HTTP_TLS_ENGINE_EXECUTES_NO_GROUND_TRUTH_SUITE'
      : 'NOT_IMPLEMENTED_IN_PRODUCTION_SCAN'
  const notExec = spec.not_executed.length
    ? ` Not executed by the production scan: ${spec.not_executed.join(', ')}.`
    : ''
  return {
    category: spec.category,
    cwes: spec.cwes,
    support_level: support,
    engines,
    not_executed_by_production_scan: spec.not_executed,
    demonstrated_positive_cases: positives,
    demonstrated_negative_cases: negatives,
    false_positives: t?.fp ?? 0,
    false_negatives: t?.fn ?? 0,
    verified_by_benchmark: clean,
    evidence_basis: evidence,
    notes: `${spec.scope}${notExec}`
  }
}

export const SECURITY_CAPABILITY_MATRIX: readonly SecurityCapabilityEntry[] = SPECS.map(build)

export function getCapabilityMatrixSummary() {
  return {
    version: CAPABILITY_MATRIX_VERSION,
    total_categories: SECURITY_CAPABILITY_MATRIX.length,
    supported_count: SECURITY_CAPABILITY_MATRIX.filter((c) => c.support_level === 'SUPPORTED').length,
    partially_supported_count: SECURITY_CAPABILITY_MATRIX.filter((c) => c.support_level === 'PARTIALLY_SUPPORTED').length,
    unsupported_count: SECURITY_CAPABILITY_MATRIX.filter((c) => c.support_level === 'UNSUPPORTED').length,
    benchmark_verified_count: SECURITY_CAPABILITY_MATRIX.filter((c) => c.verified_by_benchmark).length,
    ground_truth: {
      source: 'scripts/ground-truth.ts executed against production analyzeFileContent()',
      engine_source_sha256: groundTruth.engine_source_sha256,
      case_count: groundTruth.case_count,
      totals: groundTruth.totals,
      independence: 'NOT_INDEPENDENT_hand_written_line_level_fixtures'
    },
    external_benchmark: externalBenchmark,
    categories: SECURITY_CAPABILITY_MATRIX
  }
}
