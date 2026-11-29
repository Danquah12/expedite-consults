import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { readDbAsync } from '@/lib/server-db';
import EndCardVideo from './EndCardVideo';
import SharedPageSocialAndComments, {
  OfficialVibeLoopPlayerWatermark,
} from '@/app/components/SharedPageSocialAndComments';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || 'noctis.social';
  const proto = h.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
  const origin = `${proto}://${host}`;

  const db = await readDbAsync();
  const vid = db.videos.find((v) => v.id === id && v.status === 'published');
  const creator = vid ? db.profiles.find((p) => p.userId === vid.creatorId) : null;

  const cleanTitle = vid?.caption
    ? vid.caption
        .replace(/#[a-z0-9_]+/gi, '')
        .replace(/^📺\s*/u, '')
        .trim()
        .slice(0, 64)
    : 'Official Broadcast';
  const title = `▶ Click Card to Watch — ${cleanTitle}`;
  const description = `Hosted by @${creator?.username || 'vibeloop'} on VibeLoop · Tap card to open`;
  const ogImageUrl = `${origin}/api/v1/og/${encodeURIComponent(id)}?card=sq7`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${origin}/v/${encodeURIComponent(id)}`,
      siteName: 'VibeLoop',
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          width: 1080,
          height: 1080,
          type: 'image/png',
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function SharedVideoPlayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = await readDbAsync();
  const vid = db.videos.find((v) => v.id === id && v.status === 'published');
  const creator = vid ? db.profiles.find((p) => p.userId === vid.creatorId) : null;

  if (!vid) {
    return (
      <main
        style={{
          minHeight: '100vh',
          background: '#10131D',
          color: '#FAFAFA',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 24,
        }}
      >
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Video unavailable</h1>
        <Link
          href="/"
          style={{
            padding: '10px 18px',
            borderRadius: 999,
            background: '#7466F5',
            color: '#FFFFFF',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          Open VibeLoop Feed →
        </Link>
      </main>
    );
  }

  const isEffectsBakedMp4 = Boolean(
    vid.shareMp4Url &&
      (Number(vid.shareWatermarkVersion || 0) >= 4 || vid.shareMp4Url.includes('-vlwm-'))
  );
  const playableUrl = isEffectsBakedMp4
    ? vid.shareMp4Url
    : vid.videoUrl || vid.shareMp4Url;
  const isWidescreen = Boolean(
    vid.duetOfVideoId || vid.broadcastMode === 'tv_broadcast' || vid.broadcastMode === 'segment'
  );
  const uname = creator?.username || 'vibeloop';

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#0B0F1E',
        color: '#FAFAFA',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '28px 18px 56px',
        gap: 18,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: isWidescreen ? 820 : 540,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <Link
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            textDecoration: 'none',
            color: '#FAFAFA',
          }}
        >
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #7466F5 0%, #21C9B7 100%)',
              color: '#FFFFFF',
              fontWeight: 900,
              fontSize: 19,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            V
          </span>
          <span style={{ fontWeight: 900, fontSize: 18 }}>VibeLoop</span>
        </Link>

        <Link
          href={`/?v=${encodeURIComponent(vid.id)}`}
          style={{
            padding: '8px 16px',
            borderRadius: 999,
            background: '#7466F5',
            color: '#FFFFFF',
            fontWeight: 800,
            fontSize: 12.5,
            textDecoration: 'none',
          }}
        >
          Open Interactive Feed →
        </Link>
      </div>

      <div
        style={{
          width: '100%',
          maxWidth: isWidescreen ? 820 : 540,
          margin: '0 auto',
          borderRadius: 24,
          overflow: 'hidden',
          padding: 3,
          background: 'linear-gradient(135deg, #7466F5 0%, #9D95FF 45%, #21C9B7 100%)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.65)',
        }}
      >
        <div
          style={{
            borderRadius: 21,
            overflow: 'hidden',
            background: '#171B2C',
          }}
        >
          {playableUrl ? (
            <div
              style={{
                position: 'relative',
                width: '100%',
                minHeight: isWidescreen ? 380 : 480,
                maxHeight: 620,
                background: '#000',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {!isEffectsBakedMp4 && <OfficialVibeLoopPlayerWatermark username={uname} />}
              <EndCardVideo
                src={playableUrl}
                handle={`@${uname}`}
                videoId={vid.id}
                poster={vid.coverUrl}
                filterPreset={isEffectsBakedMp4 ? null : vid.filterPreset}
                effectsConfig={isEffectsBakedMp4 ? null : vid.effectsConfig}
                textOverlay={isEffectsBakedMp4 ? null : vid.textOverlay}
                voiceoverUrl={isEffectsBakedMp4 ? null : vid.voiceoverUrl}
                originalVolume={isEffectsBakedMp4 ? 1 : vid.originalVolume}
                voiceoverVolume={vid.voiceoverVolume}
                durationSec={Math.max(1, Number((vid.trimEnd || vid.duration || 15) - (vid.trimStart || 0)))}
              />
            </div>
          ) : (
            <div
              style={{
                height: 420,
                background: `linear-gradient(145deg, hsl(${vid.hue1}, 60%, 16%), hsl(${vid.hue2}, 65%, 14%))`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
                fontWeight: 800,
              }}
            >
              @{uname}
            </div>
          )}

          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 900, fontSize: 15.5, color: '#5EEAD4' }}>
                @{uname} · VibeLoop
              </div>
              <p style={{ margin: '6px 0 0', fontSize: 14.5, color: '#F4F4F5', lineHeight: 1.5 }}>
                {vid.caption}
              </p>
            </div>

            <SharedPageSocialAndComments
              kind="video"
              itemId={vid.id}
              creatorUsername={uname}
              creatorDisplayName={creator?.displayName || uname}
              headlineTitle={vid.caption}
              subtitleLine={
                vid.broadcastMode === 'tv_broadcast'
                  ? 'VIBELOOP TV BROADCAST'
                  : 'VIBELOOP FEATURED VIDEO'
              }
              descriptionLine={vid.caption}
              durationSec={vid.duration}
              isVideoMedia={Boolean(playableUrl)}
              initialComments={[]}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
