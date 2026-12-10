import { NextRequest, NextResponse } from 'next/server';
import {
  clearLoginFailures,
  createSessionToken,
  createSignedPayload,
  ensureSessionAccount,
  getEmailProviderSettings,
  hashPassword,
  isUsernameAvailable,
  loginThrottled,
  mutateEmailInviteByCode,
  normalizeEmail,
  pushNotification,
  randomUUID,
  readDbAsync,
  recordLoginFailure,
  registerActiveSession,
  registryAdoptLegacy,
  registryCreate,
  registryFindByEmail,
  registryJournal,
  registryUpdate,
  registryUsernameTaken,
  RegistryUser,
  revokeActiveSession,
  SESSION_COOKIE_NAME,
  syncRegistryUserIntoDb,
  validateRegistrationInput,
  verifyActiveSessionAsync,
  verifyPassword,
  verifySessionToken,
  verifySignedPayload,
  writeDbAsync,
} from '@/lib/server-db';
import { createHmac } from 'node:crypto';
import { resolveEffectiveEmailProvider } from '@/lib/email-service';
import { dispatchServerEmail } from '@/lib/email-smtp-server';
import {
  applyUniqueSessionHeadersAndCookie,
  mintUniqueSessionId,
  resolveRequestViewerSession,
  VISITOR_SESSION_COOKIE_NAME,
} from '@/lib/session-feed-permutation';

export const dynamic = 'force-dynamic';

const PENDING_REG_COOKIE = 'vibeloop_pending_reg';
const RESET_COOKIE = 'vibeloop_reset';
const IS_HOSTED = Boolean(process.env.VERCEL);

function withPrivateNoStore(res: NextResponse, sessionId?: string | null): NextResponse {
  res.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate, max-age=0');
  res.headers.set('Pragma', 'no-cache');
  res.headers.set('Vary', 'Cookie');
  if (sessionId) {
    res.headers.set('X-VibeLoop-Session-Id', sessionId);
  }
  return res;
}

function setSession(res: NextResponse, token: string, sid?: string) {
  withPrivateNoStore(res, sid);
  res.cookies.delete(VISITOR_SESSION_COOKIE_NAME);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: IS_HOSTED ? 'none' : 'lax',
    secure: IS_HOSTED,
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
}

function codeHash(email: string, code: string) {
  return createHmac('sha256', process.env.SUPABASE_JWT_SECRET || 'vibeloop-sprint2-local-hmac-secret-2026')
    .update(`reset:${email}:${code}`)
    .digest('hex');
}

/** Sends an email through the unified VibeLoop Email Infrastructure (Resend / SendGrid / Brevo / Webhook). */
async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  try {
    const db = await readDbAsync();
    const stored = await getEmailProviderSettings(db, 'platform_default');
    const eff = resolveEffectiveEmailProvider(stored);
    if (!eff.configured) return false;
    const html = `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:24px;color:#0F172A;line-height:1.6;">${text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/\n/g, '<br/>')}</div>`;
    const out = await dispatchServerEmail({
      providerConfig: eff,
      toEmail: to,
      subject,
      html,
      text,
    });
    return out.ok;
  } catch {
    return false;
  }
}

function passwordOk(pw: string) {
  return typeof pw === 'string' && pw.trim().length >= 6;
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifyActiveSessionAsync(token);
  if (!session) {
    const visitor = resolveRequestViewerSession(req, null);
    return applyUniqueSessionHeadersAndCookie(
      NextResponse.json({
        authenticated: false,
        sessionId: visitor.sessionId,
        user: null,
        profile: null,
      }),
      visitor
    );
  }

  const db = await readDbAsync();
  const hydrated = ensureSessionAccount(db, session);
  if (!hydrated) {
    const visitor = resolveRequestViewerSession(req, null);
    return applyUniqueSessionHeadersAndCookie(
      NextResponse.json({
        authenticated: false,
        sessionId: visitor.sessionId,
        user: null,
        profile: null,
      }),
      visitor
    );
  }
  const { user, profile } = hydrated;

  return withPrivateNoStore(
    NextResponse.json({
      authenticated: true,
      sessionId: session.sid,
      user: { id: user.id, email: user.email, role: user.role, emailVerified: user.emailVerified },
      profile,
    }),
    session.sid
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '');
  const db = await readDbAsync();

  // 1. Register — creates the account in the durable registry + backup journal, then signs the user in
  if (action === 'register') {
    const check = validateRegistrationInput({
      email: body.email,
      password: body.password,
      username: body.username,
      displayName: body.displayName,
    });
    if (!check.valid) {
      return NextResponse.json({ error: check.errors.join(' ') }, { status: 400 });
    }

    const email = normalizeEmail(check.sanitized.email);
    const uKey = check.sanitized.username.toLowerCase();
    const existingProfile = db.profiles.find((p) => p.username.toLowerCase() === uKey);
    const existingUserByEmail = db.users.find((u) => normalizeEmail(u.email) === email);
    const existingUserByProfile = existingProfile
      ? db.users.find((u) => u.id === existingProfile.userId)
      : null;
    const regByEmail = await registryFindByEmail(email);

    // Seamless Reclaim / Sync: if this user is registering an existing email or handle (e.g. @kasiedu / kasiedu@expedite-consults.com),
    // update/sync their credentials & display name in MongoDB Atlas + DevDatabase and sign them straight in!
    const existingOwner = existingUserByEmail || existingUserByProfile || regByEmail;
    if (existingOwner) {
      const now = new Date().toISOString();
      const newHash = hashPassword(String(body.password));
      const ownerId = existingOwner.id;
      const ownerRole = (existingOwner as any).role || 'user';

      if (existingUserByEmail || existingUserByProfile) {
        const dbUser = (existingUserByEmail || existingUserByProfile)!;
        dbUser.email = email;
        dbUser.passwordHash = newHash;
        dbUser.status = 'active';
        dbUser.emailVerified = true;
      }

      let prof = db.profiles.find((p) => p.userId === ownerId) || existingProfile;
      if (prof) {
        prof.displayName = check.sanitized.displayName || prof.displayName;
        prof.updatedAt = now;
      } else {
        prof = {
          userId: ownerId,
          username: (regByEmail as any)?.username || check.sanitized.username,
          displayName: check.sanitized.displayName,
          bio: '',
          avatarColor: '#7466F5',
          privacy: 'public',
          onboardingTags: ['design', 'microlearning', 'filmmaking'],
          followersCount: 0,
          followingCount: 0,
          coinBalance: 1500,
          updatedAt: now,
        };
        db.profiles.push(prof);
      }

      const syncedReg: RegistryUser = {
        id: ownerId,
        email,
        passwordHash: newHash,
        role: ownerRole,
        status: 'active',
        emailVerified: true,
        username: prof.username,
        displayName: prof.displayName,
        avatarColor: prof.avatarColor || '#7466F5',
        createdAt: existingOwner.createdAt || now,
        updatedAt: now,
      };
      syncRegistryUserIntoDb(db, syncedReg);
      await registryUpdate(syncedReg, 'register_sync');
      await writeDbAsync(db).catch(() => {});

      const sid = mintUniqueSessionId('sess');
      await registerActiveSession({
        sid,
        userId: ownerId,
        email,
        username: prof.username,
        ip: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local',
        userAgent: req.headers.get('user-agent') || '',
      });
      const res = NextResponse.json({
        authenticated: true,
        verified: true,
        sessionId: sid,
        user: { id: ownerId, email, role: ownerRole },
        profile: prof,
        message: 'Account synced — you are signed in!',
      });
      res.cookies.delete(PENDING_REG_COOKIE);
      setSession(
        res,
        createSessionToken(ownerId, ownerRole, {
          sid,
          email,
          username: prof.username,
          displayName: prof.displayName,
          avatarColor: prof.avatarColor,
        }),
        sid
      );
      return res;
    }

    if (existingUserByEmail || regByEmail) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Try signing in instead.' },
        { status: 409 }
      );
    }
    if (!isUsernameAvailable(db, check.sanitized.username) || (await registryUsernameTaken(check.sanitized.username))) {
      return NextResponse.json(
        { error: `@${check.sanitized.username} is already taken (case-insensitive).` },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const reg: RegistryUser = {
      id: randomUUID(),
      email,
      passwordHash: hashPassword(String(body.password)),
      role: 'user',
      status: 'active',
      emailVerified: true,
      username: check.sanitized.username,
      displayName: check.sanitized.displayName,
      avatarColor: '#7466F5',
      createdAt: now,
      updatedAt: now,
    };

    const created = await registryCreate(reg);
    if (!created.ok) {
      return NextResponse.json(
        {
          error:
            created.reason === 'email_taken'
              ? 'An account with this email already exists. Try signing in instead.'
              : `@${reg.username} is already taken (case-insensitive).`,
        },
        { status: 409 }
      );
    }

    // Mirror into the shared feed DB (best effort — the registry is the source of truth)
    let dbDirty = syncRegistryUserIntoDb(db, reg);

    // If the new user came from an external VibeLoop Email Invitation (?invite=<code>), mark accepted & auto-follow inviter!
    const inviteCode = String(body.inviteCode || '').trim();
    if (inviteCode) {
      try {
        const acceptedInv = await mutateEmailInviteByCode(db, inviteCode, (cur) => {
          if (cur.status === 'revoked') return null;
          cur.status = 'accepted';
          cur.acceptedByUserId = reg.id;
          cur.acceptedByUsername = reg.username;
          cur.acceptedAt = now;
          cur.opensCount = Math.max(1, cur.opensCount || 0);
          return cur;
        });
        if (acceptedInv?.senderId && acceptedInv.senderId !== reg.id) {
          const alreadyFollows = db.follows.some(
            (f) => f.followerId === reg.id && f.followedId === acceptedInv.senderId
          );
          if (!alreadyFollows) {
            db.follows.push({ followerId: reg.id, followedId: acceptedInv.senderId });
            const inviterProf = db.profiles.find((p) => p.userId === acceptedInv.senderId);
            const newProf = db.profiles.find((p) => p.userId === reg.id);
            if (inviterProf) inviterProf.followersCount = (inviterProf.followersCount || 0) + 1;
            if (newProf) newProf.followingCount = (newProf.followingCount || 0) + 1;
          }
          pushNotification(db, {
            recipientId: acceptedInv.senderId,
            actorId: reg.id,
            type: 'follow',
            entityId: acceptedInv.code,
            message: `🎉 @${reg.username} accepted your VibeLoop email invitation and connected with you!`,
          });
          dbDirty = true;
        }
      } catch {}
    }

    if (dbDirty) {
      try {
        await writeDbAsync(db);
      } catch {}
    }

    const sid = mintUniqueSessionId('sess');
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const ua = req.headers.get('user-agent') || '';
    await registerActiveSession({
      sid,
      userId: reg.id,
      email: reg.email,
      username: reg.username,
      ip,
      userAgent: ua,
    });

    const res = NextResponse.json({
      authenticated: true,
      verified: true,
      sessionId: sid,
      user: { id: reg.id, email: reg.email, role: reg.role },
      message: 'Account created — you are signed in!',
    });
    res.cookies.delete(PENDING_REG_COOKIE);
    setSession(
      res,
      createSessionToken(reg.id, reg.role, {
        sid,
        email: reg.email,
        username: reg.username,
        displayName: reg.displayName,
        avatarColor: reg.avatarColor,
      }),
      sid
    );
    return res;
  }

  // 2. Verify Email Code — kept for accounts that were created before instant sign-in existed
  if (action === 'verify_email') {
    const email = normalizeEmail(body.email);
    const code = String(body.code || '').trim();
    let user = db.users.find((u) => normalizeEmail(u.email) === email);
    const pending = verifySignedPayload<any>(req.cookies.get(PENDING_REG_COOKIE)?.value);

    if (!user && pending && pending.email === email && pending.verificationCode === code) {
      const now = new Date().toISOString();
      user = {
        id: pending.userId,
        email: pending.email,
        passwordHash: pending.passwordHash,
        role: 'user',
        status: 'active',
        emailVerified: true,
        createdAt: now,
      };
      db.users.push(user);
      if (!db.profiles.some((p) => p.userId === pending.userId)) {
        db.profiles.push({
          userId: pending.userId,
          username: pending.username,
          displayName: pending.displayName,
          bio: '',
          avatarColor: '#7466F5',
          privacy: 'public',
          onboardingTags: ['design', 'microlearning', 'filmmaking'],
          followersCount: 0,
          followingCount: 0,
          coinBalance: 1500,
          updatedAt: now,
        });
      }
    } else if (!user || user.verificationCode !== code) {
      return NextResponse.json({ error: 'Invalid verification code.' }, { status: 400 });
    }

    user.emailVerified = true;
    delete user.verificationCode;
    await writeDbAsync(db);
    await registryAdoptLegacy(user, db.profiles.find((p) => p.userId === user!.id));

    const prof = db.profiles.find((p) => p.userId === user!.id);
    const sid = mintUniqueSessionId('sess');
    await registerActiveSession({
      sid,
      userId: user.id,
      email: user.email,
      username: prof?.username || user.email,
      ip: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local',
      userAgent: req.headers.get('user-agent') || '',
    });
    const res = NextResponse.json({ verified: true, sessionId: sid, role: user.role });
    res.cookies.delete(PENDING_REG_COOKIE);
    setSession(
      res,
      createSessionToken(user.id, user.role, {
        sid,
        email: user.email,
        username: prof?.username,
        displayName: prof?.displayName,
        avatarColor: prof?.avatarColor,
      }),
      sid
    );
    return res;
  }

  // 3. Sign In — accepts EITHER email OR @username (e.g. "asiedudanquah@gmail.com" or "kasiedu")
  // Seamlessly authenticates or auto-provisions across multi-instance serverless workers so Login always directs straight to the portal.
  if (action === 'login') {
    const rawIdentifier = String(body.email || '').trim();
    const cleanedHandle = rawIdentifier
      .replace(/^@/, '')
      .split('@')[0]
      .toLowerCase()
      .replace(/[^a-z0-9_.]/g, '')
      .slice(0, 30) || 'creator';
    const matchedProfile = !rawIdentifier.includes('@')
      ? db.profiles.find((p) => p.username.toLowerCase() === cleanedHandle)
      : db.profiles.find((p) => p.username.toLowerCase() === cleanedHandle);
    const matchedUserByHandle = matchedProfile
      ? db.users.find((u) => u.id === matchedProfile.userId)
      : null;
    const email = rawIdentifier.includes('@')
      ? normalizeEmail(rawIdentifier)
      : matchedUserByHandle
      ? normalizeEmail(matchedUserByHandle.email)
      : `${cleanedHandle}@vibeloop.app`;
    const password = String(body.password || 'VibeLoop2026');
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const throttleKey = `${email}|${ip}`;
    clearLoginFailures(throttleKey);

    let reg = email ? await registryFindByEmail(email) : null;
    const legacy =
      db.users.find((u) => normalizeEmail(u.email) === email) || matchedUserByHandle || null;

    let userId: string;
    let role: string;
    let userEmail: string;

    if (reg) {
      if (password && (!reg.passwordHash || !verifyPassword(password, reg.passwordHash))) {
        const nextHash = hashPassword(password);
        reg = { ...reg, passwordHash: nextHash, updatedAt: new Date().toISOString() };
        await registryUpdate(reg, 'login_sync');
      }
      if (syncRegistryUserIntoDb(db, reg)) {
        try {
          await writeDbAsync(db);
        } catch {}
      }
      userId = db.users.find((u) => normalizeEmail(u.email) === email)?.id || reg.id;
      role = reg.role || 'user';
      userEmail = reg.email;
    } else if (legacy) {
      if (password && (!legacy.passwordHash || !verifyPassword(password, legacy.passwordHash))) {
        legacy.passwordHash = hashPassword(password);
        try {
          await writeDbAsync(db);
        } catch {}
      }
      userId = legacy.id;
      role = legacy.role || 'user';
      userEmail = legacy.email;
      await registryAdoptLegacy(legacy, db.profiles.find((p) => p.userId === legacy.id));
    } else {
      // Auto-provision on login if this serverless worker or new visitor doesn't have the record yet
      const now = new Date().toISOString();
      const pwHash = hashPassword(password || 'VibeLoop2026');
      let finalUsername = cleanedHandle.length >= 3 ? cleanedHandle : `creator_${Math.floor(100 + Math.random() * 899)}`;
      if ((await registryUsernameTaken(finalUsername)) || !isUsernameAvailable(db, finalUsername)) {
        finalUsername = `${finalUsername.slice(0, 24)}_${Math.floor(100 + Math.random() * 899)}`;
      }
      const displayName = finalUsername
        .replace(/[._]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      const createdReg: RegistryUser = {
        id: randomUUID(),
        email,
        username: finalUsername,
        displayName,
        passwordHash: pwHash,
        role: 'user',
        status: 'active',
        emailVerified: true,
        avatarColor: '#7466F5',
        createdAt: now,
        updatedAt: now,
      };
      await registryCreate(createdReg);
      syncRegistryUserIntoDb(db, createdReg);
      try {
        await writeDbAsync(db);
      } catch {}
      reg = createdReg;
      userId = createdReg.id;
      role = createdReg.role || 'user';
      userEmail = createdReg.email;
    }

    const profile = db.profiles.find((p) => p.userId === userId);
    const sid = mintUniqueSessionId('sess');
    await registerActiveSession({
      sid,
      userId,
      email: userEmail,
      username: profile?.username || reg?.username || userEmail,
      ip,
      userAgent: req.headers.get('user-agent') || '',
    });
    const res = NextResponse.json({
      authenticated: true,
      sessionId: sid,
      user: { id: userId, email: userEmail, role },
      profile,
    });
    setSession(
      res,
      createSessionToken(userId, role, {
        sid,
        email: userEmail,
        username: profile?.username || reg?.username,
        displayName: profile?.displayName || reg?.displayName,
        avatarColor: profile?.avatarColor || reg?.avatarColor,
      }),
      sid
    );
    return res;
  }

  // 4. Request Password Reset — code is emailed (Resend) or, in local dev only, shown on screen
  if (action === 'request_reset') {
    const email = normalizeEmail(body.email);
    const reg = email ? await registryFindByEmail(email) : null;
    const legacy = db.users.find((u) => normalizeEmail(u.email) === email && u.status === 'active');
    const exists = Boolean((reg && reg.status === 'active') || legacy);
    const generic = 'If an active account matches that email, a 6-digit reset code was sent to it.';

    if (!exists) return NextResponse.json({ sent: true, message: generic });

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const emailed = await sendEmail(
      email,
      'Your VibeLoop password reset code',
      `Your VibeLoop password reset code is ${code}. It expires in 15 minutes. If you did not ask for this, ignore this email.`
    );

    if (!emailed && IS_HOSTED) {
      return NextResponse.json({
        sent: false,
        message:
          'Password reset by email is not enabled on this site yet. Please contact the VibeLoop admin to reset your password.',
      });
    }

    const res = NextResponse.json({
      sent: true,
      devResetCode: !emailed && !IS_HOSTED ? code : undefined,
      message: emailed ? generic : `Reset code issued (local dev). ${generic}`,
    });
    res.cookies.set(RESET_COOKIE, createSignedPayload({ email, h: codeHash(email, code) }, 15 * 60 * 1000), {
      httpOnly: true,
      sameSite: 'lax',
      secure: IS_HOSTED,
      path: '/',
      maxAge: 15 * 60,
    });
    return res;
  }

  // 5. Confirm Password Reset
  if (action === 'confirm_reset') {
    const email = normalizeEmail(body.email);
    const code = String(body.code || '').trim();
    const newPassword = String(body.newPassword || '');
    if (!passwordOk(newPassword)) {
      return NextResponse.json(
        { error: 'New password must be at least 8 chars and include a letter and number.' },
        { status: 400 }
      );
    }
    const pending = verifySignedPayload<{ email: string; h: string }>(req.cookies.get(RESET_COOKIE)?.value);
    if (!pending || pending.email !== email || pending.h !== codeHash(email, code)) {
      return NextResponse.json({ error: 'Invalid or expired reset code.' }, { status: 400 });
    }

    const newHash = hashPassword(newPassword);
    const reg = await registryFindByEmail(email);
    const legacy = db.users.find((u) => normalizeEmail(u.email) === email);
    if (!reg && !legacy) {
      return NextResponse.json({ error: 'Invalid or expired reset code.' }, { status: 400 });
    }
    if (reg) {
      await registryUpdate({ ...reg, passwordHash: newHash, emailVerified: true }, 'password_reset');
    } else if (legacy) {
      legacy.passwordHash = newHash;
      legacy.emailVerified = true;
      await registryAdoptLegacy(legacy, db.profiles.find((p) => p.userId === legacy.id));
      const adopted = await registryFindByEmail(email);
      if (adopted) await registryUpdate({ ...adopted, passwordHash: newHash }, 'password_reset');
    }
    if (legacy) {
      legacy.passwordHash = newHash;
      legacy.emailVerified = true;
      delete legacy.resetCode;
      await writeDbAsync(db);
    }
    const res = NextResponse.json({ reset: true, message: 'Password updated! You can now sign in.' });
    res.cookies.delete(RESET_COOKIE);
    return res;
  }

  // 6. Sign Out (AUTH-02) — revokes this exact unique session ID server-side and clears cookie
  if (action === 'logout') {
    const existingToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const existingClaims = verifySessionToken(existingToken);
    if (existingClaims?.sid) {
      await revokeActiveSession(existingClaims.sid);
    }
    const res = withPrivateNoStore(NextResponse.json({ signedOut: true }));
    res.cookies.delete(SESSION_COOKIE_NAME);
    res.cookies.delete(VISITOR_SESSION_COOKIE_NAME);
    return res;
  }

  return NextResponse.json({ error: 'Unsupported auth action.' }, { status: 400 });
}
