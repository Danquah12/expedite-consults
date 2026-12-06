'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { VlViewMode } from './VibeLoopWorkspace';

const FALLBACK_CINEMA_POSTER =
  'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80';

const FEATURED_PARTY_ROOMS = [
  {
    code: 'CINEMA-NIGHT',
    label: '🎬 Sci-Fi & Open Cinema Night',
    theme: 'cinema' as const,
    preferredIds: ['vid-movie-01', 'vid-movie-08', 'vid-movie-02', 'vid-movie-06', 'vid-movie-03'],
  },
  {
    code: 'DROP-SQUAD',
    label: '🔥 Live Shopping & Tech Drops',
    theme: 'shopping' as const,
    preferredIds: ['vid-omni-w3-01', 'vid-omni-w3-02', 'vid-omni-w3-04', 'vid-omni-w3-07', 'vid-kling-prod-01'],
  },
  {
    code: 'AFRO-LOUNGE',
    label: '🎧 Afrobeats & Lofi Chill Room',
    theme: 'music' as const,
    preferredIds: ['vid-vl100-05', 'vid-vl100-04', 'vid-vl100-06', 'vid-starter-01', 'vid-tube-pack-18'],
  },
  {
    code: 'CHEF-TABLE',
    label: '🍽️ Bazaar Eat & Foodie Watch',
    theme: 'food' as const,
    preferredIds: ['vid-eats-w4-01', 'vid-eats-w4-13', 'vid-eats-w4-11', 'vid-eats-w4-17', 'vid-omni-w3-09'],
  },
];

const REACTION_EMOJIS = ['🔥', '😂', '❤️', '👏', '🛍️', '🎉', '🚀'];

function extractYtId(url?: string | null): string | null {
  if (!url) return null;
  const m = String(url).match(
    /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return m ? m[1] : null;
}

function matchesRoomTheme(v: any, roomCode: string): boolean {
  const id = String(v?.id || '');
  const hay = `${v?.caption || ''} ${(v?.hashtags || []).join(' ')} ${v?.linkedProduct?.title || ''} ${v?.linkedProduct?.brand || ''} ${v?.linkedProduct?.category || ''}`.toLowerCase();

  if (roomCode === 'CINEMA-NIGHT') {
    return (
      id.startsWith('vid-allwalks-') ||
      id.startsWith('vid-native2020s-') ||
      id.startsWith('vid-2020s-') ||
      id.startsWith('vid-movie-') ||
      id.startsWith('vid-cinema-') ||
      hay.includes('#2020smovies') ||
      hay.includes('#movies') ||
      hay.includes('#cinema') ||
      hay.includes('#shortfilm') ||
      hay.includes('#animation') ||
      /movie|film|sintel|tears of steel|laundromat|barbershop|sprite fright|blender|superman|nasa|artemis|charade/.test(hay)
    );
  }
  if (roomCode === 'DROP-SQUAD') {
    return (
      Boolean(v?.linkedProduct?.title) &&
      v?.linkedProduct?.brand !== 'BAZAAR EAT' &&
      (id.startsWith('vid-omni-') || id.startsWith('vid-kling-') || id.startsWith('vid-org-w5-') || /tech|bundle|pro|wireless|charger|sleeve|case|organic/.test(hay))
    );
  }
  if (roomCode === 'AFRO-LOUNGE') {
    return (
      id === 'vid-vl100-04' ||
      id === 'vid-vl100-05' ||
      id === 'vid-vl100-06' ||
      id === 'vid-starter-01' ||
      /music|afro|dance|beat|lofi|dj|jazz|synthwave|concert|audio|groove/.test(hay)
    );
  }
  if (roomCode === 'CHEF-TABLE') {
    return (
      id.startsWith('vid-eats-w4-') ||
      id.startsWith('vid-org-w5-') ||
      v?.linkedProduct?.brand === 'BAZAAR EAT' ||
      v?.linkedProduct?.brand === 'GreenLeaf Organic Market' ||
      /food|jollof|jerk|oxtail|doro|injera|suqaar|griot|waakye|chai|curry|kitchen|chef|cook|pantry|culinary|organic/.test(hay)
    );
  }
  return true;
}

function pickStarterForRoom(roomCode: string, list: any[]): any | null {
  if (!list.length) return null;
  const spec = FEATURED_PARTY_ROOMS.find((r) => r.code === roomCode);
  if (spec) {
    for (const pid of spec.preferredIds) {
      const exact = list.find((v) => v.id === pid);
      if (exact) return exact;
    }
  }
  const themed = list.filter((v) => matchesRoomTheme(v, roomCode));
  return themed[0] || list[0];
}

export function WatchPartyHub({
  videos,
  onNotify,
  onSelectView,
  onOpenProductInMarket,
}: {
  videos: any[];
  onNotify: (msg: string) => void;
  onSelectView: (v: VlViewMode) => void;
  onOpenProductInMarket?: (prod: any) => void;
}) {
  const [roomCode, setRoomCode] = useState<string>('CINEMA-NIGHT');
  const [showAllLibrary, setShowAllLibrary] = useState<boolean>(false);
  const [joinInput, setJoinInput] = useState<string>('');
  const [displayName, setDisplayName] = useState<string>('Creator');
  const [peerId, setPeerId] = useState<string>('peer');
  const [activeVideoId, setActiveVideoId] = useState<string>('');
  const [viewersCount, setViewersCount] = useState<number>(1);
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; sender: string; text: string; at: number }>>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [floatingBursts, setFloatingBursts] = useState<Array<{ id: string; emoji: string }>>([]);
  const [pickerSearch, setPickerSearch] = useState<string>('');
  const [showPartyChat, setShowPartyChat] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const seenBurstIdsRef = useRef<Set<string>>(new Set());
  const initializedStarterRef = useRef<boolean>(false);

  const playableVideos = useMemo(
    () =>
      Array.isArray(videos)
        ? videos.filter(
            (v) =>
              v &&
              v.videoUrl &&
              !/(?:youtube\.com|youtu\.be|vimeo\.com)/i.test(String(v.videoUrl))
          )
        : [],
    [videos]
  );

  useEffect(() => {
    let pid = 'peer_' + Math.random().toString(36).slice(2, 9);
    try {
      const saved = localStorage.getItem('vl_guest_client_id');
      if (saved) pid = saved;
      else localStorage.setItem('vl_guest_client_id', pid);

      const sp = new URLSearchParams(window.location.search);
      const urlRoom = sp.get('room') || sp.get('cowatch');
      if (urlRoom) setRoomCode(urlRoom.toUpperCase());
    } catch {}
    setPeerId(pid);
  }, []);

  // Pick initial themed starter video once playableVideos arrive
  useEffect(() => {
    if (!initializedStarterRef.current && playableVideos.length > 0) {
      initializedStarterRef.current = true;
      const starter = pickStarterForRoom(roomCode, playableVideos);
      if (starter) setActiveVideoId(starter.id);
    }
  }, [playableVideos, roomCode]);

  const roomThemedVideos = useMemo(() => {
    const matches = playableVideos.filter((v) => matchesRoomTheme(v, roomCode));
    return matches.length > 0 ? matches : playableVideos;
  }, [playableVideos, roomCode]);

  const activeVideo = useMemo(
    () =>
      playableVideos.find((v) => v.id === activeVideoId) ||
      roomThemedVideos[0] ||
      playableVideos[0] ||
      null,
    [playableVideos, roomThemedVideos, activeVideoId]
  );

  const broadcastVideoChange = useCallback(
    async (targetRoom: string, nextVideoId: string) => {
      setActiveVideoId(nextVideoId);
      try {
        await fetch('/api/v1/cowatch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            room: targetRoom,
            peer: peerId,
            action: 'sync_state',
            videoId: nextVideoId,
            isPlaying: true,
            currentTime: 0,
          }),
        });
      } catch {}
    },
    [peerId]
  );

  const switchRoom = useCallback(
    (nextRoomCode: string) => {
      const clean = nextRoomCode.trim().toUpperCase();
      if (!clean) return;
      setRoomCode(clean);
      setShowAllLibrary(false);
      setChatMessages([]);
      const starter = pickStarterForRoom(clean, playableVideos);
      if (starter) {
        broadcastVideoChange(clean, starter.id);
      }
    },
    [playableVideos, broadcastVideoChange]
  );

  // Poll room state every 2.5s for multi-viewer sync, emoji bursts & live party chat
  useEffect(() => {
    if (!roomCode || !peerId) return;
    let alive = true;

    const syncTick = async () => {
      try {
        const res = await fetch(
          `/api/v1/cowatch?room=${encodeURIComponent(roomCode)}&peer=${encodeURIComponent(peerId)}`,
          { cache: 'no-store' }
        );
        if (!res.ok || !alive) return;
        const d = await res.json();
        if (typeof d.viewersCount === 'number') setViewersCount(d.viewersCount);
        // Only adopt remote videoId if ANOTHER peer actively updated it recently
        if (
          d.videoId &&
          d.videoId !== activeVideoId &&
          d.updatedBy &&
          d.updatedBy !== peerId &&
          Number(d.viewersCount || 1) > 1
        ) {
          setActiveVideoId(d.videoId);
        }
        if (Array.isArray(d.messages)) {
          setChatMessages(d.messages);
        }
        if (Array.isArray(d.bursts)) {
          const fresh: Array<{ id: string; emoji: string }> = [];
          for (const b of d.bursts) {
            if (b?.id && !seenBurstIdsRef.current.has(b.id)) {
              seenBurstIdsRef.current.add(b.id);
              fresh.push({ id: b.id, emoji: b.emoji });
            }
          }
          if (fresh.length > 0) {
            setFloatingBursts((prev) => [...prev.slice(-12), ...fresh]);
            setTimeout(() => {
              setFloatingBursts((prev) => prev.filter((x) => !fresh.some((f) => f.id === x.id)));
            }, 2600);
          }
        }
      } catch {}
    };

    syncTick();
    const timer = window.setInterval(syncTick, 2500);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [roomCode, peerId, activeVideoId]);

  const sendEmojiBurst = async (emoji: string) => {
    try {
      await fetch('/api/v1/cowatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: roomCode, peer: peerId, action: 'burst', emoji }),
      });
    } catch {}
  };

  const sendPartyChat = async () => {
    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');
    try {
      const res = await fetch('/api/v1/cowatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: roomCode,
          peer: peerId,
          action: 'chat',
          sender: displayName.trim() || 'Guest',
          text,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (Array.isArray(d?.messages)) setChatMessages(d.messages);
    } catch {}
  };

  const createNewRoom = () => {
    const code = `PARTY-${Math.floor(100 + Math.random() * 900)}`;
    switchRoom(code);
    onNotify(`🎉 Created live Watch Party room #${code}! Copy the invite link to bring friends in.`);
  };

  const copyInviteLink = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://noctis.social';
    const link = `${origin}/?view=watch_party&room=${encodeURIComponent(roomCode)}`;
    navigator.clipboard?.writeText(link).catch(() => {});
    onNotify(`🔗 Copied Watch Party invite link for #${roomCode}!`);
  };

  const basePickerPool = showAllLibrary ? playableVideos : roomThemedVideos;

  const filteredPicker = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return basePickerPool.slice(0, 32);
    return basePickerPool
      .filter((v) =>
        `${v.caption || ''} ${v.linkedProduct?.title || ''} ${v.creatorUsername || ''}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 32);
  }, [basePickerPool, pickerSearch]);

  const handleEndedAutoAdvance = () => {
    if (!activeVideo || roomThemedVideos.length < 2) return;
    const idx = roomThemedVideos.findIndex((v) => v.id === activeVideo.id);
    const next = roomThemedVideos[(idx + 1) % roomThemedVideos.length];
    if (next) broadcastVideoChange(roomCode, next.id);
  };

  const ytId = extractYtId(activeVideo?.videoUrl);
  const lp = activeVideo?.linkedProduct;

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 1400,
        margin: '0 auto',
        padding: '16px 20px 72px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        color: '#F8FAFC',
      }}
    >
      {/* Top Watch Party Banner & Invite Bar */}
      <div
        style={{
          padding: '18px 22px',
          borderRadius: 18,
          background:
            'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(56, 189, 248, 0.16) 55%, rgba(15, 23, 42, 0.96))',
          border: '1px solid rgba(52, 211, 153, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                padding: '3px 9px',
                borderRadius: 999,
                background: 'rgba(16, 185, 129, 0.24)',
                border: '1px solid #34D399',
                color: '#6EE7B7',
                fontSize: 11,
                fontWeight: 900,
              }}
            >
              ● ROOM #{roomCode} · {viewersCount} Watching Together
            </span>
          </div>
          <h1 style={{ margin: '6px 0 0', fontSize: 23, fontWeight: 900, color: '#FFFFFF' }}>
            🤝 Live Synced Watch Party &amp; Group Shopping
          </h1>
          <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 3 }}>
            Click any themed party room below to switch channels instantly — or copy the room link to watch &amp; shop together in sync!
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={copyInviteLink}
            style={{
              padding: '9px 15px',
              borderRadius: 10,
              border: 'none',
              background: '#10B981',
              color: '#042F2E',
              fontSize: 12.5,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            🔗 Copy Party Invite Link
          </button>
          <button
            type="button"
            onClick={createNewRoom}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid #38BDF8',
              background: 'rgba(56, 189, 248, 0.16)',
              color: '#7DD3FC',
              fontSize: 12.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            + Start Private Room
          </button>
          <div style={{ display: 'flex', gap: 4 }}>
            <input
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && joinInput.trim()) {
                  switchRoom(joinInput);
                  setJoinInput('');
                }
              }}
              placeholder="Room code…"
              style={{
                width: 115,
                padding: '8px 10px',
                borderRadius: 9,
                border: '1px solid #334155',
                background: '#090D18',
                color: '#F8FAFC',
                fontSize: 12,
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (joinInput.trim()) {
                  const clean = joinInput.trim().toUpperCase();
                  switchRoom(clean);
                  setJoinInput('');
                  onNotify(`Joined Watch Party room #${clean}!`);
                }
              }}
              style={{
                padding: '8px 12px',
                borderRadius: 9,
                border: '1px solid #334155',
                background: '#1A2238',
                color: '#F8FAFC',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Join
            </button>
          </div>
        </div>
      </div>

      {/* Featured Community Rooms (Switching Rooms Immediately Loads Its Curated Stream & Playlist!) */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
        {FEATURED_PARTY_ROOMS.map((rm) => {
          const active = roomCode === rm.code;
          return (
            <button
              key={rm.code}
              type="button"
              onClick={() => {
                switchRoom(rm.code);
                onNotify(`Switched to ${rm.label}!`);
              }}
              style={{
                flexShrink: 0,
                padding: '9px 15px',
                borderRadius: 12,
                border: active ? '1.5px solid #34D399' : '1px solid #26314E',
                background: active ? 'rgba(16, 185, 129, 0.22)' : '#13192B',
                color: active ? '#FFFFFF' : '#CBD5E1',
                fontSize: 12.5,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              {rm.label}
            </button>
          );
        })}
      </div>

      {/* Cinema-Wide Synced Stage (Party Chat opens at the bottom only when 💬 Party Chat is clicked!) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {/* Synced Cinema-Wide Video Stage */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '16 / 9',
              maxHeight: 580,
              borderRadius: 16,
              overflow: 'hidden',
              background: '#000',
              border: '1.5px solid rgba(52, 211, 153, 0.45)',
            }}
          >
            {activeVideo &&
              (ytId ? (
                <iframe
                  key={`wp-yt-${ytId}`}
                  src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`}
                  title="Watch Party Stream"
                  allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                  allowFullScreen
                  style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
                />
              ) : (
                <>
                  <video
                    key={activeVideo.id}
                    ref={videoRef}
                    src={activeVideo.videoUrl}
                    controls
                    autoPlay
                    playsInline
                    onEnded={handleEndedAutoAdvance}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                  />
                  <div
                    data-vl-watchparty-logo="true"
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
              ))}

            {/* Floating Live Emoji Bursts */}
            <div
              style={{
                position: 'absolute',
                right: 18,
                bottom: 58,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                pointerEvents: 'none',
              }}
            >
              {floatingBursts.map((b) => (
                <span key={b.id} style={{ fontSize: 28, filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.6))' }}>
                  {b.emoji}
                </span>
              ))}
            </div>
          </div>

          {/* Now Playing Title + Emoji Reaction Bar + Shoppable Featured Button */}
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 14,
              background: '#13192B',
              border: '1px solid #242E49',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 14, fontWeight: 900, color: '#FFFFFF' }}>
                ▶ Now Playing: {lp?.title || activeVideo?.caption?.split(' #')[0] || 'Watch Party Stream'}
              </div>
              <button
                type="button"
                onClick={handleEndedAutoAdvance}
                style={{
                  padding: '5px 11px',
                  borderRadius: 8,
                  border: '1px solid rgba(52, 211, 153, 0.5)',
                  background: 'rgba(16, 185, 129, 0.14)',
                  color: '#6EE7B7',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ⏭ Next in Room
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8', marginRight: 4 }}>
                  React Live:
                </span>
                {REACTION_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => sendEmojiBurst(em)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 9,
                      border: '1px solid #2E3A59',
                      background: '#1A233A',
                      fontSize: 16,
                      cursor: 'pointer',
                    }}
                  >
                    {em}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowPartyChat((s) => !s)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 9,
                    border: showPartyChat ? '1px solid #38BDF8' : '1px solid #2E3A59',
                    background: showPartyChat ? 'rgba(56, 189, 248, 0.18)' : '#1A233A',
                    color: showPartyChat ? '#7DD3FC' : '#E2E8F0',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  💬 Party Chat ({chatMessages.length})
                </button>
              </div>

              {lp && (
                <button
                  type="button"
                  onClick={() =>
                    lp.brand === 'BAZAAR EAT'
                      ? onSelectView('bazaar_eat')
                      : onOpenProductInMarket?.(lp)
                  }
                  style={{
                    padding: '8px 15px',
                    borderRadius: 999,
                    border: 'none',
                    background: lp.brand === 'BAZAAR EAT' ? '#F97316' : '#10B981',
                    color: lp.brand === 'BAZAAR EAT' ? '#FFFFFF' : '#042F2E',
                    fontSize: 12,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  {lp.brand === 'BAZAAR EAT'
                    ? `🍽️ Order Meal ($${Number(lp.priceUsd || 0).toFixed(2)}) →`
                    : `⚡ Shop Together: ${lp.title.slice(0, 24)} ($${Number(lp.priceUsd || 0).toFixed(2)}) →`}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Collapsible Bottom Live Room Chat Panel (Hidden by default so Watch Party stays Cinema-Wide!) */}
        {showPartyChat && (
        <div
          style={{
            padding: 14,
            borderRadius: 16,
            background: '#13192B',
            border: '1px solid #242E49',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            maxHeight: 320,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ fontSize: 14, fontWeight: 900, color: '#FFFFFF' }}>
              💬 Party Chat · #{roomCode}
            </div>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              style={{
                width: 105,
                padding: '4px 8px',
                borderRadius: 7,
                border: '1px solid #334155',
                background: '#090D18',
                color: '#6EE7B7',
                fontSize: 11,
                fontWeight: 700,
              }}
            />
          </div>

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 10,
              borderRadius: 12,
              background: '#0B1020',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {chatMessages.length === 0 ? (
              <div style={{ fontSize: 12, color: '#64748B', margin: 'auto', textAlign: 'center' }}>
                Say hello or share the room link to watch &amp; chat together!
              </div>
            ) : (
              chatMessages.map((m) => (
                <div key={m.id} style={{ fontSize: 12.5, lineHeight: 1.4 }}>
                  <strong style={{ color: '#5EEAD4' }}>{m.sender}: </strong>
                  <span style={{ color: '#F1F5F9' }}>{m.text}</span>
                </div>
              ))
            )}
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendPartyChat();
              }}
              placeholder="Message everyone in the room…"
              style={{
                flex: 1,
                padding: '9px 11px',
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
              onClick={sendPartyChat}
              style={{
                padding: '9px 14px',
                borderRadius: 10,
                border: 'none',
                background: '#38BDF8',
                color: '#082F49',
                fontSize: 12.5,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              Send
            </button>
          </div>
        </div>
        )}
      </div>

      {/* Room Video Picker: Filtered to Match Active Room Theme (or Toggle All Library) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
              🎬 Pick Next Video for Room #{roomCode}
            </div>
            <button
              type="button"
              onClick={() => setShowAllLibrary(false)}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                border: !showAllLibrary ? '1px solid #34D399' : '1px solid #26314E',
                background: !showAllLibrary ? 'rgba(16, 185, 129, 0.2)' : '#141A2C',
                color: !showAllLibrary ? '#6EE7B7' : '#94A3B8',
                fontSize: 11,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Room Picks ({roomThemedVideos.length})
            </button>
            <button
              type="button"
              onClick={() => setShowAllLibrary(true)}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                border: showAllLibrary ? '1px solid #38BDF8' : '1px solid #26314E',
                background: showAllLibrary ? 'rgba(56, 189, 248, 0.2)' : '#141A2C',
                color: showAllLibrary ? '#7DD3FC' : '#94A3B8',
                fontSize: 11,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              All Library ({playableVideos.length})
            </button>
          </div>
          <input
            type="search"
            value={pickerSearch}
            onChange={(e) => setPickerSearch(e.target.value)}
            placeholder="Filter movies, music, food, or product drops…"
            style={{
              minWidth: 240,
              padding: '7px 12px',
              borderRadius: 999,
              border: '1px solid #334155',
              background: '#090D18',
              color: '#F8FAFC',
              fontSize: 12,
              outline: 'none',
            }}
          />
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 10,
          }}
        >
          {filteredPicker.map((v: any) => {
            const selected = activeVideo?.id === v.id;
            const yt = extractYtId(v.videoUrl);
            const thumb =
              v.coverUrl ||
              v.linkedProduct?.imageUrl ||
              (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : '');
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => broadcastVideoChange(roomCode, v.id)}
                style={{
                  padding: 8,
                  borderRadius: 12,
                  border: selected ? '1.5px solid #34D399' : '1px solid #222C47',
                  background: selected ? 'rgba(16, 185, 129, 0.16)' : '#13192B',
                  color: '#F8FAFC',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ aspectRatio: '16 / 9', borderRadius: 8, overflow: 'hidden', background: '#090D18', width: '100%' }}>
                  {thumb ? (
                    <img
                      src={thumb}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_CINEMA_POSTER;
                      }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <video src={v.videoUrl} muted playsInline preload="metadata" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  )}
                </div>
                <div style={{ fontSize: 12, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {v.linkedProduct?.title || v.caption?.split(' #')[0] || 'Video'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
