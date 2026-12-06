/**
 * TrePath / XTRIKE Template Engine Security & Taint Analyzer (`TP229-TPL`).
 *
 * Evaluates raw/unescaped rendering sinks across auto-escaping template frameworks while
 * suppressing safe auto-escaped bindings, static string literals, partials (`<%- include(...) %>`),
 * and explicit HTML sanitizers (`HtmlEncoder`, `DOMPurify.sanitize`, `sanitizeHtml`, `escapeHtml`, `ERB::Util.html_escape`).
 *
 * Supported templates:
 *   - Razor (`.cshtml`): `@Html.Raw(...)` vs safe `@Model.*`
 *   - EJS (`.ejs`): `<%- expr %>` vs safe `<%= expr %>` and `<%- include(...) %>`
 *   - Vue SFC (`.vue`): `v-html="..."` vs safe `{{ ... }}` / `v-text`, plus `<script>` extraction helper
 *   - ERB (`.erb`): `<%== expr %>`, `<%= raw(expr) %>`, `<%= expr.html_safe %>` vs safe `<%= ... %>`
 *   - Handlebars (`.hbs`, `.handlebars`): `{{{ expr }}}` vs safe `{{ expr }}`
 *   - Twig (`.twig`): `{{ expr|raw }}` vs safe `{{ expr }}` / `{{ expr|e|raw }}`
 *
 * Pure module: zero `node:*` imports.
 */
import type { DataflowAnalysisResult, DataflowFinding, DataflowSuppression } from './dataflowEngine.js'

const SANITIZER_EXPR_RE =
  /\b(?:DOMPurify\.sanitize|sanitizeHtml|escapeHtml|HtmlEncoder\.(?:Default\.)?Encode|WebUtility\.HtmlEncode|HttpUtility\.HtmlEncode|AntiXssEncoder\.HtmlEncode|ERB::Util\.html_escape|html_escape|encodeURIComponent|escape|sanitize)\s*\(/i

const RAZOR_SOURCE_RE = /\b(?:Request|Model|ViewBag|ViewData|TempData)\b/
const EJS_SOURCE_RE = /\b(?:req|request|query|body|params|user|input|comment|html)\b/i
const ERB_SOURCE_RE = /\b(?:params|cookies|request)\b|@\w+/

function isQuotedLiteral(expr: string): boolean {
  const t = expr.trim()
  return (
    (t.startsWith('"') && t.endsWith('"') && !t.slice(1, -1).includes('"')) ||
    (t.startsWith("'") && t.endsWith("'") && !t.slice(1, -1).includes("'")) ||
    (t.startsWith('`') && t.endsWith('`') && !t.includes('${'))
  )
}

function lineNumberAt(src: string, offset: number): number {
  let ln = 1
  for (let i = 0; i < offset && i < src.length; i++) {
    if (src[i] === '\n') ln++
  }
  return ln
}

export interface VueScriptBlock {
  code: string
  startLineOffset: number
  isTs: boolean
}

/** Extracts `<script>` / `<script setup>` blocks from Vue SFCs with exact 0-based line offsets. */
export function extractVueScriptBlocks(content: string): VueScriptBlock[] {
  const out: VueScriptBlock[] = []
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(content)) !== null) {
    const attrs = m[1] || ''
    const isTs = /\blang\s*=\s*["']tsx?["']/i.test(attrs)
    const openEnd = m.index + m[0].indexOf('>') + 1
    out.push({
      code: m[2],
      startLineOffset: lineNumberAt(content, openEnd) - 1,
      isTs
    })
  }
  return out
}

export function analyzeTemplateDataflow(filePath: string, content: string): DataflowAnalysisResult {
  const lp = filePath.toLowerCase()
  const lines = content.split(/\r?\n/)
  const findings: DataflowFinding[] = []
  const suppressions: DataflowSuppression[] = []
  const suppressedSinkLines = new Set<string>()
  const seen = new Set<string>()

  const add = (f: DataflowFinding) => {
    const k = `${f.cwe_id}:${f.line_number}:${f.rule_id}`
    if (seen.has(k)) return
    seen.add(k)
    findings.push(f)
  }

  const recordSuppression = (ruleId: string, ln: number, reason: string) => {
    suppressedSinkLines.add(`CWE-79:${ln}`)
    suppressions.push({
      rule_id: ruleId,
      file_path: filePath,
      line_number: ln,
      cwe_id: 'CWE-79',
      reason,
      evidence_line: (lines[ln - 1] || '').trim().slice(0, 140)
    })
  }

  // 1. Razor (`.cshtml`)
  if (/\.cshtml$/i.test(lp)) {
    const re = /@?Html\.Raw\s*\(([^)]+)\)/g
    let m: RegExpExecArray | null
    while ((m = re.exec(content)) !== null) {
      const ln = lineNumberAt(content, m.index)
      const expr = m[1].trim()
      if (isQuotedLiteral(expr) || SANITIZER_EXPR_RE.test(expr)) {
        recordSuppression('XTRIKE-TPL-RAZOR-001', ln, 'Razor @Html.Raw renders a constant literal or HTML-encoded value.')
        continue
      }
      const hasSource = RAZOR_SOURCE_RE.test(expr)
      add({
        rule_id: 'XTRIKE-TPL-RAZOR-001',
        cwe_id: 'CWE-79',
        cwe_name: 'Cross-site Scripting (XSS)',
        severity: 'MEDIUM',
        finding_class: hasSource ? 'DATAFLOW_TAINT_CONFIRMED' : 'PATTERN_CANDIDATE',
        confidence: hasSource ? 'HIGH' : 'MEDIUM',
        line_number: ln,
        evidence_line: (lines[ln - 1] || m[0]).trim().slice(0, 180),
        source_to_sink_trace: `line ${ln}: @Html.Raw(${expr})`,
        semantic_basis: 'Razor @Html.Raw() bypasses default HTML encoding for a dynamic expression.'
      })
    }
    return { findings, suppressions, suppressedSinkLines, analyzedLanguage: 'template' }
  }

  // 2. EJS (`.ejs`)
  if (/\.ejs$/i.test(lp)) {
    const re = /<%-\s*([\s\S]*?)\s*%>/g
    let m: RegExpExecArray | null
    while ((m = re.exec(content)) !== null) {
      const ln = lineNumberAt(content, m.index)
      const expr = m[1].trim()
      // `<%- include('partials/header') %>` is an EJS partial directive, not unescaped user data
      if (/^include\s*\(/.test(expr) || isQuotedLiteral(expr) || SANITIZER_EXPR_RE.test(expr)) {
        recordSuppression('XTRIKE-TPL-EJS-001', ln, 'EJS unescaped tag is an include directive, literal, or sanitized call.')
        continue
      }
      const hasSource = EJS_SOURCE_RE.test(expr)
      add({
        rule_id: 'XTRIKE-TPL-EJS-001',
        cwe_id: 'CWE-79',
        cwe_name: 'Cross-site Scripting (XSS)',
        severity: 'MEDIUM',
        finding_class: hasSource ? 'DATAFLOW_TAINT_CONFIRMED' : 'PATTERN_CANDIDATE',
        confidence: hasSource ? 'HIGH' : 'MEDIUM',
        line_number: ln,
        evidence_line: (lines[ln - 1] || m[0]).trim().slice(0, 180),
        source_to_sink_trace: `line ${ln}: <%- ${expr.slice(0, 80)} %>`,
        semantic_basis: 'EJS `<%- ... %>` emits raw unescaped HTML without auto-escaping.'
      })
    }
    return { findings, suppressions, suppressedSinkLines, analyzedLanguage: 'template' }
  }

  // 3. Vue SFC (`.vue`)
  if (/\.vue$/i.test(lp)) {
    const re = /\bv-html\s*=\s*(?:"([^"]*)"|'([^']*)')/g
    let m: RegExpExecArray | null
    while ((m = re.exec(content)) !== null) {
      const ln = lineNumberAt(content, m.index)
      const expr = (m[1] ?? m[2] ?? '').trim()
      if (!expr || isQuotedLiteral(expr) || SANITIZER_EXPR_RE.test(expr)) {
        recordSuppression('XTRIKE-TPL-VUE-001', ln, 'Vue v-html renders a constant string or sanitized expression.')
        continue
      }
      add({
        rule_id: 'XTRIKE-TPL-VUE-001',
        cwe_id: 'CWE-79',
        cwe_name: 'Cross-site Scripting (XSS)',
        severity: 'MEDIUM',
        finding_class: 'PATTERN_CANDIDATE',
        confidence: 'HIGH',
        line_number: ln,
        evidence_line: (lines[ln - 1] || m[0]).trim().slice(0, 180),
        source_to_sink_trace: `line ${ln}: v-html="${expr.slice(0, 80)}"`,
        semantic_basis: 'Vue `v-html` binds unescaped innerHTML directly to the DOM.'
      })
    }
    return { findings, suppressions, suppressedSinkLines, analyzedLanguage: 'template' }
  }

  // 4. ERB (`.erb`)
  if (/\.erb$/i.test(lp)) {
    const eqRawRe = /<%==\s*([\s\S]*?)\s*%>/g
    let m: RegExpExecArray | null
    while ((m = eqRawRe.exec(content)) !== null) {
      const ln = lineNumberAt(content, m.index)
      const expr = m[1].trim()
      if (isQuotedLiteral(expr) || SANITIZER_EXPR_RE.test(expr)) {
        recordSuppression('XTRIKE-TPL-ERB-001', ln, 'ERB raw tag outputs literal or sanitized helper.')
        continue
      }
      add({
        rule_id: 'XTRIKE-TPL-ERB-001',
        cwe_id: 'CWE-79',
        cwe_name: 'Cross-site Scripting (XSS)',
        severity: 'MEDIUM',
        finding_class: ERB_SOURCE_RE.test(expr) ? 'DATAFLOW_TAINT_CONFIRMED' : 'PATTERN_CANDIDATE',
        confidence: 'HIGH',
        line_number: ln,
        evidence_line: (lines[ln - 1] || m[0]).trim().slice(0, 180),
        source_to_sink_trace: `line ${ln}: <%== ${expr.slice(0, 80)} %>`,
        semantic_basis: 'ERB `<%== ... %>` bypasses HTML escaping.'
      })
    }

    const helperRe = /<%=\s*([\s\S]*?)\s*%>/g
    while ((m = helperRe.exec(content)) !== null) {
      const ln = lineNumberAt(content, m.index)
      const expr = m[1].trim()
      const isRawCall = /^raw\s*\(([\s\S]+)\)$/.exec(expr)
      const isHtmlSafe = /\.html_safe\b/.test(expr)
      if (!isRawCall && !isHtmlSafe) continue
      const inner = isRawCall ? isRawCall[1].trim() : expr.replace(/\.html_safe\b/, '').trim()
      if (isQuotedLiteral(inner) || SANITIZER_EXPR_RE.test(inner)) {
        recordSuppression('XTRIKE-TPL-ERB-001', ln, 'ERB raw/html_safe wraps a static literal or sanitized value.')
        continue
      }
      add({
        rule_id: 'XTRIKE-TPL-ERB-001',
        cwe_id: 'CWE-79',
        cwe_name: 'Cross-site Scripting (XSS)',
        severity: 'MEDIUM',
        finding_class: ERB_SOURCE_RE.test(inner) ? 'DATAFLOW_TAINT_CONFIRMED' : 'PATTERN_CANDIDATE',
        confidence: 'HIGH',
        line_number: ln,
        evidence_line: (lines[ln - 1] || m[0]).trim().slice(0, 180),
        source_to_sink_trace: `line ${ln}: <%= ${expr.slice(0, 80)} %>`,
        semantic_basis: 'Rails ERB raw() / .html_safe marks dynamic content safe without escaping.'
      })
    }
    return { findings, suppressions, suppressedSinkLines, analyzedLanguage: 'template' }
  }

  // 5. Handlebars (`.hbs`, `.handlebars`)
  if (/\.(?:hbs|handlebars)$/i.test(lp)) {
    const re = /\{\{\{\s*([^}]+)\s*\}\}\}/g
    let m: RegExpExecArray | null
    while ((m = re.exec(content)) !== null) {
      const ln = lineNumberAt(content, m.index)
      const expr = m[1].trim()
      if (!expr || expr.startsWith('>') || expr.startsWith('/') || isQuotedLiteral(expr)) {
        recordSuppression('XTRIKE-TPL-HBS-001', ln, 'Handlebars triple-stash renders partial/literal.')
        continue
      }
      add({
        rule_id: 'XTRIKE-TPL-HBS-001',
        cwe_id: 'CWE-79',
        cwe_name: 'Cross-site Scripting (XSS)',
        severity: 'MEDIUM',
        finding_class: 'PATTERN_CANDIDATE',
        confidence: 'HIGH',
        line_number: ln,
        evidence_line: (lines[ln - 1] || m[0]).trim().slice(0, 180),
        source_to_sink_trace: `line ${ln}: {{{ ${expr.slice(0, 80)} }}}`,
        semantic_basis: 'Handlebars triple-stash `{{{ ... }}}` disables HTML entity escaping.'
      })
    }
    return { findings, suppressions, suppressedSinkLines, analyzedLanguage: 'template' }
  }

  // 6. Twig (`.twig`)
  if (/\.twig$/i.test(lp)) {
    const re = /\{\{\s*([^}]+?)\s*\}\}/g
    let m: RegExpExecArray | null
    while ((m = re.exec(content)) !== null) {
      const ln = lineNumberAt(content, m.index)
      const expr = m[1].trim()
      if (!/\|\s*raw\b/.test(expr)) continue
      const baseExpr = expr.split('|')[0].trim()
      if (isQuotedLiteral(baseExpr) || /\|\s*(?:e|escape)\b[\s\S]*\|\s*raw\b/.test(expr)) {
        recordSuppression('XTRIKE-TPL-TWIG-001', ln, 'Twig |raw follows escape filter or renders a literal.')
        continue
      }
      add({
        rule_id: 'XTRIKE-TPL-TWIG-001',
        cwe_id: 'CWE-79',
        cwe_name: 'Cross-site Scripting (XSS)',
        severity: 'MEDIUM',
        finding_class: 'PATTERN_CANDIDATE',
        confidence: 'HIGH',
        line_number: ln,
        evidence_line: (lines[ln - 1] || m[0]).trim().slice(0, 180),
        source_to_sink_trace: `line ${ln}: {{ ${expr.slice(0, 80)} }}`,
        semantic_basis: 'Twig `|raw` filter disables automatic contextual HTML escaping.'
      })
    }
    return { findings, suppressions, suppressedSinkLines, analyzedLanguage: 'template' }
  }

  return { findings: [], suppressions: [], suppressedSinkLines: new Set(), analyzedLanguage: 'none' }
}
