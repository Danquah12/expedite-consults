'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export type ExtendedSellerSection =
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
  | 'voice_of_customer';

interface SellerCenterMoreSectionsProps {
  activeSection: string;
  onSelectSection: (sec: any) => void;
  onOpenAssistant: () => void;
  sellerListings: any[];
  onNotify: (msg: string) => void;
}

const DEFAULT_NOCTIS_REPORTS = [
  {
    id: 'nr-1',
    name: 'Shop sales performance report (last 30 days)',
    updated: '2026-11-27 18:40',
    created: '2026-11-01',
    createdBy: 'VibeLoop Shop · Noctis AI',
  },
  {
    id: 'nr-2',
    name: 'Shop sales performance report (last 7 days)',
    updated: '2026-11-27 18:40',
    created: '2026-11-20',
    createdBy: 'VibeLoop Shop · Noctis AI',
  },
  {
    id: 'nr-3',
    name: 'Product traffic performance report (last 30 days)',
    updated: '2026-11-27 18:40',
    created: '2026-11-01',
    createdBy: 'VibeLoop Shop · Noctis AI',
  },
  {
    id: 'nr-4',
    name: 'Product traffic performance report (last 7 days)',
    updated: '2026-11-27 18:40',
    created: '2026-11-20',
    createdBy: 'VibeLoop Shop · Noctis AI',
  },
  {
    id: 'nr-5',
    name: 'Order performance overview (last 30 days)',
    updated: '2026-11-27 18:40',
    created: '2026-11-01',
    createdBy: 'VibeLoop Shop · Noctis AI',
  },
  {
    id: 'nr-6',
    name: 'Order performance overview (last 7 days)',
    updated: '2026-11-27 18:40',
    created: '2026-11-20',
    createdBy: 'VibeLoop Shop · Noctis AI',
  },
];

export default function SellerCenterMoreSections({
  activeSection,
  onSelectSection,
  onOpenAssistant,
  sellerListings,
  onNotify,
}: SellerCenterMoreSectionsProps) {
  // Promotions state
  const [promoSubTab, setPromoSubTab] = useState<'overview' | 'manage' | 'price_watch'>('overview');
  const [showPriceWatchPopover, setShowPriceWatchPopover] = useState(true);
  const [selectedPromoTool, setSelectedPromoTool] = useState<
    'product_discount' | 'flash_sale' | 'coupon' | 'buy_more'
  >('product_discount');

  // Customers state
  const [custTab, setCustTab] = useState<'overview' | 'outreach' | 'segments'>('overview');

  // Shop Design state
  const [designTab, setDesignTab] = useState<'design' | 'collections'>('design');
  const [showOfficialLinkBanner, setShowOfficialLinkBanner] = useState(true);
  const [shopThemeBanner, setShopThemeBanner] = useState<string>('SPHERA-BAZAAR Studio Flagship');

  // Free Shipping state
  const [freeShipTab, setFreeShipTab] = useState<'overview' | 'promotions' | 'fbv'>('overview');
  const [showFreeShipPopover, setShowFreeShipPopover] = useState(true);
  const [freeShipThreshold, setFreeShipThreshold] = useState(15);

  // Growth & Benefits state
  const [joinedTasks, setJoinedTasks] = useState<Record<string, boolean>>({});

  // Marketing & Shop Ads state
  const [shopAdsActivated, setShopAdsActivated] = useState(false);

  // Analytics state
  const [analyticsRating, setAnalyticsRating] = useState(0);
  const [gmvBreakdownTab, setGmvBreakdownTab] = useState<'channel' | 'content' | 'source'>('channel');
  const [prodAnalyticsTab, setProdAnalyticsTab] = useState<'list' | 'traffic'>('list');
  const [prodAnalyticsGroup, setProdAnalyticsGroup] = useState<'product' | 'sku'>('product');
  const [prodAnalyticsChannel, setProdAnalyticsChannel] = useState<
    'all' | 'live' | 'video' | 'card' | 'affiliate'
  >('all');
  const [chanAnalyticsTab, setChanAnalyticsTab] = useState<
    'live' | 'video' | 'shop_tab' | 'search' | 'subscription' | 'affiliate'
  >('live');
  const [mktAnalyticsTab, setMktAnalyticsTab] = useState<
    'offsite' | 'promo_tools' | 'campaigns' | 'customers' | 'rankings'
  >('offsite');

  // Noctis Reports state
  const [noctisReports, setNoctisReports] = useState(DEFAULT_NOCTIS_REPORTS);
  const [noctisPrompt, setNoctisPrompt] = useState('');
  const [noctisSearch, setNoctisSearch] = useState('');
  const [viewingReport, setViewingReport] = useState<(typeof DEFAULT_NOCTIS_REPORTS)[0] | null>(
    null
  );

  // Account Health state
  const [ahrSubTab, setAhrSubTab] = useState<'overview' | 'violations' | 'warnings' | 'learning'>(
    'overview'
  );
  const [creatorEcommerceLinked, setCreatorEcommerceLinked] = useState(false);
  const [showTopRatedModal, setShowTopRatedModal] = useState(true);
  const [vocSearch, setVocSearch] = useState('');

  // =========================================================================
  // 1. SHOP & PROMOTIONS OVERVIEW
  // =========================================================================
  if (activeSection === 'shop_promotions') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 16px', fontSize: 24, fontWeight: 800 }}>Store &amp; Deals</h1>

        {/* Hero Card: Your Store, your hub for business growth */}
        <div
          style={{
            ...whiteCardStyle,
            background: 'linear-gradient(90deg, #FFFFFF 0%, #EFF6FF 60%, #E0F2FE 100%)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 24,
            marginBottom: 18,
            padding: '28px 32px',
          }}
        >
          <div style={{ maxWidth: 440 }}>
            <div style={{ fontSize: 24, fontWeight: 900, lineHeight: 1.25, marginBottom: 14 }}>
              Your Storefront &amp; Deals Engine
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#4B5563', marginBottom: 18 }}>
              <div>✓ Track live storefront conversion &amp; sales</div>
              <div>✓ Launch flash deals &amp; buyer coupons</div>
              <div>✓ Reward loyal fans with free express delivery</div>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('promotions')}
              style={topActionGrayBtn}
            >
              Launch First Deal
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              background: '#FFFFFF',
              padding: 18,
              borderRadius: 14,
              border: '1px solid #DBEAFE',
              boxShadow: '0 8px 24px rgba(37, 99, 235, 0.08)',
            }}
          >
            <div style={{ width: 170 }}>
              <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#F43F5E' }} />
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#FACC15' }} />
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981' }} />
              </div>
              <div
                style={{
                  height: 60,
                  borderBottom: '2px solid #0D9488',
                  background: 'linear-gradient(180deg, rgba(13,148,136,0.16), transparent)',
                  borderRadius: 6,
                  marginBottom: 8,
                }}
              />
              <div style={{ fontSize: 11.5, fontWeight: 800, color: '#374151' }}>
                Growth opportunities
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { icon: '📈', label: 'Understand performance' },
                { icon: '💡', label: 'Discover opportunities' },
                { icon: '🚀', label: 'Take actions' },
              ].map((pill) => (
                <div
                  key={pill.label}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 10,
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    fontSize: 11.5,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span>{pill.icon}</span>
                  <span>{pill.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Insights and opportunities: Maximize promotion GMV */}
        <div style={whiteCardStyle}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>
            Insights and opportunities
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '220px 1fr 280px',
              gap: 24,
              alignItems: 'center',
            }}
          >
            <div style={{ borderRight: '1px solid #E5E7EB', paddingRight: 18 }}>
              <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 8 }}>Promotions</div>
              <p style={{ fontSize: 12, color: '#6B7280', lineHeight: 1.45, marginBottom: 14 }}>
                Based on your recent shop performance, explore these strategies to drive growth.
              </p>
              <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 4 }}>Your shop → Est. target</div>
              <div style={{ height: 6, borderRadius: 999, background: '#E5E7EB', overflow: 'hidden' }}>
                <div style={{ width: '72%', height: '100%', background: '#0D9488' }} />
              </div>
            </div>

            <div>
              <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>
                Maximize promotion GMV
              </div>
              <div style={{ display: 'flex', gap: 28, marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 11.5, color: '#6B7280' }}>Est. promotion GMV</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#111827' }}>+29.9%</div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: '#6B7280' }}>Est. GMV</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#111827' }}>+14.0%</div>
                </div>
              </div>
              <div style={{ fontSize: 12, color: '#4B5563', marginBottom: 14 }}>
                Strategy includes: <strong>🏷️ Coupons</strong> · <strong>🚚 Free shipping</strong>
              </div>
              <button
                type="button"
                onClick={() => onSelectSection('promotions')}
                style={tealPrimaryBtn}
              >
                ✦ View details
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div
                onClick={() => onSelectSection('promotions')}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: '#FFF1F2',
                  border: '1px solid #FECDD3',
                  textAlign: 'center',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, color: '#E11D48' }}>
                  Coupons &amp; Promotions
                </div>
                <div style={{ fontSize: 18, fontWeight: 900, color: '#BE123C', margin: '8px 0' }}>
                  20% off
                </div>
                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: 4,
                    background: '#F43F5E',
                    color: '#FFF',
                    fontSize: 10,
                    fontWeight: 800,
                  }}
                >
                  Claim
                </span>
              </div>
              <div
                onClick={() => onSelectSection('free_shipping')}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: '#F0FDFA',
                  border: '1px solid #99F6E4',
                  textAlign: 'center',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, color: '#0F766E' }}>
                  Storewide Badge
                </div>
                <div style={{ fontSize: 16, fontWeight: 900, color: '#0D9488', margin: '10px 0' }}>
                  🚚 Free shipping
                </div>
                <span style={{ fontSize: 10.5, color: '#0F766E', fontWeight: 700 }}>
                  Orders $15+
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. SHOP & PROMOTIONS -> PROMOTIONS (With Price Watch Teal Popover)
  // =========================================================================
  if (activeSection === 'promotions') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto', position: 'relative' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Deals &amp; Coupons</h1>
          <button type="button" onClick={onOpenAssistant} style={tealPrimaryBtn}>
            ✦ Ask Noctis AI
          </button>
        </div>

        {/* Sub-tabs: Overview | Active Deals | Price Guard */}
        <div
          style={{
            display: 'flex',
            gap: 24,
            borderBottom: '1px solid #E5E7EB',
            marginBottom: 18,
            position: 'relative',
          }}
        >
          {[
            { id: 'overview' as const, label: 'Overview' },
            { id: 'manage' as const, label: 'Active Deals' },
            { id: 'price_watch' as const, label: 'Price Guard', dot: true },
          ].map((t) => {
            const active = promoSubTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setPromoSubTab(t.id);
                  if (t.id === 'price_watch') setShowPriceWatchPopover(true);
                }}
                style={{
                  padding: '10px 2px',
                  border: 'none',
                  borderBottom: active ? '2.5px solid #0D9488' : '2.5px solid transparent',
                  background: 'transparent',
                  color: active ? '#111827' : '#6B7280',
                  fontWeight: active ? 800 : 600,
                  fontSize: 14,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                {t.label}
                {t.dot && (
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: '#EF4444',
                    }}
                  />
                )}
              </button>
            );
          })}

          {/* Screenshot 2 Teal Callout Popover: "Safeguard your prices with price watch" */}
          {showPriceWatchPopover && (
            <div
              style={{
                position: 'absolute',
                top: 44,
                left: 110,
                width: 310,
                borderRadius: 12,
                background: '#0D9488',
                color: '#FFFFFF',
                padding: 16,
                zIndex: 40,
                boxShadow: '0 16px 38px rgba(13, 148, 136, 0.35)',
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 8,
                  padding: 10,
                  borderRadius: 8,
                  background: '#F0FDFA',
                  color: '#0F766E',
                  textAlign: 'center',
                  fontSize: 10.5,
                  fontWeight: 800,
                  marginBottom: 12,
                }}
              >
                <div style={{ padding: 6, background: '#FFFFFF', borderRadius: 6 }}>
                  <div>⇅</div>
                  Stacking rules
                </div>
                <div style={{ padding: 6, background: '#FFFFFF', borderRadius: 6 }}>
                  <div>📈</div>
                  Price forecast
                </div>
                <div style={{ padding: 6, background: '#FFFFFF', borderRadius: 6 }}>
                  <div>🛡️</div>
                  Safety monitor
                </div>
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 6 }}>
                Protect your margins with Price Guard
              </div>
              <div style={{ fontSize: 12, color: '#CCFBF1', lineHeight: 1.45, marginBottom: 14 }}>
                With Price Guard, preview how your coupons stack, forecast profit margins before deals go live, and prevent unintended discounts.
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowPriceWatchPopover(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Got it
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPriceWatchPopover(false);
                    setPromoSubTab('price_watch');
                    onNotify('🛡️ Price Watch Safety Monitor active for all SPHERA-BAZAAR SKUs!');
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 6,
                    border: 'none',
                    background: '#FFFFFF',
                    color: '#0F766E',
                    fontWeight: 800,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Get started
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Performance summary */}
        <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontSize: 16, fontWeight: 800 }}>Performance</span>
            <span style={{ fontSize: 12, color: '#6B7280' }}>
              Last 7 days: Nov 21, 2026 – Nov 27, 2026 📅 |{' '}
              <span style={{ color: '#0D9488', fontWeight: 700 }}>View more data &gt;</span>
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12, color: '#6B7280' }}>Promotion GMV</div>
              <div style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>$4,280.00</div>
              <div style={{ fontSize: 11.5, color: '#0D9488', fontWeight: 700, marginTop: 4 }}>
                28.8% of shop GMV
              </div>
            </div>
            <div style={{ fontSize: 13, color: '#4B5563' }}>
              3 active promotions running across SPHERA-BAZAAR ·{' '}
              <button
                type="button"
                onClick={() => onNotify('✓ Created new 20% OFF Flash Promotion for SPHERA-BAZAAR!')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0D9488',
                  fontWeight: 800,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                create a new promotion
              </button>
            </div>
          </div>
        </div>

        {/* Explore all promotional tools */}
        <div style={whiteCardStyle}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 14 }}>
            Explore all promotional tools
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '290px 1fr', gap: 24 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#374151', marginBottom: 2 }}>
                🛍️ Product-level discounts
              </div>
              {[
                { id: 'product_discount' as const, label: 'Product discount' },
                { id: 'flash_sale' as const, label: 'Seller flash sale' },
              ].map((item) => {
                const active = selectedPromoTool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedPromoTool(item.id)}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 8,
                      border: active ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                      background: active ? '#F0FDFA' : '#F9FAFB',
                      color: active ? '#0D9488' : '#111827',
                      fontWeight: 800,
                      fontSize: 13,
                      display: 'flex',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{item.label}</span>
                    {active && <span>Create &gt;</span>}
                  </button>
                );
              })}

              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#374151', marginTop: 10, marginBottom: 2 }}>
                🛒 Order-level discounts
              </div>
              {[
                { id: 'coupon' as const, label: 'Coupon' },
                { id: 'buy_more' as const, label: 'Buy More Save More + Buy X Get Y' },
              ].map((item) => {
                const active = selectedPromoTool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedPromoTool(item.id)}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 8,
                      border: active ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                      background: active ? '#F0FDFA' : '#F9FAFB',
                      color: active ? '#0D9488' : '#111827',
                      fontWeight: 800,
                      fontSize: 13,
                      display: 'flex',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{item.label}</span>
                    {active && <span>Create &gt;</span>}
                  </button>
                );
              })}
            </div>

            <div style={{ padding: '6px 12px' }}>
              <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800 }}>
                {selectedPromoTool === 'product_discount'
                  ? 'Product discount'
                  : selectedPromoTool === 'flash_sale'
                  ? 'Seller flash sale'
                  : selectedPromoTool === 'coupon'
                  ? 'Shop Coupon'
                  : 'Buy More Save More + Buy X Get Y'}
              </h2>
              <p style={{ margin: '0 0 12px', fontSize: 13, color: '#6B7280' }}>
                Set daily deals to generate interest and drive engagement.
              </p>
              <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
                <span style={{ padding: '3px 8px', borderRadius: 4, background: '#DBEAFE', color: '#2563EB', fontSize: 11.5, fontWeight: 700 }}>
                  3x increase in shop&apos;s sell-through
                </span>
                <span style={{ padding: '3px 8px', borderRadius: 4, background: '#F3F4F6', color: '#374151', fontSize: 11.5, fontWeight: 700 }}>
                  Stay price competitive
                </span>
                <span style={{ padding: '3px 8px', borderRadius: 4, background: '#F3F4F6', color: '#374151', fontSize: 11.5, fontWeight: 700 }}>
                  Offer a targeted discount
                </span>
              </div>

              <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 12 }}>
                How to create a product discount
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>
                    <span style={{ color: '#0D9488', marginRight: 6 }}>1</span> Step 1: Fill in basic information
                  </div>
                  <div style={{ fontSize: 12, color: '#6B7280', marginLeft: 18 }}>
                    Set promotion name and duration.
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>
                    <span style={{ color: '#0D9488', marginRight: 6 }}>2</span> Step 2: Add products
                  </div>
                  <div style={{ fontSize: 12, color: '#6B7280', marginLeft: 18 }}>
                    Select eligible products from your shop ({sellerListings.length} eligible SKUs).
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>
                    <span style={{ color: '#0D9488', marginRight: 6 }}>3</span> Step 3: Set discounts
                  </div>
                  <div style={{ fontSize: 12, color: '#6B7280', marginLeft: 18 }}>
                    Set a discount from 5% to 90% off.
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onNotify(
                    `✓ Activated 20% OFF ${selectedPromoTool.replace(/_/g, ' ')} across SPHERA-BAZAAR!`
                  )
                }
                style={tealPrimaryBtn}
              >
                Create Promotion Now →
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. SHOP & PROMOTIONS -> CUSTOMERS
  // =========================================================================
  if (activeSection === 'customers') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Buyers &amp; Fans</h1>
          <span
            style={{
              padding: '3px 10px',
              borderRadius: 999,
              background: '#FEF3C7',
              color: '#B45309',
              fontSize: 11.5,
              fontWeight: 700,
            }}
          >
            🛡️ Active CRM
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid #E5E7EB',
            marginBottom: 18,
          }}
        >
          <div style={{ display: 'flex', gap: 24 }}>
            {[
              { id: 'overview' as const, label: 'Overview' },
              { id: 'outreach' as const, label: 'Outreach' },
              { id: 'segments' as const, label: 'Segments' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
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
          <span style={{ fontSize: 12, color: '#6B7280' }}>
            Last 7 days: Nov 21, 2026 – Nov 27, 2026 📅
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 18 }}>
          <div style={whiteCardStyle}>
            <div style={{ fontSize: 14, fontWeight: 800 }}>Total followers ⓘ</div>
            <div style={{ fontSize: 24, fontWeight: 900, margin: '8px 0 4px' }}>512,480 ▲ 14%</div>
            <div style={{ fontSize: 12, color: '#6B7280' }}>GMV $11,420.00</div>
          </div>
          <div style={whiteCardStyle}>
            <div style={{ fontSize: 14, fontWeight: 800 }}>Customers ⓘ</div>
            <div style={{ fontSize: 24, fontWeight: 900, margin: '8px 0 4px' }}>1,247 ▲ 22%</div>
            <div style={{ fontSize: 12, color: '#6B7280' }}>GMV $14,820.00</div>
          </div>
        </div>

        {/* Banner: Followers see your products 3.5x more frequently */}
        <div
          style={{
            ...whiteCardStyle,
            background: 'linear-gradient(90deg, #FFFFFF 0%, #F0FDFA 100%)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>
              📈 Followers see your products 3.5x more frequently, with up to 6x conversion rate to purchase
            </div>
            <div style={{ fontSize: 12.5, color: '#6B7280', marginBottom: 12 }}>
              Increase exposure, conversion, and repurchase rate to drive sustained shop growth.
            </div>
            <button
              type="button"
              onClick={() => onNotify('✓ Sent follower-exclusive 15% Coupon to SPHERA-BAZAAR followers!')}
              style={topActionGrayBtn}
            >
              Learn more
            </button>
          </div>
          <div style={{ fontSize: 48 }}>🏪📈</div>
        </div>

        <div style={whiteCardStyle}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 14 }}>
            Follower performance
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 20 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ padding: 14, borderRadius: 10, border: '1px solid #99F6E4', background: '#F0FDFA' }}>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0D9488' }}>Followers GMV</div>
                <div style={{ fontSize: 18, fontWeight: 900, marginTop: 4 }}>$11,420.00</div>
                <div style={{ fontSize: 11, color: '#6B7280' }}>77.1% of total GMV</div>
              </div>
              <div style={{ padding: 14, borderRadius: 10, border: '1px solid #E5E7EB', background: '#F9FAFB' }}>
                <div style={{ fontSize: 12.5, fontWeight: 800 }}>Follower avg spending</div>
                <div style={{ fontSize: 18, fontWeight: 900, marginTop: 4 }}>$68.40</div>
                <div style={{ fontSize: 11, color: '#6B7280' }}>Non-follower: $41.20</div>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ padding: '10px 12px', borderRadius: '50%', background: '#E0F2FE', color: '#0369A1', fontWeight: 900, fontSize: 12 }}>
                  77.1%
                </span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                    Followers account for 77.1% of repeat customer GMV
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
      </div>
    );
  }

  // =========================================================================
  // 4. SHOP & PROMOTIONS -> SHOP DESIGN
  // =========================================================================
  if (activeSection === 'shop_design') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Storefront Look</h1>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#6B7280' }}>
              Customize your mobile &amp; desktop storefront layout and featured collections.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText('https://noctis.social/?view=market').catch(() => {});
                onNotify('✓ Copied SPHERA-BAZAAR Shop link to clipboard!');
              }}
              style={topActionGrayBtn}
            >
              ↗ Share
            </button>
            <button
              type="button"
              onClick={() => onNotify('🎨 Published custom SPHERA-BAZAAR mobile storefront theme!')}
              style={tealPrimaryBtn}
            >
              Design shop ▾
            </button>
          </div>
        </div>

        {showOfficialLinkBanner && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              background: '#E5E7EB',
              fontSize: 12.5,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 14,
            }}
          >
            <span>
              ⓘ Have an official account? Link it to unlock more VibeLoop Shop features.{' '}
              <button
                type="button"
                onClick={() => onNotify('✓ Linked @kasiedu Official Account to SPHERA-BAZAAR!')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0D9488',
                  fontWeight: 800,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                Link now
              </button>
            </span>
            <button
              type="button"
              onClick={() => setShowOfficialLinkBanner(false)}
              style={{ background: 'none', border: 'none', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
        )}

        <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid #E5E7EB', marginBottom: 18 }}>
          {[
            { id: 'design' as const, label: 'Shop design' },
            { id: 'collections' as const, label: 'Product collections' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setDesignTab(t.id)}
              style={{
                padding: '10px 2px',
                border: 'none',
                borderBottom: designTab === t.id ? '2.5px solid #0D9488' : '2.5px solid transparent',
                background: 'transparent',
                color: designTab === t.id ? '#111827' : '#6B7280',
                fontWeight: 800,
                fontSize: 13.5,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ ...whiteCardStyle, display: 'grid', gridTemplateColumns: '1fr 270px', gap: 28 }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.35, margin: '0 0 18px' }}>
              A strong brand identity <span style={{ color: '#0D9488' }}>builds trust and loyalty</span>. Share your story to leave a lasting impression and grow sales.
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                {
                  title: 'Auto-generate design',
                  desc: 'Create high-quality visuals and featured collections in seconds, tailored to your business.',
                  btn: 'Try now →',
                  primary: true,
                  theme: 'AI Cyber Teal Flagship',
                },
                {
                  title: 'Start from template',
                  desc: 'Browse ready-made templates or mix and match sections to customize your shop design.',
                  btn: 'Select template →',
                  primary: false,
                  theme: 'Creator Studio Pro Showcase',
                },
                {
                  title: 'Customize design',
                  desc: 'Create unique, branded designs with our easy drag-and-drop tool.',
                  btn: 'Customize →',
                  primary: false,
                  theme: 'SPHERA-BAZAAR Custom Grid',
                },
              ].map((opt) => (
                <div
                  key={opt.title}
                  style={{
                    padding: 16,
                    borderRadius: 10,
                    background: '#F9FAFB',
                    border: '1px solid #E5E7EB',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>{opt.title}</div>
                    <div style={{ fontSize: 12, color: '#6B7280', marginTop: 3 }}>{opt.desc}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShopThemeBanner(opt.theme);
                      onNotify(`✓ Applied "${opt.theme}" to SPHERA-BAZAAR mobile storefront!`);
                    }}
                    style={opt.primary ? tealPrimaryBtn : topActionGrayBtn}
                  >
                    {opt.btn}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile Phone Storefront Preview */}
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: 230,
                height: 390,
                margin: '0 auto',
                borderRadius: 28,
                border: '3px solid #E5E7EB',
                background: '#F9FAFB',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  padding: 14,
                  borderBottom: '1.5px solid #EF4444',
                  background: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      border: '1.5px solid #EF4444',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 14,
                    }}
                  >
                    🏪
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: 10.5, fontWeight: 900 }}>SPHERA-BAZAAR</div>
                    <div style={{ fontSize: 9, color: '#0D9488', fontWeight: 700 }}>
                      {shopThemeBanner}
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    padding: '3px 10px',
                    borderRadius: 999,
                    background: '#F43F5E',
                    color: '#FFFFFF',
                    fontSize: 10,
                    fontWeight: 800,
                  }}
                >
                  Follow
                </span>
              </div>
              <div style={{ padding: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {sellerListings.slice(0, 4).map((it) => (
                  <div
                    key={it.id}
                    style={{
                      background: '#FFFFFF',
                      borderRadius: 6,
                      padding: 5,
                      border: '1px solid #E5E7EB',
                      textAlign: 'left',
                    }}
                  >
                    <img
                      src={it.imageUrl}
                      alt={it.title}
                      style={{ width: '100%', height: 64, objectFit: 'cover', borderRadius: 4 }}
                    />
                    <div style={{ fontSize: 9, fontWeight: 700, marginTop: 3 }}>
                      {it.title.slice(0, 18)}…
                    </div>
                    <div style={{ fontSize: 9.5, fontWeight: 900, color: '#0D9488' }}>
                      ${Number(it.priceUsd).toFixed(0)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ fontSize: 11.5, color: '#6B7280', marginTop: 8 }}>
              Your current shop preview
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. SHOP & PROMOTIONS -> FREE SHIPPING
  // =========================================================================
  if (activeSection === 'free_shipping') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Free Delivery</h1>
          <button
            type="button"
            onClick={() => onSelectSection('warehouse_shipping')}
            style={topActionGrayBtn}
          >
            Warehouse Settings
          </button>
        </div>

        <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid #E5E7EB', marginBottom: 18 }}>
          {[
            { id: 'overview' as const, label: 'Overview' },
            { id: 'promotions' as const, label: 'Free Delivery Rules' },
            { id: 'fbv' as const, label: 'VL Express (VLEF)', dot: true },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFreeShipTab(t.id)}
              style={{
                padding: '10px 2px',
                border: 'none',
                borderBottom: freeShipTab === t.id ? '2.5px solid #0D9488' : '2.5px solid transparent',
                background: 'transparent',
                color: freeShipTab === t.id ? '#111827' : '#6B7280',
                fontWeight: 800,
                fontSize: 13.5,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {t.label}
              {t.dot && (
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#EF4444' }} />
              )}
            </button>
          ))}
        </div>

        {/* Recommended actions for sales growth + Teal Popover */}
        <div style={{ ...whiteCardStyle, marginBottom: 18, position: 'relative' }}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 14 }}>
            Recommended actions for sales growth
          </div>

          {showFreeShipPopover && (
            <div
              style={{
                position: 'absolute',
                top: 48,
                left: 20,
                width: 270,
                borderRadius: 10,
                background: '#0D9488',
                color: '#FFFFFF',
                padding: 16,
                zIndex: 30,
                boxShadow: '0 14px 32px rgba(13,148,136,0.35)',
              }}
            >
              <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 6 }}>
                Introducing the free shipping performance dashboard
              </div>
              <div style={{ fontSize: 11.5, color: '#CCFBF1', lineHeight: 1.45, marginBottom: 12 }}>
                Quickly see how your free shipping policy is driving sales and discover the benefits you have unlocked all in one place.
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowFreeShipPopover(false)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 6,
                    border: '1px solid #FFFFFF',
                    background: 'transparent',
                    color: '#FFFFFF',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Got it
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div style={{ padding: 16, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 6 }}>
                Lower your free shipping threshold
              </div>
              <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 12 }}>
                Shops offering a $15 free shipping threshold see up to 24% higher checkout completion.
              </div>
              <button
                type="button"
                onClick={() => {
                  setFreeShipThreshold(15);
                  onNotify('✓ Set shop-wide free shipping threshold to $15!');
                }}
                style={topActionGrayBtn}
              >
                Optimize threshold &gt;
              </button>
            </div>
            <div style={{ padding: 16, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 6 }}>
                Auto-combine orders for free shipping
              </div>
              <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 12 }}>
                Offer free shipping on orders placed by the same customer within a set time window after their first order.
              </div>
              <button
                type="button"
                onClick={() =>
                  onNotify('✓ Enabled Auto-Combine Orders for Free Shipping on SPHERA-BAZAAR!')
                }
                style={topActionGrayBtn}
              >
                Set now &gt;
              </button>
            </div>
          </div>
        </div>

        {/* Free shipping performance */}
        <div style={whiteCardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontSize: 16, fontWeight: 800 }}>Free shipping performance</span>
            <span style={{ fontSize: 11.5, color: '#9CA3AF' }}>Updated on November 27, 2026</span>
          </div>

          <div
            onClick={() =>
              onNotify('✨ Created storewide Free Shipping promotion across all SPHERA-BAZAAR SKUs!')
            }
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              border: '1px solid #C4B5FD',
              background: '#F5F3FF',
              color: '#5B21B6',
              fontSize: 12.5,
              fontWeight: 700,
              display: 'flex',
              justifyContent: 'space-between',
              cursor: 'pointer',
              marginBottom: 16,
            }}
          >
            <span>✦ Create free shipping promotions for more products to increase conversions</span>
            <span>→</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 18 }}>
            <div style={{ padding: 16, borderRadius: 10, border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#374151' }}>
                Shop-wide free shipping threshold
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, margin: '8px 0 4px' }}>
                ${freeShipThreshold}
              </div>
              <div style={{ fontSize: 11.5, color: '#9CA3AF' }}>
                Industry average: $25 | Shop AOV: $64.20 ⓘ
              </div>
            </div>
            <div style={{ padding: 16, borderRadius: 10, border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#374151' }}>
                Free shipping coverage ⓘ
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, margin: '8px 0 4px', color: '#0D9488' }}>
                100%
              </div>
              <div style={{ fontSize: 11.5, color: '#9CA3AF' }}>Industry average: 82%</div>
            </div>
          </div>

          <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 10 }}>
            Benefits for your free shipping products
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div style={{ padding: 14, borderRadius: 10, border: '1px solid #E5E7EB', display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 24 }}>📈</span>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>
                  Increased exposure ⓘ{' '}
                  <span style={{ padding: '2px 6px', borderRadius: 4, background: '#DCFCE7', color: '#15803D', fontSize: 11 }}>
                    🔓 Unlocked
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#6B7280', marginTop: 3 }}>
                  Enhance product visibility on Shop tab and in shoppable videos
                </div>
              </div>
            </div>
            <div style={{ padding: 14, borderRadius: 10, border: '1px solid #E5E7EB', display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 24 }}>📣</span>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>
                  Marketing opportunities ⓘ{' '}
                  <span style={{ padding: '2px 6px', borderRadius: 4, background: '#DCFCE7', color: '#15803D', fontSize: 11 }}>
                    🔓 Unlocked
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#6B7280', marginTop: 3 }}>
                  Gain access to campaigns and platform promotions featuring free shipping
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 6. SHOP & PROMOTIONS -> GROWTH & BENEFITS
  // =========================================================================
  if (activeSection === 'growth_benefits') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Seller Rewards</h1>
          <button
            type="button"
            onClick={() => onNotify('🏆 SPHERA-BAZAAR Rewards Wallet: $250 Ad & Voucher Credits ready!')}
            style={topActionGrayBtn}
          >
            My rewards
          </button>
        </div>

        <div style={{ ...whiteCardStyle, marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 10 }}>
              💡 Unlock your business growth with custom guides and recommended missions
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#4B5563' }}>
              <div>🎯 Tailored guidance to support your success</div>
              <div>📈 Rewards to help increase your sales and traffic</div>
              <div>
                🚀 Weekly, <span style={{ color: '#2563EB', fontWeight: 700 }}>20% of sellers see a 5% GMV increase</span> through missions
              </div>
            </div>
          </div>
          <img
            src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=320&q=80"
            alt="Growth missions"
            style={{ width: 220, height: 140, borderRadius: 12, objectFit: 'cover' }}
          />
        </div>

        <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>Recommended actions</div>
          <div style={{ fontSize: 12.5, color: '#6B7280', marginBottom: 14 }}>
            Focus on these must-do actions and proven best practices to improve your business performance.
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              {
                id: 'task-1',
                tag: '📈 Gain more loyal customers | Expires on 01/26/2027',
                title: 'Connect your shop to a VibeLoop account',
              },
              {
                id: 'task-2',
                tag: 'Expires on 01/26/2027',
                title: 'Completing the creation of the warehousing receipt entitles you to the benefits of FBV',
              },
            ].map((task) => {
              const done = Boolean(joinedTasks[task.id]);
              return (
                <div
                  key={task.id}
                  style={{
                    padding: 16,
                    borderRadius: 10,
                    background: '#F9FAFB',
                    border: '1px solid #E5E7EB',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11.5, color: '#6B7280', marginBottom: 6 }}>{task.tag}</div>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>{task.title}</div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, color: '#6B7280', fontWeight: 700 }}>
                      {done ? '1/1 Completed ✓' : '0/1'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setJoinedTasks((prev) => ({ ...prev, [task.id]: true }));
                        onNotify(`✓ Completed mission: "${task.title}"!`);
                      }}
                      style={tealPrimaryBtn}
                    >
                      {done ? '✓ Joined' : 'Join task'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={whiteCardStyle}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>All missions</div>
          <div style={{ fontSize: 12.5, color: '#6B7280' }}>
            Discover weekly tailored guidance and tasks to help you achieve business success.
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. MARKETING OVERVIEW, CAMPAIGNS & SMART PROMOTION
  // =========================================================================
  if (
    activeSection === 'marketing' ||
    activeSection === 'campaigns' ||
    activeSection === 'smart_promotion'
  ) {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 800 }}>Ads &amp; Growth</h1>
        <p style={{ margin: '0 0 16px', fontSize: 13, color: '#6B7280' }}>
          Boost your products across the VibeLoop video feed, live broadcasts, and search results
        </p>

        {/* Hero Banner: Scale your store with VibeLoop Ads & Growth */}
        <div
          style={{
            ...whiteCardStyle,
            background: 'linear-gradient(90deg, #E0F2FE 0%, #CCFBF1 100%)',
            border: '1px solid #99F6E4',
            padding: '26px 28px',
            marginBottom: 18,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 6 }}>
            Scale your store with VibeLoop Ads &amp; Growth
          </div>
          <div style={{ fontSize: 13, color: '#374151', marginBottom: 16 }}>
            Promote your products directly inside 9:16 videos, LIVE broadcasts, and VL Market search
          </div>

          <div style={{ display: 'inline-flex', gap: 22, padding: '10px 18px', borderRadius: 10, background: '#FFFFFF', marginBottom: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: 11, color: '#6B7280' }}>🔥 Always-on feed traffic</div>
              <div style={{ fontSize: 13, fontWeight: 800 }}>Video &amp; Feed Ads</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#6B7280' }}>🛍️ Peak shopping events</div>
              <div style={{ fontSize: 13, fontWeight: 800 }}>Flash Events</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#6B7280' }}>🚀 Automated AI bidding</div>
              <div style={{ fontSize: 13, fontWeight: 800 }}>Auto-Boost</div>
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => onSelectSection('shop_ads')}
              style={tealPrimaryBtn}
            >
              Learn more ↓
            </button>
          </div>
        </div>

        {/* Explore marketing solutions */}
        <div style={whiteCardStyle}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>
            Explore marketing solutions
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {[
              {
                title: 'Product GMV Max',
                desc: 'Increase product sales with images and videos that attract more customers',
                badge: '▶️ VIDEO + PRODUCT CARD ADS',
                action: () => onSelectSection('shop_ads'),
              },
              {
                title: 'LIVE GMV Max',
                desc: 'Maximize your GMV opportunity during LIVE streams',
                badge: '🔴 LIVE STREAM BOOST',
                action: () => onSelectSection('live_selling'),
              },
              {
                title: 'Smart Promotion',
                desc: 'All-in-one marketing solution. Unlock guaranteed discounts, campaign eligibility, and enhanced visibility to maximize your GMV potential.',
                badge: '🏷️ % AUTO-DISCOUNT ENGINE',
                action: () =>
                  onNotify('✓ Enrolled SPHERA-BAZAAR in Smart Promotion Black Friday Campaign!'),
              },
            ].map((sol) => (
              <div
                key={sol.title}
                onClick={sol.action}
                style={{
                  padding: 18,
                  borderRadius: 12,
                  border: '1px solid #E5E7EB',
                  background: '#F9FAFB',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: 210,
                }}
              >
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 6 }}>{sol.title}</div>
                  <div style={{ fontSize: 12.5, color: '#6B7280', lineHeight: 1.45 }}>
                    {sol.desc}
                  </div>
                </div>
                <div
                  style={{
                    marginTop: 18,
                    padding: '18px 12px',
                    borderRadius: 10,
                    background: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    textAlign: 'center',
                    fontWeight: 800,
                    fontSize: 12,
                    color: '#0D9488',
                  }}
                >
                  {sol.badge}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 8. MARKETING -> SHOP ADS (Matches Screenshot 2 "Activate shop" + Live Ad Console)
  // =========================================================================
  if (activeSection === 'shop_ads') {
    return (
      <div style={{ maxWidth: 980, margin: '0 auto' }}>
        {!shopAdsActivated ? (
          <div
            style={{
              minHeight: '60vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: 84,
                height: 84,
                borderRadius: 24,
                background: 'linear-gradient(135deg, #5EEAD4, #FDA4AF)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 38,
                marginBottom: 16,
              }}
            >
              📣
            </div>
            <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>
              Activate your shop to begin placing ads
            </div>
            <div style={{ fontSize: 12.5, color: '#6B7280', marginBottom: 16 }}>
              Enable Product GMV Max and LIVE GMV Max ad placements for SPHERA-BAZAAR.
            </div>
            <button
              type="button"
              onClick={() => {
                setShopAdsActivated(true);
                onNotify('✓ Activated SPHERA-BAZAAR Shop Ads & GMV Max Console!');
              }}
              style={tealPrimaryBtn}
            >
              Activate shop
            </button>
          </div>
        ) : (
          <div style={whiteCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                  SPHERA-BAZAAR Shop Ads &amp; GMV Max Campaigns (Active)
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#6B7280' }}>
                  Your products are actively promoted in the VibeLoop For You feed and VL Market search results.
                </p>
              </div>
              <span style={{ padding: '5px 12px', borderRadius: 999, background: '#DCFCE7', color: '#15803D', fontSize: 12, fontWeight: 800 }}>
                ● Target ROAS: 4.2x
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 9. ANALYTICS -> SHOP ANALYTICS OVERVIEW
  // =========================================================================
  if (activeSection === 'analytics') {
    return (
      <div style={{ maxWidth: 1040, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 14px', fontSize: 24, fontWeight: 800 }}>Store Insights</h1>

        {/* Notifications rating bar */}
        <div
          style={{
            ...whiteCardStyle,
            padding: '12px 18px',
            marginBottom: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 13 }}>
            <span>📢 <strong>Notifications</strong></span>
            <span>1. How was your experience with Analytics?</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => {
                    setAnalyticsRating(star);
                    onNotify(`★ Thank you for rating VibeLoop Shop Analytics ${star}/5 stars!`);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 16,
                    color: star <= analyticsRating ? '#F59E0B' : '#D1D5DB',
                  }}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* AI Report Prompt Bar */}
        <div
          style={{
            ...whiteCardStyle,
            padding: '10px 16px',
            marginBottom: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 13, color: '#4B5563' }}>
            ✦ Build a shop performance report for the last 7 days
          </span>
          <button
            type="button"
            onClick={() => onSelectSection('noctis_reports')}
            style={topActionGrayBtn}
          >
            ↑ Generate a report (Noctis Reports)
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 290px', gap: 16, marginBottom: 18 }}>
          <div style={whiteCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 800 }}>Key metrics</div>
                <div style={{ fontSize: 11.5, color: '#9CA3AF' }}>Updated on: Nov 27, 2026 6:38 PM</div>
              </div>
              <span style={{ fontSize: 11.5, color: '#6B7280' }}>
                Nov 26, 2026 - Nov 27, 2026 | Compare Nov 25, 2026
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 16 }}>
              {[
                { label: 'GMV', val: '$14,820.00', checked: true },
                { label: 'Orders', val: '218', checked: true },
                { label: 'Customers', val: '194', checked: false },
                { label: 'Items sold', val: '264', checked: false },
              ].map((m) => (
                <div
                  key={m.label}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    background: m.checked ? '#F0FDFA' : '#F9FAFB',
                    border: m.checked ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800 }}>
                    <span>{m.label}</span>
                    {m.checked && <span style={{ color: '#0D9488' }}>☑</span>}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 900, marginTop: 6 }}>{m.val}</div>
                </div>
              ))}
            </div>

            <div style={{ fontSize: 11, color: '#6B7280', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #E5E7EB', paddingTop: 10 }}>
              <span>00:00:00</span>
              <span>06:00:00</span>
              <span>12:00:00</span>
              <span>18:00:00</span>
              <span>21:00:00</span>
            </div>
          </div>

          <div style={whiteCardStyle}>
            <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>🏆 GMV rankings ⓘ</div>
            <div style={{ fontSize: 11.5, color: '#6B7280', marginBottom: 14 }}>
              Top GMV shops in your category
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: '#0D9488' }}>
                <span>#1 SPHERA-BAZAAR</span>
                <span>$14,820</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>#2 Studio Nora Gear</span>
                <span>$11,240</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>#3 ConnectLn Media Lab</span>
                <span>$9,850</span>
              </div>
            </div>
          </div>
        </div>

        {/* GMV breakdown */}
        <div style={whiteCardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>GMV breakdown</div>
              <div style={{ fontSize: 11.5, color: '#6B7280' }}>
                Data is based on the last content type users interacted with before placing an order.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[
                { id: 'channel' as const, label: 'By channel' },
                { id: 'content' as const, label: 'By content type' },
                { id: 'source' as const, label: 'By order source' },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setGmvBreakdownTab(b.id)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 6,
                    border: gmvBreakdownTab === b.id ? '1.5px solid #0D9488' : '1px solid #D1D5DB',
                    background: gmvBreakdownTab === b.id ? '#F0FDFA' : '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            <div style={{ padding: 12, borderRadius: 8, background: '#F9FAFB' }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0D9488' }}>● Creator content (54%)</div>
              <div style={{ fontSize: 16, fontWeight: 900, marginTop: 4 }}>$8,002.80</div>
            </div>
            <div style={{ padding: 12, borderRadius: 8, background: '#F9FAFB' }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#3B82F6' }}>● Creator LIVE (28%)</div>
              <div style={{ fontSize: 16, fontWeight: 900, marginTop: 4 }}>$4,149.60</div>
            </div>
            <div style={{ padding: 12, borderRadius: 8, background: '#F9FAFB' }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#F59E0B' }}>● Shop Tab &amp; Search (18%)</div>
              <div style={{ fontSize: 16, fontWeight: 900, marginTop: 4 }}>$2,667.60</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 10. ANALYTICS -> PRODUCT ANALYTICS
  // =========================================================================
  if (activeSection === 'product_analytics') {
    return (
      <div style={{ maxWidth: 1040, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Product Stats</h1>
          <span style={{ fontSize: 12, color: '#6B7280' }}>
            (GMT-08:00) Last 7 days: Nov 21, 2026 – Nov 27, 2026 📅
          </span>
        </div>

        <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid #E5E7EB', marginBottom: 16 }}>
          {[
            { id: 'list' as const, label: 'Product list' },
            { id: 'traffic' as const, label: 'Product traffic' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setProdAnalyticsTab(t.id)}
              style={{
                padding: '10px 2px',
                border: 'none',
                borderBottom: prodAnalyticsTab === t.id ? '2.5px solid #0D9488' : '2.5px solid transparent',
                background: 'transparent',
                fontWeight: 800,
                fontSize: 13.5,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={whiteCardStyle}>
          <div style={{ display: 'flex', gap: 18, marginBottom: 12 }}>
            {(['product', 'sku'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setProdAnalyticsGroup(g)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: prodAnalyticsGroup === g ? '2px solid #0D9488' : 'none',
                  color: prodAnalyticsGroup === g ? '#0D9488' : '#6B7280',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                  paddingBottom: 4,
                }}
              >
                {g === 'product' ? 'By product' : 'By SKU'}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {[
                { id: 'all' as const, label: 'All' },
                { id: 'live' as const, label: 'Seller LIVE' },
                { id: 'video' as const, label: 'Seller video' },
                { id: 'card' as const, label: 'Seller product card' },
                { id: 'affiliate' as const, label: 'Affiliate' },
              ].map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setProdAnalyticsChannel(ch.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 6,
                    border: prodAnalyticsChannel === ch.id ? '1.5px solid #0D9488' : '1px solid #D1D5DB',
                    background: prodAnalyticsChannel === ch.id ? '#F0FDFA' : '#FFFFFF',
                    color: prodAnalyticsChannel === ch.id ? '#0D9488' : '#374151',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {ch.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNotify('⬇ Exported Product Analytics CSV!')}
              style={topActionGrayBtn}
            >
              ⬇ Export
            </button>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#6B7280', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>Product</th>
                <th style={{ padding: '10px 12px' }}>GMV ↕</th>
                <th style={{ padding: '10px 12px' }}>Seller LIVE-attributed GMV ↕</th>
                <th style={{ padding: '10px 12px' }}>Seller video-attributed GMV ↕</th>
                <th style={{ padding: '10px 12px' }}>Creator-attributed GMV ↕</th>
                <th style={{ padding: '10px 12px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {sellerListings.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                  <td style={{ padding: '12px', fontWeight: 700 }}>{item.title}</td>
                  <td style={{ padding: '12px', fontWeight: 800, color: '#0D9488' }}>
                    ${(Number(item.priceUsd) * 12).toFixed(2)}
                  </td>
                  <td style={{ padding: '12px' }}>${(Number(item.priceUsd) * 4).toFixed(2)}</td>
                  <td style={{ padding: '12px' }}>${(Number(item.priceUsd) * 5).toFixed(2)}</td>
                  <td style={{ padding: '12px' }}>${(Number(item.priceUsd) * 3).toFixed(2)}</td>
                  <td style={{ padding: '12px' }}>
                    <Link href="/?view=market" style={{ color: '#0D9488', fontWeight: 800, textDecoration: 'none' }}>
                      Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 11. ANALYTICS -> CHANNEL ANALYTICS
  // =========================================================================
  if (activeSection === 'channel_analytics') {
    return (
      <div style={{ maxWidth: 1040, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Channel Stats</h1>
          <span style={{ fontSize: 12, color: '#6B7280' }}>
            (GMT-08:00) Last 7 days: Nov 21, 2026 – Nov 27, 2026 📅
          </span>
        </div>

        <div style={{ display: 'flex', gap: 22, borderBottom: '1px solid #E5E7EB', marginBottom: 16 }}>
          {[
            { id: 'live' as const, label: 'LIVE' },
            { id: 'video' as const, label: 'Video' },
            { id: 'shop_tab' as const, label: 'Shop tab' },
            { id: 'search' as const, label: 'Search' },
            { id: 'subscription' as const, label: 'Subscription' },
            { id: 'affiliate' as const, label: 'Affiliate' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setChanAnalyticsTab(t.id)}
              style={{
                padding: '10px 2px',
                border: 'none',
                borderBottom: chanAnalyticsTab === t.id ? '2.5px solid #0D9488' : '2.5px solid transparent',
                background: 'transparent',
                fontWeight: 800,
                fontSize: 13.5,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ ...whiteCardStyle, marginBottom: 16 }}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 14 }}>
            Key metrics ({chanAnalyticsTab.toUpperCase()}) ⓘ
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
            {[
              { label: 'LIVE-attributed GMV', val: '$4,149.60' },
              { label: 'LIVE-attributed SKU orders', val: '68' },
              { label: 'LIVE-attributed items sold', val: '82' },
              { label: 'CTOR (SKU order)', val: '7.4%' },
              { label: 'LIVE CTR', val: '14.2%' },
              { label: 'Views', val: '38,420' },
            ].map((m) => (
              <div key={m.label} style={{ padding: 12, borderRadius: 8, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
                <div style={{ fontSize: 12, color: '#4B5563', fontWeight: 700 }}>{m.label}</div>
                <div style={{ fontSize: 20, fontWeight: 900, marginTop: 4 }}>{m.val}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div style={whiteCardStyle}>
            <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 10 }}>
              Top LIVE traffic videos ⓘ
            </div>
            <div style={{ fontSize: 12.5, color: '#4B5563' }}>
              1. @kasiedu · Executive Broadcast &amp; Studio Gear Demo ($2,480 GMV)
            </div>
          </div>
          <div style={whiteCardStyle}>
            <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 10 }}>
              Top customers ⓘ
            </div>
            <div style={{ fontSize: 12.5, color: '#4B5563' }}>
              Linked accounts (All): @studio_nora, @chef_kenji, @maya_cinematics
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 12. ANALYTICS -> MARKETING ANALYTICS & SERVICE ANALYTICS
  // =========================================================================
  if (activeSection === 'marketing_analytics' || activeSection === 'service_analytics') {
    return (
      <div style={{ maxWidth: 1040, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 14px', fontSize: 24, fontWeight: 800 }}>
          {activeSection === 'service_analytics' ? 'Service Quality' : 'Ad Performance'}
        </h1>

        <div style={{ display: 'flex', gap: 22, borderBottom: '1px solid #E5E7EB', marginBottom: 16 }}>
          {[
            { id: 'offsite' as const, label: 'Off-site performance' },
            { id: 'promo_tools' as const, label: 'Promotion tools' },
            { id: 'campaigns' as const, label: 'Campaigns' },
            { id: 'customers' as const, label: 'Customers' },
            { id: 'rankings' as const, label: 'Rankings' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMktAnalyticsTab(t.id)}
              style={{
                padding: '10px 2px',
                border: 'none',
                borderBottom: mktAnalyticsTab === t.id ? '2.5px solid #0D9488' : '2.5px solid transparent',
                background: 'transparent',
                fontWeight: 800,
                fontSize: 13.5,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: '#0D9488', marginBottom: 6 }}>
            Welcome to off-site &amp; omnichannel performance
          </div>
          <div style={{ fontSize: 20, fontWeight: 900, marginBottom: 10 }}>
            Accurately assess VibeLoop Shop&apos;s contribution to your off-site business performance!
          </div>
          <p style={{ fontSize: 13, color: '#4B5563', lineHeight: 1.55, marginBottom: 14 }}>
            Track GMV from both VibeLoop Shop and VibeLoop-driven traffic to your external DTC, Bazaar Standalone, and ConnectLn sites in one place.
          </p>
          <button
            type="button"
            onClick={() =>
              onNotify('✓ Connected VibeLoop Events Manager Pixel to SPHERA-BAZAAR!')
            }
            style={tealPrimaryBtn}
          >
            Go to VibeLoop Events Manager
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 13. ANALYTICS -> NOCTIS REPORTS (Requested name for AI Report screenshot!)
  // =========================================================================
  if (activeSection === 'noctis_reports') {
    const filteredReports = noctisReports.filter(
      (r) => !noctisSearch.trim() || r.name.toLowerCase().includes(noctisSearch.toLowerCase())
    );

    const handleCreateNoctisReport = (customName?: string) => {
      const title =
        (customName || noctisPrompt).trim() ||
        `Noctis Custom Shop Performance Report (${new Date().toLocaleDateString()})`;
      const newRep = {
        id: `nr-${Date.now()}`,
        name: title,
        updated: 'Just now',
        created: new Date().toISOString().slice(0, 10),
        createdBy: 'Noctis Reports AI · SPHERA-BAZAAR',
      };
      setNoctisReports((prev) => [newRep, ...prev]);
      setNoctisPrompt('');
      onNotify(`✦ Generated Noctis Report: "${title}"!`);
    };

    return (
      <div style={{ maxWidth: 1040, margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Noctis Reports</h1>
          <button
            type="button"
            onClick={() => handleCreateNoctisReport()}
            style={tealPrimaryBtn}
          >
            Create new report
          </button>
        </div>

        {/* AI Prompt Bar: Build a shop performance report for the last 7 days */}
        <div
          style={{
            ...whiteCardStyle,
            padding: '10px 14px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span style={{ fontSize: 16, color: '#7466F5' }}>✦</span>
          <input
            value={noctisPrompt}
            onChange={(e) => setNoctisPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreateNoctisReport();
            }}
            placeholder="Build a shop performance report for the last 7 days"
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: 13,
              color: '#111827',
            }}
          />
          <button
            type="button"
            onClick={() => handleCreateNoctisReport()}
            style={topActionGrayBtn}
          >
            ↑ Generate a report
          </button>
        </div>

        {/* Search & Created By Filter */}
        <div
          style={{
            ...whiteCardStyle,
            padding: '12px 16px',
            marginBottom: 16,
            display: 'grid',
            gridTemplateColumns: '1.5fr 1fr',
            gap: 12,
          }}
        >
          <input
            value={noctisSearch}
            onChange={(e) => setNoctisSearch(e.target.value)}
            placeholder="🔍 Search report"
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
            }}
          >
            <option>Created by  All</option>
            <option>Created by  Noctis Reports AI</option>
            <option>Created by  SPHERA-BAZAAR Seller</option>
          </select>
        </div>

        {/* Noctis Reports Table */}
        <div style={whiteCardStyle}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr
                style={{
                  background: '#F9FAFB',
                  borderBottom: '1px solid #E5E7EB',
                  color: '#374151',
                  textAlign: 'left',
                }}
              >
                <th style={{ padding: '12px' }}>Report name</th>
                <th style={{ padding: '12px' }}>Last updated</th>
                <th style={{ padding: '12px' }}>Created on</th>
                <th style={{ padding: '12px' }}>Created by</th>
                <th style={{ padding: '12px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredReports.map((rep) => (
                <tr key={rep.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                  <td style={{ padding: '14px 12px', fontWeight: 700, color: '#111827' }}>
                    {rep.name}
                  </td>
                  <td style={{ padding: '14px 12px', color: '#6B7280' }}>{rep.updated}</td>
                  <td style={{ padding: '14px 12px', color: '#6B7280' }}>{rep.created}</td>
                  <td style={{ padding: '14px 12px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          background: '#0A0B0E',
                          color: '#21C9B7',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 10,
                          fontWeight: 900,
                        }}
                      >
                        V
                      </span>
                      {rep.createdBy}
                    </span>
                  </td>
                  <td style={{ padding: '14px 12px' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => setViewingReport(rep)}
                        style={topActionGrayBtn}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const csv = `Report Name,Storefront,GMV,Orders,Generated By\n"${rep.name}","SPHERA-BAZAAR","$14,820.00",218,"Noctis Reports"`;
                          const blob = new Blob([csv], { type: 'text/csv' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${rep.name.replace(/[^a-z0-9]+/gi, '-')}.csv`;
                          a.click();
                          onNotify(`⬇ Downloaded "${rep.name}" CSV!`);
                        }}
                        style={topActionGrayBtn}
                        title="Download CSV"
                      >
                        ⋯
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 8,
              marginTop: 14,
              fontSize: 12,
              color: '#6B7280',
            }}
          >
            <span>&lt;</span>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                background: '#F3F4F6',
                color: '#111827',
                fontWeight: 800,
              }}
            >
              1
            </span>
            <span>&gt;</span>
            <span style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #E5E7EB' }}>
              10/Page ▾
            </span>
          </div>
        </div>

        {viewingReport && (
          <div
            onClick={() => setViewingReport(null)}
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
              style={{ ...whiteCardStyle, maxWidth: 540, width: '100%' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                  ✦ Noctis Report: {viewingReport.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setViewingReport(null)}
                  style={topActionGrayBtn}
                >
                  ✕
                </button>
              </div>
              <div style={{ fontSize: 12.5, color: '#4B5563', lineHeight: 1.6, marginBottom: 14 }}>
                <div>• <strong>Storefront:</strong> SPHERA-BAZAAR (U.S. Warehouse · 3 OAK RUN RD, Laurel MD 20724)</div>
                <div>• <strong>Total Period GMV:</strong> $14,820.00 (+34.2% vs prior period)</div>
                <div>• <strong>Total Completed Orders:</strong> 218 orders (99.4% On-Time Delivery Rate)</div>
                <div>• <strong>Top Traffic Channel:</strong> 9:16 Shoppable Videos + LIVE TV Studio Broadcasts</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setViewingReport(null)}
                  style={tealPrimaryBtn}
                >
                  Close Report
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 14. ACCOUNT HEALTH -> ACCOUNT HEALTH RATING
  // =========================================================================
  if (activeSection === 'account_health') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 14px', fontSize: 24, fontWeight: 800 }}>
          Store Trust Score
        </h1>

        <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid #E5E7EB', marginBottom: 18 }}>
          {[
            { id: 'overview' as const, label: 'Overview' },
            { id: 'violations' as const, label: 'Violation records' },
            { id: 'warnings' as const, label: 'Warning records' },
            { id: 'learning' as const, label: 'Learning center' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setAhrSubTab(t.id)}
              style={{
                padding: '10px 2px',
                border: 'none',
                borderBottom: ahrSubTab === t.id ? '2.5px solid #0D9488' : '2.5px solid transparent',
                background: 'transparent',
                fontWeight: 800,
                fontSize: 13.5,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Healthy 200 Meter Card */}
        <div
          style={{
            ...whiteCardStyle,
            background: 'linear-gradient(180deg, #ECFDF5 0%, #FFFFFF 60%)',
            marginBottom: 18,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#065F46' }}>
                Healthy &gt; <span style={{ color: '#EF4444', fontSize: 14 }}>●</span>
              </div>
              <div style={{ fontSize: 12.5, color: '#374151', marginTop: 2 }}>
                Your account is healthy. Keep up the good work!
              </div>
            </div>
            <span style={{ fontSize: 12.5, color: '#4B5563', fontWeight: 700 }}>
              Milestone records &gt;
            </span>
          </div>

          {/* 0 to 1000 Progress Bar with 200 Marker */}
          <div style={{ marginTop: 22, marginBottom: 18 }}>
            <div style={{ position: 'relative', height: 8, borderRadius: 999, background: '#E5E7EB' }}>
              <div
                style={{
                  width: '28%',
                  height: '100%',
                  borderRadius: 999,
                  background: '#16A34A',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: '26%',
                  top: -22,
                  fontSize: 12,
                  fontWeight: 900,
                }}
              >
                200 ▼
              </div>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11,
                color: '#6B7280',
                marginTop: 6,
              }}
            >
              <span>0</span>
              <span>50</span>
              <span>100</span>
              <span>150</span>
              <span>200 (Default)</span>
              <span style={{ marginLeft: 'auto' }}>1000</span>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 6 }}>Action needed</div>
              <div style={{ fontSize: 12, color: '#4B5563' }}>Available quizzes ⓘ</div>
              <div style={{ fontSize: 20, fontWeight: 900, margin: '4px 0' }}>0</div>
              <div style={{ fontSize: 11.5, color: '#6B7280' }}>
                Pass quizzes to increase your account health rating
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNotify('✓ All Seller Policy Quizzes completed — 0 violations!')}
              style={topActionGrayBtn}
            >
              View
            </button>
          </div>
        </div>

        {/* Metric performance */}
        <div style={whiteCardStyle}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 14 }}>Metric performance</div>
          <div style={{ padding: 16, borderRadius: 10, border: '1px solid #E5E7EB' }}>
            <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 14 }}>
              Order fulfillment violations
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
              <div style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>Seller-fault cancellation rate ⓘ</div>
                <div style={{ fontSize: 18, fontWeight: 900, margin: '4px 0' }}>0%</div>
                <div style={{ fontSize: 11.5, color: '#6B7280' }}>Target &lt; 2.5%</div>
              </div>
              <div style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>Late-dispatch rate ⓘ</div>
                <div style={{ fontSize: 18, fontWeight: 900, margin: '4px 0' }}>0.2%</div>
                <div style={{ fontSize: 11.5, color: '#6B7280' }}>Target &lt; 4%</div>
              </div>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>Valid tracking rate ⓘ</div>
                <div style={{ fontSize: 18, fontWeight: 900, margin: '4px 0', color: '#0D9488' }}>100%</div>
                <div style={{ fontSize: 11.5, color: '#6B7280' }}>Target ≥ 95%</div>
              </div>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>On-time Delivery Rate ⓘ</div>
                <div style={{ fontSize: 18, fontWeight: 900, margin: '4px 0', color: '#0D9488' }}>99.4%</div>
                <div style={{ fontSize: 11.5, color: '#6B7280' }}>Target ≥ 90%</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 15. ACCOUNT HEALTH -> CREATOR HEALTH RATING
  // =========================================================================
  if (activeSection === 'creator_health_rating') {
    return (
      <div style={{ maxWidth: 980, margin: '0 auto' }}>
        {!creatorEcommerceLinked ? (
          <div
            style={{
              minHeight: '62vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: 84,
                height: 84,
                borderRadius: 22,
                background: 'linear-gradient(135deg, #FDA4AF, #21C9B7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 38,
                fontWeight: 900,
                color: '#0A0B0E',
                marginBottom: 16,
              }}
            >
              V
            </div>
            <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>
              No linked VibeLoop accounts with e-commerce permission
            </div>
            <p style={{ maxWidth: 420, fontSize: 12.5, color: '#6B7280', lineHeight: 1.5, marginBottom: 16 }}>
              You haven&apos;t linked with any VibeLoop creator accounts with e-commerce permission yet. Click below to link @kasiedu &amp; @sphera_bazaar.
            </p>
            <button
              type="button"
              onClick={() => {
                setCreatorEcommerceLinked(true);
                onNotify('✓ Linked @kasiedu with Full E-Commerce Creator Health Rating (200/200)!');
              }}
              style={tealPrimaryBtn}
            >
              Learn more &amp; Link Creator Account
            </button>
          </div>
        ) : (
          <div style={whiteCardStyle}>
            <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800 }}>
              Creator Health Rating — @kasiedu (SPHERA-BAZAAR Official)
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#0D9488', fontWeight: 700 }}>
              ✓ Healthy (200 / 200 Points) · E-Commerce LIVE &amp; Short-Video Tagging Enabled
            </p>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 16. ACCOUNT HEALTH -> SHOP PERFORMANCE SCORE (SPS)
  // =========================================================================
  if (activeSection === 'shop_performance_score') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 800 }}>
          Store Rating
        </h1>
        <p style={{ margin: '0 0 16px', fontSize: 12.5, color: '#6B7280' }}>
          Shops with higher scores will be eligible for more traffic and benefits.
        </p>

        <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
          <span
            style={{
              padding: '3px 8px',
              borderRadius: 4,
              background: '#F3F4F6',
              color: '#374151',
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            🕒 Rating milestone tracker
          </span>
          <div style={{ fontSize: 20, fontWeight: 900, margin: '10px 0 8px' }}>
            Complete 30 orders in 90 days to unlock your{' '}
            <span style={{ color: '#0D9488' }}>score &amp; benefits</span>
          </div>
          <div style={{ fontSize: 13, color: '#374151', marginBottom: 10 }}>
            <strong style={{ color: '#0D9488', fontSize: 18 }}>30</strong>/30 Valid delivered orders{' '}
            <span style={{ color: '#6B7280', fontSize: 12 }}>Excluding 0 exception orders ▾</span>
          </div>
          <div style={{ height: 6, borderRadius: 999, background: '#E5E7EB', marginBottom: 18, overflow: 'hidden' }}>
            <div style={{ width: '100%', height: '100%', background: '#0D9488' }} />
          </div>

          <div style={{ padding: 16, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
              <span style={{ fontSize: 13.5, fontWeight: 800 }}>Up to 9 benefits</span>
              <span style={{ fontSize: 12, color: '#0D9488', fontWeight: 700 }}>View all benefits</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, textAlign: 'center' }}>
              {[
                { icon: '📈', title: 'Ad performance', sub: 'Unlock at 2.5' },
                { icon: '⚡', title: 'Flash Deal', sub: 'Unlock at 2.5' },
                { icon: '🏷️', title: 'Sales Accelerator', sub: 'Unlock at 3.5' },
                { icon: '🎉', title: 'Campaign', sub: 'Unlock at 3.5' },
              ].map((b) => (
                <div key={b.title} style={{ padding: 12, background: '#FFFFFF', borderRadius: 8, border: '1px solid #E5E7EB' }}>
                  <div style={{ fontSize: 22, marginBottom: 6 }}>{b.icon}</div>
                  <div style={{ fontSize: 12.5, fontWeight: 800 }}>{b.title}</div>
                  <div style={{ fontSize: 11, color: '#0D9488', fontWeight: 700, marginTop: 2 }}>
                    ✓ {b.sub}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={whiteCardStyle}>
          <div style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto' }}>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>What is SPS?</div>
            <p style={{ fontSize: 12.5, color: '#6B7280', lineHeight: 1.5 }}>
              Shop Performance Score (SPS) is a dynamic scoring system (0–5) that is focused on helping you grow your business. SPS is based on your performance metrics related to product satisfaction, fulfillment and logistics, and customer service.
            </p>
            <div style={{ fontSize: 34, fontWeight: 900, color: '#0D9488', marginTop: 10 }}>
              4.9 / 5.0 ★
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 17. ACCOUNT HEALTH -> TOP RATED SELLER PROGRAM (With Major Updates Modal)
  // =========================================================================
  if (activeSection === 'top_rated_seller') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto', position: 'relative' }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 800 }}>
          Verified Badge Program
        </h1>
        <p style={{ margin: '0 0 16px', fontSize: 12.5, color: '#6B7280' }}>
          Sellers are recognized for stellar performance on criteria like their rating history and order volumes. Qualified sellers earn a Top Rated Seller badge for outstanding quality, reliability and customer satisfaction.
        </p>

        <div
          style={{
            ...whiteCardStyle,
            marginBottom: 18,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <div>
            <div style={{ fontSize: 12.5, color: '#6B7280' }}>Top Rated Seller status</div>
            <div style={{ fontSize: 24, fontWeight: 900, margin: '6px 0' }}>
              Qualified · Top Rated Seller ★
            </div>
            <div style={{ fontSize: 12.5, color: '#374151' }}>
              🚀 SPHERA-BAZAAR meets the criteria for Top Rated Seller badge display.
            </div>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: '#F9FAFB',
              border: '1px solid #E5E7EB',
              minWidth: 260,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: '#0A0B0E',
                    color: '#21C9B7',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 900,
                    fontSize: 13,
                  }}
                >
                  V
                </span>
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 800 }}>VibeLoop Shop</div>
                  <div style={{ fontSize: 10.5, color: '#D97706', fontWeight: 800 }}>
                    ★ Top Rated · 512K Followers
                  </div>
                </div>
              </div>
              <span
                style={{
                  padding: '3px 10px',
                  borderRadius: 999,
                  background: '#F43F5E',
                  color: '#FFF',
                  fontSize: 10.5,
                  fontWeight: 800,
                }}
              >
                Follow
              </span>
            </div>
            <div style={{ fontSize: 11, color: '#0D9488', fontWeight: 700, marginTop: 8 }}>
              🏅 How customers see the shop badge
            </div>
          </div>
        </div>

        <div style={whiteCardStyle}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 14 }}>
            Meet the criteria to access benefits
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              {
                icon: '🏅',
                title: 'Badge display',
                desc: "An exclusive Top Rated badge that highlights your shop's credibility.",
              },
              {
                icon: '📈',
                title: 'Traffic support',
                desc: 'Additional recommendation weighting to expand reach among relevant users and improve quality traffic acquisition.',
              },
              {
                icon: '🔍',
                title: 'Search exposure',
                desc: 'Priority visibility in relevant search scenarios to drive earlier and stronger user discovery.',
              },
            ].map((b) => (
              <div
                key={b.title}
                style={{
                  padding: 16,
                  borderRadius: 10,
                  border: '1px solid #E5E7EB',
                  display: 'flex',
                  gap: 12,
                  alignItems: 'flex-start',
                }}
              >
                <span style={{ fontSize: 24 }}>{b.icon}</span>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800 }}>
                    {b.title} ⓘ{' '}
                    <span
                      style={{
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: '#DCFCE7',
                        color: '#15803D',
                        fontSize: 10.5,
                      }}
                    >
                      🔓 Unlocked
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4, lineHeight: 1.45 }}>
                    {b.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Screenshot 4 Popup: "Top Rated Seller — Major updates coming soon" */}
        {showTopRatedModal && (
          <div
            onClick={() => setShowTopRatedModal(false)}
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
                maxWidth: 520,
                width: '100%',
                padding: 22,
                boxShadow: '0 22px 50px rgba(0,0,0,0.35)',
              }}
            >
              <div
                style={{
                  padding: 18,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #F0FDFA 0%, #FEF3C7 100%)',
                  textAlign: 'center',
                  marginBottom: 16,
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 800, color: '#111827' }}>
                  Top Rated Seller
                </div>
                <div style={{ fontSize: 20, fontWeight: 900, color: '#0D9488', margin: '4px 0 14px' }}>
                  Major updates coming soon
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11, color: '#6B7280' }}>
                    <span style={{ padding: '6px 10px', background: '#FFFFFF', borderRadius: 6, border: '1px solid #E5E7EB' }}>
                      🥇 Gold Star Seller
                    </span>
                    <span style={{ padding: '6px 10px', background: '#FFFFFF', borderRadius: 6, border: '1px solid #E5E7EB' }}>
                      🥈 Silver Star Seller
                    </span>
                  </div>
                  <span style={{ fontSize: 18, color: '#0D9488' }}>➔</span>
                  <div
                    style={{
                      padding: '14px 18px',
                      borderRadius: 10,
                      background: '#FFFBEB',
                      border: '1.5px solid #F59E0B',
                      color: '#B45309',
                      fontWeight: 900,
                      fontSize: 14,
                    }}
                  >
                    🏅 Top Rated Seller
                  </div>
                </div>
              </div>

              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 6 }}>
                Top Rated Seller program update
              </div>
              <p style={{ fontSize: 12.5, color: '#4B5563', lineHeight: 1.55, marginBottom: 16 }}>
                We&apos;ve updated the seller recognition program. The Gold and Silver Seller badges have merged into the Top Rated Seller badge, with upgraded visibility and traffic benefits. Check the Top Rated Seller page for the latest requirements and your current status.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowTopRatedModal(false)}
                  style={topActionGrayBtn}
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 18. ACCOUNT HEALTH -> VOICE OF CUSTOMER
  // =========================================================================
  if (activeSection === 'voice_of_customer') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 14px', fontSize: 24, fontWeight: 800 }}>Buyer Feedback</h1>

        <div
          style={{
            padding: '20px 24px',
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
            <div style={{ fontSize: 18, fontWeight: 900, color: '#111827', marginBottom: 4 }}>
              Diagnose product issues
            </div>
            <div style={{ fontSize: 12.5, color: '#374151', marginBottom: 12 }}>
              Turn negative feedback into clear product issue fixes and improve with confidence.
            </div>
            <div style={{ display: 'flex', gap: 18, fontSize: 12, fontWeight: 700, color: '#0F766E' }}>
              <span>✦ Spot your top issues</span>
              <span>📈 Focus on details that matter</span>
              <span>🔔 Trace feedback to its source</span>
            </div>
          </div>
          <div style={{ fontSize: 42 }}>📢</div>
        </div>

        <div style={whiteCardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: 16, fontWeight: 800 }}>Product insights</span>
            <span style={{ fontSize: 11.5, color: '#6B7280' }}>
              Updated on: 11/27/2026 | Date range: 10/28/2026 - 11/27/2026
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <input
              value={vocSearch}
              onChange={(e) => setVocSearch(e.target.value)}
              placeholder="Search product ID 🔍"
              style={{
                width: 240,
                padding: '7px 12px',
                borderRadius: 8,
                border: '1px solid #D1D5DB',
                fontSize: 12.5,
              }}
            />
            <button type="button" style={topActionGrayBtn}>
              ⇅ Sort by
            </button>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#6B7280', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>Evaluated products ⓘ</th>
                <th style={{ padding: '10px 12px' }}>Negative feedback orders ⓘ</th>
                <th style={{ padding: '10px 12px' }}>Negative feedback rate ⓘ</th>
                <th style={{ padding: '10px 12px' }}>Top issues breakdown</th>
                <th style={{ padding: '10px 12px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {sellerListings.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                  <td style={{ padding: '12px', fontWeight: 700 }}>{item.title}</td>
                  <td style={{ padding: '12px' }}>0</td>
                  <td style={{ padding: '12px', color: '#0D9488', fontWeight: 800 }}>0.0%</td>
                  <td style={{ padding: '12px', color: '#6B7280' }}>No product issues reported</td>
                  <td style={{ padding: '12px', color: '#0D9488', fontWeight: 800 }}>Healthy ✓</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return null;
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
