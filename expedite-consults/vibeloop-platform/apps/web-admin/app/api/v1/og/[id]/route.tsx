import { NextRequest } from 'next/server';
import { readDbAsync, writeDbAsync } from '@/lib/server-db';
import {
  createExecutiveVibeLoopOgResponse,
  extractSpeakerPortraitFromVideo,
} from '@/lib/vibeloop-executive-og-card';

export const runtime = 'nodejs';
export const maxDuration = 30;

function formatDur(sec?: number | null): string {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (!s) return 'HD Stream';
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = await readDbAsync();
  const vid = db.videos.find((v) => v.id === id);
  const creator = vid ? db.profiles.find((p) => p.userId === vid.creatorId) : null;

  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'noctis.social';
  const proto = req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
  const origin = `${proto}://${host}`;
  const publicOrigin = host.includes('localhost') ? 'https://noctis.social' : origin;

  const creatorHandle = creator?.username || 'vibeloop';
  const creatorDisplayName = creator?.displayName || creatorHandle;
  const rawCaption = vid?.caption || 'Official Creator Video Broadcast';
  const cleanTitle =
    rawCaption
      .replace(/#[a-z0-9_]+/gi, '')
      .replace(/^📺\s*/u, '')
      .trim() || rawCaption;
  const isTv = vid?.broadcastMode === 'tv_broadcast';
  const durLabel = formatDur(vid?.duration);
  const highlight = vid?.takeawayCard?.bullets?.[0] || 'HD Video & Interactive Comments';

  let portraitUrl: string | null = null;
  const rawAvatar = creator?.avatarUrl ? String(creator.avatarUrl).trim() : '';
  const rawCover = vid?.coverUrl ? String(vid.coverUrl).trim() : '';

  if (rawAvatar && !rawAvatar.startsWith('/backgrounds/')) {
    portraitUrl = rawAvatar.startsWith('http') ? rawAvatar : `${origin}${rawAvatar}`;
  } else if (rawCover && !rawCover.startsWith('/backgrounds/')) {
    portraitUrl = rawCover.startsWith('http') ? rawCover : `${origin}${rawCover}`;
  } else if (vid && (vid.videoUrl || vid.shareMp4Url)) {
    const extracted = await extractSpeakerPortraitFromVideo({
      origin,
      videoUrl: vid.videoUrl || vid.shareMp4Url || '',
      itemId: vid.id,
    });
    if (extracted) {
      portraitUrl = extracted.dataUri;
      if (extracted.uploadedUrl) {
        vid.coverUrl = extracted.uploadedUrl;
        await writeDbAsync(db).catch(() => {});
      }
    }
  }

  return createExecutiveVibeLoopOgResponse({
    badgeTop: isTv ? `📺 TV BROADCAST · ${durLabel}` : `▶ HD VIDEO · ${durLabel}`,
    headline: cleanTitle,
    subheadline: isTv
      ? `VibeLoop TV Studio · Hosted by @${creatorHandle}`
      : `Featured Video by @${creatorHandle} · ${durLabel}`,
    creatorHandle,
    creatorDisplayName,
    creatorRoleLabel: isTv ? 'Broadcast Anchor' : 'VibeLoop Creator',
    portraitUrl,
    connectUrl: `${publicOrigin}/v/${encodeURIComponent(id)}`,
    connectLabel: '🔗 LINK TO CONNECT & WATCH THIS BROADCAST:',
    ctaLabel: isTv ? '📺 OFFICIAL VIBELOOP TV BROADCAST' : '▶ OFFICIAL VIBELOOP HD VIDEO',
    infoRows: [
      { label: 'Host / Creator', value: `@${creatorHandle}`, pct: 86 },
      { label: 'Format', value: isTv ? '16:9 HD TV Broadcast' : 'HD Creator Video', pct: 72 },
      { label: 'Key Highlight', value: highlight, pct: 90 },
      { label: 'Duration & Chat', value: `${durLabel} · Live Comments Open`, pct: 68 },
    ],
  });
}
