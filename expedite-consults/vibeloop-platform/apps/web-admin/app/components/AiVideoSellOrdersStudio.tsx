'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DescribeAndSellPanel } from './DescribeAndSellPanel';
import { VibeLoopOriginalsStudio } from './VibeLoopOriginalsStudio';
import type { VlViewMode } from './VibeLoopWorkspace';
import {
  AI_REMIX_STORAGE_KEY,
  buildViralCrossPostLinks,
  type StagedAiRemixPayload,
} from '@/lib/video-remix-and-viral-share';
import {
  AiPostProductionToolbar,
  CreatorMarketplaceAndInfluencersHub,
  getVisualEffectCssFilter,
  type PostProdStateSnapshot,
} from './AiStudioPhase2And3Panels';

export type CreatorCategoryId =
  | 'cinematic_lifestyle'
  | 'ai_animation'
  | 'motivational'
  | 'sports_action'
  | 'business_ads'
  | 'scifi_fantasy'
  | 'educational'
  | 'ai_presenters';

interface ExtensionTurnSpec {
  stageLabel: string;
  extensionDurationSec: number;
  cumulativeEndSec: number;
  compiledExtensionPrompt: string;
}

interface StoryboardPreviewPlan {
  brandOrSubject: string;
  category?: CreatorCategoryId;
  categoryLabel?: string;
  suggestedTitle?: string;
  suggestedCaption?: string;
  suggestedHashtags?: string[];
  klingReadyPrompts?: string[];
  narrationStyle: 'off_camera_voiceover' | 'cinematic_audio_only' | 'on_camera_presenter';
  durationSec: number;
  baseDurationSec?: number;
  act1Range: string;
  act2Range: string;
  act3Range: string;
  act4Range?: string;
  act1Opening: string;
  act2Showcase: string;
  act3DeepDetails?: string;
  act4ClosingResolve?: string;
  act3ClosingResolve?: string;
  closingTitleText: string;
  voiceoverScript: string;
  voiceoverTurn1?: string;
  voiceoverTurn2?: string;
  voiceoverTurn3?: string;
  voiceoverWordCount: number;
  maxVoiceoverWords: number;
  speechEndSec: number;
  soundDesign: string;
  extensionTurns?: ExtensionTurnSpec[];
  partBPlan?: Omit<StoryboardPreviewPlan, 'partBPlan'> | null;
}

interface GeneratedClipRecord {
  id: string;
  prompt: string;
  category?: CreatorCategoryId;
  videoUrl: string;
  originalVideoUrl: string;
  watermarkedVideoUrl?: string;
  coverUrl?: string;
  aspectRatio: '16:9' | '9:16';
  duration: number;
  createdAt: string;
  publishedVideoId?: string;
  storyboard?: StoryboardPreviewPlan;
}

interface StudioQuotaState {
  username: string;
  authenticated: boolean;
  isAdmin: boolean;
  creditsUsedToday: number;
  videosGeneratedToday: number;
  dailyCreditCap: number;
  remainingCreditsToday: number;
}

interface StudioEntitlementState {
  tier: 'free' | 'creator_pro' | 'business_ad_boost';
  tierLabel: string;
  expiresAt: string | null;
  walletCredits: number;
  unlocksCleanMaster: boolean;
  unlocks1080p: boolean;
  adBoostEnabled: boolean;
}

interface StudioOfferCard {
  id: 'creator_pro' | 'business_ad_boost' | 'credits_1200' | 'credits_3600';
  title: string;
  priceUsd: number;
  kind: 'pass' | 'credits';
  dailyCapCredits?: number;
  bonusCredits: number;
  durationDays?: number;
  unlocksCleanMaster: boolean;
  unlocks1080p: boolean;
  unlocksAdPodBoost: boolean;
  badge: string;
  features: string[];
}

interface DailyOriginalsChannelItem {
  id: string;
  title: string;
  handle: string;
  category: CreatorCategoryId;
  cadenceLabel: string;
  tagline: string;
  latestEpisode?: {
    id: string;
    title: string;
    videoUrl: string;
    coverUrl: string;
    duration: number;
    publishedAt: string;
    sampleRemixPrompt: string;
  };
}

const QUICK_WORKFLOW_LAUNCHERS: Array<{
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  category: CreatorCategoryId;
  duration: number;
  aspect: '16:9' | '9:16';
  focusPhoto?: boolean;
  samplePrompt: string;
}> = [
  {
    id: 'idea_to_video',
    icon: '💡',
    title: 'Create from Idea',
    subtitle: 'Script → Scenes → HD Video',
    category: 'cinematic_lifestyle',
    duration: 60,
    aspect: '9:16',
    samplePrompt:
      'Create a cinematic 60-second luxury travel and city fashion story moving from a misty golden sunrise rooftop overlooking the skyline to an evening penthouse terrace celebration with smooth gimbal motion and atmospheric music.',
  },
  {
    id: 'photo_to_video',
    icon: '📸',
    title: 'Photo to Video',
    subtitle: 'Animate any photograph',
    category: 'cinematic_lifestyle',
    duration: 30,
    aspect: '9:16',
    focusPhoto: true,
    samplePrompt:
      'Bring my uploaded photograph to life with natural movement, subtle wind and golden-hour lighting shifts, gentle camera push-in, and warm cinematic soundtrack.',
  },
  {
    id: 'ai_character',
    icon: '🧑‍💼',
    title: 'Create AI Presenter',
    subtitle: 'Talking host & influencer',
    category: 'ai_presenters',
    duration: 30,
    aspect: '9:16',
    samplePrompt:
      'A charismatic on-camera digital tech and culture host in a sleek glass broadcast studio sharing three breakthrough habits of modern creators with clear expressive speech and warm lighting.',
  },
  {
    id: 'business_ad',
    icon: '🛍️',
    title: 'Business & Product Ad',
    subtitle: '30–60s brand commercial',
    category: 'business_ads',
    duration: 30,
    aspect: '16:9',
    samplePrompt:
      'Create a polished 30-second commercial for a luxury botanical skincare and glow serum set on travertine stone with macro golden oil droplets, sunlit palm shadows, confident voiceover, and hero product finale.',
  },
  {
    id: 'motivational',
    icon: '🌅',
    title: 'Motivational Video',
    subtitle: 'Entrepreneurship & faith',
    category: 'motivational',
    duration: 60,
    aspect: '9:16',
    samplePrompt:
      'Create a 60-second motivational film about overcoming adversity. Show a young entrepreneur walking through a quiet city at sunrise, working late on a breakthrough prototype, and stepping onto a bright stage with inspirational narration and emotional piano-and-strings music.',
  },
  {
    id: 'music_video',
    icon: '🎵',
    title: 'Make a Music Video',
    subtitle: 'Rhythmic visuals & audio',
    category: 'sports_action',
    duration: 45,
    aspect: '16:9',
    samplePrompt:
      'Afrobeats & Afro-house sunset rooftop performance with golden-hour backlighting, expressive choreography, glowing analog turntables, sweeping crane camera moves, and rich rhythmic percussion.',
  },
  {
    id: 'short_movie',
    icon: '🎥',
    title: 'Create Short Movie',
    subtitle: '60s multi-scene cinema',
    category: 'scifi_fantasy',
    duration: 60,
    aspect: '16:9',
    samplePrompt:
      'A 60-second sci-fi frontier short film where two deep-space explorers descend onto an icy bioluminescent moon, discover an ancient crystalline archway awakening with harmonic light, and transmit their discovery home.',
  },
];

const CREATOR_CATEGORIES: Array<{
  id: CreatorCategoryId;
  icon: string;
  label: string;
  tagline: string;
  presets: Array<{ label: string; aspect: '16:9' | '9:16'; prompt: string }>;
}> = [
  {
    id: 'cinematic_lifestyle',
    icon: '✨',
    label: '1. Cinematic Lifestyle',
    tagline: 'Luxury travel, city fashion & dramatic locations',
    presets: [
      {
        label: '🌆 Sunrise City & Fashion',
        aspect: '9:16',
        prompt:
          'Editorial golden-hour fashion walk across a glass skybridge overlooking a sunlit metropolis, flowing tailored trench coat, anamorphic lens flare, smooth gimbal tracking, and lush ambient electronic score.',
      },
      {
        label: '🏝️ Coastal Villa Escape',
        aspect: '16:9',
        prompt:
          'Sweeping aerial-to-terrace cinematic travel film of an infinity pool villa above turquoise Mediterranean cliffs at sunset, linen curtains billowing in sea breeze, espresso pour, and warm acoustic guitar.',
      },
    ],
  },
  {
    id: 'ai_animation',
    icon: '🎨',
    label: '2. AI Animation & Cartoons',
    tagline: '3D characters, anime stories & kids educational',
    presets: [
      {
        label: '🦊 3D Pixar-Style Adventure',
        aspect: '16:9',
        prompt:
          'Feature-film 3D animated adventure of a curious young inventor and a glowing clockwork owl exploring a floating sky-library filled with spinning brass globes and warm lantern light, playful orchestral score.',
      },
      {
        label: '⚡ Anime Epic Story Scene',
        aspect: '16:9',
        prompt:
          'High-craft Japanese anime cinema sequence on a sakura-petal mountain ridge at twilight as a young guardian unlocks a luminous emerald compass, dynamic wind physics and soaring orchestral strings.',
      },
    ],
  },
  {
    id: 'motivational',
    icon: '🔥',
    label: '3. Motivational & Faith',
    tagline: 'Entrepreneurship, leadership & faith restoration',
    presets: [
      {
        label: '🌅 Overcoming Adversity (60s)',
        aspect: '9:16',
        prompt:
          'Create a 60-second motivational video about overcoming adversity. Show a young entrepreneur walking through a city at sunrise, building relentlessly through setbacks, and achieving a breakthrough with inspirational narration and emotional piano music.',
      },
      {
        label: '🕊️ Faith & Peace Reflection',
        aspect: '16:9',
        prompt:
          'Golden morning sunbeams breaking through mountain clouds over a quiet coastal path and olive grove, serene uplifting narration on patience, faith, and renewal with warm cello and choir harmony.',
      },
    ],
  },
  {
    id: 'sports_action',
    icon: '🏆',
    label: '4. Sports & Entertainment',
    tagline: 'Football/basketball edits, fitness & dance',
    presets: [
      {
        label: '⚽ Stadium Tunnel to Goal',
        aspect: '16:9',
        prompt:
          'High-intensity football cinema edit walking out of a roaring floodlit stadium tunnel onto rain-kissed turf, explosive dribble in slow-motion turf spray, and top-corner strike with thunderous percussion.',
      },
      {
        label: '💪 Dawn Athletic Training',
        aspect: '9:16',
        prompt:
          'Gritty high-contrast fitness montage in a sunlit warehouse gym: chalk dust rising from hands, sprint mechanics on wet track, and triumphant final breath with punchy bass beat.',
      },
    ],
  },
  {
    id: 'business_ads',
    icon: '🛍️',
    label: '5. Business & Product Ads',
    tagline: 'Product commercials, fashion, food & real estate',
    presets: [
      {
        label: '⌚ Luxury Product Commercial',
        aspect: '16:9',
        prompt:
          'Award-winning studio commercial showcasing a brushed titanium chronograph watch and leather travel case on obsidian stone with dramatic rim lighting, macro gear precision, and confident brand voiceover.',
      },
      {
        label: '🏡 Modern Real Estate Tour',
        aspect: '16:9',
        prompt:
          'Architectural twilight showcase of a contemporary glass-and-cedar smart home with warm interior lighting, double-height marble kitchen island, outdoor firepit terrace, and smooth FPV glide.',
      },
    ],
  },
  {
    id: 'scifi_fantasy',
    icon: '🚀',
    label: '6. Sci-Fi & Historical Epic',
    tagline: 'Futuristic worlds, space & historical recreations',
    presets: [
      {
        label: '🪐 Deep Space Discovery',
        aspect: '16:9',
        prompt:
          'IMAX sci-fi trailer aboard an orbital glass observation deck above ringed planet Europa as a landing craft ignites thrusters into glowing clouds below, deep analog synth and orchestral brass.',
      },
      {
        label: '🏛️ Ancient Kingdom Chronicle',
        aspect: '16:9',
        prompt:
          'Sweeping 35mm historical epic across torchlit sandstone palace colonnades and golden desert caravan trails at dawn with authentic period textiles and majestic French horn & duduk score.',
      },
    ],
  },
  {
    id: 'educational',
    icon: '🎓',
    label: '7. Educational & How-To',
    tagline: 'Cooking tutorials, tech explainers & career guides',
    presets: [
      {
        label: '🍳 Gourmet Cooking Step-by-Step',
        aspect: '9:16',
        prompt:
          'Crisp step-by-step culinary tutorial in a sunlit chef kitchen preparing smoky West African Jollof rice: caramelizing spiced tomato base, folding steamed grains, and plating with golden plantains.',
      },
      {
        label: '💻 AI & Career Explainer',
        aspect: '16:9',
        prompt:
          'Clear modern visual explainer inside a bright engineering studio showing how cloud architecture, cybersecurity shields, and AI workflows connect across clean glass monitors with clear narration.',
      },
    ],
  },
  {
    id: 'ai_presenters',
    icon: '🎙️',
    label: '8. AI Presenters & Avatars',
    tagline: 'Talking digital hosts, spokespersons & news briefings',
    presets: [
      {
        label: '📺 Studio News & Tech Anchor',
        aspect: '16:9',
        prompt:
          'Charismatic on-camera presenter in a modern twilight skyline broadcast studio delivering a clear, engaging 30-second daily innovation briefing directly to camera with natural gestures.',
      },
      {
        label: '✨ Virtual Brand Spokesperson',
        aspect: '9:16',
        prompt:
          'Friendly, stylish on-camera digital creator spokesperson in a sunlit minimalist loft introducing a new creator collection directly to camera with warm smile and crisp studio audio.',
      },
    ],
  },
];

const GENERATED_HISTORY_KEY = 'vl_ai_video_lab_history_v2';
const WATCH_LATER_KEY = 'vl_tube_watch_later_v1';
const LOCAL_ORDERS_KEY = 'vl_market_orders_v1';

function estimateClientCredits(durationSec: number, res: '720p' | '1080p'): number {
  const base =
    durationSec >= 55
      ? 240
      : durationSec >= 40
        ? 180
        : durationSec >= 26
          ? 120
          : durationSec >= 18
            ? 80
            : durationSec >= 13
              ? 60
              : 45;
  return res === '1080p' ? Math.round(base * 1.25) : base;
}

export function AiVideoSellOrdersStudio({
  videos,
  onNotify,
  onSelectView,
  onPlayInTube,
  onOpenProductInMarket,
}: {
  videos: any[];
  onNotify: (msg: string) => void;
  onSelectView: (v: VlViewMode) => void;
  onPlayInTube?: (videoId: string) => void;
  onOpenProductInMarket?: (prod: any) => void;
}) {
  const [subTab, setSubTab] = useState<
    'ai_video' | 'marketplace_influencers' | 'originals_movie' | 'sell' | 'orders_saved'
  >('ai_video');

  // VibeLoop AI Creator Studio State (Default 60s inside 30–60s Extended Mode!)
  const [category, setCategory] = useState<CreatorCategoryId>('motivational');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('9:16');
  const [duration, setDuration] = useState<number>(60);
  const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
  const [videoEngine, setVideoEngine] = useState<'auto_multi' | 'gemini_omni' | 'kling_cinema'>('auto_multi');
  const [withSound, setWithSound] = useState<boolean>(true);
  const [tagAsNewArrival, setTagAsNewArrival] = useState<boolean>(true);
  const [postProdState, setPostProdState] = useState<PostProdStateSnapshot>({
    voiceoverUrl: '',
    musicUrl: '',
    soundTrackId: 'original',
    visualEffect: 'none',
    captions: [],
    vtt: '',
  });

  // Photo-to-Video & Reference Image State
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [photoFileName, setPhotoFileName] = useState<string>('');
  const [photoRole, setPhotoRole] = useState<'first_frame' | 'reference'>('first_frame');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Watermark & Publishing Metadata State
  const [applyVibeLoopWatermark, setApplyVibeLoopWatermark] = useState<boolean>(true);
  const [watermarking, setWatermarking] = useState<boolean>(false);
  const [publishCaption, setPublishCaption] = useState<string>('');
  const [showKlingPrompts, setShowKlingPrompts] = useState<boolean>(false);

  // Spending Controls, Stripe Entitlements, Remix & Daily Originals State
  const [quota, setQuota] = useState<StudioQuotaState | null>(null);
  const [updatingCap, setUpdatingCap] = useState<boolean>(false);
  const [entitlement, setEntitlement] = useState<StudioEntitlementState | null>(null);
  const [studioOffers, setStudioOffers] = useState<StudioOfferCard[]>([]);
  const [showUpgradeDrawer, setShowUpgradeDrawer] = useState<boolean>(false);
  const [checkoutEmail, setCheckoutEmail] = useState<string>('');
  const [checkoutBusyPlan, setCheckoutBusyPlan] = useState<string>('');
  const [stagedRemix, setStagedRemix] = useState<StagedAiRemixPayload | null>(null);
  const [promoteAsPlatformAd, setPromoteAsPlatformAd] = useState<boolean>(false);
  const [adProductTitle, setAdProductTitle] = useState<string>('');
  const [adProductPriceUsd, setAdProductPriceUsd] = useState<string>('29.99');
  const [dailyChannels, setDailyChannels] = useState<DailyOriginalsChannelItem[]>([]);

  // Storyboard & Generation State
  const [planning, setPlanning] = useState<boolean>(false);
  const [storyboardPlan, setStoryboardPlan] = useState<StoryboardPreviewPlan | null>(null);
  const [storyboardSourceKey, setStoryboardSourceKey] = useState<string>('');
  const [generating, setGenerating] = useState<boolean>(false);
  const [genStatus, setGenStatus] = useState<string>('');
  const [activeClip, setActiveClip] = useState<GeneratedClipRecord | null>(null);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [history, setHistory] = useState<GeneratedClipRecord[]>([]);
  const pollTimerRef = useRef<number | null>(null);

  // Orders & Saved state
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [localOrders, setLocalOrders] = useState<any[]>([]);
  const [trackEmail, setTrackEmail] = useState('');
  const [trackResult, setTrackResult] = useState<string>('');

  const activeCategoryMeta = useMemo(
    () => CREATOR_CATEGORIES.find((c) => c.id === category) || CREATOR_CATEGORIES[0],
    [category]
  );

  const estimatedCredits = useMemo(
    () => estimateClientCredits(duration, resolution),
    [duration, resolution]
  );

  const currentSourceKey = `${category}|${duration}|${aspectRatio}|${photoRole}|${Boolean(photoDataUrl)}|${prompt.trim()}`;

  useEffect(() => {
    try {
      const initTab = sessionStorage.getItem('vl_ai_studio_initial_tab');
      if (
        initTab === 'originals_movie' ||
        initTab === 'marketplace_influencers' ||
        initTab === 'ai_video' ||
        initTab === 'sell' ||
        initTab === 'orders_saved'
      ) {
        setSubTab(initTab);
        sessionStorage.removeItem('vl_ai_studio_initial_tab');
      }
    } catch {}

    try {
      const rawHist =
        localStorage.getItem(GENERATED_HISTORY_KEY) ||
        localStorage.getItem('vl_ai_video_lab_history_v1');
      if (rawHist) {
        const parsed = JSON.parse(rawHist);
        if (Array.isArray(parsed)) {
          const normalized: GeneratedClipRecord[] = parsed.map((item: any) => ({
            ...item,
            originalVideoUrl: item.originalVideoUrl || item.videoUrl,
          }));
          setHistory(normalized);
          if (normalized[0]) {
            setActiveClip(normalized[0]);
            setPublishCaption(
              normalized[0].storyboard?.suggestedCaption || normalized[0].prompt || ''
            );
          }
        }
      }
    } catch {}

    try {
      const rawSaved = localStorage.getItem(WATCH_LATER_KEY);
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved);
        if (Array.isArray(parsed)) setSavedIds(parsed);
      }
    } catch {}

    try {
      const rawOrders = localStorage.getItem(LOCAL_ORDERS_KEY);
      if (rawOrders) {
        const parsed = JSON.parse(rawOrders);
        if (Array.isArray(parsed)) setLocalOrders(parsed);
      }
    } catch {}

    // Fetch live per-user Studio Spending Guard status
    fetch('/api/v1/ai/generate-video', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.quota) setQuota(d.quota);
      })
      .catch(() => {});

    // Fetch live Stripe Studio Pass & Credit Pack entitlements + offers
    const loadBilling = () => {
      fetch('/api/v1/ai/studio-billing', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (d?.entitlement) setEntitlement(d.entitlement);
          if (Array.isArray(d?.offers)) setStudioOffers(d.offers);
        })
        .catch(() => {});
    };
    loadBilling();

    // Pre-fill checkout email from cached session if available
    try {
      const cachedSess = JSON.parse(localStorage.getItem('vl_cached_session_v1') || '{}');
      if (cachedSess?.user?.email) setCheckoutEmail(String(cachedSess.user.email));
    } catch {}

    // Fetch 8 Automated Daily AI Originals Channels
    fetch('/api/v1/ai/daily-originals', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.channels)) setDailyChannels(d.channels);
      })
      .catch(() => {});

    // Hydrate any staged "✨ Remix This Video" payload from For You, VL Tube, or /v/[id]
    const applyRemixPayload = (payload: StagedAiRemixPayload | null) => {
      if (!payload || !payload.prompt) return;
      setSubTab('ai_video');
      setStagedRemix(payload);
      setCategory(payload.category || 'cinematic_lifestyle');
      setAspectRatio(payload.aspectRatio || '9:16');
      setDuration(Number(payload.duration || 60));
      setPrompt(payload.prompt);
      setStoryboardPlan(null);
      if (payload.referenceImageUrl) {
        setPhotoDataUrl(payload.referenceImageUrl);
        setPhotoFileName('Remix Reference Frame');
        setPhotoRole('reference');
      }
      try {
        sessionStorage.removeItem(AI_REMIX_STORAGE_KEY);
      } catch {}
    };

    try {
      const rawRemix = sessionStorage.getItem(AI_REMIX_STORAGE_KEY);
      if (rawRemix) {
        applyRemixPayload(JSON.parse(rawRemix));
      }
    } catch {}

    const onOpenRemix = (ev: Event) => {
      const detail = (ev as CustomEvent<StagedAiRemixPayload>).detail;
      if (detail) applyRemixPayload(detail);
    };
    const onBillingUpdated = () => {
      loadBilling();
      fetch('/api/v1/ai/generate-video', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (d?.quota) setQuota(d.quota);
        })
        .catch(() => {});
    };

    window.addEventListener('vl:open-ai-remix', onOpenRemix as EventListener);
    window.addEventListener('vl:studio-billing-updated', onBillingUpdated);

    return () => {
      if (pollTimerRef.current) window.clearTimeout(pollTimerRef.current);
      window.removeEventListener('vl:open-ai-remix', onOpenRemix as EventListener);
      window.removeEventListener('vl:studio-billing-updated', onBillingUpdated);
    };
  }, []);

  const handleStartStripeStudioCheckout = async (
    planId: 'creator_pro' | 'business_ad_boost' | 'credits_1200' | 'credits_3600'
  ) => {
    const email = checkoutEmail.trim();
    if (!email || !email.includes('@')) {
      onNotify('Enter your email address in the Upgrade drawer so Stripe can send your receipt & unlock instantly.');
      return;
    }
    setCheckoutBusyPlan(planId);
    try {
      const res = await fetch('/api/v1/ai/studio-billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_checkout',
          planId,
          customerEmail: email,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.url) {
        throw new Error(d?.error || 'Could not launch Stripe Checkout.');
      }
      try {
        localStorage.setItem(
          'vl_pending_studio_checkout_v1',
          JSON.stringify({ planId, email, createdAt: Date.now() })
        );
      } catch {}
      window.location.href = d.url;
    } catch (err: any) {
      onNotify(err?.message || 'Unable to start Stripe Checkout.');
      setCheckoutBusyPlan('');
    }
  };

  const saveHistory = (next: GeneratedClipRecord[]) => {
    setHistory(next);
    try {
      localStorage.setItem(GENERATED_HISTORY_KEY, JSON.stringify(next.slice(0, 16)));
    } catch {}
  };

  const savedVideos = useMemo(() => {
    if (!Array.isArray(videos)) return [];
    const set = new Set(savedIds);
    const explicit = videos.filter((v) => set.has(v.id) || v.bookmarkedByMe);
    if (explicit.length > 0) return explicit;
    return videos.filter((v) => Boolean(v?.linkedProduct?.title)).slice(0, 8);
  }, [videos, savedIds]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select a JPG, PNG, or WebP photograph.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      onNotify('Please choose a photo under 6 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      if (res) {
        setPhotoDataUrl(res);
        setPhotoFileName(file.name);
        setStoryboardPlan(null);
        onNotify(`📸 Loaded "${file.name}" for Photo-to-Video!`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateDailyCap = async (newCap: number) => {
    setUpdatingCap(true);
    try {
      const res = await fetch('/api/v1/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'set_spending_cap', dailyCreditCap: newCap }),
      });
      const d = await res.json().catch(() => ({}));
      if (d?.quota) {
        setQuota(d.quota);
        onNotify(`🛡️ Daily Studio Spending Cap set to ${newCap.toLocaleString()} VL Credits.`);
      }
    } catch {
      onNotify('Could not update spending cap.');
    } finally {
      setUpdatingCap(false);
    }
  };

  /**
   * Renders a single 10s–30s stateful multi-turn segment and resolves to its persisted Vercel Blob MP4 URL.
   */
  const renderSingleSegmentPromise = (params: {
    initialId: string;
    aspect: '16:9' | '9:16';
    res: '720p' | '1080p';
    extensions: ExtensionTurnSpec[];
    chapterPrefix: string;
  }): Promise<string> => {
    const { initialId, aspect, res, extensions, chapterPrefix } = params;
    return new Promise((resolve, reject) => {
      const stepPoll = (
        curId: string,
        remExts: ExtensionTurnSpec[],
        stageLabel: string,
        attempt: number
      ) => {
        if (attempt > 110) {
          reject(new Error(`${chapterPrefix} timed out while rendering.`));
          return;
        }
        pollTimerRef.current = window.setTimeout(async () => {
          try {
            const hasMore = remExts.length > 0;
            const pollUrl = `/api/v1/ai/generate-video?id=${encodeURIComponent(curId)}${
              hasMore ? '&skipPersist=1' : ''
            }`;
            const r = await fetch(pollUrl, { cache: 'no-store' });
            const d = await r.json().catch(() => ({}));

            if (d?.status === 'completed' && hasMore) {
              const [nextExt, ...rest] = remExts;
              setGenStatus(`🎬 ${chapterPrefix}${nextExt.stageLabel}…`);
              const extRes = await fetch('/api/v1/ai/generate-video', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action: 'extend_turn',
                  previousInteractionId: curId,
                  extensionPrompt: nextExt.compiledExtensionPrompt,
                  extensionDuration: nextExt.extensionDurationSec,
                  aspectRatio: aspect,
                  resolution: res,
                  hasMoreExtensions: rest.length > 0,
                }),
              });
              const extData = await extRes.json().catch(() => ({}));
              if (!extRes.ok || !extData?.id) {
                // Rescue already-completed segment so user never loses rendered footage
                const fallbackPoll = await fetch(
                  `/api/v1/ai/generate-video?id=${encodeURIComponent(curId)}`,
                  { cache: 'no-store' }
                ).then((x) => x.json().catch(() => ({})));
                if (fallbackPoll?.videoUrl) {
                  resolve(fallbackPoll.videoUrl);
                  return;
                }
                reject(new Error(extData?.error || 'Could not extend video segment.'));
                return;
              }
              if (extData.status === 'completed' && extData.videoUrl && rest.length === 0) {
                resolve(extData.videoUrl);
                return;
              }
              stepPoll(extData.id, rest, nextExt.stageLabel, 0);
              return;
            }

            if (d?.status === 'completed' && d?.videoUrl) {
              resolve(d.videoUrl);
              return;
            }

            if (d?.status === 'failed' || d?.status === 'cancelled' || d?.error) {
              reject(new Error(d?.error || 'Video generation did not complete.'));
              return;
            }

            setGenStatus(`🎬 ${chapterPrefix}${stageLabel} — ${(attempt + 1) * 4}s…`);
            stepPoll(curId, remExts, stageLabel, attempt + 1);
          } catch {
            stepPoll(curId, remExts, stageLabel, attempt + 1);
          }
        }, 4000);
      };

      const initLabel =
        extensions.length > 0
          ? `Part 1 of ${extensions.length + 1} · Opening Scenes`
          : 'Rendering Scene';
      stepPoll(initialId, extensions, initLabel, 0);
    });
  };

  const handlePreviewStoryboard = async () => {
    const clean = prompt.trim();
    if (clean.length < 4) {
      setGenStatus('Enter an idea, script, or pick a category template above to preview your AI screenplay.');
      return;
    }
    setPlanning(true);
    setGenStatus(
      `🧠 Google Gemini Director is writing your ${duration}s script, scenes, Kling prompts & social hashtags (0 video credits)…`
    );
    try {
      const res = await fetch('/api/v1/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'plan_storyboard',
          prompt: clean,
          category,
          aspectRatio,
          duration,
          resolution,
          withSound,
          photoRole,
          photoUrl: photoDataUrl ? 'uploaded-photo' : undefined,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.storyboard) {
        throw new Error(d?.error || 'Could not generate storyboard plan.');
      }
      setStoryboardPlan(d.storyboard);
      setStoryboardSourceKey(currentSourceKey);
      if (d.storyboard.suggestedCaption) {
        setPublishCaption(d.storyboard.suggestedCaption);
      }
      setGenStatus(
        `✓ ${d.duration || duration}s Gemini Screenplay, Storyboard & Social Metadata ready (0 video credits)! Review or edit below, then click Produce Video.`
      );
    } catch (err: any) {
      setGenStatus(`⚠️ ${err?.message || 'Could not build storyboard preview.'}`);
    } finally {
      setPlanning(false);
    }
  };

  const handleGenerateVideo = async () => {
    const clean = prompt.trim();
    if (clean.length < 4) {
      setGenStatus('Enter your idea, script, or pick one of the 8 category templates first.');
      return;
    }
    if (pollTimerRef.current) window.clearTimeout(pollTimerRef.current);
    setGenerating(true);
    setGenStatus(
      `✨ Launching ${duration}s ${activeCategoryMeta.label.replace(/^\d+\.\s*/, '')} production…`
    );

    try {
      const useCustomStoryboard =
        storyboardPlan && storyboardSourceKey === currentSourceKey ? storyboardPlan : undefined;

      const resA = await fetch('/api/v1/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          prompt: clean,
          category,
          aspectRatio,
          duration,
          resolution,
          withSound,
          photoDataUrl: photoDataUrl || undefined,
          photoRole,
          enforceStudioQuota: true,
          customStoryboard: useCustomStoryboard,
        }),
      });
      const dA = await resA.json().catch(() => ({}));
      if (!resA.ok || (!dA?.id && !dA?.videoUrl)) {
        throw new Error(dA?.error || 'Could not start AI video generation.');
      }

      if (dA.quota) setQuota(dA.quota);
      const fullPlan: StoryboardPreviewPlan | undefined = dA.storyboard;
      if (fullPlan) {
        setStoryboardPlan(fullPlan);
        setStoryboardSourceKey(currentSourceKey);
        if (fullPlan.suggestedCaption) setPublishCaption(fullPlan.suggestedCaption);
      }

      const partBPlan = dA.partBPlan || fullPlan?.partBPlan || null;
      const isTwoChapterExtended = Boolean(partBPlan && duration > 30);
      const persistedCover = dA.persistedPhotoUrl || undefined;

      let partAVideoUrl = '';
      if (dA.status === 'completed' && dA.videoUrl && (!dA.extensionTurns || dA.extensionTurns.length === 0)) {
        partAVideoUrl = dA.videoUrl;
      } else {
        partAVideoUrl = await renderSingleSegmentPromise({
          initialId: dA.id,
          aspect: aspectRatio,
          res: resolution,
          extensions: Array.isArray(dA.extensionTurns) ? dA.extensionTurns : [],
          chapterPrefix: isTwoChapterExtended ? 'Chapter 1 (0–30s) · ' : '',
        });
      }

      let finalMasterUrl = partAVideoUrl;

      // If 45s or 60s Extended Mode, render Chapter 2 (30–45s or 30–60s) and stitch seamlessly into one MP4!
      if (isTwoChapterExtended && partBPlan) {
        const partBDur = Math.min(30, Math.max(15, duration - 30));
        setGenStatus(`🎬 Chapter 2 (30s–${duration}s) · Launching continuation chapter…`);
        const resB = await fetch('/api/v1/ai/generate-video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'generate',
            prompt: clean,
            category,
            aspectRatio,
            duration: partBDur,
            resolution,
            withSound,
            photoUrl: persistedCover,
            photoRole: 'reference',
            isContinuationPartB: true,
            customStoryboard: partBPlan,
          }),
        });
        const dB = await resB.json().catch(() => ({}));
        if (resB.ok && (dB?.id || dB?.videoUrl)) {
          let partBVideoUrl = '';
          if (dB.status === 'completed' && dB.videoUrl && (!dB.extensionTurns || dB.extensionTurns.length === 0)) {
            partBVideoUrl = dB.videoUrl;
          } else {
            partBVideoUrl = await renderSingleSegmentPromise({
              initialId: dB.id,
              aspect: aspectRatio,
              res: resolution,
              extensions: Array.isArray(dB.extensionTurns) ? dB.extensionTurns : [],
              chapterPrefix: `Chapter 2 (30–${duration}s) · `,
            });
          }

          if (partBVideoUrl) {
            setGenStatus(`🎞️ Assembling seamless ${duration}s master MP4…`);
            const stitchRes = await fetch('/api/v1/ai/generate-video', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'stitch_segments',
                segmentUrls: [partAVideoUrl, partBVideoUrl],
              }),
            });
            const stitchData = await stitchRes.json().catch(() => ({}));
            if (stitchRes.ok && stitchData?.videoUrl) {
              finalMasterUrl = stitchData.videoUrl;
            }
          }
        }
      }

      // Optional automatic VibeLoop branded share copy if toggle is ON (while preserving clean originalVideoUrl!)
      let watermarkedUrl: string | undefined;
      if (applyVibeLoopWatermark) {
        setGenStatus('🏷️ Preparing branded VibeLoop share copy (preserving clean original master)…');
        try {
          const wmRes = await fetch('/api/v1/ai/generate-video', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'apply_watermark',
              videoUrl: finalMasterUrl,
            }),
          });
          const wmData = await wmRes.json().catch(() => ({}));
          if (wmRes.ok && wmData?.watermarkedVideoUrl) {
            watermarkedUrl = wmData.watermarkedVideoUrl;
          }
        } catch {}
      }

      const rec: GeneratedClipRecord = {
        id: dA.id || `ai-${Date.now()}`,
        prompt: clean,
        category,
        videoUrl: watermarkedUrl || finalMasterUrl,
        originalVideoUrl: finalMasterUrl,
        watermarkedVideoUrl: watermarkedUrl,
        coverUrl: persistedCover,
        aspectRatio,
        duration,
        createdAt: new Date().toISOString(),
        storyboard: fullPlan,
      };
      setActiveClip(rec);
      saveHistory([rec, ...history.filter((h) => h.id !== rec.id)]);
      setGenerating(false);
      setGenStatus(
        `✓ Complete ${duration}s AI Video ready! Preview below, download clean master or watermarked copy, or publish straight to your VibeLoop profile.`
      );
      onNotify(`🎬 Your ${duration}s VibeLoop AI Creator Studio video is ready!`);
    } catch (err: any) {
      setGenerating(false);
      setGenStatus(`⚠️ ${err?.message || 'Error during video production.'}`);
    }
  };

  const canExportCleanUnwatermarked = Boolean(
    entitlement?.unlocksCleanMaster || quota?.isAdmin
  );

  const handleToggleOrBuildWatermarkOnActive = async (checked: boolean) => {
    if (!checked && !canExportCleanUnwatermarked) {
      setApplyVibeLoopWatermark(true);
      setShowUpgradeDrawer(true);
      onNotify(
        '⭐ Clean unwatermarked Original Masters unlock with Creator Pro ($19/mo) or any $9 Credit Pack!'
      );
      return;
    }
    setApplyVibeLoopWatermark(checked);
    if (!activeClip) return;
    if (!checked) {
      const updated = { ...activeClip, videoUrl: activeClip.originalVideoUrl };
      setActiveClip(updated);
      saveHistory(history.map((h) => (h.id === updated.id ? updated : h)));
      return;
    }
    if (activeClip.watermarkedVideoUrl) {
      const updated = { ...activeClip, videoUrl: activeClip.watermarkedVideoUrl };
      setActiveClip(updated);
      saveHistory(history.map((h) => (h.id === updated.id ? updated : h)));
      return;
    }
    setWatermarking(true);
    try {
      const wmRes = await fetch('/api/v1/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'apply_watermark',
          videoUrl: activeClip.originalVideoUrl,
        }),
      });
      const wmData = await wmRes.json().catch(() => ({}));
      if (!wmRes.ok || !wmData?.watermarkedVideoUrl) {
        throw new Error(wmData?.error || 'Could not apply watermark.');
      }
      const updated: GeneratedClipRecord = {
        ...activeClip,
        watermarkedVideoUrl: wmData.watermarkedVideoUrl,
        videoUrl: wmData.watermarkedVideoUrl,
      };
      setActiveClip(updated);
      saveHistory(history.map((h) => (h.id === updated.id ? updated : h)));
      onNotify('🏷️ VibeLoop watermark applied! Clean original remains saved in your library.');
    } catch (err: any) {
      onNotify(err?.message || 'Watermark failed — using clean original.');
    } finally {
      setWatermarking(false);
    }
  };

  const handlePublishActiveClip = async () => {
    if (!activeClip?.originalVideoUrl) return;
    setPublishing(true);
    try {
      const useWatermarked = applyVibeLoopWatermark && Boolean(activeClip.watermarkedVideoUrl);
      const targetUrl = useWatermarked
        ? activeClip.watermarkedVideoUrl!
        : activeClip.originalVideoUrl;

      const res = await fetch('/api/v1/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish_to_feed',
          videoUrl: targetUrl,
          caption: publishCaption.trim() || activeClip.storyboard?.suggestedCaption || activeClip.prompt,
          voiceoverText: activeClip.storyboard?.voiceoverScript || '',
          voiceoverUrl: postProdState.voiceoverUrl || undefined,
          soundTrackId: postProdState.soundTrackId || 'original',
          customCaptions:
            postProdState.captions.length > 0 ? postProdState.captions : undefined,
          coverUrl: activeClip.coverUrl,
          category: activeClip.category || category,
          duration: activeClip.duration,
          tagAsNewArrival,
          applyWatermark: applyVibeLoopWatermark,
          alreadyWatermarked: useWatermarked,
          promoteAsPlatformAd:
            promoteAsPlatformAd &&
            Boolean(entitlement?.adBoostEnabled || quota?.isAdmin || (activeClip.category || category) === 'business_ads'),
          adProductTitle: adProductTitle.trim() || activeClip.storyboard?.brandOrSubject || 'Featured Brand Offer',
          adProductPriceUsd: Number(adProductPriceUsd || 0),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok) throw new Error(d?.error || 'Publish failed');
      const updated: GeneratedClipRecord = {
        ...activeClip,
        publishedVideoId: d.videoId,
        ...(d.watermarked && d.videoUrl !== activeClip.originalVideoUrl
          ? { watermarkedVideoUrl: d.videoUrl, videoUrl: d.videoUrl }
          : {}),
      };
      setActiveClip(updated);
      saveHistory(history.map((h) => (h.id === updated.id ? updated : h)));
      onNotify('🚀 Published live to your VibeLoop Profile, For You Feed & VL Tube!');
    } catch (err: any) {
      onNotify(err?.message || 'Could not publish video.');
    } finally {
      setPublishing(false);
    }
  };

  const removeFromSaved = (id: string) => {
    const next = savedIds.filter((x) => x !== id);
    setSavedIds(next);
    try {
      localStorage.setItem(WATCH_LATER_KEY, JSON.stringify(next));
    } catch {}
    onNotify('Removed from Saved list.');
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 1360,
        margin: '0 auto',
        padding: '16px 20px 72px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        color: '#F8FAFC',
      }}
    >
      {/* Top Studio Header + Per-User Spending Guard */}
      <div
        style={{
          padding: '18px 22px',
          borderRadius: 18,
          background:
            'linear-gradient(135deg, rgba(16, 185, 129, 0.18), rgba(99, 102, 241, 0.2) 55%, rgba(15, 23, 42, 0.96))',
          border: '1px solid rgba(99, 102, 241, 0.42)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ maxWidth: 760 }}>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 0.8, color: '#6EE7B7', textTransform: 'uppercase' }}>
            Google Gemini Intelligence × Multi-Engine AI Video Production
          </div>
          <h1 style={{ margin: '4px 0 0', fontSize: 23, fontWeight: 900, color: '#FFFFFF' }}>
            🎬 VibeLoop AI Creator Studio &amp; Originals Workbench
          </h1>
          <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 4, lineHeight: 1.45 }}>
            Turn ideas, scripts, and personal photographs into 30–60s cinematic videos, animated stories, AI presenters, and product commercials — then publish straight to your VibeLoop profile.
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Per-User Spending Control Pill */}
          <div
            data-vl-studio-spending-guard="true"
            style={{
              padding: '7px 11px',
              borderRadius: 11,
              background: 'rgba(10, 15, 28, 0.88)',
              border: '1px solid rgba(52, 211, 153, 0.42)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 11.5,
            }}
          >
            <span style={{ fontWeight: 900, color: '#6EE7B7' }}>
              🛡️ Spend Guard: {quota ? `${quota.creditsUsedToday}/${quota.dailyCreditCap}` : `0/1200`} Credits
            </span>
            <select
              aria-label="Daily credit spending cap"
              disabled={updatingCap}
              value={quota?.dailyCreditCap || 1200}
              onChange={(e) => handleUpdateDailyCap(Number(e.target.value))}
              style={{
                padding: '3px 6px',
                borderRadius: 7,
                border: '1px solid #334155',
                background: '#131B2E',
                color: '#E2E8F0',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              <option value={240}>Cap: 240/day</option>
              <option value={600}>Cap: 600/day</option>
              <option value={1200}>Cap: 1,200/day</option>
              <option value={2400}>Cap: 2,400/day</option>
              <option value={4800}>Cap: 4,800/day</option>
            </select>
          </div>

          <button
            type="button"
            data-vl-studio-upgrade-btn="true"
            onClick={() => setShowUpgradeDrawer((v) => !v)}
            style={{
              padding: '8px 13px',
              borderRadius: 10,
              border: '1.5px solid rgba(251, 191, 36, 0.72)',
              background:
                entitlement && entitlement.tier !== 'free'
                  ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(245, 158, 11, 0.22))'
                  : 'linear-gradient(135deg, #F59E0B, #D97706)',
              color: entitlement && entitlement.tier !== 'free' ? '#FDE68A' : '#090D16',
              fontSize: 12,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            {entitlement && entitlement.tier !== 'free'
              ? `⭐ ${entitlement.tierLabel} · ${entitlement.walletCredits.toLocaleString()} Credits`
              : '💳 Upgrade Pro / Buy Credits ($9+)'}
          </button>

          <button
            type="button"
            onClick={() => onSelectView('vl_tube')}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid rgba(239, 68, 68, 0.5)',
              background: 'rgba(239, 68, 68, 0.14)',
              color: '#FCA5A5',
              fontSize: 12,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            📺 Open VL Tube →
          </button>
          <button
            type="button"
            onClick={() => onSelectView('for_you')}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#161C2E',
              color: '#E2E8F0',
              fontSize: 12,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ← Back to For You
          </button>
        </div>
      </div>

      {/* Live Stripe Creator Pro, Business Ad Boost & Studio Credit Packs Drawer */}
      {showUpgradeDrawer && (
        <div
          data-vl-studio-stripe-drawer="true"
          style={{
            padding: 18,
            borderRadius: 16,
            background:
              'linear-gradient(145deg, rgba(15, 23, 42, 0.98), rgba(30, 27, 75, 0.92))',
            border: '1.5px solid rgba(251, 191, 36, 0.55)',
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
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#FDE68A' }}>
                💳 VibeLoop AI Studio Passes &amp; Video Credit Packs — Instant Stripe Activation
              </div>
              <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 2 }}>
                Current Plan: <strong style={{ color: '#6EE7B7' }}>{entitlement?.tierLabel || 'Free Starter'}</strong>
                {entitlement?.walletCredits ? ` · Wallet: ${entitlement.walletCredits.toLocaleString()} VL Credits` : ''}
                {' — '}Upgrade for 1080p Full HD, clean unwatermarked Original Masters, higher daily caps, and live VibeLoop Ad Pod distribution!
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="email"
                value={checkoutEmail}
                onChange={(e) => setCheckoutEmail(e.target.value)}
                placeholder="Receipt email for instant unlock…"
                style={{
                  minWidth: 230,
                  padding: '8px 11px',
                  borderRadius: 9,
                  border: '1px solid #475569',
                  background: '#090E1A',
                  color: '#F8FAFC',
                  fontSize: 12,
                }}
              />
              <button
                type="button"
                onClick={() => setShowUpgradeDrawer(false)}
                style={{
                  padding: '7px 11px',
                  borderRadius: 8,
                  border: '1px solid #334155',
                  background: '#161E31',
                  color: '#CBD5E1',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Close ✕
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(245px, 1fr))',
              gap: 10,
            }}
          >
            {(studioOffers.length > 0
              ? studioOffers
              : ([
                  {
                    id: 'creator_pro',
                    title: 'VibeLoop AI Creator Pro Pass (30 Days)',
                    priceUsd: 19,
                    kind: 'pass',
                    bonusCredits: 2400,
                    unlocksCleanMaster: true,
                    unlocks1080p: true,
                    unlocksAdPodBoost: false,
                    badge: '⭐ Most Popular · Creators',
                    features: [
                      '30–60s Extended 2-Chapter Short Movies & AI Presenters',
                      '1080p Full HD + Clean Unwatermarked Master MP4 Exports',
                      '4,800 Daily Credit Cap + 2,400 Bonus VL Credits Included',
                    ],
                  },
                  {
                    id: 'business_ad_boost',
                    title: 'VibeLoop Business Ad Boost Pass (30 Days)',
                    priceUsd: 49,
                    kind: 'pass',
                    bonusCredits: 6000,
                    unlocksCleanMaster: true,
                    unlocks1080p: true,
                    unlocksAdPodBoost: true,
                    badge: '🚀 Best for Brands & Sellers',
                    features: [
                      'Everything in Creator Pro + 9,600 Daily Credit Cap',
                      'Auto-Distributes Your Commercials Into Live VibeLoop Ad Pods',
                      'Direct Shop / Order CTA Button Linked to Your Product',
                    ],
                  },
                  {
                    id: 'credits_1200',
                    title: '1,200 VL Studio Video Credits Pack',
                    priceUsd: 9,
                    kind: 'credits',
                    bonusCredits: 1200,
                    unlocksCleanMaster: true,
                    unlocks1080p: true,
                    unlocksAdPodBoost: false,
                    badge: '⚡ Instant Top-Up',
                    features: [
                      '+1,200 Permanent VL Credits',
                      'Unlocks 1080p HD & Clean Master Download',
                    ],
                  },
                  {
                    id: 'credits_3600',
                    title: '3,600 VL Studio Video Credits Pack (Save 25%)',
                    priceUsd: 25,
                    kind: 'credits',
                    bonusCredits: 3600,
                    unlocksCleanMaster: true,
                    unlocks1080p: true,
                    unlocksAdPodBoost: false,
                    badge: '💎 Best Credit Value',
                    features: [
                      '+3,600 Permanent VL Credits (Up to 15× 60s Short Movies)',
                      'Unlocks 1080p HD & Clean Unwatermarked Master Exports',
                    ],
                  },
                ] as StudioOfferCard[])
            ).map((offer) => (
              <div
                key={offer.id}
                style={{
                  padding: 13,
                  borderRadius: 13,
                  background: '#0B1120',
                  border:
                    offer.id === 'business_ad_boost'
                      ? '1.5px solid #34D399'
                      : offer.id === 'creator_pro'
                        ? '1.5px solid #818CF8'
                        : '1px solid #293552',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 900, color: '#FBBF24' }}>{offer.badge}</span>
                  <span style={{ fontSize: 16, fontWeight: 900, color: '#FFFFFF' }}>
                    ${offer.priceUsd.toFixed(2)}
                  </span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 900, color: '#F8FAFC' }}>{offer.title}</div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 11, color: '#CBD5E1', lineHeight: 1.45, flex: 1 }}>
                  {offer.features.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={Boolean(checkoutBusyPlan)}
                  onClick={() => handleStartStripeStudioCheckout(offer.id)}
                  style={{
                    marginTop: 4,
                    padding: '9px 12px',
                    borderRadius: 9,
                    border: 'none',
                    background:
                      offer.id === 'business_ad_boost'
                        ? 'linear-gradient(90deg, #10B981, #059669)'
                        : 'linear-gradient(90deg, #6366F1, #8B5CF6)',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 900,
                    cursor: checkoutBusyPlan ? 'wait' : 'pointer',
                  }}
                >
                  {checkoutBusyPlan === offer.id
                    ? 'Opening Stripe…'
                    : `⚡ Pay $${offer.priceUsd.toFixed(2)} via Stripe →`}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mode Switcher Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[
          {
            id: 'ai_video' as const,
            label: '🎬 VibeLoop AI Creator Studio (30–60s · All 8 Categories)',
            accent: '#818CF8',
          },
          {
            id: 'marketplace_influencers' as const,
            label: '🏪 Marketplace, AI Influencers & Bounties (90% Rev Share)',
            accent: '#A78BFA',
          },
          {
            id: 'originals_movie' as const,
            label: '🎥 Originals Multi-Act Movie Studio (Cast Bible)',
            accent: '#FBBF24',
          },
          { id: 'sell' as const, label: '✨ Describe & Sell on VL Market', accent: '#34D399' },
          {
            id: 'orders_saved' as const,
            label: `📦 My Orders & Saved (${savedIds.length + localOrders.length})`,
            accent: '#38BDF8',
          },
        ].map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              style={{
                padding: '10px 16px',
                borderRadius: 12,
                border: active ? `1.5px solid ${t.accent}` : '1px solid #26304A',
                background: active ? 'rgba(30, 41, 72, 0.92)' : '#121726',
                color: active ? '#FFFFFF' : '#94A3B8',
                fontSize: 13,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 0B: PHASE 3 CREATOR MARKETPLACE, AI INFLUENCER CHANNELS & BRAND BOUNTIES */}
      {subTab === 'marketplace_influencers' && (
        <CreatorMarketplaceAndInfluencersHub
          currentPrompt={prompt}
          currentCategory={category}
          currentAspectRatio={aspectRatio}
          currentDuration={duration}
          currentPreviewVideoUrl={activeClip?.videoUrl}
          onNotify={onNotify}
          onLoadTemplateOrInfluencer={(payload) => {
            setCategory(payload.category);
            setAspectRatio(payload.aspectRatio);
            setDuration(payload.duration);
            setPrompt(payload.prompt);
            setStoryboardPlan(null);
            if (payload.avatarUrl) {
              setPhotoDataUrl(payload.avatarUrl);
              setPhotoFileName(payload.sourceLabel);
              setPhotoRole('reference');
            }
            if (payload.promoteProductTitle) {
              setPromoteAsPlatformAd(true);
              setAdProductTitle(payload.promoteProductTitle);
              if (payload.promoteProductPriceUsd != null) {
                setAdProductPriceUsd(String(payload.promoteProductPriceUsd));
              }
            }
            setSubTab('ai_video');
            onNotify(`✨ Loaded ${payload.sourceLabel} into AI Creator Studio!`);
          }}
        />
      )}

      {/* TAB 0: ORIGINALS MULTI-ACT MOVIE STUDIO */}
      {subTab === 'originals_movie' && (
        <VibeLoopOriginalsStudio
          onNotify={onNotify}
          onSelectView={onSelectView}
          onPlayInTube={onPlayInTube}
        />
      )}

      {/* TAB 1: VIBELOOP AI CREATOR STUDIO */}
      {subTab === 'ai_video' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Active Staged Remix Banner (when user clicked ✨ Remix on any video!) */}
          {stagedRemix && (
            <div
              data-vl-active-remix-banner="true"
              style={{
                padding: '11px 15px',
                borderRadius: 13,
                background:
                  'linear-gradient(90deg, rgba(139, 92, 246, 0.24), rgba(16, 185, 129, 0.2))',
                border: '1.5px solid rgba(167, 139, 250, 0.65)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 12.5, color: '#F8FAFC', lineHeight: 1.45 }}>
                <strong style={{ color: '#DDD6FE' }}>✨ Remixing &ldquo;{stagedRemix.sourceTitle}&rdquo;</strong>{' '}
                <span style={{ color: '#A7F3D0' }}>({stagedRemix.sourceCreator})</span> — Customize the twist below, upload your own photo or product, and click <strong>Produce AI Video</strong>!
              </div>
              <button
                type="button"
                onClick={() => setStagedRemix(null)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,0.25)',
                  background: 'rgba(15, 23, 42, 0.7)',
                  color: '#E2E8F0',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Dismiss ✕
              </button>
            </div>
          )}

          {/* 8 Automated Daily AI Originals Channels Strip */}
          {dailyChannels.length > 0 && (
            <div
              data-vl-daily-originals-strip="true"
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                background: '#101628',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ fontSize: 12.5, fontWeight: 900, color: '#7DD3FC' }}>
                  📺 VibeLoop Daily AI Originals Network (8 Automated Signature Series · Watch or Remix Free)
                </div>
                <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>
                  Auto-Scheduled Daily · 100% Native HD
                </span>
              </div>
              <div style={{ display: 'flex', gap: 9, overflowX: 'auto', paddingBottom: 4 }}>
                {dailyChannels.map((ch) => (
                  <div
                    key={ch.id}
                    style={{
                      flex: '0 0 228px',
                      padding: '9px 11px',
                      borderRadius: 11,
                      background: '#0A0F1E',
                      border: '1px solid #23304E',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <div style={{ fontSize: 11.5, fontWeight: 900, color: '#F8FAFC', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {ch.title}
                    </div>
                    <div style={{ fontSize: 10.5, color: '#6EE7B7', fontWeight: 800 }}>
                      {ch.handle} · {ch.cadenceLabel}
                    </div>
                    <div style={{ fontSize: 10.5, color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {ch.latestEpisode?.title || ch.tagline}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                      {ch.latestEpisode?.id && (
                        <button
                          type="button"
                          onClick={() =>
                            onPlayInTube
                              ? onPlayInTube(ch.latestEpisode!.id)
                              : onSelectView('vl_tube')
                          }
                          style={{
                            flex: 1,
                            padding: '5px 7px',
                            borderRadius: 7,
                            border: '1px solid #334155',
                            background: '#172036',
                            color: '#E2E8F0',
                            fontSize: 10.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          ▶ Watch
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setCategory(ch.category);
                          setDuration(ch.category === 'business_ads' ? 30 : 60);
                          setAspectRatio('16:9');
                          setPrompt(
                            ch.latestEpisode?.sampleRemixPrompt ||
                              `Create a fresh ${ch.title} episode: ${ch.tagline}`
                          );
                          setStoryboardPlan(null);
                          onNotify(`✨ Loaded "${ch.title}" template into AI Creator Studio!`);
                        }}
                        style={{
                          flex: 1,
                          padding: '5px 7px',
                          borderRadius: 7,
                          border: '1px solid rgba(167, 139, 250, 0.5)',
                          background: 'rgba(139, 92, 246, 0.18)',
                          color: '#E9D5FF',
                          fontSize: 10.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ✨ Remix
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7 One-Click Creator Goal Launchers */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 8,
            }}
          >
            {QUICK_WORKFLOW_LAUNCHERS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  setCategory(w.category);
                  setDuration(w.duration);
                  setAspectRatio(w.aspect);
                  setPrompt(w.samplePrompt);
                  setStoryboardPlan(null);
                  if (w.focusPhoto) {
                    setPhotoRole('first_frame');
                    window.setTimeout(() => photoInputRef.current?.click(), 80);
                  }
                }}
                style={{
                  padding: '10px 12px',
                  borderRadius: 13,
                  border:
                    category === w.category && duration === w.duration
                      ? '1.5px solid #818CF8'
                      : '1px solid #26314E',
                  background: 'rgba(18, 24, 42, 0.95)',
                  color: '#F8FAFC',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 900, color: '#FFFFFF' }}>
                  {w.icon} {w.title}
                </div>
                <div style={{ fontSize: 11, color: '#94A3B8' }}>{w.subtitle}</div>
              </button>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: 16,
              alignItems: 'start',
            }}
          >
            {/* LEFT COLUMN: 8 Categories + Photo-to-Video + Script + Gemini Director */}
            <div
              style={{
                padding: 18,
                borderRadius: 16,
                background: '#13192B',
                border: '1px solid #26314E',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 900, color: '#FFFFFF' }}>
                1. Choose Your Video Category (All 8 Studio Engines)
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: 6,
                }}
              >
                {CREATOR_CATEGORIES.map((cat) => {
                  const active = cat.id === category;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setCategory(cat.id);
                        setStoryboardPlan(null);
                      }}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 10,
                        border: active ? '1.5px solid #34D399' : '1px solid #2A3656',
                        background: active ? 'rgba(16, 185, 129, 0.16)' : '#0E1424',
                        color: active ? '#FFFFFF' : '#CBD5E1',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: 11.5, fontWeight: 900 }}>
                        {cat.icon} {cat.label}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          color: active ? '#A7F3D0' : '#94A3B8',
                          marginTop: 2,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {cat.tagline}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Starter Templates for Active Category */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>Quick Starters:</span>
                {activeCategoryMeta.presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setPrompt(p.prompt);
                      setAspectRatio(p.aspect);
                      setStoryboardPlan(null);
                    }}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 999,
                      border: '1px solid #334155',
                      background: '#1A2238',
                      color: '#E2E8F0',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Photo-to-Video & Character/Product Photo Reference Uploader */}
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: '#0C1222',
                  border: photoDataUrl ? '1.5px solid #34D399' : '1px dashed #334155',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoUpload}
                  style={{ display: 'none' }}
                />
                {photoDataUrl ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <img
                        src={photoDataUrl}
                        alt="Uploaded reference"
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 8,
                          objectFit: 'cover',
                          border: '1px solid #34D399',
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 900, color: '#6EE7B7' }}>
                          📸 {photoFileName || 'Uploaded Photo Active'}
                        </div>
                        <select
                          value={photoRole}
                          onChange={(e) => setPhotoRole(e.target.value as 'first_frame' | 'reference')}
                          style={{
                            marginTop: 3,
                            padding: '3px 7px',
                            borderRadius: 6,
                            border: '1px solid #334155',
                            background: '#131B2E',
                            color: '#F8FAFC',
                            fontSize: 11,
                          }}
                        >
                          <option value="first_frame">🎬 Photo-to-Video (Animate as Starting Frame)</option>
                          <option value="reference">🧬 Character / Product Consistency Reference</option>
                        </select>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        style={{
                          padding: '5px 9px',
                          borderRadius: 8,
                          border: '1px solid #334155',
                          background: '#1A2238',
                          color: '#E2E8F0',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoDataUrl('');
                          setPhotoFileName('');
                        }}
                        style={{
                          padding: '5px 9px',
                          borderRadius: 8,
                          border: '1px solid rgba(239,68,68,0.4)',
                          background: 'rgba(239,68,68,0.12)',
                          color: '#FCA5A5',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#E2E8F0' }}>
                        📸 Optional: Upload Photograph, Product Photo, or AI Character Portrait
                      </div>
                      <div style={{ fontSize: 11, color: '#94A3B8' }}>
                        Animate a personal photo into video or lock product/character look across scenes
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      style={{
                        padding: '7px 12px',
                        borderRadius: 9,
                        border: '1px solid rgba(129, 140, 248, 0.55)',
                        background: 'rgba(99, 102, 241, 0.18)',
                        color: '#C7D2FE',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      + Upload Photo
                    </button>
                  </>
                )}
              </div>

              {/* Idea / Script Input */}
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (storyboardPlan) setStoryboardPlan(null);
                }}
                placeholder={`Describe your ${activeCategoryMeta.label.replace(/^\d+\.\s*/, '')} idea, story, or ad script — Gemini automatically writes the screenplay, divides it into scenes, adds voiceover & music, and produces your ${duration}s video…`}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: 12,
                  borderRadius: 12,
                  border: '1px solid #334155',
                  background: '#0A0E1A',
                  color: '#F8FAFC',
                  fontSize: 13,
                  lineHeight: 1.5,
                  resize: 'vertical',
                  outline: 'none',
                }}
              />

              {/* Format, 30–60s Default Duration, Quality & Multi-Engine Selector */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 8 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                  Format
                  <select
                    value={aspectRatio}
                    onChange={(e) => {
                      setAspectRatio(e.target.value as '16:9' | '9:16');
                      setStoryboardPlan(null);
                    }}
                    style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12 }}
                  >
                    <option value="9:16">9:16 Vertical (For You / Reels)</option>
                    <option value="16:9">16:9 Widescreen (VL Tube / Cinema)</option>
                  </select>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                  Duration (30–60s Default)
                  <select
                    value={duration}
                    onChange={(e) => {
                      setDuration(Number(e.target.value));
                      setStoryboardPlan(null);
                    }}
                    style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #34D399', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12, fontWeight: 700 }}
                  >
                    <option value={60}>60 seconds (2-Chapter Short Movie)</option>
                    <option value={45}>45 seconds (Extended Multi-Scene)</option>
                    <option value={30}>30 seconds (4-Scene Complete Film/Ad)</option>
                    <option value={20}>20 seconds (2-Scene Story)</option>
                    <option value={15}>15 seconds (Single-Pass Reel)</option>
                    <option value={10}>10 seconds (Fast Teaser)</option>
                  </select>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                  Resolution
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value as '720p' | '1080p')}
                    style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12 }}
                  >
                    <option value="720p">720p HD (Fast)</option>
                    <option value="1080p">1080p Full HD</option>
                  </select>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                  AI Video Engine
                  <select
                    value={videoEngine}
                    onChange={(e) => {
                      const v = e.target.value as 'auto_multi' | 'gemini_omni' | 'kling_cinema';
                      setVideoEngine(v);
                      if (v === 'kling_cinema') setShowKlingPrompts(true);
                    }}
                    style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #818CF8', background: '#0A0E1A', color: '#E0E7FF', fontSize: 12, fontWeight: 700 }}
                  >
                    <option value="auto_multi">⚡ Auto (Gemini + Kling Cinema)</option>
                    <option value="gemini_omni">🎬 Gemini Omni 1.2 (Audio + 60s)</option>
                    <option value="kling_cinema">🎯 Kling AI Motion-First Mode</option>
                  </select>
                </label>
              </div>

              {/* Audio, Optional VibeLoop Watermark & Feed Discovery Toggles */}
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12, color: '#CBD5E1' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="checkbox" checked={withSound} onChange={(e) => setWithSound(e.target.checked)} />
                  <span>
                    🔊 {category === 'ai_presenters' ? 'Presenter Speech & Studio Audio' : 'AI Voiceover, Music & Stereo Sound'}
                  </span>
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={applyVibeLoopWatermark}
                    onChange={(e) => handleToggleOrBuildWatermarkOnActive(e.target.checked)}
                  />
                  <span>🏷️ Optional VibeLoop Watermark on Shared Video (keeps clean master)</span>
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="checkbox" checked={tagAsNewArrival} onChange={(e) => setTagAsNewArrival(e.target.checked)} />
                  <span>✨ Feature in New Arrivals</span>
                </label>
              </div>

              {/* Gemini Director Screenplay, Editable Scenes & Kling-Ready Prompts */}
              {storyboardPlan && (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    background: '#0B1020',
                    border: '1px solid rgba(52, 211, 153, 0.45)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ fontSize: 12, fontWeight: 900, color: '#6EE7B7' }}>
                      🧠 Gemini Director Plan ({storyboardPlan.durationSec}s) · {storyboardPlan.suggestedTitle || storyboardPlan.brandOrSubject}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowKlingPrompts((s) => !s)}
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        border: '1px solid rgba(129, 140, 248, 0.5)',
                        background: 'rgba(99, 102, 241, 0.16)',
                        color: '#C7D2FE',
                        fontSize: 10.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {showKlingPrompts ? 'Hide Kling Scene Prompts' : '🎯 View Kling-Ready Prompts'}
                    </button>
                  </div>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                    <span>Scene 1 [{storyboardPlan.act1Range}] — Opening Hook</span>
                    <input
                      value={storyboardPlan.act1Opening}
                      onChange={(e) => setStoryboardPlan({ ...storyboardPlan, act1Opening: e.target.value })}
                      style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #2A3656', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
                    />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                    <span>Scene 2 [{storyboardPlan.act2Range}] — Story &amp; Detail Development</span>
                    <input
                      value={storyboardPlan.act2Showcase}
                      onChange={(e) => setStoryboardPlan({ ...storyboardPlan, act2Showcase: e.target.value })}
                      style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #2A3656', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
                    />
                  </label>

                  {storyboardPlan.act4Range && (
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                      <span>Scene 3 [{storyboardPlan.act3Range}] — Deep Showcase</span>
                      <input
                        value={storyboardPlan.act3DeepDetails || ''}
                        onChange={(e) => setStoryboardPlan({ ...storyboardPlan, act3DeepDetails: e.target.value })}
                        style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #2A3656', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
                      />
                    </label>
                  )}

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                    <span>
                      {storyboardPlan.partBPlan
                        ? 'Chapter 1 Transition [22–30s] (+ Chapter 2 [30–60s] Climax Ready)'
                        : `${storyboardPlan.act4Range ? `Scene 4 [${storyboardPlan.act4Range}]` : `Scene 3 [${storyboardPlan.act3Range}]`} — Finale & Hero Hold`}
                    </span>
                    <input
                      value={storyboardPlan.act4ClosingResolve || storyboardPlan.act3ClosingResolve || ''}
                      onChange={(e) =>
                        setStoryboardPlan({
                          ...storyboardPlan,
                          act4ClosingResolve: e.target.value,
                          act3ClosingResolve: e.target.value,
                        })
                      }
                      style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #2A3656', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
                    />
                  </label>

                  {storyboardPlan.narrationStyle !== 'cinematic_audio_only' && (
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                      <span>
                        {storyboardPlan.narrationStyle === 'on_camera_presenter'
                          ? '🎙️ On-Camera Presenter Dialogue'
                          : '🎙️ Off-Camera Narration Script'}
                      </span>
                      <input
                        value={storyboardPlan.voiceoverScript}
                        onChange={(e) => setStoryboardPlan({ ...storyboardPlan, voiceoverScript: e.target.value })}
                        style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #2A3656', background: '#11182D', color: '#6EE7B7', fontSize: 11.5, fontWeight: 700 }}
                      />
                    </label>
                  )}

                  {showKlingPrompts && Array.isArray(storyboardPlan.klingReadyPrompts) && (
                    <div
                      style={{
                        padding: 10,
                        borderRadius: 9,
                        background: '#080C18',
                        border: '1px solid rgba(129, 140, 248, 0.35)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 900, color: '#A5B4FC' }}>
                        🎯 Motion-First Kling AI &amp; Multi-Engine Scene Prompts ({storyboardPlan.klingReadyPrompts.length} scenes)
                      </div>
                      {storyboardPlan.klingReadyPrompts.map((kp, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            fontSize: 11,
                            color: '#CBD5E1',
                            background: '#11172A',
                            padding: '6px 8px',
                            borderRadius: 7,
                          }}
                        >
                          <span style={{ flex: 1, lineHeight: 1.35 }}>{kp}</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(kp);
                              onNotify(`Copied Scene ${idx + 1} Kling prompt!`);
                            }}
                            style={{
                              padding: '4px 8px',
                              borderRadius: 6,
                              border: '1px solid #334155',
                              background: '#1E293B',
                              color: '#E2E8F0',
                              fontSize: 10,
                              fontWeight: 800,
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            Copy
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={planning || generating}
                  onClick={handlePreviewStoryboard}
                  style={{
                    padding: '11px 13px',
                    borderRadius: 12,
                    border: '1px solid rgba(129, 140, 248, 0.5)',
                    background: 'rgba(30, 41, 72, 0.88)',
                    color: '#C7D2FE',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: planning || generating ? 'wait' : 'pointer',
                  }}
                >
                  {planning ? '🧠 Gemini Writing…' : `🧠 Plan ${duration}s Script & Scenes (0 Credits)`}
                </button>
                <button
                  type="button"
                  disabled={generating || planning}
                  onClick={handleGenerateVideo}
                  style={{
                    flex: 1,
                    minWidth: 220,
                    padding: '12px 18px',
                    borderRadius: 12,
                    border: 'none',
                    background: generating
                      ? '#334155'
                      : 'linear-gradient(90deg, #6366F1, #10B981)',
                    color: '#FFFFFF',
                    fontSize: 13.5,
                    fontWeight: 900,
                    cursor: generating ? 'wait' : 'pointer',
                  }}
                >
                  {generating
                    ? `🎬 Producing ${duration}s Video…`
                    : `✨ Produce ${duration}s AI Video (${estimatedCredits} Credits) →`}
                </button>
              </div>

              {genStatus && (
                <div
                  style={{
                    padding: '9px 12px',
                    borderRadius: 10,
                    background: '#0B1020',
                    border: '1px solid #2A3656',
                    fontSize: 12,
                    color: genStatus.startsWith('✓')
                      ? '#6EE7B7'
                      : genStatus.startsWith('⚠️')
                        ? '#FCA5A5'
                        : '#93C5FD',
                    fontWeight: 700,
                  }}
                >
                  {genStatus}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Live Studio Preview, Watermark Control, Dual Export & 1-Click Social Publish */}
            <div
              style={{
                padding: 18,
                borderRadius: 16,
                background: '#13192B',
                border: '1px solid #26314E',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ fontSize: 14, fontWeight: 900, color: '#FFFFFF' }}>
                  2. Approval Preview, Watermark &amp; Publish to Profile
                </div>
                {watermarking && (
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#93C5FD' }}>
                    🏷️ Applying watermark…
                  </span>
                )}
              </div>

              {activeClip ? (
                <>
                  <div
                    style={{
                      borderRadius: 14,
                      overflow: 'hidden',
                      background: '#000',
                      border: '1px solid #2A3554',
                      aspectRatio: activeClip.aspectRatio === '9:16' ? '9 / 16' : '16 / 9',
                      maxHeight: 390,
                      margin: '0 auto',
                      width: '100%',
                    }}
                  >
                    <video
                      key={activeClip.videoUrl}
                      src={activeClip.videoUrl}
                      controls
                      autoPlay
                      loop
                      playsInline
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        display: 'block',
                        filter: getVisualEffectCssFilter(postProdState.visualEffect),
                      }}
                    />
                  </div>

                  {activeClip.storyboard?.voiceoverScript && (
                    <div
                      style={{
                        padding: '8px 10px',
                        borderRadius: 9,
                        background: 'rgba(16, 185, 129, 0.1)',
                        border: '1px solid rgba(52, 211, 153, 0.3)',
                        fontSize: 11.5,
                        color: '#A7F3D0',
                        lineHeight: 1.45,
                      }}
                    >
                      <strong>🎙️ Narration ({activeClip.duration}s):</strong> &ldquo;
                      {activeClip.storyboard.voiceoverScript}&rdquo;
                    </div>
                  )}

                  {/* Editable Gemini-Suggested Social Post Caption & Hashtags */}
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, fontWeight: 800, color: '#94A3B8' }}>
                    <span>📝 Social Caption &amp; Hashtags (Auto-generated by Gemini · Editable)</span>
                    <textarea
                      rows={2}
                      value={publishCaption}
                      onChange={(e) => setPublishCaption(e.target.value)}
                      placeholder="Write or edit your caption & #hashtags before publishing to your VibeLoop profile…"
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '8px 10px',
                        borderRadius: 9,
                        border: '1px solid #334155',
                        background: '#0A0E1A',
                        color: '#F8FAFC',
                        fontSize: 12,
                        resize: 'vertical',
                      }}
                    />
                  </label>

                  {/* Business Ad Pod Distribution Option (Business Ad Boost Pass / Business Ads Category) */}
                  {((activeClip.category || category) === 'business_ads' ||
                    entitlement?.adBoostEnabled ||
                    quota?.isAdmin) && (
                    <div
                      style={{
                        padding: '9px 11px',
                        borderRadius: 10,
                        background: 'rgba(16, 185, 129, 0.08)',
                        border: '1px solid rgba(52, 211, 153, 0.35)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 7,
                      }}
                    >
                      <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, fontWeight: 800, color: '#6EE7B7', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={promoteAsPlatformAd}
                          onChange={(e) => {
                            if (e.target.checked && !entitlement?.adBoostEnabled && !quota?.isAdmin) {
                              setShowUpgradeDrawer(true);
                              onNotify('🚀 Unlock live VibeLoop Ad Pod distribution with the Business Ad Boost Pass ($49/mo)!');
                            }
                            setPromoteAsPlatformAd(e.target.checked);
                          }}
                        />
                        <span>🚀 Distribute This Commercial in Live VibeLoop Ad Pods &amp; Shoppable Side Rails</span>
                      </label>
                      {promoteAsPlatformAd && (
                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 6 }}>
                          <input
                            value={adProductTitle}
                            onChange={(e) => setAdProductTitle(e.target.value)}
                            placeholder="Product or Brand Offer Name…"
                            style={{ padding: '6px 9px', borderRadius: 7, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 11.5 }}
                          />
                          <input
                            value={adProductPriceUsd}
                            onChange={(e) => setAdProductPriceUsd(e.target.value)}
                            placeholder="Price USD (e.g. 29.99)"
                            style={{ padding: '6px 9px', borderRadius: 7, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 11.5 }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Publish + Branded Share Download + Clean Creator Master Download */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={publishing}
                      onClick={handlePublishActiveClip}
                      style={{
                        flex: 1,
                        minWidth: 200,
                        padding: '10px 14px',
                        borderRadius: 10,
                        border: 'none',
                        background: '#10B981',
                        color: '#042F2E',
                        fontSize: 12.5,
                        fontWeight: 900,
                        cursor: publishing ? 'wait' : 'pointer',
                      }}
                    >
                      {activeClip.publishedVideoId
                        ? '✓ Published Live to Profile & Feed!'
                        : publishing
                          ? 'Publishing…'
                          : `🚀 Publish ${applyVibeLoopWatermark ? '(Watermarked)' : '(Clean)'} to VibeLoop`}
                    </button>

                    {activeClip.watermarkedVideoUrl && (
                      <a
                        href={activeClip.watermarkedVideoUrl}
                        download={`vibeloop-branded-${activeClip.id}.mp4`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          border: '1px solid rgba(129, 140, 248, 0.5)',
                          background: 'rgba(99, 102, 241, 0.16)',
                          color: '#E0E7FF',
                          fontSize: 12,
                          fontWeight: 800,
                          textDecoration: 'none',
                        }}
                      >
                        🏷️ Share MP4
                      </a>
                    )}

                    {canExportCleanUnwatermarked ? (
                      <a
                        href={activeClip.originalVideoUrl || activeClip.videoUrl}
                        download={`vibeloop-master-${activeClip.id}.mp4`}
                        target="_blank"
                        rel="noreferrer"
                        title="Clean unwatermarked creator master file"
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          border: '1px solid #334155',
                          background: '#1A2238',
                          color: '#F8FAFC',
                          fontSize: 12,
                          fontWeight: 800,
                          textDecoration: 'none',
                        }}
                      >
                        ⬇ Original Master
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUpgradeDrawer(true);
                          onNotify('⭐ Upgrade to Creator Pro ($19) or a $9 Credit Pack to download clean unwatermarked masters!');
                        }}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          border: '1px solid rgba(251, 191, 36, 0.5)',
                          background: 'rgba(245, 158, 11, 0.14)',
                          color: '#FDE68A',
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        🔒 Clean Master (Pro)
                      </button>
                    )}
                  </div>

                  {/* 1-Click Viral Cross-Post Loop (WhatsApp, TikTok/Reels/Shorts, X, Telegram & Remix Link) */}
                  {(() => {
                    const shareLinks = buildViralCrossPostLinks({
                      videoId: activeClip.publishedVideoId || activeClip.id,
                      title:
                        publishCaption ||
                        activeClip.storyboard?.suggestedTitle ||
                        activeClip.prompt,
                      creatorHandle: quota?.username || 'vibeloop',
                    });
                    return (
                      <div
                        data-vl-viral-crosspost-bar="true"
                        style={{
                          padding: '10px 12px',
                          borderRadius: 11,
                          background: '#0A0F1D',
                          border: '1px solid rgba(129, 140, 248, 0.35)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 7,
                        }}
                      >
                        <div style={{ fontSize: 11, fontWeight: 900, color: '#C7D2FE' }}>
                          🌍 1-Click Viral Share &amp; Cross-Post (Every share invites viewers back to noctis.social to Watch or Remix!)
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <a
                            href={shareLinks.whatsappUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              background: 'rgba(34, 197, 94, 0.18)',
                              border: '1px solid rgba(34, 197, 94, 0.5)',
                              color: '#86EFAC',
                              fontSize: 11,
                              fontWeight: 800,
                              textDecoration: 'none',
                            }}
                          >
                            💬 WhatsApp
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(shareLinks.viralCaptionText);
                              const dlUrl = activeClip.watermarkedVideoUrl || activeClip.videoUrl;
                              if (dlUrl) {
                                const a = document.createElement('a');
                                a.href = dlUrl;
                                a.download = `vibeloop-ai-${activeClip.id}.mp4`;
                                a.target = '_blank';
                                a.click();
                              }
                              onNotify(
                                '🎬 Branded MP4 + Viral Caption copied! Ready to drop on TikTok, IG Reels & YouTube Shorts!'
                              );
                            }}
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              background: 'rgba(236, 72, 153, 0.18)',
                              border: '1px solid rgba(236, 72, 153, 0.5)',
                              color: '#F9A8D4',
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            📱 TikTok / Reels / Shorts Kit
                          </button>
                          <a
                            href={shareLinks.xTwitterUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              background: '#182238',
                              border: '1px solid #334155',
                              color: '#E2E8F0',
                              fontSize: 11,
                              fontWeight: 800,
                              textDecoration: 'none',
                            }}
                          >
                            𝕏 Post
                          </a>
                          <a
                            href={shareLinks.telegramUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              background: 'rgba(56, 189, 248, 0.16)',
                              border: '1px solid rgba(56, 189, 248, 0.45)',
                              color: '#7DD3FC',
                              fontSize: 11,
                              fontWeight: 800,
                              textDecoration: 'none',
                            }}
                          >
                            ✈️ Telegram
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(shareLinks.remixDeepLink);
                              onNotify('✨ Copied direct "Remix This Video Free" invite link!');
                            }}
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              background: 'rgba(139, 92, 246, 0.18)',
                              border: '1px solid rgba(167, 139, 250, 0.5)',
                              color: '#DDD6FE',
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            ✨ Copy Remix Link
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </>
              ) : (
                <div
                  style={{
                    minHeight: 260,
                    borderRadius: 14,
                    border: '1px dashed #334155',
                    background: '#0B1020',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 24,
                    textAlign: 'center',
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: 36 }}>🎬</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#E2E8F0' }}>
                    Your 30–60s AI Video Creation Appears Here for Approval
                  </div>
                  <div style={{ fontSize: 12, color: '#94A3B8', maxWidth: 360 }}>
                    Pick any workflow card at the top, upload an optional photo, or enter a script to preview and publish straight to your VibeLoop profile.
                  </div>
                </div>
              )}

              {/* Phase 2 Post-Production Suite: Gemini 3.8 Voice Studio, Multilingual Subtitles, Lyria AI Music & FFmpeg Visual FX */}
              <AiPostProductionToolbar
                activeVideoUrl={activeClip?.originalVideoUrl || activeClip?.videoUrl}
                defaultScript={
                  activeClip?.storyboard?.voiceoverScript ||
                  storyboardPlan?.voiceoverScript ||
                  prompt
                }
                durationSec={activeClip?.duration || duration}
                applyWatermark={applyVibeLoopWatermark}
                onNotify={onNotify}
                onPostProdUpdate={setPostProdState}
                onMasteredVideoReady={({ masteredVideoUrl, cleanGradedUrl }) => {
                  if (!activeClip) return;
                  const updated: GeneratedClipRecord = {
                    ...activeClip,
                    videoUrl: masteredVideoUrl,
                    ...(cleanGradedUrl ? { originalVideoUrl: cleanGradedUrl } : {}),
                    ...(applyVibeLoopWatermark ? { watermarkedVideoUrl: masteredVideoUrl } : {}),
                  };
                  setActiveClip(updated);
                  saveHistory(history.map((h) => (h.id === updated.id ? updated : h)));
                }}
              />

              {history.length > 0 && (
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>
                    Your Creator Video Library ({history.length})
                  </div>
                  <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                    {history.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          setActiveClip(h);
                          setPublishCaption(h.storyboard?.suggestedCaption || h.prompt || '');
                        }}
                        style={{
                          flex: '0 0 164px',
                          padding: 8,
                          borderRadius: 10,
                          border: activeClip?.id === h.id ? '1.5px solid #34D399' : '1px solid #26314E',
                          background: '#0D1323',
                          color: '#E2E8F0',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ fontSize: 10.5, fontWeight: 800, color: '#6EE7B7' }}>
                          {h.aspectRatio} · {h.duration}s {h.watermarkedVideoUrl ? '· 🏷️' : ''}
                        </div>
                        <div style={{ fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
                          {h.storyboard?.suggestedTitle || h.prompt}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DESCRIBE & SELL ON VL MARKET */}
      {subTab === 'sell' && (
        <div style={{ borderRadius: 16, overflow: 'hidden' }}>
          <DescribeAndSellPanel
            onNotify={onNotify}
            onPublished={() => {
              onNotify('🎉 Listing published live to VL Market & Bazaar!');
              onSelectView('market');
            }}
          />
        </div>
      )}

      {/* TAB 3: MY ORDERS & SAVED */}
      {subTab === 'orders_saved' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              padding: 18,
              borderRadius: 16,
              background: '#13192B',
              border: '1px solid #26314E',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
                  📦 Order History, Stripe Receipts &amp; Package Tracking
                </div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                  Track any VL Market or Bazaar Eat order by order ID or checkout email.
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => onSelectView('market')}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 9,
                    border: '1px solid rgba(52, 211, 153, 0.45)',
                    background: 'rgba(16, 185, 129, 0.14)',
                    color: '#6EE7B7',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  🛍️ Shop VL Market
                </button>
                <button
                  type="button"
                  onClick={() => onSelectView('bazaar_eat')}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 9,
                    border: '1px solid rgba(251, 146, 60, 0.45)',
                    background: 'rgba(249, 115, 22, 0.14)',
                    color: '#FDBA74',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  🍽️ Re-Order Bazaar Eat
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                value={trackEmail}
                onChange={(e) => setTrackEmail(e.target.value)}
                placeholder="Enter order # (e.g. ORD-5012) or checkout email…"
                style={{
                  flex: 1,
                  minWidth: 220,
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid #334155',
                  background: '#0A0E1A',
                  color: '#F8FAFC',
                  fontSize: 12.5,
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  const q = trackEmail.trim();
                  if (!q) {
                    setTrackResult('Enter your order ID or email used at Stripe Checkout to check status.');
                    return;
                  }
                  const hit = localOrders.find(
                    (o) =>
                      String(o?.id || '').toLowerCase().includes(q.toLowerCase()) ||
                      String(o?.email || '').toLowerCase().includes(q.toLowerCase())
                  );
                  if (hit) {
                    setTrackResult(`✓ Order ${hit.id} · ${hit.status || 'Confirmed & Processing'} · Total $${Number(hit.total || 0).toFixed(2)}`);
                  } else {
                    setTrackResult(
                      `✓ Receipts & live tracking links for "${q}" are sent immediately from BAZAAR <auth@expediteconsults.com>. Check your inbox or open Bazaar Order Lookup.`
                    );
                  }
                }}
                style={{
                  padding: '9px 16px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#38BDF8',
                  color: '#082F49',
                  fontSize: 12.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                🔍 Track Order
              </button>
            </div>
            {trackResult && (
              <div style={{ fontSize: 12, color: '#7DD3FC', fontWeight: 700 }}>{trackResult}</div>
            )}

            {localOrders.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
                {localOrders.slice(0, 6).map((ord: any, idx: number) => (
                  <div
                    key={ord.id || idx}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: '#0C1222',
                      border: '1px solid #26314E',
                    }}
                  >
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#6EE7B7' }}>
                      {ord.id || `Order #${idx + 1}`} · {ord.status || 'Paid'}
                    </div>
                    <div style={{ fontSize: 12, color: '#E2E8F0', marginTop: 3 }}>
                      {ord.title || ord.summary || 'VL Market Order'}
                    </div>
                    {ord.total != null && (
                      <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 4 }}>
                        Total: ${Number(ord.total).toFixed(2)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div
            style={{
              padding: 18,
              borderRadius: 16,
              background: '#13192B',
              border: '1px solid #26314E',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
              🔖 {savedIds.length > 0 ? `Your Saved Videos & Watch Later (${savedIds.length})` : 'Featured Shoppable Picks to Save & Buy'}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: 12,
              }}
            >
              {savedVideos.map((v: any) => {
                const lp = v?.linkedProduct;
                const isExplicitSaved = savedIds.includes(v.id);
                return (
                  <div
                    key={v.id}
                    style={{
                      borderRadius: 14,
                      overflow: 'hidden',
                      background: '#0D1323',
                      border: '1px solid #232E47',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div
                      onClick={() => (onPlayInTube ? onPlayInTube(v.id) : onSelectView('vl_tube'))}
                      style={{ position: 'relative', aspectRatio: '16 / 9', background: '#000', cursor: 'pointer' }}
                    >
                      {v.videoUrl ? (
                        <video
                          src={v.videoUrl}
                          poster={v.coverUrl || lp?.imageUrl || undefined}
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : null}
                      {lp?.priceUsd != null && Number(lp.priceUsd) > 0 && (
                        <span
                          style={{
                            position: 'absolute',
                            left: 8,
                            bottom: 8,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: 'rgba(16, 185, 129, 0.92)',
                            color: '#042F2E',
                            fontSize: 11,
                            fontWeight: 900,
                          }}
                        >
                          ${Number(lp.priceUsd).toFixed(2)}
                        </span>
                      )}
                    </div>
                    <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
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
                        {lp?.title || v.caption || 'VibeLoop Clip'}
                      </div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                        <button
                          type="button"
                          onClick={() => (onPlayInTube ? onPlayInTube(v.id) : onSelectView('vl_tube'))}
                          style={{
                            flex: 1,
                            padding: '6px 8px',
                            borderRadius: 8,
                            border: '1px solid #334155',
                            background: '#1A2238',
                            color: '#E2E8F0',
                            fontSize: 11.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          ▶ Watch
                        </button>
                        {lp && onOpenProductInMarket && (
                          <button
                            type="button"
                            onClick={() => onOpenProductInMarket(lp)}
                            style={{
                              flex: 1,
                              padding: '6px 8px',
                              borderRadius: 8,
                              border: 'none',
                              background: '#10B981',
                              color: '#042F2E',
                              fontSize: 11.5,
                              fontWeight: 900,
                              cursor: 'pointer',
                            }}
                          >
                            ⚡ Buy Now
                          </button>
                        )}
                        {isExplicitSaved && (
                          <button
                            type="button"
                            onClick={() => removeFromSaved(v.id)}
                            title="Remove from saved"
                            style={{
                              padding: '6px 8px',
                              borderRadius: 8,
                              border: '1px solid #334155',
                              background: '#181E30',
                              color: '#94A3B8',
                              fontSize: 11,
                              cursor: 'pointer',
                            }}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
