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
        usage: 'GET /api/evidence/bundle?scan_id=<id>&file=bundle|pubkey|sig|metadata'
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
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
