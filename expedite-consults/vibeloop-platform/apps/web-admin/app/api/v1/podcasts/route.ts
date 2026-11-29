import { NextRequest, NextResponse } from 'next/server';
import {
  deletePodcastEpisode,
  ensureSessionAccount,
  listPodcastEpisodes,
  mutatePodcastEpisode,
  PODCAST_CATEGORIES,
  PodcastCategory,
  randomUUID,
  readDbAsync,
  savePodcastEpisode,
  SESSION_COOKIE_NAME,
  StoredPodcastChapter,
  StoredPodcastEpisode,
  verifySessionToken,
} from '@/lib/server-db';

export const dynamic = 'force-dynamic';

function sanitizeChapters(raw: unknown, maxDurationSec: number): StoredPodcastChapter[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: StoredPodcastChapter[] = [];
  for (const item of raw.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue;
    const t = Math.max(0, Math.floor(Number((item as any).timeSec) || 0));
    const title = String((item as any).title || '').trim().slice(0, 90);
    if (!title) continue;
    if (maxDurationSec > 0 && t > maxDurationSec) continue;
    cleaned.push({ timeSec: t, title });
  }
  cleaned.sort((a, b) => a.timeSec - b.timeSec);
  return cleaned;
}

function resolveCategory(raw: unknown): PodcastCategory {
  const s = String(raw || '').trim();
  if ((PODCAST_CATEGORIES as readonly string[]).includes(s)) {
    return s as PodcastCategory;
  }
  return 'Tech & AI';
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category') || 'all';
    const mediaKind = searchParams.get('mediaKind') || 'all';
    const q = searchParams.get('q') || '';

    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = verifySessionToken(token);
    const db = await readDbAsync();
    const acct = ensureSessionAccount(db, session);

    const episodes = await listPodcastEpisodes(db, acct?.user.id || null, {
      category,
      mediaKind,
      q,
    });

    const unreadCount = acct
      ? (db.notifications || []).filter((n) => n.recipientId === acct.user.id && !n.readAt).length
      : 0;

    return NextResponse.json({
      episodes,
      categories: PODCAST_CATEGORIES,
      authenticated: Boolean(acct),
      unreadCount,
      profile: acct
        ? {
            userId: acct.user.id,
            username: acct.profile.username,
            displayName: acct.profile.displayName,
            avatarColor: acct.profile.avatarColor,
            avatarUrl: acct.profile.avatarUrl || null,
            role: acct.user.role,
          }
        : null,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unable to load podcast episodes.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || '').trim();

    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = verifySessionToken(token);
    const db = await readDbAsync();
    const acct = ensureSessionAccount(db, session);

    if (action === 'record_play') {
      const episodeId = String(body?.episodeId || '').trim();
      if (!episodeId) {
        return NextResponse.json({ error: 'Missing episodeId.' }, { status: 400 });
      }
      const updated = await mutatePodcastEpisode(db, episodeId, (ep) => ({
        ...ep,
        playsCount: Math.max(0, Number(ep.playsCount || 0)) + 1,
      }));
      if (!updated) {
        return NextResponse.json({ error: 'Episode not found.' }, { status: 404 });
      }
      return NextResponse.json({ ok: true, playsCount: updated.playsCount });
    }

    if (action === 'add_comment') {
      const episodeId = String(body?.episodeId || '').trim();
      const commentBody = String(body?.body || '').trim().slice(0, 1000);
      if (!episodeId || !commentBody) {
        return NextResponse.json(
          { error: 'Please enter a comment before posting.' },
          { status: 400 }
        );
      }
      const rawGuestName = String(body?.guestName || '').trim().slice(0, 36);
      const guestHandle =
        rawGuestName
          .toLowerCase()
          .replace(/[^a-z0-9_]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 24) || 'listener';
      const guestClientId = String(body?.guestClientId || 'anon').slice(0, 48);

      const newComment = acct
        ? {
            id: `pcom-${randomUUID().slice(0, 8)}`,
            authorId: acct.user.id,
            authorUsername: acct.profile.username,
            authorDisplayName: acct.profile.displayName,
            authorAvatarColor: acct.profile.avatarColor || '#7466F5',
            body: commentBody,
            createdAt: new Date().toISOString(),
          }
        : {
            id: `pcom-${randomUUID().slice(0, 8)}`,
            authorId: `guest:${guestClientId}`,
            authorUsername: guestHandle,
            authorDisplayName: rawGuestName || 'Guest Listener',
            authorAvatarColor: '#21C9B7',
            body: commentBody,
            createdAt: new Date().toISOString(),
          };
      const updated = await mutatePodcastEpisode(db, episodeId, (ep) => ({
        ...ep,
        comments: [...(Array.isArray(ep.comments) ? ep.comments : []), newComment],
      }));
      if (!updated) {
        return NextResponse.json({ error: 'Episode not found.' }, { status: 404 });
      }
      return NextResponse.json({
        ok: true,
        comment: newComment,
        commentsCount: updated.comments.length,
      });
    }

    if (!acct) {
      return NextResponse.json(
        { error: 'Please sign in first to publish or interact with podcasts.' },
        { status: 401 }
      );
    }

    if (action === 'publish_episode') {
      const title = String(body?.title || '').trim().slice(0, 160);
      if (title.length < 2) {
        return NextResponse.json(
          { error: 'Please enter an episode title (at least 2 characters).' },
          { status: 400 }
        );
      }

      const showTitle =
        String(body?.showTitle || '').trim().slice(0, 100) ||
        `${acct.profile.displayName || acct.profile.username} Podcast`;
      const description =
        String(body?.description || '').trim().slice(0, 4000) ||
        `Full podcast episode hosted by @${acct.profile.username} on VibeLoop.`;
      const category = resolveCategory(body?.category);
      const mediaKind: 'audio' | 'video' = body?.mediaKind === 'video' ? 'video' : 'audio';
      const mediaUrl = String(body?.mediaUrl || '').trim();

      if (!mediaUrl || !/^(https?:\/\/|\/api\/v1\/media\/)/i.test(mediaUrl)) {
        return NextResponse.json(
          { error: 'Please record a take or upload an audio/video file before publishing.' },
          { status: 400 }
        );
      }

      const coverUrlRaw = String(body?.coverUrl || '').trim();
      const coverUrl =
        coverUrlRaw && /^(https?:\/\/|\/api\/v1\/media\/|\/backgrounds\/)/i.test(coverUrlRaw)
          ? coverUrlRaw
          : null;

      const durationSec = Math.max(
        1,
        Math.min(28800, Math.round(Number(body?.durationSec) || 60))
      );
      const episodeNumber = Math.max(1, Math.min(9999, Math.round(Number(body?.episodeNumber) || 1)));
      const accentHue = Math.abs(Math.round(Number(body?.accentHue) || 252)) % 360;
      const chapters = sanitizeChapters(body?.chapters, durationSec);
      const nowIso = new Date().toISOString();

      const episode: StoredPodcastEpisode = {
        id: `pod-${randomUUID().slice(0, 10)}`,
        creatorId: acct.user.id,
        creatorUsername: acct.profile.username,
        creatorDisplayName: acct.profile.displayName,
        creatorAvatarColor: acct.profile.avatarColor || '#7466F5',
        creatorAvatarUrl: acct.profile.avatarUrl || null,
        showTitle,
        episodeNumber,
        title,
        description,
        category,
        mediaKind,
        mediaUrl,
        mimeType: body?.mimeType ? String(body.mimeType).slice(0, 80) : null,
        sizeBytes: Number(body?.sizeBytes) > 0 ? Math.round(Number(body.sizeBytes)) : null,
        coverUrl,
        accentHue,
        durationSec,
        chapters:
          chapters.length > 0
            ? chapters
            : [{ timeSec: 0, title: 'Episode Start' }],
        playsCount: 1,
        likesCount: 0,
        likedByUserIds: [],
        comments: [],
        publishedAt: nowIso,
        updatedAt: nowIso,
      };

      await savePodcastEpisode(db, episode);
      return NextResponse.json(
        {
          ok: true,
          episode: {
            ...episode,
            likedByViewer: false,
          },
        },
        { status: 201 }
      );
    }

    if (action === 'toggle_like') {
      const episodeId = String(body?.episodeId || '').trim();
      if (!episodeId) {
        return NextResponse.json({ error: 'Missing episodeId.' }, { status: 400 });
      }
      let likedByViewer = false;
      const updated = await mutatePodcastEpisode(db, episodeId, (ep) => {
        const list = Array.isArray(ep.likedByUserIds) ? [...ep.likedByUserIds] : [];
        const idx = list.indexOf(acct.user.id);
        let likesCount = Math.max(0, Number(ep.likesCount || 0));
        if (idx >= 0) {
          list.splice(idx, 1);
          likesCount = Math.max(0, likesCount - 1);
          likedByViewer = false;
        } else {
          list.push(acct.user.id);
          likesCount += 1;
          likedByViewer = true;
        }
        return {
          ...ep,
          likedByUserIds: list,
          likesCount,
        };
      });
      if (!updated) {
        return NextResponse.json({ error: 'Episode not found.' }, { status: 404 });
      }
      return NextResponse.json({
        ok: true,
        likedByViewer,
        likesCount: updated.likesCount,
      });
    }

    if (action === 'attach_share_mp4') {
      const episodeId = String(body?.episodeId || '').trim();
      const shareMp4Url = String(body?.shareMp4Url || '').trim();
      const coverUrl = body?.coverUrl ? String(body.coverUrl).trim() : '';
      const shareSizeBytes = Number(body?.shareSizeBytes) > 0 ? Math.round(Number(body.shareSizeBytes)) : null;
      const durationSec = Number(body?.durationSec) > 0 ? Math.round(Number(body.durationSec)) : null;
      if (!episodeId || (!shareMp4Url && !coverUrl)) {
        return NextResponse.json({ error: 'Missing episodeId or media URL.' }, { status: 400 });
      }
      const updated = await mutatePodcastEpisode(db, episodeId, (ep) => ({
        ...ep,
        ...(shareMp4Url && /^(https?:\/\/|\/api\/v1\/media\/)/i.test(shareMp4Url)
          ? { shareMp4Url, ...(shareSizeBytes ? { shareSizeBytes } : {}) }
          : {}),
        ...(coverUrl && /^(https?:\/\/|\/api\/v1\/media\/|\/backgrounds\/)/i.test(coverUrl)
          ? { coverUrl }
          : {}),
        ...(durationSec ? { durationSec } : {}),
      }));
      if (!updated) {
        return NextResponse.json({ error: 'Episode not found.' }, { status: 404 });
      }
      return NextResponse.json({ ok: true, episode: updated });
    }

    if (action === 'delete_episode') {
      const episodeId = String(body?.episodeId || '').trim();
      if (!episodeId) {
        return NextResponse.json({ error: 'Missing episodeId.' }, { status: 400 });
      }
      const deleted = await deletePodcastEpisode(
        db,
        acct.user.id,
        acct.user.role === 'admin',
        episodeId
      );
      if (!deleted) {
        return NextResponse.json(
          { error: 'Episode not found or you do not have permission to delete it.' },
          { status: 403 }
        );
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: `Unsupported podcast action: ${action}` }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Podcast action failed.' },
      { status: 500 }
    );
  }
}
