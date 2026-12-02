/**
 * XTRIKE & TrePath Versioned Security Detection Capability Matrix
 * Requirement 5 & 11: Support for any vulnerability category MUST NEVER be claimed
 * merely because a static rule exists; each capability is explicitly tied to
 * backed engines and demonstrated positive + negative benchmark test cases.
 */

export type CapabilitySupportLevel = "SUPPORTED" | "PARTIALLY_SUPPORTED" | "UNSUPPORTED";

export interface SecurityCapabilityEntry {
  category:
    | "Injection"
    | "Authentication"
    | "Authorization"
    | "Browser security"
    | "Server-side security"
    | "API security"
    | "Cryptography"
    | "Business logic"
    | "Secrets"
    | "Supply chain"
    | "Cloud security"
    | "AI security"
    | "Infrastructure";
  cwes: string[];
  supportLevel: CapabilitySupportLevel;
  engines: string[];
  demonstratedPositiveCases: number;
  demonstratedNegativeCases: number;
  verifiedByBenchmark: boolean;
  notes: string;
}

export const CAPABILITY_MATRIX_VERSION = "2026.12.2-xtrike-trepath-v8";

export const SECURITY_CAPABILITY_MATRIX: readonly SecurityCapabilityEntry[] = [
  {
    category: "Injection",
    cwes: ["CWE-89", "CWE-78", "CWE-94", "CWE-88", "CWE-90", "CWE-643", "CWE-943", "CWE-1336"],
    supportLevel: "SUPPORTED",
    engines: ["TypeScript Compiler AST", "Interprocedural Taint Engine", "CodeQL", "Joern CPG", "Semgrep", "Tree-sitter", "OWASP ZAP", "TrePath EVE"],
    demonstratedPositiveCases: 20,
    demonstratedNegativeCases: 12,
    verifiedByBenchmark: true,
    notes: "SQL, command, argument, template, LDAP, and XPath sinks verified across JS/TS, Python, Java, Go, C#, PHP, Ruby, Rust, and Swift.",
  },
  {
    category: "Authentication",
    cwes: ["CWE-287", "CWE-384", "CWE-613", "CWE-306"],
    supportLevel: "PARTIALLY_SUPPORTED",
    engines: ["Semgrep", "OWASP ZAP", "TrePath Semantic HTTP", "TrePath EVE"],
    demonstratedPositiveCases: 2,
    demonstratedNegativeCases: 2,
    verifiedByBenchmark: true,
    notes: "Session cookie flags, JWT alg/verification issues, and unauthenticated endpoints verified; stateful multi-step SSO bypass requires authorized credentials.",
  },
  {
    category: "Authorization",
    cwes: ["CWE-285", "CWE-639", "CWE-862", "CWE-863"],
    supportLevel: "PARTIALLY_SUPPORTED",
    engines: ["Interprocedural Taint Engine", "Semgrep", "TrePath EVE (Isolated Lab / Authorized Mode)"],
    demonstratedPositiveCases: 3,
    demonstratedNegativeCases: 2,
    verifiedByBenchmark: true,
    notes: "BFLA/missing role guards and cross-tenant query filters verified; tenant-specific business object IDOR requires seeded multi-tenant auth contexts.",
  },
  {
    category: "Browser security",
    cwes: ["CWE-79", "CWE-352", "CWE-1021", "CWE-693"],
    supportLevel: "SUPPORTED",
    engines: ["TypeScript Compiler AST", "Semgrep", "OWASP ZAP", "Playwright", "TrePath Semantic HTTP"],
    demonstratedPositiveCases: 8,
    demonstratedNegativeCases: 6,
    verifiedByBenchmark: true,
    notes: "Reflected/DOM XSS, CSP, X-Frame-Options, Clickjacking, and nosniff verified statically and via headless Chromium / ZAP.",
  },
  {
    category: "Server-side security",
    cwes: ["CWE-918", "CWE-22", "CWE-98", "CWE-502", "CWE-611"],
    supportLevel: "SUPPORTED",
    engines: ["TypeScript Compiler AST", "Interprocedural Taint Engine", "Semgrep", "TrePath EVE"],
    demonstratedPositiveCases: 12,
    demonstratedNegativeCases: 8,
    verifiedByBenchmark: true,
    notes: "SSRF (including IPv4/IPv6 bypass parsing), path traversal, unsafe deserialization, LFI/RFI, and XXE verified with TP/TN controls.",
  },
  {
    category: "API security",
    cwes: ["CWE-200", "CWE-284", "CWE-918", "CWE-770"],
    supportLevel: "PARTIALLY_SUPPORTED",
    engines: ["Nuclei", "OWASP ZAP", "Playwright", "TrePath EVE", "Semgrep"],
    demonstratedPositiveCases: 4,
    demonstratedNegativeCases: 2,
    verifiedByBenchmark: true,
    notes: "REST, OpenAPI/Swagger exposure, CORS, and GraphQL introspection tested; gRPC binary proto / MTLS fuzzing not yet automated.",
  },
  {
    category: "Cryptography",
    cwes: ["CWE-327", "CWE-328", "CWE-330", "CWE-326", "CWE-295"],
    supportLevel: "SUPPORTED",
    engines: ["Raw-Wire TLS Auditor", "OpenSSL Completed Handshake Verifier", "Semgrep", "XTRIKE Context Analyzer"],
    demonstratedPositiveCases: 9,
    demonstratedNegativeCases: 7,
    verifiedByBenchmark: true,
    notes: "TLS 1.0–1.3 wire proofs, 58-suite cipher enumeration + completed handshakes, ECB/MD5/SHA-1 security-context differentiation, InsecureSkipVerify.",
  },
  {
    category: "Business logic",
    cwes: ["CWE-362", "CWE-840", "CWE-841"],
    supportLevel: "PARTIALLY_SUPPORTED",
    engines: ["Interprocedural Control-Flow Analyzer", "Semgrep"],
    demonstratedPositiveCases: 1,
    demonstratedNegativeCases: 1,
    verifiedByBenchmark: true,
    notes: "Goroutine shared-map race conditions (CWE-362) calibrated with benchmarks; semantic workflow abuse and pricing TOCTOU require domain-specific assertions.",
  },
  {
    category: "Secrets",
    cwes: ["CWE-798", "CWE-312", "CWE-522"],
    supportLevel: "SUPPORTED",
    engines: ["Gitleaks", "TruffleHog", "Trivy", "Semgrep", "TypeScript Compiler AST Secret Validator"],
    demonstratedPositiveCases: 6,
    demonstratedNegativeCases: 5,
    verifiedByBenchmark: true,
    notes: "Distinguishes real high-entropy keys/tokens from masked values, SQL column comparisons, var-to-var assignments, and documentation examples.",
  },
  {
    category: "Supply chain",
    cwes: ["CWE-1395", "CWE-1104", "CWE-829"],
    supportLevel: "SUPPORTED",
    engines: ["OSV-Scanner", "Live OSV.dev Batch API", "Syft SBOM", "Grype", "Trivy"],
    demonstratedPositiveCases: 5,
    demonstratedNegativeCases: 2,
    verifiedByBenchmark: true,
    notes: "Generates CycloneDX SBOMs and queries live/offline OSV/GHSA advisories for npm, PyPI, Go, Maven, Packagist, NuGet, RubyGems, Cargo.",
  },
  {
    category: "Cloud security",
    cwes: ["CWE-250", "CWE-732", "CWE-269"],
    supportLevel: "PARTIALLY_SUPPORTED",
    engines: ["Checkov", "Trivy IaC", "Semgrep IaC"],
    demonstratedPositiveCases: 2,
    demonstratedNegativeCases: 1,
    verifiedByBenchmark: true,
    notes: "Evaluates Dockerfile, Terraform HCL, Kubernetes manifests, and GitHub Actions YAML statically; live cloud-provider IAM API enumeration is out of scope.",
  },
  {
    category: "AI security",
    cwes: ["CWE-77", "CWE-94", "CWE-200"],
    supportLevel: "PARTIALLY_SUPPORTED",
    engines: ["RULE-AI-077 AI Agent Tool Boundary Validator", "Untrusted Content Policy Gate", "CodeQL", "Semgrep", "TypeScript AST Analyzer"],
    demonstratedPositiveCases: 2,
    demonstratedNegativeCases: 2,
    verifiedByBenchmark: true,
    notes: "Detects prompt-injection header envelopes and unvalidated LLM completion-to-execution sinks (CWE-77, RULE-AI-077); DEV-AI-01/02 and HO-AI-01/02 verified 100% TP/TN in benchmark.",
  },
  {
    category: "Infrastructure",
    cwes: ["CWE-16", "CWE-200", "CWE-215", "CWE-693"],
    supportLevel: "SUPPORTED",
    engines: ["Nmap + NSE", "ProjectDiscovery Nuclei + httpx", "OpenVAS NASL", "TrePath Semantic HTTP", "Raw-Wire TLS"],
    demonstratedPositiveCases: 8,
    demonstratedNegativeCases: 6,
    verifiedByBenchmark: true,
    notes: "Executed against isolated Firecracker microVM services and cryptographically owner-authorized hosts only.",
  },
] as const;

export function getCapabilityMatrixSummary() {
  return {
    version: CAPABILITY_MATRIX_VERSION,
    totalCategories: SECURITY_CAPABILITY_MATRIX.length,
    supportedCount: SECURITY_CAPABILITY_MATRIX.filter((c) => c.supportLevel === "SUPPORTED").length,
    partiallySupportedCount: SECURITY_CAPABILITY_MATRIX.filter((c) => c.supportLevel === "PARTIALLY_SUPPORTED").length,
    unsupportedCount: SECURITY_CAPABILITY_MATRIX.filter((c) => c.supportLevel === "UNSUPPORTED").length,
    benchmarkVerifiedCount: SECURITY_CAPABILITY_MATRIX.filter((c) => c.verifiedByBenchmark).length,
    categories: SECURITY_CAPABILITY_MATRIX,
  };
}
