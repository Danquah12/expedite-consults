import { NextRequest, NextResponse } from 'next/server';
import {
  deleteUserPlaylist,
  ensureSessionAccount,
  listUserPlaylists,
  normalizeUsername,
  randomUUID,
  readDbAsync,
  saveUserPlaylist,
  SESSION_COOKIE_NAME,
  StoredPlaylist,
  usernameKey,
  verifySessionToken,
} from '@/lib/server-db';

function hydratePlaylist(pl: StoredPlaylist, allVideos: any[], isOwner: boolean) {
  const byId = new Map(allVideos.map((v) => [v.id, v]));
  const videos = (pl.videoIds || [])
    .map((id) => byId.get(id))
    .filter((v) => v && v.status !== 'removed' && (isOwner || v.status === 'published'));
  return {
    ...pl,
    videos,
    videosCount: videos.length,
    coverUrl: videos[0]?.coverUrl || null,
    previewVideoUrl: videos[0]?.videoUrl || null,
  };
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const viewerId = session?.sub || null;

  const db = await readDbAsync();
  if (session) ensureSessionAccount(db, session);

  const usernameParam = req.nextUrl.searchParams.get('username');
  const userIdParam = req.nextUrl.searchParams.get('userId');

  let targetUserId = userIdParam || viewerId;
  if (usernameParam) {
    const key = usernameKey(normalizeUsername(usernameParam));
    const prof = db.profiles.find((p) => usernameKey(p.username) === key);
    if (!prof) return NextResponse.json({ playlists: [] });
    targetUserId = prof.userId;
  }

  if (!targetUserId) {
    return NextResponse.json({ playlists: [] });
  }

  const isOwner = viewerId === targetUserId;
  const raw = await listUserPlaylists(db, targetUserId, isOwner);
  const playlists = raw.map((pl) => hydratePlaylist(pl, db.videos, isOwner));
  return NextResponse.json({ playlists });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const action = String(body.action || 'create');
  const db = await readDbAsync();
  ensureSessionAccount(db, session);

  const ownVideoIds = new Set(
    db.videos.filter((v) => v.creatorId === session.sub && v.status !== 'removed').map((v) => v.id)
  );

  if (action === 'create') {
    const title = String(body.title || '').trim().slice(0, 60);
    if (!title) {
      return NextResponse.json({ error: 'Playlist title is required (1–60 chars).' }, { status: 400 });
    }
    const description = String(body.description || '').trim().slice(0, 200);
    const visibility: 'public' | 'private' = body.visibility === 'private' ? 'private' : 'public';
    const videoIds: string[] = Array.isArray(body.videoIds)
      ? Array.from(new Set<string>(body.videoIds.map(String).filter((id: string) => ownVideoIds.has(id)))).slice(0, 100)
      : [];
    const now = new Date().toISOString();
    const pl: StoredPlaylist = {
      id: `pl-${randomUUID().slice(0, 8)}`,
      creatorId: session.sub,
      title,
      description,
      videoIds,
      visibility,
      createdAt: now,
      updatedAt: now,
    };
    await saveUserPlaylist(db, pl);
    return NextResponse.json({ playlist: hydratePlaylist(pl, db.videos, true) });
  }

  if (action === 'update') {
    const id = String(body.id || '').trim();
    const existingList = await listUserPlaylists(db, session.sub, true);
    const existing = existingList.find((p) => p.id === id);
    if (!existing) {
      return NextResponse.json({ error: 'Playlist not found' }, { status: 404 });
    }
    const title = body.title !== undefined ? String(body.title).trim().slice(0, 60) : existing.title;
    if (!title) {
      return NextResponse.json({ error: 'Playlist title cannot be empty.' }, { status: 400 });
    }
    const updated: StoredPlaylist = {
      ...existing,
      title,
      description:
        body.description !== undefined
          ? String(body.description).trim().slice(0, 200)
          : existing.description,
      visibility:
        body.visibility === 'private' || body.visibility === 'public'
          ? body.visibility
          : existing.visibility,
      videoIds: Array.isArray(body.videoIds)
        ? Array.from(new Set<string>(body.videoIds.map(String).filter((vid: string) => ownVideoIds.has(vid)))).slice(0, 100)
        : existing.videoIds,
      updatedAt: new Date().toISOString(),
    };
    await saveUserPlaylist(db, updated);
    return NextResponse.json({ playlist: hydratePlaylist(updated, db.videos, true) });
  }

  if (action === 'toggle_video') {
    const playlistId = String(body.playlistId || '').trim();
    const videoId = String(body.videoId || '').trim();
    if (!ownVideoIds.has(videoId)) {
      return NextResponse.json({ error: 'You can only add your own videos to your playlists.' }, { status: 403 });
    }
    const existingList = await listUserPlaylists(db, session.sub, true);
    const existing = existingList.find((p) => p.id === playlistId);
    if (!existing) {
      return NextResponse.json({ error: 'Playlist not found' }, { status: 404 });
    }
    const has = existing.videoIds.includes(videoId);
    const nextIds = has
      ? existing.videoIds.filter((id) => id !== videoId)
      : [...existing.videoIds, videoId];
    const updated: StoredPlaylist = {
      ...existing,
      videoIds: nextIds,
      updatedAt: new Date().toISOString(),
    };
    await saveUserPlaylist(db, updated);
    return NextResponse.json({
      added: !has,
      playlist: hydratePlaylist(updated, db.videos, true),
    });
  }

  if (action === 'delete') {
    const id = String(body.id || '').trim();
    const deleted = await deleteUserPlaylist(db, session.sub, id);
    return NextResponse.json({ deleted });
  }

  return NextResponse.json({ error: 'Unknown playlist action' }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get('id') || '';
  if (!id) {
    return NextResponse.json({ error: 'Missing playlist id' }, { status: 400 });
  }
  const db = await readDbAsync();
  const deleted = await deleteUserPlaylist(db, session.sub, id);
  return NextResponse.json({ deleted });
}
