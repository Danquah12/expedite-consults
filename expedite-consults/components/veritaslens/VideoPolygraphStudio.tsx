'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import type {
  FactCheckSubjectFocus,
  LiveFactCheckItem,
  NewsCluster,
  SourceBalanceSummary,
} from '@/lib/veritaslens/types';
import {
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  Radio,
  Scale,
  Volume2,
  VolumeX,
  Mic,
  Smartphone,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { MobileAlertModal } from './MobileAlertModal';
import { useNoctisReader } from './NoctisReaderContext';

interface VideoPolygraphStudioProps {
  liveFactChecks?: LiveFactCheckItem[];
  liveClusters?: NewsCluster[];
  sourceBalance?: SourceBalanceSummary | null;
  onSyncLiveData?: () => Promise<void>;
  isSyncing?: boolean;
  lastSyncedAt?: Date | null;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatSpokenDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'recently';
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
}

function buildHumanScript(item: LiveFactCheckItem): string {
  const cleanTitle = item.title.replace(/\s*[—–·•|]\s*/g, ', ').trim();
  const cleanSummary = item.summary.replace(/\s*[—–·•|]\s*/g, ', ').trim();
  const includeSummary =
    cleanSummary &&
    cleanSummary.toLowerCase() !== cleanTitle.toLowerCase() &&
    cleanSummary.length > 20;

  const ratingPhrase =
    item.verdictTone === 'false'
      ? 'disputed or false'
      : item.verdictTone === 'mixed'
        ? 'misleading or needing added context'
        : item.verdictTone === 'verified'
          ? 'supported by the record'
          : 'a published fact-check worth reading in full';

  const parts = [
    `From ${item.sourceName}, published ${formatSpokenDate(item.publishedAt)}.`,
    `${cleanTitle}.`,
    includeSummary ? `${cleanSummary}.` : '',
    `Based on the headline, this report is tagged as ${ratingPhrase}.`,
  ].filter(Boolean);

  return parts.join(' ');
}

function pickNaturalBrowserVoice(gender: 'male' | 'female'): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
  if (gender === 'female') {
    return (
      voices.find((v) => /natural|neural/i.test(v.name) && /(ava|aria|jenny|sonia|emma|samantha)/i.test(v.name)) ||
      voices.find((v) => /(samantha|ava|aria|jenny|google us english|victoria|karen)/i.test(v.name)) ||
      voices[0]
    );
  }
  return (
    voices.find((v) => /natural|neural/i.test(v.name) && /(andrew|guy|christopher|ryan|brian|daniel)/i.test(v.name)) ||
    voices.find((v) => /(daniel|alex|andrew|david|mark|google uk english male)/i.test(v.name)) ||
    voices[0]
  );
}

export const VideoPolygraphStudio: React.FC<VideoPolygraphStudioProps> = ({
  liveFactChecks = [],
  liveClusters = [],
  sourceBalance = null,
  onSyncLiveData,
  isSyncing = false,
  lastSyncedAt = null,
}) => {
  const { openReader } = useNoctisReader();
  const [selectedId, setSelectedId] = useState<string>('');
  const [focusFilter, setFocusFilter] = useState<'ALL' | FactCheckSubjectFocus>('ALL');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [voiceGender, setVoiceGender] = useState<'female' | 'male'>('female');
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const [activeEngineLabel, setActiveEngineLabel] = useState<string>('Studio Human Voice');
  const [isMobileAlertOpen, setIsMobileAlertOpen] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const abortRef = useRef<AbortController | null>(null);

  // Build briefing list strictly from live published fact-checks (or top live news clusters if empty)
  const briefingItems: LiveFactCheckItem[] = useMemo(() => {
    if (liveFactChecks.length > 0) return liveFactChecks;
    return liveClusters.slice(0, 8).map((c) => {
      let host = '';
      try {
        host = c.groundTruthUrl ? new URL(c.groundTruthUrl).hostname.replace(/^www\./, '') : '';
      } catch {
        host = '';
      }
      return {
        id: c.id,
        title: c.representativeTitle,
        summary: c.rawWireFactSummary,
        sourceName: c.rawWireSource,
        sourceDomain: host,
        url: c.groundTruthUrl || '#',
        publishedAt: c.firstReportedAt,
        category: c.category,
        ratingLabel:
          c.blindspotType === 'Left_Blindspot'
            ? 'Left Blindspot'
            : c.blindspotType === 'Right_Blindspot'
              ? 'Right Blindspot'
              : 'Balanced Coverage',
        verdictTone: 'review',
        lexicalLoad: c.articles[0]?.lexicalLoad || 0,
        sentimentScore: c.articles[0]?.sentimentScore || 0,
        loadedTerms: [],
      };
    });
  }, [liveFactChecks, liveClusters]);

  const filteredBriefingItems: LiveFactCheckItem[] = useMemo(() => {
    if (focusFilter === 'ALL') return briefingItems;
    return briefingItems.filter((i) => i.subjectFocus === focusFilter);
  }, [briefingItems, focusFilter]);

  const activeItem = useMemo(() => {
    const pool = filteredBriefingItems.length > 0 ? filteredBriefingItems : briefingItems;
    if (pool.length === 0) return null;
    return pool.find((i) => i.id === selectedId) || pool[0];
  }, [filteredBriefingItems, briefingItems, selectedId]);

  const stopAllAudio = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsLoadingAudio(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      abortRef.current?.abort();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  // Keep HTML5 audio speed and mute synced live
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
      audioRef.current.muted = isMuted;
    }
  }, [playbackRate, isMuted]);

  const playWithBrowserFallback = (item: LiveFactCheckItem, notice: string) => {
    setVoiceStatus(notice);
    setActiveEngineLabel('Browser voice fallback');
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setIsPlaying(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(buildHumanScript(item));
    utterance.rate = playbackRate * 0.94;
    utterance.pitch = voiceGender === 'male' ? 0.96 : 1.03;
    utterance.volume = isMuted ? 0 : 1;
    const chosen = pickNaturalBrowserVoice(voiceGender);
    if (chosen) utterance.voice = chosen;
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);
    setIsPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleTogglePlay = async () => {
    if (!activeItem) return;

    if (isPlaying || isLoadingAudio) {
      stopAllAudio();
      return;
    }

    setVoiceStatus(null);
    const cacheKey = `${activeItem.id}:${voiceGender}`;
    const cachedUrl = audioCacheRef.current.get(cacheKey);

    if (cachedUrl && audioRef.current) {
      audioRef.current.src = cachedUrl;
      audioRef.current.playbackRate = playbackRate;
      audioRef.current.muted = isMuted;
      try {
        await audioRef.current.play();
        setIsPlaying(true);
        return;
      } catch {
        // fall through to refetch
      }
    }

    setIsLoadingAudio(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const voice = voiceGender === 'female' ? 'coral' : 'ash';
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: buildHumanScript(activeItem),
          voice,
          gender: voiceGender,
          model: 'gpt-4o-mini-tts',
          speed: playbackRate,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const reason =
          errData?.code === 'tts_auth_required'
            ? 'Studio voice key needs updating in server env — using natural browser voice for now.'
            : 'Studio voice temporarily unavailable — using browser voice fallback.';
        setIsLoadingAudio(false);
        playWithBrowserFallback(activeItem, reason);
        return;
      }

      const provider = res.headers.get('X-TTS-Provider') || 'studio';
      const chosenVoice = res.headers.get('X-TTS-Voice') || voice;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      audioCacheRef.current.set(cacheKey, url);

      if (controller.signal.aborted) return;

      setActiveEngineLabel(
        provider.includes('gemini')
          ? `Studio Voice (${chosenVoice})`
          : `Studio Human Voice (${chosenVoice === 'coral' ? 'Coral' : chosenVoice === 'ash' ? 'Ash' : chosenVoice})`
      );
      setVoiceStatus(null);
      setIsLoadingAudio(false);

      if (audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.playbackRate = playbackRate;
        audioRef.current.muted = isMuted;
        await audioRef.current.play();
        setIsPlaying(true);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setIsLoadingAudio(false);
      playWithBrowserFallback(
        activeItem,
        'Unable to reach studio voice server — using browser voice fallback.'
      );
    }
  };

  const handleSelectItem = (id: string) => {
    stopAllAudio();
    setVoiceStatus(null);
    setSelectedId(id);
  };

  const handleToggleVoiceGender = () => {
    stopAllAudio();
    setVoiceStatus(null);
    setVoiceGender((prev) => (prev === 'female' ? 'male' : 'female'));
  };

  const formattedSyncTime = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Syncing';

  const getToneBadgeClass = (tone: LiveFactCheckItem['verdictTone']) => {
    if (tone === 'false') return 'vl-badge-bad';
    if (tone === 'mixed') return 'vl-badge-warn';
    if (tone === 'verified') return 'vl-badge-ok';
    return 'vl-badge-neutral';
  };

  if (!activeItem) {
    return (
      <div className="vl-surface rounded-xl p-8 text-center space-y-3 shadow-sm">
        <p className="text-sm text-[var(--vl-muted)]">
          No live fact-checks loaded yet. Sync feeds to populate current published fact-checks.
        </p>
        {onSyncLiveData && (
          <button
            onClick={onSyncLiveData}
            disabled={isSyncing}
            className="px-4 py-2 rounded-lg vl-btn-primary border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync live feeds'}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <audio
        ref={audioRef}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setIsPlaying(false);
          setIsLoadingAudio(false);
        }}
        className="hidden"
      />

      {/* Selector Bar of Real Current Fact-Checks */}
      <div className="vl-surface rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Radio className="w-4 h-4 text-[var(--vl-primary)]" />
            <span className="text-xs font-semibold text-[var(--vl-fg)]">
              Balanced fact-checks ({filteredBriefingItems.length})
            </span>
            {sourceBalance && (
              <span className="px-2 py-0.5 rounded-full vl-badge-neutral text-[10.5px] font-medium">
                {sourceBalance.factCheckFeeds} independent fact-checkers
              </span>
            )}
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full vl-badge-neutral text-[11px] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--vl-ok)] inline-block" />
              <span>Synced:</span>
              <span className="vl-mono">{formattedSyncTime}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onSyncLiveData && (
              <button
                onClick={onSyncLiveData}
                disabled={isSyncing}
                className="px-2.5 py-1 vl-btn-secondary border rounded-md text-xs font-medium transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : 'Refresh'}</span>
              </button>
            )}
            <button
              onClick={() => setIsMobileAlertOpen(true)}
              className="px-2.5 py-1 vl-btn-secondary border rounded-md text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
            >
              <Smartphone className="w-3 h-3 text-[var(--vl-primary)]" />
              <span>Send alert</span>
            </button>
          </div>
        </div>

        {/* Cross-party & public-interest subject filter pills */}
        {liveFactChecks.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {(
              [
                { id: 'ALL', label: 'All (Balanced)', count: briefingItems.length },
                {
                  id: 'Bipartisan / Policy',
                  label: 'Bipartisan / Policy',
                  count: briefingItems.filter((i) => i.subjectFocus === 'Bipartisan / Policy').length,
                },
                {
                  id: 'Democratic / Left',
                  label: 'Democratic / Left',
                  count: briefingItems.filter((i) => i.subjectFocus === 'Democratic / Left').length,
                },
                {
                  id: 'Republican / Right',
                  label: 'Republican / Right',
                  count: briefingItems.filter((i) => i.subjectFocus === 'Republican / Right').length,
                },
                {
                  id: 'Global & Public',
                  label: 'Global & Public',
                  count: briefingItems.filter((i) => i.subjectFocus === 'Global & Public').length,
                },
              ] as const
            ).map((opt) => {
              const active = focusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => {
                    stopAllAudio();
                    setFocusFilter(opt.id);
                    setSelectedId('');
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                    active
                      ? 'vl-btn-primary font-semibold'
                      : 'vl-btn-secondary text-[var(--vl-muted)] hover:text-[var(--vl-fg)]'
                  }`}
                >
                  {opt.label} ({opt.count})
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {filteredBriefingItems.slice(0, 5).map((item) => {
            const isSelected = activeItem.id === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectItem(item.id)}
                className={`p-3 rounded-lg text-left border transition flex flex-col justify-between space-y-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--vl-primary-soft)] border-[var(--vl-primary)]'
                    : 'bg-[var(--vl-surface-2)] border-[var(--vl-border)] hover:border-[var(--vl-primary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-semibold text-[var(--vl-primary)] truncate">
                    {item.sourceName}
                  </span>
                  <span className="text-[10px] text-[var(--vl-muted)] shrink-0">
                    {formatDate(item.publishedAt).replace(/,\s*\d{4}$/, '')}
                  </span>
                </div>
                <div className="text-xs font-medium text-[var(--vl-fg)] line-clamp-2 leading-snug">
                  {item.title}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className={`text-[9.5px] font-semibold px-1.5 py-0.5 rounded ${getToneBadgeClass(item.verdictTone)}`}>
                    {item.ratingLabel}
                  </span>
                  {item.subjectFocus && (
                    <span className="text-[9.5px] px-1.5 py-0.5 rounded vl-badge-neutral">
                      {item.subjectFocus}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 3-Column Briefing Desk */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Column 1: Studio Human Voice Briefing Player */}
        <div className="lg:col-span-4 flex flex-col">
          <div className="vl-surface rounded-xl overflow-hidden shadow-sm flex-1 flex flex-col">
            <div className="relative w-full aspect-[4/3] bg-[var(--vl-surface-2)] p-4 flex flex-col justify-between border-b border-[var(--vl-border)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 bg-[var(--vl-surface)] px-2 py-1 rounded border border-[var(--vl-border)]">
                  <span
                    className="w-1.5 h-1.5 rounded-full inline-block"
                    style={{
                      backgroundColor: isPlaying ? 'var(--vl-ok)' : isLoadingAudio ? 'var(--vl-warn)' : 'var(--vl-muted)',
                    }}
                  />
                  <span className="text-[10px] font-semibold text-[var(--vl-fg)]">
                    {isLoadingAudio ? 'Preparing studio voice' : isPlaying ? 'Playing' : activeEngineLabel}
                  </span>
                </div>
                <span className="text-[11px] text-[var(--vl-muted)] vl-mono">
                  {formatDate(activeItem.publishedAt)}
                </span>
              </div>

              <div className="my-auto flex flex-col items-center justify-center text-center space-y-2.5 px-2">
                <div className="w-14 h-14 rounded-xl bg-[var(--vl-surface)] border border-[var(--vl-border)] flex items-center justify-center">
                  {isLoadingAudio ? (
                    <Loader2 className="w-6 h-6 text-[var(--vl-primary)] animate-spin" />
                  ) : (
                    <Mic className="w-6 h-6 text-[var(--vl-primary)]" />
                  )}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[var(--vl-fg)]">{activeItem.sourceName}</h4>
                  <p className="text-[11px] text-[var(--vl-muted)]">{activeItem.category}</p>
                </div>
                <button
                  onClick={handleTogglePlay}
                  className="px-4 py-2 rounded-full vl-btn-primary border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  {isLoadingAudio ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isLoadingAudio
                      ? 'Loading studio voice...'
                      : isPlaying
                        ? 'Pause briefing'
                        : 'Listen to summary'}
                  </span>
                </button>
              </div>

              <div className="space-y-1.5">
                {voiceStatus && (
                  <div className="text-[10.5px] px-2.5 py-1.5 rounded-md vl-badge-warn leading-snug">
                    {voiceStatus}
                  </div>
                )}
                <div className="bg-[var(--vl-surface)] p-2.5 rounded-lg border border-[var(--vl-border)]">
                  <p className="text-[11px] text-[var(--vl-fg)] line-clamp-2 leading-snug">
                    {activeItem.title}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-3 bg-[var(--vl-surface-2)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleTogglePlay}
                  className="p-2 rounded-lg vl-btn-primary border cursor-pointer"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={stopAllAudio}
                  className="p-1.5 rounded-lg vl-btn-secondary border cursor-pointer"
                  title="Stop"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center gap-0.5 text-[10px] vl-surface p-0.5 rounded">
                {[1, 1.25, 1.5].map((rate) => (
                  <button
                    key={rate}
                    onClick={() => setPlaybackRate(rate)}
                    className={`px-1.5 py-0.5 rounded cursor-pointer ${
                      playbackRate === rate ? 'vl-btn-primary font-semibold' : 'text-[var(--vl-muted)]'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>

              <button
                onClick={() => setIsMuted(!isMuted)}
                className="px-2 py-1 rounded text-[11px] font-medium vl-btn-secondary border flex items-center gap-1 cursor-pointer"
              >
                {!isMuted ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                <span>{!isMuted ? 'Audio on' : 'Muted'}</span>
              </button>

              <button
                onClick={handleToggleVoiceGender}
                className="px-2 py-1 rounded text-[11px] font-medium vl-btn-secondary border cursor-pointer"
                title="Switch studio human anchor voice"
              >
                {voiceGender === 'female' ? 'Coral (Female)' : 'Ash (Male)'}
              </button>
            </div>
          </div>
        </div>

        {/* Column 2: Published Fact-Check Assessment */}
        <div className="lg:col-span-4 flex flex-col">
          <div className="vl-surface rounded-xl p-5 shadow-sm flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--vl-border)]">
                <h3 className="vl-display text-base font-semibold text-[var(--vl-fg)] flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-[var(--vl-primary)]" />
                  Published assessment
                </h3>
                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${getToneBadgeClass(activeItem.verdictTone)}`}>
                  {activeItem.ratingLabel}
                </span>
              </div>

              <h4 className="text-sm font-semibold text-[var(--vl-fg)] leading-snug">
                {activeItem.title}
              </h4>

              <div className="vl-surface-2 p-3.5 rounded-lg text-xs text-[var(--vl-fg)] leading-relaxed">
                {activeItem.summary}
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="vl-surface-2 p-3 rounded-lg">
                  <div className="text-[11px] text-[var(--vl-muted)]">Lexical load</div>
                  <div className="text-base font-semibold text-[var(--vl-fg)] vl-mono">
                    {Math.round(activeItem.lexicalLoad * 100)}%
                  </div>
                </div>
                <div className="vl-surface-2 p-3 rounded-lg">
                  <div className="text-[11px] text-[var(--vl-muted)]">Sentiment</div>
                  <div className="text-base font-semibold text-[var(--vl-fg)] vl-mono">
                    {activeItem.sentimentScore.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--vl-border)] space-y-2.5">
              <div className="text-[11px] text-[var(--vl-muted)]">
                Published by <strong className="text-[var(--vl-fg)]">{activeItem.sourceName}</strong> on {formatDate(activeItem.publishedAt)}.
              </div>
              <button
                type="button"
                onClick={() =>
                  openReader({
                    url: activeItem.url,
                    title: activeItem.title,
                    sourceName: activeItem.sourceName,
                    publishedAt: activeItem.publishedAt,
                    summary: activeItem.summary,
                    ratingLabel: activeItem.ratingLabel,
                    subjectFocus: activeItem.subjectFocus,
                    fallbackFullText: activeItem.fullContent,
                  })
                }
                className="w-full py-2 px-3 rounded-lg vl-btn-primary border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read full published fact-check</span>
              </button>
            </div>
          </div>
        </div>

        {/* Column 3: Live Fact-Check Feed */}
        <div className="lg:col-span-4 flex flex-col">
          <div className="vl-surface rounded-xl p-4 shadow-sm flex-1 flex flex-col max-h-[540px]">
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--vl-border)] mb-2.5">
              <h3 className="vl-display text-sm font-semibold text-[var(--vl-fg)]">
                Live fact-check feed
              </h3>
              <span className="text-[10px] vl-badge-neutral px-2 py-0.5 rounded">
                Newest first
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {filteredBriefingItems.map((item) => {
                const isActive = item.id === activeItem.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectItem(item.id)}
                    className={`w-full text-left p-3 rounded-lg border transition cursor-pointer space-y-1.5 ${
                      isActive
                        ? 'bg-[var(--vl-primary-soft)] border-[var(--vl-primary)]'
                        : 'bg-[var(--vl-surface-2)] border-[var(--vl-border)] hover:border-[var(--vl-primary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold text-[var(--vl-primary)]">
                        {item.sourceName} · {formatDate(item.publishedAt)}
                      </span>
                      <span className={`text-[9.5px] font-semibold px-1.5 py-0.5 rounded ${getToneBadgeClass(item.verdictTone)}`}>
                        {item.ratingLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--vl-fg)] font-medium leading-snug line-clamp-2">
                      {item.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <MobileAlertModal
        isOpen={isMobileAlertOpen}
        onClose={() => setIsMobileAlertOpen(false)}
        customTitle={`${activeItem.sourceName}: ${activeItem.title}`}
        customBody={activeItem.summary}
        sourceUrl={activeItem.url}
        sourceName={activeItem.sourceName}
      />
    </div>
  );
};
