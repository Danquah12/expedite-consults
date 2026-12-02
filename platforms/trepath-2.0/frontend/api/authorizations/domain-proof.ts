import crypto from 'node:crypto'
import dns from 'node:dns/promises'
import net from 'node:net'
import { readPrivateJson, writePrivateJson } from '../../src/blobStore.js'
import { TREPATH_BUILD_MANIFEST } from '../../src/buildManifest.js'
import {
  AUTHZ_LEDGER_BLOB,
  isBlockedInternalHostname,
  mintSignedOwnerAuthorization,
  type OwnerAuthorizationLedgerEntry
} from '../../src/ownerAuthorization.js'

/**
 * POST /api/authorizations/domain-proof
 *
 * Self-service cryptographic domain-ownership proof for customers running Authorized
 * 7-Engine Active Penetration Tests (/api/active-assess) on their own domains.
 * Strictly fail-closed (HTTP 403) unless the exact origin-bound verification token
 * is observed live at https://<host>/.well-known/trepath-auth.txt or via DNS TXT
 * _trepath-auth.<host>. Never permits private/loopback/link-local targets (SSRF guard).
 */

function isPrivateIp(ip: string): boolean {
  const s = String(ip || '').toLowerCase().trim()
  if (!s) return true
  if (net.isIPv4(s)) {
    const p = s.split('.').map(n => parseInt(n, 10))
    if (p[0] === 10 || p[0] === 127 || p[0] === 0) return true
    if (p[0] === 169 && p[1] === 254) return true
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true
    if (p[0] === 192 && p[1] === 168) return true
    if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true
    if (p[0] >= 224) return true
    return false
  }
  if (net.isIPv6(s)) {
    return s === '::1' || s.startsWith('fc') || s.startsWith('fd') || s.startsWith('fe80') || s.startsWith('::ffff:127.') || s.startsWith('::ffff:169.254.')
  }
  return true
}

function getChallengeSecret(): string {
  return (
    (process.env.TREPATH_OWNER_AUTH_SECRET || '').trim() ||
    (process.env.TREPATH_WORKER_HMAC_SECRET || '').trim() ||
    (process.env.TREPATH_ED25519_PRIVATE_KEY_B64 || '').trim() ||
    TREPATH_BUILD_MANIFEST.build_digest_sha256
  )
}

function buildDomainProofToken(origin: string, dayBucket: string): string {
  const mac = crypto.createHmac('sha256', getChallengeSecret()).update(`trepath-domain-proof:${origin}:${dayBucket}`, 'utf8').digest('hex')
  return `trepath-owner-proof-${mac.slice(0, 32)}`
}

export async function POST(request: Request) {
  let body: any = {}
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON request body' }, { status: 400 })
  }

  const action = String(body?.action || 'challenge').toLowerCase()
  const rawOrigin = String(body?.origin || body?.target_url || '').trim()
  if (!rawOrigin) {
    return Response.json({ error: 'origin or target_url is required.' }, { status: 400 })
  }

  let parsedUrl: URL
  try {
    parsedUrl = new URL(rawOrigin.includes('://') ? rawOrigin : `https://${rawOrigin}`)
  } catch {
    return Response.json({ error: `Invalid target origin '${rawOrigin}'.` }, { status: 400 })
  }

  const host = parsedUrl.hostname.toLowerCase()
  if (isBlockedInternalHostname(host)) {
    return Response.json(
      { blocked: true, code: 'SSRF_PRIVATE_HOST_BLOCKED', error: `Private/reserved host '${host}' cannot use public domain-proof flow.` },
      { status: 403 }
    )
  }

  const resolved = await dns.lookup(host, { all: true }).catch(() => [])
  if (resolved.length === 0 || resolved.some(r => isPrivateIp(r.address))) {
    return Response.json(
      { blocked: true, code: 'DNS_UNRESOLVED_OR_PRIVATE_IP', error: `Hostname '${host}' failed public DNS resolution or resolved to private IP space.` },
      { status: 403 }
    )
  }

  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - 86400 * 1000).toISOString().slice(0, 10)
  const validTokens = [buildDomainProofToken(parsedUrl.origin, today), buildDomainProofToken(parsedUrl.origin, yesterday)]

  if (action === 'challenge') {
    return Response.json(
      {
        schema: 'TrePath-DomainProofChallenge-v1',
        origin: parsedUrl.origin,
        hostname: host,
        proof_token: validTokens[0],
        well_known_url: `${parsedUrl.origin}/.well-known/trepath-auth.txt`,
        dns_txt_record: `_trepath-auth.${host}`,
        instructions: [
          `Option A (HTTP): Serve the exact token "${validTokens[0]}" in plain text at ${parsedUrl.origin}/.well-known/trepath-auth.txt`,
          `Option B (DNS TXT): Publish TXT record _trepath-auth.${host} with value "${validTokens[0]}"`
        ]
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  if (action !== 'verify') {
    return Response.json({ error: "Unsupported action; use 'challenge' or 'verify'." }, { status: 400 })
  }

  const signedBy = String(body?.signed_by || `Verified Domain Owner (${host})`).trim()
  const org = String(body?.organization || host).trim()

  // Check Option A: HTTP /.well-known/trepath-auth.txt (no cross-origin redirects allowed!)
  let matchedVia: 'WELL_KNOWN_HTTP' | 'DNS_TXT_DOH' | null = null
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 5000)
  try {
    const resp = await fetch(`${parsedUrl.origin}/.well-known/trepath-auth.txt`, {
      redirect: 'manual',
      headers: { 'User-Agent': `TrePath-DomainVerify/${TREPATH_BUILD_MANIFEST.platform_version}` },
      signal: ctrl.signal
    })
    clearTimeout(timer)
    if (resp.status === 200) {
      const txt = await resp.text().catch(() => '')
      if (validTokens.some(t => txt.includes(t))) {
        matchedVia = 'WELL_KNOWN_HTTP'
      }
    }
  } catch {
    clearTimeout(timer)
  }

  // Check Option B: DNS TXT _trepath-auth.<host> via Cloudflare DoH
  if (!matchedVia) {
    try {
      const dohResp = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(`_trepath-auth.${host}`)}&type=TXT`, {
        headers: { Accept: 'application/dns-json' }
      })
      if (dohResp.ok) {
        const doh = (await dohResp.json()) as any
        const answers: string[] = Array.isArray(doh?.Answer) ? doh.Answer.map((a: any) => String(a?.data || '')) : []
        if (answers.some(ans => validTokens.some(t => ans.includes(t)))) {
          matchedVia = 'DNS_TXT_DOH'
        }
      }
    } catch {
      /* ignore */
    }
  }

  if (!matchedVia) {
    return Response.json(
      {
        verified: false,
        blocked: true,
        code: 'DOMAIN_OWNERSHIP_PROOF_NOT_FOUND',
        origin: parsedUrl.origin,
        well_known_url: `${parsedUrl.origin}/.well-known/trepath-auth.txt`,
        dns_txt_record: `_trepath-auth.${host}`,
        error: `Domain ownership proof not found on ${parsedUrl.origin}/.well-known/trepath-auth.txt or DNS TXT _trepath-auth.${host}. Active scanners remain withheld (SCOPE-021).`
      },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  const minted = mintSignedOwnerAuthorization({
    document_ref: `DOMAIN-PROOF-${host.toUpperCase().replace(/[^A-Z0-9]/g, '-').slice(0, 20)}-${today.replace(/-/g, '')}`,
    organization: org,
    signed_by: `${signedBy} [Verified via ${matchedVia}]`,
    allowed_origins: [parsedUrl.origin],
    allowed_path_prefixes: ['/'],
    ttl_hours: 24
  })

  const ledger = await readPrivateJson<{ authorizations: OwnerAuthorizationLedgerEntry[] }>(AUTHZ_LEDGER_BLOB, { authorizations: [] })
  const entry: OwnerAuthorizationLedgerEntry = {
    document_ref: minted.payload.document_ref,
    organization: minted.payload.organization,
    signed_by: minted.payload.signed_by,
    allowed_origins: minted.payload.allowed_origins,
    allowed_path_prefixes: minted.payload.allowed_path_prefixes,
    issued_at: minted.payload.issued_at,
    expires_at: minted.payload.expires_at,
    token_sha256: minted.token_sha256,
    alg: minted.alg,
    key_id: minted.key_id,
    revoked: false,
    revoked_at: null
  }
  ledger.authorizations = [entry, ...(ledger.authorizations || []).filter(a => a.document_ref !== entry.document_ref)].slice(0, 100)
  await writePrivateJson(AUTHZ_LEDGER_BLOB, ledger)

  return Response.json(
    {
      verified: true,
      verified_via: matchedVia,
      minted: true,
      ...minted
    },
    { status: 201, headers: { 'Cache-Control': 'no-store' } }
  )
}
