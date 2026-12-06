'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { VlViewMode } from './VibeLoopWorkspace';
import { ORGANIC_WAVE5_VIDEOS } from '@/lib/organic-wave5-videos';
import { OMNI_WAVE3_VIDEOS } from '@/lib/omni-wave3-videos';
import {
  DEFAULT_SMART_AD_CONFIG,
  detectNaturalSceneTransition,
  loadSmartAdConfig,
  recordSmartAdEvent,
  selectDynamicAdPod,
  type SmartAdConfig,
} from '@/lib/smart-ad-engine';
import { SmartAdEngineConsole } from './SmartAdEngineConsole';

const VIBELOOP_SPHERA_TAG_AUDIO_URL =
  'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-organic-v1/vibeloop_sphera_bazaar_tag_v1.mp3';
const TUBE_AD_MIN_MS = 5000;

const WATCH_LATER_KEY = 'vl_tube_watch_later_v1';
const SUBS_KEY = 'vl_tube_subscriptions_v1';
const LIKES_KEY = 'vl_tube_likes_v1';

const TUBE_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'new_2026', label: '🔥 2026 & New Cinema' },
  { id: 'movies', label: '🎬 Movies & Series' },
  { id: 'organic', label: '🌿 Organic Market' },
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
  if (cat === 'new_2026') {
    const id = String(v?.id || '');
    return (
      id.startsWith('vid-allwalks-') ||
      id.startsWith('vid-native2020s-') ||
      /2026|2025|#2026cinema|#2020smovies/.test(text)
    );
  }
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
  const [visibleLimit, setVisibleLimit] = useState<number>(120);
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
  const tubeMainVideoRef = useRef<HTMLVideoElement | null>(null);
  const tubeYtIframeRef = useRef<HTMLIFrameElement | null>(null);
  const tubeAdVideoRef = useRef<HTMLVideoElement | null>(null);
  const tubeAdTagAudioRef = useRef<HTMLAudioElement | null>(null);

  // ── VL Tube Smart Ad Placement Engine (30s Pre-Roll + 20m Default Scene-Aware Mid-Roll Pods <= 90s + Zero Post-Roll) ──
  const [smartAdCfg, setSmartAdCfg] = useState<SmartAdConfig>(DEFAULT_SMART_AD_CONFIG);
  const [showTubeAdStudio, setShowTubeAdStudio] = useState<boolean>(false);
  const [tubeMainPaused, setTubeMainPaused] = useState<boolean>(false);
  const [tubeAdBreakActive, setTubeAdBreakActive] = useState<boolean>(false);
  const [tubeAdBreakKind, setTubeAdBreakKind] = useState<'preroll' | 'midroll'>('preroll');
  const [tubeAdPhase, setTubeAdPhase] = useState<'video' | 'outro_tag'>('video');
  const [tubeAdTotalMs, setTubeAdTotalMs] = useState<number>(15000);
  const [tubeAdRemainingMs, setTubeAdRemainingMs] = useState<number>(15000);
  const [tubeAdCurrentCommercial, setTubeAdCurrentCommercial] = useState<any | null>(null);
  const [tubeAdMuted, setTubeAdMuted] = useState<boolean>(false);
  const [tubeCornerStep, setTubeCornerStep] = useState<number>(0);
  const [tubePendingNextVideoId, setTubePendingNextVideoId] = useState<string | null>(null);
  const tubeAdPodQueueRef = useRef<any[]>([]);
  const tubeAdPodIndexRef = useRef<number>(0);
  const tubePreRollPlayedIdRef = useRef<string>('');
  const tubeServedAdSecRef = useRef<number>(0);
  const tubeScenePrevLumaRef = useRef<number>(-1);
  const tubeResumeTimeRef = useRef<number>(0);
  const tubeWatchSecRef = useRef<number>(0);
  const tubeBreakCountRef = useRef<number>(0);
  const tubeGlobalAdStepRef = useRef<number>(0);
  const tubeAutoMutedRef = useRef<boolean>(false);

  useEffect(() => {
    const unlockTubeAudio = (ev: Event) => {
      if (!tubeAutoMutedRef.current) return;
      const targetEl = ev?.target as HTMLElement | null;
      if (targetEl?.closest?.('[data-vl-tube-mute-toggle="true"]')) {
        tubeAutoMutedRef.current = false;
        return;
      }
      tubeAutoMutedRef.current = false;
      setTubeAdMuted(false);
      if (tubeAdVideoRef.current) {
        tubeAdVideoRef.current.volume = 1;
        tubeAdVideoRef.current.muted = false;
        if (tubeAdVideoRef.current.paused && tubeAdVideoRef.current.offsetParent !== null) {
          tubeAdVideoRef.current.play().catch(() => {});
        }
      }
      if (tubeAdTagAudioRef.current) {
        tubeAdTagAudioRef.current.volume = 1;
        tubeAdTagAudioRef.current.muted = false;
        if (tubeAdTagAudioRef.current.paused) tubeAdTagAudioRef.current.play().catch(() => {});
      }
      if (tubeMainVideoRef.current) {
        tubeMainVideoRef.current.volume = 1;
        tubeMainVideoRef.current.muted = false;
      }
    };
    window.addEventListener('pointerdown', unlockTubeAudio, { capture: true, passive: true });
    window.addEventListener('keydown', unlockTubeAudio, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockTubeAudio, { capture: true } as any);
      window.removeEventListener('keydown', unlockTubeAudio, { capture: true } as any);
    };
  }, []);

  useEffect(() => {
    setSmartAdCfg(loadSmartAdConfig());
    const onCfg = (e: any) => {
      if (e?.detail) setSmartAdCfg(e.detail);
    };
    window.addEventListener('vl:smart-ad-config-updated', onCfg);
    return () => window.removeEventListener('vl:smart-ad-config-updated', onCfg);
  }, []);

  const sendTubeYtCommand = useCallback((func: string, args: any[] = []) => {
    try {
      tubeYtIframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    } catch {}
  }, []);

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
    const isEmbed = (u?: string | null) =>
      Boolean(u && /(?:youtube\.com|youtu\.be|vimeo\.com)/i.test(String(u)));
    const base = Array.isArray(videos)
      ? videos.filter((v) => v && v.videoUrl && !isEmbed(v.videoUrl))
      : [];
    if (importedVideos.length === 0) return base;
    const seen = new Set<string>();
    const merged: any[] = [];
    for (const v of [...importedVideos, ...base]) {
      if (!v?.id || seen.has(v.id) || isEmbed(v.videoUrl)) continue;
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
    if (tubeAdBreakActive) return;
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

  const isActiveMovieOrShow = useMemo(() => {
    if (!activeVideo) return false;
    return !/^(vid-omni-|vid-kling-prod-|vid-eats-w4-|vid-org-w5-|vid-bzr-|vid-new-arrival-)/.test(
      String(activeVideo.id || '')
    );
  }, [activeVideo]);

  const tubeCommercialPool = useMemo(() => {
    const fromVideos = playableVideos.filter((v) => {
      const lp = v?.linkedProduct;
      if (!lp || !lp.title || !v.videoUrl) return false;
      const id = String(v.id || '');
      // Exclude vid-bzr-* static text-slide clips so only full-motion HD close-up product commercials play!
      return (
        id.startsWith('vid-kling-prod-') ||
        id.startsWith('vid-org-w5-') ||
        id.startsWith('vid-omni-w3-') ||
        id.startsWith('vid-eats-w4-') ||
        id.startsWith('vid-omni-prod-') ||
        id.startsWith('vid-omni-w2-')
      );
    });
    const builtIn = [...OMNI_WAVE3_VIDEOS, ...ORGANIC_WAVE5_VIDEOS].map((wv) => ({
      id: wv.id,
      videoUrl: wv.videoUrl,
      coverUrl: wv.coverUrl,
      duration: 10,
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
    const map = new Map<string, any>();
    for (const item of [...builtIn, ...fromVideos]) {
      if (item?.id && item?.videoUrl && !map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    return Array.from(map.values());
  }, [playableVideos]);

  const activeCornerCommercial = useMemo(() => {
    if (tubeCommercialPool.length === 0) return null;
    const curId = String(activeVideo?.id || '');
    const midId = String(tubeAdCurrentCommercial?.id || '');
    const pool = tubeCommercialPool.filter((c) => c.id !== curId && (!midId || c.id !== midId));
    if (pool.length === 0) return tubeCommercialPool[0] || null;
    return pool[tubeCornerStep % pool.length] || pool[0];
  }, [tubeCommercialPool, activeVideo?.id, tubeAdCurrentCommercial?.id, tubeCornerStep]);

  const activeCornerProduct = activeCornerCommercial?.linkedProduct || null;
  const activeTvAdProduct = (tubeAdCurrentCommercial || activeCornerCommercial)?.linkedProduct || null;

  // Rotate corner product showcase gently every 12s while watching (pauses during full-stage TV advert!)
  useEffect(() => {
    if (tubeAdBreakActive || hubMode !== 'watch' || tubeCommercialPool.length < 2) return;
    const t = window.setInterval(() => {
      setTubeCornerStep((s) => s + 1);
    }, 12000);
    return () => window.clearInterval(t);
  }, [tubeAdBreakActive, hubMode, tubeCommercialPool.length, activeVideo?.id]);

  const finishTubeAdBreak = useCallback(() => {
    if (tubeAdVideoRef.current) {
      try { tubeAdVideoRef.current.pause(); } catch {}
    }
    if (tubeAdTagAudioRef.current) {
      try {
        tubeAdTagAudioRef.current.pause();
        tubeAdTagAudioRef.current.currentTime = 0;
      } catch {}
    }
    recordSmartAdEvent('complete', {
      kind: tubeAdBreakKind,
      durationSec: Math.round(tubeAdTotalMs / 1000),
      cfg: smartAdCfg,
    });
    tubeAdPodQueueRef.current = [];
    tubeAdPodIndexRef.current = 0;
    setTubeAdPhase('video');
    setTubeAdBreakActive(false);
    setTubeAdRemainingMs(15000);

    if (tubePendingNextVideoId) {
      const nextId = tubePendingNextVideoId;
      setTubePendingNextVideoId(null);
      setSelectedVideoId(nextId);
      return;
    }

    const vEl = tubeMainVideoRef.current;
    if (vEl) {
      vEl.volume = 1;
      vEl.muted = tubeAdMuted;
      if (tubeResumeTimeRef.current >= 0 && Math.abs(vEl.currentTime - tubeResumeTimeRef.current) > 0.4) {
        try { vEl.currentTime = tubeResumeTimeRef.current; } catch {}
      }
      vEl.play().catch((err: any) => {
        if (err?.name === 'NotAllowedError') {
          tubeAutoMutedRef.current = true;
          vEl.muted = true;
          setTubeAdMuted(true);
          vEl.play().catch(() => {});
        }
      });
    }
    sendTubeYtCommand('playVideo');
  }, [tubePendingNextVideoId, tubeAdMuted, sendTubeYtCommand, tubeAdBreakKind, tubeAdTotalMs, smartAdCfg]);

  const beginTubeAdOutroTag = useCallback(() => {
    const nextIdx = tubeAdPodIndexRef.current + 1;
    if (nextIdx < tubeAdPodQueueRef.current.length) {
      const nextAd = tubeAdPodQueueRef.current[nextIdx];
      tubeAdPodIndexRef.current = nextIdx;
      const nextMs = Math.max(TUBE_AD_MIN_MS, Math.round(Number(nextAd.duration || 12) * 1000));
      tubeServedAdSecRef.current += Math.round(nextMs / 1000);
      recordSmartAdEvent('impression', { kind: tubeAdBreakKind, cfg: smartAdCfg });
      setTubeAdCurrentCommercial(nextAd);
      setTubeAdTotalMs(nextMs + 4800);
      setTubeAdRemainingMs(nextMs + 4800);
      setTubeAdPhase('video');
      return;
    }
    setTubeAdPhase('outro_tag');
    setTubeAdTotalMs(4800);
    setTubeAdRemainingMs(4800);
  }, [tubeAdBreakKind, smartAdCfg]);

  const triggerTubeAdBreak = useCallback(
    (kind: 'preroll' | 'midroll', nextVideoIdAfterAd: string | null = null) => {
      if (tubeCommercialPool.length === 0 || hubMode !== 'watch') return;
      if (smartAdCfg.subscriptionPlan === 'premium') return;
      const step = tubeGlobalAdStepRef.current++;
      const pod = selectDynamicAdPod({
        pool: tubeCommercialPool,
        currentMovie: activeVideo,
        kind,
        cfg: smartAdCfg,
        seedOffset: step,
      });
      if (pod.length === 0) return;

      tubeWatchSecRef.current = 0;
      if (kind === 'midroll') tubeBreakCountRef.current += 1;

      const firstAd = pod[0];
      const firstMs = Math.max(12000, Math.round(Number(firstAd.duration || 12) * 1000));
      tubeAdPodQueueRef.current = pod;
      tubeAdPodIndexRef.current = 0;
      tubeServedAdSecRef.current += Math.round(firstMs / 1000);
      recordSmartAdEvent('impression', { kind, cfg: smartAdCfg });

      const vEl = tubeMainVideoRef.current;
      if (vEl) {
        tubeResumeTimeRef.current = kind === 'preroll' ? 0 : vEl.currentTime;
        try { vEl.pause(); } catch {}
      } else {
        tubeResumeTimeRef.current = 0;
      }
      sendTubeYtCommand('pauseVideo');
      setTubePendingNextVideoId(nextVideoIdAfterAd);
      setTubeCornerStep((s) => s + 1);
      setTubeAdBreakKind(kind);
      setTubeAdCurrentCommercial(firstAd);
      setTubeAdPhase('video');
      setTubeAdTotalMs(firstMs + 4800);
      setTubeAdRemainingMs(firstMs + 4800);
      setTubeAdBreakActive(true);
    },
    [tubeCommercialPool, hubMode, activeVideo, smartAdCfg, sendTubeYtCommand]
  );

  // Mid-roll advertisements only — NO advertisement is inserted after the movie ends!
  // (When the next movie starts, Pre-Roll handles the before-movie slot cleanly.)
  const handleVideoEnded = useCallback(() => {
    if (autoplayNext && upNextQueue.length > 0) {
      setSelectedVideoId(upNextQueue[0].id);
    }
  }, [autoplayNext, upNextQueue]);

  // Reset watch-time counters cleanly when switching to a new video
  useEffect(() => {
    tubeWatchSecRef.current = 0;
    tubeBreakCountRef.current = 0;
    tubeServedAdSecRef.current = 0;
    tubeScenePrevLumaRef.current = -1;
    tubeResumeTimeRef.current = 0;
    setTubeMainPaused(false);
    setTubeAdBreakActive(false);
    setTubeAdPhase('video');
  }, [activeVideo?.id]);

  const willRunTubePreRoll = Boolean(
    activeVideo?.id &&
      hubMode === 'watch' &&
      !activePodcast &&
      isActiveMovieOrShow &&
      smartAdCfg.subscriptionPlan !== 'premium' &&
      smartAdCfg.preRollEnabled &&
      tubePreRollPlayedIdRef.current !== activeVideo.id &&
      tubeCommercialPool.length > 0
  );

  // Pre-Roll Advertising on VL Tube: Play 15–30s sponsor ad BEFORE the movie starts (0:00) without aborting movie audio
  useEffect(() => {
    if (!activeVideo?.id || hubMode !== 'watch' || Boolean(activePodcast)) return;
    if (!isActiveMovieOrShow) return;
    if (smartAdCfg.subscriptionPlan === 'premium' || !smartAdCfg.preRollEnabled) return;
    if (tubePreRollPlayedIdRef.current === activeVideo.id) return;
    if (tubeCommercialPool.length === 0) return;

    tubePreRollPlayedIdRef.current = activeVideo.id;
    triggerTubeAdBreak('preroll', null);
  }, [
    activeVideo?.id,
    hubMode,
    activePodcast,
    isActiveMovieOrShow,
    smartAdCfg.subscriptionPlan,
    smartAdCfg.preRollEnabled,
    tubeCommercialPool.length,
    triggerTubeAdBreak,
  ]);

  // Smart Balanced Mid-Roll Engine on VL Tube (Default: Every 20 minutes · Scene Detection · <= 5 min/hr Cap · Zero Post-Roll!)
  useEffect(() => {
    if (!activeVideo || tubeAdBreakActive || hubMode !== 'watch' || Boolean(activePodcast)) return;
    if (!isActiveMovieOrShow || smartAdCfg.subscriptionPlan === 'premium') return;
    const totalDur = Math.max(15, Number(activeVideo.duration || 600));
    const intervalSec = Math.max(300, Number(smartAdCfg.intervalMinutes || 20) * 60);
    const isEmbed = Boolean(activeYtId || activeVimeoId);

    const watchTimer = window.setInterval(() => {
      let curPos = tubeWatchSecRef.current;
      if (!isEmbed) {
        const vEl = tubeMainVideoRef.current;
        if (!vEl || vEl.paused || vEl.readyState < 2) return;
        curPos = vEl.currentTime;
      }
      // Never insert an advert right as or after the movie ends
      if (totalDur - curPos < 30) return;

      const maxAllowedSec = Math.max(60, (Math.max(1800, totalDur) / 3600) * Number(smartAdCfg.maxAdLoadMinPerHour || 5) * 60);
      if (tubeServedAdSecRef.current >= maxAllowedSec) return;

      tubeWatchSecRef.current += 1;
      const watched = tubeWatchSecRef.current;
      if (watched >= intervalSec - 10) {
        const naturalCut =
          !isEmbed && smartAdCfg.sceneDetectionEnabled
            ? detectNaturalSceneTransition(tubeMainVideoRef.current, tubeScenePrevLumaRef)
            : false;
        if (naturalCut || watched >= intervalSec + (smartAdCfg.sceneDetectionEnabled && !isEmbed ? 8 : 0)) {
          triggerTubeAdBreak('midroll', null);
        }
      }
    }, 1000);
    return () => window.clearInterval(watchTimer);
  }, [activeVideo, tubeAdBreakActive, hubMode, activePodcast, isActiveMovieOrShow, smartAdCfg, activeYtId, activeVimeoId, triggerTubeAdBreak]);

  // Full-Advert + Spoken "VibeLoop & Sphera Bazaar" Tag Playback Sync on VL Tube
  useEffect(() => {
    if (!tubeAdBreakActive) return;

    if (tubeAdPhase === 'outro_tag') {
      const aEl = tubeAdTagAudioRef.current;
      if (aEl) {
        aEl.volume = 1;
        aEl.muted = tubeAdMuted;
        aEl.play().catch((err: any) => {
          if (err?.name === 'NotAllowedError') {
            tubeAutoMutedRef.current = true;
            aEl.muted = true;
            setTubeAdMuted(true);
            aEl.play().catch(() => {});
          }
        });
      }
      const tagTimer = window.setInterval(() => {
        const nowA = tubeAdTagAudioRef.current;
        if (nowA && Number.isFinite(nowA.duration) && nowA.duration > 0.5) {
          const fullMs = Math.round(nowA.duration * 1000);
          const curMs = Math.round(nowA.currentTime * 1000);
          setTubeAdTotalMs(fullMs);
          setTubeAdRemainingMs(Math.max(0, fullMs - curMs));
          if (nowA.ended) {
            window.clearInterval(tagTimer);
            finishTubeAdBreak();
          }
          return;
        }
        setTubeAdRemainingMs((prev) => {
          const next = prev - 100;
          if (next <= 0) {
            window.clearInterval(tagTimer);
            finishTubeAdBreak();
            return 0;
          }
          return next;
        });
      }, 100);
      return () => window.clearInterval(tagTimer);
    }

    const adVid = tubeAdVideoRef.current;
    if (adVid) {
      adVid.volume = 1;
      adVid.muted = tubeAdMuted;
      adVid.play().catch((err: any) => {
        if (err?.name === 'NotAllowedError') {
          tubeAutoMutedRef.current = true;
          adVid.muted = true;
          setTubeAdMuted(true);
          adVid.play().catch(() => {});
        }
      });
    }
    const vidTimer = window.setInterval(() => {
      const elNow = tubeAdVideoRef.current;
      if (elNow && Number.isFinite(elNow.duration) && elNow.duration > 0.5) {
        const fullVidMs = Math.max(TUBE_AD_MIN_MS, Math.round(elNow.duration * 1000));
        const curMs = Math.round(elNow.currentTime * 1000);
        setTubeAdTotalMs(fullVidMs + 4800);
        setTubeAdRemainingMs(Math.max(4800, fullVidMs - curMs + 4800));
        if (elNow.ended) {
          window.clearInterval(vidTimer);
          beginTubeAdOutroTag();
        }
        return;
      }
      setTubeAdRemainingMs((prev) => {
        const next = prev - 100;
        if (next <= 4800) {
          window.clearInterval(vidTimer);
          beginTubeAdOutroTag();
          return 4800;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(vidTimer);
  }, [tubeAdBreakActive, tubeAdPhase, tubeAdMuted, beginTubeAdOutroTag, finishTubeAdBreak]);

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

        {/* Mode Switcher + Ad Engine + Import Button */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowTubeAdStudio(true)}
            style={{
              padding: '7px 12px',
              borderRadius: 999,
              border: '1px solid rgba(251, 191, 36, 0.55)',
              background: 'rgba(245, 158, 11, 0.14)',
              color: '#FDE68A',
              fontSize: 12,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            📺 Ad Engine ({smartAdCfg.subscriptionPlan === 'premium' ? 'Ad-Free' : `${smartAdCfg.intervalMinutes}m`})
          </button>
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
                      ref={tubeYtIframeRef}
                      src={`https://www.youtube.com/embed/${activeYtId}?autoplay=1&enablejsapi=1&playsinline=1&rel=0&modestbranding=1`}
                      title={activeVideo.caption || 'VL Tube Video'}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      style={{
                        width: '100%',
                        height: '100%',
                        border: 'none',
                        display: 'block',
                        visibility: tubeAdBreakActive ? 'hidden' : 'visible',
                      }}
                    />
                  ) : activeVimeoId ? (
                    <iframe
                      key={`vm-${activeVimeoId}`}
                      src={`https://player.vimeo.com/video/${activeVimeoId}?autoplay=1`}
                      title={activeVideo.caption || 'VL Tube Video'}
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                      style={{
                        width: '100%',
                        height: '100%',
                        border: 'none',
                        display: 'block',
                        visibility: tubeAdBreakActive ? 'hidden' : 'visible',
                      }}
                    />
                  ) : (
                    <>
                      <video
                        key={activeVideo.id}
                        ref={tubeMainVideoRef}
                        src={activeVideo.videoUrl}
                        poster={getCardThumb(activeVideo) || undefined}
                        controls={!tubeAdBreakActive}
                        autoPlay={!tubeAdBreakActive && !willRunTubePreRoll}
                        playsInline
                        onPause={() => {
                          if (!tubeAdBreakActive) setTubeMainPaused(true);
                        }}
                        onPlay={() => setTubeMainPaused(false)}
                        onTimeUpdate={(e) => {
                          if (tubeAdBreakActive && !e.currentTarget.paused) {
                            e.currentTarget.pause();
                          }
                        }}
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

                  {/* Non-Intrusive Pause Advertising on VL Tube */}
                  {tubeMainPaused &&
                    !tubeAdBreakActive &&
                    !activeYtId &&
                    !activeVimeoId &&
                    smartAdCfg.subscriptionPlan !== 'premium' &&
                    smartAdCfg.pauseAdsEnabled &&
                    activeCornerProduct && (
                      <div
                        data-vl-tube-pause-ad="true"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          position: 'absolute',
                          left: 16,
                          right: 16,
                          bottom: 54,
                          padding: '10px 14px',
                          borderRadius: 14,
                          background: 'rgba(8, 12, 24, 0.94)',
                          border: '1.5px solid rgba(52, 211, 153, 0.7)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          flexWrap: 'wrap',
                          zIndex: 22,
                        }}
                      >
                        <div style={{ fontSize: 12.5, fontWeight: 900, color: '#FFFFFF' }}>
                          <span style={{ color: '#6EE7B7', fontSize: 10, display: 'block' }}>
                            PAUSED · AVAILABLE ON VIBELOOP &amp; SPHERA BAZAAR
                          </span>
                          {activeCornerProduct.title} — ${Number(activeCornerProduct.priceUsd || 29.99).toFixed(2)}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            recordSmartAdEvent('click', { kind: 'pause', cfg: smartAdCfg });
                            handleProductCta(activeCornerProduct);
                          }}
                          style={{
                            padding: '7px 13px',
                            borderRadius: 999,
                            border: 'none',
                            background: 'linear-gradient(135deg, #10B981, #059669)',
                            color: '#042F2E',
                            fontSize: 11.5,
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          ⚡ Get on VibeLoop &amp; Bazaar →
                        </button>
                      </div>
                    )}

                  {/* Crystal-Clear HD Corner Product Showcase while VL Tube Movie Plays — High-Contrast Readable Title, Price, Sharp Studio Photo & Motion Preview! */}
                  {!tubeAdBreakActive && smartAdCfg.subscriptionPlan !== 'premium' && activeCornerCommercial?.videoUrl && activeCornerProduct && (() => {
                    const isEmbedStage = Boolean(activeYtId || activeVimeoId);
                    const priceLabel = `$${Number(activeCornerProduct.priceUsd || 29.99).toFixed(2)}`;
                    return (
                      <div
                        data-vl-tube-corner-ad="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          recordSmartAdEvent('click', { cfg: smartAdCfg });
                          handleProductCta(activeCornerProduct);
                        }}
                        title={`Shop on VibeLoop & Sphera Bazaar: ${activeCornerProduct.title} (${priceLabel})`}
                        style={
                          isEmbedStage
                            ? {
                                position: 'fixed',
                                right: 20,
                                bottom: 20,
                                width: 288,
                                borderRadius: 14,
                                overflow: 'hidden',
                                background: '#080D1A',
                                border: '2px solid rgba(52, 211, 153, 0.88)',
                                boxShadow: '0 20px 48px rgba(0, 0, 0, 0.88)',
                                zIndex: 410,
                                cursor: 'pointer',
                              }
                            : {
                                position: 'absolute',
                                top: 46,
                                right: 14,
                                width: 276,
                                borderRadius: 13,
                                overflow: 'hidden',
                                background: '#080D1A',
                                border: '2px solid rgba(52, 211, 153, 0.85)',
                                boxShadow: '0 16px 38px rgba(0, 0, 0, 0.85)',
                                zIndex: 18,
                                cursor: 'pointer',
                              }
                        }
                      >
                        {/* Dedicated High-Contrast Header Strip (Never overlaps product image or video!) */}
                        <div
                          style={{
                            padding: '5px 10px',
                            background: 'linear-gradient(90deg, #065F46, #047857)',
                            borderBottom: '1px solid rgba(110, 231, 183, 0.35)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                          }}
                        >
                          <span
                            style={{
                              color: '#ECFDF5',
                              fontSize: 10.5,
                              fontWeight: 900,
                              letterSpacing: '0.04em',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            🛍️ VIBELOOP &amp; BAZAAR
                          </span>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 999,
                              background: '#090D16',
                              border: '1.5px solid #FACC15',
                              color: '#FEF08A',
                              fontSize: 12.5,
                              fontWeight: 900,
                              flexShrink: 0,
                            }}
                          >
                            {priceLabel}
                          </span>
                        </div>

                        {/* Full-Bleed Close-Up Motion Video + Razor-Sharp Studio Product Photo Cutout */}
                        <div style={{ position: 'relative', width: '100%', height: 118, background: '#050814' }}>
                          <video
                            key={`tube-corner-${activeCornerCommercial.id}`}
                            src={activeCornerCommercial.videoUrl}
                            poster={activeCornerCommercial.coverUrl || activeCornerProduct.imageUrl || undefined}
                            autoPlay
                            muted
                            playsInline
                            preload="auto"
                            onEnded={() => setTubeCornerStep((s) => s + 1)}
                            onError={() => setTubeCornerStep((s) => s + 1)}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', background: '#050814' }}
                          />
                          {activeCornerProduct.imageUrl && (
                            <img
                              src={activeCornerProduct.imageUrl}
                              alt={activeCornerProduct.title}
                              style={{
                                position: 'absolute',
                                left: 8,
                                bottom: 8,
                                width: 54,
                                height: 54,
                                borderRadius: 10,
                                objectFit: 'contain',
                                background: '#FFFFFF',
                                padding: 3,
                                border: '2px solid #34D399',
                                boxShadow: '0 8px 20px rgba(0, 0, 0, 0.72)',
                              }}
                            />
                          )}
                        </div>

                        {/* Crystal-Clear Uncut 2-Line Product Name + Bold Shop Button */}
                        <div style={{ padding: '9px 11px 10px', background: '#080D1A', display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 900,
                              color: '#FFFFFF',
                              lineHeight: 1.28,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              textShadow: '0 1px 2px rgba(0,0,0,0.8)',
                            }}
                          >
                            {activeCornerProduct.title}
                          </div>
                          <div
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              background: 'linear-gradient(135deg, #34D399, #10B981)',
                              color: '#022C22',
                              fontSize: 11.5,
                              fontWeight: 900,
                              textAlign: 'center',
                              letterSpacing: '0.01em',
                            }}
                          >
                            ⚡ Tap to Shop · {priceLabel} →
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* ── FULL-STAGE UNSKIPPABLE VL TUBE PRODUCT ADVERT BREAK OVERLAY (Plays Full Advert + Spoken VibeLoop & Sphera Bazaar Tag!) ── */}
                  {tubeAdBreakActive && (tubeAdCurrentCommercial || activeCornerCommercial) && activeTvAdProduct && (() => {
                    const adClip = tubeAdCurrentCommercial || activeCornerCommercial;
                    const effTotal = Math.max(TUBE_AD_MIN_MS, tubeAdTotalMs);
                    const secsLeft = Math.max(1, Math.ceil(tubeAdRemainingMs / 1000));
                    const adPct = Math.min(100, Math.max(0, ((effTotal - tubeAdRemainingMs) / effTotal) * 100));
                    return (
                      <div
                        data-vl-tube-midroll-break="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleProductCta(activeTvAdProduct);
                        }}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: '#050814',
                          zIndex: 35,
                          cursor: 'pointer',
                        }}
                      >
                        <video
                          key={`tube-midroll-${adClip.id}`}
                          ref={tubeAdVideoRef}
                          src={adClip.videoUrl}
                          poster={adClip.coverUrl || activeTvAdProduct.imageUrl || undefined}
                          autoPlay
                          playsInline
                          loop={false}
                          muted={tubeAdMuted}
                          preload="auto"
                          onLoadedMetadata={(e) => {
                            const v = e.currentTarget;
                            try { v.currentTime = 0; } catch {}
                            if (Number.isFinite(v.duration) && v.duration > 0.5) {
                              const fullMs = Math.max(TUBE_AD_MIN_MS, Math.round(v.duration * 1000));
                              setTubeAdTotalMs(fullMs + 4800);
                              setTubeAdRemainingMs(fullMs + 4800);
                            }
                          }}
                          onTimeUpdate={(e) => {
                            if (tubeAdPhase !== 'video') return;
                            const v = e.currentTarget;
                            if (Number.isFinite(v.duration) && v.duration > 0.5) {
                              const fullMs = Math.max(TUBE_AD_MIN_MS, Math.round(v.duration * 1000));
                              const curMs = Math.round(v.currentTime * 1000);
                              setTubeAdTotalMs(fullMs + 4800);
                              setTubeAdRemainingMs(Math.max(4800, fullMs - curMs + 4800));
                            }
                          }}
                          onEnded={() => beginTubeAdOutroTag()}
                          onError={() => beginTubeAdOutroTag()}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            background: '#050814',
                            display: tubeAdPhase === 'outro_tag' ? 'none' : 'block',
                          }}
                        />

                        {tubeAdPhase === 'outro_tag' && (
                          <>
                            <audio
                              ref={tubeAdTagAudioRef}
                              src={VIBELOOP_SPHERA_TAG_AUDIO_URL}
                              autoPlay
                              muted={tubeAdMuted}
                              onEnded={() => finishTubeAdBreak()}
                              onError={() => finishTubeAdBreak()}
                            />
                            <div
                              style={{
                                width: '100%',
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 12,
                                padding: '24px 20px 84px',
                                boxSizing: 'border-box',
                                background: 'radial-gradient(circle at 50% 35%, rgba(16, 185, 129, 0.28), rgba(5, 8, 20, 0.98) 72%)',
                                textAlign: 'center',
                              }}
                            >
                              {activeTvAdProduct.imageUrl && (
                                <img
                                  src={activeTvAdProduct.imageUrl}
                                  alt={activeTvAdProduct.title}
                                  style={{
                                    width: 120,
                                    height: 120,
                                    borderRadius: 18,
                                    objectFit: 'contain',
                                    background: '#0B1120',
                                    padding: 8,
                                    border: '2px solid rgba(52, 211, 153, 0.65)',
                                  }}
                                />
                              )}
                              <div
                                style={{
                                  padding: '4px 14px',
                                  borderRadius: 999,
                                  background: 'rgba(16, 185, 129, 0.18)',
                                  border: '1px solid rgba(52, 211, 153, 0.7)',
                                  color: '#6EE7B7',
                                  fontSize: 11,
                                  fontWeight: 900,
                                  letterSpacing: '0.06em',
                                }}
                              >
                                AVAILABLE NOW ON VIBELOOP &amp; SPHERA BAZAAR
                              </div>
                              <div style={{ fontSize: 19, fontWeight: 900, color: '#FFFFFF', maxWidth: 560, lineHeight: 1.25 }}>
                                {activeTvAdProduct.title} — ${Number(activeTvAdProduct.priceUsd || 29.99).toFixed(2)}
                              </div>
                              <div style={{ fontSize: 13, fontWeight: 800, color: '#FDE68A' }}>
                                Get yours today on VibeLoop Market &amp; Sphera Bazaar!
                              </div>
                            </div>
                          </>
                        )}

                        {/* Top Broadcast Ad Status Strip (Unskippable — No Skip Button!) */}
                        <div
                          style={{
                            position: 'absolute',
                            top: 12,
                            left: 14,
                            right: 14,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 8,
                              padding: '6px 12px',
                              borderRadius: 999,
                              background: 'rgba(10, 14, 26, 0.88)',
                              border: '1px solid rgba(251, 191, 36, 0.72)',
                              backdropFilter: 'blur(8px)',
                            }}
                          >
                            <span
                              style={{
                                padding: '2px 7px',
                                borderRadius: 999,
                                background: '#F59E0B',
                                color: '#090D16',
                                fontSize: 10,
                                fontWeight: 900,
                              }}
                            >
                              SPONSORED AD
                            </span>
                            <span style={{ fontSize: 12, fontWeight: 800, color: '#FEF3C7' }}>
                              Get it on VibeLoop &amp; Sphera Bazaar · {tubePendingNextVideoId ? 'Next video' : 'Movie'} continues in {secsLeft}s
                            </span>
                          </div>

                          <button
                            type="button"
                            data-vl-tube-mute-toggle="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              tubeAutoMutedRef.current = false;
                              const nextMute = !tubeAdMuted;
                              setTubeAdMuted(nextMute);
                              if (tubeMainVideoRef.current) {
                                tubeMainVideoRef.current.volume = 1;
                                tubeMainVideoRef.current.muted = nextMute;
                              }
                              if (tubeAdVideoRef.current) {
                                tubeAdVideoRef.current.volume = 1;
                                tubeAdVideoRef.current.muted = nextMute;
                              }
                              if (tubeAdTagAudioRef.current) {
                                tubeAdTagAudioRef.current.volume = 1;
                                tubeAdTagAudioRef.current.muted = nextMute;
                              }
                            }}
                            style={{
                              padding: '6px 12px',
                              borderRadius: 999,
                              border: tubeAdMuted ? '1.5px solid #FBBF24' : '1px solid rgba(255,255,255,0.28)',
                              background: tubeAdMuted ? '#F59E0B' : 'rgba(10, 14, 26, 0.82)',
                              color: tubeAdMuted ? '#090D16' : '#F8FAFC',
                              fontSize: 11.5,
                              fontWeight: 900,
                              cursor: 'pointer',
                            }}
                          >
                            {tubeAdMuted ? '🔇 Tap for Sound' : '🔊 Sound On'}
                          </button>
                        </div>

                        {/* Lower-Third VibeLoop & Sphera Bazaar CTA Banner */}
                        <div
                          style={{
                            position: 'absolute',
                            left: 14,
                            right: 14,
                            bottom: 14,
                            padding: '10px 14px',
                            borderRadius: 14,
                            background: 'rgba(8, 12, 24, 0.92)',
                            border: '1px solid rgba(52, 211, 153, 0.62)',
                            backdropFilter: 'blur(10px)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                            {activeTvAdProduct.imageUrl && (
                              <img
                                src={activeTvAdProduct.imageUrl}
                                alt={activeTvAdProduct.title}
                                style={{
                                  width: 44,
                                  height: 44,
                                  borderRadius: 9,
                                  objectFit: 'contain',
                                  background: '#0B1120',
                                  border: '1px solid rgba(255,255,255,0.22)',
                                  flexShrink: 0,
                                }}
                              />
                            )}
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 10.5, fontWeight: 900, color: '#6EE7B7', letterSpacing: '0.04em' }}>
                                AVAILABLE ON VIBELOOP &amp; SPHERA BAZAAR · {activeTvAdProduct.brand || 'VibeLoop'}
                              </div>
                              <div style={{ fontSize: 13.5, fontWeight: 900, color: '#FFFFFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {activeTvAdProduct.title}
                              </div>
                              <div style={{ fontSize: 11, fontWeight: 700, color: '#FDE68A' }}>
                                Get this product today on VibeLoop &amp; Sphera Bazaar
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleProductCta(activeTvAdProduct);
                            }}
                            style={{
                              padding: '9px 16px',
                              borderRadius: 999,
                              border: 'none',
                              background: 'linear-gradient(135deg, #10B981, #059669)',
                              color: '#042F2E',
                              fontSize: 12.5,
                              fontWeight: 900,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              boxShadow: '0 6px 18px rgba(16, 185, 129, 0.4)',
                            }}
                          >
                            ⚡ Get on VibeLoop &amp; Sphera Bazaar (${Number(activeTvAdProduct.priceUsd || 29.99).toFixed(2)}) →
                          </button>
                        </div>

                        {/* Ad Progress Bar */}
                        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 5, background: 'rgba(255,255,255,0.18)' }}>
                          <div style={{ width: `${adPct}%`, height: '100%', background: 'linear-gradient(90deg, #F59E0B, #FBBF24)', transition: 'width 0.1s linear' }} />
                        </div>
                      </div>
                    );
                  })()}
                  </div>
                </div>

                {/* Video Title & Theater Toggle */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <h2 style={{ margin: 0, fontSize: 19, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
                    {activeLinkedProd?.title || activeVideo.caption?.split(' #')[0] || 'VibeLoop Featured Broadcast'}
                  </h2>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {upNextQueue.length > 0 && !tubeAdBreakActive && (
                      <button
                        type="button"
                        onClick={() => selectVideoAndScroll(upNextQueue[0].id)}
                        title="Advance to next video in queue"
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

      {showTubeAdStudio && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(4, 7, 15, 0.86)',
            backdropFilter: 'blur(8px)',
            zIndex: 520,
            overflowY: 'auto',
            padding: '28px 16px 60px',
          }}
          onClick={() => setShowTubeAdStudio(false)}
        >
          <div style={{ maxWidth: 1080, margin: '0 auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
              <button
                type="button"
                onClick={() => setShowTubeAdStudio(false)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 999,
                  border: '1px solid #334155',
                  background: '#1E293B',
                  color: '#F8FAFC',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ✕ Close Ad Engine Console
              </button>
            </div>
            <SmartAdEngineConsole onNotify={onNotify} />
          </div>
        </div>
      )}
    </div>
  );
}
