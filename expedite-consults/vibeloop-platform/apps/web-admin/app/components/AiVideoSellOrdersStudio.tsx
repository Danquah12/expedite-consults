'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DescribeAndSellPanel } from './DescribeAndSellPanel';
import type { VlViewMode } from './VibeLoopWorkspace';

interface GeneratedClipRecord {
  id: string;
  prompt: string;
  videoUrl: string;
  aspectRatio: '16:9' | '9:16';
  duration: number;
  createdAt: string;
  publishedVideoId?: string;
}

const AI_VIDEO_PRESETS = [
  {
    label: '🛍️ Product Commercial',
    aspect: '16:9' as const,
    prompt:
      'Cinematic luxury product commercial on a sleek slate studio table with dramatic rim lighting, slow macro orbit camera move, crisp shallow depth of field, and subtle modern synth audio',
  },
  {
    label: '📱 9:16 Social Ad Reel',
    aspect: '9:16' as const,
    prompt:
      'High-energy vertical social product showcase with vibrant neon studio highlights, crisp unboxing reveal, smooth kinetic camera motion, and upbeat modern percussion',
  },
  {
    label: '🍽️ Food & Kitchen Promo',
    aspect: '16:9' as const,
    prompt:
      'Appetizing slow-motion culinary showcase of steaming Jollof rice, grilled suya skewers, and sweet fried plantains plated on warm ceramic in golden restaurant lighting with sizzling kitchen audio',
  },
  {
    label: '🎬 Short Film Trailer',
    aspect: '16:9' as const,
    prompt:
      'High-octane cyberpunk spy thriller movie scene on a rain-slicked neon city rooftop at night, anamorphic lens flare, sweeping drone shot, cinematic orchestral bass drop',
  },
  {
    label: '🎵 Music Video Visual',
    aspect: '16:9' as const,
    prompt:
      'Afrobeats rooftop sunset concert visual with warm golden hour backlighting, rhythmic silhouette choreography, glowing stage beams, and rich atmospheric bass groove',
  },
];

const GENERATED_HISTORY_KEY = 'vl_ai_video_lab_history_v1';
const WATCH_LATER_KEY = 'vl_tube_watch_later_v1';
const LOCAL_ORDERS_KEY = 'vl_market_orders_v1';

export function AiVideoSellOrdersStudio({
  videos,
  onNotify,
  onSelectView,
  onPlayInTube,
  onOpenProductInMarket,
}: {
  videos: any[];
  onNotify: (msg: string) => void;
  onSelectView: (v: VlViewMode) => void;
  onPlayInTube?: (videoId: string) => void;
  onOpenProductInMarket?: (prod: any) => void;
}) {
  const [subTab, setSubTab] = useState<'ai_video' | 'sell' | 'orders_saved'>('ai_video');

  // AI Video Lab state
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [duration, setDuration] = useState<number>(8);
  const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
  const [withSound, setWithSound] = useState<boolean>(true);
  const [tagAsNewArrival, setTagAsNewArrival] = useState<boolean>(true);
  const [generating, setGenerating] = useState<boolean>(false);
  const [genStatus, setGenStatus] = useState<string>('');
  const [activeClip, setActiveClip] = useState<GeneratedClipRecord | null>(null);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [history, setHistory] = useState<GeneratedClipRecord[]>([]);
  const pollTimerRef = useRef<number | null>(null);

  // Orders & Saved state
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [localOrders, setLocalOrders] = useState<any[]>([]);
  const [trackEmail, setTrackEmail] = useState('');
  const [trackResult, setTrackResult] = useState<string>('');

  useEffect(() => {
    try {
      const rawHist = localStorage.getItem(GENERATED_HISTORY_KEY);
      if (rawHist) {
        const parsed = JSON.parse(rawHist);
        if (Array.isArray(parsed)) {
          setHistory(parsed);
          if (parsed[0]) setActiveClip(parsed[0]);
        }
      }
    } catch {}

    try {
      const rawSaved = localStorage.getItem(WATCH_LATER_KEY);
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved);
        if (Array.isArray(parsed)) setSavedIds(parsed);
      }
    } catch {}

    try {
      const rawOrders = localStorage.getItem(LOCAL_ORDERS_KEY);
      if (rawOrders) {
        const parsed = JSON.parse(rawOrders);
        if (Array.isArray(parsed)) setLocalOrders(parsed);
      }
    } catch {}

    return () => {
      if (pollTimerRef.current) window.clearTimeout(pollTimerRef.current);
    };
  }, []);

  const saveHistory = (next: GeneratedClipRecord[]) => {
    setHistory(next);
    try {
      localStorage.setItem(GENERATED_HISTORY_KEY, JSON.stringify(next.slice(0, 12)));
    } catch {}
  };

  const savedVideos = useMemo(() => {
    if (!Array.isArray(videos)) return [];
    const set = new Set(savedIds);
    const explicit = videos.filter((v) => set.has(v.id) || v.bookmarkedByMe);
    if (explicit.length > 0) return explicit;
    // Show top shoppable highlights as ready-to-save recommendations when empty
    return videos.filter((v) => Boolean(v?.linkedProduct?.title)).slice(0, 8);
  }, [videos, savedIds]);

  const pollGeneration = (interactionId: string, usedPrompt: string, usedAspect: '16:9' | '9:16', usedDur: number, attempt = 0) => {
    if (attempt > 45) {
      setGenerating(false);
      setGenStatus('Generation is taking longer than expected. Please try again in a moment.');
      return;
    }
    pollTimerRef.current = window.setTimeout(async () => {
      try {
        const r = await fetch(`/api/v1/ai/generate-video?id=${encodeURIComponent(interactionId)}`, {
          cache: 'no-store',
        });
        const d = await r.json().catch(() => ({}));
        if (d?.status === 'completed' && d?.videoUrl) {
          const rec: GeneratedClipRecord = {
            id: interactionId,
            prompt: usedPrompt,
            videoUrl: d.videoUrl,
            aspectRatio: usedAspect,
            duration: usedDur,
            createdAt: new Date().toISOString(),
          };
          setActiveClip(rec);
          saveHistory([rec, ...history.filter((h) => h.id !== rec.id)]);
          setGenerating(false);
          setGenStatus('✓ Studio video rendered with synchronized audio! Preview or publish to VibeLoop below.');
          onNotify('🎬 AI Video ready in AI Video Lab!');
          return;
        }
        if (d?.status === 'failed' || d?.status === 'cancelled' || d?.error) {
          setGenerating(false);
          setGenStatus(`⚠️ ${d?.error || 'Video generation did not complete.'}`);
          return;
        }
        setGenStatus(`🎬 Rendering with Gemini Omni 1.2 Flash (${(attempt + 1) * 4}s)…`);
        pollGeneration(interactionId, usedPrompt, usedAspect, usedDur, attempt + 1);
      } catch {
        pollGeneration(interactionId, usedPrompt, usedAspect, usedDur, attempt + 1);
      }
    }, 4000);
  };

  const handleGenerateVideo = async () => {
    const clean = prompt.trim();
    if (clean.length < 4) {
      setGenStatus('Enter a scene or product commercial prompt (or pick a quick template above).');
      return;
    }
    if (pollTimerRef.current) window.clearTimeout(pollTimerRef.current);
    setGenerating(true);
    setGenStatus('✨ Starting Gemini Omni 1.2 Flash studio render…');
    try {
      const res = await fetch('/api/v1/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          prompt: clean,
          aspectRatio,
          duration,
          resolution,
          withSound,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.id) {
        throw new Error(d?.error || 'Could not start AI video generation.');
      }
      setGenStatus('🎬 Video queued on Gemini Omni 1.2 Flash — rendering frames & stereo audio…');
      pollGeneration(d.id, clean, aspectRatio, duration, 0);
    } catch (err: any) {
      setGenerating(false);
      setGenStatus(`⚠️ ${err?.message || 'Error starting video generation.'}`);
    }
  };

  const handlePublishActiveClip = async () => {
    if (!activeClip?.videoUrl) return;
    setPublishing(true);
    try {
      const res = await fetch('/api/v1/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish_to_feed',
          videoUrl: activeClip.videoUrl,
          caption: activeClip.prompt,
          duration: activeClip.duration,
          tagAsNewArrival,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok) throw new Error(d?.error || 'Publish failed');
      const updated = { ...activeClip, publishedVideoId: d.videoId };
      setActiveClip(updated);
      saveHistory(history.map((h) => (h.id === updated.id ? updated : h)));
      onNotify('🚀 Published live to VibeLoop For You & VL Tube!');
    } catch (err: any) {
      onNotify(err?.message || 'Could not publish clip.');
    } finally {
      setPublishing(false);
    }
  };

  const removeFromSaved = (id: string) => {
    const next = savedIds.filter((x) => x !== id);
    setSavedIds(next);
    try {
      localStorage.setItem(WATCH_LATER_KEY, JSON.stringify(next));
    } catch {}
    onNotify('Removed from Saved list.');
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 1320,
        margin: '0 auto',
        padding: '16px 20px 72px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        color: '#F8FAFC',
      }}
    >
      {/* Top Studio Header */}
      <div
        style={{
          padding: '18px 22px',
          borderRadius: 18,
          background:
            'linear-gradient(135deg, rgba(16, 185, 129, 0.16), rgba(99, 102, 241, 0.16) 55%, rgba(15, 23, 42, 0.96))',
          border: '1px solid rgba(99, 102, 241, 0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 0.8, color: '#6EE7B7', textTransform: 'uppercase' }}>
            VibeLoop Creator &amp; Commerce Workbench
          </div>
          <h1 style={{ margin: '4px 0 0', fontSize: 23, fontWeight: 900, color: '#FFFFFF' }}>
            🎬 AI Video Lab, Describe &amp; Sell, &amp; Orders
          </h1>
          <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 4 }}>
            Generate photorealistic commercials with audio, publish products to VL Market, or track orders &amp; saved items in one place.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => onSelectView('vl_tube')}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid rgba(239, 68, 68, 0.5)',
              background: 'rgba(239, 68, 68, 0.14)',
              color: '#FCA5A5',
              fontSize: 12,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            📺 Open VL Tube →
          </button>
          <button
            type="button"
            onClick={() => onSelectView('for_you')}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#161C2E',
              color: '#E2E8F0',
              fontSize: 12,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ← Back to For You
          </button>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[
          { id: 'ai_video' as const, label: '🎬 AI Video Lab (Gemini Omni)', accent: '#818CF8' },
          { id: 'sell' as const, label: '✨ Describe & Sell on VL Market', accent: '#34D399' },
          {
            id: 'orders_saved' as const,
            label: `📦 My Orders & Saved (${savedIds.length + localOrders.length})`,
            accent: '#38BDF8',
          },
        ].map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              style={{
                padding: '10px 16px',
                borderRadius: 12,
                border: active ? `1.5px solid ${t.accent}` : '1px solid #26304A',
                background: active ? 'rgba(30, 41, 72, 0.92)' : '#121726',
                color: active ? '#FFFFFF' : '#94A3B8',
                fontSize: 13,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: AI VIDEO LAB */}
      {subTab === 'ai_video' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 16,
            alignItems: 'start',
          }}
        >
          {/* Left: Prompt & Controls */}
          <div
            style={{
              padding: 18,
              borderRadius: 16,
              background: '#13192B',
              border: '1px solid #26314E',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 900, color: '#FFFFFF' }}>
              1. Pick a Studio Preset or Write Your Scene Prompt
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {AI_VIDEO_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setPrompt(p.prompt);
                    setAspectRatio(p.aspect);
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 999,
                    border: '1px solid #334155',
                    background: '#1A2238',
                    color: '#E2E8F0',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your product commercial, short film scene, restaurant promo, or music visual…"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: 12,
                borderRadius: 12,
                border: '1px solid #334155',
                background: '#0A0E1A',
                color: '#F8FAFC',
                fontSize: 13,
                lineHeight: 1.5,
                resize: 'vertical',
                outline: 'none',
              }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                Format
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as '16:9' | '9:16')}
                  style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12 }}
                >
                  <option value="16:9">16:9 Widescreen (VL Tube)</option>
                  <option value="9:16">9:16 Vertical (Reels/Ads)</option>
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                Duration
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12 }}
                >
                  <option value={5}>5 seconds</option>
                  <option value={8}>8 seconds</option>
                  <option value={10}>10 seconds</option>
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                Quality
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as '720p' | '1080p')}
                  style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12 }}
                >
                  <option value="720p">720p HD (Fast)</option>
                  <option value="1080p">1080p Full HD</option>
                </select>
              </label>
            </div>

            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12, color: '#CBD5E1' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="checkbox" checked={withSound} onChange={(e) => setWithSound(e.target.checked)} />
                <span>🔊 Synchronized AI Stereo Sound</span>
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="checkbox" checked={tagAsNewArrival} onChange={(e) => setTagAsNewArrival(e.target.checked)} />
                <span>✨ Feature in New Arrivals when published</span>
              </label>
            </div>

            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateVideo}
              style={{
                padding: '12px 18px',
                borderRadius: 12,
                border: 'none',
                background: generating
                  ? '#334155'
                  : 'linear-gradient(90deg, #6366F1, #10B981)',
                color: '#FFFFFF',
                fontSize: 13.5,
                fontWeight: 900,
                cursor: generating ? 'wait' : 'pointer',
              }}
            >
              {generating ? '🎬 Rendering Video with Audio…' : '✨ Generate AI Video Commercial →'}
            </button>

            {genStatus && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: '#0B1020',
                  border: '1px solid #2A3656',
                  fontSize: 12,
                  color: genStatus.startsWith('✓') ? '#6EE7B7' : genStatus.startsWith('⚠️') ? '#FCA5A5' : '#93C5FD',
                  fontWeight: 700,
                }}
              >
                {genStatus}
              </div>
            )}
          </div>

          {/* Right: Live Video Preview & Publish */}
          <div
            style={{
              padding: 18,
              borderRadius: 16,
              background: '#13192B',
              border: '1px solid #26314E',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 900, color: '#FFFFFF' }}>
              2. Studio Preview &amp; One-Click Publish
            </div>
            {activeClip ? (
              <>
                <div
                  style={{
                    borderRadius: 14,
                    overflow: 'hidden',
                    background: '#000',
                    border: '1px solid #2A3554',
                    aspectRatio: activeClip.aspectRatio === '9:16' ? '9 / 16' : '16 / 9',
                    maxHeight: 360,
                    margin: '0 auto',
                    width: '100%',
                  }}
                >
                  <video
                    key={activeClip.videoUrl}
                    src={activeClip.videoUrl}
                    controls
                    autoPlay
                    loop
                    playsInline
                    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                  />
                </div>
                <div style={{ fontSize: 12, color: '#CBD5E1', lineHeight: 1.45 }}>
                  {activeClip.prompt}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={handlePublishActiveClip}
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#10B981',
                      color: '#042F2E',
                      fontSize: 12.5,
                      fontWeight: 900,
                      cursor: publishing ? 'wait' : 'pointer',
                    }}
                  >
                    {activeClip.publishedVideoId
                      ? '✓ Published Live to VibeLoop!'
                      : publishing
                      ? 'Publishing…'
                      : '🚀 Publish to For You & VL Tube'}
                  </button>
                  <a
                    href={activeClip.videoUrl}
                    download={`vibeloop-ai-${activeClip.id}.mp4`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid #334155',
                      background: '#1A2238',
                      color: '#F8FAFC',
                      fontSize: 12.5,
                      fontWeight: 800,
                      textDecoration: 'none',
                    }}
                  >
                    ⬇ Download MP4
                  </a>
                </div>
              </>
            ) : (
              <div
                style={{
                  minHeight: 240,
                  borderRadius: 14,
                  border: '1px dashed #334155',
                  background: '#0B1020',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 24,
                  textAlign: 'center',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 36 }}>🎬</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#E2E8F0' }}>
                  Your rendered AI video commercial will appear here
                </div>
                <div style={{ fontSize: 12, color: '#94A3B8', maxWidth: 340 }}>
                  Choose any preset on the left or describe your product/story to render a studio HD video with sound.
                </div>
              </div>
            )}

            {history.length > 1 && (
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>
                  Recent Renders ({history.length})
                </div>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                  {history.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setActiveClip(h)}
                      style={{
                        flex: '0 0 156px',
                        padding: 8,
                        borderRadius: 10,
                        border: activeClip?.id === h.id ? '1.5px solid #34D399' : '1px solid #26314E',
                        background: '#0D1323',
                        color: '#E2E8F0',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: 10.5, fontWeight: 800, color: '#6EE7B7' }}>
                        {h.aspectRatio} · {h.duration}s
                      </div>
                      <div style={{ fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
                        {h.prompt}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DESCRIBE & SELL ON VL MARKET */}
      {subTab === 'sell' && (
        <div style={{ borderRadius: 16, overflow: 'hidden' }}>
          <DescribeAndSellPanel
            onNotify={onNotify}
            onPublished={() => {
              onNotify('🎉 Listing published live to VL Market & Bazaar!');
              onSelectView('market');
            }}
          />
        </div>
      )}

      {/* TAB 3: MY ORDERS & SAVED */}
      {subTab === 'orders_saved' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Order Tracking Card */}
          <div
            style={{
              padding: 18,
              borderRadius: 16,
              background: '#13192B',
              border: '1px solid #26314E',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
                  📦 Order History, Stripe Receipts &amp; Package Tracking
                </div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                  Track any VL Market or Bazaar Eat order by order ID or checkout email.
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => onSelectView('market')}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 9,
                    border: '1px solid rgba(52, 211, 153, 0.45)',
                    background: 'rgba(16, 185, 129, 0.14)',
                    color: '#6EE7B7',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  🛍️ Shop VL Market
                </button>
                <button
                  type="button"
                  onClick={() => onSelectView('bazaar_eat')}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 9,
                    border: '1px solid rgba(251, 146, 60, 0.45)',
                    background: 'rgba(249, 115, 22, 0.14)',
                    color: '#FDBA74',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  🍽️ Re-Order Bazaar Eat
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                value={trackEmail}
                onChange={(e) => setTrackEmail(e.target.value)}
                placeholder="Enter order # (e.g. ORD-5012) or checkout email…"
                style={{
                  flex: 1,
                  minWidth: 220,
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid #334155',
                  background: '#0A0E1A',
                  color: '#F8FAFC',
                  fontSize: 12.5,
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  const q = trackEmail.trim();
                  if (!q) {
                    setTrackResult('Enter your order ID or email used at Stripe Checkout to check status.');
                    return;
                  }
                  const hit = localOrders.find(
                    (o) =>
                      String(o?.id || '').toLowerCase().includes(q.toLowerCase()) ||
                      String(o?.email || '').toLowerCase().includes(q.toLowerCase())
                  );
                  if (hit) {
                    setTrackResult(`✓ Order ${hit.id} · ${hit.status || 'Confirmed & Processing'} · Total $${Number(hit.total || 0).toFixed(2)}`);
                  } else {
                    setTrackResult(
                      `✓ Receipts & live tracking links for "${q}" are sent immediately from BAZAAR <auth@expediteconsults.com>. Check your inbox or open Bazaar Order Lookup.`
                    );
                  }
                }}
                style={{
                  padding: '9px 16px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#38BDF8',
                  color: '#082F49',
                  fontSize: 12.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                🔍 Track Order
              </button>
            </div>
            {trackResult && (
              <div style={{ fontSize: 12, color: '#7DD3FC', fontWeight: 700 }}>{trackResult}</div>
            )}

            {localOrders.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
                {localOrders.slice(0, 6).map((ord: any, idx: number) => (
                  <div
                    key={ord.id || idx}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: '#0C1222',
                      border: '1px solid #26314E',
                    }}
                  >
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#6EE7B7' }}>
                      {ord.id || `Order #${idx + 1}`} · {ord.status || 'Paid'}
                    </div>
                    <div style={{ fontSize: 12, color: '#E2E8F0', marginTop: 3 }}>
                      {ord.title || ord.summary || 'VL Market Order'}
                    </div>
                    {ord.total != null && (
                      <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 4 }}>
                        Total: ${Number(ord.total).toFixed(2)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Saved Videos & Shoppable Picks */}
          <div
            style={{
              padding: 18,
              borderRadius: 16,
              background: '#13192B',
              border: '1px solid #26314E',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
              🔖 {savedIds.length > 0 ? `Your Saved Videos & Watch Later (${savedIds.length})` : 'Featured Shoppable Picks to Save & Buy'}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: 12,
              }}
            >
              {savedVideos.map((v: any) => {
                const lp = v?.linkedProduct;
                const isExplicitSaved = savedIds.includes(v.id);
                return (
                  <div
                    key={v.id}
                    style={{
                      borderRadius: 14,
                      overflow: 'hidden',
                      background: '#0D1323',
                      border: '1px solid #232E47',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div
                      onClick={() => (onPlayInTube ? onPlayInTube(v.id) : onSelectView('vl_tube'))}
                      style={{ position: 'relative', aspectRatio: '16 / 9', background: '#000', cursor: 'pointer' }}
                    >
                      {v.coverUrl || lp?.imageUrl ? (
                        <img
                          src={v.coverUrl || lp?.imageUrl}
                          alt={lp?.title || v.caption || 'Video'}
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
                      {lp?.priceUsd != null && (
                        <span
                          style={{
                            position: 'absolute',
                            left: 8,
                            bottom: 8,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: 'rgba(16, 185, 129, 0.92)',
                            color: '#042F2E',
                            fontSize: 11,
                            fontWeight: 900,
                          }}
                        >
                          ${Number(lp.priceUsd).toFixed(2)}
                        </span>
                      )}
                    </div>
                    <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                      <div
                        style={{
                          fontSize: 12.5,
                          fontWeight: 800,
                          color: '#F8FAFC',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {lp?.title || v.caption || 'VibeLoop Clip'}
                      </div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                        <button
                          type="button"
                          onClick={() => (onPlayInTube ? onPlayInTube(v.id) : onSelectView('vl_tube'))}
                          style={{
                            flex: 1,
                            padding: '6px 8px',
                            borderRadius: 8,
                            border: '1px solid #334155',
                            background: '#1A2238',
                            color: '#E2E8F0',
                            fontSize: 11.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          ▶ Watch
                        </button>
                        {lp && onOpenProductInMarket && (
                          <button
                            type="button"
                            onClick={() => onOpenProductInMarket(lp)}
                            style={{
                              flex: 1,
                              padding: '6px 8px',
                              borderRadius: 8,
                              border: 'none',
                              background: '#10B981',
                              color: '#042F2E',
                              fontSize: 11.5,
                              fontWeight: 900,
                              cursor: 'pointer',
                            }}
                          >
                            ⚡ Buy Now
                          </button>
                        )}
                        {isExplicitSaved && (
                          <button
                            type="button"
                            onClick={() => removeFromSaved(v.id)}
                            title="Remove from saved"
                            style={{
                              padding: '6px 8px',
                              borderRadius: 8,
                              border: '1px solid #334155',
                              background: '#181E30',
                              color: '#94A3B8',
                              fontSize: 11,
                              cursor: 'pointer',
                            }}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
