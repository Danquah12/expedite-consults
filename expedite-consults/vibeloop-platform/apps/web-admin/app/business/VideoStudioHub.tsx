'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';

export interface VideoStudioHubProps {
  sellerListings: any[];
  linkedAccountsCount: number;
  setLinkedAccountsCount: React.Dispatch<React.SetStateAction<number>>;
  autoPostingEnabled: boolean;
  setAutoPostingEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenSmartVideo: () => void;
  onOpenMediaLibrary: () => void;
  notify: (msg: string) => void;
}

interface LinkedAccountItem {
  handle: string;
  displayName: string;
  role: string;
  followers: string;
  linked: boolean;
  isDefault: boolean;
  shopShowcase: boolean;
}

interface ProductVideoLink {
  id: string;
  videoId: string;
  videoTitle: string;
  creatorHandle: string;
  productId: string;
  productTitle: string;
  productPrice: number;
  productImage: string;
  ctaText: string;
  appearAtSec: number;
  createdAt: string;
}

interface ShoppablePostItem {
  id: string;
  kind: 'video' | 'photo' | 'autopost';
  title: string;
  accountHandle: string;
  productTitle: string;
  productPrice: number;
  mediaUrl: string;
  template: string;
  aspectRatio: string;
  ctaText: string;
  tagsCount: number;
  status: 'Published' | 'Scheduled';
  createdAt: string;
}

interface PhotoTagPin {
  id: string;
  xPct: number;
  yPct: number;
  productTitle: string;
  priceUsd: number;
}

type AcademyLessonId = 'link_products' | 'shoppable_videos' | 'auto_post' | 'shoppable_photos';

const DEFAULT_ACCOUNTS: LinkedAccountItem[] = [
  {
    handle: '@sphera_bazaar',
    displayName: 'SPHERA-BAZAAR Official Store',
    role: 'Primary Brand Account',
    followers: '24.8K',
    linked: false,
    isDefault: true,
    shopShowcase: true,
  },
  {
    handle: '@kasiedu',
    displayName: 'Kwesi Asiedu · Founder Studio',
    role: 'Executive Creator',
    followers: '18.4K',
    linked: false,
    isDefault: false,
    shopShowcase: true,
  },
  {
    handle: '@maya_motion',
    displayName: 'Maya Lin · Product Showcase',
    role: 'Affiliate Creator',
    followers: '41.2K',
    linked: false,
    isDefault: false,
    shopShowcase: true,
  },
  {
    handle: '@studio_nora',
    displayName: 'Nora Vance · Design Director',
    role: 'Creative Lead',
    followers: '15.9K',
    linked: false,
    isDefault: false,
    shopShowcase: false,
  },
  {
    handle: '@alex_builds',
    displayName: 'Alex Rivera · Tech Demos',
    role: 'Tech Reviewer',
    followers: '29.1K',
    linked: false,
    isDefault: false,
    shopShowcase: false,
  },
];

const FALLBACK_PRODUCTS = [
  {
    id: 'demo-dji-mic2',
    title: 'DJI Mic 2 Wireless Studio Microphone Kit',
    priceUsd: 279,
    sku: 'BZR-MIC-01',
    imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=640&q=80',
  },
  {
    id: 'demo-key-light',
    title: 'Elgato Key Light Air Studio LED Panel',
    priceUsd: 99.99,
    sku: 'BZR-LED-02',
    imageUrl: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=640&q=80',
  },
  {
    id: 'demo-sony-zv1f',
    title: 'Sony ZV-1F 4K Creator Vlog Camera',
    priceUsd: 398,
    sku: 'BZR-CAM-03',
    imageUrl: 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=640&q=80',
  },
  {
    id: 'demo-backpack',
    title: 'SPHERA-BAZAAR All-Over Print Creator Backpack',
    priceUsd: 75,
    sku: 'BZR-BAG-04',
    imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=640&q=80',
  },
];

const ACADEMY_LESSONS: Record<
  AcademyLessonId,
  {
    id: AcademyLessonId;
    title: string;
    sub: string;
    icon: string;
    duration: string;
    level: string;
    impactBadge: string;
    overview: string;
    steps: Array<{ title: string; detail: string }>;
    proTips: string[];
    actionLabel: string;
  }
> = {
  link_products: {
    id: 'link_products',
    title: 'Link Products to Video',
    sub: 'How to link products in videos',
    icon: '📱🛍️',
    duration: '3 min guide',
    level: 'Essential',
    impactBadge: '+2.4× Click-to-Cart Rate',
    overview:
      'Attach clickable VibeLoop Shop product anchor cards directly to any new or existing video so viewers can view pricing, pick variants, and check out without ever leaving the 860×496 Studio Stage.',
    steps: [
      {
        title: '1. Select a linked VibeLoop creator account',
        detail: 'Connect at least 1 store or creator account in Step ❶ so your catalog products are authorized to appear as interactive shopping anchors.',
      },
      {
        title: '2. Choose the target video & catalog SKU',
        detail: 'Pick an existing high-performing clip from your VibeLoop feed or upload a new clip, then match the exact SKU shown on screen.',
      },
      {
        title: '3. Set anchor timing & call-to-action pill',
        detail: 'Pin the product badge to pop up right when the item appears in frame (typically 0:03–0:05) with a clear CTA like "Shop Now · Free Delivery".',
      },
    ],
    proTips: [
      'Mention the product verbally within the first 4 seconds so VibeLoop VLC captions reinforce the anchor tag.',
      'Limit each short clip to 1–2 hero products to avoid choice paralysis and maximize checkout conversion.',
    ],
    actionLabel: '🔗 Try It Now: Open Product-to-Video Linker →',
  },
  shoppable_videos: {
    id: 'shoppable_videos',
    title: 'Shoppable Videos',
    sub: 'How to create shoppable videos',
    icon: '🎬🛒',
    duration: '4 min guide',
    level: 'High Impact',
    impactBadge: '+3.1× Watch-to-Purchase',
    overview:
      'Turn product photos and raw clips into high-converting shoppable videos in under 60 seconds using the VibeLoop Video Maker with hooks, captions, price overlays, and instant checkout badges.',
    steps: [
      {
        title: '1. Open with a 2-second visual problem/solution hook',
        detail: 'Show the finished result or product in action immediately—avoid slow logo intros that cause viewers to swipe past.',
      },
      {
        title: '2. Highlight 3 rapid proof points with on-screen captions',
        detail: 'Use auto-generated VLC subtitles and bullet overlays showing durability, price savings, or fast VLEF Express Delivery.',
      },
      {
        title: '3. Close with an anchored product card & urgency cue',
        detail: 'Pair the final 3 seconds with your linked product tag and a live deal badge (e.g., "20% Off Launch Special").',
      },
    ],
    proTips: [
      'Both 16:9 Widescreen (860×496 Stage) and 9:16 Vertical clips auto-adapt in VibeLoop with zero awkward cropping.',
      'Videos between 15 and 35 seconds with clear audio narration average 88%+ completion rate.',
    ],
    actionLabel: '🎬 Try It Now: Launch Shoppable Video Maker →',
  },
  auto_post: {
    id: 'auto_post',
    title: 'Auto-post',
    sub: 'How to use auto-posting',
    icon: '📅🚀',
    duration: '2 min guide',
    level: 'Automation',
    impactBadge: '3× Weekly Consistency',
    overview:
      'Configure your SPHERA-BAZAAR AI Auto-Posting rules once so VibeLoop automatically turns top-selling SKUs, new arrivals, and flash deals into scheduled shoppable posts at peak audience hours.',
    steps: [
      {
        title: '1. Pick your posting cadence & peak window',
        detail: 'Start with 3× weekly or Daily at Peak Hours (11:30 AM & 7:00 PM local audience time) to build algorithmic momentum.',
      },
      {
        title: '2. Select your automatic product feed rule',
        detail: 'Let AI pull from Top Sellers, New Catalog Arrivals, or Active Flash Deals—automatically attaching live inventory prices.',
      },
      {
        title: '3. Enable auto-captions, hashtags & product anchors',
        detail: 'Every queued post ships with synchronized captions, trending discovery hashtags, and a verified checkout anchor link.',
      },
    ],
    proTips: [
      'You stay in full control: pause, edit, or fire any queued post immediately with 1 click.',
      'Stores running consistent auto-posting generate 2.8× more organic discovery impressions within 14 days.',
    ],
    actionLabel: '🤖 Try It Now: Configure AI Auto-Posting →',
  },
  shoppable_photos: {
    id: 'shoppable_photos',
    title: 'Shoppable Photos',
    sub: 'How to create shoppable photos',
    icon: '🖼️🏷️',
    duration: '3 min guide',
    level: 'Quick Win',
    impactBadge: '+68% Swipe Engagement',
    overview:
      'Transform crisp product shots, lifestyle lookbooks, and carousel images into interactive shoppable photos by dropping clickable product price pins directly onto items in the frame.',
    steps: [
      {
        title: '1. Choose or upload a bright, high-resolution product photo',
        detail: 'Clean studio lighting or real lifestyle scenes work best. You can also polish backgrounds or enhance sharpness in VibeLoop Image Studio.',
      },
      {
        title: '2. Click directly on the photo to place interactive price tags',
        detail: 'Place each pin directly on the featured product so shoppers can tap the tag to see the SKU price and add to cart.',
      },
      {
        title: '3. Publish to VibeLoop Shop & Media Library',
        detail: 'Share your tagged photo post straight to your linked account feed or open it in Image Studio for advanced 40-tool editing.',
      },
    ],
    proTips: [
      'Use 1–3 spaced-out product pins per photo so tags never overlap on mobile screens.',
      'Pair shoppable photos with a promo code (like CREATOR15 or BAZAAR10) in the caption to lift first-time buyer conversion.',
    ],
    actionLabel: '🖼️ Try It Now: Open Shoppable Photo Studio →',
  },
};

export function VideoStudioHub({
  sellerListings,
  linkedAccountsCount,
  setLinkedAccountsCount,
  autoPostingEnabled,
  setAutoPostingEnabled,
  onOpenSmartVideo,
  onOpenMediaLibrary,
  notify,
}: VideoStudioHubProps) {
  const catalogProducts = useMemo(
    () => (sellerListings.length > 0 ? sellerListings : FALLBACK_PRODUCTS),
    [sellerListings]
  );

  // Dropdown menus
  const [postMenuOpen, setPostMenuOpen] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);

  // Active modals
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showAutoPostModal, setShowAutoPostModal] = useState(false);
  const [showVideoMakerModal, setShowVideoMakerModal] = useState(false);
  const [showLinkProductModal, setShowLinkProductModal] = useState(false);
  const [showShoppablePhotoModal, setShowShoppablePhotoModal] = useState(false);
  const [activeAcademyId, setActiveAcademyId] = useState<AcademyLessonId | null>(null);

  // Linked accounts state
  const [accounts, setAccounts] = useState<LinkedAccountItem[]>(DEFAULT_ACCOUNTS);
  const [customHandleInput, setCustomHandleInput] = useState('');

  // Auto-posting configuration state
  const [autoCadence, setAutoCadence] = useState<'daily_peak' | 'three_weekly' | 'twice_daily'>('daily_peak');
  const [autoProductRule, setAutoProductRule] = useState<'top_sellers' | 'new_arrivals' | 'flash_deals'>('top_sellers');
  const [autoCaptions, setAutoCaptions] = useState(true);
  const [autoTagProducts, setAutoTagProducts] = useState(true);

  // Academy progress state
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});

  // Live Feed videos for Product-to-Video Linker
  const [feedVideos, setFeedVideos] = useState<any[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState('');
  const [selectedLinkProductId, setSelectedLinkProductId] = useState('');
  const [linkCtaText, setLinkCtaText] = useState('Shop Now · Free Delivery');
  const [linkAppearSec, setLinkAppearSec] = useState(3);
  const [productVideoLinks, setProductVideoLinks] = useState<ProductVideoLink[]>([]);

  // Shoppable Video Maker state
  const [vmProductId, setVmProductId] = useState('');
  const [vmTemplate, setVmTemplate] = useState<
    'unboxing' | 'flash_deal' | 'feature_3pt' | 'creator_review'
  >('unboxing');
  const [vmAspect, setVmAspect] = useState<'16:9 Widescreen' | '9:16 Vertical'>('16:9 Widescreen');
  const [vmHookText, setVmHookText] = useState('');
  const [vmCtaText, setVmCtaText] = useState('Shop Now');
  const [vmUploadedMedia, setVmUploadedMedia] = useState<string | null>(null);
  const [vmGenerating, setVmGenerating] = useState(false);
  const [vmPreviewReady, setVmPreviewReady] = useState(false);
  const vmFileRef = useRef<HTMLInputElement | null>(null);

  // Shoppable Photo Studio state
  const [spProductId, setSpProductId] = useState('');
  const [spImageUrl, setSpImageUrl] = useState('');
  const [spCaption, setSpCaption] = useState('Tap any product pin below to shop directly from SPHERA-BAZAAR ✨');
  const [spPins, setSpPins] = useState<PhotoTagPin[]>([]);
  const spFileRef = useRef<HTMLInputElement | null>(null);

  // Published shoppable posts history
  const [publishedPosts, setPublishedPosts] = useState<ShoppablePostItem[]>([]);

  // Hydrate persisted Video Studio state (localStorage + cross-device DB sync)
  useEffect(() => {
    try {
      const savedAcc = localStorage.getItem('vl_biz_linked_accounts_v1');
      if (savedAcc) {
        const parsed = JSON.parse(savedAcc);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setAccounts(parsed);
          setLinkedAccountsCount(parsed.filter((a: LinkedAccountItem) => a.linked).length);
        }
      }
      const savedAuto = localStorage.getItem('vl_biz_autopost_v1');
      if (savedAuto) {
        const parsed = JSON.parse(savedAuto);
        if (typeof parsed.enabled === 'boolean') setAutoPostingEnabled(parsed.enabled);
        if (parsed.cadence) setAutoCadence(parsed.cadence);
        if (parsed.rule) setAutoProductRule(parsed.rule);
        if (typeof parsed.captions === 'boolean') setAutoCaptions(parsed.captions);
        if (typeof parsed.tagProducts === 'boolean') setAutoTagProducts(parsed.tagProducts);
      }
      const savedSteps = localStorage.getItem('vl_biz_academy_steps_v1');
      if (savedSteps) setCompletedSteps(JSON.parse(savedSteps));

      const savedLinks = localStorage.getItem('vl_biz_product_video_links_v1');
      if (savedLinks) setProductVideoLinks(JSON.parse(savedLinks));

      const savedPosts = localStorage.getItem('vl_biz_shoppable_posts_v1');
      if (savedPosts) setPublishedPosts(JSON.parse(savedPosts));
    } catch {}

    // Cross-device server hydration
    fetch('/api/v1/market', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const bs = d?.businessState;
        if (!bs || typeof bs !== 'object') return;
        if (Array.isArray(bs.linkedAccounts) && bs.linkedAccounts.length > 0) {
          setAccounts(bs.linkedAccounts);
          setLinkedAccountsCount(bs.linkedAccounts.filter((a: LinkedAccountItem) => a.linked).length);
          try { localStorage.setItem('vl_biz_linked_accounts_v1', JSON.stringify(bs.linkedAccounts)); } catch {}
        }
        if (bs.autoPostConfig && typeof bs.autoPostConfig === 'object') {
          if (typeof bs.autoPostConfig.enabled === 'boolean') setAutoPostingEnabled(bs.autoPostConfig.enabled);
          if (bs.autoPostConfig.cadence) setAutoCadence(bs.autoPostConfig.cadence);
          if (bs.autoPostConfig.rule) setAutoProductRule(bs.autoPostConfig.rule);
          if (typeof bs.autoPostConfig.captions === 'boolean') setAutoCaptions(bs.autoPostConfig.captions);
          if (typeof bs.autoPostConfig.tagProducts === 'boolean') setAutoTagProducts(bs.autoPostConfig.tagProducts);
        }
        if (Array.isArray(bs.productVideoLinks) && bs.productVideoLinks.length > 0) {
          setProductVideoLinks(bs.productVideoLinks);
          try { localStorage.setItem('vl_biz_product_video_links_v1', JSON.stringify(bs.productVideoLinks)); } catch {}
        }
        if (Array.isArray(bs.shoppablePosts) && bs.shoppablePosts.length > 0) {
          setPublishedPosts(bs.shoppablePosts);
          try { localStorage.setItem('vl_biz_shoppable_posts_v1', JSON.stringify(bs.shoppablePosts)); } catch {}
        }
      })
      .catch(() => {});
  }, [setAutoPostingEnabled, setLinkedAccountsCount]);

  const syncBusinessState = (patch: Record<string, any>) => {
    fetch('/api/v1/market', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save_business_state', patch }),
    }).catch(() => {});
  };

  // Keep default product selections initialized
  useEffect(() => {
    if (catalogProducts.length > 0) {
      const first = catalogProducts[0];
      if (!vmProductId) {
        setVmProductId(first.id);
        setVmHookText(`Meet ${first.title} — Studio quality delivered fast from SPHERA-BAZAAR!`);
      }
      if (!selectedLinkProductId) setSelectedLinkProductId(first.id);
      if (!spProductId) {
        setSpProductId(first.id);
        setSpImageUrl(first.imageUrl || FALLBACK_PRODUCTS[0].imageUrl);
        setSpPins([
          {
            id: 'pin-initial',
            xPct: 52,
            yPct: 48,
            productTitle: first.title,
            priceUsd: Number(first.priceUsd || 49),
          },
        ]);
      }
    }
  }, [catalogProducts, selectedLinkProductId, spProductId, vmProductId]);

  // Fetch live VibeLoop feed videos when Product-to-Video Linker opens
  useEffect(() => {
    if (!showLinkProductModal || feedVideos.length > 0) return;
    fetch('/api/v1/feed?mode=for_you', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const items = Array.isArray(d?.items) ? d.items : [];
        if (items.length > 0) {
          setFeedVideos(items.slice(0, 12));
          setSelectedVideoId(items[0].id);
        } else {
          const fallbackVids = [
            { id: 'vid-studio-1', creatorUsername: 'kasiedu', caption: 'SPHERA-BAZAAR Studio Unboxing & Creator Gear Demo' },
            { id: 'vid-studio-2', creatorUsername: 'maya_motion', caption: '3-Point LED Key Light Setup for 4K Broadcasts' },
            { id: 'vid-studio-3', creatorUsername: 'studio_nora', caption: 'Minimalist Creator Desk Tour & Audio Chain' },
          ];
          setFeedVideos(fallbackVids);
          setSelectedVideoId(fallbackVids[0].id);
        }
      })
      .catch(() => {
        const fallbackVids = [
          { id: 'vid-studio-1', creatorUsername: 'kasiedu', caption: 'SPHERA-BAZAAR Studio Unboxing & Creator Gear Demo' },
          { id: 'vid-studio-2', creatorUsername: 'maya_motion', caption: '3-Point LED Key Light Setup for 4K Broadcasts' },
        ];
        setFeedVideos(fallbackVids);
        setSelectedVideoId(fallbackVids[0].id);
      });
  }, [showLinkProductModal, feedVideos.length]);

  const persistAccounts = (next: LinkedAccountItem[]) => {
    setAccounts(next);
    const count = next.filter((a) => a.linked).length;
    setLinkedAccountsCount(count);
    try {
      localStorage.setItem('vl_biz_linked_accounts_v1', JSON.stringify(next));
    } catch {}
    syncBusinessState({ linkedAccounts: next });
  };

  const toggleLinkAccount = (handle: string) => {
    const currentLinked = accounts.filter((a) => a.linked).length;
    const target = accounts.find((a) => a.handle === handle);
    if (!target) return;
    if (!target.linked && currentLinked >= 5) {
      notify('⚠️ Maximum 5 linked VibeLoop accounts reached. Unlink one first.');
      return;
    }
    const next = accounts.map((a) =>
      a.handle === handle ? { ...a, linked: !a.linked } : a
    );
    persistAccounts(next);
    notify(
      !target.linked
        ? `✓ Linked ${handle} to SPHERA-BAZAAR Video Studio!`
        : `Unlinked ${handle} from Video Studio.`
    );
  };

  const setDefaultAccount = (handle: string) => {
    const next = accounts.map((a) => ({
      ...a,
      isDefault: a.handle === handle,
      linked: a.handle === handle ? true : a.linked,
    }));
    persistAccounts(next);
    notify(`★ Set ${handle} as default posting account!`);
  };

  const handleAddCustomAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = customHandleInput.trim().replace(/^@+/, '');
    if (!raw) return;
    const handle = `@${raw}`;
    if (accounts.some((a) => a.handle.toLowerCase() === handle.toLowerCase())) {
      const next = accounts.map((a) =>
        a.handle.toLowerCase() === handle.toLowerCase() ? { ...a, linked: true } : a
      );
      persistAccounts(next);
      setCustomHandleInput('');
      notify(`✓ Linked ${handle} to Video Studio!`);
      return;
    }
    const currentLinked = accounts.filter((a) => a.linked).length;
    if (currentLinked >= 5) {
      notify('⚠️ You can link up to 5 accounts.');
      return;
    }
    const next: LinkedAccountItem[] = [
      {
        handle,
        displayName: `${raw} · Creator Channel`,
        role: 'Linked Store Creator',
        followers: 'New',
        linked: true,
        isDefault: currentLinked === 0,
        shopShowcase: true,
      },
      ...accounts,
    ];
    persistAccounts(next);
    setCustomHandleInput('');
    notify(`✓ Connected new VibeLoop account ${handle}!`);
  };

  const defaultPostingAccount =
    accounts.find((a) => a.linked && a.isDefault)?.handle ||
    accounts.find((a) => a.linked)?.handle ||
    '@sphera_bazaar';

  const saveAutoPostConfig = (nextEnabled: boolean) => {
    setAutoPostingEnabled(nextEnabled);
    const cfg = {
      enabled: nextEnabled,
      cadence: autoCadence,
      rule: autoProductRule,
      captions: autoCaptions,
      tagProducts: autoTagProducts,
    };
    try {
      localStorage.setItem('vl_biz_autopost_v1', JSON.stringify(cfg));
    } catch {}
    syncBusinessState({ autoPostConfig: cfg });
    notify(
      nextEnabled
        ? `✓ AI Auto-Posting enabled for ${defaultPostingAccount} (${
            autoCadence === 'daily_peak'
              ? 'Daily at Peak Hours'
              : autoCadence === 'twice_daily'
              ? 'Twice Daily'
              : '3× Weekly'
          })!`
        : 'AI Auto-Posting paused.'
    );
  };

  const appendPublishedPost = (post: ShoppablePostItem) => {
    setPublishedPosts((prev) => {
      const next = [post, ...prev].slice(0, 20);
      try {
        localStorage.setItem('vl_biz_shoppable_posts_v1', JSON.stringify(next));
      } catch {}
      syncBusinessState({ shoppablePosts: next });
      return next;
    });
  };

  const handleRunInstantAutoPost = () => {
    const prod = catalogProducts[0] || FALLBACK_PRODUCTS[0];
    const post: ShoppablePostItem = {
      id: `auto-${Date.now().toString(36)}`,
      kind: 'autopost',
      title: `AI Auto-Post: ${prod.title}`,
      accountHandle: defaultPostingAccount,
      productTitle: prod.title,
      productPrice: Number(prod.priceUsd || 49),
      mediaUrl: prod.imageUrl || FALLBACK_PRODUCTS[0].imageUrl,
      template: autoProductRule === 'flash_deals' ? 'Flash Deal Spotlight' : 'AI Peak-Hour Reel',
      aspectRatio: '16:9 Widescreen',
      ctaText: 'Shop Now · VLEF Express',
      tagsCount: 1,
      status: 'Published',
      createdAt: 'Just now',
    };
    appendPublishedPost(post);
    saveAutoPostConfig(true);
    notify(`🚀 AI Auto-Post published "${prod.title}" to ${defaultPostingAccount}!`);
  };

  const handleSaveProductVideoLink = () => {
    const vid = feedVideos.find((v) => v.id === selectedVideoId) || feedVideos[0];
    const prod = catalogProducts.find((p) => p.id === selectedLinkProductId) || catalogProducts[0];
    if (!vid || !prod) return;
    const newLink: ProductVideoLink = {
      id: `pvl-${Date.now().toString(36)}`,
      videoId: vid.id,
      videoTitle: vid.caption || 'VibeLoop Studio Video',
      creatorHandle: `@${vid.creatorUsername || 'sphera_bazaar'}`,
      productId: prod.id,
      productTitle: prod.title,
      productPrice: Number(prod.priceUsd || 49),
      productImage: prod.imageUrl || FALLBACK_PRODUCTS[0].imageUrl,
      ctaText: linkCtaText.trim() || 'Shop Now',
      appearAtSec: linkAppearSec,
      createdAt: 'Just now',
    };
    setProductVideoLinks((prev) => {
      const next = [newLink, ...prev].slice(0, 20);
      try {
        localStorage.setItem('vl_biz_product_video_links_v1', JSON.stringify(next));
      } catch {}
      syncBusinessState({ productVideoLinks: next });
      return next;
    });
    notify(`🔗 Linked "${prod.title}" ($${Number(prod.priceUsd || 49).toFixed(2)}) to @${vid.creatorUsername || 'sphera_bazaar'}'s video!`);
    setShowLinkProductModal(false);
  };

  const handleGenerateShoppableVideo = () => {
    setVmGenerating(true);
    setVmPreviewReady(false);
    setTimeout(() => {
      setVmGenerating(false);
      setVmPreviewReady(true);
      notify('✨ AI Shoppable Video generated and ready to preview or publish!');
    }, 650);
  };

  const handlePublishGeneratedVideo = () => {
    const prod = catalogProducts.find((p) => p.id === vmProductId) || catalogProducts[0];
    const post: ShoppablePostItem = {
      id: `vid-${Date.now().toString(36)}`,
      kind: 'video',
      title: vmHookText.trim() || `Shoppable Showcase: ${prod.title}`,
      accountHandle: defaultPostingAccount,
      productTitle: prod.title,
      productPrice: Number(prod.priceUsd || 49),
      mediaUrl: vmUploadedMedia || prod.imageUrl || FALLBACK_PRODUCTS[0].imageUrl,
      template:
        vmTemplate === 'unboxing'
          ? 'Product Unboxing'
          : vmTemplate === 'flash_deal'
          ? 'Flash Deal 20% Off'
          : vmTemplate === 'feature_3pt'
          ? '3-Point Breakdown'
          : 'Creator Review',
      aspectRatio: vmAspect,
      ctaText: vmCtaText.trim() || 'Shop Now',
      tagsCount: 1,
      status: 'Published',
      createdAt: 'Just now',
    };
    appendPublishedPost(post);
    setShowVideoMakerModal(false);
    setVmPreviewReady(false);
    notify(`🎬 Published shoppable video for "${prod.title}" to ${defaultPostingAccount} & Media Library!`);
  };

  const handlePhotoCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(10, Math.min(90, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const yPct = Math.max(12, Math.min(88, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    const prod = catalogProducts.find((p) => p.id === spProductId) || catalogProducts[0];
    setSpPins((prev) => [
      ...prev.slice(-4),
      {
        id: `pin-${Date.now().toString(36)}`,
        xPct,
        yPct,
        productTitle: prod.title,
        priceUsd: Number(prod.priceUsd || 49),
      },
    ]);
    notify(`🏷️ Pinned "${prod.title}" ($${Number(prod.priceUsd || 49).toFixed(0)}) onto photo!`);
  };

  const handlePublishShoppablePhoto = () => {
    const prod = catalogProducts.find((p) => p.id === spProductId) || catalogProducts[0];
    const post: ShoppablePostItem = {
      id: `photo-${Date.now().toString(36)}`,
      kind: 'photo',
      title: spCaption.trim() || `Shoppable Photo: ${prod.title}`,
      accountHandle: defaultPostingAccount,
      productTitle: prod.title,
      productPrice: Number(prod.priceUsd || 49),
      mediaUrl: spImageUrl || prod.imageUrl || FALLBACK_PRODUCTS[0].imageUrl,
      template: 'Interactive Tagged Photo',
      aspectRatio: '4:5 Shoppable Photo',
      ctaText: `${spPins.length || 1} Product Tag${spPins.length === 1 ? '' : 's'}`,
      tagsCount: spPins.length || 1,
      status: 'Published',
      createdAt: 'Just now',
    };
    appendPublishedPost(post);
    setShowShoppablePhotoModal(false);
    notify(`🖼️ Published Shoppable Photo with ${spPins.length || 1} product tag(s) to ${defaultPostingAccount}!`);
  };

  const toggleAcademyStep = (lessonId: AcademyLessonId, stepIdx: number) => {
    const key = `${lessonId}:${stepIdx}`;
    setCompletedSteps((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('vl_biz_academy_steps_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const getLessonCompletionCount = (lessonId: AcademyLessonId) => {
    const lesson = ACADEMY_LESSONS[lessonId];
    return lesson.steps.filter((_, idx) => Boolean(completedSteps[`${lessonId}:${idx}`])).length;
  };

  const launchAcademyTool = (lessonId: AcademyLessonId) => {
    setActiveAcademyId(null);
    if (lessonId === 'link_products') {
      setShowLinkProductModal(true);
    } else if (lessonId === 'shoppable_videos') {
      setShowVideoMakerModal(true);
    } else if (lessonId === 'auto_post') {
      setShowAutoPostModal(true);
    } else if (lessonId === 'shoppable_photos') {
      setShowShoppablePhotoModal(true);
    }
  };

  const activeVmProduct = catalogProducts.find((p) => p.id === vmProductId) || catalogProducts[0];

  return (
    <div style={{ maxWidth: 1020, margin: '0 auto' }}>
      {/* Top Bar: Title + Working "Post on VibeLoop ▾" Dropdown */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
          position: 'relative',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Video Studio</h1>
          {(linkedAccountsCount > 0 || publishedPosts.length > 0 || productVideoLinks.length > 0) && (
            <div style={{ fontSize: 12, color: '#0F766E', fontWeight: 700, marginTop: 3 }}>
              Active Channel: <strong>{defaultPostingAccount}</strong> · {publishedPosts.length} Shoppable Posts ·{' '}
              {productVideoLinks.length} Linked Product Tags
            </div>
          )}
        </div>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            data-vl-post-dropdown-btn="true"
            onClick={() => {
              setPostMenuOpen((o) => !o);
              setCreateMenuOpen(false);
            }}
            style={{
              ...tealBtn,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            Post on VibeLoop ▾
          </button>

          {postMenuOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 6px)',
                width: 260,
                background: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: 12,
                boxShadow: '0 14px 36px rgba(15, 23, 42, 0.16)',
                padding: 6,
                zIndex: 60,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setPostMenuOpen(false);
                  setShowVideoMakerModal(true);
                }}
                style={menuItemBtn}
              >
                <span>🎬</span> Create &amp; Post Shoppable Video
              </button>
              <button
                type="button"
                onClick={() => {
                  setPostMenuOpen(false);
                  setShowShoppablePhotoModal(true);
                }}
                style={menuItemBtn}
              >
                <span>🖼️</span> Create Shoppable Photo Post
              </button>
              <button
                type="button"
                onClick={() => {
                  setPostMenuOpen(false);
                  setShowLinkProductModal(true);
                }}
                style={menuItemBtn}
              >
                <span>🔗</span> Link Product to Existing Video
              </button>
              <button
                type="button"
                onClick={() => {
                  setPostMenuOpen(false);
                  setShowAutoPostModal(true);
                }}
                style={menuItemBtn}
              >
                <span>🤖</span> Configure AI Auto-Posting
              </button>
              <div style={{ height: 1, background: '#E5E7EB', margin: '4px 6px' }} />
              <Link
                href="/"
                style={{ ...menuItemBtn, textDecoration: 'none', color: '#0D9488' }}
              >
                <span>▶</span> Open VibeLoop Feed →
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Box 1: Start your content creation journey in 4 simple steps */}
      <div style={{ ...cardStyle, marginBottom: 18 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 800 }}>
            Start your content creation journey in 4 simple steps
          </div>
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              color: '#0F766E',
              background: '#CCFBF1',
              padding: '3px 10px',
              borderRadius: 999,
            }}
          >
            {[
              linkedAccountsCount > 0,
              publishedPosts.length > 0 || productVideoLinks.length > 0,
              autoPostingEnabled,
              Object.values(completedSteps).some(Boolean),
            ].filter(Boolean).length}
            /4 steps completed
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 14,
          }}
        >
          {/* Step 1: Link your VibeLoop account */}
          <div style={stepCardStyle}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#0D9488', marginBottom: 8 }}>
                ❶ Link your VibeLoop account
              </div>
              <div style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.45 }}>
                🔗 Choose the account you want to post from.
              </div>
              {linkedAccountsCount > 0 && (
                <div style={{ fontSize: 11.5, color: '#0F766E', fontWeight: 700, marginTop: 6 }}>
                  Active: {defaultPostingAccount}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: 5,
                  background: linkedAccountsCount > 0 ? '#CCFBF1' : '#FEF3C7',
                  color: linkedAccountsCount > 0 ? '#0F766E' : '#B45309',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                Linked accounts {linkedAccountsCount}/5
              </span>
              <button
                type="button"
                data-vl-link-account-btn="true"
                onClick={() => setShowLinkModal(true)}
                style={tealBtn}
              >
                {linkedAccountsCount > 0 ? 'Manage' : 'Link'}
              </button>
            </div>
          </div>

          {/* Step 2: Create shoppable content (Working Dropdown Menu) */}
          <div style={{ ...stepCardStyle, position: 'relative' }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#374151', marginBottom: 8 }}>
                ❷ Create shoppable content
              </div>
              <div style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.45 }}>
                🎬 Use AI tools to quickly create videos and photos for posting.
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11, color: '#6B7280', fontWeight: 600 }}>
                {publishedPosts.length > 0 ? `${publishedPosts.length} created` : 'Video & Photo AI'}
              </span>
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  data-vl-create-content-btn="true"
                  onClick={() => {
                    setCreateMenuOpen((o) => !o);
                    setPostMenuOpen(false);
                  }}
                  style={grayBtn}
                >
                  Create ▾
                </button>
                {createMenuOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 6px)',
                      width: 245,
                      background: '#FFFFFF',
                      border: '1px solid #E5E7EB',
                      borderRadius: 11,
                      boxShadow: '0 14px 36px rgba(15, 23, 42, 0.16)',
                      padding: 6,
                      zIndex: 60,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCreateMenuOpen(false);
                        setShowVideoMakerModal(true);
                      }}
                      style={menuItemBtn}
                    >
                      <span>🎬</span> AI Shoppable Video Maker
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreateMenuOpen(false);
                        setShowShoppablePhotoModal(true);
                      }}
                      style={menuItemBtn}
                    >
                      <span>🖼️</span> Shoppable Photo Creator
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreateMenuOpen(false);
                        setShowLinkProductModal(true);
                      }}
                      style={menuItemBtn}
                    >
                      <span>🔗</span> Link Products to Video
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreateMenuOpen(false);
                        onOpenSmartVideo();
                      }}
                      style={menuItemBtn}
                    >
                      <span>✨</span> Open Full AI Video Workspace
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Step 3: Turn on auto-posting (optional) */}
          <div style={stepCardStyle}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#374151', marginBottom: 8 }}>
                ❸ Turn on auto-posting (optional)
              </div>
              <div style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.45 }}>
                🤖 Set your posting preferences once and let AI take care of the rest.
              </div>
              {autoPostingEnabled && (
                <div style={{ fontSize: 11.5, color: '#0F766E', fontWeight: 700, marginTop: 6 }}>
                  Active:{' '}
                  {autoCadence === 'daily_peak'
                    ? 'Daily at Peak Hours'
                    : autoCadence === 'twice_daily'
                    ? 'Twice Daily'
                    : '3× Weekly'}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: autoPostingEnabled ? '#0F766E' : '#6B7280',
                }}
              >
                {autoPostingEnabled ? '● Running' : 'Paused'}
              </span>
              <button
                type="button"
                data-vl-autopost-btn="true"
                onClick={() => setShowAutoPostModal(true)}
                style={autoPostingEnabled ? tealBtn : grayBtn}
              >
                {autoPostingEnabled ? '✓ Auto-post ON' : 'Turn on'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Box 2: Generate and post content faster with our tools */}
      <div style={{ ...cardStyle, marginBottom: 18 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 800 }}>
            Generate and post content faster with our tools
          </div>
          <button
            type="button"
            onClick={onOpenSmartVideo}
            style={{
              background: 'none',
              border: 'none',
              color: '#0D9488',
              fontSize: 12.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Open AI Video Workspace →
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {/* Primary Video Maker tool card */}
          <div
            data-vl-tool-video-maker="true"
            onClick={() => setShowVideoMakerModal(true)}
            style={toolCardStyle}
          >
            <div>
              <div style={{ fontSize: 18, color: '#0D9488', marginBottom: 6 }}>▶️</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#111827' }}>Video maker</div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 3, lineHeight: 1.4 }}>
                Use your assets to create shoppable videos.
              </div>
            </div>
            <img
              src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=140&q=80"
              alt="Video maker"
              style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
            />
          </div>

          {/* Product-to-Video Linker tool card */}
          <div
            onClick={() => setShowLinkProductModal(true)}
            style={toolCardStyle}
          >
            <div>
              <div style={{ fontSize: 18, color: '#0D9488', marginBottom: 6 }}>🔗</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#111827' }}>Product Linker</div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 3, lineHeight: 1.4 }}>
                Pin clickable catalog SKUs to any feed clip.
              </div>
            </div>
            <img
              src="https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=140&q=80"
              alt="Product Linker"
              style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
            />
          </div>

          {/* Shoppable Photo Studio tool card */}
          <div
            onClick={() => setShowShoppablePhotoModal(true)}
            style={toolCardStyle}
          >
            <div>
              <div style={{ fontSize: 18, color: '#0D9488', marginBottom: 6 }}>🖼️</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#111827' }}>Shoppable Photos</div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 3, lineHeight: 1.4 }}>
                Tag product prices directly on studio photos.
              </div>
            </div>
            <img
              src="https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=140&q=80"
              alt="Shoppable Photos"
              style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
            />
          </div>
        </div>
      </div>

      {/* Live Activity Strip (appears automatically once you publish posts or link products) */}
      {(publishedPosts.length > 0 || productVideoLinks.length > 0) && (
        <div style={{ ...cardStyle, marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#111827' }}>
              ✓ Active Shoppable Content &amp; Linked Video Tags ({publishedPosts.length + productVideoLinks.length})
            </div>
            <button
              type="button"
              onClick={onOpenMediaLibrary}
              style={{ background: 'none', border: 'none', color: '#0D9488', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}
            >
              View in Media Library →
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
            {publishedPosts.slice(0, 3).map((post) => (
              <div
                key={post.id}
                style={{
                  padding: 10,
                  borderRadius: 10,
                  border: '1px solid #E5E7EB',
                  background: '#F9FAFB',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <img
                  src={post.mediaUrl}
                  alt={post.title}
                  style={{ width: 46, height: 46, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 800,
                      color: '#111827',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {post.kind === 'photo' ? '🖼️' : post.kind === 'autopost' ? '🤖' : '🎬'} {post.title}
                  </div>
                  <div style={{ fontSize: 11, color: '#0F766E', fontWeight: 700, marginTop: 2 }}>
                    {post.accountHandle} · ${post.productPrice.toFixed(2)} · {post.status}
                  </div>
                </div>
              </div>
            ))}
            {productVideoLinks.slice(0, 3).map((lnk) => (
              <div
                key={lnk.id}
                style={{
                  padding: 10,
                  borderRadius: 10,
                  border: '1px solid #CCFBF1',
                  background: '#F0FDFA',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <img
                  src={lnk.productImage}
                  alt={lnk.productTitle}
                  style={{ width: 46, height: 46, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 800,
                      color: '#111827',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    🔗 {lnk.productTitle}
                  </div>
                  <div style={{ fontSize: 11, color: '#0F766E', fontWeight: 700, marginTop: 2 }}>
                    Pinned on {lnk.creatorHandle} at 0:0{lnk.appearAtSec} · ${lnk.productPrice.toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Box 3: Learn from the academy to start creating your own shoppable videos (All 4 Cards) */}
      <div style={cardStyle}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 800 }}>
            Learn from the academy to start creating your own shoppable videos
          </div>
          <span style={{ fontSize: 12, color: '#6B7280', fontWeight: 600 }}>
            Click any card for interactive playbook + live tool
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {(
            ['link_products', 'shoppable_videos', 'auto_post', 'shoppable_photos'] as AcademyLessonId[]
          ).map((id) => {
            const lesson = ACADEMY_LESSONS[id];
            const doneCount = getLessonCompletionCount(id);
            const isComplete = doneCount === lesson.steps.length;
            return (
              <div
                key={lesson.id}
                data-vl-academy-card={lesson.id}
                onClick={() => setActiveAcademyId(lesson.id)}
                style={{
                  borderRadius: 10,
                  border: isComplete ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  background: '#FFFFFF',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    height: 114,
                    background: '#CCFBF1',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: 12,
                    textAlign: 'center',
                    position: 'relative',
                  }}
                >
                  {isComplete && (
                    <span
                      style={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: '#0D9488',
                        color: '#FFFFFF',
                        fontSize: 10,
                        fontWeight: 800,
                      }}
                    >
                      ✓ Done
                    </span>
                  )}
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#0F766E' }}>
                    {lesson.title}
                  </div>
                  <div style={{ fontSize: 28 }}>{lesson.icon}</div>
                </div>
                <div style={{ padding: 12 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#111827' }}>
                    {lesson.sub}
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 11,
                      color: '#0D9488',
                      fontWeight: 700,
                    }}
                  >
                    <span>{lesson.duration}</span>
                    <span>Open Guide →</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* MODAL 1: LINK VIBELOOP ACCOUNTS (Step ❶)                            */}
      {/* =================================================================== */}
      {showLinkModal && (
        <div style={modalBackdrop} onClick={() => setShowLinkModal(false)}>
          <div style={{ ...modalCard, maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeader}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#0D9488', letterSpacing: 0.5 }}>
                  STEP 1 · LINK VIBELOOP CREATOR ACCOUNTS ({linkedAccountsCount}/5)
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 800 }}>
                  Choose accounts to post shoppable videos from
                </h2>
              </div>
              <button type="button" onClick={() => setShowLinkModal(false)} style={closeCircleBtn}>
                ✕
              </button>
            </div>

            <form
              onSubmit={handleAddCustomAccount}
              style={{ display: 'flex', gap: 8, marginBottom: 14 }}
            >
              <input
                value={customHandleInput}
                onChange={(e) => setCustomHandleInput(e.target.value)}
                placeholder="Enter any VibeLoop @handle to link (e.g. @brand_tv)..."
                style={lightInput}
              />
              <button type="submit" style={tealBtn}>
                + Link Account
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 310, overflowY: 'auto' }}>
              {accounts.map((acc) => (
                <div
                  key={acc.handle}
                  style={{
                    padding: '11px 13px',
                    borderRadius: 10,
                    border: acc.linked ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                    background: acc.linked ? '#F0FDFA' : '#F9FAFB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 800, color: '#111827' }}>{acc.handle}</span>
                      {acc.linked && acc.isDefault && (
                        <span
                          style={{
                            padding: '1px 7px',
                            borderRadius: 999,
                            background: '#0D9488',
                            color: '#FFFFFF',
                            fontSize: 10,
                            fontWeight: 800,
                          }}
                        >
                          Default
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#4B5563', marginTop: 2 }}>
                      {acc.displayName} · {acc.role} · {acc.followers} followers
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {acc.linked && !acc.isDefault && (
                      <button
                        type="button"
                        onClick={() => setDefaultAccount(acc.handle)}
                        style={{ ...grayBtn, padding: '5px 9px', fontSize: 11 }}
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleLinkAccount(acc.handle)}
                      style={acc.linked ? { ...grayBtn, color: '#B91C1C' } : tealBtn}
                    >
                      {acc.linked ? 'Unlink' : 'Link'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button type="button" onClick={() => setShowLinkModal(false)} style={tealBtn}>
                Done ({linkedAccountsCount}/5 Linked)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 2: AI AUTO-POSTING SCHEDULER (Step ❸ & Academy Card 3)        */}
      {/* =================================================================== */}
      {showAutoPostModal && (
        <div style={modalBackdrop} onClick={() => setShowAutoPostModal(false)}>
          <div style={{ ...modalCard, maxWidth: 580 }} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeader}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#0D9488', letterSpacing: 0.5 }}>
                  STEP 3 · AI AUTO-POSTING ENGINE
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 800 }}>
                  Automate Shoppable Posts for {defaultPostingAccount}
                </h2>
              </div>
              <button type="button" onClick={() => setShowAutoPostModal(false)} style={closeCircleBtn}>
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              <div>
                <label style={fieldLabel}>POSTING CADENCE</label>
                <select
                  value={autoCadence}
                  onChange={(e) => setAutoCadence(e.target.value as any)}
                  style={lightInput}
                >
                  <option value="daily_peak">Daily at Peak Hours (11:30 AM EST)</option>
                  <option value="three_weekly">3× Weekly (Mon / Wed / Fri)</option>
                  <option value="twice_daily">Twice Daily (11:30 AM &amp; 7:00 PM)</option>
                </select>
              </div>
              <div>
                <label style={fieldLabel}>CATALOG PRODUCT RULE</label>
                <select
                  value={autoProductRule}
                  onChange={(e) => setAutoProductRule(e.target.value as any)}
                  style={lightInput}
                >
                  <option value="top_sellers">Top Selling SKUs First</option>
                  <option value="new_arrivals">Newest Catalog Arrivals</option>
                  <option value="flash_deals">Active Flash Deals &amp; Coupons</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 14 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={autoCaptions}
                  onChange={(e) => setAutoCaptions(e.target.checked)}
                />
                Auto-generate VLC captions &amp; hashtags
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={autoTagProducts}
                  onChange={(e) => setAutoTagProducts(e.target.checked)}
                />
                Auto-attach clickable product anchor tag
              </label>
            </div>

            {/* Upcoming AI Queue Preview */}
            <div style={{ padding: 12, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB', marginBottom: 16 }}>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: '#374151', marginBottom: 8 }}>
                📅 Upcoming Auto-Post Queue ({defaultPostingAccount})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {catalogProducts.slice(0, 3).map((prod, idx) => (
                  <div
                    key={prod.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      fontSize: 12,
                      padding: '6px 8px',
                      background: '#FFFFFF',
                      borderRadius: 8,
                      border: '1px solid #E5E7EB',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <img
                        src={prod.imageUrl || FALLBACK_PRODUCTS[0].imageUrl}
                        alt={prod.title}
                        style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover' }}
                      />
                      <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {prod.title}
                      </span>
                    </div>
                    <span style={{ color: '#0D9488', fontWeight: 800, whiteSpace: 'nowrap' }}>
                      {idx === 0 ? 'Today · 7:00 PM' : idx === 1 ? 'Tomorrow · 11:30 AM' : 'In 2 days · 11:30 AM'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                onClick={handleRunInstantAutoPost}
                style={{ ...grayBtn, borderColor: '#0D9488', color: '#0F766E' }}
              >
                ⚡ Run 1 Auto-Post Now
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                {autoPostingEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      saveAutoPostConfig(false);
                      setShowAutoPostModal(false);
                    }}
                    style={grayBtn}
                  >
                    Pause Auto-Post
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    saveAutoPostConfig(true);
                    setShowAutoPostModal(false);
                  }}
                  style={tealBtn}
                >
                  {autoPostingEnabled ? '✓ Save Auto-Post Schedule' : '🚀 Enable Auto-Posting'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 3: LIVE SHOPPABLE VIDEO MAKER (Tool Card & Academy Card 2)    */}
      {/* =================================================================== */}
      {showVideoMakerModal && (
        <div style={modalBackdrop} onClick={() => setShowVideoMakerModal(false)}>
          <div style={{ ...modalCard, maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeader}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#0D9488', letterSpacing: 0.5 }}>
                  AI SHOPPABLE VIDEO MAKER · {defaultPostingAccount}
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 800 }}>
                  Generate a Ready-to-Post Shoppable Video
                </h2>
              </div>
              <button type="button" onClick={() => setShowVideoMakerModal(false)} style={closeCircleBtn}>
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.85fr', gap: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                <div>
                  <label style={fieldLabel}>1. SELECT CATALOG PRODUCT TO FEATURE</label>
                  <select
                    value={vmProductId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setVmProductId(nextId);
                      const found = catalogProducts.find((p) => p.id === nextId);
                      if (found) {
                        setVmHookText(`Meet ${found.title} — Now $${Number(found.priceUsd || 49).toFixed(2)} on SPHERA-BAZAAR!`);
                      }
                      setVmPreviewReady(false);
                    }}
                    style={lightInput}
                  >
                    {catalogProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} (${Number(p.priceUsd || 49).toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label style={fieldLabel}>2. VIDEO TEMPLATE</label>
                    <select
                      value={vmTemplate}
                      onChange={(e) => setVmTemplate(e.target.value as any)}
                      style={lightInput}
                    >
                      <option value="unboxing">Product Unboxing &amp; Showcase</option>
                      <option value="flash_deal">Flash Deal 20% Off Spotlight</option>
                      <option value="feature_3pt">3-Point Feature Breakdown</option>
                      <option value="creator_review">Creator Review Split-Screen</option>
                    </select>
                  </div>
                  <div>
                    <label style={fieldLabel}>3. STAGE FORMAT</label>
                    <select
                      value={vmAspect}
                      onChange={(e) => setVmAspect(e.target.value as any)}
                      style={lightInput}
                    >
                      <option value="16:9 Widescreen">16:9 Widescreen (860×496 Stage)</option>
                      <option value="9:16 Vertical">9:16 Vertical Mobile Reel</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={fieldLabel}>4. OPENING HOOK &amp; AUTO-CAPTION SCRIPT</label>
                  <textarea
                    rows={2}
                    value={vmHookText}
                    onChange={(e) => setVmHookText(e.target.value)}
                    style={{ ...lightInput, resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'end' }}>
                  <div>
                    <label style={fieldLabel}>5. SHOPPING ANCHOR CTA TEXT</label>
                    <input
                      value={vmCtaText}
                      onChange={(e) => setVmCtaText(e.target.value)}
                      style={lightInput}
                    />
                  </div>
                  <div>
                    <input
                      ref={vmFileRef}
                      type="file"
                      accept="image/*,video/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setVmUploadedMedia(URL.createObjectURL(f));
                          notify(`✓ Loaded asset "${f.name}" into Video Maker!`);
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => vmFileRef.current?.click()}
                      style={grayBtn}
                    >
                      📎 Custom Asset
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Shoppable Video Preview Frame */}
              <div
                style={{
                  borderRadius: 14,
                  overflow: 'hidden',
                  background: '#0F172A',
                  border: '1px solid #334155',
                  position: 'relative',
                  minHeight: 280,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <img
                  src={vmUploadedMedia || activeVmProduct?.imageUrl || FALLBACK_PRODUCTS[0].imageUrl}
                  alt="Shoppable video preview"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    opacity: vmGenerating ? 0.45 : 0.88,
                  }}
                />
                <div
                  style={{
                    position: 'relative',
                    padding: 10,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: 999,
                      background: 'rgba(13, 148, 136, 0.92)',
                      color: '#FFFFFF',
                      fontSize: 10.5,
                      fontWeight: 800,
                    }}
                  >
                    {vmPreviewReady ? '✓ READY TO POST' : vmGenerating ? '✨ RENDERING…' : vmAspect}
                  </span>
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: 999,
                      background: 'rgba(0,0,0,0.68)',
                      color: '#FFFFFF',
                      fontSize: 10,
                      fontWeight: 700,
                    }}
                  >
                    CC · VLC ON
                  </span>
                </div>

                <div
                  style={{
                    position: 'relative',
                    padding: 12,
                    background: 'linear-gradient(to top, rgba(2,6,23,0.95), rgba(2,6,23,0.2))',
                    color: '#FFFFFF',
                  }}
                >
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      marginBottom: 8,
                      lineHeight: 1.35,
                      textShadow: '0 1px 4px rgba(0,0,0,0.8)',
                    }}
                  >
                    {vmHookText || activeVmProduct?.title}
                  </div>
                  <div
                    style={{
                      padding: '7px 10px',
                      borderRadius: 9,
                      background: 'rgba(255,255,255,0.95)',
                      color: '#0F172A',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        🛍️ {activeVmProduct?.title}
                      </div>
                      <div style={{ fontSize: 11.5, fontWeight: 900, color: '#0D9488' }}>
                        ${Number(activeVmProduct?.priceUsd || 49).toFixed(2)}
                      </div>
                    </div>
                    <span
                      style={{
                        padding: '4px 8px',
                        borderRadius: 6,
                        background: '#0D9488',
                        color: '#FFFFFF',
                        fontSize: 10.5,
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {vmCtaText || 'Shop Now'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  setShowVideoMakerModal(false);
                  onOpenSmartVideo();
                }}
                style={grayBtn}
              >
                Open Full AI Video Workspace
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  disabled={vmGenerating}
                  onClick={handleGenerateShoppableVideo}
                  style={grayBtn}
                >
                  {vmGenerating ? '⏳ Generating…' : '✨ Generate Preview'}
                </button>
                <button
                  type="button"
                  onClick={handlePublishGeneratedVideo}
                  style={tealBtn}
                >
                  🚀 Publish to VibeLoop
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 4: PRODUCT-TO-VIDEO LINKER (Academy Card 1 & Tool Card)       */}
      {/* =================================================================== */}
      {showLinkProductModal && (
        <div style={modalBackdrop} onClick={() => setShowLinkProductModal(false)}>
          <div style={{ ...modalCard, maxWidth: 580 }} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeader}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#0D9488', letterSpacing: 0.5 }}>
                  PRODUCT-TO-VIDEO ANCHOR LINKER
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 800 }}>
                  Link a Catalog Product to Any VibeLoop Video
                </h2>
              </div>
              <button type="button" onClick={() => setShowLinkProductModal(false)} style={closeCircleBtn}>
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={fieldLabel}>1. CHOOSE VIBELOOP VIDEO</label>
                <select
                  value={selectedVideoId}
                  onChange={(e) => setSelectedVideoId(e.target.value)}
                  style={lightInput}
                >
                  {feedVideos.map((v) => (
                    <option key={v.id} value={v.id}>
                      @{v.creatorUsername || 'creator'} — {(v.caption || 'Video Clip').slice(0, 68)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={fieldLabel}>2. CHOOSE PRODUCT TO PIN ON VIDEO</label>
                <select
                  value={selectedLinkProductId}
                  onChange={(e) => setSelectedLinkProductId(e.target.value)}
                  style={lightInput}
                >
                  {catalogProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} — ${Number(p.priceUsd || 49).toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 10 }}>
                <div>
                  <label style={fieldLabel}>3. ANCHOR CALL-TO-ACTION BADGE</label>
                  <input
                    value={linkCtaText}
                    onChange={(e) => setLinkCtaText(e.target.value)}
                    style={lightInput}
                  />
                </div>
                <div>
                  <label style={fieldLabel}>4. APPEAR AT (SECONDS)</label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={linkAppearSec}
                    onChange={(e) => setLinkAppearSec(Number(e.target.value || 0))}
                    style={lightInput}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
              <button type="button" onClick={() => setShowLinkProductModal(false)} style={grayBtn}>
                Cancel
              </button>
              <button type="button" onClick={handleSaveProductVideoLink} style={tealBtn}>
                🔗 Save Product Anchor Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 5: INTERACTIVE SHOPPABLE PHOTO STUDIO (Academy Card 4)        */}
      {/* =================================================================== */}
      {showShoppablePhotoModal && (
        <div style={modalBackdrop} onClick={() => setShowShoppablePhotoModal(false)}>
          <div style={{ ...modalCard, maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeader}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#0D9488', letterSpacing: 0.5 }}>
                  INTERACTIVE SHOPPABLE PHOTO STUDIO
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 800 }}>
                  Click Anywhere on the Photo to Pin Product Price Tags
                </h2>
              </div>
              <button type="button" onClick={() => setShowShoppablePhotoModal(false)} style={closeCircleBtn}>
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {/* Interactive Clickable Photo Canvas */}
              <div
                onClick={handlePhotoCanvasClick}
                title="Click anywhere on this photo to drop a clickable product price pin"
                style={{
                  position: 'relative',
                  height: 300,
                  borderRadius: 14,
                  overflow: 'hidden',
                  border: '2px dashed #0D9488',
                  cursor: 'crosshair',
                  background: '#0F172A',
                }}
              >
                <img
                  src={spImageUrl || FALLBACK_PRODUCTS[0].imageUrl}
                  alt="Shoppable photo canvas"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: 8,
                    left: 8,
                    padding: '3px 8px',
                    borderRadius: 999,
                    background: 'rgba(15, 23, 42, 0.82)',
                    color: '#FFFFFF',
                    fontSize: 10.5,
                    fontWeight: 700,
                  }}
                >
                  👆 Click photo to add product tag pin
                </div>
                {spPins.map((pin) => (
                  <div
                    key={pin.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSpPins((prev) => prev.filter((x) => x.id !== pin.id));
                    }}
                    title="Click pin to remove"
                    style={{
                      position: 'absolute',
                      left: `${pin.xPct}%`,
                      top: `${pin.yPct}%`,
                      transform: 'translate(-50%, -50%)',
                      padding: '4px 9px',
                      borderRadius: 999,
                      background: 'rgba(13, 148, 136, 0.96)',
                      color: '#FFFFFF',
                      fontSize: 11,
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                      boxShadow: '0 4px 14px rgba(0,0,0,0.45)',
                      cursor: 'pointer',
                    }}
                  >
                    🏷️ {pin.productTitle.slice(0, 18)} · ${pin.priceUsd.toFixed(0)} ×
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                <div>
                  <label style={fieldLabel}>PRODUCT TO PIN WHEN CLICKING PHOTO</label>
                  <select
                    value={spProductId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSpProductId(nextId);
                      const found = catalogProducts.find((p) => p.id === nextId);
                      if (found?.imageUrl) setSpImageUrl(found.imageUrl);
                    }}
                    style={lightInput}
                  >
                    {catalogProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} (${Number(p.priceUsd || 49).toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={fieldLabel}>UPLOAD YOUR OWN PHOTO (OPTIONAL)</label>
                  <input
                    ref={spFileRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setSpImageUrl(URL.createObjectURL(f));
                        notify(`✓ Loaded "${f.name}" — click anywhere to pin product tags!`);
                      }
                    }}
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" onClick={() => spFileRef.current?.click()} style={{ ...grayBtn, flex: 1 }}>
                      📤 Upload Photo
                    </button>
                    <Link
                      href="/?view=image_studio"
                      style={{ ...grayBtn, textDecoration: 'none', color: '#0D9488' }}
                    >
                      ✨ Edit in Image Studio
                    </Link>
                  </div>
                </div>

                <div>
                  <label style={fieldLabel}>SHOPPABLE PHOTO CAPTION</label>
                  <textarea
                    rows={3}
                    value={spCaption}
                    onChange={(e) => setSpCaption(e.target.value)}
                    style={{ ...lightInput, resize: 'vertical' }}
                  />
                </div>

                <div style={{ fontSize: 11.5, color: '#4B5563' }}>
                  Active Pins: <strong>{spPins.length}</strong> (click any pin on the photo to remove it)
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <button type="button" onClick={() => setShowShoppablePhotoModal(false)} style={grayBtn}>
                Cancel
              </button>
              <button type="button" onClick={handlePublishShoppablePhoto} style={tealBtn}>
                🖼️ Publish Shoppable Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 6: INTERACTIVE ACADEMY GUIDE MODAL (All 4 Academy Cards)      */}
      {/* =================================================================== */}
      {activeAcademyId && (() => {
        const lesson = ACADEMY_LESSONS[activeAcademyId];
        const doneCount = getLessonCompletionCount(activeAcademyId);
        return (
          <div style={modalBackdrop} onClick={() => setActiveAcademyId(null)}>
            <div style={{ ...modalCard, maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
              <div style={modalHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      background: '#CCFBF1',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 24,
                    }}
                  >
                    {lesson.icon}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#0D9488', letterSpacing: 0.4 }}>
                        VIBELOOP SELLER ACADEMY · {lesson.duration.toUpperCase()}
                      </span>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: '#CCFBF1',
                          color: '#0F766E',
                          fontSize: 10.5,
                          fontWeight: 800,
                        }}
                      >
                        {lesson.impactBadge}
                      </span>
                    </div>
                    <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 800, color: '#111827' }}>
                      {lesson.title} — {lesson.sub}
                    </h2>
                  </div>
                </div>
                <button type="button" onClick={() => setActiveAcademyId(null)} style={closeCircleBtn}>
                  ✕
                </button>
              </div>

              <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#374151', lineHeight: 1.55 }}>
                {lesson.overview}
              </p>

              {/* Progress bar */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700, color: '#0F766E', marginBottom: 4 }}>
                  <span>Interactive Checklist Progress</span>
                  <span>
                    {doneCount}/{lesson.steps.length} steps checked
                  </span>
                </div>
                <div style={{ height: 6, borderRadius: 999, background: '#E5E7EB', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.round((doneCount / lesson.steps.length) * 100)}%`,
                      height: '100%',
                      background: '#0D9488',
                      transition: 'width 0.2s ease',
                    }}
                  />
                </div>
              </div>

              {/* Actionable Playbook Steps */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                {lesson.steps.map((st, idx) => {
                  const checked = Boolean(completedSteps[`${activeAcademyId}:${idx}`]);
                  return (
                    <label
                      key={st.title}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: checked ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                        background: checked ? '#F0FDFA' : '#F9FAFB',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAcademyStep(activeAcademyId, idx)}
                        style={{ marginTop: 3 }}
                      />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: '#111827' }}>{st.title}</div>
                        <div style={{ fontSize: 12, color: '#4B5563', marginTop: 2, lineHeight: 1.45 }}>
                          {st.detail}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Pro Tips */}
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  marginBottom: 16,
                }}
              >
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#B45309', marginBottom: 4 }}>
                  💡 SPHERA-BAZAAR Conversion Pro Tips
                </div>
                {lesson.proTips.map((tip) => (
                  <div key={tip} style={{ fontSize: 12, color: '#78350F', lineHeight: 1.45 }}>
                    • {tip}
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => {
                    const next: Record<string, boolean> = { ...completedSteps };
                    lesson.steps.forEach((_, idx) => {
                      next[`${activeAcademyId}:${idx}`] = true;
                    });
                    setCompletedSteps(next);
                    try {
                      localStorage.setItem('vl_biz_academy_steps_v1', JSON.stringify(next));
                    } catch {}
                    notify(`✓ Marked "${lesson.title}" Academy guide as completed!`);
                  }}
                  style={grayBtn}
                >
                  ✓ Mark Lesson Complete
                </button>
                <button
                  type="button"
                  onClick={() => launchAcademyTool(activeAcademyId)}
                  style={tealBtn}
                >
                  {lesson.actionLabel}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  background: '#FFFFFF',
  border: '1px solid #E5E7EB',
  borderRadius: 12,
  padding: 20,
};

const stepCardStyle: React.CSSProperties = {
  padding: 16,
  borderRadius: 10,
  background: '#F9FAFB',
  border: '1px solid #E5E7EB',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: 12,
};

const toolCardStyle: React.CSSProperties = {
  padding: 16,
  borderRadius: 12,
  border: '1px solid #E5E7EB',
  background: '#F9FAFB',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  cursor: 'pointer',
};

const tealBtn: React.CSSProperties = {
  padding: '8px 14px',
  borderRadius: 8,
  border: 'none',
  background: '#0D9488',
  color: '#FFFFFF',
  fontSize: 12.5,
  fontWeight: 800,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

const grayBtn: React.CSSProperties = {
  padding: '8px 14px',
  borderRadius: 8,
  border: '1px solid #D1D5DB',
  background: '#FFFFFF',
  color: '#111827',
  fontSize: 12.5,
  fontWeight: 700,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

const menuItemBtn: React.CSSProperties = {
  width: '100%',
  padding: '9px 10px',
  borderRadius: 8,
  border: 'none',
  background: 'transparent',
  color: '#111827',
  fontSize: 12.5,
  fontWeight: 700,
  textAlign: 'left',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 8,
};

const modalBackdrop: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15, 23, 42, 0.56)',
  backdropFilter: 'blur(4px)',
  zIndex: 90,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 18,
};

const modalCard: React.CSSProperties = {
  width: '100%',
  maxHeight: '90vh',
  overflowY: 'auto',
  background: '#FFFFFF',
  color: '#111827',
  borderRadius: 16,
  padding: 22,
  boxShadow: '0 24px 64px rgba(15, 23, 42, 0.35)',
};

const modalHeader: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: 12,
  marginBottom: 14,
};

const closeCircleBtn: React.CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: 15,
  border: '1px solid #E5E7EB',
  background: '#F9FAFB',
  color: '#374151',
  fontWeight: 800,
  cursor: 'pointer',
  flexShrink: 0,
};

const fieldLabel: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 800,
  color: '#4B5563',
  marginBottom: 5,
  letterSpacing: 0.4,
};

const lightInput: React.CSSProperties = {
  width: '100%',
  padding: '8px 11px',
  borderRadius: 8,
  border: '1px solid #D1D5DB',
  background: '#FFFFFF',
  color: '#111827',
  fontSize: 12.5,
  boxSizing: 'border-box',
};
