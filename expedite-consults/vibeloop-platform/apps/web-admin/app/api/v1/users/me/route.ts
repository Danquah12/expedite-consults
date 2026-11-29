import { NextRequest, NextResponse } from 'next/server';
import {
  createSessionToken,
  ensureSessionAccount,
  isUsernameAvailable,
  listUserDrafts,
  listUserPlaylists,
  normalizeUsername,
  readDbAsync,
  registryFindByEmail,
  registryUsernameTaken,
  SESSION_COOKIE_NAME,
  usernameKey,
  validateProfilePatch,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';

export async function GET(req: NextRequest) {
  const checkCandidate = req.nextUrl.searchParams.get('checkUsername');
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const db = await readDbAsync();

  if (checkCandidate !== null) {
    const cleaned = normalizeUsername(checkCandidate);
    const mine = session ? await registryFindByEmail(session.email || '') : null;
    const claimedByOther =
      (await registryUsernameTaken(cleaned)) &&
      !(mine && usernameKey(mine.username) === usernameKey(cleaned));
    const available = isUsernameAvailable(db, cleaned, session?.sub) && !claimedByOther;
    return NextResponse.json({ username: cleaned, available });
  }

  if (!session) {
    return NextResponse.json({ error: 'Authentication required (AUTH-02)' }, { status: 401 });
  }

  const hydrated = ensureSessionAccount(db, session);
  if (!hydrated) {
    return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  }
  const { user, profile } = hydrated;

  const ownVideos = db.videos
    .filter((v) => v.creatorId === user.id && v.status !== 'removed')
    .sort((a, b) => Number(Boolean((b as any).vlpin)) - Number(Boolean((a as any).vlpin)));
  const savedVideoIds = new Set(
    db.bookmarks.filter((b) => b.userId === user.id).map((b) => b.videoId)
  );
  const savedVideos = db.videos.filter((v) => savedVideoIds.has(v.id) && v.status === 'published');
  const blockedProfiles = db.blocks
    .filter((b) => b.blockerId === user.id)
    .map((b) => db.profiles.find((p) => p.userId === b.blockedId))
    .filter(Boolean);

  const [drafts, rawPlaylists] = await Promise.all([
    listUserDrafts(db, user.id),
    listUserPlaylists(db, user.id, true),
  ]);
  const byVidId = new Map(ownVideos.map((v) => [v.id, v]));
  const playlists = rawPlaylists.map((pl) => {
    const videos = (pl.videoIds || []).map((id) => byVidId.get(id)).filter(Boolean);
    return {
      ...pl,
      videos,
      videosCount: videos.length,
      coverUrl: (videos[0] as any)?.coverUrl || null,
      previewVideoUrl: (videos[0] as any)?.videoUrl || null,
    };
  });

  return NextResponse.json({
    user: { id: user.id, email: user.email, role: user.role },
    profile,
    ownVideos,
    savedVideos,
    drafts,
    playlists,
    blockedProfiles,
  });
}

export async function PATCH(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required (AUTH-02)' }, { status: 401 });
  }

  const body = await req.json();
  const db = await readDbAsync();
  const hydrated = ensureSessionAccount(db, session);

  // Handle unblock action (SAFE-02)
  if (body.unblockUserId) {
    db.blocks = db.blocks.filter(
      (b) => !(b.blockerId === session.sub && b.blockedId === body.unblockUserId)
    );
    await writeDbAsync(db);
    return NextResponse.json({ unblocked: true });
  }

  const profile = hydrated?.profile;
  if (!profile) {
    return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  }

  const check = validateProfilePatch(body);
  if (!check.valid) {
    return NextResponse.json({ error: check.errors.join(' ') }, { status: 400 });
  }

  if (check.patch.username && !isUsernameAvailable(db, check.patch.username, session.sub)) {
    return NextResponse.json(
      { error: `@${check.patch.username} is already taken (case-insensitive).` },
      { status: 409 }
    );
  }

  if (check.patch.username !== undefined) profile.username = check.patch.username;
  if (check.patch.displayName !== undefined) profile.displayName = check.patch.displayName;
  if (check.patch.bio !== undefined) profile.bio = check.patch.bio;
  if (check.patch.privacy !== undefined) profile.privacy = check.patch.privacy;
  if (typeof body.avatarColor === 'string') profile.avatarColor = body.avatarColor;
  if (body.avatarUrl === null || body.avatarUrl === '') {
    profile.avatarUrl = null;
  } else if (
    typeof body.avatarUrl === 'string' &&
    (body.avatarUrl.startsWith('/api/v1/media/') ||
      /^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\/.+$/i.test(body.avatarUrl))
  ) {
    profile.avatarUrl = body.avatarUrl;
  }
  if (Array.isArray(body.onboardingTags)) {
    profile.onboardingTags = body.onboardingTags.slice(0, 20);
  }
  profile.updatedAt = new Date().toISOString();

  await writeDbAsync(db);
  const refreshedToken = createSessionToken(session.sub, session.role, {
    email: hydrated?.user.email,
    username: profile.username,
    displayName: profile.displayName,
    avatarColor: profile.avatarColor,
  });
  const patchRes = NextResponse.json({ profile });
  const isHosted = Boolean(process.env.VERCEL);
  patchRes.cookies.set(SESSION_COOKIE_NAME, refreshedToken, {
    httpOnly: true,
    sameSite: isHosted ? 'none' : 'lax',
    secure: isHosted,
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  return patchRes;
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const db = await readDbAsync();
  const user = db.users.find((u) => u.id === session.sub);
  if (user) {
    user.status = 'pending_deletion';
    user.deletedAt = new Date().toISOString();
  }
  db.videos.forEach((v) => {
    if (v.creatorId === session.sub) v.status = 'removed';
  });

  await writeDbAsync(db);
  const res = NextResponse.json({ status: 'pending_deletion' });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
