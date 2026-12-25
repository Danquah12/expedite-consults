'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { VlViewMode } from './VibeLoopWorkspace';
import { OMNI_WAVE2_VIDEOS } from '@/lib/omni-wave2-videos';
import { OMNI_WAVE3_VIDEOS } from '@/lib/omni-wave3-videos';
import {
  DEFAULT_SMART_AD_CONFIG,
  loadSmartAdConfig,
  recordSmartAdEvent,
  resolveProgressiveAdCount,
  selectDynamicAdPod,
  type SmartAdConfig,
} from '@/lib/smart-ad-engine';
import { AdIntervalQuickControl, SmartAdEngineConsole } from './SmartAdEngineConsole';
import { VibeLoopSideAdRail } from './VibeLoopSideAdRail';
import { VibeLoopStageShowcaseSpot } from './VibeLoopStageShowcaseSpot';
import { upgradeToFastStartUrl } from '@/lib/faststart-video-upgrades';
import { attachVideoFreezeWatchdog } from '@/lib/video-playback-resilience';
import {
  formatAdCtaLabel,
  formatAdPriceLabel,
  pickBalancedContextualAdTrio,
  resolveAdPillar,
  resolveAdPillarBadge,
  routeUniversalAdDestination,
  useUniversalPlatformAdPool,
} from '@/lib/universal-platform-ad-catalog';
import {
  BOOK_CATEGORIES,
  CURATED_BOOKS_LIBRARY,
  EXPANDED_AUDIOBOOK_GENRES,
  EXPANDED_MUSIC_GENRES,
  FULL_LENGTH_FEATURED_TRACKS,
  type CuratedBookItem,
  type CuratedTrackItem,
} from '@/lib/music-books-catalog';

const VIBELOOP_SPHERA_TAG_AUDIO_URL =
  'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-organic-v1/vibeloop_sphera_bazaar_tag_v1.mp3';
const HUB_AD_MIN_MS = 5000;
const SONGS_BETWEEN_AD_BREAKS = 3; // Radio break every 3 songs (or every 10 minutes of listening)

const FALLBACK_BOOK_COVER =
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80';
const FALLBACK_TRACK_ART =
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80';

type PlayableDeckItem = CuratedTrackItem & {
  isVideo?: boolean;
  mediaSourceKind?: 'music' | 'audiobook' | 'podcast';
};

export function MusicBooksAudioHub({
  videos = [],
  onNotify,
  onSelectView,
  onOpenProductInMarket,
}: {
  videos?: any[];
  onNotify: (msg: string) => void;
  onSelectView: (v: VlViewMode) => void;
  onOpenProductInMarket?: (prod: any) => void;
}) {
  const [tab, setTab] = useState<'music' | 'audiobooks' | 'books' | 'podcasts'>('music');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Music state
  const [activeMusicGenreId, setActiveMusicGenreId] = useState<string>(EXPANDED_MUSIC_GENRES[0].id);
  const [tracks, setTracks] = useState<CuratedTrackItem[]>(FULL_LENGTH_FEATURED_TRACKS);
  const [musicLoading, setMusicLoading] = useState<boolean>(false);

  // Audiobooks state
  const [activeAudiobookGenreId, setActiveAudiobookGenreId] = useState<string>(
    EXPANDED_AUDIOBOOK_GENRES[0].id
  );
  const [audiobooks, setAudiobooks] = useState<CuratedTrackItem[]>([]);
  const [audiobookLoading, setAudiobookLoading] = useState<boolean>(false);

  // Books state (65 curated books instant on load + live OpenLibrary/Gutenberg expansion!)
  const [activeBookCategory, setActiveBookCategory] = useState<string>('all');
  const [liveBooks, setLiveBooks] = useState<CuratedBookItem[]>([]);
  const [booksLoading, setBooksLoading] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<number>(15);

  // Podcasts state
  const [podcasts, setPodcasts] = useState<any[]>([]);

  // Persistent Now-Playing Audio/Video Deck + Continuous Radio Queue
  const [nowPlaying, setNowPlaying] = useState<PlayableDeckItem | null>(null);
  const [activeQueue, setActiveQueue] = useState<PlayableDeckItem[]>([]);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true);
  const [readingBook, setReadingBook] = useState<CuratedBookItem | null>(null);
  const [speakingAloud, setSpeakingAloud] = useState<boolean>(false);
  const [sponsorIntroSpeaking, setSponsorIntroSpeaking] = useState<boolean>(false);

  // ── Smart Ad Engine & 4-Layer Monetization State ──
  const [smartAdCfg, setSmartAdCfg] = useState<SmartAdConfig>(DEFAULT_SMART_AD_CONFIG);
  const [showAdStudio, setShowAdStudio] = useState<boolean>(false);
  const [adBreakActive, setAdBreakActive] = useState<boolean>(false);
  const [adBreakReason, setAdBreakReason] = useState<'between_songs' | 'preroll' | 'midroll'>(
    'between_songs'
  );
  const [adPhase, setAdPhase] = useState<'video' | 'outro_tag'>('video');
  const [adTotalMs, setAdTotalMs] = useState<number>(15000);
  const [adRemainingMs, setAdRemainingMs] = useState<number>(15000);
  const [adCurrentCommercial, setAdCurrentCommercial] = useState<any | null>(null);
  const [adMuted, setAdMuted] = useState<boolean>(false);
  const [dealStep, setDealStep] = useState<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const podcastVideoRef = useRef<HTMLVideoElement | null>(null);
  const adVideoRef = useRef<HTMLVideoElement | null>(null);
  const adTagAudioRef = useRef<HTMLAudioElement | null>(null);
  const readAloudTagAudioRef = useRef<HTMLAudioElement | null>(null);
  const readingPanelRef = useRef<HTMLDivElement | null>(null);
  const hubTopDeckRef = useRef<HTMLDivElement | null>(null);

  const scrollHubPlayerToTop = useCallback(() => {
    if (typeof window === 'undefined') return;
    const doScroll = () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    requestAnimationFrame(doScroll);
    window.setTimeout(doScroll, 65);
  }, []);

  const adBreakActiveRef = useRef<boolean>(false);
  const adPhaseRef = useRef<'video' | 'outro_tag'>('video');
  const adPodQueueRef = useRef<any[]>([]);
  const adPodIndexRef = useRef<number>(0);
  const pendingTrackAfterAdRef = useRef<PlayableDeckItem | null>(null);
  const resumeMediaTimeRef = useRef<number>(0);
  const songsPlayedSinceAdRef = useRef<number>(0);
  const listeningSecSinceAdRef = useRef<number>(0);
  const preRollPlayedIdsRef = useRef<Set<string>>(new Set());
  const musicSessionPreRollPlayedRef = useRef<boolean>(false);
  const bookSessionPreRollPlayedRef = useRef<boolean>(false);
  const globalAdSeedRef = useRef<number>(0);
  const autoMutedRef = useRef<boolean>(false);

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
      if (targetEl?.closest?.('[data-vl-mb-mute-toggle="true"]')) {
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
    };
    window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
    window.addEventListener('keydown', unlockAudio, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio, { capture: true } as any);
      window.removeEventListener('keydown', unlockAudio, { capture: true } as any);
    };
  }, []);

  // Full-platform ad pool inside Music & Books: focus on monetizable Bazaar (600+ SKUs, Organic, Dept, 55 Companies) & Bazaar Eat dishes!
  const rawUniversalPool = useUniversalPlatformAdPool(videos);
  const hubCommercialPool = useMemo(() => {
    const external = rawUniversalPool.filter((c) => c.pillar !== 'music_books');
    return external.length > 0 ? external : rawUniversalPool;
  }, [rawUniversalPool]);

  // Contextual sub-pools for Music/Podcasts vs Books/Audiobooks
  const musicContextualPool = useMemo(() => {
    const audioGear = hubCommercialPool.filter((c) =>
      /skullcandy|slyr|session|headset|wireless|audio|charger|sharge|keyboard|gmmk|bundle|studio|pro|bazaar_eat|organic/i.test(
        `${c.linkedProduct?.title || ''} ${c.caption || ''} ${c.subCategory || ''} ${c.pillar || ''}`
      )
    );
    return [...audioGear, ...hubCommercialPool.filter((c) => !audioGear.includes(c))];
  }, [hubCommercialPool]);

  const booksContextualPool = useMemo(() => {
    const cozyGear = hubCommercialPool.filter((c) =>
      /silk|pillow|brooklinen|chai|honey|kombucha|tea|ceramic|mous|sleeve|organic|matcha|garland|dept_|bazaar_eat/i.test(
        `${c.linkedProduct?.title || ''} ${c.caption || ''} ${c.subCategory || ''} ${c.pillar || ''}`
      )
    );
    return [...cozyGear, ...hubCommercialPool.filter((c) => !cozyGear.includes(c))];
  }, [hubCommercialPool]);

  const activeCompanionTrio = useMemo(() => {
    const pool = tab === 'books' || tab === 'audiobooks' ? booksContextualPool : musicContextualPool;
    return pickBalancedContextualAdTrio({
      pool,
      contextText:
        tab === 'books' || tab === 'audiobooks'
          ? `food tea organic cozy home lifestyle ${activeBookCategory}`
          : `tech audio wireless studio food dinner`,
      stepOffset: dealStep * 3,
    });
  }, [tab, activeBookCategory, booksContextualPool, musicContextualPool, dealStep]);

  const activeCompanionCommercial = activeCompanionTrio[0] || null;
  const activeCompanionProduct = activeCompanionCommercial?.linkedProduct || null;
  const activeAdProduct = (adCurrentCommercial || activeCompanionCommercial)?.linkedProduct || null;

  useEffect(() => {
    if (adBreakActive || hubCommercialPool.length < 2) return;
    const t = window.setInterval(() => setDealStep((s) => s + 1), 15000);
    return () => window.clearInterval(t);
  }, [adBreakActive, hubCommercialPool.length]);

  const applyMusicBooksFocus = useCallback(
    (focus: { tab?: string; itemId?: string; query?: string } | null) => {
      if (!focus) return;
      const targetTab = (focus.tab || 'books') as 'music' | 'audiobooks' | 'books' | 'podcasts';
      if (['music', 'audiobooks', 'books', 'podcasts'].includes(targetTab)) {
        setTab(targetTab);
      }
      if (targetTab === 'books') {
        const matchedBook = CURATED_BOOKS_LIBRARY.find(
          (b) =>
            b.id === focus.itemId ||
            `mb-book-${b.id}` === focus.itemId ||
            (focus.query && b.title.toLowerCase() === focus.query.toLowerCase())
        );
        if (matchedBook) {
          setActiveBookCategory('all');
          setSearchQuery('');
          setReadingBook(matchedBook);
          window.setTimeout(() => {
            readingPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 120);
          return;
        }
        if (focus.query) {
          setActiveBookCategory('all');
          setSearchQuery(focus.query.replace(/^📚\s*"?|"?\s*by\s+.*$/g, '').trim());
        }
      } else if (targetTab === 'music') {
        const fullTrack = FULL_LENGTH_FEATURED_TRACKS.find(
          (t) => t.id === focus.itemId || `mb-track-${t.id}` === focus.itemId
        );
        if (fullTrack) {
          setNowPlaying({ ...fullTrack, mediaSourceKind: 'music' });
          setIsPlayingAudio(true);
          scrollHubPlayerToTop();
          return;
        }
        const matchedGenre = EXPANDED_MUSIC_GENRES.find(
          (g) => g.id === focus.itemId || `mb-mgenre-${g.id}` === focus.itemId
        );
        if (matchedGenre) {
          setActiveMusicGenreId(matchedGenre.id);
          setSearchQuery('');
        }
      } else if (targetTab === 'audiobooks') {
        const matchedAudioGenre = EXPANDED_AUDIOBOOK_GENRES.find(
          (g) => g.id === focus.itemId || `mb-agenre-${g.id}` === focus.itemId
        );
        if (matchedAudioGenre) {
          setActiveAudiobookGenreId(matchedAudioGenre.id);
          setSearchQuery('');
        }
      }
      scrollHubPlayerToTop();
    },
    [scrollHubPlayerToTop]
  );

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('vl_music_books_focus');
      if (raw) {
        sessionStorage.removeItem('vl_music_books_focus');
        applyMusicBooksFocus(JSON.parse(raw));
      }
    } catch {}
    const onFocusEvt = (ev: any) => {
      if (ev?.detail) {
        try {
          sessionStorage.removeItem('vl_music_books_focus');
        } catch {}
        applyMusicBooksFocus(ev.detail);
      }
    };
    window.addEventListener('vl:music-books-focus', onFocusEvt);
    return () => window.removeEventListener('vl:music-books-focus', onFocusEvt);
  }, [applyMusicBooksFocus]);

  const openDealProduct = useCallback(
    (prod: any) => {
      if (!prod) return;
      recordSmartAdEvent('click', { cfg: smartAdCfg });
      if (resolveAdPillar(prod) === 'music_books') {
        applyMusicBooksFocus({
          tab: prod.musicBooksTab,
          itemId: prod.musicBooksItemId || prod.id,
          query: prod.musicBooksQuery || prod.title,
        });
        return;
      }
      routeUniversalAdDestination(prod, {
        onSelectView,
        onOpenBazaarProduct: (p) => {
          if (onOpenProductInMarket) onOpenProductInMarket(p);
          else onSelectView('market');
        },
      });
    },
    [smartAdCfg, applyMusicBooksFocus, onSelectView, onOpenProductInMarket]
  );

  // ── Ad Break Engine (Between-Songs Radio Ads + Pre-Roll & 10m Mid-Roll on Audiobooks/Podcasts) ──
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
      kind: adBreakReason === 'preroll' ? 'preroll' : 'midroll',
      durationSec: Math.round(adTotalMs / 1000),
      cfg: smartAdCfg,
    });

    adPodQueueRef.current = [];
    adPodIndexRef.current = 0;
    songsPlayedSinceAdRef.current = 0;
    listeningSecSinceAdRef.current = 0;
    setAdPhase('video');
    setAdBreakActive(false);
    setAdRemainingMs(15000);

    const nextPending = pendingTrackAfterAdRef.current;
    pendingTrackAfterAdRef.current = null;

    if (nextPending) {
      setNowPlaying(nextPending);
      setIsPlayingAudio(true);
      window.setTimeout(() => {
        if (nextPending.isVideo) {
          podcastVideoRef.current?.play().catch(() => {});
        } else {
          audioRef.current?.play().catch(() => {});
        }
      }, 60);
      return;
    }

    // Resume paused audiobook or podcast at exact timestamp
    if (nowPlaying?.isVideo && podcastVideoRef.current) {
      if (resumeMediaTimeRef.current > 0) {
        try {
          podcastVideoRef.current.currentTime = resumeMediaTimeRef.current;
        } catch {}
      }
      podcastVideoRef.current.play().catch(() => {});
    } else if (audioRef.current) {
      if (resumeMediaTimeRef.current > 0) {
        try {
          audioRef.current.currentTime = resumeMediaTimeRef.current;
        } catch {}
      }
      setIsPlayingAudio(true);
      audioRef.current.play().catch(() => {});
    }
  }, [adBreakReason, adTotalMs, smartAdCfg, nowPlaying?.isVideo]);

  const beginAdOutroTag = useCallback(() => {
    const nextIdx = adPodIndexRef.current + 1;
    if (nextIdx < adPodQueueRef.current.length) {
      const nextSpot = adPodQueueRef.current[nextIdx];
      adPodIndexRef.current = nextIdx;
      const nextMs = Math.max(HUB_AD_MIN_MS, Math.round(Number(nextSpot.duration || 12) * 1000));
      recordSmartAdEvent('impression', {
        kind: adBreakReason === 'preroll' ? 'preroll' : 'midroll',
        cfg: smartAdCfg,
      });
      setAdCurrentCommercial(nextSpot);
      setAdTotalMs(nextMs + 4800);
      setAdRemainingMs(nextMs + 4800);
      setAdPhase('video');
      return;
    }
    setAdPhase('outro_tag');
    setAdTotalMs(4800);
    setAdRemainingMs(4800);
  }, [adBreakReason, smartAdCfg]);

  const triggerHubAdBreak = useCallback(
    (
      reason: 'between_songs' | 'preroll' | 'midroll',
      nextTrackAfterAd: PlayableDeckItem | null = null
    ): boolean => {
      if (hubCommercialPool.length === 0 || smartAdCfg.subscriptionPlan === 'premium') return false;
      const contextTitle =
        nextTrackAfterAd?.title || nowPlaying?.title || (tab === 'books' ? 'books' : 'music');
      const pod = selectDynamicAdPod({
        pool: tab === 'audiobooks' ? booksContextualPool : musicContextualPool,
        currentMovie: {
          id: nextTrackAfterAd?.id || nowPlaying?.id || 'music-hub',
          caption: `${contextTitle} ${tab}`,
          hashtags: [tab],
        },
        kind: reason === 'preroll' || reason === 'between_songs' ? 'preroll' : 'midroll',
        cfg: smartAdCfg,
        seedOffset: globalAdSeedRef.current++,
        spotCountOverride:
          reason === 'midroll'
            ? resolveProgressiveAdCount(
                'midroll',
                listeningSecSinceAdRef.current || smartAdCfg.intervalMinutes * 60,
                null,
                { intervalMinutes: smartAdCfg.intervalMinutes }
              )
            : 1,
      });
      if (pod.length === 0) return false;

      // Pause active audio/podcast stream cleanly
      if (audioRef.current) {
        resumeMediaTimeRef.current =
          reason === 'midroll' ? Number(audioRef.current.currentTime || 0) : 0;
        audioRef.current.pause();
      }
      if (podcastVideoRef.current) {
        resumeMediaTimeRef.current =
          reason === 'midroll' ? Number(podcastVideoRef.current.currentTime || 0) : 0;
        podcastVideoRef.current.pause();
      }

      pendingTrackAfterAdRef.current = nextTrackAfterAd;
      const firstSpot = pod[0];
      const firstMs = Math.max(10000, Math.round(Number(firstSpot.duration || 12) * 1000));
      adPodQueueRef.current = pod;
      adPodIndexRef.current = 0;
      recordSmartAdEvent('impression', {
        kind: reason === 'preroll' ? 'preroll' : 'midroll',
        cfg: smartAdCfg,
      });

      setDealStep((s) => s + 1);
      setAdBreakReason(reason);
      setAdCurrentCommercial(firstSpot);
      setAdPhase('video');
      setAdTotalMs(firstMs + 4800);
      setAdRemainingMs(firstMs + 4800);
      setAdBreakActive(true);
      return true;
    },
    [hubCommercialPool.length, smartAdCfg, nowPlaying, tab, booksContextualPool, musicContextualPool]
  );

  // 10-minute listening timer for continuous Music, Audiobooks & Podcasts (`Ad Engine (10m)`)
  useEffect(() => {
    if (!nowPlaying || adBreakActive || smartAdCfg.subscriptionPlan === 'premium') return;
    if (!isPlayingAudio && !nowPlaying.isVideo) return;

    const intervalSec = Math.max(60, Number(smartAdCfg.intervalMinutes || 10) * 60);
    const listenTimer = window.setInterval(() => {
      if (adBreakActiveRef.current) return;
      if (nowPlaying.isVideo && podcastVideoRef.current?.paused) return;
      if (!nowPlaying.isVideo && audioRef.current?.paused) return;

      listeningSecSinceAdRef.current += 1;
      // On spoken audiobooks & podcasts, pause right at the 10-minute mark -> show VibeLoop advert -> resume!
      // On music songs, let the current song finish naturally and play the VibeLoop advert right before the next song!
      if (
        listeningSecSinceAdRef.current >= intervalSec &&
        (nowPlaying.mediaSourceKind === 'audiobook' || nowPlaying.mediaSourceKind === 'podcast')
      ) {
        triggerHubAdBreak('midroll', null);
      }
    }, 1000);
    return () => window.clearInterval(listenTimer);
  }, [nowPlaying, isPlayingAudio, adBreakActive, smartAdCfg, triggerHubAdBreak]);

  // Drive active VibeLoop <video> commercial + spoken "VibeLoop & Sphera Bazaar" voiceover tag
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
        const fullVideoMs = Math.max(HUB_AD_MIN_MS, Math.round(elNow.duration * 1000));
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

  // Freeze-recovery watchdog for Music & Books full-stage video ad breaks
  useEffect(() => {
    if (!adBreakActive || adPhase !== 'video' || !adCurrentCommercial?.videoUrl) return;
    return attachVideoFreezeWatchdog(() => adVideoRef.current, {
      shouldBePlaying: () => Boolean(adBreakActiveRef.current),
      onUnrecoverableStall: () => beginAdOutroTag(),
    });
  }, [adBreakActive, adPhase, adCurrentCommercial?.id, adCurrentCommercial?.videoUrl, beginAdOutroTag]);

  const fetchMusicBySeeds = useCallback(async (seeds: string[], prependFullTracks: boolean) => {
    setMusicLoading(true);
    try {
      const qs =
        seeds.length > 1
          ? `kind=song&queries=${encodeURIComponent(seeds.join('|'))}`
          : `kind=song&q=${encodeURIComponent(seeds[0] || 'Afrobeats Top Hits')}`;
      const res = await fetch(`/api/v1/audio-catalog?${qs}`);
      const data = await res.json();
      const fetched: CuratedTrackItem[] = Array.isArray(data?.items) ? data.items : [];
      setTracks(prependFullTracks ? [...FULL_LENGTH_FEATURED_TRACKS, ...fetched] : fetched);
    } catch {
      if (prependFullTracks) setTracks(FULL_LENGTH_FEATURED_TRACKS);
    } finally {
      setMusicLoading(false);
    }
  }, []);

  const fetchAudiobooksBySeeds = useCallback(async (seeds: string[]) => {
    setAudiobookLoading(true);
    try {
      const qs =
        seeds.length > 1
          ? `kind=audiobook&queries=${encodeURIComponent(seeds.join('|'))}`
          : `kind=audiobook&q=${encodeURIComponent(seeds[0] || 'bestseller audiobook')}`;
      const res = await fetch(`/api/v1/audio-catalog?${qs}`);
      const data = await res.json();
      const fetched: CuratedTrackItem[] = Array.isArray(data?.items) ? data.items : [];
      if (fetched.length > 0) setAudiobooks(fetched);
    } catch {
    } finally {
      setAudiobookLoading(false);
    }
  }, []);

  const fetchLiveBooks = useCallback(async (q: string, categoryTag: string) => {
    setBooksLoading(true);
    try {
      const res = await fetch(`/api/v1/audio-catalog?kind=book&q=${encodeURIComponent(q)}`);
      const data = await res.json();
      const items: CuratedBookItem[] = (Array.isArray(data?.items) ? data.items : []).map(
        (b: any, i: number) => ({
          id: String(b.id || `live-bk-${i}`),
          title: String(b.title || 'Classic Book'),
          author: String(b.author || 'Author'),
          category: categoryTag,
          year: b.year ? String(b.year) : undefined,
          cover: String(b.cover || FALLBACK_BOOK_COVER),
          summary: String(b.summary || 'Available in the VibeLoop Reading Room.'),
          readUrl: b.readUrl ? String(b.readUrl) : undefined,
        })
      );
      setLiveBooks(items);
    } catch {
    } finally {
      setBooksLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMusicBySeeds(EXPANDED_MUSIC_GENRES[0].queries, true);
    fetchAudiobooksBySeeds(EXPANDED_AUDIOBOOK_GENRES[0].queries);
    fetchLiveBooks('bestseller classic philosophy adventure mystery', 'all');

    fetch('/api/v1/podcasts', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        const list = Array.isArray(d?.podcasts)
          ? d.podcasts
          : Array.isArray(d?.episodes)
            ? d.episodes
            : [];
        setPodcasts(list);
      })
      .catch(() => {});

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
      for (const el of [
        audioRef.current,
        podcastVideoRef.current,
        adVideoRef.current,
        adTagAudioRef.current,
        readAloudTagAudioRef.current,
      ]) {
        if (el) {
          try {
            el.onended = null;
            el.pause();
          } catch {}
        }
      }
    };
  }, [fetchMusicBySeeds, fetchAudiobooksBySeeds, fetchLiveBooks]);

  const displayedBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseCurated =
      activeBookCategory === 'all'
        ? CURATED_BOOKS_LIBRARY
        : CURATED_BOOKS_LIBRARY.filter((b) => b.category === activeBookCategory);

    const filteredCurated = q
      ? CURATED_BOOKS_LIBRARY.filter((b) =>
          `${b.title} ${b.author} ${b.summary}`.toLowerCase().includes(q)
        )
      : baseCurated;

    const seen = new Set(
      filteredCurated.map((b) => b.title.toLowerCase().replace(/[^a-z0-9]+/g, ''))
    );
    const extras: CuratedBookItem[] = [];
    for (const lb of liveBooks) {
      const norm = lb.title.toLowerCase().replace(/[^a-z0-9]+/g, '');
      if (!seen.has(norm)) {
        seen.add(norm);
        extras.push(lb);
      }
    }
    return [...filteredCurated, ...extras];
  }, [activeBookCategory, liveBooks, searchQuery]);

  const startOrQueueDeckItem = useCallback(
    (
      item: PlayableDeckItem,
      queueList: PlayableDeckItem[],
      sourceKind: 'music' | 'audiobook' | 'podcast'
    ) => {
      const enrichedItem: PlayableDeckItem = { ...item, mediaSourceKind: sourceKind };
      const enrichedQueue = queueList.map((q) => ({ ...q, mediaSourceKind: sourceKind }));
      setActiveQueue(enrichedQueue);

      // Always jump straight to the top Now-Playing / Video Ad Stage so the user sees what is going on!
      scrollHubPlayerToTop();

      if (adBreakActiveRef.current) {
        try {
          audioRef.current?.pause();
          podcastVideoRef.current?.pause();
        } catch {}
        pendingTrackAfterAdRef.current = enrichedItem;
        setNowPlaying(enrichedItem);
        return;
      }

      const intervalSec = Math.max(60, Number(smartAdCfg.intervalMinutes || 10) * 60);

      // Opening 0:00 Pre-Roll before first Music session track AND before Spoken Audiobooks & Podcasts
      if (
        smartAdCfg.preRollEnabled &&
        smartAdCfg.subscriptionPlan !== 'premium' &&
        ((sourceKind === 'music' && !musicSessionPreRollPlayedRef.current) ||
          ((sourceKind === 'audiobook' || sourceKind === 'podcast') &&
            !preRollPlayedIdsRef.current.has(enrichedItem.id)))
      ) {
        if (sourceKind === 'music') {
          musicSessionPreRollPlayedRef.current = true;
        } else {
          preRollPlayedIdsRef.current.add(enrichedItem.id);
        }
        setNowPlaying(enrichedItem);
        if (triggerHubAdBreak('preroll', enrichedItem)) {
          return;
        }
      }

      // Music: Radio ad break every 3 songs OR when 10m of listening has accumulated
      if (
        sourceKind === 'music' &&
        smartAdCfg.subscriptionPlan !== 'premium' &&
        (songsPlayedSinceAdRef.current >= SONGS_BETWEEN_AD_BREAKS ||
          listeningSecSinceAdRef.current >= intervalSec)
      ) {
        setNowPlaying(enrichedItem);
        if (triggerHubAdBreak('between_songs', enrichedItem)) {
          return;
        }
      }

      if (sourceKind === 'music') {
        songsPlayedSinceAdRef.current += 1;
      }

      setNowPlaying(enrichedItem);
      setIsPlayingAudio(true);
      setTimeout(() => {
        if (enrichedItem.isVideo) {
          podcastVideoRef.current?.play().catch(() => {});
        } else {
          audioRef.current?.play().catch(() => {});
        }
      }, 45);
    },
    [smartAdCfg, triggerHubAdBreak, scrollHubPlayerToTop]
  );

  const stepQueue = useCallback(
    (delta: 1 | -1) => {
      if (!nowPlaying || activeQueue.length < 2 || adBreakActive) return;
      const idx = activeQueue.findIndex((t) => t.id === nowPlaying.id);
      const nextIdx = idx >= 0 ? (idx + delta + activeQueue.length) % activeQueue.length : 0;
      const nextTrack = activeQueue[nextIdx];
      if (nextTrack) {
        startOrQueueDeckItem(
          nextTrack,
          activeQueue,
          nextTrack.mediaSourceKind || 'music'
        );
      }
    },
    [nowPlaying, activeQueue, adBreakActive, startOrQueueDeckItem]
  );

  const handleSearch = () => {
    const q = searchQuery.trim();
    if (!q) return;
    if (tab === 'music') {
      setActiveMusicGenreId('search');
      fetchMusicBySeeds([q], false);
    } else if (tab === 'audiobooks') {
      setActiveAudiobookGenreId('search');
      fetchAudiobooksBySeeds([q]);
    } else if (tab === 'books') {
      fetchLiveBooks(q, activeBookCategory);
    }
  };

  // Placement 3B: Read-Aloud with Official "VibeLoop & Sphera Bazaar" Audio Sponsor Intro
  const toggleReadAloud = (book: CuratedBookItem) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify('Speech read-aloud is not supported in this browser.');
      return;
    }
    if (speakingAloud || sponsorIntroSpeaking) {
      window.speechSynthesis.cancel();
      if (readAloudTagAudioRef.current) {
        readAloudTagAudioRef.current.pause();
        readAloudTagAudioRef.current.currentTime = 0;
      }
      setSponsorIntroSpeaking(false);
      setSpeakingAloud(false);
      return;
    }

    window.speechSynthesis.cancel();
    const speakBookBody = () => {
      setSponsorIntroSpeaking(false);
      const chaptersText =
        Array.isArray(book.chapters) && book.chapters.length > 0
          ? ` Key takeaways: ${book.chapters.join(' ')}`
          : '';
      const utter = new SpeechSynthesisUtterance(
        `${book.title}, by ${book.author}. ${book.summary}${chaptersText}`
      );
      utter.onend = () => setSpeakingAloud(false);
      setSpeakingAloud(true);
      window.speechSynthesis.speak(utter);
    };

    if (
      smartAdCfg.preRollEnabled &&
      smartAdCfg.subscriptionPlan !== 'premium' &&
      readAloudTagAudioRef.current
    ) {
      recordSmartAdEvent('impression', { kind: 'preroll', cfg: smartAdCfg });
      setSponsorIntroSpeaking(true);
      setSpeakingAloud(true);
      const tagEl = readAloudTagAudioRef.current;
      tagEl.currentTime = 0;
      tagEl.onended = () => {
        recordSmartAdEvent('complete', { kind: 'preroll', durationSec: 5, cfg: smartAdCfg });
        speakBookBody();
      };
      tagEl.onerror = () => speakBookBody();
      tagEl.play().catch(() => speakBookBody());
      return;
    }

    speakBookBody();
  };

  const openBookReader = (bk: CuratedBookItem) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (readAloudTagAudioRef.current) {
      readAloudTagAudioRef.current.pause();
      readAloudTagAudioRef.current.currentTime = 0;
    }
    setSponsorIntroSpeaking(false);
    setSpeakingAloud(false);
    setDealStep((s) => s + 1);
    setReadingBook(bk);
    if (
      !bookSessionPreRollPlayedRef.current &&
      smartAdCfg.preRollEnabled &&
      smartAdCfg.subscriptionPlan !== 'premium'
    ) {
      bookSessionPreRollPlayedRef.current = true;
      triggerHubAdBreak('preroll', null);
      scrollHubPlayerToTop();
      return;
    }
    setTimeout(() => {
      readingPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // Placement 2 Helper: Crystal-Clear In-Grid Product Advert Card (Inserted every 8 items!)
  const renderInGridDealCard = (
    slotIdx: number,
    pool: any[],
    headerBadge: string
  ): React.ReactNode => {
    if (smartAdCfg.subscriptionPlan === 'premium' || pool.length === 0) return null;
    const adItem = pool[(slotIdx + dealStep) % pool.length];
    const p = adItem?.linkedProduct;
    if (!adItem || !p?.title) return null;
    const priceLabel = formatAdPriceLabel(p);
    const ctaVerb = formatAdCtaLabel(p).replace(/\s*→$/, '');
    const pillarBadge = resolveAdPillarBadge(p);

    return (
      <div
        key={`in-grid-ad-${headerBadge}-${slotIdx}`}
        data-vl-musicbooks-grid-ad="true"
        onClick={() => openDealProduct(p)}
        style={{
          borderRadius: 14,
          overflow: 'hidden',
          background: 'linear-gradient(160deg, #0B1426, #071E18)',
          border: '2px solid rgba(52, 211, 153, 0.8)',
          boxShadow: '0 12px 30px rgba(0, 0, 0, 0.55)',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            padding: '6px 10px',
            background: 'linear-gradient(90deg, #065F46, #047857)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <span style={{ color: '#ECFDF5', fontSize: 9.5, fontWeight: 900, letterSpacing: '0.04em' }}>
            {headerBadge}
          </span>
          <span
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
            {priceLabel}
          </span>
        </div>

        <div style={{ position: 'relative', width: '100%', height: 156, background: '#050814' }}>
          {adItem.videoUrl ? (
            <>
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
            <VibeLoopStageShowcaseSpot adClip={adItem} compact active muted />
          )}
          <span
            style={{
              position: 'absolute',
              right: 8,
              top: 8,
              padding: '2px 7px',
              borderRadius: 999,
              background: 'rgba(10, 14, 26, 0.85)',
              border: '1px solid rgba(116, 102, 245, 0.65)',
              color: '#FFFFFF',
              fontSize: 9.5,
              fontWeight: 900,
            }}
          >
            VibeLoop Ad
          </span>
        </div>

        <div
          style={{
            padding: '10px 11px 11px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            flex: 1,
          }}
        >
          <div style={{ fontSize: 10, fontWeight: 900, color: '#6EE7B7' }}>
            {pillarBadge}
          </div>
          <div
            style={{
              fontSize: 13,
              fontWeight: 900,
              color: '#FFFFFF',
              lineHeight: 1.3,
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
              marginTop: 'auto',
              padding: '7px 10px',
              borderRadius: 8,
              background: 'linear-gradient(135deg, #34D399, #10B981)',
              color: '#022C22',
              fontSize: 11.5,
              fontWeight: 900,
              textAlign: 'center',
            }}
          >
            ⚡ Tap to {ctaVerb} · {priceLabel} →
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 1420,
        margin: '0 auto',
        padding: '16px 20px 84px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        color: '#F8FAFC',
      }}
    >
      <audio ref={readAloudTagAudioRef} src={VIBELOOP_SPHERA_TAG_AUDIO_URL} preload="auto" />

      {/* Hero Header + Ad Engine (10m) Console Toggle */}
      <div
        style={{
          padding: '20px 22px',
          borderRadius: 18,
          background:
            'linear-gradient(135deg, rgba(168, 85, 247, 0.22), rgba(16, 185, 129, 0.16) 55%, rgba(15, 23, 42, 0.96))',
          border: '1px solid rgba(168, 85, 247, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 900,
              letterSpacing: 0.7,
              color: '#D8B4FE',
              textTransform: 'uppercase',
            }}
          >
            18 Music Genres · 10 Audiobook Channels · 100+ Books &amp; Classics
          </div>
          <h1 style={{ margin: '4px 0 0', fontSize: 23, fontWeight: 900, color: '#FFFFFF' }}>
            🎧 Music, Spoken Audiobooks, Books &amp; Podcasts
          </h1>
          <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 4 }}>
            Stream non-stop Afrobeats, Amapiano, Gospel, R&amp;B &amp; global hits, listen to spoken audiobooks, or read 100+ classic &amp; modern books with voice read-aloud.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <AdIntervalQuickControl
            cfg={smartAdCfg}
            onNotify={onNotify}
            suffixLabel=" · 3 Songs"
            onOpenFullStudio={() => setShowAdStudio((s) => !s)}
          />
          <Link
            href="/music"
            style={{
              padding: '8px 13px',
              borderRadius: 10,
              border: '1px solid rgba(168, 85, 247, 0.5)',
              background: 'rgba(168, 85, 247, 0.16)',
              color: '#E9D5FF',
              fontSize: 12,
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            🎵 Full Music Studio ↗
          </Link>
          <Link
            href="/podcasts"
            style={{
              padding: '8px 13px',
              borderRadius: 10,
              border: '1px solid rgba(52, 211, 153, 0.5)',
              background: 'rgba(16, 185, 129, 0.16)',
              color: '#6EE7B7',
              fontSize: 12,
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            🎙️ Podcast Studio ↗
          </Link>
        </div>
      </div>

      {showAdStudio && <SmartAdEngineConsole compact onNotify={onNotify} />}

      {/* ===================================================================== */}
      {/* PLACEMENT 1 & 4: STICKY NOW-PLAYING DECK + RADIO/VIDEO AD BREAK STAGE */}
      {/* ===================================================================== */}
      {(nowPlaying || adBreakActive) && (
        <div
          ref={hubTopDeckRef}
          className="vl-music-sticky-deck"
          style={{
            position: 'sticky',
            top: 70,
            scrollMarginTop: 78,
            zIndex: 25,
            padding: '12px 16px',
            borderRadius: 16,
            background: 'rgba(12, 18, 34, 0.97)',
            backdropFilter: 'blur(12px)',
            border: adBreakActive ? '2px solid #FACC15' : '1.5px solid #10B981',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.72)',
          }}
        >
          {/* Full VibeLoop Radio/Video Commercial Stage inside Now-Playing Deck */}
          {adBreakActive && adCurrentCommercial && activeAdProduct ? (
            <div
              data-vl-musicbooks-ad-break="true"
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(220px, 310px) minmax(0, 1fr)',
                gap: 14,
                alignItems: 'center',
              }}
            >
              <audio ref={adTagAudioRef} src={VIBELOOP_SPHERA_TAG_AUDIO_URL} preload="auto" />
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '16 / 9',
                  borderRadius: 12,
                  overflow: 'hidden',
                  background: '#050814',
                  border: '1.5px solid rgba(52, 211, 153, 0.75)',
                }}
              >
                {adPhase === 'video' ? (
                  adCurrentCommercial.videoUrl ? (
                    <video
                      key={`mb-ad-${adCurrentCommercial.id}-${adPodIndexRef.current}`}
                      ref={adVideoRef}
                      src={upgradeToFastStartUrl(adCurrentCommercial.videoUrl)}
                      poster={adCurrentCommercial.coverUrl || activeAdProduct.imageUrl || undefined}
                      autoPlay
                      muted={adMuted}
                      playsInline
                      onEnded={beginAdOutroTag}
                      onError={beginAdOutroTag}
                      style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', background: '#050814' }}
                    />
                  ) : (
                    <VibeLoopStageShowcaseSpot
                      key={`mb-showcase-${adCurrentCommercial.id}-${adPodIndexRef.current}`}
                      adClip={adCurrentCommercial}
                      muted={adMuted}
                      active={adPhase === 'video'}
                      onTimeTick={(elapsedMs, totalBodyMs) => {
                        setAdTotalMs(totalBodyMs + 4800);
                        setAdRemainingMs(Math.max(4800, totalBodyMs - elapsedMs + 4800));
                      }}
                      onEnded={beginAdOutroTag}
                    />
                  )
                ) : (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      padding: 6,
                      boxSizing: 'border-box',
                      background:
                        'radial-gradient(circle, rgba(16, 185, 129, 0.35), rgba(8, 12, 24, 0.98))',
                    }}
                  >
                    {(adPodQueueRef.current.length > 0
                      ? adPodQueueRef.current.slice(0, 3)
                      : [{ linkedProduct: activeAdProduct }]
                    ).map((spot: any, idx: number) => {
                      const sp = spot?.linkedProduct || spot;
                      const img = sp?.imageUrl || spot?.coverUrl;
                      if (!img) return null;
                      return (
                        <img
                          key={`mb-outro-img-${idx}`}
                          src={img}
                          alt={sp?.title || 'Product'}
                          onClick={() => sp?.title && openDealProduct(sp)}
                          style={{
                            width: adPodQueueRef.current.length > 1 ? 64 : 84,
                            height: adPodQueueRef.current.length > 1 ? 64 : 84,
                            borderRadius: 12,
                            objectFit: 'contain',
                            background: '#FFF',
                            padding: 4,
                            cursor: 'pointer',
                            border: '1.5px solid rgba(52, 211, 153, 0.65)',
                          }}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
                <div
                  style={{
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
                      background: 'rgba(6, 78, 59, 0.9)',
                      border: '1px solid #34D399',
                      color: '#ECFDF5',
                      fontSize: 10.5,
                      fontWeight: 900,
                    }}
                  >
                    📺{' '}
                    {adBreakReason === 'between_songs'
                      ? 'VIBELOOP RADIO SPONSOR BREAK'
                      : adBreakReason === 'preroll'
                        ? 'PRE-ROLL SPONSOR'
                        : '10M AUDIO AD BREAK'}{' '}
                    ·{' '}
                    {adPhase === 'outro_tag'
                      ? `${Math.max(1, adPodQueueRef.current.length)} DEALS`
                      : `AD ${Math.min(Math.max(1, adPodQueueRef.current.length), adPodIndexRef.current + 1)} OF ${Math.max(1, adPodQueueRef.current.length)}`}{' '}
                    · RESUMING IN {Math.max(1, Math.ceil(adRemainingMs / 1000))}S
                  </span>
                  <button
                    type="button"
                    data-vl-mb-mute-toggle="true"
                    onClick={() => {
                      const next = !adMuted;
                      setAdMuted(next);
                      if (adVideoRef.current) adVideoRef.current.muted = next;
                      if (adTagAudioRef.current) adTagAudioRef.current.muted = next;
                    }}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      border: '1px solid rgba(255,255,255,0.3)',
                      background: '#0F172A',
                      color: '#FFFFFF',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {adMuted ? '🔇 Tap for Sound' : '🔊 Sound On'}
                  </button>
                </div>

                <div style={{ fontSize: 16, fontWeight: 900, color: '#FFFFFF' }}>
                  {activeAdProduct.title} ·{' '}
                  <span style={{ color: '#FDE047' }}>
                    {formatAdPriceLabel(activeAdProduct)}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => openDealProduct(activeAdProduct)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 999,
                      border: 'none',
                      background: 'linear-gradient(135deg, #34D399, #10B981)',
                      color: '#022C22',
                      fontSize: 12.5,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    ⚡ {formatAdCtaLabel(activeAdProduct).replace(/\s*→$/, '')} · {resolveAdPillarBadge(activeAdProduct)} →
                  </button>
                  {(pendingTrackAfterAdRef.current || nowPlaying) && (
                    <span style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
                      Up next:{' '}
                      {(pendingTrackAfterAdRef.current || nowPlaying)?.title}
                    </span>
                  )}
                </div>

                {/* All 3 Advertised Platform Products in This Pod — Tap Any to Shop */}
                {adPodQueueRef.current.length > 1 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                    {adPodQueueRef.current.slice(0, 3).map((spot, sIdx) => {
                      const sp = spot?.linkedProduct;
                      if (!sp?.title) return null;
                      const isCurrentSpot = sIdx === adPodIndexRef.current && adPhase === 'video';
                      return (
                        <button
                          key={`mb-pod-chip-${spot.id}-${sIdx}`}
                          type="button"
                          onClick={() => openDealProduct(sp)}
                          style={{
                            padding: '4px 9px',
                            borderRadius: 999,
                            border: isCurrentSpot
                              ? '1.5px solid #FACC15'
                              : '1px solid rgba(52, 211, 153, 0.45)',
                            background: isCurrentSpot
                              ? 'rgba(250, 204, 21, 0.16)'
                              : 'rgba(15, 23, 42, 0.85)',
                            color: '#F8FAFC',
                            fontSize: 10.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            maxWidth: 230,
                          }}
                        >
                          <span style={{ color: '#6EE7B7', fontWeight: 900 }}>#{sIdx + 1}</span>
                          <span
                            style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {sp.title}
                          </span>
                          <span style={{ color: '#FDE047', fontWeight: 900, flexShrink: 0 }}>
                            {formatAdPriceLabel(sp)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            nowPlaying && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                {nowPlaying.artwork && (
                  <img
                    src={nowPlaying.artwork}
                    alt={nowPlaying.title}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_TRACK_ART;
                    }}
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 10,
                      objectFit: 'cover',
                      flexShrink: 0,
                    }}
                  />
                )}
                <div style={{ minWidth: 160, flex: 1 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 900, color: '#6EE7B7' }}>
                    ▶ NOW PLAYING {nowPlaying.badge ? `· ${nowPlaying.badge}` : ''}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 900, color: '#FFFFFF' }}>
                    {nowPlaying.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{nowPlaying.artist}</div>
                </div>

                {/* Placement 4: Sticky Now-Playing 3-Product Companion Deals */}
                {activeCompanionTrio.length > 0 && smartAdCfg.subscriptionPlan !== 'premium' && (
                  <div
                    data-vl-nowplaying-companion-ad="true"
                    style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}
                  >
                    {activeCompanionTrio.map((cItem, cIdx) => {
                      const cp = cItem?.linkedProduct;
                      if (!cp?.title) return null;
                      return (
                        <button
                          key={`mb-comp-${cItem.id}-${cIdx}`}
                          type="button"
                          onClick={() => openDealProduct(cp)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 999,
                            border:
                              cIdx === 0
                                ? '1.5px solid rgba(52, 211, 153, 0.72)'
                                : '1px solid rgba(148, 163, 184, 0.28)',
                            background:
                              cIdx === 0
                                ? 'linear-gradient(90deg, rgba(6, 78, 59, 0.8), rgba(15, 23, 42, 0.95))'
                                : 'rgba(15, 23, 42, 0.92)',
                            color: '#FFFFFF',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            cursor: 'pointer',
                            maxWidth: 225,
                          }}
                        >
                          {cp.imageUrl && (
                            <img
                              src={cp.imageUrl}
                              alt=""
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: 5,
                                objectFit: 'contain',
                                background: '#FFF',
                                flexShrink: 0,
                              }}
                            />
                          )}
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 800,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {cp.title}
                          </span>
                          <span style={{ fontSize: 11, fontWeight: 900, color: '#FDE047', flexShrink: 0 }}>
                            {formatAdPriceLabel(cp)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {!nowPlaying.isVideo && activeQueue.length > 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => stepQueue(-1)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: '1px solid #334155',
                        background: '#0F172A',
                        color: '#F8FAFC',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ⏮ Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => stepQueue(1)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: '1px solid #334155',
                        background: '#0F172A',
                        color: '#F8FAFC',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Next ⏭
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlayNext((v) => !v)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: autoPlayNext ? '1px solid #34D399' : '1px solid #334155',
                        background: autoPlayNext ? 'rgba(16, 185, 129, 0.18)' : '#0F172A',
                        color: autoPlayNext ? '#6EE7B7' : '#94A3B8',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {autoPlayNext ? '🔁 Continuous: ON' : '🔁 Continuous: OFF'}
                    </button>
                  </div>
                )}

                {nowPlaying.isVideo ? (
                  <video
                    key={nowPlaying.previewUrl}
                    ref={podcastVideoRef}
                    src={nowPlaying.previewUrl}
                    controls
                    autoPlay
                    playsInline
                    onPlay={() => setIsPlayingAudio(true)}
                    onPause={() => setIsPlayingAudio(false)}
                    style={{ width: '100%', maxHeight: 320, borderRadius: 10, background: '#000' }}
                  />
                ) : (
                  <audio
                    ref={audioRef}
                    src={nowPlaying.previewUrl}
                    controls
                    autoPlay={isPlayingAudio}
                    onPlay={() => setIsPlayingAudio(true)}
                    onPause={() => setIsPlayingAudio(false)}
                    onEnded={() => {
                      if (autoPlayNext && activeQueue.length > 1) {
                        stepQueue(1);
                      } else {
                        setIsPlayingAudio(false);
                      }
                    }}
                    style={{ flex: 2, minWidth: 230, height: 38 }}
                  />
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* Always-Visible Top 3-Spotlight Store & Bazaar Eat Strip (Shown before playback begins; switches to Sticky Deck once playing!) */}
      {!nowPlaying && !adBreakActive && activeCompanionTrio.length > 0 && smartAdCfg.subscriptionPlan !== 'premium' && (
        <div
          data-vl-musicbooks-top-ad-strip="true"
          style={{
            padding: '11px 14px',
            borderRadius: 15,
            background: 'rgba(13, 19, 35, 0.95)',
            border: '1px solid rgba(52, 211, 153, 0.42)',
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 900, color: '#6EE7B7', letterSpacing: '0.03em' }}>
              🛍️ FEATURED ON VIBELOOP · SPHERA BAZAAR &amp; BAZAAR EAT
            </span>
            <button
              type="button"
              onClick={() => setDealStep((s) => s + 1)}
              style={{
                padding: '3px 10px',
                borderRadius: 999,
                border: '1px solid #2E3A59',
                background: '#192136',
                color: '#CBD5E1',
                fontSize: 10.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              ↻ Next 3
            </button>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(225px, 1fr))',
              gap: 10,
            }}
          >
            {activeCompanionTrio.map((cItem, cIdx) => {
              const cp = cItem?.linkedProduct;
              if (!cp?.title) return null;
              const pillar = resolveAdPillar(cp);
              const badge = resolveAdPillarBadge(cp);
              const priceLabel = formatAdPriceLabel(cp);
              const ctaLabel = formatAdCtaLabel(cp);
              return (
                <div
                  key={`mb-top-strip-${cItem.id}-${cIdx}`}
                  onClick={() => openDealProduct(cp)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 12,
                    background: '#090E1B',
                    border:
                      pillar === 'bazaar_eat'
                        ? '1px solid rgba(249, 115, 22, 0.5)'
                        : '1px solid rgba(52, 211, 153, 0.42)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    cursor: 'pointer',
                  }}
                >
                  {cItem.videoUrl ? (
                    <video
                      src={cItem.videoUrl}
                      poster={cItem.coverUrl || cp.imageUrl || undefined}
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="metadata"
                      onCanPlay={(e) => {
                        e.currentTarget.muted = true;
                        e.currentTarget.play().catch(() => {});
                      }}
                      style={{
                        width: 84,
                        height: 50,
                        borderRadius: 9,
                        objectFit: 'cover',
                        background: '#050814',
                        border: '1px solid rgba(52, 211, 153, 0.45)',
                        flexShrink: 0,
                        display: 'block',
                      }}
                    />
                  ) : null}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 9.5, fontWeight: 900, color: '#94A3B8' }}>{badge}</div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: '#F8FAFC',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {cp.title}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 }}>
                      <span style={{ fontSize: 12, fontWeight: 900, color: '#34D399' }}>{priceLabel}</span>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: pillar === 'bazaar_eat' ? '#EA580C' : '#10B981',
                          color: pillar === 'bazaar_eat' ? '#FFFFFF' : '#022C22',
                          fontSize: 10,
                          fontWeight: 900,
                        }}
                      >
                        {ctaLabel}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mode Tabs + Search */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'music' as const, label: `🎵 Music & Charts (${tracks.length})` },
            { id: 'audiobooks' as const, label: `🎧 Spoken Audiobooks (${audiobooks.length})` },
            { id: 'books' as const, label: `📚 Books & Classics (${displayedBooks.length})` },
            { id: 'podcasts' as const, label: `🎙️ Podcasts (${podcasts.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                padding: '9px 15px',
                borderRadius: 11,
                border: tab === t.id ? '1.5px solid #C084FC' : '1px solid #26314E',
                background: tab === t.id ? 'rgba(168, 85, 247, 0.22)' : '#121726',
                color: tab === t.id ? '#FFFFFF' : '#94A3B8',
                fontSize: 12.5,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab !== 'podcasts' && (
          <div style={{ display: 'flex', gap: 6, flex: 1, minWidth: 240, maxWidth: 440 }}>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearch();
              }}
              placeholder={
                tab === 'music'
                  ? 'Search any song or artist (Burna Boy, Tyla, SZA, Drake, Gospel)…'
                  : tab === 'audiobooks'
                    ? 'Search audiobooks, authors, biographies, business…'
                    : 'Search 1,000,000+ books, authors, or topics…'
              }
              style={{
                flex: 1,
                padding: '9px 13px',
                borderRadius: 10,
                border: '1px solid #334155',
                background: '#090D18',
                color: '#F8FAFC',
                fontSize: 12.5,
                outline: 'none',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  padding: '9px 11px',
                  borderRadius: 10,
                  border: '1px solid #334155',
                  background: '#141B2D',
                  color: '#CBD5E1',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            )}
            <button
              type="button"
              onClick={handleSearch}
              style={{
                padding: '9px 14px',
                borderRadius: 10,
                border: 'none',
                background: '#A855F7',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              Search
            </button>
          </div>
        )}
      </div>

      {/* Main 2-Column Workspace + Eye-Level Right-Hand 3-Ad Rail (Matches For You, VL Tube & Watch Party!) */}
      <div
        className="vl-tube-theater-grid"
        style={{
          display: 'grid',
          gridTemplateColumns:
            smartAdCfg.subscriptionPlan !== 'premium' && activeCompanionTrio.length > 0
              ? 'minmax(0, 1fr) 316px'
              : 'minmax(0, 1fr)',
          gap: 16,
          alignItems: 'start',
        }}
      >
      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ================================================================= */}
      {/* 1. MUSIC TAB (18 GENRES + RADIO AD BREAKS + IN-GRID DEAL CARDS)   */}
      {/* ================================================================= */}
      {tab === 'music' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
            {tracks.length > 0 && (
              <button
                type="button"
                onClick={() => startOrQueueDeckItem(tracks[0], tracks, 'music')}
                style={{
                  padding: '7px 14px',
                  borderRadius: 999,
                  border: 'none',
                  background: 'linear-gradient(135deg, #10B981, #059669)',
                  color: '#042F2E',
                  fontSize: 11.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                ▶ Play All ({tracks.length})
              </button>
            )}
            {EXPANDED_MUSIC_GENRES.map((g) => {
              const sel = activeMusicGenreId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setActiveMusicGenreId(g.id);
                    setSearchQuery('');
                    const withFull = g.id === 'afrobeats' || g.id === 'lofi_focus';
                    fetchMusicBySeeds(g.queries, withFull);
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: sel ? '1.5px solid #C084FC' : '1px solid #26314E',
                    background: sel ? 'rgba(168, 85, 247, 0.24)' : '#151B2D',
                    color: sel ? '#F3E8FF' : '#CBD5E1',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {g.label}
                </button>
              );
            })}
          </div>

          {musicLoading ? (
            <div style={{ padding: 20, fontSize: 13, color: '#94A3B8' }}>
              Loading chart tracks &amp; studio sessions…
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))',
                gap: 13,
              }}
            >
              {tracks.map((tr, idx) => {
                const active = nowPlaying?.id === tr.id && !adBreakActive;
                return (
                  <React.Fragment key={tr.id}>
                    <div
                      onClick={() => startOrQueueDeckItem(tr, tracks, 'music')}
                      style={{
                        padding: 11,
                        borderRadius: 14,
                        background: '#13192B',
                        border: active ? '1.5px solid #10B981' : '1px solid #232E47',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 7,
                      }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          aspectRatio: '1 / 1',
                          borderRadius: 10,
                          overflow: 'hidden',
                          background: '#090D18',
                        }}
                      >
                        <img
                          src={tr.artwork || FALLBACK_TRACK_ART}
                          alt={tr.title}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_TRACK_ART;
                          }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                        {tr.badge && (
                          <span
                            style={{
                              position: 'absolute',
                              left: 7,
                              top: 7,
                              padding: '2px 7px',
                              borderRadius: 999,
                              background: 'rgba(16, 185, 129, 0.92)',
                              color: '#022C22',
                              fontSize: 9.5,
                              fontWeight: 900,
                            }}
                          >
                            {tr.badge}
                          </span>
                        )}
                        <span
                          style={{
                            position: 'absolute',
                            right: 8,
                            bottom: 8,
                            width: 34,
                            height: 34,
                            borderRadius: 17,
                            background: '#10B981',
                            color: '#042F2E',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 900,
                            fontSize: 13,
                            boxShadow: '0 4px 12px rgba(0,0,0,0.55)',
                          }}
                        >
                          {active && isPlayingAudio ? '⏸' : '▶'}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: '#FFFFFF',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {tr.title}
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          color: '#94A3B8',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {tr.artist}
                      </div>
                    </div>
                    {(idx === 2 || (idx > 2 && (idx - 2) % 6 === 0)) &&
                      renderInGridDealCard(
                        idx === 2 ? 0 : Math.floor((idx - 2) / 6),
                        musicContextualPool,
                        '🎧 AUDIO & STUDIO DEAL'
                      )}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. SPOKEN AUDIOBOOKS TAB (10 CHANNELS + PRE/MID-ROLL + DEAL CARDS)*/}
      {/* ================================================================= */}
      {tab === 'audiobooks' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
            {audiobooks.length > 0 && (
              <button
                type="button"
                onClick={() => startOrQueueDeckItem(audiobooks[0], audiobooks, 'audiobook')}
                style={{
                  padding: '7px 14px',
                  borderRadius: 999,
                  border: 'none',
                  background: 'linear-gradient(135deg, #10B981, #059669)',
                  color: '#042F2E',
                  fontSize: 11.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                ▶ Play Audiobook Queue ({audiobooks.length})
              </button>
            )}
            {EXPANDED_AUDIOBOOK_GENRES.map((ag) => {
              const sel = activeAudiobookGenreId === ag.id;
              return (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => {
                    setActiveAudiobookGenreId(ag.id);
                    setSearchQuery('');
                    fetchAudiobooksBySeeds(ag.queries);
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: sel ? '1.5px solid #C084FC' : '1px solid #26314E',
                    background: sel ? 'rgba(168, 85, 247, 0.24)' : '#151B2D',
                    color: sel ? '#F3E8FF' : '#CBD5E1',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {ag.label}
                </button>
              );
            })}
          </div>

          {audiobookLoading ? (
            <div style={{ padding: 20, fontSize: 13, color: '#94A3B8' }}>
              Loading spoken audiobooks…
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: 14,
              }}
            >
              {audiobooks.map((ab, idx) => {
                const active = nowPlaying?.id === ab.id && !adBreakActive;
                return (
                  <React.Fragment key={ab.id}>
                    <div
                      onClick={() => startOrQueueDeckItem(ab, audiobooks, 'audiobook')}
                      style={{
                        padding: 12,
                        borderRadius: 14,
                        background: '#13192B',
                        border: active ? '1.5px solid #10B981' : '1px solid #232E47',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <img
                        src={ab.artwork || FALLBACK_BOOK_COVER}
                        alt={ab.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_BOOK_COVER;
                        }}
                        style={{
                          width: '100%',
                          aspectRatio: '1 / 1',
                          borderRadius: 10,
                          objectFit: 'cover',
                          background: '#090D18',
                        }}
                      />
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: '#FFFFFF',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {ab.title}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{ab.artist}</div>
                      <button
                        type="button"
                        style={{
                          marginTop: 'auto',
                          padding: '7px 10px',
                          borderRadius: 8,
                          border: 'none',
                          background: active ? '#34D399' : '#10B981',
                          color: '#042F2E',
                          fontSize: 11.5,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        {active && isPlayingAudio ? '⏸ Playing Narration' : '🎧 Listen Now'}
                      </button>
                    </div>
                    {(idx === 2 || (idx > 2 && (idx - 2) % 6 === 0)) &&
                      renderInGridDealCard(
                        idx === 2 ? 0 : Math.floor((idx - 2) / 6),
                        booksContextualPool,
                        "🎧 LISTENER'S DEAL"
                      )}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. BOOKS & CLASSICS TAB (READING ROOM SPONSOR + IN-GRID DEALS)    */}
      {/* ================================================================= */}
      {tab === 'books' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
            {BOOK_CATEGORIES.map((cat) => {
              const sel = activeBookCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveBookCategory(cat.id);
                    setSearchQuery('');
                    fetchLiveBooks(cat.openLibraryQuery, cat.id);
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: sel ? '1.5px solid #C084FC' : '1px solid #26314E',
                    background: sel ? 'rgba(168, 85, 247, 0.24)' : '#151B2D',
                    color: sel ? '#F3E8FF' : '#CBD5E1',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Placement 3: Reading Room with Eye-Level Side Companion Advert + Read-Aloud Sponsor Voiceover */}
          {readingBook && (
            <div
              ref={readingPanelRef}
              className="vl-tube-theater-grid"
              style={{
                padding: 20,
                borderRadius: 18,
                background: 'linear-gradient(145deg, #161E35, #0F1526)',
                border: '1.5px solid #C084FC',
                display: 'grid',
                gridTemplateColumns:
                  activeCompanionCommercial && smartAdCfg.subscriptionPlan !== 'premium'
                    ? 'minmax(0, 1fr) 295px'
                    : 'minmax(0, 1fr)',
                gap: 18,
                alignItems: 'start',
                boxShadow: '0 18px 44px rgba(0, 0, 0, 0.65)',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 14,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center', minWidth: 0 }}>
                    <img
                      src={readingBook.cover || FALLBACK_BOOK_COVER}
                      alt={readingBook.title}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_BOOK_COVER;
                      }}
                      style={{
                        width: 68,
                        height: 96,
                        borderRadius: 10,
                        objectFit: 'cover',
                        border: '1px solid rgba(192, 132, 252, 0.5)',
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 900,
                          color: '#D8B4FE',
                          letterSpacing: '0.05em',
                        }}
                      >
                        📖 VIBELOOP READING ROOM {readingBook.year ? `· ${readingBook.year}` : ''}
                      </div>
                      <div style={{ fontSize: 19, fontWeight: 900, color: '#FFFFFF', marginTop: 2 }}>
                        {readingBook.title}
                      </div>
                      <div style={{ fontSize: 13, color: '#CBD5E1', fontWeight: 700, marginTop: 2 }}>
                        by {readingBook.author}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => setReaderFontSize((s) => Math.max(13, s - 1))}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: '1px solid #334155',
                        background: '#0E1424',
                        color: '#E2E8F0',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      onClick={() => setReaderFontSize((s) => Math.min(21, s + 1))}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: '1px solid #334155',
                        background: '#0E1424',
                        color: '#E2E8F0',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      A+
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleReadAloud(readingBook)}
                      style={{
                        padding: '7px 13px',
                        borderRadius: 9,
                        border: 'none',
                        background: speakingAloud ? '#F59E0B' : '#10B981',
                        color: '#042F2E',
                        fontSize: 12,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      {speakingAloud ? '⏹ Stop Voice' : '🔊 Read Aloud'}
                    </button>
                    {readingBook.readUrl && (
                      <a
                        href={readingBook.readUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          padding: '7px 13px',
                          borderRadius: 9,
                          background: '#7C3AED',
                          color: '#FFFFFF',
                          fontSize: 12,
                          fontWeight: 900,
                          textDecoration: 'none',
                        }}
                      >
                        📖 Open Full Book Text ↗
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                          window.speechSynthesis.cancel();
                        }
                        if (readAloudTagAudioRef.current) {
                          readAloudTagAudioRef.current.pause();
                          readAloudTagAudioRef.current.currentTime = 0;
                        }
                        setSponsorIntroSpeaking(false);
                        setSpeakingAloud(false);
                        setReadingBook(null);
                      }}
                      style={{
                        padding: '7px 11px',
                        borderRadius: 9,
                        border: '1px solid #334155',
                        background: '#0E1424',
                        color: '#CBD5E1',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ✕ Close
                    </button>
                  </div>
                </div>

                {sponsorIntroSpeaking && (
                  <div
                    style={{
                      padding: '7px 12px',
                      borderRadius: 10,
                      background: 'rgba(6, 78, 59, 0.72)',
                      border: '1px solid #34D399',
                      color: '#ECFDF5',
                      fontSize: 11.5,
                      fontWeight: 900,
                    }}
                  >
                    🎙️ Playing VibeLoop &amp; Sphera Bazaar audio sponsor intro — book narration starts in a moment…
                  </div>
                )}

                <p
                  style={{
                    margin: 0,
                    fontSize: readerFontSize,
                    color: '#F1F5F9',
                    lineHeight: 1.7,
                  }}
                >
                  {readingBook.summary}
                </p>

                {Array.isArray(readingBook.chapters) && readingBook.chapters.length > 0 && (
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 12,
                      background: 'rgba(15, 23, 42, 0.78)',
                      border: '1px solid rgba(192, 132, 252, 0.35)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 900, color: '#6EE7B7' }}>
                      📌 KEY CHAPTERS &amp; CORE TAKEAWAYS
                    </div>
                    {readingBook.chapters.map((ch, idx) => (
                      <div
                        key={idx}
                        style={{ fontSize: readerFontSize - 1, color: '#E2E8F0', lineHeight: 1.55 }}
                      >
                        • {ch}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Eye-Level Reading Room 3-Product Companion Advert Rail */}
              {activeCompanionTrio.length > 0 &&
                smartAdCfg.subscriptionPlan !== 'premium' && (
                  <aside
                    data-vl-reading-room-ad="true"
                    style={{
                      padding: 11,
                      borderRadius: 15,
                      background: '#090F1E',
                      border: '1.5px solid rgba(52, 211, 153, 0.45)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 9,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <span style={{ fontSize: 10.5, fontWeight: 900, color: '#6EE7B7' }}>
                        🛍️ READING ROOM DEALS (3)
                      </span>
                      <button
                        type="button"
                        onClick={() => setDealStep((s) => s + 1)}
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          border: '1px solid rgba(52, 211, 153, 0.5)',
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

                    {activeCompanionTrio.map((cItem, rIdx) => {
                      const rp = cItem?.linkedProduct;
                      if (!rp?.title) return null;
                      return (
                        <div
                          key={`rr-deal-${cItem.id}-${rIdx}`}
                          onClick={() => openDealProduct(rp)}
                          style={{
                            cursor: 'pointer',
                            padding: 8,
                            borderRadius: 11,
                            background: 'rgba(15, 23, 42, 0.85)',
                            border:
                              rIdx === 0
                                ? '1px solid rgba(52, 211, 153, 0.5)'
                                : '1px solid rgba(148, 163, 184, 0.18)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                          }}
                        >
                          {rIdx === 0 ? (
                            <div
                              style={{
                                position: 'relative',
                                width: '100%',
                                height: 112,
                                borderRadius: 8,
                                overflow: 'hidden',
                                background: '#050814',
                              }}
                            >
                              {cItem.videoUrl ? (
                                <>
                                  <video
                                    key={cItem.id}
                                    src={cItem.videoUrl}
                                    poster={cItem.coverUrl || rp.imageUrl || undefined}
                                    autoPlay
                                    muted
                                    loop
                                    playsInline
                                    preload="metadata"
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                  />
                                  {rp.imageUrl && (
                                    <img
                                      src={rp.imageUrl}
                                      alt={rp.title}
                                      style={{
                                        position: 'absolute',
                                        left: 6,
                                        bottom: 6,
                                        width: 40,
                                        height: 40,
                                        borderRadius: 8,
                                        objectFit: 'contain',
                                        background: '#FFFFFF',
                                        padding: 2,
                                        border: '1.5px solid #34D399',
                                      }}
                                    />
                                  )}
                                </>
                              ) : (
                                <VibeLoopStageShowcaseSpot adClip={cItem} compact active muted />
                              )}
                            </div>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {rp.imageUrl && (
                                <img
                                  src={rp.imageUrl}
                                  alt={rp.title}
                                  style={{
                                    width: 42,
                                    height: 42,
                                    borderRadius: 8,
                                    objectFit: 'contain',
                                    background: '#FFFFFF',
                                    padding: 2,
                                    flexShrink: 0,
                                  }}
                                />
                              )}
                              <div
                                style={{
                                  fontSize: 11.5,
                                  fontWeight: 800,
                                  color: '#F8FAFC',
                                  lineHeight: 1.25,
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                }}
                              >
                                {rp.title}
                              </div>
                            </div>
                          )}
                          {rIdx === 0 && (
                            <div style={{ fontSize: 12, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.25 }}>
                              {rp.title}
                            </div>
                          )}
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
                            ⚡ Shop · ${Number(rp.priceUsd || 29.99).toFixed(2)} →
                          </div>
                        </div>
                      );
                    })}
                  </aside>
                )}
            </div>
          )}

          {booksLoading && (
            <div style={{ fontSize: 12, color: '#A78BFA', fontWeight: 700 }}>
              ✨ Loading additional editions from Project Gutenberg &amp; OpenLibrary…
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
              gap: 14,
            }}
          >
            {displayedBooks.map((bk, idx) => {
              const isOpen = readingBook?.id === bk.id;
              return (
                <React.Fragment key={bk.id}>
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 14,
                      background: '#13192B',
                      border: isOpen ? '1.5px solid #C084FC' : '1px solid #232E47',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div
                      onClick={() => openBookReader(bk)}
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: 228,
                        borderRadius: 10,
                        overflow: 'hidden',
                        background: '#090D18',
                        cursor: 'pointer',
                      }}
                    >
                      <img
                        src={bk.cover || FALLBACK_BOOK_COVER}
                        alt={bk.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_BOOK_COVER;
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      {bk.year && (
                        <span
                          style={{
                            position: 'absolute',
                            right: 7,
                            top: 7,
                            padding: '2px 7px',
                            borderRadius: 999,
                            background: 'rgba(15, 23, 42, 0.88)',
                            border: '1px solid rgba(192, 132, 252, 0.45)',
                            color: '#E9D5FF',
                            fontSize: 10,
                            fontWeight: 800,
                          }}
                        >
                          {bk.year}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: '#FFFFFF',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {bk.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{bk.author}</div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: '#CBD5E1',
                        lineHeight: 1.4,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {bk.summary}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 'auto', paddingTop: 4 }}>
                      <button
                        type="button"
                        onClick={() => openBookReader(bk)}
                        style={{
                          flex: 1,
                          padding: '7px 10px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#A855F7',
                          color: '#FFFFFF',
                          fontSize: 11.5,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        📖 Read / Listen
                      </button>
                      {bk.readUrl ? (
                        <a
                          href={bk.readUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            padding: '7px 9px',
                            borderRadius: 8,
                            border: '1px solid rgba(52, 211, 153, 0.5)',
                            background: 'rgba(16, 185, 129, 0.14)',
                            color: '#6EE7B7',
                            fontSize: 11,
                            fontWeight: 800,
                            textDecoration: 'none',
                          }}
                        >
                          Full ↗
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectView('market')}
                          style={{
                            padding: '7px 9px',
                            borderRadius: 8,
                            border: '1px solid #334155',
                            background: '#1A2238',
                            color: '#E2E8F0',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          🛍️ Print
                        </button>
                      )}
                    </div>
                  </div>
                  {(idx === 2 || (idx > 2 && (idx - 2) % 6 === 0)) &&
                    renderInGridDealCard(
                      idx === 2 ? 0 : Math.floor((idx - 2) / 6),
                      booksContextualPool,
                      "📚 READER'S PICK"
                    )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 4. PODCASTS TAB (WITH PRE-ROLL & 10M MID-ROLL AD ENGINE)          */}
      {/* ================================================================= */}
      {tab === 'podcasts' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 14,
          }}
        >
          {podcasts.map((ep: any, idx: number) => {
            const mediaSrc = ep.mediaUrl || ep.audioUrl || ep.videoUrl || '';
            const isVid = ep.mediaKind === 'video' || /\.mp4(\?|$)/i.test(mediaSrc);
            const podItem: PlayableDeckItem = {
              id: ep.id || `pod-${idx}`,
              title: ep.title || `Episode #${idx + 1}`,
              artist: ep.creatorDisplayName || ep.showTitle || 'VibeLoop Podcasts',
              artwork: ep.coverUrl || '',
              previewUrl: mediaSrc,
              isVideo: isVid,
              mediaSourceKind: 'podcast',
            };
            return (
              <React.Fragment key={ep.id || idx}>
                <div
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: '#13192B',
                    border:
                      nowPlaying?.id === podItem.id && !adBreakActive
                        ? '1.5px solid #10B981'
                        : '1px solid #232E47',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: 10.5, fontWeight: 900, color: '#6EE7B7' }}>
                    {ep.showTitle || ep.category || 'VIBELOOP PODCAST'}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#FFFFFF' }}>
                    {ep.title || `Podcast Episode #${idx + 1}`}
                  </div>
                  <div style={{ fontSize: 12, color: '#94A3B8', lineHeight: 1.45 }}>
                    {ep.description || ep.summary || 'VibeLoop Creator Episode'}
                  </div>
                  {mediaSrc && (
                    <button
                      type="button"
                      onClick={() => startOrQueueDeckItem(podItem, [podItem], 'podcast')}
                      style={{
                        marginTop: 'auto',
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: 'none',
                        background: '#10B981',
                        color: '#042F2E',
                        fontSize: 12,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      ▶ Play {isVid ? 'Video ' : ''}Episode
                    </button>
                  )}
                </div>
                {(idx === 1 || (podcasts.length <= 2 && idx === podcasts.length - 1) || (idx > 1 && (idx - 1) % 4 === 0)) &&
                  renderInGridDealCard(
                    Math.max(0, Math.floor(idx / 2)),
                    musicContextualPool,
                    '🎙️ PODCAST SPONSOR'
                  )}
              </React.Fragment>
            );
          })}
        </div>
      )}
      </div>

      {/* Persistent Eye-Level Right-Hand 3-Ad Rail on Music & Books (Live Video & Studio Showcases Across Bazaar & Bazaar Eat) */}
      {smartAdCfg.subscriptionPlan !== 'premium' && activeCompanionTrio.length > 0 && (
        <VibeLoopSideAdRail
          ads={activeCompanionTrio}
          isPlaying={true}
          width={316}
          stickyTop={74}
          onNextBatch={() => setDealStep((s) => s + 1)}
          onSelectAd={(adItem) => {
            if (adItem?.linkedProduct) {
              openDealProduct(adItem.linkedProduct);
            }
          }}
        />
      )}
      </div>
    </div>
  );
}
