'use client';

import { useEffect, useMemo, useState } from 'react';
import { OMNI_WAVE2_VIDEOS } from './omni-wave2-videos';
import { OMNI_WAVE3_VIDEOS } from './omni-wave3-videos';
import { BAZAAR_CATALOG_VIDEOS } from './bazaar-catalog-videos';
import { BAZAAR_DEPT_MARKET_PRODUCTS } from './bazaar-dept-catalog';
import { ORGANIC_MARKET_PRODUCTS } from './organic-market-catalog';
import { WORLD_REGIONAL_MARKET_PRODUCTS } from './global-locales';
import { EATS_WAVE4_VIDEOS } from './eats-wave4-videos';
import {
  CURATED_BOOKS_LIBRARY,
  EXPANDED_AUDIOBOOK_GENRES,
  EXPANDED_MUSIC_GENRES,
  FULL_LENGTH_FEATURED_TRACKS,
} from './music-books-catalog';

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
  /** Non-empty ONLY for pure 1080p zero-text motion commercials; '' for high-res studio showcase items */
  videoUrl: string;
  /** Clean instrumental studio bed played during full-stage showcase spots when unmuted */
  showcaseAudioUrl: string;
  coverUrl: string;
  duration: number;
  caption: string;
  linkedProduct: UniversalAdLinkedProduct;
}

const STUDIO_SHOWCASE_AUDIO_TRACKS = [
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
];

const MUSIC_GENRE_ARTWORKS: Record<string, string> = {
  afrobeats: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=640&q=80',
  amapiano: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=640&q=80',
  global_hits: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=640&q=80',
  rnb_soul: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=640&q=80',
  gospel: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=640&q=80',
  hiphop: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=640&q=80',
  reggae: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=640&q=80',
  latin: 'https://images.unsplash.com/photo-1504609773096-104ff2c73ba4?w=640&q=80',
  jazz_lounge: 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=640&q=80',
  lofi_focus: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=640&q=80',
  country: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=640&q=80',
  edm_dance: 'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=640&q=80',
  kpop: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=640&q=80',
  classical: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=640&q=80',
  workout: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=640&q=80',
  acoustic: 'https://images.unsplash.com/photo-1485579149621-3123dd979885?w=640&q=80',
};

const AUDIOBOOK_GENRE_ARTWORKS: Record<string, string> = {
  bestsellers: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=640&q=80',
  business: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=640&q=80',
  biography: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=640&q=80',
  psychology: 'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?w=640&q=80',
  mystery: 'https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=640&q=80',
  scifi: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=640&q=80',
  african_global: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=640&q=80',
  spirituality: 'https://images.unsplash.com/photo-1490730141103-6cac27aaab94?w=640&q=80',
  health: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=640&q=80',
  classics_audio: 'https://images.unsplash.com/photo-1476275466078-4007374efbbe?w=640&q=80',
};

const VIBELOOP_PODCAST_SHOWS = [
  {
    id: 'pod-briefing-room',
    title: 'VibeLoop Briefing Room — Global Tech, AI & Creator Economy',
    host: 'VibeLoop Original Podcast',
    cover: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=640&q=80',
  },
  {
    id: 'pod-creative-signal',
    title: 'Creative Signal Podcast — Filmmaking, Music & Digital Storytelling',
    host: 'VibeLoop Original Podcast',
    cover: 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=640&q=80',
  },
  {
    id: 'pod-shipped-scaled',
    title: 'Shipped & Scaled — Founders, Commerce & Cross-Border Growth',
    host: 'VibeLoop Original Podcast',
    cover: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=640&q=80',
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

/**
 * Builds the static full-platform ad catalog (~400+ built-in items across Bazaar, Bazaar Dept,
 * Organic Market, World Regional, Bazaar Eat, and Music & Books) before live API hydration adds
 * the remaining 55-Company SKUs and live Bazaar Eat dishes.
 */
export function buildStaticUniversalAdCatalog(videos: any[] = []): UniversalPlatformAdItem[] {
  const byProdKey = new Map<string, UniversalPlatformAdItem>();
  let audioIdx = 0;

  const register = (item: UniversalPlatformAdItem) => {
    const key = String(item.linkedProduct.id || item.id).toLowerCase().trim();
    const titleKey = `t:${String(item.linkedProduct.title || '').toLowerCase().trim()}`;
    if (!key || !item.linkedProduct.title || !item.linkedProduct.imageUrl) return;
    const existing = byProdKey.get(key) || byProdKey.get(titleKey);
    if (existing) {
      // Keep dedicated 1080p motion commercial if one exists
      if (!existing.hasDedicatedMotionVideo && item.hasDedicatedMotionVideo) {
        byProdKey.set(key, item);
        byProdKey.set(titleKey, item);
      }
      return;
    }
    byProdKey.set(key, item);
    byProdKey.set(titleKey, item);
  };

  // 1A. Pure 1080p Full-Motion Flagship Bazaar Commercials (Wave 2 & Wave 3 + Kling/Omni from videos)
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

  for (const v of Array.isArray(videos) ? videos : []) {
    const id = String(v?.id || '');
    const lp = v?.linkedProduct;
    if (
      !lp?.title ||
      !v?.videoUrl ||
      !(
        id.startsWith('vid-kling-prod-') ||
        id.startsWith('vid-omni-w3-') ||
        id.startsWith('vid-omni-prod-') ||
        id.startsWith('vid-omni-w2-')
      )
    ) {
      continue;
    }
    const price = Number(lp.priceUsd || 29.99);
    const img = String(lp.imageUrl || v.coverUrl || '');
    if (!img) continue;
    register({
      id,
      pillar: 'bazaar',
      subCategory: String(lp.category || 'flagship').toLowerCase(),
      hasDedicatedMotionVideo: true,
      videoUrl: String(v.videoUrl),
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: String(v.coverUrl || img),
      duration: Math.max(8, Math.min(20, Number(v.duration || 10))),
      caption: `${lp.title} ${v.caption || ''} ${(v.hashtags || []).join(' ')}`,
      linkedProduct: {
        id: String(lp.id || id),
        title: String(lp.title),
        priceUsd: price,
        priceDisplay: `$${price.toFixed(2)}`,
        imageUrl: img,
        ctaText: 'Shop →',
        brand: String(lp.brand || 'VibeLoop · Sphera Bazaar'),
        pillarBadge: '🛍️ Sphera Bazaar',
        sku: String(lp.sku || lp.id || id).toUpperCase(),
        category: String(lp.category || 'Bazaar'),
        adPillar: 'bazaar',
      },
    });
  }

  // 1B. ALL 190 Sphera-Bazaar Products (high-res studio product photography — no burnt-in bullet MP4s!)
  for (const bz of BAZAAR_CATALOG_VIDEOS) {
    const img = bz.productImageUrl || bz.coverUrl;
    if (!img || !bz.title) continue;
    const price = Number(bz.priceUsd || 29.99);
    register({
      id: `ad-bzr-${bz.productId || bz.id}`,
      pillar: 'bazaar',
      subCategory: `bazaar_${String(bz.category || 'general').toLowerCase()}`,
      hasDedicatedMotionVideo: false,
      videoUrl: '',
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: img,
      duration: 9,
      caption: `${bz.title} ${bz.categoryLabel || ''} ${(bz.hashtags || []).join(' ')}`,
      linkedProduct: {
        id: String(bz.productId || bz.id),
        title: bz.title,
        priceUsd: price,
        priceDisplay: `$${price.toFixed(2)}`,
        imageUrl: img,
        ctaText: 'Shop →',
        brand: bz.brand && bz.brand !== 'Bazaar' ? bz.brand : 'Sphera Bazaar',
        pillarBadge: `🛍️ ${bz.categoryLabel || 'Sphera Bazaar'}`,
        sku: String(bz.productId || bz.id).toUpperCase(),
        category: bz.categoryLabel || bz.category,
        productUrl: bz.productLink,
        adPillar: 'bazaar',
      },
    });
  }

  // 1C. ALL 44 Bazaar Dept Fashion, Sweaters, Apparel & Accessories Products
  for (const dp of BAZAAR_DEPT_MARKET_PRODUCTS) {
    if (!dp.imageUrl || !dp.title) continue;
    const price = Number(dp.priceUsd || 29.99);
    register({
      id: `ad-dept-${dp.id}`,
      pillar: 'bazaar',
      subCategory: `dept_${String(dp.deptGroup || 'fashion').toLowerCase()}`,
      hasDedicatedMotionVideo: false,
      videoUrl: '',
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: dp.imageUrl,
      duration: 9,
      caption: `${dp.title} ${dp.companyCategory || ''} ${dp.specs || ''} fashion apparel clothing`,
      linkedProduct: {
        id: dp.id,
        title: dp.title,
        priceUsd: price,
        priceDisplay: `$${price.toFixed(2)}`,
        imageUrl: dp.imageUrl,
        ctaText: 'Shop →',
        brand: dp.brand || 'Bazaar Dept · Studio',
        pillarBadge: '👗 Bazaar Dept',
        sku: dp.sku || dp.id.toUpperCase(),
        category: dp.companyCategory || 'Bazaar Dept',
        productUrl: dp.productUrl,
        adPillar: 'bazaar',
      },
    });
  }

  // 1D. ALL 40 GreenLeaf Certified Organic Market SKUs
  for (const org of ORGANIC_MARKET_PRODUCTS) {
    if (!org.imageUrl || !org.title) continue;
    const price = Number(org.priceUsd || 9.99);
    register({
      id: `ad-org-${org.id}`,
      pillar: 'bazaar',
      subCategory: 'organic_market',
      hasDedicatedMotionVideo: false,
      videoUrl: '',
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: org.imageUrl,
      duration: 9,
      caption: `${org.title} ${org.companyCategory || ''} ${org.specs || ''} organic healthy grocery food`,
      linkedProduct: {
        id: org.id,
        title: org.title,
        priceUsd: price,
        priceDisplay: `$${price.toFixed(2)}`,
        imageUrl: org.imageUrl,
        ctaText: 'Shop →',
        brand: org.brand || 'GreenLeaf Organic Market',
        pillarBadge: '🌿 Certified Organic',
        sku: org.sku || org.id.toUpperCase(),
        category: 'Organic Market',
        productUrl: org.productUrl,
        adPillar: 'bazaar',
      },
    });
  }

  // 1E. ALL World Regional Market Heritage Products (Ghana, Japan, Italy, France, Korea, Nigeria, etc.)
  for (const wp of WORLD_REGIONAL_MARKET_PRODUCTS) {
    if (!wp.imageUrl || !wp.title) continue;
    const price = Number(wp.priceUsd || 32.0);
    register({
      id: `ad-world-${wp.id}`,
      pillar: 'bazaar',
      subCategory: 'world_regional',
      hasDedicatedMotionVideo: false,
      videoUrl: '',
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: wp.imageUrl,
      duration: 9,
      caption: `${wp.title} ${wp.companyCategory || ''} ${wp.originLabel || ''} ${wp.specs || ''}`,
      linkedProduct: {
        id: wp.id,
        title: wp.title,
        priceUsd: price,
        priceDisplay: `$${price.toFixed(2)}`,
        imageUrl: wp.imageUrl,
        ctaText: 'Shop →',
        brand: wp.brand || 'Bazaar World Heritage',
        pillarBadge: wp.originLabel ? `${wp.originLabel} · Bazaar` : '🌍 Global Bazaar',
        sku: wp.sku || wp.id.toUpperCase(),
        category: wp.companyCategory || 'Global World',
        productUrl: wp.productUrl,
        adPillar: 'bazaar',
      },
    });
  }

  // 2. BAZAAR EAT — Partner Restaurants, Local Kitchens & Signature Dishes
  for (const eat of EATS_WAVE4_VIDEOS) {
    const img = eat.productImageUrl || eat.coverUrl;
    if (!img || !eat.title) continue;
    const price = Number(eat.priceUsd || 16.0);
    const kitchenName = eat.title.split('—')[0]?.trim() || eat.title;
    register({
      id: `ad-eat-${eat.productId || eat.id}`,
      pillar: 'bazaar_eat',
      subCategory: 'bazaar_eat_dish',
      hasDedicatedMotionVideo: false,
      videoUrl: '',
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: img,
      duration: 9,
      caption: `${eat.title} Bazaar Eat fresh local restaurant food delivery dinner lunch jollof cuisine`,
      linkedProduct: {
        id: String(eat.productId || eat.id),
        title: eat.title,
        priceUsd: price,
        priceDisplay: `$${price.toFixed(2)}`,
        imageUrl: img,
        ctaText: 'Order →',
        brand: 'BAZAAR EAT',
        pillarBadge: '🍽️ Bazaar Eat',
        sku: String(eat.productId || eat.id).toUpperCase(),
        category: 'Bazaar Eat · Hot Delivery',
        adPillar: 'bazaar_eat',
        eatKitchenName: kitchenName,
      },
    });
  }

  // 3A. MUSIC & BOOKS — Full-Length Studio Music Tracks & 16 Global Music Radio Channels
  for (const tr of FULL_LENGTH_FEATURED_TRACKS) {
    if (!tr.artwork || !tr.title) continue;
    register({
      id: `ad-mb-track-${tr.id}`,
      pillar: 'music_books',
      subCategory: 'music_track',
      hasDedicatedMotionVideo: false,
      videoUrl: '',
      showcaseAudioUrl: tr.previewUrl || pickAudioTrack(audioIdx++),
      coverUrl: tr.artwork,
      duration: 9,
      caption: `${tr.title} ${tr.artist} VibeLoop Music full track stream concert audio beats`,
      linkedProduct: {
        id: `mb-track-${tr.id}`,
        title: `🎵 ${tr.title} — ${tr.artist}`,
        priceUsd: 0,
        priceDisplay: 'Free Stream',
        isFreeMedia: true,
        imageUrl: tr.artwork,
        ctaText: 'Listen →',
        brand: 'VIBELOOP MUSIC',
        pillarBadge: '🎵 Music & Charts',
        sku: tr.id.toUpperCase(),
        category: 'Music & Books',
        adPillar: 'music_books',
        musicBooksTab: 'music',
        musicBooksItemId: tr.id,
        musicBooksQuery: tr.title,
      },
    });
  }

  for (const mg of EXPANDED_MUSIC_GENRES) {
    const cleanLabel = mg.label.replace(/^[^\wA-Za-z]+/, '').trim();
    const art = MUSIC_GENRE_ARTWORKS[mg.id] || FULL_LENGTH_FEATURED_TRACKS[0].artwork;
    register({
      id: `ad-mb-mgenre-${mg.id}`,
      pillar: 'music_books',
      subCategory: 'music_channel',
      hasDedicatedMotionVideo: false,
      videoUrl: '',
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: art,
      duration: 9,
      caption: `${mg.label} ${(mg.queries || []).join(' ')} music radio streaming hits`,
      linkedProduct: {
        id: `mb-mgenre-${mg.id}`,
        title: `${mg.label} Radio · Stream Unlimited on Music & Books`,
        priceUsd: 0,
        priceDisplay: 'Free Stream',
        isFreeMedia: true,
        imageUrl: art,
        ctaText: 'Listen →',
        brand: 'VIBELOOP MUSIC',
        pillarBadge: '🎵 Music & Charts',
        sku: `VL-MUS-${mg.id.toUpperCase()}`,
        category: 'Music & Books',
        adPillar: 'music_books',
        musicBooksTab: 'music',
        musicBooksItemId: mg.id,
        musicBooksQuery: cleanLabel,
      },
    });
  }

  // 3B. MUSIC & BOOKS — 10 Spoken Audiobook Channels
  for (const ag of EXPANDED_AUDIOBOOK_GENRES) {
    const cleanLabel = ag.label.replace(/^[^\wA-Za-z]+/, '').trim();
    const art = AUDIOBOOK_GENRE_ARTWORKS[ag.id] || AUDIOBOOK_GENRE_ARTWORKS.bestsellers;
    register({
      id: `ad-mb-agenre-${ag.id}`,
      pillar: 'music_books',
      subCategory: 'audiobook_channel',
      hasDedicatedMotionVideo: false,
      videoUrl: '',
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: art,
      duration: 9,
      caption: `${ag.label} ${(ag.queries || []).join(' ')} spoken audiobook narration mindset leadership`,
      linkedProduct: {
        id: `mb-agenre-${ag.id}`,
        title: `${ag.label} — Spoken Audiobooks on VibeLoop`,
        priceUsd: 0,
        priceDisplay: 'Free Audio',
        isFreeMedia: true,
        imageUrl: art,
        ctaText: 'Listen →',
        brand: 'VIBELOOP AUDIOBOOKS',
        pillarBadge: '🎧 Spoken Audiobooks',
        sku: `VL-AUD-${ag.id.toUpperCase()}`,
        category: 'Music & Books',
        adPillar: 'music_books',
        musicBooksTab: 'audiobooks',
        musicBooksItemId: ag.id,
        musicBooksQuery: cleanLabel,
      },
    });
  }

  // 3C. MUSIC & BOOKS — ALL 64+ Curated Books & World Classics
  for (const bk of CURATED_BOOKS_LIBRARY) {
    if (!bk.cover || !bk.title) continue;
    register({
      id: `ad-mb-book-${bk.id}`,
      pillar: 'music_books',
      subCategory: `book_${String(bk.category || 'classic').toLowerCase()}`,
      hasDedicatedMotionVideo: false,
      videoUrl: '',
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: bk.cover,
      duration: 9,
      caption: `${bk.title} ${bk.author} ${bk.category} ${bk.summary || ''} book read classic literature`,
      linkedProduct: {
        id: `mb-book-${bk.id}`,
        title: `📚 "${bk.title}" by ${bk.author}`,
        priceUsd: 0,
        priceDisplay: 'Read Free',
        isFreeMedia: true,
        imageUrl: bk.cover,
        ctaText: 'Read →',
        brand: 'VIBELOOP BOOKS',
        pillarBadge: '📚 Books & Classics',
        sku: `VL-BOOK-${bk.id.toUpperCase()}`,
        category: 'Music & Books',
        adPillar: 'music_books',
        musicBooksTab: 'books',
        musicBooksItemId: bk.id,
        musicBooksQuery: bk.title,
      },
    });
  }

  // 3D. MUSIC & BOOKS — VibeLoop Original Podcasts
  for (const pod of VIBELOOP_PODCAST_SHOWS) {
    register({
      id: `ad-mb-pod-${pod.id}`,
      pillar: 'music_books',
      subCategory: 'podcast_show',
      hasDedicatedMotionVideo: false,
      videoUrl: '',
      showcaseAudioUrl: pickAudioTrack(audioIdx++),
      coverUrl: pod.cover,
      duration: 9,
      caption: `${pod.title} ${pod.host} podcast episode interview creators tech`,
      linkedProduct: {
        id: `mb-pod-${pod.id}`,
        title: `🎙️ ${pod.title}`,
        priceUsd: 0,
        priceDisplay: 'Free Podcast',
        isFreeMedia: true,
        imageUrl: pod.cover,
        ctaText: 'Play →',
        brand: 'VIBELOOP PODCASTS',
        pillarBadge: '🎙️ Podcasts',
        sku: pod.id.toUpperCase(),
        category: 'Music & Books',
        adPillar: 'music_books',
        musicBooksTab: 'podcasts',
        musicBooksItemId: pod.id,
        musicBooksQuery: pod.title,
      },
    });
  }

  return Array.from(
    new Map(Array.from(byProdKey.values()).map((it) => [it.id, it])).values()
  );
}

// ── Singleton Session Hydration Cache for Live /api/v1/market (55 Companies + Seller SKUs) & /api/v1/market?view=eat ──
let cachedLiveHydratedAds: UniversalPlatformAdItem[] | null = null;
let inflightHydrationPromise: Promise<UniversalPlatformAdItem[]> | null = null;
const hydrationListeners = new Set<(ads: UniversalPlatformAdItem[]) => void>();

async function fetchLiveHydratedAdsOnce(): Promise<UniversalPlatformAdItem[]> {
  if (cachedLiveHydratedAds) return cachedLiveHydratedAds;
  if (inflightHydrationPromise) return inflightHydrationPromise;

  inflightHydrationPromise = (async () => {
    const extra: UniversalPlatformAdItem[] = [];
    let audioIdx = 17;

    const [mktRes, eatRes] = await Promise.allSettled([
      fetch('/api/v1/market', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/v1/market?view=eat', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
    ]);

    if (mktRes.status === 'fulfilled' && mktRes.value?.ok) {
      const companyProds = Array.isArray(mktRes.value.bazaarCompanyProducts)
        ? mktRes.value.bazaarCompanyProducts
        : [];
      const sellerProds = Array.isArray(mktRes.value.sellerListings)
        ? mktRes.value.sellerListings
        : [];
      for (const p of [...sellerProds, ...companyProds]) {
        const img = String(p?.imageUrl || '').trim();
        const title = String(p?.title || '').trim();
        if (!title || !img || !(img.startsWith('http') || img.startsWith('/'))) continue;
        const price = Number(p?.priceUsd || 29.99);
        const pid = String(p?.id || p?.sku || title);
        extra.push({
          id: `ad-live-mkt-${pid}`,
          pillar: 'bazaar',
          subCategory: p?.isOrganicMarketProduct
            ? 'organic_market'
            : p?.isBazaarDeptProduct
              ? 'dept_fashion'
              : `company_${String(p?.category || 'bazaar').toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
          hasDedicatedMotionVideo: false,
          videoUrl: '',
          showcaseAudioUrl: pickAudioTrack(audioIdx++),
          coverUrl: img,
          duration: 9,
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

    if (eatRes.status === 'fulfilled' && eatRes.value?.ok && Array.isArray(eatRes.value.kitchens)) {
      for (const k of eatRes.value.kitchens.slice(0, 40)) {
        const kName = String(k?.name || k?.title || '').trim();
        const kImg = String(k?.heroImage || k?.image || k?.photo || '').trim();
        const menu = Array.isArray(k?.menu) ? k.menu : Array.isArray(k?.dishes) ? k.dishes : [];
        if (menu.length > 0) {
          for (const dish of menu.slice(0, 2)) {
            const dName = String(dish?.name || dish?.title || '').trim();
            const dImg = String(dish?.image || dish?.photo || kImg || '').trim();
            if (!dName || !dImg || !dImg.startsWith('http')) continue;
            const dPrice = Number(dish?.price || dish?.priceUsd || 15.99);
            const fullTitle = kName && !dName.toLowerCase().includes(kName.toLowerCase())
              ? `${kName} — ${dName}`
              : dName;
            const did = `eat_${String(k?.id || kName)}_${dName}`.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64);
            extra.push({
              id: `ad-live-eat-${did}`,
              pillar: 'bazaar_eat',
              subCategory: 'bazaar_eat_dish',
              hasDedicatedMotionVideo: false,
              videoUrl: '',
              showcaseAudioUrl: pickAudioTrack(audioIdx++),
              coverUrl: dImg,
              duration: 9,
              caption: `${fullTitle} ${k?.cuisine || ''} Bazaar Eat hot local food restaurant delivery`,
              linkedProduct: {
                id: did,
                title: fullTitle,
                priceUsd: dPrice,
                priceDisplay: `$${dPrice.toFixed(2)}`,
                imageUrl: dImg,
                ctaText: 'Order →',
                brand: 'BAZAAR EAT',
                pillarBadge: '🍽️ Bazaar Eat',
                sku: did.toUpperCase(),
                category: 'Bazaar Eat · Hot Delivery',
                adPillar: 'bazaar_eat',
                eatKitchenName: kName || fullTitle,
              },
            });
          }
        } else if (kName && kImg.startsWith('http')) {
          const kId = `eat_kitchen_${String(k?.id || kName)}`.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64);
          const avgPrice = Number(k?.avgPrice || k?.startingPrice || 14.99);
          extra.push({
            id: `ad-live-eat-${kId}`,
            pillar: 'bazaar_eat',
            subCategory: 'bazaar_eat_dish',
            hasDedicatedMotionVideo: false,
            videoUrl: '',
            showcaseAudioUrl: pickAudioTrack(audioIdx++),
            coverUrl: kImg,
            duration: 9,
            caption: `${kName} ${k?.cuisine || ''} Bazaar Eat hot local restaurant delivery`,
            linkedProduct: {
              id: kId,
              title: `${kName}${k?.cuisine ? ` — ${k.cuisine}` : ''}`,
              priceUsd: avgPrice,
              priceDisplay: `$${avgPrice.toFixed(2)}`,
              imageUrl: kImg,
              ctaText: 'Order →',
              brand: 'BAZAAR EAT',
              pillarBadge: '🍽️ Bazaar Eat',
              sku: kId.toUpperCase(),
              category: 'Bazaar Eat · Hot Delivery',
              adPillar: 'bazaar_eat',
              eatKitchenName: kName,
            },
          });
        }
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
 * React hook returning the full session-permuted universal ad inventory (700+ unique offerings across
 * ALL Bazaar & 55-Company products, Bazaar Eat kitchens/dishes, and Music & Books).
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
      const pKey = String(item.linkedProduct.id || item.id).toLowerCase().trim();
      const tKey = `${item.pillar}:${String(item.linkedProduct.title || '').toLowerCase().trim()}`;
      if (!pKey || mergedByProd.has(pKey) || mergedByTitle.has(tKey)) continue;
      mergedByProd.set(pKey, item);
      mergedByTitle.add(tKey);
    }

    const seed = getSessionAdSeed();
    const all = Array.from(mergedByProd.values());

    // Interleave session-shuffled Bazaar, Bazaar Eat, and Music & Books so any sequential index scan ALSO sees rich diversity!
    const bazaarMotion = deterministicShuffle(
      all.filter((a) => a.pillar === 'bazaar' && a.hasDedicatedMotionVideo),
      seed ^ 0x11a3
    );
    const bazaarCatalog = deterministicShuffle(
      all.filter((a) => a.pillar === 'bazaar' && !a.hasDedicatedMotionVideo),
      seed ^ 0x22b4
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
    let iMot = 0;
    let iCat = 0;
    let iEat = 0;
    let iMb = 0;
    const total = bazaarMotion.length + bazaarCatalog.length + eatPool.length + mbPool.length;

    while (interleaved.length < total) {
      const before = interleaved.length;
      if (iMot < bazaarMotion.length) interleaved.push(bazaarMotion[iMot++]);
      if (iCat < bazaarCatalog.length) interleaved.push(bazaarCatalog[iCat++]);
      if (iCat < bazaarCatalog.length) interleaved.push(bazaarCatalog[iCat++]);
      if (iEat < eatPool.length) interleaved.push(eatPool[iEat++]);
      if (iCat < bazaarCatalog.length) interleaved.push(bazaarCatalog[iCat++]);
      if (iMb < mbPool.length) interleaved.push(mbPool[iMb++]);
      if (interleaved.length === before) break;
    }

    return interleaved;
  }, [videos, liveExtra]);
}

/**
 * Picks a balanced, non-repetitive 3-card lineup for Side Ad Rails, Outro Grids, and Companion Strips
 * that contextually spreads ALL Bazaar products, Bazaar Eat dishes, and Music & Books where appropriate!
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

  const excluded = new Set(excludeIds.map((x) => String(x || '').toLowerCase()).filter(Boolean));
  const ctx = contextText.toLowerCase();

  const isCulinaryCtx = /food|cook|chef|eat|kitchen|recipe|restaurant|jollof|comedy|family|lifestyle|dinner|lunch/.test(ctx);
  const isMusicOrBookCtx = /music|song|concert|dance|afro|amapiano|jazz|podcast|book|read|story|history|education|documentary|interview|business|founder/.test(ctx);
  const isTechOrSciFiCtx = /tech|ai|scifi|space|cyber|robot|code|gaming|gadget|future/.test(ctx);
  const isFashionOrDramaCtx = /fashion|style|romance|drama|luxury|beauty|glow|design|art/.test(ctx);

  const bazaarItems = pool.filter(
    (a) => a.pillar === 'bazaar' && !excluded.has(a.id.toLowerCase())
  );
  const eatItems = pool.filter(
    (a) => a.pillar === 'bazaar_eat' && !excluded.has(a.id.toLowerCase())
  );
  const mbItems = pool.filter(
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
    const searchOrder = preferred.length >= 3 ? [...preferred, ...list] : list;
    const start = Math.abs(offset) % searchOrder.length;

    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < searchOrder.length; k++) {
        const cand = searchOrder[(start + k) % searchOrder.length];
        const pid = String(cand.linkedProduct.id || cand.id).toLowerCase();
        if (usedIds.has(pid)) continue;
        // Pass 0 enforces distinct sub-categories so we never stack 2 duffle bags or 2 keypads together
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

  if (primarySpot?.linkedProduct?.title) {
    const pid = String(primarySpot.linkedProduct.id || primarySpot.id).toLowerCase();
    usedIds.add(pid);
    if (primarySpot.subCategory) usedSubCats.add(primarySpot.subCategory);
    result.push(primarySpot);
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

  // Decide ideal pillar sequence based on context + rotation step so ALL 3 pillars spread naturally
  const stepParity = Math.abs(Math.floor(stepOffset / 3)) % 3;
  let desiredPillars: AdPillar[];
  if (isCulinaryCtx) {
    desiredPillars = ['bazaar_eat', 'bazaar', stepParity === 1 ? 'music_books' : 'bazaar'];
  } else if (isMusicOrBookCtx) {
    desiredPillars = ['music_books', 'bazaar', stepParity === 0 ? 'bazaar_eat' : 'bazaar'];
  } else {
    // General Movies / For You / VL Tube / Watch Party:
    // Always show 2 distinct Bazaar products (across 600+ SKUs) + 1 Bazaar Eat OR Music & Books (alternating smoothly, or both on every 3rd rotation!)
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

  // Fill any remaining slot up to 3 from full pool
  if (result.length < 3) {
    for (let k = 0; k < pool.length && result.length < 3; k++) {
      const cand = pool[(Math.abs(stepOffset) + k) % pool.length];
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
