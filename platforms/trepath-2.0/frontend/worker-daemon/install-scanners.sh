#!/usr/bin/env bash
# TrePath always-on active & deep SAST/SCA scanner worker — toolchain installer.
# Used by the daemon Dockerfile and synchronized with the Firecracker snapshot toolchains.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

apt-get update -qq
apt-get install -y -qq --no-install-recommends \
  ca-certificates curl git unzip tar xz-utils python3 python3-pip python3-venv \
  openssl nmap default-jre-headless golang-go php-cli ruby gcc g++ rustc cargo libicu-dev \
  openvas-scanner redis-server redis-tools nodejs npm
rm -rf /var/lib/apt/lists/*

# .NET 8.0 SDK
curl -sSfL https://dot.net/v1/dotnet-install.sh -o /tmp/dotnet-install.sh && chmod +x /tmp/dotnet-install.sh
/tmp/dotnet-install.sh --channel 8.0 --install-dir /opt/dotnet --no-path && rm -f /tmp/dotnet-install.sh
ln -sf /opt/dotnet/dotnet /usr/local/bin/dotnet

gh_latest() {
  curl -sILo /dev/null -w '%{url_effective}' "https://github.com/$1/releases/latest" | awk -F/ '{print $NF}'
}

# ProjectDiscovery Nuclei + httpx (Linux amd64)
NUCLEI_TAG=$(gh_latest projectdiscovery/nuclei)
curl -sSL "https://github.com/projectdiscovery/nuclei/releases/download/${NUCLEI_TAG}/nuclei_${NUCLEI_TAG#v}_linux_amd64.zip" -o /tmp/nuclei.zip
unzip -o -q /tmp/nuclei.zip -d /usr/local/bin/ && chmod +x /usr/local/bin/nuclei && rm -f /tmp/nuclei.zip

HTTPX_TAG=$(gh_latest projectdiscovery/httpx)
curl -sSL "https://github.com/projectdiscovery/httpx/releases/download/${HTTPX_TAG}/httpx_${HTTPX_TAG#v}_linux_amd64.zip" -o /tmp/httpx.zip
unzip -o -q /tmp/httpx.zip -d /usr/local/bin/ && chmod +x /usr/local/bin/httpx && rm -f /tmp/httpx.zip

nuclei -update-templates -silent -ud /opt/nuclei-templates >/dev/null 2>&1 || true

# OWASP ZAP
ZAP_TAG=$(gh_latest zaproxy/zaproxy)
mkdir -p /opt/zap
curl -sSL "https://github.com/zaproxy/zaproxy/releases/download/${ZAP_TAG}/ZAP_${ZAP_TAG#v}_Linux.tar.gz" -o /tmp/zap.tar.gz
tar -xzf /tmp/zap.tar.gz -C /opt/zap --strip-components=1 && rm -f /tmp/zap.tar.gz
ln -sf /opt/zap/zap.sh /usr/local/bin/zap.sh

# Isolated Python venv for Semgrep, Checkov, Tree-sitter (avoids Debian packaging conflict on Ubuntu 26.04)
python3 -m venv /opt/trepath-venv
/opt/trepath-venv/bin/pip install --no-cache-dir semgrep checkov tree-sitter tree-sitter-language-pack
ln -sf /opt/trepath-venv/bin/semgrep /usr/local/bin/semgrep
ln -sf /opt/trepath-venv/bin/checkov /usr/local/bin/checkov
mkdir -p /opt/semgrep-rules
git clone --depth 1 https://github.com/semgrep/semgrep-rules.git /opt/semgrep-rules || true

GITLEAKS_TAG=$(gh_latest gitleaks/gitleaks)
curl -sSL "https://github.com/gitleaks/gitleaks/releases/download/${GITLEAKS_TAG}/gitleaks_${GITLEAKS_TAG#v}_linux_x64.tar.gz" | tar -xz -C /usr/local/bin gitleaks
curl -sSfL https://raw.githubusercontent.com/trufflesecurity/trufflehog/main/scripts/install.sh | sh -s -- -b /usr/local/bin
OSV_TAG=$(gh_latest google/osv-scanner)
curl -sSL "https://github.com/google/osv-scanner/releases/download/${OSV_TAG}/osv-scanner_linux_amd64" -o /usr/local/bin/osv-scanner && chmod +x /usr/local/bin/osv-scanner
curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
curl -sSfL https://raw.githubusercontent.com/anchore/grype/main/install.sh | sh -s -- -b /usr/local/bin
curl -sSfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sh -s -- -b /usr/local/bin

# GitHub CodeQL CLI + core packs
CODEQL_TAG=$(gh_latest github/codeql-cli-binaries)
curl -sSfL "https://github.com/github/codeql-cli-binaries/releases/download/${CODEQL_TAG}/codeql-linux64.zip" -o /tmp/codeql.zip
unzip -q /tmp/codeql.zip -d /opt && rm -f /tmp/codeql.zip
ln -sf /opt/codeql/codeql /usr/local/bin/codeql
mkdir -p /opt/codeql-packs
HOME=/opt/codeql-packs codeql pack download codeql/javascript-queries codeql/python-queries codeql/java-queries codeql/go-queries codeql/csharp-queries >/dev/null 2>&1 || true

mkdir -p /etc/openvas /var/run/redis-openvas /run/redis-openvas
printf "db_address = /var/run/redis-openvas/redis-server.sock\nnasl_no_signature_check = yes\n" > /etc/openvas/openvas.conf

echo "=== INSTALLED VERSIONS ==="
nmap --version | head -n 1
nuclei -version 2>&1 | grep -i version | tail -n 1
httpx -version 2>&1 | grep -i version | tail -n 1
openvas-nasl --version 2>&1 | head -n 1
semgrep --version 2>&1 | head -n 1
gitleaks version 2>&1 | head -n 1
osv-scanner --version 2>&1 | head -n 1
trivy --version 2>&1 | head -n 1
ls /opt/zap/zap.sh
