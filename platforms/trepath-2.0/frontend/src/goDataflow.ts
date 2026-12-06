/**
 * TrePath / XTRIKE Go Intraprocedural & Cross-File Dataflow Engine (`TP228-GO`).
 *
 * Covers Go HTTP/CLI sources (`net/http`, `gorilla/mux`, `gin`, `echo`, `fiber`, `os.Args`),
 * assignment/string/container/struct-decode propagation, dominating guards and numeric/sanitizer
 * kills, sink detection (CWE-89 SQLi, CWE-78 CMDi, CWE-22 Path Traversal, CWE-79 XSS,
 * CWE-601 Open Redirect, CWE-918 SSRF), deterministic crypto/TLS patterns, and 3-round
 * cross-file package/import summary propagation (`XFILE:`).
 */
import type {
  DataflowAnalysisResult,
  DataflowFinding,
  DataflowSuppression,
  ProjectCrossFileResult,
  TaintState
} from './dataflowEngine.js'
import { classifySqlConstruction, readBalancedArgs, splitTopLevelArgs } from './staticSemantics.js'

export interface GoSinkSummary {
  paramIdx: number
  cwe_id: string
  cwe_name: string
  rule_id: string
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  sinkName: string
  sinkLine: number
  innerTrace: string
}

export interface GoFuncSummary {
  name: string
  pkg: string
  file: string
  params: string[]
  returnsParamIdx: number[]
  returnsFresh: boolean
  sinksByParam: GoSinkSummary[]
}

export interface GoFileAnalysisResult extends DataflowAnalysisResult {
  packageName: string
  exportedSummaries: Map<string, GoFuncSummary>
}

type Env = Map<string, TaintState>

const NUMERIC_KILL_RE =
  /^(?:strconv\.(?:Atoi|ParseInt|ParseUint|ParseFloat|ParseBool)|len|cap|int|int64|uint|float64|bool|json\.Marshal)$/i

const CWE_SANITIZERS: Record<string, RegExp> = {
  'CWE-79': /^(?:html\.EscapeString|template\.HTMLEscapeString|template\.JSEscapeString|url\.QueryEscape|url\.PathEscape)$/i,
  'CWE-22': /^(?:filepath\.Base|path\.Base)$/i,
  'CWE-89': /^(?:strconv\.(?:Atoi|ParseInt|ParseUint|ParseFloat))$/i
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
  for (const [k, v] of a) {
    if (v.tainted) out.set(k, cloneState(v))
  }
  for (const [k, v] of b) {
    if (v.tainted && !out.has(k)) out.set(k, cloneState(v))
  }
  return out
}

function isStringLiteral(expr: string): boolean {
  const t = expr.trim()
  return (
    (t.startsWith('"') && t.endsWith('"') && !t.slice(1, -1).includes('"')) ||
    (t.startsWith('`') && t.endsWith('`') && !t.slice(1, -1).includes('`'))
  )
}

function maskGoComments(src: string): string {
  const out: string[] = []
  let i = 0
  let quote: string | null = null
  while (i < src.length) {
    const ch = src[i]
    const nx = src[i + 1]
    if (quote) {
      out.push(ch)
      if (quote !== '`' && ch === '\\' && i + 1 < src.length) {
        out.push(src[i + 1])
        i += 2
        continue
      }
      if (ch === quote) quote = null
      i++
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch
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
      if (quote !== '`' && ch === '\\') {
        i++
        continue
      }
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') {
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

function parseGoParams(raw: string): string[] {
  const trimmed = raw.trim()
  if (!trimmed) return []
  const parts = splitTopLevelArgs(trimmed)
  const names: string[] = []
  const pendingNames: string[] = []
  for (const part of parts) {
    const tokens = part.trim().split(/\s+/).filter(Boolean)
    if (tokens.length === 0) continue
    if (tokens.length === 1) {
      // Grouped parameter name without type yet, e.g. `(a, b string)` -> `a`
      if (/^[A-Za-z_]\w*$/.test(tokens[0]) && !/^(?:string|int|int64|bool|byte|rune|error|any)$/.test(tokens[0])) {
        pendingNames.push(tokens[0])
      }
    } else {
      for (const p of pendingNames) names.push(p)
      pendingNames.length = 0
      if (/^[A-Za-z_]\w*$/.test(tokens[0])) names.push(tokens[0])
    }
  }
  return names
}

interface GoFuncDecl {
  name: string
  receiverVar: string | null
  params: string[]
  startLine: number
  body: string
  bodyStartLine: number
}

function parseGoFunctions(masked: string): GoFuncDecl[] {
  const funcs: GoFuncDecl[] = []
  const re = /(?:^|[\r\n])\s*func\s+(?:\(([^)]*)\)\s+)?([A-Za-z_]\w*)\s*\(([^)]*)\)[^{;\r\n]*\{/g
  let m: RegExpExecArray | null
  while ((m = re.exec(masked)) !== null) {
    const openBrace = masked.indexOf('{', m.index + m[0].length - 1)
    if (openBrace < 0) continue
    const closeBrace = findMatchingBrace(masked, openBrace)
    let receiverVar: string | null = null
    if (m[1]) {
      const rTok = m[1].trim().split(/\s+/)[0]
      if (rTok && /^[A-Za-z_]\w*$/.test(rTok)) receiverVar = rTok
    }
    funcs.push({
      name: m[2],
      receiverVar,
      params: parseGoParams(m[3]),
      startLine: lineNumberAt(masked, m.index),
      body: masked.slice(openBrace + 1, closeBrace),
      bodyStartLine: lineNumberAt(masked, openBrace)
    })
    re.lastIndex = closeBrace + 1
  }
  return funcs
}

function isGoSourceExpr(expr: string): string | null {
  const s = expr.trim()
  if (/\b\w+\.URL\.Query\s*\(\s*\)(?:\.Get\s*\(|\[)/.test(s)) return s
  if (/\b\w+\.URL\.(?:RawQuery|Path|RequestURI)\b/.test(s)) return s
  if (/\b\w+\.(?:FormValue|PostFormValue)\s*\(/.test(s)) return s
  if (/\b\w+\.(?:Form|PostForm|Header)\.Get\s*\(/.test(s)) return s
  if (/\b\w+\.Cookie\s*\(/.test(s)) return s
  if (/\bmux\.Vars\s*\([^)]+\)\s*\[/.test(s)) return s
  if (/\b\w+\.(?:Query|DefaultQuery|Param|PostForm|GetHeader|QueryParam|Params)\s*\(/.test(s)) return s
  if (/\b(?:io|ioutil)\.ReadAll\s*\(\s*\w+\.Body\s*\)/.test(s)) return s
  if (/\bos\.Args\b/.test(s)) return s
  return null
}

function extractIdentifiers(expr: string): string[] {
  // Strip string literals first so identifiers inside `"..."` are ignored
  const noStr = expr.replace(/"(?:\\.|[^"\\])*"|`[^`]*`|'(?:\\.|[^'\\])'/g, ' ')
  const ids = new Set<string>()
  const re = /\b([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?)\b/g
  let m: RegExpExecArray | null
  while ((m = re.exec(noStr)) !== null) {
    const id = m[1]
    ids.add(id)
    const root = id.split('.')[0]
    ids.add(root)
  }
  return [...ids]
}

function evalGoExpr(expr: string, env: Env, lineNum: number, summaries: Map<string, GoFuncSummary>, cweHint?: string): TaintState | null {
  const trimmed = expr.trim()
  if (!trimmed || isStringLiteral(trimmed)) return null

  // Check sanitizer / call wrapper at outer call level BEFORE substring source scan
  const callM = /^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\s*\(/.exec(trimmed)
  if (callM) {
    const fnName = callM[1]
    const openIdx = callM[0].length - 1
    const balanced = readBalancedArgs(trimmed, openIdx)
    if (balanced.closed && openIdx + balanced.text.length + 2 === trimmed.length && !isGoSourceExpr(fnName + '(')) {
      if (NUMERIC_KILL_RE.test(fnName)) return null
      const sanCwe = Object.entries(CWE_SANITIZERS).find(([, re]) => re.test(fnName))?.[0]
      if (sanCwe) {
        if (cweHint === sanCwe) return null
        const args = splitTopLevelArgs(balanced.text)
        for (const a of args) {
          const inner = evalGoExpr(a, env, lineNum, summaries, cweHint)
          if (inner?.tainted) return { ...cloneState(inner), guardedBy: sanCwe }
        }
        return null
      }
      // Interprocedural function summary call
      const sum = summaries.get(fnName) || summaries.get(fnName.split('.').pop() || '')
      if (sum) {
        const args = splitTopLevelArgs(balanced.text)
        for (const pIdx of sum.returnsParamIdx) {
          if (pIdx < args.length) {
            const inner = evalGoExpr(args[pIdx], env, lineNum, summaries, cweHint)
            if (inner?.tainted) {
              const hops = [...inner.hops]
              if (sum.file) hops.push(`XFILE: ${sum.file}::${sum.name}()`)
              else hops.push(`line ${lineNum}: ${sum.name}()`)
              return { ...inner, hops }
            }
          }
        }
        if (sum.returnsFresh) {
          return {
            tainted: true,
            sourceExpr: `${sum.name}()`,
            sourceLine: lineNum,
            hops: [sum.file ? `XFILE: ${sum.file}::${sum.name}()` : `line ${lineNum}: ${sum.name}()`]
          }
        }
        // Only propagated via summary; do not re-taint via unrelated args if summary tracked params
        return null
      }
      // Standard safe formatting/string builders propagate arg taint unless cwe-sanitized
      const args = splitTopLevelArgs(balanced.text)
      for (let i = 0; i < args.length; i++) {
        // For fmt.Sprintf(fmt, args...), format literal at index 0 is constant; check args
        const st = evalGoExpr(args[i], env, lineNum, summaries, cweHint)
        if (st?.tainted) return st
      }
      return null
    }
  }

  const srcMatch = isGoSourceExpr(trimmed)
  if (srcMatch) {
    return {
      tainted: true,
      sourceExpr: srcMatch.slice(0, 60),
      sourceLine: lineNum,
      hops: [`line ${lineNum}: ${srcMatch.slice(0, 48)}`]
    }
  }

  // Check identifier / concatenation expressions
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
  // Splits statements by top-level newlines or semicolons while keeping `{ ... }` blocks intact
  const stmts: Array<{ text: string; startOffset: number }> = []
  let depth = 0
  let parenDepth = 0
  let quote: string | null = null
  let start = 0
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]
    if (quote) {
      if (quote !== '`' && ch === '\\') {
        i++
        continue
      }
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch
      continue
    }
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0 && parenDepth === 0) {
        // Peek ahead for `else`
        const rest = body.slice(i + 1)
        if (/^\s*else\b/.test(rest)) continue
        const chunk = body.slice(start, i + 1).trim()
        if (chunk) stmts.push({ text: chunk, startOffset: start })
        start = i + 1
      }
    } else if (ch === '(') parenDepth++
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1)
    else if (depth === 0 && parenDepth === 0 && (ch === '\n' || ch === ';')) {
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
  if (scope === 'ALL') {
    env.delete(varName)
  } else {
    env.set(varName, { ...cur, guardedBy: scope })
  }
}

function applyGoGuardCondition(cond: string, env: Env) {
  // Early-exit error/allowlist checks: `if !allowed[x] { return }`, `if strings.Contains(x, "..") { return }`
  const mapM = /!\s*\w+\[\s*([A-Za-z_]\w*)\s*\]/.exec(cond)
  if (mapM) neutralizeVar(env, mapM[1], 'ALL')

  const dotDotM = /strings\.Contains\s*\(\s*([A-Za-z_]\w*)\s*,\s*"\.\."\s*\)/.exec(cond)
  if (dotDotM) neutralizeVar(env, dotDotM[1], 'CWE-22')

  const prefixM = /!\s*strings\.HasPrefix\s*\(\s*(?:filepath\.Clean\s*\(\s*)?([A-Za-z_]\w*)/.exec(cond)
  if (prefixM) {
    neutralizeVar(env, prefixM[1], 'CWE-22')
    neutralizeVar(env, prefixM[1], 'CWE-601')
  }

  const reM = /!\s*\w+\.MatchString\s*\(\s*([A-Za-z_]\w*)\s*\)/.exec(cond)
  if (reM) neutralizeVar(env, reM[1], 'ALL')

  const atoiErrM = /strconv\.(?:Atoi|ParseInt|ParseUint|ParseFloat)\s*\(\s*([A-Za-z_]\w*)/.exec(cond)
  if (atoiErrM && /err\s*!=\s*nil/.test(cond)) neutralizeVar(env, atoiErrM[1], 'ALL')
}

export function analyzeGoDataflow(
  filePath: string,
  content: string,
  externalSummaries: Map<string, GoFuncSummary> = new Map()
): GoFileAnalysisResult {
  const normalizedPath = filePath.replace(/\\/g, '/')
  const lines = content.split(/\r?\n/)
  const masked = maskGoComments(content)
  const pkgM = /(?:^|[\r\n])\s*package\s+([A-Za-z_]\w*)/.exec(masked)
  const packageName = pkgM ? pkgM[1] : 'main'

  const findings: DataflowFinding[] = []
  const suppressions: DataflowSuppression[] = []
  const suppressedSinkLines = new Set<string>()
  const exportedSummaries = new Map<string, GoFuncSummary>()
  const localSummaries = new Map<string, GoFuncSummary>(externalSummaries)

  const seenFindingKeys = new Set<string>()
  const addFinding = (f: DataflowFinding) => {
    const key = `${f.cwe_id}:${f.line_number}:${f.rule_id}`
    if (seenFindingKeys.has(key)) return
    seenFindingKeys.add(key)
    findings.push(f)
  }

  // Deterministic crypto / TLS checks (skip _test.go files)
  const isTestFile = /_test\.go$/i.test(normalizedPath)
  if (!isTestFile) {
    lines.forEach((rawLine, idx) => {
      const ln = idx + 1
      const maskedLine = maskGoComments(rawLine)
      if (/InsecureSkipVerify\s*:\s*true/.test(maskedLine)) {
        addFinding({
          rule_id: 'GO-TLS-SKIP-VERIFY',
          cwe_id: 'CWE-295',
          cwe_name: 'Improper Certificate Validation',
          severity: 'HIGH',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'HIGH',
          line_number: ln,
          evidence_line: rawLine.trim().slice(0, 180),
          source_to_sink_trace: `line ${ln}: tls.Config{InsecureSkipVerify: true}`,
          semantic_basis: 'AST/syntax match on TLS configuration disabling server certificate verification.'
        })
      }
      if (/\b(?:des\.NewCipher|rc4\.NewCipher|md5\.New|md5\.Sum|sha1\.New|sha1\.Sum)\s*\(/.test(maskedLine)) {
        addFinding({
          rule_id: 'GO-WEAK-CRYPTO',
          cwe_id: 'CWE-327',
          cwe_name: 'Use of a Broken or Risky Cryptographic Algorithm',
          severity: 'MEDIUM',
          finding_class: 'PATTERN_CANDIDATE',
          confidence: 'MEDIUM',
          line_number: ln,
          evidence_line: rawLine.trim().slice(0, 180),
          source_to_sink_trace: `line ${ln}: weak cryptographic primitive call`,
          semantic_basis: 'Direct invocation of MD5/SHA-1/DES/RC4 primitive in Go source.'
        })
      }
    })
  }

  const funcs = parseGoFunctions(masked)

  // Seed stub summaries for param-based analysis over up to 2 intra-file passes
  for (let pass = 0; pass < 2; pass++) {
    const emitFindings = pass === 1
    for (const fn of funcs) {
      const env: Env = new Map()
      const paramOriginMap = new Map<string, number>()
      fn.params.forEach((p, idx) => {
        paramOriginMap.set(p, idx)
        if (!emitFindings) {
          env.set(p, {
            tainted: true,
            sourceExpr: `param:${p}`,
            sourceLine: fn.startLine,
            hops: [`param ${p} in ${fn.name}()`]
          })
        } else {
          // Exported HTTP handler conventions: check if param names/types are request pointers in signature, handled by evalGoExpr
        }
      })

      const returnsParamIdx = new Set<number>()
      let returnsFresh = false
      const sinksByParam: GoSinkSummary[] = []
      let jsonResponseHeader = false

      const checkCallSinks = (stmtText: string, absLine: number, curEnv: Env) => {
        const evidence = (lines[absLine - 1] || stmtText).trim().slice(0, 180)
        // Track response Content-Type headers for XSS noise suppression
        if (/Header\s*\(\s*\)\.Set\s*\(\s*"Content-Type"\s*,\s*"application\/json/i.test(stmtText)) {
          jsonResponseHeader = true
        }

        // Scan function/method calls on this line
        const callRe = /([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\s*\(/g
        let cm: RegExpExecArray | null
        while ((cm = callRe.exec(stmtText)) !== null) {
          const callee = cm[1]
          const openIdx = cm.index + cm[0].length - 1
          const balanced = readBalancedArgs(stmtText, openIdx)
          if (!balanced.closed) continue
          const args = splitTopLevelArgs(balanced.text)

          // Interprocedural sink propagation from summary map
          const calleeSum = localSummaries.get(callee) || localSummaries.get(callee.split('.').pop() || '')
          if (calleeSum && calleeSum.sinksByParam.length > 0) {
            for (const ss of calleeSum.sinksByParam) {
              if (ss.paramIdx < args.length) {
                const st = evalGoExpr(args[ss.paramIdx], curEnv, absLine, localSummaries, ss.cwe_id)
                if (st?.tainted) {
                  if (emitFindings) {
                    const via = calleeSum.file ? `XFILE: ${calleeSum.file}::${calleeSum.name}()` : `call ${calleeSum.name}()`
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
                      semantic_basis: `Interprocedural taint flow from ${st.sourceExpr} through ${calleeSum.name} into ${ss.sinkName}.`
                    })
                  } else if (st.sourceExpr.startsWith('param:')) {
                    const pName = st.sourceExpr.slice('param:'.length)
                    const pIdx = paramOriginMap.get(pName)
                    if (pIdx !== undefined) sinksByParam.push({ ...ss, paramIdx: pIdx })
                  }
                }
              }
            }
          }

          // CWE-89: database/sql & GORM Raw/Where (ignore URL.Query())
          if (
            /(?:^|\.)(?:Query|QueryRow|QueryContext|QueryRowContext|Exec|ExecContext|Raw)$/.test(callee) &&
            !/URL\.Query$/i.test(callee) &&
            args.length >= 1
          ) {
            const qIdx = callee.endsWith('Context') ? 1 : 0
            if (qIdx < args.length) {
              const queryExpr = args[qIdx]
              const st = evalGoExpr(queryExpr, curEnv, absLine, localSummaries, 'CWE-89')
              if (st?.tainted) {
                const sqlShape = classifySqlConstruction(queryExpr)
                const looksLikeSql = sqlShape === 'STRING_BUILT' || SQL_KEYWORD_RE.test(queryExpr) || st.hops.some((h) => SQL_KEYWORD_RE.test(h)) || /fmt\.Sprintf|\+/.test(queryExpr)
                if (!emitFindings && st.sourceExpr.startsWith('param:')) {
                  const pIdx = paramOriginMap.get(st.sourceExpr.slice(6))
                  if (pIdx !== undefined) {
                    sinksByParam.push({
                      paramIdx: pIdx,
                      cwe_id: 'CWE-89',
                      cwe_name: 'SQL Injection',
                      rule_id: 'XTRIKE-DF-GO-SQLI',
                      severity: 'HIGH',
                      sinkName: callee,
                      sinkLine: absLine,
                      innerTrace: `${callee}@L${absLine}`
                    })
                  }
                } else if (looksLikeSql) {
                  if (emitFindings) {
                    addFinding({
                      rule_id: 'XTRIKE-DF-GO-SQLI',
                      cwe_id: 'CWE-89',
                      cwe_name: 'SQL Injection',
                      severity: 'HIGH',
                      finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                      confidence: 'HIGH',
                      line_number: absLine,
                      evidence_line: evidence,
                      source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                      semantic_basis: `Tainted dataflow from ${st.sourceExpr} into non-parameterized SQL query argument of ${callee}.`
                    })
                  }
                } else if (emitFindings) {
                  suppressedSinkLines.add(`CWE-89:${absLine}`)
                }
              } else if (emitFindings) {
                suppressedSinkLines.add(`CWE-89:${absLine}`)
              }
            }
          }

          // CWE-78: os/exec Command / CommandContext
          if (/(?:^|\.)(?:exec\.Command|exec\.CommandContext|Command|CommandContext)$/.test(callee) && args.length >= 1) {
            const isExec = callee.includes('exec.') || /exec\.Command/.test(stmtText)
            if (isExec) {
              const cmdIdx = callee.endsWith('Context') ? 1 : 0
              const cmdArg = args[cmdIdx] || ''
              const cmdTaint = evalGoExpr(cmdArg, curEnv, absLine, localSummaries, 'CWE-78')
              const isShell = /"(?:sh|bash|\/bin\/sh|\/bin\/bash|cmd|cmd\.exe|powershell)"/i.test(cmdArg.trim())
              let shellPayloadTaint: TaintState | null = null
              if (isShell) {
                for (let k = cmdIdx + 1; k < args.length; k++) {
                  const st = evalGoExpr(args[k], curEnv, absLine, localSummaries, 'CWE-78')
                  if (st?.tainted) {
                    shellPayloadTaint = st
                    break
                  }
                }
              }
              const hit = cmdTaint || shellPayloadTaint
              if (hit?.tainted) {
                if (emitFindings) {
                  addFinding({
                    rule_id: 'XTRIKE-DF-GO-CMDI',
                    cwe_id: 'CWE-78',
                    cwe_name: 'OS Command Injection',
                    severity: 'HIGH',
                    finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                    confidence: 'HIGH',
                    line_number: absLine,
                    evidence_line: evidence,
                    source_to_sink_trace: `${hit.hops.join(' -> ')} -> ${callee}()`,
                    semantic_basis: `Tainted dataflow from ${hit.sourceExpr} into OS command execution (${callee}).`
                  })
                } else if (hit.sourceExpr.startsWith('param:')) {
                  const pIdx = paramOriginMap.get(hit.sourceExpr.slice(6))
                  if (pIdx !== undefined) {
                    sinksByParam.push({
                      paramIdx: pIdx,
                      cwe_id: 'CWE-78',
                      cwe_name: 'OS Command Injection',
                      rule_id: 'XTRIKE-DF-GO-CMDI',
                      severity: 'HIGH',
                      sinkName: callee,
                      sinkLine: absLine,
                      innerTrace: `${callee}@L${absLine}`
                    })
                  }
                }
              } else if (emitFindings) {
                suppressedSinkLines.add(`CWE-78:${absLine}`)
              }
            }
          }

          // CWE-22: Path Traversal
          if (/^(?:os\.(?:Open|OpenFile|ReadFile|WriteFile|Create|Remove|RemoveAll)|ioutil\.(?:ReadFile|WriteFile)|http\.ServeFile)$/.test(callee)) {
            const pIdx = callee === 'http.ServeFile' ? 2 : 0
            if (pIdx < args.length) {
              const st = evalGoExpr(args[pIdx], curEnv, absLine, localSummaries, 'CWE-22')
              if (st?.tainted) {
                if (emitFindings) {
                  addFinding({
                    rule_id: 'XTRIKE-DF-GO-PATH',
                    cwe_id: 'CWE-22',
                    cwe_name: 'Path Traversal',
                    severity: 'HIGH',
                    finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                    confidence: 'HIGH',
                    line_number: absLine,
                    evidence_line: evidence,
                    source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                    semantic_basis: `Tainted file path from ${st.sourceExpr} passed to ${callee} without basename/prefix containment guard.`
                  })
                } else if (st.sourceExpr.startsWith('param:')) {
                  const prIdx = paramOriginMap.get(st.sourceExpr.slice(6))
                  if (prIdx !== undefined) {
                    sinksByParam.push({
                      paramIdx: prIdx,
                      cwe_id: 'CWE-22',
                      cwe_name: 'Path Traversal',
                      rule_id: 'XTRIKE-DF-GO-PATH',
                      severity: 'HIGH',
                      sinkName: callee,
                      sinkLine: absLine,
                      innerTrace: `${callee}@L${absLine}`
                    })
                  }
                }
              } else if (emitFindings) {
                suppressedSinkLines.add(`CWE-22:${absLine}`)
              }
            }
          }

          // CWE-79: XSS (template.HTML, fmt.Fprintf(w, ...), w.Write(...), io.WriteString(w, ...), c.Data(..., "text/html", ...))
          const isTemplateHtml = callee === 'template.HTML'
          const isResponseWrite =
            !jsonResponseHeader &&
            ((/^(?:fmt\.Fprint|fmt\.Fprintf|fmt\.Fprintln|io\.WriteString)$/.test(callee) && args.length >= 2 && /^(?:w|rw|resp|res|c\.Writer)$/.test(args[0].trim())) ||
              (/^(?:w|rw|resp|res)\.Write$/.test(callee) && args.length >= 1) ||
              (/\.Data$/.test(callee) && args.length >= 3 && /text\/html/i.test(args[1])))
          if (isTemplateHtml || isResponseWrite) {
            const targetArgs = isTemplateHtml ? [args[0] || ''] : callee.endsWith('.Data') ? [args[2] || ''] : callee.endsWith('.Write') ? [args[0] || ''] : args.slice(1)
            let hitXss = false
            for (const a of targetArgs) {
              const st = evalGoExpr(a, curEnv, absLine, localSummaries, 'CWE-79')
              if (st?.tainted) {
                hitXss = true
                if (emitFindings) {
                  addFinding({
                    rule_id: 'XTRIKE-DF-GO-XSS',
                    cwe_id: 'CWE-79',
                    cwe_name: 'Cross-site Scripting (XSS)',
                    severity: 'MEDIUM',
                    finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                    confidence: 'HIGH',
                    line_number: absLine,
                    evidence_line: evidence,
                    source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                    semantic_basis: `Untrusted input from ${st.sourceExpr} rendered unescaped via ${callee}.`
                  })
                } else if (st.sourceExpr.startsWith('param:')) {
                  const pIdx = paramOriginMap.get(st.sourceExpr.slice(6))
                  if (pIdx !== undefined) {
                    sinksByParam.push({
                      paramIdx: pIdx,
                      cwe_id: 'CWE-79',
                      cwe_name: 'Cross-site Scripting (XSS)',
                      rule_id: 'XTRIKE-DF-GO-XSS',
                      severity: 'MEDIUM',
                      sinkName: callee,
                      sinkLine: absLine,
                      innerTrace: `${callee}@L${absLine}`
                    })
                  }
                }
                break
              }
            }
            if (!hitXss && emitFindings) suppressedSinkLines.add(`CWE-79:${absLine}`)
          }

          // CWE-601: Open Redirect
          if ((callee === 'http.Redirect' && args.length >= 3) || (/\.Redirect$/.test(callee) && args.length >= 2)) {
            const urlArg = callee === 'http.Redirect' ? args[2] : args[1]
            const st = evalGoExpr(urlArg, curEnv, absLine, localSummaries, 'CWE-601')
            if (st?.tainted) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-GO-REDIRECT',
                  cwe_id: 'CWE-601',
                  cwe_name: 'URL Redirection to Untrusted Site',
                  severity: 'MEDIUM',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted URL target from ${st.sourceExpr} passed to ${callee} without allowlist/local-path check.`
                })
              } else if (st.sourceExpr.startsWith('param:')) {
                const pIdx = paramOriginMap.get(st.sourceExpr.slice(6))
                if (pIdx !== undefined) {
                  sinksByParam.push({
                    paramIdx: pIdx,
                    cwe_id: 'CWE-601',
                    cwe_name: 'URL Redirection to Untrusted Site',
                    rule_id: 'XTRIKE-DF-GO-REDIRECT',
                    severity: 'MEDIUM',
                    sinkName: callee,
                    sinkLine: absLine,
                    innerTrace: `${callee}@L${absLine}`
                  })
                }
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-601:${absLine}`)
            }
          }

          // CWE-918: SSRF
          if (/^(?:http\.(?:Get|Post|PostForm|Head)|client\.(?:Get|Post|Do)|http\.NewRequest)$/.test(callee)) {
            const urlIdx = callee === 'http.NewRequest' ? 1 : 0
            if (urlIdx < args.length) {
              const st = evalGoExpr(args[urlIdx], curEnv, absLine, localSummaries, 'CWE-918')
              if (st?.tainted) {
                if (emitFindings) {
                  addFinding({
                    rule_id: 'XTRIKE-DF-GO-SSRF',
                    cwe_id: 'CWE-918',
                    cwe_name: 'Server-Side Request Forgery (SSRF)',
                    severity: 'HIGH',
                    finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                    confidence: 'HIGH',
                    line_number: absLine,
                    evidence_line: evidence,
                    source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                    semantic_basis: `Tainted URL from ${st.sourceExpr} supplied to outbound HTTP request (${callee}).`
                  })
                } else if (st.sourceExpr.startsWith('param:')) {
                  const pIdx = paramOriginMap.get(st.sourceExpr.slice(6))
                  if (pIdx !== undefined) {
                    sinksByParam.push({
                      paramIdx: pIdx,
                      cwe_id: 'CWE-918',
                      cwe_name: 'Server-Side Request Forgery (SSRF)',
                      rule_id: 'XTRIKE-DF-GO-SSRF',
                      severity: 'HIGH',
                      sinkName: callee,
                      sinkLine: absLine,
                      innerTrace: `${callee}@L${absLine}`
                    })
                  }
                }
              } else if (emitFindings) {
                suppressedSinkLines.add(`CWE-918:${absLine}`)
              }
            }
          }
        }
      }

      const execGoBlock = (blockText: string, baseLine: number, curEnv: Env): boolean => {
        // Returns true if this block definitely returns/terminates
        const stmts = splitTopLevelBlocks(blockText)
        let terminated = false
        for (const st of stmts) {
          if (terminated) break
          const s = st.text
          const absLine = baseLine + lineNumberAt(blockText, st.startOffset) - 1

          // `if cond { ... } [else { ... }]`
          const ifM = /^if\s+([\s\S]+?)\{/.exec(s)
          if (ifM) {
            const openIdx = s.indexOf('{')
            const closeIdx = findMatchingBrace(s, openIdx)
            const cond = ifM[1].trim()
            const thenBody = s.slice(openIdx + 1, closeIdx)
            const thenBaseLine = absLine + lineNumberAt(s, openIdx) - 1

            const envT = cloneEnv(curEnv)
            // Support Go if-init: `if a, err := expr; cond { ... }`
            const semiIdx = cond.indexOf(';')
            if (semiIdx >= 0) {
              const initStmt = cond.slice(0, semiIdx)
              execGoBlock(initStmt, absLine, envT)
            }
            const termT = execGoBlock(thenBody, thenBaseLine, envT)

            let envE = cloneEnv(curEnv)
            let termE = false
            const afterElse = s.slice(closeIdx + 1).trim()
            if (afterElse.startsWith('else')) {
              const eOpen = afterElse.indexOf('{')
              if (eOpen >= 0) {
                const eClose = findMatchingBrace(afterElse, eOpen)
                const elseBody = afterElse.slice(eOpen + 1, eClose)
                const elseOffset = s.indexOf(afterElse, closeIdx + 1) + eOpen
                termE = execGoBlock(elseBody, absLine + lineNumberAt(s, elseOffset) - 1, envE)
              }
            }

            if (termT && !termE) {
              applyGoGuardCondition(cond, envE)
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

          // Generic block wrappers (`for ... { ... }`, `switch ... { ... }`)
          const blkM = /^(?:for|switch)\b[\s\S]*?\{/.exec(s)
          if (blkM) {
            const openIdx = s.indexOf('{')
            const closeIdx = findMatchingBrace(s, openIdx)
            execGoBlock(s.slice(openIdx + 1, closeIdx), absLine + lineNumberAt(s, openIdx) - 1, curEnv)
            continue
          }

          // Check JSON body Decode / Gin Bind into `&req`
          const decodeM = /(?:Decode|BindJSON|ShouldBindJSON|Bind|ShouldBind|Unmarshal)\s*\(([^)]+)\)/.exec(s)
          if (decodeM && /(?:\.Body\b|r\.Body|c\.|body|payload|rawBody)/.test(s)) {
            const decArgs = splitTopLevelArgs(decodeM[1])
            const lastArg = decArgs[decArgs.length - 1]?.trim().replace(/^&/, '')
            if (lastArg && /^[A-Za-z_]\w*$/.test(lastArg)) {
              const prior = curEnv.get(lastArg)
              if (prior?.tainted || /\.Body\b|Bind/.test(s)) {
                curEnv.set(lastArg, {
                  tainted: true,
                  sourceExpr: prior?.sourceExpr || `HTTP body (${lastArg})`,
                  sourceLine: absLine,
                  hops: [...(prior?.hops || []), `line ${absLine}: decoded request body into ${lastArg}`]
                })
              }
            }
          }

          // Assignments: `[var] lhs[, lhs2] :=|= rhs`
          const assignM = /^(?:var\s+)?([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)(?:\s+[A-Za-z_*\[\].]+)?\s*(:=|=)\s*([\s\S]+)$/.exec(s)
          if (assignM && !s.startsWith('return ')) {
            const lhsList = assignM[1].split(',').map((x) => x.trim())
            const rhs = assignM[3].trim()
            checkCallSinks(rhs, absLine, curEnv)
            const rhsParts = splitTopLevelArgs(rhs)
            const primary = lhsList[0]
            if (primary && primary !== '_') {
              const rhsExpr = rhsParts.length === lhsList.length ? rhsParts[0] : rhs
              const st = evalGoExpr(rhsExpr, curEnv, absLine, localSummaries)
              if (st?.tainted) {
                curEnv.set(primary, {
                  ...cloneState(st),
                  hops: [...st.hops, `line ${absLine}: ${primary}`]
                })
              } else {
                curEnv.delete(primary)
              }
            }
            if (lhsList.length > 1 && rhsParts.length === lhsList.length) {
              for (let idx = 1; idx < lhsList.length; idx++) {
                const vName = lhsList[idx]
                if (!vName || vName === '_' || vName === 'err') continue
                const st = evalGoExpr(rhsParts[idx], curEnv, absLine, localSummaries)
                if (st?.tainted) curEnv.set(vName, cloneState(st))
                else curEnv.delete(vName)
              }
            }
            continue
          }

          // Builder / Buffer writes: `sb.WriteString(tainted)` or `fmt.Fprintf(&sb, ..., tainted)`
          const bufM = /^([A-Za-z_]\w*)\.WriteString\s*\(([\s\S]+)\)$/.exec(s)
          if (bufM) {
            const st = evalGoExpr(bufM[2], curEnv, absLine, localSummaries)
            if (st?.tainted) {
              curEnv.set(bufM[1], {
                ...cloneState(st),
                hops: [...st.hops, `line ${absLine}: ${bufM[1]}.WriteString`]
              })
            }
            continue
          }

          // Return statement tracking for function summaries
          const retM = /^return(?:\s+([\s\S]+))?$/.exec(s)
          if (retM) {
            if (retM[1]) {
              checkCallSinks(retM[1], absLine, curEnv)
              const st = evalGoExpr(retM[1], curEnv, absLine, localSummaries)
              if (st?.tainted) {
                if (st.sourceExpr.startsWith('param:')) {
                  const pIdx = paramOriginMap.get(st.sourceExpr.slice(6))
                  if (pIdx !== undefined) returnsParamIdx.add(pIdx)
                } else {
                  returnsFresh = true
                }
              }
            }
            terminated = true
            continue
          }

          if (/^panic\s*\(/.test(s)) {
            terminated = true
            continue
          }

          checkCallSinks(s, absLine, curEnv)
        }
        return terminated
      }

      execGoBlock(fn.body, fn.bodyStartLine, env)

      if (!emitFindings) {
        const summary: GoFuncSummary = {
          name: fn.name,
          pkg: packageName,
          file: normalizedPath,
          params: fn.params,
          returnsParamIdx: [...returnsParamIdx],
          returnsFresh,
          sinksByParam
        }
        localSummaries.set(fn.name, summary)
        localSummaries.set(`${packageName}.${fn.name}`, summary)
        if (/^[A-Z]/.test(fn.name)) {
          exportedSummaries.set(fn.name, summary)
        }
      }
    }
  }

  return {
    findings,
    suppressions,
    suppressedSinkLines,
    analyzedLanguage: 'go',
    packageName,
    exportedSummaries
  }
}

function normPath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '')
}

function parseGoModuleName(files: Array<{ path: string; content: string }>): string | null {
  const goMod = files.find((f) => f.path.endsWith('go.mod'))
  if (!goMod) return null
  const m = /^\s*module\s+([^\s\r\n]+)/m.exec(goMod.content)
  return m ? m[1].trim() : null
}

function parseGoImports(content: string): Array<{ alias: string; importPath: string }> {
  const out: Array<{ alias: string; importPath: string }> = []
  const blockRe = /(?:^|\n)\s*import\s*\(([\s\S]*?)\)/g
  let m: RegExpExecArray | null
  while ((m = blockRe.exec(content)) !== null) {
    for (const line of m[1].split('\n')) {
      const lm = /^\s*(?:([A-Za-z_]\w*)\s+)?"([^"]+)"/.exec(line)
      if (lm) {
        const importPath = lm[2]
        const alias = lm[1] || importPath.split('/').pop() || importPath
        out.push({ alias, importPath })
      }
    }
  }
  const singleRe = /(?:^|\n)\s*import\s+(?:([A-Za-z_]\w*)\s+)?"([^"]+)"/g
  while ((m = singleRe.exec(content)) !== null) {
    const importPath = m[2]
    const alias = m[1] || importPath.split('/').pop() || importPath
    out.push({ alias, importPath })
  }
  return out
}

export function analyzeGoProject(
  files: Array<{ path: string; content: string }>,
  options: { rounds?: number; maxParticipants?: number } = {}
): ProjectCrossFileResult {
  const normFiles = files.map((f) => ({ path: normPath(f.path), content: f.content }))
  const moduleName = parseGoModuleName(normFiles)
  const goFiles = normFiles.filter((f) => /\.go$/i.test(f.path) && !/_test\.go$/i.test(f.path))
  const out: ProjectCrossFileResult = {
    findings: new Map(),
    participants: 0,
    rounds: 0,
    exported_functions: 0,
    skipped_reason: null
  }
  if (goFiles.length < 2) {
    out.skipped_reason = 'FEWER_THAN_2_GO_FILES'
    return out
  }

  // Group files by directory so package-local siblings share summaries automatically
  const dirToFiles = new Map<string, string[]>()
  for (const f of goFiles) {
    const dir = f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : ''
    const arr = dirToFiles.get(dir) || []
    arr.push(f.path)
    dirToFiles.set(dir, arr)
  }

  const edgesByFile = new Map<string, Array<{ targetDir: string; alias: string }>>()
  const participantPaths = new Set<string>()
  for (const [dir, list] of dirToFiles) {
    if (list.length >= 2) list.forEach((p) => participantPaths.add(p))
  }

  for (const f of goFiles) {
    const imports = parseGoImports(f.content)
    const edges: Array<{ targetDir: string; alias: string }> = []
    for (const imp of imports) {
      let targetDir: string | null = null
      if (moduleName && imp.importPath.startsWith(moduleName + '/')) {
        targetDir = imp.importPath.slice(moduleName.length + 1)
      } else if (dirToFiles.has(imp.importPath)) {
        targetDir = imp.importPath
      } else {
        for (const d of dirToFiles.keys()) {
          if (d && (imp.importPath === d || imp.importPath.endsWith('/' + d))) {
            targetDir = d
            break
          }
        }
      }
      if (targetDir !== null && dirToFiles.has(targetDir)) {
        edges.push({ targetDir, alias: imp.alias })
        participantPaths.add(f.path)
        for (const tp of dirToFiles.get(targetDir) || []) participantPaths.add(tp)
      }
    }
    edgesByFile.set(f.path, edges)
  }

  const participants = goFiles.filter((f) => participantPaths.has(f.path)).slice(0, options.maxParticipants ?? 400)
  out.participants = participants.length
  if (participants.length < 2) {
    out.skipped_reason = 'NO_CROSS_FILE_PACKAGE_LINKS'
    return out
  }

  const rounds = options.rounds ?? 3
  let exportedByDir = new Map<string, Map<string, GoFuncSummary>>()
  let final = new Map<string, GoFileAnalysisResult>()

  for (let r = 0; r < rounds; r++) {
    const nextByDir = new Map<string, Map<string, GoFuncSummary>>()
    final = new Map()
    for (const f of participants) {
      const ownDir = f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : ''
      const ext = new Map<string, GoFuncSummary>()

      // Same-package / same-directory exported functions
      const ownDirMap = exportedByDir.get(ownDir)
      if (ownDirMap) {
        for (const [fnName, sum] of ownDirMap) {
          if (sum.file !== f.path) ext.set(fnName, sum)
        }
      }
      // Imported package aliases
      for (const edge of edgesByFile.get(f.path) || []) {
        const tMap = exportedByDir.get(edge.targetDir)
        if (!tMap) continue
        for (const [fnName, sum] of tMap) {
          ext.set(`${edge.alias}.${fnName}`, sum)
        }
      }

      const res = analyzeGoDataflow(f.path, f.content, ext)
      final.set(f.path, res)
      const dirAccum = nextByDir.get(ownDir) || new Map<string, GoFuncSummary>()
      for (const [fnName, sum] of res.exportedSummaries) dirAccum.set(fnName, sum)
      nextByDir.set(ownDir, dirAccum)
    }
    exportedByDir = nextByDir
    out.rounds = r + 1
  }

  let expCount = 0
  for (const m of exportedByDir.values()) expCount += m.size
  out.exported_functions = expCount

  for (const [p, res] of final) {
    const xf = res.findings.filter((x) => x.source_to_sink_trace.includes('XFILE:'))
    if (xf.length > 0) out.findings.set(p, xf)
  }
  return out
}
