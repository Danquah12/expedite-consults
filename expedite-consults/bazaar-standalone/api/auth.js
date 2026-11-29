// Secure database-backed authentication endpoint for Bazaar (Neon Postgres or MongoDB).
// Uses scrypt password hashing (random 16-byte salt + timingSafeEqual),
// HMAC-SHA256 signed HttpOnly session cookies, and brute-force lockout.
const crypto = require('crypto');
const { ObjectId } = require('mongodb');
const { MONGODB_DB, isMongoConfigured, getUsersCollection } = require('./_lib/mongo');
const pg = require('./_lib/postgres');

const SESSION_COOKIE_NAME = 'bzr_session';
const SESSION_MAX_AGE_SEC = 7 * 24 * 60 * 60; // 7 days
const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const VALID_USERNAME_RE = /^[a-zA-Z0-9._-]{3,30}$/;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const salt = parts[1];
  const expectedHex = parts[2];
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 });
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch (_) {
    return false;
  }
}

function _getSigningKey() {
  const explicit = (process.env.AUTH_SECRET || '').trim();
  if (explicit) return explicit;
  const seed = (process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.MONGODB_URI || '').trim();
  if (!seed) return '';
  // Deterministic fallback derived from server-only DB connection string when AUTH_SECRET isn't set yet
  return crypto.createHash('sha256').update(seed + ':bzr-session-v1').digest('hex');
}

function _getProvider() {
  if (pg.isPostgresConfigured()) return 'postgres';
  if (isMongoConfigured()) return 'mongodb';
  return 'none';
}

async function _getStore() {
  const provider = _getProvider();
  if (provider === 'postgres') {
    return {
      provider: 'postgres',
      ping: () => pg.ping(),
      findUserById: (id) => pg.findUserById(id),
      findUserByEmailOrUsername: (emailLower, usernameLower) => pg.findUserByEmailOrUsername(emailLower, usernameLower),
      findUserByEmail: (emailLower) => pg.findUserByEmail(emailLower),
      insertUser: (doc) => pg.insertUser(doc),
      upsertAdmin: (args) => pg.upsertAdmin(args),
      updateFailedLogin: (id, failedLogins, lockedUntil, updatedAt) => pg.updateFailedLogin(id, failedLogins, lockedUntil, updatedAt),
      updateSuccessfulLogin: (id, now) => pg.updateSuccessfulLogin(id, now),
      updateResetToken: (id, resetTokenHash, resetTokenExpiresAt, updatedAt) => pg.updateResetToken(id, resetTokenHash, resetTokenExpiresAt, updatedAt),
      updatePasswordHash: (id, passwordHash, updatedAt) => pg.updatePasswordHash(id, passwordHash, updatedAt)
    };
  }
  if (provider === 'mongodb') {
    const usersCol = await getUsersCollection();
    return {
      provider: 'mongodb',
      ping: () => usersCol.estimatedDocumentCount(),
      findUserById: async (id) => {
        try {
          return await usersCol.findOne({ _id: new ObjectId(id) });
        } catch (_) {
          return null;
        }
      },
      findUserByEmailOrUsername: (emailLower, usernameLower) => usersCol.findOne({ $or: [{ emailLower }, { usernameLower }] }),
      findUserByEmail: (emailLower) => usersCol.findOne({ emailLower }),
      insertUser: async (doc) => {
        const ins = await usersCol.insertOne(doc);
        doc._id = ins.insertedId;
        return doc;
      },
      upsertAdmin: ({ email, emailLower, username, usernameLower, passwordHash, now }) =>
        usersCol.updateOne(
          { $or: [{ emailLower }, { usernameLower }] },
          {
            $set: {
              role: 'admin',
              email,
              emailLower,
              username,
              usernameLower,
              passwordHash,
              updatedAt: now
            },
            $setOnInsert: {
              firstName: 'Admin',
              lastName: 'User',
              failedLogins: 0,
              lockedUntil: null,
              createdAt: now,
              joined: now
            }
          },
          { upsert: true }
        ),
      updateFailedLogin: (id, failedLogins, lockedUntil, updatedAt) =>
        usersCol.updateOne({ _id: id }, { $set: { failedLogins, lockedUntil, updatedAt } }),
      updateSuccessfulLogin: (id, now) =>
        usersCol.updateOne({ _id: id }, { $set: { failedLogins: 0, lockedUntil: null, lastLoginAt: now, updatedAt: now } }),
      updateResetToken: (id, resetTokenHash, resetTokenExpiresAt, updatedAt) =>
        usersCol.updateOne({ _id: id }, { $set: { resetTokenHash, resetTokenExpiresAt, updatedAt } }),
      updatePasswordHash: (id, passwordHash, updatedAt) =>
        usersCol.updateOne({ _id: id }, { $set: { passwordHash, updatedAt } })
    };
  }
  return null;
}

function _b64urlEncode(bufOrStr) {
  return Buffer.from(bufOrStr).toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function _b64urlDecode(str) {
  const padded = String(str).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(str).length + 3) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

function signSessionToken(payload) {
  const key = _getSigningKey();
  if (!key) throw new Error('Signing secret unavailable');
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC;
  const body = _b64urlEncode(JSON.stringify({ ...payload, exp }));
  const sig = _b64urlEncode(crypto.createHmac('sha256', key).update(body).digest());
  return `${body}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const key = _getSigningKey();
  if (!key) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  try {
    const expected = _b64urlEncode(crypto.createHmac('sha256', key).update(body).digest());
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(_b64urlDecode(body));
    if (!parsed || !parsed.sub || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch (_) {
    return null;
  }
}

function _parseCookies(req) {
  const raw = req.headers?.cookie || '';
  const out = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function _isSecureReq(req) {
  return req.headers?.['x-forwarded-proto'] === 'https' || Boolean(process.env.VERCEL);
}

function _setSessionCookie(req, res, token) {
  const secureAttr = _isSecureReq(req) ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SEC}${secureAttr}`
  );
}

function _clearSessionCookie(req, res) {
  const secureAttr = _isSecureReq(req) ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secureAttr}`
  );
}

function sanitizeUser(doc) {
  if (!doc) return null;
  const rawEmail = String(doc.email || '');
  const cleanEmail = rawEmail.endsWith('@users.bazaar.local') ? '' : rawEmail;
  return {
    id: String(doc._id),
    username: doc.username,
    firstName: doc.firstName || '',
    lastName: doc.lastName || '',
    email: cleanEmail,
    role: doc.role || 'user',
    joined: doc.joined || doc.createdAt || null
  };
}

function _validatePassword(password) {
  const p = String(password || '');
  if (p.length < 6) return 'Password must be at least 6 characters.';
  return null;
}

async function ensureSeededAdmin(store) {
  if (globalThis._bzrAdminSeedChecked) return Boolean(globalThis._bzrAdminSeeded);
  const adminEmail = (process.env.BAZAAR_ADMIN_EMAIL || '').trim();
  const adminPass = (process.env.BAZAAR_ADMIN_PASSWORD || '').trim();
  const adminUsername = (process.env.BAZAAR_ADMIN_USERNAME || 'admin').trim().replace(/\s+/g, '');

  if (!adminEmail || !adminPass) {
    globalThis._bzrAdminSeedChecked = true;
    globalThis._bzrAdminSeeded = false;
    return false;
  }

  const emailLower = adminEmail.toLowerCase();
  const usernameLower = adminUsername.toLowerCase();
  const now = new Date().toISOString();
  await store.upsertAdmin({
    email: adminEmail,
    emailLower,
    username: adminUsername,
    usernameLower,
    passwordHash: hashPassword(adminPass),
    now
  });
  globalThis._bzrAdminSeedChecked = true;
  globalThis._bzrAdminSeeded = true;
  return true;
}

function _readJsonBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body || '{}'); } catch (_) { return {}; }
  }
  return req.body;
}

async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const action = String(req.query?.action || 'me').trim().toLowerCase();

      if (action === 'health') {
        const provider = _getProvider();
        const configured = provider !== 'none';
        let connected = false;
        let adminSeeded = false;
        let dbError = null;
        if (configured) {
          try {
            const store = await _getStore();
            await store.ping();
            connected = true;
            adminSeeded = await ensureSeededAdmin(store);
          } catch (e) {
            dbError = e.message || 'Database connection failed';
          }
        }
        return res.status(200).json({
          ok: true,
          db_provider: provider,
          db_configured: configured,
          mongodb_configured: configured,
          db_connected: connected,
          db_name: provider === 'postgres' ? 'neondb' : MONGODB_DB,
          auth_secret_configured: Boolean((process.env.AUTH_SECRET || '').trim()),
          admin_seeded: adminSeeded,
          error: dbError
        });
      }

      if (action === 'me') {
        const provider = _getProvider();
        if (provider === 'none') {
          return res.status(200).json({
            ok: true,
            authenticated: false,
            db_provider: 'none',
            db_configured: false,
            mongodb_configured: false,
            user: null
          });
        }
        const cookies = _parseCookies(req);
        const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
        if (!session) {
          if (cookies[SESSION_COOKIE_NAME]) _clearSessionCookie(req, res);
          return res.status(200).json({ ok: true, authenticated: false, db_provider: provider, db_configured: true, mongodb_configured: true, user: null });
        }
        const store = await _getStore();
        const doc = await store.findUserById(session.sub);
        if (!doc) {
          _clearSessionCookie(req, res);
          return res.status(200).json({ ok: true, authenticated: false, db_provider: provider, db_configured: true, mongodb_configured: true, user: null });
        }
        return res.status(200).json({
          ok: true,
          authenticated: true,
          db_provider: provider,
          db_configured: true,
          mongodb_configured: true,
          user: sanitizeUser(doc)
        });
      }

      return res.status(400).json({ ok: false, error: 'Unsupported action' });
    }

    if (req.method === 'POST') {
      const body = _readJsonBody(req);
      const action = String(body.action || '').trim().toLowerCase();

      if (action === 'logout') {
        _clearSessionCookie(req, res);
        return res.status(200).json({ ok: true });
      }

      const store = await _getStore();
      if (!store) {
        return res.status(503).json({
          ok: false,
          code: 'DB_NOT_CONFIGURED',
          error: 'Database authentication is not configured yet — connect Neon Postgres or add MONGODB_URI in Vercel.'
        });
      }

      if (action === 'register') {
        const username = String(body.username || '').trim();
        const password = String(body.password || '');
        const firstName = String(body.firstName || '').trim() || username;
        const lastName = String(body.lastName || '').trim();
        const rawEmail = String(body.email || '').trim();

        if (!VALID_USERNAME_RE.test(username)) {
          return res.status(400).json({
            ok: false,
            error: 'Username must be 3–30 characters using only letters, numbers, dots, underscores, or hyphens.'
          });
        }
        if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
          return res.status(400).json({ ok: false, error: 'Enter a valid email address.' });
        }
        const pwErr = _validatePassword(password);
        if (pwErr) {
          return res.status(400).json({ ok: false, error: pwErr });
        }

        const usernameLower = username.toLowerCase();
        const email = rawEmail || `${usernameLower}@users.bazaar.local`;
        const emailLower = email.toLowerCase();
        const existing = await store.findUserByEmailOrUsername(emailLower, usernameLower);
        if (existing) {
          if (rawEmail && existing.emailLower === emailLower) {
            return res.status(409).json({ ok: false, error: `An account with email "${rawEmail}" already exists.` });
          }
          return res.status(409).json({ ok: false, error: `Username "${username}" is already taken.` });
        }

        const now = new Date().toISOString();
        const doc = await store.insertUser({
          firstName,
          lastName,
          email,
          emailLower,
          username,
          usernameLower,
          role: 'user',
          passwordHash: hashPassword(password),
          failedLogins: 0,
          lockedUntil: null,
          joined: now,
          createdAt: now,
          updatedAt: now
        });

        const token = signSessionToken({ sub: String(doc._id), role: doc.role });
        _setSessionCookie(req, res, token);
        return res.status(201).json({ ok: true, user: sanitizeUser(doc) });
      }

      if (action === 'login') {
        const identifier = String(body.identifier || body.username || body.email || '').trim();
        const password = String(body.password || '');
        if (!identifier || !password) {
          return res.status(400).json({ ok: false, error: 'Enter your username or email and password.' });
        }

        await ensureSeededAdmin(store);
        const idLower = identifier.toLowerCase();
        const doc = await store.findUserByEmailOrUsername(idLower, idLower);
        if (!doc) {
          return res.status(401).json({ ok: false, error: 'Invalid username/email or password.' });
        }

        if (doc.lockedUntil && new Date(doc.lockedUntil).getTime() > Date.now()) {
          const minsLeft = Math.max(1, Math.ceil((new Date(doc.lockedUntil).getTime() - Date.now()) / 60000));
          return res.status(429).json({
            ok: false,
            error: `Account temporarily locked after repeated failed attempts. Try again in ${minsLeft} minute(s).`
          });
        }

        if (!verifyPassword(password, doc.passwordHash)) {
          const nextFails = (doc.failedLogins || 0) + 1;
          const lockAt = nextFails >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCK_DURATION_MS).toISOString() : null;
          await store.updateFailedLogin(doc._id, nextFails, lockAt, new Date().toISOString());
          if (lockAt) {
            return res.status(429).json({
              ok: false,
              error: 'Too many failed sign-in attempts. Account locked for 15 minutes.'
            });
          }
          return res.status(401).json({ ok: false, error: 'Invalid username/email or password.' });
        }

        const now = new Date().toISOString();
        await store.updateSuccessfulLogin(doc._id, now);

        const token = signSessionToken({ sub: String(doc._id), role: doc.role || 'user' });
        _setSessionCookie(req, res, token);
        return res.status(200).json({ ok: true, user: sanitizeUser(doc) });
      }

      if (action === 'forgot') {
        const email = String(body.email || '').trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return res.status(400).json({ ok: false, error: 'Enter a valid email address.' });
        }
        const doc = await store.findUserByEmail(email);
        if (doc) {
          const resetToken = crypto.randomBytes(32).toString('hex');
          const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
          await store.updateResetToken(
            doc._id,
            resetTokenHash,
            new Date(Date.now() + 30 * 60 * 1000).toISOString(),
            new Date().toISOString()
          );
        }
        return res.status(200).json({
          ok: true,
          message: 'If an account matches that email, password reset instructions have been queued.'
        });
      }

      if (action === 'change-password') {
        const cookies = _parseCookies(req);
        const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
        if (!session) {
          return res.status(401).json({ ok: false, error: 'Sign in required.' });
        }
        const currentPassword = String(body.currentPassword || '');
        const newPassword = String(body.newPassword || '');
        const pwErr = _validatePassword(newPassword);
        if (pwErr) return res.status(400).json({ ok: false, error: pwErr });

        const doc = await store.findUserById(session.sub);
        if (!doc || !verifyPassword(currentPassword, doc.passwordHash)) {
          return res.status(401).json({ ok: false, error: 'Current password is incorrect.' });
        }
        await store.updatePasswordHash(doc._id, hashPassword(newPassword), new Date().toISOString());
        return res.status(200).json({ ok: true, message: 'Password updated successfully.' });
      }

      return res.status(400).json({ ok: false, error: 'Unsupported action' });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('[BAZAAR AUTH ERROR]', err);
    return res.status(500).json({ ok: false, error: 'Authentication service temporarily unavailable.' });
  }
}

module.exports = handler;
module.exports._test = {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  sanitizeUser
};
