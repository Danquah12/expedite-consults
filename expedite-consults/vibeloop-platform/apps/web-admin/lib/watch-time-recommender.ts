'use client';

import { inferRemixCategoryFromVideo } from './video-remix-and-viral-share';

const WATCH_AFFINITY_KEY = 'vl_watch_affinity_v1';

const NOISY_TAGS = new Set([
  'vltube',
  'widescreen',
  'for_you',
  'foryou',
  'vibeloop',
  'video',
  'chai',
  'india',
  'indian',
  'diaspora',
  'loka',
  'masala',
]);

interface WatchAffinityStore {
  topicWeights: Record<string, number>;
  completedIds: string[];
  skippedIds: string[];
  updatedAt: number;
}

function readStore(): WatchAffinityStore {
  if (typeof window === 'undefined') {
    return { topicWeights: {}, completedIds: [], skippedIds: [], updatedAt: 0 };
  }
  try {
    const raw = localStorage.getItem(WATCH_AFFINITY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        topicWeights:
          parsed?.topicWeights && typeof parsed.topicWeights === 'object'
            ? parsed.topicWeights
            : {},
        completedIds: Array.isArray(parsed?.completedIds) ? parsed.completedIds.slice(-180) : [],
        skippedIds: Array.isArray(parsed?.skippedIds) ? parsed.skippedIds.slice(-120) : [],
        updatedAt: Number(parsed?.updatedAt || 0),
      };
    }
  } catch {}
  return { topicWeights: {}, completedIds: [], skippedIds: [], updatedAt: 0 };
}

function writeStore(store: WatchAffinityStore) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      WATCH_AFFINITY_KEY,
      JSON.stringify({
        topicWeights: store.topicWeights,
        completedIds: store.completedIds.slice(-180),
        skippedIds: store.skippedIds.slice(-120),
        updatedAt: Date.now(),
      })
    );
  } catch {}
}

function extractVideoSignalTopics(video: any): string[] {
  if (!video) return [];
  const cat = inferRemixCategoryFromVideo(video);
  const tags: string[] = [cat];
  if (Array.isArray(video.hashtags)) {
    for (const rawTag of video.hashtags) {
      const t = String(rawTag || '')
        .toLowerCase()
        .replace(/^#+/, '')
        .trim();
      if (t.length >= 3 && !NOISY_TAGS.has(t)) {
        tags.push(t);
      }
    }
  }
  return Array.from(new Set(tags)).slice(0, 6);
}

/**
 * Records real viewer watch-time, completion %, fast-skip decay, remixes, shares & product clicks,
 * and persists server-side VLR watch telemetry to `/api/v1/feed`.
 */
export function recordViewerWatchTelemetry(params: {
  video: any;
  watchSeconds: number;
  durationSeconds?: number;
  replayed?: boolean;
  liked?: boolean;
  shared?: boolean;
  remixed?: boolean;
  productClicked?: boolean;
  syncServer?: boolean;
}) {
  const { video } = params;
  if (!video?.id || typeof window === 'undefined') return;

  const dur = Math.max(8, Number(params.durationSeconds || video.duration || 20));
  const watched = Math.max(0, Number(params.watchSeconds || 0));
  const ratio = Math.min(1, watched / dur);

  const store = readStore();
  const topics = extractVideoSignalTopics(video);

  let delta = 0;
  if (ratio >= 0.72 || watched >= 28) {
    delta += 2.4;
    if (!store.completedIds.includes(video.id)) store.completedIds.push(video.id);
  } else if (ratio >= 0.4 || watched >= 12) {
    delta += 1.1;
  } else if (watched > 0.6 && watched < 3.2 && ratio < 0.14) {
    delta -= 0.75;
    if (!store.skippedIds.includes(video.id)) store.skippedIds.push(video.id);
  }

  if (params.replayed) delta += 2.0;
  if (params.liked) delta += 2.2;
  if (params.shared) delta += 2.8;
  if (params.remixed) delta += 3.5;
  if (params.productClicked) delta += 2.6;

  if (Math.abs(delta) > 0.05) {
    for (const topic of topics) {
      const prev = Number(store.topicWeights[topic] || 0);
      store.topicWeights[topic] = Number(Math.max(-6, Math.min(28, prev + delta)).toFixed(2));
    }
    writeStore(store);
  }

  if (params.syncServer !== false && watched >= 2) {
    const bodyStr = JSON.stringify({
      action: 'log_view',
      videoId: String(video.id),
      watchSeconds: Math.round(watched),
      completionRatio: Number(ratio.toFixed(3)),
    });
    try {
      fetch('/api/v1/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr,
        keepalive: true,
      }).catch(() => {});
    } catch {}
  }
}

export function getTopViewerAffinityTags(maxTags = 5): string[] {
  const store = readStore();
  return Object.entries(store.topicWeights)
    .filter(([k, w]) => !NOISY_TAGS.has(k) && Number(w) >= 1.2)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, maxTags)
    .map(([k]) => k);
}

/**
 * Ranks upcoming videos by combining per-viewer watch-completion affinity + global VLR retention score,
 * while preserving the leading `preserveHeadCount` item(s) so active playback never jumps.
 */
export function rankVideosByViewerWatchAffinity<T = any>(
  videos: T[],
  preserveHeadCount = 1
): T[] {
  if (!Array.isArray(videos) || videos.length <= preserveHeadCount + 2) return videos;
  const store = readStore();
  const weights = store.topicWeights;
  const hasWeights = Object.values(weights).some((v) => Math.abs(Number(v || 0)) >= 0.8);
  const skippedSet = new Set(store.skippedIds);

  if (!hasWeights && skippedSet.size === 0) return videos;

  const head = videos.slice(0, preserveHeadCount);
  const tail = videos.slice(preserveHeadCount);

  const scored = tail.map((v: any, idx) => {
    const topics = extractVideoSignalTopics(v);
    let topicBoost = 0;
    for (const t of topics) {
      topicBoost += Number(weights[t] || 0);
    }
    const vlrBoost = Math.min(3.5, Number(v?.completionRate || 0.7) * 2.2);
    const skipPenalty = skippedSet.has(String(v?.id || '')) ? 8 : 0;
    // Gentle rank shift (max ~6 slots forward for strong affinity) so session diversity stays rich!
    const effectiveOrder = idx - Math.min(6, topicBoost * 0.65 + vlrBoost * 0.4) + skipPenalty;
    return { v, effectiveOrder };
  });

  scored.sort((a, b) => a.effectiveOrder - b.effectiveOrder);
  return [...head, ...scored.map((s) => s.v)];
}
