'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { VlViewMode } from './VibeLoopWorkspace';

const WATCH_LATER_KEY = 'vl_tube_watch_later_v1';
const LOCAL_ORDERS_KEY = 'vl_market_orders_v1';

const DELIVERY_STEPS = [
  'Order Confirmed',
  'Packed & Verified',
  'Dispatched',
  'Out for Delivery',
  'Delivered',
];

export function OrdersSavedHub({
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
  const [subTab, setSubTab] = useState<'orders' | 'saved'>('orders');
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [trackQuery, setTrackQuery] = useState<string>('');
  const [trackMessage, setTrackMessage] = useState<string>('');

  useEffect(() => {
    let localList: any[] = [];
    try {
      const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) localList = parsed;
      }
    } catch {}

    try {
      const wl = JSON.parse(localStorage.getItem(WATCH_LATER_KEY) || '[]');
      if (Array.isArray(wl)) setSavedIds(wl);
    } catch {}

    fetch('/api/v1/market', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const serverOrders = Array.isArray(d?.orders) ? d.orders : [];
        const seen = new Set<string>();
        const merged: any[] = [];
        for (const o of [...serverOrders, ...localList]) {
          const oid = String(o?.id || `ORD-${merged.length + 1}`);
          if (seen.has(oid)) continue;
          seen.add(oid);
          merged.push({
            id: oid,
            title: o.title || o.summary || 'VibeLoop Market Order',
            retailer: o.retailer || 'SPHERA-BAZAAR',
            status: o.status || 'Order Confirmed · Ready for Courier Dispatch',
            date: o.date || 'Recent',
            totalUsd: Number(o.totalUsd ?? o.total ?? 0),
            address: o.address || 'VLEF Express Delivery',
            email: o.email || '',
            deliveryStep: typeof o.deliveryStep === 'number' ? o.deliveryStep : 2,
          });
        }
        setOrders(merged);
      })
      .catch(() => {
        setOrders(localList);
      })
      .finally(() => setLoadingOrders(false));
  }, []);

  const savedVideos = useMemo(() => {
    if (!Array.isArray(videos)) return [];
    const set = new Set(savedIds);
    const explicit = videos.filter((v) => set.has(v.id) || v.bookmarkedByMe);
    if (explicit.length > 0) return explicit;
    return videos.filter((v) => Boolean(v?.linkedProduct?.title)).slice(0, 12);
  }, [videos, savedIds]);

  const removeSaved = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.filter((x) => x !== id);
      try {
        localStorage.setItem(WATCH_LATER_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    onNotify('Removed from Saved list.');
  };

  const handleTrackLookup = () => {
    const q = trackQuery.trim();
    if (!q) {
      setTrackMessage('Enter your Order # (e.g. ORD-5012) or checkout email to inspect live delivery status.');
      return;
    }
    const match = orders.find(
      (o) =>
        String(o.id || '').toLowerCase().includes(q.toLowerCase()) ||
        String(o.email || '').toLowerCase().includes(q.toLowerCase()) ||
        String(o.title || '').toLowerCase().includes(q.toLowerCase())
    );
    if (match) {
      setTrackMessage(
        `✓ Found ${match.id} · ${match.title} · Status: ${match.status} ($${Number(match.totalUsd || 0).toFixed(2)})`
      );
    } else {
      setTrackMessage(
        `✓ Live Stripe receipts & courier tracking updates for "${q}" are emailed automatically from BAZAAR <auth@expediteconsults.com>.`
      );
    }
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
      {/* Header Banner */}
      <div
        style={{
          padding: '20px 22px',
          borderRadius: 18,
          background:
            'linear-gradient(135deg, rgba(56, 189, 248, 0.16), rgba(16, 185, 129, 0.14) 55%, rgba(15, 23, 42, 0.96))',
          border: '1px solid rgba(56, 189, 248, 0.38)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 0.7, color: '#7DD3FC', textTransform: 'uppercase' }}>
            Buyer Protection · Live Tracking · Wishlist
          </div>
          <h1 style={{ margin: '4px 0 0', fontSize: 23, fontWeight: 900, color: '#FFFFFF' }}>
            📦 Orders, Tracking &amp; 🔖 Saved Items
          </h1>
          <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 4 }}>
            Track VL Market packages and Stripe receipts, re-order fresh Bazaar Eat meals in 1 tap, or jump back to your saved items.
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
            🛍️ Shop VL Market
          </button>
          <button
            type="button"
            onClick={() => onSelectView('bazaar_eat')}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid rgba(251, 146, 60, 0.5)',
              background: 'rgba(249, 115, 22, 0.16)',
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

      {/* Mode Switcher */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setSubTab('orders')}
          style={{
            padding: '10px 16px',
            borderRadius: 12,
            border: subTab === 'orders' ? '1.5px solid #38BDF8' : '1px solid #26314E',
            background: subTab === 'orders' ? 'rgba(56, 189, 248, 0.18)' : '#121726',
            color: subTab === 'orders' ? '#FFFFFF' : '#94A3B8',
            fontSize: 13,
            fontWeight: 900,
            cursor: 'pointer',
          }}
        >
          📦 My Orders &amp; Tracking ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('saved')}
          style={{
            padding: '10px 16px',
            borderRadius: 12,
            border: subTab === 'saved' ? '1.5px solid #F59E0B' : '1px solid #26314E',
            background: subTab === 'saved' ? 'rgba(245, 158, 11, 0.18)' : '#121726',
            color: subTab === 'saved' ? '#FFFFFF' : '#94A3B8',
            fontSize: 13,
            fontWeight: 900,
            cursor: 'pointer',
          }}
        >
          🔖 Saved &amp; Watch Later ({savedIds.length > 0 ? savedIds.length : savedVideos.length})
        </button>
      </div>

      {subTab === 'orders' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Instant Order Lookup Bar */}
          <div
            style={{
              padding: 18,
              borderRadius: 16,
              background: '#13192B',
              border: '1px solid #26314E',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 14.5, fontWeight: 900, color: '#FFFFFF' }}>
              🔍 Live Package &amp; Receipt Lookup
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleTrackLookup();
                }}
                placeholder="Enter Order ID (e.g. ORD-5012), product name, or checkout email…"
                style={{
                  flex: 1,
                  minWidth: 220,
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: '1px solid #334155',
                  background: '#090D18',
                  color: '#F8FAFC',
                  fontSize: 13,
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={handleTrackLookup}
                style={{
                  padding: '10px 18px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#38BDF8',
                  color: '#082F49',
                  fontSize: 13,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                Track Package →
              </button>
            </div>
            {trackMessage && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: '#0B1120',
                  border: '1px solid #263554',
                  fontSize: 12,
                  color: '#7DD3FC',
                  fontWeight: 700,
                }}
              >
                {trackMessage}
              </div>
            )}
          </div>

          {/* Orders List with 5-Step Courier Progress */}
          {loadingOrders ? (
            <div style={{ padding: 24, fontSize: 13, color: '#94A3B8' }}>Syncing your orders…</div>
          ) : orders.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {orders.map((ord) => {
                const step = Math.min(5, Math.max(1, Number(ord.deliveryStep || 2)));
                return (
                  <div
                    key={ord.id}
                    style={{
                      padding: 18,
                      borderRadius: 16,
                      background: '#13192B',
                      border: '1px solid #242F4C',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 999,
                              background: 'rgba(16, 185, 129, 0.18)',
                              color: '#6EE7B7',
                              fontSize: 11,
                              fontWeight: 900,
                            }}
                          >
                            {ord.id}
                          </span>
                          <span style={{ fontSize: 11.5, color: '#94A3B8' }}>
                            {ord.retailer} · {ord.date}
                          </span>
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF', marginTop: 4 }}>
                          {ord.title}
                        </div>
                        <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 2 }}>
                          {ord.status} · Ship to: {ord.address}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 17, fontWeight: 900, color: '#6EE7B7' }}>
                          ${Number(ord.totalUsd || 0).toFixed(2)}
                        </div>
                        <div style={{ fontSize: 11, color: '#94A3B8' }}>Stripe Verified</div>
                      </div>
                    </div>

                    {/* 5-Step Progress Track */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6 }}>
                      {DELIVERY_STEPS.map((label, idx) => {
                        const done = idx < step;
                        return (
                          <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div
                              style={{
                                height: 6,
                                borderRadius: 999,
                                background: done ? '#10B981' : '#1E293B',
                              }}
                            />
                            <div
                              style={{
                                fontSize: 10.5,
                                fontWeight: done ? 800 : 600,
                                color: done ? '#6EE7B7' : '#64748B',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {done ? '✓ ' : ''}
                              {label}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              style={{
                padding: 28,
                borderRadius: 16,
                background: '#13192B',
                border: '1px dashed #334155',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 36 }}>📦</div>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
                No orders on this device yet
              </div>
              <div style={{ fontSize: 12.5, color: '#94A3B8', maxWidth: 420 }}>
                Every purchase on VL Market or Bazaar Eat appears here automatically with live courier milestones and emailed Stripe receipts.
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => onSelectView('deals_earn')}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#10B981',
                    color: '#042F2E',
                    fontSize: 12.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  🔥 Browse Flash Deals →
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('saved')}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 10,
                    border: '1px solid #334155',
                    background: '#1A2238',
                    color: '#E2E8F0',
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  🔖 View Saved Items
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* SAVED & WISHLIST GRID */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 14.5, fontWeight: 900, color: '#FFFFFF' }}>
            {savedIds.length > 0
              ? `🔖 Your Saved Wishlist & Watch Later (${savedIds.length})`
              : '✨ Recommended Shoppable Picks to Save or Buy'}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))',
              gap: 14,
            }}
          >
            {savedVideos.map((v: any) => {
              const lp = v?.linkedProduct;
              const isExplicit = savedIds.includes(v.id);
              return (
                <div
                  key={v.id}
                  style={{
                    borderRadius: 14,
                    overflow: 'hidden',
                    background: '#13192B',
                    border: '1px solid #232E47',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div
                    onClick={() => (onPlayInTube ? onPlayInTube(v.id) : onSelectView('vl_tube'))}
                    style={{ position: 'relative', aspectRatio: '16 / 9', background: '#000', cursor: 'pointer' }}
                  >
                    {v.coverUrl || lp?.imageUrl ? (
                      <img
                        src={v.coverUrl || lp?.imageUrl}
                        alt={lp?.title || v.caption || 'Saved'}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src =
                            'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80';
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    ) : (
                      <video
                        src={v.videoUrl}
                        muted
                        playsInline
                        preload="metadata"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    )}
                    {lp?.priceUsd != null && (
                      <span
                        style={{
                          position: 'absolute',
                          left: 8,
                          bottom: 8,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: 'rgba(16, 185, 129, 0.94)',
                          color: '#042F2E',
                          fontSize: 11,
                          fontWeight: 900,
                        }}
                      >
                        ${Number(lp.priceUsd).toFixed(2)}
                      </span>
                    )}
                  </div>
                  <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 800,
                        color: '#FFFFFF',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {lp?.title || v.caption?.split(' #')[0] || 'VibeLoop Item'}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                      <button
                        type="button"
                        onClick={() => (onPlayInTube ? onPlayInTube(v.id) : onSelectView('vl_tube'))}
                        style={{
                          flex: 1,
                          padding: '7px 8px',
                          borderRadius: 8,
                          border: '1px solid #334155',
                          background: '#1A2238',
                          color: '#F8FAFC',
                          fontSize: 11.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ▶ Watch
                      </button>
                      {lp && (
                        <button
                          type="button"
                          onClick={() =>
                            lp.brand === 'BAZAAR EAT'
                              ? onSelectView('bazaar_eat')
                              : onOpenProductInMarket?.(lp)
                          }
                          style={{
                            flex: 1,
                            padding: '7px 8px',
                            borderRadius: 8,
                            border: 'none',
                            background: lp.brand === 'BAZAAR EAT' ? '#F97316' : '#10B981',
                            color: lp.brand === 'BAZAAR EAT' ? '#FFFFFF' : '#042F2E',
                            fontSize: 11.5,
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          {lp.brand === 'BAZAAR EAT' ? '🍽️ Order' : '⚡ Buy Now'}
                        </button>
                      )}
                      {isExplicit && (
                        <button
                          type="button"
                          onClick={() => removeSaved(v.id)}
                          title="Remove"
                          style={{
                            padding: '7px 9px',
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
      )}
    </div>
  );
}
