import { TREPATH_BUILD_MANIFEST } from '../src/buildManifest.js'
import { isBlobConfigured } from '../src/blobStore.js'
import { isTrePathPostgresConfigured } from '../src/postgresStore.js'

export async function GET() {
  return Response.json(
    {
      status: 'ok',
      platform: TREPATH_BUILD_MANIFEST.platform_name,
      platform_version: TREPATH_BUILD_MANIFEST.platform_version,
      release_id: TREPATH_BUILD_MANIFEST.release_id,
      release_codename: TREPATH_BUILD_MANIFEST.release_codename,
      build_identifier: TREPATH_BUILD_MANIFEST.build_identifier,
      risk_policy_version: TREPATH_BUILD_MANIFEST.risk_policy_version,
      runtime: 'vercel-fluid-compute-node',
      workstation_dependency: false,
      durable_blob_connected: isBlobConfigured(),
      postgres_connected: isTrePathPostgresConfigured(),
      vercel_queues_enabled: true,
      firecracker_scanner_snapshot_configured: Boolean((process.env.TREPATH_SCANNER_SNAPSHOT_ID || '').trim()),
      timestamp: new Date().toISOString()
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}
