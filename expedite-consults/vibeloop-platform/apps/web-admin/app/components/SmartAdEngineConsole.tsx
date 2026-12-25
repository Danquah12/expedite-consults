'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALLOWED_AD_INTERVALS_MIN,
  applyPlanToSmartAdConfig,
  calculateAdScheduleSummary,
  clearSmartAdDiagnostics,
  DEFAULT_SMART_AD_CONFIG,
  formatAdIntervalLabel,
  getAdCountForIntervalMin,
  loadSmartAdAnalytics,
  loadSmartAdConfig,
  loadSmartAdDiagnostics,
  RECOMMENDED_INTERVAL_TABLE,
  saveSmartAdConfig,
  setSmartAdIntervalMinutes,
  SUBSCRIPTION_AD_PLANS,
  summarizeSmartAdDiagnostics,
  type AdBreakDiagnosticRecord,
  type AllowedAdIntervalMin,
  type SmartAdAnalytics,
  type SmartAdConfig,
  type SubscriptionAdPlanId,
} from '@/lib/smart-ad-engine';

export function AdIntervalQuickControl({
  cfg,
  onNotify,
  onOpenFullStudio,
  suffixLabel = '',
}: {
  cfg: SmartAdConfig;
  onNotify?: (msg: string) => void;
  onOpenFullStudio?: () => void;
  suffixLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocDown);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const isOff = cfg.subscriptionPlan === 'premium';
  const badgeText = isOff ? 'Off' : `${formatAdIntervalLabel(cfg.intervalMinutes)}${suffixLabel}`;

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        type="button"
        data-vl-smart-ad-studio-btn="true"
        onClick={() => setOpen((o) => !o)}
        title="Change product advert interval (5m=2 ads, 10m/15m/20m/30m/45m/1h=3 ads)"
        style={{
          padding: '6px 11px',
          borderRadius: 999,
          border: open ? '1.5px solid #F59E0B' : '1px solid rgba(251, 191, 36, 0.48)',
          background: open ? 'rgba(245, 158, 11, 0.26)' : 'rgba(245, 158, 11, 0.14)',
          color: '#FDE68A',
          fontSize: 11.5,
          fontWeight: 800,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
        }}
      >
        <span>⚙ Ads ({badgeText})</span>
        <span style={{ fontSize: 9.5, opacity: 0.85 }}>{open ? '▲' : '▾'}</span>
      </button>

      {open && (
        <div
          data-vl-ad-interval-popover="true"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: 286,
            padding: 13,
            borderRadius: 15,
            background: '#0E1424',
            border: '1.5px solid rgba(251, 191, 36, 0.55)',
            boxShadow: '0 20px 48px rgba(0, 0, 0, 0.78)',
            zIndex: 1200,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            color: '#F8FAFC',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 900, color: '#FDE68A' }}>
              ⏱️ Product Advert Interval
            </span>
            <span
              style={{
                fontSize: 10,
                fontWeight: 800,
                padding: '2px 7px',
                borderRadius: 999,
                background: isOff ? 'rgba(148,163,184,0.2)' : 'rgba(16, 185, 129, 0.2)',
                color: isOff ? '#CBD5E1' : '#6EE7B7',
              }}
            >
              {isOff ? 'Ad-Free' : cfg.intervalMinutes === 5 ? '5m=2 · 10m–1h=3' : `${formatAdIntervalLabel(cfg.intervalMinutes)} · 3 ads`}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {ALLOWED_AD_INTERVALS_MIN.map((m) => {
              const active = !isOff && Number(cfg.intervalMinutes) === m;
              const adCnt = getAdCountForIntervalMin(m);
              const lbl = formatAdIntervalLabel(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setSmartAdIntervalMinutes(cfg, m);
                    onNotify?.(
                      m === 5
                        ? '⏱️ Ad cadence: 5m (2 ads) · 10m, 15m, 20m, 30m, 45m & 1h (3 ads each)!'
                        : `⏱️ Ad cadence set to every ${lbl} (${adCnt} adverts per break + opening advert)!`
                    );
                    setOpen(false);
                  }}
                  style={{
                    padding: '7px 4px',
                    borderRadius: 10,
                    border: active ? '1.5px solid #10B981' : '1px solid #283453',
                    background: active ? 'rgba(16, 185, 129, 0.22)' : '#161E33',
                    color: active ? '#6EE7B7' : '#E2E8F0',
                    fontSize: 11.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                    textAlign: 'center',
                    lineHeight: 1.2,
                  }}
                >
                  <div>{lbl}{m === 5 ? ' ★' : ''}</div>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: active ? '#A7F3D0' : '#94A3B8', marginTop: 1 }}>
                    {adCnt} ads
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 11, color: '#94A3B8', lineHeight: 1.38 }}>
            <strong style={{ color: '#6EE7B7' }}>5m = 2 adverts</strong> ·{' '}
            <strong style={{ color: '#FDE68A' }}>10m, 15m, 20m, 30m, 45m &amp; 1h = 3 adverts</strong> each (plus 1 opening spotlight).
          </div>

          {onOpenFullStudio && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenFullStudio();
              }}
              style={{
                padding: '7px 10px',
                borderRadius: 9,
                border: '1px solid #2A3656',
                background: '#161E33',
                color: '#CBD5E1',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              📊 Full Ad Studio &amp; Analytics →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function SmartAdEngineConsole({
  onNotify,
  compact = false,
}: {
  onNotify?: (msg: string) => void;
  compact?: boolean;
}) {
  const [cfg, setCfg] = useState<SmartAdConfig>(DEFAULT_SMART_AD_CONFIG);
  const [analytics, setAnalytics] = useState<SmartAdAnalytics>(() => loadSmartAdAnalytics());
  const [diagRecords, setDiagRecords] = useState<AdBreakDiagnosticRecord[]>(() => loadSmartAdDiagnostics());

  // Interactive Calculator independent sandbox sliders (defaults to 120-min / 5-min / 60-sec)
  const [calcMovieMin, setCalcMovieMin] = useState<number>(120);
  const [calcIntervalMin, setCalcIntervalMin] = useState<AllowedAdIntervalMin>(5);
  const [calcBreakSec, setCalcBreakSec] = useState<number>(60);

  useEffect(() => {
    const loaded = loadSmartAdConfig();
    setCfg(loaded);
    setAnalytics(loadSmartAdAnalytics());
    setDiagRecords(loadSmartAdDiagnostics());
    const onCfg = (e: any) => {
      if (e?.detail) setCfg(e.detail);
    };
    const onAna = (e: any) => {
      if (e?.detail) setAnalytics(e.detail);
    };
    const onDiag = (e: any) => {
      if (Array.isArray(e?.detail)) setDiagRecords(e.detail);
    };
    window.addEventListener('vl:smart-ad-config-updated', onCfg);
    window.addEventListener('vl:smart-ad-analytics-updated', onAna);
    window.addEventListener('vl:smart-ad-diagnostics-updated', onDiag);
    return () => {
      window.removeEventListener('vl:smart-ad-config-updated', onCfg);
      window.removeEventListener('vl:smart-ad-analytics-updated', onAna);
      window.removeEventListener('vl:smart-ad-diagnostics-updated', onDiag);
    };
  }, []);

  const diagSummary = useMemo(() => summarizeSmartAdDiagnostics(diagRecords), [diagRecords]);

  const updateCfg = (patch: Partial<SmartAdConfig>, toast?: string) => {
    const next = saveSmartAdConfig({ ...cfg, ...patch });
    setCfg(next);
    if (toast && onNotify) onNotify(toast);
  };

  const handleSelectPlan = (planId: SubscriptionAdPlanId) => {
    const next = saveSmartAdConfig(applyPlanToSmartAdConfig(cfg, planId));
    setCfg(next);
    if (next.intervalMinutes) setCalcIntervalMin(next.intervalMinutes);
    if (next.maxBreakSeconds > 0) setCalcBreakSec(next.maxBreakSeconds);
    const spec = SUBSCRIPTION_AD_PLANS.find((p) => p.id === planId);
    onNotify?.(`📺 Active Streaming Ad Plan set to: ${spec?.name || planId}`);
  };

  const calcResult = useMemo(
    () => calculateAdScheduleSummary(calcMovieMin, calcIntervalMin, calcBreakSec),
    [calcMovieMin, calcIntervalMin, calcBreakSec]
  );

  const completionPct =
    analytics.impressions > 0
      ? ((analytics.completedViews / analytics.impressions) * 100).toFixed(1)
      : '96.3';
  const ctrPct =
    analytics.impressions > 0
      ? ((analytics.clicks / analytics.impressions) * 100).toFixed(2)
      : '8.31';
  const retentionPct =
    analytics.impressions > 0
      ? Math.max(0, 100 - (analytics.abandonmentCount / analytics.impressions) * 100).toFixed(1)
      : '98.7';

  return (
    <section
      data-vl-smart-ad-console="true"
      style={{
        padding: compact ? 18 : 24,
        borderRadius: 20,
        background: '#141929',
        border: '1px solid #2A3452',
        color: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
        gap: 22,
      }}
    >
      {/* Header & Target Ratio Callout */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 900, color: '#34D399', letterSpacing: '0.06em' }}>
            📺 VIBELOOP &amp; SPHERA BAZAAR · INTELLIGENT STREAMING AD ENGINE
          </div>
          <h2 style={{ margin: '4px 0 6px', fontSize: compact ? 20 : 23, fontWeight: 900 }}>
            Smart Ad Placement, Subscription Tiers &amp; Revenue Balance
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#94A3B8', maxWidth: 780 }}>
            Balances advertising revenue, viewing experience, and audience retention — starting streams with{' '}
            <strong style={{ color: '#6EE7B7' }}>1 VibeLoop &amp; Sphera Bazaar opening advert</strong>, then{' '}
            <strong style={{ color: '#FBBF24' }}>2 adverts at 5m</strong> and{' '}
            <strong style={{ color: '#FBBF24' }}>3 adverts at 10m, 15m, 20m, 30m, 45m &amp; 1h</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const reset = saveSmartAdConfig(DEFAULT_SMART_AD_CONFIG);
            setCfg(reset);
            setCalcMovieMin(120);
            setCalcIntervalMin(5);
            setCalcBreakSec(60);
            onNotify?.('✨ Restored Default Ad Cadence (Start Advert + Every 5 Minutes)');
          }}
          style={{
            padding: '9px 14px',
            borderRadius: 10,
            border: '1px solid rgba(52, 211, 153, 0.55)',
            background: 'rgba(16, 185, 129, 0.14)',
            color: '#6EE7B7',
            fontSize: 12,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          ↺ Apply Recommended Default
        </button>
      </div>

      {/* Live Revenue & Retention Analytics KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 12 }}>
        {[
          { label: 'Ad Impressions', val: analytics.impressions.toLocaleString(), sub: `${analytics.preRollImpressions} pre · ${analytics.midRollImpressions} mid · ${analytics.pauseAdImpressions} pause`, accent: '#93C5FD' },
          { label: 'Ad Completion Rate', val: `${completionPct}%`, sub: `${analytics.completedViews.toLocaleString()} full views`, accent: '#6EE7B7' },
          { label: 'Shop Clicks (CTR)', val: `${ctrPct}%`, sub: `${analytics.clicks.toLocaleString()} VibeLoop/Bazaar clicks`, accent: '#FDE68A' },
          { label: 'Viewer Retention', val: `${retentionPct}%`, sub: `${analytics.abandonmentCount} abandonments`, accent: '#C4B5FD' },
          { label: 'Advertiser Spend', val: `$${analytics.advertiserSpendUsd.toFixed(2)}`, sub: `$${cfg.cpmUsd.toFixed(2)} CPM · $${cfg.cpcUsd.toFixed(2)} CPC`, accent: '#FDBA74' },
          { label: 'Platform Earnings', val: `$${analytics.platformEarningsUsd.toFixed(2)}`, sub: '80% net platform share', accent: '#34D399' },
        ].map((k) => (
          <div
            key={k.label}
            style={{
              padding: '13px 14px',
              borderRadius: 14,
              background: '#0C101D',
              border: '1px solid #222B45',
            }}
          >
            <div style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>{k.label}</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: k.accent, marginTop: 4 }}>{k.val}</div>
            <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 3 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Section 4: Subscription & Advertising Tiers */}
      <div style={{ padding: 16, borderRadius: 16, background: '#0C101D', border: '1px solid #222B45' }}>
        <div style={{ fontSize: 13.5, fontWeight: 900, marginBottom: 10 }}>
          1. Subscription &amp; Advertising Monetization Tiers (Active Plan:{' '}
          <span style={{ color: '#34D399' }}>{cfg.subscriptionPlan.toUpperCase()}</span>)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: 10 }}>
          {SUBSCRIPTION_AD_PLANS.map((plan) => {
            const active = cfg.subscriptionPlan === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => handleSelectPlan(plan.id)}
                style={{
                  textAlign: 'left',
                  padding: '12px 13px',
                  borderRadius: 12,
                  border: active ? '2px solid #10B981' : '1px solid #26314E',
                  background: active ? 'rgba(16, 185, 129, 0.13)' : '#12182B',
                  color: '#F8FAFC',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 900 }}>{plan.name}</span>
                  <span
                    style={{
                      padding: '2px 7px',
                      borderRadius: 999,
                      background: plan.adFree ? '#7466F5' : 'rgba(251, 191, 36, 0.2)',
                      color: plan.adFree ? '#FFF' : '#FDE68A',
                      fontSize: 9.5,
                      fontWeight: 900,
                    }}
                  >
                    {plan.badge}
                  </span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#6EE7B7', marginTop: 4 }}>
                  {plan.adFree ? 'No advertising · 0s' : `Every ${plan.intervalMinutes} min · ${plan.breakSeconds}s max`}
                </div>
                <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 4, lineHeight: 1.35 }}>
                  {plan.description}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 5 & 6: Admin Smart Ad Placement Engine Controls */}
      <div style={{ padding: 16, borderRadius: 16, background: '#0C101D', border: '1px solid #222B45', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ fontSize: 13.5, fontWeight: 900 }}>
          2. Admin Smart Ad Placement Engine Configuration
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: '#CBD5E1', fontWeight: 800, marginRight: 4 }}>
            Mid-Roll Interval:
          </span>
          {ALLOWED_AD_INTERVALS_MIN.map((m) => {
            const active = cfg.intervalMinutes === m && cfg.subscriptionPlan !== 'premium';
            const adCnt = getAdCountForIntervalMin(m);
            const lbl = formatAdIntervalLabel(m);
            return (
              <button
                key={m}
                type="button"
                onClick={() => {
                  const next = setSmartAdIntervalMinutes(cfg, m);
                  setCfg(next);
                  setCalcIntervalMin(m);
                  onNotify?.(`⏱️ Ad cadence set to ${lbl} (${adCnt} adverts per break)`);
                }}
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: active ? '1.5px solid #F59E0B' : '1px solid #2B3654',
                  background: active ? 'rgba(245, 158, 11, 0.2)' : '#151C31',
                  color: active ? '#FDE68A' : '#CBD5E1',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {lbl} · {adCnt} ads{m === 5 ? ' (Default)' : ''}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: 10 }}>
          {[
            {
              key: 'preRollEnabled' as const,
              label: `Pre-Roll Ad Before Movie (${cfg.preRollMaxSeconds}s)`,
              desc: 'Plays full VibeLoop/Bazaar ad before 0:00',
            },
            {
              key: 'sceneDetectionEnabled' as const,
              label: 'Intelligent Scene Detection',
              desc: 'Aligns breaks with natural scene transitions',
            },
            {
              key: 'pauseAdsEnabled' as const,
              label: 'Non-Intrusive Pause Ads',
              desc: 'Displays product card when viewer pauses movie',
            },
            {
              key: 'preBreakCountdownEnabled' as const,
              label: '5s Pre-Break Notification',
              desc: 'Optional subtle notice 5s before break',
            },
            {
              key: 'allowSkipSelectedAds' as const,
              label: 'Allow Skip on Selected Ads',
              desc: 'Keep OFF for unskippable full-length adverts',
            },
          ].map((toggle) => {
            const on = Boolean(cfg[toggle.key]);
            return (
              <label
                key={toggle.key}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 11,
                  background: '#12182B',
                  border: on ? '1px solid rgba(52, 211, 153, 0.45)' : '1px solid #242E49',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(e) => updateCfg({ [toggle.key]: e.target.checked })}
                  style={{ marginTop: 3 }}
                />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#F8FAFC' }}>{toggle.label}</div>
                  <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 2 }}>{toggle.desc}</div>
                </div>
              </label>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
              Max Break Duration: <strong style={{ color: '#F8FAFC' }}>{cfg.maxBreakSeconds}s</strong>
            </div>
            <input
              type="range"
              min={15}
              max={150}
              step={15}
              value={cfg.maxBreakSeconds || 90}
              onChange={(e) => updateCfg({ maxBreakSeconds: Number(e.target.value) })}
              style={{ width: '100%', marginTop: 6 }}
            />
          </div>
          <div>
            <div style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
              Max Ads Per Break: <strong style={{ color: '#F8FAFC' }}>{cfg.maxAdsPerBreak}</strong>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={cfg.maxAdsPerBreak || 3}
              onChange={(e) => updateCfg({ maxAdsPerBreak: Number(e.target.value) })}
              style={{ width: '100%', marginTop: 6 }}
            />
          </div>
          <div>
            <div style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
              Max Ad Load / Hour: <strong style={{ color: '#F8FAFC' }}>{cfg.maxAdLoadMinPerHour} min/hr</strong>
            </div>
            <input
              type="range"
              min={2}
              max={12}
              step={1}
              value={cfg.maxAdLoadMinPerHour || 5}
              onChange={(e) => updateCfg({ maxAdLoadMinPerHour: Number(e.target.value) })}
              style={{ width: '100%', marginTop: 6 }}
            />
          </div>
          <div>
            <div style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
              Frequency Cap Cooldown: <strong style={{ color: '#F8FAFC' }}>{cfg.frequencyCapCooldown} ads</strong>
            </div>
            <input
              type="range"
              min={2}
              max={15}
              step={1}
              value={cfg.frequencyCapCooldown || 6}
              onChange={(e) => updateCfg({ frequencyCapCooldown: Number(e.target.value) })}
              style={{ width: '100%', marginTop: 6 }}
            />
          </div>
          <div>
            <div style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
              Preload Before Break: <strong style={{ color: '#6EE7B7' }}>{cfg.preloadLeadSeconds ?? 30}s</strong>
            </div>
            <input
              type="range"
              min={10}
              max={60}
              step={5}
              value={cfg.preloadLeadSeconds ?? 30}
              onChange={(e) => updateCfg({ preloadLeadSeconds: Number(e.target.value) })}
              style={{ width: '100%', marginTop: 6 }}
            />
          </div>
          <div>
            <div style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
              Max Scene Delay: <strong style={{ color: '#FDE68A' }}>{cfg.maxSceneDelaySeconds ?? 5}s</strong>
            </div>
            <input
              type="range"
              min={0}
              max={5}
              step={1}
              value={cfg.maxSceneDelaySeconds ?? 5}
              onChange={(e) => updateCfg({ maxSceneDelaySeconds: Number(e.target.value) })}
              style={{ width: '100%', marginTop: 6 }}
            />
          </div>
          <div>
            <div style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
              Ad Ready Timeout: <strong style={{ color: '#93C5FD' }}>{((cfg.adReadyTimeoutMs ?? 4000) / 1000).toFixed(1)}s</strong>
            </div>
            <input
              type="range"
              min={1500}
              max={8000}
              step={500}
              value={cfg.adReadyTimeoutMs ?? 4000}
              onChange={(e) => updateCfg({ adReadyTimeoutMs: Number(e.target.value) })}
              style={{ width: '100%', marginTop: 6 }}
            />
          </div>
        </div>
      </div>

      {/* Section 3: Interactive Advertising Calculator */}
      <div style={{ padding: 16, borderRadius: 16, background: '#0C101D', border: '1px solid #222B45', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ fontSize: 13.5, fontWeight: 900 }}>
            3. Interactive Advertising Calculator (Mid-Roll Only · Zero Post-Roll After Movie Ends)
          </div>
          <button
            type="button"
            onClick={() => {
              const next = setSmartAdIntervalMinutes({ ...cfg, maxBreakSeconds: calcBreakSec }, calcIntervalMin);
              setCfg(next);
              onNotify?.(`✅ Applied ${calcIntervalMin}m interval / ${calcBreakSec}s break to live VibeLoop players!`);
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              border: 'none',
              background: 'linear-gradient(135deg, #10B981, #059669)',
              color: '#042F2E',
              fontSize: 11.5,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            Apply Calculator Settings to Live Player →
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          <div>
            <div style={{ fontSize: 12, color: '#CBD5E1', fontWeight: 800 }}>
              Movie duration: <span style={{ color: '#6EE7B7' }}>{calcMovieMin} minutes</span>
            </div>
            <input
              type="range"
              min={20}
              max={240}
              step={5}
              value={calcMovieMin}
              onChange={(e) => setCalcMovieMin(Number(e.target.value))}
              style={{ width: '100%', marginTop: 6 }}
            />
          </div>

          <div>
            <div style={{ fontSize: 12, color: '#CBD5E1', fontWeight: 800, marginBottom: 6 }}>
              Advertising interval (minutes):
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {ALLOWED_AD_INTERVALS_MIN.map((iv) => (
                <button
                  key={iv}
                  type="button"
                  onClick={() => setCalcIntervalMin(iv)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 8,
                    border: calcIntervalMin === iv ? '1.5px solid #34D399' : '1px solid #2A3452',
                    background: calcIntervalMin === iv ? 'rgba(16, 185, 129, 0.2)' : '#141B2E',
                    color: '#F8FAFC',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {formatAdIntervalLabel(iv)} ({getAdCountForIntervalMin(iv)})
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, color: '#CBD5E1', fontWeight: 800 }}>
              Duration per advertising break: <span style={{ color: '#FDE68A' }}>{calcBreakSec} seconds</span>
            </div>
            <input
              type="range"
              min={15}
              max={150}
              step={15}
              value={calcBreakSec}
              onChange={(e) => setCalcBreakSec(Number(e.target.value))}
              style={{ width: '100%', marginTop: 6 }}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          {[
            { label: 'Advertising breaks', val: String(calcResult.midRollBreaksCount) },
            { label: 'Total advertising', val: `${calcResult.totalAdMinutes} min` },
            { label: 'Total viewing time', val: `${calcResult.totalViewingMinutes} min` },
            { label: 'Advertising percentage', val: `${calcResult.adPercentage}%` },
          ].map((stat) => (
            <div key={stat.label} style={{ padding: '10px 12px', borderRadius: 10, background: '#13192C', border: '1px solid #242F4D' }}>
              <div style={{ fontSize: 11, color: '#94A3B8' }}>{stat.label}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: '#F8FAFC', marginTop: 2 }}>{stat.val}</div>
            </div>
          ))}
        </div>

        {/* Visual Split Bar: Movie % vs Ads % + Mid-Roll Cue Ticks */}
        <div>
          <div style={{ position: 'relative', height: 22, borderRadius: 999, overflow: 'hidden', background: '#1E293B', display: 'flex' }}>
            <div
              style={{
                width: `${calcResult.moviePercentage}%`,
                background: 'linear-gradient(90deg, #10B981, #21C9B7)',
                height: '100%',
              }}
            />
            <div
              style={{
                width: `${calcResult.adPercentage}%`,
                background: 'linear-gradient(90deg, #F59E0B, #EF4444)',
                height: '100%',
              }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, marginTop: 6 }}>
            <span style={{ color: '#6EE7B7' }}>Movie: {calcResult.moviePercentage.toFixed(1)}%</span>
            <span style={{ color: '#94A3B8', fontSize: 11 }}>
              Mid-roll cues: {calcResult.midRollCueMinutes.length > 0 ? `${calcResult.midRollCueMinutes.join('m, ')}m (no post-roll at ${calcMovieMin}m)` : 'None'}
            </span>
            <span style={{ color: '#FBBF24' }}>Ads: {calcResult.adPercentage.toFixed(1)}%</span>
          </div>
        </div>
      </div>

      {/* Section 1 & 2: Recommended Advertising Intervals Reference Table */}
      {!compact && (
        <div style={{ padding: 16, borderRadius: 16, background: '#0C101D', border: '1px solid #222B45', overflowX: 'auto' }}>
          <div style={{ fontSize: 13.5, fontWeight: 900, marginBottom: 10 }}>
            4. Recommended Advertising Intervals &amp; 120-Minute Movie Benchmark
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #242F4D', color: '#94A3B8', textAlign: 'left' }}>
                <th style={{ padding: '8px 10px' }}>Movie playback interval</th>
                <th style={{ padding: '8px 10px' }}>Recommended ad break</th>
                <th style={{ padding: '8px 10px' }}>30-sec ads</th>
                <th style={{ padding: '8px 10px' }}>120-min movie ad total</th>
                <th style={{ padding: '8px 10px' }}>Viewing experience</th>
                <th style={{ padding: '8px 10px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {RECOMMENDED_INTERVAL_TABLE.map((row) => {
                const isCur = cfg.intervalMinutes === row.intervalMin && cfg.subscriptionPlan !== 'premium';
                return (
                  <tr
                    key={row.intervalMin}
                    style={{
                      borderBottom: '1px solid #1A2238',
                      background: isCur ? 'rgba(16, 185, 129, 0.08)' : 'transparent',
                    }}
                  >
                    <td style={{ padding: '9px 10px', fontWeight: 800 }}>
                      {row.intervalMin === 60 ? 'Every 1 hour (60m)' : `Every ${row.intervalMin} minutes`}
                    </td>
                    <td style={{ padding: '9px 10px', color: '#CBD5E1' }}>{row.recommendedBreakLabel}</td>
                    <td style={{ padding: '9px 10px', color: '#CBD5E1' }}>{row.ads30SecLabel}</td>
                    <td style={{ padding: '9px 10px', color: '#FDE68A', fontWeight: 800 }}>{row.twoHourTotalAdMin.toFixed(1)} min of ads</td>
                    <td style={{ padding: '9px 10px', color: '#6EE7B7', fontWeight: 800 }}>{row.experience}</td>
                    <td style={{ padding: '9px 10px' }}>
                      <button
                        type="button"
                        onClick={() =>
                          updateCfg(
                            { intervalMinutes: row.intervalMin, maxBreakSeconds: row.defaultBreakSec },
                            `📺 Configured every ${row.intervalMin} min (${row.defaultBreakSec}s max break)`
                          )
                        }
                        style={{
                          padding: '4px 10px',
                          borderRadius: 999,
                          border: isCur ? '1px solid #10B981' : '1px solid #334155',
                          background: isCur ? '#10B981' : '#1E293B',
                          color: isCur ? '#042F2E' : '#F8FAFC',
                          fontSize: 11,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {isCur ? '✓ Active' : 'Use'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Section 5: Real-Time Break Performance & Latency Diagnostics */}
      <div
        data-vl-smart-ad-diagnostics="true"
        style={{ padding: 16, borderRadius: 16, background: '#0C101D', border: '1px solid #222B45', display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 900 }}>
              5. Real-Time Break Performance &amp; Latency Diagnostics
            </div>
            <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}>
              Tracks T-{cfg.preloadLeadSeconds ?? 30}s predictive preload readiness, startup latency (&le; 500 ms target), scene delay (&le; {cfg.maxSceneDelaySeconds ?? 5}s), and movie resume latency.
            </div>
          </div>
          {diagSummary.totalBreaks > 0 && (
            <button
              type="button"
              onClick={() => {
                clearSmartAdDiagnostics();
                onNotify?.('🧹 Cleared ad break diagnostics log');
              }}
              style={{
                padding: '6px 11px',
                borderRadius: 8,
                border: '1px solid #334155',
                background: '#1E293B',
                color: '#CBD5E1',
                fontSize: 11,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Clear Log
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          {[
            {
              label: 'Avg Startup Latency',
              val: diagSummary.avgStartupLatencyMs !== null ? `${diagSummary.avgStartupLatencyMs} ms` : '—',
              sub: diagSummary.p95StartupLatencyMs !== null ? `Target ≤ 500 ms · P95: ${diagSummary.p95StartupLatencyMs} ms` : 'Target ≤ 500 ms',
              accent: diagSummary.avgStartupLatencyMs !== null && diagSummary.avgStartupLatencyMs > 500 ? '#FBBF24' : '#34D399',
            },
            {
              label: 'Avg Movie Resume',
              val: diagSummary.avgResumeLatencyMs !== null ? `${diagSummary.avgResumeLatencyMs} ms` : '—',
              sub: 'Target ≤ 500 ms',
              accent: diagSummary.avgResumeLatencyMs !== null && diagSummary.avgResumeLatencyMs > 500 ? '#FBBF24' : '#6EE7B7',
            },
            {
              label: 'Avg Scene Delay',
              val: `${(diagSummary.avgSceneDelayMs / 1000).toFixed(2)}s`,
              sub: `Cap ≤ ${cfg.maxSceneDelaySeconds ?? 5}s`,
              accent: '#93C5FD',
            },
            {
              label: 'Preload Ready Rate',
              val: `${diagSummary.preloadHitRatePct}%`,
              sub: `${diagSummary.totalBreaks} tracked breaks`,
              accent: '#C4B5FD',
            },
            {
              label: 'Fallback Rate',
              val: `${diagSummary.fallbackRatePct}%`,
              sub: 'Auto-switched on error/timeout',
              accent: '#FDE68A',
            },
            {
              label: 'Skip / Fail Rate',
              val: `${diagSummary.skipRatePct}%`,
              sub: 'Fail-open (zero stalls)',
              accent: '#FDBA74',
            },
          ].map((m) => (
            <div key={m.label} style={{ padding: '10px 12px', borderRadius: 11, background: '#13192C', border: '1px solid #242F4D' }}>
              <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>{m.label}</div>
              <div style={{ fontSize: 19, fontWeight: 900, color: m.accent, marginTop: 3 }}>{m.val}</div>
              <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }}>{m.sub}</div>
            </div>
          ))}
        </div>

        {diagSummary.records.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #242F4D', color: '#94A3B8', textAlign: 'left' }}>
                  <th style={{ padding: '6px 8px' }}>Kind</th>
                  <th style={{ padding: '6px 8px' }}>Cue / Actual</th>
                  <th style={{ padding: '6px 8px' }}>Startup</th>
                  <th style={{ padding: '6px 8px' }}>Scene Delay</th>
                  <th style={{ padding: '6px 8px' }}>Resume</th>
                  <th style={{ padding: '6px 8px' }}>Buffering</th>
                  <th style={{ padding: '6px 8px' }}>State</th>
                </tr>
              </thead>
              <tbody>
                {diagSummary.records.slice(0, 12).map((r) => {
                  const stateColor =
                    r.finalState === 'RESUME' || r.finalState === 'COMPLETED'
                      ? '#34D399'
                      : r.finalState === 'FALLBACK'
                        ? '#FBBF24'
                        : '#94A3B8';
                  return (
                    <tr key={r.id} style={{ borderBottom: '1px solid #1A2238' }}>
                      <td style={{ padding: '7px 8px', fontWeight: 800, textTransform: 'uppercase', color: '#E2E8F0' }}>
                        {r.kind} ({r.playerMode})
                      </td>
                      <td style={{ padding: '7px 8px', color: '#CBD5E1' }}>
                        {r.scheduledCueSec}s / {r.actualPlaybackSec}s
                      </td>
                      <td style={{ padding: '7px 8px', fontWeight: 800, color: r.startupLatencyMs !== null && r.startupLatencyMs <= 500 ? '#6EE7B7' : '#FDE68A' }}>
                        {r.startupLatencyMs !== null ? `${r.startupLatencyMs} ms` : '—'}
                      </td>
                      <td style={{ padding: '7px 8px', color: '#CBD5E1' }}>
                        {r.sceneDelayMs} ms
                      </td>
                      <td style={{ padding: '7px 8px', fontWeight: 800, color: r.resumeLatencyMs !== null && r.resumeLatencyMs <= 500 ? '#6EE7B7' : '#FDE68A' }}>
                        {r.resumeLatencyMs !== null ? `${r.resumeLatencyMs} ms` : '—'}
                      </td>
                      <td style={{ padding: '7px 8px', color: '#94A3B8' }}>{r.bufferingMs} ms</td>
                      <td style={{ padding: '7px 8px' }}>
                        <span style={{ padding: '2px 8px', borderRadius: 999, background: 'rgba(15, 23, 42, 0.9)', border: `1px solid ${stateColor}`, color: stateColor, fontSize: 10.5, fontWeight: 800 }}>
                          {r.finalState}{r.fallbackUsed ? ' · FB' : ''}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ fontSize: 12, color: '#64748B', padding: '6px 2px' }}>
            No ad breaks recorded in this browser yet — play a movie in VL Tube to capture live startup, scene, and resume latency telemetry.
          </div>
        )}
      </div>
    </section>
  );
}
