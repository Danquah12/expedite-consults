/**
 * TP228 — JSP / JSPX / JSPF analysis.
 *
 * A JSP page is translated into the Java servlet method the container would generate, mapping every emitted Java
 * line back to the original page (`lineMap`):
 *   - HTML text becomes blank lines (keeping line numbers aligned);
 *   - scriptlets `<% ... %>` are inlined; `<%= e %>` becomes `out.print(e);`; `<%! ... %>` declarations become class
 *     members before `_jspService`;
 *   - static `<%@ include file="..." %>` directives are expanded recursively (depth <= 6, cycle-safe) when
 *     `jspFiles` is provided, with every line of an included file mapped to the `<%@ include ... %>` directive's
 *     1-based line in the main page;
 *   - `${param.x}` / `${header.x}` / `${cookie.x}` EL output becomes `out.print(...)` of the corresponding request
 *     value unless HTML-escaped by `<c:out>` (default `escapeXml="true"`) or `fn:escapeXml(...)`.
 *
 * Limits: custom tag libraries other than `c:out`, dynamic `<jsp:include>` / forwards and Struts/Spring view
 * resolution are not followed.
 */
import { analyzeJavaDataflow, type JavaProjectIndex } from './javaDataflow.js'
import type { DataflowAnalysisResult } from './dataflowEngine.js'

const CLASS_OPEN = 'public class _JspPage extends javax.servlet.http.HttpServlet {'
const SERVICE_OPEN =
  ' public void _jspService(javax.servlet.http.HttpServletRequest request, javax.servlet.http.HttpServletResponse response) throws Exception { java.io.PrintWriter out = response.getWriter(); javax.servlet.http.HttpSession session = request.getSession(); javax.servlet.ServletContext application = request.getServletContext(); '

function normalizePosix(p: string): string {
  const parts: string[] = []
  for (const seg of p.replace(/\\/g, '/').split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      if (parts.length > 0 && parts[parts.length - 1] !== '..') parts.pop()
    } else parts.push(seg)
  }
  return parts.join('/')
}

function resolveJspInclude(
  fromPath: string,
  incTarget: string,
  jspFiles: Map<string, string>
): { path: string; content: string } | null {
  const raw = incTarget.trim().replace(/\\/g, '/')
  if (!raw) return null
  const tryLookup = (cand: string) => {
    const norm = normalizePosix(cand)
    const hit = jspFiles.get(norm)
    return hit !== undefined ? { path: norm, content: hit } : null
  }
  if (raw.startsWith('/')) {
    const trimmed = raw.replace(/^\/+/, '')
    const direct = tryLookup(trimmed)
    if (direct) return direct
    // Match webroot prefix (e.g. WebContent/, src/main/webapp/) from the including page
    const webrootMatch = /^(.*?\/(?:WebContent|webapp|web|public|views))\//i.exec(fromPath.replace(/\\/g, '/'))
    if (webrootMatch) {
      const underWebroot = tryLookup(`${webrootMatch[1]}/${trimmed}`)
      if (underWebroot) return underWebroot
    }
    const topSeg = fromPath.replace(/\\/g, '/').split('/')[0]
    if (topSeg) {
      const underTop = tryLookup(`${topSeg}/${trimmed}`)
      if (underTop) return underTop
    }
    for (const [k, v] of jspFiles) {
      if (k.endsWith(`/${trimmed}`) || k === trimmed) return { path: k, content: v }
    }
    return null
  }
  const dir = fromPath.replace(/\\/g, '/').split('/').slice(0, -1).join('/')
  const rel = tryLookup(dir ? `${dir}/${raw}` : raw)
  if (rel) return rel
  const baseName = normalizePosix(raw)
  for (const [k, v] of jspFiles) {
    if (k.endsWith(`/${baseName}`)) return { path: k, content: v }
  }
  return null
}

function elToJava(expr: string): string | null {
  if (/fn:escapeXml|fn:escape|escapeXml\s*\(/i.test(expr)) return null
  const out: string[] = []
  for (const m of expr.matchAll(/\bparam(?:Values)?\s*(?:\.\s*([A-Za-z_]\w*)|\[\s*['"]([^'"]+)['"]\s*\])/g)) out.push(`request.getParameter("${m[1] || m[2]}")`)
  for (const m of expr.matchAll(/\bheader(?:Values)?\s*(?:\.\s*([A-Za-z_]\w*)|\[\s*['"]([^'"]+)['"]\s*\])/g)) out.push(`request.getHeader("${m[1] || m[2]}")`)
  for (const m of expr.matchAll(/\bcookie\s*(?:\.\s*([A-Za-z_]\w*)|\[\s*['"]([^'"]+)['"]\s*\])\s*\.\s*value/g)) out.push(`request.getHeader("Cookie")`)
  if (out.length === 0) return null
  return `out.print(${out.join(' + ')});`
}

export interface JspToJavaResult {
  java: string
  /** 1-based original page line number for each 1-based line index (`lineMap[javaLine - 1]`). */
  lineMap: number[]
}

export function jspToJava(
  src: string,
  opts: { filePath?: string; jspFiles?: Map<string, string> } = {}
): JspToJavaResult {
  const declLines: string[] = []
  const declMap: number[] = []
  const bodyLines: string[] = ['']
  const bodyMap: number[] = [1]

  const countNewlines = (s: string) => {
    let c = 0
    for (let k = 0; k < s.length; k++) if (s[k] === '\n') c++
    return c
  }

  const emitBody = (text: string, startSrcLine: number, lockTopLine: number | null) => {
    const segs = text.split('\n')
    for (let k = 0; k < segs.length; k++) {
      if (k > 0) {
        bodyLines.push('')
        bodyMap.push(lockTopLine ?? startSrcLine + k)
      } else if (segs[0].length > 0) {
        bodyMap[bodyMap.length - 1] = lockTopLine ?? startSrcLine
      }
      bodyLines[bodyLines.length - 1] += segs[k]
    }
  }

  const emitDecl = (text: string, startSrcLine: number, lockTopLine: number | null) => {
    const segs = text.split('\n')
    for (let k = 0; k < segs.length; k++) {
      declLines.push(segs[k])
      declMap.push(lockTopLine ?? startSrcLine + k)
    }
  }

  const processPage = (
    pageSrc: string,
    pagePath: string,
    lockTopLine: number | null,
    visited: Set<string>,
    depth: number
  ) => {
    const normSrc = pageSrc.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    let i = 0
    let curLine = 1
    const n = normSrc.length
    while (i < n) {
      const open = normSrc.indexOf('<%', i)
      const htmlEnd = open < 0 ? n : open
      const html = normSrc.slice(i, htmlEnd)
      if (html.length) {
        let last = 0
        for (const m of html.matchAll(/\$\{([^}]*)\}/g)) {
          const idx = m.index ?? 0
          const before = html.slice(last, idx)
          emitBody(before.replace(/[^\n]/g, ''), curLine, lockTopLine)
          curLine += countNewlines(before)
          last = idx + m[0].length
          const tagStart = html.lastIndexOf('<', idx)
          const tagEnd = html.indexOf('>', tagStart < 0 ? 0 : tagStart)
          const tag = tagStart >= 0 && (tagEnd < 0 || tagEnd > idx) ? html.slice(tagStart, tagEnd < 0 ? idx : tagEnd) : ''
          const escapedByTag = /^<c:out\b/i.test(tag) && !/escapeXml\s*=\s*["']false["']/i.test(tag)
          const code = escapedByTag ? null : elToJava(m[1])
          const elNewlines = m[0].replace(/[^\n]/g, '')
          emitBody(code ? code + elNewlines : elNewlines, curLine, lockTopLine)
          curLine += countNewlines(m[0])
        }
        const restHtml = html.slice(last)
        emitBody(restHtml.replace(/[^\n]/g, ''), curLine, lockTopLine)
        curLine += countNewlines(restHtml)
      }
      if (open < 0) break

      if (normSrc.startsWith('<%--', open)) {
        const end = normSrc.indexOf('--%>', open + 4)
        const stop = end < 0 ? n : end + 4
        const comment = normSrc.slice(open, stop)
        emitBody(comment.replace(/[^\n]/g, ''), curLine, lockTopLine)
        curLine += countNewlines(comment)
        i = stop
        continue
      }

      const end = normSrc.indexOf('%>', open + 2)
      const stop = end < 0 ? n : end + 2
      const inner = normSrc.slice(open + 2, end < 0 ? n : end)
      const directiveLine = curLine
      const kind = inner[0]

      if (kind === '@') {
        const body = inner.slice(1)
        const incMatch = /^\s*include\b[\s\S]*?\bfile\s*=\s*["']([^"']+)["']/i.exec(body)
        if (incMatch && opts.jspFiles && depth < 6) {
          const resolved = resolveJspInclude(pagePath, incMatch[1], opts.jspFiles)
          if (resolved && !visited.has(resolved.path)) {
            const nextVisited = new Set(visited)
            nextVisited.add(resolved.path)
            const incLock = lockTopLine ?? directiveLine
            processPage(resolved.content, resolved.path, incLock, nextVisited, depth + 1)
            // Separate any trailing `//` comment in included page from code that follows on the same line
            emitBody('\n', incLock, incLock)
            curLine += countNewlines(inner)
            i = stop
            continue
          }
        }
        emitBody(inner.replace(/[^\n]/g, ''), curLine, lockTopLine)
      } else if (kind === '!') {
        emitDecl(inner.slice(1), curLine, lockTopLine)
        emitBody(inner.replace(/[^\n]/g, ''), curLine, lockTopLine)
      } else if (kind === '=') {
        emitBody(`out.print(${inner.slice(1).replace(/;\s*$/, '')});`, curLine, lockTopLine)
      } else {
        emitBody(inner, curLine, lockTopLine)
      }
      curLine += countNewlines(inner)
      i = stop
    }
  }

  const entryPath = opts.filePath || '_page.jsp'
  processPage(src, entryPath, null, new Set([normalizePosix(entryPath)]), 0)

  // Assemble: class header -> hoisted <%! ... %> declarations -> _jspService(request, response) { body } }
  const allLines: string[] = [CLASS_OPEN, ...declLines, SERVICE_OPEN, ...bodyLines, ' } }']
  const lineMap: number[] = [1, ...declMap, 1, ...bodyMap, bodyMap[bodyMap.length - 1] ?? 1]
  return { java: allLines.join('\n'), lineMap }
}

export function analyzeJspDataflow(
  filePath: string,
  content: string,
  ctx: { properties?: Record<string, string>; index?: JavaProjectIndex; jspFiles?: Map<string, string> } = {}
): DataflowAnalysisResult {
  const { java, lineMap } = jspToJava(content, { filePath, jspFiles: ctx.jspFiles })
  return analyzeJavaDataflow(filePath, java, { ...ctx, evidenceSource: content, lineMap })
}
