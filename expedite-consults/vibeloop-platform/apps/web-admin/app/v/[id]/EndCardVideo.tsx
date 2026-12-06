'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  computeCompositePreview,
  type VideoEffectsConfig,
  type VideoTextOverlay,
} from '@/lib/video-effects';
import VideoEffectsLayer from '@/app/components/VideoEffectsLayer';
import { ORGANIC_WAVE5_VIDEOS } from '@/lib/organic-wave5-videos';
import { OMNI_WAVE3_VIDEOS } from '@/lib/omni-wave3-videos';
import {
  attachYouTubeTelemetryListener,
  computeSmartMidRollScheduleSec,
  DEFAULT_SMART_AD_CONFIG,
  evaluateMidRollCue,
  loadSmartAdConfig,
  recordSmartAdEvent,
  selectDynamicAdPod,
  type SmartAdConfig,
} from '@/lib/smart-ad-engine';

const VIBELOOP_SPHERA_TAG_AUDIO_URL =
  'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-organic-v1/vibeloop_sphera_bazaar_tag_v1.mp3';
const SHARED_AD_MIN_MS = 5000;

function extractYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const m = String(url).match(
    /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return m ? m[1] : null;
}

function openBazaarOrMarketCheckout(prod: any) {
  if (!prod) return;
  if (typeof window !== 'undefined') {
    if (prod.brand === 'BAZAAR EAT') {
      window.location.href = '/?view=bazaar_eat';
      return;
    }
    const focusPayload = {
      productId: String(prod.id || ''),
      productTitle: String(prod.title || ''),
      query: String(prod.title || ''),
      priceUsd: Number(prod.priceUsd || 29.99),
      imageUrl: String(prod.imageUrl || ''),
      brand: String(prod.brand || 'SPHERA-BAZAAR'),
      sku: String(prod.sku || prod.id || 'BZR-LIVE'),
    };
    try {
      sessionStorage.setItem('vl_pending_market_focus', JSON.stringify(focusPayload));
    } catch {}
    window.location.href = `https://bazaar-standalone.vercel.app/p/${encodeURIComponent(String(prod.id || ''))}?utm_source=vibeloop_vlvideo`;
  }
}

/**
 * VL Video Standalone Player (/v/[id]):
 * Supports BOTH Native MP4 and YouTube embeds with VibeLoop's full Smart Ad Engine:
 * - Pre-Roll (0:00) + Smart Mid-Roll (7m on 15m videos; every 10m on 20m / 1h / 2h / 3h / 20h videos) + Spoken Voiceover Tag
 * - Crystal-Clear HD Corner Product Showcase + Non-Intrusive Pause Ad on Native MP4s
 * - Eye-Level 3-Product Live Video Advert Rail beside YouTube videos
 * - Signature VibeLoop End Card on completion
 */
export default function EndCardVideo({
  src,
  handle,
  videoId,
  caption = '',
  hashtags = [],
  isWidescreen = false,
  maxHeight = 620,
  poster,
  filterPreset,
  effectsConfig,
  textOverlay,
  voiceoverUrl,
  originalVolume = 1,
  voiceoverVolume = 1,
  durationSec = 15,
}: {
  src: string;
  handle: string;
  videoId: string;
  caption?: string | null;
  hashtags?: string[] | null;
  isWidescreen?: boolean;
  maxHeight?: number;
  poster?: string | null;
  filterPreset?: string | null;
  effectsConfig?: VideoEffectsConfig | null;
  textOverlay?: VideoTextOverlay | null;
  voiceoverUrl?: string | null;
  originalVolume?: number;
  voiceoverVolume?: number;
  durationSec?: number;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const voRef = useRef<HTMLAudioElement | null>(null);
  const adVideoRef = useRef<HTMLVideoElement | null>(null);
  const adTagAudioRef = useRef<HTMLAudioElement | null>(null);

  const [ended, setEnded] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [mainPaused, setMainPaused] = useState(false);
  const [smartAdCfg, setSmartAdCfg] = useState<SmartAdConfig>(DEFAULT_SMART_AD_CONFIG);
  const [adBreakActive, setAdBreakActive] = useState(false);
  const [adBreakKind, setAdBreakKind] = useState<'preroll' | 'midroll'>('preroll');
  const [adPhase, setAdPhase] = useState<'video' | 'outro_tag'>('video');
  const [adTotalMs, setAdTotalMs] = useState(15000);
  const [adRemainingMs, setAdRemainingMs] = useState(15000);
  const [adCurrentCommercial, setAdCurrentCommercial] = useState<any | null>(null);
  const [adMuted, setAdMuted] = useState(false);
  const [cornerStep, setCornerStep] = useState(0);

  const adBreakActiveRef = useRef(false);
  const adPhaseRef = useRef<'video' | 'outro_tag'>('video');
  const adPodQueueRef = useRef<any[]>([]);
  const adPodIndexRef = useRef(0);
  const preRollPlayedIdRef = useRef('');
  const completedCuesRef = useRef<Set<number>>(new Set());
  const lastPlaybackSecRef = useRef(0);
  const lastBreakEndedAtMsRef = useRef(0);
  const resumeTimeRef = useRef(0);
  const ytWatchSecRef = useRef(0);
  const ytRealDurRef = useRef(0);
  const ytPausedRef = useRef(false);
  const globalAdStepRef = useRef(0);
  const autoMutedRef = useRef(false);

  const ytId = extractYouTubeId(src);
  const isMovieOrShow = !/^(vid-omni-|vid-kling-prod-|vid-eats-w4-|vid-org-w5-|vid-bzr-|vid-new-arrival-)/.test(
    String(videoId || '')
  );

  const commercialPool = useMemo(() => {
    return [...OMNI_WAVE3_VIDEOS, ...ORGANIC_WAVE5_VIDEOS].map((wv) => ({
      id: wv.id,
      videoUrl: wv.videoUrl,
      coverUrl: wv.coverUrl,
      duration: 10,
      caption: wv.title,
      linkedProduct: {
        id: wv.productId,
        title: wv.title,
        priceUsd: wv.priceUsd,
        imageUrl: wv.productImageUrl || wv.coverUrl,
        ctaText: 'Quick Buy',
        brand: wv.brand || 'VibeLoop · Sphera Bazaar',
        sku: String(wv.productId || wv.id).toUpperCase(),
      },
    }));
  }, []);

  const currentMovieMeta = useMemo(
    () => ({ id: videoId, caption: caption || '', hashtags: hashtags || [] }),
    [videoId, caption, hashtags]
  );

  const activeCornerCommercial = useMemo(() => {
    if (commercialPool.length === 0) return null;
    const midId = String(adCurrentCommercial?.id || '');
    const filtered = commercialPool.filter((c) => c.id !== videoId && (!midId || c.id !== midId));
    if (filtered.length === 0) return commercialPool[0] || null;
    return filtered[cornerStep % filtered.length] || filtered[0];
  }, [commercialPool, videoId, adCurrentCommercial?.id, cornerStep]);

  const activeCornerProduct = activeCornerCommercial?.linkedProduct || null;
  const activeAdProduct = (adCurrentCommercial || activeCornerCommercial)?.linkedProduct || null;

  useEffect(() => {
    adBreakActiveRef.current = adBreakActive;
  }, [adBreakActive]);

  useEffect(() => {
    adPhaseRef.current = adPhase;
  }, [adPhase]);

  useEffect(() => {
    setSmartAdCfg(loadSmartAdConfig());
    const onCfg = (e: any) => {
      if (e?.detail) setSmartAdCfg(e.detail);
    };
    window.addEventListener('vl:smart-ad-config-updated', onCfg);
    return () => window.removeEventListener('vl:smart-ad-config-updated', onCfg);
  }, []);

  useEffect(() => {
    const unlockAudio = (ev: Event) => {
      if (!autoMutedRef.current) return;
      const targetEl = ev?.target as HTMLElement | null;
      if (targetEl?.closest?.('[data-vl-shared-mute-toggle="true"]')) {
        autoMutedRef.current = false;
        return;
      }
      autoMutedRef.current = false;
      setAdMuted(false);
      if (adVideoRef.current && adBreakActiveRef.current && adPhaseRef.current === 'video') {
        adVideoRef.current.volume = 1;
        adVideoRef.current.muted = false;
        if (adVideoRef.current.paused) adVideoRef.current.play().catch(() => {});
      }
      if (adTagAudioRef.current && adBreakActiveRef.current && adPhaseRef.current === 'outro_tag') {
        adTagAudioRef.current.volume = 1;
        adTagAudioRef.current.muted = false;
        if (adTagAudioRef.current.paused) adTagAudioRef.current.play().catch(() => {});
      }
      if (ref.current && !adBreakActiveRef.current) {
        ref.current.muted = false;
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
    window.addEventListener('keydown', unlockAudio, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio, { capture: true } as any);
      window.removeEventListener('keydown', unlockAudio, { capture: true } as any);
    };
  }, []);

  useEffect(() => {
    if (adBreakActive || commercialPool.length < 2) return;
    const t = window.setInterval(() => setCornerStep((s) => s + 1), 12000);
    return () => window.clearInterval(t);
  }, [adBreakActive, commercialPool.length]);

  const sendYtCommand = useCallback((func: 'pauseVideo' | 'playVideo' | 'mute' | 'unMute') => {
    const win = ytIframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');
    } catch {}
  }, []);

  useEffect(() => {
    if (ref.current) {
      ref.current.volume = Math.min(1, Math.max(0, originalVolume));
      ref.current.playbackRate = effectsConfig?.playbackRate || 1;
    }
    if (voRef.current) voRef.current.volume = Math.min(1, Math.max(0, voiceoverVolume));
  }, [originalVolume, voiceoverVolume, effectsConfig?.playbackRate]);

  const finishAdBreak = useCallback(() => {
    if (adVideoRef.current) {
      try {
        adVideoRef.current.pause();
      } catch {}
    }
    if (adTagAudioRef.current) {
      try {
        adTagAudioRef.current.pause();
        adTagAudioRef.current.currentTime = 0;
      } catch {}
    }
    recordSmartAdEvent('complete', {
      kind: adBreakKind,
      durationSec: Math.round(adTotalMs / 1000),
      cfg: smartAdCfg,
    });
    adPodQueueRef.current = [];
    adPodIndexRef.current = 0;
    lastBreakEndedAtMsRef.current = Date.now();
    setAdPhase('video');
    setAdBreakActive(false);
    setAdRemainingMs(15000);
    setMainPaused(false);

    const el = ref.current;
    if (el) {
      el.muted = adMuted;
      el.volume = Math.min(1, Math.max(0, originalVolume));
      if (resumeTimeRef.current > 0 && Math.abs(el.currentTime - resumeTimeRef.current) > 0.4) {
        try {
          el.currentTime = resumeTimeRef.current;
        } catch {}
      }
      el.play().catch((err: any) => {
        if (err?.name === 'NotAllowedError') {
          autoMutedRef.current = true;
          el.muted = true;
          setAdMuted(true);
          el.play().catch(() => {});
        }
      });
    }
    if (ytId) {
      sendYtCommand(adMuted ? 'mute' : 'unMute');
      sendYtCommand('playVideo');
      window.setTimeout(() => {
        sendYtCommand(adMuted ? 'mute' : 'unMute');
        sendYtCommand('playVideo');
      }, 280);
    }
  }, [adBreakKind, adTotalMs, smartAdCfg, adMuted, originalVolume, ytId, sendYtCommand]);

  const beginAdOutroTag = useCallback(() => {
    const nextIdx = adPodIndexRef.current + 1;
    if (nextIdx < adPodQueueRef.current.length) {
      const nextSpot = adPodQueueRef.current[nextIdx];
      adPodIndexRef.current = nextIdx;
      const nextMs = Math.max(SHARED_AD_MIN_MS, Math.round(Number(nextSpot.duration || 12) * 1000));
      recordSmartAdEvent('impression', { kind: adBreakKind, cfg: smartAdCfg });
      setAdCurrentCommercial(nextSpot);
      setAdTotalMs(nextMs + 4800);
      setAdRemainingMs(nextMs + 4800);
      setAdPhase('video');
      return;
    }
    setAdPhase('outro_tag');
    setAdTotalMs(4800);
    setAdRemainingMs(4800);
  }, [adBreakKind, smartAdCfg]);

  const triggerAdBreak = useCallback(
    (kind: 'preroll' | 'midroll') => {
      if (commercialPool.length === 0 || smartAdCfg.subscriptionPlan === 'premium') return;
      const pod = selectDynamicAdPod({
        pool: commercialPool,
        currentMovie: currentMovieMeta,
        kind,
        cfg: smartAdCfg,
        seedOffset: globalAdStepRef.current++,
      });
      if (pod.length === 0) return;

      const firstAd = pod[0];
      const firstMs = Math.max(10000, Math.round(Number(firstAd.duration || 12) * 1000));
      adPodQueueRef.current = pod;
      adPodIndexRef.current = 0;
      recordSmartAdEvent('impression', { kind, cfg: smartAdCfg });

      const el = ref.current;
      if (el) {
        resumeTimeRef.current = kind === 'preroll' ? 0 : el.currentTime;
        el.pause();
      } else {
        resumeTimeRef.current = 0;
      }
      voRef.current?.pause();
      sendYtCommand('pauseVideo');

      setCornerStep((s) => s + 1);
      setMainPaused(false);
      setAdBreakKind(kind);
      setAdCurrentCommercial(firstAd);
      setAdPhase('video');
      setAdTotalMs(firstMs + 4800);
      setAdRemainingMs(firstMs + 4800);
      setAdBreakActive(true);
    },
    [commercialPool, currentMovieMeta, smartAdCfg, sendYtCommand]
  );

  // Trigger Pre-Roll (0:00) on movies & shows
  useEffect(() => {
    completedCuesRef.current = new Set();
    lastPlaybackSecRef.current = 0;
    lastBreakEndedAtMsRef.current = 0;
    resumeTimeRef.current = 0;
    ytWatchSecRef.current = 0;
    ytRealDurRef.current = 0;
    ytPausedRef.current = false;

    if (
      isMovieOrShow &&
      smartAdCfg.preRollEnabled &&
      smartAdCfg.subscriptionPlan !== 'premium' &&
      commercialPool.length > 0 &&
      preRollPlayedIdRef.current !== videoId
    ) {
      preRollPlayedIdRef.current = videoId;
      triggerAdBreak('preroll');
    }
  }, [videoId, isMovieOrShow, smartAdCfg.preRollEnabled, smartAdCfg.subscriptionPlan, commercialPool.length, triggerAdBreak]);

  // Keep YouTube iframe paused continuously while an ad break is active
  useEffect(() => {
    if (!adBreakActive || !ytId) return;
    sendYtCommand('pauseVideo');
    const hold = window.setInterval(() => sendYtCommand('pauseVideo'), 350);
    return () => window.clearInterval(hold);
  }, [adBreakActive, ytId, sendYtCommand]);

  // Live YouTube telemetry (`infoDelivery`) + 7m-on-15m / every-10m-on-20m+ mid-roll scheduler
  useEffect(() => {
    if (!ytId) return;
    return attachYouTubeTelemetryListener(
      () => ytIframeRef.current,
      (info) => {
        if (typeof info.duration === 'number' && info.duration > 1) {
          ytRealDurRef.current = info.duration;
        }
        if (typeof info.playerState === 'number') {
          ytPausedRef.current = info.playerState === 2 || info.playerState === 0;
          if (info.playerState === 0 && !adBreakActiveRef.current) {
            setEnded(true);
          }
        }
        if (typeof info.currentTime === 'number' && !adBreakActiveRef.current) {
          ytWatchSecRef.current = info.currentTime;
        }
      }
    );
  }, [ytId, videoId]);

  useEffect(() => {
    if (!ytId || !isMovieOrShow) return;
    if (smartAdCfg.subscriptionPlan === 'premium' || smartAdCfg.maxBreakSeconds <= 0) return;

    const tick = window.setInterval(() => {
      if (adBreakActiveRef.current || ytPausedRef.current) return;
      const prevSec = ytWatchSecRef.current;
      ytWatchSecRef.current += 1;
      const curSec = ytWatchSecRef.current;
      lastPlaybackSecRef.current = curSec;
      const dur =
        ytRealDurRef.current > 15
          ? ytRealDurRef.current
          : Math.max(120, Number(durationSec || 900));
      const schedule = computeSmartMidRollScheduleSec(dur, smartAdCfg);
      const decision = evaluateMidRollCue({
        currentTimeSec: curSec,
        durationSec: dur,
        scheduleSec: schedule,
        completedCues: completedCuesRef.current,
        preloadLeadSec: smartAdCfg.preloadLeadSeconds || 30,
        lastPlaybackSec: prevSec,
        msSinceLastBreak:
          lastBreakEndedAtMsRef.current > 0
            ? Date.now() - lastBreakEndedAtMsRef.current
            : Number.MAX_SAFE_INTEGER,
        seekCatchUpCooldownSec: smartAdCfg.seekCatchUpCooldownSec ?? 180,
      });
      for (const sk of decision.skippedCues) {
        completedCuesRef.current.add(sk);
      }
      if (decision.action === 'trigger' && decision.cueSec !== null) {
        completedCuesRef.current.add(decision.cueSec);
        triggerAdBreak('midroll');
      }
    }, 1000);
    return () => window.clearInterval(tick);
  }, [ytId, isMovieOrShow, durationSec, smartAdCfg, triggerAdBreak]);

  // Drive <video> commercial pod + spoken "VibeLoop & Sphera Bazaar" voiceover tag
  useEffect(() => {
    if (!adBreakActive) return;

    if (adPhase === 'outro_tag') {
      const tagAudio = adTagAudioRef.current;
      if (tagAudio) {
        tagAudio.currentTime = 0;
        tagAudio.volume = 1;
        tagAudio.muted = adMuted;
        tagAudio.play().catch((err: any) => {
          if (err?.name === 'NotAllowedError') {
            autoMutedRef.current = true;
            tagAudio.muted = true;
            setAdMuted(true);
            tagAudio.play().catch(() => {});
          }
        });
      }
      const tagTimer = window.setInterval(() => {
        const aNow = adTagAudioRef.current;
        if (aNow && Number.isFinite(aNow.duration) && aNow.duration > 0.5) {
          const fullMs = Math.round(aNow.duration * 1000);
          const curMs = Math.round(aNow.currentTime * 1000);
          setAdTotalMs(fullMs);
          setAdRemainingMs(Math.max(0, fullMs - curMs));
          if (aNow.ended) {
            window.clearInterval(tagTimer);
            finishAdBreak();
          }
          return;
        }
        setAdRemainingMs((prev) => {
          const next = prev - 100;
          if (next <= 0) {
            window.clearInterval(tagTimer);
            finishAdBreak();
            return 0;
          }
          return next;
        });
      }, 100);
      return () => window.clearInterval(tagTimer);
    }

    const adEl = adVideoRef.current;
    if (adEl) {
      adEl.currentTime = 0;
      adEl.volume = 1;
      adEl.muted = adMuted;
      adEl.play().catch((err: any) => {
        if (err?.name === 'NotAllowedError') {
          autoMutedRef.current = true;
          adEl.muted = true;
          setAdMuted(true);
          adEl.play().catch(() => {});
        }
      });
    }
    const timer = window.setInterval(() => {
      const elNow = adVideoRef.current;
      if (elNow && Number.isFinite(elNow.duration) && elNow.duration > 0.5) {
        const fullVideoMs = Math.max(SHARED_AD_MIN_MS, Math.round(elNow.duration * 1000));
        const curMs = Math.round(elNow.currentTime * 1000);
        setAdTotalMs(fullVideoMs + 4800);
        setAdRemainingMs(Math.max(4800, fullVideoMs - curMs + 4800));
        if (elNow.ended) {
          window.clearInterval(timer);
          beginAdOutroTag();
        }
        return;
      }
      setAdRemainingMs((prev) => {
        const next = prev - 100;
        if (next <= 4800) {
          window.clearInterval(timer);
          beginAdOutroTag();
          return 4800;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [adBreakActive, adPhase, adMuted, adCurrentCommercial?.id, beginAdOutroTag, finishAdBreak]);

  const willRunPreRoll = Boolean(
    isMovieOrShow &&
      smartAdCfg.preRollEnabled &&
      smartAdCfg.subscriptionPlan !== 'premium' &&
      commercialPool.length > 0 &&
      preRollPlayedIdRef.current !== videoId
  );

  const comp = computeCompositePreview(effectsConfig, filterPreset, {
    elapsedSec,
    durationSec: Math.max(1, durationSec),
  });

  const replay = () => {
    setEnded(false);
    setElapsedSec(0);
    completedCuesRef.current = new Set();
    ytWatchSecRef.current = 0;
    const el = ref.current;
    if (el) {
      el.currentTime = 0;
      el.playbackRate = effectsConfig?.playbackRate || 1;
      el.play().catch(() => {});
    }
    if (voRef.current) {
      voRef.current.currentTime = 0;
      voRef.current.play().catch(() => {});
    }
    if (ytId) {
      sendYtCommand('playVideo');
    }
  };

  const showSideRail = Boolean(ytId && smartAdCfg.subscriptionPlan !== 'premium' && commercialPool.length > 0);

  return (
    <div
      className="vl-tube-theater-grid"
      style={{
        display: 'grid',
        gridTemplateColumns: showSideRail ? 'minmax(0, 1fr) 310px' : 'minmax(0, 1fr)',
        gap: showSideRail ? 14 : 0,
        padding: showSideRail ? 12 : 0,
        alignItems: 'start',
        background: showSideRail ? '#0D111F' : '#000',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: showSideRail ? 8 : 0, minWidth: 0 }}>
        {/* Top VibeLoop & Bazaar Shoppable Header Bar above YouTube Embeds */}
        {ytId && activeCornerProduct && smartAdCfg.subscriptionPlan !== 'premium' && (
          <div
            style={{
              padding: '6px 12px',
              borderRadius: 12,
              background: 'linear-gradient(90deg, #0D1324, #141C34)',
              border: '1px solid rgba(52, 211, 153, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={() => {
                recordSmartAdEvent('click', { cfg: smartAdCfg });
                openBazaarOrMarketCheckout(activeCornerProduct);
              }}
              style={{
                padding: '4px 12px',
                borderRadius: 999,
                border: '1px solid rgba(52, 211, 153, 0.65)',
                background: 'rgba(6, 78, 59, 0.55)',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                cursor: 'pointer',
                maxWidth: '100%',
              }}
            >
              <span style={{ fontSize: 10.5, fontWeight: 900, color: '#6EE7B7', flexShrink: 0 }}>
                🛍️ VIBELOOP · BAZAAR
              </span>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {activeCornerProduct.title}
              </span>
              <span style={{ fontSize: 12, fontWeight: 900, color: '#FDE047', flexShrink: 0 }}>
                ${Number(activeCornerProduct.priceUsd || 29.99).toFixed(2)} →
              </span>
            </button>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'rgba(245, 158, 11, 0.16)',
                  border: '1px solid rgba(251, 191, 36, 0.45)',
                  color: '#FDE68A',
                  fontSize: 10.5,
                  fontWeight: 800,
                }}
              >
                📺 Ad Engine ({smartAdCfg.intervalMinutes}m)
              </span>
              <span style={{ fontSize: 12, fontWeight: 900, color: '#FFFFFF' }}>VibeLoop</span>
            </div>
          </div>
        )}

        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: ytId || isWidescreen ? '16 / 9' : undefined,
            minHeight: ytId || isWidescreen ? undefined : 420,
            maxHeight: ytId ? 560 : maxHeight,
            borderRadius: showSideRail ? 14 : 0,
            overflow: 'hidden',
            background: '#000',
          }}
        >
          {ytId ? (
            <iframe
              key={`vlvid-yt-${ytId}`}
              ref={ytIframeRef}
              src={`https://www.youtube.com/embed/${ytId}?autoplay=1&enablejsapi=1&playsinline=1&rel=0&modestbranding=1`}
              title="VibeLoop VL Video Stream"
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                display: 'block',
                visibility: adBreakActive ? 'hidden' : 'visible',
              }}
            />
          ) : (
            <video
              ref={ref}
              src={src}
              poster={poster || undefined}
              controls
              autoPlay={!willRunPreRoll && !adBreakActive}
              playsInline
              onTimeUpdate={(e) => {
                const el = e.currentTarget;
                const cur = el.currentTime || 0;
                setElapsedSec(cur);
                if (adBreakActive || !isMovieOrShow) return;
                if (smartAdCfg.subscriptionPlan === 'premium' || smartAdCfg.maxBreakSeconds <= 0) return;
                const prevSec = lastPlaybackSecRef.current;
                lastPlaybackSecRef.current = cur;
                const dur =
                  Number.isFinite(el.duration) && el.duration > 30
                    ? el.duration
                    : Math.max(15, Number(durationSec || 60));
                const schedule = computeSmartMidRollScheduleSec(dur, smartAdCfg);
                const decision = evaluateMidRollCue({
                  currentTimeSec: cur,
                  durationSec: dur,
                  scheduleSec: schedule,
                  completedCues: completedCuesRef.current,
                  preloadLeadSec: smartAdCfg.preloadLeadSeconds || 30,
                  lastPlaybackSec: prevSec,
                  msSinceLastBreak:
                    lastBreakEndedAtMsRef.current > 0
                      ? Date.now() - lastBreakEndedAtMsRef.current
                      : Number.MAX_SAFE_INTEGER,
                  seekCatchUpCooldownSec: smartAdCfg.seekCatchUpCooldownSec ?? 180,
                });
                for (const sk of decision.skippedCues) {
                  completedCuesRef.current.add(sk);
                }
                if (decision.action === 'trigger' && decision.cueSec !== null) {
                  completedCuesRef.current.add(decision.cueSec);
                  triggerAdBreak('midroll');
                }
              }}
              onEnded={() => {
                voRef.current?.pause();
                setEnded(true);
              }}
              onPlay={() => {
                setEnded(false);
                setMainPaused(false);
                if (ref.current) {
                  ref.current.playbackRate = effectsConfig?.playbackRate || 1;
                }
                if (voRef.current) {
                  voRef.current.currentTime = ref.current?.currentTime || 0;
                  voRef.current.play().catch(() => {});
                }
              }}
              onPause={(e) => {
                voRef.current?.pause();
                if (!adBreakActive && !e.currentTarget.ended && e.currentTarget.currentTime > 1.5) {
                  setMainPaused(true);
                  if (smartAdCfg.pauseAdsEnabled && smartAdCfg.subscriptionPlan !== 'premium') {
                    recordSmartAdEvent('impression', { kind: 'pause', cfg: smartAdCfg });
                  }
                }
              }}
              onVolumeChange={() => {
                if (voRef.current && ref.current) voRef.current.muted = ref.current.muted;
              }}
              style={{
                width: '100%',
                height: isWidescreen ? '100%' : undefined,
                maxHeight,
                objectFit: 'contain',
                display: 'block',
                margin: '0 auto',
                background: '#000',
                filter: comp.cssFilter,
                transform: comp.cssTransform,
                visibility: adBreakActive ? 'hidden' : 'visible',
              }}
            />
          )}

          {voiceoverUrl && <audio ref={voRef} src={voiceoverUrl} preload="auto" />}
          {!ended && !ytId && !adBreakActive && (
            <VideoEffectsLayer
              effectsConfig={effectsConfig}
              filterPreset={filterPreset}
              textOverlay={textOverlay}
              elapsedSec={elapsedSec}
              durationSec={Math.max(1, durationSec)}
              videoElRef={ref}
            />
          )}

          {/* Non-Intrusive Pause Ad Banner on Native MP4 Videos */}
          {!ytId &&
            !adBreakActive &&
            !ended &&
            mainPaused &&
            smartAdCfg.pauseAdsEnabled &&
            smartAdCfg.subscriptionPlan !== 'premium' &&
            activeCornerProduct && (
              <div
                onClick={() => {
                  recordSmartAdEvent('click', { cfg: smartAdCfg });
                  openBazaarOrMarketCheckout(activeCornerProduct);
                }}
                style={{
                  position: 'absolute',
                  left: 14,
                  bottom: 56,
                  zIndex: 20,
                  maxWidth: 380,
                  padding: '9px 13px',
                  borderRadius: 14,
                  background: 'rgba(8, 12, 24, 0.94)',
                  border: '1.5px solid rgba(52, 211, 153, 0.72)',
                  boxShadow: '0 14px 36px rgba(0, 0, 0, 0.8)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  cursor: 'pointer',
                }}
              >
                {activeCornerProduct.imageUrl && (
                  <img
                    src={activeCornerProduct.imageUrl}
                    alt={activeCornerProduct.title}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 9,
                      objectFit: 'contain',
                      background: '#FFFFFF',
                      padding: 2,
                      border: '1.5px solid #34D399',
                      flexShrink: 0,
                    }}
                  />
                )}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 9.5, fontWeight: 900, color: '#6EE7B7', letterSpacing: '0.05em' }}>
                    ⏸ PAUSED · VIBELOOP &amp; BAZAAR DEAL
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 900,
                      color: '#FFFFFF',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {activeCornerProduct.title}
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#FDE047', marginTop: 2 }}>
                    ⚡ Shop Deal · ${Number(activeCornerProduct.priceUsd || 29.99).toFixed(2)} →
                  </div>
                </div>
              </div>
            )}

          {/* Crystal-Clear HD Inside-Corner Product Showcase Card on Native MP4 Videos */}
          {!ytId &&
            !adBreakActive &&
            !ended &&
            isMovieOrShow &&
            smartAdCfg.subscriptionPlan !== 'premium' &&
            activeCornerCommercial &&
            activeCornerProduct && (
              <div
                onClick={() => {
                  recordSmartAdEvent('click', { cfg: smartAdCfg });
                  openBazaarOrMarketCheckout(activeCornerProduct);
                }}
                style={{
                  position: 'absolute',
                  top: 52,
                  right: 12,
                  width: isWidescreen ? 256 : 210,
                  zIndex: 18,
                  borderRadius: 14,
                  overflow: 'hidden',
                  background: '#0A0F1E',
                  border: '2px solid rgba(52, 211, 153, 0.82)',
                  boxShadow: '0 14px 36px rgba(0, 0, 0, 0.86)',
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{
                    padding: '4px 8px',
                    background: 'linear-gradient(90deg, #065F46, #047857)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <span style={{ color: '#ECFDF5', fontSize: 9, fontWeight: 900, letterSpacing: '0.04em' }}>
                    🛍️ VIBELOOP &amp; BAZAAR
                  </span>
                  <span
                    style={{
                      padding: '1px 6px',
                      borderRadius: 999,
                      background: '#090D16',
                      border: '1.5px solid #FACC15',
                      color: '#FEF08A',
                      fontSize: 11,
                      fontWeight: 900,
                    }}
                  >
                    ${Number(activeCornerProduct.priceUsd || 29.99).toFixed(2)}
                  </span>
                </div>
                <div style={{ position: 'relative', width: '100%', height: isWidescreen ? 104 : 88, background: '#050814' }}>
                  <video
                    key={activeCornerCommercial.id}
                    src={activeCornerCommercial.videoUrl}
                    poster={activeCornerCommercial.coverUrl || activeCornerProduct.imageUrl || undefined}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  {activeCornerProduct.imageUrl && (
                    <img
                      src={activeCornerProduct.imageUrl}
                      alt={activeCornerProduct.title}
                      style={{
                        position: 'absolute',
                        left: 7,
                        bottom: 7,
                        width: 44,
                        height: 44,
                        borderRadius: 9,
                        objectFit: 'contain',
                        background: '#FFFFFF',
                        padding: 2,
                        border: '2px solid #34D399',
                        boxShadow: '0 6px 16px rgba(0,0,0,0.75)',
                      }}
                    />
                  )}
                </div>
                <div style={{ padding: '6px 9px 7px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 900,
                      color: '#FFFFFF',
                      lineHeight: 1.25,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {activeCornerProduct.title}
                  </div>
                  <div
                    style={{
                      padding: '4px 7px',
                      borderRadius: 7,
                      background: 'linear-gradient(135deg, #34D399, #10B981)',
                      color: '#022C22',
                      fontSize: 10.5,
                      fontWeight: 900,
                      textAlign: 'center',
                    }}
                  >
                    ⚡ Tap to Shop · ${Number(activeCornerProduct.priceUsd || 29.99).toFixed(2)} →
                  </div>
                </div>
              </div>
            )}

          {/* Full-Stage Pause -> VibeLoop Product Advert + Voiceover Tag -> Resume Overlay */}
          {adBreakActive && adCurrentCommercial && activeAdProduct && (
            <div
              data-vl-shared-ad-break="true"
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 28,
                background: '#050811',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <audio ref={adTagAudioRef} src={VIBELOOP_SPHERA_TAG_AUDIO_URL} preload="auto" />

              {adPhase === 'video' ? (
                <video
                  key={`shared-ad-${adCurrentCommercial.id}-${adPodIndexRef.current}`}
                  ref={adVideoRef}
                  src={adCurrentCommercial.videoUrl}
                  poster={adCurrentCommercial.coverUrl || activeAdProduct.imageUrl || undefined}
                  autoPlay
                  muted={adMuted}
                  playsInline
                  onEnded={beginAdOutroTag}
                  onError={beginAdOutroTag}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    background: '#000',
                  }}
                />
              ) : (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'radial-gradient(circle at 50% 38%, rgba(16, 185, 129, 0.28), rgba(8, 12, 24, 0.98) 68%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    padding: 18,
                    textAlign: 'center',
                  }}
                >
                  {activeAdProduct.imageUrl && (
                    <img
                      src={activeAdProduct.imageUrl}
                      alt={activeAdProduct.title}
                      style={{
                        width: 84,
                        height: 84,
                        borderRadius: 16,
                        objectFit: 'contain',
                        background: '#FFFFFF',
                        padding: 5,
                        border: '2px solid #34D399',
                      }}
                    />
                  )}
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#6EE7B7', letterSpacing: '0.08em' }}>
                    🛍️ VIBELOOP &amp; SPHERA BAZAAR OFFICIAL SHOWCASE
                  </div>
                  <div style={{ fontSize: 19, fontWeight: 900, color: '#FFFFFF', maxWidth: 520 }}>
                    {activeAdProduct.title}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      recordSmartAdEvent('click', { cfg: smartAdCfg });
                      openBazaarOrMarketCheckout(activeAdProduct);
                    }}
                    style={{
                      padding: '9px 20px',
                      borderRadius: 999,
                      border: 'none',
                      background: 'linear-gradient(135deg, #34D399, #10B981)',
                      color: '#022C22',
                      fontSize: 13,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    ⚡ Shop on VibeLoop &amp; Sphera Bazaar · ${Number(activeAdProduct.priceUsd || 29.99).toFixed(2)} →
                  </button>
                </div>
              )}

              <div
                style={{
                  position: 'relative',
                  zIndex: 4,
                  padding: '9px 12px',
                  background: 'linear-gradient(180deg, rgba(5, 8, 17, 0.88), transparent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: 'rgba(6, 78, 59, 0.92)',
                    border: '1px solid #34D399',
                    color: '#ECFDF5',
                    fontSize: 10.5,
                    fontWeight: 900,
                  }}
                >
                  📺 {adBreakKind === 'preroll' ? 'PRE-ROLL SPONSOR' : 'SMART MID-ROLL BREAK'} ·{' '}
                  RESUMING IN {Math.max(1, Math.ceil(adRemainingMs / 1000))}S
                </span>
                <button
                  type="button"
                  data-vl-shared-mute-toggle="true"
                  onClick={() => {
                    const nextMuted = !adMuted;
                    setAdMuted(nextMuted);
                    if (adVideoRef.current) adVideoRef.current.muted = nextMuted;
                    if (adTagAudioRef.current) adTagAudioRef.current.muted = nextMuted;
                  }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    border: '1px solid rgba(255,255,255,0.3)',
                    background: 'rgba(15, 23, 42, 0.86)',
                    color: '#FFFFFF',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {adMuted ? '🔇 Tap for Sound' : '🔊 Sound On'}
                </button>
              </div>

              <div
                style={{
                  position: 'relative',
                  zIndex: 4,
                  padding: '9px 12px',
                  background: 'linear-gradient(0deg, rgba(5, 8, 17, 0.95), rgba(5, 8, 17, 0.55), transparent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 900, color: '#FFFFFF', minWidth: 0 }}>
                  {activeAdProduct.title} ·{' '}
                  <span style={{ color: '#FDE047' }}>
                    ${Number(activeAdProduct.priceUsd || 29.99).toFixed(2)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    recordSmartAdEvent('click', { cfg: smartAdCfg });
                    openBazaarOrMarketCheckout(activeAdProduct);
                  }}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 999,
                    border: 'none',
                    background: 'linear-gradient(135deg, #34D399, #10B981)',
                    color: '#022C22',
                    fontSize: 12,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  ⚡ Get on VibeLoop &amp; Sphera Bazaar →
                </button>
              </div>
            </div>
          )}

          {ended && !adBreakActive && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 30,
                background:
                  'radial-gradient(circle at 50% 42%, rgba(116, 102, 245,0.22) 0%, rgba(0,0,0,0.96) 55%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                textAlign: 'center',
                padding: 16,
              }}
            >
              <div
                style={{
                  width: 78,
                  height: 78,
                  borderRadius: 20,
                  background: '#7466F5',
                  color: '#FFFFFF',
                  fontSize: 46,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                V
              </div>
              <div style={{ fontSize: 30, fontWeight: 900, color: '#FAFAFA' }}>VibeLoop</div>
              <div
                style={{
                  padding: '7px 18px',
                  borderRadius: 999,
                  border: '1.5px solid rgba(116, 102, 245,0.55)',
                  background: 'rgba(116, 102, 245,0.14)',
                  color: '#9D95FF',
                  fontWeight: 800,
                  fontSize: 16,
                }}
              >
                {handle}
              </div>
              <div style={{ fontSize: 13, color: '#A8AEC2', fontWeight: 600 }}>
                Watch &amp; Create on VibeLoop
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={replay}
                  style={{
                    padding: '9px 18px',
                    borderRadius: 10,
                    border: '1px solid #3F3F46',
                    background: 'transparent',
                    color: '#FAFAFA',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  ↻ Replay
                </button>
                <Link
                  href={`/?v=${encodeURIComponent(videoId)}`}
                  style={{
                    padding: '9px 18px',
                    borderRadius: 10,
                    background: '#7466F5',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: 13,
                    textDecoration: 'none',
                  }}
                >
                  Watch more on VibeLoop →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Eye-Level Right-Side 3-Product Live Video Advert Rail beside YouTube Videos on /v/[id] */}
      {showSideRail &&
        (() => {
          const sideAds: any[] = [];
          const seenP = new Set<string>();
          for (let k = 0; k < commercialPool.length && sideAds.length < 3; k++) {
            const cand = commercialPool[(cornerStep + k) % commercialPool.length];
            const pKey = String(cand?.linkedProduct?.id || cand?.id || '');
            if (cand?.linkedProduct?.title && !seenP.has(pKey)) {
              seenP.add(pKey);
              sideAds.push(cand);
            }
          }
          if (sideAds.length === 0) return null;
          return (
            <aside
              className="vl-yt-side-ad-rail"
              data-vl-shared-yt-side-rail="true"
              style={{
                width: 310,
                padding: 11,
                borderRadius: 16,
                background: '#0C1222',
                border: '1.5px solid rgba(52, 211, 153, 0.68)',
                display: 'flex',
                flexDirection: 'column',
                gap: 9,
                boxSizing: 'border-box',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 900, color: '#6EE7B7', letterSpacing: '0.04em' }}>
                  🛍️ VIBELOOP &amp; BAZAAR DEALS
                </span>
                <button
                  type="button"
                  onClick={() => setCornerStep((s) => s + 3)}
                  style={{
                    padding: '3px 8px',
                    borderRadius: 999,
                    border: '1px solid rgba(52, 211, 153, 0.55)',
                    background: 'rgba(16, 185, 129, 0.16)',
                    color: '#ECFDF5',
                    fontSize: 10,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  🔄 Next 3
                </button>
              </div>
              {sideAds.map((adItem, sIdx) => {
                const p = adItem.linkedProduct;
                const priceLabel = `$${Number(p.priceUsd || 29.99).toFixed(2)}`;
                return (
                  <div
                    key={`${adItem.id}-${sIdx}`}
                    onClick={() => {
                      recordSmartAdEvent('click', { cfg: smartAdCfg });
                      openBazaarOrMarketCheckout(p);
                    }}
                    style={{
                      borderRadius: 12,
                      overflow: 'hidden',
                      background: '#080D1A',
                      border: '1.5px solid rgba(52, 211, 153, 0.65)',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        padding: '4px 8px',
                        background: 'linear-gradient(90deg, #065F46, #047857)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <span style={{ color: '#ECFDF5', fontSize: 9, fontWeight: 900 }}>
                        ⚡ FEATURED DEAL
                      </span>
                      <span
                        style={{
                          padding: '1px 6px',
                          borderRadius: 999,
                          background: '#090D16',
                          border: '1.5px solid #FACC15',
                          color: '#FEF08A',
                          fontSize: 11,
                          fontWeight: 900,
                        }}
                      >
                        {priceLabel}
                      </span>
                    </div>
                    <div style={{ position: 'relative', width: '100%', height: 96, background: '#050814' }}>
                      <video
                        src={adItem.videoUrl}
                        poster={adItem.coverUrl || p.imageUrl || undefined}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      {p.imageUrl && (
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          style={{
                            position: 'absolute',
                            left: 6,
                            bottom: 6,
                            width: 42,
                            height: 42,
                            borderRadius: 8,
                            objectFit: 'contain',
                            background: '#FFFFFF',
                            padding: 2,
                            border: '2px solid #34D399',
                          }}
                        />
                      )}
                    </div>
                    <div style={{ padding: '6px 9px 7px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 900,
                          color: '#FFFFFF',
                          lineHeight: 1.25,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {p.title}
                      </div>
                      <div
                        style={{
                          padding: '4px 7px',
                          borderRadius: 7,
                          background: 'linear-gradient(135deg, #34D399, #10B981)',
                          color: '#022C22',
                          fontSize: 10.5,
                          fontWeight: 900,
                          textAlign: 'center',
                        }}
                      >
                        ⚡ Tap to Shop · {priceLabel} →
                      </div>
                    </div>
                  </div>
                );
              })}
            </aside>
          );
        })()}
    </div>
  );
}
