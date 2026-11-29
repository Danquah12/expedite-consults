'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import AppNav from '../components/AppNav';
import { uploadMediaFile } from '@/lib/upload-media-client';
import {
  NativeMp4ShareSlot,
  releaseHungShareIframeEarly,
  tryMainWindowMp4Share,
} from '../components/NativeMp4ShareSlot';
import {
  launchDesktopSocialVideoFlow,
  SocialVideoPublisherModal,
  type SocialPlatformId,
  type SocialVideoShareContext,
} from '../components/SocialVideoPublisherModal';
import { EmailInviteModal, type EmailInvitePreset } from '../components/EmailInviteStudio';
import { ActivityBackgroundBar } from '../components/PlatformBackgroundPicker';
import {
  drawImageCover,
  usePlatformBackground,
  VirtualCameraCompositor,
} from '@/lib/platform-backgrounds';
import { drawOfficialVibeLoopCornerWatermark } from '@/lib/vibeloop-branded-share';

interface PodcastChapter {
  timeSec: number;
  title: string;
}

interface PodcastComment {
  id: string;
  authorId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarColor: string;
  body: string;
  createdAt: string;
}

interface PodcastEpisode {
  id: string;
  creatorId: string;
  creatorUsername: string;
  creatorDisplayName: string;
  creatorAvatarColor: string;
  creatorAvatarUrl?: string | null;
  showTitle: string;
  episodeNumber: number;
  title: string;
  description: string;
  category: string;
  mediaKind: 'audio' | 'video';
  mediaUrl?: string | null;
  shareMp4Url?: string | null;
  shareSizeBytes?: number | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  coverUrl?: string | null;
  accentHue: number;
  durationSec: number;
  chapters: PodcastChapter[];
  playsCount: number;
  likesCount: number;
  likedByViewer: boolean;
  comments: PodcastComment[];
  publishedAt: string;
}

const DEFAULT_CATEGORIES = [
  'Tech & AI',
  'News & Politics',
  'Culture & Music',
  'Business & Startups',
  'Education',
  'Comedy & Lifestyle',
];

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const;

function formatClock(rawSec: number): string {
  const s = Math.max(0, Math.floor(Number(rawSec) || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

function formatDateBadge(iso: string): string {
  if (!iso || typeof iso !== 'string') return '';
  const dayPart = iso.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(dayPart) ? dayPart : '';
}

function parseChaptersInput(text: string): PodcastChapter[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: PodcastChapter[] = [];
  for (const line of lines) {
    const m = line.match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s+[-–—:]?\s*(.+)$/);
    if (!m) continue;
    const hrs = m[1] ? parseInt(m[1], 10) : 0;
    const mins = parseInt(m[2], 10);
    const secs = parseInt(m[3], 10);
    const title = m[4].trim();
    if (!title) continue;
    out.push({
      timeSec: hrs * 3600 + mins * 60 + secs,
      title: title.slice(0, 90),
    });
  }
  out.sort((a, b) => a.timeSec - b.timeSec);
  return out;
}

function seedFromId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export default function PodcastsHubPage() {
  const [episodes, setEpisodes] = useState<PodcastEpisode[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [authenticated, setAuthenticated] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Filters & search
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [formatFilter, setFormatFilter] = useState<'all' | 'audio' | 'video'>('all');

  // Active episode & player state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStartedPlayback, setHasStartedPlayback] = useState(false);
  const [audioOnlyMode, setAudioOnlyMode] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [mediaDuration, setMediaDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [socialPublisherCtx, setSocialPublisherCtx] = useState<SocialVideoShareContext | null>(null);
  const [emailInvitePreset, setEmailInvitePreset] = useState<EmailInvitePreset | null>(null);
  const { bgState, activeImageUrl, activeLabel } = usePlatformBackground();
  const studioBgImgRef = useRef<HTMLImageElement | null>(null);
  const activeImageUrlRef = useRef<string | null>(activeImageUrl);
  activeImageUrlRef.current = activeImageUrl;
  const virtualCamEnabledRef = useRef<boolean>(bgState.virtualCamEnabled !== false);
  virtualCamEnabledRef.current = bgState.virtualCamEnabled !== false;
  const virtualCamRef = useRef<VirtualCameraCompositor | null>(null);
  const liveStageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bgImgVersion, setBgImgVersion] = useState(0);
  const [selectedEpMp4File, setSelectedEpMp4File] = useState<File | null>(null);
  const [loadingMp4Share, setLoadingMp4Share] = useState(false);
  const [readyPodcastVideoShare, setReadyPodcastVideoShare] = useState<{
    ep: PodcastEpisode;
    platform: SocialPlatformId;
    file: File;
  } | null>(null);
  const epMp4CacheRef = useRef<Record<string, File>>({});
  const epMp4InflightRef = useRef<Record<string, Promise<File | null> | undefined>>({});
  const recElapsedSecRef = useRef<number>(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [commentDraft, setCommentDraft] = useState('');
  const [guestCommentName, setGuestCommentName] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [shareOrigin, setShareOrigin] = useState('https://noctis.social');

  // Refs for real media & starter Web Audio synth
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const featuredStageRef = useRef<HTMLElement | null>(null);
  const autoPlayEpisodeIdRef = useRef<string | null>(null);
  const playerWaveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const recordedPlayIdsRef = useRef<Set<string>>(new Set());
  const deepLinkAppliedRef = useRef(false);

  // Starter demo episode synth refs (used only when episode.mediaUrl is null)
  const synthCtxRef = useRef<AudioContext | null>(null);
  const synthGainRef = useRef<GainNode | null>(null);
  const synthTimerRef = useRef<number | null>(null);

  // Studio Modal state
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<'record' | 'upload'>('record');
  const [studioMediaKind, setStudioMediaKind] = useState<'audio' | 'video'>('audio');
  const [studioStreamReady, setStudioStreamReady] = useState(false);
  const [recState, setRecState] = useState<'idle' | 'recording' | 'paused' | 'recorded'>('idle');
  const [recElapsedSec, setRecElapsedSec] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState<string | null>(null);
  const [probedDurationSec, setProbedDurationSec] = useState(0);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);

  // Studio metadata inputs
  const [epShowTitle, setEpShowTitle] = useState('');
  const [epNumber, setEpNumber] = useState('1');
  const [epTitle, setEpTitle] = useState('');
  const [epCategory, setEpCategory] = useState('Tech & AI');
  const [epDescription, setEpDescription] = useState('');
  const [epChaptersText, setEpChaptersText] = useState('00:00 Intro & Welcome');
  const [publishing, setPublishing] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [studioError, setStudioError] = useState<string | null>(null);

  // Studio recording refs
  const liveStreamRef = useRef<MediaStream | null>(null);
  const liveVideoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const liveWaveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);
  const recClockIntervalRef = useRef<any>(null);
  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const micAnimFrameRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(window.location.origin);
      setShareOrigin(isLocal ? 'https://noctis.social' : window.location.origin);
      try {
        const savedGuest = localStorage.getItem('vl_guest_comment_name') || '';
        if (savedGuest) setGuestCommentName(savedGuest);
      } catch {}
      const sp = new URLSearchParams(window.location.search);
      const qParam = sp.get('q');
      if (qParam) {
        setQuery(qParam);
        setDebouncedQuery(qParam);
      }
      if (sp.get('studio') === '1') {
        setStudioOpen(true);
      }
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 260);
    return () => clearTimeout(t);
  }, [query]);

  const loadEpisodes = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        category: categoryFilter,
        mediaKind: formatFilter,
        q: debouncedQuery,
      });
      const res = await fetch(`/api/v1/podcasts?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data.episodes)) {
        setEpisodes(data.episodes);
        if (!deepLinkAppliedRef.current && typeof window !== 'undefined') {
          deepLinkAppliedRef.current = true;
          const epParam = new URLSearchParams(window.location.search).get('ep');
          if (epParam && data.episodes.some((e: PodcastEpisode) => e.id === epParam)) {
            setSelectedId(epParam);
          } else if (data.episodes.length > 0) {
            setSelectedId((prev) => prev || data.episodes[0].id);
          }
        } else if (data.episodes.length > 0) {
          setSelectedId((prev) =>
            prev && data.episodes.some((e: PodcastEpisode) => e.id === prev)
              ? prev
              : data.episodes[0].id
          );
        }
      }
      if (Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(data.categories);
      }
      setAuthenticated(Boolean(data.authenticated));
      setProfile(data.profile || null);
      setUnreadCount(Number(data.unreadCount) || 0);
      if (data.profile && !epShowTitle) {
        setEpShowTitle(`${data.profile.displayName || data.profile.username} Show`);
      }
    } catch {
      notify('Could not load podcast episodes.');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, formatFilter, debouncedQuery, notify, epShowTitle]);

  useEffect(() => {
    loadEpisodes();
  }, [loadEpisodes]);

  const selectedEpisode = useMemo(
    () => episodes.find((e) => e.id === selectedId) || episodes[0] || null,
    [episodes, selectedId]
  );

  const effectiveDuration = useMemo(() => {
    if (mediaDuration > 0 && Number.isFinite(mediaDuration)) return mediaDuration;
    return selectedEpisode?.durationSec || 60;
  }, [mediaDuration, selectedEpisode]);

  const isVideoStageActive = Boolean(
    selectedEpisode &&
      selectedEpisode.mediaKind === 'video' &&
      selectedEpisode.mediaUrl &&
      !audioOnlyMode
  );

  const getActiveMediaElement = useCallback((): HTMLMediaElement | null => {
    if (!selectedEpisode?.mediaUrl) return null;
    if (selectedEpisode.mediaKind === 'video' && !audioOnlyMode) {
      return videoElRef.current;
    }
    return audioElRef.current;
  }, [selectedEpisode, audioOnlyMode]);

  const stopStarterSynth = useCallback(() => {
    if (synthTimerRef.current !== null) {
      cancelAnimationFrame(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (synthCtxRef.current) {
      try {
        synthCtxRef.current.close();
      } catch {}
      synthCtxRef.current = null;
      synthGainRef.current = null;
    }
  }, []);

  const startStarterSynth = useCallback(
    (hue = 252) => {
      stopStarterSynth();
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.value = isMuted ? 0 : Math.max(0.01, volume * 0.08);
        master.connect(ctx.destination);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 540;
        filter.connect(master);

        const baseFreq = 130.81 + ((hue % 5) * 14);
        for (const ratio of [1, 1.25, 1.5]) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = baseFreq * ratio;
          osc.connect(filter);
          osc.start();
        }
        synthCtxRef.current = ctx;
        synthGainRef.current = master;
      } catch {
        // Headless or restricted audio policy — visual playback clock still runs smoothly
      }
    },
    [isMuted, stopStarterSynth, volume]
  );

  // Keep volume / mute / playbackRate synced
  useEffect(() => {
    if (synthGainRef.current) {
      synthGainRef.current.gain.value = isMuted ? 0 : Math.max(0, volume * 0.08);
    }
    for (const el of [audioElRef.current, videoElRef.current]) {
      if (el) {
        el.muted = isMuted;
        el.volume = Math.max(0, Math.min(1, volume));
        el.playbackRate = playbackRate;
      }
    }
  }, [isMuted, volume, playbackRate, isVideoStageActive]);

  // Starter demo episode clock loop when mediaUrl === null
  useEffect(() => {
    if (!isPlaying || !selectedEpisode || selectedEpisode.mediaUrl) {
      if (synthTimerRef.current !== null) {
        cancelAnimationFrame(synthTimerRef.current);
        synthTimerRef.current = null;
      }
      return;
    }
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, (now - lastTs) / 1000) * playbackRate;
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= selectedEpisode.durationSec) {
          setIsPlaying(false);
          stopStarterSynth();
          return 0;
        }
        return next;
      });
      synthTimerRef.current = requestAnimationFrame(tick);
    };
    synthTimerRef.current = requestAnimationFrame(tick);
    return () => {
      if (synthTimerRef.current !== null) {
        cancelAnimationFrame(synthTimerRef.current);
        synthTimerRef.current = null;
      }
    };
  }, [isPlaying, selectedEpisode, playbackRate, stopStarterSynth]);

  // Reset media state on episode switch (and auto-play if user clicked an episode card below)
  useEffect(() => {
    stopStarterSynth();
    if (audioElRef.current) audioElRef.current.pause();
    if (videoElRef.current) videoElRef.current.pause();
    setCurrentTime(0);
    setMediaDuration(selectedEpisode?.durationSec || 0);
    setAudioOnlyMode(false);

    if (selectedEpisode && autoPlayEpisodeIdRef.current === selectedEpisode.id) {
      if (selectedEpisode.mediaUrl) {
        const targetEl =
          selectedEpisode.mediaKind === 'video' ? videoElRef.current : audioElRef.current;
        if (targetEl) {
          targetEl.currentTime = 0;
          targetEl.playbackRate = playbackRate;
          targetEl.muted = isMuted;
          targetEl.volume = Math.max(0, Math.min(1, volume));
          targetEl
            .play()
            .then(() => {
              setIsPlaying(true);
              autoPlayEpisodeIdRef.current = null;
            })
            .catch(() => {
              // onCanPlay handler will retry once buffered
            });
        }
      } else {
        autoPlayEpisodeIdRef.current = null;
        startStarterSynth(selectedEpisode.accentHue);
        setIsPlaying(true);
      }
    } else {
      setIsPlaying(false);
    }
  }, [selectedEpisode?.id, stopStarterSynth, playbackRate, isMuted, volume, startStarterSynth, selectedEpisode]);

  useEffect(() => {
    return () => {
      stopStarterSynth();
    };
  }, [stopStarterSynth]);

  // Draw animated studio waveform on player canvas
  useEffect(() => {
    const canvas = playerWaveCanvasRef.current;
    if (!canvas || !selectedEpisode) return;
    let rafId: number | null = null;
    const seed = seedFromId(selectedEpisode.id);

    const renderFrame = (ts: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(56, Math.floor(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const bars = 68;
      const gap = 3;
      const barW = Math.max(2, (w - gap * (bars - 1)) / bars);
      const progress = effectiveDuration > 0 ? Math.min(1, Math.max(0, currentTime / effectiveDuration)) : 0;

      for (let i = 0; i < bars; i++) {
        const base =
          0.24 +
          0.36 * Math.abs(Math.sin((i + (seed % 19)) * 0.41)) +
          0.26 * Math.abs(Math.cos((i * 1.7 + (seed % 31)) * 0.23));
        const anim = isPlaying
          ? 0.72 + 0.36 * Math.sin(ts * 0.008 + i * 0.55) * Math.cos(ts * 0.0045 - i * 0.2)
          : 1;
        const amp = Math.min(0.95, Math.max(0.14, base * anim));
        const bh = Math.round(amp * (h - 8));
        const x = i * (barW + gap);
        const y = Math.round((h - bh) / 2);
        const played = i / bars <= progress;

        if (played) {
          const grad = ctx.createLinearGradient(0, y, 0, y + bh);
          grad.addColorStop(0, '#5EEAD4');
          grad.addColorStop(1, '#7466F5');
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = isPlaying ? '#363E59' : '#2A3045';
        }
        ctx.beginPath();
        ctx.roundRect(x, y, barW, bh, 3);
        ctx.fill();
      }

      if (isPlaying) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [selectedEpisode, isPlaying, currentTime, effectiveDuration]);

  const recordEpisodePlayOnce = useCallback((episodeId: string) => {
    if (recordedPlayIdsRef.current.has(episodeId)) return;
    recordedPlayIdsRef.current.add(episodeId);
    fetch('/api/v1/podcasts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'record_play', episodeId }),
    })
      .then((r) => r.json())
      .then((out) => {
        if (out?.ok && typeof out.playsCount === 'number') {
          setEpisodes((prev) =>
            prev.map((e) => (e.id === episodeId ? { ...e, playsCount: out.playsCount } : e))
          );
        }
      })
      .catch(() => {});
  }, []);

  const togglePlayPause = useCallback(async () => {
    if (!selectedEpisode) return;
    setHasStartedPlayback(true);
    const mediaEl = getActiveMediaElement();

    if (isPlaying) {
      if (mediaEl) mediaEl.pause();
      stopStarterSynth();
      setIsPlaying(false);
      return;
    }

    recordEpisodePlayOnce(selectedEpisode.id);
    if (mediaEl) {
      mediaEl.playbackRate = playbackRate;
      mediaEl.muted = isMuted;
      mediaEl.volume = volume;
      try {
        await mediaEl.play();
        setIsPlaying(true);
      } catch {
        notify('Tap Play again to start audio playback.');
      }
    } else {
      startStarterSynth(selectedEpisode.accentHue);
      setIsPlaying(true);
    }
  }, [
    selectedEpisode,
    getActiveMediaElement,
    isPlaying,
    stopStarterSynth,
    recordEpisodePlayOnce,
    playbackRate,
    isMuted,
    volume,
    notify,
    startStarterSynth,
  ]);

  const seekTo = useCallback(
    (targetSec: number) => {
      const clamped = Math.max(0, Math.min(effectiveDuration, targetSec));
      setCurrentTime(clamped);
      const mediaEl = getActiveMediaElement();
      if (mediaEl) {
        try {
          mediaEl.currentTime = clamped;
        } catch {}
      }
    },
    [effectiveDuration, getActiveMediaElement]
  );

  const selectAndPlayEpisode = useCallback(
    (ep: PodcastEpisode) => {
      if (typeof window !== 'undefined') {
        if (featuredStageRef.current) {
          featuredStageRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
      if (selectedEpisode?.id === ep.id) {
        if (!isPlaying) {
          togglePlayPause();
        }
        return;
      }
      stopStarterSynth();
      if (audioElRef.current) audioElRef.current.pause();
      if (videoElRef.current) videoElRef.current.pause();
      autoPlayEpisodeIdRef.current = ep.id;
      setSelectedId(ep.id);
      setHasStartedPlayback(true);
      setCurrentTime(0);
      setMediaDuration(ep.durationSec || 60);
      setAudioOnlyMode(false);
      recordEpisodePlayOnce(ep.id);
    },
    [selectedEpisode?.id, isPlaying, togglePlayPause, stopStarterSynth, recordEpisodePlayOnce]
  );

  const handleToggleAudioOnly = useCallback(() => {
    const savedTime = currentTime;
    const wasPlaying = isPlaying;
    if (audioElRef.current) audioElRef.current.pause();
    if (videoElRef.current) videoElRef.current.pause();
    const nextAudioOnly = !audioOnlyMode;
    setAudioOnlyMode(nextAudioOnly);
    setTimeout(() => {
      const nextEl = nextAudioOnly ? audioElRef.current : videoElRef.current;
      if (nextEl) {
        try {
          nextEl.currentTime = savedTime;
        } catch {}
        if (wasPlaying) {
          nextEl.play().catch(() => {});
        }
      }
    }, 50);
  }, [audioOnlyMode, currentTime, isPlaying]);

  const handleToggleLike = async (ep: PodcastEpisode) => {
    const res = await fetch('/api/v1/podcasts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_like', episodeId: ep.id }),
    });
    const out = await res.json();
    if (!res.ok) {
      notify(out.error || 'Sign in first to like podcast episodes.');
      return;
    }
    setEpisodes((prev) =>
      prev.map((item) =>
        item.id === ep.id
          ? { ...item, likedByViewer: out.likedByViewer, likesCount: out.likesCount }
          : item
      )
    );
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEpisode || !commentDraft.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      let guestClientId = 'guest';
      try {
        guestClientId = localStorage.getItem('vl_guest_client_id') || '';
        if (!guestClientId) {
          guestClientId = `gc-${Math.random().toString(36).slice(2, 10)}`;
          localStorage.setItem('vl_guest_client_id', guestClientId);
        }
        if (guestCommentName.trim()) {
          localStorage.setItem('vl_guest_comment_name', guestCommentName.trim());
        }
      } catch {}

      const res = await fetch('/api/v1/podcasts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_comment',
          episodeId: selectedEpisode.id,
          body: commentDraft.trim(),
          guestName: guestCommentName.trim() || 'Guest Listener',
          guestClientId,
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        notify(out.error || 'Could not post comment.');
        return;
      }
      setCommentDraft('');
      setEpisodes((prev) =>
        prev.map((item) =>
          item.id === selectedEpisode.id
            ? { ...item, comments: [...(item.comments || []), out.comment] }
            : item
        )
      );
      notify('Comment posted!');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteEpisode = async (ep: PodcastEpisode) => {
    if (!window.confirm(`Delete podcast episode "${ep.title}"?`)) return;
    const res = await fetch('/api/v1/podcasts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_episode', episodeId: ep.id }),
    });
    const out = await res.json();
    if (!res.ok) {
      notify(out.error || 'Could not delete episode.');
      return;
    }
    notify('Episode deleted.');
    setEpisodes((prev) => {
      const remaining = prev.filter((x) => x.id !== ep.id);
      if (selectedId === ep.id) {
        setSelectedId(remaining[0]?.id || null);
      }
      return remaining;
    });
  };

  const getEpisodeShareUrl = (ep: PodcastEpisode) =>
    `${shareOrigin}/p/${encodeURIComponent(ep.id)}`;

  const getShareablePodcastVideoUrl = (ep: PodcastEpisode | null | undefined): string | null => {
    if (!ep || ep.mediaKind !== 'video') return null;
    if (ep.shareMp4Url) return ep.shareMp4Url;
    if (!ep.mediaUrl) return null;
    if (ep.sizeBytes && ep.sizeBytes > 49 * 1024 * 1024) return null;
    return ep.mediaUrl;
  };

  const prewarmPodcastMp4 = useCallback(async (ep: PodcastEpisode): Promise<File | null> => {
    if (!ep || ep.mediaKind !== 'video' || !ep.mediaUrl) return null;
    if (epMp4CacheRef.current[ep.id]) return epMp4CacheRef.current[ep.id];
    const inflight = epMp4InflightRef.current[ep.id];
    if (inflight) return inflight;

    const dlName = `VibeLoop-Podcast-@${ep.creatorUsername}-${ep.id}.mp4`;
    const p = (async () => {
      try {
        let watermarkedUrl =
          ep.shareMp4Url && ep.shareMp4Url.includes('-vlwm-') ? ep.shareMp4Url : null;

        if (!watermarkedUrl) {
          const wmRes = await fetch('/api/v1/media/watermark', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ podcastId: ep.id }),
          });
          if (wmRes.ok) {
            const wmJson = await wmRes.json();
            if (wmJson?.shareMp4Url) {
              watermarkedUrl = wmJson.shareMp4Url;
              setEpisodes((prev) =>
                prev.map((item) =>
                  item.id === ep.id ? { ...item, shareMp4Url: wmJson.shareMp4Url } : item
                )
              );
            }
          }
        }

        if (!watermarkedUrl) return null;
        const r = await fetch(watermarkedUrl);
        if (!r.ok) return null;
        const blob = await r.blob();
        if (blob && blob.size > 0 && blob.size <= 49.5 * 1024 * 1024) {
          const f = new File([blob], dlName, { type: 'video/mp4', lastModified: Date.now() });
          epMp4CacheRef.current[ep.id] = f;
          return f;
        }
        return null;
      } catch {
        return null;
      } finally {
        delete epMp4InflightRef.current[ep.id];
      }
    })();

    epMp4InflightRef.current[ep.id] = p;
    return p;
  }, []);

  const handleCopyEpisodeLink = async (ep: PodcastEpisode) => {
    const url = getEpisodeShareUrl(ep);
    try {
      await navigator.clipboard.writeText(url);
      notify('🔗 Podcast video link copied!');
    } catch {
      notify(url);
    }
  };

  useEffect(() => {
    setReadyPodcastVideoShare(null);
    if (!selectedEpisode || selectedEpisode.mediaKind !== 'video') {
      setSelectedEpMp4File(null);
      return;
    }
    const cached = epMp4CacheRef.current[selectedEpisode.id] || null;
    if (cached) {
      setSelectedEpMp4File(cached);
      return;
    }
    setSelectedEpMp4File(null);
    let cancelled = false;
    prewarmPodcastMp4(selectedEpisode).then((f) => {
      if (!cancelled && f) {
        setSelectedEpMp4File(f);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    selectedEpisode?.id,
    selectedEpisode?.mediaUrl,
    selectedEpisode?.shareMp4Url,
    selectedEpisode?.mediaKind,
    prewarmPodcastMp4,
  ]);

  const handleShareEpisodeToPlatform = (ep: PodcastEpisode, platform: SocialPlatformId) => {
    setReadyPodcastVideoShare(null);
    const url = getEpisodeShareUrl(ep);
    const captionOnly = `${ep.showTitle} (Ep. ${ep.episodeNumber}): ${ep.title} #VibeLoopPodcasts\n@${ep.creatorUsername} on VibeLoop`;
    const dlName = `VibeLoop-Podcast-@${ep.creatorUsername}-${ep.id}.mp4`;
    const watermarkedMediaUrl =
      ep.mediaKind === 'video'
        ? ep.shareMp4Url && ep.shareMp4Url.includes('-vlwm-')
          ? ep.shareMp4Url
          : ep.mediaUrl || `/api/v1/media/watermark?podcastId=${encodeURIComponent(ep.id)}`
        : '';

    const ctx: SocialVideoShareContext = {
      platform,
      videoId: '',
      podcastId: ep.id,
      creatorUsername: ep.creatorUsername,
      creatorDisplayName: ep.creatorDisplayName,
      headlineTitle: ep.title,
      subtitleLine: `${ep.showTitle} · Ep. ${ep.episodeNumber} · ${ep.category}`,
      descriptionLine: ep.description,
      badgeLabel:
        ep.mediaKind === 'video'
          ? `▶ HD VIDEO PODCAST · ${formatClock(ep.durationSec)}`
          : `🎧 AUDIO PODCAST · ${formatClock(ep.durationSec)}`,
      durationSec: ep.durationSec,
      ogCardUrl: `${shareOrigin}/api/v1/og/podcast/${encodeURIComponent(ep.id)}`,
      captionOnly,
      publicVideoLink: url,
      dlFileName: dlName,
      mp4File: selectedEpMp4File || epMp4CacheRef.current[ep.id] || null,
      mediaUrl: watermarkedMediaUrl,
    };

    // Launch Podcast Video (.MP4) Share Modal (never copies or shares a static card image!)
    releaseHungShareIframeEarly(true);
    setSocialPublisherCtx(ctx);
    notify(
      `🎬 Ready to share the actual VibeLoop-Watermarked Podcast Video (.MP4) to ${
        platform.charAt(0).toUpperCase() + platform.slice(1)
      }!`
    );
  };

  // ================= STUDIO RECORDER & UPLOAD LOGIC =================
  const stopStudioHardware = useCallback(() => {
    if (recClockIntervalRef.current) {
      clearInterval(recClockIntervalRef.current);
      recClockIntervalRef.current = null;
    }
    if (micAnimFrameRef.current !== null) {
      cancelAnimationFrame(micAnimFrameRef.current);
      micAnimFrameRef.current = null;
    }
    if (micAudioCtxRef.current) {
      try {
        micAudioCtxRef.current.close();
      } catch {}
      micAudioCtxRef.current = null;
    }
    if (liveStreamRef.current) {
      for (const track of liveStreamRef.current.getTracks()) {
        track.stop();
      }
      liveStreamRef.current = null;
    }
    if (virtualCamRef.current) {
      try {
        virtualCamRef.current.stop();
      } catch {}
      virtualCamRef.current = null;
    }
    setStudioStreamReady(false);
    setMicLevel(0);
  }, []);

  const closeStudioModal = useCallback(() => {
    stopStudioHardware();
    setStudioOpen(false);
    setStudioError(null);
  }, [stopStudioHardware]);

  useEffect(() => {
    return () => {
      stopStudioHardware();
    };
  }, [stopStudioHardware]);

  const startStudioMonitor = async (kind: 'audio' | 'video') => {
    setStudioError(null);
    stopStudioHardware();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video:
          kind === 'video'
            ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }
            : false,
      });
      liveStreamRef.current = stream;
      setStudioStreamReady(true);

      if (kind === 'video' && liveVideoPreviewRef.current) {
        liveVideoPreviewRef.current.srcObject = stream;
        liveVideoPreviewRef.current.play().catch(() => {});
      }

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        micAudioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        src.connect(analyser);
        const freqData = new Uint8Array(analyser.frequencyBinCount);

        const drawMeter = () => {
          analyser.getByteFrequencyData(freqData);
          let sum = 0;
          for (let i = 0; i < freqData.length; i++) sum += freqData[i];
          const avg = sum / (freqData.length * 255);
          setMicLevel(Math.min(100, Math.round(avg * 220)));

          const canvas = liveWaveCanvasRef.current;
          if (canvas) {
            const c = canvas.getContext('2d');
            if (c) {
              const w = canvas.width;
              const h = canvas.height;
              c.clearRect(0, 0, w, h);
              const bars = 40;
              const bw = Math.max(3, (w - (bars - 1) * 3) / bars);
              for (let i = 0; i < bars; i++) {
                const v = (freqData[i % freqData.length] || 8) / 255;
                const bh = Math.max(6, Math.round(v * (h - 8)));
                c.fillStyle = v > 0.55 ? '#5EEAD4' : '#7466F5';
                c.beginPath();
                c.roundRect(i * (bw + 3), Math.round((h - bh) / 2), bw, bh, 3);
                c.fill();
              }
            }
          }
          micAnimFrameRef.current = requestAnimationFrame(drawMeter);
        };
        micAnimFrameRef.current = requestAnimationFrame(drawMeter);
      }
    } catch (err: any) {
      setStudioError(
        err?.message ||
          'Could not access microphone/camera. Please allow browser permissions or use the Upload File tab.'
      );
    }
  };

  useEffect(() => {
    if (studioStreamReady && studioMediaKind === 'video' && liveVideoPreviewRef.current && liveStreamRef.current) {
      liveVideoPreviewRef.current.srcObject = liveStreamRef.current;
      liveVideoPreviewRef.current.play().catch(() => {});
    }
  }, [studioStreamReady, studioMediaKind]);

  // Keep studio background image & VirtualCameraCompositor synced in real time (even mid-recording!)
  useEffect(() => {
    if (!activeImageUrl) {
      studioBgImgRef.current = null;
      virtualCamRef.current?.setBackgroundImage(null);
      setBgImgVersion((v) => v + 1);
      return;
    }
    virtualCamRef.current?.setBackgroundImage(activeImageUrl);
    const img = new Image();
    if (!activeImageUrl.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      studioBgImgRef.current = img;
      setBgImgVersion((v) => v + 1);
    };
    img.onerror = () => {
      if (activeImageUrl.startsWith('data:')) return;
      const retry = new Image();
      retry.onload = () => {
        studioBgImgRef.current = retry;
        setBgImgVersion((v) => v + 1);
      };
      retry.src = activeImageUrl;
    };
    img.src = activeImageUrl;
  }, [activeImageUrl]);

  // Start/stop VirtualCameraCompositor when Video Podcast camera stream is active
  useEffect(() => {
    if (!studioOpen || studioTab !== 'record' || studioMediaKind !== 'video' || !studioStreamReady) {
      if (virtualCamRef.current) {
        virtualCamRef.current.stop();
        virtualCamRef.current = null;
      }
      return;
    }
    const vidEl = liveVideoPreviewRef.current;
    if (!vidEl) return;
    const comp = new VirtualCameraCompositor(1280, 720);
    virtualCamRef.current = comp;
    comp.start(vidEl, activeImageUrlRef.current);
    return () => {
      comp.stop();
      if (virtualCamRef.current === comp) {
        virtualCamRef.current = null;
      }
    };
  }, [studioOpen, studioTab, studioMediaKind, studioStreamReady]);

  // 30fps Live Podcast Studio Stage Compositor (renders selected background + virtual camera segmentation + watermark)
  useEffect(() => {
    if (!studioOpen || studioTab !== 'record' || studioMediaKind !== 'video' || recState === 'recorded') {
      return;
    }
    let rafId: number | null = null;
    const creatorTag = profile?.username || 'vibeloop';

    const drawStage = () => {
      const cnv = liveStageCanvasRef.current;
      if (cnv) {
        const ctx = cnv.getContext('2d');
        if (ctx) {
          const cw = cnv.width;
          const ch = cnv.height;
          ctx.save();
          const bgImg = studioBgImgRef.current;
          const hasBg = Boolean(activeImageUrlRef.current && bgImg && bgImg.complete && bgImg.naturalWidth > 0);
          const vid = liveVideoPreviewRef.current;
          const comp = virtualCamRef.current;
          const camReady = Boolean(vid && vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0);
          const useSegmented = Boolean(camReady && hasBg && virtualCamEnabledRef.current && comp && comp.hasSegmentedFrame);

          if (useSegmented && comp) {
            // comp.canvas already contains the fixed upper-wall studio backdrop + eroded/stabilized speaker
            ctx.drawImage(comp.canvas, 0, 0, cw, ch);
          } else {
            ctx.fillStyle = '#020B1C';
            ctx.fillRect(0, 0, cw, ch);
            if (hasBg && bgImg) {
              drawImageCover(
                ctx,
                bgImg,
                {
                  x: Math.round(cw * 0.08),
                  y: Math.round(ch * 0.01),
                  width: Math.round(cw * 0.84),
                  height: Math.round(ch * 0.48),
                },
                'contain'
              );
            }

            if (camReady && vid) {
              if (hasBg) {
                // Picture-in-Stage framing so selected studio backdrop is clearly visible above the camera feed
                const boxW = Math.round(cw * 0.62);
                const boxH = Math.round(ch * 0.54);
                const bx = Math.round((cw - boxW) / 2);
                const by = ch - boxH - 14;
                ctx.save();
                ctx.beginPath();
                ctx.roundRect(bx, by, boxW, boxH, 18);
                ctx.clip();
                const sc = Math.min(boxW / vid.videoWidth, boxH / vid.videoHeight);
                const dw = vid.videoWidth * sc;
                const dh = vid.videoHeight * sc;
                ctx.translate(bx + boxW, by);
                ctx.scale(-1, 1);
                ctx.drawImage(vid, (boxW - dw) / 2, boxH - dh, dw, dh);
                ctx.restore();
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.roundRect(bx, by, boxW, boxH, 18);
                ctx.stroke();
              } else {
                // Default Dark uncropped mirrored camera
                const sc = Math.min(cw / vid.videoWidth, ch / vid.videoHeight);
                const dw = vid.videoWidth * sc;
                const dh = vid.videoHeight * sc;
                ctx.save();
                ctx.translate(cw, 0);
                ctx.scale(-1, 1);
                ctx.drawImage(vid, (cw - dw) / 2, ch - dh, dw, dh);
                ctx.restore();
              }
            }
          }

          drawOfficialVibeLoopCornerWatermark(ctx, cw, ch, creatorTag);
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(drawStage);
    };

    rafId = requestAnimationFrame(drawStage);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [studioOpen, studioTab, studioMediaKind, recState, profile?.username, bgImgVersion, bgState.virtualCamEnabled]);

  const startStudioRecording = async () => {
    setStudioError(null);
    if (!liveStreamRef.current) {
      await startStudioMonitor(studioMediaKind);
    }
    const stream = liveStreamRef.current;
    if (!stream) return;

    const candidates =
      studioMediaKind === 'video'
        ? [
            'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
            'video/mp4;codecs=avc1,mp4a.40.2',
            'video/mp4;codecs=avc1',
            'video/mp4',
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm',
          ]
        : ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];

    let chosenMime = '';
    for (const c of candidates) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c)) {
        chosenMime = c;
        break;
      }
    }

    recChunksRef.current = [];
    const recOpts: MediaRecorderOptions = {
      ...(chosenMime ? { mimeType: chosenMime } : {}),
      ...(studioMediaKind === 'video'
        ? { videoBitsPerSecond: 1_200_000, audioBitsPerSecond: 128_000 }
        : { audioBitsPerSecond: 96_000 }),
    };

    // For Video Podcasts, record directly from the live 1280x720 Studio Stage Canvas (with virtual background + watermark!)
    let recordTargetStream: MediaStream = stream;
    if (studioMediaKind === 'video') {
      try {
        const stageCanvas = liveStageCanvasRef.current;
        if (stageCanvas && typeof stageCanvas.captureStream === 'function') {
          const canvasStream = stageCanvas.captureStream(30);
          for (const aTrack of stream.getAudioTracks()) {
            canvasStream.addTrack(aTrack);
          }
          recordTargetStream = canvasStream;
        }
      } catch {
        recordTargetStream = stream;
      }
    }

    const rec = new MediaRecorder(recordTargetStream, recOpts);
    recorderRef.current = rec;

    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        recChunksRef.current.push(ev.data);
      }
    };

    rec.onstop = () => {
      const baseMime = (rec.mimeType || chosenMime || (studioMediaKind === 'video' ? 'video/webm' : 'audio/webm'))
        .split(';')[0]
        .trim();
      const ext = baseMime.includes('mp4')
        ? studioMediaKind === 'video'
          ? 'mp4'
          : 'm4a'
        : baseMime.includes('ogg')
        ? 'ogg'
        : 'webm';
      const blob = new Blob(recChunksRef.current, { type: baseMime });
      const file = new File([blob], `podcast-${Date.now()}.${ext}`, { type: baseMime });
      if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
      const localUrl = URL.createObjectURL(file);
      setMediaFile(file);
      setMediaPreviewUrl(localUrl);
      setProbedDurationSec((prev) => Math.max(1, recElapsedSecRef.current || prev || 10));
      setRecState('recorded');
      stopStudioHardware();
    };

    recElapsedSecRef.current = 0;
    setRecElapsedSec(0);
    rec.start(1000);
    setRecState('recording');
    if (recClockIntervalRef.current) clearInterval(recClockIntervalRef.current);
    recClockIntervalRef.current = setInterval(() => {
      recElapsedSecRef.current += 1;
      setRecElapsedSec(recElapsedSecRef.current);
    }, 1000);
  };

  const pauseOrResumeRecording = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      setRecState('paused');
      if (recClockIntervalRef.current) {
        clearInterval(recClockIntervalRef.current);
        recClockIntervalRef.current = null;
      }
    } else if (rec.state === 'paused') {
      rec.resume();
      setRecState('recording');
      recClockIntervalRef.current = setInterval(() => {
        recElapsedSecRef.current += 1;
        setRecElapsedSec(recElapsedSecRef.current);
      }, 1000);
    }
  };

  const finishStudioRecording = () => {
    if (recClockIntervalRef.current) {
      clearInterval(recClockIntervalRef.current);
      recClockIntervalRef.current = null;
    }
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
  };

  const resetStudioTake = () => {
    if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    setMediaFile(null);
    setMediaPreviewUrl(null);
    setProbedDurationSec(0);
    setRecElapsedSec(0);
    setRecState('idle');
  };

  const handleSelectUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setStudioError(null);
    if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    const nameLower = f.name.toLowerCase();
    const isVid =
      f.type.startsWith('video/') || /\.(mp4|mov)$/i.test(nameLower);
    const detectedKind: 'audio' | 'video' = isVid ? 'video' : 'audio';
    setStudioMediaKind(detectedKind);
    setMediaFile(f);
    const localUrl = URL.createObjectURL(f);
    setMediaPreviewUrl(localUrl);
    if (!epTitle.trim()) {
      const stem = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      if (stem.length >= 2) setEpTitle(stem.slice(0, 120));
    }

    // Probe media duration accurately
    const probeEl = document.createElement(detectedKind === 'video' ? 'video' : 'audio');
    probeEl.preload = 'metadata';
    probeEl.onloadedmetadata = () => {
      if (Number.isFinite(probeEl.duration) && probeEl.duration > 0) {
        setProbedDurationSec(Math.round(probeEl.duration));
      }
    };
    probeEl.src = localUrl;
  };

  const handleSelectCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
    setCoverFile(f);
    setCoverPreviewUrl(URL.createObjectURL(f));
  };

  const handlePublishPodcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (publishing) return;
    setStudioError(null);

    if (!authenticated) {
      setStudioError('Please sign in first to publish your podcast episode.');
      return;
    }
    if (!mediaFile) {
      setStudioError('Please record a studio take or select an audio/video file first.');
      return;
    }
    if (epTitle.trim().length < 2) {
      setStudioError('Please enter an episode title (at least 2 characters).');
      return;
    }

    setPublishing(true);
    setUploadPct(5);
    try {
      // Never use the page wallpaper (/backgrounds/...) as episode coverUrl — capture a real speaker frame instead!
      let uploadedCoverUrl: string | null = null;
      if (coverFile) {
        const cov = await uploadMediaFile(coverFile, {
          filename: coverFile.name,
        });
        uploadedCoverUrl = cov.videoUrl;
      } else if (studioMediaKind === 'video' && !uploadedCoverUrl) {
        // Automatically capture an HD speaker frame thumbnail from the video so coverUrl is never null!
        try {
          const frameFile = await new Promise<File | null>((resolve) => {
            const v = document.createElement('video');
            v.muted = true;
            v.playsInline = true;
            const objUrl = URL.createObjectURL(mediaFile);
            const done = (f: File | null) => {
              URL.revokeObjectURL(objUrl);
              resolve(f);
            };
            const timer = setTimeout(() => done(null), 6000);
            v.onloadeddata = () => {
              v.currentTime = Math.min(2, Math.max(0.1, (v.duration || 2) * 0.15));
            };
            v.onseeked = () => {
              clearTimeout(timer);
              try {
                const c = document.createElement('canvas');
                c.width = 1280;
                c.height = 720;
                const ctx = c.getContext('2d');
                if (!ctx) return done(null);
                ctx.fillStyle = '#030E24';
                ctx.fillRect(0, 0, 1280, 720);
                const s = Math.min(1280 / (v.videoWidth || 1280), 720 / (v.videoHeight || 720));
                const dw = (v.videoWidth || 1280) * s;
                const dh = (v.videoHeight || 720) * s;
                ctx.drawImage(v, (1280 - dw) / 2, (720 - dh) / 2, dw, dh);
                c.toBlob(
                  (b) =>
                    done(
                      b ? new File([b], `podcast-cover-${Date.now()}.jpg`, { type: 'image/jpeg' }) : null
                    ),
                  'image/jpeg',
                  0.88
                );
              } catch {
                done(null);
              }
            };
            v.onerror = () => {
              clearTimeout(timer);
              done(null);
            };
            v.src = objUrl;
          });
          if (frameFile) {
            const cov = await uploadMediaFile(frameFile, { filename: frameFile.name });
            uploadedCoverUrl = cov.videoUrl;
          }
        } catch {}
      }

      const uploadedMedia = await uploadMediaFile(mediaFile, {
        filename: mediaFile.name,
        onProgress: (pct) => setUploadPct(pct),
      });

      const parsedChapters = parseChaptersInput(epChaptersText);
      const durationSec = Math.max(1, probedDurationSec || recElapsedSec || 60);

      const res = await fetch('/api/v1/podcasts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish_episode',
          showTitle: epShowTitle.trim(),
          episodeNumber: Math.max(1, parseInt(epNumber, 10) || 1),
          title: epTitle.trim(),
          description: epDescription.trim(),
          category: epCategory,
          mediaKind: studioMediaKind,
          mediaUrl: uploadedMedia.videoUrl,
          mimeType: uploadedMedia.mimeType,
          sizeBytes: uploadedMedia.sizeBytes,
          coverUrl: uploadedCoverUrl,
          durationSec,
          accentHue: (seedFromId(epTitle.trim()) % 300) + 20,
          chapters: parsedChapters,
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        throw new Error(out?.error || 'Failed to publish podcast episode.');
      }

      const created: PodcastEpisode = out.episode;
      setEpisodes((prev) => [created, ...prev]);
      setSelectedId(created.id);
      // VLBRIDGE: Auto-syndicate published podcast episode to ConnectLn 360 Feed
      fetch('/api/v1/social/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish_video',
          platform: 'connectln',
          podcastId: created.id,
          caption: `${created.showTitle} (Ep. ${created.episodeNumber}): ${created.title}`,
          mediaUrl: created.mediaUrl || uploadedMedia.videoUrl,
        }),
      }).catch(() => {});
      resetStudioTake();
      setEpTitle('');
      setEpDescription('');
      if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
      setCoverFile(null);
      setCoverPreviewUrl(null);
      closeStudioModal();
      notify('🎙️ Podcast episode published to VibeLoop!');
    } catch (err: any) {
      setStudioError(err?.message || 'Upload failed — please try again.');
    } finally {
      setPublishing(false);
      setUploadPct(0);
    }
  };

  const activeChapterIndex = useMemo(() => {
    if (!selectedEpisode?.chapters?.length) return -1;
    let idx = 0;
    for (let i = 0; i < selectedEpisode.chapters.length; i++) {
      if (currentTime >= selectedEpisode.chapters[i].timeSec) {
        idx = i;
      }
    }
    return idx;
  }, [selectedEpisode, currentTime]);

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(playbackRate as any);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(next);
  };

  return (
    <div
      className="vl-root"
      style={{
        minHeight: '100vh',
        background: '#10131D',
        color: '#FAFAFA',
        display: 'flex',
        flexDirection: 'column',
        paddingBottom: hasStartedPlayback && selectedEpisode ? 88 : 0,
      }}
    >
      {/* Hidden <audio> element for audio podcasts & audio-only mode */}
      <audio
        ref={audioElRef}
        src={
          selectedEpisode?.mediaUrl && (selectedEpisode.mediaKind === 'audio' || audioOnlyMode)
            ? selectedEpisode.mediaUrl
            : undefined
        }
        preload="metadata"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setMediaDuration(e.currentTarget.duration);
          }
        }}
        onCanPlay={(e) => {
          if (selectedEpisode && autoPlayEpisodeIdRef.current === selectedEpisode.id) {
            autoPlayEpisodeIdRef.current = null;
            e.currentTarget
              .play()
              .then(() => setIsPlaying(true))
              .catch(() => {});
          }
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
      />

      {/* Sticky Top Header */}
      <header
        className="vl-header"
        style={{
          height: 64,
          borderBottom: '1px solid #2C3144',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          background: 'rgba(16,19,29,0.95)',
          backdropFilter: 'blur(12px)',
          position: 'sticky',
          top: 0,
          zIndex: 35,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link
            href="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              textDecoration: 'none',
              color: '#FAFAFA',
            }}
          >
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: '#7466F5',
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: 19,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              V
            </div>
            <span style={{ fontWeight: 800, fontSize: 19, letterSpacing: -0.3 }}>VibeLoop</span>
          </Link>
          <span
            className="vl-hide-sm"
            style={{
              padding: '4px 10px',
              borderRadius: 999,
              background: 'rgba(33,201,183,0.14)',
              border: '1px solid rgba(33,201,183,0.45)',
              color: '#5EEAD4',
              fontSize: 11,
              fontWeight: 900,
              letterSpacing: 0.5,
            }}
          >
            🎙️ PODCASTS
          </span>
        </div>

        <div className="vl-search" style={{ flex: 1, maxWidth: 440, position: 'relative' }}>
          <input
            type="search"
            aria-label="Search podcasts, episodes, hosts, and topics"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search shows, episodes, hosts, or topics…"
            style={{
              width: '100%',
              padding: '10px 36px 10px 16px',
              borderRadius: 999,
              border: '1px solid #34394C',
              background: '#1C2030',
              color: '#FAFAFA',
              fontSize: 13,
              boxSizing: 'border-box',
            }}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery('')}
              style={{
                position: 'absolute',
                right: 8,
                top: 5,
                width: 30,
                height: 30,
                background: 'none',
                border: 'none',
                color: '#A8AEC2',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          )}
        </div>

        <div className="vl-actions" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link
            href="/live"
            className="vl-hide-sm"
            style={{
              padding: '9px 14px',
              borderRadius: 999,
              border: '1px solid rgba(239,68,68,0.6)',
              background: 'rgba(239,68,68,0.14)',
              color: '#FCA5A5',
              fontWeight: 800,
              fontSize: 12,
              textDecoration: 'none',
            }}
          >
            🔴 Live TV
          </Link>

          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            style={{
              padding: '9px 16px',
              borderRadius: 999,
              border: 'none',
              background: 'linear-gradient(135deg, #7466F5, #21C9B7)',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'nowrap',
            }}
          >
            <span>🎙️</span> + New Podcast
          </button>

          {authenticated ? (
            <Link
              href="/profile"
              style={{
                padding: '8px 13px',
                borderRadius: 999,
                background: '#1C2030',
                border: '1px solid #34394C',
                color: '#FAFAFA',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              @{profile?.username}
            </Link>
          ) : (
            <Link
              href="/auth"
              style={{
                padding: '9px 15px',
                borderRadius: 999,
                background: '#1C2030',
                border: '1px solid #7466F5',
                color: '#9D95FF',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: hasStartedPlayback ? 100 : 24,
            right: 24,
            zIndex: 90,
            padding: '12px 18px',
            borderRadius: 12,
            background: '#1C2030',
            border: '1px solid #21C9B7',
            color: '#FAFAFA',
            fontSize: 13,
            fontWeight: 700,
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          }}
        >
          {toast}
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div
        style={{
          flex: 1,
          maxWidth: 1240,
          width: '100%',
          margin: '0 auto',
          padding: '20px',
          display: 'grid',
          gridTemplateColumns: '210px 1fr',
          gap: 24,
          alignItems: 'start',
        }}
      >
        <AppNav active="podcasts" unreadCount={unreadCount} />

        <main style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {/* Featured Podcast Stage (Audio + Video Player) */}
          {selectedEpisode && (
            <section
              ref={featuredStageRef}
              aria-label="Featured Podcast Player"
              style={{
                scrollMarginTop: 80,
                borderRadius: 22,
                padding: 22,
                backgroundColor: '#131724',
                backgroundImage: activeImageUrl
                  ? `linear-gradient(145deg, rgba(12,16,28,0.58) 0%, rgba(10,14,24,0.72) 100%), url("${activeImageUrl}")`
                  : 'linear-gradient(145deg, rgba(28,32,48,0.98) 0%, rgba(19,23,36,0.98) 100%)',
                backgroundSize: activeImageUrl ? 'cover, cover' : undefined,
                backgroundPosition: activeImageUrl ? 'center, center' : undefined,
                backgroundRepeat: activeImageUrl ? 'no-repeat, no-repeat' : undefined,
                border: '1px solid #303750',
                boxShadow: '0 18px 44px rgba(0,0,0,0.38)',
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
              }}
            >
              {/* Mode Header Strip */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background:
                        selectedEpisode.mediaKind === 'video'
                          ? 'rgba(116,102,245,0.2)'
                          : 'rgba(33,201,183,0.16)',
                      border:
                        selectedEpisode.mediaKind === 'video'
                          ? '1px solid rgba(116,102,245,0.55)'
                          : '1px solid rgba(33,201,183,0.5)',
                      color: selectedEpisode.mediaKind === 'video' ? '#C4B5FD' : '#5EEAD4',
                      fontSize: 11,
                      fontWeight: 900,
                      letterSpacing: 0.4,
                    }}
                  >
                    {selectedEpisode.mediaKind === 'video'
                      ? '🎬 VIDEO PODCAST'
                      : '🎧 AUDIO PODCAST'}
                  </span>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: '#262B3E',
                      color: '#CBD5E1',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {selectedEpisode.category}
                  </span>
                  <span style={{ fontSize: 12, color: '#94A3B8', fontWeight: 700 }}>
                    {selectedEpisode.showTitle} · Ep. {selectedEpisode.episodeNumber}
                  </span>
                </div>

                {selectedEpisode.mediaKind === 'video' && selectedEpisode.mediaUrl && (
                  <button
                    type="button"
                    onClick={handleToggleAudioOnly}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 999,
                      border: '1px solid #3B425B',
                      background: audioOnlyMode ? '#7466F5' : '#252A3D',
                      color: '#FAFAFA',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {audioOnlyMode ? '🎬 Switch to Video Stage' : '🎧 Listen Audio-Only'}
                  </button>
                )}
              </div>

              {/* Video Stage OR Cover Art + Waveform Stage */}
              {isVideoStageActive ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    <h1
                      style={{
                        margin: 0,
                        fontSize: 21,
                        fontWeight: 900,
                        lineHeight: 1.3,
                        color: '#FAFAFA',
                      }}
                    >
                      {selectedEpisode.title}
                    </h1>
                    <div
                      style={{
                        marginTop: 6,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        fontSize: 13,
                        color: '#A8AEC2',
                        flexWrap: 'wrap',
                      }}
                    >
                      <Link
                        href={`/u/${encodeURIComponent(selectedEpisode.creatorUsername)}`}
                        style={{
                          color: '#5EEAD4',
                          fontWeight: 800,
                          textDecoration: 'none',
                        }}
                      >
                        Hosted by @{selectedEpisode.creatorUsername}
                      </Link>
                      <span>·</span>
                      <span>{formatClock(effectiveDuration)}</span>
                      <span>·</span>
                      <span>▷ {selectedEpisode.playsCount.toLocaleString()} plays</span>
                      {formatDateBadge(selectedEpisode.publishedAt) && (
                        <>
                          <span>·</span>
                          <span>{formatDateBadge(selectedEpisode.publishedAt)}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      borderRadius: 16,
                      overflow: 'hidden',
                      backgroundColor: '#07090F',
                      backgroundImage: activeImageUrl ? `url("${activeImageUrl}")` : undefined,
                      backgroundSize: 'contain',
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'center',
                      border: '1px solid #2C334A',
                      aspectRatio: '16 / 9',
                      maxHeight: 460,
                    }}
                  >
                    <video
                      key={selectedEpisode.id}
                      ref={videoElRef}
                      src={selectedEpisode.mediaUrl || undefined}
                      poster={selectedEpisode.coverUrl || undefined}
                      playsInline
                      preload="auto"
                      onClick={togglePlayPause}
                      onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                      onLoadedMetadata={(e) => {
                        if (
                          Number.isFinite(e.currentTarget.duration) &&
                          e.currentTarget.duration > 0
                        ) {
                          setMediaDuration(e.currentTarget.duration);
                        }
                      }}
                      onCanPlay={(e) => {
                        if (autoPlayEpisodeIdRef.current === selectedEpisode.id) {
                          autoPlayEpisodeIdRef.current = null;
                          e.currentTarget
                            .play()
                            .then(() => setIsPlaying(true))
                            .catch(() => {});
                        }
                      }}
                      onPlay={() => setIsPlaying(true)}
                      onPause={() => setIsPlaying(false)}
                      onEnded={() => setIsPlaying(false)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        cursor: 'pointer',
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    gap: 20,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  {/* Cover Art Emblem */}
                  <div
                    style={{
                      width: 156,
                      height: 156,
                      flexShrink: 0,
                      borderRadius: 20,
                      overflow: 'hidden',
                      position: 'relative',
                      background: `linear-gradient(135deg, hsl(${selectedEpisode.accentHue}, 78%, 48%), hsl(${
                        (selectedEpisode.accentHue + 52) % 360
                      }, 78%, 26%))`,
                      border: '1px solid rgba(255,255,255,0.14)',
                      boxShadow: '0 12px 28px rgba(0,0,0,0.45)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 14,
                      boxSizing: 'border-box',
                      textAlign: 'center',
                    }}
                  >
                    {selectedEpisode.coverUrl || activeImageUrl ? (
                      <img
                        src={selectedEpisode.coverUrl || activeImageUrl || ''}
                        alt={selectedEpisode.showTitle}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: selectedEpisode.coverUrl ? 'cover' : 'contain',
                          background: '#030E24',
                        }}
                      />
                    ) : (
                      <>
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 24,
                            background: 'rgba(16,19,29,0.55)',
                            border: '2px solid rgba(255,255,255,0.45)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 22,
                            marginBottom: 8,
                          }}
                        >
                          🎙️
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 900,
                            lineHeight: 1.25,
                            color: '#FFFFFF',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {selectedEpisode.showTitle}
                        </div>
                        <div
                          style={{
                            marginTop: 5,
                            fontSize: 10,
                            fontWeight: 800,
                            color: 'rgba(255,255,255,0.8)',
                            letterSpacing: 0.6,
                          }}
                        >
                          EPISODE #{selectedEpisode.episodeNumber}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Episode Title, Host & Clickable Waveform */}
                  <div style={{ flex: 1, minWidth: 240, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <h1
                      style={{
                        margin: 0,
                        fontSize: 21,
                        fontWeight: 900,
                        lineHeight: 1.3,
                        color: '#FAFAFA',
                      }}
                    >
                      {selectedEpisode.title}
                    </h1>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        fontSize: 13,
                        color: '#A8AEC2',
                        flexWrap: 'wrap',
                      }}
                    >
                      <Link
                        href={`/u/${encodeURIComponent(selectedEpisode.creatorUsername)}`}
                        style={{
                          color: '#5EEAD4',
                          fontWeight: 800,
                          textDecoration: 'none',
                        }}
                      >
                        Hosted by @{selectedEpisode.creatorUsername}
                      </Link>
                      <span>·</span>
                      <span>{formatClock(effectiveDuration)}</span>
                      <span>·</span>
                      <span>▷ {selectedEpisode.playsCount.toLocaleString()} plays</span>
                      {formatDateBadge(selectedEpisode.publishedAt) && (
                        <>
                          <span>·</span>
                          <span>{formatDateBadge(selectedEpisode.publishedAt)}</span>
                        </>
                      )}
                    </div>

                    {/* Interactive Waveform Visualizer */}
                    <canvas
                      ref={playerWaveCanvasRef}
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const ratio = Math.max(
                          0,
                          Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))
                        );
                        seekTo(ratio * effectiveDuration);
                      }}
                      title="Click anywhere on waveform to jump"
                      style={{
                        width: '100%',
                        height: 68,
                        cursor: 'pointer',
                        borderRadius: 10,
                        background: 'rgba(12,15,24,0.55)',
                        padding: '4px 8px',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                </div>
              )}

              {isVideoStageActive && (
                <div>
                  <h1 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 900 }}>
                    {selectedEpisode.title}
                  </h1>
                  <div style={{ fontSize: 13, color: '#A8AEC2' }}>
                    <Link
                      href={`/u/${encodeURIComponent(selectedEpisode.creatorUsername)}`}
                      style={{ color: '#5EEAD4', fontWeight: 800, textDecoration: 'none' }}
                    >
                      @{selectedEpisode.creatorUsername}
                    </Link>{' '}
                    · ▷ {selectedEpisode.playsCount.toLocaleString()} plays
                  </div>
                </div>
              )}

              {/* Transport Controls Bar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                  padding: '12px 14px',
                  borderRadius: 16,
                  background: '#141826',
                  border: '1px solid #272D42',
                }}
              >
                <button
                  type="button"
                  aria-label="Rewind 15 seconds"
                  onClick={() => seekTo(currentTime - 15)}
                  style={transportBtnStyle}
                >
                  ↺ 15s
                </button>

                <button
                  type="button"
                  aria-label={isPlaying ? 'Pause episode' : 'Play episode'}
                  onClick={togglePlayPause}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    border: 'none',
                    background: 'linear-gradient(135deg, #7466F5, #21C9B7)',
                    color: '#FFFFFF',
                    fontSize: 18,
                    fontWeight: 900,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 6px 18px rgba(116,102,245,0.45)',
                  }}
                >
                  {isPlaying ? '⏸' : '▶'}
                </button>

                <button
                  type="button"
                  aria-label="Forward 30 seconds"
                  onClick={() => seekTo(currentTime + 30)}
                  style={transportBtnStyle}
                >
                  30s ↻
                </button>

                <div style={{ flex: 1, minWidth: 180, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#CBD5E1', minWidth: 42 }}>
                    {formatClock(currentTime)}
                  </span>
                  <input
                    type="range"
                    aria-label="Episode progress"
                    min={0}
                    max={Math.max(1, Math.ceil(effectiveDuration))}
                    step={1}
                    value={Math.min(effectiveDuration, currentTime)}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    style={{ flex: 1, accentColor: '#21C9B7', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#94A3B8', minWidth: 42 }}>
                    {formatClock(effectiveDuration)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={cycleSpeed}
                  title="Playback speed"
                  style={transportBtnStyle}
                >
                  {playbackRate}x
                </button>

                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                  style={transportBtnStyle}
                >
                  {isMuted ? '🔇' : '🔊'}
                </button>
              </div>

              {/* Chapters Strip */}
              {selectedEpisode.chapters && selectedEpisode.chapters.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#94A3B8', letterSpacing: 0.4 }}>
                    EPISODE CHAPTERS
                  </div>
                  <div
                    className="vl-no-scrollbar"
                    style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}
                  >
                    {selectedEpisode.chapters.map((ch, idx) => {
                      const active = idx === activeChapterIndex;
                      return (
                        <button
                          key={`${ch.timeSec}-${idx}`}
                          type="button"
                          onClick={() => {
                            seekTo(ch.timeSec);
                            if (!isPlaying) togglePlayPause();
                          }}
                          style={{
                            padding: '7px 12px',
                            borderRadius: 10,
                            border: active ? '1px solid #21C9B7' : '1px solid #2E354D',
                            background: active ? 'rgba(33,201,183,0.15)' : '#1B2032',
                            color: active ? '#5EEAD4' : '#E2E8F0',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span style={{ color: '#9D95FF', marginRight: 6 }}>
                            {formatClock(ch.timeSec)}
                          </span>
                          {ch.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Show Notes + Engagement / Share Strip */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  paddingTop: 4,
                  borderTop: '1px solid #262C40',
                }}
              >
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => handleToggleLike(selectedEpisode)}
                    style={{
                      ...actionPillStyle,
                      background: selectedEpisode.likedByViewer
                        ? 'rgba(244,63,94,0.18)'
                        : '#20263A',
                      borderColor: selectedEpisode.likedByViewer ? '#F43F5E' : '#343C56',
                      color: selectedEpisode.likedByViewer ? '#FDA4AF' : '#FAFAFA',
                    }}
                  >
                    ♥ {selectedEpisode.likesCount}
                  </button>

                  {(
                    [
                      { id: 'connectln' as const, label: 'ConnectLn', color: '#5EEAD4' },
                      { id: 'whatsapp' as const, label: 'WhatsApp', color: '#86EFAC' },
                      { id: 'linkedin' as const, label: 'LinkedIn', color: '#93C5FD' },
                      { id: 'facebook' as const, label: 'Facebook', color: '#BFDBFE' },
                      { id: 'instagram' as const, label: 'Instagram', color: '#F9A8D4' },
                      { id: 'messenger' as const, label: 'Messenger', color: '#7DD3FC' },
                    ]
                  ).map((p) => {
                    const captionText = `${selectedEpisode.showTitle} (Ep. ${selectedEpisode.episodeNumber}): ${selectedEpisode.title} #VibeLoopPodcasts\n@${selectedEpisode.creatorUsername} on VibeLoop`;
                    const hasReadyVideoFile = Boolean(
                      selectedEpisode.mediaKind === 'video' && selectedEpMp4File
                    );
                    return (
                      <NativeMp4ShareSlot
                        key={p.id}
                        file={selectedEpMp4File}
                        enabled={hasReadyVideoFile}
                        filesOnly={p.id === 'whatsapp' || p.id === 'messenger'}
                        title={selectedEpisode.title}
                        text={captionText}
                        clipboardText={captionText}
                        tooltip={`Share actual Podcast MP4 video to ${p.label}`}
                        wrapperStyle={{ display: 'inline-flex' }}
                        onShareOpened={({ attempt, fileName }) => {
                          notify(
                            `🎬 Share #${attempt}: Sharing Podcast Video "${fileName}" — select ${p.label}!`
                          );
                        }}
                        onFallback={() => handleShareEpisodeToPlatform(selectedEpisode, p.id)}
                      >
                        <button
                          type="button"
                          disabled={loadingMp4Share}
                          onClick={() => handleShareEpisodeToPlatform(selectedEpisode, p.id)}
                          style={{ ...actionPillStyle, color: p.color }}
                        >
                          📲 {p.label}
                        </button>
                      </NativeMp4ShareSlot>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() =>
                      setEmailInvitePreset({
                        inviteKind: 'podcast_episode',
                        entityTitle: `${selectedEpisode.showTitle} (Ep. ${selectedEpisode.episodeNumber}): ${selectedEpisode.title}`,
                        targetPath: `/p/${encodeURIComponent(selectedEpisode.id)}`,
                        entityId: selectedEpisode.id,
                        coverImageUrl: `/api/v1/og/podcast/${encodeURIComponent(selectedEpisode.id)}`,
                        senderUsername: profile?.username || selectedEpisode.creatorUsername,
                        senderDisplayName:
                          profile?.displayName || selectedEpisode.creatorDisplayName,
                      })
                    }
                    style={{ ...actionPillStyle, color: '#C7D2FE', borderColor: 'rgba(116,102,245,0.55)' }}
                  >
                    ✉️ Email
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyEpisodeLink(selectedEpisode)}
                    style={actionPillStyle}
                  >
                    🔗 Copy Link
                  </button>

                  {selectedEpisode.mediaUrl && (
                    <a
                      href={
                        selectedEpisode.mediaKind === 'video'
                          ? `/api/v1/media/watermark?podcastId=${encodeURIComponent(selectedEpisode.id)}&download=1`
                          : selectedEpisode.mediaUrl
                      }
                      download={`VibeLoop-Podcast-@${selectedEpisode.creatorUsername}-${selectedEpisode.id}.mp4`}
                      style={{ ...actionPillStyle, textDecoration: 'none' }}
                    >
                      ⬇ Download
                    </a>
                  )}

                  {authenticated &&
                    (profile?.userId === selectedEpisode.creatorId ||
                      profile?.role === 'admin') && (
                      <button
                        type="button"
                        onClick={() => handleDeleteEpisode(selectedEpisode)}
                        style={{
                          ...actionPillStyle,
                          borderColor: 'rgba(239,68,68,0.5)',
                          color: '#FCA5A5',
                        }}
                      >
                        🗑 Delete
                      </button>
                    )}
                </div>

                {selectedEpisode.mediaKind === 'video' && (
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: selectedEpMp4File ? '#5EEAD4' : '#94A3B8',
                    }}
                  >
                    {selectedEpMp4File
                      ? `✓ VibeLoop-Watermarked MP4 Ready (${(selectedEpMp4File.size / 1048576).toFixed(1)} MB)`
                      : '⏳ Preparing Official VibeLoop-Watermarked MP4…'}
                  </span>
                )}
              </div>

              {readyPodcastVideoShare && readyPodcastVideoShare.ep.id === selectedEpisode.id && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 12,
                    background: 'rgba(34, 197, 94, 0.14)',
                    border: '1px solid rgba(34, 197, 94, 0.55)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 800, color: '#BBF7D0' }}>
                    🎬 MP4 Video loaded! Click to attach the actual video file directly:
                  </span>
                  <NativeMp4ShareSlot
                    file={readyPodcastVideoShare.file}
                    enabled={true}
                    filesOnly={
                      readyPodcastVideoShare.platform === 'whatsapp' ||
                      readyPodcastVideoShare.platform === 'messenger'
                    }
                    title={readyPodcastVideoShare.ep.title}
                    text={`${readyPodcastVideoShare.ep.showTitle} (Ep. ${readyPodcastVideoShare.ep.episodeNumber}): ${readyPodcastVideoShare.ep.title} #VibeLoopPodcasts\n@${readyPodcastVideoShare.ep.creatorUsername} on VibeLoop`}
                    onShareOpened={({ fileName }) => {
                      setReadyPodcastVideoShare(null);
                      notify(`OS Share Sheet opened ("${fileName}") — select ${readyPodcastVideoShare.platform.toUpperCase()}!`);
                    }}
                  >
                    <button
                      type="button"
                      style={{
                        padding: '8px 16px',
                        borderRadius: 999,
                        border: 'none',
                        background: '#22C55E',
                        color: '#052E16',
                        fontWeight: 900,
                        fontSize: 12.5,
                        cursor: 'pointer',
                      }}
                    >
                      📲 Attach MP4 Video to{' '}
                      {readyPodcastVideoShare.platform.charAt(0).toUpperCase() +
                        readyPodcastVideoShare.platform.slice(1)}{' '}
                      Now →
                    </button>
                  </NativeMp4ShareSlot>
                </div>
              )}

              {/* Show Notes */}
              <p
                style={{
                  margin: 0,
                  fontSize: 13.5,
                  lineHeight: 1.6,
                  color: '#CBD5E1',
                  whiteSpace: 'pre-line',
                }}
              >
                {selectedEpisode.description}
              </p>

              {/* Listener Comments */}
              <div
                style={{
                  paddingTop: 12,
                  borderTop: '1px solid #262C40',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 800, color: '#E2E8F0' }}>
                  Listener Discussion ({selectedEpisode.comments?.length || 0})
                </div>

                <form onSubmit={handlePostComment} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {!authenticated && (
                    <input
                      type="text"
                      value={guestCommentName}
                      onChange={(e) => setGuestCommentName(e.target.value)}
                      placeholder="Your Name"
                      style={{
                        width: 145,
                        padding: '10px 12px',
                        borderRadius: 12,
                        border: '1px solid #34394C',
                        background: '#141826',
                        color: '#5EEAD4',
                        fontSize: 12.5,
                        fontWeight: 700,
                      }}
                    />
                  )}
                  <input
                    type="text"
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    placeholder="Share a takeaway or question about this episode…"
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      borderRadius: 12,
                      border: '1px solid #34394C',
                      background: '#141826',
                      color: '#FAFAFA',
                      fontSize: 13,
                    }}
                  />
                  <button
                    type="submit"
                    disabled={submittingComment || !commentDraft.trim()}
                    style={{
                      padding: '10px 16px',
                      borderRadius: 12,
                      border: 'none',
                      background: '#7466F5',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: 13,
                      cursor: 'pointer',
                      opacity: submittingComment || !commentDraft.trim() ? 0.6 : 1,
                    }}
                  >
                    Post
                  </button>
                </form>

                {selectedEpisode.comments && selectedEpisode.comments.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
                    {selectedEpisode.comments.map((c) => (
                      <div
                        key={c.id}
                        style={{
                          padding: '9px 12px',
                          borderRadius: 12,
                          background: '#151928',
                          border: '1px solid #252B3F',
                          fontSize: 13,
                        }}
                      >
                        <span style={{ fontWeight: 800, color: '#5EEAD4', marginRight: 8 }}>
                          @{c.authorUsername}
                        </span>
                        <span style={{ color: '#E2E8F0' }}>{c.body}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Format + Topic Filters */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                Browse Podcast Episodes ({episodes.length})
              </h2>

              <div style={{ display: 'flex', gap: 6 }}>
                {(
                  [
                    { id: 'all', label: 'All Formats' },
                    { id: 'audio', label: '🎧 Audio' },
                    { id: 'video', label: '🎬 Video' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormatFilter(f.id)}
                    style={{
                      padding: '7px 13px',
                      borderRadius: 999,
                      border: formatFilter === f.id ? 'none' : '1px solid #34394C',
                      background: formatFilter === f.id ? '#7466F5' : '#1C2030',
                      color: '#FAFAFA',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="vl-no-scrollbar"
              style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}
            >
              {['all', ...categories].map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 999,
                      border: active ? '1px solid #21C9B7' : '1px solid #2E344A',
                      background: active ? 'rgba(33,201,183,0.16)' : '#1C2030',
                      color: active ? '#5EEAD4' : '#CBD5E1',
                      fontSize: 12.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {cat === 'all' ? 'All Topics' : cat}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Episode List / Grid */}
          {loading ? (
            <div style={{ padding: 36, textAlign: 'center', color: '#94A3B8', fontSize: 14 }}>
              Loading podcast shows & episodes…
            </div>
          ) : episodes.length === 0 ? (
            <div
              style={{
                padding: 36,
                borderRadius: 18,
                background: '#1C2030',
                border: '1px solid #2C3144',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 8 }}>
                No podcast episodes match this filter yet
              </div>
              <p style={{ color: '#94A3B8', fontSize: 13, margin: '0 0 16px' }}>
                Record with your microphone/camera or upload an MP3, M4A, WAV, or MP4 episode in seconds.
              </p>
              <button
                type="button"
                onClick={() => setStudioOpen(true)}
                style={{
                  padding: '10px 18px',
                  borderRadius: 999,
                  border: 'none',
                  background: '#7466F5',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🎙️ Launch Podcast Studio
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: 16,
              }}
            >
              {episodes.map((ep) => {
                const isCurrent = selectedEpisode?.id === ep.id;
                const isActivelyPlaying = isCurrent && isPlaying;
                return (
                  <article
                    key={ep.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select and play podcast: ${ep.title}`}
                    onClick={() => selectAndPlayEpisode(ep)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        selectAndPlayEpisode(ep);
                      }
                    }}
                    style={{
                      padding: 16,
                      borderRadius: 18,
                      background: isCurrent ? '#21273D' : '#1C2030',
                      border: isCurrent ? '2px solid #7466F5' : '1px solid #2C3144',
                      boxShadow: isCurrent ? '0 0 0 3px rgba(116,102,245,0.22)' : undefined,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                      cursor: 'pointer',
                      transition: 'transform 0.14s ease, border-color 0.14s ease, background 0.14s ease',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <div
                        style={{
                          width: 64,
                          height: 64,
                          borderRadius: 14,
                          flexShrink: 0,
                          overflow: 'hidden',
                          background: `linear-gradient(135deg, hsl(${ep.accentHue}, 75%, 48%), hsl(${
                            (ep.accentHue + 45) % 360
                          }, 75%, 26%))`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 24,
                          position: 'relative',
                        }}
                      >
                        {ep.coverUrl ? (
                          <img
                            src={ep.coverUrl}
                            alt={ep.showTitle}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : ep.mediaKind === 'video' ? (
                          '🎬'
                        ) : (
                          '🎙️'
                        )}
                      </div>

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 11,
                            fontWeight: 800,
                            color: ep.mediaKind === 'video' ? '#C4B5FD' : '#5EEAD4',
                            marginBottom: 4,
                          }}
                        >
                          <span>{ep.mediaKind === 'video' ? '🎬 VIDEO' : '🎧 AUDIO'}</span>
                          <span>·</span>
                          <span style={{ color: '#94A3B8' }}>{ep.category}</span>
                        </div>
                        <div
                          style={{
                            fontSize: 15,
                            fontWeight: 800,
                            lineHeight: 1.35,
                            color: '#FAFAFA',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {ep.title}
                        </div>
                        <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 4 }}>
                          {ep.showTitle} · @{ep.creatorUsername}
                        </div>
                      </div>
                    </div>

                    <p
                      style={{
                        margin: 0,
                        fontSize: 12.5,
                        lineHeight: 1.5,
                        color: '#A8AEC2',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {ep.description}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: 8,
                        borderTop: '1px solid #282E43',
                      }}
                    >
                      <div style={{ fontSize: 12, color: '#94A3B8', fontWeight: 700 }}>
                        {formatClock(ep.durationSec)} · ▷ {ep.playsCount} · ♥ {ep.likesCount}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isCurrent) {
                            if (featuredStageRef.current) {
                              featuredStageRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }
                            togglePlayPause();
                          } else {
                            selectAndPlayEpisode(ep);
                          }
                        }}
                        style={{
                          padding: '7px 14px',
                          borderRadius: 999,
                          border: 'none',
                          background: isActivelyPlaying ? '#21C9B7' : '#7466F5',
                          color: isActivelyPlaying ? '#0D131F' : '#FFFFFF',
                          fontSize: 12,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        {isActivelyPlaying ? '⏸ Playing' : isCurrent ? '▶ Play Selected' : '▶ Play'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* Sticky Mini-Player Dock */}
      {hasStartedPlayback && selectedEpisode && (
        <div
          aria-label="Podcast mini player"
          style={{
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 60,
            background: 'rgba(15,18,28,0.96)',
            backdropFilter: 'blur(14px)',
            borderTop: '1px solid #313954',
            padding: '10px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
            <button
              type="button"
              onClick={togglePlayPause}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                border: 'none',
                background: '#7466F5',
                color: '#FFFFFF',
                fontWeight: 900,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {isPlaying ? '⏸' : '▶'}
            </button>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {selectedEpisode.title}
              </div>
              <div style={{ fontSize: 11.5, color: '#94A3B8' }}>
                {selectedEpisode.showTitle} · {formatClock(currentTime)} /{' '}
                {formatClock(effectiveDuration)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button type="button" onClick={() => seekTo(currentTime - 15)} style={transportBtnStyle}>
              -15s
            </button>
            <button type="button" onClick={() => seekTo(currentTime + 30)} style={transportBtnStyle}>
              +30s
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              style={transportBtnStyle}
            >
              ↑ Stage
            </button>
          </div>
        </div>
      )}

      {/* ================= BUILT-IN PODCAST STUDIO MODAL ================= */}
      {studioOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Podcast Recording and Upload Studio"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(6,8,14,0.82)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 680,
              maxHeight: '92vh',
              overflowY: 'auto',
              borderRadius: 24,
              background: '#181C2B',
              border: '1px solid #333A54',
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxShadow: '0 24px 64px rgba(0,0,0,0.65)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>
                  🎙️ VibeLoop Podcast Studio
                </h2>
                <div style={{ fontSize: 12.5, color: '#94A3B8', marginTop: 2 }}>
                  Record directly with your mic/camera or upload MP3, M4A, WAV, or MP4 episodes
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Podcast Studio"
                onClick={closeStudioModal}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  border: '1px solid #34394C',
                  background: '#23283B',
                  color: '#FAFAFA',
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
              >
                ✕
              </button>
            </div>

            {!authenticated && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: 'rgba(116,102,245,0.16)',
                  border: '1px solid rgba(116,102,245,0.5)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: 13, color: '#E2E8F0', fontWeight: 600 }}>
                  Sign in to your VibeLoop creator account to publish episodes to the hub.
                </span>
                <Link
                  href="/auth"
                  style={{
                    padding: '8px 14px',
                    borderRadius: 999,
                    background: '#7466F5',
                    color: '#FFFFFF',
                    fontSize: 12.5,
                    fontWeight: 800,
                    textDecoration: 'none',
                  }}
                >
                  Sign In / Register →
                </Link>
              </div>
            )}

            {/* Studio Source Tabs */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                onClick={() => setStudioTab('record')}
                style={{
                  padding: '11px 14px',
                  borderRadius: 12,
                  border: studioTab === 'record' ? '1px solid #21C9B7' : '1px solid #303750',
                  background: studioTab === 'record' ? 'rgba(33,201,183,0.16)' : '#121623',
                  color: studioTab === 'record' ? '#5EEAD4' : '#CBD5E1',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                🎙️ Studio Recorder (Mic / Cam)
              </button>
              <button
                type="button"
                onClick={() => {
                  stopStudioHardware();
                  setStudioTab('upload');
                }}
                style={{
                  padding: '11px 14px',
                  borderRadius: 12,
                  border: studioTab === 'upload' ? '1px solid #21C9B7' : '1px solid #303750',
                  background: studioTab === 'upload' ? 'rgba(33,201,183,0.16)' : '#121623',
                  color: studioTab === 'upload' ? '#5EEAD4' : '#CBD5E1',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                📁 Upload Audio / Video File
              </button>
            </div>

            {studioTab === 'record' ? (
              <div
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: '#121623',
                  border: '1px solid #2B3147',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                {/* Audio vs Video Recorder Toggle */}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={recState === 'recording' || recState === 'paused'}
                    onClick={() => {
                      setStudioMediaKind('audio');
                      if (studioStreamReady) startStudioMonitor('audio');
                    }}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 999,
                      border: studioMediaKind === 'audio' ? 'none' : '1px solid #34394C',
                      background: studioMediaKind === 'audio' ? '#7466F5' : '#1C2030',
                      color: '#FFFFFF',
                      fontSize: 12.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    🎧 Audio Podcast (Mic Only)
                  </button>
                  <button
                    type="button"
                    disabled={recState === 'recording' || recState === 'paused'}
                    onClick={() => {
                      setStudioMediaKind('video');
                      startStudioMonitor('video');
                    }}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 999,
                      border: studioMediaKind === 'video' ? 'none' : '1px solid #34394C',
                      background: studioMediaKind === 'video' ? '#7466F5' : '#1C2030',
                      color: '#FFFFFF',
                      fontSize: 12.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    🎬 Video Podcast (Camera + Mic)
                  </button>
                </div>

                {recState !== 'recorded' ? (
                  <>
                    {studioMediaKind === 'video' && (
                      <div
                        style={{
                          position: 'relative',
                          width: '100%',
                          aspectRatio: '16 / 9',
                          maxHeight: 280,
                          borderRadius: 12,
                          overflow: 'hidden',
                          backgroundColor: '#030E24',
                          border: '1px solid #282F45',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <video
                          ref={liveVideoPreviewRef}
                          muted
                          playsInline
                          autoPlay
                          style={{
                            position: 'absolute',
                            width: 1,
                            height: 1,
                            opacity: 0,
                            pointerEvents: 'none',
                          }}
                        />
                        <canvas
                          ref={liveStageCanvasRef}
                          width={1280}
                          height={720}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            display: 'block',
                          }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            top: 8,
                            left: 8,
                            padding: '4px 9px',
                            borderRadius: 999,
                            background: 'rgba(10, 14, 26, 0.78)',
                            border: '1px solid rgba(56, 189, 248, 0.45)',
                            color: '#E2E8F0',
                            fontSize: 10.5,
                            fontWeight: 800,
                            pointerEvents: 'none',
                          }}
                        >
                          🖼️ BG: {activeLabel}
                          {activeImageUrl
                            ? bgState.virtualCamEnabled !== false
                              ? ' · Virtual Cam ON'
                              : ' · Stage Frame'
                            : ''}
                        </div>
                      </div>
                    )}

                    {/* Live Mic Waveform & Level Meter */}
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        background: '#181D2E',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span style={{ fontWeight: 800, color: '#CBD5E1' }}>
                          {recState === 'recording'
                            ? '🔴 ON AIR — Recording'
                            : recState === 'paused'
                            ? '⏸ Recording Paused'
                            : studioStreamReady
                            ? '🟢 Mic Ready'
                            : '🎙️ Studio Microphone'}
                        </span>
                        <span style={{ fontWeight: 900, color: '#5EEAD4' }}>
                          {formatClock(recElapsedSec)} · Level {micLevel}%
                        </span>
                      </div>
                      <canvas
                        ref={liveWaveCanvasRef}
                        width={560}
                        height={54}
                        style={{ width: '100%', height: 54, borderRadius: 8, background: '#0E121E' }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      {recState === 'idle' && (
                        <>
                          {!studioStreamReady && (
                            <button
                              type="button"
                              onClick={() => startStudioMonitor(studioMediaKind)}
                              style={{
                                padding: '10px 16px',
                                borderRadius: 12,
                                border: '1px solid #3A425E',
                                background: '#23293E',
                                color: '#FAFAFA',
                                fontWeight: 800,
                                fontSize: 13,
                                cursor: 'pointer',
                              }}
                            >
                              Test Mic {studioMediaKind === 'video' ? '& Camera' : ''}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={startStudioRecording}
                            style={{
                              padding: '10px 18px',
                              borderRadius: 12,
                              border: 'none',
                              background: '#EF4444',
                              color: '#FFFFFF',
                              fontWeight: 900,
                              fontSize: 13,
                              cursor: 'pointer',
                            }}
                          >
                            ● Start Recording
                          </button>
                        </>
                      )}

                      {(recState === 'recording' || recState === 'paused') && (
                        <>
                          <button
                            type="button"
                            onClick={pauseOrResumeRecording}
                            style={{
                              padding: '10px 16px',
                              borderRadius: 12,
                              border: '1px solid #3A425E',
                              background: '#23293E',
                              color: '#FAFAFA',
                              fontWeight: 800,
                              fontSize: 13,
                              cursor: 'pointer',
                            }}
                          >
                            {recState === 'paused' ? '▶ Resume' : '⏸ Pause'}
                          </button>
                          <button
                            type="button"
                            onClick={finishStudioRecording}
                            style={{
                              padding: '10px 18px',
                              borderRadius: 12,
                              border: 'none',
                              background: '#21C9B7',
                              color: '#0D131F',
                              fontWeight: 900,
                              fontSize: 13,
                              cursor: 'pointer',
                            }}
                          >
                            ⏹ Finish Take ({formatClock(recElapsedSec)})
                          </button>
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#5EEAD4' }}>
                      ✓ Studio Take Ready ({formatClock(probedDurationSec || recElapsedSec)})
                    </div>
                    {studioMediaKind === 'video' && mediaPreviewUrl ? (
                      <video
                        src={mediaPreviewUrl}
                        controls
                        playsInline
                        style={{ width: '100%', maxHeight: 220, borderRadius: 12, background: '#000' }}
                      />
                    ) : mediaPreviewUrl ? (
                      <audio src={mediaPreviewUrl} controls style={{ width: '100%' }} />
                    ) : null}
                    <button
                      type="button"
                      onClick={resetStudioTake}
                      style={{
                        alignSelf: 'flex-start',
                        padding: '8px 14px',
                        borderRadius: 10,
                        border: '1px solid #3B425B',
                        background: '#22273A',
                        color: '#E2E8F0',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      ↺ Discard & Re-Record
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{
                  padding: 18,
                  borderRadius: 16,
                  background: '#121623',
                  border: '1px dashed #3E4663',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 8,
                    padding: 18,
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <span style={{ fontSize: 28 }}>🎧 / 🎬</span>
                  <span style={{ fontSize: 14, fontWeight: 800, color: '#FAFAFA' }}>
                    {mediaFile
                      ? `${mediaFile.name} (${(mediaFile.size / (1024 * 1024)).toFixed(1)} MB)`
                      : 'Choose Audio (MP3, M4A, WAV, OGG, AAC) or Video (MP4, MOV, WebM)'}
                  </span>
                  <span style={{ fontSize: 12, color: '#94A3B8' }}>
                    Supports full-length podcast episodes up to 2 GB
                  </span>
                  <input
                    type="file"
                    accept="audio/*,video/*,.mp3,.m4a,.wav,.ogg,.aac,.flac,.mp4,.mov,.webm"
                    onChange={handleSelectUploadFile}
                    style={{ display: 'none' }}
                  />
                </label>

                {mediaPreviewUrl && (
                  <div>
                    {studioMediaKind === 'video' ? (
                      <video
                        src={mediaPreviewUrl}
                        controls
                        playsInline
                        style={{ width: '100%', maxHeight: 220, borderRadius: 12, background: '#000' }}
                      />
                    ) : (
                      <audio src={mediaPreviewUrl} controls style={{ width: '100%' }} />
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Episode Metadata Form */}
            <form onSubmit={handlePublishPodcast} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 10 }}>
                <div>
                  <label style={fieldLabelStyle}>Show / Series Title</label>
                  <input
                    type="text"
                    value={epShowTitle}
                    onChange={(e) => setEpShowTitle(e.target.value)}
                    placeholder="e.g. The Creator Briefing"
                    style={fieldInputStyle}
                  />
                </div>
                <div>
                  <label style={fieldLabelStyle}>Episode #</label>
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    value={epNumber}
                    onChange={(e) => setEpNumber(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>
              </div>

              <div>
                <label style={fieldLabelStyle}>Episode Title *</label>
                <input
                  type="text"
                  required
                  value={epTitle}
                  onChange={(e) => setEpTitle(e.target.value)}
                  placeholder="Give your podcast episode a compelling headline…"
                  style={fieldInputStyle}
                />
              </div>

              <ActivityBackgroundBar
                title="🖼️ Studio Backdrop & Virtual Camera Background"
                subtitle="Replaces your physical background on camera live (works before & during recording) and brands your podcast stage"
                showVirtualCamToggle={true}
                compact={true}
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={fieldLabelStyle}>Category</label>
                  <select
                    value={epCategory}
                    onChange={(e) => setEpCategory(e.target.value)}
                    style={fieldInputStyle}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={fieldLabelStyle}>Optional Cover Art (JPG/PNG/WebP)</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSelectCoverFile}
                    style={{ ...fieldInputStyle, padding: '8px 10px' }}
                  />
                </div>
              </div>

              <div>
                <label style={fieldLabelStyle}>Show Notes & Guest Links</label>
                <textarea
                  rows={3}
                  value={epDescription}
                  onChange={(e) => setEpDescription(e.target.value)}
                  placeholder="Summarize key topics, guest handles, and resources…"
                  style={{ ...fieldInputStyle, resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={fieldLabelStyle}>
                  Chapters (Optional — one per line, e.g. 00:00 Cold Open)
                </label>
                <textarea
                  rows={3}
                  value={epChaptersText}
                  onChange={(e) => setEpChaptersText(e.target.value)}
                  placeholder={'00:00 Intro\n04:30 Main Discussion\n18:00 Listener Q&A'}
                  style={{ ...fieldInputStyle, resize: 'vertical', fontFamily: 'monospace' }}
                />
              </div>

              {studioError && (
                <div
                  role="alert"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(239,68,68,0.16)',
                    border: '1px solid rgba(239,68,68,0.5)',
                    color: '#FCA5A5',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {studioError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={closeStudioModal}
                  style={{
                    padding: '11px 16px',
                    borderRadius: 12,
                    border: '1px solid #34394C',
                    background: '#23283B',
                    color: '#E2E8F0',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={publishing}
                  style={{
                    padding: '11px 22px',
                    borderRadius: 12,
                    border: 'none',
                    background: 'linear-gradient(135deg, #7466F5, #21C9B7)',
                    color: '#FFFFFF',
                    fontWeight: 900,
                    fontSize: 14,
                    cursor: publishing ? 'wait' : 'pointer',
                    opacity: publishing ? 0.75 : 1,
                  }}
                >
                  {publishing
                    ? `Uploading & Publishing (${uploadPct}%)…`
                    : '🚀 Publish Podcast Episode'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <SocialVideoPublisherModal
        context={socialPublisherCtx}
        onClose={() => setSocialPublisherCtx(null)}
        onNotify={notify}
      />
      <EmailInviteModal
        open={Boolean(emailInvitePreset)}
        preset={emailInvitePreset}
        onClose={() => setEmailInvitePreset(null)}
        onNotify={notify}
      />
    </div>
  );
}

const transportBtnStyle: React.CSSProperties = {
  padding: '8px 12px',
  borderRadius: 10,
  border: '1px solid #323952',
  background: '#1E2438',
  color: '#E2E8F0',
  fontSize: 12,
  fontWeight: 800,
  cursor: 'pointer',
};

const actionPillStyle: React.CSSProperties = {
  padding: '7px 12px',
  borderRadius: 999,
  border: '1px solid #343C56',
  background: '#20263A',
  color: '#FAFAFA',
  fontSize: 12,
  fontWeight: 800,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
};

const fieldLabelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 800,
  color: '#CBD5E1',
  marginBottom: 5,
};

const fieldInputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: '1px solid #34394C',
  background: '#121623',
  color: '#FAFAFA',
  fontSize: 13,
  boxSizing: 'border-box',
};
