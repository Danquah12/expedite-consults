'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { VIBELOOP_ORIGINALS_SEASON1 } from '@/lib/vibeloop-originals-catalog';
import type { VlViewMode } from './VibeLoopWorkspace';

export type OriginalsGenreId =
  | 'historical_epic'
  | 'biblical_drama'
  | 'modern_global_drama'
  | 'scifi_thriller'
  | 'cinema_documentary';

export type OriginalsAudioMode =
  | 'dialogue_and_score'
  | 'narrator_and_score'
  | 'score_only';

export interface OriginalsCastCharacter {
  id: string;
  name: string;
  role: string;
  physicalDescription: string;
  wardrobeAndProps: string;
  portraitPrompt: string;
  portraitUrl?: string;
}

export interface OriginalsSubtitleCue {
  start: number;
  end: number;
  text: string;
  speaker?: string;
}

export interface OriginalsChapterTurnExt {
  turnNumber: 2 | 3;
  stageLabel: string;
  extensionDurationSec: number;
  cumulativeEndSec: number;
  compiledExtensionPrompt: string;
}

export interface OriginalsChapterPlan {
  chapterIndex: number;
  chapterTitle: string;
  timeRangeLabel: string;
  setting: string;
  turn1Visual: string;
  turn2Visual: string;
  turn3Visual: string;
  turn1Speech: string;
  turn2Speech: string;
  turn3Speech: string;
  musicAndFoley: string;
  subtitles: OriginalsSubtitleCue[];
}

export interface OriginalsMoviePlan {
  title: string;
  logline: string;
  genre: OriginalsGenreId;
  genreLabel: string;
  audioMode: OriginalsAudioMode;
  runtimeSec: number;
  chapterCount: number;
  aspectRatio: '16:9' | '9:16';
  visualStyleBible: string;
  castBible: OriginalsCastCharacter[];
  chapters: OriginalsChapterPlan[];
}

interface ProducedOriginalRecord {
  id: string;
  title: string;
  logline: string;
  genreLabel: string;
  masterVideoUrl: string;
  chapterUrls: string[];
  coverUrl?: string;
  aspectRatio: '16:9' | '9:16';
  runtimeSec: number;
  subtitles: OriginalsSubtitleCue[];
  createdAt: string;
  publishedVideoId?: string;
}

interface StudioWalletState {
  loaded: boolean;
  authenticated: boolean;
  username: string | null;
  isAdminBypass: boolean;
  hasProPass: boolean;
  proPassExpiresAt: string | null;
  coinBalance: number;
  runtimeCoins: Record<number, number>;
  proPassCoins: number;
  proPassUsd: number;
}

const ORIGINALS_HISTORY_KEY = 'vl_originals_studio_history_v1';

export const PRELOADED_CAST_BIBLE_ACTORS: Array<{
  key: string;
  name: string;
  role: string;
  genre: OriginalsGenreId;
  portraitUrl: string;
  physicalDescription: string;
  wardrobeAndProps: string;
}> = [
  {
    key: 'theron',
    name: 'Commander Theron',
    role: 'Veteran Archer & Father',
    genre: 'historical_epic',
    portraitUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110482211-07e37539.jpg',
    physicalDescription:
      'Seasoned 44-year-old Mediterranean archer commander with a full trimmed dark beard with silver threads, expressive brown eyes, sun-weathered olive skin.',
    wardrobeAndProps:
      'Dark bronze leather lamellar armor over burgundy woven linen tunic, leather bracers, ash-wood longbow and quiver.',
  },
  {
    key: 'kaelen',
    name: 'Kaelen',
    role: 'Young Heir & Apprentice',
    genre: 'historical_epic',
    portraitUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110494645-9a45f8df.jpg',
    physicalDescription:
      'Earnest 20-year-old Mediterranean young man with curly dark brown hair, determined dark eyes, lean athletic build.',
    wardrobeAndProps:
      'Slate-blue molded leather cuirass over off-white woven linen tunic, leather forearm bracers, recurve bow.',
  },
  {
    key: 'joseph',
    name: 'Joseph',
    role: 'Steward of Wisdom & Faith',
    genre: 'biblical_drama',
    portraitUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110509157-5898db51.jpg',
    physicalDescription:
      'Dignified 30-year-old ancient Semitic man with warm deep-brown eyes, natural skin texture, neatly trimmed dark beard.',
    wardrobeAndProps:
      'Authentic handwoven royal cream linen steward robes with subtle woven gold border trim.',
  },
  {
    key: 'amenhotep',
    name: 'Chamberlain Amenhotep',
    role: 'Royal Court Counselor',
    genre: 'biblical_drama',
    portraitUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110522271-a65ea37e.jpg',
    physicalDescription:
      'Regal 46-year-old ancient Egyptian royal court chamberlain with shaved head, bronze complexion, wise observant gaze.',
    wardrobeAndProps:
      'Authentic white pleated royal linen vestments and hammered bronze-and-lapis collar.',
  },
  {
    key: 'elena',
    name: 'Elena Mensah',
    role: 'Visionary Founder & CEO',
    genre: 'modern_global_drama',
    portraitUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110532692-e65c7fe8.jpg',
    physicalDescription:
      'Charismatic 32-year-old Black African woman executive founder with natural glowing skin texture, elegant braided updo, poised gaze.',
    wardrobeAndProps:
      'Tailored midnight-navy structured blazer over ivory silk blouse, minimalist gold watch.',
  },
  {
    key: 'marcus',
    name: 'Marcus Vance',
    role: 'Co-Founder & Strategist',
    genre: 'modern_global_drama',
    portraitUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110543372-58821ef6.jpg',
    physicalDescription:
      'Sharp 37-year-old man co-founder with close-cropped hair, neat short beard, intense thoughtful expression.',
    wardrobeAndProps:
      'Charcoal tailored wool jacket over slate knit turtleneck.',
  },
];

const ORIGINALS_STORY_PRESETS: Array<{
  label: string;
  genre: OriginalsGenreId;
  runtimeSec: number;
  audioMode: OriginalsAudioMode;
  idea: string;
}> = [
  {
    label: '🏹 Mythic Epic (Odyssey Style)',
    genre: 'historical_epic',
    runtimeSec: 60,
    audioMode: 'dialogue_and_score',
    idea: 'In a sunlit Mediterranean wildflower olive grove, veteran archer Commander Theron trains his young heir Kaelen with a hand-carved ash longbow before sailing across the Aegean Sea, passing down an unbreakable oath of courage and honor.',
  },
  {
    label: '📜 Biblical & Restoration Drama',
    genre: 'biblical_drama',
    runtimeSec: 60,
    audioMode: 'dialogue_and_score',
    idea: 'Inside an ancient sandstone royal court illuminated by warm golden shafts of daylight and bronze oil lamps, Joseph stands with calm dignity interpreting the royal vision of seven abundant harvests and seven years of famine, rising from forgotten trial to steward of wisdom.',
  },
  {
    label: '🌍 Global & Nollywood Prestige Drama',
    genre: 'modern_global_drama',
    runtimeSec: 60,
    audioMode: 'dialogue_and_score',
    idea: 'At golden twilight inside a glass penthouse overlooking the city skyline, visionary founder Elena Mensah confronts her co-founder Marcus Vance over a high-stakes buyout, choosing integrity and creator legacy over quick applause.',
  },
  {
    label: '🚀 Sci-Fi Frontier Thriller',
    genre: 'scifi_thriller',
    runtimeSec: 60,
    audioMode: 'dialogue_and_score',
    idea: 'Aboard a deep-space exploration vessel orbiting Europa’s glowing ice canyons, two mission commanders discover a rhythmic acoustic signal rising beneath the frozen ocean and make the historic decision to descend.',
  },
  {
    label: '🎥 Narrated Cinema Documentary',
    genre: 'cinema_documentary',
    runtimeSec: 60,
    audioMode: 'narrator_and_score',
    idea: 'An intimate 8K theatrical documentary following master watchmakers, architects, and acoustic craftsmen preserving centuries-old human artistry in a rapidly automated world.',
  },
];

function attachMatchingPreloadedPortraits(plan: OriginalsMoviePlan): OriginalsMoviePlan {
  const byGenre = PRELOADED_CAST_BIBLE_ACTORS.filter((a) => a.genre === plan.genre);
  const pool = byGenre.length >= 2 ? byGenre : PRELOADED_CAST_BIBLE_ACTORS;
  return {
    ...plan,
    castBible: plan.castBible.map((c, idx) => {
      if (c.portraitUrl) return c;
      const exactName = PRELOADED_CAST_BIBLE_ACTORS.find((a) =>
        c.name.toLowerCase().includes(a.name.split(' ')[0].toLowerCase())
      );
      const match = exactName || byGenre[idx];
      if (!match) return c;
      return {
        ...c,
        portraitUrl: match.portraitUrl,
      };
    }),
  };
}

function rebuildAllSubtitles(chapters: OriginalsChapterPlan[]): OriginalsSubtitleCue[] {
  const all: OriginalsSubtitleCue[] = [];
  chapters.forEach((ch, idx) => {
    const offset = idx * 30;
    const s1 = String(ch.turn1Speech || '').trim();
    const s2 = String(ch.turn2Speech || '').trim();
    const s3 = String(ch.turn3Speech || '').trim();
    if (s1) {
      all.push({
        start: Number((offset + 0.8).toFixed(1)),
        end: Number((offset + 11.2).toFixed(1)),
        text: s1,
      });
    }
    if (s2) {
      all.push({
        start: Number((offset + 12.6).toFixed(1)),
        end: Number((offset + 21.3).toFixed(1)),
        text: s2,
      });
    }
    if (s3) {
      all.push({
        start: Number((offset + 22.5).toFixed(1)),
        end: Number((offset + 28.6).toFixed(1)),
        text: s3,
      });
    }
  });
  return all;
}

function formatVttTimestamp(sec: number): string {
  const safe = Math.max(0, sec);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

function buildWebVttFile(cues: OriginalsSubtitleCue[]): string {
  const lines = ['WEBVTT', ''];
  cues.forEach((cue, i) => {
    lines.push(String(i + 1));
    lines.push(`${formatVttTimestamp(cue.start)} --> ${formatVttTimestamp(cue.end)}`);
    lines.push(cue.text);
    lines.push('');
  });
  return lines.join('\n');
}

function countWords(s: string): number {
  const t = String(s || '').trim();
  return t ? t.split(/\s+/).filter(Boolean).length : 0;
}

export function VibeLoopOriginalsStudio({
  onNotify,
  onSelectView,
  onPlayInTube,
}: {
  onNotify: (msg: string) => void;
  onSelectView: (v: VlViewMode) => void;
  onPlayInTube?: (videoId: string) => void;
}) {
  const [idea, setIdea] = useState<string>(ORIGINALS_STORY_PRESETS[0].idea);
  const [genre, setGenre] = useState<OriginalsGenreId>('historical_epic');
  const [runtimeSec, setRuntimeSec] = useState<number>(60);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
  const [audioMode, setAudioMode] = useState<OriginalsAudioMode>('dialogue_and_score');

  const [wallet, setWallet] = useState<StudioWalletState>({
    loaded: false,
    authenticated: false,
    username: null,
    isAdminBypass: false,
    hasProPass: false,
    proPassExpiresAt: null,
    coinBalance: 0,
    runtimeCoins: { 30: 150, 60: 300, 90: 450, 120: 600 },
    proPassCoins: 1450,
    proPassUsd: 29,
  });
  const [walletBusy, setWalletBusy] = useState<boolean>(false);

  const [planning, setPlanning] = useState<boolean>(false);
  const [moviePlan, setMoviePlan] = useState<OriginalsMoviePlan | null>(null);
  const [portraitLoadingId, setPortraitLoadingId] = useState<string | null>(null);
  const [castPickerForId, setCastPickerForId] = useState<string | null>(null);

  const [producing, setProducing] = useState<boolean>(false);
  const [prodStatus, setProdStatus] = useState<string>('');
  const [completedChapterCount, setCompletedChapterCount] = useState<number>(0);

  const [activeFilm, setActiveFilm] = useState<ProducedOriginalRecord | null>(null);
  const [history, setHistory] = useState<ProducedOriginalRecord[]>([]);
  const [publishing, setPublishing] = useState<boolean>(false);

  // Theater preview player state
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const [subtitlesOn, setSubtitlesOn] = useState<boolean>(true);
  const [activeCueText, setActiveCueText] = useState<string>('');
  const [playlistChapterIdx, setPlaylistChapterIdx] = useState<number>(0);

  const [userInitiatedPreviewPlay, setUserInitiatedPreviewPlay] = useState<boolean>(false);

  const abortRef = useRef<boolean>(false);

  const refreshWallet = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/ai/originals-studio?wallet=1', { cache: 'no-store' });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d?.ok) {
        setWallet({
          loaded: true,
          authenticated: Boolean(d.authenticated),
          username: d.username || null,
          isAdminBypass: Boolean(d.isAdminBypass),
          hasProPass: Boolean(d.hasProPass),
          proPassExpiresAt: d.proPassExpiresAt || null,
          coinBalance: Number(d.coinBalance || 0),
          runtimeCoins: d.pricing?.runtimeCoins || { 30: 150, 60: 300, 90: 450, 120: 600 },
          proPassCoins: Number(d.pricing?.proPassCoins || 1450),
          proPassUsd: Number(d.pricing?.proPassUsd || 29),
        });
      }
    } catch {}
  }, []);

  useEffect(() => {
    void refreshWallet();
    const defaultPremiereHistory: ProducedOriginalRecord[] = VIBELOOP_ORIGINALS_SEASON1.map((f) => ({
      id: f.id,
      title: f.title,
      logline: f.logline,
      genreLabel: f.genreLabel,
      masterVideoUrl: f.videoUrl,
      chapterUrls: [f.videoUrl],
      coverUrl: f.coverUrl,
      aspectRatio: '16:9',
      runtimeSec: f.durationSec,
      subtitles: f.captions,
      createdAt: f.publishedAt,
      publishedVideoId: f.id,
    }));
    try {
      const raw = localStorage.getItem(ORIGINALS_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const seen = new Set(parsed.map((p: any) => p.id));
          const combined = [
            ...parsed,
            ...defaultPremiereHistory.filter((d) => !seen.has(d.id)),
          ];
          setHistory(combined);
          setActiveFilm(combined[0]);
          return () => {
            abortRef.current = true;
          };
        }
      }
    } catch {}
    setHistory(defaultPremiereHistory);
    setActiveFilm(defaultPremiereHistory[0] || null);
    return () => {
      abortRef.current = true;
      try {
        previewVideoRef.current?.pause();
      } catch {}
    };
  }, [refreshWallet]);

  const handleTopUpCoins = async (coins = 1000) => {
    setWalletBusy(true);
    try {
      const res = await fetch('/api/v1/ai/originals-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'topup_studio_coins', coins }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d?.error || 'Could not top up VL Coins.');
      await refreshWallet();
      onNotify(`⚡ +${coins.toLocaleString()} VL Coins added to your Creator Wallet!`);
    } catch (err: any) {
      onNotify(err?.message || 'Sign in to add VL Coins.');
    } finally {
      setWalletBusy(false);
    }
  };

  const handleActivateProPass = async () => {
    setWalletBusy(true);
    try {
      const res = await fetch('/api/v1/ai/originals-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'activate_pro_pass' }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d?.error || 'Could not activate Originals Pro Pass.');
      await refreshWallet();
      onNotify('🌟 VibeLoop Originals Unlimited Pro Pass activated for 30 days!');
    } catch (err: any) {
      onNotify(err?.message || 'Top up VL Coins first to unlock Originals Pro.');
    } finally {
      setWalletBusy(false);
    }
  };

  const saveHistory = (next: ProducedOriginalRecord[]) => {
    const trimmed = next.slice(0, 24);
    setHistory(trimmed);
    try {
      localStorage.setItem(ORIGINALS_HISTORY_KEY, JSON.stringify(trimmed));
    } catch {}
  };

  const effectiveRuntime = moviePlan?.runtimeSec || runtimeSec;
  const requiredCoinsForRuntime =
    wallet.isAdminBypass || wallet.hasProPass
      ? 0
      : wallet.runtimeCoins[effectiveRuntime] || Math.round((effectiveRuntime / 30) * 150);

  const livePlanSubtitles = useMemo(() => {
    if (!moviePlan) return [];
    return rebuildAllSubtitles(moviePlan.chapters);
  }, [moviePlan]);

  const handleWriteScreenplay = async () => {
    const cleanIdea = idea.trim();
    if (cleanIdea.length < 4) {
      onNotify('Please enter a movie or episode story premise first.');
      return;
    }
    setPlanning(true);
    setProdStatus('✍️ AI Screenwriter & Shot Director is crafting your multi-chapter screenplay, Cast Bible, and timed subtitles (0 Coins)…');
    try {
      const res = await fetch('/api/v1/ai/originals-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'plan_movie',
          idea: cleanIdea,
          genre,
          runtimeSec,
          aspectRatio,
          audioMode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.plan) {
        throw new Error(data?.error || 'Could not generate movie screenplay.');
      }
      const hydratedPlan = attachMatchingPreloadedPortraits(data.plan);
      setMoviePlan(hydratedPlan);
      setProdStatus(
        `✓ Screenplay ready: "${hydratedPlan.title}" (${hydratedPlan.chapterCount} × 30s chapters = ${hydratedPlan.runtimeSec}s) with preloaded Cast Bible portraits attached!`
      );
    } catch (err: any) {
      setProdStatus(`⚠️ ${err?.message || 'Error planning screenplay.'}`);
    } finally {
      setPlanning(false);
    }
  };

  const handleGenerateCastPortrait = async (charId: string) => {
    if (!moviePlan) return;
    const target = moviePlan.castBible.find((c) => c.id === charId);
    if (!target) return;
    setPortraitLoadingId(charId);
    try {
      const promptToUse = `${target.name} (${target.role}): ${target.physicalDescription}. Wardrobe & props: ${target.wardrobeAndProps}. Cinematography: ${moviePlan.visualStyleBible}`;
      const res = await fetch('/api/v1/ai/originals-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_cast_portrait',
          portraitPrompt: promptToUse,
          aspectRatio: moviePlan.aspectRatio,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.portraitUrl) {
        throw new Error(data?.error || 'Could not generate character portrait.');
      }
      setMoviePlan((prev) =>
        prev
          ? {
              ...prev,
              castBible: prev.castBible.map((c) =>
                c.id === charId ? { ...c, portraitUrl: data.portraitUrl } : c
              ),
            }
          : prev
      );
      onNotify(`🎨 Locked reference portrait for ${target.name}!`);
    } catch (err: any) {
      onNotify(err?.message || 'Could not generate portrait.');
    } finally {
      setPortraitLoadingId(null);
    }
  };

  const handleUploadCastPortrait = async (charId: string, file: File | null) => {
    if (!file || !moviePlan) return;
    setPortraitLoadingId(charId);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/v1/ai/originals-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upload_cast_portrait',
          dataUrl,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.portraitUrl) {
        throw new Error(data?.error || 'Upload failed.');
      }
      setMoviePlan((prev) =>
        prev
          ? {
              ...prev,
              castBible: prev.castBible.map((c) =>
                c.id === charId ? { ...c, portraitUrl: data.portraitUrl } : c
              ),
            }
          : prev
      );
      onNotify('📸 Uploaded real actor reference photo to Cast Bible!');
    } catch (err: any) {
      onNotify(err?.message || 'Could not upload portrait.');
    } finally {
      setPortraitLoadingId(null);
    }
  };

  const applyPreloadedActorToSlot = (
    charId: string,
    actor: (typeof PRELOADED_CAST_BIBLE_ACTORS)[number]
  ) => {
    setMoviePlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        castBible: prev.castBible.map((c) =>
          c.id === charId
            ? {
                ...c,
                name: actor.name,
                role: actor.role,
                physicalDescription: actor.physicalDescription,
                wardrobeAndProps: actor.wardrobeAndProps,
                portraitUrl: actor.portraitUrl,
              }
            : c
        ),
      };
    });
    setCastPickerForId(null);
    onNotify(`🎭 Assigned ${actor.name} to Cast Bible!`);
  };

  const updateChapterField = (
    chapterIdx: number,
    field: keyof OriginalsChapterPlan,
    val: string
  ) => {
    setMoviePlan((prev) => {
      if (!prev) return prev;
      const nextChapters = prev.chapters.map((ch, idx) =>
        idx === chapterIdx ? { ...ch, [field]: val } : ch
      );
      return { ...prev, chapters: nextChapters };
    });
  };

  const updateCastField = (
    charId: string,
    field: keyof OriginalsCastCharacter,
    val: string
  ) => {
    setMoviePlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        castBible: prev.castBible.map((c) => (c.id === charId ? { ...c, [field]: val } : c)),
      };
    });
  };

  const pollInteractionUntilDone = async (
    interactionId: string,
    shouldPersist: boolean,
    statusPrefix: string
  ): Promise<string> => {
    let transientErrors = 0;
    const maxAttempts = 120;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (abortRef.current) throw new Error('Production cancelled.');
      await new Promise((r) => setTimeout(r, attempt === 0 ? 2500 : 3500));
      setProdStatus(`${statusPrefix} (${Math.min(99, Math.round(((attempt + 1) / 28) * 100))}%…)`);
      try {
        const res = await fetch(
          `/api/v1/ai/originals-studio?id=${encodeURIComponent(interactionId)}&persist=${shouldPersist ? '1' : '0'}`,
          { cache: 'no-store' }
        );
        const d = await res.json().catch(() => ({}));
        if (d.status === 'completed') {
          return shouldPersist ? String(d.videoUrl || '') : interactionId;
        }
        if (d.status === 'failed' || (!res.ok && !d.transientRetry)) {
          throw new Error(d?.error || 'CHAPTER_TURN_FAILED');
        }
        transientErrors = 0;
      } catch (err: any) {
        if (String(err?.message || '').includes('CHAPTER_TURN_FAILED') || String(err?.message || '').includes('render failed')) {
          throw err;
        }
        transientErrors += 1;
        if (transientErrors > 5) throw err;
      }
    }
    throw new Error('Timed out waiting for chapter video render.');
  };

  const handleProduceFullMovie = async () => {
    let activePlan = moviePlan;
    if (!activePlan) {
      const cleanIdea = idea.trim();
      if (cleanIdea.length < 4) {
        onNotify('Enter a movie story idea first.');
        return;
      }
      setPlanning(true);
      try {
        const pRes = await fetch('/api/v1/ai/originals-studio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'plan_movie',
            idea: cleanIdea,
            genre,
            runtimeSec,
            aspectRatio,
            audioMode,
          }),
        });
        const pData = await pRes.json().catch(() => ({}));
        if (!pRes.ok || !pData?.plan) {
          throw new Error(pData?.error || 'Could not plan screenplay.');
        }
        activePlan = attachMatchingPreloadedPortraits(pData.plan);
        setMoviePlan(activePlan);
      } catch (err: any) {
        setPlanning(false);
        setProdStatus(`⚠️ ${err?.message || 'Failed to prepare screenplay.'}`);
        return;
      }
      setPlanning(false);
    }

    if (!activePlan) return;
    abortRef.current = false;
    setProducing(true);
    setCompletedChapterCount(0);

    try {
      const totalChapters = activePlan.chapters.length;
      const renderedChapterUrls: string[] = [];

      for (let cIdx = 0; cIdx < totalChapters; cIdx++) {
        const ch = activePlan.chapters[cIdx];
        const chTag = `Chapter ${cIdx + 1}/${totalChapters} (${ch.timeRangeLabel})`;

        const launchAndFinishBeat1 = async (skipRefImages: boolean) => {
          setProdStatus(
            `🎬 ${chTag} · Launching Beat 1 (0s–12s)${skipRefImages ? ' (Text Continuity Lock)' : ' with Cast Portrait Lock'}…`
          );
          const startRes = await fetch('/api/v1/ai/originals-studio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'start_chapter',
              plan: activePlan,
              chapterIndex: cIdx,
              resolution,
              skipReferenceImages: skipRefImages,
            }),
          });
          const startData = await startRes.json().catch(() => ({}));
          if (!startRes.ok || !startData?.id) {
            throw new Error(startData?.error || `Failed to start ${chTag}.`);
          }
          if (typeof startData.coinBalance === 'number') {
            setWallet((w) => ({ ...w, coinBalance: startData.coinBalance }));
          }
          const extTurns: OriginalsChapterTurnExt[] = Array.isArray(startData.extensionTurns)
            ? startData.extensionTurns
            : [];
          const beat1Out = await pollInteractionUntilDone(
            String(startData.id),
            extTurns.length === 0,
            `🎬 ${chTag} · Beat 1 of ${extTurns.length + 1} (0s–12s)`
          );
          return { startId: String(startData.id), extTurns, beat1Out };
        };

        let beat1Result: {
          startId: string;
          extTurns: OriginalsChapterTurnExt[];
          beat1Out: string;
        };
        try {
          beat1Result = await launchAndFinishBeat1(false);
        } catch (err1: any) {
          const msg = String(err1?.message || '');
          if (msg.includes('VL Coins') || msg.includes('Sign in')) {
            throw err1;
          }
          await new Promise((r) => setTimeout(r, 3000));
          beat1Result = await launchAndFinishBeat1(true);
        }

        let currentInteractionId = beat1Result.startId;
        let finalChapterUrl = beat1Result.extTurns.length === 0 ? beat1Result.beat1Out : '';

        for (let tIdx = 0; tIdx < beat1Result.extTurns.length; tIdx++) {
          const turn = beat1Result.extTurns[tIdx];
          const isFinalTurn = tIdx === beat1Result.extTurns.length - 1;
          setProdStatus(
            `🎬 ${chTag} · Launching Beat ${tIdx + 2} of ${beat1Result.extTurns.length + 1} (up to ${turn.cumulativeEndSec}s)…`
          );
          const extRes = await fetch('/api/v1/ai/originals-studio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'extend_chapter_turn',
              previousInteractionId: currentInteractionId,
              extensionPrompt: turn.compiledExtensionPrompt,
              extensionDuration: turn.extensionDurationSec,
              aspectRatio: activePlan.aspectRatio,
              resolution,
              hasMoreExtensions: !isFinalTurn,
            }),
          });
          const extData = await extRes.json().catch(() => ({}));
          if (!extRes.ok || !extData?.id) {
            throw new Error(extData?.error || `Failed extending ${chTag}.`);
          }
          currentInteractionId = String(extData.id);
          if (isFinalTurn && extData.status === 'completed' && extData.videoUrl) {
            finalChapterUrl = String(extData.videoUrl);
          } else {
            const out = await pollInteractionUntilDone(
              currentInteractionId,
              isFinalTurn,
              `🎬 ${chTag} · Beat ${tIdx + 2} of ${beat1Result.extTurns.length + 1}`
            );
            if (isFinalTurn) finalChapterUrl = out;
          }
        }

        if (!finalChapterUrl) {
          throw new Error(`Chapter ${cIdx + 1} completed without a valid MP4 URL.`);
        }
        renderedChapterUrls.push(finalChapterUrl);
        setCompletedChapterCount(cIdx + 1);
      }

      let masterVideoUrl = renderedChapterUrls[0];
      if (renderedChapterUrls.length > 1) {
        setProdStatus(
          `🎞️ Stitching ${renderedChapterUrls.length} chapters into one seamless ${activePlan.runtimeSec}s master cinema .MP4…`
        );
        const stitchRes = await fetch('/api/v1/ai/originals-studio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'stitch_master',
            chapterUrls: renderedChapterUrls,
          }),
        });
        const stitchData = await stitchRes.json().catch(() => ({}));
        if (stitchRes.ok && stitchData?.masterVideoUrl && !stitchData?.needsClientStitch) {
          masterVideoUrl = String(stitchData.masterVideoUrl);
        }
      }

      const finalSubtitles = rebuildAllSubtitles(activePlan.chapters);
      const leadCover = activePlan.castBible.find((c) => c.portraitUrl)?.portraitUrl;

      const produced: ProducedOriginalRecord = {
        id: `orig-${Date.now()}`,
        title: activePlan.title,
        logline: activePlan.logline,
        genreLabel: activePlan.genreLabel,
        masterVideoUrl,
        chapterUrls: renderedChapterUrls,
        coverUrl: leadCover,
        aspectRatio: activePlan.aspectRatio,
        runtimeSec: activePlan.runtimeSec,
        subtitles: finalSubtitles,
        createdAt: new Date().toISOString(),
      };

      setPlaylistChapterIdx(0);
      setUserInitiatedPreviewPlay(true);
      setActiveFilm(produced);
      saveHistory([produced, ...history.filter((h) => h.id !== produced.id)]);
      void refreshWallet();
      setProdStatus(
        `✅ VibeLoop Original "${produced.title}" (${produced.runtimeSec}s) rendered with synchronized dialogue, music & timed cinema subtitles!`
      );
      onNotify(`🎬 "${produced.title}" is ready to preview & publish to VL Tube!`);
    } catch (err: any) {
      setProdStatus(`⚠️ ${err?.message || 'Production stopped due to an error.'}`);
    } finally {
      setProducing(false);
    }
  };

  const handlePublishOriginal = async () => {
    if (!activeFilm) return;
    setPublishing(true);
    try {
      const res = await fetch('/api/v1/ai/originals-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish_original',
          videoUrl: activeFilm.masterVideoUrl,
          title: activeFilm.title,
          logline: activeFilm.logline,
          genreLabel: activeFilm.genreLabel,
          duration: activeFilm.runtimeSec,
          coverUrl: activeFilm.coverUrl,
          subtitles: activeFilm.subtitles,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok) {
        throw new Error(d?.error || 'Could not publish VibeLoop Original.');
      }
      const updated: ProducedOriginalRecord = {
        ...activeFilm,
        publishedVideoId: d.videoId,
      };
      setActiveFilm(updated);
      saveHistory(history.map((h) => (h.id === updated.id ? updated : h)));
      onNotify(`🚀 Published "${activeFilm.title}" live to VL Tube & For You with cinema subtitles!`);
    } catch (err: any) {
      onNotify(err?.message || 'Publish failed.');
    } finally {
      setPublishing(false);
    }
  };

  const handleDownloadVtt = () => {
    const subs = activeFilm?.subtitles || livePlanSubtitles;
    if (!subs.length) {
      onNotify('No subtitle cues available to export.');
      return;
    }
    const vtt = buildWebVttFile(subs);
    const blob = new Blob([vtt], { type: 'text/vtt;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = (activeFilm?.title || moviePlan?.title || 'vibeloop-original')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.href = url;
    a.download = `${slug || 'vibeloop-original'}.vtt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const usingSequentialChapters = Boolean(
    activeFilm &&
      activeFilm.chapterUrls.length > 1 &&
      activeFilm.masterVideoUrl === activeFilm.chapterUrls[0]
  );

  const currentVideoSrc = useMemo(() => {
    if (!activeFilm) return '';
    if (usingSequentialChapters) {
      return activeFilm.chapterUrls[playlistChapterIdx] || activeFilm.masterVideoUrl;
    }
    return activeFilm.masterVideoUrl;
  }, [activeFilm, usingSequentialChapters, playlistChapterIdx]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Hero Banner */}
      <div
        style={{
          padding: '16px 20px',
          borderRadius: 16,
          background:
            'linear-gradient(135deg, rgba(245, 158, 11, 0.16) 0%, rgba(116, 102, 245, 0.20) 52%, rgba(15, 23, 42, 0.96) 100%)',
          border: '1px solid rgba(251, 191, 36, 0.42)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 900,
              letterSpacing: 0.9,
              color: '#FDE68A',
              textTransform: 'uppercase',
            }}
          >
            VibeLoop Originals · 100% Owned Native Cinema (.MP4 + Timed Subtitles)
          </div>
          <div style={{ fontSize: 19, fontWeight: 900, color: '#FFFFFF', marginTop: 3 }}>
            🎥 Produce Your Own Widescreen Movies, Epics &amp; Episodes
          </div>
          <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 3, maxWidth: 820 }}>
            Write a multi-chapter screenplay for free (0 Coins), lock recurring actor faces &amp; period costumes in your Cast Bible, stitch 30s–120s widescreen cinema `.mp4` films with crisp bottom subtitles, and publish straight to VL Tube &amp; For You.
          </div>
        </div>
      </div>

      {/* CREATOR WALLET, PRICING & ADMIN UNLIMITED BAR */}
      <div
        style={{
          padding: '12px 16px',
          borderRadius: 14,
          background: '#101628',
          border: wallet.isAdminBypass
            ? '1.5px solid rgba(52, 211, 153, 0.65)'
            : '1px solid rgba(250, 204, 21, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {wallet.isAdminBypass ? (
            <span
              style={{
                padding: '5px 11px',
                borderRadius: 999,
                background: 'rgba(16, 185, 129, 0.2)',
                border: '1px solid rgba(52, 211, 153, 0.7)',
                color: '#6EE7B7',
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              👑 Admin Studio Unlimited (@{wallet.username || 'admin'}) · 0 Coins per Movie
            </span>
          ) : wallet.hasProPass ? (
            <span
              style={{
                padding: '5px 11px',
                borderRadius: 999,
                background: 'rgba(245, 158, 11, 0.2)',
                border: '1px solid rgba(251, 191, 36, 0.75)',
                color: '#FEF08A',
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              🌟 Originals Pro Pass Active · Unlimited Renders (0 Coins)
            </span>
          ) : wallet.authenticated ? (
            <span
              style={{
                padding: '5px 11px',
                borderRadius: 999,
                background: 'rgba(250, 204, 21, 0.14)',
                border: '1px solid rgba(250, 204, 21, 0.55)',
                color: '#FEF08A',
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              ⚡ Wallet: {wallet.coinBalance.toLocaleString()} VL Coins
            </span>
          ) : (
            <Link
              href="/auth"
              style={{
                padding: '5px 11px',
                borderRadius: 999,
                background: 'rgba(99, 102, 241, 0.2)',
                border: '1px solid rgba(129, 140, 248, 0.6)',
                color: '#E0E7FF',
                fontSize: 12,
                fontWeight: 900,
                textDecoration: 'none',
              }}
            >
              🔑 Sign In to Use VL Coins for Full Movie Renders →
            </Link>
          )}

          <span style={{ fontSize: 12, color: '#CBD5E1' }}>
            Screenplay &amp; Subtitles: <strong style={{ color: '#6EE7B7' }}>FREE (0 Coins)</strong> ·{' '}
            {effectiveRuntime}s Movie Render:{' '}
            <strong style={{ color: '#FEF08A' }}>
              {requiredCoinsForRuntime === 0
                ? '0 Coins (Unlimited)'
                : `${requiredCoinsForRuntime} VL Coins ($${(requiredCoinsForRuntime / 50).toFixed(2)})`}
            </strong>
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {wallet.authenticated && (
            <>
              <button
                type="button"
                disabled={walletBusy}
                onClick={() => handleTopUpCoins(1000)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: '1px solid rgba(250, 204, 21, 0.6)',
                  background: 'rgba(250, 204, 21, 0.14)',
                  color: '#FEF08A',
                  fontSize: 11.5,
                  fontWeight: 900,
                  cursor: walletBusy ? 'wait' : 'pointer',
                }}
              >
                ⚡ +1,000 VL Coins ($19.99)
              </button>
              {!wallet.hasProPass && !wallet.isAdminBypass && (
                <button
                  type="button"
                  disabled={walletBusy}
                  onClick={handleActivateProPass}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: '1px solid rgba(52, 211, 153, 0.6)',
                    background: 'rgba(16, 185, 129, 0.16)',
                    color: '#6EE7B7',
                    fontSize: 11.5,
                    fontWeight: 900,
                    cursor: walletBusy ? 'wait' : 'pointer',
                  }}
                >
                  🌟 Originals Pro Pass ({wallet.proPassCoins.toLocaleString()} Coins / ${wallet.proPassUsd} mo)
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Main 2-Column Responsive Workbench */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: 16,
          alignItems: 'start',
        }}
      >
        {/* LEFT COLUMN: Step 1 (Story & Runtime) + Step 2 (Screenplay & Preloaded Cast Bible) */}
        <div
          style={{
            padding: 18,
            borderRadius: 16,
            background: '#13192B',
            border: '1px solid #26314E',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
            1. Choose Genre Preset, Story Premise &amp; Film Runtime
          </div>

          {/* 1-Click Genre Story Presets */}
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            {ORIGINALS_STORY_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setIdea(p.idea);
                  setGenre(p.genre);
                  setRuntimeSec(p.runtimeSec);
                  setAudioMode(p.audioMode);
                  setMoviePlan(null);
                }}
                style={{
                  padding: '6px 11px',
                  borderRadius: 999,
                  border:
                    genre === p.genre && idea === p.idea
                      ? '1.5px solid #FBBF24'
                      : '1px solid #2D3A5C',
                  background:
                    genre === p.genre && idea === p.idea
                      ? 'rgba(245, 158, 11, 0.18)'
                      : '#19223A',
                  color: '#E2E8F0',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <textarea
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            rows={4}
            placeholder="Describe your movie or episode scene, characters, era/setting, and emotional arc…"
            style={{
              width: '100%',
              padding: 12,
              borderRadius: 12,
              border: '1px solid #2D3A5C',
              background: '#0B0F1C',
              color: '#F8FAFC',
              fontSize: 16,
              lineHeight: 1.48,
              resize: 'vertical',
              boxSizing: 'border-box',
            }}
          />

          {/* Controls Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
              gap: 10,
            }}
          >
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
              Cinema Genre
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value as OriginalsGenreId)}
                style={{
                  padding: '9px 10px',
                  borderRadius: 10,
                  border: '1px solid #2D3A5C',
                  background: '#0B0F1C',
                  color: '#F8FAFC',
                  fontSize: 14,
                  fontWeight: 700,
                }}
              >
                <option value="historical_epic">🏹 Historical &amp; Mythic Epic</option>
                <option value="biblical_drama">📜 Biblical &amp; Faith Drama</option>
                <option value="modern_global_drama">🌍 Modern Global / Nollywood Drama</option>
                <option value="scifi_thriller">🚀 Sci-Fi &amp; Frontier Thriller</option>
                <option value="cinema_documentary">🎥 Narrated Feature Documentary</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
              Film / Episode Length
              <select
                value={runtimeSec}
                onChange={(e) => setRuntimeSec(Number(e.target.value))}
                style={{
                  padding: '9px 10px',
                  borderRadius: 10,
                  border: '1px solid #2D3A5C',
                  background: '#0B0F1C',
                  color: '#F8FAFC',
                  fontSize: 14,
                  fontWeight: 700,
                }}
              >
                <option value={30}>30s Pilot Scene (150 Coins)</option>
                <option value={60}>60s Short Film (300 Coins)</option>
                <option value={90}>90s Cinema Episode (450 Coins)</option>
                <option value={120}>2-Min Feature Episode (600 Coins)</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
              Dialogue &amp; Score
              <select
                value={audioMode}
                onChange={(e) => setAudioMode(e.target.value as OriginalsAudioMode)}
                style={{
                  padding: '9px 10px',
                  borderRadius: 10,
                  border: '1px solid #2D3A5C',
                  background: '#0B0F1C',
                  color: '#F8FAFC',
                  fontSize: 14,
                  fontWeight: 700,
                }}
              >
                <option value="dialogue_and_score">🗣️ Actor Dialogue + Score</option>
                <option value="narrator_and_score">🎙️ Film Narrator + Score</option>
                <option value="score_only">🎻 Pure Orchestral Score</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
              Format &amp; Quality
              <div style={{ display: 'flex', gap: 6 }}>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as '16:9' | '9:16')}
                  style={{
                    flex: 1,
                    padding: '9px 8px',
                    borderRadius: 10,
                    border: '1px solid #2D3A5C',
                    background: '#0B0F1C',
                    color: '#F8FAFC',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  <option value="16:9">16:9 Cinema</option>
                  <option value="9:16">9:16 Vertical</option>
                </select>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as '720p' | '1080p')}
                  style={{
                    flex: 1,
                    padding: '9px 8px',
                    borderRadius: 10,
                    border: '1px solid #2D3A5C',
                    background: '#0B0F1C',
                    color: '#F8FAFC',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  <option value="720p">720p Fast</option>
                  <option value="1080p">1080p Master</option>
                </select>
              </div>
            </label>
          </div>

          {/* Step 1 Action Buttons */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={planning || producing}
              onClick={handleWriteScreenplay}
              style={{
                flex: '1 1 220px',
                padding: '12px 16px',
                borderRadius: 12,
                border: '1.5px solid rgba(251, 191, 36, 0.65)',
                background: 'rgba(245, 158, 11, 0.16)',
                color: '#FEF3C7',
                fontSize: 13,
                fontWeight: 900,
                cursor: planning || producing ? 'wait' : 'pointer',
              }}
            >
              {planning
                ? '✍️ Writing Screenplay & Subtitles…'
                : '✍️ 1. Preview Screenplay & Cast Bible (Free · 0 Coins)'}
            </button>

            <button
              type="button"
              disabled={producing || planning}
              onClick={handleProduceFullMovie}
              style={{
                flex: '1 1 220px',
                padding: '12px 18px',
                borderRadius: 12,
                border: 'none',
                background: producing
                  ? '#334155'
                  : 'linear-gradient(135deg, #7466F5 0%, #10B981 100%)',
                color: '#FFFFFF',
                fontSize: 13.5,
                fontWeight: 900,
                cursor: producing || planning ? 'wait' : 'pointer',
                boxShadow: producing ? 'none' : '0 10px 26px rgba(16, 185, 129, 0.28)',
              }}
            >
              {producing
                ? `🎬 Producing Film (${completedChapterCount}/${moviePlan?.chapterCount || Math.round(runtimeSec / 30)} Chapters)…`
                : `🎬 2. Produce Full ${effectiveRuntime}s Movie (${requiredCoinsForRuntime === 0 ? '0 Coins' : `${requiredCoinsForRuntime} Coins`}) →`}
            </button>
          </div>

          {prodStatus && (
            <div
              style={{
                padding: '10px 13px',
                borderRadius: 11,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1px solid rgba(99, 102, 241, 0.4)',
                fontSize: 12.5,
                color: '#E2E8F0',
                lineHeight: 1.45,
              }}
            >
              {prodStatus}
            </div>
          )}

          {/* PRELOADED REAL-LOOKING CINEMA CAST GALLERY PREVIEW (ALWAYS VISIBLE) */}
          {!moviePlan && (
            <div
              style={{
                padding: 12,
                borderRadius: 13,
                background: '#0D1221',
                border: '1px solid #24304E',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 900, color: '#6EE7B7' }}>
                🎭 Preloaded Photorealistic Cast Bible Actors (Auto-Attached or Upload Your Own!)
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 145px), 1fr))',
                  gap: 8,
                }}
              >
                {PRELOADED_CAST_BIBLE_ACTORS.map((a) => (
                  <div
                    key={a.key}
                    style={{
                      borderRadius: 10,
                      overflow: 'hidden',
                      background: '#141C32',
                      border: '1px solid #273454',
                    }}
                  >
                    <img
                      src={a.portraitUrl}
                      alt={a.name}
                      style={{
                        width: '100%',
                        aspectRatio: '16 / 9',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                    <div style={{ padding: '6px 8px' }}>
                      <div style={{ fontSize: 11.5, fontWeight: 900, color: '#FFFFFF' }}>
                        {a.name}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#94A3B8' }}>{a.role}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2 & 3: EDITABLE CAST BIBLE & MULTI-CHAPTER SCREENPLAY */}
          {moviePlan && (
            <div
              style={{
                marginTop: 4,
                padding: 14,
                borderRadius: 14,
                background: '#0D1221',
                border: '1px solid #26314E',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 900, color: '#FDE68A', textTransform: 'uppercase' }}>
                  Editable Movie Title, Lens Bible &amp; Cast Continuity Lock
                </div>
                <input
                  type="text"
                  value={moviePlan.title}
                  onChange={(e) =>
                    setMoviePlan((p) => (p ? { ...p, title: e.target.value } : p))
                  }
                  placeholder="Movie / Episode Title"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 10,
                    border: '1px solid #2D3A5C',
                    background: '#131A2E',
                    color: '#FFFFFF',
                    fontSize: 16,
                    fontWeight: 900,
                    boxSizing: 'border-box',
                  }}
                />
                <textarea
                  rows={2}
                  value={moviePlan.visualStyleBible}
                  onChange={(e) =>
                    setMoviePlan((p) => (p ? { ...p, visualStyleBible: e.target.value } : p))
                  }
                  style={{
                    width: '100%',
                    padding: '8px 11px',
                    borderRadius: 10,
                    border: '1px solid #24304E',
                    background: '#111729',
                    color: '#CBD5E1',
                    fontSize: 13,
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* CAST BIBLE CARDS */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 900, color: '#6EE7B7' }}>
                  🎭 Cast Bible — Recurring Actor Faces &amp; Costumes Locked Across Every Chapter
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
                    gap: 10,
                  }}
                >
                  {moviePlan.castBible.map((char) => {
                    const isBusy = portraitLoadingId === char.id;
                    const pickerOpen = castPickerForId === char.id;
                    return (
                      <div
                        key={char.id}
                        style={{
                          padding: 11,
                          borderRadius: 12,
                          background: '#141C32',
                          border: char.portraitUrl
                            ? '1.5px solid rgba(52, 211, 153, 0.7)'
                            : '1px solid #283556',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        {char.portraitUrl ? (
                          <div
                            style={{
                              position: 'relative',
                              width: '100%',
                              aspectRatio: '16 / 9',
                              borderRadius: 9,
                              overflow: 'hidden',
                              background: '#050814',
                            }}
                          >
                            <img
                              src={char.portraitUrl}
                              alt={char.name}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                display: 'block',
                              }}
                            />
                            <span
                              style={{
                                position: 'absolute',
                                top: 6,
                                left: 6,
                                padding: '2px 8px',
                                borderRadius: 999,
                                background: 'rgba(6, 95, 70, 0.92)',
                                color: '#ECFDF5',
                                fontSize: 10,
                                fontWeight: 900,
                              }}
                            >
                              ✓ Face Locked
                            </span>
                          </div>
                        ) : null}

                        <div style={{ display: 'flex', gap: 6 }}>
                          <input
                            type="text"
                            value={char.name}
                            onChange={(e) => updateCastField(char.id, 'name', e.target.value)}
                            style={{
                              flex: 1,
                              padding: '6px 8px',
                              borderRadius: 8,
                              border: '1px solid #2D3A5C',
                              background: '#0B0F1C',
                              color: '#FFFFFF',
                              fontSize: 13.5,
                              fontWeight: 800,
                              minWidth: 0,
                            }}
                          />
                          <input
                            type="text"
                            value={char.role}
                            onChange={(e) => updateCastField(char.id, 'role', e.target.value)}
                            style={{
                              flex: 1,
                              padding: '6px 8px',
                              borderRadius: 8,
                              border: '1px solid #2D3A5C',
                              background: '#0B0F1C',
                              color: '#93C5FD',
                              fontSize: 12.5,
                              fontWeight: 700,
                              minWidth: 0,
                            }}
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={char.physicalDescription}
                          onChange={(e) =>
                            updateCastField(char.id, 'physicalDescription', e.target.value)
                          }
                          placeholder="Face, age, hair, beard, build…"
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            borderRadius: 8,
                            border: '1px solid #24304E',
                            background: '#0B0F1C',
                            color: '#CBD5E1',
                            fontSize: 12,
                            boxSizing: 'border-box',
                          }}
                        />

                        <textarea
                          rows={2}
                          value={char.wardrobeAndProps}
                          onChange={(e) =>
                            updateCastField(char.id, 'wardrobeAndProps', e.target.value)
                          }
                          placeholder="Costume, fabrics, props…"
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            borderRadius: 8,
                            border: '1px solid #24304E',
                            background: '#0B0F1C',
                            color: '#CBD5E1',
                            fontSize: 12,
                            boxSizing: 'border-box',
                          }}
                        />

                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() =>
                              setCastPickerForId((cur) => (cur === char.id ? null : char.id))
                            }
                            style={{
                              padding: '7px 9px',
                              borderRadius: 8,
                              border: '1px solid rgba(52, 211, 153, 0.55)',
                              background: 'rgba(16, 185, 129, 0.14)',
                              color: '#6EE7B7',
                              fontSize: 11.5,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            🎭 Cast Library
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || producing}
                            onClick={() => handleGenerateCastPortrait(char.id)}
                            style={{
                              flex: 1,
                              padding: '7px 9px',
                              borderRadius: 8,
                              border: '1px solid rgba(129, 140, 248, 0.55)',
                              background: 'rgba(99, 102, 241, 0.18)',
                              color: '#E0E7FF',
                              fontSize: 11.5,
                              fontWeight: 800,
                              cursor: isBusy ? 'wait' : 'pointer',
                            }}
                          >
                            {isBusy ? '🎨 Generating…' : '🎨 New AI Face'}
                          </button>

                          <label
                            style={{
                              padding: '7px 9px',
                              borderRadius: 8,
                              border: '1px solid #334155',
                              background: '#0F172A',
                              color: '#CBD5E1',
                              fontSize: 11.5,
                              fontWeight: 800,
                              cursor: isBusy ? 'wait' : 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            📤 Upload
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                const f = e.target.files?.[0] || null;
                                void handleUploadCastPortrait(char.id, f);
                                e.currentTarget.value = '';
                              }}
                            />
                          </label>
                        </div>

                        {pickerOpen && (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                              gap: 6,
                              padding: 8,
                              borderRadius: 8,
                              background: '#0B0F1C',
                              border: '1px solid #2D3A5C',
                            }}
                          >
                            {PRELOADED_CAST_BIBLE_ACTORS.map((actor) => (
                              <button
                                key={actor.key}
                                type="button"
                                onClick={() => applyPreloadedActorToSlot(char.id, actor)}
                                style={{
                                  padding: 4,
                                  borderRadius: 7,
                                  border: '1px solid #24304E',
                                  background: '#131A2E',
                                  color: '#F8FAFC',
                                  textAlign: 'left',
                                  cursor: 'pointer',
                                }}
                              >
                                <img
                                  src={actor.portraitUrl}
                                  alt={actor.name}
                                  style={{
                                    width: '100%',
                                    aspectRatio: '16 / 9',
                                    objectFit: 'cover',
                                    borderRadius: 5,
                                    display: 'block',
                                  }}
                                />
                                <div style={{ fontSize: 10.5, fontWeight: 800, marginTop: 3 }}>
                                  {actor.name}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* MULTI-CHAPTER SCREENPLAY & DIALOGUE/SUBTITLE EDITOR */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 900, color: '#FDE68A' }}>
                  📜 Multi-Chapter Screenplay &amp; Timed Cinema Subtitles ({moviePlan.chapters.length} × 30s = {moviePlan.runtimeSec}s)
                </div>

                {moviePlan.chapters.map((ch, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: '#141B30',
                      border: '1px solid #273454',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <input
                        type="text"
                        value={ch.chapterTitle}
                        onChange={(e) =>
                          updateChapterField(idx, 'chapterTitle', e.target.value)
                        }
                        style={{
                          flex: 1,
                          minWidth: 180,
                          padding: '6px 9px',
                          borderRadius: 8,
                          border: '1px solid #2D3A5C',
                          background: '#0B0F1C',
                          color: '#FFFFFF',
                          fontSize: 13.5,
                          fontWeight: 900,
                        }}
                      />
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: 'rgba(56, 189, 248, 0.16)',
                          color: '#7DD3FC',
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        {ch.timeRangeLabel}
                      </span>
                    </div>

                    <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>
                      Beat 1 (0s–12s) Action &amp; Spoken Subtitle Line ({countWords(ch.turn1Speech)}/16 words max):
                    </div>
                    <textarea
                      rows={2}
                      value={ch.turn1Visual}
                      onChange={(e) => updateChapterField(idx, 'turn1Visual', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '6px 8px',
                        borderRadius: 8,
                        border: '1px solid #24304E',
                        background: '#0B0F1C',
                        color: '#CBD5E1',
                        fontSize: 12,
                        boxSizing: 'border-box',
                      }}
                    />
                    {moviePlan.audioMode !== 'score_only' && (
                      <input
                        type="text"
                        value={ch.turn1Speech}
                        onChange={(e) => updateChapterField(idx, 'turn1Speech', e.target.value)}
                        placeholder="Spoken dialogue / subtitle line for 0s–11s…"
                        style={{
                          width: '100%',
                          padding: '7px 9px',
                          borderRadius: 8,
                          border: '1px solid rgba(251, 191, 36, 0.42)',
                          background: '#090D18',
                          color: '#FEF3C7',
                          fontSize: 13,
                          boxSizing: 'border-box',
                        }}
                      />
                    )}

                    <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>
                      Beat 2 (12s–22s) Action &amp; Spoken Subtitle Line ({countWords(ch.turn2Speech)}/13 words max):
                    </div>
                    <textarea
                      rows={2}
                      value={ch.turn2Visual}
                      onChange={(e) => updateChapterField(idx, 'turn2Visual', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '6px 8px',
                        borderRadius: 8,
                        border: '1px solid #24304E',
                        background: '#0B0F1C',
                        color: '#CBD5E1',
                        fontSize: 12,
                        boxSizing: 'border-box',
                      }}
                    />
                    {moviePlan.audioMode !== 'score_only' && (
                      <input
                        type="text"
                        value={ch.turn2Speech}
                        onChange={(e) => updateChapterField(idx, 'turn2Speech', e.target.value)}
                        placeholder="Spoken dialogue / subtitle line for 12s–21s…"
                        style={{
                          width: '100%',
                          padding: '7px 9px',
                          borderRadius: 8,
                          border: '1px solid rgba(251, 191, 36, 0.42)',
                          background: '#090D18',
                          color: '#FEF3C7',
                          fontSize: 13,
                          boxSizing: 'border-box',
                        }}
                      />
                    )}

                    <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>
                      Beat 3 Finale (22s–30s) Action &amp; Closing Line ({countWords(ch.turn3Speech)}/8 words max):
                    </div>
                    <textarea
                      rows={2}
                      value={ch.turn3Visual}
                      onChange={(e) => updateChapterField(idx, 'turn3Visual', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '6px 8px',
                        borderRadius: 8,
                        border: '1px solid #24304E',
                        background: '#0B0F1C',
                        color: '#CBD5E1',
                        fontSize: 12,
                        boxSizing: 'border-box',
                      }}
                    />
                    {moviePlan.audioMode !== 'score_only' && (
                      <input
                        type="text"
                        value={ch.turn3Speech}
                        onChange={(e) => updateChapterField(idx, 'turn3Speech', e.target.value)}
                        placeholder="Closing spoken line for 22s–28s…"
                        style={{
                          width: '100%',
                          padding: '7px 9px',
                          borderRadius: 8,
                          border: '1px solid rgba(251, 191, 36, 0.42)',
                          background: '#090D18',
                          color: '#FEF3C7',
                          fontSize: 13,
                          boxSizing: 'border-box',
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Widescreen Cinema Preview Stage with Bottom Subtitles + Publish & History */}
        <div
          style={{
            padding: 18,
            borderRadius: 16,
            background: '#13192B',
            border: '1px solid #26314E',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
              2. VibeLoop Originals Theater Preview &amp; Publish
            </div>
            <button
              type="button"
              onClick={() => setSubtitlesOn((s) => !s)}
              style={{
                padding: '5px 11px',
                borderRadius: 999,
                border: subtitlesOn
                  ? '1.5px solid rgba(251, 191, 36, 0.75)'
                  : '1px solid #334155',
                background: subtitlesOn ? 'rgba(245, 158, 11, 0.16)' : '#0F172A',
                color: subtitlesOn ? '#FEF08A' : '#94A3B8',
                fontSize: 11.5,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              CC Subtitles: {subtitlesOn ? 'ON' : 'OFF'}
            </button>
          </div>

          {activeFilm ? (
            <>
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: activeFilm.aspectRatio === '9:16' ? '9 / 16' : '16 / 9',
                  maxHeight: activeFilm.aspectRatio === '9:16' ? 520 : 440,
                  margin: '0 auto',
                  borderRadius: 14,
                  overflow: 'hidden',
                  background: '#000000',
                  border: '1px solid #2B385B',
                  boxShadow: '0 18px 44px rgba(0, 0, 0, 0.65)',
                }}
              >
                <video
                  key={currentVideoSrc}
                  ref={previewVideoRef}
                  src={currentVideoSrc}
                  poster={activeFilm.coverUrl || undefined}
                  controls
                  autoPlay={userInitiatedPreviewPlay}
                  playsInline
                  onTimeUpdate={(e) => {
                    const localSec = e.currentTarget.currentTime;
                    const globalSec = usingSequentialChapters
                      ? playlistChapterIdx * 30 + localSec
                      : localSec;
                    const match = (activeFilm.subtitles || []).find(
                      (c) => globalSec >= c.start && globalSec <= c.end
                    );
                    setActiveCueText(match ? match.text : '');
                  }}
                  onEnded={() => {
                    if (
                      usingSequentialChapters &&
                      playlistChapterIdx + 1 < activeFilm.chapterUrls.length
                    ) {
                      setPlaylistChapterIdx((i) => i + 1);
                    } else if (usingSequentialChapters) {
                      setPlaylistChapterIdx(0);
                    }
                  }}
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
                    top: 10,
                    right: 12,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 10px 4px 6px',
                    borderRadius: 999,
                    background: 'rgba(10, 14, 26, 0.82)',
                    border: '1px solid rgba(116, 102, 245, 0.65)',
                    pointerEvents: 'none',
                    zIndex: 8,
                  }}
                >
                  <span
                    style={{
                      width: 19,
                      height: 19,
                      borderRadius: 5,
                      background: 'linear-gradient(135deg, #7466F5, #21C9B7)',
                      color: '#FFFFFF',
                      fontSize: 11,
                      fontWeight: 900,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    V
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 900, color: '#FFFFFF' }}>
                    VibeLoop Original
                  </span>
                </div>

                {subtitlesOn && activeCueText && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '7%',
                      right: '7%',
                      bottom: 48,
                      display: 'flex',
                      justifyContent: 'center',
                      pointerEvents: 'none',
                      zIndex: 9,
                    }}
                  >
                    <div
                      style={{
                        padding: '7px 15px',
                        borderRadius: 8,
                        background: 'rgba(6, 8, 15, 0.84)',
                        color: '#FFFFFF',
                        fontSize: 'clamp(13px, 1.45vw, 18px)',
                        fontWeight: 600,
                        lineHeight: 1.38,
                        textAlign: 'center',
                        letterSpacing: 0.1,
                        textShadow: '0 1px 3px rgba(0, 0, 0, 0.95)',
                        maxWidth: '94%',
                      }}
                    >
                      {activeCueText}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <div style={{ fontSize: 17, fontWeight: 900, color: '#FFFFFF' }}>
                  {activeFilm.title}
                </div>
                <div style={{ fontSize: 12, color: '#6EE7B7', fontWeight: 800, marginTop: 2 }}>
                  {activeFilm.genreLabel} · {activeFilm.runtimeSec}s Native MP4 ·{' '}
                  {activeFilm.subtitles.length} Timed Subtitle Cues
                </div>
                <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 5, lineHeight: 1.45 }}>
                  {activeFilm.logline}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={publishing}
                  onClick={handlePublishOriginal}
                  style={{
                    flex: '1 1 220px',
                    padding: '12px 16px',
                    borderRadius: 12,
                    border: 'none',
                    background: 'linear-gradient(135deg, #10B981, #059669)',
                    color: '#042F2E',
                    fontSize: 13.5,
                    fontWeight: 900,
                    cursor: publishing ? 'wait' : 'pointer',
                  }}
                >
                  {publishing
                    ? '🚀 Publishing to VL Tube & For You…'
                    : activeFilm.publishedVideoId
                      ? '✓ Published! Re-Publish to Top of VL Tube'
                      : '🚀 Publish Movie to VL Tube & For You'}
                </button>

                <a
                  href={activeFilm.masterVideoUrl}
                  download={`${activeFilm.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.mp4`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: '1px solid #334155',
                    background: '#0F172A',
                    color: '#F8FAFC',
                    fontSize: 12.5,
                    fontWeight: 800,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  ⬇ Download .MP4
                </a>

                <button
                  type="button"
                  onClick={handleDownloadVtt}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: '1px solid #334155',
                    background: '#0F172A',
                    color: '#FDE68A',
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ⬇ Subtitles (.VTT)
                </button>
              </div>

              {activeFilm.publishedVideoId && (
                <button
                  type="button"
                  onClick={() => {
                    if (onPlayInTube && activeFilm.publishedVideoId) {
                      onPlayInTube(activeFilm.publishedVideoId);
                    } else {
                      onSelectView('vl_tube');
                    }
                  }}
                  style={{
                    padding: '11px 16px',
                    borderRadius: 12,
                    border: '1.5px solid rgba(56, 189, 248, 0.65)',
                    background: 'rgba(14, 165, 233, 0.16)',
                    color: '#BAE6FD',
                    fontSize: 13,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  📺 Watch &ldquo;{activeFilm.title}&rdquo; Now on VL Tube Theater →
                </button>
              )}
            </>
          ) : (
            <div
              style={{
                padding: '28px 20px',
                borderRadius: 14,
                background: '#0B0F1C',
                border: '1px dashed #2D3A5C',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 34 }}>🎬</div>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
                Your VibeLoop Originals Widescreen Screening Room
              </div>
              <div style={{ fontSize: 12.5, color: '#94A3B8', maxWidth: 440, lineHeight: 1.5 }}>
                1. Click <strong style={{ color: '#FDE68A' }}>Preview Screenplay &amp; Cast Bible (0 Coins)</strong> to inspect and edit your chapters, dialogue, and timed subtitles.
                <br />
                2. Pick from the preloaded Cast Bible actor library, generate new AI actor faces, or upload your own photos.
                <br />
                3. Click <strong style={{ color: '#6EE7B7' }}>Produce Full Movie</strong> to stitch your native `.mp4` film with crisp bottom cinema subtitles!
              </div>
            </div>
          )}

          {(activeFilm?.subtitles?.length || livePlanSubtitles.length) > 0 && (
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: '#0D1221',
                border: '1px solid #232E4B',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                maxHeight: 210,
                overflowY: 'auto',
              }}
            >
              <div style={{ fontSize: 11.5, fontWeight: 900, color: '#93C5FD' }}>
                💬 Timed Cinema Subtitle Track ({(activeFilm?.subtitles || livePlanSubtitles).length} Cues)
              </div>
              {(activeFilm?.subtitles || livePlanSubtitles).map((cue, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    gap: 8,
                    fontSize: 12,
                    color: '#E2E8F0',
                    padding: '4px 6px',
                    borderRadius: 6,
                    background: 'rgba(15, 23, 42, 0.7)',
                  }}
                >
                  <span style={{ color: '#FBBF24', fontWeight: 800, flexShrink: 0 }}>
                    {cue.start.toFixed(1)}s–{cue.end.toFixed(1)}s
                  </span>
                  <span>{cue.text}</span>
                </div>
              ))}
            </div>
          )}

          {history.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 900, color: '#94A3B8' }}>
                🎞️ Your Produced VibeLoop Originals ({history.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {history.map((item) => {
                  const selected = activeFilm?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setPlaylistChapterIdx(0);
                        setUserInitiatedPreviewPlay(true);
                        setActiveFilm(item);
                      }}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 10,
                        border: selected ? '1.5px solid #34D399' : '1px solid #24304E',
                        background: selected ? 'rgba(16, 185, 129, 0.14)' : '#0D1221',
                        color: '#F8FAFC',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12.5,
                          fontWeight: 800,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        🎬 {item.title}
                      </span>
                      <span style={{ fontSize: 11, color: '#6EE7B7', fontWeight: 800, flexShrink: 0 }}>
                        {item.runtimeSec}s · {item.aspectRatio}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
