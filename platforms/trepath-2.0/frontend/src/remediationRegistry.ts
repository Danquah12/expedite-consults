/**
 * Provider-Aware & Rule/CWE-Keyed Remediation Registry (`TP228`).
 *
 * Pure module: zero `node:*` imports.
 * Eliminates misapplied generic SQLi/injection guidance on Terraform, Kubernetes,
 * secrets, C/C++, Rust, template, and cryptography findings.
 */

export type CloudProvider = 'aws' | 'alicloud' | 'azure' | 'gcp' | 'kubernetes' | 'generic'

export interface RemediationLookupInput {
  rule_id: string
  cwe_id?: string | null
  file_path?: string | null
  evidence_line?: string | null
  resource_type?: string | null
  fallback?: string | null
}

export function detectCloudProvider(input: {
  file_path?: string | null
  resource_type?: string | null
  evidence_line?: string | null
  rule_id?: string | null
}): CloudProvider {
  const combined = `${input.resource_type || ''} ${input.file_path || ''} ${input.evidence_line || ''}`.toLowerCase()
  if (/k8s/.test(String(input.rule_id || '').toLowerCase()) || /\bkind\s*:|\bapiversion\s*:/.test(combined)) {
    return 'kubernetes'
  }
  if (/(?:^|[/_.-])alicloud(?:[/_.-]|$)|\balicloud_|alibaba/i.test(combined)) return 'alicloud'
  if (/(?:^|[/_.-])azurerm(?:[/_.-]|$)|\bazurerm_/i.test(combined)) return 'azure'
  if (/(?:^|[/_.-])(?:gcp|google)(?:[/_.-]|$)|\bgoogle_/i.test(combined)) return 'gcp'
  if (/(?:^|[/_.-])aws(?:[/_.-]|$)|\baws_/i.test(combined)) return 'aws'
  return 'generic'
}

export function resolveStaticRemediation(input: RemediationLookupInput): string {
  const rule = String(input.rule_id || '').trim().toUpperCase()
  const cwe = String(input.cwe_id || '').trim().toUpperCase()
  const provider = detectCloudProvider(input)
  const ev = String(input.evidence_line || '').toLowerCase()

  // 1. Terraform IaC rules (provider + resource/property aware)
  if (rule === 'XTRIKE-IAC-TF-001') {
    if (provider === 'alicloud' || ev.includes('alicloud_oss')) {
      return 'Set Alibaba Cloud OSS bucket acl = "private", disable public-read/public-read-write grants, and enforce OSS Block Public Access and RAM bucket policies.'
    }
    if (provider === 'azure') {
      return 'Set Azure Storage container access_type = "private" and disable public network/blob anonymous access on azurerm_storage_account.'
    }
    if (provider === 'gcp') {
      return 'Remove allUsers and allAuthenticatedUsers IAM bindings from Google Cloud Storage buckets and enable public_access_prevention = "enforced".'
    }
    return 'Restrict AWS S3 bucket ACL to "private" and enable all four aws_s3_bucket_public_access_block protections (block_public_acls, block_public_policy, ignore_public_acls, restrict_public_buckets).'
  }
  if (rule === 'XTRIKE-IAC-TF-002') {
    if (provider === 'alicloud') {
      return 'Restrict Alibaba Cloud security group cidr_ip ingress rules to explicit trusted corporate/bastion CIDR ranges rather than 0.0.0.0/0 on administrative or database ports.'
    }
    if (provider === 'azure') {
      return 'Restrict azurerm_network_security_rule source_address_prefix to explicit trusted CIDRs or VPN/bastion subnets instead of "*" or "0.0.0.0/0".'
    }
    if (provider === 'gcp') {
      return 'Restrict google_compute_firewall source_ranges to trusted corporate or IAP proxy CIDRs instead of 0.0.0.0/0.'
    }
    return 'Restrict security group ingress cidr_blocks / ipv6_cidr_blocks to explicit trusted CIDRs, private subnets, or bastion/VPN endpoints rather than 0.0.0.0/0 or ::/0.'
  }
  if (rule === 'XTRIKE-IAC-TF-003') {
    return 'Replace wildcard IAM Effect=Allow, Action="*", Resource="*" statements with least-privilege actions scoped to specific resource ARNs.'
  }
  if (rule === 'XTRIKE-IAC-TF-004') {
    if (provider === 'alicloud') {
      return 'Enable encryption at rest on Alibaba Cloud RDS/ECS storage using KMS-managed keys instead of encrypted = false / storage_encrypted = false.'
    }
    return 'Enable encryption at rest (storage_encrypted = true / encrypted = true) backed by a customer-managed KMS key and migrate unencrypted snapshots/instances.'
  }
  if (rule === 'XTRIKE-IAC-TF-007') {
    return 'Set publicly_accessible = false, deploy the database inside private VPC subnets with no internet gateway route, and restrict security group ingress to application tiers only.'
  }
  if (rule === 'XTRIKE-IAC-TF-005') {
    return `Remove hardcoded credentials from ${provider === 'alicloud' ? 'Alibaba Cloud' : provider === 'aws' ? 'AWS' : provider === 'azure' ? 'Azure' : provider === 'gcp' ? 'GCP' : 'Terraform'} IaC files, revoke/rotate exposed keys immediately, and inject credentials at runtime from a secret manager (e.g. KMS/Secrets Manager/SSM or marked-sensitive CI variables).`
  }
  if (rule === 'XTRIKE-IAC-TF-006') {
    return 'Remove insecure = true / skip_tls_verify = true and enforce strict X.509 certificate and CA trust verification.'
  }

  // 2. Kubernetes YAML IaC rules
  if (rule === 'XTRIKE-IAC-K8S-001') {
    return 'Set securityContext.privileged: false and allowPrivilegeEscalation: false on Kubernetes containers.'
  }
  if (rule === 'XTRIKE-IAC-K8S-002') {
    return 'Set securityContext.runAsNonRoot: true and specify a non-zero UID (e.g., runAsUser: 10001) on Kubernetes pods and containers.'
  }
  if (rule === 'XTRIKE-IAC-K8S-003') {
    return 'Disable hostNetwork, hostPID, and hostIPC on the Pod spec, and replace sensitive hostPath mounts (/, /etc, docker.sock) with scoped EmptyDir or PVC volumes.'
  }
  if (rule === 'XTRIKE-IAC-K8S-004') {
    return 'Set securityContext.capabilities.drop: ["ALL"] and omit high-privilege Linux capabilities such as SYS_ADMIN, NET_ADMIN, SYS_PTRACE, and ALL.'
  }
  if (rule === 'XTRIKE-IAC-K8S-005') {
    return 'Restrict Kubernetes RBAC Role/ClusterRole verbs and resources to explicit least-privilege objects, and never bind cluster-admin to system:anonymous or system:unauthenticated.'
  }

  // 3. Template XSS rules
  if (rule.startsWith('XTRIKE-TPL-')) {
    return 'Use auto-escaped template interpolation ({{ ... }}, <%= ... %>, @expr, standard Vue mustache binding) instead of raw/unescaped HTML directives, or sanitize explicitly with an allowlist HTML sanitizer (e.g., DOMPurify).'
  }

  // 4. Rust rules
  if (rule === 'XTRIKE-RS-TLS-SKIP') {
    return 'Remove danger_accept_invalid_certs(true) and danger_accept_invalid_hostnames(true) so TLS peer certificates and hostnames are strictly verified.'
  }
  if (rule === 'XTRIKE-RS-UNSAFE-MEM') {
    return 'Prefer safe Rust abstractions and checked slice/indexing APIs, or encapsulate and document strict memory-safety invariants for every unsafe block.'
  }

  // 5. C/C++ memory/system rules
  if (rule === 'XTRIKE-DF-CPP-OVERFLOW' || cwe === 'CWE-120') {
    return 'Replace unbounded buffer writes (strcpy/strcat/sprintf/gets) with bounds-checked alternatives (snprintf/strncpy with explicit size, std::string) and enforce destination capacity limits.'
  }
  if (rule === 'XTRIKE-DF-CPP-FMTSTR' || cwe === 'CWE-134') {
    return 'Pass an explicit constant format string (e.g., printf("%s", value)) and never treat untrusted input as a format string.'
  }
  if (rule === 'XTRIKE-DF-CPP-UAF' || cwe === 'CWE-416') {
    return 'Nullify freed pointers immediately after free()/delete, enforce single-ownership RAII/smart pointers, and prevent post-free dereferences.'
  }

  // 6. Canonical CWE-keyed defaults
  switch (cwe) {
    case 'CWE-89':
      return 'Use parameterized prepared statements or bound ORM query parameters exclusively; never concatenate untrusted input into SQL strings.'
    case 'CWE-78':
      return 'Avoid shell invocation with untrusted input; use parameterized process APIs with shell=false / execFile and strict argument allowlists.'
    case 'CWE-94':
    case 'CWE-95':
      return 'Never pass untrusted input into dynamic code evaluation (eval, exec, Function, vm); use safe declarative parsers or fixed dispatch maps.'
    case 'CWE-79':
      return 'Apply context-aware HTML output encoding on untrusted values, enforce strict Content-Security-Policy, and avoid raw DOM/HTML sinks.'
    case 'CWE-22':
      return 'Canonicalize paths with realpath/path.resolve, enforce containment inside an intended base directory allowlist, or restrict input to validated basenames.'
    case 'CWE-502':
      return 'Avoid deserializing untrusted binary/YAML streams with unsafe loaders; use strict JSON schemas or safe loaders (yaml.safe_load, safe ObjectInputFilter).'
    case 'CWE-611':
      return 'Disable external entity resolution (DTD/XXE) and external schema fetching on XML parsers (defusedxml, DISALLOW_DOCTYPE_DECL).'
    case 'CWE-918':
      return 'Validate destination URLs against an explicit host/scheme allowlist and block requests to loopback, link-local, and RFC1918 private addresses.'
    case 'CWE-601':
      return 'Validate redirect targets against relative paths or a fixed allowlist of trusted origins.'
    case 'CWE-327':
    case 'CWE-328':
    case 'CWE-326':
      return 'Replace weak or deprecated cryptographic primitives (MD5, SHA-1, DES, ECB) with SHA-256/SHA-3 or AEAD ciphers (AES-GCM, ChaCha20-Poly1305).'
    case 'CWE-330':
      return 'Use a cryptographically secure pseudo-random generator (CSPRNG such as secrets, crypto.randomBytes, SecureRandom) for tokens, salts, and nonces.'
    case 'CWE-295':
      return 'Enable full TLS certificate and hostname verification against system/pinned CA roots.'
    case 'CWE-798':
      return 'Revoke/rotate any exposed literal credential, remove it from source control, and load secrets from a managed secret store at runtime.'
    case 'CWE-284':
    case 'CWE-285':
    case 'CWE-862':
    case 'CWE-863':
      return 'Enforce server-side authentication, object ownership checks, and least-privilege authorization on the resource/endpoint.'
    case 'CWE-311':
      return 'Enable strong encryption at rest and in transit for sensitive data and storage volumes.'
    case 'CWE-732':
    case 'CWE-250':
    case 'CWE-269':
      return 'Restrict permissions, privileges, and network/resource policies to least-privilege access.'
    default:
      if (input.fallback && String(input.fallback).trim()) return String(input.fallback).trim()
      return 'Validate input and enforce control-specific security configuration appropriate to the affected asset and CWE.'
  }
}
