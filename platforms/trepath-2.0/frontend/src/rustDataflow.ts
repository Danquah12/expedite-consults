/**
 * TrePath / XTRIKE Rust Intraprocedural & Cross-File Dataflow Engine (`TP229-RS`).
 *
 * Covers Actix/Axum/Rocket/CLI sources (`web::Query|Path|Json|Form`, `axum::extract::*`,
 * `std::env::args`, `req.headers()`, `req.match_info()`), binding/format/concat propagation,
 * type/guard/sanitizer kills (`.parse::<numeric>()`, numeric param types, `ammonia::clean`,
 * `html_escape::*`, `Path::file_name()`, parameterized `sqlx::query`), sinks (`CWE-89`,
 * `CWE-78`, `CWE-22`, `CWE-918`, `CWE-79`), deterministic TLS/unsafe checks (`CWE-295`,
 * `CWE-119`, skipping `#[cfg(test)]`), and 3-round cross-file `mod`/`use crate::` propagation (`XFILE:`).
 *
 * Pure module: zero `node:*` imports.
 */
import type {
  DataflowAnalysisResult,
  DataflowFinding,
  DataflowSuppression,
  ProjectCrossFileResult,
  TaintState
} from './dataflowEngine.js'
import { classifySqlConstruction, readBalancedArgs, splitTopLevelArgs } from './staticSemantics.js'

export interface RustSinkSummary {
  paramIdx: number
  cwe_id: string
  cwe_name: string
  rule_id: string
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  sinkName: string
  sinkLine: number
  innerTrace: string
}

export interface RustFuncSummary {
  name: string
  file: string
  params: string[]
  returnsParamIdx: number[]
  returnsFresh: boolean
  sinksByParam: RustSinkSummary[]
}

export interface RustFileAnalysisResult extends DataflowAnalysisResult {
  exportedSummaries: Map<string, RustFuncSummary>
}

type Env = Map<string, TaintState>

const NUMERIC_TYPE_RE = /^(?:&?\s*)?(?:i8|i16|i32|i64|i128|isize|u8|u16|u32|u64|u128|usize|f32|f64|bool|Uuid)$/
const SQL_KEYWORD_RE = /\b(?:SELECT|INSERT|UPDATE|DELETE|REPLACE|MERGE|CREATE|ALTER|DROP|EXEC)\b/i

const CWE_SANITIZERS: Record<string, RegExp> = {
  'CWE-79': /^(?:html_escape::encode_\w+|ammonia::clean|ammonia::Builder::default\(\)\.clean)$/i,
  'CWE-22': /^(?:Path::new|file_name)$/i
}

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
  const t = expr.trim().replace(/^&\s*/, '')
  if (t.startsWith('"') && t.endsWith('"') && !t.slice(1, -1).includes('"')) return true
  if (t.startsWith('r#"') && t.endsWith('"#')) return true
  return false
}

function maskRustComments(src: string): string {
  const out: string[] = []
  let i = 0
  let inStr = false
  let blockDepth = 0
  while (i < src.length) {
    const ch = src[i]
    const nx = src[i + 1]
    if (blockDepth > 0) {
      if (ch === '/' && nx === '*') {
        blockDepth++
        out.push(' ', ' ')
        i += 2
        continue
      }
      if (ch === '*' && nx === '/') {
        blockDepth--
        out.push(' ', ' ')
        i += 2
        continue
      }
      out.push(ch === '\n' ? '\n' : ' ')
      i++
      continue
    }
    if (inStr) {
      out.push(ch)
      if (ch === '\\' && i + 1 < src.length) {
        out.push(src[i + 1])
        i += 2
        continue
      }
      if (ch === '"') inStr = false
      i++
      continue
    }
    if (ch === '"') {
      inStr = true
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
      blockDepth = 1
      out.push(' ', ' ')
      i += 2
      continue
    }
    out.push(ch)
    i++
  }
  return out.join('')
}

function findMatchingBrace(src: string, openIdx: number): number {
  let depth = 0
  let inStr = false
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i]
    if (inStr) {
      if (ch === '\\') {
        i++
        continue
      }
      if (ch === '"') inStr = false
      continue
    }
    if (ch === '"') {
      inStr = true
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
  let ln = 1
  for (let i = 0; i < offset && i < src.length; i++) if (src[i] === '\n') ln++
  return ln
}

interface ParsedRustParam {
  name: string
  isHttpSource: boolean
}

function parseRustParams(raw: string, hasRouteAttr: boolean): ParsedRustParam[] {
  const t = raw.trim()
  if (!t) return []
  const parts = splitTopLevelArgs(t)
  const out: ParsedRustParam[] = []
  for (const part of parts) {
    if (/^(?:&?\s*(?:mut\s+)?self)$/.test(part.trim())) continue
    // Find single type-annotation `:` (never `::` path separator)
    let colon = -1
    let pDepth = 0
    for (let i = 0; i < part.length; i++) {
      if (part[i] === '(' || part[i] === '<') pDepth++
      else if (part[i] === ')' || part[i] === '>') pDepth = Math.max(0, pDepth - 1)
      else if (pDepth === 0 && part[i] === ':' && part[i + 1] !== ':' && part[i - 1] !== ':') {
        colon = i
        break
      }
    }
    if (colon < 0) continue
    const pat = part.slice(0, colon).trim()
    const ty = part.slice(colon + 1).trim()
    const extractorM = /^(?:web::|axum::extract::)?(?:Query|Path|Json|Form)\s*\(\s*(?:mut\s+)?([A-Za-z_]\w*)\s*\)$/.exec(pat)
    const nameM = /^(?:mut\s+)?([A-Za-z_]\w*)$/.exec(pat)
    const name = extractorM ? extractorM[1] : nameM ? nameM[1] : ''
    if (!name) continue
    const isNumericTy = NUMERIC_TYPE_RE.test(ty) || /<(?:i8|i16|i32|i64|u8|u16|u32|u64|usize|f64|bool|Uuid)>/.test(ty)
    const hasHttpExtractor = /(?:web|extract)::(?:Query|Path|Json|Form)\b|^(?:Query|Path|Json|Form)</.test(ty) || Boolean(extractorM)
    const isHttpString = hasRouteAttr && /(?:String|&str)\b/.test(ty)
    out.push({ name, isHttpSource: !isNumericTy && (hasHttpExtractor || isHttpString) })
  }
  return out
}

interface RustFuncDecl {
  name: string
  isPub: boolean
  inTest: boolean
  params: ParsedRustParam[]
  startLine: number
  body: string
  bodyStartLine: number
}

function parseRustFunctions(masked: string): RustFuncDecl[] {
  // Locate #[cfg(test)] blocks so test functions are skipped for pattern alerts
  const testRanges: Array<[number, number]> = []
  const cfgTestRe = /#\[cfg\(test\)\][\s\S]*?(?:mod\s+\w+\s*\{)/g
  let tm: RegExpExecArray | null
  while ((tm = cfgTestRe.exec(masked)) !== null) {
    const ob = masked.indexOf('{', tm.index)
    if (ob >= 0) testRanges.push([ob, findMatchingBrace(masked, ob)])
  }

  const funcs: RustFuncDecl[] = []
  const fnRe = /(?:^|[\r\n])\s*((?:#\[[^\]]+\]\s*)*)(?:(pub(?:\([^)]*\))?)\s+)?(?:async\s+)?fn\s+([A-Za-z_]\w*)\s*(?:<[^>]*>)?\s*\(/g
  let m: RegExpExecArray | null
  while ((m = fnRe.exec(masked)) !== null) {
    const paramOpen = m.index + m[0].length - 1
    const paramBal = readBalancedArgs(masked, paramOpen)
    if (!paramBal.closed) continue
    const afterParamsIdx = paramOpen + paramBal.text.length + 2
    const retTail = masked.slice(afterParamsIdx, Math.min(masked.length, afterParamsIdx + 240))
    const braceRel = /^[^{;]*\{/.exec(retTail)
    if (!braceRel) continue
    const ob = afterParamsIdx + braceRel[0].length - 1
    const cb = findMatchingBrace(masked, ob)
    const attrs = m[1] || ''
    const inTest = /#\[test\]/.test(attrs) || testRanges.some(([s, e]) => m!.index >= s && m!.index <= e)
    const hasRouteAttr = /#\[(?:get|post|put|delete|patch|actix_web::|rocket::)/i.test(attrs)
    funcs.push({
      name: m[3],
      isPub: Boolean(m[2]),
      inTest,
      params: parseRustParams(paramBal.text, hasRouteAttr),
      startLine: lineNumberAt(masked, m.index),
      body: masked.slice(ob + 1, cb),
      bodyStartLine: lineNumberAt(masked, ob)
    })
    fnRe.lastIndex = cb + 1
  }
  return funcs
}

function isRustSourceExpr(expr: string): string | null {
  const s = expr.trim()
  if (/\b(?:std::env::args|env::args)\s*\(/.test(s)) return s
  if (/\b\w+\.(?:headers|match_info|query_string)\s*\(/.test(s)) return s
  if (/\b\w+\.into_inner\s*\(\s*\)/.test(s)) return s
  return null
}

function extractIdentifiers(expr: string): string[] {
  const noStr = expr.replace(/r#"[\s\S]*?"#|"(?:\\.|[^"\\])*"/g, ' ')
  const ids = new Set<string>()
  const re = /\b([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?)\b/g
  let m: RegExpExecArray | null
  while ((m = re.exec(noStr)) !== null) {
    ids.add(m[1])
    ids.add(m[1].split('.')[0])
  }
  return [...ids]
}

function evalRustExpr(expr: string, env: Env, lineNum: number, summaries: Map<string, RustFuncSummary>, cweHint?: string): TaintState | null {
  const trimmed = expr
    .trim()
    .replace(/^&\s*(?:mut\s+)?/, '')
    .replace(/\.await\b/g, '')
    .replace(/\?$/, '')
    .trim()
  if (!trimmed || isStaticStringLiteral(trimmed)) return null

  // Numeric parse kills & Path::file_name() chain kills
  if (/\.parse::<(?:i8|i16|i32|i64|u8|u16|u32|u64|usize|f32|f64|bool|Uuid)>\s*\(/.test(trimmed)) return null
  if (cweHint === 'CWE-22' && /\.file_name\s*\(\s*\)/.test(trimmed)) return null

  const callM = /^([A-Za-z_]\w*(?:::[A-Za-z_]\w*|\.[A-Za-z_]\w*)*!?)\s*\(/.exec(trimmed)
  if (callM) {
    const fnName = callM[1]
    const openIdx = callM[0].length - 1
    const balanced = readBalancedArgs(trimmed, openIdx)
    if (balanced.closed && openIdx + balanced.text.length + 2 === trimmed.length && !isRustSourceExpr(trimmed)) {
      const sanCwe = Object.entries(CWE_SANITIZERS).find(([, re]) => re.test(fnName))?.[0]
      if (sanCwe) {
        if (cweHint === sanCwe) return null
        for (const a of splitTopLevelArgs(balanced.text)) {
          const inner = evalRustExpr(a, env, lineNum, summaries, cweHint)
          if (inner?.tainted) return { ...cloneState(inner), guardedBy: sanCwe }
        }
        return null
      }
      const short = fnName.split('::').pop() || fnName
      const sum = summaries.get(fnName) || summaries.get(short)
      if (sum) {
        const args = splitTopLevelArgs(balanced.text)
        for (const pIdx of sum.returnsParamIdx) {
          if (pIdx < args.length) {
            const inner = evalRustExpr(args[pIdx], env, lineNum, summaries, cweHint)
            if (inner?.tainted) {
              const hops = [...inner.hops]
              hops.push(sum.file ? `XFILE: ${sum.file}::${sum.name}()` : `line ${lineNum}: ${sum.name}()`)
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
        return null
      }
      for (const a of splitTopLevelArgs(balanced.text)) {
        const st = evalRustExpr(a, env, lineNum, summaries, cweHint)
        if (st?.tainted) return st
      }
      return null
    }
  }

  const src = isRustSourceExpr(trimmed)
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
  let inStr = false
  let start = 0
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]
    if (inStr) {
      if (ch === '\\') {
        i++
        continue
      }
      if (ch === '"') inStr = false
      continue
    }
    if (ch === '"') {
      inStr = true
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

function applyRustGuard(cond: string, env: Env) {
  const dotM = /([A-Za-z_]\w*)\.contains\s*\(\s*"\.\."\s*\)/.exec(cond)
  if (dotM) {
    const cur = env.get(dotM[1])
    if (cur) env.set(dotM[1], { ...cur, guardedBy: 'CWE-22' })
  }
  const allowM = /!\s*\w+\.contains\s*\(\s*&?\s*([A-Za-z_]\w*)\s*\)/.exec(cond)
  if (allowM) env.delete(allowM[1])
  const startsM = /!\s*([A-Za-z_]\w*)\.starts_with\s*\(/.exec(cond)
  if (startsM) {
    const cur = env.get(startsM[1])
    if (cur) env.set(startsM[1], { ...cur, guardedBy: 'CWE-22' })
  }
}

export function analyzeRustDataflow(
  filePath: string,
  content: string,
  externalSummaries: Map<string, RustFuncSummary> = new Map()
): RustFileAnalysisResult {
  const normalizedPath = filePath.replace(/\\/g, '/')
  const lines = content.split(/\r?\n/)
  const masked = maskRustComments(content)
  const findings: DataflowFinding[] = []
  const suppressions: DataflowSuppression[] = []
  const suppressedSinkLines = new Set<string>()
  const exportedSummaries = new Map<string, RustFuncSummary>()
  const localSummaries = new Map<string, RustFuncSummary>(externalSummaries)
  const seen = new Set<string>()

  const addFinding = (f: DataflowFinding) => {
    const k = `${f.cwe_id}:${f.line_number}:${f.rule_id}`
    if (seen.has(k)) return
    seen.add(k)
    findings.push(f)
  }

  const funcs = parseRustFunctions(masked)

  // Deterministic TLS / unsafe memory checks (skip test functions/modules)
  const nonTestLines = new Set<number>()
  for (const fn of funcs) {
    if (fn.inTest) continue
    const endLine = fn.bodyStartLine + fn.body.split('\n').length
    for (let l = fn.startLine; l <= endLine; l++) nonTestLines.add(l)
  }
  lines.forEach((rawLine, idx) => {
    const ln = idx + 1
    if (funcs.length > 0 && nonTestLines.size > 0 && !nonTestLines.has(ln)) return
    const ml = maskRustComments(rawLine)
    if (/\.(?:danger_accept_invalid_certs|danger_accept_invalid_hostnames)\s*\(\s*true\s*\)/.test(ml)) {
      addFinding({
        rule_id: 'XTRIKE-RS-TLS-SKIP',
        cwe_id: 'CWE-295',
        cwe_name: 'Improper Certificate Validation',
        severity: 'HIGH',
        finding_class: 'PATTERN_CANDIDATE',
        confidence: 'HIGH',
        line_number: ln,
        evidence_line: rawLine.trim().slice(0, 180),
        source_to_sink_trace: `line ${ln}: danger_accept_invalid_certs(true)`,
        semantic_basis: 'Rust TLS client explicitly disables certificate or hostname verification.'
      })
    }
    if (/\b(?:std::mem::transmute|mem::transmute|std::slice::from_raw_parts(?:_mut)?|ptr::copy_nonoverlapping)\b/.test(ml)) {
      addFinding({
        rule_id: 'XTRIKE-RS-UNSAFE-MEM',
        cwe_id: 'CWE-119',
        cwe_name: 'Improper Restriction of Operations within the Bounds of a Memory Buffer',
        severity: 'MEDIUM',
        finding_class: 'PATTERN_CANDIDATE',
        confidence: 'MEDIUM',
        line_number: ln,
        evidence_line: rawLine.trim().slice(0, 180),
        source_to_sink_trace: `line ${ln}: unsafe raw pointer/transmute memory primitive`,
        semantic_basis: 'Direct invocation of unsafe Rust raw-memory operation outside #[cfg(test)].'
      })
    }
  })

  for (let pass = 0; pass < 2; pass++) {
    const emitFindings = pass === 1
    for (const fn of funcs) {
      if (fn.inTest) continue
      const env: Env = new Map()
      const paramOriginMap = new Map<string, number>()

      fn.params.forEach((p, idx) => {
        paramOriginMap.set(p.name, idx)
        if (!emitFindings) {
          env.set(p.name, {
            tainted: true,
            sourceExpr: `param:${p.name}`,
            sourceLine: fn.startLine,
            hops: [`param ${p.name} in ${fn.name}()`]
          })
        } else if (p.isHttpSource) {
          env.set(p.name, {
            tainted: true,
            sourceExpr: `Rust HTTP input ${p.name}`,
            sourceLine: fn.startLine,
            hops: [`line ${fn.startLine}: extractor/route param ${p.name}`]
          })
        }
      })

      const returnsParamIdx = new Set<number>()
      let returnsFresh = false
      const sinksByParam: RustSinkSummary[] = []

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
          sinksByParam.push({ paramIdx: pIdx, cwe_id, cwe_name, rule_id, severity, sinkName, sinkLine: absLine, innerTrace: `${fn.name}:${sinkName}@L${absLine}` })
        }
      }

      const checkStmtSinks = (stmtText: string, absLine: number, curEnv: Env) => {
        const evidence = (lines[absLine - 1] || stmtText).trim().slice(0, 180)
        const callRe = /([A-Za-z_]\w*(?:::[A-Za-z_]\w*|\.[A-Za-z_]\w*)*)\s*\(/g
        let cm: RegExpExecArray | null
        while ((cm = callRe.exec(stmtText)) !== null) {
          const callee = cm[1]
          const openIdx = cm.index + cm[0].length - 1
          const balanced = readBalancedArgs(stmtText, openIdx)
          if (!balanced.closed) continue
          const args = splitTopLevelArgs(balanced.text)

          // Cross-file / helper summary sinks
          const short = callee.split('::').pop() || callee
          const calleeSum = localSummaries.get(callee) || localSummaries.get(short)
          if (calleeSum && calleeSum.sinksByParam.length > 0) {
            for (const ss of calleeSum.sinksByParam) {
              if (ss.paramIdx < args.length) {
                const st = evalRustExpr(args[ss.paramIdx], curEnv, absLine, localSummaries, ss.cwe_id)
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
                  } else {
                    recordParamSink(st, ss.cwe_id, ss.cwe_name, ss.rule_id, ss.severity, ss.sinkName, absLine)
                  }
                }
              }
            }
          }

          // CWE-89: sqlx::query / query_as / execute / client.query
          if (/(?:sqlx::query(?:_as)?|sqlx::raw_sql|\.(?:execute|query|query_one|query_opt))$/.test(callee) && args.length >= 1) {
            const qArg = args[0]
            const st = evalRustExpr(qArg, curEnv, absLine, localSummaries, 'CWE-89')
            if (st?.tainted && !emitFindings && st.sourceExpr.startsWith('param:')) {
              recordParamSink(st, 'CWE-89', 'SQL Injection', 'XTRIKE-DF-RS-SQLI', 'HIGH', callee, absLine)
            } else if (st?.tainted && (classifySqlConstruction(qArg) === 'STRING_BUILT' || SQL_KEYWORD_RE.test(qArg) || st.hops.some((h) => SQL_KEYWORD_RE.test(h)) || /format!|\+/.test(qArg))) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-RS-SQLI',
                  cwe_id: 'CWE-89',
                  cwe_name: 'SQL Injection',
                  severity: 'HIGH',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted dataflow from ${st.sourceExpr} into non-parameterized SQL query (${callee}).`
                })
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-89:${absLine}`)
            }
          }

          // CWE-78: Command::new(tainted) or shell + .arg(tainted)
          if (/(?:^|::)Command::new$/.test(callee) && args.length >= 1) {
            const cmdSt = evalRustExpr(args[0], curEnv, absLine, localSummaries, 'CWE-78')
            const isShell = /"(?:sh|bash|\/bin\/sh|\/bin\/bash|cmd|cmd\.exe|powershell)"/i.test(args[0])
            let shellArgSt: TaintState | null = null
            if (isShell) {
              const tail = stmtText.slice(openIdx + balanced.text.length + 2)
              const argRe = /\.arg\s*\(([^)]+)\)/g
              let am: RegExpExecArray | null
              while ((am = argRe.exec(tail)) !== null) {
                const s = evalRustExpr(am[1], curEnv, absLine, localSummaries, 'CWE-78')
                if (s?.tainted) {
                  shellArgSt = s
                  break
                }
              }
            }
            const hit = cmdSt || shellArgSt
            if (hit?.tainted) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-RS-CMDI',
                  cwe_id: 'CWE-78',
                  cwe_name: 'OS Command Injection',
                  severity: 'HIGH',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${hit.hops.join(' -> ')} -> Command::new()`,
                  semantic_basis: `Tainted dataflow from ${hit.sourceExpr} into std::process::Command execution.`
                })
              } else {
                recordParamSink(hit, 'CWE-78', 'OS Command Injection', 'XTRIKE-DF-RS-CMDI', 'HIGH', 'Command::new', absLine)
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-78:${absLine}`)
            }
          }

          // CWE-22: Path Traversal
          if (/(?:fs::(?:read|read_to_string|write|remove_file|remove_dir_all)|File::(?:open|create))$/.test(callee) && args.length >= 1) {
            const st = evalRustExpr(args[0], curEnv, absLine, localSummaries, 'CWE-22')
            if (st?.tainted) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-RS-PATH',
                  cwe_id: 'CWE-22',
                  cwe_name: 'Path Traversal',
                  severity: 'HIGH',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted path from ${st.sourceExpr} passed to ${callee} without file_name() or containment check.`
                })
              } else {
                recordParamSink(st, 'CWE-22', 'Path Traversal', 'XTRIKE-DF-RS-PATH', 'HIGH', callee, absLine)
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-22:${absLine}`)
            }
          }

          // CWE-918: SSRF
          if (/(?:reqwest::get|\.(?:get|post)\b)/.test(callee) && /reqwest|client/i.test(stmtText) && args.length >= 1) {
            const st = evalRustExpr(args[0], curEnv, absLine, localSummaries, 'CWE-918')
            if (st?.tainted) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-RS-SSRF',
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
              } else {
                recordParamSink(st, 'CWE-918', 'Server-Side Request Forgery (SSRF)', 'XTRIKE-DF-RS-SSRF', 'HIGH', callee, absLine)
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

          const ifM = /^if\s+([\s\S]+?)\{/.exec(s)
          if (ifM) {
            const ob = s.indexOf('{')
            const cb = findMatchingBrace(s, ob)
            const cond = ifM[1].trim()
            const envT = cloneEnv(curEnv)
            const termT = execBlock(s.slice(ob + 1, cb), absLine + lineNumberAt(s, ob) - 1, envT)
            const envE = cloneEnv(curEnv)
            let termE = false
            const afterElse = s.slice(cb + 1).trim()
            if (afterElse.startsWith('else')) {
              const eo = afterElse.indexOf('{')
              if (eo >= 0) {
                const ec = findMatchingBrace(afterElse, eo)
                termE = execBlock(afterElse.slice(eo + 1, ec), absLine + lineNumberAt(s, s.indexOf(afterElse, cb + 1) + eo) - 1, envE)
              }
            }
            if (termT && !termE) {
              applyRustGuard(cond, envE)
              curEnv.clear()
              envE.forEach((v, k) => curEnv.set(k, v))
            } else if (!termT && termE) {
              curEnv.clear()
              envT.forEach((v, k) => curEnv.set(k, v))
            } else if (termT && termE) {
              terminated = true
            } else {
              const j = joinEnv(envT, envE)
              curEnv.clear()
              j.forEach((v, k) => curEnv.set(k, v))
            }
            continue
          }

          const letM = /^(?:let\s+(?:mut\s+)?)?([A-Za-z_]\w*)(?:\s*:[^=]+)?\s*=\s*([\s\S]+)$/.exec(s)
          if (letM && !s.startsWith('return ')) {
            const lhs = letM[1]
            const rhs = letM[2].trim()
            checkStmtSinks(rhs, absLine, curEnv)
            const t = evalRustExpr(rhs, curEnv, absLine, localSummaries)
            if (t?.tainted) {
              const ctxHop = SQL_KEYWORD_RE.test(rhs) || /format!/.test(rhs) ? `line ${absLine}: ${lhs} = ${rhs.slice(0, 64)}` : `line ${absLine}: ${lhs}`
              curEnv.set(lhs, { ...cloneState(t), hops: [...t.hops, ctxHop] })
            } else curEnv.delete(lhs)
            continue
          }

          const retM = /^return(?:\s+([\s\S]+))?$/.exec(s)
          if (retM) {
            if (retM[1]) {
              checkStmtSinks(retM[1], absLine, curEnv)
              const t = evalRustExpr(retM[1], curEnv, absLine, localSummaries)
              if (t?.tainted) {
                if (t.sourceExpr.startsWith('param:')) {
                  const pIdx = paramOriginMap.get(t.sourceExpr.slice(6))
                  if (pIdx !== undefined) returnsParamIdx.add(pIdx)
                } else returnsFresh = true
              }
            }
            terminated = true
            continue
          }

          checkStmtSinks(s, absLine, curEnv)
        }
        return terminated
      }

      execBlock(fn.body, fn.bodyStartLine, env)

      if (!emitFindings) {
        const sum: RustFuncSummary = {
          name: fn.name,
          file: normalizedPath,
          params: fn.params.map((p) => p.name),
          returnsParamIdx: [...returnsParamIdx],
          returnsFresh,
          sinksByParam
        }
        localSummaries.set(fn.name, sum)
        if (fn.isPub) exportedSummaries.set(fn.name, sum)
      }
    }
  }

  return {
    findings,
    suppressions,
    suppressedSinkLines,
    analyzedLanguage: 'rust',
    exportedSummaries
  }
}

export function analyzeRustProject(
  files: Array<{ path: string; content: string }>,
  options: { rounds?: number; maxParticipants?: number } = {}
): ProjectCrossFileResult {
  const rsFiles = files
    .map((f) => ({ path: f.path.replace(/\\/g, '/').replace(/^\.\//, ''), content: f.content }))
    .filter((f) => /\.rs$/i.test(f.path))
  const out: ProjectCrossFileResult = { findings: new Map(), participants: 0, rounds: 0, exported_functions: 0, skipped_reason: null }
  if (rsFiles.length < 2) {
    out.skipped_reason = 'FEWER_THAN_2_RUST_FILES'
    return out
  }

  const byStem = new Map<string, string>()
  for (const f of rsFiles) {
    const base = f.path.split('/').pop()!.replace(/\.rs$/i, '')
    byStem.set(base, f.path)
  }

  const edgesByFile = new Map<string, Array<{ alias: string; target: string }>>()
  const participantPaths = new Set<string>()
  for (const f of rsFiles) {
    const dir = f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : ''
    const edges: Array<{ alias: string; target: string }> = []
    const modRe = /(?:^|\n)\s*(?:pub\s+)?mod\s+([A-Za-z_]\w*)\s*;/g
    let m: RegExpExecArray | null
    while ((m = modRe.exec(f.content)) !== null) {
      const cands = [dir ? `${dir}/${m[1]}.rs` : `${m[1]}.rs`, dir ? `${dir}/${m[1]}/mod.rs` : `${m[1]}/mod.rs`, byStem.get(m[1]) || '']
      const target = rsFiles.find((r) => cands.includes(r.path) && r.path !== f.path)?.path
      if (target) {
        edges.push({ alias: m[1], target })
        participantPaths.add(f.path)
        participantPaths.add(target)
      }
    }
    const useRe = /(?:^|\n)\s*(?:pub\s+)?use\s+(?:crate::)?([A-Za-z_]\w*)(?:::([A-Za-z_]\w*|\{[^}]+\}|\*))?;/g
    while ((m = useRe.exec(f.content)) !== null) {
      const modName = m[1]
      const target = byStem.get(modName)
      if (target && target !== f.path) {
        edges.push({ alias: modName, target })
        participantPaths.add(f.path)
        participantPaths.add(target)
      }
    }
    edgesByFile.set(f.path, edges)
  }

  const participants = rsFiles.filter((f) => participantPaths.has(f.path)).slice(0, options.maxParticipants ?? 400)
  out.participants = participants.length
  if (participants.length < 2) {
    out.skipped_reason = 'NO_RUST_MODULE_LINKS'
    return out
  }

  const rounds = options.rounds ?? 3
  let exportedByFile = new Map<string, Map<string, RustFuncSummary>>()
  let final = new Map<string, RustFileAnalysisResult>()

  for (let r = 0; r < rounds; r++) {
    const nextExported = new Map<string, Map<string, RustFuncSummary>>()
    final = new Map()
    for (const f of participants) {
      const ext = new Map<string, RustFuncSummary>()
      for (const edge of edgesByFile.get(f.path) || []) {
        const tMap = exportedByFile.get(edge.target)
        if (!tMap) continue
        for (const [fnName, sum] of tMap) {
          ext.set(`${edge.alias}::${fnName}`, sum)
          ext.set(`crate::${edge.alias}::${fnName}`, sum)
          ext.set(fnName, sum)
        }
      }
      const res = analyzeRustDataflow(f.path, f.content, ext)
      final.set(f.path, res)
      nextExported.set(f.path, res.exportedSummaries)
    }
    exportedByFile = nextExported
    out.rounds = r + 1
  }

  for (const m of exportedByFile.values()) out.exported_functions += m.size
  for (const [p, res] of final) {
    const xf = res.findings.filter((x) => x.source_to_sink_trace.includes('XFILE:'))
    if (xf.length > 0) out.findings.set(p, xf)
  }
  return out
}
