import { Sandbox } from '@vercel/sandbox'
import { readPrivateJson, writePrivateJson } from './blobStore.js'
import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'
import { HEALTH_HISTORY_BLOB, HEALTH_LATEST_BLOB, loadFleetAndSelfTests } from './scannerHealth.js'

/**
 * TrePath — Scheduled scanner health check (runs every 15 minutes via Vercel Schedules).
 *   1. Always-on worker: an online heartbeat + a fresh self-test where all 5 active engines pass.
 *   2. Passive cloud engines: a real live assessment of TrePath's own benchmark target.
 *   3. Firecracker lab snapshot: boots the snapshot (deny-all network) and verifies every binary — hourly.
 * Results are persisted to Blob and failures are logged as TREPATH_SCANNER_ALERT for log alerting.
 */

export interface ScannerHealthReport {
  overall: 'HEALTHY' | 'DEGRADED'
  checked_at: string
  platform_version: string
  execution_id: string | null
  worker: { ok: boolean; online_workers: number; selftest_age_seconds: number | null; engines: any[] }
  passive_engines: {
    http_semantic: { ok: boolean; detail: string }
    tls_deep: { ok: boolean; detail: string }
  }
  firecracker: { ok: boolean | null; checked_at: string | null; versions: Record<string, string>; detail: string; skipped?: boolean }
  failures: string[]
}

function productionOrigin(): string {
  const prod = (process.env.VERCEL_PROJECT_PRODUCTION_URL || '').trim()
  if (prod) return `https://${prod}`
  const url = (process.env.VERCEL_URL || '').trim()
  return url ? `https://${url}` : 'https://trepath-2-0.vercel.app'
}

async function checkPassiveEngines(origin: string) {
  try {
    const r = await fetch(`${origin}/api/passive-assess`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targets: [`${origin}/api/benchmark/target?case=weak_csp`],
        allowed_origins: [`${origin}/api/benchmark/target?case=weak_csp`],
        requested_mode: 'passive',
        skip_blob_persist: true,
        engagement_name: 'Scheduled scanner health check'
      })
    })
    const j: any = await r.json().catch(() => ({}))
    const ledger: any[] = Array.isArray(j.sensor_execution_ledger) ? j.sensor_execution_ledger : []
    const st = (id: string) => String(ledger.find(e => e.engine_id === id)?.execution_state || 'MISSING')
    const httpOk = r.status === 200 && st('ENG-HTTP-SEMANTIC').startsWith('COMPLETED') && (j.security_findings || []).length > 0
    const tlsOk = r.status === 200 && st('ENG-TLS-DEEP').startsWith('COMPLETED')
    return {
      http_semantic: { ok: httpOk, detail: `HTTP ${r.status}; state=${st('ENG-HTTP-SEMANTIC')}; findings_on_weak_csp_target=${(j.security_findings || []).length}` },
      tls_deep: { ok: tlsOk, detail: `HTTP ${r.status}; state=${st('ENG-TLS-DEEP')}` }
    }
  } catch (e: any) {
    const detail = `passive-assess call failed: ${String(e?.message || e).slice(0, 160)}`
    return { http_semantic: { ok: false, detail }, tls_deep: { ok: false, detail } }
  }
}

async function checkFirecrackerSnapshot(): Promise<ScannerHealthReport['firecracker']> {
  const snapshotId = (process.env.TREPATH_SCANNER_SNAPSHOT_ID || '').trim()
  const checkedAt = new Date().toISOString()
  if (!snapshotId) return { ok: false, checked_at: checkedAt, versions: {}, detail: 'TREPATH_SCANNER_SNAPSHOT_ID not configured' }
  let sb: any = null
  try {
    sb = await Sandbox.create({ source: { type: 'snapshot', snapshotId }, resources: { vcpus: 2 }, timeout: 120_000, persistent: false, networkPolicy: 'deny-all' })
    const run = async (cmd: string) => {
      const r = await sb.runCommand({ cmd: 'bash', args: ['-c', cmd], sudo: true })
      return `${await r.stdout()}\n${await r.stderr()}`.replace(/\x1b\[[0-9;]*m/g, '')
    }
    const pick = (text: string, needle: string) =>
      text.split(/\r?\n/).map(l => l.trim()).find(l => l.toLowerCase().includes(needle.toLowerCase())) || 'NOT_FOUND'
    const pickRx = (text: string, rx: RegExp) =>
      text.split(/\r?\n/).map(l => l.trim()).find(l => rx.test(l)) || 'NOT_FOUND'
    const out = await run(
      'nmap --version; nuclei -version 2>&1; httpx -version 2>&1; openvas-nasl --version 2>&1; /opt/zap/zap.sh -cmd -version -config start.checkForUpdates=false 2>&1 | tail -n 5; python3 --version; cat /opt/juice-shop/TREPATH_RELEASE_TAG 2>/dev/null || echo NO_JS'
    )
    const versions: Record<string, string> = {
      nmap: pick(out, 'Nmap version'),
      nuclei: pick(out, 'Engine Version'),
      httpx: pick(out, 'Current Version'),
      openvas_nasl: pick(out, 'openvas-nasl'),
      owasp_zap: pickRx(out, /^2\.\d+\.\d+/),
      python3: pick(out, 'Python 3')
    }
    const jsLine = out.split(/\r?\n/).map(l => l.trim()).find(l => /^v\d+\.\d+/.test(l))
    if (jsLine) versions.juice_shop = jsLine
    const missing = Object.entries(versions).filter(([, v]) => v === 'NOT_FOUND').map(([k]) => k)
    return {
      ok: missing.length === 0,
      checked_at: checkedAt,
      versions,
      detail: missing.length === 0 ? `All lab binaries present in ${snapshotId}` : `Missing in snapshot: ${missing.join(', ')}`
    }
  } catch (e: any) {
    return { ok: false, checked_at: checkedAt, versions: {}, detail: `Snapshot boot failed: ${String(e?.message || e).slice(0, 200)}` }
  } finally {
    if (sb) await sb.stop().catch(() => {})
  }
}

export async function runScannerHealthCheck(executionId: string | null): Promise<ScannerHealthReport> {
  const previous = await readPrivateJson<ScannerHealthReport | null>(HEALTH_LATEST_BLOB, null)
  const origin = productionOrigin()

  const [fleet, passive] = await Promise.all([loadFleetAndSelfTests(), checkPassiveEngines(origin)])

  // Boot the Firecracker snapshot at most hourly to limit cost; reuse the last result otherwise
  const lastFc = previous?.firecracker
  const fcAgeMs = lastFc?.checked_at ? Date.now() - Date.parse(lastFc.checked_at) : Infinity
  const firecracker =
    fcAgeMs < 55 * 60 * 1000 && lastFc && lastFc.ok !== null ? { ...lastFc, skipped: true } : await checkFirecrackerSnapshot()

  const workerOk = fleet.online.length > 0 && fleet.engines.every(e => e.status === 'HEALTHY')
  const failures: string[] = []
  if (fleet.online.length === 0) failures.push('NO_ONLINE_ACTIVE_WORKER')
  for (const e of fleet.engines) if (e.status !== 'HEALTHY') failures.push(`${e.engine_id}:${e.status}`)
  if (!passive.http_semantic.ok) failures.push('ENG-HTTP-SEMANTIC:FAILING')
  if (!passive.tls_deep.ok) failures.push('ENG-TLS-DEEP:FAILING')
  if (firecracker.ok === false) failures.push('FIRECRACKER_SNAPSHOT:FAILING')

  const report: ScannerHealthReport = {
    overall: failures.length === 0 ? 'HEALTHY' : 'DEGRADED',
    checked_at: new Date().toISOString(),
    platform_version: TREPATH_BUILD_MANIFEST.platform_version,
    execution_id: executionId,
    worker: { ok: workerOk, online_workers: fleet.online.length, selftest_age_seconds: fleet.latestSelfTestAgeSec, engines: fleet.engines },
    passive_engines: passive,
    firecracker,
    failures
  }

  const history = await readPrivateJson<{ entries: Array<{ checked_at: string; overall: string; failures: string[] }> }>(HEALTH_HISTORY_BLOB, { entries: [] })
  history.entries = [{ checked_at: report.checked_at, overall: report.overall, failures }, ...(history.entries || [])].slice(0, 96 * 7)
  await Promise.all([writePrivateJson(HEALTH_LATEST_BLOB, report), writePrivateJson(HEALTH_HISTORY_BLOB, history)])

  if (failures.length > 0) {
    console.error(`TREPATH_SCANNER_ALERT overall=DEGRADED failures=${failures.join(',')}`)
  } else {
    console.log(`TrePath scanner health: HEALTHY (worker self-test ${fleet.latestSelfTest?.passed}/${fleet.latestSelfTest?.total}, passive OK, firecracker ${firecracker.skipped ? 'cached' : 'verified'})`)
  }
  return report
}
