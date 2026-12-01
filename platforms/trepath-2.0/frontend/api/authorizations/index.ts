import { readPrivateJson, writePrivateJson } from '../../src/blobStore.js'
import { TREPATH_BUILD_MANIFEST } from '../../src/buildManifest.js'
import {
  AUTHZ_LEDGER_BLOB,
  mintSignedOwnerAuthorization,
  verifyOperatorCredentials,
  verifyOwnerAuthorizationForTargets,
  type OwnerAuthorizationLedgerEntry
} from '../../src/ownerAuthorization.js'

/**
 * GET  /api/authorizations — list non-secret owner-authorization audit records
 * POST /api/authorizations — mint (operator-authenticated) or verify a signed TrePath-OwnerAuth-v1 token
 * DELETE /api/authorizations?document_ref=<id> — revoke an existing owner authorization (operator-authenticated)
 */

interface AuthzLedgerState {
  authorizations: OwnerAuthorizationLedgerEntry[]
}

export async function GET() {
  const ledger = await readPrivateJson<AuthzLedgerState>(AUTHZ_LEDGER_BLOB, { authorizations: [] })
  return Response.json(
    {
      schema: 'TrePath-OwnerAuthLedger-v1',
      platform_version: TREPATH_BUILD_MANIFEST.platform_version,
      count: (ledger.authorizations || []).length,
      authorizations: ledger.authorizations || []
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}

export async function POST(request: Request) {
  const rawBody = await request.text()
  let body: any = {}
  try {
    body = JSON.parse(rawBody || '{}')
  } catch {
    return Response.json({ error: 'Invalid JSON request body' }, { status: 400 })
  }

  const action = String(body?.action || 'mint').toLowerCase()

  if (action === 'verify') {
    const ledger = await readPrivateJson<AuthzLedgerState>(AUTHZ_LEDGER_BLOB, { authorizations: [] })
    const revoked = new Set((ledger.authorizations || []).filter(a => a.revoked).map(a => a.document_ref))
    const targets: string[] = Array.isArray(body.targets) ? body.targets.map((x: unknown) => String(x)) : []
    const res = verifyOwnerAuthorizationForTargets(String(body.authorization_token || ''), targets, revoked)
    return Response.json(res, { status: res.valid ? 200 : 403, headers: { 'Cache-Control': 'no-store' } })
  }

  // Minting requires authenticated operator secret / HMAC signature
  if (!verifyOperatorCredentials(request, rawBody)) {
    return Response.json(
      {
        error: 'UNAUTHORIZED_OPERATOR',
        detail: 'Minting signed owner authorizations requires X-TrePath-Operator-Secret or X-TrePath-Worker-Signature.'
      },
      { status: 401 }
    )
  }

  const allowedOrigins: string[] = Array.isArray(body.allowed_origins)
    ? body.allowed_origins.map((x: unknown) => String(x || '').trim()).filter(Boolean)
    : []
  if (allowedOrigins.length === 0 || !String(body.signed_by || '').trim()) {
    return Response.json(
      { error: 'Both signed_by and at least one origin in allowed_origins[] are required.' },
      { status: 400 }
    )
  }

  const minted = mintSignedOwnerAuthorization({
    document_ref: body.document_ref ? String(body.document_ref) : undefined,
    organization: body.organization ? String(body.organization) : undefined,
    signed_by: String(body.signed_by),
    allowed_origins: allowedOrigins,
    allowed_path_prefixes: Array.isArray(body.allowed_path_prefixes)
      ? body.allowed_path_prefixes.map((x: unknown) => String(x || '').trim()).filter(Boolean)
      : ['/'],
    ttl_hours: Number(body.ttl_hours) || 24
  })

  const ledger = await readPrivateJson<AuthzLedgerState>(AUTHZ_LEDGER_BLOB, { authorizations: [] })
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
      minted: true,
      ...minted
    },
    { status: 201, headers: { 'Cache-Control': 'no-store' } }
  )
}

export async function DELETE(request: Request) {
  const url = new URL(request.url)
  const docRef = (url.searchParams.get('document_ref') || '').trim()
  if (!verifyOperatorCredentials(request, docRef)) {
    return Response.json({ error: 'UNAUTHORIZED_OPERATOR' }, { status: 401 })
  }
  if (!docRef) {
    return Response.json({ error: 'document_ref query parameter required' }, { status: 400 })
  }
  const ledger = await readPrivateJson<AuthzLedgerState>(AUTHZ_LEDGER_BLOB, { authorizations: [] })
  const target = (ledger.authorizations || []).find(a => a.document_ref === docRef)
  if (!target) return Response.json({ error: `Authorization ${docRef} not found` }, { status: 404 })
  target.revoked = true
  target.revoked_at = new Date().toISOString()
  await writePrivateJson(AUTHZ_LEDGER_BLOB, ledger)
  return Response.json({ revoked: true, document_ref: docRef, revoked_at: target.revoked_at }, { status: 200 })
}
