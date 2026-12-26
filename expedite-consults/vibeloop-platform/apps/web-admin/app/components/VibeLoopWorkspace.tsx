'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { BazaarEatPanel } from './BazaarEatPanel';
import { DescribeAndSellPanel } from './DescribeAndSellPanel';
import { GLOBAL_COUNTRIES, GLOBAL_LANGUAGES, GLOBAL_I18N, GLOBAL_REGIONS, formatGlobalPrice } from '@/lib/global-locales';
import {
  buildDistinctTabVideoList,
  classifyVideoRegionBucket,
  type VideoRegionBucket,
} from '@/lib/tab-video-diversity';
import {
  formatAdCtaLabel,
  formatAdPriceLabel,
  pickBalancedContextualAdTrio,
  resolveAdPillar,
  resolveAdPillarBadge,
  routeUniversalAdDestination,
  useUniversalPlatformAdPool,
} from '@/lib/universal-platform-ad-catalog';
import {
  attachYouTubeTelemetryListener,
  buildYouTubeEmbedUrl,
  sendYouTubePlayerCommand,
} from '@/lib/smart-ad-engine';
import { upgradeToFastStartUrl } from '@/lib/faststart-video-upgrades';
import { attachVideoFreezeWatchdog } from '@/lib/video-playback-resilience';
import { VibeLoop247TvPanel } from './VibeLoop247TvPanel';

function extractLiveHubYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const m = String(url).match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return m ? m[1] : null;
}

const VibeLoopImageStudio = dynamic(
  () => import('./VibeLoopImageStudio').then((m) => m.VibeLoopImageStudio),
  { ssr: false }
);
const AiVideoSellOrdersStudio = dynamic(
  () => import('./AiVideoSellOrdersStudio').then((m) => m.AiVideoSellOrdersStudio),
  { ssr: false }
);
const VibeLoopTubeHub = dynamic(
  () => import('./VibeLoopTubeHub').then((m) => m.VibeLoopTubeHub),
  { ssr: false }
);
const FlashDealsEarnHub = dynamic(
  () => import('./FlashDealsEarnHub').then((m) => m.FlashDealsEarnHub),
  { ssr: false }
);
const OrdersSavedHub = dynamic(
  () => import('./OrdersSavedHub').then((m) => m.OrdersSavedHub),
  { ssr: false }
);
const MusicBooksAudioHub = dynamic(
  () => import('./MusicBooksAudioHub').then((m) => m.MusicBooksAudioHub),
  { ssr: false }
);
const WatchPartyHub = dynamic(
  () => import('./WatchPartyHub').then((m) => m.WatchPartyHub),
  { ssr: false }
);

export type VlViewMode =
  | 'for_you'
  | 'market'
  | 'bazaar_eat'
  | 'explore'
  | 'following'
  | 'friends'
  | 'orders_saved'
  | 'music_books'
  | 'watch_party'
  | 'series'
  | 'deals_earn'
  | 'live_hub'
  | 'image_studio'
  | 'ai_studio'
  | 'vl_tube';

export type VlFlyoutBlade = null | 'messages' | 'activity' | 'more';

export interface VibeLoopAppLauncherProps {
  activeView?: VlViewMode;
  onSelectView?: (view: VlViewMode) => void;
  onOpenCreate?: () => void;
  authenticated?: boolean;
}

export interface RealRetailProduct {
  id: string;
  title: string;
  brand: string;
  sku: string;
  retailer: string;
  retailerColor: string;
  category: string;
  priceUsd: number;
  origUsd: number;
  discountPct: number;
  coinsPrice: number;
  rating: string;
  reviewsCount: string;
  badge: string;
  imageUrl: string;
  productUrl: string;
  specs: string;
  sourceType?: 'retail' | 'bazaar_company' | 'seller';
  companyId?: string;
  companyCategory?: string;
  sellerUsername?: string;
  sellerDisplayName?: string;
  videoId?: string;
  videoUrl?: string;
  videoCoverUrl?: string;
  isLiveBazaarProduct?: boolean;
  isBazaarDeptProduct?: boolean;
  regionCode?: string;
  originCountry?: string;
  originLabel?: string;
}

const REAL_FLASH_DEAL_PRODUCTS: RealRetailProduct[] = [
  {
    id: 'bb-dji-mic2',
    title: 'DJI Mic 2 (2 TX + 1 RX + Charging Case) All-in-One Wireless Microphone',
    brand: 'Ingram Micro',
    sku: 'SKU: 6570643',
    retailer: 'Ingram Micro · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'IngramMicro',
    companyCategory: 'Electronics & Computer Equipment',
    category: 'Podcast Audio',
    priceUsd: 279.0,
    origUsd: 349.0,
    discountPct: 20,
    coinsPrice: 13950,
    rating: '4.9 ★',
    reviewsCount: '1,420 verified reviews',
    badge: 'Bazaar Priority #8 · SAVE $70',
    imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: '32-bit Float Internal Recording · Intelligent Noise Cancelling · 250m Range',
  },
  {
    id: 'wmt-osmo-se',
    title: 'DJI Osmo Mobile SE 3-Axis Smartphone Gimbal Stabilizer with ActiveTrack 6.0',
    brand: 'TD SYNNEX',
    sku: 'Item #1492837104',
    retailer: 'TD SYNNEX · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'TDSYNNEX',
    companyCategory: 'Electronics & Computer Equipment',
    category: 'Cameras & Optics',
    priceUsd: 69.0,
    origUsd: 109.0,
    discountPct: 37,
    coinsPrice: 3450,
    rating: '4.8 ★',
    reviewsCount: '2,315 verified reviews',
    badge: 'Bazaar Connected · 37% OFF',
    imageUrl: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: 'Magnetic Quick-Release · 3-Axis Brushless Motors · 8-Hour Battery Runtime',
  },
  {
    id: 'bb-elgato-keylight',
    title: 'Elgato Key Light Air Professional 1400-Lumen Wi-Fi Studio LED Panel',
    brand: 'D&H Distributing',
    sku: 'SKU: 6398004',
    retailer: 'D&H Distributing · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'DHDistributing',
    companyCategory: 'Electronics & Computer Equipment',
    category: 'Creator Gear',
    priceUsd: 99.99,
    origUsd: 129.99,
    discountPct: 23,
    coinsPrice: 4990,
    rating: '4.8 ★',
    reviewsCount: '1,890 verified reviews',
    badge: 'Bazaar Connected · 23% OFF',
    imageUrl: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: '80 Premium OSRAM LEDs · 2900–7000K Color Temp · App & Stream Deck Control',
  },
  {
    id: 'amz-camlink-4k',
    title: 'Elgato Cam Link 4K — External HDMI Capture Card for DSLR & Live Broadcast',
    brand: 'Petra Industries',
    sku: 'Model: 10GAM9901',
    retailer: 'Petra Industries · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'PetraIndustries',
    companyCategory: 'Electronics & Computer Equipment',
    category: 'Live Broadcast',
    priceUsd: 94.99,
    origUsd: 129.99,
    discountPct: 27,
    coinsPrice: 4750,
    rating: '4.8 ★',
    reviewsCount: '14,620 verified reviews',
    badge: 'Bazaar Priority #7 · 27% OFF',
    imageUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: '4K30 / 1080p60 Uncompressed HDMI to USB 3.0 · Ultra-Low Latency Live TV',
  },
  {
    id: 'wmt-shure-mv7',
    title: 'Shure MV7+ Podcast Dynamic USB-C & XLR Microphone with Voice Isolation',
    brand: 'Wholesale2B',
    sku: 'Model: MV7+-K',
    retailer: 'Wholesale2B · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'Wholesale2B',
    companyCategory: 'General Wholesale & Dropshipping',
    category: 'Podcast Audio',
    priceUsd: 249.0,
    origUsd: 279.0,
    discountPct: 11,
    coinsPrice: 12450,
    rating: '4.9 ★',
    reviewsCount: '3,110 verified reviews',
    badge: 'Bazaar Priority #1 · PRO AUDIO',
    imageUrl: 'https://images.unsplash.com/photo-1589903308904-1010c2294adc?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: 'Hybrid USB-C & XLR Outputs · Auto Level Mode · Real-Time Denoiser DSP',
  },
  {
    id: 'bh-sony-zv1f',
    title: 'Sony ZV-1F Vlog Camera for Content Creators and Live Streamers (Black)',
    brand: 'Doba',
    sku: 'BZR #SOZV1FB',
    retailer: 'Doba · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'Doba',
    companyCategory: 'General Wholesale & Dropshipping',
    category: 'Cameras & Optics',
    priceUsd: 398.0,
    origUsd: 499.99,
    discountPct: 20,
    coinsPrice: 19900,
    rating: '4.8 ★',
    reviewsCount: '980 verified reviews',
    badge: 'Bazaar Priority #3 · SAVE $102',
    imageUrl: 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: '20mm Ultra-Wide f/2 Lens · 4K UHD Video · Directional 3-Capsule Mic',
  },
];

const REAL_PREMIUM_STUDIO_PRODUCTS: RealRetailProduct[] = [
  {
    id: 'bb-sony-xm5',
    title: 'Sony WH-1000XM5 Wireless Active Noise-Canceling Studio Headphones',
    brand: 'ASI Corporation',
    sku: 'SKU: 6505727',
    retailer: 'ASI Corporation · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'ASICorp',
    companyCategory: 'Electronics & Computer Equipment',
    category: 'Podcast Audio',
    priceUsd: 329.99,
    origUsd: 399.99,
    discountPct: 18,
    coinsPrice: 16500,
    rating: '4.9 ★',
    reviewsCount: '5,840 verified reviews',
    badge: 'Bazaar Top Rated',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: '8 Microphones + Auto NC Optimizer · 30-Hour Battery · Multipoint Bluetooth',
  },
  {
    id: 'sw-rodecaster-duo',
    title: 'RØDE RØDECaster Duo Integrated Audio Production Studio & Mixer',
    brand: 'TeleDynamics',
    sku: 'Item #RODECasterDuo',
    retailer: 'TeleDynamics · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'TeleDynamics',
    companyCategory: 'Electronics & Computer Equipment',
    category: 'Podcast Audio',
    priceUsd: 449.0,
    origUsd: 499.0,
    discountPct: 10,
    coinsPrice: 22450,
    rating: '5.0 ★',
    reviewsCount: '610 verified reviews',
    badge: 'Bazaar Studio Standard',
    imageUrl: 'https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: 'Revolution Preamps · APHEX Audio Processing · Built-in Wireless Receiver',
  },
  {
    id: 'bh-atem-mini',
    title: 'Blackmagic Design ATEM Mini Pro HDMI Live Stream Multi-Cam Switcher',
    brand: 'MA Labs',
    sku: 'BZR #BLATEMMINPRO',
    retailer: 'MA Labs · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'MALabs',
    companyCategory: 'Electronics & Computer Equipment',
    category: 'Live Broadcast',
    priceUsd: 265.0,
    origUsd: 295.0,
    discountPct: 10,
    coinsPrice: 13250,
    rating: '4.9 ★',
    reviewsCount: '1,270 verified reviews',
    badge: 'Bazaar Live TV Choice',
    imageUrl: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: '4-Channel HDMI Live Switching · Direct USB-C Recording · Hardware Streaming',
  },
  {
    id: 'baz-creator-bundle',
    title: 'Bazaar Flagship Creator Desk & 4K Dual-Monitor Studio Bundle',
    brand: 'Inventory Source',
    sku: 'BAZ-STUDIO-01',
    retailer: 'Inventory Source · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'InventorySource',
    companyCategory: 'General Wholesale & Dropshipping',
    category: 'Creator Gear',
    priceUsd: 189.0,
    origUsd: 299.0,
    discountPct: 37,
    coinsPrice: 9450,
    rating: '4.9 ★',
    reviewsCount: '740 verified reviews',
    badge: 'Bazaar Priority #4',
    imageUrl: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: 'Direct Fulfillment on Bazaar Storefront · Free Express Delivery',
  },
  {
    id: 'wmt-logitech-brio',
    title: 'Logitech Brio 4K Ultra HD Pro Webcam with HDR & RightLight 3',
    brand: 'Satechi',
    sku: 'Model: 960-001105',
    retailer: 'Satechi · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'Satechi',
    companyCategory: 'Electronics & Computer Equipment',
    category: 'Live Broadcast',
    priceUsd: 134.99,
    origUsd: 199.99,
    discountPct: 33,
    coinsPrice: 6750,
    rating: '4.8 ★',
    reviewsCount: '4,920 verified reviews',
    badge: 'Bazaar Best Seller',
    imageUrl: 'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: '4K Ultra HD @ 30fps / 1080p @ 60fps · 5x HD Zoom · Dual Omni Mics',
  },
  {
    id: 'amz-elgato-prompter',
    title: 'Elgato Prompter — All-in-One Teleprompter with Built-in 9" Display',
    brand: 'Keychron',
    sku: 'Model: 10WAD9901',
    retailer: 'Keychron · Bazaar Connected',
    retailerColor: '#059669',
    sourceType: 'bazaar_company',
    companyId: 'Keychron',
    companyCategory: 'Electronics & Computer Equipment',
    category: 'Creator Gear',
    priceUsd: 249.99,
    origUsd: 279.99,
    discountPct: 11,
    coinsPrice: 12500,
    rating: '4.8 ★',
    reviewsCount: '1,150 verified reviews',
    badge: 'Bazaar Creator Pick',
    imageUrl: 'https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=640&q=80',
    productUrl: 'https://bazaar-standalone.vercel.app/?view=buyer',
    specs: 'Built-in 9" 1024x600 Screen · DSLR/Webcam Compatible · Camera Hub Script Sync',
  },
];

export const CURATED_MARKET_STUDIO_PRODUCTS: RealRetailProduct[] = [
  ...REAL_FLASH_DEAL_PRODUCTS,
  ...REAL_PREMIUM_STUDIO_PRODUCTS,
];

export interface EpisodicSeriesItem {
  id: string;
  title: string;
  genre: string;
  setting: string;
  releaseWindow: '7d' | '30d';
  episodesCount: number;
  viewsLabel: string;
  viewsNumeric: number;
  releasedDaysAgo: number;
  badge: string;
  author: string;
  authorRole: string;
  hue1: number;
  hue2: number;
  coverUrl: string;
  videoUrl: string;
  synopsis: string;
  episodes: Array<{
    epNumber: number;
    title: string;
    durationLabel: string;
    videoUrl: string;
    takeaway: string;
  }>;
}

const EPISODIC_SERIES_CATALOG: EpisodicSeriesItem[] = [
  {
    id: 'ser-1',
    title: 'The Executive Pitch: 60 Seconds to Series A',
    genre: 'Business',
    setting: 'Modern',
    releaseWindow: '7d',
    episodesCount: 30,
    viewsLabel: '1.8M views',
    viewsNumeric: 1800000,
    releasedDaysAgo: 2,
    badge: 'Free · 30 Episodes',
    author: 'studio_nora',
    authorRole: 'Nora Vance · Venture & Product Strategy',
    hue1: 215,
    hue2: 265,
    coverUrl: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://assets.mixkit.co/videos/41576/41576-720.mp4',
    synopsis: 'Inside the boardroom strategy, founder storytelling, and high-stakes product demos.',
    episodes: [
      {
        epNumber: 1,
        title: 'Ep 1 · The 15-Second Hook That Wins Partner Meetings',
        durationLabel: '01:12',
        videoUrl: 'https://assets.mixkit.co/videos/41576/41576-720.mp4',
        takeaway: 'Lead with the inevitable market shift and your live unit-economics proof.',
      },
      {
        epNumber: 2,
        title: 'Ep 2 · Live Product Demo vs. Static Slide Decks',
        durationLabel: '01:28',
        videoUrl: 'https://assets.mixkit.co/videos/39878/39878-720.mp4',
        takeaway: 'Show the working product within the first 45 seconds of the pitch.',
      },
      {
        epNumber: 3,
        title: 'Ep 3 · Defending Your Moats & Gross Margin in Q&A',
        durationLabel: '01:35',
        videoUrl: 'https://assets.mixkit.co/videos/34487/34487-720.mp4',
        takeaway: 'Anchor every valuation answer in net dollar retention and payback period.',
      },
    ],
  },
  {
    id: 'ser-2',
    title: 'Architecting AI & Cloud Systems in Real Time',
    genre: 'Tech & AI',
    setting: 'Sci-Fi & Future',
    releaseWindow: '7d',
    episodesCount: 42,
    viewsLabel: '2.4M views',
    viewsNumeric: 2400000,
    releasedDaysAgo: 1,
    badge: 'Free · 42 Episodes',
    author: 'kasiedu',
    authorRole: 'Kwesi Asiedu · Principal AI & Cloud Architect',
    hue1: 185,
    hue2: 235,
    coverUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://assets.mixkit.co/videos/308/308-720.mp4',
    synopsis: 'Step-by-step live engineering episodes covering scalable AI pipelines and edge delivery.',
    episodes: [
      {
        epNumber: 1,
        title: 'Ep 1 · Sub-60s Noctis AI Visual Product Listing Pipeline',
        durationLabel: '01:18',
        videoUrl: 'https://assets.mixkit.co/videos/308/308-720.mp4',
        takeaway: 'Streaming multimodal inference at the edge keeps p95 latency under 800ms.',
      },
      {
        epNumber: 2,
        title: 'Ep 2 · Multi-Region Zero-Downtime Edge Routing',
        durationLabel: '01:42',
        videoUrl: 'https://assets.mixkit.co/videos/1222/1222-720.mp4',
        takeaway: 'Isolate tenant state and replicate hot catalog reads to edge PoPs.',
      },
      {
        epNumber: 3,
        title: 'Ep 3 · Real-Time WebRTC & Low-Latency Live Commerce',
        durationLabel: '01:24',
        videoUrl: 'https://assets.mixkit.co/videos/41576/41576-720.mp4',
        takeaway: 'Synchronize pinned SKU checkout events with video frame timecodes.',
      },
    ],
  },
  {
    id: 'ser-3',
    title: 'Midnight Kitchen: 45-Second Culinary Science',
    genre: 'Culinary',
    setting: 'Modern',
    releaseWindow: '30d',
    episodesCount: 55,
    viewsLabel: '3.1M views',
    viewsNumeric: 3100000,
    releasedDaysAgo: 12,
    badge: 'Free · 55 Episodes',
    author: 'chef_kenji',
    authorRole: 'Chef Kenji Sato · Culinary Science Lab',
    hue1: 18,
    hue2: 342,
    coverUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://assets.mixkit.co/videos/42466/42466-720.mp4',
    synopsis: 'High-heat wok mastery, knife work, and flavor chemistry broken down into bite-sized episodes.',
    episodes: [
      {
        epNumber: 1,
        title: 'Ep 1 · The Maillard Reaction & High-Heat Wok Hei',
        durationLabel: '00:48',
        videoUrl: 'https://assets.mixkit.co/videos/42466/42466-720.mp4',
        takeaway: 'Pre-heat carbon steel until smoking before adding aromatics and oil.',
      },
      {
        epNumber: 2,
        title: 'Ep 2 · 45-Second Chili Garlic Hand-Pulled Noodles',
        durationLabel: '00:52',
        videoUrl: 'https://assets.mixkit.co/videos/42465/42465-720.mp4',
        takeaway: 'Emulsify starchy pasta water with sizzling scallion oil for glossy sauce.',
      },
      {
        epNumber: 3,
        title: 'Ep 3 · Precision Japanese Knife Angles & Prep Speed',
        durationLabel: '01:04',
        videoUrl: 'https://assets.mixkit.co/videos/4752/4752-720.mp4',
        takeaway: 'Maintain a 15-degree bevel and claw grip for uniform julienne cuts.',
      },
    ],
  },
  {
    id: 'ser-4',
    title: 'Cinema in Your Pocket: Mobile Directing Anthology',
    genre: 'Filmmaking',
    setting: 'Mystery & Noir',
    releaseWindow: '7d',
    episodesCount: 28,
    viewsLabel: '1.4M views',
    viewsNumeric: 1400000,
    releasedDaysAgo: 4,
    badge: 'Free · 28 Episodes',
    author: 'maya_cinematics',
    authorRole: 'Maya Lin · DP & Cinema Colorist',
    hue1: 258,
    hue2: 192,
    coverUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
    synopsis: 'How to light, block, and color-grade dramatic scenes on a single smartphone sensor.',
    episodes: [
      {
        epNumber: 1,
        title: 'Ep 1 · 3-Point Chiaroscuro Noir Lighting in Small Rooms',
        durationLabel: '00:54',
        videoUrl: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
        takeaway: 'Lock exposure 1.5 stops under and shape shadows with negative fill.',
      },
      {
        epNumber: 2,
        title: 'Ep 2 · Anamorphic Lens Flare & Gimbal Blocking',
        durationLabel: '01:10',
        videoUrl: 'https://assets.mixkit.co/videos/40031/40031-720.mp4',
        takeaway: 'Move the camera counter to subject motion to create parallax depth.',
      },
    ],
  },
  {
    id: 'ser-5',
    title: 'Global Founders: Accra to Silicon Valley',
    genre: 'Documentary',
    setting: 'Historical & Global',
    releaseWindow: '30d',
    episodesCount: 36,
    viewsLabel: '1.9M views',
    viewsNumeric: 1900000,
    releasedDaysAgo: 15,
    badge: 'Free · 36 Episodes',
    author: 'kasiedu',
    authorRole: 'Kwesi Asiedu · Expedite Consults & ConnectLn',
    hue1: 162,
    hue2: 222,
    coverUrl: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://assets.mixkit.co/videos/39878/39878-720.mp4',
    synopsis: 'Cross-border FinTech, logistics, and media pioneers building next-generation platforms.',
    episodes: [
      {
        epNumber: 1,
        title: 'Ep 1 · Connecting 55 Global Wholesale Suppliers to Creator Feeds',
        durationLabel: '01:22',
        videoUrl: 'https://assets.mixkit.co/videos/39878/39878-720.mp4',
        takeaway: 'Unified identity + automated D+1 settlement unlocks cross-border trade.',
      },
      {
        epNumber: 2,
        title: 'Ep 2 · From Laurel MD to Accra: Express Fulfillment Hubs',
        durationLabel: '01:16',
        videoUrl: 'https://assets.mixkit.co/videos/41576/41576-720.mp4',
        takeaway: 'Local pickup warehouses paired with live courier VoIP cut delivery failures.',
      },
    ],
  },
  {
    id: 'ser-6',
    title: 'Design Systems & Visual Interface Craftsmanship',
    genre: 'Design & UX',
    setting: 'Modern',
    releaseWindow: '7d',
    episodesCount: 48,
    viewsLabel: '1.6M views',
    viewsNumeric: 1600000,
    releasedDaysAgo: 3,
    badge: 'Free · 48 Episodes',
    author: 'studio_nora',
    authorRole: 'Nora Vance · Design Director',
    hue1: 204,
    hue2: 274,
    coverUrl: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://assets.mixkit.co/videos/34487/34487-720.mp4',
    synopsis: 'Micro-interactions, enterprise ergonomics, and spatial clarity in modern web applications.',
    episodes: [
      {
        epNumber: 1,
        title: 'Ep 1 · High-Contrast Typography & Zero-Fatigue Dark Surfaces',
        durationLabel: '01:08',
        videoUrl: 'https://assets.mixkit.co/videos/34487/34487-720.mp4',
        takeaway: 'Pair deep slate canvases (#10131D) with crisp cyan and teal action tokens.',
      },
      {
        epNumber: 2,
        title: 'Ep 2 · One-Thumb Mobile Navigation & Collapsible Blades',
        durationLabel: '01:14',
        videoUrl: 'https://assets.mixkit.co/videos/510/510-720.mp4',
        takeaway: 'Keep primary actions within a 44px ergonomic reach zone.',
      },
    ],
  },
  {
    id: 'ser-7',
    title: 'Sound & Frequency: Studio Production Decoded',
    genre: 'Music & Audio',
    setting: 'Modern',
    releaseWindow: '30d',
    episodesCount: 64,
    viewsLabel: '2.2M views',
    viewsNumeric: 2200000,
    releasedDaysAgo: 9,
    badge: 'Free · 64 Episodes',
    author: 'marcus_sound',
    authorRole: 'Marcus Vance · Acoustic & Mastering Lab',
    hue1: 282,
    hue2: 208,
    coverUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://assets.mixkit.co/videos/4344/4344-720.mp4',
    synopsis: 'Mastering vocal EQ, spatial stems, and broadcast loudness for podcasts and live streams.',
    episodes: [
      {
        epNumber: 1,
        title: 'Ep 1 · The -14 LUFS Broadcast Loudness & Vocal Presence Chain',
        durationLabel: '01:19',
        videoUrl: 'https://assets.mixkit.co/videos/4344/4344-720.mp4',
        takeaway: 'High-pass at 80Hz, dip boxy 320Hz mud, and add a gentle 10kHz air shelf.',
      },
      {
        epNumber: 2,
        title: 'Ep 2 · Spatial Stereo Width & 320kbps VLS Audio Mastering',
        durationLabel: '01:26',
        videoUrl: 'https://assets.mixkit.co/videos/48884/48884-720.mp4',
        takeaway: 'Keep sub-bass mono below 120Hz while widening harmonic pads.',
      },
    ],
  },
  {
    id: 'ser-8',
    title: 'The Sovereign Network: Cybersecurity Chronicles',
    genre: 'Tech & AI',
    setting: 'Mystery & Noir',
    releaseWindow: '7d',
    episodesCount: 33,
    viewsLabel: '2.7M views',
    viewsNumeric: 2700000,
    releasedDaysAgo: 1,
    badge: 'Free · 33 Episodes',
    author: 'david_cloudops',
    authorRole: 'David Chen · Principal Security Architect',
    hue1: 198,
    hue2: 158,
    coverUrl: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://assets.mixkit.co/videos/1222/1222-720.mp4',
    synopsis: 'Zero-trust defense, cryptographic provenance, and real-world incident response simulations.',
    episodes: [
      {
        epNumber: 1,
        title: 'Ep 1 · Stopping Credential Stuffing & Bot Frauds at the Edge',
        durationLabel: '01:15',
        videoUrl: 'https://assets.mixkit.co/videos/1222/1222-720.mp4',
        takeaway: 'Combine device attestation, rate limiting, and hardware-backed passkeys.',
      },
      {
        epNumber: 2,
        title: 'Ep 2 · Zero Cross-Seller Data Leakage in Multi-Vendor Commerce',
        durationLabel: '01:31',
        videoUrl: 'https://assets.mixkit.co/videos/308/308-720.mp4',
        takeaway: 'Enforce row-level tenant isolation and signed audit logs on every payout.',
      },
    ],
  },
];

const CURATED_NETWORK_CREATORS = [
  {
    userId: 'usr-1',
    username: 'studio_nora',
    displayName: 'Nora Vance · Design Director',
    roleTag: 'Design Systems & Mobile UX',
    followersLabel: '148.2K',
    avatarColor: '#0078D4',
    avatarUrl:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    hue1: 210,
    hue2: 265,
    verified: true,
  },
  {
    userId: 'usr-2',
    username: 'chef_kenji',
    displayName: 'Chef Kenji Takahashi',
    roleTag: '45-Second Culinary Lab',
    followersLabel: '294.6K',
    avatarColor: '#21C9B7',
    avatarUrl:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    hue1: 18,
    hue2: 340,
    verified: true,
  },
  {
    userId: 'usr-3',
    username: 'kasiedu',
    displayName: 'King Asiedu · ConnectLn',
    roleTag: 'Enterprise AI & Broadcast Architecture',
    followersLabel: '512.0K',
    avatarColor: '#7466F5',
    avatarUrl:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    hue1: 245,
    hue2: 180,
    verified: true,
  },
  {
    userId: 'usr-4',
    username: 'maya_cinematics',
    displayName: 'Maya Lin · DP & Colorist',
    roleTag: 'Anamorphic Mobile Filmmaking',
    followersLabel: '186.4K',
    avatarColor: '#38BDF8',
    avatarUrl:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    hue1: 195,
    hue2: 280,
    verified: true,
  },
  {
    userId: 'usr-5',
    username: 'dr_kwame_ai',
    displayName: 'Dr. Kwame Mensah',
    roleTag: 'Applied Machine Learning & Robotics',
    followersLabel: '221.9K',
    avatarColor: '#10B981',
    avatarUrl:
      'https://images.unsplash.com/photo-1531384441138-2736e62e0919?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    hue1: 160,
    hue2: 220,
    verified: true,
  },
  {
    userId: 'usr-6',
    username: 'elena_finlab',
    displayName: 'Elena Rostova · FinTech Brief',
    roleTag: 'Global Markets & Venture Strategy',
    followersLabel: '164.0K',
    avatarColor: '#818CF8',
    avatarUrl:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    hue1: 230,
    hue2: 295,
    verified: true,
  },
  {
    userId: 'usr-7',
    username: 'marcus_sound',
    displayName: 'Marcus Vance · Acoustic Lab',
    roleTag: 'Spatial Audio & Podcast Mastering',
    followersLabel: '119.5K',
    avatarColor: '#F59E0B',
    avatarUrl:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    hue1: 34,
    hue2: 250,
    verified: true,
  },
  {
    userId: 'usr-8',
    username: 'zara_architect',
    displayName: 'Zara Osei · Spatial Computing',
    roleTag: '3D WebGL & Sustainable Architecture',
    followersLabel: '173.8K',
    avatarColor: '#EC4899',
    avatarUrl:
      'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    hue1: 315,
    hue2: 215,
    verified: true,
  },
  {
    userId: 'usr-9',
    username: 'david_cloudops',
    displayName: 'David Chen · Principal SRE',
    roleTag: 'Distributed Systems & Edge Cloud',
    followersLabel: '205.1K',
    avatarColor: '#06B6D4',
    avatarUrl:
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    hue1: 188,
    hue2: 242,
    verified: true,
  },
];

const LIVE_HOST_PORTRAITS: Record<string, string> = {
  studio_nora:
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  chef_kenji:
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  kasiedu:
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  maya_cinematics:
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  maya_motion:
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  alex_builds:
    'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  dr_kwame_ai:
    'https://images.unsplash.com/photo-1531384441138-2736e62e0919?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  elena_finlab:
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  marcus_sound:
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  zara_architect:
    'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  david_cloudops:
    'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
};

/**
 * 9-Dot App Waffle Launcher (`⊞`) for the top command bar.
 */
export function VibeLoopAppLauncher({
  activeView,
  onSelectView,
  onOpenCreate,
  authenticated = true,
}: VibeLoopAppLauncherProps) {
  const [open, setOpen] = useState(false);

  const gateAppHref = (rawHref: string, appId: string, isExternal?: boolean) => {
    if (isExternal || authenticated || appId === 'vl_suite') return rawHref;
    return `/auth?tab=register&next=${encodeURIComponent(rawHref)}`;
  };

  const apps = [
    {
      id: 'for_you',
      title: 'For You 860×496 Stage',
      sub: 'Ultra-Wide HD/4K Video Feed',
      color: '#0078D4',
      icon: '▶',
      onClick: () => {
        onSelectView?.('for_you');
        setOpen(false);
      },
      href: onSelectView ? undefined : '/',
    },
    {
      id: 'market',
      title: 'VL Market',
      sub: '80 Bazaar Companies & Gear',
      color: '#21C9B7',
      icon: '🛍️',
      onClick: () => {
        onSelectView?.('market');
        setOpen(false);
      },
      href: onSelectView ? undefined : '/?view=market',
    },
    {
      id: 'vl_business',
      title: 'VL Business · SPHERA-BAZAAR',
      sub: '7-Step Onboarding, VLEF & Trust',
      color: '#0D9488',
      icon: '🏪',
      href: '/business',
    },
    {
      id: 'explore',
      title: 'Explore Hub',
      sub: 'Topics & Visual Grid',
      color: '#4F46E5',
      icon: '🧭',
      onClick: () => {
        onSelectView?.('explore');
        setOpen(false);
      },
      href: onSelectView ? undefined : '/discover',
    },
    {
      id: 'series',
      title: 'VL Series Theater',
      sub: 'Episodic Originals & Publish',
      color: '#8B5CF6',
      icon: '🎞️',
      onClick: () => {
        onSelectView?.('series');
        setOpen(false);
      },
      href: onSelectView ? undefined : '/?view=series',
    },
    {
      id: 'image_studio',
      title: 'Image Studio',
      sub: 'AI Photo Edit & Screenshots',
      color: '#4F5BD5',
      icon: '🖼️',
      onClick: () => {
        onSelectView?.('image_studio');
        setOpen(false);
      },
      href: onSelectView ? undefined : '/?view=image_studio',
    },
    {
      id: 'friends',
      title: 'Creator Network',
      sub: 'Following & Friends 3×3',
      color: '#0EA5E9',
      icon: '👥',
      onClick: () => {
        onSelectView?.('friends');
        setOpen(false);
      },
      href: onSelectView ? undefined : '/?view=friends',
    },
    {
      id: 'live_hub',
      title: 'LIVE TV Hub',
      sub: '60 FPS Widescreen & Shopping',
      color: '#EF4444',
      icon: '📡',
      onClick: () => {
        onSelectView?.('live_hub');
        setOpen(false);
      },
      href: onSelectView ? undefined : '/live',
    },
    {
      id: 'podcasts',
      title: 'Podcast Studio',
      sub: 'Video & Audio Shows',
      color: '#10B981',
      icon: '🎙️',
      href: '/podcasts',
    },
    {
      id: 'studio',
      title: 'Creator Studio',
      sub: '100-Pt VLR, Sounds & Revenue',
      color: '#6366F1',
      icon: '📊',
      href: '/studio',
    },
    {
      id: 'invites',
      title: 'Email Invite Studio',
      sub: '1-Click Guest Passes & Cards',
      color: '#D97706',
      icon: '✉️',
      href: '/invites',
    },
    {
      id: 'vl_suite',
      title: 'VibeLoop Suite',
      sub: 'Power Apps, Plans & Audit',
      color: '#059669',
      icon: '🏢',
      href: '/suite',
    },
    {
      id: 'connectln',
      title: 'ConnectLn',
      sub: 'Professional Portal',
      color: '#0284C7',
      icon: '🌐',
      href: 'https://www.connectln.app/connectin',
      external: true,
    },
    {
      id: 'desk_note',
      title: 'Desk Note',
      sub: 'Live News, Markets & Brief',
      color: '#D97706',
      icon: '📰',
      href: 'https://desk-note.app/?utm_source=vibeloop&utm_medium=launcher&utm_campaign=ecosystem_crosslink',
      external: true,
    },
  ];

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <button
        type="button"
        data-vl-waffle="true"
        aria-label="VibeLoop App Launcher"
        title="VibeLoop App Launcher (Switch between Feed, VL Market, VL Series, Network, Creator Studio & ConnectLn)"
        onClick={() => setOpen((v) => !v)}
        style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          border: open ? '1px solid #0078D4' : '1px solid #2C3144',
          background: open ? 'rgba(0, 120, 212, 0.22)' : '#171B29',
          color: '#FAFAFA',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 0,
          transition: 'all 0.16s ease',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <circle cx="4" cy="4" r="1.8" />
          <circle cx="10" cy="4" r="1.8" />
          <circle cx="16" cy="4" r="1.8" />
          <circle cx="4" cy="10" r="1.8" />
          <circle cx="10" cy="10" r="1.8" />
          <circle cx="16" cy="10" r="1.8" />
          <circle cx="4" cy="16" r="1.8" />
          <circle cx="10" cy="16" r="1.8" />
          <circle cx="16" cy="16" r="1.8" />
        </svg>
      </button>

      {open && (
        <>
          <div
            onClick={() => setOpen(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 90 }}
          />
          <div
            data-vl-waffle-menu="true"
            style={{
              position: 'absolute',
              top: 46,
              left: 0,
              width: 344,
              padding: 16,
              borderRadius: 16,
              background: 'rgba(20, 24, 38, 0.98)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(0, 120, 212, 0.45)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.72)',
              zIndex: 95,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
                paddingBottom: 8,
                borderBottom: '1px solid #2A3147',
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 900, color: '#38BDF8', letterSpacing: 0.5 }}>
                  VIBELOOP POWER APPS · ECOSYSTEM LAUNCHER
                </div>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#FAFAFA' }}>
                  12 Integrated Broadcast &amp; Business Power Apps
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  fontSize: 14,
                  fontWeight: 800,
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {apps.map((app) => {
                const isActive = activeView === app.id;
                const tileContent = (
                  <div
                    style={{
                      padding: '10px 8px',
                      borderRadius: 12,
                      background: isActive ? 'rgba(0, 120, 212, 0.22)' : '#1C2235',
                      border: isActive ? '1px solid #0078D4' : '1px solid #2B3248',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      gap: 5,
                      cursor: 'pointer',
                      height: '100%',
                      boxSizing: 'border-box',
                    }}
                  >
                    <span
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: app.color,
                        color: '#FFFFFF',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 16,
                        fontWeight: 900,
                      }}
                    >
                      {app.icon}
                    </span>
                    <span style={{ fontSize: 11.5, fontWeight: 800, color: '#FAFAFA', lineHeight: 1.2 }}>
                      {app.title}
                    </span>
                    <span style={{ fontSize: 9.5, color: '#94A3B8', lineHeight: 1.2 }}>
                      {app.sub}
                    </span>
                  </div>
                );

                if (app.href) {
                  const targetHref = gateAppHref(app.href, app.id, (app as any).external);
                  return (
                    <Link
                      key={app.id}
                      href={targetHref}
                      target={app.external ? '_blank' : undefined}
                      rel={app.external ? 'noopener noreferrer' : undefined}
                      onClick={() => setOpen(false)}
                      style={{ textDecoration: 'none' }}
                    >
                      {tileContent}
                    </Link>
                  );
                }
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={app.onClick}
                    style={{ background: 'none', border: 'none', padding: 0, textAlign: 'inherit' }}
                  >
                    {tileContent}
                  </button>
                );
              })}
            </div>

            {onOpenCreate && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenCreate();
                }}
                style={{
                  marginTop: 12,
                  width: '100%',
                  padding: '9px 14px',
                  borderRadius: 10,
                  border: '1px solid rgba(33, 201, 183, 0.5)',
                  background: 'linear-gradient(90deg, #0078D4, #4F46E5)',
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                + New Broadcast / Upload to Creator Studio
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Collapsible Left App Rail + Slide-out Flyout Blades (Messages, Activity, More Tools).
 */
export function VibeLoopLeftRailAndBlades({
  activeView,
  onSelectView,
  activeBlade,
  onToggleBlade,
  onOpenCreate,
  unreadCount,
  session,
  videos,
  onSelectVideoIndex,
  onNotify,
  vldubLang,
  onChangeVldubLang,
}: {
  activeView: VlViewMode;
  onSelectView: (v: VlViewMode) => void;
  activeBlade: VlFlyoutBlade;
  onToggleBlade: (b: VlFlyoutBlade) => void;
  onOpenCreate: () => void;
  unreadCount: number;
  session: any;
  videos: any[];
  onSelectVideoIndex: (idx: number) => void;
  onNotify: (msg: string) => void;
  vldubLang?: string;
  onChangeVldubLang?: (lang: any) => void;
}) {
  const [railSearch, setRailSearch] = useState('');
  const [activityFilter, setActivityFilter] = useState<'all' | 'likes' | 'comments' | 'mentions' | 'followers'>('all');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [dmThreads, setDmThreads] = useState<any[]>([]);
  const [activeDmUser, setActiveDmUser] = useState<string>('studio_nora');
  const [dmDraft, setDmDraft] = useState('');
  const [localDmMessages, setLocalDmMessages] = useState<Record<string, Array<{ sender: string; text: string; time: string }>>>({
    studio_nora: [
      { sender: 'studio_nora', text: 'Welcome to VibeLoop! Let us collaborate on a Split-Screen Duet.', time: '2m ago' },
    ],
    chef_kenji: [
      { sender: 'chef_kenji', text: 'New 45-second culinary episode is live in VL Series!', time: '18m ago' },
    ],
    kasiedu: [
      { sender: 'kasiedu', text: 'ConnectLn & VibeLoop syndication bridge is active.', time: '1h ago' },
    ],
  });
  const [themeSurface, setThemeSurface] = useState<'vibe_dark' | 'midnight_glass' | 'cobalt_aura'>('vibe_dark');

  const isCollapsed = activeBlade !== null;

  useEffect(() => {
    if (activeBlade === 'activity') {
      fetch('/api/v1/notifications', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d?.items)) setNotifications(d.items);
        })
        .catch(() => {});
    }
    if (activeBlade === 'messages') {
      fetch('/api/v1/messages', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (Array.isArray(d?.threads) && d.threads.length > 0) {
            setDmThreads(d.threads);
          }
        })
        .catch(() => {});
    }
  }, [activeBlade]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const rootEl = document.querySelector('.vl-root') as HTMLElement | null;
    if (!rootEl) return;
    if (themeSurface === 'midnight_glass') {
      rootEl.style.background = 'radial-gradient(circle at top left, #152238 0%, #0B0F19 65%)';
    } else if (themeSurface === 'cobalt_aura') {
      rootEl.style.background = 'linear-gradient(135deg, #0F172A 0%, #1E1B4B 100%)';
    } else {
      rootEl.style.background = '#10131D';
    }
  }, [themeSurface]);

  const navItems: Array<{
    id: string;
    label: string;
    badge?: string | number;
    isView?: VlViewMode;
    isBlade?: VlFlyoutBlade;
    href?: string;
    onClick?: () => void;
    icon: React.ReactNode;
  }> = [
    {
      id: 'for_you',
      label: 'For You',
      isView: 'for_you',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 11.5 12 4l9 7.5" />
          <path d="M5 10v10h5v-6h4v6h5V10" />
        </svg>
      ),
    },
    {
      id: 'vl_tube',
      label: 'VL Tube',
      isView: 'vl_tube',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="4" width="20" height="16" rx="4" />
          <polygon points="10 8.5 16 12 10 15.5 10 8.5" fill="currentColor" stroke="none" />
        </svg>
      ),
    },
    {
      id: 'watch_party',
      label: 'Watch Party',
      isView: 'watch_party',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      id: 'live_hub',
      label: 'LIVE Hub',
      isView: 'live_hub',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <polyline points="17 2 12 7 7 2" />
        </svg>
      ),
    },
    {
      id: 'music_books',
      label: 'Music & Books',
      isView: 'music_books',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      ),
    },
    {
      id: 'explore',
      label: 'Explore',
      isView: 'explore',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="m15.5 8.5-2 5-5 2 2-5z" />
        </svg>
      ),
    },
    {
      id: 'market',
      label: 'VL Market',
      isView: 'market',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      ),
    },
    {
      id: 'bazaar_eat',
      label: 'Bazaar Eat',
      isView: 'bazaar_eat',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
          <path d="M7 2v20" />
          <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
        </svg>
      ),
    },
    {
      id: 'desk_note',
      label: 'Desk Note',
      badge: 'News',
      onClick: () =>
        window.open(
          'https://desk-note.app/?utm_source=vibeloop&utm_medium=left_rail&utm_campaign=ecosystem_crosslink',
          '_blank',
          'noopener,noreferrer'
        ),
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
          <path d="M18 14h-8" />
          <path d="M15 18h-5" />
          <path d="M10 6h8v4h-8V6Z" />
        </svg>
      ),
    },
    {
      id: 'orders_saved',
      label: 'Orders & Saved',
      isView: 'orders_saved',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
          <path d="m3.3 7 8.7 5 8.7-5" />
          <path d="M12 22V12" />
        </svg>
      ),
    },
    {
      id: 'deals_earn',
      label: 'Deals & Earn',
      isView: 'deals_earn',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
      ),
    },
    {
      id: 'ai_studio',
      label: 'AI Video & Sell',
      isView: 'ai_studio',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z" />
        </svg>
      ),
    },
    {
      id: 'image_studio',
      label: 'Image Studio',
      isView: 'image_studio',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
      ),
    },
    {
      id: 'upload',
      label: 'Create / Upload',
      onClick: onOpenCreate,
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      ),
    },
    {
      id: 'profile',
      label: 'Profile',
      href: '/profile',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
        </svg>
      ),
    },
    {
      id: 'more',
      label: 'More & Messages',
      badge: unreadCount > 0 ? unreadCount : undefined,
      isBlade: 'more',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="5" cy="12" r="1.5" />
          <circle cx="12" cy="12" r="1.5" />
          <circle cx="19" cy="12" r="1.5" />
        </svg>
      ),
    },
  ];

  const syntheticActivity = useMemo(() => {
    const base = [
      {
        id: 'act-1',
        type: 'likes',
        user: 'studio_nora',
        text: 'liked your broadcast & pinned your takeaway card.',
        time: '4m ago',
      },
      {
        id: 'act-2',
        type: 'comments',
        user: 'chef_kenji',
        text: 'commented: "Crystal clear framing on this 4K segment!"',
        time: '19m ago',
      },
      {
        id: 'act-3',
        type: 'mentions',
        user: 'kasiedu',
        text: 'mentioned you in a ConnectLn Simulcast.',
        time: '42m ago',
      },
      {
        id: 'act-4',
        type: 'followers',
        user: 'maya_cinematics',
        text: 'started following your VibeLoop channel.',
        time: '1h ago',
      },
      {
        id: 'act-5',
        type: 'likes',
        user: 'dr_kwame_ai',
        text: 'sent a ⚡ Spark Tip (+100 Coins) on your clip.',
        time: '2h ago',
      },
    ];
    const merged = [
      ...notifications.map((n: any, idx: number) => ({
        id: n.id || `real-${idx}`,
        type: (n.type || 'likes').toLowerCase().includes('comment')
          ? 'comments'
          : (n.type || '').toLowerCase().includes('follow')
          ? 'followers'
          : (n.type || '').toLowerCase().includes('mention')
          ? 'mentions'
          : 'likes',
        user: n.actorUsername || 'creator',
        text: n.message || 'interacted with your broadcast',
        time: 'Just now',
      })),
      ...base,
    ];
    if (activityFilter === 'all') return merged;
    return merged.filter((item) => item.type === activityFilter);
  }, [notifications, activityFilter]);

  const sendQuickDm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dmDraft.trim()) return;
    const text = dmDraft.trim();
    setDmDraft('');
    setLocalDmMessages((prev) => ({
      ...prev,
      [activeDmUser]: [
        ...(prev[activeDmUser] || []),
        { sender: session?.profile?.username || 'you', text, time: 'Just now' },
      ],
    }));
    onNotify(`✉️ Message delivered to @${activeDmUser}`);
  };

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', zIndex: 28 }}>
      {/* Collapsible Left Navigation Rail */}
      <nav
        aria-label="VibeLoop Main Navigation"
        data-vl-rail="true"
        className="vl-nav"
        style={{
          width: isCollapsed ? 64 : 210,
          transition: 'width 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
          padding: isCollapsed ? '12px 8px' : '12px 10px',
          borderRadius: 18,
          background: 'rgba(20, 24, 38, 0.94)',
          backdropFilter: 'blur(16px)',
          border: '1px solid #262E45',
          boxShadow: '0 14px 34px rgba(0, 0, 0, 0.38)',
          boxSizing: 'border-box',
        }}
      >
        {navItems
          .filter((item) =>
            railSearch.trim()
              ? item.label.toLowerCase().includes(railSearch.trim().toLowerCase())
              : true
          )
          .map((item) => {
            const isSelected =
              (item.isView && activeView === item.isView && !activeBlade) ||
              (item.isBlade && activeBlade === item.isBlade);

            const btnStyle: React.CSSProperties = {
              display: 'flex',
              alignItems: 'center',
              justifyContent: isCollapsed ? 'center' : 'flex-start',
              gap: 11,
              padding: isCollapsed ? '10px 0' : '9px 12px',
              borderRadius: 12,
              border: isSelected ? '1px solid rgba(0, 120, 212, 0.65)' : '1px solid transparent',
              background: isSelected
                ? 'linear-gradient(90deg, rgba(0, 120, 212, 0.24), rgba(79, 70, 229, 0.18))'
                : 'transparent',
              color: isSelected ? '#38BDF8' : '#E2E8F0',
              fontWeight: isSelected ? 800 : 600,
              fontSize: 13.5,
              cursor: 'pointer',
              textDecoration: 'none',
              position: 'relative',
              width: '100%',
              boxSizing: 'border-box',
              transition: 'all 0.14s ease',
            };

            const inner = (
              <>
                <span style={{ display: 'inline-flex', flexShrink: 0 }}>{item.icon}</span>
                {!isCollapsed && (
                  <span style={{ flex: 1, textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.label}
                  </span>
                )}
                {item.badge !== undefined && !isCollapsed && (
                  <span
                    style={{
                      padding: '1px 7px',
                      borderRadius: 999,
                      background:
                        item.id === 'market' || item.id === 'watch_party'
                          ? 'rgba(33, 201, 183, 0.2)'
                          : item.id === 'bazaar_eat' || item.id === 'deals_earn'
                            ? 'rgba(249, 115, 22, 0.22)'
                            : item.id === 'ai_studio'
                              ? 'rgba(129, 140, 248, 0.24)'
                              : item.id === 'music_books'
                                ? 'rgba(168, 85, 247, 0.24)'
                                : item.id === 'orders_saved'
                                  ? 'rgba(56, 189, 248, 0.22)'
                                  : item.id === 'vl_tube'
                                    ? 'rgba(239, 68, 68, 0.24)'
                                    : '#0078D4',
                      color:
                        item.id === 'market' || item.id === 'watch_party'
                          ? '#5EEAD4'
                          : item.id === 'bazaar_eat' || item.id === 'deals_earn'
                            ? '#FDBA74'
                            : item.id === 'ai_studio'
                              ? '#C7D2FE'
                              : item.id === 'music_books'
                                ? '#E9D5FF'
                                : item.id === 'orders_saved'
                                  ? '#7DD3FC'
                                  : item.id === 'vl_tube'
                                    ? '#FCA5A5'
                                    : '#FFFFFF',
                      fontSize: 10.5,
                      fontWeight: 900,
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </>
            );

            if (item.href) {
              return (
                <Link key={item.id} href={item.href} title={item.label} style={btnStyle}>
                  {inner}
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                data-vl-nav={item.id}
                onClick={() => {
                  if (item.onClick) {
                    item.onClick();
                    return;
                  }
                  if (item.isBlade) {
                    onToggleBlade(activeBlade === item.isBlade ? null : item.isBlade);
                    return;
                  }
                  if (item.isView) {
                    onToggleBlade(null);
                    onSelectView(item.isView);
                  }
                }}
                style={btnStyle}
              >
                {inner}
              </button>
            );
          })}

        {!isCollapsed && (
          <div
            className="vl-nav-desktop-footer"
            style={{
              marginTop: 8,
              paddingTop: 10,
              borderTop: '1px solid #2A3147',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <Link
                href="/studio"
                style={{
                  padding: '6px 8px',
                  borderRadius: 999,
                  background: '#121624',
                  border: '1px solid #2E364F',
                  color: '#FACC15',
                  fontSize: 11,
                  fontWeight: 800,
                  textDecoration: 'none',
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                }}
              >
                ⚡ Get Coins
              </Link>
              <button
                type="button"
                onClick={() => onNotify('📲 VibeLoop Desktop & Mobile App Ready!')}
                style={{
                  padding: '6px 8px',
                  borderRadius: 999,
                  background: '#121624',
                  border: '1px solid #2E364F',
                  color: '#E2E8F0',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                📲 Get App
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('vibeloop-open-locale-modal'))}
                style={{
                  padding: '6px 8px',
                  borderRadius: 999,
                  background: '#121624',
                  border: '1px solid #2E364F',
                  color: '#CBD5E1',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                🌍 Region · $
              </button>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('vibeloop-toggle-bg-picker'))}
                style={{
                  padding: '6px 8px',
                  borderRadius: 999,
                  background: '#121624',
                  border: '1px solid #2E364F',
                  color: '#CBD5E1',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                🖼️ Theme
              </button>
            </div>
            <div style={{ fontSize: 10.5, color: '#64748B', padding: '0 4px', lineHeight: 1.35 }}>
              VibeLoop · ConnectLn Universe
            </div>
          </div>
        )}
      </nav>

      {/* Slide-Out Flyout Blade (Messages | Activity | More Tools & Settings) */}
      {activeBlade && (
        <aside
          data-vl-blade={activeBlade}
          aria-label={`VibeLoop ${activeBlade} flyout blade`}
          style={{
            position: 'absolute',
            left: 72,
            top: 0,
            width: 340,
            maxHeight: 680,
            overflowY: 'auto',
            padding: 18,
            borderRadius: 18,
            background: 'rgba(20, 24, 38, 0.98)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(0, 120, 212, 0.5)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
            zIndex: 60,
            color: '#FAFAFA',
          }}
        >
          {activeBlade === 'messages' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 900, color: '#38BDF8', letterSpacing: 0.4 }}>
                    VIBELOOP · DIRECT CHAT
                  </div>
                  <h3 style={{ margin: '2px 0 0', fontSize: 17, fontWeight: 800 }}>Messages</h3>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleBlade(null)}
                  style={{ background: 'none', border: 'none', color: '#94A3B8', fontSize: 15, cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 10, borderBottom: '1px solid #2A3147' }}>
                {['studio_nora', 'chef_kenji', 'kasiedu', 'maya_cinematics'].map((u) => {
                  const active = activeDmUser === u;
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setActiveDmUser(u)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 999,
                        border: active ? '1px solid #0078D4' : '1px solid #2E364F',
                        background: active ? 'rgba(0, 120, 212, 0.24)' : '#151928',
                        color: active ? '#38BDF8' : '#CBD5E1',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      @{u}
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  marginTop: 12,
                  height: 270,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: 10,
                  borderRadius: 12,
                  background: '#111522',
                  border: '1px solid #232A3E',
                }}
              >
                {(localDmMessages[activeDmUser] || []).map((m, idx) => {
                  const isMe = m.sender !== activeDmUser;
                  return (
                    <div
                      key={idx}
                      style={{
                        alignSelf: isMe ? 'flex-end' : 'flex-start',
                        maxWidth: '84%',
                        padding: '8px 11px',
                        borderRadius: 12,
                        background: isMe ? '#0078D4' : '#1E2438',
                        color: '#FAFAFA',
                        fontSize: 12.5,
                        lineHeight: 1.4,
                      }}
                    >
                      <div>{m.text}</div>
                      <div style={{ fontSize: 10, color: isMe ? '#BAE6FD' : '#94A3B8', marginTop: 3 }}>
                        @{m.sender} · {m.time}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={sendQuickDm} style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                <input
                  value={dmDraft}
                  onChange={(e) => setDmDraft(e.target.value)}
                  placeholder={`Message @${activeDmUser}...`}
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    borderRadius: 10,
                    border: '1px solid #303850',
                    background: '#111522',
                    color: '#FAFAFA',
                    fontSize: 12.5,
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '9px 14px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#0078D4',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: 12.5,
                    cursor: 'pointer',
                  }}
                >
                  Send
                </button>
              </form>

              <div style={{ marginTop: 10, textAlign: 'right' }}>
                <Link href="/inbox" style={{ fontSize: 11.5, color: '#38BDF8', fontWeight: 700, textDecoration: 'none' }}>
                  Open Full Inbox &amp; Threads →
                </Link>
              </div>
            </div>
          )}

          {activeBlade === 'activity' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 900, color: '#21C9B7', letterSpacing: 0.4 }}>
                    VIBELOOP · REAL-TIME PULSE
                  </div>
                  <h3 style={{ margin: '2px 0 0', fontSize: 17, fontWeight: 800 }}>Activity</h3>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleBlade(null)}
                  style={{ background: 'none', border: 'none', color: '#94A3B8', fontSize: 15, cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                {(
                  [
                    { id: 'all', label: 'All activity' },
                    { id: 'likes', label: 'Likes' },
                    { id: 'comments', label: 'Comments' },
                    { id: 'mentions', label: 'Mentions & tags' },
                    { id: 'followers', label: 'Followers' },
                  ] as const
                ).map((f) => {
                  const active = activityFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setActivityFilter(f.id)}
                      style={{
                        padding: '5px 11px',
                        borderRadius: 999,
                        border: active ? '1px solid #FAFAFA' : '1px solid #303850',
                        background: active ? '#FAFAFA' : '#161B2B',
                        color: active ? '#10131D' : '#CBD5E1',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {syntheticActivity.map((act) => (
                  <div
                    key={act.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: '#151A2A',
                      border: '1px solid #262E45',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div style={{ fontSize: 12.5, lineHeight: 1.4 }}>
                      <Link
                        href={`/u/${encodeURIComponent(act.user)}`}
                        style={{ color: '#38BDF8', fontWeight: 800, textDecoration: 'none' }}
                      >
                        @{act.user}
                      </Link>{' '}
                      <span style={{ color: '#E2E8F0' }}>{act.text}</span>
                      <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 2 }}>{act.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeBlade === 'more' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 900, color: '#38BDF8', letterSpacing: 0.4 }}>
                    VIBELOOP · WORKSPACE COMMANDS
                  </div>
                  <h3 style={{ margin: '2px 0 0', fontSize: 17, fontWeight: 800 }}>Settings &amp; Creator Tools</h3>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleBlade(null)}
                  style={{ background: 'none', border: 'none', color: '#94A3B8', fontSize: 15, cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>Inbox &amp; Quick Access</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
                <button
                  type="button"
                  onClick={() => onToggleBlade('messages')}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 11,
                    background: '#151A2A',
                    border: '1px solid #262E45',
                    color: '#F8FAFC',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  💬 Messages
                </button>
                <button
                  type="button"
                  onClick={() => onToggleBlade('activity')}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 11,
                    background: '#151A2A',
                    border: '1px solid #262E45',
                    color: '#F8FAFC',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>🔔 Activity</span>
                  {unreadCount > 0 && (
                    <span
                      style={{
                        padding: '1px 6px',
                        borderRadius: 999,
                        background: '#0078D4',
                        color: '#FFFFFF',
                        fontSize: 10,
                        fontWeight: 900,
                      }}
                    >
                      {unreadCount}
                    </span>
                  )}
                </button>
              </div>

              <div style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>Settings</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
                <div
                  style={{
                    padding: '9px 12px',
                    borderRadius: 11,
                    background: '#151A2A',
                    border: '1px solid #262E45',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>🌐 Language &amp; VLDUB</span>
                  <select
                    value={vldubLang || 'original'}
                    onChange={(e) => {
                      onChangeVldubLang?.(e.target.value);
                      onNotify(`🌐 Workspace & Subtitle Language set to ${e.target.value.toUpperCase()}`);
                    }}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 8,
                      border: '1px solid #334155',
                      background: '#0F1320',
                      color: '#FAFAFA',
                      fontSize: 11.5,
                    }}
                  >
                    <option value="original">English (US)</option>
                    <option value="es">Español (ES)</option>
                    <option value="fr">Français (FR)</option>
                    <option value="tw">Twi / Akan (GH)</option>
                    <option value="sw">Kiswahili (KE)</option>
                    <option value="ar">العربية (AR)</option>
                    <option value="zh">中文 (ZH)</option>
                  </select>
                </div>

                <div
                  style={{
                    padding: '9px 12px',
                    borderRadius: 11,
                    background: '#151A2A',
                    border: '1px solid #262E45',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>🎨 VibeLoop Theme</span>
                  <select
                    value={themeSurface}
                    onChange={(e) => {
                      const val = e.target.value as any;
                      setThemeSurface(val);
                      onNotify(`🎨 Applied VibeLoop Theme: ${val.replace('_', ' ').toUpperCase()}`);
                    }}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 8,
                      border: '1px solid #334155',
                      background: '#0F1320',
                      color: '#FAFAFA',
                      fontSize: 11.5,
                    }}
                  >
                    <option value="vibe_dark">VibeLoop Dark</option>
                    <option value="midnight_glass">Midnight Glass</option>
                    <option value="cobalt_aura">Cobalt Aura</option>
                  </select>
                </div>
              </div>

              <div style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>Tools</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 14 }}>
                {[
                  { label: '📊 VibeLoop Creator Studio', href: '/studio' },
                  { label: '✨ Create Visual Effects & Filters', action: () => { onToggleBlade(null); onOpenCreate(); } },
                  { label: '🚀 Promote Post & Audience Boost', href: '/studio?tab=posts' },
                  { label: '📡 LIVE Broadcast Director Tools', href: '/live' },
                  { label: '⚡ Get Coins & Creator Wallet', href: '/studio?tab=monetization' },
                  {
                    label: '🛍️ Shop & Sell on VL Market',
                    action: () => {
                      onToggleBlade(null);
                      onSelectView('market');
                    },
                  },
                ].map((tool) =>
                  tool.href ? (
                    <Link
                      key={tool.label}
                      href={tool.href}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 11,
                        background: '#151A2A',
                        border: '1px solid #262E45',
                        color: '#FAFAFA',
                        fontSize: 12.5,
                        fontWeight: 700,
                        textDecoration: 'none',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span>{tool.label}</span>
                      <span style={{ color: '#64748B' }}>→</span>
                    </Link>
                  ) : (
                    <button
                      key={tool.label}
                      type="button"
                      onClick={tool.action}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 11,
                        background: '#151A2A',
                        border: '1px solid #262E45',
                        color: '#FAFAFA',
                        fontSize: 12.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        textAlign: 'left',
                      }}
                    >
                      <span>{tool.label}</span>
                      <span style={{ color: '#64748B' }}>→</span>
                    </button>
                  )
                )}
              </div>

              <div style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>Other</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <Link
                  href="/discover"
                  style={{
                    padding: '9px 12px',
                    borderRadius: 11,
                    background: '#151A2A',
                    border: '1px solid #262E45',
                    color: '#E2E8F0',
                    fontSize: 12.5,
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  ❓ Help Center &amp; Keyboard Shortcuts
                </Link>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '6px 10px',
                    padding: '6px 10px',
                    fontSize: 11,
                    color: '#94A3B8',
                  }}
                >
                  <Link href="/privacy-policy" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                    Privacy
                  </Link>
                  <span>·</span>
                  <Link href="/terms" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                    Terms
                  </Link>
                  <span>·</span>
                  <Link href="/contact" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                    Contact (Expedite Consults LLC)
                  </Link>
                </div>
                {session?.sessionId && (
                  <div
                    title={String(session.sessionId)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 9,
                      background: 'rgba(116, 102, 245, 0.10)',
                      border: '1px solid rgba(116, 102, 245, 0.25)',
                      color: '#CBD5E1',
                      fontSize: 11,
                      fontWeight: 600,
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    }}
                  >
                    Session: {String(session.sessionId).slice(0, 18)}…
                  </div>
                )}
                {session?.authenticated && (
                  <button
                    type="button"
                    data-vl-logout-btn="true"
                    onClick={async () => {
                      try {
                        localStorage.removeItem('vl_cached_session_v1');
                        localStorage.removeItem('vl_cached_feed_v1');
                        localStorage.removeItem('vl_cached_feed_v2');
                        localStorage.removeItem('vl_watched_clips_v1');
                      } catch {}
                      await fetch('/api/v1/auth', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'logout' }),
                      });
                      window.location.href = '/suite';
                    }}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 11,
                      background: 'rgba(244, 63, 94, 0.12)',
                      border: '1px solid rgba(244, 63, 94, 0.35)',
                      color: '#FDA4AF',
                      fontSize: 12.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    🚪 Log out
                  </button>
                )}
              </div>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}

/**
 * Integrated Bottom Player Control Bar (Play/Pause, Timecode, Auto-Scroll Switch, 1.0x Speed, CC, VLPIP, Mute).
 */
export function VibeLoopBottomPlayerBar({
  isPlaying,
  onTogglePlay,
  elapsedSec,
  durationSec,
  autoScroll,
  onToggleAutoScroll,
  viewerSpeed,
  onCycleSpeed,
  ccEnabled,
  onToggleCc,
  isMuted,
  onToggleMute,
  onTriggerPip,
  useTvStage,
}: {
  isPlaying: boolean;
  onTogglePlay: () => void;
  elapsedSec: number;
  durationSec: number;
  autoScroll: boolean;
  onToggleAutoScroll: () => void;
  viewerSpeed: number;
  onCycleSpeed: () => void;
  ccEnabled: boolean;
  onToggleCc: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onTriggerPip: () => void;
  useTvStage: boolean;
}) {
  const fmt = (s: number) => {
    const sec = Math.max(0, Math.floor(s || 0));
    const m = Math.floor(sec / 60);
    const r = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  return (
    <div
      data-vl-player-bar="true"
      style={{
        width: useTvStage ? '100%' : 392,
        maxWidth: '100%',
        padding: '8px 14px',
        borderRadius: 14,
        background: 'rgba(22, 27, 42, 0.96)',
        border: '1px solid #2A3147',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
          style={{
            background: 'none',
            border: 'none',
            color: '#FAFAFA',
            fontSize: 13,
            fontWeight: 900,
            cursor: 'pointer',
            padding: '2px 4px',
          }}
        >
          {isPlaying ? '⏸' : '▶'}
        </button>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: '#CBD5E1', fontVariantNumeric: 'tabular-nums' }}>
          {fmt(elapsedSec)} / {fmt(durationSec)}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          data-vl-autoscroll="true"
          onClick={onToggleAutoScroll}
          title="Auto-scroll to next broadcast when current clip finishes"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: 'none',
            border: 'none',
            color: autoScroll ? '#5EEAD4' : '#94A3B8',
            fontSize: 11,
            fontWeight: 800,
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <span>Auto scroll</span>
          <span
            style={{
              width: 28,
              height: 16,
              borderRadius: 999,
              background: autoScroll ? '#0078D4' : '#334155',
              position: 'relative',
              display: 'inline-block',
              transition: 'background 0.16s ease',
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: 2,
                left: autoScroll ? 14 : 2,
                width: 12,
                height: 12,
                borderRadius: 6,
                background: '#FFFFFF',
                transition: 'left 0.16s ease',
              }}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={onCycleSpeed}
          title="Cycle playback speed"
          style={{
            padding: '2px 7px',
            borderRadius: 6,
            border: '1px solid #334155',
            background: '#111522',
            color: '#FAFAFA',
            fontSize: 11,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          {viewerSpeed.toFixed(1)}x
        </button>

        <button
          type="button"
          onClick={onToggleCc}
          title="Toggle synchronized captions (VLC)"
          style={{
            padding: '2px 6px',
            borderRadius: 6,
            border: ccEnabled ? '1px solid #0078D4' : '1px solid #334155',
            background: ccEnabled ? 'rgba(0, 120, 212, 0.22)' : '#111522',
            color: ccEnabled ? '#38BDF8' : '#94A3B8',
            fontSize: 10.5,
            fontWeight: 900,
            cursor: 'pointer',
          }}
        >
          CC
        </button>

        <button
          type="button"
          onClick={onTriggerPip}
          title="VLPIP · Floating Picture-in-Picture Mini-Player"
          style={{
            padding: '2px 6px',
            borderRadius: 6,
            border: '1px solid #334155',
            background: '#111522',
            color: '#CBD5E1',
            fontSize: 11,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          ⧉
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={isMuted ? 'Unmute audio' : 'Mute audio'}
          style={{
            background: 'none',
            border: 'none',
            color: '#FAFAFA',
            fontSize: 13,
            cursor: 'pointer',
            padding: 0,
          }}
        >
          {isMuted ? '🔇' : '🔊'}
        </button>
      </div>
    </div>
  );
}

/**
 * Center Workspace Views for `market`, `explore`, `following`, `friends`, `series`, and `live_hub`.
 */
export function VibeLoopCenterHubView({
  view,
  onSelectView,
  videos: rawParentVideos,
  forYouLeadVideo,
  sessionSeed,
  onPlayVideoIndex: rawOnPlayVideoIndex,
  activeLiveRooms,
  onNotify,
  onOpenCreate,
}: {
  view: Exclude<VlViewMode, 'for_you'>;
  onSelectView: (v: VlViewMode) => void;
  videos: any[];
  forYouLeadVideo?: any | null;
  sessionSeed?: string;
  onPlayVideoIndex: (idx: number) => void;
  activeLiveRooms: any[];
  onNotify: (msg: string) => void;
  onOpenCreate: () => void;
}) {
  // Per-tab video diversification: every video-showing tab gets its own deterministic offset, coprime stride,
  // and regional de-clustering so tabs never all open on the same video or cluster on one region!
  const videos = useMemo(() => {
    if (!Array.isArray(rawParentVideos) || rawParentVideos.length <= 1) {
      return Array.isArray(rawParentVideos) ? rawParentVideos : [];
    }
    const excludeIds = new Set<string>();
    const excludeBuckets = new Set<VideoRegionBucket>();
    if (forYouLeadVideo?.id) {
      excludeIds.add(String(forYouLeadVideo.id));
      const b = classifyVideoRegionBucket(forYouLeadVideo);
      if (b !== 'commerce_spot') excludeBuckets.add(b);
    } else if (rawParentVideos[0]?.id) {
      excludeIds.add(String(rawParentVideos[0].id));
      const b = classifyVideoRegionBucket(rawParentVideos[0]);
      if (b !== 'commerce_spot') excludeBuckets.add(b);
    }
    return buildDistinctTabVideoList(
      rawParentVideos,
      `hub_tab_${view}`,
      sessionSeed || 'vl_default_seed',
      excludeIds,
      excludeBuckets
    );
  }, [rawParentVideos, view, sessionSeed, forYouLeadVideo?.id]);

  const onPlayVideoIndex = useCallback(
    (tabIdx: number) => {
      const picked = videos[tabIdx];
      const trueParentIdx = picked?.id
        ? rawParentVideos.findIndex((pv) => pv?.id === picked.id)
        : -1;
      rawOnPlayVideoIndex(trueParentIdx >= 0 ? trueParentIdx : tabIdx);
    },
    [videos, rawParentVideos, rawOnPlayVideoIndex]
  );
  // Market state
  const [marketSearch, setMarketSearch] = useState('');
  const [marketSearchOpen, setMarketSearchOpen] = useState(false);
  const [marketSearchHighlightIdx, setMarketSearchHighlightIdx] = useState(0);
  const [marketCategory, setMarketCategory] = useState('All');
  const [retailerFilter, setRetailerFilter] = useState<string>('All Sources');
  const [globalCountry, setGlobalCountry] = useState('US');
  const [globalLang, setGlobalLang] = useState('en');
  const [globalRegionFilter, setGlobalRegionFilter] = useState<'ALL' | 'LOCAL' | 'NA' | 'EU' | 'AF' | 'ME' | 'APAC' | 'LATAM'>('ALL');
  const [globalModalOpen, setGlobalModalOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [globalModalContinent, setGlobalModalContinent] = useState<'ALL' | 'NA' | 'EU' | 'AF' | 'ME' | 'APAC' | 'LATAM'>('ALL');
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  }, [view]);

  useEffect(() => {
    const normalizeWorkspaceLang = (raw: string): string => {
      const low = String(raw || '').toLowerCase();
      if (low === 'zh-cn' || low === 'zh-tw' || low === 'zh') return 'zh';
      if (low === 'ak' || low === 'tw') return 'tw';
      return low;
    };
    try {
      let hydratedCountry = '';
      let hydratedLang = '';
      const saved = localStorage.getItem('vlGlobalLocale');
      if (saved) {
        const p = JSON.parse(saved);
        if (p?.country && GLOBAL_COUNTRIES.some((c) => c.code === p.country)) hydratedCountry = p.country;
        const norm = normalizeWorkspaceLang(p?.lang);
        if (norm && GLOBAL_LANGUAGES.some((l) => l.code === norm)) hydratedLang = norm;
      }
      if (!hydratedCountry) {
        const sc = (localStorage.getItem('vl_global_country_v1') || '').toUpperCase();
        if (sc && GLOBAL_COUNTRIES.some((c) => c.code === sc)) hydratedCountry = sc;
      }
      if (!hydratedLang) {
        const sl = normalizeWorkspaceLang(localStorage.getItem('vl_global_lang_v1') || '');
        if (sl && GLOBAL_LANGUAGES.some((l) => l.code === sl)) hydratedLang = sl;
      }
      const sp = new URLSearchParams(window.location.search);
      const qc = (sp.get('country') || '').toUpperCase();
      const ql = normalizeWorkspaceLang(sp.get('lang') || '');
      if (qc && GLOBAL_COUNTRIES.some((c) => c.code === qc)) hydratedCountry = qc;
      if (ql && GLOBAL_LANGUAGES.some((l) => l.code === ql)) hydratedLang = ql;
      if (hydratedCountry) setGlobalCountry(hydratedCountry);
      if (hydratedLang) setGlobalLang(hydratedLang);
    } catch (_) {}

    const onLocaleChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ country?: string; lang?: string }>).detail;
      if (!detail) return;
      const nc = String(detail.country || '').toUpperCase();
      const nl = normalizeWorkspaceLang(detail.lang || '');
      if (nc && GLOBAL_COUNTRIES.some((c) => c.code === nc)) setGlobalCountry(nc);
      if (nl && GLOBAL_LANGUAGES.some((l) => l.code === nl)) setGlobalLang(nl);
    };
    window.addEventListener('vl:locale-changed', onLocaleChanged);
    return () => window.removeEventListener('vl:locale-changed', onLocaleChanged);
  }, []);
  const applyVlGlobalLocale = (nextCountry: string, nextLang?: string) => {
    const found = GLOBAL_COUNTRIES.find((c) => c.code === nextCountry) || GLOBAL_COUNTRIES[0];
    const resolvedLang = nextLang && GLOBAL_LANGUAGES.some((l) => l.code === nextLang) ? nextLang : found.defaultLang;
    const shellLang = resolvedLang === 'zh' ? 'zh-CN' : resolvedLang === 'tw' ? 'ak' : resolvedLang;
    setGlobalCountry(found.code);
    setGlobalLang(resolvedLang);
    try {
      localStorage.setItem('vlGlobalLocale', JSON.stringify({ country: found.code, lang: resolvedLang }));
      localStorage.setItem('vl_global_country_v1', found.code);
      localStorage.setItem('vl_global_lang_v1', shellLang);
      window.dispatchEvent(new CustomEvent('vl:workspace-locale-changed', { detail: { country: found.code, lang: shellLang } }));
    } catch (_) {}
    const langMeta = GLOBAL_LANGUAGES.find((l) => l.code === resolvedLang);
    onNotify(`${found.flag} VibeLoop Market switched to ${found.nativeName} (${langMeta?.nativeName || resolvedLang.toUpperCase()} · ${found.currency})`);
  };
  const [localModalOpen, setLocalModalOpen] = useState(false);
  const [localModalVertical, setLocalModalVertical] = useState<'department_store' | 'global_roots' | 'vitalroot' | 'restaurant'>('department_store');
  const [localModalLocation, setLocalModalLocation] = useState('');
  const [localModalPlaces, setLocalModalPlaces] = useState<any[]>([]);
  const [localModalPlaceMeta, setLocalModalPlaceMeta] = useState<any>(null);
  const [localModalBusy, setLocalModalBusy] = useState(false);
  const [selectedLocalStoreByCountry, setSelectedLocalStoreByCountry] = useState<Record<string, { name: string; address: string }>>({});
  const loadLocalPlaces = async (
    vert: 'department_store' | 'global_roots' | 'vitalroot' | 'restaurant',
    locQuery?: string,
    coords?: { lat: number; lng: number },
    countryOverride?: string
  ) => {
    setLocalModalVertical(vert);
    setLocalModalOpen(true);
    setLocalModalBusy(true);
    const cc = (countryOverride || globalCountry || 'US').toUpperCase();
    const qs = new URLSearchParams({ view: 'local_places', vertical: vert, country: cc });
    const qStr = (locQuery !== undefined ? locQuery : localModalLocation).trim();
    if (qStr) qs.set('location', qStr);
    if (coords?.lat && coords?.lng) {
      qs.set('lat', String(coords.lat));
      qs.set('lng', String(coords.lng));
    }
    try {
      const r = await fetch(`/api/v1/market?${qs.toString()}`, { cache: 'no-store' });
      const d = await r.json().catch(() => ({}));
      setLocalModalPlaces(Array.isArray(d?.places) ? d.places : []);
      setLocalModalPlaceMeta(d?.place || null);
    } catch (_) {
      setLocalModalPlaces([]);
    } finally {
      setLocalModalBusy(false);
    }
  };
  const [marketSubView, setMarketSubView] = useState<'store' | 'bazaar_dept' | 'new_arrivals' | 'bazaar_live' | 'bazaar_eat' | 'describe_sell' | 'orders' | 'sell' | 'coupons' | 'watchlist' | 'auctions'>('store');
  const marketViewRef = useRef<HTMLDivElement | null>(null);
  const marketResultsGridRef = useRef<HTMLDivElement | null>(null);
  const scrollMarketResultsIntoView = () => {
    if (typeof window === 'undefined') return;
    const doScroll = () => {
      marketResultsGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    requestAnimationFrame(doScroll);
    window.setTimeout(doScroll, 90);
  };
  const selectMarketCategoryAndJump = (nextCat: string) => {
    setMarketCategory(nextCat);
    setSelectedCompanyId('ALL');
    setMarketSearch('');
    setMarketDisplayLimit(48);
    if (nextCat !== 'Global World' && globalRegionFilter !== 'ALL') {
      setGlobalRegionFilter('ALL');
    }
    if (marketSubView !== 'store' && marketSubView !== 'auctions') {
      setMarketSubView('store');
    }
    scrollMarketResultsIntoView();
  };
  const jumpToMarketView = (nextView: 'store' | 'bazaar_dept' | 'new_arrivals' | 'bazaar_live' | 'bazaar_eat' | 'describe_sell' | 'orders' | 'sell' | 'coupons' | 'watchlist' | 'auctions') => {
    setMarketSubView(nextView);
    if (typeof window !== 'undefined') {
      requestAnimationFrame(() => {
        marketViewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };
  const [accountRole, setAccountRole] = useState<'buyer' | 'seller'>('buyer');
  const [bazaarCompanies, setBazaarCompanies] = useState<any[]>([]);
  const [bazaarCompanyProducts, setBazaarCompanyProducts] = useState<RealRetailProduct[]>([]);
  const [sellerListings, setSellerListings] = useState<RealRetailProduct[]>([]);
  const [newArrivalsLimit, setNewArrivalsLimit] = useState(24);
  const [marketDisplayLimit, setMarketDisplayLimit] = useState(48);
  const [pendingMarketProductFocus, setPendingMarketProductFocus] = useState<{ productId?: string; query?: string } | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('ALL');
  const [sellerModalOpen, setSellerModalOpen] = useState(false);
  const [sellerTitle, setSellerTitle] = useState('');
  const [sellerCategory, setSellerCategory] = useState('Creator Gear');
  const [sellerPrice, setSellerPrice] = useState('149');
  const [sellerOrigPrice, setSellerOrigPrice] = useState('199');
  const [sellerImageUrl, setSellerImageUrl] = useState('');
  const [sellerSpecs, setSellerSpecs] = useState('');
  const [sellerCompanyPartner, setSellerCompanyPartner] = useState('');
  const [sellerListingMode, setSellerListingMode] = useState<'fixed' | 'auction_bin' | 'best_offer'>('auction_bin');
  const [sellerCondition, setSellerCondition] = useState<'Brand New' | 'Open Box' | 'Certified Refurbished'>('Brand New');
  const [submittingListing, setSubmittingListing] = useState(false);

  // eBay & Amazon Super-Upgrade State: Sort, Price/Rating/Condition Filters, Watchlist, Compare, Auctions, Make Offer, PDP Gallery/Reviews/Q&A, Promo Codes, Save for Later, Returns & Invoices
  const [marketSort, setMarketSort] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating_desc' | 'discount_desc' | 'ending_soon'>('featured');
  const [maxPriceFilter, setMaxPriceFilter] = useState<number>(2500);
  const [minRatingFilter, setMinRatingFilter] = useState<number>(0);
  const [conditionFilter, setConditionFilter] = useState<'ALL' | 'Brand New' | 'Open Box' | 'Certified Refurbished'>('ALL');
  const [selectedConditionByItem, setSelectedConditionByItem] = useState<Record<string, 'Brand New' | 'Open Box' | 'Certified Refurbished'>>({});
  const [watchlistIds, setWatchlistIds] = useState<string[]>(['bb-dji-mic2', 'amz-camlink-4k']);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState<boolean>(false);

  // eBay Live Auctions & Bidding State
  const [auctionStateById, setAuctionStateById] = useState<
    Record<string, { currentBid: number; bidsCount: number; highBidder: string; history: Array<{ bidder: string; amount: number; time: string }> }>
  >({
    'bb-dji-mic2': {
      currentBid: 215.0,
      bidsCount: 14,
      highBidder: '@marcus_sound',
      history: [
        { bidder: '@marcus_sound', amount: 215.0, time: '4m ago' },
        { bidder: '@studio_nora', amount: 205.0, time: '19m ago' },
        { bidder: '@alex_builds', amount: 195.0, time: '42m ago' },
      ],
    },
    'wmt-osmo-se': {
      currentBid: 48.0,
      bidsCount: 9,
      highBidder: '@maya_motion',
      history: [
        { bidder: '@maya_motion', amount: 48.0, time: '7m ago' },
        { bidder: '@chef_kenji', amount: 44.0, time: '28m ago' },
      ],
    },
    'bh-sony-zv1f': {
      currentBid: 310.0,
      bidsCount: 18,
      highBidder: '@alex_builds',
      history: [
        { bidder: '@alex_builds', amount: 310.0, time: '2m ago' },
        { bidder: '@maya_motion', amount: 295.0, time: '15m ago' },
      ],
    },
  });
  const [bidModalProduct, setBidModalProduct] = useState<RealRetailProduct | null>(null);
  const [bidInputAmount, setBidInputAmount] = useState<string>('');
  const [maxAutoBidAmount, setMaxAutoBidAmount] = useState<string>('');

  // eBay Make Offer / Instant Negotiation State
  const [offerModalProduct, setOfferModalProduct] = useState<RealRetailProduct | null>(null);
  const [offerInputAmount, setOfferInputAmount] = useState<string>('');
  const [offerMessage, setOfferMessage] = useState<string>('');
  const [offerDecision, setOfferDecision] = useState<{
    status: 'accepted' | 'countered' | 'declined';
    offeredUsd: number;
    counterUsd?: number;
    note: string;
  } | null>(null);

  // Amazon PDP Upgrades: Active Tab, Gallery Index, Video Preview, Subscribe & Save, Reviews & Q&A, Ask Seller
  const [pdpTab, setPdpTab] = useState<'overview' | 'reviews' | 'qa' | 'seller'>('overview');
  const [pdpMediaIdx, setPdpMediaIdx] = useState<number>(0);
  const [pdpSubscribeSave, setPdpSubscribeSave] = useState<boolean>(false);
  const [pdpGiftReceipt, setPdpGiftReceipt] = useState<boolean>(false);
  const [pdpReviewsByItem, setPdpReviewsByItem] = useState<
    Record<string, Array<{ id: string; author: string; stars: number; title: string; body: string; verified: boolean; date: string; mediaTag?: string }>>
  >({});
  const [newReviewStars, setNewReviewStars] = useState<number>(5);
  const [newReviewTitle, setNewReviewTitle] = useState<string>('');
  const [newReviewBody, setNewReviewBody] = useState<string>('');
  const [pdpQaByItem, setPdpQaByItem] = useState<
    Record<string, Array<{ id: string; q: string; a: string; author: string; answeredBy: string; date: string }>>
  >({});
  const [newQaQuestion, setNewQaQuestion] = useState<string>('');
  const [sellerChatInput, setSellerChatInput] = useState<string>('');
  const [sellerChatByItem, setSellerChatByItem] = useState<
    Record<string, Array<{ from: 'buyer' | 'seller'; text: string; time: string }>>
  >({});

  // Cart & Checkout Upgrades: Live Promo Code Redemption & Save for Later
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [savedForLaterItems, setSavedForLaterItems] = useState<
    Array<{
      id: string;
      title: string;
      brand: string;
      sku: string;
      priceUsd: number;
      origUsd: number;
      coinsPrice: number;
      retailer: string;
      retailerColor: string;
      imageUrl: string;
      productUrl: string;
      specs: string;
      qty: number;
    }>
  >([]);

  // Post-Purchase: Self-Service Returns / QR Return Label & Printable Tax Invoice Modals
  const [returnModalOrder, setReturnModalOrder] = useState<any | null>(null);
  const [returnReason, setReturnReason] = useState<string>('Changed my mind / Ordered by mistake');
  const [returnResolution, setReturnResolution] = useState<'instant_refund' | 'replacement' | 'vl_coins_bonus'>('instant_refund');
  const [returnSubmittedByOrder, setReturnSubmittedByOrder] = useState<
    Record<string, { rmaId: string; reason: string; resolution: string; createdAt: string }>
  >({});
  const [invoiceModalOrder, setInvoiceModalOrder] = useState<any | null>(null);

  // Load 80 Bazaar Connected Companies + Seller Listings + Cross-Device Persisted Orders
  useEffect(() => {
    fetch('/api/v1/market', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ok) {
          setBazaarCompanies(d.companies || []);
          setBazaarCompanyProducts(d.bazaarCompanyProducts || []);
          setSellerListings(d.sellerListings || []);
          if (Array.isArray(d.orders) && d.orders.length > 0) {
            setOrders((prev) => {
              const seen = new Set<string>();
              const merged: any[] = [];
              for (const o of [...d.orders, ...prev]) {
                if (!o?.id || seen.has(o.id)) continue;
                seen.add(o.id);
                merged.push({
                  id: o.id,
                  title: o.title || 'VibeLoop Order',
                  retailer: o.retailer || 'SPHERA-BAZAAR',
                  status: o.status || 'Order Confirmed · Ready for Courier Dispatch',
                  date: o.date || 'Synced',
                  totalUsd: Number(o.totalUsd || 0),
                  address: o.address || 'VLEF Express Delivery',
                  deliveryStep: typeof o.deliveryStep === 'number' ? o.deliveryStep : 1,
                  items: Array.isArray(o.items) ? o.items : [],
                });
              }
              return merged;
            });
          }
        }
      })
      .catch(() => {});
  }, []);

  // Listen for global top-header product/company search triggers (`vl:market-quick-search`) + pending sessionStorage handoff from video Quick-Buy
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const applyFocus = (detail: { query?: string; companyId?: string; productId?: string; productTitle?: string }) => {
      if (typeof detail.query === 'string' && detail.query.trim()) {
        setMarketSearch(detail.query);
        setMarketCategory('All');
        setMarketSubView('store');
      }
      if (detail.companyId) {
        setSelectedCompanyId(detail.companyId);
        setMarketSubView('store');
      }
      if (detail.productId || detail.productTitle || detail.query) {
        if (detail.productTitle || detail.query) {
          setMarketSearch(detail.productTitle || detail.query || '');
        }
        setMarketCategory('All');
        setMarketSubView('store');
        setPendingMarketProductFocus({
          productId: detail.productId,
          query: detail.productTitle || detail.query,
        });
      }
    };
    try {
      const raw = sessionStorage.getItem('vl_pending_market_focus');
      if (raw) {
        sessionStorage.removeItem('vl_pending_market_focus');
        const parsed = JSON.parse(raw);
        if (parsed) applyFocus(parsed);
      }
    } catch {}
    const onQuickSearch = (ev: Event) => {
      applyFocus((ev as CustomEvent)?.detail || {});
    };
    window.addEventListener('vl:market-quick-search', onQuickSearch);
    return () => window.removeEventListener('vl:market-quick-search', onQuickSearch);
  }, [view]);

  // Auto-open the exact matched Bazaar Product Detail & Payment Panel when arriving from Video-in-Video, Mini-Player, or Quick Buy
  useEffect(() => {
    if (!pendingMarketProductFocus) return;
    const pool = [
      ...sellerListings,
      ...REAL_FLASH_DEAL_PRODUCTS,
      ...REAL_PREMIUM_STUDIO_PRODUCTS,
      ...bazaarCompanyProducts,
    ];
    if (pool.length === 0) return;
    const pid = String(pendingMarketProductFocus.productId || '').toLowerCase();
    const q = String(pendingMarketProductFocus.query || '').trim().toLowerCase();
    const exact =
      (pid && pool.find((p) => p.id.toLowerCase() === pid || p.sku.toLowerCase() === pid)) ||
      (q && pool.find((p) => p.title.toLowerCase() === q || p.title.toLowerCase().includes(q)));
    if (exact) {
      setPdpProduct(exact);
      setPdpTab('overview');
      setPdpMediaIdx(0);
      setPendingMarketProductFocus(null);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (bazaarCompanyProducts.length > 0) {
      // Fallback: synthesize PDP directly from clicked product so the user ALWAYS lands on Features + Live Stripe Payment
      const meta: any = pendingMarketProductFocus;
      if (meta.query || meta.productId) {
        const priceNum = Math.max(1, Number(meta.priceUsd || 49.99));
        setPdpProduct({
          id: String(meta.productId || `vl-${Date.now()}`),
          sku: String(meta.sku || meta.productId || 'BZR-LIVE').toUpperCase(),
          title: String(meta.query || 'SPHERA-BAZAAR Featured Product'),
          brand: String(meta.brand || 'SPHERA-BAZAAR'),
          category: 'Tech & Creator Gear',
          priceUsd: priceNum,
          origUsd: Number((priceNum * 1.18).toFixed(2)),
          discountPct: 15,
          coinsPrice: Math.round(priceNum * 50),
          retailer: 'SPHERA-BAZAAR Official',
          retailerColor: '#10B981',
          rating: '4.9 ★',
          reviewsCount: '128 verified orders',
          badge: '⚡ Featured Video Drop',
          imageUrl: String(meta.imageUrl || REAL_PREMIUM_STUDIO_PRODUCTS[0]?.imageUrl || ''),
          productUrl: `https://bazaar-standalone.vercel.app/?product=${encodeURIComponent(String(meta.productId || ''))}`,
          specs: 'Verified SPHERA-BAZAAR & VibeLoop Market item · Fast Tracked Shipping (Free $50+) · Secure Live Stripe Checkout (Card, Apple Pay, Google Pay, Link) · Buyer Protection included.',
        });
        setPdpTab('overview');
        setPdpMediaIdx(0);
      }
      setPendingMarketProductFocus(null);
    }
  }, [pendingMarketProductFocus, bazaarCompanyProducts, sellerListings]);
  const [cartItems, setCartItems] = useState<
    Array<{
      id: string;
      title: string;
      brand: string;
      sku: string;
      priceUsd: number;
      origUsd: number;
      coinsPrice: number;
      retailer: string;
      retailerColor: string;
      imageUrl: string;
      productUrl: string;
      specs: string;
      qty: number;
    }>
  >([]);
  const [pdpProduct, setPdpProduct] = useState<RealRetailProduct | null>(null);
  const [pdpQty, setPdpQty] = useState(1);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3>(1);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [shipFirst, setShipFirst] = useState('');
  const [shipLast, setShipLast] = useState('');
  const [shipEmail, setShipEmail] = useState('');
  const [shipPhone, setShipPhone] = useState('');
  const [shipAddr, setShipAddr] = useState('');
  const [shipCity, setShipCity] = useState('');
  const [shipState, setShipState] = useState('');
  const [shipZip, setShipZip] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardNum, setCardNum] = useState('');
  const [cardExp, setCardExp] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [payWithCoins, setPayWithCoins] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    id: string;
    email: string;
    address: string;
    items: Array<{ id: string; title: string; priceUsd: number; qty: number; retailer: string; imageUrl: string }>;
    subtotal: number;
    date: string;
  } | null>(null);
  const [deliverySpeed, setDeliverySpeed] = useState<'standard' | 'express'>('express');
  const [activeDelivery, setActiveDelivery] = useState<{
    orderId: string;
    speed: 'standard' | 'express';
    fee: number;
    etaLabel: string;
    address: string;
    step: 1 | 2 | 3 | 4 | 5;
    routePct: number;
    statusText: string;
    driver: { name: string; rating: string; trips: string; vehicle: string; avatar: string; handle?: string; phone?: string } | null;
    items: Array<{ id: string; title: string; priceUsd: number; qty: number; retailer: string; imageUrl: string }>;
    subtotal: number;
  } | null>(null);

  // Driver Internet Call (VibeLoop Network Only) & SMS Messaging State
  const [driverCommPanel, setDriverCommPanel] = useState<'none' | 'call' | 'sms'>('none');
  const [netCallState, setNetCallState] = useState<'idle' | 'connecting' | 'connected'>('idle');
  const [netCallSeconds, setNetCallSeconds] = useState<number>(0);
  const [netCallMicMuted, setNetCallMicMuted] = useState<boolean>(false);
  const [netCallSpeakerOn, setNetCallSpeakerOn] = useState<boolean>(true);
  const [netCallMicLevel, setNetCallMicLevel] = useState<number>(18);
  const [netCallTranscript, setNetCallTranscript] = useState<string>('');
  const [netCallRoomUrl, setNetCallRoomUrl] = useState<string>('');
  const netCallStreamRef = useRef<MediaStream | null>(null);
  const netCallTimerRef = useRef<any>(null);

  const [driverSmsPhone, setDriverSmsPhone] = useState<string>('+12402607898');
  const [driverSmsInput, setDriverSmsInput] = useState<string>('');
  const [sendingDriverSms, setSendingDriverSms] = useState<boolean>(false);
  const [driverSmsThread, setDriverSmsThread] = useState<
    Array<{
      id: string;
      direction: 'outbound_sms' | 'inbound_sms';
      from: string;
      text: string;
      status: string;
      createdAt: string;
    }>
  >([]);

  const speakDriverVoiceOverInternet = useCallback(
    (speechText: string) => {
      setNetCallTranscript(speechText);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && netCallSpeakerOn) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(speechText);
          utter.lang = 'en-US';
          utter.rate = 1.02;
          utter.pitch = 0.96;
          window.speechSynthesis.speak(utter);
        } catch {}
      }
    },
    [netCallSpeakerOn]
  );

  const stopDriverInternetCall = useCallback(() => {
    if (netCallTimerRef.current) {
      clearInterval(netCallTimerRef.current);
      netCallTimerRef.current = null;
    }
    if (netCallStreamRef.current) {
      netCallStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      netCallStreamRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    setNetCallState('idle');
    setNetCallSeconds(0);
  }, []);

  const startDriverInternetCall = useCallback(
    async (deliv: NonNullable<typeof activeDelivery>) => {
      const drv = deliv.driver || {
        name: 'Marcus Johnson',
        rating: '4.9',
        trips: '1,247',
        vehicle: '🚗 Silver Toyota Camry • MJ-4821',
        avatar: '👨🏾',
      };
      const drvHandle = `@${drv.name.toLowerCase().split(' ')[0]}_courier`;
      setDriverCommPanel('call');
      setNetCallState('connecting');
      setNetCallSeconds(0);
      setNetCallTranscript(`Connecting encrypted VibeLoop Network Internet Voice Call to ${drv.name} (${drvHandle})…`);

      // Request real microphone stream for browser-to-browser VibeLoop Network Internet Call
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        navigator.mediaDevices
          .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
          .then((stream) => {
            netCallStreamRef.current = stream;
          })
          .catch(() => {});
      }

      try {
        const res = await fetch('/api/v1/market', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'initiate_driver_call',
            orderId: deliv.orderId,
            driverName: drv.name,
            driverHandle: drvHandle,
            vehicle: drv.vehicle,
            address: deliv.address,
          }),
        });
        const data = await res.json();
        if (data?.callSession?.p2pRoomUrl) {
          setNetCallRoomUrl(data.callSession.p2pRoomUrl);
        }
        setNetCallState('connected');
        const greeting =
          data?.callSession?.greetingText ||
          `Hello! This is ${drv.name} (${drvHandle}) on the VibeLoop Internet Network for order #${deliv.orderId}. I'm coordinating delivery to ${deliv.address}. How can I help you?`;
        speakDriverVoiceOverInternet(greeting);
        if (netCallTimerRef.current) clearInterval(netCallTimerRef.current);
        netCallTimerRef.current = setInterval(() => {
          setNetCallSeconds((s) => s + 1);
          setNetCallMicLevel(15 + Math.floor(Math.random() * 68));
        }, 1000);
        onNotify(`🟢 VibeLoop Network Internet Call connected with ${drv.name} (${drvHandle})!`);
      } catch {
        setNetCallState('connected');
        speakDriverVoiceOverInternet(
          `Hello! This is ${drv.name} (${drvHandle}) connected on the VibeLoop Internet Call Network for order #${deliv.orderId}.`
        );
      }
    },
    [onNotify, speakDriverVoiceOverInternet]
  );

  const handleSendDriverSms = useCallback(
    async (e?: React.FormEvent, presetText?: string) => {
      if (e) e.preventDefault();
      if (!activeDelivery) return;
      const textToSend = (presetText ?? driverSmsInput).trim();
      if (!textToSend || sendingDriverSms) return;
      const drv = activeDelivery.driver || {
        name: 'Marcus Johnson',
        rating: '4.9',
        trips: '1,247',
        vehicle: '🚗 Silver Toyota Camry • MJ-4821',
        avatar: '👨🏾',
      };
      setSendingDriverSms(true);
      if (!presetText) setDriverSmsInput('');
      try {
        const res = await fetch('/api/v1/market', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'send_driver_sms',
            orderId: activeDelivery.orderId,
            driverName: drv.name,
            driverPhone: driverSmsPhone.trim() || '+12402607898',
            vehicle: drv.vehicle,
            address: activeDelivery.address,
            smsText: textToSend,
          }),
        });
        const data = await res.json();
        if (res.ok && data?.ok) {
          if (Array.isArray(data.thread)) {
            setDriverSmsThread(data.thread);
          } else if (data.outboundSms && data.driverReply) {
            setDriverSmsThread((prev) => [...prev, data.outboundSms, data.driverReply]);
          }
          onNotify(`💬 SMS delivered to ${drv.name} (${driverSmsPhone}) — reply received!`);
        } else {
          onNotify(data?.error || 'Could not send SMS.');
        }
      } finally {
        setSendingDriverSms(false);
      }
    },
    [activeDelivery, driverSmsInput, driverSmsPhone, onNotify, sendingDriverSms]
  );
  const [orders, setOrders] = useState<
    Array<{
      id: string;
      title: string;
      retailer: string;
      status: string;
      date: string;
      totalUsd: number;
      address: string;
      deliveryStep: 1 | 2 | 3 | 4 | 5;
      items: Array<{ id: string; title: string; priceUsd: number; qty: number; retailer: string; imageUrl: string }>;
    }>
  >([
    {
      id: 'VL-BZR-8841',
      title: 'DJI Mic 2 (2 TX + 1 RX + Charging Case) Wireless Microphone',
      retailer: 'Ingram Micro · Bazaar Connected',
      status: 'Delivered via VL Express Courier',
      date: 'Today',
      totalUsd: 279.0,
      address: '100 Broadcast Plaza, Suite 400',
      deliveryStep: 5,
      items: [
        {
          id: 'bb-dji-mic2',
          title: 'DJI Mic 2 (2 TX + 1 RX + Charging Case) All-in-One Wireless Microphone',
          priceUsd: 279.0,
          qty: 1,
          retailer: 'Ingram Micro · Bazaar Connected',
          imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=640&q=80',
        },
      ],
    },
  ]);
  const [countdownSec, setCountdownSec] = useState(19 * 3600 + 54 * 60 + 23);

  // Live 5-Step Courier Delivery Progression (Order Confirmed -> Driver Assigned -> Picking Up Items -> On The Way -> Delivered)
  useEffect(() => {
    if (!activeDelivery || activeDelivery.step >= 5) return;
    const drivers = [
      { name: 'Marcus Johnson', rating: '4.9', trips: '1,247', vehicle: '🚗 Silver Toyota Camry • MJ-4821', avatar: '👨🏾' },
      { name: 'Aisha Okonkwo', rating: '4.8', trips: '982', vehicle: '🚙 White Honda CR-V • AO-3356', avatar: '👩🏾' },
      { name: 'David Chen', rating: '5.0', trips: '2,103', vehicle: '🚗 Blue Toyota Corolla • DC-7714', avatar: '👨🏻' },
      { name: 'Fatou Diallo', rating: '4.9', trips: '1,567', vehicle: '🚙 Black Hyundai Elantra • FD-6690', avatar: '👩🏾' },
    ];
    const assignedDriver = activeDelivery.driver || drivers[0];
    const delayMs = activeDelivery.speed === 'express' ? 2400 : 3600;
    const timer = setTimeout(() => {
      setActiveDelivery((prev) => {
        if (!prev || prev.step >= 5) return prev;
        const nextStep = (prev.step + 1) as 1 | 2 | 3 | 4 | 5;
        const statusMap: Record<number, { text: string; pct: number }> = {
          2: { text: `${assignedDriver.name} assigned & heading to ${prev.items[0]?.retailer || 'store'}`, pct: 25 },
          3: { text: `${assignedDriver.name} is picking up your verified items`, pct: 52 },
          4: { text: `${assignedDriver.name} is on the way to your door!`, pct: 82 },
          5: { text: '🎉 Delivered! Enjoy your new studio gear', pct: 100 },
        };
        const st = statusMap[nextStep] || { text: prev.statusText, pct: prev.routePct };
        setOrders((ordList) =>
          ordList.map((o) =>
            o.id === prev.orderId
              ? {
                  ...o,
                  deliveryStep: nextStep,
                  status:
                    nextStep === 5
                      ? '🎉 Delivered to Door'
                      : `Step ${nextStep}/5 · ${st.text}`,
                }
              : o
          )
        );
        return {
          ...prev,
          step: nextStep,
          routePct: st.pct,
          statusText: st.text,
          etaLabel: nextStep === 5 ? 'DELIVERED' : prev.etaLabel,
          driver: assignedDriver,
        };
      });
    }, delayMs);
    return () => clearTimeout(timer);
  }, [activeDelivery]);

  // Explore state
  const [exploreCategory, setExploreCategory] = useState('All');

  // Series state
  const [seriesCatalog, setSeriesCatalog] = useState<EpisodicSeriesItem[]>(EPISODIC_SERIES_CATALOG);
  const [seriesRankTab, setSeriesRankTab] = useState<'All' | 'Rankings' | 'Latest'>('All');
  const [seriesSetting, setSeriesSetting] = useState('All Settings');
  const [seriesGenre, setSeriesGenre] = useState('All Topics');
  const [seriesWindow, setSeriesWindow] = useState<'all' | '7d' | '30d'>('all');
  const [activeSeriesId, setActiveSeriesId] = useState<string>('ser-1');
  const [activeEpisodeIdx, setActiveEpisodeIdx] = useState<number>(0);
  const [seriesPlayerMuted, setSeriesPlayerMuted] = useState<boolean>(false);
  const [showPublishEpisodeModal, setShowPublishEpisodeModal] = useState<boolean>(false);
  const [newEpSeriesId, setNewEpSeriesId] = useState<string>('ser-1');
  const [newEpTitle, setNewEpTitle] = useState<string>('');
  const [newEpTakeaway, setNewEpTakeaway] = useState<string>('');
  const [newEpVideoUrl, setNewEpVideoUrl] = useState<string>('');
  const [newEpFileName, setNewEpFileName] = useState<string | null>(null);
  const seriesPlayerRef = useRef<HTMLDivElement | null>(null);
  const seriesFileInputRef = useRef<HTMLInputElement | null>(null);

  // Network / Friends follow map
  const [followedMap, setFollowedMap] = useState<Record<string, boolean>>({});

  // LIVE Hub category & selected stage video
  const [liveHubMode, setLiveHubMode] = useState<'rooms' | 'tv_247'>('rooms');
  const [liveCategory, setLiveCategory] = useState('For You');
  const [selectedLiveChannelId, setSelectedLiveChannelId] = useState<string | null>(null);
  const [liveStageMuted, setLiveStageMuted] = useState<boolean>(false);
  const liveStageMutedRef = useRef<boolean>(false);
  liveStageMutedRef.current = liveStageMuted;
  const liveAutoMutedRef = useRef<boolean>(false);
  const liveHubStageRef = useRef<HTMLDivElement | null>(null);
  const liveStageVideoRef = useRef<HTMLVideoElement | null>(null);
  const liveStageYtIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [tubeInitialVideoId, setTubeInitialVideoId] = useState<string | null>(null);

  useEffect(() => {
    if (view !== 'live_hub' || liveHubMode !== 'rooms') return;
    return attachVideoFreezeWatchdog(() => liveStageVideoRef.current, {
      shouldBePlaying: () => view === 'live_hub' && liveHubMode === 'rooms',
    });
  }, [view, liveHubMode]);

  useEffect(() => {
    if (view !== 'live_hub') {
      try {
        liveStageVideoRef.current?.pause();
        sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'pauseVideo');
      } catch {}
      return;
    }

    const unsubYt = attachYouTubeTelemetryListener(
      () => liveStageYtIframeRef.current,
      (info) => {
        if (info.playerState === 1 && !liveStageMutedRef.current) {
          sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'unMute');
          sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'setVolume', [100]);
        }
      }
    );

    const unlockLiveAudio = (ev: Event) => {
      const targetEl = ev?.target as HTMLElement | null;
      if (targetEl?.closest?.('[data-vl-live-mute-btn="true"]')) return;
      if (!liveAutoMutedRef.current) return;
      liveAutoMutedRef.current = false;
      setLiveStageMuted(false);
      if (liveStageVideoRef.current) {
        liveStageVideoRef.current.volume = 1;
        liveStageVideoRef.current.muted = false;
        liveStageVideoRef.current.play().catch(() => {});
      }
      if (liveStageYtIframeRef.current) {
        sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'unMute');
        sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'setVolume', [100]);
        sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'playVideo');
      }
    };

    window.addEventListener('pointerdown', unlockLiveAudio, { capture: true, passive: true });
    window.addEventListener('keydown', unlockLiveAudio, { capture: true, passive: true });
    return () => {
      unsubYt();
      window.removeEventListener('pointerdown', unlockLiveAudio, { capture: true } as any);
      window.removeEventListener('keydown', unlockLiveAudio, { capture: true } as any);
    };
  }, [view, selectedLiveChannelId, liveCategory]);
  const universalAdPool = useUniversalPlatformAdPool(videos);
  const [exploreAdStep, setExploreAdStep] = useState<number>(0);

  const openHubProductInMarket = useCallback(
    (prod: any) => {
      if (!prod) return;
      const pillar = resolveAdPillar(prod);
      if (pillar === 'bazaar_eat' || pillar === 'music_books') {
        routeUniversalAdDestination(prod, { onSelectView });
        return;
      }
      const focusPayload = {
        productId: prod.id || '',
        productTitle: prod.title || '',
        query: prod.title || '',
        priceUsd: Number(prod.priceUsd || 0),
        imageUrl: prod.imageUrl || '',
        brand: prod.brand || '',
        sku: prod.sku || '',
      };
      try {
        sessionStorage.setItem('vl_pending_market_focus', JSON.stringify(focusPayload));
      } catch {}
      onSelectView('market');
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('vl:market-quick-search', { detail: focusPayload }));
      }, 90);
    },
    [onSelectView]
  );

  const scrollWorkspaceTop = useCallback(() => {
    if (typeof window === 'undefined') return;
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, []);

  const openVideoInTube = useCallback(
    (videoId: string) => {
      setTubeInitialVideoId(videoId);
      onSelectView('vl_tube');
      scrollWorkspaceTop();
    },
    [onSelectView, scrollWorkspaceTop]
  );

  useEffect(() => {
    if (view !== 'market') return;
    const t = setInterval(() => {
      setCountdownSec((s) => (s > 0 ? s - 1 : 71678));
    }, 1000);
    return () => clearInterval(t);
  }, [view]);

  const hrs = String(Math.floor(countdownSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((countdownSec % 3600) / 60)).padStart(2, '0');
  const secs = String(countdownSec % 60).padStart(2, '0');

  // 0. VIBELOOP IMAGE STUDIO (Clean AI Image Editing, Screenshot Capture & Recents Tab)
  if (view === 'image_studio') {
    return (
      <VibeLoopImageStudio
        videos={videos}
        onNotify={onNotify}
        onSelectView={onSelectView}
      />
    );
  }

  // 0A-1. AI VIDEO LAB, DESCRIBE & SELL, AND MY ORDERS & SAVED (Option 1 + AI Video Lab)
  if (view === 'ai_studio') {
    return (
      <AiVideoSellOrdersStudio
        videos={videos}
        onNotify={onNotify}
        onSelectView={onSelectView}
        onPlayInTube={openVideoInTube}
        onOpenProductInMarket={openHubProductInMarket}
      />
    );
  }

  // 0A-2. VL TUBE (YouTube-Style Widescreen Watch, Channels, Music & Podcasts — Option 3)
  if (view === 'vl_tube') {
    return (
      <VibeLoopTubeHub
        videos={videos}
        initialVideoId={tubeInitialVideoId}
        onNotify={onNotify}
        onSelectView={onSelectView}
        onOpenProductInMarket={openHubProductInMarket}
      />
    );
  }

  // 0A-3. FLASH DEALS & EARN HUB (Option 2 — Replaces VL Series in Left Rail)
  if (view === 'deals_earn') {
    return (
      <FlashDealsEarnHub
        videos={videos}
        onNotify={onNotify}
        onSelectView={onSelectView}
        onPlayInTube={openVideoInTube}
        onOpenProductInMarket={openHubProductInMarket}
      />
    );
  }

  // 0A-4. DEDICATED ORDERS, TRACKING & SAVED WISHLIST HUB (Replaces Following in Left Rail)
  if (view === 'orders_saved') {
    return (
      <OrdersSavedHub
        videos={videos}
        onNotify={onNotify}
        onSelectView={onSelectView}
        onPlayInTube={openVideoInTube}
        onOpenProductInMarket={openHubProductInMarket}
      />
    );
  }

  // 0A-5. MUSIC, PODCASTS, AUDIOBOOKS & BOOKS HUB (Replaces Friends in Left Rail)
  if (view === 'music_books') {
    return (
      <MusicBooksAudioHub
        videos={videos}
        onNotify={onNotify}
        onSelectView={onSelectView}
        onOpenProductInMarket={openHubProductInMarket}
      />
    );
  }

  // 0A-6. LIVE SYNCED WATCH PARTY & GROUP SHOPPING ROOMS
  if (view === 'watch_party') {
    return (
      <WatchPartyHub
        videos={videos}
        onNotify={onNotify}
        onSelectView={onSelectView}
        onOpenProductInMarket={openHubProductInMarket}
      />
    );
  }

  // 0B. BAZAAR EAT TOP-LEVEL VIEW (Launched from "For You" Bar or Left Rail)
  if (view === 'bazaar_eat') {
    return (
      <div style={{ width: '100%', maxWidth: 1380, margin: '0 auto', padding: '16px 20px 64px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <button
            type="button"
            onClick={() => onSelectView('for_you')}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              border: '1px solid #2A3147',
              background: '#181D2D',
              color: '#E2E8F0',
              fontSize: 12.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ← Back to For You
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectView('market');
              jumpToMarketView('bazaar_eat');
            }}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              border: '1px solid rgba(56, 189, 248, 0.35)',
              background: '#111522',
              color: '#38BDF8',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Open in VL Market →
          </button>
        </div>
        {(() => {
          const eatsCc = GLOBAL_COUNTRIES.find((c) => c.code === globalCountry) || GLOBAL_COUNTRIES[0];
          return (
            <BazaarEatPanel
              countryCode={eatsCc.code}
              countryName={eatsCc.name}
              formatPrice={(usd) => formatGlobalPrice(usd, eatsCc)}
              quickCities={eatsCc.cities}
              useMiles={eatsCc.useMiles}
              onNotify={onNotify}
              onOrderCreated={() => {
                fetch('/api/v1/market')
                  .then((r) => (r.ok ? r.json() : null))
                  .then((d) => {
                    if (d?.orders && Array.isArray(d.orders)) setOrders(d.orders);
                  })
                  .catch(() => {});
              }}
            />
          );
        })()}
      </div>
    );
  }

  // 1. VIBELOOP MARKET (Buyer & Seller Marketplace + 55 Bazaar Connected Companies + Retail Stores)
  if (view === 'market') {
    const activeGlobalCountry = GLOBAL_COUNTRIES.find((c) => c.code === globalCountry) || GLOBAL_COUNTRIES[0];
    const activeGlobalLang = GLOBAL_LANGUAGES.find((l) => l.code === globalLang) || GLOBAL_LANGUAGES[0];
    const isRtl = Boolean(activeGlobalLang.rtl);
    const gt = (key: string, fallback?: string) => {
      const d = GLOBAL_I18N[activeGlobalLang.code] || GLOBAL_I18N.en;
      return d[key] || GLOBAL_I18N.en[key] || fallback || key;
    };
    const gFmt = (usdAmt: number) => formatGlobalPrice(usdAmt, activeGlobalCountry);
    const getEffectivePriceForCondition = (
      item: RealRetailProduct,
      cond?: 'Brand New' | 'Open Box' | 'Certified Refurbished'
    ) => {
      const c = cond || selectedConditionByItem[item.id] || 'Brand New';
      const mult = c === 'Open Box' ? 0.82 : c === 'Certified Refurbished' ? 0.72 : 1.0;
      return Math.round(item.priceUsd * mult * 100) / 100;
    };

    const getNumericRating = (r: string) => {
      const m = String(r || '4.8').match(/(\d+(?:\.\d+)?)/);
      return m ? parseFloat(m[1]) : 4.8;
    };

    const getAuctionStateForItem = (item: RealRetailProduct) => {
      const existing = auctionStateById[item.id];
      if (existing) return existing;
      const startBid = Math.max(15, Math.round(item.priceUsd * 0.68));
      let hash = 0;
      for (let i = 0; i < item.id.length; i++) hash = (hash * 31 + item.id.charCodeAt(i)) >>> 0;
      const bidsCount = 3 + (hash % 14);
      return {
        currentBid: startBid,
        bidsCount,
        highBidder: ['@marcus_sound', '@studio_nora', '@alex_builds', '@maya_motion'][hash % 4],
        history: [
          { bidder: '@marcus_sound', amount: startBid, time: '12m ago' },
          { bidder: '@studio_nora', amount: Math.max(10, startBid - 10), time: '38m ago' },
        ],
      };
    };

    const getWatcherCount = (item: RealRetailProduct) => {
      let hash = 0;
      for (let i = 0; i < item.id.length; i++) hash = (hash * 33 + item.id.charCodeAt(i)) >>> 0;
      return 18 + (hash % 64) + (watchlistIds.includes(item.id) ? 1 : 0);
    };

    const toggleWatchlist = (item: RealRetailProduct) => {
      const exists = watchlistIds.includes(item.id);
      setWatchlistIds((prev) => (exists ? prev.filter((x) => x !== item.id) : [item.id, ...prev]));
      onNotify(
        exists
          ? `♡ Removed "${item.title.slice(0, 32)}…" from your Watchlist`
          : `♥ Added "${item.title.slice(0, 32)}…" to your Watchlist — Price-drop & auction alerts enabled!`
      );
    };

    const toggleCompareItem = (item: RealRetailProduct) => {
      const exists = compareIds.includes(item.id);
      if (exists) {
        setCompareIds((prev) => prev.filter((x) => x !== item.id));
        return;
      }
      if (compareIds.length >= 4) {
        onNotify('⚠️ You can compare up to 4 products side by side.');
        return;
      }
      setCompareIds((prev) => [...prev, item.id]);
      onNotify(`⇄ Added "${item.title.slice(0, 30)}…" to comparison (${compareIds.length + 1}/4)`);
    };

    const handleSellSimilar = (item: RealRetailProduct) => {
      setAccountRole('seller');
      setSellerTitle(item.title);
      setSellerCategory(item.category || 'Creator Gear');
      setSellerPrice(String(Math.max(9, Math.round(item.priceUsd * 0.92))));
      setSellerOrigPrice(String(item.origUsd || item.priceUsd));
      setSellerImageUrl(item.imageUrl);
      setSellerSpecs(item.specs);
      setSellerModalOpen(true);
      onNotify(`♻️ Pre-filled "Sell Similar" template from ${item.brand} — adjust your price & publish!`);
    };

    const computeProductSearchScore = (item: RealRetailProduct, rawQuery: string): number => {
      const q = rawQuery.trim().toLowerCase();
      if (!q) return 1;
      const tokens = q.split(/\s+/).filter(Boolean);
      const titleL = item.title.toLowerCase();
      const brandL = item.brand.toLowerCase();
      const retailerL = item.retailer.toLowerCase();
      const catL = `${item.category} ${item.companyCategory || ''}`.toLowerCase();
      const skuL = item.sku.toLowerCase();
      const hay = `${titleL} ${brandL} ${retailerL} ${catL} ${skuL} ${item.specs.toLowerCase()}`;
      const hayWords = hay.split(/[^a-z0-9]+/).filter(Boolean);

      let totalScore = 0;
      for (const tok of tokens) {
        if (titleL.startsWith(tok) || brandL.startsWith(tok) || skuL.startsWith(tok)) {
          totalScore += 35;
        } else if (hayWords.some((w) => w.startsWith(tok))) {
          totalScore += 25;
        } else if (titleL.includes(tok) || brandL.includes(tok)) {
          totalScore += 18;
        } else if (hay.includes(tok)) {
          totalScore += 10;
        } else {
          return 0;
        }
      }
      if (titleL.includes(q)) totalScore += 20;
      return totalScore;
    };

    const matchFilter = (item: RealRetailProduct) => {
      if (marketSubView === 'watchlist' && !watchlistIds.includes(item.id)) return false;
      if (marketCategory !== 'All' && item.category !== marketCategory) return false;
      if (selectedCompanyId !== 'ALL') {
        if (item.companyId !== selectedCompanyId && item.retailer !== selectedCompanyId && item.brand !== selectedCompanyId) {
          return false;
        }
      }
      if (retailerFilter !== 'All Sources' && retailerFilter !== 'All Retailers' && retailerFilter !== 'Bazaar 80 Companies' && retailerFilter !== 'Bazaar 55 Companies') {
        if (item.retailer !== retailerFilter && item.brand !== retailerFilter) {
          return false;
        }
      }
      const effPrice = getEffectivePriceForCondition(item);
      if (maxPriceFilter < 2500 && effPrice > maxPriceFilter) return false;
      if (minRatingFilter > 0 && getNumericRating(item.rating) < minRatingFilter) return false;
      if (globalRegionFilter === 'LOCAL') {
        if (item.originCountry !== activeGlobalCountry.code && item.regionCode !== activeGlobalCountry.region) return false;
      } else if (globalRegionFilter !== 'ALL') {
        if ((item.regionCode || 'NA') !== globalRegionFilter) return false;
      }
      if (marketSearch.trim() && computeProductSearchScore(item, marketSearch) <= 0) {
        return false;
      }
      return true;
    };

    const combinedPool: RealRetailProduct[] = [
      ...sellerListings.map((s) => ({ ...s, sourceType: 'bazaar_company' as const })),
      ...REAL_FLASH_DEAL_PRODUCTS.map((r) => ({ ...r, sourceType: 'bazaar_company' as const })),
      ...REAL_PREMIUM_STUDIO_PRODUCTS.map((r) => ({ ...r, sourceType: 'bazaar_company' as const })),
      ...bazaarCompanyProducts.map((b) => ({ ...b, sourceType: 'bazaar_company' as const })),
    ];
    const allCatalogProducts = combinedPool
      .filter(matchFilter)
      .slice()
      .sort((a, b) => {
        if (marketSearch.trim()) {
          const scoreDiff = computeProductSearchScore(b, marketSearch) - computeProductSearchScore(a, marketSearch);
          if (scoreDiff !== 0) return scoreDiff;
        }
        if (activeGlobalCountry.code !== 'US' && marketSort === 'featured') {
          const aMatch = a.originCountry === activeGlobalCountry.code ? 2 : a.regionCode === activeGlobalCountry.region ? 1 : 0;
          const bMatch = b.originCountry === activeGlobalCountry.code ? 2 : b.regionCode === activeGlobalCountry.region ? 1 : 0;
          if (aMatch !== bMatch) return bMatch - aMatch;
        }
        if (marketSort === 'price_asc') {
          return getEffectivePriceForCondition(a) - getEffectivePriceForCondition(b);
        }
        if (marketSort === 'price_desc') {
          return getEffectivePriceForCondition(b) - getEffectivePriceForCondition(a);
        }
        if (marketSort === 'rating_desc') {
          return getNumericRating(b.rating) - getNumericRating(a.rating);
        }
        if (marketSort === 'discount_desc') {
          return (b.discountPct || 0) - (a.discountPct || 0);
        }
        if (marketSort === 'ending_soon') {
          return getAuctionStateForItem(b).bidsCount - getAuctionStateForItem(a).bidsCount;
        }
        return 0;
      });

    // eBay / Amazon Live Predictive Typeahead Suggestions (Products + Bazaar Companies + Keyword Completions)
    const predictiveMarketMatches = (() => {
      const q = marketSearch.trim();
      const scoredProducts = (q
        ? combinedPool
            .map((p) => ({ item: p, score: computeProductSearchScore(p, q) }))
            .filter((x) => x.score > 0)
            .sort((a, b) => b.score - a.score)
            .map((x) => x.item)
        : combinedPool.slice(0, 6)
      ).slice(0, 6);

      const qLow = q.toLowerCase();
      const matchingCompanies = q
        ? bazaarCompanies
            .filter((c) => {
              const hay = `${c.name} ${c.catName} ${c.products}`.toLowerCase();
              return qLow.split(/\s+/).every((tok) => hay.includes(tok));
            })
            .slice(0, 4)
        : bazaarCompanies.slice(0, 4);

      const popularKeywords = [
        'DJI Mic 2 Wireless',
        'Sony ZV-1F 4K Camera',
        'Shure MV7+ Podcast Mic',
        'Elgato Key Light Air',
        'RØDECaster Duo Mixer',
        'ATEM Mini Pro Switcher',
        'Polaroid Camera',
        '4K Capture Card',
      ].filter((kw) => !q || kw.toLowerCase().includes(qLow)).slice(0, 5);

      return { scoredProducts, matchingCompanies, popularKeywords };
    })();

    const handlePublishSellerListing = async (e: React.FormEvent) => {
      e.preventDefault();
      if (submittingListing || !sellerTitle.trim()) return;
      setSubmittingListing(true);
      try {
        const res = await fetch('/api/v1/market', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create_listing',
            title: sellerTitle.trim(),
            category: sellerCategory,
            priceUsd: sellerPrice,
            origUsd: sellerOrigPrice,
            imageUrl: sellerImageUrl.trim(),
            specs: sellerSpecs.trim(),
            companyPartner: sellerCompanyPartner.trim(),
          }),
        });
        const out = await res.json();
        if (res.ok && out.listing) {
          setSellerListings((prev) => [out.listing, ...prev]);
          setSellerTitle('');
          setSellerSpecs('');
          setSellerImageUrl('');
          setSellerModalOpen(false);
          setMarketSubView('store');
          setRetailerFilter('All Sources');
          onNotify(`✅ ${out.message}`);
        } else {
          onNotify(`⚠️ ${out.error || 'Could not publish product listing.'}`);
        }
      } catch {
        onNotify('⚠️ Network error while publishing product listing.');
      } finally {
        setSubmittingListing(false);
      }
    };

    const totalCartCount = cartItems.reduce((sum, i) => sum + i.qty, 0);
    const cartSubtotal = cartItems.reduce((sum, i) => sum + i.priceUsd * i.qty, 0);
    const promoDiscountRate =
      appliedPromoCode === 'CREATOR15'
        ? 0.15
        : appliedPromoCode === 'BAZAAR10'
        ? 0.1
        : appliedPromoCode === 'VIP20'
        ? 0.2
        : 0;
    const promoDiscountUsd = Math.round(cartSubtotal * promoDiscountRate * 100) / 100;
    const finalOrderTotalUsd = Math.max(1, Math.round((cartSubtotal - promoDiscountUsd) * 100) / 100);

    const handleApplyPromoCode = (rawCode?: string) => {
      const code = String(rawCode ?? promoCodeInput).trim().toUpperCase();
      if (!code) {
        onNotify('Please enter a promo code (e.g. CREATOR15, BAZAAR10, FREESHIP, COINS2X).');
        return;
      }
      if (['CREATOR15', 'BAZAAR10', 'FREESHIP', 'COINS2X', 'VIP20'].includes(code)) {
        setAppliedPromoCode(code);
        setPromoCodeInput(code);
        const msg =
          code === 'CREATOR15'
            ? '🎟️ Applied CREATOR15 — 15% deducted from your cart total!'
            : code === 'BAZAAR10'
            ? '🎟️ Applied BAZAAR10 — 10% deducted from your cart total!'
            : code === 'VIP20'
            ? '🎟️ Applied VIP20 — 20% VIP discount deducted!'
            : code === 'FREESHIP'
            ? '🚚 Applied FREESHIP — Express Courier fee waived ($0.00)!'
            : '⚡ Applied COINS2X — 2× Creator Coin Cashback activated on this order!';
        onNotify(msg);
      } else {
        onNotify(`⚠️ Promo code "${code}" not recognized. Try CREATOR15, BAZAAR10, FREESHIP, or COINS2X.`);
      }
    };

    const addItemToCart = (
      item: RealRetailProduct,
      qtyToAdd = 1,
      silent = false,
      overridePriceUsd?: number,
      conditionNote?: string
    ) => {
      const effectivePrice =
        typeof overridePriceUsd === 'number'
          ? overridePriceUsd
          : getEffectivePriceForCondition(item);
      const condLabel = conditionNote || selectedConditionByItem[item.id] || 'Brand New';
      const cartItemId = condLabel === 'Brand New' && !overridePriceUsd ? item.id : `${item.id}-${condLabel.toLowerCase().replace(/\s+/g, '-')}`;
      const displayTitle =
        condLabel !== 'Brand New' ? `${item.title} [${condLabel}]` : item.title;
      setCartItems((prev) => {
        const existing = prev.find((c) => c.id === cartItemId);
        if (existing) {
          return prev.map((c) =>
            c.id === cartItemId ? { ...c, qty: c.qty + qtyToAdd, priceUsd: effectivePrice } : c
          );
        }
        return [
          ...prev,
          {
            id: cartItemId,
            title: displayTitle,
            brand: item.brand,
            sku: item.sku,
            priceUsd: effectivePrice,
            origUsd: item.origUsd,
            coinsPrice: Math.round(effectivePrice * 50),
            retailer: item.retailer,
            retailerColor: item.retailerColor,
            imageUrl: item.imageUrl,
            productUrl: item.productUrl,
            specs: item.specs,
            qty: qtyToAdd,
          },
        ];
      });
      if (!silent) {
        onNotify(
          `✅ Added "${displayTitle}" ($${effectivePrice.toFixed(2)} · ${item.retailer}) to your VL Market Cart!`
        );
      }
    };

    const handleBuyNow = (
      item: RealRetailProduct,
      qtyToBuy = 1,
      overridePriceUsd?: number,
      conditionNote?: string
    ) => {
      addItemToCart(item, qtyToBuy, true, overridePriceUsd, conditionNote);
      setPdpProduct(null);
      setBidModalProduct(null);
      setOfferModalProduct(null);
      setCartDrawerOpen(false);
      setCheckoutError(null);
      setCheckoutStep(1);
      setCheckoutOpen(true);
    };

    const handleContinueToReview = () => {
      if (!shipFirst.trim() || !shipEmail.trim() || !shipAddr.trim() || !shipCity.trim()) {
        setCheckoutError('⚠️ Please fill in First Name, Email, Address, and City to continue.');
        return;
      }
      setCheckoutError(null);
      setCheckoutStep(2);
    };

    const handleCompletePurchase = async () => {
      const fullAddr = `${shipAddr.trim()}, ${shipCity.trim()} ${shipState.trim()} ${shipZip.trim()}`.trim();
      const buyerFullName = `${shipFirst.trim()} ${shipLast.trim()}`.trim() || 'VibeLoop Shopper';
      const itemsSnapshot = cartItems.map((c) => ({
        id: c.id,
        title: c.title,
        priceUsd: c.priceUsd,
        qty: c.qty,
        retailer: c.retailer,
        imageUrl: c.imageUrl,
      }));
      const primaryRetailer = itemsSnapshot[0]?.retailer || 'SPHERA-BAZAAR · VibeLoop Market';
      const firstTitle =
        itemsSnapshot.length > 1
          ? `${itemsSnapshot[0].title} (+${itemsSnapshot.length - 1} more)`
          : itemsSnapshot[0]?.title || 'Studio Gear Order';

      if (!payWithCoins) {
        if (!shipEmail.trim() || !shipEmail.includes('@') || !shipAddr.trim() || !shipCity.trim()) {
          setCheckoutError('⚠️ Please enter a valid email and shipping address to launch Stripe Checkout.');
          return;
        }
        setCheckoutError(null);
        setProcessingPayment(true);
        try {
          const resp = await fetch('/api/v1/market', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'market_stripe_checkout',
              customerName: buyerFullName,
              customerEmail: shipEmail.trim(),
              shippingAddress: fullAddr,
              shippingCost: Number(Math.max(0, finalOrderTotalUsd - cartSubtotal).toFixed(2)),
              shippingLabel:
                deliverySpeed === 'express'
                  ? 'VL Express Priority Shipping'
                  : 'Standard Tracked Shipping (3–5 business days)',
              couponCode: appliedPromoCode || undefined,
              items: itemsSnapshot,
            }),
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok || !data?.ok || !data?.url) {
            setCheckoutError(`⚠️ ${data?.error || 'Unable to start live Stripe Checkout. Please try again.'}`);
            setProcessingPayment(false);
            return;
          }
          const orderId = String(data.orderId || `VL-BZR-${Date.now().toString(36).toUpperCase().slice(-6)}`);
          setOrders((prev) => [
            {
              id: orderId,
              title: firstTitle,
              retailer: primaryRetailer,
              status: 'Stripe Checkout Started · Pending Payment',
              date: 'Just now',
              totalUsd: finalOrderTotalUsd,
              address: fullAddr || 'Tracked Shipping',
              deliveryStep: 1,
              items: itemsSnapshot,
            },
            ...prev,
          ]);
          onNotify(`🔒 Redirecting to live Stripe Checkout for Order #${orderId}…`);
          window.location.href = data.url;
          return;
        } catch (err: any) {
          setCheckoutError(`⚠️ Network error starting Stripe Checkout: ${err?.message || 'Please retry.'}`);
          setProcessingPayment(false);
          return;
        }
      }

      // VibeLoop Coins instant in-app settlement
      setCheckoutError(null);
      setProcessingPayment(true);
      setTimeout(() => {
        const orderId = `VL-BZR-${Date.now().toString(36).toUpperCase().slice(-6)}`;

        setOrders((prev) => [
          {
            id: orderId,
            title: firstTitle,
            retailer: primaryRetailer,
            status: 'Order Confirmed · Ready for Courier Dispatch',
            date: 'Just now',
            totalUsd: finalOrderTotalUsd,
            address: fullAddr || 'Local Studio Delivery',
            deliveryStep: 1,
            items: itemsSnapshot,
          },
          ...prev,
        ]);
        // Persist cross-device order into VL Market & VL Business Orders + CRM
        fetch('/api/v1/market', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create_order',
            id: orderId,
            source: 'vl_market_coins',
            title: firstTitle,
            retailer: primaryRetailer,
            status: 'Order Confirmed · Ready for Courier Dispatch',
            totalUsd: Number(finalOrderTotalUsd.toFixed(2)),
            address: fullAddr || 'Local Studio Delivery',
            buyerName: buyerFullName,
            buyerEmail: shipEmail.trim(),
            items: itemsSnapshot,
          }),
        }).catch(() => {});
        setConfirmedOrder({
          id: orderId,
          email: shipEmail.trim(),
          address: fullAddr || 'Local Studio Delivery',
          items: itemsSnapshot,
          subtotal: finalOrderTotalUsd,
          date: 'Just now',
        });
        setCartItems([]);
        setProcessingPayment(false);
        setCheckoutOpen(false);
        onNotify(`🎉 Order #${orderId} confirmed with VibeLoop Coins!`);
      }, 650);
    };

    const handleStartCourierDelivery = (targetOrder?: {
      id: string;
      address: string;
      items: Array<{ id: string; title: string; priceUsd: number; qty: number; retailer: string; imageUrl: string }>;
      subtotal: number;
    }) => {
      const src = targetOrder || confirmedOrder;
      if (!src) return;
      const fee = deliverySpeed === 'express' ? 9.99 : 5.99;
      const etaMin = deliverySpeed === 'express' ? 25 : 50;
      const etaDate = new Date(Date.now() + etaMin * 60000);
      const etaStr = etaDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      setConfirmedOrder(null);
      setActiveDelivery({
        orderId: src.id,
        speed: deliverySpeed,
        fee,
        etaLabel: etaStr,
        address: src.address,
        step: 1,
        routePct: 12,
        statusText: 'Order confirmed · Dispatching nearest VL Express courier…',
        driver: null,
        items: src.items,
        subtotal: src.subtotal,
      });
    };

    const renderProductCard = (item: RealRetailProduct) => {
      const activeCond =
        conditionFilter !== 'ALL'
          ? conditionFilter
          : selectedConditionByItem[item.id] || 'Brand New';
      const condPrice = getEffectivePriceForCondition(item, activeCond);
      const auction = getAuctionStateForItem(item);
      const isWatched = watchlistIds.includes(item.id);
      const isCompared = compareIds.includes(item.id);
      const watchersCount = getWatcherCount(item);

      return (
        <div
          key={item.id}
          data-vl-real-product={item.retailer}
          style={{
            borderRadius: 20,
            overflow: 'hidden',
            background: '#161B29',
            border: isCompared ? '2px solid #38BDF8' : isWatched ? '1.5px solid #10B981' : '1px solid #283048',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.28)',
            transition: 'transform 0.2s ease, border-color 0.2s ease',
          }}
        >
          <div>
            {/* Generous, High-Visibility Product Photo with Watchlist ♥, Compare ⇄, & Auction Badge */}
            <div
              style={{
                position: 'relative',
                height: 224,
                width: '100%',
                background: String(item.imageUrl || '').includes('cdn.shopify.com') ? '#FFFFFF' : '#0E121D',
                overflow: 'hidden',
              }}
            >
              <img
                src={item.imageUrl}
                alt={item.title}
                loading="lazy"
                onClick={() => {
                  setPdpProduct(item);
                  setPdpQty(1);
                  setPdpTab('overview');
                  setPdpMediaIdx(0);
                }}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: String(item.imageUrl || '').includes('cdn.shopify.com') ? 'contain' : 'cover',
                  padding: String(item.imageUrl || '').includes('cdn.shopify.com') ? 10 : 0,
                  boxSizing: 'border-box',
                  cursor: 'pointer',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: 12,
                  left: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                {item.discountPct > 0 && (
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: 'rgba(15, 23, 42, 0.9)',
                      backdropFilter: 'blur(6px)',
                      border: '1px solid rgba(255, 255, 255, 0.16)',
                      color: '#F8FAFC',
                      fontSize: 11,
                      fontWeight: 800,
                    }}
                  >
                    Save {item.discountPct}%
                  </span>
                )}
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: 'rgba(217, 119, 6, 0.92)',
                    color: '#FFFFFF',
                    fontSize: 10.5,
                    fontWeight: 900,
                  }}
                >
                  🔨 Bid ${auction.currentBid} · {auction.bidsCount} bids · {hrs}h {mins}m
                </span>
              </div>

              {/* Top-Right Watchlist ♥ & Compare ⇄ Buttons */}
              <div
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  alignItems: 'flex-end',
                }}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWatchlist(item);
                  }}
                  title={isWatched ? 'Remove from Watchlist' : 'Add to eBay/Amazon Watchlist & Price-Drop Alerts'}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 999,
                    border: isWatched ? '1px solid #34D399' : '1px solid rgba(255,255,255,0.22)',
                    background: isWatched ? 'rgba(6, 55, 36, 0.94)' : 'rgba(15, 23, 42, 0.88)',
                    color: isWatched ? '#34D399' : '#F8FAFC',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {isWatched ? '♥ Watching' : '♡ Watch'} ({watchersCount})
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCompareItem(item);
                  }}
                  title="Compare side-by-side (up to 4 products)"
                  style={{
                    padding: '4px 9px',
                    borderRadius: 999,
                    border: isCompared ? '1px solid #38BDF8' : '1px solid rgba(255,255,255,0.18)',
                    background: isCompared ? 'rgba(0, 120, 212, 0.92)' : 'rgba(15, 23, 42, 0.85)',
                    color: '#FFFFFF',
                    fontSize: 10.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {isCompared ? '✓ Comparing' : '⇄ Compare'}
                </button>
              </div>
              {Boolean(
                item.videoUrl &&
                  !/vibeloop-bazaar-v1\/bzr_|vibeloop-eats-wave4\/|vibeloop-organic-v1\//i.test(
                    String(item.videoUrl)
                  )
              ) && (
                <button
                  type="button"
                  data-vl-watch-ad-card={item.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPdpProduct(item);
                    setPdpQty(1);
                    setPdpTab('overview');
                    setPdpMediaIdx(1);
                  }}
                  title="Watch this product's 1080p HD Video Commercial"
                  style={{
                    position: 'absolute',
                    left: 12,
                    bottom: 10,
                    padding: '5px 11px',
                    borderRadius: 999,
                    border: '1px solid rgba(56, 189, 248, 0.72)',
                    background: 'rgba(10, 15, 30, 0.88)',
                    backdropFilter: 'blur(6px)',
                    color: '#7DD3FC',
                    fontSize: 11,
                    fontWeight: 900,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)',
                  }}
                >
                  ▶ Watch 1080p Ad
                </button>
              )}
            </div>

            <div
              onClick={() => {
                setPdpProduct(item);
                setPdpQty(1);
                setPdpTab('overview');
                setPdpMediaIdx(0);
              }}
              style={{ padding: '18px 20px 10px', cursor: 'pointer' }}
            >
              {/* Metadata Line: Retailer · Brand · Rating */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  fontSize: 12,
                  color: '#94A3B8',
                  fontWeight: 600,
                  marginBottom: 8,
                }}
              >
                <span>
                  {item.retailer} · {item.brand}
                </span>
                <span style={{ color: '#FACC15', fontWeight: 800 }}>
                  {item.rating} <span style={{ color: '#94A3B8', fontWeight: 600 }}>({item.reviewsCount.split(' ')[0]})</span>
                </span>
              </div>

              {/* Clean, Easy-to-Read Product Title */}
              <div
                style={{
                  fontSize: 15.5,
                  fontWeight: 700,
                  color: '#F8FAFC',
                  lineHeight: 1.4,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  minHeight: 44,
                }}
              >
                {item.title}
              </div>
            </div>

            {/* Condition Tier Selector: Brand New | Open Box (-18%) | Certified Refurb (-28%) */}
            <div style={{ padding: '0 20px 10px', display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {(['Brand New', 'Open Box', 'Certified Refurbished'] as const).map((cond) => {
                const isSel = activeCond === cond;
                const tierPrice = getEffectivePriceForCondition(item, cond);
                return (
                  <button
                    key={cond}
                    type="button"
                    onClick={() =>
                      setSelectedConditionByItem((prev) => ({ ...prev, [item.id]: cond }))
                    }
                    style={{
                      padding: '4px 8px',
                      borderRadius: 7,
                      border: isSel ? '1px solid #34D399' : '1px solid #2A324B',
                      background: isSel ? 'rgba(16, 185, 129, 0.16)' : '#101420',
                      color: isSel ? '#34D399' : '#94A3B8',
                      fontSize: 10.5,
                      fontWeight: isSel ? 800 : 600,
                      cursor: 'pointer',
                    }}
                  >
                    {cond === 'Certified Refurbished' ? 'Refurb' : cond} · {gFmt(tierPrice)}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ padding: '8px 20px 20px' }}>
            {/* Price Row + View Details + Sell Similar */}
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 22, fontWeight: 800, color: '#F8FAFC', letterSpacing: -0.4 }}>
                  {gFmt(condPrice)}
                </span>
                {item.origUsd > condPrice && (
                  <span style={{ fontSize: 13, color: '#64748B', textDecoration: 'line-through' }}>
                    {gFmt(item.origUsd)}
                  </span>
                )}
                {item.originLabel && (
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#F472B6' }}>{item.originLabel}</span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => handleSellSimilar(item)}
                  title="Have one to sell? Pre-fill a Seller listing with this item's specs"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#34D399',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Sell Yours
                </button>
                <button
                  type="button"
                  data-vl-open-pdp={item.id}
                  onClick={() => {
                    setPdpProduct(item);
                    setPdpQty(1);
                    setPdpTab('overview');
                    setPdpMediaIdx(0);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#94A3B8',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0,
                    textDecoration: 'underline',
                  }}
                >
                  Details
                </button>
              </div>
            </div>

            {/* Primary Row: Buy Now + Add to Cart */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, marginBottom: 8 }}>
              <button
                type="button"
                data-vl-buy-now={item.id}
                onClick={() => handleBuyNow(item, 1, condPrice, activeCond)}
                style={{
                  padding: '11px 16px',
                  borderRadius: 11,
                  border: 'none',
                  background: '#F8FAFC',
                  color: '#0F172A',
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: 'pointer',
                  textAlign: 'center',
                }}
              >
                {gt('buyNow', 'Buy Now')} ({activeCond === 'Brand New' ? 'New' : activeCond === 'Open Box' ? 'Open Box' : 'Refurb'})
              </button>
              <button
                type="button"
                data-vl-add-cart={item.id}
                onClick={() => addItemToCart(item, 1, false, condPrice, activeCond)}
                style={{
                  padding: '11px 15px',
                  borderRadius: 11,
                  border: '1px solid #323B56',
                  background: '#1E2436',
                  color: '#F8FAFC',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title={gt('addToCart', 'Add to Cart')}
              >
                + {gt('cart', 'Cart')}
              </button>
            </div>

            {/* Secondary eBay Row: Place Bid (Auction) + Make Offer (Instant Negotiation) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                data-vl-place-bid={item.id}
                onClick={() => {
                  setBidModalProduct(item);
                  setBidInputAmount(String(auction.currentBid + 10));
                  setMaxAutoBidAmount(String(auction.currentBid + 35));
                }}
                style={{
                  padding: '8px 10px',
                  borderRadius: 9,
                  border: '1px solid rgba(245, 158, 11, 0.45)',
                  background: 'rgba(245, 158, 11, 0.12)',
                  color: '#FCD34D',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🔨 Place Bid (${auction.currentBid})
              </button>
              <button
                type="button"
                data-vl-make-offer={item.id}
                onClick={() => {
                  setOfferModalProduct(item);
                  setOfferInputAmount(String(Math.round(condPrice * 0.88)));
                  setOfferMessage('Ready for immediate in-app payment & courier dispatch.');
                  setOfferDecision(null);
                }}
                style={{
                  padding: '8px 10px',
                  borderRadius: 9,
                  border: '1px solid rgba(56, 189, 248, 0.45)',
                  background: 'rgba(56, 189, 248, 0.12)',
                  color: '#7DD3FC',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🤝 Make Offer
              </button>
            </div>
          </div>
        </div>
      );
    };

    return (
      <div
        data-vl-market="true"
        dir={isRtl ? 'rtl' : 'ltr'}
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 28,
          paddingBottom: 32,
          color: '#F8FAFC',
        }}
      >
        {/* Top Market Navigation & Search Bar (2-Row Balanced Horizontal Layout) */}
        <div
          style={{
            padding: '16px 22px',
            borderRadius: 18,
            background: '#161B29',
            border: '1px solid #262D42',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {/* Row 1: Navigation Tabs on Left, Country/Language + Account Switcher + Cart on Right */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {(
                [
                  { id: 'store', label: `${gt('allGear', 'All Studio Gear')} (${combinedPool.length})` },
                  { id: 'bazaar_dept', label: gt('bazaarDept', '🏬 Bazaar Dept') },
                  { id: 'new_arrivals', label: gt('newArrivals', '✨ New Arrivals (2026 Drop)') },
                  { id: 'auctions', label: `${gt('auctions', '🔨 Live Auctions & Offers')} (${combinedPool.length})` },
                  { id: 'watchlist', label: `${gt('watchlist', '♥ Watchlist')} (${watchlistIds.length})` },
                  { id: 'bazaar_live', label: gt('bazaarStorefront', 'Bazaar Storefront') },
                  { id: 'bazaar_eat', label: gt('bazaarEat', '🍽️ Bazaar Eat') },
                  { id: 'describe_sell', label: gt('describeSell', '✨ Describe & Sell') },
                  { id: 'orders', label: `${gt('ordersReturns', 'Orders & Returns')} (${orders.length})` },
                  { id: 'sell', label: `Bazaar ${bazaarCompanies.length || 80} Companies (${bazaarCompanies.length || 80})` },
                  { id: 'coupons', label: gt('perks', 'Member Perks') },
                ] as const
              ).map((tab) => {
                const active = marketSubView === tab.id;
                const isDeptTab = tab.id === 'bazaar_dept';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-vl-market-tab={tab.id}
                    onClick={() => jumpToMarketView(tab.id)}
                    style={{
                      padding: '9px 15px',
                      borderRadius: 10,
                      border: active
                        ? isDeptTab
                          ? '1px solid #F472B6'
                          : '1px solid #F8FAFC'
                        : isDeptTab
                          ? '1px solid rgba(110, 13, 58, 0.7)'
                          : '1px solid transparent',
                      background: active
                        ? isDeptTab
                          ? '#6e0d3a'
                          : '#F8FAFC'
                        : isDeptTab
                          ? 'rgba(110, 13, 58, 0.24)'
                          : 'transparent',
                      color: active ? (isDeptTab ? '#FFFFFF' : '#0F172A') : isDeptTab ? '#FBCFE8' : '#CBD5E1',
                      fontSize: 13,
                      fontWeight: active || isDeptTab ? 800 : 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, flexWrap: 'wrap' }}>
              {/* Global 36-Country / 22-Language / Currency Switcher */}
              <button
                type="button"
                data-vl-global-locale-btn="true"
                data-no-translate="true"
                onClick={() => setGlobalModalOpen(true)}
                title="Switch Worldwide Country Storefront, Language & Currency (36 Countries · 22 Languages)"
                style={{
                  padding: '8px 13px',
                  borderRadius: 11,
                  border: '1px solid rgba(244, 114, 182, 0.55)',
                  background: 'rgba(110, 13, 58, 0.35)',
                  color: '#FDF2F8',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>{activeGlobalCountry.flag}</span>
                <span>{activeGlobalCountry.code} · {activeGlobalLang.code.toUpperCase()} · {activeGlobalCountry.currency}</span>
              </button>

              {/* Buyer vs Seller Account Switcher */}
              <div
                data-vl-role-switcher="true"
                style={{
                  display: 'inline-flex',
                  padding: 3,
                  borderRadius: 11,
                  background: '#101420',
                  border: '1px solid #2E364F',
                  gap: 4,
                }}
              >
                <button
                  type="button"
                  data-vl-role-btn="buyer"
                  onClick={() => setAccountRole('buyer')}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 8,
                    border: 'none',
                    background: accountRole === 'buyer' ? '#F8FAFC' : 'transparent',
                    color: accountRole === 'buyer' ? '#0F172A' : '#94A3B8',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {gt('buyerAccount', '🛍️ Buyer Account')}
                </button>
                <button
                  type="button"
                  data-vl-role-btn="seller"
                  onClick={() => setAccountRole('seller')}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 8,
                    border: 'none',
                    background: accountRole === 'seller' ? '#10B981' : 'transparent',
                    color: accountRole === 'seller' ? '#041E13' : '#94A3B8',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {gt('sellerAccount', '🏪 Seller Account')}
                </button>
              </div>

              <button
                type="button"
                data-vl-open-cart="true"
                onClick={() => setCartDrawerOpen(true)}
                style={{
                  padding: '9px 16px',
                  borderRadius: 11,
                  border: 'none',
                  background: '#10B981',
                  color: '#041E13',
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {gt('cart', 'Cart')} ({totalCartCount})
              </button>
            </div>
          </div>

          {/* Row 2: Amazon / eBay Predictive Search Bar with Category Selector & Live Typeahead Dropdown */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              paddingTop: 12,
              borderTop: '1px solid #232A3E',
            }}
          >
            <div style={{ position: 'relative', flex: '1 1 360px', maxWidth: 640 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  borderRadius: 11,
                  border: marketSearchOpen ? '1.5px solid #10B981' : '1px solid #2E364F',
                  background: '#101420',
                  overflow: 'hidden',
                }}
              >
                <select
                  aria-label="Search department category"
                  value={marketCategory}
                  onChange={(e) => {
                    selectMarketCategoryAndJump(e.target.value);
                  }}
                  style={{
                    padding: '9px 10px',
                    border: 'none',
                    borderRight: '1px solid #232A3E',
                    background: '#161B29',
                    color: '#CBD5E1',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    maxWidth: 140,
                  }}
                >
                  {['All', 'Organic Market', 'Global World', 'Bazaar Dept', 'Tech & Creator Gear', 'Global Pantry', 'VitalRoot Wellness', 'Apparel & Merch', 'Home & Studio', 'Arena & Outdoors', 'Beauty & Glow', 'Books & Media', 'Garage & Auto', 'Collector Vault', 'Icebox Jewelry', 'Creator Gear', 'Cameras & Optics', 'Podcast Audio', 'Live Broadcast'].map((c) => (
                    <option key={c} value={c}>
                      {c === 'All' ? 'All Depts' : c === 'Organic Market' ? '🌿 Organic Market' : c}
                    </option>
                  ))}
                </select>
                <input
                  type="search"
                  data-vl-market-search-input="true"
                  value={marketSearch}
                  onFocus={() => setMarketSearchOpen(true)}
                  onBlur={() => setTimeout(() => setMarketSearchOpen(false), 180)}
                  onChange={(e) => {
                    setMarketSearch(e.target.value);
                    setMarketSearchOpen(true);
                    setMarketSearchHighlightIdx(0);
                    if (marketSubView !== 'store') setMarketSubView('store');
                  }}
                  onKeyDown={(e) => {
                    const prods = predictiveMarketMatches.scoredProducts;
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setMarketSearchOpen(true);
                      setMarketSearchHighlightIdx((i) => (prods.length ? (i + 1) % prods.length : 0));
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setMarketSearchOpen(true);
                      setMarketSearchHighlightIdx((i) => (prods.length ? (i - 1 + prods.length) % prods.length : 0));
                    } else if (e.key === 'Enter' && marketSearchOpen && prods[marketSearchHighlightIdx]) {
                      const sel = prods[marketSearchHighlightIdx];
                      setPdpProduct(sel);
                      setPdpQty(1);
                      setPdpTab('overview');
                      setPdpMediaIdx(0);
                      setMarketSearchOpen(false);
                    } else if (e.key === 'Escape') {
                      setMarketSearchOpen(false);
                    }
                  }}
                  placeholder={`Type first letters (e.g. "dji", "son", "mic", "key", "ing") across ${bazaarCompanies.length || 80} Bazaar companies & ${combinedPool.length} items…`}
                  style={{
                    flex: 1,
                    padding: '9px 14px',
                    border: 'none',
                    background: 'transparent',
                    color: '#F8FAFC',
                    fontSize: 13,
                    outline: 'none',
                  }}
                />
                {marketSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setMarketSearch('');
                      setSelectedCompanyId('ALL');
                    }}
                    title="Clear search"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#94A3B8',
                      padding: '0 10px',
                      cursor: 'pointer',
                      fontSize: 13,
                    }}
                  >
                    ✕
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMarketSearchOpen(false);
                    if (marketSubView !== 'store') setMarketSubView('store');
                  }}
                  style={{
                    padding: '9px 14px',
                    border: 'none',
                    background: '#10B981',
                    color: '#041E13',
                    fontSize: 12.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  🔍 Search
                </button>
              </div>

              {/* Amazon / eBay Instant Predictive Autocomplete Panel */}
              {marketSearchOpen && (
                <div
                  data-vl-market-autocomplete="true"
                  onMouseDown={(e) => e.preventDefault()}
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    zIndex: 350,
                    borderRadius: 16,
                    background: '#131826',
                    border: '1px solid #2E364F',
                    boxShadow: '0 24px 64px rgba(0, 0, 0, 0.78)',
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    maxHeight: 480,
                    overflowY: 'auto',
                  }}
                >
                  {/* 1. Quick Keyword Completions */}
                  {predictiveMarketMatches.popularKeywords.length > 0 && (
                    <div>
                      <div style={{ fontSize: 10.5, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>
                        ⚡ Instant Keyword Suggestions
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {predictiveMarketMatches.popularKeywords.map((kw) => (
                          <button
                            key={kw}
                            type="button"
                            onClick={() => {
                              setMarketSearch(kw);
                              setMarketSubView('store');
                              setMarketSearchOpen(false);
                            }}
                            style={{
                              padding: '5px 10px',
                              borderRadius: 999,
                              border: '1px solid #2A324B',
                              background: '#1A2033',
                              color: '#E2E8F0',
                              fontSize: 11.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            🔍 {kw}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 2. Matching Products (Thumbnails + Price + Category + 1-Click Open or Buy) */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 800, color: '#34D399', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        🛍️ Matching Products ({allCatalogProducts.length} found)
                      </span>
                      <span style={{ fontSize: 10.5, color: '#64748B', fontWeight: 700 }}>
                        ↑↓ Navigate · Enter to Open Product
                      </span>
                    </div>
                    {predictiveMarketMatches.scoredProducts.length === 0 ? (
                      <div style={{ padding: '10px 12px', borderRadius: 10, background: '#181E2E', color: '#94A3B8', fontSize: 12 }}>
                        No exact product matches for &ldquo;{marketSearch}&rdquo; — try fewer letters or switch department to All Depts.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {predictiveMarketMatches.scoredProducts.map((prod, idx) => {
                          const highlighted = idx === marketSearchHighlightIdx;
                          return (
                            <div
                              key={prod.id}
                              onMouseEnter={() => setMarketSearchHighlightIdx(idx)}
                              onClick={() => {
                                setPdpProduct(prod);
                                setPdpQty(1);
                                setPdpTab('overview');
                                setPdpMediaIdx(0);
                                setMarketSearchOpen(false);
                              }}
                              style={{
                                padding: '8px 10px',
                                borderRadius: 11,
                                background: highlighted ? 'rgba(16, 185, 129, 0.14)' : '#181E2E',
                                border: highlighted ? '1px solid #10B981' : '1px solid #232A3E',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 10,
                                cursor: 'pointer',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                                <img
                                  src={prod.imageUrl}
                                  alt={prod.title}
                                  style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                                />
                                <div style={{ minWidth: 0 }}>
                                  <div
                                    style={{
                                      fontSize: 12.5,
                                      fontWeight: 800,
                                      color: '#F8FAFC',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {prod.title}
                                  </div>
                                  <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                                    <span style={{ color: '#38BDF8', fontWeight: 700 }}>{prod.brand}</span> · in{' '}
                                    <span style={{ color: '#CBD5E1' }}>{prod.category}</span> ·{' '}
                                    <span style={{ color: '#FACC15', fontWeight: 700 }}>{prod.rating}</span>
                                  </div>
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                                <span style={{ fontSize: 13.5, fontWeight: 900, color: '#34D399' }}>
                                  {gFmt(prod.priceUsd)}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    addItemToCart(prod, 1);
                                    setMarketSearchOpen(false);
                                  }}
                                  style={{
                                    padding: '5px 9px',
                                    borderRadius: 7,
                                    border: 'none',
                                    background: '#F8FAFC',
                                    color: '#0F172A',
                                    fontSize: 11,
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                >
                                  + Cart
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* 3. Matching Bazaar Connected Companies */}
                  {predictiveMarketMatches.matchingCompanies.length > 0 && (
                    <div>
                      <div style={{ fontSize: 10.5, fontWeight: 800, color: '#38BDF8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>
                        🏢 Matching Bazaar Connected Companies
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {predictiveMarketMatches.matchingCompanies.map((comp) => (
                          <button
                            key={comp.id}
                            type="button"
                            onClick={() => {
                              setSelectedCompanyId(comp.id);
                              setMarketSearch('');
                              setMarketSubView('store');
                              setMarketSearchOpen(false);
                              onNotify(`🏢 Filtering catalog by ${comp.name} (${comp.catName})`);
                            }}
                            style={{
                              padding: '6px 11px',
                              borderRadius: 9,
                              border: '1px solid rgba(56, 189, 248, 0.4)',
                              background: 'rgba(56, 189, 248, 0.1)',
                              color: '#7DD3FC',
                              fontSize: 11.5,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            🏢 {comp.name} ({comp.catName}) →
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                data-vl-open-seller-upload="true"
                onClick={() => {
                  setAccountRole('seller');
                  setSellerModalOpen(true);
                }}
                style={{
                  padding: '9px 15px',
                  borderRadius: 11,
                  border: '1px solid rgba(16, 185, 129, 0.5)',
                  background: 'rgba(16, 185, 129, 0.16)',
                  color: '#34D399',
                  fontSize: 12.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                + Upload Product to Market
              </button>

              <button
                type="button"
                data-vl-bazaar-link="true"
                data-href="https://bazaar-standalone.vercel.app/?view=buyer"
                onClick={() => jumpToMarketView('bazaar_live')}
                style={{
                  padding: '9px 14px',
                  borderRadius: 11,
                  border: '1px solid #2E364F',
                  background: '#1E2436',
                  color: '#E2E8F0',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                Open Bazaar View
              </button>

              <a
                href="https://bazaar-standalone.vercel.app/?view=buyer"
                target="_blank"
                rel="noopener noreferrer"
                data-vl-launch-bazaar-buyer="true"
                style={{
                  padding: '9px 14px',
                  borderRadius: 11,
                  background: '#0078D4',
                  color: '#FFFFFF',
                  fontSize: 12.5,
                  fontWeight: 800,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Launch Bazaar Buyer Page ↗
              </a>
            </div>
          </div>
        </div>

        <div ref={marketViewRef} style={{ scrollMarginTop: 84 }} />

        {/* Seller Studio Banner when in Seller Mode on Store or Companies views */}
        {accountRole === 'seller' && (marketSubView === 'store' || marketSubView === 'sell') && (
          <div
            data-vl-seller-studio-banner="true"
            style={{
              padding: '22px 28px',
              borderRadius: 18,
              background: '#11221C',
              border: '1px solid rgba(16, 185, 129, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16,
            }}
          >
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: '#34D399', letterSpacing: 0.5 }}>
                SELLER STUDIO · DIRECT UPLOAD TO &ldquo;ALL STUDIO GEAR&rdquo;
              </div>
              <div style={{ fontSize: 19, fontWeight: 800, color: '#F8FAFC', marginTop: 4 }}>
                Sell Your Studio Equipment, Custom Merch, or Partner Inventory ({sellerListings.length} active seller listings)
              </div>
              <div style={{ fontSize: 13, color: '#A7F3D0', marginTop: 4 }}>
                Products you upload appear immediately in <strong>All Studio Gear</strong> alongside our retail stores and the <strong>{bazaarCompanies.length || 80} Bazaar Connected Companies</strong>.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setSellerModalOpen(true)}
                style={{
                  padding: '12px 20px',
                  borderRadius: 11,
                  border: 'none',
                  background: '#10B981',
                  color: '#041E13',
                  fontSize: 13.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                + Upload New Product to All Studio Gear
              </button>
              <button
                type="button"
                onClick={() => {
                  jumpToMarketView('store');
                  setRetailerFilter('Bazaar 80 Companies');
                }}
                style={{
                  padding: '12px 18px',
                  borderRadius: 11,
                  border: '1px solid rgba(52, 211, 153, 0.45)',
                  background: 'transparent',
                  color: '#F8FAFC',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                View Bazaar &amp; Company Listings ({combinedPool.length})
              </button>
            </div>
          </div>
        )}

        {/* Calm, Human Editorial Header + Unified Category, Source, Sort & Price/Condition/Compare Bar (Store, Auctions & Watchlist views) */}
        {(marketSubView === 'store' || marketSubView === 'auctions' || marketSubView === 'watchlist') && (
          <div
            className="vl-market-editorial-header"
            style={{
              padding: '32px 34px',
              borderRadius: 20,
              background: '#161B29',
              border: '1px solid #262D42',
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
            }}
          >
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#10B981', letterSpacing: 0.5, marginBottom: 8 }}>
                {marketSubView === 'watchlist'
                  ? `♥ YOUR EBAY / AMAZON WATCHLIST · PRICE-DROP & AUCTION ALERTS ACTIVE (${watchlistIds.length} SAVED)`
                  : marketSubView === 'auctions'
                  ? `🔨 LIVE EBAY-STYLE AUCTIONS & BEST OFFERS · ENDS IN ${hrs}H ${mins}M ${secs}S`
                  : `ALL STUDIO MARKET · CONNECTED LIVE TO ${bazaarCompanies.length || 80} BAZAAR COMPANIES`}
              </div>
              <h2 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: '#F8FAFC', letterSpacing: -0.4 }}>
                {marketSubView === 'watchlist'
                  ? 'Watched Studio Gear, Saved Deals & Active Bid Alerts'
                  : marketSubView === 'auctions'
                  ? 'Live Studio Auctions, Max Auto-Bid & Instant Best-Offer Negotiation'
                  : `Curated Studio Gear & ${bazaarCompanies.length || 80} Bazaar Connected Companies`}
              </h2>
              <p style={{ margin: '10px 0 0', fontSize: 14.5, color: '#94A3B8', maxWidth: 740, lineHeight: 1.6 }}>
                Browse and buy products directly across our <strong>{bazaarCompanies.length || 80} Bazaar Connected Companies</strong>—now with <strong>Live Auctions (`Place Bid`)</strong>, <strong>Instant Best Offer (`Make Offer`)</strong>, <strong>Condition Tiers (`New`, `Open Box`, `Refurb`)</strong>, and <strong>Side-by-Side Comparison (`⇄ Compare`)</strong>.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
              <div style={{ fontSize: 13.5, color: '#94A3B8', fontWeight: 600 }}>
                Showing <strong style={{ color: '#F8FAFC' }}>{allCatalogProducts.length}</strong> of{' '}
                <strong style={{ color: '#34D399' }}>{combinedPool.length}</strong> products
              </div>
              <select
                aria-label={`Filter by any of the ${bazaarCompanies.length || 80} Bazaar Connected Companies`}
                data-vl-company-select="true"
                value={selectedCompanyId}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedCompanyId(val);
                  if (val !== 'ALL') setMarketCategory('All');
                  if (marketSubView !== 'store' && marketSubView !== 'auctions') setMarketSubView('store');
                  scrollMarketResultsIntoView();
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  border: '1px solid #2E364F',
                  background: '#101420',
                  color: '#F8FAFC',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <option value="ALL">All {bazaarCompanies.length || 80} Bazaar Connected Companies ({combinedPool.length} Items)</option>
                {bazaarCompanies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.catName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16,
              paddingTop: 18,
              borderTop: '1px solid #232A3E',
            }}
          >
            {/* Category Pills */}
            <div className="vl-market-cat-pills vl-no-scrollbar" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {['All', 'Organic Market', 'Global World', 'Bazaar Dept', 'Tech & Creator Gear', 'Global Pantry', 'VitalRoot Wellness', 'Apparel & Merch', 'Home & Studio', 'Arena & Outdoors', 'Beauty & Glow', 'Books & Media', 'Garage & Auto', 'Collector Vault', 'Icebox Jewelry', 'Creator Gear', 'Cameras & Optics', 'Podcast Audio', 'Live Broadcast'].map((cat) => {
                const active = marketCategory === cat;
                const isOrg = cat === 'Organic Market';
                return (
                  <button
                    key={cat}
                    type="button"
                    data-vl-category-pill={cat}
                    onClick={() => selectMarketCategoryAndJump(cat)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 999,
                      border: active
                        ? isOrg
                          ? '1px solid #34D399'
                          : '1px solid #F8FAFC'
                        : isOrg
                          ? '1px solid rgba(52,211,153,0.45)'
                          : '1px solid #2B3248',
                      background: active
                        ? isOrg
                          ? 'linear-gradient(135deg,#059669,#047857)'
                          : '#F8FAFC'
                        : isOrg
                          ? 'rgba(16,185,129,0.14)'
                          : '#111522',
                      color: active ? (isOrg ? '#FFFFFF' : '#0F172A') : isOrg ? '#6EE7B7' : '#CBD5E1',
                      fontSize: 12.5,
                      fontWeight: active || isOrg ? 800 : 600,
                      cursor: 'pointer',
                    }}
                  >
                    {isOrg ? '🌿 Organic Market' : cat}
                  </button>
                );
              })}
            </div>

            {/* Clean Store & Source Filter Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: '#64748B', fontWeight: 700, marginRight: 4 }}>Source:</span>
              {[
                'All Sources',
                'Bazaar 80 Companies',
              ].map((store) => {
                const active = retailerFilter === store;
                return (
                  <button
                    key={store}
                    type="button"
                    data-vl-source-pill={store}
                    onClick={() => {
                      setRetailerFilter(store);
                      setSelectedCompanyId('ALL');
                      if (marketSubView !== 'store' && marketSubView !== 'auctions') setMarketSubView('store');
                      scrollMarketResultsIntoView();
                    }}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 999,
                      border: active ? '1px solid #10B981' : '1px solid #262D42',
                      background: active ? 'rgba(16, 185, 129, 0.14)' : 'transparent',
                      color: active ? '#34D399' : '#94A3B8',
                      fontSize: 12,
                      fontWeight: active ? 800 : 600,
                      cursor: 'pointer',
                    }}
                  >
                    {store}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Certified Organic Market Spotlight Strip (250+ Banned Ingredients · All 12 Pillars) */}
          <div
            style={{
              marginBottom: 12,
              padding: '12px 16px',
              borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(6,78,59,0.92) 0%, rgba(20,83,45,0.88) 55%, rgba(15,118,110,0.85) 100%)',
              border: '1px solid rgba(52,211,153,0.42)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ minWidth: 240, flex: '1 1 380px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span
                  style={{
                    padding: '2px 9px',
                    borderRadius: 999,
                    background: 'rgba(254,240,138,0.2)',
                    border: '1px solid rgba(254,240,138,0.5)',
                    color: '#FEF08A',
                    fontSize: 10.5,
                    fontWeight: 900,
                    letterSpacing: '0.04em',
                  }}
                >
                  250+ BANNED INGREDIENTS · CERTIFIED ORGANIC
                </span>
                <span style={{ fontSize: 13.5, fontWeight: 900, color: '#FFFFFF' }}>
                  🌿 GreenLeaf Certified Organic Market (40 Verified Items · 12 Departments)
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: '#D1FAE5', marginTop: 4, lineHeight: 1.4 }}>
                Sales Flyer Deals · 100% Sustainable Seafood · Certified Organic Produce · Small-Farm Brown Eggs · Zero-Waste Bulk · GOTS Cotton Apparel &amp; Plush · Direct-Trade Coffee · Clay Beauty &amp; SBO Probiotics
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  selectMarketCategoryAndJump(marketCategory === 'Organic Market' ? 'All' : 'Organic Market');
                }}
                style={{
                  padding: '7px 13px',
                  borderRadius: 9,
                  border: '1px solid #6EE7B7',
                  background: marketCategory === 'Organic Market' ? '#FEF08A' : '#10B981',
                  color: '#064E3B',
                  fontSize: 12,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                {marketCategory === 'Organic Market' ? '✓ Viewing Organic (Show All)' : '🌿 Shop 40 Organic Items'}
              </button>
              <button
                type="button"
                onClick={() => jumpToMarketView('bazaar_eat')}
                style={{
                  padding: '7px 12px',
                  borderRadius: 9,
                  border: '1px solid rgba(254,240,138,0.55)',
                  background: 'rgba(254,240,138,0.16)',
                  color: '#FEF08A',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🥗 Naked Lunch Kitchen
              </button>
              <a
                href={`https://bazaar-standalone.vercel.app/?cat=organic&country=${encodeURIComponent(globalCountry)}&lang=${encodeURIComponent(globalLang)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '7px 12px',
                  borderRadius: 9,
                  border: '1px solid rgba(255,255,255,0.35)',
                  background: 'rgba(255,255,255,0.14)',
                  color: '#FFFFFF',
                  fontSize: 11.5,
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                Open on Bazaar ↗
              </a>
            </div>
          </div>

          {/* World Region Filter Strip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
              marginBottom: 10,
              padding: '7px 10px',
              borderRadius: 10,
              background: 'rgba(13,18,32,0.72)',
              border: '1px solid #1E293B',
            }}
          >
            <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8', marginRight: 4 }}>
              🌐 {gt('worldRegions', 'World Regions')}:
            </span>
            <button
              type="button"
              onClick={() => {
                setGlobalRegionFilter('ALL');
                if (marketSubView !== 'store' && marketSubView !== 'auctions') setMarketSubView('store');
                scrollMarketResultsIntoView();
              }}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                border: globalRegionFilter === 'ALL' ? '1px solid #38BDF8' : '1px solid #26324B',
                background: globalRegionFilter === 'ALL' ? 'rgba(56,189,248,0.16)' : '#101626',
                color: globalRegionFilter === 'ALL' ? '#7DD3FC' : '#CBD5E1',
              }}
            >
              🌍 {gt('allWorld', 'All World')}
            </button>
            <button
              type="button"
              onClick={() => {
                setGlobalRegionFilter('LOCAL');
                setMarketCategory('All');
                setSelectedCompanyId('ALL');
                if (marketSubView !== 'store' && marketSubView !== 'auctions') setMarketSubView('store');
                scrollMarketResultsIntoView();
              }}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                border:
                  globalRegionFilter === 'LOCAL'
                    ? '1px solid #34D399'
                    : '1px solid #26324B',
                background:
                  globalRegionFilter === 'LOCAL'
                    ? 'rgba(52,211,153,0.15)'
                    : '#101626',
                color:
                  globalRegionFilter === 'LOCAL' ? '#6EE7B7' : '#CBD5E1',
              }}
            >
              📍 {gt('localPicks', 'Local Picks')} ({activeGlobalCountry.flag} {activeGlobalCountry.name})
            </button>
            {GLOBAL_REGIONS.map((reg) => {
              const active = globalRegionFilter === reg.code;
              const regIcon = reg.code === 'NA' ? '🇺🇸' : reg.code === 'EU' ? '🇪🇺' : reg.code === 'AF' ? '🌍' : reg.code === 'ME' ? '🕌' : reg.code === 'APAC' ? '🌏' : '🌎';
              return (
                <button
                  key={reg.code}
                  type="button"
                  onClick={() => {
                    const nextReg = active ? 'ALL' : reg.code;
                    setGlobalRegionFilter(nextReg);
                    if (nextReg !== 'ALL') {
                      setMarketCategory('All');
                      setSelectedCompanyId('ALL');
                    }
                    if (marketSubView !== 'store' && marketSubView !== 'auctions') setMarketSubView('store');
                    scrollMarketResultsIntoView();
                  }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: active ? '1px solid #A78BFA' : '1px solid #26324B',
                    background: active ? 'rgba(167,139,250,0.16)' : '#101626',
                    color: active ? '#DDD6FE' : '#94A3B8',
                  }}
                >
                  {regIcon} {reg.name}
                </button>
              );
            })}
          </div>

          {/* Local Area Discovery Bar: Restaurants, Global Roots, VitalRoot & Department Stores in User's Area */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
              marginBottom: 12,
              padding: '8px 12px',
              borderRadius: 10,
              background: 'rgba(16, 185, 129, 0.08)',
              border: '1px solid rgba(52, 211, 153, 0.28)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11.5, fontWeight: 800, color: '#6EE7B7' }}>
                ★ Local Store ({activeGlobalCountry.flag} {activeGlobalCountry.name}):
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#F8FAFC' }}>
                {selectedLocalStoreByCountry[activeGlobalCountry.code]?.name ||
                  activeGlobalCountry.deptStore ||
                  `Bazaar ${activeGlobalCountry.primaryCity || activeGlobalCountry.name} Hub`}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => jumpToMarketView('bazaar_eat')}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(251, 146, 60, 0.45)',
                  background: 'rgba(249, 115, 22, 0.14)',
                  color: '#FDBA74',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                🍽️ Local Restaurants
              </button>
              <button
                type="button"
                onClick={() => loadLocalPlaces('global_roots', activeGlobalCountry.primaryCity)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(52, 211, 153, 0.45)',
                  background: 'rgba(16, 185, 129, 0.14)',
                  color: '#6EE7B7',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                🌍 Global Roots Markets
              </button>
              <button
                type="button"
                onClick={() => loadLocalPlaces('vitalroot', activeGlobalCountry.primaryCity)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(167, 139, 250, 0.45)',
                  background: 'rgba(139, 92, 246, 0.14)',
                  color: '#DDD6FE',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                🌿 VitalRoot Shops
              </button>
              <button
                type="button"
                onClick={() => loadLocalPlaces('department_store', activeGlobalCountry.primaryCity)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(56, 189, 248, 0.45)',
                  background: 'rgba(56, 189, 248, 0.14)',
                  color: '#7DD3FC',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                🏬 Change / Pick Dept Store
              </button>
            </div>
          </div>

          {/* Amazon/eBay Advanced Controls Row: Sort Dropdown + Condition Filter + Max Price Slider + 4.8★ Filter + Compare Trigger */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 14,
              paddingTop: 14,
              borderTop: '1px solid #232A3E',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <label style={{ fontSize: 12, fontWeight: 800, color: '#94A3B8' }}>Sort By:</label>
              <select
                value={marketSort}
                onChange={(e) => setMarketSort(e.target.value as any)}
                style={{
                  padding: '7px 12px',
                  borderRadius: 9,
                  border: '1px solid #2E364F',
                  background: '#101420',
                  color: '#F8FAFC',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <option value="featured">Featured &amp; Verified</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating_desc">Avg. Customer Review (★)</option>
                <option value="discount_desc">Biggest Discount (% Off)</option>
                <option value="ending_soon">🔨 Auction: Most Active Bids</option>
              </select>

              <span style={{ fontSize: 12, fontWeight: 800, color: '#94A3B8', marginLeft: 6 }}>Condition:</span>
              {(['ALL', 'Brand New', 'Open Box', 'Certified Refurbished'] as const).map((c) => {
                const active = conditionFilter === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setConditionFilter(c)}
                    style={{
                      padding: '6px 11px',
                      borderRadius: 8,
                      border: active ? '1px solid #38BDF8' : '1px solid #262D42',
                      background: active ? 'rgba(56, 189, 248, 0.16)' : '#101420',
                      color: active ? '#7DD3FC' : '#94A3B8',
                      fontSize: 11.5,
                      fontWeight: active ? 800 : 600,
                      cursor: 'pointer',
                    }}
                  >
                    {c === 'ALL' ? 'All Conditions' : c === 'Certified Refurbished' ? 'Certified Refurb (-28%)' : c === 'Open Box' ? 'Open Box (-18%)' : 'Brand New'}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, color: '#94A3B8', fontWeight: 700 }}>
                  Max Price: <strong style={{ color: '#34D399' }}>{maxPriceFilter >= 2500 ? 'Any' : `$${maxPriceFilter}`}</strong>
                </span>
                <input
                  type="range"
                  min={50}
                  max={2500}
                  step={25}
                  value={maxPriceFilter}
                  onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                  style={{ width: 110, accentColor: '#10B981', cursor: 'pointer' }}
                />
              </div>

              <button
                type="button"
                onClick={() => setMinRatingFilter((r) => (r >= 4.8 ? 0 : 4.8))}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: minRatingFilter >= 4.8 ? '1px solid #FACC15' : '1px solid #262D42',
                  background: minRatingFilter >= 4.8 ? 'rgba(250, 204, 21, 0.16)' : '#101420',
                  color: minRatingFilter >= 4.8 ? '#FACC15' : '#94A3B8',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ★ 4.8 &amp; Up {minRatingFilter >= 4.8 ? '✓' : ''}
              </button>

              {compareIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCompareModalOpen(true)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 9,
                    border: '1px solid #38BDF8',
                    background: '#0078D4',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  ⇄ Compare ({compareIds.length}/4) →
                </button>
              )}
            </div>
          </div>
        </div>
        )}

        <div ref={marketResultsGridRef} id="vl-market-results-anchor" style={{ scrollMarginTop: 18 }} />

        {marketSubView === 'new_arrivals' ? (
          <div
            data-vl-market-new-arrivals="true"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
            }}
          >
            <div
              style={{
                padding: 22,
                borderRadius: 20,
                background: 'linear-gradient(135deg, #121B2E 0%, #162235 60%, #0E2A2B 100%)',
                border: '1px solid rgba(33, 201, 183, 0.45)',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 900, color: '#5EEAD4', letterSpacing: 0.6 }}>
                    ✨ VIBELOOP · SPHERA-BAZAAR 2026 NEW ARRIVALS
                  </div>
                  <h3 style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 900, color: '#F8FAFC' }}>
                    Featured New Arrival Commercials (Full-Motion With Sound)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToMarketView('store')}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 10,
                    border: '1px solid rgba(94, 234, 212, 0.5)',
                    background: 'rgba(13, 148, 136, 0.2)',
                    color: '#5EEAD4',
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Browse Full Catalog →
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
                  gap: 16,
                }}
              >
                {[
                  {
                    id: 'vid-new-arrival-sphera-01',
                    badge: '1080p HD · Stereo Sound',
                    title: 'SPHERA-BAZAAR 2026 Studio Gear Drop (Widescreen)',
                    sub: '4K Mirrorless Camera · 32-Bit Wireless Mic · LED Aura Bundle',
                    src: '/media/new-arrival-sphera-bazaar-1080p.mp4',
                    poster: '/media/new-arrival-sphera-bazaar-cover.jpg',
                    phoneSrc: '/media/new-arrival-sphera-bazaar-vertical-9x16.mp4',
                  },
                  {
                    id: 'vid-new-arrival-kling4-01',
                    badge: 'Kling 4.0 Cut · Stereo Sound',
                    title: 'SPHERA-BAZAAR Creator Rig Reveal (Kling 4.0 Edition)',
                    sub: 'Flagship Cinema Optics · Emerald LED Mic · Bi-Color Key Panel',
                    src: '/media/new-arrival-kling4-sphera-bazaar.mp4',
                    poster: '/media/new-arrival-kling4-cover.jpg',
                    phoneSrc: '',
                  },
                  {
                    id: 'vid-new-arrival-4scene-01',
                    badge: '4-Scene 1080p · Original Synth Score',
                    title: 'SPHERA-BAZAAR 4-Scene Keynote Commercial (14s)',
                    sub: 'Hero Reveal · 32-Bit Audio · 4K Studio Aura · Full Gear Bundle',
                    src: '/media/new-arrival-4scene-1080p.mp4',
                    poster: '/media/new-arrival-4scene-cover.jpg',
                    phoneSrc: '/media/new-arrival-4scene-vertical-9x16.mp4',
                  },
                ].map((clip) => (
                  <div
                    key={clip.id}
                    style={{
                      borderRadius: 16,
                      overflow: 'hidden',
                      background: '#0B101D',
                      border: '1px solid #2A344E',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <video
                      src={clip.src}
                      poster={clip.poster}
                      controls
                      playsInline
                      preload="metadata"
                      style={{ width: '100%', aspectRatio: '16 / 9', background: '#000', display: 'block' }}
                    />
                    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <span style={{ fontSize: 11, fontWeight: 900, color: '#34D399' }}>🔊 {clip.badge}</span>
                      <div style={{ fontSize: 15, fontWeight: 800, color: '#F8FAFC' }}>{clip.title}</div>
                      <div style={{ fontSize: 12.5, color: '#94A3B8' }}>{clip.sub}</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                        <a
                          href={`/?v=${encodeURIComponent(clip.id)}`}
                          style={{
                            padding: '7px 12px',
                            borderRadius: 8,
                            background: '#7466F5',
                            color: '#FFFFFF',
                            fontSize: 12,
                            fontWeight: 800,
                            textDecoration: 'none',
                          }}
                        >
                          ▶ Open in Feed Stage
                        </a>
                        {clip.phoneSrc && (
                          <a
                            href={clip.phoneSrc}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              padding: '7px 12px',
                              borderRadius: 8,
                              border: '1px solid #334155',
                              background: '#161E31',
                              color: '#E2E8F0',
                              fontSize: 12,
                              fontWeight: 700,
                              textDecoration: 'none',
                            }}
                          >
                            📱 9:16 Phone Cut
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              {(() => {
                const liveBazaarDrops = combinedPool.filter((it) => it.isLiveBazaarProduct);
                const dropSource = liveBazaarDrops.length > 0 ? liveBazaarDrops : combinedPool;
                const shownDrops = dropSource.slice(0, newArrivalsLimit);
                return (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                      <div style={{ fontSize: 16, fontWeight: 900, color: '#F8FAFC' }}>
                        🛍️ Shop All Synced SPHERA-BAZAAR Products ({dropSource.length} Live · Every Item Has a Video)
                      </div>
                      <span style={{ fontSize: 12, color: '#5EEAD4', fontWeight: 700 }}>
                        Showing {shownDrops.length} of {dropSource.length}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                        gap: 14,
                      }}
                    >
                      {shownDrops.map((item) => (
                        <div
                          key={`na-${item.id}`}
                          style={{
                            borderRadius: 16,
                            overflow: 'hidden',
                            background: '#161B29',
                            border: '1px solid #262D42',
                            display: 'flex',
                            flexDirection: 'column',
                          }}
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            loading="lazy"
                            style={{
                              width: '100%',
                              height: 180,
                              objectFit: String(item.imageUrl || '').includes('cdn.shopify.com') ? 'contain' : 'cover',
                              padding: String(item.imageUrl || '').includes('cdn.shopify.com') ? 10 : 0,
                              boxSizing: 'border-box',
                              cursor: 'pointer',
                              background: String(item.imageUrl || '').includes('cdn.shopify.com') ? '#FFFFFF' : '#0F172A',
                            }}
                            onClick={() => setPdpProduct(item)}
                          />
                          <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                            <span style={{ fontSize: 10.5, fontWeight: 900, color: '#34D399' }}>
                              ✨ {item.category} · {item.brand}
                            </span>
                            <div
                              onClick={() => setPdpProduct(item)}
                              style={{ fontSize: 13.5, fontWeight: 800, color: '#F8FAFC', lineHeight: 1.35, cursor: 'pointer' }}
                            >
                              {item.title}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 6 }}>
                              <div style={{ fontSize: 18, fontWeight: 900, color: '#5EEAD4' }}>
                                {gFmt(Number(item.priceUsd))}
                              </div>
                              {item.videoId && (
                                <a
                                  href={`/?v=${encodeURIComponent(item.videoId)}`}
                                  style={{
                                    padding: '4px 9px',
                                    borderRadius: 8,
                                    background: 'rgba(116, 102, 245, 0.2)',
                                    border: '1px solid rgba(116, 102, 245, 0.55)',
                                    color: '#C4B5FD',
                                    fontSize: 11,
                                    fontWeight: 800,
                                    textDecoration: 'none',
                                  }}
                                >
                                  ▶ Watch Video
                                </a>
                              )}
                            </div>
                            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                              <button
                                type="button"
                                onClick={() => handleBuyNow(item, 1)}
                                style={{
                                  flex: 1,
                                  padding: '8px 10px',
                                  borderRadius: 9,
                                  border: 'none',
                                  background: '#10B981',
                                  color: '#041E13',
                                  fontSize: 12,
                                  fontWeight: 900,
                                  cursor: 'pointer',
                                }}
                              >
                                ⚡ Buy Now
                              </button>
                              <button
                                type="button"
                                onClick={() => addItemToCart(item, 1)}
                                style={{
                                  padding: '8px 10px',
                                  borderRadius: 9,
                                  border: '1px solid #334155',
                                  background: '#1E2538',
                                  color: '#F8FAFC',
                                  fontSize: 12,
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                + Cart
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    {shownDrops.length < dropSource.length && (
                      <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 18 }}>
                        <button
                          type="button"
                          onClick={() => setNewArrivalsLimit((n) => n + 36)}
                          style={{
                            padding: '10px 20px',
                            borderRadius: 11,
                            border: '1px solid #34D399',
                            background: 'rgba(16, 185, 129, 0.14)',
                            color: '#5EEAD4',
                            fontSize: 13,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          Load More Bazaar Products ({dropSource.length - shownDrops.length} remaining)
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewArrivalsLimit(dropSource.length)}
                          style={{
                            padding: '10px 16px',
                            borderRadius: 11,
                            border: '1px solid #334155',
                            background: '#161B29',
                            color: '#CBD5E1',
                            fontSize: 13,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Show All {dropSource.length}
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        ) : marketSubView === 'bazaar_dept' ? (
          <div
            style={{
              borderRadius: 20,
              overflow: 'hidden',
              background: '#ffffff',
              border: '1.5px solid rgba(110, 13, 58, 0.45)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                padding: '10px 16px',
                background: '#6e0d3a',
                borderBottom: '1px solid rgba(255,255,255,0.16)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <img src="/brand/bazaar-logo.svg" alt="Bazaar" style={{ width: 26, height: 26, borderRadius: 6, background: '#fff', padding: 2 }} />
                <span style={{ fontSize: 13, fontWeight: 900, color: '#FFFFFF' }}>
                  🏬 Bazaar Dept · Editorial Department Store (10 Fabric Filters · Live Facet Drawer)
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    setMarketCategory('Bazaar Dept');
                    jumpToMarketView('store');
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 8,
                    border: '1px solid rgba(255,255,255,0.35)',
                    background: 'rgba(255,255,255,0.14)',
                    color: '#FFFFFF',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Browse in All Studio Gear
                </button>
                <a
                  href={`https://bazaar-standalone.vercel.app/?view=dept&country=${encodeURIComponent(globalCountry)}&lang=${encodeURIComponent(globalLang)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '6px 13px',
                    borderRadius: 8,
                    background: '#FFFFFF',
                    color: '#6e0d3a',
                    fontSize: 11.5,
                    fontWeight: 800,
                    textDecoration: 'none',
                  }}
                >
                  Launch Full Tab ↗
                </a>
              </div>
            </div>
            <iframe
              src={`/api/v1/bazaar-proxy?view=dept&country=${encodeURIComponent(globalCountry)}&lang=${encodeURIComponent(globalLang)}`}
              title="Bazaar Department Storefront"
              style={{
                width: '100%',
                height: 860,
                border: 'none',
                background: '#FFFFFF',
              }}
              allow="payment; clipboard-write"
            />
          </div>
        ) : marketSubView === 'bazaar_live' ? (
          <div
            style={{
              borderRadius: 20,
              overflow: 'hidden',
              background: '#111522',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                padding: '10px 16px',
                background: '#181D2D',
                borderBottom: '1px solid #2A3147',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    background: '#10B981',
                    display: 'inline-block',
                  }}
                />
                <span style={{ fontSize: 12.5, fontWeight: 900, color: '#FAFAFA' }}>
                  VL Market · Connected Live to Bazaar Marketplace
                </span>
                <span style={{ fontSize: 11.5, color: '#38BDF8', fontWeight: 700 }}>
                  (bazaar-standalone.vercel.app)
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => jumpToMarketView('store')}
                  style={{
                    padding: '5px 11px',
                    borderRadius: 8,
                    border: '1px solid #303850',
                    background: '#111522',
                    color: '#CBD5E1',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ⚡ View Bazaar 80 Companies Gear
                </button>
                <a
                  href={`https://bazaar-standalone.vercel.app/?view=buyer&country=${encodeURIComponent(globalCountry)}&lang=${encodeURIComponent(globalLang)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '5px 12px',
                    borderRadius: 8,
                    background: '#0078D4',
                    color: '#FFFFFF',
                    fontSize: 11.5,
                    fontWeight: 800,
                    textDecoration: 'none',
                  }}
                >
                  Launch Full Tab ↗
                </a>
              </div>
            </div>
            <iframe
              src={`/api/v1/bazaar-proxy?view=buyer&country=${encodeURIComponent(globalCountry)}&lang=${encodeURIComponent(globalLang)}`}
              title="VibeLoop Bazaar Marketplace"
              style={{
                width: '100%',
                height: 760,
                border: 'none',
                background: '#0F172A',
              }}
              allow="payment; clipboard-write"
            />
          </div>
        ) : marketSubView === 'bazaar_eat' ? (
          <BazaarEatPanel
            countryCode={activeGlobalCountry.code}
            countryName={activeGlobalCountry.name}
            formatPrice={gFmt}
            quickCities={activeGlobalCountry.cities}
            useMiles={activeGlobalCountry.useMiles}
            onNotify={onNotify}
            onOrderCreated={() => {
              fetch('/api/v1/market')
                .then((r) => (r.ok ? r.json() : null))
                .then((d) => {
                  if (d?.orders && Array.isArray(d.orders)) setOrders(d.orders);
                })
                .catch(() => {});
            }}
          />
        ) : marketSubView === 'describe_sell' ? (
          <DescribeAndSellPanel
            onNotify={onNotify}
            onPublished={(vlItem) => {
              if (vlItem) setSellerListings((prev) => [vlItem, ...prev]);
            }}
          />
        ) : marketSubView === 'orders' ? (
          <div style={{ padding: 20, borderRadius: 18, background: '#181D2D', border: '1px solid #2A3147' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                  📦 In-App Orders, Live Courier Tracking, Self-Service Returns &amp; Tax Invoices
                </h3>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                  Every order is protected by the <strong>VibeLoop A-to-z &amp; eBay Money-Back Guarantee</strong> with 1-click Buy Again, QR Return Labels, and printable tax invoices.
                </div>
              </div>
              <button
                type="button"
                onClick={() => jumpToMarketView('store')}
                style={{
                  padding: '7px 14px',
                  borderRadius: 999,
                  border: '1px solid #0078D4',
                  background: 'rgba(0, 120, 212, 0.18)',
                  color: '#38BDF8',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                + Shop More Studio Gear
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {orders.map((o) => {
                const rma = returnSubmittedByOrder[o.id];
                return (
                  <div
                    key={o.id}
                    data-vl-order-row={o.id}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 14,
                      background: '#111522',
                      border: '1px solid #262E45',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>{o.title}</div>
                      <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 3 }}>
                        Order <strong style={{ color: '#FAFAFA' }}>#{o.id}</strong> · Store:{' '}
                        <strong style={{ color: '#38BDF8' }}>{o.retailer}</strong> · Total:{' '}
                        <strong style={{ color: '#34D399' }}>${o.totalUsd.toFixed(2)}</strong> · {o.date}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                        📍 Delivery Address: {o.address}
                      </div>
                      {rma && (
                        <div style={{ marginTop: 5, fontSize: 11.5, fontWeight: 800, color: '#FCD34D' }}>
                          ↩️ RMA #{rma.rmaId} Active · {rma.resolution} ({rma.reason})
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span
                        style={{
                          padding: '5px 11px',
                          borderRadius: 999,
                          background: rma ? 'rgba(245, 158, 11, 0.18)' : 'rgba(33, 201, 183, 0.16)',
                          color: rma ? '#FCD34D' : '#5EEAD4',
                          fontSize: 11.5,
                          fontWeight: 800,
                        }}
                      >
                        {rma ? `RMA #${rma.rmaId} Approved` : o.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          o.items.forEach((it) => {
                            const match = combinedPool.find((p) => p.id === it.id);
                            if (match) {
                              addItemToCart(match, it.qty, true);
                            }
                          });
                          setCartDrawerOpen(true);
                          onNotify(`🔄 Added items from Order #${o.id} to your Cart!`);
                        }}
                        style={{
                          padding: '7px 11px',
                          borderRadius: 8,
                          border: '1px solid #38BDF8',
                          background: '#181D2D',
                          color: '#38BDF8',
                          fontSize: 11.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        🔄 Buy Again
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvoiceModalOrder(o)}
                        style={{
                          padding: '7px 11px',
                          borderRadius: 8,
                          border: '1px solid #303850',
                          background: '#181D2D',
                          color: '#E2E8F0',
                          fontSize: 11.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        🧾 Tax Invoice
                      </button>
                      <button
                        type="button"
                        onClick={() => setReturnModalOrder(o)}
                        style={{
                          padding: '7px 11px',
                          borderRadius: 8,
                          border: '1px solid rgba(245, 158, 11, 0.45)',
                          background: 'rgba(245, 158, 11, 0.12)',
                          color: '#FCD34D',
                          fontSize: 11.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ↩️ Return / QR Label
                      </button>
                      <button
                        type="button"
                        data-vl-track-order={o.id}
                        onClick={() =>
                          handleStartCourierDelivery({
                            id: o.id,
                            address: o.address,
                            items: o.items,
                            subtotal: o.totalUsd,
                          })
                        }
                        style={{
                          padding: '7px 13px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#059669',
                          color: '#FFFFFF',
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        🚗 Track Courier →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : marketSubView === 'sell' ? (
          <div style={{ padding: 24, borderRadius: 20, background: '#161B29', border: '1px solid #262D42', display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#10B981', letterSpacing: 0.5 }}>
                  BAZAAR MULTI-SUPPLIER NETWORK · {bazaarCompanies.length || 80} CONNECTED COMPANIES
                </div>
                <h3 style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800 }}>
                  {bazaarCompanies.length || 80} Bazaar Connected Companies &amp; Seller Directory
                </h3>
                <p style={{ margin: '6px 0 0', fontSize: 13.5, color: '#94A3B8' }}>
                  Click any company below to view its products in <strong>All Studio Gear</strong>, or upload your own product as a Seller.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setSellerModalOpen(true)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#10B981',
                    color: '#041E13',
                    fontWeight: 900,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  + Upload Product as Seller
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCompanyId('ALL');
                    setRetailerFilter('Bazaar 80 Companies');
                    jumpToMarketView('store');
                  }}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 10,
                    border: '1px solid #2E364F',
                    background: '#1E2436',
                    color: '#F8FAFC',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  View All {bazaarCompanies.length || 80} Company Products →
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))',
                gap: 16,
              }}
            >
              {bazaarCompanies.map((comp) => {
                const compItems = combinedPool.filter(
                  (it) =>
                    it.companyId === comp.id ||
                    it.brand === comp.name ||
                    it.retailer.toLowerCase().includes(comp.name.toLowerCase())
                );
                return (
                <div
                  key={comp.id}
                  data-vl-bazaar-company-card={comp.id}
                  style={{
                    padding: 18,
                    borderRadius: 16,
                    background: '#111522',
                    border: '1px solid #262E45',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase' }}>
                        Cat {comp.cat} · {comp.catName}
                      </span>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: comp.priority ? 'rgba(16, 185, 129, 0.16)' : '#1E2436',
                          color: comp.priority ? '#34D399' : '#CBD5E1',
                          fontSize: 10.5,
                          fontWeight: 800,
                        }}
                      >
                        {comp.priority ? `Priority #${comp.priority}` : 'Connected'} · {compItems.length} {compItems.length === 1 ? 'Item' : 'Items'}
                      </span>
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#F8FAFC' }}>{comp.name}</div>
                    <div style={{ fontSize: 12.5, color: '#94A3B8', marginTop: 4, lineHeight: 1.45 }}>
                      {comp.products}
                    </div>
                    {compItems.length > 0 && (
                      <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {compItems.slice(0, 3).map((prod) => (
                          <div
                            key={prod.id}
                            onClick={() => {
                              setPdpProduct(prod);
                              setPdpQty(1);
                              setPdpTab('overview');
                              setPdpMediaIdx(0);
                            }}
                            style={{
                              padding: '7px 10px',
                              borderRadius: 9,
                              background: '#161B29',
                              border: '1px solid #242C42',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              cursor: 'pointer',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                              <img
                                src={prod.imageUrl}
                                alt={prod.title}
                                style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                              />
                              <span
                                style={{
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  color: '#E2E8F0',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {prod.title}
                              </span>
                            </div>
                            <span style={{ fontSize: 11.5, fontWeight: 900, color: '#34D399', flexShrink: 0 }}>
                              ${prod.priceUsd.toFixed(0)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid #232A3E' }}>
                    <span style={{ fontSize: 11, color: '#64748B', fontWeight: 700 }}>
                      {(comp.protocols || []).join(' · ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCompanyId(comp.id);
                        setRetailerFilter('All Sources');
                        jumpToMarketView('store');
                        onNotify(`🛍️ Showing ${comp.name} (${compItems.length} items) in All Studio Gear!`);
                      }}
                      style={{
                        padding: '7px 13px',
                        borderRadius: 8,
                        border: 'none',
                        background: '#F8FAFC',
                        color: '#0F172A',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Shop {compItems.length} {compItems.length === 1 ? 'Item' : 'Items'} →
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        ) : marketSubView === 'coupons' ? (
          <div
            data-vl-member-perks-view="true"
            style={{
              padding: 26,
              borderRadius: 20,
              background: '#161B29',
              border: '1px solid #262D42',
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#38BDF8', letterSpacing: 0.5 }}>
                  VIBELOOP CREATOR &amp; BUYER REWARDS · MEMBER PERKS
                </div>
                <h3 style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: '#F8FAFC' }}>
                  Exclusive Member Perks, Promo Codes &amp; Coin Cashback
                </h3>
                <p style={{ margin: '6px 0 0', fontSize: 13.5, color: '#94A3B8' }}>
                  Apply any perk below before checking out in <strong>All Studio Gear</strong> or on the <strong>Bazaar Buyer Storefront</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => jumpToMarketView('store')}
                style={{
                  padding: '10px 18px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#10B981',
                  color: '#041E13',
                  fontWeight: 900,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                Shop All Studio Gear →
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
                gap: 16,
              }}
            >
              {[
                {
                  code: 'CREATOR15',
                  title: '15% Off Studio Gear',
                  desc: 'Valid on cameras, microphones, lighting & creator bundles across All Studio Gear.',
                  tag: 'STUDIO GEAR',
                  accent: '#10B981',
                },
                {
                  code: 'FREESHIP',
                  title: 'Free Express Courier Delivery',
                  desc: 'Waives same-day local courier fees on eligible orders over $49.',
                  tag: 'EXPRESS COURIER',
                  accent: '#38BDF8',
                },
                {
                  code: 'BAZAAR10',
                  title: '10% Off Bazaar Buyer Storefront',
                  desc: 'Redeemable on verified Bazaar Marketplace & Global Roots grocery orders.',
                  tag: 'BAZAAR BUYER',
                  accent: '#F59E0B',
                },
                {
                  code: 'COINS2X',
                  title: 'Double Creator Coin Cashback',
                  desc: 'Earn 2× VibeLoop Coins on every verified purchase from the 80 Bazaar Companies.',
                  tag: '2X REWARDS',
                  accent: '#A78BFA',
                },
              ].map((perk) => (
                <div
                  key={perk.code}
                  data-vl-perk-card={perk.code}
                  style={{
                    padding: 20,
                    borderRadius: 16,
                    background: '#111522',
                    border: '1px solid #262E45',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: 'rgba(248, 250, 252, 0.08)',
                          color: perk.accent,
                          fontSize: 10.5,
                          fontWeight: 800,
                        }}
                      >
                        {perk.tag}
                      </span>
                      <code
                        style={{
                          padding: '3px 9px',
                          borderRadius: 7,
                          background: '#1E2436',
                          color: '#F8FAFC',
                          fontSize: 12,
                          fontWeight: 800,
                          letterSpacing: 0.6,
                        }}
                      >
                        {perk.code}
                      </code>
                    </div>
                    <div style={{ fontSize: 16.5, fontWeight: 800, color: '#F8FAFC' }}>{perk.title}</div>
                    <div style={{ fontSize: 12.5, color: '#94A3B8', marginTop: 6, lineHeight: 1.5 }}>{perk.desc}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof navigator !== 'undefined' && navigator.clipboard) {
                        navigator.clipboard.writeText(perk.code).catch(() => {});
                      }
                      handleApplyPromoCode(perk.code);
                    }}
                    style={{
                      padding: '9px 14px',
                      borderRadius: 9,
                      border: '1px solid #2E364F',
                      background: '#1E2436',
                      color: '#F8FAFC',
                      fontSize: 12.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Copy &amp; Apply {perk.code}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Clean, Spacious Unified Editorial Catalog Grid */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              data-vl-active-category-bar="true"
              style={{
                padding: '11px 16px',
                borderRadius: 14,
                background:
                  marketCategory === 'Organic Market'
                    ? 'linear-gradient(135deg, rgba(6,78,59,0.9), rgba(20,83,45,0.85))'
                    : '#131828',
                border:
                  marketCategory === 'Organic Market'
                    ? '1px solid rgba(52,211,153,0.45)'
                    : '1px solid #252E46',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 15, fontWeight: 900, color: '#F8FAFC' }}>
                  {marketCategory === 'All'
                    ? '🛍️ All Departments & Studio Gear'
                    : marketCategory === 'Organic Market'
                      ? '🌿 GreenLeaf Certified Organic Market'
                      : `✨ ${marketCategory}`}
                </span>
                <span
                  style={{
                    padding: '3px 10px',
                    borderRadius: 999,
                    background: 'rgba(16,185,129,0.16)',
                    border: '1px solid rgba(52,211,153,0.4)',
                    color: '#6EE7B7',
                    fontSize: 11.5,
                    fontWeight: 800,
                  }}
                >
                  {allCatalogProducts.length} {allCatalogProducts.length === 1 ? 'Product' : 'Products'}
                </span>
                {globalRegionFilter !== 'ALL' && (
                  <span
                    style={{
                      padding: '3px 9px',
                      borderRadius: 999,
                      background: 'rgba(56,189,248,0.15)',
                      color: '#7DD3FC',
                      fontSize: 11,
                      fontWeight: 800,
                    }}
                  >
                    Region: {globalRegionFilter}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {(marketCategory !== 'All' || globalRegionFilter !== 'ALL' || selectedCompanyId !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setMarketCategory('All');
                      setGlobalRegionFilter('ALL');
                      setSelectedCompanyId('ALL');
                    }}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 999,
                      border: '1px solid rgba(248,250,252,0.28)',
                      background: 'rgba(255,255,255,0.1)',
                      color: '#F8FAFC',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Show All ({combinedPool.length}) ×
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => marketViewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: '1px solid #303A56',
                    background: '#192036',
                    color: '#CBD5E1',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ↑ All Category Pills
                </button>
              </div>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(305px, 1fr))',
                gap: 28,
              }}
            >
              {allCatalogProducts.slice(0, marketDisplayLimit).map(renderProductCard)}
            </div>
            {allCatalogProducts.length > marketDisplayLimit && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                  padding: '12px 0 8px',
                }}
              >
                <button
                  type="button"
                  data-vl-load-more-market="true"
                  onClick={() => setMarketDisplayLimit((n) => n + 48)}
                  style={{
                    padding: '11px 22px',
                    borderRadius: 12,
                    border: '1px solid #34D399',
                    background: 'rgba(16, 185, 129, 0.16)',
                    color: '#6EE7B7',
                    fontSize: 13.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  + Load 48 More Products ({allCatalogProducts.length - marketDisplayLimit} remaining)
                </button>
                <button
                  type="button"
                  onClick={() => setMarketDisplayLimit(allCatalogProducts.length)}
                  style={{
                    padding: '11px 18px',
                    borderRadius: 12,
                    border: '1px solid #334155',
                    background: '#161B29',
                    color: '#CBD5E1',
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Show All {allCatalogProducts.length} Products
                </button>
              </div>
            )}
          </div>
        )}

        {/* Seller Upload Product Modal ("Upload to All Studio Gear") */}
        {sellerModalOpen && (
          <div
            data-vl-seller-upload-modal="true"
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(10, 14, 24, 0.82)',
              backdropFilter: 'blur(6px)',
              zIndex: 9998,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              style={{
                width: 'min(540px, 96vw)',
                maxHeight: '92vh',
                overflowY: 'auto',
                borderRadius: 20,
                background: '#141928',
                border: '1px solid #10B981',
                color: '#FAFAFA',
                padding: '26px 28px',
                boxShadow: '0 24px 72px rgba(0,0,0,0.8)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#34D399', letterSpacing: 0.5 }}>
                    VIBELOOP SELLER ACCOUNT · LIST IN ALL STUDIO GEAR
                  </div>
                  <div style={{ fontSize: 21, fontWeight: 900, marginTop: 2 }}>
                    Upload Product to Market
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSellerModalOpen(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    border: '1px solid #303850',
                    background: '#1C2236',
                    color: '#FAFAFA',
                    cursor: 'pointer',
                    fontWeight: 800,
                  }}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handlePublishSellerListing} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8' }}>PRODUCT TITLE *</label>
                  <input
                    required
                    data-vl-seller-title="true"
                    value={sellerTitle}
                    onChange={(e) => setSellerTitle(e.target.value)}
                    placeholder="e.g. Shure SM7dB Vocal Microphone + Boom Arm Bundle"
                    style={ckInputStyle}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8' }}>CATEGORY</label>
                    <select
                      data-vl-seller-category="true"
                      value={sellerCategory}
                      onChange={(e) => setSellerCategory(e.target.value)}
                      style={ckInputStyle}
                    >
                      {['Creator Gear', 'Cameras & Optics', 'Podcast Audio', 'Live Broadcast', 'Apparel & Merch', 'Home & Studio'].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8' }}>BAZAAR COMPANY PARTNER (OPTIONAL)</label>
                    <select
                      value={sellerCompanyPartner}
                      onChange={(e) => setSellerCompanyPartner(e.target.value)}
                      style={ckInputStyle}
                    >
                      <option value="">Independent Creator Seller (Own Inventory)</option>
                      {bazaarCompanies.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name} ({c.catName})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8' }}>SELLING PRICE (USD) *</label>
                    <input
                      required
                      data-vl-seller-price="true"
                      type="number"
                      min="1"
                      step="0.01"
                      value={sellerPrice}
                      onChange={(e) => setSellerPrice(e.target.value)}
                      placeholder="149.00"
                      style={ckInputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8' }}>COMPARE-AT / MSRP PRICE (USD)</label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={sellerOrigPrice}
                      onChange={(e) => setSellerOrigPrice(e.target.value)}
                      placeholder="199.00"
                      style={ckInputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8' }}>PRODUCT PHOTO URL (OPTIONAL)</label>
                  <input
                    value={sellerImageUrl}
                    onChange={(e) => setSellerImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    style={ckInputStyle}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8' }}>ITEM CONDITION TIER</label>
                    <select
                      value={sellerCondition}
                      onChange={(e) => setSellerCondition(e.target.value as any)}
                      style={ckInputStyle}
                    >
                      <option value="Brand New">Brand New (Factory Sealed)</option>
                      <option value="Open Box">Open Box (Like New · -18%)</option>
                      <option value="Certified Refurbished">Certified Refurbished (-28%)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8' }}>LISTING FORMAT (EBAY / AMAZON)</label>
                    <select
                      value={sellerListingMode}
                      onChange={(e) => setSellerListingMode(e.target.value as any)}
                      style={ckInputStyle}
                    >
                      <option value="auction_bin">Auction + Buy It Now + Best Offer</option>
                      <option value="best_offer">Fixed Price + Make Best Offer</option>
                      <option value="fixed">Fixed Price Only</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8' }}>SPECIFICATIONS &amp; CONDITION</label>
                  <input
                    data-vl-seller-specs="true"
                    value={sellerSpecs}
                    onChange={(e) => setSellerSpecs(e.target.value)}
                    placeholder="e.g. Brand New in Box · Includes XLR Cable & Same-Day Courier Dispatch"
                    style={ckInputStyle}
                  />
                </div>

                <button
                  type="submit"
                  data-vl-seller-submit="true"
                  disabled={submittingListing}
                  style={{
                    marginTop: 6,
                    padding: '14px 18px',
                    borderRadius: 12,
                    border: 'none',
                    background: '#10B981',
                    color: '#041E13',
                    fontSize: 14,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  {submittingListing ? 'Publishing to All Studio Gear…' : 'Publish Product to All Studio Gear →'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* =====================================================================
            IN-APP BAZAAR-STYLE SELLING & DELIVERY CYCLE OVERLAYS:
            1) Product Detail Slide-In Panel (PDP)
            2) Cart Slide-In Drawer
            3) 3-Step Checkout Modal (Shipping -> Review -> Payment)
            4) Order Confirmation Modal (with Standard vs Express Courier Choice)
            5) Live 5-Step Courier Delivery Tracking Modal (Route Map + Driver Card)
           ===================================================================== */}

        {/* 1. Product Detail Slide-In Panel (PDP) — Upgraded with Multi-Photo/Video Gallery, Condition Tiers, Frequently Bought Together, Verified Buyer Reviews, Q&A & Ask Seller */}
        {pdpProduct && (() => {
          const activeCond = selectedConditionByItem[pdpProduct.id] || 'Brand New';
          const condBasePrice = getEffectivePriceForCondition(pdpProduct, activeCond);
          const effectiveUnitUsd = pdpSubscribeSave ? Math.round(condBasePrice * 0.92 * 100) / 100 : condBasePrice;
          const pdpAuction = getAuctionStateForItem(pdpProduct);
          const pdpWatched = watchlistIds.includes(pdpProduct.id);
          const galleryMedia = [
            { type: 'image' as const, label: 'Product Photo', url: pdpProduct.imageUrl },
            ...(pdpProduct.videoUrl
              ? [{ type: 'video' as const, label: '▶ 1080p Product Commercial', url: pdpProduct.videoUrl }]
              : [
                  {
                    type: 'video' as const,
                    label: '▶ Creator Video Review',
                    url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_308_creator_desk.mp4',
                  },
                ]),
            ...(pdpProduct.videoCoverUrl
              ? [{ type: 'image' as const, label: 'Studio Showcase Card', url: pdpProduct.videoCoverUrl }]
              : [
                  {
                    type: 'image' as const,
                    label: 'Creator Desk Angle',
                    url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=640&q=80',
                  },
                ]),
          ];
          const bundlePartners = combinedPool
            .filter((x) => x.id !== pdpProduct.id)
            .slice(0, 2);
          const bundleRawTotal =
            effectiveUnitUsd +
            bundlePartners.reduce((s, b) => s + b.priceUsd, 0);
          const bundleDiscountedTotal = Math.round(bundleRawTotal * 0.88 * 100) / 100;

          const itemReviews = pdpReviewsByItem[pdpProduct.id] || [
            {
              id: 'rev-1',
              author: '@maya_motion · Verified Purchase',
              stars: 5,
              title: 'Broadcast-grade clarity right out of the box!',
              body: `Tested this ${pdpProduct.brand} unit on our 860×496 Ultra-Wide Stage and Live TV room. Zero latency, rock-solid build, and arrived in 24 minutes via VL Express Courier.`,
              verified: true,
              date: '2 days ago',
              mediaTag: '📹 Includes 4K Buyer Video Clip',
            },
            {
              id: 'rev-2',
              author: '@alex_builds · Verified Purchase',
              stars: 5,
              title: 'Best price across 80 Bazaar companies + Price Guard saved me 15%',
              body: 'Applied CREATOR15 at checkout and saved an extra 15%. Packaging from the local fulfillment hub was pristine.',
              verified: true,
              date: '5 days ago',
              mediaTag: '📸 3 Buyer Photos Attached',
            },
          ];

          const itemQas = pdpQaByItem[pdpProduct.id] || [
            {
              id: 'qa-1',
              q: `Does this ${pdpProduct.brand} model include the full manufacturer warranty and US/EU power adapter?`,
              a: `Yes! Every unit fulfilled by ${pdpProduct.retailer} and SPHERA-BAZAAR includes the official 1-year warranty, all cables, and VibeLoop's 30-day Money-Back Guarantee.`,
              author: '@studio_nora',
              answeredBy: `${pdpProduct.retailer} Verified Specialist`,
              date: '3 days ago',
            },
            {
              id: 'qa-2',
              q: 'Can I pick Open Box or Certified Refurbished and still get same-day courier delivery?',
              a: 'Yes — Open Box (-18%) and Certified Refurbished (-28%) units are inspected at our local hub and eligible for 25-min Express Courier dispatch.',
              author: '@chef_kenji',
              answeredBy: 'VibeLoop VLEF Fulfillment Desk',
              date: '1 week ago',
            },
          ];

          const chatMsgs = sellerChatByItem[pdpProduct.id] || [
            {
              from: 'seller' as const,
              text: `Hi! Welcome to the ${pdpProduct.retailer} · SPHERA-BAZAAR verified desk (96/100 Store Trust). Ask us anything about "${pdpProduct.title}" or send a Best Offer!`,
              time: 'Online now',
            },
          ];

          return (
            <>
              <div
                onClick={() => setPdpProduct(null)}
                style={{
                  position: 'fixed',
                  inset: 0,
                  background: 'rgba(10, 14, 24, 0.72)',
                  backdropFilter: 'blur(4px)',
                  zIndex: 9990,
                }}
              />
              <aside
                data-vl-pdp-panel="true"
                style={{
                  position: 'fixed',
                  top: 0,
                  right: 0,
                  width: 'min(580px, 100vw)',
                  height: '100dvh',
                  maxHeight: '100dvh',
                  background: '#141928',
                  borderLeft: '1px solid #2E364F',
                  zIndex: 9991,
                  display: 'flex',
                  flexDirection: 'column',
                  color: '#FAFAFA',
                  boxShadow: '-16px 0 50px rgba(0,0,0,0.65)',
                  paddingBottom: 'env(safe-area-inset-bottom, 0px)',
                }}
              >
                <div
                  style={{
                    padding: '14px 20px',
                    borderBottom: '1px solid #262E45',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#38BDF8', letterSpacing: 0.4 }}>
                      VL MARKET · {pdpProduct.retailer.toUpperCase()} · 96/100 STORE TRUST
                    </div>
                    <div style={{ fontSize: 12, color: '#34D399', fontWeight: 800 }}>
                      🛡️ VibeLoop A-to-z &amp; eBay Money-Back Guarantee Included
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => toggleWatchlist(pdpProduct)}
                      style={{
                        padding: '6px 11px',
                        borderRadius: 999,
                        border: pdpWatched ? '1px solid #34D399' : '1px solid #303850',
                        background: pdpWatched ? 'rgba(16, 185, 129, 0.18)' : '#1C2236',
                        color: pdpWatched ? '#34D399' : '#FAFAFA',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {pdpWatched ? '♥ Watching' : '♡ Watch'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdpProduct(null)}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        border: '1px solid #303850',
                        background: '#1C2236',
                        color: '#FAFAFA',
                        cursor: 'pointer',
                        fontWeight: 800,
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {/* PDP Sub-Navigation Tabs: Overview & Bundle | Verified Reviews | Customer Q&A | Message Seller */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: 6,
                    padding: '10px 20px',
                    background: '#101420',
                    borderBottom: '1px solid #262E45',
                  }}
                >
                  {(
                    [
                      { id: 'overview', label: '📦 Overview & Bundle' },
                      { id: 'reviews', label: `★ Reviews (${itemReviews.length})` },
                      { id: 'qa', label: `💬 Q&A (${itemQas.length})` },
                      { id: 'seller', label: '🏪 Ask Seller' },
                    ] as const
                  ).map((t) => {
                    const active = pdpTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setPdpTab(t.id)}
                        style={{
                          padding: '7px 8px',
                          borderRadius: 8,
                          border: active ? '1px solid #38BDF8' : '1px solid #262E45',
                          background: active ? 'rgba(0, 120, 212, 0.22)' : '#161B29',
                          color: active ? '#7DD3FC' : '#94A3B8',
                          fontSize: 11,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
                  {/* Multi-Angle Photo + Creator Video Preview Gallery */}
                  <div
                    style={{
                      height: 220,
                      borderRadius: 16,
                      overflow: 'hidden',
                      background: '#0B0F19',
                      position: 'relative',
                      marginBottom: 10,
                      border: '1px solid #262E45',
                    }}
                  >
                    {galleryMedia[pdpMediaIdx]?.type === 'video' ? (
                      <video
                        src={upgradeToFastStartUrl(galleryMedia[pdpMediaIdx].url)}
                        controls
                        autoPlay
                        loop
                        playsInline
                        style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}
                      />
                    ) : (
                      <img
                        src={galleryMedia[pdpMediaIdx]?.url || pdpProduct.imageUrl}
                        alt={pdpProduct.title}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: String(galleryMedia[pdpMediaIdx]?.url || pdpProduct.imageUrl || '').includes('cdn.shopify.com')
                            ? 'contain'
                            : 'cover',
                          padding: String(galleryMedia[pdpMediaIdx]?.url || pdpProduct.imageUrl || '').includes('cdn.shopify.com')
                            ? 10
                            : 0,
                          boxSizing: 'border-box',
                          background: String(galleryMedia[pdpMediaIdx]?.url || pdpProduct.imageUrl || '').includes('cdn.shopify.com')
                            ? '#FFFFFF'
                            : 'transparent',
                        }}
                      />
                    )}
                    <span
                      style={{
                        position: 'absolute',
                        top: 12,
                        left: 12,
                        padding: '4px 11px',
                        borderRadius: 999,
                        background: pdpProduct.retailerColor,
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontWeight: 900,
                      }}
                    >
                      ✓ Verified {pdpProduct.retailer} Inventory
                    </span>
                  </div>

                  {/* Gallery Thumbnails */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
                    {galleryMedia.map((m, idx) => (
                      <button
                        key={m.label}
                        type="button"
                        onClick={() => setPdpMediaIdx(idx)}
                        style={{
                          padding: '6px 8px',
                          borderRadius: 8,
                          border: pdpMediaIdx === idx ? '1.5px solid #38BDF8' : '1px solid #262E45',
                          background: pdpMediaIdx === idx ? 'rgba(56, 189, 248, 0.16)' : '#101420',
                          color: pdpMediaIdx === idx ? '#7DD3FC' : '#94A3B8',
                          fontSize: 10.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <div style={{ fontSize: 11, fontWeight: 900, color: '#5EEAD4', marginBottom: 4 }}>
                    {pdpProduct.brand} · {pdpProduct.sku} · {pdpProduct.rating} ({pdpProduct.reviewsCount})
                  </div>
                  <h3 style={{ margin: '0 0 10px', fontSize: 19, fontWeight: 900, lineHeight: 1.3 }}>
                    {pdpProduct.title}
                  </h3>

                  {/* Condition Tier Pills inside PDP */}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                    {(['Brand New', 'Open Box', 'Certified Refurbished'] as const).map((cond) => {
                      const isSel = activeCond === cond;
                      const tierP = getEffectivePriceForCondition(pdpProduct, cond);
                      return (
                        <button
                          key={cond}
                          type="button"
                          onClick={() =>
                            setSelectedConditionByItem((prev) => ({ ...prev, [pdpProduct.id]: cond }))
                          }
                          style={{
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: isSel ? '1.5px solid #34D399' : '1px solid #2A324B',
                            background: isSel ? 'rgba(16, 185, 129, 0.16)' : '#101420',
                            color: isSel ? '#34D399' : '#CBD5E1',
                            fontSize: 11.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {cond} · ${tierP.toFixed(2)}
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 24, fontWeight: 900, color: '#38BDF8' }}>
                      ${effectiveUnitUsd.toFixed(2)}
                    </span>
                    <span style={{ fontSize: 14, color: '#64748B', textDecoration: 'line-through' }}>
                      ${pdpProduct.origUsd.toFixed(2)}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#34D399' }}>
                      Save ${(pdpProduct.origUsd - effectiveUnitUsd).toFixed(2)} ({activeCond})
                    </span>
                  </div>

                  {pdpTab === 'overview' && (
                    <>
                      <p style={{ fontSize: 13, color: '#CBD5E1', lineHeight: 1.55, margin: '0 0 14px' }}>
                        {pdpProduct.specs}. Protected by VibeLoop Price Guard &amp; 30-Day Money-Back Guarantee.
                      </p>

                      {/* Amazon Subscribe & Save (-8%) + Gift Receipt Checkboxes */}
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          background: '#101420',
                          border: '1px solid #262E45',
                          marginBottom: 14,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 800, color: '#34D399', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={pdpSubscribeSave}
                            onChange={(e) => setPdpSubscribeSave(e.target.checked)}
                          />
                          🔄 Amazon-Style Subscribe &amp; Save (Extra 8% Off Auto-Replenish / Creator Care Plan)
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: '#CBD5E1', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={pdpGiftReceipt}
                            onChange={(e) => setPdpGiftReceipt(e.target.checked)}
                          />
                          🎁 Include Gift Receipt &amp; Creator Studio Gift Note (Free)
                        </label>
                      </div>

                      {/* Quantity + Tax & Price Breakdown */}
                      <div
                        style={{
                          padding: 14,
                          borderRadius: 14,
                          background: '#111522',
                          border: '1px solid #262E45',
                          marginBottom: 14,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                          <span style={{ fontSize: 12, fontWeight: 800, color: '#94A3B8' }}>QUANTITY</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <button
                              type="button"
                              onClick={() => setPdpQty((q) => Math.max(1, q - 1))}
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: 8,
                                border: '1px solid #303850',
                                background: '#181D2D',
                                color: '#FAFAFA',
                                fontWeight: 900,
                                cursor: 'pointer',
                              }}
                            >
                              −
                            </button>
                            <span style={{ fontSize: 14, fontWeight: 900, minWidth: 20, textAlign: 'center' }}>{pdpQty}</span>
                            <button
                              type="button"
                              onClick={() => setPdpQty((q) => Math.min(20, q + 1))}
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: 8,
                                border: '1px solid #303850',
                                background: '#181D2D',
                                color: '#FAFAFA',
                                fontWeight: 900,
                                cursor: 'pointer',
                              }}
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#94A3B8', marginBottom: 4 }}>
                          <span>Subtotal ({pdpQty} item{pdpQty > 1 ? 's' : ''} · {activeCond})</span>
                          <span style={{ color: '#FAFAFA', fontWeight: 700 }}>${(effectiveUnitUsd * pdpQty).toFixed(2)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#94A3B8', marginBottom: 4 }}>
                          <span>Estimated Tax (6.0%)</span>
                          <span style={{ color: '#FAFAFA', fontWeight: 700 }}>${(effectiveUnitUsd * pdpQty * 0.06).toFixed(2)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 900, color: '#34D399', paddingTop: 6, borderTop: '1px solid #262E45' }}>
                          <span>Estimated Total</span>
                          <span>${(effectiveUnitUsd * pdpQty * 1.06).toFixed(2)}</span>
                        </div>
                      </div>

                      {/* Amazon "Frequently Bought Together" 1-Click 3-Item Bundle */}
                      {bundlePartners.length >= 2 && (
                        <div
                          style={{
                            padding: 14,
                            borderRadius: 14,
                            background: '#111522',
                            border: '1px solid rgba(56, 189, 248, 0.35)',
                            marginBottom: 14,
                          }}
                        >
                          <div style={{ fontSize: 12, fontWeight: 900, color: '#38BDF8', marginBottom: 8 }}>
                            ⚡ FREQUENTLY BOUGHT TOGETHER · SAVE 12% ON 3-ITEM STUDIO BUNDLE
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
                            {[pdpProduct, ...bundlePartners].map((bItem, bIdx) => (
                              <div key={bItem.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#E2E8F0' }}>
                                <span>
                                  {bIdx + 1}. {bItem.title.slice(0, 42)}…
                                </span>
                                <span style={{ fontWeight: 800, color: '#34D399' }}>${bItem.priceUsd.toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              addItemToCart(pdpProduct, 1, true, Math.round(effectiveUnitUsd * 0.88 * 100) / 100, `${activeCond} Bundle`);
                              bundlePartners.forEach((bp) => {
                                addItemToCart(bp, 1, true, Math.round(bp.priceUsd * 0.88 * 100) / 100, 'Bundle -12%');
                              });
                              setPdpProduct(null);
                              setCartDrawerOpen(true);
                              onNotify(`🎁 Added all 3 Frequently Bought Together items ($${bundleDiscountedTotal.toFixed(2)} · 12% Bundle Discount) to Cart!`);
                            }}
                            style={{
                              width: '100%',
                              padding: '10px 14px',
                              borderRadius: 9,
                              border: 'none',
                              background: '#0078D4',
                              color: '#FFFFFF',
                              fontSize: 12.5,
                              fontWeight: 900,
                              cursor: 'pointer',
                            }}
                          >
                            + Add All 3 to Cart for ${bundleDiscountedTotal.toFixed(2)} (Save ${(bundleRawTotal - bundleDiscountedTotal).toFixed(2)})
                          </button>
                        </div>
                      )}
                    </>
                  )}

                  {/* TAB 2: VERIFIED BUYER VIDEO/PHOTO REVIEWS & WRITE A REVIEW */}
                  {pdpTab === 'reviews' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          background: '#111522',
                          border: '1px solid #262E45',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 20, fontWeight: 900, color: '#FACC15' }}>{pdpProduct.rating} out of 5</div>
                          <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{pdpProduct.reviewsCount} · 98% recommend this gear</div>
                        </div>
                        <span style={{ padding: '4px 10px', borderRadius: 999, background: 'rgba(16,185,129,0.16)', color: '#34D399', fontSize: 11, fontWeight: 800 }}>
                          ✓ VLCERT Verified Buyers
                        </span>
                      </div>

                      {itemReviews.map((rev) => (
                        <div
                          key={rev.id}
                          style={{
                            padding: 12,
                            borderRadius: 12,
                            background: '#111522',
                            border: '1px solid #262E45',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#94A3B8', marginBottom: 4 }}>
                            <strong style={{ color: '#34D399' }}>{rev.author}</strong>
                            <span>{rev.date}</span>
                          </div>
                          <div style={{ fontSize: 13, fontWeight: 800, color: '#FACC15', marginBottom: 4 }}>
                            {'★'.repeat(rev.stars)}{'☆'.repeat(Math.max(0, 5 - rev.stars))} · <span style={{ color: '#FAFAFA' }}>{rev.title}</span>
                          </div>
                          <div style={{ fontSize: 12.5, color: '#CBD5E1', lineHeight: 1.5 }}>{rev.body}</div>
                          {rev.mediaTag && (
                            <div style={{ marginTop: 6, fontSize: 11, fontWeight: 800, color: '#38BDF8' }}>{rev.mediaTag}</div>
                          )}
                        </div>
                      ))}

                      {/* Write a Review Form */}
                      <div style={{ padding: 12, borderRadius: 12, background: '#101420', border: '1px solid #2E364F' }}>
                        <div style={{ fontSize: 12, fontWeight: 900, color: '#FAFAFA', marginBottom: 8 }}>
                          ✍️ Write a Verified Customer Review
                        </div>
                        <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                          {[5, 4, 3, 2, 1].map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setNewReviewStars(st)}
                              style={{
                                padding: '4px 9px',
                                borderRadius: 6,
                                border: newReviewStars === st ? '1px solid #FACC15' : '1px solid #262E45',
                                background: newReviewStars === st ? 'rgba(250, 204, 21, 0.16)' : '#161B29',
                                color: '#FACC15',
                                fontSize: 11.5,
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {st} ★
                            </button>
                          ))}
                        </div>
                        <input
                          value={newReviewTitle}
                          onChange={(e) => setNewReviewTitle(e.target.value)}
                          placeholder="Review headline (e.g. Incredible sound quality for podcasts)..."
                          style={{ ...ckInputStyle, marginBottom: 8 }}
                        />
                        <input
                          value={newReviewBody}
                          onChange={(e) => setNewReviewBody(e.target.value)}
                          placeholder="Share your experience with this gear..."
                          style={{ ...ckInputStyle, marginBottom: 8 }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newReviewTitle.trim()) {
                              onNotify('Please enter a review headline.');
                              return;
                            }
                            const nextRev = {
                              id: `rev-${Date.now()}`,
                              author: '@you · Verified VibeLoop Buyer',
                              stars: newReviewStars,
                              title: newReviewTitle.trim(),
                              body: newReviewBody.trim() || 'Tested and verified inside VibeLoop Studio.',
                              verified: true,
                              date: 'Just now',
                              mediaTag: '✓ Verified Studio Review',
                            };
                            setPdpReviewsByItem((prev) => ({
                              ...prev,
                              [pdpProduct.id]: [nextRev, ...itemReviews],
                            }));
                            setNewReviewTitle('');
                            setNewReviewBody('');
                            onNotify('★ Your verified customer review is now live!');
                          }}
                          style={{
                            padding: '8px 14px',
                            borderRadius: 8,
                            border: 'none',
                            background: '#10B981',
                            color: '#041E13',
                            fontSize: 12,
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          Publish Review →
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: AMAZON CUSTOMER Q&A */}
                  {pdpTab === 'qa' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {itemQas.map((qa) => (
                        <div
                          key={qa.id}
                          style={{
                            padding: 12,
                            borderRadius: 12,
                            background: '#111522',
                            border: '1px solid #262E45',
                          }}
                        >
                          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#38BDF8', marginBottom: 4 }}>
                            Q: {qa.q}
                          </div>
                          <div style={{ fontSize: 12.5, color: '#E2E8F0', lineHeight: 1.5 }}>
                            <strong style={{ color: '#34D399' }}>A:</strong> {qa.a}
                          </div>
                          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 6 }}>
                            Asked by {qa.author} · Answered by <strong>{qa.answeredBy}</strong> · {qa.date}
                          </div>
                        </div>
                      ))}

                      <div style={{ padding: 12, borderRadius: 12, background: '#101420', border: '1px solid #2E364F' }}>
                        <div style={{ fontSize: 12, fontWeight: 900, color: '#FAFAFA', marginBottom: 6 }}>
                          ❓ Ask a Question About This Product
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input
                            value={newQaQuestion}
                            onChange={(e) => setNewQaQuestion(e.target.value)}
                            placeholder="e.g. Does this work with USB-C and XLR simultaneously?"
                            style={{ ...ckInputStyle, marginTop: 0, flex: 1 }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!newQaQuestion.trim()) return;
                              const nextQa = {
                                id: `qa-${Date.now()}`,
                                q: newQaQuestion.trim(),
                                a: `Yes! Verified by Noctis AI & ${pdpProduct.retailer} Product Desk: "${pdpProduct.title}" supports full plug-and-play studio integration and comes with our 30-day return guarantee.`,
                                author: '@you',
                                answeredBy: `${pdpProduct.retailer} · Noctis AI Specialist`,
                                date: 'Just now',
                              };
                              setPdpQaByItem((prev) => ({
                                ...prev,
                                [pdpProduct.id]: [nextQa, ...itemQas],
                              }));
                              setNewQaQuestion('');
                              onNotify('💬 Question posted & instant specialist answer generated!');
                            }}
                            style={{
                              padding: '8px 14px',
                              borderRadius: 8,
                              border: 'none',
                              background: '#0078D4',
                              color: '#FFFFFF',
                              fontSize: 12,
                              fontWeight: 900,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Ask Q&amp;A →
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: DIRECT BUYER-TO-SELLER CHAT */}
                  {pdpTab === 'seller' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          background: '#111522',
                          border: '1px solid #262E45',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                          maxHeight: 220,
                          overflowY: 'auto',
                        }}
                      >
                        {chatMsgs.map((m, idx) => (
                          <div
                            key={idx}
                            style={{
                              alignSelf: m.from === 'buyer' ? 'flex-end' : 'flex-start',
                              maxWidth: '85%',
                              padding: '8px 12px',
                              borderRadius: 10,
                              background: m.from === 'buyer' ? '#0078D4' : '#1E2436',
                              color: '#FAFAFA',
                              fontSize: 12.5,
                            }}
                          >
                            <div>{m.text}</div>
                            <div style={{ fontSize: 10, color: '#94A3B8', marginTop: 3 }}>{m.time}</div>
                          </div>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          value={sellerChatInput}
                          onChange={(e) => setSellerChatInput(e.target.value)}
                          placeholder={`Message ${pdpProduct.retailer} Seller Desk…`}
                          style={{ ...ckInputStyle, marginTop: 0, flex: 1 }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!sellerChatInput.trim()) return;
                            const buyerMsg = { from: 'buyer' as const, text: sellerChatInput.trim(), time: 'Just now' };
                            const replyMsg = {
                              from: 'seller' as const,
                              text: `Thanks for reaching out! "${pdpProduct.title}" is in stock at our Laurel MD / local hub and ready for 25-min Express Courier dispatch. You can also click "Make Offer" below if you'd like a bundle deal!`,
                              time: 'Instant reply',
                            };
                            setSellerChatByItem((prev) => ({
                              ...prev,
                              [pdpProduct.id]: [...chatMsgs, buyerMsg, replyMsg],
                            }));
                            setSellerChatInput('');
                          }}
                          style={{
                            padding: '8px 14px',
                            borderRadius: 8,
                            border: 'none',
                            background: '#10B981',
                            color: '#041E13',
                            fontSize: 12,
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          Send →
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Secondary Negotiation Buttons inside scrollable PDP */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 16 }}>
                    <button
                      type="button"
                      onClick={() => {
                        const target = pdpProduct;
                        setPdpProduct(null);
                        setBidModalProduct(target);
                        setBidInputAmount(String(pdpAuction.currentBid + 10));
                        setMaxAutoBidAmount(String(pdpAuction.currentBid + 35));
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: '1px solid rgba(245, 158, 11, 0.5)',
                        background: 'rgba(245, 158, 11, 0.14)',
                        color: '#FCD34D',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      🔨 Place Bid (${pdpAuction.currentBid})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = pdpProduct;
                        setPdpProduct(null);
                        setOfferModalProduct(target);
                        setOfferInputAmount(String(Math.round(effectiveUnitUsd * 0.88)));
                        setOfferMessage('Ready for immediate in-app payment.');
                        setOfferDecision(null);
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: '1px solid rgba(56, 189, 248, 0.5)',
                        background: 'rgba(56, 189, 248, 0.14)',
                        color: '#7DD3FC',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      🤝 Make Best Offer
                    </button>
                  </div>
                </div>

                {/* Sticky Always-Visible Payment & Checkout Bar at Bottom of PDP */}
                <div
                  style={{
                    flexShrink: 0,
                    padding: '12px 18px calc(12px + env(safe-area-inset-bottom, 0px))',
                    borderTop: '1px solid #262E45',
                    background: '#101524',
                    display: 'grid',
                    gridTemplateColumns: '0.85fr 1.15fr',
                    gap: 10,
                    boxShadow: '0 -10px 28px rgba(0,0,0,0.45)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      addItemToCart(pdpProduct, pdpQty, false, effectiveUnitUsd, activeCond);
                      setPdpProduct(null);
                      setCartDrawerOpen(true);
                    }}
                    style={{
                      padding: '13px 12px',
                      borderRadius: 11,
                      border: '1px solid #38BDF8',
                      background: '#181D2D',
                      color: '#38BDF8',
                      fontSize: 13,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    🛒 Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBuyNow(pdpProduct, pdpQty, effectiveUnitUsd, activeCond)}
                    style={{
                      padding: '13px 14px',
                      borderRadius: 11,
                      border: 'none',
                      background: 'linear-gradient(90deg, #10B981, #0078D4)',
                      color: '#FFFFFF',
                      fontSize: 13.5,
                      fontWeight: 900,
                      cursor: 'pointer',
                      boxShadow: '0 6px 20px rgba(16, 185, 129, 0.35)',
                    }}
                  >
                    ⚡ Buy Now &amp; Pay (${(effectiveUnitUsd * pdpQty).toFixed(2)}) →
                  </button>
                </div>
              </aside>
            </>
          );
        })()}

        {/* 2. Cart Slide-In Drawer */}
        {cartDrawerOpen && (
          <>
            <div
              onClick={() => setCartDrawerOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(10, 14, 24, 0.72)',
                backdropFilter: 'blur(4px)',
                zIndex: 9992,
              }}
            />
            <aside
              data-vl-cart-drawer="true"
              style={{
                position: 'fixed',
                top: 0,
                right: 0,
                width: 'min(410px, 100vw)',
                height: '100dvh',
                maxHeight: '100dvh',
                background: '#141928',
                borderLeft: '1px solid #2E364F',
                zIndex: 9993,
                display: 'flex',
                flexDirection: 'column',
                color: '#FAFAFA',
                boxShadow: '-16px 0 50px rgba(0,0,0,0.65)',
                paddingBottom: 'env(safe-area-inset-bottom, 0px)',
              }}
            >
              <div
                style={{
                  padding: '18px 20px',
                  borderBottom: '1px solid #262E45',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ fontSize: 17, fontWeight: 900 }}>
                  Your VL Market Cart{' '}
                  <span style={{ fontSize: 12.5, color: '#38BDF8', fontWeight: 700 }}>
                    ({totalCartCount} item{totalCartCount !== 1 ? 's' : ''})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCartDrawerOpen(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    border: '1px solid #303850',
                    background: '#1C2236',
                    color: '#FAFAFA',
                    cursor: 'pointer',
                    fontWeight: 800,
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {cartItems.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '56px 16px', color: '#94A3B8' }}>
                    <div style={{ fontSize: 44, marginBottom: 10 }}>🛒</div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: '#FAFAFA' }}>Your cart is empty</div>
                    <div style={{ fontSize: 12.5, marginTop: 4 }}>
                      Add verified gear from our 80 Bazaar Connected Companies to check out right here.
                    </div>
                  </div>
                ) : (
                  cartItems.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        gap: 12,
                        padding: 12,
                        borderRadius: 12,
                        background: '#111522',
                        border: '1px solid #262E45',
                      }}
                    >
                      <img
                        src={c.imageUrl}
                        alt={c.title}
                        style={{ width: 62, height: 62, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 10.5, fontWeight: 900, color: '#38BDF8' }}>{c.retailer}</div>
                        <div style={{ fontSize: 12.5, fontWeight: 800, lineHeight: 1.3, marginTop: 2 }}>{c.title}</div>
                        <div style={{ fontSize: 13.5, fontWeight: 900, color: '#34D399', marginTop: 4 }}>
                          ${(c.priceUsd * c.qty).toFixed(2)}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                          <button
                            type="button"
                            onClick={() =>
                              setCartItems((prev) =>
                                prev
                                  .map((x) => (x.id === c.id ? { ...x, qty: x.qty - 1 } : x))
                                  .filter((x) => x.qty > 0)
                              )
                            }
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: 6,
                              border: '1px solid #303850',
                              background: '#181D2D',
                              color: '#FAFAFA',
                              cursor: 'pointer',
                              fontWeight: 900,
                            }}
                          >
                            −
                          </button>
                          <span style={{ fontSize: 12.5, fontWeight: 800 }}>{c.qty}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setCartItems((prev) =>
                                prev.map((x) => (x.id === c.id ? { ...x, qty: x.qty + 1 } : x))
                              )
                            }
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: 6,
                              border: '1px solid #303850',
                              background: '#181D2D',
                              color: '#FAFAFA',
                              cursor: 'pointer',
                              fontWeight: 900,
                            }}
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSavedForLaterItems((prev) => [c, ...prev.filter((x) => x.id !== c.id)]);
                              setCartItems((prev) => prev.filter((x) => x.id !== c.id));
                              onNotify(`📌 Saved "${c.title.slice(0, 28)}…" for later!`);
                            }}
                            style={{
                              marginLeft: 'auto',
                              padding: '3px 7px',
                              borderRadius: 6,
                              border: '1px solid #303850',
                              background: '#181D2D',
                              color: '#38BDF8',
                              fontSize: 10,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            Save for Later
                          </button>
                          <button
                            type="button"
                            onClick={() => setCartItems((prev) => prev.filter((x) => x.id !== c.id))}
                            style={{
                              padding: '3px 8px',
                              borderRadius: 6,
                              border: '1px solid rgba(244, 63, 94, 0.35)',
                              background: 'rgba(244, 63, 94, 0.14)',
                              color: '#FDA4AF',
                              fontSize: 10.5,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}

                {/* Amazon "Saved for Later" Section inside Cart Drawer */}
                {savedForLaterItems.length > 0 && (
                  <div style={{ marginTop: 10, paddingTop: 12, borderTop: '1px solid #262E45' }}>
                    <div style={{ fontSize: 11.5, fontWeight: 900, color: '#94A3B8', marginBottom: 8 }}>
                      📌 SAVED FOR LATER ({savedForLaterItems.length})
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {savedForLaterItems.map((sv) => (
                        <div
                          key={sv.id}
                          style={{
                            padding: 10,
                            borderRadius: 10,
                            background: '#0F1320',
                            border: '1px solid #232A3E',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 12, fontWeight: 800, color: '#E2E8F0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {sv.title}
                            </div>
                            <div style={{ fontSize: 11.5, fontWeight: 900, color: '#34D399' }}>${sv.priceUsd.toFixed(2)}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setCartItems((prev) => [...prev, sv]);
                              setSavedForLaterItems((prev) => prev.filter((x) => x.id !== sv.id));
                              onNotify(`🛒 Moved "${sv.title.slice(0, 26)}…" back to Cart!`);
                            }}
                            style={{
                              padding: '5px 10px',
                              borderRadius: 7,
                              border: '1px solid #38BDF8',
                              background: '#181D2D',
                              color: '#38BDF8',
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Move to Cart
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {cartItems.length > 0 && (
                <div style={{ padding: '16px 20px', borderTop: '1px solid #262E45', background: '#111522' }}>
                  {/* Live Promo Code Input Box in Cart Drawer */}
                  <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
                    <input
                      value={promoCodeInput}
                      onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                      placeholder="Promo code (CREATOR15, BAZAAR10, FREESHIP)"
                      style={{
                        flex: 1,
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: '1px solid #2E364F',
                        background: '#161B29',
                        color: '#F8FAFC',
                        fontSize: 11.5,
                        fontWeight: 800,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyPromoCode()}
                      style={{
                        padding: '7px 12px',
                        borderRadius: 8,
                        border: '1px solid #10B981',
                        background: 'rgba(16, 185, 129, 0.18)',
                        color: '#34D399',
                        fontSize: 11.5,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      Apply
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: 12.5, color: '#94A3B8', fontWeight: 700 }}>
                      Subtotal ({totalCartCount} items)
                    </span>
                    <span style={{ fontSize: 14, fontWeight: 800, color: '#CBD5E1' }}>
                      ${cartSubtotal.toFixed(2)}
                    </span>
                  </div>
                  {promoDiscountUsd > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontSize: 12, color: '#34D399', fontWeight: 800 }}>
                        🎟️ Promo ({appliedPromoCode})
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 900, color: '#34D399' }}>
                        −${promoDiscountUsd.toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span style={{ fontSize: 13.5, color: '#F8FAFC', fontWeight: 900 }}>
                      Estimated Total
                    </span>
                    <span style={{ fontSize: 19, fontWeight: 900, color: '#34D399' }}>
                      ${finalOrderTotalUsd.toFixed(2)}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-vl-proceed-checkout="true"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      setCheckoutError(null);
                      setCheckoutStep(1);
                      setCheckoutOpen(true);
                    }}
                    style={{
                      width: '100%',
                      padding: '13px 16px',
                      borderRadius: 999,
                      border: 'none',
                      background: 'linear-gradient(90deg, #0078D4, #059669)',
                      color: '#FFFFFF',
                      fontSize: 13.5,
                      fontWeight: 900,
                      cursor: 'pointer',
                      marginBottom: 8,
                    }}
                  >
                    🛍️ Proceed to In-App Checkout →
                  </button>
                  <button
                    type="button"
                    onClick={() => setCartItems([])}
                    style={{
                      width: '100%',
                      background: 'none',
                      border: 'none',
                      color: '#94A3B8',
                      fontSize: 11.5,
                      cursor: 'pointer',
                    }}
                  >
                    Clear Cart
                  </button>
                </div>
              )}
            </aside>
          </>
        )}

        {/* 3. 3-Step In-App Checkout Modal (Step 1 Shipping -> Step 2 Review -> Step 3 Payment) */}
        {checkoutOpen && (
          <div
            data-vl-checkout-modal="true"
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(10, 14, 24, 0.78)',
              backdropFilter: 'blur(6px)',
              zIndex: 9995,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              style={{
                width: 'min(560px, 96vw)',
                maxHeight: '92dvh',
                overflowY: 'auto',
                borderRadius: 20,
                background: '#141928',
                border: '1px solid #2E364F',
                color: '#FAFAFA',
                padding: 'clamp(16px, 4vw, 24px)',
                boxShadow: '0 24px 72px rgba(0,0,0,0.75)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#38BDF8', letterSpacing: 0.5 }}>
                    VIBELOOP &amp; BAZAAR UNIFIED CHECKOUT
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 900 }}>In-App Direct Checkout</div>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    border: '1px solid #303850',
                    background: '#1C2236',
                    color: '#FAFAFA',
                    cursor: 'pointer',
                    fontWeight: 800,
                  }}
                >
                  ✕
                </button>
              </div>

              {/* 3-Step Progress Bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 8 }}>
                {[1, 2, 3].map((s, idx) => {
                  const done = checkoutStep > s;
                  const active = checkoutStep === s;
                  return (
                    <React.Fragment key={s}>
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 14,
                          background: done ? '#059669' : active ? '#0078D4' : '#1E2538',
                          color: '#FFFFFF',
                          fontSize: 12,
                          fontWeight: 900,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {done ? '✓' : s}
                      </div>
                      {idx < 2 && (
                        <div
                          style={{
                            flex: 1,
                            height: 2,
                            background: checkoutStep > s ? '#059669' : '#2A3147',
                          }}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontWeight: 800, color: '#94A3B8', marginBottom: 18 }}>
                <span style={{ color: checkoutStep >= 1 ? '#38BDF8' : '#94A3B8' }}>1. SHIPPING</span>
                <span style={{ color: checkoutStep >= 2 ? '#38BDF8' : '#94A3B8' }}>2. ORDER REVIEW</span>
                <span style={{ color: checkoutStep >= 3 ? '#38BDF8' : '#94A3B8' }}>3. PAYMENT</span>
              </div>

              {checkoutError && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: 'rgba(244, 63, 94, 0.16)',
                    border: '1px solid #F43F5E',
                    color: '#FECDD3',
                    fontSize: 12.5,
                    fontWeight: 700,
                    marginBottom: 14,
                  }}
                >
                  {checkoutError}
                </div>
              )}

              {/* STEP 1: SHIPPING DETAILS */}
              {checkoutStep === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>FIRST NAME *</label>
                      <input
                        data-vl-ck-first="true"
                        value={shipFirst}
                        onChange={(e) => setShipFirst(e.target.value)}
                        placeholder="First name"
                        style={ckInputStyle}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>LAST NAME</label>
                      <input
                        value={shipLast}
                        onChange={(e) => setShipLast(e.target.value)}
                        placeholder="Last name"
                        style={ckInputStyle}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>EMAIL ADDRESS *</label>
                      <input
                        data-vl-ck-email="true"
                        type="email"
                        value={shipEmail}
                        onChange={(e) => setShipEmail(e.target.value)}
                        placeholder="you@email.com"
                        style={ckInputStyle}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>PHONE</label>
                      <input
                        value={shipPhone}
                        onChange={(e) => setShipPhone(e.target.value)}
                        placeholder="+1 (555) 000-0000"
                        style={ckInputStyle}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>DELIVERY ADDRESS *</label>
                    <input
                      data-vl-ck-addr="true"
                      value={shipAddr}
                      onChange={(e) => setShipAddr(e.target.value)}
                      placeholder="123 Main Street, Studio 4B"
                      style={ckInputStyle}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>CITY *</label>
                      <input
                        data-vl-ck-city="true"
                        value={shipCity}
                        onChange={(e) => setShipCity(e.target.value)}
                        placeholder="City"
                        style={ckInputStyle}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>STATE</label>
                      <input
                        value={shipState}
                        onChange={(e) => setShipState(e.target.value)}
                        placeholder="MD"
                        style={ckInputStyle}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>ZIP</label>
                      <input
                        value={shipZip}
                        onChange={(e) => setShipZip(e.target.value)}
                        placeholder="21801"
                        style={ckInputStyle}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    data-vl-ck-step2-btn="true"
                    onClick={handleContinueToReview}
                    style={{
                      marginTop: 8,
                      padding: '13px 16px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#0078D4',
                      color: '#FFFFFF',
                      fontSize: 14,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    Continue to Order Review →
                  </button>
                </div>
              )}

              {/* STEP 2: ORDER REVIEW */}
              {checkoutStep === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#CBD5E1' }}>
                    Review Items ({totalCartCount}) · Delivering to {shipAddr}, {shipCity}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
                    {cartItems.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: 10,
                          borderRadius: 10,
                          background: '#111522',
                          border: '1px solid #262E45',
                        }}
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 10.5, fontWeight: 900, color: '#38BDF8' }}>{item.retailer}</div>
                          <div style={{ fontSize: 12.5, fontWeight: 800 }}>{item.title}</div>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 900, color: '#34D399' }}>
                          ×{item.qty} — {gFmt(item.priceUsd * item.qty)}
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Live Promo Code Redemption in Checkout Step 2 */}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      value={promoCodeInput}
                      onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                      placeholder="Apply promo code (CREATOR15, BAZAAR10, FREESHIP, COINS2X)"
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        borderRadius: 9,
                        border: '1px solid #2E364F',
                        background: '#111522',
                        color: '#F8FAFC',
                        fontSize: 12,
                        fontWeight: 800,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyPromoCode()}
                      style={{
                        padding: '9px 14px',
                        borderRadius: 9,
                        border: '1px solid #10B981',
                        background: 'rgba(16, 185, 129, 0.18)',
                        color: '#34D399',
                        fontSize: 12,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      Apply Code
                    </button>
                  </div>

                  <div style={{ padding: 14, borderRadius: 12, background: '#111522', border: '1px solid #262E45' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#94A3B8', marginBottom: 6 }}>
                      <span>Subtotal</span>
                      <span style={{ color: '#FAFAFA', fontWeight: 800 }}>${cartSubtotal.toFixed(2)}</span>
                    </div>
                    {promoDiscountUsd > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#34D399', marginBottom: 6 }}>
                        <span>🎟️ Promo Discount ({appliedPromoCode})</span>
                        <span style={{ fontWeight: 900 }}>−${promoDiscountUsd.toFixed(2)}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#94A3B8', marginBottom: 6 }}>
                      <span>Standard Fulfillment</span>
                      <span style={{ color: '#34D399', fontWeight: 800 }}>FREE</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 900, color: '#38BDF8', paddingTop: 8, borderTop: '1px solid #262E45' }}>
                      <span>Total Due</span>
                      <span>${finalOrderTotalUsd.toFixed(2)}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => setCheckoutStep(1)}
                      style={{
                        flex: 1,
                        padding: '12px 14px',
                        borderRadius: 10,
                        border: '1px solid #303850',
                        background: '#181D2D',
                        color: '#E2E8F0',
                        fontSize: 13,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      data-vl-ck-step3-btn="true"
                      onClick={() => setCheckoutStep(3)}
                      style={{
                        flex: 2,
                        padding: '12px 14px',
                        borderRadius: 10,
                        border: 'none',
                        background: '#0078D4',
                        color: '#FFFFFF',
                        fontSize: 14,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      Continue to Payment →
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: PAYMENT (Live Card Preview OR VibeLoop Coins) */}
              {checkoutStep === 3 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setPayWithCoins(false)}
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        borderRadius: 10,
                        border: !payWithCoins ? '1px solid #38BDF8' : '1px solid #2A3147',
                        background: !payWithCoins ? 'rgba(0, 120, 212, 0.22)' : '#111522',
                        color: '#FAFAFA',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      💳 Credit / Debit Card
                    </button>
                    <button
                      type="button"
                      data-vl-pay-coins-toggle="true"
                      onClick={() => setPayWithCoins(true)}
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        borderRadius: 10,
                        border: payWithCoins ? '1px solid #FACC15' : '1px solid #2A3147',
                        background: payWithCoins ? 'rgba(250, 204, 21, 0.16)' : '#111522',
                        color: '#FACC15',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ⚡ Pay with VibeLoop Coins
                    </button>
                  </div>

                  {!payWithCoins ? (
                    <div
                      style={{
                        padding: 18,
                        borderRadius: 14,
                        background: 'linear-gradient(135deg, #0F172A 0%, #063724 100%)',
                        border: '1px solid rgba(52, 211, 153, 0.45)',
                        color: '#FFFFFF',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: 1.4, color: '#6EE7B7' }}>
                          🔒 LIVE STRIPE SECURE CHECKOUT
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 800,
                            padding: '3px 8px',
                            borderRadius: 999,
                            background: 'rgba(16, 185, 129, 0.22)',
                            border: '1px solid rgba(52, 211, 153, 0.5)',
                            color: '#A7F3D0',
                          }}
                        >
                          PCI-DSS Level 1
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: '#E2E8F0', lineHeight: 1.5 }}>
                        Pay securely on Stripe Hosted Checkout with <strong>Card, Apple Pay, Google Pay, or Link</strong>. Instant receipt & tracking will be emailed to <strong>{shipEmail.trim() || 'your email'}</strong>.
                      </div>
                      <div
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          background: 'rgba(15, 23, 42, 0.65)',
                          border: '1px solid rgba(148, 163, 184, 0.25)',
                          fontSize: 11.5,
                          color: '#CBD5E1',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <div>
                          <strong style={{ color: '#F8FAFC' }}>Ship to:</strong>{' '}
                          {`${shipFirst.trim()} ${shipLast.trim()}`.trim()} · {shipAddr.trim()}, {shipCity.trim()}{' '}
                          {shipState.trim()} {shipZip.trim()}
                        </div>
                        <div>
                          <strong style={{ color: '#F8FAFC' }}>Items:</strong> {cartItems.reduce((s, i) => s + i.qty, 0)}{' '}
                          item(s) · <strong style={{ color: '#6EE7B7' }}>${finalOrderTotalUsd.toFixed(2)} USD</strong>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: 18,
                        borderRadius: 14,
                        background: '#111522',
                        border: '1px solid rgba(250, 204, 21, 0.45)',
                      }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 900, color: '#FACC15', marginBottom: 4 }}>
                        ⚡ Instant VibeLoop Coin Wallet Settlement
                      </div>
                      <div style={{ fontSize: 12, color: '#CBD5E1', lineHeight: 1.5 }}>
                        Redeem <strong>{Math.round(finalOrderTotalUsd * 50).toLocaleString()} Coins</strong> (${finalOrderTotalUsd.toFixed(2)} USD equivalent) for instant in-app fulfillment and courier dispatch.
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    data-vl-complete-purchase="true"
                    disabled={processingPayment}
                    onClick={handleCompletePurchase}
                    style={{
                      marginTop: 6,
                      padding: '14px 18px',
                      borderRadius: 10,
                      border: 'none',
                      background: 'linear-gradient(90deg, #059669, #0078D4)',
                      color: '#FFFFFF',
                      fontSize: 14,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    {processingPayment
                      ? !payWithCoins
                        ? 'Connecting to Stripe Checkout…'
                        : 'Processing Coin Order…'
                      : !payWithCoins
                      ? `🔒 Pay Securely with Stripe — $${finalOrderTotalUsd.toFixed(2)}`
                      : `⚡ Complete Coin Purchase — $${finalOrderTotalUsd.toFixed(2)}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutStep(2)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#94A3B8',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    ← Back to Order Review
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. Order Confirmation & Courier Speed Selection Modal (matching Bazaar bzrOrderConfirm) */}
        {confirmedOrder && (
          <div
            data-vl-order-confirm="true"
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(10, 14, 24, 0.82)',
              backdropFilter: 'blur(6px)',
              zIndex: 9996,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              style={{
                width: 'min(480px, 95vw)',
                borderRadius: 20,
                background: '#141928',
                border: '1px solid #34D399',
                color: '#FAFAFA',
                padding: '28px 26px',
                textAlign: 'center',
                boxShadow: '0 24px 72px rgba(0,0,0,0.8)',
              }}
            >
              <div style={{ fontSize: 42, marginBottom: 8 }}>🎉</div>
              <div style={{ fontSize: 22, fontWeight: 900 }}>Order Confirmed!</div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#34D399', marginTop: 4, marginBottom: 14 }}>
                Order #{confirmedOrder.id}
              </div>

              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: '#111522',
                  border: '1px solid #262E45',
                  textAlign: 'left',
                  marginBottom: 14,
                }}
              >
                {confirmedOrder.items.map((i) => (
                  <div
                    key={i.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12.5,
                      color: '#CBD5E1',
                      padding: '4px 0',
                    }}
                  >
                    <span>
                      {i.title.slice(0, 34)} ({i.retailer}) ×{i.qty}
                    </span>
                    <span style={{ fontWeight: 800, color: '#38BDF8' }}>${(i.priceUsd * i.qty).toFixed(2)}</span>
                  </div>
                ))}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 14,
                    fontWeight: 900,
                    color: '#34D399',
                    paddingTop: 8,
                    marginTop: 6,
                    borderTop: '1px solid #262E45',
                  }}
                >
                  <span>Total Paid</span>
                  <span>${confirmedOrder.subtotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Local Courier Delivery Dispatch (Standard vs Express, matching Bazaar) */}
              <div
                style={{
                  padding: 16,
                  borderRadius: 14,
                  background: '#111522',
                  border: '1px solid rgba(52, 211, 153, 0.35)',
                  textAlign: 'left',
                  marginBottom: 14,
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 900, color: '#FAFAFA' }}>
                  🚗 Local Courier Delivery to Your Door
                </div>
                <div style={{ fontSize: 11.5, color: '#94A3B8', marginBottom: 12 }}>
                  Dispatch a live courier from the nearest verified retailer hub to {confirmedOrder.address}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                  <button
                    type="button"
                    onClick={() => setDeliverySpeed('standard')}
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      border: deliverySpeed === 'standard' ? '2px solid #34D399' : '1px solid #2A3147',
                      background: '#181D2D',
                      color: '#FAFAFA',
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#34D399' }}>Standard Courier</div>
                    <div style={{ fontSize: 10.5, color: '#94A3B8' }}>45–60 min</div>
                    <div style={{ fontSize: 13.5, fontWeight: 900, marginTop: 4 }}>$5.99</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliverySpeed('express')}
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      border: deliverySpeed === 'express' ? '2px solid #38BDF8' : '1px solid #2A3147',
                      background: '#181D2D',
                      color: '#FAFAFA',
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#38BDF8' }}>Express Courier</div>
                    <div style={{ fontSize: 10.5, color: '#94A3B8' }}>20–30 min</div>
                    <div style={{ fontSize: 13.5, fontWeight: 900, marginTop: 4 }}>$9.99</div>
                  </button>
                </div>

                <button
                  type="button"
                  data-vl-start-delivery="true"
                  onClick={() => handleStartCourierDelivery()}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#059669',
                    color: '#FFFFFF',
                    fontSize: 13.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  🚗 Request Local Courier Delivery &amp; Track Live →
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  setMarketSubView('orders');
                }}
                style={{
                  width: '100%',
                  padding: '11px 16px',
                  borderRadius: 10,
                  border: '1px solid #303850',
                  background: '#181D2D',
                  color: '#CBD5E1',
                  fontSize: 12.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Continue Shopping (Store Pickup / View Orders)
              </button>
            </div>
          </div>
        )}

        {/* 5. Live 5-Step Courier Delivery Tracking Modal (matching Bazaar Express bzrDeliveryModal) */}
        {activeDelivery && (
          <div
            data-vl-delivery-modal="true"
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(10, 14, 24, 0.86)',
              backdropFilter: 'blur(8px)',
              zIndex: 9997,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              style={{
                width: 'min(680px, 96vw)',
                maxHeight: '92vh',
                overflowY: 'auto',
                borderRadius: 22,
                background: '#141928',
                border: '1px solid #38BDF8',
                color: '#FAFAFA',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 28px 80px rgba(0,0,0,0.85)',
              }}
            >
              <div
                style={{
                  padding: '16px 22px',
                  borderBottom: '1px solid #262E45',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: 17, fontWeight: 900 }}>
                    VibeLoop · Bazaar Express Courier Delivery
                  </div>
                  <div
                    data-vl-delivery-status="true"
                    style={{ fontSize: 12.5, fontWeight: 800, color: '#34D399', marginTop: 2 }}
                  >
                    {activeDelivery.statusText}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDelivery(null);
                    setMarketSubView('orders');
                  }}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    border: '1px solid #303850',
                    background: '#1C2236',
                    color: '#FAFAFA',
                    cursor: 'pointer',
                    fontWeight: 800,
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Live Route Progress Map Visualization */}
                <div
                  style={{
                    height: 150,
                    borderRadius: 16,
                    background: 'linear-gradient(135deg, #0F172A 0%, #111E2E 100%)',
                    border: '1px solid #262E45',
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div style={{ fontSize: 38, marginBottom: 6 }}>
                    {activeDelivery.step === 5 ? '🎉' : '🚗'}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
                    Live GPS Route · {activeDelivery.routePct}% Complete · To {activeDelivery.address}
                  </div>
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 28,
                      left: 28,
                      right: 28,
                      height: 6,
                      borderRadius: 999,
                      background: '#1E293B',
                    }}
                  >
                    <div
                      style={{
                        width: `${activeDelivery.routePct}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: 'linear-gradient(90deg, #0078D4, #10B981)',
                        transition: 'width 0.6s ease',
                      }}
                    />
                  </div>
                  <span style={{ position: 'absolute', bottom: 18, left: 20, fontSize: 15 }}>🏪</span>
                  <span style={{ position: 'absolute', bottom: 18, right: 20, fontSize: 15 }}>🏠</span>
                </div>

                {/* 5-Step Delivery Stepper */}
                <div
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    background: '#111522',
                    border: '1px solid #262E45',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  {[
                    { n: 1, title: 'Order Confirmed', sub: 'Verified inventory reserved in VL Market' },
                    { n: 2, title: 'Driver Assigned', sub: activeDelivery.driver ? `${activeDelivery.driver.name} assigned` : 'Assigning nearest courier…' },
                    { n: 3, title: 'Picking Up Items', sub: 'Courier collecting your verified studio package' },
                    { n: 4, title: 'On The Way', sub: `En route to ${activeDelivery.address}` },
                    { n: 5, title: 'Delivered', sub: 'Package delivered to your door!' },
                  ].map((st) => {
                    const reached = activeDelivery.step >= st.n;
                    return (
                      <div
                        key={st.n}
                        data-vl-delivery-step={st.n}
                        data-reached={reached ? 'true' : 'false'}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                        }}
                      >
                        <div
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 13,
                            background: reached ? '#059669' : '#1E2538',
                            color: '#FFFFFF',
                            fontSize: 12,
                            fontWeight: 900,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {reached ? '✓' : st.n}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 800, color: reached ? '#FAFAFA' : '#64748B' }}>
                            {st.title}
                          </div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>{st.sub}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* ETA + Order Number Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div style={{ padding: 14, borderRadius: 12, background: '#111522', border: '1px solid #262E45', textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: '#94A3B8' }}>Estimated Arrival</div>
                    <div style={{ fontSize: 20, fontWeight: 900, color: '#34D399', marginTop: 2 }}>
                      {activeDelivery.etaLabel}
                    </div>
                  </div>
                  <div style={{ padding: 14, borderRadius: 12, background: '#111522', border: '1px solid #262E45', textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: '#94A3B8' }}>Order Number</div>
                    <div style={{ fontSize: 15, fontWeight: 900, color: '#38BDF8', marginTop: 4 }}>
                      #{activeDelivery.orderId}
                    </div>
                  </div>
                </div>

                {/* Assigned Driver Card + VibeLoop Network Internet Call & SMS Infrastructure */}
                {activeDelivery.driver && (
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 14,
                      background: '#111522',
                      border: '1px solid #262E45',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 22,
                            background: '#181D2D',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 22,
                            position: 'relative',
                          }}
                        >
                          {activeDelivery.driver.avatar}
                          <span
                            title="Online on VibeLoop Network"
                            style={{
                              position: 'absolute',
                              bottom: 0,
                              right: 0,
                              width: 11,
                              height: 11,
                              borderRadius: 6,
                              background: '#10B981',
                              border: '2px solid #111522',
                            }}
                          />
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 14, fontWeight: 900 }}>{activeDelivery.driver.name}</span>
                            <span
                              style={{
                                padding: '2px 7px',
                                borderRadius: 999,
                                background: 'rgba(16, 185, 129, 0.16)',
                                border: '1px solid rgba(16, 185, 129, 0.45)',
                                color: '#34D399',
                                fontSize: 10,
                                fontWeight: 900,
                              }}
                            >
                              ● ON VIBELOOP NETWORK
                            </span>
                          </div>
                          <div style={{ fontSize: 11.5, color: '#FACC15', fontWeight: 800 }}>
                            ★ {activeDelivery.driver.rating} · {activeDelivery.driver.trips} deliveries
                          </div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>{activeDelivery.driver.vehicle}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          data-vl-call-driver-btn="true"
                          onClick={() => {
                            if (driverCommPanel === 'call' && netCallState !== 'idle') {
                              stopDriverInternetCall();
                              setDriverCommPanel('none');
                            } else {
                              startDriverInternetCall(activeDelivery);
                            }
                          }}
                          style={{
                            padding: '9px 14px',
                            borderRadius: 9,
                            border: driverCommPanel === 'call' ? '1.5px solid #34D399' : 'none',
                            background: '#059669',
                            color: '#FFFFFF',
                            fontSize: 12,
                            fontWeight: 900,
                            cursor: 'pointer',
                            boxShadow: '0 6px 16px rgba(5, 150, 105, 0.35)',
                          }}
                        >
                          {driverCommPanel === 'call' && netCallState !== 'idle'
                            ? '🟢 In Network Call'
                            : '📞 Call Driver'}
                        </button>
                        <button
                          type="button"
                          data-vl-sms-driver-btn="true"
                          onClick={() => {
                            if (driverCommPanel === 'call') stopDriverInternetCall();
                            setDriverCommPanel((p) => (p === 'sms' ? 'none' : 'sms'));
                            if (driverSmsThread.length === 0) {
                              setDriverSmsThread([
                                {
                                  id: 'sms-welcome',
                                  direction: 'inbound_sms',
                                  from: `${activeDelivery.driver?.name || 'Marcus Johnson'} (SMS +12402607898)`,
                                  text: `Hi! This is ${activeDelivery.driver?.name || 'Marcus Johnson'}, your VibeLoop Express courier for #${activeDelivery.orderId}. Text me your gate code or drop-off notes via SMS anytime!`,
                                  status: 'SMS Active',
                                  createdAt: new Date().toISOString(),
                                },
                              ]);
                            }
                          }}
                          style={{
                            padding: '9px 14px',
                            borderRadius: 9,
                            border: driverCommPanel === 'sms' ? '1.5px solid #38BDF8' : '1px solid #303850',
                            background: driverCommPanel === 'sms' ? 'rgba(56, 189, 248, 0.18)' : '#181D2D',
                            color: '#FAFAFA',
                            fontSize: 12,
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          💬 Message (SMS)
                        </button>
                      </div>
                    </div>

                    {/* 1. VIBELOOP NETWORK INTERNET VOICE CALL CONSOLE (100% Internet Call Only — WebRTC / VoIP) */}
                    {driverCommPanel === 'call' && (
                      <div
                        data-vl-driver-internet-call-panel="true"
                        style={{
                          padding: 14,
                          borderRadius: 12,
                          background: 'linear-gradient(145deg, #071F18 0%, #0D1627 100%)',
                          border: '1.5px solid #10B981',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              style={{
                                padding: '3px 9px',
                                borderRadius: 999,
                                background: '#10B981',
                                color: '#04130C',
                                fontSize: 10.5,
                                fontWeight: 900,
                              }}
                            >
                              🌐 VIBELOOP NETWORK · INTERNET CALL ONLY
                            </span>
                            <span style={{ fontSize: 12, fontWeight: 800, color: '#A7F3D0' }}>
                              @{activeDelivery.driver.name.toLowerCase().split(' ')[0]}_courier ↔ @you
                            </span>
                          </div>
                          <span style={{ fontSize: 12.5, fontWeight: 900, color: '#34D399', fontVariantNumeric: 'tabular-nums' }}>
                            {netCallState === 'connecting'
                              ? 'Connecting VoIP…'
                              : `● ${String(Math.floor(netCallSeconds / 60)).padStart(2, '0')}:${String(
                                  netCallSeconds % 60
                                ).padStart(2, '0')} · Opus 48kHz`}
                          </span>
                        </div>

                        {/* Live Voice Level Waveform & Driver Spoken Transcript */}
                        <div
                          style={{
                            padding: '10px 12px',
                            borderRadius: 10,
                            background: 'rgba(15, 23, 42, 0.78)',
                            border: '1px solid rgba(52, 211, 153, 0.28)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                            <span style={{ fontSize: 11, fontWeight: 800, color: '#34D399' }}>
                              🎙️ Live Internet Audio Stream ({netCallMicMuted ? 'Mic Muted' : 'Mic Active'})
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                              {[0.5, 0.9, 1.2, 0.7, 1.1, 0.8, 0.6].map((mult, idx) => (
                                <span
                                  key={idx}
                                  style={{
                                    width: 3,
                                    height: Math.max(4, Math.min(18, Math.round((netCallMicMuted ? 4 : netCallMicLevel * 0.22) * mult))),
                                    borderRadius: 2,
                                    background: '#34D399',
                                    display: 'inline-block',
                                    transition: 'height 0.2s ease',
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                          <div style={{ fontSize: 12.5, color: '#ECFDF5', lineHeight: 1.45, fontWeight: 600 }}>
                            🗣️ <strong>{activeDelivery.driver.name}:</strong> “{netCallTranscript}”
                          </div>
                        </div>

                        {/* Quick Interactive Internet Voice Prompts */}
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {[
                            {
                              ask: 'Where is my package?',
                              reply: `I am right on your street heading to ${activeDelivery.address} in my ${activeDelivery.driver.vehicle}. I have order #${activeDelivery.orderId} ready for handoff!`,
                            },
                            {
                              ask: 'Leave at front door',
                              reply: `Copy that! I will place your #${activeDelivery.orderId} studio package safely at the front door of ${activeDelivery.address} and confirm delivery on VibeLoop.`,
                            },
                            {
                              ask: "I'm outside waiting",
                              reply: `Awesome! Look for the ${activeDelivery.driver.vehicle} pulling up to ${activeDelivery.address} right now.`,
                            },
                          ].map((prompt) => (
                            <button
                              key={prompt.ask}
                              type="button"
                              onClick={() => speakDriverVoiceOverInternet(prompt.reply)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: 999,
                                border: '1px solid rgba(52, 211, 153, 0.4)',
                                background: 'rgba(6, 55, 36, 0.65)',
                                color: '#A7F3D0',
                                fontSize: 11,
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              🗣️ Say: “{prompt.ask}”
                            </button>
                          ))}
                        </div>

                        {/* Internet Call Controls */}
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                          <button
                            type="button"
                            onClick={() => {
                              const next = !netCallMicMuted;
                              setNetCallMicMuted(next);
                              if (netCallStreamRef.current) {
                                netCallStreamRef.current.getAudioTracks().forEach((t) => {
                                  t.enabled = !next;
                                });
                              }
                            }}
                            style={{
                              padding: '7px 12px',
                              borderRadius: 8,
                              border: '1px solid #303850',
                              background: netCallMicMuted ? '#7F1D1D' : '#181D2D',
                              color: '#FFFFFF',
                              fontSize: 11.5,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            {netCallMicMuted ? '🔇 Unmute Mic' : '🎙️ Mute Mic'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setNetCallSpeakerOn((s) => !s)}
                            style={{
                              padding: '7px 12px',
                              borderRadius: 8,
                              border: '1px solid #303850',
                              background: netCallSpeakerOn ? '#065F46' : '#181D2D',
                              color: '#FFFFFF',
                              fontSize: 11.5,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            {netCallSpeakerOn ? '🔊 Speaker On' : '🔈 Speaker Muted'}
                          </button>
                          {netCallRoomUrl && (
                            <Link
                              href={netCallRoomUrl}
                              target="_blank"
                              style={{
                                padding: '7px 12px',
                                borderRadius: 8,
                                border: '1px solid #38BDF8',
                                background: 'rgba(56, 189, 248, 0.14)',
                                color: '#38BDF8',
                                fontSize: 11.5,
                                fontWeight: 800,
                                textDecoration: 'none',
                              }}
                            >
                              📡 P2P Network Audio Room ↗
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              stopDriverInternetCall();
                              setDriverCommPanel('none');
                              onNotify('📕 Ended VibeLoop Network Internet Call.');
                            }}
                            style={{
                              marginLeft: 'auto',
                              padding: '7px 14px',
                              borderRadius: 8,
                              border: 'none',
                              background: '#EF4444',
                              color: '#FFFFFF',
                              fontSize: 11.5,
                              fontWeight: 900,
                              cursor: 'pointer',
                            }}
                          >
                            📕 End Internet Call
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 2. COURIER SMS TEXT MESSAGING CONSOLE */}
                    {driverCommPanel === 'sms' && (
                      <div
                        data-vl-driver-sms-panel="true"
                        style={{
                          padding: 14,
                          borderRadius: 12,
                          background: '#0D1322',
                          border: '1.5px solid #38BDF8',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              style={{
                                padding: '3px 9px',
                                borderRadius: 999,
                                background: '#38BDF8',
                                color: '#0F172A',
                                fontSize: 10.5,
                                fontWeight: 900,
                              }}
                            >
                              💬 SMS TEXT GATEWAY
                            </span>
                            <span style={{ fontSize: 12, fontWeight: 800, color: '#E2E8F0' }}>
                              Driver SMS: {activeDelivery.driver.name}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>SMS Number:</span>
                            <input
                              value={driverSmsPhone}
                              onChange={(e) => setDriverSmsPhone(e.target.value)}
                              style={{
                                width: 124,
                                padding: '4px 8px',
                                borderRadius: 6,
                                border: '1px solid #303850',
                                background: '#151C2E',
                                color: '#38BDF8',
                                fontSize: 11.5,
                                fontWeight: 800,
                              }}
                            />
                          </div>
                        </div>

                        {/* SMS Message Thread */}
                        <div
                          style={{
                            maxHeight: 170,
                            overflowY: 'auto',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            padding: '8px 10px',
                            borderRadius: 10,
                            background: '#090D18',
                            border: '1px solid #1E293B',
                          }}
                        >
                          {driverSmsThread.map((msg) => {
                            const isOut = msg.direction === 'outbound_sms';
                            return (
                              <div
                                key={msg.id}
                                style={{
                                  alignSelf: isOut ? 'flex-end' : 'flex-start',
                                  maxWidth: '86%',
                                  padding: '8px 12px',
                                  borderRadius: 11,
                                  background: isOut ? '#0078D4' : '#1E293B',
                                  color: '#FFFFFF',
                                  fontSize: 12.5,
                                  lineHeight: 1.4,
                                }}
                              >
                                <div style={{ fontWeight: 600 }}>{msg.text}</div>
                                <div style={{ fontSize: 10, color: isOut ? '#BAE6FD' : '#94A3B8', marginTop: 3, fontWeight: 700 }}>
                                  {isOut ? `✓ ${msg.status}` : `📱 ${msg.from}`}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Quick 1-Click SMS Templates */}
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {[
                            'Gate code is #4821 — please leave at front door',
                            "I'm outside waiting at the main entrance",
                            'Please call me on VibeLoop Network when you arrive',
                            'Thank you! Package received in great shape',
                          ].map((tpl) => (
                            <button
                              key={tpl}
                              type="button"
                              onClick={() => handleSendDriverSms(undefined, tpl)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 999,
                                border: '1px solid #2A3655',
                                background: '#161E31',
                                color: '#BAE6FD',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              + “{tpl}”
                            </button>
                          ))}
                        </div>

                        {/* SMS Input & Send Button */}
                        <form onSubmit={(e) => handleSendDriverSms(e)} style={{ display: 'flex', gap: 8 }}>
                          <input
                            value={driverSmsInput}
                            onChange={(e) => setDriverSmsInput(e.target.value)}
                            placeholder={`Type SMS message to ${activeDelivery.driver.name} (${driverSmsPhone})…`}
                            style={{
                              flex: 1,
                              padding: '10px 12px',
                              borderRadius: 9,
                              border: '1px solid #303850',
                              background: '#151C2E',
                              color: '#FFFFFF',
                              fontSize: 12.5,
                            }}
                          />
                          <button
                            type="submit"
                            disabled={sendingDriverSms}
                            style={{
                              padding: '10px 16px',
                              borderRadius: 9,
                              border: 'none',
                              background: '#0078D4',
                              color: '#FFFFFF',
                              fontSize: 12.5,
                              fontWeight: 900,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {sendingDriverSms ? 'Sending SMS…' : '📨 Send SMS'}
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10 }}>
                  {activeDelivery.step < 5 && (
                    <button
                      type="button"
                      data-vl-fast-forward-delivery="true"
                      onClick={() => {
                        setActiveDelivery((prev) =>
                          prev
                            ? {
                                ...prev,
                                step: 5,
                                routePct: 100,
                                etaLabel: 'DELIVERED',
                                statusText: '🎉 Delivered! Enjoy your new studio gear',
                                driver: prev.driver || {
                                  name: 'Marcus Johnson',
                                  rating: '4.9',
                                  trips: '1,247',
                                  vehicle: '🚗 Silver Toyota Camry • MJ-4821',
                                  avatar: '👨🏾',
                                },
                              }
                            : null
                        );
                        setOrders((ordList) =>
                          ordList.map((o) =>
                            o.id === activeDelivery.orderId
                              ? { ...o, deliveryStep: 5, status: '🎉 Delivered to Door' }
                              : o
                          )
                        );
                        onNotify('🎉 Package delivered to your door!');
                      }}
                      style={{
                        flex: 1,
                        padding: '12px 16px',
                        borderRadius: 10,
                        border: '1px solid #34D399',
                        background: 'rgba(16, 185, 129, 0.16)',
                        color: '#34D399',
                        fontSize: 13,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      ✓ Confirm Instant Delivery Arrival
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDelivery(null);
                      setMarketSubView('orders');
                    }}
                    style={{
                      flex: 1,
                      padding: '12px 16px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#0078D4',
                      color: '#FFFFFF',
                      fontSize: 13,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    Back to VL Market Orders
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 6. eBay Live Auction & Max Auto-Bid Modal */}
        {bidModalProduct && (() => {
          const auc = getAuctionStateForItem(bidModalProduct);
          const minNextBid = auc.currentBid + 5;
          return (
            <div
              onClick={() => setBidModalProduct(null)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(10, 14, 24, 0.82)',
                backdropFilter: 'blur(6px)',
                zIndex: 9998,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: 'min(500px, 95vw)',
                  borderRadius: 20,
                  background: '#141928',
                  border: '1.5px solid #F59E0B',
                  color: '#FAFAFA',
                  padding: '24px 26px',
                  boxShadow: '0 24px 72px rgba(0,0,0,0.85)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 900, color: '#FCD34D', letterSpacing: 0.5 }}>
                      🔨 VIBELOOP LIVE AUCTION · ENDS IN {hrs}H {mins}M {secs}S
                    </div>
                    <h3 style={{ margin: '3px 0 0', fontSize: 19, fontWeight: 900 }}>
                      {bidModalProduct.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBidModalProduct(null)}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      border: '1px solid #303850',
                      background: '#1C2236',
                      color: '#FAFAFA',
                      cursor: 'pointer',
                      fontWeight: 800,
                    }}
                  >
                    ✕
                  </button>
                </div>

                <div
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    background: '#111522',
                    border: '1px solid #262E45',
                    marginBottom: 14,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 10,
                    textAlign: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>Current High Bid</div>
                    <div style={{ fontSize: 20, fontWeight: 900, color: '#FCD34D' }}>${auc.currentBid.toFixed(2)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>Total Bids</div>
                    <div style={{ fontSize: 18, fontWeight: 900, color: '#38BDF8' }}>{auc.bidsCount} bids</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>Buy It Now Price</div>
                    <div style={{ fontSize: 18, fontWeight: 900, color: '#34D399' }}>${bidModalProduct.priceUsd.toFixed(2)}</div>
                  </div>
                </div>

                {/* Quick Bid Increment Pills */}
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>
                  1. QUICK BID INCREMENTS (MINIMUM ${minNextBid.toFixed(2)})
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
                  {[minNextBid, minNextBid + 10, minNextBid + 25].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setBidInputAmount(String(amt))}
                      style={{
                        padding: '9px 10px',
                        borderRadius: 9,
                        border: Number(bidInputAmount) === amt ? '1.5px solid #F59E0B' : '1px solid #2E364F',
                        background: Number(bidInputAmount) === amt ? 'rgba(245, 158, 11, 0.2)' : '#101420',
                        color: '#FCD34D',
                        fontSize: 12.5,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      Bid ${amt}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>YOUR BID AMOUNT (USD) *</label>
                    <input
                      type="number"
                      min={minNextBid}
                      value={bidInputAmount}
                      onChange={(e) => setBidInputAmount(e.target.value)}
                      style={ckInputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>MAX AUTO-BID PROXY (OPTIONAL)</label>
                    <input
                      type="number"
                      min={minNextBid}
                      value={maxAutoBidAmount}
                      onChange={(e) => setMaxAutoBidAmount(e.target.value)}
                      style={ckInputStyle}
                    />
                  </div>
                </div>

                {/* Live Bid History */}
                <div
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    background: '#0F1320',
                    border: '1px solid #232A3E',
                    marginBottom: 14,
                    maxHeight: 110,
                    overflowY: 'auto',
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#94A3B8', marginBottom: 6 }}>
                    RECENT LIVE BID HISTORY (HIGH BIDDER: {auc.highBidder})
                  </div>
                  {auc.history.map((h, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#CBD5E1', padding: '2px 0' }}>
                      <span>{h.bidder}</span>
                      <strong style={{ color: i === 0 ? '#34D399' : '#94A3B8' }}>${h.amount.toFixed(2)} · {h.time}</strong>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => {
                      const bidVal = Number(bidInputAmount || 0);
                      if (!Number.isFinite(bidVal) || bidVal < minNextBid) {
                        onNotify(`⚠️ Minimum bid is $${minNextBid.toFixed(2)}.`);
                        return;
                      }
                      setAuctionStateById((prev) => ({
                        ...prev,
                        [bidModalProduct.id]: {
                          currentBid: bidVal,
                          bidsCount: auc.bidsCount + 1,
                          highBidder: '@you (High Bidder ✓)',
                          history: [
                            { bidder: '@you (High Bidder ✓)', amount: bidVal, time: 'Just now' },
                            ...auc.history,
                          ],
                        },
                      }));
                      if (!watchlistIds.includes(bidModalProduct.id)) {
                        setWatchlistIds((prev) => [bidModalProduct.id, ...prev]);
                      }
                      onNotify(`🔨 You are the High Bidder at $${bidVal.toFixed(2)} on "${bidModalProduct.title.slice(0, 32)}…"!`);
                    }}
                    style={{
                      padding: '13px 16px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#F59E0B',
                      color: '#0F172A',
                      fontSize: 13.5,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    🔨 Confirm Bid (${Number(bidInputAmount || minNextBid).toFixed(2)})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBuyNow(bidModalProduct, 1)}
                    style={{
                      padding: '13px 14px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#10B981',
                      color: '#041E13',
                      fontSize: 12.5,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    ⚡ Buy It Now (${bidModalProduct.priceUsd.toFixed(2)})
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* 7. eBay Make Best Offer / Instant AI & Seller Counter-Offer Modal */}
        {offerModalProduct && (() => {
          const askUsd = getEffectivePriceForCondition(offerModalProduct);
          return (
            <div
              onClick={() => setOfferModalProduct(null)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(10, 14, 24, 0.82)',
                backdropFilter: 'blur(6px)',
                zIndex: 9998,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: 'min(500px, 95vw)',
                  borderRadius: 20,
                  background: '#141928',
                  border: '1.5px solid #38BDF8',
                  color: '#FAFAFA',
                  padding: '24px 26px',
                  boxShadow: '0 24px 72px rgba(0,0,0,0.85)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 900, color: '#38BDF8', letterSpacing: 0.5 }}>
                      🤝 MAKE AN OFFER · INSTANT SELLER NEGOTIATION DESK
                    </div>
                    <h3 style={{ margin: '3px 0 0', fontSize: 19, fontWeight: 900 }}>
                      {offerModalProduct.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOfferModalProduct(null)}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      border: '1px solid #303850',
                      background: '#1C2236',
                      color: '#FAFAFA',
                      cursor: 'pointer',
                      fontWeight: 800,
                    }}
                  >
                    ✕
                  </button>
                </div>

                <div style={{ fontSize: 13, color: '#CBD5E1', marginBottom: 12 }}>
                  Listed Price: <strong style={{ color: '#34D399' }}>${askUsd.toFixed(2)}</strong> ({offerModalProduct.retailer} · SPHERA-BAZAAR Verified)
                </div>

                {/* Quick Offer Percentage Pills */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
                  {[
                    { label: '15% Off', val: Math.round(askUsd * 0.85) },
                    { label: '10% Off', val: Math.round(askUsd * 0.9) },
                    { label: '5% Off', val: Math.round(askUsd * 0.95) },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setOfferInputAmount(String(p.val));
                        setOfferDecision(null);
                      }}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 9,
                        border: Number(offerInputAmount) === p.val ? '1.5px solid #38BDF8' : '1px solid #2E364F',
                        background: Number(offerInputAmount) === p.val ? 'rgba(56, 189, 248, 0.2)' : '#101420',
                        color: '#7DD3FC',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ${p.val} ({p.label})
                    </button>
                  ))}
                </div>

                <div style={{ marginBottom: 10 }}>
                  <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>YOUR OFFER PRICE (USD) *</label>
                  <input
                    type="number"
                    min={5}
                    value={offerInputAmount}
                    onChange={(e) => {
                      setOfferInputAmount(e.target.value);
                      setOfferDecision(null);
                    }}
                    style={ckInputStyle}
                  />
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>NOTE TO SELLER (OPTIONAL)</label>
                  <input
                    value={offerMessage}
                    onChange={(e) => setOfferMessage(e.target.value)}
                    placeholder="e.g. Ready to pay immediately via VibeLoop Checkout..."
                    style={ckInputStyle}
                  />
                </div>

                {offerDecision && (
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      marginBottom: 14,
                      background:
                        offerDecision.status === 'accepted'
                          ? 'rgba(16, 185, 129, 0.16)'
                          : offerDecision.status === 'countered'
                          ? 'rgba(245, 158, 11, 0.16)'
                          : 'rgba(244, 63, 94, 0.16)',
                      border:
                        offerDecision.status === 'accepted'
                          ? '1px solid #10B981'
                          : offerDecision.status === 'countered'
                          ? '1px solid #F59E0B'
                          : '1px solid #F43F5E',
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 900, marginBottom: 4 }}>
                      {offerDecision.status === 'accepted'
                        ? `🎉 Offer Accepted at $${offerDecision.offeredUsd.toFixed(2)}!`
                        : offerDecision.status === 'countered'
                        ? `🤝 Seller Counter-Offer: $${offerDecision.counterUsd?.toFixed(2)}`
                        : '⚠️ Offer Below Price-Guard Minimum'}
                    </div>
                    <div style={{ fontSize: 12, color: '#E2E8F0', marginBottom: 10 }}>{offerDecision.note}</div>
                    {(offerDecision.status === 'accepted' || offerDecision.status === 'countered') && (
                      <button
                        type="button"
                        onClick={() => {
                          const agreedPrice =
                            offerDecision.status === 'accepted'
                              ? offerDecision.offeredUsd
                              : offerDecision.counterUsd || askUsd;
                          handleBuyNow(offerModalProduct, 1, agreedPrice, 'Accepted Best Offer');
                        }}
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: 9,
                          border: 'none',
                          background: '#10B981',
                          color: '#041E13',
                          fontSize: 12.5,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        ⚡ Checkout Now at Agreed Offer Price ($
                        {(offerDecision.status === 'accepted'
                          ? offerDecision.offeredUsd
                          : offerDecision.counterUsd || askUsd
                        ).toFixed(2)}
                        ) →
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const off = Number(offerInputAmount || 0);
                    if (!Number.isFinite(off) || off <= 0) {
                      onNotify('Please enter a valid offer amount.');
                      return;
                    }
                    const ratio = off / askUsd;
                    if (ratio >= 0.85) {
                      setOfferDecision({
                        status: 'accepted',
                        offeredUsd: off,
                        note: `${offerModalProduct.retailer} Seller Desk auto-accepted your $${off.toFixed(2)} offer! Lock in your deal now.`,
                      });
                      onNotify(`🎉 Seller accepted your $${off.toFixed(2)} Best Offer!`);
                    } else if (ratio >= 0.68) {
                      const counter = Math.round(askUsd * 0.86 * 100) / 100;
                      setOfferDecision({
                        status: 'countered',
                        offeredUsd: off,
                        counterUsd: counter,
                        note: `Seller countered at $${counter.toFixed(2)} (14% off listed price) including same-day courier dispatch.`,
                      });
                      onNotify(`🤝 Seller sent a counter-offer of $${counter.toFixed(2)}!`);
                    } else {
                      const counter = Math.round(askUsd * 0.88 * 100) / 100;
                      setOfferDecision({
                        status: 'countered',
                        offeredUsd: off,
                        counterUsd: counter,
                        note: `Your offer was below the Price Guard threshold, but the seller countered with their lowest floor price of $${counter.toFixed(2)}.`,
                      });
                    }
                  }}
                  style={{
                    width: '100%',
                    padding: '13px 16px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#0078D4',
                    color: '#FFFFFF',
                    fontSize: 13.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  📨 Submit Best Offer to Seller →
                </button>
              </div>
            </div>
          );
        })()}

        {/* Local Area Discovery Modal (Department Stores, Global Roots, VitalRoot, Restaurants) */}
        {localModalOpen && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setLocalModalOpen(false);
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9998,
              background: 'rgba(3, 6, 15, 0.82)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: 780,
                maxHeight: '86vh',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 16,
                background: '#0F1524',
                border: '1px solid #2D3B5E',
                boxShadow: '0 24px 70px rgba(0,0,0,0.65)',
                color: '#F1F5F9',
              }}
            >
              <div
                style={{
                  padding: '15px 20px',
                  borderBottom: '1px solid #1E293B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 16.5, fontWeight: 900 }}>
                    📍 Local Stores &amp; Pickup Hubs in {activeGlobalCountry.flag} {activeGlobalCountry.name}
                  </div>
                  <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                    {localModalPlaceMeta?.label ? `Area: ${localModalPlaceMeta.label} · ` : ''}
                    Search any city or postal code worldwide across Restaurants, Global Roots, VitalRoot &amp; Dept Stores
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLocalModalOpen(false)}
                  style={{
                    background: '#1E293B',
                    color: '#CBD5E1',
                    border: '1px solid #334155',
                    borderRadius: 8,
                    padding: '6px 12px',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ padding: '12px 20px', borderBottom: '1px solid #1E293B', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      { id: 'department_store', label: '🏬 Dept Stores & Pickup' },
                      { id: 'global_roots', label: '🌍 Global Roots Markets' },
                      { id: 'vitalroot', label: '🌿 VitalRoot Wellness' },
                      { id: 'restaurant', label: '🍽️ Restaurants & Eat' },
                    ] as const
                  ).map((vt) => {
                    const active = localModalVertical === vt.id;
                    return (
                      <button
                        key={vt.id}
                        type="button"
                        onClick={() => loadLocalPlaces(vt.id, localModalLocation)}
                        style={{
                          padding: '5px 11px',
                          borderRadius: 999,
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                          border: active ? '1px solid #34D399' : '1px solid #26324B',
                          background: active ? 'rgba(52,211,153,0.16)' : '#131B2E',
                          color: active ? '#6EE7B7' : '#CBD5E1',
                        }}
                      >
                        {vt.label}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    value={localModalLocation}
                    onChange={(e) => setLocalModalLocation(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') loadLocalPlaces(localModalVertical, localModalLocation);
                    }}
                    placeholder={`Enter city or postal code (e.g. ${(activeGlobalCountry.cities?.[0]?.q || activeGlobalCountry.primaryCity || 'Accra, Paris, Tokyo')})…`}
                    style={{
                      flex: 1,
                      minWidth: 210,
                      padding: '9px 12px',
                      borderRadius: 9,
                      background: '#090D18',
                      border: '1px solid #2D3B5E',
                      color: '#F8FAFC',
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => loadLocalPlaces(localModalVertical, localModalLocation)}
                    style={{
                      padding: '9px 15px',
                      borderRadius: 9,
                      border: 'none',
                      background: '#10B981',
                      color: '#042F2E',
                      fontSize: 12.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Find Local
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof navigator !== 'undefined' && navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(
                          (pos) => loadLocalPlaces(localModalVertical, '', { lat: pos.coords.latitude, lng: pos.coords.longitude }),
                          () => loadLocalPlaces(localModalVertical, '')
                        );
                      }
                    }}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 9,
                      border: '1px solid #2D3B5E',
                      background: '#131B2E',
                      color: '#7DD3FC',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    🎯 Use GPS
                  </button>
                </div>

                {activeGlobalCountry.cities && activeGlobalCountry.cities.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>Quick Cities:</span>
                    {activeGlobalCountry.cities.map((c) => (
                      <button
                        key={c.q}
                        type="button"
                        onClick={() => {
                          setLocalModalLocation(c.q);
                          loadLocalPlaces(localModalVertical, c.q);
                        }}
                        style={{
                          padding: '3px 9px',
                          borderRadius: 999,
                          border: '1px solid #26324B',
                          background: '#131B2E',
                          color: '#CBD5E1',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ padding: '14px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 9, flex: 1 }}>
                {localModalBusy ? (
                  <div style={{ padding: 28, textAlign: 'center', color: '#94A3B8', fontSize: 13 }}>
                    🔍 Scanning nearby venues &amp; regional Bazaar hubs in {activeGlobalCountry.name}…
                  </div>
                ) : localModalPlaces.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: '#94A3B8', fontSize: 13 }}>
                    No matching venues returned — try a major city or clear the search input.
                  </div>
                ) : (
                  localModalPlaces.slice(0, 20).map((pl: any) => (
                    <div
                      key={pl.id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 11,
                        background: '#131B2E',
                        border: '1px solid #232E47',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 210 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 13.5, color: '#F8FAFC' }}>{pl.name}</strong>
                          {pl.isFlagship && (
                            <span style={{ background: '#6e0d3a', color: '#fff', fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 999 }}>
                              ★ REGIONAL HUB
                            </span>
                          )}
                          {pl.distanceText && (
                            <span style={{ background: 'rgba(56,189,248,0.16)', color: '#7DD3FC', fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 999 }}>
                              📍 {pl.distanceText}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 3 }}>
                          {pl.categoryLabel ? `${pl.categoryLabel} · ` : ''}📍 {pl.address}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${pl.name} ${pl.address}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '6px 11px',
                            borderRadius: 8,
                            border: '1px solid #334155',
                            background: '#0F172A',
                            color: '#E2E8F0',
                            fontSize: 11.5,
                            fontWeight: 700,
                            textDecoration: 'none',
                          }}
                        >
                          🗺️ Directions
                        </a>
                        {localModalVertical === 'department_store' && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLocalStoreByCountry((prev) => ({
                                ...prev,
                                [activeGlobalCountry.code]: { name: pl.name, address: pl.address },
                              }));
                              onNotify(`🏪 Active store set: ${pl.name}`);
                              setLocalModalOpen(false);
                            }}
                            style={{
                              padding: '6px 12px',
                              borderRadius: 8,
                              border: 'none',
                              background: '#10B981',
                              color: '#042F2E',
                              fontSize: 11.5,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            Set Store
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Global Country & Language Selector Modal */}
        {globalModalOpen && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setGlobalModalOpen(false);
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              background: 'rgba(3, 6, 15, 0.82)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: 880,
                maxHeight: '88vh',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 16,
                background: '#0F1524',
                border: '1px solid #2D3B5E',
                boxShadow: '0 24px 70px rgba(0,0,0,0.65)',
                color: '#F1F5F9',
              }}
            >
              <div
                style={{
                  padding: '16px 20px',
                  borderBottom: '1px solid #1E293B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 17, fontWeight: 900 }}>
                    🌐 {gt('selectSite', 'Select Global Site, Country & Language')}
                  </div>
                  <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                    {GLOBAL_COUNTRIES.length} countries • {GLOBAL_LANGUAGES.length} major languages • Local currencies & regional products
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGlobalModalOpen(false)}
                  style={{
                    background: '#1E293B',
                    color: '#CBD5E1',
                    border: '1px solid #334155',
                    borderRadius: 8,
                    padding: '6px 12px',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ padding: '14px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <input
                  id="globalSearch"
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search country, city hub, currency, or language..."
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: '#090D18',
                    border: '1px solid #2D3B5E',
                    color: '#F8FAFC',
                    fontSize: 13.5,
                    outline: 'none',
                  }}
                />

                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', marginBottom: 8 }}>
                    Languages ({GLOBAL_LANGUAGES.length})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {GLOBAL_LANGUAGES.filter((l) => {
                      const q = globalSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        l.name.toLowerCase().includes(q) ||
                        l.nativeName.toLowerCase().includes(q) ||
                        l.code.toLowerCase().includes(q)
                      );
                    }).map((l) => {
                      const active = l.code === globalLang;
                      return (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => applyVlGlobalLocale(globalCountry, l.code)}
                          style={{
                            padding: '5px 11px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            border: active ? '1px solid #38BDF8' : '1px solid #26324B',
                            background: active ? 'rgba(56,189,248,0.18)' : '#131B2E',
                            color: active ? '#7DD3FC' : '#E2E8F0',
                          }}
                        >
                          {l.nativeName} <span style={{ opacity: 0.7, fontSize: 11 }}>({l.code})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase' }}>
                      Countries & Regional Stores ({GLOBAL_COUNTRIES.length})
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      <button
                        type="button"
                        onClick={() => setGlobalModalContinent('ALL')}
                        style={{
                          padding: '4px 9px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                          border: globalModalContinent === 'ALL' ? '1px solid #A78BFA' : '1px solid #26324B',
                          background: globalModalContinent === 'ALL' ? 'rgba(167,139,250,0.18)' : '#131B2E',
                          color: globalModalContinent === 'ALL' ? '#DDD6FE' : '#94A3B8',
                        }}
                      >
                        All Continents
                      </button>
                      {GLOBAL_REGIONS.map((reg) => {
                        const active = globalModalContinent === reg.code;
                        const regIcon = reg.code === 'NA' ? '🇺🇸' : reg.code === 'EU' ? '🇪🇺' : reg.code === 'AF' ? '🌍' : reg.code === 'ME' ? '🕌' : reg.code === 'APAC' ? '🌏' : '🌎';
                        return (
                          <button
                            key={reg.code}
                            type="button"
                            onClick={() => setGlobalModalContinent(reg.code)}
                            style={{
                              padding: '4px 9px',
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: active ? '1px solid #A78BFA' : '1px solid #26324B',
                              background: active ? 'rgba(167,139,250,0.18)' : '#131B2E',
                              color: active ? '#DDD6FE' : '#94A3B8',
                            }}
                          >
                            {regIcon} {reg.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))',
                      gap: 8,
                    }}
                  >
                    {GLOBAL_COUNTRIES.filter((c) => {
                      if (globalModalContinent !== 'ALL' && c.region !== globalModalContinent) return false;
                      const q = globalSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        c.name.toLowerCase().includes(q) ||
                        c.nativeName.toLowerCase().includes(q) ||
                        c.code.toLowerCase().includes(q) ||
                        c.currency.toLowerCase().includes(q) ||
                        c.hub.toLowerCase().includes(q)
                      );
                    }).map((c) => {
                      const selected = c.code === globalCountry;
                      return (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => {
                            applyVlGlobalLocale(c.code, c.defaultLang);
                            setGlobalModalOpen(false);
                          }}
                          style={{
                            textAlign: 'left',
                            padding: '10px 12px',
                            borderRadius: 10,
                            cursor: 'pointer',
                            border: selected ? '1.5px solid #34D399' : '1px solid #232E47',
                            background: selected ? 'rgba(52,211,153,0.12)' : '#131B2E',
                            color: '#F1F5F9',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 3,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 800, fontSize: 13 }}>
                            <span>{c.flag} {c.name}</span>
                            <span style={{ fontSize: 10.5, color: '#34D399' }}>{c.currency}</span>
                          </div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>
                            {c.nativeName} · {c.hub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 8. Amazon Side-by-Side Product Comparison Matrix Modal (2–4 Items) */}
        {compareModalOpen && (
          <div
            onClick={() => setCompareModalOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(10, 14, 24, 0.85)',
              backdropFilter: 'blur(6px)',
              zIndex: 9998,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: 'min(960px, 96vw)',
                maxHeight: '90vh',
                overflowY: 'auto',
                borderRadius: 20,
                background: '#141928',
                border: '1.5px solid #38BDF8',
                color: '#FAFAFA',
                padding: '24px 26px',
                boxShadow: '0 24px 72px rgba(0,0,0,0.85)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#38BDF8', letterSpacing: 0.5 }}>
                    ⇄ AMAZON-STYLE SIDE-BY-SIDE STUDIO GEAR COMPARISON
                  </div>
                  <h3 style={{ margin: '3px 0 0', fontSize: 20, fontWeight: 900 }}>
                    Comparing {compareIds.length} Selected Products
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setCompareIds([]);
                      setCompareModalOpen(false);
                    }}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      border: '1px solid #303850',
                      background: '#1C2236',
                      color: '#FDA4AF',
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Clear All
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareModalOpen(false)}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      border: '1px solid #303850',
                      background: '#1C2236',
                      color: '#FAFAFA',
                      cursor: 'pointer',
                      fontWeight: 800,
                    }}
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${Math.max(1, compareIds.length)}, minmax(200px, 1fr))`,
                  gap: 14,
                }}
              >
                {compareIds.map((cid) => {
                  const item = combinedPool.find((x) => x.id === cid);
                  if (!item) return null;
                  const auc = getAuctionStateForItem(item);
                  return (
                    <div
                      key={item.id}
                      style={{
                        padding: 16,
                        borderRadius: 14,
                        background: '#111522',
                        border: '1px solid #262E45',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div>
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          style={{
                            width: '100%',
                            height: 130,
                            objectFit: String(item.imageUrl || '').includes('cdn.shopify.com') ? 'contain' : 'cover',
                            padding: String(item.imageUrl || '').includes('cdn.shopify.com') ? 8 : 0,
                            boxSizing: 'border-box',
                            background: String(item.imageUrl || '').includes('cdn.shopify.com') ? '#FFFFFF' : '#0F172A',
                            borderRadius: 10,
                            marginBottom: 10,
                          }}
                        />
                        <div style={{ fontSize: 11, fontWeight: 900, color: '#38BDF8' }}>{item.retailer} · {item.brand}</div>
                        <div style={{ fontSize: 14, fontWeight: 800, margin: '4px 0 8px', lineHeight: 1.35 }}>{item.title}</div>
                        <div style={{ fontSize: 18, fontWeight: 900, color: '#34D399', marginBottom: 8 }}>
                          {gFmt(item.priceUsd)}{' '}
                          <span style={{ fontSize: 11.5, color: '#FCD34D' }}>(Bid: {gFmt(auc.currentBid)})</span>
                        </div>
                        <div style={{ fontSize: 12, color: '#CBD5E1', borderTop: '1px solid #232A3E', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 5 }}>
                          <div><strong>Rating:</strong> <span style={{ color: '#FACC15' }}>{item.rating}</span> ({item.reviewsCount})</div>
                          <div><strong>Open Box Price:</strong> {gFmt(item.priceUsd * 0.82)}</div>
                          <div><strong>Refurbished Price:</strong> {gFmt(item.priceUsd * 0.72)}</div>
                          <div><strong>Courier Dispatch:</strong> 20–30 min VL Express</div>
                          <div><strong>Protection:</strong> 30-Day Money-Back Guarantee</div>
                          <div><strong>Specs:</strong> {item.specs}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          addItemToCart(item, 1);
                          setCompareModalOpen(false);
                          setCartDrawerOpen(true);
                        }}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: 9,
                          border: 'none',
                          background: '#10B981',
                          color: '#041E13',
                          fontSize: 12.5,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        + Add to Cart
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 9. Self-Service Return / Instant Refund & QR Return Label Modal */}
        {returnModalOrder && (
          <div
            onClick={() => setReturnModalOrder(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(10, 14, 24, 0.85)',
              backdropFilter: 'blur(6px)',
              zIndex: 9998,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: 'min(520px, 95vw)',
                borderRadius: 20,
                background: '#141928',
                border: '1.5px solid #F59E0B',
                color: '#FAFAFA',
                padding: '24px 26px',
                boxShadow: '0 24px 72px rgba(0,0,0,0.85)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#FCD34D', letterSpacing: 0.5 }}>
                    ↩️ SELF-SERVICE RETURN · VIBELOOP A-TO-Z &amp; MONEY-BACK GUARANTEE
                  </div>
                  <h3 style={{ margin: '3px 0 0', fontSize: 19, fontWeight: 900 }}>
                    Return or Replace Order #{returnModalOrder.id}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReturnModalOrder(null)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    border: '1px solid #303850',
                    background: '#1C2236',
                    color: '#FAFAFA',
                    cursor: 'pointer',
                    fontWeight: 800,
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ fontSize: 13, color: '#CBD5E1', marginBottom: 12 }}>
                Item: <strong>{returnModalOrder.title}</strong> · Paid: <strong style={{ color: '#34D399' }}>${returnModalOrder.totalUsd.toFixed(2)}</strong>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>1. REASON FOR RETURN / EXCHANGE</label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  style={ckInputStyle}
                >
                  <option value="Changed my mind / Ordered by mistake">Changed my mind / Ordered by mistake</option>
                  <option value="Found a better price (Price Guard match)">Found a better price (Price Guard match)</option>
                  <option value="Item arrived damaged or defective">Item arrived damaged or defective</option>
                  <option value="Missing accessory or cable in box">Missing accessory or cable in box</option>
                </select>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', display: 'block', marginBottom: 6 }}>
                  2. PREFERRED RESOLUTION
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {[
                    { id: 'instant_refund', label: '💳 Original Payment Refund' },
                    { id: 'replacement', label: '🔄 Same-Day Replacement' },
                    { id: 'vl_coins_bonus', label: '⚡ VL Coins (+5% Bonus)' },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setReturnResolution(r.id as any)}
                      style={{
                        padding: '9px 8px',
                        borderRadius: 9,
                        border: returnResolution === r.id ? '1.5px solid #34D399' : '1px solid #2E364F',
                        background: returnResolution === r.id ? 'rgba(16, 185, 129, 0.18)' : '#101420',
                        color: returnResolution === r.id ? '#34D399' : '#CBD5E1',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Prepaid QR Code & Courier Pickup Pass */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: '#111522',
                  border: '1px solid #262E45',
                  marginBottom: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 10,
                    background: '#FFFFFF',
                    color: '#0F172A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 900,
                    fontSize: 11,
                    textAlign: 'center',
                    flexShrink: 0,
                    border: '3px solid #10B981',
                  }}
                >
                  QR RMA<br />#{returnModalOrder.id.slice(-4)}
                </div>
                <div style={{ fontSize: 12, color: '#CBD5E1', lineHeight: 1.45 }}>
                  <strong style={{ color: '#34D399' }}>✓ No-Box, No-Printer QR Return Label Ready</strong>
                  <div>Show this QR code to any VL Express Courier or drop-off hub (3 OAK RUN RD, Laurel MD 20724) for instant refund settlement.</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const rmaId = `RMA-${returnModalOrder.id.slice(-4)}-${Math.floor(100 + Math.random() * 899)}`;
                  const resLabel =
                    returnResolution === 'instant_refund'
                      ? `Instant Refund ($${returnModalOrder.totalUsd.toFixed(2)})`
                      : returnResolution === 'replacement'
                      ? 'Same-Day Courier Replacement Dispatched'
                      : 'VL Coins Credit (+5% Bonus)';
                  setReturnSubmittedByOrder((prev) => ({
                    ...prev,
                    [returnModalOrder.id]: {
                      rmaId,
                      reason: returnReason,
                      resolution: resLabel,
                      createdAt: 'Just now',
                    },
                  }));
                  setReturnModalOrder(null);
                  onNotify(`↩️ Return #${rmaId} approved! Prepaid QR Label & ${resLabel} activated.`);
                }}
                style={{
                  width: '100%',
                  padding: '13px 16px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#10B981',
                  color: '#041E13',
                  fontSize: 13.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                ✓ Approve Return &amp; Generate Prepaid QR Label →
              </button>
            </div>
          </div>
        )}

        {/* 10. Printable Tax Invoice & Receipt Modal */}
        {invoiceModalOrder && (
          <div
            onClick={() => setInvoiceModalOrder(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(10, 14, 24, 0.85)',
              backdropFilter: 'blur(6px)',
              zIndex: 9998,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: 'min(520px, 95vw)',
                borderRadius: 20,
                background: '#FFFFFF',
                color: '#0F172A',
                padding: '26px 28px',
                boxShadow: '0 24px 72px rgba(0,0,0,0.85)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0F172A', paddingBottom: 12, marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#059669' }}>
                    VIBELOOP MARKET · SPHERA-BAZAAR LLC OFFICIAL TAX INVOICE
                  </div>
                  <h3 style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 900 }}>
                    Invoice #{invoiceModalOrder.id}
                  </h3>
                  <div style={{ fontSize: 11.5, color: '#475569' }}>
                    Fulfillment Hub: 3 OAK RUN RD, Laurel, Anne Arundel, MD 20724 · EIN Verified
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInvoiceModalOrder(null)}
                  style={{
                    background: '#F1F5F9',
                    border: '1px solid #CBD5E1',
                    borderRadius: 8,
                    padding: '4px 10px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ fontSize: 12.5, color: '#334155', marginBottom: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <strong>Ship To:</strong><br />
                  {invoiceModalOrder.address}
                </div>
                <div>
                  <strong>Retailer / Merchant:</strong> {invoiceModalOrder.retailer}<br />
                  <strong>Order Date:</strong> {invoiceModalOrder.date}<br />
                  <strong>Status:</strong> {invoiceModalOrder.status}
                </div>
              </div>

              <div style={{ borderTop: '1px solid #E2E8F0', borderBottom: '1px solid #E2E8F0', padding: '10px 0', marginBottom: 14 }}>
                {invoiceModalOrder.items.map((it: any) => (
                  <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}>
                    <span>{it.title} ×{it.qty}</span>
                    <strong>${(it.priceUsd * it.qty).toFixed(2)}</strong>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 900, color: '#065F46', marginBottom: 16 }}>
                <span>Total Paid (Incl. Tax &amp; VLEF Protection)</span>
                <span>${invoiceModalOrder.totalUsd.toFixed(2)} USD</span>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') window.print();
                  }}
                  style={{
                    flex: 1,
                    padding: '11px 16px',
                    borderRadius: 9,
                    border: 'none',
                    background: '#063724',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  🖨️ Print / Save PDF Tax Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceModalOrder(null)}
                  style={{
                    padding: '11px 16px',
                    borderRadius: 9,
                    border: '1px solid #CBD5E1',
                    background: '#F8FAFC',
                    color: '#0F172A',
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. EXPLORE / DISCOVERY HUB
  if (view === 'explore') {
    const categories = [
      'All',
      'Tech & AI',
      'Business',
      'Design & UX',
      'Culinary',
      'Music & Audio',
      'Filmmaking',
      'Sports',
      'Comedy',
      'Daily Life',
      'Education',
    ];

    const CURATED_EXPLORE_CLIPS = [
      {
        id: 'exp-tech-1',
        category: 'Tech & AI',
        creatorUsername: 'dr_kwame_ai',
        likesCount: 1420,
        hue1: 185,
        hue2: 235,
        videoUrl: 'https://assets.mixkit.co/videos/308/308-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=640&q=80',
        caption: 'Building a real-time Noctis AI voice agent in 60 seconds #tech #ai #coding #cloud',
      },
      {
        id: 'exp-tech-2',
        category: 'Tech & AI',
        creatorUsername: 'david_cloudops',
        likesCount: 980,
        hue1: 198,
        hue2: 158,
        videoUrl: 'https://assets.mixkit.co/videos/1222/1222-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=640&q=80',
        caption: 'Zero-trust edge deployment pipeline with instant failover #tech #ai #devops #security',
      },
      {
        id: 'exp-biz-1',
        category: 'Business',
        creatorUsername: 'elena_finlab',
        likesCount: 1640,
        hue1: 215,
        hue2: 265,
        videoUrl: 'https://assets.mixkit.co/videos/41576/41576-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=640&q=80',
        caption: 'How we structured our Series A pitch deck in 3 slides #business #founder #startup #finance',
      },
      {
        id: 'exp-biz-2',
        category: 'Business',
        creatorUsername: 'kasiedu',
        likesCount: 2190,
        hue1: 162,
        hue2: 222,
        videoUrl: 'https://assets.mixkit.co/videos/39878/39878-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=640&q=80',
        caption: 'Scaling cross-border creator commerce across 55 wholesale suppliers #business #strategy #leadership',
      },
      {
        id: 'exp-des-1',
        category: 'Design & UX',
        creatorUsername: 'studio_nora',
        likesCount: 1530,
        hue1: 204,
        hue2: 274,
        videoUrl: 'https://assets.mixkit.co/videos/34487/34487-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=640&q=80',
        caption: 'Spatial typography & thumb-zone ergonomics for modern mobile interfaces #design #ux #ui',
      },
      {
        id: 'exp-des-2',
        category: 'Design & UX',
        creatorUsername: 'zara_architect',
        likesCount: 1120,
        hue1: 315,
        hue2: 215,
        videoUrl: 'https://assets.mixkit.co/videos/510/510-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=640&q=80',
        caption: 'Why calm dark-mode palettes boost creator session retention by 40% #design #ux #product',
      },
      {
        id: 'exp-cul-1',
        category: 'Culinary',
        creatorUsername: 'chef_kenji',
        likesCount: 2840,
        hue1: 18,
        hue2: 342,
        videoUrl: 'https://assets.mixkit.co/videos/42466/42466-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=640&q=80',
        caption: 'Crispy 45-second chili garlic noodles & high-heat wok mastery #culinary #food #cooking #chef',
      },
      {
        id: 'exp-cul-2',
        category: 'Culinary',
        creatorUsername: 'chef_kenji',
        likesCount: 1920,
        hue1: 24,
        hue2: 350,
        videoUrl: 'https://assets.mixkit.co/videos/4752/4752-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=640&q=80',
        caption: '3 knife cuts every home chef should master before dinner tonight #culinary #kitchen #recipe',
      },
      {
        id: 'exp-mus-1',
        category: 'Music & Audio',
        creatorUsername: 'marcus_sound',
        likesCount: 1750,
        hue1: 282,
        hue2: 208,
        videoUrl: 'https://assets.mixkit.co/videos/4344/4344-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=640&q=80',
        caption: 'Vocal EQ & compression chain for crystal-clear podcast broadcasts #music #audio #podcast #studio',
      },
      {
        id: 'exp-mus-2',
        category: 'Music & Audio',
        creatorUsername: 'marcus_sound',
        likesCount: 1340,
        hue1: 265,
        hue2: 195,
        videoUrl: 'https://assets.mixkit.co/videos/40031/40031-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=640&q=80',
        caption: 'Live spatial synth layering inside our 60fps acoustic room #music #audio #beats #producer',
      },
      {
        id: 'exp-film-1',
        category: 'Filmmaking',
        creatorUsername: 'maya_motion',
        likesCount: 2310,
        hue1: 258,
        hue2: 192,
        videoUrl: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=640&q=80',
        caption: 'Sintel — Anamorphic lens flares & 3-point key lighting cinema trailer #filmmaking #cinematic #camera',
      },
      {
        id: 'exp-spo-1',
        category: 'Sports',
        creatorUsername: 'alex_builds',
        likesCount: 1490,
        hue1: 145,
        hue2: 210,
        videoUrl: 'https://assets.mixkit.co/videos/43548/43548-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1517649763962-0c623266013b?auto=format&fit=crop&w=640&q=80',
        caption: 'Explosive court crossover & 60fps basketball footwork breakdown #sports #fitness #training #athlete',
      },
      {
        id: 'exp-spo-2',
        category: 'Sports',
        creatorUsername: 'alex_builds',
        likesCount: 1180,
        hue1: 130,
        hue2: 195,
        videoUrl: 'https://assets.mixkit.co/videos/44472/44472-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=640&q=80',
        caption: 'Match-day sideline camera rig for live 4K stadium coverage #sports #stadium #live',
      },
      {
        id: 'exp-com-1',
        category: 'Comedy',
        creatorUsername: 'alex_builds',
        likesCount: 3120,
        hue1: 38,
        hue2: 330,
        videoUrl: 'https://media.w3.org/2010/05/bunny/trailer.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=640&q=80',
        caption: 'Big Buck Bunny — When the director says "one more quick take" in the studio 😂 #comedy #humor #creatorlife #funny',
      },
      {
        id: 'exp-com-2',
        category: 'Comedy',
        creatorUsername: 'studio_nora',
        likesCount: 2450,
        hue1: 45,
        hue2: 315,
        videoUrl: 'https://assets.mixkit.co/videos/40031/40031-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=640&q=80',
        caption: 'Client feedback vs. the actual design spec — 45-second studio dance sketch #comedy #sketch #funny',
      },
      {
        id: 'exp-day-1',
        category: 'Daily Life',
        creatorUsername: 'maya_motion',
        likesCount: 1620,
        hue1: 175,
        hue2: 240,
        videoUrl: 'https://assets.mixkit.co/videos/44472/44472-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=640&q=80',
        caption: 'Morning coffee, sunrise coastal walk & studio desk reset before going live #dailylife #lifestyle #routine #vlog',
      },
      {
        id: 'exp-edu-1',
        category: 'Education',
        creatorUsername: 'dr_kwame_ai',
        likesCount: 2740,
        hue1: 210,
        hue2: 165,
        videoUrl: 'https://assets.mixkit.co/videos/34487/34487-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=640&q=80',
        caption: '60-second visual proof of Fourier Transforms & audio frequencies #education #microlearning #stem #learn',
      },
      {
        id: 'exp-edu-2',
        category: 'Education',
        creatorUsername: 'studio_nora',
        likesCount: 1890,
        hue1: 225,
        hue2: 180,
        videoUrl: 'https://assets.mixkit.co/videos/41576/41576-720.mp4',
        coverUrl: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=640&q=80',
        caption: 'How to retain 90% of any technical book using 3-bullet Takeaway Cards #education #study #microlearning',
      },
    ];

    const CATEGORY_KEYWORDS: Record<string, RegExp> = {
      'Tech & AI': /\b(tech|ai|code|coding|cloud|cyber|devops|software|data|robot|noctis)\b/i,
      Business: /\b(business|founder|startup|pitch|finance|market|series|enterprise|venture|strategy)\b/i,
      'Design & UX': /\b(design|ux|ui|thumb|mobile|navigation|interface|typography|figma|bokeh)\b/i,
      Culinary: /\b(culinary|food|cook|noodle|chili|garlic|chef|kitchen|recipe|wok|meal)\b/i,
      'Music & Audio': /\b(music|audio|sound|podcast|vocal|eq|acoustic|synth|beat|mic)\b/i,
      Filmmaking: /\b(filmmaking|cinematic|lighting|camera|clip|edit|b-roll|anamorphic|city|film)\b/i,
      Sports: /\b(sport|fitness|sprint|track|workout|training|athlete|paddleboard|run|stadium)\b/i,
      Comedy: /\b(comedy|funny|humor|laugh|sketch|joke)\b/i,
      'Daily Life': /\b(lifestyle|daily|family|walk|sunflower|nature|sunny|relax|trail|ocean|slowliving|travel|routine|vlog)\b/i,
      Education: /\b(education|microlearning|learn|lesson|study|tutorial|course|stem|guide)\b/i,
    };

    const classifyExploreVideo = (v: any): string[] => {
      const matched: string[] = [];
      if (v.category && typeof v.category === 'string') {
        matched.push(v.category);
      }
      const hay = `${v.caption || ''} ${(v.hashtags || []).join(' ')} ${v.creatorUsername || ''}`;
      for (const [catName, regex] of Object.entries(CATEGORY_KEYWORDS)) {
        if (regex.test(hay) && !matched.includes(catName)) {
          matched.push(catName);
        }
      }
      if (matched.length === 0) {
        matched.push('Daily Life');
      }
      return matched;
    };

    // Merge real feed videos (preserving their original play index) + curated category clips
    const mergedExplorePool = [
      ...videos.map((v, idx) => ({
        ...v,
        _feedIndex: idx,
        _categories: classifyExploreVideo(v),
      })),
      ...CURATED_EXPLORE_CLIPS.map((c, idx) => ({
        ...c,
        _feedIndex: idx % Math.max(1, videos.length),
        _categories: [c.category],
      })),
    ];

    const filteredExploreVideos =
      exploreCategory === 'All'
        ? mergedExplorePool
        : mergedExplorePool.filter((v) => v._categories.includes(exploreCategory));

    return (
      <div data-vl-explore="true" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div
          className="vl-no-scrollbar"
          style={{
            display: 'flex',
            gap: 8,
            overflowX: 'auto',
            paddingBottom: 4,
            alignItems: 'center',
          }}
        >
          {categories.map((cat) => {
            const active = exploreCategory === cat;
            const count =
              cat === 'All'
                ? mergedExplorePool.length
                : mergedExplorePool.filter((v) => v._categories.includes(cat)).length;
            return (
              <button
                key={cat}
                type="button"
                data-vl-explore-cat={cat}
                onClick={() => setExploreCategory(cat)}
                style={{
                  padding: '8px 15px',
                  borderRadius: 999,
                  border: active ? '1px solid #FAFAFA' : '1px solid #2B3248',
                  background: active ? '#FAFAFA' : '#181D2D',
                  color: active ? '#10131D' : '#E2E8F0',
                  fontSize: 12.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>{cat}</span>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 800,
                    opacity: active ? 0.75 : 0.6,
                  }}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 12.5,
            color: '#94A3B8',
            padding: '0 4px',
          }}
        >
          <span>
            Showing <strong style={{ color: '#F8FAFC' }}>{filteredExploreVideos.length}</strong>{' '}
            {exploreCategory === 'All' ? 'curated discovery clips across all topics' : `${exploreCategory} clips`}
          </span>
          {exploreCategory !== 'All' && (
            <button
              type="button"
              onClick={() => setExploreCategory('All')}
              style={{
                background: 'none',
                border: 'none',
                color: '#38BDF8',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Reset to All ({mergedExplorePool.length}) →
            </button>
          )}
        </div>

        {/* Contextual 3-Card Platform Spotlight Strip on Explore (Spreads Bazaar, Bazaar Eat & Music/Books by Topic!) */}
        {universalAdPool.length > 0 && (() => {
          const exploreContext =
            exploreCategory === 'Culinary'
              ? 'food culinary chef restaurant kitchen organic jollof'
              : exploreCategory === 'Music & Audio'
                ? 'music audio concert podcast audiobook'
                : exploreCategory === 'Business' || exploreCategory === 'Education'
                  ? 'business book wealth mindset education podcast'
                  : exploreCategory === 'Tech & AI'
                    ? 'tech ai scifi gadget wireless keyboard'
                    : exploreCategory === 'Design & UX'
                      ? 'design fashion style luxury home'
                      : exploreCategory;
          const exploreSpotlights = pickBalancedContextualAdTrio({
            pool: universalAdPool,
            contextText: exploreContext,
            stepOffset: exploreAdStep * 3,
          });
          if (exploreSpotlights.length === 0) return null;
          return (
            <div
              data-vl-explore-spotlight-strip="true"
              style={{
                padding: '11px 13px',
                borderRadius: 15,
                background: 'rgba(15, 22, 38, 0.92)',
                border: '1px solid rgba(52, 211, 153, 0.32)',
                display: 'flex',
                flexDirection: 'column',
                gap: 9,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 900, color: '#6EE7B7', letterSpacing: '0.03em' }}>
                  ✨ FEATURED FOR {exploreCategory.toUpperCase()} · BAZAAR · BAZAAR EAT · MUSIC &amp; BOOKS
                </span>
                <button
                  type="button"
                  onClick={() => setExploreAdStep((s) => s + 1)}
                  style={{
                    padding: '3px 10px',
                    borderRadius: 999,
                    border: '1px solid #2E3A59',
                    background: '#192136',
                    color: '#CBD5E1',
                    fontSize: 10.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ↻ Next 3
                </button>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                  gap: 10,
                }}
              >
                {exploreSpotlights.map((item) => {
                  const lp = item.linkedProduct;
                  const pillar = resolveAdPillar(lp);
                  const badge = resolveAdPillarBadge(lp);
                  const priceLabel = formatAdPriceLabel(lp);
                  const ctaLabel = formatAdCtaLabel(lp);
                  return (
                    <div
                      key={`exp-spot-${item.id}`}
                      onClick={() => openHubProductInMarket(lp)}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 12,
                        background: '#0B101E',
                        border:
                          pillar === 'bazaar_eat'
                            ? '1px solid rgba(249, 115, 22, 0.45)'
                            : pillar === 'music_books'
                              ? '1px solid rgba(192, 132, 252, 0.45)'
                              : '1px solid rgba(52, 211, 153, 0.38)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        cursor: 'pointer',
                      }}
                    >
                      {item.videoUrl ? (
                        <video
                          src={item.videoUrl}
                          poster={item.coverUrl || lp.imageUrl || undefined}
                          autoPlay
                          loop
                          muted
                          playsInline
                          preload="metadata"
                          onCanPlay={(e) => {
                            e.currentTarget.muted = true;
                            e.currentTarget.play().catch(() => {});
                          }}
                          style={{
                            width: 86,
                            height: 52,
                            borderRadius: 9,
                            objectFit: 'cover',
                            background: '#050814',
                            border: '1px solid rgba(52, 211, 153, 0.45)',
                            flexShrink: 0,
                            display: 'block',
                          }}
                        />
                      ) : null}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 9.5, fontWeight: 900, color: '#94A3B8' }}>{badge}</div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            color: '#F8FAFC',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {lp.title}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 }}>
                          <span style={{ fontSize: 11.5, fontWeight: 900, color: '#34D399' }}>{priceLabel}</span>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 999,
                              background:
                                pillar === 'bazaar_eat'
                                  ? '#EA580C'
                                  : pillar === 'music_books'
                                    ? '#9333EA'
                                    : '#10B981',
                              color: pillar === 'bazaar' ? '#022C22' : '#FFFFFF',
                              fontSize: 10,
                              fontWeight: 900,
                            }}
                          >
                            {ctaLabel}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))',
            gap: 16,
          }}
        >
          {filteredExploreVideos.map((v, eIdx) => (
            <div
              key={v.id}
              data-vl-explore-card={v.id}
              data-vl-explore-card-cat={v._categories[0]}
              onClick={() => {
                onPlayVideoIndex(v._feedIndex ?? 0);
                onSelectView('for_you');
                scrollWorkspaceTop();
              }}
              style={{
                height: 304,
                borderRadius: 16,
                overflow: 'hidden',
                position: 'relative',
                background: `linear-gradient(145deg, hsl(${v.hue1 || 210}, 68%, 22%), hsl(${v.hue2 || 265}, 70%, 14%))`,
                border: '1px solid #2B3248',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              {v.videoUrl ? (
                <video
                  src={v.videoUrl}
                  poster={v.coverUrl || undefined}
                  autoPlay={eIdx < 3}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                  onMouseLeave={(e) => {
                    if (eIdx >= 3) {
                      e.currentTarget.pause();
                      e.currentTarget.currentTime = 0;
                    }
                  }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                />
              ) : v.coverUrl ? (
                <img
                  src={v.coverUrl}
                  alt={v.caption}
                  loading="lazy"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                />
              ) : null}
              <div style={{ position: 'relative', zIndex: 2, padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    padding: '3px 9px 3px 4px',
                    borderRadius: 999,
                    background: 'rgba(15, 23, 42, 0.88)',
                    color: '#38BDF8',
                    fontSize: 11,
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  {v.creatorAvatarUrl ? (
                    <img
                      src={v.creatorAvatarUrl}
                      alt={v.creatorUsername}
                      style={{ width: 20, height: 20, borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : null}
                  @{v.creatorUsername}
                </span>
                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: 999,
                    background: 'rgba(15, 23, 42, 0.82)',
                    color: '#E2E8F0',
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  ♥ {v.likesCount || 18}
                </span>
              </div>

              <div
                style={{
                  position: 'relative',
                  zIndex: 2,
                  padding: 12,
                  background: 'linear-gradient(to top, rgba(9, 12, 20, 0.95), transparent)',
                }}
              >
                <div
                  style={{
                    display: 'inline-block',
                    padding: '2px 8px',
                    borderRadius: 6,
                    background: 'rgba(16, 185, 129, 0.22)',
                    border: '1px solid rgba(52, 211, 153, 0.4)',
                    color: '#6EE7B7',
                    fontSize: 10,
                    fontWeight: 800,
                    marginBottom: 6,
                  }}
                >
                  {exploreCategory === 'All' ? v._categories[0] : exploreCategory}
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: '#FAFAFA',
                    lineHeight: 1.35,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {v.caption}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. FOLLOWING & FRIENDS / CREATOR NETWORK 3×3 SPOTLIGHT GRID
  if (view === 'following' || view === 'friends') {
    return (
      <div
        data-vl-network={view}
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div
          style={{
            padding: '14px 18px',
            borderRadius: 16,
            background: '#181D2D',
            border: '1px solid #2A3147',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 900, color: '#38BDF8', letterSpacing: 0.4 }}>
              VIBELOOP · CREATOR NETWORK &amp; PEERS
            </div>
            <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 900 }}>
              {view === 'following' ? 'Following · Featured Creator Channels' : 'Friends & ConnectLn Network'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSelectView('for_you')}
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              border: '1px solid #0078D4',
              background: 'rgba(0, 120, 212, 0.18)',
              color: '#38BDF8',
              fontSize: 12,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ▶ Watch Full-Screen Stage
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))',
            gap: 14,
          }}
        >
          {CURATED_NETWORK_CREATORS.map((c, idx) => {
            const isMp4Clip = (u?: string | null) =>
              Boolean(u && !/(?:youtube(?:-nocookie)?\.com|youtu\.be|vimeo\.com)/i.test(String(u)));
            const mp4CreatorIdx = videos.findIndex((v) => v.creatorUsername === c.username && isMp4Clip(v.videoUrl));
            const matchingVideoIdx =
              mp4CreatorIdx >= 0 ? mp4CreatorIdx : videos.findIndex((v) => v.creatorUsername === c.username);
            const fallbackMp4 = videos.filter((v) => isMp4Clip(v?.videoUrl));
            const sampleVideo =
              mp4CreatorIdx >= 0
                ? videos[mp4CreatorIdx]
                : fallbackMp4.length > 0
                  ? fallbackMp4[idx % fallbackMp4.length]
                  : matchingVideoIdx >= 0
                    ? videos[matchingVideoIdx]
                    : videos[idx % Math.max(1, videos.length)];
            const isFollowed = Boolean(followedMap[c.username]);

            return (
              <div
                key={c.userId}
                style={{
                  height: 300,
                  borderRadius: 18,
                  overflow: 'hidden',
                  position: 'relative',
                  background: `linear-gradient(160deg, hsl(${c.hue1}, 65%, 24%) 0%, hsl(${c.hue2}, 70%, 12%) 100%)`,
                  border: '1px solid #2D354D',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  padding: 16,
                  boxSizing: 'border-box',
                  boxShadow: '0 14px 32px rgba(0, 0, 0, 0.42)',
                }}
              >
                {sampleVideo?.videoUrl && (
                  <video
                    src={sampleVideo.videoUrl}
                    poster={sampleVideo.coverUrl || undefined}
                    autoPlay={idx < 2}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                    onMouseLeave={(e) => {
                      if (idx >= 2) {
                        e.currentTarget.pause();
                        e.currentTarget.currentTime = 0;
                      }
                    }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: 0.84,
                    }}
                  />
                )}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(10, 14, 24, 0.94) 18%, rgba(10, 14, 24, 0.14) 100%)',
                  }}
                />

                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: 6,
                  }}
                >
                  <div
                    onClick={() => {
                      if (matchingVideoIdx >= 0) {
                        onPlayVideoIndex(matchingVideoIdx);
                        onSelectView('for_you');
                        scrollWorkspaceTop();
                      }
                    }}
                    style={{
                      width: 66,
                      height: 66,
                      borderRadius: 33,
                      background: '#111522',
                      border: `3px solid ${c.avatarColor}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                      fontWeight: 900,
                      color: '#FFFFFF',
                      cursor: 'pointer',
                      overflow: 'hidden',
                      boxShadow: '0 6px 18px rgba(0,0,0,0.55)',
                    }}
                  >
                    {c.avatarUrl ? (
                      <img
                        src={c.avatarUrl}
                        alt={c.displayName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      c.displayName[0]
                    )}
                  </div>

                  <div style={{ fontWeight: 900, fontSize: 15, color: '#FAFAFA' }}>{c.displayName}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#94A3B8' }}>
                    <span>@{c.username}</span>
                    {c.verified && (
                      <span
                        style={{
                          width: 15,
                          height: 15,
                          borderRadius: 8,
                          background: '#0078D4',
                          color: '#FFFFFF',
                          fontSize: 10,
                          fontWeight: 900,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        ✓
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: '#5EEAD4', fontWeight: 700 }}>{c.roleTag}</div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !isFollowed;
                      setFollowedMap((prev) => ({ ...prev, [c.username]: next }));
                      onNotify(next ? `✓ Connected with @${c.username}` : `Unfollowed @${c.username}`);
                    }}
                    style={{
                      marginTop: 6,
                      width: '100%',
                      padding: '9px 14px',
                      borderRadius: 10,
                      border: isFollowed ? '1px solid #38BDF8' : 'none',
                      background: isFollowed
                        ? 'rgba(0, 120, 212, 0.22)'
                        : 'linear-gradient(90deg, #0078D4, #4F46E5)',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: 13,
                      cursor: 'pointer',
                    }}
                  >
                    {isFollowed ? 'Following ✓' : 'Follow'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 4. VL SERIES (Episodic Micro-Series & Masterclasses Hub — Live Cinema Stage + Video Cards + Publish Episode Modal)
  if (view === 'series') {
    const filteredSeries = seriesCatalog
      .filter((s) => {
        if (seriesSetting !== 'All Settings' && s.setting !== seriesSetting) return false;
        if (seriesGenre !== 'All Topics' && s.genre !== seriesGenre) return false;
        if (seriesWindow !== 'all' && s.releaseWindow !== seriesWindow) return false;
        return true;
      })
      .sort((a, b) => {
        if (seriesRankTab === 'Rankings') return b.viewsNumeric - a.viewsNumeric;
        if (seriesRankTab === 'Latest') return a.releasedDaysAgo - b.releasedDaysAgo;
        return 0;
      });

    const activeSeries =
      seriesCatalog.find((s) => s.id === activeSeriesId) ||
      filteredSeries[0] ||
      seriesCatalog[0];
    const activeEpisode =
      activeSeries.episodes[activeEpisodeIdx] ||
      activeSeries.episodes[0] || {
        epNumber: 1,
        title: `Ep 1 · ${activeSeries.title}`,
        durationLabel: '01:15',
        videoUrl: activeSeries.videoUrl,
        takeaway: activeSeries.synopsis,
      };

    return (
      <div
        data-vl-series="true"
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        {/* Top Filter & Publish Header */}
        <div
          style={{
            padding: '16px 20px',
            borderRadius: 18,
            background: '#181D2D',
            border: '1px solid #2A3147',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: '#38BDF8', letterSpacing: 0.4 }}>
                VIBELOOP ORIGINALS · EPISODIC MASTERCLASSES &amp; MICRO-SERIES
              </div>
              <h2 style={{ margin: '2px 0 0', fontSize: 20, fontWeight: 900 }}>VL Series</h2>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setNewEpSeriesId(activeSeries.id);
                  setShowPublishEpisodeModal(true);
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: 999,
                  border: 'none',
                  background: 'linear-gradient(90deg, #0078D4, #21C9B7)',
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                + Publish New Episode
              </button>
              <button
                type="button"
                onClick={onOpenCreate}
                style={{
                  padding: '8px 14px',
                  borderRadius: 999,
                  border: '1px solid #38BDF8',
                  background: '#111522',
                  color: '#38BDF8',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🎬 Creator Studio Upload
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(['All', 'Rankings', 'Latest'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSeriesRankTab(r)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 8,
                  border: seriesRankTab === r ? '1px solid #FAFAFA' : '1px solid #2E364F',
                  background: seriesRankTab === r ? '#FAFAFA' : '#111522',
                  color: seriesRankTab === r ? '#10131D' : '#CBD5E1',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {r}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['All Settings', 'Modern', 'Historical & Global', 'Sci-Fi & Future', 'Mystery & Noir'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSeriesSetting(st)}
                style={{
                  padding: '5px 11px',
                  borderRadius: 8,
                  border: seriesSetting === st ? '1px solid #0078D4' : '1px solid #2E364F',
                  background: seriesSetting === st ? 'rgba(0, 120, 212, 0.22)' : '#111522',
                  color: seriesSetting === st ? '#38BDF8' : '#94A3B8',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {st}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['All Topics', 'Business', 'Tech & AI', 'Culinary', 'Filmmaking', 'Documentary', 'Design & UX', 'Music & Audio'].map((gn) => (
              <button
                key={gn}
                type="button"
                onClick={() => setSeriesGenre(gn)}
                style={{
                  padding: '5px 11px',
                  borderRadius: 8,
                  border: seriesGenre === gn ? '1px solid #21C9B7' : '1px solid #2E364F',
                  background: seriesGenre === gn ? 'rgba(33, 201, 183, 0.18)' : '#111522',
                  color: seriesGenre === gn ? '#5EEAD4' : '#94A3B8',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {gn}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(
              [
                { id: 'all', label: 'All Releases' },
                { id: '7d', label: 'In 7 Days' },
                { id: '30d', label: 'In 30 Days' },
              ] as const
            ).map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setSeriesWindow(w.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 8,
                  border: seriesWindow === w.id ? '1px solid #818CF8' : '1px solid #2E364F',
                  background: seriesWindow === w.id ? 'rgba(129, 140, 248, 0.2)' : '#111522',
                  color: seriesWindow === w.id ? '#C7D2FE' : '#94A3B8',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        {/* LIVE WIDESCREEN VL SERIES CINEMA THEATER & MULTI-EPISODE PLAYLIST */}
        <div
          ref={seriesPlayerRef}
          style={{
            scrollMarginTop: 78,
            display: 'grid',
            gridTemplateColumns: '1.55fr 1fr',
            gap: 16,
            padding: 18,
            borderRadius: 20,
            background: 'linear-gradient(145deg, #131826 0%, #0B0F1A 100%)',
            border: '1.5px solid #2D3652',
            boxShadow: '0 22px 54px rgba(0, 0, 0, 0.55)',
          }}
        >
          {/* Left: Live Episode Video Screen */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              className="vl-series-video-stage"
              style={{
                height: 360,
                borderRadius: 16,
                overflow: 'hidden',
                position: 'relative',
                background: '#05070C',
                border: '1.5px solid #38BDF8',
              }}
            >
              <video
                key={`ser-play-${activeSeries.id}-ep-${activeEpisode.epNumber}-${activeEpisode.videoUrl}`}
                src={upgradeToFastStartUrl(activeEpisode.videoUrl)}
                poster={activeSeries.coverUrl}
                autoPlay
                muted={seriesPlayerMuted}
                controls
                loop
                playsInline
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  background: '#05070C',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: 12,
                  left: 12,
                  right: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  pointerEvents: 'none',
                }}
              >
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    background: 'rgba(15, 23, 42, 0.88)',
                    border: '1px solid #38BDF8',
                    color: '#38BDF8',
                    fontSize: 11,
                    fontWeight: 900,
                  }}
                >
                  🎞️ NOW PLAYING · {activeSeries.genre.toUpperCase()} · EPISODE {activeEpisode.epNumber}
                </span>
                <button
                  type="button"
                  onClick={() => setSeriesPlayerMuted((m) => !m)}
                  style={{
                    pointerEvents: 'auto',
                    padding: '4px 10px',
                    borderRadius: 6,
                    background: 'rgba(15, 23, 42, 0.88)',
                    border: '1px solid #21C9B7',
                    color: '#5EEAD4',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {seriesPlayerMuted ? '🔇 Unmute Audio' : '🔊 Audio On'}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 900, color: '#FFFFFF' }}>
                  {activeEpisode.title}
                </div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                  Series: <strong style={{ color: '#38BDF8' }}>{activeSeries.title}</strong> · Hosted by @{activeSeries.author} ({activeSeries.authorRole})
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const feedIdx = videos.findIndex((v) => v.creatorUsername === activeSeries.author);
                  onPlayVideoIndex(feedIdx >= 0 ? feedIdx : 0);
                  onSelectView('for_you');
                  onNotify(`▶ Switched to Full-Screen Stage with @${activeSeries.author}`);
                }}
                style={{
                  padding: '7px 13px',
                  borderRadius: 10,
                  border: '1px solid #38BDF8',
                  background: 'rgba(0, 120, 212, 0.2)',
                  color: '#38BDF8',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ⛶ Open on Full Stage →
              </button>
            </div>
          </div>

          {/* Right: Interactive Episode Playlist & Key Takeaway Card */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 900, color: '#5EEAD4' }}>
                  📺 SERIES EPISODES ({activeSeries.episodes.length} Featured · {activeSeries.episodesCount} Total)
                </span>
                <span style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
                  ▶ {activeSeries.viewsLabel}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 245, overflowY: 'auto' }}>
                {activeSeries.episodes.map((ep, eIdx) => {
                  const isCurrentEp = eIdx === activeEpisodeIdx;
                  return (
                    <button
                      key={ep.epNumber}
                      type="button"
                      onClick={() => {
                        setActiveEpisodeIdx(eIdx);
                        setSeriesPlayerMuted(false);
                        onNotify(`▶ Playing ${ep.title}`);
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 12,
                        border: isCurrentEp ? '1.5px solid #21C9B7' : '1px solid #2B3248',
                        background: isCurrentEp ? 'rgba(33, 201, 183, 0.16)' : '#161B2A',
                        color: '#FAFAFA',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 800, color: isCurrentEp ? '#5EEAD4' : '#F8FAFC' }}>
                          {isCurrentEp ? '● ' : '▶ '}
                          {ep.title}
                        </div>
                        <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 3 }}>
                          💡 {ep.takeaway}
                        </div>
                      </div>
                      <span
                        style={{
                          padding: '3px 7px',
                          borderRadius: 6,
                          background: '#0F1320',
                          color: '#38BDF8',
                          fontSize: 10.5,
                          fontWeight: 800,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {ep.durationLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Episode Executive Takeaway Box */}
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'rgba(0, 120, 212, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.4)',
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 900, color: '#38BDF8', marginBottom: 4 }}>
                ✦ NOCTIS AI EPISODE TAKEAWAY
              </div>
              <div style={{ fontSize: 12, color: '#E2E8F0', lineHeight: 1.4 }}>
                {activeEpisode.takeaway}
              </div>
            </div>
          </div>
        </div>

        {/* Series Cards Grid with Live Video Preview, Poster Cover, Creator Badge & Episode Selector */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
            gap: 14,
          }}
        >
          {filteredSeries.map((ser) => {
            const isSelectedSeries = ser.id === activeSeries.id;
            return (
              <div
                key={ser.id}
                onClick={() => {
                  setActiveSeriesId(ser.id);
                  setActiveEpisodeIdx(0);
                  setSeriesPlayerMuted(false);
                  scrollWorkspaceTop();
                  onNotify(`🎞️ Now playing "${ser.title}" in VL Series Cinema!`);
                }}
                style={{
                  borderRadius: 16,
                  overflow: 'hidden',
                  background: '#161B2A',
                  border: isSelectedSeries ? '2px solid #21C9B7' : '1px solid #2B3248',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.16s ease',
                  boxShadow: isSelectedSeries
                    ? '0 12px 30px rgba(33, 201, 183, 0.25)'
                    : '0 6px 18px rgba(0,0,0,0.35)',
                }}
              >
                <div
                  style={{
                    height: 264,
                    padding: 14,
                    background: `linear-gradient(155deg, hsl(${ser.hue1}, 72%, 26%) 0%, hsl(${ser.hue2}, 76%, 12%) 100%)`,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {/* Real HD Video + Cover Poster Background */}
                  <video
                    src={ser.videoUrl}
                    poster={ser.coverUrl}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                    onMouseLeave={(e) => {
                      e.currentTarget.pause();
                      e.currentTarget.currentTime = 0;
                    }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: 0.86,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg, rgba(10,14,24,0.18) 0%, rgba(10,14,24,0.88) 78%, rgba(10,14,24,0.96) 100%)',
                    }}
                  />

                  <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: 6,
                        background: 'rgba(15, 23, 42, 0.88)',
                        color: '#38BDF8',
                        fontSize: 10.5,
                        fontWeight: 900,
                      }}
                    >
                      {ser.genre}
                    </span>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: 6,
                        background: isSelectedSeries ? '#21C9B7' : 'rgba(33, 201, 183, 0.24)',
                        color: isSelectedSeries ? '#0A0E18' : '#5EEAD4',
                        fontSize: 10.5,
                        fontWeight: 900,
                      }}
                    >
                      {isSelectedSeries ? '● PLAYING' : `▶ ${ser.viewsLabel}`}
                    </span>
                  </div>

                  <div style={{ position: 'relative', zIndex: 2 }}>
                    <div style={{ fontSize: 11, color: '#5EEAD4', fontWeight: 800, marginBottom: 4 }}>
                      @{ser.author} · {ser.setting}
                    </div>
                    <div
                      style={{
                        fontSize: 16.5,
                        fontWeight: 900,
                        color: '#FFFFFF',
                        lineHeight: 1.25,
                        textShadow: '0 4px 14px rgba(0,0,0,0.85)',
                      }}
                    >
                      {ser.title}
                    </div>
                    <p style={{ margin: '6px 0 0', fontSize: 11.5, color: '#E2E8F0', lineHeight: 1.35 }}>
                      {ser.synopsis}
                    </p>
                  </div>
                </div>

                <div style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#121624' }}>
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8' }}>{ser.badge}</span>
                  <span style={{ fontSize: 11.5, fontWeight: 900, color: isSelectedSeries ? '#5EEAD4' : '#38BDF8' }}>
                    {isSelectedSeries ? 'Playing Above ✓' : 'Watch Episodes →'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Publish New Episode Modal */}
        {showPublishEpisodeModal && (
          <div
            onClick={() => setShowPublishEpisodeModal(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(5, 8, 16, 0.78)',
              backdropFilter: 'blur(8px)',
              zIndex: 95,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: 520,
                padding: 22,
                borderRadius: 18,
                background: '#161B2A',
                border: '1.5px solid #38BDF8',
                color: '#FAFAFA',
                boxShadow: '0 24px 60px rgba(0,0,0,0.75)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#5EEAD4' }}>
                    VIBELOOP ORIGINALS · EPISODE PUBLISHER
                  </div>
                  <h3 style={{ margin: '2px 0 0', fontSize: 18, fontWeight: 900 }}>
                    Publish New Episode to VL Series
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPublishEpisodeModal(false)}
                  style={{ background: 'none', border: 'none', color: '#94A3B8', fontSize: 16, cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 800, color: '#CBD5E1' }}>
                    Select Target Series
                  </label>
                  <select
                    value={newEpSeriesId}
                    onChange={(e) => setNewEpSeriesId(e.target.value)}
                    style={ckInputStyle}
                  >
                    {seriesCatalog.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.episodes.length} active episodes)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 800, color: '#CBD5E1' }}>
                    Episode Title
                  </label>
                  <input
                    value={newEpTitle}
                    onChange={(e) => setNewEpTitle(e.target.value)}
                    placeholder="e.g. Ep 4 · Live Multi-Vendor Checkout & Edge Telemetry"
                    style={ckInputStyle}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 800, color: '#CBD5E1' }}>
                    Noctis AI Key Takeaway Note
                  </label>
                  <input
                    value={newEpTakeaway}
                    onChange={(e) => setNewEpTakeaway(e.target.value)}
                    placeholder="e.g. Automate inventory sync across 55 wholesale suppliers in real time."
                    style={ckInputStyle}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 800, color: '#CBD5E1' }}>
                    Upload Episode Video File (.MP4 / .WebM) or Paste Video URL
                  </label>
                  <input
                    ref={seriesFileInputRef}
                    type="file"
                    accept="video/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setNewEpFileName(f.name);
                        setNewEpVideoUrl(URL.createObjectURL(f));
                        onNotify(`✓ Loaded video file "${f.name}" for VL Series episode!`);
                      }
                    }}
                  />
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => seriesFileInputRef.current?.click()}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 10,
                        border: '1px solid #21C9B7',
                        background: 'rgba(33, 201, 183, 0.16)',
                        color: '#5EEAD4',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ↑ Choose Video File
                    </button>
                    <input
                      value={newEpVideoUrl}
                      onChange={(e) => setNewEpVideoUrl(e.target.value)}
                      placeholder="or paste https://... .mp4 URL"
                      style={{ ...ckInputStyle, marginTop: 0 }}
                    />
                  </div>
                  {newEpFileName && (
                    <div style={{ fontSize: 11.5, color: '#5EEAD4', fontWeight: 700, marginTop: 4 }}>
                      ✓ Selected file: {newEpFileName}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                  <button
                    type="button"
                    onClick={() => setShowPublishEpisodeModal(false)}
                    style={{
                      padding: '9px 14px',
                      borderRadius: 10,
                      border: '1px solid #2E364F',
                      background: '#111522',
                      color: '#CBD5E1',
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetSer = seriesCatalog.find((s) => s.id === newEpSeriesId) || seriesCatalog[0];
                      const nextNum = targetSer.episodes.length + 1;
                      const finalTitle =
                        newEpTitle.trim() || `Ep ${nextNum} · Live Masterclass Session`;
                      const finalVideo =
                        newEpVideoUrl.trim() || targetSer.videoUrl;
                      const finalTakeaway =
                        newEpTakeaway.trim() ||
                        'Published live via VibeLoop Originals Episode Studio.';

                      setSeriesCatalog((prev) =>
                        prev.map((s) =>
                          s.id === targetSer.id
                            ? {
                                ...s,
                                episodesCount: s.episodesCount + 1,
                                badge: `Free · ${s.episodesCount + 1} Episodes`,
                                episodes: [
                                  ...s.episodes,
                                  {
                                    epNumber: nextNum,
                                    title: finalTitle.startsWith('Ep ')
                                      ? finalTitle
                                      : `Ep ${nextNum} · ${finalTitle}`,
                                    durationLabel: '01:20',
                                    videoUrl: finalVideo,
                                    takeaway: finalTakeaway,
                                  },
                                ],
                              }
                            : s
                        )
                      );
                      setActiveSeriesId(targetSer.id);
                      setActiveEpisodeIdx(nextNum - 1);
                      setSeriesPlayerMuted(false);
                      setNewEpTitle('');
                      setNewEpTakeaway('');
                      setNewEpVideoUrl('');
                      setNewEpFileName(null);
                      setShowPublishEpisodeModal(false);
                      onNotify(`🎬 Published "${finalTitle}" to "${targetSer.title}" — playing now!`);
                    }}
                    style={{
                      padding: '9px 16px',
                      borderRadius: 10,
                      border: 'none',
                      background: 'linear-gradient(90deg, #0078D4, #21C9B7)',
                      color: '#FFFFFF',
                      fontSize: 12.5,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    🚀 Publish &amp; Play Episode
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 5. LIVE BROADCAST DISCOVERY HUB (`live_hub`)
  const liveCategories = [
    'For You',
    'Following',
    'Tech & AI',
    'Business Briefings',
    'Podcasts Live',
    'Culinary',
    'Design Studio',
    'Music',
  ];

  const LIVE_HUB_CHANNELS: Array<{
    id: string;
    category: string;
    roomSlug: string;
    hostUsername: string;
    hostDisplayName: string;
    title: string;
    badge: string;
    viewersCount: number;
    videoUrl: string;
    studioClipMp4Url: string;
    coverUrl: string;
    subline: string;
  }> = [
    {
      id: 'lhub-foryou-1',
      category: 'For You',
      roomSlug: 'keynote-stage',
      hostUsername: 'maya_motion',
      hostDisplayName: 'Maya Lin · Cinema Director',
      title: 'CHARGE 4K Cyberpunk Action & Live Studio Sound Stage ⚡🤖',
      badge: 'LIVE STAGE · FULL STEREO HD',
      viewersCount: 1840,
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-cinema-09-charge.mp4',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-cinema-09-charge.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-cinema-posters/vid-cinema-09.jpg',
      subline: 'Full 48kHz stereo sound · Multi-cam director commentary & live requests',
    },
    {
      id: 'lhub-following-1',
      category: 'Following',
      roomSlug: 'creator-townhall',
      hostUsername: 'alex_builds',
      hostDisplayName: 'Alex Rivera · Creator Network',
      title: 'SPRITE FRIGHT Director’s Cut Live Watch & Creator Q&A 🎤⚡',
      badge: 'FOLLOWING LIVE',
      viewersCount: 1290,
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-17.mp4',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-17.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-17.jpg',
      subline: 'Join on camera with 1-click Guest Pass · Full stereo audio',
    },
    {
      id: 'lhub-tech-1',
      category: 'Tech & AI',
      roomSlug: 'noctis-ai-lab',
      hostUsername: 'dr_kwame_ai',
      hostDisplayName: 'Dr. Kwame Mensah · AI Lab',
      title: 'Live AI Engineering Lecture: Intro to Large Language Models & Autonomous Agents 🤖💻',
      badge: 'TECH & AI LIVE',
      viewersCount: 2410,
      videoUrl: 'https://www.youtube.com/watch?v=zjkBMFhNj_g',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-06.mp4',
      coverUrl: 'https://i.ytimg.com/vi/zjkBMFhNj_g/hqdefault.jpg',
      subline: 'Full spoken technical walkthrough + live Q&A',
    },
    {
      id: 'lhub-tech-2',
      category: 'Tech & AI',
      roomSlug: 'cloud-sec-desk',
      hostUsername: 'david_cloudops',
      hostDisplayName: 'David Chen · Systems Architect',
      title: 'X-59 Quiet Supersonic Flight Engineering & Live Propulsion Telemetry 🛡️✈️',
      badge: 'AEROSPACE & TECH',
      viewersCount: 1120,
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-06.mp4',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-06.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-06.jpg',
      subline: 'Interactive engineering teardown & live audio feed',
    },
    {
      id: 'lhub-biz-1',
      category: 'Business Briefings',
      roomSlug: 'executive-briefing',
      hostUsername: 'kasiedu',
      hostDisplayName: 'Kwesi Asiedu · Expedite Consults',
      title: 'Executive Keynote: The Future of Software, Creator Systems & Global Platforms 📊🌐',
      badge: 'BUSINESS BRIEFING',
      viewersCount: 2890,
      videoUrl: 'https://www.youtube.com/watch?v=8pTEmbeENF4',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-01.mp4',
      coverUrl: 'https://i.ytimg.com/vi/8pTEmbeENF4/hqdefault.jpg',
      subline: 'Live keynote talk & B2B marketplace expansion roundtable',
    },
    {
      id: 'lhub-biz-2',
      category: 'Business Briefings',
      roomSlug: 'series-a-desk',
      hostUsername: 'elena_finlab',
      hostDisplayName: 'Elena Rostova · Venture Desk',
      title: 'Transformers & Modern AI Product Architecture Executive Deep-Dive 💼📈',
      badge: 'VENTURE DESK',
      viewersCount: 1540,
      videoUrl: 'https://www.youtube.com/watch?v=wjZofJX0v4M',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-13.mp4',
      coverUrl: 'https://i.ytimg.com/vi/wjZofJX0v4M/hqdefault.jpg',
      subline: 'Live founder dial-in & technical strategy session',
    },
    {
      id: 'lhub-pod-1',
      category: 'Podcasts Live',
      roomSlug: 'podcast-stage',
      hostUsername: 'marcus_sound',
      hostDisplayName: 'Marcus Vance · Sound Lab',
      title: 'The Creator Signal Live Studio Session: Building GPT & Real-Time Audio Pipelines 🎙️🎧',
      badge: 'PODCAST LIVE',
      viewersCount: 1760,
      videoUrl: 'https://www.youtube.com/watch?v=kCc8FmEb1nY',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-19.mp4',
      coverUrl: 'https://i.ytimg.com/vi/kCc8FmEb1nY/hqdefault.jpg',
      subline: 'Live studio spoken session with open audience call-in',
    },
    {
      id: 'lhub-cul-1',
      category: 'Culinary',
      roomSlug: 'chef-kenji-kitchen',
      hostUsername: 'chef_kenji',
      hostDisplayName: 'Chef Kenji Sato · Culinary Studio',
      title: 'Live Kitchen Masterclass: 5 Essential Chef Cooking & Knife Skills 🍜🔥',
      badge: 'CULINARY LIVE',
      viewersCount: 3120,
      videoUrl: 'https://www.youtube.com/watch?v=ZJy1ajvMU1k',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-19.mp4',
      coverUrl: 'https://i.ytimg.com/vi/ZJy1ajvMU1k/hqdefault.jpg',
      subline: 'Step-by-step live chef audio & kitchen skills Q&A',
    },
    {
      id: 'lhub-cul-2',
      category: 'Culinary',
      roomSlug: 'late-night-grill',
      hostUsername: 'chef_kenji',
      hostDisplayName: 'Chef Kenji Sato · Street Food',
      title: 'Culinary Studio Live: Essential Chef Kitchen Setup & Gourmet Prep 🍔☕',
      badge: 'CHEF STUDIO LIVE',
      viewersCount: 1680,
      videoUrl: 'https://www.youtube.com/watch?v=1AxLzMJIgxM',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-19.mp4',
      coverUrl: 'https://i.ytimg.com/vi/1AxLzMJIgxM/hqdefault.jpg',
      subline: 'Real-time recipe requests & spoken chef walkthrough',
    },
    {
      id: 'lhub-des-1',
      category: 'Design Studio',
      roomSlug: 'nora-design-crit',
      hostUsername: 'studio_nora',
      hostDisplayName: 'Nora Vance · Design Director',
      title: 'COFFEE RUN 1080p Visual Storytelling & Character Motion Design Breakdown 🎨✨',
      badge: 'DESIGN STUDIO LIVE',
      viewersCount: 1950,
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-19.mp4',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-19.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-cinema-posters/vid-cinema-12.jpg',
      subline: 'Full stereo soundtrack & visual motion breakdown',
    },
    {
      id: 'lhub-des-2',
      category: 'Design Studio',
      roomSlug: 'cinema-vfx-room',
      hostUsername: 'maya_motion',
      hostDisplayName: 'Maya Lin · VFX Studio',
      title: 'SPRING 4K Open Cinema Color Grading, Sound Design & Lighting Masterclass 🎬🌈',
      badge: 'CINEMA DESIGN',
      viewersCount: 1430,
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-20.mp4',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-20.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-cinema-posters/vid-cinema-10.jpg',
      subline: 'Full orchestral stereo score & scene lighting masterclass',
    },
    {
      id: 'lhub-mus-1',
      category: 'Music',
      roomSlug: 'midnight-dj-arena',
      hostUsername: 'marcus_sound',
      hostDisplayName: 'Marcus Vance · Midnight DJ Stage',
      title: '24/7 Live Synthwave & Electronic Beats Broadcast Stage 🎧🔊🔥',
      badge: 'MUSIC & DJ LIVE',
      viewersCount: 3840,
      videoUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-cinema-09-charge.mp4',
      coverUrl: 'https://i.ytimg.com/vi/4xDzrJKXOOY/hqdefault.jpg',
      subline: 'Continuous stereo live music · Track requests active',
    },
    {
      id: 'lhub-mus-2',
      category: 'Music',
      roomSlug: 'street-cypher-live',
      hostUsername: 'maya_motion',
      hostDisplayName: 'Maya Lin · Live Lounge Radio',
      title: '24/7 Live Relaxing Jazz Piano & Chillhop Studio Session ⚡🎹🎵',
      badge: 'LIVE JAZZ & BEATS',
      viewersCount: 2290,
      videoUrl: 'https://www.youtube.com/watch?v=Dx5qFachd3A',
      studioClipMp4Url: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-native2020s-20.mp4',
      coverUrl: 'https://i.ytimg.com/vi/Dx5qFachd3A/hqdefault.jpg',
      subline: 'Live stereo jazz & lounge broadcast',
    },
  ];

  const recordedTvAsChannels = videos
    .filter(
      (v) =>
        Boolean(v.videoUrl) &&
        (v.broadcastMode === 'tv_broadcast' ||
          String(v.caption || '').includes('Duet') ||
          String(v.caption || '').includes('LIVE'))
    )
    .slice(0, 8)
    .map((v, idx) => ({
      id: `rec-${v.id}`,
      videoId: v.id,
      feedIndex: videos.findIndex((x) => x.id === v.id),
      category: 'For You',
      roomSlug: `tv-${v.id}`,
      hostUsername: v.creatorUsername || 'kasiedu',
      hostDisplayName: v.creatorDisplayName || `@${v.creatorUsername || 'kasiedu'}`,
      title: String(v.caption || 'Recorded TV Broadcast').slice(0, 95),
      badge: 'RECORDED TV BROADCAST',
      viewersCount: 420 + idx * 115,
      videoUrl: v.shareMp4Url || v.videoUrl,
      studioClipMp4Url:
        v.shareMp4Url ||
        (!extractLiveHubYouTubeId(v.videoUrl)
          ? v.videoUrl
          : 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-2020s-mp4/vid-cinema-09-charge.mp4'),
      coverUrl:
        v.coverUrl ||
        (extractLiveHubYouTubeId(v.videoUrl)
          ? `https://i.ytimg.com/vi/${extractLiveHubYouTubeId(v.videoUrl)}/hqdefault.jpg`
          : ''),
      subline: 'Recorded on VibeLoop TV · Click to display on Live Video Screen',
    }));

  const allLiveHubPool = [...LIVE_HUB_CHANNELS, ...recordedTvAsChannels];

  const categoryMatches =
    liveCategory === 'For You'
      ? allLiveHubPool
      : LIVE_HUB_CHANNELS.filter((ch) => ch.category === liveCategory);
  const activeLiveChannel =
    allLiveHubPool.find((ch) => ch.id === selectedLiveChannelId) ||
    categoryMatches[0] ||
    LIVE_HUB_CHANNELS[0];
  const activeLiveYtId = extractLiveHubYouTubeId(activeLiveChannel.videoUrl);
  const activeRoomHref = `/live/${encodeURIComponent(activeLiveChannel.roomSlug)}?role=host&badge=${encodeURIComponent(
    activeLiveChannel.badge
  )}&title=${encodeURIComponent(activeLiveChannel.title)}&clipUrl=${encodeURIComponent(
    activeLiveChannel.studioClipMp4Url || activeLiveChannel.videoUrl || ''
  )}&clipName=${encodeURIComponent(activeLiveChannel.title)}`;

  return (
    <div
      data-vl-live-hub="true"
      data-vl-live-active-category={liveCategory}
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <div className="vl-no-scrollbar" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
        <button
          type="button"
          data-vl-live-247-tab="true"
          onClick={() => {
            setLiveHubMode('tv_247');
            try {
              liveStageVideoRef.current?.pause();
              sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'pauseVideo');
            } catch {}
            onNotify('📺 Switched LIVE Hub to 24/7 Synchronized VibeLoop TV (6 Live Channels)!');
          }}
          style={{
            padding: '8px 15px',
            borderRadius: 999,
            border: liveHubMode === 'tv_247' ? '1.5px solid #38BDF8' : '1px solid rgba(56, 189, 248, 0.45)',
            background: liveHubMode === 'tv_247' ? 'linear-gradient(135deg, #0284C7, #10B981)' : 'rgba(56, 189, 248, 0.14)',
            color: '#FFFFFF',
            fontSize: 12.5,
            fontWeight: 900,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span>📺 24/7 VibeLoop TV</span>
          <span style={{ fontSize: 10, opacity: 0.88 }}>(6 CH)</span>
        </button>
        {liveCategories.map((cat) => {
          const active = liveHubMode === 'rooms' && liveCategory === cat;
          const catCount =
            cat === 'For You'
              ? allLiveHubPool.length
              : LIVE_HUB_CHANNELS.filter((c) => c.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              data-vl-live-cat={cat}
              onClick={() => {
                setLiveHubMode('rooms');
                setLiveCategory(cat);
                const targetCh =
                  cat === 'For You'
                    ? allLiveHubPool[0]
                    : LIVE_HUB_CHANNELS.find((c) => c.category === cat) || LIVE_HUB_CHANNELS[0];
                setSelectedLiveChannelId(targetCh.id);
                liveAutoMutedRef.current = false;
                setLiveStageMuted(false);
                onNotify(`🔴 Switched LIVE Video Screen to ${cat}: ${targetCh.title}`);
              }}
              style={{
                padding: '8px 15px',
                borderRadius: 999,
                border: active ? '1px solid #FAFAFA' : '1px solid #2B3248',
                background: active ? '#FAFAFA' : '#181D2D',
                color: active ? '#10131D' : '#E2E8F0',
                fontSize: 12.5,
                fontWeight: 800,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>{cat}</span>
              <span style={{ fontSize: 10.5, opacity: active ? 0.8 : 0.6 }}>({catCount})</span>
            </button>
          );
        })}
      </div>

      {/* Clean Mode Switch: Either 24/7 Synchronized VibeLoop TV OR Live Creator Broadcast Rooms (Never 2 Competing Players!) */}
      {liveHubMode === 'tv_247' ? (
        <VibeLoop247TvPanel
          videos={videos}
          onOpenProductInMarket={openHubProductInMarket}
          onNotify={onNotify}
        />
      ) : (
      <>
      {/* Main Featured Live Broadcast Stage for the Selected Category or Clicked Broadcast */}
      <div
        ref={liveHubStageRef}
        className="vl-live-hub-stage"
        key={`live-stage-${activeLiveChannel.id}`}
        style={{
          scrollMarginTop: 78,
          borderRadius: 22,
          overflow: 'hidden',
          background: '#05070B',
          border: '2px solid #38BDF8',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Top Broadcast Control Bar (Never overlaps video/YouTube volume & timeline controls!) */}
        <div
          style={{
            padding: '10px 16px',
            background: 'linear-gradient(90deg, #090E1C 0%, #101930 100%)',
            borderBottom: '1px solid rgba(56, 189, 248, 0.35)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                background: '#EF4444',
                color: '#FFFFFF',
                fontSize: 11.5,
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              ● LIVE VIDEO SCREEN · {activeLiveChannel.badge}
            </span>
            <span
              style={{
                fontSize: 13.5,
                fontWeight: 900,
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                minWidth: 0,
              }}
            >
              {LIVE_HOST_PORTRAITS[activeLiveChannel.hostUsername] ? (
                <img
                  src={LIVE_HOST_PORTRAITS[activeLiveChannel.hostUsername]}
                  alt={activeLiveChannel.hostUsername}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '1.5px solid #38BDF8',
                    flexShrink: 0,
                  }}
                />
              ) : null}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                @{activeLiveChannel.hostUsername} · {activeLiveChannel.title}
              </span>
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              data-vl-live-mute-btn="true"
              onClick={() => {
                liveAutoMutedRef.current = false;
                const nextMuted = !liveStageMuted;
                setLiveStageMuted(nextMuted);
                if (liveStageVideoRef.current) {
                  liveStageVideoRef.current.volume = 1;
                  liveStageVideoRef.current.muted = nextMuted;
                  if (!nextMuted && liveStageVideoRef.current.paused) {
                    liveStageVideoRef.current.play().catch(() => {});
                  }
                }
                if (liveStageYtIframeRef.current) {
                  sendYouTubePlayerCommand(
                    liveStageYtIframeRef.current,
                    nextMuted ? 'mute' : 'unMute'
                  );
                  if (!nextMuted) {
                    sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'setVolume', [100]);
                    sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'playVideo');
                  }
                }
              }}
              style={{
                padding: '5px 11px',
                borderRadius: 6,
                background: liveStageMuted ? '#F59E0B' : 'rgba(16, 185, 129, 0.22)',
                border: liveStageMuted ? '1.5px solid #FDE047' : '1px solid #34D399',
                color: liveStageMuted ? '#0F172A' : '#6EE7B7',
                fontSize: 11.5,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              {liveStageMuted ? '🔇 Tap to Unmute' : '🔊 Sound On'}
            </button>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid #34D399',
                color: '#34D399',
                fontSize: 11,
                fontWeight: 900,
              }}
            >
              👁 {activeLiveChannel.viewersCount.toLocaleString()} watching
            </span>
            <Link
              href={activeRoomHref}
              style={{
                padding: '5px 12px',
                borderRadius: 6,
                background: '#0078D4',
                color: '#FFFFFF',
                fontSize: 11.5,
                fontWeight: 900,
                textDecoration: 'none',
              }}
            >
              🎛️ Enter TV Studio Room →
            </Link>
          </div>
        </div>

        <div style={{ position: 'relative', width: '100%', height: 430, background: '#05070B' }}>
          {activeLiveYtId ? (
            <iframe
              id={`vl-live-hub-yt-${activeLiveChannel.id}`}
              key={`live-yt-${activeLiveChannel.id}`}
              ref={liveStageYtIframeRef}
              data-vl-muted={liveStageMuted ? 'true' : 'false'}
              src={buildYouTubeEmbedUrl(activeLiveYtId, { autoplay: true })}
              title={activeLiveChannel.title}
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
              onLoad={() => {
                if (!liveStageMutedRef.current) {
                  window.setTimeout(() => {
                    sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'unMute');
                    sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'setVolume', [100]);
                    sendYouTubePlayerCommand(liveStageYtIframeRef.current, 'playVideo');
                  }, 380);
                }
              }}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                display: 'block',
                background: '#05070B',
              }}
            />
          ) : (
            <video
              key={`live-vid-${activeLiveChannel.id}`}
              ref={liveStageVideoRef}
              src={upgradeToFastStartUrl(activeLiveChannel.videoUrl)}
              poster={activeLiveChannel.coverUrl || undefined}
              autoPlay
              muted={liveStageMuted}
              controls
              loop
              playsInline
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                v.volume = 1;
                v.muted = liveStageMutedRef.current;
                v.play().catch((err: any) => {
                  if (err?.name === 'NotAllowedError') {
                    liveAutoMutedRef.current = true;
                    v.muted = true;
                    setLiveStageMuted(true);
                    v.play().catch(() => {});
                  }
                });
              }}
              onVolumeChange={(e) => {
                const v = e.currentTarget;
                const nowMuted = Boolean(v.muted || v.volume === 0);
                if (nowMuted !== liveStageMutedRef.current) {
                  setLiveStageMuted(nowMuted);
                }
              }}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                background: '#05070B',
                display: 'block',
              }}
            />
          )}
        </div>
      </div>

      {/* Category Live Rooms & Recorded TV Broadcasts Grid — Clicking ANY card displays it right on the LIVE Video Screen above! */}
      <div style={{ fontSize: 13, fontWeight: 800, color: '#94A3B8', padding: '0 4px' }}>
        📺 Click any broadcast below to display and play it directly on the <strong>LIVE Video Screen</strong> above:
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: 14,
        }}
      >
        {categoryMatches.map((ch, chIdx) => {
          const isNowOnScreen = activeLiveChannel.id === ch.id;
          const hostAvatar =
            LIVE_HOST_PORTRAITS[ch.hostUsername] ||
            videos.find((v) => v.creatorUsername === ch.hostUsername)?.creatorAvatarUrl;
          return (
            <div
              key={ch.id}
              data-vl-live-channel-card={ch.id}
              onClick={() => {
                liveAutoMutedRef.current = false;
                setSelectedLiveChannelId(ch.id);
                setLiveStageMuted(false);
                scrollWorkspaceTop();
                onNotify(`📺 Now displaying @${ch.hostUsername} with full stereo sound on the LIVE Video Screen!`);
              }}
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                background: isNowOnScreen ? 'rgba(56, 189, 248, 0.16)' : '#161B2A',
                border: isNowOnScreen ? '2px solid #38BDF8' : '1px solid #2B3248',
                color: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                cursor: 'pointer',
                transition: 'all 0.16s ease',
              }}
            >
              <div style={{ height: 168, position: 'relative', background: '#05070B' }}>
                {extractLiveHubYouTubeId(ch.videoUrl) ? (
                  <img
                    src={
                      ch.coverUrl ||
                      `https://i.ytimg.com/vi/${extractLiveHubYouTubeId(ch.videoUrl)}/hqdefault.jpg`
                    }
                    alt={ch.title}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <video
                    src={ch.videoUrl}
                    poster={ch.coverUrl || undefined}
                    autoPlay={chIdx < 2}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                    onMouseLeave={(e) => {
                      if (chIdx >= 2) {
                        e.currentTarget.pause();
                        e.currentTarget.currentTime = 0;
                      }
                    }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                )}
                <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 6 }}>
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: isNowOnScreen ? '#38BDF8' : '#EF4444',
                      color: isNowOnScreen ? '#0F172A' : '#FFFFFF',
                      fontSize: 10.5,
                      fontWeight: 900,
                    }}
                  >
                    {isNowOnScreen ? '● ON LIVE SCREEN' : '▶ Display on Screen'}
                  </span>
                </div>
                <div
                  style={{
                    position: 'absolute',
                    bottom: 8,
                    right: 8,
                    padding: '3px 8px',
                    borderRadius: 6,
                    background: 'rgba(15,23,42,0.85)',
                    color: '#34D399',
                    fontSize: 10.5,
                    fontWeight: 800,
                  }}
                >
                  👁 {ch.viewersCount.toLocaleString()}
                </div>
              </div>
              <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 13.5, fontWeight: 800, lineHeight: 1.35, color: '#F8FAFC' }}>{ch.title}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {hostAvatar ? (
                      <img
                        src={hostAvatar}
                        alt={ch.hostUsername}
                        style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover', border: '1px solid #38BDF8' }}
                      />
                    ) : null}
                    @{ch.hostUsername}
                  </span>
                  <span style={{ color: '#38BDF8', fontWeight: 800 }}>
                    {isNowOnScreen ? 'Playing on Screen ✓' : 'Click to Play →'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      </>
      )}
    </div>
  );
}

const ckInputStyle: React.CSSProperties = {
  width: '100%',
  marginTop: 4,
  padding: '10px 12px',
  borderRadius: 10,
  border: '1px solid #2A3147',
  background: '#0F1422',
  color: '#FAFAFA',
  fontSize: 13,
  boxSizing: 'border-box',
};
