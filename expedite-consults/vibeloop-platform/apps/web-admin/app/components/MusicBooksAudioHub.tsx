'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { VlViewMode } from './VibeLoopWorkspace';
import {
  BOOK_CATEGORIES,
  CURATED_BOOKS_LIBRARY,
  EXPANDED_AUDIOBOOK_GENRES,
  EXPANDED_MUSIC_GENRES,
  FULL_LENGTH_FEATURED_TRACKS,
  type CuratedBookItem,
  type CuratedTrackItem,
} from '@/lib/music-books-catalog';

const FALLBACK_BOOK_COVER =
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80';
const FALLBACK_TRACK_ART =
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80';

export function MusicBooksAudioHub({
  onNotify,
  onSelectView,
}: {
  onNotify: (msg: string) => void;
  onSelectView: (v: VlViewMode) => void;
}) {
  const [tab, setTab] = useState<'music' | 'audiobooks' | 'books' | 'podcasts'>('music');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Music state
  const [activeMusicGenreId, setActiveMusicGenreId] = useState<string>(EXPANDED_MUSIC_GENRES[0].id);
  const [tracks, setTracks] = useState<CuratedTrackItem[]>(FULL_LENGTH_FEATURED_TRACKS);
  const [includeFullLengthTop, setIncludeFullLengthTop] = useState<boolean>(true);
  const [musicLoading, setMusicLoading] = useState<boolean>(false);

  // Audiobooks state
  const [activeAudiobookGenreId, setActiveAudiobookGenreId] = useState<string>(
    EXPANDED_AUDIOBOOK_GENRES[0].id
  );
  const [audiobooks, setAudiobooks] = useState<CuratedTrackItem[]>([]);
  const [audiobookLoading, setAudiobookLoading] = useState<boolean>(false);

  // Books state (65 curated books instant on load + live OpenLibrary/Gutenberg expansion!)
  const [activeBookCategory, setActiveBookCategory] = useState<string>('all');
  const [liveBooks, setLiveBooks] = useState<CuratedBookItem[]>([]);
  const [booksLoading, setBooksLoading] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<number>(15);

  // Podcasts state
  const [podcasts, setPodcasts] = useState<any[]>([]);

  // Persistent Now-Playing Audio/Video Deck + Continuous Radio Queue
  const [nowPlaying, setNowPlaying] = useState<(CuratedTrackItem & { isVideo?: boolean }) | null>(
    null
  );
  const [activeQueue, setActiveQueue] = useState<CuratedTrackItem[]>([]);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true);
  const [readingBook, setReadingBook] = useState<CuratedBookItem | null>(null);
  const [speakingAloud, setSpeakingAloud] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const readingPanelRef = useRef<HTMLDivElement | null>(null);

  const fetchMusicBySeeds = useCallback(async (seeds: string[], prependFullTracks: boolean) => {
    setMusicLoading(true);
    try {
      const qs =
        seeds.length > 1
          ? `kind=song&queries=${encodeURIComponent(seeds.join('|'))}`
          : `kind=song&q=${encodeURIComponent(seeds[0] || 'Afrobeats Top Hits')}`;
      const res = await fetch(`/api/v1/audio-catalog?${qs}`);
      const data = await res.json();
      const fetched: CuratedTrackItem[] = Array.isArray(data?.items) ? data.items : [];
      setTracks(prependFullTracks ? [...FULL_LENGTH_FEATURED_TRACKS, ...fetched] : fetched);
    } catch {
      if (prependFullTracks) setTracks(FULL_LENGTH_FEATURED_TRACKS);
    } finally {
      setMusicLoading(false);
    }
  }, []);

  const fetchAudiobooksBySeeds = useCallback(async (seeds: string[]) => {
    setAudiobookLoading(true);
    try {
      const qs =
        seeds.length > 1
          ? `kind=audiobook&queries=${encodeURIComponent(seeds.join('|'))}`
          : `kind=audiobook&q=${encodeURIComponent(seeds[0] || 'bestseller audiobook')}`;
      const res = await fetch(`/api/v1/audio-catalog?${qs}`);
      const data = await res.json();
      const fetched: CuratedTrackItem[] = Array.isArray(data?.items) ? data.items : [];
      if (fetched.length > 0) setAudiobooks(fetched);
    } catch {
    } finally {
      setAudiobookLoading(false);
    }
  }, []);

  const fetchLiveBooks = useCallback(async (q: string, categoryTag: string) => {
    setBooksLoading(true);
    try {
      const res = await fetch(`/api/v1/audio-catalog?kind=book&q=${encodeURIComponent(q)}`);
      const data = await res.json();
      const items: CuratedBookItem[] = (Array.isArray(data?.items) ? data.items : []).map(
        (b: any, i: number) => ({
          id: String(b.id || `live-bk-${i}`),
          title: String(b.title || 'Classic Book'),
          author: String(b.author || 'Author'),
          category: categoryTag,
          year: b.year ? String(b.year) : undefined,
          cover: String(b.cover || FALLBACK_BOOK_COVER),
          summary: String(b.summary || 'Available in the VibeLoop Reading Room.'),
          readUrl: b.readUrl ? String(b.readUrl) : undefined,
        })
      );
      setLiveBooks(items);
    } catch {
    } finally {
      setBooksLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMusicBySeeds(EXPANDED_MUSIC_GENRES[0].queries, true);
    fetchAudiobooksBySeeds(EXPANDED_AUDIOBOOK_GENRES[0].queries);
    fetchLiveBooks('bestseller classic philosophy adventure mystery', 'all');

    fetch('/api/v1/podcasts', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        const list = Array.isArray(d?.podcasts)
          ? d.podcasts
          : Array.isArray(d?.episodes)
            ? d.episodes
            : [];
        setPodcasts(list);
      })
      .catch(() => {});

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [fetchMusicBySeeds, fetchAudiobooksBySeeds, fetchLiveBooks]);

  const displayedBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseCurated =
      activeBookCategory === 'all'
        ? CURATED_BOOKS_LIBRARY
        : CURATED_BOOKS_LIBRARY.filter((b) => b.category === activeBookCategory);

    const filteredCurated = q
      ? CURATED_BOOKS_LIBRARY.filter((b) =>
          `${b.title} ${b.author} ${b.summary}`.toLowerCase().includes(q)
        )
      : baseCurated;

    const seen = new Set(
      filteredCurated.map((b) => b.title.toLowerCase().replace(/[^a-z0-9]+/g, ''))
    );
    const extras: CuratedBookItem[] = [];
    for (const lb of liveBooks) {
      const norm = lb.title.toLowerCase().replace(/[^a-z0-9]+/g, '');
      if (!seen.has(norm)) {
        seen.add(norm);
        extras.push(lb);
      }
    }
    return [...filteredCurated, ...extras];
  }, [activeBookCategory, liveBooks, searchQuery]);

  const playTrackFromQueue = useCallback(
    (item: CuratedTrackItem, queueList: CuratedTrackItem[]) => {
      setActiveQueue(queueList);
      setNowPlaying(item);
      setIsPlayingAudio(true);
      setTimeout(() => {
        audioRef.current?.play().catch(() => {});
      }, 40);
    },
    []
  );

  const stepQueue = useCallback(
    (delta: 1 | -1) => {
      if (!nowPlaying || activeQueue.length < 2) return;
      const idx = activeQueue.findIndex((t) => t.id === nowPlaying.id);
      const nextIdx = idx >= 0 ? (idx + delta + activeQueue.length) % activeQueue.length : 0;
      const nextTrack = activeQueue[nextIdx];
      if (nextTrack) {
        setNowPlaying(nextTrack);
        setIsPlayingAudio(true);
        setTimeout(() => {
          audioRef.current?.play().catch(() => {});
        }, 50);
      }
    },
    [nowPlaying, activeQueue]
  );

  const handleSearch = () => {
    const q = searchQuery.trim();
    if (!q) return;
    if (tab === 'music') {
      setActiveMusicGenreId('search');
      setIncludeFullLengthTop(false);
      fetchMusicBySeeds([q], false);
    } else if (tab === 'audiobooks') {
      setActiveAudiobookGenreId('search');
      fetchAudiobooksBySeeds([q]);
    } else if (tab === 'books') {
      fetchLiveBooks(q, activeBookCategory);
    }
  };

  const toggleReadAloud = (book: CuratedBookItem) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify('Speech read-aloud is not supported in this browser.');
      return;
    }
    if (speakingAloud) {
      window.speechSynthesis.cancel();
      setSpeakingAloud(false);
      return;
    }
    window.speechSynthesis.cancel();
    const chaptersText = Array.isArray(book.chapters) && book.chapters.length > 0
      ? ` Key takeaways: ${book.chapters.join(' ')}`
      : '';
    const utter = new SpeechSynthesisUtterance(
      `${book.title}, by ${book.author}. ${book.summary}${chaptersText}`
    );
    utter.onend = () => setSpeakingAloud(false);
    setSpeakingAloud(true);
    window.speechSynthesis.speak(utter);
  };

  const openBookReader = (bk: CuratedBookItem) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeakingAloud(false);
    }
    setReadingBook(bk);
    setTimeout(() => {
      readingPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 1420,
        margin: '0 auto',
        padding: '16px 20px 84px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        color: '#F8FAFC',
      }}
    >
      {/* Hero Header */}
      <div
        style={{
          padding: '20px 22px',
          borderRadius: 18,
          background:
            'linear-gradient(135deg, rgba(168, 85, 247, 0.22), rgba(16, 185, 129, 0.16) 55%, rgba(15, 23, 42, 0.96))',
          border: '1px solid rgba(168, 85, 247, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 900,
              letterSpacing: 0.7,
              color: '#D8B4FE',
              textTransform: 'uppercase',
            }}
          >
            18 Music Genres · 10 Audiobook Channels · 100+ Books &amp; Classics
          </div>
          <h1 style={{ margin: '4px 0 0', fontSize: 23, fontWeight: 900, color: '#FFFFFF' }}>
            🎧 Music, Spoken Audiobooks, Books &amp; Podcasts
          </h1>
          <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 4 }}>
            Stream non-stop Afrobeats, Amapiano, Gospel, R&amp;B &amp; global hits, listen to spoken audiobooks, or read 100+ classic &amp; modern books with voice read-aloud.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link
            href="/music"
            style={{
              padding: '8px 13px',
              borderRadius: 10,
              border: '1px solid rgba(168, 85, 247, 0.5)',
              background: 'rgba(168, 85, 247, 0.16)',
              color: '#E9D5FF',
              fontSize: 12,
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            🎵 Full Music Studio ↗
          </Link>
          <Link
            href="/podcasts"
            style={{
              padding: '8px 13px',
              borderRadius: 10,
              border: '1px solid rgba(52, 211, 153, 0.5)',
              background: 'rgba(16, 185, 129, 0.16)',
              color: '#6EE7B7',
              fontSize: 12,
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            🎙️ Podcast Studio ↗
          </Link>
        </div>
      </div>

      {/* Persistent Now-Playing Audio Deck with Prev / Next & Continuous Radio */}
      {nowPlaying && (
        <div
          style={{
            position: 'sticky',
            top: 70,
            zIndex: 25,
            padding: '12px 16px',
            borderRadius: 16,
            background: 'rgba(16, 23, 42, 0.96)',
            backdropFilter: 'blur(12px)',
            border: '1.5px solid #10B981',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.65)',
          }}
        >
          {nowPlaying.artwork && (
            <img
              src={nowPlaying.artwork}
              alt={nowPlaying.title}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_TRACK_ART;
              }}
              style={{ width: 54, height: 54, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
            />
          )}
          <div style={{ minWidth: 170, flex: 1 }}>
            <div style={{ fontSize: 10.5, fontWeight: 900, color: '#6EE7B7' }}>
              ▶ NOW PLAYING {nowPlaying.badge ? `· ${nowPlaying.badge}` : ''}
            </div>
            <div style={{ fontSize: 14, fontWeight: 900, color: '#FFFFFF' }}>{nowPlaying.title}</div>
            <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{nowPlaying.artist}</div>
          </div>

          {!nowPlaying.isVideo && activeQueue.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => stepQueue(-1)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: '1px solid #334155',
                  background: '#0F172A',
                  color: '#F8FAFC',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ⏮ Prev
              </button>
              <button
                type="button"
                onClick={() => stepQueue(1)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: '1px solid #334155',
                  background: '#0F172A',
                  color: '#F8FAFC',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Next ⏭
              </button>
              <button
                type="button"
                onClick={() => setAutoPlayNext((v) => !v)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: autoPlayNext ? '1px solid #34D399' : '1px solid #334155',
                  background: autoPlayNext ? 'rgba(16, 185, 129, 0.18)' : '#0F172A',
                  color: autoPlayNext ? '#6EE7B7' : '#94A3B8',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {autoPlayNext ? '🔁 Continuous: ON' : '🔁 Continuous: OFF'}
              </button>
            </div>
          )}

          {nowPlaying.isVideo ? (
            <video
              key={nowPlaying.previewUrl}
              src={nowPlaying.previewUrl}
              controls
              autoPlay
              playsInline
              style={{ width: '100%', maxHeight: 320, borderRadius: 10, background: '#000' }}
            />
          ) : (
            <audio
              ref={audioRef}
              src={nowPlaying.previewUrl}
              controls
              autoPlay={isPlayingAudio}
              onPlay={() => setIsPlayingAudio(true)}
              onPause={() => setIsPlayingAudio(false)}
              onEnded={() => {
                if (autoPlayNext && activeQueue.length > 1) {
                  stepQueue(1);
                } else {
                  setIsPlayingAudio(false);
                }
              }}
              style={{ flex: 2, minWidth: 240, height: 38 }}
            />
          )}
        </div>
      )}

      {/* Mode Tabs + Search */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'music' as const, label: `🎵 Music & Charts (${tracks.length})` },
            { id: 'audiobooks' as const, label: `🎧 Spoken Audiobooks (${audiobooks.length})` },
            { id: 'books' as const, label: `📚 Books & Classics (${displayedBooks.length})` },
            { id: 'podcasts' as const, label: `🎙️ Podcasts (${podcasts.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                padding: '9px 15px',
                borderRadius: 11,
                border: tab === t.id ? '1.5px solid #C084FC' : '1px solid #26314E',
                background: tab === t.id ? 'rgba(168, 85, 247, 0.22)' : '#121726',
                color: tab === t.id ? '#FFFFFF' : '#94A3B8',
                fontSize: 12.5,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab !== 'podcasts' && (
          <div style={{ display: 'flex', gap: 6, flex: 1, minWidth: 240, maxWidth: 440 }}>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearch();
              }}
              placeholder={
                tab === 'music'
                  ? 'Search any song or artist (Burna Boy, Tyla, SZA, Drake, Gospel)…'
                  : tab === 'audiobooks'
                    ? 'Search audiobooks, authors, biographies, business…'
                    : 'Search 1,000,000+ books, authors, or topics…'
              }
              style={{
                flex: 1,
                padding: '9px 13px',
                borderRadius: 10,
                border: '1px solid #334155',
                background: '#090D18',
                color: '#F8FAFC',
                fontSize: 12.5,
                outline: 'none',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  padding: '9px 11px',
                  borderRadius: 10,
                  border: '1px solid #334155',
                  background: '#141B2D',
                  color: '#CBD5E1',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            )}
            <button
              type="button"
              onClick={handleSearch}
              style={{
                padding: '9px 14px',
                borderRadius: 10,
                border: 'none',
                background: '#A855F7',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              Search
            </button>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* 1. MUSIC TAB (18 GENRES + FULL-LENGTH STUDIO TRACKS + CONTINUOUS) */}
      {/* ================================================================= */}
      {tab === 'music' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* 18-Genre Wrapping Filter Pills + Play All Button */}
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
            {tracks.length > 0 && (
              <button
                type="button"
                onClick={() => playTrackFromQueue(tracks[0], tracks)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 999,
                  border: 'none',
                  background: 'linear-gradient(135deg, #10B981, #059669)',
                  color: '#042F2E',
                  fontSize: 11.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                ▶ Play All ({tracks.length})
              </button>
            )}
            {EXPANDED_MUSIC_GENRES.map((g) => {
              const sel = activeMusicGenreId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setActiveMusicGenreId(g.id);
                    setSearchQuery('');
                    const withFull = g.id === 'afrobeats' || g.id === 'lofi_focus';
                    setIncludeFullLengthTop(withFull);
                    fetchMusicBySeeds(g.queries, withFull);
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: sel ? '1.5px solid #C084FC' : '1px solid #26314E',
                    background: sel ? 'rgba(168, 85, 247, 0.24)' : '#151B2D',
                    color: sel ? '#F3E8FF' : '#CBD5E1',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {g.label}
                </button>
              );
            })}
          </div>

          {musicLoading ? (
            <div style={{ padding: 20, fontSize: 13, color: '#94A3B8' }}>
              Loading chart tracks &amp; studio sessions…
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))',
                gap: 13,
              }}
            >
              {tracks.map((tr) => {
                const active = nowPlaying?.id === tr.id;
                return (
                  <div
                    key={tr.id}
                    onClick={() => playTrackFromQueue(tr, tracks)}
                    style={{
                      padding: 11,
                      borderRadius: 14,
                      background: '#13192B',
                      border: active ? '1.5px solid #10B981' : '1px solid #232E47',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        aspectRatio: '1 / 1',
                        borderRadius: 10,
                        overflow: 'hidden',
                        background: '#090D18',
                      }}
                    >
                      <img
                        src={tr.artwork || FALLBACK_TRACK_ART}
                        alt={tr.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_TRACK_ART;
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      {tr.badge && (
                        <span
                          style={{
                            position: 'absolute',
                            left: 7,
                            top: 7,
                            padding: '2px 7px',
                            borderRadius: 999,
                            background: 'rgba(16, 185, 129, 0.92)',
                            color: '#022C22',
                            fontSize: 9.5,
                            fontWeight: 900,
                          }}
                        >
                          {tr.badge}
                        </span>
                      )}
                      <span
                        style={{
                          position: 'absolute',
                          right: 8,
                          bottom: 8,
                          width: 34,
                          height: 34,
                          borderRadius: 17,
                          background: '#10B981',
                          color: '#042F2E',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 900,
                          fontSize: 13,
                          boxShadow: '0 4px 12px rgba(0,0,0,0.55)',
                        }}
                      >
                        {active && isPlayingAudio ? '⏸' : '▶'}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 800,
                        color: '#FFFFFF',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {tr.title}
                    </div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: '#94A3B8',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {tr.artist}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. SPOKEN AUDIOBOOKS TAB (10 CATEGORIES)                          */}
      {/* ================================================================= */}
      {tab === 'audiobooks' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
            {audiobooks.length > 0 && (
              <button
                type="button"
                onClick={() => playTrackFromQueue(audiobooks[0], audiobooks)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 999,
                  border: 'none',
                  background: 'linear-gradient(135deg, #10B981, #059669)',
                  color: '#042F2E',
                  fontSize: 11.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                ▶ Play Audiobook Queue ({audiobooks.length})
              </button>
            )}
            {EXPANDED_AUDIOBOOK_GENRES.map((ag) => {
              const sel = activeAudiobookGenreId === ag.id;
              return (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => {
                    setActiveAudiobookGenreId(ag.id);
                    setSearchQuery('');
                    fetchAudiobooksBySeeds(ag.queries);
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: sel ? '1.5px solid #C084FC' : '1px solid #26314E',
                    background: sel ? 'rgba(168, 85, 247, 0.24)' : '#151B2D',
                    color: sel ? '#F3E8FF' : '#CBD5E1',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {ag.label}
                </button>
              );
            })}
          </div>

          {audiobookLoading ? (
            <div style={{ padding: 20, fontSize: 13, color: '#94A3B8' }}>
              Loading spoken audiobooks…
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: 14,
              }}
            >
              {audiobooks.map((ab) => {
                const active = nowPlaying?.id === ab.id;
                return (
                  <div
                    key={ab.id}
                    onClick={() => playTrackFromQueue(ab, audiobooks)}
                    style={{
                      padding: 12,
                      borderRadius: 14,
                      background: '#13192B',
                      border: active ? '1.5px solid #10B981' : '1px solid #232E47',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <img
                      src={ab.artwork || FALLBACK_BOOK_COVER}
                      alt={ab.title}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_BOOK_COVER;
                      }}
                      style={{
                        width: '100%',
                        aspectRatio: '1 / 1',
                        borderRadius: 10,
                        objectFit: 'cover',
                        background: '#090D18',
                      }}
                    />
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 800,
                        color: '#FFFFFF',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {ab.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{ab.artist}</div>
                    <button
                      type="button"
                      style={{
                        marginTop: 'auto',
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: 'none',
                        background: active ? '#34D399' : '#10B981',
                        color: '#042F2E',
                        fontSize: 11.5,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      {active && isPlayingAudio ? '⏸ Playing Narration' : '🎧 Listen Now'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. BOOKS & CLASSICS TAB (65+ CURATED + LIVE GUTENBERG/OPENLIBRARY) */}
      {/* ================================================================= */}
      {tab === 'books' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* 11 Book Category Filter Pills */}
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
            {BOOK_CATEGORIES.map((cat) => {
              const sel = activeBookCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveBookCategory(cat.id);
                    setSearchQuery('');
                    fetchLiveBooks(cat.openLibraryQuery, cat.id);
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: sel ? '1.5px solid #C084FC' : '1px solid #26314E',
                    background: sel ? 'rgba(168, 85, 247, 0.24)' : '#151B2D',
                    color: sel ? '#F3E8FF' : '#CBD5E1',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Interactive Reading Room Panel */}
          {readingBook && (
            <div
              ref={readingPanelRef}
              style={{
                padding: 20,
                borderRadius: 18,
                background: 'linear-gradient(145deg, #161E35, #0F1526)',
                border: '1.5px solid #C084FC',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                boxShadow: '0 18px 44px rgba(0, 0, 0, 0.65)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 14,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', gap: 14, alignItems: 'center', minWidth: 0 }}>
                  <img
                    src={readingBook.cover || FALLBACK_BOOK_COVER}
                    alt={readingBook.title}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_BOOK_COVER;
                    }}
                    style={{
                      width: 68,
                      height: 96,
                      borderRadius: 10,
                      objectFit: 'cover',
                      border: '1px solid rgba(192, 132, 252, 0.5)',
                      flexShrink: 0,
                    }}
                  />
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 900, color: '#D8B4FE', letterSpacing: '0.05em' }}>
                      📖 VIBELOOP READING ROOM {readingBook.year ? `· ${readingBook.year}` : ''}
                    </div>
                    <div style={{ fontSize: 19, fontWeight: 900, color: '#FFFFFF', marginTop: 2 }}>
                      {readingBook.title}
                    </div>
                    <div style={{ fontSize: 13, color: '#CBD5E1', fontWeight: 700, marginTop: 2 }}>
                      by {readingBook.author}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setReaderFontSize((s) => Math.max(13, s - 1))}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: '1px solid #334155',
                      background: '#0E1424',
                      color: '#E2E8F0',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={() => setReaderFontSize((s) => Math.min(21, s + 1))}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: '1px solid #334155',
                      background: '#0E1424',
                      color: '#E2E8F0',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    A+
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleReadAloud(readingBook)}
                    style={{
                      padding: '7px 13px',
                      borderRadius: 9,
                      border: 'none',
                      background: speakingAloud ? '#F59E0B' : '#10B981',
                      color: '#042F2E',
                      fontSize: 12,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    {speakingAloud ? '⏹ Stop Voice' : '🔊 Read Aloud'}
                  </button>
                  {readingBook.readUrl && (
                    <a
                      href={readingBook.readUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        padding: '7px 13px',
                        borderRadius: 9,
                        background: '#7C3AED',
                        color: '#FFFFFF',
                        fontSize: 12,
                        fontWeight: 900,
                        textDecoration: 'none',
                      }}
                    >
                      📖 Open Full Book Text ↗
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                        window.speechSynthesis.cancel();
                      }
                      setSpeakingAloud(false);
                      setReadingBook(null);
                    }}
                    style={{
                      padding: '7px 11px',
                      borderRadius: 9,
                      border: '1px solid #334155',
                      background: '#0E1424',
                      color: '#CBD5E1',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ✕ Close
                  </button>
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  fontSize: readerFontSize,
                  color: '#F1F5F9',
                  lineHeight: 1.7,
                }}
              >
                {readingBook.summary}
              </p>

              {Array.isArray(readingBook.chapters) && readingBook.chapters.length > 0 && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'rgba(15, 23, 42, 0.78)',
                    border: '1px solid rgba(192, 132, 252, 0.35)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#6EE7B7' }}>
                    📌 KEY CHAPTERS &amp; CORE TAKEAWAYS
                  </div>
                  {readingBook.chapters.map((ch, idx) => (
                    <div
                      key={idx}
                      style={{ fontSize: readerFontSize - 1, color: '#E2E8F0', lineHeight: 1.55 }}
                    >
                      • {ch}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {booksLoading && (
            <div style={{ fontSize: 12, color: '#A78BFA', fontWeight: 700 }}>
              ✨ Loading additional editions from Project Gutenberg &amp; OpenLibrary…
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
              gap: 14,
            }}
          >
            {displayedBooks.map((bk) => {
              const isOpen = readingBook?.id === bk.id;
              return (
                <div
                  key={bk.id}
                  style={{
                    padding: 12,
                    borderRadius: 14,
                    background: '#13192B',
                    border: isOpen ? '1.5px solid #C084FC' : '1px solid #232E47',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    onClick={() => openBookReader(bk)}
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: 228,
                      borderRadius: 10,
                      overflow: 'hidden',
                      background: '#090D18',
                      cursor: 'pointer',
                    }}
                  >
                    <img
                      src={bk.cover || FALLBACK_BOOK_COVER}
                      alt={bk.title}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_BOOK_COVER;
                      }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    {bk.year && (
                      <span
                        style={{
                          position: 'absolute',
                          right: 7,
                          top: 7,
                          padding: '2px 7px',
                          borderRadius: 999,
                          background: 'rgba(15, 23, 42, 0.88)',
                          border: '1px solid rgba(192, 132, 252, 0.45)',
                          color: '#E9D5FF',
                          fontSize: 10,
                          fontWeight: 800,
                        }}
                      >
                        {bk.year}
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: 800,
                      color: '#FFFFFF',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {bk.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{bk.author}</div>
                  <div
                    style={{
                      fontSize: 11.5,
                      color: '#CBD5E1',
                      lineHeight: 1.4,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {bk.summary}
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 'auto', paddingTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => openBookReader(bk)}
                      style={{
                        flex: 1,
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: 'none',
                        background: '#A855F7',
                        color: '#FFFFFF',
                        fontSize: 11.5,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      📖 Read / Listen
                    </button>
                    {bk.readUrl ? (
                      <a
                        href={bk.readUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          padding: '7px 9px',
                          borderRadius: 8,
                          border: '1px solid rgba(52, 211, 153, 0.5)',
                          background: 'rgba(16, 185, 129, 0.14)',
                          color: '#6EE7B7',
                          fontSize: 11,
                          fontWeight: 800,
                          textDecoration: 'none',
                        }}
                      >
                        Full ↗
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectView('market')}
                        style={{
                          padding: '7px 9px',
                          borderRadius: 8,
                          border: '1px solid #334155',
                          background: '#1A2238',
                          color: '#E2E8F0',
                          fontSize: 11,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        🛍️ Print
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 4. PODCASTS TAB                                                   */}
      {/* ================================================================= */}
      {tab === 'podcasts' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 14,
          }}
        >
          {podcasts.map((ep: any, idx: number) => {
            const mediaSrc = ep.mediaUrl || ep.audioUrl || ep.videoUrl || '';
            const isVid = ep.mediaKind === 'video' || /\.mp4(\?|$)/i.test(mediaSrc);
            return (
              <div
                key={ep.id || idx}
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: '#13192B',
                  border: nowPlaying?.id === ep.id ? '1.5px solid #10B981' : '1px solid #232E47',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 10.5, fontWeight: 900, color: '#6EE7B7' }}>
                  {ep.showTitle || ep.category || 'VIBELOOP PODCAST'}
                </div>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#FFFFFF' }}>
                  {ep.title || `Podcast Episode #${idx + 1}`}
                </div>
                <div style={{ fontSize: 12, color: '#94A3B8', lineHeight: 1.45 }}>
                  {ep.description || ep.summary || 'VibeLoop Creator Episode'}
                </div>
                {mediaSrc && (
                  <button
                    type="button"
                    onClick={() =>
                      setNowPlaying({
                        id: ep.id || `pod-${idx}`,
                        title: ep.title || `Episode #${idx + 1}`,
                        artist: ep.creatorDisplayName || ep.showTitle || 'VibeLoop Podcasts',
                        artwork: ep.coverUrl || '',
                        previewUrl: mediaSrc,
                        isVideo: isVid,
                      })
                    }
                    style={{
                      marginTop: 'auto',
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: 'none',
                      background: '#10B981',
                      color: '#042F2E',
                      fontSize: 12,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    ▶ Play {isVid ? 'Video ' : ''}Episode
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
