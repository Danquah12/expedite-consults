'use client';

import React, { useState, useMemo } from 'react';
import {
  PRESET_DECEPTION_CASES,
  DeceptionAnalysisResult,
  analyzeDeceptionInText,
} from '@/lib/veritaslens/lie-detector-engine';
import type {
  FactCheckSubjectFocus,
  LiveFactCheckItem,
  NewsCluster,
  SourceBalanceSummary,
} from '@/lib/veritaslens/types';
import { VideoPolygraphStudio } from './VideoPolygraphStudio';
import { useNoctisReader } from './NoctisReaderContext';
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Sparkles,
  Scale,
  ShieldAlert,
  Video,
  FileText,
  RefreshCw,
} from 'lucide-react';

interface LieDetectorStudioProps {
  liveFactChecks?: LiveFactCheckItem[];
  liveClusters?: NewsCluster[];
  sourceBalance?: SourceBalanceSummary | null;
  onSyncLiveData?: () => Promise<void>;
  isSyncing?: boolean;
  lastSyncedAt?: Date | null;
}

const HISTORIC_ARCHIVE_CASES = PRESET_DECEPTION_CASES.filter(
  (c) => c.era === 'HISTORIC_ARCHIVE'
);

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const LieDetectorStudio: React.FC<LieDetectorStudioProps> = ({
  liveFactChecks = [],
  liveClusters = [],
  sourceBalance = null,
  onSyncLiveData,
  isSyncing = false,
  lastSyncedAt = null,
}) => {
  const { openReader } = useNoctisReader();
  const [studioMode, setStudioMode] = useState<'video' | 'text'>('video');
  const [sourceMode, setSourceMode] = useState<'LIVE' | 'HISTORIC'>('LIVE');
  const [focusFilter, setFocusFilter] = useState<'ALL' | FactCheckSubjectFocus>('ALL');
  const [selectedLiveId, setSelectedLiveId] = useState<string>('');
  const [selectedHistId, setSelectedHistId] = useState<string>(HISTORIC_ARCHIVE_CASES[0]?.id || '');

  const [customInputText, setCustomInputText] = useState<string>('');
  const [customSpeaker, setCustomSpeaker] = useState<string>('');
  const [customResult, setCustomResult] = useState<DeceptionAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  const filteredLiveFactChecks: LiveFactCheckItem[] = useMemo(() => {
    if (focusFilter === 'ALL') return liveFactChecks;
    return liveFactChecks.filter((f) => f.subjectFocus === focusFilter);
  }, [liveFactChecks, focusFilter]);

  const activeLiveItem: LiveFactCheckItem | null = useMemo(() => {
    const pool = filteredLiveFactChecks.length > 0 ? filteredLiveFactChecks : liveFactChecks;
    if (pool.length === 0) return null;
    return pool.find((f) => f.id === selectedLiveId) || pool[0];
  }, [filteredLiveFactChecks, liveFactChecks, selectedLiveId]);

  const activeHistItem: DeceptionAnalysisResult | null = useMemo(() => {
    if (HISTORIC_ARCHIVE_CASES.length === 0) return null;
    return HISTORIC_ARCHIVE_CASES.find((c) => c.id === selectedHistId) || HISTORIC_ARCHIVE_CASES[0];
  }, [selectedHistId]);

  const handleRunCustomAnalysis = () => {
    if (!customInputText.trim()) return;
    setIsAnalyzing(true);
    setTimeout(() => {
      const result = analyzeDeceptionInText(customInputText, customSpeaker);
      setCustomResult(result);
      setIsAnalyzing(false);
    }, 250);
  };

  const getToneBadge = (tone: LiveFactCheckItem['verdictTone'], label: string) => {
    if (tone === 'verified') {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold vl-badge-ok inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {label}
        </span>
      );
    }
    if (tone === 'false') {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold vl-badge-bad inline-flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5" />
          {label}
        </span>
      );
    }
    if (tone === 'mixed') {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold vl-badge-warn inline-flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5" />
          {label}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-xs font-semibold vl-badge-neutral inline-flex items-center gap-1.5">
        <AlertOctagon className="w-3.5 h-3.5" />
        {label}
      </span>
    );
  };

  const formattedSyncTime = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Syncing';

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="vl-surface rounded-xl p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="vl-display text-xl font-semibold text-[var(--vl-fg)]">
                Broadcast &amp; Claim Verification
              </h2>
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full vl-badge-neutral text-[11px] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--vl-ok)] inline-block" />
                <span>Live feed:</span>
                <span className="vl-mono">{formattedSyncTime}</span>
              </div>
            </div>
            <p className="text-sm text-[var(--vl-muted)] mt-1">
              Balanced, cross-party published fact-checks from PolitiFact, FactCheck.org, AP Fact Check, Reuters Fact Check, Lead Stories, and Snopes alongside verified historical public records.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onSyncLiveData && (
              <button
                onClick={onSyncLiveData}
                disabled={isSyncing}
                className="px-3 py-2 rounded-lg vl-btn-secondary border text-xs font-medium transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Refresh live fact-checks"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : 'Refresh feeds'}</span>
              </button>
            )}

            <div className="flex items-center gap-1 vl-surface-2 p-1 rounded-lg">
              <button
                onClick={() => setStudioMode('video')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer border ${
                  studioMode === 'video'
                    ? 'vl-btn-primary'
                    : 'border-transparent text-[var(--vl-muted)] hover:text-[var(--vl-fg)]'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Broadcast review</span>
              </button>

              <button
                onClick={() => setStudioMode('text')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer border ${
                  studioMode === 'text'
                    ? 'vl-btn-primary'
                    : 'border-transparent text-[var(--vl-muted)] hover:text-[var(--vl-fg)]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Fact-check archive &amp; checker</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {studioMode === 'video' ? (
        <VideoPolygraphStudio
          liveFactChecks={liveFactChecks}
          liveClusters={liveClusters}
          sourceBalance={sourceBalance}
          onSyncLiveData={onSyncLiveData}
          isSyncing={isSyncing}
          lastSyncedAt={lastSyncedAt}
        />
      ) : (
        <div className="space-y-6">
          {/* Source Selector Toolbar */}
          <div className="vl-surface rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--vl-border)]">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[var(--vl-primary)]" />
                <span className="text-xs font-semibold text-[var(--vl-fg)]">
                  Verified Records &amp; Published Fact-Checks
                </span>
              </div>

              <div className="flex items-center gap-1 vl-surface-2 p-1 rounded-lg">
                <button
                  onClick={() => {
                    setSourceMode('LIVE');
                    setCustomResult(null);
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition cursor-pointer border ${
                    sourceMode === 'LIVE'
                      ? 'vl-btn-primary'
                      : 'border-transparent text-[var(--vl-muted)] hover:text-[var(--vl-fg)]'
                  }`}
                >
                  Current Fact-Checks ({liveFactChecks.length})
                </button>
                <button
                  onClick={() => {
                    setSourceMode('HISTORIC');
                    setCustomResult(null);
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition cursor-pointer border ${
                    sourceMode === 'HISTORIC'
                      ? 'vl-btn-primary'
                      : 'border-transparent text-[var(--vl-muted)] hover:text-[var(--vl-fg)]'
                  }`}
                >
                  Historic Archive (1964–2003) ({HISTORIC_ARCHIVE_CASES.length})
                </button>
              </div>
            </div>

            {sourceMode === 'LIVE' ? (
              liveFactChecks.length === 0 ? (
                <div className="vl-surface-2 rounded-lg p-6 text-center text-xs text-[var(--vl-muted)]">
                  No current fact-checks loaded yet. Click <strong>Refresh feeds</strong> to fetch the latest from all 6 independent fact-checkers.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'ALL', label: 'All (Balanced)', count: liveFactChecks.length },
                        {
                          id: 'Bipartisan / Policy',
                          label: 'Bipartisan / Policy',
                          count: liveFactChecks.filter((f) => f.subjectFocus === 'Bipartisan / Policy').length,
                        },
                        {
                          id: 'Democratic / Left',
                          label: 'Democratic / Left',
                          count: liveFactChecks.filter((f) => f.subjectFocus === 'Democratic / Left').length,
                        },
                        {
                          id: 'Republican / Right',
                          label: 'Republican / Right',
                          count: liveFactChecks.filter((f) => f.subjectFocus === 'Republican / Right').length,
                        },
                        {
                          id: 'Global & Public',
                          label: 'Global & Public',
                          count: liveFactChecks.filter((f) => f.subjectFocus === 'Global & Public').length,
                        },
                      ] as const
                    ).map((opt) => {
                      const active = focusFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => {
                            setFocusFilter(opt.id);
                            setSelectedLiveId('');
                            setCustomResult(null);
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredLiveFactChecks.slice(0, 9).map((fc) => {
                      const isSelected = activeLiveItem?.id === fc.id;
                      return (
                        <button
                          key={fc.id}
                          onClick={() => {
                            setSelectedLiveId(fc.id);
                            setCustomResult(null);
                          }}
                          className={`p-3.5 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between space-y-2 ${
                            isSelected
                              ? 'bg-[var(--vl-primary-soft)] border-[var(--vl-primary)]'
                              : 'bg-[var(--vl-surface-2)] border-[var(--vl-border)] hover:border-[var(--vl-primary)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[var(--vl-primary)]">
                              {fc.sourceName} · {formatDate(fc.publishedAt)}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                                fc.verdictTone === 'false'
                                  ? 'vl-badge-bad'
                                  : fc.verdictTone === 'mixed'
                                    ? 'vl-badge-warn'
                                    : fc.verdictTone === 'verified'
                                      ? 'vl-badge-ok'
                                      : 'vl-badge-neutral'
                              }`}
                            >
                              {fc.ratingLabel}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-[var(--vl-fg)] leading-snug line-clamp-3">
                            {fc.title}
                          </p>
                          {fc.subjectFocus && (
                            <div>
                              <span className="text-[10px] px-1.5 py-0.5 rounded vl-badge-neutral">
                                {fc.subjectFocus}
                              </span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {HISTORIC_ARCHIVE_CASES.map((item) => {
                  const isSelected = activeHistItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSelectedHistId(item.id);
                        setCustomResult(null);
                      }}
                      className={`p-3.5 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between space-y-2 ${
                        isSelected
                          ? 'bg-[var(--vl-primary-soft)] border-[var(--vl-primary)]'
                          : 'bg-[var(--vl-surface-2)] border-[var(--vl-border)] hover:border-[var(--vl-primary)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[var(--vl-primary)]">
                          {item.dateOrYear} · {item.category.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded vl-badge-bad shrink-0">
                          False
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[var(--vl-fg)]">{item.speaker}</span>
                      <p className="text-[11px] text-[var(--vl-muted)] line-clamp-2">
                        &ldquo;{item.statement}&rdquo;
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detail Panel + Linguistic Framing Checker */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {customResult ? (
                <div className="vl-surface rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--vl-border)]">
                    <div>
                      <span className="text-[11px] font-medium vl-badge-neutral px-2 py-0.5 rounded">
                        Local Linguistic Framing Scan
                      </span>
                      <h3 className="vl-display text-base font-semibold text-[var(--vl-fg)] mt-1">
                        {customResult.speaker}
                      </h3>
                    </div>
                    <button
                      onClick={() => setCustomResult(null)}
                      className="text-xs vl-btn-secondary border px-2.5 py-1 rounded-md cursor-pointer"
                    >
                      Back to selected record
                    </button>
                  </div>

                  <div className="vl-surface-2 p-4 rounded-lg text-sm text-[var(--vl-fg)] leading-relaxed">
                    &ldquo;{customResult.statement}&rdquo;
                  </div>

                  <div className="p-3.5 rounded-lg vl-badge-warn text-xs leading-relaxed">
                    <strong>Note:</strong> This tool measures linguistic rhetoric signals (hedging phrases, deflection markers, absolute quantifiers, and emotionally loaded words) locally in your browser. It does <strong>not</strong> verify factual truth against government databases. Check published fact-checkers above for primary-source verification.
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="vl-surface-2 p-3 rounded-lg">
                      <div className="text-[11px] text-[var(--vl-muted)]">Evasion markers</div>
                      <div className="text-lg font-bold text-[var(--vl-fg)] vl-mono">{customResult.signals.evasionIndex}%</div>
                    </div>
                    <div className="vl-surface-2 p-3 rounded-lg">
                      <div className="text-[11px] text-[var(--vl-muted)]">Loaded rhetoric</div>
                      <div className="text-lg font-bold text-[var(--vl-fg)] vl-mono">{customResult.signals.emotionalManipulation}%</div>
                    </div>
                    <div className="vl-surface-2 p-3 rounded-lg">
                      <div className="text-[11px] text-[var(--vl-muted)]">Hedging score</div>
                      <div className="text-lg font-bold text-[var(--vl-fg)] vl-mono">{customResult.signals.hedgingScore}%</div>
                    </div>
                    <div className="vl-surface-2 p-3 rounded-lg">
                      <div className="text-[11px] text-[var(--vl-muted)]">Absolutes</div>
                      <div className="text-lg font-bold text-[var(--vl-fg)] vl-mono">{customResult.signals.statisticalDistortion}%</div>
                    </div>
                  </div>
                </div>
              ) : sourceMode === 'LIVE' && activeLiveItem ? (
                <div className="vl-surface rounded-xl p-6 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--vl-border)]">
                    <div className="space-y-1 max-w-xl">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded vl-badge-neutral">
                          {activeLiveItem.sourceName}
                        </span>
                        <span className="text-[11px] text-[var(--vl-muted)]">
                          {formatDate(activeLiveItem.publishedAt)}
                        </span>
                        <span className="text-[11px] text-[var(--vl-muted)]">
                          · {activeLiveItem.category}
                        </span>
                      </div>
                      <h3 className="vl-display text-lg font-semibold text-[var(--vl-fg)] leading-snug">
                        {activeLiveItem.title}
                      </h3>
                    </div>
                    {getToneBadge(activeLiveItem.verdictTone, activeLiveItem.ratingLabel)}
                  </div>

                  <div className="vl-surface-2 p-4 rounded-lg text-sm text-[var(--vl-fg)] leading-relaxed">
                    {activeLiveItem.summary}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="vl-surface-2 p-3 rounded-lg">
                      <div className="text-[11px] text-[var(--vl-muted)]">Measured lexical load</div>
                      <div className="text-base font-semibold text-[var(--vl-fg)] vl-mono mt-0.5">
                        {Math.round(activeLiveItem.lexicalLoad * 100)}%
                      </div>
                    </div>
                    <div className="vl-surface-2 p-3 rounded-lg">
                      <div className="text-[11px] text-[var(--vl-muted)]">Sentiment polarity</div>
                      <div className="text-base font-semibold text-[var(--vl-fg)] vl-mono mt-0.5">
                        {activeLiveItem.sentimentScore.toFixed(2)}
                      </div>
                    </div>
                    <div className="vl-surface-2 p-3 rounded-lg">
                      <div className="text-[11px] text-[var(--vl-muted)]">Source domain</div>
                      <div className="text-base font-semibold text-[var(--vl-fg)] mt-0.5 truncate">
                        {activeLiveItem.sourceDomain}
                      </div>
                    </div>
                  </div>

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[var(--vl-muted)]">
                      Status label inferred from published headline wording — read the full report for the official ruling.
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        openReader({
                          url: activeLiveItem.url,
                          title: activeLiveItem.title,
                          sourceName: activeLiveItem.sourceName,
                          publishedAt: activeLiveItem.publishedAt,
                          summary: activeLiveItem.summary,
                          ratingLabel: activeLiveItem.ratingLabel,
                          subjectFocus: activeLiveItem.subjectFocus,
                          fallbackFullText: activeLiveItem.fullContent,
                        })
                      }
                      className="px-4 py-2 rounded-lg vl-btn-primary border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Read full fact-check on {activeLiveItem.sourceName}</span>
                    </button>
                  </div>
                </div>
              ) : sourceMode === 'HISTORIC' && activeHistItem ? (
                <div className="vl-surface rounded-xl p-6 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--vl-border)]">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-[11px] px-2 py-0.5 rounded vl-badge-neutral font-medium">
                          {activeHistItem.dateOrYear}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded vl-badge-neutral font-medium">
                          {activeHistItem.category.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] text-[var(--vl-muted)]">
                          Verified historical record
                        </span>
                      </div>
                      <h3 className="vl-display text-base font-semibold text-[var(--vl-fg)]">
                        {activeHistItem.speaker}
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold vl-badge-bad inline-flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Documented falsehood
                    </span>
                  </div>

                  <div className="vl-surface-2 p-4 rounded-lg text-sm font-medium text-[var(--vl-fg)] leading-relaxed">
                    &ldquo;{activeHistItem.statement}&rdquo;
                  </div>

                  <p className="text-xs text-[var(--vl-muted)]">
                    <strong>Context:</strong> {activeHistItem.context}
                  </p>

                  {activeHistItem.detectedAnomalies.length > 0 && (
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--vl-muted)]">
                        Documented Discrepancies
                      </h4>
                      {activeHistItem.detectedAnomalies.map((anom, i) => (
                        <div key={i} className="vl-surface-2 p-3.5 rounded-lg space-y-1.5 text-xs">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold vl-badge-bad uppercase">
                              {anom.type.replace(/_/g, ' ')}
                            </span>
                            <span className="text-[11px] text-[var(--vl-muted)]">{anom.groundTruthRef}</span>
                          </div>
                          <p className="text-[var(--vl-fg)] leading-relaxed">{anom.explanation}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="vl-surface-2 p-4 rounded-lg space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-semibold text-[var(--vl-ok)]">
                        {activeHistItem.groundTruthProof.officialSource}
                      </span>
                      <span className="px-2 py-0.5 rounded vl-badge-ok text-[10px] font-semibold">
                        {activeHistItem.groundTruthProof.sourceType}
                      </span>
                    </div>
                    <p className="text-[var(--vl-fg)] leading-relaxed">
                      {activeHistItem.groundTruthProof.verifiedFact}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        openReader({
                          url: activeHistItem.groundTruthProof.sourceUrl,
                          title: `${activeHistItem.speaker} (${activeHistItem.dateOrYear})`,
                          sourceName: activeHistItem.groundTruthProof.officialSource,
                          summary: activeHistItem.groundTruthProof.verifiedFact,
                          ratingLabel: 'Documented falsehood',
                        })
                      }
                      className="inline-flex items-center gap-1 text-[var(--vl-primary)] hover:underline font-medium cursor-pointer"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Read primary archive details</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Right: Linguistic Framing & Rhetoric Checker */}
            <div className="space-y-6">
              <div className="vl-surface rounded-xl p-6 shadow-sm space-y-4">
                <div>
                  <h4 className="vl-display text-base font-semibold text-[var(--vl-fg)] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--vl-primary)]" />
                    Linguistic Framing Checker
                  </h4>
                  <p className="text-xs text-[var(--vl-muted)] mt-1">
                    Paste any quote or paragraph to scan locally for loaded language, hedging, deflection markers, and absolutes.
                  </p>
                </div>

                <input
                  type="text"
                  placeholder="Speaker or outlet (optional)"
                  value={customSpeaker}
                  onChange={(e) => setCustomSpeaker(e.target.value)}
                  className="w-full vl-surface rounded-lg p-2.5 text-xs focus:outline-none"
                />

                <textarea
                  rows={5}
                  placeholder="Paste any quote, headline, or transcript excerpt to inspect its wording..."
                  value={customInputText}
                  onChange={(e) => setCustomInputText(e.target.value)}
                  className="w-full vl-surface rounded-lg p-2.5 text-xs leading-relaxed focus:outline-none"
                />

                <button
                  onClick={handleRunCustomAnalysis}
                  disabled={isAnalyzing || !customInputText.trim()}
                  className="w-full py-2.5 vl-btn-primary border disabled:opacity-50 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <Activity className="w-4 h-4" />
                  <span>{isAnalyzing ? 'Scanning wording...' : 'Analyze wording'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
