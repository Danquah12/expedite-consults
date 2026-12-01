import { readPrivateText, listPrivatePrefix } from '../../src/blobStore.js'
import { TREPATH_BUILD_MANIFEST } from '../../src/buildManifest.js'

/**
 * TrePath — Detached Cryptographic Evidence Bundle Download API (P0-16 / TP222-AT-014 & TP222-AT-015)
 * Allows external independent auditors to download:
 *   - scan-<id>-evidence.bundle.json
 *   - scan-<id>-ed25519-pub.pem
 *   - scan-<id>-manifest.sig
 * directly by scan_id from Vercel Private Blob storage for offline verification.
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const scanId = (url.searchParams.get('scan_id') || '').replace(/[^0-9]/g, '')
  const fileKind = (url.searchParams.get('file') || 'metadata').toLowerCase()

  if (!scanId) {
    const blobs = await listPrivatePrefix('trepath-bundles/')
    const scanIds = Array.from(
      new Set(
        blobs
          .map(b => b.pathname.match(/trepath-bundles\/scan-(\d+)\//)?.[1])
          .filter(Boolean)
      )
    )
    return Response.json(
      {
        schema: `TrePath-DetachedBundleDirectory-v${TREPATH_BUILD_MANIFEST.platform_version}`,
        available_scan_ids: scanIds,
        usage: 'GET /api/evidence/bundle?scan_id=<id>&file=bundle|pubkey|sig|metadata|verifier'
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  if (fileKind === 'verifier') {
    const verifierScript = `#!/usr/bin/env node
// TrePath ${TREPATH_BUILD_MANIFEST.platform_version} Standalone Detached Ed25519 Evidence Verifier
import crypto from 'node:crypto';
import fs from 'node:fs';
const args = process.argv.slice(2);
const get = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const bundlePath = get('--bundle'), pubPath = get('--pubkey'), sigPath = get('--sig');
if (!bundlePath || !pubPath || !sigPath) { console.error('Usage: node trepath-verify-evidence.mjs --bundle <json> --pubkey <pem> --sig <sig> [--test-tamper]'); process.exit(2); }
const bytes = Buffer.from(fs.readFileSync(bundlePath, 'utf8'), 'utf8');
const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
const pub = crypto.createPublicKey(fs.readFileSync(pubPath, 'utf8').trim());
const sig = Buffer.from(fs.readFileSync(sigPath, 'utf8').trim(), 'base64');
const signature_verified = crypto.verify(null, bytes, pub, sig);
const out = { valid: signature_verified, bytes: bytes.length, sha256, signature_verified };
if (args.includes('--test-tamper')) {
  const tampered = Buffer.from(bytes);
  tampered[Math.min(10, tampered.length - 1)] ^= 0x01;
  out.tamper_rejection_verified = !crypto.verify(null, tampered, pub, sig);
}
console.log(JSON.stringify(out, null, 2));
process.exit(out.valid ? 0 : 1);
`
    return new Response(verifierScript, {
      status: 200,
      headers: {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Content-Disposition': 'attachment; filename="trepath-verify-evidence.mjs"',
        'Cache-Control': 'no-store'
      }
    })
  }

  const basePrefix = `trepath-bundles/scan-${scanId}`

  if (fileKind === 'metadata') {
    const metaText = await readPrivateText(`${basePrefix}/metadata.json`)
    if (!metaText) {
      return Response.json({ error: `No persisted evidence bundle found for Scan #${scanId}` }, { status: 404 })
    }
    return new Response(metaText, {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    })
  }

  const fileMap: Record<string, { blobName: string; downloadName: string; contentType: string }> = {
    bundle: {
      blobName: `${basePrefix}/scan-${scanId}-evidence.bundle.json`,
      downloadName: `scan-${scanId}-evidence.bundle.json`,
      contentType: 'application/json; charset=utf-8'
    },
    pubkey: {
      blobName: `${basePrefix}/scan-${scanId}-ed25519-pub.pem`,
      downloadName: `scan-${scanId}-ed25519-pub.pem`,
      contentType: 'application/x-pem-file; charset=utf-8'
    },
    sig: {
      blobName: `${basePrefix}/scan-${scanId}-manifest.sig`,
      downloadName: `scan-${scanId}-manifest.sig`,
      contentType: 'text/plain; charset=utf-8'
    }
  }

  const selected = fileMap[fileKind]
  if (!selected) {
    return Response.json({ error: 'Invalid file parameter. Use bundle, pubkey, sig, or metadata.' }, { status: 400 })
  }

  const content = await readPrivateText(selected.blobName)
  if (content === null) {
    return Response.json({ error: `Artifact ${selected.downloadName} not found for Scan #${scanId}` }, { status: 404 })
  }

  return new Response(content, {
    status: 200,
    headers: {
      'Content-Type': selected.contentType,
      'Content-Disposition': `attachment; filename="${selected.downloadName}"`,
      'Cache-Control': 'no-store'
    }
  })
}
