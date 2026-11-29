import { NextRequest, NextResponse } from 'next/server';
import { getSoundTrackById, normalizeTakeawayCard } from '@vibeloop/shared';
import {
  deleteUserDraft,
  ensureSessionAccount,
  getUserDraft,
  listUserDrafts,
  randomUUID,
  readDbAsync,
  saveUserDraft,
  SESSION_COOKIE_NAME,
  type StoredDraft,
  verifySessionToken,
} from '@/lib/server-db';
import {
  normalizeFilterPreset,
  normalizeVideoEffectsConfig,
  normalizeVideoTextOverlay,
} from '@/lib/video-effects';

function isAllowedMediaUrl(url: unknown): url is string {
  if (typeof url !== 'string' || !url.trim()) return false;
  const u = url.trim();
  return (
    u.startsWith('/api/v1/media/') ||
    u.startsWith('/api/v1/videos/file/') ||
    /^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\/.+$/i.test(u)
  );
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }
  const db = await readDbAsync();
  ensureSessionAccount(db, session);

  const id = req.nextUrl.searchParams.get('id');
  if (id) {
    const draft = await getUserDraft(db, session.sub, id);
    if (!draft) {
      return NextResponse.json({ error: 'Draft not found' }, { status: 404 });
    }
    return NextResponse.json({ draft });
  }

  const drafts = await listUserDrafts(db, session.sub);
  return NextResponse.json({ drafts });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Please sign in before saving drafts.' }, { status: 401 });
  }

  const body = await req.json();
  if (!isAllowedMediaUrl(body.videoUrl)) {
    return NextResponse.json(
      { error: 'Valid uploaded video URL is required to save a draft.' },
      { status: 400 }
    );
  }

  const db = await readDbAsync();
  ensureSessionAccount(db, session);

  const requestedId = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : '';
  const existing = requestedId ? await getUserDraft(db, session.sub, requestedId) : null;
  const now = new Date().toISOString();

  const broadcastMode: StoredDraft['broadcastMode'] =
    body.broadcastMode === 'tv_broadcast'
      ? 'tv_broadcast'
      : body.broadcastMode === 'segment'
      ? 'segment'
      : 'short';
  const maxSec = broadcastMode === 'short' ? 60 : 14400;
  const duration = Math.min(maxSec, Math.max(1, Number(Number(body.duration || 15).toFixed(1))));
  const trimStart = Math.max(0, Math.min(duration - 0.5, Number(body.trimStart || 0)));
  const trimEnd = Math.max(trimStart + 0.5, Math.min(duration, Number(body.trimEnd || duration)));

  const visibility: StoredDraft['visibility'] = ['public', 'followers_only', 'private'].includes(
    body.visibility
  )
    ? body.visibility
    : 'public';

  const draft: StoredDraft = {
    id: existing ? existing.id : `drf-${randomUUID().slice(0, 12)}`,
    creatorId: session.sub,
    caption: String(body.caption || '').slice(0, 500),
    spokenTranscript: String(body.spokenTranscript || '').slice(0, 1200),
    visibility,
    broadcastMode,
    duration,
    videoUrl: body.videoUrl.trim(),
    mimeType: body.mimeType ? String(body.mimeType) : null,
    sizeBytes: body.sizeBytes ? Number(body.sizeBytes) : null,
    trimStart,
    trimEnd,
    coverUrl: isAllowedMediaUrl(body.coverUrl) ? body.coverUrl.trim() : null,
    coverTimeSec: Math.max(0, Number(body.coverTimeSec || 0)),
    filterPreset: normalizeFilterPreset(body.filterPreset),
    effectsConfig: normalizeVideoEffectsConfig(body.effectsConfig),
    textOverlay: normalizeVideoTextOverlay(body.textOverlay),
    voiceoverUrl: isAllowedMediaUrl(body.voiceoverUrl) ? body.voiceoverUrl.trim() : null,
    voiceoverVolume: Math.min(1, Math.max(0, Number(body.voiceoverVolume ?? 1))),
    originalVolume: Math.min(1, Math.max(0, Number(body.originalVolume ?? 1))),
    soundTrackId: getSoundTrackById(String(body.soundTrackId || 'original')).id,
    takeawayCard: normalizeTakeawayCard(body.takeawayCard),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };

  await saveUserDraft(db, draft);
  return NextResponse.json({ draft });
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get('id') || '';
  if (!id) {
    return NextResponse.json({ error: 'Draft id required' }, { status: 400 });
  }
  const db = await readDbAsync();
  const deleted = await deleteUserDraft(db, session.sub, id);
  if (!deleted) {
    return NextResponse.json({ error: 'Draft not found' }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
