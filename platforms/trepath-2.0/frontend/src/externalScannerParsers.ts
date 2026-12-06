import { redactSecretValue } from './staticSemantics.js'
import { canonicalSha256HexSync } from './buildManifest.js'

/**
 * Pure (zero node:* imports) parsers for external Firecracker repo scanners:
 * Semgrep, Gitleaks, Checkov, and Trivy.
 */
export interface ExternalRepoFinding {
  engine: 'Semgrep' | 'Gitleaks' | 'Checkov' | 'Trivy'
  repo_slug: string
  repo_url: string
  rule_id: string
  cwe_id: string | null
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO'
  file_path: string
  line_number: number
  message: string
  evidence_redacted?: boolean
  advisory_ref?: string | null
}

export interface ExternalSandboxRepoSummary {
  repo_slug: string
  repo_url: string
  files_staged: number
  semgrep_findings: number
  gitleaks_findings: number
  checkov_findings: number
  trivy_findings: number
  total_findings: number
  tools_executed: string[]
  sample_findings: ExternalRepoFinding[]
}

const REPO_PREFIX_RE = /^(?:\/?vercel\/sandbox\/repos\/|repos\/)/i

function splitRepoPath(rawPath: string): { repo_slug: string; file_path: string } {
  const clean = String(rawPath || '').replace(/\\/g, '/').replace(REPO_PREFIX_RE, '').replace(/^\/+/, '')
  const slash = clean.indexOf('/')
  if (slash <= 0) return { repo_slug: clean || 'unknown', file_path: clean || 'unknown' }
  return {
    repo_slug: clean.slice(0, slash),
    file_path: clean.slice(slash + 1)
  }
}

function normSeverity(raw: unknown): ExternalRepoFinding['severity'] {
  const s = String(raw || '').toUpperCase()
  if (s === 'CRITICAL') return 'CRITICAL'
  if (s === 'HIGH' || s === 'ERROR') return 'HIGH'
  if (s === 'MEDIUM' || s === 'WARNING') return 'MEDIUM'
  if (s === 'LOW') return 'LOW'
  return 'INFO'
}

function extractCweFromUnknown(val: unknown): string | null {
  if (!val) return null
  const text = Array.isArray(val) ? val.join(' ') : String(val)
  const m = text.match(/CWE-\d+/i)
  return m ? m[0].toUpperCase() : null
}

function safeJsonParse(raw: string): any {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return null
  try {
    return JSON.parse(trimmed)
  } catch {
    const firstObj = trimmed.indexOf('{')
    const firstArr = trimmed.indexOf('[')
    const start =
      firstObj >= 0 && firstArr >= 0 ? Math.min(firstObj, firstArr) : firstObj >= 0 ? firstObj : firstArr
    if (start >= 0) {
      const endObj = trimmed.lastIndexOf('}')
      const endArr = trimmed.lastIndexOf(']')
      const end = Math.max(endObj, endArr)
      if (end > start) {
        try {
          return JSON.parse(trimmed.slice(start, end + 1))
        } catch {
          return null
        }
      }
    }
    return null
  }
}

export function parseSemgrepJson(raw: string, slugToUrl: Record<string, string>): ExternalRepoFinding[] {
  const parsed = safeJsonParse(raw)
  const results = Array.isArray(parsed?.results) ? parsed.results : []
  const out: ExternalRepoFinding[] = []
  for (const r of results) {
    const { repo_slug, file_path } = splitRepoPath(String(r?.path || ''))
    const line = Number(r?.start?.line ?? r?.line ?? 1) || 1
    const cwe = extractCweFromUnknown(r?.extra?.metadata?.cwe)
    out.push({
      engine: 'Semgrep',
      repo_slug,
      repo_url: slugToUrl[repo_slug] || '',
      rule_id: String(r?.check_id || 'semgrep-rule'),
      cwe_id: cwe,
      severity: normSeverity(r?.extra?.severity),
      file_path,
      line_number: line,
      message: String(r?.extra?.message || r?.check_id || 'Semgrep finding').slice(0, 260)
    })
  }
  return out
}

export function parseGitleaksJson(raw: string, slugToUrl: Record<string, string>): ExternalRepoFinding[] {
  const parsed = safeJsonParse(raw)
  const rows = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.results) ? parsed.results : []
  const out: ExternalRepoFinding[] = []
  for (const r of rows) {
    const { repo_slug, file_path } = splitRepoPath(String(r?.File || r?.file || ''))
    const secretVal = String(r?.Secret || r?.Match || '')
    const sha8 = canonicalSha256HexSync(secretVal || `${file_path}:${r?.StartLine ?? 1}`).slice(0, 8)
    const rawMsg = String(r?.Match || r?.Description || r?.RuleID || 'Potential secret detected')
    const redactedMsg = secretVal ? redactSecretValue(rawMsg, secretVal, sha8) : `[REDACTED sha256:${sha8}]`
    out.push({
      engine: 'Gitleaks',
      repo_slug,
      repo_url: slugToUrl[repo_slug] || '',
      rule_id: String(r?.RuleID || r?.rule_id || 'gitleaks-secret'),
      cwe_id: 'CWE-798',
      severity: 'HIGH',
      file_path,
      line_number: Number(r?.StartLine ?? r?.line ?? 1) || 1,
      message: redactedMsg.slice(0, 240),
      evidence_redacted: true
    })
  }
  return out
}

export function parseCheckovJson(raw: string, slugToUrl: Record<string, string>): ExternalRepoFinding[] {
  const parsed = safeJsonParse(raw)
  const reports = Array.isArray(parsed) ? parsed : parsed && typeof parsed === 'object' ? [parsed] : []
  const out: ExternalRepoFinding[] = []
  for (const rep of reports) {
    const failed = Array.isArray(rep?.results?.failed_checks) ? rep.results.failed_checks : []
    for (const c of failed) {
      const { repo_slug, file_path } = splitRepoPath(String(c?.file_path || c?.repo_file_path || ''))
      const lineRange = Array.isArray(c?.file_line_range) ? Number(c.file_line_range[0] || 1) : 1
      out.push({
        engine: 'Checkov',
        repo_slug,
        repo_url: slugToUrl[repo_slug] || '',
        rule_id: String(c?.check_id || c?.bc_check_id || 'CKV-UNKNOWN'),
        cwe_id: extractCweFromUnknown(c?.cwe_id) || 'CWE-250',
        severity: normSeverity(c?.severity || 'MEDIUM'),
        file_path,
        line_number: lineRange || 1,
        message: String(c?.check_name || c?.guideline || c?.check_id || 'Checkov IaC misconfiguration').slice(0, 260)
      })
    }
  }
  return out
}

export function parseTrivyJson(raw: string, slugToUrl: Record<string, string>): ExternalRepoFinding[] {
  const parsed = safeJsonParse(raw)
  const results = Array.isArray(parsed?.Results) ? parsed.Results : []
  const out: ExternalRepoFinding[] = []
  for (const res of results) {
    const { repo_slug, file_path } = splitRepoPath(String(res?.Target || ''))
    const vulns = Array.isArray(res?.Vulnerabilities) ? res.Vulnerabilities : []
    for (const v of vulns) {
      const advId = String(v?.VulnerabilityID || '').trim()
      out.push({
        engine: 'Trivy',
        repo_slug,
        repo_url: slugToUrl[repo_slug] || '',
        rule_id: advId || 'TRIVY-VULN',
        cwe_id: extractCweFromUnknown(v?.CweIDs) || 'CWE-1395',
        severity: normSeverity(v?.Severity),
        file_path,
        line_number: 1,
        message: `${String(v?.PkgName || 'pkg')}@${String(v?.InstalledVersion || '')}: ${String(v?.Title || advId || 'Vulnerable dependency')}`.slice(0, 260),
        advisory_ref: advId || null
      })
    }
    const misconfigs = Array.isArray(res?.Misconfigurations) ? res.Misconfigurations : []
    for (const m of misconfigs) {
      if (String(m?.Status || '').toUpperCase() === 'PASS') continue
      out.push({
        engine: 'Trivy',
        repo_slug,
        repo_url: slugToUrl[repo_slug] || '',
        rule_id: String(m?.ID || m?.AVDID || 'TRIVY-MISCONFIG'),
        cwe_id: extractCweFromUnknown(m?.CweIDs) || 'CWE-250',
        severity: normSeverity(m?.Severity),
        file_path,
        line_number: Number(m?.CauseMetadata?.StartLine ?? 1) || 1,
        message: String(m?.Title || m?.Message || m?.ID || 'Trivy misconfiguration').slice(0, 260)
      })
    }
    const secrets = Array.isArray(res?.Secrets) ? res.Secrets : []
    for (const s of secrets) {
      const matchStr = String(s?.Match || '')
      const sha8 = canonicalSha256HexSync(matchStr || `${file_path}:${s?.StartLine ?? 1}`).slice(0, 8)
      out.push({
        engine: 'Trivy',
        repo_slug,
        repo_url: slugToUrl[repo_slug] || '',
        rule_id: String(s?.RuleID || 'trivy-secret'),
        cwe_id: 'CWE-798',
        severity: normSeverity(s?.Severity || 'HIGH'),
        file_path,
        line_number: Number(s?.StartLine ?? 1) || 1,
        message: `${String(s?.Title || s?.RuleID || 'Secret detected')} [REDACTED sha256:${sha8}]`.slice(0, 240),
        evidence_redacted: true
      })
    }
  }
  return out
}

export function summarizeExternalRepoFindings(
  findings: ExternalRepoFinding[],
  stagedCounts: Record<string, { repo_url: string; files_staged: number }>,
  toolsExecuted: string[]
): ExternalSandboxRepoSummary[] {
  const summaries: ExternalSandboxRepoSummary[] = []
  const bySlug = new Map<string, ExternalRepoFinding[]>()
  for (const f of findings) {
    const arr = bySlug.get(f.repo_slug) || []
    arr.push(f)
    bySlug.set(f.repo_slug, arr)
  }

  for (const [slug, meta] of Object.entries(stagedCounts)) {
    const rows = bySlug.get(slug) || []
    summaries.push({
      repo_slug: slug,
      repo_url: meta.repo_url,
      files_staged: meta.files_staged,
      semgrep_findings: rows.filter((r) => r.engine === 'Semgrep').length,
      gitleaks_findings: rows.filter((r) => r.engine === 'Gitleaks').length,
      checkov_findings: rows.filter((r) => r.engine === 'Checkov').length,
      trivy_findings: rows.filter((r) => r.engine === 'Trivy').length,
      total_findings: rows.length,
      tools_executed: toolsExecuted,
      sample_findings: rows.slice(0, 10)
    })
  }
  return summaries
}
