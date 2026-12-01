#!/usr/bin/env node
/**
 * TrePath Standalone Detached Cryptographic Evidence Verifier (TP225.0 Directive #9)
 * Zero external dependencies — uses only Node.js built-in node:crypto and node:fs.
 *
 * Usage:
 *   node trepath-verify-evidence.mjs --bundle scan-123-evidence.bundle.json --pubkey scan-123-ed25519-pub.pem --sig scan-123-manifest.sig [--test-tamper]
 */
import crypto from 'node:crypto'
import fs from 'node:fs'

function parseArgs(argv) {
  const out = { testTamper: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--bundle') out.bundle = argv[++i]
    else if (a === '--pubkey') out.pubkey = argv[++i]
    else if (a === '--sig') out.sig = argv[++i]
    else if (a === '--test-tamper') out.testTamper = true
  }
  return out
}

const args = parseArgs(process.argv.slice(2))
if (!args.bundle || !args.pubkey || !args.sig) {
  console.error(
    JSON.stringify(
      {
        valid: false,
        error: 'MISSING_ARGUMENTS',
        usage: 'node trepath-verify-evidence.mjs --bundle <bundle.json> --pubkey <pub.pem> --sig <manifest.sig> [--test-tamper]'
      },
      null,
      2
    )
  )
  process.exit(2)
}

const bundleText = fs.readFileSync(args.bundle, 'utf8')
const pubKeyPem = fs.readFileSync(args.pubkey, 'utf8').trim()
const sigB64 = fs.readFileSync(args.sig, 'utf8').trim()

const canonicalBytes = Buffer.from(bundleText, 'utf8')
const computedSha256 = crypto.createHash('sha256').update(canonicalBytes).digest('hex')
const pubKeyObj = crypto.createPublicKey(pubKeyPem)
const sigBytes = Buffer.from(sigB64, 'base64')
const spkiDer = pubKeyObj.export({ type: 'spki', format: 'der' })
const pubKeyFingerprint = crypto.createHash('sha256').update(spkiDer).digest('hex')

const signatureVerified = crypto.verify(null, canonicalBytes, pubKeyObj, sigBytes)

let parsedMeta = {}
try {
  const j = JSON.parse(bundleText)
  parsedMeta = {
    scan_id: j.scan_id ?? null,
    platform_version: j.platform_version ?? null,
    schema_version: j.schema_version ?? null
  }
} catch {
  parsedMeta = { scan_id: null, parse_warning: 'BUNDLE_NOT_VALID_JSON' }
}

const result = {
  valid: signatureVerified,
  ...parsedMeta,
  bytes: canonicalBytes.length,
  sha256: computedSha256,
  public_key_fingerprint_sha256: pubKeyFingerprint,
  signature_verified: signatureVerified,
  verified_at: new Date().toISOString()
}

if (args.testTamper) {
  const tamperedBytes = Buffer.from(canonicalBytes)
  const flipIdx = Math.min(10, tamperedBytes.length - 1)
  tamperedBytes[flipIdx] = tamperedBytes[flipIdx] ^ 0x01
  const tamperedSha = crypto.createHash('sha256').update(tamperedBytes).digest('hex')
  const tamperedVerified = crypto.verify(null, tamperedBytes, pubKeyObj, sigBytes)
  result.tamper_test = {
    byte_flipped_index: flipIdx,
    tampered_sha256: tamperedSha,
    tampered_signature_verified: tamperedVerified,
    tamper_rejection_verified: tamperedVerified === false
  }
  if (!result.tamper_test.tamper_rejection_verified) {
    result.valid = false
  }
}

console.log(JSON.stringify(result, null, 2))
process.exit(result.valid ? 0 : 1)
