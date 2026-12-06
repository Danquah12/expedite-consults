/**
 * TrePath / XTRIKE C/C++ Intraprocedural & Cross-File Dataflow Engine (`TP229-CPP`).
 *
 * Covers CLI/POSIX/C++ input sources (`argv`, `getenv`, `fgets`, `gets`, `scanf`/`sscanf`/`fscanf`,
 * `read`/`recv`, `std::cin`, `std::getline`), buffer & string propagation (`strcpy`, `strcat`,
 * `sprintf`, `snprintf`, `std::string` `+`), numeric/parameterized kills (`atoi`, `atol`,
 * `strtol`, `std::stoi`, `sqlite3_prepare_v2` + `sqlite3_bind_*`), sinks (`CWE-120` unbounded copy,
 * `CWE-134` tainted format string while keeping `printf("%s", x)` clean, `CWE-78` `system`/`popen`,
 * `CWE-89` `sqlite3_exec`/`mysql_query`/`PQexec`, `CWE-22` `fopen`/`open`/`ifstream`, and
 * `CWE-416` intraprocedural use-after-free unless pointer cleared/reassigned), plus 3-round
 * cross-file `#include "..."` summary propagation (`XFILE:`).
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

export interface CppSinkSummary {
  paramIdx: number
  cwe_id: string
  cwe_name: string
  rule_id: string
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  sinkName: string
  sinkLine: number
  innerTrace: string
}

export interface CppFuncSummary {
  name: string
  file: string
  params: string[]
  returnsParamIdx: number[]
  returnsFresh: boolean
  sinksByParam: CppSinkSummary[]
}

export interface CppFileAnalysisResult extends DataflowAnalysisResult {
  exportedSummaries: Map<string, CppFuncSummary>
}

type Env = Map<string, TaintState>

const NUMERIC_KILL_RE = /^(?:atoi|atol|atoll|atof|strtol|strtoul|strtoll|strtod|std::stoi|stoi|std::stol|stol|strlen|sizeof)$/i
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
  return t.startsWith('"') && t.endsWith('"') && !t.slice(1, -1).includes('"')
}

function maskCppComments(src: string): string {
  const out: string[] = []
  let i = 0
  let quote: string | null = null
  while (i < src.length) {
    const ch = src[i]
    const nx = src[i + 1]
    if (quote) {
      out.push(ch)
      if (ch === '\\' && i + 1 < src.length) {
        out.push(src[i + 1])
        i += 2
        continue
      }
      if (ch === quote) quote = null
      i++
      continue
    }
    if (ch === '"' || ch === "'") {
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
  let ln = 1
  for (let i = 0; i < offset && i < src.length; i++) if (src[i] === '\n') ln++
  return ln
}

interface CppFuncDecl {
  name: string
  params: string[]
  startLine: number
  body: string
  bodyStartLine: number
}

function parseCppParams(raw: string): string[] {
  const t = raw.trim()
  if (!t || t === 'void') return []
  const parts = splitTopLevelArgs(t)
  const names: string[] = []
  for (const part of parts) {
    const clean = part.replace(/=[^=]+$/, '').replace(/\[[^\]]*\]/g, '').trim()
    const m = /([A-Za-z_]\w*)$/.exec(clean)
    if (m) names.push(m[1])
  }
  return names
}

function parseCppFunctions(masked: string): CppFuncDecl[] {
  const funcs: CppFuncDecl[] = []
  const re = /(?:^|[\r\n])\s*(?:(?:static|inline|virtual|extern|const|constexpr|unsigned|signed|struct|class)\s+)*[A-Za-z_][\w:<>*&\s]+?\b([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:const|noexcept|override)?\s*\{/g
  let m: RegExpExecArray | null
  while ((m = re.exec(masked)) !== null) {
    const name = m[1]
    if (/^(?:if|for|while|switch|catch|else)$/.test(name)) continue
    const ob = masked.indexOf('{', m.index + m[0].length - 1)
    if (ob < 0) continue
    const cb = findMatchingBrace(masked, ob)
    funcs.push({
      name,
      params: parseCppParams(m[2]),
      startLine: lineNumberAt(masked, m.index),
      body: masked.slice(ob + 1, cb),
      bodyStartLine: lineNumberAt(masked, ob)
    })
    re.lastIndex = cb + 1
  }
  return funcs
}

function isCppSourceExpr(expr: string): string | null {
  const s = expr.trim()
  if (/\bargv\s*\[/.test(s)) return s
  if (/\bgetenv\s*\(/.test(s)) return s
  return null
}

function extractIdentifiers(expr: string): string[] {
  const noStr = expr.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])'/g, ' ')
  const ids = new Set<string>()
  const re = /\b([A-Za-z_]\w*)\b/g
  let m: RegExpExecArray | null
  while ((m = re.exec(noStr)) !== null) ids.add(m[1])
  return [...ids]
}

function evalCppExpr(expr: string, env: Env, lineNum: number, summaries: Map<string, CppFuncSummary>, cweHint?: string): TaintState | null {
  const trimmed = expr.trim()
  if (!trimmed || isStaticStringLiteral(trimmed)) return null

  const callM = /^([A-Za-z_]\w*(?:::[A-Za-z_]\w*)*)\s*\(/.exec(trimmed)
  if (callM) {
    const fnName = callM[1]
    const openIdx = callM[0].length - 1
    const balanced = readBalancedArgs(trimmed, openIdx)
    if (balanced.closed && openIdx + balanced.text.length + 2 === trimmed.length && !isCppSourceExpr(fnName + '(')) {
      if (NUMERIC_KILL_RE.test(fnName)) return null
      const sum = summaries.get(fnName)
      if (sum) {
        const args = splitTopLevelArgs(balanced.text)
        for (const pIdx of sum.returnsParamIdx) {
          if (pIdx < args.length) {
            const inner = evalCppExpr(args[pIdx], env, lineNum, summaries, cweHint)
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
        const st = evalCppExpr(a, env, lineNum, summaries, cweHint)
        if (st?.tainted) return st
      }
      return null
    }
  }

  const src = isCppSourceExpr(trimmed)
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

export function analyzeCppDataflow(
  filePath: string,
  content: string,
  externalSummaries: Map<string, CppFuncSummary> = new Map()
): CppFileAnalysisResult {
  const normalizedPath = filePath.replace(/\\/g, '/')
  const lines = content.split(/\r?\n/)
  const masked = maskCppComments(content)
  const findings: DataflowFinding[] = []
  const suppressions: DataflowSuppression[] = []
  const suppressedSinkLines = new Set<string>()
  const exportedSummaries = new Map<string, CppFuncSummary>()
  const localSummaries = new Map<string, CppFuncSummary>(externalSummaries)
  const seen = new Set<string>()

  const addFinding = (f: DataflowFinding) => {
    const k = `${f.cwe_id}:${f.line_number}:${f.rule_id}`
    if (seen.has(k)) return
    seen.add(k)
    findings.push(f)
  }

  const funcs = parseCppFunctions(masked)

  for (let pass = 0; pass < 2; pass++) {
    const emitFindings = pass === 1
    for (const fn of funcs) {
      const env: Env = new Map()
      const paramOriginMap = new Map<string, number>()
      const freedVars = new Map<string, number>()

      fn.params.forEach((p, idx) => {
        paramOriginMap.set(p, idx)
        if (!emitFindings) {
          env.set(p, {
            tainted: true,
            sourceExpr: `param:${p}`,
            sourceLine: fn.startLine,
            hops: [`param ${p} in ${fn.name}()`]
          })
        } else if (fn.name === 'main' && p === 'argv') {
          env.set(p, {
            tainted: true,
            sourceExpr: 'main(argv)',
            sourceLine: fn.startLine,
            hops: [`line ${fn.startLine}: main argv`]
          })
        }
      })

      const returnsParamIdx = new Set<number>()
      let returnsFresh = false
      const sinksByParam: CppSinkSummary[] = []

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

      const checkStmtSinks = (stmtText: string, absLine: number, curEnv: Env, curFreed: Map<string, number>) => {
        const evidence = (lines[absLine - 1] || stmtText).trim().slice(0, 180)

        // Check Use-After-Free dereferences/calls on freed pointer variables
        if (emitFindings && curFreed.size > 0 && !/^\s*(?:free|delete)\b/.test(stmtText)) {
          const noStr = stmtText.replace(/"(?:\\.|[^"\\])*"/g, ' ')
          for (const [ptr, freeLn] of curFreed) {
            const useRe = new RegExp(`(?:\\*\\s*${ptr}\\b|\\b${ptr}\\s*(?:->|\\[)|\\b(?:printf|fprintf|puts|strcpy|memcpy)\\s*\\([^)]*\\b${ptr}\\b)`)
            if (useRe.test(noStr)) {
              addFinding({
                rule_id: 'XTRIKE-CPP-UAF',
                cwe_id: 'CWE-416',
                cwe_name: 'Use After Free',
                severity: 'HIGH',
                finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                confidence: 'HIGH',
                line_number: absLine,
                evidence_line: evidence,
                source_to_sink_trace: `line ${freeLn}: free(${ptr}) -> line ${absLine}: dereference ${ptr}`,
                semantic_basis: `Pointer ${ptr} freed at line ${freeLn} is dereferenced without intervening reassignment.`
              })
            }
          }
        }

        // Handle std::cin >> var and std::getline(std::cin, var)
        const cinM = /\bstd::cin\s*>>\s*([A-Za-z_]\w*)/.exec(stmtText)
        if (cinM) {
          curEnv.set(cinM[1], { tainted: true, sourceExpr: 'std::cin', sourceLine: absLine, hops: [`line ${absLine}: std::cin >> ${cinM[1]}`] })
        }
        const getlineM = /\b(?:std::)?getline\s*\([^,]+,\s*([A-Za-z_]\w*)/.exec(stmtText)
        if (getlineM) {
          curEnv.set(getlineM[1], { tainted: true, sourceExpr: 'std::getline', sourceLine: absLine, hops: [`line ${absLine}: getline -> ${getlineM[1]}`] })
        }

        const callRe = /([A-Za-z_]\w*(?:::[A-Za-z_]\w*|\.[A-Za-z_]\w*)*)\s*\(/g
        let cm: RegExpExecArray | null
        while ((cm = callRe.exec(stmtText)) !== null) {
          const callee = cm[1]
          const openIdx = cm.index + cm[0].length - 1
          const balanced = readBalancedArgs(stmtText, openIdx)
          if (!balanced.closed) continue
          const args = splitTopLevelArgs(balanced.text)

          // Interprocedural summary call
          const calleeSum = localSummaries.get(callee)
          if (calleeSum && calleeSum.sinksByParam.length > 0) {
            for (const ss of calleeSum.sinksByParam) {
              if (ss.paramIdx < args.length) {
                const st = evalCppExpr(args[ss.paramIdx], curEnv, absLine, localSummaries, ss.cwe_id)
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

          // free(ptr) tracking
          if (callee === 'free' && args.length >= 1) {
            const pName = args[0].trim()
            if (/^[A-Za-z_]\w*$/.test(pName)) curFreed.set(pName, absLine)
            continue
          }

          // Input buffer writers (`fgets`, `gets`, `read`, `recv`, `scanf`, `fscanf`, `sscanf`)
          if (callee === 'gets' && args.length >= 1) {
            const dst = args[0].trim()
            if (/^[A-Za-z_]\w*$/.test(dst)) {
              curEnv.set(dst, { tainted: true, sourceExpr: `gets(${dst})`, sourceLine: absLine, hops: [`line ${absLine}: gets(${dst})`] })
            }
            if (emitFindings) {
              addFinding({
                rule_id: 'XTRIKE-DF-CPP-BUFOVERFLOW',
                cwe_id: 'CWE-120',
                cwe_name: 'Buffer Copy without Checking Size of Input',
                severity: 'HIGH',
                finding_class: 'PATTERN_CANDIDATE',
                confidence: 'HIGH',
                line_number: absLine,
                evidence_line: evidence,
                source_to_sink_trace: `line ${absLine}: gets()`,
                semantic_basis: 'Unbounded gets() input call allows arbitrary stack/heap buffer overflow.'
              })
            }
            continue
          }
          if ((callee === 'fgets' || callee === 'read' || callee === 'recv') && args.length >= 2) {
            const dstIdx = callee === 'fgets' ? 0 : 1
            const dst = args[dstIdx]?.trim()
            if (dst && /^[A-Za-z_]\w*$/.test(dst)) {
              curEnv.set(dst, { tainted: true, sourceExpr: `${callee}(${dst})`, sourceLine: absLine, hops: [`line ${absLine}: ${callee} -> ${dst}`] })
            }
            continue
          }
          if ((callee === 'scanf' || callee === 'fscanf' || callee === 'sscanf') && args.length >= 2) {
            const firstOut = callee === 'scanf' ? 1 : 2
            const srcOk = callee !== 'sscanf' || evalCppExpr(args[0], curEnv, absLine, localSummaries)?.tainted
            if (srcOk) {
              for (let k = firstOut; k < args.length; k++) {
                const v = args[k].trim().replace(/^&/, '')
                if (/^[A-Za-z_]\w*$/.test(v)) {
                  curEnv.set(v, { tainted: true, sourceExpr: `${callee}(${v})`, sourceLine: absLine, hops: [`line ${absLine}: ${callee} -> ${v}`] })
                }
              }
            }
            continue
          }

          // CWE-120: unbounded strcpy / strcat / sprintf + buffer taint propagation (strncpy/snprintf bounded safe copy!)
          if ((callee === 'strcpy' || callee === 'strcat') && args.length >= 2) {
            const dst = args[0].trim()
            const st = evalCppExpr(args[1], curEnv, absLine, localSummaries, 'CWE-120')
            if (st?.tainted) {
              if (/^[A-Za-z_]\w*$/.test(dst)) curEnv.set(dst, { ...cloneState(st), hops: [...st.hops, `line ${absLine}: ${callee}(${dst})`] })
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-CPP-BUFOVERFLOW',
                  cwe_id: 'CWE-120',
                  cwe_name: 'Buffer Copy without Checking Size of Input',
                  severity: 'HIGH',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted source from ${st.sourceExpr} copied via unbounded ${callee}().`
                })
              } else {
                recordParamSink(st, 'CWE-120', 'Buffer Copy without Checking Size of Input', 'XTRIKE-DF-CPP-BUFOVERFLOW', 'HIGH', callee, absLine)
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-120:${absLine}`)
            }
          }
          if ((callee === 'strncpy' || callee === 'strncat') && args.length >= 2) {
            const dst = args[0].trim()
            const st = evalCppExpr(args[1], curEnv, absLine, localSummaries)
            if (st?.tainted && /^[A-Za-z_]\w*$/.test(dst)) {
              curEnv.set(dst, { ...cloneState(st), hops: [...st.hops, `line ${absLine}: ${callee}(${dst})`] })
            }
            if (emitFindings) suppressedSinkLines.add(`CWE-120:${absLine}`)
          }
          if ((callee === 'sprintf' || callee === 'snprintf') && args.length >= 2) {
            const dst = args[0].trim()
            const fmtIdx = callee === 'snprintf' ? 2 : 1
            if (fmtIdx < args.length) {
              const fmtSt = evalCppExpr(args[fmtIdx], curEnv, absLine, localSummaries, 'CWE-134')
              let argTaint: TaintState | null = fmtSt
              for (let k = fmtIdx + 1; k < args.length; k++) {
                const ast = evalCppExpr(args[k], curEnv, absLine, localSummaries)
                if (ast?.tainted) { argTaint = argTaint || ast; break }
              }
              if (argTaint?.tainted && /^[A-Za-z_]\w*$/.test(dst)) {
                curEnv.set(dst, { ...cloneState(argTaint), hops: [...argTaint.hops, `line ${absLine}: ${callee}(${dst})`] })
              }
              if (fmtSt?.tainted) {
                if (emitFindings) {
                  addFinding({
                    rule_id: 'XTRIKE-DF-CPP-FMTSTR',
                    cwe_id: 'CWE-134',
                    cwe_name: 'Use of Externally-Controlled Format String',
                    severity: 'HIGH',
                    finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                    confidence: 'HIGH',
                    line_number: absLine,
                    evidence_line: evidence,
                    source_to_sink_trace: `${fmtSt.hops.join(' -> ')} -> ${callee}() format string`,
                    semantic_basis: `Tainted format string from ${fmtSt.sourceExpr} passed to ${callee}().`
                  })
                } else {
                  recordParamSink(fmtSt, 'CWE-134', 'Use of Externally-Controlled Format String', 'XTRIKE-DF-CPP-FMTSTR', 'HIGH', callee, absLine)
                }
              } else if (callee === 'sprintf' && argTaint?.tainted) {
                if (emitFindings) {
                  addFinding({
                    rule_id: 'XTRIKE-DF-CPP-BUFOVERFLOW',
                    cwe_id: 'CWE-120',
                    cwe_name: 'Buffer Copy without Checking Size of Input',
                    severity: 'HIGH',
                    finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                    confidence: 'HIGH',
                    line_number: absLine,
                    evidence_line: evidence,
                    source_to_sink_trace: `${argTaint.hops.join(' -> ')} -> sprintf()`,
                    semantic_basis: `Tainted input formatted into unbounded sprintf() destination buffer.`
                  })
                } else {
                  recordParamSink(argTaint, 'CWE-120', 'Buffer Copy without Checking Size of Input', 'XTRIKE-DF-CPP-BUFOVERFLOW', 'HIGH', callee, absLine)
                }
              } else if (emitFindings) {
                suppressedSinkLines.add(`CWE-120:${absLine}`)
                suppressedSinkLines.add(`CWE-134:${absLine}`)
              }
            }
          }

          // CWE-134: Format string (`printf(tainted)`, `fprintf(f, tainted)`, `syslog(prio, tainted)`)
          if ((callee === 'printf' || callee === 'fprintf' || callee === 'syslog') && args.length >= 1) {
            const fmtIdx = callee === 'printf' ? 0 : 1
            if (fmtIdx < args.length) {
              const st = evalCppExpr(args[fmtIdx], curEnv, absLine, localSummaries, 'CWE-134')
              if (st?.tainted) {
                if (emitFindings) {
                  addFinding({
                    rule_id: 'XTRIKE-DF-CPP-FMTSTR',
                    cwe_id: 'CWE-134',
                    cwe_name: 'Use of Externally-Controlled Format String',
                    severity: 'HIGH',
                    finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                    confidence: 'HIGH',
                    line_number: absLine,
                    evidence_line: evidence,
                    source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}() format string`,
                    semantic_basis: `Tainted data from ${st.sourceExpr} passed directly as format string to ${callee}().`
                  })
                } else {
                  recordParamSink(st, 'CWE-134', 'Use of Externally-Controlled Format String', 'XTRIKE-DF-CPP-FMTSTR', 'HIGH', callee, absLine)
                }
              } else if (emitFindings) {
                suppressedSinkLines.add(`CWE-134:${absLine}`)
              }
            }
          }

          // CWE-78: system() / popen()
          if ((callee === 'system' || callee === 'popen') && args.length >= 1) {
            const st = evalCppExpr(args[0], curEnv, absLine, localSummaries, 'CWE-78')
            if (st?.tainted) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-CPP-CMDI',
                  cwe_id: 'CWE-78',
                  cwe_name: 'OS Command Injection',
                  severity: 'HIGH',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted dataflow from ${st.sourceExpr} passed to OS shell launcher ${callee}().`
                })
              } else {
                recordParamSink(st, 'CWE-78', 'OS Command Injection', 'XTRIKE-DF-CPP-CMDI', 'HIGH', callee, absLine)
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-78:${absLine}`)
            }
          }

          // CWE-89: sqlite3_exec / mysql_query / PQexec (sqlite3_prepare_v2 safe static SQL suppressed)
          if (callee === 'sqlite3_prepare_v2' && emitFindings) suppressedSinkLines.add(`CWE-89:${absLine}`)
          if ((callee === 'sqlite3_exec' || callee === 'mysql_query' || callee === 'PQexec') && args.length >= 2) {
            const qArg = args[1]
            const st = evalCppExpr(qArg, curEnv, absLine, localSummaries, 'CWE-89')
            if (st?.tainted && !emitFindings && st.sourceExpr.startsWith('param:')) {
              recordParamSink(st, 'CWE-89', 'SQL Injection', 'XTRIKE-DF-CPP-SQLI', 'HIGH', callee, absLine)
            } else if (st?.tainted && (classifySqlConstruction(qArg) === 'STRING_BUILT' || SQL_KEYWORD_RE.test(qArg) || st.hops.some((h) => SQL_KEYWORD_RE.test(h)))) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-CPP-SQLI',
                  cwe_id: 'CWE-89',
                  cwe_name: 'SQL Injection',
                  severity: 'HIGH',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted dataflow from ${st.sourceExpr} into unparameterized C SQL execution API ${callee}.`
                })
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-89:${absLine}`)
            }
          }

          // CWE-22: Path Traversal
          if ((callee === 'fopen' || callee === 'open' || callee === 'std::ifstream' || callee === 'ifstream') && args.length >= 1) {
            const st = evalCppExpr(args[0], curEnv, absLine, localSummaries, 'CWE-22')
            if (st?.tainted) {
              if (emitFindings) {
                addFinding({
                  rule_id: 'XTRIKE-DF-CPP-PATH',
                  cwe_id: 'CWE-22',
                  cwe_name: 'Path Traversal',
                  severity: 'HIGH',
                  finding_class: 'DATAFLOW_TAINT_CONFIRMED',
                  confidence: 'HIGH',
                  line_number: absLine,
                  evidence_line: evidence,
                  source_to_sink_trace: `${st.hops.join(' -> ')} -> ${callee}()`,
                  semantic_basis: `Tainted file path from ${st.sourceExpr} passed to ${callee}().`
                })
              } else {
                recordParamSink(st, 'CWE-22', 'Path Traversal', 'XTRIKE-DF-CPP-PATH', 'HIGH', callee, absLine)
              }
            } else if (emitFindings) {
              suppressedSinkLines.add(`CWE-22:${absLine}`)
            }
          }
        }
      }

      const execBlock = (blockText: string, baseLine: number, curEnv: Env, curFreed: Map<string, number>): boolean => {
        const stmts = splitTopLevelBlocks(blockText)
        let terminated = false
        for (const st of stmts) {
          if (terminated) break
          const s = st.text
          const absLine = baseLine + lineNumberAt(blockText, st.startOffset) - 1

          const ifM = /^if\s*\(([\s\S]+?)\)\s*\{/.exec(s)
          if (ifM) {
            const ob = s.indexOf('{')
            const cb = findMatchingBrace(s, ob)
            const envT = cloneEnv(curEnv)
            const freedT = new Map(curFreed)
            const termT = execBlock(s.slice(ob + 1, cb), absLine + lineNumberAt(s, ob) - 1, envT, freedT)
            const envE = cloneEnv(curEnv)
            const freedE = new Map(curFreed)
            let termE = false
            const afterElse = s.slice(cb + 1).trim()
            if (afterElse.startsWith('else')) {
              const eo = afterElse.indexOf('{')
              if (eo >= 0) {
                const ec = findMatchingBrace(afterElse, eo)
                termE = execBlock(afterElse.slice(eo + 1, ec), absLine + lineNumberAt(s, s.indexOf(afterElse, cb + 1) + eo) - 1, envE, freedE)
              }
            }
            if (termT && !termE) {
              curEnv.clear(); envE.forEach((v, k) => curEnv.set(k, v))
              curFreed.clear(); freedE.forEach((v, k) => curFreed.set(k, v))
            } else if (!termT && termE) {
              curEnv.clear(); envT.forEach((v, k) => curEnv.set(k, v))
              curFreed.clear(); freedT.forEach((v, k) => curFreed.set(k, v))
            } else if (termT && termE) {
              terminated = true
            } else {
              const j = joinEnv(envT, envE)
              curEnv.clear(); j.forEach((v, k) => curEnv.set(k, v))
              freedT.forEach((v, k) => curFreed.set(k, v))
              freedE.forEach((v, k) => curFreed.set(k, v))
            }
            continue
          }

          // Assignments / declarations (`[const] char *p = ...;` or `std::string q = ...;` or `p = NULL;`)
          const assignM = /^(?:(?:const\s+)?(?:char|wchar_t|std::string|string|auto|int|long|unsigned|void)\s*\*?\s*)*([A-Za-z_]\w*)(?:\[[^\]]*\])?\s*=\s*([\s\S]+)$/.exec(s)
          if (assignM && !s.startsWith('return ')) {
            const lhs = assignM[1]
            const rhs = assignM[2].trim()
            curFreed.delete(lhs)
            checkStmtSinks(rhs, absLine, curEnv, curFreed)
            const t = evalCppExpr(rhs, curEnv, absLine, localSummaries)
            if (t?.tainted) curEnv.set(lhs, { ...cloneState(t), hops: [...t.hops, `line ${absLine}: ${lhs}`] })
            else curEnv.delete(lhs)
            continue
          }

          // delete ptr / delete[] ptr
          const delM = /^delete(?:\[\])?\s+([A-Za-z_]\w*)$/.exec(s)
          if (delM) {
            curFreed.set(delM[1], absLine)
            continue
          }

          const retM = /^return(?:\s+([\s\S]+))?$/.exec(s)
          if (retM) {
            if (retM[1]) {
              checkStmtSinks(retM[1], absLine, curEnv, curFreed)
              const t = evalCppExpr(retM[1], curEnv, absLine, localSummaries)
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

          checkStmtSinks(s, absLine, curEnv, curFreed)
        }
        return terminated
      }

      execBlock(fn.body, fn.bodyStartLine, env, freedVars)

      if (!emitFindings) {
        const sum: CppFuncSummary = {
          name: fn.name,
          file: normalizedPath,
          params: fn.params,
          returnsParamIdx: [...returnsParamIdx],
          returnsFresh,
          sinksByParam
        }
        localSummaries.set(fn.name, sum)
        exportedSummaries.set(fn.name, sum)
      }
    }
  }

  return {
    findings,
    suppressions,
    suppressedSinkLines,
    analyzedLanguage: 'cpp',
    exportedSummaries
  }
}

export function analyzeCppProject(
  files: Array<{ path: string; content: string }>,
  options: { rounds?: number; maxParticipants?: number } = {}
): ProjectCrossFileResult {
  const cppFiles = files
    .map((f) => ({ path: f.path.replace(/\\/g, '/').replace(/^\.\//, ''), content: f.content }))
    .filter((f) => /\.(?:c|cc|cpp|cxx|h|hpp)$/i.test(f.path))
  const out: ProjectCrossFileResult = { findings: new Map(), participants: 0, rounds: 0, exported_functions: 0, skipped_reason: null }
  if (cppFiles.length < 2) {
    out.skipped_reason = 'FEWER_THAN_2_CPP_FILES'
    return out
  }

  const byStem = new Map<string, string[]>()
  for (const f of cppFiles) {
    const stem = f.path.replace(/\.(?:c|cc|cpp|cxx|h|hpp)$/i, '')
    const arr = byStem.get(stem) || []
    arr.push(f.path)
    byStem.set(stem, arr)
  }

  const edgesByFile = new Map<string, Set<string>>()
  const participantPaths = new Set<string>()
  const known = new Set(cppFiles.map((f) => f.path))
  for (const f of cppFiles) {
    const dir = f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : ''
    const targets = new Set<string>()
    const incRe = /(?:^|\n)\s*#include\s+"([^"]+)"/g
    let m: RegExpExecArray | null
    while ((m = incRe.exec(f.content)) !== null) {
      const inc = m[1].replace(/\\/g, '/').replace(/^\.\//, '')
      const cand = dir ? `${dir}/${inc}` : inc
      const resolved = known.has(cand) ? cand : known.has(inc) ? inc : cppFiles.find((x) => x.path.endsWith('/' + inc))?.path
      if (resolved && resolved !== f.path) {
        targets.add(resolved)
        // Also link matching implementation `.c`/`.cpp` if header `.h`/`.hpp` was included!
        const stem = resolved.replace(/\.(?:h|hpp)$/i, '')
        for (const impl of byStem.get(stem) || []) {
          if (impl !== f.path) targets.add(impl)
        }
      }
    }
    if (targets.size > 0) {
      participantPaths.add(f.path)
      targets.forEach((t) => participantPaths.add(t))
      edgesByFile.set(f.path, targets)
    }
  }

  const participants = cppFiles.filter((f) => participantPaths.has(f.path)).slice(0, options.maxParticipants ?? 400)
  out.participants = participants.length
  if (participants.length < 2) {
    out.skipped_reason = 'NO_CPP_INCLUDE_LINKS'
    return out
  }

  const rounds = options.rounds ?? 3
  let exportedByFile = new Map<string, Map<string, CppFuncSummary>>()
  let final = new Map<string, CppFileAnalysisResult>()

  for (let r = 0; r < rounds; r++) {
    const nextExported = new Map<string, Map<string, CppFuncSummary>>()
    final = new Map()
    for (const f of participants) {
      const ext = new Map<string, CppFuncSummary>()
      for (const target of edgesByFile.get(f.path) || []) {
        const tMap = exportedByFile.get(target)
        if (!tMap) continue
        for (const [fnName, sum] of tMap) ext.set(fnName, sum)
      }
      const res = analyzeCppDataflow(f.path, f.content, ext)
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
