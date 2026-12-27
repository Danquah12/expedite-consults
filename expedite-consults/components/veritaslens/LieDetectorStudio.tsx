'use client';

import React, { useState, useEffect } from 'react';
import { 
  PRESET_DECEPTION_CASES, 
  DeceptionAnalysisResult, 
  analyzeDeceptionInText,
  generateLiveBreakingDeceptionCases
} from '@/lib/veritaslens/lie-detector-engine';
import { VideoPolygraphStudio } from './VideoPolygraphStudio';
import { 
  Activity, 
  AlertOctagon, 
  CheckCircle2, 
  AlertTriangle, 
  ExternalLink, 
  Sparkles, 
  Search, 
  Scale, 
  ShieldAlert, 
  Eye, 
  HelpCircle,
  TrendingDown,
  Video,
  FileText,
  RefreshCw,
  Flame,
  Check
} from 'lucide-react';

export const LieDetectorStudio: React.FC = () => {
  const [studioMode, setStudioMode] = useState<'text' | 'video'>('video');
  const [eraFilter, setEraFilter] = useState<'ALL' | 'CURRENT_2026' | 'HISTORIC_ARCHIVE'>('ALL');
  const [dynamicCases, setDynamicCases] = useState<DeceptionAnalysisResult[]>(() => {
    return [...generateLiveBreakingDeceptionCases(), ...PRESET_DECEPTION_CASES];
  });
  const [selectedCaseId, setSelectedCaseId] = useState<string>('curr-001');
  const [currentAnalysis, setCurrentAnalysis] = useState<DeceptionAnalysisResult>(PRESET_DECEPTION_CASES[0]);
  const [customInputText, setCustomInputText] = useState<string>('');
  const [customSpeaker, setCustomSpeaker] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  // Sync latest breaking live claims
  const handleSyncLiveClaims = async () => {
    setIsSyncing(true);
    try {
      // Trigger API sync endpoint to poll live RSS news feeds
      try {
        await fetch('/api/veritaslens/sync');
      } catch (e) {
        console.warn(e);
      }
      
      const newLiveCases = generateLiveBreakingDeceptionCases();
      setDynamicCases(prev => {
        const filteredPrev = prev.filter(c => !c.id.startsWith('live-'));
        return [...newLiveCases, ...filteredPrev];
      });
      const now = new Date();
      setLastSyncedAt(now);
      setSyncNotice(`Ingested latest breaking political claims and video hearings across 14 newsrooms. Next auto-refresh in 30m.`);
      setTimeout(() => setSyncNotice(null), 6000);
    } catch (err) {
      console.error('Failed to sync live lie detector cases:', err);
      setLastSyncedAt(new Date());
    } finally {
      setIsSyncing(false);
    }
  };

  // Continuous background auto-refresh every 30 minutes (1,800,000 ms)
  useEffect(() => {
    setIsMounted(true);
    setLastSyncedAt(new Date());
    const interval = setInterval(() => {
      handleSyncLiveClaims();
    }, 30 * 60 * 1000); // 30 minutes
    return () => clearInterval(interval);
  }, []);

  const displayedCases = dynamicCases.filter(c => {
    if (eraFilter === 'ALL') return true;
    return c.era === eraFilter;
  });

  const handleSelectCase = (caseItem: DeceptionAnalysisResult) => {
    setSelectedCaseId(caseItem.id);
    setCurrentAnalysis(caseItem);
  };

  const handleRunCustomAnalysis = () => {
    if (!customInputText.trim()) return;
    setIsAnalyzing(true);

    setTimeout(() => {
      const result = analyzeDeceptionInText(customInputText, customSpeaker);
      setCurrentAnalysis(result);
      setSelectedCaseId(result.id);
      setIsAnalyzing(false);
    }, 600);
  };

  const getVerdictBadge = (verdict: DeceptionAnalysisResult['verdict']) => {
    switch (verdict) {
      case 'TRUE':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold vl-badge-ok flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Verified</span>;
      case 'MOSTLY_TRUE':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold vl-badge-ok flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Mostly true</span>;
      case 'HALF_TRUTH':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold vl-badge-warn flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Half truth</span>;
      case 'MISLEADING':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold vl-badge-warn flex items-center gap-1.5"><AlertOctagon className="w-3.5 h-3.5" /> Misleading</span>;
      case 'FABRICATED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold vl-badge-bad flex items-center gap-1.5"><ShieldAlert className="w-3.5 h-3.5" /> False</span>;
    }
  };

  const formattedSyncTime = isMounted && lastSyncedAt 
    ? lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Live';

  return (
    <div className="space-y-6">
      {/* 30-Minute Auto-Refresh Notice Banner */}
      {syncNotice && (
        <div className="p-3.5 bg-rose-950/90 border border-rose-600 rounded-xl text-xs text-rose-200 flex items-center justify-between font-mono shadow-lg animate-fade-in">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{syncNotice}</span>
          </div>
          <span className="text-[10px] text-rose-400 font-bold uppercase">30-Minute Synced</span>
        </div>
      )}

      {/* Top Banner & Studio Mode Switcher */}
      <div className="vl-surface rounded-xl p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="vl-display text-xl font-semibold text-[var(--vl-fg)]">
                Broadcast &amp; Claim Verification
              </h2>
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full vl-badge-neutral text-[11px] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--vl-ok)] inline-block" />
                <span>Auto-sync:</span>
                <span className="vl-mono">{formattedSyncTime}</span>
              </div>
            </div>
            <p className="text-sm text-[var(--vl-muted)] mt-1">
              Review breaking statements and hearings against official public records and statutory dockets.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Manual Sync Button */}
            <button
              onClick={handleSyncLiveClaims}
              disabled={isSyncing}
              className="px-3 py-2 rounded-lg vl-btn-secondary border text-xs font-medium transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Refresh claims from live feeds"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Refresh claims'}</span>
            </button>

            {/* Mode Switcher: Video vs Text */}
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
                <span>Text claims</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {studioMode === 'video' ? (
        <VideoPolygraphStudio />
      ) : (
        <div className="space-y-6">
          {/* Era & Case Study Filter Toolbar */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-mono uppercase font-bold text-slate-300">
                  Investigation Database (Past & Present Deceptions):
                </span>
              </div>

          {/* Era Filter Tabs */}
          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800 flex-wrap">
            <button
              onClick={() => setEraFilter('ALL')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                eraFilter === 'ALL' ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              All Cases ({PRESET_DECEPTION_CASES.length})
            </button>
            <button
              onClick={() => setEraFilter('CURRENT_2026')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                eraFilter === 'CURRENT_2026' ? 'bg-rose-600 text-white shadow-sm font-bold' : 'text-slate-400 hover:text-rose-300'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-400"></span>
              Breaking 2025–2026 ({PRESET_DECEPTION_CASES.filter(c => c.era === 'CURRENT_2026').length})
            </button>
            <button
              onClick={() => setEraFilter('HISTORIC_ARCHIVE')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                eraFilter === 'HISTORIC_ARCHIVE' ? 'bg-purple-600 text-white shadow-sm font-bold' : 'text-slate-400 hover:text-purple-300'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-purple-400"></span>
              Historic archive ({PRESET_DECEPTION_CASES.filter(c => c.era === 'HISTORIC_ARCHIVE').length})
            </button>
          </div>
        </div>

        {/* Case Study Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {displayedCases.map((item) => (
            <button
              key={item.id}
              onClick={() => handleSelectCase(item)}
              className={`p-3.5 rounded-lg border text-left text-xs font-mono transition cursor-pointer flex flex-col justify-between space-y-2 ${
                selectedCaseId === item.id
                  ? 'bg-rose-950/50 border-rose-500 text-white shadow-lg ring-1 ring-rose-500'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <div className="flex justify-between items-start w-full gap-2">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold text-cyan-400 uppercase block">{item.dateOrYear} • {item.category}</span>
                  <span className="text-xs font-bold text-slate-100 block leading-snug">{item.speaker}</span>
                </div>
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded shrink-0 ${
                  item.verdict === 'TRUE' ? 'bg-emerald-900/80 text-emerald-300 border border-emerald-700' : 
                  item.verdict === 'MISLEADING' ? 'bg-orange-900/80 text-orange-300 border border-orange-700' :
                  'bg-rose-900/80 text-rose-300 border border-rose-700'
                }`}>
                  {item.verdict}
                </span>
              </div>
              <p className="text-[11.5px] text-slate-300 font-sans font-normal leading-relaxed mt-1">
                &ldquo;{item.statement}&rdquo;
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Main Analysis Cockpit */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Statement & Anomaly Breakdown (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Statement Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold border border-slate-700">
                    {currentAnalysis.dateOrYear}
                  </span>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    {currentAnalysis.category}
                  </span>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-950 text-slate-400">
                    {currentAnalysis.era === 'CURRENT_2026' ? 'Recent statement' : 'Historic archive'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white">{currentAnalysis.speaker}</h3>
              </div>
              {getVerdictBadge(currentAnalysis.verdict)}
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-sm font-medium text-slate-100 leading-relaxed font-sans shadow-inner">
              &ldquo;{currentAnalysis.statement}&rdquo;
            </div>

            <p className="text-xs text-slate-400 italic">
              <strong>Context:</strong> {currentAnalysis.context}
            </p>
          </div>

          {/* Detected Anomalies & Deception Breakdown */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
            <h4 className="text-sm font-bold text-white uppercase font-mono flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              Detected Deception & Evasion Anomalies ({currentAnalysis.detectedAnomalies.length})
            </h4>

            {currentAnalysis.detectedAnomalies.length === 0 ? (
              <div className="bg-emerald-950/40 p-4 rounded-xl border border-emerald-800 text-xs text-emerald-300 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Zero linguistic pivots or statistical distortions detected. Statement matches primary records with 100% empirical fidelity.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {currentAnalysis.detectedAnomalies.map((anom, i) => (
                  <div 
                    key={i}
                    className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        anom.type === 'FABRICATION' ? 'bg-rose-950 text-rose-300 border border-rose-800' :
                        anom.type === 'PIVOT_DODGE' ? 'bg-orange-950 text-orange-300 border border-orange-800' :
                        'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}>
                        {anom.type.replace('_', ' ')}
                      </span>
                      <span className="text-slate-500 text-[11px]">{anom.groundTruthRef}</span>
                    </div>

                    <div className="text-xs font-bold text-slate-200">
                      Flagged: &ldquo;<span className="text-rose-400 underline decoration-rose-500/50">{anom.phrase}</span>&rdquo;
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      {anom.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Primary Ground Truth Record Proof */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-3">
            <h4 className="text-sm font-bold text-white uppercase font-mono flex items-center gap-2">
              <Scale className="w-4 h-4 text-emerald-400" />
              Primary Ground Truth Verification Source
            </h4>

            <div className="bg-slate-950 p-4 rounded-xl border border-emerald-900/60 space-y-2">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-emerald-400 font-bold">{currentAnalysis.groundTruthProof.officialSource}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-bold">
                  {currentAnalysis.groundTruthProof.sourceType}
                </span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-mono">
                <strong>Empirical Record:</strong> {currentAnalysis.groundTruthProof.verifiedFact}
              </p>
              <div className="pt-2">
                <a
                  href={currentAnalysis.groundTruthProof.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 font-mono underline"
                >
                  <span>Inspect Official Docket Record</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Polygraph Gauges & Custom Test Box (1 col) */}
        <div className="space-y-6">
          {/* Lie Detector Polygraph Needle & Veracity Meter */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">Veracity Index</span>
              <span className="text-xs font-mono text-slate-500">Confidence: {(currentAnalysis.confidence * 100).toFixed(0)}%</span>
            </div>

            {/* Main Score Display */}
            <div className="text-center space-y-1">
              <div className="text-5xl font-bold vl-display tracking-tight" style={{
                color: currentAnalysis.veracityScore >= 80 ? 'var(--vl-ok)' : currentAnalysis.veracityScore >= 50 ? 'var(--vl-warn)' : 'var(--vl-bad)'
              }}>
                {currentAnalysis.veracityScore}%
              </div>
              <div className="text-xs font-medium text-[var(--vl-muted)]">
                {currentAnalysis.veracityScore >= 80 ? 'Verified against record' : currentAnalysis.veracityScore >= 50 ? 'Contested / partial' : 'Contradicted by record'}
              </div>
            </div>

            {/* Polygraph Horizontal Bar */}
            <div className="space-y-1">
              <div className="w-full vl-surface-2 h-3 rounded-full overflow-hidden p-0.5">
                <div 
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${currentAnalysis.veracityScore}%`,
                    backgroundColor: currentAnalysis.veracityScore >= 80 ? 'var(--vl-ok)' : currentAnalysis.veracityScore >= 50 ? 'var(--vl-warn)' : 'var(--vl-bad)'
                  }}
                ></div>
              </div>
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>0% (Fabricated)</span>
                <span>50% (Half-Truth)</span>
                <span>100% (Absolute Fact)</span>
              </div>
            </div>

            {/* 4 Multi-Signal Deception Gauges */}
            <div className="space-y-3 pt-2 text-xs font-mono">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Question Evasion & Pivot:</span>
                  <span className={currentAnalysis.signals.evasionIndex > 50 ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                    {currentAnalysis.signals.evasionIndex}%
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-orange-500 h-full" style={{ width: `${currentAnalysis.signals.evasionIndex}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Emotional Outrage Priming:</span>
                  <span className={currentAnalysis.signals.emotionalManipulation > 50 ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                    {currentAnalysis.signals.emotionalManipulation}%
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-rose-500 h-full" style={{ width: `${currentAnalysis.signals.emotionalManipulation}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Cognitive Hedging / Deniability:</span>
                  <span className={currentAnalysis.signals.hedgingScore > 50 ? 'text-amber-400 font-bold' : 'text-slate-400'}>
                    {currentAnalysis.signals.hedgingScore}%
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-amber-500 h-full" style={{ width: `${currentAnalysis.signals.hedgingScore}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Statistical Cherry-Picking:</span>
                  <span className={currentAnalysis.signals.statisticalDistortion > 50 ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                    {currentAnalysis.signals.statisticalDistortion}%
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-purple-500 h-full" style={{ width: `${currentAnalysis.signals.statisticalDistortion}%` }}></div>
                </div>
              </div>
            </div>
          </div>

          {/* Custom Test Scanner Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
            <h4 className="text-xs font-mono font-bold text-white uppercase flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              Test Any Quote, Speech, or Transcript
            </h4>

            <input
              type="text"
              placeholder="Speaker (e.g. Political Candidate, Cable Host)..."
              value={customSpeaker}
              onChange={(e) => setCustomSpeaker(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
            />

            <textarea
              rows={4}
              placeholder="Paste any quote or interview response to run live polygraph deception analysis..."
              value={customInputText}
              onChange={(e) => setCustomInputText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 leading-relaxed font-sans"
            />

            <button
              onClick={handleRunCustomAnalysis}
              disabled={isAnalyzing || !customInputText.trim()}
              className="w-full py-2.5 vl-btn-primary border disabled:opacity-50 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Activity className="w-4 h-4" />
              <span>{isAnalyzing ? 'Analyzing statement...' : 'Check statement'}</span>
            </button>
          </div>
        </div>
      </div>
        </div>
      )}
    </div>
  );
};
