/**
 * TrePath / XTRIKE software supply-chain engine (TP228-P1-07).
 *
 * Lockfile parsing (npm package-lock v1/v2/v3, yarn v1, pnpm-lock top-level, PyPI requirements/poetry/Pipfile.lock,
 * composer.lock, Gemfile.lock, go.sum), transitive dependency graph, CycloneDX 1.5 SBOM generation, version-aware
 * advisory matching against (a) the verified local advisory table and (b) the OSV.dev authoritative dataset
 * (injectable fetch; network use is optional and its status is always reported).
 *
 * Pure module (no node:* imports).
 */
import { VERIFIED_NPM_ADVISORIES, VERIFIED_PYPI_ADVISORIES, versionInRanges, parseDeclaredVersion } from './staticSemantics.js'

export type Ecosystem = 'npm' | 'PyPI' | 'Packagist' | 'RubyGems' | 'Go' | 'crates.io'

export interface Component {
  ecosystem: Ecosystem
  name: string
  version: string
  /** true when declared by the root manifest (direct), false when pulled in transitively */
  direct: boolean
  dev: boolean
  source_file: string
  integrity?: string
  /** names (not versions) this component depends on, resolved to concrete `name@version` refs when possible */
  dependsOn: string[]
}

export const LOCKFILE_RE = /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|Pipfile\.lock|composer\.lock|Gemfile\.lock|go\.sum|Cargo\.lock)$/i

export function isLockfilePath(p: string): boolean {
  return LOCKFILE_RE.test(p) || /(^|\/)requirements[\w.-]*\.txt$/i.test(p)
}

const ref = (c: { ecosystem: Ecosystem; name: string; version: string }) => `${c.ecosystem}:${c.name}@${c.version}`

// ------------------------------------------------------------------------------------------------ npm
export function parsePackageLock(text: string, file: string): Component[] {
  let j: any
  try {
    j = JSON.parse(text)
  } catch {
    return []
  }
  const out: Component[] = []
  if (j && typeof j.packages === 'object' && j.packages) {
    const root = j.packages[''] || {}
    const directNames = new Set<string>([...Object.keys(root.dependencies || {}), ...Object.keys(root.devDependencies || {}), ...Object.keys(root.optionalDependencies || {})])
    const devRoot = new Set<string>(Object.keys(root.devDependencies || {}))
    const keys = Object.keys(j.packages).filter((k) => k)
    const byPath = new Map<string, any>(keys.map((k) => [k, j.packages[k]]))
    const nameOf = (k: string) => k.slice(k.lastIndexOf('node_modules/') + 'node_modules/'.length)
    const resolve = (fromKey: string, dep: string): string | null => {
      // Node resolution: nearest node_modules/<dep> walking up from the requiring package
      let base = fromKey
      for (;;) {
        const cand = `${base}${base ? '/' : ''}node_modules/${dep}`
        if (byPath.has(cand)) return cand
        const i = base.lastIndexOf('/node_modules/')
        if (i < 0) {
          if (base === '') return null
          base = ''
        } else base = base.slice(0, i)
      }
    }
    for (const k of keys) {
      const p = byPath.get(k)
      if (!p || !p.version || p.link) continue
      const name = p.name || nameOf(k)
      const dependsOn: string[] = []
      for (const dep of Object.keys({ ...(p.dependencies || {}), ...(p.optionalDependencies || {}) })) {
        const rk = resolve(k, dep)
        const rp = rk ? byPath.get(rk) : null
        if (rp?.version) dependsOn.push(ref({ ecosystem: 'npm', name: rp.name || dep, version: rp.version }))
      }
      out.push({
        ecosystem: 'npm',
        name,
        version: String(p.version),
        direct: k === `node_modules/${name}` && directNames.has(name),
        dev: Boolean(p.dev || (k === `node_modules/${name}` && devRoot.has(name) && !p.optional)),
        source_file: file,
        integrity: typeof p.integrity === 'string' ? p.integrity : undefined,
        dependsOn
      })
    }
  } else if (j && typeof j.dependencies === 'object') {
    // lockfileVersion 1: nested "dependencies" tree
    const walk = (deps: Record<string, any>, top: boolean) => {
      for (const [name, d] of Object.entries(deps || {})) {
        if (!d || !d.version) continue
        out.push({
          ecosystem: 'npm',
          name,
          version: String(d.version),
          direct: top,
          dev: Boolean(d.dev),
          source_file: file,
          integrity: typeof d.integrity === 'string' ? d.integrity : undefined,
          dependsOn: Object.keys(d.requires || {})
        })
        if (d.dependencies) walk(d.dependencies, false)
      }
    }
    walk(j.dependencies, true)
  }
  return out
}

export function parseYarnLock(text: string, file: string): Component[] {
  const out: Component[] = []
  const blocks = text.split(/\r?\n\r?\n/)
  for (const b of blocks) {
    const lines = b.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'))
    if (lines.length < 2 || !lines[0].endsWith(':')) continue
    const header = lines[0].slice(0, -1)
    const first = header.split(',')[0].trim().replace(/^"|"$/g, '')
    const at = first.lastIndexOf('@')
    const name = at > 0 ? first.slice(0, at) : first
    const ver = lines.map((l) => /^\s+version:?\s+"?([^"\s]+)"?/.exec(l)).find(Boolean)
    if (!name || !ver) continue
    const dependsOn: string[] = []
    let inDeps = false
    for (const l of lines.slice(1)) {
      if (/^\s{2}(dependencies|optionalDependencies):/.test(l)) inDeps = true
      else if (/^\s{2}\S/.test(l)) inDeps = false
      else if (inDeps) {
        const m = /^\s{4}"?([^"\s]+)"?\s/.exec(l)
        if (m) dependsOn.push(m[1])
      }
    }
    out.push({ ecosystem: 'npm', name, version: ver[1], direct: false, dev: false, source_file: file, dependsOn })
  }
  return out
}

// ------------------------------------------------------------------------------------------------ PyPI
export function parseRequirements(text: string, file: string): { components: Component[]; unpinned: string[] } {
  const components: Component[] = []
  const unpinned: string[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split('#')[0].trim()
    if (!line || line.startsWith('-')) continue
    const m = /^([A-Za-z0-9_.-]+)(?:\[[^\]]*\])?\s*(==|===|~=|>=|<=|>|<|!=)?\s*([0-9][0-9A-Za-z.*+!_-]*)?/.exec(line)
    if (!m) continue
    if ((m[2] === '==' || m[2] === '===') && m[3] && !m[3].includes('*')) {
      components.push({ ecosystem: 'PyPI', name: m[1].toLowerCase().replace(/_/g, '-'), version: m[3], direct: true, dev: /dev|test/i.test(file), source_file: file, dependsOn: [] })
    } else unpinned.push(m[1])
  }
  return { components, unpinned }
}

export function parsePoetryLock(text: string, file: string): Component[] {
  const out: Component[] = []
  for (const block of text.split(/\n\[\[package\]\]/).slice(1)) {
    const name = /^name\s*=\s*"([^"]+)"/m.exec(block)?.[1]
    const version = /^version\s*=\s*"([^"]+)"/m.exec(block)?.[1]
    if (!name || !version) continue
    const cat = /^category\s*=\s*"([^"]+)"/m.exec(block)?.[1]
    out.push({ ecosystem: 'PyPI', name: name.toLowerCase().replace(/_/g, '-'), version, direct: false, dev: cat === 'dev', source_file: file, dependsOn: [] })
  }
  return out
}

export function parsePipfileLock(text: string, file: string): Component[] {
  let j: any
  try {
    j = JSON.parse(text)
  } catch {
    return []
  }
  const out: Component[] = []
  for (const [section, dev] of [['default', false], ['develop', true]] as const) {
    for (const [name, d] of Object.entries<any>(j?.[section] || {})) {
      const v = typeof d?.version === 'string' ? d.version.replace(/^==/, '') : ''
      if (v) out.push({ ecosystem: 'PyPI', name: name.toLowerCase().replace(/_/g, '-'), version: v, direct: true, dev, source_file: file, dependsOn: [] })
    }
  }
  return out
}

// ------------------------------------------------------------------------------------------------ others
export function parseComposerLock(text: string, file: string): Component[] {
  let j: any
  try {
    j = JSON.parse(text)
  } catch {
    return []
  }
  const out: Component[] = []
  for (const [section, dev] of [['packages', false], ['packages-dev', true]] as const) {
    for (const p of j?.[section] || []) if (p?.name && p?.version) out.push({ ecosystem: 'Packagist', name: p.name, version: String(p.version).replace(/^v/, ''), direct: false, dev, source_file: file, dependsOn: Object.keys(p.require || {}).filter((d) => d !== 'php' && !d.startsWith('ext-')) })
  }
  return out
}

export function parseGemfileLock(text: string, file: string): Component[] {
  const out: Component[] = []
  const specs = /^\s{2}specs:\r?\n((?:\s{4}\S.*\r?\n?)+)/gm
  let m: RegExpExecArray | null
  while ((m = specs.exec(text)) !== null) {
    for (const l of m[1].split(/\r?\n/)) {
      const g = /^\s{4}([\w.-]+)\s+\(([^)]+)\)/.exec(l)
      if (g) out.push({ ecosystem: 'RubyGems', name: g[1], version: g[2], direct: false, dev: false, source_file: file, dependsOn: [] })
    }
  }
  return out
}

export function parseGoSum(text: string, file: string): Component[] {
  const seen = new Set<string>()
  const out: Component[] = []
  for (const l of text.split(/\r?\n/)) {
    const m = /^(\S+)\s+(v[\w.+-]+?)(?:\/go\.mod)?\s+h1:/.exec(l)
    if (!m) continue
    const k = `${m[1]}@${m[2]}`
    if (seen.has(k)) continue
    seen.add(k)
    out.push({ ecosystem: 'Go', name: m[1], version: m[2], direct: false, dev: false, source_file: file, dependsOn: [] })
  }
  return out
}

export function parseCargoLock(text: string, file: string): Component[] {
  const out: Component[] = []
  const sections = text.split(/\r?\n\[\[package\]\]\r?\n/)
  for (let i = 1; i < sections.length; i++) {
    const blk = sections[i]
    const nameM = /^name\s*=\s*"([^"]+)"/m.exec(blk)
    const verM = /^version\s*=\s*"([^"]+)"/m.exec(blk)
    if (!nameM || !verM) continue
    const dependsOn: string[] = []
    const depM = /^dependencies\s*=\s*\[([\s\S]*?)\]/m.exec(blk)
    if (depM) {
      const itemRe = /"([^"\s]+)(?:\s+[^"]*)?"/g
      let im: RegExpExecArray | null
      while ((im = itemRe.exec(depM[1])) !== null) {
        dependsOn.push(im[1])
      }
    }
    out.push({
      ecosystem: 'crates.io',
      name: nameM[1],
      version: verM[1],
      direct: false,
      dev: false,
      source_file: file,
      dependsOn
    })
  }
  return out
}

export interface ParsedSupplyChain {
  components: Component[]
  unpinned_requirements: string[]
  lockfiles: string[]
  unsupported_lockfiles: string[]
}

export function parseSupplyChain(files: Array<{ path: string; content: string }>, limit = 6000): ParsedSupplyChain {
  const comps: Component[] = []
  const unpinned: string[] = []
  const lockfiles: string[] = []
  const unsupported: string[] = []
  for (const f of files) {
    const base = f.path.split('/').pop() || f.path
    let parsed: Component[] | null = null
    if (/^(package-lock|npm-shrinkwrap)\.json$/i.test(base)) parsed = parsePackageLock(f.content, f.path)
    else if (/^yarn\.lock$/i.test(base)) parsed = parseYarnLock(f.content, f.path)
    else if (/^poetry\.lock$/i.test(base)) parsed = parsePoetryLock(f.content, f.path)
    else if (/^Pipfile\.lock$/i.test(base)) parsed = parsePipfileLock(f.content, f.path)
    else if (/^composer\.lock$/i.test(base)) parsed = parseComposerLock(f.content, f.path)
    else if (/^Gemfile\.lock$/i.test(base)) parsed = parseGemfileLock(f.content, f.path)
    else if (/^go\.sum$/i.test(base)) parsed = parseGoSum(f.content, f.path)
    else if (/^Cargo\.lock$/i.test(base)) parsed = parseCargoLock(f.content, f.path)
    else if (/^requirements[\w.-]*\.txt$/i.test(base)) {
      const r = parseRequirements(f.content, f.path)
      parsed = r.components
      unpinned.push(...r.unpinned.map((u) => `${f.path}:${u}`))
    } else if (/^pnpm-lock\.yaml$/i.test(base)) {
      unsupported.push(f.path)
      continue
    }
    if (parsed) {
      lockfiles.push(f.path)
      comps.push(...parsed)
    }
  }
  // de-duplicate identical name@version (keep direct/non-dev if any occurrence says so)
  const merged = new Map<string, Component>()
  for (const c of comps) {
    const k = ref(c)
    const e = merged.get(k)
    if (!e) merged.set(k, { ...c })
    else {
      e.direct = e.direct || c.direct
      e.dev = e.dev && c.dev
      e.dependsOn = [...new Set([...e.dependsOn, ...c.dependsOn])]
    }
  }
  return { components: [...merged.values()].slice(0, limit), unpinned_requirements: unpinned, lockfiles, unsupported_lockfiles: unsupported }
}

// ------------------------------------------------------------------------------------------------ SBOM
function purl(c: Component): string {
  const type =
    c.ecosystem === 'npm'
      ? 'npm'
      : c.ecosystem === 'PyPI'
      ? 'pypi'
      : c.ecosystem === 'Packagist'
      ? 'composer'
      : c.ecosystem === 'RubyGems'
      ? 'gem'
      : c.ecosystem === 'crates.io'
      ? 'cargo'
      : 'golang'
  const name = c.ecosystem === 'npm' && c.name.startsWith('@') ? `%40${c.name.slice(1)}` : c.name
  return `pkg:${type}/${name}@${c.version}`
}

function integrityToHash(integ?: string): { alg: string; content: string } | null {
  const m = /^(sha1|sha256|sha384|sha512)-(.+)$/.exec(integ || '')
  if (!m) return null
  try {
    const bin = atob(m[2])
    let hex = ''
    for (let i = 0; i < bin.length; i++) hex += bin.charCodeAt(i).toString(16).padStart(2, '0')
    return { alg: m[1].toUpperCase().replace('SHA', 'SHA-'), content: hex }
  } catch {
    return null
  }
}

export function buildCycloneDxSbom(
  components: Component[],
  meta: { serialNumber: string; timestamp: string; subjectName: string; toolVersion: string; subjectVersion?: string }
) {
  const bomRef = (c: Component) => purl(c)
  const refs = new Map(components.map((c) => [ref(c), bomRef(c)]))
  return {
    bomFormat: 'CycloneDX',
    specVersion: '1.5',
    serialNumber: meta.serialNumber,
    version: 1,
    metadata: {
      timestamp: meta.timestamp,
      tools: { components: [{ type: 'application', name: 'TrePath-XTRIKE-SupplyChain', version: meta.toolVersion }] },
      component: { type: 'application', name: meta.subjectName, version: meta.subjectVersion || 'unknown', 'bom-ref': 'root' }
    },
    components: components.map((c) => {
      const h = integrityToHash(c.integrity)
      return {
        type: 'library',
        'bom-ref': bomRef(c),
        name: c.name,
        version: c.version,
        purl: purl(c),
        scope: c.dev ? 'optional' : 'required',
        ...(h ? { hashes: [h] } : {}),
        properties: [
          { name: 'trepath:ecosystem', value: c.ecosystem },
          { name: 'trepath:direct', value: String(c.direct) },
          { name: 'trepath:source_file', value: c.source_file }
        ]
      }
    }),
    dependencies: [
      { ref: 'root', dependsOn: components.filter((c) => c.direct).map(bomRef) },
      ...components.map((c) => ({ ref: bomRef(c), dependsOn: c.dependsOn.map((d) => refs.get(d)).filter((x): x is string => !!x) }))
    ]
  }
}

// ------------------------------------------------------------------------------------------------ advisories
export interface AdvisoryMatch {
  component: Component
  advisory_id: string
  aliases: string[]
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  summary: string
  fixed_in: string | null
  source: 'LOCAL_VERIFIED_TABLE' | 'OSV.dev'
}

export function matchLocalAdvisories(components: Component[]): AdvisoryMatch[] {
  const out: AdvisoryMatch[] = []
  for (const c of components) {
    const table = c.ecosystem === 'npm' ? VERIFIED_NPM_ADVISORIES : c.ecosystem === 'PyPI' ? VERIFIED_PYPI_ADVISORIES : null
    const adv = table?.[c.ecosystem === 'PyPI' ? c.name.toLowerCase() : c.name]
    const d = parseDeclaredVersion(c.version)
    if (adv && d && versionInRanges(d.version, adv.ranges)) {
      out.push({ component: c, advisory_id: adv.advisory.split(' ')[0], aliases: [], severity: adv.severity, summary: adv.advisory, fixed_in: adv.ranges.map((r) => r.lt).join(' / '), source: 'LOCAL_VERIFIED_TABLE' })
    }
  }
  return out
}

export interface OsvStatus {
  attempted: boolean
  ok: boolean
  queried: number
  vulnerable_components: number
  advisories: number
  error: string | null
  dataset: 'OSV.dev (https://api.osv.dev)'
}

const OSV_ECOSYSTEM: Record<Ecosystem, string> = { npm: 'npm', PyPI: 'PyPI', Packagist: 'Packagist', RubyGems: 'RubyGems', Go: 'Go', 'crates.io': 'crates.io' }

type FetchLike = (url: string, init?: any) => Promise<{ ok: boolean; status: number; json: () => Promise<any> }>

/** Queries OSV.dev (batch + detail lookups, capped) for exact resolved versions. Never throws; failure is reported in the status. */
export async function matchOsvAdvisories(
  components: Component[],
  fetchImpl: FetchLike,
  opts: { timeoutMs?: number; maxQueries?: number; maxDetails?: number } = {}
): Promise<{ matches: AdvisoryMatch[]; status: OsvStatus }> {
  const status: OsvStatus = { attempted: true, ok: false, queried: 0, vulnerable_components: 0, advisories: 0, error: null, dataset: 'OSV.dev (https://api.osv.dev)' }
  const matches: AdvisoryMatch[] = []
  const comps = components.slice(0, opts.maxQueries ?? 2000)
  if (comps.length === 0) {
    status.ok = true
    return { matches, status }
  }
  const deadline = Date.now() + (opts.timeoutMs ?? 20000)
  try {
    const idsByComp = new Map<number, string[]>()
    for (let i = 0; i < comps.length; i += 500) {
      const chunk = comps.slice(i, i + 500)
      const r = await fetchImpl('https://api.osv.dev/v1/querybatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queries: chunk.map((c) => ({ package: { name: c.name, ecosystem: OSV_ECOSYSTEM[c.ecosystem] }, version: c.version })) })
      })
      if (!r.ok) throw new Error(`OSV querybatch HTTP ${r.status}`)
      const j = await r.json()
      ;(j.results || []).forEach((res: any, k: number) => {
        const ids = (res?.vulns || []).map((v: any) => String(v.id))
        if (ids.length) idsByComp.set(i + k, ids)
      })
      status.queried += chunk.length
      if (Date.now() > deadline) throw new Error('OSV batch timeout budget exhausted')
    }
    status.vulnerable_components = idsByComp.size
    const detailCache = new Map<string, any>()
    let details = 0
    const maxDetails = opts.maxDetails ?? 120
    for (const [idx, ids] of idsByComp) {
      const c = comps[idx]
      for (const id of ids.slice(0, 6)) {
        let d = detailCache.get(id)
        if (!d && details < maxDetails && Date.now() < deadline) {
          try {
            const r = await fetchImpl(`https://api.osv.dev/v1/vulns/${encodeURIComponent(id)}`)
            if (r.ok) {
              d = await r.json()
              detailCache.set(id, d)
            }
          } catch {
            /* keep going with id-only match */
          }
          details++
        }
        const sevText = String(d?.database_specific?.severity || '').toUpperCase()
        const severity: AdvisoryMatch['severity'] = sevText === 'CRITICAL' || sevText === 'HIGH' ? 'HIGH' : sevText === 'LOW' ? 'LOW' : 'MEDIUM'
        let fixed: string | null = null
        for (const a of d?.affected || []) {
          if (a?.package?.name !== c.name) continue
          for (const rg of a?.ranges || []) for (const ev of rg?.events || []) if (ev?.fixed) fixed = fixed ? `${fixed} / ${ev.fixed}` : String(ev.fixed)
        }
        matches.push({ component: c, advisory_id: id, aliases: Array.isArray(d?.aliases) ? d.aliases.slice(0, 6) : [], severity, summary: String(d?.summary || d?.details || 'Advisory matched by exact resolved version (OSV.dev)').slice(0, 200), fixed_in: fixed, source: 'OSV.dev' })
      }
    }
    status.advisories = matches.length
    status.ok = true
  } catch (e: any) {
    status.error = String(e?.message || e).slice(0, 200)
  }
  return { matches, status }
}

/** Dedupe: OSV and the local table can both report the same CVE/GHSA for a component. */
export function dedupeMatches(all: AdvisoryMatch[]): AdvisoryMatch[] {
  const seen = new Map<string, AdvisoryMatch>()
  for (const m of all) {
    const ids = new Set([m.advisory_id, ...m.aliases].map((x) => x.toUpperCase()))
    const key = `${ref(m.component)}|${[...ids].sort().join(',')}`
    const hit = [...seen.entries()].find(([k, v]) => ref(v.component) === ref(m.component) && [...ids].some((i) => new Set([v.advisory_id, ...v.aliases].map((x) => x.toUpperCase())).has(i)))
    if (hit) {
      if (m.source === 'OSV.dev' && hit[1].source !== 'OSV.dev') seen.set(hit[0], m)
      continue
    }
    seen.set(key, m)
  }
  return [...seen.values()]
}

export { ref as componentRef }
