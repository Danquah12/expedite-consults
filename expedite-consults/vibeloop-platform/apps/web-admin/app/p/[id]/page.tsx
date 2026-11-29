import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { getPodcastEpisodeById, readDbAsync } from '@/lib/server-db';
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
  const ep = await getPodcastEpisodeById(db, id);

  const epTitle = ep?.title ? ep.title.slice(0, 64) : 'Official Podcast';
  const title = `▶ Click Card to Watch — ${epTitle}`;
  const description = `Hosted by @${ep?.creatorUsername || 'vibeloop'} on VibeLoop · Tap card to open`;
  const ogImageUrl = `${origin}/api/v1/og/podcast/${encodeURIComponent(id)}?card=sq7`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${origin}/p/${encodeURIComponent(id)}`,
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

export default async function SharedPodcastEpisodePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = await readDbAsync();
  const ep = await getPodcastEpisodeById(db, id);

  if (!ep) {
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
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Podcast episode unavailable</h1>
        <Link
          href="/podcasts"
          style={{
            padding: '10px 18px',
            borderRadius: 999,
            background: '#7466F5',
            color: '#FFFFFF',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          Open VibeLoop Podcasts →
        </Link>
      </main>
    );
  }

  const playableUrl = ep.shareMp4Url || ep.mediaUrl || '';
  const cleanCover =
    ep.coverUrl && !ep.coverUrl.startsWith('/backgrounds/') ? ep.coverUrl : undefined;

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#0B0F1E',
        color: '#FAFAFA',
        padding: '28px 18px 56px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      <div style={{ width: '100%', maxWidth: 940, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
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
                width: 38,
                height: 38,
                borderRadius: 11,
                background: 'linear-gradient(135deg, #7466F5 0%, #21C9B7 100%)',
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: 20,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              V
            </span>
            <span style={{ fontWeight: 900, fontSize: 19 }}>VibeLoop</span>
          </Link>

          <Link
            href={`/podcasts?ep=${encodeURIComponent(ep.id)}`}
            style={{
              padding: '9px 16px',
              borderRadius: 999,
              background: '#7466F5',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 13,
              textDecoration: 'none',
            }}
          >
            Open Full Podcasts Studio &amp; Chapters →
          </Link>
        </div>

        <div
          style={{
            padding: 22,
            borderRadius: 22,
            background: '#171B2C',
            border: '1.5px solid rgba(116, 102, 245, 0.5)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                background: 'rgba(116,102,245,0.2)',
                border: '1px solid rgba(116,102,245,0.55)',
                color: '#C4B5FD',
                fontSize: 11,
                fontWeight: 900,
              }}
            >
              {ep.mediaKind === 'video' ? '▶ VIBELOOP VIDEO PODCAST' : '🎧 VIBELOOP AUDIO PODCAST'}
            </span>
            <span style={{ fontSize: 13, color: '#94A3B8', fontWeight: 700 }}>
              {ep.showTitle} · Episode {ep.episodeNumber} · Hosted by @{ep.creatorUsername}
            </span>
          </div>

          {ep.mediaKind === 'video' && playableUrl ? (
            <div style={{ position: 'relative', width: '100%' }}>
              <OfficialVibeLoopPlayerWatermark username={ep.creatorUsername} />
              <video
                src={playableUrl}
                poster={cleanCover}
                controls
                autoPlay
                playsInline
                style={{
                  width: '100%',
                  maxHeight: 540,
                  borderRadius: 16,
                  background: '#05070E',
                  border: '1px solid #2D354E',
                  display: 'block',
                }}
              />
            </div>
          ) : playableUrl ? (
            <audio src={playableUrl} controls autoPlay style={{ width: '100%' }} />
          ) : null}

          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, lineHeight: 1.3 }}>{ep.title}</h1>
          <p style={{ margin: 0, fontSize: 14, color: '#CBD5E1', lineHeight: 1.6 }}>
            {ep.description}
          </p>

          <SharedPageSocialAndComments
            kind="podcast"
            itemId={ep.id}
            creatorUsername={ep.creatorUsername}
            creatorDisplayName={ep.creatorDisplayName}
            headlineTitle={`${ep.showTitle} (Ep. ${ep.episodeNumber}): ${ep.title}`}
            subtitleLine={`${ep.showTitle} · Ep. ${ep.episodeNumber} · ${ep.category}`}
            descriptionLine={ep.description}
            durationSec={ep.durationSec}
            isVideoMedia={ep.mediaKind === 'video' && Boolean(playableUrl)}
            initialComments={ep.comments || []}
          />
        </div>
      </div>
    </main>
  );
}
