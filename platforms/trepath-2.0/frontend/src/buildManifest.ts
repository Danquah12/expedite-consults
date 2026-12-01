/**
 * TrePath 2.25.0 (TP225.0) — Authoritative Unified Build & Release Manifest.
 * Single source of truth consumed by HTML title, React UI, Serverless API,
 * Active Cloud Workers, Acceptance/Regression Suites, and PDF Report Builder (Gate VERSION-022).
 */
export const TREPATH_BUILD_MANIFEST = {
  platform_name: 'TrePath',
  platform_version: '2.25.0',
  release_id: 'TP225.0',
  release_codename: 'Operational Scanner Validation & Evidence Integrity',
  release_title: 'TrePath 2.25.0 (TP225.0) - Operational Scanner Validation & Evidence Integrity',
  running_header_brand: 'TREPATH 2.25.0 (TP225.0) | UNIFIED SECURITY ASSURANCE',
  developer: 'Expedite Consults Ltd',
  build_identifier: 'TP225.0-BUILD-20261130-OPERATIONAL-VALIDATION',
  risk_policy_version: 'TrePath-RiskPolicy-2.25.0',
  report_schema_version: '2.25.0',
  evidence_bundle_schema: 'TrePath-EvidenceBundle-v2.25.0',
  xtrike_evidence_compatibility: 'XTRIKE-EvidenceSchema-v2.25',
  trust_anchor_key_id: 'TP-ORG-ED25519-2026-01',
  trust_anchor_public_url: 'https://trepath-2-0.vercel.app/.well-known/trepath-pubkey.pem',
  organization: 'Expedite Consults Ltd'
} as const

/**
 * Legacy contamination markers banned from rendered reports when not supported
 * by the active scan's live execution telemetry (Gate TEMPLATE-014 / TP222-AT-016).
 */
export const BANNED_FIXTURE_MARKERS = [
  'Apache Tomcat 8.5.34',
  'Samba smbd 4.6.2',
  'Apache 2.4.38',
  'PHPInfo',
  '192.168.195.139',
  '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08', // SHA-256("test")
  '4.2.1.500',
  '[object Object]',
  'Pundefined',
  'Priority: undefined',
  'Severity: undefined',
  'Scan #34'
] as const

export const LEGACY_CONTRADICTION_MARKERS = [
  'local active sensor tunnel offline',
  'local sensor tunnel was offline',
  'local sensor tunnel offline',
  'Local sensor offline logged'
] as const
