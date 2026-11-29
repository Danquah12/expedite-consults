# TrePath 2.21.0 — Persistent Isolated Cloud Active Scanner Worker (P0-01..P0-04)
# Runs 24/7 on Fly.io / AWS ECS / Render / Railway / Kubernetes with ZERO developer workstation dependency.
FROM python:3.12-slim

ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONUNBUFFERED=1 \
    TREPATH_WORKER_VERSION=2.21.0

RUN apt-get update && apt-get install -y --no-install-recommends \
    nmap \
    ca-certificates \
    curl \
    unzip \
    sqlite3 \
    && rm -rf /var/lib/apt/lists/*

# Install ProjectDiscovery httpx & nuclei static Linux binaries for active CVE/template execution
RUN curl -sSL https://github.com/projectdiscovery/httpx/releases/latest/download/httpx_1.6.10_linux_amd64.zip -o /tmp/httpx.zip \
    && unzip -o /tmp/httpx.zip -d /usr/local/bin httpx && chmod +x /usr/local/bin/httpx && rm -f /tmp/httpx.zip || true

WORKDIR /opt/trepath-worker
COPY worker_daemon.py /opt/trepath-worker/worker_daemon.py

RUN mkdir -p /var/lib/trepath-worker/queue /var/lib/trepath-worker/artifacts
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8080/health || exit 1

CMD ["python3", "/opt/trepath-worker/worker_daemon.py"]
