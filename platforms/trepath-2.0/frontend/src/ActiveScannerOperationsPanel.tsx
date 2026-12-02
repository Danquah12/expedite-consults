import React, { useEffect, useState } from 'react'
import { CheckCircle2, Cpu, KeyRound, Play, RefreshCw, Shield, Terminal, AlertTriangle } from 'lucide-react'

export interface ActiveScannerOperationsPanelProps {
  busy: boolean
  benchmarkAuthRef: string
  onChangeBenchmarkAuthRef: (val: string) => void
  onRunFirecrackerBenchmark: () => void
  runningBenchmark: boolean
  onHydrateAssessment: (payload: any, bannerMsg: string) => void
  onErrorNotice: (msg: string) => void
}

const OWNED_BENCHMARK_TARGETS = [
  'https://trepath-2-0.vercel.app/api/benchmark/target?case=weak_csp',
  'https://trepath-2-0.vercel.app/api/benchmark/target?case=duplicate_headers',
  'https://trepath-2-0.vercel.app/api/benchmark/target?case=hardened'
].join('\n')

/**
 * Interactive control panel surfacing TrePath 2.26.0 live 15-minute scheduled scanner health,
 * the isolated OWASP Juice Shop v20.5.0 Firecracker active benchmark, and the signed
 * TrePath-OwnerAuth-v1 active scanning workflow directly inside the web dashboard.
 */
export const ActiveScannerOperationsPanel: React.FC<ActiveScannerOperationsPanelProps> = ({
  busy,
  benchmarkAuthRef,
  onChangeBenchmarkAuthRef,
  onRunFirecrackerBenchmark,
  runningBenchmark,
  onHydrateAssessment,
  onErrorNotice
}) => {
  const [healthData, setHealthData] = useState<any | null>(null)
  const [workerData, setWorkerData] = useState<any | null>(null)
  const [healthLoading, setHealthLoading] = useState<boolean>(false)
  const [runningJuiceShop, setRunningJuiceShop] = useState<boolean>(false)
  const [juiceShopResult, setJuiceShopResult] = useState<any | null>(null)

  const [operatorSecret, setOperatorSecret] = useState<string>('')
  const [signedBy, setSignedBy] = useState<string>('Kwesi Asiedu — Expedite Consults Ltd')
  const [organization, setOrganization] = useState<string>('Expedite Consults Ltd')
  const [allowedOriginsText, setAllowedOriginsText] = useState<string>('https://trepath-2-0.vercel.app')
  const [allowedPrefixesText, setAllowedPrefixesText] = useState<string>('/api/benchmark/target')
  const [authToken, setAuthToken] = useState<string>('')
  const [mintingToken, setMintingToken] = useState<boolean>(false)
  const [activeTargetsText, setActiveTargetsText] = useState<string>(OWNED_BENCHMARK_TARGETS)
  const [runningActiveScan, setRunningActiveScan] = useState<boolean>(false)
  const [authLedger, setAuthLedger] = useState<any[]>([])
  const [opStatusMsg, setOpStatusMsg] = useState<string>('')
  const [panelErrorMsg, setPanelErrorMsg] = useState<string>('')

  function reportPanelError(msg: string) {
    setPanelErrorMsg(msg)
    onErrorNotice(msg)
  }

  async function refreshScannerHealth() {
    setHealthLoading(true)
    try {
      const [hRes, wRes, aRes] = await Promise.all([
        fetch('/api/health/scanners'),
        fetch('/api/workers/status'),
        fetch('/api/authorizations')
      ])
      if (hRes.ok) {
        setHealthData(await hRes.json())
      }
      if (wRes.ok) {
        setWorkerData(await wRes.json())
      }
      if (aRes.ok) {
        const aJson = await aRes.json()
        setAuthLedger(Array.isArray(aJson.authorizations) ? aJson.authorizations : [])
      }
    } catch {
      // non-fatal status poll
    } finally {
      setHealthLoading(false)
    }
  }

  useEffect(() => {
    refreshScannerHealth()
  }, [])

  async function handleRunJuiceShop() {
    if (busy || runningBenchmark || runningJuiceShop || runningActiveScan) return
    setRunningJuiceShop(true)
    reportPanelError('')
    setOpStatusMsg('Booting isolated deny-all Firecracker VM with OWASP Juice Shop v20.5.0 + Nmap, Nuclei, httpx, OWASP ZAP & OpenVAS (~2–3 min)...')
    try {
      const resp = await fetch('/api/benchmark/juice-shop-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ authorization_ref: benchmarkAuthRef.trim() })
      })
      const data = await resp.json().catch(() => ({}))
      if (!resp.ok) {
        const msg = data?.detail || data?.error || `Juice Shop active run failed (HTTP ${resp.status}).`
        reportPanelError(msg)
        setOpStatusMsg(msg)
        return
      }
      const oracle = data.juice_shop_oracle || data.juiceshop_oracle || null
      setJuiceShopResult(oracle)
      const solved = oracle?.solved_after_scan ?? '?'
      const total = oracle?.challenges_total ?? '?'
      const msg = `[JUICE SHOP COMPLETE — Scan #${data.scan?.id}] Standard scanners solved ${solved}/${total} independent OWASP Juice Shop challenges; ${(data.security_findings || []).length} finding(s) recorded.`
      setOpStatusMsg(msg)
      onHydrateAssessment(data, msg)
    } catch (e: any) {
      const msg = `Juice Shop request error: ${e?.message || 'network failure'}`
      reportPanelError(msg)
      setOpStatusMsg(msg)
    } finally {
      setRunningJuiceShop(false)
    }
  }

  async function handleMintAuthorization() {
    if (!operatorSecret.trim()) {
      reportPanelError('Enter X-TrePath-Operator-Secret to mint a signed TrePath-OwnerAuth-v1 token, or paste an existing signed token directly.')
      return
    }
    const origins = allowedOriginsText.split(/[\n,]+/).map(s => s.trim()).filter(Boolean)
    const prefixes = allowedPrefixesText.split(/[\n,]+/).map(s => s.trim()).filter(Boolean)
    if (origins.length === 0 || !signedBy.trim()) {
      reportPanelError('Allowed origins and Signed By fields are required.')
      return
    }
    setMintingToken(true)
    reportPanelError('')
    try {
      const resp = await fetch('/api/authorizations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-TrePath-Operator-Secret': operatorSecret.trim()
        },
        body: JSON.stringify({
          signed_by: signedBy.trim(),
          organization: organization.trim() || 'Expedite Consults Ltd',
          allowed_origins: origins,
          allowed_path_prefixes: prefixes.length > 0 ? prefixes : ['/'],
          ttl_hours: 24
        })
      })
      const data = await resp.json().catch(() => ({}))
      if (!resp.ok) {
        reportPanelError(data?.detail || data?.error || `Authorization mint failed (HTTP ${resp.status}).`)
        return
      }
      setAuthToken(String(data.authorization_token || ''))
      setOpStatusMsg(`Minted signed ${data.alg || 'ed25519'} token ${data.payload?.document_ref || ''} valid until ${data.payload?.expires_at || '24h'}.`)
      refreshScannerHealth()
    } catch (e: any) {
      reportPanelError(`Mint authorization error: ${e?.message || 'network failure'}`)
    } finally {
      setMintingToken(false)
    }
  }

  async function handleRunSignedActiveScan() {
    if (busy || runningBenchmark || runningJuiceShop || runningActiveScan) return
    if (!authToken.trim()) {
      reportPanelError('A signed TrePath-OwnerAuth-v1 authorization token is required before executing active scanners on external targets.')
      return
    }
    const targets = activeTargetsText.split(/[\n,]+/).map(s => s.trim()).filter(Boolean)
    if (targets.length === 0) {
      reportPanelError('Enter at least one authorized HTTP/HTTPS target URL.')
      return
    }
    setRunningActiveScan(true)
    reportPanelError('')
    setOpStatusMsg(`Executing signed active scan (Nmap + Nuclei + OWASP ZAP + OpenVAS NASL + Semantic HTTP + Raw-Wire TLS) in pinned Firecracker VM (~30–45s)...`)
    try {
      const resp = await fetch('/api/active-assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorization_token: authToken.trim(),
          targets,
          engagement_name: `Owner-Authorized Active Scan (${targets.length} target(s))`,
          client_name: organization.trim() || 'Authorized System Owner'
        })
      })
      const data = await resp.json().catch(() => ({}))
      if (!resp.ok) {
        const msg = data?.detail || data?.reason || data?.error || `Signed active scan blocked (HTTP ${resp.status}).`
        reportPanelError(msg)
        setOpStatusMsg(msg)
        return
      }
      const count = Array.isArray(data.security_findings) ? data.security_findings.length : 0
      const msg = `[SIGNED ACTIVE SCAN COMPLETE — Scan #${data.scan?.id}] Executed Nmap, Nuclei, OWASP ZAP, OpenVAS NASL, Semantic HTTP & Raw-Wire TLS (${count} finding(s)).`
      setOpStatusMsg(msg)
      onHydrateAssessment(data, msg)
    } catch (e: any) {
      const msg = `Signed active scan error: ${e?.message || 'network failure'}`
      reportPanelError(msg)
      setOpStatusMsg(msg)
    } finally {
      setRunningActiveScan(false)
    }
  }

  const anyRunning = busy || runningBenchmark || runningJuiceShop || runningActiveScan
  const latestCron = healthData?.latest
  const engines: any[] = workerData?.active_engine_health || latestCron?.worker?.engines || []
  const healthyCount = engines.filter(e => e.status === 'HEALTHY').length
  const onlineWorkers = workerData?.isolated_active_worker_fleet?.persistent_daemon_workers_online ?? latestCron?.worker?.online_workers ?? '?'
  const currentWorkers = workerData?.isolated_active_worker_fleet?.current_deployment_workers ?? (typeof onlineWorkers === 'number' ? 1 : '?')
  const fcVersions: Record<string, string> =
    workerData?.isolated_active_worker_fleet?.firecracker_microvm_pool?.verified_binaries ||
    latestCron?.firecracker?.versions ||
    {}
  const snapshotId =
    workerData?.isolated_active_worker_fleet?.firecracker_microvm_pool?.snapshot_id ||
    'snap_qshN5IG6Bu047TZtLlLj1wjq1JUr'
  const overallLabel = String(
    latestCron?.overall ||
      (String(workerData?.isolated_active_worker_fleet?.overall_status || '').startsWith('ONLINE') ? 'HEALTHY' : 'LOADING...')
  )
  const overallHealthy = overallLabel === 'HEALTHY'
  const passiveEngines = latestCron?.passive_engines

  return (
    <section className="panel" style={{ marginTop: '14px', borderColor: '#1e3a5f', background: '#07101f' }}>
      <div className="panelhead">
        <div>
          <h2>Active Cloud Scanners, OWASP Juice Shop Lab &amp; 15-Min Scheduled Monitor</h2>
          <p>
            External third-party URLs submitted without owner authorization run in fast (~10–20s) non-intrusive HTTP/TLS mode by ROE design.
            Use the controls below to inspect live active engine self-tests or run the full active stack in isolated Firecracker labs or on owner-authorized targets.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshScannerHealth}
          disabled={healthLoading}
          style={{ background: '#0b1930', color: '#7dd3fc', border: '1px solid #1e3a5f', padding: '8px 14px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          <RefreshCw size={14} /> {healthLoading ? 'Refreshing...' : 'Refresh 15-Min Health'}
        </button>
      </div>

      {/* 1. Scheduled 15-Minute Health + All 7 Scanner Engines */}
      <div style={{ display: 'grid', gap: '10px', padding: '12px', background: '#050b16', border: `1px solid ${overallHealthy ? '#065f46' : '#334155'}`, borderRadius: '8px', marginBottom: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {overallHealthy ? <CheckCircle2 size={16} color="#10b981" /> : <AlertTriangle size={16} color="#f59e0b" />}
            <b style={{ color: overallHealthy ? '#34d399' : '#fbbf24', fontSize: '13px' }}>
              Scheduled Health Status: {overallLabel}
            </b>
            <span style={{ fontSize: '11px', color: '#94a3b8', fontFamily: 'monospace' }}>
              Daemon Fleet: {onlineWorkers}/{currentWorkers} online ·
              Active Engines: {engines.length > 0 ? `${healthyCount}/${engines.length}` : '?/?'} ·
              24h Uptime: {healthData?.last_24h?.availability_pct ?? 100}% ({healthData?.last_24h?.healthy ?? 0}/{healthData?.last_24h?.checks ?? 0} cron checks)
            </span>
          </div>
          {latestCron?.checked_at && (
            <span style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>
              Last Scheduled Probe: {latestCron.checked_at}
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '8px' }}>
          {engines.map(e => (
            <div key={e.engine_id} style={{ padding: '8px 10px', background: '#081224', border: `1px solid ${e.status === 'HEALTHY' ? '#064e3b' : '#7f1d1d'}`, borderRadius: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b style={{ fontSize: '11.5px', color: '#e2e8f0', fontFamily: 'monospace' }}>{e.engine_id}</b>
                <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: e.status === 'HEALTHY' ? '#064e3b' : '#450a0a', color: e.status === 'HEALTHY' ? '#6ee7b7' : '#fca5a5' }}>
                  {e.status}
                </span>
              </div>
              <div style={{ fontSize: '10.5px', color: '#94a3b8', marginTop: '4px', fontFamily: 'monospace', wordBreak: 'break-word' }}>
                {e.detail}
              </div>
            </div>
          ))}
          {passiveEngines && (
            <>
              <div style={{ padding: '8px 10px', background: '#081224', border: `1px solid ${passiveEngines.http_semantic?.ok ? '#064e3b' : '#7f1d1d'}`, borderRadius: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b style={{ fontSize: '11.5px', color: '#e2e8f0', fontFamily: 'monospace' }}>ENG-HTTP-SEMANTIC</b>
                  <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: passiveEngines.http_semantic?.ok ? '#064e3b' : '#450a0a', color: passiveEngines.http_semantic?.ok ? '#6ee7b7' : '#fca5a5' }}>
                    {passiveEngines.http_semantic?.ok ? 'ONLINE_24X7' : 'FAILING'}
                  </span>
                </div>
                <div style={{ fontSize: '10.5px', color: '#94a3b8', marginTop: '4px', fontFamily: 'monospace', wordBreak: 'break-word' }}>
                  {passiveEngines.http_semantic?.detail || 'Cloud Semantic HTTP'}
                </div>
              </div>
              <div style={{ padding: '8px 10px', background: '#081224', border: `1px solid ${passiveEngines.tls_deep?.ok ? '#064e3b' : '#7f1d1d'}`, borderRadius: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b style={{ fontSize: '11.5px', color: '#e2e8f0', fontFamily: 'monospace' }}>ENG-TLS-DEEP</b>
                  <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: passiveEngines.tls_deep?.ok ? '#064e3b' : '#450a0a', color: passiveEngines.tls_deep?.ok ? '#6ee7b7' : '#fca5a5' }}>
                    {passiveEngines.tls_deep?.ok ? 'ONLINE_24X7' : 'FAILING'}
                  </span>
                </div>
                <div style={{ fontSize: '10.5px', color: '#94a3b8', marginTop: '4px', fontFamily: 'monospace', wordBreak: 'break-word' }}>
                  {passiveEngines.tls_deep?.detail || 'Raw-Wire TLS + 58-Suite Enum'}
                </div>
              </div>
            </>
          )}
        </div>

        {Object.keys(fcVersions).length > 0 && (
          <div style={{ fontSize: '11px', color: '#94a3b8', fontFamily: 'monospace' }}>
            <b style={{ color: '#38bdf8' }}>Firecracker Snapshot ({snapshotId}):</b>{' '}
            {Object.entries(fcVersions).map(([k, v]) => `${k}: ${v}`).join(' · ')}
          </div>
        )}
      </div>

      {/* 2. Isolated Lab Active Benchmark & OWASP Juice Shop v20.5.0 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '12px' }}>
        <div style={{ padding: '12px', background: '#091326', border: '1px solid #1e3a5f', borderRadius: '8px', display: 'grid', gap: '10px', alignContent: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Cpu size={16} color="#60a5fa" />
            <b style={{ color: '#f1f5f9', fontSize: '13px' }}>Isolated Firecracker Labs (deny-all Network)</b>
          </div>
          <p style={{ fontSize: '11.5px', color: '#94a3b8', margin: 0, lineHeight: 1.45 }}>
            Executes all active binaries inside ephemeral Firecracker microVMs against isolated vulnerable targets with full accuracy ground-truth / Juice Shop scoreboard corroboration.
          </p>
          <label style={{ fontSize: '11px', color: '#cbd5e1', fontFamily: 'monospace' }}>
            Lab Authorization Ref:
            <input
              value={benchmarkAuthRef}
              onChange={e => onChangeBenchmarkAuthRef(e.target.value)}
              style={{ width: '100%', marginTop: '4px', background: '#050b16', color: '#cbd5e1', border: '1px solid #1e3a5f', padding: '7px 9px', borderRadius: '5px', fontSize: '11.5px', fontFamily: 'monospace' }}
            />
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={anyRunning}
              onClick={onRunFirecrackerBenchmark}
              style={{ background: '#172554', color: '#93c5fd', border: '1px solid #3b82f6', fontWeight: 700, padding: '9px 12px', borderRadius: '6px', cursor: anyRunning ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
            >
              <Cpu size={14} /> {runningBenchmark ? 'Running 7-Engine Lab...' : 'Run 7-Engine Accuracy Lab'}
            </button>
            <button
              type="button"
              disabled={anyRunning}
              onClick={handleRunJuiceShop}
              style={{ background: '#3b0764', color: '#e9d5ff', border: '1px solid #a855f7', fontWeight: 700, padding: '9px 12px', borderRadius: '6px', cursor: anyRunning ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
            >
              <Terminal size={14} /> {runningJuiceShop ? 'Scanning Juice Shop v20.5.0 (~2-3m)...' : 'Run OWASP Juice Shop v20.5.0 Active Scan'}
            </button>
          </div>
          {juiceShopResult && (
            <div style={{ fontSize: '11px', color: '#d8b4fe', background: '#1e1b4b', border: '1px solid #6d28d9', padding: '8px', borderRadius: '6px', fontFamily: 'monospace' }}>
              Scoreboard: {juiceShopResult.solved_before_scan} → {juiceShopResult.solved_after_scan}/{juiceShopResult.challenges_total} challenges solved ·{' '}
              {(juiceShopResult.newly_solved_by_standard_scanners || []).map((c: any) => c.key).join(', ')}
            </div>
          )}
        </div>

        {/* 3. Signed System-Owner Active Assessment */}
        <div style={{ padding: '12px', background: '#091326', border: '1px solid #065f46', borderRadius: '8px', display: 'grid', gap: '9px', alignContent: 'start' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <KeyRound size={16} color="#34d399" />
              <b style={{ color: '#f1f5f9', fontSize: '13px' }}>Signed Owner-Authorized Active Scan (TrePath-OwnerAuth-v1)</b>
            </div>
            <button
              type="button"
              onClick={() => {
                setAllowedOriginsText('https://trepath-2-0.vercel.app')
                setAllowedPrefixesText('/api/benchmark/target')
                setActiveTargetsText(OWNED_BENCHMARK_TARGETS)
              }}
              style={{ fontSize: '10.5px', padding: '4px 8px', background: '#063225', color: '#6ee7b7', border: '1px solid #10b981', borderRadius: '5px', cursor: 'pointer' }}
            >
              Preset: Owned Target (trepath-2-0)
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <input
              type="password"
              value={operatorSecret}
              onChange={e => setOperatorSecret(e.target.value)}
              placeholder="Operator Secret"
              title="X-TrePath-Operator-Secret to mint signed token"
              style={{ minWidth: 0, width: '100%', boxSizing: 'border-box', background: '#050b16', color: '#e2e8f0', border: '1px solid #1e3a5f', padding: '7px 9px', borderRadius: '5px', fontSize: '11.5px', fontFamily: 'monospace' }}
            />
            <input
              value={signedBy}
              onChange={e => setSignedBy(e.target.value)}
              placeholder="Signed By (Owner)"
              style={{ minWidth: 0, width: '100%', boxSizing: 'border-box', background: '#050b16', color: '#e2e8f0', border: '1px solid #1e3a5f', padding: '7px 9px', borderRadius: '5px', fontSize: '11.5px', fontFamily: 'monospace' }}
            />
            <input
              value={organization}
              onChange={e => setOrganization(e.target.value)}
              placeholder="Organization"
              style={{ minWidth: 0, width: '100%', boxSizing: 'border-box', background: '#050b16', color: '#e2e8f0', border: '1px solid #1e3a5f', padding: '7px 9px', borderRadius: '5px', fontSize: '11.5px', fontFamily: 'monospace' }}
            />
            <input
              value={allowedOriginsText}
              onChange={e => setAllowedOriginsText(e.target.value)}
              placeholder="Allowed Origins"
              style={{ minWidth: 0, width: '100%', boxSizing: 'border-box', background: '#050b16', color: '#e2e8f0', border: '1px solid #1e3a5f', padding: '7px 9px', borderRadius: '5px', fontSize: '11.5px', fontFamily: 'monospace' }}
            />
            <div style={{ display: 'flex', gap: '6px', gridColumn: '1 / -1' }}>
              <input
                value={allowedPrefixesText}
                onChange={e => setAllowedPrefixesText(e.target.value)}
                placeholder="Path prefixes (/api/benchmark/target)"
                style={{ flex: 1, background: '#050b16', color: '#e2e8f0', border: '1px solid #1e3a5f', padding: '7px 9px', borderRadius: '5px', fontSize: '11.5px', fontFamily: 'monospace' }}
              />
              <button
                type="button"
                disabled={mintingToken || anyRunning}
                onClick={handleMintAuthorization}
                style={{ background: '#064e3b', color: '#6ee7b7', border: '1px solid #10b981', fontWeight: 700, padding: '7px 10px', borderRadius: '5px', cursor: 'pointer', fontSize: '11.5px', whiteSpace: 'nowrap' }}
              >
                {mintingToken ? 'Minting...' : 'Mint Ed25519 Token'}
              </button>
            </div>
          </div>

          <input
            value={authToken}
            onChange={e => setAuthToken(e.target.value)}
            placeholder="Paste or mint TrePath-OwnerAuth-v1... signed token here"
            style={{ background: '#050b16', color: '#a7f3d0', border: '1px solid #065f46', padding: '7px 9px', borderRadius: '5px', fontSize: '11px', fontFamily: 'monospace' }}
          />
          <textarea
            rows={2}
            value={activeTargetsText}
            onChange={e => setActiveTargetsText(e.target.value)}
            placeholder="Authorized target URLs (must match token allowed_origins & path_prefixes)"
            style={{ background: '#050b16', color: '#cbd5e1', border: '1px solid #1e3a5f', padding: '7px 9px', borderRadius: '5px', fontSize: '11px', fontFamily: 'monospace' }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={anyRunning}
              onClick={handleRunSignedActiveScan}
              style={{ background: '#10b981', color: '#032014', border: 'none', fontWeight: 800, padding: '9px 14px', borderRadius: '6px', cursor: anyRunning ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
            >
              <Play size={14} /> {runningActiveScan ? 'Executing Active Scanners (~35s)...' : 'Run Signed Active Scan (Nmap + Nuclei + ZAP + OpenVAS)'}
            </button>
            <span style={{ fontSize: '10.5px', color: '#94a3b8', fontFamily: 'monospace' }}>
              <Shield size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
              {authLedger.length} signed authorization record(s) in audit ledger
            </span>
          </div>
        </div>
      </div>

      {panelErrorMsg && (
        <div role="alert" style={{ marginTop: '10px', padding: '9px 12px', background: '#3b0a0a', border: '1px solid #ef4444', borderRadius: '6px', fontSize: '12px', color: '#fecaca', fontFamily: 'monospace' }}>
          {panelErrorMsg}
        </div>
      )}

      {opStatusMsg && (
        <div style={{ marginTop: '10px', padding: '9px 12px', background: '#061529', border: '1px solid #0284c7', borderRadius: '6px', fontSize: '12px', color: '#bae6fd', fontFamily: 'monospace' }}>
          {opStatusMsg}
        </div>
      )}
    </section>
  )
}
