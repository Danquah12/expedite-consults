'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildYouTubeEmbedUrl, sendYouTubePlayerCommand } from '@/lib/smart-ad-engine';
import { upgradeToFastStartUrl } from '@/lib/faststart-video-upgrades';
import { awardVibeLoopCoins } from '@/lib/vibeloop-coins-engine';

interface TvChannelSpec {
  id: string;
  name: string;
  badge: string;
  tagline: string;
  accent: string;
  match: (v: any) => boolean;
}

const TV_CHANNELS_247: TvChannelSpec[] = [
  {
    id: 'cinema-247',
    name: '🎬 VibeLoop Cinema 24/7',
    badge: 'CH 01 · MOVIES',
    tagline: 'Non-stop global cinema, thrillers & award-winning short films',
    accent: '#38BDF8',
    match: (v) => /movie|film|cinema|thriller|action|drama|sintel|charge|blender/.test(`${v?.caption || ''} ${(v?.hashtags || []).join(' ')}`.toLowerCase()),
  },
  {
    id: 'nollywood-247',
    name: '🌍 Nollywood & Africa TV',
    badge: 'CH 02 · AFRICA',
    tagline: '2026 Nollywood hits, diaspora stories & African cinema nonstop',
    accent: '#10B981',
    match: (v) => /nollywood|africa|ghana|lagos|nigeria|bimbo|ruth kadiri|omoni|afro/.test(`${v?.id || ''} ${v?.caption || ''} ${(v?.hashtags || []).join(' ')}`.toLowerCase()),
  },
  {
    id: 'music-247',
    name: '🎵 Afrobeats & Global Music TV',
    badge: 'CH 03 · MUSIC',
    tagline: 'COLORS sessions, Boiler Room sets, Afrobeats & live concerts',
    accent: '#A855F7',
    match: (v) => /music|afro|concert|dj|dance|beat|song|colors|boiler|lofi|jazz/.test(`${v?.caption || ''} ${(v?.hashtags || []).join(' ')}`.toLowerCase()),
  },
  {
    id: 'food-247',
    name: '🍽️ Bazaar Eat & Culinary TV',
    badge: 'CH 04 · FOOD',
    tagline: 'Jollof, jerk, Ethiopian feasts, organic kitchens & live recipes',
    accent: '#F97316',
    match: (v) => v?.linkedProduct?.brand === 'BAZAAR EAT' || /food|jollof|cook|chef|eat|kitchen|organic|chai|spice|curry|burger|wok/.test(`${v?.id || ''} ${v?.caption || ''}`.toLowerCase()),
  },
  {
    id: 'tech-247',
    name: '💻 Tech, Space & AI Builders TV',
    badge: 'CH 05 · TECH & AI',
    tagline: 'NASA launches, AI demos, creator desks & next-gen gear',
    accent: '#6366F1',
    match: (v) => /tech|ai|space|nasa|code|setup|desk|cyber|robot|scifi|sharge|keychron/.test(`${v?.caption || ''} ${(v?.hashtags || []).join(' ')}`.toLowerCase()),
  },
  {
    id: 'shopping-247',
    name: '🛍️ Live Shopping & Viral Drops TV',
    badge: 'CH 06 · SHOP LIVE',
    tagline: 'Continuous 1080p Sphera Bazaar & VL Market product spotlights',
    accent: '#FACC15',
    match: (v) => Boolean(v?.linkedProduct?.title && v?.videoUrl),
  },
];

function extractYtId(url?: string | null): string | null {
  if (!url) return null;
  const m = String(url).match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return m ? m[1] : null;
}

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function VibeLoop247TvPanel({
  videos,
  onOpenProductInMarket,
  onNotify,
}: {
  videos: any[];
  onOpenProductInMarket?: (prod: any) => void;
  onNotify: (msg: string) => void;
}) {
  const [activeChannelId, setActiveChannelId] = useState<string>(TV_CHANNELS_247[0].id);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [muted, setMuted] = useState<boolean>(false);
  const [chatMsgs, setChatMsgs] = useState<Array<{ id: string; sender: string; text: string; at: number }>>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [senderName, setSenderName] = useState<string>('Viewer');
  const [viewersCount, setViewersCount] = useState<number>(1);
  const [peerId] = useState<string>(() => `tv_${Math.random().toString(36).slice(2, 9)}`);

  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const lastSeekedIdRef = useRef<string>('');

  // Tick every 1 second for real-time wall-clock TV schedule synchronization
  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  // Watch-to-Earn Coins: award +15 Coins for every 60s tuned into 24/7 VibeLoop TV!
  useEffect(() => {
    const coinTimer = window.setInterval(() => {
      if (document.hidden) return;
      const { awarded } = awardVibeLoopCoins({
        amount: 15,
        reason: `Watched 24/7 VibeLoop TV (${activeChannelId})`,
        category: 'watch',
      });
      if (awarded) {
        onNotify('🪙 +15 VibeLoop Coins earned for watching 24/7 VibeLoop TV!');
      }
    }, 60000);
    return () => window.clearInterval(coinTimer);
  }, [activeChannelId, onNotify]);

  const activeChannel = useMemo(
    () => TV_CHANNELS_247.find((c) => c.id === activeChannelId) || TV_CHANNELS_247[0],
    [activeChannelId]
  );

  // Build deterministic 24/7 programming lineup for the active channel
  const channelLineup = useMemo(() => {
    const valid = (videos || []).filter((v) => v?.videoUrl);
    const matched = valid.filter((v) => activeChannel.match(v));
    const list = matched.length >= 4 ? matched.slice(0, 24) : valid.slice(0, 24);
    return list.map((v) => ({
      ...v,
      slotDurationSec: Math.max(45, Math.min(1800, Math.round(Number(v.duration || 180)))),
    }));
  }, [videos, activeChannel]);

  // Deterministic wall-clock position so ALL viewers globally see the EXACT same show & second!
  const broadcastState = useMemo(() => {
    if (channelLineup.length === 0) return null;
    const totalCycleSec = channelLineup.reduce((acc, item) => acc + item.slotDurationSec, 0);
    const epochSec = Math.floor(nowMs / 1000);
    let cursor = epochSec % Math.max(1, totalCycleSec);
    let currentIdx = 0;
    for (let i = 0; i < channelLineup.length; i++) {
      if (cursor < channelLineup[i].slotDurationSec) {
        currentIdx = i;
        break;
      }
      cursor -= channelLineup[i].slotDurationSec;
    }
    const currentItem = channelLineup[currentIdx];
    const remainingSec = Math.max(1, currentItem.slotDurationSec - cursor);
    const upNext = [1, 2, 3].map((step) => {
      const idx = (currentIdx + step) % channelLineup.length;
      return channelLineup[idx];
    });
    return {
      currentItem,
      currentIdx,
      offsetSec: cursor,
      remainingSec,
      upNext,
    };
  }, [channelLineup, nowMs]);

  const currentItem = broadcastState?.currentItem || null;
  const activeYtId = extractYtId(currentItem?.videoUrl);
  const tvRoomCode = `VLTV-${activeChannel.id.toUpperCase()}`;

  // Sync native MP4 or YouTube embed to exact wall-clock offset whenever show or channel changes
  useEffect(() => {
    if (!currentItem || !broadcastState) return;
    const key = `${activeChannel.id}::${currentItem.id}`;
    if (lastSeekedIdRef.current === key) return;
    lastSeekedIdRef.current = key;

    if (activeYtId && ytIframeRef.current) {
      window.setTimeout(() => {
        sendYouTubePlayerCommand(ytIframeRef.current, 'seekTo', [broadcastState.offsetSec, true]);
        if (!muted) sendYouTubePlayerCommand(ytIframeRef.current, 'unMute');
      }, 900);
    } else if (videoElRef.current) {
      const el = videoElRef.current;
      try {
        if (Number.isFinite(el.duration) && el.duration > 5) {
          el.currentTime = broadcastState.offsetSec % el.duration;
        }
      } catch {}
    }
  }, [activeChannel.id, currentItem, broadcastState, activeYtId, muted]);

  // Synced live channel chat via /api/v1/cowatch
  useEffect(() => {
    let alive = true;
    const pollChat = async () => {
      try {
        const res = await fetch(
          `/api/v1/cowatch?room=${encodeURIComponent(tvRoomCode)}&peer=${encodeURIComponent(peerId)}`,
          { cache: 'no-store' }
        );
        if (!res.ok || !alive) return;
        const d = await res.json();
        if (Array.isArray(d.messages)) setChatMsgs(d.messages);
        if (typeof d.viewersCount === 'number') setViewersCount(d.viewersCount);
      } catch {}
    };
    pollChat();
    const t = window.setInterval(pollChat, 3500);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [tvRoomCode, peerId]);

  const sendTvChat = async () => {
    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');
    try {
      const res = await fetch('/api/v1/cowatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: tvRoomCode,
          peer: peerId,
          action: 'chat',
          sender: senderName.trim() || 'Viewer',
          text,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (Array.isArray(d.messages)) setChatMsgs(d.messages);
    } catch {}
  };

  if (!currentItem || !broadcastState) return null;

  const cleanTitle = String(currentItem.caption || 'VibeLoop 24/7 Broadcast')
    .replace(/#[a-zA-Z0-9_]+/g, '')
    .trim();

  return (
    <section
      data-vl-247-tv-channels="true"
      style={{
        padding: 18,
        borderRadius: 20,
        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.96), rgba(9, 13, 25, 0.99))',
        border: `1.5px solid ${activeChannel.accent}66`,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                padding: '3px 9px',
                borderRadius: 999,
                background: '#EF4444',
                color: '#FFFFFF',
                fontSize: 10.5,
                fontWeight: 900,
              }}
            >
              ● 24/7 SYNCED VIBELOOP TV
            </span>
            <span style={{ fontSize: 11.5, color: '#6EE7B7', fontWeight: 800 }}>
              Everyone watches the exact same live moment together · +15 Coins / min
            </span>
          </div>
          <h2 style={{ margin: '5px 0 0', fontSize: 19, fontWeight: 900, color: '#FFFFFF' }}>
            {activeChannel.name} — <span style={{ color: activeChannel.accent }}>{activeChannel.badge}</span>
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span
            style={{
              padding: '5px 10px',
              borderRadius: 999,
              background: 'rgba(16, 185, 129, 0.16)',
              border: '1px solid rgba(52, 211, 153, 0.45)',
              color: '#6EE7B7',
              fontSize: 11.5,
              fontWeight: 800,
            }}
          >
            👁 {viewersCount + 42} tuned in live
          </span>
          <button
            type="button"
            onClick={() => {
              const nextM = !muted;
              setMuted(nextM);
              if (videoElRef.current) videoElRef.current.muted = nextM;
              if (ytIframeRef.current) {
                sendYouTubePlayerCommand(ytIframeRef.current, nextM ? 'mute' : 'unMute');
              }
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              border: '1px solid #334155',
              background: muted ? '#F59E0B' : '#172038',
              color: muted ? '#0F172A' : '#E2E8F0',
              fontSize: 11.5,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            {muted ? '🔇 Unmute TV' : '🔊 TV Sound On'}
          </button>
        </div>
      </div>

      {/* 6 Thematic Channel Switcher Pills */}
      <div style={{ display: 'flex', gap: 7, overflowX: 'auto', paddingBottom: 2 }}>
        {TV_CHANNELS_247.map((ch) => {
          const isSel = ch.id === activeChannel.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                setActiveChannelId(ch.id);
                onNotify(`📺 Tuned to ${ch.name} (${ch.badge}) — synced live!`);
              }}
              style={{
                flexShrink: 0,
                padding: '8px 13px',
                borderRadius: 11,
                border: isSel ? `1.5px solid ${ch.accent}` : '1px solid #26314E',
                background: isSel ? `${ch.accent}24` : '#11182B',
                color: isSel ? '#FFFFFF' : '#CBD5E1',
                fontSize: 12,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              {ch.name}
            </button>
          );
        })}
      </div>

      {/* Synchronized Broadcast Screen + Live Channel Chat */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.85fr) minmax(260px, 1fr)',
          gap: 14,
        }}
      >
        {/* Left: Synced Broadcast Screen + ON AIR / UP NEXT Guide */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '16 / 9',
              borderRadius: 14,
              overflow: 'hidden',
              background: '#050814',
              border: `1.5px solid ${activeChannel.accent}55`,
            }}
          >
            {activeYtId ? (
              <iframe
                ref={ytIframeRef}
                key={`vltv-yt-${activeChannel.id}-${currentItem.id}`}
                src={`${buildYouTubeEmbedUrl(activeYtId, { autoplay: true })}&start=${broadcastState.offsetSec}`}
                title={cleanTitle}
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                allowFullScreen
                style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
              />
            ) : (
              <video
                ref={videoElRef}
                key={`vltv-mp4-${activeChannel.id}-${currentItem.id}`}
                src={upgradeToFastStartUrl(currentItem.videoUrl)}
                poster={currentItem.coverUrl || undefined}
                autoPlay
                muted={muted}
                controls
                playsInline
                onLoadedMetadata={(e) => {
                  const el = e.currentTarget;
                  if (Number.isFinite(el.duration) && el.duration > 5) {
                    el.currentTime = broadcastState.offsetSec % el.duration;
                  }
                  el.play().catch(() => {
                    el.muted = true;
                    setMuted(true);
                    el.play().catch(() => {});
                  });
                }}
                style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}
              />
            )}
          </div>

          {/* ON AIR Info + UP NEXT TV Guide */}
          <div
            style={{
              padding: '11px 14px',
              borderRadius: 12,
              background: '#0D1324',
              border: '1px solid #222D4A',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontSize: 13.5, fontWeight: 900, color: '#FFFFFF' }}>
                🔴 ON AIR: {cleanTitle.slice(0, 78)}
              </div>
              <span style={{ fontSize: 11.5, fontFamily: 'monospace', fontWeight: 800, color: '#FDE68A' }}>
                ⏱ {fmtClock(broadcastState.offsetSec)} · Next show in {fmtClock(broadcastState.remainingSec)}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 7 }}>
              {broadcastState.upNext.map((nx, idx) => (
                <div
                  key={`${nx.id}-${idx}`}
                  style={{
                    padding: '7px 9px',
                    borderRadius: 9,
                    background: '#131B31',
                    border: '1px solid #243052',
                    fontSize: 11.5,
                  }}
                >
                  <div style={{ fontSize: 10, fontWeight: 900, color: '#7DD3FC' }}>
                    {idx === 0 ? '⏭️ UP NEXT' : `LATER +${idx + 1}`}
                  </div>
                  <div
                    style={{
                      color: '#E2E8F0',
                      fontWeight: 700,
                      marginTop: 2,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {String(nx.caption || 'Scheduled Feature').replace(/#[a-zA-Z0-9_]+/g, '').trim()}
                  </div>
                </div>
              ))}
            </div>

            {currentItem.linkedProduct?.title && onOpenProductInMarket && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => onOpenProductInMarket(currentItem.linkedProduct)}
                  style={{
                    padding: '6px 13px',
                    borderRadius: 999,
                    border: 'none',
                    background: '#10B981',
                    color: '#042F2E',
                    fontSize: 11.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  🛍️ Shop Featured: {String(currentItem.linkedProduct.title).slice(0, 34)} →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Synced Channel Live Chat */}
        <div
          style={{
            padding: 13,
            borderRadius: 14,
            background: '#0D1324',
            border: '1px solid #222D4A',
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
            minHeight: 300,
            maxHeight: 460,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <div style={{ fontSize: 13, fontWeight: 900, color: '#FFFFFF' }}>
              💬 Live Channel Chat
            </div>
            <input
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Name"
              style={{
                width: 92,
                padding: '4px 7px',
                borderRadius: 7,
                border: '1px solid #334155',
                background: '#070B16',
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
              padding: 9,
              borderRadius: 10,
              background: '#070B16',
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
            }}
          >
            {chatMsgs.length === 0 ? (
              <div style={{ fontSize: 12, color: '#64748B', margin: 'auto', textAlign: 'center', lineHeight: 1.45 }}>
                You&apos;re live in <strong>{activeChannel.name}</strong>! Say hello to viewers watching this exact scene with you.
              </div>
            ) : (
              chatMsgs.map((m) => (
                <div key={m.id} style={{ fontSize: 12, lineHeight: 1.4 }}>
                  <strong style={{ color: activeChannel.accent }}>{m.sender}: </strong>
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
                if (e.key === 'Enter') sendTvChat();
              }}
              placeholder="Chat with live TV viewers…"
              style={{
                flex: 1,
                padding: '8px 10px',
                borderRadius: 9,
                border: '1px solid #334155',
                background: '#070B16',
                color: '#F8FAFC',
                fontSize: 12,
                outline: 'none',
              }}
            />
            <button
              type="button"
              onClick={sendTvChat}
              style={{
                padding: '8px 12px',
                borderRadius: 9,
                border: 'none',
                background: activeChannel.accent,
                color: '#06121E',
                fontSize: 12,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
