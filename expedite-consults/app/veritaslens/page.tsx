'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  VeritasHeader,
  VeritasTab,
  VeritasTheme,
} from '@/components/veritaslens/VeritasHeader';
import { BlindspotDashboard } from '@/components/veritaslens/BlindspotDashboard';
import { KafkaPipelineSimulator } from '@/components/veritaslens/KafkaPipelineSimulator';
import { BERTClassifierStudio } from '@/components/veritaslens/BERTClassifierStudio';
import { LieDetectorStudio } from '@/components/veritaslens/LieDetectorStudio';
import { KnowledgeGraphViewer } from '@/components/veritaslens/KnowledgeGraphViewer';
import { TVScorecardStudio } from '@/components/veritaslens/TVScorecardStudio';
import { InvestigationWorkspace } from '@/components/veritaslens/InvestigationWorkspace';
import { BrandSafetyPortal } from '@/components/veritaslens/BrandSafetyPortal';
import { PublicReportGenerator } from '@/components/veritaslens/PublicReportGenerator';
import { PythonCliViewer } from '@/components/veritaslens/PythonCliViewer';
import { MobileAlertModal } from '@/components/veritaslens/MobileAlertModal';
import { NoctisReaderProvider } from '@/components/veritaslens/NoctisReaderContext';
import { HotTopicsRadar } from '@/components/veritaslens/HotTopicsRadar';
import { VeritasErrorBoundary } from '@/components/veritaslens/VeritasErrorBoundary';

import { INITIAL_MEDIA_OUTLETS, INITIAL_MODEL_METRICS } from '@/lib/veritaslens/data';
import type {
  CategoryPolarization,
  ClaimRecord,
  DLQRecord,
  KafkaTopicMessage,
  KnowledgeGraphEdge,
  KnowledgeGraphNode,
  LiveFactCheckItem,
  NewsCluster,
  SourceBalanceSummary,
  SpinComparisonCase,
  TVStationScorecard,
} from '@/lib/veritaslens/types';
import { RefreshCw, AlertCircle } from 'lucide-react';

const DESK_THEME_KEY = 'veritaslens_desk_theme';
const VALID_DESK_THEMES: VeritasTheme[] = ['sand', 'white', 'midnight', 'nordic', 'emerald'];

export default function VeritasLensPage() {
  const [activeTab, setActiveTab] = useState<VeritasTab>('lie-detector');
  const [outlets] = useState(INITIAL_MEDIA_OUTLETS);
  const [modelMetrics] = useState(INITIAL_MODEL_METRICS);

  // Strictly live data populated from /api/veritaslens/sync (zero mock fallbacks)
  const [clusters, setClusters] = useState<NewsCluster[]>([]);
  const [factChecks, setFactChecks] = useState<LiveFactCheckItem[]>([]);
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [kafkaMessages, setKafkaMessages] = useState<KafkaTopicMessage[]>([]);
  const [dlqRecords, setDlqRecords] = useState<DLQRecord[]>([]);
  const [tvScorecards, setTvScorecards] = useState<TVStationScorecard[]>([]);
  const [spinCases, setSpinCases] = useState<SpinComparisonCase[]>([]);
  const [graphNodes, setGraphNodes] = useState<KnowledgeGraphNode[]>([]);
  const [graphEdges, setGraphEdges] = useState<KnowledgeGraphEdge[]>([]);
  const [polarizationIndex, setPolarizationIndex] = useState<number>(0);
  const [polarizationByCategory, setPolarizationByCategory] = useState<CategoryPolarization[]>([]);
  const [sourceBalance, setSourceBalance] = useState<SourceBalanceSummary | null>(null);
  const [liveStats, setLiveStats] = useState<{
    totalArticles: number;
    totalFactChecks: number;
    successfulFeeds: number;
    totalFeeds: number;
  }>({ totalArticles: 0, totalFactChecks: 0, successfulFeeds: 0, totalFeeds: 0 });

  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [isMobileAlertOpen, setIsMobileAlertOpen] = useState<boolean>(false);
  const [scheduledAlertsCount, setScheduledAlertsCount] = useState<number>(0);
  const [theme, setTheme] = useState<VeritasTheme>('sand');

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(DESK_THEME_KEY) as VeritasTheme;
      if (savedTheme && VALID_DESK_THEMES.includes(savedTheme)) {
        setTheme(savedTheme);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleThemeChange = (newTheme: VeritasTheme) => {
    setTheme(newTheme);
    try {
      localStorage.setItem(DESK_THEME_KEY, newTheme);
    } catch {
      // Ignore storage access errors
    }
  };

  const activeDlqCount = dlqRecords.filter((d) => !d.resolved).length;
  const activeLearningCount = claims.filter(
    (c) => c.confidence < 0.72 || c.reviewStatus === 'Pending_Review'
  ).length;

  const handleSyncLiveData = useCallback(async () => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      const res = await fetch('/api/veritaslens/sync', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Feed sync returned HTTP ${res.status}`);
      }
      const data = await res.json();

      setClusters(Array.isArray(data.clusters) ? data.clusters : []);
      setFactChecks(Array.isArray(data.factChecks) ? data.factChecks : []);
      setClaims(Array.isArray(data.claims) ? data.claims : []);
      setKafkaMessages(Array.isArray(data.kafkaMessages) ? data.kafkaMessages : []);
      setDlqRecords(Array.isArray(data.dlqRecords) ? data.dlqRecords : []);
      setTvScorecards(Array.isArray(data.scorecards) ? data.scorecards : []);
      setSpinCases(Array.isArray(data.spinCases) ? data.spinCases : []);
      setGraphNodes(Array.isArray(data.graphNodes) ? data.graphNodes : []);
      setGraphEdges(Array.isArray(data.graphEdges) ? data.graphEdges : []);
      setPolarizationIndex(typeof data.polarizationIndex === 'number' ? data.polarizationIndex : 0);
      setPolarizationByCategory(
        Array.isArray(data.polarizationByCategory) ? data.polarizationByCategory : []
      );
      setSourceBalance(data.sourceBalance || null);
      setLiveStats({
        totalArticles: data.totalArticlesIngested || 0,
        totalFactChecks: data.totalFactChecksIngested || 0,
        successfulFeeds: data.successfulFeeds || 0,
        totalFeeds: data.totalSourcesPolled || 0,
      });

      setLastSyncedAt(new Date(data.timestamp || Date.now()));
      setSyncSuccessMsg(
        `Synced ${data.totalArticlesIngested || 0} live articles and ${data.totalFactChecksIngested || 0} published fact-checks from ${data.successfulFeeds || 0}/${data.totalSourcesPolled || 0} feeds.`
      );
      setTimeout(() => setSyncSuccessMsg(null), 6000);
    } catch (err: any) {
      console.error('Failed to sync live news feeds:', err);
      setSyncError(err?.message || 'Unable to reach live RSS feeds right now.');
    } finally {
      setIsSyncing(false);
      setIsInitialLoading(false);
    }
  }, []);

  // Load fresh live data immediately on mount and auto-refresh every 30 minutes
  useEffect(() => {
    handleSyncLiveData();
    const interval = setInterval(() => {
      handleSyncLiveData();
    }, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [handleSyncLiveData]);

  // Load scheduled alert recipient count for the header button
  useEffect(() => {
    fetch('/api/veritaslens/alerts/config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!json?.ok || !json?.config) return;
        const activeCount = json.config.masterEnabled
          ? (json.config.recipients || []).filter((r: { enabled?: boolean }) => r.enabled).length
          : 0;
        setScheduledAlertsCount(activeCount);
      })
      .catch(() => {
        // Ignore non-critical badge fetch errors
      });
  }, []);

  const handleDlqResolved = (resolvedId: string) => {
    setDlqRecords((prev) =>
      prev.map((d) =>
        d.id === resolvedId ? { ...d, resolved: true, replayedAt: new Date().toISOString() } : d
      )
    );
  };

  const handleSelectClusterForInvestigation = (_cluster: NewsCluster) => {
    setActiveTab('investigations');
  };

  const liveFeedSummary =
    liveStats.totalFeeds > 0
      ? sourceBalance
        ? `${liveStats.successfulFeeds}/${liveStats.totalFeeds} feeds · ${sourceBalance.leftFeeds}L / ${sourceBalance.centerFeeds}C / ${sourceBalance.rightFeeds}R · ${sourceBalance.factCheckFeeds} fact-checkers`
        : `${liveStats.successfulFeeds}/${liveStats.totalFeeds} live feeds · ${liveStats.totalArticles} articles`
      : 'Syncing live feeds…';

  return (
    <div
      className="veritas-desk min-h-screen flex flex-col transition-colors duration-300"
      data-vl-theme={theme}
    >
      <NoctisReaderProvider>
      <VeritasHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        dlqCount={activeDlqCount}
        activeLearningCount={activeLearningCount}
        lastSyncedAt={lastSyncedAt}
        onOpenMobileAlert={() => setIsMobileAlertOpen(true)}
        currentTheme={theme}
        onThemeChange={handleThemeChange}
        polarizationIndex={polarizationIndex}
        liveFeedSummary={liveFeedSummary}
        scheduledAlertsCount={scheduledAlertsCount}
      />

      <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6">
        {syncError && (
          <div className="vl-surface rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 vl-badge-bad">
            <div className="flex items-center gap-2 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Live feed sync error: {syncError}</span>
            </div>
            <button
              onClick={handleSyncLiveData}
              className="px-3 py-1.5 rounded-md vl-btn-secondary border text-xs font-semibold cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {isInitialLoading ? (
          <div className="vl-surface rounded-xl p-10 text-center space-y-3 shadow-sm">
            <RefreshCw className="w-6 h-6 mx-auto text-[var(--vl-primary)] animate-spin" />
            <h2 className="vl-display text-lg font-semibold text-[var(--vl-fg)]">
              Loading current newsroom &amp; fact-check feeds
            </h2>
            <p className="text-xs text-[var(--vl-muted)] max-w-md mx-auto">
              Fetching balanced coverage across Left, Center, and Right outlets (Reuters, AP, BBC, PBS, Politico, NPR, NYT, CNN, MS NOW, Vox, WSJ, The Dispatch, Washington Examiner, Fox News, National Review) plus 6 independent fact-checkers.
            </p>
          </div>
        ) : (
          <VeritasErrorBoundary fallbackTabName={activeTab} onReset={() => setActiveTab('lie-detector')}>
            {activeTab === 'hot-topics' && (
              <HotTopicsRadar
                clusters={clusters}
                outlets={outlets}
                factChecks={factChecks}
                onSyncLiveData={handleSyncLiveData}
                isSyncing={isSyncing}
                lastSyncedAt={lastSyncedAt}
                onSelectClusterForInvestigation={handleSelectClusterForInvestigation}
              />
            )}

            {activeTab === 'blindspots' && (
              <BlindspotDashboard
                clusters={clusters}
                outlets={outlets}
                polarizationIndex={polarizationIndex}
                polarizationByCategory={polarizationByCategory}
                sourceBalance={sourceBalance}
                onSelectClusterForInvestigation={handleSelectClusterForInvestigation}
                onOpenDietCalculator={() => setActiveTab('public-report')}
                onOpenVideoPolygraph={() => setActiveTab('lie-detector')}
                onOpenHotTopics={() => setActiveTab('hot-topics')}
                onSyncLiveData={handleSyncLiveData}
                isSyncing={isSyncing}
                syncSuccessMsg={syncSuccessMsg}
                lastSyncedAt={lastSyncedAt}
              />
            )}

            {activeTab === 'pipeline' && (
              <KafkaPipelineSimulator
                initialMessages={kafkaMessages}
                initialDlq={dlqRecords}
                onDlqResolved={handleDlqResolved}
                isLiveMode={true}
                onSyncLiveData={handleSyncLiveData}
                isSyncing={isSyncing}
              />
            )}

            {activeTab === 'classifier' && (
              <BERTClassifierStudio
                initialClaims={claims}
                modelMetrics={modelMetrics}
              />
            )}

            {activeTab === 'lie-detector' && (
              <LieDetectorStudio
                liveFactChecks={factChecks}
                liveClusters={clusters}
                sourceBalance={sourceBalance}
                onSyncLiveData={handleSyncLiveData}
                isSyncing={isSyncing}
                lastSyncedAt={lastSyncedAt}
              />
            )}

            {activeTab === 'graph' && (
              <KnowledgeGraphViewer
                nodes={graphNodes}
                edges={graphEdges}
                claims={claims}
              />
            )}

            {activeTab === 'tv-scorecard' && (
              <TVScorecardStudio
                scorecards={tvScorecards}
                spinCases={spinCases}
              />
            )}

            {activeTab === 'investigations' && (
              <InvestigationWorkspace
                claims={claims}
                clusters={clusters}
                factChecks={factChecks}
              />
            )}

            {activeTab === 'brand-safety' && <BrandSafetyPortal outlets={outlets} />}

            {activeTab === 'public-report' && (
              <PublicReportGenerator
                clusters={clusters}
                scorecards={tvScorecards}
                spinCases={spinCases}
                polarizationIndex={polarizationIndex}
              />
            )}

            {activeTab === 'python-cli' && <PythonCliViewer />}
          </VeritasErrorBoundary>
        )}
      </main>

      <footer className="border-t border-[var(--vl-border)] bg-[var(--vl-surface)] py-5 px-6 text-xs text-[var(--vl-muted)]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="vl-display text-sm font-semibold text-[var(--vl-fg)]">VeritasLens</span>
            <span>·</span>
            <span>Live source verification, media coverage comparison &amp; published fact-checks</span>
          </div>
          <div className="text-[var(--vl-muted)]">
            {liveStats.totalFeeds > 0
              ? `${liveStats.successfulFeeds}/${liveStats.totalFeeds} live feeds active`
              : 'Ad Fontes · AllSides · MBFC Reference Standards'}
          </div>
        </div>
      </footer>

      <MobileAlertModal
        cluster={clusters[0] || null}
        isOpen={isMobileAlertOpen}
        onClose={() => setIsMobileAlertOpen(false)}
        initialTab="schedule"
        onScheduledCountChange={setScheduledAlertsCount}
      />
      </NoctisReaderProvider>
    </div>
  );
}
