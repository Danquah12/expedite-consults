'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { VlViewMode } from './VibeLoopWorkspace';
import { OMNI_WAVE2_VIDEOS } from '@/lib/omni-wave2-videos';
import { OMNI_WAVE3_VIDEOS } from '@/lib/omni-wave3-videos';
import {
  attachYouTubeTelemetryListener,
  buildYouTubeEmbedUrl,
  canTransitionAdState,
  computeSmartMidRollScheduleSec,
  DEFAULT_SMART_AD_CONFIG,
  detectNaturalSceneTransitionDetailed,
  evaluateMidRollCue,
  isEnteringClosingAdWindow,
  isSessionVideoUnavailable,
  isYouTubeEmbedTemporarilyThrottled,
  loadSmartAdConfig,
  pushRecentAdHistory,
  recordSmartAdBreakDiagnostic,
  recordSmartAdEvent,
  recordYouTubeEmbedFailure,
  reportUnavailableVideoToServer,
  resolveEffectiveEmbedDurationSec,
  resolveProgressiveAdCount,
  selectDynamicAdPod,
  sendYouTubePlayerCommand,
  type AdBreakDiagnosticRecord,
  type AdBreakState,
  type SmartAdConfig,
} from '@/lib/smart-ad-engine';
import { AdIntervalQuickControl, SmartAdEngineConsole } from './SmartAdEngineConsole';
import { stageVideoForAiRemix } from '@/lib/video-remix-and-viral-share';
import { VibeLoopSideAdRail } from './VibeLoopSideAdRail';
import { VibeLoopThreeProductOutroGrid } from './VibeLoopThreeProductOutroGrid';
import { VibeLoopStageShowcaseSpot } from './VibeLoopStageShowcaseSpot';
import {
  formatAdCtaLabel,
  formatAdPriceLabel,
  pickBalancedContextualAdTrio,
  resolveAdPillarBadge,
  routeUniversalAdDestination,
  useUniversalPlatformAdPool,
} from '@/lib/universal-platform-ad-catalog';
import { declusterVideoRegionsAndCreators } from '@/lib/tab-video-diversity';
import { upgradeToFastStartUrl } from '@/lib/faststart-video-upgrades';
import { attachVideoFreezeWatchdog } from '@/lib/video-playback-resilience';
import { YouTubeChannelSyncModal } from './YouTubeChannelSyncModal';
import { CuratedChannelsHub } from './CuratedChannelsHub';
import { VibeLoopTubeInteractiveDock } from './VibeLoopTubeInteractiveDock';
import {
  detectYouTubeProductIntent,
  scoreAdForYouTubeProductIntent,
} from '@/lib/youtube-product-match-engine';

const VIBELOOP_SPHERA_TAG_AUDIO_URL =
  'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-organic-v1/vibeloop_sphera_bazaar_tag_v1.mp3';
const TUBE_AD_MIN_MS = 5000;

const WATCH_LATER_KEY = 'vl_tube_watch_later_v1';
const SUBS_KEY = 'vl_tube_subscriptions_v1';
const LIKES_KEY = 'vl_tube_likes_v1';

const TUBE_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'yt_product_reviews', label: '🛍️ Buy Ours · Reviews' },
  { id: 'full_movies_2026', label: '🍿 Full Movies (2026)' },
  { id: 'nollywood_africa', label: '🌍 Nollywood & Africa' },
  { id: 'hollywood_cinema', label: '🎬 Hollywood Movies' },
  { id: 'bollywood_india', label: '🇮🇳 Bollywood & Pan-India' },
  { id: 'asian_cinema', label: '🌏 Asian Action & Sci-Fi' },
  { id: 'global_sync', label: '📡 2026 Global Sync' },
  { id: 'new_2026', label: '🔥 2026 & New Cinema' },
  { id: 'movies', label: '🎞️ All Movies & Series' },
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
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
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
  if (cat === 'yt_product_reviews') {
    const id = String(v?.id || '');
    return (
      id.startsWith('vid-ytprod-') ||
      id.startsWith('vid-ytshop-') ||
      text.includes('#ytproductmatch') ||
      (Boolean(extractYouTubeId(v?.videoUrl)) && detectYouTubeProductIntent(text).isStrongProductVideo)
    );
  }
  if (cat === 'full_movies_2026') {
    const id = String(v?.id || '');
    return (
      (id.startsWith('vid-gmov-') && Number(v?.duration || 0) >= 2400) ||
      (id.startsWith('vid-gsync-') && Number(v?.duration || 0) >= 2400) ||
      (text.includes('#fullmovie') && Number(v?.duration || 0) >= 2400)
    );
  }
  if (cat === 'nollywood_africa') {
    const id = String(v?.id || '');
    return (
      id.startsWith('vid-gmov-afro-') ||
      /nollywood|bimbo ademoye|ruth kadiri|omoni oboli|maurice sam|uche nancy|#nollywood|#africa/.test(text)
    );
  }
  if (cat === 'hollywood_cinema') {
    const id = String(v?.id || '');
    return (
      id.startsWith('vid-gmov-holly-') ||
      id.startsWith('vid-gmov-thtr-') ||
      /lionsgate|shout! studios|movie central|filmrise|maverick movies|universal pictures|paramount pictures|#hollywood/.test(text)
    );
  }
  if (cat === 'bollywood_india') {
    const id = String(v?.id || '');
    return (
      id.startsWith('vid-gmov-india-') ||
      /bollywood|goldmines|shemaroo|ultra movie parlour|pen movies|hindi dubbed|#bollywood/.test(text)
    );
  }
  if (cat === 'asian_cinema') {
    const id = String(v?.id || '');
    return (
      id.startsWith('vid-gmov-asia-') ||
      /youku movie|tencent video|wetv|#asiancinema|engsub|multisub/.test(text)
    );
  }
  if (cat === 'global_sync') {
    const id = String(v?.id || '');
    return id.startsWith('vid-gmov-') || id.startsWith('vid-gsync-') || text.includes('#globalsync');
  }
  if (cat === 'new_2026') {
    const id = String(v?.id || '');
    return (
      id.startsWith('vid-gmov-') ||
      id.startsWith('vid-gsync-') ||
      id.startsWith('vid-ytshop-') ||
      id.startsWith('vid-2020s-') ||
      id.startsWith('vid-allwalks-') ||
      id.startsWith('vid-native2020s-') ||
      /2026|2025|#2026cinema|#fullmovie|#2020smovies|#globalsync/.test(text)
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
  const [hubMode, setHubMode] = useState<'watch' | 'music' | 'podcasts' | 'curated'>('watch');
  const [category, setCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(initialVideoId || null);
  const [autoplayNext, setAutoplayNext] = useState<boolean>(true);
  const [theaterWide, setTheaterWide] = useState<boolean>(true);
  const [descExpanded, setDescExpanded] = useState<boolean>(false);
  const [visibleLimit, setVisibleLimit] = useState<number>(120);
  const [watchLaterIds, setWatchLaterIds] = useState<string[]>([]);
  const [subscribedCreators, setSubscribedCreators] = useState<Record<string, boolean>>({});
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [podcasts, setPodcasts] = useState<any[]>([]);
  const [activePodcast, setActivePodcast] = useState<any | null>(null);
  const [importedVideos, setImportedVideos] = useState<any[]>([]);
  const [syncingGlobal, setSyncingGlobal] = useState<boolean>(false);
  const [globalSyncCount, setGlobalSyncCount] = useState<number>(0);

  // Importer modal state
  const [importOpen, setImportOpen] = useState<boolean>(false);
  const [channelSyncOpen, setChannelSyncOpen] = useState<boolean>(false);
  const [importUrlsText, setImportUrlsText] = useState<string>('');
  const [importTitle, setImportTitle] = useState<string>('');
  const [importCat, setImportCat] = useState<string>('movies');
  const [importProdId, setImportProdId] = useState<string>('');
  const [importBusy, setImportBusy] = useState<boolean>(false);
  const [importError, setImportError] = useState<string>('');

  const playerTopRef = useRef<HTMLDivElement | null>(null);
  const tubeMainVideoRef = useRef<HTMLVideoElement | null>(null);
  const tubeYtIframeRef = useRef<HTMLIFrameElement | null>(null);
  const tubeCatScrollRef = useRef<HTMLDivElement | null>(null);
  const tubeAdVideoRef = useRef<HTMLVideoElement | null>(null);
  const tubeAdNextVideoRef = useRef<HTMLVideoElement | null>(null);
  const tubeAdTagAudioRef = useRef<HTMLAudioElement | null>(null);

  // ── VL Tube Smart Ad Placement Engine (30s Predictive Preload + Scene-Aware Cue Scheduler <= 5s + <= 500ms Transitions) ──
  const [smartAdCfg, setSmartAdCfg] = useState<SmartAdConfig>(DEFAULT_SMART_AD_CONFIG);
  const [showTubeAdStudio, setShowTubeAdStudio] = useState<boolean>(false);
  const [tubeMainPaused, setTubeMainPaused] = useState<boolean>(false);
  const [tubeAdBreakActive, setTubeAdBreakActive] = useState<boolean>(false);
  const [tubeAdPreloading, setTubeAdPreloading] = useState<boolean>(false);
  const [tubeCountdownSec, setTubeCountdownSec] = useState<number | null>(null);
  const [tubeAdBreakKind, setTubeAdBreakKind] = useState<'preroll' | 'midroll'>('preroll');
  const [tubeAdPhase, setTubeAdPhase] = useState<'video' | 'outro_tag'>('video');
  const [tubeAdTotalMs, setTubeAdTotalMs] = useState<number>(15000);
  const [tubeAdRemainingMs, setTubeAdRemainingMs] = useState<number>(15000);
  const [tubeAdCurrentCommercial, setTubeAdCurrentCommercial] = useState<any | null>(null);
  const [tubeAdMuted, setTubeAdMuted] = useState<boolean>(false);
  const [tubeCornerStep, setTubeCornerStep] = useState<number>(0);
  const [tubePendingNextVideoId, setTubePendingNextVideoId] = useState<string | null>(null);
  const [ytHealthVersion, setYtHealthVersion] = useState<number>(0);

  useEffect(() => {
    const onYtHealth = () => setYtHealthVersion((v) => v + 1);
    window.addEventListener('vl:yt-health-updated', onYtHealth);
    return () => window.removeEventListener('vl:yt-health-updated', onYtHealth);
  }, []);
  const tubePendingNextVideoIdRef = useRef<string | null>(null);
  const tubeClosingAdPlayedIdRef = useRef<string>('');
  const tubeAdStateRef = useRef<AdBreakState>('IDLE');
  const tubeAdBreakActiveRef = useRef<boolean>(false);
  const tubeAdPhaseRef = useRef<'video' | 'outro_tag'>('video');
  const tubeAdPodQueueRef = useRef<any[]>([]);
  const tubeAdPodIndexRef = useRef<number>(0);
  const tubePreRollPlayedIdRef = useRef<string>('');
  const tubeServedAdSecRef = useRef<number>(0);
  const tubeScenePrevLumaRef = useRef<number>(-1);
  const tubeSceneCorsUnsupportedRef = useRef<boolean>(false);
  const tubeSceneWaitStartMsRef = useRef<number>(0);
  const tubeResumeTimeRef = useRef<number>(0);
  const tubeEmbedWatchSecRef = useRef<number>(0);
  const tubeEmbedElapsedSecRef = useRef<number>(0);
  const tubeEmbedRealDurRef = useRef<number>(0);
  const tubeEmbedIsLiveRef = useRef<boolean>(false);
  const tubeEmbedPausedRef = useRef<boolean>(false);
  const autoplayNextRef = useRef<boolean>(autoplayNext);
  const upNextQueueRef = useRef<any[]>([]);
  const tubeBreakCountRef = useRef<number>(0);
  const tubeGlobalAdStepRef = useRef<number>(0);
  const tubeAutoMutedRef = useRef<boolean>(false);
  const tubeMutedRef = useRef<boolean>(false);
  const tubeUserInteractedRef = useRef<boolean>(false);
  const tubeCompletedCuesRef = useRef<Set<number>>(new Set());
  const tubeLastPlaybackSecRef = useRef<number>(0);
  const tubeLastBreakEndedAtMsRef = useRef<number>(0);
  const tubePreloadSessionRef = useRef<number>(0);
  const tubePreloadedPodRef = useRef<{
    kind: 'preroll' | 'midroll';
    cueSec: number;
    pod: any[];
    fallbackUsed: boolean;
    requestTimestamp: string;
    preloadStartTimestamp: string | null;
    preloadReadyTimestamp: string | null;
  } | null>(null);
  const tubeActiveBreakDiagRef = useRef<AdBreakDiagnosticRecord | null>(null);
  const tubeAdTriggerAtMsRef = useRef<number>(0);
  const tubePendingResumeAtMsRef = useRef<number>(0);
  const tubeAdBufferingStartMsRef = useRef<number>(0);
  const tubeAdBufferingTotalMsRef = useRef<number>(0);
  const tubeImpressionRecordedForSpotRef = useRef<string>('');

  useEffect(() => {
    tubeAdBreakActiveRef.current = tubeAdBreakActive;
  }, [tubeAdBreakActive]);

  useEffect(() => {
    tubeAdPhaseRef.current = tubeAdPhase;
  }, [tubeAdPhase]);

  useEffect(() => {
    tubeMutedRef.current = tubeAdMuted;
  }, [tubeAdMuted]);

  useEffect(() => {
    const unlockTubeAudio = (ev: Event) => {
      tubeUserInteractedRef.current = true;
      const targetEl = ev?.target as HTMLElement | null;
      if (targetEl?.closest?.('[data-vl-tube-mute-toggle="true"]')) {
        tubeAutoMutedRef.current = false;
        return;
      }
      if (!tubeAutoMutedRef.current) {
        if (!tubeMutedRef.current && !tubeAdBreakActiveRef.current && tubeYtIframeRef.current) {
          sendYouTubePlayerCommand(tubeYtIframeRef.current, 'unMute');
        }
        return;
      }
      tubeAutoMutedRef.current = false;
      setTubeAdMuted(false);
      if (tubeAdVideoRef.current && tubeAdBreakActiveRef.current && tubeAdPhaseRef.current === 'video') {
        tubeAdVideoRef.current.volume = 1;
        tubeAdVideoRef.current.muted = false;
        if (tubeAdVideoRef.current.paused) {
          tubeAdVideoRef.current.play().catch(() => {});
        }
      }
      if (tubeAdTagAudioRef.current && tubeAdBreakActiveRef.current && tubeAdPhaseRef.current === 'outro_tag') {
        tubeAdTagAudioRef.current.volume = 1;
        tubeAdTagAudioRef.current.muted = false;
        if (tubeAdTagAudioRef.current.paused) tubeAdTagAudioRef.current.play().catch(() => {});
      }
      if (tubeMainVideoRef.current && !tubeAdBreakActiveRef.current) {
        tubeMainVideoRef.current.volume = 1;
        tubeMainVideoRef.current.muted = false;
      }
      if (tubeYtIframeRef.current) {
        sendYouTubePlayerCommand(tubeYtIframeRef.current, 'unMute');
        if (!tubeAdBreakActiveRef.current) {
          sendYouTubePlayerCommand(tubeYtIframeRef.current, 'playVideo');
        }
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

  const sendTubeYtCommand = useCallback(
    (func: 'pauseVideo' | 'playVideo' | 'mute' | 'unMute', args: any[] = [], exitFs = false) => {
      sendYouTubePlayerCommand(tubeYtIframeRef.current, func, args, exitFs);
    },
    []
  );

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

    // Auto-check short 15-minute Global Video Sync on load & every 15 minutes in background to keep fresh YouTube movies streaming in
    const runAutoSyncPoll = () => {
      fetch('/api/v1/video-sync?auto=1', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!d?.ok) return;
          const syncedList = Array.isArray(d.videos) ? d.videos : [];
          if (typeof d?.status?.totalSyncedVideos === 'number') {
            setGlobalSyncCount(d.status.totalSyncedVideos);
          } else {
            setGlobalSyncCount(syncedList.length);
          }
          if (syncedList.length > 0) {
            setImportedVideos((prev) => {
              const baseIds = new Set((Array.isArray(videos) ? videos : []).map((v: any) => v?.id));
              const seen = new Set(prev.map((item) => item.id));
              const additions = syncedList.filter(
                (item: any) => item?.id && !seen.has(item.id) && !baseIds.has(item.id)
              );
              return additions.length > 0 ? [...additions, ...prev] : prev;
            });
          }
        })
        .catch(() => {});
    };
    runAutoSyncPoll();
    const syncCadenceTimer = window.setInterval(runAutoSyncPoll, 15 * 60 * 1000);

    return () => {
      window.clearInterval(syncCadenceTimer);
      try {
        sendYouTubePlayerCommand(tubeYtIframeRef.current, 'pauseVideo', [], false);
        tubeMainVideoRef.current?.pause();
        tubeAdVideoRef.current?.pause();
        tubeAdNextVideoRef.current?.pause();
        if (tubeAdTagAudioRef.current) {
          tubeAdTagAudioRef.current.pause();
          tubeAdTagAudioRef.current.currentTime = 0;
        }
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {}
    };
  }, []);

  const handleRunGlobal2026Sync = useCallback(async () => {
    if (syncingGlobal) return;
    setSyncingGlobal(true);
    try {
      const res = await fetch('/api/v1/video-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maxNewVideos: 14 }),
      });
      const data = await res.json().catch(() => ({}));
      if (data?.ok) {
        const syncedList = Array.isArray(data.videos) ? data.videos : [];
        const total = Number(data?.status?.totalSyncedVideos ?? syncedList.length);
        const added = Number(data?.status?.lastAddedCount ?? 0);
        setGlobalSyncCount(total);
        if (syncedList.length > 0) {
          setImportedVideos((prev) => {
            const incomingIds = new Set(syncedList.map((item: any) => item.id));
            const rest = prev.filter((item) => !incomingIds.has(item.id));
            return [...syncedList, ...rest];
          });
        }
        setHubMode('watch');
        setCategory('global_sync');
        onNotify(
          added > 0
            ? `🌍 Synced ${added} new 2026 global videos (${total} total across 6 regions)!`
            : `🌍 2026 Global Sync verified (${total} current 2026 global videos ready)!`
        );
      } else {
        onNotify('Global sync check completed.');
      }
    } catch {
      onNotify('Could not reach global sync service right now.');
    } finally {
      setSyncingGlobal(false);
    }
  }, [syncingGlobal, onNotify]);

  const scrollTubePlayerToTop = useCallback(() => {
    if (typeof window === 'undefined') return;
    const doScroll = () => {
      try {
        if (document.documentElement) document.documentElement.scrollLeft = 0;
        if (document.body) document.body.scrollLeft = 0;
      } catch {}
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    };
    requestAnimationFrame(doScroll);
    window.setTimeout(doScroll, 65);
  }, []);

  useEffect(() => {
    if (initialVideoId) {
      setSelectedVideoId(initialVideoId);
      setHubMode('watch');
      scrollTubePlayerToTop();
    }
  }, [initialVideoId, scrollTubePlayerToTop]);

  useEffect(() => {
    try {
      const sessRaw = localStorage.getItem('vl_cached_session_v1');
      const sid =
        (sessRaw ? JSON.parse(sessRaw)?.sessionId : null) ||
        localStorage.getItem('vl_guest_client_id') ||
        '';
      if (sid) {
        let h = 2166136261;
        for (let i = 0; i < sid.length; i++) {
          h ^= sid.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        setTubeCornerStep((h >>> 0) % 97);
      }
    } catch {}
  }, []);

  const playableVideos = useMemo(() => {
    const ytThrottled = isYouTubeEmbedTemporarilyThrottled();
    const rawBase = Array.isArray(videos)
      ? videos.filter((v) => v && v.videoUrl && !isSessionVideoUnavailable(v.id))
      : [];
    const hasNativeMp4 = rawBase.some((v) => !extractYouTubeId(v.videoUrl));
    const base =
      ytThrottled && hasNativeMp4
        ? rawBase.filter((v) => !extractYouTubeId(v.videoUrl))
        : rawBase;
    if (importedVideos.length === 0) return base;
    const seen = new Set<string>();
    const merged: any[] = [];
    // Keep per-session uniquely permuted `base` videos FIRST so every logged-in user sees different videos on VL Tube!
    for (const v of [...base, ...importedVideos]) {
      if (!v?.id || seen.has(v.id) || isSessionVideoUnavailable(v.id)) continue;
      if (ytThrottled && hasNativeMp4 && extractYouTubeId(v.videoUrl)) continue;
      seen.add(v.id);
      merged.push(v);
    }
    return merged;
  }, [videos, importedVideos, ytHealthVersion]);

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
    const matched = playableVideos.filter((v) => {
      if (!matchesTubeCategory(v, effCat, watchLaterSet)) return false;
      if (!q) return true;
      const hay = `${v.caption || ''} ${v.creatorUsername || ''} ${v.linkedProduct?.title || ''} ${(v.hashtags || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
    // Keep per-session unique permutation order while prioritizing modern full-color 2025-2026 global movies
    // & HD streams ahead of vintage 1930s-1960s public-domain archive.org classics!
    const isVintageOrPodiumArchive = (v: any) => {
      const u = String(v?.videoUrl || '').toLowerCase();
      const id = String(v?.id || '');
      const cap = String(v?.caption || '').toLowerCase();
      return (
        (u.includes('archive.org/download/') &&
          !id.startsWith('vid-movie-') &&
          !id.startsWith('vid-cinema-13') &&
          !id.startsWith('vid-cinema-14')) ||
        u.includes('images-assets.nasa.gov') ||
        cap.includes('nasa minute')
      );
    };
    const isVerifiedYouTubeFeature = (v: any) => {
      const u = String(v?.videoUrl || '');
      return /(?:youtube\.com|youtu\.be)/i.test(u);
    };
    const tierYouTubeFeatures = matched.filter((v) => isVerifiedYouTubeFeature(v) && !isVintageOrPodiumArchive(v));
    const tierModernHd = matched.filter((v) => !isVerifiedYouTubeFeature(v) && !isVintageOrPodiumArchive(v));
    const tierVintage = matched.filter((v) => isVintageOrPodiumArchive(v));
    // On mixed global tabs ('all', 'full_movies_2026', 'global_sync', 'new_2026', 'movies'), de-cluster regions
    // so Bollywood, Asian Sci-Fi, Hollywood, Nollywood, Music & Tech mix evenly without clustering one region!
    const isRegionDedicatedTab =
      effCat === 'bollywood_india' ||
      effCat === 'nollywood_africa' ||
      effCat === 'hollywood_cinema' ||
      effCat === 'asian_cinema';
    if (isRegionDedicatedTab) {
      return [...tierYouTubeFeatures, ...tierModernHd, ...tierVintage];
    }
    return [
      ...declusterVideoRegionsAndCreators(tierYouTubeFeatures),
      ...declusterVideoRegionsAndCreators(tierModernHd),
      ...tierVintage,
    ];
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
    if (tubeAdBreakActive) {
      try {
        tubeAdVideoRef.current?.pause();
        if (tubeAdTagAudioRef.current) {
          tubeAdTagAudioRef.current.pause();
          tubeAdTagAudioRef.current.currentTime = 0;
        }
      } catch {}
      tubePreloadSessionRef.current += 1;
      tubeAdPodQueueRef.current = [];
      tubeAdPodIndexRef.current = 0;
      tubePendingNextVideoIdRef.current = null;
      setTubePendingNextVideoId(null);
      setTubeCountdownSec(null);
      setTubeAdPhase('video');
      setTubeAdBreakActive(false);
      tubeAdStateRef.current = 'IDLE';
    }
    setSelectedVideoId(videoId);
    setDescExpanded(false);
    setHubMode('watch');
    scrollTubePlayerToTop();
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
    routeUniversalAdDestination(lp, {
      onSelectView,
      onOpenBazaarProduct: (prod) => onOpenProductInMarket?.(prod),
    });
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

  const tubeCommercialPool = useUniversalPlatformAdPool(playableVideos);

  const activeCornerCommercial = useMemo(() => {
    if (tubeCommercialPool.length === 0) return null;
    const curId = String(activeVideo?.id || '');
    const midId = String(tubeAdCurrentCommercial?.id || '');
    const pool = tubeCommercialPool.filter((c) => c.id !== curId && (!midId || c.id !== midId));
    if (pool.length === 0) return tubeCommercialPool[0] || null;
    const ctxText = `${activeVideo?.caption || ''} ${(activeVideo?.hashtags || []).join(' ')}`;
    const ytIntent = detectYouTubeProductIntent(ctxText);
    if (ytIntent.matched) {
      const scored = pool
        .map((c, idx) => ({ c, idx, s: scoreAdForYouTubeProductIntent(c, ytIntent, ctxText) }))
        .filter((x) => x.s >= 45)
        .sort((a, b) => b.s - a.s || a.idx - b.idx);
      if (scored.length > 0) {
        const picked = scored[tubeCornerStep % Math.min(scored.length, 10)].c;
        return {
          ...picked,
          isSimilarProductMatch: true,
          buyOursPitch: ytIntent.buyOursHeadline,
          shortRailHeader: ytIntent.shortRailHeader,
        };
      }
    }
    return pool[tubeCornerStep % pool.length] || pool[0];
  }, [tubeCommercialPool, activeVideo?.id, activeVideo?.caption, activeVideo?.hashtags, tubeAdCurrentCommercial?.id, tubeCornerStep]);

  const activeCornerProduct = activeCornerCommercial?.linkedProduct || null;
  const activeTvAdProduct = (tubeAdCurrentCommercial || activeCornerCommercial)?.linkedProduct || null;

  // VibeLoopSideAdRail sequentially plays all 3 visible product commercials and automatically rotates +3 via onNextBatch;
  // keep a calm 36s fallback rotation only if activeVideo is null.
  useEffect(() => {
    if (Boolean(activeVideo) || tubeAdBreakActive || hubMode !== 'watch' || tubeCommercialPool.length < 2) return;
    const t = window.setInterval(() => {
      setTubeCornerStep((s) => s + 1);
    }, 36000);
    return () => window.clearInterval(t);
  }, [activeVideo, tubeAdBreakActive, hubMode, tubeCommercialPool.length]);

  const warmLoadVideoElement = useCallback(
    (
      videoEl: HTMLVideoElement | null,
      url: string,
      timeoutMs: number,
      sessionToken: number
    ): Promise<{ ok: boolean; reason?: 'timeout' | 'failed' | 'aborted' }> => {
      return new Promise((resolve) => {
        const safeUrl = upgradeToFastStartUrl(url);
        if (!videoEl || !safeUrl) {
          resolve({ ok: false, reason: 'failed' });
          return;
        }
        if (sessionToken !== tubePreloadSessionRef.current) {
          resolve({ ok: false, reason: 'aborted' });
          return;
        }
        try {
          if (videoEl.currentSrc === safeUrl && videoEl.readyState >= 3) {
            resolve({ ok: true });
            return;
          }
        } catch {}

        let settled = false;
        const finish = (res: { ok: boolean; reason?: 'timeout' | 'failed' | 'aborted' }) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          videoEl.removeEventListener('canplay', onReady);
          videoEl.removeEventListener('loadeddata', onReady);
          videoEl.removeEventListener('error', onError);
          resolve(res);
        };
        const onReady = () => {
          if (sessionToken !== tubePreloadSessionRef.current) {
            finish({ ok: false, reason: 'aborted' });
            return;
          }
          finish({ ok: true });
        };
        const onError = () => finish({ ok: false, reason: 'failed' });

        const timer = window.setTimeout(() => {
          finish({ ok: false, reason: 'timeout' });
        }, Math.max(1000, timeoutMs));

        videoEl.addEventListener('canplay', onReady);
        videoEl.addEventListener('loadeddata', onReady);
        videoEl.addEventListener('error', onError);

        try {
          videoEl.pause();
          videoEl.muted = true;
          videoEl.preload = 'auto';
          if (videoEl.getAttribute('src') !== safeUrl) {
            videoEl.src = safeUrl;
          }
          videoEl.currentTime = 0;
          videoEl.load();
          if (videoEl.readyState >= 3) onReady();
        } catch {
          finish({ ok: false, reason: 'failed' });
        }
      });
    },
    []
  );

  const finalizeActiveDiagnostic = useCallback(
    (finalState: AdBreakState, resumeLatencyMs: number | null) => {
      const diag = tubeActiveBreakDiagRef.current;
      if (diag) {
        if (tubeAdBufferingStartMsRef.current > 0) {
          tubeAdBufferingTotalMsRef.current += performance.now() - tubeAdBufferingStartMsRef.current;
          tubeAdBufferingStartMsRef.current = 0;
        }
        recordSmartAdBreakDiagnostic({
          ...diag,
          bufferingMs: Math.max(0, Math.round(tubeAdBufferingTotalMsRef.current)),
          resumeLatencyMs,
          finalState,
        });
        tubeActiveBreakDiagRef.current = null;
      }
      tubePendingResumeAtMsRef.current = 0;
      tubeAdStateRef.current = 'IDLE';
      tubeLastBreakEndedAtMsRef.current = Date.now();
    },
    []
  );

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
    if (canTransitionAdState(tubeAdStateRef.current, 'COMPLETED')) {
      tubeAdStateRef.current = 'COMPLETED';
    }
    recordSmartAdEvent('complete', {
      kind: tubeAdBreakKind,
      durationSec: Math.round(tubeAdTotalMs / 1000),
      cfg: smartAdCfg,
    });
    tubeAdPodQueueRef.current = [];
    tubeAdPodIndexRef.current = 0;
    tubeImpressionRecordedForSpotRef.current = '';
    tubeAdBreakActiveRef.current = false;
    setTubeAdPhase('video');
    setTubeAdBreakActive(false);
    setTubeCountdownSec(null);
    setTubeAdRemainingMs(15000);

    if (canTransitionAdState(tubeAdStateRef.current, 'RESUME')) {
      tubeAdStateRef.current = 'RESUME';
    }
    const resumeStartMs = performance.now();
    tubePendingResumeAtMsRef.current = resumeStartMs;

    const pendingNext = tubePendingNextVideoIdRef.current || tubePendingNextVideoId;
    if (pendingNext) {
      tubePendingNextVideoIdRef.current = null;
      setTubePendingNextVideoId(null);
      const nextItem = playableVideos.find((v: any) => v?.id === pendingNext);
      if (!extractYouTubeId(nextItem?.videoUrl)) {
        tubePreRollPlayedIdRef.current = pendingNext;
      }
      tubeAdStateRef.current = 'IDLE';
      finalizeActiveDiagnostic('RESUME', 0);
      setSelectedVideoId(pendingNext);
      return;
    }

    const isEmbed = Boolean(activeYtId || activeVimeoId);
    const vEl = tubeMainVideoRef.current;
    if (vEl && !isEmbed) {
      vEl.volume = 1;
      vEl.muted = tubeAdMuted;
      if (tubeResumeTimeRef.current >= 0 && Math.abs(vEl.currentTime - tubeResumeTimeRef.current) > 0.35) {
        try { vEl.currentTime = tubeResumeTimeRef.current; } catch {}
      }
      vEl.play().catch((err: any) => {
        if (err?.name === 'NotAllowedError') {
          tubeAutoMutedRef.current = true;
          vEl.muted = true;
          setTubeAdMuted(true);
          vEl.play().catch(() => {
            finalizeActiveDiagnostic('RESUME', Math.round(performance.now() - resumeStartMs));
          });
        } else {
          finalizeActiveDiagnostic('RESUME', Math.round(performance.now() - resumeStartMs));
        }
      });
      // Safety cap so diagnostics still finalize if autoplay is blocked cleanly
      window.setTimeout(() => {
        if (tubePendingResumeAtMsRef.current === resumeStartMs) {
          finalizeActiveDiagnostic('RESUME', Math.round(performance.now() - resumeStartMs));
        }
      }, 2500);
    } else {
      tubeEmbedPausedRef.current = false;
      sendTubeYtCommand(tubeAdMuted ? 'mute' : 'unMute');
      sendTubeYtCommand('playVideo');
      window.setTimeout(() => {
        sendTubeYtCommand(tubeAdMuted ? 'mute' : 'unMute');
        sendTubeYtCommand('playVideo');
      }, 280);
      window.setTimeout(() => {
        if (!tubeAdBreakActiveRef.current) {
          sendTubeYtCommand('playVideo');
        }
      }, 850);
      finalizeActiveDiagnostic('RESUME', Math.max(0, Math.round(performance.now() - resumeStartMs)));
    }
  }, [
    tubePendingNextVideoId,
    tubeAdMuted,
    sendTubeYtCommand,
    tubeAdBreakKind,
    tubeAdTotalMs,
    smartAdCfg,
    activeYtId,
    activeVimeoId,
    finalizeActiveDiagnostic,
  ]);

  const beginTubeAdOutroTag = useCallback(() => {
    const nextIdx = tubeAdPodIndexRef.current + 1;
    if (nextIdx < tubeAdPodQueueRef.current.length) {
      const nextAd = tubeAdPodQueueRef.current[nextIdx];
      tubeAdPodIndexRef.current = nextIdx;
      tubeImpressionRecordedForSpotRef.current = '';
      const nextMs = Math.max(TUBE_AD_MIN_MS, Math.round(Number(nextAd.duration || 12) * 1000));
      tubeServedAdSecRef.current += Math.round(nextMs / 1000);
      setTubeAdCurrentCommercial(nextAd);
      setTubeAdTotalMs(nextMs + 4800);
      setTubeAdRemainingMs(nextMs + 4800);
      setTubeAdPhase('video');

      const adVid = tubeAdVideoRef.current;
      if (adVid && nextAd.videoUrl) {
        try {
          const safeNextUrl = upgradeToFastStartUrl(nextAd.videoUrl);
          if (adVid.getAttribute('src') !== safeNextUrl) {
            adVid.src = safeNextUrl;
            adVid.load();
          }
          adVid.currentTime = 0;
          adVid.volume = 1;
          adVid.muted = tubeAdMuted;
          adVid.play().catch(() => {
            tubeAutoMutedRef.current = true;
            adVid.muted = true;
            setTubeAdMuted(true);
            adVid.play().catch(() => {});
          });
        } catch {}
      }
      // Pre-warm the following spot in the pod if one exists
      const afterAd = tubeAdPodQueueRef.current[nextIdx + 1];
      if (afterAd?.videoUrl && tubeAdNextVideoRef.current) {
        try {
          tubeAdNextVideoRef.current.src = upgradeToFastStartUrl(afterAd.videoUrl);
          tubeAdNextVideoRef.current.load();
        } catch {}
      }
      return;
    }
    setTubeAdPhase('outro_tag');
    setTubeAdTotalMs(4800);
    setTubeAdRemainingMs(4800);
    const aEl = tubeAdTagAudioRef.current;
    if (aEl) {
      try {
        aEl.currentTime = 0;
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
      } catch {}
    }
  }, [tubeAdMuted]);

  const preloadTubeAdPod = useCallback(
    async (kind: 'preroll' | 'midroll', cueSec: number, spotCountOverride?: number) => {
      if (smartAdCfg.subscriptionPlan === 'premium' || tubeCommercialPool.length === 0) return null;
      const knownDur =
        tubeEmbedRealDurRef.current > 1
          ? tubeEmbedRealDurRef.current
          : Number.isFinite(tubeMainVideoRef.current?.duration) && (tubeMainVideoRef.current?.duration || 0) > 1
            ? Number(tubeMainVideoRef.current?.duration)
            : Number(activeVideo?.duration || 0);
      const targetSpots =
        typeof spotCountOverride === 'number' && spotCountOverride >= 1
          ? spotCountOverride
          : resolveProgressiveAdCount(kind, cueSec, knownDur, {
              isYouTube: Boolean(activeYtId),
              intervalMinutes: smartAdCfg.intervalMinutes,
            });
      const existing = tubePreloadedPodRef.current;
      if (
        existing &&
        existing.kind === kind &&
        existing.cueSec === cueSec &&
        existing.pod.length === targetSpots &&
        tubeAdStateRef.current === 'READY'
      ) {
        return existing;
      }
      if (tubeAdStateRef.current !== 'IDLE' && tubeAdStateRef.current !== 'SCHEDULED') {
        return null;
      }

      const sessionToken = tubePreloadSessionRef.current;
      const requestTimestamp = new Date().toISOString();
      if (canTransitionAdState(tubeAdStateRef.current, 'SCHEDULED')) {
        tubeAdStateRef.current = 'SCHEDULED';
      }
      if (canTransitionAdState(tubeAdStateRef.current, 'FETCHING')) {
        tubeAdStateRef.current = 'FETCHING';
      }

      const step = tubeGlobalAdStepRef.current++;
      const pod = selectDynamicAdPod({
        pool: tubeCommercialPool,
        currentMovie: activeVideo,
        kind,
        cfg: smartAdCfg,
        seedOffset: step,
        recordHistory: false,
        spotCountOverride: targetSpots,
      });

      if (pod.length === 0) {
        tubeAdStateRef.current = 'IDLE';
        return null;
      }

      if (canTransitionAdState(tubeAdStateRef.current, 'PRELOADING')) {
        tubeAdStateRef.current = 'PRELOADING';
      }
      setTubeAdPreloading(true);
      const preloadStartTimestamp = new Date().toISOString();
      const timeoutMs = Math.max(1500, Number(smartAdCfg.adReadyTimeoutMs || 4000));

      let readyPod = [...pod];
      let fallbackUsed = false;
      let loadRes: { ok: boolean; reason?: 'timeout' | 'failed' | 'aborted' } = pod[0]?.videoUrl
        ? await warmLoadVideoElement(tubeAdVideoRef.current, pod[0].videoUrl, timeoutMs, sessionToken)
        : { ok: true };

      if (loadRes.reason === 'aborted') {
        setTubeAdPreloading(false);
        return null;
      }

      if (!loadRes.ok) {
        const failState: AdBreakState = loadRes.reason === 'timeout' ? 'TIMEOUT' : 'FAILED';
        if (canTransitionAdState(tubeAdStateRef.current, failState)) {
          tubeAdStateRef.current = failState;
        }
        if (canTransitionAdState(tubeAdStateRef.current, 'FALLBACK')) {
          tubeAdStateRef.current = 'FALLBACK';
        }
        const curId = String(activeVideo?.id || '');
        const fallbacks = tubeCommercialPool
          .filter((c) => c?.videoUrl && c.id !== curId && c.id !== pod[0].id)
          .slice(0, 2);

        for (const fb of fallbacks) {
          const fbRes = await warmLoadVideoElement(tubeAdVideoRef.current, fb.videoUrl, timeoutMs, sessionToken);
          if (fbRes.reason === 'aborted') {
            setTubeAdPreloading(false);
            return null;
          }
          if (fbRes.ok) {
            readyPod = [fb, ...pod.slice(1)];
            fallbackUsed = true;
            loadRes = fbRes;
            break;
          }
        }
      }

      if (sessionToken !== tubePreloadSessionRef.current) {
        setTubeAdPreloading(false);
        return null;
      }

      if (!loadRes.ok) {
        // Cold-buffer tolerance: still proceed with readyPod so VibeLoop product adverts never silently skip on YouTube or MP4 streams!
        fallbackUsed = true;
      }

      if (canTransitionAdState(tubeAdStateRef.current, 'READY')) {
        tubeAdStateRef.current = 'READY';
      }
      const prepared = {
        kind,
        cueSec,
        pod: readyPod,
        fallbackUsed,
        requestTimestamp,
        preloadStartTimestamp,
        preloadReadyTimestamp: new Date().toISOString(),
      };
      tubePreloadedPodRef.current = prepared;
      setTubeAdPreloading(false);
      return prepared;
    },
    [smartAdCfg, tubeCommercialPool, activeVideo, activeYtId, activeVimeoId, warmLoadVideoElement]
  );

  const executeTubeAdBreak = useCallback(
    async (
      kind: 'preroll' | 'midroll',
      cueSec: number,
      nextVideoIdAfterAd: string | null = null,
      sceneDelayMs = 0,
      spotCountOverride?: number
    ) => {
      if (tubeCommercialPool.length === 0 || hubMode !== 'watch') return;
      if (smartAdCfg.subscriptionPlan === 'premium') return;
      if (tubeAdBreakActiveRef.current) return;

      const knownDur =
        tubeEmbedRealDurRef.current > 1
          ? tubeEmbedRealDurRef.current
          : Number.isFinite(tubeMainVideoRef.current?.duration) && (tubeMainVideoRef.current?.duration || 0) > 1
            ? Number(tubeMainVideoRef.current?.duration)
            : Number(activeVideo?.duration || 0);
      const targetSpots =
        typeof spotCountOverride === 'number' && spotCountOverride >= 1
          ? spotCountOverride
          : resolveProgressiveAdCount(kind, cueSec, knownDur, {
              isYouTube: Boolean(activeYtId),
              intervalMinutes: smartAdCfg.intervalMinutes,
            });

      let prepared =
        tubePreloadedPodRef.current &&
        tubePreloadedPodRef.current.kind === kind &&
        tubePreloadedPodRef.current.pod.length === targetSpots &&
        (kind === 'preroll' || tubePreloadedPodRef.current.cueSec === cueSec)
          ? tubePreloadedPodRef.current
          : null;

      if (!prepared) {
        prepared = await preloadTubeAdPod(kind, cueSec, targetSpots);
      }
      if (!prepared || prepared.pod.length === 0) return;

      const { pod, fallbackUsed, requestTimestamp, preloadStartTimestamp, preloadReadyTimestamp } = prepared;
      tubePreloadedPodRef.current = null;
      if (kind === 'midroll') {
        tubeCompletedCuesRef.current.add(cueSec);
        tubeBreakCountRef.current += 1;
      }

      const firstAd = pod[0];
      const firstMs = Math.max(12000, Math.round(Number(firstAd.duration || 12) * 1000));
      tubeAdPodQueueRef.current = pod;
      tubeAdPodIndexRef.current = 0;
      tubeServedAdSecRef.current += Math.round(firstMs / 1000);
      tubeAdBufferingStartMsRef.current = 0;
      tubeAdBufferingTotalMsRef.current = 0;
      tubeImpressionRecordedForSpotRef.current = '';

      const isEmbed = Boolean(activeYtId || activeVimeoId);
      const vEl = tubeMainVideoRef.current;
      const actualPlaybackSec =
        kind === 'preroll'
          ? 0
          : isEmbed
            ? tubeEmbedWatchSecRef.current
            : Number((vEl?.currentTime || 0).toFixed(1));

      // Pause the movie ONLY now that the ad is READY to play!
      tubeAdTriggerAtMsRef.current = performance.now();
      if (vEl && !isEmbed) {
        tubeResumeTimeRef.current = kind === 'preroll' ? 0 : vEl.currentTime;
        try { vEl.pause(); } catch {}
      } else {
        tubeResumeTimeRef.current = kind === 'preroll' ? 0 : tubeEmbedWatchSecRef.current;
      }
      sendTubeYtCommand('pauseVideo', [], true);

      if (canTransitionAdState(tubeAdStateRef.current, 'PLAYING')) {
        tubeAdStateRef.current = 'PLAYING';
      }

      tubeActiveBreakDiagRef.current = {
        id: `brk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        videoId: String(activeVideo?.id || ''),
        kind,
        playerMode: isEmbed ? 'embed' : 'native',
        scheduledCueSec: cueSec,
        actualPlaybackSec,
        requestTimestamp,
        preloadStartTimestamp,
        preloadReadyTimestamp,
        adStartTimestamp: null,
        readinessStatus: fallbackUsed ? 'fallback' : 'ready',
        startupLatencyMs: null,
        sceneDelayMs: Math.max(0, Math.round(sceneDelayMs)),
        bufferingMs: 0,
        resumeLatencyMs: null,
        fallbackUsed,
        finalState: 'PLAYING',
        spotCount: pod.length,
        totalAdSec: pod.reduce((acc, p) => acc + Math.max(8, Math.round(Number(p.duration || 12))), 0) + 5,
      };

      tubePendingNextVideoIdRef.current = nextVideoIdAfterAd;
      setTubePendingNextVideoId(nextVideoIdAfterAd);
      setTubeCornerStep((s) => s + 1);
      setTubeCountdownSec(null);
      setTubeAdBreakKind(kind);
      setTubeAdCurrentCommercial(firstAd);
      setTubeAdPhase('video');
      setTubeAdTotalMs(firstMs + 4800);
      setTubeAdRemainingMs(firstMs + 4800);
      setTubeAdBreakActive(true);

      const adVid = tubeAdVideoRef.current;
      if (adVid) {
        try {
          const safeFirstUrl = upgradeToFastStartUrl(firstAd.videoUrl);
          if (adVid.getAttribute('src') !== safeFirstUrl) {
            adVid.src = safeFirstUrl;
            adVid.load();
          }
          adVid.currentTime = 0;
          adVid.volume = 1;
          adVid.muted = tubeAdMuted;
          adVid.play().catch(() => {
            tubeAutoMutedRef.current = true;
            adVid.muted = true;
            setTubeAdMuted(true);
            adVid.play().catch(() => {});
          });
        } catch {}
      }

      // Pre-buffer Spot #2 in hidden warm video element while Spot #1 plays
      if (pod.length > 1 && pod[1]?.videoUrl && tubeAdNextVideoRef.current) {
        try {
          tubeAdNextVideoRef.current.src = upgradeToFastStartUrl(pod[1].videoUrl);
          tubeAdNextVideoRef.current.load();
        } catch {}
      }
    },
    [
      tubeCommercialPool,
      hubMode,
      smartAdCfg,
      activeYtId,
      activeVimeoId,
      activeVideo?.id,
      tubeAdMuted,
      preloadTubeAdPod,
      sendTubeYtCommand,
    ]
  );

  // When a VL Tube video ends: if the closing VibeLoop advert hasn't played yet, show it first and then auto-advance;
  // otherwise immediately advance to the next video in upNextQueue!
  const handleVideoEnded = useCallback(() => {
    const nextId = upNextQueue[0]?.id || null;
      if (Boolean(activeYtId) && autoplayNext && nextId) {
        setSelectedVideoId(nextId);
        return;
      }
      const knownDur =
        tubeEmbedRealDurRef.current > 1
          ? tubeEmbedRealDurRef.current
          : Number.isFinite(tubeMainVideoRef.current?.duration) && (tubeMainVideoRef.current?.duration || 0) > 1
            ? Number(tubeMainVideoRef.current?.duration)
            : Number(activeVideo?.duration || 0);
      const closingSpots = resolveProgressiveAdCount('closing', null, knownDur);
      if (
        activeVideo?.id &&
        isActiveMovieOrShow &&
        smartAdCfg.subscriptionPlan !== 'premium' &&
        tubeCommercialPool.length > 0 &&
        closingSpots > 0 &&
        tubeClosingAdPlayedIdRef.current !== activeVideo.id
      ) {
        tubeClosingAdPlayedIdRef.current = activeVideo.id;
        void executeTubeAdBreak(
          'midroll',
          Math.max(1, Math.round(knownDur || 30)),
          autoplayNext ? nextId : null,
          0,
          closingSpots
        );
        return;
      }
    if (autoplayNext && nextId) {
      setSelectedVideoId(nextId);
    }
  }, [
    autoplayNext,
    upNextQueue,
    activeVideo?.id,
    activeVideo?.duration,
    isActiveMovieOrShow,
    smartAdCfg.subscriptionPlan,
    tubeCommercialPool.length,
    executeTubeAdBreak,
  ]);

  const handleVideoEndedRef = useRef(handleVideoEnded);
  useEffect(() => {
    handleVideoEndedRef.current = handleVideoEnded;
  }, [handleVideoEnded]);

  useEffect(() => {
    autoplayNextRef.current = autoplayNext;
  }, [autoplayNext]);

  useEffect(() => {
    upNextQueueRef.current = upNextQueue;
  }, [upNextQueue]);

  // Reset watch-time counters & preload state cleanly when switching to a new video
  useEffect(() => {
    tubePreloadSessionRef.current += 1;
    tubeAdBreakActiveRef.current = false;
    tubeAdStateRef.current = 'IDLE';
    tubePreloadedPodRef.current = null;
    tubeActiveBreakDiagRef.current = null;
    tubeCompletedCuesRef.current = new Set();
    tubeClosingAdPlayedIdRef.current = '';
    tubePendingNextVideoIdRef.current = null;
    setTubePendingNextVideoId(null);
    tubeSceneCorsUnsupportedRef.current = false;
    tubeSceneWaitStartMsRef.current = 0;
    tubeLastPlaybackSecRef.current = 0;
    tubeEmbedWatchSecRef.current = 0;
    tubeEmbedElapsedSecRef.current = 0;
    tubeEmbedRealDurRef.current = 0;
    tubeEmbedIsLiveRef.current = false;
    tubeEmbedPausedRef.current = false;
    tubeLastBreakEndedAtMsRef.current = 0;
    tubePendingResumeAtMsRef.current = 0;
    tubeAdBufferingStartMsRef.current = 0;
    tubeAdBufferingTotalMsRef.current = 0;
    tubeImpressionRecordedForSpotRef.current = '';
    tubeBreakCountRef.current = 0;
    tubeServedAdSecRef.current = 0;
    tubeScenePrevLumaRef.current = -1;
    tubeResumeTimeRef.current = 0;
    setTubeMainPaused(false);
    setTubeAdPreloading(false);
    setTubeCountdownSec(null);
    setTubeAdBreakActive(false);
    setTubeAdPhase('video');
  }, [activeVideo?.id]);

  // Guarantee native MP4 video auto-starts immediately on mount & next-video auto-advance (never sits paused on a black 0:00 frame!)
  useEffect(() => {
    if (!activeVideo?.id || activeYtId || activeVimeoId || tubeAdBreakActive || hubMode !== 'watch' || Boolean(activePodcast)) {
      return;
    }
    const kick = () => {
      const vEl = tubeMainVideoRef.current;
      if (!vEl || tubeAdBreakActiveRef.current || !vEl.paused) return;
      vEl.play().catch((err: any) => {
        if (err?.name === 'NotAllowedError') {
          tubeAutoMutedRef.current = true;
          vEl.muted = true;
          setTubeAdMuted(true);
          vEl.play().catch(() => {});
        }
      });
    };
    kick();
    const t = window.setTimeout(kick, 180);
    return () => window.clearTimeout(t);
  }, [activeVideo?.id, activeYtId, activeVimeoId, tubeAdBreakActive, hubMode, activePodcast]);

  // Subscribe to real YouTube IFrame telemetry (`YT.Player` + `infoDelivery` + `onStateChange`) so 5m+ adverts, sound unMute, and auto-advance work cleanly!
  useEffect(() => {
    if (!activeVideo?.id || !activeYtId || hubMode !== 'watch') return;
    let unmuteAttemptsWithoutGesture = 0;
    return attachYouTubeTelemetryListener(
      () => tubeYtIframeRef.current,
      (info) => {
        if (typeof info.isLive === 'boolean') {
          tubeEmbedIsLiveRef.current = info.isLive;
        }
        if (typeof info.errorCode === 'number' && !tubeAdBreakActiveRef.current) {
          const failedId = String(activeVideo.id || '');
          const health = recordYouTubeEmbedFailure(failedId);
          if (!health.throttled) {
            reportUnavailableVideoToServer(failedId);
          }
          const candidatePool = upNextQueueRef.current.filter(
            (v) =>
              v?.id &&
              v.id !== failedId &&
              !isSessionVideoUnavailable(v.id) &&
              (!health.throttled || !extractYouTubeId(v.videoUrl))
          );
          const fallbackNative = health.throttled
            ? playableVideos.find((v) => v?.id && v.id !== failedId && !extractYouTubeId(v.videoUrl))
            : null;
          const fallbackNextId = candidatePool[0]?.id || fallbackNative?.id || upNextQueueRef.current[0]?.id;
          if (fallbackNextId) {
            // Do not force a second back-to-back 0:00 pre-roll when auto-recovering from an unavailable YouTube stream
            tubePreRollPlayedIdRef.current = fallbackNextId;
            setSelectedVideoId(fallbackNextId);
          }
          return;
        }
        if (typeof info.duration === 'number' && info.duration > 1) {
          tubeEmbedRealDurRef.current = info.duration;
        }
        const ytSilent =
          info.muted === true || (typeof info.volume === 'number' && info.volume <= 0);
        if (!tubeAdBreakActiveRef.current && ytSilent && !tubeMutedRef.current) {
          const hasStickyGesture =
            tubeUserInteractedRef.current || Boolean((navigator as any)?.userActivation?.hasBeenActive);
          if (hasStickyGesture) {
            sendYouTubePlayerCommand(tubeYtIframeRef.current, 'unMute');
          } else if (unmuteAttemptsWithoutGesture < 1) {
            unmuteAttemptsWithoutGesture += 1;
            sendYouTubePlayerCommand(tubeYtIframeRef.current, 'unMute');
          } else {
            tubeAutoMutedRef.current = true;
            setTubeAdMuted(true);
          }
        }
        if (typeof info.playerState === 'number') {
          if (tubeAdBreakActiveRef.current) {
            // If YouTube finishes playing while the closing/mid-roll advert break is active, queue next video immediately so finishTubeAdBreak starts it!
            if (info.playerState === 0 && autoplayNextRef.current && upNextQueueRef.current[0]?.id) {
              const nid = upNextQueueRef.current[0].id;
              tubePendingNextVideoIdRef.current = nid;
              setTubePendingNextVideoId(nid);
            }
            return;
          }
          if (info.playerState === 1 || info.playerState === 3) {
            tubeEmbedPausedRef.current = false;
          } else if (info.playerState === 2 || info.playerState === 0) {
            tubeEmbedPausedRef.current = true;
          }
          if (info.playerState === 0) {
            handleVideoEndedRef.current();
          }
        }
        if (typeof info.currentTime === 'number' && !tubeAdBreakActiveRef.current) {
          tubeEmbedWatchSecRef.current = info.currentTime;
        }
      }
    );
  }, [activeVideo?.id, activeYtId, hubMode, Boolean(tubeAdBreakActive && tubeAdBreakKind === 'preroll')]);

  // Keep YouTube iframe strictly paused while a VL Tube spotlight break (or opening Pre-Roll) is active!
  const willRunTubePreRoll = Boolean(
    activeVideo?.id &&
      hubMode === 'watch' &&
      !activePodcast &&
      isActiveMovieOrShow &&
      smartAdCfg.subscriptionPlan !== 'premium' &&
      (Boolean(activeYtId) || smartAdCfg.preRollEnabled) &&
      tubePreRollPlayedIdRef.current !== activeVideo.id &&
      tubeCommercialPool.length > 0
  );

  useEffect(() => {
    if ((!tubeAdBreakActive && !willRunTubePreRoll) || !activeYtId) return;
    sendTubeYtCommand('pauseVideo');
    const hold = window.setInterval(() => {
      sendTubeYtCommand('pauseVideo');
    }, 350);
    return () => window.clearInterval(hold);
  }, [tubeAdBreakActive, willRunTubePreRoll, activeYtId, sendTubeYtCommand]);

  // Pre-Roll Store Spotlight on VL Tube: ALWAYS start YouTube streams (and enabled movies) with a Bazaar/VibeLoop product advert!
  useEffect(() => {
    if (!activeVideo?.id || hubMode !== 'watch' || Boolean(activePodcast)) return;
    if (!isActiveMovieOrShow) return;
    if (smartAdCfg.subscriptionPlan === 'premium') return;
    if (!activeYtId && !smartAdCfg.preRollEnabled) return;
    if (tubePreRollPlayedIdRef.current === activeVideo.id) return;
    if (tubeCommercialPool.length === 0) return;

    tubePreRollPlayedIdRef.current = activeVideo.id;
    void executeTubeAdBreak('preroll', 0, null, 0, 1);
  }, [
    activeVideo?.id,
    activeYtId,
    hubMode,
    activePodcast,
    isActiveMovieOrShow,
    smartAdCfg.subscriptionPlan,
    smartAdCfg.preRollEnabled,
    tubeCommercialPool.length,
    executeTubeAdBreak,
  ]);

  const evaluatePlaybackAdSchedule = useCallback(
    (curPosSec: number, realDurSec: number, isEmbed: boolean) => {
      if (!activeVideo || tubeAdBreakActiveRef.current || hubMode !== 'watch' || Boolean(activePodcast)) return;
      if (!isActiveMovieOrShow || smartAdCfg.subscriptionPlan === 'premium') return;

      const totalDur = Math.max(
        15,
        Number.isFinite(realDurSec) && realDurSec > 15 ? realDurSec : Number(activeVideo.duration || 600)
      );

      const scheduleSec = computeSmartMidRollScheduleSec(totalDur, smartAdCfg, { isYouTube: isEmbed });
      const evalRes = evaluateMidRollCue({
        currentTimeSec: curPosSec,
        durationSec: totalDur,
        scheduleSec,
        completedCues: tubeCompletedCuesRef.current,
        preloadLeadSec: Math.max(10, Number(smartAdCfg.preloadLeadSeconds ?? 30)),
        lastPlaybackSec: tubeLastPlaybackSecRef.current,
        msSinceLastBreak: Date.now() - tubeLastBreakEndedAtMsRef.current,
        seekCatchUpCooldownSec: Math.max(0, Number(smartAdCfg.seekCatchUpCooldownSec ?? 180)),
      });

      tubeLastPlaybackSecRef.current = curPosSec;
      for (const skipped of evalRes.skippedCues) {
        tubeCompletedCuesRef.current.add(skipped);
      }

      if (evalRes.action === 'none' || evalRes.cueSec === null) {
        setTubeCountdownSec(null);
        return;
      }

      if (evalRes.action === 'preload') {
        if (tubeAdStateRef.current === 'IDLE') {
          void preloadTubeAdPod('midroll', evalRes.cueSec).then((prep) => {
            if (prep && evalRes.isCatchUp && !tubeAdBreakActiveRef.current) {
              void executeTubeAdBreak('midroll', evalRes.cueSec!, null, 0);
            }
          });
        } else if (evalRes.isCatchUp && tubeAdStateRef.current === 'READY' && tubePreloadedPodRef.current) {
          void executeTubeAdBreak('midroll', evalRes.cueSec, null, 0);
        }

        if (
          smartAdCfg.preBreakCountdownEnabled &&
          evalRes.secondsUntilCue !== null &&
          evalRes.secondsUntilCue <= 5 &&
          evalRes.secondsUntilCue > 0 &&
          tubePreloadedPodRef.current
        ) {
          setTubeCountdownSec(Math.max(1, Math.ceil(evalRes.secondsUntilCue)));
        } else {
          setTubeCountdownSec(null);
        }
        return;
      }

      // action === 'trigger'
      setTubeCountdownSec(null);
      if (
        smartAdCfg.sceneDetectionEnabled &&
        !isEmbed &&
        !tubeSceneCorsUnsupportedRef.current &&
        !smartAdCfg.preBreakCountdownEnabled
      ) {
        if (tubeSceneWaitStartMsRef.current === 0) {
          tubeSceneWaitStartMsRef.current = performance.now();
        }
        const elapsedSceneMs = performance.now() - tubeSceneWaitStartMsRef.current;
        const maxSceneMs = Math.max(0, Math.min(5000, Number(smartAdCfg.maxSceneDelaySeconds ?? 5) * 1000));
        const sceneRes = detectNaturalSceneTransitionDetailed(tubeMainVideoRef.current, tubeScenePrevLumaRef);
        if (sceneRes === 'cors_unsupported') {
          tubeSceneCorsUnsupportedRef.current = true;
          tubeSceneWaitStartMsRef.current = 0;
          void executeTubeAdBreak('midroll', evalRes.cueSec, null, 0);
          return;
        }
        if (sceneRes === 'cut' || elapsedSceneMs >= maxSceneMs) {
          tubeSceneWaitStartMsRef.current = 0;
          void executeTubeAdBreak('midroll', evalRes.cueSec, null, elapsedSceneMs);
        }
        return;
      }

      tubeSceneWaitStartMsRef.current = 0;
      void executeTubeAdBreak('midroll', evalRes.cueSec, null, 0);
    },
    [activeVideo, hubMode, activePodcast, isActiveMovieOrShow, smartAdCfg, preloadTubeAdPod, executeTubeAdBreak]
  );

  // Playback-Based Cue Watchdog (500ms precision check — uses real video.currentTime, skips paused/buffering!)
  useEffect(() => {
    if (!activeVideo || tubeAdBreakActive || hubMode !== 'watch' || Boolean(activePodcast)) return;
    if (!isActiveMovieOrShow || smartAdCfg.subscriptionPlan === 'premium') return;
    const isEmbed = Boolean(activeYtId || activeVimeoId);

      const watchTimer = window.setInterval(() => {
        if (isEmbed) {
          if (tubeMainPaused || tubeEmbedPausedRef.current) return;
          tubeEmbedWatchSecRef.current += 0.5;
          tubeEmbedElapsedSecRef.current += 0.5;
          // Auto-detect 24/7 DVR live streams (where currentTime starts near the DVR live edge right after mount)
          if (
            !tubeEmbedIsLiveRef.current &&
            tubeEmbedElapsedSecRef.current < 15 &&
            tubeEmbedRealDurRef.current > 3600 &&
            tubeEmbedRealDurRef.current - tubeEmbedWatchSecRef.current < 15
          ) {
            tubeEmbedIsLiveRef.current = true;
          }
          if (tubeEmbedIsLiveRef.current) {
            // On 24/7 Live streams, schedule progressive product adverts against continuous elapsed watch time!
            const liveWindowDur = resolveEffectiveEmbedDurationSec(0, 3600, tubeEmbedElapsedSecRef.current);
            evaluatePlaybackAdSchedule(tubeEmbedElapsedSecRef.current, liveWindowDur, true);
            return;
          }
          const nextId = autoplayNextRef.current ? (upNextQueueRef.current[0]?.id || null) : null;
          // About-to-end VibeLoop Closing Advert on YouTube (only when autoplayNext is off; when autoplayNext is on, the next YouTube video immediately starts with its Opening Store Spotlight!)
          if (
            !nextId &&
            tubeEmbedRealDurRef.current > 10 &&
            tubeClosingAdPlayedIdRef.current !== activeVideo.id &&
            isEnteringClosingAdWindow(tubeEmbedWatchSecRef.current, tubeEmbedRealDurRef.current)
          ) {
            tubeClosingAdPlayedIdRef.current = activeVideo.id;
            const closingSpots = resolveProgressiveAdCount('closing', null, tubeEmbedRealDurRef.current);
            if (closingSpots > 0) {
              void executeTubeAdBreak(
                'midroll',
                Math.max(1, Math.round(tubeEmbedWatchSecRef.current)),
                nextId,
                0,
                closingSpots
              );
              return;
            }
          }
          if (
            tubeEmbedRealDurRef.current > 10 &&
            tubeEmbedWatchSecRef.current >= tubeEmbedRealDurRef.current - 0.25
          ) {
            tubeEmbedPausedRef.current = true;
            handleVideoEndedRef.current();
            return;
          }
          const embedDur = resolveEffectiveEmbedDurationSec(
            tubeEmbedRealDurRef.current,
            Number(activeVideo.duration || 0),
            tubeEmbedWatchSecRef.current
          );
          evaluatePlaybackAdSchedule(tubeEmbedWatchSecRef.current, embedDur, true);
          return;
        }
        const vEl = tubeMainVideoRef.current;
        if (!vEl || vEl.paused || vEl.readyState < 2) return;
        const nextId = autoplayNextRef.current ? (upNextQueueRef.current[0]?.id || null) : null;
        if (
          Number.isFinite(vEl.duration) &&
          vEl.duration > 10 &&
          tubeClosingAdPlayedIdRef.current !== activeVideo.id &&
          isEnteringClosingAdWindow(vEl.currentTime, vEl.duration)
        ) {
          tubeClosingAdPlayedIdRef.current = activeVideo.id;
          const closingSpots = resolveProgressiveAdCount('closing', null, vEl.duration);
          if (closingSpots > 0) {
            void executeTubeAdBreak(
              'midroll',
              Math.max(1, Math.round(vEl.currentTime)),
              nextId,
              0,
              closingSpots
            );
            return;
          }
        }
        evaluatePlaybackAdSchedule(vEl.currentTime, vEl.duration, false);
      }, 500);
    return () => window.clearInterval(watchTimer);
  }, [
    activeVideo,
    tubeAdBreakActive,
    tubeMainPaused,
    hubMode,
    activePodcast,
    isActiveMovieOrShow,
    smartAdCfg,
    activeYtId,
    activeVimeoId,
    evaluatePlaybackAdSchedule,
  ]);

  // Full-Advert + Spoken "VibeLoop & Sphera Bazaar" Tag Playback Sync on VL Tube
  useEffect(() => {
    if (!tubeAdBreakActive) return;

    if (tubeAdPhase === 'outro_tag') {
      const aEl = tubeAdTagAudioRef.current;
      if (aEl && aEl.paused) {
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
          const next = prev - 250;
          if (next <= 0) {
            window.clearInterval(tagTimer);
            finishTubeAdBreak();
            return 0;
          }
          return next;
        });
      }, 250);
      return () => window.clearInterval(tagTimer);
    }

    const ensureTubeAdPlaying = () => {
      const el = tubeAdVideoRef.current;
      if (!el || !tubeAdBreakActiveRef.current || tubeAdPhaseRef.current !== 'video' || el.ended) return;
      if (el.paused) {
        el.volume = 1;
        el.muted = tubeAdMuted;
        el.play().catch(() => {
          tubeAutoMutedRef.current = true;
          el.muted = true;
          setTubeAdMuted(true);
          el.play().catch(() => {});
        });
      }
    };
    ensureTubeAdPlaying();

    const vidTimer = window.setInterval(() => {
      const elNow = tubeAdVideoRef.current;
      if (elNow && elNow.paused && !elNow.ended && elNow.readyState >= 2) {
        ensureTubeAdPlaying();
      }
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
        const next = prev - 250;
        if (next <= 4800) {
          window.clearInterval(vidTimer);
          beginTubeAdOutroTag();
          return 4800;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(vidTimer);
  }, [tubeAdBreakActive, tubeAdPhase, tubeAdMuted, beginTubeAdOutroTag, finishTubeAdBreak]);

  // Freeze-recovery watchdog for BOTH VL Tube full-stage Ad Break player and native MP4 theater player
  useEffect(() => {
    if (tubeAdBreakActive && tubeAdPhase === 'video') {
      return attachVideoFreezeWatchdog(() => tubeAdVideoRef.current, {
        shouldBePlaying: () => Boolean(tubeAdBreakActiveRef.current && tubeAdPhaseRef.current === 'video'),
        onUnrecoverableStall: () => beginTubeAdOutroTag(),
      });
    }
    if (!tubeAdBreakActive && !activeYtId && !activeVimeoId && !tubeMainPaused) {
      return attachVideoFreezeWatchdog(() => tubeMainVideoRef.current, {
        shouldBePlaying: () => !tubeAdBreakActiveRef.current,
      });
    }
  }, [tubeAdBreakActive, tubeAdPhase, activeYtId, activeVimeoId, activeVideo?.id, tubeMainPaused, beginTubeAdOutroTag]);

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
        maxWidth: 1680,
        margin: '0 auto',
        padding: '8px 16px 64px',
        scrollMarginTop: 70,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        color: '#F8FAFC',
      }}
    >
      {/* Streamlined Single-Row VL Tube Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          padding: '7px 12px',
          borderRadius: 12,
          background: '#111626',
          border: '1px solid #222B45',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span
            style={{
              width: 30,
              height: 22,
              borderRadius: 6,
              background: '#EF4444',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              fontWeight: 900,
            }}
          >
            ▶
          </span>
          <span style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF', letterSpacing: -0.2 }}>
            VL Tube
          </span>
          <span style={{ fontSize: 11.5, color: '#64748B', fontWeight: 700 }}>
            · {playableVideos.length} videos
          </span>
        </div>

        {/* Compact Filter Input */}
        <div style={{ flex: 1, minWidth: 130, maxWidth: 220, display: 'flex' }}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter VL Tube…"
            style={{
              flex: 1,
              minWidth: 0,
              padding: '6px 11px',
              borderRadius: 999,
              border: '1px solid #26314E',
              background: '#0B0F1C',
              color: '#F8FAFC',
              fontSize: 11.5,
              outline: 'none',
            }}
          />
        </div>

        {/* Calm Segmented Mode Toggle + Subtle Tools */}
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              padding: 2,
              borderRadius: 999,
              background: '#0B0F1C',
              border: '1px solid #242E49',
            }}
          >
            {[
              { id: 'watch' as const, label: 'Watch' },
              { id: 'music' as const, label: 'Music' },
              { id: 'podcasts' as const, label: `Podcasts (${podcasts.length})` },
              { id: 'curated' as const, label: 'Curated' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setHubMode(m.id)}
                style={{
                  padding: '4px 9px',
                  borderRadius: 999,
                  border: 'none',
                  background: hubMode === m.id ? '#24304E' : 'transparent',
                  color: hubMode === m.id ? '#FFFFFF' : '#94A3B8',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRunGlobal2026Sync}
            disabled={syncingGlobal}
            title="Automatic every-15-minute global sync + click for instant pull of verified YouTube & HD MP4 videos"
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              border: '1px solid rgba(56, 189, 248, 0.35)',
              background: syncingGlobal ? 'rgba(56, 189, 248, 0.22)' : 'rgba(15, 23, 42, 0.9)',
              color: '#7DD3FC',
              fontSize: 11.5,
              fontWeight: 800,
              cursor: syncingGlobal ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <span>{syncingGlobal ? '⟳ Syncing…' : '🌍 Sync · 15m'}</span>
            {globalSyncCount > 0 && !syncingGlobal && (
              <span
                style={{
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: 'rgba(56, 189, 248, 0.16)',
                  color: '#BAE6FD',
                  fontSize: 10.5,
                  fontWeight: 800,
                }}
              >
                {globalSyncCount}
              </span>
            )}
          </button>

          <button
            type="button"
            data-vl-link-yt-channel-btn="true"
            onClick={() => setChannelSyncOpen(true)}
            title="Link your YouTube channel to auto-sync embed-authorized videos & monetize with 10% Bazaar affiliate links"
            style={{
              padding: '5px 11px',
              borderRadius: 999,
              border: '1px solid rgba(56, 189, 248, 0.5)',
              background: 'rgba(56, 189, 248, 0.14)',
              color: '#BAE6FD',
              fontSize: 11.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            🔗 Channel
          </button>

          <button
            type="button"
            onClick={() => setImportOpen((o) => !o)}
            style={{
              padding: '5px 11px',
              borderRadius: 999,
              border: '1px solid #2A3554',
              background: importOpen ? 'rgba(16, 185, 129, 0.2)' : '#171E31',
              color: importOpen ? '#6EE7B7' : '#E2E8F0',
              fontSize: 11.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            + URL
          </button>

          <AdIntervalQuickControl
            cfg={smartAdCfg}
            onNotify={onNotify}
            onOpenFullStudio={() => setShowTubeAdStudio(true)}
          />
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

      {/* Category Chips Row (Clean Scroll Arrows · Zero Bulky Scrollbar) */}
      {hubMode !== 'podcasts' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            aria-label="Scroll categories left"
            onClick={() => tubeCatScrollRef.current?.scrollBy({ left: -280, behavior: 'smooth' })}
            style={{
              width: 26,
              height: 26,
              borderRadius: 13,
              border: '1px solid #26314E',
              background: '#161D30',
              color: '#CBD5E1',
              fontSize: 15,
              fontWeight: 900,
              cursor: 'pointer',
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0,
            }}
          >
            ‹
          </button>
          <div
            ref={tubeCatScrollRef}
            className="vl-no-scrollbar"
            style={{ display: 'flex', gap: 7, overflowX: 'auto', flex: 1, minWidth: 0 }}
          >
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
                    padding: '5px 11px',
                    borderRadius: 9,
                    border: active ? '1px solid #F8FAFC' : '1px solid #26314E',
                    background: active ? '#F8FAFC' : '#161D30',
                    color: active ? '#0B0F1A' : '#E2E8F0',
                    fontSize: 11.5,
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
          <button
            type="button"
            aria-label="Scroll categories right"
            onClick={() => tubeCatScrollRef.current?.scrollBy({ left: 280, behavior: 'smooth' })}
            style={{
              width: 26,
              height: 26,
              borderRadius: 13,
              border: '1px solid #26314E',
              background: '#161D30',
              color: '#CBD5E1',
              fontSize: 15,
              fontWeight: 900,
              cursor: 'pointer',
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0,
            }}
          >
            ›
          </button>
        </div>
      )}

      {/* CURATED CHANNELS MODE (Point #6: User-Curated Playlists That Pay Curators) */}
      {hubMode === 'curated' ? (
        <CuratedChannelsHub
          videos={playableVideos}
          onPlayVideo={(vid) => {
            if (!vid) return;
            setImportedVideos((prev) =>
              prev.some((p) => p.id === vid.id) || playableVideos.some((p) => p.id === vid.id)
                ? prev
                : [vid, ...prev]
            );
            setSelectedVideoId(vid.id);
            setHubMode('watch');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNotify={onNotify}
        />
      ) : hubMode === 'podcasts' ? (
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
                    onClick={() => {
                      setActivePodcast(ep);
                      scrollTubePlayerToTop();
                    }}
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
          {/* YOUTUBE-STYLE MAIN THEATER + FULL-HEIGHT RIGHT PRODUCT ADVERT RAIL + UP NEXT QUEUE */}
          {activeVideo && (() => {
            const showTubeSideAdRail =
              Boolean(activeVideo) &&
              smartAdCfg.subscriptionPlan !== 'premium' &&
              tubeCommercialPool.length > 0;
            return (
            <div
              className="vl-tube-theater-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: showTubeSideAdRail
                  ? 'minmax(0, 1fr) 324px'
                  : theaterWide
                    ? 'minmax(0, 1fr)'
                    : 'repeat(auto-fit, minmax(310px, 1fr))',
                gap: 14,
                alignItems: 'start',
              }}
            >
              {/* Left: Widescreen 16:9 Multi-Source Theater Player */}
              <div style={{ gridColumn: showTubeSideAdRail ? '1' : theaterWide ? '1 / -1' : 'span 2', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  style={{
                    borderRadius: 16,
                    overflow: 'hidden',
                    background: '#000',
                    border: '1px solid #26314E',
                    boxShadow: '0 20px 54px rgba(0, 0, 0, 0.65)',
                  }}
                >
                  {(activeYtId || activeVimeoId) && !tubeAdBreakActive && (
                    <div
                      style={{
                        height: 36,
                        padding: '0 12px',
                        background: 'linear-gradient(90deg, #090D1A 0%, #11182E 100%)',
                        borderBottom: '1px solid #26314E',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      {activeCornerProduct ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            recordSmartAdEvent('click', { cfg: smartAdCfg });
                            handleProductCta(activeCornerProduct);
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '3px 10px 3px 6px',
                            borderRadius: 999,
                            border: '1px solid rgba(52, 211, 153, 0.58)',
                            background: 'rgba(16, 185, 129, 0.16)',
                            color: '#F8FAFC',
                            fontSize: 11.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                            minWidth: 0,
                            maxWidth: '72%',
                          }}
                        >
                          {activeCornerProduct.imageUrl && (
                            <img
                              src={activeCornerProduct.imageUrl}
                              alt=""
                              style={{ width: 20, height: 20, borderRadius: 5, objectFit: 'contain', background: '#FFFFFF', padding: 1, flexShrink: 0 }}
                            />
                          )}
                          <span style={{ color: '#6EE7B7', fontWeight: 900, fontSize: 9.5, flexShrink: 0 }}>
                            {activeCornerCommercial?.isSimilarProductMatch
                              ? '✨ Similar · Buy Ours'
                              : resolveAdPillarBadge(activeCornerProduct)}
                          </span>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {activeCornerProduct.title}
                          </span>
                          <span style={{ color: '#FEF08A', fontWeight: 900, flexShrink: 0 }}>
                            {activeCornerCommercial?.isSimilarProductMatch ? 'Buy Ours · ' : ''}
                            {formatAdPriceLabel(activeCornerProduct)} →
                          </span>
                        </button>
                      ) : (
                        <span />
                      )}
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <button
                          type="button"
                          data-vl-tube-mute-toggle="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            tubeUserInteractedRef.current = true;
                            tubeAutoMutedRef.current = false;
                            const nextMute = !tubeAdMuted;
                            setTubeAdMuted(nextMute);
                            sendTubeYtCommand(nextMute ? 'mute' : 'unMute');
                            if (!nextMute && !tubeAdBreakActive) {
                              sendTubeYtCommand('playVideo');
                            }
                          }}
                          style={{
                            padding: '2px 9px',
                            borderRadius: 999,
                            border: tubeAdMuted ? '1px solid rgba(251, 191, 36, 0.85)' : '1px solid rgba(52, 211, 153, 0.5)',
                            background: tubeAdMuted ? 'rgba(245, 158, 11, 0.24)' : 'rgba(16, 185, 129, 0.16)',
                            color: tubeAdMuted ? '#FEF08A' : '#6EE7B7',
                            fontSize: 10.5,
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          {tubeAdMuted ? '🔇 Tap for Sound' : '🔊 Sound On'}
                        </button>
                        {isActiveMovieOrShow && smartAdCfg.subscriptionPlan !== 'premium' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void executeTubeAdBreak(
                                'midroll',
                                Math.max(1, Math.round(tubeEmbedWatchSecRef.current || 1)),
                                null,
                                0
                              );
                            }}
                            title={`Starts with 1 Bazaar/VibeLoop product spotlight + 1 every ${smartAdCfg.intervalMinutes} minutes — click to preview spotlight now`}
                            style={{
                              padding: '2px 8px',
                              borderRadius: 999,
                              border: '1px solid rgba(251, 191, 36, 0.45)',
                              background: 'rgba(245, 158, 11, 0.14)',
                              color: '#FDE68A',
                              fontSize: 10.5,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            🛍️ {smartAdCfg.intervalMinutes === 5 ? '5m (2) · 10m–1h (3)' : `Every ${smartAdCfg.intervalMinutes === 60 ? '1h' : `${smartAdCfg.intervalMinutes}m`} (3 ads)`}
                          </button>
                        )}
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '2px 9px 2px 5px',
                            borderRadius: 999,
                            background: 'rgba(116, 102, 245, 0.2)',
                            border: '1px solid rgba(116, 102, 245, 0.6)',
                            flexShrink: 0,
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
                    </div>
                  )}
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      aspectRatio: '16 / 9',
                      maxHeight: theaterWide
                        ? 'clamp(340px, calc(100vh - 240px), 580px)'
                        : 'clamp(260px, calc(100vh - 292px), 460px)',
                      background: '#000',
                    }}
                  >
                  {activeYtId ? (
                    !(willRunTubePreRoll || (tubeAdBreakActive && tubeAdBreakKind === 'preroll')) ? (
                    <iframe
                      id={`vl-tube-yt-${activeVideo.id}`}
                      key={`yt-${activeVideo.id}`}
                      ref={tubeYtIframeRef}
                      data-vl-muted={tubeAdMuted ? 'true' : 'false'}
                      src={buildYouTubeEmbedUrl(activeYtId, { autoplay: true })}
                      title={activeVideo.caption || 'VL Tube Video'}
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                      allowFullScreen
                      style={{
                        width: '100%',
                        height: '100%',
                        border: 'none',
                        display: 'block',
                        visibility: tubeAdBreakActive ? 'hidden' : 'visible',
                      }}
                    />
                    ) : null
                  ) : activeVimeoId ? (
                    <iframe
                      key={`vm-${activeVideo.id}`}
                      src={`https://player.vimeo.com/video/${activeVimeoId}?autoplay=1`}
                      title={activeVideo.caption || 'VL Tube Video'}
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                      style={{
                        width: '100%',
                        height: '100%',
                        border: 'none',
                        display: 'block',
                        visibility: tubeAdBreakActive || willRunTubePreRoll ? 'hidden' : 'visible',
                      }}
                    />
                  ) : (
                    <>
                      <video
                        key={activeVideo.id}
                        ref={tubeMainVideoRef}
                        src={upgradeToFastStartUrl(activeVideo.videoUrl)}
                        poster={getCardThumb(activeVideo) || undefined}
                        controls={!tubeAdBreakActive}
                        autoPlay={!tubeAdBreakActive}
                        muted={tubeAdMuted}
                        playsInline
                        onLoadedData={(e) => {
                          const el = e.currentTarget;
                          if (!tubeAdBreakActiveRef.current && el.paused) {
                            el.play().catch((err: any) => {
                              if (err?.name === 'NotAllowedError') {
                                tubeAutoMutedRef.current = true;
                                el.muted = true;
                                setTubeAdMuted(true);
                                el.play().catch(() => {});
                              }
                            });
                          }
                        }}
                        onError={() => {
                          if (upNextQueue[0]?.id) {
                            setSelectedVideoId(upNextQueue[0].id);
                          }
                        }}
                        onPause={() => {
                          if (!tubeAdBreakActiveRef.current) setTubeMainPaused(true);
                        }}
                        onPlay={() => setTubeMainPaused(false)}
                        onPlaying={() => {
                          setTubeMainPaused(false);
                          if (tubePendingResumeAtMsRef.current > 0 && !tubeAdBreakActiveRef.current) {
                            const resumeMs = Math.max(0, Math.round(performance.now() - tubePendingResumeAtMsRef.current));
                            finalizeActiveDiagnostic('RESUME', resumeMs);
                          }
                        }}
                        onTimeUpdate={(e) => {
                          if (tubeAdBreakActiveRef.current) {
                            if (!e.currentTarget.paused) {
                              e.currentTarget.pause();
                            }
                            return;
                          }
                          const el = e.currentTarget;
                          if (
                            isActiveMovieOrShow &&
                            smartAdCfg.subscriptionPlan !== 'premium' &&
                            Number.isFinite(el.duration) &&
                            el.duration > 10 &&
                            tubeClosingAdPlayedIdRef.current !== activeVideo.id &&
                            isEnteringClosingAdWindow(el.currentTime, el.duration)
                          ) {
                            tubeClosingAdPlayedIdRef.current = activeVideo.id;
                            const closingSpots = resolveProgressiveAdCount('closing', null, el.duration);
                            if (closingSpots > 0) {
                              const nextId = autoplayNext ? (upNextQueue[0]?.id || null) : null;
                              void executeTubeAdBreak(
                                'midroll',
                                Math.max(1, Math.round(el.currentTime)),
                                nextId,
                                0,
                                closingSpots
                              );
                              return;
                            }
                          }
                          evaluatePlaybackAdSchedule(el.currentTime, el.duration, false);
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
                          {activeCornerProduct.title} — {formatAdPriceLabel(activeCornerProduct)}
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

                  {/* Dedicated full-height right advert rail renders non-overlapping video product deals beside the theater player */}
                  {!showTubeSideAdRail && !tubeAdBreakActive && !activeYtId && !activeVimeoId && smartAdCfg.subscriptionPlan !== 'premium' && activeCornerCommercial?.videoUrl && activeCornerProduct && (() => {
                    const isEmbedStage = false;
                    const priceLabel = `$${Number(activeCornerProduct.priceUsd || 29.99).toFixed(2)}`;
                    return (
                      <div
                        className="vl-inplayer-corner-ad"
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
                          className="vl-corner-ad-header"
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
                            className="vl-corner-ad-brand"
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
                            className="vl-corner-ad-price"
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
                        <div className="vl-corner-ad-media" style={{ position: 'relative', width: '100%', height: 118, background: '#050814' }}>
                          <video
                            key={`tube-corner-${activeCornerCommercial.id}`}
                            src={upgradeToFastStartUrl(activeCornerCommercial.videoUrl)}
                            poster={activeCornerCommercial.coverUrl || activeCornerProduct.imageUrl || undefined}
                            autoPlay
                            muted
                            loop
                            playsInline
                            preload="auto"
                            onLoadedData={(e) => {
                              e.currentTarget.muted = true;
                              e.currentTarget.play().catch(() => {});
                            }}
                            onCanPlay={(e) => {
                              e.currentTarget.muted = true;
                              e.currentTarget.play().catch(() => {});
                            }}
                            onPause={(e) => {
                              if (!document.hidden && !e.currentTarget.ended) {
                                e.currentTarget.play().catch(() => {});
                              }
                            }}
                            onError={() => setTubeCornerStep((s) => s + 1)}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', background: '#050814' }}
                          />
                          {activeCornerProduct.imageUrl && (
                            <img
                              className="vl-corner-ad-cutout"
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
                        <div className="vl-corner-ad-copy" style={{ padding: '9px 11px 10px', background: '#080D1A', display: 'flex', flexDirection: 'column', gap: 6 }}>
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

                  {/* Optional 5-Second Pre-Break Countdown Notice (only when enabled & ad is already READY) */}
                  {!tubeAdBreakActive &&
                    tubeCountdownSec !== null &&
                    smartAdCfg.subscriptionPlan !== 'premium' &&
                    smartAdCfg.preBreakCountdownEnabled && (
                      <div
                        data-vl-tube-ad-countdown="true"
                        style={{
                          position: 'absolute',
                          left: 14,
                          bottom: 58,
                          zIndex: 28,
                          padding: '6px 13px',
                          borderRadius: 999,
                          background: 'rgba(8, 12, 24, 0.90)',
                          border: '1px solid rgba(251, 191, 36, 0.65)',
                          color: '#FEF3C7',
                          fontSize: 12,
                          fontWeight: 800,
                          pointerEvents: 'none',
                          backdropFilter: 'blur(8px)',
                        }}
                      >
                        Advertisement begins in {tubeCountdownSec}s
                      </div>
                    )}

                  {/* Hidden warm buffer for Spot #2+ in multi-ad pods */}
                  <video
                    ref={tubeAdNextVideoRef}
                    muted
                    playsInline
                    preload="metadata"
                    style={{ display: 'none' }}
                  />

                  {/* Persistent Outro Audio Element (never cold-mounted mid-break) */}
                  <audio
                    ref={tubeAdTagAudioRef}
                    src={VIBELOOP_SPHERA_TAG_AUDIO_URL}
                    preload="metadata"
                    muted={tubeAdMuted}
                    onEnded={() => {
                      if (tubeAdBreakActiveRef.current && tubeAdPhaseRef.current === 'outro_tag') {
                        finishTubeAdBreak();
                      }
                    }}
                    onError={() => {
                      if (tubeAdBreakActiveRef.current && tubeAdPhaseRef.current === 'outro_tag') {
                        finishTubeAdBreak();
                      }
                    }}
                  />

                  {/* ── FULL-STAGE UNSKIPPABLE VL TUBE PRODUCT ADVERT BREAK OVERLAY (Persistently Mounted Warm Ad Player!) ── */}
                  {(() => {
                    const adClip = tubeAdCurrentCommercial || activeCornerCommercial;
                    const effTotal = Math.max(TUBE_AD_MIN_MS, tubeAdTotalMs);
                    const secsLeft = Math.max(1, Math.ceil(tubeAdRemainingMs / 1000));
                    const adPct = Math.min(100, Math.max(0, ((effTotal - tubeAdRemainingMs) / effTotal) * 100));
                    const isOverlayVisible = Boolean(tubeAdBreakActive && adClip && activeTvAdProduct);
                    return (
                      <div
                        data-vl-tube-midroll-break={isOverlayVisible ? 'true' : undefined}
                        aria-hidden={!isOverlayVisible}
                        onClick={(e) => {
                          if (!isOverlayVisible || !activeTvAdProduct) return;
                          e.stopPropagation();
                          handleProductCta(activeTvAdProduct);
                        }}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: '#050814',
                          zIndex: isOverlayVisible ? 35 : -1,
                          opacity: isOverlayVisible ? 1 : 0,
                          pointerEvents: isOverlayVisible ? 'auto' : 'none',
                          cursor: isOverlayVisible ? 'pointer' : 'default',
                        }}
                      >
                        <video
                          ref={tubeAdVideoRef}
                          poster={adClip?.coverUrl || activeTvAdProduct?.imageUrl || undefined}
                          autoPlay
                          playsInline
                          loop={false}
                          muted={!isOverlayVisible || tubeAdMuted}
                          preload="auto"
                          onLoadedData={(e) => {
                            if (!tubeAdBreakActiveRef.current || tubeAdPhaseRef.current !== 'video') return;
                            const v = e.currentTarget;
                            if (v.paused && !v.ended) {
                              v.play().catch(() => {
                                tubeAutoMutedRef.current = true;
                                v.muted = true;
                                setTubeAdMuted(true);
                                v.play().catch(() => {});
                              });
                            }
                          }}
                          onCanPlay={(e) => {
                            if (!tubeAdBreakActiveRef.current || tubeAdPhaseRef.current !== 'video') return;
                            const v = e.currentTarget;
                            if (v.paused && !v.ended) {
                              v.play().catch(() => {
                                tubeAutoMutedRef.current = true;
                                v.muted = true;
                                setTubeAdMuted(true);
                                v.play().catch(() => {});
                              });
                            }
                          }}
                          onLoadedMetadata={(e) => {
                            if (!tubeAdBreakActiveRef.current) return;
                            const v = e.currentTarget;
                            if (Number.isFinite(v.duration) && v.duration > 0.5) {
                              const fullMs = Math.max(TUBE_AD_MIN_MS, Math.round(v.duration * 1000));
                              setTubeAdTotalMs(fullMs + 4800);
                              setTubeAdRemainingMs(fullMs + 4800);
                            }
                          }}
                          onWaiting={() => {
                            if (
                              tubeAdBreakActiveRef.current &&
                              tubeAdPhaseRef.current === 'video' &&
                              tubeAdBufferingStartMsRef.current === 0
                            ) {
                              tubeAdBufferingStartMsRef.current = performance.now();
                            }
                          }}
                          onPlaying={() => {
                            if (!tubeAdBreakActiveRef.current || tubeAdPhaseRef.current !== 'video') return;
                            if (tubeAdBufferingStartMsRef.current > 0) {
                              tubeAdBufferingTotalMsRef.current += performance.now() - tubeAdBufferingStartMsRef.current;
                              tubeAdBufferingStartMsRef.current = 0;
                            }
                            if (tubeActiveBreakDiagRef.current && tubeActiveBreakDiagRef.current.startupLatencyMs === null) {
                              tubeActiveBreakDiagRef.current.startupLatencyMs = Math.max(
                                0,
                                Math.round(performance.now() - tubeAdTriggerAtMsRef.current)
                              );
                              tubeActiveBreakDiagRef.current.adStartTimestamp = new Date().toISOString();
                            }
                            const spotId = String(tubeAdPodQueueRef.current[tubeAdPodIndexRef.current]?.id || adClip?.id || '');
                            if (spotId && tubeImpressionRecordedForSpotRef.current !== spotId) {
                              tubeImpressionRecordedForSpotRef.current = spotId;
                              recordSmartAdEvent('impression', { kind: tubeAdBreakKind, cfg: smartAdCfg });
                              pushRecentAdHistory([spotId]);
                            }
                          }}
                          onTimeUpdate={(e) => {
                            if (!tubeAdBreakActiveRef.current || tubeAdPhaseRef.current !== 'video') return;
                            const v = e.currentTarget;
                            if (Number.isFinite(v.duration) && v.duration > 0.5) {
                              const fullMs = Math.max(TUBE_AD_MIN_MS, Math.round(v.duration * 1000));
                              const curMs = Math.round(v.currentTime * 1000);
                              setTubeAdTotalMs(fullMs + 4800);
                              setTubeAdRemainingMs(Math.max(4800, fullMs - curMs + 4800));
                            }
                          }}
                          onEnded={() => {
                            if (tubeAdBreakActiveRef.current && tubeAdPhaseRef.current === 'video') {
                              beginTubeAdOutroTag();
                            }
                          }}
                          onError={() => {
                            if (tubeAdBreakActiveRef.current && tubeAdPhaseRef.current === 'video') {
                              beginTubeAdOutroTag();
                            }
                          }}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            background: '#050814',
                            display: tubeAdPhase === 'outro_tag' || !adClip?.videoUrl ? 'none' : 'block',
                          }}
                        />

                        {isOverlayVisible && tubeAdPhase === 'video' && adClip && !adClip.videoUrl && (
                          <VibeLoopStageShowcaseSpot
                            key={`tube-showcase-${adClip.id}-${tubeAdPodIndexRef.current}`}
                            adClip={adClip}
                            muted={!isOverlayVisible || tubeAdMuted}
                            active={isOverlayVisible && tubeAdPhase === 'video'}
                            onTimeTick={(elapsedMs, totalBodyMs) => {
                              setTubeAdTotalMs(totalBodyMs + 4800);
                              setTubeAdRemainingMs(Math.max(4800, totalBodyMs - elapsedMs + 4800));
                            }}
                            onEnded={() => {
                              if (tubeAdBreakActiveRef.current && tubeAdPhaseRef.current === 'video') {
                                beginTubeAdOutroTag();
                              }
                            }}
                          />
                        )}

                        {isOverlayVisible && tubeAdPhase === 'outro_tag' && activeTvAdProduct && (
                          <VibeLoopThreeProductOutroGrid
                            podItems={tubeAdPodQueueRef.current}
                            fallbackProduct={activeTvAdProduct}
                            supplementalPool={tubeCommercialPool}
                            contextText={`${activeVideo?.caption || ''} ${(activeVideo?.hashtags || []).join(' ')}`}
                            stepOffset={tubeCornerStep}
                            onSelectProduct={(prod) => handleProductCta(prod)}
                          />
                        )}

                        {isOverlayVisible && activeTvAdProduct && (
                          <>
                            {/* Top Broadcast Ad Status Strip (Unskippable — No Skip Button!) */}
                            <div
                              className="vl-ad-break-top vl-ad-break-top-abs"
                              style={{
                                position: 'absolute',
                                top: 10,
                                left: 12,
                                right: 12,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 8,
                                flexWrap: 'nowrap',
                              }}
                            >
                              <div
                                className="vl-ad-break-pill"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 7,
                                  padding: '5px 11px',
                                  borderRadius: 999,
                                  background: 'rgba(10, 14, 26, 0.86)',
                                  border: '1px solid rgba(251, 191, 36, 0.72)',
                                  backdropFilter: 'blur(8px)',
                                  minWidth: 0,
                                  overflow: 'hidden',
                                }}
                              >
                                <span
                                  style={{
                                    padding: '2px 7px',
                                    borderRadius: 999,
                                    background: (adClip as any)?.isSimilarProductMatch ? '#10B981' : '#F59E0B',
                                    color: (adClip as any)?.isSimilarProductMatch ? '#022C22' : '#090D16',
                                    fontSize: 10,
                                    fontWeight: 900,
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  <span className="vl-ad-break-verbose">
                                    {(adClip as any)?.isSimilarProductMatch ? 'SIMILAR · BUY OURS · ' : 'SPONSORED · '}
                                  </span>
                                  {tubeAdPhase === 'outro_tag'
                                    ? `${Math.max(1, tubeAdPodQueueRef.current.length)} DEALS`
                                    : `AD ${Math.min(Math.max(1, tubeAdPodQueueRef.current.length), tubeAdPodIndexRef.current + 1)}/${Math.max(1, tubeAdPodQueueRef.current.length)}`}
                                </span>
                                <span style={{ fontSize: 11.5, fontWeight: 800, color: '#FEF3C7', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  <span className="vl-ad-break-verbose">
                                    {(adClip as any)?.isSimilarProductMatch
                                      ? `${(adClip as any)?.buyOursPitch || 'Similar item available — Buy Ours on Sphera Bazaar'} · `
                                      : `Get it on VibeLoop & Sphera Bazaar · ${tubePendingNextVideoId ? 'Next video' : 'Movie'} continues in `}
                                    {(adClip as any)?.isSimilarProductMatch ? `${tubePendingNextVideoId ? 'Next' : 'Video'} in ` : ''}
                                  </span>
                                  {secsLeft}s
                                </span>
                              </div>

                              <button
                                type="button"
                                className="vl-ad-sound-btn"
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
                                  padding: '5px 11px',
                                  borderRadius: 999,
                                  border: tubeAdMuted ? '1.5px solid #FBBF24' : '1px solid rgba(255,255,255,0.28)',
                                  background: tubeAdMuted ? '#F59E0B' : 'rgba(10, 14, 26, 0.82)',
                                  color: tubeAdMuted ? '#090D16' : '#F8FAFC',
                                  fontSize: 11.5,
                                  fontWeight: 900,
                                  cursor: 'pointer',
                                  whiteSpace: 'nowrap',
                                  flexShrink: 0,
                                }}
                              >
                                {tubeAdMuted ? '🔇' : '🔊'}
                                <span className="vl-ad-sound-label">{tubeAdMuted ? ' Tap for Sound' : ' Sound On'}</span>
                              </button>
                            </div>

                            {/* Lower-Third VibeLoop & Sphera Bazaar CTA Banner (Shown only during video phase so outro slate never duplicates text!) */}
                            {tubeAdPhase === 'video' && (
                            <div
                              className="vl-ad-break-bottom vl-ad-break-bottom-abs"
                              style={{
                                position: 'absolute',
                                left: 12,
                                right: 12,
                                bottom: 12,
                                padding: '9px 13px',
                                borderRadius: 14,
                                background: 'rgba(8, 12, 24, 0.90)',
                                border: '1px solid rgba(52, 211, 153, 0.62)',
                                backdropFilter: 'blur(10px)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 10,
                                flexWrap: 'nowrap',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
                                {activeTvAdProduct.imageUrl && (
                                  <img
                                    className="vl-ad-break-thumb"
                                    src={activeTvAdProduct.imageUrl}
                                    alt={activeTvAdProduct.title}
                                    style={{
                                      width: 40,
                                      height: 40,
                                      borderRadius: 9,
                                      objectFit: 'contain',
                                      background: '#FFFFFF',
                                      padding: 2,
                                      flexShrink: 0,
                                    }}
                                  />
                                )}
                                <div style={{ minWidth: 0 }}>
                                  <div className="vl-ad-break-subtext" style={{ fontSize: 10, fontWeight: 800, color: '#6EE7B7', letterSpacing: '0.04em' }}>
                                    {(adClip as any)?.isSimilarProductMatch
                                      ? `✨ SIMILAR TO THIS VIDEO · BUY OURS (${resolveAdPillarBadge(activeTvAdProduct)})`
                                      : resolveAdPillarBadge(activeTvAdProduct)}
                                  </div>
                                  <div className="vl-ad-break-title" style={{ fontSize: 13, fontWeight: 800, color: '#FFFFFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {activeTvAdProduct.title}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                className="vl-ad-break-cta"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleProductCta(activeTvAdProduct);
                                }}
                                style={{
                                  padding: '8px 15px',
                                  borderRadius: 999,
                                  border: 'none',
                                  background: 'linear-gradient(135deg, #10B981, #059669)',
                                  color: '#042F2E',
                                  fontSize: 12,
                                  fontWeight: 900,
                                  cursor: 'pointer',
                                  whiteSpace: 'nowrap',
                                  flexShrink: 0,
                                }}
                              >
                                ⚡ <span className="vl-ad-break-verbose">{(adClip as any)?.isSimilarProductMatch ? 'Buy Ours · ' : `${formatAdCtaLabel(activeTvAdProduct).replace(/\s*→$/, '')} · `}</span>{formatAdPriceLabel(activeTvAdProduct)} →
                              </button>
                            </div>
                            )}

                            {/* Ad Progress Bar */}
                            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 5, background: 'rgba(255,255,255,0.18)' }}>
                              <div style={{ width: `${adPct}%`, height: '100%', background: 'linear-gradient(90deg, #F59E0B, #FBBF24)', transition: 'width 0.1s linear' }} />
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })()}
                  </div>
                </div>

                {/* Video Title & Theater Toggle (Clean 1-Line Truncation — Full Title Inside About Drawer) */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, flex: 1 }}>
                    <h2
                      title={activeVideo.caption || ''}
                      style={{
                        margin: 0,
                        fontSize: 15.5,
                        fontWeight: 900,
                        color: '#FFFFFF',
                        lineHeight: 1.25,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {(/^(vid-omni-|vid-kling-)/.test(String(activeVideo?.id || ''))
                        ? activeLinkedProd?.title || activeVideo.caption?.split(' #')[0]
                        : activeVideo.caption?.split(' #')[0] || activeLinkedProd?.title) ||
                        'VibeLoop Featured Broadcast'}
                    </h2>
                    {activeYtId && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>
                          YouTube Embed · Ads:{' '}
                          {smartAdCfg.subscriptionPlan === 'premium'
                            ? 'Off'
                            : smartAdCfg.intervalMinutes === 5
                              ? '5m (2) · 10m–1h (3)'
                              : `Every ${smartAdCfg.intervalMinutes === 60 ? '1h' : `${smartAdCfg.intervalMinutes}m`} (3)`}
                        </span>
                        <a
                          href={`https://www.youtube.com/watch?v=${encodeURIComponent(activeYtId)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontSize: 11,
                            color: '#6EE7B7',
                            fontWeight: 800,
                            textDecoration: 'none',
                          }}
                        >
                          YouTube ↗
                        </a>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {upNextQueue.length > 0 && !tubeAdBreakActive && (
                      <button
                        type="button"
                        onClick={() => selectVideoAndScroll(upNextQueue[0].id)}
                        title="Advance to next video in queue"
                        style={{
                          padding: '5px 10px',
                          borderRadius: 8,
                          border: '1px solid rgba(52, 211, 153, 0.5)',
                          background: 'rgba(16, 185, 129, 0.14)',
                          color: '#6EE7B7',
                          fontSize: 11,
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
                        padding: '5px 10px',
                        borderRadius: 8,
                        border: '1px solid #334155',
                        background: '#161D30',
                        color: '#CBD5E1',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {theaterWide ? '◧ Split' : '⬜ Wide'}
                    </button>
                  </div>
                </div>

                {/* Channel Bar + Single-Row Uncluttered Action Pills */}
                <div
                  className="vl-no-scrollbar"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'nowrap',
                    overflowX: 'auto',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <div
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        background: 'linear-gradient(135deg, #6366F1, #10B981)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: 12,
                        color: '#FFFFFF',
                        flexShrink: 0,
                      }}
                    >
                      {activeCreator.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 900, color: '#FFFFFF', whiteSpace: 'nowrap' }}>
                        @{activeCreator} <span style={{ color: '#38BDF8', fontSize: 10 }}>✓</span>
                      </div>
                      <div style={{ fontSize: 9.5, color: '#94A3B8', whiteSpace: 'nowrap' }}>
                        {formatCompactCount(Number(activeVideo.viewsCount || 12400))} views ·{' '}
                        {formatDurationBadge(activeVideo.duration)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSubscribe(activeCreator)}
                      style={{
                        marginLeft: 1,
                        padding: '4px 9px',
                        borderRadius: 999,
                        border: isSubscribed ? '1px solid #334155' : 'none',
                        background: isSubscribed ? '#1E293B' : '#FFFFFF',
                        color: isSubscribed ? '#E2E8F0' : '#0B0F1A',
                        fontSize: 10.5,
                        fontWeight: 900,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isSubscribed ? '✓ Subscribed' : 'Subscribe'}
                    </button>
                  </div>

                  {/* Sleek Compact Action Pills (Guaranteed Single Line — Zero Crowding!) */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'nowrap', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => toggleLike(activeVideo.id)}
                      style={{
                        padding: '4px 7px',
                        borderRadius: 999,
                        border: isLiked ? '1px solid #38BDF8' : '1px solid #2A3554',
                        background: isLiked ? 'rgba(56, 189, 248, 0.18)' : '#171E31',
                        color: isLiked ? '#7DD3FC' : '#F8FAFC',
                        fontSize: 10.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      👍 {formatCompactCount(Number(activeVideo.likesCount || 0) + (isLiked ? 1 : 0))}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWatchLater(activeVideo.id)}
                      title="Save to Watch Later"
                      style={{
                        padding: '4px 7px',
                        borderRadius: 999,
                        border: isSaved ? '1px solid #F59E0B' : '1px solid #2A3554',
                        background: isSaved ? 'rgba(245, 158, 11, 0.18)' : '#171E31',
                        color: isSaved ? '#FCD34D' : '#F8FAFC',
                        fontSize: 10.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isSaved ? '✓ Saved' : '🔖 Save'}
                    </button>
                    <button
                      type="button"
                      data-vl-tube-watchparty-btn="true"
                      title="Watch together in a live synced Watch Party"
                      onClick={() => {
                        try {
                          const code = `YT-${Math.floor(1000 + Math.random() * 9000)}`;
                          sessionStorage.setItem(
                            'vl_watch_party_staged_video_v1',
                            JSON.stringify({
                              ...activeVideo,
                              roomCode: code,
                            })
                          );
                        } catch {}
                        onNotify('🎉 Launching synchronized Watch Party for this video!');
                        onSelectView('watch_party');
                      }}
                      style={{
                        padding: '4px 7px',
                        borderRadius: 999,
                        border: '1px solid rgba(52, 211, 153, 0.5)',
                        background: 'rgba(16, 185, 129, 0.14)',
                        color: '#6EE7B7',
                        fontSize: 10.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      🎉 Party
                    </button>
                    <button
                      type="button"
                      data-vl-tube-remix-btn="true"
                      title="Create an AI Remix / Reaction in VibeLoop Studio"
                      onClick={() => {
                        stageVideoForAiRemix(activeVideo);
                        onNotify('✨ Loaded video into VibeLoop AI Creator Studio — customize & produce your remix!');
                        onSelectView('ai_studio');
                      }}
                      style={{
                        padding: '4px 7px',
                        borderRadius: 999,
                        border: '1px solid rgba(129, 140, 248, 0.6)',
                        background: 'rgba(99, 102, 241, 0.2)',
                        color: '#E0E7FF',
                        fontSize: 10.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ✨ Remix
                    </button>
                    <button
                      type="button"
                      title="Copy shareable VL Tube video link"
                      onClick={() => {
                        const shareUrl = `${window.location.origin}/v/${encodeURIComponent(activeVideo.id)}`;
                        navigator.clipboard?.writeText(shareUrl).catch(() => {});
                        onNotify('🔗 Copied shareable VL Tube video link!');
                      }}
                      style={{
                        padding: '4px 7px',
                        borderRadius: 999,
                        border: '1px solid #2A3554',
                        background: '#171E31',
                        color: '#F8FAFC',
                        fontSize: 10.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ↗
                    </button>
                    {activeLinkedProd && (
                      <button
                        type="button"
                        onClick={() => handleProductCta(activeLinkedProd)}
                        style={{
                          padding: '4px 9px',
                          borderRadius: 999,
                          border: 'none',
                          background:
                            activeLinkedProd.brand === 'BAZAAR EAT'
                              ? 'linear-gradient(90deg, #F97316, #EA580C)'
                              : 'linear-gradient(90deg, #10B981, #059669)',
                          color: activeLinkedProd.brand === 'BAZAAR EAT' ? '#FFFFFF' : '#042F2E',
                          fontSize: 10.5,
                          fontWeight: 900,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {activeLinkedProd.brand === 'BAZAAR EAT'
                          ? `🍽️ $${Number(activeLinkedProd.priceUsd || 0).toFixed(2)}`
                          : `⚡ Buy $${Number(activeLinkedProd.priceUsd || 0).toFixed(2)}`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Clean Single-Row Interactive Dock (About · AI Guide · Notes · Shop Pins · Poll & Trivia · Coins) — Collapsed by default for zero clutter! */}
                <VibeLoopTubeInteractiveDock
                  video={activeVideo}
                  products={attachableProducts}
                  isPlaying={!tubeMainPaused && !tubeAdBreakActive}
                  getCurrentPlaybackSec={() =>
                    activeYtId
                      ? Number(tubeEmbedElapsedSecRef.current || 0)
                      : Number(tubeMainVideoRef.current?.currentTime || 0)
                  }
                  onSeekTo={(sec) => {
                    const safeSec = Math.max(0, Math.round(sec));
                    if (activeYtId && tubeYtIframeRef.current) {
                      sendYouTubePlayerCommand(tubeYtIframeRef.current, 'seekTo', [safeSec, true]);
                      tubeEmbedElapsedSecRef.current = safeSec;
                    } else if (tubeMainVideoRef.current) {
                      try {
                        tubeMainVideoRef.current.currentTime = safeSec;
                        if (tubeMainVideoRef.current.paused) {
                          tubeMainVideoRef.current.play().catch(() => {});
                        }
                      } catch {}
                    }
                  }}
                  onOpenProduct={(prod) => handleProductCta(prod)}
                  onLaunchAiReaction={() => onSelectView('ai_studio')}
                  onLaunchWatchParty={() => {
                    try {
                      const code = `YT-${Math.floor(1000 + Math.random() * 9000)}`;
                      sessionStorage.setItem(
                        'vl_watch_party_staged_video_v1',
                        JSON.stringify({ ...activeVideo, roomCode: code })
                      );
                    } catch {}
                    onSelectView('watch_party');
                  }}
                  onGoToMarket={() => onSelectView('market')}
                  onNotify={onNotify}
                />
              </div>

              {/* Full-Height Right Advert Rail beside VL Tube Theater Player (Zero Video Overlap) */}
              {showTubeSideAdRail && (() => {
                const sideAds = pickBalancedContextualAdTrio({
                  pool: tubeCommercialPool,
                  contextText: `${activeVideo?.caption || ''} ${(activeVideo?.hashtags || []).join(' ')}`,
                  stepOffset: tubeCornerStep,
                  excludeIds: [String(activeVideo?.id || '')],
                });
                if (sideAds.length === 0) return null;
                return (
                  <VibeLoopSideAdRail
                    ads={sideAds}
                    isPlaying={true}
                    width={324}
                    stickyTop={68}
                    dataAttrName="data-vl-tube-yt-side-ad-rail"
                    onNextBatch={() => setTubeCornerStep((s) => s + 3)}
                    onSelectAd={(adItem) => {
                      const lp = adItem.linkedProduct;
                      if (!lp?.title) return;
                      recordSmartAdEvent('click', { cfg: smartAdCfg });
                      handleProductCta(lp);
                    }}
                  />
                );
              })()}

              {/* Right: Up Next Autoplay Queue */}
              <div
                style={{
                  gridColumn: showTubeSideAdRail ? '1 / -1' : undefined,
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
                          {(/^(vid-omni-|vid-kling-)/.test(String(item?.id || ''))
                            ? lp?.title || item.caption?.split(' #')[0]
                            : item.caption?.split(' #')[0] || lp?.title) || 'VibeLoop Video'}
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
            );
          })()}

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
                        {(/^(vid-omni-|vid-kling-)/.test(String(v?.id || ''))
                          ? lp?.title || v.caption?.split(' #')[0]
                          : v.caption?.split(' #')[0] || lp?.title) || 'VibeLoop Video'}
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
                          onClick={() => {
                            stageVideoForAiRemix(v);
                            onNotify('✨ Loaded into AI Creator Studio for remixing!');
                            onSelectView('ai_studio');
                          }}
                          title="Remix this video in AI Creator Studio"
                          style={{
                            padding: '6px 9px',
                            borderRadius: 8,
                            border: '1px solid rgba(129, 140, 248, 0.5)',
                            background: 'rgba(99, 102, 241, 0.16)',
                            color: '#C7D2FE',
                            fontSize: 11.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          ✨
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
      {/* Win #2: Creator "Link Your YouTube Channel" Modal */}
      <YouTubeChannelSyncModal
        open={channelSyncOpen}
        onClose={() => setChannelSyncOpen(false)}
        marketProducts={attachableProducts}
        onChannelSynced={(syncedVids) => {
          if (Array.isArray(syncedVids) && syncedVids.length > 0) {
            setImportedVideos((prev) => {
              const seen = new Set(syncedVids.map((v: any) => v.id));
              return [...syncedVids, ...prev.filter((p) => !seen.has(p.id))];
            });
            setSelectedVideoId(syncedVids[0].id);
            setHubMode('watch');
          }
        }}
        onNotify={onNotify}
      />
    </div>
  );
}
