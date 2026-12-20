'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { VlViewMode } from './VibeLoopWorkspace';
import {
  formatAdCtaLabel,
  formatAdPriceLabel,
  resolveAdPillar,
  resolveAdPillarBadge,
  routeUniversalAdDestination,
  useUniversalPlatformAdPool,
} from '@/lib/universal-platform-ad-catalog';

const EARN_STATS_KEY = 'vl_earn_share_stats_v1';

export function FlashDealsEarnHub({
  videos,
  currentUserHandle,
  onNotify,
  onSelectView,
  onPlayInTube,
  onOpenProductInMarket,
}: {
  videos: any[];
  currentUserHandle?: string | null;
  onNotify: (msg: string) => void;
  onSelectView: (v: VlViewMode) => void;
  onPlayInTube?: (videoId: string) => void;
  onOpenProductInMarket?: (prod: any) => void;
}) {
  const [subTab, setSubTab] = useState<'deals' | 'earn'>('deals');
  const [dealFilter, setDealFilter] = useState<
    'all' | 'bazaar' | 'bazaar_eat' | 'music_books' | 'organic' | 'under_60' | 'bundles' | 'flagship'
  >('all');
  const [visibleCount, setVisibleCount] = useState<number>(36);
  const universalPool = useUniversalPlatformAdPool(videos);
  const [countdownSec, setCountdownSec] = useState<number>(19420);
  const [refHandle, setRefHandle] = useState<string>(
    (currentUserHandle || 'creator').replace(/^@/, '')
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharesCount, setSharesCount] = useState<number>(0);

  useEffect(() => {
    const t = window.setInterval(() => {
      setCountdownSec((s) => (s > 0 ? s - 1 : 21600));
    }, 1000);
    try {
      const saved = Number(localStorage.getItem(EARN_STATS_KEY) || '0');
      if (Number.isFinite(saved) && saved > 0) setSharesCount(saved);
    } catch {}
    return () => window.clearInterval(t);
  }, []);

  const hrs = String(Math.floor(countdownSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((countdownSec % 3600) / 60)).padStart(2, '0');
  const secs = String(countdownSec % 60).padStart(2, '0');

  const dealItems = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      video: any;
      prod: any;
      pillar: 'bazaar' | 'bazaar_eat' | 'music_books';
      isOrganic: boolean;
      isFlagship: boolean;
      isBundle: boolean;
    }> = [];
    for (const item of universalPool) {
      const lp = item?.linkedProduct;
      if (!lp || !lp.title) continue;
      const key = String(lp.id || lp.title).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const pillar = resolveAdPillar(lp);
      const isOrganic =
        item.subCategory === 'organic_market' ||
        String(lp.brand || '').toLowerCase().includes('organic');
      const isFlagship = Boolean(item.hasDedicatedMotionVideo && item.videoUrl);
      const isBundle = /bundle|kit|set|pack/i.test(String(lp.title));
      list.push({ video: item, prod: lp, pillar, isOrganic, isFlagship, isBundle });
    }
    return list;
  }, [universalPool]);

  const filteredDeals = useMemo(() => {
    return dealItems.filter((item) => {
      const price = Number(item.prod?.priceUsd || 0);
      if (dealFilter === 'bazaar') return item.pillar === 'bazaar';
      if (dealFilter === 'bazaar_eat') return item.pillar === 'bazaar_eat';
      if (dealFilter === 'music_books') return item.pillar === 'music_books';
      if (dealFilter === 'organic') return item.isOrganic;
      if (dealFilter === 'under_60') return price > 0 && price <= 60;
      if (dealFilter === 'bundles') return item.isBundle;
      if (dealFilter === 'flagship') return item.isFlagship;
      return true;
    });
  }, [dealItems, dealFilter]);

  const cleanRef = (refHandle.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'creator').slice(0, 24);

  const handleOpenOffering = (prod: any) => {
    routeUniversalAdDestination(prod, {
      onSelectView,
      onOpenBazaarProduct: (p) => {
        if (onOpenProductInMarket) onOpenProductInMarket(p);
        else onSelectView('market');
      },
    });
  };

  const copyPromoLink = (video: any, prod: any) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://noctis.social';
    const pillar = resolveAdPillar(prod);
    const url =
      pillar === 'bazaar_eat'
        ? `${origin}/?view=bazaar_eat&ref=${encodeURIComponent(cleanRef)}`
        : pillar === 'music_books'
          ? `${origin}/?view=music_books&ref=${encodeURIComponent(cleanRef)}`
          : video.videoUrl
            ? `${origin}/v/${encodeURIComponent(video.id)}?ref=${encodeURIComponent(cleanRef)}`
            : `${origin}/?view=market&ref=${encodeURIComponent(cleanRef)}`;
    const caption = `🔥 Check out ${prod.title} (${formatAdPriceLabel(prod)}) on VibeLoop — ${url}`;
    navigator.clipboard?.writeText(caption).catch(() => {});
    setCopiedId(video.id);
    setSharesCount((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem(EARN_STATS_KEY, String(next));
      } catch {}
      return next;
    });
    onNotify(`💰 Copied referral link for ${prod.title}!`);
    window.setTimeout(() => setCopiedId((cur) => (cur === video.id ? null : cur)), 2400);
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
      {/* Hero Banner with Live Flash Drop Countdown */}
      <div
        style={{
          padding: '20px 22px',
          borderRadius: 18,
          background:
            'linear-gradient(135deg, rgba(249, 115, 22, 0.2), rgba(16, 185, 129, 0.16) 55%, rgba(15, 23, 42, 0.96))',
          border: '1px solid rgba(251, 146, 60, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                padding: '3px 9px',
                borderRadius: 999,
                background: '#F97316',
                color: '#FFFFFF',
                fontSize: 10.5,
                fontWeight: 900,
                letterSpacing: 0.5,
              }}
            >
              🔥 LIVE FLASH DROPS
            </span>
            <span
              style={{
                padding: '3px 10px',
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(251, 146, 60, 0.45)',
                color: '#FDBA74',
                fontSize: 11.5,
                fontWeight: 900,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              Ends in {hrs}:{mins}:{secs}
            </span>
          </div>
          <h1 style={{ margin: '8px 0 0', fontSize: 24, fontWeight: 900, color: '#FFFFFF' }}>
            🔥 Flash Deals &amp; 💰 Creator Earn Hub
          </h1>
          <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 4 }}>
            Shop verified price-matched drops with live Stripe checkout — or share any product video link to earn 10% referral rewards.
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => onSelectView('market')}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid rgba(52, 211, 153, 0.5)',
              background: 'rgba(16, 185, 129, 0.16)',
              color: '#6EE7B7',
              fontSize: 12,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            🛍️ Full VL Market →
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

      {/* Mode Tabs: Flash Deals vs Earn & Share */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setSubTab('deals')}
            style={{
              padding: '10px 16px',
              borderRadius: 12,
              border: subTab === 'deals' ? '1.5px solid #FB923C' : '1px solid #26314E',
              background: subTab === 'deals' ? 'rgba(249, 115, 22, 0.18)' : '#121726',
              color: subTab === 'deals' ? '#FFFFFF' : '#94A3B8',
              fontSize: 13,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            🔥 Flash Deals &amp; Drops ({dealItems.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('earn')}
            style={{
              padding: '10px 16px',
              borderRadius: 12,
              border: subTab === 'earn' ? '1.5px solid #34D399' : '1px solid #26314E',
              background: subTab === 'earn' ? 'rgba(16, 185, 129, 0.18)' : '#121726',
              color: subTab === 'earn' ? '#FFFFFF' : '#94A3B8',
              fontSize: 13,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            💰 Earn &amp; Share (10% Commission)
          </button>
        </div>

        {subTab === 'deals' && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'all' as const, label: 'All Offerings' },
              { id: 'bazaar' as const, label: '🛍️ Bazaar Store' },
              { id: 'bazaar_eat' as const, label: '🍽️ Bazaar Eat' },
              { id: 'music_books' as const, label: '🎧 Music & Books' },
              { id: 'organic' as const, label: '🌿 Organic Market' },
              { id: 'flagship' as const, label: '🎬 Video Commercials' },
              { id: 'under_60' as const, label: '⚡ Under $60' },
              { id: 'bundles' as const, label: '🎁 Bundles & Kits' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setDealFilter(f.id);
                  setVisibleCount(36);
                }}
                style={{
                  padding: '6px 11px',
                  borderRadius: 999,
                  border: dealFilter === f.id ? '1px solid #FB923C' : '1px solid #26314E',
                  background: dealFilter === f.id ? 'rgba(249, 115, 22, 0.2)' : '#151B2D',
                  color: dealFilter === f.id ? '#FDBA74' : '#94A3B8',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* EARN & SHARE TOP DASHBOARD */}
      {subTab === 'earn' && (
        <div
          style={{
            padding: 18,
            borderRadius: 16,
            background: '#13192B',
            border: '1px solid rgba(52, 211, 153, 0.4)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 14,
            alignItems: 'center',
          }}
        >
          <div style={{ gridColumn: 'span 2', minWidth: 240 }}>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#6EE7B7' }}>
              💰 Your Creator Affiliate Handle &amp; Instant Share Links
            </div>
            <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 4 }}>
              Every product card below generates a tracked <code style={{ color: '#5EEAD4' }}>noctis.social/v/...?ref={cleanRef}</code> link with caption ready for WhatsApp, Instagram, X, Facebook &amp; SMS.
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <input
                value={refHandle}
                onChange={(e) => setRefHandle(e.target.value)}
                placeholder="Your creator handle (e.g. kwesi)"
                style={{
                  padding: '8px 12px',
                  borderRadius: 9,
                  border: '1px solid #334155',
                  background: '#0A0E1A',
                  color: '#F8FAFC',
                  fontSize: 12.5,
                  minWidth: 200,
                }}
              />
              <button
                type="button"
                onClick={() => {
                  const hubUrl = `${window.location.origin}/?ref=${encodeURIComponent(cleanRef)}`;
                  navigator.clipboard?.writeText(hubUrl).catch(() => {});
                  onNotify('🔗 Copied your personal VibeLoop store referral link!');
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: 9,
                  border: 'none',
                  background: '#10B981',
                  color: '#042F2E',
                  fontSize: 12,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                📋 Copy Store Referral Link
              </button>
            </div>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 14,
              background: '#0B1020',
              border: '1px solid #26314E',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase' }}>
              Your Referral Activity
            </div>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#6EE7B7' }}>
              {sharesCount} Links Shared
            </div>
            <div style={{ fontSize: 11.5, color: '#CBD5E1' }}>
              10% Creator Reward Rate on every completed checkout
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT DEALS & EARN GRID */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))',
          gap: 14,
        }}
      >
        {filteredDeals.slice(0, visibleCount).map(({ video, prod, pillar, isFlagship }) => {
          const price = Number(prod.priceUsd || 0);
          const priceLabel = formatAdPriceLabel(prod);
          const ctaLabel = formatAdCtaLabel(prod);
          const pillarBadge = resolveAdPillarBadge(prod);
          const compareAt = price > 0 ? +(price * 1.24).toFixed(2) : 0;
          const estCommission = price > 0 ? +(price * 0.1).toFixed(2) : 0.5;
          const isCopied = copiedId === video.id;

          return (
            <div
              key={video.id}
              style={{
                borderRadius: 15,
                overflow: 'hidden',
                background: '#13192B',
                border: isFlagship ? '1px solid rgba(52, 211, 153, 0.38)' : '1px solid #232E47',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                onClick={() =>
                  video.videoUrl && onPlayInTube
                    ? onPlayInTube(video.id)
                    : handleOpenOffering(prod)
                }
                style={{ position: 'relative', aspectRatio: '16 / 9', background: '#070B16', cursor: 'pointer' }}
              >
                <img
                  src={prod.imageUrl || video.coverUrl}
                  alt={prod.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src =
                      'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80';
                  }}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: pillar === 'bazaar_eat' ? 'cover' : 'contain',
                    background: pillar === 'bazaar' && !video.videoUrl ? '#FFFFFF' : '#070B16',
                    padding: pillar === 'bazaar' && !video.videoUrl ? 8 : 0,
                    boxSizing: 'border-box',
                    display: 'block',
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: 8,
                    left: 8,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: subTab === 'earn' ? 'rgba(16, 185, 129, 0.92)' : 'rgba(15, 23, 42, 0.88)',
                    border: '1px solid rgba(148, 163, 184, 0.35)',
                    color: subTab === 'earn' ? '#042F2E' : '#F8FAFC',
                    fontSize: 10,
                    fontWeight: 900,
                  }}
                >
                  {subTab === 'earn' ? `💰 Earn $${estCommission.toFixed(2)}` : pillarBadge}
                </span>
              </div>

              <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 800,
                    color: '#FFFFFF',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    lineHeight: 1.35,
                  }}
                >
                  {prod.title}
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <span style={{ fontSize: 15.5, fontWeight: 900, color: '#6EE7B7' }}>
                    {priceLabel}
                  </span>
                  {compareAt > price && price > 0 && (
                    <span style={{ fontSize: 11.5, color: '#64748B', textDecoration: 'line-through' }}>
                      ${compareAt.toFixed(2)}
                    </span>
                  )}
                  <span style={{ fontSize: 10.5, color: '#94A3B8', marginLeft: 'auto' }}>
                    {prod.brand || 'Verified Bazaar'}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 6, marginTop: 'auto', paddingTop: 6 }}>
                  {subTab === 'earn' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => copyPromoLink(video, prod)}
                        style={{
                          flex: 1,
                          padding: '8px 10px',
                          borderRadius: 9,
                          border: 'none',
                          background: isCopied ? '#059669' : '#10B981',
                          color: '#042F2E',
                          fontSize: 12,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        {isCopied ? '✓ Link & Caption Copied!' : `🔗 Share & Earn $${estCommission.toFixed(2)}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenOffering(prod)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 9,
                          border: '1px solid #334155',
                          background: '#1A2238',
                          color: '#E2E8F0',
                          fontSize: 11.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        View
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleOpenOffering(prod)}
                        style={{
                          flex: 1,
                          padding: '8px 10px',
                          borderRadius: 9,
                          border: 'none',
                          background:
                            pillar === 'bazaar_eat'
                              ? 'linear-gradient(90deg, #F97316, #EA580C)'
                              : pillar === 'music_books'
                                ? 'linear-gradient(90deg, #A855F7, #7E22CE)'
                                : 'linear-gradient(90deg, #10B981, #059669)',
                          color: pillar === 'bazaar' ? '#042F2E' : '#FFFFFF',
                          fontSize: 12,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        ⚡ {ctaLabel.replace(/\s*→$/, '')} ({priceLabel})
                      </button>
                      {video.videoUrl && (
                        <button
                          type="button"
                          onClick={() => (onPlayInTube ? onPlayInTube(video.id) : onSelectView('vl_tube'))}
                          style={{
                            padding: '8px 10px',
                            borderRadius: 9,
                            border: '1px solid #334155',
                            background: '#1A2238',
                            color: '#E2E8F0',
                            fontSize: 11.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          ▶ Video
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredDeals.length > visibleCount && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 6 }}>
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + 36)}
            style={{
              padding: '10px 22px',
              borderRadius: 999,
              border: '1px solid rgba(52, 211, 153, 0.5)',
              background: 'rgba(16, 185, 129, 0.16)',
              color: '#6EE7B7',
              fontSize: 13,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            Load More Offerings ({filteredDeals.length - visibleCount} remaining) →
          </button>
        </div>
      )}
    </div>
  );
}
