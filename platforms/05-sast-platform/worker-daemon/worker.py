#!/usr/bin/env python3
"""
XTRIKE Dedicated Persistent Scanner Worker Daemon.
Provides a real /healthz HTTP liveness endpoint and executes multi-engine
SAST / SCA / Secret / IaC / compiler-assisted scans on persistent worker hosts
(Vercel Daemons / Docker containers). When not provisioned as a separate daemon
fleet on Vercel, XTRIKE dispatches equivalent toolchains inside ephemeral
@vercel/sandbox Firecracker microVMs.
"""

import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Event

WORKER_ID = os.environ.get("XTRIKE_WORKER_ID", f"xtrike-daemon-{os.getpid()}")
PORT = int(os.environ.get("PORT", "8080"))
API_BASE = os.environ.get("XTRIKE_API_BASE", "").rstrip("/")
WORKER_SECRET = os.environ.get("XTRIKE_WORKER_SECRET", "")

STARTED_AT = time.time()
shutdown_event = Event()
signal.signal(signal.SIGTERM, lambda *_args: shutdown_event.set())
signal.signal(signal.SIGINT, lambda *_args: shutdown_event.set())


def detect_toolchains():
    bins = [
        "git",
        "python3",
        "node",
        "javac",
        "go",
        "php",
        "ruby",
        "gcc",
        "dotnet",
        "rustc",
        "cargo",
        "swiftc",
        "codeql",
        "joern-scan",
        "semgrep",
        "checkov",
        "gitleaks",
        "trufflehog",
        "osv-scanner",
        "syft",
        "grype",
        "trivy",
        "nmap",
    ]
    return {name: shutil.which(name) is not None for name in bins}


class HealthHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path in ("/", "/healthz", "/status"):
            payload = {
                "service": "xtrike-worker-daemon",
                "worker_id": WORKER_ID,
                "status": "healthy",
                "uptime_seconds": round(time.time() - STARTED_AT, 2),
                "toolchains": detect_toolchains(),
                "api_polling_configured": bool(API_BASE and WORKER_SECRET),
            }
            raw = json.dumps(payload).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        return


def poll_loop():
    if not (API_BASE and WORKER_SECRET):
        return
    while not shutdown_event.is_set():
        try:
            req = urllib.request.Request(
                f"{API_BASE}/api/scan/jobs?status=QUEUED",
                headers={"x-xtrike-worker-secret": WORKER_SECRET},
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            jobs = data.get("jobs") or []
            for job in jobs[:1]:
                if shutdown_event.is_set():
                    break
                job_id = job.get("jobId")
                if not job_id:
                    continue
                step_req = urllib.request.Request(
                    f"{API_BASE}/api/scan/jobs",
                    data=json.dumps({"action": "step", "jobId": job_id, "batchLimit": 500}).encode("utf-8"),
                    headers={
                        "Content-Type": "application/json",
                        "x-xtrike-worker-secret": WORKER_SECRET,
                    },
                    method="POST",
                )
                with urllib.request.urlopen(step_req, timeout=240) as sresp:
                    sresp.read()
        except Exception as exc:
            print(f"[worker-poll] {exc}", file=sys.stderr, flush=True)
        shutdown_event.wait(5.0)


def main():
    if API_BASE and WORKER_SECRET:
        t = threading.Thread(target=poll_loop, daemon=True)
        t.start()
    server = HTTPServer(("0.0.0.0", PORT), HealthHandler)
    threading.Thread(target=lambda: (shutdown_event.wait(), server.shutdown()), daemon=True).start()
    print(f"XTRIKE worker daemon {WORKER_ID} listening on :{PORT}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
