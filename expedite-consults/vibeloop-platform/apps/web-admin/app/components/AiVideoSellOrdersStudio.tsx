'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DescribeAndSellPanel } from './DescribeAndSellPanel';
import { VibeLoopOriginalsStudio } from './VibeLoopOriginalsStudio';
import type { VlViewMode } from './VibeLoopWorkspace';

interface ExtensionTurnSpec {
  stageLabel: string;
  extensionDurationSec: number;
  cumulativeEndSec: number;
  compiledExtensionPrompt: string;
}

interface StoryboardPreviewPlan {
  brandOrSubject: string;
  narrationStyle: 'off_camera_voiceover' | 'cinematic_audio_only' | 'on_camera_presenter';
  durationSec: number;
  baseDurationSec?: number;
  act1Range: string;
  act2Range: string;
  act3Range: string;
  act4Range?: string;
  act1Opening: string;
  act2Showcase: string;
  act3DeepDetails?: string;
  act4ClosingResolve?: string;
  act3ClosingResolve?: string;
  closingTitleText: string;
  voiceoverScript: string;
  voiceoverTurn1?: string;
  voiceoverTurn2?: string;
  voiceoverTurn3?: string;
  voiceoverWordCount: number;
  maxVoiceoverWords: number;
  speechEndSec: number;
  soundDesign: string;
  extensionTurns?: ExtensionTurnSpec[];
}

interface GeneratedClipRecord {
  id: string;
  prompt: string;
  videoUrl: string;
  aspectRatio: '16:9' | '9:16';
  duration: number;
  createdAt: string;
  publishedVideoId?: string;
  storyboard?: StoryboardPreviewPlan;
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
  const [subTab, setSubTab] = useState<'originals_movie' | 'ai_video' | 'sell' | 'orders_saved'>('ai_video');

  // AI Video Lab state
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [duration, setDuration] = useState<number>(30);
  const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
  const [withSound, setWithSound] = useState<boolean>(true);
  const [tagAsNewArrival, setTagAsNewArrival] = useState<boolean>(true);
  const [planning, setPlanning] = useState<boolean>(false);
  const [storyboardPlan, setStoryboardPlan] = useState<StoryboardPreviewPlan | null>(null);
  const [storyboardSourcePrompt, setStoryboardSourcePrompt] = useState<string>('');
  const [generating, setGenerating] = useState<boolean>(false);
  const [genStatus, setGenStatus] = useState<string>('');
  const [activeClip, setActiveClip] = useState<GeneratedClipRecord | null>(null);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [history, setHistory] = useState<GeneratedClipRecord[]>([]);
  const pollTimerRef = useRef<number | null>(null);

  const promptWordCount = useMemo(() => {
    const t = prompt.trim();
    return t ? t.split(/\s+/).filter(Boolean).length : 0;
  }, [prompt]);
  const maxSpokenWordsForDuration = useMemo(() => {
    if (duration >= 26) return 42;
    if (duration >= 19) return 30;
    const speechEnd = Math.max(4, duration - 2.5);
    return Math.max(9, Math.min(22, Math.floor(speechEnd * 1.8)));
  }, [duration]);

  // Orders & Saved state
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [localOrders, setLocalOrders] = useState<any[]>([]);
  const [trackEmail, setTrackEmail] = useState('');
  const [trackResult, setTrackResult] = useState<string>('');

  useEffect(() => {
    try {
      const initTab = sessionStorage.getItem('vl_ai_studio_initial_tab');
      if (
        initTab === 'originals_movie' ||
        initTab === 'ai_video' ||
        initTab === 'sell' ||
        initTab === 'orders_saved'
      ) {
        setSubTab(initTab);
        sessionStorage.removeItem('vl_ai_studio_initial_tab');
      }
    } catch {}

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

  const persistFallbackCompletedTurn = async (
    completedId: string,
    usedPrompt: string,
    usedAspect: '16:9' | '9:16',
    completedDur: number,
    usedStoryboard?: StoryboardPreviewPlan
  ) => {
    try {
      const r = await fetch(`/api/v1/ai/generate-video?id=${encodeURIComponent(completedId)}`, {
        cache: 'no-store',
      });
      const d = await r.json().catch(() => ({}));
      if (d?.status === 'completed' && d?.videoUrl) {
        const rec: GeneratedClipRecord = {
          id: completedId,
          prompt: usedPrompt,
          videoUrl: d.videoUrl,
          aspectRatio: usedAspect,
          duration: completedDur,
          createdAt: new Date().toISOString(),
          storyboard: usedStoryboard,
        };
        setActiveClip(rec);
        saveHistory([rec, ...history.filter((h) => h.id !== rec.id)]);
        setGenerating(false);
        setGenStatus(`✓ Saved ${completedDur}s commercial clip! Preview or publish below.`);
        onNotify(`🎬 ${completedDur}s AI Commercial ready!`);
        return true;
      }
    } catch {}
    return false;
  };

  const pollGeneration = (
    interactionId: string,
    usedPrompt: string,
    usedAspect: '16:9' | '9:16',
    usedRes: '720p' | '1080p',
    totalTargetDur: number,
    currentSegmentEndSec: number,
    remainingExtensions: ExtensionTurnSpec[],
    stageLabel: string,
    usedStoryboard?: StoryboardPreviewPlan,
    attempt = 0
  ) => {
    if (attempt > 105) {
      setGenerating(false);
      setGenStatus('Generation is taking longer than expected. Please try again in a moment.');
      return;
    }
    pollTimerRef.current = window.setTimeout(async () => {
      try {
        const hasNextStage = remainingExtensions.length > 0;
        const pollUrl = `/api/v1/ai/generate-video?id=${encodeURIComponent(interactionId)}${
          hasNextStage ? '&skipPersist=1' : ''
        }`;
        const r = await fetch(pollUrl, { cache: 'no-store' });
        const d = await r.json().catch(() => ({}));

        if (d?.status === 'completed' && hasNextStage) {
          // Automatically chain the next seamless stateful turn via previous_interaction_id!
          const [nextExt, ...restExts] = remainingExtensions;
          setGenStatus(`🎬 ${nextExt.stageLabel} — seamlessly extending commercial to ${nextExt.cumulativeEndSec}s…`);
          const extRes = await fetch('/api/v1/ai/generate-video', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'extend_turn',
              previousInteractionId: interactionId,
              extensionPrompt: nextExt.compiledExtensionPrompt,
              extensionDuration: nextExt.extensionDurationSec,
              aspectRatio: usedAspect,
              resolution: usedRes,
              hasMoreExtensions: restExts.length > 0,
            }),
          });
          const extData = await extRes.json().catch(() => ({}));
          if (!extRes.ok || !extData?.id) {
            const rescued = await persistFallbackCompletedTurn(
              interactionId,
              usedPrompt,
              usedAspect,
              currentSegmentEndSec,
              usedStoryboard
            );
            if (!rescued) {
              setGenerating(false);
              setGenStatus(`⚠️ ${extData?.error || 'Could not extend video segment.'}`);
            }
            return;
          }
          if (extData.status === 'completed' && extData.videoUrl && restExts.length === 0) {
            const rec: GeneratedClipRecord = {
              id: extData.id,
              prompt: usedPrompt,
              videoUrl: extData.videoUrl,
              aspectRatio: usedAspect,
              duration: totalTargetDur,
              createdAt: new Date().toISOString(),
              storyboard: usedStoryboard,
            };
            setActiveClip(rec);
            saveHistory([rec, ...history.filter((h) => h.id !== rec.id)]);
            setGenerating(false);
            setGenStatus(
              `✓ Full ${totalTargetDur}s detailed commercial rendered with complete ending! Preview or publish below.`
            );
            onNotify(`🎬 Complete ${totalTargetDur}s AI Commercial ready!`);
            return;
          }
          pollGeneration(
            extData.id,
            usedPrompt,
            usedAspect,
            usedRes,
            totalTargetDur,
            nextExt.cumulativeEndSec,
            restExts,
            nextExt.stageLabel,
            usedStoryboard,
            0
          );
          return;
        }

        if (d?.status === 'completed' && d?.videoUrl) {
          const rec: GeneratedClipRecord = {
            id: interactionId,
            prompt: usedPrompt,
            videoUrl: d.videoUrl,
            aspectRatio: usedAspect,
            duration: totalTargetDur,
            createdAt: new Date().toISOString(),
            storyboard: usedStoryboard,
          };
          setActiveClip(rec);
          saveHistory([rec, ...history.filter((h) => h.id !== rec.id)]);
          setGenerating(false);
          setGenStatus(
            `✓ Full ${totalTargetDur}s detailed commercial rendered with resolved ending! Preview or publish below.`
          );
          onNotify(`🎬 Complete ${totalTargetDur}s AI Commercial ready in AI Video Lab!`);
          return;
        }

        if (d?.status === 'failed' || d?.status === 'cancelled' || d?.error) {
          setGenerating(false);
          setGenStatus(`⚠️ ${d?.error || 'Video generation did not complete.'}`);
          return;
        }

        setGenStatus(
          `🎬 ${stageLabel} (${usedStoryboard?.brandOrSubject || 'Studio Commercial'}) — ${(attempt + 1) * 4}s…`
        );
        pollGeneration(
          interactionId,
          usedPrompt,
          usedAspect,
          usedRes,
          totalTargetDur,
          currentSegmentEndSec,
          remainingExtensions,
          stageLabel,
          usedStoryboard,
          attempt + 1
        );
      } catch {
        pollGeneration(
          interactionId,
          usedPrompt,
          usedAspect,
          usedRes,
          totalTargetDur,
          currentSegmentEndSec,
          remainingExtensions,
          stageLabel,
          usedStoryboard,
          attempt + 1
        );
      }
    }, 4000);
  };

  const handlePreviewStoryboard = async () => {
    const clean = prompt.trim();
    if (clean.length < 4) {
      setGenStatus('Enter your commercial script or product details first to preview the 30s 4-scene storyboard.');
      return;
    }
    setPlanning(true);
    setGenStatus(`🎯 AI Commercial Director is building your detailed ${duration}s storyboard & voiceover (0 video credits)…`);
    try {
      const res = await fetch('/api/v1/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'plan_storyboard',
          prompt: clean,
          aspectRatio,
          duration,
          resolution,
          withSound,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.storyboard) {
        throw new Error(d?.error || 'Could not generate storyboard plan.');
      }
      setStoryboardPlan(d.storyboard);
      setStoryboardSourcePrompt(clean);
      if (typeof d.duration === 'number') setDuration(d.duration);
      setGenStatus(
        `✓ Detailed ${d.duration || duration}s Commercial Storyboard ready (0 credits used)! Review or edit scenes below, then click Render.`
      );
    } catch (err: any) {
      setGenStatus(`⚠️ ${err?.message || 'Could not build storyboard preview.'}`);
    } finally {
      setPlanning(false);
    }
  };

  const handleGenerateVideo = async () => {
    const clean = prompt.trim();
    if (clean.length < 4) {
      setGenStatus('Enter a scene or product commercial prompt (or pick a quick template above).');
      return;
    }
    if (pollTimerRef.current) window.clearTimeout(pollTimerRef.current);
    setGenerating(true);
    setGenStatus(`✨ AI Commercial Director planning detailed ${duration}s multi-scene ad & complete voiceover ending…`);
    try {
      const useCustomStoryboard =
        storyboardPlan && storyboardSourcePrompt === clean ? storyboardPlan : undefined;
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
          customStoryboard: useCustomStoryboard,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || (!d?.id && !d?.videoUrl)) {
        throw new Error(d?.error || 'Could not start AI video generation.');
      }
      const effectiveDuration = Number(d.duration || duration);
      const baseDur = Number(d.baseDuration || effectiveDuration);
      const extTurns: ExtensionTurnSpec[] = Array.isArray(d.extensionTurns) ? d.extensionTurns : [];
      if (effectiveDuration !== duration) setDuration(effectiveDuration);
      if (d.storyboard) {
        setStoryboardPlan(d.storyboard);
        setStoryboardSourcePrompt(clean);
      }
      if (d.status === 'completed' && d.videoUrl && extTurns.length === 0) {
        const rec: GeneratedClipRecord = {
          id: d.id || `ai-${Date.now()}`,
          prompt: clean,
          videoUrl: d.videoUrl,
          aspectRatio,
          duration: effectiveDuration,
          createdAt: new Date().toISOString(),
          storyboard: d.storyboard,
        };
        setActiveClip(rec);
        saveHistory([rec, ...history.filter((h) => h.id !== rec.id)]);
        setGenerating(false);
        setGenStatus(
          `✓ Full ${effectiveDuration}s detailed commercial rendered with resolved ending! Preview or publish below.`
        );
        return;
      }
      const totalParts = extTurns.length + 1;
      const part1Label =
        totalParts > 1
          ? `Part 1 of ${totalParts} · Opening & Product Details (0s–${baseDur}s)`
          : `Rendering complete ${effectiveDuration}s commercial`;
      setGenStatus(`🎬 ${part1Label}…`);
      pollGeneration(
        d.id,
        clean,
        aspectRatio,
        resolution,
        effectiveDuration,
        baseDur,
        extTurns,
        part1Label,
        d.storyboard,
        0
      );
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
            🎬 VibeLoop Originals Movie Studio, AI Commercial Lab &amp; Market
          </h1>
          <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 4 }}>
            Produce your own widescreen movies &amp; episodes with Cast Bible &amp; subtitles, render 30s product commercials, or sell on VL Market.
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
          {
            id: 'originals_movie' as const,
            label: '🎥 VibeLoop Originals Movie Studio (New)',
            accent: '#FBBF24',
          },
          { id: 'ai_video' as const, label: '🎬 AI Commercial Lab (30s Ads)', accent: '#818CF8' },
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

      {/* TAB 0: VIBELOOP ORIGINALS MOVIE & EPISODE STUDIO */}
      {subTab === 'originals_movie' && (
        <VibeLoopOriginalsStudio
          onNotify={onNotify}
          onSelectView={onSelectView}
          onPlayInTube={onPlayInTube}
        />
      )}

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
              onChange={(e) => {
                setPrompt(e.target.value);
                if (storyboardPlan && e.target.value.trim() !== storyboardSourcePrompt) {
                  setStoryboardPlan(null);
                }
              }}
              placeholder="Paste your brand copy, product pitch, or scene idea — our AI Commercial Director automatically turns long scripts into 3 coherent visual scenes + a complete voiceover that never cuts off…"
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

            {/* Smart 30s Detailed Commercial Pacing & Anti-Cutoff Advisor */}
            {promptWordCount > 0 && (
              <div
                style={{
                  padding: '8px 11px',
                  borderRadius: 10,
                  background:
                    promptWordCount > maxSpokenWordsForDuration
                      ? 'rgba(16, 185, 129, 0.11)'
                      : 'rgba(99, 102, 241, 0.11)',
                  border:
                    promptWordCount > maxSpokenWordsForDuration
                      ? '1px solid rgba(52, 211, 153, 0.35)'
                      : '1px solid rgba(129, 140, 248, 0.32)',
                  fontSize: 11.5,
                  color: '#CBD5E1',
                  lineHeight: 1.45,
                }}
              >
                {promptWordCount > maxSpokenWordsForDuration ? (
                  <>
                    <strong style={{ color: '#6EE7B7' }}>
                      🎯 {duration}s Complete Commercial Protection ({promptWordCount} words entered):
                    </strong>{' '}
                    AI Commercial Director converts your script into{' '}
                    <strong>{duration >= 26 ? '4 detailed B-roll visual chapters' : '3 meaningful B-roll visual scenes'}</strong>{' '}
                    + a complete <strong>≤{maxSpokenWordsForDuration}-word broadcast voiceover</strong> that finishes 2.5s early with a clean closing brand card.
                  </>
                ) : (
                  <>
                    <strong style={{ color: '#A5B4FC' }}>
                      ✓ Full {duration}s Detailed Commercial ({promptWordCount} words):
                    </strong>{' '}
                    {duration >= 26
                      ? 'Renders 4 rich visual scenes (0–5s Hook → 5–12s Details → 12–22s Deep Showcase → 22–30s Brand Finale) in one continuous 30s MP4.'
                      : 'Structured automatically into Opening → Core Showcase → 2.5s Settled Closing Hero Shot so nothing cuts off.'}
                  </>
                )}
              </div>
            )}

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
                Ad Duration
                <select
                  value={duration}
                  onChange={(e) => {
                    setDuration(Number(e.target.value));
                    setStoryboardPlan(null);
                  }}
                  style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12 }}
                >
                  <option value={30}>30 seconds (Full Detailed Ad)</option>
                  <option value={20}>20 seconds (Standard Commercial)</option>
                  <option value={15}>15 seconds (Fast Single-Pass)</option>
                  <option value={10}>10 seconds (Quick Teaser)</option>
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
                <span>🔊 Synchronized AI Stereo Sound &amp; Broadcast Voiceover</span>
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="checkbox" checked={tagAsNewArrival} onChange={(e) => setTagAsNewArrival(e.target.checked)} />
                <span>✨ Feature in New Arrivals when published</span>
              </label>
            </div>

            {/* Free Pre-Flight 4-Scene 30s Storyboard & Voiceover Editor (0 Video Credits!) */}
            {storyboardPlan && (
              <div
                style={{
                  padding: 12,
                  borderRadius: 12,
                  background: '#0B1020',
                  border: '1px solid rgba(52, 211, 153, 0.45)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ fontSize: 12, fontWeight: 900, color: '#6EE7B7' }}>
                    🎬 Approved {storyboardPlan.durationSec}s Commercial Plan · {storyboardPlan.brandOrSubject}
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: '#93C5FD' }}>
                    Editable before render · 0 preview credits
                  </span>
                </div>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                  <span>Scene 1 [{storyboardPlan.act1Range}] — Opening Visual Hook</span>
                  <input
                    value={storyboardPlan.act1Opening}
                    onChange={(e) => setStoryboardPlan({ ...storyboardPlan, act1Opening: e.target.value })}
                    style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #2A3656', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                  <span>Scene 2 [{storyboardPlan.act2Range}] — Product &amp; Feature Details</span>
                  <input
                    value={storyboardPlan.act2Showcase}
                    onChange={(e) => setStoryboardPlan({ ...storyboardPlan, act2Showcase: e.target.value })}
                    style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #2A3656', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
                  />
                </label>

                {storyboardPlan.act4Range && (
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                    <span>Scene 3 [{storyboardPlan.act3Range}] — Deep Craftsmanship &amp; Real-World Showcase</span>
                    <input
                      value={storyboardPlan.act3DeepDetails || ''}
                      onChange={(e) => setStoryboardPlan({ ...storyboardPlan, act3DeepDetails: e.target.value })}
                      style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #2A3656', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
                    />
                  </label>
                )}

                <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                  <span>
                    {storyboardPlan.act4Range ? `Scene 4 [${storyboardPlan.act4Range}]` : `Scene 3 [${storyboardPlan.act3Range}]`} — Closing Hero &amp; Brand Finale (2.5s Clean Hold)
                  </span>
                  <input
                    value={storyboardPlan.act4ClosingResolve || storyboardPlan.act3ClosingResolve || ''}
                    onChange={(e) =>
                      setStoryboardPlan({
                        ...storyboardPlan,
                        act4ClosingResolve: e.target.value,
                        act3ClosingResolve: e.target.value,
                      })
                    }
                    style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #2A3656', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
                  />
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                    <span>Closing On-Screen Title</span>
                    <input
                      value={storyboardPlan.closingTitleText}
                      onChange={(e) => setStoryboardPlan({ ...storyboardPlan, closingTitleText: e.target.value })}
                      style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #2A3656', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
                    />
                  </label>
                  {storyboardPlan.narrationStyle !== 'cinematic_audio_only' && (
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                      <span>
                        Off-Camera Broadcast Voiceover (finishes by {storyboardPlan.speechEndSec}s · max {storyboardPlan.maxVoiceoverWords} words)
                      </span>
                      <input
                        value={storyboardPlan.voiceoverScript}
                        onChange={(e) => setStoryboardPlan({ ...storyboardPlan, voiceoverScript: e.target.value })}
                        style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #2A3656', background: '#11182D', color: '#6EE7B7', fontSize: 11.5, fontWeight: 700 }}
                      />
                    </label>
                  )}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={planning || generating}
                onClick={handlePreviewStoryboard}
                style={{
                  padding: '11px 13px',
                  borderRadius: 12,
                  border: '1px solid rgba(129, 140, 248, 0.5)',
                  background: 'rgba(30, 41, 72, 0.88)',
                  color: '#C7D2FE',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: planning || generating ? 'wait' : 'pointer',
                }}
              >
                {planning ? '🎯 Planning Scenes…' : `🎯 Preview ${duration}s Plan (0 Credits)`}
              </button>
              <button
                type="button"
                disabled={generating || planning}
                onClick={handleGenerateVideo}
                style={{
                  flex: 1,
                  minWidth: 210,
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
                {generating
                  ? `🎬 Rendering Detailed ${duration}s Commercial…`
                  : storyboardPlan
                  ? `✨ Render Approved ${duration}s Commercial →`
                  : `✨ Generate Detailed ${duration}s Commercial →`}
              </button>
            </div>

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
                {activeClip.storyboard?.voiceoverScript && (
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 9,
                      background: 'rgba(16, 185, 129, 0.1)',
                      border: '1px solid rgba(52, 211, 153, 0.3)',
                      fontSize: 11.5,
                      color: '#A7F3D0',
                      lineHeight: 1.45,
                    }}
                  >
                    <strong>🎙️ Complete Broadcast Narration ({activeClip.duration}s):</strong> &ldquo;
                    {activeClip.storyboard.voiceoverScript}&rdquo;
                    {activeClip.storyboard.closingTitleText
                      ? ` · Closing Card: "${activeClip.storyboard.closingTitleText}"`
                      : ''}
                  </div>
                )}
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
