'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { awardVibeLoopCoins } from '@/lib/vibeloop-coins-engine';

export interface CuratedTubeChannel {
  id: string;
  name: string;
  curatorHandle: string;
  description: string;
  categoryBadge: string;
  followersCount: number;
  curatorCoinsEarned: number;
  videoIds: string[];
  customVideos?: any[];
  createdAt: string;
}

const CURATED_CHANNELS_KEY = 'vl_curated_tube_channels_v1';
const FOLLOWED_CHANNELS_KEY = 'vl_followed_curated_channels_v1';

export function CuratedChannelsHub({
  videos,
  onPlayVideo,
  onNotify,
}: {
  videos: any[];
  onPlayVideo: (video: any) => void;
  onNotify: (msg: string) => void;
}) {
  const [userChannels, setUserChannels] = useState<CuratedTubeChannel[]>([]);
  const [followedIds, setFollowedIds] = useState<Record<string, boolean>>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [curatorInput, setCuratorInput] = useState('creator');
  const [descInput, setDescInput] = useState('');
  const [badgeInput, setBadgeInput] = useState('🎬 Cinema');
  const [selectedVidIds, setSelectedVidIds] = useState<string[]>([]);
  const [pasteYtUrl, setPasteYtUrl] = useState('');
  const [pastedCustomVideos, setPastedCustomVideos] = useState<any[]>([]);
  const [resolvingYt, setResolvingYt] = useState(false);
  const [vidFilter, setVidFilter] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CURATED_CHANNELS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setUserChannels(parsed);
      }
      const fRaw = localStorage.getItem(FOLLOWED_CHANNELS_KEY);
      if (fRaw) setFollowedIds(JSON.parse(fRaw));
    } catch {}
  }, []);

  // Build 4 vibrant community-curated starter channels backed by real VL Tube videos
  const starterChannels = useMemo<CuratedTubeChannel[]>(() => {
    const valid = (videos || []).filter((v) => v?.id && v?.videoUrl);
    const pick = (rx: RegExp, fallbackStart: number) => {
      const matched = valid.filter((v) => rx.test(`${v.id} ${v.caption || ''} ${(v.hashtags || []).join(' ')}`.toLowerCase()));
      const list = matched.length >= 3 ? matched.slice(0, 8) : valid.slice(fallbackStart, fallbackStart + 6);
      return list.map((v) => String(v.id));
    };
    return [
      {
        id: 'curated-nollywood-2026',
        name: 'Top 2026 Nollywood & Global Thrillers',
        curatorHandle: '@amara_curates',
        description: 'Hand-picked full-length Nollywood & international thrillers — perfect for weekend bingeing.',
        categoryBadge: '🌍 Nollywood & Cinema',
        followersCount: 1420,
        curatorCoinsEarned: 680,
        videoIds: pick(/nollywood|movie|thriller|film|cinema|afro/, 0),
        createdAt: '2026-12-01T00:00:00Z',
      },
      {
        id: 'curated-afrobeats-study',
        name: 'Late-Night Afrobeats, COLORS & Lo-Fi Sessions',
        curatorHandle: '@kwame_beats',
        description: 'Non-stop studio performances, Afrobeats live sets, and chill late-night focus grooves.',
        categoryBadge: '🎵 Music & Sessions',
        followersCount: 985,
        curatorCoinsEarned: 520,
        videoIds: pick(/music|afro|colors|boiler|concert|dj|beat|lofi/, 8),
        createdAt: '2026-12-05T00:00:00Z',
      },
      {
        id: 'curated-founders-ai',
        name: 'Startup Founders, Space & AI Builders Queue',
        curatorHandle: '@alex_builds',
        description: 'Inspiring engineering documentaries, NASA space missions, and AI creator studio showcases.',
        categoryBadge: '💻 Tech & AI',
        followersCount: 740,
        curatorCoinsEarned: 410,
        videoIds: pick(/tech|ai|nasa|space|code|setup|desk|scifi/, 16),
        createdAt: '2026-12-10T00:00:00Z',
      },
      {
        id: 'curated-culinary-eats',
        name: 'Weekend Culinary, Jollof & Organic Kitchen Marathon',
        curatorHandle: '@chef_zara',
        description: 'Mouth-watering African, Caribbean, and organic kitchen showcases paired with Bazaar Eat.',
        categoryBadge: '🍽️ Culinary & Eats',
        followersCount: 830,
        curatorCoinsEarned: 495,
        videoIds: pick(/food|jollof|eat|cook|chef|organic|chai|kitchen/, 24),
        createdAt: '2026-12-12T00:00:00Z',
      },
    ];
  }, [videos]);

  const byId = useMemo(() => {
    const m = new Map<string, any>();
    for (const v of videos || []) {
      if (v?.id) m.set(String(v.id), v);
    }
    return m;
  }, [videos]);

  const pickerCandidates = useMemo(() => {
    const q = vidFilter.trim().toLowerCase();
    const list = (videos || []).filter((v) => v?.id && v?.videoUrl);
    if (!q) return list.slice(0, 24);
    return list
      .filter((v) => `${v.caption || ''} ${v.creatorUsername || ''}`.toLowerCase().includes(q))
      .slice(0, 24);
  }, [videos, vidFilter]);

  const handleAddYouTubeUrlToDraft = async () => {
    const raw = pasteYtUrl.trim();
    if (!raw) return;
    setResolvingYt(true);
    try {
      const res = await fetch('/api/v1/youtube-growth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resolve_watch_party_url', url: raw }),
      });
      const d = await res.json();
      if (!res.ok || !d?.ok || !d.video) {
        onNotify(d?.error || 'Could not verify that YouTube URL.');
        return;
      }
      setPastedCustomVideos((prev) => [d.video, ...prev.filter((x) => x.id !== d.video.id)]);
      setPasteYtUrl('');
      onNotify(`✅ Added "${d.video.caption.slice(0, 46)}" to your channel draft!`);
    } catch {
      onNotify('Network error resolving YouTube video.');
    } finally {
      setResolvingYt(false);
    }
  };

  const handleCreateChannel = () => {
    const cleanName = nameInput.trim();
    if (!cleanName) {
      onNotify('Give your curated channel a catchy name!');
      return;
    }
    if (selectedVidIds.length === 0 && pastedCustomVideos.length === 0) {
      onNotify('Select at least 1 VL Tube video or paste a YouTube link for your channel.');
      return;
    }
    const handle = `@${curatorInput.trim().replace(/^@/, '').replace(/[^a-zA-Z0-9_]/g, '') || 'curator'}`;
    const newCh: CuratedTubeChannel = {
      id: `curated-user-${Date.now().toString(36)}`,
      name: cleanName.slice(0, 64),
      curatorHandle: handle,
      description: descInput.trim().slice(0, 160) || 'Community-curated VL Tube playlist channel.',
      categoryBadge: badgeInput,
      followersCount: 1,
      curatorCoinsEarned: 50,
      videoIds: selectedVidIds,
      customVideos: pastedCustomVideos,
      createdAt: new Date().toISOString(),
    };
    const next = [newCh, ...userChannels].slice(0, 20);
    setUserChannels(next);
    try {
      localStorage.setItem(CURATED_CHANNELS_KEY, JSON.stringify(next));
    } catch {}

    awardVibeLoopCoins({
      amount: 50,
      reason: `Published Curated Channel "${newCh.name}"`,
      category: 'curator',
      dedupeKey: `curate::${newCh.id}`,
    });

    setNameInput('');
    setDescInput('');
    setSelectedVidIds([]);
    setPastedCustomVideos([]);
    setCreateOpen(false);
    onNotify(`🎉 Published "${newCh.name}" — earned +50 VibeLoop Curator Coins!`);
  };

  const toggleFollow = (id: string, name: string) => {
    setFollowedIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(FOLLOWED_CHANNELS_KEY, JSON.stringify(next));
      } catch {}
      onNotify(next[id] ? `🔔 Following "${name}"!` : `Unfollowed "${name}"`);
      return next;
    });
  };

  const allChannels = [...userChannels, ...starterChannels];

  return (
    <div
      data-vl-curated-channels-hub="true"
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      {/* Hero Banner */}
      <div
        style={{
          padding: '18px 20px',
          borderRadius: 18,
          background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.2), rgba(16, 185, 129, 0.16) 55%, rgba(15, 23, 42, 0.96))',
          border: '1px solid rgba(192, 132, 252, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, color: '#D8B4FE', letterSpacing: '0.06em' }}>
            📚 CURATOR REWARDS PROGRAM · PLAYLISTS THAT PAY
          </div>
          <h2 style={{ margin: '4px 0 4px', fontSize: 20, fontWeight: 900, color: '#FFFFFF' }}>
            Curated Community Channels &amp; Playlists
          </h2>
          <div style={{ fontSize: 12.5, color: '#CBD5E1' }}>
            You don&apos;t have to film videos to earn on VibeLoop — curate public YouTube &amp; VL Tube playlists, grow followers, and earn{' '}
            <strong style={{ color: '#FDE68A' }}>+50 Coins per channel + 5% Bazaar Referral Bonus</strong>!
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen((o) => !o)}
          style={{
            padding: '10px 18px',
            borderRadius: 12,
            border: 'none',
            background: 'linear-gradient(135deg, #A855F7, #10B981)',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 900,
            cursor: 'pointer',
          }}
        >
          {createOpen ? '✕ Close Builder' : '+ Create Curated Channel (+50 Coins)'}
        </button>
      </div>

      {/* Channel Builder Form */}
      {createOpen && (
        <div
          style={{
            padding: 18,
            borderRadius: 16,
            background: '#11182C',
            border: '1.5px solid rgba(168, 85, 247, 0.5)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ fontSize: 14.5, fontWeight: 900, color: '#FFFFFF' }}>
            ✨ Build Your Public Curated Channel
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Channel name (e.g. 'Top 20 Nollywood Thrillers')"
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid #334155',
                background: '#080C17',
                color: '#FFFFFF',
                fontSize: 12.5,
              }}
            />
            <input
              value={curatorInput}
              onChange={(e) => setCuratorInput(e.target.value)}
              placeholder="Your @handle"
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid #334155',
                background: '#080C17',
                color: '#6EE7B7',
                fontSize: 12.5,
              }}
            />
            <select
              value={badgeInput}
              onChange={(e) => setBadgeInput(e.target.value)}
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid #334155',
                background: '#080C17',
                color: '#F8FAFC',
                fontSize: 12.5,
              }}
            >
              <option value="🎬 Cinema">🎬 Cinema &amp; Thrillers</option>
              <option value="🎵 Music">🎵 Music &amp; Beats</option>
              <option value="💻 Tech & AI">💻 Tech, AI &amp; Learning</option>
              <option value="🍽️ Food & Culture">🍽️ Food &amp; Culture</option>
              <option value="🔥 Viral & Comedy">🔥 Viral &amp; Comedy</option>
            </select>
          </div>

          <input
            value={descInput}
            onChange={(e) => setDescInput(e.target.value)}
            placeholder="Short channel description for followers…"
            style={{
              padding: '9px 12px',
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#080C17',
              color: '#F8FAFC',
              fontSize: 12.5,
            }}
          />

          {/* Paste any YouTube URL straight into playlist */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              value={pasteYtUrl}
              onChange={(e) => setPasteYtUrl(e.target.value)}
              placeholder="Optional: paste any YouTube video URL to include in this playlist…"
              style={{
                flex: 1,
                minWidth: 220,
                padding: '8px 12px',
                borderRadius: 9,
                border: '1px solid #334155',
                background: '#080C17',
                color: '#F8FAFC',
                fontSize: 12,
              }}
            />
            <button
              type="button"
              onClick={handleAddYouTubeUrlToDraft}
              disabled={resolvingYt}
              style={{
                padding: '8px 14px',
                borderRadius: 9,
                border: '1px solid rgba(56, 189, 248, 0.5)',
                background: 'rgba(56, 189, 248, 0.16)',
                color: '#BAE6FD',
                fontSize: 12,
                fontWeight: 800,
                cursor: resolvingYt ? 'wait' : 'pointer',
              }}
            >
              {resolvingYt ? '⟳ Adding…' : '+ Add YouTube Video'}
            </button>
          </div>

          {pastedCustomVideos.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {pastedCustomVideos.map((cv) => (
                <span
                  key={cv.id}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: 'rgba(16, 185, 129, 0.18)',
                    border: '1px solid #34D399',
                    color: '#A7F3D0',
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  ✓ {String(cv.caption).slice(0, 36)}
                </span>
              ))}
            </div>
          )}

          {/* Pick existing VL Tube videos */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#CBD5E1' }}>
                Select VL Tube Videos ({selectedVidIds.length} picked)
              </span>
              <input
                value={vidFilter}
                onChange={(e) => setVidFilter(e.target.value)}
                placeholder="Filter videos…"
                style={{
                  width: 190,
                  padding: '5px 10px',
                  borderRadius: 8,
                  border: '1px solid #334155',
                  background: '#080C17',
                  color: '#F8FAFC',
                  fontSize: 11.5,
                }}
              />
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: 7,
                maxHeight: 170,
                overflowY: 'auto',
              }}
            >
              {pickerCandidates.map((v) => {
                const vid = String(v.id);
                const checked = selectedVidIds.includes(vid);
                return (
                  <button
                    key={vid}
                    type="button"
                    onClick={() =>
                      setSelectedVidIds((prev) =>
                        prev.includes(vid) ? prev.filter((x) => x !== vid) : [...prev, vid]
                      )
                    }
                    style={{
                      padding: '7px 10px',
                      borderRadius: 9,
                      border: checked ? '1.5px solid #10B981' : '1px solid #26314E',
                      background: checked ? 'rgba(16, 185, 129, 0.2)' : '#0B1020',
                      color: '#F8FAFC',
                      fontSize: 11.5,
                      fontWeight: 700,
                      textAlign: 'left',
                      cursor: 'pointer',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {checked ? '✓ ' : '+ '}
                    {String(v.caption || 'Video').replace(/#[a-zA-Z0-9_]+/g, '').trim()}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={handleCreateChannel}
              style={{
                padding: '10px 20px',
                borderRadius: 11,
                border: 'none',
                background: 'linear-gradient(135deg, #10B981, #38BDF8)',
                color: '#042F2E',
                fontSize: 12.5,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              🚀 Publish Curated Channel (+50 Coins)
            </button>
          </div>
        </div>
      )}

      {/* Curated Channels Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 14 }}>
        {allChannels.map((ch) => {
          const resolvedVids = [
            ...(ch.customVideos || []),
            ...ch.videoIds.map((id) => byId.get(id)).filter(Boolean),
          ];
          const lead = resolvedVids[0];
          const isFollowing = Boolean(followedIds[ch.id]);
          const followers = ch.followersCount + (isFollowing ? 1 : 0);

          return (
            <div
              key={ch.id}
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                background: '#12182A',
                border: '1px solid #253050',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Channel Cover */}
              <div style={{ position: 'relative', height: 150, background: '#070B16' }}>
                {lead?.coverUrl ? (
                  <img
                    src={lead.coverUrl}
                    alt={ch.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.85 }}
                  />
                ) : null}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(180deg, rgba(7,11,22,0.15) 0%, rgba(7,11,22,0.92) 100%)',
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <span
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: 'rgba(15, 23, 42, 0.85)',
                        border: '1px solid rgba(192, 132, 252, 0.5)',
                        color: '#E9D5FF',
                        fontSize: 10.5,
                        fontWeight: 900,
                      }}
                    >
                      {ch.categoryBadge}
                    </span>
                    <span
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: 'rgba(16, 185, 129, 0.88)',
                        color: '#042F2E',
                        fontSize: 10.5,
                        fontWeight: 900,
                      }}
                    >
                      🪙 {ch.curatorCoinsEarned} Coins Earned
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.25 }}>
                      {ch.name}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}>
                      Curated by <strong style={{ color: '#6EE7B7' }}>{ch.curatorHandle}</strong> · {resolvedVids.length} videos · {followers.toLocaleString()} followers
                    </div>
                  </div>
                </div>
              </div>

              {/* Channel Body & Actions */}
              <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                <div style={{ fontSize: 12, color: '#CBD5E1', lineHeight: 1.4 }}>{ch.description}</div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {resolvedVids.slice(0, 3).map((v, idx) => (
                    <button
                      key={`${ch.id}-v-${v.id}-${idx}`}
                      type="button"
                      onClick={() => onPlayVideo(v)}
                      style={{
                        padding: '6px 9px',
                        borderRadius: 8,
                        border: '1px solid #222D4A',
                        background: '#0B1020',
                        color: '#E2E8F0',
                        fontSize: 11.5,
                        fontWeight: 700,
                        textAlign: 'left',
                        cursor: 'pointer',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ▶ {idx + 1}. {String(v.caption || 'Video').replace(/#[a-zA-Z0-9_]+/g, '').trim()}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 6, marginTop: 'auto', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (lead) onPlayVideo(lead);
                    }}
                    style={{
                      flex: 1,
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
                    ▶ Play Channel
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFollow(ch.id, ch.name)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 9,
                      border: isFollowing ? '1px solid #34D399' : '1px solid #334155',
                      background: isFollowing ? 'rgba(16, 185, 129, 0.2)' : '#172038',
                      color: isFollowing ? '#6EE7B7' : '#E2E8F0',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {isFollowing ? '✓ Following' : '+ Follow'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://noctis.social';
                      const url = `${origin}/?view=vl_tube&channel=${encodeURIComponent(ch.id)}`;
                      navigator.clipboard?.writeText(url).catch(() => {});
                      onNotify(`🔗 Copied share link for "${ch.name}" — earn Coins when friends watch & shop!`);
                    }}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 9,
                      border: '1px solid #334155',
                      background: '#172038',
                      color: '#BAE6FD',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ↗ Share
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
