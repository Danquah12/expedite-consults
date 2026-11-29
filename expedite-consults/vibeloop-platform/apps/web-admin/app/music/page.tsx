'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AppNav from '../components/AppNav';

interface AudioCard {
  id: string;
  title: string;
  subtitle: string;
  artwork?: string;
  previewUrl?: string;
  searchQuery?: string;
}

const HOT_ARTISTS = [
  'Taylor Swift',
  'Morgan Wallen',
  'Ariana Grande',
  'Mariah Carey',
  'Olivia Rodrigo',
  'Drake',
  'Kelly Clarkson',
  'Ella Langley',
  'Burna Boy',
  'Michael Bublé',
];

const NEW_RELEASE_PLAYLISTS = [
  { title: 'All Hits', sub: 'Ella Langley, Justice & more', q: 'Top Pop Hits 2026', grad: 'linear-gradient(135deg,#84cc16,#16a34a)' },
  { title: 'Afro Rotation', sub: 'BNXN, Burna Boy, Tems & more', q: 'Burna Boy Afrobeats', grad: 'linear-gradient(135deg,#6d28d9,#ec4899)' },
  { title: 'Country Heat', sub: 'Megan Moroney, Morgan Wallen', q: 'Morgan Wallen Country', grad: 'linear-gradient(135deg,#b45309,#f59e0b)' },
  { title: 'Alternative Hits', sub: 'Tame Impala, Justice & more', q: 'Tame Impala Alternative', grad: 'linear-gradient(135deg,#0284c7,#3b82f6)' },
  { title: 'Pop Culture', sub: 'Taylor Swift, Ariana Grande', q: 'Ariana Grande Pop', grad: 'linear-gradient(135deg,#db2777,#be123c)' },
  { title: 'Acoustic Chill', sub: 'Taylor Swift, Miley Cyrus', q: 'Acoustic Chill Indie', grad: 'linear-gradient(135deg,#0f766e,#14b8a6)' },
  { title: 'Rock Arena', sub: 'Modern & Classic Rock', q: 'Rock Arena Hits', grad: 'linear-gradient(135deg,#334155,#0f172a)' },
];

const HOT_SONGS = [
  { title: 'Last Christmas', artist: 'Wham!' },
  { title: 'Sleigh Ride', artist: 'The Ronettes' },
  { title: 'The Christmas Song', artist: 'Nat King Cole' },
  { title: 'Santa Tell Me', artist: 'Ariana Grande' },
  { title: 'Feliz Navidad', artist: 'José Feliciano' },
  { title: 'Jingle Bell Rock', artist: 'Bobby Helms' },
  { title: 'All I Want for Christmas Is You', artist: 'Mariah Carey' },
  { title: "Rockin' Around the Christmas Tree", artist: 'Brenda Lee' },
  { title: 'Underneath the Tree', artist: 'Kelly Clarkson' },
];

const POPULAR_PODCASTS = [
  'MrBallen Podcast',
  'NPR News Now',
  'Morbid',
  'Dateline NBC',
  'SmartLess',
  "Wait Wait... Don't Tell Me!",
  'Crime Junkie',
  '48 Hours',
];

const HOT_PLAYLISTS = [
  { title: 'Greatest Christmas Songs', sub: 'Mariah Carey, Wham!, Nat King Cole', q: 'Christmas Classics' },
  { title: 'Christmas Classics', sub: 'Dean Martin, Bobby Helms', q: 'Dean Martin Christmas' },
  { title: 'Country Heat Holiday', sub: 'Megan Moroney, Morgan Wallen', q: 'Country Christmas' },
  { title: 'Merry Mix', sub: 'Mariah Carey, Brenda Lee', q: 'Merry Christmas Mix' },
  { title: 'Holiday Pop', sub: 'Olivia Rodrigo, Ariana Grande', q: 'Ariana Grande Santa Tell Me' },
  { title: "Mellow '70s Gold", sub: 'Bee Gees, Classic Soft Rock', q: 'Bee Gees 70s' },
  { title: 'Christmas Piano', sub: 'Holiday Solo Piano', q: 'Christmas Piano Instrumental' },
];

const HOT_ALBUMS = [
  { title: 'The Christmas Song', artist: 'Nat King Cole' },
  { title: 'A Christmas Gift For You', artist: 'The Ronettes' },
  { title: 'The Andy Williams Christmas Album', artist: 'Andy Williams' },
  { title: 'Christmas', artist: 'Michael Bublé' },
  { title: 'Rudolph The Red-Nosed Reindeer', artist: 'Gene Autry' },
  { title: 'Dandelion', artist: 'Ella Langley' },
  { title: 'A Charlie Brown Christmas', artist: 'Vince Guaraldi Trio' },
  { title: 'Merry Christmas', artist: 'Mariah Carey' },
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
  const audioRef = useRef<HTMLAudioElement | null>(null);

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

  const playCard = (card: AudioCard) => {
    setNowPlaying(card);
    if (audioRef.current && card.previewUrl) {
      audioRef.current.src = card.previewUrl;
      audioRef.current.play().catch(() => {});
    }
  };

  const runSearch = async (termOverride?: string) => {
    const q = (termOverride ?? query).trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    setQuery(q);
    setSearching(true);
    const hits = await itunesJsonp({ term: q, media: 'music', entity: 'song', limit: '12' });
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

      {nowPlaying && (
        <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50, background: '#111318', borderTop: '1px solid rgba(255,255,255,.14)', padding: '10px 22px', display: 'flex', alignItems: 'center', gap: 14 }}>
          {nowPlaying.artwork && <img src={nowPlaying.artwork} alt="" style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover' }} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{nowPlaying.title}</div>
            <div style={{ fontSize: 11, color: '#a1a1aa' }}>{nowPlaying.subtitle}</div>
          </div>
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
