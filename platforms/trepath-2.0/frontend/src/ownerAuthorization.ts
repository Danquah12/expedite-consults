import crypto from 'node:crypto'
import net from 'node:net'
import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'

/**
 * TrePath — Cryptographically Signed Owner-Authorization Engine (`TrePath-OwnerAuth-v1`).
 *
 * Ensures active scanners NEVER run outside the lab unless:
 *   1. An authorized operator mints a time-bounded authorization token scoped to exact origins & path prefixes.
 *   2. The token signature is cryptographically verified (Ed25519 org key or HMAC-SHA256) outside any LLM.
 *   3. Every requested target URL strictly matches allowed_origins + allowed_path_prefixes and is non-SSRF.
 *   4. The token is not expired or revoked in Vercel Private Blob (`trepath-authz/ledger.json`).
 */

export const AUTHZ_LEDGER_BLOB = 'trepath-authz/ledger.json'

export interface OwnerAuthorizationPayload {
  schema: 'TrePath-OwnerAuth-v1'
  document_ref: string
  organization: string
  signed_by: string
  allowed_origins: string[]
  allowed_path_prefixes: string[]
  issued_at: string
  expires_at: string
}

export interface SignedOwnerAuthorizationToken {
  payload: OwnerAuthorizationPayload
  token: string
  token_sha256: string
  alg: 'ed25519' | 'hmac-sha256'
  key_id: string
}

export interface OwnerAuthorizationLedgerEntry {
  document_ref: string
  organization: string
  signed_by: string
  allowed_origins: string[]
  allowed_path_prefixes: string[]
  issued_at: string
  expires_at: string
  token_sha256: string
  alg: 'ed25519' | 'hmac-sha256'
  key_id: string
  revoked: boolean
  revoked_at: string | null
}

function b64UrlEncode(buf: Buffer | string): string {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64UrlDecode(str: string): Buffer {
  const norm = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)
  return Buffer.from(norm, 'base64')
}

export function canonicalOwnerAuthJson(payload: OwnerAuthorizationPayload): string {
  const ordered = {
    schema: payload.schema,
    document_ref: payload.document_ref,
    organization: payload.organization,
    signed_by: payload.signed_by,
    allowed_origins: [...payload.allowed_origins],
    allowed_path_prefixes: [...payload.allowed_path_prefixes],
    issued_at: payload.issued_at,
    expires_at: payload.expires_at
  }
  return JSON.stringify(ordered)
}

function getOrgEd25519Keypair() {
  const b64 = (process.env.TREPATH_ED25519_PRIVATE_KEY_B64 || '').trim()
  if (!b64) return null
  try {
    const privPem = Buffer.from(b64, 'base64').toString('utf8').trim()
    const privateKey = crypto.createPrivateKey(privPem)
    const publicKey = crypto.createPublicKey(privateKey)
    const keyId = (process.env.TREPATH_ED25519_KEY_ID || TREPATH_BUILD_MANIFEST.trust_anchor_key_id).trim()
    return { privateKey, publicKey, keyId }
  } catch {
    return null
  }
}

export function verifyOperatorCredentials(request: Request, rawBody: string): boolean {
  const candidates = [
    (process.env.TREPATH_OWNER_AUTH_SECRET || '').trim(),
    (process.env.TREPATH_WORKER_HMAC_SECRET || '').trim()
  ].filter(Boolean)
  if (candidates.length === 0) return false

  const opSecretHeader = (request.headers.get('x-trepath-operator-secret') || '').trim()
  for (const secret of candidates) {
    if (opSecretHeader && opSecretHeader.length === secret.length) {
      if (crypto.timingSafeEqual(Buffer.from(opSecretHeader, 'utf8'), Buffer.from(secret, 'utf8'))) return true
    }
  }

  const sigHeader = (request.headers.get('x-trepath-worker-signature') || '').trim()
  if (sigHeader) {
    for (const secret of candidates) {
      const expected = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex')
      if (sigHeader.length === expected.length && crypto.timingSafeEqual(Buffer.from(sigHeader, 'utf8'), Buffer.from(expected, 'utf8'))) {
        return true
      }
    }
  }
  return false
}

export function mintSignedOwnerAuthorization(params: {
  document_ref?: string
  organization?: string
  signed_by: string
  allowed_origins: string[]
  allowed_path_prefixes?: string[]
  ttl_hours?: number
}): SignedOwnerAuthorizationToken {
  const now = new Date()
  const ttlHours = Math.min(720, Math.max(1, Number(params.ttl_hours) || 24))
  const exp = new Date(now.getTime() + ttlHours * 3600 * 1000)

  const normOrigins = Array.from(
    new Set(
      params.allowed_origins
        .map(o => {
          try {
            const u = new URL(o.includes('://') ? o : `https://${o}`)
            return u.origin
          } catch {
            return ''
          }
        })
        .filter(Boolean)
    )
  )
  const normPrefixes = Array.from(
    new Set(
      (params.allowed_path_prefixes || ['/'])
        .map(p => (p.startsWith('/') ? p : `/${p}`))
        .filter(Boolean)
    )
  )

  const payload: OwnerAuthorizationPayload = {
    schema: 'TrePath-OwnerAuth-v1',
    document_ref: (params.document_ref || `EXPEDITE-OWNER-AUTH-${crypto.randomUUID().slice(0, 8).toUpperCase()}`).trim(),
    organization: (params.organization || TREPATH_BUILD_MANIFEST.organization).trim(),
    signed_by: params.signed_by.trim(),
    allowed_origins: normOrigins,
    allowed_path_prefixes: normPrefixes,
    issued_at: now.toISOString(),
    expires_at: exp.toISOString()
  }

  const canonical = canonicalOwnerAuthJson(payload)
  const payloadB64 = b64UrlEncode(canonical)

  const ed = getOrgEd25519Keypair()
  if (ed) {
    const sig = crypto.sign(null, Buffer.from(canonical, 'utf8'), ed.privateKey)
    const token = `trepath_auth_v1.${payloadB64}.${b64UrlEncode(sig)}.ed25519`
    return {
      payload,
      token,
      token_sha256: crypto.createHash('sha256').update(token, 'utf8').digest('hex'),
      alg: 'ed25519',
      key_id: ed.keyId
    }
  }

  const secret = ((process.env.TREPATH_OWNER_AUTH_SECRET || '').trim() || (process.env.TREPATH_WORKER_HMAC_SECRET || '').trim())
  if (!secret) {
    throw new Error('Server signing secret (TREPATH_ED25519_PRIVATE_KEY_B64, TREPATH_OWNER_AUTH_SECRET, or TREPATH_WORKER_HMAC_SECRET) not configured.')
  }
  const hmacSig = crypto.createHmac('sha256', secret).update(canonical, 'utf8').digest()
  const token = `trepath_auth_v1.${payloadB64}.${b64UrlEncode(hmacSig)}.hmac-sha256`
  return {
    payload,
    token,
    token_sha256: crypto.createHash('sha256').update(token, 'utf8').digest('hex'),
    alg: 'hmac-sha256',
    key_id: 'TP-HMAC-ORG-KEY'
  }
}

export function isBlockedInternalHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (!h || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true
  if (net.isIP(h)) {
    if (h === '::1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80')) return true
    const parts = h.split('.').map(n => parseInt(n, 10))
    if (parts.length === 4) {
      const [a, b] = parts
      if (a === 127 || a === 10 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) {
        return true
      }
    }
  }
  return false
}

export interface AuthorizationVerificationResult {
  valid: boolean
  code:
    | 'AUTHORIZED'
    | 'MISSING_TOKEN'
    | 'MALFORMED_TOKEN'
    | 'INVALID_SIGNATURE'
    | 'EXPIRED'
    | 'REVOKED'
    | 'SCOPE_VIOLATION'
  reason: string
  payload?: OwnerAuthorizationPayload
  alg?: 'ed25519' | 'hmac-sha256'
  allowed_hostnames?: string[]
  token_sha256?: string
}

export function verifyOwnerAuthorizationForTargets(
  token: string,
  targets: string[],
  revokedRefs: Set<string> = new Set()
): AuthorizationVerificationResult {
  const raw = String(token || '').trim()
  if (!raw) return { valid: false, code: 'MISSING_TOKEN', reason: 'Signed owner authorization_token is required.' }
  const parts = raw.split('.')
  if (parts.length !== 4 || parts[0] !== 'trepath_auth_v1') {
    return { valid: false, code: 'MALFORMED_TOKEN', reason: 'Token must be in trepath_auth_v1.<payload>.<sig>.<alg> format.' }
  }

  let payload: OwnerAuthorizationPayload
  let canonical: string
  try {
    canonical = b64UrlDecode(parts[1]).toString('utf8')
    payload = JSON.parse(canonical)
  } catch {
    return { valid: false, code: 'MALFORMED_TOKEN', reason: 'Invalid authorization payload encoding.' }
  }
  if (payload?.schema !== 'TrePath-OwnerAuth-v1' || !payload.document_ref || !Array.isArray(payload.allowed_origins)) {
    return { valid: false, code: 'MALFORMED_TOKEN', reason: 'Authorization payload missing required schema fields.' }
  }

  // Re-canonicalize to ensure deterministic verification
  const reCanonical = canonicalOwnerAuthJson(payload)
  const alg = parts[3] as 'ed25519' | 'hmac-sha256'
  let sigOk = false
  if (alg === 'ed25519') {
    const ed = getOrgEd25519Keypair()
    if (ed) {
      try {
        sigOk = crypto.verify(null, Buffer.from(reCanonical, 'utf8'), ed.publicKey, b64UrlDecode(parts[2]))
      } catch {
        sigOk = false
      }
    }
  } else if (alg === 'hmac-sha256') {
    const candidates = [
      (process.env.TREPATH_OWNER_AUTH_SECRET || '').trim(),
      (process.env.TREPATH_WORKER_HMAC_SECRET || '').trim()
    ].filter(Boolean)
    const supplied = b64UrlDecode(parts[2])
    sigOk = candidates.some(secret => {
      const expected = crypto.createHmac('sha256', secret).update(reCanonical, 'utf8').digest()
      return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected)
    })
  }
  if (!sigOk) {
    return { valid: false, code: 'INVALID_SIGNATURE', reason: 'Cryptographic signature verification on authorization_token failed.' }
  }

  const expMs = Date.parse(payload.expires_at)
  if (!Number.isFinite(expMs) || Date.now() > expMs) {
    return { valid: false, code: 'EXPIRED', reason: `Authorization ${payload.document_ref} expired at ${payload.expires_at}.` }
  }

  if (revokedRefs.has(payload.document_ref)) {
    return { valid: false, code: 'REVOKED', reason: `Authorization ${payload.document_ref} has been revoked.` }
  }

  const allowedOrigins = new Set(payload.allowed_origins)
  const allowedPrefixes = payload.allowed_path_prefixes || ['/']
  const hostnames: string[] = []

  for (const t of targets) {
    let u: URL
    try {
      u = new URL(t.includes('://') ? t : `https://${t}`)
    } catch {
      return { valid: false, code: 'SCOPE_VIOLATION', reason: `Invalid target URL syntax: ${t}` }
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return { valid: false, code: 'SCOPE_VIOLATION', reason: `Unsupported protocol ${u.protocol} on target ${t}` }
    }
    if (isBlockedInternalHostname(u.hostname)) {
      return { valid: false, code: 'SCOPE_VIOLATION', reason: `Target host ${u.hostname} is private/loopback and blocked for remote active scanning.` }
    }
    if (!allowedOrigins.has(u.origin)) {
      return {
        valid: false,
        code: 'SCOPE_VIOLATION',
        reason: `Target origin ${u.origin} is outside signed authorization scope [${Array.from(allowedOrigins).join(', ')}].`
      }
    }
    const pathOk = allowedPrefixes.some(p => u.pathname === p || u.pathname.startsWith(p))
    if (!pathOk) {
      return {
        valid: false,
        code: 'SCOPE_VIOLATION',
        reason: `Target path ${u.pathname} is outside signed path scope [${allowedPrefixes.join(', ')}].`
      }
    }
    hostnames.push(u.hostname.toLowerCase())
  }

  return {
    valid: true,
    code: 'AUTHORIZED',
    reason: `Cryptographically verified (${alg}) for ${payload.document_ref} (${targets.length} target(s)).`,
    payload,
    alg,
    allowed_hostnames: Array.from(new Set(hostnames)),
    token_sha256: crypto.createHash('sha256').update(raw, 'utf8').digest('hex')
  }
}
