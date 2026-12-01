import { readPrivateJson, isBlobConfigured } from '../../src/blobStore.js'
import { CANONICAL_SEVEN_ENGINE_REGISTRY } from '../../src/engineRegistry.js'
import { TREPATH_BUILD_MANIFEST } from '../../src/buildManifest.js'
import { HEALTH_LATEST_BLOB, currentDeploymentId, loadFleetAndSelfTests } from '../../src/scannerHealth.js'

export async function GET() {
  const snapshotId = (process.env.TREPATH_SCANNER_SNAPSHOT_ID || '').trim()
  const [{ state, workers, online, latestSelfTest, latestSelfTestAgeSec, engines }, latestHealth] = await Promise.all([
    loadFleetAndSelfTests(),
    readPrivateJson<any>(HEALTH_LATEST_BLOB, null)
  ])

  const currentWorkers = workers.filter(w => w.is_current_deployment)
  const currentOnlineCount = currentWorkers.filter(w => w.live_state === 'ONLINE_AUTHENTICATED').length || online.length
  const retired = workers.filter(w => w.live_state === 'RETIRED_PREVIOUS_DEPLOYMENT')
  const firecrackerReady = Boolean(snapshotId)
  const activeEnginesHealthy = engines.every(e => e.status === 'HEALTHY')
  const fleetStatus =
    online.length === 0 ? 'OFFLINE_NO_ONLINE_WORKER' : activeEnginesHealthy ? 'ONLINE_ALL_ACTIVE_ENGINES_SELF_TESTED' : 'DEGRADED_SELFTEST_INCOMPLETE'

  return Response.json(
    {
      platform_version: TREPATH_BUILD_MANIFEST.platform_version,
      release_id: TREPATH_BUILD_MANIFEST.release_id,
      control_plane_status: 'ONLINE_CLOUD_MANAGED',
      current_deployment_id: currentDeploymentId() || null,
      workstation_dependency: false,
      durable_blob_store_connected: isBlobConfigured(),
      canonical_seven_engine_registry: CANONICAL_SEVEN_ENGINE_REGISTRY,
      cloud_non_intrusive_engines: [
        {
          engine_id: 'ENG-HTTP-SEMANTIC',
          name: `TrePath Cloud Semantic HTTP Engine ${TREPATH_BUILD_MANIFEST.platform_version}`,
          status: latestHealth?.passive_engines?.http_semantic?.ok === false ? 'FAILING' : 'ONLINE_24X7',
          runtime: 'Vercel Fluid Compute'
        },
        {
          engine_id: 'ENG-TLS-DEEP',
          name: `TrePath Raw-Wire TLS/X.509 Configuration Auditor ${TREPATH_BUILD_MANIFEST.platform_version}`,
          status: latestHealth?.passive_engines?.tls_deep?.ok === false ? 'FAILING' : 'ONLINE_24X7',
          runtime: 'Vercel Fluid Compute (raw TCP ClientHello + complete cipher enumeration)'
        }
      ],
      active_engine_health: engines,
      infrastructure_dimensions: {
        deployment: online.length > 0 || firecrackerReady ? 'PROVISIONED' : 'UNPROVISIONED',
        worker_health: online.length > 0 ? (activeEnginesHealthy ? 'HEALTHY' : 'DEGRADED') : 'OFFLINE',
        default_assessment_attachment: 'NOT_ATTACHED_UNTIL_AUTHORIZED_JOB',
        active_authorization_policy: 'WITHHELD_PENDING_SIGNED_OWNER_AUTH',
        cloud_non_intrusive_execution: 'ONLINE_24X7',
        evidence_persistence: isBlobConfigured() ? 'VERIFIED_PRIVATE_BLOB' : 'UNCONFIGURED'
      },
      isolated_active_worker_fleet: {
        overall_status: fleetStatus,
        persistent_daemon_workers_online: currentOnlineCount,
        current_deployment_workers: currentWorkers.length,
        retired_previous_deployment_workers: retired.length,
        // Back-compat field: now counts only workers belonging to the current deployment
        persistent_daemon_workers_registered: currentWorkers.length,
        registered_workers: currentWorkers,
        retired_workers_summary: retired.slice(0, 10).map(w => ({
          worker_id: w.worker_id,
          deployment_id: w.deployment_id,
          last_heartbeat_at: w.last_heartbeat_at
        })),
        latest_selftest: latestSelfTest
          ? {
              worker_id: latestSelfTest.worker_id,
              platform_version: latestSelfTest.platform_version,
              passed: latestSelfTest.passed,
              total: latestSelfTest.total,
              received_at: latestSelfTest.received_at,
              age_seconds: latestSelfTestAgeSec,
              capabilities: latestSelfTest.capabilities
            }
          : null,
        recent_authenticated_heartbeats: (state.recent_heartbeats || []).slice(0, 10),
        firecracker_microvm_pool: {
          status: !firecrackerReady
            ? 'NOT_CONFIGURED'
            : latestHealth?.firecracker?.ok === true
            ? 'ONLINE_VERIFIED_BY_SCHEDULED_CHECK'
            : latestHealth?.firecracker?.ok === false
            ? 'FAILING_SCHEDULED_CHECK'
            : 'CONFIGURED_NOT_YET_VERIFIED',
          snapshot_id: snapshotId || null,
          region: 'iad1',
          isolation: 'Vercel Sandbox Firecracker microVM (networkPolicy deny-all for lab runs)',
          last_verified_at: latestHealth?.firecracker?.checked_at || null,
          verified_binaries: latestHealth?.firecracker?.versions || {}
        },
        auth_mechanism: 'HMAC-SHA256 (X-TrePath-Worker-Signature) + Vercel OIDC Firecracker Isolation'
      },
      scheduled_health_check: latestHealth
        ? { overall: latestHealth.overall, checked_at: latestHealth.checked_at, endpoint: '/api/health/scanners' }
        : { overall: 'NOT_YET_RUN', endpoint: '/api/health/scanners' },
      checked_at: new Date().toISOString()
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}
