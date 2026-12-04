'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface LinkedStageProduct {
  id: string;
  title: string;
  priceUsd: number;
  imageUrl: string;
  ctaText: string;
  brand: string;
  sku: string;
  fromBusinessLinker?: boolean;
}

export interface FeedTunerPrefs {
  topicWeights: {
    tech: number;
    shoppable: number;
    music: number;
    education: number;
    live: number;
  };
  freshCreatorsFirst: boolean;
  verifiedOriginalsOnly: boolean;
}

export const DEFAULT_FEED_TUNER_PREFS: FeedTunerPrefs = {
  topicWeights: {
    tech: 0,
    shoppable: 0,
    music: 0,
    education: 0,
    live: 0,
  },
  freshCreatorsFirst: false,
  verifiedOriginalsOnly: false,
};

/**
 * 1. PERSISTENT FLOATING MINI-PLAYER (Plays across VL Market, Image Studio, Explore, Series & Live Hub)
 */
export function FloatingMiniPlayer({
  video,
  linkedProduct,
  videoIndex,
  totalVideos,
  isPlaying,
  isMuted,
  startSec,
  onTogglePlay,
  onToggleMute,
  onPrevVideo,
  onNextVideo,
  onExpandToFeed,
  onOpenProduct,
  onClose,
}: {
  video: any;
  linkedProduct?: LinkedStageProduct | null;
  videoIndex?: number;
  totalVideos?: number;
  isPlaying: boolean;
  isMuted: boolean;
  startSec: number;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onPrevVideo?: () => void;
  onNextVideo?: () => void;
  onExpandToFeed: () => void;
  onOpenProduct?: (prod: LinkedStageProduct) => void;
  onClose: () => void;
}) {
  const miniRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = miniRef.current;
    if (!el || !video?.videoUrl) return;
    el.muted = isMuted;
    if (isPlaying) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isPlaying, isMuted, video?.id, video?.videoUrl]);

  if (!video?.videoUrl) return null;

  const handleOpenProductOrFeed = () => {
    if (linkedProduct && onOpenProduct) {
      onOpenProduct(linkedProduct);
    } else {
      onExpandToFeed();
    }
  };

  const clipCounter =
    typeof videoIndex === 'number' && typeof totalVideos === 'number' && totalVideos > 1
      ? ` · ${videoIndex + 1}/${totalVideos}`
      : '';

  return (
    <div
      data-vl-floating-miniplayer="true"
      style={{
        position: 'fixed',
        right: 20,
        bottom: 20,
        width: 300,
        borderRadius: 16,
        overflow: 'hidden',
        background: '#111522',
        border: '1.5px solid rgba(52, 211, 153, 0.72)',
        boxShadow: '0 18px 48px rgba(0, 0, 0, 0.72)',
        zIndex: 420,
        color: '#FAFAFA',
      }}
    >
      <div
        onClick={handleOpenProductOrFeed}
        title={
          linkedProduct
            ? `Open ${linkedProduct.title} features & payment page`
            : 'Expand back to Feed'
        }
        style={{ position: 'relative', height: 164, background: '#000', cursor: 'pointer' }}
      >
        <video
          key={video.id || video.videoUrl}
          ref={miniRef}
          src={video.videoUrl}
          playsInline
          loop={!onNextVideo}
          autoPlay={isPlaying}
          muted={isMuted}
          onEnded={() => {
            if (onNextVideo) onNextVideo();
          }}
          onLoadedMetadata={(e) => {
            if (startSec > 1 && Number.isFinite(e.currentTarget.duration) && startSec < e.currentTarget.duration - 1) {
              e.currentTarget.currentTime = startSec;
            }
          }}
          style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer', display: 'block' }}
        />
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            right: 8,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              padding: '2px 8px',
              borderRadius: 999,
              background: 'rgba(13, 148, 136, 0.92)',
              color: '#FFFFFF',
              fontSize: 10,
              fontWeight: 900,
              letterSpacing: 0.4,
            }}
          >
            {linkedProduct ? `⚡ TAP TO SHOP${clipCounter}` : `▶ MINI-PLAYER${clipCounter}`}
          </span>
          <div style={{ display: 'flex', gap: 5, pointerEvents: 'auto' }}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExpandToFeed();
              }}
              title="Expand back to 860×496 Stage"
              style={miniIconBtn}
            >
              ⤢
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              title="Close Mini-Player"
              style={miniIconBtn}
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      <div
        data-vl-miniplayer-bar="true"
        style={{
          padding: '8px 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 6,
        }}
      >
        <div
          onClick={handleOpenProductOrFeed}
          style={{ minWidth: 112, flex: 1, cursor: 'pointer' }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#5EEAD4', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {linkedProduct ? linkedProduct.title : `@${video.creatorUsername}`}
          </div>
          <div
            style={{
              fontSize: 10.5,
              color: '#CBD5E1',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {linkedProduct
              ? `$${Number(linkedProduct.priceUsd).toFixed(2)} · Click for features & payment`
              : video.caption || 'VibeLoop Broadcast'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          {onPrevVideo && (
            <button
              type="button"
              aria-label="Previous video"
              onClick={(e) => {
                e.stopPropagation();
                onPrevVideo();
              }}
              style={miniControlBtn}
              title="Previous video"
            >
              ⏮
            </button>
          )}
          <button
            type="button"
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            onClick={(e) => {
              e.stopPropagation();
              onTogglePlay();
            }}
            style={miniControlBtn}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          {onNextVideo && (
            <button
              type="button"
              aria-label="Next video"
              onClick={(e) => {
                e.stopPropagation();
                onNextVideo();
              }}
              style={{
                ...miniControlBtn,
                border: '1px solid rgba(52, 211, 153, 0.65)',
                background: 'rgba(16, 185, 129, 0.16)',
                color: '#6EE7B7',
              }}
              title="Next video"
            >
              ⏭
            </button>
          )}
          <button
            type="button"
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            style={miniControlBtn}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        </div>
      </div>
      {linkedProduct && onOpenProduct && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenProduct(linkedProduct);
          }}
          style={{
            width: '100%',
            padding: '8px 12px',
            border: 'none',
            borderTop: '1px solid rgba(52, 211, 153, 0.3)',
            background: 'linear-gradient(90deg, #10B981, #059669)',
            color: '#041E13',
            fontSize: 12,
            fontWeight: 900,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          ⚡ View Features &amp; Pay (${Number(linkedProduct.priceUsd).toFixed(2)}) →
        </button>
      )}
    </div>
  );
}

/**
 * 2. IN-VIDEO QUICK-BUY SLIDE-OVER DRAWER (2-Tap Checkout Without Pausing the Video!)
 */
export function InVideoQuickBuyDrawer({
  product,
  onClose,
  onOpenInMarket,
  onNotify,
}: {
  product: LinkedStageProduct | null;
  onClose: () => void;
  onOpenInMarket: (productTitle: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [condition, setCondition] = useState<'Brand New' | 'Open Box' | 'Certified Refurbished'>('Brand New');
  const [qty, setQty] = useState(1);
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [orderDoneId, setOrderDoneId] = useState<string | null>(null);

  useEffect(() => {
    setCondition('Brand New');
    setQty(1);
    setPromoCode('');
    setAppliedPromo(null);
    setOrderDoneId(null);
  }, [product?.id]);

  if (!product) return null;

  const condMult = condition === 'Open Box' ? 0.82 : condition === 'Certified Refurbished' ? 0.72 : 1;
  const unitPrice = Math.round(product.priceUsd * condMult * 100) / 100;
  const promoRate = appliedPromo === 'VIP20' ? 0.2 : appliedPromo === 'CREATOR15' ? 0.15 : appliedPromo === 'BAZAAR10' ? 0.1 : 0;
  const subtotal = unitPrice * qty;
  const total = Math.max(1, Math.round(subtotal * (1 - promoRate) * 100) / 100);

  return (
    <div
      data-vl-quickbuy-drawer="true"
      style={{
        position: 'fixed',
        top: 74,
        right: 20,
        bottom: 20,
        width: 'min(370px, 92vw)',
        borderRadius: 20,
        background: '#131826',
        border: '1.5px solid rgba(16, 185, 129, 0.55)',
        boxShadow: '0 24px 64px rgba(0, 0, 0, 0.82)',
        zIndex: 440,
        color: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '14px 16px',
          borderBottom: '1px solid #262E45',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: '#171D2E',
        }}
      >
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 900, color: '#34D399', letterSpacing: 0.5 }}>
            🛍️ IN-VIDEO QUICK BUY · VIDEO KEEPS PLAYING
          </div>
          <div style={{ fontSize: 15, fontWeight: 800, marginTop: 2 }}>
            {product.brand} · {product.sku}
          </div>
        </div>
        <button type="button" onClick={onClose} style={darkCloseBtn}>
          ✕
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid #262E45', background: '#0F1420' }}>
          <img
            src={product.imageUrl}
            alt={product.title}
            style={{ width: '100%', height: 168, objectFit: 'cover' }}
          />
          <div style={{ padding: 12 }}>
            <div style={{ fontSize: 14.5, fontWeight: 800, lineHeight: 1.35 }}>{product.title}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 }}>
              <span style={{ fontSize: 22, fontWeight: 900, color: '#34D399' }}>${unitPrice.toFixed(2)}</span>
              <span style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 700 }}>
                ✓ VLEF Express Delivery
              </span>
            </div>
          </div>
        </div>

        {orderDoneId ? (
          <div
            style={{
              padding: 16,
              borderRadius: 14,
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(52, 211, 153, 0.55)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 900, color: '#34D399' }}>
              🎉 Order #{orderDoneId} Confirmed!
            </div>
            <div style={{ fontSize: 12.5, color: '#E2E8F0', lineHeight: 1.5 }}>
              {qty}× <strong>{product.title}</strong> ({condition}) — <strong>${total.toFixed(2)}</strong> dispatched via VLEF Express Courier.
            </div>
            <button
              type="button"
              onClick={() => {
                onOpenInMarket(product.title);
                onClose();
              }}
              style={{
                marginTop: 4,
                padding: '9px 12px',
                borderRadius: 10,
                border: 'none',
                background: '#10B981',
                color: '#041E13',
                fontWeight: 900,
                fontSize: 12.5,
                cursor: 'pointer',
              }}
            >
              Track in VL Market Orders →
            </button>
          </div>
        ) : (
          <>
            {/* Condition Selector */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>CONDITION TIER</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {(['Brand New', 'Open Box', 'Certified Refurbished'] as const).map((c) => {
                  const active = condition === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCondition(c)}
                      style={{
                        padding: '7px 6px',
                        borderRadius: 9,
                        border: active ? '1.5px solid #34D399' : '1px solid #2A324B',
                        background: active ? 'rgba(16, 185, 129, 0.16)' : '#101420',
                        color: active ? '#34D399' : '#CBD5E1',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {c === 'Certified Refurbished' ? 'Refurb -28%' : c === 'Open Box' ? 'Open Box -18%' : 'Brand New'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Promo Code */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#CBD5E1' }}>Quantity</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} style={miniControlBtn}>
                  −
                </button>
                <span style={{ fontWeight: 900, fontSize: 14 }}>{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(10, q + 1))} style={miniControlBtn}>
                  +
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <input
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Promo (CREATOR15, BAZAAR10, VIP20)"
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  borderRadius: 9,
                  border: '1px solid #2E364F',
                  background: '#101420',
                  color: '#F8FAFC',
                  fontSize: 12,
                }}
              />
              <button
                type="button"
                onClick={() => {
                  const clean = promoCode.trim().toUpperCase();
                  if (['CREATOR15', 'BAZAAR10', 'VIP20'].includes(clean)) {
                    setAppliedPromo(clean);
                    onNotify(`🎟️ Applied ${clean} inside Quick Buy!`);
                  } else {
                    onNotify('Try CREATOR15, BAZAAR10, or VIP20.');
                  }
                }}
                style={{
                  padding: '8px 12px',
                  borderRadius: 9,
                  border: '1px solid #34D399',
                  background: 'rgba(16, 185, 129, 0.14)',
                  color: '#34D399',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Apply
              </button>
            </div>
          </>
        )}
      </div>

      {!orderDoneId && (
        <div
          style={{
            padding: 14,
            borderTop: '1px solid #262E45',
            background: '#171D2E',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 800 }}>
            <span>Total {appliedPromo ? `(${appliedPromo})` : ''}</span>
            <span style={{ color: '#34D399', fontSize: 16 }}>${total.toFixed(2)}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              const oid = `VL-QB-${Date.now().toString(36).toUpperCase().slice(-5)}`;
              setOrderDoneId(oid);
              fetch('/api/v1/market', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action: 'create_order',
                  id: oid,
                  source: 'in_video_quickbuy',
                  title: product.title,
                  retailer: product.brand,
                  status: 'Order Confirmed · In-Video Quick-Buy Dispatched',
                  totalUsd: Number(total.toFixed(2)),
                  condition,
                  promoCode: appliedPromo || '',
                  address: 'VLEF Express Delivery',
                  items: [
                    {
                      id: product.id,
                      title: product.title,
                      priceUsd: Number(unitPrice.toFixed(2)),
                      qty,
                      retailer: product.brand,
                      imageUrl: product.imageUrl,
                    },
                  ],
                }),
              }).catch(() => {});
              onNotify(`⚡ Quick-Buy Order #${oid} confirmed ($${total.toFixed(2)}) — synced to Orders & CRM!`);
            }}
            style={{
              padding: '11px 14px',
              borderRadius: 11,
              border: 'none',
              background: '#10B981',
              color: '#041E13',
              fontSize: 13.5,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            ⚡ Instant 1-Tap Checkout (${total.toFixed(2)})
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenInMarket(product.title);
              onClose();
            }}
            style={{
              padding: '8px 12px',
              borderRadius: 10,
              border: '1px solid #303850',
              background: '#111522',
              color: '#CBD5E1',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            View Full Details in VL Market →
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * 3. TRANSPARENT "TUNE MY FEED" ALGORITHM CONTROL MODAL
 */
export function FeedTunerModal({
  open,
  prefs,
  onChange,
  onReset,
  onClose,
}: {
  open: boolean;
  prefs: FeedTunerPrefs;
  onChange: (next: FeedTunerPrefs) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  if (!open) return null;

  const topics: Array<{ key: keyof FeedTunerPrefs['topicWeights']; label: string; icon: string }> = [
    { key: 'tech', label: 'Tech, AI & Studio Builds', icon: '🤖' },
    { key: 'shoppable', label: 'Shoppable Gear & Deals', icon: '🛍️' },
    { key: 'music', label: 'Music, Audio & Podcasts', icon: '🎵' },
    { key: 'education', label: 'Tutorials & Microlearning', icon: '🎓' },
    { key: 'live', label: 'Live TV & Press Briefings', icon: '📺' },
  ];

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(10, 14, 24, 0.72)',
        backdropFilter: 'blur(5px)',
        zIndex: 450,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(480px, 95vw)',
          borderRadius: 20,
          background: '#161B29',
          border: '1px solid #34394C',
          color: '#F8FAFC',
          padding: 22,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.8)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 900, color: '#21C9B7', letterSpacing: 0.5 }}>
              🎛️ TRANSPARENT ALGORITHM CONTROL
            </div>
            <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 900 }}>Tune My VibeLoop Feed</h2>
            <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 3 }}>
              Unlike black-box feeds, you decide what rises to the top in real time.
            </div>
          </div>
          <button type="button" onClick={onClose} style={darkCloseBtn}>
            ✕
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 11, marginBottom: 16 }}>
          {topics.map((t) => {
            const val = prefs.topicWeights[t.key];
            return (
              <div
                key={t.key}
                style={{
                  padding: '9px 12px',
                  borderRadius: 11,
                  background: '#101420',
                  border: '1px solid #262E45',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 800 }}>
                    {t.icon} {t.label}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: val > 0 ? '#34D399' : val < 0 ? '#FB7185' : '#94A3B8',
                    }}
                  >
                    {val > 0 ? `Boost +${val}` : val < 0 ? `Less (${val})` : 'Balanced'}
                  </span>
                </div>
                <input
                  type="range"
                  min={-2}
                  max={2}
                  step={1}
                  value={val}
                  onChange={(e) =>
                    onChange({
                      ...prefs,
                      topicWeights: { ...prefs.topicWeights, [t.key]: Number(e.target.value) },
                    })
                  }
                  style={{ width: '100%', accentColor: '#21C9B7', cursor: 'pointer' }}
                />
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={prefs.freshCreatorsFirst}
              onChange={(e) => onChange({ ...prefs, freshCreatorsFirst: e.target.checked })}
            />
            ✨ Prioritize fresh uploads &amp; rising creators first
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={prefs.verifiedOriginalsOnly}
              onChange={(e) => onChange({ ...prefs, verifiedOriginalsOnly: e.target.checked })}
            />
            🛡️ Boost VLCERT original human creators (hide low-effort reposts)
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            type="button"
            onClick={onReset}
            style={{
              padding: '8px 13px',
              borderRadius: 10,
              border: '1px solid #34394C',
              background: '#101420',
              color: '#CBD5E1',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ↺ Reset Defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '9px 18px',
              borderRadius: 10,
              border: 'none',
              background: '#7466F5',
              color: '#FFFFFF',
              fontSize: 13,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            ✓ Apply to Feed
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * 4. 1-CLICK "WATCH TOGETHER" CO-WATCH MODAL
 */
export function WatchTogetherModal({
  open,
  video,
  elapsedSec,
  roomCode,
  viewersCount,
  onTriggerBurst,
  onNotify,
  onClose,
}: {
  open: boolean;
  video: any;
  elapsedSec: number;
  roomCode: string;
  viewersCount?: number;
  onTriggerBurst: (emoji: string) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}) {
  if (!open || !video) return null;

  const origin =
    typeof window !== 'undefined' && !/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(window.location.origin)
      ? window.location.origin
      : 'https://noctis.social';
  const syncedUrl = `${origin}/?v=${encodeURIComponent(video.id)}&cowatch=${encodeURIComponent(roomCode)}&t=${Math.max(0, Math.floor(elapsedSec))}`;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(10, 14, 24, 0.72)',
        backdropFilter: 'blur(5px)',
        zIndex: 450,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(470px, 95vw)',
          borderRadius: 20,
          background: '#161B29',
          border: '1px solid rgba(33, 201, 183, 0.5)',
          color: '#F8FAFC',
          padding: 22,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.82)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11, fontWeight: 900, color: '#5EEAD4', letterSpacing: 0.5 }}>
                👥 VIBELOOP WATCH TOGETHER · ROOM #{roomCode}
              </span>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 900,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: 'rgba(16, 185, 129, 0.18)',
                  border: '1px solid rgba(52, 211, 153, 0.55)',
                  color: '#34D399',
                }}
              >
                ● {Math.max(1, viewersCount || 1)} Live in Room
              </span>
            </div>
            <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 900 }}>
              Co-Watch Synced With Friends
            </h2>
          </div>
          <button type="button" onClick={onClose} style={darkCloseBtn}>
            ✕
          </button>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#94A3B8', lineHeight: 1.5 }}>
          Share this synced link—friends open <strong>@{video.creatorUsername}</strong>&apos;s broadcast at the exact timestamp (<strong>{Math.floor(elapsedSec / 60)}:{String(Math.floor(elapsedSec % 60)).padStart(2, '0')}</strong>) and react together in real time.
        </p>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: 11,
            background: '#101420',
            border: '1px solid #2E364F',
            fontSize: 12,
            color: '#9D95FF',
            fontWeight: 700,
            wordBreak: 'break-all',
            marginBottom: 12,
          }}
        >
          {syncedUrl}
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(syncedUrl).catch(() => {});
              onNotify('👥 Copied synced Watch Together link to clipboard!');
            }}
            style={{
              flex: 1,
              padding: '10px 14px',
              borderRadius: 10,
              border: 'none',
              background: '#21C9B7',
              color: '#041E13',
              fontSize: 13,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            📋 Copy Synced Co-Watch Link
          </button>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 12,
            background: '#101420',
            border: '1px solid #262E45',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span style={{ fontSize: 11.5, fontWeight: 800, color: '#CBD5E1' }}>
            Send Live Co-Watch Reaction:
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            {['🔥', '💡', '👏', '❤️', '🚀'].map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => {
                  onTriggerBurst(em);
                  onNotify(`👥 Sent ${em} to Watch Together room #${roomCode}!`);
                }}
                style={{
                  padding: '5px 8px',
                  borderRadius: 8,
                  border: '1px solid #34394C',
                  background: '#1C2030',
                  fontSize: 15,
                  cursor: 'pointer',
                }}
              >
                {em}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const miniIconBtn: React.CSSProperties = {
  width: 24,
  height: 24,
  borderRadius: 12,
  border: '1px solid rgba(255,255,255,0.22)',
  background: 'rgba(15, 23, 42, 0.85)',
  color: '#FFFFFF',
  fontSize: 12,
  fontWeight: 800,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
};

const miniControlBtn: React.CSSProperties = {
  width: 27,
  height: 27,
  borderRadius: 8,
  border: '1px solid #2E364F',
  background: '#1C2030',
  color: '#FAFAFA',
  fontSize: 11.5,
  fontWeight: 800,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
};

const darkCloseBtn: React.CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: 15,
  border: '1px solid #34394C',
  background: '#101420',
  color: '#CBD5E1',
  fontWeight: 800,
  cursor: 'pointer',
};
