#!/usr/bin/env bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive
export DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1

# Core AST & Multi-Engine Static/SCA/Secret/IaC Scanners
pip3 install --no-cache-dir --break-system-packages \
  semgrep checkov tree-sitter tree-sitter-language-pack

# Rust toolchain + libicu runtime for .NET 8
apt-get update -qq && apt-get install -y -qq --no-install-recommends rustc cargo libicu-dev nmap && rm -rf /var/lib/apt/lists/* || true

# .NET 8.0 SDK
curl -sSfL https://dot.net/v1/dotnet-install.sh -o /tmp/dotnet-install.sh && chmod +x /tmp/dotnet-install.sh
/tmp/dotnet-install.sh --channel 8.0 --install-dir /opt/dotnet --no-path && rm -f /tmp/dotnet-install.sh
ln -sf /opt/dotnet/dotnet /usr/local/bin/dotnet

# Offline Semgrep rule pack
mkdir -p /opt/semgrep-rules
git clone --depth 1 https://github.com/semgrep/semgrep-rules.git /opt/semgrep-rules || true

# TypeScript Compiler AST package for semantic JS/TS checks inside worker
npm install --prefix /opt/xtrike-node --no-save typescript

# GitHub CodeQL CLI (resolve tag via web redirect to avoid api.github.com 60 req/hr rate limits)
CODEQL_TAG=$(curl -sILo /dev/null -w '%{url_effective}' "https://github.com/github/codeql-cli-binaries/releases/latest" | awk -F/ '{print $NF}')
CODEQL_TAG="${CODEQL_TAG:-v2.27.6}"
curl -sSfL "https://github.com/github/codeql-cli-binaries/releases/download/${CODEQL_TAG}/codeql-linux64.zip" -o /tmp/codeql.zip || \
  curl -sSfL "https://github.com/github/codeql-cli-binaries/releases/download/v2.27.6/codeql-linux64.zip" -o /tmp/codeql.zip
unzip -q /tmp/codeql.zip -d /opt && rm -f /tmp/codeql.zip
ln -sf /opt/codeql/codeql /usr/local/bin/codeql
mkdir -p /opt/codeql-packs
HOME=/opt/codeql-packs codeql pack download codeql/javascript-queries codeql/python-queries codeql/java-queries codeql/go-queries codeql/csharp-queries >/dev/null 2>&1 || true

# Gitleaks
curl -sSfL https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz \
  | tar -xz -C /usr/local/bin gitleaks

# TruffleHog
curl -sSfL https://raw.githubusercontent.com/trufflesecurity/trufflehog/main/scripts/install.sh \
  | sh -s -- -b /usr/local/bin

# OSV-Scanner
curl -sSfL https://github.com/google/osv-scanner/releases/download/v2.0.1/osv-scanner_linux_amd64 \
  -o /usr/local/bin/osv-scanner && chmod +x /usr/local/bin/osv-scanner

# Syft & Grype
curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
curl -sSfL https://raw.githubusercontent.com/anchore/grype/main/install.sh | sh -s -- -b /usr/local/bin

# Trivy
curl -sSfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sh -s -- -b /usr/local/bin

echo "XTRIKE worker scanners (incl. .NET, Rust, CodeQL) installed."
