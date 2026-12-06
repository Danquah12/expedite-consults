'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { VlViewMode } from './VibeLoopWorkspace';

const WATCH_LATER_KEY = 'vl_tube_watch_later_v1';
const SUBS_KEY = 'vl_tube_subscriptions_v1';
const LIKES_KEY = 'vl_tube_likes_v1';

const TUBE_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'organic', label: '🌿 Organic Market' },
  { id: 'movies', label: '🎬 Movies & Series' },
  { id: 'shoppable', label: '🛍️ Product Commercials' },
  { id: 'music', label: '🎧 Music & Beats' },
  { id: 'food', label: '🍽️ Food & Restaurants' },
  { id: 'tech', label: '💻 Tech & AI' },
  { id: 'watch_later', label: '🔖 Watch Later' },
];

function extractYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const m = String(url).match(
    /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return m ? m[1] : null;
}

function extractVimeoId(url?: string | null): string | null {
  if (!url) return null;
  const m = String(url).match(/vimeo\.com\/(?:video\/)?(\d{6,12})/i);
  return m ? m[1] : null;
}

function formatDurationBadge(sec: number): string {
  const s = Math.max(1, Math.round(Number(sec || 15)));
  if (s >= 3600) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function formatCompactCount(n: number): string {
  const num = Number(n || 0);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

function matchesTubeCategory(v: any, cat: string, watchLaterSet: Set<string>): boolean {
  if (cat === 'all') return true;
  if (cat === 'watch_later') return watchLaterSet.has(v.id) || Boolean(v.bookmarkedByMe);
  const text = `${v.caption || ''} ${(v.hashtags || []).join(' ')} ${v.creatorUsername || ''} ${v.linkedProduct?.title || ''} ${v.linkedProduct?.category || ''} ${v.linkedProduct?.brand || ''}`.toLowerCase();
  if (cat === 'movies') {
    return (
      text.includes('#movies') ||
      (Number(v.duration || 0) >= 60 && !v?.linkedProduct) ||
      /film|movie|cinema|series|episode|trailer|action|animation|documentary|shortfilm|barbershop|sintel|laundromat|tears of steel|blender/.test(text)
    );
  }
  if (cat === 'organic') {
    return (
      String(v?.id || '').startsWith('vid-org-w5-') ||
      v?.linkedProduct?.brand === 'GreenLeaf Organic Market' ||
      /organic|kombucha|probiotic|biodynamic|pasture-raised|wildflower honey|gots|scallops|sockeye|matcha/.test(text)
    );
  }
  if (cat === 'shoppable') return Boolean(v?.linkedProduct?.title);
  if (cat === 'music') {
    return /music|beat|song|concert|audio|dj|afro|hiphop|lofi|jazz|synthwave|piano|guitar|sing|vocal|sound|dance/.test(text);
  }
  if (cat === 'food') {
    return (
      v?.linkedProduct?.brand === 'BAZAAR EAT' ||
      /food|cook|chef|recipe|jollof|jerk|oxtail|waakye|injera|doro|suqaar|griot|kitchen|eat|restaurant|grill|chai|tea|coffee|culinary|dining|spice|pizza|burger/.test(
        text
      )
    );
  }
  if (cat === 'tech') {
    return /tech|studio|light|camera|headset|audio|keyboard|charger|laptop|gadget|desk|setup|ai|neural|python|react|javascript|llm|gpt|code|design/.test(
      text
    );
  }
  return true;
}

export function VibeLoopTubeHub({
  videos,
  initialVideoId,
  onNotify,
  onSelectView,
  onOpenProductInMarket,
}: {
  videos: any[];
  initialVideoId?: string | null;
  onNotify: (msg: string) => void;
  onSelectView: (v: VlViewMode) => void;
  onOpenProductInMarket?: (prod: any) => void;
}) {
  const [hubMode, setHubMode] = useState<'watch' | 'music' | 'podcasts'>('watch');
  const [category, setCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(initialVideoId || null);
  const [autoplayNext, setAutoplayNext] = useState<boolean>(true);
  const [theaterWide, setTheaterWide] = useState<boolean>(false);
  const [descExpanded, setDescExpanded] = useState<boolean>(false);
  const [visibleLimit, setVisibleLimit] = useState<number>(48);
  const [watchLaterIds, setWatchLaterIds] = useState<string[]>([]);
  const [subscribedCreators, setSubscribedCreators] = useState<Record<string, boolean>>({});
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [podcasts, setPodcasts] = useState<any[]>([]);
  const [activePodcast, setActivePodcast] = useState<any | null>(null);
  const [importedVideos, setImportedVideos] = useState<any[]>([]);

  // Importer modal state
  const [importOpen, setImportOpen] = useState<boolean>(false);
  const [importUrlsText, setImportUrlsText] = useState<string>('');
  const [importTitle, setImportTitle] = useState<string>('');
  const [importCat, setImportCat] = useState<string>('movies');
  const [importProdId, setImportProdId] = useState<string>('');
  const [importBusy, setImportBusy] = useState<boolean>(false);
  const [importError, setImportError] = useState<string>('');

  const playerTopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const wl = JSON.parse(localStorage.getItem(WATCH_LATER_KEY) || '[]');
      if (Array.isArray(wl)) setWatchLaterIds(wl);
    } catch {}
    try {
      const subs = JSON.parse(localStorage.getItem(SUBS_KEY) || '{}');
      if (subs && typeof subs === 'object') setSubscribedCreators(subs);
    } catch {}
    try {
      const likes = JSON.parse(localStorage.getItem(LIKES_KEY) || '{}');
      if (likes && typeof likes === 'object') setLikedIds(likes);
    } catch {}

    fetch('/api/v1/podcasts', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        const list = Array.isArray(d?.podcasts) ? d.podcasts : Array.isArray(d?.episodes) ? d.episodes : [];
        setPodcasts(list);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (initialVideoId) {
      setSelectedVideoId(initialVideoId);
      setHubMode('watch');
    }
  }, [initialVideoId]);

  const playableVideos = useMemo(() => {
    const base = Array.isArray(videos) ? videos.filter((v) => v && v.videoUrl) : [];
    if (importedVideos.length === 0) return base;
    const seen = new Set<string>();
    const merged: any[] = [];
    for (const v of [...importedVideos, ...base]) {
      if (!v?.id || seen.has(v.id)) continue;
      seen.add(v.id);
      merged.push(v);
    }
    return merged;
  }, [videos, importedVideos]);

  const attachableProducts = useMemo(() => {
    const map = new Map<string, any>();
    for (const v of playableVideos) {
      const lp = v?.linkedProduct;
      if (lp?.id && lp?.title && !map.has(lp.id)) {
        map.set(lp.id, lp);
      }
    }
    return Array.from(map.values()).slice(0, 80);
  }, [playableVideos]);

  const watchLaterSet = useMemo(() => new Set(watchLaterIds), [watchLaterIds]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const effCat = hubMode === 'music' ? 'music' : category;
    return playableVideos.filter((v) => {
      if (!matchesTubeCategory(v, effCat, watchLaterSet)) return false;
      if (!q) return true;
      const hay = `${v.caption || ''} ${v.creatorUsername || ''} ${v.linkedProduct?.title || ''} ${(v.hashtags || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [playableVideos, category, hubMode, searchQuery, watchLaterSet]);

  const activeVideo = useMemo(() => {
    if (selectedVideoId) {
      const exact = playableVideos.find((v) => v.id === selectedVideoId);
      if (exact) return exact;
    }
    return (
      filteredVideos.find((v) => Number(v.duration || 0) >= 30) ||
      filteredVideos[0] ||
      playableVideos[0] ||
      null
    );
  }, [selectedVideoId, playableVideos, filteredVideos]);

  const upNextQueue = useMemo(() => {
    const pool = filteredVideos.length > 1 ? filteredVideos : playableVideos;
    if (!activeVideo) return pool.slice(0, 14);
    const idx = pool.findIndex((v) => v.id === activeVideo.id);
    if (idx < 0) return pool.filter((v) => v.id !== activeVideo.id).slice(0, 14);
    const rotated = [...pool.slice(idx + 1), ...pool.slice(0, idx)];
    return rotated.slice(0, 14);
  }, [filteredVideos, playableVideos, activeVideo]);

  const selectVideoAndScroll = (videoId: string) => {
    setSelectedVideoId(videoId);
    setDescExpanded(false);
    setHubMode('watch');
    playerTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleWatchLater = (videoId: string) => {
    setWatchLaterIds((prev) => {
      const exists = prev.includes(videoId);
      const next = exists ? prev.filter((x) => x !== videoId) : [videoId, ...prev];
      try {
        localStorage.setItem(WATCH_LATER_KEY, JSON.stringify(next));
      } catch {}
      onNotify(exists ? 'Removed from Watch Later' : '🔖 Saved to Watch Later!');
      return next;
    });
  };

  const toggleSubscribe = (creator: string) => {
    if (!creator) return;
    setSubscribedCreators((prev) => {
      const nextVal = !prev[creator];
      const next = { ...prev, [creator]: nextVal };
      try {
        localStorage.setItem(SUBS_KEY, JSON.stringify(next));
      } catch {}
      onNotify(nextVal ? `🔔 Subscribed to @${creator}` : `Unsubscribed from @${creator}`);
      return next;
    });
  };

  const toggleLike = (videoId: string) => {
    setLikedIds((prev) => {
      const nextVal = !prev[videoId];
      const next = { ...prev, [videoId]: nextVal };
      try {
        localStorage.setItem(LIKES_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleVideoEnded = () => {
    if (autoplayNext && upNextQueue.length > 0) {
      setSelectedVideoId(upNextQueue[0].id);
    }
  };

  const handleProductCta = (lp: any) => {
    if (!lp) return;
    if (lp.brand === 'BAZAAR EAT') {
      onSelectView('bazaar_eat');
      return;
    }
    onOpenProductInMarket?.(lp);
  };

  const handleImportSubmit = async () => {
    setImportError('');
    const urls = importUrlsText
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (urls.length === 0) {
      setImportError('Paste at least one YouTube, Vimeo, or direct .mp4 video URL.');
      return;
    }
    const chosenProduct = importProdId
      ? attachableProducts.find((p) => p.id === importProdId) || null
      : null;

    setImportBusy(true);
    try {
      const res = await fetch('/api/v1/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'import_tube_videos',
          urls,
          customTitle: importTitle.trim(),
          category: importCat,
          linkedProduct: chosenProduct,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !Array.isArray(data.imported)) {
        throw new Error(data?.error || 'Could not import video URL(s).');
      }
      setImportedVideos((prev) => [...data.imported, ...prev]);
      if (data.imported[0]?.id) {
        setSelectedVideoId(data.imported[0].id);
        setCategory('all');
        setHubMode('watch');
      }
      setImportUrlsText('');
      setImportTitle('');
      setImportProdId('');
      setImportOpen(false);
      onNotify(`📥 Imported ${data.importedCount} video${data.importedCount > 1 ? 's' : ''} into VL Tube!`);
    } catch (err: any) {
      setImportError(err?.message || 'Import failed.');
    } finally {
      setImportBusy(false);
    }
  };

  const activeCreator = activeVideo?.creatorUsername || 'vibeloop_studio';
  const isSubscribed = Boolean(subscribedCreators[activeCreator]);
  const isLiked = Boolean(activeVideo && likedIds[activeVideo.id]);
  const isSaved = Boolean(activeVideo && watchLaterSet.has(activeVideo.id));
  const activeLinkedProd = activeVideo?.linkedProduct || null;
  const activeYtId = extractYouTubeId(activeVideo?.videoUrl);
  const activeVimeoId = !activeYtId ? extractVimeoId(activeVideo?.videoUrl) : null;

  const getCardThumb = (v: any) => {
    if (v?.coverUrl) return v.coverUrl;
    if (v?.linkedProduct?.imageUrl) return v.linkedProduct.imageUrl;
    const yt = extractYouTubeId(v?.videoUrl);
    if (yt) return `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`;
    return '';
  };

  return (
    <div
      ref={playerTopRef}
      style={{
        width: '100%',
        maxWidth: 1420,
        margin: '0 auto',
        padding: '14px 18px 72px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        color: '#F8FAFC',
      }}
    >
      {/* YouTube-Style Top Search, Mode Switcher & URL Importer Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          padding: '12px 16px',
          borderRadius: 16,
          background: '#111626',
          border: '1px solid #242D47',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              width: 34,
              height: 24,
              borderRadius: 7,
              background: 'linear-gradient(135deg, #EF4444, #DC2626)',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
              fontWeight: 900,
              boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
            }}
          >
            ▶
          </span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 900, color: '#FFFFFF', letterSpacing: -0.2 }}>
              VL Tube <span style={{ fontSize: 11, color: '#FCA5A5', fontWeight: 800 }}>HD</span>
            </div>
            <div style={{ fontSize: 11, color: '#94A3B8' }}>
              Widescreen Movies · Music · Podcasts · {playableVideos.length} Videos
            </div>
          </div>
        </div>

        {/* Search Input */}
        <div style={{ flex: 1, minWidth: 210, maxWidth: 420, display: 'flex', gap: 6 }}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search movies, channels, music, food, AI, or products…"
            style={{
              flex: 1,
              padding: '9px 14px',
              borderRadius: 999,
              border: '1px solid #303B5A',
              background: '#090D18',
              color: '#F8FAFC',
              fontSize: 12.5,
              outline: 'none',
            }}
          />
        </div>

        {/* Mode Switcher + Import Button */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { id: 'watch' as const, label: '📺 Watch' },
            { id: 'music' as const, label: '🎧 Music & Beats' },
            { id: 'podcasts' as const, label: `🎙️ Podcasts (${podcasts.length})` },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setHubMode(m.id)}
              style={{
                padding: '7px 12px',
                borderRadius: 999,
                border: hubMode === m.id ? '1.5px solid #EF4444' : '1px solid #2A3554',
                background: hubMode === m.id ? 'rgba(239, 68, 68, 0.18)' : '#171E31',
                color: hubMode === m.id ? '#FFFFFF' : '#CBD5E1',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {m.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setImportOpen((o) => !o)}
            style={{
              padding: '7px 13px',
              borderRadius: 999,
              border: '1.5px solid #10B981',
              background: 'rgba(16, 185, 129, 0.2)',
              color: '#6EE7B7',
              fontSize: 12,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            📥 + Import YouTube / URL
          </button>
          <button
            type="button"
            onClick={() => onSelectView('ai_studio')}
            style={{
              padding: '7px 12px',
              borderRadius: 999,
              border: '1px solid rgba(99, 102, 241, 0.5)',
              background: 'rgba(99, 102, 241, 0.15)',
              color: '#C7D2FE',
              fontSize: 12,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ✨ AI Video
          </button>
        </div>
      </div>

      {/* BULK YOUTUBE / VIMEO / MP4 URL IMPORTER PANEL */}
      {importOpen && (
        <div
          style={{
            padding: 18,
            borderRadius: 16,
            background: '#131A2E',
            border: '1.5px solid rgba(16, 185, 129, 0.5)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
                📥 Import YouTube, Vimeo, or Direct MP4 Videos into VL Tube
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                Paste 1 or up to 25 video URLs (one per line). Titles &amp; HD thumbnails are fetched automatically — and you can optionally link any VL Market product!
              </div>
            </div>
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                border: '1px solid #334155',
                background: '#0D1323',
                color: '#CBD5E1',
                cursor: 'pointer',
                fontWeight: 900,
              }}
            >
              ✕
            </button>
          </div>

          <textarea
            rows={3}
            value={importUrlsText}
            onChange={(e) => setImportUrlsText(e.target.value)}
            placeholder={`https://www.youtube.com/watch?v=...\nhttps://youtu.be/...\nhttps://vimeo.com/...\nhttps://.../video.mp4`}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: 11,
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#090D18',
              color: '#F8FAFC',
              fontSize: 12.5,
              fontFamily: 'monospace',
              outline: 'none',
            }}
          />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
            <input
              value={importTitle}
              onChange={(e) => setImportTitle(e.target.value)}
              placeholder="Custom title (optional — auto-detected for YouTube/Vimeo)"
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid #334155',
                background: '#090D18',
                color: '#F8FAFC',
                fontSize: 12.5,
              }}
            />
            <select
              value={importCat}
              onChange={(e) => setImportCat(e.target.value)}
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid #334155',
                background: '#090D18',
                color: '#F8FAFC',
                fontSize: 12.5,
              }}
            >
              <option value="movies">Category: 🎬 Movies &amp; Series</option>
              <option value="music">Category: 🎧 Music &amp; Beats</option>
              <option value="food">Category: 🍽️ Food &amp; Restaurants</option>
              <option value="tech">Category: 💻 Tech &amp; AI</option>
              <option value="shoppable">Category: 🛍️ Product Commercials</option>
            </select>
            <select
              value={importProdId}
              onChange={(e) => setImportProdId(e.target.value)}
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid #334155',
                background: '#090D18',
                color: '#F8FAFC',
                fontSize: 12.5,
              }}
            >
              <option value="">Attach Shoppable Product (Optional)</option>
              {attachableProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} (${Number(p.priceUsd || 0).toFixed(2)})
                </option>
              ))}
            </select>
          </div>

          {importError && (
            <div style={{ fontSize: 12, color: '#FCA5A5', fontWeight: 700 }}>{importError}</div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              disabled={importBusy}
              onClick={handleImportSubmit}
              style={{
                padding: '10px 18px',
                borderRadius: 10,
                border: 'none',
                background: '#10B981',
                color: '#042F2E',
                fontSize: 13,
                fontWeight: 900,
                cursor: importBusy ? 'wait' : 'pointer',
              }}
            >
              {importBusy ? 'Importing & Fetching Metadata…' : '📥 Publish to VL Tube Live →'}
            </button>
          </div>
        </div>
      )}

      {/* Category Chips Row */}
      {hubMode !== 'podcasts' && (
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
          {TUBE_CATEGORIES.map((cat) => {
            const active = (hubMode === 'music' ? 'music' : category) === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setHubMode('watch');
                  setCategory(cat.id);
                  setVisibleLimit(48);
                }}
                style={{
                  flexShrink: 0,
                  padding: '7px 13px',
                  borderRadius: 10,
                  border: active ? '1px solid #F8FAFC' : '1px solid #26314E',
                  background: active ? '#F8FAFC' : '#161D30',
                  color: active ? '#0B0F1A' : '#E2E8F0',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {cat.label}
                {cat.id === 'watch_later' && watchLaterIds.length > 0 ? ` (${watchLaterIds.length})` : ''}
              </button>
            );
          })}
        </div>
      )}

      {/* PODCASTS MODE */}
      {hubMode === 'podcasts' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            style={{
              padding: 18,
              borderRadius: 16,
              background: 'linear-gradient(135deg, rgba(16,185,129,0.14), rgba(15,23,42,0.96))',
              border: '1px solid #26314E',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              <div style={{ fontSize: 17, fontWeight: 900 }}>🎙️ VibeLoop Podcasts &amp; Spoken Audio</div>
              <div style={{ fontSize: 12.5, color: '#94A3B8', marginTop: 3 }}>
                Stream creator episodes, founder interviews, and music sets inline or open the full Podcast &amp; Music hubs.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Link
                href="/podcasts"
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  background: '#10B981',
                  color: '#042F2E',
                  fontSize: 12,
                  fontWeight: 900,
                  textDecoration: 'none',
                }}
              >
                🎙️ Full Podcast Studio ↗
              </Link>
              <Link
                href="/music"
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  border: '1px solid #334155',
                  background: '#171E31',
                  color: '#F8FAFC',
                  fontSize: 12,
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                🎧 Full Music Hub ↗
              </Link>
            </div>
          </div>

          {activePodcast && (
            <div
              style={{
                padding: 16,
                borderRadius: 16,
                background: '#13192B',
                border: '1px solid rgba(52, 211, 153, 0.5)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 900, color: '#6EE7B7' }}>
                ▶ Now Playing: {activePodcast.title || 'Podcast Episode'}
              </div>
              {activePodcast.mediaKind === 'video' || activePodcast.videoUrl || /\.mp4(\?|$)/i.test(String(activePodcast.mediaUrl || '')) ? (
                <video
                  key={activePodcast.mediaUrl || activePodcast.videoUrl}
                  src={activePodcast.mediaUrl || activePodcast.videoUrl}
                  controls
                  autoPlay
                  playsInline
                  style={{ width: '100%', maxHeight: 380, borderRadius: 12, background: '#000' }}
                />
              ) : activePodcast.mediaUrl || activePodcast.audioUrl ? (
                <audio
                  key={activePodcast.mediaUrl || activePodcast.audioUrl}
                  src={activePodcast.mediaUrl || activePodcast.audioUrl}
                  controls
                  autoPlay
                  style={{ width: '100%' }}
                />
              ) : null}
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 12,
            }}
          >
            {podcasts.length > 0 ? (
              podcasts.map((ep: any, idx: number) => (
                <div
                  key={ep.id || idx}
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: '#13192B',
                    border: '1px solid #242E49',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#FFFFFF' }}>
                    {ep.title || `Episode #${idx + 1}`}
                  </div>
                  <div style={{ fontSize: 12, color: '#94A3B8', lineHeight: 1.45 }}>
                    {ep.description || ep.summary || 'VibeLoop Creator Podcast Series'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePodcast(ep)}
                    style={{
                      marginTop: 'auto',
                      padding: '8px 12px',
                      borderRadius: 9,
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
                </div>
              ))
            ) : (
              <div style={{ fontSize: 13, color: '#94A3B8', padding: 14 }}>
                No podcast episodes loaded yet — open the{' '}
                <Link href="/podcasts" style={{ color: '#5EEAD4', fontWeight: 800 }}>
                  Full Podcast Studio ↗
                </Link>{' '}
                to record or listen live!
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* YOUTUBE-STYLE MAIN THEATER + UP NEXT QUEUE */}
          {activeVideo && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: theaterWide
                  ? 'minmax(0, 1fr)'
                  : 'repeat(auto-fit, minmax(310px, 1fr))',
                gap: 16,
                alignItems: 'start',
              }}
            >
              {/* Left: Widescreen 16:9 Multi-Source Theater Player */}
              <div style={{ gridColumn: theaterWide ? '1 / -1' : 'span 2', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div
                  style={{
                    borderRadius: 16,
                    overflow: 'hidden',
                    background: '#000',
                    border: '1px solid #26314E',
                    boxShadow: '0 20px 54px rgba(0, 0, 0, 0.65)',
                  }}
                >
                  {(activeYtId || activeVimeoId) && (
                    <div
                      style={{
                        height: 34,
                        padding: '0 12px',
                        background: 'linear-gradient(90deg, #090D1A 0%, #11182E 100%)',
                        borderBottom: '1px solid #26314E',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                      }}
                    >
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '2px 9px 2px 5px',
                          borderRadius: 999,
                          background: 'rgba(116, 102, 245, 0.2)',
                          border: '1px solid rgba(116, 102, 245, 0.6)',
                        }}
                      >
                        <span
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: 5,
                            background: 'linear-gradient(135deg, #7466F5, #21C9B7)',
                            color: '#FFF',
                            fontSize: 11,
                            fontWeight: 900,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          V
                        </span>
                        <span style={{ fontSize: 11, fontWeight: 900, color: '#FFF' }}>VibeLoop</span>
                      </div>
                    </div>
                  )}
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      aspectRatio: '16 / 9',
                      maxHeight: theaterWide ? 620 : 500,
                      background: '#000',
                    }}
                  >
                  {activeYtId ? (
                    <iframe
                      key={`yt-${activeYtId}`}
                      src={`https://www.youtube-nocookie.com/embed/${activeYtId}?autoplay=1&rel=0&modestbranding=1`}
                      title={activeVideo.caption || 'VL Tube Video'}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
                    />
                  ) : activeVimeoId ? (
                    <iframe
                      key={`vm-${activeVimeoId}`}
                      src={`https://player.vimeo.com/video/${activeVimeoId}?autoplay=1`}
                      title={activeVideo.caption || 'VL Tube Video'}
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                      style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
                    />
                  ) : (
                    <>
                      <video
                        key={activeVideo.id}
                        src={activeVideo.videoUrl}
                        poster={getCardThumb(activeVideo) || undefined}
                        controls
                        autoPlay
                        playsInline
                        onEnded={handleVideoEnded}
                        style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: 12,
                          right: 14,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '4px 10px 4px 6px',
                          borderRadius: 999,
                          background: 'rgba(10, 14, 26, 0.80)',
                          border: '1px solid rgba(116, 102, 245, 0.65)',
                          backdropFilter: 'blur(8px)',
                          pointerEvents: 'none',
                          zIndex: 10,
                        }}
                      >
                        <span
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 6,
                            background: 'linear-gradient(135deg, #7466F5, #21C9B7)',
                            color: '#FFF',
                            fontSize: 12,
                            fontWeight: 900,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          V
                        </span>
                        <span style={{ fontSize: 11.5, fontWeight: 900, color: '#FFF' }}>VibeLoop</span>
                      </div>
                    </>
                  )}
                  </div>
                </div>

                {/* Video Title & Theater Toggle */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <h2 style={{ margin: 0, fontSize: 19, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
                    {activeLinkedProd?.title || activeVideo.caption?.split(' #')[0] || 'VibeLoop Featured Broadcast'}
                  </h2>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {upNextQueue.length > 0 && (
                      <button
                        type="button"
                        onClick={() => selectVideoAndScroll(upNextQueue[0].id)}
                        title="Skip to next video in queue"
                        style={{
                          padding: '6px 10px',
                          borderRadius: 8,
                          border: '1px solid rgba(52, 211, 153, 0.5)',
                          background: 'rgba(16, 185, 129, 0.14)',
                          color: '#6EE7B7',
                          fontSize: 11.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ⏭ Next
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setTheaterWide((w) => !w)}
                      title="Toggle Theater Wide Mode"
                      style={{
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: '1px solid #334155',
                        background: '#161D30',
                        color: '#CBD5E1',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {theaterWide ? '◧ Split View' : '⬜ Theater Mode'}
                    </button>
                  </div>
                </div>

                {/* Channel Bar + YouTube Action Pills */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        background: 'linear-gradient(135deg, #6366F1, #10B981)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: 16,
                        color: '#FFFFFF',
                      }}
                    >
                      {activeCreator.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 900, color: '#FFFFFF' }}>
                        @{activeCreator} <span style={{ color: '#38BDF8', fontSize: 11 }}>✓</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#94A3B8' }}>
                        {formatCompactCount(Number(activeVideo.viewsCount || 12400))} views ·{' '}
                        {formatDurationBadge(activeVideo.duration)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSubscribe(activeCreator)}
                      style={{
                        marginLeft: 6,
                        padding: '8px 16px',
                        borderRadius: 999,
                        border: isSubscribed ? '1px solid #334155' : 'none',
                        background: isSubscribed ? '#1E293B' : '#FFFFFF',
                        color: isSubscribed ? '#E2E8F0' : '#0B0F1A',
                        fontSize: 12.5,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      {isSubscribed ? '🔔 Subscribed' : 'Subscribe'}
                    </button>
                  </div>

                  {/* Like, Watch Later, Share, Buy Featured Product */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => toggleLike(activeVideo.id)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 999,
                        border: isLiked ? '1px solid #38BDF8' : '1px solid #2A3554',
                        background: isLiked ? 'rgba(56, 189, 248, 0.18)' : '#171E31',
                        color: isLiked ? '#7DD3FC' : '#F8FAFC',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      👍 {formatCompactCount(Number(activeVideo.likesCount || 0) + (isLiked ? 1 : 0))}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWatchLater(activeVideo.id)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 999,
                        border: isSaved ? '1px solid #F59E0B' : '1px solid #2A3554',
                        background: isSaved ? 'rgba(245, 158, 11, 0.18)' : '#171E31',
                        color: isSaved ? '#FCD34D' : '#F8FAFC',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {isSaved ? '✓ Saved' : '🔖 Watch Later'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const shareUrl = `${window.location.origin}/v/${encodeURIComponent(activeVideo.id)}`;
                        navigator.clipboard?.writeText(shareUrl).catch(() => {});
                        onNotify('🔗 Copied shareable VL Tube video link!');
                      }}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 999,
                        border: '1px solid #2A3554',
                        background: '#171E31',
                        color: '#F8FAFC',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ↗ Share
                    </button>
                    {activeLinkedProd && (
                      <button
                        type="button"
                        onClick={() => handleProductCta(activeLinkedProd)}
                        style={{
                          padding: '8px 16px',
                          borderRadius: 999,
                          border: 'none',
                          background:
                            activeLinkedProd.brand === 'BAZAAR EAT'
                              ? 'linear-gradient(90deg, #F97316, #EA580C)'
                              : 'linear-gradient(90deg, #10B981, #059669)',
                          color: activeLinkedProd.brand === 'BAZAAR EAT' ? '#FFFFFF' : '#042F2E',
                          fontSize: 12.5,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        {activeLinkedProd.brand === 'BAZAAR EAT'
                          ? `🍽️ Order Fresh ($${Number(activeLinkedProd.priceUsd || 0).toFixed(2)}) →`
                          : `⚡ Features & Pay ($${Number(activeLinkedProd.priceUsd || 0).toFixed(2)}) →`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Expandable Description Box */}
                <div
                  onClick={() => setDescExpanded((e) => !e)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: '#141A2B',
                    border: '1px solid #222B45',
                    fontSize: 12.5,
                    color: '#CBD5E1',
                    lineHeight: 1.5,
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontWeight: 800, color: '#E2E8F0', marginBottom: 4 }}>
                    {formatCompactCount(Number(activeVideo.viewsCount || 12400))} views · Widescreen HD
                  </div>
                  <div
                    style={
                      descExpanded
                        ? undefined
                        : {
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }
                    }
                  >
                    {activeVideo.caption}
                  </div>
                  <div style={{ marginTop: 6, fontSize: 11, fontWeight: 800, color: '#5EEAD4' }}>
                    {descExpanded ? 'Show less ▲' : 'Show more ▼'}
                  </div>
                </div>
              </div>

              {/* Right: Up Next Autoplay Queue */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 16,
                  background: '#111626',
                  border: '1px solid #232D48',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  maxHeight: theaterWide ? 'none' : 660,
                  overflowY: theaterWide ? 'visible' : 'auto',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 13.5, fontWeight: 900, color: '#FFFFFF' }}>
                    Up Next Queue
                  </div>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: '#94A3B8',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={autoplayNext}
                      onChange={(e) => setAutoplayNext(e.target.checked)}
                    />
                    <span>Autoplay</span>
                  </label>
                </div>

                {upNextQueue.map((item: any) => {
                  const lp = item?.linkedProduct;
                  const thumb = getCardThumb(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectVideoAndScroll(item.id)}
                      style={{
                        display: 'flex',
                        gap: 10,
                        padding: 6,
                        borderRadius: 10,
                        border: '1px solid transparent',
                        background: '#161D30',
                        color: '#F8FAFC',
                        textAlign: 'left',
                        cursor: 'pointer',
                        alignItems: 'center',
                      }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          width: 122,
                          aspectRatio: '16 / 9',
                          borderRadius: 8,
                          overflow: 'hidden',
                          background: '#000',
                          flexShrink: 0,
                        }}
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={lp?.title || item.caption || 'Clip'}
                            onError={(e) => {
                              e.currentTarget.src =
                                'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80';
                            }}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        ) : (
                          <video
                            src={item.videoUrl}
                            muted
                            playsInline
                            preload="metadata"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        )}
                        <span
                          style={{
                            position: 'absolute',
                            right: 4,
                            bottom: 4,
                            padding: '1px 5px',
                            borderRadius: 4,
                            background: 'rgba(0,0,0,0.82)',
                            color: '#FFFFFF',
                            fontSize: 9.5,
                            fontWeight: 800,
                          }}
                        >
                          {formatDurationBadge(item.duration)}
                        </span>
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            color: '#FFFFFF',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            lineHeight: 1.3,
                          }}
                        >
                          {lp?.title || item.caption?.split(' #')[0] || 'VibeLoop Video'}
                        </div>
                        <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 3 }}>
                          @{item.creatorUsername || 'vibeloop'} · {formatCompactCount(Number(item.viewsCount || 4200))} views
                        </div>
                        {lp?.priceUsd != null && (
                          <div style={{ fontSize: 10.5, color: '#6EE7B7', fontWeight: 800, marginTop: 2 }}>
                            ⚡ ${Number(lp.priceUsd).toFixed(2)}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* YOUTUBE-STYLE 4-COLUMN BROWSE GRID + LOAD MORE */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: '#FFFFFF' }}>
                {hubMode === 'music'
                  ? `🎧 Music, Beats & Live Audio (${filteredVideos.length})`
                  : category === 'watch_later'
                  ? `🔖 Your Watch Later Library (${filteredVideos.length})`
                  : `📺 Browse VL Tube (${filteredVideos.length} Videos)`}
              </h3>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))',
                gap: 14,
              }}
            >
              {filteredVideos.slice(0, visibleLimit).map((v: any) => {
                const lp = v?.linkedProduct;
                const saved = watchLaterSet.has(v.id);
                const thumb = getCardThumb(v);
                return (
                  <div
                    key={v.id}
                    style={{
                      borderRadius: 14,
                      overflow: 'hidden',
                      background: '#13192B',
                      border: activeVideo?.id === v.id ? '1.5px solid #EF4444' : '1px solid #222C47',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div
                      onClick={() => selectVideoAndScroll(v.id)}
                      style={{ position: 'relative', aspectRatio: '16 / 9', background: '#000', cursor: 'pointer' }}
                    >
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={lp?.title || v.caption || 'Video'}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src =
                              'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80';
                          }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : (
                        <video
                          src={v.videoUrl}
                          muted
                          playsInline
                          preload="metadata"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      )}
                      <span
                        style={{
                          position: 'absolute',
                          right: 8,
                          bottom: 8,
                          padding: '2px 6px',
                          borderRadius: 5,
                          background: 'rgba(0, 0, 0, 0.85)',
                          color: '#FFFFFF',
                          fontSize: 10.5,
                          fontWeight: 800,
                        }}
                      >
                        {formatDurationBadge(v.duration)}
                      </span>
                      {lp?.priceUsd != null && (
                        <span
                          style={{
                            position: 'absolute',
                            left: 8,
                            bottom: 8,
                            padding: '2px 7px',
                            borderRadius: 999,
                            background: lp.brand === 'BAZAAR EAT' ? 'rgba(249,115,22,0.94)' : 'rgba(16, 185, 129, 0.92)',
                            color: lp.brand === 'BAZAAR EAT' ? '#FFFFFF' : '#042F2E',
                            fontSize: 10.5,
                            fontWeight: 900,
                          }}
                        >
                          ${Number(lp.priceUsd).toFixed(2)}
                        </span>
                      )}
                    </div>

                    <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                      <div
                        onClick={() => selectVideoAndScroll(v.id)}
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: '#FFFFFF',
                          cursor: 'pointer',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          lineHeight: 1.35,
                        }}
                      >
                        {lp?.title || v.caption?.split(' #')[0] || 'VibeLoop Video'}
                      </div>
                      <div style={{ fontSize: 11, color: '#94A3B8' }}>
                        @{v.creatorUsername || 'vibeloop'} · {formatCompactCount(Number(v.viewsCount || 5800))} views
                      </div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 'auto', paddingTop: 4 }}>
                        <button
                          type="button"
                          onClick={() => selectVideoAndScroll(v.id)}
                          style={{
                            flex: 1,
                            padding: '6px 8px',
                            borderRadius: 8,
                            border: '1px solid #334155',
                            background: '#1A2238',
                            color: '#F8FAFC',
                            fontSize: 11.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          ▶ Watch
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleWatchLater(v.id)}
                          title="Save to Watch Later"
                          style={{
                            padding: '6px 9px',
                            borderRadius: 8,
                            border: saved ? '1px solid #F59E0B' : '1px solid #334155',
                            background: saved ? 'rgba(245,158,11,0.16)' : '#1A2238',
                            color: saved ? '#FCD34D' : '#CBD5E1',
                            fontSize: 11.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {saved ? '✓' : '🔖'}
                        </button>
                        {lp && (
                          <button
                            type="button"
                            onClick={() => handleProductCta(lp)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              border: 'none',
                              background: lp.brand === 'BAZAAR EAT' ? '#F97316' : '#10B981',
                              color: lp.brand === 'BAZAAR EAT' ? '#FFFFFF' : '#042F2E',
                              fontSize: 11.5,
                              fontWeight: 900,
                              cursor: 'pointer',
                            }}
                          >
                            {lp.brand === 'BAZAAR EAT' ? '🍽️ Order' : '⚡ Buy'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredVideos.length > visibleLimit && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setVisibleLimit((n) => n + 48)}
                  style={{
                    padding: '10px 24px',
                    borderRadius: 999,
                    border: '1px solid #38BDF8',
                    background: 'rgba(56, 189, 248, 0.14)',
                    color: '#7DD3FC',
                    fontSize: 13,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  Load More Videos ({filteredVideos.length - visibleLimit} remaining) ↓
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
