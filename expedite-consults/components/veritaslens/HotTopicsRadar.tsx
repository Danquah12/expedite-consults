'use client';

import React, { useState, useMemo } from 'react';
import type { LiveFactCheckItem, MediaOutlet, NewsCluster } from '@/lib/veritaslens/types';
import {
  Flame,
  Search,
  Scale,
  ShieldCheck,
  BookOpen,
  Smartphone,
  Copy,
  Check,
  TrendingUp,
  FileText,
  RefreshCw,
} from 'lucide-react';
import { MobileAlertModal } from './MobileAlertModal';
import { useNoctisReader } from './NoctisReaderContext';

interface HotTopicsRadarProps {
  clusters?: NewsCluster[];
  outlets?: MediaOutlet[];
  factChecks?: LiveFactCheckItem[];
  onSyncLiveData?: () => Promise<void>;
  isSyncing?: boolean;
  lastSyncedAt?: Date | null;
  onSelectClusterForInvestigation?: (cluster: NewsCluster) => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const HotTopicsRadar: React.FC<HotTopicsRadarProps> = ({
  clusters = [],
  factChecks = [],
  onSyncLiveData,
  isSyncing = false,
  lastSyncedAt = null,
}) => {
  const { openReader } = useNoctisReader();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedClusterId, setSelectedClusterId] = useState<string>('');
  const [copiedSuccess, setCopiedSuccess] = useState<boolean>(false);
  const [isMobileAlertOpen, setIsMobileAlertOpen] = useState<boolean>(false);

  const categories = useMemo(() => {
    return ['ALL', ...Array.from(new Set(clusters.map((c) => c.category)))];
  }, [clusters]);

  const filteredClusters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clusters.filter((c) => {
      const matchCat = selectedCategory === 'ALL' || c.category === selectedCategory;
      const matchQuery =
        !q ||
        c.representativeTitle.toLowerCase().includes(q) ||
        c.rawWireFactSummary.toLowerCase().includes(q) ||
        c.articles.some((a) => a.title.toLowerCase().includes(q) || a.outletName.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
  }, [clusters, selectedCategory, searchQuery]);

  const activeCluster = useMemo(() => {
    if (filteredClusters.length === 0) return clusters[0] || null;
    return filteredClusters.find((c) => c.id === selectedClusterId) || filteredClusters[0];
  }, [filteredClusters, clusters, selectedClusterId]);

  const centerArticles = useMemo(
    () => (activeCluster?.articles || []).filter((a) => a.biasAlignment === 'Center'),
    [activeCluster]
  );
  const leftArticles = useMemo(
    () =>
      (activeCluster?.articles || []).filter(
        (a) => a.biasAlignment === 'Left' || a.biasAlignment === 'Lean_Left'
      ),
    [activeCluster]
  );
  const rightArticles = useMemo(
    () =>
      (activeCluster?.articles || []).filter(
        (a) => a.biasAlignment === 'Right' || a.biasAlignment === 'Lean_Right'
      ),
    [activeCluster]
  );

  // Match real live fact-checks by meaningful keywords from the active cluster headline
  const relatedFactChecks = useMemo(() => {
    if (!activeCluster) return [];
    const words = activeCluster.representativeTitle
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !['with', 'from', 'that', 'this', 'will', 'over', 'says', 'trump', 'after', 'into'].includes(w));
    const keySet = new Set(words);
    return factChecks
      .filter((fc) => {
        const titleLower = fc.title.toLowerCase();
        return Array.from(keySet).some((k) => titleLower.includes(k));
      })
      .slice(0, 4);
  }, [activeCluster, factChecks]);

  const handleCopySummary = () => {
    if (!activeCluster) return;
    const text = [
      `VeritasLens Live Topic Summary`,
      `Topic: ${activeCluster.representativeTitle}`,
      `Category: ${activeCluster.category} | Latest: ${formatDate(activeCluster.firstReportedAt)}`,
      `Coverage Split: Left ${activeCluster.leftCoveragePct}% | Center ${activeCluster.centerCoveragePct}% | Right ${activeCluster.rightCoveragePct}% (${activeCluster.totalArticlesCount} outlets)`,
      ``,
      `Neutral Reference (${activeCluster.rawWireSource}):`,
      activeCluster.rawWireFactSummary,
      activeCluster.groundTruthUrl ? `Source: ${activeCluster.groundTruthUrl}` : '',
      ``,
      `Outlets Reporting:`,
      ...activeCluster.articles.map((a) => `• ${a.outletName} (${a.biasAlignment}): ${a.title} — ${a.url}`),
    ]
      .filter(Boolean)
      .join('\n');

    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 3000);
  };

  const formattedSyncTime = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Syncing';

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="vl-surface rounded-2xl p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--vl-border)]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg vl-badge-neutral flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 text-[var(--vl-primary)]" />
            </div>
            <div>
              <h2 className="vl-display text-xl font-semibold text-[var(--vl-fg)] tracking-tight">
                Hot Topics &amp; Live Coverage Comparison
              </h2>
              <p className="text-xs text-[var(--vl-muted)] mt-0.5">
                Real multi-outlet story clusters from today&apos;s live feeds — compare Left, Center, and Right headlines side by side.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full vl-badge-neutral text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--vl-ok)] inline-block" />
              <span>Synced:</span>
              <span className="vl-mono">{formattedSyncTime}</span>
            </div>

            {onSyncLiveData && (
              <button
                onClick={onSyncLiveData}
                disabled={isSyncing}
                className="px-3 py-1.5 vl-btn-secondary border rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : 'Refresh'}</span>
              </button>
            )}

            <button
              onClick={handleCopySummary}
              disabled={!activeCluster}
              className="px-3 py-1.5 vl-btn-secondary border rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {copiedSuccess ? <Check className="w-3.5 h-3.5 text-[var(--vl-ok)]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSuccess ? 'Copied' : 'Copy summary'}</span>
            </button>

            <button
              onClick={() => setIsMobileAlertOpen(true)}
              disabled={!activeCluster}
              className="px-3 py-1.5 vl-btn-secondary border rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Smartphone className="w-3.5 h-3.5 text-[var(--vl-primary)]" />
              <span>Send to phone</span>
            </button>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="mt-4 flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-[var(--vl-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search live stories, countries, policies, or outlets..."
              className="w-full pl-10 pr-4 py-2.5 vl-surface rounded-lg text-xs focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--vl-muted)] hover:text-[var(--vl-fg)] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-md text-xs transition cursor-pointer whitespace-nowrap border ${
                  selectedCategory === cat
                    ? 'vl-btn-primary font-semibold'
                    : 'vl-btn-secondary text-[var(--vl-muted)]'
                }`}
              >
                {cat === 'ALL' ? 'All topics' : cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!activeCluster ? (
        <div className="vl-surface rounded-xl p-8 text-center text-xs text-[var(--vl-muted)]">
          No live multi-outlet clusters matched your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Live Story Clusters */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--vl-muted)]">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-[var(--vl-primary)]" />
                Active multi-outlet stories
              </span>
              <span className="text-[var(--vl-primary)]">{filteredClusters.length} clusters</span>
            </div>

            <div className="space-y-2.5 max-h-[750px] overflow-y-auto pr-1">
              {filteredClusters.map((c) => {
                const isSelected = activeCluster.id === c.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedClusterId(c.id)}
                    className={`p-3.5 rounded-xl border transition cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-[var(--vl-primary-soft)] border-[var(--vl-primary)]'
                        : 'bg-[var(--vl-surface)] border-[var(--vl-border)] hover:border-[var(--vl-primary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded vl-badge-neutral">
                        {c.category}
                      </span>
                      <span className="text-[10px] font-semibold text-[var(--vl-muted)]">
                        {c.totalArticlesCount} outlets · {formatDate(c.firstReportedAt).replace(/,\s*\d{4}$/, '')}
                      </span>
                    </div>

                    <h3 className="text-xs font-semibold text-[var(--vl-fg)] leading-snug">
                      {c.representativeTitle}
                    </h3>

                    <div className="w-full h-1.5 vl-surface-2 rounded-full overflow-hidden flex">
                      <div style={{ width: `${c.leftCoveragePct}%` }} className="vl-bar-left" />
                      <div style={{ width: `${c.centerCoveragePct}%` }} className="vl-bar-center" />
                      <div style={{ width: `${c.rightCoveragePct}%` }} className="vl-bar-right" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Live Comparison Detail */}
          <div className="lg:col-span-8 space-y-5 vl-surface rounded-2xl p-6 shadow-sm">
            <div className="space-y-2 pb-4 border-b border-[var(--vl-border)]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium px-2.5 py-0.5 rounded vl-badge-neutral">
                  {activeCluster.category}
                </span>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded vl-badge-neutral">
                  {activeCluster.totalArticlesCount} outlets reporting
                </span>
                <span className="text-xs text-[var(--vl-muted)]">
                  Latest: {formatDate(activeCluster.firstReportedAt)}
                </span>
              </div>
              <h2 className="vl-display text-xl font-semibold text-[var(--vl-fg)] leading-tight">
                {activeCluster.representativeTitle}
              </h2>
              <p className="text-xs text-[var(--vl-muted)] leading-relaxed">
                {activeCluster.asymmetryReason}
              </p>
            </div>

            {/* Section 1: Wire & Center Coverage */}
            <div className="vl-surface-2 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-semibold text-[var(--vl-ok)] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  1. Neutral / center reporting ({centerArticles.length})
                </span>
              </div>
              {centerArticles.length === 0 ? (
                <p className="text-xs text-[var(--vl-muted)]">
                  No Center-rated wire outlet appeared in this cluster during the current sync window. Lowest-spin reference:{' '}
                  <button
                    type="button"
                    onClick={() =>
                      openReader({
                        url: activeCluster.groundTruthUrl || '',
                        title: activeCluster.representativeTitle,
                        sourceName: activeCluster.rawWireSource,
                        publishedAt: activeCluster.firstReportedAt,
                        summary: activeCluster.rawWireFactSummary,
                      })
                    }
                    className="text-[var(--vl-primary)] hover:underline font-medium cursor-pointer"
                  >
                    {activeCluster.rawWireSource}
                  </button>
                  .
                </p>
              ) : (
                <div className="space-y-2">
                  {centerArticles.map((art) => (
                    <button
                      type="button"
                      key={art.id}
                      onClick={() =>
                        openReader({
                          url: art.url,
                          title: art.title,
                          sourceName: art.outletName,
                          publishedAt: art.publishedAt,
                          summary: art.cleanedContent,
                          fallbackFullText: art.fullContent,
                        })
                      }
                      className="w-full text-left block p-3 rounded-lg bg-[var(--vl-surface)] border border-[var(--vl-border)] hover:border-[var(--vl-primary)] transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--vl-muted)] mb-1">
                        <span className="font-semibold text-[var(--vl-fg)]">{art.outletName}</span>
                        <span className="inline-flex items-center gap-1">
                          {formatDate(art.publishedAt)}
                          <BookOpen className="w-3 h-3" />
                        </span>
                      </div>
                      <div className="text-xs font-medium text-[var(--vl-fg)]">{art.title}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Section 2: Left vs Right Headlines */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="vl-surface-2 p-4 rounded-xl space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[var(--vl-border)]">
                  <span className="text-xs font-semibold" style={{ color: 'var(--vl-left)' }}>
                    Left / Lean-Left ({leftArticles.length})
                  </span>
                  <span className="text-[11px] text-[var(--vl-muted)] vl-mono">
                    {activeCluster.leftCoveragePct}%
                  </span>
                </div>
                {leftArticles.length === 0 ? (
                  <p className="text-xs text-[var(--vl-muted)]">
                    No Left-leaning outlets in the current sync covered this story.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {leftArticles.map((art) => (
                      <button
                        type="button"
                        key={art.id}
                        onClick={() =>
                          openReader({
                            url: art.url,
                            title: art.title,
                            sourceName: art.outletName,
                            publishedAt: art.publishedAt,
                            summary: art.cleanedContent,
                            fallbackFullText: art.fullContent,
                          })
                        }
                        className="w-full text-left block p-2.5 rounded-lg bg-[var(--vl-surface)] border border-[var(--vl-border)] hover:border-[var(--vl-primary)] transition text-xs cursor-pointer"
                      >
                        <div className="font-semibold text-[var(--vl-fg)] text-[11px] mb-0.5 flex items-center justify-between gap-1">
                          <span>{art.outletName}</span>
                          <BookOpen className="w-3 h-3 text-[var(--vl-muted)] shrink-0" />
                        </div>
                        <div className="text-[var(--vl-fg)] leading-snug">{art.title}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="vl-surface-2 p-4 rounded-xl space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[var(--vl-border)]">
                  <span className="text-xs font-semibold" style={{ color: 'var(--vl-right)' }}>
                    Right / Lean-Right ({rightArticles.length})
                  </span>
                  <span className="text-[11px] text-[var(--vl-muted)] vl-mono">
                    {activeCluster.rightCoveragePct}%
                  </span>
                </div>
                {rightArticles.length === 0 ? (
                  <p className="text-xs text-[var(--vl-muted)]">
                    No Right-leaning outlets in the current sync covered this story.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {rightArticles.map((art) => (
                      <button
                        type="button"
                        key={art.id}
                        onClick={() =>
                          openReader({
                            url: art.url,
                            title: art.title,
                            sourceName: art.outletName,
                            publishedAt: art.publishedAt,
                            summary: art.cleanedContent,
                            fallbackFullText: art.fullContent,
                          })
                        }
                        className="w-full text-left block p-2.5 rounded-lg bg-[var(--vl-surface)] border border-[var(--vl-border)] hover:border-[var(--vl-primary)] transition text-xs cursor-pointer"
                      >
                        <div className="font-semibold text-[var(--vl-fg)] text-[11px] mb-0.5 flex items-center justify-between gap-1">
                          <span>{art.outletName}</span>
                          <BookOpen className="w-3 h-3 text-[var(--vl-muted)] shrink-0" />
                        </div>
                        <div className="text-[var(--vl-fg)] leading-snug">{art.title}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Section 3: Related Published Fact-Checks */}
            <div className="vl-surface-2 p-4 rounded-xl space-y-2.5 border-l-4" style={{ borderLeftColor: 'var(--vl-primary)' }}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--vl-primary)] flex items-center gap-1.5">
                  <Scale className="w-4 h-4" />
                  3. Related published fact-checks
                </span>
                <span className="text-[11px] vl-badge-neutral px-2 py-0.5 rounded">
                  6 independent fact-checkers
                </span>
              </div>
              {relatedFactChecks.length === 0 ? (
                <p className="text-xs text-[var(--vl-muted)]">
                  No published fact-check matching this exact story headline was found in the current 45-day feed window.
                </p>
              ) : (
                <div className="space-y-2">
                  {relatedFactChecks.map((fc) => (
                    <button
                      type="button"
                      key={fc.id}
                      onClick={() =>
                        openReader({
                          url: fc.url,
                          title: fc.title,
                          sourceName: fc.sourceName,
                          publishedAt: fc.publishedAt,
                          summary: fc.summary,
                          ratingLabel: fc.ratingLabel,
                          subjectFocus: fc.subjectFocus,
                          fallbackFullText: fc.fullContent,
                        })
                      }
                      className="w-full text-left flex items-start justify-between gap-3 p-2.5 rounded-lg bg-[var(--vl-surface)] border border-[var(--vl-border)] hover:border-[var(--vl-primary)] transition text-xs cursor-pointer"
                    >
                      <div className="space-y-0.5">
                        <div className="font-semibold text-[var(--vl-fg)]">{fc.title}</div>
                        <div className="text-[11px] text-[var(--vl-muted)]">
                          {fc.sourceName} · {formatDate(fc.publishedAt)} · {fc.ratingLabel}
                        </div>
                      </div>
                      <BookOpen className="w-3.5 h-3.5 text-[var(--vl-primary)] shrink-0 mt-0.5" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <MobileAlertModal
        cluster={activeCluster}
        isOpen={isMobileAlertOpen}
        onClose={() => setIsMobileAlertOpen(false)}
      />
    </div>
  );
};
