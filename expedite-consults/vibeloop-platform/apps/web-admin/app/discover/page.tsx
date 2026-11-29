'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AppNav from '../components/AppNav';
import { getVideoFilterCss } from '@/lib/video-effects';

type Tab = 'all' | 'videos' | 'creators' | 'hashtags';
const EMPTY = {
  pillars: [] as any[],
  trending: [] as any[],
  hashtags: [] as any[],
  creators: [] as any[],
  videos: [] as any[],
  spotlight: [] as any[],
  totals: { videos: 0, creators: 0, hashtags: 0 },
  nextCursor: null as number | null,
  suggestions: null as any,
};

export default function DiscoverPage() {
  const [session, setSession] = useState<any>({ authenticated: false, profile: null });
  const [unreadCount, setUnreadCount] = useState(0);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [tab, setTab] = useState<Tab>('all');
  const [pillar, setPillar] = useState('all');
  const [data, setData] = useState<any>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showAllTrending, setShowAllTrending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Start from ?q= / ?tag= links (hashtag taps elsewhere in the app)
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const initialQ = sp.get('q') || sp.get('tag') || '';
    if (initialQ) {
      setQuery(initialQ);
      setDebouncedQuery(initialQ);
    }
    fetch('/api/v1/auth').then((r) => r.json()).then(setSession).catch(() => {});
    fetch('/api/v1/notifications').then((r) => r.json()).then((n) => setUnreadCount(n.unreadCount || 0)).catch(() => {});
  }, []);

  // Search waits for a short pause in typing
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const buildUrl = useCallback(
    (cursor: number) =>
      `/api/v1/discover?q=${encodeURIComponent(debouncedQuery)}&type=${tab}&pillar=${encodeURIComponent(pillar)}&cursor=${cursor}&limit=12`,
    [debouncedQuery, tab, pillar]
  );

  const load = useCallback(async () => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoading(true);
    try {
      const res = await fetch(buildUrl(0), { signal: ac.signal });
      setData(await res.json());
    } catch (e: any) {
      if (e?.name !== 'AbortError') notify('Could not load results — check your connection.');
    } finally {
      if (!ac.signal.aborted) setLoading(false);
    }
  }, [buildUrl]);

  useEffect(() => {
    load();
  }, [load]);

  const loadMore = async () => {
    if (data.nextCursor == null || loadingMore) return;
    setLoadingMore(true);
    try {
      const out = await (await fetch(buildUrl(data.nextCursor))).json();
      setData((prev: any) => ({
        ...prev,
        videos: [...prev.videos, ...out.videos],
        creators: tab === 'creators' ? [...prev.creators, ...out.creators] : prev.creators,
        nextCursor: out.nextCursor,
      }));
    } finally {
      setLoadingMore(false);
    }
  };

  const toggleFollowCreator = async (creatorId: string, username: string) => {
    const res = await fetch('/api/v1/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_follow', creatorId }),
    });
    const out = await res.json();
    if (!res.ok) {
      notify(out.error || 'Sign in first to follow creators');
      return;
    }
    notify(out.following ? `Following @${username}` : `Unfollowed @${username}`);
    load();
  };

  const searching = debouncedQuery.length > 0;
  const t = data.totals || EMPTY.totals;
  const browseAll = !searching && tab === 'all';
  // In browse mode, put videos first and keep creators to one short row (full list lives on the Creators tab)
  const ord = (n: number): React.CSSProperties | undefined => (browseAll ? { order: n } : undefined);
  // Avoid showing the same person twice on the browse screen (spotlight row + "creators to follow")
  const spotIds = new Set((data.spotlight || []).map((c: any) => c.userId));
  const hasSpotlight = (data.spotlight || []).length > 0;
  const shownCreators: any[] = browseAll
    ? hasSpotlight
      ? []
      : (data.creators || []).slice(0, 4)
    : data.creators || [];
  const nothing = searching && !loading && t.videos === 0 && t.creators === 0 && t.hashtags === 0;
  const tabs: Array<{ id: Tab; label: string; n?: number }> = [
    { id: 'all', label: 'Top' },
    { id: 'videos', label: 'Videos', n: searching ? t.videos : undefined },
    { id: 'creators', label: 'Creators', n: searching ? t.creators : undefined },
    { id: 'hashtags', label: 'Hashtags', n: searching ? t.hashtags : undefined },
  ];

  const HashChip = ({ h }: { h: any }) => (
    <button
      type="button"
      onClick={() => {
        setQuery(`#${h.tag}`);
        setTab('all');
      }}
      style={chipStyle}
    >
      #{h.tag}
      {h.count > 0 ? <span style={{ color: '#A8AEC2', fontWeight: 600 }}> · {h.count}</span> : null}
    </button>
  );

  const CreatorCard = ({ c }: { c: any }) => (
    <div style={creatorCardStyle}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Link href={`/u/${encodeURIComponent(c.username)}`} aria-label={`Open @${c.username}`} style={{ ...avatarStyle, borderColor: c.avatarColor, overflow: 'hidden' }}>
          {c.avatarUrl ? (
            <img src={c.avatarUrl} alt={c.displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            (c.displayName || c.username)[0]?.toUpperCase()
          )}
        </Link>
        <div style={{ minWidth: 0 }}>
          <Link href={`/u/${encodeURIComponent(c.username)}`} style={creatorNameStyle}>
            {c.displayName}
          </Link>
          <div style={{ fontSize: 12, color: '#A8AEC2', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            @{c.username}
          </div>
          <div style={{ fontSize: 12, color: '#8B91A8', marginTop: 1 }}>
            {c.followersCount} {c.followersCount === 1 ? 'follower' : 'followers'}
          </div>
        </div>
      </div>
      {c.bio ? <p style={bioStyle}>{c.bio}</p> : null}
      {!c.isSelf && (
        <button
          type="button"
          onClick={() => toggleFollowCreator(c.userId, c.username)}
          style={{
            padding: '10px 12px',
            minHeight: 44,
            borderRadius: 12,
            border: c.isFollowed ? '1px solid #34394C' : 'none',
            background: c.isFollowed ? '#282D40' : '#7466F5',
            color: c.isFollowed ? '#9D95FF' : '#FFFFFF',
            fontSize: 13,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          {c.isFollowed ? 'Following ✓' : 'Follow'}
        </button>
      )}
    </div>
  );

  const VideoCard = ({ v }: { v: any }) => (
    <Link href={`/?v=${encodeURIComponent(v.id)}`} aria-label={`Watch: ${v.caption}`} style={videoCardStyle(v)}>
      {v.videoUrl && (
        <video
          src={v.videoUrl}
          poster={v.coverUrl || undefined}
          muted
          loop
          playsInline
          preload="metadata"
          onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
          onMouseLeave={(e) => {
            e.currentTarget.pause();
            e.currentTarget.currentTime = 0;
          }}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: getVideoFilterCss(v.filterPreset),
          }}
        />
      )}
      <div style={{ position: 'relative', zIndex: 2, padding: 10, display: 'flex', justifyContent: 'space-between' }}>
        <span style={pillStyle}>@{v.creatorUsername}</span>
        <span style={{ ...pillStyle, color: '#9D95FF' }}>{v.duration}s</span>
      </div>
      <div style={{ position: 'relative', zIndex: 2, padding: 12, background: 'linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0.4), transparent)' }}>
        <div style={captionStyle}>{v.caption}</div>
        {(v.viewsCount > 0 || v.likesCount > 0) && (
          <div style={{ display: 'flex', gap: 12, fontSize: 12, color: '#A8AEC2', marginTop: 6, fontWeight: 700 }}>
            {v.viewsCount > 0 && <span>▷ {v.viewsCount}</span>}
            {v.likesCount > 0 && <span>♥ {v.likesCount}</span>}
          </div>
        )}
      </div>
    </Link>
  );

  const SectionTitle = ({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '4px 0 10px' }}>
      <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>{children}</h2>
      {right}
    </div>
  );

  return (
    <div className="vl-root" style={{ minHeight: '100vh', background: '#10131D', color: '#FAFAFA', display: 'flex', flexDirection: 'column' }}>
      <header
        className="vl-header"
        style={{
          height: 64,
          borderBottom: '1px solid #2C3144',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          background: '#10131D',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#FAFAFA' }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: '#7466F5', color: '#FFF', fontWeight: 900, fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>V</div>
          <span style={{ fontWeight: 800, fontSize: 19, letterSpacing: -0.3 }}>VibeLoop</span>
        </Link>

        <div className="vl-search" style={{ flex: 1, maxWidth: 480, position: 'relative' }}>
          <input
            type="search"
            aria-label="Search videos, creators and hashtags"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos, creators, #hashtags…"
            style={{ width: '100%', padding: '11px 38px 11px 16px', borderRadius: 999, border: '1px solid #34394C', background: '#1C2030', color: '#FAFAFA', fontSize: 14, boxSizing: 'border-box' }}
          />
          {query && (
            <button type="button" aria-label="Clear search" onClick={() => setQuery('')} style={{ position: 'absolute', right: 6, top: 4, width: 36, height: 36, background: 'none', border: 'none', color: '#A8AEC2', cursor: 'pointer', fontSize: 15 }}>
              ✕
            </button>
          )}
        </div>

        <div className="vl-actions" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {session.authenticated ? (
            <Link href="/profile" style={{ padding: '8px 14px', minHeight: 40, boxSizing: 'border-box', borderRadius: 999, background: '#1C2030', border: '1px solid #34394C', color: '#FAFAFA', textDecoration: 'none', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center' }}>
              @{session.profile?.username}
            </Link>
          ) : (
            <Link href="/auth" style={{ padding: '9px 16px', borderRadius: 999, background: '#1C2030', border: '1px solid #7466F5', color: '#9D95FF', textDecoration: 'none', fontSize: 13, fontWeight: 700 }}>
              Sign In
            </Link>
          )}
        </div>
      </header>

      {toast && (
        <div role="status" style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 80, padding: '12px 18px', borderRadius: 12, background: '#1C2030', border: '1px solid #7466F5', color: '#FAFAFA', fontSize: 13, fontWeight: 600, boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
          {toast}
        </div>
      )}

      <div style={{ flex: 1, maxWidth: 1240, width: '100%', margin: '0 auto', padding: '20px', display: 'grid', gridTemplateColumns: '210px 1fr', gap: 24, alignItems: 'start' }}>
        <AppNav active="discover" unreadCount={unreadCount} />

        <main style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
          {/* Result type tabs */}
          <div role="tablist" aria-label="Result type" className="vl-no-scrollbar" style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
            {tabs.map((x) => (
              <button
                key={x.id}
                type="button"
                role="tab"
                aria-selected={tab === x.id}
                onClick={() => setTab(x.id)}
                style={{
                  padding: '10px 16px',
                  minHeight: 44,
                  borderRadius: 999,
                  border: tab === x.id ? 'none' : '1px solid #34394C',
                  background: tab === x.id ? '#7466F5' : '#1C2030',
                  color: tab === x.id ? '#FFFFFF' : '#E4E4E7',
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {x.label}
                {x.n !== undefined ? <span style={{ opacity: 0.8, fontWeight: 600 }}> · {x.n}</span> : null}
              </button>
            ))}
            {loading && <span aria-live="polite" style={{ alignSelf: 'center', fontSize: 12, color: '#A8AEC2', marginLeft: 6 }}>Searching…</span>}
          </div>

          {/* ---------- Browse mode (empty search): trending, spotlight, topics ---------- */}
          {!searching && tab !== 'hashtags' && (
            <>
              {(data.pillars || []).length > 0 && (
                <div className="vl-no-scrollbar" style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
                  <button type="button" onClick={() => setPillar('all')} style={pillarBtnStyle(pillar === 'all')}>All topics</button>
                  {(data.pillars || []).map((p: any) => (
                    <button key={p.id} type="button" onClick={() => setPillar(p.id)} style={pillarBtnStyle(pillar === p.id)}>
                      {p.label}
                    </button>
                  ))}
                </div>
              )}

              {tab === 'all' && (data.trending || []).length > 0 && (
                <section style={ord(1)}>
                  <SectionTitle
                    right={
                      (data.trending || []).length > 8 ? (
                        <button type="button" onClick={() => setShowAllTrending((s) => !s)} style={linkBtn}>
                          {showAllTrending ? 'Show less' : `Show all ${(data.trending || []).length}`}
                        </button>
                      ) : undefined
                    }
                  >
                    Trending now
                  </SectionTitle>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(showAllTrending ? data.trending || [] : (data.trending || []).slice(0, 8)).map((h: any) => (
                      <HashChip key={h.tag} h={h} />
                    ))}
                  </div>
                </section>
              )}

              {tab === 'all' && (data.spotlight || []).length > 0 && (
                <section style={ord(3)}>
                  <SectionTitle
                    right={
                      <button type="button" onClick={() => setTab('creators')} style={linkBtn}>
                        See all creators
                      </button>
                    }
                  >
                    ✨ New creators to meet
                  </SectionTitle>
                  <div className="vl-no-scrollbar" style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 }}>
                    {(data.spotlight || []).map((c: any) => (
                      <div key={c.userId} style={{ minWidth: 240, flex: '0 0 240px' }}>
                        <CreatorCard c={c} />
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {/* ---------- No results → alternatives ---------- */}
          {nothing && (
            <section style={{ padding: 28, borderRadius: 18, background: '#1C2030', border: '1px solid #2C3144', textAlign: 'center' }}>
              <div style={{ fontSize: 40 }} aria-hidden="true">🔎</div>
              <h2 style={{ margin: '6px 0 4px', fontSize: 18 }}>No results for “{debouncedQuery}”</h2>
              <p style={{ margin: 0, color: '#A8AEC2', fontSize: 14 }}>Check the spelling, or try a shorter or more general word.</p>
              {data.suggestions?.hashtags?.length > 0 && (
                <div style={{ marginTop: 18 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>Try these instead</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                    {data.suggestions.hashtags.map((h: any) => <HashChip key={h.tag} h={h} />)}
                  </div>
                </div>
              )}
              {data.suggestions?.creators?.length > 0 && (
                <div style={{ marginTop: 18, textAlign: 'left' }}>
                  <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, textAlign: 'center' }}>Creators you might like</div>
                  <div style={gridStyle(235)}>
                    {data.suggestions.creators.slice(0, 3).map((c: any) => <CreatorCard key={c.userId} c={c} />)}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ---------- Creators ---------- */}
          {!nothing && (tab === 'all' || tab === 'creators') && shownCreators.length > 0 && (
            <section style={ord(4)}>
              <SectionTitle right={browseAll ? <button type="button" onClick={() => setTab('creators')} style={linkBtn}>See all creators</button> : tab === 'all' && searching && t.creators > 6 ? <button type="button" onClick={() => setTab('creators')} style={linkBtn}>See all {t.creators}</button> : undefined}>
                {searching ? 'Creators' : 'Creators to follow'}
              </SectionTitle>
              <div style={gridStyle(235)}>
                {shownCreators.map((c: any) => <CreatorCard key={c.userId} c={c} />)}
              </div>
            </section>
          )}

          {/* ---------- Hashtags ---------- */}
          {!nothing && (tab === 'hashtags' || (tab === 'all' && searching)) && (data.hashtags || []).length > 0 && (
            <section>
              <SectionTitle>Hashtags</SectionTitle>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(data.hashtags || []).map((h: any) => <HashChip key={h.tag} h={h} />)}
              </div>
            </section>
          )}

          {/* ---------- Videos ---------- */}
          {!nothing && (tab === 'all' || tab === 'videos') && (
            <section style={ord(2)}>
              <SectionTitle right={tab === 'all' && searching && t.videos > 12 ? <button type="button" onClick={() => setTab('videos')} style={linkBtn}>See all {t.videos}</button> : undefined}>
                {searching ? 'Videos' : 'Explore videos'}
              </SectionTitle>
              {(data.videos || []).length === 0 && !loading ? (
                <div style={{ padding: 36, borderRadius: 18, background: '#1C2030', border: '1px solid #2C3144', textAlign: 'center', color: '#A8AEC2', fontSize: 14 }}>
                  {searching ? 'No videos match yet.' : pillar !== 'all' ? 'No videos in this topic yet — be the first to post one!' : 'No videos yet — be the first to post one!'}
                </div>
              ) : (
                <div style={gridStyle(220)}>
                  {(data.videos || []).map((v: any) => <VideoCard key={v.id} v={v} />)}
                </div>
              )}
            </section>
          )}

          {!nothing && data.nextCursor != null && (tab === 'videos' || tab === 'creators' || tab === 'all') && (
            <div style={{ textAlign: 'center', ...(ord(2) || {}) }}>
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                style={{ padding: '12px 28px', minHeight: 44, borderRadius: 999, border: '1px solid #34394C', background: '#1C2030', color: '#FAFAFA', fontWeight: 800, fontSize: 14, cursor: loadingMore ? 'wait' : 'pointer' }}
              >
                {loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}

          {!nothing && !loading && tab === 'hashtags' && (data.hashtags || []).length === 0 && (
            <div style={{ padding: 36, borderRadius: 18, background: '#1C2030', border: '1px solid #2C3144', textAlign: 'center', color: '#A8AEC2' }}>No hashtags found.</div>
          )}
        </main>
      </div>
    </div>
  );
}

const gridStyle = (min: number): React.CSSProperties => ({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(${min === 220 ? '240px' : '235px'}, 1fr))`,
  gap: 12,
});

const chipStyle: React.CSSProperties = {
  padding: '9px 14px',
  minHeight: 40,
  borderRadius: 999,
  border: '1px solid #34394C',
  background: '#282D40',
  color: '#E4E4E7',
  fontSize: 13,
  fontWeight: 800,
  cursor: 'pointer',
};

const linkBtn: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#9D95FF',
  fontWeight: 800,
  fontSize: 13,
  cursor: 'pointer',
  minHeight: 36,
};

const creatorCardStyle: React.CSSProperties = {
  padding: 16,
  borderRadius: 16,
  background: '#1C2030',
  border: '1px solid #2C3144',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  height: '100%',
  boxSizing: 'border-box',
};

const avatarStyle: React.CSSProperties = {
  width: 46,
  height: 46,
  borderRadius: 23,
  border: '2px solid #7466F5',
  background: '#10131D',
  color: '#FAFAFA',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 900,
  fontSize: 17,
  textDecoration: 'none',
  flexShrink: 0,
};

const creatorNameStyle: React.CSSProperties = {
  color: '#FAFAFA',
  fontWeight: 800,
  fontSize: 14,
  textDecoration: 'none',
  display: 'block',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

const bioStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 12,
  color: '#D4D4D8',
  lineHeight: 1.4,
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
};

const videoCardStyle = (v: any): React.CSSProperties => ({
  height: 320,
  borderRadius: 16,
  overflow: 'hidden',
  position: 'relative',
  border: '1px solid #34394C',
  background: `linear-gradient(155deg, hsl(${v.hue1 || 250},60%,24%), hsl(${v.hue2 || 220},60%,12%), #10131D)`,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  textDecoration: 'none',
  color: '#FAFAFA',
});

const pillStyle: React.CSSProperties = {
  fontSize: 11,
  padding: '3px 8px',
  borderRadius: 999,
  background: 'rgba(0,0,0,0.65)',
  color: '#FAFAFA',
  fontWeight: 700,
};

const captionStyle: React.CSSProperties = {
  fontSize: 13,
  color: '#F4F4F5',
  lineHeight: 1.35,
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
};

const pillarBtnStyle = (active: boolean): React.CSSProperties => ({
  padding: '9px 14px',
  minHeight: 40,
  borderRadius: 999,
  border: active ? 'none' : '1px solid #34394C',
  background: active ? 'rgba(116, 102, 245, 0.22)' : '#1C2030',
  color: active ? '#C9C4FF' : '#E4E4E7',
  fontWeight: 800,
  fontSize: 13,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  outline: active ? '1px solid #7466F5' : 'none',
});
