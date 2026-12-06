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
import javaBenchmark from './javaBenchmarkResults.json' with { type: 'json' }
import javaBaseline from './javaBaselineResults.json' with { type: 'json' }
import wavsepJspBenchmark from './wavsepBenchmarkResults.json' with { type: 'json' }
import realWorldJavaEval from './realWorldJavaEval.json' with { type: 'json' }
import multiLangEval from './multiLangEvalResults.json' with { type: 'json' }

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
  'XTRIKE Intraprocedural & Cross-File Dataflow Engine (JS/TS AST, Python, PHP, Java/JSP, Go, C#, Rust, C/C++, Terraform/K8s IaC, Templates)'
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
    not_executed: ['CodeQL', 'Joern CPG', 'Semgrep', 'Tree-sitter'],
    scope: 'SQL string construction, OS command, format-string, LDAP/XPath/XXE and code-eval sinks across Python, JS/TS, PHP, Java/JSP, Go, C#, Rust and C/C++ with intraprocedural def-use, cross-file module/package/class/#include function summaries, dominating guard checks, and dead-branch suppression. Arbitrary heap-aliasing, reflection, and NoSQL/template injection remain out of scope.'
  },
  {
    category: 'Authentication', cwes: ['CWE-287', 'CWE-384', 'CWE-613', 'CWE-306'], staticDerived: true,
    not_executed: ['Semgrep', 'OWASP ZAP', 'TrePath EVE'],
    scope: 'Static: missing authentication on administrative/state-changing routes (decorator/in-handler heuristics; application-wide middleware NOT analyzed), JWT signature verification disabled / alg none, cookie Secure/HttpOnly flags, hard-coded secret keys, CSRF disabled/exempt. No runtime session testing, no MFA/session-fixation analysis.'
  },
  {
    category: 'Authorization', cwes: ['CWE-285', 'CWE-639', 'CWE-862', 'CWE-863'], staticDerived: true,
    not_executed: ['Cross-file Whole-Program Taint Engine', 'Semgrep', 'TrePath EVE'],
    scope: 'Static candidates only: object lookup by request-supplied key in handlers with no ownership/identity reference (IDOR/BOLA). Role/permission model correctness (BFLA) and multi-tenant isolation are NOT verified.'
  },
  {
    category: 'Browser security', cwes: ['CWE-79'], staticDerived: true,
    httpTls: ['TrePath Semantic HTTP (CSP / X-Frame-Options / nosniff header evaluation)'],
    not_executed: ['Semgrep', 'Playwright Chromium DOM Fuzzer'],
    scope: 'Static: innerHTML / outerHTML / document.write / render_template_string / dangerouslySetInnerHTML / JSP EL & out.println / Go template.HTML / C# Html.Raw / Razor @Html.Raw / EJS <%- / Vue v-html + <script> / ERB <%== / Handlebars {{{ }}} / Twig |raw with def-use propagation, sanitizer recognition, and sound branch-join checks (single-branch sanitize still flagged). DOM-clobbering is NOT implemented.'
  },
  {
    category: 'Server-side security', cwes: ['CWE-22', 'CWE-502'], staticDerived: true,
    not_executed: ['Semgrep'],
    scope: 'Path traversal (including dataflow paths to file APIs across Python/JS/Java/JSP/Go/C#/Rust/C++ and allowlist flag guards), unsafe deserialization (pickle / yaml.load / ObjectInputStream / .NET BinaryFormatter), C/C++ buffer overflow & UAF (CWE-120/CWE-416), SSRF (CWE-918), and XXE (CWE-611). Arbitrary heap-aliasing and dynamic reflection remain out of scope.'
  },
  {
    category: 'API security', cwes: ['CWE-200', 'CWE-284', 'CWE-770'], staticDerived: true,
    not_executed: ['Nuclei', 'OWASP ZAP', 'Playwright', 'TrePath EVE', 'Semgrep'],
    scope: 'Static: mass assignment (model constructors expanded from request mappings), CORS wildcard-with-credentials, SSRF, XXE, open redirect. No schema/OpenAPI conformance, rate-limit, or GraphQL-specific analysis; active API testing requires owner authorization and was not executed.'
  },
  {
    category: 'Cryptography', cwes: ['CWE-327', 'CWE-328', 'CWE-326', 'CWE-295'], staticDerived: true,
    httpTls: ['Raw-Wire TLS Auditor (ServerHello cipher selection; no completed authenticated handshakes)'],
    not_executed: ['OpenSSL Completed Handshake Verifier', 'Semgrep', 'XTRIKE Context Analyzer'],
    scope: 'Static: weak hashes (MD5/SHA-1), broken ciphers/ECB mode, non-cryptographic PRNG for security values, disabled TLS certificate verification (Python dataflow; JS/PHP/Java/Go line rules). TLS evidence is ServerHello cipher selection only; it does not prove completed authenticated handshakes. No key-length/IV-reuse/padding-oracle analysis.'
  },
  {
    category: 'Business logic', cwes: ['CWE-362', 'CWE-840', 'CWE-841'], staticDerived: true,
    not_executed: ['Interprocedural Control-Flow Analyzer', 'Semgrep'],
    scope: 'Heuristics only: client-supplied price/amount/total parameters (CWE-472) and check-then-use TOCTOU on file paths (CWE-367). Workflow/state-machine abuse, coupon/limit abuse, and shared-state races are NOT analyzed.'
  },
  {
    category: 'Secrets', cwes: ['CWE-798'], staticDerived: true,
    not_executed: ['Gitleaks', 'TruffleHog', 'Trivy', 'Semgrep'],
    scope: 'Credential-named identifier assigned a string literal plus provider-key format classification (AWS/GitHub/Stripe/Slack/JWT patterns). Excludes masked values, variables/bind placeholders (incl. SQL column references), environment reads and documented placeholder words; test/fixture paths are classified as fixture credentials; secret values are redacted in reported evidence. No entropy analysis or live verification.'
  },
  {
    category: 'Supply chain', cwes: ['CWE-1395', 'CWE-1104'], staticDerived: true,
    not_executed: ['Syft SBOM', 'Grype', 'Trivy'],
    scope: 'Manifests + lockfiles (package-lock.json, yarn.lock, poetry.lock, Pipfile.lock, composer.lock, Gemfile.lock, go.sum, Cargo.lock, requirements*.txt) resolved with transitive dependency graphs, CycloneDX 1.5 SBOM emission, local + live OSV.dev batch matching (fail-closed when OSV unreachable), and curated function-level SCA call-site reachability (`DIRECT_CALL_OBSERVED` / `DIRECT_IMPORT_OBSERVED` / `REACHABILITY_UNDETERMINED` / `DEV_BUILD_TOOL_EXPOSURE`); unpinned specs reported as CWE-1104.'
  },
  {
    category: 'Cloud security', cwes: ['CWE-250'], staticDerived: true,
    not_executed: ['Checkov', 'Trivy IaC', 'Semgrep IaC'],
    scope: 'Dockerfile/compose checks (USER root, privileged: true, :latest base), Terraform (.tf/.tfvars: public S3, open admin/DB ingress 0.0.0.0/0, wildcard IAM, unencrypted DB/TLS skip, hardcoded secrets), and Kubernetes YAML (apiVersion+kind docs: privileged/allowPrivilegeEscalation, runAsUser: 0, hostNetwork/PID/IPC/hostPath, dangerous capabilities, wildcard RBAC).'
  },
  {
    category: 'AI security', cwes: ['CWE-77'], staticDerived: true,
    not_executed: ['RULE-AI-077 AI Agent Tool Boundary Validator', 'Untrusted Content Policy Gate', 'CodeQL', 'Semgrep'],
    scope: 'Static: untrusted model output flowing into code/command/SQL/file sinks (insecure output handling), request data placed in the system prompt (prompt injection channel), model-controlled arguments of agent @tool functions reaching dangerous sinks, hard-coded provider API keys. Python only; no jailbreak/robustness testing, no RAG/data-poisoning analysis.'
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

export function getCapabilityMatrixSummary(opts?: {
  executedActiveEngines?: string[]
  externalRepoScannersExecuted?: string[]
}) {
  const execSet = new Set((opts?.executedActiveEngines || []).map((e) => e.toLowerCase()))
  const extSet = new Set((opts?.externalRepoScannersExecuted || []).map((e) => e.toLowerCase()))
  const activeKeywords: Array<[RegExp, string]> = [
    [/nmap/i, 'Nmap + NSE'],
    [/nuclei|httpx/i, 'Nuclei + httpx'],
    [/openvas|nasl/i, 'OpenVAS NASL'],
    [/zap/i, 'OWASP ZAP'],
    [/\beve\b/i, 'TrePath EVE']
  ]
  const activeLabelsRun = activeKeywords
    .filter(([rx]) => Array.from(execSet).some((s) => rx.test(s)))
    .map(([, label]) => label)

  const extKeywords: Array<[RegExp, string]> = [
    [/semgrep/i, 'Semgrep'],
    [/gitleaks/i, 'Gitleaks'],
    [/checkov/i, 'Checkov'],
    [/trivy/i, 'Trivy']
  ]
  const extLabelsRun = extKeywords
    .filter(([rx]) => Array.from(extSet).some((s) => rx.test(s)))
    .map(([, label]) => label)

  const allExecutedLabels = [...activeLabelsRun, ...extLabelsRun]

  const categories = SECURITY_CAPABILITY_MATRIX.map((entry) => {
    if (allExecutedLabels.length === 0) return entry
    const moved = entry.not_executed_by_production_scan.filter((n) =>
      allExecutedLabels.some((lbl) => n.toLowerCase().includes(lbl.split(' ')[0].toLowerCase()))
    )
    if (moved.length === 0 && entry.category !== 'Infrastructure') return entry
    const remainingNotExec = entry.not_executed_by_production_scan.filter((n) => !moved.includes(n))
    const mergedEngines = Array.from(new Set([...entry.engines, ...moved]))
    let updatedNotes = entry.notes.replace(/\s*Not executed by the production scan:[^.]*\./i, '')
    if (entry.category === 'Infrastructure' && activeLabelsRun.length > 0) {
      updatedNotes = `HTTP/TLS evaluation + authorized isolated active sandbox scanners (${activeLabelsRun.join(', ')}) executed in this assessment; no external unauthenticated target scanning performed without owner authorization.`
    } else if (entry.category === 'API security' && activeLabelsRun.length > 0) {
      updatedNotes = updatedNotes.replace(/active API testing requires owner authorization and was not executed\./i, `active API probes executed inside authorized isolated sandbox (${moved.join(', ')}).`)
    }
    if (remainingNotExec.length > 0) {
      updatedNotes += ` Not executed by the production scan: ${remainingNotExec.join(', ')}.`
    }
    return {
      ...entry,
      engines: mergedEngines,
      not_executed_by_production_scan: remainingNotExec,
      notes: updatedNotes
    }
  })

  return {
    version: CAPABILITY_MATRIX_VERSION,
    total_categories: categories.length,
    supported_count: categories.filter((c) => c.support_level === 'SUPPORTED').length,
    partially_supported_count: categories.filter((c) => c.support_level === 'PARTIALLY_SUPPORTED').length,
    unsupported_count: categories.filter((c) => c.support_level === 'UNSUPPORTED').length,
    benchmark_verified_count: categories.filter((c) => c.verified_by_benchmark).length,
    ground_truth: {
      source: 'scripts/ground-truth.ts executed against production analyzeFileContent()',
      engine_source_sha256: groundTruth.engine_source_sha256,
      case_count: groundTruth.case_count,
      totals: groundTruth.totals,
      independence: 'NOT_INDEPENDENT_hand_written_line_level_fixtures'
    },
    external_benchmark: externalBenchmark,
    external_benchmark_java: javaBenchmark,
    external_benchmark_java_baseline: javaBaseline,
    external_benchmark_wavsep_jsp: wavsepJspBenchmark,
    real_world_java_evaluation: realWorldJavaEval,
    multi_language_evaluation: multiLangEval,
    categories
  }
}
