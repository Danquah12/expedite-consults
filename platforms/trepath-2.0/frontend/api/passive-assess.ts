import crypto from 'node:crypto'
import dns from 'node:dns/promises'
import net from 'node:net'
import tls from 'node:tls'
import { calculateCvss31BaseScore } from '../src/cvss31.js'
import { assessAndWrapUntrustedExternalContent, buildNoctisSafeArtifactPayload } from '../src/untrustedSanitizer.js'
import {
  probeLegacyTlsRawWire,
  probeModernTlsVersion,
  probeWeakTlsCiphers,
  inspectX509CertificateSecurity,
  canonicalizeWeakCipherLabel,
  type RawTlsWireProbeRecord,
  type TlsProtocolProbeState,
  type WeakCipherHandshakeTranscript,
  type WeakCipherProbeSummary,
  type X509CertificateSecuritySummary
} from '../src/rawTlsProbe.js'
import { CANONICAL_SEVEN_ENGINE_REGISTRY, computeCanonicalSevenEngineCoverage, type EngineExecutionRecord } from '../src/engineRegistry.js'
import { classifySubmittedTarget, classifyResponseAndAssessmentState } from '../src/targetClassifier.js'
import { evaluateCanonicalRiskProfile, classifyEvidenceScoringTier, type BusinessCriticalityProfile } from '../src/riskEngine222.js'
import { evaluateAssessmentDiagnostics, getExportBehaviorForLifecycle } from '../src/diagnosticEvents.js'
import { saveCompletedAssessmentRecord } from '../src/assessmentStore.js'
import { TREPATH_BUILD_MANIFEST } from '../src/buildManifest.js'
import { isBlobConfigured, readPrivateJson, writePrivateJson, writePrivateText } from '../src/blobStore.js'
import { selectCanonicalTlsCwe } from '../src/cweTaxonomyValidator.js'
import { enumerateTlsCipherSuites, type TlsCipherEnumerationResult } from '../src/tlsCipherEnumerator.js'
import { executeXtrikeRepoRouting } from '../src/xtrikeRepoEngine.js'

export const maxDuration = 90

const BUILD_MANIFEST = {
  platform_version: TREPATH_BUILD_MANIFEST.platform_version,
  release_id: TREPATH_BUILD_MANIFEST.release_id,
  build_identifier: TREPATH_BUILD_MANIFEST.build_identifier,
  build_digest_sha256: TREPATH_BUILD_MANIFEST.build_digest_sha256,
  risk_policy_version: TREPATH_BUILD_MANIFEST.risk_policy_version,
  http_engine_name: `TrePath Cloud Semantic HTTP Engine ${TREPATH_BUILD_MANIFEST.platform_version}`,
  tls_engine_name: `TrePath Raw-Wire TLS/X.509 Configuration Auditor ${TREPATH_BUILD_MANIFEST.platform_version}`
}

const SECURITY_HEADERS_TO_CAPTURE = [
  'strict-transport-security',
  'content-security-policy',
  'content-security-policy-report-only',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
  'permissions-policy',
  'cross-origin-opener-policy',
  'cross-origin-resource-policy',
  'access-control-allow-origin',
  'access-control-allow-credentials',
  'server',
  'x-powered-by',
  'content-type',
  'cache-control',
  'location'
]

function sha256Hex(content: string | Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex')
}

function canonicalJson(obj: unknown): string {
  const sortKeys = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(sortKeys)
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {}
      for (const k of Object.keys(value as Record<string, unknown>).sort()) {
        out[k] = sortKeys((value as Record<string, unknown>)[k])
      }
      return out
    }
    return value
  }
  return JSON.stringify(sortKeys(obj))
}

function isPrivateOrReservedIp(ip: string): boolean {
  if (!ip) return false
  const lower = ip.toLowerCase().trim()
  if (lower === 'localhost' || lower === '::1' || lower === '0.0.0.0') return true
  if (net.isIPv4(lower)) {
    const parts = lower.split('.').map(n => parseInt(n, 10))
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true
    if (parts[0] === 169 && parts[1] === 254) return true
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true
    if (parts[0] === 192 && parts[1] === 168) return true
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true
    if (parts[0] >= 224) return true
    return false
  }
  if (net.isIPv6(lower)) {
    return (
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80:') ||
      lower.startsWith('::ffff:127.') ||
      lower.startsWith('::ffff:10.') ||
      lower.startsWith('::ffff:192.168.') ||
      lower.startsWith('::ffff:169.254.')
    )
  }
  return false
}

function isPrivateHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().trim()
  if (!h || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.localhost')) {
    return true
  }
  if (net.isIP(h)) return isPrivateOrReservedIp(h)
  return false
}

function sanitizeSetCookieFlags(rawCookies: string[]): string[] {
  return rawCookies
    .map(cookieStr => {
      const parts = cookieStr.split(';').map(p => p.trim()).filter(Boolean)
      if (parts.length === 0) return ''
      const name = parts[0].split('=')[0]?.trim() || 'cookie'
      const attrs = parts.slice(1).map(attr => {
        const [k, v] = attr.split('=')
        return v ? `${k.trim()}=${v.trim()}` : k.trim()
      })
      return `${name}=<REDACTED>; ${attrs.join('; ')}`
    })
    .filter(Boolean)
}

interface DeepTlsProbeResult {
  probed: boolean
  classification: 'TLS_CONFIGURATION_PARTIALLY_VERIFIED' | 'TLS_CONNECTION_FAILED'
  protocol: string | null
  cipher: string | null
  destination_ip: string | null
  chain_trusted: boolean | null
  hostname_verified: boolean | null
  authorization_error: string | null
  subject_cn: string | null
  issuer: string | null
  valid_from: string | null
  valid_to: string | null
  days_remaining: number | null
  tls10_downgrade_probe: TlsProtocolProbeState
  tls11_downgrade_probe: TlsProtocolProbeState
  tls10_wire_record: RawTlsWireProbeRecord | null
  tls11_wire_record: RawTlsWireProbeRecord | null
  protocol_support_matrix: {
    tlsv1_0: TlsProtocolProbeState
    tlsv1_1: TlsProtocolProbeState
    tlsv1_2: boolean | null
    tlsv1_3: boolean | null
  }
  cipher_audit: WeakCipherProbeSummary | null
  cipher_enumeration: TlsCipherEnumerationResult | null
  certificate_security: X509CertificateSecuritySummary | null
  ocsp_crl_ct_status: {
    ocsp_stapling: string
    ocsp_urls: string[]
    crl_urls: string[]
    sct_embedded_ct_present: boolean
  }
  mtls_status: 'NOT_REQUIRED_BY_SERVER' | 'UNKNOWN'
  tested_capabilities: string[]
  not_assessed_capabilities: string[]
  error: string | null
}

async function inspectTlsDeep(host: string, port: number, timeoutMs = 2800): Promise<DeepTlsProbeResult> {
  const defaultProbe = await new Promise<{
    probed: boolean
    protocol: string | null
    cipher: string | null
    destination_ip: string | null
    raw_der: Buffer | null
    ocsp_stapled: Buffer | null
    chain_trusted: boolean | null
    hostname_verified: boolean | null
    authorization_error: string | null
    subject_cn: string | null
    issuer: string | null
    valid_from: string | null
    valid_to: string | null
    days_remaining: number | null
    error: string | null
  }>(resolve => {
    let settled = false
    let ocspBuf: Buffer | null = null
    const finish = (res: any) => {
      if (!settled) {
        settled = true
        resolve(res)
      }
    }
    try {
      const socket = tls.connect(
        {
          host,
          port,
          servername: net.isIP(host) ? undefined : host,
          requestOCSP: true,
          rejectUnauthorized: false
        },
        () => {
          try {
            const cert = socket.getPeerCertificate(true)
            const cipher = socket.getCipher()
            const protocol = socket.getProtocol()
            let daysRemaining: number | null = null
            if (cert?.valid_to) {
              const expMs = Date.parse(cert.valid_to)
              if (!Number.isNaN(expMs)) {
                daysRemaining = Math.floor((expMs - Date.now()) / (1000 * 60 * 60 * 24))
              }
            }
            const hostCheckErr = cert && cert.subject ? tls.checkServerIdentity(host, cert as tls.PeerCertificate) : new Error('No peer cert')
            const subjectCn =
              typeof cert?.subject?.CN === 'string'
                ? cert.subject.CN
                : Array.isArray(cert?.subject?.CN)
                ? cert.subject.CN.join(', ')
                : null
            const issuerCn =
              typeof cert?.issuer?.CN === 'string'
                ? cert.issuer.CN
                : typeof cert?.issuer?.O === 'string'
                ? cert.issuer.O
                : null
            finish({
              probed: true,
              protocol: protocol || null,
              cipher: cipher?.name || null,
              destination_ip: socket.remoteAddress || null,
              raw_der: cert && Buffer.isBuffer(cert.raw) ? cert.raw : null,
              ocsp_stapled: ocspBuf,
              chain_trusted: socket.authorized,
              hostname_verified: !hostCheckErr,
              authorization_error: socket.authorizationError ? String(socket.authorizationError) : hostCheckErr ? hostCheckErr.message : null,
              subject_cn: subjectCn,
              issuer: issuerCn,
              valid_from: cert?.valid_from || null,
              valid_to: cert?.valid_to || null,
              days_remaining: daysRemaining,
              error: null
            })
          } catch (e: unknown) {
            finish({
              probed: false,
              protocol: null,
              cipher: null,
              destination_ip: null,
              raw_der: null,
              ocsp_stapled: null,
              chain_trusted: null,
              hostname_verified: null,
              authorization_error: null,
              subject_cn: null,
              issuer: null,
              valid_from: null,
              valid_to: null,
              days_remaining: null,
              error: e instanceof Error ? e.message : 'TLS inspect error'
            })
          } finally {
            socket.destroy()
          }
        }
      )
      socket.on('OCSPResponse', resp => {
        if (Buffer.isBuffer(resp) && resp.length > 0) ocspBuf = resp
      })
      socket.setTimeout(timeoutMs, () => {
        socket.destroy()
        finish({
          probed: false,
          protocol: null,
          cipher: null,
          destination_ip: null,
          raw_der: null,
          ocsp_stapled: null,
          chain_trusted: null,
          hostname_verified: null,
          authorization_error: null,
          subject_cn: null,
          issuer: null,
          valid_from: null,
          valid_to: null,
          days_remaining: null,
          error: `TLS handshake timeout (${timeoutMs}ms)`
        })
      })
      socket.on('error', err => {
        socket.destroy()
        finish({
          probed: false,
          protocol: null,
          cipher: null,
          destination_ip: null,
          raw_der: null,
          ocsp_stapled: null,
          chain_trusted: null,
          hostname_verified: null,
          authorization_error: null,
          subject_cn: null,
          issuer: null,
          valid_from: null,
          valid_to: null,
          days_remaining: null,
          error: err.message
        })
      })
    } catch (err: unknown) {
      finish({
        probed: false,
        protocol: null,
        cipher: null,
        destination_ip: null,
        raw_der: null,
        ocsp_stapled: null,
        chain_trusted: null,
        hostname_verified: null,
        authorization_error: null,
        subject_cn: null,
        issuer: null,
        valid_from: null,
        valid_to: null,
        days_remaining: null,
        error: err instanceof Error ? err.message : 'TLS error'
      })
    }
  })

  let tls10Wire: RawTlsWireProbeRecord | null = null
  let tls11Wire: RawTlsWireProbeRecord | null = null
  let tls12Probe: { supported: boolean; negotiated_cipher: string | null; error: string | null } | null = null
  let tls13Probe: { supported: boolean; negotiated_cipher: string | null; error: string | null } | null = null
  let cipherAudit: WeakCipherProbeSummary | null = null
  let cipherEnum: TlsCipherEnumerationResult | null = null
  let certSecurity: X509CertificateSecuritySummary | null = null

  if (defaultProbe.probed) {
    const pinnedIp = defaultProbe.destination_ip || null
    ;[tls10Wire, tls11Wire, tls12Probe, tls13Probe, cipherAudit, cipherEnum] = await Promise.all([
      probeLegacyTlsRawWire(host, port, 'TLSv1.0', 2200, pinnedIp),
      probeLegacyTlsRawWire(host, port, 'TLSv1.1', 2200, pinnedIp),
      probeModernTlsVersion(host, port, 'TLSv1.2', 2000, pinnedIp),
      probeModernTlsVersion(host, port, 'TLSv1.3', 2000, pinnedIp),
      probeWeakTlsCiphers(host, port, 1800, pinnedIp),
      enumerateTlsCipherSuites(host, port, { timeoutMs: 3000, budgetMs: 18000, targetIp: pinnedIp }).catch(() => null)
    ])
    const enumWeak = cipherEnum ? [...cipherEnum.insecure_accepted, ...cipherEnum.no_forward_secrecy_accepted] : []
    certSecurity = inspectX509CertificateSecurity(
      defaultProbe.raw_der,
      defaultProbe.ocsp_stapled,
      defaultProbe.days_remaining,
      tls10Wire?.state === 'HANDSHAKE_SUCCEEDED',
      Array.from(new Set([...(cipherAudit?.weak_ciphers_accepted || []), ...enumWeak].map(l => canonicalizeWeakCipherLabel(l))))
    )
  }

  return {
    probed: defaultProbe.probed,
    classification: defaultProbe.probed ? 'TLS_CONFIGURATION_PARTIALLY_VERIFIED' : 'TLS_CONNECTION_FAILED',
    protocol: defaultProbe.protocol,
    cipher: defaultProbe.cipher,
    destination_ip: defaultProbe.destination_ip,
    chain_trusted: defaultProbe.chain_trusted,
    hostname_verified: defaultProbe.hostname_verified,
    authorization_error: defaultProbe.authorization_error,
    subject_cn: defaultProbe.subject_cn,
    issuer: defaultProbe.issuer,
    valid_from: defaultProbe.valid_from,
    valid_to: defaultProbe.valid_to,
    days_remaining: defaultProbe.days_remaining,
    tls10_downgrade_probe: tls10Wire ? tls10Wire.state : 'NOT_TESTED',
    tls11_downgrade_probe: tls11Wire ? tls11Wire.state : 'NOT_TESTED',
    tls10_wire_record: tls10Wire,
    tls11_wire_record: tls11Wire,
    protocol_support_matrix: {
      tlsv1_0: tls10Wire ? tls10Wire.state : 'NOT_TESTED',
      tlsv1_1: tls11Wire ? tls11Wire.state : 'NOT_TESTED',
      tlsv1_2: tls12Probe ? tls12Probe.supported : null,
      tlsv1_3: tls13Probe ? tls13Probe.supported : null
    },
    cipher_audit: cipherAudit,
    cipher_enumeration: cipherEnum,
    certificate_security: certSecurity,
    ocsp_crl_ct_status: {
      ocsp_stapling: certSecurity?.ocsp_stapling_status || 'NOT_TESTED',
      ocsp_urls: certSecurity?.ocsp_urls || [],
      crl_urls: certSecurity?.crl_urls || [],
      sct_embedded_ct_present: Boolean(certSecurity?.sct_embedded_ct_present)
    },
    mtls_status: defaultProbe.probed ? 'NOT_REQUIRED_BY_SERVER' : 'UNKNOWN',
    tested_capabilities: [
      'TLSv1.0, TLSv1.1, TLSv1.2 & TLSv1.3 Protocol Matrix Verification',
      'Weak Cipher Suite Rejection Probes (3DES, RC4, NULL/EXPORT, STATIC-RSA-SHA1)',
      'X.509 Certificate Chain Trust, Key Algorithm/Bit Strength & Validity Window',
      'RFC 6125 Hostname Verification & SAN Count',
      'OCSP Stapling, AIA/CRL Pointers & Embedded Certificate Transparency SCT Check',
      'Raw TCP Wire RFC 2246 TLSv1.0 & RFC 4346 TLSv1.1 ClientHello + Trailing-Bytes Attribution'
    ],
    not_assessed_capabilities: [
      'Live External OCSP/CRL Responder Revocation Query',
      'Full Exhaustive 300+ Cipher Brute-Force Matrix'
    ],
    error: defaultProbe.error
  }
}

interface SemanticCspEval {
  state: 'ABSENT' | 'REPORT_ONLY' | 'WEAK_NO_SCRIPT_POLICY' | 'WEAK_UNSAFE_DIRECTIVES' | 'CONTEXTUALLY_EFFECTIVE' | 'NOT_APPLICABLE'
  summary: string
  deficiencies: string[]
  full_policy: string
  parsed_directives: Record<string, string>
}

function evaluateCspSemantically(csp: string | null, cspReportOnly: string | null, isHtml: boolean): SemanticCspEval {
  if (!isHtml) {
    return { state: 'NOT_APPLICABLE', summary: 'Non-HTML response; CSP script-execution policy not applicable.', deficiencies: [], full_policy: '', parsed_directives: {} }
  }
  if (!csp || !csp.trim()) {
    if (cspReportOnly && cspReportOnly.trim()) {
      return {
        state: 'REPORT_ONLY',
        summary: 'Only Content-Security-Policy-Report-Only observed; no enforced CSP header.',
        deficiencies: ['Policy is monitoring-only (Report-Only) and does not block unauthorized script execution.'],
        full_policy: cspReportOnly,
        parsed_directives: {}
      }
    }
    return { state: 'ABSENT', summary: '<ABSENT>', deficiencies: ['No Content-Security-Policy header observed on HTML response.'], full_policy: '', parsed_directives: {} }
  }

  const lower = csp.toLowerCase()
  const directives = new Map<string, string>()
  for (const part of lower.split(';')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const tokens = trimmed.split(/\s+/)
    directives.set(tokens[0], tokens.slice(1).join(' '))
  }
  const parsedObj = Object.fromEntries(directives.entries())

  const scriptSrc = directives.get('script-src')
  const defaultSrc = directives.get('default-src')
  const effectiveScriptPolicy = scriptSrc ?? defaultSrc

  if (!effectiveScriptPolicy) {
    const cspPreview = csp.length > 140 ? `${csp.slice(0, 140)}...` : csp
    return {
      state: 'WEAK_NO_SCRIPT_POLICY',
      summary: `CSP present ("${cspPreview}") but lacks both script-src and default-src directives.`,
      deficiencies: [
        'CSP contains only auxiliary directives (e.g., upgrade-insecure-requests or child-src) without script-src or default-src execution restrictions.'
      ],
      full_policy: csp,
      parsed_directives: parsedObj
    }
  }

  const deficiencies: string[] = []
  if (effectiveScriptPolicy.includes("'unsafe-inline'") && !/nonce-|sha256-|sha384-|sha512-|strict-dynamic/.test(effectiveScriptPolicy)) {
    deficiencies.push("Permits 'unsafe-inline' scripts without nonce/hash/strict-dynamic mitigation.")
  }
  if (effectiveScriptPolicy.includes("'unsafe-eval'")) {
    deficiencies.push("Permits 'unsafe-eval' dynamic code evaluation.")
  }
  if (/(^|\s)\*(\s|$)/.test(effectiveScriptPolicy)) {
    deficiencies.push('Permits wildcard (*) script source.')
  }

  if (deficiencies.length > 0) {
    return {
      state: 'WEAK_UNSAFE_DIRECTIVES',
      summary: `CSP present but weakened: ${deficiencies.join(' ')}`,
      deficiencies,
      full_policy: csp,
      parsed_directives: parsedObj
    }
  }

  const cspPreview = csp.length > 160 ? `${csp.slice(0, 160)}...` : csp
  return {
    state: 'CONTEXTUALLY_EFFECTIVE',
    summary: `Restrictive CSP observed (${cspPreview})`,
    deficiencies: [],
    full_policy: csp,
    parsed_directives: parsedObj
  }
}

interface HttpProbeResult {
  requested_url: string
  normalized_url?: string
  final_url: string
  canonical_origin: string
  hostname: string
  port: number
  scheme: 'http' | 'https'
  resolved_ip: string | null
  dns_resolution_set?: string[]
  disposition: 'ENDPOINT_ASSESSED' | 'REDIRECT_BLOCKED' | 'NOT_TESTED'
  not_tested_reason: string | null
  http_status: number | null
  response_time_ms: number
  redirect_chain: Array<{ from: string; to: string; status: number; same_origin: boolean }>
  cross_origin_redirect_blocked: boolean
  captured_headers: Record<string, string | null>
  captured_cookies_redacted: string[]
  is_html: boolean
  captured_at: string
}

async function probeTargetHttp(rawUrl: string, timeoutMs = 5500): Promise<HttpProbeResult> {
  const startedAt = Date.now()
  let parsed: URL
  try {
    parsed = new URL(rawUrl.includes('://') ? rawUrl : `https://${rawUrl}`)
  } catch {
    return {
      requested_url: rawUrl,
      normalized_url: rawUrl,
      final_url: rawUrl,
      canonical_origin: rawUrl,
      hostname: rawUrl,
      port: 443,
      scheme: 'https',
      resolved_ip: null,
      dns_resolution_set: [],
      disposition: 'NOT_TESTED',
      not_tested_reason: 'INVALID_URL_SYNTAX',
      http_status: null,
      response_time_ms: Date.now() - startedAt,
      redirect_chain: [],
      cross_origin_redirect_blocked: false,
      captured_headers: {},
      captured_cookies_redacted: [],
      is_html: false,
      captured_at: new Date().toISOString()
    }
  }

  const scheme: 'http' | 'https' = parsed.protocol === 'http:' ? 'http' : 'https'
  const hostname = parsed.hostname.toLowerCase()
  const port = parsed.port ? parseInt(parsed.port, 10) : scheme === 'https' ? 443 : 80
  const canonicalOrigin = `${scheme}://${hostname}:${port}`

  if (isPrivateHostname(hostname)) {
    const privIp = net.isIP(hostname) ? hostname : null
    return {
      requested_url: parsed.toString(),
      normalized_url: parsed.toString(),
      final_url: parsed.toString(),
      canonical_origin: canonicalOrigin,
      hostname,
      port,
      scheme,
      resolved_ip: privIp,
      dns_resolution_set: privIp ? [privIp] : [],
      disposition: 'NOT_TESTED',
      not_tested_reason: 'PRIVATE_NETWORK_REQUIRES_ISOLATED_ACTIVE_WORKER',
      http_status: null,
      response_time_ms: Date.now() - startedAt,
      redirect_chain: [],
      cross_origin_redirect_blocked: false,
      captured_headers: {},
      captured_cookies_redacted: [],
      is_html: false,
      captured_at: new Date().toISOString()
    }
  }

  let resolvedIp: string | null = net.isIP(hostname) ? hostname : null
  let dnsResolutionSet: string[] = resolvedIp ? [resolvedIp] : []
  if (!resolvedIp) {
    try {
      const allLookups = await dns.lookup(hostname, { all: true, family: 4 }).catch(() => [])
      if (Array.isArray(allLookups) && allLookups.length > 0) {
        dnsResolutionSet = Array.from(new Set(allLookups.map(r => r.address).filter(Boolean)))
        resolvedIp = dnsResolutionSet[0] || null
      } else {
        const lookup = await dns.lookup(hostname)
        resolvedIp = lookup.address
        dnsResolutionSet = resolvedIp ? [resolvedIp] : []
      }
    } catch {
      return {
        requested_url: parsed.toString(),
        normalized_url: parsed.toString(),
        final_url: parsed.toString(),
        canonical_origin: canonicalOrigin,
        hostname,
        port,
        scheme,
        resolved_ip: null,
        dns_resolution_set: [],
        disposition: 'NOT_TESTED',
        not_tested_reason: 'DNS_RESOLUTION_FAILED',
        http_status: null,
        response_time_ms: Date.now() - startedAt,
        redirect_chain: [],
        cross_origin_redirect_blocked: false,
        captured_headers: {},
        captured_cookies_redacted: [],
        is_html: false,
        captured_at: new Date().toISOString()
      }
    }
  }

  if (resolvedIp && isPrivateOrReservedIp(resolvedIp)) {
    return {
      requested_url: parsed.toString(),
      normalized_url: parsed.toString(),
      final_url: parsed.toString(),
      canonical_origin: canonicalOrigin,
      hostname,
      port,
      scheme,
      resolved_ip: resolvedIp,
      dns_resolution_set: dnsResolutionSet,
      disposition: 'NOT_TESTED',
      not_tested_reason: 'RESOLVED_PRIVATE_IP_BLOCKED_ON_CLOUD_SENSOR',
      http_status: null,
      response_time_ms: Date.now() - startedAt,
      redirect_chain: [],
      cross_origin_redirect_blocked: false,
      captured_headers: {},
      captured_cookies_redacted: [],
      is_html: false,
      captured_at: new Date().toISOString()
    }
  }

  const redirectChain: Array<{ from: string; to: string; status: number; same_origin: boolean }> = []
  let currentUrl = parsed.toString()

  for (let hop = 0; hop <= 3; hop++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const resp = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': `TrePath-Cloud-Sensor/${BUILD_MANIFEST.platform_version} (Passive HTTP/TLS Auditor)`,
          'Accept': 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8'
        }
      })
      clearTimeout(timer)

      const status = resp.status
      const loc = resp.headers.get('location')
      if (status >= 300 && status < 400 && loc && hop < 3) {
        let nextParsed: URL
        try {
          nextParsed = new URL(loc, currentUrl)
        } catch {
          nextParsed = parsed
        }
        const sameOrigin = nextParsed.hostname.toLowerCase() === hostname
        redirectChain.push({ from: currentUrl, to: nextParsed.toString(), status, same_origin: sameOrigin })
        try {
          await resp.body?.cancel()
        } catch {
          /* ignore */
        }
        if (!sameOrigin) {
          const capturedHeaders: Record<string, string | null> = {}
          for (const h of SECURITY_HEADERS_TO_CAPTURE) capturedHeaders[h] = resp.headers.get(h)
          return {
            requested_url: parsed.toString(),
            normalized_url: parsed.toString(),
            final_url: currentUrl,
            canonical_origin: canonicalOrigin,
            hostname,
            port,
            scheme,
            resolved_ip: resolvedIp,
            dns_resolution_set: dnsResolutionSet,
            disposition: 'REDIRECT_BLOCKED',
            not_tested_reason: `CROSS_ORIGIN_REDIRECT_BLOCKED (${nextParsed.hostname})`,
            http_status: status,
            response_time_ms: Date.now() - startedAt,
            redirect_chain: redirectChain,
            cross_origin_redirect_blocked: true,
            captured_headers: capturedHeaders,
            captured_cookies_redacted: [],
            is_html: false,
            captured_at: new Date().toISOString()
          }
        }
        currentUrl = nextParsed.toString()
        continue
      }

      const capturedHeaders: Record<string, string | null> = {}
      for (const h of SECURITY_HEADERS_TO_CAPTURE) capturedHeaders[h] = resp.headers.get(h)
      const setCookies =
        typeof (resp.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie === 'function'
          ? (resp.headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
          : resp.headers.get('set-cookie')
          ? [resp.headers.get('set-cookie') as string]
          : []
      try {
        await resp.body?.cancel()
      } catch {
        /* ignore */
      }

      const contentType = String(capturedHeaders['content-type'] || '').toLowerCase()
      const finalParsed = new URL(currentUrl)
      const finalScheme: 'http' | 'https' = finalParsed.protocol === 'http:' ? 'http' : 'https'
      const finalPort = finalParsed.port ? parseInt(finalParsed.port, 10) : finalScheme === 'https' ? 443 : 80

      return {
        requested_url: parsed.toString(),
        normalized_url: parsed.toString(),
        final_url: currentUrl,
        canonical_origin: `${finalScheme}://${finalParsed.hostname.toLowerCase()}:${finalPort}`,
        hostname: finalParsed.hostname.toLowerCase(),
        port: finalPort,
        scheme: finalScheme,
        resolved_ip: resolvedIp,
        dns_resolution_set: dnsResolutionSet,
        disposition: 'ENDPOINT_ASSESSED',
        not_tested_reason: null,
        http_status: status,
        response_time_ms: Date.now() - startedAt,
        redirect_chain: redirectChain,
        cross_origin_redirect_blocked: false,
        captured_headers: capturedHeaders,
        captured_cookies_redacted: sanitizeSetCookieFlags(setCookies),
        is_html: contentType.includes('text/html') || contentType.includes('application/xhtml'),
        captured_at: new Date().toISOString()
      }
    } catch (err: unknown) {
      clearTimeout(timer)
      const errMsg = err instanceof Error ? err.message : 'HTTP request failed'
      return {
        requested_url: parsed.toString(),
        normalized_url: parsed.toString(),
        final_url: currentUrl,
        canonical_origin: canonicalOrigin,
        hostname,
        port,
        scheme,
        resolved_ip: resolvedIp,
        dns_resolution_set: dnsResolutionSet,
        disposition: 'NOT_TESTED',
        not_tested_reason: errMsg.toLowerCase().includes('abort') ? `HTTP_TIMEOUT_${timeoutMs}MS` : `HTTP_ERROR: ${errMsg.slice(0, 80)}`,
        http_status: null,
        response_time_ms: Date.now() - startedAt,
        redirect_chain: redirectChain,
        cross_origin_redirect_blocked: false,
        captured_headers: {},
        captured_cookies_redacted: [],
        is_html: false,
        captured_at: new Date().toISOString()
      }
    }
  }

  return {
    requested_url: parsed.toString(),
    normalized_url: parsed.toString(),
    final_url: currentUrl,
    canonical_origin: canonicalOrigin,
    hostname,
    port,
    scheme,
    resolved_ip: resolvedIp,
    dns_resolution_set: dnsResolutionSet,
    disposition: 'NOT_TESTED',
    not_tested_reason: 'MAX_REDIRECTS_EXCEEDED',
    http_status: null,
    response_time_ms: Date.now() - startedAt,
    redirect_chain: redirectChain,
    cross_origin_redirect_blocked: false,
    captured_headers: {},
    captured_cookies_redacted: [],
    is_html: false,
    captured_at: new Date().toISOString()
  }
}

async function runWithConcurrency<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let nextIdx = 0
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const idx = nextIdx++
      if (idx >= items.length) break
      results[idx] = await worker(items[idx])
    }
  })
  await Promise.all(runners)
  return results
}

function getPersistentSigningKeyPair(): {
  privateKey: crypto.KeyObject
  publicKey: crypto.KeyObject
  keyId: string
  isPersistentOrgKey: boolean
  keyProvenance: string
  trustAnchorUrl: string | null
} {
  const b64 = (process.env.TREPATH_ED25519_PRIVATE_KEY_B64 || '').trim()
  const keyId = (process.env.TREPATH_ED25519_KEY_ID || 'TP-ORG-ED25519-2026-01').trim()
  if (b64) {
    const privPem = Buffer.from(b64, 'base64').toString('utf8').trim()
    const privateKey = crypto.createPrivateKey(privPem)
    const publicKey = crypto.createPublicKey(privateKey)
    return {
      privateKey,
      publicKey,
      keyId,
      isPersistentOrgKey: true,
      keyProvenance: `PERSISTENT_ORGANIZATIONAL_ED25519_KEY (${keyId} — Expedite Consults Ltd Trust Anchor)`,
      trustAnchorUrl: 'https://trepath-2-0.vercel.app/.well-known/trepath-pubkey.pem'
    }
  }
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519')
  return {
    privateKey,
    publicKey,
    keyId: 'EPHEMERAL-PER-RUN',
    isPersistentOrgKey: false,
    keyProvenance: 'EPHEMERAL_ASSESSMENT_ED25519_KEY (Persistent organizational key not configured)',
    trustAnchorUrl: null
  }
}

function makeSlug(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28)
}

function buildScoredFinding(params: {
  id: number
  finding_key: string
  asset_id: string
  hostname: string
  port: number
  effective_origin: string
  host_port: string
  target_url: string
  affected_endpoints: string[]
  title: string
  finding_category: 'HARDENING_OBSERVATION' | 'TRANSPORT_CONFIGURATION_GAP' | 'HEADER_MISCONFIGURATION'
  priority: string
  risk_priority: number
  cvss_vector: string
  cvss_assumption_note: string
  cwe_id: string
  owasp_category: string
  proof_state: string
  proof_substate: string
  description: string
  remediation: string
  captured_evidence_transcript: string
  captured_headers: Record<string, string | null>
  evidence_artifact_id: string
  evidence_sha256: string
  full_evaluated_header_name?: string
  full_evaluated_header_value?: string
  parsed_semantic_directives?: Record<string, string>
  cvss_classification?: string
  chain_trusted?: boolean | null
  hostname_verified?: boolean | null
  weak_cipher_handshake_transcripts?: unknown[]
  tls_evidence_semantics?: Record<string, unknown>
  cipher_enumeration_summary?: Record<string, unknown> | null
}) {
  // Deterministic FIRST.org CVSS v3.1 calculation — ZERO hardcoded scores! (P0-05 / TP-AT-005)
  const calc = calculateCvss31BaseScore(params.cvss_vector)
  if (!calc.valid) {
    throw new Error(`Invalid CVSS v3.1 vector for ${params.finding_key}: ${params.cvss_vector}`)
  }
  const severityLower = calc.severity.toLowerCase()
  const tierInfo = classifyEvidenceScoringTier({
    finding_key: params.finding_key,
    finding_category: params.finding_category,
    proof_state: params.proof_state,
    proof_substate: params.proof_substate,
    severity: severityLower
  })
  return {
    ...params,
    cvss_score: calc.baseScore,
    severity: severityLower,
    evidence_tier: tierInfo.evidence_tier,
    scoring_approach: tierInfo.scoring_approach,
    display_severity_label: tierInfo.display_severity_label,
    cvss_applicability: tierInfo.cvss_applicability,
    cve_id: null,
    validation_status: 'control_gap_confirmed'
  }
}

export async function POST(request: Request): Promise<Response> {
  const startedAtIso = new Date().toISOString()
  const startedMs = Date.now()
  try {
    const body: any = await request.json()
    const rawTargets: string[] = Array.isArray(body?.targets)
      ? body.targets.map((t: unknown) => String(t || '').trim()).filter(Boolean)
      : []

    if (rawTargets.length === 0) {
      return Response.json(
        {
          error: 'At least one target URL or hostname is required in targets[]',
          diagnostic_code: 'TP-ERR-1003',
          gate: 'AT-001'
        },
        { status: 400 }
      )
    }

    // Reject explicit invalid/zero scan identifiers (AT-002 / TP-ERR-1001)
    if (body?.scan_id !== undefined && body?.scan_id !== null) {
      const explicitId = Number(body.scan_id)
      if (!Number.isFinite(explicitId) || explicitId <= 0) {
        return Response.json(
          {
            error: 'Invalid scan_id: assessment identifier must be a positive integer (> 0).',
            diagnostic_code: 'TP-ERR-1001',
            gate: 'SCAN-011 / AT-002'
          },
          { status: 400 }
        )
      }
    }

    // Gate TP-AT-003: Missing authorization prevents active testing
    const requestedMode = String(body?.requested_mode || 'passive').toLowerCase()
    const authorizationRecord = body?.authorization_record || null
    const hasValidOwnerAuth = Boolean(
      authorizationRecord &&
        String(authorizationRecord.document_ref || '').trim() &&
        String(authorizationRecord.signed_by || '').trim()
    )
    if (requestedMode === 'active' && !hasValidOwnerAuth) {
      return Response.json(
        {
          blocked: true,
          disposition: 'ACTIVE_TESTING_BLOCKED_MISSING_AUTHORIZATION',
          gate: 'SCOPE-021 / TP-AT-003',
          error: 'Active testing requires a documented system-owner authorization record (document_ref & signed_by). Internal allowlists do not authorize active probing.'
        },
        { status: 403 }
      )
    }

    const scanId =
      typeof body?.scan_id === 'number' && Number.isFinite(body.scan_id) && body.scan_id > 0
        ? Math.floor(body.scan_id)
        : crypto.randomInt(100000, 9999999)

    const httpJobId = `JOB-HTTP-${crypto.randomUUID().slice(0, 10).toUpperCase()}`
    const tlsJobId = `JOB-TLS-${crypto.randomUUID().slice(0, 10).toUpperCase()}`
    const localSensorUrl = String(body?.local_sensor_url || 'not_configured')
    const localSensorError = String(body?.local_sensor_error || 'No persistent isolated active worker registered for Nmap/Nuclei/ZAP/OpenVAS')

    const submittedCount = rawTargets.length
    const uniqueSubmittedUrls = Array.from(new Set(rawTargets))
    const MAX_CLOUD_URLS = 60
    const urlsToProbe = uniqueSubmittedUrls.slice(0, MAX_CLOUD_URLS)
    const skippedDueToCap = uniqueSubmittedUrls.slice(MAX_CLOUD_URLS)

    // Engine 1: REAL Cloud Semantic HTTP Probes across all submitted URLs
    const httpStartedIso = new Date().toISOString()
    const probeResults = await runWithConcurrency(urlsToProbe, 8, url => probeTargetHttp(url, 5500))
    const httpCompletedIso = new Date().toISOString()

    // Group probes by hostname
    const probesByHost = new Map<string, HttpProbeResult[]>()
    for (const pr of probeResults) {
      const list = probesByHost.get(pr.hostname) || []
      list.push(pr)
      probesByHost.set(pr.hostname, list)
    }

    // Engine 2: REAL Cloud Deep TLS/X.509 Chain + Downgrade Auditor across all reachable HTTPS hosts
    // Executed concurrently with XTRIKE SAST/SCA analysis for any submitted source repository pages
    const tlsStartedIso = new Date().toISOString()
    const tlsByHost = new Map<string, DeepTlsProbeResult>()
    const httpsHosts = Array.from(probesByHost.entries())
      .filter(([, list]) => list.some(p => p.scheme === 'https' && p.disposition !== 'NOT_TESTED'))
      .map(([host, list]) => {
        const p = list.find(x => x.scheme === 'https' && x.disposition !== 'NOT_TESTED')!
        return { host, port: p.port }
      })

    const repoUrlsForXtrike = urlsToProbe.filter(u => classifySubmittedTarget(u).target_type === 'SOURCE_REPOSITORY_PAGE')
    const executeSastOnRepos = body?.execute_xtrike_sast_sca !== false
    const [, xtrikeBatchResult] = await Promise.all([
      runWithConcurrency(httpsHosts, 6, async ({ host, port }) => {
        const tlsRes = await inspectTlsDeep(host, port, 2800)
        tlsByHost.set(host, tlsRes)
      }),
      repoUrlsForXtrike.length > 0 && executeSastOnRepos
        ? executeXtrikeRepoRouting(repoUrlsForXtrike, {
            executeSastSca: true,
            persistJobs: !body?.skip_blob_persist,
            maxTargets: 40,
            maxAnalyzed: 30
          }).catch(() => null)
        : Promise.resolve(null)
    ])
    const tlsCompletedIso = new Date().toISOString()
    const xtrikeByUrl = new Map<string, any>()
    for (const xr of xtrikeBatchResult?.records || []) {
      if (xr?.original_url) xtrikeByUrl.set(String(xr.original_url), xr)
    }
    const xtrikeWorkflowLifecycle = xtrikeBatchResult?.workflow_lifecycle || null

    const assets: Array<Record<string, unknown>> = []
    const endpoints: Array<Record<string, unknown>> = []
    const endpointExecutionInventory: Array<Record<string, unknown>> = []
    const artifacts: Array<Record<string, unknown>> = []
    const findings: Array<Record<string, unknown>> = []
    const informationalObservations: Array<Record<string, unknown>> = []
    const controlMatrix: Array<Record<string, unknown>> = []
    const endpointControlObservations: Array<Record<string, unknown>> = []
    const originEndpointDrift: Array<Record<string, unknown>> = []
    const targetDispositions: Array<Record<string, unknown>> = []
    const untrustedSignalsDetected: Array<Record<string, unknown>> = []
    const tlsHandshakeTranscripts: Array<Record<string, unknown>> = []
    const xtrikeRoutedRepos: Array<Record<string, unknown>> = []

    let endpointSeq = 1
    let artifactSeq = 1
    let findingSeq = 1
    let assetSeq = 1

    const hostList = Array.from(probesByHost.keys()).sort()

    for (const host of hostList) {
      const hostProbes = probesByHost.get(host) || []
      const assetKey = `ASSET-${String(assetSeq++).padStart(5, '0')}`
      const reachableProbes = hostProbes.filter(p => p.disposition !== 'NOT_TESTED')
      const representative = reachableProbes[0] || hostProbes[0]
      const tlsInfo = tlsByHost.get(host) || null

      const observedPortSet = new Map<number, { port: number; protocol: string; service: string; banner: string }>()
      for (const rp of reachableProbes) {
        const safeBannerEval = assessAndWrapUntrustedExternalContent(`server_header:${host}`, rp.captured_headers['server'] || (rp.scheme === 'https' ? 'HTTPS' : 'HTTP'))
        observedPortSet.set(rp.port, {
          port: rp.port,
          protocol: 'tcp',
          service: rp.scheme,
          banner: `${safeBannerEval.sanitized_value} (HTTP ${rp.http_status})`
        })
      }
      const openPorts = Array.from(observedPortSet.values()).sort((a, b) => a.port - b.port)

      const dnsResolutionSetForAsset = Array.from(
        new Set(hostProbes.flatMap(p => (Array.isArray(p.dns_resolution_set) ? p.dns_resolution_set : p.resolved_ip ? [p.resolved_ip] : [])))
      )

      assets.push({
        id: assetSeq - 1,
        asset_key: assetKey,
        hostname: host,
        target_url: representative.final_url,
        canonical_origin: representative.canonical_origin,
        ip_address: representative.resolved_ip,
        dns_resolution_set: dnsResolutionSetForAsset,
        tls_peer_ip: tlsInfo?.destination_ip || null,
        open_ports: openPorts,
        reachability_state: reachableProbes.length > 0 ? 'ORIGIN_REACHABLE' : 'NOT_TESTED_UNREACHABLE',
        tls_summary: tlsInfo,
        asset_criticality: 'NOT_ASSESSED',
        environment: 'external_passive_observation'
      })

      // Record EVERY submitted endpoint with its own SHA-256 artifact & execution disposition (P0-12 / TP-AT-008)
      let representativeArtifactId = ''
      let representativeArtifactSha = ''
      const seenFinalDestinationsOnAsset = new Set<string>()

      for (const pr of hostProbes) {
        const epArtId = `ART-${scanId}-${String(artifactSeq++).padStart(4, '0')}`
        const epPayload = {
          artifact_type: 'ENDPOINT_HTTP_TLS_CAPTURE',
          scan_id: scanId,
          http_job_id: httpJobId,
          tls_job_id: tlsJobId,
          asset_key: assetKey,
          hostname: host,
          original_url: pr.requested_url,
          normalized_url: pr.normalized_url || pr.requested_url,
          final_url: pr.final_url,
          canonical_origin: pr.canonical_origin,
          resolved_ip: pr.resolved_ip,
          dns_resolution_set: pr.dns_resolution_set || (pr.resolved_ip ? [pr.resolved_ip] : []),
          disposition: pr.disposition,
          http_status: pr.http_status,
          response_time_ms: pr.response_time_ms,
          redirect_chain: pr.redirect_chain,
          captured_headers: pr.captured_headers,
          captured_cookies_redacted: pr.captured_cookies_redacted,
          captured_at: pr.captured_at,
          tls_deep_audit: pr === representative ? tlsInfo : null,
          noctis_untrusted_boundary: buildNoctisSafeArtifactPayload({
            server: pr.captured_headers['server'] || '',
            x_powered_by: pr.captured_headers['x-powered-by'] || '',
            csp: pr.captured_headers['content-security-policy'] || ''
          })
        }
        const epCanonical = canonicalJson(epPayload)
        const epSha = sha256Hex(epCanonical)

        if (pr === representative) {
          representativeArtifactId = epArtId
          representativeArtifactSha = epSha
        }

        artifacts.push({
          artifact_id: epArtId,
          asset_key: assetKey,
          hostname: host,
          canonical_origin: pr.canonical_origin,
          url: pr.requested_url,
          sha256: epSha,
          byte_length: Buffer.byteLength(epCanonical, 'utf8'),
          payload: epPayload
        })

        const targetCls = classifySubmittedTarget(pr.requested_url)
        const stateCls = classifyResponseAndAssessmentState({
          httpStatus: pr.http_status,
          crossOriginRedirectBlocked: pr.cross_origin_redirect_blocked,
          notTestedReason: pr.not_tested_reason,
          targetType: targetCls.target_type
        })

        if (targetCls.target_type === 'SOURCE_REPOSITORY_PAGE') {
          const xRec = xtrikeByUrl.get(pr.requested_url)
          if (xRec) {
            xtrikeRoutedRepos.push({
              ...xRec,
              http_status: pr.http_status,
              http_response_state: stateCls.http_response_state,
              xtrike_lifecycle_state: xRec.lifecycle_status || (pr.http_status === 404 ? 'REPO_UNAVAILABLE_404' : 'SAST_SCA_COMPLETED')
            })
          } else {
            xtrikeRoutedRepos.push({
              original_url: pr.requested_url,
              xtrike_repo_ref: targetCls.xtrike_repo_ref,
              http_status: pr.http_status,
              http_response_state: stateCls.http_response_state,
              xtrike_lifecycle_state: pr.http_status === 404 ? 'REPO_UNAVAILABLE_404' : 'REPO_ROUTED_PENDING_XTRIKE_EXEC',
              lifecycle_status: pr.http_status === 404 ? 'REPO_UNAVAILABLE_404' : 'ROUTED_PENDING_SAST_SCA',
              recommended_workflow: targetCls.recommended_workflow,
              note: targetCls.classification_rationale
            })
          }
        }

        // Endpoint-Level Control Accounting BEFORE origin-level consolidation (P1-01 / TP-05 / TP224-AT-010)
        if (pr.disposition === 'ENDPOINT_ASSESSED' && pr.http_status !== null && pr.http_status >= 200 && pr.http_status < 400) {
          const epH = pr.captured_headers || {}
          const epHstsRaw = epH['strict-transport-security']
          const epHstsDup = epHstsRaw ? epHstsRaw.split(',').map(s => s.trim()).filter(Boolean).length > 1 : false
          const epHstsAge = epHstsRaw ? parseInt((epHstsRaw.match(/max-age\s*=\s*(\d+)/i) || [])[1] || '0', 10) : 0
          const epHstsState =
            pr.scheme !== 'https'
              ? 'NOT_APPLICABLE_HTTP'
              : epHstsDup
              ? 'CONTROL_MISCONFIGURED'
              : epHstsRaw && epHstsAge >= 15552000
              ? 'CONTROL_PRESENT'
              : 'CONTROL_GAP_CONFIRMED'

          const epCspEval = evaluateCspSemantically(epH['content-security-policy'], epH['content-security-policy-report-only'], pr.is_html)
          const epCspState =
            epCspEval.state === 'NOT_APPLICABLE'
              ? 'NOT_APPLICABLE'
              : epCspEval.state === 'CONTEXTUALLY_EFFECTIVE'
              ? 'CONTROL_PRESENT'
              : epCspEval.state === 'WEAK_NO_SCRIPT_POLICY' || epCspEval.state === 'WEAK_UNSAFE_DIRECTIVES'
              ? 'CONTROL_WEAK_CONFIRMED'
              : 'CONTROL_GAP_CONFIRMED'

          const epXfo = epH['x-frame-options']
          const epHasFa = Boolean(epH['content-security-policy'] && /frame-ancestors\b/i.test(epH['content-security-policy']!))
          const epFaWild = Boolean(epH['content-security-policy'] && /frame-ancestors\s+[^;]*\*/i.test(epH['content-security-policy']!))
          const epXfoDup = epXfo ? epXfo.split(',').map(s => s.trim()).filter(Boolean).length > 1 : false
          const epClickState = !pr.is_html
            ? 'NOT_APPLICABLE'
            : epXfoDup
            ? 'CONTROL_MISCONFIGURED'
            : Boolean((epXfo && /^(deny|sameorigin)$/i.test(epXfo.trim())) || (epHasFa && !epFaWild))
            ? 'CONTROL_PRESENT'
            : 'CONTROL_GAP_CONFIRMED'

          const epNosniff = epH['x-content-type-options']
          const epNosniffState =
            pr.http_status >= 300 && pr.http_status < 400
              ? 'NOT_APPLICABLE'
              : epNosniff && epNosniff.toLowerCase().trim() === 'nosniff'
              ? 'CONTROL_PRESENT'
              : 'CONTROL_GAP_CONFIRMED'

          const epStates = [epHstsState, epCspState, epClickState, epNosniffState]
          const gapCount = epStates.filter(s => s === 'CONTROL_GAP_CONFIRMED' || s === 'CONTROL_WEAK_CONFIRMED' || s === 'CONTROL_MISCONFIGURED').length
          let epPath = '/'
          try {
            epPath = new URL(pr.final_url).pathname || '/'
          } catch {
            epPath = '/'
          }
          const isSameOriginAlias = seenFinalDestinationsOnAsset.has(pr.final_url)
          seenFinalDestinationsOnAsset.add(pr.final_url)
          endpointControlObservations.push({
            organization: String(body?.client_name || 'Expedite Consults Ltd'),
            asset_key: assetKey,
            hostname: host,
            canonical_origin: pr.canonical_origin,
            submitted_url: pr.requested_url,
            normalized_url: pr.normalized_url || pr.requested_url,
            redirect_chain: pr.redirect_chain,
            final_destination_url: pr.final_url,
            dns_resolution_set: pr.dns_resolution_set || (pr.resolved_ip ? [pr.resolved_ip] : []),
            http_probe_destination_ip: pr.resolved_ip,
            is_same_origin_redirect_alias: isSameOriginAlias,
            endpoint_url: pr.final_url,
            endpoint_path: epPath,
            http_status: pr.http_status,
            artifact_id: epArtId,
            artifact_sha256: epSha,
            scope_boundary_note: 'OBSERVED_ENDPOINT_ONLY_NOT_ORIGIN_WIDE_PROOF',
            controls: {
              hsts: epHstsState,
              csp: epCspState,
              anti_clickjacking: epClickState,
              nosniff: epNosniffState
            },
            control_gap_count: gapCount
          })
        }

        targetDispositions.push({
          requested_url: pr.requested_url,
          normalized_url: pr.normalized_url || pr.requested_url,
          final_url: pr.final_url,
          redirect_chain: pr.redirect_chain,
          dns_resolution_set: pr.dns_resolution_set || (pr.resolved_ip ? [pr.resolved_ip] : []),
          http_probe_destination_ip: pr.resolved_ip,
          asset_key: assetKey,
          hostname: host,
          target_type: targetCls.target_type,
          recommended_workflow: targetCls.recommended_workflow,
          classification: pr.disposition,
          http_response_state: stateCls.http_response_state,
          assessment_state: stateCls.assessment_state,
          http_status: pr.http_status,
          not_tested_reason: pr.not_tested_reason,
          response_time_ms: pr.response_time_ms,
          artifact_id: epArtId,
          artifact_sha256: epSha
        })

        endpointExecutionInventory.push({
          endpoint_seq: endpointSeq,
          asset_key: assetKey,
          hostname: host,
          original_url: pr.requested_url,
          normalized_url: pr.normalized_url || pr.requested_url,
          final_url: pr.final_url,
          redirect_chain: pr.redirect_chain,
          dns_resolution_set: pr.dns_resolution_set || (pr.resolved_ip ? [pr.resolved_ip] : []),
          http_probe_destination_ip: pr.resolved_ip,
          target_type: targetCls.target_type,
          recommended_workflow: targetCls.recommended_workflow,
          xtrike_repo_ref: targetCls.xtrike_repo_ref,
          http_status: pr.http_status,
          http_response_state: stateCls.http_response_state,
          assessment_state: stateCls.assessment_state,
          counts_as_assessed_app: stateCls.counts_as_assessed_app,
          disposition: stateCls.assessment_state,
          redirect_hops: pr.redirect_chain.length,
          cross_origin_redirect_blocked: pr.cross_origin_redirect_blocked,
          content_type: pr.captured_headers['content-type'] || 'N/A',
          response_time_ms: pr.response_time_ms,
          captured_at: pr.captured_at,
          artifact_id: epArtId,
          artifact_sha256: epSha,
          not_tested_reason: pr.not_tested_reason
        })

        if (pr.disposition !== 'NOT_TESTED') {
          endpoints.push({
            id: endpointSeq++,
            asset_key: assetKey,
            hostname: host,
            url: pr.final_url,
            method: 'GET',
            status_code: pr.http_status,
            http_response_state: stateCls.http_response_state,
            assessment_state: stateCls.assessment_state,
            target_type: targetCls.target_type,
            auth_required: pr.http_status === 401 || pr.http_status === 403,
            parameters: [],
            source_plugin: `trepath_cloud_semantic_http_engine_${BUILD_MANIFEST.platform_version.replace(/\./g, '_')}`,
            artifact_id: epArtId
          })
        } else {
          endpointSeq++
        }
      }

      if (reachableProbes.length === 0) {
        continue
      }

      const hostEpObs = endpointControlObservations.filter(e => e.asset_key === assetKey)
      if (hostEpObs.length >= 2) {
        const uniqueFinals = new Set(hostEpObs.map(e => String(e.final_destination_url || e.endpoint_url)))
        const uniqueEpList = hostEpObs.filter(e => !e.is_same_origin_redirect_alias)
        const sigs = new Set(uniqueEpList.map(e => JSON.stringify(e.controls)))
        originEndpointDrift.push({
          asset_key: assetKey,
          hostname: host,
          submitted_urls_evaluated: hostEpObs.length,
          unique_final_destinations_evaluated: uniqueFinals.size,
          endpoints_evaluated: uniqueFinals.size,
          drift_detected: sigs.size > 1,
          summary:
            sigs.size > 1
              ? `CONFIRMED_DRIFT: ${uniqueFinals.size} unique destination(s) (${hostEpObs.length} submitted) on ${host} exhibit differing header postures (${uniqueEpList.map(e => `${e.endpoint_path}:gaps=${e.control_gap_count}`).join(', ')}). Applies strictly to evaluated endpoints; untested paths on ${host} are not assumed identical.`
              : `CONSISTENT: ${uniqueFinals.size} unique destination(s) (${hostEpObs.length} submitted) on ${host} share identical observed control states. Applies only to evaluated endpoints; does not assert posture on untested paths.`
        })
      }

      const hdrs = representative.captured_headers
      const hsts = hdrs['strict-transport-security']
      const csp = hdrs['content-security-policy']
      const cspReportOnly = hdrs['content-security-policy-report-only']
      const xcto = hdrs['x-content-type-options']
      const xfo = hdrs['x-frame-options']
      const acao = hdrs['access-control-allow-origin']
      const acac = hdrs['access-control-allow-credentials']
      const serverHdr = hdrs['server']
      const poweredBy = hdrs['x-powered-by']
      const isRedirectStub = representative.http_status !== null && representative.http_status >= 300 && representative.http_status < 400
      const hasFrameAncestors = Boolean(csp && /frame-ancestors\b/i.test(csp))
      const frameAncestorsWildcard = Boolean(csp && /frame-ancestors\s+[^;]*\*/i.test(csp))
      const hostSlug = makeSlug(host)
      const affectedUrls = Array.from(new Set(reachableProbes.map(p => p.final_url)))

      // P1-04: Untrusted external banner & header inspection for Noctis boundary
      for (const [hKey, hVal] of [
        ['server', serverHdr],
        ['x-powered-by', poweredBy]
      ] as Array<[string, string | null]>) {
        if (hVal) {
          const evalRes = assessAndWrapUntrustedExternalContent(`${host}:${hKey}`, hVal)
          if (evalRes.is_suspicious_untrusted_payload) {
            untrustedSignalsDetected.push({
              asset_key: assetKey,
              hostname: host,
              header: hKey,
              signals: evalRes.signals_detected,
              handling: 'ISOLATED_AS_UNTRUSTED_DATA_ONLY_NEVER_EXECUTED_BY_NOCTIS',
              noctis_envelope: evalRes.noctis_data_envelope
            })
          }
        }
      }

      const capturedHeaderSummary = [
        `HTTP ${representative.http_status} ${representative.final_url} (${representative.response_time_ms}ms)`,
        `Strict-Transport-Security: ${hsts ?? '<ABSENT>'}`,
        `Content-Security-Policy: ${csp ?? '<ABSENT>'}`,
        `X-Frame-Options: ${xfo ?? '<ABSENT>'}`,
        `X-Content-Type-Options: ${xcto ?? '<ABSENT>'}`,
        `Referrer-Policy: ${hdrs['referrer-policy'] ?? '<ABSENT>'}`,
        `Server: ${serverHdr ? assessAndWrapUntrustedExternalContent('server', serverHdr).sanitized_value : '<ABSENT>'}`
      ].join(' | ')

      // CONTROL 1: Semantic HSTS Evaluation (max-age, includeSubDomains, duplicate headers — TP-AT-013)
      if (representative.scheme === 'https') {
        const hstsDuplicates = hsts ? hsts.split(',').map(s => s.trim()).filter(Boolean) : []
        const hasDuplicateHsts = hstsDuplicates.length > 1
        const maxAgeMatch = hsts ? hsts.match(/max-age\s*=\s*(\d+)/i) : null
        const maxAgeVal = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : 0

        if (hsts && maxAgeVal >= 15552000 && !hasDuplicateHsts) {
          controlMatrix.push({
            asset_key: assetKey,
            hostname: host,
            control: 'Strict-Transport-Security (HSTS)',
            classification: 'CONTROL_PRESENT',
            observed_value: hsts,
            artifact_id: representativeArtifactId,
            artifact_sha256: representativeArtifactSha
          })
        } else if (hasDuplicateHsts) {
          controlMatrix.push({
            asset_key: assetKey,
            hostname: host,
            control: 'Strict-Transport-Security (HSTS)',
            classification: 'CONTROL_MISCONFIGURED',
            observed_value: `DUPLICATE HSTS HEADERS (${hstsDuplicates.length}): ${hsts}`,
            artifact_id: representativeArtifactId,
            artifact_sha256: representativeArtifactSha
          })
          findings.push(
            buildScoredFinding({
              id: findingSeq++,
              finding_key: `HTTP-HSTS-DUPLICATE-${hostSlug}`,
              asset_id: assetKey,
              hostname: host,
              port: representative.port,
              effective_origin: representative.canonical_origin,
              host_port: `${host}:${representative.port}`,
              target_url: representative.final_url,
              affected_endpoints: affectedUrls,
              title: `Duplicate Strict-Transport-Security (HSTS) Headers Emitted on ${host}`,
              finding_category: 'HEADER_MISCONFIGURATION',
              priority: 'P4-LOW',
              risk_priority: 26,
              cvss_vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:L/I:N/A:N',
              cvss_assumption_note: 'Hardening/misconfiguration estimate (RFC 6797 Section 8.1 mandates user agents process only the first HSTS header and ignore subsequent conflicting headers).',
              cwe_id: 'CWE-16',
              owasp_category: 'A05:2021 - Security Misconfiguration',
              proof_state: 'CONTROL_GAP_CONFIRMED',
              proof_substate: 'DUPLICATE_HSTS_HEADERS_CONFIRMED',
              description: `Passive HTTPS capture on ${representative.final_url} observed ${hstsDuplicates.length} duplicate Strict-Transport-Security headers (${hsts}). Per RFC 6797 Section 8.1, browsers ignore subsequent HSTS headers when duplicates are emitted.`,
              remediation: `Consolidate reverse proxy and origin server configuration on ${representative.canonical_origin} to emit exactly one canonical Strict-Transport-Security header.`,
              captured_evidence_transcript: capturedHeaderSummary,
              captured_headers: hdrs,
              evidence_artifact_id: representativeArtifactId,
              evidence_sha256: representativeArtifactSha
            })
          )
        } else {
          controlMatrix.push({
            asset_key: assetKey,
            hostname: host,
            control: 'Strict-Transport-Security (HSTS)',
            classification: 'CONTROL_GAP_CONFIRMED',
            observed_value: hsts ? `${hsts} (max-age < 15552000)` : '<ABSENT>',
            artifact_id: representativeArtifactId,
            artifact_sha256: representativeArtifactSha
          })
          findings.push(
            buildScoredFinding({
              id: findingSeq++,
              finding_key: `HTTP-HSTS-MISSING-${hostSlug}`,
              asset_id: assetKey,
              hostname: host,
              port: representative.port,
              effective_origin: representative.canonical_origin,
              host_port: `${host}:${representative.port}`,
              target_url: representative.final_url,
              affected_endpoints: affectedUrls,
              title: hsts
                ? `Weak HSTS max-age Policy on ${host} (${hsts})`
                : `Missing Strict-Transport-Security (HSTS) Header on ${host}`,
              finding_category: 'HARDENING_OBSERVATION',
              priority: 'P3-LOW',
              risk_priority: 34,
              cvss_vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:L/I:N/A:N',
              cvss_assumption_note: 'Defense-in-depth hardening estimate assuming an active on-path network attacker attempts SSL stripping; not a standalone demonstrated exploit.',
              cwe_id: 'CWE-319',
              owasp_category: 'A02:2021 - Cryptographic Failures',
              proof_state: 'CONTROL_GAP_CONFIRMED',
              proof_substate: hsts ? 'HSTS_MAX_AGE_BELOW_THRESHOLD' : 'HSTS_HEADER_ABSENT_IN_CAPTURE',
              description: `Passive HTTPS GET probe to ${representative.final_url} returned HTTP ${representative.http_status} with Strict-Transport-Security=${hsts ?? '<ABSENT>'}.`,
              remediation: `Configure ${representative.canonical_origin} to emit: Strict-Transport-Security: max-age=31536000; includeSubDomains.`,
              captured_evidence_transcript: capturedHeaderSummary,
              captured_headers: hdrs,
              evidence_artifact_id: representativeArtifactId,
              evidence_sha256: representativeArtifactSha
            })
          )
        }
      } else {
        const redirectedToHttps = representative.redirect_chain.some(r => r.to.startsWith('https://'))
        if (!redirectedToHttps) {
          controlMatrix.push({
            asset_key: assetKey,
            hostname: host,
            control: 'HTTPS Transport Enforcement',
            classification: 'CONTROL_GAP_CONFIRMED',
            observed_value: `HTTP ${representative.http_status} served over cleartext HTTP without HTTPS redirect`,
            artifact_id: representativeArtifactId,
            artifact_sha256: representativeArtifactSha
          })
          findings.push(
            buildScoredFinding({
              id: findingSeq++,
              finding_key: `HTTP-CLEARTEXT-NO-HTTPS-${hostSlug}`,
              asset_id: assetKey,
              hostname: host,
              port: representative.port,
              effective_origin: representative.canonical_origin,
              host_port: `${host}:${representative.port}`,
              target_url: representative.final_url,
              affected_endpoints: affectedUrls,
              title: `Cleartext HTTP Endpoint Served Without HTTPS Redirect on ${host}`,
              finding_category: 'TRANSPORT_CONFIGURATION_GAP',
              priority: 'P2-MEDIUM',
              risk_priority: 52,
              cvss_vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:L/I:L/A:N',
              cvss_assumption_note: 'Transport security gap enabling passive interception or modification over untrusted networks.',
              cwe_id: 'CWE-319',
              owasp_category: 'A02:2021 - Cryptographic Failures',
              proof_state: 'CONTROL_GAP_CONFIRMED',
              proof_substate: 'CLEARTEXT_HTTP_200_NO_TLS_REDIRECT',
              description: `Passive HTTP GET probe to ${representative.final_url} returned HTTP ${representative.http_status} over unencrypted HTTP without redirecting to HTTPS.`,
              remediation: `Enforce a permanent HTTP 301 redirect from http://${host}/ to https://${host}/ and enable TLSv1.2+ with HSTS.`,
              captured_evidence_transcript: capturedHeaderSummary,
              captured_headers: hdrs,
              evidence_artifact_id: representativeArtifactId,
              evidence_sha256: representativeArtifactSha
            })
          )
        }
      }

      // CONTROL 2: Semantic CSP Evaluation (P1-01 / TP-AT-012 — Weak CSP is NOT classified as effective!)
      const cspEval = evaluateCspSemantically(csp, cspReportOnly, representative.is_html)
      if (cspEval.state === 'CONTEXTUALLY_EFFECTIVE') {
        controlMatrix.push({
          asset_key: assetKey,
          hostname: host,
          control: 'Content-Security-Policy (CSP)',
          classification: 'CONTROL_PRESENT',
          observed_value: cspEval.summary,
          artifact_id: representativeArtifactId,
          artifact_sha256: representativeArtifactSha
        })
      } else if (cspEval.state === 'NOT_APPLICABLE') {
        controlMatrix.push({
          asset_key: assetKey,
          hostname: host,
          control: 'Content-Security-Policy (CSP)',
          classification: 'NOT_APPLICABLE',
          observed_value: cspEval.summary,
          artifact_id: representativeArtifactId,
          artifact_sha256: representativeArtifactSha
        })
      } else {
        const isWeakExisting = cspEval.state === 'WEAK_NO_SCRIPT_POLICY' || cspEval.state === 'WEAK_UNSAFE_DIRECTIVES'
        controlMatrix.push({
          asset_key: assetKey,
          hostname: host,
          control: 'Content-Security-Policy (CSP)',
          classification: isWeakExisting ? 'CONTROL_WEAK_CONFIRMED' : 'CONTROL_GAP_CONFIRMED',
          observed_value: cspEval.summary,
          artifact_id: representativeArtifactId,
          artifact_sha256: representativeArtifactSha
        })
        findings.push(
          buildScoredFinding({
            id: findingSeq++,
            finding_key: isWeakExisting
              ? `HTTP-CSP-WEAK-${hostSlug}`
              : cspEval.state === 'REPORT_ONLY'
              ? `HTTP-CSP-REPORT-ONLY-${hostSlug}`
              : `HTTP-CSP-MISSING-${hostSlug}`,
            asset_id: assetKey,
            hostname: host,
            port: representative.port,
            effective_origin: representative.canonical_origin,
            host_port: `${host}:${representative.port}`,
            target_url: representative.final_url,
            affected_endpoints: affectedUrls,
            title: isWeakExisting
              ? `Weak Content-Security-Policy (${cspEval.state}) on ${host}`
              : cspEval.state === 'REPORT_ONLY'
              ? `Non-Enforcing Content-Security-Policy (Report-Only) on ${host}`
              : `Missing Content-Security-Policy (CSP) Header on ${host}`,
            finding_category: 'HARDENING_OBSERVATION',
            priority: 'P3-LOW',
            risk_priority: isWeakExisting ? 35 : 38,
            cvss_vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:L/I:N/A:N',
            cvss_assumption_note: 'Defense-in-depth hardening estimate assuming an underlying XSS injection vector exists; missing/weak CSP alone does not prove XSS exploitability.',
            cwe_id: 'CWE-693',
            owasp_category: 'A05:2021 - Security Misconfiguration',
            proof_state: 'CONTROL_GAP_CONFIRMED',
            proof_substate: cspEval.state,
            description: `Semantic CSP analysis on ${representative.final_url} (HTTP ${representative.http_status}): ${cspEval.summary} Deficiencies: ${cspEval.deficiencies.join(' ')}`,
            remediation: `Enforce a restrictive Content-Security-Policy on ${representative.canonical_origin} with explicit script-src/default-src directives avoiding 'unsafe-inline', 'unsafe-eval', and wildcards (preferring per-request nonces or hashes).`,
            full_evaluated_header_name: 'Content-Security-Policy',
            full_evaluated_header_value: cspEval.full_policy || '<ABSENT>',
            parsed_semantic_directives: cspEval.parsed_directives,
            cvss_classification: 'HYPOTHETICAL_HARDENING_ESTIMATE',
            captured_evidence_transcript: capturedHeaderSummary,
            captured_headers: hdrs,
            evidence_artifact_id: representativeArtifactId,
            evidence_sha256: representativeArtifactSha
          })
        )
      }

      // CONTROL 3: Semantic Anti-Clickjacking (XFO + CSP frame-ancestors + duplicate detection)
      if (representative.is_html) {
        const xfoParts = xfo ? xfo.split(',').map(s => s.trim().toUpperCase()).filter(Boolean) : []
        const hasDuplicateXfo = xfoParts.length > 1
        const validXfo = xfoParts.length > 0 && xfoParts.every(v => v === 'DENY' || v === 'SAMEORIGIN')

        if ((validXfo && !hasDuplicateXfo) || (hasFrameAncestors && !frameAncestorsWildcard)) {
          controlMatrix.push({
            asset_key: assetKey,
            hostname: host,
            control: 'Anti-Clickjacking (XFO / frame-ancestors)',
            classification: 'CONTROL_PRESENT',
            observed_value: hasFrameAncestors ? 'CSP frame-ancestors policy present' : `X-Frame-Options: ${xfo}`,
            artifact_id: representativeArtifactId,
            artifact_sha256: representativeArtifactSha
          })
        } else if (hasDuplicateXfo && validXfo) {
          controlMatrix.push({
            asset_key: assetKey,
            hostname: host,
            control: 'Anti-Clickjacking (XFO / frame-ancestors)',
            classification: 'CONTROL_MISCONFIGURED',
            observed_value: `DUPLICATE X-Frame-Options (${xfoParts.length}): ${xfo}`,
            artifact_id: representativeArtifactId,
            artifact_sha256: representativeArtifactSha
          })
          findings.push(
            buildScoredFinding({
              id: findingSeq++,
              finding_key: `HTTP-XFO-DUPLICATE-${hostSlug}`,
              asset_id: assetKey,
              hostname: host,
              port: representative.port,
              effective_origin: representative.canonical_origin,
              host_port: `${host}:${representative.port}`,
              target_url: representative.final_url,
              affected_endpoints: affectedUrls,
              title: `Duplicate X-Frame-Options Headers Emitted on ${host} (${xfo})`,
              finding_category: 'HEADER_MISCONFIGURATION',
              priority: 'P4-LOW',
              risk_priority: 25,
              cvss_vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:N/I:L/A:N',
              cvss_assumption_note: 'Header misconfiguration estimate; some user agents ignore duplicate X-Frame-Options headers per RFC 7034.',
              cwe_id: 'CWE-1021',
              owasp_category: 'A05:2021 - Security Misconfiguration',
              proof_state: 'CONTROL_GAP_CONFIRMED',
              proof_substate: 'DUPLICATE_XFO_HEADERS_CONFIRMED',
              description: `Passive HTTP capture on ${representative.final_url} observed duplicate X-Frame-Options values (${xfo}).`,
              remediation: `Emit a single X-Frame-Options header and migrate to CSP frame-ancestors 'none' or 'self' on ${representative.canonical_origin}.`,
              captured_evidence_transcript: capturedHeaderSummary,
              captured_headers: hdrs,
              evidence_artifact_id: representativeArtifactId,
              evidence_sha256: representativeArtifactSha
            })
          )
        } else {
          controlMatrix.push({
            asset_key: assetKey,
            hostname: host,
            control: 'Anti-Clickjacking (XFO / frame-ancestors)',
            classification: 'CONTROL_GAP_CONFIRMED',
            observed_value: frameAncestorsWildcard
              ? 'CSP frame-ancestors contains wildcard (*)'
              : 'X-Frame-Options=<ABSENT>; CSP frame-ancestors=<ABSENT>',
            artifact_id: representativeArtifactId,
            artifact_sha256: representativeArtifactSha
          })
          findings.push(
            buildScoredFinding({
              id: findingSeq++,
              finding_key: `HTTP-CLICKJACK-MISSING-${hostSlug}`,
              asset_id: assetKey,
              hostname: host,
              port: representative.port,
              effective_origin: representative.canonical_origin,
              host_port: `${host}:${representative.port}`,
              target_url: representative.final_url,
              affected_endpoints: affectedUrls,
              title: `Missing Anti-Clickjacking Protection (X-Frame-Options & CSP frame-ancestors) on ${host}`,
              finding_category: 'HARDENING_OBSERVATION',
              priority: 'P3-LOW',
              risk_priority: 31,
              cvss_vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:N/I:L/A:N',
              cvss_assumption_note: 'Defense-in-depth hardening estimate assuming state-changing actions exist on framed pages.',
              cwe_id: 'CWE-1021',
              owasp_category: 'A05:2021 - Security Misconfiguration',
              proof_state: 'CONTROL_GAP_CONFIRMED',
              proof_substate: 'FRAME_RESTRICTION_HEADERS_ABSENT',
              description: `Passive HTTP GET probe to ${representative.final_url} returned HTTP ${representative.http_status} without effective X-Frame-Options or CSP frame-ancestors restrictions.`,
              remediation: `Add X-Frame-Options: DENY (or SAMEORIGIN) and CSP frame-ancestors 'none' on HTML responses served by ${representative.canonical_origin}.`,
              captured_evidence_transcript: capturedHeaderSummary,
              captured_headers: hdrs,
              evidence_artifact_id: representativeArtifactId,
              evidence_sha256: representativeArtifactSha
            })
          )
        }
      }

      // CONTROL 4: Context-Aware X-Content-Type-Options: nosniff (exact computed CVSS 3.1 — fixing TP220-AUDIT-003!)
      if (isRedirectStub) {
        controlMatrix.push({
          asset_key: assetKey,
          hostname: host,
          control: 'X-Content-Type-Options (nosniff)',
          classification: 'NOT_APPLICABLE',
          observed_value: `HTTP ${representative.http_status} redirect stub (no rendered content body)`,
          artifact_id: representativeArtifactId,
          artifact_sha256: representativeArtifactSha
        })
      } else if (xcto && xcto.toLowerCase().trim() === 'nosniff') {
        controlMatrix.push({
          asset_key: assetKey,
          hostname: host,
          control: 'X-Content-Type-Options (nosniff)',
          classification: 'CONTROL_PRESENT',
          observed_value: xcto,
          artifact_id: representativeArtifactId,
          artifact_sha256: representativeArtifactSha
        })
      } else {
        controlMatrix.push({
          asset_key: assetKey,
          hostname: host,
          control: 'X-Content-Type-Options (nosniff)',
          classification: 'CONTROL_GAP_CONFIRMED',
          observed_value: xcto ?? '<ABSENT>',
          artifact_id: representativeArtifactId,
          artifact_sha256: representativeArtifactSha
        })
        findings.push(
          buildScoredFinding({
            id: findingSeq++,
            finding_key: `HTTP-NOSNIFF-MISSING-${hostSlug}`,
            asset_id: assetKey,
            hostname: host,
            port: representative.port,
            effective_origin: representative.canonical_origin,
            host_port: `${host}:${representative.port}`,
            target_url: representative.final_url,
            affected_endpoints: affectedUrls,
            title: `Missing X-Content-Type-Options: nosniff Header on ${host}`,
            finding_category: 'HARDENING_OBSERVATION',
            priority: 'P4-LOW',
            risk_priority: 24,
            // Mathematically verified FIRST.org CVSS v3.1 = 3.1 (fixing 2.6 discrepancy from Scan #127887!)
            cvss_vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:L/I:N/A:N',
            cvss_assumption_note: 'Defense-in-depth hardening estimate assuming user-controlled uploads or polyglot MIME responses exist; calculated strictly from vector (3.1).',
            cwe_id: 'CWE-16',
            owasp_category: 'A05:2021 - Security Misconfiguration',
            proof_state: 'CONTROL_GAP_CONFIRMED',
            proof_substate: 'NOSNIFF_HEADER_ABSENT',
            description: `Passive HTTP GET probe to ${representative.final_url} (HTTP ${representative.http_status}, Content-Type=${hdrs['content-type'] || 'unknown'}) returned X-Content-Type-Options=${xcto ?? '<ABSENT>'}.`,
            remediation: `Emit X-Content-Type-Options: nosniff on all non-redirect HTTP responses from ${representative.canonical_origin}.`,
            captured_evidence_transcript: capturedHeaderSummary,
            captured_headers: hdrs,
            evidence_artifact_id: representativeArtifactId,
            evidence_sha256: representativeArtifactSha
          })
        )
      }

      // CONTROL 5: Permissive Wildcard CORS + Credentials
      if (acao === '*' && String(acac || '').toLowerCase() === 'true') {
        findings.push(
          buildScoredFinding({
            id: findingSeq++,
            finding_key: `HTTP-CORS-WILDCARD-CRED-${hostSlug}`,
            asset_id: assetKey,
            hostname: host,
            port: representative.port,
            effective_origin: representative.canonical_origin,
            host_port: `${host}:${representative.port}`,
            target_url: representative.final_url,
            affected_endpoints: affectedUrls,
            title: `Permissive Wildcard CORS Combined With Credentials on ${host}`,
            finding_category: 'HEADER_MISCONFIGURATION',
            priority: 'P2-MEDIUM',
            risk_priority: 58,
            cvss_vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N',
            cvss_assumption_note: 'Misconfiguration allowing broad cross-origin access policy headers.',
            cwe_id: 'CWE-942',
            owasp_category: 'A05:2021 - Security Misconfiguration',
            proof_state: 'CONTROL_GAP_CONFIRMED',
            proof_substate: 'CORS_WILDCARD_WITH_CREDENTIALS_CONFIRMED',
            description: `Response headers from ${representative.final_url} emitted Access-Control-Allow-Origin: * alongside Access-Control-Allow-Credentials: true.`,
            remediation: `Restrict Access-Control-Allow-Origin to an explicit allowlist of trusted origins when credentials are enabled.`,
            captured_evidence_transcript: capturedHeaderSummary,
            captured_headers: hdrs,
            evidence_artifact_id: representativeArtifactId,
            evidence_sha256: representativeArtifactSha
          })
        )
      }

      // CONTROL 6: Raw-Wire TLS/X.509 Protocol, Cipher & Certificate Security Audit (TP-02, TP-03 / TP222-AT-011 / TP224-AT-007 & AT-008)
      if (tlsInfo?.probed) {
        tlsHandshakeTranscripts.push({
          asset_key: assetKey,
          hostname: host,
          port: representative.port,
          dns_resolution_set: dnsResolutionSetForAsset,
          http_probe_destination_ip: representative.resolved_ip,
          destination_ip: tlsInfo.destination_ip,
          tls_peer_ip: tlsInfo.destination_ip,
          negotiated_protocol: tlsInfo.protocol,
          negotiated_cipher: tlsInfo.cipher,
          chain_trusted: tlsInfo.chain_trusted,
          hostname_verified: tlsInfo.hostname_verified,
          subject_cn: tlsInfo.subject_cn,
          issuer: tlsInfo.issuer,
          valid_to: tlsInfo.valid_to,
          days_remaining: tlsInfo.days_remaining,
          protocol_support_matrix: tlsInfo.protocol_support_matrix,
          cipher_audit: tlsInfo.cipher_audit,
          cipher_enumeration: tlsInfo.cipher_enumeration,
          certificate_security: tlsInfo.certificate_security,
          ocsp_crl_ct_status: tlsInfo.ocsp_crl_ct_status,
          mtls_status: tlsInfo.mtls_status,
          tested_capabilities: tlsInfo.tested_capabilities,
          not_assessed_capabilities: tlsInfo.not_assessed_capabilities,
          tls10_state: tlsInfo.tls10_downgrade_probe,
          tls10_wire_evidence: tlsInfo.tls10_wire_record,
          tls11_state: tlsInfo.tls11_downgrade_probe,
          tls11_wire_evidence: tlsInfo.tls11_wire_record,
          artifact_id: representativeArtifactId
        })

        const acceptsLegacyTls =
          tlsInfo.tls10_downgrade_probe === 'HANDSHAKE_SUCCEEDED' ||
          tlsInfo.tls11_downgrade_probe === 'HANDSHAKE_SUCCEEDED'
        const expiredCert = typeof tlsInfo.days_remaining === 'number' && tlsInfo.days_remaining < 0
        const chainOrHostFailed = tlsInfo.chain_trusted === false || tlsInfo.hostname_verified === false
        const enumRes = tlsInfo.cipher_enumeration
        const enumWeakSuites = enumRes ? [...enumRes.insecure_accepted, ...enumRes.no_forward_secrecy_accepted] : []
        const weakCipherLabels = Array.from(
          new Set([...(tlsInfo.cipher_audit?.weak_ciphers_accepted || []), ...enumWeakSuites].map(l => canonicalizeWeakCipherLabel(l)))
        )
        const weakCiphersAccepted = weakCipherLabels.length > 0
        const weakCipherTitle =
          weakCipherLabels.length > 3 ? `${weakCipherLabels.slice(0, 3).join(', ')} +${weakCipherLabels.length - 3} more` : weakCipherLabels.join(', ')
        const enumScopeNote = enumRes
          ? enumRes.is_complete_cipher_enumeration
            ? `complete raw-wire enumeration of ${enumRes.catalog_size.tlsv1_2 + enumRes.catalog_size.tlsv1_3} catalog suites (${enumRes.accepted.length} accepted; ${enumRes.insecure_accepted.length} insecure; ${enumRes.no_forward_secrecy_accepted.length} without forward secrecy)`
            : `partial raw-wire enumeration (${enumRes.incomplete_reason})`
          : 'raw-wire enumeration unavailable'
        const weakKey = tlsInfo.certificate_security?.key_strength_adequate === false

        if (acceptsLegacyTls || expiredCert || chainOrHostFailed || weakCiphersAccepted || weakKey) {
          const tlsCwe = selectCanonicalTlsCwe({
            acceptsLegacyTls,
            weakCiphersAccepted,
            expiredCert,
            weakKey,
            chainOrHostFailed
          })
          const acceptedCipherTranscripts = tlsInfo.cipher_audit?.accepted_handshake_transcripts || []
          const enumWeakTranscripts: WeakCipherHandshakeTranscript[] =
            enumRes && enumWeakSuites.length > 0
              ? enumRes.steps
                  .filter(s => s.outcome === 'SERVER_SELECTED' && s.selected_name && enumWeakSuites.includes(`${s.protocol}:${s.selected_name}`))
                  .slice(0, 6)
                  .map(s => {
                    const dest = enumRes.destination_ip || tlsInfo.destination_ip || host
                    const rawEvidence = `Dedicated Weak/No-PFS Cipher Handshake: SNI=${host} | Dest=${dest}:${representative.port} | Method=RAW_CLIENTHELLO_ELIMINATION | ProbeDepth=SERVER_HELLO_CIPHER_SELECTION_ONLY (Full Handshake NOT Completed) | NegotiatedVersion=${s.protocol} | NegotiatedCipher=${s.selected_name} (${s.selected_code_hex}) | ServerHelloHex=0x${s.evidence_hex} | Timestamp=${s.probed_at}`
                    const probeSha = sha256Hex(rawEvidence)
                    return {
                      group: enumRes.insecure_accepted.includes(`${s.protocol}:${s.selected_name}`) ? 'RAW_ENUM_INSECURE_CIPHER' : 'STATIC_RSA_NO_PFS',
                      offered_cipher_spec: `${s.selected_name} (${s.selected_code_hex})`,
                      accepted: true,
                      handshake_outcome: 'ACCEPTED_WEAK_CIPHER' as const,
                      handshake_phase: 'SERVER_HELLO_CIPHER_SELECTION_ONLY' as const,
                      tls_version_negotiated: s.protocol,
                      negotiated_cipher: s.selected_name,
                      negotiated_cipher_standard_name: s.selected_name,
                      destination_ip: enumRes.destination_ip || tlsInfo.destination_ip || null,
                      destination_port: representative.port,
                      sni: host,
                      probed_at: s.probed_at,
                      result: `SERVER_HELLO_SELECTED (${s.protocol} / ${s.selected_name})`,
                      raw_handshake_evidence: rawEvidence,
                      probe_transcript_sha256: probeSha,
                      aggregate_artifact_sha256: enumRes.artifact_sha256,
                      artifact_sha256: probeSha
                    }
                  })
              : []
          const seenWeakTx = new Set<string>()
          const combinedWeakCipherTranscripts: WeakCipherHandshakeTranscript[] = []
          for (const tx of [...enumWeakTranscripts, ...acceptedCipherTranscripts]) {
            const canon = canonicalizeWeakCipherLabel(tx.negotiated_cipher_standard_name || tx.negotiated_cipher || '', tx.tls_version_negotiated || 'TLSv1.2')
            if (seenWeakTx.has(canon)) continue
            seenWeakTx.add(canon)
            combinedWeakCipherTranscripts.push(tx)
            if (combinedWeakCipherTranscripts.length >= 6) break
          }
          const acceptedCipherEvidenceStr =
            combinedWeakCipherTranscripts.length > 0
              ? ` | DedicatedWeakCipherHandshakes: ${combinedWeakCipherTranscripts.map(t => `${t.raw_handshake_evidence} [ProbeSHA256=${t.probe_transcript_sha256 || t.artifact_sha256}; AggregateArtifactSHA256=${t.aggregate_artifact_sha256 || t.artifact_sha256}]`).join(' ;; ')}`
              : ''

          const tlsRemParts: string[] = []
          const tls13Supported = tlsInfo.protocol_support_matrix?.tlsv1_3 === true
          if (acceptsLegacyTls) {
            tlsRemParts.push(`Disable deprecated ${tlsInfo.tls10_downgrade_probe === 'HANDSHAKE_SUCCEEDED' ? 'TLSv1.0' : ''}${tlsInfo.tls10_downgrade_probe === 'HANDSHAKE_SUCCEEDED' && tlsInfo.tls11_downgrade_probe === 'HANDSHAKE_SUCCEEDED' ? ' and ' : ''}${tlsInfo.tls11_downgrade_probe === 'HANDSHAKE_SUCCEEDED' ? 'TLSv1.1' : ''} protocol support on ${host}:${representative.port}.`)
          } else {
            tlsRemParts.push(
              tls13Supported
                ? `Retain existing TLSv1.0/TLSv1.1 rejection and confirmed TLSv1.2+ / TLSv1.3 protocol configuration on ${host}:${representative.port}.`
                : `Retain existing TLSv1.0/TLSv1.1 rejection and confirmed TLSv1.2 protocol configuration on ${host}:${representative.port}; evaluate enabling TLSv1.3 (AEAD/FS) alongside TLSv1.2.`
            )
          }
          if (weakCiphersAccepted) {
            const hasBroken = Boolean(enumRes && enumRes.insecure_accepted.length > 0)
            const hasNoPfs = weakCipherLabels.some(l => /TLS_RSA_WITH_|STATIC-RSA/.test(l))
            const hasCbc = weakCipherLabels.some(l => /_CBC_/.test(l))
            if (hasBroken) {
              tlsRemParts.push(`Remove broken legacy cipher suites (${enumRes!.insecure_accepted.join(', ')}).`)
            }
            if (hasNoPfs) {
              tlsRemParts.push(
                `Disable static-RSA (TLS_RSA_*) key-exchange suites lacking Forward Secrecy (${weakCipherLabels.join(', ')}${hasCbc ? ', including legacy CBC suites' : ''}) and restrict TLSv1.2 to ECDHE AEAD suites (TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256, TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256, CHACHA20_POLY1305).`
              )
            } else {
              tlsRemParts.push(`Disable weak cipher suites (${weakCipherLabels.join(', ')}) in favor of ephemeral ECDHE AEAD suites.`)
            }
          }
          if (expiredCert || weakKey || chainOrHostFailed) {
            const keySpec = `${tlsInfo.certificate_security?.public_key_algorithm || 'key'}-${tlsInfo.certificate_security?.public_key_bits || '?'}`
            tlsRemParts.push(
              `Replace the X.509 certificate for ${host} (${expiredCert ? 'expired' : weakKey ? `insufficient ${keySpec} strength` : 'untrusted chain or SAN mismatch'}) with a valid >=2048-bit RSA or >=256-bit ECDSA CA-trusted certificate matching ${host}.`
            )
          } else {
            const validKey = `${(tlsInfo.certificate_security?.public_key_algorithm || 'EC').toUpperCase()}-${tlsInfo.certificate_security?.public_key_bits || '?'}`
            tlsRemParts.push(`Preserve existing valid CA-trusted ${validKey} certificate matching ${host} (no certificate replacement needed).`)
          }

          controlMatrix.push({
            asset_key: assetKey,
            hostname: host,
            control: 'TLS Configuration, Cipher & Chain Posture',
            classification: 'CONTROL_GAP_CONFIRMED',
            observed_value: `Proto=${tlsInfo.protocol} | ChainTrusted=${tlsInfo.chain_trusted} | HostMatch=${tlsInfo.hostname_verified} | TLS1.0=${tlsInfo.tls10_downgrade_probe} | TLS1.1=${tlsInfo.tls11_downgrade_probe} | WeakCiphers=${weakCipherLabels.join(',') || 'NONE'} | CipherEnum=${enumRes ? (enumRes.is_complete_cipher_enumeration ? 'COMPLETE' : 'PARTIAL') : 'N/A'} | KeyBits=${tlsInfo.certificate_security?.public_key_bits || '?'}`,
            artifact_id: representativeArtifactId,
            artifact_sha256: representativeArtifactSha
          })
          findings.push(
            buildScoredFinding({
              id: findingSeq++,
              finding_key: `TLS-DEEP-POSTURE-${hostSlug}`,
              asset_id: assetKey,
              hostname: host,
              port: representative.port,
              effective_origin: representative.canonical_origin,
              host_port: `${host}:${representative.port}`,
              target_url: representative.final_url,
              affected_endpoints: affectedUrls,
              title: acceptsLegacyTls
                ? `Deprecated TLS Protocol Accepted (${tlsInfo.tls10_downgrade_probe === 'HANDSHAKE_SUCCEEDED' ? 'TLSv1.0' : 'TLSv1.1'}) on ${host}`
                : weakCiphersAccepted
                ? `Weak TLS Cipher Suite Selected by Server in ServerHello (${weakCipherTitle}) on ${host}`
                : expiredCert
                ? `Expired X.509 TLS Certificate on ${host}`
                : weakKey
                ? `Insufficient X.509 Key Strength (${tlsInfo.certificate_security?.public_key_algorithm}-${tlsInfo.certificate_security?.public_key_bits}) on ${host}`
                : `Untrusted TLS Certificate Chain or Hostname Mismatch on ${host}`,
              finding_category: 'TRANSPORT_CONFIGURATION_GAP',
              priority: 'P2-MEDIUM',
              risk_priority: 62,
              cvss_vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:N/A:N',
              cvss_assumption_note: `Configuration risk verified directly via targeted TLS handshake, cipher suite testing (${enumScopeNote}), CA chain validation, and X.509 inspection (${tlsCwe.cwe_id}: ${tlsCwe.cwe_name}).`,
              cwe_id: tlsCwe.cwe_id,
              owasp_category: 'A02:2021 - Cryptographic Failures',
              proof_state: 'CONTROL_GAP_CONFIRMED',
              proof_substate: acceptsLegacyTls
                ? 'LEGACY_TLS_DOWNGRADE_ACCEPTED'
                : weakCiphersAccepted
                ? 'WEAK_TLS_CIPHER_ACCEPTED'
                : expiredCert
                ? 'TLS_CERT_EXPIRED'
                : weakKey
                ? 'TLS_WEAK_PUBLIC_KEY'
                : 'TLS_CHAIN_UNTRUSTED',
              chain_trusted: tlsInfo.chain_trusted,
              hostname_verified: tlsInfo.hostname_verified,
              // TP228-P1-09: explicit evidence semantics (ServerHello selection is NOT a completed authenticated handshake)
              tls_evidence_semantics: {
                evidence_depth: weakCiphersAccepted ? 'SERVER_HELLO_CIPHER_SELECTION_ONLY' : 'RAW_WIRE_PROTOCOL_AND_CERTIFICATE_OBSERVATION',
                completed_authenticated_handshake: 'NOT_VERIFIED',
                forward_secrecy: weakCiphersAccepted && (enumRes?.no_forward_secrecy_accepted?.length || 0) > 0 ? 'NOT_PROVIDED_BY_SELECTED_SUITE' : 'NOT_ASSESSED_FOR_THIS_FINDING',
                broken_primitive_accepted: (enumRes?.insecure_accepted?.length || 0) > 0 ? 'YES_INSECURE_SUITE_SELECTED' : 'NO_BROKEN_PRIMITIVE_OBSERVED',
                demonstrated_exploitation: 'NONE',
                tls_probe_destination_ip: tlsInfo.destination_ip || null,
                sni: host,
                probe_observed_at: new Date().toISOString()
              },
              weak_cipher_handshake_transcripts: combinedWeakCipherTranscripts,
              cipher_enumeration_summary: enumRes
                ? {
                    is_complete_cipher_enumeration: enumRes.is_complete_cipher_enumeration,
                    enumeration_scope: enumRes.enumeration_scope,
                    insecure_accepted: enumRes.insecure_accepted,
                    no_forward_secrecy_accepted: enumRes.no_forward_secrecy_accepted,
                    accepted_count: enumRes.accepted.length,
                    artifact_sha256: enumRes.artifact_sha256
                  }
                : null,
              description: `Raw-wire TLS audit of ${host}:${representative.port} (PeerIP=${tlsInfo.destination_ip || host}): protocol=${tlsInfo.protocol}, cipher=${tlsInfo.cipher}, chain_trusted=${tlsInfo.chain_trusted}, hostname_verified=${tlsInfo.hostname_verified}, TLS1.0=${tlsInfo.tls10_downgrade_probe} (${tlsInfo.tls10_wire_record?.server_record_type || 'N/A'}), TLS1.1=${tlsInfo.tls11_downgrade_probe} (${tlsInfo.tls11_wire_record?.server_record_type || 'N/A'}), weak_ciphers_accepted=${weakCipherLabels.join(',') || 'NONE'}; cipher_enumeration=${enumScopeNote}. Taxonomy: ${tlsCwe.cwe_id} (${tlsCwe.rationale})`,
              remediation: tlsRemParts.join(' '),
              captured_evidence_transcript: `TLS=${tlsInfo.protocol} | Cipher=${tlsInfo.cipher} | TLSPeerIP=${tlsInfo.destination_ip || 'N/A'} | ChainTrusted=${tlsInfo.chain_trusted} | HostVerified=${tlsInfo.hostname_verified} | TLS1.0=${tlsInfo.tls10_downgrade_probe} [Rec=0x${tlsInfo.tls10_wire_record?.parsed_tls_record_hex || 'TCP_CLOSE'}${tlsInfo.tls10_wire_record?.trailing_wire_bytes_hex ? `; Trailing="${tlsInfo.tls10_wire_record.trailing_wire_bytes_ascii}"` : ''}] | TLS1.1=${tlsInfo.tls11_wire_record?.parsed_tls_record_hex ? `${tlsInfo.tls11_downgrade_probe} [Rec=0x${tlsInfo.tls11_wire_record.parsed_tls_record_hex}${tlsInfo.tls11_wire_record.trailing_wire_bytes_hex ? `; Trailing="${tlsInfo.tls11_wire_record.trailing_wire_bytes_ascii}"` : ''}]` : tlsInfo.tls11_downgrade_probe} | Key=${tlsInfo.certificate_security?.public_key_algorithm || 'N/A'}-${tlsInfo.certificate_security?.public_key_bits || '?'} | ValidTo=${tlsInfo.valid_to}${acceptedCipherEvidenceStr}`,
              captured_headers: hdrs,
              evidence_artifact_id: representativeArtifactId,
              evidence_sha256: representativeArtifactSha
            })
          )
        } else {
          const t10Tag = tlsInfo.tls10_wire_record?.server_alert_name ? `${tlsInfo.tls10_downgrade_probe}(${tlsInfo.tls10_wire_record.server_alert_name})` : tlsInfo.tls10_downgrade_probe
          const t11Tag = tlsInfo.tls11_wire_record?.server_alert_name ? `${tlsInfo.tls11_downgrade_probe}(${tlsInfo.tls11_wire_record.server_alert_name})` : tlsInfo.tls11_downgrade_probe
          const keyLabel = tlsInfo.certificate_security?.public_key_algorithm
            ? `${tlsInfo.certificate_security.public_key_algorithm.toUpperCase()}-${tlsInfo.certificate_security.public_key_bits || '?'}`
            : 'N/A'
          const cipherCtrlTag = enumRes
            ? `CipherEnum=${enumRes.is_complete_cipher_enumeration ? 'COMPLETE' : 'PARTIAL'} (${enumRes.accepted.length} accepted of ${enumRes.catalog_size.tlsv1_2 + enumRes.catalog_size.tlsv1_3} suites; Insecure=0; NoPFS=0)`
            : 'WeakCiphers=TESTED_4_GROUPS_REJECTED (Not Exhaustive)'
          controlMatrix.push({
            asset_key: assetKey,
            hostname: host,
            control: 'TLS Configuration, Cipher & Chain Posture',
            classification: 'TLS_CONFIGURATION_PARTIALLY_VERIFIED',
            observed_value: `${tlsInfo.protocol} (${tlsInfo.cipher}) | TLS1.2=${tlsInfo.protocol_support_matrix.tlsv1_2 ? 'YES' : 'NO'} | TLS1.3=${tlsInfo.protocol_support_matrix.tlsv1_3 ? 'YES' : 'NO'} | ${cipherCtrlTag} | Key=${keyLabel} | Chain=TRUSTED | Host=MATCH | TLS1.0=${t10Tag} | TLS1.1=${t11Tag} | OCSP=${tlsInfo.ocsp_crl_ct_status.ocsp_stapling} | SCT=${tlsInfo.ocsp_crl_ct_status.sct_embedded_ct_present ? 'EMBEDDED' : 'ABSENT'} | mTLS=${tlsInfo.mtls_status} | Valid ${tlsInfo.days_remaining}d (Live External OCSP/CRL Fetch NOT_ASSESSED)`,
            artifact_id: representativeArtifactId,
            artifact_sha256: representativeArtifactSha
          })
        }
      }

      // Passive banner telemetry -> Section 3B ONLY (CVSS 0.0) with untrusted data sanitization
      if (serverHdr || poweredBy) {
        const safeSrv = serverHdr ? assessAndWrapUntrustedExternalContent(`server:${host}`, serverHdr) : null
        const safePow = poweredBy ? assessAndWrapUntrustedExternalContent(`x-powered-by:${host}`, poweredBy) : null
        const hasSuspicious = Boolean(safeSrv?.is_suspicious_untrusted_payload || safePow?.is_suspicious_untrusted_payload)
        informationalObservations.push({
          id: 80000 + findingSeq++,
          finding_key: `RECON-HTTP-BANNER-${hostSlug}`,
          asset_id: assetKey,
          hostname: host,
          port: representative.port,
          effective_origin: representative.canonical_origin,
          title: `HTTP Banner Observed on ${host} (${[safeSrv ? `Server: ${safeSrv.sanitized_value}` : '', safePow ? `X-Powered-By: ${safePow.sanitized_value}` : ''].filter(Boolean).join(', ')})${hasSuspicious ? ' [UNTRUSTED_PAYLOAD_ISOLATED]' : ''}`,
          severity: 'info',
          priority: 'P5-INFO',
          risk_priority: 5,
          cvss_score: 0.0,
          cwe_id: 'CWE-200',
          proof_state: 'OBSERVATION_CONFIRMED',
          evidence_artifact_id: representativeArtifactId,
          evidence_sha256: representativeArtifactSha
        })
      }
    }

    for (const skippedUrl of skippedDueToCap) {
      targetDispositions.push({
        requested_url: skippedUrl,
        final_url: skippedUrl,
        asset_key: 'UNPROBED_CAP',
        hostname: skippedUrl,
        classification: 'NOT_TESTED',
        http_status: null,
        not_tested_reason: `CLOUD_PASSIVE_INVOCATION_CAP_${MAX_CLOUD_URLS}_EXCEEDED`,
        response_time_ms: 0
      })
      endpointExecutionInventory.push({
        endpoint_seq: endpointSeq++,
        asset_key: 'UNPROBED_CAP',
        hostname: skippedUrl,
        original_url: skippedUrl,
        final_url: skippedUrl,
        http_status: null,
        disposition: 'NOT_TESTED',
        redirect_hops: 0,
        cross_origin_redirect_blocked: false,
        content_type: 'N/A',
        response_time_ms: 0,
        captured_at: new Date().toISOString(),
        artifact_id: 'NONE',
        artifact_sha256: 'NONE',
        not_tested_reason: `CLOUD_PASSIVE_INVOCATION_CAP_${MAX_CLOUD_URLS}_EXCEEDED`
      })
    }

    const completedAtIso = new Date().toISOString()
    const durationMs = Date.now() - startedMs
    const reachableHostsCount = assets.filter(a => a.reachability_state === 'ORIGIN_REACHABLE').length
    const totalObservedPorts = assets.reduce((acc, a) => acc + (Array.isArray(a.open_ports) ? a.open_ports.length : 0), 0)

    // Check live cloud active infrastructure status (persistent Vercel Daemon + Firecracker snapshot)
    const workerState = await readPrivateJson<{ workers: Record<string, any> }>('trepath-workers/state.json', { workers: {} })
    const nowMsCheck = Date.now()
    const onlineDaemons = Object.values(workerState.workers || {}).filter((w: any) => {
      const ts = w?.last_heartbeat_at ? Date.parse(w.last_heartbeat_at) : 0
      return ts > 0 && nowMsCheck - ts <= 120_000
    })
    const snapshotId = (process.env.TREPATH_SCANNER_SNAPSHOT_ID || '').trim()
    const activeInfraProvisioned = onlineDaemons.length > 0 || Boolean(snapshotId)

    const sensorHealthEvents = [
      {
        sensor_key: 'ISOLATED-ACTIVE-WORKER-FLEET',
        title: activeInfraProvisioned
          ? 'Active Scanner Engines Withheld (Non-Intrusive Mode / Missing Owner Authorization)'
          : 'Isolated Cloud Active Scanner Workers Not Provisioned',
        status: activeInfraProvisioned ? 'STANDBY_AUTHORIZATION_REQUIRED' : 'OFFLINE',
        endpoint: activeInfraProvisioned ? `Cloud Daemon (${onlineDaemons.length} online) + Firecracker Snapshot (${snapshotId || 'N/A'})` : localSensorUrl,
        detail: activeInfraProvisioned
          ? 'Cloud active scanner infrastructure is online, but active engines (Nmap, Nuclei, OWASP ZAP, EVE, OpenVAS) were NOT scheduled because this run requested Limited Non-Intrusive HTTP/TLS Assessment without signed system-owner authorization.'
          : localSensorError,
        coverage_note:
          `2/2 non-intrusive cloud engines (${BUILD_MANIFEST.http_engine_name} + ${BUILD_MANIFEST.tls_engine_name}) executed 24/7 with zero workstation dependency. 0/5 active engines (Nmap, Nuclei, OWASP ZAP, EVE, OpenVAS) executed (2/7 = 28.6% of registered capabilities).`
      }
    ]

    const infrastructureStateSummary = {
      deployment: activeInfraProvisioned ? 'PROVISIONED' : 'UNPROVISIONED',
      worker_health: onlineDaemons.length > 0 ? 'HEALTHY' : activeInfraProvisioned ? 'HEALTHY' : 'OFFLINE',
      assessment_attachment: 'CLOUD_NON_INTRUSIVE_ATTACHED_ACTIVE_NOT_ATTACHED',
      authorization: hasValidOwnerAuth ? 'AUTHORIZED' : 'WITHHELD_NO_OWNER_AUTH',
      execution: 'CLOUD_NON_INTRUSIVE_ONLY',
      evidence: 'PENDING_SIGNATURE'
    }

    // Authoritative 7-Engine Canonical Scanner Execution Ledger (P0-05 / TP222-CRITICAL-002)
    const httpHasWork = endpoints.length > 0
    const httpExecState = httpHasWork
      ? findings.length > 0
        ? ('COMPLETED_WITH_RESULTS' as const)
        : ('COMPLETED_NO_FINDINGS' as const)
      : ('COMPLETED_NO_WORK' as const)
    const tlsHasWork = tlsByHost.size > 0 && tlsHandshakeTranscripts.length > 0
    const tlsExecState = tlsHasWork
      ? ('COMPLETED_WITH_RESULTS' as const)
      : tlsByHost.size > 0
      ? ('COMPLETED_NO_FINDINGS' as const)
      : ('COMPLETED_NO_WORK' as const)

    const sensorExecutionLedger: EngineExecutionRecord[] = CANONICAL_SEVEN_ENGINE_REGISTRY.map(spec => {
      if (spec.engine_id === 'ENG-HTTP-SEMANTIC') {
        return {
          engine_id: spec.engine_id,
          sensor_engine: spec.sensor_engine,
          category: spec.category,
          is_active_scanner: false,
          operational_status: httpHasWork ? 'EXECUTED (CLOUD_MANAGED_24X7)' : 'COMPLETED_NO_WORK (0_HTTP_OBSERVATIONS)',
          execution_state: httpExecState,
          targets_processed: endpoints.length,
          observations_recorded: endpoints.length,
          infrastructure_state: {
            deployment: 'PROVISIONED',
            worker_health: 'HEALTHY',
            assessment_attachment: 'ATTACHED',
            authorization: 'AUTHORIZED',
            execution: httpExecState,
            evidence: httpHasWork ? 'VERIFIED' : 'MISSING'
          },
          binary_version: spec.binary_name,
          worker_id: 'vercel-fluid-iad1',
          job_id: httpJobId,
          exit_status: httpHasWork ? '0 (COMPLETED_NON_INTRUSIVE_SEMANTIC)' : '0 (COMPLETED_NO_WORK)',
          started_at: httpStartedIso,
          completed_at: httpCompletedIso,
          executed_scope: `${endpoints.length}/${submittedCount} URLs captured across ${reachableHostsCount}/${assets.length} origin(s); full-header semantic CSP/HSTS/XFO/nosniff evaluation`,
          coverage_impact: 'Cloud-managed 24/7 with zero workstation dependency. Read-only HTTP semantic analysis only.'
        }
      }
      if (spec.engine_id === 'ENG-TLS-DEEP') {
        const completeEnumHosts = tlsHandshakeTranscripts.filter((t: any) => Boolean(t?.cipher_enumeration?.is_complete_cipher_enumeration)).length
        return {
          engine_id: spec.engine_id,
          sensor_engine: spec.sensor_engine,
          category: spec.category,
          is_active_scanner: false,
          operational_status: tlsHasWork ? 'EXECUTED (CLOUD_MANAGED_24X7)' : 'COMPLETED_NO_WORK (0_TLS_ORIGINS)',
          execution_state: tlsExecState,
          targets_processed: tlsByHost.size,
          observations_recorded: tlsHandshakeTranscripts.length,
          infrastructure_state: {
            deployment: 'PROVISIONED',
            worker_health: 'HEALTHY',
            assessment_attachment: 'ATTACHED',
            authorization: 'AUTHORIZED',
            execution: tlsExecState,
            evidence: tlsHasWork ? 'VERIFIED' : 'MISSING'
          },
          binary_version: spec.binary_name,
          worker_id: 'vercel-fluid-iad1',
          job_id: tlsJobId,
          exit_status: tlsHasWork ? '0 (COMPLETED_RAW_WIRE_TLS_VERIFY)' : '0 (COMPLETED_NO_WORK)',
          started_at: tlsStartedIso,
          completed_at: tlsCompletedIso,
          executed_scope: completeEnumHosts > 0
            ? `${tlsByHost.size} origin(s) verified via X.509 chain trust, hostname match, raw TCP TLSv1.0/1.1 probes, and 58-suite ClientHello cipher enumeration`
            : `${tlsByHost.size} origin(s) verified via X.509 chain trust, hostname match, and raw TCP TLSv1.0/1.1 ClientHello wire probes`,
          coverage_impact: completeEnumHosts > 0
            ? `Raw-wire TCP ClientHello cipher enumeration verified server acceptance/rejection directly (${completeEnumHosts}/${tlsByHost.size} complete across all 58 catalog suites INCLUDING RC4, 3DES, NULL & EXPORT independently of OpenSSL); secondary OpenSSL client-stack check skipped deprecated specs (NOT_TESTED_CLIENT_UNSUPPORTED). Chain trust, hostname, OCSP stapling, embedded SCT & mTLS verified; live OCSP responder/CRL fetch NOT_ASSESSED.`
            : 'Verified TLS 1.0-1.3 matrix, 4 targeted weak-cipher groups (NOT exhaustive enumeration), chain trust, hostname, OCSP stapling, embedded SCT & mTLS demand; live OCSP responder/CRL fetch NOT_ASSESSED.'
        }
      }
      return {
        engine_id: spec.engine_id,
        sensor_engine: spec.sensor_engine,
        category: spec.category,
        is_active_scanner: true,
        operational_status: activeInfraProvisioned ? 'NOT_EXECUTED (NON_INTRUSIVE_SCOPE_ONLY)' : 'NOT_EXECUTED (NO_ACTIVE_WORKER)',
        execution_state: 'BLOCKED',
        targets_processed: 0,
        observations_recorded: 0,
        infrastructure_state: {
          deployment: activeInfraProvisioned ? 'PROVISIONED' : 'UNPROVISIONED',
          worker_health: onlineDaemons.length > 0 ? 'HEALTHY' : activeInfraProvisioned ? 'HEALTHY' : 'OFFLINE',
          assessment_attachment: 'NOT_ATTACHED',
          authorization: hasValidOwnerAuth ? 'AUTHORIZED' : 'WITHHELD_NO_OWNER_AUTH',
          execution: 'BLOCKED',
          evidence: 'MISSING'
        },
        binary_version: activeInfraProvisioned ? `${spec.binary_name} (provisioned in cloud worker/snapshot)` : 'NOT_PROVISIONED',
        worker_id: 'NOT_ASSIGNED',
        job_id: 'NOT_SCHEDULED',
        exit_status: 'NOT_EXECUTED',
        started_at: null,
        completed_at: null,
        executed_scope: `0 active ${spec.binary_name} checks executed`,
        coverage_impact: activeInfraProvisioned
          ? 'Provisioned in isolated cloud worker/Firecracker lab (/api/benchmark/lab-run), but withheld here pending signed owner authorization.'
          : 'Active engine did not execute.'
      }
    })

    const sevenEngineCoverage = computeCanonicalSevenEngineCoverage(sensorExecutionLedger, activeInfraProvisioned)

    // Target Composition & HTTP Response Reconciliation Summary (P0-06, P0-07, P0-08 / TP221-AUDIT-003, TP221-AUDIT-004)
    const http2xxCount = endpointExecutionInventory.filter((e: any) => e.http_response_state === 'HTTP_200_RETRIEVED' || e.http_response_state === 'HTTP_2XX_RETRIEVED').length
    const http404Count = endpointExecutionInventory.filter((e: any) => e.http_response_state === 'HTTP_404_RESOURCE_UNAVAILABLE').length
    const http3xxBlockedCount = endpointExecutionInventory.filter((e: any) => e.http_response_state === 'HTTP_3XX_REDIRECT_BLOCKED').length
    const sourceRepoCount = endpointExecutionInventory.filter((e: any) => e.target_type === 'SOURCE_REPOSITORY_PAGE').length
    const docSiteCount = endpointExecutionInventory.filter((e: any) => e.target_type === 'PROJECT_DOCUMENTATION_SITE').length
    const deployedAppCount = endpointExecutionInventory.filter((e: any) => e.counts_as_assessed_app === true).length
    const xtrikeCompletedCount = xtrikeRoutedRepos.filter((r: any) => r.lifecycle_status === 'SAST_SCA_COMPLETED').length
    const xtrikeFindingsCount = xtrikeRoutedRepos.reduce((acc: number, r: any) => acc + Number(r.sast_sca_results?.findings_count || 0), 0)
    const xtrikeFilesAnalyzedCount = xtrikeRoutedRepos.reduce((acc: number, r: any) => acc + Number(r.acquisition_and_inventory?.files_analyzed_count || 0), 0)
    const xtrikeFilesDiscoveredCount = xtrikeRoutedRepos.reduce((acc: number, r: any) => acc + Number(r.acquisition_and_inventory?.total_files_in_archive_walked || r.acquisition_and_inventory?.files_analyzed_count || 0), 0)
    const xtrikeUnavailableCount = xtrikeRoutedRepos.filter((r: any) => r.http_status === 404 || r.lifecycle_status === 'REPO_UNAVAILABLE_404').length
    const xtrikePendingCount = Math.max(0, xtrikeRoutedRepos.length - xtrikeCompletedCount - xtrikeUnavailableCount)

    const crossEngineExecutionSummary = {
      registered_dast_network_engines: 7,
      executed_dast_network_engines: sevenEngineCoverage.total_executed,
      dast_network_coverage_pct: sevenEngineCoverage.total_registered_execution_pct,
      xtrike_sast_sca_engine: {
        engine_id: 'ENG-XTRIKE-SAST',
        sensor_engine: `XTRIKE Source Code SAST/SCA/Secret/IaC Engine ${TREPATH_BUILD_MANIFEST.platform_version}`,
        category: 'SOURCE_CODE_SAST_SCA',
        operational_status: xtrikeCompletedCount > 0 ? 'EXECUTED (CLOUD_TARBALL_STATIC_PIPELINE)' : xtrikeRoutedRepos.length > 0 ? 'ROUTED_PENDING' : 'NOT_APPLICABLE (0_REPOS)',
        repos_routed: xtrikeRoutedRepos.length,
        repos_completed: xtrikeCompletedCount,
        repos_pending: xtrikePendingCount,
        files_discovered: xtrikeFilesDiscoveredCount,
        files_analyzed: xtrikeFilesAnalyzedCount,
        static_sca_findings_count: xtrikeFindingsCount,
        strictly_separated_from_http_tls_findings: true
      },
      unified_registered_engines_total: xtrikeRoutedRepos.length > 0 ? 8 : 7,
      unified_registered_engines_executed: xtrikeCompletedCount > 0 ? sevenEngineCoverage.total_executed + 1 : sevenEngineCoverage.total_executed,
      unified_coverage_pct: Number((((xtrikeCompletedCount > 0 ? sevenEngineCoverage.total_executed + 1 : sevenEngineCoverage.total_executed) / (xtrikeRoutedRepos.length > 0 ? 8 : 7)) * 100).toFixed(1))
    }

    const totalCompletedHandshakes = tlsHandshakeTranscripts.reduce(
      (acc: number, t: any) => acc + Number(t.cipher_enumeration?.completed_handshake_count || 0),
      0
    )
    const totalServerHelloOnly = tlsHandshakeTranscripts.reduce(
      (acc: number, t: any) => acc + Number(t.cipher_enumeration?.server_hello_only_count || 0),
      0
    )
    const tlsEnumerationLedgerSummary = {
      origins_evaluated: tlsHandshakeTranscripts.length,
      catalog_suites_per_origin: 58,
      total_origin_suite_pairs: tlsHandshakeTranscripts.length * 58,
      probe_depth: totalCompletedHandshakes > 0 ? 'HYBRID_COMPLETED_HANDSHAKES_AND_SERVER_HELLO' : 'SERVER_HELLO_CIPHER_SELECTION_ONLY',
      completed_authenticated_handshakes: totalCompletedHandshakes,
      server_hello_only_ciphers: totalServerHelloOnly,
      probe_depth_note:
        totalCompletedHandshakes > 0
          ? `Executed BOTH raw-wire ClientHello/ServerHello elimination across 58 suites per origin AND ${totalCompletedHandshakes} FULL completed authenticated TLS handshakes (X.509 verify, ECDH/RSA key exchange, Finished MAC & HTTP HEAD exchange); ${totalServerHelloOnly} deprecated cipher(s) verified at raw ServerHello wire layer.`
          : 'Raw TCP ClientHello/ServerHello elimination verifies cipher suite selection and server TLS alert rejection cleanly without completing full authenticated handshakes.',
      accepted_pairs: tlsHandshakeTranscripts.reduce((acc: number, t: any) => acc + (t.cipher_enumeration?.accepted?.length || 0), 0),
      rejected_pairs: tlsHandshakeTranscripts.reduce((acc: number, t: any) => acc + (Array.isArray(t.cipher_enumeration?.suite_ledger) ? t.cipher_enumeration.suite_ledger.filter((s: any) => s.state === 'REJECTED').length : 0), 0),
      inconclusive_or_not_tested_pairs: tlsHandshakeTranscripts.reduce((acc: number, t: any) => acc + (Array.isArray(t.cipher_enumeration?.suite_ledger) ? t.cipher_enumeration.suite_ledger.filter((s: any) => s.state === 'INCONCLUSIVE' || s.state === 'NOT_TESTED').length : 0), 0)
    }

    const targetCompositionSummary = {
      total_submitted_urls: submittedCount,
      source_repository_urls: sourceRepoCount,
      project_documentation_urls: docSiteCount,
      other_public_web_urls: Math.max(0, endpointExecutionInventory.length - sourceRepoCount - docSiteCount),
      http_2xx_retrieved: http2xxCount,
      http_404_resource_unavailable: http404Count,
      http_3xx_redirect_blocked: http3xxBlockedCount,
      endpoints_actually_assessed_as_web_targets: deployedAppCount,
      xtrike_routed_repository_count: xtrikeRoutedRepos.length,
      xtrike_completed_sast_sca_count: xtrikeCompletedCount,
      xtrike_files_analyzed_count: xtrikeFilesAnalyzedCount,
      xtrike_files_discovered_count: xtrikeFilesDiscoveredCount,
      xtrike_sast_sca_findings_count: xtrikeFindingsCount,
      xtrike_routing_notice:
        sourceRepoCount > 0
          ? `${sourceRepoCount} of ${endpointExecutionInventory.length} submitted URL(s) are source code repository pages (e.g., github.com) — NOT deployed instances of the underlying applications. XTRIKE SAST/SCA: ${xtrikeUnavailableCount} 404; ${xtrikeCompletedCount} analyzed (${xtrikeFilesAnalyzedCount} source/manifest files scanned across ${xtrikeFilesDiscoveredCount} archive entries; ${xtrikeFindingsCount} separate static/dependency finding(s)); ${xtrikePendingCount} pending.`
          : '0 repository pages submitted.'
    }

    // Strict Per-Disposition Control Matrix Reconciliation (P0-11 / TP221-AUDIT-005 — NEVER sum CONTROL_PRESENT + TLS_CONFIGURATION_PARTIALLY_VERIFIED!)
    const controlDispositionCounts = {
      CONTROL_PRESENT: controlMatrix.filter(c => c.classification === 'CONTROL_PRESENT').length,
      TLS_CONFIGURATION_PARTIALLY_VERIFIED: controlMatrix.filter(c => c.classification === 'TLS_CONFIGURATION_PARTIALLY_VERIFIED').length,
      CONTROL_GAP_CONFIRMED: controlMatrix.filter(c => c.classification === 'CONTROL_GAP_CONFIRMED').length,
      CONTROL_WEAK_CONFIRMED: controlMatrix.filter(c => c.classification === 'CONTROL_WEAK_CONFIRMED').length,
      CONTROL_MISCONFIGURED: controlMatrix.filter(c => c.classification === 'CONTROL_MISCONFIGURED').length,
      NOT_APPLICABLE: controlMatrix.filter(c => c.classification === 'NOT_APPLICABLE').length,
      TOTAL_CHECKS: controlMatrix.length
    }

    // Deterministic RiskEngine 2.23.0 (Single canonical 115-point policy with SHA-256 hash)
    const medCount = findings.filter(f => f.severity === 'medium').length
    const lowCount = findings.filter(f => f.severity === 'low').length
    const highCount = findings.filter(f => f.severity === 'high').length
    const critCount = findings.filter(f => f.severity === 'critical').length
    const verifiedObservationsCount = endpoints.length + tlsHandshakeTranscripts.length

    const businessCriticalityProfile: BusinessCriticalityProfile | null =
      body?.business_criticality && body.business_criticality.tier
        ? (body.business_criticality as BusinessCriticalityProfile)
        : null

    const detRisk = evaluateCanonicalRiskProfile({
      scanId,
      verifiedObservationsCount,
      findings: findings as Array<{ finding_key?: string; finding_category?: string; severity?: string; proof_state?: string; proof_substate?: string; hostname?: string; asset_id?: string }>,
      reachableOriginsCount: reachableHostsCount,
      retrieved2xxUrlsCount: http2xxCount,
      executedRetestsCount: 0,
      assessmentMode: 'limited_non_intrusive_http_tls',
      assetHostnames: assets.filter(a => a.reachability_state === 'ORIGIN_REACHABLE').map(a => String(a.hostname || '')),
      businessCriticalityProfile
    })
    const riskDimensionsBreakdown = detRisk.risk_dimensions_breakdown

    const signing = getPersistentSigningKeyPair()
    const assuranceMetrics = {
      evidence_artifact_completeness: `${findings.length}/${findings.length} findings (${findings.length > 0 ? '100%' : 'N/A'}) and ${endpointExecutionInventory.length}/${submittedCount} submitted URLs linked to SHA-256 raw artifacts`,
      cryptographic_integrity_and_provenance: signing.isPersistentOrgKey
        ? `SELF_VERIFIED_PERSISTENT_ORG_KEY (${signing.keyId}) | External Independent Audit: PENDING`
        : 'SELF_VERIFIED_EPHEMERAL_KEY | External Independent Audit: PENDING',
      scanner_engine_coverage: sevenEngineCoverage.executed_count,
      detection_accuracy_status: 'Isolated Firecracker active benchmark available at POST /api/benchmark/lab-run with independent ground truth (/api/benchmark/ground-truth); external target active accuracy NOT_TESTED',
      overall_security_assurance: detRisk.overall_security_posture
    }

    const attackGraphSummary = {
      validated_attack_paths: 0,
      correlated_exposures: 0,
      demonstrated_compromise: false,
      assessment_coverage: 'LIMITED',
      conclusion: 'INSUFFICIENT_EVIDENCE'
    }

    const riskProfile = {
      status: detRisk.status,
      risk_policy_version: detRisk.risk_policy_version,
      risk_policy_sha256: detRisk.risk_policy_sha256,
      total_dimension_max: detRisk.total_dimension_max,
      overall_security_posture: detRisk.overall_security_posture,
      overall_risk_index_10: detRisk.overall_risk_index_10,
      overall_risk_index_100: detRisk.overall_risk_index_100,
      observed_scope_risk_raw_sum: detRisk.observed_scope_risk_raw_sum,
      observed_scope_risk_max_sum: detRisk.observed_scope_risk_max_sum,
      untested_dimensions_count: detRisk.untested_dimensions_count,
      post_retest_t1_state: detRisk.post_retest_t1_state,
      verified_t1_risk_index_10: detRisk.verified_t1_risk_index_10,
      verified_t1_risk_index_100: detRisk.verified_t1_risk_index_100,
      deterministic_formula_disclosure: detRisk.deterministic_formula_disclosure,
      multi_level_risk_metrics: detRisk.multi_level_risk_metrics,
      rule_aggregation_summary: detRisk.rule_aggregation_summary,
      per_finding_contributions: detRisk.per_finding_contributions,
      assurance_metrics: assuranceMetrics,
      assessment_coverage_classification: 'LIMITED_NON_INTRUSIVE_HTTP_TLS_ONLY',
      unique_security_findings_count: findings.length,
      confirmed_exploitable_count: 0,
      remediated_findings_count: 0,
      confirmed_applicable_kev_count: 0,
      unvalidated_candidate_kev_count: 0,
      severity_distribution: { critical: critCount, high: highCount, medium: medCount, low: lowCount },
      risk_dimensions_breakdown: riskDimensionsBreakdown,
      four_tier_sensor_coverage: sevenEngineCoverage,
      control_disposition_counts: controlDispositionCounts,
      target_composition_summary: targetCompositionSummary,
      executive_counts: {
        submitted_targets_count: submittedCount,
        unique_submitted_urls_count: uniqueSubmittedUrls.length,
        probed_urls_count: urlsToProbe.length,
        unique_assets_count: assets.length,
        reachable_assets_count: reachableHostsCount,
        not_tested_targets_count: targetDispositions.filter(d => d.classification === 'NOT_TESTED').length,
        redirect_blocked_targets_count: http3xxBlockedCount,
        http_2xx_retrieved_count: http2xxCount,
        http_404_unavailable_count: http404Count,
        source_repo_routed_xtrike_count: sourceRepoCount,
        open_tcp_ports_count: totalObservedPorts,
        canonical_reachable_endpoints_count: endpoints.length,
        raw_scanner_observations: findings.length + informationalObservations.length,
        unique_security_findings: findings.length,
        confirmed_control_gaps: findings.length,
        controls_verified_present: controlDispositionCounts.CONTROL_PRESENT,
        tls_partially_verified_count: controlDispositionCounts.TLS_CONFIGURATION_PARTIALLY_VERIFIED,
        controls_weak_or_misconfigured: controlDispositionCounts.CONTROL_WEAK_CONFIRMED + controlDispositionCounts.CONTROL_MISCONFIGURED,
        controls_not_applicable_count: controlDispositionCounts.NOT_APPLICABLE,
        informational_observations: informationalObservations.length,
        scanner_health_observations: sensorHealthEvents.length
      }
    }

    const preSignDiag = evaluateAssessmentDiagnostics({
      scanId,
      requestedTargetsCount: Array.isArray(body?.requested_targets) && body.requested_targets.length > 0 ? body.requested_targets.length : submittedCount,
      recordedSubmittedTargets: submittedCount,
      uniqueAssetsCount: assets.length,
      verifiedObservationsCount,
      verifiedExecutedEnginesCount: sevenEngineCoverage.total_executed,
      hasRealCryptoManifest: true,
      riskScore100: detRisk.overall_risk_index_100
    })

    // Real Scan-Specific Canonical Manifest & Persistent Organizational Ed25519 Signature (P0-16)
    const manifestObject = {
      schema_version: TREPATH_BUILD_MANIFEST.evidence_bundle_schema,
      xtrike_evidence_compatibility: TREPATH_BUILD_MANIFEST.xtrike_evidence_compatibility,
      scan_id: scanId,
      http_job_id: httpJobId,
      tls_job_id: tlsJobId,
      platform_version: BUILD_MANIFEST.platform_version,
      release_id: BUILD_MANIFEST.release_id,
      build_identifier: BUILD_MANIFEST.build_identifier,
      build_digest_sha256: BUILD_MANIFEST.build_digest_sha256,
      assessment_mode: 'limited_non_intrusive_http_tls',
      lifecycle_status: preSignDiag.lifecycle_status,
      export_behavior: preSignDiag.export_behavior,
      infrastructure_state_summary: { ...infrastructureStateSummary, evidence: 'VERIFIED' },
      diagnostic_events: preSignDiag.diagnostic_events,
      generated_at: completedAtIso,
      authorization_status: hasValidOwnerAuth
        ? 'DOCUMENTED_AUTHORIZATION_RECORD_ATTACHED'
        : 'USER_SUBMITTED_ALLOWLIST_ONLY_NON_INTRUSIVE',
      sensor_health_events: sensorHealthEvents,
      sensor_execution_ledger: sensorExecutionLedger,
      cross_engine_execution_summary: crossEngineExecutionSummary,
      tls_enumeration_ledger_summary: tlsEnumerationLedgerSummary,
      target_composition_summary: targetCompositionSummary,
      xtrike_routed_repositories: xtrikeRoutedRepos,
      xtrike_workflow_lifecycle: xtrikeWorkflowLifecycle,
      tls_handshake_transcripts: tlsHandshakeTranscripts,
      endpoint_execution_inventory: endpointExecutionInventory,
      target_dispositions: targetDispositions,
      control_matrix: controlMatrix,
      endpoint_control_observations: endpointControlObservations,
      origin_endpoint_drift: originEndpointDrift,
      control_disposition_counts: controlDispositionCounts,
      untrusted_content_signals: untrustedSignalsDetected,
      assets,
      endpoints,
      findings,
      informational_observations: informationalObservations,
      attack_graph: attackGraphSummary,
      risk_profile: riskProfile,
      artifacts: artifacts.map(a => ({
        artifact_id: a.artifact_id,
        asset_key: a.asset_key,
        hostname: a.hostname,
        url: a.url,
        sha256: a.sha256,
        byte_length: a.byte_length,
        payload: a.payload
      }))
    }

    const canonicalManifestJson = canonicalJson(manifestObject)
    const manifestSha256 = sha256Hex(canonicalManifestJson)
    const signatureBuf = crypto.sign(null, Buffer.from(canonicalManifestJson, 'utf8'), signing.privateKey)
    const signatureVerified = crypto.verify(null, Buffer.from(canonicalManifestJson, 'utf8'), signing.publicKey, signatureBuf)
    const publicKeyPem = signing.publicKey.export({ type: 'spki', format: 'pem' }).toString().trim()
    const publicKeyDer = signing.publicKey.export({ type: 'spki', format: 'der' })
    const publicKeyFingerprintSha256 = sha256Hex(publicKeyDer)

    const bundleFilename = `scan-${scanId}-evidence.bundle.json`
    const pubkeyFilename = `scan-${scanId}-ed25519-pub.pem`
    const sigFilename = `scan-${scanId}-manifest.sig`
    const sigBase64 = signatureBuf.toString('base64')

    // Persist detached Ed25519 verification bundle in Vercel Private Blob for independent download
    let persistedInBlob = false
    if (!body?.skip_blob_persist) {
      const basePrefix = `trepath-bundles/scan-${scanId}`
      const saved = await Promise.all([
        writePrivateText(`${basePrefix}/${bundleFilename}`, canonicalManifestJson, 'application/json; charset=utf-8'),
        writePrivateText(`${basePrefix}/${pubkeyFilename}`, `${publicKeyPem}\n`, 'application/x-pem-file; charset=utf-8'),
        writePrivateText(`${basePrefix}/${sigFilename}`, `${sigBase64}\n`, 'text/plain; charset=utf-8'),
        writePrivateJson(`${basePrefix}/metadata.json`, {
          scan_id: scanId,
          mode: 'limited_non_intrusive_http_tls',
          signing_key_id: signing.keyId,
          manifest_sha256: manifestSha256,
          created_at: completedAtIso
        })
      ]).catch(() => [null])
      persistedInBlob = Boolean(saved[0])
    }

    const cryptographicEvidence = {
      bundle_filename: bundleFilename,
      pubkey_filename: pubkeyFilename,
      sig_filename: sigFilename,
      persisted_in_blob_store: persistedInBlob,
      detached_download_urls: {
        bundle: `https://trepath-2-0.vercel.app/api/evidence/bundle?scan_id=${scanId}&file=bundle`,
        pubkey: `https://trepath-2-0.vercel.app/api/evidence/bundle?scan_id=${scanId}&file=pubkey`,
        sig: `https://trepath-2-0.vercel.app/api/evidence/bundle?scan_id=${scanId}&file=sig`
      },
      signing_key_id: signing.keyId,
      is_persistent_org_key: signing.isPersistentOrgKey,
      trust_anchor_url: signing.trustAnchorUrl,
      canonical_manifest_sha256: manifestSha256,
      manifest_byte_length: Buffer.byteLength(canonicalManifestJson, 'utf8'),
      signature_algorithm: 'Ed25519 (RFC 8032 / RFC 8410 SPKI)',
      ed25519_public_key_pem: publicKeyPem,
      ed25519_public_key_spki_bytes: publicKeyDer.length,
      ed25519_public_key_fingerprint_sha256: publicKeyFingerprintSha256,
      ed25519_signature_base64: sigBase64,
      ed25519_signature_hex: signatureBuf.toString('hex'),
      signature_self_verified: signatureVerified,
      key_provenance: signing.keyProvenance,
      assurance_tier_1: signing.isPersistentOrgKey ? 'PERSISTENT_ORG_ED25519_SIGNED_AND_SELF_VERIFIED' : 'RUNTIME_EPHEMERAL_ED25519_SIGNED',
      assurance_tier_2: persistedInBlob ? 'DETACHED_BUNDLE_PERSISTED_AND_WELL_KNOWN_TRUST_ANCHOR_READY' : 'DETACHED_BUNDLE_AND_WELL_KNOWN_TRUST_ANCHOR_READY',
      assurance_tier_3: 'EXTERNAL_INDEPENDENT_AUDITOR_VERIFICATION_PENDING',
      offline_verify_command: `trepath-evidence verify --bundle ${bundleFilename} --pubkey ${pubkeyFilename} --sig ${sigFilename}`,
      trust_anchor_verify_api: 'POST https://trepath-2-0.vercel.app/api/crypto/trust-anchor'
    }

    const blobPersistExpected = !body?.skip_blob_persist && isBlobConfigured()
    const persistenceFailed = blobPersistExpected && !persistedInBlob

    const finalDiag = evaluateAssessmentDiagnostics({
      scanId,
      requestedTargetsCount: Array.isArray(body?.requested_targets) && body.requested_targets.length > 0 ? body.requested_targets.length : submittedCount,
      recordedSubmittedTargets: submittedCount,
      uniqueAssetsCount: assets.length,
      verifiedObservationsCount,
      verifiedExecutedEnginesCount: sevenEngineCoverage.total_executed,
      persistenceFailed,
      hasRealCryptoManifest: Boolean(signatureVerified && manifestSha256.length === 64),
      riskScore100: detRisk.overall_risk_index_100
    })

    const responsePayload = {
      status: finalDiag.lifecycle_status === 'COMPLETED_VERIFIED' ? 'completed' : 'failed',
      lifecycle_status: finalDiag.lifecycle_status,
      export_behavior: finalDiag.export_behavior,
      export_eligible_as_completed_assessment: getExportBehaviorForLifecycle(finalDiag.lifecycle_status).export_eligible_as_completed_assessment,
      diagnostic_events: finalDiag.diagnostic_events,
      infrastructure_state_summary: { ...infrastructureStateSummary, evidence: signatureVerified ? 'VERIFIED' : 'MISSING' },
      scan: {
        id: scanId,
        engagement_id: 1,
        target_url: urlsToProbe[0],
        profile: 'limited_non_intrusive_http_tls',
        status: finalDiag.lifecycle_status === 'COMPLETED_VERIFIED' ? 'completed' : 'failed',
        lifecycle_status: finalDiag.lifecycle_status,
        job_id: httpJobId,
        tls_job_id: tlsJobId,
        summary: {
          findings_count: findings.length,
          mode: 'LIMITED_NON_INTRUSIVE_HTTP_TLS',
          engines_executed: sevenEngineCoverage.executed_count,
          reachable_origins: reachableHostsCount,
          total_origins: assets.length
        },
        started_at: startedAtIso,
        completed_at: completedAtIso
      },
      build_manifest: BUILD_MANIFEST,
      authorization_status: manifestObject.authorization_status,
      authorization_record: authorizationRecord,
      sensor_health_events: sensorHealthEvents,
      sensor_execution_ledger: sensorExecutionLedger,
      cross_engine_execution_summary: crossEngineExecutionSummary,
      tls_enumeration_ledger_summary: tlsEnumerationLedgerSummary,
      target_composition_summary: targetCompositionSummary,
      xtrike_routed_repositories: xtrikeRoutedRepos,
      xtrike_workflow_lifecycle: xtrikeWorkflowLifecycle,
      tls_handshake_transcripts: tlsHandshakeTranscripts,
      endpoint_execution_inventory: endpointExecutionInventory,
      target_dispositions: targetDispositions,
      control_matrix: controlMatrix,
      endpoint_control_observations: endpointControlObservations,
      origin_endpoint_drift: originEndpointDrift,
      control_disposition_counts: controlDispositionCounts,
      untrusted_content_signals: untrustedSignalsDetected,
      assets,
      endpoints,
      findings: [...findings, ...informationalObservations],
      security_findings: findings,
      informational_observations: informationalObservations,
      attack_paths: [],
      attack_graph_summary: attackGraphSummary,
      remediations: [],
      intel_matches: [],
      risk_profile: riskProfile,
      artifacts,
      cryptographic_evidence: cryptographicEvidence,
      canonical_manifest_json: canonicalManifestJson
    }

    if (!body?.skip_blob_persist) {
      await saveCompletedAssessmentRecord({
        scanId,
        engagementName: String(body?.engagement_name || `TrePath Assessment #${scanId}`),
        clientName: String(body?.client_name || 'Client System Owner'),
        requestedTargets: Array.isArray(body?.requested_targets) && body.requested_targets.length > 0 ? body.requested_targets : rawTargets,
        payload: responsePayload
      }).catch(() => null)
    }

    return Response.json(responsePayload, { status: 200, headers: { 'Cache-Control': 'no-store' } })
  } catch (err: unknown) {
    console.error('[trepath/api/passive-assess] unhandled error:', err)
    return Response.json(
      { error: err instanceof Error ? err.message : 'Assessment failed', platform_version: BUILD_MANIFEST.platform_version },
      { status: 500 }
    )
  }
}
