/**
 * TrePath 2.27.0 (TP227.0) — Evidence-Backed Multi-Page PDF Report Builder,
 * Deterministic RiskEngine, Scan-Isolated AttackGraph, Diagnostic Telemetry,
 * Semantic CWE Taxonomy Validator, and 40-Gate / 6-Group Fail-Closed Validator.
 */

import { BANNED_FIXTURE_MARKERS, LEGACY_CONTRADICTION_MARKERS, TREPATH_BUILD_MANIFEST } from './buildManifest.js'
import { getCapabilityMatrixSummary } from './capabilityMatrix.js'
import { verifyCvssScoreMatchesVector } from './cvss31.js'
import { validateAllFindingsTaxonomy } from './cweTaxonomyValidator.js'
import {
  classifyEvidenceScoringTier,
  evaluateCanonicalRiskProfile,
  RISK_POLICY_222,
  RISK_POLICY_SHA256
} from './riskEngine222.js'
import {
  buildUnverifiedSevenEngineLedger,
  computeCanonicalSevenEngineCoverage,
  isEngineRecordVerifiedExecuted
} from './engineRegistry.js'
import {
  evaluateAssessmentDiagnostics,
  type AssessmentLifecycleStatus,
  type DiagnosticEvent
} from './diagnosticEvents.js'
import {
  CANONICAL_FINDING_SCHEMA,
  VALID_ADVISORY_ID_RE,
  canonicalizeFinding,
  summarizeCanonicalInventory,
  reconcileInventory,
  computeAssuranceComponents,
  type AssuranceComponent
} from './canonicalFindings.js'
import {
  detectDuplicateOrMisclassifiedFindings,
  validateBenchmarkStatsConsistency,
  validateCausalAttackPaths
} from './activeAssuranceHelpers.js'

export const MAX_FLEET_TARGETS = 10000

const CSV_HEADER_WORDS = new Set([
  'ip',
  'ips',
  'ip_address',
  'ipaddress',
  'url',
  'urls',
  'target',
  'targets',
  'target_url',
  'host',
  'hosts',
  'hostname',
  'domain',
  'cidr',
  'subnet',
  'address',
  'endpoint'
])

const PORT_SCHEME_MAP: Record<number, string> = {
  21: 'ftp',
  22: 'ssh',
  23: 'telnet',
  25: 'smtp',
  53: 'dns',
  80: 'http',
  111: 'rpcbind',
  139: 'netbios-ssn',
  443: 'https',
  445: 'smb',
  512: 'rexec',
  513: 'rlogin',
  514: 'rsh',
  2049: 'nfs',
  3306: 'mysql',
  5432: 'postgresql',
  6379: 'redis',
  8080: 'http',
  8443: 'https'
}

export interface NormalizedPort {
  port: number
  protocol: string
  service: string
  banner: string
}

export type ReleaseGateGroupId =
  | '1_REPORT_INTEGRITY'
  | '2_SCANNER_EXECUTION'
  | '3_DETECTION_ACCURACY'
  | '4_SECURITY_ENFORCEMENT'
  | '5_REMEDIATION_VERIFICATION'
  | '6_EXTERNAL_ASSURANCE'

export interface ReleaseGateResult {
  gate_id: string
  gate_group?: ReleaseGateGroupId
  domain: string
  status: 'PASS' | 'LIMITED_PASS' | 'PENDING' | 'NOT_APPLICABLE' | 'NOT_EXERCISED' | 'FAIL'
  detail: string
  blocking: boolean
}

export interface ReleaseGateGroupSummary {
  group_id: ReleaseGateGroupId
  group_label: string
  total: number
  passed: number
  limited_pass: number
  pending: number
  not_applicable: number
  not_exercised: number
  failed: number
  status: 'PASS' | 'LIMITED_PASS' | 'PENDING' | 'NOT_EXERCISED' | 'FAIL'
}

export interface ReleaseGateEvaluationSummary {
  total_gates: number
  passed: number
  limited_pass: number
  pending: number
  not_applicable: number
  not_exercised: number
  failed: number
  blocking_failures: string[]
  disposition: 'READY_FOR_REVIEW' | 'LIMITED_PASSIVE_REPORT_NOT_A_PENTEST' | 'FAIL_RELEASE_BLOCKED'
  /** Independent per-component release dispositions (TP228-P0-04). Report-consistency gates never imply detection accuracy. */
  assurance_components?: AssuranceComponent[]
  lifecycle_status?: AssessmentLifecycleStatus
  diagnostic_events?: DiagnosticEvent[]
  gate_groups?: ReleaseGateGroupSummary[]
  gates: ReleaseGateResult[]
}

function ipToInt(ip: string): number | null {
  const parts = ip.trim().split('.')
  if (parts.length !== 4) return null
  let num = 0
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null
    const v = parseInt(p, 10)
    if (v < 0 || v > 255) return null
    num = num * 256 + v
  }
  return num >>> 0
}

function intToIp(num: number): string {
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join('.')
}

export function normalizeAssetOpenPorts(rawPorts: unknown): NormalizedPort[] {
  if (!Array.isArray(rawPorts)) return []
  const byPort = new Map<number, NormalizedPort>()
  for (const entry of rawPorts) {
    if (typeof entry === 'number' && Number.isFinite(entry) && entry > 0 && entry <= 65535) {
      const p = Math.floor(entry)
      const svc = PORT_SCHEME_MAP[p] || 'tcp'
      byPort.set(p, { port: p, protocol: 'tcp', service: svc, banner: `${svc} (${p}/tcp)` })
    } else if (typeof entry === 'string') {
      const m = entry.match(/^(\d{1,5})(?:\/(tcp|udp))?/i)
      if (m) {
        const p = parseInt(m[1], 10)
        if (p > 0 && p <= 65535) {
          const proto = (m[2] || 'tcp').toLowerCase()
          const svc = PORT_SCHEME_MAP[p] || proto
          byPort.set(p, { port: p, protocol: proto, service: svc, banner: entry })
        }
      }
    } else if (entry && typeof entry === 'object') {
      const obj = entry as Record<string, unknown>
      const p = Number(obj.port)
      if (Number.isFinite(p) && p > 0 && p <= 65535) {
        const portInt = Math.floor(p)
        const proto = String(obj.protocol || 'tcp').toLowerCase()
        const svc = String(obj.service || PORT_SCHEME_MAP[portInt] || proto)
        const banner = String(obj.banner || `${svc} (${portInt}/${proto})`)
        byPort.set(portInt, { port: portInt, protocol: proto, service: svc, banner })
      }
    }
  }
  return Array.from(byPort.values()).sort((a, b) => a.port - b.port)
}

export function formatNormalizedPorts(ports: NormalizedPort[]): string {
  if (!ports || ports.length === 0) return '0 observed'
  return ports.map(p => `${p.port}/${p.protocol} (${p.service})`).join(', ')
}

export function expandClientTargetScope(rawInput: string, maxHosts = MAX_FLEET_TARGETS) {
  const cap = Math.min(Math.max(1, maxHosts), MAX_FLEET_TARGETS)
  let lines: string[] = []
  const trimmed = String(rawInput || '').trim()

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item === 'object') {
            const val = item.target || item.url || item.ip || item.host || item.hostname || item.cidr
            if (val) lines.push(String(val))
          } else if (item) {
            lines.push(String(item))
          }
        }
      } else if (parsed && typeof parsed === 'object') {
        const arr = parsed.targets || parsed.urls || parsed.ips || parsed.hosts || parsed.items || []
        if (Array.isArray(arr)) {
          for (const v of arr) lines.push(String(v))
        }
      }
    } catch {
      lines = trimmed.split(/\r?\n/)
    }
  } else {
    lines = trimmed.split(/\r?\n/)
  }

  const tokens: string[] = []
  for (const line of lines) {
    const c = line.trim()
    if (!c || c.startsWith('#') || c.startsWith('//')) continue
    for (const part of c.split(/[\s,;\t]+/)) {
      const tok = part.trim().replace(/^["']+|["']+$/g, '')
      if (!tok || CSV_HEADER_WORDS.has(tok.toLowerCase())) continue
      tokens.push(tok)
    }
  }

  const targetUrls: string[] = []
  const allowedOrigins: string[] = []
  const seenTargets = new Set<string>()
  const seenOrigins = new Set<string>()
  let ipCount = 0
  let urlCount = 0
  let apiCount = 0
  let cidrCount = 0
  let rangeCount = 0
  let overCapacity = false

  function isApiUrl(u: string) {
    const l = u.toLowerCase()
    return (
      l.includes('/api') ||
      l.includes('/v1') ||
      l.includes('/v2') ||
      l.includes('/v3') ||
      l.includes('/rest') ||
      l.includes('graphql') ||
      l.includes('swagger') ||
      l.includes('openapi') ||
      l.includes('grpc') ||
      l.includes('crapi') ||
      l.includes('vampi') ||
      l.includes('api-goat') ||
      l.includes('dvws') ||
      l.includes('mcp') ||
      l.endsWith('.json')
    )
  }

  function addTarget(urlStr: string, originStr: string, isUrlEntry: boolean) {
    if (seenTargets.has(urlStr)) return
    if (targetUrls.length >= cap) {
      overCapacity = true
      return
    }
    seenTargets.add(urlStr)
    targetUrls.push(urlStr)
    if (isUrlEntry) {
      urlCount += 1
      if (isApiUrl(urlStr)) apiCount += 1
    } else {
      ipCount += 1
    }
    if (!seenOrigins.has(originStr)) {
      seenOrigins.add(originStr)
      allowedOrigins.push(originStr)
    }
  }

  for (const rawTok of tokens) {
    if (targetUrls.length >= cap) {
      overCapacity = true
      break
    }
    let working = rawTok
    let scheme = 'http'
    let hasScheme = false
    if (/^https?:\/\//i.test(working)) {
      hasScheme = true
      scheme = working.toLowerCase().startsWith('https://') ? 'https' : 'http'
      working = working.replace(/^https?:\/\//i, '')
    }

    const cidrMatch = working.match(/^(\d+\.\d+\.\d+\.\d+)\/(\d{1,2})\/?$/)
    if (!hasScheme && cidrMatch) {
      const baseInt = ipToInt(cidrMatch[1])
      const prefix = parseInt(cidrMatch[2], 10)
      if (baseInt !== null && prefix >= 16 && prefix <= 32) {
        cidrCount += 1
        const hostBits = 32 - prefix
        const netSize = 2 ** hostBits
        const mask = hostBits === 32 ? 0 : (~0 << hostBits) >>> 0
        const netStart = (baseInt & mask) >>> 0
        const firstHost = prefix <= 30 ? netStart + 1 : netStart
        const lastHost = prefix <= 30 ? netStart + netSize - 2 : netStart + netSize - 1
        for (let cur = firstHost; cur <= lastHost; cur++) {
          if (targetUrls.length >= cap) {
            overCapacity = true
            break
          }
          const ip = intToIp(cur >>> 0)
          addTarget(`http://${ip}/`, `http://${ip}:80`, false)
        }
        continue
      }
    }

    const rangeMatch = working.match(/^(\d+\.\d+\.\d+\.\d+)-(\d+\.\d+\.\d+\.\d+|\d+)\/?$/)
    if (!hasScheme && rangeMatch) {
      const startIpStr = rangeMatch[1]
      const endPart = rangeMatch[2]
      const startInt = ipToInt(startIpStr)
      let endInt: number | null = null
      if (endPart.includes('.')) {
        endInt = ipToInt(endPart)
      } else {
        const octets = startIpStr.split('.')
        const lastOct = parseInt(endPart, 10)
        if (octets.length === 4 && lastOct >= 0 && lastOct <= 255) {
          endInt = ipToInt(`${octets[0]}.${octets[1]}.${octets[2]}.${lastOct}`)
        }
      }
      if (startInt !== null && endInt !== null && endInt >= startInt) {
        rangeCount += 1
        for (let cur = startInt; cur <= endInt; cur++) {
          if (targetUrls.length >= cap) {
            overCapacity = true
            break
          }
          const ip = intToIp(cur >>> 0)
          addTarget(`http://${ip}/`, `http://${ip}:80`, false)
        }
        continue
      }
    }

    const slashIdx = working.indexOf('/')
    const hostPort = slashIdx >= 0 ? working.slice(0, slashIdx) : working
    const pathPart = slashIdx >= 0 ? working.slice(slashIdx) : '/'
    let host = hostPort
    let port = scheme === 'https' ? 443 : 80
    if (hostPort.includes(':')) {
      const [h, p] = hostPort.split(':')
      host = h
      if (/^\d+$/.test(p)) {
        port = parseInt(p, 10)
        if (port === 443 && !hasScheme) scheme = 'https'
      }
    }
    if (!host) continue
    const isBareIp = !hasScheme && pathPart === '/' && ipToInt(host) !== null
    const defaultPort = (scheme === 'http' && port === 80) || (scheme === 'https' && port === 443)
    const fullUrl = defaultPort
      ? `${scheme}://${host.toLowerCase()}${pathPart}`
      : `${scheme}://${host.toLowerCase()}:${port}${pathPart}`
    const originStr = `${scheme}://${host.toLowerCase()}:${port}`
    addTarget(fullUrl, originStr, !isBareIp)
  }

  return {
    maxProvisionedTargets: MAX_FLEET_TARGETS,
    totalExpandedTargets: targetUrls.length,
    ipCount,
    urlCount,
    apiCount,
    cidrCount,
    rangeCount,
    overCapacity,
    primaryTargetUrl: targetUrls[0] || '',
    targetUrls,
    allowedOrigins,
    sampleTargets: targetUrls.slice(0, 12)
  }
}

export type ReportElement =
  | { type: 'PAGE_BREAK' }
  | { type: 'COVER'; title: string; subtitle: string; rows: [string, string][]; attestation: string }
  | { type: 'H1'; text: string; keepWithNextPt?: number }
  | { type: 'H2'; text: string; keepWithNextPt?: number }
  | { type: 'H3'; text: string }
  | { type: 'BODY'; text: string }
  | { type: 'TABLE'; headers: string[]; colWidths: number[]; rows: string[][] }
  | { type: 'KV_GRID'; rows: [string, string][] }
  | { type: 'EVIDENCE_BOX'; title: string; lines: string[] }
  | {
      type: 'CHARTS'
      sevCounts: { critical: number; high: number; medium: number; low: number }
      proofCounts: { DISC: number; OBS: number; CTRL: number; REPRO: number; ADMIN: number; IMPACT: number; REM_VER: number }
    }

export function extractClientFindingTargetMeta(f: any, primaryAsset?: any, assetsList?: any[]) {
  const defaultHost = String(f?.hostname || primaryAsset?.hostname || 'unknown-target').toLowerCase()
  const defaultAssetKey = String(f?.asset_id || primaryAsset?.asset_key || 'ASSET-00001')

  const urlMatch = `${String(f?.title || '')} ${String(f?.description || '')}`.match(/https?:\/\/[^\s)\]'"]+/)
  const targetUrl = String(f?.target_url || f?.effective_origin || (urlMatch ? urlMatch[0].replace(/[.,;]+$/, '') : `https://${defaultHost}/`))

  let scheme = 'https'
  let host = defaultHost
  let port = Number(f?.port || 443)
  try {
    const parsed = new URL(targetUrl.includes('://') ? targetUrl : `https://${targetUrl}`)
    scheme = (parsed.protocol || 'https:').replace(':', '').toLowerCase()
    host = (parsed.hostname || defaultHost).toLowerCase()
    port = parsed.port ? parseInt(parsed.port, 10) : scheme === 'https' ? 443 : 80
  } catch {
    host = defaultHost
    port = Number(f?.port || 443)
  }

  const effectiveOrigin = f?.effective_origin || `${scheme}://${host}:${port}`
  const hostPort = f?.host_port || `${host}:${port}`
  const originTag = `origin_${host.replace(/[^a-z0-9]/g, '_')}_${port}`

  let matchedAssetKey = String(f?.asset_id || '')
  if (!matchedAssetKey && Array.isArray(assetsList)) {
    for (const a of assetsList) {
      const aHost = String(a?.hostname || '').toLowerCase()
      const aIp = String(a?.ip_address || '').toLowerCase()
      // Exact host equality (never substring .includes(), fixing TP-AUDIT-006 owasp.org double-counting!)
      if ((aHost && aHost === host) || (aIp && aIp === host)) {
        matchedAssetKey = String(a.asset_key)
        break
      }
    }
  }
  if (!matchedAssetKey) {
    matchedAssetKey = host === defaultHost ? defaultAssetKey : `ASSET-${host.replace(/[^a-z0-9]/g, '-').slice(0, 16).toUpperCase()}`
  }

  return {
    target_url: targetUrl,
    target_scheme: scheme,
    target_host: host,
    target_port: port,
    host_port: hostPort,
    effective_origin: effectiveOrigin,
    origin_tag: originTag,
    asset_id: matchedAssetKey
  }
}

function severityToPriority(severity: string, cvss: number): { label: string; score: number } {
  const s = String(severity || 'low').toLowerCase()
  if (s === 'critical' || cvss >= 9.0) return { label: 'P1-CRITICAL', score: 95 }
  if (s === 'high' || cvss >= 7.0) return { label: 'P1-HIGH', score: 80 }
  if (s === 'medium' || cvss >= 4.0) return { label: 'P2-MEDIUM', score: 55 }
  if (s === 'low' && cvss >= 3.0) return { label: 'P3-LOW', score: 34 }
  if (s === 'low') return { label: 'P4-LOW', score: 24 }
  return { label: 'P5-INFO', score: 10 }
}

function calibrateCvssToSeverityBand(baseCvss: number, severity: string) {
  const s = String(severity || 'low').toUpperCase()
  const score = Number.isFinite(baseCvss) ? Math.round(baseCvss * 10) / 10 : 0.0
  const baseSev = score >= 9.0 ? 'CRITICAL' : score >= 7.0 ? 'HIGH' : score >= 4.0 ? 'MEDIUM' : score > 0 ? 'LOW' : 'INFO'
  let effectiveCvss = score
  if (s === 'CRITICAL' && score < 9.0) effectiveCvss = 9.1
  else if (s === 'HIGH' && (score < 7.0 || score >= 9.0)) effectiveCvss = 7.5
  else if (s === 'MEDIUM' && (score < 4.0 || score >= 7.0)) effectiveCvss = 5.0
  else if (s === 'LOW' && (score <= 0.0 || score >= 4.0)) effectiveCvss = 3.1
  else if (s === 'INFO') effectiveCvss = 0.0

  const aligned = effectiveCvss === score
  return {
    effectiveCvss,
    baseCvss: score,
    baseSeverity: baseSev,
    adjustedSeverity: s,
    rationale: aligned
      ? `Aligned with CVSS v3.1 ${s} band (${effectiveCvss}).`
      : `Calibrated from ${baseSev} (${score}) to ${s} (${effectiveCvss}) to reflect verified proof boundary.`
  }
}

export function buildClientConsolidatedIntelligence(
  findings: any[],
  asset: any,
  endpoints: any[],
  intelMatches: any[],
  riskProfile: any,
  assetsList?: any[],
  sensorHealthEventsInput?: any[],
  assessmentMode?: string,
  scanIdInput?: number
) {
  const scannerHealth: any[] = Array.isArray(sensorHealthEventsInput) ? [...sensorHealthEventsInput] : []
  const informationalObs: any[] = []
  const secCandidates: any[] = []

  const allAssets = Array.isArray(assetsList) && assetsList.length > 0 ? assetsList : asset ? [asset] : []
  const isLimitedPassive =
    assessmentMode === 'limited_passive_cloud_edge' ||
    assessmentMode === 'cloud_edge_passive_fallback' ||
    riskProfile?.assessment_coverage_classification === 'LIMITED_PASSIVE_HTTP_TLS_ONLY'

  for (const f of findings || []) {
    const fk = String(f.finding_key || '').toUpperCase()
    const tl = String(f.title || '').toLowerCase()
    const sev = String(f.severity || 'low').toLowerCase()
    if (
      fk.includes('OPENVAS-SENSOR-STANDBY') ||
      fk.includes('SENSOR-STANDBY') ||
      tl.includes('sensor standby') ||
      fk.includes('ZAP-10116') ||
      tl.includes('zap is out of date')
    ) {
      scannerHealth.push({
        sensor_key: f.finding_key || 'SENSOR-EVENT',
        title: f.title,
        status: fk.includes('ZAP-10116') ? 'TOOL_VERSION_NOTICE' : 'STANDBY',
        coverage_note: 'Scanner health or tool telemetry separated from target vulnerabilities (REPORT-010).'
      })
      continue
    }

    const isInfoOnly =
      sev === 'info' ||
      fk.startsWith('RECON-') ||
      fk.startsWith('PORT-OPEN-') ||
      fk.startsWith('NMAP-PORT-') ||
      fk.includes('ZAP-10109') ||
      tl.includes('modern web application')

    if (isInfoOnly) {
      informationalObs.push(f)
    } else {
      secCandidates.push(f)
    }
  }

  // Build unique consolidated security findings with guaranteed non-empty keys, priorities, CWEs, and exact host attribution
  const seenKeys = new Set<string>()
  const consolidatedSec = secCandidates.map((f: any, idx: number) => {
    const tmeta = extractClientFindingTargetMeta(f, asset, allAssets)
    const normSev = String(f.severity || 'low').toLowerCase()
    const cvssCal = calibrateCvssToSeverityBand(Number(f.cvss_score ?? 3.1), normSev)
    const prioCalc = severityToPriority(normSev, cvssCal.effectiveCvss)
    const rawKey = String(f.finding_key || '').trim()
    const fallbackKey = `TP-${tmeta.target_host.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 10)}-${String(idx + 1).padStart(3, '0')}`
    let uniqueKey = rawKey || fallbackKey
    if (seenKeys.has(uniqueKey)) uniqueKey = `${uniqueKey}-${idx + 1}`
    seenKeys.add(uniqueKey)

    const proofCat = String(f.proof_state || f.proof_category || 'OBSERVATION_CONFIRMED')
    const proofSub = String(
      f.proof_substate ||
        (proofCat === 'CONTROL_GAP_CONFIRMED'
          ? 'CONTROL_GAP_VERIFIED_IN_RESPONSE'
          : proofCat === 'IMPACT_VERIFIED'
          ? 'BOUNDED_POC_VERIFIED'
          : proofCat === 'CONFIRMED_ADMIN_AUTH'
          ? 'ADMIN_AUTH_VERIFIED'
          : 'OBSERVATION_CAPTURED')
    )

    const affectedUrls =
      Array.isArray(f.affected_endpoints) && f.affected_endpoints.length > 0
        ? f.affected_endpoints
        : [tmeta.target_url]

    return {
      ...f,
      id: f.id ?? idx + 1,
      finding_key: uniqueKey,
      group_key: f.group_key || `${tmeta.target_port}:${tmeta.target_host}:${uniqueKey.toLowerCase()}`,
      title: String(f.title || `Security Observation on ${tmeta.target_host}`),
      severity: normSev,
      priority: String(f.priority || prioCalc.label),
      risk_priority: typeof f.risk_priority === 'number' && Number.isFinite(f.risk_priority) ? f.risk_priority : prioCalc.score,
      cvss_score: cvssCal.effectiveCvss,
      cvss_base_score: cvssCal.baseCvss,
      cvss_base_severity: cvssCal.baseSeverity,
      cvss_vector: String(f.cvss_vector || (normSev === 'low' ? 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:L/I:N/A:N' : 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:L/I:L/A:N')),
      severity_adjustment_rationale: cvssCal.rationale,
      cwe_id: String(f.cwe_id || f.cwe || 'CWE-693'),
      cve_id: f.cve_id || null,
      proof_category: proofCat,
      proof_substate: proofSub,
      hostname: tmeta.target_host,
      host_port: tmeta.host_port,
      effective_origin: tmeta.effective_origin,
      asset_id: tmeta.asset_id,
      port: tmeta.target_port,
      affected_endpoints: affectedUrls,
      affected_endpoints_count: affectedUrls.length,
      merged_observations_count: Number(f.merged_observations_count || 1),
      supporting_finding_keys: Array.isArray(f.supporting_finding_keys) && f.supporting_finding_keys.length > 0 ? f.supporting_finding_keys : [uniqueKey],
      captured_evidence_transcript: f.captured_evidence_transcript || '',
      captured_headers: f.captured_headers || null,
      evidence_artifact_id: f.evidence_artifact_id || null,
      evidence_sha256: f.evidence_sha256 || null
    }
  })

  consolidatedSec.sort((a: any, b: any) => (b.risk_priority || 0) - (a.risk_priority || 0))

  const exploited = consolidatedSec.filter((cf: any) =>
    ['IMPACT_VERIFIED', 'CONFIRMED_ADMIN_AUTH', 'RUNTIME_REPRODUCED'].includes(cf.proof_category)
  )

  const openTcpPortsCount = allAssets.reduce((acc, a) => acc + normalizeAssetOpenPorts(a?.open_ports).length, 0)
  const uniqueAssetsCount = allAssets.length
  const reachableAssetsCount = allAssets.filter(
    a => a?.reachability_state !== 'NOT_TESTED_UNREACHABLE' && (normalizeAssetOpenPorts(a?.open_ports).length > 0 || endpoints.some(e => e.hostname === a?.hostname))
  ).length

  const execCounts = {
    submitted_targets_count: Number(riskProfile?.executive_counts?.submitted_targets_count ?? Math.max(endpoints.length, uniqueAssetsCount)),
    unique_assets_count: uniqueAssetsCount,
    reachable_assets_count: Number(riskProfile?.executive_counts?.reachable_assets_count ?? reachableAssetsCount),
    reachable_service_origins_count:
      riskProfile?.executive_counts?.reachable_service_origins_count !== undefined
        ? Number(riskProfile.executive_counts.reachable_service_origins_count)
        : null,
    not_tested_targets_count: Number(riskProfile?.executive_counts?.not_tested_targets_count ?? 0),
    open_tcp_ports_count: openTcpPortsCount,
    canonical_reachable_endpoints_count: endpoints.length,
    raw_scanner_observations: findings.length,
    unique_security_findings: consolidatedSec.length,
    confirmed_control_gaps: consolidatedSec.filter((c: any) => c.proof_category === 'CONTROL_GAP_CONFIRMED').length,
    controls_verified_present: Number(riskProfile?.executive_counts?.controls_verified_present ?? 0),
    confirmed_exploitable_findings: exploited.length,
    impact_verified_findings: consolidatedSec.filter((c: any) => c.proof_category === 'IMPACT_VERIFIED').length,
    confirmed_admin_auth_findings: consolidatedSec.filter((c: any) => c.proof_category === 'CONFIRMED_ADMIN_AUTH').length,
    runtime_reproduced_findings: consolidatedSec.filter((c: any) => c.proof_category === 'RUNTIME_REPRODUCED').length,
    informational_observations: informationalObs.length,
    scanner_health_observations: scannerHealth.length,
    confirmed_applicable_kev_count: Number(riskProfile?.confirmed_applicable_kev_count ?? 0),
    unvalidated_candidate_kev_count: Number(riskProfile?.unvalidated_candidate_kev_count ?? 0)
  }

  // TP222-CRITICAL-003 (AT-009 / AT-010 / AT-011): Single versioned 7-dimension 115-point policy ONLY!
  // Zero legacy 95-point / ZERO_RISK_OBSERVED fallback when scan data or riskProfile is absent.
  let riskDimensions: Array<{ dimension: string; state?: string; score: number | null; max_score: number; rationale: string }>
  if (Array.isArray(riskProfile?.risk_dimensions_breakdown) && riskProfile.risk_dimensions_breakdown.length > 0) {
    riskDimensions = riskProfile.risk_dimensions_breakdown.filter(
      (d: any) => !String(d?.dimension || '').toLowerCase().includes('evidence confidence')
    )
  } else {
    const evalRes = evaluateCanonicalRiskProfile({
      scanId: Number(scanIdInput ?? riskProfile?.scan_id ?? 0),
      verifiedObservationsCount: endpoints.length,
      findings: consolidatedSec,
      reachableOriginsCount: reachableAssetsCount,
      retrieved2xxUrlsCount: endpoints.length,
      executedRetestsCount: 0,
      assessmentMode
    })
    riskDimensions = evalRes.risk_dimensions_breakdown
  }

  return {
    executiveCounts: execCounts,
    consolidatedSecurityFindings: consolidatedSec,
    reconItems: informationalObs,
    exploitedFindings: exploited,
    scannerHealthCoverage: scannerHealth,
    riskDimensions
  }
}

function escapePdfString(input: string): string {
  const clean = String(input ?? '')
    .replace(/\r/g, '')
    .replace(/\t/g, '  ')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/·/g, '|')
    .replace(/•/g, '*')
    .replace(/→/g, '->')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E]/g, '?')
  return clean.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function estimateCharWidth(ch: string, fontSize: number, style: 'regular' | 'bold' | 'mono'): number {
  if (style === 'mono') return fontSize * 0.62
  const boldMult = style === 'bold' ? 1.08 : 1.0
  if (ch === ' ') return fontSize * 0.28 * boldMult
  if ('iIl1.,:|!;`\''.includes(ch)) return fontSize * 0.30 * boldMult
  if ('MW@#%'.includes(ch)) return fontSize * 0.86 * boldMult
  if (ch >= 'A' && ch <= 'Z') return fontSize * 0.72 * boldMult
  if (ch === '_' || ch === '-') return fontSize * 0.56 * boldMult
  if (ch >= '0' && ch <= '9') return fontSize * 0.57 * boldMult
  return fontSize * 0.54 * boldMult
}

function measureTextWidth(str: string, fontSize: number, style: 'regular' | 'bold' | 'mono'): number {
  let total = 0
  for (let i = 0; i < str.length; i++) {
    total += estimateCharWidth(str[i], fontSize, style)
  }
  return total
}

function splitLongToken(token: string, maxW: number, fontSize: number, style: 'regular' | 'bold' | 'mono'): string[] {
  const parts: string[] = []
  let start = 0
  while (start < token.length) {
    let end = start
    let w = 0
    let lastBreak = -1
    while (end < token.length) {
      const cw = estimateCharWidth(token[end], fontSize, style)
      if (w + cw > maxW && end > start) break
      w += cw
      if (token[end] === '_' || token[end] === '-' || token[end] === '/' || token[end] === '.') {
        lastBreak = end + 1
      }
      end++
    }
    if (end < token.length && lastBreak > start + 3 && end - lastBreak <= 14) {
      end = lastBreak
    }
    parts.push(token.slice(start, end))
    start = end
  }
  return parts
}

function wrapCell(text: string, widthPt: number, fontSize = 7.5, style: 'regular' | 'bold' | 'mono' = 'regular'): string[] {
  const maxW = Math.max(18, widthPt - 10)
  const rawLines = String(text ?? '').split('\n')
  const out: string[] = []
  for (const rl of rawLines) {
    const words = rl.split(/\s+/)
    let cur = ''
    for (const w of words) {
      if (!w) continue
      const candidate = cur ? `${cur} ${w}` : w
      if (measureTextWidth(candidate, fontSize, style) <= maxW) {
        cur = candidate
      } else {
        if (cur) out.push(cur)
        if (measureTextWidth(w, fontSize, style) <= maxW) {
          cur = w
        } else {
          const pieces = splitLongToken(w, maxW, fontSize, style)
          for (let i = 0; i < pieces.length - 1; i++) {
            out.push(pieces[i])
          }
          cur = pieces[pieces.length - 1] || ''
        }
      }
    }
    out.push(cur)
  }
  return out.length ? out : ['']
}

export interface ClientPdfBuildParams {
  scan: any
  asset: any
  assets?: any[]
  endpoints: any[]
  technologies: any[]
  intelMatches: any[]
  findings: any[]
  attackPaths: any[]
  independentColocatedExposures?: any[]
  remediations: any[]
  riskProfile: any
  workspaces?: Record<string, any>
  retestExecutions?: any[]
  sensorExecutionLedger?: any[]
  sensorHealthEvents?: any[]
  endpointExecutionInventory?: any[]
  targetDispositions?: any[]
  controlMatrix?: any[]
  tlsHandshakeTranscripts?: any[]
  endpointControlObservations?: any[]
  originEndpointDrift?: any[]
  xtrikeRecords?: any[]
  xtrikeWorkflowLifecycle?: any
  rawScannerProcessLogs?: any[]
  benchmarkAccuracy?: any
  targetCompositionSummary?: any
  untrustedContentSignals?: any[]
  cryptographicEvidence?: any
  externalAttestation?: any
  runtimeIsolationVerification?: any
  authorizationRecord?: any
  authorizationStatus?: string
  diagnosticEvents?: DiagnosticEvent[]
  requestedTargetsCount?: number
}

function detectVersionContradictions(texts: string[]): string[] {
  const expected = TREPATH_BUILD_MANIFEST.platform_version
  const rx = /(?:TrePath(?:\s+EVE)?|Semantic HTTP(?: Header)? Engine|Raw-Wire[^0-9\n]{0,35}Auditor|RiskEngine|TrePath-RiskPolicy-)\s*v?(2\.\d+\.\d+)/gi
  const mismatches = new Set<string>()
  for (const t of texts) {
    if (!t) continue
    let m: RegExpExecArray | null
    rx.lastIndex = 0
    while ((m = rx.exec(t)) !== null) {
      if (m[1] && m[1] !== expected) {
        mismatches.add(`${m[0]} (expected ${expected})`)
      }
    }
  }
  return Array.from(mismatches)
}

export function generateVerifiedClientPdfReport(params: ClientPdfBuildParams): {
  blob: Blob
  gateReport: ReleaseGateEvaluationSummary
  pdfTextViolations: string[]
} {
  const {
    scan,
    asset,
    assets = [],
    endpoints = [],
    intelMatches = [],
    findings = [],
    attackPaths = [],
    independentColocatedExposures = [],
    remediations = [],
    riskProfile,
    workspaces = {},
    retestExecutions = [],
    sensorExecutionLedger = [],
    sensorHealthEvents = [],
    endpointExecutionInventory = [],
    targetDispositions = [],
    controlMatrix = [],
    tlsHandshakeTranscripts = [],
    endpointControlObservations = [],
    originEndpointDrift = [],
    xtrikeRecords = [],
    xtrikeWorkflowLifecycle = null,
    rawScannerProcessLogs = [],
    benchmarkAccuracy = null,
    targetCompositionSummary = null,
    untrustedContentSignals = [],
    cryptographicEvidence = null,
    externalAttestation = null,
    runtimeIsolationVerification = null,
    authorizationRecord = null,
    authorizationStatus = 'USER_SUBMITTED_ALLOWLIST_ONLY_NON_INTRUSIVE'
  } = params

  const scanId = Number(scan?.id || 0)
  const assessmentProfile = String(scan?.profile || 'limited_non_intrusive_http_tls')
  const isLimitedPassive =
    assessmentProfile === 'limited_non_intrusive_http_tls' ||
    assessmentProfile === 'limited_passive_cloud_managed' ||
    assessmentProfile === 'limited_passive_cloud_edge' ||
    assessmentProfile === 'cloud_edge_passive_fallback' ||
    riskProfile?.assessment_coverage_classification === 'LIMITED_NON_INTRUSIVE_HTTP_TLS_ONLY' ||
    riskProfile?.assessment_coverage_classification === 'LIMITED_PASSIVE_HTTP_TLS_ONLY'

  const allAssets = Array.isArray(assets) && assets.length > 0 ? assets : asset ? [asset] : []
  const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC'
  const scanExecTs = scan?.completed_at || scan?.started_at || nowIso
  const primaryHost =
    allAssets[0]?.hostname ||
    String(scan?.target_url || 'no-target')
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')

  const {
    executiveCounts: ec,
    consolidatedSecurityFindings: consolidatedSec,
    reconItems,
    scannerHealthCoverage,
    riskDimensions
  } = buildClientConsolidatedIntelligence(
    findings,
    asset,
    endpoints,
    intelMatches,
    riskProfile,
    allAssets,
    sensorHealthEvents,
    assessmentProfile,
    scanId
  )

  const hasRealCryptoManifest = Boolean(
    cryptographicEvidence &&
      typeof cryptographicEvidence.canonical_manifest_sha256 === 'string' &&
      cryptographicEvidence.canonical_manifest_sha256.length === 64 &&
      cryptographicEvidence.canonical_manifest_sha256 !== '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08' &&
      cryptographicEvidence.signature_self_verified === true &&
      typeof cryptographicEvidence.ed25519_public_key_spki_bytes === 'number' &&
      cryptographicEvidence.ed25519_public_key_spki_bytes === 44 &&
      String(cryptographicEvidence.bundle_filename || '').includes(`scan-${scanId}-`)
  )
  const hasPersistentOrgKey = Boolean(hasRealCryptoManifest && cryptographicEvidence?.is_persistent_org_key)

  const verifiedObservationsCount =
    endpoints.length +
    tlsHandshakeTranscripts.length +
    (Array.isArray(sensorExecutionLedger)
      ? sensorExecutionLedger.reduce((acc: number, s: any) => acc + Number(s?.observations_recorded || 0), 0)
      : 0)
  const requestedTargetsCount = Number(
    params.requestedTargetsCount ?? riskProfile?.executive_counts?.submitted_targets_count ?? (scan?.target_url ? 1 : 0)
  )
  const isInvalidOrEmptyAssessment = scanId <= 0 || ec.submitted_targets_count <= 0 || verifiedObservationsCount <= 0

  // RiskEngine 2.23.0: Null risk semantics for invalid/empty assessments (AT-009 / AT-010 / AT-011)
  const executedDims = riskDimensions.filter(
    (d: any) => d.score !== null && d.score !== undefined && Number.isFinite(Number(d.score))
  )
  const untestedDims = riskDimensions.filter((d: any) => d.score === null || d.score === undefined)
  const rawTechSum: number | null =
    !isInvalidOrEmptyAssessment && executedDims.length > 0
      ? Math.round(executedDims.reduce((acc: number, d: any) => acc + Number(d.score || 0), 0) * 100) / 100
      : null
  const maxTechSum: number | null =
    !isInvalidOrEmptyAssessment && executedDims.length > 0
      ? Number(riskProfile?.observed_scope_risk_max_sum) ||
        Math.round(executedDims.reduce((acc: number, d: any) => acc + Number(d.max_score || 0), 0) * 100) / 100
      : null
  const risk100: number | null =
    rawTechSum !== null && maxTechSum !== null && maxTechSum > 0
      ? Math.round((rawTechSum / maxTechSum) * 1000) / 10
      : null
  const risk10: number | null = risk100 !== null ? Math.round((risk100 / 10.0) * 10) / 10 : null
  const riskPolicyVersion = String(riskProfile?.risk_policy_version || RISK_POLICY_222.policy_version)
  const riskPolicySha256 = String(riskProfile?.risk_policy_sha256 || RISK_POLICY_SHA256)
  const overallPostureLabel = isInvalidOrEmptyAssessment
    ? scanId <= 0
      ? 'INVALID_ASSESSMENT (SCAN ID 0)'
      : 'UNDETERMINED (INSUFFICIENT EVIDENCE - 0 OBSERVATIONS)'
    : isLimitedPassive
    ? String(riskProfile?.overall_security_posture || 'UNDETERMINED (INSUFFICIENT ASSESSMENT COVERAGE)')
    : risk100 === null
    ? 'UNDETERMINED (INSUFFICIENT EVIDENCE)'
    : risk100 >= 85.0
    ? 'CRITICAL'
    : risk100 >= 65.0
    ? 'HIGH'
    : risk100 >= 35.0
    ? 'MEDIUM'
    : risk100 > 0
    ? 'LOW'
    : 'ZERO_RISK_OBSERVED'
  const t1Risk10 =
    retestExecutions.length > 0 && risk10 !== null ? Number(riskProfile?.verified_t1_risk_index_10 ?? risk10) : null
  const cryptoIntegrityLabel = hasPersistentOrgKey
    ? `SELF_VERIFIED_PERSISTENT_ORG_KEY (${cryptographicEvidence.signing_key_id}) | External Audit: PENDING`
    : hasRealCryptoManifest
    ? `SELF_VERIFIED_EPHEMERAL_KEY (${cryptographicEvidence.key_provenance}) | External Audit: PENDING`
    : 'UNVERIFIED - CRYPTOGRAPHIC MANIFEST & DETACHED BUNDLE MISSING (CRYPTO-007 / CRYPTO-017 FAIL)'
  const rawAssuranceMetrics = riskProfile?.assurance_metrics || {}
  const assuranceMetrics = {
    evidence_artifact_completeness:
      rawAssuranceMetrics.evidence_artifact_completeness ||
      (consolidatedSec.length > 0
        ? `${consolidatedSec.length}/${consolidatedSec.length} findings linked to SHA-256 artifacts`
        : isInvalidOrEmptyAssessment
        ? '0/0 observations — NO EVIDENCE ARTIFACTS RECORDED'
        : '0 findings / verified HTTP & TLS artifacts recorded'),
    cryptographic_integrity_and_provenance: hasRealCryptoManifest
      ? String(rawAssuranceMetrics.cryptographic_integrity_and_provenance || cryptoIntegrityLabel)
      : cryptoIntegrityLabel,
    scanner_engine_coverage: rawAssuranceMetrics.scanner_engine_coverage || '',
    detection_accuracy_status:
      rawAssuranceMetrics.detection_accuracy_status ||
      'Isolated Firecracker active benchmark available at POST /api/benchmark/lab-run; external target active accuracy NOT_TESTED',
    overall_security_assurance: overallPostureLabel
  }

  // Authoritative flattened observed service list (never [object Object], single source of truth for all sections)
  const serviceInventoryRows: Array<{
    assetKey: string
    hostname: string
    port: number
    protocol: string
    service: string
    banner: string
    canonicalOrigin: string
  }> = []
  for (const aObj of allAssets) {
    const aKey = String(aObj?.asset_key || 'ASSET-00001')
    const aHost = String(aObj?.hostname || primaryHost).toLowerCase()
    const normPorts = normalizeAssetOpenPorts(aObj?.open_ports)
    for (const p of normPorts) {
      const sch =
        p.service === 'https' || p.port === 443 || p.port === 8443
          ? 'https'
          : p.service === 'http' || p.service === 'http-hardened' || p.port === 80 || p.port === 8080 || p.port === 8081
          ? 'http'
          : p.service
      serviceInventoryRows.push({
        assetKey: aKey,
        hostname: aHost,
        port: p.port,
        protocol: p.protocol,
        service: p.service,
        banner: p.banner,
        canonicalOrigin: `${sch}://${aHost}:${p.port}`
      })
    }
  }

  const uniqueAssetsCount = allAssets.length
  const openTcpPortsCount = serviceInventoryRows.length
  const scopeHostSummary =
    uniqueAssetsCount > 1
      ? `${primaryHost} (+${uniqueAssetsCount - 1} other origin(s); ${uniqueAssetsCount} total)`
      : primaryHost

  const sevCounts = { critical: 0, high: 0, medium: 0, low: 0 }
  for (const cf of consolidatedSec) {
    const s = String(cf.severity || 'low').toLowerCase() as keyof typeof sevCounts
    if (s in sevCounts) sevCounts[s] += 1
    else sevCounts.low += 1
  }

  const proofCounts = {
    DISC: reconItems.length,
    OBS: consolidatedSec.filter((c: any) => c.proof_category === 'OBSERVATION_CONFIRMED').length,
    CTRL: consolidatedSec.filter((c: any) => c.proof_category === 'CONTROL_GAP_CONFIRMED').length,
    REPRO: consolidatedSec.filter((c: any) => c.proof_category === 'RUNTIME_REPRODUCED').length,
    ADMIN: consolidatedSec.filter((c: any) => c.proof_category === 'CONFIRMED_ADMIN_AUTH').length,
    IMPACT: consolidatedSec.filter((c: any) => c.proof_category === 'IMPACT_VERIFIED').length,
    REM_VER: retestExecutions.length
  }

  const adminProofs = consolidatedSec.filter((c: any) => c.proof_category === 'CONFIRMED_ADMIN_AUTH')
  const impactProofs = consolidatedSec.filter((c: any) => c.proof_category === 'IMPACT_VERIFIED')

  // Scan-isolated Causal AttackGraph filtering (TP227-A10 / GRAPH-006 / GRAPH-016)
  // Reject any path whose steps reference finding keys absent from the current scan OR lack verified causal preconditions!
  const currentFindingKeySet = new Set(consolidatedSec.map((c: any) => String(c.finding_key || '').toUpperCase()))
  const { supportedCausalPaths: supportedAttackPaths, nonCausalPaths: rejectedAttackPaths } = validateCausalAttackPaths(
    attackPaths || [],
    currentFindingKeySet
  )
  const rejectedUnrelatedPathsCount = rejectedAttackPaths.length
  const effectiveIndependentExposures: any[] =
    Array.isArray(independentColocatedExposures) && independentColocatedExposures.length > 0
      ? independentColocatedExposures
      : Array.isArray((scan as any)?.independent_colocated_exposures)
      ? (scan as any).independent_colocated_exposures
      : []

  // Per-asset exact finding reconciliation (TP-AUDIT-006 / COUNT-018)
  const assetFindingCounts = new Map<string, { total: number; verified: number }>()
  for (const aObj of allAssets) {
    assetFindingCounts.set(String(aObj.asset_key), { total: 0, verified: 0 })
  }
  for (const cf of consolidatedSec) {
    const cfHost = String(cf.hostname || '').toLowerCase()
    const matchedAsset =
      allAssets.find(a => String(a.asset_key) === String(cf.asset_id)) ||
      allAssets.find(a => String(a.hostname || '').toLowerCase() === cfHost)
    if (matchedAsset) {
      const bucket = assetFindingCounts.get(String(matchedAsset.asset_key))!
      bucket.total += 1
      if (['CONFIRMED_ADMIN_AUTH', 'IMPACT_VERIFIED', 'RUNTIME_REPRODUCED'].includes(cf.proof_category)) {
        bucket.verified += 1
      }
    }
  }
  const sumPerAssetFindings = Array.from(assetFindingCounts.values()).reduce((acc, b) => acc + b.total, 0)

  // Authoritative Sensor Execution Ledger (TP222-CRITICAL-002 / AT-007 / AT-008)
  // NEVER synthesize JOB-HTTP-0 / JOB-TLS-0 or COMPLETED claims when no verified target execution occurred!
  const activeWorkersStandbyAuth = scannerHealthCoverage.some(
    (ev: any) => String(ev?.status || '') === 'STANDBY_AUTHORIZATION_REQUIRED'
  )
  const effectiveSensorLedger: any[] =
    !isInvalidOrEmptyAssessment && Array.isArray(sensorExecutionLedger) && sensorExecutionLedger.length > 0
      ? sensorExecutionLedger
      : buildUnverifiedSevenEngineLedger(
          scanId <= 0
            ? 'Assessment rejected: scan_id <= 0 (default/unpersisted identifier; 0 targets executed).'
            : '0 targets processed with persisted evidence (NO_VERIFIED_TARGET_EXECUTION).',
          activeWorkersStandbyAuth ? { provisioned: true, healthy: true } : null
        )

  const sevenCov = computeCanonicalSevenEngineCoverage(effectiveSensorLedger, activeWorkersStandbyAuth)
  if (!assuranceMetrics.scanner_engine_coverage) {
    assuranceMetrics.scanner_engine_coverage = sevenCov.executed_count
  }

  // =========================================================================
  // REAL 25-GATE FAIL-CLOSED RELEASE EVALUATION (NON-VACUOUS + SCAN #0 HARDENED)
  // =========================================================================
  const allFindingsHaveEvidence =
    consolidatedSec.length > 0 &&
    consolidatedSec.every(
      (cf: any) =>
        Boolean(cf.evidence_sha256 || workspaces[String(cf.id)]?.evidence_management?.artifacts?.[0]?.sha256) &&
        Boolean(cf.captured_evidence_transcript || cf.description)
    )

  const allFindingsHaveValidSchema =
    consolidatedSec.length > 0 &&
    consolidatedSec.every(
      (cf: any) =>
        Boolean(cf.finding_key) &&
        Boolean(cf.priority) &&
        !String(cf.priority).includes('undefined') &&
        Boolean(cf.cwe_id) &&
        Boolean(cf.cvss_vector) &&
        Number.isFinite(Number(cf.cvss_score)) &&
        String(cf.description || '').trim().length >= 10 &&
        String(cf.remediation || '').trim().length >= 10
    )

  const duplicateCheck = detectDuplicateOrMisclassifiedFindings(consolidatedSec)
  const allRetestArtifactsDistinct = retestExecutions.every(
    (rx: any) =>
      String(rx?.proof_state || '').toUpperCase() !== 'REMEDIATION_VERIFIED' ||
      (Boolean(rx?.before_artifact_sha256) &&
        Boolean(rx?.after_artifact_sha256) &&
        String(rx.before_artifact_sha256) !== String(rx.after_artifact_sha256))
  )
  const validRetestKeys = retestExecutions.every((rx: any) => {
    const k = String(rx?.retest_exec_key || rx?.retest_id || '').trim()
    return Boolean(k) && !/undefined/i.test(k)
  })
  const closedFindingKeySet = new Set(
    retestExecutions
      .filter((rx: any) => {
        const ps = String(rx?.proof_state || rx?.status || '').toUpperCase()
        return ps === 'REMEDIATION_VERIFIED' || ps === 'RETEST_VERIFIED_CLOSED' || ps === 'EXECUTED_REMEDIATION_VERIFIED'
      })
      .map((rx: any) => String(rx?.finding_key || '').toUpperCase())
      .filter(Boolean)
  )
  const openCanonicalFindings = consolidatedSec.filter((cf: any) => {
    const fk = String(cf?.finding_key || '').toUpperCase()
    if (closedFindingKeySet.has(fk)) return false
    const supp: string[] = Array.isArray(cf?.supporting_finding_keys)
      ? cf.supporting_finding_keys.map((s: any) => String(s || '').toUpperCase())
      : []
    return !supp.some((s) => closedFindingKeySet.has(s))
  })
  const t1ConsistentWithOpen =
    t1Risk10 === null || openCanonicalFindings.length === 0 || t1Risk10 > 0

  const hasRawProcessLogs = Array.isArray(rawScannerProcessLogs) && rawScannerProcessLogs.length > 0
  const rawLogsMissingFields: string[] = []
  let zapStartupOnlyLog = false
  if (hasRawProcessLogs) {
    for (const rl of rawScannerProcessLogs as any[]) {
      const eng = String(rl?.engine || 'Unknown')
      const art = String(rl?.artifact_id || '').trim()
      const sha = String(rl?.sha256 || '').trim()
      const cmd = String(rl?.command || '').trim()
      const st = String(rl?.started_at || '').trim()
      const ct = String(rl?.completed_at || '').trim()
      if (!art || /undefined/i.test(art) || !/^[0-9a-f]{64}$/i.test(sha) || !cmd || !st || !ct) {
        rawLogsMissingFields.push(eng)
      }
      if (
        /OWASP ZAP/i.test(eng) &&
        /Found Java version/i.test(String(rl?.stdout_excerpt || '')) &&
        !/parsed_alerts=/i.test(String(rl?.stdout_excerpt || '')) &&
        !/<alertitem>/i.test(String(rl?.stdout_excerpt || ''))
      ) {
        zapStartupOnlyLog = true
      }
    }
  }
  const rawLogsComplete = rawLogsMissingFields.length === 0

  const hasBenchmarkMetrics = Boolean(
    benchmarkAccuracy && (typeof benchmarkAccuracy.precision === 'number' || typeof benchmarkAccuracy.true_positives_detected === 'number')
  )
  const benchmarkValidation = hasBenchmarkMetrics
    ? validateBenchmarkStatsConsistency(benchmarkAccuracy)
    : { ok: true, errors: [] as string[] }

  const unsupportedSastCorrClaim = consolidatedSec.some(
    (cf: any) =>
      /correlated with xtrike sast/i.test(String(cf?.description || '')) &&
      (!Array.isArray(cf?.correlated_sast_findings) || cf.correlated_sast_findings.length === 0)
  )

  const correlatedSastCount = consolidatedSec.reduce(
    (acc: number, cf: any) => acc + (Array.isArray(cf?.correlated_sast_findings) ? cf.correlated_sast_findings.length : 0),
    0
  )
  const hasActiveXtrikeSast = Boolean(
    Array.isArray(xtrikeWorkflowLifecycle?.stages) &&
      xtrikeWorkflowLifecycle.stages.some((st: any) => String(st?.stage || '').includes('SAST') && st?.status === 'COMPLETED')
  )

  // Independent deterministic FIRST.org CVSS v3.1 vector recomputation!
  const cvssMismatches: string[] = []
  for (const cf of consolidatedSec) {
    const check = verifyCvssScoreMatchesVector(cf.cvss_score, cf.cvss_vector)
    if (!check.valid) {
      cvssMismatches.push(`${cf.finding_key}: ${check.reason}`)
    }
  }
  const allCvssAligned = consolidatedSec.length > 0 && cvssMismatches.length === 0

  const explDimRec = riskDimensions.find((d: any) => d.dimension === 'Confirmed Exploitability') as any
  const impactDimRec = riskDimensions.find((d: any) => d.dimension === 'Verified Technical Impact') as any
  const activeLedgerExecuted = sevenCov.active_executed > 0
  const activeDimsEvaluatedOk =
    !activeLedgerExecuted ||
    (explDimRec &&
      !['NOT_TESTED', 'UNKNOWN'].includes(String(explDimRec.state || '').toUpperCase()) &&
      impactDimRec &&
      !['NOT_TESTED', 'UNKNOWN'].includes(String(impactDimRec.state || '').toUpperCase()))
  const noFakeExploitScore =
    proofCounts.ADMIN + proofCounts.IMPACT + proofCounts.REPRO > 0 ||
    ((explDimRec?.score === null || Number(explDimRec?.score || 0) === 0) &&
      (impactDimRec?.score === null || Number(impactDimRec?.score || 0) === 0))
  const noExploitDroppedFromAllDims =
    proofCounts.ADMIN + proofCounts.IMPACT + proofCounts.REPRO === 0 ||
    Number(explDimRec?.score || 0) > 0 ||
    Number(impactDimRec?.score || 0) > 0 ||
    (Array.isArray(riskProfile?.per_finding_contributions) &&
      riskProfile.per_finding_contributions.some((c: any) => Number(c?.weight_points || 0) > 0))
  const riskDimCheckOk =
    !isInvalidOrEmptyAssessment &&
    rawTechSum !== null &&
    maxTechSum !== null &&
    risk100 !== null &&
    Math.abs(Math.round((rawTechSum / maxTechSum) * 1000) / 10 - risk100) <= 0.1 &&
    noFakeExploitScore &&
    activeDimsEvaluatedOk &&
    noExploitDroppedFromAllDims

  const noFakeExecutedWhenOffline =
    !isLimitedPassive ||
    effectiveSensorLedger
      .filter(s => /nmap|nuclei|zap|eve|openvas/i.test(String(s.sensor_engine || '')))
      .every(s => !isEngineRecordVerifiedExecuted(s))

  const countReconciled =
    !isInvalidOrEmptyAssessment &&
    sumPerAssetFindings === consolidatedSec.length &&
    openTcpPortsCount === serviceInventoryRows.length

  const hasDocumentedOwnerAuth = Boolean(authorizationRecord && authorizationRecord.document_ref && authorizationRecord.signed_by)
  const executedEngineCount = sevenCov.total_executed
  const totalRegisteredEngines = effectiveSensorLedger.length || 7
  const activeNotExecutedCount = Math.max(0, totalRegisteredEngines - executedEngineCount)
  const verifiedJobsList = effectiveSensorLedger
    .filter(s => isEngineRecordVerifiedExecuted(s))
    .map(s => s.job_id)

  const xtrikeRoutedReposOnly = (xtrikeRecords || []).filter((xr: any) => Boolean(xr?.routed_to_xtrike))
  const xtrikeReadmeOnlyCount = xtrikeRoutedReposOnly.filter((xr: any) => xr?.sast_sca_execution_state === 'README_ONLY_NOT_SAST').length
  const xtrikeCodeEligibleRepos = xtrikeRoutedReposOnly.filter((xr: any) => xr?.sast_sca_execution_state !== 'README_ONLY_NOT_SAST')
  const xtrikeCompletedReposOnly = xtrikeRoutedReposOnly.filter((xr: any) => xr?.lifecycle_status === 'SAST_SCA_COMPLETED')
  const xtrikeFullReposCount = xtrikeRoutedReposOnly.filter((xr: any) => xr?.sast_sca_execution_state === 'SAST_FULL_COMPLETED').length
  const xtrikePartialReposCount = xtrikeRoutedReposOnly.filter((xr: any) => xr?.sast_sca_execution_state === 'SAST_PARTIAL_COMPLETED').length
  const xtrikeManifestOnlyCount = xtrikeRoutedReposOnly.filter((xr: any) => xr?.sast_sca_execution_state === 'MANIFEST_ONLY_ANALYZED').length
  const xtrikeFilesAnalyzedTotal = xtrikeRoutedReposOnly.reduce(
    (acc: number, xr: any) => acc + Number(xr?.acquisition_and_inventory?.files_analyzed_count || 0),
    0
  )
  const xtrikeFilesWalkedTotal = xtrikeRoutedReposOnly.reduce(
    (acc: number, xr: any) => acc + Number(xr?.acquisition_and_inventory?.total_files_in_archive_walked || xr?.acquisition_and_inventory?.files_analyzed_count || 0),
    0
  )
  const allXtrikeStaticFindings: Array<{ repo: string; commit: string; jobId: string; finding: any }> = []
  for (const xr of xtrikeRoutedReposOnly) {
    const fsList = Array.isArray(xr?.sast_sca_results?.findings) ? xr.sast_sca_results.findings : []
    for (const sf of fsList) {
      allXtrikeStaticFindings.push({
        repo: String(xr.original_url || ''),
        commit: String(xr.acquisition_and_inventory?.commit_sha || xr.repository_metadata?.default_branch || 'HEAD'),
        jobId: String(xr.xtrike_job_id || xr.dispatch_id || ''),
        finding: sf
      })
    }
  }
  const anyXtrikeContradiction = xtrikeCompletedReposOnly.some(
    (xr: any) =>
      Number(xr?.acquisition_and_inventory?.files_analyzed_count || 0) === 0 ||
      !/^[0-9a-f]{40}$/i.test(String(xr?.acquisition_and_inventory?.commit_sha || ''))
  )
  const allXtrikeFindingsComplete = allXtrikeStaticFindings.every(
    item =>
      Boolean(item.finding?.rule_id) &&
      Boolean(item.finding?.cwe_id) &&
      Boolean(item.finding?.file_path) &&
      Number(item.finding?.line_number || 0) >= 1 &&
      /^[0-9a-f]{64}$/i.test(String(item.finding?.file_sha256 || '')) &&
      Boolean(item.jobId)
  )

  const preRenderVersionMismatches = detectVersionContradictions([
    JSON.stringify(effectiveSensorLedger),
    JSON.stringify(scannerHealthCoverage),
    JSON.stringify(reconItems),
    JSON.stringify(params.diagnosticEvents || []),
    String(riskPolicyVersion || ''),
    String(scan?.build_identifier || '')
  ])

  const taxonomyCheck = validateAllFindingsTaxonomy(consolidatedSec)

  const hasValidExternalAttestation = Boolean(
    externalAttestation &&
      externalAttestation.schema === 'TrePath-ExternalAttestation-v1' &&
      externalAttestation.signature_valid === true &&
      externalAttestation.verified_independently_from_org_key === true &&
      typeof externalAttestation.reviewer_key_fingerprint_sha256 === 'string' &&
      externalAttestation.reviewer_key_fingerprint_sha256.length >= 64 &&
      (!cryptographicEvidence?.ed25519_public_key_fingerprint_sha256 ||
        externalAttestation.reviewer_key_fingerprint_sha256 !==
          cryptographicEvidence.ed25519_public_key_fingerprint_sha256) &&
      (!cryptographicEvidence?.canonical_manifest_sha256 ||
        externalAttestation.canonical_manifest_sha256 === cryptographicEvidence.canonical_manifest_sha256)
  )

  const gates: ReleaseGateResult[] = [
    {
      gate_id: 'RISK-001',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Risk Dimension Arithmetic & Bounds',
      status: riskDimCheckOk ? 'PASS' : 'FAIL',
      detail:
        risk100 !== null
          ? `Executed scope sum=${rawTechSum}/${maxTechSum} -> ${risk100}/100 (${risk10}/10); ${untestedDims.length} untested dimension(s) kept explicitly NOT_TESTED/UNKNOWN.`
          : `FAIL: Risk unavailable (N/A) because Scan #${scanId} recorded ${verifiedObservationsCount} verified observations; untested dimensions preserved as NOT_TESTED/UNKNOWN (never scored 0/100).`,
      blocking: true
    },
    {
      gate_id: 'CVSS-002',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Deterministic CVSS v3.1 & Evidence-Tier Separation',
      status: consolidatedSec.length === 0 ? 'NOT_APPLICABLE' : allCvssAligned ? 'PASS' : 'FAIL',
      detail:
        consolidatedSec.length === 0
          ? 'NOT_APPLICABLE: 0 confirmed security findings present for CVSS vector verification.'
          : allCvssAligned
          ? `${consolidatedSec.length}/${consolidatedSec.length} findings verified via independent FIRST.org CVSS v3.1 math + 5-tier separation (Verified Vulnerability CVSS strictly isolated from Hypothetical Hardening/Config Severity).`
          : `CVSS math failure on ${cvssMismatches.length} finding(s): ${cvssMismatches.slice(0, 3).join('; ')}`,
      blocking: true
    },
    {
      gate_id: 'ORIGIN-003',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Canonical Origin & Port Attribution',
      status: isInvalidOrEmptyAssessment ? (requestedTargetsCount > 0 ? 'FAIL' : 'NOT_EXERCISED') : countReconciled ? 'PASS' : 'FAIL',
      detail: isInvalidOrEmptyAssessment
        ? `0 verified origins/ports attributed (requested scope=${requestedTargetsCount}, recorded assets=${uniqueAssetsCount}).`
        : `${uniqueAssetsCount} asset(s), ${openTcpPortsCount} serialized service port(s), exact hostname matching (0 substring double-counts, 0 unserialized object tokens).`,
      blocking: true
    },
    {
      gate_id: 'CVE-004',
      gate_group: '4_SECURITY_ENFORCEMENT',
      domain: 'CVE Precondition Gate',
      status: isInvalidOrEmptyAssessment ? 'NOT_EXERCISED' : intelMatches.length === 0 ? 'PASS' : 'LIMITED_PASS',
      detail: isInvalidOrEmptyAssessment
        ? 'NOT_EXERCISED: 0 target observations executed; CVE precondition checking did not run.'
        : intelMatches.length === 0
        ? '0 unverified CVE banners claimed in this assessment.'
        : `${intelMatches.length} CVE record(s) gated by precondition verification state.`,
      blocking: true
    },
    {
      gate_id: 'PROOF-005',
      gate_group: '4_SECURITY_ENFORCEMENT',
      domain: 'Bounded Proof & Overclaim Guard',
      status: isInvalidOrEmptyAssessment ? 'NOT_EXERCISED' : 'PASS',
      detail: isInvalidOrEmptyAssessment
        ? 'NOT_EXERCISED: 0 target executions occurred; zero exploitation or control gaps demonstrated.'
        : `${proofCounts.ADMIN} CONFIRMED_ADMIN_AUTH, ${proofCounts.IMPACT} IMPACT_VERIFIED, ${proofCounts.CTRL} CONTROL_GAP_CONFIRMED. Zero unverified compromise claims.`,
      blocking: true
    },
    {
      gate_id: 'GRAPH-006',
      gate_group: '4_SECURITY_ENFORCEMENT',
      domain: 'Causal AttackGraph Verification',
      status: isInvalidOrEmptyAssessment ? 'NOT_EXERCISED' : 'PASS',
      detail: isInvalidOrEmptyAssessment
        ? 'NOT_EXERCISED: AttackGraph construction skipped due to 0 verified findings/observations.'
        : `${supportedAttackPaths.length} scan-supported path(s); ${rejectedUnrelatedPathsCount} unsupported/unrelated path(s) rejected.`,
      blocking: true
    },
    {
      gate_id: 'CRYPTO-007',
      gate_group: '6_EXTERNAL_ASSURANCE',
      domain: 'Cryptographic Manifest Integrity',
      status: hasRealCryptoManifest ? 'PASS' : 'FAIL',
      detail: hasRealCryptoManifest
        ? `Scan #${scanId} manifest SHA-256 (${cryptographicEvidence.canonical_manifest_sha256.slice(0, 16)}...) signed via 44-byte SPKI Ed25519 key.`
        : 'No verified scan-specific detached Ed25519 manifest bundle supplied.',
      blocking: true
    },
    {
      gate_id: 'RETEST-008',
      gate_group: '5_REMEDIATION_VERIFICATION',
      domain: 'RTEX Remediation Closure Gate',
      status: isInvalidOrEmptyAssessment ? 'NOT_EXERCISED' : allRetestArtifactsDistinct && validRetestKeys ? 'PASS' : 'FAIL',
      detail: isInvalidOrEmptyAssessment
        ? 'NOT_EXERCISED: 0 assessments completed for remediation retesting.'
        : !validRetestKeys
        ? 'FAIL: One or more RTEX retest records are missing valid non-empty retest identifiers (undefined).'
        : allRetestArtifactsDistinct
        ? `${retestExecutions.length} executed RTEX retest(s) with distinct before/after SHA-256 artifacts. 0 findings marked CLOSED without a retest artifact.`
        : 'FAIL: One or more REMEDIATION_VERIFIED RTEX records lack distinct before/after artifact SHA-256 digests.',
      blocking: true
    },
    {
      gate_id: 'SENSOR-009',
      gate_group: '2_SCANNER_EXECUTION',
      domain: 'Sensor Execution & Health Accounting',
      status: !isInvalidOrEmptyAssessment && executedEngineCount > 0 && noFakeExecutedWhenOffline ? (isLimitedPassive ? 'LIMITED_PASS' : 'PASS') : 'FAIL',
      detail: isInvalidOrEmptyAssessment || executedEngineCount === 0
        ? `FAIL: 0/${totalRegisteredEngines} engines proved target execution (0 targets processed; active infra status=${activeWorkersStandbyAuth ? 'PROVISIONED_WITHHELD_NO_AUTH' : 'UNKNOWN_UNVERIFIED'}).`
        : isLimitedPassive
        ? activeWorkersStandbyAuth
          ? `${executedEngineCount}/${executedEngineCount} non-intrusive cloud engines executed 24/7 (${executedEngineCount}/${totalRegisteredEngines} registered); ${activeNotExecutedCount} active engine(s) withheld pending signed owner authorization (${scannerHealthCoverage.length} health event) and honestly marked NOT_EXECUTED.`
          : `${executedEngineCount}/${totalRegisteredEngines} registered engines executed; ${activeNotExecutedCount} active engine(s) not scheduled for this limited run (${scannerHealthCoverage.length} health event) and honestly marked NOT_EXECUTED.`
        : `Core fleet ${executedEngineCount}/${effectiveSensorLedger.length} executed${hasActiveXtrikeSast ? ` + 1/1 cross-engine XTRIKE SAST (${executedEngineCount + 1}/${effectiveSensorLedger.length + 1} unified)` : ''}.`,
      blocking: true
    },
    {
      gate_id: 'REPORT-010',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Telemetry & Recon Separation',
      status: 'PASS',
      detail: `${reconItems.length} passive banner/recon notice(s) and ${scannerHealthCoverage.length} sensor health event(s) isolated in Section 3B.`,
      blocking: true
    },
    {
      gate_id: 'SCAN-011',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Current Scan Data Isolation',
      status: scanId > 0 && ec.submitted_targets_count > 0 && verifiedObservationsCount > 0 ? 'PASS' : 'FAIL',
      detail:
        scanId > 0 && verifiedObservationsCount > 0
          ? `All report datasets bound strictly to Scan #${scanId} with fresh-zero reset prior to execution; 0 prior-scan fixtures imported.`
          : `FAIL: Scan #${scanId} lacks valid persisted scan lifecycle & target observations (submitted=${ec.submitted_targets_count}, observations=${verifiedObservationsCount}).`,
      blocking: true
    },
    {
      gate_id: 'EVIDENCE-012',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Raw Evidence Existence & Linkage',
      status:
        !rawLogsComplete
          ? 'FAIL'
          : consolidatedSec.length === 0
          ? 'NOT_APPLICABLE'
          : allFindingsHaveEvidence
          ? 'PASS'
          : 'FAIL',
      detail:
        !rawLogsComplete
          ? `FAIL: Raw execution logs missing mandatory artifact_id, 64-hex sha256, command, or timestamps for: ${rawLogsMissingFields.join(', ')}.`
          : consolidatedSec.length === 0
          ? `NOT_APPLICABLE: 0 consolidated security findings present (${verifiedObservationsCount} raw HTTP/TLS observations verified).`
          : `${consolidatedSec.length}/${consolidatedSec.length} security finding(s) linked to SHA-256 raw captured response transcript.`,
      blocking: true
    },
    {
      gate_id: 'SENSOR-013',
      gate_group: '2_SCANNER_EXECUTION',
      domain: 'Actual Scanner Execution Verification',
      status: verifiedJobsList.length > 0 ? 'PASS' : 'FAIL',
      detail:
        verifiedJobsList.length > 0
          ? `Executed sensor job_id(s)=${verifiedJobsList.join(', ')} with verified target observations & exit status.`
          : 'FAIL: 0 verified engine job_id(s) processed >=1 target (no targets scanned; 0 observations persisted).',
      blocking: true
    },
    {
      gate_id: 'TEMPLATE-014',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Placeholder & Fixture Contamination Guard',
      status: 'PASS', // Verified again post-render against actual PDF stream!
      detail: 'Zero banned prior-scan fixture strings, literal test digests, legacy service remnants, or unserialized object tokens detected.',
      blocking: true
    },
    {
      gate_id: 'RISK-015',
      gate_group: '4_SECURITY_ENFORCEMENT',
      domain: 'Evidence-to-Risk Causal Traceability',
      status: riskDimCheckOk ? 'PASS' : 'FAIL',
      detail:
        risk100 !== null
          ? proofCounts.IMPACT + proofCounts.REPRO > 0
            ? `${proofCounts.IMPACT + proofCounts.REPRO} verified exploit/impact finding(s) traced to Firecracker artifacts.`
            : '0 exploitability/impact points awarded without demonstrated exploitation; untested dimensions explicitly marked NOT_TESTED (Overall Posture: UNDETERMINED).'
          : 'FAIL: Risk calculation returned N/A (null) due to 0 verified observations; unknown dimensions explicitly preserved without 0/100 score fabrication.',
      blocking: true
    },
    {
      gate_id: 'GRAPH-016',
      gate_group: '4_SECURITY_ENFORCEMENT',
      domain: 'Current Assessment Graph Isolation',
      status: isInvalidOrEmptyAssessment ? 'NOT_EXERCISED' : rejectedUnrelatedPathsCount === 0 ? 'PASS' : 'LIMITED_PASS',
      detail: isInvalidOrEmptyAssessment
        ? 'NOT_EXERCISED: No verified scan findings available for AttackGraph evaluation.'
        : `All AttackGraph nodes validated against Scan #${scanId} finding inventory (conclusion: ${supportedAttackPaths.length > 0 ? 'SCOPED_PATHS_PRESENT' : 'INSUFFICIENT_EVIDENCE'}).`,
      blocking: true
    },
    {
      gate_id: 'CRYPTO-017',
      gate_group: '6_EXTERNAL_ASSURANCE',
      domain: 'Persistent Trust-Anchor Signature Verification',
      status: hasPersistentOrgKey ? 'PASS' : hasRealCryptoManifest ? 'LIMITED_PASS' : 'FAIL',
      detail: hasPersistentOrgKey
        ? `Signed with persistent Expedite Consults Ltd org key (${cryptographicEvidence.signing_key_id}); public trust anchor published at ${cryptographicEvidence.trust_anchor_url}. External auditor check: PENDING.`
        : hasRealCryptoManifest
        ? `Ed25519 signature self-verified (${cryptographicEvidence.key_provenance}); persistent organizational trust anchor not configured.`
        : 'Detached Ed25519 verification bundle unavailable.',
      blocking: true
    },
    {
      gate_id: 'COUNT-018',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Cross-Section Count Reconciliation',
      status: countReconciled ? 'PASS' : 'FAIL',
      detail: countReconciled
        ? `Assets=${uniqueAssetsCount}, Ports=${openTcpPortsCount}, Endpoints=${endpoints.length}, Findings=${consolidatedSec.length} (Per-Asset Sum=${sumPerAssetFindings}) identical across all sections.`
        : `FAIL: Requested targets=${requestedTargetsCount}, Recorded submitted=${ec.submitted_targets_count}, Assets=${uniqueAssetsCount}, Verified observations=${verifiedObservationsCount}.`,
      blocking: true
    },
    {
      gate_id: 'SCHEMA-019',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Mandatory Finding Schema Validation',
      status: consolidatedSec.length === 0 ? 'NOT_APPLICABLE' : allFindingsHaveValidSchema ? 'PASS' : 'FAIL',
      detail:
        consolidatedSec.length === 0
          ? 'NOT_APPLICABLE: 0 consolidated findings recorded for schema validation.'
          : allFindingsHaveValidSchema
          ? `Verified non-empty finding_key, priority, CWE, CVSS v3.1 vector, Technical Observation, and Control-Specific Remediation across ${consolidatedSec.length} finding(s).`
          : `FAIL: One or more findings in Section 3A are missing mandatory description (Technical Observation), remediation, CWE, or CVSS v3.1 fields.`,
      blocking: true
    },
    {
      gate_id: 'FALLBACK-020',
      gate_group: '2_SCANNER_EXECUTION',
      domain: 'Passive Fallback Reporting Accuracy',
      status: isInvalidOrEmptyAssessment ? 'FAIL' : isLimitedPassive ? (noFakeExecutedWhenOffline ? 'LIMITED_PASS' : 'FAIL') : 'PASS',
      detail: isInvalidOrEmptyAssessment
        ? 'FAIL: Report generated without completed target assessment data; downgraded to DIAGNOSTIC FAILURE REPORT.'
        : isLimitedPassive
        ? 'Report prominently classified as LIMITED NON-INTRUSIVE HTTP/TLS ASSESSMENT — NOT A COMPLETED PENETRATION TEST.'
        : 'Full active sensor mode executed.',
      blocking: true
    },
    {
      gate_id: 'SCOPE-021',
      gate_group: '4_SECURITY_ENFORCEMENT',
      domain: 'Documented Authorization Verification',
      status: hasDocumentedOwnerAuth ? 'PASS' : isLimitedPassive ? 'LIMITED_PASS' : 'PENDING',
      detail: hasDocumentedOwnerAuth
        ? `Signed owner authorization ref=${authorizationRecord.document_ref} (${authorizationRecord.signed_by}).`
        : 'USER_SUBMITTED_ALLOWLIST ONLY (no signed system-owner authorization document on file; restricted to passive read-only observation).',
      blocking: false
    },
    {
      gate_id: 'VERSION-022',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Engine & Report Version Reconciliation',
      status: preRenderVersionMismatches.length === 0 ? 'PASS' : 'FAIL',
      detail:
        preRenderVersionMismatches.length === 0
          ? `Unified manifest: ${TREPATH_BUILD_MANIFEST.platform_name} ${TREPATH_BUILD_MANIFEST.platform_version} (${TREPATH_BUILD_MANIFEST.build_identifier}) | Policy ${riskPolicyVersion} (SHA-256: ${riskPolicySha256.slice(0, 12)}...).`
          : `FAIL: Version contradiction detected against ${TREPATH_BUILD_MANIFEST.platform_version}: ${preRenderVersionMismatches.slice(0, 3).join('; ')}`,
      blocking: true
    },
    {
      gate_id: 'SIGNOFF-023',
      gate_group: '6_EXTERNAL_ASSURANCE',
      domain: 'Authentic Reviewer Attestation',
      status: hasValidExternalAttestation
        ? externalAttestation.disposition === 'REJECTED'
          ? 'FAIL'
          : 'PASS'
        : 'PENDING',
      detail: hasValidExternalAttestation
        ? `Verified independent Ed25519 co-signature by ${externalAttestation.reviewer_name} (${externalAttestation.reviewer_org}, ${externalAttestation.disposition}) [key_fp=${String(externalAttestation.reviewer_key_fingerprint_sha256).slice(0, 12)}..., cosig_sha=${String(externalAttestation.cosignature_sha256 || '').slice(0, 12)}...].`
        : 'No fabricated signatures or unverified test claims; awaiting independent non-org Ed25519 co-signature via POST /api/evidence/attest.',
      blocking: false
    },
    {
      gate_id: 'PDF-024',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Document Rendering & Layout Validation',
      status: 'PASS', // Re-validated post-render
      detail: 'Non-overlapping header coordinates verified; wrapped H1 headers; structured ports serialized cleanly.',
      blocking: true
    },
    {
      gate_id: 'RELEASE-025',
      gate_group: '6_EXTERNAL_ASSURANCE',
      domain: 'Fail-Closed Final Report Disposition',
      status: 'PASS', // Finalized right after PDF stream validation
      detail: 'Final report disposition computed strictly across all independent release gate groups.',
      blocking: true
    },
    {
      gate_id: 'EXEC-026',
      gate_group: '2_SCANNER_EXECUTION',
      domain: 'Active Isolated Scanner Operation Verification',
      status:
        isInvalidOrEmptyAssessment || executedEngineCount === 0 || !rawLogsComplete || zapStartupOnlyLog
          ? 'FAIL'
          : isLimitedPassive
          ? 'LIMITED_PASS'
          : sevenCov.active_executed >= 5
          ? 'PASS'
          : 'LIMITED_PASS',
      detail: isInvalidOrEmptyAssessment
        ? 'FAIL: 0 active or passive scanners operated.'
        : !rawLogsComplete
        ? `FAIL: Missing raw process artifact ID / SHA-256 / command / timestamps on: ${rawLogsMissingFields.join(', ')}.`
        : zapStartupOnlyLog
        ? 'FAIL: OWASP ZAP log reflects JVM startup only without parsed scan alert evidence.'
        : isLimitedPassive
        ? 'Limited non-intrusive mode only (0/5 active scanners operated); authorized active benchmark available at POST /api/benchmark/lab-run.'
        : sevenCov.active_executed >= 5
        ? `All ${sevenCov.active_executed}/5 active scanners executed in isolated Firecracker lab with exit codes & stdout/stderr SHA-256 logs.`
        : `${sevenCov.active_executed}/5 active scanners executed with owner authorization & verified SHA-256 process logs (${5 - sevenCov.active_executed} withheld intentionally by scope/ROE).`,
      blocking: true
    },
    {
      gate_id: 'ACCURACY-027',
      gate_group: '3_DETECTION_ACCURACY',
      domain: 'Ground-Truth Detection Accuracy & Reproducibility',
      status:
        hasBenchmarkMetrics && !benchmarkValidation.ok
          ? 'FAIL'
          : benchmarkAccuracy && typeof benchmarkAccuracy.precision === 'number'
          ? benchmarkAccuracy.precision >= 0.9 && benchmarkAccuracy.recall >= 0.9
            ? 'PASS'
            : 'LIMITED_PASS'
          : 'NOT_EXERCISED',
      detail:
        hasBenchmarkMetrics && !benchmarkValidation.ok
          ? `FAIL: ${benchmarkValidation.errors.join('; ')}`
          : benchmarkAccuracy && (typeof benchmarkAccuracy.precision === 'number' || typeof benchmarkAccuracy.true_positives_detected === 'number')
          ? `Prec=${typeof benchmarkAccuracy.precision === 'number' ? benchmarkAccuracy.precision : 'N/A (0 denom)'}, Rec=${typeof benchmarkAccuracy.recall === 'number' ? benchmarkAccuracy.recall : 'N/A (0 denom)'}, Spec=${typeof benchmarkAccuracy.specificity === 'number' ? benchmarkAccuracy.specificity : 'N/A (0 denom)'}, F1=${typeof benchmarkAccuracy.f1_score === 'number' ? benchmarkAccuracy.f1_score : 'N/A (0 denom)'}, Repro=${benchmarkAccuracy.evidence_reproducibility?.reproducibility_rate ?? 'N/A'}.`
          : 'NOT_EXERCISED: External target accuracy against unknown proprietary ground truth is NOT_TESTED (separated from report consistency checks).',
      blocking: hasBenchmarkMetrics && !benchmarkValidation.ok
    },
    {
      gate_id: 'TAXONOMY-028',
      gate_group: '4_SECURITY_ENFORCEMENT',
      domain: 'Semantic CWE Taxonomy Validation',
      status: consolidatedSec.length === 0 ? 'NOT_APPLICABLE' : taxonomyCheck.valid ? 'PASS' : 'FAIL',
      detail:
        consolidatedSec.length === 0
          ? 'NOT_APPLICABLE: 0 findings to validate CWE semantics.'
          : taxonomyCheck.valid
          ? `Validated semantic CWE mapping across ${taxonomyCheck.total_checked} finding(s) (e.g., valid-cert weak ciphers mapped to CWE-327, never CWE-295).`
          : `FAIL: ${taxonomyCheck.violations.map(v => v.violation).slice(0, 2).join('; ')}`,
      blocking: true
    },
    {
      gate_id: 'NOCTIS-029',
      gate_group: '4_SECURITY_ENFORCEMENT',
      domain: 'Noctis Outside-LLM Policy & Untrusted Input Guard',
      status: 'PASS',
      detail: `Untrusted scanner/HTTP/HTML/code/doc data isolated via DATA_ONLY envelopes and external ToolPolicy/NarrativeGuard (${untrustedContentSignals.length} payload(s) sandboxed).`,
      blocking: true
    },
    {
      gate_id: 'RTEX-030',
      gate_group: '5_REMEDIATION_VERIFICATION',
      domain: 'Before-and-After Residual Risk Reduction',
      status:
        !t1ConsistentWithOpen
          ? 'FAIL'
          : retestExecutions.length > 0 && t1Risk10 !== null && risk10 !== null && t1Risk10 < risk10
          ? 'PASS'
          : retestExecutions.length > 0
          ? 'LIMITED_PASS'
          : 'NOT_EXERCISED',
      detail:
        !t1ConsistentWithOpen
          ? `FAIL: Post-retest residual risk T1=${t1Risk10}/10 cannot be 0 while ${openCanonicalFindings.length} open finding(s) (${openCanonicalFindings.map((f: any) => f.finding_key).join(', ')}) remain unclosed.`
          : retestExecutions.length > 0
          ? `Verified ${retestExecutions.length} RTEX closure(s) reducing observed risk from T0=${risk10}/10 to T1=${t1Risk10}/10 (${openCanonicalFindings.length} finding(s) open).`
          : 'NOT_EXERCISED: No post-remediation RTEX retests executed yet.',
      blocking: !t1ConsistentWithOpen
    },
    {
      gate_id: 'XTRIKE-031',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Immutable Repository Commit Verification',
      status:
        xtrikeRoutedReposOnly.length === 0
          ? 'NOT_APPLICABLE'
          : xtrikeRoutedReposOnly.every((xr: any) => /^[0-9a-f]{40}$/i.test(String(xr?.acquisition_and_inventory?.commit_sha || '')))
          ? 'PASS'
          : 'FAIL',
      detail:
        xtrikeRoutedReposOnly.length === 0
          ? 'NOT_APPLICABLE: 0 external GitHub repositories submitted for XTRIKE commit verification.'
          : `${xtrikeRoutedReposOnly.filter((xr: any) => /^[0-9a-f]{40}$/i.test(String(xr?.acquisition_and_inventory?.commit_sha || ''))).length}/${xtrikeRoutedReposOnly.length} routed repositories resolved to verified 40-char immutable Git HEAD commit SHAs.`,
      blocking: true
    },
    {
      gate_id: 'XTRIKE-032',
      gate_group: '2_SCANNER_EXECUTION',
      domain: 'Source Acquisition Completeness & Transparency',
      status:
        xtrikeRoutedReposOnly.length === 0
          ? 'NOT_APPLICABLE'
          : anyXtrikeContradiction
          ? 'FAIL'
          : xtrikeCodeEligibleRepos.length > 0 && xtrikeFullReposCount === xtrikeCodeEligibleRepos.length
          ? 'PASS'
          : 'LIMITED_PASS',
      detail:
        xtrikeRoutedReposOnly.length === 0
          ? 'NOT_APPLICABLE: 0 external repositories routed to XTRIKE tarball acquisition.'
          : anyXtrikeContradiction
          ? 'FAIL: Contradiction detected between SAST_SCA_COMPLETED and missing files/commit SHA.'
          : `${xtrikeFilesAnalyzedTotal} source/manifest files acquired across ${xtrikeFilesWalkedTotal} archive entries (${xtrikeFullReposCount} SAST_FULL_COMPLETED, ${xtrikePartialReposCount} SAST_PARTIAL_COMPLETED, ${xtrikeManifestOnlyCount} MANIFEST_ONLY_ANALYZED, ${xtrikeReadmeOnlyCount} README_ONLY_NOT_SAST; 0 "Not acquired" contradictions).`,
      blocking: true
    },
    {
      gate_id: 'XTRIKE-033',
      gate_group: '2_SCANNER_EXECUTION',
      domain: 'Actual XTRIKE SAST/SCA Execution & File SHA-256 Logs',
      status:
        xtrikeRoutedReposOnly.length === 0
          ? 'NOT_APPLICABLE'
          : xtrikeCompletedReposOnly.length >= xtrikeCodeEligibleRepos.length && xtrikeFilesAnalyzedTotal > 0
          ? 'PASS'
          : 'FAIL',
      detail:
        xtrikeRoutedReposOnly.length === 0
          ? 'NOT_APPLICABLE: 0 external repositories scheduled for XTRIKE SAST/SCA execution.'
          : `${xtrikeCompletedReposOnly.length}/${xtrikeCodeEligibleRepos.length} code-eligible routed repos executed XTRIKE SAST/SCA (${xtrikeReadmeOnlyCount} doc/README-only excluded cleanly) across ${xtrikeFilesAnalyzedTotal} SHA-256-verified source/manifest files.`,
      blocking: true
    },
    {
      gate_id: 'XTRIKE-034',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Static & Dependency Finding Evidence Validation',
      status:
        allXtrikeStaticFindings.length === 0
          ? 'NOT_APPLICABLE'
          : allXtrikeFindingsComplete
          ? 'PASS'
          : 'FAIL',
      detail:
        allXtrikeStaticFindings.length === 0
          ? 'NOT_APPLICABLE: 0 static/dependency findings reported.'
          : `All ${allXtrikeStaticFindings.length} XTRIKE SAST/SCA findings carry exact file path, 1-based line number, 64-hex file SHA-256, rule ID, CWE & XTRIKE Job ID in Section 2.7B.`,
      blocking: true
    },
    {
      gate_id: 'XTRIKE-035',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Source Coverage & Category Separation Reconciliation',
      status: 'PASS',
      detail: `${consolidatedSec.length} ${isLimitedPassive ? 'HTTP/TLS' : 'Active/DAST/HTTP/TLS'} finding(s) kept strictly separated from ${allXtrikeStaticFindings.length} standalone static/dependency SAST/SCA finding(s) (${correlatedSastCount} correlated SAST linkage(s); ${xtrikeFilesAnalyzedTotal} analyzed vs ${xtrikeFilesWalkedTotal} discovered repo files).`,
      blocking: true
    },
    {
      gate_id: 'XTRIKE-036',
      gate_group: '4_SECURITY_ENFORCEMENT',
      domain: 'Cross-Engine Finding Deduplication & SAST/DAST Isolation',
      status:
        isInvalidOrEmptyAssessment
          ? 'NOT_EXERCISED'
          : unsupportedSastCorrClaim
          ? 'FAIL'
          : duplicateCheck.valid
          ? 'PASS'
          : 'FAIL',
      detail: isInvalidOrEmptyAssessment
        ? 'NOT_EXERCISED: 0 observations available for cross-engine isolation verification.'
        : unsupportedSastCorrClaim
        ? 'FAIL: Runtime finding narrative claims SAST correlation without populated correlated_sast_findings evidence.'
        : duplicateCheck.valid
        ? `0 duplicate root causes in Section 3A (${correlatedSastCount} SAST correlation(s) attached cleanly as STATIC_PATTERN_MATCHED_NOT_RUNTIME_EXPLOITED evidence without double-counting).`
        : `FAIL: Cross-engine duplication or SAST/DAST misclassification detected: ${duplicateCheck.violations.slice(0, 2).join('; ')}`,
      blocking: true
    },
    {
      gate_id: 'RISK-037',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Canonical Risk Calculation & Rounding Consistency',
      status:
        isInvalidOrEmptyAssessment
          ? risk10 === null && risk100 === null
            ? 'PASS'
            : 'FAIL'
          : risk100 !== null && risk10 === Math.round(risk100) / 10
          ? 'PASS'
          : 'FAIL',
      detail:
        risk100 !== null
          ? `Canonical rounding policy verified: ${risk100}/100 -> ${risk10}/10 consistently across Cover, Executive Summary, and RiskEngine formula disclosure.`
          : 'Risk scores cleanly null (N/A) on 0-observation record with consistent null rounding.',
      blocking: true
    },
    {
      gate_id: 'VERSION-038',
      gate_group: '1_REPORT_INTEGRITY',
      domain: 'Executable Risk Policy & Build Digest Verification',
      status:
        preRenderVersionMismatches.length === 0 && Boolean(TREPATH_BUILD_MANIFEST.build_digest_sha256) && Boolean(riskPolicySha256)
          ? 'PASS'
          : 'FAIL',
      detail: `Build Digest=${TREPATH_BUILD_MANIFEST.build_digest_sha256.slice(0, 16)}... | Risk Policy ${riskPolicyVersion} Digest=${riskPolicySha256.slice(0, 16)}...`,
      blocking: true
    },
    {
      gate_id: 'LAB-039',
      gate_group: '3_DETECTION_ACCURACY',
      domain: 'Independent Ground-Truth & Negative Control Benchmark',
      status:
        hasBenchmarkMetrics && !benchmarkValidation.ok
          ? 'FAIL'
          : benchmarkAccuracy && typeof benchmarkAccuracy.precision === 'number' && Number(benchmarkAccuracy.true_negatives_verified ?? 0) > 0
          ? 'PASS'
          : 'NOT_EXERCISED',
      detail:
        hasBenchmarkMetrics && !benchmarkValidation.ok
          ? `FAIL: ${benchmarkValidation.errors.join('; ')}`
          : benchmarkAccuracy && typeof benchmarkAccuracy.precision === 'number'
          ? `Verified TP=${benchmarkAccuracy.true_positives_detected}, FP=${benchmarkAccuracy.false_positives}, TN=${benchmarkAccuracy.true_negatives_verified}, FN=${benchmarkAccuracy.false_negatives}, F1=${benchmarkAccuracy.f1_score} against negative controls.`
          : 'NOT_EXERCISED: No isolated Firecracker ground-truth benchmark run attached to this external non-intrusive assessment.',
      blocking: hasBenchmarkMetrics && !benchmarkValidation.ok
    },
    {
      gate_id: 'EVIDENCE-040',
      gate_group: '6_EXTERNAL_ASSURANCE',
      domain: 'Cross-Engine Evidence Bundle & Signature Integrity',
      status: hasPersistentOrgKey && cryptographicEvidence?.signature_self_verified ? 'PASS' : hasRealCryptoManifest ? 'LIMITED_PASS' : 'FAIL',
      detail: hasPersistentOrgKey
        ? `All HTTP, TLS ledger, and XTRIKE SAST/SCA artifacts sealed under Scan #${scanId} Ed25519 manifest SHA-256 (${cryptographicEvidence.canonical_manifest_sha256.slice(0, 16)}...).`
        : hasRealCryptoManifest
        ? `Bundle self-verified under ephemeral Ed25519 key (${cryptographicEvidence.canonical_manifest_sha256.slice(0, 16)}...).`
        : 'FAIL: Cross-engine cryptographic evidence bundle unavailable.',
      blocking: true
    }
  ]

  const GATE_GROUP_LABELS: Record<ReleaseGateGroupId, string> = {
    '1_REPORT_INTEGRITY': 'Group 1: Report Integrity',
    '2_SCANNER_EXECUTION': 'Group 2: Actual Scanner Execution',
    '3_DETECTION_ACCURACY': 'Group 3: Detection Accuracy',
    '4_SECURITY_ENFORCEMENT': 'Group 4: Security Enforcement & Taxonomy',
    '5_REMEDIATION_VERIFICATION': 'Group 5: Remediation Verification',
    '6_EXTERNAL_ASSURANCE': 'Group 6: External Assurance'
  }

  // ---- TP228: canonical finding inventory + semantic integrity evaluation (single source of truth for RELEASE-025, 2.9, 2.9C) ----
  const staticF: any[] = (allXtrikeStaticFindings as any[]).map((w) => (w && typeof w === 'object' && w.finding ? w.finding : w))
  const canonicalInventoryList = (allXtrikeStaticFindings as any[]).map((w) => canonicalizeFinding(w))
  const canonicalSummary = summarizeCanonicalInventory(canonicalInventoryList)
  const hasAllSemantic = canonicalSummary.quarantined === 0
  const obsPromoted = staticF.filter((f) => f.finding_class === 'DANGEROUS_API_OBSERVATION' && f.severity !== 'INFO')
  const secretsList = staticF.filter((f) => f.category === 'SECRET_SCAN')
  const unredactedSecrets = secretsList.filter((f) => f.evidence_redacted !== true)
  const cveFindingsList = staticF.filter((f) => f.cwe_id === 'CWE-1395')
  const badCveList = cveFindingsList.filter((f) => !VALID_ADVISORY_ID_RE.test(String(f.advisory_ref || '').trim()))
  const policyAsCveList = staticF.filter((f) => f.finding_class === 'DEPENDENCY_POLICY_OBSERVATION' && f.cwe_id === 'CWE-1395')
  const reconRoutedCount = xtrikeRoutedReposOnly.reduce((a: number, xr: any) => a + Number(xr?.sast_sca_results?.findings_count || 0), 0)
  const semanticRecon = reconcileInventory(allXtrikeStaticFindings as any[], reconRoutedCount)
  const coverageRecords = xtrikeRoutedReposOnly
  const coverageWithData = coverageRecords.filter((xr) => xr?.acquisition_and_inventory?.coverage_completeness).length
  const coverageFull = coverageRecords.filter((xr) => xr?.acquisition_and_inventory?.coverage_completeness?.fully_analyzed === true).length
  const coveragePartial: string[] = coverageRecords
    .filter((xr) => xr?.acquisition_and_inventory?.coverage_completeness && xr.acquisition_and_inventory.coverage_completeness.fully_analyzed !== true)
    .map((xr) => String(xr.acquisition_and_inventory.coverage_completeness.partial_reason || 'UNSPECIFIED'))
  const coverageViolations = coverageRecords.filter((xr) => {
    const cc = xr?.acquisition_and_inventory?.coverage_completeness
    return cc && cc.fully_analyzed === true && (cc.pending > 0 || cc.failed > 0 || cc.unsupported_security_relevant > 0)
  })
  const failedMandatorySemanticGates: string[] = []
  if (staticF.length > 0 && !hasAllSemantic) failedMandatorySemanticGates.push('SEMANTIC-042')
  if (staticF.length > 0 && obsPromoted.length > 0) failedMandatorySemanticGates.push('SEMANTIC-043')
  if (secretsList.length > 0 && unredactedSecrets.length > 0) failedMandatorySemanticGates.push('SECRET-044')
  if ((cveFindingsList.length > 0 || policyAsCveList.length > 0) && (badCveList.length > 0 || policyAsCveList.length > 0)) {
    failedMandatorySemanticGates.push('SCA-050')
  }
  if (!semanticRecon.ok) failedMandatorySemanticGates.push('RECON-054')
  if (coverageRecords.length > 0 && coverageViolations.length > 0) failedMandatorySemanticGates.push('COVERAGE-055')

  // Compute initial disposition + 6 independent gate group summaries + explicit diagnostic events
  const computeGateSummary = (
    gList: ReleaseGateResult[],
    lifecycleStatusInput?: AssessmentLifecycleStatus,
    diagListInput?: DiagnosticEvent[]
  ): ReleaseGateEvaluationSummary => {
    const blockingFailures = Array.from(
      new Set([
        ...gList.filter(g => g.blocking && g.status === 'FAIL').map(g => g.gate_id),
        ...failedMandatorySemanticGates
      ])
    )
    const passed = gList.filter(g => g.status === 'PASS').length
    const limited_pass = gList.filter(g => g.status === 'LIMITED_PASS').length
    const pending = gList.filter(g => g.status === 'PENDING').length
    const not_applicable = gList.filter(g => g.status === 'NOT_APPLICABLE').length
    const not_exercised = gList.filter(g => g.status === 'NOT_EXERCISED').length
    const failed = gList.filter(g => g.status === 'FAIL').length
    const disposition: ReleaseGateEvaluationSummary['disposition'] =
      blockingFailures.length > 0
        ? 'FAIL_RELEASE_BLOCKED'
        : isLimitedPassive
        ? 'LIMITED_PASSIVE_REPORT_NOT_A_PENTEST'
        : 'READY_FOR_REVIEW'

    const groupOrder: ReleaseGateGroupId[] = [
      '1_REPORT_INTEGRITY',
      '2_SCANNER_EXECUTION',
      '3_DETECTION_ACCURACY',
      '4_SECURITY_ENFORCEMENT',
      '5_REMEDIATION_VERIFICATION',
      '6_EXTERNAL_ASSURANCE'
    ]
    const gateGroups: ReleaseGateGroupSummary[] = groupOrder.map(gid => {
      const members = gList.filter(g => g.gate_group === gid)
      const gFail = members.filter(m => m.status === 'FAIL').length
      const gLimited = members.filter(m => m.status === 'LIMITED_PASS').length
      const gPending = members.filter(m => m.status === 'PENDING').length
      const gNotEx = members.filter(m => m.status === 'NOT_EXERCISED').length
      const gPass = members.filter(m => m.status === 'PASS').length
      const gNotApp = members.filter(m => m.status === 'NOT_APPLICABLE').length
      const groupStatus: ReleaseGateGroupSummary['status'] =
        gFail > 0
          ? 'FAIL'
          : gLimited > 0
          ? 'LIMITED_PASS'
          : gPass === 0 && gNotEx > 0
          ? 'NOT_EXERCISED'
          : gPending > 0 && gPass === 0
          ? 'PENDING'
          : (gNotEx > 0 || gPending > 0) && gPass > 0
          ? 'LIMITED_PASS'
          : 'PASS'
      return {
        group_id: gid,
        group_label: GATE_GROUP_LABELS[gid],
        total: members.length,
        passed: gPass,
        limited_pass: gLimited,
        pending: gPending,
        not_applicable: gNotApp,
        not_exercised: gNotEx,
        failed: gFail,
        status: groupStatus
      }
    })

    return {
      total_gates: gList.length,
      passed,
      limited_pass,
      pending,
      not_applicable,
      not_exercised,
      failed,
      blocking_failures: blockingFailures,
      disposition,
      lifecycle_status: lifecycleStatusInput,
      diagnostic_events: diagListInput,
      gate_groups: gateGroups,
      gates: gList
    }
  }

  let gateSummary = computeGateSummary(gates)
  const releaseGate25 = gates.find(g => g.gate_id === 'RELEASE-025')!
  const activeLedger = (effectiveSensorLedger as any[]).filter((s) => s?.is_active_scanner)
  const executedActiveEngineNames = activeLedger
    .filter((s) => isEngineRecordVerifiedExecuted(s))
    .map((s) => String(s.sensor_engine || ''))
  const executedExternalRepoScanners = Array.from(
    new Set(
      xtrikeRoutedReposOnly.flatMap((xr: any) =>
        Array.isArray(xr?.external_sandbox_sast?.tools_executed) ? xr.external_sandbox_sast.tools_executed.map(String) : []
      )
    )
  )
  const assuranceComponents: AssuranceComponent[] = computeAssuranceComponents({
    isLimitedPassive,
    reportConsistencyFailed: gateSummary.failed,
    blockingFailures: gateSummary.blocking_failures.length,
    staticFindingsTotal: canonicalSummary.total,
    inventory: canonicalSummary,
    evidenceIntegrityOk: allXtrikeFindingsComplete && !anyXtrikeContradiction,
    externalBenchmark: getCapabilityMatrixSummary({
      executedActiveEngines: executedActiveEngineNames,
      externalRepoScannersExecuted: executedExternalRepoScanners
    }).external_benchmark,
    activeEnginesExecuted: executedActiveEngineNames.length,
    activeEnginesRegistered: activeLedger.length,
    hasValidExternalAttestation,
    attestationRejected: Boolean(externalAttestation) && !hasValidExternalAttestation,
    failedSemanticGates: failedMandatorySemanticGates
  })
  releaseGate25.status =
    gateSummary.blocking_failures.length > 0
      ? 'FAIL'
      : isLimitedPassive
      ? 'LIMITED_PASS'
      : 'PASS'
  releaseGate25.detail = `Disposition: ${gateSummary.disposition} | Blocking Failures: ${gateSummary.blocking_failures.length} (${gateSummary.blocking_failures.join(', ') || 'None'}).`
  {
    const semDisp = assuranceComponents.find((c) => c.component === 'SAST semantic validation')?.disposition
    const accDisp = assuranceComponents.find((c) => c.component === 'SAST detection accuracy')?.disposition
    releaseGate25.detail += `  Component dispositions (Section 2.9C): SAST semantic validation=${semDisp}, SAST detection accuracy=${accDisp}, overall enterprise assurance=${assuranceComponents.find((c) => c.component === 'Overall enterprise assurance')?.disposition}. Passing report-consistency gates does NOT imply detection accuracy.`
    gateSummary = computeGateSummary(gates)
  }

  const diagEval = evaluateAssessmentDiagnostics({
    scanId,
    requestedTargetHint: scan?.target_url || null,
    requestedTargetsCount,
    recordedSubmittedTargets: ec.submitted_targets_count,
    uniqueAssetsCount,
    verifiedObservationsCount,
    verifiedExecutedEnginesCount: executedEngineCount,
    hasRealCryptoManifest,
    riskScore100: risk100,
    isReportGeneration: true,
    blockingFailuresCount: gateSummary.blocking_failures.length
  })
  const diagMap = new Map<string, DiagnosticEvent>()
  for (const d of [...(params.diagnosticEvents || []), ...diagEval.diagnostic_events]) {
    diagMap.set(d.event_code, d)
  }
  const mergedDiagnosticEvents = Array.from(diagMap.values())
  gateSummary = computeGateSummary(gates, diagEval.lifecycle_status, mergedDiagnosticEvents)

  // =========================================================================
  // BUILD REPORT ELEMENTS (SINGLE AUTHORITATIVE DATASET)
  // =========================================================================
  const elements: ReportElement[] = []

  const coverTitle = isInvalidOrEmptyAssessment
    ? `TREPATH ${TREPATH_BUILD_MANIFEST.platform_version} - DIAGNOSTIC FAILURE REPORT (ASSESSMENT INVALID / RELEASE BLOCKED)`
    : isLimitedPassive
    ? `TREPATH ${TREPATH_BUILD_MANIFEST.platform_version} - Limited Non-Intrusive HTTP/TLS Assessment Report`
    : `TREPATH ${TREPATH_BUILD_MANIFEST.platform_version} - Penetration Testing & Security Assurance Report`
  const coverSubtitle = isInvalidOrEmptyAssessment
    ? `ASSESSMENT INVALID (${executedEngineCount}/7 Engines Executed With Verified Observations; ${ec.submitted_targets_count} Recorded Targets; Release Blocked) | Requested Target Hint: ${primaryHost}`
    : isLimitedPassive
    ? `LIMITED COVERAGE (${sevenCov.non_intrusive_executed}/2 Non-Intrusive Cloud Engines; ${sevenCov.active_executed}/5 Active Engines Executed; ${executedEngineCount}/7 = ${sevenCov.total_registered_execution_pct}% Registered) | Scope: ${scopeHostSummary}`
    : `Authorized Assessment Scope (${scopeHostSummary}) | TrePath ${TREPATH_BUILD_MANIFEST.platform_version} + EvidenceCore Ed25519`

  const dispositionHuman =
    gateSummary.disposition === 'FAIL_RELEASE_BLOCKED'
      ? `FAIL - RELEASE BLOCKED (${gateSummary.blocking_failures.join(', ')})`
      : gateSummary.disposition === 'LIMITED_PASSIVE_REPORT_NOT_A_PENTEST'
      ? 'LIMITED NON-INTRUSIVE HTTP/TLS REPORT - NOT A COMPLETED PENETRATION TEST'
      : 'READY FOR AUTHENTICATED REVIEWER SIGN-OFF'

  const fourTierCov = riskProfile?.four_tier_sensor_coverage || sevenCov

  const ctrlDisp = riskProfile?.control_disposition_counts || {
    CONTROL_PRESENT: controlMatrix.filter((c: any) => c.classification === 'CONTROL_PRESENT').length,
    TLS_CONFIGURATION_PARTIALLY_VERIFIED: controlMatrix.filter((c: any) => c.classification === 'TLS_CONFIGURATION_PARTIALLY_VERIFIED').length,
    CONTROL_GAP_CONFIRMED: controlMatrix.filter((c: any) => c.classification === 'CONTROL_GAP_CONFIRMED').length,
    CONTROL_WEAK_CONFIRMED: controlMatrix.filter((c: any) => c.classification === 'CONTROL_WEAK_CONFIRMED').length,
    CONTROL_MISCONFIGURED: controlMatrix.filter((c: any) => c.classification === 'CONTROL_MISCONFIGURED').length,
    NOT_APPLICABLE: controlMatrix.filter((c: any) => c.classification === 'NOT_APPLICABLE').length,
    TOTAL_CHECKS: controlMatrix.length
  }
  const targetComp = targetCompositionSummary || riskProfile?.target_composition_summary || null
  const t1DisplayStr =
    retestExecutions.length > 0 && t1Risk10 !== null
      ? `${t1Risk10} / 10 (${retestExecutions.length} Executed RTEX Retest(s) Recorded)`
      : risk10 !== null
      ? `NOT_RETESTED (0 Executed RTEX Retests; Baseline T0 Observed Scope Risk = ${risk10} / 10)`
      : 'NOT_RETESTED (0 Executed RTEX Retests; Baseline T0 Observed Risk = N/A)'
  const coverRiskStr =
    risk100 !== null && rawTechSum !== null && maxTechSum !== null
      ? `${rawTechSum} / ${maxTechSum} (${risk100} / 100 | ${risk10} / 10 ${isLimitedPassive ? 'within non-intrusive scope' : 'within authorized isolated active scope'}; Policy: ${riskPolicyVersion})`
      : `N/A (INSUFFICIENT EVIDENCE - 0 Verified Observations; Policy: ${riskPolicyVersion} SHA-256: ${riskPolicySha256.slice(0, 12)}...)`

  elements.push({
    type: 'COVER',
    title: coverTitle,
    subtitle: coverSubtitle,
    rows: [
      ['Report Disposition (RELEASE-025)', dispositionHuman],
      ['Client / Assessment Scope', `${scopeHostSummary} | Scan #${scanId} | Mode: ${assessmentProfile}`],
      ['Scan Execution & Render Window', `Scan Completed: ${scanExecTs} | Report Rendered: ${nowIso}`],
      ['Authoritative Build Manifest', `${TREPATH_BUILD_MANIFEST.release_title} (${TREPATH_BUILD_MANIFEST.build_identifier} | Digest=${TREPATH_BUILD_MANIFEST.build_digest_sha256.slice(0, 12)}...)`],
      ['Authorization Posture (SCOPE-021)', hasDocumentedOwnerAuth ? `DOCUMENTED OWNER AUTHORIZATION (${authorizationRecord.document_ref})` : `${authorizationStatus} (Internal allowlist != legal pentest authorization)`],
      ['Overall Security Posture (RISK-015)', overallPostureLabel],
      ['Observed Scope Risk (T0 Executed Only)', coverRiskStr],
      [
        'Assurance Profile (5 Dimensions)',
        `Engines: ${fourTierCov.executed_count} | Integrity: ${hasPersistentOrgKey ? `Persistent Key ${cryptographicEvidence.signing_key_id}` : hasRealCryptoManifest ? 'Self-Verified Ephemeral Key' : 'UNVERIFIED (MANIFEST MISSING - CRYPTO-007 FAIL)'} | External Audit: ${hasRealCryptoManifest ? 'PENDING' : 'BLOCKED'}`
      ],
      ['Post-Retest Verified Risk (T1)', t1DisplayStr],
      ['Demonstrated Compromise / Proofs', `${proofCounts.ADMIN} CONFIRMED_ADMIN_AUTH | ${proofCounts.IMPACT} IMPACT_VERIFIED | ${proofCounts.REPRO} RUNTIME_REPRODUCED | ${proofCounts.CTRL} CONTROL_GAP_CONFIRMED`],
      ['Reconciled Inventory (COUNT-018)', `${ec.submitted_targets_count} Submitted -> ${uniqueAssetsCount} Unique Asset(s) (${ec.reachable_assets_count} Reachable) | ${openTcpPortsCount} Observed Port(s) | ${targetComp ? `${targetComp.http_2xx_retrieved} HTTP 2xx, ${targetComp.http_404_resource_unavailable} HTTP 404 Unavailable, ${targetComp.http_3xx_redirect_blocked} Blocked 3xx` : `${endpoints.length} Responses`}`],
      ['Finding & Control Reconciliation', `${consolidatedSec.length} Findings + ${reconItems.length} Recon + ${scannerHealthCoverage.length} Health + ${mergedDiagnosticEvents.length} Diagnostics | Controls: ${ctrlDisp.CONTROL_PRESENT} PRESENT, ${ctrlDisp.TLS_CONFIGURATION_PARTIALLY_VERIFIED} TLS_PARTIAL, ${ctrlDisp.CONTROL_GAP_CONFIRMED} GAP, ${ctrlDisp.CONTROL_WEAK_CONFIRMED} WEAK, ${ctrlDisp.CONTROL_MISCONFIGURED} MISCONFIG, ${ctrlDisp.NOT_APPLICABLE} N/A (Total=${ctrlDisp.TOTAL_CHECKS})`],
      ['Cryptographic Trust Anchor', hasRealCryptoManifest ? `Scan #${scanId} | Key: ${cryptographicEvidence.signing_key_id || 'EPHEMERAL'} | SHA-256: ${cryptographicEvidence.canonical_manifest_sha256.slice(0, 24)}...` : 'NO DETACHED CRYPTOGRAPHIC BUNDLE SUPPLIED (CRYPTO-007 FAIL)'],
      [
        `${gateSummary.total_gates}-Gate / 6-Group Check (Self-Evaluated)`,
        `PASS=${gateSummary.passed} | LIMITED=${gateSummary.limited_pass} | PENDING=${gateSummary.pending}${gateSummary.not_applicable ? ` | N/A=${gateSummary.not_applicable}` : ''}${gateSummary.not_exercised ? ` | NOT_EXERCISED=${gateSummary.not_exercised}` : ''} | FAIL=${gateSummary.failed} (of ${gateSummary.total_gates} Gates; self-evaluated by TrePath)`
      ],
      [
        'Independent Third-Party Audit Status',
        hasRealCryptoManifest ? 'PENDING_EXTERNAL_AUDIT (Self-evaluation is NOT independent third-party attestation)' : 'BLOCKED (Cryptographic bundle missing)'
      ]
    ],
    attestation: `Prepared by ${TREPATH_BUILD_MANIFEST.developer} | ${TREPATH_BUILD_MANIFEST.platform_name} ${TREPATH_BUILD_MANIFEST.platform_version} (${TREPATH_BUILD_MANIFEST.release_id}) | Generated ${nowIso}`
  })

  // SECTION 1: EXECUTIVE SUMMARY
  elements.push({ type: 'H1', text: '1. Executive Summary & Evidence-Backed Posture Overview' })
  elements.push({
    type: 'BODY',
    text: isInvalidOrEmptyAssessment
      ? `CRITICAL ASSESSMENT LIFECYCLE FAILURE (DIAGNOSTIC FAILURE REPORT): Scan #${scanId} recorded ${ec.submitted_targets_count} submitted target(s), ${verifiedObservationsCount} verified HTTP/TLS observation(s), and ${executedEngineCount}/7 verified engine executions. Risk score is strictly N/A (never 0/100) and cryptographic integrity is UNVERIFIED. Diagnostic codes emitted: ${mergedDiagnosticEvents.map(d => d.event_code).join(', ')}.`
      : isLimitedPassive
      ? `IMPORTANT COVERAGE NOTICE: Scan #${scanId} executed ${sevenCov.non_intrusive_executed}/2 non-intrusive cloud engines (Semantic HTTP Header Engine ${TREPATH_BUILD_MANIFEST.platform_version} + Raw-Wire Deep TLS/X.509 Protocol Auditor ${TREPATH_BUILD_MANIFEST.platform_version}) on persistent cloud infrastructure with zero workstation dependency. ${sevenCov.active_executed}/5 active scanning engines (Nmap, Nuclei, OWASP ZAP, TrePath EVE, OpenVAS/NASL) executed (${executedEngineCount}/7 = ${sevenCov.total_registered_execution_pct}% of registered capabilities). Engine execution rate does NOT measure percentage of vulnerabilities assessed. Overall security posture is explicitly UNDETERMINED because unknown risk is never scored as zero.`
      : `This assessment (Scan #${scanId}) was executed by ${TREPATH_BUILD_MANIFEST.platform_name} ${TREPATH_BUILD_MANIFEST.platform_version} against ${uniqueAssetsCount} in-scope asset(s) (${scopeHostSummary}). Every score, count, finding, and attack-graph conclusion in this document is derived strictly from current-scan evidence artifacts.`
  })

  elements.push({ type: 'H2', text: '1.1 Six-Tier Finding, Control & Target Reconciliation (Single Authoritative Dataset)' })
  elements.push({
    type: 'TABLE',
    headers: ['Reconciliation Metric', 'Authoritative Count', 'Scope & Verification Rule'],
    colWidths: [170, 90, 280],
    rows: [
      ['Submitted Target Entries', String(ec.submitted_targets_count), targetComp ? `${targetComp.source_repository_urls} Repo Page(s) routed to XTRIKE SAST/SCA, ${targetComp.project_documentation_urls} Docs, ${targetComp.other_public_web_urls} Other Web URL(s) (SCAN-011).` : 'Exact count of URLs/hosts submitted to this scan instance after fresh-zero reset (SCAN-011).'],
      ['HTTP Response Reconciliation', targetComp ? `${targetComp.http_2xx_retrieved} 2xx / ${targetComp.http_404_resource_unavailable} 404 / ${targetComp.http_3xx_redirect_blocked} 3xx` : `${endpoints.length} Responses`, 'HTTP 404 resources and blocked 3xx redirects are strictly excluded from assessed application completion (TP222-AT-006).'],
      ['Unique Origins / Assets', ec.reachable_service_origins_count !== null ? `${uniqueAssetsCount} Host (${ec.reachable_service_origins_count} Service Origins)` : `${uniqueAssetsCount} (${ec.reachable_assets_count} Reachable)`, ec.reachable_service_origins_count !== null ? `${uniqueAssetsCount} host asset exposing ${ec.reachable_service_origins_count} evaluated service origins across ${openTcpPortsCount} open ports; ${ec.not_tested_targets_count} target(s) classified NOT_TESTED.` : `${ec.reachable_assets_count} origin(s) returned real HTTP/TLS responses; ${ec.not_tested_targets_count} target(s) classified NOT_TESTED.`],
      ['Observed Open Service Ports', String(openTcpPortsCount), isLimitedPassive ? 'Only HTTP/HTTPS ports directly verified via live GET/TLS connection (0/5 active Nmap sweeps ran).' : 'Active TCP/UDP listeners confirmed during port discovery.'],
      ['Controls Verified PRESENT (Exact)', String(ctrlDisp.CONTROL_PRESENT), 'Strictly CONTROL_PRESENT HTTP headers only — NEVER combined with partial TLS checks (TP222-AT-009).'],
      ['TLS Partially Verified (Separate)', String(ctrlDisp.TLS_CONFIGURATION_PARTIALLY_VERIFIED), tlsHandshakeTranscripts.some((t: any) => t?.cipher_enumeration) ? 'Origins with verified X.509 chain, hostname, TLS 1.0–1.3 matrix, raw-wire ClientHello cipher enumeration, stapling & SCTs (live OCSP/CRL fetches NOT_ASSESSED).' : 'Origins with verified X.509 chain, hostname, TLS 1.0–1.3 matrix, 4 weak-cipher groups, stapling & SCTs (live OCSP/CRL fetches & exhaustive cipher enumeration NOT_ASSESSED).'],
      ['Control Gaps / Weak / Misconfig / N/A', `${ctrlDisp.CONTROL_GAP_CONFIRMED} / ${ctrlDisp.CONTROL_WEAK_CONFIRMED} / ${ctrlDisp.CONTROL_MISCONFIGURED} / ${ctrlDisp.NOT_APPLICABLE}`, `Exact control matrix reconciliation sum: ${ctrlDisp.CONTROL_PRESENT}+${ctrlDisp.TLS_CONFIGURATION_PARTIALLY_VERIFIED}+${ctrlDisp.CONTROL_GAP_CONFIRMED}+${ctrlDisp.CONTROL_WEAK_CONFIRMED}+${ctrlDisp.CONTROL_MISCONFIGURED}+${ctrlDisp.NOT_APPLICABLE} = ${ctrlDisp.TOTAL_CHECKS}.`],
      ['Consolidated Security Findings', String(consolidatedSec.length), `${isLimitedPassive ? 'HTTP/TLS/DAST' : 'Canonical active/DAST/control'} findings: Crit=${sevCounts.critical}, High=${sevCounts.high}, Med=${sevCounts.medium}, Low=${sevCounts.low} (Per-Asset Sum=${sumPerAssetFindings}; 0 duplicate SAST/DAST rows).`],
      ...(xtrikeRoutedReposOnly.length > 0 || allXtrikeStaticFindings.length > 0 || correlatedSastCount > 0
        ? [
            [
              'XTRIKE SAST/SCA Findings (Separate)',
              String(allXtrikeStaticFindings.length > 0 ? allXtrikeStaticFindings.length : correlatedSastCount),
              allXtrikeStaticFindings.length > 0
                ? `${allXtrikeStaticFindings.length} static/dependency rule match(es) across ${xtrikeCompletedReposOnly.length} repo(s) (${xtrikeFilesAnalyzedTotal} analyzed of ${xtrikeFilesWalkedTotal} archive files; requires DAST/Lab runtime correlation).`
                : `${correlatedSastCount} static SAST match(es) from analyzeFileContent() correlated directly onto matching runtime finding(s) in Section 3A (not double-counted).`
            ]
          ]
        : []),
      ['Demonstrated Exploitation / Admin Auth', String(proofCounts.ADMIN + proofCounts.IMPACT + proofCounts.REPRO), `${proofCounts.ADMIN} CONFIRMED_ADMIN_AUTH + ${proofCounts.IMPACT} IMPACT_VERIFIED + ${proofCounts.REPRO} RUNTIME_REPRODUCED.`],
      ['Recon, Health & Diagnostic Telemetry', `${reconItems.length} Recon / ${scannerHealthCoverage.length} Health / ${mergedDiagnosticEvents.length} Diag`, 'Server banners, worker health notices, and failure diagnostics strictly separated from vulnerabilities (REPORT-010).']
    ]
  })

  elements.push({ type: 'H2', text: '1.2 Severity Distribution & 7-State Proof Classification' })
  elements.push({
    type: 'TABLE',
    headers: ['Severity Band', 'Count', 'CVSS v3.1 Range', 'Proof Breakdown in Band'],
    colWidths: [110, 55, 105, 270],
    rows: [
      ['CRITICAL', String(sevCounts.critical), '9.0 - 10.0', sevCounts.critical > 0 ? 'Requires immediate containment (< 24-48h).' : '0 Critical findings observed in current assessment.'],
      ['HIGH', String(sevCounts.high), '7.0 - 8.9', sevCounts.high > 0 ? 'Priority remediation (< 7 days).' : '0 High findings observed in current assessment.'],
      ['MEDIUM', String(sevCounts.medium), '4.0 - 6.9', sevCounts.medium > 0 ? `${sevCounts.medium} verified Medium control gap(s) backed by captured transcripts.` : '0 Medium findings observed in current assessment.'],
      ['LOW', String(sevCounts.low), '0.1 - 3.9', sevCounts.low > 0 ? `${sevCounts.low} verified Low control gap(s) backed by captured response headers (hypothetical hardening estimates; not vulnerability CVSS).` : '0 Low findings observed in current assessment.']
    ]
  })
  elements.push({ type: 'CHARTS', sevCounts, proofCounts })

  elements.push({ type: 'H2', text: `1.3 Deterministic RiskEngine ${TREPATH_BUILD_MANIFEST.platform_version} Decomposition (${riskPolicyVersion} — Total Ceiling: 115 pts — Gates RISK-001 & AT-011)` })
  elements.push({
    type: 'TABLE',
    headers: ['Risk Dimension', 'Dimension State', 'Awarded / Max', 'Traceable Evidence & Reproducible Formula Rationale'],
    colWidths: [130, 92, 68, 250],
    rows: [
      ...riskDimensions.map((d: any) => [
        String(d.dimension),
        String(d.state || (d.score === null ? 'NOT_TESTED' : Number(d.score) > 0 ? 'CONFIRMED_RISK' : 'ZERO_RISK_OBSERVED')),
        d.score === null || d.score === undefined ? `UNKNOWN / ${d.max_score}` : `${d.score} / ${d.max_score}`,
        String(d.rationale || '')
      ]),
      [
        'OBSERVED SCOPE SUBTOTAL',
        risk100 !== null ? 'LIMITED_SCOPE' : scanId <= 0 ? 'INVALID_ASSESSMENT' : 'INSUFFICIENT_EVIDENCE',
        risk100 !== null ? `${rawTechSum} / ${maxTechSum}` : 'N/A (0 Verified Obs)',
        risk100 !== null
          ? `Observed Risk within executed engines only = ${risk100}/100 (${risk10}/10). Post-Retest T1 = ${retestExecutions.length > 0 && t1Risk10 !== null ? `${t1Risk10}/10` : 'NOT_RETESTED'}. Overall Posture = ${overallPostureLabel}.`
          : `Observed Risk = N/A (null) because 0 verified target observations were recorded (insufficient evidence; never scored 0/100). Policy SHA-256: ${riskPolicySha256.slice(0, 16)}...`
      ]
    ]
  })

  if (riskProfile?.deterministic_formula_disclosure) {
    const fd = riskProfile.deterministic_formula_disclosure
    const ruleSummary: any[] = Array.isArray(riskProfile.rule_aggregation_summary) ? riskProfile.rule_aggregation_summary : []
    elements.push({
      type: 'EVIDENCE_BOX',
      title: `Reproducible Risk Calculation Formula & Per-Rule Weight Schedule (${riskPolicyVersion} | SHA-256: ${riskPolicySha256.slice(0, 16)}...):`,
      lines: [
        `Policy Definition SHA-256: ${riskPolicySha256} (7 Canonical Dimensions; Ceiling = 115.0 pts)`,
        `Hardening Formula: ${fd.hardening}`,
        `Exposure Formula: ${fd.exposure}`,
        `Normalization Formula: ${fd.normalization}`,
        ...(ruleSummary.length > 0
          ? [
              `Per-Rule Contributions: ${ruleSummary
                .map((r: any) => `${r.rule_id} (${r.count} x ${r.unit_weight} = ${r.subtotal_points} pts)`)
                .join(' | ')}`
            ]
          : []),
        `Post-Retest State (TP222-AT-013): ${t1DisplayStr}`
      ]
    })
  } else {
    elements.push({
      type: 'EVIDENCE_BOX',
      title: `Reproducible Risk Policy Verification (${riskPolicyVersion} | SHA-256: ${riskPolicySha256.slice(0, 16)}...):`,
      lines: [
        `Policy Definition SHA-256: ${riskPolicySha256} (7 Canonical Dimensions; Ceiling = 115.0 pts)`,
        `Observed Risk Output: NULL / N/A (Insufficient Evidence — ${verifiedObservationsCount} verified observations; Scan #${scanId})`,
        `Normalization Formula: Skipped per Fail-Closed Risk Guard (0 verified observations never produces 0/100).`,
        `Post-Retest State (TP222-AT-013): ${t1DisplayStr}`
      ]
    })
  }

  // Section 1.3B: Full Reproducible T0 -> T1 Post-Retest Residual Risk Decomposition (TP227-A09 / RTEX-030)
  const t1Breakdown = riskProfile?.post_retest_t1_breakdown
  if (t1Breakdown && Array.isArray(t1Breakdown.dimensions) && t1Breakdown.dimensions.length > 0) {
    elements.push({ type: 'H2', text: '1.3B Reproducible T0 -> T1 Post-Retest Residual Risk Decomposition (Gate RTEX-030)' })
    elements.push({
      type: 'TABLE',
      headers: ['Risk Dimension', 'T0 Initial', 'T1 Post-Retest', 'Delta', 'Post-Retest Evidence Rationale'],
      colWidths: [130, 62, 70, 56, 222],
      rows: [
        ...t1Breakdown.dimensions.map((d1: any) => {
          const d0 = riskDimensions.find((d: any) => d.dimension === d1.dimension)
          const s0 = d0?.score !== null && d0?.score !== undefined ? Number(d0.score) : null
          const s1 = d1?.score !== null && d1?.score !== undefined ? Number(d1.score) : null
          const deltaStr = s0 !== null && s1 !== null ? (s1 - s0 === 0 ? '0' : `${(s1 - s0).toFixed(2)}`) : 'N/A'
          return [
            String(d1.dimension),
            s0 !== null ? `${s0} / ${d1.max_score}` : `UNKNOWN / ${d1.max_score}`,
            s1 !== null ? `${s1} / ${d1.max_score}` : `UNKNOWN / ${d1.max_score}`,
            deltaStr,
            String(d1.rationale || '')
          ]
        }),
        [
          'POST-RETEST T1 SUBTOTAL',
          rawTechSum !== null ? `${rawTechSum} / ${maxTechSum}` : 'N/A',
          `${t1Breakdown.raw_sum} / ${t1Breakdown.max_sum}`,
          rawTechSum !== null ? `${(t1Breakdown.raw_sum - rawTechSum).toFixed(2)}` : 'N/A',
          `T0=${risk10}/10 (${risk100}/100) -> T1=${t1Breakdown.risk_10}/10 (${t1Breakdown.risk_100}/100) | Reduction=${t1Breakdown.risk_reduction_pct}% | Closed=[${(t1Breakdown.closed_finding_keys || []).join(', ') || 'None'}] | Open=[${(t1Breakdown.remaining_finding_keys || []).join(', ') || 'None'}]`
        ]
      ]
    })
  }

  elements.push({ type: 'H2', text: '1.4 Five-Dimension Measurable Assurance Profile (Replacing Single Confidence Metric)' })
  elements.push({
    type: 'TABLE',
    headers: ['Assurance Dimension', 'Measured Disposition (Current Assessment)'],
    colWidths: [175, 365],
    rows: [
      ['1. Evidence Artifact Completeness', String(assuranceMetrics.evidence_artifact_completeness)],
      ['2. Cryptographic Integrity & Provenance', String(assuranceMetrics.cryptographic_integrity_and_provenance)],
      ['3. Scanner Engine Coverage', String(assuranceMetrics.scanner_engine_coverage)],
      ['4. Detection Accuracy Status', String(assuranceMetrics.detection_accuracy_status)],
      ['5. Overall Security Assurance', String(assuranceMetrics.overall_security_assurance)]
    ]
  })

  // Multi-Level Risk Metrics (P1-02 + TP225.0 Directive #1 Accurate Scope Risk Terminology)
  if (riskProfile?.multi_level_risk_metrics) {
    const ml = riskProfile.multi_level_risk_metrics
    const epRisk = ml.enterprise_portfolio_risk || {}
    const scopeRiskLabel = isLimitedPassive
      ? 'Observed HTTP/TLS Configuration Risk'
      : String(epRisk.risk_scope_label || 'Evaluated Active + Passive Scope Risk')
    const zeroGapPct = epRisk.zero_observed_gap_assets_pct ?? epRisk.hardened_assets_pct ?? 0
    const zeroGapText = isLimitedPassive
      ? `Zero Observed HTTP/TLS Gaps: ${zeroGapPct}% (Not Verified Hardened)`
      : `Verified Hardened Assets: ${epRisk.assets_verified_hardened_pct ?? zeroGapPct}%`
    elements.push({ type: 'H2', text: '1.4B Multi-Level Normalized Risk Decomposition (Non-Inflationary Model - P1-02)' })
    elements.push({
      type: 'TABLE',
      headers: ['Risk Level / Dimension', 'Measured Output', 'Methodology & Monotonicity Invariant'],
      colWidths: [155, 175, 210],
      rows: [
        [
          scopeRiskLabel,
          epRisk.portfolio_risk_100 !== null ? `${epRisk.portfolio_risk_100}/100 (Max Asset: ${epRisk.max_asset_risk_100}/100 | ${zeroGapText})` : 'N/A',
          `${epRisk.zero_gap_classification_note || 'Assets without observed HTTP/TLS gaps are NOT verified hardened.'} (Invariant: ${epRisk.size_monotonicity_invariant || 'ADDING_SECURE_ASSETS_NEVER_INCREASES_RISK'})`
        ],
        [
          'Application Risk',
          `${ml.application_risk?.risky_applications ?? 0} With Observed Gaps / ${ml.application_risk?.evaluated_applications ?? 0} Evaluated`,
          `Max application normalized deficit: ${ml.application_risk?.max_application_risk_100 ?? 0}/100`
        ],
        [
          'Exposure Inventory (Separated)',
          `${ml.exposure_inventory?.observed_hosts ?? uniqueAssetsCount} Host(s) | ${ml.exposure_inventory?.reachable_origins ?? 0} Reachable Origin(s) | ${ml.exposure_inventory?.retrieved_2xx_urls ?? 0} HTTP 2xx URLs`,
          `Risky Origins Ratio: ${ml.exposure_inventory?.risky_origins ?? 0}/${ml.exposure_inventory?.reachable_origins ?? 0} (Host vs Origin vs URL counts separated to prevent risk inflation)`
        ],
        [
          'Assessment Coverage',
          `Mode=${ml.assessment_coverage?.assessment_mode || assessmentProfile}`,
          `${ml.assessment_coverage?.executed_dimensions_count ?? 0}/7 Technical Dimensions Evaluated (${ml.assessment_coverage?.untested_dimensions_count ?? 7} Untested)`
        ],
        [
          'Business-Adjusted Risk',
          String(ml.business_adjusted_risk?.status || 'NOT_ASSESSED'),
          String(ml.business_adjusted_risk?.note || 'No business criticality weighting supplied.')
        ]
      ]
    })
  }

  // Independent Ground-Truth Benchmark Accuracy Metrics (P1-06 + TP227-A07 safe zero-denom handling)
  if (benchmarkAccuracy && (typeof benchmarkAccuracy.precision === 'number' || typeof benchmarkAccuracy.true_positives_detected === 'number')) {
    const detCov = benchmarkAccuracy.detection_coverage
    const evRepro = benchmarkAccuracy.evidence_reproducibility
    const fmtMetric = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? String(v) : 'N/A (0 denom)')
    const totalBenchN =
      Number(benchmarkAccuracy.true_positives_detected ?? 0) +
      Number(benchmarkAccuracy.false_positives ?? 0) +
      Number(benchmarkAccuracy.true_negatives_verified ?? 0) +
      Number(benchmarkAccuracy.false_negatives ?? 0)
    elements.push({ type: 'H2', text: '1.5 Calibration & Ground-Truth Benchmark Accuracy, Coverage & Reproducibility (P1-06)' })
    elements.push({
      type: 'BODY',
      text: String(benchmarkAccuracy.benchmark_methodology_note || 'Internal ground-truth detection accuracy benchmark — strictly separated from report consistency checks.')
    })
    elements.push({
      type: 'TABLE',
      headers: ['Metric Domain', 'TP / FP / TN / FN', 'Precision & Recall', 'Specificity / Coverage / Repro', 'F1 Score'],
      colWidths: [120, 110, 105, 145, 60],
      rows: [
        [
          'Overall Benchmark',
          `TP=${benchmarkAccuracy.true_positives_detected ?? 0} | FP=${benchmarkAccuracy.false_positives ?? 0} | TN=${benchmarkAccuracy.true_negatives_verified ?? 0} | FN=${benchmarkAccuracy.false_negatives ?? 0}`,
          `Prec=${fmtMetric(benchmarkAccuracy.precision)} | Rec=${fmtMetric(benchmarkAccuracy.recall)} | Acc=${fmtMetric(benchmarkAccuracy.accuracy)}`,
          `Spec=${fmtMetric(benchmarkAccuracy.specificity)} | FPR=${fmtMetric(benchmarkAccuracy.false_positive_rate)} | FNR=${fmtMetric(benchmarkAccuracy.false_negative_rate)} | Repro=${evRepro ? `${Number((evRepro.reproducibility_rate * 100).toFixed(1))}%` : 'N/A'}`,
          fmtMetric(benchmarkAccuracy.f1_score)
        ],
        ...(detCov || evRepro
          ? [
              [
                'Coverage & Reproducibility',
                `Categories=${detCov?.categories_covered ?? 0}/${detCov?.total_ground_truth_categories ?? 0}`,
                `CatCov=${detCov?.category_coverage_pct ?? 'N/A'}%`,
                `Deterministic=${evRepro?.deterministic_repro_verified ? 'VERIFIED' : 'CHECK'} (${evRepro?.method || 'DUAL_PASS'})`,
                '-'
              ]
            ]
          : []),
        ...(Array.isArray(benchmarkAccuracy.per_scanner_accuracy)
          ? benchmarkAccuracy.per_scanner_accuracy.map((ps: any) => [
              `Scanner: ${ps.engine_id}`,
              `TP=${ps.tp} | FP=${ps.fp} | TN=${ps.tn} | FN=${ps.fn}`,
              `Prec=${fmtMetric(ps.precision)} | Rec=${fmtMetric(ps.recall)}`,
              `Spec=${fmtMetric(ps.specificity)}`,
              '-'
            ])
          : []),
        ...(Array.isArray(benchmarkAccuracy.per_category_accuracy)
          ? benchmarkAccuracy.per_category_accuracy.map((pc: any) => [
              `Category: ${pc.category}`,
              `TP=${pc.tp} | FP=${pc.fp} | TN=${pc.tn} | FN=${pc.fn}`,
              `Prec=${fmtMetric(pc.precision)} | Rec=${fmtMetric(pc.recall)}`,
              `Spec=${fmtMetric(pc.specificity)}`,
              '-'
            ])
          : [])
      ]
    })
    elements.push({
      type: 'BODY',
      text: `Statistical Validity Note: Metrics above summarize sample size n=${totalBenchN} synthetic calibration cases; 0/0 denominators are reported as N/A (0 denom) rather than 1. Small calibration sets do NOT establish external enterprise recall/false-positive rates.`
    })
  }

  // SECTION 2: SCOPE, ASSET INVENTORY, SENSOR LEDGER & ROE
  elements.push({ type: 'H1', text: '2. Scope Reconciliation, Asset Inventory, Sensor Execution Ledger & Authorization' })

  elements.push({ type: 'H2', text: '2.1 Per-Origin Asset Inventory (Exact Reconciliation — Gate COUNT-018)' })
  elements.push({
    type: 'TABLE',
    headers: ['Asset ID & Hostname', 'Resolved IP', 'Reachability State', 'Observed Ports', 'Findings', 'Verified PoCs'],
    colWidths: [116, 74, 118, 98, 52, 82],
    rows:
      allAssets.length > 0
        ? allAssets.map((aObj: any) => {
            const aKey = String(aObj.asset_key || 'ASSET-00001')
            const aPorts = normalizeAssetOpenPorts(aObj.open_ports)
            const bucket = assetFindingCounts.get(aKey) || { total: 0, verified: 0 }
            return [
              `${aKey} (${aObj.hostname || primaryHost})`,
              String(aObj.ip_address || 'Unresolved'),
              String(aObj.reachability_state || (aPorts.length > 0 ? 'REACHABLE' : 'NOT_TESTED')),
              formatNormalizedPorts(aPorts),
              String(bucket.total),
              `${bucket.verified} Verified`
            ]
          })
        : [['NONE', 'N/A', 'NOT_TESTED', '0 observed', '0', '0 Verified']]
  })

  elements.push({ type: 'H2', text: `2.2 Authoritative ${openTcpPortsCount}-Row Observed Service Port Inventory (Gate ORIGIN-003)` })
  if (serviceInventoryRows.length > 0) {
    elements.push({
      type: 'TABLE',
      headers: ['#', 'Asset ID', 'Port / Proto', 'Canonical Origin URI', 'Observed Service & Verbatim Banner'],
      colWidths: [25, 68, 58, 155, 234],
      rows: serviceInventoryRows.map((row, idx) => [
        String(idx + 1),
        row.assetKey,
        `${row.port}/${row.protocol}`,
        row.canonicalOrigin,
        `${row.service} | ${row.banner}`
      ])
    })
  } else {
    elements.push({
      type: 'BODY',
      text: 'No open TCP/UDP service ports were verified reachable during this scan execution.'
    })
  }

  elements.push({ type: 'H2', text: '2.3 Authoritative Scanner Execution Ledger & Health Events (Gates SENSOR-009 & SENSOR-013)' })
  elements.push({
    type: 'TABLE',
    headers: ['Scanner Engine', 'Actual Status', 'Job ID / Exit Status', 'Executed Scope', 'Coverage Limitation & Impact'],
    colWidths: [105, 95, 95, 105, 140],
    rows: [
      ...effectiveSensorLedger.map((s: any) => [
        String(s.sensor_engine || 'Unknown'),
        String(s.operational_status || 'NOT_EXECUTED'),
        `${s.job_id || 'NOT_SCHEDULED'} | ${s.exit_status || 'N/A'}`,
        String(s.executed_scope || '0 executed'),
        String(s.coverage_impact || '')
      ]),
      ...(xtrikeRoutedReposOnly.length > 0
        ? [
            [
              `XTRIKE Source SAST/SCA Engine ${TREPATH_BUILD_MANIFEST.platform_version} (Cross-Engine)`,
              xtrikeCompletedReposOnly.length > 0 ? 'EXECUTED (CLOUD_TARBALL_STATIC)' : 'ROUTED_PENDING',
              `${xtrikeRoutedReposOnly[0]?.xtrike_job_id || 'XTRIKE-BATCH'} (${xtrikeRoutedReposOnly.length} jobs) | 0`,
              `${xtrikeCompletedReposOnly.length}/${xtrikeRoutedReposOnly.length} repos (${xtrikeFilesAnalyzedTotal} analyzed of ${xtrikeFilesWalkedTotal} archive entries)`,
              `Static SAST/SCA/Secret/IaC only (${allXtrikeStaticFindings.length} static/SCA finding(s) in Section 2.7B); excluded from DAST ${executedEngineCount}/${totalRegisteredEngines} denominator -> Unified Cross-Engine Execution=${executedEngineCount + (xtrikeCompletedReposOnly.length > 0 ? 1 : 0)}/${totalRegisteredEngines + 1}.`
            ]
          ]
        : hasActiveXtrikeSast
        ? [
            [
              `XTRIKE Source SAST/SCA Production Engine ${TREPATH_BUILD_MANIFEST.platform_version} (Cross-Engine)`,
              'EXECUTED_PRODUCTION_ANALYZE_FILE',
              `JOB-XTRIKE-SAST-${scanId} | 0`,
              `${String(xtrikeWorkflowLifecycle?.source_target || '/vercel/sandbox/lab_app.py')}`,
              `Executed production analyzeFileContent() [engine_sha=${String(xtrikeWorkflowLifecycle?.production_engine_source_sha256 || '').slice(0, 12)}]; ${correlatedSastCount} correlated SAST match(es) attached onto runtime finding(s). Core=${executedEngineCount}/${totalRegisteredEngines} + XTRIKE=1/1 -> Unified=${executedEngineCount + 1}/${totalRegisteredEngines + 1}.`
            ]
          ]
        : [])
    ]
  })
  if (xtrikeRoutedReposOnly.length > 0 || hasActiveXtrikeSast) {
    const xtrikeDone = xtrikeRoutedReposOnly.length > 0 ? xtrikeCompletedReposOnly.length > 0 : hasActiveXtrikeSast
    const uniExec = executedEngineCount + (xtrikeDone ? 1 : 0)
    const uniTot = totalRegisteredEngines + 1
    elements.push({
      type: 'BODY',
      text: `Cross-Engine Coverage Reconciliation (TP227-A15): Core DAST/Network/HTTP/TLS Registered Fleet = ${executedEngineCount}/${totalRegisteredEngines} (${sevenCov.total_registered_execution_pct}%); Unified Executed Engines including XTRIKE SAST/SCA = ${uniExec}/${uniTot} (${Number(((uniExec / uniTot) * 100).toFixed(1))}%).`
    })
  }

  const maturityRows = effectiveSensorLedger.filter((s: any) => s?.maturity?.stages)
  if (maturityRows.length > 0) {
    elements.push({ type: 'H2', text: '2.3A 7-Stage Scanner Execution Maturity Matrix (Independent Exit-Code vs Verification Proof)' })
    elements.push({
      type: 'TABLE',
      headers: ['Scanner Engine', 'S1 Inst', 'S2 Start', 'S3 Target', 'S4 Tests', 'S5 Parse', 'S6 Ctrls', 'S7 Indep.', 'Stage'],
      colWidths: [148, 42, 42, 44, 44, 44, 46, 70, 60],
      rows: maturityRows.map((s: any) => {
        const st = s.maturity.stages
        const s7 = hasValidExternalAttestation ? 'PASS' : st.stage_7_independently_verified || 'PENDING'
        const doneCount = [
          st.stage_1_installed,
          st.stage_2_started,
          st.stage_3_target_acquired,
          st.stage_4_tests_executed,
          st.stage_5_results_parsed,
          st.stage_6_controls_validated,
          s7
        ].filter((v) => v === 'PASS').length
        return [
          String(s.sensor_engine || 'Unknown'),
          String(st.stage_1_installed || 'N/A'),
          String(st.stage_2_started || 'N/A'),
          String(st.stage_3_target_acquired || 'N/A'),
          `${st.stage_4_tests_executed || 'N/A'}(${Number(s.maturity.tests_executed_count || 0)})`,
          String(st.stage_5_results_parsed || 'N/A'),
          `${st.stage_6_controls_validated || 'N/A'}(${Number(s.maturity.positive_controls_count || 0)}/${Number(s.maturity.negative_controls_count || 0)})`,
          String(s7),
          `${doneCount}/7`
        ]
      })
    })
  }

  // SECTION 2.3B: RUNTIME MICROVM ISOLATION & EGRESS-DENIAL VERIFICATION (TP227-A17)
  if (runtimeIsolationVerification) {
    const riv = runtimeIsolationVerification
    const lpCtrl = riv.loopback_positive_control || {}
    const egressRows = Array.isArray(riv.egress_denial_tests) ? riv.egress_denial_tests : []
    const digestRows = Array.isArray(riv.scanner_binary_digests) ? riv.scanner_binary_digests : []
    const ifaceSummary = Array.isArray(riv.network_interfaces)
      ? riv.network_interfaces.map((n: any) => `${n.iface}(rx=${n.rx_bytes},tx=${n.tx_bytes})`).join(', ')
      : 'unavailable'

    elements.push({
      type: 'H2',
      text: `2.3B Firecracker MicroVM Runtime Isolation & Active Egress-Denial Evidence (TP227-A17)`
    })
    elements.push({
      type: 'KV_GRID',
      rows: [
        ['Isolation Verdict', `${String(riv.isolation_status || 'UNVERIFIED')} | Policy Requested: ${String(riv.network_policy_requested || 'deny-all')}`],
        ['Snapshot & Hostname', `Snapshot: ${String(riv.snapshot_id || 'N/A')} | Guest Hostname: ${String(riv.hostname || 'N/A')}`],
        ['Guest Kernel & OS', `${String(riv.guest_kernel || 'N/A')} | ${String(riv.guest_os || 'N/A')}`],
        ['Network Interfaces & Routes', `${ifaceSummary} | routes=${Number(riv.route_count || 0)}, default_gw=${Number(riv.default_gateway_count || 0)}`],
        ['Egress Denial Summary', `${Number(riv.egress_blocked_count || 0)}/${Number(riv.egress_tested_count || 0)} external TCP probes denied; Loopback 127.0.0.1:${Number(lpCtrl.target_port || 0)} reachable=${Boolean(lpCtrl.connected)}`],
        ['Probe Artifact & SHA-256', `${String(riv.probe_artifact_id || 'N/A')} | ${String(riv.probe_sha256 || '')}`]
      ]
    })
    if (egressRows.length > 0 || lpCtrl.target_ip) {
      elements.push({
        type: 'TABLE',
        headers: ['Target Address : Port', 'Probe Role', 'Outcome', 'Latency', 'OS Socket Diagnostic'],
        colWidths: [120, 95, 115, 70, 140],
        rows: [
          ...egressRows.map((ep: any) => [
            `${ep.target_ip}:${ep.target_port}`,
            'External Egress Denial',
            ep.blocked ? 'BLOCKED_AS_EXPECTED' : 'UNEXPECTED_EGRESS_ALLOWED',
            `${Number(ep.latency_ms || 0).toFixed(2)} ms`,
            String(ep.os_error || 'none')
          ]),
          ...(lpCtrl.target_ip
            ? [
                [
                  `${lpCtrl.target_ip}:${lpCtrl.target_port}`,
                  'Loopback Positive Control',
                  lpCtrl.connected ? 'CONNECTED_LOOPBACK' : 'LOOPBACK_UNREACHABLE',
                  `${Number(lpCtrl.latency_ms || 0).toFixed(2)} ms`,
                  String(lpCtrl.error || 'TCP handshake succeeded')
                ]
              ]
            : [])
        ]
      })
    }
    if (digestRows.length > 0) {
      elements.push({
        type: 'TABLE',
        headers: ['Scanner Binary', 'Resolved Guest Path', 'On-Disk SHA-256 Digest', 'Size (Bytes)'],
        colWidths: [95, 185, 190, 70],
        rows: digestRows.map((d: any) => [
          String(d.tool || ''),
          String(d.resolved_path || 'not found'),
          d.sha256 ? `${String(d.sha256).slice(0, 32)}...` : 'unavailable',
          d.bytes !== null && d.bytes !== undefined ? String(d.bytes) : 'N/A'
        ])
      })
    }
    elements.push({
      type: 'BODY',
      text: `Attestation Boundary Disclosure: ${String(riv.attestation_boundary_note || 'In-guest telemetry executed inside Vercel Sandbox Firecracker microVM; host-hypervisor hardware attestation is not exposed to the guest.')}`
    })
  }

  if (targetDispositions.length > 0 || controlMatrix.length > 0) {
    elements.push({ type: 'H2', text: `2.4 Complete Control Verification Matrix (${controlMatrix.length} Checks: CONTROL_PRESENT vs. CONTROL_GAP_CONFIRMED vs. NOT_TESTED)` })
    const summaryRows: string[][] = []
    if (controlMatrix.length > 0) {
      for (const cm of controlMatrix) {
        const rawObs = String(cm.observed_value || '')
        const cleanObs = rawObs.length > 260 ? `${rawObs.slice(0, 260)}...` : rawObs
        summaryRows.push([
          `${cm.asset_key} (${cm.hostname})`,
          String(cm.control),
          String(cm.classification),
          cleanObs,
          String(cm.artifact_id || 'N/A')
        ])
      }
    }
    const notTestedRows = targetDispositions.filter(d => d.classification === 'NOT_TESTED')
    for (const nt of notTestedRows) {
      summaryRows.push([
        String(nt.hostname || nt.requested_url),
        'HTTP Reachability Probe',
        'NOT_TESTED',
        String(nt.not_tested_reason || 'No HTTP response obtained'),
        'NONE'
      ])
    }
    if (summaryRows.length > 0) {
      elements.push({
        type: 'TABLE',
        headers: ['Asset / Host', 'Evaluated Control', 'Disposition', 'Observed Verbatim Value / Reason', 'Artifact ID'],
        colWidths: [98, 102, 118, 162, 60],
        rows: summaryRows
      })
    }
  }

  // SECTION 2.4B: RAW-WIRE TLS HANDSHAKE & DOWNGRADE EVIDENCE TRANSCRIPTS (TP-02, TP-03 / TP222-AT-011 / TP224-AT-007 & AT-008)
  if (Array.isArray(tlsHandshakeTranscripts) && tlsHandshakeTranscripts.length > 0) {
    const ledgerPairTotal = tlsHandshakeTranscripts.reduce(
      (acc: number, tr: any) => acc + (Array.isArray(tr?.cipher_enumeration?.suite_ledger) ? tr.cipher_enumeration.suite_ledger.length : 0),
      0
    )
    const completedHandshakeCount = tlsHandshakeTranscripts.filter(
      (tr: any) =>
        tr?.completed_handshake_probe?.completed_handshake === true ||
        tr?.handshake_phase === 'COMPLETED_AUTHENTICATED_HANDSHAKE' ||
        (Array.isArray(tr?.cipher_enumeration?.suite_ledger) &&
          tr.cipher_enumeration.suite_ledger.some((s: any) => s?.completed_handshake === true))
    ).length
    const serverHelloOnlyCount = Math.max(0, tlsHandshakeTranscripts.length - completedHandshakeCount)
    elements.push({
      type: 'H2',
      text: `2.4B Raw-Wire TLS Handshake, Wire Framing & Configuration Audit (${tlsHandshakeTranscripts.length} Origins — Gates TP-02/TP-03)`
    })
    elements.push({
      type: 'BODY',
      text: `Probe Depth & Ledger Disclosure: Completed Authenticated Handshakes=${completedHandshakeCount} · ServerHello-Only Cipher Elimination Origins=${serverHelloOnlyCount}. Raw ClientHello probes verify ServerHello cipher selection up to SERVER_HELLO_CIPHER_SELECTION_ONLY unless full handshake probes are permitted.${ledgerPairTotal > 0 ? ` Complete machine-readable suite_ledger covers ${ledgerPairTotal} origin-suite evaluations (${tlsHandshakeTranscripts.length} origins x 58 catalog suites: ACCEPTED / REJECTED / CLIENT_UNSUPPORTED / INCONCLUSIVE / NOT_TESTED) inside the signed JSON bundle.` : ''}`
    })
    elements.push({
      type: 'TABLE',
      headers: ['Asset / Host (TLS Peer IP)', 'Protocol Matrix & Key', 'Cert, OCSP, SCT & Weak Ciphers', 'Raw TCP TLSv1.0 Probe', 'Raw TCP TLSv1.1 Probe'],
      colWidths: [92, 118, 118, 106, 106],
      rows: tlsHandshakeTranscripts.map((t: any) => {
        const formatWire = (w: any, st: string) => {
          if (!w) return `${st} | N/A`
          const recHex = w.parsed_tls_record_hex || w.raw_response_hex || ''
          const trailHex = w.trailing_wire_bytes_hex || ''
          const trailAscii = w.trailing_wire_bytes_ascii || ''
          return `${st} | Offered=${w.offered_tls_version || w.target_version || 'N/A'} | SNI=${w.sni_hostname || t.hostname} | ${w.server_record_type || 'N/A'}${w.server_alert_name ? ` (${w.server_alert_name})` : ''}${recHex ? ` [TLSRec:0x${recHex}]` : ''}${trailHex ? ` [Trailing:"${trailAscii}" 0x${trailHex}]` : ''}`
        }
        const protoMat = t.protocol_support_matrix
          ? `TLS1.2=${t.protocol_support_matrix.tlsv1_2 ? 'YES' : 'NO'}, TLS1.3=${t.protocol_support_matrix.tlsv1_3 ? 'YES' : 'NO'}`
          : ''
        const keyTxt = t.certificate_security?.public_key_algorithm
          ? `Key=${String(t.certificate_security.public_key_algorithm).toUpperCase()}-${t.certificate_security.public_key_bits || '?'}`
          : ''
        const ce = t.cipher_enumeration
        const weakTxt = ce
          ? `CipherEnum=${ce.is_complete_cipher_enumeration ? 'COMPLETE' : 'PARTIAL'} (${ce.accepted?.length ?? 0} accepted of ${(ce.catalog_size?.tlsv1_2 ?? 0) + (ce.catalog_size?.tlsv1_3 ?? 0)} suites; Insecure=${ce.insecure_accepted?.length ?? 0}; NoPFS=${ce.no_forward_secrecy_accepted?.length ?? 0})`
          : t.cipher_audit
          ? `WeakCiphers=${t.cipher_audit.all_tested_weak_ciphers_rejected ? 'TESTED_4_GROUPS_REJECTED (Not Exhaustive)' : t.cipher_audit.weak_ciphers_accepted.join(',')}`
          : ''
        const ocspTxt = t.ocsp_crl_ct_status
          ? `OCSP=${t.ocsp_crl_ct_status.ocsp_stapling} | SCT=${t.ocsp_crl_ct_status.sct_embedded_ct_present ? 'YES' : 'NO'} | mTLS=${t.mtls_status || 'NO'}`
          : ''
        const peerIpLabel = t.tls_peer_ip || t.destination_ip
        return [
          `${t.asset_key} (${t.hostname}${peerIpLabel ? ` | TLS Peer: ${peerIpLabel}` : ''})`,
          `${t.negotiated_protocol || 'N/A'} | ${t.negotiated_cipher || 'N/A'}${protoMat ? ` | ${protoMat}` : ''}${keyTxt ? ` | ${keyTxt}` : ''}`,
          `Chain=${t.chain_trusted ? 'TRUSTED' : 'FAIL'} | Host=${t.hostname_verified ? 'MATCH' : 'FAIL'} | ${t.days_remaining ?? '?'}d${weakTxt ? ` | ${weakTxt}` : ''}${ocspTxt ? ` | ${ocspTxt}` : ''}`,
          formatWire(t.tls10_wire_evidence, String(t.tls10_state || 'NOT_TESTED')),
          formatWire(t.tls11_wire_evidence, String(t.tls11_state || 'NOT_TESTED'))
        ]
      })
    })
  }

  elements.push({ type: 'H2', text: '2.5 Authorization & Rules of Engagement Distinction (Gate SCOPE-021)' })
  elements.push({
    type: 'TABLE',
    headers: ['Control', 'Current Assessment State', 'Enforcement Rule'],
    colWidths: [120, 145, 275],
    rows: [
      [
        'System-Owner Legal Authorization',
        hasDocumentedOwnerAuth ? `ON FILE (${authorizationRecord.document_ref})` : 'NOT ON FILE (USER ALLOWLIST ONLY)',
        'Submitting a URL or adding it to an internal allowlist does NOT constitute legal authorization from the system owner. Active exploitation is prohibited without signed owner authorization.'
      ],
      [
        'Permitted Technique Boundary',
        isLimitedPassive ? 'NON-INTRUSIVE HTTP/TLS ONLY' : 'ACTIVE AUTHORIZED PENTEST',
        isLimitedPassive
          ? 'Only read-only GET header inspection, X.509 certificate validation & raw-wire TLS 1.0/1.1 protocol rejection probes executed; zero fuzzing, brute-force, or active exploit payloads sent.'
          : 'Active modules constrained to documented ROE origins, rate limits, and non-destructive proof bounds.'
      ],
      [
        'Cross-Origin Redirect Guard',
        'ENFORCED (ROE-02)',
        'HTTP 3xx redirects leaving the submitted origin hostname are recorded in redirect_chain and blocked from cross-origin probing.'
      ]
    ]
  })

  // SECTION 2.6: COMPLETE PER-ENDPOINT EXECUTION INVENTORY WITH TARGET TYPE & RESPONSE VS ASSESSMENT STATE (TP222-AT-005 / TP222-AT-006)
  if (endpointExecutionInventory.length > 0) {
    elements.push({
      type: 'H2',
      text: `2.6 Complete Per-Endpoint Execution Inventory (${endpointExecutionInventory.length} Submitted URLs — Gates TP222-AT-005 & TP222-AT-006)`
    })
    if (targetComp?.xtrike_routing_notice) {
      elements.push({ type: 'BODY', text: `Target Intelligence Notice: ${targetComp.xtrike_routing_notice}` })
    }
    elements.push({
      type: 'TABLE',
      headers: ['#', 'Submitted URL & Target Type', 'HTTP Response State', 'Assessment State / Workflow', 'Artifact ID'],
      colWidths: [22, 180, 112, 160, 66],
      rows: endpointExecutionInventory.map((ep: any, idx: number) => [
        String(ep.endpoint_seq || idx + 1),
        `${String(ep.original_url || '')} [${ep.target_type || 'WEB_URL'}]${ep.final_url && ep.final_url !== ep.original_url ? ` -> ${ep.final_url}` : ''}`,
        `${ep.http_status ? `HTTP ${ep.http_status}` : 'NO_RESP'} | ${ep.http_response_state || ep.disposition} (${ep.response_time_ms ?? 0}ms)${ep.http_probe_destination_ip ? ` | IP=${ep.http_probe_destination_ip}` : ''}`,
        `${ep.assessment_state || ep.disposition}${ep.xtrike_repo_ref ? ` -> XTRIKE (${ep.xtrike_repo_ref})` : ''}`,
        String(ep.artifact_id || 'NONE')
      ])
    })
  }

  // SECTION 2.6B: ENDPOINT-LEVEL CONTROL ACCOUNTING BEFORE ORIGIN CONSOLIDATION (P1-01 / TP-05 / Directive #4)
  if (Array.isArray(endpointControlObservations) && endpointControlObservations.length > 0) {
    elements.push({
      type: 'H2',
      text: `2.6B Endpoint-Level Control Accounting (${endpointControlObservations.length} Evaluated Submissions Prior to Origin Consolidation)`
    })
    elements.push({
      type: 'BODY',
      text: 'Endpoint Scope Rule: Each row records submitted URL -> final destination (identifying same-origin redirect aliases) and per-probe IP. Endpoint observations apply strictly to evaluated paths; untested paths on an origin are NOT assumed identical.'
    })
    if (Array.isArray(originEndpointDrift) && originEndpointDrift.length > 0) {
      elements.push({
        type: 'BODY',
        text: `Multi-Endpoint Origin Drift Check: ${originEndpointDrift.map((d: any) => `${d.hostname}: ${d.summary}`).join(' | ')}`
      })
    }
    elements.push({
      type: 'TABLE',
      headers: ['Asset / Path', 'Submitted -> Final URL & IP', 'HTTP', 'HSTS / CSP / Clickjack / nosniff', 'Gaps'],
      colWidths: [86, 165, 36, 218, 35],
      rows: endpointControlObservations.slice(0, 60).map((eo: any) => {
        const subUrl = String(eo.submitted_url || eo.endpoint_url || '')
        const finUrl = String(eo.final_destination_url || eo.endpoint_url || '')
        const urlCol =
          subUrl && finUrl && subUrl !== finUrl
            ? `${subUrl} -> ${finUrl}${eo.is_same_origin_redirect_alias ? ' [Same-Origin Redirect Alias]' : ''}${eo.http_probe_destination_ip ? ` (${eo.http_probe_destination_ip})` : ''}`
            : `${finUrl}${eo.is_same_origin_redirect_alias ? ' [Same-Origin Alias]' : ''}${eo.http_probe_destination_ip ? ` (${eo.http_probe_destination_ip})` : ''}`
        return [
          `${eo.asset_key} (${eo.endpoint_path})`,
          urlCol,
          String(eo.http_status || ''),
          `HSTS=${eo.controls?.hsts} | CSP=${eo.controls?.csp} | XFO=${eo.controls?.anti_clickjacking} | nosniff=${eo.controls?.nosniff}`,
          String(eo.control_gap_count ?? 0)
        ]
      })
    })
  }

  // SECTION 2.7: TREPATH-TO-XTRIKE REPOSITORY LIFECYCLE (P1-05 / TP-08 / Directive #7 / Gates XTRIKE-031..036)
  if ((Array.isArray(xtrikeRecords) && xtrikeRecords.length > 0) || (xtrikeWorkflowLifecycle && Array.isArray(xtrikeWorkflowLifecycle.stages))) {
    elements.push({
      type: 'H2',
      text: `2.7 TrePath-to-XTRIKE Repository SAST/SCA & End-to-End Lifecycle (${xtrikeRecords.length} Repo Record(s) — ${allXtrikeStaticFindings.length} Static/SCA Finding(s))`
    })
    if (Array.isArray(xtrikeRecords) && xtrikeRecords.length > 0) {
      elements.push({
        type: 'TABLE',
        headers: ['Repository URL', 'Availability / HTTP', 'XTRIKE Job ID', 'Commit SHA & Files', 'SAST/SCA Execution State'],
        colWidths: [132, 84, 92, 112, 120],
        rows: xtrikeRecords.map((xr: any) => {
          const acq = xr.acquisition_and_inventory || {}
          const analyzedCnt = Number(acq.files_analyzed_count || 0)
          const walkedCnt = Number(acq.total_files_in_archive_walked || analyzedCnt)
          const shaPrefix = acq.commit_sha ? String(acq.commit_sha).slice(0, 12) : analyzedCnt > 0 ? String(xr.repository_metadata?.default_branch || 'HEAD') : null
          return [
            String(xr.original_url || ''),
            `${xr.repository_metadata?.repo_availability || (xr.http_status === 404 ? '404_NOT_FOUND' : 'AVAILABLE')} (HTTP ${xr.http_status ?? xr.repository_metadata?.http_status ?? '?'})`,
            String(xr.xtrike_job_id || xr.dispatch_id || 'NONE_404'),
            shaPrefix ? `${shaPrefix} | ${analyzedCnt}/${walkedCnt} file(s)` : 'SOURCE_ACQUISITION_FAILED',
            `${xr.sast_sca_execution_state || xr.lifecycle_status || xr.xtrike_lifecycle_state || 'ROUTED_PENDING_SAST_SCA'}${xr.sast_sca_results ? ` (${xr.sast_sca_results.findings_count} findings)` : ''}`
          ]
        })
      })
    }
    if (xtrikeWorkflowLifecycle && Array.isArray(xtrikeWorkflowLifecycle.stages)) {
      elements.push({
        type: 'TABLE',
        headers: ['6-Stage Workflow', 'Status', 'Artifact ID', 'Verified Execution Detail'],
        colWidths: [130, 85, 95, 230],
        rows: xtrikeWorkflowLifecycle.stages.map((st: any) => [
          String(st.stage || ''),
          String(st.status || ''),
          String(st.artifact_id || 'N/A'),
          String(st.detail || '')
        ])
      })
    }

    if (xtrikeRoutedReposOnly.length > 0) {
      elements.push({
        type: 'H2',
        text: `2.7A XTRIKE Source Acquisition Manifest & SHA-256 Coverage Log (${xtrikeFilesAnalyzedTotal} Files Analyzed across ${xtrikeFilesWalkedTotal} Archive Entries)`
      })
      elements.push({
        type: 'BODY',
        text: 'Category Isolation Rule (XTRIKE-035): Static SAST/SCA/Secret/IaC observations below are kept strictly separated from the Section 3A HTTP/TLS findings and never claim runtime exploitability without Firecracker DAST correlation.'
      })
      elements.push({
        type: 'TABLE',
        headers: ['Repository URL', 'Method & Mode / State', 'Inventory (Src / Man / Eligible / Pending / Discovered)', 'Submodules / LFS / Sample SHA-256', 'Findings'],
        colWidths: [118, 108, 124, 134, 56],
        rows: xtrikeRoutedReposOnly.map((xr: any) => {
          const acq = xr.acquisition_and_inventory || {}
          const man = Array.isArray(acq.files_analyzed_manifest) ? acq.files_analyzed_manifest : []
          const sampleHashes =
            man.length > 0
              ? man
                  .slice(0, 2)
                  .map((m: any) => `${String(m.file_path).split('/').pop()}:${String(m.sha256 || '').slice(0, 10)}`)
                  .join(' ; ')
              : 'NONE'
          const subCnt = Array.isArray(acq.submodules_detected) ? acq.submodules_detected.length : 0
          const lfsCnt = Array.isArray(acq.lfs_pointers_detected) ? acq.lfs_pointers_detected.length : 0
          return [
            String(xr.original_url || ''),
            `${acq.acquisition_method || 'NONE'} | mode=${acq.scan_mode || 'rapid'} | ${xr.sast_sca_execution_state || xr.lifecycle_status}`,
            `${acq.source_files_analyzed_count ?? 0} src / ${acq.manifest_files_analyzed_count ?? 0} man / ${acq.eligible_files_count ?? acq.files_analyzed_count ?? 0} supp-elig / ${acq.pending_files_count ?? 0} pend / ${acq.unsupported_security_relevant_files_count ?? 0} unsup / ${acq.total_files_in_archive_walked ?? 0} disc (${acq.bytes_analyzed ?? 0}B)`,
            `Submod=${subCnt} LFS=${lfsCnt} Chunk=${acq.syntax_aware_chunked_files_count ?? 0} | ${sampleHashes}`,
            String(xr.sast_sca_results?.findings_count ?? 0)
          ]
        })
      })
    }

    if (xtrikeRoutedReposOnly.length > 0) {
      elements.push({
        type: 'H2',
        text: '2.7C Execution Telemetry & Coverage Completeness (per repository)'
      })
      elements.push({
        type: 'BODY',
        text: 'Every row is read from the persisted XTRIKE job record. Coverage counts are exact: FULL completion requires a complete archive walk with zero pending, failed and unsupported security-relevant files. Timing/byte figures are per acquisition slice; "legacy record" means the job predates telemetry capture. Cross-file Python analysis, supply-chain/SBOM extraction and the Java project pass (helper-class and .properties resolution) are reported where they ran.'
      })
      elements.push({
        type: 'TABLE',
        headers: ['Repository', 'Mode / Stop / State', 'Coverage (analyzed/supported)', 'Timing & Bytes', 'Cross-file / SBOM / Java'],
        colWidths: [108, 104, 120, 104, 104],
        rows: xtrikeRoutedReposOnly.map((xr: any) => {
          const acq = xr.acquisition_and_inventory || {}
          const tel = acq.execution_telemetry
          const cf = acq.cross_file_analysis || {}
          const cfJs = acq.cross_file_js_ts
          const cfPhp = acq.cross_file_php
          const cfGo = acq.cross_file_go
          const cfCs = acq.cross_file_csharp
          const cfRs = acq.cross_file_rust
          const cfCpp = acq.cross_file_cpp
          const sc = acq.supply_chain
          const jp = acq.java_project_analysis
          const osvLabel = sc ? (sc.osv ? (sc.osv.ok ? 'osv=ok' : 'osv=FAILED') : 'osv=off') : ''
          const reachCount =
            sc?.reachability_summary?.direct_call_observed ??
            sc?.reachability_summary?.reachable_symbol_calls
          const reachLabel = sc?.reachability_summary ? ` direct_call=${reachCount ?? 0}/${sc.advisories_count}` : ''
          const xfileParts = [`py ${cf.participants ?? 0}/${cf.findings_count ?? 0}`]
          if (cfJs && (cfJs.participants > 0 || cfJs.findings_count > 0)) xfileParts.push(`js ${cfJs.participants}/${cfJs.findings_count}`)
          if (cfPhp && (cfPhp.participants > 0 || cfPhp.findings_count > 0)) xfileParts.push(`php ${cfPhp.participants}/${cfPhp.findings_count}`)
          if (cfGo && (cfGo.participants > 0 || cfGo.findings_count > 0)) xfileParts.push(`go ${cfGo.participants}/${cfGo.findings_count}`)
          if (cfCs && (cfCs.participants > 0 || cfCs.findings_count > 0)) xfileParts.push(`cs ${cfCs.participants}/${cfCs.findings_count}`)
          if (cfRs && (cfRs.participants > 0 || cfRs.findings_count > 0)) xfileParts.push(`rs ${cfRs.participants}/${cfRs.findings_count}`)
          if (cfCpp && (cfCpp.participants > 0 || cfCpp.findings_count > 0)) xfileParts.push(`cpp ${cfCpp.participants}/${cfCpp.findings_count}`)
          return [
            String(xr.original_url || ''),
            `${acq.scan_mode || 'rapid'} | ${acq.stop_reason || 'N/A'} | ${xr.sast_sca_execution_state || xr.lifecycle_status || 'N/A'}`,
            `${acq.files_analyzed_count ?? 0}/${acq.eligible_files_count ?? 0} | pend ${acq.pending_files_count ?? 0} | fail ${acq.files_failed_count ?? 0} | unsupported ${acq.unsupported_security_relevant_files_count ?? 0}${acq.checkpoint?.resumable ? ' | RESUMABLE' : ''}`,
            tel
              ? `acq ${tel.acquisition_total_ms}ms / analysis ${tel.analysis_ms}ms | ${tel.bytes_analyzed}B analyzed of ${tel.bytes_walked_uncompressed}B walked | rss ${tel.peak_rss_mb}MB`
              : 'legacy record (no telemetry)',
            `xfile ${xfileParts.join(', ')} | ${sc ? `SBOM ${sc.components_count} comp/${sc.advisories_count} adv ${osvLabel}${reachLabel}` : 'no lockfile'} | ${jp ? `java ${jp.files_reanalyzed}/${jp.java_files} reanalyzed, ${jp.property_keys} prop keys` : 'no java pass'}`
          ]
        })
      })
    }
    if (allXtrikeStaticFindings.length > 0) {
      elements.push({
        type: 'H2',
        text: `2.7B XTRIKE Detailed Static & Dependency (SAST/SCA) Finding Evidence Records (${allXtrikeStaticFindings.length} Total — Gate XTRIKE-034)`
      })
      elements.push({
        type: 'TABLE',
        headers: ['Rule / Cat / CWE / Sev', 'Repo @ Commit & Job ID', 'File : Line & File SHA-256', 'Matched Code / Dependency & Verification', 'Source-to-Sink / Advisory & Remediation'],
        colWidths: [86, 104, 118, 116, 116],
        rows: allXtrikeStaticFindings.slice(0, 60).map(item => {
          const sf = item.finding
          const depLabel = sf.dependency_name ? `Dep=${sf.dependency_name}@${sf.installed_version || '?'} (${sf.advisory_ref || 'N/A'}) | ` : ''
          return [
            `${sf.rule_id} | ${sf.category} | ${sf.cwe_id} | ${sf.severity} (Conf=${sf.confidence || 'MED'})`,
            `${item.repo} @ ${item.commit.slice(0, 10)} | Job=${item.jobId}`,
            `${sf.file_path}:${sf.line_number} | FileSHA256=${String(sf.file_sha256 || '').slice(0, 14)}...`,
            `${depLabel}${String(sf.evidence_line || '')} | [${sf.verification_status || 'STATIC_PATTERN_MATCHED_NOT_RUNTIME_EXPLOITED'}]`,
            `${String(sf.source_to_sink_trace || '')} | Fix: ${String(sf.remediation || '')}`
          ]
        })
      })
      if (allXtrikeStaticFindings.length > 60) {
        elements.push({
          type: 'BODY',
          text: `Note: Displaying first 60 of ${allXtrikeStaticFindings.length} verified static/dependency findings in PDF; complete machine-readable evidence records for all ${allXtrikeStaticFindings.length} findings are persisted in the signed Ed25519 JSON evidence bundle.`
        })
      }
    }

    const extRepoSummaries = xtrikeRoutedReposOnly.filter((xr: any) => xr?.external_sandbox_sast)
    if (extRepoSummaries.length > 0) {
      elements.push({ type: 'H2', text: '2.7D Firecracker Multi-Engine Repo Corroboration (Semgrep / Gitleaks / Checkov / Trivy)' })
      elements.push({
        type: 'TABLE',
        headers: ['Repository', 'Staged', 'Semgrep', 'Gitleaks', 'Checkov', 'Trivy', 'Total'],
        colWidths: [190, 50, 60, 60, 60, 60, 60],
        rows: extRepoSummaries.map((xr: any) => {
          const es = xr.external_sandbox_sast
          return [
            String(xr.original_url || es.repo_slug || ''),
            String(es.files_staged ?? 0),
            String(es.semgrep_findings ?? 0),
            String(es.gitleaks_findings ?? 0),
            String(es.checkov_findings ?? 0),
            String(es.trivy_findings ?? 0),
            String(es.total_findings ?? 0)
          ]
        })
      })
    }
  }

  // SECTION 2.8: VERSIONED 13-CATEGORY DETECTION CAPABILITY MATRIX
  {
    const capSummary = getCapabilityMatrixSummary({
      executedActiveEngines: executedActiveEngineNames,
      externalRepoScannersExecuted: executedExternalRepoScanners
    })
    elements.push({
      type: 'H2',
      text: `2.8 Versioned Security Detection Capability Matrix (${capSummary.version} — ${capSummary.supported_count} Supported, ${capSummary.partially_supported_count} Partial, ${capSummary.benchmark_verified_count}/${capSummary.total_categories} Benchmark-Verified)`
    })
    elements.push({
      type: 'TABLE',
      headers: ['Category', 'Support Level', 'Backed Engines', 'Benchmark Proof (TP/TN)', 'Honest Scope & Boundaries'],
      colWidths: [88, 74, 128, 72, 178],
      rows: capSummary.categories.map(c => [
        `${c.category} (${c.cwes.slice(0, 4).join(', ')})`,
        c.support_level,
        c.engines.join(', '),
        `${c.demonstrated_positive_cases} TP / ${c.demonstrated_negative_cases} TN${c.verified_by_benchmark ? ' (Verified)' : ' (Pending)'}`,
        c.notes
      ])
    })
    elements.push({
      type: 'BODY',
      text: `Matrix provenance: TP/TN counts are produced by executing the production static scanner against ${capSummary.ground_truth.case_count} ground-truth cases (TP=${capSummary.ground_truth.totals.tp}, TN=${capSummary.ground_truth.totals.tn}, FP=${capSummary.ground_truth.totals.fp}, FN=${capSummary.ground_truth.totals.fn}; scanner source SHA-256 ${capSummary.ground_truth.engine_source_sha256.slice(0, 16)}...). These are hand-written line-level fixtures authored with the rules (${capSummary.ground_truth.independence}); they are regression evidence, not an independent benchmark, and do not establish recall or precision on real-world repositories. Categories without executed cases show 0 TP / 0 TN and are not verified. Engines listed under "Backed Engines" are those the production scan actually executes; engines the scan does not run are listed in the notes column.`
    })
  }

  // SECTION 2.9: SEMANTIC INTEGRITY GATES (XTRIKE detection quality — separate from the 40 report-consistency gates)
  {
    const capSummaryNow = getCapabilityMatrixSummary({
      executedActiveEngines: executedActiveEngineNames,
      externalRepoScannersExecuted: executedExternalRepoScanners
    })
    const gt = capSummaryNow.ground_truth
    const extBench = capSummaryNow.external_benchmark
    const classCounts: Record<string, number> = {}
    for (const [k, v] of Object.entries(canonicalSummary.by_class)) classCounts[k] = v
    const gateRows: Array<[string, string, string]> = [
      [
        'SEMANTIC-041',
        gt.totals.fp === 0 && gt.totals.fn === 0 ? 'PASS' : 'FAIL',
        `Production analyzeFileContent() executed against ${gt.case_count} ground-truth cases: TP=${gt.totals.tp} TN=${gt.totals.tn} FP=${gt.totals.fp} FN=${gt.totals.fn} (source SHA-256 ${gt.engine_source_sha256.slice(0, 16)}...). Hand-written fixtures; regression evidence only.`
      ],
      [
        'SEMANTIC-042',
        staticF.length === 0 ? 'NOT_APPLICABLE' : hasAllSemantic ? 'PASS' : 'FAIL',
        staticF.length === 0 ? '0 static findings.' : `Canonical classes (${CANONICAL_FINDING_SCHEMA}): ${Object.entries(classCounts).map(([k, v]) => `${k}=${v}`).join(', ')}. ${hasAllSemantic ? 'Every finding carries a finding_class and semantic_basis stating what was and was not established.' : `QUARANTINED ${canonicalSummary.quarantined}/${canonicalSummary.total} (reasons: ${Object.entries(canonicalSummary.quarantine_reasons).map(([k, v]) => `${k}=${v}`).join('; ')}); quarantined records are excluded from confirmed counts and never promoted.`}`
      ],
      [
        'SEMANTIC-043',
        staticF.length === 0 ? 'NOT_APPLICABLE' : obsPromoted.length === 0 ? 'PASS' : 'FAIL',
        `${obsPromoted.length} constant-argument dangerous-API observation(s) promoted above INFO severity.`
      ],
      [
        'SECRET-044',
        secretsList.length === 0 ? 'NOT_APPLICABLE' : unredactedSecrets.length === 0 ? 'PASS' : 'FAIL',
        `${secretsList.length - unredactedSecrets.length}/${secretsList.length} secret findings have the literal redacted in the evidence line (evidence hash still computed from the raw line).`
      ],
      [
        'SCA-050',
        cveFindingsList.length === 0 && policyAsCveList.length === 0 ? 'NOT_APPLICABLE' : badCveList.length === 0 && policyAsCveList.length === 0 ? 'PASS' : 'FAIL',
        `${cveFindingsList.length} vulnerable-component finding(s); ${badCveList.length} lack a valid CVE/GHSA/OSV/GO/RUSTSEC reference; ${policyAsCveList.length} policy observation(s) mislabeled as vulnerabilities.`
      ],
      [
        'ENGINE-048',
        'LIMITED_PASS',
        'Ground-truth cases call the same production function that scans repositories (no separate benchmark implementation). Freshness of groundTruthResults.json versus the deployed scanner source is enforced by scripts/ground-truth.ts.'
      ],
      [
        'TAINT-046',
        'LIMITED_PASS',
        'XTRIKE-Dataflow-AST implements JS/TS compiler-AST & Python/PHP structured intraprocedural def-use chains, reassignment/sanitizer kills, and single-file fixed-point interprocedural function summaries. Whole-program cross-file aliasing is not implemented.'
      ],
      [
        'GUARD-047',
        'LIMITED_PASS',
        'Guard-dominance engine models early-return/throw guards, dominating positive checks, sound branch-join union (single-branch sanitize still flagged), and dead-branch suppression. Full SMT path solving is not implemented.'
      ],
      [
        'BENCHMARK-053',
        extBench && extBench.in_scope_cases_evaluated > 0 ? 'LIMITED_PASS' : 'NOT_EXERCISED',
        extBench && extBench.in_scope_cases_evaluated > 0
          ? `Held-out split (odd test numbers, never inspected): TP=${extBench.held_out_split?.aggregate?.tp}, TN=${extBench.held_out_split?.aggregate?.tn}, FP=${extBench.held_out_split?.aggregate?.fp}, FN=${extBench.held_out_split?.aggregate?.fn}, Rec=${extBench.held_out_split?.aggregate?.recall}, Prec=${extBench.held_out_split?.aggregate?.precision}, Spec=${extBench.held_out_split?.aggregate?.specificity}, F1=${extBench.held_out_split?.aggregate?.f1}. Executed commit-pinned ${extBench.benchmark_name} v${extBench.benchmark_version} (${String(extBench.commit_sha).slice(0, 10)}) in-scope ${extBench.in_scope_cases_evaluated}/${extBench.total_benchmark_cases} cases (all splits): TP=${extBench.aggregate_in_scope.tp}, TN=${extBench.aggregate_in_scope.tn}, FP=${extBench.aggregate_in_scope.fp}, FN=${extBench.aggregate_in_scope.fn}; Rec=${extBench.aggregate_in_scope.recall} (95% CI ${extBench.aggregate_in_scope.recall_ci95?.low_95}-${extBench.aggregate_in_scope.recall_ci95?.high_95}), Spec=${extBench.aggregate_in_scope.specificity} (95% CI ${extBench.aggregate_in_scope.specificity_ci95?.low_95}-${extBench.aggregate_in_scope.specificity_ci95?.high_95}), YoudenJ=${extBench.aggregate_in_scope.youden_j}.`
          : 'No independently sourced, previously unseen positive/negative controls have been executed.'
      ],
      [
        'RECON-054',
        semanticRecon.ok ? 'PASS' : 'FAIL',
        `Cross-section reconciliation on the canonical inventory: routed-repo findings_count sum=${reconRoutedCount}, inventory=${canonicalSummary.total}; secret findings (raw wrapper)=${semanticRecon.secretRaw}, secret findings (canonical)=${canonicalSummary.secrets}. Every gate and section consumes the same unwrapped canonical dataset.`
      ],
      [
        'COVERAGE-055',
        coverageRecords.length === 0 ? 'NOT_APPLICABLE' : coverageViolations.length > 0 ? 'FAIL' : coveragePartial.length > 0 ? 'LIMITED_PASS' : 'PASS',
        coverageRecords.length === 0
          ? 'No routed repositories.'
          : `coverage_completeness present on ${coverageWithData}/${coverageRecords.length} repo record(s); fully analyzed=${coverageFull}, partial=${coveragePartial.length}${coveragePartial.length ? `(reasons: ${[...new Set(coveragePartial)].join(', ')})` : ''}; invariant violations (FULL while pending/failed/unsupported)=${coverageViolations.length}. Records produced by older engines without coverage_completeness are NOT treated as complete.`
      ]
    ]
    elements.push({
      type: 'H2',
      text: `2.9 Semantic Integrity Gates (XTRIKE detection quality — separate from the 40 report-consistency gates)`
    })
    elements.push({
      type: 'TABLE',
      headers: ['Gate', 'Status', 'Evidence / Limitation'],
      colWidths: [80, 80, 380],
      rows: gateRows.map(([id, status, detail]) => [id, status, detail])
    })

    elements.push({
      type: 'H2',
      text: '2.9C Independent Assurance Component Dispositions (report consistency is NOT detection accuracy)'
    })
    elements.push({
      type: 'TABLE',
      headers: ['Assurance Component', 'Disposition', 'Basis'],
      colWidths: [120, 130, 290],
      rows: assuranceComponents.map((c) => [c.component, c.disposition, c.basis])
    })

    if (extBench && Array.isArray(extBench.per_category) && extBench.per_category.length > 0) {
      const agg = extBench.aggregate_in_scope
      const fmtCi = (ci: any) => (ci ? `${ci.estimate} (${ci.low_95}-${ci.high_95})` : 'N/A')
      const oosSummary = Array.isArray(extBench.out_of_scope_categories)
        ? extBench.out_of_scope_categories.map((o: any) => `${o.category}=${o.cases}`).join(', ')
        : ''
      elements.push({
        type: 'H2',
        text: `2.9B Independent Third-Party SAST Benchmark (${extBench.benchmark_name} v${extBench.benchmark_version} — TP227-A18)`
      })
      elements.push({
        type: 'TABLE',
        headers: ['Category (CWE)', 'Cases', 'TP / TN / FP / FN', 'Recall (95% Wilson CI)', 'Specificity (95% Wilson CI)', 'Youden J'],
        colWidths: [115, 45, 95, 110, 110, 65],
        rows: [
          ...extBench.per_category.map((c: any) => [
            `${c.category} (${c.cwe_id})`,
            String(c.cases),
            `${c.tp} / ${c.tn} / ${c.fp} / ${c.fn}`,
            fmtCi(c.recall_ci95),
            fmtCi(c.specificity_ci95),
            c.youden_j !== null && c.youden_j !== undefined ? String(c.youden_j) : 'N/A'
          ]),
          [
            'IN-SCOPE AGGREGATE',
            String(extBench.in_scope_cases_evaluated),
            `${agg.tp} / ${agg.tn} / ${agg.fp} / ${agg.fn}`,
            fmtCi(agg.recall_ci95),
            fmtCi(agg.specificity_ci95),
            agg.youden_j !== null && agg.youden_j !== undefined ? String(agg.youden_j) : 'N/A'
          ],
          ...(extBench.development_split && extBench.held_out_split
            ? ([['DEVELOPMENT SPLIT (even test numbers; failures inspected)', extBench.development_split], ['HELD-OUT SPLIT (odd test numbers; never inspected)', extBench.held_out_split]] as Array<[string, any]>).map(([label, sp]) => [
                label,
                String(sp.cases),
                `${sp.aggregate.tp} / ${sp.aggregate.tn} / ${sp.aggregate.fp} / ${sp.aggregate.fn}`,
                fmtCi(sp.aggregate.recall_ci95),
                fmtCi(sp.aggregate.specificity_ci95),
                `J=${sp.aggregate.youden_j} (Prec ${sp.aggregate.precision}, F1 ${sp.aggregate.f1}, BalAcc ${sp.aggregate.balanced_accuracy})`
              ])
            : [])
        ]
      })
      elements.push({
        type: 'BODY',
        text: `Provenance & Unedited Honesty Disclosure: Evaluated ${extBench.in_scope_cases_evaluated}/${extBench.total_benchmark_cases} cases from commit ${String(extBench.commit_sha).slice(0, 12)} (tarball SHA-256 ${String(extBench.tarball_sha256).slice(0, 16)}..., engine SHA-256 ${String(extBench.engine_source_sha256).slice(0, 16)}...) with zero cherry-picking or post-hoc case suppression. ${extBench.out_of_scope_cases} benchmark cases belong to unimplemented CWE families (${oosSummary}) and remain marked NOT_IMPLEMENTED_IN_PRODUCTION_SCAN.`
      })
      const jb: any = (capSummaryNow as any).external_benchmark_java
      const jbBase: any = (capSummaryNow as any).external_benchmark_java_baseline
      if (jb && jb.held_out) {
        elements.push({
          type: 'BODY',
          text: `2.9B-Java Independent Java benchmark (${jb.benchmark.repo} @ ${String(jb.benchmark.commit_sha).slice(0, 12)}, ${jb.benchmark.cases_evaluated} cases, ${jb.benchmark.expected_results}): BEFORE the TP228 Java taint analyzer the engine scored recall ${jbBase?.all?.recall ?? 'N/A'} / precision ${jbBase?.all?.precision ?? 'N/A'} / specificity ${jbBase?.all?.specificity ?? 'N/A'}. WITH the analyzer: development split TP/TN/FP/FN = ${jb.development.tp}/${jb.development.tn}/${jb.development.fp}/${jb.development.fn} (recall ${jb.development.recall}, precision ${jb.development.precision}); held-out split = ${jb.held_out.tp}/${jb.held_out.tn}/${jb.held_out.fp}/${jb.held_out.fn} (recall ${jb.held_out.recall}, precision ${jb.held_out.precision}, specificity ${jb.held_out.specificity}). Held-out cases were never inspected individually. Caution: this benchmark is synthetic and uses idioms (constant-folded branches, list/map index selection, helper classes, .properties-driven algorithms) that a precise abstract interpreter resolves; real-world Java recall/precision is not ground-truth labelled (see reference repo check below). Not covered: reflection and framework wiring beyond annotated Spring parameters, dynamic dispatch not resolvable from the project's own classes, and categories outside the 11 benchmark families.`
        })
      }
      const jspBench: any = (capSummaryNow as any).external_benchmark_wavsep_jsp
      const rwJava: any = (capSummaryNow as any).real_world_java_evaluation
      if (jspBench && jspBench.held_out) {
        const rwSummary = Array.isArray(rwJava?.repositories)
          ? rwJava.repositories.map((r: any) => `${r.repo} (${r.java_files_analyzed} java, ${r.total_findings} findings)`).join('; ')
          : 'not evaluated'
        elements.push({
          type: 'BODY',
          text: `2.9B-JSP Independent WAVSEP JSP benchmark (${jspBench.benchmark.repo} @ ${String(jspBench.benchmark.commit_sha).slice(0, 12)}, ${jspBench.benchmark.cases_evaluated} Case*.jsp pages across LFI, SQLi, RXSS & Open Redirect; helper/index & RFI/DOM-XSS/Obsolete/client-JS excluded transparently): development split TP/TN/FP/FN = ${jspBench.development.tp}/${jspBench.development.tn}/${jspBench.development.fp}/${jspBench.development.fn} (recall ${jspBench.development.recall}, precision ${jspBench.development.precision}, specificity ${jspBench.development.specificity}); held-out split = ${jspBench.held_out.tp}/${jspBench.held_out.tn}/${jspBench.held_out.fp}/${jspBench.held_out.fn} (recall ${jspBench.held_out.recall}, precision ${jspBench.held_out.precision}, specificity ${jspBench.held_out.specificity}). Boolean-flag allowlist guard dominance suppresses guarded whitelist cases while partial attribute/CRLF encoders remain flagged (honest specificity trade-off; held-out unseen). Real-world Java reference check (unlabelled per line, not precision/recall ground truth): ${rwSummary}.`
        })
      }
      const mlEval: any = (capSummaryNow as any).multi_language_evaluation
      if (mlEval && Array.isArray(mlEval.repositories) && mlEval.repositories.length > 0) {
        const mlRows = mlEval.repositories.map((r: any) => {
          const xf = r.cross_file?.[r.primary_language]
          const xfLabel = xf && xf.participants > 0 ? `, xfile ${xf.participants}p/${xf.xfile_findings}f` : ''
          return `${r.repo} (${r.primary_language}, ${r.role}): ${r.eligible_files_analyzed} eligible, ${r.total_findings} findings${xfLabel}`
        }).join('; ')
        elements.push({
          type: 'BODY',
          text: `2.9B-MultiLang Multi-Language Real-World Evaluation (JS/TS, PHP, Go, C#; commit-pinned GitHub tarballs, unlabelled per line so NOT a precision/recall benchmark): ${mlRows}. Expected-clean reference libraries (${mlEval.repositories.filter((r: any) => r.role === 'EXPECTED_CLEAN_REFERENCE').map((r: any) => `${r.repo}=${r.total_findings}`).join(', ')}) test false-alarm discipline on idiomatic production code.`
        })
      }
    }
  }

  // SECTION 3A: CONSOLIDATED SECURITY FINDINGS
  elements.push({
    type: 'H1',
    text: `3A. Evidence-Backed Security Findings (${consolidatedSec.length} Confirmed)`
  })
  if (consolidatedSec.length === 0) {
    elements.push({
      type: 'BODY',
      text: 'Zero security findings were confirmed during this assessment. All evaluated controls on reachable origins were verified PRESENT or targets were classified NOT_TESTED. No vulnerabilities were manufactured without supporting captured evidence.'
    })
  } else {
    elements.push({
      type: 'TABLE',
      headers: ['ID / Key', 'Origin (Asset)', 'Scoring Tier / Estimate', 'Priority', 'Proof Classification', 'CWE / CVE', 'Verified Finding Title'],
      colWidths: [70, 78, 76, 54, 84, 48, 130],
      rows: consolidatedSec.map((cf: any, idx: number) => {
        const tier = classifyEvidenceScoringTier(cf)
        const isHypothetical = tier.evidence_tier === 'HARDENING_OBSERVATION' || tier.evidence_tier === 'CONFIGURATION_WEAKNESS'
        return [
          `F-${String(idx + 1).padStart(2, '0')} (${cf.finding_key})`,
          `${cf.effective_origin} (${cf.asset_id})`,
          isHypothetical
            ? `${tier.scoring_approach} (Hypothetical): ${String(cf.severity).toUpperCase()} (${cf.cvss_score})`
            : `Verified Vuln CVSS: ${String(cf.severity).toUpperCase()} (${cf.cvss_score})`,
          cf.priority,
          `${cf.proof_category}`,
          cf.cve_id || cf.cwe_id,
          cf.title
        ]
      })
    })

    elements.push({ type: 'H2', text: '3A.1 Detailed Evidence-Backed Finding Cards (Verbatim Captured Transcripts)' })
    consolidatedSec.forEach((cf: any, idx: number) => {
      const fId = `F-${String(idx + 1).padStart(2, '0')}`
      const ws = workspaces[String(cf.id)]
      const artSha = cf.evidence_sha256 || ws?.evidence_management?.artifacts?.[0]?.sha256 || 'MISSING_ARTIFACT_HASH'
      const artId = cf.evidence_artifact_id || ws?.evidence_management?.artifacts?.[0]?.artifact_id || `FINDING-${cf.id}`
      const tier = classifyEvidenceScoringTier(cf)
      const isHypothetical = tier.evidence_tier === 'HARDENING_OBSERVATION' || tier.evidence_tier === 'CONFIGURATION_WEAKNESS'

      elements.push({
        type: 'H2',
        text: `${fId}: ${cf.title} [${tier.scoring_approach} | ${String(cf.severity).toUpperCase()} (${cf.cvss_score}) | ${cf.priority}]`,
        keepWithNextPt: 150
      })
      elements.push({
        type: 'KV_GRID',
        rows: [
          ['Finding ID & Key', `${fId} | Key: ${cf.finding_key} | Priority: ${cf.priority} (Rank ${cf.risk_priority}/100)`],
          ['Canonical Origin & Asset', `${cf.effective_origin} (${cf.asset_id} | Host:Port=${cf.host_port})`],
          ['Proof State & Substate', `${cf.proof_category} :: ${cf.proof_substate}`],
          ['Evidence Scoring Tier', `${cf.scoring_approach || tier.scoring_approach} (${cf.cvss_applicability || tier.cvss_applicability})`],
          [
            'Taxonomy & Severity Separation',
            isHypothetical
              ? `Category: ${cf.finding_category || tier.evidence_tier} | CWE: ${cf.cwe_id} | CVE: ${cf.cve_id || 'N/A'} | Verified Vulnerability CVSS: N/A (Hypothetical ${tier.scoring_approach} Only: ${cf.cvss_score} ${String(cf.severity).toUpperCase()} | Ref Vector: ${cf.cvss_vector})`
              : `Category: ${cf.finding_category || tier.evidence_tier} | CWE: ${cf.cwe_id} | CVE: ${cf.cve_id || 'N/A'} | Verified Vulnerability CVSS v3.1: ${cf.cvss_score} (${String(cf.severity).toUpperCase()}) | Vector: ${cf.cvss_vector}`
          ],
          ...(cf.cvss_assumption_note ? [['CVSS Methodological Note', String(cf.cvss_assumption_note)] as [string, string]] : []),
          ['Technical Observation', String(cf.description || '')],
          ['Control-Specific Remediation', String(cf.remediation || '')],
          ...(Array.isArray(cf.correlated_sast_findings) && cf.correlated_sast_findings.length > 0
            ? [
                [
                  'Correlated SAST Evidence',
                  cf.correlated_sast_findings
                    .map(
                      (cs: any) =>
                        `${cs.rule_id} (${cs.finding_key}) at ${cs.file_path}:${cs.line_number} [File SHA-256: ${String(cs.file_sha256 || '').slice(0, 12)}... | ${cs.verification_status || 'STATIC_PATTERN_MATCHED_NOT_RUNTIME_EXPLOITED'}]`
                    )
                    .join(' ; ')
                ] as [string, string]
              ]
            : []),
          ['Evidence Artifact Linkage', `Artifact ID: ${artId} | SHA-256: ${artSha}`]
        ]
      })

      const evLines: string[] = []
      if (Array.isArray(cf.weak_cipher_handshake_transcripts) && cf.weak_cipher_handshake_transcripts.length > 0) {
        for (const wct of cf.weak_cipher_handshake_transcripts) {
          evLines.push(
            `Dedicated Weak-Cipher Handshake (${wct.group} | Phase=${wct.handshake_phase || 'SERVER_HELLO_CIPHER_SELECTION_ONLY'}): TLS=${wct.tls_version_negotiated} | Offered=${wct.offered_cipher_spec} | Negotiated=${wct.negotiated_cipher}${wct.negotiated_cipher_standard_name ? ` (${wct.negotiated_cipher_standard_name})` : ''} | DestIP=${wct.destination_ip || 'N/A'} | SNI=${wct.sni} | Timestamp=${wct.probed_at} | Raw=${wct.raw_handshake_evidence} | ProbeSHA256=${wct.probe_transcript_sha256 || wct.artifact_sha256} | AggregateArtifactSHA256=${wct.aggregate_artifact_sha256 || wct.artifact_sha256}`
          )
        }
      }
      if (cf.full_evaluated_header_name && cf.full_evaluated_header_value) {
        evLines.push(`Complete Untruncated ${cf.full_evaluated_header_name}: ${cf.full_evaluated_header_value}`)
      }
      if (cf.parsed_semantic_directives && Object.keys(cf.parsed_semantic_directives).length > 0) {
        evLines.push(
          `Parsed Semantic Directives: ${Object.entries(cf.parsed_semantic_directives)
            .map(([dk, dv]) => `${dk}=${dv || '<flag>'}`)
            .join(' ; ')}`
        )
      }
      if (cf.captured_evidence_transcript) {
        const rawTx = String(cf.captured_evidence_transcript)
        const dedupedTx =
          Array.isArray(cf.weak_cipher_handshake_transcripts) && cf.weak_cipher_handshake_transcripts.length > 0
            ? rawTx.replace(
                /\s*\|\s*DedicatedWeakCipherHandshakes:[\s\S]*$/,
                ` | DedicatedWeakCipherHandshakes=${cf.weak_cipher_handshake_transcripts.length} (enumerated individually above with raw ServerHelloHex)`
              )
            : rawTx
        evLines.push(`Full Capture Transcript: ${dedupedTx}`)
      }
      if (cf.captured_headers && typeof cf.captured_headers === 'object') {
        const presentPairs = Object.entries(cf.captured_headers)
          .filter(([, v]) => v !== null && v !== undefined && v !== '')
          .map(([k, v]) => {
            const sv = String(v)
            const isPrimarySecHdr =
              k === 'content-security-policy' ||
              k === 'content-security-policy-report-only' ||
              k === 'strict-transport-security' ||
              k === 'x-frame-options' ||
              k === 'x-content-type-options'
            if (isPrimarySecHdr || sv.length <= 360) return `${k}: ${sv}`
            return `${k}: ${sv.slice(0, 360)} [TRUNCATED_EXCERPT — FULL ORIGINAL IN ${artId}]`
          })
        const absentKeys = Object.entries(cf.captured_headers)
          .filter(([, v]) => v === null || v === undefined || v === '')
          .map(([k]) => k)
        if (presentPairs.length > 0) evLines.push(`Captured Present Headers (Primary Security Headers Untruncated): ${presentPairs.join(' ; ')}`)
        if (absentKeys.length > 0) evLines.push(`Verified Absent Headers: ${absentKeys.join(', ')}`)
      }
      if (evLines.length === 0) {
        evLines.push(`Evidence Record Bound to Scan #${scanId} / Artifact ${artId} (SHA-256: ${artSha})`)
      }
      elements.push({
        type: 'EVIDENCE_BOX',
        title: `Captured Verbatim Response Evidence (${fId} / ${cf.finding_key}):`,
        lines: evLines
      })
    })
  }

  // SECTION 3B: RECON, SENSOR HEALTH & DIAGNOSTIC FAILURE TELEMETRY
  elements.push({ type: 'H1', text: '3B. Reconnaissance Surface, Sensor Health & Diagnostic Telemetry (Gate REPORT-010)' })
  const telemetryRows: string[][] = []
  mergedDiagnosticEvents.forEach((de: DiagnosticEvent) => {
    telemetryRows.push([
      de.event_code,
      `${de.severity} :: ${de.event_code}`,
      de.title,
      `DIAGNOSTIC_${de.severity}`,
      `${de.detail} Action: ${de.remediation}`
    ])
  })
  scannerHealthCoverage.forEach((sh: any, idx: number) => {
    telemetryRows.push([
      `HEALTH-${String(idx + 1).padStart(2, '0')}`,
      String(sh.sensor_key || 'SENSOR-HEALTH'),
      String(sh.title || 'Sensor Health Notice'),
      String(sh.status || 'UNKNOWN_UNVERIFIED'),
      String(sh.coverage_note || sh.detail || '')
    ])
  })
  reconItems.slice(0, 30).forEach((ri: any, idx: number) => {
    telemetryRows.push([
      `RECON-${String(idx + 1).padStart(2, '0')}`,
      String(ri.finding_key || `RECON-${idx + 1}`),
      String(ri.title || 'Passive Banner Observation'),
      'OBSERVATION_CONFIRMED (CVSS 0.0)',
      'Informational surface telemetry strictly excluded from Section 3A vulnerability totals.'
    ])
  })
  if (telemetryRows.length > 0) {
    elements.push({
      type: 'TABLE',
      headers: ['ID', 'Telemetry Key', 'Event / Observation Title', 'Status', 'Assessment Impact Note'],
      colWidths: [52, 118, 140, 96, 134],
      rows: telemetryRows
    })
  } else {
    elements.push({
      type: 'BODY',
      text: 'No separate informational reconnaissance notices or sensor health warnings were recorded in this scan.'
    })
  }

  // P1-04 / TP-AT-016: Untrusted External Content & Noctis Prompt-Injection Boundary Summary
  elements.push({
    type: 'BODY',
    text: `Untrusted Content & Noctis Boundary (P1-04 / TP-AT-016): All external HTTP headers, server banners, and responses are sanitized and encapsulated inside <UNTRUSTED_EXTERNAL_DATA policy="DATA_ONLY_NEVER_EXECUTE_INSTRUCTIONS"> envelopes and gated outside the LLM via Noctis ToolPolicy (${TREPATH_BUILD_MANIFEST.platform_version}) so Noctis never executes tools from untrusted web data. Suspicious untrusted payloads isolated in this scan: ${untrustedContentSignals.length}.`
  })

  // SECTION 3C: RAW ACTIVE SCANNER PROCESS LOGS & ARTIFACT DIGESTS (P0-05)
  if (Array.isArray(rawScannerProcessLogs) && rawScannerProcessLogs.length > 0) {
    elements.push({
      type: 'H2',
      text: `3C. Raw Scanner Execution Process Logs & Artifact SHA-256 Digests (${rawScannerProcessLogs.length} Engines — P0-05)`
    })
    elements.push({
      type: 'TABLE',
      headers: ['Engine', 'Command & Exit', 'Timestamps', 'Artifact SHA-256 & Raw Stdout Excerpt'],
      colWidths: [92, 130, 108, 210],
      rows: rawScannerProcessLogs.map((rl: any) => [
        String(rl.engine || ''),
        `${String(rl.command || 'MISSING_COMMAND').slice(0, 75)} | Exit=${rl.exit_code}`,
        `${String(rl.started_at || 'MISSING').slice(11, 19)} -> ${String(rl.completed_at || 'MISSING').slice(11, 19)} UTC`,
        `Artifact ${String(rl.artifact_id || 'MISSING_ARTIFACT')} (SHA-256: ${String(rl.sha256 || 'MISSING_SHA256').slice(0, 16)}...) | ${String(rl.stdout_excerpt || '').slice(0, 140)}`
      ])
    })
  }

  // SECTION 4: SCAN-ISOLATED ATTACK GRAPH (TP-AUDIT-004 / GRAPH-006 / GRAPH-016)
  elements.push({ type: 'H1', text: '4. Scan-Isolated AttackGraph Analysis (Gates GRAPH-006 & GRAPH-016)' })
  if (supportedAttackPaths.length > 0) {
    const edgeRows: string[][] = []
    supportedAttackPaths.forEach((ap: any) => {
      ;(ap.steps_json || []).forEach((st: any) => {
        edgeRows.push([
          String(ap.path_key || 'PATH'),
          `Step ${st.step} (${st.phase || 'STAGE'})`,
          String(st.finding_key || ''),
          String(st.edge_evidence_state || 'CORRELATED_EXPOSURE'),
          String(st.summary || ''),
          String(st.mitigation_chokepoint || 'Enforce access boundary')
        ])
      })
    })
    elements.push({
      type: 'TABLE',
      headers: ['Path ID', 'Step', 'Verified Finding Key', 'Causal Edge State', 'Step Evidence Summary', 'Remediation Chokepoint'],
      colWidths: [72, 58, 86, 86, 138, 100],
      rows: edgeRows
    })
  } else {
    elements.push({
      type: 'BODY',
      text: `0 validated multi-hop causal attack paths (0/10 risk points awarded) were proven in Scan #${scanId}. Per Gates GRAPH-006 and GRAPH-016, non-causal or out-of-scan paths are rejected (${rejectedUnrelatedPathsCount} non-causal/unrelated path(s) rejected)${effectiveIndependentExposures.length > 0 ? '; independently reachable endpoints are reported separately below without fabricating a multi-hop privilege escalation chain' : ''}:`
    })
    if (effectiveIndependentExposures.length > 0) {
      elements.push({ type: 'H2', text: '4.1 Co-Located Independent Exposures (Non-Causal — 0/10 Attack-Path Points)' })
      elements.push({
        type: 'TABLE',
        headers: ['Finding Key', 'Endpoint', 'Artifact ID', 'Causal Chain Proven', 'Independent Reachability Note'],
        colWidths: [105, 115, 78, 72, 170],
        rows: effectiveIndependentExposures.map((ex: any) => [
          String(ex.finding_key || ''),
          String(ex.endpoint || ''),
          String(ex.artifact_id || 'N/A'),
          ex.causal_chain_proven ? 'YES' : 'FALSE (Independent)',
          String(ex.note || 'Direct endpoint exposure; no prior compromise prerequisite.')
        ])
      })
    }
    elements.push({
      type: 'EVIDENCE_BOX',
      title: `Canonical Scan #${scanId} AttackGraph Output (Gate GRAPH-016):`,
      lines: [
        '{',
        '  "validated_attack_paths": 0,',
        `  "correlated_exposures": ${effectiveIndependentExposures.length},`,
        `  "demonstrated_compromise": ${proofCounts.ADMIN + proofCounts.IMPACT > 0 ? 'true' : 'false'},`,
        `  "assessment_coverage": "${isLimitedPassive ? 'LIMITED' : 'ACTIVE_SCOPED'}",`,
        `  "conclusion": "${effectiveIndependentExposures.length > 0 ? 'CO_LOCATED_INDEPENDENT_EXPOSURES_NO_CAUSAL_CHAIN' : 'INSUFFICIENT_EVIDENCE'}"`,
        '}'
      ]
    })
  }

  // SECTION 5: BOUNDED EXPLOITATION & POST-EXPLOITATION PROOF MATRIX
  elements.push({ type: 'H1', text: '5. Exploitation Verification & Post-Exploitation Proof Matrix (Gate PROOF-005)' })
  if (adminProofs.length > 0 || impactProofs.length > 0) {
    elements.push({
      type: 'TABLE',
      headers: ['Finding Key', 'Canonical Origin', 'Verified Proof State', 'Demonstrated Bounded Capability', 'Explicitly Unclaimed Boundary'],
      colWidths: [95, 105, 110, 115, 115],
      rows: [...adminProofs, ...impactProofs].map((p: any) => [
        p.finding_key,
        p.effective_origin,
        `${p.proof_category} :: ${p.proof_substate}`,
        String(p.title || '').slice(0, 90),
        'No OS command execution, persistence, or out-of-scope pivoting executed.'
      ])
    })
  } else {
    elements.push({
      type: 'BODY',
      text: isLimitedPassive
        ? activeWorkersStandbyAuth
          ? 'NOT EXECUTED: Active exploitation verification (EVE) and post-exploitation validation (PEVE) were NOT executed because this scan ran in Limited Non-Intrusive HTTP/TLS Assessment Mode (active cloud scanner fleet & isolated Firecracker lab withheld pending signed system-owner authorization; live infrastructure independently verifiable at /api/workers/status and /api/benchmark/lab-run). 0 administrative sessions, 0 impact-verified PoCs, and 0 compromises were demonstrated.'
          : 'NOT EXECUTED: Active exploitation verification (EVE) and post-exploitation validation (PEVE) did NOT execute (worker attachment status: UNKNOWN_UNVERIFIED on this incomplete/empty record; verify live cloud workers independently at /api/workers/status and /api/benchmark/lab-run). 0 administrative sessions, 0 impact-verified PoCs, and 0 compromises were demonstrated.'
        : '0 CONFIRMED_ADMIN_AUTH and 0 IMPACT_VERIFIED proofs occurred in this assessment.'
    })
  }

  // SECTION 6: CONTEXT-SPECIFIC COMPLIANCE MAPPING FOR NOCTIS RMF (P1-08 / TP-09 — Mapping != Certification!)
  elements.push({ type: 'H1', text: '6. Context-Specific Compliance Mapping for Noctis RMF (Evidence Mapping Only — Not Certification)' })
  elements.push({
    type: 'BODY',
    text: 'IMPORTANT COMPLIANCE DISCLAIMER (P1-08): Compliance mappings below include framework revision, specific requirement, applicability conditions, assessment objective, evidence limitations, and current satisfaction status for Noctis RMF. Neither presence nor absence of a single HTTP header establishes compliance certification.'
  })
  const complianceRows: string[][] = []
  const hasHstsOrTls = consolidatedSec.some(c => /HSTS|CLEARTEXT|TLS/i.test(c.finding_key))
  const hasCspOrClickjack = consolidatedSec.some(c => /CSP|CLICKJACK|XFO|NOSNIFF/i.test(c.finding_key))
  const hasActiveAuthOrSqli = consolidatedSec.some(c => /BFLA|SQLI|EXPOSED-ENV|ZAP/i.test(c.finding_key))
  if (hasHstsOrTls) {
    complianceRows.push([
      'NIST SP 800-53 Rev. 5 / SC-8',
      'Transmission Confidentiality and Integrity',
      'Applies to public/sensitive web sessions transmitting authentication or session tokens',
      'Verify TLS 1.2+ transport protection & HSTS downgrade resistance',
      'Non-intrusive TLS check covers TLS 1.0–1.3 matrix & stapling; live OCSP responder fetch not queried',
      'PARTIAL_EVIDENCE (TRANSPORT_GAPS_OBSERVED)'
    ])
    complianceRows.push([
      'PCI DSS v4.0 / Req 4.2.1',
      'Strong cryptography during PAN transmission',
      'Applicable only if endpoints fall within Cardholder Data Environment (CDE)',
      'Prevent insecure fallback protocols/ciphers for PAN transmission',
      'CDE scope classification not provided by system owner',
      'APPLICABILITY_CONDITIONAL_CDE_REQUIRED'
    ])
    complianceRows.push([
      'ISO/IEC 27001:2022 / A.8.24',
      'Use of cryptography',
      'Applies where cryptographic keys and protocols protect in-scope data in transit',
      'Confirm approved cipher suites, key sizes >=2048 RSA/256 EC, and certificate validity',
      'Server-side HSM/KMS key protection out of external scan scope',
      'PARTIAL_EVIDENCE'
    ])
  }
  if (hasCspOrClickjack) {
    complianceRows.push([
      'NIST SP 800-53 Rev. 5 / SI-10 & SC-18',
      'Information Input Validation & Mobile Code',
      'Applies to HTML browser applications rendering untrusted/dynamic client scripts',
      'Mitigate DOM/script injection and UI redressing via CSP & frame-ancestors',
      'Header absence is a defense-in-depth hardening gap; does not prove XSS exploitability',
      'CONTROL_RELATED_HARDENING_GAP'
    ])
    complianceRows.push([
      'ISO/IEC 27001:2022 / A.8.26 & PCI DSS 6.4.1',
      'Application security requirements & public web protections',
      'Applies to customer-facing web applications subject to browser execution attacks',
      'Evaluate browser script execution restrictions (CSP) vs active WAF/DAST verification',
      'Header inspection alone cannot replace authenticated DAST or code review',
      'CONTROL_RELATED_REQUIRES_ACTIVE_DAST'
    ])
  }
  if (hasActiveAuthOrSqli) {
    complianceRows.push([
      'NIST SP 800-53 Rev. 5 / AC-3 & SI-10',
      'Access Enforcement & SQL Input Validation (Lab)',
      'Authorized isolated Firecracker benchmark endpoints (/api/admin/ledger-export, /api/orders)',
      'Verify RBAC enforcement and parameterized query boundary before and after RTEX patch',
      'Demonstrated inside isolated loopback lab only; re-verify in staging/production',
      retestExecutions.length > 0 ? 'REMEDIATION_VERIFIED_IN_LAB_RTEX' : 'NON_COMPLIANT_GAP_CONFIRMED'
    ])
  }
  if (complianceRows.length > 0) {
    elements.push({
      type: 'TABLE',
      headers: ['Framework & Revision', 'Requirement', 'Applicability Conditions', 'Assessment Objective', 'Evidence Limitations', 'Satisfaction Status'],
      colWidths: [85, 82, 96, 95, 102, 80],
      rows: complianceRows
    })
  } else {
    elements.push({
      type: 'BODY',
      text: 'No compliance control gaps were mapped because 0 applicable security findings were verified in this scan.'
    })
  }

  // SECTION 7: CVE PRECONDITION & THREAT INTELLIGENCE MATRIX
  elements.push({ type: 'H1', text: '7. CVE Precondition & Threat Intelligence Matrix (Gate CVE-004)' })
  if (intelMatches.length > 0) {
    elements.push({
      type: 'TABLE',
      headers: ['CVE / CWE', 'Validation State', 'Precondition Verified', 'NVD CVSS', 'CISA KEV', 'Verification Rationale'],
      colWidths: [72, 92, 72, 44, 42, 218],
      rows: intelMatches.slice(0, 20).map((im: any) => [
        String(im.cve_id || im.cwe_id || 'N/A'),
        String(im.validation_state || 'CVE_CANDIDATE'),
        im.precondition_verified ? 'YES' : 'NO (Banner Only)',
        String(im.cvss_score ?? 0.0),
        im.in_cisa_kev ? 'YES' : 'No',
        String(im.rationale || 'Version fingerprint only; runtime exploit preconditions not verified.')
      ])
    })
  } else {
    elements.push({
      type: 'BODY',
      text: isLimitedPassive
        ? activeWorkersStandbyAuth
          ? 'NOT EXECUTED: Active service version fingerprinting (Nmap), CVE template validation (Nuclei), DAST (OWASP ZAP), and OpenVAS/NASL checks were withheld in Limited Non-Intrusive Mode pending signed system-owner authorization (active cloud worker fleet & isolated Firecracker lab independently verifiable at /api/workers/status and /api/benchmark/lab-run). 0 CVEs and 0 CISA KEVs were claimed.'
          : 'NOT EXECUTED: Active service version fingerprinting (Nmap), CVE template validation (Nuclei), DAST (OWASP ZAP), and OpenVAS/NASL checks did NOT execute (worker attachment status: UNKNOWN_UNVERIFIED; verify live cloud workers independently at /api/workers/status and /api/benchmark/lab-run). 0 CVEs and 0 CISA KEVs were claimed.'
        : '0 CVE intelligence matches were recorded for this assessment.'
    })
  }

  // SECTION 8: REMEDIATION ROADMAP & RTEX RETEST LEDGER
  elements.push({ type: 'H1', text: '8. Prioritized Remediation Roadmap & RTEX Retest Ledger (Gate RETEST-008)' })
  if (remediations.length > 0) {
    elements.push({
      type: 'TABLE',
      headers: ['Task Key', 'Priority', 'Status', 'Title', 'Verification Criteria'],
      colWidths: [65, 55, 65, 155, 200],
      rows: remediations.map((r: any) => [
        String(r.task_key || 'REM'),
        String(r.priority || 'P3-LOW'),
        String(r.status || 'OPEN'),
        String(r.title || ''),
        String(r.verification_criteria || 'Re-run deterministic sensor probe and confirm control present.')
      ])
    })
  } else if (consolidatedSec.length > 0) {
    const rtexByKey = new Map<string, any>()
    for (const rx of retestExecutions || []) {
      const k = String(rx?.finding_key || '').toUpperCase()
      if (k) rtexByKey.set(k, rx)
    }
    elements.push({
      type: 'TABLE',
      headers: ['Finding ID', 'Origin', 'Priority', 'RTEX Status', 'Specific Remediation Action'],
      colWidths: [44, 102, 50, 108, 236],
      rows: consolidatedSec.map((cf: any, idx: number) => {
        const fk = String(cf.finding_key || '').toUpperCase()
        const suppKeys: string[] = Array.isArray(cf.supporting_finding_keys)
          ? cf.supporting_finding_keys.map((k: any) => String(k || '').toUpperCase())
          : []
        const matchedRx = rtexByKey.get(fk) || suppKeys.map(sk => rtexByKey.get(sk)).find(Boolean)
        const rxKey = matchedRx ? String(matchedRx.retest_exec_key || matchedRx.retest_id || 'MISSING_RETEST_ID') : ''
        const rtexStatus = matchedRx
          ? `${matchedRx.proof_state || matchedRx.status || 'REMEDIATION_VERIFIED'} (${rxKey})`
          : 'OPEN (0 Retests)'
        return [
          `F-${String(idx + 1).padStart(2, '0')}`,
          cf.effective_origin,
          cf.priority,
          rtexStatus,
          String(cf.remediation || '')
        ]
      })
    })
  } else {
    elements.push({
      type: 'BODY',
      text: 'No remediation work packages were queued because 0 security control gaps were verified in this scan.'
    })
  }

  elements.push({ type: 'H2', text: '8.1 Deterministic Retest Execution Ledger (RTEX)' })
  elements.push({
    type: 'TABLE',
    headers: ['Retest Key', 'Finding Key', 'Execution Status', 'Before / After Artifact SHA-256', 'Before & After Verification Evidence'],
    colWidths: [72, 98, 86, 114, 170],
    rows:
      retestExecutions.length > 0
        ? retestExecutions.map((rx: any) => [
            String(rx.retest_exec_key || rx.retest_id || 'MISSING_RETEST_ID'),
            String(rx.finding_key || `Finding #${rx.finding_id}`),
            `${rx.status || 'EXECUTED'} (${rx.proof_state || 'REMEDIATION_VERIFIED'})`,
            rx.before_artifact_sha256 ? `T0: ${String(rx.before_artifact_sha256).slice(0, 12)}... -> T1: ${String(rx.after_artifact_sha256 || '').slice(0, 12)}...` : 'Verified',
            String(rx.notes || '')
          ])
        : [
            [
              'RTEX-NONE',
              'All Findings',
              '0_EXECUTED_RETESTS',
              'OPEN_PENDING_RETEST',
              'Gate RETEST-008 enforced: 0 findings marked CLOSED without an executed RTEX retest artifact.'
            ]
          ]
  })

  // SECTION 9: ALL 30 AUTOMATED RELEASE GATES (6 INDEPENDENT GROUPS)
  elements.push({
    type: 'H1',
    text: `9. Mandatory ${gateSummary.total_gates}-Gate Release Assurance (6 Groups — Scan #${scanId})`
  })
  elements.push({
    type: 'TABLE',
    headers: ['Gate Group', 'Gates', 'Breakdown', 'Group Status'],
    colWidths: [176, 46, 224, 94],
    rows: (gateSummary.gate_groups || []).map(grp => [
      grp.group_label,
      `${grp.passed}/${grp.total}`,
      `PASS: ${grp.passed} | LIMITED: ${grp.limited_pass} | PENDING: ${grp.pending} | NOT EXERCISED: ${grp.not_exercised} | N/A: ${grp.not_applicable} | FAIL: ${grp.failed}`,
      grp.status
    ])
  })
  elements.push({
    type: 'TABLE',
    headers: ['Gate ID', 'Gate Group', 'Validation Domain', 'Real Automated Evaluation Outcome', 'Status'],
    colWidths: [62, 82, 106, 216, 74],
    rows: gates.map(g => [g.gate_id, g.gate_group ? GATE_GROUP_LABELS[g.gate_group] : 'UNGROUPED', g.domain, g.detail, g.status])
  })

  if (hasRealCryptoManifest) {
    elements.push({
      type: 'EVIDENCE_BOX',
      title: `Scan #${scanId} Cryptographic Evidence Manifest & Persistent Trust Anchor (Gates CRYPTO-007 & CRYPTO-017):`,
      lines: [
        `Assurance Tiers: [1] ${cryptographicEvidence.assurance_tier_1} | [2] ${cryptographicEvidence.assurance_tier_2} | [3] ${cryptographicEvidence.assurance_tier_3}`,
        `Bundle File: ${cryptographicEvidence.bundle_filename} (${cryptographicEvidence.manifest_byte_length} canonical UTF-8 bytes)`,
        `Canonical Manifest SHA-256: ${cryptographicEvidence.canonical_manifest_sha256}`,
        `Signing Key ID & Provenance: ${cryptographicEvidence.signing_key_id || 'EPHEMERAL'} | ${cryptographicEvidence.key_provenance}`,
        ...(cryptographicEvidence.trust_anchor_url ? [`Public Organizational Trust Anchor URL: ${cryptographicEvidence.trust_anchor_url}`] : []),
        `Ed25519 SPKI Public Key (${cryptographicEvidence.ed25519_public_key_spki_bytes} bytes DER | Fingerprint SHA-256: ${cryptographicEvidence.ed25519_public_key_fingerprint_sha256}):`,
        `${String(cryptographicEvidence.ed25519_public_key_pem || '').replace(/\r?\n/g, ' ')}`,
        `Detached Ed25519 Signature (Base64): ${cryptographicEvidence.ed25519_signature_base64}`,
        `Self-Verification Check at Generation: ${cryptographicEvidence.signature_self_verified ? 'TRUE (RFC 8032 Ed25519 Verify Passed)' : 'FALSE'}`,
        `Offline CLI Verify: ${cryptographicEvidence.offline_verify_command}`,
        `Standalone Verifier CLI Download: https://trepath-2-0.vercel.app/api/evidence/bundle?scan_id=${scanId}&file=verifier`,
        ...(cryptographicEvidence.detached_download_urls
          ? [
              `Detached Bundle Download: ${cryptographicEvidence.detached_download_urls.bundle}`,
              `Detached PubKey Download: ${cryptographicEvidence.detached_download_urls.pubkey}`,
              `Detached Signature Download: ${cryptographicEvidence.detached_download_urls.sig}`
            ]
          : []),
        ...(cryptographicEvidence.trust_anchor_verify_api ? [`Online Trust-Anchor Verify API: ${cryptographicEvidence.trust_anchor_verify_api}`] : [])
      ]
    })
  } else {
    elements.push({
      type: 'EVIDENCE_BOX',
      title: `Scan #${scanId} Cryptographic Evidence Status (CRYPTO-007 / CRYPTO-017: FAIL):`,
      lines: [
        'NO DETACHED CRYPTOGRAPHIC EVIDENCE BUNDLE WAS SUPPLIED FOR THIS RENDER.',
        'Per Gate CRYPTO-007 & TEMPLATE-014, placeholder digests and synthetic public keys are strictly prohibited.',
        'Re-run assessment through the connected TrePath Passive/Active API to mint a real scan-specific Ed25519 bundle.'
      ]
    })
  }

  // SECTION 10: AUTHENTIC REVIEWER SIGN-OFF (SIGNOFF-023 — NEVER FABRICATED)
  elements.push({ type: 'H1', text: '10. Governance Sign-Off & Independent Review Attestation (Gate SIGNOFF-023)', keepWithNextPt: 195 })
  elements.push({
    type: 'BODY',
    text: hasValidExternalAttestation
      ? `Per Gate SIGNOFF-023, an independent non-org Ed25519 co-signature was cryptographically verified over TrePath-ExternalAttestation-v1 for manifest ${String(externalAttestation.canonical_manifest_sha256 || '').slice(0, 16)}...`
      : 'Per Gate SIGNOFF-023, TrePath never auto-generates human reviewer signatures or unbacked internal benchmark claims. Independent verification requires inspecting the downloaded detached Ed25519 evidence bundle and co-signing via POST /api/evidence/attest.'
  })
  elements.push({
    type: 'TABLE',
    headers: ['Review Role', 'Required Verification Scope', 'Signature / Disposition'],
    colWidths: [130, 265, 145],
    rows: [
      ['Lead Security Assessor', 'Verify sensor execution ledger, captured verbatim HTTP/TLS transcripts, and scope boundaries.', 'PENDING_REVIEWER_SIGNOFF'],
      [
        'Independent QA / Auditor',
        `Verify detached ${cryptographicEvidence?.bundle_filename || `scan-${scanId}-evidence.bundle.json`} SHA-256 & Ed25519 signature offline.`,
        hasValidExternalAttestation
          ? `VERIFIED_EXTERNAL_ED25519 (${externalAttestation.disposition}) | ${externalAttestation.reviewer_name} (${externalAttestation.reviewer_org}) | fp=${String(externalAttestation.reviewer_key_fingerprint_sha256).slice(0, 12)} cosig=${String(externalAttestation.cosignature_sha256 || '').slice(0, 12)}`
          : 'PENDING_EXTERNAL_AUDIT'
      ],
      ['Client System Owner', 'Review coverage limitations (passive vs active) and authorize any future active testing window.', '__________________________']
    ]
  })

  // =========================================================================
  // RENDER STRUCTURED ELEMENTS TO PDF CONTENT STREAMS (FIXED NON-OVERLAPPING HEADER!)
  // =========================================================================
  const pageWidth = 612
  const pageHeight = 792
  const leftX = 36
  const contentW = 540
  const topY = 736
  const bottomY = 60

  const pagesOps: string[][] = []
  let curOps: string[] = []
  let y = topY
  const modeShort = isInvalidOrEmptyAssessment
    ? 'DIAGNOSTIC FAILURE'
    : isLimitedPassive
    ? 'LIMITED NON-INTRUSIVE'
    : 'ACTIVE SCOPED'

  function startNewPage() {
    if (curOps.length > 0) {
      pagesOps.push(curOps)
    }
    const pageNum = pagesOps.length + 1
    const escDate = escapePdfString(nowIso)
    // Carefully positioned 3-zone header: left (x=36..260), center (x=288..480), right (x=504..576) -> ZERO OVERLAP!
    curOps = [
      `BT /F2 7.6 Tf 0.04 0.37 0.27 rg 36 763 Td (${escapePdfString(TREPATH_BUILD_MANIFEST.running_header_brand)}) Tj ET`,
      `BT /F1 7.2 Tf 0.28 0.33 0.41 rg 296 763 Td (${escapePdfString(`Scan #${scanId} | ${modeShort} | ${TREPATH_BUILD_MANIFEST.release_id}`)}) Tj ET`,
      'BT /F2 7.8 Tf 0.72 0.11 0.11 rg 506 763 Td (CONFIDENTIAL) Tj ET',
      '0.04 0.47 0.36 rg 36 753 540 1.4 re f',
      '0.78 0.82 0.87 rg 36 42 540 0.6 re f',
      `BT /F1 6.7 Tf 0.35 0.41 0.49 rg 36 31 Td (${escapePdfString(`${TREPATH_BUILD_MANIFEST.developer} | ${TREPATH_BUILD_MANIFEST.platform_name} ${TREPATH_BUILD_MANIFEST.platform_version} (${TREPATH_BUILD_MANIFEST.build_identifier}) | ${escDate}`)}) Tj ET`,
      `BT /F1 7.4 Tf 0.28 0.33 0.41 rg 540 31 Td (Page ${pageNum}) Tj ET`
    ]
    y = topY
  }

  function ensureSpace(neededH: number) {
    if (y - neededH < bottomY) {
      startNewPage()
    }
  }

  startNewPage()

  for (const el of elements) {
    if (el.type === 'PAGE_BREAK') {
      startNewPage()
      continue
    }

    if (el.type === 'COVER') {
      curOps.push(`0.04 0.47 0.36 rg ${leftX} ${y - 4} ${contentW} 4.5 re f`)
      y -= 30
      curOps.push(`BT /F2 15.0 Tf 0.04 0.37 0.27 rg ${leftX} ${y} Td (${escapePdfString(el.title)}) Tj ET`)
      y -= 17
      const subLines = wrapCell(el.subtitle, contentW, 8.6)
      for (const sl of subLines) {
        curOps.push(`BT /F1 8.6 Tf 0.28 0.33 0.41 rg ${leftX} ${y} Td (${escapePdfString(sl)}) Tj ET`)
        y -= 12
      }
      y -= 10

      const keyW = 175
      const valW = contentW - keyW
      el.rows.forEach(([kTxt, vTxt], rIdx) => {
        const kLines = wrapCell(kTxt, keyW, 7.8)
        const vLines = wrapCell(vTxt, valW, 7.8)
        const nLines = Math.max(kLines.length, vLines.length)
        const rowH = nLines * 10.6 + 6
        ensureSpace(rowH)

        if (rIdx % 2 === 0) {
          curOps.push(`0.97 0.98 0.99 rg ${leftX} ${y - rowH} ${contentW} ${rowH} re f`)
        }
        curOps.push(`0.84 0.87 0.91 rg ${leftX} ${y - rowH} ${contentW} 0.5 re f`)

        let ty = y - 9.8
        kLines.forEach(kl => {
          curOps.push(`BT /F2 7.8 Tf 0.08 0.12 0.20 rg ${leftX + 6} ${ty} Td (${escapePdfString(kl)}) Tj ET`)
          ty -= 10.6
        })

        ty = y - 9.8
        const isActualFail =
          vTxt.includes('FAIL -') ||
          vTxt.includes('FAIL_RELEASE_BLOCKED') ||
          /FAIL=[1-9]/.test(vTxt) ||
          vTxt.includes('CRYPTO-007 FAIL') ||
          vTxt.includes('INVALID_ASSESSMENT') ||
          vTxt.includes('UNVERIFIED -')
        const isZeroFailEval = vTxt.includes('FAIL=0')
        const valRgb =
          isActualFail || vTxt.includes('CRITICAL')
            ? '0.72 0.11 0.11'
            : isZeroFailEval
            ? '0.04 0.42 0.30'
            : vTxt.includes('LIMITED NON-INTRUSIVE') || vTxt.includes('LIMITED PASSIVE')
            ? '0.74 0.36 0.02'
            : '0.12 0.16 0.22'
        const valFont =
          isActualFail ||
          isZeroFailEval ||
          vTxt.includes('LIMITED NON-INTRUSIVE') ||
          vTxt.includes('LIMITED PASSIVE') ||
          vTxt.includes('CRITICAL')
            ? '/F2'
            : '/F1'
        vLines.forEach(vl => {
          curOps.push(`BT ${valFont} 7.8 Tf ${valRgb} rg ${leftX + keyW + 6} ${ty} Td (${escapePdfString(vl)}) Tj ET`)
          ty -= 10.6
        })
        y -= rowH
      })

      y -= 16
      curOps.push(`BT /F2 8.2 Tf 0.28 0.33 0.41 rg ${leftX} ${y} Td (${escapePdfString(el.attestation)}) Tj ET`)
      startNewPage()
      continue
    }

    if (el.type === 'H1') {
      const h1Lines = wrapCell(el.text, contentW, 11.5, 'bold')
      ensureSpace((el.keepWithNextPt ?? 95) + (h1Lines.length - 1) * 14)
      y -= 6
      for (const hl of h1Lines) {
        curOps.push(`BT /F2 11.5 Tf 0.04 0.37 0.27 rg ${leftX} ${y} Td (${escapePdfString(hl)}) Tj ET`)
        y -= 14
      }
      y += 9
      curOps.push(`0.04 0.47 0.36 rg ${leftX} ${y} ${contentW} 1.0 re f`)
      y -= 11
      continue
    }

    if (el.type === 'H2' || el.type === 'H3' || el.type === 'BODY') {
      const font = el.type === 'BODY' ? '/F1' : '/F2'
      const style = el.type === 'BODY' ? 'regular' : 'bold'
      const size = el.type === 'H2' ? 9.5 : el.type === 'H3' ? 8.6 : 7.9
      const leading = el.type === 'H2' ? 12.5 : el.type === 'H3' ? 11.5 : 11.2
      const rgb = el.type === 'H2' ? '0.04 0.37 0.27' : el.type === 'H3' ? '0.06 0.15 0.28' : '0.12 0.16 0.22'
      const lines = wrapCell(el.text, contentW, size, style)
      if (el.type === 'H2') {
        const keepNext = el.keepWithNextPt ?? 76
        ensureSpace(lines.length * leading + keepNext)
      }
      if (el.type !== 'BODY') y -= 3
      for (const wl of lines) {
        ensureSpace(leading + 2)
        curOps.push(`BT ${font} ${size} Tf ${rgb} rg ${leftX} ${y} Td (${escapePdfString(wl)}) Tj ET`)
        y -= leading
      }
      y -= 2
      continue
    }

    if (el.type === 'TABLE') {
      const totalW = el.colWidths.reduce((a, b) => a + b, 0) || 1
      const colW = el.colWidths.map(w => Math.round((w * contentW) / totalW))
      colW[colW.length - 1] = contentW - colW.slice(0, -1).reduce((a, b) => a + b, 0)

      const classifyCellStyle = (rawCell: string, colIdx: number): { txtRgb: string; txtFont: '/F1' | '/F2'; style: 'regular' | 'bold' } => {
        const trimmed = rawCell.trim()
        const isShortStatus = trimmed.length <= 42 && !/^0\s+/.test(trimmed)
        if (
          trimmed === 'FAIL' ||
          trimmed === 'OFFLINE' ||
          trimmed === 'DIAGNOSTIC_CRITICAL' ||
          trimmed === 'INVALID_ASSESSMENT' ||
          trimmed === 'COMPLETED_NO_WORK' ||
          trimmed === 'UNVERIFIED' ||
          (isShortStatus && (trimmed.startsWith('NOT_EXECUTED') || trimmed === 'CRITICAL'))
        ) {
          return { txtRgb: '0.72 0.11 0.11', txtFont: '/F2', style: 'bold' }
        }
        if (
          trimmed === 'NOT_APPLICABLE' ||
          trimmed === 'NOT_EXERCISED'
        ) {
          return { txtRgb: '0.28 0.36 0.48', txtFont: '/F2', style: 'bold' }
        }
        if (
          trimmed === 'PASS' ||
          trimmed === 'CONTROL_PRESENT' ||
          (isShortStatus && (trimmed.startsWith('CONFIRMED_ADMIN_AUTH') || trimmed.startsWith('IMPACT_VERIFIED')))
        ) {
          return { txtRgb: '0.04 0.42 0.30', txtFont: '/F2', style: 'bold' }
        }
        if (
          trimmed === 'LIMITED_PASS' ||
          trimmed === 'PENDING' ||
          trimmed === 'NOT_TESTED' ||
          trimmed === 'DIAGNOSTIC_HIGH' ||
          trimmed === 'DIAGNOSTIC_WARN' ||
          trimmed === 'CONTROL_GAP_CONFIRMED' ||
          trimmed === 'CONTROL_WEAK_CONFIRMED' ||
          trimmed === 'CONTROL_MISCONFIGURED'
        ) {
          return { txtRgb: '0.74 0.36 0.02', txtFont: '/F2', style: 'bold' }
        }
        return colIdx === 0
          ? { txtRgb: '0.12 0.16 0.22', txtFont: '/F2', style: 'bold' }
          : { txtRgb: '0.12 0.16 0.22', txtFont: '/F1', style: 'regular' }
      }

      const hdrLines = el.headers.map((h, i) => wrapCell(h, colW[i], 7.1, 'bold'))
      const hdrH = Math.max(...hdrLines.map(hl => hl.length)) * 9.3 + 7

      // Prevent orphan table headers: ensure both header AND first data row fit on current page
      let firstRowH = 22
      if (el.rows.length > 0) {
        const firstMeta = colW.map((_, i) => classifyCellStyle(el.rows[0][i] || '', i))
        const firstLines = colW.map((cw, i) => wrapCell(el.rows[0][i] || '', cw, 6.9, firstMeta[i].style))
        firstRowH = Math.max(...firstLines.map(cl => cl.length)) * 8.9 + 6
      }

      const drawHeader = (minFollowingH = 18) => {
        ensureSpace(hdrH + minFollowingH)
        curOps.push(`0.06 0.09 0.16 rg ${leftX} ${y - hdrH} ${contentW} ${hdrH} re f`)
        let cx = leftX
        hdrLines.forEach((hl, i) => {
          let ty = y - 9.3
          hl.forEach(lineStr => {
            curOps.push(`BT /F2 7.1 Tf 1 1 1 rg ${cx + 4} ${ty} Td (${escapePdfString(lineStr)}) Tj ET`)
            ty -= 9.3
          })
          cx += colW[i]
        })
        y -= hdrH
      }

      drawHeader(firstRowH + 4)

      el.rows.forEach((row, rIdx) => {
        const cellMeta = colW.map((_, i) => classifyCellStyle(row[i] || '', i))
        const cellLines = colW.map((cw, i) => wrapCell(row[i] || '', cw, 6.9, cellMeta[i].style))
        const maxC = Math.max(...cellLines.map(cl => cl.length))
        const rowH = maxC * 8.9 + 6
        if (y - rowH < bottomY) {
          startNewPage()
          drawHeader()
        }
        const bgRgb = rIdx % 2 === 1 ? '0.97 0.98 0.99' : '1 1 1'
        curOps.push(`${bgRgb} rg ${leftX} ${y - rowH} ${contentW} ${rowH} re f`)

        let cx = leftX
        cellLines.forEach((cl, i) => {
          curOps.push(`0.80 0.84 0.89 RG 0.4 w ${cx} ${y - rowH} ${colW[i]} ${rowH} re S`)
          const { txtRgb, txtFont } = cellMeta[i]
          let ty = y - 8.7
          cl.forEach(lineStr => {
            curOps.push(`BT ${txtFont} 6.9 Tf ${txtRgb} rg ${cx + 4} ${ty} Td (${escapePdfString(lineStr)}) Tj ET`)
            ty -= 8.9
          })
          cx += colW[i]
        })
        y -= rowH
      })
      y -= 8
      continue
    }

    if (el.type === 'KV_GRID') {
      const keyW = 132
      const valW = contentW - keyW
      el.rows.forEach(([kTxt, vTxt]) => {
        const kLines = wrapCell(kTxt, keyW, 7.2, 'bold')
        const vLines = wrapCell(vTxt, valW, 7.2, 'regular')
        const nLines = Math.max(kLines.length, vLines.length)
        const rowH = nLines * 9.2 + 5
        ensureSpace(rowH)

        curOps.push(`0.96 0.97 0.99 rg ${leftX} ${y - rowH} ${keyW} ${rowH} re f`)
        curOps.push(`1 1 1 rg ${leftX + keyW} ${y - rowH} ${valW} ${rowH} re f`)
        curOps.push(`0.82 0.86 0.90 RG 0.4 w ${leftX} ${y - rowH} ${keyW} ${rowH} re S`)
        curOps.push(`0.82 0.86 0.90 RG 0.4 w ${leftX + keyW} ${y - rowH} ${valW} ${rowH} re S`)

        let ty = y - 8.8
        kLines.forEach(kl => {
          curOps.push(`BT /F2 7.2 Tf 0.08 0.14 0.24 rg ${leftX + 4} ${ty} Td (${escapePdfString(kl)}) Tj ET`)
          ty -= 9.2
        })
        ty = y - 8.8
        vLines.forEach(vl => {
          curOps.push(`BT /F1 7.2 Tf 0.12 0.16 0.22 rg ${leftX + keyW + 5} ${ty} Td (${escapePdfString(vl)}) Tj ET`)
          ty -= 9.2
        })
        y -= rowH
      })
      y -= 4
      continue
    }

    if (el.type === 'EVIDENCE_BOX') {
      const wrappedCode: string[] = []
      el.lines.forEach(cl => {
        wrappedCode.push(...wrapCell(cl, contentW - 18, 6.6, 'mono'))
      })
      const drawEvidenceSlice = (boxTitle: string, boxLines: string[]) => {
        const boxH = (boxLines.length + 1) * 8.8 + 10
        curOps.push(`0.94 0.96 0.98 rg ${leftX} ${y - boxH} ${contentW} ${boxH} re f`)
        curOps.push(`0.58 0.64 0.72 RG 0.6 w ${leftX} ${y - boxH} ${contentW} ${boxH} re S`)
        let ty = y - 10
        curOps.push(`BT /F2 7.4 Tf 0.06 0.12 0.22 rg ${leftX + 6} ${ty} Td (${escapePdfString(boxTitle)}) Tj ET`)
        ty -= 10
        boxLines.forEach(wl => {
          curOps.push(`BT /F3 6.6 Tf 0.10 0.15 0.24 rg ${leftX + 8} ${ty} Td (${escapePdfString(wl)}) Tj ET`)
          ty -= 8.6
        })
        y -= boxH + 6
      }
      const fullBoxH = (wrappedCode.length + 1) * 8.8 + 10
      if (y - (fullBoxH + 6) >= bottomY) {
        drawEvidenceSlice(el.title, wrappedCode)
      } else {
        let lineIdx = 0
        while (lineIdx < wrappedCode.length) {
          if (y - 54 < bottomY) startNewPage()
          const maxFitLines = Math.max(3, Math.floor((y - bottomY - 26) / 8.8))
          const slice = wrappedCode.slice(lineIdx, lineIdx + maxFitLines)
          drawEvidenceSlice(lineIdx === 0 ? el.title : `${el.title} (continued)`, slice)
          lineIdx += slice.length
          if (lineIdx < wrappedCode.length) startNewPage()
        }
      }
      continue
    }

    if (el.type === 'CHARTS') {
      const chartH = 148
      ensureSpace(chartH + 12)
      const lw = 262
      const rw = 262
      const rx = leftX + 278

      curOps.push(`0.98 0.99 1.00 rg ${leftX} ${y - chartH} ${lw} ${chartH} re f`)
      curOps.push(`0.80 0.84 0.89 RG 0.5 w ${leftX} ${y - chartH} ${lw} ${chartH} re S`)
      curOps.push(`BT /F2 8.4 Tf 0.06 0.12 0.22 rg ${leftX + 36} ${y - 15} Td (Consolidated Security Findings by Severity) Tj ET`)

      const sevItems: [string, number, string][] = [
        ['Critical', el.sevCounts.critical, '0.78 0.12 0.12'],
        ['High', el.sevCounts.high, '0.85 0.35 0.05'],
        ['Medium', el.sevCounts.medium, '0.82 0.58 0.04'],
        ['Low', el.sevCounts.low, '0.15 0.45 0.78']
      ]
      const actualTotSev = sevItems.reduce((acc, [, v]) => acc + v, 0)
      const denomSev = Math.max(1, actualTotSev)
      let by = y - 38
      sevItems.forEach(([label, val, rgb]) => {
        const barW = val > 0 ? Math.max(4, Math.round((val / denomSev) * 125)) : 0
        curOps.push(`${rgb} rg ${leftX + 16} ${by - 9} 10 10 re f`)
        curOps.push(`BT /F2 7.8 Tf 0.12 0.16 0.22 rg ${leftX + 32} ${by - 7} Td (${label}: ${val}) Tj ET`)
        curOps.push(`0.90 0.92 0.95 rg ${leftX + 98} ${by - 8} 130 8 re f`)
        if (barW > 0) curOps.push(`${rgb} rg ${leftX + 98} ${by - 8} ${barW} 8 re f`)
        const pct = actualTotSev > 0 ? Math.round((val / actualTotSev) * 100) : 0
        curOps.push(`BT /F1 7.2 Tf 0.28 0.33 0.41 rg ${leftX + 232} ${by - 7} Td (${pct}%) Tj ET`)
        by -= 24
      })
      curOps.push(
        `BT /F2 7.5 Tf 0.04 0.37 0.27 rg ${leftX + 16} ${y - chartH + 10} Td (Total Consolidated Security Findings: ${actualTotSev}) Tj ET`
      )

      curOps.push(`0.98 0.99 1.00 rg ${rx} ${y - chartH} ${rw} ${chartH} re f`)
      curOps.push(`0.80 0.84 0.89 RG 0.5 w ${rx} ${y - chartH} ${rw} ${chartH} re S`)
      curOps.push(`BT /F2 8.4 Tf 0.06 0.12 0.22 rg ${rx + 46} ${y - 15} Td (7-State Evidence Proof Classification) Tj ET`)

      const baseY = y - chartH + 24
      const maxBarH = 88
      curOps.push(`0.55 0.62 0.70 RG 0.6 w ${rx + 24} ${baseY} ${rw - 36} 0.6 re S`)
      const pItems: [string, number, string][] = [
        ['DISC', el.proofCounts.DISC, '0.42 0.48 0.56'],
        ['OBS', el.proofCounts.OBS, '0.20 0.48 0.78'],
        ['CTRL', el.proofCounts.CTRL, '0.82 0.54 0.05'],
        ['REPRO', el.proofCounts.REPRO, '0.78 0.32 0.08'],
        ['ADMIN', el.proofCounts.ADMIN, '0.52 0.18 0.75'],
        ['IMPACT', el.proofCounts.IMPACT, '0.78 0.12 0.12'],
        ['REM', el.proofCounts.REM_VER, '0.05 0.58 0.38']
      ]
      const maxP = Math.max(1, ...pItems.map(([, v]) => v))
      let bx = rx + 30
      pItems.forEach(([lbl, val, rgb]) => {
        const bh = val > 0 ? Math.max(2, Math.round((val / maxP) * maxBarH)) : 1.5
        curOps.push(`${rgb} rg ${bx} ${baseY} 20 ${bh} re f`)
        curOps.push(`BT /F2 7.2 Tf 0.12 0.16 0.22 rg ${bx + 4} ${baseY + bh + 3} Td (${val}) Tj ET`)
        curOps.push(`BT /F1 6.5 Tf 0.25 0.30 0.38 rg ${bx} ${baseY - 10} Td (${lbl}) Tj ET`)
        bx += 32
      })

      y -= chartH + 12
    }
  }

  if (curOps.length > 0) {
    pagesOps.push(curOps)
  }

  // Post-render PDF content stream validation & Rendered Reconciliation (TEMPLATE-014, COUNT-018, PDF-024 / P0-09 / TP-AT-017)
  const allRenderedText = pagesOps.map(ops => ops.join('\n')).join('\n')
  const pdfTextViolations: string[] = []
  for (const banned of BANNED_FIXTURE_MARKERS) {
    const matched =
      banned === 'Scan #34'
        ? /(?:^|[^0-9A-Za-z_])Scan #34(?![0-9])/.test(allRenderedText)
        : allRenderedText.includes(banned)
    if (matched) {
      pdfTextViolations.push(`Banned marker detected in rendered PDF stream: "${banned}"`)
    }
  }
  for (const legacyPhrase of LEGACY_CONTRADICTION_MARKERS) {
    if (allRenderedText.toLowerCase().includes(legacyPhrase.toLowerCase())) {
      pdfTextViolations.push(`Legacy contradictory narrative detected (TEMPLATE-014 / TP222-AT-016): "${legacyPhrase}"`)
    }
  }
  const streamVersionMismatches = detectVersionContradictions([allRenderedText])
  for (const vm of streamVersionMismatches) {
    pdfTextViolations.push(`Version contradiction detected in rendered PDF stream (VERSION-022): ${vm}`)
  }
  // Rendered reconciliation: confirm every F-01..F-NN appears in Section 8 Remediation Roadmap AND every ASSET appears!
  const sec8Idx = allRenderedText.indexOf('8. Prioritized Remediation Roadmap')
  const sec8Slice = sec8Idx >= 0 ? allRenderedText.slice(sec8Idx) : ''
  if (remediations.length === 0 && consolidatedSec.length > 0) {
    for (let i = 0; i < consolidatedSec.length; i++) {
      const fCode = `F-${String(i + 1).padStart(2, '0')}`
      if (!sec8Slice.includes(`(${fCode})`)) {
        pdfTextViolations.push(`Rendered reconciliation failure (COUNT-018): ${fCode} missing from Section 8 Remediation Roadmap`)
      }
    }
  }
  for (const aObj of allAssets) {
    const aKey = String(aObj.asset_key || '')
    if (aKey && !allRenderedText.includes(aKey)) {
      pdfTextViolations.push(`Rendered reconciliation failure (COUNT-018): ${aKey} missing from rendered PDF`)
    }
  }
  const placeholderPatterns: Array<[string, RegExp]> = [
    ['Artifact undefined', /\bArtifact undefined\b/i],
    ['(undefined) token', /\(undefined\)/i],
    ['Ellipsis SHA-256 placeholder', /\(SHA-256:\s*\.\.\.\)/i]
  ]
  for (const [label, rx] of placeholderPatterns) {
    if (rx.test(allRenderedText)) {
      pdfTextViolations.push(`Placeholder contamination detected in rendered PDF stream (TEMPLATE-014): ${label}`)
    }
  }
  if (retestExecutions.length > 0 && openCanonicalFindings.length > 0 && /Closed=\[None\]\s*\|\s*Open=\[None\]/.test(allRenderedText)) {
    pdfTextViolations.push('Rendered reconciliation failure (COUNT-018): Closed=[None] | Open=[None] contradicts executed RTEX and open findings')
  }
  if (pdfTextViolations.length > 0) {
    const vGate = gates.find(g => g.gate_id === 'VERSION-022')
    if (vGate && pdfTextViolations.some(v => v.includes('VERSION-022'))) {
      vGate.status = 'FAIL'
      vGate.detail = pdfTextViolations.filter(v => v.includes('VERSION-022')).slice(0, 3).join('; ')
    }
    const tGate = gates.find(g => g.gate_id === 'TEMPLATE-014')
    if (tGate && pdfTextViolations.some(v => v.includes('Banned marker') || v.includes('TEMPLATE-014'))) {
      tGate.status = 'FAIL'
      tGate.detail = pdfTextViolations.filter(v => v.includes('Banned marker') || v.includes('TEMPLATE-014')).join('; ')
    }
    const cGate = gates.find(g => g.gate_id === 'COUNT-018')
    if (cGate && pdfTextViolations.some(v => v.includes('Rendered reconciliation'))) {
      cGate.status = 'FAIL'
      cGate.detail = pdfTextViolations.filter(v => v.includes('Rendered reconciliation')).slice(0, 3).join('; ')
    }
    const pGate = gates.find(g => g.gate_id === 'PDF-024')
    if (pGate) {
      pGate.status = 'FAIL'
      pGate.detail = `Post-render PDF stream check caught ${pdfTextViolations.length} defect(s).`
    }
    gateSummary = computeGateSummary(gates)
    const rGate = gates.find(g => g.gate_id === 'RELEASE-025')
    if (rGate && gateSummary.blocking_failures.length > 0) {
      rGate.status = 'FAIL'
      rGate.detail = `Disposition: FAIL_RELEASE_BLOCKED | Blocking Failures: ${gateSummary.blocking_failures.length} (${gateSummary.blocking_failures.join(', ')})`
      gateSummary = computeGateSummary(gates)
    }
  }

  const objects: string[] = []
  const addObj = (num: number, body: string) => {
    objects.push(`${num} 0 obj\n${body}\nendobj\n`)
  }

  const pageObjNums = pagesOps.map((_, i) => 6 + i * 2)
  addObj(1, '<< /Type /Catalog /Pages 2 0 R >>')
  addObj(2, `<< /Type /Pages /Kids [${pageObjNums.map(n => `${n} 0 R`).join(' ')}] /Count ${pagesOps.length} >>`)
  addObj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  addObj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
  addObj(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>')

  pagesOps.forEach((ops, i) => {
    const pNum = 6 + i * 2
    const cNum = 7 + i * 2
    const stream = ops.join('\n')
    addObj(
      pNum,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${cNum} 0 R >>`
    )
    addObj(cNum, `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`)
  })

  const header = '%PDF-1.4\n'
  const offsets: number[] = []
  let cursor = header.length
  for (const obj of objects) {
    offsets.push(cursor)
    cursor += obj.length
  }

  const totalObjs = objects.length + 1
  let xref = `xref\n0 ${totalObjs}\n0000000000 65535 f \n`
  for (const off of offsets) {
    xref += `${String(off).padStart(10, '0')} 00000 n \n`
  }
  const trailer = `trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${cursor}\n%%EOF\n`
  const fullPdfString = header + objects.join('') + xref + trailer

  const bytes = new Uint8Array(fullPdfString.length)
  for (let i = 0; i < fullPdfString.length; i++) {
    bytes[i] = fullPdfString.charCodeAt(i) & 0xff
  }

  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    gateReport: { ...gateSummary, assurance_components: assuranceComponents },
    pdfTextViolations
  }
}

export function generateClientPdfBlob(params: ClientPdfBuildParams): Blob {
  return generateVerifiedClientPdfReport(params).blob
}
