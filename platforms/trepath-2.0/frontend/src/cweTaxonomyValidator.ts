/**
 * TrePath 2.26.0 (TP226.0) — Semantic CWE Taxonomy Validator (Directive #3).
 *
 * Prevents inappropriate CWE mappings (for example, CWE-295 Improper Certificate
 * Validation when certificate chain & hostname validation succeeded and the actual
 * defect is weak cipher acceptance -> CWE-327 or weak key/protocol -> CWE-326).
 */

export interface TlsCweSelection {
  cwe_id: string
  cwe_name: string
  rationale: string
}

export function selectCanonicalTlsCwe(flags: {
  acceptsLegacyTls: boolean
  weakCiphersAccepted: boolean
  expiredCert: boolean
  weakKey: boolean
  chainOrHostFailed: boolean
}): TlsCweSelection {
  if (flags.chainOrHostFailed || flags.expiredCert) {
    return {
      cwe_id: 'CWE-295',
      cwe_name: 'Improper Certificate Validation',
      rationale: 'Certificate chain validation, hostname match, or validity window check failed.'
    }
  }
  if (flags.weakCiphersAccepted) {
    return {
      cwe_id: 'CWE-327',
      cwe_name: 'Use of a Broken or Risky Cryptographic Algorithm',
      rationale: 'Certificate validation succeeded; defect is acceptance of weak or legacy TLS cipher suite(s).'
    }
  }
  return {
    cwe_id: 'CWE-326',
    cwe_name: 'Inadequate Encryption Strength',
    rationale: 'Certificate validation succeeded; defect is deprecated TLS protocol version or inadequate cryptographic key strength.'
  }
}

export interface CweSemanticValidationResult {
  valid: boolean
  cwe_id: string
  expected_cwes: string[]
  violation: string | null
}

const CWE_RX = /^CWE-\d+$/

export function validateFindingCweSemantics(finding: {
  finding_key?: string
  title?: string
  cwe_id?: string
  proof_substate?: string
  finding_category?: string
  chain_trusted?: boolean | null
  hostname_verified?: boolean | null
}): CweSemanticValidationResult {
  const key = String(finding.finding_key || '').toUpperCase()
  const title = String(finding.title || '')
  const sub = String(finding.proof_substate || '').toUpperCase()
  const cwe = String(finding.cwe_id || '').trim().toUpperCase()

  if (!CWE_RX.test(cwe)) {
    return {
      valid: false,
      cwe_id: cwe || 'MISSING',
      expected_cwes: ['CWE-<ID>'],
      violation: `Missing or malformed CWE identifier "${cwe}" on ${finding.finding_key || title}.`
    }
  }

  // Rule 1: Weak TLS Cipher Acceptance with valid cert/hostname CANNOT map to CWE-295
  const isWeakCipherFinding =
    sub === 'WEAK_TLS_CIPHER_ACCEPTED' ||
    (/weak\s+tls\s+cipher/i.test(title) && !/expired|untrusted|mismatch/i.test(title))
  if (isWeakCipherFinding) {
    const certFailed = finding.chain_trusted === false || finding.hostname_verified === false
    if (!certFailed && cwe === 'CWE-295') {
      return {
        valid: false,
        cwe_id: cwe,
        expected_cwes: ['CWE-327', 'CWE-326'],
        violation: `Semantic CWE violation on ${finding.finding_key || title}: CWE-295 (Improper Certificate Validation) assigned to weak-cipher acceptance where certificate validation succeeded; expected CWE-327 or CWE-326.`
      }
    }
    const allowed = certFailed ? ['CWE-295', 'CWE-327', 'CWE-326'] : ['CWE-327', 'CWE-326']
    if (!allowed.includes(cwe)) {
      return {
        valid: false,
        cwe_id: cwe,
        expected_cwes: allowed,
        violation: `Semantic CWE mismatch on weak-cipher finding ${finding.finding_key || title}: got ${cwe}, expected ${allowed.join(' or ')}.`
      }
    }
    return { valid: true, cwe_id: cwe, expected_cwes: allowed, violation: null }
  }

  // Rule 2: Deprecated TLS protocol or weak public key with valid cert cannot use CWE-295
  if (sub === 'LEGACY_TLS_DOWNGRADE_ACCEPTED' || sub === 'TLS_WEAK_PUBLIC_KEY') {
    const certFailed = finding.chain_trusted === false || finding.hostname_verified === false
    if (!certFailed && cwe === 'CWE-295') {
      return {
        valid: false,
        cwe_id: cwe,
        expected_cwes: ['CWE-326', 'CWE-327'],
        violation: `Semantic CWE violation on ${finding.finding_key || title}: CWE-295 used for protocol/key strength weakness while certificate trust succeeded.`
      }
    }
    return { valid: true, cwe_id: cwe, expected_cwes: ['CWE-326', 'CWE-327'], violation: null }
  }

  // Rule 3: Canonical header & active vulnerability taxonomy rules
  const checkExpected = (expected: string[], label: string): CweSemanticValidationResult => {
    if (!expected.includes(cwe)) {
      return {
        valid: false,
        cwe_id: cwe,
        expected_cwes: expected,
        violation: `Semantic CWE mismatch for ${label} (${finding.finding_key || title}): got ${cwe}, expected ${expected.join(' or ')}.`
      }
    }
    return { valid: true, cwe_id: cwe, expected_cwes: expected, violation: null }
  }

  if (key.includes('HTTP-CSP-') || /\bcontent-security-policy\b/i.test(title)) {
    return checkExpected(['CWE-693', 'CWE-16'], 'Content-Security-Policy')
  }
  if (key.includes('HTTP-HSTS-DUPLICATE')) {
    return checkExpected(['CWE-16', 'CWE-319'], 'Duplicate HSTS')
  }
  if (key.includes('HTTP-HSTS-MISSING') || key.includes('HTTP-CLEARTEXT-NO-HTTPS')) {
    return checkExpected(['CWE-319', 'CWE-523'], 'HSTS / Cleartext HTTP')
  }
  if (key.includes('HTTP-CLICKJACK') || key.includes('HTTP-XFO')) {
    return checkExpected(['CWE-1021', 'CWE-693'], 'Clickjacking / X-Frame-Options')
  }
  if (key.includes('HTTP-NOSNIFF')) {
    return checkExpected(['CWE-16', 'CWE-693'], 'X-Content-Type-Options')
  }
  if (key.includes('SQLI') || /sql\s+(query|injection)/i.test(title)) {
    return checkExpected(['CWE-89'], 'SQL Injection')
  }
  if (key.includes('BFLA') || /broken function-level authorization/i.test(title)) {
    return checkExpected(['CWE-285', 'CWE-862', 'CWE-306'], 'Broken Function-Level Authorization')
  }
  if (key.includes('ZAP-DAST') || /cross site scripting|output reflection/i.test(title)) {
    return checkExpected(['CWE-79', 'CWE-693'], 'XSS / DAST Reflection')
  }
  if (key.includes('OPENVAS-EXPOSED-DEBUG') || /\/debug\/config/i.test(title)) {
    return checkExpected(['CWE-215', 'CWE-200'], 'Debug Endpoint Exposure')
  }
  if (key.includes('EXPOSED-ENV') || key.includes('NMAP-OPEN-PORTS')) {
    return checkExpected(['CWE-200', 'CWE-538'], 'Sensitive Config / Port Exposure')
  }
  if (key.includes('XTRIKE-SEC-')) {
    return checkExpected(['CWE-798', 'CWE-259'], 'Hardcoded Secret')
  }
  if (key.includes('XTRIKE-SCA-')) {
    return checkExpected(['CWE-1104', 'CWE-1395'], 'Unpinned / Vulnerable Dependency')
  }

  return { valid: true, cwe_id: cwe, expected_cwes: [cwe], violation: null }
}

export function validateAllFindingsTaxonomy(findings: any[]): {
  valid: boolean
  total_checked: number
  violations: Array<{ finding_key: string; cwe_id: string; violation: string }>
} {
  const violations: Array<{ finding_key: string; cwe_id: string; violation: string }> = []
  for (const f of findings || []) {
    const res = validateFindingCweSemantics(f)
    if (!res.valid && res.violation) {
      violations.push({
        finding_key: String(f?.finding_key || f?.id || 'UNKNOWN'),
        cwe_id: res.cwe_id,
        violation: res.violation
      })
    }
  }
  return {
    valid: violations.length === 0,
    total_checked: (findings || []).length,
    violations
  }
}
