'use client';

import { useEffect, useMemo, useState } from 'react';
import { OMNI_WAVE2_VIDEOS } from './omni-wave2-videos';
import { OMNI_WAVE3_VIDEOS } from './omni-wave3-videos';
import { OMNI_WAVE6_ALL_PILLARS_VIDEOS } from './omni-wave6-all-pillars-videos';
import { OMNI_WAVE7_VL_MARKET_VIDEOS } from './omni-wave7-vl-market-videos';
import { KLING_WAVE8_VL_MARKET_VIDEOS } from './kling-wave8-vl-market-videos';
import { KLING_WAVE9_VL_MARKET_VIDEOS } from './kling-wave9-vl-market-videos';
import { upgradeToFastStartUrl } from './faststart-video-upgrades';
import {
  detectYouTubeProductIntent,
  scoreAdForYouTubeProductIntent,
} from './youtube-product-match-engine';

export type AdPillar = 'bazaar' | 'bazaar_eat' | 'music_books';
export type MusicBooksTargetTab = 'music' | 'audiobooks' | 'books' | 'podcasts';

export interface UniversalAdLinkedProduct {
  id: string;
  title: string;
  priceUsd: number;
  priceDisplay: string;
  isFreeMedia?: boolean;
  imageUrl: string;
  ctaText: string;
  brand: string;
  pillarBadge: string;
  sku: string;
  category?: string;
  productUrl?: string;
  adPillar: AdPillar;
  musicBooksTab?: MusicBooksTargetTab;
  musicBooksItemId?: string;
  musicBooksQuery?: string;
  eatKitchenName?: string;
}

export interface UniversalPlatformAdItem {
  id: string;
  pillar: AdPillar;
  subCategory: string;
  hasDedicatedMotionVideo: boolean;
  /** Always a real full-motion commercial MP4 URL — static picture ads are strictly prohibited across VibeLoop */
  videoUrl: string;
  showcaseAudioUrl: string;
  coverUrl: string;
  duration: number;
  caption: string;
  isSimilarProductMatch?: boolean;
  buyOursPitch?: string;
  shortRailHeader?: string;
  linkedProduct: UniversalAdLinkedProduct;
}

const STUDIO_SHOWCASE_AUDIO_TRACKS = [
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
];

/**
 * Built-in 15 Flagship Kling 4.0 & Gemini Omni 1.2 Flash 1080p Commercials from server-db.ts
 * so standalone surfaces (/music, /v/[id], etc.) always include them even without a `videos` prop.
 */
const BUILTIN_FLAGSHIP_KLING_AND_OMNI_ADS: Array<{
  id: string;
  productId: string;
  title: string;
  brand: string;
  subCategory: string;
  priceUsd: number;
  videoUrl: string;
  coverUrl: string;
  imageUrl: string;
  sku: string;
}> = [
  {
    id: 'vid-kling-prod-01',
    productId: 'st_skullcandy_7390752505913',
    title: 'SLYR® Pro Wireless',
    brand: 'Skullcandy',
    subCategory: 'tech',
    priceUsd: 124.99,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_01_slyr_headset.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_01_slyr_headset.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/slyr_headset.jpg',
    sku: 'ST_SKULLCANDY_7390752505913',
  },
  {
    id: 'vid-kling-prod-02',
    productId: 'st_keychron_9568230899801',
    title: 'Bazaar F6 Ultra SE Wireless Custom Mechanical Keypad - KAZ Edition',
    brand: 'Bazaar',
    subCategory: 'tech',
    priceUsd: 34.99,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_02_f6_keypad.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_02_f6_keypad.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/f6_keypad.jpg',
    sku: 'ST_KEYCHRON_9568230899801',
  },
  {
    id: 'vid-kling-prod-03',
    productId: 'st_ororo_8860412444854',
    title: "Men's 5-Zone Heated Tech Fleece Jacket (Apparel Only)",
    brand: 'ORORO',
    subCategory: 'threads',
    priceUsd: 159.99,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_03_heated_jacket.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_03_heated_jacket.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/heated_jacket.jpg',
    sku: 'ST_ORORO_8860412444854',
  },
  {
    id: 'vid-kling-prod-04',
    productId: 'gr_african_delight_store_15573298118892',
    title: 'Chocoluv Assorted Chocolate Variety Pack — 6 Ghanaian Bars',
    brand: 'African Delight Store',
    subCategory: 'pantry',
    priceUsd: 25.99,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_04_chocoluv_ghana.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_04_chocoluv_ghana.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/chocoluv_pack.jpg',
    sku: 'GR_AFRICAN_DELIGHT_STORE_15573298118892',
  },
  {
    id: 'vid-kling-prod-05',
    productId: 'pf_live_918',
    title: 'All-Over Print American Football Jersey',
    brand: 'Bazaar Print Studio',
    subCategory: 'arena',
    priceUsd: 55.99,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_05_football_jersey.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_05_football_jersey.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/football_jersey.jpg',
    sku: 'PF_LIVE_918',
  },
  {
    id: 'vid-omni-prod-01',
    productId: 'st_sharge_8673405829371',
    title: 'Bazaar 100W Charging Station (6-in-1)',
    brand: 'Sharge',
    subCategory: 'tech',
    priceUsd: 49.9,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p01_sharge_100w.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p01_sharge_100w.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p01_sharge_100w.jpg',
    sku: 'ST_SHARGE_8673405829371',
  },
  {
    id: 'vid-omni-prod-02',
    productId: 'st_kinto_10305748697136',
    title: 'Bazaar x Smith Teamaker — Companion Tea Set Gift Set',
    brand: 'Kinto',
    subCategory: 'pantry',
    priceUsd: 66.0,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p02_companion_tea.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p02_companion_tea.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p02_companion_tea.jpg',
    sku: 'ST_KINTO_10305748697136',
  },
  {
    id: 'vid-omni-prod-03',
    productId: 'gr_african_dream_foods_8321505132859',
    title: 'African Ghost Pepper Hot Sauce',
    brand: 'African Dream Foods',
    subCategory: 'pantry',
    priceUsd: 9.95,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p03_ghost_pepper.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p03_ghost_pepper.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p03_ghost_pepper.jpg',
    sku: 'GR_AFRICAN_DREAM_FOODS_8321505132859',
  },
  {
    id: 'vid-omni-prod-04',
    productId: 'st_homesick_10314153820222',
    title: 'Parks Project Zion Candle',
    brand: 'Homesick',
    subCategory: 'home',
    priceUsd: 34.95,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p04_zion_candle.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p04_zion_candle.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p04_zion_candle.jpg',
    sku: 'ST_HOMESICK_10314153820222',
  },
  {
    id: 'vid-omni-prod-05',
    productId: 'vr_banyan_botanicals_8495444099291',
    title: 'Hair Gloss & Growth Bundle',
    brand: 'Banyan Botanicals',
    subCategory: 'vitalroot',
    priceUsd: 86.97,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p05_hair_gloss.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p05_hair_gloss.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p05_hair_gloss.jpg',
    sku: 'VR_BANYAN_BOTANICALS_8495444099291',
  },
  {
    id: 'vid-omni-prod-06',
    productId: 'st_beardbrand_15302781993330',
    title: 'Bold Fortune Classic Beard Bundle',
    brand: 'Beardbrand',
    subCategory: 'beauty',
    priceUsd: 119.85,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p06_beard_bundle.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p06_beard_bundle.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p06_beard_bundle.jpg',
    sku: 'ST_BEARDBRAND_15302781993330',
  },
  {
    id: 'vid-omni-prod-07',
    productId: 'st_rumpl_15060354761067',
    title: 'Original Puffy Blanket - Cold Growth',
    brand: 'Rumpl',
    subCategory: 'home',
    priceUsd: 99.95,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p07_puffy_blanket.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p07_puffy_blanket.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p07_puffy_blanket.jpg',
    sku: 'ST_RUMPL_15060354761067',
  },
  {
    id: 'vid-omni-prod-08',
    productId: 'st_satechi_15558155862104',
    title: 'Slim Wireless Keypad',
    brand: 'Satechi',
    subCategory: 'tech',
    priceUsd: 39.99,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p08_slim_keypad.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p08_slim_keypad.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p08_slim_keypad.jpg',
    sku: 'ST_SATECHI_15558155862104',
  },
  {
    id: 'vid-omni-prod-09',
    productId: 'st_barefootdreams_8156289138781',
    title: 'CozyChic Lite® Cotton Ribbed Heart Button Cardigan',
    brand: 'Barefoot Dreams',
    subCategory: 'threads',
    priceUsd: 155.0,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p09_cozychic_cardigan.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p09_cozychic_cardigan.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p09_cozychic_cardigan.jpg',
    sku: 'ST_BAREFOOTDREAMS_8156289138781',
  },
  {
    id: 'vid-omni-prod-10',
    productId: 'vr_wedderspoon_10198545334519',
    title: 'USDA Certified Organic Mānuka Honey Drops | Honey',
    brand: 'Wedderspoon',
    subCategory: 'vitalroot',
    priceUsd: 10.99,
    videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p10_manuka_honey.mp4',
    coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p10_manuka_honey.jpg',
    imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p10_manuka_honey.jpg',
    sku: 'VR_WEDDERSPOON_10198545334519',
  },
];

function fnv1aHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getSessionAdSeed(): number {
  if (typeof window === 'undefined') return 1337;
  try {
    const sessRaw = localStorage.getItem('vl_cached_session_v1');
    const guestId = localStorage.getItem('vl_guest_client_id') || '';
    const sid = (sessRaw ? JSON.parse(sessRaw)?.sessionId : null) || guestId || 'vl-default-seed';
    return fnv1aHash(String(sid));
  } catch {
    return 1337;
  }
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = (seed >>> 0) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function pickAudioTrack(index: number): string {
  return STUDIO_SHOWCASE_AUDIO_TRACKS[index % STUDIO_SHOWCASE_AUDIO_TRACKS.length];
}

export function formatAdPriceLabel(lp?: Partial<UniversalAdLinkedProduct> | any): string {
  if (!lp) return '$29.99';
  if (lp.priceDisplay && typeof lp.priceDisplay === 'string') return lp.priceDisplay;
  if (lp.isFreeMedia || lp.adPillar === 'music_books' || String(lp.brand || '').startsWith('VIBELOOP ')) {
    const num = Number(lp.priceUsd || 0);
    if (num <= 0) {
      if (lp.musicBooksTab === 'books' || lp.brand === 'VIBELOOP BOOKS') return 'Read Free';
      if (lp.musicBooksTab === 'audiobooks' || lp.brand === 'VIBELOOP AUDIOBOOKS') return 'Free Audio';
      if (lp.musicBooksTab === 'podcasts' || lp.brand === 'VIBELOOP PODCASTS') return 'Free Podcast';
      return 'Free Stream';
    }
  }
  const n = Number(lp.priceUsd);
  return `$${(Number.isFinite(n) && n > 0 ? n : 29.99).toFixed(2)}`;
}

export function formatAdCtaLabel(lp?: Partial<UniversalAdLinkedProduct> | any): string {
  if (!lp) return 'Shop →';
  const pillar = resolveAdPillar(lp);
  if (pillar === 'bazaar_eat') return 'Order →';
  if (pillar === 'music_books') {
    if (lp.musicBooksTab === 'books' || lp.brand === 'VIBELOOP BOOKS') return 'Read →';
    if (lp.musicBooksTab === 'podcasts' || lp.brand === 'VIBELOOP PODCASTS') return 'Play →';
    return 'Listen →';
  }
  return 'Shop →';
}

export function resolveAdPillar(lp?: any): AdPillar {
  if (!lp) return 'bazaar';
  if (lp.adPillar === 'bazaar_eat' || String(lp.brand || '').toUpperCase() === 'BAZAAR EAT') {
    return 'bazaar_eat';
  }
  const b = String(lp.brand || '').toUpperCase();
  if (
    lp.adPillar === 'music_books' ||
    b === 'VIBELOOP MUSIC' ||
    b === 'VIBELOOP AUDIOBOOKS' ||
    b === 'VIBELOOP BOOKS' ||
    b === 'VIBELOOP PODCASTS' ||
    b.startsWith('VIBELOOP MUSIC & BOOKS')
  ) {
    return 'music_books';
  }
  return 'bazaar';
}

export function resolveAdPillarBadge(lp?: any): string {
  if (lp?.pillarBadge) return String(lp.pillarBadge);
  const pillar = resolveAdPillar(lp);
  if (pillar === 'bazaar_eat') return '🍽️ BAZAAR EAT';
  if (pillar === 'music_books') {
    if (lp?.musicBooksTab === 'books' || lp?.brand === 'VIBELOOP BOOKS') return '📚 VIBELOOP BOOKS';
    if (lp?.musicBooksTab === 'audiobooks' || lp?.brand === 'VIBELOOP AUDIOBOOKS') return '🎧 AUDIOBOOKS';
    if (lp?.musicBooksTab === 'podcasts' || lp?.brand === 'VIBELOOP PODCASTS') return '🎙️ PODCASTS';
    return '🎵 VIBELOOP MUSIC';
  }
  if (String(lp?.brand || '').toLowerCase().includes('organic')) return '🌿 ORGANIC MARKET';
  return '🛍️ VIBELOOP · BAZAAR';
}

function isCleanFullMotionAdVideoUrl(url?: string | null): boolean {
  const s = String(url || '').trim();
  if (!s || !(s.startsWith('http://') || s.startsWith('https://') || s.startsWith('/'))) {
    return false;
  }
  // Never allow legacy slideshow/bullet clips (`vibeloop-bazaar-v1/bzr_*`, `vibeloop-eats-wave4/*`, `vibeloop-organic-v1/*`)
  if (/vibeloop-bazaar-v1\/bzr_|vibeloop-eats-wave4\/|vibeloop-organic-v1\//i.test(s)) {
    return false;
  }
  return true;
}

/**
 * Builds the 100% VIDEO-ONLY full-platform ad catalog across Bazaar, Bazaar Dept,
 * Certified Organic Market, World Regional Heritage, Bazaar Eat, and Music & Books.
 * Static picture-only ads (`videoUrl: ''`) are strictly excluded!
 */
export function buildStaticUniversalAdCatalog(videos: any[] = []): UniversalPlatformAdItem[] {
  const byProdKey = new Map<string, UniversalPlatformAdItem>();
  let audioIdx = 0;

  const register = (rawItem: UniversalPlatformAdItem) => {
    // STRICT 100% VIDEO-ONLY AD ENFORCEMENT: Never register any ad without a real playing video URL!
    if (!rawItem.hasDedicatedMotionVideo || !isCleanFullMotionAdVideoUrl(rawItem.videoUrl)) return;
    const item: UniversalPlatformAdItem = {
      ...rawItem,
      videoUrl: upgradeToFastStartUrl(rawItem.videoUrl),
    };
    const key = String(item.linkedProduct.id || item.id).toLowerCase().trim();
    const titleKey = `${item.pillar}:t:${String(item.linkedProduct.title || '').toLowerCase().trim()}`;
    if (!key || !item.linkedProduct.title || !item.linkedProduct.imageUrl) return;
    if (byProdKey.has(key) || byProdKey.has(titleKey)) return;
    byProdKey.set(key, item);
    byProdKey.set(titleKey, item);
  };

  // 1. Wave 9 + Wave 8 Kling 4.0 Flash + Wave 7 VL Market + Wave 6 All-Pillars Full-Motion Video Commercials
  //    (40/40 Certified Organic + 12/12 World Heritage + 44/44 Bazaar Dept + Newly Expanded Bazaar Brands + Bazaar Eat + Music & Books)
  for (const w6 of [
    ...KLING_WAVE9_VL_MARKET_VIDEOS,
    ...KLING_WAVE8_VL_MARKET_VIDEOS,
    ...OMNI_WAVE7_VL_MARKET_VIDEOS,
    ...OMNI_WAVE6_ALL_PILLARS_VIDEOS,
  ]) {
    const img = w6.productImageUrl || w6.coverUrl;
    if (!img || !w6.videoUrl) continue;
    const price = Number(w6.priceUsd || 0);
    const priceDisplay =
      w6.priceDisplay ||
      (w6.isFreeMedia || w6.pillar === 'music_books'
        ? formatAdPriceLabel({
            adPillar: w6.pillar,
            brand: w6.brand,
            priceUsd: price,
            isFreeMedia: w6.isFreeMedia,
            musicBooksTab: w6.musicBooksTab,
          })
        : `$${(price > 0 ? price : 29.99).toFixed(2)}`);

    register({
      id: w6.id,
      pillar: w6.pillar,
      subCategory: w6.subCategory,
      hasDedicatedMotionVideo: true,
      videoUrl: w6.videoUrl,
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: w6.coverUrl || img,
      duration: Math.max(5, Math.min(20, Number(w6.duration || 10))),
      caption: `${w6.title} ${w6.brand} ${w6.subCategory} ${w6.pillarBadge}`,
      linkedProduct: {
        id: w6.productId,
        title: w6.title,
        priceUsd: price,
        priceDisplay,
        isFreeMedia: w6.isFreeMedia,
        imageUrl: img,
        ctaText: w6.ctaText || formatAdCtaLabel({ adPillar: w6.pillar, musicBooksTab: w6.musicBooksTab, brand: w6.brand }),
        brand: w6.brand,
        pillarBadge: w6.pillarBadge,
        sku: String(w6.productId || w6.id).toUpperCase(),
        category: w6.subCategory,
        adPillar: w6.pillar,
        musicBooksTab: w6.musicBooksTab,
        musicBooksItemId: w6.musicBooksItemId,
        musicBooksQuery: w6.musicBooksQuery,
        eatKitchenName: w6.eatKitchenName,
      },
    });
  }

  // 2. Built-in 15 Flagship Kling 4.0 & Gemini Omni 1080p Commercials
  for (const fk of BUILTIN_FLAGSHIP_KLING_AND_OMNI_ADS) {
    register({
      id: fk.id,
      pillar: 'bazaar',
      subCategory: fk.subCategory,
      hasDedicatedMotionVideo: true,
      videoUrl: fk.videoUrl,
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: fk.coverUrl,
      duration: 10,
      caption: `${fk.title} ${fk.brand} ${fk.subCategory}`,
      linkedProduct: {
        id: fk.productId,
        title: fk.title,
        priceUsd: fk.priceUsd,
        priceDisplay: `$${fk.priceUsd.toFixed(2)}`,
        imageUrl: fk.imageUrl,
        ctaText: 'Shop →',
        brand: fk.brand,
        pillarBadge: '🛍️ Sphera Bazaar',
        sku: fk.sku,
        category: fk.subCategory,
        adPillar: 'bazaar',
      },
    });
  }

  // 3. Wave 2 (25) & Wave 3 (23) Pure 1080p Full-Motion Flagship Bazaar Commercials
  for (const wv of [...OMNI_WAVE2_VIDEOS, ...OMNI_WAVE3_VIDEOS]) {
    const price = Number(wv.priceUsd || 29.99);
    const img = wv.productImageUrl || wv.coverUrl;
    if (!img || !wv.videoUrl) continue;
    register({
      id: wv.id,
      pillar: 'bazaar',
      subCategory: String(wv.category || 'flagship').toLowerCase(),
      hasDedicatedMotionVideo: true,
      videoUrl: wv.videoUrl,
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: wv.coverUrl || img,
      duration: 10,
      caption: `${wv.title} ${wv.brand || ''} ${wv.category || ''}`,
      linkedProduct: {
        id: String(wv.productId || wv.id),
        title: wv.title,
        priceUsd: price,
        priceDisplay: `$${price.toFixed(2)}`,
        imageUrl: img,
        ctaText: 'Shop →',
        brand: wv.brand || 'VibeLoop · Sphera Bazaar',
        pillarBadge: '🛍️ Sphera Bazaar',
        sku: String(wv.productId || wv.id).toUpperCase(),
        category: wv.category || 'Bazaar',
        adPillar: 'bazaar',
      },
    });
  }

  // 4. Any newly published seller / AI Video & Sell commercials from `videos` that have real motion MP4s
  for (const v of Array.isArray(videos) ? videos : []) {
    const id = String(v?.id || '');
    const lp = v?.linkedProduct;
    if (
      !lp?.title ||
      !isCleanFullMotionAdVideoUrl(v?.videoUrl) ||
      !(
        id.startsWith('vid-kling-') ||
        id.startsWith('vid-omni-') ||
        id.startsWith('vid-ai-sell-') ||
        String(v.videoUrl).includes('/ai-videos/')
      )
    ) {
      continue;
    }
    const pillar = resolveAdPillar(lp);
    const price = Number(lp.priceUsd || 29.99);
    const img = String(lp.imageUrl || v.coverUrl || '');
    if (!img) continue;
    register({
      id,
      pillar,
      subCategory: String(lp.category || 'flagship').toLowerCase(),
      hasDedicatedMotionVideo: true,
      videoUrl: String(v.videoUrl),
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: String(v.coverUrl || img),
      duration: Math.max(5, Math.min(25, Number(v.duration || 10))),
      caption: `${lp.title} ${v.caption || ''} ${(v.hashtags || []).join(' ')}`,
      linkedProduct: {
        id: String(lp.id || id),
        title: String(lp.title),
        priceUsd: price,
        priceDisplay: formatAdPriceLabel(lp),
        imageUrl: img,
        ctaText: formatAdCtaLabel(lp),
        brand: String(lp.brand || 'VibeLoop · Sphera Bazaar'),
        pillarBadge: resolveAdPillarBadge(lp),
        sku: String(lp.sku || lp.id || id).toUpperCase(),
        category: String(lp.category || 'Bazaar'),
        adPillar: pillar,
      },
    });
  }

  return Array.from(
    new Map(Array.from(byProdKey.values()).map((it) => [it.id, it])).values()
  );
}

// ── Singleton Session Hydration Cache for Live Seller Video Listings (Video-Only!) ──
let cachedLiveHydratedAds: UniversalPlatformAdItem[] | null = null;
let inflightHydrationPromise: Promise<UniversalPlatformAdItem[]> | null = null;
const hydrationListeners = new Set<(ads: UniversalPlatformAdItem[]) => void>();

async function fetchLiveHydratedAdsOnce(): Promise<UniversalPlatformAdItem[]> {
  if (cachedLiveHydratedAds) return cachedLiveHydratedAds;
  if (inflightHydrationPromise) return inflightHydrationPromise;

  inflightHydrationPromise = (async () => {
    const extra: UniversalPlatformAdItem[] = [];
    let audioIdx = 17;

    const mktRes = await fetch('/api/v1/market', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);

    if (mktRes?.ok) {
      const sellerProds = Array.isArray(mktRes.sellerListings) ? mktRes.sellerListings : [];
      for (const p of sellerProds) {
        // STRICT 100% VIDEO-ONLY RULE: Only hydrate live listings that carry a real clean motion videoUrl!
        const vidUrl = String(p?.videoUrl || '').trim();
        if (!isCleanFullMotionAdVideoUrl(vidUrl)) continue;
        const img = String(p?.imageUrl || '').trim();
        const title = String(p?.title || '').trim();
        if (!title || !img || !(img.startsWith('http') || img.startsWith('/'))) continue;
        const price = Number(p?.priceUsd || 29.99);
        const pid = String(p?.id || p?.sku || title);
        extra.push({
          id: `ad-live-vid-${pid}`,
          pillar: 'bazaar',
          subCategory: p?.isOrganicMarketProduct
            ? 'organic_market'
            : p?.isBazaarDeptProduct
              ? 'dept_fashion'
              : `company_${String(p?.category || 'bazaar').toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
          hasDedicatedMotionVideo: true,
          videoUrl: upgradeToFastStartUrl(vidUrl),
          showcaseAudioUrl: pickAudioTrack(audioIdx++),
          coverUrl: img,
          duration: 10,
          caption: `${title} ${p?.brand || ''} ${p?.companyCategory || ''} ${p?.category || ''} ${p?.specs || ''}`,
          linkedProduct: {
            id: pid,
            title,
            priceUsd: price,
            priceDisplay: `$${price.toFixed(2)}`,
            imageUrl: img,
            ctaText: 'Shop →',
            brand: String(p?.brand || 'Sphera Bazaar'),
            pillarBadge: p?.isOrganicMarketProduct
              ? '🌿 Certified Organic'
              : p?.isBazaarDeptProduct
                ? '👗 Bazaar Dept'
                : `🛍️ ${String(p?.brand || 'Sphera Bazaar').slice(0, 22)}`,
            sku: String(p?.sku || pid).toUpperCase(),
            category: String(p?.category || p?.companyCategory || 'Bazaar'),
            productUrl: typeof p?.productUrl === 'string' ? p.productUrl : undefined,
            adPillar: 'bazaar',
          },
        });
      }
    }

    cachedLiveHydratedAds = extra;
    hydrationListeners.forEach((fn) => fn(extra));
    return extra;
  })().catch(() => {
    inflightHydrationPromise = null;
    return [];
  });

  return inflightHydrationPromise;
}

/**
 * React hook returning the full session-permuted 100% VIDEO-ONLY universal ad inventory across
 * Bazaar (Sphera-Bazaar, Bazaar Dept, Certified Organic, World Regional), Bazaar Eat, and Music & Books.
 */
export function useUniversalPlatformAdPool(videos: any[] = []): UniversalPlatformAdItem[] {
  const [liveExtra, setLiveExtra] = useState<UniversalPlatformAdItem[]>(
    () => cachedLiveHydratedAds || []
  );

  useEffect(() => {
    let mounted = true;
    const listener = (items: UniversalPlatformAdItem[]) => {
      if (mounted) setLiveExtra(items);
    };
    hydrationListeners.add(listener);
    if (!cachedLiveHydratedAds) {
      void fetchLiveHydratedAdsOnce().then((items) => {
        if (mounted && items.length > 0) setLiveExtra(items);
      });
    }
    return () => {
      mounted = false;
      hydrationListeners.delete(listener);
    };
  }, []);

  return useMemo(() => {
    const base = buildStaticUniversalAdCatalog(videos);
    const mergedByProd = new Map<string, UniversalPlatformAdItem>();
    const mergedByTitle = new Set<string>();

    for (const item of [...base, ...liveExtra]) {
      if (!isCleanFullMotionAdVideoUrl(item.videoUrl)) continue;
      const pKey = String(item.linkedProduct.id || item.id).toLowerCase().trim();
      const tKey = `${item.pillar}:${String(item.linkedProduct.title || '').toLowerCase().trim()}`;
      if (!pKey || mergedByProd.has(pKey) || mergedByTitle.has(tKey)) continue;
      mergedByProd.set(pKey, item);
      mergedByTitle.add(tKey);
    }

    const seed = getSessionAdSeed();
    const all = Array.from(mergedByProd.values());

    // Interleave session-shuffled Bazaar, Bazaar Eat, and Music & Books video commercials!
    const bazaarPool = deterministicShuffle(
      all.filter((a) => a.pillar === 'bazaar'),
      seed ^ 0x11a3
    );
    const eatPool = deterministicShuffle(
      all.filter((a) => a.pillar === 'bazaar_eat'),
      seed ^ 0x33c5
    );
    const mbPool = deterministicShuffle(
      all.filter((a) => a.pillar === 'music_books'),
      seed ^ 0x44d6
    );

    const interleaved: UniversalPlatformAdItem[] = [];
    let iBzr = 0;
    let iEat = 0;
    let iMb = 0;
    const total = bazaarPool.length + eatPool.length + mbPool.length;

    while (interleaved.length < total) {
      const before = interleaved.length;
      if (iBzr < bazaarPool.length) interleaved.push(bazaarPool[iBzr++]);
      if (iBzr < bazaarPool.length) interleaved.push(bazaarPool[iBzr++]);
      if (iEat < eatPool.length) interleaved.push(eatPool[iEat++]);
      if (iBzr < bazaarPool.length) interleaved.push(bazaarPool[iBzr++]);
      if (iMb < mbPool.length) interleaved.push(mbPool[iMb++]);
      if (interleaved.length === before) break;
    }

    return interleaved;
  }, [videos, liveExtra]);
}

/**
 * Picks a balanced, non-repetitive 3-video lineup for Side Ad Rails, Outro Grids, and Companion Strips
 * that contextually spreads Bazaar, Bazaar Eat, and Music & Books video commercials where appropriate!
 */
export function pickBalancedContextualAdTrio(params: {
  pool: UniversalPlatformAdItem[];
  contextText?: string;
  stepOffset?: number;
  excludeIds?: string[];
  primarySpot?: any | null;
}): UniversalPlatformAdItem[] {
  const {
    pool,
    contextText = '',
    stepOffset = 0,
    excludeIds = [],
    primarySpot = null,
  } = params;
  if (!Array.isArray(pool) || pool.length === 0) return [];

  const videoOnlyPool = pool.filter((a) => Boolean(a?.videoUrl));
  if (videoOnlyPool.length === 0) return [];

  const excluded = new Set(excludeIds.map((x) => String(x || '').toLowerCase()).filter(Boolean));
  const ctx = contextText.toLowerCase();

  const isCulinaryCtx = /food|cook|chef|eat|kitchen|recipe|restaurant|jollof|comedy|family|lifestyle|dinner|lunch/.test(ctx);
  const isMusicOrBookCtx = /music|song|concert|dance|afro|amapiano|jazz|podcast|book|read|story|history|education|documentary|interview|business|founder/.test(ctx);
  const isTechOrSciFiCtx = /tech|ai|scifi|space|cyber|robot|code|gaming|gadget|future/.test(ctx);
  const isFashionOrDramaCtx = /fashion|style|romance|drama|luxury|beauty|glow|design|art/.test(ctx);

  const bazaarItems = videoOnlyPool.filter(
    (a) => a.pillar === 'bazaar' && !excluded.has(a.id.toLowerCase())
  );
  const eatItems = videoOnlyPool.filter(
    (a) => a.pillar === 'bazaar_eat' && !excluded.has(a.id.toLowerCase())
  );
  const mbItems = videoOnlyPool.filter(
    (a) => a.pillar === 'music_books' && !excluded.has(a.id.toLowerCase())
  );

  const pickMatching = (
    list: UniversalPlatformAdItem[],
    offset: number,
    usedIds: Set<string>,
    usedSubCats: Set<string>,
    preferRe?: RegExp
  ): UniversalPlatformAdItem | null => {
    if (list.length === 0) return null;
    const preferred = preferRe
      ? list.filter((it) => preferRe.test(`${it.caption} ${it.subCategory}`))
      : [];
    const searchOrder = preferred.length >= 2 ? [...preferred, ...list] : list;
    const start = Math.abs(offset) % searchOrder.length;

    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < searchOrder.length; k++) {
        const cand = searchOrder[(start + k) % searchOrder.length];
        const pid = String(cand.linkedProduct.id || cand.id).toLowerCase();
        if (usedIds.has(pid)) continue;
        if (pass === 0 && usedSubCats.has(cand.subCategory)) continue;
        usedIds.add(pid);
        usedSubCats.add(cand.subCategory);
        return cand;
      }
    }
    return null;
  };

  const result: UniversalPlatformAdItem[] = [];
  const usedIds = new Set<string>();
  const usedSubCats = new Set<string>();

  if (primarySpot?.linkedProduct?.title && primarySpot?.videoUrl) {
    const pid = String(primarySpot.linkedProduct.id || primarySpot.id).toLowerCase();
    usedIds.add(pid);
    if (primarySpot.subCategory) usedSubCats.add(primarySpot.subCategory);
    result.push(primarySpot);
  }

  // YouTube-to-Sphera-Bazaar "Similar Product · Buy Ours" Intent Matcher:
  // Whenever a YouTube video showcases, reviews, unboxes, or advertises a product/category,
  // prioritize OUR closest similar Sphera Bazaar / Organic Market / Bazaar Eat / Music & Books commercials!
  const ytProductIntent = detectYouTubeProductIntent(contextText);
  if (ytProductIntent.matched && result.length < 3) {
    const scoredSimilar = videoOnlyPool
      .filter((a) => !excluded.has(a.id.toLowerCase()))
      .map((item, idx) => ({
        item,
        idx,
        simScore: scoreAdForYouTubeProductIntent(item, ytProductIntent, contextText),
      }))
      .filter((x) => x.simScore >= 45)
      .sort((a, b) => b.simScore - a.simScore || a.idx - b.idx);

    if (scoredSimilar.length > 0) {
      // Allow clicking "↻ Next 3" to cycle cleanly across the top similar matches
      const windowSize = Math.min(scoredSimilar.length, 15);
      const startSlot = Math.abs(stepOffset) % windowSize;
      for (let k = 0; k < windowSize && result.length < 3; k++) {
        const cand = scoredSimilar[(startSlot + k) % windowSize].item;
        const pid = String(cand.linkedProduct.id || cand.id).toLowerCase();
        if (usedIds.has(pid)) continue;
        usedIds.add(pid);
        usedSubCats.add(cand.subCategory);
        result.push({
          ...cand,
          isSimilarProductMatch: true,
          buyOursPitch: ytProductIntent.buyOursHeadline,
          shortRailHeader: ytProductIntent.shortRailHeader,
        });
      }
    }
  }

  const bazaarPreferRe = isCulinaryCtx
    ? /organic|kitchen|home|tea|honey|chai|ceramic|dinner/i
    : isTechOrSciFiCtx
      ? /tech|wireless|charger|keyboard|headset|audio|camera|mic/i
      : isFashionOrDramaCtx
        ? /dept_|fashion|sweater|dress|silk|beauty|shea|world_regional/i
        : undefined;

  const mbPreferRe = isTechOrSciFiCtx
    ? /scifi|science|podcast|wealth|business|lofi/i
    : isCulinaryCtx
      ? /lifestyle|afrobeats|global_hits|acoustic/i
      : isMusicOrBookCtx
        ? /music|audiobook|book_|podcast/i
        : undefined;

  const stepParity = Math.abs(Math.floor(stepOffset / 3)) % 3;
  let desiredPillars: AdPillar[];
  if (isCulinaryCtx) {
    desiredPillars = ['bazaar_eat', 'bazaar', stepParity === 1 ? 'music_books' : 'bazaar'];
  } else if (isMusicOrBookCtx) {
    desiredPillars = ['music_books', 'bazaar', stepParity === 0 ? 'bazaar_eat' : 'bazaar'];
  } else {
    desiredPillars =
      stepParity === 0
        ? ['bazaar', 'bazaar', 'bazaar_eat']
        : stepParity === 1
          ? ['bazaar', 'bazaar', 'music_books']
          : ['bazaar', 'bazaar_eat', 'music_books'];
  }

  for (let slot = 0; slot < desiredPillars.length && result.length < 3; slot++) {
    const p = desiredPillars[slot];
    const picked =
      p === 'bazaar_eat'
        ? pickMatching(eatItems, stepOffset + slot * 7, usedIds, usedSubCats)
        : p === 'music_books'
          ? pickMatching(mbItems, stepOffset + slot * 11, usedIds, usedSubCats, mbPreferRe)
          : pickMatching(bazaarItems, stepOffset + slot * 13, usedIds, usedSubCats, slot === 0 ? bazaarPreferRe : undefined);
    if (picked) result.push(picked);
  }

  if (result.length < 3) {
    for (let k = 0; k < videoOnlyPool.length && result.length < 3; k++) {
      const cand = videoOnlyPool[(Math.abs(stepOffset) + k) % videoOnlyPool.length];
      const pid = String(cand.linkedProduct.id || cand.id).toLowerCase();
      if (!excluded.has(cand.id.toLowerCase()) && !usedIds.has(pid)) {
        usedIds.add(pid);
        result.push(cand);
      }
    }
  }

  return result;
}

/**
 * Universal 1-Click Destination Router for ANY advertised offering:
 * - Bazaar Eat -> opens `bazaar_eat` tab
 * - Music & Books -> opens `music_books` tab directly on the exact sub-tab & item/query
 * - Bazaar / Organic / Dept / 55-Company -> opens VL Market / Quick Buy
 */
export function routeUniversalAdDestination(
  rawProdOrAd: any,
  handlers: {
    onSelectView?: (view: any) => void;
    onOpenBazaarProduct?: (prod: any) => void;
  }
): boolean {
  const lp = rawProdOrAd?.linkedProduct || rawProdOrAd;
  if (!lp) return false;
  const pillar = resolveAdPillar(lp);

  if (pillar === 'bazaar_eat') {
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(
          'vl_bazaar_eat_focus',
          JSON.stringify({
            id: lp.id || '',
            title: lp.title || '',
            kitchenName: lp.eatKitchenName || '',
          })
        );
      } catch {}
    }
    if (handlers.onSelectView) {
      handlers.onSelectView('bazaar_eat');
      return true;
    }
    if (typeof window !== 'undefined') {
      window.location.href = '/?view=bazaar_eat';
      return true;
    }
  }

  if (pillar === 'music_books') {
    const focusPayload = {
      tab: (lp.musicBooksTab ||
        (String(lp.brand || '').includes('BOOK') && !String(lp.brand || '').includes('AUDIO')
          ? 'books'
          : String(lp.brand || '').includes('AUDIO')
            ? 'audiobooks'
            : String(lp.brand || '').includes('PODCAST')
              ? 'podcasts'
              : 'music')) as MusicBooksTargetTab,
      itemId: String(lp.musicBooksItemId || lp.id || ''),
      query: String(lp.musicBooksQuery || lp.title || ''),
      title: String(lp.title || ''),
    };
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('vl_music_books_focus', JSON.stringify(focusPayload));
        window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent('vl:music-books-focus', { detail: focusPayload }));
        }, 80);
      } catch {}
    }
    if (handlers.onSelectView) {
      handlers.onSelectView('music_books');
      return true;
    }
    if (typeof window !== 'undefined') {
      window.location.href = '/?view=music_books';
      return true;
    }
  }

  if (handlers.onOpenBazaarProduct) {
    handlers.onOpenBazaarProduct(lp);
    return true;
  }
  return false;
}
