'use client';

import React, { useState, useEffect } from 'react';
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
import { HotTopicsRadar } from '@/components/veritaslens/HotTopicsRadar';
import { VeritasErrorBoundary } from '@/components/veritaslens/VeritasErrorBoundary';

import {
  INITIAL_MEDIA_OUTLETS,
  INITIAL_NEWS_CLUSTERS,
  INITIAL_CLAIMS,
  INITIAL_KAFKA_STREAM,
  INITIAL_DLQ_RECORDS,
  INITIAL_TV_SCORECARDS,
  INITIAL_SPIN_CASES,
  INITIAL_MODEL_METRICS,
  INITIAL_GRAPH_NODES,
  INITIAL_GRAPH_EDGES,
} from '@/lib/veritaslens/data';
import { NewsCluster } from '@/lib/veritaslens/types';

const DESK_THEME_KEY = 'veritaslens_desk_theme';
const VALID_DESK_THEMES: VeritasTheme[] = ['sand', 'white', 'midnight', 'nordic', 'emerald'];

export default function VeritasLensPage() {
  const [activeTab, setActiveTab] = useState<VeritasTab>('lie-detector');
  const [clusters, setClusters] = useState(INITIAL_NEWS_CLUSTERS);
  const [outlets] = useState(INITIAL_MEDIA_OUTLETS);
  const [claims, setClaims] = useState(INITIAL_CLAIMS);
  const [kafkaMessages, setKafkaMessages] = useState(INITIAL_KAFKA_STREAM);
  const [dlqRecords, setDlqRecords] = useState(INITIAL_DLQ_RECORDS);
  const [tvScorecards] = useState(INITIAL_TV_SCORECARDS);
  const [spinCases] = useState(INITIAL_SPIN_CASES);
  const [modelMetrics] = useState(INITIAL_MODEL_METRICS);
  const [graphNodes, setGraphNodes] = useState(INITIAL_GRAPH_NODES);
  const [graphEdges, setGraphEdges] = useState(INITIAL_GRAPH_EDGES);

  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [isMobileAlertOpen, setIsMobileAlertOpen] = useState<boolean>(false);
  const [theme, setTheme] = useState<VeritasTheme>('sand');

  useEffect(() => {
    setLastSyncedAt(new Date());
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

  const activeDlqCount = dlqRecords.filter(d => !d.resolved).length;
  const activeLearningCount = claims.filter(
    c => c.confidence < 0.7 || c.reviewStatus === 'Pending_Review'
  ).length;

  const handleSyncLiveData = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/veritaslens/sync');
      const data = await res.json();
      if (data.clusters && data.clusters.length > 0) {
        setClusters([...data.clusters, ...INITIAL_NEWS_CLUSTERS]);
        if (data.kafkaMessages && data.kafkaMessages.length > 0) {
          setKafkaMessages(prev => [...data.kafkaMessages, ...prev].slice(0, 50));
        }
        if (data.claims && data.claims.length > 0) {
          setClaims(prev => [...data.claims, ...prev].slice(0, 40));
        }
        if (data.graphNodes && data.graphNodes.length > 0) {
          setGraphNodes(prev => [...data.graphNodes, ...prev]);
        }
        if (data.graphEdges && data.graphEdges.length > 0) {
          setGraphEdges(prev => [...data.graphEdges, ...prev]);
        }
        setLastSyncedAt(new Date(data.timestamp || new Date()));
        setSyncSuccessMsg(
          `Synced ${data.totalArticlesIngested} live articles from 14 newsrooms.`
        );
        setTimeout(() => setSyncSuccessMsg(null), 6000);
      } else {
        setLastSyncedAt(new Date());
      }
    } catch (err) {
      console.error('Failed to sync live news feeds:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Continuous background auto-refresh every 30 minutes across all tabs
  useEffect(() => {
    handleSyncLiveData();
    const interval = setInterval(() => {
      handleSyncLiveData();
    }, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const handleDlqResolved = (resolvedId: string) => {
    setDlqRecords(prev =>
      prev.map(d =>
        d.id === resolvedId ? { ...d, resolved: true, replayedAt: new Date().toISOString() } : d
      )
    );
  };

  const handleSelectClusterForInvestigation = (_cluster: NewsCluster) => {
    setActiveTab('investigations');
  };

  return (
    <div
      className="veritas-desk min-h-screen flex flex-col transition-colors duration-300"
      data-vl-theme={theme}
    >
      <VeritasHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        dlqCount={activeDlqCount}
        activeLearningCount={activeLearningCount}
        lastSyncedAt={lastSyncedAt}
        onOpenMobileAlert={() => setIsMobileAlertOpen(true)}
        currentTheme={theme}
        onThemeChange={handleThemeChange}
      />

      <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6">
        <VeritasErrorBoundary fallbackTabName={activeTab} onReset={() => setActiveTab('lie-detector')}>
          {activeTab === 'hot-topics' && (
            <HotTopicsRadar
              clusters={clusters}
              outlets={outlets}
              onSelectClusterForInvestigation={handleSelectClusterForInvestigation}
            />
          )}

          {activeTab === 'blindspots' && (
            <BlindspotDashboard
              clusters={clusters}
              outlets={outlets}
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
            />
          )}

          {activeTab === 'classifier' && (
            <BERTClassifierStudio
              initialClaims={claims}
              modelMetrics={modelMetrics}
            />
          )}

          {activeTab === 'lie-detector' && <LieDetectorStudio />}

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
            />
          )}

          {activeTab === 'brand-safety' && <BrandSafetyPortal outlets={outlets} />}

          {activeTab === 'public-report' && (
            <PublicReportGenerator
              clusters={clusters}
              scorecards={tvScorecards}
              spinCases={spinCases}
            />
          )}

          {activeTab === 'python-cli' && <PythonCliViewer />}
        </VeritasErrorBoundary>
      </main>

      <footer className="border-t border-[var(--vl-border)] bg-[var(--vl-surface)] py-5 px-6 text-xs text-[var(--vl-muted)]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="vl-display text-sm font-semibold text-[var(--vl-fg)]">VeritasLens</span>
            <span>·</span>
            <span>Independent source verification, media coverage comparison &amp; claim lineage</span>
          </div>
          <div className="text-[var(--vl-muted)]">
            Ad Fontes · AllSides · MBFC Standards
          </div>
        </div>
      </footer>

      <MobileAlertModal
        cluster={clusters[0] || null}
        isOpen={isMobileAlertOpen}
        onClose={() => setIsMobileAlertOpen(false)}
      />
    </div>
  );
}
