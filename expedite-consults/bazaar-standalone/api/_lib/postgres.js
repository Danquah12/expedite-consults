// Serverless Neon Postgres helper for Vercel functions.
// Uses @neondatabase/serverless HTTP SQL driver with lazy initialization (build-time safe).
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

function _getUrl() {
  return (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function isPostgresConfigured() {
  return Boolean(_getUrl());
}

function _getSql() {
  if (!globalThis._bzrNeonSql) {
    const url = _getUrl();
    if (!url) {
      throw new Error('DATABASE_URL is not configured.');
    }
    globalThis._bzrNeonSql = neon(url);
  }
  return globalThis._bzrNeonSql;
}

async function ensureUsersTable() {
  const sql = _getSql();
  if (globalThis._bzrPgSchemaReady) return sql;
  await sql`
    CREATE TABLE IF NOT EXISTS bzr_users (
      id TEXT PRIMARY KEY,
      first_name TEXT NOT NULL DEFAULT '',
      last_name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL,
      email_lower TEXT NOT NULL UNIQUE,
      username TEXT NOT NULL,
      username_lower TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'user',
      password_hash TEXT NOT NULL,
      failed_logins INTEGER NOT NULL DEFAULT 0,
      locked_until TIMESTAMPTZ NULL,
      reset_token_hash TEXT NULL,
      reset_token_expires_at TIMESTAMPTZ NULL,
      last_login_at TIMESTAMPTZ NULL,
      joined TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  globalThis._bzrPgSchemaReady = true;
  return sql;
}

function _rowToDoc(r) {
  if (!r) return null;
  return {
    _id: r.id,
    firstName: r.first_name || '',
    lastName: r.last_name || '',
    email: r.email,
    emailLower: r.email_lower,
    username: r.username,
    usernameLower: r.username_lower,
    role: r.role || 'user',
    passwordHash: r.password_hash,
    failedLogins: Number(r.failed_logins || 0),
    lockedUntil: r.locked_until ? new Date(r.locked_until).toISOString() : null,
    joined: r.joined ? new Date(r.joined).toISOString() : null,
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null
  };
}

async function ping() {
  const sql = await ensureUsersTable();
  await sql`SELECT 1 AS ok`;
}

async function findUserById(id) {
  const sql = await ensureUsersTable();
  const rows = await sql`SELECT * FROM bzr_users WHERE id = ${String(id)} LIMIT 1`;
  return _rowToDoc(rows[0]);
}

async function findUserByEmailOrUsername(emailLower, usernameLower) {
  const sql = await ensureUsersTable();
  const rows = await sql`
    SELECT * FROM bzr_users
    WHERE email_lower = ${String(emailLower)} OR username_lower = ${String(usernameLower)}
    LIMIT 1
  `;
  return _rowToDoc(rows[0]);
}

async function findUserByEmail(emailLower) {
  const sql = await ensureUsersTable();
  const rows = await sql`SELECT * FROM bzr_users WHERE email_lower = ${String(emailLower)} LIMIT 1`;
  return _rowToDoc(rows[0]);
}

async function insertUser(doc) {
  const sql = await ensureUsersTable();
  const id = crypto.randomUUID();
  const rows = await sql`
    INSERT INTO bzr_users (
      id, first_name, last_name, email, email_lower,
      username, username_lower, role, password_hash,
      failed_logins, locked_until, joined, created_at, updated_at
    ) VALUES (
      ${id}, ${doc.firstName}, ${doc.lastName}, ${doc.email}, ${doc.emailLower},
      ${doc.username}, ${doc.usernameLower}, ${doc.role || 'user'}, ${doc.passwordHash},
      ${doc.failedLogins || 0}, ${doc.lockedUntil || null},
      ${doc.joined}, ${doc.createdAt}, ${doc.updatedAt}
    )
    RETURNING *
  `;
  return _rowToDoc(rows[0]);
}

async function upsertAdmin({ email, emailLower, username, usernameLower, passwordHash, now }) {
  const sql = await ensureUsersTable();
  const existing = await sql`
    SELECT id FROM bzr_users
    WHERE email_lower = ${emailLower} OR username_lower = ${usernameLower}
    LIMIT 1
  `;
  if (existing.length > 0) {
    await sql`
      UPDATE bzr_users
      SET role = 'admin',
          email = ${email},
          email_lower = ${emailLower},
          username = ${username},
          username_lower = ${usernameLower},
          password_hash = ${passwordHash},
          updated_at = ${now}
      WHERE id = ${existing[0].id}
    `;
  } else {
    const id = crypto.randomUUID();
    await sql`
      INSERT INTO bzr_users (
        id, first_name, last_name, email, email_lower,
        username, username_lower, role, password_hash,
        failed_logins, locked_until, joined, created_at, updated_at
      ) VALUES (
        ${id}, 'Admin', 'User', ${email}, ${emailLower},
        ${username}, ${usernameLower}, 'admin', ${passwordHash},
        0, NULL, ${now}, ${now}, ${now}
      )
    `;
  }
}

async function updateFailedLogin(id, failedLogins, lockedUntil, updatedAt) {
  const sql = await ensureUsersTable();
  await sql`
    UPDATE bzr_users
    SET failed_logins = ${failedLogins}, locked_until = ${lockedUntil}, updated_at = ${updatedAt}
    WHERE id = ${String(id)}
  `;
}

async function updateSuccessfulLogin(id, now) {
  const sql = await ensureUsersTable();
  await sql`
    UPDATE bzr_users
    SET failed_logins = 0, locked_until = NULL, last_login_at = ${now}, updated_at = ${now}
    WHERE id = ${String(id)}
  `;
}

async function updateResetToken(id, resetTokenHash, resetTokenExpiresAt, updatedAt) {
  const sql = await ensureUsersTable();
  await sql`
    UPDATE bzr_users
    SET reset_token_hash = ${resetTokenHash},
        reset_token_expires_at = ${resetTokenExpiresAt},
        updated_at = ${updatedAt}
    WHERE id = ${String(id)}
  `;
}

async function updatePasswordHash(id, passwordHash, updatedAt) {
  const sql = await ensureUsersTable();
  await sql`
    UPDATE bzr_users
    SET password_hash = ${passwordHash}, updated_at = ${updatedAt}
    WHERE id = ${String(id)}
  `;
}

module.exports = {
  isPostgresConfigured,
  ping,
  findUserById,
  findUserByEmailOrUsername,
  findUserByEmail,
  insertUser,
  upsertAdmin,
  updateFailedLogin,
  updateSuccessfulLogin,
  updateResetToken,
  updatePasswordHash
};
