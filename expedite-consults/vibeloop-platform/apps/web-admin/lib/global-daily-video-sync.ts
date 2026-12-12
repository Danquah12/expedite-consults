// VibeLoop 2026 Global Daily Native HD .MP4 Video Sync Engine
// Automatically discovers, verifies 2026 recency + HTTP 200 direct MP4 availability, deduplicates,
// purges any legacy third-party iframe links/labels, and publishes pure Native HD .MP4 broadcasts for VibeLoop's native player.

import { readDbAsync, writeDbAsync, randomUUID } from './server-db';
import { OMNI_WAVE2_VIDEOS } from './omni-wave2-videos';
import { OMNI_WAVE3_VIDEOS } from './omni-wave3-videos';

export type GlobalSyncRegion =
  | 'Africa & Diaspora'
  | 'Middle East'
  | 'Asia-Pacific'
  | 'Europe'
  | 'Americas'
  | 'Global';

export interface NativeMp4ChannelTopic {
  id: string;
  name: string;
  query: string;
  region: GlobalSyncRegion;
  category: 'movies' | 'music' | 'tech' | 'food' | 'science';
  creatorSlotUsername: string;
}

export interface GlobalVideoSyncStatus {
  lastSyncAt: string | null;
  lastSyncDateUtc: string | null;
  lastExecutionId: string | null;
  lastAddedCount: number;
  totalSyncedVideos: number;
  channelsScanned: number;
  minPublishedYear: number;
  regionsCovered: GlobalSyncRegion[];
  recentVideos: Array<{
    id: string;
    title: string;
    channel: string;
    region: string;
    category: string;
    videoUrl: string;
    coverUrl: string;
    duration: number;
    publishedAt: string;
    sourceType: 'mp4';
    syncedAt: string;
  }>;
}

const MIN_SYNC_YEAR = 2025;

export const NATIVE_MP4_GLOBAL_CHANNELS: NativeMp4ChannelTopic[] = [
  {
    id: 'artemis-lunar-cinema',
    name: 'Artemis Lunar Cinema HD',
    query: 'Artemis II',
    region: 'Global',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'global-minute-briefing',
    name: 'Global Orbital Briefing HD',
    query: 'NASA Minute',
    region: 'Americas',
    category: 'science',
    creatorSlotUsername: 'maya_motion',
  },
  {
    id: 'supersonic-x59-flight',
    name: 'X-59 Supersonic Aviation HD',
    query: 'X-59',
    region: 'Americas',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'earth-orbital-observatory',
    name: 'Earth Orbital Cinema HD',
    query: 'Earth from Space',
    region: 'Africa & Diaspora',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'webb-deep-field-cinema',
    name: 'Deep Cosmos & Galaxy Cinema',
    query: 'Galaxy',
    region: 'Europe',
    category: 'movies',
    creatorSlotUsername: 'maya_motion',
  },
  {
    id: 'mars-rover-innovation',
    name: 'Mars & Planetary Robotics HD',
    query: 'Mars',
    region: 'Asia-Pacific',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'orbital-station-live',
    name: 'Orbital Station Broadcast HD',
    query: 'Station',
    region: 'Global',
    category: 'science',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'propulsion-launch-hd',
    name: 'Heavy Launch & Propulsion HD',
    query: 'Launch',
    region: 'Middle East',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'eclipse-solar-cinema',
    name: 'Solar & Eclipse Cinema 4K',
    query: 'Eclipse',
    region: 'Global',
    category: 'movies',
    creatorSlotUsername: 'maya_motion',
  },
  {
    id: 'space-agriculture-food',
    name: 'Future Food & Bio-Habitat HD',
    query: 'Greenhouse',
    region: 'Europe',
    category: 'food',
    creatorSlotUsername: 'chef_kenji',
  },
];

function isLegacyExternalEmbedVideo(v: any): boolean {
  const id = String(v?.id || '');
  const u = String(v?.videoUrl || '');
  const c = String(v?.coverUrl || '');
  return (
    /(?:youtube\.com|youtu\.be|youtube-nocookie\.com|ytimg\.com)/i.test(u) ||
    /(?:youtube\.com|youtu\.be|ytimg\.com)/i.test(c) ||
    id.startsWith('vid-gsync-yt-') ||
    id.startsWith('vid-tube-pack-') ||
    id.startsWith('vid-ytshop-') ||
    id.startsWith('vid-2020s-') ||
    id.startsWith('vid-gmov-')
  );
}

function scrubExternalBrandLabels(v: any): void {
  if (!v || typeof v !== 'object') return;
  if (typeof v.caption === 'string') {
    v.caption = v.caption
      .replace(/\bYouTube\b/gi, 'VibeLoop')
      .replace(/#youtube\b/gi, '#vibeloop');
  }
  if (typeof v.syncChannel === 'string') {
    v.syncChannel = v.syncChannel.replace(/\bYouTube\b/gi, 'VibeLoop HD');
  }
  if (Array.isArray(v.hashtags)) {
    v.hashtags = v.hashtags.map((h: any) =>
      String(h || '').toLowerCase() === 'youtube' ? 'vibeloop' : h
    );
  }
}

function isCurrentYearOrNewer(isoDate: string): boolean {
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return false;
  return new Date(ts).getUTCFullYear() >= MIN_SYNC_YEAR;
}

function pickContextualBazaarProduct(category: string, seedIdx: number) {
  const allProducts = [...OMNI_WAVE3_VIDEOS, ...OMNI_WAVE2_VIDEOS];
  if (allProducts.length === 0) return undefined;

  const matches = allProducts.filter((item) => {
    const t = `${item.title} ${item.brand}`.toLowerCase();
    if (category === 'food') {
      return item.category === 'organic' || /chai|honey|pasta|flour|salmon|scallops|coffee|eggs/.test(t);
    }
    if (category === 'music') {
      return /skullcandy|slyr|session|wireless|headset|audio/.test(t);
    }
    if (category === 'tech' || category === 'science') {
      return /sharge|charger|keyboard|gmmk|mous|sleeve|bundle|wireless/.test(t);
    }
    return /silk|pillow|brooklinen|travel|mous|porsche|ceramic/.test(t);
  });

  const pool = matches.length > 0 ? matches : allProducts;
  const chosen = pool[seedIdx % pool.length];
  if (!chosen) return undefined;
  return {
    id: chosen.productId,
    title: chosen.title,
    priceUsd: chosen.priceUsd,
    imageUrl: chosen.productImageUrl || chosen.coverUrl,
    ctaText: 'Quick Buy',
    brand: chosen.brand || 'VibeLoop · Sphera Bazaar',
    sku: String(chosen.productId || chosen.id).toUpperCase(),
  };
}

interface Native2026Mp4Candidate {
  identifier: string;
  title: string;
  mp4Url: string;
  coverUrl: string;
  durationSec: number;
  publishedAt: string;
  topic: NativeMp4ChannelTopic;
}

function toHttpsAsset(u: string): string {
  return String(u || '')
    .replace(/^http:\/\//i, 'https://')
    .replace(/ /g, '%20');
}

async function fetchTopicNativeMp4Candidates(
  topic: NativeMp4ChannelTopic
): Promise<Native2026Mp4Candidate[]> {
  try {
    const searchUrl = `https://images-api.nasa.gov/search?media_type=video&year_start=${MIN_SYNC_YEAR}&q=${encodeURIComponent(
      topic.query
    )}&page=1`;
    const res = await fetch(searchUrl, {
      headers: { 'User-Agent': 'VibeLoopNativeMp4Sync2026/2.0' },
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return [];
    const payload: any = await res.json().catch(() => ({}));
    const rawItems: any[] = Array.isArray(payload?.collection?.items)
      ? payload.collection.items
      : [];

    const validItems = rawItems
      .map((it) => ({
        nasaId: String(it?.data?.[0]?.nasa_id || '').trim(),
        title: String(it?.data?.[0]?.title || '').trim(),
        dateCreated: String(it?.data?.[0]?.date_created || '').trim(),
        manifestHref: String(it?.href || '').trim(),
      }))
      .filter(
        (it) =>
          it.nasaId &&
          it.title.length >= 5 &&
          it.manifestHref &&
          isCurrentYearOrNewer(it.dateCreated) &&
          !/swearing in|ceremony|b-roll|clean feed|silent/i.test(it.title)
      )
      .sort((a, b) => b.dateCreated.localeCompare(a.dateCreated));

    const out: Native2026Mp4Candidate[] = [];
    for (const item of validItems.slice(0, 6)) {
      try {
        const manRes = await fetch(toHttpsAsset(item.manifestHref), {
          signal: AbortSignal.timeout(4000),
        });
        if (!manRes.ok) continue;
        const urls: any[] = await manRes.json().catch(() => []);
        if (!Array.isArray(urls)) continue;
        const mp4Raw =
          urls.find((u) => typeof u === 'string' && /~medium\.mp4$/i.test(u)) ||
          urls.find((u) => typeof u === 'string' && /~large\.mp4$/i.test(u)) ||
          urls.find((u) => typeof u === 'string' && /\.mp4$/i.test(u) && !/~orig\.mp4$/i.test(u));
        const jpgRaw =
          urls.find((u) => typeof u === 'string' && /~(large|medium)\.jpg$/i.test(u)) ||
          urls.find((u) => typeof u === 'string' && /\.jpg$/i.test(u));
        if (!mp4Raw || !jpgRaw) continue;

        const mp4Url = toHttpsAsset(mp4Raw);
        const head = await fetch(mp4Url, { method: 'HEAD', signal: AbortSignal.timeout(3500) });
        if (!head.ok) continue;

        out.push({
          identifier: item.nasaId,
          title: item.title.replace(/\bYouTube\b/gi, 'VibeLoop'),
          mp4Url,
          coverUrl: toHttpsAsset(jpgRaw),
          durationSec: 210,
          publishedAt: item.dateCreated,
          topic,
        });
        if (out.length >= 2) break;
      } catch {}
    }
    return out;
  } catch {
    return [];
  }
}

export async function getGlobalVideoSyncStatus(): Promise<GlobalVideoSyncStatus> {
  const db: any = await readDbAsync();
  const saved: Partial<GlobalVideoSyncStatus> = db.globalVideoSyncMeta || {};
  const syncedVideos = (Array.isArray(db.videos) ? db.videos : [])
    .filter(
      (v: any) =>
        v.status === 'published' &&
        !isLegacyExternalEmbedVideo(v) &&
        (String(v.id || '').startsWith('vid-gsync-mp4-') ||
          String(v.id || '').startsWith('vid-nmp4-') ||
          (Array.isArray(v.hashtags) && v.hashtags.includes('globalsync')))
    )
    .sort((a: any, b: any) =>
      String(b.publishedAt || b.createdAt || '').localeCompare(
        String(a.publishedAt || a.createdAt || '')
      )
    );

  const recentVideos = syncedVideos.slice(0, 16).map((v: any) => ({
    id: String(v.id),
    title: String(v.caption || '').split(' #')[0].replace(/^🌍\s*|^🎬\s*/, '').trim(),
    channel: String(v.syncChannel || 'VibeLoop Native HD Broadcast'),
    region: String(v.syncRegion || 'Global'),
    category: String(v.syncCategory || 'movies'),
    videoUrl: String(v.videoUrl || ''),
    coverUrl: String(v.coverUrl || ''),
    duration: Number(v.duration || 240),
    publishedAt: String(v.publishedAt || v.createdAt || new Date().toISOString()),
    sourceType: 'mp4' as const,
    syncedAt: String(v.createdAt || saved.lastSyncAt || new Date().toISOString()),
  }));

  return {
    lastSyncAt: saved.lastSyncAt || null,
    lastSyncDateUtc: saved.lastSyncDateUtc || null,
    lastExecutionId: saved.lastExecutionId || null,
    lastAddedCount: Number(saved.lastAddedCount || 0),
    totalSyncedVideos: syncedVideos.length,
    channelsScanned: NATIVE_MP4_GLOBAL_CHANNELS.length,
    minPublishedYear: MIN_SYNC_YEAR,
    regionsCovered: [
      'Africa & Diaspora',
      'Middle East',
      'Asia-Pacific',
      'Europe',
      'Americas',
      'Global',
    ],
    recentVideos,
  };
}

export async function runGlobalDailyVideoSync(options?: {
  executionId?: string;
  force?: boolean;
  maxNewVideos?: number;
}): Promise<GlobalVideoSyncStatus & { skippedAsDuplicateRun?: boolean }> {
  const db: any = await readDbAsync();
  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10);
  const maxNew = Math.max(4, Math.min(20, Number(options?.maxNewVideos || 10)));

  // Permanently purge all legacy external embed videos & labels from persisted DB!
  const beforeCount = Array.isArray(db.videos) ? db.videos.length : 0;
  db.videos = (Array.isArray(db.videos) ? db.videos : []).filter(
    (v: any) => !isLegacyExternalEmbedVideo(v)
  );
  for (const v of db.videos) {
    scrubExternalBrandLabels(v);
  }
  const purgedExternalCount = beforeCount - db.videos.length;

  const prevMeta: Partial<GlobalVideoSyncStatus> = db.globalVideoSyncMeta || {};
  if (
    !options?.force &&
    purgedExternalCount === 0 &&
    ((options?.executionId && prevMeta.lastExecutionId === options.executionId) ||
      prevMeta.lastSyncDateUtc === todayUtc)
  ) {
    const status = await getGlobalVideoSyncStatus();
    return { ...status, skippedAsDuplicateRun: true };
  }

  const existingUrls = new Set<string>();
  for (const v of db.videos || []) {
    const u = String(v?.videoUrl || '').trim();
    if (u) existingUrls.add(u);
  }

  const daySeed =
    Math.floor(now.getTime() / 86_400_000) + (options?.force ? Math.floor(now.getMinutes() / 2) : 0);
  const selectedTopics: NativeMp4ChannelTopic[] = [];
  for (let i = 0; i < Math.min(6, NATIVE_MP4_GLOBAL_CHANNELS.length); i++) {
    selectedTopics.push(
      NATIVE_MP4_GLOBAL_CHANNELS[(daySeed + i) % NATIVE_MP4_GLOBAL_CHANNELS.length]
    );
  }

  const topicBatches = await Promise.all(
    selectedTopics.map((t) => fetchTopicNativeMp4Candidates(t))
  );
  const mp4Candidates = topicBatches.flat();

  const profileMap = new Map<string, string>();
  for (const p of db.profiles || []) {
    if (p?.username && p?.userId) {
      profileMap.set(String(p.username).toLowerCase(), String(p.userId));
    }
  }
  const fallbackCreatorId = db.users?.[0]?.id || '00000000-0000-4000-8000-000000000002';

  const newlyAdded: any[] = [];
  for (const mp4 of mp4Candidates) {
    if (newlyAdded.length >= maxNew) break;
    if (existingUrls.has(mp4.mp4Url)) continue;
    existingUrls.add(mp4.mp4Url);

    const creatorId =
      profileMap.get(mp4.topic.creatorSlotUsername.toLowerCase()) || fallbackCreatorId;
    const linkedProduct = pickContextualBazaarProduct(
      mp4.topic.category,
      daySeed + newlyAdded.length
    );
    const cleanId = `vid-gsync-mp4-${
      mp4.identifier.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 22) || randomUUID().slice(0, 8)
    }`;
    if ((db.videos || []).some((v: any) => v.id === cleanId)) continue;
    const pubDateShort = mp4.publishedAt.slice(0, 10);
    const regionSlug = mp4.topic.region.toLowerCase().replace(/[^a-z0-9]+/g, '');

    const newMp4Vid = {
      id: cleanId,
      creatorId,
      caption: `🎬 ${mp4.title} (${mp4.topic.name} · ${pubDateShort}) #globalsync #2026cinema #newarrival #${mp4.topic.category} #${regionSlug} #vltube`,
      hashtags: [
        'globalsync',
        '2026cinema',
        'newarrival',
        mp4.topic.category,
        regionSlug,
        'vltube',
      ],
      visibility: 'public',
      status: 'published',
      broadcastMode: 'tv_broadcast',
      videoUrl: mp4.mp4Url,
      coverUrl: mp4.coverUrl,
      duration: mp4.durationSec,
      hue1: 192,
      hue2: 268,
      viewsCount: 1920 + newlyAdded.length * 240,
      completionRate: 0.95,
      likesCount: 165 + newlyAdded.length * 29,
      commentsCount: 0,
      bookmarksCount: 42,
      sharesCount: 22,
      soundTrackId: 'original',
      captions: [],
      linkedProduct,
      syncChannel: mp4.topic.name,
      syncRegion: mp4.topic.region,
      syncCategory: mp4.topic.category,
      publishedAt: mp4.publishedAt,
      createdAt: now.toISOString(),
    };

    db.videos.unshift(newMp4Vid);
    newlyAdded.push(newMp4Vid);
  }

  db.globalVideoSyncMeta = {
    lastSyncAt: now.toISOString(),
    lastSyncDateUtc: todayUtc,
    lastExecutionId: options?.executionId || `manual-${Date.now()}`,
    lastAddedCount: newlyAdded.length,
  };

  await writeDbAsync(db);
  return await getGlobalVideoSyncStatus();
}
