'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import AppNav from '../components/AppNav';
import { OMNI_WAVE3_VIDEOS } from '@/lib/omni-wave3-videos';
import { OMNI_WAVE2_VIDEOS } from '@/lib/omni-wave2-videos';
import { loadSmartAdConfig, recordSmartAdEvent } from '@/lib/smart-ad-engine';
import {
  formatAdCtaLabel,
  formatAdPriceLabel,
  pickBalancedContextualAdTrio,
  resolveAdPillar,
  resolveAdPillarBadge,
  routeUniversalAdDestination,
  useUniversalPlatformAdPool,
} from '@/lib/universal-platform-ad-catalog';

const VIBELOOP_SPHERA_TAG_AUDIO_URL =
  'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-organic-v1/vibeloop_sphera_bazaar_tag_v1.mp3';

interface AudioCard {
  id: string;
  title: string;
  subtitle: string;
  artwork?: string;
  previewUrl?: string;
  searchQuery?: string;
}

const HOT_ARTISTS = [
  'Burna Boy',
  'Tems',
  'Wizkid',
  'Tyla',
  'Black Sherif',
  'SZA',
  'Bruno Mars',
  'Kendrick Lamar',
  'Taylor Swift',
  'Sabrina Carpenter',
  'Rema',
  'Ayra Starr',
  'Asake',
  'Drake',
  'Billie Eilish',
  'Maverick City Music',
  'Bob Marley',
  'King Promise',
];

const NEW_RELEASE_PLAYLISTS = [
  { title: 'Afro Rotation', sub: 'Burna Boy, Tems, Wizkid, Rema', q: 'Burna Boy Tems Afrobeats', grad: 'linear-gradient(135deg,#6d28d9,#ec4899)' },
  { title: 'Amapiano Pulse', sub: 'Tyla, Kabza De Small, Uncle Waffles', q: 'Tyla Kabza Amapiano', grad: 'linear-gradient(135deg,#059669,#10b981)' },
  { title: 'Global Top Hits', sub: 'Bruno Mars, Sabrina Carpenter, The Weeknd', q: 'Bruno Mars Sabrina Carpenter Pop', grad: 'linear-gradient(135deg,#84cc16,#16a34a)' },
  { title: 'R&B Velvet', sub: 'SZA, Usher, Summer Walker, Daniel Caesar', q: 'SZA Usher R&B', grad: 'linear-gradient(135deg,#db2777,#be123c)' },
  { title: 'Gospel & Praise', sub: 'Maverick City, CeCe Winans, Sinach, Joe Mettle', q: 'Maverick City Sinach Gospel', grad: 'linear-gradient(135deg,#b45309,#f59e0b)' },
  { title: 'Hip-Hop Heat', sub: 'Kendrick Lamar, J. Cole, Future, Central Cee', q: 'Kendrick Lamar J Cole Hip Hop', grad: 'linear-gradient(135deg,#0284c7,#3b82f6)' },
  { title: 'Reggae & Roots', sub: 'Bob Marley, Chronixx, Koffee, Buju Banton', q: 'Bob Marley Chronixx Reggae', grad: 'linear-gradient(135deg,#0f766e,#14b8a6)' },
  { title: 'Jazz & Piano Focus', sub: 'Miles Davis, Norah Jones, Ludovico Einaudi', q: 'Miles Davis Norah Jones Jazz', grad: 'linear-gradient(135deg,#334155,#0f172a)' },
];

const HOT_SONGS = [
  { title: 'Last Last', artist: 'Burna Boy' },
  { title: 'Love Me JeJe', artist: 'Tems' },
  { title: 'Water', artist: 'Tyla' },
  { title: 'Calm Down', artist: 'Rema' },
  { title: 'Essence', artist: 'Wizkid' },
  { title: 'Rush', artist: 'Ayra Starr' },
  { title: 'Kwaku the Traveller', artist: 'Black Sherif' },
  { title: 'Terminator', artist: 'King Promise' },
  { title: 'Die With A Smile', artist: 'Lady Gaga & Bruno Mars' },
  { title: 'Snooze', artist: 'SZA' },
  { title: 'Birds of a Feather', artist: 'Billie Eilish' },
  { title: 'Espresso', artist: 'Sabrina Carpenter' },
  { title: 'Blinding Lights', artist: 'The Weeknd' },
  { title: 'Three Little Birds', artist: 'Bob Marley & The Wailers' },
  { title: 'Way Maker', artist: 'Sinach' },
  { title: 'Goodness of God', artist: 'CeCe Winans' },
  { title: 'Lonely At The Top', artist: 'Asake' },
  { title: 'Unavailable', artist: 'Davido' },
];

const POPULAR_PODCASTS = [
  'The Diary Of A CEO',
  'Huberman Lab',
  'NPR News Now',
  'How I Built This',
  'TED Talks Daily',
  'SmartLess',
  'Freakonomics Radio',
  'Acquired',
];

const HOT_PLAYLISTS = [
  { title: 'Highlife & Ghana Classics', sub: 'Sarkodie, King Promise, Black Sherif, Stonebwoy', q: 'King Promise Sarkodie Stonebwoy' },
  { title: 'Naija Street Anthems', sub: 'Asake, Burna Boy, Davido, Omah Lay', q: 'Asake Davido Omah Lay' },
  { title: '90s & 2000s R&B Gold', sub: 'Usher, Alicia Keys, Boyz II Men, Whitney Houston', q: 'Usher Alicia Keys 90s R&B' },
  { title: 'Motown & Classic Soul', sub: 'Stevie Wonder, Marvin Gaye, Aretha Franklin', q: 'Stevie Wonder Marvin Gaye' },
  { title: 'Sunday Worship Live', sub: 'Kirk Franklin, Nathaniel Bassey, Tasha Cobbs', q: 'Kirk Franklin Nathaniel Bassey' },
  { title: 'Latin & Afro-Carib Vibes', sub: 'Bad Bunny, Karol G, Sean Paul, Shenseea', q: 'Bad Bunny Sean Paul' },
  { title: 'Deep Work Piano & Lo-Fi', sub: 'Ludovico Einaudi, Yiruma, Lofi Beats', q: 'Ludovico Einaudi Yiruma Piano' },
  { title: 'Arena Rock Classics', sub: 'Coldplay, Queen, Fleetwood Mac, Imagine Dragons', q: 'Coldplay Queen Fleetwood Mac' },
];

const HOT_ALBUMS = [
  { title: 'African Giant', artist: 'Burna Boy' },
  { title: 'Born in the Wild', artist: 'Tems' },
  { title: 'Made in Lagos', artist: 'Wizkid' },
  { title: 'SOS', artist: 'SZA' },
  { title: 'TYLA', artist: 'Tyla' },
  { title: 'Work of Art', artist: 'Asake' },
  { title: 'The Villain I Never Was', artist: 'Black Sherif' },
  { title: 'Legend', artist: 'Bob Marley & The Wailers' },
  { title: 'Thriller', artist: 'Michael Jackson' },
  { title: 'Songs in the Key of Life', artist: 'Stevie Wonder' },
  { title: 'Kind of Blue', artist: 'Miles Davis' },
  { title: '24K Magic', artist: 'Bruno Mars' },
];

function itunesJsonp(params: Record<string, string>): Promise<any[]> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve([]);
      return;
    }
    const cbName = `_vlMusicCb_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const qs = Object.entries({ ...params, callback: cbName })
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    const script = document.createElement('script');
    let settled = false;
    const cleanup = () => {
      try {
        delete (window as any)[cbName];
      } catch {
        (window as any)[cbName] = undefined;
      }
      if (script.parentNode) script.parentNode.removeChild(script);
    };
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        resolve([]);
      }
    }, 5000);
    (window as any)[cbName] = (data: any) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve(Array.isArray(data?.results) ? data.results : []);
      }
    };
    script.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve([]);
      }
    };
    script.src = `https://itunes.apple.com/search?${qs}`;
    document.head.appendChild(script);
  });
}

export default function VibeLoopMusicPage() {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<AudioCard[]>([]);
  const [artists, setArtists] = useState<AudioCard[]>(() =>
    HOT_ARTISTS.map((a, i) => ({ id: `art_${i}`, title: a, subtitle: 'Artist' }))
  );
  const [songs, setSongs] = useState<AudioCard[]>(() =>
    HOT_SONGS.map((s, i) => ({ id: `sng_${i}`, title: s.title, subtitle: s.artist }))
  );
  const [podcasts, setPodcasts] = useState<AudioCard[]>(() =>
    POPULAR_PODCASTS.map((p, i) => ({ id: `pod_${i}`, title: p, subtitle: 'Podcast Show' }))
  );
  const [albums, setAlbums] = useState<AudioCard[]>(() =>
    HOT_ALBUMS.map((a, i) => ({ id: `alb_${i}`, title: a.title, subtitle: a.artist }))
  );
  const [nowPlaying, setNowPlaying] = useState<AudioCard | null>(null);
  const [adSpotActive, setAdSpotActive] = useState<any | null>(null);
  const [dealRotation, setDealRotation] = useState(0);
  const songsPlayedCountRef = useRef(0);
  const pendingCardRef = useRef<AudioCard | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const adVideoRef = useRef<HTMLVideoElement | null>(null);
  const adTagAudioRef = useRef<HTMLAudioElement | null>(null);

  const universalPool = useUniversalPlatformAdPool();
  const commercialDeals = useMemo(() => {
    const ext = universalPool.filter((c) => c.pillar !== 'music_books');
    if (ext.length > 0) {
      return ext.map((item) => ({
        id: item.id,
        videoUrl: item.videoUrl,
        coverUrl: item.coverUrl,
        productId: item.linkedProduct.id,
        title: item.linkedProduct.title,
        priceUsd: item.linkedProduct.priceUsd,
        imageUrl: item.linkedProduct.imageUrl || item.coverUrl,
        linkedProduct: item.linkedProduct,
      }));
    }
    return [...OMNI_WAVE2_VIDEOS, ...OMNI_WAVE3_VIDEOS].map((wv) => ({
      id: wv.id,
      videoUrl: wv.videoUrl,
      coverUrl: wv.coverUrl,
      productId: wv.productId,
      title: wv.title,
      priceUsd: wv.priceUsd,
      imageUrl: wv.productImageUrl || wv.coverUrl,
      linkedProduct: {
        id: wv.productId,
        title: wv.title,
        priceUsd: wv.priceUsd,
        imageUrl: wv.productImageUrl || wv.coverUrl,
        brand: wv.brand || 'Sphera Bazaar',
        adPillar: 'bazaar' as const,
      },
    }));
  }, [universalPool]);

  const topSpotlights = useMemo(
    () =>
      pickBalancedContextualAdTrio({
        pool: universalPool.filter((c) => c.pillar !== 'music_books'),
        contextText: 'music audio studio dinner organic',
        stepOffset: dealRotation * 3,
      }),
    [universalPool, dealRotation]
  );

  const activeCompanionDeal = commercialDeals[dealRotation % Math.max(1, commercialDeals.length)];

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      const [artHits, sngHits, podHits, albHits] = await Promise.all([
        Promise.all(HOT_ARTISTS.map((name) => itunesJsonp({ term: name, media: 'music', entity: 'song', limit: '1' }).then((r) => r[0] || null))),
        Promise.all(HOT_SONGS.map((s) => itunesJsonp({ term: `${s.title} ${s.artist}`, media: 'music', entity: 'song', limit: '1' }).then((r) => r[0] || null))),
        Promise.all(POPULAR_PODCASTS.map((name) => itunesJsonp({ term: name, media: 'podcast', limit: '1' }).then((r) => r[0] || null))),
        Promise.all(HOT_ALBUMS.map((a) => itunesJsonp({ term: `${a.title} ${a.artist}`, media: 'music', entity: 'album', limit: '1' }).then((r) => r[0] || null))),
      ]);
      if (cancelled) return;
      setArtists(
        HOT_ARTISTS.map((name, i) => {
          const h = artHits[i];
          return {
            id: `art_${i}`,
            title: name,
            subtitle: h?.trackName || 'Top Artist',
            artwork: h?.artworkUrl100 ? h.artworkUrl100.replace('100x100', '300x300') : '',
            previewUrl: h?.previewUrl || '',
          };
        })
      );
      setSongs(
        HOT_SONGS.map((s, i) => {
          const h = sngHits[i];
          return {
            id: `sng_${i}`,
            title: s.title,
            subtitle: s.artist,
            artwork: h?.artworkUrl100 ? h.artworkUrl100.replace('100x100', '200x200') : '',
            previewUrl: h?.previewUrl || '',
          };
        })
      );
      setPodcasts(
        POPULAR_PODCASTS.map((name, i) => {
          const h = podHits[i];
          return {
            id: `pod_${i}`,
            title: h?.collectionName || name,
            subtitle: h?.artistName || 'Podcast Show',
            artwork: h?.artworkUrl100 ? h.artworkUrl100.replace('100x100', '300x300') : '',
          };
        })
      );
      setAlbums(
        HOT_ALBUMS.map((a, i) => {
          const h = albHits[i];
          return {
            id: `alb_${i}`,
            title: a.title,
            subtitle: a.artist,
            artwork: h?.artworkUrl100 ? h.artworkUrl100.replace('100x100', '300x300') : '',
            searchQuery: `${a.title} ${a.artist}`,
          };
        })
      );
    }
    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const finishMusicPageAd = () => {
    setAdSpotActive(null);
    songsPlayedCountRef.current = 1;
    const nextCard = pendingCardRef.current;
    pendingCardRef.current = null;
    if (nextCard) {
      setNowPlaying(nextCard);
      setTimeout(() => {
        if (audioRef.current && nextCard.previewUrl) {
          audioRef.current.src = nextCard.previewUrl;
          audioRef.current.play().catch(() => {});
        }
      }, 45);
    }
  };

  const playCard = (card: AudioCard) => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const cfg = loadSmartAdConfig();
    if (
      cfg.subscriptionPlan !== 'premium' &&
      (songsPlayedCountRef.current === 0 || songsPlayedCountRef.current >= 3) &&
      commercialDeals.length > 0
    ) {
      if (audioRef.current) audioRef.current.pause();
      pendingCardRef.current = card;
      const picked = commercialDeals[dealRotation % commercialDeals.length];
      setDealRotation((d) => d + 1);
      recordSmartAdEvent('impression', {
        kind: songsPlayedCountRef.current === 0 ? 'preroll' : 'midroll',
        cfg,
      });
      songsPlayedCountRef.current = 1;
      setAdSpotActive(picked);
      if (!picked.videoUrl) {
        window.setTimeout(() => {
          if (adTagAudioRef.current) {
            adTagAudioRef.current.currentTime = 0;
            adTagAudioRef.current.play().catch(() => {});
          }
        }, 7000);
      }
      return;
    }
    songsPlayedCountRef.current += 1;
    setNowPlaying(card);
    setTimeout(() => {
      if (audioRef.current && card.previewUrl) {
        audioRef.current.src = card.previewUrl;
        audioRef.current.play().catch(() => {});
      }
    }, 30);
  };

  const runSearch = async (termOverride?: string) => {
    const q = (termOverride ?? query).trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    setQuery(q);
    setSearching(true);
    const hits = await itunesJsonp({ term: q, media: 'music', entity: 'song', limit: '36' });
    setSearchResults(
      hits.map((h, i) => ({
        id: `sr_${i}_${h.trackId || i}`,
        title: h.trackName || h.collectionName || 'Track',
        subtitle: h.artistName || 'Artist',
        artwork: h.artworkUrl100 ? h.artworkUrl100.replace('100x100', '300x300') : '',
        previewUrl: h.previewUrl || '',
      }))
    );
    setSearching(false);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0b0d10', color: '#f4f4f5', paddingBottom: nowPlaying ? 92 : 36 }}>
      <div style={{ maxWidth: 1380, margin: '0 auto', padding: '18px 20px', display: 'grid', gridTemplateColumns: '210px 1fr', gap: 22 }}>
        <aside>
          <AppNav active="music" />
        </aside>
        <main style={{ minWidth: 0 }}>
          <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingBottom: 16, borderBottom: '1px solid rgba(255,255,255,.10)', marginBottom: 22 }}>
            <div>
              <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
                VibeLoop <span style={{ color: '#22d3ee' }}>Sound</span>
              </h1>
              <div style={{ fontSize: 12.5, color: '#a1a1aa', marginTop: 2 }}>
                Hot Artists, Seasonal Hits, Playlists, Podcasts &amp; Albums — Synced with Bazaar
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') runSearch();
                }}
                placeholder="Search songs, artists, albums..."
                style={{ background: '#181b24', border: '1px solid rgba(255,255,255,.16)', color: '#fff', borderRadius: 999, padding: '8px 14px', fontSize: 13, width: 240 }}
              />
              <button
                type="button"
                onClick={() => runSearch()}
                style={{ background: '#22d3ee', color: '#0b0d10', border: 'none', borderRadius: 999, padding: '8px 16px', fontSize: 12.5, fontWeight: 800, cursor: 'pointer' }}
              >
                {searching ? 'Searching...' : 'Search'}
              </button>
              <Link
                href="/podcasts"
                style={{ background: '#181b24', border: '1px solid rgba(255,255,255,.16)', color: '#fff', borderRadius: 999, padding: '8px 14px', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
              >
                Podcast Studio ↗
              </Link>
              <Link
                href="/live"
                style={{ background: '#181b24', border: '1px solid rgba(255,255,255,.16)', color: '#fff', borderRadius: 999, padding: '8px 14px', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
              >
                LIVE Gaming ↗
              </Link>
              <a
                href="https://bazaar-standalone.vercel.app/#holiday"
                target="_blank"
                rel="noopener noreferrer"
                style={{ background: '#8c2332', color: '#fff', borderRadius: 999, padding: '8px 14px', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
              >
                Bazaar Winter Edit ↗
              </a>
              <a
                href="https://bazaar-standalone.vercel.app/#gaming"
                target="_blank"
                rel="noopener noreferrer"
                style={{ background: '#1e3a2f', color: '#fff', borderRadius: 999, padding: '8px 14px', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
              >
                Bazaar Gaming ↗
              </a>
            </div>
          </header>

          {topSpotlights.length > 0 && (
            <section
              data-vl-music-page-spotlights="true"
              style={{
                marginBottom: 22,
                padding: '12px 14px',
                borderRadius: 14,
                background: '#121623',
                border: '1px solid rgba(52, 211, 153, 0.4)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 }}>
                <span style={{ fontSize: 11, fontWeight: 900, color: '#6EE7B7', letterSpacing: '0.03em' }}>
                  🛍️ FEATURED ON VIBELOOP · SPHERA BAZAAR &amp; BAZAAR EAT
                </span>
                <button
                  type="button"
                  onClick={() => setDealRotation((d) => d + 1)}
                  style={{
                    padding: '3px 10px',
                    borderRadius: 999,
                    border: '1px solid #2E3A59',
                    background: '#192136',
                    color: '#CBD5E1',
                    fontSize: 10.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ↻ Next 3
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                {topSpotlights.map((item) => {
                  const lp = item.linkedProduct;
                  const pillar = resolveAdPillar(lp);
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        recordSmartAdEvent('click');
                        routeUniversalAdDestination(lp, {
                          onOpenBazaarProduct: (p) => {
                            window.location.href = `https://bazaar-standalone.vercel.app/p/${encodeURIComponent(String(p.id || ''))}?utm_source=vibeloop_music`;
                          },
                        });
                      }}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 11,
                        background: '#0A0E19',
                        border: pillar === 'bazaar_eat' ? '1px solid rgba(249,115,22,0.45)' : '1px solid rgba(52,211,153,0.35)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        cursor: 'pointer',
                      }}
                    >
                      {item.videoUrl ? (
                        <video
                          src={item.videoUrl}
                          poster={item.coverUrl || lp.imageUrl || undefined}
                          autoPlay
                          loop
                          muted
                          playsInline
                          preload="metadata"
                          onCanPlay={(e) => {
                            e.currentTarget.muted = true;
                            e.currentTarget.play().catch(() => {});
                          }}
                          style={{
                            width: 82,
                            height: 48,
                            borderRadius: 8,
                            objectFit: 'cover',
                            background: '#050814',
                            border: '1px solid rgba(52,211,153,0.45)',
                            flexShrink: 0,
                            display: 'block',
                          }}
                        />
                      ) : null}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 9.5, fontWeight: 900, color: '#94A3B8' }}>{resolveAdPillarBadge(lp)}</div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: '#FFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {lp.title}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 }}>
                          <span style={{ fontSize: 11.5, fontWeight: 900, color: '#34D399' }}>{formatAdPriceLabel(lp)}</span>
                          <span style={{ padding: '2px 8px', borderRadius: 999, background: pillar === 'bazaar_eat' ? '#EA580C' : '#10B981', color: pillar === 'bazaar_eat' ? '#FFF' : '#022C22', fontSize: 10, fontWeight: 900 }}>
                            {formatAdCtaLabel(lp)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {searchResults.length > 0 && (
            <section style={{ marginBottom: 26 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 12 }}>Search Results ({searchResults.length})</h2>
              <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8 }}>
                {searchResults.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => playCard(item)}
                    style={{ minWidth: 150, maxWidth: 150, background: '#151821', border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, padding: 10, cursor: 'pointer' }}
                  >
                    {item.artwork ? <img src={item.artwork} alt="" style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 8 }} /> : null}
                    <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.title}</div>
                    <div style={{ fontSize: 11, color: '#a1a1aa' }}>{item.subtitle}</div>
                    {item.previewUrl && <div style={{ fontSize: 11, color: '#22d3ee', fontWeight: 700, marginTop: 4 }}>▶ Play 30s</div>}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section style={{ marginBottom: 26 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: '#6EE7B7' }}>
                🛍️ VibeLoop &amp; Sphera Bazaar Audio &amp; Creator Deals
              </h2>
              <button
                type="button"
                onClick={() => setDealRotation((d) => d + 3)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(52, 211, 153, 0.5)',
                  background: 'rgba(16, 185, 129, 0.16)',
                  color: '#ECFDF5',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🔄 More Deals
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
              {[0, 1, 2].map((offset) => {
                const deal = commercialDeals[(dealRotation + offset) % commercialDeals.length];
                if (!deal) return null;
                return (
                  <a
                    key={`${deal.id}-${offset}`}
                    href={`https://bazaar-standalone.vercel.app/p/${encodeURIComponent(String(deal.productId || ''))}?utm_source=vibeloop_music`}
                    onClick={() => recordSmartAdEvent('click')}
                    style={{
                      borderRadius: 14,
                      overflow: 'hidden',
                      background: '#111827',
                      border: '1.5px solid rgba(52, 211, 153, 0.65)',
                      textDecoration: 'none',
                      color: '#FFF',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div style={{ position: 'relative', height: 120, background: '#050814' }}>
                      <video
                        src={deal.videoUrl}
                        poster={deal.coverUrl}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          right: 8,
                          top: 8,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: '#090D16',
                          border: '1.5px solid #FACC15',
                          color: '#FEF08A',
                          fontSize: 11.5,
                          fontWeight: 900,
                        }}
                      >
                        ${Number(deal.priceUsd || 29.99).toFixed(2)}
                      </span>
                    </div>
                    <div style={{ padding: '9px 11px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 900, lineHeight: 1.3 }}>{deal.title}</div>
                      <div
                        style={{
                          padding: '6px 9px',
                          borderRadius: 8,
                          background: 'linear-gradient(135deg, #34D399, #10B981)',
                          color: '#022C22',
                          fontSize: 11.5,
                          fontWeight: 900,
                          textAlign: 'center',
                        }}
                      >
                        ⚡ Shop on Sphera Bazaar →
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>

          <section style={{ marginBottom: 26 }}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 12 }}>Hot Artists</h2>
            <div style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 8 }}>
              {artists.map((a) => (
                <div key={a.id} onClick={() => playCard(a)} style={{ minWidth: 120, textAlign: 'center', cursor: 'pointer' }}>
                  {a.artwork ? (
                    <img src={a.artwork} alt="" style={{ width: 108, height: 108, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,255,255,.15)' }} />
                  ) : (
                    <div style={{ width: 108, height: 108, borderRadius: '50%', background: 'linear-gradient(135deg,#6d28d9,#0891b2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, margin: '0 auto' }}>🎤</div>
                  )}
                  <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 8 }}>{a.title}</div>
                </div>
              ))}
            </div>
          </section>

          <section style={{ marginBottom: 26 }}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 12 }}>New Release Playlists</h2>
            <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8 }}>
              {NEW_RELEASE_PLAYLISTS.map((pl) => (
                <div
                  key={pl.title}
                  onClick={() => runSearch(pl.q)}
                  style={{ minWidth: 158, background: '#151821', border: '1px solid rgba(255,255,255,.08)', borderRadius: 12, padding: 10, cursor: 'pointer' }}
                >
                  <div style={{ height: 132, borderRadius: 8, background: pl.grad, display: 'flex', alignItems: 'flex-end', padding: 10, fontWeight: 900, fontSize: 16 }}>{pl.title}</div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 8 }}>{pl.title}</div>
                  <div style={{ fontSize: 11, color: '#a1a1aa' }}>{pl.sub}</div>
                </div>
              ))}
            </div>
          </section>

          <section style={{ marginBottom: 26 }}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 12 }}>Hot Songs</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 10 }}>
              {songs.map((s) => (
                <div
                  key={s.id}
                  onClick={() => playCard(s)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#151821', border: '1px solid rgba(255,255,255,.08)', borderRadius: 10, padding: '8px 10px', cursor: 'pointer' }}
                >
                  {s.artwork ? <img src={s.artwork} alt="" style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'cover' }} /> : <div style={{ width: 44, height: 44, borderRadius: 6, background: '#262626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🎵</div>}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title}</div>
                    <div style={{ fontSize: 11, color: '#a1a1aa' }}>{s.subtitle}</div>
                  </div>
                  <span style={{ color: '#22d3ee', fontWeight: 800 }}>▶</span>
                </div>
              ))}
            </div>
          </section>

          <section style={{ marginBottom: 26 }}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 12 }}>Most Popular Podcasts</h2>
            <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8 }}>
              {podcasts.map((pod) => (
                <Link
                  key={pod.id}
                  href="/podcasts"
                  style={{ minWidth: 152, maxWidth: 152, background: '#151821', border: '1px solid rgba(255,255,255,.08)', borderRadius: 12, padding: 10, textDecoration: 'none', color: '#fff' }}
                >
                  {pod.artwork ? <img src={pod.artwork} alt="" style={{ width: '100%', height: 132, objectFit: 'cover', borderRadius: 8 }} /> : <div style={{ height: 132, borderRadius: 8, background: '#1e293b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34 }}>🎙️</div>}
                  <div style={{ fontSize: 12, fontWeight: 700, marginTop: 8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{pod.title}</div>
                  <div style={{ fontSize: 11, color: '#a1a1aa' }}>Open Podcast Studio ↗</div>
                </Link>
              ))}
            </div>
          </section>

          <section style={{ marginBottom: 26 }}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 12 }}>Hot Playlists</h2>
            <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8 }}>
              {HOT_PLAYLISTS.map((pl) => (
                <div
                  key={pl.title}
                  onClick={() => runSearch(pl.q)}
                  style={{ minWidth: 158, background: '#151821', border: '1px solid rgba(255,255,255,.08)', borderRadius: 12, padding: 10, cursor: 'pointer' }}
                >
                  <div style={{ height: 132, borderRadius: 8, background: 'linear-gradient(135deg,#991b1b,#be123c)', display: 'flex', alignItems: 'flex-end', padding: 10, fontWeight: 900, fontSize: 15 }}>{pl.title}</div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 8 }}>{pl.title}</div>
                  <div style={{ fontSize: 11, color: '#a1a1aa' }}>{pl.sub}</div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 12 }}>Hot Albums</h2>
            <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8 }}>
              {albums.map((al) => (
                <div
                  key={al.id}
                  onClick={() => runSearch(al.searchQuery || al.title)}
                  style={{ minWidth: 152, maxWidth: 152, background: '#151821', border: '1px solid rgba(255,255,255,.08)', borderRadius: 12, padding: 10, cursor: 'pointer' }}
                >
                  {al.artwork ? <img src={al.artwork} alt="" style={{ width: '100%', height: 132, objectFit: 'cover', borderRadius: 8 }} /> : <div style={{ height: 132, borderRadius: 8, background: '#262626', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34 }}>💿</div>}
                  <div style={{ fontSize: 12, fontWeight: 700, marginTop: 8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{al.title}</div>
                  <div style={{ fontSize: 11, color: '#a1a1aa' }}>{al.subtitle}</div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>

      {adSpotActive && (
        <div
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 60,
            background: '#0B1222',
            borderTop: '2px solid #FACC15',
            padding: '12px 22px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <audio
            ref={adTagAudioRef}
            src={VIBELOOP_SPHERA_TAG_AUDIO_URL}
            preload="auto"
            onEnded={finishMusicPageAd}
          />
          {adSpotActive.videoUrl ? (
            <video
              ref={adVideoRef}
              src={adSpotActive.videoUrl}
              autoPlay
              playsInline
              onEnded={() => {
                if (adTagAudioRef.current) {
                  adTagAudioRef.current.currentTime = 0;
                  adTagAudioRef.current.play().catch(() => finishMusicPageAd());
                } else {
                  finishMusicPageAd();
                }
              }}
              onError={finishMusicPageAd}
              style={{ width: 170, height: 96, borderRadius: 10, objectFit: 'cover', background: '#000' }}
            />
          ) : (
            <img
              src={adSpotActive.imageUrl || adSpotActive.coverUrl}
              alt={adSpotActive.title}
              style={{ width: 96, height: 96, borderRadius: 10, objectFit: 'contain', background: '#FFF', padding: 4 }}
            />
          )}
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontSize: 10.5, fontWeight: 900, color: '#6EE7B7' }}>
              📺 VIBELOOP RADIO SPONSOR · NEXT TRACK STARTS AUTOMATICALLY
            </div>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#FFF', marginTop: 2 }}>
              {adSpotActive.title} ·{' '}
              <span style={{ color: '#FDE047' }}>${Number(adSpotActive.priceUsd || 29.99).toFixed(2)}</span>
            </div>
          </div>
          <a
            href={`https://bazaar-standalone.vercel.app/p/${encodeURIComponent(String(adSpotActive.productId || ''))}?utm_source=vibeloop_music_ad`}
            onClick={() => recordSmartAdEvent('click')}
            style={{
              padding: '9px 16px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #34D399, #10B981)',
              color: '#022C22',
              fontSize: 12.5,
              fontWeight: 900,
              textDecoration: 'none',
            }}
          >
            ⚡ Get on VibeLoop &amp; Sphera Bazaar →
          </a>
        </div>
      )}

      {nowPlaying && !adSpotActive && (
        <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50, background: '#111318', borderTop: '1px solid rgba(255,255,255,.14)', padding: '10px 22px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          {nowPlaying.artwork && <img src={nowPlaying.artwork} alt="" style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover' }} />}
          <div style={{ flex: 1, minWidth: 140 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{nowPlaying.title}</div>
            <div style={{ fontSize: 11, color: '#a1a1aa' }}>{nowPlaying.subtitle}</div>
          </div>
          {activeCompanionDeal && (
            <a
              href={`https://bazaar-standalone.vercel.app/p/${encodeURIComponent(String(activeCompanionDeal.productId || ''))}?utm_source=vibeloop_music_bar`}
              onClick={() => recordSmartAdEvent('click')}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                border: '1px solid rgba(52, 211, 153, 0.65)',
                background: 'rgba(6, 78, 59, 0.65)',
                color: '#FFF',
                fontSize: 11.5,
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              🛍️ {activeCompanionDeal.title.slice(0, 26)} · ${Number(activeCompanionDeal.priceUsd || 29.99).toFixed(2)} →
            </a>
          )}
          <audio ref={audioRef} controls style={{ height: 34, maxWidth: 320 }} />
          <button
            type="button"
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.src = '';
              }
              setNowPlaying(null);
            }}
            style={{ background: 'rgba(255,255,255,.14)', color: '#fff', border: 'none', borderRadius: '50%', width: 28, height: 28, cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
