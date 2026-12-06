/**
 * TrePath / XTRIKE static-semantics helpers (TP227-01..05, XTRIKE v6.4.0 / TrePath 2.28.0).
 *
 * Replaces substring-only sink matching with minimal, honest, line-local semantics:
 *   - exact API-name matching (no `fpassthru` -> `passthru`)
 *   - constant-string propagation for execution / HTML / secret candidates
 *   - guard recognition (sanitizers) for HTML sinks
 *   - credential-literal context (masked values, variables, SQL column references, placeholders)
 *
 * IMPORTANT LIMITS (stated so nobody mistakes this for taint analysis): everything here reasons about a
 * SINGLE source line. It does NOT do CFG, def-use chains, interprocedural taint or guard dominance. A "TAINTED"
 * verdict means "a known attacker-controlled source expression appears in the same argument", not a proven
 * source-to-sink path. Findings are therefore still candidates unless a real dataflow engine confirms them.
 *
 * Pure module: no imports, safe to unit-test.
 */

/** Expressions that are attacker-controlled by construction (same-line evidence only). */
export const TAINT_SOURCE_RE =
  /\$_(?:GET|POST|REQUEST|COOKIE|FILES|SERVER|ENV)\b|\b(?:req|request)\.(?:query|body|params|cookies|headers|args|form|values|json|GET|POST|COOKIES)\b|\bgetParameter\s*\(|\bsys\.argv\b|\blocation\.(?:search|hash|href)\b|\bdocument\.(?:cookie|URL|referrer)\b|\bwindow\.name\b|\bflask\.request\b|\bparams\[|\binput\s*\(/;

/** Result of reading a balanced `( ... )` group from a single line. */
export interface BalancedArgs {
  text: string;
  closed: boolean;
}

export function readBalancedArgs(line: string, openParenIdx: number): BalancedArgs {
  let depth = 0;
  let quote: string | null = null;
  let out = "";
  for (let i = openParenIdx; i < line.length; i++) {
    const c = line[i];
    if (quote) {
      out += c;
      if (c === "\\") {
        out += line[i + 1] ?? "";
        i++;
        continue;
      }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      quote = c;
      out += c;
      continue;
    }
    if (c === "(") {
      depth++;
      if (depth === 1) continue; // do not include the opening paren
    } else if (c === ")") {
      depth--;
      if (depth === 0) return { text: out, closed: true };
    }
    out += c;
  }
  return { text: out, closed: false };
}

/** Splits at top-level commas (ignores commas inside quotes / brackets). */
export function splitTopLevelArgs(args: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let cur = "";
  for (let i = 0; i < args.length; i++) {
    const c = args[i];
    if (quote) {
      cur += c;
      if (c === "\\") {
        cur += args[i + 1] ?? "";
        i++;
        continue;
      }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      quote = c;
      cur += c;
      continue;
    }
    if (c === "(" || c === "[" || c === "{") depth++;
    if (c === ")" || c === "]" || c === "}") depth--;
    if (c === "," && depth === 0) {
      parts.push(cur.trim());
      cur = "";
      continue;
    }
    cur += c;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

/**
 * True when `expr` is composed ONLY of string literals joined by `.` / `+`, with no interpolation.
 * `"apachectl -M | grep rewrite_module"` -> true;  `"ls " . $dir` -> false;  `"a $b"` (PHP/double-quoted) -> false.
 */
export function isConstantStringExpression(expr: string): boolean {
  const s = (expr || "").trim();
  if (!s) return false;
  let i = 0;
  let expectOperand = true;
  let sawLiteral = false;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (expectOperand) {
      let j = i;
      if (/[rRbBuU]/.test(s[j]) && /['"]/.test(s[j + 1] || "")) j++; // python raw/bytes/unicode prefixes (NOT f-strings)
      const q = s[j];
      if (q === '"' || q === "'" || q === "`") {
        let k = j + 1;
        let body = "";
        while (k < s.length && s[k] !== q) {
          if (s[k] === "\\") {
            body += s.substr(k, 2);
            k += 2;
            continue;
          }
          body += s[k];
          k++;
        }
        if (k >= s.length) return false; // unterminated
        if ((q === '"' || q === "`") && /\$[A-Za-z_{]|\{\$|\$\{/.test(body)) return false;
        sawLiteral = true;
        i = k + 1;
        expectOperand = false;
        continue;
      }
      return false; // identifier, variable, call, number ...
    }
    if (s[i] === "." || s[i] === "+") {
      i++;
      expectOperand = true;
      continue;
    }
    return false;
  }
  return sawLiteral && !expectOperand;
}

/** `["ls","-l"]` / `array('ls','-l')` made only of constant strings. */
export function isConstantStringList(expr: string): boolean {
  const m = (expr || "").trim().match(/^(?:\[|array\s*\()([\s\S]*?)(?:\]|\))$/i);
  if (!m) return false;
  const items = splitTopLevelArgs(m[1]);
  return items.length > 0 && items.every((it) => isConstantStringExpression(it));
}

export type ArgClass = "CONSTANT" | "TAINTED_SOURCE" | "VARIABLE" | "UNRESOLVED";

export function classifyArgument(argText: string | null, closed: boolean): ArgClass {
  if (argText === null || !closed) return "UNRESOLVED";
  const t = argText.trim();
  if (t === "") return "UNRESOLVED";
  if (TAINT_SOURCE_RE.test(t)) return "TAINTED_SOURCE";
  if (isConstantStringExpression(t) || isConstantStringList(t)) return "CONSTANT";
  return "VARIABLE";
}

export interface ExecSinkMatch {
  api: string;
  kind: "CODE_EVAL" | "OS_COMMAND";
  argClass: ArgClass;
  argText: string | null;
}

/**
 * Exact-API execution sink detection. Deliberately does NOT match `fpassthru`, `readfile`, method calls such
 * as `$obj->exec(`, `re.exec(` / `regex.exec(`, or identifiers that merely contain a sink name.
 */
const EXEC_RES: Array<{ re: RegExp; api: string; kind: ExecSinkMatch["kind"]; needsShellTrue?: boolean }> = [
  { re: /(?<![\w$>:.\\])eval\s*\(/i, api: "eval", kind: "CODE_EVAL" },
  { re: /(?<![\w$>:.\\])shell_exec\s*\(/i, api: "shell_exec", kind: "OS_COMMAND" },
  { re: /(?<![\w$>:.\\])passthru\s*\(/i, api: "passthru", kind: "OS_COMMAND" },
  { re: /(?<![\w$>:.\\])proc_open\s*\(/i, api: "proc_open", kind: "OS_COMMAND" },
  { re: /\bchild_process\.exec\s*\(/, api: "child_process.exec", kind: "OS_COMMAND" },
  { re: /\bos\.system\s*\(/, api: "os.system", kind: "OS_COMMAND" },
  { re: /\bRuntime\.getRuntime\(\)\.exec\s*\(/, api: "Runtime.exec", kind: "OS_COMMAND" },
  { re: /\bsubprocess\.(?:run|Popen|call)\s*\(/, api: "subprocess", kind: "OS_COMMAND", needsShellTrue: true },
];

export function findExecSink(line: string): ExecSinkMatch | null {
  for (const d of EXEC_RES) {
    const m = d.re.exec(line);
    if (!m) continue;
    const openIdx = line.indexOf("(", m.index + m[0].length - 1);
    const args = openIdx >= 0 ? readBalancedArgs(line, openIdx) : { text: "", closed: false };
    if (d.needsShellTrue && !/shell\s*=\s*True/.test(args.text)) continue;
    const first = d.needsShellTrue ? splitTopLevelArgs(args.text)[0] ?? "" : args.text;
    return {
      api: d.api,
      kind: d.kind,
      argClass: classifyArgument(first, args.closed),
      argText: args.text,
    };
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------
// HTML sinks
// ---------------------------------------------------------------------------------------------------------
export type HtmlSinkClass = "CONSTANT" | "GUARDED" | "TAINTED_SOURCE" | "VARIABLE" | "UNRESOLVED";

const HTML_GUARD_RE = /\b(?:DOMPurify\.sanitize|sanitizeHtml|escapeHtml|_\.escape|encodeURIComponent|encodeURI|htmlspecialchars|htmlentities|Encode\.forHtml|escape)\s*\(/;

export interface HtmlSinkMatch {
  api: string;
  rhs: string | null;
  cls: HtmlSinkClass;
}

export function findHtmlSink(line: string): HtmlSinkMatch | null {
  let m = /\.innerHTML\s*(\+?=)(?!=)\s*([\s\S]*)$/.exec(line);
  if (m) {
    const rhs = m[2].replace(/;\s*(\/\/.*)?$/, "").trim();
    return { api: ".innerHTML", rhs, cls: classifyHtmlRhs(rhs) };
  }
  m = /\bdocument\.write(?:ln)?\s*\(/.exec(line);
  if (m) {
    const args = readBalancedArgs(line, line.indexOf("(", m.index));
    return { api: "document.write", rhs: args.text, cls: args.closed ? classifyHtmlRhs(args.text) : "UNRESOLVED" };
  }
  m = /\brender_template_string\s*\(/.exec(line);
  if (m) {
    const args = readBalancedArgs(line, line.indexOf("(", m.index));
    const first = splitTopLevelArgs(args.text)[0] ?? "";
    // A literal template with no `{{` interpolation markers is inert.
    const constantTemplate = isConstantStringExpression(first) && !/\{\{|\{%/.test(first);
    return {
      api: "render_template_string",
      rhs: first,
      cls: !args.closed ? "UNRESOLVED" : constantTemplate ? "CONSTANT" : TAINT_SOURCE_RE.test(first) ? "TAINTED_SOURCE" : "VARIABLE",
    };
  }
  if (/dangerouslySetInnerHTML/.test(line)) {
    const h = /__html\s*:\s*([^}]+)/.exec(line);
    return h ? { api: "dangerouslySetInnerHTML", rhs: h[1].trim(), cls: classifyHtmlRhs(h[1].trim()) } : { api: "dangerouslySetInnerHTML", rhs: null, cls: "UNRESOLVED" };
  }
  return null;
}

export function classifyHtmlRhs(rhs: string): HtmlSinkClass {
  const t = (rhs || "").trim();
  if (!t) return "UNRESOLVED";
  if (isConstantStringExpression(t)) return "CONSTANT";
  if (HTML_GUARD_RE.test(t)) return "GUARDED";
  if (TAINT_SOURCE_RE.test(t)) return "TAINTED_SOURCE";
  return "VARIABLE";
}

// ---------------------------------------------------------------------------------------------------------
// SQL construction
// ---------------------------------------------------------------------------------------------------------
export type SqlClass = "NONE" | "STRING_BUILT";

const SQL_VERB_RE = /\b(?:SELECT\s[\s\S]+?\sFROM|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM)\b/i;

/**
 * STRING_BUILT when the SQL text is assembled from variables (concatenation, interpolation, % / .format).
 * Placeholders (`?`, `%s`/`%d` with separate bound args, `$1`, `:name`) are NOT string-built.
 */
export function classifySqlConstruction(line: string): SqlClass {
  if (!SQL_VERB_RE.test(line)) return "NONE";
  const concat =
    /["'`]\s*\+\s*[A-Za-z_$(]|[A-Za-z_\])]\s*\+\s*["'`]/.test(line) || // js/java/python/c#
    /["']\s*\.\s*\$|\$\w[\w\]\[']*\s*\.\s*["']/.test(line) || // php dot concatenation
    /"[^"]*\$\{?[A-Za-z_]\w*[^"]*"/.test(line) || // php/js interpolation in double quotes / template
    /`[^`]*\$\{[^`]*`/.test(line) || // template literal
    /\.format\s*\(/.test(line) || // python str.format
    /\bf"[^"]*\{[^}]+\}/.test(line) || // python double-quoted f-string (allows inner single quotes)
    /\bf'[^']*\{[^}]+\}/.test(line) || // python single-quoted f-string (allows inner double quotes)
    /["']\s*%\s*[\(\w]/.test(line); // python % operator with the string on the left
  return concat ? "STRING_BUILT" : "NONE";
}

// ---------------------------------------------------------------------------------------------------------
// Secrets
// ---------------------------------------------------------------------------------------------------------
export type SecretContext = 'PRODUCTION_CANDIDATE' | 'DEVELOPMENT_CREDENTIAL' | 'FIXTURE_CREDENTIAL'
export type SecretVerdict =
  | { kind: "SECRET"; value: string; fixture: boolean; context: SecretContext }
  | { kind: "SUPPRESS"; reason: string };

const SECRET_ASSIGN_RE =
  /(password|passwd|secret|jwt_secret|api_?key|db_password|private_key)\w*\s*(?:=>|[:=])\s*(['"])([^'"\s]{6,})\2/i;

const PLACEHOLDER_WORDS = /^(?:password|passwd|secret|token|api[_-]?key|yourpassword|your[_-]?\w+|enter\w*|type\w*|changeme|change[_-]?me|example\w*|placeholder|dummy|sample\w*|xxx+|todo|null|none|true|false)$/i;
/** Documented, reviewed suppressions (the suppression is itself reported as evidence, never silently dropped). */
export const SECRET_SUPPRESS_ANNOT_RE = /(?:#|\/\/|\/\*|--)\s*(?:nosec|noqa:?\s*S10[5-7]|pragma:\s*allowlist\s+secret|gitleaks:allow|trufflehog:ignore|NOSONAR|secret-?scan:\s*ignore|detect-secrets:\s*allow)/i
/** Paths that hold development/local-only configuration. */
export const DEV_CRED_PATH_RE = /(\.env\.(dev|development|local|test)|docker-compose|(^|\/)(dev|development|local)\/|[._-](dev|local|development)\.(py|js|ts|ya?ml|json|properties|cfg|ini))/i
export const DEV_CRED_VALUES_RE = /^(admin|administrator|root|postgres|mysql|test|test123|testing|dev|devpass|guest|demo|password1|passw0rd|letmein|secret123|12345678?|qwerty)$/i
const FIXTURE_PATH_RE = /(^|\/)(tests?|__tests__|spec|fixtures?|samples?|examples?|mocks?|demo)(\/|\.|_)|\.(test|spec)\.\w+$/i;

export function classifySecretLine(line: string, filePath: string): SecretVerdict | null {
  const m = SECRET_ASSIGN_RE.exec(line);
  if (!m) return null;
  const value = m[3];
  if (SECRET_SUPPRESS_ANNOT_RE.test(line)) {
    return { kind: "SUPPRESS", reason: "DOCUMENTED_SUPPRESSION_ANNOTATION" };
  }
  if (/^[*xX•#.\-_~]{3,}$/.test(value) || /^(.)\1{5,}$/.test(value)) {
    return { kind: "SUPPRESS", reason: "MASKED_PLACEHOLDER_VALUE" };
  }
  if (/\$[A-Za-z_{]|\{\$|\$\{|%\(?\w*\)?[sd]|\{\{|<%|\?\s*$|^:\w+$|^\$\d+$/.test(value)) {
    return { kind: "SUPPRESS", reason: "VARIABLE_OR_BIND_PLACEHOLDER_NOT_LITERAL" };
  }
  if (PLACEHOLDER_WORDS.test(value)) {
    return { kind: "SUPPRESS", reason: "DOCUMENTED_PLACEHOLDER_WORD" };
  }
  if (/process\.env|getenv|os\.environ|System\.getenv/i.test(line)) {
    return { kind: "SUPPRESS", reason: "VALUE_FROM_ENVIRONMENT" };
  }
  const fixture = FIXTURE_PATH_RE.test(filePath);
  const dev = DEV_CRED_PATH_RE.test(filePath) || DEV_CRED_VALUES_RE.test(value);
  return { kind: "SECRET", value, fixture, context: fixture ? 'FIXTURE_CREDENTIAL' : dev ? 'DEVELOPMENT_CREDENTIAL' : 'PRODUCTION_CANDIDATE' };
}

/** Replaces the secret literal with a stable redaction marker (never prints the value). */
export function redactSecretValue(line: string, value: string, sha256Hex8: string): string {
  return line.split(value).join(`[REDACTED len=${value.length} sha256:${sha256Hex8}]`);
}

// ---------------------------------------------------------------------------------------------------------
// Dependency version ranges (TP227-15): only advisories with a verified affected range produce a
// "vulnerable component" finding. Anything else is a policy observation, never a vulnerability claim.
// ---------------------------------------------------------------------------------------------------------
export interface AffectedRange {
  /** inclusive lower bound (default: 0) */
  gte?: string
  /** exclusive upper bound = first fixed version */
  lt: string
}

export interface VerifiedAdvisory {
  advisory: string
  summary?: string
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  ranges: AffectedRange[]
}

/** Compares dotted numeric versions ("4.17.21", "2.3"); missing parts are 0; non-numeric suffixes ignored. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(/[.+-]/).map((p) => parseInt(p, 10)).map((n) => (Number.isFinite(n) ? n : 0))
  const pb = b.split(/[.+-]/).map((p) => parseInt(p, 10)).map((n) => (Number.isFinite(n) ? n : 0))
  const n = Math.max(pa.length, pb.length)
  for (let i = 0; i < n; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d !== 0) return d < 0 ? -1 : 1
  }
  return 0
}

export function versionInRanges(version: string, ranges: AffectedRange[]): boolean {
  return ranges.some((r) => (r.gte === undefined || compareVersions(version, r.gte) >= 0) && compareVersions(version, r.lt) < 0)
}

/**
 * Extracts the version a manifest spec refers to. `exact` is true only for a bare pinned version
 * ("4.17.15" / "==2.0.1"); for ranges ("^4.17.15", ">=2.0") the lower bound is returned with exact=false,
 * because the resolved version cannot be known without lockfile resolution.
 */
export function parseDeclaredVersion(spec: string): { version: string; exact: boolean } | null {
  const s = (spec || '').trim().replace(/^v/i, '')
  const m = s.match(/^(==|=|~=|\^|~|>=|>)?\s*v?(\d+(?:\.\d+){0,3})/)
  if (!m) return null
  const op = m[1] || ''
  return { version: m[2], exact: op === '' || op === '=' || op === '==' }
}

/** Advisories whose affected ranges are verified against the published advisory records. */
export const VERIFIED_NPM_ADVISORIES: Record<string, VerifiedAdvisory> = {
  lodash: { advisory: 'CVE-2021-23337', summary: 'command injection via template', severity: 'HIGH', ranges: [{ lt: '4.17.21' }] },
  express: { advisory: 'CVE-2024-29041', summary: 'open redirect', severity: 'MEDIUM', ranges: [{ lt: '4.19.2' }] },
  // The legacy table cited CVE-2022-23529, which OSV does not associate with jsonwebtoken; the verified records are below.
  jsonwebtoken: {
    advisory: 'CVE-2022-23539',
    summary: 'also CVE-2022-23540 / CVE-2022-23541 (GHSA-8cf7-32gw-wr33, GHSA-qwph-4952-7xr6, GHSA-hjrf-2m68-5959)',
    severity: 'HIGH',
    ranges: [{ lt: '9.0.0' }]
  },
  ejs: { advisory: 'CVE-2022-29078', summary: 'SSTI/RCE', severity: 'HIGH', ranges: [{ lt: '3.1.7' }] }
}

export const VERIFIED_PYPI_ADVISORIES: Record<string, VerifiedAdvisory> = {
  flask: { advisory: 'CVE-2023-30861', severity: 'HIGH', ranges: [{ lt: '2.2.5' }, { gte: '2.3.0', lt: '2.3.2' }] },
  pyyaml: { advisory: 'CVE-2020-14343', severity: 'HIGH', ranges: [{ lt: '5.4' }] },
  werkzeug: { advisory: 'CVE-2024-34069', severity: 'HIGH', ranges: [{ lt: '3.0.3' }] },
  jinja2: { advisory: 'CVE-2024-34064', severity: 'MEDIUM', ranges: [{ lt: '3.1.4' }] }
}

// ---------------------------------------------------------------------------------------------------------
// Provider token formats (format validation ONLY - candidates are never tested against the provider)
// ---------------------------------------------------------------------------------------------------------
export interface ProviderKeyMatch {
  provider: string
  value: string
}
const PROVIDER_KEY_PATTERNS: Array<{ provider: string; re: RegExp }> = [
  { provider: 'AWS access key id', re: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { provider: 'GitHub token', re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})\b/ },
  { provider: 'Slack token', re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { provider: 'Stripe live key', re: /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b/ },
  { provider: 'Google API key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { provider: 'Anthropic API key', re: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { provider: 'OpenAI API key', re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/ },
  { provider: 'Private key block', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/ },
  { provider: 'JSON Web Token', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/ }
]
export function classifyProviderKey(line: string): ProviderKeyMatch | null {
  if (/process\.env|getenv|os\.environ|<\w+>|example|placeholder|your[_-]?(api|key|token)/i.test(line)) return null
  for (const p of PROVIDER_KEY_PATTERNS) {
    const m = p.re.exec(line)
    if (m) return { provider: p.provider, value: m[0] }
  }
  return null
}
