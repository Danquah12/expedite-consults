/**
 * TrePath / XTRIKE Intraprocedural & Single-File Interprocedural Dataflow + Guard-Dominance Engine
 * (`TP227-A19` & `TP227-A20`).
 *
 * Capabilities:
 *   1. JavaScript / TypeScript: Compiler-AST (`@typescript-eslint/typescript-estree`) CFG traversal
 *      with def-use variable tracking, reassignment/sanitizer kill, array/template/concat propagation,
 *      fixed-point single-file interprocedural function summaries (param->return, param->sink, source-return),
 *      dominating positive/early-return guard analysis, sound branch-join union (single-branch sanitize
 *      remains tainted), and dead-branch suppression.
 *   2. Python & PHP: Indentation/brace block-scoped structured dataflow with function summaries,
 *      def-use reassignment kills, list/dict propagation, early-exit guards, branch-join union,
 *      and dead-branch suppression.
 *
 * Honest scope boundary: single-file scope only. Whole-program cross-file call graphs and arbitrary
 * heap-aliasing / SMT path solving are NOT claimed or implemented.
 */
import { parse as parseTsEstree } from '@typescript-eslint/typescript-estree'
import { classifySqlConstruction, readBalancedArgs, splitTopLevelArgs } from './staticSemantics.js'
import { analyzePythonDataflow, type FnSummary } from './pythonDataflow.js'
import { analyzeJavaDataflow, type JavaProjectIndex } from './javaDataflow.js'
import { analyzeJspDataflow } from './jspDataflow.js'
import { analyzeGoDataflow } from './goDataflow.js'
import { analyzeCSharpDataflow } from './csharpDataflow.js'
import { analyzeIacDataflow } from './iacAnalyzer.js'
import { analyzeTemplateDataflow, extractVueScriptBlocks } from './templateAnalyzer.js'
import { analyzeRustDataflow } from './rustDataflow.js'
import { analyzeCppDataflow } from './cppDataflow.js'

export interface TaintState {
  tainted: boolean
  sourceExpr: string
  sourceLine: number
  hops: string[]
  killedBy?: string
  guardedBy?: string
}

export interface DataflowFinding {
  rule_id: string
  cwe_id: string
  cwe_name: string
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  finding_class: 'DATAFLOW_TAINT_CONFIRMED' | 'INTERPROCEDURAL_TAINT_CONFIRMED' | 'PATTERN_CANDIDATE'
  confidence?: 'HIGH' | 'MEDIUM'
  line_number: number
  evidence_line: string
  source_to_sink_trace: string
  semantic_basis: string
  remediation?: string
  resource_type?: string
}

export interface DataflowSuppression {
  rule_id: string
  file_path: string
  line_number: number
  cwe_id: string
  reason: string
  evidence_line: string
}

export interface DataflowAnalysisResult {
  findings: DataflowFinding[]
  suppressions: DataflowSuppression[]
  /** Keys `${cwe_id}:${line_number}` whose sinks are dead, guarded, or proven reassigned clean. */
  suppressedSinkLines: Set<string>
  analyzedLanguage: 'js_ts' | 'python' | 'php' | 'java' | 'go' | 'csharp' | 'iac' | 'template' | 'rust' | 'cpp' | 'none'
}

type Env = Map<string, TaintState>

const NUMERIC_OR_GENERAL_KILL_RE = /^(?:parseInt|parseFloat|Number|Boolean|Math\.\w+|String\.length|int|float|bool|len|intval|floatval|abs)$/i
const SANITIZER_BY_CWE: Record<string, RegExp> = {
  'CWE-78': /^(?:shlex\.quote|escapeshellarg|escapeshellcmd|shellEscape)$/i,
  'CWE-79': /^(?:DOMPurify\.sanitize|sanitizeHtml|escapeHtml|_\.escape|encodeURIComponent|encodeURI|htmlspecialchars|htmlentities|Encode\.forHtml|html\.escape|markupsafe\.escape|escape_for_html|bleach\.clean|escape)$/i,
  'CWE-22': /^(?:path\.basename|os\.path\.basename|basename|secure_filename)$/i,
  'CWE-89': /^(?:parseInt|parseFloat|Number|int|float|intval|floatval|mysql_real_escape_string|mysqli_real_escape_string|sql\.quote)$/i
}

function cloneEnv(env: Env): Env {
  const copy: Env = new Map()
  for (const [k, v] of env.entries()) {
    copy.set(k, { ...v, hops: [...v.hops] })
  }
  return copy
}

/**
 * Sound may-be-tainted join across two reachable CFG branches:
 * A variable is clean after an `if/else` ONLY if it is clean on BOTH reachable paths.
 */
function joinEnvs(a: Env, b: Env): Env {
  const out: Env = new Map()
  const keys = new Set([...a.keys(), ...b.keys()])
  for (const k of keys) {
    const sa = a.get(k)
    const sb = b.get(k)
    if (sa?.tainted && sb?.tainted) {
      out.set(k, sa.hops.length >= sb.hops.length ? { ...sa, hops: [...sa.hops] } : { ...sb, hops: [...sb.hops] })
    } else if (sa?.tainted) {
      out.set(k, { ...sa, hops: [...sa.hops] })
    } else if (sb?.tainted) {
      out.set(k, { ...sb, hops: [...sb.hops] })
    } else if (sa || sb) {
      const ref = (sa || sb)!
      out.set(k, { ...ref, hops: [...ref.hops] })
    }
  }
  return out
}

function formatTrace(filePath: string, sinkLine: number, sinkApi: string, st: TaintState, isInterproc: boolean): string {
  const chain = [...st.hops, `L${sinkLine}:${sinkApi}`].join(' -> ')
  const prefix = isInterproc ? 'Interprocedural dataflow confirmed' : 'Intraprocedural def-use dataflow confirmed'
  return `${prefix} in ${filePath}:${sinkLine}: source ${st.sourceExpr}@L${st.sourceLine} -> ${chain}`
}

function isSanitizerForCwe(calleeName: string, cweId?: string): boolean {
  if (NUMERIC_OR_GENERAL_KILL_RE.test(calleeName)) return true
  if (cweId && SANITIZER_BY_CWE[cweId]?.test(calleeName)) return true
  if (!cweId) {
    return Object.values(SANITIZER_BY_CWE).some((re) => re.test(calleeName))
  }
  return false
}

// ===========================================================================================================
// 1. JS / TS AST DATAFLOW + INTERPROCEDURAL + GUARD-DOMINANCE ENGINE
// ===========================================================================================================

export interface JsFuncSummary {
  name: string
  file?: string
  params: string[]
  returnsTaintFromParams: Set<number>
  returnsFreshTaint: { sourceExpr: string; sourceLine: number; hops: string[] } | null
  sinksByParam: Array<{
    paramIndex: number
    rule_id: string
    cwe_id: string
    cwe_name: string
    severity: 'HIGH' | 'MEDIUM'
    sinkApi: string
    sinkLine: number
    sinkFile?: string
    evidenceLine: string
    innerHops: string[]
  }>
}

function jsCalleeName(node: any): string {
  if (!node || typeof node !== 'object') return ''
  if (node.type === 'Identifier') return String(node.name || '')
  if (node.type === 'MemberExpression') {
    const obj = jsCalleeName(node.object)
    const prop = node.property?.type === 'Identifier' ? String(node.property.name || '') : ''
    return obj && prop ? `${obj}.${prop}` : prop || obj
  }
  if (node.type === 'ChainExpression') return jsCalleeName(node.expression)
  return ''
}

function jsRootVar(node: any): string | null {
  if (!node || typeof node !== 'object') return null
  if (node.type === 'Identifier') return String(node.name || '')
  if (node.type === 'MemberExpression' && !node.computed) return jsRootVar(node.object)
  return null
}

function jsIsConstantLiteral(node: any): boolean {
  if (!node || typeof node !== 'object') return false
  if (node.type === 'Literal') return true
  if (node.type === 'TemplateLiteral' && (!node.expressions || node.expressions.length === 0)) return true
  if (node.type === 'BinaryExpression' && node.operator === '+') {
    return jsIsConstantLiteral(node.left) && jsIsConstantLiteral(node.right)
  }
  return false
}

function jsExprText(node: any, lines: string[]): string {
  const ln = Number(node?.loc?.start?.line || 1)
  return (lines[ln - 1] || '').trim()
}

const JS_SOURCE_ROOT_RE =
  /^(?:req|request)\.(?:query|body|params|headers|cookies)|^(?:window\.|document\.)?location(?:\.(?:hash|search|href))?$|^document\.(?:cookie|URL|referrer)$|^window\.name$|^process\.argv$/

function jsIsDirectSourceNode(node: any): string | null {
  if (!node || typeof node !== 'object') return null
  const name = jsCalleeName(node)
  if (JS_SOURCE_ROOT_RE.test(name)) return name
  if (node.type === 'MemberExpression') {
    const objName = jsCalleeName(node.object)
    if (JS_SOURCE_ROOT_RE.test(objName)) return name || objName
    const deeper = jsIsDirectSourceNode(node.object)
    if (deeper) return name || deeper
  }
  if (node.type === 'CallExpression') {
    const cName = jsCalleeName(node.callee)
    if (/^(?:URLSearchParams|searchParams)\.get$|^(?:req|request)\.header$/.test(cName)) return `${cName}(...)`
    if (node.callee?.type === 'MemberExpression') {
      const deeper = jsIsDirectSourceNode(node.callee.object)
      if (deeper) return `${deeper}.${node.callee.property?.name || 'method'}()`
    }
  }
  return null
}

function jsExtractGuardTargets(testNode: any, negated = false): Array<{ varName: string; positive: boolean; label: string }> {
  if (!testNode || typeof testNode !== 'object') return []
  if (testNode.type === 'UnaryExpression' && testNode.operator === '!') {
    return jsExtractGuardTargets(testNode.argument, !negated)
  }
  if (testNode.type === 'LogicalExpression') {
    // Only combine AND for positive guards or OR for negative early-return checks conservatively
    if (!negated && testNode.operator === '&&') {
      return [...jsExtractGuardTargets(testNode.left, false), ...jsExtractGuardTargets(testNode.right, false)]
    }
    if (negated && testNode.operator === '||') {
      return [...jsExtractGuardTargets(testNode.left, true), ...jsExtractGuardTargets(testNode.right, true)]
    }
    return []
  }
  if (testNode.type === 'CallExpression') {
    const c = jsCalleeName(testNode.callee)
    const args: any[] = Array.isArray(testNode.arguments) ? testNode.arguments : []
    // ALLOWED.includes(x) / ALLOWED.has(x) / /regex/.test(x) / validateX(x) / isSafe(x) / Number.isInteger(x)
    if (/\.(?:includes|has|test)$/.test(c) && args.length >= 1) {
      const rv = jsRootVar(args[0])
      if (rv) return [{ varName: rv, positive: !negated, label: `${c}(${rv})` }]
    }
    if (/^(?:isSafe\w*|isValid\w*|validate\w*|Number\.isInteger|Number\.isFinite|allowed\w*)$/i.test(c) && args.length >= 1) {
      const rv = jsRootVar(args[0])
      if (rv) return [{ varName: rv, positive: !negated, label: `${c}(${rv})` }]
    }
    if (c.endsWith('.startsWith') && testNode.callee?.object?.type === 'Identifier') {
      const v = String(testNode.callee.object.name)
      return [{ varName: v, positive: !negated, label: `${v}.startsWith(...)` }]
    }
  }
  if (testNode.type === 'BinaryExpression' && (testNode.operator === '===' || testNode.operator === '==')) {
    if (testNode.left?.type === 'UnaryExpression' && testNode.left.operator === 'typeof') {
      const v = jsRootVar(testNode.left.argument)
      if (v && testNode.right?.type === 'Literal' && (testNode.right.value === 'number' || testNode.right.value === 'boolean')) {
        return [{ varName: v, positive: !negated, label: `typeof ${v} === ${testNode.right.value}` }]
      }
    }
  }
  return []
}

function jsBlockAlwaysTerminates(node: any): boolean {
  if (!node || typeof node !== 'object') return false
  if (node.type === 'ReturnStatement' || node.type === 'ThrowStatement') return true
  if (node.type === 'BlockStatement' && Array.isArray(node.body)) {
    return node.body.some((st: any) => jsBlockAlwaysTerminates(st))
  }
  if (node.type === 'IfStatement') {
    return Boolean(node.alternate && jsBlockAlwaysTerminates(node.consequent) && jsBlockAlwaysTerminates(node.alternate))
  }
  return false
}

function jsAlwaysFalseLiteral(node: any): boolean {
  return Boolean(node && node.type === 'Literal' && (node.value === false || node.value === 0 || node.value === null))
}
function jsAlwaysTrueLiteral(node: any): boolean {
  return Boolean(node && node.type === 'Literal' && (node.value === true || node.value === 1))
}

function collectJsFunctions(ast: any): Map<string, { params: string[]; body: any; line: number }> {
  const fns = new Map<string, { params: string[]; body: any; line: number }>()
  const extractParams = (ps: any[]): string[] =>
    (ps || []).map((p) => (p?.type === 'Identifier' ? p.name : p?.type === 'AssignmentPattern' && p.left?.type === 'Identifier' ? p.left.name : '_'))

  const walk = (node: any) => {
    if (!node || typeof node !== 'object') return
    if (node.type === 'FunctionDeclaration' && node.id?.name && node.body) {
      fns.set(node.id.name, { params: extractParams(node.params), body: node.body, line: node.loc?.start?.line || 1 })
    } else if (node.type === 'VariableDeclarator' && node.id?.name && node.init && (node.init.type === 'FunctionExpression' || node.init.type === 'ArrowFunctionExpression')) {
      fns.set(node.id.name, { params: extractParams(node.init.params), body: node.init.body, line: node.loc?.start?.line || 1 })
    } else if (
      node.type === 'AssignmentExpression' &&
      node.left?.type === 'MemberExpression' &&
      node.left.property?.name &&
      (jsCalleeName(node.left.object) === 'exports' || jsCalleeName(node.left.object) === 'module.exports') &&
      (node.right?.type === 'FunctionExpression' || node.right?.type === 'ArrowFunctionExpression')
    ) {
      fns.set(node.left.property.name, { params: extractParams(node.right.params), body: node.right.body, line: node.loc?.start?.line || 1 })
    } else if (node.type === 'MethodDefinition' && node.key?.name && node.value?.body) {
      fns.set(node.key.name, { params: extractParams(node.value.params), body: node.value.body, line: node.loc?.start?.line || 1 })
    }
    for (const k of Object.keys(node)) {
      if (k === 'parent' || k === 'loc' || k === 'range') continue
      const v = node[k]
      if (Array.isArray(v)) v.forEach((it) => it && typeof it.type === 'string' && walk(it))
      else if (v && typeof v.type === 'string') walk(v)
    }
  }
  walk(ast)
  return fns
}

function collectLinesOfSinksInAst(node: any, out: Array<{ line: number; cwe: string; rule: string; src: string }>, lines: string[]) {
  if (!node || typeof node !== 'object') return
  const ln = Number(node.loc?.start?.line || 1)
  const src = (lines[ln - 1] || '').trim()
  if (node.type === 'CallExpression' || node.type === 'NewExpression') {
    const c = jsCalleeName(node.callee)
    if (/\.(?:query|execute|raw)$/.test(c)) out.push({ line: ln, cwe: 'CWE-89', rule: 'XTRIKE-DF-001', src })
    else if (/(?:^|\.)(?:exec|execSync|spawn|spawnSync)$/.test(c) && !/execFile/.test(c)) out.push({ line: ln, cwe: 'CWE-78', rule: 'XTRIKE-DF-002', src })
    else if (/^(?:eval|Function)$/.test(c) || c.endsWith('.eval')) out.push({ line: ln, cwe: 'CWE-94', rule: 'XTRIKE-DF-003', src })
    else if (/^(?:document\.write|document\.writeln)$/.test(c)) out.push({ line: ln, cwe: 'CWE-79', rule: 'XTRIKE-DF-004', src })
    else if (/(?:fs\.readFile|fs\.readFileSync|sendFile)$/.test(c)) out.push({ line: ln, cwe: 'CWE-22', rule: 'XTRIKE-DF-005', src })
  } else if (node.type === 'AssignmentExpression' && node.left?.type === 'MemberExpression') {
    const prop = node.left.property?.name
    if (prop === 'innerHTML' || prop === 'outerHTML') out.push({ line: ln, cwe: 'CWE-79', rule: 'XTRIKE-DF-004', src })
  }
  for (const k of Object.keys(node)) {
    if (k === 'parent' || k === 'loc' || k === 'range') continue
    const v = node[k]
    if (Array.isArray(v)) v.forEach((it) => it && typeof it.type === 'string' && collectLinesOfSinksInAst(it, out, lines))
    else if (v && typeof v.type === 'string') collectLinesOfSinksInAst(v, out, lines)
  }
}

function analyzeJsTsDataflow(
  filePath: string,
  content: string,
  externalSummaries?: Map<string, JsFuncSummary>
): DataflowAnalysisResult & { exportedSummaries: Map<string, JsFuncSummary> } {
  const lp = filePath.toLowerCase()
  const exportedSummaries = new Map<string, JsFuncSummary>()
  const result: DataflowAnalysisResult & { exportedSummaries: Map<string, JsFuncSummary> } = {
    findings: [],
    suppressions: [],
    suppressedSinkLines: new Set(),
    analyzedLanguage: 'js_ts',
    exportedSummaries
  }
  let ast: any
  try {
    ast = parseTsEstree(content, {
      loc: true,
      range: false,
      jsx: lp.endsWith('.jsx') || lp.endsWith('.tsx') || lp.endsWith('.js'),
      errorOnUnknownASTType: false
    })
  } catch {
    return result
  }

  const lines = content.split(/\r?\n/)
  const fnMap = collectJsFunctions(ast)
  const summaries = new Map<string, JsFuncSummary>()
  for (const [name, fn] of fnMap.entries()) {
    const sum: JsFuncSummary = {
      name,
      file: filePath,
      params: fn.params,
      returnsTaintFromParams: new Set(),
      returnsFreshTaint: null,
      sinksByParam: []
    }
    summaries.set(name, sum)
    exportedSummaries.set(name, sum)
  }
  if (externalSummaries) {
    for (const [key, ext] of externalSummaries.entries()) {
      if (!summaries.has(key)) summaries.set(key, ext)
    }
  }

  const evalExpr = (node: any, env: Env, targetCwe?: string): { state: TaintState | null; isDirectSource: boolean; allVarsClean: boolean } => {
    if (!node || typeof node !== 'object') return { state: null, isDirectSource: false, allVarsClean: true }

    const directSrc = jsIsDirectSourceNode(node)
    if (directSrc && node.type !== 'CallExpression') {
      const ln = Number(node.loc?.start?.line || 1)
      return {
        state: { tainted: true, sourceExpr: directSrc, sourceLine: ln, hops: [] },
        isDirectSource: true,
        allVarsClean: false
      }
    }

    if (jsIsConstantLiteral(node)) {
      return { state: { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], killedBy: 'CONSTANT_LITERAL' }, isDirectSource: false, allVarsClean: true }
    }

    if (node.type === 'Identifier') {
      const st = env.get(node.name)
      if (!st) return { state: null, isDirectSource: false, allVarsClean: false }
      return { state: st, isDirectSource: false, allVarsClean: !st.tainted }
    }

    if (node.type === 'MemberExpression') {
      const srcHit = jsIsDirectSourceNode(node)
      if (srcHit) {
        const ln = Number(node.loc?.start?.line || 1)
        return { state: { tainted: true, sourceExpr: srcHit, sourceLine: ln, hops: [] }, isDirectSource: true, allVarsClean: false }
      }
      const root = jsRootVar(node)
      if (root && env.has(root)) {
        const st = env.get(root)!
        return { state: st, isDirectSource: false, allVarsClean: !st.tainted }
      }
      if (node.computed) {
        const objRes = evalExpr(node.object, env, targetCwe)
        if (objRes.state?.tainted) return objRes
      }
      return { state: null, isDirectSource: false, allVarsClean: false }
    }

    if (node.type === 'BinaryExpression') {
      const l = evalExpr(node.left, env, targetCwe)
      const r = evalExpr(node.right, env, targetCwe)
      if (l.state?.tainted) return { state: l.state, isDirectSource: l.isDirectSource && !r.state?.tainted && l.state.hops.length === 0, allVarsClean: false }
      if (r.state?.tainted) return { state: r.state, isDirectSource: r.isDirectSource && !l.state?.tainted && r.state.hops.length === 0, allVarsClean: false }
      if ((l.allVarsClean && r.allVarsClean) && (l.state || r.state)) {
        const cleanSt = l.state || r.state
        return { state: cleanSt, isDirectSource: false, allVarsClean: true }
      }
      return { state: null, isDirectSource: false, allVarsClean: false }
    }

    if (node.type === 'TemplateLiteral') {
      let sawCleanTracked = false
      let anyUntracked = false
      for (const expr of node.expressions || []) {
        const res = evalExpr(expr, env, targetCwe)
        if (res.state?.tainted) {
          return { state: res.state, isDirectSource: res.isDirectSource && res.state.hops.length === 0, allVarsClean: false }
        }
        if (res.allVarsClean && res.state) sawCleanTracked = true
        else if (!jsIsConstantLiteral(expr)) anyUntracked = true
      }
      if (sawCleanTracked && !anyUntracked) {
        return { state: { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], killedBy: 'CLEAN_OPERANDS' }, isDirectSource: false, allVarsClean: true }
      }
      return { state: null, isDirectSource: false, allVarsClean: false }
    }

    if (node.type === 'LogicalExpression' || node.type === 'ConditionalExpression') {
      const parts = node.type === 'ConditionalExpression' ? [node.consequent, node.alternate] : [node.left, node.right]
      for (const p of parts) {
        const r = evalExpr(p, env, targetCwe)
        if (r.state?.tainted) return r
      }
      return { state: null, isDirectSource: false, allVarsClean: false }
    }

    if (node.type === 'CallExpression' || node.type === 'NewExpression') {
      const cName = jsCalleeName(node.callee)
      const shortName = cName.split('.').pop() || cName
      if (isSanitizerForCwe(cName, targetCwe) || isSanitizerForCwe(shortName, targetCwe)) {
        return {
          state: { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], killedBy: `SANITIZER:${cName}` },
          isDirectSource: false,
          allVarsClean: true
        }
      }
      if (directSrc) {
        const ln = Number(node.loc?.start?.line || 1)
        return { state: { tainted: true, sourceExpr: directSrc, sourceLine: ln, hops: [] }, isDirectSource: true, allVarsClean: false }
      }
      const sum = summaries.get(cName) || summaries.get(shortName)
      if (sum) {
        const ln = Number(node.loc?.start?.line || 1)
        const xfile = sum.file && sum.file !== filePath ? [`XFILE:${sum.file}:${sum.name}`] : []
        if (sum.returnsFreshTaint) {
          return {
            state: {
              tainted: true,
              sourceExpr: sum.returnsFreshTaint.sourceExpr,
              sourceLine: sum.returnsFreshTaint.sourceLine,
              hops: [`CALL:${shortName}@L${ln}`, ...xfile, ...sum.returnsFreshTaint.hops]
            },
            isDirectSource: false,
            allVarsClean: false
          }
        }
        const args: any[] = Array.isArray(node.arguments) ? node.arguments : []
        for (const pIdx of sum.returnsTaintFromParams) {
          if (args[pIdx]) {
            const argRes = evalExpr(args[pIdx], env, targetCwe)
            if (argRes.state?.tainted) {
              return {
                state: {
                  tainted: true,
                  sourceExpr: argRes.state.sourceExpr,
                  sourceLine: argRes.state.sourceLine,
                  hops: [...argRes.state.hops, `CALL:${shortName}@L${ln}`, ...xfile]
                },
                isDirectSource: false,
                allVarsClean: false
              }
            }
          }
        }
      }
      // String transforms like x.trim() / String(x)
      if (node.callee?.type === 'MemberExpression' && /^(?:trim|toLowerCase|toUpperCase|slice|replace)$/.test(shortName)) {
        const objRes = evalExpr(node.callee.object, env, targetCwe)
        if (objRes.state?.tainted) return objRes
      }
    }

    if (node.type === 'AwaitExpression') return evalExpr(node.argument, env, targetCwe)
    return { state: null, isDirectSource: false, allVarsClean: false }
  }

  const runStatements = (
    stmts: any[],
    env: Env,
    opts: { recordFindings: boolean; summaryBuilder?: JsFuncSummary; paramNames?: string[] }
  ): Env => {
    let cur = env
    for (const stmt of stmts) {
      cur = runNode(stmt, cur, opts)
    }
    return cur
  }

  const checkSinkCall = (
    cName: string,
    args: any[],
    ln: number,
    srcLine: string,
    env: Env,
    opts: { recordFindings: boolean; summaryBuilder?: JsFuncSummary; paramNames?: string[] }
  ) => {
    const checkArg = (
      argNode: any,
      rule_id: string,
      cwe_id: string,
      cwe_name: string,
      severity: 'HIGH' | 'MEDIUM',
      sinkApi: string
    ) => {
      if (!argNode) return
      const res = evalExpr(argNode, env, cwe_id)
      if (res.state?.tainted) {
        const isInterproc = res.state.hops.some((h) => h.startsWith('CALL:') || h.startsWith('PARAM:'))
        // If summary building for a function parameter, capture param->sink edge
        if (opts.summaryBuilder && opts.paramNames) {
          const pMatch = opts.paramNames.findIndex((pn) => res.state!.hops[0] === `PARAM:${pn}` || res.state!.sourceExpr === `PARAM:${pn}`)
          if (pMatch >= 0 && !opts.summaryBuilder.sinksByParam.some((s) => s.paramIndex === pMatch && s.sinkLine === ln && s.cwe_id === cwe_id)) {
            opts.summaryBuilder.sinksByParam.push({
              paramIndex: pMatch,
              rule_id,
              cwe_id,
              cwe_name,
              severity,
              sinkApi,
              sinkLine: ln,
              evidenceLine: srcLine,
              innerHops: res.state.hops.filter((h) => !h.startsWith('PARAM:'))
            })
          }
        }
        // Only emit DATAFLOW/INTERPROCEDURAL finding if it flowed through >=1 var hop or interprocedural call
        // (direct same-line source expressions stay SAME_LINE_TAINT_SOURCE to preserve existing ground-truth contract)
        if (opts.recordFindings && (res.state.hops.length > 0 || isInterproc) && !res.state.sourceExpr.startsWith('PARAM:')) {
          const findingClass = isInterproc ? 'INTERPROCEDURAL_TAINT_CONFIRMED' : 'DATAFLOW_TAINT_CONFIRMED'
          if (!result.findings.some((f) => f.cwe_id === cwe_id && f.line_number === ln)) {
            result.findings.push({
              rule_id,
              cwe_id,
              cwe_name,
              severity,
              finding_class: findingClass,
              line_number: ln,
              evidence_line: srcLine,
              source_to_sink_trace: formatTrace(filePath, ln, sinkApi, res.state, isInterproc),
              semantic_basis: isInterproc
                ? 'AST interprocedural function-summary dataflow proved attacker source flows across call boundary into unguarded sink.'
                : 'AST intraprocedural def-use dataflow proved attacker source flows via variable chain into sink with no dominating guard or kill.'
            })
          }
        }
      } else if (opts.recordFindings && res.allVarsClean && res.state && (res.state.killedBy || res.state.guardedBy)) {
        const key = `${cwe_id}:${ln}`
        result.suppressedSinkLines.add(key)
        result.suppressions.push({
          rule_id,
          file_path: filePath,
          line_number: ln,
          cwe_id,
          reason: res.state.guardedBy
            ? `DOMINATING_GUARD:${res.state.guardedBy}`
            : `DATAFLOW_KILLED:${res.state.killedBy}`,
          evidence_line: srcLine.slice(0, 140)
        })
      }
    }

    if (/\.(?:query|execute|raw)$/.test(cName) && args.length > 0) {
      checkArg(args[0], 'XTRIKE-DF-001', 'CWE-89', 'Improper Neutralization of Special Elements used in an SQL Command (SQL Injection)', 'HIGH', cName)
    } else if (/(?:^|\.)(?:exec|execSync)$/.test(cName) && !/execFile/.test(cName) && args.length > 0) {
      checkArg(args[0], 'XTRIKE-DF-002', 'CWE-78', 'Improper Neutralization of Special Elements used in an OS Command (OS Command Injection)', 'HIGH', cName)
    } else if (/^(?:eval|Function)$/.test(cName) || cName.endsWith('.eval')) {
      checkArg(args[0], 'XTRIKE-DF-003', 'CWE-94', 'Improper Control of Generation of Code (Code Injection)', 'HIGH', cName)
    } else if (/^(?:document\.write|document\.writeln)$/.test(cName) || /\.send$/.test(cName)) {
      checkArg(args[0], 'XTRIKE-DF-004', 'CWE-79', 'Improper Neutralization of Input During Web Page Generation (XSS)', 'MEDIUM', cName)
    } else if (/(?:fs\.readFile|fs\.readFileSync|sendFile)$/.test(cName) && args.length > 0) {
      checkArg(args[0], 'XTRIKE-DF-005', 'CWE-22', 'Improper Limitation of a Pathname to a Restricted Directory (Path Traversal)', 'HIGH', cName)
    }

    // Interprocedural / cross-file callee sink check: caller passes tainted arg into helper(param) whose summary hits a sink
    const shortName = cName.split('.').pop() || cName
    const sum = summaries.get(cName) || summaries.get(shortName)
    if (sum) {
      const isXfile = Boolean(sum.file && sum.file !== filePath)
      const xHops = isXfile ? [`XFILE:${sum.file}:${sum.name}`] : []
      if (!opts.recordFindings && opts.summaryBuilder && opts.paramNames) {
        for (const sp of sum.sinksByParam) {
          const argNode = args[sp.paramIndex]
          if (!argNode) continue
          const argRes = evalExpr(argNode, env, sp.cwe_id)
          if (argRes.state?.tainted) {
            const pMatch = opts.paramNames.findIndex((pn) => argRes.state!.hops[0] === `PARAM:${pn}` || argRes.state!.sourceExpr === `PARAM:${pn}`)
            if (pMatch >= 0 && !opts.summaryBuilder.sinksByParam.some((s) => s.paramIndex === pMatch && s.sinkLine === sp.sinkLine && s.cwe_id === sp.cwe_id)) {
              opts.summaryBuilder.sinksByParam.push({
                paramIndex: pMatch,
                rule_id: sp.rule_id,
                cwe_id: sp.cwe_id,
                cwe_name: sp.cwe_name,
                severity: sp.severity,
                sinkApi: sp.sinkApi,
                sinkLine: sp.sinkLine,
                sinkFile: sp.sinkFile ?? sum.file,
                evidenceLine: sp.evidenceLine,
                innerHops: [`CALL:${shortName}@L${ln}`, ...xHops, ...sp.innerHops]
              })
            }
          }
        }
      }
      if (opts.recordFindings) {
        for (const sp of sum.sinksByParam) {
          const argNode = args[sp.paramIndex]
          if (!argNode) continue
          const argRes = evalExpr(argNode, env, sp.cwe_id)
          if (argRes.state?.tainted && !argRes.state.sourceExpr.startsWith('PARAM:')) {
            const targetFile = sp.sinkFile ?? sum.file
            const xHopAll = isXfile ? [`XFILE:${targetFile || sum.file}:${sum.name}`] : []
            const fullState: TaintState = {
              tainted: true,
              sourceExpr: argRes.state.sourceExpr,
              sourceLine: argRes.state.sourceLine,
              hops: [...argRes.state.hops, `CALL:${shortName}@L${ln}`, ...xHopAll, ...sp.innerHops]
            }
            const reportLine = isXfile ? ln : sp.sinkLine
            const reportEv = isXfile ? srcLine : sp.evidenceLine
            if (!result.findings.some((f) => f.cwe_id === sp.cwe_id && f.line_number === reportLine)) {
              result.findings.push({
                rule_id: sp.rule_id,
                cwe_id: sp.cwe_id,
                cwe_name: sp.cwe_name,
                severity: sp.severity,
                finding_class: 'INTERPROCEDURAL_TAINT_CONFIRMED',
                line_number: reportLine,
                evidence_line: reportEv,
                source_to_sink_trace: isXfile
                  ? `${formatTrace(filePath, ln, `${shortName}()`, fullState, true)} -> ${targetFile}:${sp.sinkLine}:${sp.sinkApi}`
                  : formatTrace(filePath, sp.sinkLine, sp.sinkApi, fullState, true),
                semantic_basis: isXfile
                  ? `AST cross-file dataflow proved caller argument in ${filePath}:L${ln} flows into ${targetFile}:${sp.sinkLine} (${sp.sinkApi}).`
                  : `AST interprocedural dataflow confirmed caller argument at L${ln} flows into callee ${shortName}() sink at L${sp.sinkLine}.`
              })
            }
          }
        }
      }
    }
  }

  const runNode = (
    node: any,
    env: Env,
    opts: { recordFindings: boolean; summaryBuilder?: JsFuncSummary; paramNames?: string[] }
  ): Env => {
    if (!node || typeof node !== 'object') return env
    const ln = Number(node.loc?.start?.line || 1)
    const srcLine = (lines[ln - 1] || '').trim()

    switch (node.type) {
      case 'Program':
      case 'BlockStatement':
        return runStatements(node.body || [], env, opts)

      case 'FunctionDeclaration': {
        if (!opts.recordFindings) return env
        const fn = fnMap.get(node.id?.name)
        if (fn) {
          const fnEnv = cloneEnv(env)
          for (const p of fn.params) {
            if (p !== '_') fnEnv.delete(p)
          }
          runNode(fn.body, fnEnv, { recordFindings: true })
        }
        return env
      }

      case 'ExportNamedDeclaration':
      case 'ExportDefaultDeclaration':
        return node.declaration ? runNode(node.declaration, env, opts) : env

      case 'FunctionExpression':
      case 'ArrowFunctionExpression': {
        if (!opts.recordFindings || !node.body) return env
        const fnEnv = cloneEnv(env)
        for (const p of node.params || []) {
          if (p?.type === 'Identifier' && p.name !== '_') fnEnv.delete(p.name)
        }
        runNode(node.body, fnEnv, { recordFindings: true })
        return env
      }

      case 'VariableDeclaration': {
        const cur = cloneEnv(env)
        for (const decl of node.declarations || []) {
          if (!decl.init) continue
          if (decl.init.type === 'FunctionExpression' || decl.init.type === 'ArrowFunctionExpression') {
            if (opts.recordFindings && decl.id?.name && decl.init.body) {
              const fnEnv = cloneEnv(cur)
              const fn = fnMap.get(decl.id.name)
              for (const p of fn?.params || []) if (p !== '_') fnEnv.delete(p)
              runNode(decl.init.body, fnEnv, { recordFindings: true })
            }
            continue
          }
          const evalRes = evalExpr(decl.init, cur)
          if (decl.id?.type === 'Identifier') {
            const vName = String(decl.id.name)
            if (evalRes.state?.tainted) {
              cur.set(vName, {
                tainted: true,
                sourceExpr: evalRes.state.sourceExpr,
                sourceLine: evalRes.state.sourceLine,
                hops: [...evalRes.state.hops, `L${ln}:${vName}`]
              })
            } else if (evalRes.allVarsClean && evalRes.state) {
              cur.set(vName, { ...evalRes.state, tainted: false })
              if (opts.recordFindings && (evalRes.state.killedBy || evalRes.state.guardedBy) && classifySqlConstruction(srcLine) === 'STRING_BUILT') {
                result.suppressedSinkLines.add(`CWE-89:${ln}`)
                result.suppressions.push({
                  rule_id: 'XTRIKE-DF-001',
                  file_path: filePath,
                  line_number: ln,
                  cwe_id: 'CWE-89',
                  reason: evalRes.state.guardedBy ? `DOMINATING_GUARD:${evalRes.state.guardedBy}` : `DATAFLOW_KILLED:${evalRes.state.killedBy}`,
                  evidence_line: srcLine.slice(0, 140)
                })
              }
            } else {
              cur.delete(vName)
            }
          } else if (decl.id?.type === 'ObjectPattern') {
            for (const prop of decl.id.properties || []) {
              const vName = prop.value?.type === 'Identifier' ? prop.value.name : prop.key?.name
              if (!vName) continue
              if (evalRes.state?.tainted) {
                cur.set(vName, {
                  tainted: true,
                  sourceExpr: `${evalRes.state.sourceExpr}.${prop.key?.name || vName}`,
                  sourceLine: evalRes.state.sourceLine,
                  hops: [...evalRes.state.hops, `L${ln}:${vName}`]
                })
              } else if (evalRes.allVarsClean && evalRes.state) {
                cur.set(vName, { ...evalRes.state, tainted: false })
              }
            }
          }
          // Also inspect init expressions for nested sink calls
          runNode(decl.init, cur, opts)
        }
        return cur
      }

      case 'ExpressionStatement':
        return runNode(node.expression, env, opts)

      case 'AssignmentExpression': {
        const cur = cloneEnv(env)
        // First visit RHS in case RHS contains a call
        runNode(node.right, cur, opts)
        if (node.left?.type === 'MemberExpression' && (node.left.property?.name === 'innerHTML' || node.left.property?.name === 'outerHTML')) {
          const rhsRes = evalExpr(node.right, cur, 'CWE-79')
          if (rhsRes.state?.tainted) {
            const isInterproc = rhsRes.state.hops.some((h) => h.startsWith('CALL:') || h.startsWith('PARAM:'))
            if (opts.summaryBuilder && opts.paramNames) {
              const pMatch = opts.paramNames.findIndex((pn) => rhsRes.state!.hops[0] === `PARAM:${pn}` || rhsRes.state!.sourceExpr === `PARAM:${pn}`)
              if (pMatch >= 0) {
                opts.summaryBuilder.sinksByParam.push({
                  paramIndex: pMatch,
                  rule_id: 'XTRIKE-DF-004',
                  cwe_id: 'CWE-79',
                  cwe_name: 'Improper Neutralization of Input During Web Page Generation (XSS)',
                  severity: 'MEDIUM',
                  sinkApi: `.${node.left.property.name}`,
                  sinkLine: ln,
                  evidenceLine: srcLine,
                  innerHops: rhsRes.state.hops.filter((h) => !h.startsWith('PARAM:'))
                })
              }
            }
            if (opts.recordFindings && (rhsRes.state.hops.length > 0 || isInterproc) && !rhsRes.state.sourceExpr.startsWith('PARAM:')) {
              result.findings.push({
                rule_id: 'XTRIKE-DF-004',
                cwe_id: 'CWE-79',
                cwe_name: 'Improper Neutralization of Input During Web Page Generation (XSS)',
                severity: 'MEDIUM',
                finding_class: isInterproc ? 'INTERPROCEDURAL_TAINT_CONFIRMED' : 'DATAFLOW_TAINT_CONFIRMED',
                line_number: ln,
                evidence_line: srcLine,
                source_to_sink_trace: formatTrace(filePath, ln, `.${node.left.property.name}`, rhsRes.state, isInterproc),
                semantic_basis: 'AST def-use dataflow proved attacker input reaches DOM HTML sink without sanitization along all paths.'
              })
            }
          } else if (opts.recordFindings && rhsRes.allVarsClean && rhsRes.state && (rhsRes.state.killedBy || rhsRes.state.guardedBy)) {
            result.suppressedSinkLines.add(`CWE-79:${ln}`)
            result.suppressions.push({
              rule_id: 'XTRIKE-DF-004',
              file_path: filePath,
              line_number: ln,
              cwe_id: 'CWE-79',
              reason: rhsRes.state.guardedBy ? `DOMINATING_GUARD:${rhsRes.state.guardedBy}` : `DATAFLOW_KILLED:${rhsRes.state.killedBy}`,
              evidence_line: srcLine.slice(0, 140)
            })
          }
          return cur
        }

        if (node.left?.type === 'Identifier') {
          const vName = String(node.left.name)
          const rhsRes = evalExpr(node.right, cur)
          if (rhsRes.state?.tainted) {
            cur.set(vName, {
              tainted: true,
              sourceExpr: rhsRes.state.sourceExpr,
              sourceLine: rhsRes.state.sourceLine,
              hops: [...rhsRes.state.hops, `L${ln}:${vName}`]
            })
          } else if (rhsRes.allVarsClean && rhsRes.state) {
            cur.set(vName, { ...rhsRes.state, tainted: false })
          } else {
            cur.delete(vName)
          }
        }
        return cur
      }

      case 'CallExpression':
      case 'NewExpression': {
        const cName = jsCalleeName(node.callee)
        const args: any[] = Array.isArray(node.arguments) ? node.arguments : []
        checkSinkCall(cName, args, ln, srcLine, env, opts)
        // Array propagation: arr.push(tainted)
        if (node.callee?.type === 'MemberExpression' && node.callee.property?.name === 'push' && args.length > 0) {
          const arrName = jsRootVar(node.callee.object)
          if (arrName) {
            const argRes = evalExpr(args[0], env)
            if (argRes.state?.tainted) {
              const cur = cloneEnv(env)
              cur.set(arrName, {
                tainted: true,
                sourceExpr: argRes.state.sourceExpr,
                sourceLine: argRes.state.sourceLine,
                hops: [...argRes.state.hops, `L${ln}:${arrName}.push`]
              })
              return cur
            }
          }
        }
        return env
      }

      case 'ReturnStatement': {
        if (node.argument) {
          runNode(node.argument, env, opts)
          if (opts.summaryBuilder && opts.paramNames) {
            const retRes = evalExpr(node.argument, env)
            if (retRes.state?.tainted) {
              if (retRes.state.sourceExpr.startsWith('PARAM:')) {
                const idx = opts.paramNames.indexOf(retRes.state.sourceExpr.slice('PARAM:'.length))
                if (idx >= 0) opts.summaryBuilder.returnsTaintFromParams.add(idx)
              } else {
                opts.summaryBuilder.returnsFreshTaint = {
                  sourceExpr: retRes.state.sourceExpr,
                  sourceLine: retRes.state.sourceLine,
                  hops: retRes.state.hops
                }
              }
            }
          }
        }
        return env
      }

      case 'IfStatement': {
        // 1. Dead branch handling: if (false) { ... }
        if (jsAlwaysFalseLiteral(node.test)) {
          if (opts.recordFindings) {
            const deadSinks: Array<{ line: number; cwe: string; rule: string; src: string }> = []
            collectLinesOfSinksInAst(node.consequent, deadSinks, lines)
            for (const ds of deadSinks) {
              result.suppressedSinkLines.add(`${ds.cwe}:${ds.line}`)
              result.suppressions.push({
                rule_id: ds.rule,
                file_path: filePath,
                line_number: ds.line,
                cwe_id: ds.cwe,
                reason: 'DEAD_BRANCH_UNREACHABLE_SINK',
                evidence_line: ds.src.slice(0, 140)
              })
            }
          }
          return node.alternate ? runNode(node.alternate, env, opts) : env
        }
        if (jsAlwaysTrueLiteral(node.test)) {
          if (opts.recordFindings && node.alternate) {
            const deadSinks: Array<{ line: number; cwe: string; rule: string; src: string }> = []
            collectLinesOfSinksInAst(node.alternate, deadSinks, lines)
            for (const ds of deadSinks) {
              result.suppressedSinkLines.add(`${ds.cwe}:${ds.line}`)
              result.suppressions.push({
                rule_id: ds.rule,
                file_path: filePath,
                line_number: ds.line,
                cwe_id: ds.cwe,
                reason: 'DEAD_BRANCH_UNREACHABLE_SINK',
                evidence_line: ds.src.slice(0, 140)
              })
            }
          }
          return runNode(node.consequent, env, opts)
        }

        const guards = jsExtractGuardTargets(node.test, false)
        const thenEnvInit = cloneEnv(env)
        const elseEnvInit = cloneEnv(env)
        for (const g of guards) {
          if (g.positive) {
            thenEnvInit.set(g.varName, { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], guardedBy: g.label })
          } else {
            elseEnvInit.set(g.varName, { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], guardedBy: g.label })
          }
        }

        const thenTerminates = jsBlockAlwaysTerminates(node.consequent)
        const thenOut = runNode(node.consequent, thenEnvInit, opts)

        // Dominating early-return / throw guard: `if (!isSafe(x)) return; sink(x);`
        if (thenTerminates && !node.alternate) {
          const postGuardEnv = cloneEnv(elseEnvInit)
          for (const g of guards) {
            if (!g.positive) {
              postGuardEnv.set(g.varName, { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], guardedBy: `EARLY_EXIT:${g.label}` })
            }
          }
          return postGuardEnv
        }

        const elseTerminates = node.alternate ? jsBlockAlwaysTerminates(node.alternate) : false
        const elseOut = node.alternate ? runNode(node.alternate, elseEnvInit, opts) : elseEnvInit
        if (thenTerminates && elseTerminates) return env
        if (thenTerminates) return elseOut
        if (elseTerminates) return thenOut
        return joinEnvs(thenOut, elseOut)
      }

      case 'TryStatement': {
        let cur = runNode(node.block, env, opts)
        if (node.handler?.body) cur = joinEnvs(cur, runNode(node.handler.body, env, opts))
        if (node.finalizer) cur = runNode(node.finalizer, cur, opts)
        return cur
      }

      case 'ForStatement':
      case 'ForOfStatement':
      case 'ForInStatement':
      case 'WhileStatement':
        return joinEnvs(env, runNode(node.body, env, opts))

      default:
        return env
    }
  }

  // Pass 1: Fixed-point interprocedural function summaries (up to 4 iterations)
  for (let pass = 0; pass < 4; pass++) {
    for (const [fnName, fn] of fnMap.entries()) {
      const sum = summaries.get(fnName)!
      const pEnv: Env = new Map()
      for (const p of fn.params) {
        if (p !== '_') pEnv.set(p, { tainted: true, sourceExpr: `PARAM:${p}`, sourceLine: fn.line, hops: [`PARAM:${p}`] })
      }
      runNode(fn.body, pEnv, { recordFindings: false, summaryBuilder: sum, paramNames: fn.params })
      if (fn.body && fn.body.type !== 'BlockStatement') {
        const retRes = evalExpr(fn.body, pEnv)
        if (retRes.state?.tainted) {
          if (retRes.state.sourceExpr.startsWith('PARAM:')) {
            const idx = fn.params.indexOf(retRes.state.sourceExpr.slice('PARAM:'.length))
            if (idx >= 0) sum.returnsTaintFromParams.add(idx)
          } else {
            sum.returnsFreshTaint = { sourceExpr: retRes.state.sourceExpr, sourceLine: retRes.state.sourceLine, hops: retRes.state.hops }
          }
        }
      }
    }
  }

  // Pass 2: Full top-level + function-body dataflow verification
  runNode(ast, new Map(), { recordFindings: true })
  return result
}

// ===========================================================================================================
// 2. PYTHON & PHP STRUCTURED BLOCK DATAFLOW + INTERPROCEDURAL + GUARD ENGINE
// ===========================================================================================================

interface StructuredStmt {
  lineNumber: number
  indent: number
  text: string
}

const PY_SOURCE_RE =
  /\b(?:request\.(?:args|form|cookies|values|headers|json|data|get_json)|flask\.request|parse_qs|urllib\.parse\.unquote_plus|sys\.argv|input\s*\()/
const PHP_SOURCE_RE = /\$_(?:GET|POST|REQUEST|COOKIE|FILES|SERVER|ENV)\b/

function evaluateStructuredExpr(
  expr: string,
  env: Env,
  lang: 'python' | 'php',
  fnSummaries: Map<string, { file?: string; returnsParamIdx: Set<number>; returnsFresh: TaintState | null }>,
  lineNumber: number,
  targetCwe?: string,
  currentFilePath?: string
): { state: TaintState | null; isDirectSource: boolean; allVarsClean: boolean } {
  const s = (expr || '').trim()
  if (!s) return { state: null, isDirectSource: false, allVarsClean: false }

  const mCall = s.match(/^([A-Za-z_][\w.]*)\s*\(([\s\S]*)\)$/)
  if (mCall) {
    const callee = mCall[1]
    if (isSanitizerForCwe(callee, targetCwe) || (lang === 'php' && /^\(\s*int\s*\)/.test(s))) {
      return {
        state: { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], killedBy: `SANITIZER:${callee}` },
        isDirectSource: false,
        allVarsClean: true
      }
    }
    const fSum = fnSummaries.get(callee)
    if (fSum) {
      const xfile = fSum.file && currentFilePath && fSum.file !== currentFilePath ? [`XFILE:${fSum.file}:${callee}`] : []
      if (fSum.returnsFresh) {
        return {
          state: {
            tainted: true,
            sourceExpr: fSum.returnsFresh.sourceExpr,
            sourceLine: fSum.returnsFresh.sourceLine,
            hops: [`CALL:${callee}@L${lineNumber}`, ...xfile, ...fSum.returnsFresh.hops]
          },
          isDirectSource: false,
          allVarsClean: false
        }
      }
      const cArgs = splitTopLevelArgs(mCall[2])
      for (const idx of fSum.returnsParamIdx) {
        if (cArgs[idx]) {
          const ar = evaluateStructuredExpr(cArgs[idx], env, lang, fnSummaries, lineNumber, targetCwe, currentFilePath)
          if (ar.state?.tainted) {
            return {
              state: {
                tainted: true,
                sourceExpr: ar.state.sourceExpr,
                sourceLine: ar.state.sourceLine,
                hops: [...ar.state.hops, `CALL:${callee}@L${lineNumber}`, ...xfile]
              },
              isDirectSource: false,
              allVarsClean: false
            }
          }
        }
      }
    }
  }

  if (lang === 'php' && /^\(\s*(?:int|float|bool)\s*\)\s*\$?[A-Za-z_]\w*/.test(s)) {
    return {
      state: { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], killedBy: 'PHP_INT_CAST' },
      isDirectSource: false,
      allVarsClean: true
    }
  }

  // Constant literal check
  if (
    /^(?:['"][^'"$]*['"]|\d+(?:\.\d+)?|True|False|None|null|true|false)$/.test(s) &&
    !(lang === 'python' && /^f['"]/.test(s) && /\{[^}]+\}/.test(s))
  ) {
    return {
      state: { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], killedBy: 'CONSTANT_LITERAL' },
      isDirectSource: false,
      allVarsClean: true
    }
  }

  const srcRe = lang === 'python' ? PY_SOURCE_RE : PHP_SOURCE_RE
  const srcM = srcRe.exec(s)
  if (srcM) {
    return {
      state: { tainted: true, sourceExpr: srcM[0], sourceLine: lineNumber, hops: [] },
      isDirectSource: true,
      allVarsClean: false
    }
  }

  // Variable reference extraction (e.g. `t`, `qs.get(...)`, `f"...{t}..."`, `$id`, `"SELECT " . $id`)
  const varRx = lang === 'php' ? /(\$[A-Za-z_]\w*)/g : /\b([A-Za-z_]\w*)\b/g
  const candidates: string[] = []
  let m: RegExpExecArray | null
  while ((m = varRx.exec(s)) !== null) {
    const tok = m[1]
    if (lang === 'python') {
      // Skip interpolated keywords or f-string / string literal static tokens: check if inside `{...}` or outside quotes
      candidates.push(tok)
    } else {
      candidates.push(tok)
    }
  }

  let sawClean = false
  for (const v of candidates) {
    const st = env.get(v)
    if (st?.tainted) {
      return { state: st, isDirectSource: false, allVarsClean: false }
    }
    if (st && !st.tainted) sawClean = true
  }
  if (sawClean) {
    return {
      state: { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], killedBy: 'TRACKED_CLEAN_VAR' },
      isDirectSource: false,
      allVarsClean: true
    }
  }
  return { state: null, isDirectSource: false, allVarsClean: false }
}

function extractGuardVarsStructured(cond: string, lang: 'python' | 'php'): Array<{ varName: string; guardOnTrue: boolean; label: string }> {
  const res: Array<{ varName: string; guardOnTrue: boolean; label: string }> = []
  const c = cond.trim()
  if (lang === 'python') {
    const mNotIn = c.match(/^([A-Za-z_]\w*)\s+not\s+in\s+[A-Za-z_({\[]/)
    if (mNotIn) res.push({ varName: mNotIn[1], guardOnTrue: false, label: c })
    const mIn = c.match(/^([A-Za-z_]\w*)\s+in\s+[A-Za-z_({\[]/)
    if (mIn) res.push({ varName: mIn[1], guardOnTrue: true, label: c })
    const mRegex = c.match(/^not\s+(?:re\.(?:match|fullmatch)|is_valid_\w+|is_safe_\w+)\s*\(([^)]+)\)/)
    if (mRegex) {
      const args = splitTopLevelArgs(mRegex[1])
      const v = (args[args.length - 1] || '').trim().match(/^([A-Za-z_]\w*)$/)?.[1]
      if (v) res.push({ varName: v, guardOnTrue: false, label: c })
    }
    const mPos = c.match(/^(?:re\.(?:match|fullmatch)|is_valid_\w+|is_safe_\w+)\s*\(([^)]+)\)/)
    if (mPos) {
      const args = splitTopLevelArgs(mPos[1])
      const v = (args[args.length - 1] || '').trim().match(/^([A-Za-z_]\w*)$/)?.[1]
      if (v) res.push({ varName: v, guardOnTrue: true, label: c })
    }
  } else {
    const mNegIn = c.match(/^!\s*(?:in_array|preg_match|ctype_\w+|is_numeric)\s*\(([^)]+)\)/)
    if (mNegIn) {
      const vM = mNegIn[1].match(/(\$[A-Za-z_]\w*)/)
      if (vM) res.push({ varName: vM[1], guardOnTrue: false, label: c })
    }
    const mPosIn = c.match(/^(?:in_array|preg_match|ctype_\w+|is_numeric)\s*\(([^)]+)\)/)
    if (mPosIn) {
      const vM = mPosIn[1].match(/(\$[A-Za-z_]\w*)/)
      if (vM) res.push({ varName: vM[1], guardOnTrue: true, label: c })
    }
  }
  return res
}

export interface PhpFuncSummary {
  name: string
  file?: string
  params: string[]
  returnsParamIdx: Set<number>
  returnsFresh: TaintState | null
  sinksByParam: Array<{
    paramIndex: number
    rule_id: string
    cwe_id: string
    cwe_name: string
    severity: 'HIGH' | 'MEDIUM'
    sinkApi: string
    sinkLine: number
    sinkFile?: string
    evidenceLine: string
    innerHops: string[]
  }>
}

function analyzeStructuredDataflow(
  filePath: string,
  content: string,
  lang: 'python' | 'php',
  externalSummaries?: Map<string, PhpFuncSummary>
): DataflowAnalysisResult & { exportedSummaries: Map<string, PhpFuncSummary> } {
  const exportedSummaries = new Map<string, PhpFuncSummary>()
  const result: DataflowAnalysisResult & { exportedSummaries: Map<string, PhpFuncSummary> } = {
    findings: [],
    suppressions: [],
    suppressedSinkLines: new Set(),
    analyzedLanguage: lang,
    exportedSummaries
  }
  const lines = content.split(/\r?\n/)

  // Collect single-file functions + their body line slices
  interface FnDef {
    name: string
    params: string[]
    startIdx: number
    endIdx: number
  }
  const fnDefs: FnDef[] = []
  const fnSummaries = new Map<string, { file?: string; returnsParamIdx: Set<number>; returnsFresh: TaintState | null }>()
  const fnSinksByParam = new Map<
    string,
    Array<{ paramIndex: number; rule_id: string; cwe_id: string; cwe_name: string; severity: 'HIGH' | 'MEDIUM'; sinkApi: string; sinkLine: number; sinkFile?: string; evidenceLine: string; innerHops: string[] }>
  >()

  if (lang === 'python') {
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^([ \t]*)def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*:/)
      if (!m) continue
      const defIndent = m[1].replace(/\t/g, '    ').length
      const params = splitTopLevelArgs(m[3]).map((p) => p.split(':')[0].split('=')[0].trim()).filter((p) => p && p !== 'self' && p !== 'cls')
      let endIdx = lines.length - 1
      for (let j = i + 1; j < lines.length; j++) {
        const trimmed = lines[j].trim()
        if (!trimmed || trimmed.startsWith('#')) continue
        const curIndent = (lines[j].match(/^([ \t]*)/)?.[1] || '').replace(/\t/g, '    ').length
        if (curIndent <= defIndent) {
          endIdx = j - 1
          break
        }
      }
      fnDefs.push({ name: m[2], params, startIdx: i + 1, endIdx })
      fnSummaries.set(m[2], { returnsParamIdx: new Set(), returnsFresh: null })
      fnSinksByParam.set(m[2], [])
    }
  } else {
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/\bfunction\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{?/)
      if (!m) continue
      const params = splitTopLevelArgs(m[2]).map((p) => (p.match(/(\$[A-Za-z_]\w*)/)?.[1] || '')).filter(Boolean)
      let depth = 0
      let started = false
      let endIdx = lines.length - 1
      for (let j = i; j < lines.length; j++) {
        for (const ch of lines[j]) {
          if (ch === '{') {
            depth++
            started = true
          } else if (ch === '}') {
            depth--
            if (started && depth === 0) {
              endIdx = j
              break
            }
          }
        }
        if (started && depth === 0) break
      }
      fnDefs.push({ name: m[1], params, startIdx: i + 1, endIdx })
      fnSummaries.set(m[1], { file: filePath, returnsParamIdx: new Set(), returnsFresh: null })
      fnSinksByParam.set(m[1], [])
    }
  }

  // Seed external PHP/structured summaries without overwriting same-file declarations
  if (externalSummaries) {
    for (const [k, ext] of externalSummaries.entries()) {
      if (!fnSummaries.has(k)) {
        fnSummaries.set(k, { file: ext.file, returnsParamIdx: ext.returnsParamIdx, returnsFresh: ext.returnsFresh })
        fnSinksByParam.set(k, ext.sinksByParam)
      }
    }
  }

  const measureIndent = (rawLine: string) => (rawLine.match(/^([ \t]*)/)?.[1] || '').replace(/\t/g, '    ').length

  const checkLineSink = (
    stmtText: string,
    ln: number,
    env: Env,
    opts: { recordFindings: boolean; summaryName?: string; paramNames?: string[] }
  ) => {
    const evalSinkArg = (
      argText: string,
      rule_id: string,
      cwe_id: string,
      cwe_name: string,
      severity: 'HIGH' | 'MEDIUM',
      sinkApi: string
    ) => {
      const r = evaluateStructuredExpr(argText, env, lang, fnSummaries, ln, cwe_id, filePath)
      if (r.state?.tainted) {
        const isInterproc = r.state.hops.some((h) => h.startsWith('CALL:') || h.startsWith('PARAM:'))
        if (opts.summaryName && opts.paramNames) {
          const pIdx = opts.paramNames.findIndex((pn) => r.state!.hops[0] === `PARAM:${pn}` || r.state!.sourceExpr === `PARAM:${pn}`)
          if (pIdx >= 0) {
            const arr = fnSinksByParam.get(opts.summaryName)!
            if (!arr.some((s) => s.paramIndex === pIdx && s.sinkLine === ln && s.cwe_id === cwe_id)) {
              arr.push({
                paramIndex: pIdx,
                rule_id,
                cwe_id,
                cwe_name,
                severity,
                sinkApi,
                sinkLine: ln,
                evidenceLine: stmtText.trim().slice(0, 140),
                innerHops: r.state.hops.filter((h) => !h.startsWith('PARAM:'))
              })
            }
          }
        }
        if (opts.recordFindings && (r.state.hops.length > 0 || isInterproc) && !r.state.sourceExpr.startsWith('PARAM:')) {
          if (!result.findings.some((f) => f.cwe_id === cwe_id && f.line_number === ln)) {
            result.findings.push({
              rule_id,
              cwe_id,
              cwe_name,
              severity,
              finding_class: isInterproc ? 'INTERPROCEDURAL_TAINT_CONFIRMED' : 'DATAFLOW_TAINT_CONFIRMED',
              line_number: ln,
              evidence_line: stmtText.trim().slice(0, 140),
              source_to_sink_trace: formatTrace(filePath, ln, sinkApi, r.state, isInterproc),
              semantic_basis: isInterproc
                ? 'Interprocedural structured dataflow proved attacker input crosses a function boundary to this unguarded sink.'
                : 'Intraprocedural def-use dataflow proved attacker input reaches this sink with no dominating guard or sanitizer.'
            })
          }
        }
      } else if (opts.recordFindings && r.allVarsClean && r.state && (r.state.killedBy || r.state.guardedBy)) {
        result.suppressedSinkLines.add(`${cwe_id}:${ln}`)
        result.suppressions.push({
          rule_id,
          file_path: filePath,
          line_number: ln,
          cwe_id,
          reason: r.state.guardedBy ? `DOMINATING_GUARD:${r.state.guardedBy}` : `DATAFLOW_KILLED:${r.state.killedBy}`,
          evidence_line: stmtText.trim().slice(0, 140)
        })
      }
    }

    // SQL sinks: Python execute(...) / PHP mysqli_query / mysql_query / PDO|mysqli ->query
    const mSql = stmtText.match(/(?:^|\W)(db\.execute|cursor\.execute|cur\.execute|conn\.execute|mysqli_query|mysql_query|\$[A-Za-z_]\w*->query|\$[A-Za-z_]\w*->exec)\s*\(([\s\S]*)\)/i)
    if (mSql) {
      const args = splitTopLevelArgs(mSql[2])
      const isPhpTwoArg = /^mysqli?_query$/i.test(mSql[1]) && args.length >= 2
      const queryArg = isPhpTwoArg ? args[1] : args[0]
      if (queryArg && classifySqlConstruction(queryArg) === 'STRING_BUILT') {
        evalSinkArg(queryArg, 'XTRIKE-DF-001', 'CWE-89', 'Improper Neutralization of Special Elements used in an SQL Command (SQL Injection)', 'HIGH', mSql[1])
      } else if (queryArg && !/["']\s*SELECT|INSERT|UPDATE|DELETE/i.test(queryArg)) {
        // Variable query string e.g. db.execute(sql_query)
        evalSinkArg(queryArg, 'XTRIKE-DF-001', 'CWE-89', 'Improper Neutralization of Special Elements used in an SQL Command (SQL Injection)', 'HIGH', mSql[1])
      }
    }

    // Command sinks: os.system / os.popen / subprocess.(run|Popen|call) / shell_exec / passthru / system / exec
    const mCmd = stmtText.match(/(?:^|\W)(os\.system|os\.popen|subprocess\.(?:run|Popen|call)|shell_exec|passthru|proc_open|\bsystem|\bexec)\s*\(([\s\S]*)\)/)
    if (mCmd) {
      const api = mCmd[1]
      const args = splitTopLevelArgs(mCmd[2])
      if (api.startsWith('subprocess.')) {
        const hasShellTrue = /shell\s*=\s*True/.test(mCmd[2])
        const arg0 = (args[0] || '').trim()
        if (hasShellTrue) {
          evalSinkArg(arg0, 'XTRIKE-DF-002', 'CWE-78', 'Improper Neutralization of Special Elements used in an OS Command (OS Command Injection)', 'HIGH', api)
        } else {
          // Detect `subprocess.run(argList)` where argList was constructed with `sh -c`/`cmd.exe -c` and tainted command text
          const lstSt = env.get(arg0)
          if (lstSt?.tainted && lstSt.hops.some((h) => h.includes('SHELL_ARGLIST'))) {
            evalSinkArg(arg0, 'XTRIKE-DF-002', 'CWE-78', 'Improper Neutralization of Special Elements used in an OS Command (OS Command Injection)', 'HIGH', api)
          }
        }
      } else {
        evalSinkArg(args[0] || '', 'XTRIKE-DF-002', 'CWE-78', 'Improper Neutralization of Special Elements used in an OS Command (OS Command Injection)', 'HIGH', api)
      }
    }

    // Code eval sinks
    const mEval = stmtText.match(/(?<![\w$.>])(eval|exec)\s*\(([\s\S]*)\)/)
    if (mEval && !/os\.system|db\.execute|mysqli|subprocess/.test(stmtText)) {
      const args = splitTopLevelArgs(mEval[2])
      evalSinkArg(args[0] || '', 'XTRIKE-DF-003', 'CWE-94', 'Improper Control of Generation of Code (Code Injection)', 'HIGH', mEval[1])
    }

    // XSS sinks (render_template_string)
    const mXss = stmtText.match(/\brender_template_string\s*\(([\s\S]*)\)/)
    if (mXss) {
      const args = splitTopLevelArgs(mXss[1])
      evalSinkArg(args[0] || '', 'XTRIKE-DF-004', 'CWE-79', 'Improper Neutralization of Input During Web Page Generation (XSS)', 'MEDIUM', 'render_template_string')
    }

    // Path traversal sinks (send_file / include)
    const mPath = stmtText.match(/(?:^|\W)(send_file|include|require|include_once|require_once)\s*\(([\s\S]*)\)/)
    if (mPath) {
      const args = splitTopLevelArgs(mPath[2])
      evalSinkArg(args[0] || '', 'XTRIKE-DF-005', 'CWE-22', 'Improper Limitation of a Pathname to a Restricted Directory (Path Traversal)', 'HIGH', mPath[1])
    }

    // Interprocedural / cross-file callee sink matching
    const mCall = stmtText.match(/(?:^\s*(?:return\s+|\$[A-Za-z_]\w*\s*=\s*)?|\W)([A-Za-z_]\w*)\s*\(/)
    if (mCall && fnSinksByParam.has(mCall[1])) {
      const calleeName = mCall[1]
      const pIdxOpen = stmtText.indexOf('(', mCall.index ?? 0)
      const bal = readBalancedArgs(stmtText, pIdxOpen)
      const cArgs = splitTopLevelArgs(bal.text)
      const calleeSum = fnSummaries.get(calleeName)
      const isXfile = Boolean(calleeSum?.file && calleeSum.file !== filePath)
      if (!opts.recordFindings && opts.summaryName && opts.paramNames) {
        const arr = fnSinksByParam.get(opts.summaryName)!
        for (const sp of fnSinksByParam.get(calleeName) || []) {
          const aTxt = cArgs[sp.paramIndex]
          if (!aTxt) continue
          const ar = evaluateStructuredExpr(aTxt, env, lang, fnSummaries, ln, sp.cwe_id, filePath)
          if (ar.state?.tainted) {
            const pIdx = opts.paramNames.findIndex((pn) => ar.state!.hops[0] === `PARAM:${pn}` || ar.state!.sourceExpr === `PARAM:${pn}`)
            if (pIdx >= 0 && !arr.some((s) => s.paramIndex === pIdx && s.sinkLine === sp.sinkLine && s.cwe_id === sp.cwe_id)) {
              arr.push({
                ...sp,
                paramIndex: pIdx,
                sinkFile: sp.sinkFile ?? calleeSum?.file,
                innerHops: [`CALL:${calleeName}@L${ln}`, ...(isXfile ? [`XFILE:${calleeSum!.file}:${calleeName}`] : []), ...sp.innerHops]
              })
            }
          }
        }
      }
      if (opts.recordFindings) {
        for (const sp of fnSinksByParam.get(calleeName) || []) {
          const aTxt = cArgs[sp.paramIndex]
          if (!aTxt) continue
          const ar = evaluateStructuredExpr(aTxt, env, lang, fnSummaries, ln, sp.cwe_id, filePath)
          if (ar.state?.tainted && !ar.state.sourceExpr.startsWith('PARAM:')) {
            const targetFile = sp.sinkFile ?? calleeSum?.file
            const xHop = isXfile ? [`XFILE:${targetFile || calleeSum?.file}:${calleeName}`] : []
            const fullState: TaintState = {
              tainted: true,
              sourceExpr: ar.state.sourceExpr,
              sourceLine: ar.state.sourceLine,
              hops: [...ar.state.hops, `CALL:${calleeName}@L${ln}`, ...xHop, ...sp.innerHops]
            }
            const reportLine = isXfile ? ln : sp.sinkLine
            const reportEv = isXfile ? stmtText.trim().slice(0, 140) : sp.evidenceLine
            if (!result.findings.some((f) => f.cwe_id === sp.cwe_id && f.line_number === reportLine)) {
              result.findings.push({
                rule_id: sp.rule_id,
                cwe_id: sp.cwe_id,
                cwe_name: sp.cwe_name,
                severity: sp.severity,
                finding_class: 'INTERPROCEDURAL_TAINT_CONFIRMED',
                line_number: reportLine,
                evidence_line: reportEv,
                source_to_sink_trace: isXfile
                  ? `${formatTrace(filePath, ln, `${calleeName}()`, fullState, true)} -> ${targetFile}:${sp.sinkLine}:${sp.sinkApi}`
                  : formatTrace(filePath, sp.sinkLine, sp.sinkApi, fullState, true),
                semantic_basis: isXfile
                  ? `Cross-file structured dataflow proved caller argument in ${filePath}:L${ln} flows into ${targetFile}:${sp.sinkLine} (${sp.sinkApi}).`
                  : `Interprocedural dataflow proved caller argument at L${ln} flows to ${calleeName}() sink at L${sp.sinkLine}.`
              })
            }
          }
        }
      }
    }
  }

  const runPyRange = (
    startIdx: number,
    endIdx: number,
    env: Env,
    opts: { recordFindings: boolean; summaryName?: string; paramNames?: string[] }
  ): { outEnv: Env; returned: boolean } => {
    let cur = cloneEnv(env)
    let i = startIdx
    while (i <= endIdx) {
      const raw = lines[i]
      const trimmed = raw.trim()
      const ln = i + 1
      if (!trimmed || trimmed.startsWith('#')) {
        i++
        continue
      }
      const indent = measureIndent(raw)

      // Skip inner `def` headers when running enclosing scope
      if (i > startIdx && /^def\s+/.test(trimmed)) {
        let k = i + 1
        while (k <= endIdx) {
          const kt = lines[k].trim()
          if (kt && !kt.startsWith('#') && measureIndent(lines[k]) <= indent) break
          k++
        }
        i = k
        continue
      }

      // If / elif / else block chain handling
      const mIf = trimmed.match(/^if\s+(.+):$/)
      if (mIf) {
        const cond = mIf[1].trim()
        const collectBlockEnd = (hdrIdx: number) => {
          let k = hdrIdx + 1
          while (k <= endIdx) {
            const kt = lines[k].trim()
            if (kt && !kt.startsWith('#') && measureIndent(lines[k]) <= indent) break
            k++
          }
          return k
        }
        const firstNext = collectBlockEnd(i)
        const thenStart = i + 1
        const thenEnd = firstNext - 1
        const branches: Array<{ start: number; end: number }> = []
        let cursor = firstNext
        while (cursor <= endIdx) {
          const ct = lines[cursor].trim()
          if (measureIndent(lines[cursor]) !== indent) break
          if (/^elif\s+(.+):$/.test(ct) || /^else\s*:$/.test(ct)) {
            const bNext = collectBlockEnd(cursor)
            branches.push({ start: cursor + 1, end: bNext - 1 })
            cursor = bNext
            if (/^else\s*:$/.test(ct)) break
          } else {
            break
          }
        }
        i = cursor

        if (/^(?:False|0|None)$/.test(cond)) {
          if (opts.recordFindings) {
            for (let dl = thenStart; dl <= thenEnd; dl++) {
              const dt = lines[dl].trim()
              if (/(?:execute|system|eval|exec|render_template_string)/.test(dt)) {
                const cwe = /execute/.test(dt) ? 'CWE-89' : /system/.test(dt) ? 'CWE-78' : /render/.test(dt) ? 'CWE-79' : 'CWE-94'
                result.suppressedSinkLines.add(`${cwe}:${dl + 1}`)
                result.suppressions.push({
                  rule_id: 'XTRIKE-DF-DEAD',
                  file_path: filePath,
                  line_number: dl + 1,
                  cwe_id: cwe,
                  reason: 'DEAD_BRANCH_UNREACHABLE_SINK',
                  evidence_line: dt.slice(0, 140)
                })
              }
            }
          }
          let merged = cloneEnv(cur)
          for (const br of branches) {
            if (br.end >= br.start) merged = joinEnvs(merged, runPyRange(br.start, br.end, cur, opts).outEnv)
          }
          cur = branches.length > 0 ? merged : cur
          continue
        }

        const gVars = extractGuardVarsStructured(cond, 'python')
        const thenInit = cloneEnv(cur)
        const elseInit = cloneEnv(cur)
        for (const g of gVars) {
          if (g.guardOnTrue) thenInit.set(g.varName, { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], guardedBy: g.label })
          else elseInit.set(g.varName, { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], guardedBy: g.label })
        }

        const thenRes = runPyRange(thenStart, thenEnd, thenInit, opts)
        if (thenRes.returned && branches.length === 0) {
          // Dominating early-return / raise guard!
          cur = elseInit
          for (const g of gVars) {
            if (!g.guardOnTrue) cur.set(g.varName, { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], guardedBy: `EARLY_EXIT:${g.label}` })
          }
          continue
        }
        if (branches.length === 0) {
          cur = joinEnvs(thenRes.outEnv, elseInit)
        } else {
          let joined = thenRes.returned ? null : thenRes.outEnv
          for (const br of branches) {
            if (br.end >= br.start) {
              const brRes = runPyRange(br.start, br.end, elseInit, opts)
              if (!brRes.returned) {
                joined = joined ? joinEnvs(joined, brRes.outEnv) : brRes.outEnv
              }
            }
          }
          cur = joined ?? cur
        }
        continue
      }

      if (/^(?:return\b|raise\b)/.test(trimmed)) {
        const retExpr = trimmed.replace(/^(?:return|raise)\s*/, '')
        if (opts.summaryName && opts.paramNames && retExpr) {
          const sum = fnSummaries.get(opts.summaryName)!
          const r = evaluateStructuredExpr(retExpr, cur, 'python', fnSummaries, ln)
          if (r.state?.tainted) {
            if (r.state.sourceExpr.startsWith('PARAM:')) {
              const pIdx = opts.paramNames.indexOf(r.state.sourceExpr.slice('PARAM:'.length))
              if (pIdx >= 0) sum.returnsParamIdx.add(pIdx)
            } else {
              sum.returnsFresh = r.state
            }
          }
        }
        checkLineSink(trimmed, ln, cur, opts)
        return { outEnv: cur, returned: true }
      }

      // List propagation: `lst.append(expr)`
      const mAppend = trimmed.match(/^([A-Za-z_]\w*)\.append\s*\(([\s\S]+)\)$/)
      if (mAppend) {
        const listVar = mAppend[1]
        const argExpr = mAppend[2]
        const ar = evaluateStructuredExpr(argExpr, cur, 'python', fnSummaries, ln)
        const prev = cur.get(listVar)
        const isShellHead = /['"](?:sh|bash|cmd\.exe|\/bin\/sh)['"]/.test(argExpr) || Boolean(prev?.hops.some((h) => h.includes('SHELL_ARGLIST')))
        if (ar.state?.tainted) {
          cur.set(listVar, {
            tainted: true,
            sourceExpr: ar.state.sourceExpr,
            sourceLine: ar.state.sourceLine,
            hops: [...ar.state.hops, `L${ln}:${listVar}.append${isShellHead ? '[SHELL_ARGLIST]' : ''}`]
          })
        } else if (isShellHead && prev?.tainted) {
          cur.set(listVar, { ...prev, hops: [...prev.hops, `L${ln}:${listVar}[SHELL_ARGLIST]`] })
        }
      }

      // Assignment `var = expr`
      const mAssign = trimmed.match(/^([A-Za-z_]\w*)\s*=(?!=)\s*([\s\S]+)$/)
      if (mAssign) {
        const lhs = mAssign[1]
        const rhs = mAssign[2].trim()
        checkLineSink(rhs, ln, cur, opts)
        const r = evaluateStructuredExpr(rhs, cur, 'python', fnSummaries, ln)
        if (r.state?.tainted) {
          cur.set(lhs, {
            tainted: true,
            sourceExpr: r.state.sourceExpr,
            sourceLine: r.state.sourceLine,
            hops: [...r.state.hops, `L${ln}:${lhs}`]
          })
        } else if (r.allVarsClean && r.state) {
          cur.set(lhs, { ...r.state, tainted: false })
          if (opts.recordFindings && (r.state.killedBy || r.state.guardedBy) && classifySqlConstruction(rhs) === 'STRING_BUILT') {
            result.suppressedSinkLines.add(`CWE-89:${ln}`)
            result.suppressions.push({
              rule_id: 'XTRIKE-DF-001',
              file_path: filePath,
              line_number: ln,
              cwe_id: 'CWE-89',
              reason: r.state.guardedBy ? `DOMINATING_GUARD:${r.state.guardedBy}` : `DATAFLOW_KILLED:${r.state.killedBy}`,
              evidence_line: trimmed.slice(0, 140)
            })
          }
        } else {
          cur.delete(lhs)
        }
        i++
        continue
      }

      checkLineSink(trimmed, ln, cur, opts)
      i++
    }
    return { outEnv: cur, returned: false }
  }

  const runPhpRange = (
    startIdx: number,
    endIdx: number,
    env: Env,
    opts: { recordFindings: boolean; summaryName?: string; paramNames?: string[] }
  ): { outEnv: Env; returned: boolean } => {
    let cur = cloneEnv(env)
    let i = startIdx
    const findBlockEnd = (openLineIdx: number): number => {
      let depth = 0
      let started = false
      for (let j = openLineIdx; j <= endIdx; j++) {
        for (const ch of lines[j]) {
          if (ch === '{') {
            depth++
            started = true
          } else if (ch === '}') {
            depth--
            if (started && depth === 0) return j
          }
        }
      }
      return endIdx
    }

    while (i <= endIdx) {
      const trimmed = lines[i].trim()
      const ln = i + 1
      if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('<?php') || trimmed === '{' || trimmed === '}') {
        i++
        continue
      }
      if (i > startIdx && /\bfunction\s+[A-Za-z_]\w*\s*\(/.test(trimmed)) {
        i = findBlockEnd(i) + 1
        continue
      }

      // Single-line or block `if (...)` using balanced paren scanner
      if (/^if\s*\(/.test(trimmed)) {
        const openIdx = trimmed.indexOf('(')
        const bal = readBalancedArgs(trimmed, openIdx)
        if (bal.closed) {
          // Find closing ')' index by stepping past bal.text length + 2
          const closeIdx = trimmed.indexOf(bal.text, openIdx + 1) + bal.text.length
          const afterParen = trimmed.slice(closeIdx + 1).trim()
          const cond = bal.text.trim()
          const gVars = extractGuardVarsStructured(cond, 'php')
          const hasOpenBrace = afterParen.startsWith('{')
          if (!hasOpenBrace && afterParen) {
            const terminates = /\b(?:return|exit|die|throw)\b/.test(afterParen)
            if (terminates) {
              for (const g of gVars) {
                if (!g.guardOnTrue) cur.set(g.varName, { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], guardedBy: `EARLY_EXIT:${g.label}` })
              }
            }
            i++
            continue
          }
          const thenEnd = findBlockEnd(i)
          const thenInit = cloneEnv(cur)
          const elseInit = cloneEnv(cur)
          for (const g of gVars) {
            if (g.guardOnTrue) thenInit.set(g.varName, { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], guardedBy: g.label })
            else elseInit.set(g.varName, { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], guardedBy: g.label })
          }
          const thenRes = runPhpRange(i + 1, thenEnd - 1, thenInit, opts)
          let nextIdx = thenEnd + 1
          let elseRes: { outEnv: Env; returned: boolean } = { outEnv: elseInit, returned: false }
          if (nextIdx <= endIdx && /^(?:\}\s*)?else\s*\{/.test(lines[nextIdx].trim())) {
            const elseEnd = findBlockEnd(nextIdx)
            elseRes = runPhpRange(nextIdx + 1, elseEnd - 1, elseInit, opts)
            nextIdx = elseEnd + 1
          }
          if (thenRes.returned && nextIdx === thenEnd + 1) {
            cur = elseInit
            for (const g of gVars) {
              if (!g.guardOnTrue) cur.set(g.varName, { tainted: false, sourceExpr: '', sourceLine: 0, hops: [], guardedBy: `EARLY_EXIT:${g.label}` })
            }
          } else {
            cur = joinEnvs(thenRes.outEnv, elseRes.outEnv)
          }
          i = nextIdx
          continue
        }
      }

      if (/^(?:return|exit|die|throw)\b/.test(trimmed)) {
        const retExpr = trimmed.replace(/^(?:return|exit|die|throw)\s*/, '').replace(/;$/, '')
        if (opts.summaryName && opts.paramNames && retExpr) {
          const sum = fnSummaries.get(opts.summaryName)!
          const r = evaluateStructuredExpr(retExpr, cur, 'php', fnSummaries, ln, undefined, filePath)
          if (r.state?.tainted) {
            if (r.state.sourceExpr.startsWith('PARAM:')) {
              const pIdx = opts.paramNames.indexOf(r.state.sourceExpr.slice('PARAM:'.length))
              if (pIdx >= 0) sum.returnsParamIdx.add(pIdx)
            } else {
              sum.returnsFresh = { ...r.state, hops: [...r.state.hops] }
            }
          }
        }
        checkLineSink(trimmed, ln, cur, opts)
        return { outEnv: cur, returned: true }
      }

      const mAssign = trimmed.match(/^(\$[A-Za-z_]\w*)\s*=(?!=)\s*([\s\S]+?);?\s*$/)
      if (mAssign) {
        const lhs = mAssign[1]
        const rhs = mAssign[2].trim()
        checkLineSink(rhs, ln, cur, opts)
        const r = evaluateStructuredExpr(rhs, cur, 'php', fnSummaries, ln, undefined, filePath)
        if (r.state?.tainted) {
          cur.set(lhs, {
            tainted: true,
            sourceExpr: r.state.sourceExpr,
            sourceLine: r.state.sourceLine,
            hops: [...r.state.hops, `L${ln}:${lhs}`]
          })
        } else if (r.allVarsClean && r.state) {
          cur.set(lhs, { ...r.state, tainted: false })
          if (opts.recordFindings && (r.state.killedBy || r.state.guardedBy) && classifySqlConstruction(rhs) === 'STRING_BUILT') {
            result.suppressedSinkLines.add(`CWE-89:${ln}`)
            result.suppressions.push({
              rule_id: 'XTRIKE-DF-001',
              file_path: filePath,
              line_number: ln,
              cwe_id: 'CWE-89',
              reason: r.state.guardedBy ? `DOMINATING_GUARD:${r.state.guardedBy}` : `DATAFLOW_KILLED:${r.state.killedBy}`,
              evidence_line: trimmed.slice(0, 140)
            })
          }
        } else {
          cur.delete(lhs)
        }
        i++
        continue
      }

      checkLineSink(trimmed, ln, cur, opts)
      i++
    }
    return { outEnv: cur, returned: false }
  }

  const runner = lang === 'python' ? runPyRange : runPhpRange

  // Pass 1: Build function summaries (2 passes for call chaining)
  for (let pass = 0; pass < 2; pass++) {
    for (const fn of fnDefs) {
      const fEnv: Env = new Map()
      for (const p of fn.params) {
        fEnv.set(p, { tainted: true, sourceExpr: `PARAM:${p}`, sourceLine: fn.startIdx, hops: [`PARAM:${p}`] })
      }
      runner(fn.startIdx, fn.endIdx, fEnv, { recordFindings: false, summaryName: fn.name, paramNames: fn.params })
    }
  }

  // Pass 2: Execute top-level + each function body with empty caller taint env
  runner(0, lines.length - 1, new Map(), { recordFindings: true })
  for (const fn of fnDefs) {
    runner(fn.startIdx, fn.endIdx, new Map(), { recordFindings: true })
    const s = fnSummaries.get(fn.name)
    if (s) {
      exportedSummaries.set(fn.name, {
        name: fn.name,
        file: filePath,
        params: fn.params,
        returnsParamIdx: s.returnsParamIdx,
        returnsFresh: s.returnsFresh,
        sinksByParam: fnSinksByParam.get(fn.name) || []
      })
    }
  }

  return result
}

// ===========================================================================================================
// 3. CROSS-FILE JS/TS & PHP PROJECT DATAFLOW (TP228-P1-06)
// ===========================================================================================================

export interface ProjectCrossFileResult {
  findings: Map<string, DataflowFinding[]>
  participants: number
  rounds: number
  exported_functions: number
  skipped_reason: string | null
}

function normPosixPath(p: string): string {
  const parts: string[] = []
  for (const seg of p.replace(/\\/g, '/').split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      if (parts.length > 0 && parts[parts.length - 1] !== '..') parts.pop()
    } else parts.push(seg)
  }
  return parts.join('/')
}

function resolveJsRelativePath(fromPath: string, spec: string, knownPaths: Set<string>): string | null {
  if (!spec.startsWith('./') && !spec.startsWith('../')) return null
  const dir = normPosixPath(fromPath).split('/').slice(0, -1).join('/')
  const joined = normPosixPath(dir ? `${dir}/${spec}` : spec)
  const stem = joined.replace(/\.(?:js|jsx|mjs|cjs|ts|tsx)$/i, '')
  const candidates = [
    joined,
    `${stem}.ts`,
    `${stem}.tsx`,
    `${stem}.js`,
    `${stem}.jsx`,
    `${stem}.mjs`,
    `${stem}.cjs`,
    `${joined}/index.ts`,
    `${joined}/index.tsx`,
    `${joined}/index.js`,
    `${joined}/index.mjs`
  ]
  for (const c of candidates) {
    if (knownPaths.has(c)) return c
  }
  return null
}

interface JsImportEdge {
  target: string
  /** local identifier -> exported function name (or '*' for namespace object) */
  bindings: Array<{ local: string; exported: string }>
}

function parseJsRelativeImports(filePath: string, content: string, knownPaths: Set<string>): JsImportEdge[] {
  const edges: JsImportEdge[] = []
  const push = (spec: string, bindings: Array<{ local: string; exported: string }>) => {
    const target = resolveJsRelativePath(filePath, spec.trim(), knownPaths)
    if (target && target !== filePath && bindings.length > 0) edges.push({ target, bindings })
  }

  // ESM import clauses: `import { a, b as c } from './x'`, `import * as ns from './x'`, `import def from './x'`
  const esmRe = /(?:^|[\r\n;])\s*import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g
  let m: RegExpExecArray | null
  while ((m = esmRe.exec(content)) !== null) {
    const clause = m[1].trim()
    const spec = m[2]
    const bindings: Array<{ local: string; exported: string }> = []
    const braceM = /\{([^}]*)\}/.exec(clause)
    if (braceM) {
      for (const item of braceM[1].split(',')) {
        const clean = item.replace(/^\s*type\s+/, '').trim()
        if (!clean) continue
        const parts = clean.split(/\s+as\s+/)
        const imp = parts[0].trim()
        const loc = (parts[1] || parts[0]).trim()
        if (imp && loc) bindings.push({ local: loc, exported: imp })
      }
    }
    const nsM = /\*\s+as\s+([A-Za-z_$][\w$]*)/.exec(clause)
    if (nsM) bindings.push({ local: nsM[1], exported: '*' })
    const defPart = clause.replace(/\{[^}]*\}/, '').replace(/\*\s+as\s+[A-Za-z_$][\w$]*/, '').replace(/,/g, '').trim()
    if (/^[A-Za-z_$][\w$]*$/.test(defPart)) bindings.push({ local: defPart, exported: 'default' })
    push(spec, bindings)
  }

  // CommonJS destructured require: `const { a, b: c } = require('./x')`
  const cjsDestrRe = /(?:const|let|var)\s+\{([^}]*)\}\s*=\s*require\(\s*['"]([^'"]+)['"]\s*\)/g
  while ((m = cjsDestrRe.exec(content)) !== null) {
    const bindings: Array<{ local: string; exported: string }> = []
    for (const item of m[1].split(',')) {
      const clean = item.trim()
      if (!clean) continue
      const parts = clean.split(':')
      const imp = parts[0].trim()
      const loc = (parts[1] || parts[0]).trim()
      if (imp && loc) bindings.push({ local: loc, exported: imp })
    }
    push(m[2], bindings)
  }

  // CommonJS namespace/default require: `const mod = require('./x')`
  const cjsModRe = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*require\(\s*['"]([^'"]+)['"]\s*\)/g
  while ((m = cjsModRe.exec(content)) !== null) {
    push(m[2], [{ local: m[1], exported: '*' }, { local: m[1], exported: 'default' }])
  }

  return edges
}

export function analyzeJsTsProject(
  files: Array<{ path: string; content: string }>,
  options: { rounds?: number; maxParticipants?: number } = {}
): ProjectCrossFileResult {
  const js = files
    .map((f) => ({ path: normPosixPath(f.path), content: f.content }))
    .filter((f) => /\.(js|jsx|ts|tsx|mjs|cjs)$/i.test(f.path) && !f.path.endsWith('.d.ts'))
  const out: ProjectCrossFileResult = { findings: new Map(), participants: 0, rounds: 0, exported_functions: 0, skipped_reason: null }
  if (js.length < 2) {
    out.skipped_reason = 'FEWER_THAN_TWO_JS_TS_FILES'
    return out
  }
  const knownPaths = new Set(js.map((f) => f.path))
  const edgesByFile = new Map<string, JsImportEdge[]>()
  const participantPaths = new Set<string>()
  for (const f of js) {
    const edges = parseJsRelativeImports(f.path, f.content, knownPaths)
    if (edges.length > 0) {
      edgesByFile.set(f.path, edges)
      participantPaths.add(f.path)
      for (const e of edges) participantPaths.add(e.target)
    }
  }
  const participants = js.filter((f) => participantPaths.has(f.path)).slice(0, options.maxParticipants ?? 400)
  out.participants = participants.length
  if (participants.length < 2) {
    out.skipped_reason = 'NO_RELATIVE_IMPORTS_RESOLVED'
    return out
  }

  const rounds = options.rounds ?? 3
  let exportedByFile = new Map<string, Map<string, JsFuncSummary>>()
  let final = new Map<string, DataflowAnalysisResult>()
  for (let r = 0; r < rounds; r++) {
    const nextExported = new Map<string, Map<string, JsFuncSummary>>()
    final = new Map()
    for (const f of participants) {
      const ext = new Map<string, JsFuncSummary>()
      for (const edge of edgesByFile.get(f.path) || []) {
        const targetMap = exportedByFile.get(edge.target)
        if (!targetMap) continue
        for (const b of edge.bindings) {
          if (b.exported === '*') {
            for (const [fnName, sum] of targetMap.entries()) {
              ext.set(`${b.local}.${fnName}`, sum)
              if (targetMap.size === 1) ext.set(b.local, sum)
            }
          } else {
            const sum = targetMap.get(b.exported) || (b.exported === 'default' && targetMap.size === 1 ? [...targetMap.values()][0] : undefined)
            if (sum) ext.set(b.local, sum)
          }
        }
      }
      const res = analyzeJsTsDataflow(f.path, f.content, ext)
      final.set(f.path, res)
      nextExported.set(f.path, res.exportedSummaries)
    }
    exportedByFile = nextExported
    out.rounds = r + 1
  }
  let exportedCount = 0
  for (const m of exportedByFile.values()) exportedCount += m.size
  out.exported_functions = exportedCount
  for (const [p, res] of final) {
    const x = res.findings.filter((f) => f.source_to_sink_trace.includes('XFILE:'))
    if (x.length) out.findings.set(p, x)
  }
  return out
}

function resolvePhpIncludePath(fromPath: string, spec: string, knownPaths: Set<string>): string | null {
  const clean = spec.replace(/\\/g, '/').replace(/^\/+/, '')
  const dir = normPosixPath(fromPath).split('/').slice(0, -1).join('/')
  const cand1 = normPosixPath(dir ? `${dir}/${clean}` : clean)
  if (knownPaths.has(cand1)) return cand1
  const cand2 = normPosixPath(clean)
  if (knownPaths.has(cand2)) return cand2
  for (const k of knownPaths) if (k.endsWith(`/${cand2}`)) return k
  return null
}

function parsePhpRelativeIncludes(filePath: string, content: string, knownPaths: Set<string>): string[] {
  const targets = new Set<string>()
  const incRe = /\b(?:require|require_once|include|include_once)\s*(?:\(\s*|\s+)(?:(?:__DIR__|dirname\s*\(\s*__FILE__\s*\))\s*\.\s*)?['"]([^'"]+)['"]\s*\)?/gi
  let m: RegExpExecArray | null
  while ((m = incRe.exec(content)) !== null) {
    const resolved = resolvePhpIncludePath(filePath, m[1], knownPaths)
    if (resolved && resolved !== filePath) targets.add(resolved)
  }
  return [...targets]
}

export function analyzePhpProject(
  files: Array<{ path: string; content: string }>,
  options: { rounds?: number; maxParticipants?: number } = {}
): ProjectCrossFileResult {
  const php = files
    .map((f) => ({ path: normPosixPath(f.path), content: f.content }))
    .filter((f) => /\.php$/i.test(f.path))
  const out: ProjectCrossFileResult = { findings: new Map(), participants: 0, rounds: 0, exported_functions: 0, skipped_reason: null }
  if (php.length < 2) {
    out.skipped_reason = 'FEWER_THAN_TWO_PHP_FILES'
    return out
  }
  const knownPaths = new Set(php.map((f) => f.path))
  const includesByFile = new Map<string, string[]>()
  const participantPaths = new Set<string>()
  for (const f of php) {
    const incs = parsePhpRelativeIncludes(f.path, f.content, knownPaths)
    if (incs.length > 0) {
      includesByFile.set(f.path, incs)
      participantPaths.add(f.path)
      for (const inc of incs) participantPaths.add(inc)
    }
  }
  const participants = php.filter((f) => participantPaths.has(f.path)).slice(0, options.maxParticipants ?? 400)
  out.participants = participants.length
  if (participants.length < 2) {
    out.skipped_reason = 'NO_PHP_INCLUDES_RESOLVED'
    return out
  }

  const rounds = options.rounds ?? 3
  let exportedByFile = new Map<string, Map<string, PhpFuncSummary>>()
  let final = new Map<string, DataflowAnalysisResult>()
  for (let r = 0; r < rounds; r++) {
    const nextExported = new Map<string, Map<string, PhpFuncSummary>>()
    final = new Map()
    for (const f of participants) {
      const ext = new Map<string, PhpFuncSummary>()
      for (const inc of includesByFile.get(f.path) || []) {
        const targetMap = exportedByFile.get(inc)
        if (!targetMap) continue
        for (const [fnName, sum] of targetMap.entries()) {
          if (!ext.has(fnName)) ext.set(fnName, sum)
        }
      }
      const res = analyzeStructuredDataflow(f.path, f.content, 'php', ext)
      final.set(f.path, res)
      nextExported.set(f.path, res.exportedSummaries)
    }
    exportedByFile = nextExported
    out.rounds = r + 1
  }
  let exportedCount = 0
  for (const m of exportedByFile.values()) exportedCount += m.size
  out.exported_functions = exportedCount
  for (const [p, res] of final) {
    const x = res.findings.filter((f) => f.source_to_sink_trace.includes('XFILE:'))
    if (x.length) out.findings.set(p, x)
  }
  return out
}

// ===========================================================================================================
// PUBLIC ENTRYPOINT
// ===========================================================================================================

export function analyzeDataflow(
  filePath: string,
  content: string,
  projectCtx: { properties?: Record<string, string>; index?: JavaProjectIndex; jspFiles?: Map<string, string>; pythonExternals?: Map<string, FnSummary> } = {}
): DataflowAnalysisResult {
  const lp = filePath.toLowerCase()
  if (/\.(js|jsx|ts|tsx|mjs|cjs)$/i.test(lp) && !lp.endsWith('.d.ts')) {
    return analyzeJsTsDataflow(filePath, content)
  }
  if (/\.py$/i.test(lp) || lp.includes('.py#')) {
    return analyzePythonDataflow(filePath, content, projectCtx.pythonExternals ? { externals: projectCtx.pythonExternals } : {})
  }
  if (/\.(jsp|jspx|jspf)$/i.test(lp)) {
    return analyzeJspDataflow(filePath, content, projectCtx)
  }
  if (/\.java$/i.test(lp)) {
    return analyzeJavaDataflow(filePath, content, projectCtx)
  }
  if (/\.go$/i.test(lp) || lp.includes('.go#')) {
    return analyzeGoDataflow(filePath, content)
  }
  if (/\.cs$/i.test(lp) || lp.includes('.cs#')) {
    return analyzeCSharpDataflow(filePath, content)
  }
  if (/\.(?:tf|tfvars|ya?ml)$/i.test(lp)) {
    return analyzeIacDataflow(filePath, content)
  }
  if (/\.(?:cshtml|ejs|erb|hbs|handlebars|twig)$/i.test(lp)) {
    return analyzeTemplateDataflow(filePath, content)
  }
  if (/\.vue$/i.test(lp)) {
    const tpl = analyzeTemplateDataflow(filePath, content)
    for (const blk of extractVueScriptBlocks(content)) {
      const scRes = analyzeJsTsDataflow(`${filePath}#script.${blk.isTs ? 'ts' : 'js'}`, blk.code)
      for (const f of scRes.findings) tpl.findings.push({ ...f, line_number: f.line_number + blk.startLineOffset })
      for (const s of scRes.suppressions) tpl.suppressions.push({ ...s, line_number: s.line_number + blk.startLineOffset })
      for (const k of scRes.suppressedSinkLines) {
        const idx = k.lastIndexOf(':')
        if (idx > 0) tpl.suppressedSinkLines.add(`${k.slice(0, idx)}:${Number(k.slice(idx + 1)) + blk.startLineOffset}`)
      }
    }
    return tpl
  }
  if (/\.rs$/i.test(lp)) {
    return analyzeRustDataflow(filePath, content)
  }
  if (/\.(?:c|cc|cpp|cxx|h|hpp)$/i.test(lp)) {
    return analyzeCppDataflow(filePath, content)
  }
  if (/\.php$/i.test(lp) || lp.includes('.php#')) {
    return analyzeStructuredDataflow(filePath, content, 'php')
  }
  return { findings: [], suppressions: [], suppressedSinkLines: new Set(), analyzedLanguage: 'none' }
}
