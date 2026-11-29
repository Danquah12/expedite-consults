import { NextRequest } from 'next/server';
import { getPodcastEpisodeById, mutatePodcastEpisode, readDbAsync } from '@/lib/server-db';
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
  const ep = await getPodcastEpisodeById(db, id);

  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'noctis.social';
  const proto = req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
  const origin = `${proto}://${host}`;
  const publicOrigin = host.includes('localhost') ? 'https://noctis.social' : origin;

  const creatorHandle = ep?.creatorUsername || 'vibeloop';
  const creatorDisplayName = ep?.creatorDisplayName || creatorHandle;
  const showTitle = ep?.showTitle || 'VibeLoop Podcasts';
  const epTitle = ep?.title || 'Official Podcast Broadcast';
  const category = ep?.category || 'Podcast';
  const epNum = ep?.episodeNumber || 1;
  const durLabel = formatDur(ep?.durationSec);
  const isVideo = ep?.mediaKind !== 'audio';
  const firstChapter = ep?.chapters?.[0]?.title || 'Full Episode Stream';

  let portraitUrl: string | null = null;
  const rawAvatar = ep?.creatorAvatarUrl ? String(ep.creatorAvatarUrl).trim() : '';
  const rawCover = ep?.coverUrl ? String(ep.coverUrl).trim() : '';

  if (rawAvatar && !rawAvatar.startsWith('/backgrounds/')) {
    portraitUrl = rawAvatar.startsWith('http') ? rawAvatar : `${origin}${rawAvatar}`;
  } else if (rawCover && !rawCover.startsWith('/backgrounds/')) {
    portraitUrl = rawCover.startsWith('http') ? rawCover : `${origin}${rawCover}`;
  } else if (ep && isVideo && ep.mediaUrl) {
    const extracted = await extractSpeakerPortraitFromVideo({
      origin,
      videoUrl: ep.mediaUrl,
      itemId: ep.id,
    });
    if (extracted) {
      portraitUrl = extracted.dataUri;
      if (extracted.uploadedUrl) {
        await mutatePodcastEpisode(db, ep.id, (cur) => ({
          ...cur,
          coverUrl: extracted.uploadedUrl,
        })).catch(() => {});
      }
    }
  }

  return createExecutiveVibeLoopOgResponse({
    badgeTop: isVideo ? `▶ VIDEO PODCAST · EP. ${epNum}` : `🎧 AUDIO PODCAST · EP. ${epNum}`,
    headline: epTitle,
    subheadline: `${showTitle} · ${durLabel} · Hosted by @${creatorHandle}`,
    creatorHandle,
    creatorDisplayName,
    creatorRoleLabel: isVideo ? 'Video Podcast Host' : 'Podcast Host',
    portraitUrl,
    connectUrl: `${publicOrigin}/p/${encodeURIComponent(id)}`,
    connectLabel: '🔗 LINK TO CONNECT & WATCH THIS PODCAST:',
    ctaLabel: isVideo ? '▶ OFFICIAL VIBELOOP VIDEO PODCAST' : '🎧 OFFICIAL VIBELOOP PODCAST',
    infoRows: [
      { label: 'Host', value: `@${creatorHandle}`, pct: 86 },
      { label: 'Podcast Show', value: showTitle, pct: 72 },
      { label: 'Topic & Episode', value: `${category} · Episode ${epNum}`, pct: 90 },
      { label: 'Featured Chapter', value: `${firstChapter} (${durLabel})`, pct: 68 },
    ],
  });
}
