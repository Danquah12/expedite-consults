import { loadPersistentOrgSigningKey, sha256Hex } from '../../src/evidenceSigner.js'
import { readPrivateText, writePrivateJson } from '../../src/blobStore.js'
import { verifyExternalReviewerAttestation } from '../../src/externalAttestation.js'

/**
 * External Independent Reviewer Co-Signing & Attestation API (`TP227-A22`).
 *
 * POST /api/evidence/attest
 *   Verifies an independent external auditor's RFC 8032 Ed25519 co-signature over
 *   `TrePath-ExternalAttestation-v1`, explicitly forbids self-attestation using the
 *   platform's own organizational key (HTTP 403 SELF_ATTESTATION_FORBIDDEN), checks
 *   any persisted bundle metadata digest, and persists the attestation in Vercel Private Blob.
 *
 * GET /api/evidence/attest?scan_id=<id>
 *   Retrieves any persisted verified external attestation for the requested scan_id.
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const scanId = (url.searchParams.get('scan_id') || '').replace(/[^0-9]/g, '')
  if (!scanId) {
    return Response.json(
      { error: 'scan_id query parameter is required (GET /api/evidence/attest?scan_id=<id>)' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    )
  }
  const raw = await readPrivateText(`trepath-bundles/scan-${scanId}/external-attestation.json`).catch(() => null)
  if (!raw) {
    return Response.json(
      { attested: false, scan_id: Number(scanId), status: 'PENDING_EXTERNAL_ATTESTATION' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    )
  }
  try {
    return Response.json(
      { attested: true, attestation: JSON.parse(raw) },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch {
    return Response.json({ error: 'Stored attestation record is unreadable' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body: any = await request.json()
    const scanIdClean = String(body?.scan_id ?? '').replace(/[^0-9]/g, '')

    const signing = loadPersistentOrgSigningKey()
    const orgDer = signing.publicKey.export({ type: 'spki', format: 'der' })
    const orgFingerprint = signing.isPersistentOrgKey ? sha256Hex(orgDer) : null

    // Verify submitted canonical_manifest_sha256 against persisted bundle metadata if present
    let bundleCrossChecked = false
    if (scanIdClean) {
      const metaRaw = await readPrivateText(`trepath-bundles/scan-${scanIdClean}/metadata.json`).catch(() => null)
      if (metaRaw) {
        try {
          const meta = JSON.parse(metaRaw)
          const suppliedSha = String(body?.canonical_manifest_sha256 || '').trim().toLowerCase()
          if (meta?.manifest_sha256 && suppliedSha && meta.manifest_sha256.toLowerCase() !== suppliedSha) {
            return Response.json(
              {
                attested: false,
                code: 'MANIFEST_SHA256_MISMATCH',
                error: 'Supplied canonical_manifest_sha256 does not match the persisted scan bundle manifest SHA-256.',
                expected_manifest_sha256: meta.manifest_sha256,
                supplied_manifest_sha256: suppliedSha
              },
              { status: 409, headers: { 'Cache-Control': 'no-store' } }
            )
          }
          bundleCrossChecked = true
        } catch {
          /* ignore malformed metadata */
        }
      }
    }

    const outcome = verifyExternalReviewerAttestation(body, orgFingerprint)
    if (!outcome.ok) {
      return Response.json(
        { attested: false, code: outcome.code, error: outcome.error },
        { status: outcome.httpStatus, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const saved = await writePrivateJson(
      `trepath-bundles/scan-${outcome.attestation.scan_id}/external-attestation.json`,
      outcome.attestation
    ).catch(() => null)

    return Response.json(
      {
        attested: true,
        bundle_manifest_cross_checked: bundleCrossChecked,
        persisted_in_blob_store: Boolean(saved),
        attestation: outcome.attestation
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (err: unknown) {
    console.error('[trepath/api/evidence/attest] POST error:', err)
    return Response.json({ attested: false, error: 'Attestation verification failed' }, { status: 500 })
  }
}
