/**
 * TrePath / XTRIKE SCA Function-Level Reachability Analyzer (`TP229-SCA`).
 *
 * Determines whether vulnerable third-party components matched from lockfiles/manifests
 * are actually imported and whether their known vulnerable entrypoints/symbols are invoked
 * inside scanned application source files.
 *
 * Pure module: zero `node:*` imports.
 */
import { componentRef, type AdvisoryMatch } from './supplyChain.js'

export type ScaReachabilityStatus =
  | 'DIRECT_CALL_OBSERVED'
  | 'DIRECT_IMPORT_OBSERVED'
  | 'REACHABILITY_UNDETERMINED'
  | 'DEV_BUILD_TOOL_EXPOSURE'

export interface ScaCallSite {
  file_path: string
  line_number: number
  symbol: string
  evidence_line: string
}

export interface ScaImportSite {
  file_path: string
  line_number: number
  evidence_line: string
}

export interface ScaReachabilityResult {
  status: ScaReachabilityStatus
  call_sites: ScaCallSite[]
  import_sites: ScaImportSite[]
  note: string
}

/** Curated vulnerable API/entrypoint symbols keyed by lowercase package name. */
const VULNERABLE_SYMBOLS: Record<string, string[]> = {
  lodash: ['template', 'merge', 'mergeWith', 'defaultsDeep', 'set', 'setWith', 'zipObjectDeep', 'trim'],
  'lodash-es': ['template', 'merge', 'mergeWith', 'defaultsDeep', 'set', 'zipObjectDeep'],
  ejs: ['render', 'renderFile', 'compile'],
  jsonwebtoken: ['verify', 'decode', 'sign'],
  pyyaml: ['load', 'unsafe_load', 'full_load', 'load_all'],
  yaml: ['load', 'unsafe_load', 'loadAll', 'parse'],
  'js-yaml': ['load', 'loadAll'],
  jinja2: ['Template', 'from_string'],
  werkzeug: ['DebuggedApplication', 'send_file', 'safe_join', 'parse_options_header'],
  express: ['static', 'urlencoded', 'json', 'redirect'],
  flask: ['render_template_string', 'send_file', 'send_from_directory'],
  qs: ['parse', 'stringify'],
  axios: ['get', 'post', 'request', 'create'],
  minimist: ['minimist'],
  handlebars: ['compile', 'precompile', 'SafeString'],
  marked: ['marked', 'parse', 'parseInline'],
  tar: ['extract', 'x', 't', 'list', 'unpack'],
  lxml: ['fromstring', 'XML', 'parse', 'XMLParser'],
  xml2js: ['parseString', 'Parser'],
  requests: ['get', 'post', 'request', 'Session'],
  django: ['mark_safe', 'raw', 'extra'],
  'serialize-javascript': ['serialize'],
  serde_yaml: ['from_str', 'from_reader', 'from_slice'],
  openssl: ['ssl', 'SslConnector', 'verify']
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function pkgAliases(pkgName: string): string[] {
  const clean = pkgName.toLowerCase()
  const list = [clean]
  if (clean.includes('/')) list.push(clean.split('/').pop()!)
  if (clean === 'pyyaml') list.push('yaml')
  if (clean.includes('-')) list.push(clean.replace(/-/g, '_'))
  return [...new Set(list)]
}

interface ParsedImports {
  defaultAliases: string[]
  namedSymbols: string[]
  starImported: boolean
  importLines: number[]
}

function scanFileImports(content: string, pkgName: string): ParsedImports {
  const aliases = pkgAliases(pkgName)
  const pat = aliases.map(escapeRegExp).join('|')
  const defaultAliases = new Set<string>()
  const namedSymbols = new Set<string>()
  let starImported = false
  const importLines: number[] = []

  const lines = content.split(/\r?\n/)
  lines.forEach((line, idx) => {
    const ln = idx + 1
    // JS/TS ESM: `import def, { a, b as c } from 'pkg'` / `import * as ns from 'pkg'`
    const esmRe = new RegExp(`^\\s*import\\s+([\\s\\S]+?)\\s+from\\s+['"](?:${pat})(?:/[^'"]*)?['"]`)
    const em = esmRe.exec(line)
    if (em) {
      importLines.push(ln)
      const clause = em[1].trim()
      const braceM = /\{([^}]*)\}/.exec(clause)
      if (braceM) {
        for (const item of braceM[1].split(',')) {
          const parts = item.trim().split(/\s+as\s+/)
          if (parts[0]) namedSymbols.add(parts[0].trim())
          if (parts[1]) namedSymbols.add(parts[1].trim())
        }
      }
      const nsM = /\*\s+as\s+([A-Za-z_$][\w$]*)/.exec(clause)
      if (nsM) defaultAliases.add(nsM[1])
      const def = clause.replace(/\{[^}]*\}/, '').replace(/\*\s+as\s+[A-Za-z_$][\w$]*/, '').replace(/,/g, '').trim()
      if (/^[A-Za-z_$][\w$]*$/.test(def)) defaultAliases.add(def)
      return
    }

    // JS/TS CommonJS: `const x = require('pkg')` or `const { a, b } = require('pkg')`
    const cjsRe = new RegExp(`(?:const|let|var)\\s+(?:(\\{[^}]+\\})|([A-Za-z_$][\\w$]*))\\s*=\\s*require\\(\\s*['"](?:${pat})(?:/[^'"]*)?['"]\\s*\\)`)
    const cm = cjsRe.exec(line)
    if (cm) {
      importLines.push(ln)
      if (cm[1]) {
        for (const item of cm[1].slice(1, -1).split(',')) {
          const parts = item.trim().split(/\s*:\s*/)
          if (parts[0]) namedSymbols.add(parts[0].trim())
        }
      }
      if (cm[2]) defaultAliases.add(cm[2])
      return
    }

    // Python: `import pkg [as alias]` or `from pkg import a, b`
    const pyImp = new RegExp(`^\\s*import\\s+(?:${pat})\\b(?:\\s+as\\s+([A-Za-z_]\\w*))?`)
    const pim = pyImp.exec(line)
    if (pim) {
      importLines.push(ln)
      defaultAliases.add(pim[1] || aliases[0])
      return
    }
    const pyFrom = new RegExp(`^\\s*from\\s+(?:${pat})(?:\\.\\w+)*\\s+import\\s+(.+)$`)
    const pfm = pyFrom.exec(line)
    if (pfm) {
      importLines.push(ln)
      const list = pfm[1].trim()
      if (list === '*') starImported = true
      else {
        for (const item of list.split(',')) {
          const orig = item.trim().split(/\s+as\s+/)[0].trim()
          if (orig) namedSymbols.add(orig)
        }
      }
      return
    }

    // Go / Rust / PHP / Java / C#
    const genRe = new RegExp(
      `(?:^\\s*import\\s+(?:([A-Za-z_]\\w*)\\s+)?"[^"]*\\b(?:${pat})[^"]*"|\\buse\\s+(?:${pat})(?:::([A-Za-z_]\\w*|\\{[^}]+\\}|\\*))?|\\b(?:using|use|import)\\s+[\\w.*]*\\b(?:${pat})\\b)`,
      'i'
    )
    const gm = genRe.exec(line)
    if (gm) {
      importLines.push(ln)
      if (gm[1]) defaultAliases.add(gm[1])
      if (gm[2]) {
        if (gm[2] === '*') starImported = true
        else namedSymbols.add(gm[2].replace(/[{}]/g, '').trim())
      }
    }
  })

  return {
    defaultAliases: [...defaultAliases],
    namedSymbols: [...namedSymbols],
    starImported,
    importLines
  }
}

export function scaMatchKey(m: AdvisoryMatch): string {
  return `${componentRef(m.component)}|${m.advisory_id}`
}

export function analyzeScaReachability(
  matches: AdvisoryMatch[],
  sourceFiles: Array<{ path: string; content: string }>
): Map<string, ScaReachabilityResult> {
  const out = new Map<string, ScaReachabilityResult>()
  const appFiles = sourceFiles.filter(
    (f) => !/(?:^|\/)(?:test|tests|__tests__|spec|cypress|e2e|node_modules|vendor)\//i.test(f.path) && !/\.(?:spec|test)\./i.test(f.path)
  )

  for (const m of matches) {
    const key = scaMatchKey(m)
    if (m.component.dev) {
      out.set(key, {
        status: 'DEV_BUILD_TOOL_EXPOSURE',
        call_sites: [],
        import_sites: [],
        note: `Dev/build dependency (${m.component.name}@${m.component.version}) in lockfile; applicable to CI/CD pipelines, build steps, and developer workstations.`
      })
      continue
    }

    const pkgLower = m.component.name.toLowerCase()
    const vulnSyms = VULNERABLE_SYMBOLS[pkgLower] || VULNERABLE_SYMBOLS[pkgLower.split('/').pop() || ''] || []
    const callSites: ScaCallSite[] = []
    const importSites: ScaImportSite[] = []

    for (const f of appFiles) {
      const imp = scanFileImports(f.content, m.component.name)
      if (imp.importLines.length === 0) continue

      const fLines = f.content.split(/\r?\n/)
      for (const ln of imp.importLines) {
        importSites.push({
          file_path: f.path,
          line_number: ln,
          evidence_line: (fLines[ln - 1] || '').trim().slice(0, 140)
        })
      }

      if (vulnSyms.length === 0 && !imp.starImported && imp.namedSymbols.length === 0 && imp.defaultAliases.length === 0) {
        continue
      }

      const candidateSyms = vulnSyms.length > 0 ? vulnSyms : imp.namedSymbols
      for (let i = 0; i < fLines.length; i++) {
        const ln = i + 1
        if (imp.importLines.includes(ln)) continue
        const lineText = fLines[i]

        // Direct call on default/module alias: e.g. `_.template(...)`, `yaml.load(...)`, `jwt.verify(...)`
        for (const alias of imp.defaultAliases) {
          for (const sym of candidateSyms) {
            const callRe = new RegExp(`\\b${escapeRegExp(alias)}\\.${escapeRegExp(sym)}\\s*\\(`)
            if (callRe.test(lineText)) {
              callSites.push({ file_path: f.path, line_number: ln, symbol: `${alias}.${sym}`, evidence_line: lineText.trim().slice(0, 140) })
            }
          }
          // Default callable export (e.g. `minimist(argv)` or `marked(input)`)
          if (pkgAliases(m.component.name).some((p) => candidateSyms.map((s) => s.toLowerCase()).includes(p))) {
            const directAliasCall = new RegExp(`\\b${escapeRegExp(alias)}\\s*\\(`)
            if (directAliasCall.test(lineText)) {
              callSites.push({ file_path: f.path, line_number: ln, symbol: alias, evidence_line: lineText.trim().slice(0, 140) })
            }
          }
        }

        // Named or star imported symbol called directly: e.g. `template(...)`, `load(...)`
        for (const sym of candidateSyms) {
          if (imp.namedSymbols.includes(sym) || imp.starImported) {
            const symCall = new RegExp(`\\b${escapeRegExp(sym)}\\s*\\(`)
            if (symCall.test(lineText)) {
              callSites.push({ file_path: f.path, line_number: ln, symbol: sym, evidence_line: lineText.trim().slice(0, 140) })
            }
          }
        }
      }
    }

    if (callSites.length > 0) {
      out.set(key, {
        status: 'DIRECT_CALL_OBSERVED',
        call_sites: callSites.slice(0, 15),
        import_sites: importSites.slice(0, 15),
        note: `Confirmed ${callSites.length} direct call site(s) invoking vulnerable API(s) of ${m.component.name} in scanned non-test source files.`
      })
    } else if (importSites.length > 0) {
      out.set(key, {
        status: 'DIRECT_IMPORT_OBSERVED',
        call_sites: [],
        import_sites: importSites.slice(0, 15),
        note: `Package ${m.component.name} is directly imported in ${importSites.length} location(s); indirect/framework/transitive call paths remain unverified.`
      })
    } else {
      out.set(key, {
        status: 'REACHABILITY_UNDETERMINED',
        call_sites: [],
        import_sites: [],
        note: `No direct imports or curated symbol calls matched in scanned non-test source files; transitive/dynamic/framework invocation was NOT resolved.`
      })
    }
  }

  return out
}
