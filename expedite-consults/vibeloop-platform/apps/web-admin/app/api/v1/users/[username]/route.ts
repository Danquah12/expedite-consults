import { NextRequest, NextResponse } from 'next/server';
import {
  listUserPlaylists,
  normalizeUsername,
  readDbAsync,
  SESSION_COOKIE_NAME,
  usernameKey,
  verifySessionToken,
} from '@/lib/server-db';

/**
 * Sprint 4 Public Creator Profile Endpoint (Screen 11 • PROF-01, SAFE-02)
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const targetKey = usernameKey(normalizeUsername(decodeURIComponent(username)));

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const viewerId = session?.sub || null;

  const db = await readDbAsync();
  const profile = db.profiles.find((p) => usernameKey(p.username) === targetKey);
  if (!profile) {
    return NextResponse.json({ error: 'Creator not found' }, { status: 404 });
  }

  const owner = db.users.find((u) => u.id === profile.userId);
  if (!owner || owner.status !== 'active') {
    return NextResponse.json({ error: 'Account unavailable' }, { status: 404 });
  }

  // Bidirectional block check (SAFE-02)
  if (viewerId) {
    const blocked = db.blocks.some(
      (b) =>
        (b.blockerId === viewerId && b.blockedId === profile.userId) ||
        (b.blockerId === profile.userId && b.blockedId === viewerId)
    );
    if (blocked) {
      return NextResponse.json({ error: 'This profile is unavailable (SAFE-02).' }, { status: 403 });
    }
  }

  const isFollowing = viewerId
    ? db.follows.some((f) => f.followerId === viewerId && f.followedId === profile.userId)
    : false;
  const isSelf = viewerId === profile.userId;

  const isLockedPrivate = profile.privacy === 'private' && !isFollowing && !isSelf;

  const videos = isLockedPrivate
    ? []
    : db.videos
        .filter(
          (v) =>
            v.creatorId === profile.userId &&
            v.status === 'published' &&
            (v.visibility === 'public' || ((isFollowing || isSelf) && v.visibility === 'followers_only'))
        )
        .sort((a, b) => Number(Boolean((b as any).vlpin)) - Number(Boolean((a as any).vlpin)));

  const rawPlaylists = isLockedPrivate ? [] : await listUserPlaylists(db, profile.userId, isSelf);
  const byVidId = new Map(videos.map((v) => [v.id, v]));
  const playlists = rawPlaylists.map((pl) => {
    const plVideos = (pl.videoIds || []).map((id) => byVidId.get(id)).filter(Boolean);
    return {
      ...pl,
      videos: plVideos,
      videosCount: plVideos.length,
      coverUrl: (plVideos[0] as any)?.coverUrl || null,
      previewVideoUrl: (plVideos[0] as any)?.videoUrl || null,
    };
  });

  return NextResponse.json({
    profile: {
      userId: profile.userId,
      username: profile.username,
      displayName: profile.displayName,
      bio: profile.bio,
      avatarColor: profile.avatarColor || '#A3E635',
      avatarUrl: profile.avatarUrl || null,
      privacy: profile.privacy,
      followersCount: profile.followersCount,
      followingCount: profile.followingCount,
    },
    isFollowing,
    isSelf,
    isLockedPrivate,
    videos,
    playlists,
  });
}
