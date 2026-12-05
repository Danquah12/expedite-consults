'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { VlViewMode } from './VibeLoopWorkspace';

interface TrackItem {
  id: string;
  title: string;
  artist: string;
  artwork: string;
  previewUrl: string;
  album?: string;
}

interface BookItem {
  id: string;
  title: string;
  author: string;
  cover: string;
  summary: string;
  readUrl?: string;
}

const MUSIC_GENRES = [
  { label: '🔥 Afrobeats & Highlife', query: 'Burna Boy Tems Wizkid Afrobeats' },
  { label: '🌍 Global Top Hits', query: 'Taylor Swift Bruno Mars Top Pop' },
  { label: '🎤 R&B & Soul', query: 'SZA Usher Alicia Keys R&B' },
  { label: '🙌 Gospel & Praise', query: 'Kirk Franklin Maverick City Sinach Gospel' },
  { label: '🎧 Hip-Hop & Rap', query: 'Kendrick Lamar Drake Hip Hop' },
  { label: '🌴 Reggae & Dancehall', query: 'Bob Marley Koffee Chronixx Reggae' },
  { label: '🎷 Jazz & Lounge', query: 'Miles Davis Norah Jones Smooth Jazz' },
  { label: '🎹 Acoustic & Focus', query: 'Ludovico Einaudi Piano Instrumental' },
];

const CURATED_CLASSICS: BookItem[] = [
  {
    id: 'bk-1',
    title: 'Think and Grow Rich (Classic Edition)',
    author: 'Napoleon Hill',
    cover: 'https://covers.openlibrary.org/b/id/10521270-L.jpg',
    summary:
      'Timeless principles of goal clarity, persistence, mastermind alliances, and entrepreneurial focus.',
  },
  {
    id: 'bk-2',
    title: 'The Art of War',
    author: 'Sun Tzu',
    cover: 'https://covers.openlibrary.org/b/id/8231990-L.jpg',
    summary:
      'Classic treatise on strategy, preparation, adaptability, and positioning in leadership and business.',
  },
  {
    id: 'bk-3',
    title: 'Meditations',
    author: 'Marcus Aurelius',
    cover: 'https://covers.openlibrary.org/b/id/8796678-L.jpg',
    summary:
      'Personal Stoic reflections on resilience, calm decision-making, discipline, and clarity of mind.',
  },
  {
    id: 'bk-4',
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    cover: 'https://covers.openlibrary.org/b/id/12645114-L.jpg',
    summary:
      'Beloved literary classic of wit, character, family, and romance in Regency England.',
  },
  {
    id: 'bk-5',
    title: 'The Richest Man in Babylon',
    author: 'George S. Clason',
    cover: 'https://covers.openlibrary.org/b/id/10590366-L.jpg',
    summary:
      'Foundational parables on saving, compounding wealth, wise investment, and financial independence.',
  },
  {
    id: 'bk-6',
    title: 'The Adventures of Sherlock Holmes',
    author: 'Arthur Conan Doyle',
    cover: 'https://covers.openlibrary.org/b/id/8235116-L.jpg',
    summary:
      'Twelve iconic mystery stories featuring brilliant observation and deductive reasoning at 221B Baker Street.',
  },
];

export function MusicBooksAudioHub({
  onNotify,
  onSelectView,
}: {
  onNotify: (msg: string) => void;
  onSelectView: (v: VlViewMode) => void;
}) {
  const [tab, setTab] = useState<'music' | 'audiobooks' | 'books' | 'podcasts'>('music');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeGenre, setActiveGenre] = useState<string>(MUSIC_GENRES[0].query);
  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [audiobooks, setAudiobooks] = useState<TrackItem[]>([]);
  const [books, setBooks] = useState<BookItem[]>(CURATED_CLASSICS);
  const [podcasts, setPodcasts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // Persistent Now-Playing Audio Player
  const [nowPlaying, setNowPlaying] = useState<TrackItem | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [readingBook, setReadingBook] = useState<BookItem | null>(null);
  const [speakingAloud, setSpeakingAloud] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const fetchItunes = async (term: string, entity: 'song' | 'audiobook') => {
    setLoading(true);
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=${entity}&limit=24`;
      const res = await fetch(url);
      const data = await res.json();
      const mapped: TrackItem[] = (Array.isArray(data?.results) ? data.results : [])
        .filter((r: any) => r.previewUrl)
        .map((r: any, idx: number) => ({
          id: String(r.trackId || r.collectionId || `${entity}-${idx}`),
          title: String(r.trackName || r.collectionName || 'Untitled'),
          artist: String(r.artistName || 'Artist'),
          album: String(r.collectionName || ''),
          artwork: String(r.artworkUrl100 || '').replace('100x100bb', '300x300bb'),
          previewUrl: String(r.previewUrl),
        }));
      if (entity === 'song') setTracks(mapped);
      else setAudiobooks(mapped);
    } catch {
      // Keep previous list on network hiccup
    } finally {
      setLoading(false);
    }
  };

  const searchOpenBooks = async (q: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=16`
      );
      const data = await res.json();
      const docs = Array.isArray(data?.docs) ? data.docs : [];
      const mapped: BookItem[] = docs.slice(0, 16).map((d: any, idx: number) => ({
        id: String(d.key || `ol-${idx}`),
        title: String(d.title || 'Book Edition'),
        author: Array.isArray(d.author_name) ? d.author_name[0] : 'Author',
        cover: d.cover_i
          ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`
          : 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80',
        summary: d.first_sentence
          ? Array.isArray(d.first_sentence)
            ? String(d.first_sentence[0])
            : String(d.first_sentence)
          : `Published ${d.first_publish_year || ''} · Available in VibeLoop & Bazaar Reading Room.`,
        readUrl: d.key ? `https://openlibrary.org${d.key}` : undefined,
      }));
      if (mapped.length > 0) setBooks(mapped);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItunes(MUSIC_GENRES[0].query, 'song');
    fetchItunes('business leadership biography bestseller', 'audiobook');
    fetch('/api/v1/podcasts', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        const list = Array.isArray(d?.podcasts) ? d.podcasts : Array.isArray(d?.episodes) ? d.episodes : [];
        setPodcasts(list);
      })
      .catch(() => {});

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const playTrack = (item: TrackItem) => {
    setNowPlaying(item);
    setIsPlayingAudio(true);
    setTimeout(() => {
      audioRef.current?.play().catch(() => {});
    }, 40);
  };

  const handleSearch = () => {
    const q = searchQuery.trim();
    if (!q) return;
    if (tab === 'music') fetchItunes(q, 'song');
    else if (tab === 'audiobooks') fetchItunes(q, 'audiobook');
    else if (tab === 'books') searchOpenBooks(q);
  };

  const toggleReadAloud = (book: BookItem) => {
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
    const utter = new SpeechSynthesisUtterance(
      `${book.title}, by ${book.author}. ${book.summary}`
    );
    utter.onend = () => setSpeakingAloud(false);
    setSpeakingAloud(true);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 1380,
        margin: '0 auto',
        padding: '16px 20px 80px',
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
            'linear-gradient(135deg, rgba(168, 85, 247, 0.2), rgba(16, 185, 129, 0.16) 55%, rgba(15, 23, 42, 0.96))',
          border: '1px solid rgba(168, 85, 247, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 0.7, color: '#D8B4FE', textTransform: 'uppercase' }}>
            Stream · Listen · Read
          </div>
          <h1 style={{ margin: '4px 0 0', fontSize: 23, fontWeight: 900, color: '#FFFFFF' }}>
            🎧 Music, Podcasts, Audiobooks &amp; Books
          </h1>
          <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 4 }}>
            Stream Afrobeats &amp; global hits, listen to spoken audiobooks &amp; creator podcasts, or read classic &amp; collector editions.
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

      {/* Persistent Now-Playing Audio Deck */}
      {nowPlaying && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 16,
            background: '#141B2E',
            border: '1.5px solid #10B981',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
          }}
        >
          {nowPlaying.artwork && (
            <img
              src={nowPlaying.artwork}
              alt={nowPlaying.title}
              style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover' }}
            />
          )}
          <div style={{ minWidth: 160, flex: 1 }}>
            <div style={{ fontSize: 10.5, fontWeight: 900, color: '#6EE7B7' }}>▶ NOW PLAYING</div>
            <div style={{ fontSize: 14, fontWeight: 900, color: '#FFFFFF' }}>{nowPlaying.title}</div>
            <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{nowPlaying.artist}</div>
          </div>
          <audio
            ref={audioRef}
            src={nowPlaying.previewUrl}
            controls
            autoPlay={isPlayingAudio}
            onPlay={() => setIsPlayingAudio(true)}
            onPause={() => setIsPlayingAudio(false)}
            style={{ flex: 2, minWidth: 240, height: 38 }}
          />
        </div>
      )}

      {/* Mode Tabs + Search */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'music' as const, label: '🎵 Music & Charts' },
            { id: 'audiobooks' as const, label: '🎧 Spoken Audiobooks' },
            { id: 'books' as const, label: '📚 Books & Classics' },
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
                background: tab === t.id ? 'rgba(168, 85, 247, 0.2)' : '#121726',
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
          <div style={{ display: 'flex', gap: 6, flex: 1, minWidth: 230, maxWidth: 420 }}>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearch();
              }}
              placeholder={
                tab === 'music'
                  ? 'Search songs or artists (e.g. Burna Boy, Tems, Drake)…'
                  : tab === 'audiobooks'
                  ? 'Search audiobooks, biographies, business…'
                  : 'Search books, authors, classics…'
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

      {/* MUSIC TAB */}
      {tab === 'music' && (
        <>
          <div style={{ display: 'flex', gap: 7, overflowX: 'auto', paddingBottom: 2 }}>
            {MUSIC_GENRES.map((g) => {
              const sel = activeGenre === g.query;
              return (
                <button
                  key={g.label}
                  type="button"
                  onClick={() => {
                    setActiveGenre(g.query);
                    fetchItunes(g.query, 'song');
                  }}
                  style={{
                    flexShrink: 0,
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: sel ? '1px solid #C084FC' : '1px solid #26314E',
                    background: sel ? 'rgba(168, 85, 247, 0.22)' : '#151B2D',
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

          {loading ? (
            <div style={{ padding: 20, fontSize: 13, color: '#94A3B8' }}>Loading tracks…</div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: 14,
              }}
            >
              {tracks.map((tr) => {
                const active = nowPlaying?.id === tr.id;
                return (
                  <div
                    key={tr.id}
                    onClick={() => playTrack(tr)}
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
                    <div style={{ position: 'relative', aspectRatio: '1 / 1', borderRadius: 10, overflow: 'hidden', background: '#090D18' }}>
                      <img
                        src={tr.artwork}
                        alt={tr.title}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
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
                        }}
                      >
                        {active && isPlayingAudio ? '⏸' : '▶'}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#FFFFFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {tr.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {tr.artist}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* AUDIOBOOKS TAB */}
      {tab === 'audiobooks' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))',
            gap: 14,
          }}
        >
          {audiobooks.map((ab) => (
            <div
              key={ab.id}
              onClick={() => playTrack(ab)}
              style={{
                padding: 12,
                borderRadius: 14,
                background: '#13192B',
                border: nowPlaying?.id === ab.id ? '1.5px solid #10B981' : '1px solid #232E47',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <img
                src={ab.artwork}
                alt={ab.title}
                loading="lazy"
                style={{ width: '100%', aspectRatio: '1 / 1', borderRadius: 10, objectFit: 'cover' }}
              />
              <div style={{ fontSize: 13, fontWeight: 800, color: '#FFFFFF', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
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
                  background: '#10B981',
                  color: '#042F2E',
                  fontSize: 11.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                🎧 Listen Sample
              </button>
            </div>
          ))}
        </div>
      )}

      {/* BOOKS & FREE CLASSICS TAB */}
      {tab === 'books' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {readingBook && (
            <div
              style={{
                padding: 18,
                borderRadius: 16,
                background: '#141C30',
                border: '1.5px solid #C084FC',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#D8B4FE' }}>📖 READING ROOM</div>
                  <div style={{ fontSize: 17, fontWeight: 900, color: '#FFFFFF' }}>
                    {readingBook.title} — {readingBook.author}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => toggleReadAloud(readingBook)}
                    style={{
                      padding: '7px 12px',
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
                  <button
                    type="button"
                    onClick={() => setReadingBook(null)}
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
              <p style={{ margin: 0, fontSize: 13.5, color: '#E2E8F0', lineHeight: 1.65 }}>
                {readingBook.summary}
              </p>
              {readingBook.readUrl && (
                <a
                  href={readingBook.readUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: '#5EEAD4', fontSize: 12.5, fontWeight: 800 }}
                >
                  Open Complete Edition on OpenLibrary ↗
                </a>
              )}
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 14,
            }}
          >
            {books.map((bk) => (
              <div
                key={bk.id}
                style={{
                  padding: 12,
                  borderRadius: 14,
                  background: '#13192B',
                  border: '1px solid #232E47',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <img
                  src={bk.cover}
                  alt={bk.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src =
                      'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80';
                  }}
                  style={{ width: '100%', height: 220, borderRadius: 10, objectFit: 'cover', background: '#090D18' }}
                />
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#FFFFFF', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {bk.title}
                </div>
                <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{bk.author}</div>
                <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                  <button
                    type="button"
                    onClick={() => setReadingBook(bk)}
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
                  <button
                    type="button"
                    onClick={() => onSelectView('market')}
                    style={{
                      padding: '7px 10px',
                      borderRadius: 8,
                      border: '1px solid #334155',
                      background: '#1A2238',
                      color: '#E2E8F0',
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    🛍️ Print
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PODCASTS TAB */}
      {tab === 'podcasts' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 14,
          }}
        >
          {podcasts.map((ep: any, idx: number) => (
            <div
              key={ep.id || idx}
              style={{
                padding: 14,
                borderRadius: 14,
                background: '#13192B',
                border: '1px solid #232E47',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 800, color: '#FFFFFF' }}>
                {ep.title || `Podcast Episode #${idx + 1}`}
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8', lineHeight: 1.45 }}>
                {ep.description || ep.summary || 'VibeLoop Creator Episode'}
              </div>
              {ep.audioUrl && (
                <button
                  type="button"
                  onClick={() =>
                    playTrack({
                      id: ep.id || `pod-${idx}`,
                      title: ep.title || `Episode #${idx + 1}`,
                      artist: ep.hostName || 'VibeLoop Podcasts',
                      artwork: ep.coverUrl || '',
                      previewUrl: ep.audioUrl,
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
                  ▶ Play Episode
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
