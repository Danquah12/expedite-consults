import { NextRequest, NextResponse } from 'next/server';
import {
  hashPassword,
  normalizeEmail,
  readDbAsync,
  registryAdoptLegacy,
  registryCreate,
  registryExportAll,
  registryFindByEmail,
  registryJournal,
  registryUpdate,
  RegistryUser,
  SESSION_COOKIE_NAME,
  syncRegistryUserIntoDb,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';

/**
 * Staff-only account backup & recovery.
 *  GET                      → registry summary (no password hashes) ; ?export=1 downloads the FULL backup JSON
 *  POST backfill            → copy every account found in the feed DB into the registry/backup journal
 *  POST reset_password      → { email, newPassword } set a new password for a user
 *  POST restore             → { users: RegistryUser[] } re-import a previously exported backup
 */
function requireAdmin(req: NextRequest) {
  const session = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  return session && session.role === 'admin' ? session : null;
}

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }
  const users = await registryExportAll();
  if (req.nextUrl.searchParams.get('export') === '1') {
    return new NextResponse(
      JSON.stringify({ exportedAt: new Date().toISOString(), count: users.length, users }, null, 2),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="vibeloop-users-backup-${new Date().toISOString().slice(0, 10)}.json"`,
        },
      }
    );
  }
  return NextResponse.json({
    count: users.length,
    users: users.map((u) => ({
      id: u.id,
      email: u.email,
      username: u.username,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt,
    })),
  });
}

export async function POST(req: NextRequest) {
  if (!requireAdmin(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '');
  const db = await readDbAsync();

  if (action === 'backfill') {
    let adopted = 0;
    for (const u of db.users) {
      if (!u.passwordHash) continue;
      const before = await registryFindByEmail(u.email);
      if (!before) {
        await registryAdoptLegacy(u, db.profiles.find((p) => p.userId === u.id));
        adopted++;
      }
    }
    return NextResponse.json({ adopted, totalInRegistry: (await registryExportAll()).length });
  }

  if (action === 'reset_password') {
    const email = normalizeEmail(body.email);
    const pw = String(body.newPassword || '');
    if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) {
      return NextResponse.json({ error: 'Password needs 8+ chars with a letter and a number.' }, { status: 400 });
    }
    const hash = hashPassword(pw);
    const legacy = db.users.find((u) => normalizeEmail(u.email) === email);
    if (legacy) await registryAdoptLegacy(legacy, db.profiles.find((p) => p.userId === legacy.id));
    const reg = await registryFindByEmail(email);
    if (!reg) return NextResponse.json({ error: 'No account with that email.' }, { status: 404 });
    await registryUpdate({ ...reg, passwordHash: hash }, 'admin_password_reset');
    if (legacy) {
      legacy.passwordHash = hash;
      await writeDbAsync(db);
    }
    return NextResponse.json({ reset: true, email });
  }

  if (action === 'restore') {
    const incoming: RegistryUser[] = Array.isArray(body.users) ? body.users : [];
    let created = 0;
    let skipped = 0;
    for (const u of incoming) {
      if (!u?.email || !u?.passwordHash || !u?.id || !u?.username) {
        skipped++;
        continue;
      }
      const res = await registryCreate({ ...u, email: normalizeEmail(u.email) });
      if (res.ok) {
        created++;
        syncRegistryUserIntoDb(db, u);
        await registryJournal('restore', u);
      } else {
        skipped++;
      }
    }
    await writeDbAsync(db);
    return NextResponse.json({ created, skipped });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}
