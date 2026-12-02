/**
 * Granular Code Role Classifier (XTRIKE v6.3.0 — P0-06) & Per-Sink #nosec Evaluator (P1-01).
 * Separates production application code from benchmark harnesses, test suites, examples,
 * generated files, vendored libraries, development-only helpers, and unreachable code.
 */

import type { CodeRole } from "./worker-contract";

export interface CodeRoleClassification {
  role: CodeRole;
  countsTowardProductionRisk: boolean;
  reason: string;
}

export function classifyCodeRole(params: {
  filePath: string;
  repoUrl?: string;
  content?: string;
  functionName?: string;
}): CodeRoleClassification {
  const p = (params.filePath || "").replace(/\\/g, "/").toLowerCase();
  const repo = (params.repoUrl || "").toLowerCase();
  const content = params.content || "";

  if (/(?:^|\/)(?:vendor|node_modules|third_party|third-party)\//.test(p)) {
    return {
      role: "vendored",
      countsTowardProductionRisk: false,
      reason: "Vendored third-party dependency source",
    };
  }

  if (
    /\.pb\.go$|\.g\.cs$|_generated\.\w+$|(?:^|\/)(?:generated|gen|mock_[\w]+)\/|mock_[^/]+\.go$/i.test(p) ||
    /\/\/\s*Code generated\b.*\bDO NOT EDIT\b/i.test(content.slice(0, 600))
  ) {
    return {
      role: "generated",
      countsTowardProductionRisk: false,
      reason: "Auto-generated source module",
    };
  }

  if (
    /(?:^|\/)(?:testcode|benchmark[^/]*|benchmarks)\//.test(p) ||
    /benchmark(?:dotnet)?test\d*\./i.test(p) ||
    /_bench\.go$/i.test(p) ||
    /\bowasp\/benchmark/i.test(repo) ||
    /shiftleftsecurity\/benchmark/i.test(repo)
  ) {
    return {
      role: "benchmark",
      countsTowardProductionRisk: false,
      reason: "Security benchmark test fixture (excluded from deployed production risk)",
    };
  }

  if (
    /(?:^|\/)(?:test|tests|__tests__|spec|specs|testdata|it|integration-test|e2e)\//.test(p) ||
    /_test\.go$/.test(p) ||
    /(?:Test|Tests|IT|IntegrationTest|Spec|Specs)\.(?:java|ts|tsx|js|jsx|py|cs|php|rb|kt)$/i.test(p)
  ) {
    return {
      role: "test",
      countsTowardProductionRisk: false,
      reason: "Automated unit/integration test or testdata fixture",
    };
  }

  if (/(?:^|\/)(?:example|examples|sample|samples|demo|demos|lessons|vulnerabilities)\//.test(p)) {
    return {
      role: "example",
      countsTowardProductionRisk: false,
      reason: "Educational sample or vulnerable lesson module",
    };
  }

  if (/(?:^|\/)(?:dev|local|seed|seeds|fixture|fixtures|mock|mocks)\//.test(p)) {
    return {
      role: "development-only",
      countsTowardProductionRisk: false,
      reason: "Development-only seed/fixture script",
    };
  }

  if (/\bunreachable\b/i.test(params.functionName || "")) {
    return {
      role: "unreachable",
      countsTowardProductionRisk: false,
      reason: "Unreachable dead function outside application entrypoints",
    };
  }

  if (!p || p.startsWith("re-enum")) {
    return {
      role: "unknown",
      countsTowardProductionRisk: false,
      reason: "Unmapped or synthetic module path",
    };
  }

  return {
    role: "production",
    countsTowardProductionRisk: true,
    reason: "First-party application source path",
  };
}

export interface NosecEvaluationResult {
  hasNosec: boolean;
  isAnalysistestWant: boolean;
  ruleIds: string[];
  rationale: string;
  shouldSuppress: boolean;
  verdictLabel:
    | "NONE"
    | "ANALYSISTEST_WANT_MARKER"
    | "SUPPRESSED_WITH_VALID_RATIONALE"
    | "RETAINED_MISSING_OR_WEAK_RATIONALE";
}

/**
 * Evaluates inline Go suppression annotations (#nosec / // nosec / nosemgrep) per sink (P1-01 / XTR-620-F09).
 * High-risk taint sinks (SQLi, CMDi, SSRF, Path Traversal) with a bare `#nosec G204` and no safe
 * engineering rationale are RETAINED and flagged in nosecAssessment rather than silently suppressed.
 */
export function evaluateNosecPerSink(params: {
  lineText: string;
  previousLineText?: string;
  cwe: string;
  hasUntrustedSource?: boolean;
}): NosecEvaluationResult {
  const { lineText, previousLineText, cwe, hasUntrustedSource } = params;
  const combinedWant = `${previousLineText || ""}\n${lineText}`;
  const wantMatch = /\/\/\s*want\s+`/.test(combinedWant);
  if (wantMatch) {
    return {
      hasNosec: true,
      isAnalysistestWant: true,
      ruleIds: [],
      rationale: "analysistest `// want` expectation annotation",
      shouldSuppress: true,
      verdictLabel: "ANALYSISTEST_WANT_MARKER",
    };
  }

  const prevCommentOnly =
    previousLineText && /^\s*(?:\/\/\s*#?|#)\s*(?:nosec|nosemgrep)\b/i.test(previousLineText)
      ? previousLineText
      : "";
  const m =
    lineText.match(/(?:\/\/\s*#?|#)\s*nosec\b(.*)$/i) ||
    lineText.match(/\/\/\s*#?\s*nosemgrep\b(.*)$/i) ||
    (prevCommentOnly
      ? prevCommentOnly.match(/(?:\/\/\s*#?|#)\s*nosec\b(.*)$/i) ||
        prevCommentOnly.match(/\/\/\s*#?\s*nosemgrep\b(.*)$/i)
      : null);
  if (!m) {
    return {
      hasNosec: false,
      isAnalysistestWant: false,
      ruleIds: [],
      rationale: "",
      shouldSuppress: false,
      verdictLabel: "NONE",
    };
  }

  const tail = (m[1] || "").trim();
  const ruleIds = Array.from(tail.matchAll(/\bG\d{3}\b/gi)).map((x) => x[0].toUpperCase());
  // Extract explicit justification text after `--` or rule IDs
  const stripped = tail
    .replace(/\bG\d{3}\b/gi, "")
    .replace(/^[\s:\-]+/, "")
    .trim();

  const cweUpper = (cwe || "").toUpperCase();
  const isCriticalInjection = ["CWE-89", "CWE-78", "CWE-88", "CWE-94", "CWE-22", "CWE-918", "CWE-502"].includes(
    cweUpper
  );
  const hasConcreteSafeRationale =
    stripped.length >= 12 &&
    /\b(?:checksum|non-?crypto|allowlist|fixed|constant|static|sanitized|validated|cache|etag|internal|verified|false[- ]positive)\b/i.test(
      stripped
    );

  // For critical injection sinks (e.g., `exec.Command("sh", "-c", getUserInput()) // #nosec G204`):
  // do NOT suppress blindly unless a concrete justification is supplied AND no active untrusted source flows into it.
  if (isCriticalInjection && (!hasConcreteSafeRationale || hasUntrustedSource)) {
    return {
      hasNosec: true,
      isAnalysistestWant: false,
      ruleIds,
      rationale:
        stripped ||
        `Annotation '${ruleIds.join(", ") || "#nosec"}' has no verifiable non-exploit rationale for tainted ${cweUpper} sink.`,
      shouldSuppress: false,
      verdictLabel: "RETAINED_MISSING_OR_WEAK_RATIONALE",
    };
  }

  if (hasConcreteSafeRationale || !isCriticalInjection) {
    return {
      hasNosec: true,
      isAnalysistestWant: false,
      ruleIds,
      rationale: stripped || `Inline suppression (${ruleIds.join(", ") || "#nosec"}) reviewed for ${cweUpper}`,
      shouldSuppress: true,
      verdictLabel: "SUPPRESSED_WITH_VALID_RATIONALE",
    };
  }

  return {
    hasNosec: true,
    isAnalysistestWant: false,
    ruleIds,
    rationale: stripped || "Bare #nosec without rationale",
    shouldSuppress: false,
    verdictLabel: "RETAINED_MISSING_OR_WEAK_RATIONALE",
  };
}
