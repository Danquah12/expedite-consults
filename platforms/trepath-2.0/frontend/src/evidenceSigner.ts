import crypto from 'node:crypto'
import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'
import { writePrivateJson, writePrivateText } from './blobStore.js'

/**
 * Shared RFC 8032 Ed25519 manifest signer & Vercel Private Blob bundle persister.
 * Keeps canonical JSON serialization, SHA-256 hashing, and detached bundle output
 * uniform across benchmark, active authorized, and passive workflows.
 */

export function sha256Hex(input: string | Buffer): string {
  return crypto.createHash('sha256').update(input).digest('hex')
}

export function canonicalJson(obj: unknown): string {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj)
  if (Array.isArray(obj)) return '[' + obj.map(canonicalJson).join(',') + ']'
  const keys = Object.keys(obj as Record<string, unknown>).sort()
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalJson((obj as Record<string, unknown>)[k])).join(',') + '}'
}

export function loadPersistentOrgSigningKey() {
  const b64 = (process.env.TREPATH_ED25519_PRIVATE_KEY_B64 || '').trim()
  const keyId = (process.env.TREPATH_ED25519_KEY_ID || TREPATH_BUILD_MANIFEST.trust_anchor_key_id).trim()
  if (b64) {
    const privPem = Buffer.from(b64, 'base64').toString('utf8').trim()
    const privateKey = crypto.createPrivateKey(privPem)
    const publicKey = crypto.createPublicKey(privateKey)
    return { privateKey, publicKey, keyId, isPersistentOrgKey: true }
  }
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519')
  return { privateKey, publicKey, keyId: `EPHEMERAL-${crypto.randomUUID().slice(0, 8)}`, isPersistentOrgKey: false }
}

export async function signAndPersistEvidenceBundle(params: {
  scanId: number
  mode: string
  manifestObject: Record<string, unknown>
  origin?: string
  skipBlobPersist?: boolean
}) {
  const origin = (params.origin || 'https://trepath-2-0.vercel.app').replace(/\/$/, '')
  const signing = loadPersistentOrgSigningKey()
  const canonicalManifestJson = canonicalJson(params.manifestObject)
  const manifestSha256 = sha256Hex(canonicalManifestJson)
  const sigBuf = crypto.sign(null, Buffer.from(canonicalManifestJson, 'utf8'), signing.privateKey)
  const signatureVerified = crypto.verify(null, Buffer.from(canonicalManifestJson, 'utf8'), signing.publicKey, sigBuf)
  const pubPem = signing.publicKey.export({ type: 'spki', format: 'pem' }).toString().trim()
  const pubDer = signing.publicKey.export({ type: 'spki', format: 'der' })
  const sigB64 = sigBuf.toString('base64')

  const bundleFilename = `scan-${params.scanId}-evidence.bundle.json`
  const pubkeyFilename = `scan-${params.scanId}-ed25519-pub.pem`
  const sigFilename = `scan-${params.scanId}-manifest.sig`

  let persistedInBlob = false
  if (!params.skipBlobPersist) {
    const basePrefix = `trepath-bundles/scan-${params.scanId}`
    const saved = await Promise.all([
      writePrivateText(`${basePrefix}/${bundleFilename}`, canonicalManifestJson, 'application/json; charset=utf-8'),
      writePrivateText(`${basePrefix}/${pubkeyFilename}`, `${pubPem}\n`, 'application/x-pem-file; charset=utf-8'),
      writePrivateText(`${basePrefix}/${sigFilename}`, `${sigB64}\n`, 'text/plain; charset=utf-8'),
      writePrivateJson(`${basePrefix}/metadata.json`, {
        scan_id: params.scanId,
        mode: params.mode,
        platform_version: TREPATH_BUILD_MANIFEST.platform_version,
        signing_key_id: signing.keyId,
        manifest_sha256: manifestSha256,
        created_at: new Date().toISOString()
      })
    ]).catch(() => [null])
    persistedInBlob = Boolean(saved[0])
  }

  const cryptographicEvidence = {
    bundle_filename: bundleFilename,
    pubkey_filename: pubkeyFilename,
    sig_filename: sigFilename,
    persisted_in_blob_store: persistedInBlob,
    signing_key_id: signing.keyId,
    is_persistent_org_key: signing.isPersistentOrgKey,
    trust_anchor_url: TREPATH_BUILD_MANIFEST.trust_anchor_public_url,
    canonical_manifest_sha256: manifestSha256,
    manifest_byte_length: Buffer.byteLength(canonicalManifestJson, 'utf8'),
    signature_algorithm: 'Ed25519 (RFC 8032 / RFC 8410 SPKI)',
    ed25519_public_key_spki_bytes: pubDer.length,
    ed25519_public_key_fingerprint_sha256: sha256Hex(pubDer),
    ed25519_public_key_pem: pubPem,
    ed25519_signature_base64: sigB64,
    ed25519_signature_hex: sigBuf.toString('hex'),
    signature_self_verified: signatureVerified,
    key_provenance: signing.isPersistentOrgKey
      ? `PERSISTENT_ORGANIZATIONAL_ED25519_KEY (${signing.keyId} - Expedite Consults Ltd Trust Anchor)`
      : 'EPHEMERAL_KEY',
    assurance_tier_1: signing.isPersistentOrgKey ? 'PERSISTENT_ORG_ED25519_SIGNED_AND_SELF_VERIFIED' : 'RUNTIME_EPHEMERAL_ED25519_SIGNED',
    assurance_tier_2: persistedInBlob ? 'DETACHED_BUNDLE_PERSISTED_AND_WELL_KNOWN_TRUST_ANCHOR_READY' : 'DETACHED_BUNDLE_READY',
    assurance_tier_3: 'EXTERNAL_INDEPENDENT_AUDITOR_VERIFICATION_PENDING',
    offline_verify_command: `node trepath-verify-evidence.mjs --bundle ${bundleFilename} --pubkey ${pubkeyFilename} --sig ${sigFilename} --test-tamper`,
    trust_anchor_verify_api: `POST ${origin}/api/crypto/trust-anchor`,
    detached_download_urls: {
      bundle: `${origin}/api/evidence/bundle?scan_id=${params.scanId}&file=bundle`,
      pubkey: `${origin}/api/evidence/bundle?scan_id=${params.scanId}&file=pubkey`,
      sig: `${origin}/api/evidence/bundle?scan_id=${params.scanId}&file=sig`,
      verifier: `${origin}/api/evidence/bundle?scan_id=${params.scanId}&file=verifier`
    }
  }

  return { canonicalManifestJson, manifestSha256, signatureVerified, cryptographicEvidence }
}
