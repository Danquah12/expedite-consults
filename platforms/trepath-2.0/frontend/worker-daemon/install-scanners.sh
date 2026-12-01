#!/usr/bin/env bash
# TrePath always-on active scanner worker — toolchain installer.
# Used by the daemon Dockerfile and by the pre-deploy verification VM so both are identical.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

apt-get update -qq
apt-get install -y -qq --no-install-recommends \
  ca-certificates curl unzip tar python3 openssl nmap \
  default-jre-headless openvas-scanner redis-server redis-tools
rm -rf /var/lib/apt/lists/*

gh_latest() { curl -sSL "https://api.github.com/repos/$1/releases/latest" | python3 -c "import sys,json; print(json.load(sys.stdin)['tag_name'])"; }

# ProjectDiscovery Nuclei + httpx (Linux amd64)
NUCLEI_TAG=$(gh_latest projectdiscovery/nuclei)
curl -sSL "https://github.com/projectdiscovery/nuclei/releases/download/${NUCLEI_TAG}/nuclei_${NUCLEI_TAG#v}_linux_amd64.zip" -o /tmp/nuclei.zip
unzip -o -q /tmp/nuclei.zip -d /usr/local/bin/ && chmod +x /usr/local/bin/nuclei && rm -f /tmp/nuclei.zip

HTTPX_TAG=$(gh_latest projectdiscovery/httpx)
curl -sSL "https://github.com/projectdiscovery/httpx/releases/download/${HTTPX_TAG}/httpx_${HTTPX_TAG#v}_linux_amd64.zip" -o /tmp/httpx.zip
unzip -o -q /tmp/httpx.zip -d /usr/local/bin/ && chmod +x /usr/local/bin/httpx && rm -f /tmp/httpx.zip

# Official community templates baked into the image (no runtime download needed)
nuclei -update-templates -silent -ud /opt/nuclei-templates >/dev/null 2>&1 || true

# OWASP ZAP (Linux cross-platform package)
ZAP_TAG=$(gh_latest zaproxy/zaproxy)
mkdir -p /opt/zap
curl -sSL "https://github.com/zaproxy/zaproxy/releases/download/${ZAP_TAG}/ZAP_${ZAP_TAG#v}_Linux.tar.gz" -o /tmp/zap.tar.gz
tar -xzf /tmp/zap.tar.gz -C /opt/zap --strip-components=1 && rm -f /tmp/zap.tar.gz
ln -sf /opt/zap/zap.sh /usr/local/bin/zap.sh

# OpenVAS NASL runtime configuration (redis socket + local unsigned NVTs)
mkdir -p /etc/openvas /var/run/redis-openvas /run/redis-openvas
printf "db_address = /var/run/redis-openvas/redis-server.sock\nnasl_no_signature_check = yes\n" > /etc/openvas/openvas.conf

echo "=== INSTALLED VERSIONS ==="
nmap --version | head -n 1
nuclei -version 2>&1 | grep -i version | tail -n 1
httpx -version 2>&1 | grep -i version | tail -n 1
openvas-nasl --version 2>&1 | head -n 1
java -version 2>&1 | head -n 1
ls /opt/zap/zap.sh
ls -d /opt/nuclei-templates 2>/dev/null && find /opt/nuclei-templates -name '*.yaml' | wc -l
