'use client';

import React, { useState } from 'react';
import { NewsCluster } from '@/lib/veritaslens/types';
import { Eye, X } from 'lucide-react';

interface HistoricArchiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  clusters: NewsCluster[];
  onSelectCluster: (cluster: NewsCluster) => void;
}

export const HistoricArchiveModal: React.FC<HistoricArchiveModalProps> = ({
  isOpen,
  onClose,
  clusters,
  onSelectCluster,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<'ALL' | 'Left_Blindspot' | 'Right_Blindspot'>('ALL');

  if (!isOpen) return null;

  const categories = Array.from(new Set(clusters.map((c) => c.category)));

  const filtered = clusters.filter((c) => {
    const matchCat = selectedCategory === 'ALL' || c.category === selectedCategory;
    const matchType = selectedType === 'ALL' || c.blindspotType === selectedType;
    return matchCat && matchType;
  });

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="vl-surface rounded-2xl max-w-3xl w-full p-6 shadow-xl space-y-5 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--vl-border)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg vl-badge-neutral text-[var(--vl-primary)]">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <h3 className="vl-display text-base font-semibold text-[var(--vl-fg)]">
                Live Coverage Index ({clusters.length} active stories)
              </h3>
              <p className="text-xs text-[var(--vl-muted)]">
                Every multi-outlet story cluster from the latest live RSS sync window.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg vl-btn-secondary border cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 vl-surface-2 p-3 rounded-xl shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-2.5 py-1 rounded text-xs cursor-pointer border ${
                selectedCategory === 'ALL' ? 'vl-btn-primary font-semibold' : 'vl-btn-secondary text-[var(--vl-muted)]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded text-xs cursor-pointer border ${
                  selectedCategory === cat ? 'vl-btn-primary font-semibold' : 'vl-btn-secondary text-[var(--vl-muted)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setSelectedType('ALL')}
              className={`px-2 py-1 rounded text-xs cursor-pointer border ${
                selectedType === 'ALL' ? 'vl-btn-primary font-semibold' : 'vl-btn-secondary text-[var(--vl-muted)]'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setSelectedType('Left_Blindspot')}
              className={`px-2 py-1 rounded text-xs cursor-pointer border ${
                selectedType === 'Left_Blindspot' ? 'vl-btn-primary font-semibold' : 'vl-btn-secondary text-[var(--vl-muted)]'
              }`}
            >
              Left Ignored
            </button>
            <button
              onClick={() => setSelectedType('Right_Blindspot')}
              className={`px-2 py-1 rounded text-xs cursor-pointer border ${
                selectedType === 'Right_Blindspot' ? 'vl-btn-primary font-semibold' : 'vl-btn-secondary text-[var(--vl-muted)]'
              }`}
            >
              Right Ignored
            </button>
          </div>
        </div>

        <div className="space-y-2.5 flex-1 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="text-xs text-[var(--vl-muted)] text-center py-6">
              No stories match this filter in the current live sync.
            </p>
          ) : (
            filtered.map((c) => (
              <div
                key={c.id}
                onClick={() => {
                  onClose();
                  onSelectCluster(c);
                }}
                className="vl-surface-2 p-4 rounded-xl hover:border-[var(--vl-primary)] transition space-y-2 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded vl-badge-neutral">
                      {c.category}
                    </span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded vl-badge-neutral">
                      {c.blindspotType.replace('_', ' ')}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--vl-primary)] font-medium">
                    Inspect →
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-[var(--vl-fg)]">
                  {c.representativeTitle}
                </h4>
                <p className="text-xs text-[var(--vl-muted)] line-clamp-2">
                  {c.rawWireFactSummary}
                </p>
                <div className="flex items-center gap-4 text-[11px] text-[var(--vl-muted)] vl-mono">
                  <span>Left: {c.leftCoveragePct}%</span>
                  <span>Center: {c.centerCoveragePct}%</span>
                  <span>Right: {c.rightCoveragePct}%</span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[var(--vl-border)] shrink-0 text-xs text-[var(--vl-muted)]">
          <span>
            Showing {filtered.length} of {clusters.length} live stories
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 vl-btn-secondary border rounded-lg text-xs font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
