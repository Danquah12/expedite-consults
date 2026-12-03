import crypto from 'node:crypto'
import { canonicalJson, sha256Hex } from './evidenceSigner.js'

export type AttestationDisposition = 'APPROVED' | 'APPROVED_WITH_CONDITIONS' | 'REJECTED'

export interface ExternalAttestationRequest {
  scan_id: number | string
  canonical_manifest_sha256: string
  reviewer_name: string
  reviewer_org: string
  reviewer_role?: string
  disposition: AttestationDisposition
  notes?: string
  reviewed_at: string
  reviewer_public_key_pem: string
  ed25519_cosignature_base64: string
}

export interface VerifiedExternalAttestation {
  schema: 'TrePath-ExternalAttestation-v1'
  scan_id: number
  canonical_manifest_sha256: string
  reviewer_name: string
  reviewer_org: string
  reviewer_role: string
  disposition: AttestationDisposition
  notes: string
  reviewed_at: string
  reviewer_public_key_pem: string
  reviewer_key_fingerprint_sha256: string
  ed25519_cosignature_base64: string
  cosignature_sha256: string
  attestation_payload_sha256: string
  signature_valid: true
  verified_independently_from_org_key: true
  verified_at: string
}

export type ExternalAttestationOutcome =
  | { ok: true; attestation: VerifiedExternalAttestation }
  | { ok: false; httpStatus: 400 | 403; code: string; error: string }

const VALID_DISPOSITIONS = new Set<string>(['APPROVED', 'APPROVED_WITH_CONDITIONS', 'REJECTED'])

export function buildCanonicalAttestationPayload(input: {
  scan_id: number
  canonical_manifest_sha256: string
  reviewer_name: string
  reviewer_org: string
  reviewer_role?: string
  disposition: AttestationDisposition
  notes?: string
  reviewed_at: string
}): string {
  return canonicalJson({
    schema: 'TrePath-ExternalAttestation-v1',
    scan_id: input.scan_id,
    canonical_manifest_sha256: input.canonical_manifest_sha256.toLowerCase(),
    reviewer_name: input.reviewer_name.trim(),
    reviewer_org: input.reviewer_org.trim(),
    reviewer_role: (input.reviewer_role || 'Independent External Security Auditor').trim(),
    disposition: input.disposition,
    notes: (input.notes || '').trim(),
    reviewed_at: input.reviewed_at.trim()
  })
}

export function verifyExternalReviewerAttestation(
  req: Partial<ExternalAttestationRequest>,
  orgKeyFingerprintSha256: string | null
): ExternalAttestationOutcome {
  const scanIdNum = Number(String(req.scan_id ?? '').replace(/[^0-9]/g, ''))
  if (!Number.isInteger(scanIdNum) || scanIdNum <= 0) {
    return { ok: false, httpStatus: 400, code: 'INVALID_SCAN_ID', error: 'A positive numeric scan_id is required.' }
  }

  const manifestSha = String(req.canonical_manifest_sha256 || '').trim().toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(manifestSha)) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_MANIFEST_SHA256',
      error: 'canonical_manifest_sha256 must be a 64-character lowercase SHA-256 hex digest.'
    }
  }

  const reviewerName = String(req.reviewer_name || '').trim()
  const reviewerOrg = String(req.reviewer_org || '').trim()
  const reviewerRole = String(req.reviewer_role || 'Independent External Security Auditor').trim()
  const notes = String(req.notes || '').trim()
  const reviewedAt = String(req.reviewed_at || '').trim()
  const disposition = String(req.disposition || '').trim() as AttestationDisposition

  if (reviewerName.length < 2 || reviewerOrg.length < 2) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'MISSING_REVIEWER_IDENTITY',
      error: 'reviewer_name and reviewer_org are required.'
    }
  }
  if (!VALID_DISPOSITIONS.has(disposition)) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_DISPOSITION',
      error: 'disposition must be APPROVED, APPROVED_WITH_CONDITIONS, or REJECTED.'
    }
  }
  if (!reviewedAt || Number.isNaN(Date.parse(reviewedAt))) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_REVIEWED_AT',
      error: 'reviewed_at must be a valid ISO-8601 timestamp.'
    }
  }

  const pubPem = String(req.reviewer_public_key_pem || '').trim()
  const sigB64 = String(req.ed25519_cosignature_base64 || '').trim()
  if (!pubPem || !sigB64) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'MISSING_SIGNATURE_MATERIAL',
      error: 'reviewer_public_key_pem and ed25519_cosignature_base64 are required.'
    }
  }

  let pubKey: crypto.KeyObject
  let pubDer: Buffer
  try {
    pubKey = crypto.createPublicKey(pubPem)
    if (pubKey.asymmetricKeyType !== 'ed25519') {
      return {
        ok: false,
        httpStatus: 400,
        code: 'UNSUPPORTED_KEY_TYPE',
        error: `External reviewer public key must be Ed25519 (got ${pubKey.asymmetricKeyType || 'unknown'}).`
      }
    }
    pubDer = pubKey.export({ type: 'spki', format: 'der' })
  } catch {
    return {
      ok: false,
      httpStatus: 400,
      code: 'MALFORMED_PUBLIC_KEY',
      error: 'Failed to parse reviewer_public_key_pem as a valid SPKI Ed25519 public key.'
    }
  }

  const reviewerFingerprint = sha256Hex(pubDer)
  if (orgKeyFingerprintSha256 && reviewerFingerprint === orgKeyFingerprintSha256.toLowerCase()) {
    return {
      ok: false,
      httpStatus: 403,
      code: 'SELF_ATTESTATION_FORBIDDEN',
      error:
        'Self-attestation rejected: reviewer_public_key_pem matches the platform organizational Ed25519 signing key. An independent external keypair is required.'
    }
  }

  const canonicalPayload = buildCanonicalAttestationPayload({
    scan_id: scanIdNum,
    canonical_manifest_sha256: manifestSha,
    reviewer_name: reviewerName,
    reviewer_org: reviewerOrg,
    reviewer_role: reviewerRole,
    disposition,
    notes,
    reviewed_at: reviewedAt
  })

  const sigBuf = Buffer.from(sigB64, 'base64')
  const valid =
    sigBuf.length === 64 &&
    crypto.verify(null, Buffer.from(canonicalPayload, 'utf8'), pubKey, sigBuf)

  if (!valid) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_ED25519_COSIGNATURE',
      error: 'Ed25519 co-signature verification failed against canonical TrePath-ExternalAttestation-v1 payload.'
    }
  }

  return {
    ok: true,
    attestation: {
      schema: 'TrePath-ExternalAttestation-v1',
      scan_id: scanIdNum,
      canonical_manifest_sha256: manifestSha,
      reviewer_name: reviewerName,
      reviewer_org: reviewerOrg,
      reviewer_role: reviewerRole,
      disposition,
      notes,
      reviewed_at: reviewedAt,
      reviewer_public_key_pem: pubKey.export({ type: 'spki', format: 'pem' }).toString().trim(),
      reviewer_key_fingerprint_sha256: reviewerFingerprint,
      ed25519_cosignature_base64: sigB64,
      cosignature_sha256: sha256Hex(sigBuf),
      attestation_payload_sha256: sha256Hex(canonicalPayload),
      signature_valid: true,
      verified_independently_from_org_key: true,
      verified_at: new Date().toISOString()
    }
  }
}
