'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { VlViewMode } from './VibeLoopWorkspace';
import { OMNI_WAVE2_VIDEOS } from '@/lib/omni-wave2-videos';
import { OMNI_WAVE3_VIDEOS } from '@/lib/omni-wave3-videos';
import {
  attachYouTubeTelemetryListener,
  buildYouTubeEmbedUrl,
  computeSmartMidRollScheduleSec,
  DEFAULT_SMART_AD_CONFIG,
  evaluateMidRollCue,
  isEnteringClosingAdWindow,
  isSessionVideoUnavailable,
  isYouTubeEmbedTemporarilyThrottled,
  loadSmartAdConfig,
  recordSmartAdEvent,
  recordYouTubeEmbedFailure,
  reportUnavailableVideoToServer,
  resolveEffectiveEmbedDurationSec,
  resolveProgressiveAdCount,
  selectDynamicAdPod,
  sendYouTubePlayerCommand,
  type SmartAdConfig,
} from '@/lib/smart-ad-engine';
import { AdIntervalQuickControl, SmartAdEngineConsole } from './SmartAdEngineConsole';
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
import {
  classifyVideoRegionBucket,
  declusterVideoRegionsAndCreators,
} from '@/lib/tab-video-diversity';
import { upgradeToFastStartUrl } from '@/lib/faststart-video-upgrades';
import { attachVideoFreezeWatchdog } from '@/lib/video-playback-resilience';
import { awardVibeLoopCoins } from '@/lib/vibeloop-coins-engine';
import { VibeLoopCoinsAndTriviaBar } from './VibeLoopCoinsAndTriviaBar';

const VIBELOOP_SPHERA_TAG_AUDIO_URL =
  'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-organic-v1/vibeloop_sphera_bazaar_tag_v1.mp3';
const PARTY_AD_MIN_MS = 5000;

const FALLBACK_CINEMA_POSTER =
  'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80';

const FEATURED_PARTY_ROOMS = [
  {
    code: 'CINEMA-NIGHT',
    label: '🎬 2026 Global Blockbuster Cinema',
    theme: 'cinema' as const,
    preferredIds: ['vid-gmov-holly-01', 'vid-gmov-afro-01', 'vid-gmov-india-01', 'vid-gmov-asia-01', 'vid-movie-01'],
  },
  {
    code: 'NOLLY-PARTY',
    label: '🌍 Nollywood & Africa Full Movies',
    theme: 'cinema' as const,
    preferredIds: ['vid-gmov-afro-01', 'vid-gmov-afro-02', 'vid-gmov-afro-04', 'vid-gmov-afro-08', 'vid-gmov-afro-11'],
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
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return m ? m[1] : null;
}

function matchesRoomTheme(v: any, roomCode: string): boolean {
  const id = String(v?.id || '');
  const hay = `${v?.caption || ''} ${(v?.hashtags || []).join(' ')} ${v?.linkedProduct?.title || ''} ${v?.linkedProduct?.brand || ''} ${v?.linkedProduct?.category || ''}`.toLowerCase();

  if (roomCode === 'NOLLY-PARTY') {
    return (
      id.startsWith('vid-gmov-afro-') ||
      /nollywood|bimbo ademoye|ruth kadiri|omoni oboli|maurice sam|uche nancy|#nollywood/.test(hay)
    );
  }

  if (roomCode === 'CINEMA-NIGHT' || roomCode.startsWith('PARTY-')) {
    return (
      id.startsWith('vid-gmov-') ||
      id.startsWith('vid-gsync-') ||
      id.startsWith('vid-ytshop-') ||
      id.startsWith('vid-allwalks-') ||
      id.startsWith('vid-native2020s-') ||
      id.startsWith('vid-2020s-') ||
      id.startsWith('vid-movie-') ||
      id.startsWith('vid-cinema-') ||
      hay.includes('#fullmovie') ||
      hay.includes('#2026cinema') ||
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
  // Compute a deterministic room-specific offset so every Watch Party room & tab opens on its own distinct movie!
  let roomHash = 2166136261;
  const key = `wp-room-starter::${roomCode}`;
  for (let i = 0; i < key.length; i++) {
    roomHash ^= key.charCodeAt(i);
    roomHash = Math.imul(roomHash, 16777619);
  }
  const offsetSeed = roomHash >>> 0;

  if (roomCode === 'NOLLY-PARTY') {
    const nolly = list.filter((v) => matchesRoomTheme(v, roomCode));
    return nolly.length > 0 ? nolly[offsetSeed % nolly.length] : list[0];
  }

  const currentGlobal = declusterVideoRegionsAndCreators(
    list.filter(
      (v) =>
        matchesRoomTheme(v, roomCode) &&
        (String(v?.id || '').startsWith('vid-gmov-') || String(v?.id || '').startsWith('vid-gsync-'))
    )
  );
  // Prefer mainstream global cinema, Nollywood, concerts & open cinema for default Watch Party rooms (never unsolicited niche dubs)
  const mainstreamLeads = currentGlobal.filter((v) => {
    const b = classifyVideoRegionBucket(v);
    return b !== 'bollywood_india' && b !== 'asian_cinema';
  });
  if (mainstreamLeads.length > 0) {
    return mainstreamLeads[offsetSeed % mainstreamLeads.length];
  }
  if (currentGlobal.length > 0) {
    return currentGlobal[offsetSeed % currentGlobal.length];
  }
  const themed = declusterVideoRegionsAndCreators(
    list.filter((v) => matchesRoomTheme(v, roomCode) && Number(v?.duration || 60) >= 30)
  );
  if (themed.length > 0) return themed[offsetSeed % themed.length];
  const anyThemed = list.filter((v) => matchesRoomTheme(v, roomCode));
  return anyThemed.length > 0 ? anyThemed[offsetSeed % anyThemed.length] : list[0];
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

  // ── Win #1: Instant "Paste Any YouTube URL → Watch Party" + Live Synced Polls ──
  const [customYoutubeVideo, setCustomYoutubeVideo] = useState<any | null>(null);
  const [showYtLauncher, setShowYtLauncher] = useState<boolean>(false);
  const [showCoinsDrawer, setShowCoinsDrawer] = useState<boolean>(false);
  const [ytPasteInput, setYtPasteInput] = useState<string>('');
  const [ytPartyTitleInput, setYtPartyTitleInput] = useState<string>('');
  const [ytPartyPrivate, setYtPartyPrivate] = useState<boolean>(false);
  const [ytPasteBusy, setYtPasteBusy] = useState<boolean>(false);
  const [ytPasteError, setYtPasteError] = useState<string>('');
  const [roomPolls, setRoomPolls] = useState<
    Array<{
      id: string;
      question: string;
      options: Array<{ id: string; label: string; votes: number }>;
      myVoteOptionId: string | null;
      totalVotes: number;
      createdBy: string;
    }>
  >([]);
  const [showPollCreator, setShowPollCreator] = useState<boolean>(false);
  const [pollQuestionInput, setPollQuestionInput] = useState<string>('');
  const [pollOptionsInput, setPollOptionsInput] = useState<string>('🔥 10/10 Must Watch, 👍 Solid Vibes, 🤔 Plot Twist Coming');

  // ── Watch Party Smart Ad Engine (10m Interval + Adaptive Short-Video Mid-Roll + Pre-Roll + Corner/Side Product Showcase) ──
  const [smartAdCfg, setSmartAdCfg] = useState<SmartAdConfig>(DEFAULT_SMART_AD_CONFIG);
  const [showPartyAdStudio, setShowPartyAdStudio] = useState<boolean>(false);
  const [partyMainPaused, setPartyMainPaused] = useState<boolean>(false);
  const [partyAdBreakActive, setPartyAdBreakActive] = useState<boolean>(false);
  const [partyAdBreakKind, setPartyAdBreakKind] = useState<'preroll' | 'midroll'>('preroll');
  const [partyAdPhase, setPartyAdPhase] = useState<'video' | 'outro_tag'>('video');
  const [partyAdTotalMs, setPartyAdTotalMs] = useState<number>(15000);
  const [partyAdRemainingMs, setPartyAdRemainingMs] = useState<number>(15000);
  const [partyAdCurrentCommercial, setPartyAdCurrentCommercial] = useState<any | null>(null);
  const [partyAdMuted, setPartyAdMuted] = useState<boolean>(false);
  const [partyCornerStep, setPartyCornerStep] = useState<number>(0);
  const [ytHealthVersion, setYtHealthVersion] = useState<number>(0);

  useEffect(() => {
    const onYtHealth = () => setYtHealthVersion((v) => v + 1);
    window.addEventListener('vl:yt-health-updated', onYtHealth);
    return () => window.removeEventListener('vl:yt-health-updated', onYtHealth);
  }, []);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const partyYtIframeRef = useRef<HTMLIFrameElement | null>(null);
  const partyAdVideoRef = useRef<HTMLVideoElement | null>(null);
  const partyAdTagAudioRef = useRef<HTMLAudioElement | null>(null);
  const partyAdBreakActiveRef = useRef<boolean>(false);
  const partyAdPhaseRef = useRef<'video' | 'outro_tag'>('video');
  const partyAdPodQueueRef = useRef<any[]>([]);
  const partyAdPodIndexRef = useRef<number>(0);
  const partyPreRollPlayedIdRef = useRef<string>('');
  const partyCompletedCuesRef = useRef<Set<number>>(new Set());
  const partyLastPlaybackSecRef = useRef<number>(0);
  const partyLastBreakEndedAtMsRef = useRef<number>(0);
  const partyResumeTimeRef = useRef<number>(0);
  const partyEmbedWatchSecRef = useRef<number>(0);
  const partyEmbedRealDurRef = useRef<number>(0);
  const partyEmbedPausedRef = useRef<boolean>(false);
  const partyClosingAdPlayedIdRef = useRef<string>('');
  const partyPendingNextVideoIdRef = useRef<string | null>(null);
  const partyEmbedIsLiveRef = useRef<boolean>(false);
  const partyEmbedElapsedSecRef = useRef<number>(0);
  const partyGlobalAdStepRef = useRef<number>(0);
  const partyAutoMutedRef = useRef<boolean>(false);
  const seenBurstIdsRef = useRef<Set<string>>(new Set());
  const initializedStarterRef = useRef<boolean>(false);

  useEffect(() => {
    partyAdBreakActiveRef.current = partyAdBreakActive;
  }, [partyAdBreakActive]);

  useEffect(() => {
    partyAdPhaseRef.current = partyAdPhase;
  }, [partyAdPhase]);

  useEffect(() => {
    setSmartAdCfg(loadSmartAdConfig());
    const onCfg = (e: any) => {
      if (e?.detail) setSmartAdCfg(e.detail);
    };
    window.addEventListener('vl:smart-ad-config-updated', onCfg);
    return () => window.removeEventListener('vl:smart-ad-config-updated', onCfg);
  }, []);

  useEffect(() => {
    const unlockPartyAudio = (ev: Event) => {
      const targetEl = ev?.target as HTMLElement | null;
      if (targetEl?.closest?.('[data-vl-party-mute-toggle="true"]')) {
        partyAutoMutedRef.current = false;
        return;
      }
      if (!partyAutoMutedRef.current) {
        if (!partyAdBreakActiveRef.current && partyYtIframeRef.current) {
          sendYouTubePlayerCommand(partyYtIframeRef.current, 'unMute');
        }
        return;
      }
      partyAutoMutedRef.current = false;
      setPartyAdMuted(false);
      if (partyAdVideoRef.current && partyAdBreakActiveRef.current && partyAdPhaseRef.current === 'video') {
        partyAdVideoRef.current.volume = 1;
        partyAdVideoRef.current.muted = false;
        if (partyAdVideoRef.current.paused) partyAdVideoRef.current.play().catch(() => {});
      }
      if (partyAdTagAudioRef.current && partyAdBreakActiveRef.current && partyAdPhaseRef.current === 'outro_tag') {
        partyAdTagAudioRef.current.volume = 1;
        partyAdTagAudioRef.current.muted = false;
        if (partyAdTagAudioRef.current.paused) partyAdTagAudioRef.current.play().catch(() => {});
      }
      if (videoRef.current && !partyAdBreakActiveRef.current) {
        videoRef.current.volume = 1;
        videoRef.current.muted = false;
      }
      if (partyYtIframeRef.current) {
        sendYouTubePlayerCommand(partyYtIframeRef.current, 'unMute');
        if (!partyAdBreakActiveRef.current) {
          sendYouTubePlayerCommand(partyYtIframeRef.current, 'playVideo');
        }
      }
    };
    window.addEventListener('pointerdown', unlockPartyAudio, { capture: true, passive: true });
    window.addEventListener('keydown', unlockPartyAudio, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockPartyAudio, { capture: true } as any);
      window.removeEventListener('keydown', unlockPartyAudio, { capture: true } as any);
      try {
        sendYouTubePlayerCommand(partyYtIframeRef.current, 'pauseVideo', [], false);
        videoRef.current?.pause();
        partyAdVideoRef.current?.pause();
        if (partyAdTagAudioRef.current) {
          partyAdTagAudioRef.current.pause();
          partyAdTagAudioRef.current.currentTime = 0;
        }
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {}
    };
  }, []);

  const sendPartyYtCommand = useCallback(
    (func: 'pauseVideo' | 'playVideo' | 'mute' | 'unMute', exitFs = false) => {
      sendYouTubePlayerCommand(partyYtIframeRef.current, func, [], exitFs);
    },
    []
  );

  const playableVideos = useMemo(() => {
    const ytThrottled = isYouTubeEmbedTemporarilyThrottled();
    const raw = Array.isArray(videos)
      ? videos.filter((v) => v && v.videoUrl && !isSessionVideoUnavailable(v.id))
      : [];
    const hasNative = raw.some((v) => !extractYtId(v.videoUrl));
    const filtered = ytThrottled && hasNative ? raw.filter((v) => !extractYtId(v.videoUrl)) : raw;
    return declusterVideoRegionsAndCreators(filtered);
  }, [videos, ytHealthVersion]);

  useEffect(() => {
    let pid = 'peer_' + Math.random().toString(36).slice(2, 9);
    try {
      const saved = localStorage.getItem('vl_guest_client_id');
      if (saved) pid = saved;
      else localStorage.setItem('vl_guest_client_id', pid);

      const sessRaw = localStorage.getItem('vl_cached_session_v1');
      const sid = (sessRaw ? JSON.parse(sessRaw)?.sessionId : null) || pid;
      let h = 2166136261;
      for (let i = 0; i < sid.length; i++) {
        h ^= sid.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      setPartyCornerStep((h >>> 0) % 97);

      const sp = new URLSearchParams(window.location.search);
      const urlRoom = sp.get('room') || sp.get('cowatch');
      const urlYt = sp.get('yt');
      if (urlRoom) {
        setRoomCode(urlRoom.toUpperCase());
      } else {
        // Default each logged-in user/session to their own unique personal screening room until they share or join a room code!
        const roomTag = ((h >>> 0).toString(36).toUpperCase() + '000000').slice(0, 6);
        setRoomCode(`PARTY-${roomTag}`);
      }

      // Auto-load a staged Watch Party video from VL Tube ("🎉 Watch Together") or shared ?yt= invite link!
      const stagedRaw = sessionStorage.getItem('vl_watch_party_staged_video_v1');
      if (stagedRaw) {
        sessionStorage.removeItem('vl_watch_party_staged_video_v1');
        const staged = JSON.parse(stagedRaw);
        if (staged?.videoUrl) {
          initializedStarterRef.current = true;
          setCustomYoutubeVideo(staged);
          setActiveVideoId(String(staged.id));
          if (staged.roomCode) setRoomCode(String(staged.roomCode).toUpperCase());
        }
      } else if (urlYt && /^[A-Za-z0-9_-]{11}$/.test(urlYt)) {
        initializedStarterRef.current = true;
        const quickVid = {
          id: `yt-party-${urlYt}`,
          videoUrl: `https://www.youtube.com/watch?v=${urlYt}`,
          coverUrl: `https://i.ytimg.com/vi/${urlYt}/hqdefault.jpg`,
          caption: 'Shared YouTube Watch Party',
          authorName: 'YouTube Creator',
          creatorUsername: 'youtube_party',
          duration: 1800,
        };
        setCustomYoutubeVideo(quickVid);
        setActiveVideoId(quickVid.id);
        fetch('/api/v1/youtube-growth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'resolve_watch_party_url', url: urlYt }),
        })
          .then((r) => r.json())
          .then((d) => {
            if (d?.ok && d.video) {
              setCustomYoutubeVideo(d.video);
              setActiveVideoId(d.video.id);
            }
          })
          .catch(() => {});
      }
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
    const pool = matches.length > 0 ? matches : playableVideos;
    const isVintage = (v: any) => {
      const u = String(v?.videoUrl || '').toLowerCase();
      const id = String(v?.id || '');
      return (
        u.includes('archive.org/download/') &&
        !id.startsWith('vid-movie-') &&
        !id.startsWith('vid-cinema-13') &&
        !id.startsWith('vid-cinema-14')
      );
    };
    const isCurrentGlobal = (v: any) => {
      const id = String(v?.id || '');
      return id.startsWith('vid-gmov-') || id.startsWith('vid-gsync-');
    };
    return [
      ...pool.filter((v) => isCurrentGlobal(v) && !isVintage(v)),
      ...pool.filter((v) => !isCurrentGlobal(v) && !isVintage(v)),
      ...pool.filter((v) => isVintage(v)),
    ];
  }, [playableVideos, roomCode]);

  const activeVideo = useMemo(() => {
    if (customYoutubeVideo && customYoutubeVideo.id === activeVideoId) {
      return customYoutubeVideo;
    }
    return (
      playableVideos.find((v) => v.id === activeVideoId) ||
      customYoutubeVideo ||
      roomThemedVideos[0] ||
      playableVideos[0] ||
      null
    );
  }, [playableVideos, roomThemedVideos, activeVideoId, customYoutubeVideo]);

  const scrollPartyPlayerToTop = useCallback(() => {
    if (typeof window === 'undefined') return;
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, []);

  const broadcastVideoChange = useCallback(
    async (targetRoom: string, nextVideoId: string) => {
      if (partyAdBreakActiveRef.current) {
        try {
          partyAdVideoRef.current?.pause();
          if (partyAdTagAudioRef.current) {
            partyAdTagAudioRef.current.pause();
            partyAdTagAudioRef.current.currentTime = 0;
          }
        } catch {}
        partyAdPodQueueRef.current = [];
        partyAdPodIndexRef.current = 0;
        partyPendingNextVideoIdRef.current = null;
        setPartyAdPhase('video');
        setPartyAdBreakActive(false);
      }
      setActiveVideoId(nextVideoId);
      scrollPartyPlayerToTop();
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
    [peerId, scrollPartyPlayerToTop]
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
        if (d.customVideo && d.customVideo.videoUrl && d.customVideo.id !== customYoutubeVideo?.id) {
          setCustomYoutubeVideo(d.customVideo);
          if (!activeVideoId || (d.updatedBy && d.updatedBy !== peerId)) {
            setActiveVideoId(d.customVideo.id);
          }
        }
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
        if (Array.isArray(d.polls)) {
          setRoomPolls(d.polls);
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

  const getPartyShareUrl = useCallback(
    (codeOverride?: string, ytIdOverride?: string | null) => {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://noctis.social';
      const targetCode = codeOverride || roomCode;
      const ytId = ytIdOverride !== undefined ? ytIdOverride : extractYtId(activeVideo?.videoUrl);
      const qs = new URLSearchParams({ view: 'watch_party', room: targetCode });
      if (ytId) qs.set('yt', ytId);
      return `${origin}/?${qs.toString()}`;
    },
    [roomCode, activeVideo?.videoUrl]
  );

  const handleLaunchYoutubeWatchParty = async () => {
    setYtPasteError('');
    const raw = ytPasteInput.trim();
    if (!raw) {
      setYtPasteError('Paste any YouTube video, movie, premiere, shorts, or livestream URL.');
      return;
    }
    setYtPasteBusy(true);
    try {
      const res = await fetch('/api/v1/youtube-growth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resolve_watch_party_url', url: raw }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data?.video) {
        setYtPasteError(data?.error || 'Could not load that YouTube URL.');
        return;
      }

      const freshCode = `YT-${Math.floor(1000 + Math.random() * 9000)}`;
      setRoomCode(freshCode);
      setChatMessages([]);
      setRoomPolls([]);
      setCustomYoutubeVideo(data.video);
      setActiveVideoId(data.video.id);
      setYtPasteInput('');
      setShowYtLauncher(false);
      scrollPartyPlayerToTop();

      await fetch('/api/v1/cowatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: freshCode,
          peer: peerId,
          action: 'sync_state',
          title: ytPartyTitleInput.trim() || data.video.caption,
          isPrivate: ytPartyPrivate,
          videoId: data.video.id,
          customVideo: data.video,
          isPlaying: true,
          currentTime: 0,
        }),
      }).catch(() => {});

      const shareLink = getPartyShareUrl(freshCode, data.ytId);
      navigator.clipboard?.writeText(shareLink).catch(() => {});
      onNotify(`🎉 Launched Watch Party #${freshCode} for "${data.video.caption.slice(0, 46)}" — invite link copied!`);
    } catch (e: any) {
      setYtPasteError(e?.message || 'Unable to create YouTube Watch Party right now.');
    } finally {
      setYtPasteBusy(false);
    }
  };

  const handleCreatePoll = async (qOverride?: string, optsOverride?: string[]) => {
    const q = (qOverride ?? pollQuestionInput).trim();
    const opts =
      optsOverride ||
      pollOptionsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 4);
    if (!q || opts.length < 2) {
      onNotify('Enter a poll question and at least 2 comma-separated options.');
      return;
    }
    try {
      const res = await fetch('/api/v1/cowatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: roomCode,
          peer: peerId,
          action: 'create_poll',
          sender: displayName.trim() || 'Host',
          question: q,
          options: opts,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (Array.isArray(d?.polls)) setRoomPolls(d.polls);
      setPollQuestionInput('');
      setShowPollCreator(false);
      onNotify('📊 Live Watch Party poll posted to everyone in the room!');
    } catch {}
  };

  const handleVotePoll = async (pollId: string, optionId: string) => {
    try {
      const res = await fetch('/api/v1/cowatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: roomCode,
          peer: peerId,
          action: 'vote_poll',
          pollId,
          optionId,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (Array.isArray(d?.polls)) setRoomPolls(d.polls);
      const { awarded } = awardVibeLoopCoins({
        amount: 15,
        reason: `Voted in Watch Party poll (#${roomCode})`,
        category: 'poll',
        dedupeKey: `wp-poll::${pollId}`,
      });
      if (awarded) {
        onNotify('🗳️ Vote recorded — earned +15 VibeLoop Coins!');
      }
    } catch {}
  };

  const createNewRoom = () => {
    const code = `PARTY-${Math.floor(100 + Math.random() * 900)}`;
    switchRoom(code);
    onNotify(`🎉 Created live Watch Party room #${code}! Copy the invite link to bring friends in.`);
  };

  const copyInviteLink = () => {
    const link = getPartyShareUrl();
    navigator.clipboard?.writeText(link).catch(() => {});
    onNotify(`🔗 Copied Watch Party invite link for #${roomCode}!`);
  };

  const shareInviteWhatsApp = () => {
    const link = getPartyShareUrl();
    const title = String(activeVideo?.caption || 'Live Watch Party').replace(/#[a-zA-Z0-9_]+/g, '').trim().slice(0, 64);
    const text = `🎉 Join my live VibeLoop Watch Party (#${roomCode}) — we're watching "${title}" together! ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const shareInviteSms = () => {
    const link = getPartyShareUrl();
    const text = `Join my live VibeLoop Watch Party (#${roomCode}): ${link}`;
    window.location.href = `sms:?&body=${encodeURIComponent(text)}`;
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

  const ytId = extractYtId(activeVideo?.videoUrl);
  const lp = activeVideo?.linkedProduct;

  const isActiveMovieOrShow = useMemo(() => {
    if (!activeVideo) return false;
    return !/^(vid-omni-|vid-kling-prod-|vid-eats-w4-|vid-org-w5-|vid-bzr-|vid-new-arrival-)/.test(
      String(activeVideo.id || '')
    );
  }, [activeVideo]);

  const partyCommercialPool = useUniversalPlatformAdPool(playableVideos);

  const activeCornerCommercial = useMemo(() => {
    if (partyCommercialPool.length === 0) return null;
    const curId = String(activeVideo?.id || '');
    const midId = String(partyAdCurrentCommercial?.id || '');
    const pool = partyCommercialPool.filter((c) => c.id !== curId && (!midId || c.id !== midId));
    if (pool.length === 0) return partyCommercialPool[0] || null;
    return pool[partyCornerStep % pool.length] || pool[0];
  }, [partyCommercialPool, activeVideo?.id, partyAdCurrentCommercial?.id, partyCornerStep]);

  const activeCornerProduct = activeCornerCommercial?.linkedProduct || null;
  const activePartyAdProduct = (partyAdCurrentCommercial || activeCornerCommercial)?.linkedProduct || null;

  const openPartyProduct = useCallback(
    (prod: any) => {
      if (!prod) return;
      routeUniversalAdDestination(prod, {
        onSelectView,
        onOpenBazaarProduct: (p) => onOpenProductInMarket?.(p),
      });
    },
    [onSelectView, onOpenProductInMarket]
  );

  // Rotate single in-player corner product showcase every 14s on native MP4 streams (on YouTube streams, VibeLoopSideAdRail sequentially plays all 3 spots & advances +3)
  useEffect(() => {
    if (Boolean(ytId) || partyAdBreakActive || partyCommercialPool.length < 2) return;
    const t = window.setInterval(() => {
      setPartyCornerStep((s) => s + 1);
    }, 14000);
    return () => window.clearInterval(t);
  }, [ytId, partyAdBreakActive, partyCommercialPool.length, activeVideo?.id]);

  const finishPartyAdBreak = useCallback(() => {
    if (partyAdVideoRef.current) {
      try {
        partyAdVideoRef.current.pause();
      } catch {}
    }
    if (partyAdTagAudioRef.current) {
      try {
        partyAdTagAudioRef.current.pause();
        partyAdTagAudioRef.current.currentTime = 0;
      } catch {}
    }
    recordSmartAdEvent('complete', {
      kind: partyAdBreakKind,
      durationSec: Math.round(partyAdTotalMs / 1000),
      cfg: smartAdCfg,
    });
    partyAdPodQueueRef.current = [];
    partyAdPodIndexRef.current = 0;
    partyLastBreakEndedAtMsRef.current = Date.now();
    partyAdBreakActiveRef.current = false;
    setPartyAdPhase('video');
    setPartyAdBreakActive(false);
    setPartyAdRemainingMs(15000);
    setPartyMainPaused(false);

    if (partyPendingNextVideoIdRef.current) {
      const nextId = partyPendingNextVideoIdRef.current;
      partyPendingNextVideoIdRef.current = null;
      const nextItem = playableVideos.find((v) => v?.id === nextId);
      if (!extractYtId(nextItem?.videoUrl)) {
        partyPreRollPlayedIdRef.current = nextId;
      }
      broadcastVideoChange(roomCode, nextId);
      return;
    }

    const mainEl = videoRef.current;
    if (mainEl) {
      mainEl.muted = partyAdMuted;
      mainEl.volume = 1;
      if (partyResumeTimeRef.current > 0 && Math.abs(mainEl.currentTime - partyResumeTimeRef.current) > 0.4) {
        try {
          mainEl.currentTime = partyResumeTimeRef.current;
        } catch {}
      }
      mainEl.play().catch((err: any) => {
        if (err?.name === 'NotAllowedError') {
          partyAutoMutedRef.current = true;
          mainEl.muted = true;
          setPartyAdMuted(true);
          mainEl.play().catch(() => {});
        }
      });
    }
    partyEmbedPausedRef.current = false;
    sendPartyYtCommand(partyAdMuted ? 'mute' : 'unMute');
    sendPartyYtCommand('playVideo');
    window.setTimeout(() => {
      sendPartyYtCommand(partyAdMuted ? 'mute' : 'unMute');
      sendPartyYtCommand('playVideo');
    }, 280);
    window.setTimeout(() => {
      if (!partyAdBreakActiveRef.current) sendPartyYtCommand('playVideo');
    }, 850);
  }, [partyAdBreakKind, partyAdTotalMs, smartAdCfg, partyAdMuted, sendPartyYtCommand]);

  const beginPartyAdOutroTag = useCallback(() => {
    const nextIdx = partyAdPodIndexRef.current + 1;
    if (nextIdx < partyAdPodQueueRef.current.length) {
      const nextSpot = partyAdPodQueueRef.current[nextIdx];
      partyAdPodIndexRef.current = nextIdx;
      const nextMs = Math.max(PARTY_AD_MIN_MS, Math.round(Number(nextSpot.duration || 12) * 1000));
      recordSmartAdEvent('impression', { kind: partyAdBreakKind, cfg: smartAdCfg });
      setPartyAdCurrentCommercial(nextSpot);
      setPartyAdTotalMs(nextMs + 4800);
      setPartyAdRemainingMs(nextMs + 4800);
      setPartyAdPhase('video');
      return;
    }
    setPartyAdPhase('outro_tag');
    setPartyAdTotalMs(4800);
    setPartyAdRemainingMs(4800);
  }, [partyAdBreakKind, smartAdCfg]);

  const triggerPartyAdBreak = useCallback(
    (kind: 'preroll' | 'midroll', spotCountOverride?: number) => {
      if (!activeVideo || partyCommercialPool.length === 0) return;
      if (smartAdCfg.subscriptionPlan === 'premium') return;
      const pod = selectDynamicAdPod({
        pool: partyCommercialPool,
        currentMovie: activeVideo,
        kind,
        cfg: smartAdCfg,
        seedOffset: partyGlobalAdStepRef.current++,
        spotCountOverride:
          typeof spotCountOverride === 'number'
            ? spotCountOverride
            : resolveProgressiveAdCount(kind, null, Number(activeVideo?.duration || 0), {
                intervalMinutes: smartAdCfg.intervalMinutes,
              }),
      });
      if (pod.length === 0) return;

      const firstAd = pod[0];
      const firstMs = Math.max(10000, Math.round(Number(firstAd.duration || 12) * 1000));
      partyAdPodQueueRef.current = pod;
      partyAdPodIndexRef.current = 0;
      recordSmartAdEvent('impression', { kind, cfg: smartAdCfg });

      const mainEl = videoRef.current;
      if (mainEl) {
        partyResumeTimeRef.current = kind === 'preroll' ? 0 : mainEl.currentTime;
        mainEl.pause();
      } else {
        partyResumeTimeRef.current = 0;
      }
      sendPartyYtCommand('pauseVideo', true);

      setPartyCornerStep((s) => s + 1);
      setPartyMainPaused(false);
      setPartyAdBreakKind(kind);
      setPartyAdCurrentCommercial(firstAd);
      setPartyAdPhase('video');
      setPartyAdTotalMs(firstMs + 4800);
      setPartyAdRemainingMs(firstMs + 4800);
      setPartyAdBreakActive(true);
    },
    [activeVideo, partyCommercialPool, smartAdCfg, sendPartyYtCommand]
  );

  const resolveNextPartyVideoId = useCallback(() => {
    const pool = roomThemedVideos.length >= 2 ? roomThemedVideos : playableVideos;
    if (!activeVideo || pool.length < 2) return null;
    const idx = pool.findIndex((v) => v.id === activeVideo.id);
    const next = pool[(idx + 1) % pool.length];
    return next?.id || null;
  }, [activeVideo, roomThemedVideos, playableVideos]);

  const resolveNextPartyVideoIdRef = useRef(resolveNextPartyVideoId);
  useEffect(() => {
    resolveNextPartyVideoIdRef.current = resolveNextPartyVideoId;
  }, [resolveNextPartyVideoId]);

  const handleEndedAutoAdvance = useCallback(() => {
    const nextId = resolveNextPartyVideoId();
    if (!activeVideo || !nextId) return;
    if (Boolean(ytId)) {
      broadcastVideoChange(roomCode, nextId);
      return;
    }
    const knownDur =
      partyEmbedRealDurRef.current > 1
        ? partyEmbedRealDurRef.current
        : Number.isFinite(videoRef.current?.duration) && (videoRef.current?.duration || 0) > 1
          ? Number(videoRef.current?.duration)
          : Number(activeVideo?.duration || 0);
    const closingSpots = resolveProgressiveAdCount('closing', null, knownDur);
    if (
      isActiveMovieOrShow &&
      smartAdCfg.subscriptionPlan !== 'premium' &&
      partyCommercialPool.length > 0 &&
      closingSpots > 0 &&
      partyClosingAdPlayedIdRef.current !== activeVideo.id
    ) {
      partyClosingAdPlayedIdRef.current = activeVideo.id;
      partyPendingNextVideoIdRef.current = nextId;
      triggerPartyAdBreak('midroll', closingSpots);
      return;
    }
    broadcastVideoChange(roomCode, nextId);
  }, [
    activeVideo,
    resolveNextPartyVideoId,
    isActiveMovieOrShow,
    smartAdCfg.subscriptionPlan,
    partyCommercialPool.length,
    triggerPartyAdBreak,
    broadcastVideoChange,
    roomCode,
  ]);

  const handleEndedAutoAdvanceRef = useRef(handleEndedAutoAdvance);
  useEffect(() => {
    handleEndedAutoAdvanceRef.current = handleEndedAutoAdvance;
  }, [handleEndedAutoAdvance]);

  const willRunPartyPreRoll = Boolean(
    activeVideo?.id &&
      isActiveMovieOrShow &&
      (Boolean(ytId) || smartAdCfg.preRollEnabled) &&
      smartAdCfg.subscriptionPlan !== 'premium' &&
      partyCommercialPool.length > 0 &&
      partyPreRollPlayedIdRef.current !== activeVideo.id
  );

  // Reset ad schedule and ALWAYS run Opening Store Spotlight (0:00) whenever active Watch Party YouTube/movie video changes
  useEffect(() => {
    setPartyAdBreakActive(false);
    setPartyAdPhase('video');
    setPartyMainPaused(false);
    partyAdPodQueueRef.current = [];
    partyAdPodIndexRef.current = 0;
    partyCompletedCuesRef.current = new Set();
    partyClosingAdPlayedIdRef.current = '';
    partyPendingNextVideoIdRef.current = null;
    partyLastPlaybackSecRef.current = 0;
    partyLastBreakEndedAtMsRef.current = 0;
    partyResumeTimeRef.current = 0;
    partyEmbedWatchSecRef.current = 0;
    partyEmbedElapsedSecRef.current = 0;
    partyEmbedRealDurRef.current = 0;
    partyEmbedIsLiveRef.current = false;
    partyEmbedPausedRef.current = false;

    if (!activeVideo?.id) return;
    if (
      isActiveMovieOrShow &&
      (Boolean(ytId) || smartAdCfg.preRollEnabled) &&
      smartAdCfg.subscriptionPlan !== 'premium' &&
      partyCommercialPool.length > 0 &&
      partyPreRollPlayedIdRef.current !== activeVideo.id
    ) {
      partyPreRollPlayedIdRef.current = activeVideo.id;
      triggerPartyAdBreak('preroll', 1);
    }
  }, [
    activeVideo?.id,
    ytId,
    isActiveMovieOrShow,
    smartAdCfg.preRollEnabled,
    smartAdCfg.subscriptionPlan,
    partyCommercialPool.length,
    triggerPartyAdBreak,
  ]);

  // Guarantee native MP4 video auto-starts immediately on mount / room switch / next-video advance (never sits paused on black 0:00 frame!)
  useEffect(() => {
    if (!activeVideo?.id || ytId || partyAdBreakActive) return;
    const kick = () => {
      const el = videoRef.current;
      if (!el || partyAdBreakActiveRef.current || !el.paused) return;
      el.play().catch((err: any) => {
        if (err?.name === 'NotAllowedError') {
          partyAutoMutedRef.current = true;
          el.muted = true;
          setPartyAdMuted(true);
          el.play().catch(() => {});
        }
      });
    };
    kick();
    const t = window.setTimeout(kick, 180);
    return () => window.clearTimeout(t);
  }, [activeVideo?.id, ytId, partyAdBreakActive]);

  // Keep YouTube iframe paused continuously while a Watch Party ad break (or opening Pre-Roll) is active
  useEffect(() => {
    if ((!partyAdBreakActive && !willRunPartyPreRoll) || !ytId) return;
    sendPartyYtCommand('pauseVideo');
    const holdTimer = window.setInterval(() => {
      sendPartyYtCommand('pauseVideo');
    }, 350);
    return () => window.clearInterval(holdTimer);
  }, [partyAdBreakActive, willRunPartyPreRoll, ytId, sendPartyYtCommand]);

  // Subscribe to real YouTube IFrame telemetry (`YT.Player` + `infoDelivery` + `onStateChange`) in Watch Party
  useEffect(() => {
    if (!activeVideo?.id || !ytId) return;
    return attachYouTubeTelemetryListener(
      () => partyYtIframeRef.current,
      (info) => {
        if (typeof info.isLive === 'boolean') {
          partyEmbedIsLiveRef.current = info.isLive;
        }
        if (typeof info.errorCode === 'number' && !partyAdBreakActiveRef.current) {
          const failedId = String(activeVideo?.id || '');
          const health = recordYouTubeEmbedFailure(failedId);
          if (!health.throttled) {
            reportUnavailableVideoToServer(failedId);
          }
          const nativeFallback = health.throttled
            ? playableVideos.find((v) => v?.id && v.id !== failedId && !extractYtId(v.videoUrl))
            : null;
          const nextId = nativeFallback?.id || resolveNextPartyVideoIdRef.current();
          if (nextId) {
            partyPreRollPlayedIdRef.current = nextId;
            broadcastVideoChange(roomCode, nextId);
          }
          return;
        }
        if (typeof info.duration === 'number' && info.duration > 1) {
          partyEmbedRealDurRef.current = info.duration;
        }
        if (typeof info.playerState === 'number') {
          if (partyAdBreakActiveRef.current) {
            if (info.playerState === 0) {
              const nid = resolveNextPartyVideoIdRef.current();
              if (nid) partyPendingNextVideoIdRef.current = nid;
            }
            return;
          }
          if (info.playerState === 1 || info.playerState === 3) {
            partyEmbedPausedRef.current = false;
          } else if (info.playerState === 2 || info.playerState === 0) {
            partyEmbedPausedRef.current = true;
          }
          if (info.playerState === 0) {
            handleEndedAutoAdvanceRef.current();
          }
        }
        if (typeof info.currentTime === 'number' && !partyAdBreakActiveRef.current) {
          partyEmbedWatchSecRef.current = info.currentTime;
        }
      }
    );
  }, [activeVideo?.id, ytId, Boolean(partyAdBreakActive && partyAdBreakKind === 'preroll')]);

  // Progressive 5m (1 ad) -> Middle (2 ads) -> Closing (3 ads) Scheduler for YouTube Streams in Watch Party
  useEffect(() => {
    if (!activeVideo || !ytId || !isActiveMovieOrShow) return;
    if (smartAdCfg.subscriptionPlan === 'premium' || smartAdCfg.maxBreakSeconds <= 0) return;

    const embedTick = window.setInterval(() => {
      if (partyAdBreakActiveRef.current || partyEmbedPausedRef.current) return;
      const prevSec = partyEmbedWatchSecRef.current;
      partyEmbedWatchSecRef.current += 0.5;
      partyEmbedElapsedSecRef.current += 0.5;
      const curSec = partyEmbedWatchSecRef.current;
      partyLastPlaybackSecRef.current = curSec;
      if (
        !partyEmbedIsLiveRef.current &&
        partyEmbedElapsedSecRef.current < 15 &&
        partyEmbedRealDurRef.current > 3600 &&
        partyEmbedRealDurRef.current - curSec < 15
      ) {
        partyEmbedIsLiveRef.current = true;
      }
      if (!partyEmbedIsLiveRef.current) {
        if (
          partyEmbedRealDurRef.current > 10 &&
          curSec >= partyEmbedRealDurRef.current - 0.25
        ) {
          partyEmbedPausedRef.current = true;
          handleEndedAutoAdvanceRef.current();
          return;
        }
      }
      const effectiveCurSec = partyEmbedIsLiveRef.current ? partyEmbedElapsedSecRef.current : curSec;
      const durSec = partyEmbedIsLiveRef.current
        ? resolveEffectiveEmbedDurationSec(0, 3600, effectiveCurSec)
        : resolveEffectiveEmbedDurationSec(
            partyEmbedRealDurRef.current,
            Number(activeVideo?.duration || 0),
            curSec
          );
      const schedule = computeSmartMidRollScheduleSec(durSec, smartAdCfg, { isYouTube: true });
      const decision = evaluateMidRollCue({
        currentTimeSec: effectiveCurSec,
        durationSec: durSec,
        scheduleSec: schedule,
        completedCues: partyCompletedCuesRef.current,
        preloadLeadSec: smartAdCfg.preloadLeadSeconds || 30,
        lastPlaybackSec: partyEmbedIsLiveRef.current ? Math.max(0, effectiveCurSec - 0.5) : prevSec,
        msSinceLastBreak:
          partyLastBreakEndedAtMsRef.current > 0
            ? Date.now() - partyLastBreakEndedAtMsRef.current
            : Number.MAX_SAFE_INTEGER,
        seekCatchUpCooldownSec: smartAdCfg.seekCatchUpCooldownSec ?? 15,
      });
      for (const sk of decision.skippedCues) {
        partyCompletedCuesRef.current.add(sk);
      }
      if (decision.action === 'trigger' && decision.cueSec !== null) {
        partyCompletedCuesRef.current.add(decision.cueSec);
        triggerPartyAdBreak('midroll', resolveProgressiveAdCount('midroll', decision.cueSec, durSec, { isYouTube: true }));
      }
    }, 500);
    return () => window.clearInterval(embedTick);
  }, [activeVideo, ytId, isActiveMovieOrShow, smartAdCfg, triggerPartyAdBreak]);

  // Drive active Watch Party <video> commercial pod + spoken "VibeLoop & Sphera Bazaar" voiceover tag
  useEffect(() => {
    if (!partyAdBreakActive) return;

    if (partyAdPhase === 'outro_tag') {
      const tagAudio = partyAdTagAudioRef.current;
      if (tagAudio) {
        tagAudio.currentTime = 0;
        tagAudio.volume = 1;
        tagAudio.muted = partyAdMuted;
        tagAudio.play().catch((err: any) => {
          if (err?.name === 'NotAllowedError') {
            partyAutoMutedRef.current = true;
            tagAudio.muted = true;
            setPartyAdMuted(true);
            tagAudio.play().catch(() => {});
          }
        });
      }
      const tagTimer = window.setInterval(() => {
        const aNow = partyAdTagAudioRef.current;
        if (aNow && Number.isFinite(aNow.duration) && aNow.duration > 0.5) {
          const fullMs = Math.round(aNow.duration * 1000);
          const curMs = Math.round(aNow.currentTime * 1000);
          setPartyAdTotalMs(fullMs);
          setPartyAdRemainingMs(Math.max(0, fullMs - curMs));
          if (aNow.ended) {
            window.clearInterval(tagTimer);
            finishPartyAdBreak();
          }
          return;
        }
        setPartyAdRemainingMs((prev) => {
          const next = prev - 100;
          if (next <= 0) {
            window.clearInterval(tagTimer);
            finishPartyAdBreak();
            return 0;
          }
          return next;
        });
      }, 100);
      return () => window.clearInterval(tagTimer);
    }

    const adEl = partyAdVideoRef.current;
    if (adEl) {
      adEl.currentTime = 0;
      adEl.volume = 1;
      adEl.muted = partyAdMuted;
      adEl.play().catch((err: any) => {
        if (err?.name === 'NotAllowedError') {
          partyAutoMutedRef.current = true;
          adEl.muted = true;
          setPartyAdMuted(true);
          adEl.play().catch(() => {});
        }
      });
    }
    const timer = window.setInterval(() => {
      const elNow = partyAdVideoRef.current;
      if (elNow && Number.isFinite(elNow.duration) && elNow.duration > 0.5) {
        const fullVideoMs = Math.max(PARTY_AD_MIN_MS, Math.round(elNow.duration * 1000));
        const curMs = Math.round(elNow.currentTime * 1000);
        setPartyAdTotalMs(fullVideoMs + 4800);
        setPartyAdRemainingMs(Math.max(4800, fullVideoMs - curMs + 4800));
        if (elNow.ended) {
          window.clearInterval(timer);
          beginPartyAdOutroTag();
        }
        return;
      }
      setPartyAdRemainingMs((prev) => {
        const next = prev - 100;
        if (next <= 4800) {
          window.clearInterval(timer);
          beginPartyAdOutroTag();
          return 4800;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [partyAdBreakActive, partyAdPhase, partyAdMuted, partyAdCurrentCommercial?.id, beginPartyAdOutroTag, finishPartyAdBreak]);

  // Freeze-recovery watchdog for Watch Party main native player & full-stage ad break player
  useEffect(() => {
    const isYt = Boolean(extractYtId(activeVideo?.videoUrl));
    if (partyAdBreakActive && partyAdPhase === 'video') {
      return attachVideoFreezeWatchdog(() => partyAdVideoRef.current, {
        shouldBePlaying: () => Boolean(partyAdBreakActiveRef.current),
        onUnrecoverableStall: () => beginPartyAdOutroTag(),
      });
    }
    if (!partyAdBreakActive && !isYt && !partyMainPaused) {
      return attachVideoFreezeWatchdog(() => videoRef.current, {
        shouldBePlaying: () => !partyAdBreakActiveRef.current,
      });
    }
  }, [partyAdBreakActive, partyAdPhase, activeVideo?.id, activeVideo?.videoUrl, partyMainPaused, beginPartyAdOutroTag]);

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
            🔗 Copy Invite
          </button>
          <button
            type="button"
            onClick={shareInviteWhatsApp}
            style={{
              padding: '9px 13px',
              borderRadius: 10,
              border: '1px solid rgba(34, 197, 94, 0.55)',
              background: 'rgba(22, 163, 74, 0.2)',
              color: '#86EFAC',
              fontSize: 12,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            💬 WhatsApp
          </button>
          <button
            type="button"
            onClick={shareInviteSms}
            style={{
              padding: '9px 12px',
              borderRadius: 10,
              border: '1px solid rgba(56, 189, 248, 0.45)',
              background: 'rgba(56, 189, 248, 0.14)',
              color: '#BAE6FD',
              fontSize: 12,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            📱 SMS
          </button>
          <button
            type="button"
            data-vl-watchparty-yt-toggle="true"
            onClick={() => setShowYtLauncher((s) => !s)}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: showYtLauncher ? '1.5px solid #F59E0B' : '1px solid rgba(248, 113, 113, 0.55)',
              background: showYtLauncher ? 'rgba(245, 158, 11, 0.24)' : 'rgba(239, 68, 68, 0.18)',
              color: '#FEE2E2',
              fontSize: 12.5,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            🎬 {showYtLauncher ? 'Close YouTube Bar' : '+ YouTube URL'}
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
          <AdIntervalQuickControl
            cfg={smartAdCfg}
            onNotify={onNotify}
            onOpenFullStudio={() => setShowPartyAdStudio((s) => !s)}
          />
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

      {showPartyAdStudio && <SmartAdEngineConsole compact onNotify={onNotify} />}

      {/* Win #1: On-Demand "Paste ANY YouTube Link → Watch Party" Bar (Zero Clutter When Closed!) */}
      {showYtLauncher && (
      <div
        data-vl-youtube-watchparty-launcher="true"
        style={{
          padding: '13px 16px',
          borderRadius: 15,
          background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.14), rgba(15, 23, 42, 0.94) 48%, rgba(16, 185, 129, 0.14))',
          border: '1px solid rgba(248, 113, 113, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 900, color: '#FFFFFF' }}>
            🎬 Paste Any YouTube Link → Start an Instant Watch Party
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: '#CBD5E1', fontWeight: 700, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={ytPartyPrivate}
              onChange={(e) => setYtPartyPrivate(e.target.checked)}
            />
            🔒 Invite-Only Private Lounge
          </label>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            value={ytPasteInput}
            onChange={(e) => setYtPasteInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleLaunchYoutubeWatchParty();
            }}
            placeholder="Paste any YouTube movie, premiere, sports highlight, sermon, or live stream URL…"
            style={{
              flex: 2,
              minWidth: 250,
              padding: '10px 13px',
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#080C17',
              color: '#FFFFFF',
              fontSize: 12.5,
              outline: 'none',
            }}
          />
          <input
            value={ytPartyTitleInput}
            onChange={(e) => setYtPartyTitleInput(e.target.value)}
            placeholder="Room title (optional)"
            style={{
              flex: 1,
              minWidth: 160,
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#080C17',
              color: '#F8FAFC',
              fontSize: 12.5,
              outline: 'none',
            }}
          />
          <button
            type="button"
            onClick={handleLaunchYoutubeWatchParty}
            disabled={ytPasteBusy}
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, #EF4444, #F59E0B)',
              color: '#FFFFFF',
              fontSize: 12.5,
              fontWeight: 900,
              cursor: ytPasteBusy ? 'wait' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {ytPasteBusy ? '⟳ Verifying…' : '🚀 Launch YouTube Party'}
          </button>
        </div>
        {ytPasteError && (
          <div style={{ fontSize: 12, color: '#FCA5A5', fontWeight: 700 }}>{ytPasteError}</div>
        )}
      </div>
      )}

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

      {/* Cinema-Wide Synced Stage + Eye-Level 3-Product Side Advert Rail beside YouTube Streams */}
      <div
        className="vl-tube-theater-grid"
        style={{
          display: 'grid',
          gridTemplateColumns:
            ytId && smartAdCfg.subscriptionPlan !== 'premium' && partyCommercialPool.length > 0
              ? 'minmax(0, 1fr) 320px'
              : 'minmax(0, 1fr)',
          gap: 16,
          alignItems: 'start',
        }}
      >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          minWidth: 0,
        }}
      >
        {/* Synced Cinema-Wide Video Stage */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Dedicated Top VibeLoop & Bazaar Shoppable Header Bar above YouTube Embeds (Hidden during full-stage ad break) */}
          {ytId && !partyAdBreakActive && activeCornerProduct && smartAdCfg.subscriptionPlan !== 'premium' && (
            <div
              style={{
                padding: '6px 14px',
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
                  openPartyProduct(activeCornerProduct);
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
                  {resolveAdPillarBadge(activeCornerProduct)}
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
                  {formatAdPriceLabel(activeCornerProduct)} →
                </span>
              </button>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    width: 22,
                    height: 22,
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
                <span style={{ fontSize: 12, fontWeight: 900, color: '#FFFFFF' }}>VibeLoop</span>
              </div>
            </div>
          )}

          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '16 / 9',
              maxHeight: 'clamp(270px, calc(100vh - 285px), 500px)',
              borderRadius: 16,
              overflow: 'hidden',
              background: '#000',
              border: '1.5px solid rgba(52, 211, 153, 0.45)',
            }}
          >
            {activeVideo &&
              (ytId ? (
                !(willRunPartyPreRoll || (partyAdBreakActive && partyAdBreakKind === 'preroll')) ? (
                <iframe
                  id={`vl-party-yt-${activeVideo.id}`}
                  key={`wp-yt-${activeVideo.id}`}
                  ref={partyYtIframeRef}
                  data-vl-muted={partyAdMuted ? 'true' : 'false'}
                  src={buildYouTubeEmbedUrl(ytId, { autoplay: true })}
                  title="Watch Party Stream"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                  allowFullScreen
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    display: 'block',
                    visibility: partyAdBreakActive ? 'hidden' : 'visible',
                  }}
                />
                ) : null
              ) : (
                <>
                  <video
                    key={activeVideo.id}
                    ref={videoRef}
                    src={upgradeToFastStartUrl(activeVideo.videoUrl)}
                    poster={activeVideo.coverUrl || FALLBACK_CINEMA_POSTER}
                    controls
                    autoPlay={!partyAdBreakActive}
                    muted={partyAdMuted}
                    playsInline
                    onLoadedData={(e) => {
                      const el = e.currentTarget;
                      if (!partyAdBreakActiveRef.current && el.paused) {
                        el.play().catch((err: any) => {
                          if (err?.name === 'NotAllowedError') {
                            partyAutoMutedRef.current = true;
                            el.muted = true;
                            setPartyAdMuted(true);
                            el.play().catch(() => {});
                          }
                        });
                      }
                    }}
                    onError={handleEndedAutoAdvance}
                    onPlay={() => setPartyMainPaused(false)}
                    onPause={(e) => {
                      if (!partyAdBreakActive && !e.currentTarget.ended && e.currentTarget.currentTime > 1.5) {
                        setPartyMainPaused(true);
                        if (smartAdCfg.pauseAdsEnabled && smartAdCfg.subscriptionPlan !== 'premium') {
                          recordSmartAdEvent('impression', { kind: 'pause', cfg: smartAdCfg });
                        }
                      }
                    }}
                    onTimeUpdate={(e) => {
                      if (partyAdBreakActive || !isActiveMovieOrShow) return;
                      if (smartAdCfg.subscriptionPlan === 'premium' || smartAdCfg.maxBreakSeconds <= 0) return;
                      const el = e.currentTarget;
                      const prevSec = partyLastPlaybackSecRef.current;
                      const curSec = el.currentTime || 0;
                      partyLastPlaybackSecRef.current = curSec;
                      if (
                        Number.isFinite(el.duration) &&
                        el.duration > 10 &&
                        partyClosingAdPlayedIdRef.current !== activeVideo.id &&
                        isEnteringClosingAdWindow(curSec, el.duration)
                      ) {
                        partyClosingAdPlayedIdRef.current = activeVideo.id;
                        const closingSpots = resolveProgressiveAdCount('closing', null, el.duration);
                        if (closingSpots > 0) {
                          const nextId = resolveNextPartyVideoId();
                          if (nextId) partyPendingNextVideoIdRef.current = nextId;
                          triggerPartyAdBreak('midroll', closingSpots);
                          return;
                        }
                      }
                      const durSec =
                        Number.isFinite(el.duration) && el.duration > 30
                          ? el.duration
                          : Number(activeVideo?.duration || 120);
                      const schedule = computeSmartMidRollScheduleSec(durSec, smartAdCfg);
                      const decision = evaluateMidRollCue({
                        currentTimeSec: curSec,
                        durationSec: durSec,
                        scheduleSec: schedule,
                        completedCues: partyCompletedCuesRef.current,
                        preloadLeadSec: smartAdCfg.preloadLeadSeconds || 30,
                        lastPlaybackSec: prevSec,
                        msSinceLastBreak:
                          partyLastBreakEndedAtMsRef.current > 0
                            ? Date.now() - partyLastBreakEndedAtMsRef.current
                            : Number.MAX_SAFE_INTEGER,
                        seekCatchUpCooldownSec: smartAdCfg.seekCatchUpCooldownSec ?? 180,
                      });
                      for (const sk of decision.skippedCues) {
                        partyCompletedCuesRef.current.add(sk);
                      }
                      if (decision.action === 'trigger' && decision.cueSec !== null) {
                        partyCompletedCuesRef.current.add(decision.cueSec);
                        triggerPartyAdBreak('midroll', resolveProgressiveAdCount('midroll', decision.cueSec, durSec));
                      }
                    }}
                    onEnded={handleEndedAutoAdvance}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      display: 'block',
                      visibility: partyAdBreakActive ? 'hidden' : 'visible',
                    }}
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

            {/* Non-Intrusive Pause Ad Banner on Native MP4 Streams */}
            {!ytId &&
              !partyAdBreakActive &&
              partyMainPaused &&
              smartAdCfg.pauseAdsEnabled &&
              smartAdCfg.subscriptionPlan !== 'premium' &&
              activeCornerProduct && (
                <div
                  onClick={() => {
                    recordSmartAdEvent('click', { cfg: smartAdCfg });
                    openPartyProduct(activeCornerProduct);
                  }}
                  style={{
                    position: 'absolute',
                    left: 16,
                    bottom: 58,
                    zIndex: 20,
                    maxWidth: 420,
                    padding: '10px 14px',
                    borderRadius: 14,
                    background: 'rgba(8, 12, 24, 0.94)',
                    border: '1.5px solid rgba(52, 211, 153, 0.72)',
                    boxShadow: '0 14px 36px rgba(0, 0, 0, 0.8)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    cursor: 'pointer',
                  }}
                >
                  {activeCornerProduct.imageUrl && (
                    <img
                      src={activeCornerProduct.imageUrl}
                      alt={activeCornerProduct.title}
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 10,
                        objectFit: 'contain',
                        background: '#FFFFFF',
                        padding: 2,
                        border: '1.5px solid #34D399',
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 10, fontWeight: 900, color: '#6EE7B7', letterSpacing: '0.05em' }}>
                      ⏸ PAUSED · VIBELOOP &amp; BAZAAR DEAL
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 900,
                        color: '#FFFFFF',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {activeCornerProduct.title}
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 900, color: '#FDE047', marginTop: 2 }}>
                      ⚡ {formatAdCtaLabel(activeCornerProduct).replace(/\s*→$/, '')} · {formatAdPriceLabel(activeCornerProduct)} →
                    </div>
                  </div>
                </div>
              )}

            {/* Crystal-Clear HD Inside-Corner Product Showcase Card on Native MP4 Streams */}
            {!ytId &&
              !partyAdBreakActive &&
              smartAdCfg.subscriptionPlan !== 'premium' &&
              activeCornerCommercial &&
              activeCornerProduct && (
                <div
                  className="vl-inplayer-corner-ad"
                  data-vl-watchparty-corner-ad="true"
                  onClick={() => {
                    recordSmartAdEvent('click', { cfg: smartAdCfg });
                    openPartyProduct(activeCornerProduct);
                  }}
                  style={{
                    position: 'absolute',
                    top: 46,
                    right: 14,
                    width: 264,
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
                    className="vl-corner-ad-header"
                    style={{
                      padding: '5px 9px',
                      background: 'linear-gradient(90deg, #065F46, #047857)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                    }}
                  >
                    <span className="vl-corner-ad-brand" style={{ color: '#ECFDF5', fontSize: 9.5, fontWeight: 900, letterSpacing: '0.04em' }}>
                      {resolveAdPillarBadge(activeCornerProduct)}
                    </span>
                    <span
                      className="vl-corner-ad-price"
                      style={{
                        padding: '1px 7px',
                        borderRadius: 999,
                        background: '#090D16',
                        border: '1.5px solid #FACC15',
                        color: '#FEF08A',
                        fontSize: 11.5,
                        fontWeight: 900,
                      }}
                    >
                      {formatAdPriceLabel(activeCornerProduct)}
                    </span>
                  </div>
                  <div className="vl-corner-ad-media" style={{ position: 'relative', width: '100%', height: 112, background: '#050814' }}>
                    {activeCornerCommercial.videoUrl ? (
                      <>
                        <video
                          key={activeCornerCommercial.id}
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
                          onError={() => setPartyCornerStep((s) => s + 1)}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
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
                              width: 48,
                              height: 48,
                              borderRadius: 10,
                              objectFit: 'contain',
                              background: '#FFFFFF',
                              padding: 2,
                              border: '2px solid #34D399',
                              boxShadow: '0 6px 16px rgba(0,0,0,0.75)',
                            }}
                          />
                        )}
                      </>
                    ) : (
                      <VibeLoopStageShowcaseSpot adClip={activeCornerCommercial} compact active muted />
                    )}
                  </div>
                  <div className="vl-corner-ad-copy" style={{ padding: '7px 10px 8px', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div
                      style={{
                        fontSize: 12.5,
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
                        padding: '5px 8px',
                        borderRadius: 7,
                        background: 'linear-gradient(135deg, #34D399, #10B981)',
                        color: '#022C22',
                        fontSize: 11,
                        fontWeight: 900,
                        textAlign: 'center',
                      }}
                    >
                      ⚡ Tap to {formatAdCtaLabel(activeCornerProduct).replace(/\s*→$/, '')} · {formatAdPriceLabel(activeCornerProduct)} →
                    </div>
                  </div>
                </div>
              )}

            {/* Full-Stage Pause -> VibeLoop Product Commercial + Voiceover Tag -> Resume Overlay */}
            {partyAdBreakActive && partyAdCurrentCommercial && activePartyAdProduct && (
              <div
                data-vl-watchparty-ad-break="true"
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
                <audio ref={partyAdTagAudioRef} src={VIBELOOP_SPHERA_TAG_AUDIO_URL} preload="metadata" />

                {partyAdPhase === 'video' ? (
                  partyAdCurrentCommercial.videoUrl ? (
                    <video
                      key={`wp-ad-${partyAdCurrentCommercial.id}-${partyAdPodIndexRef.current}`}
                      ref={partyAdVideoRef}
                      src={upgradeToFastStartUrl(partyAdCurrentCommercial.videoUrl)}
                      poster={partyAdCurrentCommercial.coverUrl || activePartyAdProduct.imageUrl || undefined}
                      autoPlay
                      muted={partyAdMuted}
                      playsInline
                      onEnded={beginPartyAdOutroTag}
                      onError={beginPartyAdOutroTag}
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
                    <div style={{ position: 'absolute', inset: 0 }}>
                      <VibeLoopStageShowcaseSpot
                        key={`wp-showcase-${partyAdCurrentCommercial.id}-${partyAdPodIndexRef.current}`}
                        adClip={partyAdCurrentCommercial}
                        muted={partyAdMuted}
                        active={partyAdPhase === 'video'}
                        onTimeTick={(elapsedMs, totalBodyMs) => {
                          setPartyAdTotalMs(totalBodyMs + 4800);
                          setPartyAdRemainingMs(Math.max(4800, totalBodyMs - elapsedMs + 4800));
                        }}
                        onEnded={beginPartyAdOutroTag}
                      />
                    </div>
                  )
                ) : (
                  <div style={{ position: 'absolute', inset: 0 }}>
                    <VibeLoopThreeProductOutroGrid
                      podItems={partyAdPodQueueRef.current}
                      fallbackProduct={activePartyAdProduct}
                      supplementalPool={partyCommercialPool}
                      contextText={`${roomCode} ${activeVideo?.caption || ''} ${(activeVideo?.hashtags || []).join(' ')}`}
                      stepOffset={partyCornerStep}
                      onSelectProduct={(prod) => {
                        recordSmartAdEvent('click', { cfg: smartAdCfg });
                        openPartyProduct(prod);
                      }}
                    />
                  </div>
                )}

                {/* Top Sponsor Countdown & Sound Toggle Bar */}
                <div
                  className="vl-ad-break-top"
                  style={{
                    position: 'relative',
                    zIndex: 4,
                    padding: '10px 14px',
                    background: 'linear-gradient(180deg, rgba(5, 8, 17, 0.82), transparent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'nowrap',
                  }}
                >
                  <span
                    className="vl-ad-break-pill"
                    style={{
                      padding: '4px 11px',
                      borderRadius: 999,
                      background: 'rgba(6, 78, 59, 0.92)',
                      border: '1px solid #34D399',
                      color: '#ECFDF5',
                      fontSize: 11,
                      fontWeight: 900,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    <span className="vl-ad-break-verbose">
                      📺 {partyAdBreakKind === 'preroll' ? 'PRE-ROLL SPONSOR' : 'AD BREAK'} ·{' '}
                    </span>
                    {partyAdPhase === 'outro_tag'
                      ? `${Math.max(1, partyAdPodQueueRef.current.length)} Deals`
                      : `Ad ${Math.min(Math.max(1, partyAdPodQueueRef.current.length), partyAdPodIndexRef.current + 1)}/${Math.max(1, partyAdPodQueueRef.current.length)}`}{' '}
                    · <span className="vl-ad-break-verbose">RESUMING IN </span>{Math.max(1, Math.ceil(partyAdRemainingMs / 1000))}s
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="vl-ad-sound-btn"
                      data-vl-party-mute-toggle="true"
                      onClick={() => {
                        const nextMuted = !partyAdMuted;
                        setPartyAdMuted(nextMuted);
                        if (partyAdVideoRef.current) partyAdVideoRef.current.muted = nextMuted;
                        if (partyAdTagAudioRef.current) partyAdTagAudioRef.current.muted = nextMuted;
                      }}
                      style={{
                        padding: '5px 11px',
                        borderRadius: 999,
                        border: '1px solid rgba(255,255,255,0.3)',
                        background: 'rgba(15, 23, 42, 0.86)',
                        color: '#FFFFFF',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {partyAdMuted ? '🔇' : '🔊'}
                      <span className="vl-ad-sound-label">{partyAdMuted ? ' Tap for Sound' : ' Sound On'}</span>
                    </button>
                    {smartAdCfg.allowSkipSelectedAds && (
                      <button
                        type="button"
                        onClick={() => {
                          recordSmartAdEvent('skip', { cfg: smartAdCfg });
                          finishPartyAdBreak();
                        }}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 999,
                          border: '1px solid #38BDF8',
                          background: 'rgba(15, 23, 42, 0.9)',
                          color: '#7DD3FC',
                          fontSize: 11,
                          fontWeight: 900,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Skip ⏭
                      </button>
                    )}
                  </div>
                </div>

                {/* Bottom Shoppable CTA Bar during Commercial (video phase only) */}
                {partyAdPhase === 'video' && (
                <div
                  className="vl-ad-break-bottom"
                  style={{
                    position: 'relative',
                    zIndex: 4,
                    padding: '10px 14px',
                    background: 'linear-gradient(0deg, rgba(5, 8, 17, 0.92), rgba(5, 8, 17, 0.45), transparent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'nowrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                    {activePartyAdProduct.imageUrl && (
                      <img
                        className="vl-ad-break-thumb"
                        src={activePartyAdProduct.imageUrl}
                        alt={activePartyAdProduct.title}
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
                      <div className="vl-ad-break-subtext" style={{ fontSize: 10, fontWeight: 800, color: '#6EE7B7' }}>
                        {resolveAdPillarBadge(activePartyAdProduct)}
                      </div>
                      <div
                        className="vl-ad-break-title"
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: '#FFFFFF',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {activePartyAdProduct.title}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="vl-ad-break-cta"
                    onClick={() => {
                      recordSmartAdEvent('click', { cfg: smartAdCfg });
                      openPartyProduct(activePartyAdProduct);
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
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    ⚡ <span className="vl-ad-break-verbose">{formatAdCtaLabel(activePartyAdProduct).replace(/\s*→$/, '')} · </span>{formatAdPriceLabel(activePartyAdProduct)} →
                  </button>
                </div>
                )}
              </div>
            )}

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
                <button
                  type="button"
                  onClick={() => setShowPollCreator((s) => !s)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 9,
                    border: showPollCreator ? '1px solid #F59E0B' : '1px solid #2E3A59',
                    background: showPollCreator ? 'rgba(245, 158, 11, 0.2)' : '#1A233A',
                    color: showPollCreator ? '#FDE68A' : '#E2E8F0',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  📊 Live Poll ({roomPolls.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowCoinsDrawer((s) => !s)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 9,
                    border: showCoinsDrawer ? '1px solid #FACC15' : '1px solid #2E3A59',
                    background: showCoinsDrawer ? 'rgba(245, 158, 11, 0.24)' : '#1A233A',
                    color: showCoinsDrawer ? '#FEF08A' : '#E2E8F0',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  🪙 Coins &amp; Trivia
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

        {/* Synchronized Live Watch Party Polls */}
        {(showPollCreator || roomPolls.length > 0) && (
          <div
            data-vl-watchparty-polls="true"
            style={{
              padding: 14,
              borderRadius: 16,
              background: '#12192D',
              border: '1px solid rgba(251, 191, 36, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontSize: 13.5, fontWeight: 900, color: '#FDE68A' }}>
                📊 Live Room Polls · #{roomCode}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() =>
                    handleCreatePoll('How are we rating this stream so far?', [
                      '🔥 10/10 Classic',
                      '👍 Really Good',
                      '⚡ Switch Next Video',
                    ])
                  }
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    border: '1px solid #334155',
                    background: '#1B2542',
                    color: '#E2E8F0',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ⚡ Quick Rating Poll
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleCreatePoll('What should we watch next together?', [
                      '🎬 Action / Thriller',
                      '🌍 Nollywood / Comedy',
                      '🎧 Music / Concert',
                      '🍽️ Food & Bazaar Drops',
                    ])
                  }
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    border: '1px solid #334155',
                    background: '#1B2542',
                    color: '#E2E8F0',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ⚡ Vote Next Video
                </button>
              </div>
            </div>

            {showPollCreator && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  value={pollQuestionInput}
                  onChange={(e) => setPollQuestionInput(e.target.value)}
                  placeholder="Ask the room a question…"
                  style={{
                    flex: 1,
                    minWidth: 190,
                    padding: '8px 11px',
                    borderRadius: 9,
                    border: '1px solid #334155',
                    background: '#080C17',
                    color: '#F8FAFC',
                    fontSize: 12,
                  }}
                />
                <input
                  value={pollOptionsInput}
                  onChange={(e) => setPollOptionsInput(e.target.value)}
                  placeholder="Options separated by commas"
                  style={{
                    flex: 1,
                    minWidth: 210,
                    padding: '8px 11px',
                    borderRadius: 9,
                    border: '1px solid #334155',
                    background: '#080C17',
                    color: '#F8FAFC',
                    fontSize: 12,
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleCreatePoll()}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 9,
                    border: 'none',
                    background: '#F59E0B',
                    color: '#1E1B08',
                    fontSize: 12,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  Post Poll
                </button>
              </div>
            )}

            {roomPolls.slice(-2).map((poll) => (
              <div
                key={poll.id}
                style={{
                  padding: 11,
                  borderRadius: 12,
                  background: '#0B1020',
                  border: '1px solid #222D4A',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 900, color: '#FFFFFF' }}>{poll.question}</div>
                  <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>
                    {poll.totalVotes} vote{poll.totalVotes === 1 ? '' : 's'}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 6 }}>
                  {poll.options.map((opt) => {
                    const pct = poll.totalVotes > 0 ? Math.round((opt.votes / poll.totalVotes) * 100) : 0;
                    const chosen = poll.myVoteOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleVotePoll(poll.id, opt.id)}
                        style={{
                          position: 'relative',
                          overflow: 'hidden',
                          padding: '8px 10px',
                          borderRadius: 9,
                          border: chosen ? '1.5px solid #10B981' : '1px solid #2A3554',
                          background: '#131B31',
                          color: '#F8FAFC',
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: 'pointer',
                          textAlign: 'left',
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 6,
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: `${pct}%`,
                            background: chosen ? 'rgba(16, 185, 129, 0.28)' : 'rgba(56, 189, 248, 0.16)',
                            pointerEvents: 'none',
                          }}
                        />
                        <span style={{ position: 'relative', zIndex: 1 }}>{opt.label}</span>
                        <span style={{ position: 'relative', zIndex: 1, color: chosen ? '#6EE7B7' : '#94A3B8' }}>
                          {pct}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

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

      {/* Eye-Level Right-Side Expanded 3-Product Live Video Advert Rail beside YouTube Streams in Watch Party */}
      {ytId &&
        smartAdCfg.subscriptionPlan !== 'premium' &&
        partyCommercialPool.length > 0 &&
        (() => {
          const sideAds = pickBalancedContextualAdTrio({
            pool: partyCommercialPool,
            contextText: `${roomCode} ${activeVideo?.caption || ''} ${(activeVideo?.hashtags || []).join(' ')}`,
            stepOffset: partyCornerStep,
            excludeIds: [String(activeVideo?.id || '')],
          });
          if (sideAds.length === 0) return null;
          return (
            <VibeLoopSideAdRail
              ads={sideAds}
              isPlaying={true}
              width={320}
              stickyTop={76}
              dataAttrName="data-vl-watchparty-yt-side-rail"
              onNextBatch={() => setPartyCornerStep((s) => s + 3)}
              onSelectAd={(adItem) => {
                if (!adItem.linkedProduct) return;
                recordSmartAdEvent('click', { cfg: smartAdCfg });
                openPartyProduct(adItem.linkedProduct);
              }}
            />
          );
        })()}
      </div>

      {/* On-Demand Coins, Trivia & Bazaar Redemption Drawer (Hidden by default for zero clutter!) */}
      {showCoinsDrawer && (
        <VibeLoopCoinsAndTriviaBar
          video={activeVideo}
          isPlaying={!partyMainPaused && !partyAdBreakActive}
          onGoToMarket={() => onSelectView('market')}
          onNotify={onNotify}
        />
      )}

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
