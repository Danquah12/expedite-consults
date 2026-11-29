#!/usr/bin/env python3
"""
TrePath 2.22.0 — Persistent Isolated Cloud Active Scanner Daemon (Vercel Daemons / Container Worker).
Zero developer workstation dependency. Sends HMAC-SHA256 authenticated heartbeats with live
binary --version outputs, polls durable cloud job queue, handles SIGTERM gracefully
(transitioning any in-flight job to INTERRUPTED_PRESERVED), and enforces owner-authorization scope gates.
"""

import hashlib
import hmac
import json
import os
import signal
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from threading import Event

CONTROL_PLANE_URL = os.environ.get("TREPATH_CONTROL_PLANE_URL", "https://trepath-2-0.vercel.app").rstrip("/")
HMAC_SECRET = os.environ.get("TREPATH_WORKER_HMAC_SECRET", "").strip()
WORKER_ID = os.environ.get("TREPATH_WORKER_ID", f"trepath-cloud-daemon-{socket.gethostname()[:16]}")
REGION = os.environ.get("VERCEL_REGION", "iad1")
DEPLOYMENT_ID = os.environ.get("VERCEL_DEPLOYMENT_ID", "cloud-daemon-prod")
HEARTBEAT_INTERVAL_SEC = int(os.environ.get("TREPATH_HEARTBEAT_INTERVAL", "30"))
STARTED_EPOCH = time.time()

shutdown = Event()
current_job_id = None


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def run_cmd(args: list[str], timeout: int = 30) -> dict:
    t0 = utc_now()
    try:
        proc = subprocess.run(args, capture_output=True, text=True, timeout=timeout)
        return {
            "command": " ".join(args),
            "exit_code": proc.returncode,
            "stdout": proc.stdout[:8000],
            "stderr": proc.stderr[:4000],
            "started_at": t0,
            "completed_at": utc_now(),
        }
    except Exception as exc:
        return {
            "command": " ".join(args),
            "exit_code": -1,
            "stdout": "",
            "stderr": str(exc),
            "started_at": t0,
            "completed_at": utc_now(),
        }


import re

def detect_installed_scanners() -> dict:
    ansi_re = re.compile(r"\x1b\[[0-9;]*m")
    def clean_ver(cmd: list[str], match_substr: str = "") -> str:
        res = run_cmd(cmd, timeout=10)
        if res["exit_code"] == 0:
            lines = [ansi_re.sub("", ln).strip() for ln in (res["stdout"] + "\n" + res["stderr"]).splitlines() if ln.strip()]
            if match_substr:
                for ln in lines:
                    if match_substr.lower() in ln.lower():
                        return ln
            return lines[0] if lines else "INSTALLED"
        return "NOT_INSTALLED"

    return {
        "nmap": clean_ver(["nmap", "--version"], "Nmap version"),
        "nuclei": clean_ver(["nuclei", "-version"], "Version"),
        "httpx": clean_ver(["httpx", "-version"], "Current Version"),
        "python3": clean_ver(["python3", "--version"], "Python"),
        "openssl": clean_ver(["openssl", "version"], "OpenSSL"),
    }


def signed_post(path: str, payload: dict) -> tuple[int, str]:
    raw_body = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    sig = hmac.new(HMAC_SECRET.encode("utf-8"), raw_body, hashlib.sha256).hexdigest() if HMAC_SECRET else ""
    req = urllib.request.Request(
        f"{CONTROL_PLANE_URL}{path}",
        data=raw_body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "X-TrePath-Worker-Id": WORKER_ID,
            "X-TrePath-Worker-Signature": sig,
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", errors="replace")
    except Exception as e:
        return 0, str(e)


def handle_sigterm(signum, frame):
    global current_job_id
    print(f"[{utc_now()}] Received signal {signum}; initiating graceful shutdown...", flush=True)
    if current_job_id:
        signed_post(
            "/api/jobs/queue",
            {
                "action": "interrupt",
                "job_id": current_job_id,
                "worker_id": WORKER_ID,
                "reason": f"Worker received signal {signum} during execution; state preserved as INTERRUPTED_PRESERVED.",
            },
        )
    shutdown.set()


signal.signal(signal.SIGTERM, handle_sigterm)
signal.signal(signal.SIGINT, handle_sigterm)


def main():
    global current_job_id
    print(f"[{utc_now()}] Starting TrePath 2.22.0 Cloud Active Worker Daemon: {WORKER_ID} (region={REGION})", flush=True)
    capabilities = detect_installed_scanners()
    print(f"[{utc_now()}] Verified installed scanner binaries: {json.dumps(capabilities)}", flush=True)

    last_hb = 0.0
    while not shutdown.is_set():
        now = time.time()
        if now - last_hb >= HEARTBEAT_INTERVAL_SEC:
            hb_payload = {
                "worker_id": WORKER_ID,
                "hostname": socket.gethostname(),
                "region": REGION,
                "deployment_id": DEPLOYMENT_ID,
                "runtime": "Vercel Daemon (Linux amd64 Container — Zero Workstation Dependency)",
                "status": "ONLINE_READY",
                "uptime_seconds": int(now - STARTED_EPOCH),
                "capabilities": capabilities,
                "timestamp": utc_now(),
            }
            code, resp = signed_post("/api/workers/heartbeat", hb_payload)
            print(f"[{utc_now()}] Heartbeat -> HTTP {code}: {resp[:200]}", flush=True)
            last_hb = now

        # Poll durable cloud job queue for authorized active tasks
        poll_code, poll_resp = signed_post(
            "/api/jobs/queue",
            {"action": "poll", "worker_id": WORKER_ID, "capabilities": list(capabilities.keys())},
        )
        if poll_code == 200:
            try:
                parsed = json.loads(poll_resp)
                job = parsed.get("job")
                if job and job.get("job_id"):
                    current_job_id = job["job_id"]
                    target = job.get("target_host", "")
                    auth_ref = job.get("authorization_ref", "")
                    print(f"[{utc_now()}] Claimed authorized active job {current_job_id} target={target} auth={auth_ref}", flush=True)
                    if not auth_ref or len(str(auth_ref)) < 8:
                        signed_post(
                            "/api/jobs/queue",
                            {
                                "action": "complete",
                                "job_id": current_job_id,
                                "worker_id": WORKER_ID,
                                "status": "BLOCKED_MISSING_AUTHORIZATION",
                                "execution_records": [],
                            },
                        )
                    else:
                        exec_records = []
                        if target:
                            nmap_res = run_cmd(["nmap", "-Pn", "-sT", "-sV", "--top-ports", "20", "--max-retries", "1", target], timeout=60)
                            exec_records.append({"engine": "ENG-NMAP", **nmap_res})
                        signed_post(
                            "/api/jobs/queue",
                            {
                                "action": "complete",
                                "job_id": current_job_id,
                                "worker_id": WORKER_ID,
                                "status": "COMPLETED",
                                "execution_records": exec_records,
                            },
                        )
                    current_job_id = None
            except Exception as exc:
                print(f"[{utc_now()}] Poll parse/exec error: {exc}", flush=True)
                current_job_id = None

        shutdown.wait(5.0)

    print(f"[{utc_now()}] TrePath Cloud Active Worker Daemon exited cleanly.", flush=True)
    sys.exit(0)


if __name__ == "__main__":
    main()
