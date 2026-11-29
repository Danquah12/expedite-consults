'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { uploadMediaFile } from '@/lib/upload-media-client';
import SellerCenterMoreSections from './SellerCenterMoreSections';
import SellerCenterFinancePartnerSections from './SellerCenterFinancePartnerSections';
import SellerOnboardingEcosystemSections from './SellerOnboardingEcosystemSections';

type SellerSection =
  | 'home'
  | 'seller_onboarding'
  | 'orders'
  | 'add_products'
  | 'product_ratings'
  | 'product_opportunities'
  | 'sales_accelerator'
  | 'search_optimization'
  | 'logistics'
  | 'warehouse_shipping'
  | 'fbv'
  | 'affiliate'
  | 'content_hub'
  | 'content_management'
  | 'smart_video'
  | 'live_selling'
  | 'shop_promotions'
  | 'promotions'
  | 'customers'
  | 'shop_design'
  | 'free_shipping'
  | 'growth_benefits'
  | 'marketing'
  | 'shop_ads'
  | 'campaigns'
  | 'smart_promotion'
  | 'analytics'
  | 'product_analytics'
  | 'channel_analytics'
  | 'marketing_analytics'
  | 'service_analytics'
  | 'noctis_reports'
  | 'account_health'
  | 'creator_health_rating'
  | 'shop_performance_score'
  | 'top_rated_seller'
  | 'voice_of_customer'
  | 'finances'
  | 'insurance'
  | 'wallet'
  | 'earnings_analytics'
  | 'bills'
  | 'taxes'
  | 'partner'
  | 'affiliate_partner_collabs'
  | 'partner_leaderboard'
  | 'logistics_partners'
  | 'apps'
  | 'feedback';

interface OpportunityKeywordItem {
  id: string;
  keyword: string;
  images: string[];
  category: string;
  source: string;
  searches: string;
  activeProducts: number;
  suggestedPrice: number;
  saved?: boolean;
}

interface WarehouseItem {
  id: string;
  name: string;
  code: string;
  type: 'pickup' | 'return';
  addressLine: string;
  cityStateCountry: string;
  postcode: string;
  contact: string;
  status: 'Active' | 'Holiday mode';
  isDefault?: boolean;
}

const INITIAL_WAREHOUSES: WarehouseItem[] = [
  {
    id: 'wh-pickup-us',
    name: 'U.S Pickup Warehouse',
    code: '7625668985896314846',
    type: 'pickup',
    addressLine: '3 OAK RUN RD',
    cityStateCountry: 'Laurel, Anne Arundel, Maryland, United States',
    postcode: '20724',
    contact: '(+1)2402607898 Kwesi Asiedu',
    status: 'Active',
    isDefault: true,
  },
  {
    id: 'wh-return-us',
    name: 'U.S Return Warehouse',
    code: '7625669091676615134',
    type: 'return',
    addressLine: '3 OAK RUN RD',
    cityStateCountry: 'Laurel, Anne Arundel, Maryland, United States',
    postcode: '20724',
    contact: '(+1)2402607898 Kwesi Asiedu',
    status: 'Active',
    isDefault: false,
  },
];

const INITIAL_TRENDING_OPPORTUNITIES: OpportunityKeywordItem[] = [
  {
    id: 'opp-1',
    keyword: '# ram fan cap',
    images: [
      'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=180&q=80',
      'https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=180&q=80',
    ],
    category: 'Sports & Outdoor Hats',
    source: 'Global trends',
    searches: '4.3k+',
    activeProducts: 109,
    suggestedPrice: 28,
  },
  {
    id: 'opp-2',
    keyword: '# flying car wall decor',
    images: [
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=180&q=80',
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=180&q=80',
      'https://images.unsplash.com/photo-1541961017774-22349e4a1262?auto=format&fit=crop&w=180&q=80',
    ],
    category: 'Posters & Prints',
    source: 'Global trends',
    searches: '4.3k+',
    activeProducts: 7,
    suggestedPrice: 36,
  },
  {
    id: 'opp-3',
    keyword: '# work planning notebook',
    images: [
      'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=180&q=80',
      'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=180&q=80',
    ],
    category: 'Notebooks & Paper',
    source: 'Global trends',
    searches: '4.3k+',
    activeProducts: 24,
    suggestedPrice: 22,
  },
  {
    id: 'opp-4',
    keyword: '# pro athletes poster',
    images: [
      'https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=180&q=80',
      'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=180&q=80',
      'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=180&q=80',
    ],
    category: 'Posters & Prints',
    source: 'Global trends',
    searches: '4.3k+',
    activeProducts: 150,
    suggestedPrice: 32,
  },
  {
    id: 'opp-5',
    keyword: '# vma performance tee',
    images: [
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=180&q=80',
      'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=180&q=80',
    ],
    category: 'T-shirts',
    source: 'Global trends',
    searches: '4.3k+',
    activeProducts: 19,
    suggestedPrice: 34,
  },
  {
    id: 'opp-6',
    keyword: '# team knit beanie',
    images: [
      'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&w=180&q=80',
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=180&q=80',
    ],
    category: 'Hats',
    source: 'Global trends',
    searches: '4.3k+',
    activeProducts: 3,
    suggestedPrice: 24,
  },
  {
    id: 'opp-7',
    keyword: '# warm game blanket',
    images: [
      'https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?auto=format&fit=crop&w=180&q=80',
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=180&q=80',
      'https://images.unsplash.com/photo-1540518614846-7ede433c457?auto=format&fit=crop&w=180&q=80',
    ],
    category: 'Blankets & Throws',
    source: 'Global trends',
    searches: '4.3k+',
    activeProducts: 9,
    suggestedPrice: 48,
  },
  {
    id: 'opp-8',
    keyword: '# wrestling tribute shirt',
    images: [
      'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=180&q=80',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=180&q=80',
    ],
    category: 'T-shirts',
    source: 'Global trends',
    searches: '4.3k+',
    activeProducts: 86,
    suggestedPrice: 29,
  },
];

const SAMPLE_GUIDE_SHOTS = [
  {
    label: 'Main image',
    img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=200&q=80',
  },
  {
    label: 'Model shot',
    img: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=200&q=80',
  },
  {
    label: 'Size chart',
    img: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=200&q=80',
  },
  {
    label: 'Care label',
    img: 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=200&q=80',
  },
  {
    label: 'Hang tag',
    img: 'https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?auto=format&fit=crop&w=200&q=80',
  },
];

export interface ConnectLnBazaarBusinessCenterProps {
  initialSection?: SellerSection;
  onNavigateConnectLnTab?: (tabId: string) => void;
  onSwitchToServicesConsole?: () => void;
}

export function ConnectLnBazaarBusinessCenter({
  initialSection = 'home',
  onNavigateConnectLnTab,
  onSwitchToServicesConsole,
}: ConnectLnBazaarBusinessCenterProps = {}) {
  const [activeSection, setActiveSection] = useState<SellerSection>(initialSection);
  useEffect(() => {
    if (initialSection) setActiveSection(initialSection);
  }, [initialSection]);
  const [productsGroupOpen, setProductsGroupOpen] = useState(true);
  const [logisticsGroupOpen, setLogisticsGroupOpen] = useState(true);
  const [contentHubGroupOpen, setContentHubGroupOpen] = useState(true);
  const [shopPromosGroupOpen, setShopPromosGroupOpen] = useState(true);
  const [marketingGroupOpen, setMarketingGroupOpen] = useState(true);
  const [analyticsGroupOpen, setAnalyticsGroupOpen] = useState(true);
  const [accountHealthGroupOpen, setAccountHealthGroupOpen] = useState(true);
  const [financesGroupOpen, setFinancesGroupOpen] = useState(true);
  const [partnerGroupOpen, setPartnerGroupOpen] = useState(true);
  const [topSearch, setTopSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // Market & Seller Listings from /api/business-market
  const [sellerListings, setSellerListings] = useState<any[]>([]);
  const [bazaarCompanies, setBazaarCompanies] = useState<any[]>([]);

  // Add Products state
  const [addTab, setAddTab] = useState<'add' | 'configs'>('add');
  const [addMethod, setAddMethod] = useState<'single' | 'bulk' | 'url' | 'sync'>('single');
  const [draftImages, setDraftImages] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [draftDetails, setDraftDetails] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState('Creator Gear');
  const [draftPrice, setDraftPrice] = useState('49.00');
  const [draftPartner, setDraftPartner] = useState('Bazaar Direct');
  const [draftProductUrl, setDraftProductUrl] = useState('');
  const [draftSku, setDraftSku] = useState('');
  const [publishingProduct, setPublishingProduct] = useState(false);
  const [urlImportInput, setUrlImportInput] = useState('');
  const [importingUrl, setImportingUrl] = useState(false);
  const [selectedSyncPlatform, setSelectedSyncPlatform] = useState('Bazaar 80 Suppliers');
  const [syncCustomUrl, setSyncCustomUrl] = useState('');
  const [syncLimit, setSyncLimit] = useState(24);
  const [syncingPlatform, setSyncingPlatform] = useState(false);
  const [lastSyncSummary, setLastSyncSummary] = useState<string | null>(null);
  const [bulkImporting, setBulkImporting] = useState(false);
  const [showMediaCenterModal, setShowMediaCenterModal] = useState(false);
  const [showBrandAuthModal, setShowBrandAuthModal] = useState(false);
  const [authorizedBrands, setAuthorizedBrands] = useState<string[]>([
    'Bazaar Direct Official',
    'Expedite Consults Studio',
    'ConnectLn Enterprise',
  ]);
  const [newBrandName, setNewBrandName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bulkInputRef = useRef<HTMLInputElement | null>(null);

  // Product Ratings state
  const [ratingsTab, setRatingsTab] = useState<'overall' | 'shop' | 'imported' | 'incentivized'>('overall');
  const [ratingsSearch, setRatingsSearch] = useState('');
  const [ratingsFilterNoReviews, setRatingsFilterNoReviews] = useState(false);

  // Product Opportunities state
  const [oppTab, setOppTab] = useState<'high_potential' | 'trending_keywords' | 'best_sellers'>('trending_keywords');
  const [oppSearch, setOppSearch] = useState('');
  const [opportunities, setOpportunities] = useState<OpportunityKeywordItem[]>(INITIAL_TRENDING_OPPORTUNITIES);
  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityKeywordItem | null>(null);

  // Sales Accelerator & Right-Hand AI Seller Assistant state
  const [showAssistant, setShowAssistant] = useState(false);
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantMessages, setAssistantMessages] = useState<
    Array<{ id: string; sender: 'ai' | 'seller'; text: string }>
  >([
    {
      id: 'welcome-1',
      sender: 'ai',
      text: 'Welcome to Bazaar Business · Bazaar Noctis (Bazaar Direct)! Ask me anything about trending products, VLR search revenue optimization, or 3-day delivery badge compliance.',
    },
  ]);

  // Search Optimization state
  const [searchOptTab, setSearchOptTab] = useState<'my_videos' | 'creator_videos' | 'top_videos'>('creator_videos');
  const [searchRankMode, setSearchRankMode] = useState<'shop' | 'product'>('shop');
  const [searchContentType, setSearchContentType] = useState('All content types');

  // Logistics, Warehouse & Shipping, and FBB state
  const [showFestiveNotice, setShowFestiveNotice] = useState(true);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState<'fbv' | 'collection' | 'shipping'>('fbv');
  const [whSubTab, setWhSubTab] = useState<'warehouse' | 'shipping' | 'fulfillment'>('warehouse');
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>(INITIAL_WAREHOUSES);
  const [whSearch, setWhSearch] = useState('');
  const [showShopLevelWarehousePopup, setShowShopLevelWarehousePopup] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<WarehouseItem | null>(null);
  const [fbvWaitlistJoined, setFbvWaitlistJoined] = useState(false);

  // Affiliate state
  const [affiliateActivated, setAffiliateActivated] = useState(false);

  // Content Hub, Content Management & Smart Video state
  const [linkedAccountsCount, setLinkedAccountsCount] = useState(0);
  const [autoPostingEnabled, setAutoPostingEnabled] = useState(false);
  const [cmTab, setCmTab] = useState<'posts' | 'assets' | 'projects' | 'quality'>('posts');
  const [cmQualityFilter, setCmQualityFilter] = useState<'all' | 'good' | 'violations' | 'improve'>('all');
  const [cmSearch, setCmSearch] = useState('');
  const [showSmartVideoPopup, setShowSmartVideoPopup] = useState(true);

  // LIVE Selling state
  const [showLivePromoBanner, setShowLivePromoBanner] = useState(true);
  const [liveCourseTab, setLiveCourseTab] = useState<'basics' | 'growth' | 'advanced'>('basics');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadMarketData = useCallback(async () => {
    try {
      const res = await fetch('/api/business-market', { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data?.sellerListings)) {
        setSellerListings(data.sellerListings);
      }
      if (Array.isArray(data?.companies)) {
        setBazaarCompanies(data.companies);
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadMarketData();
  }, [loadMarketData]);

  // Parse "Color: white, red, blue. Size: S, M, L. Price: $5." smart draft prompt
  const handleGenerateAndPublishDraft = async () => {
    const priceMatch = draftDetails.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
    const resolvedPrice = priceMatch ? Number(priceMatch[1]) : Number(draftPrice || 49);
    const resolvedTitle =
      draftTitle.trim() ||
      (draftDetails.trim()
        ? `Bazaar Direct · ${draftDetails.trim().slice(0, 58)}`
        : 'Bazaar Direct Studio Collection Item');
    const resolvedImg =
      draftImages[0] ||
      'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=640&q=80';

    setPublishingProduct(true);
    try {
      const res = await fetch('/api/business-market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_listing',
          title: resolvedTitle,
          category: draftCategory,
          priceUsd: resolvedPrice,
          origUsd: Number((resolvedPrice * 1.25).toFixed(2)),
          specs:
            draftDetails.trim() ||
            'Listed via Bazaar Business Commerce Hub (Bazaar Direct) with 3-Day Express Delivery.',
          imageUrl: resolvedImg,
          productUrl: draftProductUrl || undefined,
          sku: draftSku || undefined,
          companyPartner: draftPartner || 'Bazaar Direct',
        }),
      });
      const data = await res.json();
      if (res.ok && data?.listing) {
        setSellerListings((prev) => [data.listing, ...prev]);
        setDraftTitle('');
        setDraftDetails('');
        setDraftProductUrl('');
        setDraftSku('');
        notify(`✓ Published "${data.listing.title}" to Bazaar Shop & Bazaar Market!`);
      } else {
        notify(data?.error || 'Could not publish product draft.');
      }
    } catch {
      notify('Network error while publishing product draft.');
    } finally {
      setPublishingProduct(false);
    }
  };

  const handleImportUrl = async () => {
    const raw = urlImportInput.trim();
    if (!raw) {
      notify('Paste a product URL first to import.');
      return;
    }
    setImportingUrl(true);
    try {
      const res = await fetch('/api/business-market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'import_url', url: raw }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.product) {
        const p = data.product;
        if (p.title) setDraftTitle(p.title);
        if (p.category) setDraftCategory(p.category);
        if (p.priceUsd) setDraftPrice(Number(p.priceUsd).toFixed(2));
        if (p.brand) setDraftPartner(p.brand);
        if (p.productUrl) setDraftProductUrl(p.productUrl);
        if (p.sku) setDraftSku(p.sku);
        const imgs = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
        if (imgs.length > 0) setDraftImages(imgs);
        const summaryDesc = [p.description, `Source: ${p.sourceHost || raw}`, `Price: $${Number(p.priceUsd || 49).toFixed(2)}`]
          .filter(Boolean)
          .join(' · ');
        setDraftDetails(summaryDesc);
        setAddMethod('single');
        notify(data.message || `✓ Imported "${p.title}" into your draft!`);
      } else {
        notify(data?.error || 'Could not scrape that URL. Try a Bazaar or Shopify product link.');
      }
    } catch {
      notify('Network error importing product URL.');
    } finally {
      setImportingUrl(false);
    }
  };

  const handleStoreSync = async (platformName: string) => {
    setSelectedSyncPlatform(platformName);
    setSyncingPlatform(true);
    try {
      const res = await fetch('/api/business-market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sync_store',
          platform: platformName,
          limit: syncLimit,
          customStoreUrl: syncCustomUrl.trim() || undefined,
          inStockOnly: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        if (Array.isArray(data.sellerListings)) {
          setSellerListings(data.sellerListings);
        }
        const msg = data.message || `✓ Synced ${data.syncedCount || 0} live products from ${platformName}!`;
        setLastSyncSummary(msg);
        notify(msg);
      } else {
        notify(data?.error || `Could not sync ${platformName}.`);
      }
    } catch {
      notify(`Network error syncing ${platformName}.`);
    } finally {
      setSyncingPlatform(false);
    }
  };

  const handleBulkFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (/\.xlsx?$/i.test(f.name)) {
      notify('Please upload a .csv or .json catalog file (e.g. marketplace.csv or the Bazaar CSV template).');
      return;
    }
    setBulkImporting(true);
    try {
      const csvText = await f.text();
      const res = await fetch('/api/business-market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'bulk_import', csvText, fileName: f.name }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        if (Array.isArray(data.sellerListings)) {
          setSellerListings(data.sellerListings);
        }
        notify(data.message || `✓ Imported "${f.name}" into Bazaar Shop!`);
      } else {
        notify(data?.error || `Failed to parse "${f.name}".`);
      }
    } catch {
      notify('Network error during bulk catalog import.');
    } finally {
      setBulkImporting(false);
    }
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      notify('Maximum image size is 10 MB (JPG, JPEG, PNG).');
      return;
    }
    setUploadingImage(true);
    try {
      const uploaded = await uploadMediaFile(file);
      if (uploaded?.videoUrl) {
        setDraftImages((prev) => [uploaded.videoUrl, ...prev]);
        notify('✓ Product image uploaded to Seller Media Center!');
      }
    } catch {
      const localUrl = URL.createObjectURL(file);
      setDraftImages((prev) => [localUrl, ...prev]);
      notify('✓ Product image staged for AI draft generation!');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAskSellerAssistant = (promptText: string) => {
    const clean = promptText.trim();
    if (!clean) return;
    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'seller' as const,
      text: clean,
    };
    const lower = clean.toLowerCase();
    let reply =
      'Based on Bazaar Direct analytics, adding 3+ studio product angles, tagging your product in a 9:16 Bazaar short clip, and enabling Bazaar FBB 3-Day Delivery increases conversion rate (CVR) by up to 2.4x.';
    if (lower.includes('trending') || lower.includes('opportunities') || lower.includes('grow')) {
      reply =
        'Top trending keywords right now with 4.3k+ searches and low competition are "# flying car wall decor" (only 7 active products), "# team knit beanie" (3 active products), and "# warm game blanket" (9 active products). Click "Product opportunities" on the left menu to list them in 1 click!';
    } else if (lower.includes('increase') || lower.includes('sales') || lower.includes('diagnosis')) {
      reply =
        'Product Sales Diagnosis for Bazaar Direct: 1) Complete your Sales Accelerator basic reward tasks, 2) Attach high-traffic keywords from Search Optimization into your video titles, and 3) Turn on incentivized review coupons in Product Ratings.';
    } else if (lower.includes('promotion') || lower.includes('campaign') || lower.includes('discount')) {
      reply =
        'Flash Deal Recommendation: Set a 20%–25% launch discount on your spotlight studio products and link them to a LIVE selling broadcast room to unlock top-of-feed badge placement.';
    }
    const aiMsg = {
      id: `a-${Date.now() + 1}`,
      sender: 'ai' as const,
      text: reply,
    };
    setAssistantMessages((prev) => [...prev, userMsg, aiMsg]);
    setAssistantInput('');
  };

  const filteredOpportunities = useMemo(() => {
    const q = oppSearch.trim().toLowerCase();
    return opportunities.filter(
      (o) =>
        !q ||
        o.keyword.toLowerCase().includes(q) ||
        o.category.toLowerCase().includes(q)
    );
  }, [opportunities, oppSearch]);

  const filteredRatingsListings = useMemo(() => {
    const q = ratingsSearch.trim().toLowerCase();
    return sellerListings.filter(
      (item) =>
        !q ||
        String(item.title || '').toLowerCase().includes(q) ||
        String(item.sku || '').toLowerCase().includes(q)
    );
  }, [sellerListings, ratingsSearch]);

  const filteredPickupWarehouses = useMemo(() => {
    const q = whSearch.trim().toLowerCase();
    return warehouses.filter(
      (w) =>
        w.type === 'pickup' &&
        (!q ||
          w.name.toLowerCase().includes(q) ||
          w.addressLine.toLowerCase().includes(q) ||
          w.postcode.includes(q))
    );
  }, [warehouses, whSearch]);

  const filteredReturnWarehouses = useMemo(() => {
    const q = whSearch.trim().toLowerCase();
    return warehouses.filter(
      (w) =>
        w.type === 'return' &&
        (!q ||
          w.name.toLowerCase().includes(q) ||
          w.addressLine.toLowerCase().includes(q) ||
          w.postcode.includes(q))
    );
  }, [warehouses, whSearch]);

  return (
    <div
      className="vl-business-portal"
      style={{
        minHeight: '100vh',
        background: '#F4F5F7',
        color: '#111827',
        colorScheme: 'light',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <style>{`
        .vl-business-portal input:not([type="checkbox"]):not([type="radio"]),
        .vl-business-portal select,
        .vl-business-portal textarea {
          background-color: #FFFFFF !important;
          color: #0F172A !important;
          border: 1.5px solid #CBD5E1 !important;
          font-weight: 600 !important;
          color-scheme: light !important;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
        }
        .vl-business-portal input:not([type="checkbox"]):not([type="radio"]):focus,
        .vl-business-portal select:focus,
        .vl-business-portal textarea:focus {
          border-color: #0D9488 !important;
          box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.16) !important;
          outline: none !important;
        }
        .vl-business-portal input::placeholder,
        .vl-business-portal textarea::placeholder {
          color: #64748B !important;
          font-weight: 500 !important;
        }
        .vl-business-portal header input {
          background-color: #1B1E26 !important;
          color: #F9FAFB !important;
          border: 1px solid #374151 !important;
        }
        .vl-business-portal header input::placeholder {
          color: #9CA3AF !important;
        }
      `}</style>
      {/* Top Dark Enterprise ConnectLn Business · Bazaar Commerce Command Bar */}
      <header
        data-testid="connectln-bazaar-business-header"
        style={{
          minHeight: 58,
          background: 'linear-gradient(90deg, #070B14 0%, #0B1F3A 55%, #0A191E 100%)',
          borderBottom: '1px solid rgba(33, 201, 183, 0.32)',
          color: '#FFFFFF',
          padding: '8px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
          position: 'sticky',
          top: 0,
          zIndex: 40,
          boxShadow: '0 4px 18px rgba(0,0,0,0.28)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <Link
            href="/connectin?tab=workbusiness"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              textDecoration: 'none',
              color: '#FFFFFF',
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: 'linear-gradient(135deg, #0A66C2, #0D9488)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: 17,
                color: '#FFFFFF',
                boxShadow: '0 0 14px rgba(33, 201, 183, 0.4)',
              }}
            >C</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 900, fontSize: 17, letterSpacing: -0.3 }}>
                ConnectLn <span style={{ fontWeight: 800, fontSize: 13.5, color: '#21C9B7' }}>Business</span>
              </span>
              <span style={{ color: '#4B5563', fontSize: 16 }}>|</span>
              <span style={{ fontWeight: 700, fontSize: 14.5, color: '#E2E8F0' }}>
                Bazaar Seller &amp; Commerce Center
              </span>
            </div>
          </Link>

          {/* ConnectLn Noctis AI Search Bar (Ask ConnectLn AI Ctrl+K) */}
          <div
            style={{
              position: 'relative',
              width: 330,
              maxWidth: '90vw',
            }}
          >
            <input
              value={topSearch}
              onChange={(e) => setTopSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && topSearch.trim()) {
                  setShowAssistant(true);
                  handleAskSellerAssistant(topSearch);
                  setTopSearch('');
                }
              }}
              placeholder="🔍 Ask ConnectLn Noctis AI or search Commerce Hub"
              style={{
                width: '100%',
                padding: '7px 58px 7px 14px',
                borderRadius: 8,
                border: '1px solid #272B36',
                background: '#1B1E26',
                color: '#F9FAFB',
                fontSize: 12.5,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            <span
              style={{
                position: 'absolute',
                right: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: 11,
                color: '#9CA3AF',
                fontWeight: 600,
              }}
            >
              Ctrl+K
            </span>
          </div>
        </div>

        {/* Right Actions: ConnectLn Noctis, Bell, Storefront Pill, Services Console Toggle & Live Shop */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {onSwitchToServicesConsole && (
            <button
              type="button"
              onClick={onSwitchToServicesConsole}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: '1px solid #38BDF8',
                background: 'rgba(10, 102, 194, 0.25)',
                color: '#BAE6FD',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              🏢 Services &amp; B2B Console
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAssistant((v) => !v)}
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              border: showAssistant ? '1px solid #21C9B7' : '1px solid #2E3340',
              background: showAssistant ? 'rgba(33, 201, 183, 0.16)' : 'transparent',
              color: showAssistant ? '#5EEAD4' : '#E5E7EB',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span>✨</span> ConnectLn Noctis AI
          </button>

          <button
            type="button"
            onClick={() =>
              notify(
                `🔔 ConnectLn Business Alert: ${sellerListings.length} active products synced with ConnectLn Market & ${bazaarCompanies.length || 55} Global Suppliers.`
              )
            }
            style={{
              background: 'none',
              border: 'none',
              color: '#D1D5DB',
              fontSize: 16,
              cursor: 'pointer',
              padding: '4px 6px',
            }}
            title="Seller notifications"
          >
            🔔
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '5px 12px 5px 6px',
              borderRadius: 999,
              background: '#1E222B',
              border: '1px solid #323846',
            }}
          >
            <span
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: '#FFFFFF',
                color: '#111827',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              🏪
            </span>
            <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.3, color: '#F9FAFB' }}>
              ConnectLn Direct · Bazaar
            </span>
          </div>

          {onNavigateConnectLnTab ? (
            <button
              type="button"
              onClick={() => onNavigateConnectLnTab('marketplace')}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: 'none',
                background: '#0D9488',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              🛍️ View ConnectLn Market →
            </button>
          ) : (
            <Link
              href="/connectin?tab=marketplace"
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                background: '#0D9488',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 800,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              🛍️ View ConnectLn Market →
            </Link>
          )}

          <Link
            href="/bazaar"
            style={{
              padding: '6px 11px',
              borderRadius: 8,
              border: '1px solid #374151',
              background: '#111827',
              color: '#D1D5DB',
              fontSize: 12,
              fontWeight: 700,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            ⚡ Open Bazaar Storefront
          </Link>
        </div>
      </header>

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: showAssistant ? 360 : 24,
            zIndex: 9999,
            padding: '12px 18px',
            borderRadius: 10,
            background: '#0F172A',
            border: '1px solid #0D9488',
            color: '#F8FAFC',
            fontSize: 13,
            fontWeight: 700,
            boxShadow: '0 10px 25px rgba(0,0,0,0.25)',
          }}
        >
          {toast}
        </div>
      )}

      {/* Main 3-Column Bazaar Business Layout: Left Sidebar + Center Workspace + Collapsible Right Bazaar Noctis */}
      <div style={{ display: 'flex', flex: 1, minHeight: 'calc(100vh - 56px)' }}>
        {/* Left Navigation Sidebar */}
        <aside
          style={{
            width: 224,
            background: '#FFFFFF',
            borderRight: '1px solid #E5E7EB',
            padding: '12px 10px 28px',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            flexShrink: 0,
            overflowY: 'auto',
          }}
        >
          <SidebarButton
            icon="🏠"
            label="Overview"
            active={activeSection === 'home'}
            onClick={() => setActiveSection('home')}
          />
          <SidebarButton
            icon="🚀"
            label="Seller Onboarding"
            badge="7-Step"
            active={activeSection === 'seller_onboarding'}
            onClick={() => setActiveSection('seller_onboarding')}
          />
          <SidebarButton
            icon="📋"
            label="Orders"
            badge={String(sellerListings.length + 4)}
            active={activeSection === 'orders'}
            onClick={() => setActiveSection('orders')}
          />

          {/* Collapsible Catalog Group */}
          <button
            type="button"
            onClick={() => setProductsGroupOpen((v) => !v)}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: 'transparent',
              color: '#111827',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>🏷️</span> Catalog
            </span>
            <span style={{ fontSize: 10, color: '#6B7280' }}>{productsGroupOpen ? '▲' : '▼'}</span>
          </button>

          {productsGroupOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 18 }}>
              <SidebarSubButton
                label="New Product"
                active={activeSection === 'add_products'}
                onClick={() => setActiveSection('add_products')}
              />
              <SidebarSubButton
                label="Reviews & Ratings"
                active={activeSection === 'product_ratings'}
                onClick={() => setActiveSection('product_ratings')}
              />
              <SidebarSubButton
                label="Trending Demand"
                active={activeSection === 'product_opportunities'}
                onClick={() => setActiveSection('product_opportunities')}
              />
              <SidebarSubButton
                label="Sales Booster"
                active={activeSection === 'sales_accelerator'}
                onClick={() => {
                  setActiveSection('sales_accelerator');
                  setShowAssistant(true);
                }}
              />
              <SidebarSubButton
                label="Search & SEO"
                active={activeSection === 'search_optimization'}
                onClick={() => setActiveSection('search_optimization')}
              />
            </div>
          )}

          {/* Collapsible Fulfillment Group */}
          <button
            type="button"
            onClick={() => {
              setLogisticsGroupOpen(true);
              setActiveSection('logistics');
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: activeSection === 'logistics' ? '#E6F4F1' : 'transparent',
              color: activeSection === 'logistics' ? '#0D9488' : '#111827',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>🚚</span> Fulfillment
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                setLogisticsGroupOpen((v) => !v);
              }}
              style={{ fontSize: 10, color: '#6B7280' }}
            >
              {logisticsGroupOpen ? '▲' : '▼'}
            </span>
          </button>

          {logisticsGroupOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 18 }}>
              <SidebarSubButton
                label="Warehouses"
                active={activeSection === 'warehouse_shipping'}
                onClick={() => setActiveSection('warehouse_shipping')}
              />
              <SidebarSubButton
                label="VL Express (Bazaar Express)"
                active={activeSection === 'fbv'}
                onClick={() => setActiveSection('fbv')}
              />
            </div>
          )}

          <div style={{ height: 1, background: '#E5E7EB', margin: '6px 8px' }} />

          <SidebarButton
            icon="🤝"
            label="Creator Affiliates"
            active={activeSection === 'affiliate'}
            onClick={() => setActiveSection('affiliate')}
          />

          {/* Collapsible Video Studio Group */}
          <button
            type="button"
            onClick={() => {
              setContentHubGroupOpen(true);
              setActiveSection('content_hub');
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: activeSection === 'content_hub' ? '#E6F4F1' : 'transparent',
              color: activeSection === 'content_hub' ? '#0D9488' : '#111827',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>🎬</span> Video Studio
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                setContentHubGroupOpen((v) => !v);
              }}
              style={{ fontSize: 10, color: '#6B7280' }}
            >
              {contentHubGroupOpen ? '▲' : '▼'}
            </span>
          </button>

          {contentHubGroupOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 18 }}>
              <SidebarSubButton
                label="Media Library"
                active={activeSection === 'content_management'}
                onClick={() => setActiveSection('content_management')}
              />
              <SidebarSubButton
                label="AI Video Maker"
                active={activeSection === 'smart_video'}
                onClick={() => {
                  setActiveSection('smart_video');
                  setShowSmartVideoPopup(true);
                }}
              />
            </div>
          )}

          <SidebarButton
            icon="📡"
            label="Live Shopping"
            active={activeSection === 'live_selling'}
            onClick={() => setActiveSection('live_selling')}
          />

          <div style={{ height: 1, background: '#E5E7EB', margin: '6px 8px' }} />

          {/* Collapsible Store & Deals Group */}
          <button
            type="button"
            onClick={() => {
              setShopPromosGroupOpen(true);
              setActiveSection('shop_promotions');
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: activeSection === 'shop_promotions' ? '#E6F4F1' : 'transparent',
              color: activeSection === 'shop_promotions' ? '#0D9488' : '#111827',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>🏪</span> Store &amp; Deals
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                setShopPromosGroupOpen((v) => !v);
              }}
              style={{ fontSize: 10, color: '#6B7280' }}
            >
              {shopPromosGroupOpen ? '▲' : '▼'}
            </span>
          </button>

          {shopPromosGroupOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 18 }}>
              <SidebarSubButton
                label="Deals & Coupons"
                active={activeSection === 'promotions'}
                onClick={() => setActiveSection('promotions')}
              />
              <SidebarSubButton
                label="Buyers & Fans"
                active={activeSection === 'customers'}
                onClick={() => setActiveSection('customers')}
              />
              <SidebarSubButton
                label="Storefront Look"
                active={activeSection === 'shop_design'}
                onClick={() => setActiveSection('shop_design')}
              />
              <SidebarSubButton
                label="Free Delivery"
                active={activeSection === 'free_shipping'}
                onClick={() => setActiveSection('free_shipping')}
              />
              <SidebarSubButton
                label="Seller Rewards"
                active={activeSection === 'growth_benefits'}
                onClick={() => setActiveSection('growth_benefits')}
              />
            </div>
          )}

          {/* Collapsible Ads & Growth Group */}
          <button
            type="button"
            onClick={() => {
              setMarketingGroupOpen(true);
              setActiveSection('marketing');
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: activeSection === 'marketing' ? '#E6F4F1' : 'transparent',
              color: activeSection === 'marketing' ? '#0D9488' : '#111827',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>📣</span> Ads &amp; Growth
              <span
                style={{
                  padding: '1px 4px',
                  borderRadius: 4,
                  background: '#FCE7F3',
                  color: '#BE185D',
                  fontSize: 8.5,
                  fontWeight: 900,
                }}
              >
                HOT
              </span>
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                setMarketingGroupOpen((v) => !v);
              }}
              style={{ fontSize: 10, color: '#6B7280' }}
            >
              {marketingGroupOpen ? '▲' : '▼'}
            </span>
          </button>

          {marketingGroupOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 18 }}>
              <SidebarSubButton
                label="Video & Feed Ads"
                active={activeSection === 'shop_ads'}
                onClick={() => setActiveSection('shop_ads')}
              />
              <SidebarSubButton
                label="Flash Events"
                active={activeSection === 'campaigns'}
                onClick={() => setActiveSection('campaigns')}
              />
              <SidebarSubButton
                label="Auto-Boost"
                active={activeSection === 'smart_promotion'}
                onClick={() => setActiveSection('smart_promotion')}
              />
            </div>
          )}

          <div style={{ height: 1, background: '#E5E7EB', margin: '6px 8px' }} />

          {/* Collapsible Insights Group (Includes Bazaar Reports) */}
          <button
            type="button"
            onClick={() => {
              setAnalyticsGroupOpen(true);
              setActiveSection('analytics');
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: activeSection === 'analytics' ? '#E6F4F1' : 'transparent',
              color: activeSection === 'analytics' ? '#0D9488' : '#111827',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>📊</span> Insights
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                setAnalyticsGroupOpen((v) => !v);
              }}
              style={{ fontSize: 10, color: '#6B7280' }}
            >
              {analyticsGroupOpen ? '▲' : '▼'}
            </span>
          </button>

          {analyticsGroupOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 18 }}>
              <SidebarSubButton
                label="Product Stats"
                active={activeSection === 'product_analytics'}
                onClick={() => setActiveSection('product_analytics')}
              />
              <SidebarSubButton
                label="Channel Stats"
                active={activeSection === 'channel_analytics'}
                onClick={() => setActiveSection('channel_analytics')}
              />
              <SidebarSubButton
                label="Ad Performance"
                active={activeSection === 'marketing_analytics'}
                onClick={() => setActiveSection('marketing_analytics')}
              />
              <SidebarSubButton
                label="Service Quality"
                active={activeSection === 'service_analytics'}
                onClick={() => setActiveSection('service_analytics')}
              />
              <SidebarSubButton
                label="Bazaar Reports"
                active={activeSection === 'noctis_reports'}
                onClick={() => setActiveSection('noctis_reports')}
              />
            </div>
          )}

          {/* Collapsible Store Trust Group */}
          <button
            type="button"
            onClick={() => {
              setAccountHealthGroupOpen(true);
              setActiveSection('account_health');
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: activeSection === 'account_health' ? '#E6F4F1' : 'transparent',
              color: activeSection === 'account_health' ? '#0D9488' : '#111827',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>🛡️</span> Store Trust
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                setAccountHealthGroupOpen((v) => !v);
              }}
              style={{ fontSize: 10, color: '#6B7280' }}
            >
              {accountHealthGroupOpen ? '▲' : '▼'}
            </span>
          </button>

          {accountHealthGroupOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 18 }}>
              <SidebarSubButton
                label="Creator Status"
                active={activeSection === 'creator_health_rating'}
                onClick={() => setActiveSection('creator_health_rating')}
              />
              <SidebarSubButton
                label="Store Rating"
                active={activeSection === 'shop_performance_score'}
                onClick={() => setActiveSection('shop_performance_score')}
              />
              <SidebarSubButton
                label="Verified Badge"
                active={activeSection === 'top_rated_seller'}
                onClick={() => setActiveSection('top_rated_seller')}
              />
              <SidebarSubButton
                label="Buyer Feedback"
                active={activeSection === 'voice_of_customer'}
                onClick={() => setActiveSection('voice_of_customer')}
              />
            </div>
          )}

          {/* Collapsible Payouts & Tax Group */}
          <button
            type="button"
            onClick={() => {
              setFinancesGroupOpen(true);
              setActiveSection('finances');
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: activeSection === 'finances' ? '#E6F4F1' : 'transparent',
              color: activeSection === 'finances' ? '#0D9488' : '#111827',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>💳</span> Payouts &amp; Tax
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                setFinancesGroupOpen((v) => !v);
              }}
              style={{ fontSize: 10, color: '#6B7280' }}
            >
              {financesGroupOpen ? '▲' : '▼'}
            </span>
          </button>

          {financesGroupOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 18 }}>
              <SidebarSubButton
                label="Order Protection"
                active={activeSection === 'insurance'}
                onClick={() => setActiveSection('insurance')}
              />
              <SidebarSubButton
                label="Balance & Wallet"
                active={activeSection === 'wallet'}
                onClick={() => setActiveSection('wallet')}
              />
              <SidebarSubButton
                label="Profit & Margin"
                active={activeSection === 'earnings_analytics'}
                onClick={() => setActiveSection('earnings_analytics')}
              />
              <SidebarSubButton
                label="Invoices & Fees"
                active={activeSection === 'bills'}
                onClick={() => setActiveSection('bills')}
              />
              <SidebarSubButton
                label="Tax & 1099-K"
                active={activeSection === 'taxes'}
                onClick={() => setActiveSection('taxes')}
              />
            </div>
          )}

          {/* Collapsible Supplier Network Group */}
          <button
            type="button"
            onClick={() => {
              setPartnerGroupOpen(true);
              setActiveSection('partner');
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: activeSection === 'partner' ? '#E6F4F1' : 'transparent',
              color: activeSection === 'partner' ? '#0D9488' : '#111827',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>🌐</span> Supplier Network
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                setPartnerGroupOpen((v) => !v);
              }}
              style={{ fontSize: 10, color: '#6B7280' }}
            >
              {partnerGroupOpen ? '▲' : '▼'}
            </span>
          </button>

          {partnerGroupOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 18 }}>
              <SidebarSubButton
                label="Creator Collabs"
                active={activeSection === 'affiliate_partner_collabs'}
                onClick={() => setActiveSection('affiliate_partner_collabs')}
              />
              <SidebarSubButton
                label="Top Partners"
                active={activeSection === 'partner_leaderboard'}
                onClick={() => setActiveSection('partner_leaderboard')}
              />
              <SidebarSubButton
                label="Carrier Network"
                active={activeSection === 'logistics_partners'}
                onClick={() => setActiveSection('logistics_partners')}
              />
            </div>
          )}

          <SidebarButton
            icon="🧩"
            label="Integrations"
            active={activeSection === 'apps'}
            onClick={() => setActiveSection('apps')}
          />

          <div style={{ marginTop: 'auto', paddingTop: 12 }}>
            <SidebarButton
              icon="💬"
              label="Support"
              active={activeSection === 'feedback'}
              onClick={() => setActiveSection('feedback')}
            />
          </div>
        </aside>

        {/* Center Main Content Area */}
        <main
          style={{
            flex: 1,
            padding: '24px 32px 48px',
            overflowY: 'auto',
            maxWidth: showAssistant ? 'calc(100vw - 564px)' : 'calc(100vw - 224px)',
          }}
        >
          {/* =====================================================================
              SCREEN 1 & 2: ADD PRODUCTS
              ===================================================================== */}
          {activeSection === 'add_products' && (
            <div style={{ maxWidth: 980, margin: '0 auto' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 16,
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#111827' }}>
                  New Product
                </h1>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() =>
                      notify('Draft preferences: Auto-save enabled · Currency: USD ($)')
                    }
                    style={topActionGrayBtn}
                  >
                    ⋯
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMediaCenterModal(true)}
                    style={topActionGrayBtn}
                  >
                    Media Vault ({draftImages.length + 5})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBrandAuthModal(true)}
                    style={topActionGrayBtn}
                  >
                    Brand Registry ({authorizedBrands.length})
                  </button>
                </div>
              </div>

              {/* Sub-tabs: New Listing | Store Rules */}
              <div
                style={{
                  display: 'flex',
                  gap: 24,
                  borderBottom: '1px solid #E5E7EB',
                  marginBottom: 18,
                }}
              >
                <button
                  type="button"
                  onClick={() => setAddTab('add')}
                  style={{
                    padding: '10px 2px',
                    border: 'none',
                    borderBottom: addTab === 'add' ? '2.5px solid #0D9488' : '2.5px solid transparent',
                    background: 'transparent',
                    color: addTab === 'add' ? '#111827' : '#6B7280',
                    fontWeight: addTab === 'add' ? 800 : 600,
                    fontSize: 14,
                    cursor: 'pointer',
                  }}
                >
                  New Listing
                </button>
                <button
                  type="button"
                  onClick={() => setAddTab('configs')}
                  style={{
                    padding: '10px 2px',
                    border: 'none',
                    borderBottom:
                      addTab === 'configs' ? '2.5px solid #0D9488' : '2.5px solid transparent',
                    background: 'transparent',
                    color: addTab === 'configs' ? '#111827' : '#6B7280',
                    fontWeight: addTab === 'configs' ? 800 : 600,
                    fontSize: 14,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  Store Rules
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: '#EF4444',
                    }}
                  />
                </button>
              </div>

              {addTab === 'configs' ? (
                <div style={whiteCardStyle}>
                  <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 800 }}>
                    Bazaar Direct Listing &amp; Catalog Sync Configurations
                  </h3>
                  <p style={{ margin: '0 0 14px', fontSize: 13, color: '#6B7280' }}>
                    Configure default warehouse rules, automated currency conversion, and instant publish into Bazaar Market &amp; Bazaar Standalone.
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <div style={{ padding: 14, borderRadius: 10, border: '1px solid #E5E7EB' }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                        ✓ Auto-Publish to Bazaar Shop &amp; Bazaar Market
                      </div>
                      <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>
                        Every product added here is immediately purchasable in Bazaar Market with Express Courier Internet Call &amp; SMS tracking.
                      </div>
                    </div>
                    <div style={{ padding: 14, borderRadius: 10, border: '1px solid #E5E7EB' }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                        ✓ 80 Connected Wholesale &amp; Dropship Partners
                      </div>
                      <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>
                        Wholesale2B, Ingram Micro, CJdropshipping, Printful, Spocket, and 75+ global suppliers pre-authorized.
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* 4 Bazaar Signature Action Cards: New Product | Bulk Import | Import Link | Store Sync */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: 12,
                      marginBottom: 18,
                    }}
                  >
                    {[
                      {
                        id: 'single' as const,
                        icon: '✦',
                        title: 'New Product',
                        desc: 'Drop photos for Bazaar AI to build your listing.',
                      },
                      {
                        id: 'bulk' as const,
                        icon: '📦',
                        title: 'Bulk Import',
                        desc: 'Upload up to 500 products with our Excel/CSV sheet.',
                      },
                      {
                        id: 'url' as const,
                        icon: '🌐',
                        title: 'Import Link',
                        desc: 'Paste any store or supplier URL to pull specs & price.',
                      },
                      {
                        id: 'sync' as const,
                        icon: '⚡',
                        title: 'Store Sync',
                        desc: 'Connect 80 Bazaar Suppliers, Shopify, Wholesale & Retail Channels.',
                      },
                    ].map((card) => {
                      const active = addMethod === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => setAddMethod(card.id)}
                          style={{
                            padding: '16px 16px',
                            borderRadius: 12,
                            border: active ? '2px solid #0D9488' : '1px solid #E5E7EB',
                            background: active
                              ? 'linear-gradient(135deg, #F0FDFA 0%, #FFFFFF 100%)'
                              : '#FFFFFF',
                            textAlign: 'left',
                            cursor: 'pointer',
                            boxShadow: active
                              ? '0 6px 16px rgba(13, 148, 136, 0.14)'
                              : '0 1px 2px rgba(0,0,0,0.04)',
                          }}
                        >
                          <div
                            style={{
                              fontSize: 16,
                              fontWeight: 800,
                              color: active ? '#0D9488' : '#374151',
                              marginBottom: 6,
                            }}
                          >
                            {card.icon}
                          </div>
                          <div style={{ fontSize: 14, fontWeight: 800, color: '#111827' }}>
                            {card.title}
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              color: '#6B7280',
                              marginTop: 4,
                              lineHeight: 1.4,
                            }}
                          >
                            {card.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Mode B: Upload in Bulk */}
                  {addMethod === 'bulk' && (
                    <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                      <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 800 }}>
                        Upload in bulk (Live CSV / JSON Catalog Importer)
                      </h3>
                      <p style={{ margin: '0 0 14px', fontSize: 12.5, color: '#6B7280' }}>
                        Upload Bazaar&apos;s live <code>marketplace.csv</code>, our Bazaar CSV template, or any product JSON array to publish up to 100 in-stock SKUs at once.
                      </p>
                      <input
                        ref={bulkInputRef}
                        type="file"
                        accept=".csv,.json"
                        style={{ display: 'none' }}
                        onChange={handleBulkFileSelect}
                      />
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          disabled={bulkImporting}
                          onClick={() => bulkInputRef.current?.click()}
                          style={{ ...tealPrimaryBtn, opacity: bulkImporting ? 0.65 : 1 }}
                        >
                          {bulkImporting ? 'Importing CSV…' : '↑ Select CSV / JSON File'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const csv =
                              'Title,Category,PriceUSD,OrigUSD,Partner,ImageURL,SKU,Specs\n"4K Broadcast Wireless Mic Kit","Podcast Audio",149.00,199.00,"Bazaar Direct","https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=640&q=80","VL-MIC-4K","Dual Channel · 250m Range"';
                            const blob = new Blob([csv], { type: 'text/csv' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'Bazaar-Shop-Bulk-Upload-Template.csv';
                            a.click();
                            notify('✓ Downloaded Bazaar-Shop-Bulk-Upload-Template.csv');
                          }}
                          style={topActionGrayBtn}
                        >
                          ⬇ Download CSV Template
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Mode C: List with a URL */}
                  {addMethod === 'url' && (
                    <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                      <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 800 }}>
                        List with a URL (Live 1-Click Product Importer)
                      </h3>
                      <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#6B7280' }}>
                        Paste any live Bazaar product link (<code>/p/&lt;sku&gt;</code> or <code>?product=&lt;sku&gt;</code>), Shopify store product URL, or OpenGraph product page to pull real title, photos &amp; price.
                      </p>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <input
                          value={urlImportInput}
                          onChange={(e) => setUrlImportInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleImportUrl();
                          }}
                          placeholder="https://conectln.com/bazaar/p/pf_live_279 or Shopify product URL"
                          style={{
                            flex: 1,
                            padding: '10px 14px',
                            borderRadius: 8,
                            border: '1px solid #D1D5DB',
                            fontSize: 13,
                          }}
                        />
                        <button
                          type="button"
                          disabled={importingUrl}
                          onClick={handleImportUrl}
                          style={{ ...tealPrimaryBtn, opacity: importingUrl ? 0.65 : 1 }}
                        >
                          {importingUrl ? 'Fetching Product…' : 'Import URL into Draft'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Mode D: Sync with Other Platforms */}
                  {addMethod === 'sync' && (
                    <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                      <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 800 }}>
                        Sync with other platforms (Bazaar Live Catalog, Printful POD, Shopify &amp; CSV Feeds)
                      </h3>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, 1fr)',
                          gap: 10,
                          marginTop: 12,
                        }}
                      >
                        {[
                          { name: 'Bazaar 80 Suppliers', status: 'Live In-Stock Catalog' },
                          { name: 'Shopify StoreSync', status: '/products.json Live Pull' },
                          { name: 'Multi-Channel FBB & Catalog', status: 'Live Feed Bridge' },
                          { name: 'Walmart Marketplace', status: 'Synced Retail SKUs' },
                          { name: 'Printful & Printify POD', status: 'Zero-Inventory Merch Sync' },
                          { name: 'Ingram Micro & TD SYNNEX', status: 'Electronics & Tech Sync' },
                        ].map((p) => (
                          <div
                            key={p.name}
                            onClick={() => setSelectedSyncPlatform(p.name)}
                            style={{
                              padding: 12,
                              borderRadius: 10,
                              border:
                                selectedSyncPlatform === p.name
                                  ? '2px solid #0D9488'
                                  : '1px solid #E5E7EB',
                              background: selectedSyncPlatform === p.name ? '#F0FDFA' : '#F9FAFB',
                              cursor: 'pointer',
                            }}
                          >
                            <div style={{ fontWeight: 800, fontSize: 13 }}>{p.name}</div>
                            <div style={{ fontSize: 11.5, color: '#0D9488', marginTop: 3 }}>
                              ● {p.status}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          gap: 10,
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          marginTop: 14,
                          paddingTop: 12,
                          borderTop: '1px solid #E5E7EB',
                        }}
                      >
                        <input
                          value={syncCustomUrl}
                          onChange={(e) => setSyncCustomUrl(e.target.value)}
                          placeholder="Optional store or CSV feed URL (leave blank for Bazaar live in-stock feed)"
                          style={{
                            flex: 1,
                            minWidth: 240,
                            padding: '9px 12px',
                            borderRadius: 8,
                            border: '1px solid #D1D5DB',
                            fontSize: 12.5,
                          }}
                        />
                        <select
                          value={syncLimit}
                          onChange={(e) => setSyncLimit(Number(e.target.value) || 24)}
                          style={{
                            padding: '9px 10px',
                            borderRadius: 8,
                            border: '1px solid #D1D5DB',
                            fontSize: 12.5,
                            background: '#FFFFFF',
                          }}
                        >
                          <option value={12}>Sync 12 SKUs</option>
                          <option value={24}>Sync 24 SKUs</option>
                          <option value={50}>Sync 50 SKUs</option>
                        </select>
                        <button
                          type="button"
                          disabled={syncingPlatform}
                          onClick={() => handleStoreSync(selectedSyncPlatform)}
                          style={{ ...tealPrimaryBtn, opacity: syncingPlatform ? 0.65 : 1 }}
                        >
                          {syncingPlatform
                            ? 'Syncing Live SKUs…'
                            : `Sync ${selectedSyncPlatform} Now →`}
                        </button>
                      </div>
                      {lastSyncSummary && (
                        <div style={{ marginTop: 8, fontSize: 12, fontWeight: 700, color: '#0D9488' }}>
                          {lastSyncSummary}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Main Bazaar AI Visual Product Builder Card */}
                  <div style={whiteCardStyle}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#111827' }}>
                      <span style={{ color: '#0D9488', marginRight: 6 }}>✦</span>
                      Bazaar AI Visual Product Builder — Drop studio photos to auto-build your listing
                    </div>
                    <div style={{ fontSize: 12, color: '#6B7280', marginTop: 3, marginBottom: 14 }}>
                      Up to 10 MB per high-res asset · Formats: JPG, JPEG, PNG, WebP
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      style={{ display: 'none' }}
                      onChange={handleImageFileSelect}
                    />

                    {/* Dashed Dropzone Box */}
                    <div
                      style={{
                        border: '1.5px dashed #D1D5DB',
                        borderRadius: 12,
                        background: '#FAFAFA',
                        padding: '32px 20px 24px',
                        textAlign: 'center',
                      }}
                    >
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          width: 64,
                          height: 64,
                          margin: '0 auto 12px',
                          borderRadius: 18,
                          background: 'linear-gradient(180deg, #CCFBF1 0%, #FCE7F3 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 30,
                          cursor: 'pointer',
                          boxShadow: '0 4px 12px rgba(13, 148, 136, 0.14)',
                        }}
                      >
                        ☁️
                      </div>

                      <div style={{ fontSize: 13.5, color: '#374151', fontWeight: 600 }}>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#0D9488',
                            fontWeight: 800,
                            cursor: 'pointer',
                            padding: 0,
                            fontSize: 13.5,
                          }}
                        >
                          {uploadingImage ? 'Uploading image…' : 'Upload file'}
                        </button>{' '}
                        or choose from{' '}
                        <button
                          type="button"
                          onClick={() => setShowMediaCenterModal(true)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#0D9488',
                            fontWeight: 800,
                            cursor: 'pointer',
                            padding: 0,
                            fontSize: 13.5,
                          }}
                        >
                          Media center
                        </button>
                      </div>

                      {draftImages.length > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'center',
                            gap: 10,
                            marginTop: 14,
                            flexWrap: 'wrap',
                          }}
                        >
                          {draftImages.map((imgUrl, idx) => (
                            <div
                              key={idx}
                              style={{
                                position: 'relative',
                                width: 68,
                                height: 68,
                                borderRadius: 8,
                                overflow: 'hidden',
                                border: '2px solid #0D9488',
                              }}
                            >
                              <img
                                src={imgUrl}
                                alt="Draft upload"
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      <div
                        style={{
                          fontSize: 11.5,
                          color: '#6B7280',
                          marginTop: 22,
                          marginBottom: 10,
                          fontWeight: 600,
                        }}
                      >
                        Sample images for best results
                      </div>

                      {/* 5 Sample Image Cards: Main image, Model shot, Size chart, Care label, Hang tag */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'center',
                          gap: 12,
                          flexWrap: 'wrap',
                        }}
                      >
                        {SAMPLE_GUIDE_SHOTS.map((shot) => (
                          <div
                            key={shot.label}
                            onClick={() => {
                              setDraftImages((prev) =>
                                prev.includes(shot.img) ? prev : [shot.img, ...prev]
                              );
                              notify(`✓ Added "${shot.label}" reference image to draft!`);
                            }}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 5,
                              cursor: 'pointer',
                            }}
                          >
                            <div
                              style={{
                                width: 58,
                                height: 58,
                                borderRadius: 6,
                                overflow: 'hidden',
                                border: draftImages.includes(shot.img)
                                  ? '2px solid #0D9488'
                                  : '1px solid #E5E7EB',
                                background: '#FFFFFF',
                              }}
                            >
                              <img
                                src={shot.img}
                                alt={shot.label}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            </div>
                            <span style={{ fontSize: 11, color: '#6B7280' }}>{shot.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Quick Structured Product Metadata Row */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '2fr 1.1fr 0.8fr 1.1fr',
                        gap: 10,
                        marginTop: 18,
                      }}
                    >
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#374151' }}>
                          Product Title
                        </label>
                        <input
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          placeholder="e.g. Bazaar Direct 4K Wireless Studio Mic Kit"
                          style={lightInputStyle}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#374151' }}>
                          Category
                        </label>
                        <select
                          value={draftCategory}
                          onChange={(e) => setDraftCategory(e.target.value)}
                          style={lightInputStyle}
                        >
                          <option value="Creator Gear">Creator Gear</option>
                          <option value="Cameras & Optics">Cameras &amp; Optics</option>
                          <option value="Podcast Audio">Podcast Audio</option>
                          <option value="Live Broadcast">Live Broadcast</option>
                          <option value="Apparel & Merch">Apparel &amp; Merch</option>
                          <option value="Home & Studio">Home &amp; Studio</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#374151' }}>
                          Price ($ USD)
                        </label>
                        <input
                          value={draftPrice}
                          onChange={(e) => setDraftPrice(e.target.value)}
                          placeholder="49.00"
                          style={lightInputStyle}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#374151' }}>
                          Supplier / Brand
                        </label>
                        <input
                          value={draftPartner}
                          onChange={(e) => setDraftPartner(e.target.value)}
                          placeholder="Bazaar Direct"
                          style={lightInputStyle}
                        />
                      </div>
                    </div>

                    {/* Product Specifications & Variants Prompt */}
                    <div style={{ marginTop: 16 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 800, color: '#111827' }}>
                        Product Specifications, Variants &amp; Smart Pricing Prompt
                      </div>
                      <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2, marginBottom: 8 }}>
                        Describe key specs, finish, bundle contents, or pricing and Bazaar AI will format your Bazaar Market listing automatically.
                      </div>
                      <textarea
                        rows={3}
                        value={draftDetails}
                        onChange={(e) => setDraftDetails(e.target.value)}
                        placeholder="Color: white, red, blue. Size: S, M, L. Price: $5."
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: '1px solid #D1D5DB',
                          fontSize: 13,
                          color: '#111827',
                          boxSizing: 'border-box',
                          fontFamily: 'inherit',
                        }}
                      />
                    </div>

                    <div
                      style={{
                        marginTop: 16,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                      }}
                    >
                      <span style={{ fontSize: 12, color: '#6B7280' }}>
                        Syncs directly to <strong>Bazaar Direct</strong> &amp; <strong>Bazaar Market</strong> ({sellerListings.length} active seller products)
                      </span>
                      <button
                        type="button"
                        disabled={publishingProduct}
                        onClick={handleGenerateAndPublishDraft}
                        style={tealPrimaryBtn}
                      >
                        {publishingProduct
                          ? 'Generating & Publishing Draft…'
                          : '✨ Generate Draft & Publish to Shop'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* =====================================================================
              SCREEN 3: PRODUCT RATINGS
              ===================================================================== */}
          {activeSection === 'product_ratings' && (
            <div style={{ maxWidth: 1020, margin: '0 auto' }}>
              <h1 style={{ margin: '0 0 16px', fontSize: 24, fontWeight: 800 }}>
                Reviews &amp; Ratings
              </h1>

              <div
                style={{
                  display: 'flex',
                  gap: 24,
                  borderBottom: '1px solid #E5E7EB',
                  marginBottom: 18,
                }}
              >
                {[
                  { id: 'overall' as const, label: 'Overall' },
                  {
                    id: 'shop' as const,
                    label: `Bazaar Shop reviews ${sellerListings.length}`,
                  },
                  { id: 'imported' as const, label: 'Imported reviews 18' },
                  { id: 'incentivized' as const, label: 'Incentivized reviews 6' },
                ].map((t) => {
                  const active = ratingsTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setRatingsTab(t.id)}
                      style={{
                        padding: '10px 2px',
                        border: 'none',
                        borderBottom: active ? '2.5px solid #0D9488' : '2.5px solid transparent',
                        background: 'transparent',
                        color: active ? '#0D9488' : '#4B5563',
                        fontWeight: active ? 800 : 600,
                        fontSize: 13.5,
                        cursor: 'pointer',
                      }}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 14 }}>
                  <span style={{ fontSize: 16, fontWeight: 800 }}>Review performance</span>
                  <span style={{ fontSize: 11.5, color: '#9CA3AF' }}>
                    Last updated: Nov 27, 6:29 PM
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '290px 1fr',
                    gap: 24,
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div
                      style={{
                        padding: 14,
                        borderRadius: 10,
                        background: '#F9FAFB',
                        border: '1px solid #E5E7EB',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 12.5,
                          fontWeight: 700,
                          color: '#374151',
                          textDecoration: 'underline',
                          textDecorationStyle: 'dotted',
                        }}
                      >
                        Product review coverage
                      </div>
                      <div style={{ fontSize: 22, fontWeight: 900, margin: '6px 0' }}>
                        94.2 %
                      </div>
                      <div style={{ fontSize: 11.5, color: '#6B7280', lineHeight: 1.4 }}>
                        0 products without reviews. Create review coupons or import reviews to help increase coverage and drive your GMV.{' '}
                        <button
                          type="button"
                          onClick={() => setActiveSection('add_products')}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#0D9488',
                            fontWeight: 700,
                            cursor: 'pointer',
                            padding: 0,
                            fontSize: 11.5,
                          }}
                        >
                          View products
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        padding: 14,
                        borderRadius: 10,
                        background: '#F9FAFB',
                        border: '1px solid #E5E7EB',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 12.5,
                          fontWeight: 700,
                          color: '#374151',
                          textDecoration: 'underline',
                          textDecorationStyle: 'dotted',
                        }}
                      >
                        Negative review rate
                      </div>
                      <div style={{ fontSize: 22, fontWeight: 900, margin: '6px 0' }}>
                        0.0 %
                      </div>
                      <div style={{ fontSize: 11.5, color: '#6B7280', lineHeight: 1.4 }}>
                        Reply to negative reviews. Respond quickly to help build product credibility.{' '}
                        <button
                          type="button"
                          onClick={() =>
                            notify('✓ Zero negative reviews pending response in Bazaar Direct!')
                          }
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#0D9488',
                            fontWeight: 700,
                            cursor: 'pointer',
                            padding: 0,
                            fontSize: 11.5,
                          }}
                        >
                          Reply now
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 7-Day Review Coverage Line Chart */}
                  <div style={{ padding: '8px 12px' }}>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 18,
                        borderBottom: '1px solid #E5E7EB',
                        paddingBottom: 8,
                      }}
                    >
                      {['100%', '80%', '60%', '40%', '20%', '0%'].map((pct) => (
                        <div
                          key={pct}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            fontSize: 11,
                            color: '#9CA3AF',
                          }}
                        >
                          <span>{pct}</span>
                          <div
                            style={{
                              flex: 1,
                              height: 1,
                              background: '#F3F4F6',
                              margin: '0 10px',
                            }}
                          />
                          <span>{pct}</span>
                        </div>
                      ))}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 11,
                        color: '#6B7280',
                        marginTop: 8,
                        padding: '0 24px',
                      }}
                    >
                      {['Nov 19', 'Nov 20', 'Nov 21', 'Nov 22', 'Nov 23', 'Nov 24', 'Nov 25'].map(
                        (d) => (
                          <span key={d}>{d}</span>
                        )
                      )}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'center',
                        gap: 24,
                        marginTop: 14,
                        fontSize: 12,
                        color: '#374151',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 2,
                            background: '#0D9488',
                          }}
                        />
                        Products with reviews
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 2,
                            background: '#EC4899',
                          }}
                        />
                        Negative review
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div style={whiteCardStyle}>
                <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                  <input
                    value={ratingsSearch}
                    onChange={(e) => setRatingsSearch(e.target.value)}
                    placeholder="🔍 Search by product name or ID"
                    style={{
                      width: 260,
                      padding: '7px 12px',
                      borderRadius: 8,
                      border: '1px solid #D1D5DB',
                      fontSize: 12.5,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setRatingsFilterNoReviews((v) => !v)}
                    style={{
                      ...topActionGrayBtn,
                      borderColor: ratingsFilterNoReviews ? '#0D9488' : '#D1D5DB',
                      color: ratingsFilterNoReviews ? '#0D9488' : '#374151',
                    }}
                  >
                    No reviews: 0
                  </button>
                  <button type="button" style={topActionGrayBtn}>
                    No orders: 0
                  </button>
                  <button type="button" style={topActionGrayBtn}>
                    ⚙ Filter
                  </button>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr
                      style={{
                        background: '#F9FAFB',
                        borderBottom: '1px solid #E5E7EB',
                        color: '#6B7280',
                        textAlign: 'left',
                      }}
                    >
                      <th style={{ padding: '10px 12px' }}>Product</th>
                      <th style={{ padding: '10px 12px' }}>Bazaar Shop reviews ↕</th>
                      <th style={{ padding: '10px 12px' }}>Imported reviews ↕</th>
                      <th style={{ padding: '10px 12px' }}>Rating and recommendations ↕</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRatingsListings.map((item) => (
                      <tr key={item.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              style={{
                                width: 42,
                                height: 42,
                                borderRadius: 6,
                                objectFit: 'cover',
                                border: '1px solid #E5E7EB',
                              }}
                            />
                            <div>
                              <div style={{ fontWeight: 700, color: '#111827' }}>{item.title}</div>
                              <div style={{ fontSize: 11.5, color: '#6B7280' }}>
                                SKU: {item.sku} · ${Number(item.priceUsd).toFixed(2)}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '12px', fontWeight: 700 }}>{item.reviewsCount}</td>
                        <td style={{ padding: '12px', color: '#6B7280' }}>12 synced</td>
                        <td style={{ padding: '12px', color: '#0D9488', fontWeight: 800 }}>
                          {item.rating || '5.0 ★'} (100% Positive)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =====================================================================
              SCREEN 4: PRODUCT OPPORTUNITIES
              ===================================================================== */}
          {activeSection === 'product_opportunities' && (
            <div style={{ maxWidth: 1040, margin: '0 auto' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 14,
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
                  Trending Demand <span style={{ fontSize: 14, color: '#9CA3AF' }}>ⓘ</span>
                </h1>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    value={oppSearch}
                    onChange={(e) => setOppSearch(e.target.value)}
                    placeholder="Search by product name or keyword 🔍"
                    style={{
                      width: 250,
                      padding: '7px 12px',
                      borderRadius: 8,
                      border: '1px solid #D1D5DB',
                      fontSize: 12.5,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      notify(
                        `Saved opportunities: ${opportunities.filter((o) => o.saved).length} keywords bookmarked.`
                      )
                    }
                    style={topActionGrayBtn}
                  >
                    Saved opportunities ({opportunities.filter((o) => o.saved).length})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      notify(`Your submissions: ${sellerListings.length} active products in Bazaar Direct.`)
                    }
                    style={topActionGrayBtn}
                  >
                    Your submissions ({sellerListings.length})
                  </button>
                </div>
              </div>

              <div
                style={{
                  padding: '18px 24px',
                  borderRadius: 12,
                  background: 'linear-gradient(90deg, #CCFBF1 0%, #E0F2FE 100%)',
                  border: '1px solid #99F6E4',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 18,
                }}
              >
                <div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: '#0F766E' }}>
                    Selected by Bazaar Shop to accelerate your growth.
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                    {[0, 1, 2, 3, 4].map((dot) => (
                      <span
                        key={dot}
                        style={{
                          width: 18,
                          height: 3,
                          borderRadius: 2,
                          background: dot === 2 ? '#0F766E' : '#99F6E4',
                        }}
                      />
                    ))}
                  </div>
                </div>
                <div style={{ fontSize: 34 }}>📈</div>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: 24,
                  borderBottom: '1px solid #E5E7EB',
                  marginBottom: 16,
                }}
              >
                {[
                  { id: 'high_potential' as const, label: 'High-potential products' },
                  { id: 'trending_keywords' as const, label: 'Trending keywords' },
                  { id: 'best_sellers' as const, label: 'Best sellers from other shops' },
                ].map((t) => {
                  const active = oppTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setOppTab(t.id)}
                      style={{
                        padding: '10px 2px',
                        border: 'none',
                        borderBottom: active ? '2.5px solid #111827' : '2.5px solid transparent',
                        background: 'transparent',
                        color: active ? '#111827' : '#6B7280',
                        fontWeight: active ? 800 : 600,
                        fontSize: 13.5,
                        cursor: 'pointer',
                      }}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div style={whiteCardStyle}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 14,
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: 6,
                        background: '#CCFBF1',
                        color: '#0F766E',
                        fontWeight: 800,
                        fontSize: 12,
                      }}
                    >
                      All
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>
                      Top search keywords
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#EA580C' }}>
                      🔥 Trending Insights
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" style={topActionGrayBtn}>
                      ⚙ Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => notify('Refreshed live global trend keywords!')}
                      style={topActionGrayBtn}
                    >
                      ↻
                    </button>
                  </div>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr
                      style={{
                        background: '#F9FAFB',
                        borderBottom: '1px solid #E5E7EB',
                        color: '#6B7280',
                        textAlign: 'left',
                      }}
                    >
                      <th style={{ padding: '10px 12px' }}>Keywords</th>
                      <th style={{ padding: '10px 12px' }}>Reference images ⓘ</th>
                      <th style={{ padding: '10px 12px' }}>Category</th>
                      <th style={{ padding: '10px 12px' }}>Source of leads</th>
                      <th style={{ padding: '10px 12px' }}>Searches ⓘ ↕</th>
                      <th style={{ padding: '10px 12px' }}>Active products ⓘ ↕</th>
                      <th style={{ padding: '10px 12px' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOpportunities.map((item) => (
                      <tr key={item.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '12px', fontWeight: 700 }}>
                          <button
                            type="button"
                            onClick={() =>
                              setOpportunities((prev) =>
                                prev.map((x) =>
                                  x.id === item.id ? { ...x, saved: !x.saved } : x
                                )
                              )
                            }
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              marginRight: 8,
                              color: item.saved ? '#0D9488' : '#9CA3AF',
                              fontSize: 14,
                            }}
                            title="Bookmark keyword opportunity"
                          >
                            {item.saved ? '★' : '☆'}
                          </button>
                          {item.keyword}
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {item.images.map((img, i) => (
                              <img
                                key={i}
                                src={img}
                                alt={item.keyword}
                                style={{
                                  width: 34,
                                  height: 34,
                                  borderRadius: 4,
                                  objectFit: 'cover',
                                  border: '1px solid #E5E7EB',
                                }}
                              />
                            ))}
                          </div>
                        </td>
                        <td style={{ padding: '12px', color: '#374151' }}>{item.category}</td>
                        <td style={{ padding: '12px' }}>
                          <span
                            style={{
                              textDecoration: 'underline',
                              textDecorationStyle: 'dotted',
                              color: '#4B5563',
                            }}
                          >
                            {item.source}
                          </span>
                        </td>
                        <td style={{ padding: '12px', fontWeight: 700 }}>{item.searches}</td>
                        <td style={{ padding: '12px' }}>{item.activeProducts}</td>
                        <td style={{ padding: '12px' }}>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => setSelectedOpportunity(item)}
                              style={topActionGrayBtn}
                            >
                              View details
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDraftTitle(
                                  `Bazaar Direct · ${item.keyword.replace(/^#\s*/, '').toUpperCase()}`
                                );
                                setDraftCategory(
                                  item.category.includes('shirt') || item.category.includes('Hat')
                                    ? 'Apparel & Merch'
                                    : 'Home & Studio'
                                );
                                setDraftPrice(String(item.suggestedPrice));
                                setDraftImages(item.images);
                                setActiveSection('add_products');
                                notify(
                                  `✓ Loaded "${item.keyword}" into Add Products draft!`
                                );
                              }}
                              style={{
                                ...topActionGrayBtn,
                                color: '#0D9488',
                                borderColor: '#99F6E4',
                              }}
                              title="Create listing from this opportunity"
                            >
                              + List
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =====================================================================
              SCREEN 5: SALES ACCELERATOR
              ===================================================================== */}
          {activeSection === 'sales_accelerator' && (
            <div style={{ maxWidth: 980, margin: '0 auto' }}>
              <div
                style={{
                  padding: '10px 16px',
                  borderRadius: 8,
                  background: '#FEF3C7',
                  border: '1px solid #FDE68A',
                  color: '#92400E',
                  fontSize: 12.5,
                  fontWeight: 600,
                  marginBottom: 16,
                }}
              >
                ⚠️ Daily growth rewards are paused from Nov 1 – Dec 31, 2026. Previously earned rewards are not affected. Focus on campaign tasks for these products.
              </div>

              <h1 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 800 }}>
                Sales Booster
              </h1>
              <p style={{ margin: '0 0 16px', fontSize: 13, color: '#6B7280' }}>
                Turn your high-potential listings into top-selling spotlight products
              </p>

              <div
                style={{
                  borderBottom: '1px solid #E5E7EB',
                  marginBottom: 18,
                  display: 'flex',
                }}
              >
                <span
                  style={{
                    padding: '8px 2px',
                    borderBottom: '2.5px solid #0D9488',
                    fontWeight: 800,
                    fontSize: 14,
                    color: '#111827',
                  }}
                >
                  Strategic key products optimization
                </span>
              </div>

              <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>
                  Increase sales of your spotlight products to unlock more rewards
                </div>
                <div style={{ fontSize: 12.5, color: '#6B7280', marginTop: 3, marginBottom: 16 }}>
                  Bring eligible Spotlight products to Bazaar Shop, complete key product tasks, and unlock platform support.
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 12,
                  }}
                >
                  <div
                    onClick={() => setActiveSection('product_opportunities')}
                    style={{
                      padding: 16,
                      borderRadius: 10,
                      background: '#F9FAFB',
                      border: '1px solid #E5E7EB',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontSize: 13.5, fontWeight: 800, textDecoration: 'underline', textDecorationStyle: 'dotted' }}>
                      1. Meet the eligibility criteria
                    </div>
                    <div style={{ fontSize: 12, color: '#0D9488', fontWeight: 700, marginTop: 6 }}>
                      Explore opportunities &gt;
                    </div>
                  </div>

                  <div
                    onClick={() => setActiveSection('search_optimization')}
                    style={{
                      padding: 16,
                      borderRadius: 10,
                      background: '#F9FAFB',
                      border: '1px solid #E5E7EB',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontSize: 13.5, fontWeight: 800, textDecoration: 'underline', textDecorationStyle: 'dotted' }}>
                      2. Complete basic reward tasks
                    </div>
                    <div style={{ fontSize: 12, color: '#0D9488', fontWeight: 700, marginTop: 6 }}>
                      View tasks &gt;
                    </div>
                  </div>

                  <div
                    onClick={() => setActiveSection('add_products')}
                    style={{
                      padding: '16px',
                      borderRadius: 10,
                      background: '#F9FAFB',
                      border: '1px solid #E5E7EB',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontSize: 13.5, fontWeight: 800, textDecoration: 'underline', textDecorationStyle: 'dotted' }}>
                      3. Grow strategic key products
                    </div>
                    <div style={{ fontSize: 12, color: '#0D9488', fontWeight: 700, marginTop: 6 }}>
                      View completed products ({sellerListings.length}) &gt;
                    </div>
                  </div>
                </div>
              </div>

              <div style={whiteCardStyle}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <div style={{ fontSize: 15, fontWeight: 800 }}>
                    Active Spotlight Candidate Products ({sellerListings.length})
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setActiveSection('add_products')}
                      style={topActionGrayBtn}
                    >
                      + Add products
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('product_opportunities')}
                      style={tealPrimaryBtn}
                    >
                      Explore Product opportunities
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {sellerListings.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: 14,
                        borderRadius: 10,
                        border: '1px solid #E5E7EB',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover' }}
                        />
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 13 }}>{item.title}</div>
                          <div style={{ fontSize: 11.5, color: '#0D9488', fontWeight: 700, marginTop: 2 }}>
                            ${Number(item.priceUsd).toFixed(2)} · Eligible for 2.5x Feed Traffic Boost
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          notify(`🚀 Enrolled "${item.title}" in Sales Accelerator Spotlight Boost!`)
                        }
                        style={tealPrimaryBtn}
                      >
                        Boost
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              SCREEN 6: SEARCH OPTIMIZATION
              ===================================================================== */}
          {activeSection === 'search_optimization' && (
            <div style={{ maxWidth: 1040, margin: '0 auto' }}>
              <h1 style={{ margin: '0 0 16px', fontSize: 24, fontWeight: 800 }}>
                Search &amp; SEO
              </h1>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 310px',
                  gap: 16,
                  marginBottom: 18,
                }}
              >
                <div style={whiteCardStyle}>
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
                    <span style={{ fontSize: 16, fontWeight: 800 }}>Search data overview</span>
                    <span style={{ fontSize: 11.5, color: '#6B7280' }}>
                      Date <strong>11/20/2026 - 11/26/2026</strong> | Compare 11/13/2026 - 11/19/2026
                    </span>
                  </div>

                  <div style={{ marginBottom: 14 }}>
                    <select
                      value={searchContentType}
                      onChange={(e) => setSearchContentType(e.target.value)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 8,
                        border: '1px solid #D1D5DB',
                        fontSize: 12.5,
                      }}
                    >
                      <option>Content type</option>
                      <option>9:16 Short Videos</option>
                      <option>LIVE TV Selling Broadcasts</option>
                      <option>Product Cards</option>
                    </select>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: 12,
                      marginBottom: 16,
                    }}
                  >
                    {[
                      { label: 'Search GMV ⓘ', val: '$14,820.00', delta: '▲ 34%', active: true },
                      { label: 'Search order volume ⓘ', val: '218', delta: '▲ 28%' },
                      { label: 'Search SKU order ⓘ', val: '264', delta: '▲ 31%' },
                      { label: 'Search impressions ⓘ', val: '84.6K', delta: '▲ 42%' },
                      { label: 'Search CTR ⓘ', val: '6.8%', delta: '▲ 14%' },
                      { label: 'Search CVR ⓘ', val: '4.2%', delta: '▲ 19%' },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 10,
                          background: kpi.active ? '#F0FDFA' : '#F9FAFB',
                          border: kpi.active ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                        }}
                      >
                        <div style={{ fontSize: 12, color: '#4B5563', fontWeight: 700 }}>
                          {kpi.label}
                        </div>
                        <div style={{ fontSize: 19, fontWeight: 900, marginTop: 4 }}>
                          {kpi.val}{' '}
                          <span style={{ fontSize: 11.5, color: '#0D9488', fontWeight: 800 }}>
                            {kpi.delta}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: 18, fontSize: 11.5, color: '#4B5563' }}>
                    <span>
                      <strong style={{ color: '#0D9488' }}>●</strong> My shop
                    </span>
                    <span>
                      <strong style={{ color: '#F59E0B' }}>●</strong> Industry benchmark
                    </span>
                    <span>
                      <strong style={{ color: '#3B82F6' }}>●</strong> Industry benchmark leader
                    </span>
                    <span>
                      <strong style={{ color: '#10B981' }}>●</strong> Industry top performer
                    </span>
                  </div>
                </div>

                <div style={whiteCardStyle}>
                  <div style={{ fontSize: 16, fontWeight: 800 }}>Ranking</div>
                  <div style={{ fontSize: 11.5, color: '#9CA3AF', marginTop: 2, marginBottom: 12 }}>
                    11/20/2026-11/26/2026
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
                    <button
                      type="button"
                      onClick={() => setSearchRankMode('shop')}
                      style={{
                        padding: '5px 12px',
                        borderRadius: 6,
                        border:
                          searchRankMode === 'shop' ? '1.5px solid #0D9488' : '1px solid #D1D5DB',
                        background: searchRankMode === 'shop' ? '#F0FDFA' : '#FFFFFF',
                        color: searchRankMode === 'shop' ? '#0D9488' : '#374151',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Shop
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchRankMode('product')}
                      style={{
                        padding: '5px 12px',
                        borderRadius: 6,
                        border:
                          searchRankMode === 'product' ? '1.5px solid #0D9488' : '1px solid #D1D5DB',
                        background: searchRankMode === 'product' ? '#F0FDFA' : '#FFFFFF',
                        color: searchRankMode === 'product' ? '#0D9488' : '#374151',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Product
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {sellerListings.slice(0, 4).map((item, idx) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: 12.5,
                          paddingBottom: 8,
                          borderBottom: '1px solid #F3F4F6',
                        }}
                      >
                        <span style={{ fontWeight: 700 }}>
                          #{idx + 1} {item.title.slice(0, 26)}…
                        </span>
                        <span style={{ color: '#0D9488', fontWeight: 800 }}>
                          ${Number(item.priceUsd).toFixed(0)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div style={whiteCardStyle}>
                <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>
                  Post-view search optimization <span style={{ color: '#9CA3AF' }}>ⓘ</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    gap: 20,
                    borderBottom: '1px solid #E5E7EB',
                    marginBottom: 14,
                  }}
                >
                  {[
                    { id: 'my_videos' as const, label: 'My videos' },
                    { id: 'creator_videos' as const, label: 'Creator videos' },
                    { id: 'top_videos' as const, label: 'Top videos' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSearchOptTab(t.id)}
                      style={{
                        padding: '8px 2px',
                        border: 'none',
                        borderBottom:
                          searchOptTab === t.id ? '2.5px solid #0D9488' : '2.5px solid transparent',
                        background: 'transparent',
                        color: searchOptTab === t.id ? '#0D9488' : '#6B7280',
                        fontWeight: 800,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, 1fr)',
                    gap: 12,
                    padding: 12,
                    background: '#F9FAFB',
                    borderRadius: 10,
                    fontSize: 12.5,
                  }}
                >
                  <div>
                    <div style={{ color: '#6B7280' }}>Video impressions ⓘ</div>
                    <div style={{ fontWeight: 900, fontSize: 16, marginTop: 4 }}>248.4K</div>
                  </div>
                  <div>
                    <div style={{ color: '#6B7280' }}>Search volume ⓘ</div>
                    <div style={{ fontWeight: 900, fontSize: 16, marginTop: 4 }}>19.2K</div>
                  </div>
                  <div>
                    <div style={{ color: '#6B7280' }}>Search product impressions ⓘ</div>
                    <div style={{ fontWeight: 900, fontSize: 16, marginTop: 4 }}>64.1K</div>
                  </div>
                  <div>
                    <div style={{ color: '#6B7280' }}>Search orders ⓘ</div>
                    <div style={{ fontWeight: 900, fontSize: 16, marginTop: 4 }}>218</div>
                  </div>
                  <div>
                    <div style={{ color: '#6B7280' }}>Search GMV ⓘ</div>
                    <div style={{ fontWeight: 900, fontSize: 16, marginTop: 4, color: '#0D9488' }}>
                      $14,820.00
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              SCREEN 7: LOGISTICS OVERVIEW
              ===================================================================== */}
          {activeSection === 'logistics' && (
            <div style={{ maxWidth: 1040, margin: '0 auto' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 16,
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
                  Fulfillment &amp; Delivery Hub
                </h1>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() =>
                      notify('🚚 3-Day Express Badge active on all Bazaar Direct & Bazaar Market listings!')
                    }
                    style={topActionGrayBtn}
                  >
                    🚚 3-Day Express Badge
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('warehouse_shipping')}
                    style={topActionGrayBtn}
                  >
                    Warehouses
                  </button>
                  <button type="button" style={topActionGrayBtn}>
                    ⋯
                  </button>
                </div>
              </div>

              {showFestiveNotice && (
                <div
                  style={{
                    padding: '14px 18px',
                    borderRadius: 10,
                    background: '#FFFBEB',
                    border: '1px solid #FDE68A',
                    marginBottom: 18,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#92400E' }}>
                      ⚠️ Adjustment to the 3-day delivery badge
                    </div>
                    <div style={{ fontSize: 12.5, color: '#78350F', marginTop: 4, lineHeight: 1.45 }}>
                      During the year-end festive season, 3-day delivery badge coverage will be adjusted to maintain reliable delivery promises amid higher parcel volumes and potential delays. Your shop may have lower badge coverage during this period. No action is required.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFestiveNotice(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#92400E',
                      cursor: 'pointer',
                      fontSize: 14,
                      fontWeight: 800,
                    }}
                  >
                    ✕
                  </button>
                </div>
              )}

              <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <span style={{ fontSize: 16, fontWeight: 800 }}>Logistics performance</span>
                  <span style={{ fontSize: 11.5, color: '#9CA3AF' }}>Last updated: Just now</span>
                </div>

                <div style={{ fontSize: 12, fontWeight: 700, color: '#6B7280', marginBottom: 8 }}>
                  Compliance
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: 12,
                    marginBottom: 16,
                  }}
                >
                  {[
                    { label: 'On-time delivery rate ⓘ', val: '99.4 %' },
                    { label: 'Late dispatch rate ⓘ', val: '0.2 %' },
                    { label: 'Valid tracking rate ⓘ', val: '100.0 %' },
                    { label: 'Seller fault cancellation rate ⓘ', val: '0.0 %' },
                  ].map((m) => (
                    <div
                      key={m.label}
                      style={{
                        padding: '14px',
                        borderRadius: 10,
                        border: '1px solid #E5E7EB',
                        background: '#FFFFFF',
                      }}
                    >
                      <div style={{ fontSize: 12, color: '#374151', fontWeight: 700 }}>
                        {m.label}
                      </div>
                      <div style={{ fontSize: 20, fontWeight: 900, marginTop: 8 }}>{m.val}</div>
                    </div>
                  ))}
                </div>

                <div style={{ fontSize: 12, fontWeight: 700, color: '#6B7280', marginBottom: 8 }}>
                  Growth
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: 12,
                  }}
                >
                  {[
                    { label: 'Package volume ⓘ', val: '1,247' },
                    { label: '3-day delivery badge coverage ⓘ', val: '96.5 %' },
                    { label: '3-day delivery rate ⓘ', val: '98.2 %' },
                    { label: '1-day dispatch rate ⓘ', val: '99.1 %' },
                  ].map((m) => (
                    <div
                      key={m.label}
                      style={{
                        padding: '14px',
                        borderRadius: 10,
                        border: '1px solid #E5E7EB',
                        background: '#FFFFFF',
                      }}
                    >
                      <div style={{ fontSize: 12, color: '#374151', fontWeight: 700 }}>
                        {m.label}
                      </div>
                      <div style={{ fontSize: 20, fontWeight: 900, marginTop: 8 }}>{m.val}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={whiteCardStyle}>
                <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>
                  Compare shipping methods
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 14,
                  }}
                >
                  {[
                    {
                      id: 'fbv' as const,
                      badge: 'Bazaar FBB',
                      title: 'Fulfilled by Bazaar (FBB)',
                      desc: "Bazaar Shop's end-to-end fulfillment solution with Express Courier GPS, Bazaar Network Internet Voice Call, and SMS Gateway.",
                    },
                    {
                      id: 'collection' as const,
                      badge: 'Collection',
                      title: 'Collection by Bazaar',
                      desc: 'Use upgraded Bazaar Shipping plus on-site package pickup.',
                    },
                    {
                      id: 'shipping' as const,
                      badge: 'Partnered Carriers',
                      title: 'Bazaar Shipping',
                      desc: "Ship with Bazaar Shop's partnered carriers.",
                    },
                  ].map((method) => {
                    const active = selectedShippingMethod === method.id;
                    return (
                      <div
                        key={method.id}
                        style={{
                          padding: 18,
                          borderRadius: 12,
                          border: active ? '2px solid #0D9488' : '1px solid #E5E7EB',
                          background: active ? '#F0FDFA' : '#FFFFFF',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: 12,
                        }}
                      >
                        <div>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 8px',
                              borderRadius: 6,
                              background: '#0A0B0E',
                              color: '#21C9B7',
                              fontSize: 11,
                              fontWeight: 900,
                              marginBottom: 8,
                            }}
                          >
                            {method.badge}
                          </span>
                          <div style={{ fontSize: 15, fontWeight: 800 }}>{method.title}</div>
                          <div
                            style={{
                              fontSize: 12.5,
                              color: '#4B5563',
                              marginTop: 6,
                              lineHeight: 1.45,
                            }}
                          >
                            {method.desc}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (method.id === 'fbv') {
                              setActiveSection('fbv');
                            } else {
                              setSelectedShippingMethod(method.id);
                              notify(`✓ Activated "${method.title}" for Bazaar Direct!`);
                            }
                          }}
                          style={active ? tealPrimaryBtn : topActionGrayBtn}
                        >
                          {active ? '✓ Active Method' : 'View details'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              SCREEN 8 & 9: WAREHOUSE & SHIPPING (3 OAK RUN RD, Laurel MD 20724 + Shop Level Popup)
              ===================================================================== */}
          {activeSection === 'warehouse_shipping' && (
            <div style={{ maxWidth: 1040, margin: '0 auto', position: 'relative' }}>
              <h1 style={{ margin: '0 0 14px', fontSize: 24, fontWeight: 800 }}>
                Warehouses &amp; Shipping
              </h1>

              {/* Sub-tabs: Warehouse settings | Shipping settings | Fulfillment settings */}
              <div
                style={{
                  display: 'flex',
                  gap: 24,
                  borderBottom: '1px solid #E5E7EB',
                  marginBottom: 18,
                }}
              >
                {[
                  { id: 'warehouse' as const, label: 'Warehouse settings' },
                  { id: 'shipping' as const, label: 'Shipping settings' },
                  { id: 'fulfillment' as const, label: 'Fulfillment settings' },
                ].map((t) => {
                  const active = whSubTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setWhSubTab(t.id)}
                      style={{
                        padding: '10px 2px',
                        border: 'none',
                        borderBottom: active ? '2.5px solid #0D9488' : '2.5px solid transparent',
                        background: 'transparent',
                        color: active ? '#111827' : '#6B7280',
                        fontWeight: active ? 800 : 600,
                        fontSize: 14,
                        cursor: 'pointer',
                      }}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* Warehouse for United States Card */}
              <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 14,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>
                      Warehouse for United States
                    </div>
                    <div style={{ fontSize: 12.5, color: '#6B7280', marginTop: 2 }}>
                      Switch your settings to see warehouses in other countries.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowShopLevelWarehousePopup(true)}
                    style={topActionGrayBtn}
                  >
                    🌐 All warehouses
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr auto', gap: 10 }}>
                  <input
                    value={whSearch}
                    onChange={(e) => setWhSearch(e.target.value)}
                    placeholder="Search 🔍"
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: '1px solid #D1D5DB',
                      fontSize: 12.5,
                    }}
                  />
                  <select
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: '1px solid #D1D5DB',
                      fontSize: 12.5,
                      color: '#6B7280',
                    }}
                  >
                    <option>Warehouse location</option>
                    <option>Maryland, United States (20724)</option>
                  </select>
                  <select
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: '1px solid #D1D5DB',
                      fontSize: 12.5,
                      color: '#6B7280',
                    }}
                  >
                    <option>Status</option>
                    <option>Active</option>
                    <option>Holiday mode</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setWhSearch('')}
                    style={topActionGrayBtn}
                  >
                    ↻ Reset
                  </button>
                </div>
              </div>

              {/* All pickup warehouses */}
              <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 14,
                  }}
                >
                  <span style={{ fontSize: 16, fontWeight: 800 }}>
                    All pickup warehouses <span style={{ color: '#9CA3AF' }}>ⓘ</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const newWh: WarehouseItem = {
                        id: `wh-pickup-${Date.now()}`,
                        name: `U.S Pickup Warehouse #${warehouses.filter((w) => w.type === 'pickup').length + 1}`,
                        code: `76256689858963${Math.floor(10000 + Math.random() * 89999)}`,
                        type: 'pickup',
                        addressLine: '3 OAK RUN RD',
                        cityStateCountry: 'Laurel, Anne Arundel, Maryland, United States',
                        postcode: '20724',
                        contact: '(+1)2402607898 Kwesi Asiedu',
                        status: 'Active',
                      };
                      setWarehouses((prev) => [...prev, newWh]);
                      notify('✓ Added new U.S Pickup Warehouse in Laurel, MD 20724!');
                    }}
                    style={topActionGrayBtn}
                  >
                    Add warehouse ▾
                  </button>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr
                      style={{
                        background: '#F9FAFB',
                        borderBottom: '1px solid #E5E7EB',
                        color: '#6B7280',
                        textAlign: 'left',
                      }}
                    >
                      <th style={{ padding: '10px 12px' }}>Warehouse name/code</th>
                      <th style={{ padding: '10px 12px' }}>Address</th>
                      <th style={{ padding: '10px 12px' }}>Status</th>
                      <th style={{ padding: '10px 12px' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPickupWarehouses.map((wh) => (
                      <tr key={wh.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '14px 12px', verticalAlign: 'top' }}>
                          <div style={{ fontWeight: 800, color: '#111827' }}>{wh.name}</div>
                          <div style={{ fontSize: 11.5, color: '#9CA3AF', marginTop: 3 }}>
                            Warehouse ID: {wh.code}
                          </div>
                          {wh.isDefault && (
                            <span
                              style={{
                                display: 'inline-block',
                                marginTop: 6,
                                padding: '2px 8px',
                                borderRadius: 4,
                                background: '#DBEAFE',
                                color: '#2563EB',
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              Default warehouse
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '14px 12px', lineHeight: 1.5, color: '#374151' }}>
                          <div style={{ fontWeight: 700 }}>{wh.addressLine}</div>
                          <div>{wh.cityStateCountry}</div>
                          <div>Postcode: {wh.postcode}</div>
                          <div style={{ color: '#6B7280' }}>{wh.contact}</div>
                        </td>
                        <td style={{ padding: '14px 12px', verticalAlign: 'top' }}>
                          <span
                            style={{
                              padding: '3px 8px',
                              borderRadius: 4,
                              background: '#DCFCE7',
                              color: '#15803D',
                              fontSize: 11.5,
                              fontWeight: 700,
                            }}
                          >
                            {wh.status}
                          </span>
                        </td>
                        <td style={{ padding: '14px 12px', verticalAlign: 'top' }}>
                          <button
                            type="button"
                            onClick={() => setEditingWarehouse(wh)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#0D9488',
                              fontWeight: 800,
                              cursor: 'pointer',
                              padding: 0,
                              fontSize: 13,
                            }}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div style={{ fontSize: 12, color: '#4B5563', marginTop: 12 }}>
                  Fulfilled by Bazaar (FBB) can help you simplify your shipping and fulfillment.{' '}
                  <button
                    type="button"
                    onClick={() => setActiveSection('fbv')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#0D9488',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: 0,
                      fontSize: 12,
                    }}
                  >
                    Learn more about FBB
                  </button>
                </div>
              </div>

              {/* Return warehouses */}
              <div style={whiteCardStyle}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 14,
                  }}
                >
                  <span style={{ fontSize: 16, fontWeight: 800 }}>Return warehouses</span>
                  <button
                    type="button"
                    onClick={() => {
                      const newWh: WarehouseItem = {
                        id: `wh-return-${Date.now()}`,
                        name: `U.S Return Warehouse #${warehouses.filter((w) => w.type === 'return').length + 1}`,
                        code: `76256690916766${Math.floor(10000 + Math.random() * 89999)}`,
                        type: 'return',
                        addressLine: '3 OAK RUN RD',
                        cityStateCountry: 'Laurel, Anne Arundel, Maryland, United States',
                        postcode: '20724',
                        contact: '(+1)2402607898 Kwesi Asiedu',
                        status: 'Active',
                      };
                      setWarehouses((prev) => [...prev, newWh]);
                      notify('✓ Added new U.S Return Warehouse in Laurel, MD 20724!');
                    }}
                    style={topActionGrayBtn}
                  >
                    Add warehouse ▾
                  </button>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr
                      style={{
                        background: '#F9FAFB',
                        borderBottom: '1px solid #E5E7EB',
                        color: '#6B7280',
                        textAlign: 'left',
                      }}
                    >
                      <th style={{ padding: '10px 12px' }}>Warehouse name/code</th>
                      <th style={{ padding: '10px 12px' }}>Address</th>
                      <th style={{ padding: '10px 12px' }}>Status</th>
                      <th style={{ padding: '10px 12px' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReturnWarehouses.map((wh) => (
                      <tr key={wh.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '14px 12px', verticalAlign: 'top' }}>
                          <div style={{ fontWeight: 800, color: '#111827' }}>{wh.name}</div>
                          <div style={{ fontSize: 11.5, color: '#9CA3AF', marginTop: 3 }}>
                            Warehouse ID: {wh.code}
                          </div>
                        </td>
                        <td style={{ padding: '14px 12px', lineHeight: 1.5, color: '#374151' }}>
                          <div style={{ fontWeight: 700 }}>{wh.addressLine}</div>
                          <div>{wh.cityStateCountry}</div>
                          <div>Postcode: {wh.postcode}</div>
                          <div style={{ color: '#6B7280' }}>{wh.contact}</div>
                        </td>
                        <td style={{ padding: '14px 12px', verticalAlign: 'top' }}>
                          <span
                            style={{
                              padding: '3px 8px',
                              borderRadius: 4,
                              background: '#DCFCE7',
                              color: '#15803D',
                              fontSize: 11.5,
                              fontWeight: 700,
                            }}
                          >
                            {wh.status}
                          </span>
                        </td>
                        <td style={{ padding: '14px 12px', verticalAlign: 'top' }}>
                          <button
                            type="button"
                            onClick={() => setEditingWarehouse(wh)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#0D9488',
                              fontWeight: 800,
                              cursor: 'pointer',
                              padding: 0,
                              fontSize: 13,
                            }}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Screenshot 8 Modal: "New: View warehouse settings on shop level" */}
              {showShopLevelWarehousePopup && (
                <div
                  onClick={() => setShowShopLevelWarehousePopup(false)}
                  style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.5)',
                    zIndex: 85,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 20,
                  }}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      background: '#FFFFFF',
                      borderRadius: 12,
                      maxWidth: 520,
                      width: '100%',
                      padding: 20,
                      boxShadow: '0 20px 45px rgba(0,0,0,0.3)',
                    }}
                  >
                    <div
                      style={{
                        height: 150,
                        borderRadius: 10,
                        background: 'linear-gradient(135deg, #E0F2FE 0%, #CCFBF1 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 58,
                        position: 'relative',
                        marginBottom: 16,
                      }}
                    >
                      🏪
                      <button
                        type="button"
                        onClick={() => setShowShopLevelWarehousePopup(false)}
                        style={{
                          position: 'absolute',
                          top: 10,
                          right: 10,
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          border: 'none',
                          background: 'rgba(0,0,0,0.25)',
                          color: '#FFFFFF',
                          cursor: 'pointer',
                          fontSize: 12,
                        }}
                      >
                        ✕
                      </button>
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 8 }}>
                      New: View warehouse settings on shop level
                    </div>
                    <ul style={{ margin: '0 0 16px', paddingLeft: 18, fontSize: 12.5, color: '#4B5563', lineHeight: 1.6 }}>
                      <li>
                        If you manage several shops, you can switch between individual and all warehouses. You can also set default inventory warehouses for each shop.
                      </li>
                      <li>
                        Connected across Bazaar Direct, Bazaar Market, and 3 OAK RUN RD, Laurel MD 20724.
                      </li>
                    </ul>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        onClick={() => setShowShopLevelWarehousePopup(false)}
                        style={topActionGrayBtn}
                      >
                        Got it
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Edit Warehouse Modal */}
              {editingWarehouse && (
                <div
                  onClick={() => setEditingWarehouse(null)}
                  style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.5)',
                    zIndex: 85,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 20,
                  }}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{ ...whiteCardStyle, maxWidth: 480, width: '100%' }}
                  >
                    <h3 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 800 }}>
                      Edit {editingWarehouse.name}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700 }}>Warehouse Name</label>
                        <input
                          value={editingWarehouse.name}
                          onChange={(e) =>
                            setEditingWarehouse({ ...editingWarehouse, name: e.target.value })
                          }
                          style={lightInputStyle}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700 }}>Street Address</label>
                        <input
                          value={editingWarehouse.addressLine}
                          onChange={(e) =>
                            setEditingWarehouse({
                              ...editingWarehouse,
                              addressLine: e.target.value,
                            })
                          }
                          style={lightInputStyle}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700 }}>City, County, State</label>
                        <input
                          value={editingWarehouse.cityStateCountry}
                          onChange={(e) =>
                            setEditingWarehouse({
                              ...editingWarehouse,
                              cityStateCountry: e.target.value,
                            })
                          }
                          style={lightInputStyle}
                        />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 10 }}>
                        <div>
                          <label style={{ fontSize: 12, fontWeight: 700 }}>Postcode</label>
                          <input
                            value={editingWarehouse.postcode}
                            onChange={(e) =>
                              setEditingWarehouse({
                                ...editingWarehouse,
                                postcode: e.target.value,
                              })
                            }
                            style={lightInputStyle}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: 12, fontWeight: 700 }}>Contact Phone &amp; Name</label>
                          <input
                            value={editingWarehouse.contact}
                            onChange={(e) =>
                              setEditingWarehouse({
                                ...editingWarehouse,
                                contact: e.target.value,
                              })
                            }
                            style={lightInputStyle}
                          />
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
                      <button
                        type="button"
                        onClick={() => setEditingWarehouse(null)}
                        style={topActionGrayBtn}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWarehouses((prev) =>
                            prev.map((w) =>
                              w.id === editingWarehouse.id ? editingWarehouse : w
                            )
                          );
                          setEditingWarehouse(null);
                          notify('✓ Saved warehouse address & contact settings!');
                        }}
                        style={tealPrimaryBtn}
                      >
                        Save Warehouse
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =====================================================================
              SCREEN 10: FULFILLED BY Bazaar (FBB) HERO & 3 BENEFIT CARDS
              ===================================================================== */}
          {activeSection === 'fbv' && (
            <div style={{ maxWidth: 1040, margin: '0 auto' }}>
              {/* Hero Banner: Scale your business with Fulfilled by Bazaar FBB */}
              <div
                style={{
                  position: 'relative',
                  borderRadius: 14,
                  overflow: 'hidden',
                  padding: '38px 36px',
                  background:
                    'linear-gradient(90deg, rgba(17, 24, 39, 0.92) 0%, rgba(41, 37, 36, 0.78) 60%, rgba(120, 53, 15, 0.65) 100%), url(https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80) center/cover',
                  color: '#FFFFFF',
                  marginBottom: 28,
                }}
              >
                <div style={{ maxWidth: 540 }}>
                  <div style={{ fontSize: 34, fontWeight: 900, lineHeight: 1.2 }}>
                    Scale your business
                    <br />
                    with VL Express Fulfillment{' '}
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '2px 10px',
                        borderRadius: 6,
                        background: 'linear-gradient(135deg, #7466F5, #21C9B7)',
                        color: '#FFFFFF',
                        fontSize: 18,
                        fontWeight: 900,
                        verticalAlign: 'middle',
                      }}
                    >
                      Bazaar Express
                    </span>
                  </div>

                  <div style={{ marginTop: 18 }}>
                    <div style={{ fontSize: 24, fontWeight: 900, color: '#21C9B7' }}>30%+</div>
                    <div style={{ fontSize: 13, color: '#D1D5DB' }}>
                      potential exposure increase
                    </div>
                  </div>

                  <div style={{ marginTop: 22 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setFbvWaitlistJoined(true);
                        notify(
                          '✓ Bazaar Direct is enrolled in Fulfilled by Bazaar (FBB) 3-Day Free Delivery!'
                        );
                      }}
                      style={{
                        padding: '10px 20px',
                        borderRadius: 8,
                        border: 'none',
                        background: fbvWaitlistJoined ? '#10B981' : '#99F6E4',
                        color: '#0F172A',
                        fontWeight: 800,
                        fontSize: 13.5,
                        cursor: 'pointer',
                      }}
                    >
                      {fbvWaitlistJoined ? '✓ Enrolled in FBB Priority' : 'Join waitlist'}
                    </button>
                  </div>

                  <div style={{ fontSize: 11, color: '#D1D5DB', marginTop: 10 }}>
                    By signing up, you agree to the{' '}
                    <span style={{ color: '#5EEAD4', textDecoration: 'underline' }}>
                      Bazaar Fulfillment Platform Terms of Service
                    </span>
                    .
                  </div>
                </div>

                {/* Tilted Free 3-day delivery tag in bottom right */}
                <div
                  style={{
                    position: 'absolute',
                    right: 28,
                    bottom: 22,
                    padding: '8px 18px',
                    borderRadius: 8,
                    background: '#21C9B7',
                    color: '#0A0B0E',
                    fontWeight: 900,
                    fontSize: 15,
                    transform: 'rotate(-8deg)',
                    boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
                  }}
                >
                  Free 3-day delivery •
                </div>
              </div>

              <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 10px' }}>
                What is VL Express Fulfillment (Bazaar Express)?
              </h2>
              <p style={{ fontSize: 13.5, color: '#4B5563', lineHeight: 1.6, marginBottom: 20 }}>
                VL Express Fulfillment (Bazaar Express) is Bazaar Business&apos;s end-to-end logistics &amp; courier solution designed to simplify your shipping process and help you offer free 3-day delivery to customers through our U.S. fulfillment network. Once enrolled in Bazaar Express, simply send your products to us (or sync from 3 OAK RUN RD, Laurel MD 20724) and let Bazaar handle everything from inventory storage to order picking, packing, and Express Courier Internet Call &amp; SMS delivery.
              </p>

              {/* 3 Benefit Cards: Increase sales | Improve shop performance | Ship with ease */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                {[
                  {
                    icon: '📈',
                    title: 'Increase sales',
                    desc: 'Achieve higher GMV with 3-day free shipping and increased product exposure.',
                    active: true,
                  },
                  {
                    icon: '🛡️',
                    title: 'Improve shop performance',
                    desc: 'Exempt from logistics violations and reimbursed for lost or damaged items.',
                  },
                  {
                    icon: '🚚',
                    title: 'Ship with ease',
                    desc: 'Enjoy reliable delivery speeds and expert fulfillment services for specialized needs.',
                  },
                ].map((b) => (
                  <div
                    key={b.title}
                    style={{
                      ...whiteCardStyle,
                      border: b.active ? '2px solid #0D9488' : '1px solid #E5E7EB',
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: '#F0FDFA',
                        color: '#0D9488',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 18,
                        marginBottom: 12,
                      }}
                    >
                      {b.icon}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>{b.title}</div>
                    <div style={{ fontSize: 12.5, color: '#6B7280', lineHeight: 1.5 }}>
                      {b.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* =====================================================================
              SCREEN 11: AFFILIATE (Matches Screenshot 11 + 1-Click Activate)
              ===================================================================== */}
          {activeSection === 'affiliate' && (
            <div style={{ maxWidth: 980, margin: '0 auto' }}>
              {!affiliateActivated ? (
                <div
                  style={{
                    minHeight: '62vh',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: 24,
                  }}
                >
                  <div
                    style={{
                      width: 88,
                      height: 88,
                      borderRadius: 24,
                      background: 'linear-gradient(135deg, #FDA4AF 0%, #5EEAD4 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 42,
                      marginBottom: 18,
                      boxShadow: '0 10px 25px rgba(13, 148, 136, 0.18)',
                    }}
                  >
                    🛡️🔒
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#374151', marginBottom: 8 }}>
                    Activate Bazaar Shop Affiliate for Bazaar Direct
                  </div>
                  <p
                    style={{
                      maxWidth: 440,
                      fontSize: 12.5,
                      color: '#6B7280',
                      lineHeight: 1.55,
                      marginBottom: 18,
                    }}
                  >
                    Connect your Bazaar Seller Center account to Bazaar Creator Affiliate so creators across Bazaar can tag your products in their 9:16 videos and LIVE broadcasts for a commission.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAffiliateActivated(true);
                      notify('✓ Bazaar Creator Affiliate activated for Bazaar Direct!');
                    }}
                    style={tealPrimaryBtn}
                  >
                    Bazaar Business · Activate Creator Affiliate
                  </button>
                </div>
              ) : (
                <div style={whiteCardStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <div>
                      <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                        Bazaar Direct Creator Affiliate Program (Active)
                      </h2>
                      <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#6B7280' }}>
                        Creators earn 15% commission when viewers buy your products from their Bazaar videos.
                      </p>
                    </div>
                    <span
                      style={{
                        padding: '5px 12px',
                        borderRadius: 999,
                        background: '#DCFCE7',
                        color: '#15803D',
                        fontSize: 12,
                        fontWeight: 800,
                      }}
                    >
                      ● Open Collaboration Active
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                    {sellerListings.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          padding: 14,
                          borderRadius: 10,
                          border: '1px solid #E5E7EB',
                          background: '#F9FAFB',
                        }}
                      >
                        <div style={{ fontWeight: 800, fontSize: 13 }}>{item.title}</div>
                        <div style={{ fontSize: 12, color: '#0D9488', fontWeight: 700, marginTop: 4 }}>
                          Price: ${Number(item.priceUsd).toFixed(2)} · Affiliate Commission: 15% ($
                          {(Number(item.priceUsd) * 0.15).toFixed(2)})
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =====================================================================
              SCREEN 12: CONTENT HUB — OVERVIEW (Start your content creation journey in 4 simple steps)
              ===================================================================== */}
          {activeSection === 'content_hub' && (
            <div style={{ maxWidth: 1020, margin: '0 auto' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 16,
                }}
              >
                <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Video Studio</h1>
                <Link
                  href="/connectin"
                  style={{
                    ...tealPrimaryBtn,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  Post on Bazaar ▾
                </Link>
              </div>

              {/* Start your content creation journey in 4 simple steps */}
              <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14 }}>
                  Start your content creation journey in 4 simple steps
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 14,
                  }}
                >
                  {/* Step 1 */}
                  <div
                    style={{
                      padding: 16,
                      borderRadius: 10,
                      background: '#F9FAFB',
                      border: '1px solid #E5E7EB',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#0D9488', marginBottom: 8 }}>
                        ❶ Link your Bazaar account
                      </div>
                      <div style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.45 }}>
                        🔗 Choose the account you want to post from.
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 4,
                          background: '#FEF3C7',
                          color: '#B45309',
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        Linked accounts {linkedAccountsCount}/5
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setLinkedAccountsCount((c) => Math.min(5, c + 1));
                          notify('✓ Linked @kasiedu & @sphera_bazaar creator accounts!');
                        }}
                        style={tealPrimaryBtn}
                      >
                        Link
                      </button>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div
                    style={{
                      padding: 16,
                      borderRadius: 10,
                      background: '#F9FAFB',
                      border: '1px solid #E5E7EB',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#374151', marginBottom: 8 }}>
                        ❷ Create shoppable content
                      </div>
                      <div style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.45 }}>
                        🎬 Use AI tools to quickly create videos and photos for posting.
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        onClick={() => setActiveSection('smart_video')}
                        style={topActionGrayBtn}
                      >
                        Create ▾
                      </button>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div
                    style={{
                      padding: 16,
                      borderRadius: 10,
                      background: '#F9FAFB',
                      border: '1px solid #E5E7EB',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#374151', marginBottom: 8 }}>
                        ❸ Turn on auto-posting (optional)
                      </div>
                      <div style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.45 }}>
                        🤖 Set your posting preferences once and let AI take care of the rest.
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setAutoPostingEnabled((v) => !v);
                          notify(
                            !autoPostingEnabled
                              ? '✓ AI Auto-Posting enabled for Bazaar Direct!'
                              : 'AI Auto-Posting paused'
                          );
                        }}
                        style={autoPostingEnabled ? tealPrimaryBtn : topActionGrayBtn}
                      >
                        {autoPostingEnabled ? '✓ Auto-post ON' : 'Turn on'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Generate and post content faster with our tools */}
              <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14 }}>
                  Generate and post content faster with our tools
                </div>
                <div
                  onClick={() => setActiveSection('smart_video')}
                  style={{
                    maxWidth: 300,
                    padding: 16,
                    borderRadius: 12,
                    border: '1px solid #E5E7EB',
                    background: '#F9FAFB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 18, color: '#0D9488', marginBottom: 6 }}>▶️</div>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>Video maker</div>
                    <div style={{ fontSize: 12, color: '#6B7280', marginTop: 3 }}>
                      Use your assets to create shoppable videos.
                    </div>
                  </div>
                  <img
                    src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=140&q=80"
                    alt="Video maker"
                    style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover' }}
                  />
                </div>
              </div>

              {/* Learn from the academy to start creating your own shoppable videos */}
              <div style={whiteCardStyle}>
                <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14 }}>
                  Learn from the academy to start creating your own shoppable videos
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                  {[
                    {
                      title: 'Link Products to Video',
                      sub: 'How to link products in videos',
                      icon: '📱🛍️',
                    },
                    {
                      title: 'Shoppable Videos',
                      sub: 'How to create shoppable videos',
                      icon: '🎬🛒',
                    },
                    {
                      title: 'Auto-post',
                      sub: 'How to use auto-posting',
                      icon: '📅🚀',
                    },
                    {
                      title: 'Shoppable Photos',
                      sub: 'How to create shoppable photos',
                      icon: '🖼️🏷️',
                    },
                  ].map((card) => (
                    <div
                      key={card.title}
                      onClick={() =>
                        notify(`📖 Opened Academy Guide: "${card.title}"`)
                      }
                      style={{
                        borderRadius: 10,
                        border: '1px solid #E5E7EB',
                        overflow: 'hidden',
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          height: 110,
                          background: '#CCFBF1',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          padding: 12,
                          textAlign: 'center',
                        }}
                      >
                        <div style={{ fontSize: 13, fontWeight: 800, color: '#0F766E' }}>
                          {card.title}
                        </div>
                        <div style={{ fontSize: 28 }}>{card.icon}</div>
                      </div>
                      <div style={{ padding: 12, fontSize: 12.5, fontWeight: 600, color: '#111827' }}>
                        {card.sub}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              SCREEN 13: CONTENT HUB -> MANAGEMENT (Content management)
              ===================================================================== */}
          {activeSection === 'content_management' && (
            <div style={{ maxWidth: 1040, margin: '0 auto' }}>
              <h1 style={{ margin: '0 0 14px', fontSize: 24, fontWeight: 800 }}>
                Media Library
              </h1>

              {/* Sub-tabs: Posts | All assets | Video projects | Quality check */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid #E5E7EB',
                  marginBottom: 16,
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', gap: 22 }}>
                  {[
                    { id: 'posts' as const, label: 'Posts' },
                    { id: 'assets' as const, label: 'All assets' },
                    { id: 'projects' as const, label: 'Video projects' },
                    { id: 'quality' as const, label: 'Quality check' },
                  ].map((t) => {
                    const active = cmTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setCmTab(t.id)}
                        style={{
                          padding: '10px 2px',
                          border: 'none',
                          borderBottom: active ? '2.5px solid #0D9488' : '2.5px solid transparent',
                          background: 'transparent',
                          color: active ? '#111827' : '#6B7280',
                          fontWeight: active ? 800 : 600,
                          fontSize: 13.5,
                          cursor: 'pointer',
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', paddingBottom: 6 }}>
                  <span
                    style={{
                      padding: '6px 10px',
                      borderRadius: 6,
                      border: '1px solid #D1D5DB',
                      background: '#FFFFFF',
                      fontSize: 12,
                      color: '#374151',
                    }}
                  >
                    Last 7 days: 2026-11-20 – 2026-11-27 📅
                  </span>
                  <input
                    value={cmSearch}
                    onChange={(e) => setCmSearch(e.target.value)}
                    placeholder="Product ID ▾ | Search 🔍"
                    style={{
                      width: 190,
                      padding: '6px 10px',
                      borderRadius: 6,
                      border: '1px solid #D1D5DB',
                      fontSize: 12,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => notify('📅 0 scheduled posts pending — all posts are live!')}
                    style={topActionGrayBtn}
                  >
                    📅 Scheduled posts
                  </button>
                </div>
              </div>

              <div style={whiteCardStyle}>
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
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[
                      { id: 'all' as const, label: `All (${sellerListings.length})` },
                      { id: 'good' as const, label: `Good quality (${sellerListings.length}) ⓘ` },
                      { id: 'violations' as const, label: 'Violations (0) ⓘ' },
                      { id: 'improve' as const, label: 'To be improved (0) ⓘ' },
                    ].map((pill) => {
                      const active = cmQualityFilter === pill.id;
                      return (
                        <button
                          key={pill.id}
                          type="button"
                          onClick={() => setCmQualityFilter(pill.id)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 6,
                            border: 'none',
                            background: active ? '#CCFBF1' : 'transparent',
                            color: active ? '#0F766E' : '#4B5563',
                            fontWeight: active ? 800 : 600,
                            fontSize: 12.5,
                            cursor: 'pointer',
                          }}
                        >
                          {pill.label}
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" style={topActionGrayBtn}>
                      ⚙ Filter
                    </button>
                    <button type="button" style={topActionGrayBtn}>
                      ⚙ Metrics
                    </button>
                    <button
                      type="button"
                      onClick={() => notify('⬇ Exported Content Management CSV report!')}
                      style={topActionGrayBtn}
                    >
                      ⬇
                    </button>
                  </div>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr
                      style={{
                        background: '#F9FAFB',
                        borderBottom: '1px solid #E5E7EB',
                        color: '#6B7280',
                        textAlign: 'left',
                      }}
                    >
                      <th style={{ padding: '10px 12px' }}>Video</th>
                      <th style={{ padding: '10px 12px' }}>Products</th>
                      <th style={{ padding: '10px 12px' }}>Diagnosis</th>
                      <th style={{ padding: '10px 12px' }}>Time ↕</th>
                      <th style={{ padding: '10px 12px' }}>Region</th>
                      <th style={{ padding: '10px 12px' }}>GMV</th>
                      <th style={{ padding: '10px 12px' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sellerListings.map((item) => (
                      <tr key={item.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '12px', fontWeight: 700 }}>
                          🎬 Shoppable Clip · {item.title.slice(0, 28)}…
                        </td>
                        <td style={{ padding: '12px' }}>{item.sku}</td>
                        <td style={{ padding: '12px', color: '#0D9488', fontWeight: 700 }}>
                          ✓ Good quality (HD + FX)
                        </td>
                        <td style={{ padding: '12px', color: '#6B7280' }}>2026-11-27</td>
                        <td style={{ padding: '12px' }}>US</td>
                        <td style={{ padding: '12px', fontWeight: 800 }}>
                          ${(Number(item.priceUsd) * 14).toFixed(2)}
                        </td>
                        <td style={{ padding: '12px' }}>
                          <Link
                            href="/connectin"
                            style={{ color: '#0D9488', fontWeight: 800, textDecoration: 'none' }}
                          >
                            Watch →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =====================================================================
              SCREEN 14: CONTENT HUB -> SMART VIDEO (Video editor, Video maker, Element Replacer + Modal)
              ===================================================================== */}
          {activeSection === 'smart_video' && (
            <div style={{ maxWidth: 1040, margin: '0 auto', position: 'relative' }}>
              {/* Top 3 AI Video Tool Cards */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 14,
                  marginBottom: 20,
                }}
              >
                {[
                  {
                    badge: 'New',
                    title: 'Video editor',
                    desc: 'Edit, refine, and customize your generated videos with Bazaar Video FX.',
                    img: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=200&q=80',
                  },
                  {
                    title: 'Video maker',
                    desc: 'Use your assets to generate shoppable videos.',
                    img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=200&q=80',
                  },
                  {
                    title: 'Element Replacer',
                    desc: 'Replace background, outfit, model, or SKU with Green Screen AI.',
                    img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
                  },
                ].map((tool) => (
                  <div
                    key={tool.title}
                    onClick={() => setShowSmartVideoPopup(true)}
                    style={{
                      ...whiteCardStyle,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 15, fontWeight: 800 }}>{tool.title}</span>
                        {tool.badge && (
                          <span
                            style={{
                              padding: '1px 6px',
                              borderRadius: 4,
                              background: '#DBEAFE',
                              color: '#2563EB',
                              fontSize: 10,
                              fontWeight: 800,
                            }}
                          >
                            {tool.badge}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4, lineHeight: 1.4 }}>
                        {tool.desc}
                      </div>
                    </div>
                    <img
                      src={tool.img}
                      alt={tool.title}
                      style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover' }}
                    />
                  </div>
                ))}
              </div>

              {/* Video inspiration grid */}
              <div style={whiteCardStyle}>
                <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>
                  Video inspiration — High-Converting Shoppable Clips
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                  {[
                    {
                      views: '34.2M',
                      title: 'Studio Unboxing & 4K Mic Test',
                      img: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=400&q=80',
                    },
                    {
                      views: '18.7M',
                      title: '3-Point LED Key Light Setup',
                      img: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=400&q=80',
                    },
                    {
                      views: '16.2M',
                      title: 'Behind the Scenes Live Desk Tour',
                      img: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=400&q=80',
                    },
                    {
                      views: '9.8M',
                      title: 'Gimbal Tracking Transition Tutorial',
                      img: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80',
                    },
                  ].map((clip) => (
                    <div
                      key={clip.title}
                      style={{
                        position: 'relative',
                        height: 250,
                        borderRadius: 12,
                        overflow: 'hidden',
                        border: '1px solid #E5E7EB',
                      }}
                    >
                      <img
                        src={clip.img}
                        alt={clip.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          top: 10,
                          left: 10,
                          padding: '3px 8px',
                          borderRadius: 999,
                          background: 'rgba(0,0,0,0.65)',
                          color: '#FFFFFF',
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        👁 {clip.views}
                      </span>
                      <div
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: 0,
                          padding: 10,
                          background: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent)',
                          color: '#FFFFFF',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {clip.title}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Screenshot 14 Popup: "Edit your ready-to-post videos" */}
              {showSmartVideoPopup && (
                <div
                  onClick={() => setShowSmartVideoPopup(false)}
                  style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.52)',
                    zIndex: 85,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 20,
                  }}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      background: '#FFFFFF',
                      borderRadius: 14,
                      maxWidth: 540,
                      width: '100%',
                      padding: 22,
                      boxShadow: '0 22px 50px rgba(0,0,0,0.35)',
                    }}
                  >
                    <div
                      style={{
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid #E5E7EB',
                        background: '#0A0B0E',
                        marginBottom: 16,
                      }}
                    >
                      <div
                        style={{
                          padding: '8px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          color: '#FFFFFF',
                          fontSize: 12,
                          fontWeight: 800,
                        }}
                      >
                        <span>Bazaar Shop · Video Editor</span>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: 4,
                            background: '#0D9488',
                            fontSize: 10.5,
                          }}
                        >
                          Create video
                        </span>
                      </div>
                      <div
                        style={{
                          background: '#F9FAFB',
                          padding: 16,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 16,
                        }}
                      >
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: 6,
                          }}
                        >
                          {['SALE 🏷️', 'VHS 📼', 'MIRROR 🪞', 'GLOW ✨'].map((fx) => (
                            <span
                              key={fx}
                              style={{
                                padding: '10px 12px',
                                borderRadius: 8,
                                background: '#FFFFFF',
                                border: '1.5px solid #0D9488',
                                fontSize: 11,
                                fontWeight: 800,
                              }}
                            >
                              {fx}
                            </span>
                          ))}
                        </div>
                        <img
                          src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80"
                          alt="Editor preview"
                          style={{ width: 110, height: 150, borderRadius: 8, objectFit: 'cover' }}
                        />
                      </div>
                    </div>

                    <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>
                      Edit your ready-to-post videos
                    </div>
                    <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 16 }}>
                      Our new video editor with 35+ live Video FX, stickers, and product tags is here. Try it now!
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                      <Link
                        href="/connectin"
                        style={{ ...tealPrimaryBtn, textDecoration: 'none' }}
                      >
                        Open Video FX Studio →
                      </Link>
                      <button
                        type="button"
                        onClick={() => setShowSmartVideoPopup(false)}
                        style={topActionGrayBtn}
                      >
                        Got it
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =====================================================================
              SCREEN 15: LIVE SELLING (Matches Screenshot 15)
              ===================================================================== */}
          {activeSection === 'live_selling' && (
            <div style={{ maxWidth: 1020, margin: '0 auto' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 16,
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Live Shopping</h1>
                  <p style={{ margin: '3px 0 0', fontSize: 13, color: '#6B7280' }}>
                    Host interactive live broadcasts with instant product checkout
                  </p>
                </div>
                <Link
                  href="/connectin?tab=pulserooms"
                  style={{ ...tealPrimaryBtn, textDecoration: 'none' }}
                >
                  🔴 Go LIVE Now in TV Studio →
                </Link>
              </div>

              {/* New interactive LIVE promotions: Group Deal and Price Cut */}
              {showLivePromoBanner && (
                <div
                  style={{
                    ...whiteCardStyle,
                    marginBottom: 18,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 18,
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      width: 92,
                      height: 138,
                      borderRadius: 10,
                      overflow: 'hidden',
                      position: 'relative',
                      flexShrink: 0,
                      background: '#0A0B0E',
                    }}
                  >
                    <img
                      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80"
                      alt="LIVE promotion"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 24,
                        color: '#FFFFFF',
                      }}
                    >
                      ▶
                    </span>
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>
                      New interactive LIVE promotions: Group Deal and Price Cut
                    </div>
                    <div style={{ fontSize: 13, color: '#4B5563', lineHeight: 1.5, marginBottom: 12 }}>
                      Group Deal offers a lower price only when the required number of participants commit to buy. In a Price Cut, the more people that join, the lower the final price for them all, limited to a lowest price you set.
                    </div>
                    <Link
                      href="/connectin?tab=pulserooms"
                      style={{
                        ...topActionGrayBtn,
                        textDecoration: 'none',
                        display: 'inline-block',
                      }}
                    >
                      Watch video
                    </Link>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowLivePromoBanner(false)}
                    style={{
                      position: 'absolute',
                      top: 14,
                      right: 14,
                      background: 'none',
                      border: 'none',
                      color: '#6B7280',
                      cursor: 'pointer',
                      fontSize: 14,
                    }}
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Learn LIVE selling */}
              <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>
                  Learn LIVE selling
                </div>

                <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                  {[
                    { id: 'basics' as const, label: 'LIVE basics (3)' },
                    { id: 'growth' as const, label: 'Growth (4)' },
                    { id: 'advanced' as const, label: 'Advanced (4)' },
                  ].map((t) => {
                    const active = liveCourseTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setLiveCourseTab(t.id)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: 6,
                          border: 'none',
                          background: active ? '#CCFBF1' : '#F3F4F6',
                          color: active ? '#0F766E' : '#374151',
                          fontSize: 12.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                  {[
                    {
                      bannerTitle: 'Why LIVE Selling?',
                      duration: '2:12',
                      title: 'Why LIVE selling?',
                      desc: 'LIVE shopping builds trust and creates urgency, turning viewers into buyers.',
                    },
                    {
                      bannerTitle: 'Your First Shoppable LIVE, Step by Step',
                      duration: '1:33',
                      title: 'Your first shoppable LIVE, step by step',
                      desc: "From setup to first sale, here's how to go LIVE with confidence.",
                    },
                    {
                      bannerTitle: 'The Pre-LIVE Checklist',
                      duration: '1:13',
                      title: 'The pre-LIVE checklist',
                      desc: 'Check products, tools, and settings before you go LIVE.',
                    },
                  ].map((course) => (
                    <Link
                      key={course.title}
                      href="/connectin?tab=pulserooms"
                      style={{ textDecoration: 'none', color: 'inherit' }}
                    >
                      <div
                        style={{
                          height: 145,
                          borderRadius: 10,
                          background:
                            'linear-gradient(135deg, #090D16 0%, #1E293B 65%, #0F766E 100%)',
                          color: '#FFFFFF',
                          padding: 16,
                          position: 'relative',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                        }}
                      >
                        <div style={{ fontSize: 11, fontWeight: 800, color: '#5EEAD4', marginBottom: 4 }}>
                          Bazaar Shop <span style={{ background: '#EF4444', color: '#FFF', padding: '1px 5px', borderRadius: 3 }}>LIVE</span>
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 900, lineHeight: 1.25 }}>
                          {course.bannerTitle}
                        </div>
                        <span
                          style={{
                            position: 'absolute',
                            right: 10,
                            bottom: 10,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: 'rgba(0,0,0,0.7)',
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          {course.duration}
                        </span>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 800, marginTop: 10 }}>
                        {course.title}
                      </div>
                      <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4, lineHeight: 1.45 }}>
                        {course.desc}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Learn from top LIVE sellers */}
              <div style={whiteCardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>
                      Learn from top LIVE sellers
                    </div>
                    <div style={{ fontSize: 12.5, color: '#6B7280', marginTop: 2 }}>
                      High-performing clips updated daily for you
                    </div>
                  </div>
                  <Link
                    href="/connectin?tab=pulserooms"
                    style={{ fontSize: 13, fontWeight: 800, color: '#0D9488', textDecoration: 'none' }}
                  >
                    Get inspired &gt;
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              EXTENDED Bazaar BUSINESS COMMERCE SECTIONS:
              Shop & promotions, Marketing, Analytics (Bazaar Reports), Account health, Finances, Partner
              ===================================================================== */}
          <SellerCenterMoreSections
            activeSection={activeSection}
            onSelectSection={(sec) => setActiveSection(sec)}
            onOpenAssistant={() => setShowAssistant(true)}
            sellerListings={sellerListings}
            onNotify={notify}
          />

          <SellerCenterFinancePartnerSections
            activeSection={activeSection}
            onSelectSection={(sec) => setActiveSection(sec)}
            bazaarCompanies={bazaarCompanies}
            onNotify={notify}
          />

          <SellerOnboardingEcosystemSections
            activeSection={activeSection}
            onSelectSection={(sec) => setActiveSection(sec)}
            sellerListings={sellerListings}
            bazaarCompanies={bazaarCompanies}
            onNotify={notify}
          />

          {/* =====================================================================
              REMAINING Bazaar BUSINESS SECTIONS (Home, Orders, Apps, Feedback)
              ===================================================================== */}
          {['home', 'orders', 'apps', 'feedback'].includes(activeSection) && (
            <div style={{ maxWidth: 1080, margin: '18px auto 0' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 16,
                }}
              >
                <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, textTransform: 'capitalize' }}>
                  {activeSection.replace(/_/g, ' ')} — Bazaar Direct
                </h1>
                <button
                  type="button"
                  onClick={() => setActiveSection('add_products')}
                  style={tealPrimaryBtn}
                >
                  + Add New Product
                </button>
              </div>

              <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: 12,
                    marginBottom: 18,
                  }}
                >
                  <div style={{ padding: 14, borderRadius: 10, background: '#F0FDFA', border: '1px solid #99F6E4' }}>
                    <div style={{ fontSize: 12, color: '#0F766E', fontWeight: 700 }}>Active Storefront</div>
                    <div style={{ fontSize: 18, fontWeight: 900, marginTop: 4 }}>Bazaar Direct</div>
                  </div>
                  <div style={{ padding: 14, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
                    <div style={{ fontSize: 12, color: '#4B5563', fontWeight: 700 }}>Seller Listings</div>
                    <div style={{ fontSize: 18, fontWeight: 900, marginTop: 4 }}>{sellerListings.length} Live SKUs</div>
                  </div>
                  <div style={{ padding: 14, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
                    <div style={{ fontSize: 12, color: '#4B5563', fontWeight: 700 }}>Connected Suppliers</div>
                    <div style={{ fontSize: 18, fontWeight: 900, marginTop: 4 }}>
                      {bazaarCompanies.length || 55} Wholesale Partners
                    </div>
                  </div>
                  <div style={{ padding: 14, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
                    <div style={{ fontSize: 12, color: '#4B5563', fontWeight: 700 }}>U.S. Warehouse</div>
                    <div style={{ fontSize: 15, fontWeight: 900, marginTop: 4, color: '#0D9488' }}>
                      3 OAK RUN RD · 20724
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 10 }}>
                    Your Active Bazaar Direct Listings &amp; Connected Supplier Catalog
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {sellerListings.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          border: '1px solid #E5E7EB',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 13 }}>{item.title}</div>
                          <div style={{ fontSize: 11.5, color: '#6B7280' }}>
                            {item.sku} · ${Number(item.priceUsd).toFixed(2)} · {item.category}
                          </div>
                        </div>
                        <Link
                          href="/bazaar"
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            color: '#0D9488',
                            textDecoration: 'none',
                          }}
                        >
                          View in Shop →
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* =====================================================================
            RIGHT-HAND COLLAPSIBLE AI SELLER ASSISTANT PANEL (Matches Screenshot 5)
            ===================================================================== */}
        {showAssistant && (
          <aside
            style={{
              width: 340,
              background: '#FFFFFF',
              borderLeft: '1px solid #E5E7EB',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                padding: '14px 16px',
                borderBottom: '1px solid #E5E7EB',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 13.5 }}>
                <span>🤖</span> Bazaar Noctis
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() =>
                    setAssistantMessages([
                      {
                        id: 'reset-1',
                        sender: 'ai',
                        text: 'Conversation cleared. How can I help grow Bazaar Direct today?',
                      },
                    ])
                  }
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#6B7280',
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                  title="Reset chat"
                >
                  ↻
                </button>
                <button
                  type="button"
                  onClick={() => setShowAssistant(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#6B7280',
                    cursor: 'pointer',
                    fontSize: 14,
                  }}
                  title="Minimize Assistant"
                >
                  ✕
                </button>
              </div>
            </div>

            <div style={{ padding: '18px 16px', overflowY: 'auto', flex: 1 }}>
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    margin: '0 auto 8px',
                    borderRadius: 14,
                    background: 'linear-gradient(135deg, #21C9B7, #7466F5)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 22,
                  }}
                >
                  ✦
                </div>
                <div style={{ fontSize: 17, fontWeight: 800, color: '#111827' }}>
                  Bazaar AI Commerce Strategist
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                {[
                  'Discover high-demand products in Market Demand Radar',
                  'How do I boost VLR search conversions & revenue?',
                  'Which 55 Bazaar Supplier SKUs are trending today?',
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleAskSellerAssistant(q)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid #E5E7EB',
                      background: '#F9FAFB',
                      color: '#111827',
                      fontSize: 12.5,
                      fontWeight: 600,
                      textAlign: 'left',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span style={{ color: '#0D9488', fontWeight: 900 }}>→</span>
                    <span>{q}</span>
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {assistantMessages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      alignSelf: m.sender === 'seller' ? 'flex-end' : 'flex-start',
                      maxWidth: '90%',
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: m.sender === 'seller' ? '#0D9488' : '#F3F4F6',
                      color: m.sender === 'seller' ? '#FFFFFF' : '#1F2937',
                      fontSize: 12.5,
                      lineHeight: 1.45,
                    }}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ padding: '12px 14px', borderTop: '1px solid #E5E7EB' }}>
              <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => handleAskSellerAssistant('Run a product sales diagnosis')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    border: '1px solid #D1D5DB',
                    background: '#FFFFFF',
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#374151',
                    cursor: 'pointer',
                  }}
                >
                  Product sales diagnosis
                </button>
                <button
                  type="button"
                  onClick={() => handleAskSellerAssistant('Create a promotion campaign')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    border: '1px solid #D1D5DB',
                    background: '#FFFFFF',
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#374151',
                    cursor: 'pointer',
                  }}
                >
                  Create a promotion
                </button>
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  value={assistantInput}
                  onChange={(e) => setAssistantInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAskSellerAssistant(assistantInput);
                  }}
                  placeholder="+ Ask me anything"
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    borderRadius: 999,
                    border: '1px solid #D1D5DB',
                    fontSize: 12.5,
                    outline: 'none',
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleAskSellerAssistant(assistantInput)}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    border: 'none',
                    background: '#0D9488',
                    color: '#FFFFFF',
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  ↑
                </button>
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: '#9CA3AF',
                  textAlign: 'center',
                  marginTop: 6,
                }}
              >
                Seller Assistant is AI and can make mistakes. Read our Privacy Policy.
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Media Center Modal */}
      {showMediaCenterModal && (
        <div
          onClick={() => setShowMediaCenterModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              ...whiteCardStyle,
              maxWidth: 560,
              width: '100%',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                Bazaar Direct Media Center
              </h3>
              <button
                type="button"
                onClick={() => setShowMediaCenterModal(false)}
                style={topActionGrayBtn}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: 12.5, color: '#6B7280', marginTop: 0 }}>
              Click any studio asset below to attach it to your product draft:
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {SAMPLE_GUIDE_SHOTS.map((shot) => (
                <div
                  key={shot.label}
                  onClick={() => {
                    setDraftImages((prev) =>
                      prev.includes(shot.img) ? prev : [shot.img, ...prev]
                    );
                    setShowMediaCenterModal(false);
                    notify(`✓ Selected "${shot.label}" from Media Center!`);
                  }}
                  style={{
                    padding: 8,
                    borderRadius: 8,
                    border: '1px solid #E5E7EB',
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <img
                    src={shot.img}
                    alt={shot.label}
                    style={{ width: '100%', height: 90, objectFit: 'cover', borderRadius: 6 }}
                  />
                  <div style={{ fontSize: 12, fontWeight: 700, marginTop: 6 }}>{shot.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Brand Authorization Modal */}
      {showBrandAuthModal && (
        <div
          onClick={() => setShowBrandAuthModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              ...whiteCardStyle,
              maxWidth: 480,
              width: '100%',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                Add Brand Authorization
              </h3>
              <button
                type="button"
                onClick={() => setShowBrandAuthModal(false)}
                style={topActionGrayBtn}
              >
                ✕
              </button>
            </div>
            <div style={{ fontSize: 12.5, color: '#6B7280', marginBottom: 12 }}>
              Authorized brands on your Bazaar Direct Bazaar Business account:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
              {authorizedBrands.map((b) => (
                <div
                  key={b}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: '#F0FDFA',
                    border: '1px solid #99F6E4',
                    fontSize: 13,
                    fontWeight: 700,
                    color: '#0F766E',
                  }}
                >
                  ✓ {b} (Verified Trademark &amp; Distribution)
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                placeholder="Enter brand or supplier name..."
                style={{ ...lightInputStyle, marginTop: 0, flex: 1 }}
              />
              <button
                type="button"
                onClick={() => {
                  if (!newBrandName.trim()) return;
                  setAuthorizedBrands((prev) => [...prev, newBrandName.trim()]);
                  setDraftPartner(newBrandName.trim());
                  setNewBrandName('');
                  notify('✓ Brand authorization added to Bazaar Direct!');
                }}
                style={tealPrimaryBtn}
              >
                Authorize
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Opportunity Details Modal */}
      {selectedOpportunity && (
        <div
          onClick={() => setSelectedOpportunity(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              ...whiteCardStyle,
              maxWidth: 500,
              width: '100%',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                {selectedOpportunity.keyword}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedOpportunity(null)}
                style={topActionGrayBtn}
              >
                ✕
              </button>
            </div>
            <div style={{ fontSize: 13, color: '#4B5563', marginBottom: 12 }}>
              Category: <strong>{selectedOpportunity.category}</strong> · Searches:{' '}
              <strong>{selectedOpportunity.searches}</strong> · Active competing products:{' '}
              <strong>{selectedOpportunity.activeProducts}</strong>
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {selectedOpportunity.images.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt={selectedOpportunity.keyword}
                  style={{ width: 90, height: 90, borderRadius: 8, objectFit: 'cover' }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                const item = selectedOpportunity;
                setSelectedOpportunity(null);
                setDraftTitle(
                  `Bazaar Direct · ${item.keyword.replace(/^#\s*/, '').toUpperCase()}`
                );
                setDraftPrice(String(item.suggestedPrice));
                setDraftImages(item.images);
                setActiveSection('add_products');
                notify(`✓ Pre-filled draft for "${item.keyword}"!`);
              }}
              style={{ ...tealPrimaryBtn, width: '100%' }}
            >
              + List This High-Opportunity Product Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SidebarButton({
  icon,
  label,
  badge,
  pillBadge,
  active,
  onClick,
}: {
  icon: string;
  label: string;
  badge?: string;
  pillBadge?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%',
        padding: '9px 12px',
        borderRadius: 8,
        border: 'none',
        background: active ? '#E6F4F1' : 'transparent',
        color: active ? '#0D9488' : '#111827',
        fontSize: 13.5,
        fontWeight: active ? 800 : 600,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        textAlign: 'left',
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span>{icon}</span>
        <span>{label}</span>
      </span>
      {badge && (
        <span
          style={{
            padding: '1px 7px',
            borderRadius: 999,
            background: '#F3F4F6',
            color: '#374151',
            fontSize: 11,
            fontWeight: 800,
          }}
        >
          {badge}
        </span>
      )}
      {pillBadge && (
        <span
          style={{
            padding: '1px 5px',
            borderRadius: 4,
            background: '#FCE7F3',
            color: '#BE185D',
            fontSize: 9,
            fontWeight: 900,
          }}
        >
          {pillBadge}
        </span>
      )}
    </button>
  );
}

function SidebarSubButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%',
        padding: '8px 12px',
        borderRadius: 7,
        border: 'none',
        background: active ? '#E6F4F1' : 'transparent',
        color: active ? '#0D9488' : '#4B5563',
        fontSize: 13,
        fontWeight: active ? 800 : 500,
        cursor: 'pointer',
        textAlign: 'left',
      }}
    >
      {label}
    </button>
  );
}

const whiteCardStyle: React.CSSProperties = {
  background: '#FFFFFF',
  borderRadius: 12,
  border: '1px solid #E5E7EB',
  padding: 20,
  boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
};

const topActionGrayBtn: React.CSSProperties = {
  padding: '7px 13px',
  borderRadius: 8,
  border: '1px solid #E5E7EB',
  background: '#E5E7EB',
  color: '#111827',
  fontSize: 12.5,
  fontWeight: 700,
  cursor: 'pointer',
};

const tealPrimaryBtn: React.CSSProperties = {
  padding: '9px 16px',
  borderRadius: 8,
  border: 'none',
  background: '#0D9488',
  color: '#FFFFFF',
  fontSize: 13,
  fontWeight: 800,
  cursor: 'pointer',
};

const lightInputStyle: React.CSSProperties = {
  width: '100%',
  marginTop: 4,
  padding: '10px 12px',
  borderRadius: 8,
  border: '1.5px solid #CBD5E1',
  background: '#FFFFFF',
  fontSize: 13.5,
  fontWeight: 600,
  color: '#0F172A',
  colorScheme: 'light',
  boxSizing: 'border-box',
};

export default ConnectLnBazaarBusinessCenter;
