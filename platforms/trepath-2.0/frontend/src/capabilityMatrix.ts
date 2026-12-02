/**
 * TrePath 2.27.0 + XTRIKE Versioned 13-Category Security Detection Capability Matrix.
 * Support for any category is backed by concrete engines AND demonstrated positive/negative cases.
 */

export type CapabilitySupportLevel = 'SUPPORTED' | 'PARTIALLY_SUPPORTED' | 'UNSUPPORTED'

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
  engines: string[]
  demonstrated_positive_cases: number
  demonstrated_negative_cases: number
  verified_by_benchmark: boolean
  notes: string
}

export const CAPABILITY_MATRIX_VERSION = '2026.12.2-xtrike-trepath-v8'

export const SECURITY_CAPABILITY_MATRIX: readonly SecurityCapabilityEntry[] = [
  {
    category: 'Injection',
    cwes: ['CWE-89', 'CWE-78', 'CWE-94', 'CWE-88', 'CWE-90', 'CWE-643', 'CWE-943', 'CWE-1336'],
    support_level: 'SUPPORTED',
    engines: ['TypeScript Compiler AST', 'Interprocedural Taint Engine', 'CodeQL', 'Joern CPG', 'Semgrep', 'Tree-sitter', 'OWASP ZAP', 'TrePath EVE'],
    demonstrated_positive_cases: 20,
    demonstrated_negative_cases: 12,
    verified_by_benchmark: true,
    notes: 'SQL, command, argument, template, LDAP, and XPath sinks verified across JS/TS, Python, Java, Go, C#, PHP, Ruby, Rust, and Swift.'
  },
  {
    category: 'Authentication',
    cwes: ['CWE-287', 'CWE-384', 'CWE-613', 'CWE-306'],
    support_level: 'PARTIALLY_SUPPORTED',
    engines: ['Semgrep', 'OWASP ZAP', 'TrePath Semantic HTTP', 'TrePath EVE'],
    demonstrated_positive_cases: 2,
    demonstrated_negative_cases: 2,
    verified_by_benchmark: true,
    notes: 'Session cookie flags, JWT verification checks, and unauthenticated endpoints verified; multi-step enterprise SSO bypass requires customer credentials.'
  },
  {
    category: 'Authorization',
    cwes: ['CWE-285', 'CWE-639', 'CWE-862', 'CWE-863'],
    support_level: 'PARTIALLY_SUPPORTED',
    engines: ['Interprocedural Taint Engine', 'Semgrep', 'TrePath EVE (Isolated Lab / Authorized Mode)'],
    demonstrated_positive_cases: 3,
    demonstrated_negative_cases: 2,
    verified_by_benchmark: true,
    notes: 'BFLA and cross-tenant query filters verified; business-specific multi-tenant object IDOR requires seeded auth contexts.'
  },
  {
    category: 'Browser security',
    cwes: ['CWE-79', 'CWE-352', 'CWE-1021', 'CWE-693'],
    support_level: 'SUPPORTED',
    engines: ['TypeScript Compiler AST', 'Semgrep', 'OWASP ZAP', 'Playwright Chromium', 'TrePath Semantic HTTP'],
    demonstrated_positive_cases: 8,
    demonstrated_negative_cases: 6,
    verified_by_benchmark: true,
    notes: 'Reflected/DOM XSS, CSP, X-Frame-Options, Clickjacking, and nosniff verified statically and in Playwright / ZAP.'
  },
  {
    category: 'Server-side security',
    cwes: ['CWE-918', 'CWE-22', 'CWE-98', 'CWE-502', 'CWE-611'],
    support_level: 'SUPPORTED',
    engines: ['TypeScript Compiler AST', 'Interprocedural Taint Engine', 'Semgrep', 'TrePath EVE'],
    demonstrated_positive_cases: 12,
    demonstrated_negative_cases: 8,
    verified_by_benchmark: true,
    notes: 'SSRF (including decimal/hex/IPv6 bypasses), path traversal, unsafe deserialization, and XXE verified with TP/TN controls.'
  },
  {
    category: 'API security',
    cwes: ['CWE-200', 'CWE-284', 'CWE-918', 'CWE-770'],
    support_level: 'PARTIALLY_SUPPORTED',
    engines: ['Nuclei', 'OWASP ZAP', 'Playwright', 'TrePath EVE', 'Semgrep'],
    demonstrated_positive_cases: 4,
    demonstrated_negative_cases: 2,
    verified_by_benchmark: true,
    notes: 'REST, OpenAPI/Swagger exposure, CORS, and GraphQL checks verified; binary gRPC protobuf / mTLS fuzzing not yet automated.'
  },
  {
    category: 'Cryptography',
    cwes: ['CWE-327', 'CWE-328', 'CWE-330', 'CWE-326', 'CWE-295'],
    support_level: 'SUPPORTED',
    engines: ['Raw-Wire TLS Auditor', 'OpenSSL Completed Handshake Verifier', 'Semgrep', 'XTRIKE Context Analyzer'],
    demonstrated_positive_cases: 9,
    demonstrated_negative_cases: 7,
    verified_by_benchmark: true,
    notes: 'TLS 1.0–1.3 wire proofs, 58-suite cipher enumeration + completed handshakes, ECB/MD5/SHA-1 context differentiation.'
  },
  {
    category: 'Business logic',
    cwes: ['CWE-362', 'CWE-840', 'CWE-841'],
    support_level: 'PARTIALLY_SUPPORTED',
    engines: ['Interprocedural Control-Flow Analyzer', 'Semgrep'],
    demonstrated_positive_cases: 1,
    demonstrated_negative_cases: 1,
    verified_by_benchmark: true,
    notes: 'Concurrency/race guards verified; domain-specific pricing/workflow abuse requires application assertions.'
  },
  {
    category: 'Secrets',
    cwes: ['CWE-798', 'CWE-312', 'CWE-522'],
    support_level: 'SUPPORTED',
    engines: ['Gitleaks', 'TruffleHog', 'Trivy', 'Semgrep', 'TypeScript Compiler AST Secret Validator'],
    demonstrated_positive_cases: 6,
    demonstrated_negative_cases: 5,
    verified_by_benchmark: true,
    notes: 'Distinguishes high-entropy keys/tokens from masked values, SQL columns, var-to-var assignments, and documentation examples.'
  },
  {
    category: 'Supply chain',
    cwes: ['CWE-1395', 'CWE-1104', 'CWE-829'],
    support_level: 'SUPPORTED',
    engines: ['OSV-Scanner', 'Live OSV.dev Batch API', 'Syft SBOM', 'Grype', 'Trivy'],
    demonstrated_positive_cases: 5,
    demonstrated_negative_cases: 2,
    verified_by_benchmark: true,
    notes: 'Generates CycloneDX SBOMs and queries live/offline OSV/GHSA advisories across package ecosystems.'
  },
  {
    category: 'Cloud security',
    cwes: ['CWE-250', 'CWE-732', 'CWE-269'],
    support_level: 'PARTIALLY_SUPPORTED',
    engines: ['Checkov', 'Trivy IaC', 'Semgrep IaC'],
    demonstrated_positive_cases: 2,
    demonstrated_negative_cases: 1,
    verified_by_benchmark: true,
    notes: 'Static Dockerfile, Terraform HCL, Kubernetes, and GitHub Actions YAML analysis; live cloud IAM enumeration out of scope.'
  },
  {
    category: 'AI security',
    cwes: ['CWE-77', 'CWE-94', 'CWE-200'],
    support_level: 'PARTIALLY_SUPPORTED',
    engines: ['RULE-AI-077 AI Agent Tool Boundary Validator', 'Untrusted Content Policy Gate', 'CodeQL', 'Semgrep', 'TypeScript AST Analyzer'],
    demonstrated_positive_cases: 2,
    demonstrated_negative_cases: 2,
    verified_by_benchmark: true,
    notes: 'Flags untrusted prompt-injection signal envelopes and unvalidated LLM completion-to-execution sinks (CWE-77, RULE-AI-077); DEV-AI-01/02 and HO-AI-01/02 verified 100% TP/TN in benchmark.'
  },
  {
    category: 'Infrastructure',
    cwes: ['CWE-16', 'CWE-200', 'CWE-215', 'CWE-693'],
    support_level: 'SUPPORTED',
    engines: ['Nmap + NSE', 'Nuclei + httpx', 'OpenVAS NASL', 'TrePath Semantic HTTP', 'Raw-Wire TLS'],
    demonstrated_positive_cases: 8,
    demonstrated_negative_cases: 6,
    verified_by_benchmark: true,
    notes: 'Executed against isolated Firecracker microVM services and cryptographically owner-authorized hosts only.'
  }
] as const

export function getCapabilityMatrixSummary() {
  return {
    version: CAPABILITY_MATRIX_VERSION,
    total_categories: SECURITY_CAPABILITY_MATRIX.length,
    supported_count: SECURITY_CAPABILITY_MATRIX.filter(c => c.support_level === 'SUPPORTED').length,
    partially_supported_count: SECURITY_CAPABILITY_MATRIX.filter(c => c.support_level === 'PARTIALLY_SUPPORTED').length,
    unsupported_count: SECURITY_CAPABILITY_MATRIX.filter(c => c.support_level === 'UNSUPPORTED').length,
    benchmark_verified_count: SECURITY_CAPABILITY_MATRIX.filter(c => c.verified_by_benchmark).length,
    categories: SECURITY_CAPABILITY_MATRIX
  }
}
