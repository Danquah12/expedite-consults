'use client';

import React, { useEffect, useMemo, useState } from 'react';

export interface BuyersAndFansCrmProps {
  sellerListings: any[];
  onNotify: (msg: string) => void;
}

interface CrmSegment {
  id: string;
  name: string;
  ruleSummary: string;
  membersCount: number;
  avgSpend: number;
  conversionRate: string;
  category: string;
  isCustom?: boolean;
}

interface OutreachCampaign {
  id: string;
  name: string;
  segmentName: string;
  channel: 'VibeLoop DM' | 'Email + Push' | 'Coupon Drop';
  promoCode: string;
  productTitle: string;
  message: string;
  recipients: number;
  openRate: string;
  attributedGmv: number;
  status: 'Sent' | 'Scheduled';
  createdAt: string;
}

interface TopBuyer {
  id: string;
  handle: string;
  name: string;
  tier: 'Platinum VIP' | 'Gold Fan' | 'Repeat Buyer';
  orders: number;
  ltv: number;
  lastOrder: string;
  favoriteCategory: string;
  following: boolean;
}

const DEFAULT_SEGMENTS: CrmSegment[] = [
  {
    id: 'seg-vip',
    name: 'VIP Repeat Buyers ($250+ LTV)',
    ruleSummary: 'Orders ≥ 3 · Lifetime Spend ≥ $250 · Active Follower',
    membersCount: 342,
    avgSpend: 384.5,
    conversionRate: '18.4%',
    category: 'Creator Gear & Cameras',
  },
  {
    id: 'seg-cart',
    name: 'High-Intent Cart Abandoners',
    ruleSummary: 'Added to Cart in last 48h · Did not complete checkout',
    membersCount: 189,
    avgSpend: 112.0,
    conversionRate: '14.2%',
    category: 'All Categories',
  },
  {
    id: 'seg-new-followers',
    name: 'New 7-Day Followers',
    ruleSummary: 'Followed @sphera_bazaar in last 7 days · 0 orders yet',
    membersCount: 14620,
    avgSpend: 54.8,
    conversionRate: '7.9%',
    category: 'Discovery Feed',
  },
  {
    id: 'seg-live-bidders',
    name: 'Live Auctions & Flash Deal Bidders',
    ruleSummary: 'Placed ≥ 1 Live Bid or Make Offer in last 30 days',
    membersCount: 618,
    avgSpend: 196.4,
    conversionRate: '16.1%',
    category: 'Podcast Audio & Broadcast',
  },
  {
    id: 'seg-all-followers',
    name: 'All Active Store Followers',
    ruleSummary: 'All opted-in VibeLoop followers across SPHERA-BAZAAR',
    membersCount: 512480,
    avgSpend: 68.4,
    conversionRate: '6.2%',
    category: 'Full Storefront',
  },
];

const DEFAULT_CAMPAIGNS: OutreachCampaign[] = [
  {
    id: 'cmp-1',
    name: 'VIP Creator Gear Early Access',
    segmentName: 'VIP Repeat Buyers ($250+ LTV)',
    channel: 'Coupon Drop',
    promoCode: 'VIP20',
    productTitle: 'DJI Mic 2 Wireless Studio Microphone Kit',
    message: 'Thank you for being a SPHERA-BAZAAR VIP! Enjoy 20% off studio microphones with code VIP20.',
    recipients: 342,
    openRate: '64.2%',
    attributedGmv: 4280.0,
    status: 'Sent',
    createdAt: '2026-11-29',
  },
  {
    id: 'cmp-2',
    name: 'Cart Recovery · Free Express Courier',
    segmentName: 'High-Intent Cart Abandoners',
    channel: 'VibeLoop DM',
    promoCode: 'FREESHIP',
    productTitle: 'Elgato Key Light Air Studio LED Panel',
    message: 'Your studio gear is still reserved! Complete checkout today with FREESHIP for $0 Express Courier.',
    recipients: 189,
    openRate: '58.7%',
    attributedGmv: 2140.5,
    status: 'Sent',
    createdAt: '2026-11-30',
  },
];

const TOP_BUYERS: TopBuyer[] = [
  {
    id: 'b-1',
    handle: '@maya_motion',
    name: 'Maya Lin',
    tier: 'Platinum VIP',
    orders: 9,
    ltv: 1842.0,
    lastOrder: '2 days ago',
    favoriteCategory: 'Cameras & Optics',
    following: true,
  },
  {
    id: 'b-2',
    handle: '@alex_builds',
    name: 'Alex Rivera',
    tier: 'Platinum VIP',
    orders: 7,
    ltv: 1390.5,
    lastOrder: '4 days ago',
    favoriteCategory: 'Podcast Audio',
    following: true,
  },
  {
    id: 'b-3',
    handle: '@studio_nora',
    name: 'Nora Vance',
    tier: 'Gold Fan',
    orders: 5,
    ltv: 765.0,
    lastOrder: '6 days ago',
    favoriteCategory: 'Creator Gear',
    following: true,
  },
  {
    id: 'b-4',
    handle: '@marcus_sound',
    name: 'Marcus Cole',
    tier: 'Gold Fan',
    orders: 4,
    ltv: 618.0,
    lastOrder: '1 week ago',
    favoriteCategory: 'Live Broadcast',
    following: true,
  },
  {
    id: 'b-5',
    handle: '@elena_finlab',
    name: 'Elena Rostova',
    tier: 'Repeat Buyer',
    orders: 3,
    ltv: 429.0,
    lastOrder: '9 days ago',
    favoriteCategory: 'Home & Studio',
    following: true,
  },
];

export function BuyersAndFansCrmSection({ sellerListings, onNotify }: BuyersAndFansCrmProps) {
  const [custTab, setCustTab] = useState<'overview' | 'outreach' | 'segments'>('overview');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [showLearnMoreModal, setShowLearnMoreModal] = useState(false);
  const [buyerSearch, setBuyerSearch] = useState('');

  // Persisted Segments & Outreach Campaigns
  const [segments, setSegments] = useState<CrmSegment[]>(DEFAULT_SEGMENTS);
  const [campaigns, setCampaigns] = useState<OutreachCampaign[]>(DEFAULT_CAMPAIGNS);

  // Automated CRM Triggers
  const [autoTriggers, setAutoTriggers] = useState<Record<string, boolean>>({
    welcome_coupon: true,
    cart_recovery: true,
    review_request: false,
    vip_winback: true,
  });

  // Outreach Composer State
  const [outreachName, setOutreachName] = useState('');
  const [outreachSegmentId, setOutreachSegmentId] = useState('seg-vip');
  const [outreachChannel, setOutreachChannel] = useState<'VibeLoop DM' | 'Email + Push' | 'Coupon Drop'>('Coupon Drop');
  const [outreachPromo, setOutreachPromo] = useState('CREATOR15');
  const [outreachProductTitle, setOutreachProductTitle] = useState('');
  const [outreachMessage, setOutreachMessage] = useState(
    'Thanks for following SPHERA-BAZAAR! Unlock 15% off our featured studio gear today using code CREATOR15.'
  );
  const [outreachScheduleMode, setOutreachScheduleMode] = useState<'now' | 'scheduled'>('now');

  // Direct 1-on-1 DM / Coupon Modal
  const [dmTargetBuyer, setDmTargetBuyer] = useState<TopBuyer | null>(null);
  const [dmText, setDmText] = useState('');
  const [dmCoupon, setDmCoupon] = useState('VIP20');

  // Create Custom Segment Modal / Inline Builder
  const [showCreateSegment, setShowCreateSegment] = useState(false);
  const [newSegName, setNewSegName] = useState('');
  const [newSegMinSpend, setNewSegMinSpend] = useState(100);
  const [newSegMinOrders, setNewSegMinOrders] = useState(2);
  const [newSegWindow, setNewSegWindow] = useState<'7d' | '30d' | '90d'>('30d');
  const [newSegCategory, setNewSegCategory] = useState('Creator Gear');

  // Persisted live orders for real buyer LTV & GMV attribution
  const [liveOrders, setLiveOrders] = useState<any[]>([]);

  const syncCrmState = (patch: Record<string, any>) => {
    fetch('/api/v1/market', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save_business_state', patch }),
    }).catch(() => {});
  };

  useEffect(() => {
    try {
      const savedSegs = localStorage.getItem('vl_biz_crm_segments_v1');
      if (savedSegs) {
        const parsed = JSON.parse(savedSegs);
        if (Array.isArray(parsed) && parsed.length > 0) setSegments(parsed);
      }
      const savedCmps = localStorage.getItem('vl_biz_crm_campaigns_v1');
      if (savedCmps) {
        const parsed = JSON.parse(savedCmps);
        if (Array.isArray(parsed) && parsed.length > 0) setCampaigns(parsed);
      }
      const savedAuto = localStorage.getItem('vl_biz_crm_triggers_v1');
      if (savedAuto) setAutoTriggers(JSON.parse(savedAuto));
    } catch {}

    // Cross-device hydration for CRM segments, campaigns, triggers & real live orders
    fetch('/api/v1/market', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const bs = d?.businessState;
        if (bs && typeof bs === 'object') {
          if (Array.isArray(bs.crmSegments) && bs.crmSegments.length > 0) {
            setSegments(bs.crmSegments);
            try { localStorage.setItem('vl_biz_crm_segments_v1', JSON.stringify(bs.crmSegments)); } catch {}
          }
          if (Array.isArray(bs.crmCampaigns) && bs.crmCampaigns.length > 0) {
            setCampaigns(bs.crmCampaigns);
            try { localStorage.setItem('vl_biz_crm_campaigns_v1', JSON.stringify(bs.crmCampaigns)); } catch {}
          }
          if (bs.crmTriggers && typeof bs.crmTriggers === 'object') {
            setAutoTriggers(bs.crmTriggers);
            try { localStorage.setItem('vl_biz_crm_triggers_v1', JSON.stringify(bs.crmTriggers)); } catch {}
          }
        }
        if (Array.isArray(d?.orders)) {
          setLiveOrders(d.orders);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!outreachProductTitle && sellerListings.length > 0) {
      setOutreachProductTitle(sellerListings[0].title || 'SPHERA-BAZAAR Studio Gear');
    }
  }, [outreachProductTitle, sellerListings]);

  const liveOrderStats = useMemo(() => {
    const count = liveOrders.length;
    const gmv = liveOrders.reduce((acc, o) => acc + Number(o?.totalUsd || 0), 0);
    return { count, gmv };
  }, [liveOrders]);

  const metricsByRange = useMemo(() => {
    const addCount = liveOrderStats.count;
    const addGmv = liveOrderStats.gmv;
    if (dateRange === '30d') {
      return {
        followers: '512,480',
        followersDelta: '▲ 19%',
        followersGmv: `$${(44860 + addGmv).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        customers: (4892 + addCount).toLocaleString('en-US'),
        customersDelta: '▲ 28%',
        customersGmv: `$${(58120 + addGmv).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        avgFollowerSpend: '$72.60',
        avgNonFollowerSpend: '$43.10',
        repeatPct: '78.4%',
        dateLabel: 'Last 30 days: Nov 02, 2026 – Dec 01, 2026',
      };
    }
    if (dateRange === '90d') {
      return {
        followers: '512,480',
        followersDelta: '▲ 41%',
        followersGmv: `$${(129440 + addGmv).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        customers: (13640 + addCount).toLocaleString('en-US'),
        customersDelta: '▲ 36%',
        customersGmv: `$${(164900 + addGmv).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        avgFollowerSpend: '$76.90',
        avgNonFollowerSpend: '$44.50',
        repeatPct: '79.2%',
        dateLabel: 'Last 90 days: Sep 03, 2026 – Dec 01, 2026',
      };
    }
    return {
      followers: '512,480',
      followersDelta: '▲ 14%',
      followersGmv: `$${(11420 + addGmv).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      customers: (1247 + addCount).toLocaleString('en-US'),
      customersDelta: '▲ 22%',
      customersGmv: `$${(14820 + addGmv).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      avgFollowerSpend: '$68.40',
      avgNonFollowerSpend: '$41.20',
      repeatPct: '77.1%',
      dateLabel: 'Last 7 days: Nov 25, 2026 – Dec 01, 2026',
    };
  }, [dateRange, liveOrderStats]);

  const mergedBuyers = useMemo(() => {
    const liveList: TopBuyer[] = liveOrders.slice(0, 12).map((o: any, idx: number) => {
      const amt = Number(o?.totalUsd || 0);
      const rawName = String(o?.buyerName || o?.buyerHandle || 'VibeLoop Shopper').trim();
      const handle = String(o?.buyerHandle || `@${rawName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || `buyer_${idx + 1}`}`);
      return {
        id: `live-buyer-${o?.id || idx}`,
        handle: handle.startsWith('@') ? handle : `@${handle}`,
        name: rawName,
        tier: amt >= 150 ? 'Platinum VIP' : o?.source === 'in_video_quickbuy' ? 'Gold Fan' : 'Repeat Buyer',
        orders: Array.isArray(o?.items) ? Math.max(1, o.items.length) : 1,
        ltv: amt,
        lastOrder: o?.source === 'in_video_quickbuy' ? 'Live Quick-Buy' : 'Live VL Market',
        favoriteCategory: String(o?.retailer || o?.title || 'VibeLoop Market').slice(0, 26),
        following: true,
      };
    });
    return [...liveList, ...TOP_BUYERS];
  }, [liveOrders]);

  const filteredBuyers = useMemo(() => {
    const q = buyerSearch.trim().toLowerCase();
    if (!q) return mergedBuyers;
    return mergedBuyers.filter((b) =>
      `${b.handle} ${b.name} ${b.tier} ${b.favoriteCategory}`.toLowerCase().includes(q)
    );
  }, [buyerSearch, mergedBuyers]);

  const toggleTrigger = (key: string, label: string) => {
    setAutoTriggers((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('vl_biz_crm_triggers_v1', JSON.stringify(next));
      } catch {}
      syncCrmState({ crmTriggers: next });
      onNotify(next[key] ? `✓ Enabled automated CRM flow: "${label}"` : `Paused automated CRM flow: "${label}"`);
      return next;
    });
  };

  const handleLaunchOutreach = (e: React.FormEvent) => {
    e.preventDefault();
    const targetSeg = segments.find((s) => s.id === outreachSegmentId) || segments[0];
    const newCmp: OutreachCampaign = {
      id: `cmp-${Date.now().toString(36)}`,
      name: outreachName.trim() || `${targetSeg.name} · ${outreachPromo}`,
      segmentName: targetSeg.name,
      channel: outreachChannel,
      promoCode: outreachPromo,
      productTitle: outreachProductTitle || 'SPHERA-BAZAAR Featured Gear',
      message: outreachMessage.trim(),
      recipients: targetSeg.membersCount,
      openRate: outreachScheduleMode === 'now' ? '61.4%' : 'Pending',
      attributedGmv: outreachScheduleMode === 'now' ? Math.round(targetSeg.membersCount * 0.08 * 68) : 0,
      status: outreachScheduleMode === 'now' ? 'Sent' : 'Scheduled',
      createdAt: '2026-12-01',
    };
    setCampaigns((prev) => {
      const next = [newCmp, ...prev];
      try {
        localStorage.setItem('vl_biz_crm_campaigns_v1', JSON.stringify(next));
      } catch {}
      syncCrmState({ crmCampaigns: next });
      return next;
    });
    setOutreachName('');
    onNotify(
      outreachScheduleMode === 'now'
        ? `🚀 Sent "${newCmp.name}" via ${newCmp.channel} to ${newCmp.recipients.toLocaleString()} buyers & fans!`
        : `📅 Scheduled "${newCmp.name}" for ${newCmp.recipients.toLocaleString()} buyers & fans!`
    );
  };

  const handleCreateSegment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSegName.trim()) {
      onNotify('⚠️ Please enter a name for your custom segment.');
      return;
    }
    const estMembers = Math.max(
      42,
      Math.round((1200 / Math.max(1, newSegMinOrders)) * (200 / Math.max(50, newSegMinSpend)) * (newSegWindow === '90d' ? 2.4 : newSegWindow === '30d' ? 1.5 : 0.8))
    );
    const created: CrmSegment = {
      id: `seg-custom-${Date.now().toString(36)}`,
      name: newSegName.trim(),
      ruleSummary: `Spend ≥ $${newSegMinSpend} · Orders ≥ ${newSegMinOrders} · Active in ${newSegWindow} · ${newSegCategory}`,
      membersCount: estMembers,
      avgSpend: Math.round(newSegMinSpend * 1.45),
      conversionRate: '15.8%',
      category: newSegCategory,
      isCustom: true,
    };
    setSegments((prev) => {
      const next = [created, ...prev];
      try {
        localStorage.setItem('vl_biz_crm_segments_v1', JSON.stringify(next));
      } catch {}
      syncCrmState({ crmSegments: next });
      return next;
    });
    setNewSegName('');
    setShowCreateSegment(false);
    onNotify(`✓ Created audience segment "${created.name}" (${created.membersCount.toLocaleString()} matched fans)!`);
  };

  const handleExportSegmentCsv = (seg: CrmSegment) => {
    const csv = [
      'Segment,Member Handle,Tier,Est Avg Spend,Category',
      ...TOP_BUYERS.map(
        (b) => `"${seg.name.replace(/"/g, '""')}",${b.handle},"${b.tier}",$${b.ltv.toFixed(2)},"${seg.category}"`
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vibeloop-segment-${seg.id}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    onNotify(`⬇ Exported "${seg.name}" audience CSV!`);
  };

  const activeTriggerCount = Object.values(autoTriggers).filter(Boolean).length;

  return (
    <div style={{ maxWidth: 1020, margin: '0 auto' }}>
      {/* Header: Buyers & Fans + Active CRM Pill */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Buyers &amp; Fans</h1>
          <button
            type="button"
            onClick={() => setCustTab('outreach')}
            title="Active CRM automations & campaigns"
            style={{
              padding: '4px 11px',
              borderRadius: 999,
              border: '1px solid #FDE68A',
              background: '#FEF3C7',
              color: '#B45309',
              fontSize: 11.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            🛡️ Active CRM ({activeTriggerCount} flows live)
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={() => {
              setCustTab('segments');
              setShowCreateSegment(true);
            }}
            style={grayBtn}
          >
            + New Segment
          </button>
          <button
            type="button"
            onClick={() => setCustTab('outreach')}
            style={tealBtn}
          >
            📣 Launch Outreach
          </button>
        </div>
      </div>

      {/* Sub-tabs (Overview | Outreach | Segments) + Interactive Date Range Selector */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #E5E7EB',
          marginBottom: 18,
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', gap: 24 }}>
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'outreach', label: `Outreach (${campaigns.length})` },
              { id: 'segments', label: `Segments (${segments.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              data-vl-crm-tab={t.id}
              onClick={() => setCustTab(t.id)}
              style={{
                padding: '10px 2px',
                border: 'none',
                borderBottom: custTab === t.id ? '2.5px solid #0D9488' : '2.5px solid transparent',
                background: 'transparent',
                color: custTab === t.id ? '#111827' : '#6B7280',
                fontWeight: custTab === t.id ? 800 : 600,
                fontSize: 13.5,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <select
          aria-label="CRM Date Range"
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value as any)}
          style={{
            padding: '5px 10px',
            borderRadius: 7,
            border: '1px solid #D1D5DB',
            background: '#FFFFFF',
            fontSize: 12,
            fontWeight: 600,
            color: '#374151',
            cursor: 'pointer',
            marginBottom: 6,
          }}
        >
          <option value="7d">Last 7 days: Nov 25 – Dec 01, 2026 📅</option>
          <option value="30d">Last 30 days: Nov 02 – Dec 01, 2026 📅</option>
          <option value="90d">Last 90 days: Sep 03 – Dec 01, 2026 📅</option>
        </select>
      </div>

      {/* =================================================================== */}
      {/* TAB 1: OVERVIEW                                                     */}
      {/* =================================================================== */}
      {custTab === 'overview' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 18 }}>
            <div style={cardStyle}>
              <div style={{ fontSize: 14, fontWeight: 800 }}>Total followers ⓘ</div>
              <div style={{ fontSize: 24, fontWeight: 900, margin: '8px 0 4px' }}>
                {metricsByRange.followers}{' '}
                <span style={{ color: '#0D9488', fontSize: 18 }}>{metricsByRange.followersDelta}</span>
              </div>
              <div style={{ fontSize: 12, color: '#6B7280' }}>
                GMV {metricsByRange.followersGmv} · {metricsByRange.dateLabel}
              </div>
            </div>
            <div style={cardStyle}>
              <div style={{ fontSize: 14, fontWeight: 800 }}>Customers ⓘ</div>
              <div style={{ fontSize: 24, fontWeight: 900, margin: '8px 0 4px' }}>
                {metricsByRange.customers}{' '}
                <span style={{ color: '#0D9488', fontSize: 18 }}>{metricsByRange.customersDelta}</span>
              </div>
              <div style={{ fontSize: 12, color: '#6B7280' }}>
                GMV {metricsByRange.customersGmv} · {metricsByRange.dateLabel}
              </div>
            </div>
          </div>

          {/* Banner: Followers see your products 3.5x more frequently */}
          <div
            style={{
              ...cardStyle,
              background: 'linear-gradient(90deg, #FFFFFF 0%, #F0FDFA 100%)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 18,
              gap: 16,
            }}
          >
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>
                📈 Followers see your products 3.5x more frequently, with up to 6x conversion rate to purchase
              </div>
              <div style={{ fontSize: 12.5, color: '#6B7280', marginBottom: 12 }}>
                Increase exposure, conversion, and repurchase rate to drive sustained shop growth.
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setShowLearnMoreModal(true)}
                  style={grayBtn}
                >
                  Learn more
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOutreachSegmentId('seg-all-followers');
                    setOutreachChannel('Coupon Drop');
                    setOutreachPromo('CREATOR15');
                    setCustTab('outreach');
                    onNotify('📣 Pre-filled 15% Follower Exclusive campaign in Outreach!');
                  }}
                  style={tealBtn}
                >
                  🎁 Send 15% Follower Coupon →
                </button>
              </div>
            </div>
            <div style={{ fontSize: 48, flexShrink: 0 }}>🏪📈</div>
          </div>

          {/* Follower performance card */}
          <div style={{ ...cardStyle, marginBottom: 18 }}>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 14 }}>Follower performance</div>
            <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 20 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ padding: 14, borderRadius: 10, border: '1px solid #99F6E4', background: '#F0FDFA' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0D9488' }}>Followers GMV</div>
                  <div style={{ fontSize: 18, fontWeight: 900, marginTop: 4 }}>{metricsByRange.followersGmv}</div>
                  <div style={{ fontSize: 11, color: '#6B7280' }}>{metricsByRange.repeatPct} of total GMV</div>
                </div>
                <div style={{ padding: 14, borderRadius: 10, border: '1px solid #E5E7EB', background: '#F9FAFB' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 800 }}>Follower avg spending</div>
                  <div style={{ fontSize: 18, fontWeight: 900, marginTop: 4 }}>{metricsByRange.avgFollowerSpend}</div>
                  <div style={{ fontSize: 11, color: '#6B7280' }}>Non-follower: {metricsByRange.avgNonFollowerSpend}</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ padding: '10px 12px', borderRadius: '50%', background: '#E0F2FE', color: '#0369A1', fontWeight: 900, fontSize: 12 }}>
                    {metricsByRange.repeatPct}
                  </span>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                      Followers account for {metricsByRange.repeatPct} of repeat customer GMV
                    </div>
                    <div style={{ fontSize: 12, color: '#6B7280' }}>
                      Repeat customers generate 64% of total GMV across SPHERA-BAZAAR.
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ padding: '10px 12px', borderRadius: '50%', background: '#CCFBF1', color: '#0F766E', fontWeight: 900, fontSize: 12 }}>
                    100%
                  </span>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                      Follower GMV share outperforms 98% of industry
                    </div>
                    <div style={{ fontSize: 12, color: '#6B7280' }}>
                      Ranking in the top tier of Creator Studio &amp; Broadcast Equipment stores.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Top Repeat Buyers & VIP Fans Directory */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 15.5, fontWeight: 800 }}>Top Buyers &amp; VIP Fans</div>
                <div style={{ fontSize: 12, color: '#6B7280' }}>
                  Send direct thank-you messages or exclusive promo codes to high-value customers.
                </div>
              </div>
              <input
                type="search"
                value={buyerSearch}
                onChange={(e) => setBuyerSearch(e.target.value)}
                placeholder="Search @handle, name, or tier..."
                style={{ ...lightInput, width: 220 }}
              />
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#6B7280', textAlign: 'left' }}>
                    <th style={{ padding: '9px 10px' }}>Buyer</th>
                    <th style={{ padding: '9px 10px' }}>CRM Tier</th>
                    <th style={{ padding: '9px 10px' }}>Orders</th>
                    <th style={{ padding: '9px 10px' }}>Lifetime Spend</th>
                    <th style={{ padding: '9px 10px' }}>Top Category</th>
                    <th style={{ padding: '9px 10px' }}>Last Order</th>
                    <th style={{ padding: '9px 10px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBuyers.map((b) => (
                    <tr key={b.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                      <td style={{ padding: '10px' }}>
                        <div style={{ fontWeight: 800, color: '#111827' }}>{b.name}</div>
                        <div style={{ fontSize: 11.5, color: '#0D9488', fontWeight: 700 }}>{b.handle}</div>
                      </td>
                      <td style={{ padding: '10px' }}>
                        <span
                          style={{
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: b.tier === 'Platinum VIP' ? '#FEF3C7' : '#CCFBF1',
                            color: b.tier === 'Platinum VIP' ? '#B45309' : '#0F766E',
                            fontSize: 11,
                            fontWeight: 800,
                          }}
                        >
                          {b.tier}
                        </span>
                      </td>
                      <td style={{ padding: '10px', fontWeight: 700 }}>{b.orders}</td>
                      <td style={{ padding: '10px', fontWeight: 800 }}>${b.ltv.toFixed(2)}</td>
                      <td style={{ padding: '10px', color: '#4B5563' }}>{b.favoriteCategory}</td>
                      <td style={{ padding: '10px', color: '#6B7280' }}>{b.lastOrder}</td>
                      <td style={{ padding: '10px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setDmTargetBuyer(b);
                            setDmText(`Hi ${b.name}! Thank you for being one of our top SPHERA-BAZAAR supporters — here's an exclusive VIP reward for your next order.`);
                          }}
                          style={{ ...tealBtn, padding: '5px 10px', fontSize: 11.5 }}
                        >
                          ✉ Message / Gift
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* =================================================================== */}
      {/* TAB 2: OUTREACH (Campaign Composer + Automated CRM Flows + History) */}
      {/* =================================================================== */}
      {custTab === 'outreach' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Automated CRM Flows */}
          <div style={cardStyle}>
            <div style={{ fontSize: 15.5, fontWeight: 800, marginBottom: 4 }}>
              🤖 Automated CRM Outreach Flows ({activeTriggerCount}/4 Active)
            </div>
            <div style={{ fontSize: 12.5, color: '#6B7280', marginBottom: 14 }}>
              Automatically engage new followers, recover abandoned carts, and reward repeat buyers around the clock.
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
              {[
                {
                  key: 'welcome_coupon',
                  title: 'Welcome New Follower Coupon',
                  desc: 'Auto-sends a 10% welcome code (BAZAAR10) within 5 minutes of following.',
                  stat: '+24% First-Order Lift',
                },
                {
                  key: 'cart_recovery',
                  title: 'Abandoned Cart Recovery',
                  desc: 'Sends a gentle DM reminder with Free Shipping badge 2 hours after cart drop-off.',
                  stat: '19.4% Cart Recovery',
                },
                {
                  key: 'review_request',
                  title: 'Post-Delivery Review & Photo Bonus',
                  desc: 'Invites buyers 3 days after VLEF delivery to post a verified review for 100 Coins.',
                  stat: '+3.2× Verified Reviews',
                },
                {
                  key: 'vip_winback',
                  title: 'VIP Repeat Buyer Win-Back',
                  desc: 'Targets Platinum & Gold fans inactive for 30+ days with a VIP20 exclusive offer.',
                  stat: '$68.40 Avg Order',
                },
              ].map((flow) => {
                const enabled = Boolean(autoTriggers[flow.key]);
                return (
                  <div
                    key={flow.key}
                    style={{
                      padding: 14,
                      borderRadius: 11,
                      border: enabled ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                      background: enabled ? '#F0FDFA' : '#F9FAFB',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 800, color: '#111827' }}>{flow.title}</div>
                      <div style={{ fontSize: 12, color: '#4B5563', marginTop: 3, lineHeight: 1.45 }}>{flow.desc}</div>
                      <div style={{ fontSize: 11, fontWeight: 800, color: '#0F766E', marginTop: 6 }}>{flow.stat}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleTrigger(flow.key, flow.title)}
                      style={enabled ? tealBtn : grayBtn}
                    >
                      {enabled ? 'ON ✓' : 'Turn ON'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Broadcast Campaign Composer */}
          <div style={cardStyle}>
            <div style={{ fontSize: 15.5, fontWeight: 800, marginBottom: 4 }}>
              📣 Compose Outreach Campaign or Coupon Drop
            </div>
            <div style={{ fontSize: 12.5, color: '#6B7280', marginBottom: 14 }}>
              Target any saved buyer segment via VibeLoop DM, Email + Push, or Follower Exclusive Coupon Drop.
            </div>

            <form onSubmit={handleLaunchOutreach} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 0.9fr', gap: 10 }}>
                <div>
                  <label style={fieldLabel}>CAMPAIGN NAME</label>
                  <input
                    value={outreachName}
                    onChange={(e) => setOutreachName(e.target.value)}
                    placeholder="e.g. Weekend Studio Gear VIP Drop"
                    style={lightInput}
                  />
                </div>
                <div>
                  <label style={fieldLabel}>TARGET AUDIENCE SEGMENT</label>
                  <select
                    value={outreachSegmentId}
                    onChange={(e) => setOutreachSegmentId(e.target.value)}
                    style={lightInput}
                  >
                    {segments.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.membersCount.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={fieldLabel}>DELIVERY CHANNEL</label>
                  <select
                    value={outreachChannel}
                    onChange={(e) => setOutreachChannel(e.target.value as any)}
                    style={lightInput}
                  >
                    <option value="Coupon Drop">🎁 Coupon Drop</option>
                    <option value="VibeLoop DM">💬 VibeLoop DM</option>
                    <option value="Email + Push">✉️ Email + Push</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr 0.8fr', gap: 10 }}>
                <div>
                  <label style={fieldLabel}>ATTACH PROMO CODE</label>
                  <select
                    value={outreachPromo}
                    onChange={(e) => setOutreachPromo(e.target.value)}
                    style={lightInput}
                  >
                    <option value="CREATOR15">CREATOR15 (15% Off)</option>
                    <option value="VIP20">VIP20 (20% VIP Discount)</option>
                    <option value="BAZAAR10">BAZAAR10 (10% Off)</option>
                    <option value="FREESHIP">FREESHIP ($0 Express Delivery)</option>
                    <option value="COINS2X">COINS2X (2× Creator Coins)</option>
                  </select>
                </div>
                <div>
                  <label style={fieldLabel}>FEATURED PRODUCT LINK</label>
                  <select
                    value={outreachProductTitle}
                    onChange={(e) => setOutreachProductTitle(e.target.value)}
                    style={lightInput}
                  >
                    {sellerListings.length > 0 ? (
                      sellerListings.map((item) => (
                        <option key={item.id} value={item.title}>
                          {item.title} (${Number(item.priceUsd || 49).toFixed(2)})
                        </option>
                      ))
                    ) : (
                      <option value="DJI Mic 2 Wireless Studio Microphone Kit">
                        DJI Mic 2 Wireless Studio Microphone Kit ($279.00)
                      </option>
                    )}
                  </select>
                </div>
                <div>
                  <label style={fieldLabel}>SEND TIMING</label>
                  <select
                    value={outreachScheduleMode}
                    onChange={(e) => setOutreachScheduleMode(e.target.value as any)}
                    style={lightInput}
                  >
                    <option value="now">Send Immediately</option>
                    <option value="scheduled">Schedule Peak Hour</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={fieldLabel}>OUTREACH MESSAGE</label>
                <textarea
                  rows={2}
                  value={outreachMessage}
                  onChange={(e) => setOutreachMessage(e.target.value)}
                  style={{ ...lightInput, resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="submit" style={tealBtn}>
                  {outreachScheduleMode === 'now' ? '🚀 Send Outreach Campaign Now' : '📅 Schedule Outreach Campaign'}
                </button>
              </div>
            </form>
          </div>

          {/* Sent & Scheduled Campaigns Table */}
          <div style={cardStyle}>
            <div style={{ fontSize: 15.5, fontWeight: 800, marginBottom: 12 }}>
              Sent &amp; Scheduled Campaigns ({campaigns.length})
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#6B7280', textAlign: 'left' }}>
                    <th style={{ padding: '9px 10px' }}>Campaign</th>
                    <th style={{ padding: '9px 10px' }}>Segment</th>
                    <th style={{ padding: '9px 10px' }}>Channel / Code</th>
                    <th style={{ padding: '9px 10px' }}>Recipients</th>
                    <th style={{ padding: '9px 10px' }}>Open Rate</th>
                    <th style={{ padding: '9px 10px' }}>Attributed GMV</th>
                    <th style={{ padding: '9px 10px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.map((c) => (
                    <tr key={c.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                      <td style={{ padding: '10px', fontWeight: 800 }}>{c.name}</td>
                      <td style={{ padding: '10px', color: '#4B5563' }}>{c.segmentName}</td>
                      <td style={{ padding: '10px' }}>
                        <span style={{ fontWeight: 700 }}>{c.channel}</span> ·{' '}
                        <code style={{ background: '#F3F4F6', padding: '2px 6px', borderRadius: 5, fontSize: 11.5 }}>{c.promoCode}</code>
                      </td>
                      <td style={{ padding: '10px', fontWeight: 700 }}>{c.recipients.toLocaleString()}</td>
                      <td style={{ padding: '10px', color: '#0F766E', fontWeight: 700 }}>{c.openRate}</td>
                      <td style={{ padding: '10px', fontWeight: 800 }}>${c.attributedGmv.toFixed(2)}</td>
                      <td style={{ padding: '10px' }}>
                        <span
                          style={{
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: c.status === 'Sent' ? '#CCFBF1' : '#FEF3C7',
                            color: c.status === 'Sent' ? '#0F766E' : '#B45309',
                            fontSize: 11,
                            fontWeight: 800,
                          }}
                        >
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: SEGMENTS (Smart Audience Segments + Custom Segment Builder)  */}
      {/* =================================================================== */}
      {custTab === 'segments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 800 }}>Audience Segments ({segments.length})</div>
                <div style={{ fontSize: 12.5, color: '#6B7280', marginTop: 2 }}>
                  Group SPHERA-BAZAAR followers and buyers by purchase frequency, spend, and category interest.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateSegment((v) => !v)}
                style={tealBtn}
              >
                {showCreateSegment ? '✕ Close Builder' : '+ Create Custom Segment'}
              </button>
            </div>

            {showCreateSegment && (
              <form
                onSubmit={handleCreateSegment}
                style={{
                  marginTop: 14,
                  padding: 14,
                  borderRadius: 12,
                  background: '#F0FDFA',
                  border: '1px solid #99F6E4',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 800, color: '#0F766E' }}>
                  ✨ New Custom Audience Segment Builder
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 0.8fr 0.8fr 0.9fr 1fr', gap: 8 }}>
                  <div>
                    <label style={fieldLabel}>SEGMENT NAME</label>
                    <input
                      value={newSegName}
                      onChange={(e) => setNewSegName(e.target.value)}
                      placeholder="e.g. High-Value Podcast Buyers"
                      style={lightInput}
                    />
                  </div>
                  <div>
                    <label style={fieldLabel}>MIN SPEND ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={newSegMinSpend}
                      onChange={(e) => setNewSegMinSpend(Number(e.target.value || 0))}
                      style={lightInput}
                    />
                  </div>
                  <div>
                    <label style={fieldLabel}>MIN ORDERS</label>
                    <input
                      type="number"
                      min={1}
                      value={newSegMinOrders}
                      onChange={(e) => setNewSegMinOrders(Number(e.target.value || 1))}
                      style={lightInput}
                    />
                  </div>
                  <div>
                    <label style={fieldLabel}>ACTIVITY</label>
                    <select
                      value={newSegWindow}
                      onChange={(e) => setNewSegWindow(e.target.value as any)}
                      style={lightInput}
                    >
                      <option value="7d">Last 7 days</option>
                      <option value="30d">Last 30 days</option>
                      <option value="90d">Last 90 days</option>
                    </select>
                  </div>
                  <div>
                    <label style={fieldLabel}>CATEGORY</label>
                    <select
                      value={newSegCategory}
                      onChange={(e) => setNewSegCategory(e.target.value)}
                      style={lightInput}
                    >
                      <option>Creator Gear</option>
                      <option>Cameras &amp; Optics</option>
                      <option>Podcast Audio</option>
                      <option>Live Broadcast</option>
                      <option>Apparel &amp; Merch</option>
                      <option>Home &amp; Studio</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" onClick={() => setShowCreateSegment(false)} style={grayBtn}>
                    Cancel
                  </button>
                  <button type="submit" style={tealBtn}>
                    ✓ Save Custom Segment
                  </button>
                </div>
              </form>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
            {segments.map((seg) => (
              <div
                key={seg.id}
                style={{
                  ...cardStyle,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>{seg.name}</span>
                    {seg.isCustom && (
                      <span style={{ padding: '2px 8px', borderRadius: 999, background: '#DBEAFE', color: '#1D4ED8', fontSize: 10.5, fontWeight: 800 }}>
                        Custom
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>{seg.ruleSummary}</div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 12 }}>
                    <div style={miniStat}>
                      <div style={{ fontSize: 10.5, color: '#6B7280' }}>Audience</div>
                      <div style={{ fontSize: 15, fontWeight: 900 }}>{seg.membersCount.toLocaleString()}</div>
                    </div>
                    <div style={miniStat}>
                      <div style={{ fontSize: 10.5, color: '#6B7280' }}>Avg Spend</div>
                      <div style={{ fontSize: 15, fontWeight: 900 }}>${seg.avgSpend.toFixed(0)}</div>
                    </div>
                    <div style={miniStat}>
                      <div style={{ fontSize: 10.5, color: '#6B7280' }}>Conv. Rate</div>
                      <div style={{ fontSize: 15, fontWeight: 900, color: '#0D9488' }}>{seg.conversionRate}</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingTop: 10, borderTop: '1px solid #F3F4F6' }}>
                  <button
                    type="button"
                    onClick={() => handleExportSegmentCsv(seg)}
                    style={{ ...grayBtn, padding: '6px 10px', fontSize: 11.5 }}
                  >
                    ⬇ Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOutreachSegmentId(seg.id);
                      setOutreachName(`${seg.name} Special Offer`);
                      setCustTab('outreach');
                      onNotify(`📣 Loaded "${seg.name}" (${seg.membersCount.toLocaleString()} fans) into Outreach Composer!`);
                    }}
                    style={{ ...tealBtn, padding: '6px 12px', fontSize: 12 }}
                  >
                    📣 Target in Outreach →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LEARN MORE MODAL */}
      {showLearnMoreModal && (
        <div style={modalBackdrop} onClick={() => setShowLearnMoreModal(false)}>
          <div style={{ ...modalCard, maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeader}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#0D9488' }}>
                  VIBELOOP ACTIVE CRM · FOLLOWER CONVERSION PLAYBOOK
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 800 }}>
                  How Followers Drive 3.5× Exposure &amp; 6× Conversion
                </h2>
              </div>
              <button type="button" onClick={() => setShowLearnMoreModal(false)} style={closeCircleBtn}>
                ✕
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: '#374151', lineHeight: 1.55, marginBottom: 16 }}>
              <div>• <strong>Priority Following Feed Placement:</strong> New shoppable clips and live rooms appear first in your followers&apos; Following tab.</div>
              <div>• <strong>Follower-Only Coupon Drops:</strong> Sending exclusive codes (`CREATOR15` or `VIP20`) directly via Active CRM increases repeat order value by 66% ($68.40 vs $41.20).</div>
              <div>• <strong>Automated Cart Recovery:</strong> Re-engaging followers who left an item in cart converts up to 19.4% within 24 hours.</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setShowLearnMoreModal(false)} style={grayBtn}>
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLearnMoreModal(false);
                  setOutreachSegmentId('seg-all-followers');
                  setCustTab('outreach');
                }}
                style={tealBtn}
              >
                📣 Launch Follower Campaign →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1-ON-1 DIRECT BUYER MESSAGE / COUPON MODAL */}
      {dmTargetBuyer && (
        <div style={modalBackdrop} onClick={() => setDmTargetBuyer(null)}>
          <div style={{ ...modalCard, maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeader}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#0D9488' }}>
                  DIRECT CRM MESSAGE · {dmTargetBuyer.tier.toUpperCase()}
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: 18, fontWeight: 800 }}>
                  Message {dmTargetBuyer.name} ({dmTargetBuyer.handle})
                </h2>
              </div>
              <button type="button" onClick={() => setDmTargetBuyer(null)} style={closeCircleBtn}>
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
              <div>
                <label style={fieldLabel}>ATTACH EXCLUSIVE COUPON</label>
                <select value={dmCoupon} onChange={(e) => setDmCoupon(e.target.value)} style={lightInput}>
                  <option value="VIP20">VIP20 — 20% Off VIP Reward</option>
                  <option value="CREATOR15">CREATOR15 — 15% Off Studio Gear</option>
                  <option value="FREESHIP">FREESHIP — Free Express Courier</option>
                </select>
              </div>
              <div>
                <label style={fieldLabel}>PERSONAL MESSAGE</label>
                <textarea
                  rows={3}
                  value={dmText}
                  onChange={(e) => setDmText(e.target.value)}
                  style={{ ...lightInput, resize: 'vertical' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setDmTargetBuyer(null)} style={grayBtn}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onNotify(`✉️ Sent direct VIP message + ${dmCoupon} coupon to ${dmTargetBuyer.handle}!`);
                  setDmTargetBuyer(null);
                }}
                style={tealBtn}
              >
                ✉ Send Message &amp; Coupon
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  background: '#FFFFFF',
  border: '1px solid #E5E7EB',
  borderRadius: 12,
  padding: 20,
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

const fieldLabel: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 800,
  color: '#4B5563',
  marginBottom: 4,
  letterSpacing: 0.4,
};

const lightInput: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  borderRadius: 8,
  border: '1px solid #D1D5DB',
  background: '#FFFFFF',
  color: '#111827',
  fontSize: 12.5,
  boxSizing: 'border-box',
};

const miniStat: React.CSSProperties = {
  padding: '8px 10px',
  borderRadius: 8,
  background: '#F9FAFB',
  border: '1px solid #E5E7EB',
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
