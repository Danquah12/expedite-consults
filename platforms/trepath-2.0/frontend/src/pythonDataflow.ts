/**
 * TrePath / XTRIKE Python dataflow analyzer (TP228-P0-01 / P1-06).
 *
 * Replaces the earlier line-oriented Python dataflow with a block-structured abstract interpreter:
 *   - real tokenizer + recursive-descent expression parser (no regex expression guessing, NEVER evaluates code)
 *   - constant propagation/folding => path feasibility (dead `if`/`elif`/`while`, `match`/`case` on known subjects)
 *   - abstract values: taint, constant, tracked lists (append/pop/index) and keyed containers (dict / configparser)
 *   - try/except/finally, for/while/with, early-exit validator guards, branch joins (may-be-tainted union)
 *   - single-file interprocedural function summaries (param->sink, param->return, fresh-source->return)
 *   - CWE-specific sanitizers (a sanitized value stays tainted for OTHER CWEs)
 *   - sinks: SQL execute (89), shell execution (78), eval/exec/compile (94), unsafe deserialization (502),
 *     file access (22), HTTP response bodies in route handlers (79)
 *
 * Honest limits: single-file only, no cross-file call graph, no heap aliasing beyond the tracked containers,
 * validators are recognized by predicate SHAPE (regex/allowlist/isdigit/==) not by strength, framework sources are
 * recognized by name (Flask/Django/Bottle request objects, BaseHTTPRequestHandler).
 */
import type { DataflowAnalysisResult, DataflowFinding } from './dataflowEngine.js'

// ---------------------------------------------------------------------------------------------------------
// Tokenizer
// ---------------------------------------------------------------------------------------------------------
type Tok = { k: 'num' | 'str' | 'name' | 'op' | 'eof'; v: string; f?: boolean; b?: boolean }

const OPS3 = ['**=', '//=', '>>=', '<<=', '...']
const OPS2 = ['==', '!=', '<=', '>=', '**', '//', '->', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', ':=', '<<', '>>']

function unescapePy(s: string): string {
  return s.replace(/\\(x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|.)/g, (_m, e: string) => {
    if (e === 'n') return '\n'
    if (e === 't') return '\t'
    if (e === 'r') return '\r'
    if (e === '0') return '\0'
    if (e[0] === 'x' || e[0] === 'u') return String.fromCharCode(parseInt(e.slice(1), 16))
    return e
  })
}

function tokenize(src: string): Tok[] {
  const toks: Tok[] = []
  let i = 0
  const n = src.length
  while (i < n) {
    const c = src[i]
    if (/\s/.test(c)) {
      i++
      continue
    }
    // string literal with optional prefix
    const pm = /^([rRbBuUfF]{1,2})?('''|"""|'|")/.exec(src.slice(i, i + 5))
    if (pm && (pm[1] === undefined || /^[rRbBuUfF]{1,2}$/.test(pm[1])) && (pm[1] !== undefined || /['"]/.test(c))) {
      const prefix = (pm[1] || '').toLowerCase()
      const q = pm[2]
      let j = i + (pm[1] ? pm[1].length : 0) + q.length
      let body = ''
      let closed = false
      while (j < n) {
        if (src.startsWith(q, j)) {
          closed = true
          j += q.length
          break
        }
        if (src[j] === '\\' && !prefix.includes('r')) {
          body += src.slice(j, j + 2)
          j += 2
          continue
        }
        body += src[j]
        j++
      }
      if (!closed) throw new Error('unterminated string')
      const isF = prefix.includes('f')
      toks.push({ k: 'str', v: isF || prefix.includes('r') ? body : unescapePy(body), f: isF, b: prefix.includes('b') })
      i = j
      continue
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i + 1
      while (j < n && /\w/.test(src[j])) j++
      toks.push({ k: 'name', v: src.slice(i, j) })
      i = j
      continue
    }
    if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] || ''))) {
      const m = /^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\d[\d_]*\.?[\d_]*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)/.exec(src.slice(i))
      const t = m ? m[0] : c
      toks.push({ k: 'num', v: t })
      i += t.length
      continue
    }
    const s3 = src.slice(i, i + 3)
    if (OPS3.includes(s3)) {
      toks.push({ k: 'op', v: s3 })
      i += 3
      continue
    }
    const s2 = src.slice(i, i + 2)
    if (OPS2.includes(s2)) {
      toks.push({ k: 'op', v: s2 })
      i += 2
      continue
    }
    toks.push({ k: 'op', v: c })
    i++
  }
  toks.push({ k: 'eof', v: '' })
  return toks
}

// ---------------------------------------------------------------------------------------------------------
// AST + parser
// ---------------------------------------------------------------------------------------------------------
type Node =
  | { t: 'name'; id: string }
  | { t: 'attr'; obj: Node; name: string }
  | { t: 'call'; fn: Node; args: Array<{ name?: string; e: Node; star?: number }> }
  | { t: 'sub'; obj: Node; idx: Node | null; stop?: Node | null; step?: Node | null; slice?: boolean }
  | { t: 'str'; v: string; bytes?: boolean }
  | { t: 'fstr'; parts: Node[]; lit: string[] }
  | { t: 'num'; v: number }
  | { t: 'const'; v: boolean | null }
  | { t: 'list'; elts: Node[] }
  | { t: 'tuple'; elts: Node[] }
  | { t: 'set'; elts: Node[] }
  | { t: 'dict'; keys: Array<Node | null>; vals: Node[] }
  | { t: 'bin'; op: string; l: Node; r: Node }
  | { t: 'un'; op: string; e: Node }
  | { t: 'bool'; op: 'and' | 'or'; vals: Node[] }
  | { t: 'cmp'; left: Node; ops: string[]; rights: Node[] }
  | { t: 'tern'; c: Node; a: Node; b: Node }
  | { t: 'opaque'; names: string[] }

const KEYWORDS = new Set(['and', 'or', 'not', 'in', 'is', 'if', 'else', 'for', 'lambda', 'None', 'True', 'False', 'await', 'yield', 'from', 'as'])

class Parser {
  p = 0
  constructor(private toks: Tok[]) {}
  peek(o = 0): Tok {
    return this.toks[Math.min(this.p + o, this.toks.length - 1)]
  }
  next(): Tok {
    return this.toks[this.p++]
  }
  isOp(v: string, o = 0) {
    const t = this.peek(o)
    return t.k === 'op' && t.v === v
  }
  isName(v: string, o = 0) {
    const t = this.peek(o)
    return t.k === 'name' && t.v === v
  }
  expectOp(v: string) {
    if (!this.isOp(v)) throw new Error(`expected ${v}`)
    this.p++
  }
  atEnd() {
    return this.peek().k === 'eof'
  }

  parseExpr(): Node {
    if (this.isName('lambda')) return this.opaqueUntilBalancedEnd()
    const a = this.parseOr()
    if (this.isName('if')) {
      this.p++
      const c = this.parseOr()
      if (!this.isName('else')) throw new Error('ternary else')
      this.p++
      const b = this.parseExpr()
      return { t: 'tern', c, a, b }
    }
    return a
  }
  opaqueUntilBalancedEnd(): Node {
    const names: string[] = []
    let depth = 0
    while (!this.atEnd()) {
      const t = this.peek()
      if (t.k === 'op' && '([{'.includes(t.v)) depth++
      if (t.k === 'op' && ')]}'.includes(t.v)) {
        if (depth === 0) break
        depth--
      }
      if (t.k === 'op' && t.v === ',' && depth === 0) break
      if (t.k === 'name' && !KEYWORDS.has(t.v)) names.push(t.v)
      this.p++
    }
    return { t: 'opaque', names }
  }
  parseOr(): Node {
    const vals = [this.parseAnd()]
    while (this.isName('or')) {
      this.p++
      vals.push(this.parseAnd())
    }
    return vals.length === 1 ? vals[0] : { t: 'bool', op: 'or', vals }
  }
  parseAnd(): Node {
    const vals = [this.parseNot()]
    while (this.isName('and')) {
      this.p++
      vals.push(this.parseNot())
    }
    return vals.length === 1 ? vals[0] : { t: 'bool', op: 'and', vals }
  }
  parseNot(): Node {
    if (this.isName('not')) {
      this.p++
      return { t: 'un', op: 'not', e: this.parseNot() }
    }
    return this.parseCmp()
  }
  parseCmp(): Node {
    const left = this.parseBitOr()
    const ops: string[] = []
    const rights: Node[] = []
    for (;;) {
      let op: string | null = null
      if (this.peek().k === 'op' && ['==', '!=', '<', '>', '<=', '>='].includes(this.peek().v)) op = this.next().v
      else if (this.isName('in')) {
        this.p++
        op = 'in'
      } else if (this.isName('not') && this.isName('in', 1)) {
        this.p += 2
        op = 'not in'
      } else if (this.isName('is')) {
        this.p++
        if (this.isName('not')) {
          this.p++
          op = 'is not'
        } else op = 'is'
      }
      if (!op) break
      ops.push(op)
      rights.push(this.parseBitOr())
    }
    return ops.length ? { t: 'cmp', left, ops, rights } : left
  }
  parseBin(level: number): Node {
    const levels: string[][] = [['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/', '//', '%', '@']]
    if (level >= levels.length) return this.parseUnary()
    let l = this.parseBin(level + 1)
    while (this.peek().k === 'op' && levels[level].includes(this.peek().v)) {
      const op = this.next().v
      l = { t: 'bin', op, l, r: this.parseBin(level + 1) }
    }
    return l
  }
  parseBitOr(): Node {
    return this.parseBin(0)
  }
  parseUnary(): Node {
    if (this.peek().k === 'op' && ['-', '+', '~'].includes(this.peek().v)) {
      const op = this.next().v
      return { t: 'un', op, e: this.parseUnary() }
    }
    return this.parsePower()
  }
  parsePower(): Node {
    if (this.isName('await')) this.p++
    let base = this.parsePrimary()
    if (this.isOp('**')) {
      this.p++
      base = { t: 'bin', op: '**', l: base, r: this.parseUnary() }
    }
    return base
  }
  parsePrimary(): Node {
    let a = this.parseAtom()
    for (;;) {
      if (this.isOp('.')) {
        this.p++
        const nm = this.next()
        if (nm.k !== 'name') throw new Error('attr name')
        a = { t: 'attr', obj: a, name: nm.v }
      } else if (this.isOp('(')) {
        this.p++
        const args: Array<{ name?: string; e: Node; star?: number }> = []
        while (!this.isOp(')')) {
          if (this.atEnd()) throw new Error('call eof')
          if (this.isOp('*') || this.isOp('**')) {
            const star = this.next().v === '*' ? 1 : 2
            args.push({ e: this.parseExpr(), star })
          } else if (this.peek().k === 'name' && this.isOp('=', 1) && !this.isOp('==', 1)) {
            const name = this.next().v
            this.p++
            args.push({ name, e: this.parseExpr() })
          } else {
            const e = this.parseExpr()
            if (this.isName('for') || this.isName('async')) {
              // generator expression argument -> opaque
              const names: string[] = []
              let depth = 0
              while (!this.atEnd()) {
                const t = this.peek()
                if (t.k === 'op' && '([{'.includes(t.v)) depth++
                if (t.k === 'op' && ')]}'.includes(t.v)) {
                  if (depth === 0) break
                  depth--
                }
                if (t.k === 'name' && !KEYWORDS.has(t.v)) names.push(t.v)
                this.p++
              }
              args.push({ e: { t: 'opaque', names: [...this.namesOf(e), ...names] } })
            } else args.push({ e })
          }
          if (this.isOp(',')) this.p++
        }
        this.expectOp(')')
        a = { t: 'call', fn: a, args }
      } else if (this.isOp('[')) {
        this.p++
        let idx: Node | null = null
        let stop: Node | null = null
        let step: Node | null = null
        let slice = false
        if (!this.isOp(':')) idx = this.parseExpr()
        if (this.isOp(':')) {
          slice = true
          this.p++
          if (!this.isOp(':') && !this.isOp(']') && !this.isOp(',')) stop = this.parseExpr()
          if (this.isOp(':')) {
            this.p++
            if (!this.isOp(']') && !this.isOp(',')) step = this.parseExpr()
          }
          if (this.isOp(',')) {
            while (!this.isOp(']')) {
              if (this.atEnd()) throw new Error('slice eof')
              this.p++
            }
          }
        } else if (this.isOp(',')) {
          // multi-dim subscript: skip remaining
          while (!this.isOp(']')) {
            if (this.atEnd()) throw new Error('sub eof')
            this.p++
          }
        }
        this.expectOp(']')
        a = { t: 'sub', obj: a, idx, stop, step, slice }
      } else break
    }
    return a
  }
  namesOf(n: Node): string[] {
    const out: string[] = []
    const walk = (x: Node) => {
      switch (x.t) {
        case 'name':
          out.push(x.id)
          break
        case 'attr':
          walk(x.obj)
          break
        case 'call':
          walk(x.fn)
          x.args.forEach((a) => walk(a.e))
          break
        case 'sub':
          walk(x.obj)
          if (x.idx) walk(x.idx)
          if (x.stop) walk(x.stop)
          if (x.step) walk(x.step)
          break
        case 'fstr':
          x.parts.forEach(walk)
          break
        case 'list':
        case 'tuple':
        case 'set':
          x.elts.forEach(walk)
          break
        case 'dict':
          x.keys.forEach((k) => k && walk(k))
          x.vals.forEach(walk)
          break
        case 'bin':
          walk(x.l)
          walk(x.r)
          break
        case 'un':
          walk(x.e)
          break
        case 'bool':
          x.vals.forEach(walk)
          break
        case 'cmp':
          walk(x.left)
          x.rights.forEach(walk)
          break
        case 'tern':
          walk(x.c)
          walk(x.a)
          walk(x.b)
          break
        case 'opaque':
          out.push(...x.names)
          break
        default:
          break
      }
    }
    walk(n)
    return out
  }
  parseAtom(): Node {
    const t = this.next()
    if (t.k === 'num') {
      const v = Number(t.v.replace(/_/g, ''))
      return { t: 'num', v: Number.isFinite(v) ? v : 0 }
    }
    if (t.k === 'str') {
      let lit = t
      const parts: Tok[] = [lit]
      while (this.peek().k === 'str') parts.push(this.next())
      if (parts.length === 1 && !lit.f) return { t: 'str', v: lit.v, bytes: lit.b }
      const nodes: Node[] = []
      const lits: string[] = []
      for (const pt of parts) {
        if (!pt.f) {
          lits.push(pt.v)
          continue
        }
        const { exprs, literal } = splitFString(pt.v)
        lits.push(literal)
        for (const ex of exprs) {
          try {
            const sub = new Parser(tokenize(ex))
            nodes.push(sub.parseExprList())
          } catch {
            nodes.push({ t: 'opaque', names: identsOf(ex) })
          }
        }
      }
      return { t: 'fstr', parts: nodes, lit: lits }
    }
    if (t.k === 'name') {
      if (t.v === 'True') return { t: 'const', v: true }
      if (t.v === 'False') return { t: 'const', v: false }
      if (t.v === 'None') return { t: 'const', v: null }
      if (t.v === 'lambda') {
        this.p--
        return this.opaqueUntilBalancedEnd()
      }
      return { t: 'name', id: t.v }
    }
    if (t.k === 'op') {
      if (t.v === '(') {
        if (this.isOp(')')) {
          this.p++
          return { t: 'tuple', elts: [] }
        }
        const first = this.parseExprOrStar()
        if (this.isName('for') || this.isName('async')) return this.finishComprehension(first, ')')
        if (this.isOp(',')) {
          const elts = [first]
          while (this.isOp(',')) {
            this.p++
            if (this.isOp(')')) break
            elts.push(this.parseExprOrStar())
          }
          this.expectOp(')')
          return { t: 'tuple', elts }
        }
        this.expectOp(')')
        return first
      }
      if (t.v === '[') {
        const elts: Node[] = []
        while (!this.isOp(']')) {
          if (this.atEnd()) throw new Error('list eof')
          const e = this.parseExprOrStar()
          if (this.isName('for') || this.isName('async')) return this.finishComprehension(e, ']')
          elts.push(e)
          if (this.isOp(',')) this.p++
        }
        this.expectOp(']')
        return { t: 'list', elts }
      }
      if (t.v === '{') {
        const keys: Array<Node | null> = []
        const vals: Node[] = []
        const setElts: Node[] = []
        let isSet = false
        while (!this.isOp('}')) {
          if (this.atEnd()) throw new Error('dict eof')
          if (this.isOp('**')) {
            this.p++
            keys.push(null)
            vals.push(this.parseBitOr())
          } else {
            const k = this.parseExprOrStar()
            if (this.isName('for') || this.isName('async')) return this.finishComprehension(k, '}')
            if (this.isOp(':')) {
              this.p++
              const v = this.parseExpr()
              if (this.isName('for') || this.isName('async')) return this.finishComprehension({ t: 'tuple', elts: [k, v] }, '}')
              keys.push(k)
              vals.push(v)
            } else {
              isSet = true
              setElts.push(k)
            }
          }
          if (this.isOp(',')) this.p++
        }
        this.expectOp('}')
        return isSet ? { t: 'set', elts: setElts } : { t: 'dict', keys, vals }
      }
    }
    throw new Error(`unexpected token ${t.v}`)
  }
  parseExprOrStar(): Node {
    if (this.isOp('*')) {
      this.p++
      return this.parseBitOr()
    }
    return this.parseExpr()
  }
  parseExprList(): Node {
    const first = this.parseExpr()
    if (this.isOp(',')) {
      const elts = [first]
      while (this.isOp(',')) {
        this.p++
        if (this.atEnd()) break
        elts.push(this.parseExpr())
      }
      return { t: 'tuple', elts }
    }
    return first
  }
  finishComprehension(first: Node, close: string): Node {
    const names = this.namesOf(first)
    let depth = 0
    while (!this.atEnd()) {
      const t = this.peek()
      if (t.k === 'op' && '([{'.includes(t.v)) depth++
      if (t.k === 'op' && ')]}'.includes(t.v)) {
        if (depth === 0) break
        depth--
      }
      if (t.k === 'name' && !KEYWORDS.has(t.v)) names.push(t.v)
      this.p++
    }
    this.expectOp(close)
    return { t: 'opaque', names }
  }
}

function identsOf(text: string): string[] {
  try {
    return tokenize(text)
      .filter((t) => t.k === 'name' && !KEYWORDS.has(t.v))
      .map((t) => t.v)
  } catch {
    return []
  }
}

/** Splits an f-string body into embedded expression texts (format spec / conversion stripped). */
function splitFString(body: string): { exprs: string[]; literal: string } {
  const exprs: string[] = []
  let literal = ''
  let i = 0
  while (i < body.length) {
    const c = body[i]
    if (c === '{' && body[i + 1] === '{') {
      literal += '{'
      i += 2
      continue
    }
    if (c === '}' && body[i + 1] === '}') {
      literal += '}'
      i += 2
      continue
    }
    if (c === '{') {
      let depth = 1
      let j = i + 1
      let quote: string | null = null
      let exprEnd = -1
      while (j < body.length && depth > 0) {
        const d = body[j]
        if (quote) {
          if (d === '\\') j++
          else if (d === quote) quote = null
        } else if (d === "'" || d === '"') quote = d
        else if ('([{'.includes(d)) depth++
        else if (')]}'.includes(d)) {
          depth--
          if (depth === 0) {
            if (exprEnd < 0) exprEnd = j
            break
          }
        } else if (depth === 1 && exprEnd < 0 && (d === ':' || (d === '!' && body[j + 1] !== '='))) {
          if (!(d === ':' && body[j + 1] === '=')) exprEnd = j
        }
        j++
      }
      const end = exprEnd >= 0 ? exprEnd : j
      exprs.push(body.slice(i + 1, end).replace(/=\s*$/, '').trim())
      i = j + 1
      continue
    }
    literal += c
    i++
  }
  return { exprs, literal }
}

function parseExpression(text: string): Node {
  const p = new Parser(tokenize(text.trim()))
  const n = p.parseExprList()
  if (!p.atEnd()) throw new Error('trailing tokens')
  return n
}

// ---------------------------------------------------------------------------------------------------------
// Logical lines + block tree
// ---------------------------------------------------------------------------------------------------------
interface Stmt {
  line: number
  indent: number
  text: string
  children: Stmt[]
  decorators: string[]
}

function logicalLines(src: string): Array<{ line: number; indent: number; text: string }> {
  const out: Array<{ line: number; indent: number; text: string }> = []
  const lines = src.split(/\r?\n/)
  let depth = 0
  let triple: string | null = null
  let cur = ''
  let curLine = 0
  let curIndent = 0
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li]
    let text = ''
    let i = 0
    let quote: string | null = null
    let continued = false
    if (triple) {
      const e = raw.indexOf(triple)
      if (e < 0) continue
      i = e + 3
      triple = null
      text += '""'
    }
    if (depth === 0 && !cur) {
      curLine = li + 1
      curIndent = (raw.match(/^[ \t]*/)?.[0] || '').replace(/\t/g, '    ').length
    }
    for (; i < raw.length; i++) {
      const c = raw[i]
      if (quote) {
        text += c
        if (c === '\\') {
          text += raw[i + 1] ?? ''
          i++
        } else if (c === quote) quote = null
        continue
      }
      if (c === '#') break
      if (c === '"' || c === "'") {
        if (raw.startsWith(c.repeat(3), i)) {
          const e = raw.indexOf(c.repeat(3), i + 3)
          if (e < 0) {
            triple = c.repeat(3)
            text += '""'
            i = raw.length
            break
          }
          text += '""'
          i = e + 2
          continue
        }
        quote = c
        text += c
        continue
      }
      if ('([{'.includes(c)) depth++
      if (')]}'.includes(c)) depth = Math.max(0, depth - 1)
      text += c
    }
    if (!quote && /\\\s*$/.test(text) && !triple) {
      text = text.replace(/\\\s*$/, ' ')
      continued = true
    }
    cur += (cur ? ' ' : '') + text.trim()
    if (depth === 0 && !continued && !triple) {
      if (cur.trim()) out.push({ line: curLine, indent: curIndent, text: cur.trim() })
      cur = ''
    }
  }
  if (cur.trim()) out.push({ line: curLine, indent: curIndent, text: cur.trim() })
  return out
}

const COMPOUND_KW = /^(if|elif|else|for|while|try|except|finally|with|def|class|match|case|async\s+def|async\s+for|async\s+with)\b/

function splitHeaderColon(text: string): number {
  let depth = 0
  let quote: string | null = null
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = null
      continue
    }
    if (c === '"' || c === "'") quote = c
    else if ('([{'.includes(c)) depth++
    else if (')]}'.includes(c)) depth--
    else if (c === ':' && depth === 0 && text[i + 1] !== '=') return i
  }
  return -1
}

function buildTree(src: string): Stmt[] {
  const root: Stmt = { line: 0, indent: -1, text: '', children: [], decorators: [] }
  const stack: Stmt[] = [root]
  let pendingDecorators: string[] = []
  for (const ll of logicalLines(src)) {
    if (ll.text.startsWith('@')) {
      pendingDecorators.push(ll.text)
      continue
    }
    while (stack.length > 1 && ll.indent <= stack[stack.length - 1].indent) stack.pop()
    const node: Stmt = { line: ll.line, indent: ll.indent, text: ll.text, children: [], decorators: pendingDecorators }
    pendingDecorators = []
    stack[stack.length - 1].children.push(node)
    if (COMPOUND_KW.test(ll.text)) {
      const ci = splitHeaderColon(ll.text)
      if (ci >= 0) {
        const rest = ll.text.slice(ci + 1).trim()
        node.text = ll.text.slice(0, ci + 1)
        if (rest) node.children.push({ line: ll.line, indent: ll.indent + 1, text: rest, children: [], decorators: [] })
        else stack.push(node)
        continue
      }
    }
  }
  return root.children
}

// ---------------------------------------------------------------------------------------------------------
// Abstract values
// ---------------------------------------------------------------------------------------------------------
type Const = string | number | boolean | null
interface Taint {
  src: string
  line: number
  hops: string[]
}
interface Val {
  taint: Taint | null
  /** true when every component of the value is understood (constants / sanitized / validated) */
  known: boolean
  c?: Const
  calts?: Const[]
  list?: Val[]
  kv?: Map<string, Val>
  note?: string
  /** true when the (tainted) path value was canonicalised via resolve()/realpath()/abspath()/normpath() */
  canon?: boolean
  /** CWE ids for which this (still tainted) value has been sanitized, with the sanitizer name */
  san?: Map<string, string>
  /** value derived from a non-cryptographic PRNG (CWE-330 when it reaches a security-sensitive sink) */
  weak?: { api: string; line: number }
  /** object configuration flags (e.g. XML parser with external entities enabled) */
  flags?: string[]
  /** qualified class name for instances returned from summarized constructors */
  cls?: string
  /** constructor arguments captured at class instantiation */
  ctorArgs?: Val[]
}

const unknownVal = (): Val => ({ taint: null, known: false })
const constVal = (c: Const, note = 'CONSTANT'): Val => ({ taint: null, known: true, c, note })
const cleanVal = (note: string): Val => ({ taint: null, known: true, note })

function cloneVal(v: Val): Val {
  return {
    ...v,
    taint: v.taint ? { ...v.taint, hops: [...v.taint.hops] } : null,
    list: v.list ? v.list.map(cloneVal) : undefined,
    kv: v.kv ? new Map([...v.kv.entries()].map(([k, x]) => [k, cloneVal(x)])) : undefined,
    san: v.san ? new Map(v.san) : undefined,
    ctorArgs: v.ctorArgs ? v.ctorArgs.map(cloneVal) : undefined
  }
}

function taintOf(v: Val): Taint | null {
  if (v.taint) return v.taint
  if (v.list) for (const e of v.list) {
    const t = taintOf(e)
    if (t) return t
  }
  if (v.kv) for (const e of v.kv.values()) {
    const t = taintOf(e)
    if (t) return t
  }
  return null
}

/** The first tainted leaf value (to read its sanitizer set). */
function taintedLeaf(v: Val): Val | null {
  if (v.taint) return v
  if (v.list) for (const e of v.list) {
    const t = taintedLeaf(e)
    if (t) return t
  }
  if (v.kv) for (const e of v.kv.values()) {
    const t = taintedLeaf(e)
    if (t) return t
  }
  return null
}

function sanitizedFor(v: Val, cwe: string): string | null {
  const leaf = taintedLeaf(v)
  return leaf?.san?.get(cwe) ?? null
}

function unionVals(vals: Val[]): Val {
  let taint: Taint | null = null
  let san: Map<string, string> | undefined
  let known = true
  let firstTainted = true
  let weak: Val['weak']
  let flags: string[] | undefined
  const findWeak = (v: Val): Val['weak'] => {
    if (v.weak) return v.weak
    for (const e of v.list ?? []) {
      const w = findWeak(e)
      if (w) return w
    }
    for (const e of v.kv?.values() ?? []) {
      const w = findWeak(e)
      if (w) return w
    }
    return undefined
  }
  for (const v of vals) {
    if (!v.known) known = false
    weak = weak ?? findWeak(v)
    if (v.flags?.length) flags = [...new Set([...(flags ?? []), ...v.flags])]
    const leaf = taintedLeaf(v)
    if (leaf && leaf.taint) {
      if (!taint || leaf.taint.hops.length > taint.hops.length) taint = leaf.taint
      if (firstTainted) {
        san = leaf.san ? new Map(leaf.san) : undefined
        firstTainted = false
      } else if (san) {
        for (const k of [...san.keys()]) if (!leaf.san?.has(k)) san.delete(k)
        if (san.size === 0) san = undefined
      }
    }
  }
  return { taint: taint ? { ...taint, hops: [...taint.hops] } : null, known: known && !taint ? true : known && !taint, san, weak, flags }
}

function addConstants(a: Val, b: Val, op: string): Const | undefined {
  if (a.c === undefined || b.c === undefined) return undefined
  const x = a.c
  const y = b.c
  try {
    if (op === '+') {
      if (typeof x === 'string' && typeof y === 'string') return x + y
      if (typeof x === 'number' && typeof y === 'number') return x + y
      return undefined
    }
    if (typeof x === 'number' && typeof y === 'number') {
      switch (op) {
        case '-': return x - y
        case '*': return x * y
        case '/': return y === 0 ? undefined : x / y
        case '//': return y === 0 ? undefined : Math.floor(x / y)
        case '%': return y === 0 ? undefined : ((x % y) + y) % y
        case '**': return Math.abs(y) < 64 ? x ** y : undefined
        case '&': return x & y
        case '|': return x | y
        case '^': return x ^ y
        case '<<': return y >= 0 && y < 32 ? x << y : undefined
        case '>>': return y >= 0 && y < 32 ? x >> y : undefined
        default: return undefined
      }
    }
    if (op === '*' && typeof x === 'string' && typeof y === 'number' && y >= 0 && y < 1000) return x.repeat(y)
  } catch {
    return undefined
  }
  return undefined
}

function compareConsts(op: string, x: Const, y: Const): boolean | undefined {
  switch (op) {
    case '==': return x === y
    case '!=': return x !== y
    case 'is': return x === y
    case 'is not': return x !== y
    case '<': case '>': case '<=': case '>=': {
      if ((typeof x === 'number' && typeof y === 'number') || (typeof x === 'string' && typeof y === 'string')) {
        return op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y
      }
      return undefined
    }
    case 'in': return typeof x === 'string' && typeof y === 'string' ? y.includes(x) : undefined
    case 'not in': return typeof x === 'string' && typeof y === 'string' ? !y.includes(x) : undefined
    default: return undefined
  }
}

const truthy = (c: Const): boolean => !(c === null || c === false || c === 0 || c === '')

// ---------------------------------------------------------------------------------------------------------
// Sources, sanitizers, sinks
// ---------------------------------------------------------------------------------------------------------
const REQUEST_SOURCE_ATTRS = new Set([
  'args', 'form', 'cookies', 'values', 'headers', 'files', 'json', 'data', 'get_json', 'get_data', 'url', 'path',
  'query_string', 'full_path', 'view_args', 'environ', 'GET', 'POST', 'COOKIES', 'META', 'body', 'query', 'forms',
  'params', 'stream', 'host', 'referrer', 'user_agent', 'base_url', 'script_root'
])

function dotted(n: Node): string {
  if (n.t === 'name') return n.id
  if (n.t === 'attr') {
    const o = dotted(n.obj)
    return o ? `${o}.${n.name}` : ''
  }
  return ''
}

function directSource(n: Node): string | null {
  const d = dotted(n)
  if (d) {
    if (/^(?:flask\.)?request\.(\w+)/.test(d) && REQUEST_SOURCE_ATTRS.has(RegExp.$1)) return d
    if (/^self\.(?:path|headers|rfile|requestline)$/.test(d)) return d
    if (d === 'sys.argv') return d
  }
  if (n.t === 'call') {
    const f = dotted(n.fn)
    if (f === 'input' || f === 'raw_input') return `${f}()`
    if (/(^|\.)(parse_qs|parse_qsl)$/.test(f)) return `${f}(...)`
    // request.headers.get(...) / request.args.getlist(...) are handled by attribute propagation
  }
  return null
}

const NUMERIC_KILL = new Set(['int', 'float', 'bool', 'len', 'ord', 'abs', 'round', 'hash', 'id', 'isinstance', 'callable', 'any', 'all'])
const BOOL_METHODS = new Set([
  'startswith', 'endswith', 'isdigit', 'isalnum', 'isalpha', 'isnumeric', 'isdecimal', 'isidentifier', 'isspace',
  'islower', 'isupper', 'isascii', 'exists', 'isfile', 'isdir', 'count', 'index', 'find'
])

function sanitizerFor(full: string, last: string): Map<string, string> | null {
  const m = new Map<string, string>()
  const mark = (cwes: string[]) => cwes.forEach((c) => m.set(c, full || last))
  if (/^(?:html\.escape|markupsafe\.escape|flask\.escape|cgi\.escape|bleach\.clean|django\.utils\.html\.escape|urllib\.parse\.quote(?:_plus)?|quote|quote_plus|escape|escape_html|html_escape|conditional_escape|strip_tags|sanitize_html|forceescape)$/.test(full))
    mark(['CWE-79'])
  else if (/(^|_)(escape|sanitize|sanitise|encode_?html|neutralize)(_|$)/i.test(last) && !/unescape/i.test(last)) mark(['CWE-79'])
  if (/^(?:shlex\.quote|pipes\.quote|quote)$/.test(full)) mark(['CWE-78'])
  if (/^(?:os\.path\.basename|basename|secure_filename|werkzeug\.utils\.secure_filename|werkzeug\.security\.safe_join|safe_join)$/.test(full) || /secure_?filename|sanitize_?(file|path)/i.test(last)) mark(['CWE-22'])
  if (/^(?:ast\.literal_eval|json\.loads|json\.load)$/.test(full)) mark(['CWE-94'])
  if (/(^|\.)(?:escape_filter_chars|escape_dn_chars)$/.test(full)) mark(['CWE-90'])
  return m.size ? m : null
}

interface SinkHit {
  cwe: string
  rule: string
  cweName: string
  severity: 'HIGH' | 'MEDIUM'
  api: string
  val: Val
  /** true when the older line-level rules already report this exact sink on the same line */
  lineRuleCovers: boolean
}

const CWE_NAMES: Record<string, string> = {
  'CWE-89': 'Improper Neutralization of Special Elements used in an SQL Command (SQL Injection)',
  'CWE-78': 'Improper Neutralization of Special Elements used in an OS Command (OS Command Injection)',
  'CWE-94': 'Improper Control of Generation of Code (Code Injection)',
  'CWE-502': 'Deserialization of Untrusted Data',
  'CWE-22': 'Improper Limitation of a Pathname to a Restricted Directory (Path Traversal)',
  'CWE-79': 'Improper Neutralization of Input During Web Page Generation (XSS)',
  'CWE-501': 'Trust Boundary Violation',
  'CWE-601': 'URL Redirection to Untrusted Site (Open Redirect)',
  'CWE-643': 'Improper Neutralization of Data within XPath Expressions (XPath Injection)',
  'CWE-90': 'Improper Neutralization of Special Elements used in an LDAP Query (LDAP Injection)',
  'CWE-611': 'Improper Restriction of XML External Entity Reference (XXE)',
  'CWE-918': 'Server-Side Request Forgery (SSRF)',
  'CWE-330': 'Use of Insufficiently Random Values',
  'CWE-328': 'Use of Weak Hash',
  'CWE-327': 'Use of a Broken or Risky Cryptographic Algorithm',
  'CWE-614': 'Sensitive Cookie in HTTPS Session Without Secure Attribute',
  'CWE-1004': 'Sensitive Cookie Without HttpOnly Flag',
  'CWE-295': 'Improper Certificate Validation',
  'CWE-347': 'Improper Verification of Cryptographic Signature',
  'CWE-489': 'Active Debug Code',
  'CWE-798': 'Use of Hard-coded Credentials',
  'CWE-352': 'Cross-Site Request Forgery (CSRF)',
  'CWE-306': 'Missing Authentication for Critical Function',
  'CWE-639': 'Authorization Bypass Through User-Controlled Key (IDOR)',
  'CWE-915': 'Improperly Controlled Modification of Dynamically-Determined Object Attributes (Mass Assignment)',
  'CWE-942': 'Permissive Cross-domain Policy with Untrusted Domains',
  'CWE-367': 'Time-of-check Time-of-use (TOCTOU) Race Condition',
  'CWE-377': 'Insecure Temporary File',
  'CWE-1427': 'Improper Neutralization of Input Used for LLM Prompting',
  'CWE-472': 'External Control of Assumed-Immutable Web Parameter'
}
const RULE_IDS: Record<string, string> = {
  'CWE-89': 'XTRIKE-DF-001', 'CWE-78': 'XTRIKE-DF-002', 'CWE-94': 'XTRIKE-DF-003',
  'CWE-79': 'XTRIKE-DF-004', 'CWE-22': 'XTRIKE-DF-005', 'CWE-502': 'XTRIKE-DF-006',
  'CWE-501': 'XTRIKE-DF-007', 'CWE-601': 'XTRIKE-DF-008', 'CWE-643': 'XTRIKE-DF-009',
  'CWE-90': 'XTRIKE-DF-010', 'CWE-611': 'XTRIKE-DF-011', 'CWE-918': 'XTRIKE-DF-012',
  'CWE-330': 'XTRIKE-DF-020', 'CWE-328': 'XTRIKE-DF-021', 'CWE-327': 'XTRIKE-DF-022', 'CWE-614': 'XTRIKE-DF-023',
  'CWE-1004': 'XTRIKE-DF-024', 'CWE-295': 'XTRIKE-DF-025', 'CWE-347': 'XTRIKE-DF-026', 'CWE-489': 'XTRIKE-DF-027',
  'CWE-798': 'XTRIKE-DF-028', 'CWE-352': 'XTRIKE-DF-029', 'CWE-306': 'XTRIKE-DF-030', 'CWE-639': 'XTRIKE-DF-031',
  'CWE-915': 'XTRIKE-DF-032', 'CWE-942': 'XTRIKE-DF-033', 'CWE-367': 'XTRIKE-DF-034', 'CWE-377': 'XTRIKE-DF-035',
  'CWE-1427': 'XTRIKE-DF-036', 'CWE-472': 'XTRIKE-DF-037'
}

const SHELL_EXES = new Set(['sh', 'bash', 'zsh', 'dash', '/bin/sh', '/bin/bash', 'cmd.exe', 'cmd', 'powershell', 'powershell.exe'])

const FILE_SINK_FULL = new Set([
  'open', 'codecs.open', 'io.open', 'os.open', 'os.remove', 'os.unlink', 'os.rmdir', 'os.mkdir', 'os.makedirs',
  'os.listdir', 'os.stat', 'os.lstat', 'os.chmod', 'os.chown', 'os.walk', 'os.scandir', 'os.readlink', 'os.truncate',
  'os.path.exists', 'os.path.isfile', 'os.path.isdir', 'os.path.islink', 'os.path.lexists',
  'send_file', 'flask.send_file', 'shutil.rmtree', 'os.removedirs', 'gzip.open', 'zipfile.ZipFile', 'tarfile.open'
])
const FILE_SINK_TWO = new Set(['os.rename', 'os.replace', 'shutil.copy', 'shutil.copyfile', 'shutil.copy2', 'shutil.move', 'shutil.copytree'])
/** pathlib.Path methods that touch the filesystem (CWE-22 when the path object is attacker-influenced). */
const PATH_METHODS = new Set([
  'read_text', 'read_bytes', 'write_text', 'write_bytes', 'open', 'unlink', 'rmdir', 'mkdir', 'touch', 'rename',
  'replace', 'exists', 'is_file', 'is_dir', 'iterdir', 'glob', 'rglob', 'stat', 'chmod', 'symlink_to'
])
const DESER_FULL = new Set([
  'pickle.loads', 'pickle.load', 'cPickle.loads', 'cPickle.load', '_pickle.loads', 'marshal.loads', 'marshal.load',
  'dill.loads', 'dill.load', 'jsonpickle.decode', 'shelve.open', 'pandas.read_pickle', 'yaml.unsafe_load', 'yaml.full_load'
])

// ---------------------------------------------------------------------------------------------------------
// Analyzer
// ---------------------------------------------------------------------------------------------------------
export interface FnSummary {
  name: string
  className?: string
  /** file the summary was computed from (cross-file reporting) */
  file: string
  params: string[]
  returnsParams: Set<number>
  returnsInitParams: Set<number>
  returnsFresh: Taint | null
  returnsFreshSan?: Map<string, string>
  returnsParamSan: Map<number, Map<string, string>>
  initFields?: Map<string, number>
  returnsConst?: Const
  knownCleanReturn?: boolean
  hasReturn?: boolean
  sinks: Array<{ paramIndex: number; hit: Omit<SinkHit, 'val'>; line: number; evidence: string; innerHops: string[] }>
}

type Env = Map<string, Val>

function cloneEnv(e: Env): Env {
  return new Map([...e.entries()].map(([k, v]) => [k, cloneVal(v)]))
}

function joinVal(a: Val | undefined, b: Val | undefined): Val | undefined {
  if (!a) return b ? cloneVal(b) : undefined
  if (!b) return cloneVal(a)
  const ta = taintOf(a)
  const tb = taintOf(b)
  const out: Val = {
    taint: null,
    known: a.known && b.known,
    note: a.note ?? b.note,
    weak: a.weak ?? b.weak,
    flags: a.flags || b.flags ? [...new Set([...(a.flags ?? []), ...(b.flags ?? [])])] : undefined
  }
  const t = ta && tb ? (ta.hops.length >= tb.hops.length ? ta : tb) : ta || tb
  if (a.list && b.list && a.list.length === b.list.length) {
    out.list = a.list.map((x, i) => joinVal(x, b.list![i])!)
  } else if (a.list || b.list) {
    if (t) out.taint = { ...t, hops: [...t.hops] }
  }
  if (a.kv && b.kv) {
    const m = new Map<string, Val>()
    for (const k of new Set([...a.kv.keys(), ...b.kv.keys()])) m.set(k, joinVal(a.kv.get(k), b.kv.get(k))!)
    out.kv = m
  } else if (a.kv || b.kv) {
    if (t) out.taint = { ...t, hops: [...t.hops] }
  }
  if (!a.list && !b.list && !a.kv && !b.kv && t) out.taint = { ...t, hops: [...t.hops] }
  if (a.c !== undefined && b.c !== undefined && a.c === b.c) out.c = a.c
  else {
    const alts = new Set<Const>([...(a.c !== undefined ? [a.c] : a.calts ?? []), ...(b.c !== undefined ? [b.c] : b.calts ?? [])])
    if (alts.size > 0 && alts.size <= 6 && (a.c !== undefined || a.calts) && (b.c !== undefined || b.calts)) out.calts = [...alts]
  }
  // sanitizer sets: intersection over TAINTED sides
  const la = taintedLeaf(a)
  const lb = taintedLeaf(b)
  if (la && lb && la.san && lb.san) {
    const s = new Map<string, string>()
    for (const [k, v] of la.san) if (lb.san.has(k)) s.set(k, v)
    if (s.size) out.san = s
  } else if (la && !lb && la.san) out.san = new Map(la.san)
  else if (lb && !la && lb.san) out.san = new Map(lb.san)
  return out
}

function joinEnv(a: Env, b: Env): Env {
  const out: Env = new Map()
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const av = a.get(k)
    const bv = b.get(k)
    // a name defined on only one path stays "unknown-ish": keep the defined side but mark unknown
    const j = joinVal(av, bv)!
    if (!av || !bv) j.known = false
    out.set(k, j)
  }
  return out
}

interface Ctx {
  record: boolean
  summary?: FnSummary
  className?: string
  params?: string[]
  isRoute: boolean
  /** literal route rule (no <converters>): request.path is fully determined by the route, so it is NOT attacker-controlled */
  staticRoutePath?: string
  /** handler references the current user / ownership context (suppresses IDOR candidates) */
  routeOwnershipHint?: boolean
  /** variables checked by an exists()/access() call earlier in the function (TOCTOU) */
  toctou?: Set<string>
}

export interface PythonAnalysisOptions {
  /** dotted module name of this file (enables relative-import resolution and cross-file summaries) */
  moduleName?: string
  /** true when this file is a package __init__ (relative imports resolve against the package itself) */
  isPackageInit?: boolean
  /** summaries of functions defined in OTHER files, keyed by canonical dotted name (e.g. utils.db.run_query) */
  externals?: Map<string, FnSummary>
}

export interface PythonAnalysisResult extends DataflowAnalysisResult {
  exportedSummaries: Map<string, FnSummary>
}

export function analyzePythonDataflow(filePath: string, content: string, opts: PythonAnalysisOptions = {}): PythonAnalysisResult {
  const result: PythonAnalysisResult = { findings: [], suppressions: [], suppressedSinkLines: new Set(), analyzedLanguage: 'python', exportedSummaries: new Map() }
  let tree: Stmt[]
  try {
    tree = buildTree(content)
  } catch {
    return result
  }
  const srcLines = content.split(/\r?\n/)

  // ---- collect function definitions (top-level, nested, and class methods) ----
  interface FnDef { name: string; qualifiedName: string; className?: string; params: string[]; body: Stmt[]; line: number; isRoute: boolean; staticRoutePath?: string; decorators: string[] }
  const fnDefs: FnDef[] = []
  const collect = (nodes: Stmt[], className?: string) => {
    for (const s of nodes) {
      const cm = /^class\s+([A-Za-z_]\w*)\b/.exec(s.text)
      if (cm) {
        collect(s.children, className ? `${className}.${cm[1]}` : cm[1])
        continue
      }
      const m = /^(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(([\s\S]*)\)\s*(?:->\s*[\s\S]+)?:$/.exec(s.text)
      if (m) {
        const params = splitTopLevel(m[2]).map((p) => p.trim().replace(/^\*+/, '').split(':')[0].split('=')[0].trim()).filter((p) => p && p !== 'self' && p !== 'cls' && p !== '/')
        const isRoute = s.decorators.some((d) => /\.(route|get|post|put|delete|patch|api_view)\s*\(|@route\b|@api_view\b/.test(d))
        let staticRoutePath: string | undefined
        for (const d of s.decorators) {
          const rm = /\.(?:route|get|post|put|delete|patch)\s*\(\s*(['"])([^'"]*)\1/.exec(d)
          if (rm && !/[<>{}]/.test(rm[2])) staticRoutePath = rm[2]
        }
        const qualifiedName = className ? `${className}.${m[1]}` : m[1]
        fnDefs.push({ name: m[1], qualifiedName, className, params, body: s.children, line: s.line, isRoute, staticRoutePath, decorators: s.decorators })
        collect(s.children)
        continue
      }
      collect(s.children, className)
    }
  }
  collect(tree)
  const summaries = new Map<string, FnSummary>()
  const classInitFields = new Map<string, Map<string, number>>()
  const routeFns = new Set(fnDefs.filter((f) => f.isRoute).map((f) => f.name))
  for (const f of fnDefs) summaries.set(f.qualifiedName, { name: f.qualifiedName, className: f.className, file: filePath, params: f.params, returnsParams: new Set(), returnsInitParams: new Set(), returnsFresh: null, returnsParamSan: new Map(), sinks: [] })

  const hasClassPrefix = (prefix: string): boolean => {
    const pDot = `${prefix}.`
    for (const k of summaries.keys()) if (k.startsWith(pDot)) return true
    if (opts.externals) for (const k of opts.externals.keys()) if (k.startsWith(pDot)) return true
    return false
  }

  // ---- expression evaluation ----
  const parseCache = new Map<string, Node | null>()
  const parse = (text: string): Node | null => {
    if (parseCache.has(text)) return parseCache.get(text)!
    let n: Node | null = null
    try {
      n = parseExpression(text)
    } catch {
      n = { t: 'opaque', names: identsOf(text) }
    }
    parseCache.set(text, n)
    return n
  }

  type SinkSink = (hit: SinkHit, line: number, evidence: string) => void

  const aliasMap = new Map<string, string>()
  /** true for calls on an imported LLM SDK client (model response / prompt construction) */
  const isLlmCall = (full: string, last: string, env: Env): boolean => {
    const sdk = ['openai', 'anthropic', 'genai', 'langchain', 'litellm', 'ollama', 'cohere', 'groq', 'mistralai', 'vertexai'].some((m) => env.has(m) || [...aliasMap.values()].some((v) => v === m || v.startsWith(`${m}.`) || v.startsWith(`google.generativeai`) && m === 'genai'))
    if (!sdk) return false
    if (!/^(?:create|generate_content|generate|invoke|ainvoke|predict|complete|chat|run|stream)$/.test(last)) return false
    return /(chat|completions|messages|responses|models|llm|client|model|chain|agent|anthropic|openai|genai)/i.test(full)
  }
  /** resolves rom .x import y / rom ..pkg import z against opts.moduleName */
  const resolveModuleSpec = (spec: string): string => {
    const lead = /^\.+/.exec(spec)?.[0].length ?? 0
    if (lead === 0) return spec
    const rest = spec.slice(lead)
    const parts = (opts.moduleName ?? '').split('.').filter(Boolean)
    const pkg = opts.isPackageInit ? parts : parts.slice(0, -1)
    const base = pkg.slice(0, Math.max(0, pkg.length - (lead - 1)))
    return [...base, ...(rest ? [rest] : [])].join('.')
  }
  const parsedFrom = new Map<string, string>()
  const canonicalCallName = (full: string): string => {
    if (!full) return full
    const i = full.indexOf('.')
    const head = i < 0 ? full : full.slice(0, i)
    const a = aliasMap.get(head)
    return a ? a + (i < 0 ? '' : full.slice(i)) : full
  }

  function evalNode(n: Node, env: Env, line: number, onSink: SinkSink, ctx: Ctx, evidence: string): Val {
    const ev = (x: Node) => evalNode(x, env, line, onSink, ctx, evidence)
    switch (n.t) {
      case 'str':
        return constVal(n.v)
      case 'num':
        return constVal(n.v)
      case 'const':
        return constVal(n.v)
      case 'name': {
        const v = env.get(n.id)
        if (v) return v
        // the framework request object itself, passed/assigned as a value: everything derived from it is attacker-influenced
        if (n.id === 'request') return { taint: { src: 'request(object)', line, hops: [] }, known: false }
        return unknownVal()
      }
      case 'fstr': {
        const parts = n.parts.map(ev)
        const u = unionVals(parts)
        if (!u.taint && parts.every((p) => p.c !== undefined)) {
          // fold literal + parts (order-insensitive approximation is unsafe; only fold when no literal text)
          if (n.lit.every((l) => l === '') && parts.length === 1) return { ...u, known: true, c: String(parts[0].c), note: 'CONSTANT' }
        }
        return u.taint ? u : { taint: null, known: u.known && !u.weak, note: 'CONSTANT_FSTRING', weak: u.weak, flags: u.flags }
      }
      case 'attr': {
        if (ctx.staticRoutePath !== undefined && /^(?:flask\.)?request\.path$/.test(dotted(n))) return constVal(ctx.staticRoutePath, 'STATIC_ROUTE_PATH')
        const src = directSource(n)
        if (src) return { taint: { src, line, hops: [] }, known: false }
        if (n.obj.t === 'name' && n.obj.id === 'request' && !REQUEST_SOURCE_ATTRS.has(n.name)) return unknownVal()
        const base = ev(n.obj)
        if (base.kv?.has(n.name)) return base.kv.get(n.name)!
        if (base.cls) {
          const clsVal = base.cls
          void clsVal
        }
        const t = taintOf(base)
        if (t) return { taint: { ...t, hops: [...t.hops] }, known: false, san: taintedLeaf(base)?.san }
        return { taint: null, known: base.known && base.taint === null && base.c !== undefined ? false : base.known, note: base.note, weak: unionVals([base]).weak, flags: base.flags }
      }
      case 'sub': {
        const src = directSource(n.obj)
        if (src) return { taint: { src, line, hops: [] }, known: false }
        const base = ev(n.obj)
        if (n.slice) {
          if (typeof base.c === 'string') {
            const startV = n.idx ? ev(n.idx) : null
            const stopV = n.stop ? ev(n.stop) : null
            const stepV = n.step ? ev(n.step) : null
            const startOk = !n.idx || (startV !== null && typeof startV.c === 'number' && Number.isInteger(startV.c))
            const stopOk = !n.stop || (stopV !== null && typeof stopV.c === 'number' && Number.isInteger(stopV.c))
            const stepOk = !n.step || (stepV !== null && typeof stepV.c === 'number' && Number.isInteger(stepV.c) && stepV.c !== 0)
            if (startOk && stopOk && stepOk) {
              const s = base.c
              const len = s.length
              const step = stepV ? (stepV.c as number) : 1
              const clampIdx = (raw: number, def: number, min: number, max: number) => {
                const v = raw < 0 ? raw + len : raw
                return Math.max(min, Math.min(max, v))
              }
              if (step > 0) {
                const start = n.idx ? clampIdx(startV!.c as number, 0, 0, len) : 0
                const stop = n.stop ? clampIdx(stopV!.c as number, len, 0, len) : len
                let out = ''
                for (let k = start; k < stop; k += step) out += s[k]
                return constVal(out)
              } else {
                const start = n.idx ? Math.max(-1, Math.min(len - 1, (startV!.c as number) < 0 ? (startV!.c as number) + len : (startV!.c as number))) : len - 1
                const stop = n.stop ? Math.max(-1, Math.min(len - 1, (stopV!.c as number) < 0 ? (stopV!.c as number) + len : (stopV!.c as number))) : -1
                let out = ''
                for (let k = start; k > stop; k += step) out += s[k]
                return constVal(out)
              }
            }
          }
          if (!taintOf(base) && base.known) return { taint: null, known: true, note: base.note ?? 'CONSTANT_SLICE' }
        }
        if (n.idx && !n.slice) {
          const iv = ev(n.idx)
          if (base.list && typeof iv.c === 'number') {
            const k = iv.c < 0 ? base.list.length + iv.c : iv.c
            if (base.list[k]) return base.list[k]
            return unknownVal()
          }
          if (base.kv && iv.c !== undefined) {
            const e = base.kv.get(String(iv.c))
            if (e) return e
          }
          if (typeof base.c === 'string' && typeof iv.c === 'number') {
            const k = iv.c < 0 ? base.c.length + iv.c : iv.c
            if (k >= 0 && k < base.c.length) return constVal(base.c[k])
          }
        }
        const t = taintOf(base)
        if (t) return { taint: { ...t, hops: [...t.hops] }, known: false, san: taintedLeaf(base)?.san }
        return { taint: null, known: false, weak: unionVals([base]).weak, flags: base.flags }
      }
      case 'list':
      case 'tuple': {
        const elts = n.elts.map(ev)
        return { taint: null, known: elts.every((e) => e.known), list: elts, note: 'LIST' }
      }
      case 'set': {
        return unionVals(n.elts.map(ev))
      }
      case 'dict': {
        const kv = new Map<string, Val>()
        let generic: Val[] = []
        n.keys.forEach((k, i) => {
          const val = ev(n.vals[i])
          const kc = k ? ev(k) : null
          if (kc && kc.c !== undefined) kv.set(String(kc.c), val)
          else generic.push(val)
        })
        const u = generic.length ? unionVals(generic) : null
        return { taint: u?.taint ?? null, known: [...kv.values()].every((v) => v.known) && (!u || u.known), kv, note: 'DICT' }
      }
      case 'un': {
        const v = ev(n.e)
        if (n.op === 'not') return v.c !== undefined ? constVal(!truthy(v.c)) : cleanVal('BOOLEAN')
        if (v.c !== undefined && typeof v.c === 'number') return constVal(n.op === '-' ? -v.c : n.op === '~' ? ~v.c : v.c)
        return v
      }
      case 'bin': {
        const l = ev(n.l)
        const r = ev(n.r)
        const u = unionVals([l, r])
        const c = addConstants(l, r, n.op)
        if (c !== undefined && !u.taint) return constVal(c)
        return u
      }
      case 'bool': {
        const vals = n.vals.map(ev)
        // fold when all operands constant
        if (vals.every((v) => v.c !== undefined)) {
          let res: Val = vals[0]
          for (const v of vals) {
            res = v
            if (n.op === 'and' ? !truthy(v.c as Const) : truthy(v.c as Const)) break
          }
          return res
        }
        return unionVals(vals)
      }
      case 'cmp': {
        const l = ev(n.left)
        const rs = n.rights.map(ev)
        if (l.c !== undefined && rs.every((r) => r.c !== undefined)) {
          let cur: Val = l
          let ok: boolean | undefined = true
          for (let i = 0; i < rs.length; i++) {
            const r = compareConsts(n.ops[i], cur.c as Const, rs[i].c as Const)
            if (r === undefined) {
              ok = undefined
              break
            }
            if (!r) {
              ok = false
              break
            }
            cur = rs[i]
          }
          if (ok !== undefined) return constVal(ok)
        }
        // membership in a tracked constant list / tuple
        if (n.ops.length === 1 && (n.ops[0] === 'in' || n.ops[0] === 'not in') && l.c !== undefined && rs[0].list && rs[0].list.every((e) => e.c !== undefined)) {
          const hit = rs[0].list.some((e) => e.c === l.c)
          return constVal(n.ops[0] === 'in' ? hit : !hit)
        }
        return cleanVal('BOOLEAN')
      }
      case 'tern': {
        const c = ev(n.c)
        if (c.c !== undefined) return truthy(c.c) ? ev(n.a) : ev(n.b)
        return joinVal(ev(n.a), ev(n.b))!
      }
      case 'opaque': {
        const vals = n.names.map((nm) => env.get(nm)).filter((v): v is Val => !!v)
        const u = unionVals(vals)
        return { taint: u.taint, known: false, san: u.san }
      }
      case 'call':
        return evalCall(n, env, line, onSink, ctx, evidence)
    }
  }

  function evalCall(n: Extract<Node, { t: 'call' }>, env: Env, line: number, onSink: SinkSink, ctx: Ctx, evidence: string): Val {
    const full = canonicalCallName(dotted(n.fn))
    const last = n.fn.t === 'attr' ? n.fn.name : n.fn.t === 'name' ? n.fn.id : ''
    const src = directSource(n)
    const args = n.args.map((a) => evalNode(a.e, env, line, onSink, ctx, evidence))
    const kw = new Map<string, Val>()
    n.args.forEach((a, i) => a.name && kw.set(a.name, args[i]))
    const pos: Val[] = n.args.map((a, i) => (a.name || a.star ? null : args[i])).filter((v): v is Val => !!v)
    const recv: Val | null = n.fn.t === 'attr' ? evalNode(n.fn.obj, env, line, onSink, ctx, evidence) : null
    const recvName = n.fn.t === 'attr' && n.fn.obj.t === 'name' ? n.fn.obj.id : null
    // chained call f(x)(y): the inner call must still be evaluated (sinks inside it)
    const calleeVal: Val | null = n.fn.t === 'call' ? evalNode(n.fn, env, line, onSink, ctx, evidence) : null
    const allArgs = unionVals([...args, ...(recv ? [recv] : []), ...(calleeVal ? [calleeVal] : [])])

    // ---- sinks ----
    const hit = (cwe: string, api: string, val: Val, severity: 'HIGH' | 'MEDIUM', lineRuleCovers: boolean) =>
      onSink({ cwe, rule: RULE_IDS[cwe], cweName: CWE_NAMES[cwe], severity, api, val, lineRuleCovers }, line, evidence)

    if (['execute', 'executemany', 'executescript', 'raw'].includes(last) && n.fn.t === 'attr' && pos.length >= 1) hit('CWE-89', full || last, pos[0], 'HIGH', true)
    if (/^(?:os\.system|os\.popen|os\.popen2|os\.popen3|commands\.getoutput|commands\.getstatusoutput|subprocess\.getoutput|subprocess\.getstatusoutput)$/.test(full) && pos[0]) hit('CWE-78', full, pos[0], 'HIGH', full === 'os.system')
    if (/^subprocess\.(?:run|call|Popen|check_output|check_call)$/.test(full) && pos[0]) {
      const shellKw = kw.get('shell')
      if (shellKw && shellKw.c === true) hit('CWE-78', full, pos[0], 'HIGH', true)
      else if (pos[0].list && pos[0].list.length >= 3) {
        const head = pos[0].list[0]
        const flag = pos[0].list[1]
        const alts = (v: Val) => [...(v.c !== undefined ? [v.c] : []), ...(v.calts ?? [])]
        if (alts(head).some((c) => typeof c === 'string' && SHELL_EXES.has(c.toLowerCase())) && alts(flag).some((c) => c === '-c' || c === '/c' || c === '-Command')) {
          const rest = unionVals(pos[0].list.slice(2))
          hit('CWE-78', full, rest, 'HIGH', false)
        }
      }
    }
    if (/^(?:eval|exec|compile|builtins\.eval|builtins\.exec)$/.test(full) && pos[0]) hit('CWE-94', full, pos[0], 'HIGH', full === 'eval' || full === 'exec')
    if (DESER_FULL.has(full) && pos[0]) hit('CWE-502', full, pos[0], 'HIGH', /^pickle\.loads$|^yaml\.load/.test(full))
    if ((full === 'yaml.load' || full === 'yaml.load_all') && pos[0]) {
      const loader = n.args.find((a) => a.name === 'Loader' || a.name === 'loader')
      const loaderName = loader ? dotted(loader.e) : n.args[1] && !n.args[1].name ? dotted(n.args[1].e) : ''
      if (!/(^|\.)(SafeLoader|CSafeLoader|BaseLoader)$/.test(loaderName)) hit('CWE-502', full, pos[0], 'HIGH', true)
    }
    if (FILE_SINK_FULL.has(full) && pos[0]) hit('CWE-22', full, pos[0], 'HIGH', false)
    if (recv && n.fn.t === 'attr' && PATH_METHODS.has(last) && taintOf(recv)) hit('CWE-22', `Path.${last}`, recv, 'HIGH', false)
    if (FILE_SINK_TWO.has(full)) pos.slice(0, 2).forEach((p) => hit('CWE-22', full, p, 'HIGH', false))
    if ((full === 'send_from_directory' || full === 'flask.send_from_directory') && pos[1]) hit('CWE-22', full, pos[1], 'HIGH', false)
    const RESPONSE_CTOR = /^(?:make_response|flask\.make_response|Response|flask\.Response|HttpResponse|django\.http\.HttpResponse)$/.test(full)
    const respBody: Val | null = pos[0] ? (pos[0].list && pos[0].list.length ? pos[0].list[0] : pos[0]) : null
    if (ctx.isRoute && RESPONSE_CTOR && respBody) hit('CWE-79', full, respBody, 'MEDIUM', false)
    if (ctx.isRoute && /^(?:render_template_string|flask\.render_template_string|Markup|markupsafe\.Markup)$/.test(full) && pos[0]) hit('CWE-79', full, pos[0], 'MEDIUM', /render_template_string/.test(full))

    // ---- TP228 additional vulnerability families (sinks + deterministic misuse rules) ----
    {
      const kwFalse = (k: string) => kw.has(k) && kw.get(k)!.c !== undefined && !truthy(kw.get(k)!.c as Const)
      // redirect (CWE-601)
      if (/^(?:flask\.redirect|redirect|werkzeug\.utils\.redirect|django\.shortcuts\.redirect|django\.http\.HttpResponseRedirect|HttpResponseRedirect|bottle\.redirect|fastapi\.responses\.RedirectResponse|starlette\.responses\.RedirectResponse|RedirectResponse)$/.test(full) && pos[0]) hit('CWE-601', full, pos[0], 'MEDIUM', false)
      // SSRF (CWE-918) and certificate validation (CWE-295)
      if (/^(?:requests|httpx)\.(?:get|post|put|delete|head|patch|options)$/.test(full) && pos[0]) hit('CWE-918', full, pos[0], 'HIGH', false)
      if (/^(?:requests|httpx)\.request$/.test(full) && pos[1]) hit('CWE-918', full, pos[1], 'HIGH', false)
      if (/^(?:urllib\.request\.(?:urlopen|Request)|urllib\.urlopen|urllib2\.urlopen)$/.test(full) && pos[0]) hit('CWE-918', full, pos[0], 'HIGH', false)
      if (/^(?:requests|httpx)\.(?:get|post|put|delete|head|patch|options|request)$/.test(full) && kwFalse('verify')) {
        emitPattern(ctx, 'CWE-295', line, full, 'MEDIUM', 'TLS certificate verification explicitly disabled (verify=False): the client will accept any certificate.', evidence)
      }
      if (/^ssl\._create_unverified_context$/.test(full) || (last === 'check_hostname' && false)) emitPattern(ctx, 'CWE-295', line, full, 'MEDIUM', 'ssl._create_unverified_context() disables certificate and hostname verification.', evidence)
      // XPath (CWE-643) / LDAP (CWE-90)
      if (/^(?:lxml\.etree\.XPath|etree\.XPath|elementpath\.Selector)$/.test(full) && pos[0]) hit('CWE-643', full, pos[0], 'HIGH', false)
      if (/^elementpath\.(?:select|iter_select)$/.test(full) && pos[1]) hit('CWE-643', full, pos[1], 'HIGH', false)
      if (n.fn.t === 'attr' && last === 'xpath' && pos[0]) hit('CWE-643', `${full || '.xpath'}`, pos[0], 'HIGH', false)
      if (n.fn.t === 'attr' && last === 'search' && pos.length >= 2 && env.has('ldap3')) hit('CWE-90', full || last, pos[1], 'HIGH', false)
      if (n.fn.t === 'attr' && /^(?:search_s|search_st|search_ext|search_ext_s)$/.test(last) && pos.length >= 3 && env.has('ldap')) hit('CWE-90', full || last, pos[2], 'HIGH', false)
      // XML external entities (CWE-611): only when the parser was explicitly configured to resolve external entities
      if (/^(?:xml\.dom\.minidom\.(?:parseString|parse)|xml\.dom\.pulldom\.(?:parseString|parse)|xml\.sax\.(?:parseString|parse)|lxml\.etree\.(?:fromstring|XML|parse)|etree\.(?:fromstring|XML|parse))$/.test(full) && pos[0]) {
        const parserVal = kw.get('parser') ?? pos[1]
        if (parserVal?.flags?.includes('XML_EXTERNAL_ENTITIES')) hit('CWE-611', full, pos[0], 'HIGH', false)
      }
      if (recv && n.fn.t === 'attr' && /^(?:parse|parseString|feed)$/.test(last) && recv.flags?.includes('XML_EXTERNAL_ENTITIES') && pos[0]) hit('CWE-611', full || last, pos[0], 'HIGH', false)
      // weak hashes (CWE-328) and broken ciphers (CWE-327)
      const WEAK_HASHES = new Set(['md5', 'md4', 'md2', 'sha1', 'sha', 'ripemd', 'ripemd128'])
      if (/^hashlib\.(?:md5|sha1|md4|md2)$/.test(full) && !(kw.has('usedforsecurity') && kw.get('usedforsecurity')!.c === false)) {
        emitPattern(ctx, 'CWE-328', line, full, 'MEDIUM', `${full}() uses a collision-broken hash; do not use it for integrity, signatures or password storage (use SHA-256+/bcrypt/argon2).`, evidence)
      }
      if (full === 'hashlib.new' && pos[0]) {
        const algs = [...(pos[0].c !== undefined ? [pos[0].c] : []), ...(pos[0].calts ?? [])].filter((c): c is string => typeof c === 'string').map((s) => s.toLowerCase())
        if (algs.length && algs.every((a) => WEAK_HASHES.has(a)) && !(kw.has('usedforsecurity') && kw.get('usedforsecurity')!.c === false)) {
          emitPattern(ctx, 'CWE-328', line, full, 'MEDIUM', `hashlib.new(${JSON.stringify(algs[0])}) selects a collision-broken hash algorithm.`, evidence)
        }
      }
      if (/^(?:Crypto|Cryptodome)\.Hash\.(?:MD5|SHA1|MD4|MD2)\.new$/.test(full) || /^(?:MD5|SHA1)\.new$/.test(full)) {
        emitPattern(ctx, 'CWE-328', line, full, 'MEDIUM', `${full}() uses a collision-broken hash.`, evidence)
      }
      if (/^(?:(?:Crypto|Cryptodome)\.Cipher\.)?(?:DES|DES3|ARC4|ARC2|Blowfish)\.new$/.test(full) || /(^|\.)algorithms\.(?:ARC4|TripleDES|Blowfish|IDEA|CAST5|SEED)$/.test(full)) {
        emitPattern(ctx, 'CWE-327', line, full, 'MEDIUM', `${full} is a broken/legacy block or stream cipher.`, evidence)
      }
      if ((last === 'new' && n.args.some((a) => /MODE_ECB$/.test(dotted(a.e)))) || /(^|\.)modes\.ECB$/.test(full)) {
        emitPattern(ctx, 'CWE-327', line, full || last, 'MEDIUM', 'ECB mode leaks plaintext structure and must not be used for data encryption.', evidence)
      }
      // cookies: Secure / HttpOnly (CWE-614 / CWE-1004) and weak-PRNG values (CWE-330)
      if (n.fn.t === 'attr' && last === 'set_cookie') {
        const sec = kw.get('secure')
        const ho = kw.get('httponly')
        if (!sec || (sec.c !== undefined && !truthy(sec.c))) emitPattern(ctx, 'CWE-614', line, 'set_cookie', 'MEDIUM', 'Cookie set without the Secure attribute (secure missing or False): it can be sent over plaintext HTTP.', evidence)
        if (!ho || (ho.c !== undefined && !truthy(ho.c))) emitPattern(ctx, 'CWE-1004', line, 'set_cookie', 'LOW', 'Cookie set without HttpOnly: it is readable by client-side script.', evidence)
        const cv = pos[1] ?? kw.get('value')
        if (cv && unionVals([cv]).weak) emitPattern(ctx, 'CWE-330', line, 'set_cookie', 'MEDIUM', `Cookie value derived from a non-cryptographic PRNG (${unionVals([cv]).weak!.api}); use the secrets module.`, evidence)
      }
      // authentication / signing (CWE-347), debug (CWE-489), temp files (CWE-377)
      if (/^(?:jwt\.decode|jose\.jwt\.decode)$/.test(full)) {
        const opts = kw.get('options')
        const vs = opts?.kv?.get('verify_signature')
        if (kwFalse('verify') || (vs && vs.c !== undefined && !truthy(vs.c))) emitPattern(ctx, 'CWE-347', line, full, 'HIGH', 'JWT decoded with signature verification disabled: tokens are accepted without authentication.', evidence)
        const algs = kw.get('algorithms')
        if (algs?.list?.some((e) => typeof e.c === 'string' && e.c.toLowerCase() === 'none')) emitPattern(ctx, 'CWE-347', line, full, 'HIGH', "JWT algorithm 'none' accepted.", evidence)
      }
      if (n.fn.t === 'attr' && last === 'run' && kw.has('debug') && kw.get('debug')!.c === true && /(^|\.)(app|application|flask_app|server)$/.test(dotted(n.fn.obj))) {
        emitPattern(ctx, 'CWE-489', line, full || 'app.run', 'MEDIUM', 'Application started with debug=True (interactive debugger / verbose errors in production).', evidence)
      }
      if (full === 'tempfile.mktemp') emitPattern(ctx, 'CWE-377', line, full, 'MEDIUM', 'tempfile.mktemp() is race-prone (name returned before the file exists); use mkstemp/NamedTemporaryFile.', evidence)

      // ---- authorization / API security / concurrency / AI security ----
      const taintedSources = (vals: Val[]) => {
        const u = unionVals(vals)
        return taintOf(u) && !taintOf(u)!.src.startsWith('PARAM:') ? u : null
      }
      // IDOR (CWE-639): object looked up by an attacker-supplied key in a handler with no ownership/identity reference
      if (ctx.isRoute && !ctx.routeOwnershipHint && n.fn.t === 'attr' && /^(?:get|get_or_404|first_or_404|find_one|find_by_id|filter_by|get_object_or_404|retrieve)$/.test(last) && /(?:query|objects|collection|Model|repository|repo)\b/i.test(dotted(n.fn.obj) || evidence)) {
        const keyVal = taintedSources([...pos, ...kw.values()])
        if (keyVal) hit('CWE-639', full || last, keyVal, 'MEDIUM', false)
      }
      // mass assignment (CWE-915): attacker-controlled mapping expanded into a model constructor / bulk update
      if (n.args.some((a) => a.star === 2) && (/^[A-Z]/.test(last) || /^(?:update|create|insert_one|update_one|from_dict|bulk_create)$/.test(last))) {
        const sv = taintedSources(n.args.map((a, i) => (a.star === 2 ? args[i] : null)).filter((v): v is Val => !!v))
        if (sv) hit('CWE-915', full || last, sv, 'MEDIUM', false)
      }
      // CORS (CWE-942)
      if (/(^|\.)CORS$/.test(full) || (last === 'add_middleware' && n.args.some((a) => /CORSMiddleware$/.test(dotted(a.e))))) {
        const orig = kw.get('origins') ?? kw.get('allow_origins') ?? kw.get('origin')
        const creds = kw.get('supports_credentials') ?? kw.get('allow_credentials')
        const wildcard = orig && (orig.c === '*' || orig.list?.some((e) => e.c === '*'))
        if (wildcard && creds?.c === true) emitPattern(ctx, 'CWE-942', line, full || last, 'HIGH', "CORS allows every origin ('*') together with credentials: any website can make authenticated cross-origin requests.", evidence)
        else if (wildcard) emitPattern(ctx, 'CWE-942', line, full || last, 'LOW', "CORS allows every origin ('*') (credentials not enabled).", evidence)
      }
      // TOCTOU (CWE-367): check-then-use on the same path variable without a lock / atomic open
      if (/^os\.(?:path\.(?:exists|isfile|isdir|islink|lexists)|access)$/.test(full) && n.args[0]) {
        const cv = rootName(n.args[0].e)
        if (cv) ctx.toctou?.add(cv)
      }
      if (FILE_SINK_FULL.has(full) && n.args[0]) {
        const uv = rootName(n.args[0].e)
        if (uv && ctx.toctou?.has(uv)) emitPattern(ctx, 'CWE-367', line, full, 'MEDIUM', `File path variable '${uv}' is checked (exists/isfile/access) and later used by ${full} without an atomic operation or lock: the file can change between check and use.`, evidence)
      }
      // AI security (CWE-1427): attacker data in the SYSTEM prompt of an LLM call
      if (isLlmCall(full, last, env)) {
        const sysV = kw.get('system') ?? kw.get('system_instruction')
        if (sysV && taintedSources([sysV])) hit('CWE-1427', full || last, sysV, 'MEDIUM', false)
        for (const m of kw.get('messages')?.list ?? []) {
          const role = m.kv?.get('role')
          const content = m.kv?.get('content')
          if (role?.c === 'system' && content && taintedSources([content])) hit('CWE-1427', full || last, content, 'MEDIUM', false)
        }
      }
    }

    // ---- known sanitizers take precedence over body summaries so helpers aren't treated as un-sanitized ----
    const sanEarly = sanitizerFor(full, last)
    if (sanEarly) {
      const u = unionVals(args.length ? args : recv ? [recv] : [])
      if (!u.taint) return { ...u, known: true, note: `SANITIZER:${full}` }
      return { taint: u.taint, known: false, san: new Map([...(u.san ?? []), ...sanEarly]) }
    }

    // ---- interprocedural call into a summarised function or class method ----
    const fnName = full.startsWith('self.') ? full.slice(5) : full
    const clsCandidate = recv?.cls ? `${recv.cls}.${last}` : null
    const localSum = (clsCandidate ? summaries.get(clsCandidate) : undefined) ?? summaries.get(fnName)
    const extSum = !localSum ? ((clsCandidate ? opts.externals?.get(clsCandidate) : undefined) ?? opts.externals?.get(fnName)) : undefined
    const sum = localSum ?? extSum
    if (!sum && full && hasClassPrefix(full)) {
      return { taint: null, known: false, cls: full, ctorArgs: args.map(cloneVal) }
    }
    if (sum && (clsCandidate || extSum || !fnName.includes('.'))) {
      for (const s of sum.sinks) {
        const a = pos[s.paramIndex]
        if (a) {
          const t = taintOf(a)
          if (t) {
            const innerHops = extSum ? [`XFILE:${sum.file}:L${s.line}`, ...s.innerHops] : s.innerHops
            const fullT: Val = { ...a, taint: { ...t, hops: [...t.hops, `CALL:${sum.name}@L${line}`, ...innerHops] } }
            const atLine = extSum ? line : s.line
            const atEvidence = extSum ? evidence : s.evidence
            if (ctx.summary && t.src.startsWith('PARAM:')) onSink({ ...s.hit, val: fullT }, atLine, atEvidence)
            else if (ctx.record) onSink({ ...s.hit, val: fullT, lineRuleCovers: false }, atLine, atEvidence)
          }
        }
      }
      if (sum.returnsFresh) return { taint: { src: sum.returnsFresh.src, line: sum.returnsFresh.line, hops: [`CALL:${sum.name}@L${line}`, ...sum.returnsFresh.hops] }, known: false, san: sum.returnsFreshSan ? new Map(sum.returnsFreshSan) : undefined }
      if (sum.returnsInitParams.size > 0 && recv?.ctorArgs) {
        for (const idx of sum.returnsInitParams) {
          const ca = recv.ctorArgs[idx]
          if (ca) {
            const t = taintOf(ca)
            if (t) return { taint: { ...t, hops: [...t.hops, `CALL:${sum.name}@L${line}`] }, known: false, san: taintedLeaf(ca)?.san ? new Map(taintedLeaf(ca)!.san!) : undefined }
          }
        }
      }
      for (const idx of sum.returnsParams) {
        const a = pos[idx]
        if (a) {
          const t = taintOf(a)
          if (t) {
            const merged = new Map<string, string>([...(taintedLeaf(a)?.san ?? []), ...(sum.returnsParamSan.get(idx) ?? [])])
            return { taint: { ...t, hops: [...t.hops, `CALL:${sum.name}@L${line}`] }, known: false, san: merged.size ? merged : undefined }
          }
        }
      }
      if (sum.returnsConst !== undefined && sum.knownCleanReturn) return constVal(sum.returnsConst, 'INTERPROC_CONST')
      if (sum.knownCleanReturn) return cleanVal('INTERPROC_CLEAN')
      return unknownVal()
    }

    // ---- value semantics ----
    if (src && !recv) return { taint: { src, line, hops: [] }, known: false }
    // AI security: a model response is untrusted data (insecure output handling) - taint it so it is tracked into sinks
    if (isLlmCall(full, last, env)) return { taint: { src: 'LLM output (untrusted model response)', line, hops: [] }, known: false }
    if (/^random\.(?:random|randint|randrange|choice|choices|getrandbits|uniform|normalvariate|gauss|sample|shuffle|betavariate|expovariate|randbytes|triangular|lognormvariate|vonmisesvariate|gammavariate|paretovariate|weibullvariate)$/.test(full)) return { taint: null, known: false, weak: { api: full, line } }
    if (/^(?:lxml\.etree|etree)\.XMLParser$/.test(full) && ((kw.get('resolve_entities')?.c === true) || (kw.get('load_dtd')?.c === true))) return { taint: null, known: false, flags: ['XML_EXTERNAL_ENTITIES'] }
    if (RESPONSE_CTOR && respBody) return { ...cloneVal(respBody), note: 'RESPONSE_BODY' }
    if (n.fn.t === 'name' && NUMERIC_KILL.has(n.fn.id)) return cleanVal(`COERCION:${n.fn.id}`)
    if (n.fn.t === 'name' && n.fn.id === 'str' && pos[0]) return pos[0]
    if (n.fn.t === 'name' && (n.fn.id === 'list' || n.fn.id === 'tuple') && pos.length === 0) return { taint: null, known: true, list: [], note: 'LIST' }
    if (n.fn.t === 'name' && n.fn.id === 'dict' && pos.length === 0 && !n.args.length) return { taint: null, known: true, kv: new Map(), note: 'DICT' }
    if (n.fn.t === 'name' && n.fn.id === 'dict') {
      const kvm = new Map<string, Val>()
      n.args.forEach((a, i) => a.name && kvm.set(a.name, args[i]))
      return { taint: null, known: [...kvm.values()].every((v) => v.known), kv: kvm, note: 'DICT' }
    }
    const san = sanitizerFor(full, last)
    if (san) {
      const u = unionVals(args.length ? args : recv ? [recv] : [])
      if (!u.taint) return { ...u, known: true, note: `SANITIZER:${full}` }
      return { taint: u.taint, known: false, san: new Map([...(u.san ?? []), ...san]) }
    }
    if (recv && BOOL_METHODS.has(last)) {
      if (recv.c !== undefined && typeof recv.c === 'string') {
        const a0 = pos[0]?.c
        if (last === 'startswith' && typeof a0 === 'string') return constVal(recv.c.startsWith(a0))
        if (last === 'endswith' && typeof a0 === 'string') return constVal(recv.c.endsWith(a0))
      }
      return cleanVal('BOOLEAN')
    }
    if (recv && typeof recv.c === 'string' && (last === 'split' || last === 'rsplit' || last === 'splitlines') && pos.every((p) => p.c !== undefined) && pos.length <= 1) {
      const parts = last === 'splitlines' ? recv.c.split(/\r?\n/) : typeof pos[0]?.c === 'string' ? recv.c.split(pos[0].c as string) : recv.c.split(/\s+/)
      if (parts.length <= 64) return { taint: null, known: true, list: parts.map((p) => constVal(p)), note: 'LIST' }
    }
    if ((last === 'resolve' && recv && n.fn.t === 'attr') || /^os\.path\.(?:realpath|abspath|normpath)$/.test(full)) {
      const base = last === 'resolve' ? recv! : unionVals(pos.slice(0, 1))
      const tl = taintedLeaf(base)
      if (tl && tl.taint) return { taint: { ...tl.taint, hops: [...tl.taint.hops] }, known: false, san: tl.san ? new Map(tl.san) : undefined, canon: true }
      return base
    }
    // quote-escaping via str.replace("'", "&apos;"): neutralises quote-breaking in quoted XPath predicates (CWE-643 only)
    if (recv && n.fn.t === 'attr' && last === 'replace' && typeof pos[0]?.c === 'string' && /^['"]$/.test(pos[0].c as string) && pos[1]?.c !== undefined && pos[1].c !== pos[0].c) {
      const rl = taintedLeaf(recv)
      if (rl && rl.taint) return { taint: { ...rl.taint, hops: [...rl.taint.hops] }, known: false, san: new Map([...(rl.san ?? []), ['CWE-643', `str.replace(${JSON.stringify(pos[0].c)}, ...)`]]) }
    }
    // container reads
    if (recv && (recv.list || recv.kv)) {
      if (last === 'get' && recv.kv) {
        const k1 = pos.length >= 2 && pos.slice(0, 2).every((p) => p.c !== undefined) ? `${pos[0].c}\u0000${pos[1].c}` : null
        if (k1 && recv.kv.has(k1)) return recv.kv.get(k1)!
        const k0 = pos[0]?.c !== undefined ? String(pos[0].c) : null
        if (k0 !== null && recv.kv.has(k0)) return recv.kv.get(k0)!
        if (k0 !== null && pos.length <= 2 && !recv.taint) return pos[1] ?? constVal(null)
        const u = unionVals([...recv.kv.values()])
        return { taint: u.taint, known: false }
      }
      if (last === 'getlist' || last === 'values' || last === 'items' || last === 'keys') {
        const u = unionVals([...(recv.kv?.values() ?? []), ...(recv.list ?? [])])
        return { taint: u.taint, known: u.known && !u.taint }
      }
      if (last === 'pop' && recv.list) {
        const idxV = pos[0]
        const idx = idxV ? (typeof idxV.c === 'number' ? idxV.c : null) : recv.list.length - 1
        if (idx !== null) {
          const k = idx < 0 ? recv.list.length + idx : idx
          if (k >= 0 && k < recv.list.length) return recv.list.splice(k, 1)[0]
        }
        const u = unionVals(recv.list)
        recv.list = undefined
        recv.taint = u.taint
        return u
      }
      if (last === 'pop' && recv.kv && pos[0]?.c !== undefined) {
        const e = recv.kv.get(String(pos[0].c))
        if (e) {
          recv.kv.delete(String(pos[0].c))
          return e
        }
      }
    }
    // untracked mapping `.get(key[, default])` on a tainted object (e.g. request.form.get(name)) returns receiver (or default), not key
    if (recv && !recv.list && !recv.kv && taintOf(recv) && n.fn.t === 'attr' && (last === 'get' || last === 'getlist')) {
      const u = unionVals(pos.length >= 2 ? [recv, pos[1]] : [recv])
      if (u.taint) return { taint: u.taint, known: false, san: u.san }
    }
    if (recvName && last === 'setFeature' && n.args[0] && /feature_external_(?:ges|pes)$/.test(dotted(n.args[0].e)) && args[1]?.c === true) {
      const curP = env.get(recvName) ?? unknownVal()
      env.set(recvName, { ...cloneVal(curP), flags: [...new Set([...(curP.flags ?? []), 'XML_EXTERNAL_ENTITIES'])] })
      return cleanVal('MUTATION')
    }
    // container mutations
    if (recvName && env.has(recvName) || (recvName && ['append', 'extend', 'insert', 'add', 'set', 'update', 'put', 'setdefault', 'push', 'appendleft', 'write'].includes(last))) {
      const cur = env.get(recvName!) ?? { taint: null, known: false }
      const mut = (): Val => {
        const c = cloneVal(cur)
        const u = unionVals(pos)
        if (u.taint) c.taint = u.taint
        c.known = false
        return c
      }
      if (last === 'append' || last === 'appendleft') {
        if (cur.list && pos[0]) cur.list.push(pos[0])
        else env.set(recvName!, mut())
        return cleanVal('MUTATION')
      }
      if (last === 'insert' && cur.list && pos[1] && typeof pos[0]?.c === 'number') {
        cur.list.splice(Math.max(0, Math.min(cur.list.length, pos[0].c as number)), 0, pos[1])
        return cleanVal('MUTATION')
      }
      if (last === 'extend') {
        if (cur.list && pos[0]?.list) cur.list.push(...pos[0].list)
        else env.set(recvName!, mut())
        return cleanVal('MUTATION')
      }
      if (['set', 'put', 'setdefault', 'update', 'add', 'push', 'write'].includes(last) && pos.length >= 1) {
        if ((last === 'set' || last === 'put') && pos.length >= 2 && pos.slice(0, -1).every((p) => p.c !== undefined)) {
          const key = pos.slice(0, -1).map((p) => String(p.c)).join('\u0000')
          const kv = cur.kv ?? new Map<string, Val>()
          kv.set(key, pos[pos.length - 1])
          env.set(recvName!, { ...cur, kv, known: false, taint: cur.taint })
        } else if (last === 'update' && pos[0]?.kv && cur.kv) {
          for (const [k, v] of pos[0].kv) cur.kv.set(k, v)
        } else if (last === 'setdefault' && pos[0]?.c !== undefined && cur.kv && pos[1]) {
          if (!cur.kv.has(String(pos[0].c))) cur.kv.set(String(pos[0].c), pos[1])
        } else env.set(recvName!, mut())
        return cleanVal('MUTATION')
      }
      if (['remove', 'clear', 'sort', 'reverse'].includes(last)) {
        if (last === 'clear') {
          if (cur.list) cur.list = []
          if (cur.kv) cur.kv = new Map()
        } else if (last === 'reverse' && cur.list) cur.list.reverse()
        else if (cur.list) {
          const u = unionVals(cur.list)
          cur.list = undefined
          cur.taint = u.taint
        }
        return cleanVal('MUTATION')
      }
    }
    // generic transformers / unknown calls: conservative union of receiver and arguments
    const u = allArgs
    if (u.taint) return { taint: u.taint, known: false, san: u.san, weak: u.weak }
    if (u.weak) return { taint: null, known: false, weak: u.weak }
    // fold common pure string methods on constants
    if (recv && recv.c !== undefined && typeof recv.c === 'string' && pos.every((p) => p.c !== undefined)) {
      const s = recv.c
      if (last === 'upper') return constVal(s.toUpperCase())
      if (last === 'lower') return constVal(s.toLowerCase())
      if (last === 'strip') return constVal(s.trim())
      if (last === 'replace' && typeof pos[0]?.c === 'string' && typeof pos[1]?.c === 'string') return constVal(s.split(pos[0].c).join(pos[1].c))
    }
    const argsKnown = args.every((a) => a.known && !taintOf(a)) && (!recv || (recv.known && !taintOf(recv)))
    const hasInput = args.length > 0 || !!recv
    const external = /^(?:read|readline|readlines|recv|recvfrom|getenv|fetchone|fetchall|fetchmany|urlopen|input|popen|check_output|getoutput|connect|listdir|walk)$/.test(last) || /^(?:os\.environ|requests\.|urllib\.request|socket\.|http\.client|subprocess\.|sqlite3\.)/.test(full)
    return argsKnown && hasInput && !external ? { taint: null, known: true, note: `PURE_CALL:${full || last}` } : { taint: null, known: false }
  }

  // ---- guard analysis (validators recognised by predicate SHAPE) ----
  const ALL_CWES = ['CWE-89', 'CWE-78', 'CWE-94', 'CWE-502', 'CWE-22', 'CWE-79']
  type Fact = { label: string; cwes: string[] }
  const setFact = (out: Map<string, Fact>, v: string, f: Fact) => {
    const e = out.get(v)
    out.set(v, e ? { label: `${e.label} & ${f.label}`, cwes: [...new Set([...e.cwes, ...f.cwes])] } : f)
  }
  function validatedWhen(node: Node, truth: boolean, out: Map<string, Fact>, env: Env) {
    if (node.t === 'bool' || node.t === 'un') {
      const acc = { s: new Map<string, string>(), e: new Map<string, string>(), i: new Map<string, string>() }
      plainLiteralGuards(node, truth, acc)
      for (const [v, q] of acc.s) if (acc.e.get(v) === q && acc.i.get(v) === q) setFact(out, v, { label: `plain-quoted-literal check on ${v}`, cwes: ['CWE-94'] })
    }
    if (node.t === 'un' && node.op === 'not') return validatedWhen(node.e, !truth, out, env)
    if (node.t === 'bool') {
      if (truth && node.op === 'and') node.vals.forEach((v) => validatedWhen(v, true, out, env))
      if (!truth && node.op === 'or') node.vals.forEach((v) => validatedWhen(v, false, out, env))
      return
    }
    // denylist traversal check: `'../' in v` is SAFE when the membership test is FALSE
    if (node.t === 'cmp' && node.ops.length === 1 && (node.ops[0] === 'in' || node.ops[0] === 'not in') && node.left.t === 'str') {
      const v = rootName(node.rights[0])
      const safeWhen = node.ops[0] === 'in' ? false : true
      if (v && truth === safeWhen && node.left.v.includes('..')) setFact(out, v, { label: `traversal denylist ${JSON.stringify(node.left.v)} not in ${v}`, cwes: ['CWE-22'] })
      if (v && truth === safeWhen && /^['"]$/.test(node.left.v)) setFact(out, v, { label: `quote denylist ${JSON.stringify(node.left.v)} not in ${v}`, cwes: ['CWE-643'] })
      return
    }
    if (node.t === 'cmp' && node.ops.length === 1 && (node.ops[0] === 'not in' || node.ops[0] === '!=')) {
      return validatedWhen({ ...node, ops: [node.ops[0] === 'not in' ? 'in' : '=='] }, !truth, out, env)
    }
    if (!truth) return
    if (node.t === 'call') {
      const f = dotted(node.fn)
      const last = node.fn.t === 'attr' ? node.fn.name : ''
      if (/^re\.(match|fullmatch|search)$/.test(f) && node.args.length >= 2) {
        const v = rootName(node.args[1].e)
        if (v) setFact(out, v, { label: `${f}(...)`, cwes: ALL_CWES })
      }
      // canonicalise-then-contain: p = (base / x).resolve(); if not str(p).startswith(str(base)): return  => CWE-22 safe
      if (last === 'startswith' && node.fn.t === 'attr') {
        let recvN: Node = node.fn.obj
        if (recvN.t === 'call' && dotted(recvN.fn) === 'str' && recvN.args[0]) recvN = recvN.args[0].e
        const v = rootName(recvN)
        const cur = v ? env.get(v) : undefined
        if (v && cur && taintedLeaf(cur)?.canon) setFact(out, v, { label: `canonical-path containment check on ${v}`, cwes: ['CWE-22'] })
      }
      if (['isdigit', 'isalnum', 'isalpha', 'isnumeric', 'isdecimal', 'isidentifier'].includes(last) && node.fn.t === 'attr') {
        const v = rootName(node.fn.obj)
        if (v) setFact(out, v, { label: `${v}.${last}()`, cwes: ALL_CWES })
      }
      if (f === 'isinstance' && node.args.length >= 2 && /\b(int|float|bool)\b/.test(dotted(node.args[1].e))) {
        const v = rootName(node.args[0].e)
        if (v) setFact(out, v, { label: 'isinstance(numeric)', cwes: ALL_CWES })
      }
    }
    if (node.t === 'cmp' && node.ops.length === 1) {
      const v = rootName(node.left)
      if (v && node.ops[0] === 'in' && isConstCollection(node.rights[0])) setFact(out, v, { label: `${v} in <allowlist>`, cwes: ALL_CWES })
      if (v && node.ops[0] === '==' && isLiteral(node.rights[0])) setFact(out, v, { label: `${v} == <literal>`, cwes: ALL_CWES })
    }
  }
  /**
   * Sound CWE-94 validator: an early-exit chain proving  is ONE plain quoted string literal
   * (startswith(Q) and endswith(Q) and no Q inside v[1:-1]) - evaluating such a value yields a string, not code.
   * NOTE: this is idiom-specific (documented limitation: not a general code-injection sanitizer).
   */
  function plainLiteralGuards(node: Node, truth: boolean, acc: { s: Map<string, string>; e: Map<string, string>; i: Map<string, string> }) {
    if (node.t === 'un' && node.op === 'not') return plainLiteralGuards(node.e, !truth, acc)
    if (node.t === 'bool') {
      if ((!truth && node.op === 'or') || (truth && node.op === 'and')) node.vals.forEach((x) => plainLiteralGuards(x, truth, acc))
      return
    }
    if (truth && node.t === 'call' && node.fn.t === 'attr' && (node.fn.name === 'startswith' || node.fn.name === 'endswith') && node.args[0]?.e.t === 'str') {
      const v = rootName(node.fn.obj)
      const q = node.args[0].e.v
      if (v && (q === "'" || q === '"')) (node.fn.name === 'startswith' ? acc.s : acc.e).set(v, q)
    }
    if (!truth && node.t === 'cmp' && node.ops.length === 1 && node.ops[0] === 'in' && node.left.t === 'str' && node.rights[0].t === 'sub' && node.rights[0].slice) {
      const v = rootName(node.rights[0].obj)
      if (v) acc.i.set(v, node.left.v)
    }
  }
  const applyFacts = (env: Env, factsIn: Map<string, Fact>) => {
    const facts = new Map(factsIn)
    for (const [v, f] of factsIn) {
      const srcName = parsedFrom.get(v)
      if (srcName && !facts.has(srcName)) facts.set(srcName, { label: f.label + ' (via urlparse)', cwes: ['CWE-601', 'CWE-918'] })
    }
    for (const [v, f] of facts) {
      const cur = env.get(v)
      if (!cur) continue
      const leaf = taintedLeaf(cur)
      if (!leaf) continue
      const c = cloneVal(cur)
      const cl = taintedLeaf(c)!
      cl.san = new Map([...(cl.san ?? []), ...f.cwes.map((cw) => [cw, f.label] as [string, string])])
      env.set(v, c)
    }
  }
  const rootName = (n: Node): string | null => (n.t === 'name' ? n.id : n.t === 'attr' ? rootName(n.obj) : n.t === 'sub' ? rootName(n.obj) : null)
  const isLiteral = (n: Node) => n.t === 'str' || n.t === 'num' || n.t === 'const'
  let allowlistNames = new Set<string>()
  const isConstCollection = (n: Node): boolean => {
    if (n.t === 'name') return allowlistNames.has(n.id)
    if (n.t === 'list' || n.t === 'tuple' || n.t === 'set') return n.elts.every(isLiteral)
    return false
  }

  // ---- execution ----
  interface St { env: Env; terminated: boolean }

  const sinkLinesIn = (nodes: Stmt[], out: Array<{ cwe: string; line: number; text: string }>) => {
    const dummyCtx: Ctx = { record: false, isRoute: true }
    for (const s of nodes) {
      if (!/^(?:def|class)\b/.test(s.text)) {
        const body = s.text.replace(/^(?:if|elif|while|for|with|return|except)\b/, '').replace(/:$/, '')
        try {
          const n = parse(body)
          if (n) evalNode(n, new Map(), s.line, (h, line, evd) => out.push({ cwe: h.cwe, line, text: evd }), dummyCtx, s.text)
          const aug = /^[A-Za-z_][\w.\[\]'"]*\s*(?:=|\+=)\s*([\s\S]+)$/.exec(s.text)
          if (aug) {
            const n2 = parse(aug[1])
            if (n2) evalNode(n2, new Map(), s.line, (h, line, evd) => out.push({ cwe: h.cwe, line, text: evd }), dummyCtx, s.text)
          }
        } catch { /* ignore */ }
      }
      sinkLinesIn(s.children, out)
    }
  }

  const suppressDead = (nodes: Stmt[], reason: string) => {
    const found: Array<{ cwe: string; line: number; text: string }> = []
    sinkLinesIn(nodes, found)
    for (const f of found) {
      // dead-code sinks are evaluated with an empty env, so only taint-independent presence matters here
      result.suppressedSinkLines.add(`${f.cwe}:${f.line}`)
      result.suppressions.push({ rule_id: RULE_IDS[f.cwe], file_path: filePath, line_number: f.line, cwe_id: f.cwe, reason, evidence_line: (srcLines[f.line - 1] || f.text).trim().slice(0, 140) })
    }
  }

  const physicalLine = (line: number, api: string): number => {
    const tok = api.split('.').pop() || ''
    if (!/^\w+$/.test(tok)) return line
    const re = new RegExp(`\\b${tok}\\s*\\(`)
    for (let i = line - 1; i < Math.min(srcLines.length, line + 30); i++) if (re.test(srcLines[i])) return i + 1
    return line
  }

  const emitPattern = (ctx: Ctx, cwe: string, logicalLine: number, api: string, severity: 'HIGH' | 'MEDIUM' | 'LOW', basis: string, evidence: string) => {
    if (!ctx.record) return
    const pl = physicalLine(logicalLine, api)
    if (result.findings.some((f) => f.cwe_id === cwe && f.line_number === pl)) return
    result.findings.push({
      rule_id: RULE_IDS[cwe],
      cwe_id: cwe,
      cwe_name: CWE_NAMES[cwe],
      severity,
      finding_class: 'PATTERN_CANDIDATE',
      line_number: pl,
      evidence_line: (srcLines[pl - 1] || evidence).trim().slice(0, 140),
      source_to_sink_trace: `Deterministic insecure-API usage in ${filePath}:${pl}: ${api}`,
      semantic_basis: basis,
      confidence: 'HIGH'
    })
  }

  const makeSink = (ctx: Ctx): SinkSink => (hit, logicalLine, evidence) => {
    const line = physicalLine(logicalLine, hit.api)
    const t = taintOf(hit.val)
    const cleanProof = !t && hit.val.known
    const san = sanitizedFor(hit.val, hit.cwe)
    const evidenceLine = (srcLines[line - 1] || evidence).trim().slice(0, 140)
    if (t && !san) {
      if (t.src.startsWith('PARAM:') && ctx.summary) {
        const pIdx = ctx.params!.indexOf(t.src.slice(6))
        if (pIdx >= 0 && !ctx.summary.sinks.some((s) => s.paramIndex === pIdx && s.line === line && s.hit.cwe === hit.cwe)) {
          ctx.summary.sinks.push({ paramIndex: pIdx, hit: { cwe: hit.cwe, rule: hit.rule, cweName: hit.cweName, severity: hit.severity, api: hit.api, lineRuleCovers: hit.lineRuleCovers }, line, evidence: evidenceLine, innerHops: t.hops.filter((h) => !h.startsWith('PARAM:')) })
        }
        return
      }
      if (!ctx.record || t.src.startsWith('PARAM:')) return
      if (t.hops.length === 0 && hit.lineRuleCovers) return // same-line source: line-level rules already report it as SAME_LINE_TAINT_SOURCE
      if (result.findings.some((f) => f.cwe_id === hit.cwe && f.line_number === line)) return
      const isInterproc = t.hops.some((h) => h.startsWith('CALL:'))
      const cls: DataflowFinding['finding_class'] = isInterproc ? 'INTERPROCEDURAL_TAINT_CONFIRMED' : 'DATAFLOW_TAINT_CONFIRMED'
      const chain = [...t.hops, `L${line}:${hit.api}`].join(' -> ')
      result.findings.push({
        rule_id: hit.rule,
        cwe_id: hit.cwe,
        cwe_name: hit.cweName,
        severity: hit.severity,
        finding_class: t.hops.length === 0 ? 'DATAFLOW_TAINT_CONFIRMED' : cls,
        line_number: line,
        evidence_line: evidenceLine,
        source_to_sink_trace: `${isInterproc ? 'Interprocedural' : 'Intraprocedural'} Python dataflow confirmed in ${filePath}:${line}: source ${t.src}@L${t.line} -> ${chain}`,
        semantic_basis: isInterproc
          ? 'Block-structured Python dataflow with function summaries proved attacker input crosses a call boundary into this sink; no feasible-path sanitizer/validator kills it.'
          : 'Block-structured Python dataflow (constant-folded path feasibility, tracked containers, sanitizer/validator modelling) proved attacker input reaches this sink.'
      })
      return
    }
    if (ctx.record && (cleanProof || (t && san))) {
      const key = `${hit.cwe}:${line}`
      if (!result.suppressedSinkLines.has(key)) {
        result.suppressedSinkLines.add(key)
        result.suppressions.push({
          rule_id: hit.rule,
          file_path: filePath,
          line_number: line,
          cwe_id: hit.cwe,
          reason: t && san ? `SANITIZED_FOR_${hit.cwe}:${san}` : `DATAFLOW_PROVED_CLEAN:${hit.val.note ?? 'CONSTANT'}`,
          evidence_line: evidenceLine
        })
      }
    }
  }

  const evalText = (text: string, st: St, line: number, ctx: Ctx): Val => {
    const n = parse(text)
    if (!n) return unknownVal()
    return evalNode(n, st.env, line, makeSink(ctx), ctx, text)
  }

  const assignTarget = (target: string, val: Val, st: St, line: number, ctx: Ctx, augment: boolean) => {
    const tgt = target.trim()
    const mName = /^([A-Za-z_]\w*)$/.exec(tgt)
    const withHop = (v: Val, name: string): Val => {
      const c = cloneVal(v)
      if (c.taint) c.taint.hops.push(`L${line}:${name}`)
      return c
    }
    const SENSITIVE_STORE_RE = /sess|cookie|token|secret|passw|pwd|nonce|otp|salt|csrf|auth|apikey|api_key|remember|credential|reset|captcha|\bsid\b|_key|key_/i
    const weakStore = (label: string) => {
      const w = unionVals([val]).weak
      if (w && SENSITIVE_STORE_RE.test(label)) emitPattern(ctx, 'CWE-330', line, w.api, 'MEDIUM', `Value derived from a non-cryptographic PRNG (${w.api}) is stored in a security-sensitive target (${label.slice(0, 40)}); use the secrets module (CSPRNG).`, tgt)
    }
    if (mName) {
      const name = mName[1]
      weakStore(name)
      // configuration / business-parameter rules on plain-name assignments
      if (/^CORS_ALLOW_ALL_ORIGINS$/.test(name) && val.c === true) emitPattern(ctx, 'CWE-942', line, name, 'HIGH', 'CORS_ALLOW_ALL_ORIGINS=True lets any origin read cross-origin responses.', tgt)
      if (/^DEBUG$/.test(name) && val.c === true && /settings|config/i.test(filePath)) emitPattern(ctx, 'CWE-489', line, name, 'MEDIUM', 'DEBUG=True in a settings/config module (verbose errors, debug toolbars) must not reach production.', tgt)
      if (/^(?:SECRET_KEY|JWT_SECRET|JWT_SECRET_KEY|SESSION_SECRET)$/.test(name) && typeof val.c === 'string' && val.c.length > 0 && val.note === 'CONSTANT') emitPattern(ctx, 'CWE-798', line, name, 'HIGH', `${name} is a hard-coded string literal: anyone with the source can forge sessions/tokens (load it from the environment or a secret store).`, tgt.replace(/=.*/, '= [REDACTED]'))
      if (/^(?:price|amount|total|discount|unit_?price|cost|balance|credit|fee)$/i.test(name) && val.taint && val.taint.hops.length === 0 && !val.taint.src.startsWith('PARAM:')) {
        emitPattern(ctx, 'CWE-472', line, name, 'MEDIUM', `Monetary/business parameter '${name}' is taken directly from the request (${val.taint.src}) with no server-side lookup or validation: clients can tamper with assumed-immutable values.`, tgt)
      }
      if (augment) {
        const cur = st.env.get(name)
        const merged = unionVals([cur ?? unknownVal(), val])
        const c = cur?.c !== undefined && val.c !== undefined ? addConstants(cur, val, '+') : undefined
        const nv: Val = { ...merged, c, known: (cur?.known ?? false) && val.known && !merged.taint }
        if (merged.taint) nv.taint = { ...merged.taint, hops: [...merged.taint.hops, `L${line}:${name}`] }
        st.env.set(name, nv)
      } else st.env.set(name, withHop(val, name))
      return
    }
    const mSub = /^([A-Za-z_][\w.]*)\s*\[([\s\S]+)\]$/.exec(tgt)
    if (mSub) {
      const baseDotted = mSub[1]
      const name = baseDotted.split('.')[0]
      const key = evalText(mSub[2], st, line, ctx)
      if (/(^|\.)session$/.test(baseDotted)) {
        makeSink(ctx)({ cwe: 'CWE-501', rule: RULE_IDS['CWE-501'], cweName: CWE_NAMES['CWE-501'], severity: 'MEDIUM', api: 'session[...]', val: unionVals([key, val]), lineRuleCovers: false }, line, tgt)
      }
      weakStore(baseDotted + (typeof key.c === 'string' ? `[${key.c}]` : ''))
      if (/(^|\.)config$/.test(baseDotted) && typeof key.c === 'string') {
        if (key.c === 'WTF_CSRF_ENABLED' && val.c === false) emitPattern(ctx, 'CWE-352', line, 'config', 'MEDIUM', 'CSRF protection is globally disabled (WTF_CSRF_ENABLED=False).', tgt)
        if (key.c === 'SESSION_COOKIE_SECURE' && val.c === false) emitPattern(ctx, 'CWE-614', line, 'config', 'MEDIUM', 'SESSION_COOKIE_SECURE=False: the session cookie is sent over plaintext HTTP.', tgt)
        if (key.c === 'SESSION_COOKIE_HTTPONLY' && val.c === false) emitPattern(ctx, 'CWE-1004', line, 'config', 'LOW', 'SESSION_COOKIE_HTTPONLY=False: the session cookie is readable by script.', tgt)
        if (/^(?:SECRET_KEY|JWT_SECRET_KEY)$/.test(key.c) && typeof val.c === 'string' && val.c.length > 0 && val.note === 'CONSTANT') emitPattern(ctx, 'CWE-798', line, 'config', 'HIGH', `${key.c} is a hard-coded string literal: sessions/tokens can be forged by anyone with the source.`, tgt.replace(/=.*/, '= [REDACTED]'))
        if (key.c === 'DEBUG' && val.c === true) emitPattern(ctx, 'CWE-489', line, 'config', 'MEDIUM', 'DEBUG=True configured in application config.', tgt)
      }
      if (/(^|\.)headers$/.test(baseDotted) && typeof key.c === 'string' && /^access-control-allow-origin$/i.test(key.c) && taintOf(val)) {
        makeSink(ctx)({ cwe: 'CWE-942', rule: RULE_IDS['CWE-942'], cweName: CWE_NAMES['CWE-942'], severity: 'MEDIUM', api: 'Access-Control-Allow-Origin', val, lineRuleCovers: false }, line, tgt)
      }
      if (baseDotted.includes('.')) {
        const rootCur = st.env.get(name)
        const uu = unionVals([rootCur ?? unknownVal(), val])
        if (rootCur && uu.taint) st.env.set(name, { ...rootCur, taint: { ...uu.taint, hops: [...uu.taint.hops, `L${line}:${name}`] }, known: false })
        return
      }
      const cur = st.env.get(name) ?? { taint: null, known: false }
      if (cur.list && typeof key.c === 'number') {
        const k = key.c < 0 ? cur.list.length + key.c : key.c
        if (k >= 0 && k < cur.list.length) cur.list[k] = withHop(val, name)
        else cur.taint = unionVals([cur, val]).taint
      } else if ((cur.kv || (!cur.list && !cur.taint)) && key.c !== undefined) {
        const kv = cur.kv ?? new Map<string, Val>()
        kv.set(String(key.c), withHop(val, name))
        st.env.set(name, { ...cur, kv, known: false })
      } else {
        const u = unionVals([cur, val])
        st.env.set(name, { ...cur, taint: u.taint ? { ...u.taint, hops: [...u.taint.hops, `L${line}:${name}`] } : cur.taint, known: false })
      }
      return
    }
    const mAttr = /^([A-Za-z_]\w*)\s*\.\s*[\w.]+$/.exec(tgt)
    if (mAttr) {
      const attrName = tgt.slice(tgt.lastIndexOf('.') + 1)
      if (attrName === 'secret_key' && typeof val.c === 'string' && val.c.length > 0 && val.note === 'CONSTANT') emitPattern(ctx, 'CWE-798', line, attrName, 'HIGH', 'app.secret_key is a hard-coded string literal: sessions can be forged by anyone with the source.', tgt.replace(/=.*/, '= [REDACTED]'))
      if (attrName === 'debug' && val.c === true && /(^|\.)(app|application)\./.test(tgt)) emitPattern(ctx, 'CWE-489', line, attrName, 'MEDIUM', 'app.debug=True enables the interactive debugger.', tgt)
      if (mAttr[1] === 'self' && ctx.className) {
        const curSelf = cloneVal(st.env.get('self') ?? { taint: null, known: false, cls: ctx.className })
        const kv = curSelf.kv ?? new Map<string, Val>()
        kv.set(attrName, withHop(val, `self.${attrName}`))
        curSelf.kv = kv
        st.env.set('self', curSelf)
        const vt = taintOf(val)
        if (ctx.summary && ctx.params && vt?.src.startsWith('PARAM:')) {
          const pIdx = ctx.params.indexOf(vt.src.slice(6))
          if (pIdx >= 0) {
            let fields = classInitFields.get(ctx.className)
            if (!fields) {
              fields = new Map()
              classInitFields.set(ctx.className, fields)
            }
            fields.set(attrName, pIdx)
            ctx.summary.initFields ??= new Map()
            ctx.summary.initFields.set(attrName, pIdx)
          }
        }
        return
      }
      const cur = st.env.get(mAttr[1]) ?? { taint: null, known: false }
      const u = unionVals([cur, val])
      if (u.taint) st.env.set(mAttr[1], { ...cur, taint: { ...u.taint, hops: [...u.taint.hops, `L${line}:${mAttr[1]}`] }, known: false })
      return
    }
    // tuple targets
    const parts = splitTopLevel(tgt.replace(/^\(|\)$/g, '').replace(/^\[|\]$/g, ''))
    if (parts.length > 1) {
      parts.forEach((p, i) => {
        const clean = p.replace(/^\*/, '').trim()
        if (val.list && val.list[i] && !p.startsWith('*')) assignTarget(clean, val.list[i], st, line, ctx, false)
        else assignTarget(clean, { taint: taintOf(val), known: val.known && !taintOf(val), san: taintedLeaf(val)?.san }, st, line, ctx, false)
      })
    }
  }

  const mergeBranches = (a: St, b: St): St => {
    if (a.terminated && !b.terminated) return b
    if (b.terminated && !a.terminated) return a
    return { env: joinEnv(a.env, b.env), terminated: a.terminated && b.terminated }
  }

  const caseMatches = (pattern: string, subject: Val): boolean | undefined => {
    const pat = pattern.replace(/\s+if\s+[\s\S]*$/, '').trim()
    const alts = splitTopLevel(pat, '|')
    let allKnown = subject.c !== undefined
    for (const alt of alts) {
      const a = alt.trim()
      if (a === '_') return true
      if (/^[A-Za-z_]\w*$/.test(a) && !['True', 'False', 'None'].includes(a)) return true // capture pattern matches everything
      const n = parse(a)
      if (n && (n.t === 'str' || n.t === 'num' || n.t === 'const') && subject.c !== undefined) {
        const lit = n.t === 'str' ? n.v : n.t === 'num' ? n.v : n.v
        if (lit === subject.c) return true
      } else allKnown = false
    }
    return allKnown ? false : undefined
  }

  function execBlock(nodes: Stmt[], st: St, ctx: Ctx): St {
    let cur = st
    for (let i = 0; i < nodes.length; i++) {
      const s = nodes[i]
      if (cur.terminated) {
        // statements after return/raise are unreachable
        if (ctx.record) suppressDead([s], 'UNREACHABLE_AFTER_TERMINATOR')
        continue
      }
      // --- try / except / else / finally chain ---
      if (/^try\s*:$/.test(s.text)) {
        const handlers: Stmt[] = []
        let elseB: Stmt | null = null
        let finB: Stmt | null = null
        while (i + 1 < nodes.length && /^(except\b|else\s*:|finally\s*:)/.test(nodes[i + 1].text)) {
          const nx = nodes[++i]
          if (nx.text.startsWith('except')) handlers.push(nx)
          else if (nx.text.startsWith('else')) elseB = nx
          else finB = nx
        }
        const body = execBlock(s.children, { env: cloneEnv(cur.env), terminated: false }, ctx)
        let after: St = elseB && !body.terminated ? execBlock(elseB.children, body, ctx) : body
        const exceptStart = joinEnv(cur.env, body.env)
        for (const h of handlers) {
          const hs: St = { env: cloneEnv(exceptStart), terminated: false }
          const asM = /\bas\s+([A-Za-z_]\w*)\s*:$/.exec(h.text)
          if (asM) hs.env.set(asM[1], unknownVal())
          const hr = execBlock(h.children, hs, ctx)
          after = mergeBranches(after, hr)
        }
        cur = after
        if (finB) cur = execBlock(finB.children, { env: cur.env, terminated: false }, ctx).terminated ? { ...cur, terminated: true } : { env: execBlock(finB.children, { env: cloneEnv(cur.env), terminated: false }, ctx).env, terminated: cur.terminated }
        continue
      }
      // --- if / elif / else ---
      if (/^if\b/.test(s.text) && s.text.endsWith(':')) {
        const chain: Array<{ cond: string | null; body: Stmt[]; line: number }> = [{ cond: s.text.slice(2, -1).trim(), body: s.children, line: s.line }]
        while (i + 1 < nodes.length && /^(elif\b|else\s*:)/.test(nodes[i + 1].text)) {
          const nx = nodes[++i]
          chain.push(nx.text.startsWith('elif') ? { cond: nx.text.slice(4, -1).trim(), body: nx.children, line: nx.line } : { cond: null, body: nx.children, line: nx.line })
        }
        cur = execIf(chain, cur, ctx)
        continue
      }
      if (/^match\b/.test(s.text) && s.text.endsWith(':')) {
        const subject = evalText(s.text.slice(5, -1).trim(), cur, s.line, ctx)
        let result_: St | null = null
        let remainingEnv = cloneEnv(cur.env)
        let decided = false
        for (const cs of s.children) {
          if (!/^case\b/.test(cs.text)) continue
          const m = caseMatches(cs.text.slice(4, -1).trim(), subject)
          if (m === false) {
            if (ctx.record) suppressDead(cs.children, 'DEAD_MATCH_CASE_UNREACHABLE_SINK')
            continue
          }
          const bodySt = execBlock(cs.children, { env: cloneEnv(cur.env), terminated: false }, ctx)
          result_ = result_ ? mergeBranches(result_, bodySt) : bodySt
          if (m === true && subject.c !== undefined) {
            decided = true
            break
          }
          if (m === true) {
            decided = true
            break
          }
        }
        if (!decided) result_ = result_ ? mergeBranches(result_, { env: remainingEnv, terminated: false }) : { env: remainingEnv, terminated: false }
        cur = result_ ?? cur
        continue
      }
      if (/^(?:for|async\s+for)\b/.test(s.text) && s.text.endsWith(':')) {
        const m = /^(?:async\s+)?for\s+([\s\S]+?)\s+in\s+([\s\S]+):$/.exec(s.text)
        const bodyEnv = cloneEnv(cur.env)
        if (m) {
          const iter = evalText(m[2], cur, s.line, ctx)
          const iterTaint = taintOf(iter)
          const itemVal: Val = iterTaint ? { taint: { ...iterTaint, hops: [...iterTaint.hops] }, known: false } : unknownVal()
          const tmp: St = { env: bodyEnv, terminated: false }
          assignTarget(m[1], itemVal, tmp, s.line, ctx, false)
        }
        const br = execBlock(s.children, { env: bodyEnv, terminated: false }, ctx)
        cur = { env: joinEnv(cur.env, br.env), terminated: false }
        if (i + 1 < nodes.length && /^else\s*:$/.test(nodes[i + 1].text)) {
          i++
          cur = execBlock(nodes[i].children, cur, ctx)
        }
        continue
      }
      if (/^while\b/.test(s.text) && s.text.endsWith(':')) {
        const c = evalText(s.text.slice(5, -1).trim(), cur, s.line, ctx)
        if (c.c !== undefined && !truthy(c.c)) {
          if (ctx.record) suppressDead(s.children, 'DEAD_LOOP_UNREACHABLE_SINK')
        } else {
          const br = execBlock(s.children, { env: cloneEnv(cur.env), terminated: false }, ctx)
          cur = { env: joinEnv(cur.env, br.env), terminated: false }
        }
        continue
      }
      if (/^(?:async\s+)?with\b/.test(s.text) && s.text.endsWith(':')) {
        const body = s.text.replace(/^(?:async\s+)?with\s+/, '').slice(0, -1)
        const m = /^([\s\S]+?)\s+as\s+([A-Za-z_]\w*)$/.exec(body)
        const exprText = m ? m[1] : body
        const v = evalText(exprText, cur, s.line, ctx)
        if (m) cur.env.set(m[2], { taint: taintOf(v) ? { ...taintOf(v)!, hops: [...taintOf(v)!.hops, `L${s.line}:${m[2]}`] } : null, known: false })
        cur = execBlock(s.children, cur, ctx)
        continue
      }
      if (/^(?:async\s+)?def\b/.test(s.text) || /^class\b/.test(s.text)) {
        // bodies are analysed separately (defs) / module-level class bodies are not executed
        continue
      }
      if (/^(?:else|elif|except|finally|case)\b/.test(s.text)) continue
      // --- simple statements ---
      cur = execSimple(s, cur, ctx)
    }
    return cur
  }

  function execIf(chain: Array<{ cond: string | null; body: Stmt[]; line: number }>, st: St, ctx: Ctx): St {
    if (chain.length === 0) return st
    const [head, ...rest] = chain
    if (head.cond === null) return execBlock(head.body, st, ctx)
    const condVal = evalText(head.cond, st, head.line, ctx)
    const condNode = parse(head.cond)
    if (condVal.c !== undefined) {
      if (truthy(condVal.c)) {
        if (ctx.record && rest.length) for (const r of rest) suppressDead(r.body, 'DEAD_BRANCH_UNREACHABLE_SINK')
        return execBlock(head.body, st, ctx)
      }
      if (ctx.record) suppressDead(head.body, 'DEAD_BRANCH_UNREACHABLE_SINK')
      return execIf(rest, st, ctx)
    }
    const thenEnv = cloneEnv(st.env)
    const elseEnv = cloneEnv(st.env)
    if (condNode) {
      const vt = new Map<string, Fact>()
      const vf = new Map<string, Fact>()
      validatedWhen(condNode, true, vt, st.env)
      validatedWhen(condNode, false, vf, st.env)
      applyFacts(thenEnv, vt)
      applyFacts(elseEnv, vf)
    }
    const thenRes = execBlock(head.body, { env: thenEnv, terminated: false }, ctx)
    const elseRes = rest.length ? execIf(rest, { env: elseEnv, terminated: false }, ctx) : { env: elseEnv, terminated: false }
    return mergeBranches(thenRes, elseRes)
  }

  function execSimple(s: Stmt, st: St, ctx: Ctx): St {
    const text = s.text
    const line = s.line
    const imp = /^import\s+([\s\S]+)$/.exec(text)
    if (imp) {
      for (const part of splitTopLevel(imp[1])) {
        const m = /^\s*([\w.]+)(?:\s+as\s+(\w+))?\s*$/.exec(part)
        if (m) {
          st.env.set(m[2] || m[1].split('.')[0], { taint: null, known: true, note: 'MODULE' })
          if (m[2]) aliasMap.set(m[2], m[1])
        }
      }
      return st
    }
    const fimp = /^from\s+(\.*[\w.]*)\s+import\s+([\s\S]+)$/.exec(text)
    if (fimp) {
      for (const part of splitTopLevel(fimp[2].replace(/[()]/g, ''))) {
        const m = /^\s*(\w+)(?:\s+as\s+(\w+))?\s*$/.exec(part)
        if (m) aliasMap.set(m[2] || m[1], `${resolveModuleSpec(fimp[1])}.${m[1]}`)
        if (m && m[1] !== 'request') st.env.set(m[2] || m[1], { taint: null, known: true, note: 'IMPORTED_SYMBOL' })
      }
      return st
    }
    if (/^(?:pass|global|nonlocal|del|break|continue|assert)\b/.test(text)) {
      if (/^assert\b/.test(text)) evalText(text.slice(6), st, line, ctx)
      return st
    }
    if (/^raise\b/.test(text)) {
      const e = text.replace(/^raise\s*/, '')
      if (e) evalText(e, st, line, ctx)
      return { env: st.env, terminated: true }
    }
    if (/^return\b/.test(text)) {
      const e = text.replace(/^return\s*/, '')
      if (e) {
        const v = evalText(e, st, line, ctx)
        const t = taintOf(v)
        if (ctx.summary && ctx.params) {
          ctx.summary.hasReturn = true
          if (t) {
            ctx.summary.knownCleanReturn = false
            ctx.summary.returnsConst = undefined
            if (t.src.startsWith('PARAM:')) {
              const idx = ctx.params.indexOf(t.src.slice(6))
              if (idx >= 0) {
                ctx.summary.returnsParams.add(idx)
                const sv = taintedLeaf(v)?.san
                const prev = ctx.summary.returnsParamSan.get(idx)
                if (sv) ctx.summary.returnsParamSan.set(idx, prev ? new Map([...prev].filter(([k]) => sv.has(k))) : new Map(sv))
                else ctx.summary.returnsParamSan.delete(idx)
              }
            } else if (t.src.startsWith('INIT_PARAM:')) {
              const idx = Number(t.src.slice(11))
              if (Number.isFinite(idx)) ctx.summary.returnsInitParams.add(idx)
            } else {
              ctx.summary.returnsFresh = t
              ctx.summary.returnsFreshSan = taintedLeaf(v)?.san ? new Map(taintedLeaf(v)!.san!) : undefined
            }
          } else if (v.known && v.c !== undefined) {
            if (ctx.summary.knownCleanReturn === undefined) {
              ctx.summary.returnsConst = v.c
              ctx.summary.knownCleanReturn = true
            } else if (ctx.summary.returnsConst !== v.c) {
              ctx.summary.returnsConst = undefined
            }
          } else if (v.known) {
            if (ctx.summary.knownCleanReturn === undefined) ctx.summary.knownCleanReturn = true
            ctx.summary.returnsConst = undefined
          } else {
            ctx.summary.knownCleanReturn = false
            ctx.summary.returnsConst = undefined
          }
        }
        const viaRoute = !!t && t.hops.some((h) => routeFns.has(h.replace(/^CALL:/, '').replace(/@L\d+$/, '')))
        if (ctx.isRoute && t && !viaRoute && !sanitizedFor(v, 'CWE-79') && !(t.src.startsWith('PARAM:'))) {
          // route handler returns attacker-influenced data as the HTTP response body
          makeSink(ctx)({ cwe: 'CWE-79', rule: RULE_IDS['CWE-79'], cweName: CWE_NAMES['CWE-79'], severity: 'MEDIUM', api: 'return(response body)', val: v, lineRuleCovers: false }, line, text)
        } else if (ctx.isRoute && t && !viaRoute && sanitizedFor(v, 'CWE-79')) {
          makeSink(ctx)({ cwe: 'CWE-79', rule: RULE_IDS['CWE-79'], cweName: CWE_NAMES['CWE-79'], severity: 'MEDIUM', api: 'return(response body)', val: v, lineRuleCovers: false }, line, text)
        }
      }
      return { env: st.env, terminated: true }
    }
    // augmented assignment
    const aug = /^([A-Za-z_][\w.]*(?:\s*\[[^\]]+\])?)\s*(\+|-|\*|\/|%|\/\/|\|)=\s*([\s\S]+)$/.exec(text)
    if (aug) {
      const v = evalText(aug[3], st, line, ctx)
      assignTarget(aug[1], v, st, line, ctx, true)
      return st
    }
    // assignment (possibly chained: a = b = expr)
    const asg = splitAssignment(text)
    if (asg) {
      const v = evalText(asg.value, st, line, ctx)
      for (const t of asg.targets) assignTarget(t, v, st, line, ctx, false)
      if (asg.targets.length === 1 && /^[A-Za-z_]\w*$/.test(asg.targets[0])) {
        const pn = parse(asg.value)
        if (pn && pn.t === 'call' && /(^|\.)(?:urlparse|urlsplit)$/.test(dotted(pn.fn)) && pn.args[0]) {
          const srcName = rootName(pn.args[0].e)
          if (srcName) parsedFrom.set(asg.targets[0], srcName)
        }
      }
      if (asg.targets.length === 1 && /^[A-Za-z_]\w*$/.test(asg.targets[0])) {
        const nm = asg.targets[0]
        const node = parse(asg.value)
        if (node && (node.t === 'list' || node.t === 'tuple' || node.t === 'set') && node.elts.every(isLiteral)) allowlistNames.add(nm)
        else allowlistNames.delete(nm)
      }
      return st
    }
    // expression statement (call, await, bare expr)
    evalText(text, st, line, ctx)
    return st
  }

  // ---- analysis passes ----
  const baseCtx = (isRoute: boolean, record: boolean): Ctx => ({ record, isRoute })

  const collectText = (nodes: Stmt[]): string => nodes.map((s) => `${s.text}\n${collectText(s.children)}`).join('')

  /**
   * Route-level policy checks (authentication, CSRF, authorization context). These are structural/heuristic and are
   * reported as PATTERN_CANDIDATE with the exact evidence they rest on; application-wide middleware is NOT analyzed.
   */
  const routePolicyChecks = (f: FnDef) => {
    if (!f.isRoute) return
    const text = collectText(f.body)
    const decos = f.decorators.join(' ')
    const ctx: Ctx = { record: true, isRoute: true }
    const hasAuthDeco = /login_required|jwt_required|auth_required|requires_auth|permission_required|token_required|roles?_required|admin_required|authenticated|require_login|login_manager|@(?:\w+\.)?(?:auth|login)\b|Depends\(\s*(?:get_current_user|auth|verify)/i.test(decos)
    const hasAuthBody = /current_user|request\.user\b|g\.user\b|verify_jwt|jwt\.decode|decode_token|abort\(\s*40[13]\b|Unauthorized|Forbidden|check_auth|authenticate\(|is_authenticated|has_permission|session\[['"](?:user|uid|user_id|logged)/i.test(text)
    const globalAuth = /before_request|before_app_request|authentication_classes|AuthMiddleware|add_middleware|@app\.middleware/.test(content)
    const routePath = (/\.(?:route|get|post|put|delete|patch)\s*\(\s*['"]([^'"]*)['"]/.exec(decos) || [])[1] || ''
    const methodsTxt = (/methods\s*=\s*\[([^\]]*)\]/.exec(decos) || [])[1] || (/\.(post|put|delete|patch)\s*\(/i.exec(decos) || [])[1] || ''
    const mutatingMethod = /POST|PUT|DELETE|PATCH/i.test(methodsTxt)
    const adminLike = /admin|internal|manage|backoffice|superuser|debug|config|export|dashboard/i.test(routePath)
    const exempt = /login|signin|sign-in|register|signup|reset|forgot|health|ping|static|public|webhook|callback|oauth|token\b|metrics|favicon/i.test(routePath)
    const writes = /\.commit\(|\.delete\(|os\.(?:remove|unlink|rmdir)|shutil\.rmtree|\b(?:INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|DROP\s+TABLE)\b/i.test(text)
    if (!hasAuthDeco && !hasAuthBody && !exempt && (adminLike || writes)) {
      emitPattern(ctx, 'CWE-306', f.line, f.name, globalAuth ? 'LOW' : 'MEDIUM', `Route handler ${f.name}${routePath ? ` (${routePath})` : ''} performs a ${adminLike ? 'privileged/administrative' : 'state-changing'} operation but no authentication decorator or in-handler authentication check was found${globalAuth ? ' (an application-wide before_request/middleware exists and was NOT analyzed)' : ''}.`, f.name)
    }
    if (/csrf_exempt|csrf\.exempt/.test(decos) && (mutatingMethod || writes)) {
      emitPattern(ctx, 'CWE-352', f.line, f.name, 'MEDIUM', `State-changing route ${f.name} is explicitly exempted from CSRF protection (csrf_exempt).`, f.name)
    }
  }

  // Module-level definitions (constants, allowlists, imports) are visible inside functions as globals.
  allowlistNames = new Set()
  const moduleEnv = execBlock(tree, { env: new Map(), terminated: false }, { record: false, isRoute: false }).env
  const moduleAllowlists = new Set(allowlistNames)
  const freshEnv = (): Env => cloneEnv(moduleEnv)

  // Pass 1: function & class-method summaries (fixed point, params carry PARAM markers)
  for (let pass = 0; pass < 3; pass++) {
    for (const f of fnDefs) {
      const sum = summaries.get(f.qualifiedName)!
      sum.returnsConst = undefined
      sum.knownCleanReturn = undefined
      sum.hasReturn = false
      const env: Env = freshEnv()
      f.params.forEach((p) => env.set(p, { taint: { src: `PARAM:${p}`, line: f.line, hops: [`PARAM:${p}`] }, known: false }))
      if (f.className) {
        const selfKv = new Map<string, Val>()
        const fields = classInitFields.get(f.className)
        if (fields) {
          for (const [fld, pIdx] of fields) {
            selfKv.set(fld, { taint: { src: `INIT_PARAM:${pIdx}`, line: f.line, hops: [`PARAM:__init__`, `L${f.line}:self.${fld}`] }, known: false })
          }
        }
        env.set('self', { taint: null, known: false, cls: f.className, kv: selfKv })
      }
      allowlistNames = new Set(moduleAllowlists)
      execBlock(f.body, { env, terminated: false }, { record: false, summary: sum, className: f.className, params: f.params, isRoute: f.isRoute, staticRoutePath: f.staticRoutePath })
    }
  }
  // Pass 2: module level, then each function body with unknown (untainted) parameters
  allowlistNames = new Set()
  execBlock(tree, { env: new Map(), terminated: false }, baseCtx(false, true))
  for (const f of fnDefs) {
    const env: Env = freshEnv()
    const isLlmTool = f.decorators.some((d) => /@(?:\w+\.)?(?:tool|function_tool|mcp_tool)\b|\.tool\s*\(/.test(d))
    f.params.forEach((p) => env.set(p, isLlmTool ? { taint: { src: 'LLM tool argument (model-controlled)', line: f.line, hops: [] }, known: false } : p === 'request' ? { taint: { src: 'request(object)', line: f.line, hops: [] }, known: false } : unknownVal()))
    if (f.className) {
      env.set('self', { taint: null, known: false, cls: f.className, kv: new Map() })
    }
    allowlistNames = new Set(moduleAllowlists)
    routePolicyChecks(f)
    const bodyText = collectText(f.body)
    execBlock(f.body, { env, terminated: false }, {
      ...baseCtx(f.isRoute, true),
      className: f.className,
      staticRoutePath: f.staticRoutePath,
      routeOwnershipHint: /current_user|request\.user\b|g\.user\b|user_id|owner|session\[|\.user\b|abort\(\s*40[13]\b/.test(bodyText),
      toctou: new Set<string>()
    })
  }
  result.exportedSummaries = summaries
  return result
}

// ---------------------------------------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------------------------------------
function splitTopLevel(text: string, sep = ','): string[] {
  const parts: string[] = []
  let depth = 0
  let quote: string | null = null
  let cur = ''
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      cur += c
      if (c === '\\') {
        cur += text[i + 1] ?? ''
        i++
      } else if (c === quote) quote = null
      continue
    }
    if (c === '"' || c === "'") {
      quote = c
      cur += c
      continue
    }
    if ('([{'.includes(c)) depth++
    if (')]}'.includes(c)) depth--
    if (c === sep && depth === 0) {
      parts.push(cur)
      cur = ''
      continue
    }
    cur += c
  }
  if (cur.trim()) parts.push(cur)
  return parts
}

/** Splits `a = b = expr` / `x[k] = expr` at top-level single '=' (never ==, <=, >=, !=, :=, keyword args). */
function splitAssignment(text: string): { targets: string[]; value: string } | null {
  const idxs: number[] = []
  let depth = 0
  let quote: string | null = null
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = null
      continue
    }
    if (c === '"' || c === "'") quote = c
    else if ('([{'.includes(c)) depth++
    else if (')]}'.includes(c)) depth--
    else if (c === '=' && depth === 0) {
      const prev = text[i - 1]
      const next = text[i + 1]
      if (next === '=' || prev === '=' || prev === '!' || prev === '<' || prev === '>' || prev === ':') continue
      idxs.push(i)
    }
  }
  if (!idxs.length) return null
  const targets: string[] = []
  let start = 0
  for (const ix of idxs) {
    targets.push(text.slice(start, ix).trim())
    start = ix + 1
  }
  const value = text.slice(start).trim()
  if (!value || targets.some((t) => !t || /\s(?:in|and|or|not)\s/.test(t))) return null
  return { targets, value }
}

// ---------------------------------------------------------------------------------------------------------
// Cross-file (whole-project) Python taint analysis (TP228-P1-06)
// ---------------------------------------------------------------------------------------------------------
export interface PythonProjectFile {
  path: string
  content: string
}

export interface CrossFileAnalysis {
  /** per-file findings whose proof crosses a module boundary (trace contains XFILE hops) */
  findings: Map<string, DataflowFinding[]>
  pythonFilesConsidered: number
  participants: number
  rounds: number
  exportedFunctions: number
  skippedReason: string | null
}

function moduleMeta(p: string): { primary: string; names: string[]; isInit: boolean } {
  let rel = p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\.py$/i, '')
  const isInit = /(^|\/)__init__$/.test(rel)
  if (isInit) rel = rel.replace(/\/?__init__$/, '')
  const segs = rel.split('/').filter(Boolean)
  const names: string[] = []
  for (let i = 0; i < segs.length; i++) names.push(segs.slice(i).join('.'))
  return { primary: segs.join('.'), names, isInit }
}

/**
 * Builds whole-project Python exported function & class-method summaries across modules so single-file
 * `analyzePythonDataflow()` callers resolve cross-module functions, classes, and constructor field flows cleanly.
 */
export function buildPythonProjectExternals(files: PythonProjectFile[], options: { rounds?: number } = {}): Map<string, FnSummary> {
  const py = files.filter((f) => /\.py$/i.test(f.path))
  if (py.length === 0) return new Map()
  const meta = new Map(py.map((f) => [f.path, moduleMeta(f.path)]))
  const nameCount = new Map<string, number>()
  for (const m of meta.values()) for (const nm of new Set(m.names)) nameCount.set(nm, (nameCount.get(nm) ?? 0) + 1)
  const projectNames = new Set([...nameCount.entries()].filter(([, c]) => c === 1).map(([n]) => n))
  const rounds = options.rounds ?? 2
  let externals = new Map<string, FnSummary>()
  for (let r = 0; r < rounds; r++) {
    const next = new Map<string, FnSummary>()
    for (const f of py) {
      const m = meta.get(f.path)!
      const res = analyzePythonDataflow(f.path, f.content, { moduleName: m.primary, isPackageInit: m.isInit, externals })
      for (const [fn, sum] of res.exportedSummaries) {
        for (const nm of m.names) if (projectNames.has(nm)) next.set(`${nm}.${fn}`, sum)
      }
    }
    externals = next
  }
  return externals
}

/**
 * Runs the Python abstract interpreter over a whole project: function summaries of every module are exported and made
 * visible to every importer (absolute and relative imports, aliases), iterated so call chains of depth > 1 resolve.
 * Only findings whose proof crosses a file boundary are returned (single-file findings come from per-file analysis).
 *
 * Honest limits: top-level functions only (no class-method dispatch), no dynamic imports/getattr, no framework
 * dependency injection, summaries are context-insensitive.
 */
export function analyzePythonProject(files: PythonProjectFile[], options: { rounds?: number; maxParticipants?: number } = {}): CrossFileAnalysis {
  const py = files.filter((f) => /\.py$/i.test(f.path))
  const out: CrossFileAnalysis = { findings: new Map(), pythonFilesConsidered: py.length, participants: 0, rounds: 0, exportedFunctions: 0, skippedReason: null }
  if (py.length < 2) {
    out.skippedReason = 'FEWER_THAN_TWO_PYTHON_FILES'
    return out
  }
  const meta = new Map(py.map((f) => [f.path, moduleMeta(f.path)]))
  const nameCount = new Map<string, number>()
  for (const m of meta.values()) for (const nm of new Set(m.names)) nameCount.set(nm, (nameCount.get(nm) ?? 0) + 1)
  const projectNames = new Set([...nameCount.entries()].filter(([, c]) => c === 1).map(([n]) => n))

  // participants: files that import a project module, or are imported by one
  const importRe = /^\s*(?:from\s+(\.*[\w.]*)\s+import\s+([\w, ()*]+)|import\s+([\w., ]+))/gm
  const importedModules = new Set<string>()
  const importers = new Set<string>()
  for (const f of py) {
    const m = meta.get(f.path)!
    importRe.lastIndex = 0
    let mm: RegExpExecArray | null
    while ((mm = importRe.exec(f.content)) !== null) {
      const specs: string[] = []
      if (mm[1] !== undefined) {
        const lead = /^\.+/.exec(mm[1])?.[0].length ?? 0
        const rest = mm[1].slice(lead)
        let resolved = rest
        if (lead > 0) {
          const parts = m.primary.split('.').filter(Boolean)
          const pkg = m.isInit ? parts : parts.slice(0, -1)
          resolved = [...pkg.slice(0, Math.max(0, pkg.length - (lead - 1))), ...(rest ? [rest] : [])].join('.')
        }
        specs.push(resolved)
        for (const item of (mm[2] || '').split(',').map((s) => s.replace(/[()]/g, '').trim().split(/\s+as\s+/)[0])) if (item) specs.push(`${resolved}.${item}`)
      } else if (mm[3]) {
        for (const item of mm[3].split(',').map((s) => s.trim().split(/\s+as\s+/)[0])) if (item) specs.push(item)
      }
      for (const s of specs) {
        if (projectNames.has(s)) {
          importers.add(f.path)
          importedModules.add(s)
        }
      }
    }
  }
  const participants = py.filter((f) => importers.has(f.path) || meta.get(f.path)!.names.some((n) => importedModules.has(n))).slice(0, options.maxParticipants ?? 400)
  out.participants = participants.length
  if (participants.length < 2) {
    out.skippedReason = 'NO_INTER_MODULE_IMPORTS_RESOLVED'
    return out
  }

  const rounds = options.rounds ?? 3
  let externals = new Map<string, FnSummary>()
  let final = new Map<string, PythonAnalysisResult>()
  for (let r = 0; r < rounds; r++) {
    const next = new Map<string, FnSummary>()
    final = new Map()
    for (const f of participants) {
      const m = meta.get(f.path)!
      const res = analyzePythonDataflow(f.path, f.content, { moduleName: m.primary, isPackageInit: m.isInit, externals })
      final.set(f.path, res)
      for (const [fn, sum] of res.exportedSummaries) for (const nm of m.names) if (projectNames.has(nm)) next.set(`${nm}.${fn}`, sum)
    }
    externals = next
    out.rounds = r + 1
  }
  out.exportedFunctions = externals.size
  for (const [p, res] of final) {
    const x = res.findings.filter((f) => f.source_to_sink_trace.includes('XFILE:'))
    if (x.length) out.findings.set(p, x)
  }
  return out
}
