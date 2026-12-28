'use client';

import React, { useState, useEffect, useMemo } from 'react';
import type { LiveFactCheckItem, NewsCluster } from '@/lib/veritaslens/types';
import {
  Play,
  Pause,
  RotateCcw,
  ExternalLink,
  Radio,
  Scale,
  Volume2,
  VolumeX,
  Mic,
  Smartphone,
  RefreshCw,
} from 'lucide-react';
import { MobileAlertModal } from './MobileAlertModal';

interface VideoPolygraphStudioProps {
  liveFactChecks?: LiveFactCheckItem[];
  liveClusters?: NewsCluster[];
  onSyncLiveData?: () => Promise<void>;
  isSyncing?: boolean;
  lastSyncedAt?: Date | null;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const VideoPolygraphStudio: React.FC<VideoPolygraphStudioProps> = ({
  liveFactChecks = [],
  liveClusters = [],
  onSyncLiveData,
  isSyncing = false,
  lastSyncedAt = null,
}) => {
  const [selectedId, setSelectedId] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [voiceGender, setVoiceGender] = useState<'male' | 'female'>('male');
  const [voicesLoaded, setVoicesLoaded] = useState<boolean>(false);
  const [isMobileAlertOpen, setIsMobileAlertOpen] = useState<boolean>(false);

  // Build briefing list strictly from live published fact-checks (or top live news clusters if empty)
  const briefingItems: LiveFactCheckItem[] = useMemo(() => {
    if (liveFactChecks.length > 0) return liveFactChecks;
    return liveClusters.slice(0, 8).map((c) => ({
      id: c.id,
      title: c.representativeTitle,
      summary: c.rawWireFactSummary,
      sourceName: c.rawWireSource,
      sourceDomain: c.groundTruthUrl ? new URL(c.groundTruthUrl).hostname.replace(/^www\./, '') : '',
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
    }));
  }, [liveFactChecks, liveClusters]);

  const activeItem = useMemo(() => {
    if (briefingItems.length === 0) return null;
    return briefingItems.find((i) => i.id === selectedId) || briefingItems[0];
  }, [briefingItems, selectedId]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const updateVoices = () => {
      const v = window.speechSynthesis.getVoices();
      if (v && v.length > 0) setVoicesLoaded(true);
    };
    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
  }, []);

  // Read the real live fact-check aloud using Web Speech API
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!isPlaying || isMuted || !activeItem) {
      window.speechSynthesis.cancel();
      return;
    }

    window.speechSynthesis.cancel();
    const script = [
      `Published fact-check from ${activeItem.sourceName}, dated ${formatDate(activeItem.publishedAt)}.`,
      `Headline: ${activeItem.title}.`,
      activeItem.summary !== activeItem.title ? `Summary: ${activeItem.summary}.` : '',
      `Assessment label: ${activeItem.ratingLabel}.`,
    ]
      .filter(Boolean)
      .join(' ');

    const utterance = new SpeechSynthesisUtterance(script);
    utterance.rate = playbackRate * 0.94;
    utterance.pitch = voiceGender === 'male' ? 0.96 : 1.04;

    const voices = window.speechSynthesis.getVoices();
    const match =
      voiceGender === 'male'
        ? voices.find((v) => v.lang.startsWith('en') && /(Guy|Christopher|David|Mark|Daniel|Alex)/i.test(v.name))
        : voices.find((v) => v.lang.startsWith('en') && /(Jenny|Aria|Samantha|Ava|Emma|Sonia)/i.test(v.name));
    if (match) utterance.voice = match;

    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);
    window.speechSynthesis.speak(utterance);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [isPlaying, isMuted, activeItem, playbackRate, voiceGender, voicesLoaded]);

  const handleSelectItem = (id: string) => {
    setSelectedId(id);
    setIsPlaying(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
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
      {/* Selector Bar of Real Current Fact-Checks */}
      <div className="vl-surface rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Radio className="w-4 h-4 text-[var(--vl-primary)]" />
            <span className="text-xs font-semibold text-[var(--vl-fg)]">
              Current published fact-checks ({briefingItems.length})
            </span>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {briefingItems.slice(0, 5).map((item) => {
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
                <div>
                  <span className={`text-[9.5px] font-semibold px-1.5 py-0.5 rounded ${getToneBadgeClass(item.verdictTone)}`}>
                    {item.ratingLabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 3-Column Briefing Desk */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Column 1: Audio Briefing Player */}
        <div className="lg:col-span-4 flex flex-col">
          <div className="vl-surface rounded-xl overflow-hidden shadow-sm flex-1 flex flex-col">
            <div className="relative w-full aspect-[4/3] bg-[var(--vl-surface-2)] p-4 flex flex-col justify-between border-b border-[var(--vl-border)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 bg-[var(--vl-surface)] px-2 py-1 rounded border border-[var(--vl-border)]">
                  <span
                    className="w-1.5 h-1.5 rounded-full inline-block"
                    style={{ backgroundColor: isPlaying ? 'var(--vl-ok)' : 'var(--vl-muted)' }}
                  />
                  <span className="text-[10px] font-semibold text-[var(--vl-fg)] uppercase tracking-wider">
                    {isPlaying ? 'Reading aloud' : 'Audio briefing'}
                  </span>
                </div>
                <span className="text-[11px] text-[var(--vl-muted)] vl-mono">
                  {formatDate(activeItem.publishedAt)}
                </span>
              </div>

              <div className="my-auto flex flex-col items-center justify-center text-center space-y-2.5 px-2">
                <div className="w-14 h-14 rounded-xl bg-[var(--vl-surface)] border border-[var(--vl-border)] flex items-center justify-center">
                  <Mic className="w-6 h-6 text-[var(--vl-primary)]" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[var(--vl-fg)]">{activeItem.sourceName}</h4>
                  <p className="text-[11px] text-[var(--vl-muted)]">{activeItem.category}</p>
                </div>
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="px-4 py-2 rounded-full vl-btn-primary border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Pause briefing' : 'Listen to summary'}</span>
                </button>
              </div>

              <div className="bg-[var(--vl-surface)] p-2.5 rounded-lg border border-[var(--vl-border)]">
                <p className="text-[11px] text-[var(--vl-fg)] line-clamp-2 leading-snug">
                  {activeItem.title}
                </p>
              </div>
            </div>

            <div className="p-3 bg-[var(--vl-surface-2)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="p-2 rounded-lg vl-btn-primary border cursor-pointer"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                      window.speechSynthesis.cancel();
                    }
                  }}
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

              {!isMuted && (
                <button
                  onClick={() => setVoiceGender(voiceGender === 'male' ? 'female' : 'male')}
                  className="px-2 py-1 rounded text-[11px] font-medium vl-btn-secondary border cursor-pointer"
                >
                  {voiceGender === 'male' ? 'Male voice' : 'Female voice'}
                </button>
              )}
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
              <a
                href={activeItem.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 px-3 rounded-lg vl-btn-primary border text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <span>Read full published fact-check</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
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
              {briefingItems.map((item) => {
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
        customBody={`${activeItem.summary} (${activeItem.url})`}
      />
    </div>
  );
};
