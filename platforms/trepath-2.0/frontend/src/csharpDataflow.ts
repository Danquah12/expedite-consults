/**
 * TrePath / XTRIKE C# / ASP.NET Intraprocedural & Cross-File Dataflow Engine (`TP228-CS`).
 *
 * Covers ASP.NET Core / MVC / WebForms / CLI sources (`Request.Query`, `Request.Form`,
 * `Request.Headers`, `Request.Cookies`, `[FromQuery|FromBody|FromRoute|FromHeader|FromForm]`,
 * HTTP action `string` parameters), string/interpolation/StringBuilder propagation,
 * numeric/allowlist/encoding guards (`int.Parse`, `TryParse`, `Guid.Parse`, `Url.IsLocalUrl`,
 * `HtmlEncoder`, `Path.GetFileName`, `!allowed.Contains`), sinks (CWE-89 SQLi, CWE-78 CMDi,
 * CWE-22 Path Traversal, CWE-79 XSS, CWE-601 Open Redirect, CWE-502 Unsafe Deserialization,
 * CWE-611 XXE), deterministic crypto/TLS patterns, and 3-round cross-file class/service
 * summary propagation (`XFILE:`).
 */
import type {
  DataflowAnalysisResult,
  DataflowFinding,
  DataflowSuppression,
  ProjectCrossFileResult,
  TaintState
} from './dataflowEngine.js'
import { classifySqlConstruction, readBalancedArgs, splitTopLevelArgs } from './staticSemantics.js'

export interface CSharpSinkSummary {
  paramIdx: number
  cwe_id: string
  cwe_name: string
  rule_id: string
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  sinkName: string
  sinkLine: number
  innerTrace: string
}

export interface CSharpFuncSummary {
  name: string
  className: string
  namespaceName: string
  file: string
  params: string[]
  returnsParamIdx: number[]
  returnsFresh: boolean
  sinksByParam: CSharpSinkSummary[]
}

export interface CSharpFileAnalysisResult extends DataflowAnalysisResult {
  namespaceName: string
  classNames: string[]
  exportedSummaries: Map<string, CSharpFuncSummary>
}

type Env = Map<string, TaintState>

const NUMERIC_KILL_RE =
  /^(?:int\.Parse|Int32\.Parse|long\.Parse|Int64\.Parse|double\.Parse|decimal\.Parse|bool\.Parse|Guid\.Parse|Convert\.ToInt32|Convert\.ToInt64|Convert\.ToDouble|Convert\.ToBoolean|JsonSerializer\.Serialize|JsonConvert\.SerializeObject)$/i

const CWE_SANITIZERS: Record<string, RegExp> = {
  'CWE-79': /^(?:HtmlEncoder\.Default\.Encode|WebUtility\.HtmlEncode|HttpUtility\.HtmlEncode|AntiXssEncoder\.HtmlEncode|Encoder\.HtmlEncode)$/i,
  'CWE-22': /^(?:Path\.GetFileName)$/i,
  'CWE-89': /^(?:int\.Parse|long\.Parse|Guid\.Parse|Convert\.ToInt32|Convert\.ToInt64)$/i
}

const SQL_KEYWORD_RE = /\b(?:SELECT|INSERT|UPDATE|DELETE|REPLACE|MERGE|CREATE|ALTER|DROP|EXEC)\b/i

function cloneState(s: TaintState): TaintState {
  return { ...s, hops: [...s.hops] }
}

function cloneEnv(env: Env): Env {
  const out: Env = new Map()
  for (const [k, v] of env) out.set(k, cloneState(v))
  return out
}

function joinEnv(a: Env, b: Env): Env {
  const out: Env = new Map()
  for (const [k, v] of a) if (v.tainted) out.set(k, cloneState(v))
  for (const [k, v] of b) if (v.tainted && !out.has(k)) out.set(k, cloneState(v))
  return out
}

function isStaticStringLiteral(expr: string): boolean {
  const t = expr.trim()
  // Reject interpolated `$""` from static literal status because `{var}` embeds variables
  if (t.startsWith('$"') || t.startsWith('$@"') || t.startsWith('@$"')) return false
  if (t.startsWith('@"') && t.endsWith('"') && !t.slice(2, -1).includes('"')) return true
  if (t.startsWith('"') && t.endsWith('"') && !t.slice(1, -1).includes('"')) return true
  return false
}

function maskCSharpComments(src: string): string {
  const out: string[] = []
  let i = 0
  let mode: 'normal' | 'str' | 'verbatim' | 'char' = 'normal'
  while (i < src.length) {
    const ch = src[i]
    const nx = src[i + 1]
    if (mode === 'verbatim') {
      out.push(ch)
      if (ch === '"' && nx === '"') {
        out.push(nx)
        i += 2
        continue
      }
      if (ch === '"') mode = 'normal'
      i++
      continue
    }
    if (mode === 'str' || mode === 'char') {
      out.push(ch)
      if (ch === '\\' && i + 1 < src.length) {
        out.push(src[i + 1])
        i += 2
        continue
      }
      if ((mode === 'str' && ch === '"') || (mode === 'char' && ch === "'")) mode = 'normal'
      i++
      continue
    }
    if ((ch === '@' && nx === '"') || (ch === '$' && nx === '@' && src[i + 2] === '"')) {
      if (ch === '$') {
        out.push('$', '@', '"')
        i += 3
      } else {
        out.push('@', '"')
        i += 2
      }
      mode = 'verbatim'
      continue
    }
    if (ch === '"') {
      mode = 'str'
      out.push(ch)
      i++
      continue
    }
    if (ch === "'") {
      mode = 'char'
      out.push(ch)
      i++
      continue
    }
    if (ch === '/' && nx === '/') {
      while (i < src.length && src[i] !== '\n') {
        out.push(' ')
        i++
      }
      continue
    }
    if (ch === '/' && nx === '*') {
      out.push(' ', ' ')
      i += 2
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        out.push(src[i] === '\n' ? '\n' : ' ')
        i++
      }
      if (i < src.length) {
        out.push(' ', ' ')
        i += 2
      }
      continue
    }
    out.push(ch)
    i++
  }
  return out.join('')
}

function findMatchingBrace(src: string, openIdx: number): number {
  let depth = 0
  let quote: string | null = null
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i]
    if (quote) {
      if (ch === '\\') {
        i++
        continue
      }
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) return i
    }
  }
  return src.length - 1
}

function lineNumberAt(src: string, offset: number): number {
  let line = 1
  for (let i = 0; i < offset && i < src.length; i++) {
    if (src[i] === '\n') line++
  }
  return line
}

interface ParsedParam {
  name: string
  typeName: string
  isHttpSource: boolean
}

function parseCSharpParams(raw: string, methodHasHttpAttr: boolean): ParsedParam[] {
  const trimmed = raw.trim()
  if (!trimmed) return []
  const parts = splitTopLevelArgs(trimmed)
  const out: ParsedParam[] = []
  for (const part of parts) {
    const hasFromAttr = /\[From(?:Query|Body|Route|Header|Form|Services)\b/i.test(part)
    const isFromServices = /\[FromServices\b/i.test(part)
    const clean = part.replace(/\[[^\]]+\]/g, ' ').replace(/=[^=]+$/, '').trim()
    const tokens = clean.split(/\s+/).filter(Boolean)
    if (tokens.length < 2) continue
    const name = tokens[tokens.length - 1]
    const typeName = tokens.slice(0, -1).join(' ').replace(/^(?:ref|out|in|params)\s+/, '')
    if (!/^[A-Za-z_]\w*$/.test(name)) continue
    const isPrimitiveNumeric = /^(?:int|long|short|byte|bool|double|float|decimal|Guid|CancellationToken)\??$/i.test(typeName)
    const isHttpSource =
      !isFromServices &&
      !isPrimitiveNumeric &&
      ((hasFromAttr && !/\[FromServices/i.test(part)) ||
        (methodHasHttpAttr && /\bstring\??$/i.test(typeName)))
    out.push({ name, typeName, isHttpSource })
  }
  return out
}

interface CSharpMethodDecl {
  name: string
  className: string
  params: ParsedParam[]
  startLine: number
  body: string
  bodyStartLine: number
  fieldTypes: Map<string, string>
}

function parseCSharpMethods(masked: string): { classNames: string[]; methods: CSharpMethodDecl[] } {
  const classNames: string[] = []
  const methods: CSharpMethodDecl[] = []

  // Collect class blocks + field/constructor dependency injection types (`private readonly FooRepo _repo;`)
  const classRe = /\b(?:class|record|struct)\s+([A-Za-z_]\w*)(?:\s*<[^>]+>)?(?:\s*:\s*([^{]+))?\s*\{/g
  let cm: RegExpExecArray | null
  const classRanges: Array<{ name: string; isController: boolean; start: number; end: number; fieldTypes: Map<string, string> }> = []
  while ((cm = classRe.exec(masked)) !== null) {
    const openBrace = masked.indexOf('{', cm.index + cm[0].length - 1)
    if (openBrace < 0) continue
    const closeBrace = findMatchingBrace(masked, openBrace)
    const clsName = cm[1]
    classNames.push(clsName)
    const bases = cm[2] || ''
    const isController = /\bController(?:Base)?\b/i.test(bases) || /Controller$/i.test(clsName)
    const clsBody = masked.slice(openBrace + 1, closeBrace)
    const fieldTypes = new Map<string, string>()
    const fieldRe = /(?:private|protected|public|internal)?\s*(?:readonly\s+)?([A-Za-z_]\w*)\s+(_?[A-Za-z_]\w*)\s*(?:=|;)/g
    let fm: RegExpExecArray | null
    while ((fm = fieldRe.exec(clsBody)) !== null) {
      if (!/^(?:var|string|int|bool|void|return|throw|new|await|async)$/.test(fm[1])) {
        fieldTypes.set(fm[2], fm[1])
      }
    }
    classRanges.push({ name: clsName, isController, start: openBrace, end: closeBrace, fieldTypes })
  }

  // Match method declarations (exclude control keywords like if/for/while/switch/catch/using)
  const methodRe =
    /(?:((?:\[[^\]]+\]\s*)+))?(?:public|private|protected|internal)\s+(?:(?:static|virtual|override|async|sealed|new)\s+)*[A-Za-z_][\w.<>\[\]?,\s]*?\s+([A-Za-z_]\w*)\s*\(([^)]*)\)[^{;]*\{/g
  let mm: RegExpExecArray | null
  while ((mm = methodRe.exec(masked)) !== null) {
    const name = mm[2]
    if (/^(?:if|for|foreach|while|switch|catch|using|lock)$/.test(name)) continue
    const attrs = mm[1] || ''
    // Also inspect 4 lines directly above match for route attributes
    const lineStart = masked.lastIndexOf('\n', mm.index)
    const lookback = masked.slice(Math.max(0, lineStart - 220), mm.index) + ' ' + attrs
    const hasHttpAttr = /\[(?:Http(?:Get|Post|Put|Delete|Patch)|Route|WebMethod|AcceptVerbs)\b/i.test(lookback)
    const openBrace = masked.indexOf('{', mm.index + mm[0].length - 1)
    if (openBrace < 0) continue
    const closeBrace = findMatchingBrace(masked, openBrace)
    const owner = classRanges.find((c) => mm!.index > c.start && mm!.index < c.end)
    const className = owner?.name || 'Program'
    const isActionMethod = hasHttpAttr || (Boolean(owner?.isController) && /public\s/.test(mm[0]))
    const params = parseCSharpParams(mm[3], isActionMethod)
    methods.push({
      name,
      className,
      params,
      startLine: lineNumberAt(masked, mm.index),
      body: masked.slice(openBrace + 1, closeBrace),
      bodyStartLine: lineNumberAt(masked, openBrace),
      fieldTypes: owner?.fieldTypes || new Map()
    })
    methodRe.lastIndex = closeBrace + 1
  }

  // Also scan top-level ASP.NET Core Minimal API lambdas (`app.MapGet("/...", (string q) => { ... })`)
  const mapRe = /\bapp\.Map(?:Get|Post|Put|Delete|Patch)\s*\(\s*"[^"]*"\s*,\s*(?:async\s*)?\(([^)]*)\)\s*=>\s*\{/g
  while ((mm = mapRe.exec(masked)) !== null) {
    const openBrace = masked.indexOf('{', mm.index + mm[0].length - 1)
    if (openBrace < 0) continue
    const closeBrace = findMatchingBrace(masked, openBrace)
    methods.push({
      name: `MinimalEndpoint_${lineNumberAt(masked, mm.index)}`,
      className: 'MinimalApi',
      params: parseCSharpParams(mm[1], true),
      startLine: lineNumberAt(masked, mm.index),
      body: masked.slice(openBrace + 1, closeBrace),
      bodyStartLine: lineNumberAt(masked, openBrace),
      fieldTypes: new Map()
    })
    mapRe.lastIndex = closeBrace + 1
  }

  return { classNames, methods }
}

function isCSharpSourceExpr(expr: string): string | null {
  const s = expr.trim()
  if (/\b(?:HttpContext\.)?Request\.(?:Query|QueryString|Form|Headers|Cookies)\s*(?:\[|\.TryGetValue\s*\()/.test(s)) {
    return s
  }
  if (/\b(?:Request\.Path|Request\.RawUrl|HttpContext\.Request\.Path)\b/.test(s)) return s
  if (/\bStreamReader\s*\(\s*Request\.Body/.test(s)) return s
  if (/\bEnvironment\.GetCommandLineArgs\s*\(/.test(s)) return s
  return null
}

function extractIdentifiers(expr: string): string[] {
  // For interpolated strings `$"..."` / `$@"..."`, extract `{...}` interpolations rather than stripping them!
  let scan = expr
  const interpParts: string[] = []
  scan = scan.replace(/\$@?"(?:\\.|[^"\\])*"/g, (lit) => {
    const holeRe = /\{([^}:,]+)(?:[: ,][^}]*)?\}/g
    let hm: RegExpExecArray | null
    while ((hm = holeRe.exec(lit)) !== null) interpParts.push(hm[1])
    return ' '
  })
  const noStr = scan.replace(/@?"(?:\\.|""|[^"\\])*"|'(?:\\.|[^'\\])'/g, ' ') + ' ' + interpParts.join(' ')
  const ids = new Set<string>()
  const re = /\b([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?)\b/g
  let m: RegExpExecArray | null
  while ((m = re.exec(noStr)) !== null) {
    ids.add(m[1])
    ids.add(m[1].split('.')[0])
  }
  return [...ids]
}

function resolveCrossSummary(
  callee: string,
  summaries: Map<string, CSharpFuncSummary>,
  fieldTypes: Map<string, string>,
  localTypes: Map<string, string>
): CSharpFuncSummary | undefined {
  if (summaries.has(callee)) return summaries.get(callee)
  const parts = callee.split('.')
  if (parts.length >= 2) {
    const obj = parts[parts.length - 2]
    const meth = parts[parts.length - 1]
    const ty = localTypes.get(obj) || fieldTypes.get(obj) || obj
    if (summaries.has(`${ty}.${meth}`)) return summaries.get(`${ty}.${meth}`)
    if (summaries.has(meth)) return summaries.get(meth)
  }
  return summaries.get(parts[parts.length - 1])
}

function evalCSharpExpr(
  expr: string,
  env: Env,
  lineNum: number,
  summaries: Map<string, CSharpFuncSummary>,
  fieldTypes: Map<string, string>,
  localTypes: Map<string, string>,
  cweHint?: string
): TaintState | null {
  const trimmed = expr.trim().replace(/^await\s+/, '')
  if (!trimmed || isStaticStringLiteral(trimmed)) return null

  const callM = /^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\s*\(/.exec(trimmed)
  if (callM) {
    const fnName = callM[1]
    const openIdx = callM[0].length - 1
    const balanced = readBalancedArgs(trimmed, openIdx)
    if (balanced.closed && openIdx + balanced.text.length + 2 === trimmed.length && !isCSharpSourceExpr(fnName + '(')) {
      if (NUMERIC_KILL_RE.test(fnName)) return null
      const sanCwe = Object.entries(CWE_SANITIZERS).find(([, re]) => re.test(fnName))?.[0]
      if (sanCwe) {
        if (cweHint === sanCwe) return null
        const args = splitTopLevelArgs(balanced.text)
        for (const a of args) {
          const inner = evalCSharpExpr(a, env, lineNum, summaries, fieldTypes, localTypes, cweHint)
          if (inner?.tainted) return { ...cloneState(inner), guardedBy: sanCwe }
        }
        return null
      }
      const sum = resolveCrossSummary(fnName, summaries, fieldTypes, localTypes)
      if (sum) {
        const args = splitTopLevelArgs(balanced.text)
        for (const pIdx of sum.returnsParamIdx) {
          if (pIdx < args.length) {
            const inner = evalCSharpExpr(args[pIdx], env, lineNum, summaries, fieldTypes, localTypes, cweHint)
            if (inner?.tainted) {
              const hops = [...inner.hops]
              hops.push(sum.file ? `XFILE: ${sum.file}::${sum.className}.${sum.name}()` : `line ${lineNum}: ${sum.name}()`)
              return { ...inner, hops }
            }
          }
        }
        if (sum.returnsFresh) {
          return {
            tainted: true,
            sourceExpr: `${sum.className}.${sum.name}()`,
            sourceLine: lineNum,
            hops: [sum.file ? `XFILE: ${sum.file}::${sum.className}.${sum.name}()` : `line ${lineNum}: ${sum.name}()`]
          }
        }
        return null
      }
      const args = splitTopLevelArgs(balanced.text)
      for (const a of args) {
        const st = evalCSharpExpr(a, env, lineNum, summaries, fieldTypes, localTypes, cweHint)
        if (st?.tainted) return st
      }
      return null
    }
  }

  const src = isCSharpSourceExpr(trimmed)
  if (src) {
    return {
      tainted: true,
      sourceExpr: src.slice(0, 60),
      sourceLine: lineNum,
      hops: [`line ${lineNum}: ${src.slice(0, 48)}`]
    }
  }

  for (const id of extractIdentifiers(trimmed)) {
    const st = env.get(id)
    if (st?.tainted) {
      if (cweHint && st.guardedBy === cweHint) continue
      if (st.guardedBy === 'ALL') continue
      return st
    }
  }
  return null
}

function splitTopLevelBlocks(body: string): Array<{ text: string; startOffset: number }> {
  const stmts: Array<{ text: string; startOffset: number }> = []
  let depth = 0
  let parenDepth = 0
  let quote: string | null = null
  let start = 0
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]
    if (quote) {
      if (ch === '\\') {
        i++
        continue
      }
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0 && parenDepth === 0) {
        const rest = body.slice(i + 1)
        if (/^\s*else\b/.test(rest)) continue
        const chunk = body.slice(start, i + 1).trim()
        if (chunk) stmts.push({ text: chunk, startOffset: start })
        start = i + 1
      }
    } else if (ch === '(') parenDepth++
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1)
    else if (depth === 0 && parenDepth === 0 && ch === ';') {
      const chunk = body.slice(start, i).trim()
      if (chunk) stmts.push({ text: chunk, startOffset: start })
      start = i + 1
    }
  }
  const tail = body.slice(start).trim()
  if (tail) stmts.push({ text: tail, startOffset: start })
  return stmts
}

function neutralizeVar(env: Env, varName: string, scope: string) {
  const cur = env.get(varName)
  if (!cur) return
  if (scope === 'ALL') env.delete(varName)
  else env.set(varName, { ...cur, guardedBy: scope })
}

function applyCSharpGuardCondition(cond: string, env: Env) {
  const localUrlM = /!\s*(?:Url\.)?IsLocalUrl\s*\(\s*([A-Za-z_]\w*)\s*\)/.exec(cond)
  if (localUrlM) neutralizeVar(env, localUrlM[1], 'CWE-601')

  const tryParseM = /!\s*(?:int|long|Int32|Int64|Guid|double|decimal)\.TryParse\s*\(\s*([A-Za-z_]\w*)/.exec(cond)
  if (tryParseM) neutralizeVar(env, tryParseM[1], 'ALL')

  const allowM = /!\s*\w+\.Contains\s*\(\s*([A-Za-z_]\w*)\s*\)/.exec(cond)
  if (allowM) neutralizeVar(env, allowM[1], 'ALL')

  const dotM = /([A-Za-z_]\w*)\.Contains\s*\(\s*"\.\."\s*\)/.exec(cond)
  if (dotM) neutralizeVar(env, dotM[1], 'CWE-22')

  const startsM = /!\s*([A-Za-z_]\w*)\.StartsWith\s*\(/.exec(cond)
  if (startsM) neutralizeVar(env, startsM[1], 'CWE-22')

  const rxM = /!\s*(?:Regex\.IsMatch|\w+\.IsMatch)\s*\(\s*([A-Za-z_]\w*)/.exec(cond)
  if (rxM) neutralizeVar(env, rxM[1], 'ALL')
}

export function analyzeCSharpDataflow(
  filePath: string,
  content: string,
  externalSummaries: Map<string, CSharpFuncSummary> = new Map()
): CSharpFileAnalysisResult {
  const normalizedPath = filePath.replace(/\\/g, '/')
  const lines = content.split(/\r?\n/)
  const masked = maskCSharpComments(content)
  const nsM = /\bnamespace\s+([A-Za-z_][\w.]*)/.exec(masked)
  const namespaceName = nsM ? nsM[1] : 'Global'

  const findings: DataflowFinding[] = []
  const suppressions: DataflowSuppression[] = []
  const suppressedSinkLines = new Set<string>()
  const exportedSummaries = new Map<string, CSharpFuncSummary>()
  const localSummaries = new Map<string, CSharpFuncSummary>(externalSummaries)
  const seenKeys = new Set<string>()

  const addFinding = (f: DataflowFinding) => {
    const key = `${f.cwe_id}:${f.line_number}:${f.rule_id}`
    if (seenKeys.has(key)) return
    seenKeys.add(key)
    findings.push(f)
  }

  // Deterministic C# / .NET crypto, TLS, XXE, and unsafe serializer rules (skip test files)
  const isTestFile = /(?:^|\/)(?:test|tests)\/|Tests?\.cs$/i.test(normalizedPath)
  if (!isTestFile) {
    lines.forEach((rawLine, idx) => {
      const ln = idx + 1
      const ml = maskCSharpComments(rawLine)
      if (/ServerCertificateCustomValidationCallback\s*=[\s\S]*=>\s*true|DangerousAcceptAnyServerCertificateValidator/.test(ml)) {
        addFinding({
          rule_id: 'CS-TLS-BYPASS',
          cwe_id: 'CWE-295',
          cwe_name: 'Improper Certificate Validation',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: ln,
          evidence_line: rawLine.trim().slice(0, 180),
          source_to_sink_trace: `line ${ln}: ServerCertificateCustomValidationCallback returns true`,
          semantic_basis: 'TLS certificate validation callback unconditionally accepts untrusted certificates.'
        })
      }
      if (/\b(?:MD5\.Create|MD5CryptoServiceProvider|SHA1\.Create|SHA1CryptoServiceProvider|DES\.Create|TripleDES\.Create)\b|CipherMode\.ECB\b/.test(ml)) {
        addFinding({
          rule_id: 'CS-WEAK-CRYPTO',
          cwe_id: 'CWE-327',
          cwe_name: 'Use of a Broken or Risky Cryptographic Algorithm',
          severity: 'MEDIUM',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'MEDIUM',
          line_number: ln,
          evidence_line: rawLine.trim().slice(0, 180),
          source_to_sink_trace: `line ${ln}: weak cryptographic primitive / ECB mode`,
          semantic_basis: 'Direct use of MD5, SHA-1, DES, 3DES, or CipherMode.ECB.'
        })
      }
      if (/DtdProcessing\.Parse\b/.test(ml)) {
        addFinding({
          rule_id: 'CS-XXE-DTD-PARSE',
          cwe_id: 'CWE-611',
          cwe_name: 'Improper Restriction of XML External Entity Reference',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: ln,
          evidence_line: rawLine.trim().slice(0, 180),
          source_to_sink_trace: `line ${ln}: DtdProcessing.Parse enabled`,
          semantic_basis: 'XmlReaderSettings configured with DtdProcessing.Parse allowing XXE expansion.'
        })
      }
      if (/new\s+(?:BinaryFormatter|SoapFormatter|NetDataContractSerializer)\s*\(|TypeNameHandling\.(?:All|Objects|Auto)\b/.test(ml)) {
        addFinding({
          rule_id: 'CS-DESERIALIZATION',
          cwe_id: 'CWE-502',
          cwe_name: 'Deserialization of Untrusted Data',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: ln,
          evidence_line: rawLine.trim().slice(0, 180),
          source_to_sink_trace: `line ${ln}: unsafe .NET formatter / TypeNameHandling`,
          semantic_basis: 'Use of BinaryFormatter/SoapFormatter/NetDataContractSerializer or polymorphic TypeNameHandling.'
        })
      }
    })
  }

  const { classNames, methods } = parseCSharpMethods(masked)

  for (let pass = 0; pass < 2; pass++) {
    const emitFindings = pass === 1
    for (const fn of methods) {
      const env: Env = new Map()
      const localTypes = new Map<string, string>()
      const paramOriginMap = new Map<string, number>()

      fn.params.forEach((p, idx) => {
        paramOriginMap.set(p.name, idx)
        if (p.typeName) localTypes.set(p.name, p.typeName)
        if (!emitFindings) {
          env.set(p.name, {
            tainted: true,
            sourceExpr: `param:${p.name}`,
            sourceLine: fn.startLine,
            hops: [`param ${p.name} in ${fn.className}.${fn.name}()`]
          })
        } else if (p.isHttpSource) {
          env.set(p.name, {
            tainted: true,
            sourceExpr: `HTTP action param ${p.name}`,
            sourceLine: fn.startLine,
            hops: [`line ${fn.startLine}: ASP.NET param ${p.name}`]
          })
        }
      })

      const returnsParamIdx = new Set<number>()
      let returnsFresh = false
      const sinksByParam: CSharpSinkSummary[] = []

      const recordParamSink = (
        st: TaintState,
        cwe_id: string,
        cwe_name: string,
        rule_id: string,
        severity: 'HIGH' | 'MEDIUM' | 'LOW',
        sinkName: string,
        absLine: number
      ) => {
        if (!st.sourceExpr.startsWith('param:')) return
        const pIdx = paramOriginMap.get(st.sourceExpr.slice(6))
        if (pIdx !== undefined) {
          sinksByParam.push({
            paramIdx: pIdx,
            cwe_id,
            cwe_name,
            rule_id,
            severity,
            sinkName,
            sinkLine: absLine,
            innerTrace: `${fn.className}.${fn.name}:${sinkName}@L${absLine}`
          })
        }
      }

      const checkStmtSinks = (stmtText: string, absLine: number, curEnv: Env) => {
        const evidence = (lines[absLine - 1] || stmtText).trim().slice(0, 180)

        // Property assignment sinks: `cmd.CommandText = ...` and `startInfo.Arguments = ...`
        const cmdTextM = /\.CommandText\s*=\s*([\s\S]+)$/.exec(stmtText)
        if (cmdTextM) {
          const st = evalCSharpExpr(cmdTextM[1], curEnv, absLine, localSummaries, fn.fieldTypes, localTypes, 'CWE-89')
          if (st?.tainted && (classifySqlConstruction(cmdTextM[1]) === 'STRING_BUILT' || SQL_KEYWORD_RE.test(cmdTextM[1]) || st.hops.some((h) => SQL_KEYWORD_RE.test(h)) || /\$"|\+/.test(cmdTextM[1]))) {
            if (emitFindings) {
              addFinding({
                rule_id: 'XTRIKE-DF-CS-SQLI',
                cwe_id: 'CWE-89',
                cwe_name: 'SQL Injection',
                severity: 'HIGH',
                finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                confidence: 'HIGH',
                line_number: absLine,
                evidence_line: evidence,
                source_to_sink_trace: `${st.hops.join(' -> ')} -> CommandText`,
                semantic_basis: `Tainted SQL command assigned to CommandText from ${st.sourceExpr}.`
              })
            } else {
              recordParamSink(st, 'CWE-89', 'SQL Injection', 'XTRIKE-DF-CS-SQLI', 'HIGH', 'CommandText', absLine)
            }
          } else if (emitFindings) {
            suppressedSinkLines.add(`CWE-89:${absLine}`)
          }
        }

        // Scan constructor `new SqlCommand(...)` / `new FileStream(...)` / `new ProcessStartInfo(...)` + method calls
        const callRe = /(?:new\s+)?([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\s*\(/g
        let cm: RegExpExecArray | null
        while ((cm = callRe.exec(stmtText)) !== null) {
          const callee = cm[1]
          const isNew = cm[0].startsWith('new')
          const openIdx = cm.index + cm[0].length - 1
          const balanced = readBalancedArgs(stmtText, openIdx)
          if (!balanced.closed) continue
          const args = splitTopLevelArgs(balanced.text)

          // Interprocedural helper/service summary
          const calleeSum = resolveCrossSummary(callee, localSummaries, fn.fieldTypes, localTypes)
          if (calleeSum && calleeSum.sinksByParam.length > 0) {
            for (const ss of calleeSum.sinksByParam) {
              if (ss.paramIdx < args.length) {
                const st = evalCSharpExpr(args[ss.paramIdx], curEnv, absLine, localSummaries, fn.fieldTypes, localTypes, ss.cwe_id)
                if (st?.tainted) {
                  if (emitFindings) {
                    const via = calleeSum.file ? `XFILE: ${calleeSum.file}::${calleeSum.className}.${calleeSum.name}()` : `call ${calleeSum.name}()`
                    addFinding({
                      rule_id: ss.rule_id,
                      cwe_id: ss.cwe_id,
                      cwe_name: ss.cwe_name,
                      severity: ss.severity,
                      finding_class: 'INTERPROCEDURAL_TAINT_CONFIRMED',
                      confidence: 'HIGH',
                      line_number: absLine,
                      evidence_line: evidence,
                      source_to_sink_trace: `${st.hops.join(' -> ')} -> ${via} -> ${ss.innerTrace}`,
                      semantic_basis: `Interprocedural taint flow from ${st.sourceExpr} through ${calleeSum.className}.${calleeSum.name} into ${ss.sinkName}.`
                    })
                  } else {
                    recordParamSink(st, ss.cwe_id, ss.cwe_name, ss.rule_id, ss.severity, ss.sinkName, absLine)
                  }
                }
              }
            }
          }

          // CWE-89: SqlCommand, FromSqlRaw, ExecuteSqlRaw, SqlQueryRaw
          if (
            ((isNew && /(?:SqlCommand|MySqlCommand|NpgsqlCommand|SqliteCommand)$/.test(callee)) ||
              /(?:^|\.)(?:FromSqlRaw|ExecuteSqlRaw|ExecuteSqlRawAsync|SqlQueryRaw)$/.test(callee)) &&
            args.length >= 1
          ) {
            const queryExpr = args[0]
            const st = evalCSharpExpr(queryExpr, curEnv, absLine, localSummaries, fn.fieldTypes, localTypes, 'CWE-89')
            if (st?.tainted && !emitFindings && st.sourceExpr.startsWith('param:')) {
              recordParamSink(st, 'CWE-89', 'SQL Injection', 'XTRIKE-DF-CS-SQLI', 'HIGH', callee, absLine)
            } else if (st?.tainted && (classifySqlConstruction(queryExpr) === 'STRING_BUILT' || SQL_KEYWORD_RE.test(queryExpr) || st.hops.some((h) => SQL_KEYWORD_RE.test(h)) || /\$"|\+|string\.Format/.test(queryExpr))) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-CS-SQLI',
                  cwe_id: 'CWE-89',
                  cwe_name: 'SQL Injection',
                  severity: 'HIGH',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted dataflow from ${st.sourceExpr} into non-parameterized SQL API ${callee}.`
                })
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-89:${absLine}`)
            }
          }

          // CWE-78: Process.Start / ProcessStartInfo
          if ((callee === 'Process.Start' || (isNew && callee === 'ProcessStartInfo')) && args.length >= 1) {
            const exeSt = evalCSharpExpr(args[0], curEnv, absLine, localSummaries, fn.fieldTypes, localTypes, 'CWE-78')
            const isShell = /"(?:cmd|cmd\.exe|powershell|powershell\.exe|sh|bash|\/bin\/sh|\/bin\/bash)"/i.test(args[0])
            const argSt =
              args.length >= 2 && (isShell || args.length === 2)
                ? evalCSharpExpr(args[1], curEnv, absLine, localSummaries, fn.fieldTypes, localTypes, 'CWE-78')
                : null
            const hit = exeSt || (isShell ? argSt : null)
            if (hit?.tainted) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-CS-CMDI',
                  cwe_id: 'CWE-78',
                  cwe_name: 'OS Command Injection',
                  severity: 'HIGH',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${hit.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted input from ${hit.sourceExpr} passed to OS process launcher ${callee}.`
                })
              } else {
                recordParamSink(hit, 'CWE-78', 'OS Command Injection', 'XTRIKE-DF-CS-CMDI', 'HIGH', callee, absLine)
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-78:${absLine}`)
            }
          }

          // CWE-22: Path Traversal
          if (
            (/^File\.(?:ReadAllText|ReadAllBytes|ReadAllLines|WriteAllText|WriteAllBytes|AppendAllText|OpenRead|OpenWrite|Open|Delete|Create)$/.test(callee) ||
              (isNew && /^(?:FileStream|StreamReader|StreamWriter)$/.test(callee))) &&
            args.length >= 1
          ) {
            const st = evalCSharpExpr(args[0], curEnv, absLine, localSummaries, fn.fieldTypes, localTypes, 'CWE-22')
            if (st?.tainted) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-CS-PATH',
                  cwe_id: 'CWE-22',
                  cwe_name: 'Path Traversal',
                  severity: 'HIGH',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted file path from ${st.sourceExpr} used in ${callee} without filename/prefix guard.`
                })
              } else {
                recordParamSink(st, 'CWE-22', 'Path Traversal', 'XTRIKE-DF-CS-PATH', 'HIGH', callee, absLine)
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-22:${absLine}`)
            }
          }

          // CWE-79: XSS
          const isHtmlContent = callee === 'Content' && args.length >= 2 && /text\/html/i.test(args[1])
          if (
            (/^(?:Response\.WriteAsync|Response\.Write|HttpContext\.Response\.WriteAsync|Html\.Raw)$/.test(callee) && args.length >= 1) ||
            isHtmlContent
          ) {
            const st = evalCSharpExpr(args[0], curEnv, absLine, localSummaries, fn.fieldTypes, localTypes, 'CWE-79')
            if (st?.tainted) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-CS-XSS',
                  cwe_id: 'CWE-79',
                  cwe_name: 'Cross-site Scripting (XSS)',
                  severity: 'MEDIUM',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Untrusted input from ${st.sourceExpr} rendered unencoded via ${callee}.`
                })
              } else {
                recordParamSink(st, 'CWE-79', 'Cross-site Scripting (XSS)', 'XTRIKE-DF-CS-XSS', 'MEDIUM', callee, absLine)
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-79:${absLine}`)
            }
          }

          // CWE-601: Open Redirect (LocalRedirect is safe)
          if (/^(?:Redirect|Response\.Redirect|RedirectPermanent)$/.test(callee) && args.length >= 1) {
            const st = evalCSharpExpr(args[0], curEnv, absLine, localSummaries, fn.fieldTypes, localTypes, 'CWE-601')
            if (st?.tainted) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-CS-REDIRECT',
                  cwe_id: 'CWE-601',
                  cwe_name: 'URL Redirection to Untrusted Site',
                  severity: 'MEDIUM',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted redirect URL from ${st.sourceExpr} passed to ${callee} without Url.IsLocalUrl check.`
                })
              } else {
                recordParamSink(st, 'CWE-601', 'URL Redirection to Untrusted Site', 'XTRIKE-DF-CS-REDIRECT', 'MEDIUM', callee, absLine)
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-601:${absLine}`)
            }
          }

          // CWE-918: SSRF
          if (/(?:HttpClient\.GetAsync|GetStringAsync|GetAsync|PostAsync|SendAsync)$/.test(callee) && args.length >= 1) {
            const st = evalCSharpExpr(args[0], curEnv, absLine, localSummaries, fn.fieldTypes, localTypes, 'CWE-918')
            if (st?.tainted) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-CS-SSRF',
                  cwe_id: 'CWE-918',
                  cwe_name: 'Server-Side Request Forgery (SSRF)',
                  severity: 'HIGH',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted URL from ${st.sourceExpr} passed to outbound HTTP client ${callee}.`
                })
              } else {
                recordParamSink(st, 'CWE-918', 'Server-Side Request Forgery (SSRF)', 'XTRIKE-DF-CS-SSRF', 'HIGH', callee, absLine)
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-918:${absLine}`)
            }
          }
        }
      }

      const execBlock = (blockText: string, baseLine: number, curEnv: Env): boolean => {
        const stmts = splitTopLevelBlocks(blockText)
        let terminated = false
        for (const st of stmts) {
          if (terminated) break
          const s = st.text
          const absLine = baseLine + lineNumberAt(blockText, st.startOffset) - 1

          const ifM = /^if\s*\(([\s\S]+?)\)\s*\{/.exec(s)
          if (ifM) {
            const openIdx = s.indexOf('{')
            const closeIdx = findMatchingBrace(s, openIdx)
            const cond = ifM[1]
            const envT = cloneEnv(curEnv)
            const termT = execBlock(s.slice(openIdx + 1, closeIdx), absLine + lineNumberAt(s, openIdx) - 1, envT)

            const envE = cloneEnv(curEnv)
            let termE = false
            const afterElse = s.slice(closeIdx + 1).trim()
            if (afterElse.startsWith('else')) {
              const eOpen = afterElse.indexOf('{')
              if (eOpen >= 0) {
                const eClose = findMatchingBrace(afterElse, eOpen)
                const elseOffset = s.indexOf(afterElse, closeIdx + 1) + eOpen
                termE = execBlock(afterElse.slice(eOpen + 1, eClose), absLine + lineNumberAt(s, elseOffset) - 1, envE)
              }
            }

            if (termT && !termE) {
              applyCSharpGuardCondition(cond, envE)
              curEnv.clear()
              envE.forEach((v, k) => curEnv.set(k, v))
            } else if (!termT && termE) {
              curEnv.clear()
              envT.forEach((v, k) => curEnv.set(k, v))
            } else if (termT && termE) {
              terminated = true
            } else {
              const joined = joinEnv(envT, envE)
              curEnv.clear()
              joined.forEach((v, k) => curEnv.set(k, v))
            }
            continue
          }

          // Generic block wrappers (`for`, `foreach`, `while`, `using (...) { ... }`, `try { ... }`)
          const blkM = /^(?:for|foreach|while|using|try)\b[\s\S]*?\{/.exec(s)
          if (blkM) {
            const openIdx = s.indexOf('{')
            const closeIdx = findMatchingBrace(s, openIdx)
            execBlock(s.slice(openIdx + 1, closeIdx), absLine + lineNumberAt(s, openIdx) - 1, curEnv)
            continue
          }

          // `var repo = new UserRepository(...)` type tracking
          const newTypeM = /^(?:var|[A-Za-z_][\w.<>]*)\s+([A-Za-z_]\w*)\s*=\s*new\s+([A-Za-z_]\w*)\s*\(/.exec(s)
          if (newTypeM) localTypes.set(newTypeM[1], newTypeM[2])

          // Assignments `[var|string|...] x = rhs`
          const assignM = /^(?:(?:var|string|dynamic|object|StringBuilder)\s+)?([A-Za-z_]\w*)\s*=\s*([\s\S]+)$/.exec(s)
          if (assignM && !s.startsWith('return ')) {
            const lhs = assignM[1]
            const rhs = assignM[2].trim()
            checkStmtSinks(rhs, absLine, curEnv)
            const taint = evalCSharpExpr(rhs, curEnv, absLine, localSummaries, fn.fieldTypes, localTypes)
            if (taint?.tainted) {
              curEnv.set(lhs, { ...cloneState(taint), hops: [...taint.hops, `line ${absLine}: ${lhs}`] })
            } else {
              curEnv.delete(lhs)
            }
            continue
          }

          // `sb.Append(...)` / `sb.AppendLine(...)`
          const sbM = /^([A-Za-z_]\w*)\.Append(?:Line|Format)?\s*\(([\s\S]+)\)$/.exec(s)
          if (sbM) {
            const taint = evalCSharpExpr(sbM[2], curEnv, absLine, localSummaries, fn.fieldTypes, localTypes)
            if (taint?.tainted) {
              curEnv.set(sbM[1], { ...cloneState(taint), hops: [...taint.hops, `line ${absLine}: ${sbM[1]}.Append`] })
            }
            continue
          }

          // `return expr`
          const retM = /^return(?:\s+([\s\S]+))?$/.exec(s)
          if (retM) {
            if (retM[1]) {
              checkStmtSinks(retM[1], absLine, curEnv)
              const taint = evalCSharpExpr(retM[1], curEnv, absLine, localSummaries, fn.fieldTypes, localTypes)
              if (taint?.tainted) {
                if (taint.sourceExpr.startsWith('param:')) {
                  const pIdx = paramOriginMap.get(taint.sourceExpr.slice(6))
                  if (pIdx !== undefined) returnsParamIdx.add(pIdx)
                } else {
                  returnsFresh = true
                }
              }
            }
            terminated = true
            continue
          }

          if (/^throw\b/.test(s)) {
            terminated = true
            continue
          }

          checkStmtSinks(s, absLine, curEnv)
        }
        return terminated
      }

      execBlock(fn.body, fn.bodyStartLine, env)

      if (!emitFindings) {
        const summary: CSharpFuncSummary = {
          name: fn.name,
          className: fn.className,
          namespaceName,
          file: normalizedPath,
          params: fn.params.map((p) => p.name),
          returnsParamIdx: [...returnsParamIdx],
          returnsFresh,
          sinksByParam
        }
        localSummaries.set(`${fn.className}.${fn.name}`, summary)
        exportedSummaries.set(`${fn.className}.${fn.name}`, summary)
        localSummaries.set(fn.name, summary)
      }
    }
  }

  return {
    findings,
    suppressions,
    suppressedSinkLines,
    analyzedLanguage: 'csharp',
    namespaceName,
    classNames,
    exportedSummaries
  }
}

export function analyzeCSharpProject(
  files: Array<{ path: string; content: string }>,
  options: { rounds?: number; maxParticipants?: number } = {}
): ProjectCrossFileResult {
  const csFiles = files
    .map((f) => ({ path: f.path.replace(/\\/g, '/').replace(/^\.\//, ''), content: f.content }))
    .filter((f) => /\.cs$/i.test(f.path) && !/(?:^|\/)(?:test|tests)\/|Tests?\.cs$/i.test(f.path))

  const out: ProjectCrossFileResult = {
    findings: new Map(),
    participants: 0,
    rounds: 0,
    exported_functions: 0,
    skipped_reason: null
  }
  if (csFiles.length < 2) {
    out.skipped_reason = 'FEWER_THAN_2_CS_FILES'
    return out
  }

  // First pass to discover classes & namespaces per file
  const classToFile = new Map<string, string>()
  const nsToFiles = new Map<string, Set<string>>()
  const fileInfo = new Map<string, { ns: string; classes: string[]; usings: string[] }>()

  for (const f of csFiles) {
    const nsM = /\bnamespace\s+([A-Za-z_][\w.]*)/.exec(f.content)
    const ns = nsM ? nsM[1] : 'Global'
    const classes: string[] = []
    const clsRe = /\b(?:class|record|struct)\s+([A-Za-z_]\w*)/g
    let m: RegExpExecArray | null
    while ((m = clsRe.exec(f.content)) !== null) {
      classes.push(m[1])
      classToFile.set(m[1], f.path)
    }
    const set = nsToFiles.get(ns) || new Set<string>()
    set.add(f.path)
    nsToFiles.set(ns, set)

    const usings: string[] = []
    const uRe = /(?:^|\n)\s*using\s+([A-Za-z_][\w.]*)\s*;/g
    while ((m = uRe.exec(f.content)) !== null) usings.push(m[1])
    fileInfo.set(f.path, { ns, classes, usings })
  }

  // Link files that share a namespace, import another file's namespace, or mention another file's class name
  const participantPaths = new Set<string>()
  const edgesByFile = new Map<string, Set<string>>()
  for (const f of csFiles) {
    const info = fileInfo.get(f.path)!
    const targets = new Set<string>()
    for (const p of nsToFiles.get(info.ns) || []) {
      if (p !== f.path) targets.add(p)
    }
    for (const u of info.usings) {
      for (const p of nsToFiles.get(u) || []) {
        if (p !== f.path) targets.add(p)
      }
    }
    for (const [clsName, targetPath] of classToFile) {
      if (targetPath !== f.path && new RegExp(`\\b${clsName}\\b`).test(f.content)) {
        targets.add(targetPath)
      }
    }
    if (targets.size > 0) {
      participantPaths.add(f.path)
      targets.forEach((t) => participantPaths.add(t))
      edgesByFile.set(f.path, targets)
    }
  }

  const participants = csFiles.filter((f) => participantPaths.has(f.path)).slice(0, options.maxParticipants ?? 400)
  out.participants = participants.length
  if (participants.length < 2) {
    out.skipped_reason = 'NO_CROSS_FILE_CS_LINKS'
    return out
  }

  const rounds = options.rounds ?? 3
  let exportedByFile = new Map<string, Map<string, CSharpFuncSummary>>()
  let final = new Map<string, CSharpFileAnalysisResult>()

  for (let r = 0; r < rounds; r++) {
    const nextExported = new Map<string, Map<string, CSharpFuncSummary>>()
    final = new Map()
    for (const f of participants) {
      const ext = new Map<string, CSharpFuncSummary>()
      for (const targetFile of edgesByFile.get(f.path) || []) {
        const tMap = exportedByFile.get(targetFile)
        if (!tMap) continue
        for (const [k, sum] of tMap) ext.set(k, sum)
      }
      const res = analyzeCSharpDataflow(f.path, f.content, ext)
      final.set(f.path, res)
      nextExported.set(f.path, res.exportedSummaries)
    }
    exportedByFile = nextExported
    out.rounds = r + 1
  }

  let expCount = 0
  for (const m of exportedByFile.values()) expCount += m.size
  out.exported_functions = expCount

  for (const [p, res] of final) {
    const xf = res.findings.filter((x) => x.source_to_sink_trace.includes('XFILE:'))
    if (xf.length > 0) out.findings.set(p, xf)
  }
  return out
}
