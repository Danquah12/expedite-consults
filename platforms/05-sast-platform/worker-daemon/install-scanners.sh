#!/usr/bin/env bash
set -euo pipefail

# Core AST & Multi-Engine Static/SCA/Secret/IaC Scanners
pip3 install --no-cache-dir --break-system-packages \
  semgrep checkov tree-sitter tree-sitter-language-pack

# Offline Semgrep rule pack
mkdir -p /opt/semgrep-rules
git clone --depth 1 https://github.com/semgrep/semgrep-rules.git /opt/semgrep-rules || true

# TypeScript Compiler AST package for semantic JS/TS checks inside worker
npm install --prefix /opt/xtrike-node --no-save typescript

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

echo "XTRIKE worker scanners installed."
