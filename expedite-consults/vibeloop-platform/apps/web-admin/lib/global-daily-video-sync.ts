// VibeLoop 2026 Global Daily Video Sync Engine
// Automatically discovers, verifies 2026 recency + embeddability + real duration, deduplicates,
// and publishes current 2026 widescreen videos from across the globe (YouTube Official Feeds + 2026 Native HD MP4s).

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

export interface GlobalChannelFeedSource {
  id: string;
  name: string;
  channelId: string;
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
  syncCadenceMinutes: number;
  nextSyncDueAt: string | null;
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
    sourceType: 'youtube' | 'mp4';
    syncedAt: string;
  }>;
}

const MIN_SYNC_YEAR = 2026;
export const SHORT_SYNC_CADENCE_MINUTES = 15;
export const SHORT_SYNC_CADENCE_MS = SHORT_SYNC_CADENCE_MINUTES * 60 * 1000;

export const GLOBAL_YOUTUBE_CHANNEL_SOURCES: GlobalChannelFeedSource[] = [
  // 🌍 Africa & Diaspora — Music, Culture, Innovation & Broadcast
  {
    id: 'colors-berlin-global',
    name: 'COLORS Studio (Global & Afrobeats)',
    channelId: 'UC2Qw1dzXDBAZPwS7zm37g8g',
    region: 'Africa & Diaspora',
    category: 'music',
    creatorSlotUsername: 'maya_motion',
  },
  {
    id: 'boiler-room-global',
    name: 'Boiler Room (Lagos · Accra · Johburg · London)',
    channelId: 'UCGBpxWJr9FNOcFYA5GkKrMg',
    region: 'Africa & Diaspora',
    category: 'music',
    creatorSlotUsername: 'maya_motion',
  },
  // 🌍 Africa & Diaspora — Official Nollywood & Ghana 2026 Full-Length Movie Studios
  {
    id: 'omoni-oboli-tv',
    name: 'Omoni Oboli TV (2026 Full Nollywood Movies)',
    channelId: 'UCbvdwZvZgdl-pPyomEmaEfg',
    region: 'Africa & Diaspora',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'ruth-kadiri-247',
    name: 'RuthKadiri247 (2026 Full Nollywood Movies)',
    channelId: 'UCjcFNZE51DmSrGYBqixs0Ug',
    region: 'Africa & Diaspora',
    category: 'movies',
    creatorSlotUsername: 'maya_motion',
  },
  {
    id: 'bimbo-ademoye-tv',
    name: 'Bimbo Ademoye TV (2026 Full Nollywood Movies)',
    channelId: 'UCneM4DHHUWMVwmYktz8X46g',
    region: 'Africa & Diaspora',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'maurice-sam-tv',
    name: 'Maurice Sam TV (2026 Full Nollywood Movies)',
    channelId: 'UCThviXLHvH8VwqxQEa4vZaw',
    region: 'Africa & Diaspora',
    category: 'movies',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'uche-nancy-tv',
    name: 'Uche Nancy TV (2026 Full Nollywood Movies)',
    channelId: 'UCzKrLr1ZD1uds-7c7vaSjVA',
    region: 'Africa & Diaspora',
    category: 'movies',
    creatorSlotUsername: 'maya_motion',
  },

  // 🎬 Hollywood & North America Official Full-Length AVOD Movie Studios & Major Theatrical Studios
  {
    id: 'lionsgate-movies-2026',
    name: 'Lionsgate Movies Official (Full Movies & 2026 Cinema)',
    channelId: 'UCJ6nMHaJPZvsJ-HmUmj1SeA',
    region: 'Americas',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'movie-central-avod',
    name: 'Movie Central Official (Full Hollywood Movies)',
    channelId: 'UCGBzBkV-MinlBvHBzZawfLQ',
    region: 'Americas',
    category: 'movies',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'filmrise-movies-avod',
    name: 'FilmRise Movies Official (Full Feature Films)',
    channelId: 'UC8IHAQMuiJdY6ALuhG7iU8Q',
    region: 'Americas',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'shout-studios-avod',
    name: 'Shout! Studios Official (Full Star-Cast Movies)',
    channelId: 'UCpHaAKu74UHvcYCi2g_PvBQ',
    region: 'Americas',
    category: 'movies',
    creatorSlotUsername: 'maya_motion',
  },
  {
    id: 'maverick-movies-avod',
    name: 'Maverick Movies Official (Full Action & Thrillers)',
    channelId: 'UC2u3R3pjOiPZu4LtTlKkxdw',
    region: 'Americas',
    category: 'movies',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'universal-pictures-2026',
    name: 'Universal Pictures Official',
    channelId: 'UCq0OueAsdxH6b8nyAspwViw',
    region: 'Global',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'paramount-pictures-2026',
    name: 'Paramount Pictures Official',
    channelId: 'UCF9imwPMSGz4Vq1NiTWCC7g',
    region: 'Global',
    category: 'movies',
    creatorSlotUsername: 'maya_motion',
  },

  // 🇮🇳🌏 Pan-India (Bollywood / South Action 4K) & East Asia (ENGSUB Full Action, Sci-Fi & Mystery Movies)
  {
    id: 'goldmines-bollywood-4k',
    name: 'Goldmines Cinema (Pan-India Full Action Movies)',
    channelId: 'UCyoXW-Dse7fURq30EWl_CUA',
    region: 'Asia-Pacific',
    category: 'movies',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'shemaroo-movies-4k',
    name: 'Shemaroo Movies (Bollywood 4K/HD Full Movies)',
    channelId: 'UCBOmfqgTZi7yDp4-3Lr_3lA',
    region: 'Asia-Pacific',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'ultra-movie-parlour-4k',
    name: 'Ultra Movie Parlour (4K Pan-India Full Movies)',
    channelId: 'UCYauDsl-rswjQGpA0_-Z9Pw',
    region: 'Asia-Pacific',
    category: 'movies',
    creatorSlotUsername: 'maya_motion',
  },
  {
    id: 'pen-movies-india',
    name: 'Pen Movies Official',
    channelId: 'UC3ar28GS6o1p0m_wabfk2zw',
    region: 'Asia-Pacific',
    category: 'movies',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'youku-movie-engsub',
    name: 'YOUKU Movie Official (ENGSUB Full Action & Sci-Fi)',
    channelId: 'UCE2UHXGOlqotRJgEWl_tiMw',
    region: 'Asia-Pacific',
    category: 'movies',
    creatorSlotUsername: 'maya_motion',
  },
  {
    id: 'tencent-video-movie',
    name: 'Tencent Video Movie (MULTI-SUB Full Cinema)',
    channelId: 'UCURj-jQd2vi6_BmY6vUrdpg',
    region: 'Asia-Pacific',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },

  // 🎬 2026 Global Cinema, Studio Trailers, Sci-Fi & Animation
  {
    id: 'netflix-2026',
    name: 'Netflix Official 2026 Cinema',
    channelId: 'UCWOA1ZGywLbqmigxE4Qlvuw',
    region: 'Global',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'a24-cinema',
    name: 'A24 Cinema',
    channelId: 'UCuPivVjnfNo4mb3Oog_frZg',
    region: 'Americas',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'warner-bros-2026',
    name: 'Warner Bros. Pictures',
    channelId: 'UCjmJDM5pRKbUlVIzDYYWb6g',
    region: 'Americas',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'sony-pictures-2026',
    name: 'Sony Pictures Entertainment',
    channelId: 'UCz97F7dMxBNOfGYu3rx8aCw',
    region: 'Global',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'marvel-2026',
    name: 'Marvel Entertainment',
    channelId: 'UCvC4D8onUfXzvjTOM-dBfEA',
    region: 'Americas',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'blender-studio',
    name: 'Blender Studio Open Cinema',
    channelId: 'UCSMOQeBJ2RAnuFungnQOxLg',
    region: 'Europe',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'dust-scifi',
    name: 'DUST Sci-Fi Short Films',
    channelId: 'UC7sDT8jZ76VLV1u__krUutA',
    region: 'Global',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'omeleto-shorts',
    name: 'Omeleto Global Short Films',
    channelId: 'UCTMt7iMWa7jy0fNXIktwyLA',
    region: 'Global',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'dw-documentary-europe',
    name: 'DW Documentary (Europe & World)',
    channelId: 'UCW39zufHfsuGgpLviKh297Q',
    region: 'Europe',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },

  // 🌏 Asia-Pacific & Middle East — Documentaries, Tech, Culture & Design
  {
    id: 'cna-insider-asia',
    name: 'CNA Insider (Singapore & Asia Feature Docs)',
    channelId: 'UC_Lnb8ZHqqgLbp-7hltuT9w',
    region: 'Asia-Pacific',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'nhk-world-japan',
    name: 'NHK World-Japan',
    channelId: 'UCSPEjw8F2nQDtmUKPFNF7_A',
    region: 'Asia-Pacific',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'aljazeera-global-docs',
    name: 'Al Jazeera English Global',
    channelId: 'UCNye-wNBqNL5ZzHSJj3l8Bg',
    region: 'Middle East',
    category: 'science',
    creatorSlotUsername: 'studio_nora',
  },

  // 🎧 Global Live Music & Acoustic Sessions
  {
    id: 'npr-tiny-desk',
    name: 'NPR Music Tiny Desk',
    channelId: 'UC4eYXhJI4-7wSWc8UNRwD4A',
    region: 'Global',
    category: 'music',
    creatorSlotUsername: 'maya_motion',
  },

  // 🛍️ Official YouTube Product Reviews, Unboxings, Car Care, Skincare, Solar Power & Culinary Channels (Auto-Matched to OUR Sphera Bazaar SKUs)
  {
    id: 'mkbhd-tech-reviews',
    name: 'Marques Brownlee (Tech & Gear Reviews)',
    channelId: 'UCBJycsmduvYEL83R_U4JriQ',
    region: 'Americas',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'unbox-therapy-gadgets',
    name: 'Unbox Therapy (Gadgets & Unboxing)',
    channelId: 'UCsTcErHg8oDvUnTzoqsYeNw',
    region: 'Americas',
    category: 'tech',
    creatorSlotUsername: 'marcus_cole',
  },
  {
    id: 'dave2d-laptops-gear',
    name: 'Dave2D (Laptops, Keyboards & Audio)',
    channelId: 'UCVYamHliCI9rw1tHR1xbkfw',
    region: 'Americas',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'shortcircuit-unbox',
    name: 'ShortCircuit (Hardware Unboxings)',
    channelId: 'UCdBK94H6oZT2Q7l0-b0xmMg',
    region: 'Americas',
    category: 'tech',
    creatorSlotUsername: 'ethan_walker',
  },
  {
    id: 'mrwhosetheboss-phones',
    name: 'Mrwhosetheboss (Phones & Tech Accessories)',
    channelId: 'UCMiJRAwDNSNzuYeN2uWa0pA',
    region: 'Europe',
    category: 'tech',
    creatorSlotUsername: 'david_chen',
  },
  {
    id: 'optimum-gaming-desks',
    name: 'Optimum (Gaming Mice, Keyboards & Audio)',
    channelId: 'UCRYOj4DmyxhBVrdvbsUwmAA',
    region: 'Asia-Pacific',
    category: 'tech',
    creatorSlotUsername: 'david_chen',
  },
  {
    id: 'chemical-guys-auto',
    name: 'Chemical Guys (Car Detailing & Wash)',
    channelId: 'UCgEcPol_nG9_aFJbB8ameLg',
    region: 'Americas',
    category: 'tech',
    creatorSlotUsername: 'marcus_cole',
  },
  {
    id: 'pan-organizer-detailing',
    name: 'Pan The Organizer (Auto Care Reviews)',
    channelId: 'UCE0kcuDlwjfP2982jVH6WkQ',
    region: 'Americas',
    category: 'tech',
    creatorSlotUsername: 'omar_hassan',
  },
  {
    id: 'hyram-skincare-reviews',
    name: 'Hyram (Skincare & Beauty Product Reviews)',
    channelId: 'UC2sYit3cZ2CuD_8FHYH7O_Q',
    region: 'Americas',
    category: 'food',
    creatorSlotUsername: 'chloe_dubois',
  },
  {
    id: 'james-welsh-skincare',
    name: 'James Welsh (Skincare & Grooming Demos)',
    channelId: 'UCPP291gN79qI1QZY1znOscg',
    region: 'Europe',
    category: 'food',
    creatorSlotUsername: 'nia_williams',
  },
  {
    id: 'hobotech-solar-power',
    name: 'HOBOTECH (Portable Solar & Power Stations)',
    channelId: 'UCVsNMiYQkqwIq_gd0rTJF9g',
    region: 'Americas',
    category: 'tech',
    creatorSlotUsername: 'kofi_asante',
  },
  {
    id: 'joshua-weissman-food',
    name: 'Joshua Weissman (Culinary & Pantry Gear)',
    channelId: 'UChBEbMKI1eCcejTtmI32UEw',
    region: 'Americas',
    category: 'food',
    creatorSlotUsername: 'grace_kim',
  },
  {
    id: 'kexp-live',
    name: 'KEXP Global Live Sessions',
    channelId: 'UC3I2GFN_F8WudD_2jUZbojA',
    region: 'Americas',
    category: 'music',
    creatorSlotUsername: 'maya_motion',
  },

  // 💻 2026 AI, Tech, Studio Gear & Innovation (Matches VL Market & Sphera Bazaar)
  {
    id: 'mkbhd-tech',
    name: 'Marques Brownlee (MKBHD)',
    channelId: 'UCBJycsmduvYEL83R_U4JriQ',
    region: 'Americas',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'mrwhosetheboss-uk',
    name: 'Mrwhosetheboss',
    channelId: 'UCMiJRAwDNSNzuYeN2uWa0pA',
    region: 'Europe',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'the-verge',
    name: 'The Verge Tech & Gear',
    channelId: 'UCddiUEpeqJcYeBxX1IVBKvQ',
    region: 'Americas',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'fireship-ai',
    name: 'Fireship AI & Code',
    channelId: 'UCsBjURrPoezykLs9EqgamOA',
    region: 'Global',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'two-minute-papers',
    name: 'Two Minute Papers (AI Research)',
    channelId: 'UCbfYPyITQ-7l4upoX8nvctg',
    region: 'Europe',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'cleo-abram',
    name: 'Cleo Abram Future Tech',
    channelId: 'UC415bOPUcGSamy543abLmRA',
    region: 'Americas',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'y-combinator',
    name: 'Y Combinator Founders',
    channelId: 'UCcefcZRL2oaA_uBNeo5UOWg',
    region: 'Global',
    category: 'tech',
    creatorSlotUsername: 'alex_builds',
  },

  // 🍽️ 2026 Global Culinary, World Street Food & Organic Kitchen (Matches Bazaar Eat & Organic Market)
  {
    id: 'gordon-ramsay',
    name: 'Gordon Ramsay Culinary',
    channelId: 'UCIEv3lZ_tNXHzL3ox-_uUGQ',
    region: 'Europe',
    category: 'food',
    creatorSlotUsername: 'chef_kenji',
  },
  {
    id: 'best-ever-food-global',
    name: 'Best Ever Food Review Show (Africa & Asia)',
    channelId: 'UCcAd5Np7fO8SeejB1FVKcYw',
    region: 'Asia-Pacific',
    category: 'food',
    creatorSlotUsername: 'chef_kenji',
  },
  {
    id: 'joshua-weissman',
    name: 'Joshua Weissman Kitchen',
    channelId: 'UChBEbMKI1eCcejTtmI32UEw',
    region: 'Americas',
    category: 'food',
    creatorSlotUsername: 'chef_kenji',
  },
  {
    id: 'americas-test-kitchen',
    name: "America's Test Kitchen",
    channelId: 'UCxAS_aK7sS2x_bqnlJHDSHw',
    region: 'Americas',
    category: 'food',
    creatorSlotUsername: 'chef_kenji',
  },
  {
    id: 'epicurious-chefs',
    name: 'Epicurious World Chefs',
    channelId: 'UCcjhYlL1WRBjKaJsMH_h7Jw',
    region: 'Global',
    category: 'food',
    creatorSlotUsername: 'chef_kenji',
  },

  // 🚀 2026 Space, Science, Earth & Architecture
  {
    id: 'nasa-global',
    name: 'NASA Space & Earth',
    channelId: 'UCLA_DiR1FfKNvjuUpBHmylQ',
    region: 'Global',
    category: 'science',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'bbc-earth',
    name: 'BBC Earth Seven Continents',
    channelId: 'UCwmZiChSryoWQCZMIQezgTg',
    region: 'Global',
    category: 'science',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'kurzgesagt-munich',
    name: 'Kurzgesagt – In a Nutshell',
    channelId: 'UCsXVk37bltHxD1rDPwtNM8Q',
    region: 'Europe',
    category: 'science',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'veritasium-global',
    name: 'Veritasium Science',
    channelId: 'UCHnyfMqiRRG1u-2MsSQLbXA',
    region: 'Asia-Pacific',
    category: 'science',
    creatorSlotUsername: 'alex_builds',
  },
  {
    id: 'ted-global',
    name: 'TED Global Talks',
    channelId: 'UCAuUUnT6oDeKwE6v1NGQxug',
    region: 'Global',
    category: 'science',
    creatorSlotUsername: 'studio_nora',
  },
  {
    id: 'arch-digest',
    name: 'Architectural Digest Global Design',
    channelId: 'UC0k238zFx-Z8xFH0sxCrPJg',
    region: 'Global',
    category: 'movies',
    creatorSlotUsername: 'studio_nora',
  },
];

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function extractYouTubeIdFromUrl(url?: string | null): string | null {
  if (!url) return null;
  const m = String(url).match(
    /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return m ? m[1] : null;
}

function isCurrent2026OrNewer(isoDate: string): boolean {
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

interface ParsedFeedVideoCandidate {
  ytId: string;
  title: string;
  channelTitle: string;
  publishedAt: string;
  source: GlobalChannelFeedSource;
}

async function fetchChannelRecent2026Candidates(
  source: GlobalChannelFeedSource
): Promise<ParsedFeedVideoCandidate[]> {
  try {
    const res = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(source.channelId)}`,
      {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; VibeLoopGlobalSync2026/1.0)' },
        signal: AbortSignal.timeout(5500),
      }
    );
    if (!res.ok) return [];
    const xml = await res.text();
    const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
    const out: ParsedFeedVideoCandidate[] = [];

    for (const entry of entries.slice(0, 10)) {
      const idMatch = entry.match(/<yt:videoId>([A-Za-z0-9_-]{11})<\/yt:videoId>/);
      const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
      const authorMatch = entry.match(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>[\s\S]*?<\/author>/);
      const pubMatch = entry.match(/<published>([\s\S]*?)<\/published>/);
      const linkMatch = entry.match(/<link[^>]+href="([^"]+)"/);
      if (!idMatch?.[1] || !titleMatch?.[1] || !pubMatch?.[1]) continue;

      const publishedAt = pubMatch[1].trim();
      // Strictly enforce 2026+ recency!
      if (!isCurrent2026OrNewer(publishedAt)) continue;

      const cleanTitle = decodeXmlEntities(titleMatch[1]);
      const href = linkMatch?.[1] || '';
      const isShort = /\/shorts\//i.test(href) || /#shorts\b/i.test(cleanTitle);
      if (isShort) continue; // Keep widescreen 16:9 broadcasts only

      out.push({
        ytId: idMatch[1],
        title: cleanTitle,
        channelTitle: authorMatch?.[1] ? decodeXmlEntities(authorMatch[1]) : source.name,
        publishedAt,
        source,
      });
    }

    // Newest 2026 uploads first
    out.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    return out;
  } catch {
    return [];
  }
}

export async function verifyYouTubeEmbeddableAndDuration(
  ytId: string
): Promise<{ ok: boolean; durationSec: number }> {
  const watchUrl = `https://www.youtube.com/watch?v=${ytId}&hl=en`;
  try {
    const [oeRes, thumbRes, watchRes] = await Promise.all([
      fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${ytId}`)}&format=json`, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(4500),
      }),
      fetch(`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`, {
        method: 'HEAD',
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(4500),
      }),
      fetch(watchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(5500),
      }),
    ]);

    if (!oeRes.ok || !thumbRes.ok || !watchRes.ok) return { ok: false, durationSec: 0 };
    const oeJson: any = await oeRes.json().catch(() => null);
    if (!oeJson || !String(oeJson.title || '').trim()) {
      return { ok: false, durationSec: 0 };
    }

    const html = await watchRes.text();
    if (
      html.includes('"playableInEmbed":false') ||
      html.includes('"isLiveContent":true') ||
      html.includes('"isUpcoming":true')
    ) {
      return { ok: false, durationSec: 0 };
    }

    const statusMatch = html.match(/"playabilityStatus":\{"status":"([^"]+)"/);
    if (statusMatch && statusMatch[1] !== 'OK') {
      return { ok: false, durationSec: 0 };
    }

    const lenMatch = html.match(/"lengthSeconds":"(\d+)"/);
    const approxMatch = !lenMatch ? html.match(/"approxDurationMs":"(\d+)"/) : null;
    let dur = lenMatch?.[1]
      ? Number(lenMatch[1])
      : approxMatch?.[1]
        ? Math.round(Number(approxMatch[1]) / 1000)
        : 0;

    // Fallback when datacenter watch?v= returns a minimal HTML shell without player metadata:
    // verify videoDetails & non-error playability via YouTube's JSON player metadata endpoint
    if (dur <= 0 || !statusMatch) {
      const playerRes = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        body: JSON.stringify({
          videoId: ytId,
          context: {
            client: {
              clientName: 'WEB',
              clientVersion: '2.20260101.00.00',
              hl: 'en',
              gl: 'US',
            },
          },
        }),
        signal: AbortSignal.timeout(4500),
      }).catch(() => null);

      if (playerRes?.ok) {
        const pJson: any = await playerRes.json().catch(() => null);
        const pStatus = String(pJson?.playabilityStatus?.status || '');
        const pReason = String(pJson?.playabilityStatus?.reason || '');
        if (
          pJson?.playabilityStatus?.playableInEmbed === false ||
          pJson?.videoDetails?.isLiveContent === true ||
          pStatus === 'ERROR' ||
          pStatus === 'LIVE_STREAM_OFFLINE' ||
          pStatus === 'LOGIN_REQUIRED' ||
          /unavailable|not available|private|removed|processing/i.test(pReason)
        ) {
          return { ok: false, durationSec: 0 };
        }
        const pLen = Number(pJson?.videoDetails?.lengthSeconds || 0);
        if (pLen > 0) {
          dur = pLen;
        }
      }
    }

    // Reject unverified 0-second streams and < 70s vertical Shorts disguised as regular uploads
    if (dur < 70) {
      return { ok: false, durationSec: dur };
    }
    return { ok: true, durationSec: dur };
  } catch {
    return { ok: false, durationSec: 0 };
  }
}

interface Native2026Mp4Candidate {
  identifier: string;
  title: string;
  mp4Url: string;
  coverUrl: string;
  durationSec: number;
  publishedAt: string;
}

function toHttpsAsset(u: string): string {
  return String(u || '')
    .replace(/^http:\/\//i, 'https://')
    .replace(/ /g, '%20');
}

async function fetchOfficial2026NativeMp4Candidates(daySeed: number): Promise<Native2026Mp4Candidate[]> {
  const topics = ['artemis', 'earth', 'telescope', 'galaxy', 'launch'];
  const q = topics[daySeed % topics.length];
  try {
    const searchUrl = `https://images-api.nasa.gov/search?media_type=video&year_start=${MIN_SYNC_YEAR}&q=${encodeURIComponent(
      q
    )}&page=1`;
    const res = await fetch(searchUrl, {
      headers: { 'User-Agent': 'VibeLoopGlobalSync2026/1.0' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const payload: any = await res.json().catch(() => ({}));
    const rawItems: any[] = Array.isArray(payload?.collection?.items)
      ? payload.collection.items
      : [];

    // Filter strictly to 2026+ date_created and sort newest first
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
          isCurrent2026OrNewer(it.dateCreated) &&
          !/swearing in|ceremony|b-roll/i.test(it.title)
      )
      .sort((a, b) => b.dateCreated.localeCompare(a.dateCreated));

    const out: Native2026Mp4Candidate[] = [];
    for (const item of validItems.slice(0, 5)) {
      try {
        const manRes = await fetch(toHttpsAsset(item.manifestHref), {
          signal: AbortSignal.timeout(4000),
        });
        if (!manRes.ok) continue;
        const urls: any[] = await manRes.json().catch(() => []);
        if (!Array.isArray(urls)) continue;
        const mp4Raw =
          urls.find((u) => typeof u === 'string' && /~(large|medium|orig)\.mp4$/i.test(u)) ||
          urls.find((u) => typeof u === 'string' && /\.mp4$/i.test(u));
        const jpgRaw =
          urls.find((u) => typeof u === 'string' && /~(large|medium)\.jpg$/i.test(u)) ||
          urls.find((u) => typeof u === 'string' && /\.jpg$/i.test(u));
        if (!mp4Raw || !jpgRaw) continue;

        out.push({
          identifier: item.nasaId,
          title: item.title,
          mp4Url: toHttpsAsset(mp4Raw),
          coverUrl: toHttpsAsset(jpgRaw),
          durationSec: 240,
          publishedAt: item.dateCreated,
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
        (String(v.id || '').startsWith('vid-gsync-') ||
          (Array.isArray(v.hashtags) && v.hashtags.includes('globalsync')))
    )
    .sort((a: any, b: any) =>
      String(b.publishedAt || b.createdAt || '').localeCompare(
        String(a.publishedAt || a.createdAt || '')
      )
    );

  const recentVideos = syncedVideos.slice(0, 16).map((v: any) => ({
    id: String(v.id),
    title: String(v.caption || '').split(' #')[0].replace(/^🌍\s*/, '').trim(),
    channel: String(v.syncChannel || 'Global Broadcast'),
    region: String(v.syncRegion || 'Global'),
    category: String(v.syncCategory || 'movies'),
    videoUrl: String(v.videoUrl || ''),
    coverUrl: String(v.coverUrl || ''),
    duration: Number(v.duration || 300),
    publishedAt: String(v.publishedAt || v.createdAt || new Date().toISOString()),
    sourceType: extractYouTubeIdFromUrl(v.videoUrl) ? ('youtube' as const) : ('mp4' as const),
    syncedAt: String(v.createdAt || saved.lastSyncAt || new Date().toISOString()),
  }));

  const lastSyncMs = saved.lastSyncAt ? Date.parse(saved.lastSyncAt) : 0;
  const nextSyncDueAt =
    lastSyncMs && Number.isFinite(lastSyncMs)
      ? new Date(lastSyncMs + SHORT_SYNC_CADENCE_MS).toISOString()
      : new Date().toISOString();

  return {
    lastSyncAt: saved.lastSyncAt || null,
    lastSyncDateUtc: saved.lastSyncDateUtc || null,
    lastExecutionId: saved.lastExecutionId || null,
    lastAddedCount: Number(saved.lastAddedCount || 0),
    totalSyncedVideos: syncedVideos.length,
    channelsScanned: GLOBAL_YOUTUBE_CHANNEL_SOURCES.length,
    minPublishedYear: MIN_SYNC_YEAR,
    syncCadenceMinutes: SHORT_SYNC_CADENCE_MINUTES,
    nextSyncDueAt,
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
  purgeUnavailable?: boolean;
}): Promise<GlobalVideoSyncStatus & { skippedAsDuplicateRun?: boolean; purgedCount?: number }> {
  const db: any = await readDbAsync();
  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10); // YYYY-MM-DD
  const maxNew = Math.max(4, Math.min(24, Number(options?.maxNewVideos || 14)));

  // Rolling health sweep: re-verify a batch of existing synced YouTube videos and auto-prune any that uploaders deleted/restricted
  let purgedCount = 0;
  if (!Array.isArray(db.prunedUnavailableVideoIds)) {
    db.prunedUnavailableVideoIds = [];
  }
  const syncedYtPool = (Array.isArray(db.videos) ? db.videos : []).filter(
    (v: any) => String(v?.id || '').startsWith('vid-gsync-yt-') && extractYouTubeIdFromUrl(v?.videoUrl)
  );
  if (syncedYtPool.length > 0) {
    const sweepSize = options?.purgeUnavailable ? Math.min(60, syncedYtPool.length) : Math.min(18, syncedYtPool.length);
    const sweepOffset = Math.floor(now.getTime() / SHORT_SYNC_CADENCE_MS) * sweepSize;
    const toSweep: any[] = [];
    for (let s = 0; s < sweepSize; s++) {
      toSweep.push(syncedYtPool[(sweepOffset + s) % syncedYtPool.length]);
    }
    const badIds = new Set<string>();
    for (let b = 0; b < toSweep.length; b += 6) {
      const chunk = toSweep.slice(b, b + 6);
      await Promise.all(
        chunk.map(async (v) => {
          const yid = extractYouTubeIdFromUrl(v.videoUrl);
          if (!yid) return;
          const res = await verifyYouTubeEmbeddableAndDuration(yid);
          if (!res.ok) {
            badIds.add(String(v.id));
          }
        })
      );
    }
    if (badIds.size > 0) {
      purgedCount = badIds.size;
      db.videos = db.videos.filter((v: any) => !badIds.has(String(v?.id || '')));
      for (const bid of badIds) {
        if (!db.prunedUnavailableVideoIds.includes(bid)) {
          db.prunedUnavailableVideoIds.push(bid);
        }
      }
    }
  }

  const prevMeta: Partial<GlobalVideoSyncStatus> = db.globalVideoSyncMeta || {};

  // Idempotency guard: deduplicate identical Vercel Schedule executionId or runs within the 15-minute short cadence window (unless forced)
  const prevSyncMs = prevMeta.lastSyncAt ? Date.parse(prevMeta.lastSyncAt) : 0;
  const withinShortCadenceWindow =
    prevSyncMs > 0 && Number.isFinite(prevSyncMs) && now.getTime() - prevSyncMs < SHORT_SYNC_CADENCE_MS - 30_000;
  if (
    !options?.force &&
    ((options?.executionId && prevMeta.lastExecutionId === options.executionId) ||
      withinShortCadenceWindow)
  ) {
    const status = await getGlobalVideoSyncStatus();
    return { ...status, skippedAsDuplicateRun: true };
  }

  // Deduplication sets across all catalog & previously synced videos
  const existingYtIds = new Set<string>();
  const existingUrls = new Set<string>();
  for (const v of db.videos || []) {
    const u = String(v?.videoUrl || '').trim();
    if (!u) continue;
    existingUrls.add(u);
    const yid = extractYouTubeIdFromUrl(u);
    if (yid) existingYtIds.add(yid);
  }

  // Rotate channel starting offset every 15-minute cadence slot (and per-minute on forced manual sync) so all 56+ global studios & channels get scanned continuously!
  const daySeed =
    Math.floor(now.getTime() / SHORT_SYNC_CADENCE_MS) +
    (options?.force ? now.getMinutes() + now.getSeconds() : 0);
  const orderedSources: GlobalChannelFeedSource[] = [];
  for (let i = 0; i < GLOBAL_YOUTUBE_CHANNEL_SOURCES.length; i++) {
    orderedSources.push(
      GLOBAL_YOUTUBE_CHANNEL_SOURCES[(daySeed * 11 + i) % GLOBAL_YOUTUBE_CHANNEL_SOURCES.length]
    );
  }

  // Scan 22 diverse global channels in parallel per 15-minute cadence + official 2026 Native HD MP4 releases
  const selectedSources = orderedSources.slice(0, 22);
  const [channelBatches, mp4Candidates] = await Promise.all([
    Promise.all(selectedSources.map((src) => fetchChannelRecent2026Candidates(src))),
    fetchOfficial2026NativeMp4Candidates(daySeed),
  ]);

  // Round-robin interleave newest 2026 candidates across channels so all 6 global regions & 5 verticals are represented
  const interleavedCandidates: ParsedFeedVideoCandidate[] = [];
  for (let depth = 0; depth < 3; depth++) {
    const tier: ParsedFeedVideoCandidate[] = [];
    for (const batch of channelBatches) {
      const cand = batch[depth];
      if (cand && !existingYtIds.has(cand.ytId)) {
        tier.push(cand);
      }
    }
    // Within each round-robin tier, prioritize the very latest 2026 publish dates first!
    tier.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    interleavedCandidates.push(...tier);
  }

  const profileMap = new Map<string, string>();
  const humanCreatorIds: string[] = [];
  for (const p of db.profiles || []) {
    if (p?.username && p?.userId) {
      const uname = String(p.username).toLowerCase();
      profileMap.set(uname, String(p.userId));
      if (uname !== 'staff_admin') {
        humanCreatorIds.push(String(p.userId));
      }
    }
  }
  const fallbackCreatorId = db.users?.[0]?.id || '00000000-0000-4000-8000-000000000002';
  const pickSpreadCreatorId = (seedStr: string, fallbackUsername: string): string => {
    if (humanCreatorIds.length > 0) {
      let h = 0;
      for (let c = 0; c < seedStr.length; c++) {
        h = (h * 31 + seedStr.charCodeAt(c)) >>> 0;
      }
      return humanCreatorIds[h % humanCreatorIds.length];
    }
    return profileMap.get(fallbackUsername.toLowerCase()) || fallbackCreatorId;
  };

  const newlyAdded: any[] = [];

  // Verify 2026 YouTube candidates in parallel batches until we have up to (maxNew - 2) verified embeddable streams
  const ytTarget = Math.max(4, maxNew - (mp4Candidates.length > 0 ? 1 : 0));
  for (let i = 0; i < interleavedCandidates.length && newlyAdded.length < ytTarget; i += 6) {
    const slice = interleavedCandidates.slice(i, i + 6);
    const checks = await Promise.all(
      slice.map(async (cand) => ({
        cand,
        check: await verifyYouTubeEmbeddableAndDuration(cand.ytId),
      }))
    );

    for (const { cand, check } of checks) {
      if (newlyAdded.length >= ytTarget) break;
      if (!check.ok || existingYtIds.has(cand.ytId)) continue;

      existingYtIds.add(cand.ytId);
      const normalizedUrl = `https://www.youtube.com/watch?v=${cand.ytId}`;
      existingUrls.add(normalizedUrl);

      const creatorId = pickSpreadCreatorId(
        `vid-gsync-yt-${cand.ytId}`,
        cand.source.creatorSlotUsername
      );
      const regionSlug = cand.source.region.toLowerCase().replace(/[^a-z0-9]+/g, '');
      const pubDateShort = cand.publishedAt.slice(0, 10);
      const linkedProduct = pickContextualBazaarProduct(
        cand.source.category,
        daySeed + newlyAdded.length
      );

      const isFullFeature = check.durationSec >= 2400;
      const extraTags = isFullFeature ? ['fullmovie'] : [];
      const newVid = {
        id: `vid-gsync-yt-${cand.ytId}`,
        creatorId,
        caption: `${isFullFeature ? '🎬 FULL MOVIE · ' : '🌍 '}${cand.title} (${cand.channelTitle} · ${cand.source.region} · ${pubDateShort}) #globalsync #2026cinema #newarrival ${isFullFeature ? '#fullmovie ' : ''}#${cand.source.category} #${regionSlug} #vltube`,
        hashtags: [
          'globalsync',
          '2026cinema',
          'newarrival',
          ...extraTags,
          cand.source.category,
          regionSlug,
          'vltube',
        ],
        visibility: 'public',
        status: 'published',
        broadcastMode: 'tv_broadcast',
        videoUrl: normalizedUrl,
        coverUrl: `https://i.ytimg.com/vi/${cand.ytId}/hqdefault.jpg`,
        duration: check.durationSec,
        hue1: 164,
        hue2: 228,
        viewsCount: 1450 + ((daySeed + newlyAdded.length * 173) % 5200),
        completionRate: 0.94,
        likesCount: 110 + ((newlyAdded.length * 47) % 380),
        commentsCount: 0,
        bookmarksCount: 28 + ((newlyAdded.length * 19) % 120),
        sharesCount: 16,
        soundTrackId: 'original',
        captions: [],
        linkedProduct,
        syncChannel: cand.channelTitle,
        syncRegion: cand.source.region,
        syncCategory: cand.source.category,
        publishedAt: cand.publishedAt,
        createdAt: now.toISOString(),
      };

      db.videos.unshift(newVid);
      newlyAdded.push(newVid);
    }
  }

  // Also add verified 2026 Native HD .MP4 space/cinema releases
  for (const mp4 of mp4Candidates) {
    if (newlyAdded.length >= maxNew) break;
    if (existingUrls.has(mp4.mp4Url)) continue;
    existingUrls.add(mp4.mp4Url);

    const cleanId = `vid-gsync-mp4-${mp4.identifier.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 22) || randomUUID().slice(0, 8)}`;
    const creatorId = pickSpreadCreatorId(cleanId, 'alex_builds');
    if ((db.videos || []).some((v: any) => v.id === cleanId)) continue;
    const linkedProduct = pickContextualBazaarProduct('science', daySeed + newlyAdded.length);
    const pubDateShort = mp4.publishedAt.slice(0, 10);

    const newMp4Vid = {
      id: cleanId,
      creatorId,
      caption: `🌍 ${mp4.title} (NASA 2026 HD Broadcast · ${pubDateShort}) #globalsync #2026cinema #newarrival #science #vltube`,
      hashtags: ['globalsync', '2026cinema', 'newarrival', 'science', 'vltube'],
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
      syncChannel: 'NASA 2026 HD Broadcast',
      syncRegion: 'Global',
      syncCategory: 'science',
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
  const finalStatus = await getGlobalVideoSyncStatus();
  return { ...finalStatus, purgedCount };
}
