'use client';

import React from 'react';
import { Compass, X, Layers } from 'lucide-react';
import type { CategoryPolarization } from '@/lib/veritaslens/types';

interface PolarizationAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  polarizationScore: number;
  categoryBreakdown?: CategoryPolarization[];
}

export const PolarizationAnalysisModal: React.FC<PolarizationAnalysisModalProps> = ({
  isOpen,
  onClose,
  polarizationScore,
  categoryBreakdown = [],
}) => {
  if (!isOpen) return null;

  const rounded = Number(polarizationScore.toFixed(1));
  const statusLabel =
    rounded >= 60 ? 'High asymmetry' : rounded >= 30 ? 'Moderate asymmetry' : 'Broad cross-outlet overlap';

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="vl-surface rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-5 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--vl-border)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg vl-badge-neutral text-[var(--vl-primary)]">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h3 className="vl-display text-base font-semibold text-[var(--vl-fg)]">
                Live Coverage Asymmetry Breakdown
              </h3>
              <p className="text-xs text-[var(--vl-muted)]">
                Share of active multi-outlet story clusters covered heavily by only one side in today&apos;s sync.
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

        <div className="space-y-4 flex-1 overflow-y-auto pr-1">
          <div className="vl-surface-2 p-4 rounded-xl flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative w-32 h-20 flex items-end justify-center overflow-hidden">
                <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="var(--vl-border)" strokeWidth="12" strokeDasharray="125.6" strokeDashoffset="0" />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="url(#polarizationGrad)"
                    strokeWidth="12"
                    strokeDasharray="125.6"
                    strokeDashoffset={125.6 * (1 - Math.min(100, Math.max(0, rounded)) / 100)}
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="polarizationGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="var(--vl-ok)" />
                      <stop offset="50%" stopColor="var(--vl-warn)" />
                      <stop offset="100%" stopColor="var(--vl-bad)" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute bottom-0 text-center">
                  <span className="text-2xl font-bold vl-display text-[var(--vl-fg)] leading-none">
                    {rounded}
                  </span>
                  <span className="block text-[10px] text-[var(--vl-muted)]">/ 100</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-[var(--vl-fg)]">{statusLabel}</div>
                <p className="text-[11px] text-[var(--vl-muted)] max-w-xs mt-0.5">
                  Calculated directly from live multi-outlet clusters fetched in the current RSS sync window. No historical estimates are mixed in.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-[var(--vl-fg)] flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[var(--vl-primary)]" />
              By topic category (live sync)
            </h4>
            {categoryBreakdown.length === 0 ? (
              <p className="text-xs text-[var(--vl-muted)] vl-surface-2 p-4 rounded-lg">
                No multi-outlet clusters available yet.
              </p>
            ) : (
              <div className="space-y-2">
                {categoryBreakdown.map((item) => (
                  <div key={item.category} className="vl-surface-2 p-3 rounded-lg space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--vl-fg)]">{item.category}</span>
                      <span className="text-[var(--vl-muted)] vl-mono">
                        {item.asymmetricCount}/{item.clusterCount} asymmetric ({item.score.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[var(--vl-surface)] rounded-full overflow-hidden border border-[var(--vl-border)]">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.min(100, item.score)}%`,
                          backgroundColor:
                            item.score >= 60 ? 'var(--vl-bad)' : item.score >= 30 ? 'var(--vl-warn)' : 'var(--vl-ok)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-[var(--vl-border)] shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 vl-btn-secondary border rounded-lg text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
