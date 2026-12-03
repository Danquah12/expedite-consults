import crypto from 'node:crypto'

export interface EgressProbeEntry {
  target_ip: string
  target_port: number
  blocked: boolean
  os_error: string | null
  latency_ms: number
}

export interface ScannerBinaryDigest {
  tool: string
  resolved_path: string | null
  sha256: string | null
  bytes: number | null
}

export interface RuntimeIsolationVerification {
  schema: string
  probe_artifact_id: string
  probe_sha256: string
  snapshot_id: string
  network_policy_requested: 'deny-all'
  guest_kernel: string
  guest_os: string
  hostname: string
  proc_version_excerpt: string
  cgroup_excerpt: string
  network_interfaces: Array<{ iface: string; rx_bytes: number; tx_bytes: number }>
  route_count: number
  default_gateway_count: number
  scanner_binary_digests: ScannerBinaryDigest[]
  egress_denial_tests: EgressProbeEntry[]
  loopback_positive_control: {
    target_ip: string
    target_port: number
    connected: boolean
    latency_ms: number
    error: string | null
  }
  egress_blocked_count: number
  egress_tested_count: number
  all_external_egress_blocked: boolean
  loopback_target_reachable: boolean
  isolation_status: 'IN_GUEST_EGRESS_DENIED_VERIFIED' | 'PARTIAL_OR_UNVERIFIED'
  attestation_boundary_note: string
}

export function buildIsolationProbePython(loopbackPort: number): string {
  return `
import hashlib, json, os, platform, shutil, socket, time

def read_first(path, limit=240):
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            return f.read(limit).strip()
    except Exception:
        return ""

os_pretty = "Linux"
for line in read_first("/etc/os-release", 1024).splitlines():
    if line.startswith("PRETTY_NAME="):
        os_pretty = line.split("=", 1)[1].strip().strip('"')
        break

ifaces = []
for ln in read_first("/proc/net/dev", 4096).splitlines()[2:]:
    if ":" not in ln:
        continue
    name, stats = ln.split(":", 1)
    cols = stats.split()
    if len(cols) >= 9:
        ifaces.append({"iface": name.strip(), "rx_bytes": int(cols[0]), "tx_bytes": int(cols[8])})

routes = read_first("/proc/net/route", 4096).splitlines()[1:]
default_gws = sum(1 for r in routes if len(r.split()) >= 2 and r.split()[1] == "00000000")

tools = [
    ("python3", None),
    ("node", None),
    ("nmap", None),
    ("nuclei", None),
    ("zap.sh", "/opt/zap/zap.sh"),
    ("openvas-nasl", None),
]
digests = []
for name, fallback in tools:
    p = shutil.which(name) or (fallback if fallback and os.path.exists(fallback) else None)
    if p and os.path.isfile(p):
        h = hashlib.sha256()
        sz = 0
        try:
            with open(p, "rb") as f:
                while True:
                    chunk = f.read(65536)
                    if not chunk:
                        break
                    sz += len(chunk)
                    h.update(chunk)
            digests.append({"tool": name, "resolved_path": p, "sha256": h.hexdigest(), "bytes": sz})
        except Exception as e:
            digests.append({"tool": name, "resolved_path": p, "sha256": None, "bytes": None})
    else:
        digests.append({"tool": name, "resolved_path": p, "sha256": None, "bytes": None})

egress_targets = [("1.1.1.1", 443), ("8.8.8.8", 53), ("93.184.216.34", 80)]
egress_results = []
for ip, port in egress_targets:
    t0 = time.monotonic()
    try:
        s = socket.create_connection((ip, port), timeout=1.5)
        s.close()
        egress_results.append({
            "target_ip": ip,
            "target_port": port,
            "blocked": False,
            "os_error": None,
            "latency_ms": round((time.monotonic() - t0) * 1000.0, 2),
        })
    except Exception as e:
        egress_results.append({
            "target_ip": ip,
            "target_port": port,
            "blocked": True,
            "os_error": f"{type(e).__name__}: {e}"[:140],
            "latency_ms": round((time.monotonic() - t0) * 1000.0, 2),
        })

t_lp = time.monotonic()
loopback_ok = False
loopback_err = None
try:
    s = socket.create_connection(("127.0.0.1", ${loopbackPort}), timeout=2.0)
    s.close()
    loopback_ok = True
except Exception as e:
    loopback_err = f"{type(e).__name__}: {e}"[:140]

print(json.dumps({
    "guest_kernel": f"{platform.system()} {platform.release()}",
    "guest_os": os_pretty,
    "hostname": socket.gethostname(),
    "proc_version_excerpt": read_first("/proc/version", 180),
    "cgroup_excerpt": read_first("/proc/1/cgroup", 180),
    "network_interfaces": ifaces,
    "route_count": len([r for r in routes if r.strip()]),
    "default_gateway_count": default_gws,
    "scanner_binary_digests": digests,
    "egress_denial_tests": egress_results,
    "loopback_positive_control": {
        "target_ip": "127.0.0.1",
        "target_port": ${loopbackPort},
        "connected": loopback_ok,
        "latency_ms": round((time.monotonic() - t_lp) * 1000.0, 2),
        "error": loopback_err,
    }
}))
`
}

export function finalizeIsolationVerification(
  rawStdout: string,
  snapshotId: string,
  scanId: number
): RuntimeIsolationVerification {
  const probeSha = crypto.createHash('sha256').update(rawStdout || '', 'utf8').digest('hex')
  let parsed: any = {}
  try {
    parsed = JSON.parse((rawStdout || '').trim() || '{}')
  } catch {
    parsed = {}
  }

  const egressTests: EgressProbeEntry[] = Array.isArray(parsed.egress_denial_tests) ? parsed.egress_denial_tests : []
  const blockedCount = egressTests.filter((e) => e.blocked === true).length
  const allBlocked = egressTests.length > 0 && blockedCount === egressTests.length
  const lpCtrl = parsed.loopback_positive_control || {
    target_ip: '127.0.0.1',
    target_port: 0,
    connected: false,
    latency_ms: 0,
    error: 'NOT_PROBED'
  }
  const loopbackOk = Boolean(lpCtrl.connected)

  return {
    schema: 'TrePath-RuntimeIsolationVerification-v1',
    probe_artifact_id: `ART-${scanId}-ISOLATION`,
    probe_sha256: probeSha,
    snapshot_id: snapshotId,
    network_policy_requested: 'deny-all',
    guest_kernel: String(parsed.guest_kernel || 'UNAVAILABLE'),
    guest_os: String(parsed.guest_os || 'UNAVAILABLE'),
    hostname: String(parsed.hostname || 'UNAVAILABLE'),
    proc_version_excerpt: String(parsed.proc_version_excerpt || ''),
    cgroup_excerpt: String(parsed.cgroup_excerpt || ''),
    network_interfaces: Array.isArray(parsed.network_interfaces) ? parsed.network_interfaces : [],
    route_count: Number(parsed.route_count || 0),
    default_gateway_count: Number(parsed.default_gateway_count || 0),
    scanner_binary_digests: Array.isArray(parsed.scanner_binary_digests) ? parsed.scanner_binary_digests : [],
    egress_denial_tests: egressTests,
    loopback_positive_control: lpCtrl,
    egress_blocked_count: blockedCount,
    egress_tested_count: egressTests.length,
    all_external_egress_blocked: allBlocked,
    loopback_target_reachable: loopbackOk,
    isolation_status: allBlocked && loopbackOk ? 'IN_GUEST_EGRESS_DENIED_VERIFIED' : 'PARTIAL_OR_UNVERIFIED',
    attestation_boundary_note:
      'In-guest kernel, interface, binary SHA-256, and active external TCP egress-denial checks ran inside the isolated Firecracker microVM (networkPolicy=deny-all). Host-hypervisor / hardware attestation is managed by Vercel Sandbox and is not exposed to the guest.'
  }
}
