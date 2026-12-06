/**
 * External Independent Auditor Ed25519 Co-Signing CLI (`TP229-ATTEST`).
 *
 * Verifies a detached TrePath evidence bundle offline using the published organizational
 * Ed25519 key, signs `TrePath-ExternalAttestation-v1` with an independent auditor's Ed25519
 * private key, writes the signed attestation JSON, and optionally submits it to
 * `POST /api/evidence/attest`.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import { buildCanonicalAttestationPayload, type AttestationDisposition } from '../src/externalAttestation.js'

function argValue(flag: string): string | null {
  const idx = process.argv.indexOf(flag)
  return idx >= 0 && idx + 1 < process.argv.length ? process.argv[idx + 1] : null
}

async function main() {
  const bundlePath = argValue('--bundle')
  const pubPath = argValue('--pubkey')
  const sigPath = argValue('--sig')
  const keyPath = argValue('--key')
  const reviewer = argValue('--reviewer')
  const org = argValue('--org')
  const disposition = (argValue('--disposition') || 'APPROVED') as AttestationDisposition
  const notes = argValue('--notes') || ''
  const scanIdArg = argValue('--scan-id')
  const outPath = argValue('--out')
  const postUrl = argValue('--post')

  if (!bundlePath || !pubPath || !sigPath) {
    console.error(
      'Usage: tsx scripts/trepath-cosign.ts --bundle <bundle.json> --pubkey <org-pub.pem> --sig <manifest.sig> [--key <reviewer-priv.pem> --reviewer <name> --org <org> --scan-id <id> --disposition APPROVED --out <out.json> --post <url>]'
    )
    process.exit(2)
  }

  const rawBundle = Buffer.from(fs.readFileSync(bundlePath, 'utf8'), 'utf8')
  const canonicalManifestSha256 = crypto.createHash('sha256').update(rawBundle).digest('hex')
  const orgPubKey = crypto.createPublicKey(fs.readFileSync(pubPath, 'utf8').trim())
  const orgSig = Buffer.from(fs.readFileSync(sigPath, 'utf8').trim(), 'base64')
  const orgVerified = crypto.verify(null, rawBundle, orgPubKey, orgSig)
  if (!orgVerified) {
    console.error('ABORT: Organizational Ed25519 signature verification failed on bundle.')
    process.exit(1)
  }

  if (!keyPath || !reviewer || !org) {
    console.log(JSON.stringify({ verified_bundle: true, canonical_manifest_sha256: canonicalManifestSha256, bytes: rawBundle.length }, null, 2))
    return
  }

  const parsed = JSON.parse(rawBundle.toString('utf8'))
  const scanId = Number(scanIdArg || parsed.scan_id || parsed.scan?.id || 0)
  const privKey = crypto.createPrivateKey(fs.readFileSync(keyPath, 'utf8').trim())
  const reviewerPubPem = crypto.createPublicKey(privKey).export({ type: 'spki', format: 'pem' }).toString().trim()
  const reviewedAt = new Date().toISOString()

  const payload = buildCanonicalAttestationPayload({
    scan_id: scanId,
    canonical_manifest_sha256: canonicalManifestSha256,
    reviewer_name: reviewer,
    reviewer_org: org,
    disposition,
    notes,
    reviewed_at: reviewedAt
  })
  const cosig = crypto.sign(null, Buffer.from(payload, 'utf8'), privKey).toString('base64')

  const record = {
    scan_id: scanId,
    canonical_manifest_sha256: canonicalManifestSha256,
    reviewer_name: reviewer.trim(),
    reviewer_org: org.trim(),
    disposition,
    notes: notes.trim(),
    reviewed_at: reviewedAt,
    reviewer_public_key_pem: reviewerPubPem,
    ed25519_cosignature_base64: cosig
  }

  if (outPath) fs.writeFileSync(outPath, JSON.stringify(record, null, 2))
  if (postUrl) {
    const resp = await fetch(postUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    })
    const json = await resp.json()
    console.log(JSON.stringify({ status: resp.status, response: json }, null, 2))
    if (!resp.ok) process.exit(1)
  } else {
    console.log(JSON.stringify(record, null, 2))
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
