/**
 * Deterministic insecure-API / misconfiguration rules for non-Python languages (TP228-P1-08).
 *
 * These are line-level rules: each reports a fact about the code (a broken algorithm is selected, certificate
 * verification is disabled, a cookie flag is off). They do NOT claim attacker reachability and are reported as
 * PATTERN_CANDIDATE with the exact basis. Python is handled by the dataflow engine (pythonDataflow.ts).
 */
export interface MisuseFinding {
  rule_suffix: string
  cwe_id: string
  cwe_name: string
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  line_number: number
  evidence_line: string
  basis: string
  remediation: string
}

const NAMES: Record<string, string> = {
  'CWE-328': 'Use of Weak Hash',
  'CWE-327': 'Use of a Broken or Risky Cryptographic Algorithm',
  'CWE-330': 'Use of Insufficiently Random Values',
  'CWE-295': 'Improper Certificate Validation',
  'CWE-614': 'Sensitive Cookie in HTTPS Session Without Secure Attribute',
  'CWE-1004': 'Sensitive Cookie Without HttpOnly Flag',
  'CWE-942': 'Permissive Cross-domain Policy with Untrusted Domains',
  'CWE-347': 'Improper Verification of Cryptographic Signature',
  'CWE-915': 'Improperly Controlled Modification of Dynamically-Determined Object Attributes (Mass Assignment)',
  'CWE-501': 'Trust Boundary Violation',
  'CWE-489': 'Active Debug Code'
}

type Rule = {
  id: string
  cwe: string
  severity: MisuseFinding['severity']
  re: RegExp
  basis: string
  fix: string
  /** only lines that also match this are reported (context filter) */
  ctx?: RegExp
}

const JS_RULES: Rule[] = [
  { id: 'JS-HASH', cwe: 'CWE-328', severity: 'MEDIUM', re: /\bcreateHash\(\s*['"](?:md5|md4|sha1|sha-1)['"]/i, basis: 'crypto.createHash selects a collision-broken hash algorithm.', fix: 'Use SHA-256 or stronger (and bcrypt/scrypt/argon2 for passwords).' },
  { id: 'JS-TLS', cwe: 'CWE-295', severity: 'MEDIUM', re: /\brejectUnauthorized\s*:\s*false\b|NODE_TLS_REJECT_UNAUTHORIZED['"\]]*\s*=\s*['"]?0/, basis: 'TLS certificate verification is disabled.', fix: 'Remove the override and trust a proper CA bundle.' },
  { id: 'JS-CORS', cwe: 'CWE-942', severity: 'HIGH', re: /\bcors\(\s*\{[^}]*origin\s*:\s*(?:['"]\*['"]|true)[^}]*credentials\s*:\s*true|\bcors\(\s*\{[^}]*credentials\s*:\s*true[^}]*origin\s*:\s*(?:['"]\*['"]|true)/, basis: 'CORS reflects/allows any origin together with credentials.', fix: 'Allow an explicit origin allowlist when credentials are enabled.' },
  { id: 'JS-COOKIE-SECURE', cwe: 'CWE-614', severity: 'MEDIUM', re: /\bsecure\s*:\s*false\b/, ctx: /cookie|session/i, basis: 'Cookie/session configured with secure:false (sent over plaintext HTTP).', fix: 'Set secure:true behind HTTPS.' },
  { id: 'JS-COOKIE-HTTPONLY', cwe: 'CWE-1004', severity: 'LOW', re: /\bhttpOnly\s*:\s*false\b/, ctx: /cookie|session/i, basis: 'Cookie/session configured with httpOnly:false (readable by script).', fix: 'Set httpOnly:true.' },
  { id: 'JS-JWT-NONE', cwe: 'CWE-347', severity: 'HIGH', re: /algorithms?\s*:\s*\[?\s*['"]none['"]|\balgorithm\s*:\s*['"]none['"]/i, basis: "JWT 'none' algorithm accepted/issued.", fix: 'Pin an asymmetric/HMAC algorithm and reject none.' },
  { id: 'JS-RANDOM-TOKEN', cwe: 'CWE-330', severity: 'MEDIUM', re: /\b(?:token|secret|nonce|otp|csrf|session(?:id)?|password|apikey|api_key|salt)\w*\s*=\s*[^;]*Math\.random\(/i, basis: 'A security-sensitive value is derived from Math.random() (not cryptographically secure).', fix: 'Use crypto.randomBytes / crypto.randomUUID.' }
]

const PHP_RULES: Rule[] = [
  { id: 'PHP-HASH', cwe: 'CWE-328', severity: 'MEDIUM', re: /\b(?:md5|sha1)\s*\(\s*\$\w*(?:pass|pwd|secret|token)\w*/i, basis: 'A password/secret is hashed with md5()/sha1().', fix: 'Use password_hash()/password_verify() (bcrypt/argon2).' },
  { id: 'PHP-RANDOM-TOKEN', cwe: 'CWE-330', severity: 'MEDIUM', re: /\$\w*(?:token|nonce|otp|csrf|password|secret|salt|session)\w*\s*=\s*[^;]*\b(?:rand|mt_rand|uniqid|lcg_value)\s*\(/i, basis: 'A security-sensitive value is derived from a non-cryptographic PRNG.', fix: 'Use random_bytes()/random_int().' },
  { id: 'PHP-TLS', cwe: 'CWE-295', severity: 'MEDIUM', re: /CURLOPT_SSL_VERIFY(?:PEER|HOST)\s*,\s*(?:false|0)\b/, basis: 'cURL TLS verification is disabled.', fix: 'Enable CURLOPT_SSL_VERIFYPEER (true) and VERIFYHOST (2).' },
  { id: 'PHP-CORS', cwe: 'CWE-942', severity: 'LOW', re: /header\s*\(\s*['"]Access-Control-Allow-Origin:\s*\*/i, basis: "Access-Control-Allow-Origin: * returned.", fix: 'Restrict to an explicit allowlist.' },
  { id: 'PHP-EXTRACT', cwe: 'CWE-915', severity: 'MEDIUM', re: /\bextract\s*\(\s*\$_(?:GET|POST|REQUEST|COOKIE)\b/, basis: 'extract() of request data overwrites arbitrary variables (mass assignment / variable injection).', fix: 'Read explicit keys from the request.' },
  { id: 'PHP-SESSION-TRUST', cwe: 'CWE-501', severity: 'MEDIUM', re: /\$_SESSION\s*\[\s*\$_(?:GET|POST|REQUEST|COOKIE)\b/, basis: 'Request data chooses the session key (trust boundary violation).', fix: 'Use fixed session keys.' }
]

const JAVA_RULES: Rule[] = [
  { id: 'JAVA-HASH', cwe: 'CWE-328', severity: 'MEDIUM', re: /MessageDigest\.getInstance\(\s*"(?:MD5|MD2|MD4|SHA-?1)"/i, basis: 'MessageDigest selects a collision-broken hash.', fix: 'Use SHA-256+; use bcrypt/argon2 for passwords.' },
  { id: 'JAVA-CIPHER', cwe: 'CWE-327', severity: 'MEDIUM', re: /Cipher\.getInstance\(\s*"(?:(?:DES|DESede|RC2|RC4|Blowfish)(?:"|\/)|(?!RSA)[A-Za-z0-9]+\/ECB\/[A-Za-z0-9]+|AES")/, basis: 'Cipher selects a broken algorithm or ECB mode (bare "AES" defaults to ECB).', fix: 'Use AES/GCM/NoPadding with a unique nonce.' },
  { id: 'JAVA-COOKIE', cwe: 'CWE-614', severity: 'MEDIUM', re: /\.setSecure\(\s*false\s*\)/, basis: 'Cookie explicitly marked non-Secure.', fix: 'setSecure(true).' },
  { id: 'JAVA-TLS', cwe: 'CWE-295', severity: 'MEDIUM', re: /ALLOW_ALL_HOSTNAME_VERIFIER|TrustAllCerts|InsecureTrustManager|setHostnameVerifier\([^)]*->\s*true\)|checkServerTrusted\([^)]*\)\s*\{\s*\}/, basis: 'Certificate/hostname verification is disabled.', fix: 'Use the platform trust store and default hostname verifier.' }
]

const GO_RULES: Rule[] = [
  { id: 'GO-HASH', cwe: 'CWE-328', severity: 'MEDIUM', re: /\b(?:md5|sha1)\.(?:New|Sum)\(/, basis: 'crypto/md5 or crypto/sha1 used.', fix: 'Use crypto/sha256 or stronger (bcrypt/argon2 for passwords).' },
  { id: 'GO-TLS', cwe: 'CWE-295', severity: 'MEDIUM', re: /InsecureSkipVerify\s*:\s*true/, basis: 'tls.Config.InsecureSkipVerify disables certificate validation.', fix: 'Remove InsecureSkipVerify.' }
]

function rulesFor(filePath: string): Rule[] {
  const p = filePath.toLowerCase()
  if (/\.(js|jsx|mjs|cjs|ts|tsx)$/.test(p) && !p.endsWith('.d.ts')) return JS_RULES
  if (/\.php$/.test(p)) return PHP_RULES
  if (/\.java$/.test(p)) return JAVA_RULES
  if (/\.go$/.test(p)) return GO_RULES
  return []
}

export function misuseFindings(filePath: string, content: string): MisuseFinding[] {
  const rules = rulesFor(filePath)
  if (!rules.length) return []
  const out: MisuseFinding[] = []
  const lines = content.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.length > 500 || /^\s*(\/\/|#|\*|\/\*)/.test(line)) continue
    for (const r of rules) {
      if (!r.re.test(line)) continue
      if (r.ctx) {
        const around = lines.slice(Math.max(0, i - 4), i + 1).join('\n')
        if (!r.ctx.test(around)) continue
      }
      out.push({ rule_suffix: r.id, cwe_id: r.cwe, cwe_name: NAMES[r.cwe] || r.cwe, severity: r.severity, line_number: i + 1, evidence_line: line.trim().slice(0, 140), basis: r.basis, remediation: r.fix })
    }
  }
  return out
}
