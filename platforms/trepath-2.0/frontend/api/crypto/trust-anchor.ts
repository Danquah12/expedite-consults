import crypto from 'node:crypto'

function getPersistentKeyMaterial() {
  const b64 = (process.env.TREPATH_ED25519_PRIVATE_KEY_B64 || '').trim()
  const keyId = (process.env.TREPATH_ED25519_KEY_ID || 'TP-ORG-ED25519-2026-01').trim()
  if (!b64) return null
  const privPem = Buffer.from(b64, 'base64').toString('utf8').trim()
  const privateKey = crypto.createPrivateKey(privPem)
  const publicKey = crypto.createPublicKey(privateKey)
  const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }).toString().trim()
  const publicKeyDer = publicKey.export({ type: 'spki', format: 'der' })
  const fingerprint = crypto.createHash('sha256').update(publicKeyDer).digest('hex')
  return { keyId, publicKey, publicKeyPem, spkiBytes: publicKeyDer.length, fingerprint }
}

export async function GET() {
  try {
    const km = getPersistentKeyMaterial()
    if (!km) {
      return Response.json(
        { error: 'Persistent Ed25519 organizational signing identity not configured in environment.' },
        { status: 503 }
      )
    }
    return Response.json(
      {
        schema: 'TrePath-TrustAnchor-v2.21.0',
        organization: 'Expedite Consults Ltd',
        key_id: km.keyId,
        algorithm: 'Ed25519 (RFC 8032 / RFC 8410 SPKI)',
        status: 'ACTIVE',
        revoked_key_ids: [],
        spki_der_bytes: km.spkiBytes,
        public_key_fingerprint_sha256: km.fingerprint,
        public_key_pem: km.publicKeyPem,
        public_key_url: 'https://trepath-2-0.vercel.app/.well-known/trepath-pubkey.pem',
        retrieved_at: new Date().toISOString()
      },
      { status: 200, headers: { 'Cache-Control': 'public, max-age=300' } }
    )
  } catch (err: unknown) {
    console.error('[trepath/api/crypto/trust-anchor] GET error:', err)
    return Response.json({ error: 'Failed to load trust anchor' }, { status: 500 })
  }
}

/**
 * Independent Offline-Equivalent Bundle Verifier Endpoint (TP-AT-010 & TP-AT-011):
 * Verifies BOTH: (1) SHA-256 + RFC 8032 Ed25519 mathematical integrity AND
 * (2) Whether the signing public key matches the persistent Expedite Consults Ltd trust anchor!
 */
export async function POST(request: Request) {
  try {
    const body: any = await request.json()
    const manifestJson = String(body?.canonical_manifest_json || '')
    const sigB64 = String(body?.ed25519_signature_base64 || '').trim()
    const suppliedPubPem = String(body?.ed25519_public_key_pem || '').trim()
    const expectedSha256 = body?.expected_manifest_sha256 ? String(body.expected_manifest_sha256).trim() : null

    if (!manifestJson || !sigB64 || !suppliedPubPem) {
      return Response.json(
        { error: 'canonical_manifest_json, ed25519_signature_base64, and ed25519_public_key_pem are required' },
        { status: 400 }
      )
    }

    const recomputedSha256 = crypto.createHash('sha256').update(manifestJson, 'utf8').digest('hex')
    const shaMatchesExpected = expectedSha256 ? recomputedSha256 === expectedSha256 : true

    let suppliedPubKey: crypto.KeyObject
    let suppliedDer: Buffer
    try {
      suppliedPubKey = crypto.createPublicKey(suppliedPubPem)
      suppliedDer = suppliedPubKey.export({ type: 'spki', format: 'der' })
    } catch {
      return Response.json(
        {
          verified: false,
          signature_valid: false,
          trust_anchor_identity_verified: false,
          disposition: 'REJECTED_MALFORMED_PUBLIC_KEY'
        },
        { status: 200 }
      )
    }

    const suppliedFingerprint = crypto.createHash('sha256').update(suppliedDer).digest('hex')
    const sigBuf = Buffer.from(sigB64, 'base64')
    const signatureValid =
      sigBuf.length === 64 && crypto.verify(null, Buffer.from(manifestJson, 'utf8'), suppliedPubKey, sigBuf)

    const anchor = getPersistentKeyMaterial()
    const trustAnchorMatch = Boolean(anchor && anchor.fingerprint === suppliedFingerprint)

    const disposition = !shaMatchesExpected
      ? 'REJECTED_DIGEST_MISMATCH'
      : !signatureValid
      ? 'REJECTED_INVALID_OR_TAMPERED_SIGNATURE'
      : !trustAnchorMatch
      ? 'REJECTED_UNTRUSTED_SIGNING_KEY_IDENTITY'
      : 'VERIFIED_PERSISTENT_TRUST_ANCHOR_AUTHENTIC'

    return Response.json(
      {
        verified: shaMatchesExpected && signatureValid && trustAnchorMatch,
        disposition,
        recomputed_manifest_sha256: recomputedSha256,
        sha256_matches_expected: shaMatchesExpected,
        signature_valid: signatureValid,
        supplied_key_spki_bytes: suppliedDer.length,
        supplied_key_fingerprint_sha256: suppliedFingerprint,
        trust_anchor_key_id: anchor?.keyId || null,
        trust_anchor_fingerprint_sha256: anchor?.fingerprint || null,
        trust_anchor_identity_verified: trustAnchorMatch,
        verified_at: new Date().toISOString()
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (err: unknown) {
    console.error('[trepath/api/crypto/trust-anchor] POST error:', err)
    return Response.json({ error: 'Verification failed' }, { status: 500 })
  }
}
