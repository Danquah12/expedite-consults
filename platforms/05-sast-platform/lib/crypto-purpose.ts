/**
 * Cryptographic purpose classification (XT-631-07 / XT-631-24).
 *
 * A weak-crypto finding (CWE-327/328/330/338/916/759) must be remediated according to what the primitive is
 * USED FOR, not just which CWE it carries. Example: unsalted MD5 over a password must become an adaptive,
 * salted, one-way password hash — never reversible AES encryption (which lets anyone holding the key recover
 * every password).
 *
 * Pure module (no imports) so it can be unit-tested directly.
 */
export type CryptoPurpose =
  | "PASSWORD_HASHING"
  | "SYMMETRIC_ENCRYPTION"
  | "MESSAGE_AUTHENTICATION"
  | "DIGITAL_SIGNATURE"
  | "SECURITY_TOKEN_RANDOMNESS"
  | "NON_SECURITY_CHECKSUM"
  | "UNKNOWN";

export interface CryptoPurposeInput {
  cwe?: string;
  title?: string;
  sink?: string;
  source?: string;
  codeSnippet?: string;
  rootCause?: string;
}

// Identifiers are routinely camelCase (sessionToken, userPassword), so these deliberately avoid \b at the edges.
const PASSWORD_CONTEXT = /(?:password|passwd|passphrase|\bpwd\b|credential)/i;
const WEAK_DIGEST = /\b(?:MD5|MD4|SHA-?1|SHA1)\b|hashlib\.(?:md5|sha1)|createHash\(\s*["'](?:md5|sha1)["']|md5\.New\(|sha1\.New\(|MessageDigest\.getInstance\(\s*["'](?:MD5|SHA-?1)["']/i;
const BROKEN_CIPHER = /\b(?:DES|DESede|3DES|RC4|RC2|Blowfish)\b|AES\/ECB|aes-\d+-ecb|modes\.ECB|Cipher\.getInstance\(\s*["']AES["']/i;
const MAC_CONTEXT = /\b(?:hmac|mac|signature\s*check|message\s*authentication)\b/i;
const SIGN_CONTEXT = /\b(?:SHA1withRSA|MD5withRSA|SHA1withDSA|Signature\.getInstance|signature algorithm)\b/i;
const RANDOM_WEAK = /(?:java\.util\.Random|new Random\(|Math\.random\(|random\.random\(|rand\.Intn|mt_rand|\brand\()/i;
const TOKEN_CONTEXT = /(?:token|session|nonce|\botp\b|reset|csrf|api[_-]?key|secret)/i;
const CHECKSUM_CONTEXT = /\b(?:checksum|etag|fingerprint|cache[_-]?key|dedupe|file\s*hash|integrity\s*of\s*download)\b/i;

export function classifyCryptoPurpose(f: CryptoPurposeInput): CryptoPurpose {
  const blob = [f.title, f.sink, f.source, f.codeSnippet, f.rootCause].filter(Boolean).join("\n");
  if (!blob) return "UNKNOWN";

  if (SIGN_CONTEXT.test(blob)) return "DIGITAL_SIGNATURE";
  if (RANDOM_WEAK.test(blob) && TOKEN_CONTEXT.test(blob)) return "SECURITY_TOKEN_RANDOMNESS";
  if (WEAK_DIGEST.test(blob)) {
    if (PASSWORD_CONTEXT.test(blob)) return "PASSWORD_HASHING";
    if (MAC_CONTEXT.test(blob)) return "MESSAGE_AUTHENTICATION";
    if (CHECKSUM_CONTEXT.test(blob)) return "NON_SECURITY_CHECKSUM";
    return "UNKNOWN";
  }
  if (BROKEN_CIPHER.test(blob)) return "SYMMETRIC_ENCRYPTION";
  return "UNKNOWN";
}

const PASSWORD_HASH_FIX = /\b(?:BCrypt|bcrypt|Argon2|argon2|PBKDF2|pbkdf2|scrypt|PasswordEncoder|password_hash|PasswordHasher|crypto\.scrypt)/;
const REVERSIBLE_CRYPTO = /\b(?:Cipher\.getInstance|AES\/GCM|AESGCM|createCipheriv|\.encrypt\(|Cipher\.ENCRYPT_MODE|aes-\d+-gcm)/;

/**
 * Returns a human-readable issue when a generated patch is inappropriate for the finding's cryptographic
 * purpose, otherwise null. Used by the patch builder and by tests: a patch must never introduce a NEW weakness
 * while claiming to fix an old one.
 */
export function validateCryptoRemediation(
  purpose: CryptoPurpose,
  patchCode: string
): string | null {
  if (purpose === "PASSWORD_HASHING") {
    // Strip comment lines so a "❌ VULNERABLE" excerpt cannot satisfy or violate the check.
    const executable = patchCode
      .split(/\r?\n/)
      .filter((l) => !/^\s*(?:\/\/|#)/.test(l))
      .join("\n");
    if (REVERSIBLE_CRYPTO.test(executable)) {
      return "Password hashing finding remediated with reversible encryption (AES/Cipher). Passwords must use a salted, adaptive one-way hash (Argon2id, bcrypt, scrypt or PBKDF2).";
    }
    if (!PASSWORD_HASH_FIX.test(executable)) {
      return "Password hashing finding remediation does not use Argon2id, bcrypt, scrypt or PBKDF2.";
    }
  }
  return null;
}

/** True when the sink is a weak digest (MD5/SHA-1) rather than a cipher. */
export function isWeakDigestSink(f: CryptoPurposeInput): boolean {
  return WEAK_DIGEST.test([f.sink, f.codeSnippet, f.title].filter(Boolean).join("\n"));
}

export interface JavaCryptoPatch {
  explanation: string;
  code: string;
  symbolBindings: string[];
}

/**
 * Purpose-aware Java remediation for weak-digest findings. Returns null when the finding is not a digest
 * (e.g. a real cipher) so the caller can use its cipher-specific templates.
 *  - PASSWORD_HASHING  -> salted adaptive one-way hash (PBKDF2WithHmacSHA256) + constant-time verify. NEVER AES.
 *  - MESSAGE_AUTHENTICATION -> HmacSHA256 with a managed key
 *  - otherwise (checksum/unknown) -> SHA-256, explicitly NOT suitable for passwords
 */
export function buildJavaWeakDigestPatch(
  f: CryptoPurposeInput & { line?: number },
  purpose: CryptoPurpose,
  shortFile: string
): JavaCryptoPatch | null {
  if (!isWeakDigestSink(f)) return null;
  const n = f.line ?? 0;
  const snippet = f.codeSnippet || "";
  const original = f.sink || 'MessageDigest md = MessageDigest.getInstance("MD5");';
  // Use the password variable actually present in the vulnerable source (e.g. md.digest(password.getBytes(...))).
  const pwVar = snippet.match(/\b([A-Za-z_]\w*)\s*\.getBytes\s*\(/)?.[1] || "password";

  if (purpose === "PASSWORD_HASHING") {
    return {
      explanation: `Replace unsalted ${/SHA-?1/i.test(original) ? "SHA-1" : "MD5"} password digest in ${shortFile}:${f.line} with a salted, adaptive, ONE-WAY password hash (PBKDF2WithHmacSHA256, 310,000 iterations, 16-byte random salt) verified in constant time, and re-hash legacy digests on the next successful login. Passwords must never be encrypted with a reversible cipher such as AES.`,
      code:
        `// ❌ VULNERABLE (${shortFile}:${f.line} — Unsalted fast digest used for password storage)\n// ${original}\n\n` +
        `// ✅ REMEDIATED (Context-Exact ${shortFile}:${f.line} Patch — salted adaptive one-way password hash, constant-time verification)\n` +
        `byte[] salt_${n} = new byte[16];\n` +
        `new java.security.SecureRandom().nextBytes(salt_${n});\n` +
        `javax.crypto.spec.PBEKeySpec spec_${n} = new javax.crypto.spec.PBEKeySpec(${pwVar}.toCharArray(), salt_${n}, 310_000, 256);\n` +
        `byte[] derived_${n};\n` +
        `try {\n` +
        `    derived_${n} = javax.crypto.SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec_${n}).getEncoded();\n` +
        `} finally {\n` +
        `    spec_${n}.clearPassword();\n` +
        `}\n` +
        `String passwordHashRecord_${n} = "pbkdf2-sha256$310000$"\n` +
        `    + java.util.Base64.getEncoder().encodeToString(salt_${n}) + "$"\n` +
        `    + java.util.Base64.getEncoder().encodeToString(derived_${n});\n` +
        `// Persist passwordHashRecord_${n} through the existing password-hash setter (same method signature and return type).\n` +
        `// Verification path: recompute with the stored salt/iterations and compare with java.security.MessageDigest.isEqual(...) (constant time).`,
      symbolBindings: [`salt_${n}`, `spec_${n}`, `derived_${n}`, `passwordHashRecord_${n}`, "PBKDF2WithHmacSHA256", "SecureRandom"],
    };
  }

  if (purpose === "MESSAGE_AUTHENTICATION") {
    return {
      explanation: `Replace weak digest used for message authentication in ${shortFile}:${f.line} with HMAC-SHA-256 under a managed secret key (constant-time tag comparison).`,
      code:
        `// ❌ VULNERABLE (${shortFile}:${f.line} — Unkeyed weak digest used as a MAC)\n// ${original}\n\n` +
        `// ✅ REMEDIATED (Context-Exact ${shortFile}:${f.line} Patch — HmacSHA256 with managed key)\n` +
        `javax.crypto.Mac mac_${n} = javax.crypto.Mac.getInstance("HmacSHA256");\n` +
        `mac_${n}.init(new javax.crypto.spec.SecretKeySpec(managedMacKeyBytes, "HmacSHA256"));\n` +
        `byte[] tag_${n} = mac_${n}.doFinal(messageBytes);\n` +
        `// Compare tags with java.security.MessageDigest.isEqual(expectedTag, tag_${n}).`,
      symbolBindings: [`mac_${n}`, `tag_${n}`, "HmacSHA256"],
    };
  }

  return {
    explanation: `Replace collision-prone ${/SHA-?1/i.test(original) ? "SHA-1" : "MD5"} digest in ${shortFile}:${f.line} with SHA-256. NOTE: SHA-256 is appropriate for integrity checksums only — if this value ever protects a password, use a salted adaptive hash (PBKDF2/bcrypt/Argon2id) instead.`,
    code:
      `// ❌ VULNERABLE (${shortFile}:${f.line} — Collision-prone weak digest)\n// ${original}\n\n` +
      `// ✅ REMEDIATED (Context-Exact ${shortFile}:${f.line} Patch — SHA-256 digest for non-secret integrity checksums)\n` +
      `java.security.MessageDigest md_${n} = java.security.MessageDigest.getInstance("SHA-256");`,
    symbolBindings: [`md_${n}`, "SHA-256"],
  };
}
