/**
 * Sprint 2 — Shared Account, Security & Profile Validation (AUTH-01, AUTH-02, PROF-01)
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,30}$/;

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizeUsername(username) {
  let raw = String(username || '').trim().replace(/^@+/, '');
  // If an email address was entered or autofilled into the username field, extract the local part
  if (raw.includes('@')) {
    raw = raw.split('@')[0] || raw;
  }
  const cleaned = raw.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 30);
  return cleaned;
}

/**
 * Case-insensitive comparison key matching PostgreSQL `citext` uniqueness rule.
 */
export function usernameKey(username) {
  return normalizeUsername(username).toLowerCase();
}

export function validateRegistrationInput({ email, password, username, displayName }) {
  const errors = [];
  const cleanEmail = normalizeEmail(email);
  let cleanUsername = normalizeUsername(username);
  // Fallback to email prefix or display name slug if username is short
  if (cleanUsername.length < 3 && cleanEmail.includes('@')) {
    cleanUsername = normalizeUsername(cleanEmail.split('@')[0]);
  }
  if (cleanUsername.length > 0 && cleanUsername.length < 3) {
    cleanUsername = cleanUsername.padEnd(3, '0');
  }
  const cleanDisplay = String(displayName || '').trim() || cleanUsername || 'Creator';

  if (!EMAIL_RE.test(cleanEmail)) {
    errors.push('Enter a valid email address.');
  }
  if (typeof password !== 'string' || password.trim().length < 6) {
    errors.push('Password must be at least 6 characters long.');
  }
  if (!USERNAME_RE.test(cleanUsername)) {
    errors.push('Username must be 3–30 characters using letters, numbers, underscores, hyphens, or periods.');
  }
  if (cleanDisplay.length < 1 || cleanDisplay.length > 80) {
    errors.push('Display name must be between 1 and 80 characters.');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      email: cleanEmail,
      username: cleanUsername,
      usernameLower: cleanUsername.toLowerCase(),
      displayName: cleanDisplay,
    },
  };
}

export function validateProfilePatch(input) {
  const errors = [];
  const patch = {};

  if (input.username !== undefined) {
    const u = normalizeUsername(input.username);
    if (!USERNAME_RE.test(u)) {
      errors.push('Username must be 3–30 characters (letters, numbers, _ or .).');
    } else {
      patch.username = u;
    }
  }

  if (input.displayName !== undefined) {
    const d = String(input.displayName).trim();
    if (d.length < 1 || d.length > 50) {
      errors.push('Display name must be 1–50 characters.');
    } else {
      patch.displayName = d;
    }
  }

  if (input.bio !== undefined) {
    const b = String(input.bio).trim();
    if (b.length > 160) {
      errors.push('Bio must be 160 characters or fewer.');
    } else {
      patch.bio = b;
    }
  }

  if (input.privacy !== undefined) {
    if (!['public', 'private'].includes(input.privacy)) {
      errors.push('Privacy must be public or private.');
    } else {
      patch.privacy = input.privacy;
    }
  }

  if (input.avatarUrl !== undefined) {
    patch.avatarUrl = input.avatarUrl ? String(input.avatarUrl).trim() : null;
  }

  return { valid: errors.length === 0, errors, patch };
}
