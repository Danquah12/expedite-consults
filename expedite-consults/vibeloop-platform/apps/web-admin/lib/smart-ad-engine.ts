// VibeLoop Smart Ad Placement, Monetization, Subscription Tiers, Scene Detection & Analytics Engine

export type SubscriptionAdPlanId =
  | 'recommended_default'
  | 'free'
  | 'basic'
  | 'standard'
  | 'plus'
  | 'premium';

export type AllowedAdIntervalMin = 5 | 10 | 15 | 20 | 25 | 30;

export type AdBreakState =
  | 'IDLE'
  | 'SCHEDULED'
  | 'FETCHING'
  | 'PRELOADING'
  | 'READY'
  | 'PLAYING'
  | 'COMPLETED'
  | 'RESUME'
  | 'FAILED'
  | 'TIMEOUT'
  | 'SKIPPED'
  | 'FALLBACK';

export type SceneTransitionResult = 'cut' | 'none' | 'cors_unsupported';

export interface AdBreakDiagnosticRecord {
  id: string;
  videoId: string;
  kind: 'preroll' | 'midroll';
  playerMode: 'native' | 'embed';
  scheduledCueSec: number;
  actualPlaybackSec: number;
  requestTimestamp: string;
  preloadStartTimestamp: string | null;
  preloadReadyTimestamp: string | null;
  adStartTimestamp: string | null;
  readinessStatus: 'ready' | 'fallback' | 'timeout' | 'skipped' | 'failed';
  startupLatencyMs: number | null;
  sceneDelayMs: number;
  bufferingMs: number;
  resumeLatencyMs: number | null;
  fallbackUsed: boolean;
  finalState: AdBreakState;
  spotCount: number;
  totalAdSec: number;
  reason?: string;
}

export interface AdDiagnosticsSummary {
  totalBreaks: number;
  completedBreaks: number;
  avgStartupLatencyMs: number | null;
  p95StartupLatencyMs: number | null;
  avgResumeLatencyMs: number | null;
  avgSceneDelayMs: number;
  preloadHitRatePct: number;
  fallbackRatePct: number;
  skipRatePct: number;
  records: AdBreakDiagnosticRecord[];
}

export interface SmartAdConfig {
  subscriptionPlan: SubscriptionAdPlanId;
  preRollEnabled: boolean;
  preRollMaxSeconds: number; // default 30s (15–30s before movie starts)
  intervalMinutes: AllowedAdIntervalMin; // default 20m (admin configurable: 5, 10, 15, 20, 25, 30)
  maxBreakSeconds: number; // default 90s
  maxAdsPerBreak: number; // default 3
  sceneDetectionEnabled: boolean; // default true
  maxAdLoadMinPerHour: number; // default 5 min/hr
  pauseAdsEnabled: boolean; // default true (non-intrusive pause ad when user pauses movie)
  preBreakCountdownEnabled: boolean; // optional 5s notification before break (false = completely invisible)
  allowSkipSelectedAds: boolean; // default false (viewers cannot override adverts unless admin enables)
  frequencyCapCooldown: number; // default 6 unique ads before repeating
  cpmUsd: number; // default $24.00 CPM
  cpcUsd: number; // default $0.85 CPC
  preloadLeadSeconds: number; // default 30s predictive preload before scheduled break
  maxSceneDelaySeconds: number; // default 5s cap on scene transition wait
  adReadyTimeoutMs: number; // default 4000ms provider/buffer ready timeout
  seekCatchUpCooldownSec: number; // default 180s cooldown before a catch-up mid-roll after forward seek
}

export interface SubscriptionPlanSpec {
  id: SubscriptionAdPlanId;
  name: string;
  badge: string;
  priceLabel: string;
  intervalMinutes: AllowedAdIntervalMin | 0;
  breakSeconds: number;
  preRollSeconds: number;
  maxAdsPerBreak: number;
  adFree: boolean;
  description: string;
}

export const SUBSCRIPTION_AD_PLANS: SubscriptionPlanSpec[] = [
  {
    id: 'recommended_default',
    name: 'Recommended Default (Start Advert + Every 5m on YouTube · 1-2-3 Cinema)',
    badge: 'DEFAULT',
    priceLabel: '$0 / Free Stream',
    intervalMinutes: 5,
    breakSeconds: 60,
    preRollSeconds: 30,
    maxAdsPerBreak: 3,
    adFree: false,
    description: 'Always starts with 1 VibeLoop & Bazaar product spotlight · Every 5 minutes during YouTube streams',
  },
  {
    id: 'free',
    name: 'Free Tier',
    badge: 'FREE',
    priceLabel: '$0 / mo',
    intervalMinutes: 5,
    breakSeconds: 60,
    preRollSeconds: 30,
    maxAdsPerBreak: 3,
    adFree: false,
    description: 'Starts with 1 product spotlight · Every 5 minutes during YouTube streams',
  },
  {
    id: 'basic',
    name: 'Basic Plan',
    badge: 'BASIC',
    priceLabel: '$3.99 / mo',
    intervalMinutes: 15,
    breakSeconds: 60,
    preRollSeconds: 45,
    maxAdsPerBreak: 3,
    adFree: false,
    description: 'Every 15 minutes · 3 platform products per break · Balanced viewing',
  },
  {
    id: 'standard',
    name: 'Standard Plan',
    badge: 'STANDARD',
    priceLabel: '$6.99 / mo',
    intervalMinutes: 20,
    breakSeconds: 60,
    preRollSeconds: 45,
    maxAdsPerBreak: 3,
    adFree: false,
    description: 'Every 20 minutes · 3 platform products per break · Very good experience',
  },
  {
    id: 'plus',
    name: 'Plus Plan',
    badge: 'PLUS',
    priceLabel: '$9.99 / mo',
    intervalMinutes: 25,
    breakSeconds: 45,
    preRollSeconds: 0,
    maxAdsPerBreak: 3,
    adFree: false,
    description: 'Every 25 minutes · 3 quick product spots · Zero pre-roll',
  },
  {
    id: 'premium',
    name: 'Premium Ad-Free',
    badge: 'AD-FREE',
    priceLabel: '$14.99 / mo',
    intervalMinutes: 0,
    breakSeconds: 0,
    preRollSeconds: 0,
    maxAdsPerBreak: 0,
    adFree: true,
    description: 'Zero pre-roll, zero mid-roll, zero pause ads — 100% uninterrupted cinema',
  },
];

export interface RecommendedIntervalRow {
  intervalMin: AllowedAdIntervalMin;
  recommendedBreakLabel: string;
  ads30SecLabel: string;
  experience: string;
  defaultBreakSec: number;
  twoHourTotalAdMin: number;
}

export const RECOMMENDED_INTERVAL_TABLE: RecommendedIntervalRow[] = [
  {
    intervalMin: 5,
    recommendedBreakLabel: '15–30 seconds',
    ads30SecLabel: '1',
    experience: 'Very frequent',
    defaultBreakSec: 30,
    twoHourTotalAdMin: 11.5,
  },
  {
    intervalMin: 10,
    recommendedBreakLabel: '30–60 seconds',
    ads30SecLabel: '1–2',
    experience: 'Moderate',
    defaultBreakSec: 60,
    twoHourTotalAdMin: 11.0,
  },
  {
    intervalMin: 15,
    recommendedBreakLabel: '60–90 seconds',
    ads30SecLabel: '2–3',
    experience: 'Balanced',
    defaultBreakSec: 90,
    twoHourTotalAdMin: 10.5,
  },
  {
    intervalMin: 20,
    recommendedBreakLabel: '60–120 seconds',
    ads30SecLabel: '2–4',
    experience: 'Very good',
    defaultBreakSec: 90,
    twoHourTotalAdMin: 7.5,
  },
  {
    intervalMin: 25,
    recommendedBreakLabel: '90–120 seconds',
    ads30SecLabel: '3–4',
    experience: 'Excellent',
    defaultBreakSec: 120,
    twoHourTotalAdMin: 8.0,
  },
  {
    intervalMin: 30,
    recommendedBreakLabel: '120–150 seconds',
    ads30SecLabel: '4–5',
    experience: 'Minimal interruptions',
    defaultBreakSec: 135,
    twoHourTotalAdMin: 6.75,
  },
];

export const DEFAULT_SMART_AD_CONFIG: SmartAdConfig = {
  subscriptionPlan: 'recommended_default',
  preRollEnabled: true,
  preRollMaxSeconds: 30,
  intervalMinutes: 5,
  maxBreakSeconds: 60,
  maxAdsPerBreak: 3,
  sceneDetectionEnabled: true,
  maxAdLoadMinPerHour: 12,
  pauseAdsEnabled: true,
  preBreakCountdownEnabled: false,
  allowSkipSelectedAds: false,
  frequencyCapCooldown: 8,
  cpmUsd: 24.0,
  cpcUsd: 0.85,
  preloadLeadSeconds: 30,
  maxSceneDelaySeconds: 5,
  adReadyTimeoutMs: 4000,
  seekCatchUpCooldownSec: 15,
};

export interface SmartAdAnalytics {
  impressions: number;
  preRollImpressions: number;
  midRollImpressions: number;
  pauseAdImpressions: number;
  completedViews: number;
  clicks: number;
  skippedCount: number;
  abandonmentCount: number;
  totalAdSecondsServed: number;
  advertiserSpendUsd: number;
  platformEarningsUsd: number;
  updatedAt: string;
}

const CONFIG_STORAGE_KEY = 'vl_smart_ad_config_v6';
const ANALYTICS_STORAGE_KEY = 'vl_smart_ad_analytics_v1';
const FREQ_HISTORY_KEY = 'vl_smart_ad_freq_history_v1';
const DIAGNOSTICS_STORAGE_KEY = 'vl_smart_ad_diagnostics_v1';

export function loadSmartAdConfig(): SmartAdConfig {
  if (typeof window === 'undefined') return DEFAULT_SMART_AD_CONFIG;
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_SMART_AD_CONFIG;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SMART_AD_CONFIG, ...parsed };
  } catch {
    return DEFAULT_SMART_AD_CONFIG;
  }
}

export function saveSmartAdConfig(next: SmartAdConfig): SmartAdConfig {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('vl:smart-ad-config-updated', { detail: next }));
    } catch {}
  }
  return next;
}

export const ALLOWED_AD_INTERVALS_MIN: AllowedAdIntervalMin[] = [5, 10, 15, 20, 25, 30];

export function setSmartAdIntervalMinutes(
  current: SmartAdConfig,
  minutes: AllowedAdIntervalMin
): SmartAdConfig {
  const safeMin: AllowedAdIntervalMin = ALLOWED_AD_INTERVALS_MIN.includes(minutes) ? minutes : 5;
  return saveSmartAdConfig({
    ...current,
    subscriptionPlan: safeMin === 5 ? 'recommended_default' : 'standard',
    preRollEnabled: true,
    preRollMaxSeconds: Math.max(30, current.preRollMaxSeconds || 30),
    intervalMinutes: safeMin,
    maxBreakSeconds: Math.max(60, current.maxBreakSeconds || 60),
    maxAdsPerBreak: Math.max(1, current.maxAdsPerBreak || 3),
    pauseAdsEnabled: true,
  });
}

export function applyPlanToSmartAdConfig(
  current: SmartAdConfig,
  planId: SubscriptionAdPlanId
): SmartAdConfig {
  const spec = SUBSCRIPTION_AD_PLANS.find((p) => p.id === planId) || SUBSCRIPTION_AD_PLANS[0];
  if (spec.adFree) {
    return {
      ...current,
      subscriptionPlan: 'premium',
      preRollEnabled: false,
      pauseAdsEnabled: false,
      maxBreakSeconds: 0,
      maxAdsPerBreak: 0,
      preloadLeadSeconds: 0,
      maxSceneDelaySeconds: 0,
    };
  }
  return {
    ...current,
    subscriptionPlan: spec.id,
    preRollEnabled: spec.preRollSeconds > 0,
    preRollMaxSeconds: spec.preRollSeconds || 30,
    intervalMinutes: (spec.intervalMinutes || 20) as AllowedAdIntervalMin,
    maxBreakSeconds: spec.breakSeconds,
    maxAdsPerBreak: spec.maxAdsPerBreak,
    pauseAdsEnabled: true,
    preloadLeadSeconds: current.preloadLeadSeconds || 30,
    maxSceneDelaySeconds: Math.min(5, current.maxSceneDelaySeconds ?? 5),
  };
}

export interface AdCalculatorResult {
  movieDurationMin: number;
  intervalMin: number;
  breakDurationSec: number;
  midRollBreaksCount: number;
  midRollCueMinutes: number[];
  totalAdMinutes: number;
  totalViewingMinutes: number;
  adPercentage: number;
  moviePercentage: number;
}

/**
 * Computes mid-roll ad breaks strictly DURING the movie (never at 0:00 and NEVER after the movie ends).
 * Example: 120-min movie at 20-min interval -> breaks at 20, 40, 60, 80, 100 min = 5 breaks * 90s = 7.5 min (5.88% ads, 94.12% movie).
 */
export function calculateAdScheduleSummary(
  movieDurationMin: number,
  intervalMin: number,
  breakDurationSec: number
): AdCalculatorResult {
  const durMin = Math.max(1, Number(movieDurationMin || 120));
  const intMin = Math.max(1, Number(intervalMin || 20));
  const brkSec = Math.max(0, Number(breakDurationSec || 90));

  const cues: number[] = [];
  if (brkSec > 0 && intMin > 0) {
    for (let t = intMin; t < durMin - 0.25; t += intMin) {
      cues.push(Number(t.toFixed(2)));
    }
  }
  const midRollBreaksCount = cues.length;
  const totalAdMinutes = Number(((midRollBreaksCount * brkSec) / 60).toFixed(2));
  const totalViewingMinutes = Number((durMin + totalAdMinutes).toFixed(2));
  const adPercentage =
    totalViewingMinutes > 0 ? Number(((totalAdMinutes / totalViewingMinutes) * 100).toFixed(2)) : 0;
  const moviePercentage = Number((100 - adPercentage).toFixed(2));

  return {
    movieDurationMin: durMin,
    intervalMin: intMin,
    breakDurationSec: brkSec,
    midRollBreaksCount,
    midRollCueMinutes: cues,
    totalAdMinutes,
    totalViewingMinutes,
    adPercentage,
    moviePercentage,
  };
}

/**
 * Computes mid-roll cue points (in seconds) scaled dynamically to the real video duration
 * so short videos never get interrupted, medium episodes follow progressive 1-2-3 pacing,
 * and 30m–120m+ shows & movies space breaks cleanly every ~18–20 minutes (~3.3% ad load):
 * - Under 5m 30s (`< 330s`): 0 mid-roll breaks
 * - 5m 30s – 12m (`330s – 719s`): 1 break at `5:00` (`300s`)
 * - 12m – 30m (`720s – 1799s`): 2 breaks at `5:00` (`300s`) and middle (`~52%`)
 * - 30m – 61m (`1800s – 3660s`): 3 breaks at `5:00` (`300s`), `38%`, and `70%`
 * - Over 61m (`> 3660s` feature films): `5:00` (`300s`), `25:00` (`1500s`), then every `20m` (`+1200s`) stopping 3m before end credits
 */
export function computeSmartMidRollScheduleSec(
  movieDurationSec: number,
  cfg: SmartAdConfig,
  options?: { isYouTube?: boolean }
): number[] {
  if (cfg.subscriptionPlan === 'premium' || cfg.maxBreakSeconds <= 0) return [];
  const durSec = Math.max(0, Number(movieDurationSec || 0));

  // YouTube streams: consistently showcase VibeLoop & Sphera Bazaar products at the active interval (5m, 10m, 15m, 20m, 25m, or 30m)
  if (options?.isYouTube) {
    const ytStepSec = Math.max(300, Number(cfg.intervalMinutes || 5) * 60);
    if (durSec < ytStepSec + 20) return [];
    const ytCues: number[] = [];
    for (let s = ytStepSec; s <= durSec - 25; s += ytStepSec) {
      ytCues.push(Math.round(s));
    }
    return ytCues;
  }

  const isProgressive123 = Number(cfg.intervalMinutes || 5) === 5;

  if (isProgressive123) {
    // Short videos under 5m 30s play completely uninterrupted during playback
    if (durSec < 330) return [];
    // Medium videos (5m 30s to <12m): single 1-advert break at 5:00
    if (durSec < 720) return [300];
    // Standard episodes (12m to <30m): 5:00 (1 ad) + midpoint ~52% (2 ads)
    if (durSec < 1800) {
      const midSec = Math.round(durSec * 0.52);
      return midSec > 390 && durSec - midSec >= 90 ? [300, midSec] : [300];
    }
    // 30m to ~60m shows & documentaries: 5:00 (1 ad) + ~38% (1 ad) + ~70% (2 ads)
    if (durSec <= 3660) {
      const cue2 = Math.round(durSec * 0.38);
      const cue3 = Math.round(durSec * 0.7);
      const out = [300];
      if (cue2 >= 600 && durSec - cue2 >= 180) out.push(cue2);
      if (cue3 - (out[out.length - 1] || 300) >= 360 && durSec - cue3 >= 150) out.push(cue3);
      return out;
    }
    // 61m to 150m+ full feature movies: 5:00 (1 ad), 25:00 (1 ad), then every 20 minutes (2 ads) until 3m before end
    const movieCues: number[] = [300];
    for (let s = 1500; s <= durSec - 180; s += 1200) {
      movieCues.push(s);
    }
    return movieCues;
  }

  if (durSec < 90) return [];
  const intervalSec = Math.max(60, Number(cfg.intervalMinutes || 15) * 60);
  if (durSec < intervalSec + 25) {
    const mid = Math.round(durSec * 0.5);
    return mid >= 25 && durSec - mid >= 25 ? [mid] : [];
  }
  const cues: number[] = [];
  for (let s = intervalSec; s < durSec - 25; s += intervalSec) {
    cues.push(Math.round(s));
  }
  return cues;
}

/**
 * Resolves the exact number of platform product adverts to show at a given break
 * scaled proportionally to `videoDurationSec` so viewers never feel overwhelmed:
 * - Closing break (`stage === 'closing'`):
 *   * `< 45s` micro-clips: `0` blocking closing ads (instant swipe/auto-next; side/corner card stays visible)
 *   * `45s – <5m` short videos: `1` closing advert
 *   * `5m – <12m` medium videos: `2` closing adverts (`1` at 5:00 + `2` at end = `3` total)
 *   * `12m+` episodes & movies: `3` closing adverts
 * - Mid-roll break (`stage === 'midroll'`):
 *   * `5:00` hook break (`cueSec <= 305`): `1` advert
 *   * Early second checkpoint (`<= 26m`) on `30m+` shows/movies: `1` advert
 *   * Deep mid-roll breaks: `2` adverts
 */
export function resolveProgressiveAdCount(
  stage: 'preroll' | 'midroll' | 'closing',
  cueSec?: number | null,
  videoDurationSec?: number | null,
  options?: { isYouTube?: boolean }
): number {
  const dur = typeof videoDurationSec === 'number' && Number.isFinite(videoDurationSec) ? videoDurationSec : 0;
  if (stage === 'preroll') return 1;
  if (options?.isYouTube && stage === 'midroll') {
    return 1;
  }
  if (stage === 'closing') {
    if (dur > 0 && dur < 45) return 0;
    if (dur > 0 && dur < 300) return 1;
    if (dur > 0 && dur < 720) return 2;
    return 3;
  }
  if (typeof cueSec === 'number' && cueSec > 0) {
    if (cueSec <= 305) return 1;
    if (dur >= 1800 && cueSec <= 1560) return 1;
  }
  return 2;
}

export interface YouTubeLiveTelemetry {
  currentTime?: number;
  duration?: number;
  playerState?: number; // -1 = unstarted, 0 = ended, 1 = playing, 2 = paused, 3 = buffering, 5 = cued
  errorCode?: number;
  isLive?: boolean;
  muted?: boolean;
  volume?: number;
}

const ytPlayerMap = new WeakMap<HTMLIFrameElement, any>();
const ytListenerMap = new WeakMap<HTMLIFrameElement, Set<(t: YouTubeLiveTelemetry) => void>>();
let ytApiScriptInjected = false;
let ytIframeAutoIdSeq = 0;

// Session-level YouTube availability & anti-throttle failover tracker
const sessionUnavailableVideoIds = new Set<string>();
const sessionReportedPruneIds = new Set<string>();
let consecutiveYtEmbedFailures = 0;
let ytEmbedThrottleUntilMs = 0;

function emitYouTubeHealthUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent('vl:yt-health-updated', {
        detail: {
          consecutiveFailures: consecutiveYtEmbedFailures,
          throttled: isYouTubeEmbedTemporarilyThrottled(),
          unavailableCount: sessionUnavailableVideoIds.size,
        },
      })
    );
  } catch {}
}

export function isSessionVideoUnavailable(videoId?: string | null): boolean {
  if (!videoId) return false;
  return sessionUnavailableVideoIds.has(String(videoId));
}

export function isYouTubeEmbedTemporarilyThrottled(): boolean {
  return ytEmbedThrottleUntilMs > Date.now();
}

export function recordYouTubeEmbedSuccess(): void {
  const wasThrottled = ytEmbedThrottleUntilMs > 0 || consecutiveYtEmbedFailures > 0;
  consecutiveYtEmbedFailures = 0;
  ytEmbedThrottleUntilMs = 0;
  if (wasThrottled) {
    emitYouTubeHealthUpdated();
  }
}

export function recordYouTubeEmbedFailure(videoId?: string | null): {
  consecutiveFailures: number;
  throttled: boolean;
} {
  if (videoId) {
    sessionUnavailableVideoIds.add(String(videoId));
  }
  consecutiveYtEmbedFailures += 1;
  // If 2+ consecutive YouTube embeds fail to play in this browser (e.g. YouTube cookie/IP anti-bot throttle or strict ad-blocker),
  // seamlessly route active playback to VibeLoop's 350+ Native 1080p HD MP4 Movies & Videos for 8 minutes so zero unavailable screens appear!
  if (consecutiveYtEmbedFailures >= 2) {
    ytEmbedThrottleUntilMs = Date.now() + 8 * 60 * 1000;
  }
  const throttled = isYouTubeEmbedTemporarilyThrottled();
  emitYouTubeHealthUpdated();
  return { consecutiveFailures: consecutiveYtEmbedFailures, throttled };
}

export function reportUnavailableVideoToServer(videoId?: string | null): void {
  if (typeof window === 'undefined' || !videoId) return;
  const cleanId = String(videoId).trim();
  if (!cleanId || sessionReportedPruneIds.has(cleanId)) return;
  // Do not spam server prune endpoint when the viewer's own browser/IP is temporarily throttled across all YouTube embeds
  if (isYouTubeEmbedTemporarilyThrottled()) return;
  sessionReportedPruneIds.add(cleanId);
  fetch('/api/v1/feed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'prune_unavailable_video', videoId: cleanId }),
  }).catch(() => {});
}

function ensureYouTubeIframeApiScript(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if ((window as any).YT?.Player || ytApiScriptInjected) return;
  if (document.querySelector('script[src*="youtube.com/iframe_api"]')) {
    ytApiScriptInjected = true;
    return;
  }
  ytApiScriptInjected = true;
  try {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    document.head.appendChild(tag);
  } catch {}
}

/**
 * Builds a clean privacy-enhanced YouTube embed URL (`youtube-nocookie.com`) with `enablejsapi=1` and matching `origin`
 * so corrupted/rate-flagged signed-in `www.youtube.com` browser cookies never block embedded playback, while
 * `YT.Player` and `postMessage` telemetry (`infoDelivery` + `onStateChange` + `onError` + `pauseVideo`/`playVideo`) always work.
 */
export function buildYouTubeEmbedUrl(
  ytId: string,
  options?: {
    autoplay?: boolean;
    loop?: boolean;
    controls?: boolean;
  }
): string {
  const autoplay = options?.autoplay !== false ? '1' : '0';
  const controls = options?.controls !== false ? '1' : '0';
  const params = new URLSearchParams({
    autoplay,
    enablejsapi: '1',
    playsinline: '1',
    rel: '0',
    controls,
  });
  if (options?.loop) {
    params.set('loop', '1');
    params.set('playlist', ytId);
  }
  if (typeof window !== 'undefined' && window.location?.origin && /^https?:\/\//i.test(window.location.origin)) {
    params.set('origin', window.location.origin);
    params.set('widget_referrer', window.location.origin);
  }
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?${params.toString()}`;
}

/**
 * Sends a YouTube player command (`pauseVideo`, `playVideo`, `mute`, `unMute`) via BOTH any bound
 * `YT.Player` instance AND raw `postMessage`, and exits iframe fullscreen when pausing for a VibeLoop ad break!
 */
export function sendYouTubePlayerCommand(
  iframe: HTMLIFrameElement | null,
  func: 'pauseVideo' | 'playVideo' | 'mute' | 'unMute' | 'setVolume',
  args: any[] = [],
  exitIframeFullscreen = false
): void {
  if (!iframe) return;
  if (exitIframeFullscreen && typeof document !== 'undefined') {
    try {
      const fsEl = document.fullscreenElement;
      if (fsEl && (fsEl === iframe || fsEl.tagName === 'IFRAME')) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {}
  }
  try {
    const player = ytPlayerMap.get(iframe);
    if (player) {
      if (func === 'unMute') {
        if (typeof player.unMute === 'function') player.unMute();
        if (typeof player.setVolume === 'function') player.setVolume(100);
      } else if (typeof player[func] === 'function') {
        player[func](...args);
      }
    }
  } catch {}
  try {
    iframe.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    if (func === 'unMute') {
      iframe.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func: 'setVolume', args: [100] }),
        '*'
      );
    }
  } catch {}
}

/**
 * Resolves the effective duration of an embedded YouTube/Vimeo video for scheduling 10-minute ad breaks.
 * - Uses `reportedRealDurSec` from `YT.Player.getDuration()` / `infoDelivery` whenever available.
 * - If `reportedRealDurSec` has not arrived yet (e.g. strict browser blocking YT bridge) and metadata had
 *   a default `480s` placeholder, expands dynamically so 10m, 20m, 30m, 40m... breaks never get cut off!
 */
export function resolveEffectiveEmbedDurationSec(
  reportedRealDurSec: number,
  metadataDurSec: number,
  currentWatchSec: number
): number {
  if (Number.isFinite(reportedRealDurSec) && reportedRealDurSec > 20) {
    return reportedRealDurSec;
  }
  const meta = Number(metadataDurSec || 0);
  // 480s was the server-side default when YouTube watch HTML omitted lengthSeconds; treat unknown YouTube streams as long-form until YT.Player reports real duration
  const base = meta > 20 && meta !== 480 ? meta : 3600;
  if (currentWatchSec >= base - 35) {
    return Math.max(base, Math.ceil((currentWatchSec + 1800) / 600) * 600);
  }
  return base;
}

/**
 * Returns true when a video (Native MP4 or verified-duration YouTube) enters its "about to end"
 * closing-sponsor window (~8s before the end on multi-minute videos, ~3.5s on shorter clips).
 */
export function isEnteringClosingAdWindow(
  currentTimeSec: number,
  verifiedDurationSec: number
): boolean {
  if (!Number.isFinite(verifiedDurationSec) || verifiedDurationSec < 10) return false;
  if (!Number.isFinite(currentTimeSec) || currentTimeSec < Math.min(4, verifiedDurationSec * 0.35)) {
    return false;
  }
  const remaining = verifiedDurationSec - currentTimeSec;
  const leadSec = Math.min(8, Math.max(3.5, verifiedDurationSec * 0.08));
  return remaining > 0.35 && remaining <= leadSec;
}

/**
 * Subscribes to BOTH YouTube's official `YT.Player` IFrame API AND raw `postMessage` telemetry
 * (`infoDelivery`, `initialDelivery`, and numeric `onStateChange`) so VibeLoop receives exact
 * real YouTube duration, currentTime, and play/pause state across all browsers.
 */
export function attachYouTubeTelemetryListener(
  getIframe: () => HTMLIFrameElement | null,
  onInfo: (telemetry: YouTubeLiveTelemetry) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  ensureYouTubeIframeApiScript();
  let disposed = false;
  let boundIframe: HTMLIFrameElement | null = null;
  let loadAttachedIframe: HTMLIFrameElement | null = null;
  let boundPlayer: any = null;
  let handshakeAcked = false;
  let handshakeAttempts = 0;
  let ytPlayerReady = false;
  let everPlayable = false;
  let visibleUnplayableTicks = 0;
  let watchdogErrorEmitted = false;

  const markEmbedPlayable = () => {
    if (!everPlayable) {
      everPlayable = true;
      recordYouTubeEmbedSuccess();
    }
  };

  const emitToIframeListeners = (iframe: HTMLIFrameElement, telemetry: YouTubeLiveTelemetry) => {
    if (
      (typeof telemetry.duration === 'number' && telemetry.duration > 1) ||
      telemetry.playerState === 1 ||
      (typeof telemetry.currentTime === 'number' && telemetry.currentTime > 0.25)
    ) {
      markEmbedPlayable();
    }
    const set = ytListenerMap.get(iframe);
    if (!set || set.size === 0) return;
    set.forEach((cb) => {
      try {
        cb(telemetry);
      } catch {}
    });
  };

  const onIframeLoaded = () => {
    if (disposed) return;
    handshakeAttempts = 0;
    tryBindYtPlayer();
  };

  const tryBindYtPlayer = () => {
    if (disposed) return;
    const iframe = getIframe();
    if (!iframe) return;
    if (loadAttachedIframe !== iframe) {
      if (loadAttachedIframe) {
        loadAttachedIframe.removeEventListener('load', onIframeLoaded);
      }
      loadAttachedIframe = iframe;
      iframe.addEventListener('load', onIframeLoaded);
    }
    if (boundIframe && boundIframe !== iframe) {
      ytListenerMap.get(boundIframe)?.delete(onInfo);
      handshakeAcked = false;
      handshakeAttempts = 0;
      ytPlayerReady = false;
      boundPlayer = null;
      everPlayable = false;
      visibleUnplayableTicks = 0;
      watchdogErrorEmitted = false;
    }
    if (!iframe.id) {
      iframe.id = `vl-yt-embed-${++ytIframeAutoIdSeq}`;
    }
    let listeners = ytListenerMap.get(iframe);
    if (!listeners) {
      listeners = new Set();
      ytListenerMap.set(iframe, listeners);
    }
    listeners.add(onInfo);

    const YTGlobal = (window as any).YT;
    if (!YTGlobal?.Player) return;
    if (boundIframe === iframe && boundPlayer) return;
    boundIframe = iframe;
    const existing = ytPlayerMap.get(iframe);
    if (existing) {
      boundPlayer = existing;
      ytPlayerReady = true;
      return;
    }
    try {
      const p = new YTGlobal.Player(iframe, {
        events: {
          onReady: (ev: any) => {
            ytPlayerReady = true;
            handshakeAcked = true;
            try {
              const target = ev?.target;
              const d = Number(target?.getDuration?.() || 0);
              const t = Number(target?.getCurrentTime?.() || 0);
              const st = target?.getPlayerState?.();
              const vd = target?.getVideoData?.();
              // Ensure auto-advanced YouTube videos start playing with full audio when visible, and stay paused if hidden during a 5m Store Spotlight
              const wantMuted = iframe.dataset?.vlMuted === 'true';
              if (iframe.style?.visibility === 'hidden') {
                try {
                  target?.pauseVideo?.();
                } catch {}
              } else {
                if (!wantMuted) {
                  try {
                    target?.unMute?.();
                    target?.setVolume?.(100);
                  } catch {}
                }
                if (st !== 1 && st !== 3) {
                  try {
                    target?.playVideo?.();
                  } catch {}
                  // Cross-origin autoplay fallback: ONLY mute if browser strictly blocked unmuted playback, and report muted=true so UI immediately shows "Tap for Sound"!
                  window.setTimeout(() => {
                    try {
                      if (!iframe.isConnected || iframe.style?.visibility === 'hidden') return;
                      const stAfter = target?.getPlayerState?.();
                      if (stAfter === -1 || stAfter === 5 || stAfter === 2) {
                        target?.mute?.();
                        target?.playVideo?.();
                        emitToIframeListeners(iframe, { muted: true, volume: 0 });
                      } else if (!wantMuted) {
                        const hasUserAct = Boolean((navigator as any)?.userActivation?.hasBeenActive);
                        if (hasUserAct) {
                          target?.unMute?.();
                          target?.setVolume?.(100);
                        }
                      }
                    } catch {}
                  }, 900);
                }
              }
              const out: YouTubeLiveTelemetry = {};
              if (Number.isFinite(d) && d > 1) out.duration = d;
              if (Number.isFinite(t) && t >= 0) out.currentTime = t;
              if (typeof st === 'number') out.playerState = st;
              if (typeof vd?.isLive === 'boolean') out.isLive = vd.isLive;
              if (typeof target?.isMuted === 'function') out.muted = Boolean(target.isMuted());
              if (typeof target?.getVolume === 'function') out.volume = Number(target.getVolume());
              if (Object.keys(out).length > 0) emitToIframeListeners(iframe, out);
            } catch {}
          },
          onError: (ev: any) => {
            if (typeof ev?.data === 'number') {
              emitToIframeListeners(iframe, { errorCode: ev.data });
            }
          },
          onStateChange: (ev: any) => {
            handshakeAcked = true;
            if (typeof ev?.data === 'number') {
              if (ev.data === 1 && iframe.style?.visibility === 'hidden') {
                try {
                  ev?.target?.pauseVideo?.();
                } catch {}
              }
              const out: YouTubeLiveTelemetry = { playerState: ev.data };
              try {
                const target = ev?.target;
                const d = Number(target?.getDuration?.() || 0);
                const t = Number(target?.getCurrentTime?.() || 0);
                const vd = target?.getVideoData?.();
                if (Number.isFinite(d) && d > 1) out.duration = d;
                if (Number.isFinite(t) && t >= 0) out.currentTime = t;
                if (typeof vd?.isLive === 'boolean') out.isLive = vd.isLive;
                if (typeof target?.isMuted === 'function') out.muted = Boolean(target.isMuted());
                if (typeof target?.getVolume === 'function') out.volume = Number(target.getVolume());
              } catch {}
              emitToIframeListeners(iframe, out);
            }
          },
        },
      });
      boundPlayer = p;
      ytPlayerMap.set(iframe, p);
    } catch {}
  };

  const pollAndHandshake = () => {
    tryBindYtPlayer();
    const iframe = getIframe();
    const win = iframe?.contentWindow;
    // Only send raw postMessage handshake until acknowledged (max 5 attempts) — NEVER spam addEventListener infinitely!
    if (iframe && win && !handshakeAcked && !ytPlayerReady && handshakeAttempts < 5) {
      handshakeAttempts += 1;
      try {
        const listenId = iframe.id || 'vl-yt-telemetry';
        win.postMessage(JSON.stringify({ event: 'listening', id: listenId }), '*');
        if (handshakeAttempts <= 2) {
          win.postMessage(
            JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }),
            '*'
          );
          win.postMessage(
            JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onError'] }),
            '*'
          );
        }
      } catch {}
    }
    // Lightweight 1s poll on bound YT.Player for reliable duration/currentTime/state sync without postMessage flooding
    if (boundPlayer && ytPlayerReady) {
      try {
        const d = Number(boundPlayer.getDuration?.() || 0);
        const t = Number(boundPlayer.getCurrentTime?.() || 0);
        const st = boundPlayer.getPlayerState?.();
        const vd = boundPlayer.getVideoData?.();
        const out: YouTubeLiveTelemetry = {};
        if (Number.isFinite(d) && d > 1) out.duration = d;
        if (Number.isFinite(t) && t >= 0) out.currentTime = t;
        if (typeof st === 'number') out.playerState = st;
        if (typeof vd?.isLive === 'boolean') out.isLive = vd.isLive;
        if (typeof boundPlayer.isMuted === 'function') out.muted = Boolean(boundPlayer.isMuted());
        if (typeof boundPlayer.getVolume === 'function') out.volume = Number(boundPlayer.getVolume());
        if (out.duration || out.playerState === 1 || (typeof out.currentTime === 'number' && out.currentTime > 0.25)) {
          markEmbedPlayable();
        }
        if (Object.keys(out).length > 0) onInfo(out);
      } catch {}
    }
    // 4.5-Second Unplayable Embed Watchdog:
    // When YouTube renders "Video unavailable — This content isn't available, try again later." directly inside the iframe,
    // YT.Player sometimes stays permanently at playerState = -1 & duration = 0 without firing onError.
    // Auto-emit errorCode: 150 so VibeLoop immediately skips or fails over to Native HD MP4 cinema!
    if (iframe && iframe.isConnected && iframe.style?.visibility !== 'hidden' && !everPlayable && !watchdogErrorEmitted) {
      visibleUnplayableTicks += 1;
      if (visibleUnplayableTicks >= 5) {
        watchdogErrorEmitted = true;
        onInfo({ errorCode: 150 });
      }
    }
  };

  const handleMessage = (ev: MessageEvent) => {
    if (disposed) return;
    const iframeWin = getIframe()?.contentWindow;
    if (!iframeWin || ev.source !== iframeWin) return;
    if (typeof ev.data !== 'string' || !ev.data.startsWith('{')) return;
    try {
      const payload = JSON.parse(ev.data);
      handshakeAcked = true;
      if (payload?.event === 'onError') {
        const code = typeof payload?.info === 'number' ? payload.info : 150;
        watchdogErrorEmitted = true;
        onInfo({ errorCode: code });
        return;
      }
      const out: YouTubeLiveTelemetry = {};

      // Numeric onStateChange: { event: "onStateChange", info: 1 }
      if (payload?.event === 'onStateChange' && typeof payload?.info === 'number') {
        out.playerState = payload.info;
      }

      // Object infoDelivery / initialDelivery: { event: "infoDelivery", info: { currentTime, duration, playerState, videoData } }
      const info = payload?.info;
      if (info && typeof info === 'object') {
        if (typeof info.currentTime === 'number' && Number.isFinite(info.currentTime) && info.currentTime >= 0) {
          out.currentTime = info.currentTime;
        }
        if (typeof info.duration === 'number' && Number.isFinite(info.duration) && info.duration > 1) {
          out.duration = info.duration;
        }
        if (typeof info.playerState === 'number') {
          out.playerState = info.playerState;
        }
        if (typeof info.videoData?.isLive === 'boolean') {
          out.isLive = info.videoData.isLive;
        }
        if (typeof info.muted === 'boolean') {
          out.muted = info.muted;
        }
        if (typeof info.volume === 'number' && Number.isFinite(info.volume)) {
          out.volume = info.volume;
        }
      }

      if (
        out.currentTime !== undefined ||
        out.duration !== undefined ||
        out.playerState !== undefined ||
        out.isLive !== undefined ||
        out.muted !== undefined ||
        out.volume !== undefined
      ) {
        if (
          (typeof out.duration === 'number' && out.duration > 1) ||
          out.playerState === 1 ||
          (typeof out.currentTime === 'number' && out.currentTime > 0.25)
        ) {
          markEmbedPlayable();
        }
        onInfo(out);
      }
    } catch {}
  };

  window.addEventListener('message', handleMessage);
  pollAndHandshake();
  const handshakeTimer = window.setInterval(pollAndHandshake, 1000);

  return () => {
    disposed = true;
    if (loadAttachedIframe) {
      loadAttachedIframe.removeEventListener('load', onIframeLoaded);
      loadAttachedIframe = null;
    }
    const targetIframe = boundIframe || getIframe();
    if (targetIframe) {
      const set = ytListenerMap.get(targetIframe);
      set?.delete(onInfo);
      // Release YT.Player widget memory once its iframe disconnects from the DOM (e.g. on next-video transition)
      const playerToClean = boundPlayer || ytPlayerMap.get(targetIframe);
      if (playerToClean) {
        window.setTimeout(() => {
          try {
            if (!targetIframe.isConnected) {
              ytPlayerMap.delete(targetIframe);
              ytListenerMap.delete(targetIframe);
              if (typeof playerToClean.destroy === 'function') {
                playerToClean.destroy();
              }
            }
          } catch {}
        }, 120);
      }
    }
    window.removeEventListener('message', handleMessage);
    window.clearInterval(handshakeTimer);
  };
}

const VALID_AD_STATE_TRANSITIONS: Record<AdBreakState, AdBreakState[]> = {
  IDLE: ['SCHEDULED', 'FETCHING', 'PRELOADING', 'SKIPPED'],
  SCHEDULED: ['FETCHING', 'PRELOADING', 'SKIPPED', 'IDLE'],
  FETCHING: ['PRELOADING', 'READY', 'FALLBACK', 'TIMEOUT', 'FAILED', 'SKIPPED', 'IDLE'],
  PRELOADING: ['READY', 'FALLBACK', 'TIMEOUT', 'FAILED', 'SKIPPED', 'IDLE'],
  FALLBACK: ['READY', 'PLAYING', 'TIMEOUT', 'FAILED', 'SKIPPED', 'IDLE'],
  READY: ['PLAYING', 'FALLBACK', 'FAILED', 'SKIPPED', 'IDLE'],
  PLAYING: ['COMPLETED', 'FALLBACK', 'FAILED', 'SKIPPED', 'IDLE'],
  COMPLETED: ['RESUME', 'IDLE'],
  RESUME: ['IDLE'],
  TIMEOUT: ['FALLBACK', 'SKIPPED', 'IDLE'],
  FAILED: ['FALLBACK', 'SKIPPED', 'IDLE'],
  SKIPPED: ['IDLE'],
};

export function canTransitionAdState(from: AdBreakState, to: AdBreakState): boolean {
  if (from === to) return false;
  return Boolean(VALID_AD_STATE_TRANSITIONS[from]?.includes(to));
}

export interface EvaluateMidRollCueParams {
  currentTimeSec: number;
  durationSec: number;
  scheduleSec: number[];
  completedCues: Set<number>;
  preloadLeadSec: number;
  lastPlaybackSec: number;
  msSinceLastBreak: number;
  seekCatchUpCooldownSec: number;
}

export interface EvaluateMidRollCueResult {
  action: 'none' | 'preload' | 'trigger';
  cueSec: number | null;
  skippedCues: number[];
  isCatchUp: boolean;
  secondsUntilCue: number | null;
}

/**
 * Evaluates true playback-position cue eligibility:
 * - Never triggers in the final 25s (zero post-roll)
 * - Deduplicates via completedCues across pause/resume/rewind
 * - Balanced forward-seek: skips older jumped cues and allows at most 1 catch-up break
 *   when msSinceLastBreak >= seekCatchUpCooldownSec * 1000
 */
export function evaluateMidRollCue(params: EvaluateMidRollCueParams): EvaluateMidRollCueResult {
  const {
    currentTimeSec,
    durationSec,
    scheduleSec,
    completedCues,
    preloadLeadSec,
    lastPlaybackSec,
    msSinceLastBreak,
    seekCatchUpCooldownSec,
  } = params;

  if (!Array.isArray(scheduleSec) || scheduleSec.length === 0) {
    return { action: 'none', cueSec: null, skippedCues: [], isCatchUp: false, secondsUntilCue: null };
  }
  if (durationSec > 0 && durationSec - currentTimeSec < 25) {
    return { action: 'none', cueSec: null, skippedCues: [], isCatchUp: false, secondsUntilCue: null };
  }

  const uncompleted = scheduleSec
    .filter((c) => !completedCues.has(c))
    .sort((a, b) => a - b);

  if (uncompleted.length === 0) {
    return { action: 'none', cueSec: null, skippedCues: [], isCatchUp: false, secondsUntilCue: null };
  }

  const isForwardSeek = currentTimeSec - lastPlaybackSec > 15;
  const passedCues = uncompleted.filter((c) => currentTimeSec >= c);

  if (isForwardSeek && passedCues.length > 0) {
    const cooldownMs = Math.max(0, Number(seekCatchUpCooldownSec || 0)) * 1000;
    if (msSinceLastBreak >= cooldownMs) {
      const latestPassed = passedCues[passedCues.length - 1];
      const olderPassed = passedCues.slice(0, -1);
      return {
        action: 'trigger',
        cueSec: latestPassed,
        skippedCues: olderPassed,
        isCatchUp: true,
        secondsUntilCue: 0,
      };
    }

    const upcoming = uncompleted.filter((c) => c > currentTimeSec);
    if (upcoming.length === 0) {
      return {
        action: 'none',
        cueSec: null,
        skippedCues: passedCues,
        isCatchUp: false,
        secondsUntilCue: null,
      };
    }
    const nextCue = upcoming[0];
    const dist = Math.max(0, nextCue - currentTimeSec);
    return {
      action: dist <= preloadLeadSec ? 'preload' : 'none',
      cueSec: nextCue,
      skippedCues: passedCues,
      isCatchUp: false,
      secondsUntilCue: dist,
    };
  }

  const nextCue = uncompleted[0];
  if (currentTimeSec >= nextCue) {
    return {
      action: 'trigger',
      cueSec: nextCue,
      skippedCues: [],
      isCatchUp: false,
      secondsUntilCue: 0,
    };
  }

  const secondsUntilCue = Math.max(0, nextCue - currentTimeSec);
  if (secondsUntilCue <= preloadLeadSec) {
    return {
      action: 'preload',
      cueSec: nextCue,
      skippedCues: [],
      isCatchUp: false,
      secondsUntilCue,
    };
  }

  return {
    action: 'none',
    cueSec: nextCue,
    skippedCues: [],
    isCatchUp: false,
    secondsUntilCue,
  };
}

/**
 * Lightweight canvas frame luminance/scene-cut detector on HTMLVideoElement.
 * Distinguishes CORS-tainted cross-origin videos ('cors_unsupported') so callers
 * do not stall every break waiting on unreachable pixel reads.
 */
export function detectNaturalSceneTransitionDetailed(
  videoEl: HTMLVideoElement | null,
  prevLumaRef: { current: number }
): SceneTransitionResult {
  if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) return 'none';
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 18;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'none';
    ctx.drawImage(videoEl, 0, 0, 32, 18);
    const data = ctx.getImageData(0, 0, 32, 18).data;
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) {
      sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }
    const avgLuma = sum / (data.length / 4);
    const prev = prevLumaRef.current;
    prevLumaRef.current = avgLuma;
    if (prev < 0) return 'none';
    // Fade-to-dark (< 26 luma) OR sharp camera cut (> 28 luma jump between samples)
    return avgLuma < 26 || Math.abs(avgLuma - prev) > 28 ? 'cut' : 'none';
  } catch {
    return 'cors_unsupported';
  }
}

export function detectNaturalSceneTransition(
  videoEl: HTMLVideoElement | null,
  prevLumaRef: { current: number }
): boolean {
  return detectNaturalSceneTransitionDetailed(videoEl, prevLumaRef) === 'cut';
}

export function getRecentAdHistory(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(FREQ_HISTORY_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function pushRecentAdHistory(adIds: string[], maxKeep = 260): void {
  if (typeof window === 'undefined') return;
  try {
    const prev = getRecentAdHistory();
    const merged = [...adIds, ...prev.filter((id) => !adIds.includes(id))].slice(0, maxKeep);
    sessionStorage.setItem(FREQ_HISTORY_KEY, JSON.stringify(merged));
  } catch {}
}

/**
 * Dynamic Ad Insertion + Full-Catalog Frequency-Capped Pod Builder:
 * - Rotates across ALL 700+ platform offerings (Bazaar, Certified Organic, Bazaar Dept, 55 Companies,
 *   Bazaar Eat restaurant dishes, and Music & Books tracks/audiobooks/books/podcasts)
 * - Scores contextual relevance against video/audio topic ("spread across where appropriate")
 * - Enforces deep session frequency capping (up to 240 recent ads) + multi-pillar pod diversity
 */
export function selectDynamicAdPod(params: {
  pool: any[];
  currentMovie: any | null;
  kind: 'preroll' | 'midroll';
  cfg: SmartAdConfig;
  seedOffset?: number;
  recordHistory?: boolean;
  spotCountOverride?: number;
}): any[] {
  const {
    pool,
    currentMovie,
    kind,
    cfg,
    seedOffset = 0,
    recordHistory = true,
    spotCountOverride,
  } = params;
  if (!Array.isArray(pool) || pool.length === 0 || cfg.subscriptionPlan === 'premium') return [];

  const curId = String(currentMovie?.id || '');
  const movieText = `${currentMovie?.caption || ''} ${(currentMovie?.hashtags || []).join(' ')}`.toLowerCase();

  // 100% VIDEO-ONLY ADS RULE: Never select static picture-only cards as ads anywhere on VibeLoop!
  const candidates = pool.filter(
    (v) =>
      v?.id !== curId &&
      v?.linkedProduct?.title &&
      Boolean(v?.videoUrl && String(v.videoUrl).trim())
  );
  if (candidates.length === 0) return [];

  const dynamicCapWindow = Math.min(
    240,
    Math.max(12, cfg.frequencyCapCooldown || 6, Math.floor(candidates.length * 0.65))
  );
  const recent = getRecentAdHistory().slice(0, dynamicCapWindow);
  const recentSet = new Set(recent);

  const maxCount =
    typeof spotCountOverride === 'number' && spotCountOverride >= 1
      ? Math.min(5, Math.round(spotCountOverride))
      : Math.max(1, Math.min(5, cfg.maxAdsPerBreak || 3));
  const maxPodSeconds =
    kind === 'preroll'
      ? Math.max(maxCount * 24, cfg.preRollMaxSeconds || 45)
      : Math.max(maxCount * 24, cfg.maxBreakSeconds || 60);

  const isFoodOrLifestyle = /food|cook|chef|street|eat|coffee|comedy|family|animation|kitchen|lifestyle|dinner/.test(movieText);
  const isSciFiOrTech = /scifi|tech|cyber|space|2026|ai|robot|superhero|code|gadget/.test(movieText);
  const isActionOrTravel = /action|martial|kungfu|spy|thriller|cars|western|adventure|sports/.test(movieText);
  const isMusicOrAudio = /music|concert|jazz|musical|dance|afro|amapiano|song|podcast/.test(movieText);
  const isStoryOrDrama = /romance|drama|mystery|horror|classic|history|documentary|book|interview|business/.test(movieText);

  // Score each offering with wide deterministic session rotation (0..38 pts) + deep unseen boost (+75 pts) + contextual fit (+14 pts)
  const scored = candidates.map((ad, idx) => {
    const rotHash = (((idx + 1) * 2654435761 + (seedOffset + 1) * 2246822519) >>> 0) % 380;
    let score = rotHash * 0.1; // 0..38.0 smooth rotation across entire 700+ catalog!
    if (!recentSet.has(ad.id)) score += 75;

    const lp = ad.linkedProduct || {};
    const pillar = String(ad.pillar || lp.adPillar || (lp.brand === 'BAZAAR EAT' ? 'bazaar_eat' : 'bazaar'));
    const adText = `${ad.caption || ''} ${lp.title || ''} ${lp.brand || ''} ${ad.subCategory || ''}`.toLowerCase();

    if (isFoodOrLifestyle && (pillar === 'bazaar_eat' || /eat|organic|honey|chai|kitchen|food|pasta|chips|juice|flour|dinner|culinary/.test(adText))) {
      score += 15;
    }
    if (isSciFiOrTech && /wireless|charger|sharge|headset|pro|tech|keyboard|gmmk|camera|mic|scifi|science|podcast/.test(adText)) {
      score += 14;
    }
    if (isActionOrTravel && /porsche|travel|mous|adidas|pullover|bottle|sharge|wireless|duffle|jacket|adventure/.test(adText)) {
      score += 13;
    }
    if (isMusicOrAudio && (pillar === 'music_books' || /skullcandy|session|slyr|headset|wireless|audio|music|audiobook|podcast/.test(adText))) {
      score += 16;
    }
    if (isStoryOrDrama && (pillar === 'music_books' || /book|classic|audiobook|silk|pillowcase|brooklinen|ceramic|sweater|dept_|world_regional|chai/.test(adText))) {
      score += 14;
    }

    return { ad, score, pillar, subCat: String(ad.subCategory || lp.category || pillar) };
  });

  scored.sort((a, b) => b.score - a.score);

  const pod: any[] = [];
  const usedProdIds = new Set<string>();
  const usedSubCats = new Set<string>();
  const usedPillars = new Map<string, number>();
  let totalSec = 0;

  // Pass 0 prioritizes spreading across distinct subcategories & pillars inside multi-ad pods
  for (let pass = 0; pass < 2 && pod.length < maxCount; pass++) {
    for (const { ad, pillar, subCat } of scored) {
      if (pod.length >= maxCount) break;
      const prodKey = String(ad.linkedProduct?.id || ad.id);
      if (usedProdIds.has(prodKey)) continue;
      if (pass === 0) {
        if (usedSubCats.has(subCat)) continue;
        // In a 2- or 3-ad pod, cap any single non-bazaar pillar to 1 spot and bazaar to 2 spots so pods mix Bazaar + Eat + Music/Books!
        const pCount = usedPillars.get(pillar) || 0;
        if (pillar !== 'bazaar' && pCount >= 1) continue;
        if (pillar === 'bazaar' && maxCount >= 2 && pCount >= Math.max(1, maxCount - 1)) continue;
      }
      const dur = Math.max(8, Math.min(30, Number(ad.duration || (ad.videoUrl ? 11 : 9))));
      if (pod.length > 0 && totalSec + dur + 4 > maxPodSeconds) continue;
      pod.push(ad);
      usedProdIds.add(prodKey);
      usedSubCats.add(subCat);
      usedPillars.set(pillar, (usedPillars.get(pillar) || 0) + 1);
      totalSec += dur;
    }
  }

  if (recordHistory && pod.length > 0) {
    pushRecentAdHistory(pod.map((p) => String(p.id)));
  }
  return pod;
}

const DEFAULT_ANALYTICS: SmartAdAnalytics = {
  impressions: 1420,
  preRollImpressions: 610,
  midRollImpressions: 685,
  pauseAdImpressions: 125,
  completedViews: 1368,
  clicks: 118,
  skippedCount: 0,
  abandonmentCount: 19,
  totalAdSecondsServed: 21480,
  advertiserSpendUsd: 134.43,
  platformEarningsUsd: 107.54,
  updatedAt: new Date().toISOString(),
};

export function loadSmartAdAnalytics(): SmartAdAnalytics {
  if (typeof window === 'undefined') return DEFAULT_ANALYTICS;
  try {
    const raw = localStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) return DEFAULT_ANALYTICS;
    return { ...DEFAULT_ANALYTICS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_ANALYTICS;
  }
}

export function recordSmartAdEvent(
  event: 'impression' | 'complete' | 'click' | 'skip' | 'abandon',
  meta?: { kind?: 'preroll' | 'midroll' | 'pause'; durationSec?: number; cfg?: SmartAdConfig }
): SmartAdAnalytics {
  const cur = loadSmartAdAnalytics();
  const cfg = meta?.cfg || loadSmartAdConfig();
  const cpm = Number(cfg.cpmUsd || 24);
  const cpc = Number(cfg.cpcUsd || 0.85);

  const next: SmartAdAnalytics = { ...cur, updatedAt: new Date().toISOString() };
  if (event === 'impression') {
    next.impressions += 1;
    if (meta?.kind === 'preroll') next.preRollImpressions += 1;
    else if (meta?.kind === 'pause') next.pauseAdImpressions += 1;
    else next.midRollImpressions += 1;
    const spendDelta = cpm / 1000;
    next.advertiserSpendUsd = Number((next.advertiserSpendUsd + spendDelta).toFixed(2));
    next.platformEarningsUsd = Number((next.platformEarningsUsd + spendDelta * 0.8).toFixed(2));
  } else if (event === 'complete') {
    next.completedViews += 1;
    next.totalAdSecondsServed += Math.max(5, Math.round(Number(meta?.durationSec || 12)));
  } else if (event === 'click') {
    next.clicks += 1;
    next.advertiserSpendUsd = Number((next.advertiserSpendUsd + cpc).toFixed(2));
    next.platformEarningsUsd = Number((next.platformEarningsUsd + cpc * 0.8).toFixed(2));
  } else if (event === 'skip') {
    next.skippedCount += 1;
  } else if (event === 'abandon') {
    next.abandonmentCount += 1;
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('vl:smart-ad-analytics-updated', { detail: next }));
    } catch {}
  }
  return next;
}

export function loadSmartAdDiagnostics(): AdBreakDiagnosticRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DIAGNOSTICS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordSmartAdBreakDiagnostic(
  record: AdBreakDiagnosticRecord,
  maxKeep = 50
): AdBreakDiagnosticRecord[] {
  const prev = loadSmartAdDiagnostics();
  const next = [record, ...prev.filter((r) => r.id !== record.id)].slice(0, maxKeep);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(DIAGNOSTICS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('vl:smart-ad-diagnostics-updated', { detail: next }));
    } catch {}
  }
  return next;
}

export function clearSmartAdDiagnostics(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(DIAGNOSTICS_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('vl:smart-ad-diagnostics-updated', { detail: [] }));
  } catch {}
}

export function summarizeSmartAdDiagnostics(
  records: AdBreakDiagnosticRecord[]
): AdDiagnosticsSummary {
  const list = Array.isArray(records) ? records : [];
  const totalBreaks = list.length;
  if (totalBreaks === 0) {
    return {
      totalBreaks: 0,
      completedBreaks: 0,
      avgStartupLatencyMs: null,
      p95StartupLatencyMs: null,
      avgResumeLatencyMs: null,
      avgSceneDelayMs: 0,
      preloadHitRatePct: 0,
      fallbackRatePct: 0,
      skipRatePct: 0,
      records: [],
    };
  }

  const completedBreaks = list.filter(
    (r) => r.finalState === 'COMPLETED' || r.finalState === 'RESUME'
  ).length;

  const startupVals = list
    .map((r) => r.startupLatencyMs)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0)
    .sort((a, b) => a - b);

  const avgStartupLatencyMs =
    startupVals.length > 0
      ? Math.round(startupVals.reduce((acc, v) => acc + v, 0) / startupVals.length)
      : null;

  const p95StartupLatencyMs =
    startupVals.length > 0
      ? startupVals[Math.min(startupVals.length - 1, Math.floor(0.95 * (startupVals.length - 1)))]
      : null;

  const resumeVals = list
    .map((r) => r.resumeLatencyMs)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);

  const avgResumeLatencyMs =
    resumeVals.length > 0
      ? Math.round(resumeVals.reduce((acc, v) => acc + v, 0) / resumeVals.length)
      : null;

  const avgSceneDelayMs = Math.round(
    list.reduce((acc, r) => acc + Math.max(0, Number(r.sceneDelayMs || 0)), 0) / totalBreaks
  );

  const readyCount = list.filter((r) => r.readinessStatus === 'ready').length;
  const fallbackCount = list.filter((r) => r.fallbackUsed || r.finalState === 'FALLBACK').length;
  const skipCount = list.filter(
    (r) => r.finalState === 'SKIPPED' || r.finalState === 'TIMEOUT' || r.finalState === 'FAILED'
  ).length;

  return {
    totalBreaks,
    completedBreaks,
    avgStartupLatencyMs,
    p95StartupLatencyMs,
    avgResumeLatencyMs,
    avgSceneDelayMs,
    preloadHitRatePct: Number(((readyCount / totalBreaks) * 100).toFixed(1)),
    fallbackRatePct: Number(((fallbackCount / totalBreaks) * 100).toFixed(1)),
    skipRatePct: Number(((skipCount / totalBreaks) * 100).toFixed(1)),
    records: list,
  };
}
