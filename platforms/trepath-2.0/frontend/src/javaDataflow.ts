/**
 * TP228 — Java taint / dataflow analyzer (single file, intra- and inter-procedural within the file).
 *
 * A tokenizer + recursive-descent parser for the statement/expression subset of Java that matters for taint, and an
 * abstract interpreter over it:
 *   - constant folding (ints, strings, chars, booleans) so statically-dead branches, constant ternaries and constant
 *     `switch` selectors are resolved instead of over-approximated;
 *   - precise list / array / map modelling (index- and key-sensitive add/remove/get/put);
 *   - StringBuilder append chains, casts, enhanced-for, try/catch/finally, sound branch joins;
 *   - same-file method inlining with argument binding (including methods of nested/anonymous helper classes);
 *   - CWE-specific neutralizers (an encoder only neutralizes the CWE it is designed for);
 *   - sinks for SQLi, command injection, XSS, path traversal, trust boundary, LDAP, XPath, plus deterministic
 *     insecure-API facts (weak PRNG, weak hash/cipher resolved through constants and `getProperty(key, default)`).
 *
 * Honest limits: no cross-file/cross-class resolution (calls into unknown helpers conservatively propagate argument
 * taint), no alias analysis beyond local variables and tracked containers, no reflection/framework wiring beyond
 * annotated Spring parameters, and `getProperty(key, default)` is evaluated to its default (the properties file is
 * not read).
 */
import type { DataflowAnalysisResult, DataflowFinding } from './dataflowEngine.js'

// ---------------------------------------------------------------------------------------------------------
// Tokenizer
// ---------------------------------------------------------------------------------------------------------
interface Tok { t: 'id' | 'num' | 'str' | 'chr' | 'op'; v: string; line: number }

const OPS3 = ['<<=', '...']
const OPS2 = ['++', '--', '&&', '||', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '->', '::']

function tokenize(src: string): Tok[] {
  const out: Tok[] = []
  let i = 0
  let line = 1
  const n = src.length
  while (i < n) {
    const c = src[i]
    if (c === '\n') { line++; i++; continue }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue }
    if (c === '/' && src[i + 1] === '*') {
      i += 2
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++ }
      i += 2
      continue
    }
    if (c === '"') {
      if (src.startsWith('"""', i)) {
        i += 3
        const st = line
        let s = ''
        while (i < n && !src.startsWith('"""', i)) { if (src[i] === '\n') line++; s += src[i]; i++ }
        i += 3
        out.push({ t: 'str', v: s, line: st })
        continue
      }
      i++
      let s = ''
      while (i < n && src[i] !== '"' && src[i] !== '\n') {
        if (src[i] === '\\' && i + 1 < n) {
          const e = src[i + 1]
          s += e === 'n' ? '\n' : e === 't' ? '\t' : e === 'r' ? '\r' : e
          i += 2
        } else { s += src[i]; i++ }
      }
      i++
      out.push({ t: 'str', v: s, line })
      continue
    }
    if (c === "'") {
      i++
      let s = ''
      while (i < n && src[i] !== "'" && src[i] !== '\n') {
        if (src[i] === '\\' && i + 1 < n) {
          const e = src[i + 1]
          s += e === 'n' ? '\n' : e === 't' ? '\t' : e === 'r' ? '\r' : e === '0' ? '\0' : e
          i += 2
        } else { s += src[i]; i++ }
      }
      i++
      out.push({ t: 'chr', v: s, line })
      continue
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i + 1
      while (j < n && /[\w$]/.test(src[j])) j++
      out.push({ t: 'id', v: src.slice(i, j), line })
      i = j
      continue
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let j = i + 1
      while (j < n && /[0-9a-fA-FxXlLdDfF_.]/.test(src[j])) {
        if ((src[j] === '.') && !/[0-9]/.test(src[j + 1] || '')) break
        j++
      }
      out.push({ t: 'num', v: src.slice(i, j), line })
      i = j
      continue
    }
    const t3 = src.substr(i, 3)
    if (OPS3.includes(t3)) { out.push({ t: 'op', v: t3, line }); i += 3; continue }
    const t2 = src.substr(i, 2)
    if (OPS2.includes(t2)) { out.push({ t: 'op', v: t2, line }); i += 2; continue }
    out.push({ t: 'op', v: c, line })
    i++
  }
  return out
}

// ---------------------------------------------------------------------------------------------------------
// AST
// ---------------------------------------------------------------------------------------------------------
type Expr =
  | { k: 'lit'; v: string | number | boolean | null; ch?: boolean; line: number }
  | { k: 'id'; name: string; line: number }
  | { k: 'member'; obj: Expr; name: string; line: number }
  | { k: 'call'; obj: Expr | null; name: string; args: Expr[]; line: number }
  | { k: 'new'; type: string; args: Expr[]; init?: Expr[]; anon?: boolean; line: number }
  | { k: 'arrinit'; items: Expr[]; line: number }
  | { k: 'index'; obj: Expr; idx: Expr; line: number }
  | { k: 'bin'; op: string; l: Expr; r: Expr; line: number }
  | { k: 'un'; op: string; e: Expr; line: number }
  | { k: 'tern'; c: Expr; a: Expr; b: Expr; line: number }
  | { k: 'assign'; op: string; target: Expr; v: Expr; line: number }
  | { k: 'cast'; type: string; e: Expr; line: number }
  | { k: 'incdec'; e: Expr; line: number }
  | { k: 'unknown'; line: number }

type Stmt =
  | { k: 'decl'; type: string; vars: Array<{ name: string; init?: Expr }>; line: number; endLine?: number }
  | { k: 'expr'; e: Expr; line: number; endLine?: number }
  | { k: 'if'; c: Expr; t: Stmt[]; e?: Stmt[]; line: number }
  | { k: 'for'; init: Stmt[]; c?: Expr; upd: Expr[]; body: Stmt[]; line: number }
  | { k: 'foreach'; name: string; iter: Expr; body: Stmt[]; line: number }
  | { k: 'while'; c: Expr; body: Stmt[]; line: number }
  | { k: 'switch'; e: Expr; cases: Array<{ labels: Expr[] | null; body: Stmt[] }>; line: number }
  | { k: 'try'; res: Stmt[]; body: Stmt[]; catches: Array<{ param?: string; body: Stmt[] }>; fin?: Stmt[]; line: number }
  | { k: 'ret'; e?: Expr; line: number }
  | { k: 'throw'; e?: Expr; line: number }
  | { k: 'break'; line: number }
  | { k: 'cont'; line: number }
  | { k: 'block'; body: Stmt[]; line: number }

interface MethodDef { name: string; params: Array<{ name: string; type: string; annos: string[] }>; body: Stmt[]; line: number; cls?: string; file?: string }

const MODIFIERS = new Set(['public', 'private', 'protected', 'static', 'final', 'abstract', 'synchronized', 'native', 'transient', 'volatile', 'strictfp', 'default', 'sealed', 'non-sealed'])

class Parser {
  p = 0
  parseErrors = 0
  clsStack: string[] = []
  classSupers = new Map<string, string[]>()
  methods: MethodDef[] = []
  fields: Array<{ name: string; init?: Expr; cls?: string }> = []
  constructor(public toks: Tok[]) {}
  peek(o = 0): Tok | undefined { return this.toks[this.p + o] }
  is(v: string, o = 0): boolean { const t = this.toks[this.p + o]; return !!t && t.t === 'op' && t.v === v }
  isId(v?: string, o = 0): boolean { const t = this.toks[this.p + o]; return !!t && t.t === 'id' && (v === undefined || t.v === v) }
  eat(v: string): boolean { if (this.is(v)) { this.p++; return true } return false }
  expect(v: string) { if (!this.eat(v)) throw new Error(`expected ${v} at ${this.peek()?.line}`) }
  get line() { return this.peek()?.line ?? 0 }
  eof() { return this.p >= this.toks.length }

  skipBalanced(open: string, close: string) {
    let d = 0
    while (!this.eof()) {
      if (this.is(open)) d++
      else if (this.is(close)) { d--; if (d === 0) { this.p++; return } }
      this.p++
    }
  }

  skipAnnotation(): string {
    this.expect('@')
    let name = ''
    while (this.peek()?.t === 'id') { name = this.peek()!.v; this.p++; if (!this.eat('.')) break }
    if (this.is('(')) this.skipBalanced('(', ')')
    return name
  }

  /** returns end index (exclusive) of a type starting at index i, or -1 */
  typeEnd(i: number): number {
    const t = this.toks[i]
    if (!t || t.t !== 'id') return -1
    let j = i + 1
    for (;;) {
      if (this.toks[j]?.t === 'op' && this.toks[j].v === '<') {
        let d = 0
        let k = j
        for (; k < this.toks.length; k++) {
          const tk = this.toks[k]
          if (tk.t === 'op' && tk.v === '<') d++
          else if (tk.t === 'op' && tk.v === '>') { d--; if (d === 0) break }
          else if (tk.t === 'op' && (tk.v === ';' || tk.v === '{' || tk.v === '}' || tk.v === '(' || tk.v === ')' || tk.v === '=')) return -1
        }
        if (d !== 0) return -1
        j = k + 1
      }
      if (this.toks[j]?.t === 'op' && this.toks[j].v === '.' && this.toks[j + 1]?.t === 'id') { j += 2; continue }
      break
    }
    while (this.toks[j]?.t === 'op' && this.toks[j].v === '[' && this.toks[j + 1]?.t === 'op' && this.toks[j + 1].v === ']') j += 2
    if (this.toks[j]?.t === 'op' && this.toks[j].v === '...') j++
    return j
  }

  typeText(i: number, e: number): string { return this.toks.slice(i, e).map((t) => t.v).join('') }

  // ---------------- class level ----------------
  parseCompilationUnit() {
    while (!this.eof()) {
      if (this.isId('package') || this.isId('import')) { while (!this.eof() && !this.is(';')) this.p++; this.p++; continue }
      this.parseMember(true)
    }
  }

  parseClassBody() {
    this.expect('{')
    while (!this.eof() && !this.is('}')) this.parseMember(false)
    this.eat('}')
  }

  parseMember(top: boolean) {
    const annos: string[] = []
    for (;;) {
      if (this.is('@') && !this.isId('interface', 1)) { annos.push(this.skipAnnotation()); continue }
      if (this.peek()?.t === 'id' && MODIFIERS.has(this.peek()!.v)) { this.p++; continue }
      break
    }
    if (this.eof()) return
    if (this.isId('class') || this.isId('interface') || this.isId('enum') || this.isId('record') || (this.is('@') && this.isId('interface', 1))) {
      if (this.is('@')) this.p++
      this.p++
      // name, generics, extends/implements...
      const cname = this.peek()?.t === 'id' ? this.peek()!.v : '?'
      const supers: string[] = []
      let afterKw = false
      while (!this.eof() && !this.is('{') && !this.is(';')) {
        if (this.is('(')) this.skipBalanced('(', ')')
        else if (this.is('<')) this.skipBalanced('<', '>')
        else {
          const tk = this.peek()!
          if (tk.t === 'id' && (tk.v === 'extends' || tk.v === 'implements' || tk.v === 'permits')) afterKw = true
          else if (tk.t === 'id' && afterKw) supers.push(tk.v)
          this.p++
        }
      }
      this.classSupers.set(cname, supers)
      this.clsStack.push(cname)
      if (this.is('{')) this.parseClassBody()
      else this.eat(';')
      this.clsStack.pop()
      return
    }
    if (this.is('{')) { // initializer block
      this.parseBlock()
      return
    }
    if (this.eat(';')) return
    if (this.is('<')) { // generic method type params
      this.skipBalanced('<', '>')
    }
    // constructor: Name (
    if (this.peek()?.t === 'id' && this.is('(', 1)) {
      const name = this.peek()!.v
      this.p++
      this.parseMethodRest(name, this.toks[this.p - 1].line)
      return
    }
    const s = this.p
    const e = this.typeEnd(s)
    if (e < 0 || this.toks[e]?.t !== 'id') {
      // unknown member: skip to ; or balanced {}
      while (!this.eof() && !this.is(';') && !this.is('{') && !this.is('}')) this.p++
      if (this.is('{')) this.skipBalanced('{', '}')
      else if (this.is(';')) this.p++
      else if (this.is('}') && top) this.p++
      return
    }
    this.p = e
    const name = this.peek()!.v
    const line = this.line
    this.p++
    if (this.is('(')) { this.parseMethodRest(name, line); return }
    // field(s)
    let fname = name
    for (;;) {
      let init: Expr | undefined
      while (this.is('[')) { this.p += 2 }
      if (this.eat('=')) init = this.is('{') ? this.parseArrayInit() : this.parseExpr()
      this.fields.push({ name: fname, init, cls: this.clsStack[this.clsStack.length - 1] })
      if (this.is(',') && this.peek(1)?.t === 'id') { this.p++; fname = this.peek()!.v; this.p++; continue }
      break
    }
    while (!this.eof() && !this.is(';') && !this.is('}')) this.p++
    this.eat(';')
  }

  parseMethodRest(name: string, line: number) {
    const params: MethodDef['params'] = []
    this.expect('(')
    while (!this.eof() && !this.is(')')) {
      const annos: string[] = []
      while (this.is('@')) annos.push(this.skipAnnotation())
      while (this.isId('final')) this.p++
      const s = this.p
      const e = this.typeEnd(s)
      if (e < 0) { this.p++; continue }
      const type = this.typeText(s, e)
      this.p = e
      const pname = this.peek()?.t === 'id' ? this.peek()!.v : `_p${params.length}`
      if (this.peek()?.t === 'id') this.p++
      while (this.is('[')) this.p += 2
      params.push({ name: pname, type, annos })
      if (!this.eat(',')) break
    }
    this.expect(')')
    while (this.is('[')) this.p += 2
    if (this.isId('throws')) { this.p++; while (!this.eof() && !this.is('{') && !this.is(';')) this.p++ }
    if (this.is('{')) {
      const body = this.parseBlock()
      this.methods.push({ name, params, body, line, cls: this.clsStack[this.clsStack.length - 1] })
    } else {
      if (this.isId('default')) { /* annotation default */ }
      while (!this.eof() && !this.is(';')) this.p++
      this.eat(';')
    }
  }

  // ---------------- statements ----------------
  parseBlock(): Stmt[] {
    this.expect('{')
    const out: Stmt[] = []
    while (!this.eof() && !this.is('}')) {
      const at = this.p
      try {
        const st = this.parseStmt()
        if (st) out.push(st)
      } catch (err) {
        // statement-level recovery: skip to the end of the offending statement and continue
        this.parseErrors++
        if (process.env.JAVA_DF_DEBUG) console.error('java stmt recovery', String((err as Error).message))
        this.p = Math.max(at + 1, this.p)
        let d = 0
        while (!this.eof()) {
          if (this.is('{') || this.is('(')) d++
          else if (this.is('}') || this.is(')')) { if (d === 0) break; d-- }
          else if (this.is(';') && d === 0) { this.p++; break }
          this.p++
        }
      }
    }
    this.eat('}')
    return out
  }

  parseBody(): Stmt[] {
    if (this.is('{')) return this.parseBlock()
    const st = this.parseStmt()
    return st ? [st] : []
  }

  isDeclStart(): boolean {
    let i = this.p
    while (this.toks[i]?.t === 'id' && this.toks[i].v === 'final') i++
    while (this.toks[i]?.t === 'op' && this.toks[i].v === '@') { // annotation on local
      i += 2
      if (this.toks[i]?.t === 'op' && this.toks[i].v === '(') { let d = 0; for (; i < this.toks.length; i++) { if (this.toks[i].v === '(') d++; else if (this.toks[i].v === ')') { d--; if (d === 0) { i++; break } } } }
    }
    const e = this.typeEnd(i)
    if (e < 0) return false
    const nt = this.toks[e]
    if (!nt || nt.t !== 'id') return false
    const after = this.toks[e + 1]
    if (!after || after.t !== 'op') return false
    return ['=', ';', ',', ':', '['].includes(after.v)
  }

  parseStmt(): Stmt | null {
    const t = this.peek()
    if (!t) return null
    const line = t.line
    if (t.t === 'op') {
      if (t.v === '{') return { k: 'block', body: this.parseBlock(), line }
      if (t.v === ';') { this.p++; return null }
      if (t.v === '@') { this.skipAnnotation(); return this.parseStmt() }
    }
    if (t.t === 'id') {
      switch (t.v) {
        case 'if': {
          this.p++
          this.expect('(')
          const c = this.parseExpr()
          this.expect(')')
          const th = this.parseBody()
          let el: Stmt[] | undefined
          if (this.isId('else')) { this.p++; el = this.parseBody() }
          return { k: 'if', c, t: th, e: el, line }
        }
        case 'for': {
          this.p++
          this.expect('(')
          // enhanced for?
          const save = this.p
          let i = this.p
          while (this.toks[i]?.t === 'id' && this.toks[i].v === 'final') i++
          const e = this.typeEnd(i)
          if (e > 0 && this.toks[e]?.t === 'id' && this.toks[e + 1]?.t === 'op' && this.toks[e + 1].v === ':') {
            const name = this.toks[e].v
            this.p = e + 2
            const iter = this.parseExpr()
            this.expect(')')
            return { k: 'foreach', name, iter, body: this.parseBody(), line }
          }
          this.p = save
          const init: Stmt[] = []
          if (!this.is(';')) {
            if (this.isDeclStart()) { const d = this.parseDecl(true); if (d) init.push(d) }
            else { do { init.push({ k: 'expr', e: this.parseExpr(), line }) } while (this.eat(',')) }
          }
          this.expect(';')
          const c = this.is(';') ? undefined : this.parseExpr()
          this.expect(';')
          const upd: Expr[] = []
          if (!this.is(')')) { do { upd.push(this.parseExpr()) } while (this.eat(',')) }
          this.expect(')')
          return { k: 'for', init, c, upd, body: this.parseBody(), line }
        }
        case 'while': {
          this.p++
          this.expect('(')
          const c = this.parseExpr()
          this.expect(')')
          return { k: 'while', c, body: this.parseBody(), line }
        }
        case 'do': {
          this.p++
          const body = this.parseBody()
          if (this.isId('while')) { this.p++; this.expect('('); const c = this.parseExpr(); this.expect(')'); this.eat(';'); return { k: 'while', c, body, line } }
          return { k: 'block', body, line }
        }
        case 'switch': {
          this.p++
          this.expect('(')
          const e = this.parseExpr()
          this.expect(')')
          this.expect('{')
          const cases: Array<{ labels: Expr[] | null; body: Stmt[] }> = []
          while (!this.eof() && !this.is('}')) {
            let labels: Expr[] | null = []
            let any = false
            while (this.isId('case') || this.isId('default')) {
              any = true
              if (this.isId('default')) { this.p++; labels = null } else {
                this.p++
                const l = this.parseTernary()
                if (labels) labels.push(l)
                while (this.eat(',')) { const l2 = this.parseTernary(); if (labels) labels.push(l2) }
              }
              if (!this.eat(':')) this.eat('->')
            }
            if (!any) { this.p++; continue }
            const body: Stmt[] = []
            while (!this.eof() && !this.is('}') && !this.isId('case') && !this.isId('default')) {
              const st = this.parseStmt()
              if (st) body.push(st)
            }
            cases.push({ labels, body })
          }
          this.eat('}')
          return { k: 'switch', e, cases, line }
        }
        case 'try': {
          this.p++
          const res: Stmt[] = []
          if (this.eat('(')) {
            while (!this.eof() && !this.is(')')) {
              if (this.isDeclStart()) { const d = this.parseDecl(true); if (d) res.push(d) } else res.push({ k: 'expr', e: this.parseExpr(), line })
              if (!this.eat(';')) break
            }
            this.expect(')')
          }
          const body = this.parseBlock()
          const catches: Array<{ param?: string; body: Stmt[] }> = []
          let fin: Stmt[] | undefined
          while (this.isId('catch')) {
            this.p++
            let param: string | undefined
            if (this.is('(')) {
              const start = this.p
              this.skipBalanced('(', ')')
              // the catch variable name is the last identifier right before ')'
              for (let k = this.p - 2; k > start; k--) {
                if (this.toks[k]?.t === 'id') { param = this.toks[k].v; break }
              }
            }
            catches.push({ param, body: this.parseBlock() })
          }
          if (this.isId('finally')) { this.p++; fin = this.parseBlock() }
          return { k: 'try', res, body, catches, fin, line }
        }
        case 'return': {
          this.p++
          const e = this.is(';') ? undefined : this.parseExpr()
          this.eat(';')
          return { k: 'ret', e, line }
        }
        case 'throw': { const e = (this.p++, this.parseExpr()); this.eat(';'); return { k: 'throw', e, line } }
        case 'break': { this.p++; if (this.peek()?.t === 'id') this.p++; this.eat(';'); return { k: 'break', line } }
        case 'continue': { this.p++; if (this.peek()?.t === 'id') this.p++; this.eat(';'); return { k: 'cont', line } }
        case 'synchronized': {
          if (this.is('(', 1)) { this.p++; this.skipBalanced('(', ')'); return { k: 'block', body: this.parseBody(), line } }
          break
        }
        case 'class': case 'interface': case 'enum': case 'record': case 'abstract': case 'static': {
          this.parseMember(false)
          return null
        }
        case 'assert': { this.p++; while (!this.eof() && !this.is(';')) this.p++; this.p++; return null }
        default:
      }
      if (this.is(':', 1) && !this.is(':', 2)) { this.p += 2; return this.parseStmt() } // label
    }
    if (this.isDeclStart()) return this.parseDecl()
    const e = this.parseExpr()
    this.eat(';')
    return { k: 'expr', e, line, endLine: this.toks[this.p - 1]?.line ?? line }
  }

  parseDecl(noSemi = false): Stmt | null {
    const line = this.line
    while (this.isId('final')) this.p++
    while (this.is('@')) this.skipAnnotation()
    const s = this.p
    const e = this.typeEnd(s)
    const type = this.typeText(s, e)
    this.p = e
    const vars: Array<{ name: string; init?: Expr }> = []
    for (;;) {
      const name = this.peek()!.v
      this.p++
      while (this.is('[')) this.p += 2
      let init: Expr | undefined
      if (this.eat('=')) init = this.is('{') ? this.parseArrayInit() : this.parseExpr()
      vars.push({ name, init })
      if (!this.eat(',')) break
    }
    if (!noSemi) this.eat(';')
    return { k: 'decl', type, vars, line, endLine: this.toks[this.p - 1]?.line ?? line }
  }

  parseArrayInit(): Expr {
    const line = this.line
    this.expect('{')
    const items: Expr[] = []
    while (!this.eof() && !this.is('}')) {
      items.push(this.is('{') ? this.parseArrayInit() : this.parseExpr())
      if (!this.eat(',')) break
    }
    this.eat('}')
    return { k: 'arrinit', items, line }
  }

  // ---------------- expressions ----------------
  parseExpr(): Expr { return this.parseAssign() }

  parseAssign(): Expr {
    const l = this.parseTernary()
    const t = this.peek()
    if (t && t.t === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<='].includes(t.v)) {
      this.p++
      const v = this.is('{') ? this.parseArrayInit() : this.parseAssign()
      return { k: 'assign', op: t.v, target: l, v, line: t.line }
    }
    return l
  }

  parseTernary(): Expr {
    const c = this.parseBin(0)
    if (this.is('?')) {
      const line = this.line
      this.p++
      const a = this.parseTernary()
      this.expect(':')
      const b = this.parseTernary()
      return { k: 'tern', c, a, b, line }
    }
    return c
  }

  static PREC: Array<string[]> = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>=', 'instanceof'], ['<<'], ['+', '-'], ['*', '/', '%']]

  parseBin(level: number): Expr {
    if (level >= Parser.PREC.length) return this.parseUnary()
    let l = this.parseBin(level + 1)
    for (;;) {
      const t = this.peek()
      if (!t) break
      const isOp = (t.t === 'op' || (t.t === 'id' && t.v === 'instanceof')) && Parser.PREC[level].includes(t.v)
      if (!isOp) break
      // avoid treating generic '>' in odd places; fine for expressions
      this.p++
      if (t.v === 'instanceof') {
        const s = this.p
        const e = this.typeEnd(s)
        this.p = e > 0 ? e : s + 1
        if (this.peek()?.t === 'id' && !this.is('?')) { /* pattern binding */ if (!['&&', '||'].includes(this.peek()!.v)) this.p++ }
        l = { k: 'bin', op: 'instanceof', l, r: { k: 'unknown', line: t.line }, line: t.line }
        continue
      }
      const r = this.parseBin(level + 1)
      l = { k: 'bin', op: t.v, l, r, line: t.line }
    }
    return l
  }

  isCastAhead(): boolean {
    // ( Type ) followed by a token that can start a unary expression (not a binary operator)
    if (!this.is('(')) return false
    const e = this.typeEnd(this.p + 1)
    if (e < 0) return false
    if (!(this.toks[e]?.t === 'op' && this.toks[e].v === ')')) return false
    const first = (this.typeText(this.p + 1, e).split('.').pop() || '').replace(/<.*$/, '').replace(/\[\]$/, '')
    const prim = ['int', 'long', 'short', 'byte', 'char', 'float', 'double', 'boolean'].includes(first)
    const nx = this.toks[e + 1]
    if (!nx) return false
    if (nx.t === 'id' || nx.t === 'str' || nx.t === 'chr' || nx.t === 'num') return prim || /^[A-Z]/.test(first) || first.includes('.')
    if (nx.t === 'op' && (nx.v === '(' || nx.v === '!' || nx.v === '~')) return prim || /^[A-Z]/.test(first) || first.includes('.')
    if (nx.t === 'op' && (nx.v === '-' || nx.v === '+')) return prim
    return false
  }

  parseUnary(): Expr {
    const t = this.peek()
    if (!t) return { k: 'unknown', line: 0 }
    if (t.t === 'op') {
      if (t.v === '!' || t.v === '-' || t.v === '+' || t.v === '~') { this.p++; return { k: 'un', op: t.v, e: this.parseUnary(), line: t.line } }
      if (t.v === '++' || t.v === '--') { this.p++; return { k: 'incdec', e: this.parseUnary(), line: t.line } }
      if (t.v === '(' && this.isCastAhead()) {
        const e = this.typeEnd(this.p + 1)
        const type = this.typeText(this.p + 1, e)
        this.p = e + 1
        return { k: 'cast', type, e: this.parseUnary(), line: t.line }
      }
    }
    return this.parsePostfix(this.parsePrimary())
  }

  parseArgs(): Expr[] {
    this.expect('(')
    const args: Expr[] = []
    while (!this.eof() && !this.is(')')) {
      args.push(this.parseExpr())
      if (!this.eat(',')) break
    }
    this.expect(')')
    return args
  }

  parsePostfix(e: Expr): Expr {
    for (;;) {
      const t = this.peek()
      if (!t || t.t !== 'op') break
      if (t.v === '.') {
        this.p++
        if (this.is('<')) this.skipBalanced('<', '>')
        const nt = this.peek()
        if (!nt || nt.t !== 'id') break
        this.p++
        if (this.is('(')) { const args = this.parseArgs(); e = { k: 'call', obj: e, name: nt.v, args, line: nt.line } }
        else e = { k: 'member', obj: e, name: nt.v, line: nt.line }
        continue
      }
      if (t.v === '[') { this.p++; const idx = this.parseExpr(); this.expect(']'); e = { k: 'index', obj: e, idx, line: t.line }; continue }
      if (t.v === '++' || t.v === '--') { this.p++; e = { k: 'incdec', e, line: t.line }; continue }
      if (t.v === '::') { this.p++; if (this.peek()?.t === 'id') this.p++; e = { k: 'unknown', line: t.line }; continue }
      break
    }
    return e
  }

  isLambdaAhead(): boolean {
    if (this.peek()?.t === 'id' && this.is('->', 1)) return true
    if (this.is('(')) {
      let d = 0
      let i = this.p
      for (; i < this.toks.length; i++) {
        const tk = this.toks[i]
        if (tk.t === 'op' && tk.v === '(') d++
        else if (tk.t === 'op' && tk.v === ')') { d--; if (d === 0) break }
      }
      return this.toks[i + 1]?.t === 'op' && this.toks[i + 1].v === '->'
    }
    return false
  }

  parsePrimary(): Expr {
    const t = this.peek()
    if (!t) return { k: 'unknown', line: 0 }
    const line = t.line
    if (this.isLambdaAhead()) {
      if (this.is('(')) this.skipBalanced('(', ')'); else this.p++
      this.expect('->')
      if (this.is('{')) this.skipBalanced('{', '}')
      else this.parseExpr()
      return { k: 'unknown', line }
    }
    if (t.t === 'num') {
      this.p++
      const raw = t.v.replace(/_/g, '').replace(/[lLfFdD]$/, '')
      const num = /^0[xX]/.test(raw) ? parseInt(raw, 16) : Number(raw)
      return { k: 'lit', v: Number.isNaN(num) ? 0 : num, line }
    }
    if (t.t === 'str') { this.p++; return { k: 'lit', v: t.v, line } }
    if (t.t === 'chr') { this.p++; return { k: 'lit', v: t.v, ch: true, line } }
    if (t.t === 'op') {
      if (t.v === '(') { this.p++; const e = this.parseExpr(); this.expect(')'); return e }
      if (t.v === '{') return this.parseArrayInit()
      this.p++
      return { k: 'unknown', line }
    }
    // identifier / keyword
    if (t.v === 'true' || t.v === 'false') { this.p++; return { k: 'lit', v: t.v === 'true', line } }
    if (t.v === 'null') { this.p++; return { k: 'lit', v: null, line } }
    if (t.v === 'new') {
      this.p++
      const s = this.p
      // type name with generics
      let name = ''
      while (this.peek()?.t === 'id') { name += this.peek()!.v; this.p++; if (this.is('.') ) { name += '.'; this.p++ } else break }
      if (this.is('<')) this.skipBalanced('<', '>')
      if (this.is('[')) {
        let hasInit = false
        const dims: Expr[] = []
        while (this.is('[')) { this.p++; if (!this.is(']')) dims.push(this.parseExpr()); this.expect(']') }
        let init: Expr[] | undefined
        if (this.is('{')) { const ai = this.parseArrayInit() as Extract<Expr, { k: 'arrinit' }>; init = ai.items; hasInit = true }
        return { k: 'new', type: `${name}[]`, args: dims, init: hasInit ? init : [], line }
      }
      if (!name) { this.p = s; return { k: 'unknown', line } }
      const args = this.is('(') ? this.parseArgs() : []
      let anon = false
      if (this.is('{')) { this.skipBalanced('{', '}'); anon = true }
      return { k: 'new', type: name, args, anon, line }
    }
    if (t.v === 'this' || t.v === 'super') {
      this.p++
      if (this.is('(')) { this.parseArgs(); return { k: 'unknown', line } }
      return { k: 'id', name: 'this', line }
    }
    this.p++
    if (this.is('(')) { const args = this.parseArgs(); return { k: 'call', obj: null, name: t.v, args, line } }
    return { k: 'id', name: t.v, line }
  }
}

// ---------------------------------------------------------------------------------------------------------
// Abstract values
// ---------------------------------------------------------------------------------------------------------
interface Taint { src: string; line: number; san: Set<string>; hops: string[] }
interface Val {
  t: Taint | null
  /** constant value (string | number | boolean); null-literal flagged separately */
  k?: string | number | boolean
  ch?: boolean
  isNull?: boolean
  list?: Val[]
  map?: Map<string, Val>
  cls?: string
  weakRand?: boolean
  hasHttpScheme?: boolean
  hasTrustedHost?: boolean
  urlOriginPinned?: boolean
}

const unk = (): Val => ({ t: null })
const constVal = (k: string | number | boolean, ch?: boolean): Val => {
  const s = typeof k === 'string' && !ch ? k : ''
  const hasHttpScheme = /^https?:\/\//i.test(s) || undefined
  const urlOriginPinned = /^https?:\/\/[A-Za-z0-9.-]+(?::\d+)?\//i.test(s) || undefined
  return { t: null, k, ch, ...(hasHttpScheme ? { hasHttpScheme } : {}), ...(urlOriginPinned ? { urlOriginPinned, hasTrustedHost: true } : {}) }
}

function cloneTaint(t: Taint | null): Taint | null { return t ? { ...t, san: new Set(t.san), hops: [...t.hops] } : null }
function cloneVal(v: Val): Val {
  return { ...v, t: cloneTaint(v.t), list: v.list?.map(cloneVal), map: v.map ? new Map([...v.map].map(([k, x]) => [k, cloneVal(x)])) : undefined }
}
function joinTaint(a: Taint | null, b: Taint | null): Taint | null {
  if (a && b) return { src: a.src, line: a.line, san: new Set([...a.san].filter((x) => b.san.has(x))), hops: a.hops.length >= b.hops.length ? [...a.hops] : [...b.hops] }
  return cloneTaint(a || b)
}
/** union of every taint reachable inside a value (container elements included) */
function taintOf(v: Val): Taint | null {
  let t = cloneTaint(v.t)
  if (v.list) for (const e of v.list) t = joinTaint(t, taintOf(e))
  if (v.map) for (const e of v.map.values()) t = joinTaint(t, taintOf(e))
  return t
}
function collapse(v: Val): Val { return { t: taintOf(v) } }
function unionVals(vs: Val[]): Val {
  let t: Taint | null = null
  for (const v of vs) t = joinTaint(t, taintOf(v))
  return { t, weakRand: vs.some((v) => v.weakRand) || undefined }
}
function joinVal(a: Val | undefined, b: Val | undefined): Val {
  if (!a) return b ? cloneVal(b) : unk()
  if (!b) return cloneVal(a)
  const out: Val = { t: joinTaint(a.t, b.t) }
  if (a.k !== undefined && a.k === b.k && !!a.isNull === !!b.isNull) { out.k = a.k; out.ch = a.ch }
  if (a.isNull && b.isNull) out.isNull = true
  if (a.cls && a.cls === b.cls) out.cls = a.cls
  if (a.weakRand || b.weakRand) out.weakRand = true
  if (a.hasHttpScheme && b.hasHttpScheme) out.hasHttpScheme = true
  if (a.hasTrustedHost && b.hasTrustedHost) out.hasTrustedHost = true
  if (a.urlOriginPinned && b.urlOriginPinned) out.urlOriginPinned = true
  if (a.list && b.list) {
    if (a.list.length === b.list.length) out.list = a.list.map((x, i) => joinVal(x, b.list![i]))
    else out.list = [collapse({ t: null, list: [...a.list, ...b.list] })]
  } else if (a.list || b.list) {
    out.t = joinTaint(out.t, taintOf(a.list ? a : b))
  }
  if (a.map && b.map) {
    out.map = new Map()
    for (const key of new Set([...a.map.keys(), ...b.map.keys()])) out.map.set(key, joinVal(a.map.get(key), b.map.get(key)))
  } else if (a.map || b.map) out.t = joinTaint(out.t, taintOf(a.map ? a : b))
  return out
}

type Env = Map<string, Val>
function cloneEnv(e: Env): Env { return new Map([...e].map(([k, v]) => [k, cloneVal(v)])) }
function joinEnv(a: Env, b: Env): Env {
  const out: Env = new Map()
  for (const k of new Set([...a.keys(), ...b.keys()])) out.set(k, joinVal(a.get(k), b.get(k)))
  return out
}

// ---------------------------------------------------------------------------------------------------------
// Knowledge tables
// ---------------------------------------------------------------------------------------------------------
const CWE_NAMES: Record<string, string> = {
  'CWE-89': 'Improper Neutralization of Special Elements used in an SQL Command (SQL Injection)',
  'CWE-78': 'Improper Neutralization of Special Elements used in an OS Command (OS Command Injection)',
  'CWE-22': 'Improper Limitation of a Pathname to a Restricted Directory (Path Traversal)',
  'CWE-79': 'Improper Neutralization of Input During Web Page Generation (XSS)',
  'CWE-501': 'Trust Boundary Violation',
  'CWE-601': 'URL Redirection to Untrusted Site (Open Redirect)',
  'CWE-918': 'Server-Side Request Forgery (SSRF)',
  'CWE-643': 'Improper Neutralization of Data within XPath Expressions (XPath Injection)',
  'CWE-90': 'Improper Neutralization of Special Elements used in an LDAP Query (LDAP Injection)',
  'CWE-330': 'Use of Insufficiently Random Values',
  'CWE-328': 'Use of Weak Hash',
  'CWE-327': 'Use of a Broken or Risky Cryptographic Algorithm'
}
const RULE_IDS: Record<string, string> = {
  'CWE-89': 'XTRIKE-DF-001', 'CWE-78': 'XTRIKE-DF-002', 'CWE-79': 'XTRIKE-DF-004', 'CWE-22': 'XTRIKE-DF-005',
  'CWE-501': 'XTRIKE-DF-007', 'CWE-601': 'XTRIKE-DF-008', 'CWE-918': 'XTRIKE-DF-012', 'CWE-643': 'XTRIKE-DF-009', 'CWE-90': 'XTRIKE-DF-010',
  'CWE-330': 'XTRIKE-DF-020', 'CWE-328': 'XTRIKE-DF-021', 'CWE-327': 'XTRIKE-DF-022'
}

const SOURCE_METHODS = new Set(['getParameter', 'getParameterValues', 'getParameterMap', 'getParameterNames', 'getHeader', 'getHeaders', 'getHeaderNames', 'getQueryString', 'getCookies', 'getInputStream', 'getReader', 'getPathInfo', 'getRequestedSessionId'])

/** encoder/validator method name -> CWEs it neutralizes (only the CWE it is designed for) */
function neutralizes(name: string): string[] | null {
  if (/^encodeFor(?:HTML|HTMLAttribute|JavaScript|CSS|XML|XMLAttribute|URL)$/.test(name) || /^(?:escapeHtml4?|escapeXml(?:10|11)?|escapeJavaScript|htmlEscape|htmlEncode|forHtml\w*|forJavaScript|forXml\w*|sanitize|escapeEcmaScript)$/.test(name)) return ['CWE-79']
  if (/^(?:htmlEncodeDoubleQuotes|htmlEncodeAngleBracketsAndDoubleQuotes|encodeDoubleQuotes|escapeDoubleQuotes)$/i.test(name)) return ['CWE-79:DQ_ATTR']
  if (/^(?:htmlEncodeSingleQuotes|htmlEncodeAngleBracketsAndSingleQuotes|encodeSingleQuotes|escapeSingleQuotes)$/i.test(name)) return ['CWE-79:SQ_ATTR']
  if (name === 'encodeForSQL') return ['CWE-89']
  if (name === 'encodeForOS') return ['CWE-78']
  if (name === 'encodeForLDAP' || name === 'encodeForDN') return ['CWE-90']
  if (name === 'encodeForXPath') return ['CWE-643']
  if (/^(?:getValidFileName|getValidDirectoryPath|getName|getFileName|getBaseName)$/.test(name)) return ['CWE-22']
  return null
}
const CLEAN_RESULT = new Set(['length', 'size', 'equals', 'equalsIgnoreCase', 'isEmpty', 'contains', 'containsKey', 'startsWith', 'endsWith', 'matches', 'indexOf', 'lastIndexOf', 'compareTo', 'hashCode', 'hasMoreElements', 'hasNext', 'parseInt', 'parseLong', 'parseDouble', 'parseFloat', 'parseBoolean', 'currentTimeMillis', 'nanoTime', 'nextInt', 'nextLong', 'nextDouble', 'nextFloat', 'nextBoolean', 'nextGaussian', 'random', 'getName' /* handled by neutralizes for CWE-22 */, 'isAlphanumeric', 'isNumeric', 'getRuntime', 'getSession', 'getRequestDispatcher'])
const NUMERIC_CONV = new Set(['parseInt', 'parseLong', 'parseDouble', 'parseFloat', 'parseBoolean', 'length', 'size', 'indexOf', 'lastIndexOf', 'compareTo', 'hashCode', 'equals', 'equalsIgnoreCase', 'isEmpty', 'contains', 'startsWith', 'endsWith', 'matches', 'containsKey'])
const CONTAINER_NEW = /^(?:java\.util\.)?(?:ArrayList|LinkedList|Vector|Stack|HashSet|LinkedHashSet|TreeSet|ArrayDeque|CopyOnWriteArrayList)$/
const MAP_NEW = /^(?:java\.util\.)?(?:HashMap|LinkedHashMap|TreeMap|Hashtable|ConcurrentHashMap|WeakHashMap|Properties)$/
const NON_SQL_RECV = new Set(['MessageDigest', 'Cipher', 'Mac', 'Signature', 'writer', 'Random', 'request', 'response', 'session', 'File', 'ProcessBuilder'])
const FILE_METHODS = new Set(['exists', 'delete', 'list', 'listFiles', 'isFile', 'isDirectory', 'mkdir', 'mkdirs', 'canRead', 'canWrite', 'createNewFile', 'length', 'lastModified', 'renameTo', 'deleteOnExit', 'toPath'])
const REQUEST_SAFE_METHODS = new Set(['getSession', 'getRequestDispatcher', 'getRequestURI', 'getRequestURL', 'getContextPath', 'getServletPath', 'getMethod', 'getScheme', 'getServerName', 'getServerPort', 'getRemoteAddr', 'getLocale', 'isSecure', 'getProtocol', 'getAttribute', 'setAttribute', 'setCharacterEncoding'])
const AMBIGUOUS_SQL = new Set(['execute', 'update', 'query'])
const SQL_SINKS = new Set(['execute', 'executeQuery', 'executeUpdate', 'executeBatch', 'executeLargeUpdate', 'addBatch', 'prepareStatement', 'prepareCall', 'query', 'queryForList', 'queryForObject', 'queryForMap', 'queryForRowSet', 'queryForInt', 'queryForLong', 'update', 'batchUpdate', 'createQuery', 'createNativeQuery', 'createSQLQuery', 'nativeQuery'])
const FILE_CTORS = new Set(['FileInputStream', 'FileOutputStream', 'FileReader', 'FileWriter', 'RandomAccessFile', 'PrintWriter', 'Scanner', 'FileSystemResource'])
const WRITER_SINKS = new Set(['print', 'println', 'write', 'append', 'format', 'printf'])
const WEAK_HASH = /^(?:MD2|MD4|MD5|SHA-?1|SHA1)$/i
const WEAK_CIPHER = /^(?:DES|DESede|RC2|RC4|ARCFOUR|Blowfish|IDEA)(?:\/|$)|^(?!RSA)[A-Za-z0-9]+\/ECB(?:\/|$)|^AES$/i

// ---------------------------------------------------------------------------------------------------------
// Interpreter
// ---------------------------------------------------------------------------------------------------------
interface Frame {
  env: Env
  rets: Val[]
  depth: number
  stack: string[]
  thrown?: Val | null
  guardFlags?: Map<string, { varName: string; positive: boolean }>
}
type Flow = null | 'ret' | 'brk' | 'cont' | 'throw'

export interface JavaProjectIndex {
  /** simple class name -> methods (from every project file) */
  classes: Map<string, MethodDef[]>
  /** class name -> direct supertypes (extends/implements) */
  supers: Map<string, string[]>
  /** class name -> static/constant literal fields */
  constFields?: Map<string, Map<string, string | number | boolean>>
}

/** Parse the project's Java files once so calls into helper classes in OTHER files can be resolved (cross-file taint). */
export function buildJavaProjectIndex(files: Array<{ path: string; content: string }>): JavaProjectIndex {
  const idx: JavaProjectIndex = { classes: new Map(), supers: new Map(), constFields: new Map() }
  for (const f of files) {
    try {
      const p = new Parser(tokenize(f.content))
      p.parseCompilationUnit()
      for (const m of p.methods) {
        m.file = f.path
        if (!m.cls) continue
        const a = idx.classes.get(m.cls) ?? []
        a.push(m)
        idx.classes.set(m.cls, a)
      }
      for (const fld of p.fields) {
        if (fld.cls && fld.init?.k === 'lit' && fld.init.v !== null) {
          let cf = idx.constFields!.get(fld.cls)
          if (!cf) { cf = new Map(); idx.constFields!.set(fld.cls, cf) }
          cf.set(fld.name, fld.init.v)
        }
      }
      for (const [c, s] of p.classSupers) { idx.supers.set(c, s); if (!idx.classes.has(c)) idx.classes.set(c, []) }
    } catch { /* unparsable helper files are skipped */ }
  }
  return idx
}

export function analyzeJavaDataflow(filePath: string, content: string, ctx: { properties?: Record<string, string>; index?: JavaProjectIndex; evidenceSource?: string; lineMap?: number[] } = {}): DataflowAnalysisResult {
  const index = ctx.index
  let foreignLine: number | null = null
  /** methods of class cls (and of every subtype, for interface/base-class dispatch) named 
ame with rgc params */
  const resolveProject = (cls: string | null | undefined, name: string, argc: number): MethodDef[] => {
    if (!index || !cls || !index.classes.has(cls)) return []
    const out: MethodDef[] = []
    const want = new Set<string>([cls])
    for (const [c, sup] of index.supers) if (sup.includes(cls)) want.add(c)
    for (const c of want) for (const m of index.classes.get(c) ?? []) if (m.name === name && m.params.length === argc) out.push(m)
    return out
  }
  const projectProps: Record<string, string> = ctx.properties ?? {}
  const defLines = new Map<string, [number, number]>()
  let curRange: [number, number] | null = null
  const result: DataflowAnalysisResult = { findings: [], suppressions: [], suppressedSinkLines: new Set(), analyzedLanguage: 'java' as any }
  if (!/\bclass\b|\binterface\b|\benum\b/.test(content)) return result
  let parser: Parser
  try {
    parser = new Parser(tokenize(content))
    parser.parseCompilationUnit()
  } catch (err) {
    if (process.env.JAVA_DF_DEBUG) console.error('java parse error', filePath, String((err as Error).message))
    return result
  }
  const srcLines = (ctx.evidenceSource ?? content).split(/\r?\n/)
  const methods = parser.methods
  if (process.env.JAVA_DF_DEBUG) console.error('java methods', filePath, methods.map((m) => m.name + ':' + m.body.length).join(','))
  const byName = new Map<string, MethodDef[]>()
  for (const m of methods) { const a = byName.get(m.name) ?? []; a.push(m); byName.set(m.name, a) }

  // names that are invoked from another method body -> helpers (analyzed through their callers)
  const calledNames = new Set<string>()
  const scanCalls = (e: Expr | undefined, from: string) => {
    if (!e) return
    switch (e.k) {
      case 'call': if (e.name !== from) calledNames.add(e.name); scanCalls(e.obj ?? undefined, from); e.args.forEach((a) => scanCalls(a, from)); break
      case 'new': e.args.forEach((a) => scanCalls(a, from)); e.init?.forEach((a) => scanCalls(a, from)); break
      case 'member': scanCalls(e.obj, from); break
      case 'bin': scanCalls(e.l, from); scanCalls(e.r, from); break
      case 'un': case 'cast': case 'incdec': scanCalls(e.e, from); break
      case 'tern': scanCalls(e.c, from); scanCalls(e.a, from); scanCalls(e.b, from); break
      case 'assign': scanCalls(e.target, from); scanCalls(e.v, from); break
      case 'index': scanCalls(e.obj, from); scanCalls(e.idx, from); break
      case 'arrinit': e.items.forEach((a) => scanCalls(a, from)); break
      default:
    }
  }
  const scanStmts = (ss: Stmt[], from: string) => {
    for (const s of ss) {
      switch (s.k) {
        case 'decl': s.vars.forEach((v) => scanCalls(v.init, from)); break
        case 'expr': scanCalls(s.e, from); break
        case 'if': scanCalls(s.c, from); scanStmts(s.t, from); if (s.e) scanStmts(s.e, from); break
        case 'for': scanStmts(s.init, from); scanCalls(s.c, from); s.upd.forEach((u) => scanCalls(u, from)); scanStmts(s.body, from); break
        case 'foreach': scanCalls(s.iter, from); scanStmts(s.body, from); break
        case 'while': scanCalls(s.c, from); scanStmts(s.body, from); break
        case 'switch': scanCalls(s.e, from); s.cases.forEach((c) => scanStmts(c.body, from)); break
        case 'try': scanStmts(s.res, from); scanStmts(s.body, from); s.catches.forEach((c) => scanStmts(c.body, from)); if (s.fin) scanStmts(s.fin, from); break
        case 'ret': scanCalls(s.e, from); break
        case 'throw': scanCalls(s.e, from); break
        case 'block': scanStmts(s.body, from); break
        default:
      }
    }
  }
  for (const m of methods) scanStmts(m.body, m.name)

  const taintedKeys = new Set<string>()
  const cleanKeys = new Set<string>()
  const emitted = new Set<string>()
  const globals: Env = new Map()
  for (const f of parser.fields) {
    if (f.init) {
      try { globals.set(f.name, evalExpr(f.init, { env: new Map(), rets: [], depth: 0, stack: [] })) } catch { globals.set(f.name, unk()) }
    }
  }

  const evidenceFor = (line: number) => (srcLines[line - 1] || '').trim().slice(0, 140)

  const mapLine = (line0: number) => foreignLine ?? (ctx.lineMap ? (ctx.lineMap[line0 - 1] ?? line0) : line0)

  function emitTaint(cwe: string, api: string, line0: number, v: Taint) {
    const line = mapLine(line0)
    const key = `${cwe}:${line}`
    taintedKeys.add(key)
    if (emitted.has(key)) return
    emitted.add(key)
    const chain = [...v.hops, `L${line}:${api}`].join(' -> ')
    const interproc = v.hops.some((h) => h.startsWith('call:'))
    result.findings.push({
      rule_id: RULE_IDS[cwe],
      cwe_id: cwe,
      cwe_name: CWE_NAMES[cwe],
      severity: cwe === 'CWE-79' || cwe === 'CWE-501' ? 'MEDIUM' : 'HIGH',
      finding_class: interproc ? 'INTERPROCEDURAL_TAINT_CONFIRMED' : 'DATAFLOW_TAINT_CONFIRMED',
      line_number: line,
      evidence_line: evidenceFor(line),
      source_to_sink_trace: `${interproc ? 'Interprocedural' : 'Intraprocedural'} Java dataflow confirmed in ${filePath}:${line}: source ${v.src}@L${v.line} -> ${chain}`,
      semantic_basis: `Attacker-controlled data from ${v.src} reaches ${api} without a ${cwe}-specific neutralizer on every path (constant-folded branches and container indices resolved).`
    })
  }
  function emitPattern(cwe: string, api: string, line0: number, basis: string) {
    const line = mapLine(line0)
    const key = `${cwe}:${line}`
    taintedKeys.add(key)
    if (emitted.has(key)) return
    emitted.add(key)
    result.findings.push({
      rule_id: RULE_IDS[cwe], cwe_id: cwe, cwe_name: CWE_NAMES[cwe], severity: 'MEDIUM',
      finding_class: 'PATTERN_CANDIDATE', confidence: 'HIGH', line_number: line, evidence_line: evidenceFor(line),
      source_to_sink_trace: `Deterministic insecure-API usage in ${filePath}:${line}: ${api}`, semantic_basis: basis
    })
  }
  function checkSink(cwe: string, api: string, line0: number, vals: Val[], defRange?: [number, number]) {
    const line = mapLine(line0)
    const key = `${cwe}:${line}`
    const t = vals.map(taintOf).reduce<Taint | null>((a, b) => joinTaint(a, b), null)
    if (t && !t.san.has(cwe)) { emitTaint(cwe, api, line0, t); return }
    cleanKeys.add(key)
    if (defRange) for (let l = defRange[0]; l <= defRange[1]; l++) cleanKeys.add(`${cwe}:${l}`)
    if (t && t.san.has(cwe)) {
      result.suppressions.push({ rule_id: RULE_IDS[cwe], file_path: filePath, line_number: line, cwe_id: cwe, reason: `Tainted value is neutralized for ${cwe} (encoder/validator on every path) before ${api}.`, evidence_line: evidenceFor(line) })
    } else if (vals.some((v) => v.k !== undefined)) {
      result.suppressions.push({ rule_id: RULE_IDS[cwe], file_path: filePath, line_number: line, cwe_id: cwe, reason: `Argument to ${api} is a compile-time constant on every reachable path (no attacker-controlled data).`, evidence_line: evidenceFor(line) })
    }
  }

  const qualName = (e: Expr | null): string | null => {
    if (!e) return null
    if (e.k === 'id') return e.name
    if (e.k === 'member') { const q = qualName(e.obj); return q ? `${q}.${e.name}` : null }
    return null
  }
  const truthy = (v: Val): boolean | undefined => {
    if (typeof v.k === 'boolean') return v.k
    if (typeof v.k === 'number') return v.k !== 0
    return undefined
  }
  const numOf = (v: Val): number | undefined => (typeof v.k === 'number' ? v.k : v.ch && typeof v.k === 'string' && v.k.length === 1 ? v.k.charCodeAt(0) : undefined)

  function evalBin(op: string, l: Val, r: Val, line: number, text: string): Val {
    const t = joinTaint(taintOf(l), taintOf(r))
    const base: Val = { t, weakRand: l.weakRand || r.weakRand }
    if (op === '&&' || op === '||') {
      const a = truthy(l)
      const b = truthy(r)
      if (op === '&&') { if (a === false || b === false) return { t: null, k: false }; if (a === true && b === true) return { t: null, k: true } }
      else { if (a === true || b === true) return { t: null, k: true }; if (a === false && b === false) return { t: null, k: false } }
      return { t: null }
    }
    if (op === 'instanceof') return { t: null }
    if (op === '==' || op === '!=') {
      let eq: boolean | undefined
      if (l.isNull && r.isNull) eq = true
      else if ((l.isNull && (r.k !== undefined || r.list || r.map)) || (r.isNull && (l.k !== undefined || l.list || l.map))) eq = false
      else if (l.k !== undefined && r.k !== undefined) {
        const ln = numOf(l)
        const rn = numOf(r)
        eq = ln !== undefined && rn !== undefined ? ln === rn : l.k === r.k
      }
      if (eq === undefined) return { t: null }
      return { t: null, k: op === '==' ? eq : !eq }
    }
    if (op === '<' || op === '>' || op === '<=' || op === '>=') {
      const a = numOf(l)
      const b = numOf(r)
      if (a === undefined || b === undefined) return { t: null }
      return { t: null, k: op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b }
    }
    if (op === '+') {
      if (l.k !== undefined && r.k !== undefined) {
        if ((typeof l.k === 'string' && !l.ch) || (typeof r.k === 'string' && !r.ch)) return constVal(String(l.k) + String(r.k))
        const a = numOf(l)
        const b = numOf(r)
        if (a !== undefined && b !== undefined) return constVal(a + b)
        return constVal(String(l.k) + String(r.k))
      }
      if (!taintOf(l)) {
        if (l.urlOriginPinned) {
          return { ...base, urlOriginPinned: true, hasHttpScheme: true, hasTrustedHost: true }
        }
        if (!taintOf(r)) {
          const lStr = l.k !== undefined ? String(l.k) : ''
          const rStr = r.k !== undefined ? String(r.k) : ''
          const hasHttpScheme = l.hasHttpScheme || /^https?:\/\//i.test(lStr)
          const hasTrustedHost = l.hasTrustedHost || r.hasTrustedHost || (hasHttpScheme && /^[A-Za-z0-9.-]+(?::\d+)?/.test(rStr))
          const urlOriginPinned = Boolean(hasHttpScheme && hasTrustedHost && (rStr.includes('/') || (r.k === undefined && lStr.includes(':')) || (rStr.length > 0 && r.hasTrustedHost)))
          if (hasHttpScheme || hasTrustedHost || urlOriginPinned) {
            return { ...base, ...(hasHttpScheme ? { hasHttpScheme } : {}), ...(hasTrustedHost ? { hasTrustedHost } : {}), ...(urlOriginPinned ? { urlOriginPinned } : {}) }
          }
        }
      }
      return base
    }
    const a = numOf(l)
    const b = numOf(r)
    if (a !== undefined && b !== undefined) {
      switch (op) {
        case '-': return { t: null, k: a - b }
        case '*': return { t: null, k: a * b }
        case '/': return b === 0 ? { t: null } : { t: null, k: Number.isInteger(a) && Number.isInteger(b) ? Math.trunc(a / b) : a / b }
        case '%': return b === 0 ? { t: null } : { t: null, k: a % b }
        case '<<': return { t: null, k: a << b }
        case '&': return { t: null, k: a & b }
        case '|': return { t: null, k: a | b }
        case '^': return { t: null, k: a ^ b }
        default:
      }
    }
    return { t: null }
  }

  function inlineCall(m: MethodDef, args: Val[], recv: Val | null, fr: Frame, line: number): Val {
    if (fr.depth >= 4 || fr.stack.includes(m.name)) return unionVals([...(recv ? [recv] : []), ...args])
    const env: Env = new Map(globals)
    m.params.forEach((p, i) => {
      const a = args[i] ? cloneVal(args[i]) : unk()
      if (a.t) a.t.hops.push(`call:${m.name}(${p.name})@L${line}`)
      env.set(p.name, a)
    })
    const sub: Frame = { env, rets: [], depth: fr.depth + 1, stack: [...fr.stack, m.name], guardFlags: new Map() }
    const prevForeign = foreignLine
    if (m.file && m.file !== filePath) foreignLine = foreignLine ?? line
    try { execBlock(m.body, sub) } finally { foreignLine = prevForeign }
    if (sub.rets.length === 0) return unk()
    return sub.rets.slice(1).reduce((a, b) => joinVal(a, b), sub.rets[0])
  }

  function listGet(v: Val, idx: Val): Val {
    if (!v.list) return { t: taintOf(v) }
    const i = numOf(idx)
    if (i !== undefined && i >= 0 && i < v.list.length) return cloneVal(v.list[i])
    return collapse(v)
  }

  function evalCall(e: Extract<Expr, { k: 'call' }>, fr: Frame): Val {
    const q = qualName(e.obj)
    const recv = e.obj ? evalExpr(e.obj, fr) : null
    const args = e.args.map((a) => evalExpr(a, fr))
    const name = e.name
    const line = e.line
    const recvTaint = recv ? taintOf(recv) : null

    // ---- sinks (checked before any modelling) ----
    const sqlHint = !AMBIGUOUS_SQL.has(name) || /Statement|Template|Connection|EntityManager|Session|Jdbc|Dao|Repository|Query/i.test(recv?.cls ?? '') || /template|statement|stmt|jdbc|conn|entitymanager|session|\bem\b|dao/i.test(q ?? '')
    if (SQL_SINKS.has(name) && sqlHint && args.length > 0 && !args[0].list && recv?.cls !== 'sb' && !NON_SQL_RECV.has(recv?.cls ?? '')) {
      const looksSql = args[0].k === undefined || typeof args[0].k === 'string'
      if (looksSql) checkSink('CWE-89', `${name}()`, line, [args[0]], e.args[0].k === 'id' ? defLines.get((e.args[0] as { name: string }).name) : undefined)
    }
    if (name === 'exec' && args.length > 0 && recv !== null) checkSink('CWE-78', 'Runtime.exec()', line, args)
    if (name === 'command' && args.length > 0 && recv?.cls === 'ProcessBuilder') checkSink('CWE-78', 'ProcessBuilder.command()', line, args)
    if (WRITER_SINKS.has(name) && recv?.cls === 'writer' && args.length > 0) {
      const dataArgs = name === 'format' || name === 'printf' ? args : [args[0]]
      const flattenConcat = (ex: Expr): Expr[] => (ex.k === 'bin' && ex.op === '+' ? [...flattenConcat(ex.l), ...flattenConcat(ex.r)] : [ex])
      const isInsideQuotedHtmlAttr = (ex: Expr, qChar: '"' | "'"): boolean => {
        const leaves = flattenConcat(ex)
        let prefix = ''
        let sawTainted = false
        for (let idx = 0; idx < leaves.length; idx++) {
          const v = evalExpr(leaves[idx], fr)
          if (!taintOf(v)) {
            if (v.k !== undefined) prefix += String(v.k)
            continue
          }
          sawTainted = true
          const attrRe = qChar === '"'
            ? /<[a-zA-Z][a-zA-Z0-9:-]*(?:\s+[^>]*)?\s([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*"[^"]*$/
            : /<[a-zA-Z][a-zA-Z0-9:-]*(?:\s+[^>]*)?\s([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*'[^']*$/
          const openM = attrRe.exec(prefix)
          if (!openM) return false
          const attrName = openM[1].toLowerCase()
          if (/^on/.test(attrName) || /^(?:href|src|action|formaction|data|style|srcdoc)$/.test(attrName)) return false
          let closed = false
          for (let j = idx + 1; j < leaves.length; j++) {
            const nv = evalExpr(leaves[j], fr)
            if (nv.k !== undefined) {
              const s = String(nv.k)
              const qIdx = s.indexOf(qChar)
              const gtIdx = s.indexOf('>')
              if (qIdx >= 0 && (gtIdx < 0 || qIdx <= gtIdx)) { closed = true; break }
              if (gtIdx >= 0) return false
            }
          }
          if (!closed) return false
        }
        return sawTainted
      }
      const addSanToVal = (v: Val, cwe: string) => {
        if (v.t) v.t.san.add(cwe)
        if (v.list) v.list.forEach((x) => addSanToVal(x, cwe))
        if (v.map) v.map.forEach((x) => addSanToVal(x, cwe))
      }
      const resolvedArgs = dataArgs.map((a, idx) => {
        const rawExpr = name === 'format' || name === 'printf' ? e.args[idx] : e.args[0]
        const t = taintOf(a)
        if (!t || !rawExpr) return a
        const dqOk = t.san.has('CWE-79:DQ_ATTR') && isInsideQuotedHtmlAttr(rawExpr, '"')
        const sqOk = t.san.has('CWE-79:SQ_ATTR') && isInsideQuotedHtmlAttr(rawExpr, "'")
        if (!dqOk && !sqOk) return a
        const c = cloneVal(a)
        addSanToVal(c, 'CWE-79')
        return c
      })
      checkSink('CWE-79', `${name}()`, line, resolvedArgs)
    }
    if ((name === 'setAttribute' || name === 'putValue') && args.length >= 2) checkSink('CWE-501', `${name}()`, line, [args[0], args[1]])
    if (name === 'search' && args.length >= 2 && (/DirContext|LdapContext|LdapTemplate|LdapOperations|Ldap/i.test(recv?.cls ?? '') || /ldap|dirctx|dircontext/i.test(q ?? ''))) checkSink('CWE-90', 'DirContext.search()', line, args.slice(0, 3).filter((a) => !a.list || true))
    if ((name === 'evaluate' || name === 'compile') && args.length >= 1 && recv && (/XPath/i.test(recv.cls ?? '') || /xpath|\bxp\b/i.test(q ?? ''))) checkSink('CWE-643', `XPath.${name}()`, line, [args[0]])
    if (q && /(?:^|\.)Paths$/.test(q) && name === 'get' && args.length > 0) checkSink('CWE-22', 'Paths.get()', line, args)
    if (q && /(?:^|\.)Files$/.test(q) && args.length > 0 && /^(?:newInputStream|newOutputStream|newBufferedReader|newBufferedWriter|readAllBytes|readAllLines|readString|write|writeString|delete|deleteIfExists|copy|move|lines|list|walk|createFile|createDirectory)$/.test(name)) checkSink('CWE-22', `Files.${name}()`, line, [args[0]])
    if (name === 'sendRedirect' && args.length > 0 && (recv?.cls === 'response' || /response|resp/i.test(q ?? ''))) {
      const targetVal = cloneVal(args[0])
      const markRedirectSafe = (v: Val) => {
        if (v.t) v.t.san.add('CWE-601')
        if (v.list) v.list.forEach(markRedirectSafe)
        if (v.map) v.map.forEach(markRedirectSafe)
      }
      if (targetVal.urlOriginPinned) markRedirectSafe(targetVal)
      checkSink('CWE-601', 'sendRedirect()', line, [targetVal])
    }
    if (name === 'getResourceAsStream' && args.length > 0) checkSink('CWE-22', 'getResourceAsStream()', line, [args[0]])

    // ---- insecure-API facts ----
    if (name === 'getInstance' && q && /(?:^|\.)(?:MessageDigest|Cipher|Mac|Signature)$/.test(q)) {
      const cls = q.split('.').pop()!
      if (cls === 'MessageDigest' && typeof args[0]?.k === 'string' && WEAK_HASH.test(args[0].k)) emitPattern('CWE-328', `MessageDigest.getInstance("${args[0].k}")`, line, `MessageDigest selects the collision-broken hash ${args[0].k}.`)
      if (cls === 'Cipher' && typeof args[0]?.k === 'string' && WEAK_CIPHER.test(args[0].k)) emitPattern('CWE-327', `Cipher.getInstance("${args[0].k}")`, line, `Cipher transformation ${args[0].k} is a broken algorithm or uses ECB mode.`)
      return { t: null, cls }
    }
    if (q && /(?:^|\.)Math$/.test(q) && name === 'random') {
      emitPattern('CWE-330', 'Math.random()', line, 'Math.random() is a non-cryptographic PRNG (java.util.Random); use SecureRandom for security-relevant values.')
      return { t: null, weakRand: true }
    }
    if (recv?.cls === 'Random' && /^next(?:Int|Long|Double|Float|Boolean|Gaussian|Bytes)$/.test(name)) {
      emitPattern('CWE-330', `java.util.Random.${name}()`, line, 'java.util.Random is a non-cryptographic PRNG; use java.security.SecureRandom for security-relevant values.')
      return { t: null, weakRand: true }
    }
    if (name === 'current' && q && /ThreadLocalRandom$/.test(q)) return { t: null, cls: 'Random' }
    if ((name === 'getInstance' || name === 'getInstanceStrong') && q && /(?:^|\.)SecureRandom$/.test(q)) return { t: null, cls: 'SecureRandom' }
    if (name === 'getProperty' && args.length >= 1 && (recv?.map !== undefined || q !== null || recv !== null)) {
      const key = args[0].k !== undefined ? String(args[0].k) : null
      const hit = key !== null ? projectProps[key] : undefined
      if (hit !== undefined) return constVal(hit)
      return unk() // unresolved configuration value: the declared default is NOT assumed to be the deployed value
    }
    if (name === 'getWriter' || (name === 'getOutputStream' && recv?.cls === 'response')) return { t: null, cls: 'writer' }
    if (name === 'getServerName' && (recv?.cls === 'request' || (recv !== null && recv.t === null && q !== null && /request|req$/i.test(q)))) {
      return { t: null, hasTrustedHost: true }
    }
    if (name === 'getRuntime') return { t: null, cls: 'Runtime' }
    if (name === 'getSession') return { t: null, cls: 'session' }

    // ---- sources ----
    if (recv?.cls === 'reqwrap' && !REQUEST_SAFE_METHODS.has(name)) {
      return { t: { src: `${q ?? 'request-wrapper'}.${name}() (wrapper around the HTTP request)`, line, san: new Set(), hops: [] } }
    }
    if (recv?.cls === 'File' && FILE_METHODS.has(name)) checkSink('CWE-22', `File.${name}()`, line, [recv])
    if (SOURCE_METHODS.has(name) && (recv?.cls === 'request' || (recv !== null && recv.t === null && q !== null && /request|req$/i.test(q)))) {
      return { t: { src: `request.${name}()`, line, san: new Set(), hops: [] } }
    }

    // ---- neutralizers (checked before inlining so known encoder APIs neutralize instead of propagating replace()-taint) ----
    const neu = neutralizes(name)
    if (neu && args.length > 0 && !(name === 'getName' && recv && args.length === 0)) {
      const src = args[args.length === 1 ? 0 : args.length - 1]
      const out = collapse(src)
      if (out.t) neu.forEach((c) => out.t!.san.add(c))
      return out
    }
    if (neu && args.length === 0 && recv && (name === 'getName' || name === 'getFileName' || name === 'getBaseName')) {
      const out = collapse(recv)
      if (out.t) neu.forEach((c) => out.t!.san.add(c))
      return out
    }

    // ---- project classes in other files (static calls, typed receivers, interface/base-class dispatch) ----
    if (index && !(recv && (recv.list || recv.map || recv.cls === 'sb' || recv.cls === 'request' || recv.cls === 'response' || recv.cls === 'writer'))) {
      const cn = recv?.cls ?? (q ? q.split('.').pop()! : null)
      const pm = resolveProject(cn, name, args.length)
      if (pm.length > 0 && !byName.get(name)?.some((m) => m.params.length === args.length && m.cls === cn)) {
        const outs = pm.slice(0, 4).map((m) => inlineCall(m, args, recv, fr, line))
        return outs.slice(1).reduce((a, b) => joinVal(a, b), outs[0])
      }
    }

    // ---- same-file methods (helper classes included) ----
    if (!(recv && (recv.list || recv.map || recv.cls === 'sb' || recv.cls === 'request' || recv.cls === 'response' || recv.cls === 'writer'))) {
      const cands = byName.get(name)?.filter((m) => m.params.length === args.length)
      if (cands && cands.length >= 1 && (q === null || !/^(?:java|javax|org|com)\./.test(q))) return inlineCall(cands[0], args, recv, fr, line)
    }

    // ---- containers / builders ----
    if (recv?.cls === 'sb') {
      const target = e.obj && e.obj.k === 'id' ? e.obj.name : null
      if (/^(?:append|insert|replace|reverse|delete|deleteCharAt|setLength|setCharAt)$/.test(name)) {
        const added = name === 'insert' ? args[args.length - 1] ?? unk() : args[0] ?? unk()
        const nv: Val = { t: joinTaint(taintOf(recv), taintOf(added)), cls: 'sb' }
        if (name === 'append' && recv.k !== undefined && added.k !== undefined) nv.k = String(recv.k) + String(added.k)
        if (target) fr.env.set(target, nv)
        return cloneVal(nv)
      }
      if (name === 'toString' || name === 'substring') return { t: taintOf(recv), k: name === 'toString' ? recv.k : undefined }
      if (name === 'length') return { t: null }
    }
    if (recv?.list) {
      const target = e.obj && e.obj.k === 'id' ? e.obj.name : null
      const lst = recv.list
      const apply = (nv: Val) => { if (target) fr.env.set(target, nv) }
      switch (name) {
        case 'add': case 'addElement': case 'push': case 'offer': case 'addLast': case 'addFirst': {
          if (args.length === 2) { const i = numOf(args[0]); const nl = [...lst]; if (i !== undefined && i >= 0 && i <= nl.length) nl.splice(i, 0, args[1]); else nl.push(args[1]); apply({ ...recv, list: nl }) }
          else apply({ ...recv, list: [...lst, args[0] ?? unk()] })
          return { t: null, k: true }
        }
        case 'addAll': { apply({ ...recv, list: [...lst, ...(args[args.length - 1]?.list ?? [collapse(args[args.length - 1] ?? unk())])] }); return { t: null } }
        case 'remove': case 'removeElementAt': case 'pop': case 'poll': {
          const i = numOf(args[0] ?? unk())
          if (args[0] && i !== undefined && typeof args[0].k === 'number' && i >= 0 && i < lst.length) { const nl = [...lst]; const [gone] = nl.splice(i, 1); apply({ ...recv, list: nl }); return cloneVal(gone) }
          if (args.length === 0 && lst.length > 0) { const nl = [...lst]; const gone = name === 'pop' ? nl.pop()! : nl.shift()!; apply({ ...recv, list: nl }); return cloneVal(gone) }
          return collapse(recv)
        }
        case 'get': case 'elementAt': case 'getFirst': case 'getLast': case 'peek': case 'element':
          return args.length ? listGet(recv, args[0]) : name === 'getLast' ? cloneVal(lst[lst.length - 1] ?? unk()) : cloneVal(lst[0] ?? unk())
        case 'set': { const i = numOf(args[0] ?? unk()); if (i !== undefined && i >= 0 && i < lst.length) { const nl = [...lst]; nl[i] = args[1] ?? unk(); apply({ ...recv, list: nl }) } else apply({ ...recv, list: [collapse({ t: null, list: [...lst, args[1] ?? unk()] })] }); return { t: null } }
        case 'clear': apply({ ...recv, list: [] }); return { t: null }
        case 'size': case 'isEmpty': case 'contains': case 'indexOf': return { t: null }
        case 'iterator': case 'listIterator': case 'stream': case 'toArray': case 'subList': case 'clone': return { t: null, list: lst.map(cloneVal) }
        default: return collapse(recv)
      }
    }
    if (recv?.map) {
      const target = e.obj && e.obj.k === 'id' ? e.obj.name : null
      const apply = (nv: Val) => { if (target) fr.env.set(target, nv) }
      const keyOf = (v: Val | undefined): string | null => (v && v.k !== undefined ? String(v.k) : null)
      switch (name) {
        case 'put': case 'setProperty': {
          const k = keyOf(args[0])
          const nm = new Map(recv.map)
          if (k !== null) nm.set(k, args[1] ?? unk())
          else nm.set(`*${nm.size}`, args[1] ?? unk())
          apply({ ...recv, map: nm })
          return { t: null }
        }
        case 'putAll': { const nm = new Map(recv.map); nm.set(`*all${nm.size}`, collapse(args[0] ?? unk())); apply({ ...recv, map: nm }); return { t: null } }
        case 'get': case 'getOrDefault': case 'getProperty': {
          const k = keyOf(args[0])
          if (k !== null && recv.map.has(k)) return cloneVal(recv.map.get(k)!)
          const wild = [...recv.map].filter(([kk]) => kk.startsWith('*'))
          if (k !== null && wild.length === 0) return name === 'getOrDefault' || name === 'getProperty' ? cloneVal(args[1] ?? unk()) : unk()
          return collapse(recv)
        }
        case 'remove': { const k = keyOf(args[0]); const nm = new Map(recv.map); const gone = k !== null ? nm.get(k) : undefined; if (k !== null) nm.delete(k); apply({ ...recv, map: nm }); return gone ? cloneVal(gone) : unk() }
        case 'containsKey': case 'containsValue': case 'size': case 'isEmpty': return { t: null }
        case 'values': case 'entrySet': case 'keySet': return { t: null, list: [...recv.map.values()].map(cloneVal) }
        case 'clear': apply({ ...recv, map: new Map() }); return { t: null }
        default: return collapse(recv)
      }
    }

    // ---- constant folding on string receivers ----
    if (recv && recv.k !== undefined && !recvTaint) {
      const s = String(recv.k)
      switch (name) {
        case 'charAt': { const i = numOf(args[0] ?? unk()); if (i !== undefined && i >= 0 && i < s.length) return { t: null, k: s[i], ch: true } ; break }
        case 'length': return { t: null, k: s.length }
        case 'toString': case 'trim': case 'intern': case 'strip': return { t: null, k: name === 'trim' || name === 'strip' ? s.trim() : s, ch: recv.ch }
        case 'toUpperCase': return { t: null, k: s.toUpperCase() }
        case 'toLowerCase': return { t: null, k: s.toLowerCase() }
        case 'substring': { const a = numOf(args[0] ?? unk()); const b = args[1] ? numOf(args[1]) : s.length; if (a !== undefined && b !== undefined) return { t: null, k: s.substring(a, b) }; break }
        case 'equals': { if (args[0]?.k !== undefined) return { t: null, k: String(args[0].k) === s } ; break }
        case 'equalsIgnoreCase': { if (args[0]?.k !== undefined) return { t: null, k: String(args[0].k).toLowerCase() === s.toLowerCase() }; break }
        case 'concat': { if (args[0]?.k !== undefined) return { t: null, k: s + String(args[0].k) }; break }
        default:
      }
    }
    if (q && /(?:^|\.)String$/.test(q) && name === 'valueOf' && args[0]?.k !== undefined) return { t: null, k: String(args[0].k) }
    if (q && /(?:^|\.)(?:Integer|Long|Double)$/.test(q) && /^(?:parse\w+|valueOf)$/.test(name)) return { t: null }

    // ---- value-class results that cannot carry attacker text ----
    if (NUMERIC_CONV.has(name) && !(name === 'equals' && false)) return { t: null }
    if (name === 'getRequestDispatcher') return { t: null }
    if (name === 'nextElement' || name === 'next') return recv ? collapse(recv) : unk()

    // ---- conservative default: unknown callee propagates receiver/argument taint ----
    const out = unionVals([...(recv ? [recv] : []), ...args])
    if (out.t && recv?.t && out.t === null) return out
    if (name === 'toString' && recv && recv.k !== undefined) return { t: out.t, k: recv.k }
    return out
  }

  function evalExpr(e: Expr, fr: Frame): Val {
    switch (e.k) {
      case 'lit': return e.v === null ? { t: null, isNull: true } : constVal(e.v, e.ch)
      case 'id': {
        if (fr.env.has(e.name)) return cloneVal(fr.env.get(e.name)!)
        if (globals.has(e.name)) return cloneVal(globals.get(e.name)!)
        return { t: null, cls: e.name }
      }
      case 'member': {
        // resolve static/constant fields from project helper classes when indexed (e.g. FileConstants.HTTP_PREFIX)
        if (e.obj.k === 'id' && index?.constFields?.get(e.obj.name)?.has(e.name)) {
          return constVal(index.constFields.get(e.obj.name)!.get(e.name)!)
        }
        // symbolic enum / static-final constant: Type.NAME is a distinct constant (equal only to itself)
        if (e.obj.k === 'id' && /^[A-Z]/.test(e.obj.name) && /^[A-Z][A-Z0-9_]*$/.test(e.name) && !fr.env.has(e.obj.name) && !globals.has(e.obj.name)) return constVal(`enum:${e.obj.name}.${e.name}`)
        const base = evalExpr(e.obj, fr)
        if (e.name === 'length' && base.list) return constVal(base.list.length)
        if (base.t || base.list || base.map) return collapse(base)
        return { t: null }
      }
      case 'call': return evalCall(e, fr)
      case 'new': {
        const args = e.args.map((a) => evalExpr(a, fr))
        const simple = e.type.split('.').pop() || e.type
        if (e.type.endsWith('[]')) {
          const items = (e.init ?? []).map((x) => evalExpr(x, fr))
          if (e.init && e.init.length > 0) return { t: null, list: items }
          return { t: null, list: [] }
        }
        if (FILE_CTORS.has(simple) && args.length > 0) {
          if (simple === 'PrintWriter' && args[0].cls === 'writer') return { t: null, cls: 'writer' }
          if (simple === 'PrintWriter' && args[0].k === undefined && !args[0].t) return { t: null, cls: 'writer' }
          if (simple === 'Scanner' && args[0].k === undefined) return unionVals(args)
          checkSink('CWE-22', `new ${simple}()`, e.line, [args[0]])
          return unionVals(args)
        }
        if (simple === 'ProcessBuilder') { checkSink('CWE-78', 'new ProcessBuilder()', e.line, args); return { ...unionVals(args), cls: 'ProcessBuilder' } }
        if (/^(?:Random)$/.test(simple) && !/SecureRandom/.test(e.type)) return { t: null, cls: 'Random' }
        if (simple === 'SecureRandom') return { t: null, cls: 'SecureRandom' }
        if (CONTAINER_NEW.test(e.type)) {
          const init = args.length && args[0].list ? args[0].list.map(cloneVal) : args.length && (args[0].t) ? [collapse(args[0])] : []
          return { t: null, list: init }
        }
        if (MAP_NEW.test(e.type)) return { t: null, map: new Map() }
        if (/^(?:StringBuilder|StringBuffer)$/.test(simple)) {
          const a = args[0]
          return { t: a ? taintOf(a) : null, k: a ? (a.k !== undefined ? String(a.k) : undefined) : '', cls: 'sb' }
        }
        if (simple === 'String' && args.length > 0) {
          const a = args[0]
          if (a.k !== undefined && !a.list) return { t: null, k: String(a.k) }
          return collapse(unionVals(args))
        }
        if (simple === 'File' || simple === 'URL' || simple === 'URI') return { ...unionVals(args), cls: simple === 'File' ? 'File' : undefined }
        if (index && index.classes.has(simple)) {
          const ctors = resolveProject(simple, simple, args.length)
          if (ctors.length) inlineCall(ctors[0], args, null, fr, e.line)
          return { t: null, cls: simple }
        }
        // an object constructed from the HTTP request is an opaque request wrapper: its getters return request data
        if (args.some((a) => a.cls === 'request' || a.cls === 'reqwrap')) return { t: null, cls: 'reqwrap' }
        // user-defined helper class (same file): keep as opaque object; methods resolved by name
        if (e.anon) return { t: null, cls: simple }
        const ctor = byName.get(simple)?.filter((m) => m.params.length === args.length)
        if (ctor && ctor.length) inlineCall(ctor[0], args, null, fr, e.line)
        return { ...unionVals(args), cls: simple }
      }
      case 'arrinit': return { t: null, list: e.items.map((x) => evalExpr(x, fr)) }
      case 'index': {
        const o = evalExpr(e.obj, fr)
        const i = evalExpr(e.idx, fr)
        return o.list ? listGet(o, i) : collapse(o)
      }
      case 'bin': {
        if (e.op === '&&' || e.op === '||') {
          const l = evalExpr(e.l, fr)
          const tv = truthy(l)
          if (e.op === '&&' && tv === false) return { t: null, k: false }
          if (e.op === '||' && tv === true) return { t: null, k: true }
          const r = evalExpr(e.r, fr)
          return evalBin(e.op, l, r, e.line, '')
        }
        return evalBin(e.op, evalExpr(e.l, fr), evalExpr(e.r, fr), e.line, '')
      }
      case 'un': {
        const v = evalExpr(e.e, fr)
        if (e.op === '!') { const tv = truthy(v); return tv === undefined ? { t: null } : { t: null, k: !tv } }
        if (e.op === '-' && typeof v.k === 'number') return { t: null, k: -v.k }
        return e.op === '-' || e.op === '+' || e.op === '~' ? { t: null } : v
      }
      case 'tern': {
        const c = evalExpr(e.c, fr)
        const tv = truthy(c)
        if (tv === true) return evalExpr(e.a, fr)
        if (tv === false) return evalExpr(e.b, fr)
        return joinVal(evalExpr(e.a, fr), evalExpr(e.b, fr))
      }
      case 'cast': {
        const v = evalExpr(e.e, fr)
        if (/^(?:int|long|short|byte|double|float|char|boolean|Integer|Long|Double|Boolean)$/.test(e.type)) {
          if (typeof v.k === 'number' || typeof v.k === 'boolean') return { t: null, k: /^(?:int|long|short|byte|Integer|Long)$/.test(e.type) && typeof v.k === 'number' ? Math.trunc(v.k) : v.k, ch: e.type === 'char' ? true : undefined }
          return { t: null }
        }
        return v
      }
      case 'incdec': {
        if (e.e.k === 'id') { const cur = fr.env.get(e.e.name); if (cur && typeof cur.k === 'number') fr.env.set(e.e.name, { t: null, k: cur.k + 1 }); else if (cur) fr.env.set(e.e.name, { ...cur, k: undefined }) }
        return { t: null }
      }
      case 'assign': {
        const rhs = evalExpr(e.v, fr)
        assignTo(e.target, e.op, rhs, fr, e.line, e.v)
        return cloneVal(rhs)
      }
      default: return unk()
    }
  }

  function evalStaticConst(e: Expr, fr: Frame): Val | null {
    if (e.k === 'lit') return e.v === null ? { t: null, isNull: true } : { t: null, k: e.v, ch: e.ch }
    if (e.k === 'id') {
      const v = fr.env.get(e.name) ?? globals.get(e.name)
      return v && v.k !== undefined && !taintOf(v) ? v : null
    }
    if (e.k === 'bin' && e.op === '+') {
      const l = evalStaticConst(e.l, fr)
      const r = evalStaticConst(e.r, fr)
      if (l && r && l.k !== undefined && r.k !== undefined) return { t: null, k: `${l.k}${r.k}` }
    }
    return null
  }

  function isUntaintedPureExpr(e: Expr, fr: Frame): boolean {
    if (e.k === 'lit') return true
    if (e.k === 'id') {
      const v = fr.env.get(e.name) ?? globals.get(e.name)
      return !!v && !taintOf(v)
    }
    if (e.k === 'bin' && e.op === '+') {
      return isUntaintedPureExpr(e.l, fr) && isUntaintedPureExpr(e.r, fr)
    }
    return false
  }

  function extractAllowlistGuard(cond: Expr | null, fr: Frame): { varName: string; positive: boolean } | null {
    if (!cond) return null
    if (cond.k === 'un' && cond.op === '!') {
      const inner = extractAllowlistGuard(cond.e, fr)
      return inner ? { varName: inner.varName, positive: !inner.positive } : null
    }
    if (cond.k === 'bin' && (cond.op === '==' || cond.op === '!=')) {
      const lc = evalStaticConst(cond.l, fr)
      const rc = evalStaticConst(cond.r, fr)
      let idName: string | null = null
      let boolConst: boolean | null = null
      if (cond.l.k === 'id' && typeof rc?.k === 'boolean') { idName = cond.l.name; boolConst = rc.k }
      else if (cond.r.k === 'id' && typeof lc?.k === 'boolean') { idName = cond.r.name; boolConst = lc.k }
      if (idName && boolConst !== null) {
        const gf = fr.guardFlags?.get(idName)
        if (gf) {
          const wantTrue = cond.op === '==' ? boolConst : !boolConst
          return { varName: gf.varName, positive: wantTrue ? gf.positive : !gf.positive }
        }
      }
    }
    if (cond.k === 'id') {
      const gf = fr.guardFlags?.get(cond.name)
      if (gf) return { varName: gf.varName, positive: gf.positive }
    }
    if (cond.k === 'call') {
      if ((cond.name === 'equals' || cond.name === 'equalsIgnoreCase' || cond.name === 'contentEquals') && cond.obj && cond.args.length === 1) {
        if (cond.obj.k === 'id' && isUntaintedPureExpr(cond.args[0], fr)) {
          return { varName: cond.obj.name, positive: true }
        }
        if (cond.args[0].k === 'id' && isUntaintedPureExpr(cond.obj, fr)) {
          return { varName: cond.args[0].name, positive: true }
        }
      }
      if (cond.name === 'contains' && cond.obj && cond.args.length === 1 && cond.args[0].k === 'id' && cond.obj.k === 'id') {
        const recv = fr.env.get(cond.obj.name) ?? globals.get(cond.obj.name)
        if (recv && !taintOf(recv)) {
          return { varName: cond.args[0].name, positive: true }
        }
      }
    }
    if (cond.k === 'bin' && cond.op === '||') {
      const l = extractAllowlistGuard(cond.l, fr)
      const r = extractAllowlistGuard(cond.r, fr)
      if (l && r && l.varName === r.varName && l.positive && r.positive) {
        return { varName: l.varName, positive: true }
      }
    }
    if (cond.k === 'bin' && cond.op === '&&') {
      const l = extractAllowlistGuard(cond.l, fr)
      const r = extractAllowlistGuard(cond.r, fr)
      if (l && r && l.varName === r.varName && !l.positive && !r.positive) {
        return { varName: l.varName, positive: false }
      }
    }
    return null
  }

  function neutralizeGuardedVar(env: Env, varName: string) {
    const cur = env.get(varName)
    if (!cur?.t) return
    env.set(varName, { t: null, cls: cur.cls, k: cur.k })
  }

  function assignTo(target: Expr, op: string, rhs: Val, fr: Frame, line: number, rhsExprRef?: Expr) {
    if (target.k === 'id') {
      let nv = rhs
      if (op !== '=') {
        const cur = fr.env.get(target.name) ?? globals.get(target.name) ?? unk()
        nv = evalBin(op.slice(0, -1), cur, rhs, line, '')
      }
      nv = cloneVal(nv)
      defLines.set(target.name, curRange ?? [line, line])
      if (nv.t) nv.t.hops.push(`L${line}:${target.name}`)
      fr.env.set(target.name, nv)
      fr.guardFlags?.delete(target.name)
      const guard = extractAllowlistGuard(rhsExprRef ?? null, fr)
      if (guard) fr.guardFlags?.set(target.name, guard)
      return
    }
    if (target.k === 'index' && target.obj.k === 'id') {
      const cur = fr.env.get(target.obj.name)
      if (cur?.list) {
        const i = numOf(evalExpr(target.idx, fr))
        const nl = [...cur.list]
        if (i !== undefined && i >= 0 && i < nl.length) nl[i] = rhs
        else nl.push(rhs)
        fr.env.set(target.obj.name, { ...cur, list: nl })
      } else if (cur) fr.env.set(target.obj.name, joinVal(cur, { t: taintOf(rhs) }))
    }
  }

  function execBlock(stmts: Stmt[], fr: Frame): Flow {
    for (const s of stmts) {
      const f = execStmt(s, fr)
      if (f) return f
    }
    return null
  }

  function execStmt(s: Stmt, fr: Frame): Flow {
    switch (s.k) {
      case 'decl': {
        for (const v of s.vars) {
          let val: Val = unk()
          if (v.init) val = evalExpr(v.init, fr)
          else if (/^(?:java\.util\.)?(?:List|ArrayList)</.test(s.type)) val = unk()
          if (/\[\]$/.test(s.type) && !val.list) val = { ...val, list: val.t ? [collapse(val)] : [] }
          if (val.t) val.t.hops.push(`L${s.line}:${v.name}`)
          defLines.set(v.name, [s.line, s.endLine ?? s.line])
          if (s.type === 'HttpServletRequest' || /\.HttpServletRequest$/.test(s.type)) val = { ...val, cls: 'request' }
          if (!val.cls) { const dt = s.type.split('.').pop()!.replace(/<.*$/, '').replace(/\[\]$/, ''); if (/^[A-Z]/.test(dt) && !/^(?:String|Object|Integer|Long|Double|Boolean|Float|Short|Byte|Character|Number)$/.test(dt) && !val.t) val = { ...val, cls: dt } }
          if (index && !val.cls) { const tn = s.type.split('.').pop()!.replace(/<.*$/, ''); if (index.classes.has(tn)) val = { ...val, cls: tn } }
          if (/(?:^|\.)HttpServletResponse$/.test(s.type)) val = { ...val, cls: 'response' }
          if (/(?:^|\.)PrintWriter$/.test(s.type) && v.init && val.cls !== 'writer') { /* keep */ }
          fr.env.set(v.name, val)
          fr.guardFlags?.delete(v.name)
          const declGuard = v.init ? extractAllowlistGuard(v.init, fr) : null
          if (declGuard) fr.guardFlags?.set(v.name, declGuard)
        }
        return null
      }
      case 'expr': curRange = [s.line, s.endLine ?? s.line]; evalExpr(s.e, fr); return null
      case 'ret': { if (s.e) fr.rets.push(evalExpr(s.e, fr)); return 'ret' }
      case 'throw': {
        if (s.e) {
          const tv = evalExpr(s.e, fr)
          fr.thrown = joinVal(fr.thrown ?? undefined, tv)
        }
        return 'throw'
      }
      case 'break': return 'brk'
      case 'cont': return 'cont'
      case 'block': return execBlock(s.body, fr)
      case 'if': {
        const guard = extractAllowlistGuard(s.c, fr)
        const c = evalExpr(s.c, fr)
        const tv = truthy(c)
        if (tv === true) return execBlock(s.t, fr)
        if (tv === false) return s.e ? execBlock(s.e, fr) : null
        const pre = cloneEnv(fr.env)
        const preFlags = fr.guardFlags ? new Map(fr.guardFlags) : new Map<string, { varName: string; positive: boolean }>()
        if (guard?.positive === true) neutralizeGuardedVar(fr.env, guard.varName)
        const fT = execBlock(s.t, fr)
        const afterT = fr.env
        const frE: Frame = { ...fr, env: pre, guardFlags: new Map(preFlags) }
        if (guard?.positive === false) neutralizeGuardedVar(frE.env, guard.varName)
        const fE = s.e ? execBlock(s.e, frE) : null
        const afterE = frE.env
        const dead = (x: Flow) => x === 'ret' || x === 'throw'
        // Track boolean flag assignments controlled by a positive/negative allowlist check across all 4 flag idioms:
        // e.g. `boolean allowed = false; if (x.equals("a")) { allowed = true; }`
        // or   `boolean invalid = false; if (!(x.equals("a") || x.equals("b"))) { invalid = true; }`
        const tStmts = s.t.length === 1 && s.t[0].k === 'block' ? s.t[0].body : s.t
        if (guard && !s.e && !dead(fT)) {
          for (const st of tStmts) {
            if (st.k === 'expr' && st.e.k === 'assign' && st.e.op === '=' && st.e.target.k === 'id' && st.e.v.k === 'lit' && typeof st.e.v.v === 'boolean') {
              const flagName = st.e.target.name
              const assignedBool = st.e.v.v
              const prevFlag = pre.get(flagName)
              if (guard.positive && assignedBool === true && prevFlag?.k === false) {
                fr.guardFlags?.set(flagName, { varName: guard.varName, positive: true })
              } else if (!guard.positive && assignedBool === false && prevFlag?.k === true) {
                fr.guardFlags?.set(flagName, { varName: guard.varName, positive: true })
              } else if (!guard.positive && assignedBool === true && prevFlag?.k === false) {
                fr.guardFlags?.set(flagName, { varName: guard.varName, positive: false })
              } else if (guard.positive && assignedBool === false && prevFlag?.k === true) {
                fr.guardFlags?.set(flagName, { varName: guard.varName, positive: false })
              }
            }
          }
        }
        // a branch that returns/throws does not reach the join; break/continue branches DO reach the loop exit
        const out: Env = dead(fT) && dead(fE) ? cloneEnv(afterT) : dead(fT) ? cloneEnv(afterE) : dead(fE) ? cloneEnv(afterT) : joinEnv(afterT, afterE)
        afterT.clear()
        out.forEach((v, k) => afterT.set(k, v))
        return fT && fE ? fT : null
      }
      case 'for': {
        execBlock(s.init, fr)
        const pre = cloneEnv(fr.env)
        const c = s.c ? evalExpr(s.c, fr) : unk()
        if (truthy(c) === false) return null
        execBlock(s.body, fr)
        s.upd.forEach((u) => evalExpr(u, fr))
        const joined = joinEnv(pre, fr.env)
        fr.env.clear(); joined.forEach((v, k) => fr.env.set(k, v))
        return null
      }
      case 'foreach': {
        const it = evalExpr(s.iter, fr)
        const pre = cloneEnv(fr.env)
        const elem: Val = it.list ? (it.list.length ? it.list.slice(1).reduce((a, b) => joinVal(a, b), cloneVal(it.list[0])) : unk()) : collapse(it)
        fr.env.set(s.name, elem)
        execBlock(s.body, fr)
        const joined = joinEnv(pre, fr.env)
        fr.env.clear(); joined.forEach((v, k) => fr.env.set(k, v))
        return null
      }
      case 'while': {
        const pre = cloneEnv(fr.env)
        const c = evalExpr(s.c, fr)
        if (truthy(c) === false) return null
        execBlock(s.body, fr)
        const joined = joinEnv(pre, fr.env)
        fr.env.clear(); joined.forEach((v, k) => fr.env.set(k, v))
        return null
      }
      case 'switch': {
        const sel = evalExpr(s.e, fr)
        const runFrom = (start: number, f: Frame): Flow => {
          for (let i = start; i < s.cases.length; i++) {
            const fl = execBlock(s.cases[i].body, f)
            if (fl === 'brk') return null
            if (fl) return fl
          }
          return null
        }
        if (sel.k !== undefined) {
          let start = -1
          for (let i = 0; i < s.cases.length && start < 0; i++) {
            const labs = s.cases[i].labels
            if (!labs) continue
            for (const l of labs) {
              const lv = l.k === 'id' && !fr.env.has(l.name) && !globals.has(l.name) && typeof sel.k === 'string' && sel.k.startsWith('enum:') ? constVal(`enum:${sel.k.slice(5).split('.')[0]}.${l.name}`) : evalExpr(l, fr)
              if (lv.k !== undefined && (String(lv.k) === String(sel.k) || (numOf(lv) !== undefined && numOf(lv) === numOf(sel)))) { start = i; break }
            }
          }
          if (start < 0) start = s.cases.findIndex((c) => c.labels === null)
          if (start < 0) return null
          return runFrom(start, fr)
        }
        let acc: Env | null = null
        const base = cloneEnv(fr.env)
        for (let i = 0; i < s.cases.length; i++) {
          const f: Frame = { ...fr, env: cloneEnv(base) }
          const fl = runFrom(i, f)
          if (fl === 'ret' || fl === 'throw') continue
          acc = acc ? joinEnv(acc, f.env) : f.env
        }
        if (!s.cases.some((c) => c.labels === null)) acc = acc ? joinEnv(acc, base) : base
        if (acc) { fr.env.clear(); acc.forEach((v, k) => fr.env.set(k, v)) }
        return null
      }
      case 'try': {
        execBlock(s.res, fr)
        const pre = cloneEnv(fr.env)
        const prevThrown = fr.thrown
        fr.thrown = null
        const fb = execBlock(s.body, fr)
        const caughtVal = fr.thrown
        fr.thrown = prevThrown
        let acc: Env = fr.env
        for (const c of s.catches) {
          const catchEnv = joinEnv(pre, fr.env)
          if (c.param) catchEnv.set(c.param, caughtVal ? cloneVal(caughtVal) : unk())
          const f: Frame = { ...fr, env: catchEnv }
          const fl = execBlock(c.body, f)
          if (!fl) acc = joinEnv(acc, f.env)
        }
        fr.env.clear(); acc.forEach((v, k) => fr.env.set(k, v))
        if (s.fin) execBlock(s.fin, fr)
        return fb === 'ret' && s.catches.length === 0 ? 'ret' : null
      }
      default: return null
    }
  }

  // ---- analyze each method (entry points seed their own taint through request sources) ----
  for (const m of methods) {
    const env: Env = new Map(globals)
    const isHelper = calledNames.has(m.name)
    for (const p of m.params) {
      let v: Val = unk()
      if (/(?:^|\.)HttpServletRequest$|(?:^|\.)ServletRequest$/.test(p.type)) v = { t: null, cls: 'request' }
      else if (/(?:^|\.)HttpServletResponse$|(?:^|\.)ServletResponse$/.test(p.type)) v = { t: null, cls: 'response' }
      else if (p.annos.some((a) => /^(?:RequestParam|PathVariable|RequestBody|RequestHeader|CookieValue|ModelAttribute|QueryParam|FormParam|PathParam|HeaderParam)$/.test(a))) {
        v = { t: { src: `@${p.annos.find((a) => /^(?:RequestParam|PathVariable|RequestBody|RequestHeader|CookieValue|ModelAttribute|QueryParam|FormParam|PathParam|HeaderParam)$/.test(a))}(${p.name})`, line: m.line, san: new Set(), hops: [] } }
      }
      env.set(p.name, v)
    }
    void isHelper
    try { execBlock(m.body, { env, rets: [], depth: 0, stack: [m.name], guardFlags: new Map() }) } catch (err) { if (process.env.JAVA_DF_DEBUG) console.error('java method error', m.name, String((err as Error).stack).split('\n').slice(0, 4).join(' | ')) }
  }

  for (const k of cleanKeys) if (!taintedKeys.has(k)) result.suppressedSinkLines.add(k)
  // one suppression record per clean sink (capped by the caller)
  const seenSup = new Set<string>()
  result.suppressions = result.suppressions.filter((s) => {
    const key = `${s.cwe_id}:${s.line_number}`
    if (taintedKeys.has(key) || seenSup.has(key)) return false
    seenSup.add(key)
    return true
  })
  return result
}
