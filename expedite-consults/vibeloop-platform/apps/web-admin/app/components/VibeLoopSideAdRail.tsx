'use client';

import React from 'react';

export interface SideAdRailCommercial {
  id: string;
  videoUrl: string;
  coverUrl?: string | null;
  linkedProduct?: {
    id?: string | number;
    title?: string;
    priceUsd?: number | string;
    imageUrl?: string;
    brand?: string;
    sku?: string;
    category?: string;
    ctaText?: string;
  } | null;
}

interface VibeLoopSideAdRailProps {
  ads: SideAdRailCommercial[];
  isPlaying?: boolean;
  minHeight?: number;
  maxHeight?: number;
  width?: number;
  stickyTop?: number;
  dataAttrName?: 'data-vl-yt-side-ad-rail' | 'data-vl-tube-yt-side-ad-rail';
  onNextBatch: () => void;
  onSelectAd: (adItem: SideAdRailCommercial) => void;
}

export function VibeLoopSideAdRail({
  ads,
  isPlaying = true,
  minHeight = 820,
  maxHeight,
  width = 340,
  stickyTop = 76,
  dataAttrName = 'data-vl-yt-side-ad-rail',
  onNextBatch,
  onSelectAd,
}: VibeLoopSideAdRailProps) {
  if (!ads || ads.length === 0) return null;
  const resolvedMaxHeight = maxHeight ?? minHeight + 80;

  const dataAttrs: Record<string, string> = {
    'data-vl-side-ad-rail': 'true',
    [dataAttrName]: 'true',
  };

  return (
    <aside
      className="vl-yt-side-ad-rail"
      {...dataAttrs}
      style={{
        width,
        maxWidth: '100%',
        alignSelf: 'stretch',
        minHeight,
        maxHeight: resolvedMaxHeight,
        position: 'sticky',
        top: stickyTop,
        padding: 13,
        borderRadius: 20,
        background: 'linear-gradient(180deg, rgba(12, 18, 34, 0.98) 0%, rgba(8, 13, 26, 0.98) 100%)',
        border: '1.5px solid rgba(52, 211, 153, 0.72)',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)',
        display: 'flex',
        flexDirection: 'column',
        gap: 11,
        boxSizing: 'border-box',
      }}
    >
      {/* Rail Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          paddingBottom: 2,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              background: '#34D399',
              boxShadow: '0 0 10px rgba(52, 211, 153, 0.95)',
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: 12,
              fontWeight: 900,
              color: '#6EE7B7',
              letterSpacing: '0.04em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            🛍️ VIBELOOP &amp; BAZAAR DEALS
          </span>
        </div>
        <button
          type="button"
          onClick={onNextBatch}
          style={{
            padding: '4px 10px',
            borderRadius: 999,
            border: '1px solid rgba(52, 211, 153, 0.6)',
            background: 'rgba(16, 185, 129, 0.18)',
            color: '#ECFDF5',
            fontSize: 11,
            fontWeight: 800,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          🔄 Next 3
        </button>
      </div>

      {/* Stretched Full-Height Stack of Live Video Advert Cards */}
      <div
        className="vl-side-ad-rail-cards"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          minHeight: 0,
        }}
      >
        {ads.map((adItem, idx) => {
          const lp = adItem.linkedProduct;
          if (!lp?.title) return null;
          const priceLabel = `$${Number(lp.priceUsd || 29.99).toFixed(2)}`;
          const isBazaarEat = String(lp.brand || '').toUpperCase() === 'BAZAAR EAT';
          const brandLabel = lp.brand || 'VibeLoop · Sphera Bazaar';

          return (
            <div
              key={`${adItem.id}-${idx}`}
              className="vl-side-ad-card"
              onClick={() => onSelectAd(adItem)}
              title={`Shop on VibeLoop & Sphera Bazaar: ${lp.title} (${priceLabel})`}
              style={{
                flex: '1 1 0',
                minHeight: 236,
                borderRadius: 15,
                overflow: 'hidden',
                background: '#080D1A',
                border: '1.5px solid rgba(52, 211, 153, 0.68)',
                boxShadow: '0 10px 26px rgba(0, 0, 0, 0.55)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease',
              }}
            >
              {/* Top High-Contrast Strip */}
              <div
                style={{
                  padding: '5px 10px',
                  background: isBazaarEat
                    ? 'linear-gradient(90deg, #9A3412, #C2410C)'
                    : 'linear-gradient(90deg, #065F46, #047857)',
                  borderBottom: '1px solid rgba(110, 231, 183, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    color: '#ECFDF5',
                    fontSize: 10,
                    fontWeight: 900,
                    letterSpacing: '0.04em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isBazaarEat ? '🍽️ BAZAAR EAT' : idx === 0 ? '⚡ SPOTLIGHT DEAL' : '⚡ FEATURED DEAL'}
                </span>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: '#090D16',
                    border: '1.5px solid #FACC15',
                    color: '#FEF08A',
                    fontSize: 12,
                    fontWeight: 900,
                    flexShrink: 0,
                  }}
                >
                  {priceLabel}
                </span>
              </div>

              {/* Stretched Motion Video Preview + Studio Product Cutout */}
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  flex: '1 1 0',
                  minHeight: 146,
                  background: '#050814',
                  overflow: 'hidden',
                }}
              >
                <video
                  src={adItem.videoUrl}
                  poster={adItem.coverUrl || lp.imageUrl || undefined}
                  autoPlay={isPlaying}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: 7,
                    right: 7,
                    padding: '2px 7px',
                    borderRadius: 999,
                    background: 'rgba(5, 8, 20, 0.78)',
                    border: '1px solid rgba(255, 255, 255, 0.22)',
                    color: '#E2E8F0',
                    fontSize: 9.5,
                    fontWeight: 800,
                    letterSpacing: '0.04em',
                    backdropFilter: 'blur(6px)',
                  }}
                >
                  SPONSORED
                </div>
                {lp.imageUrl && (
                  <img
                    src={lp.imageUrl}
                    alt={lp.title}
                    style={{
                      position: 'absolute',
                      left: 8,
                      bottom: 8,
                      width: 54,
                      height: 54,
                      borderRadius: 10,
                      objectFit: 'contain',
                      background: '#FFFFFF',
                      padding: 3,
                      border: '2px solid #34D399',
                      boxShadow: '0 8px 20px rgba(0, 0, 0, 0.72)',
                    }}
                  />
                )}
              </div>

              {/* Product Details + Bold Shop CTA */}
              <div
                style={{
                  padding: '9px 11px 10px',
                  background: '#080D1A',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 900,
                    color: '#FFFFFF',
                    lineHeight: 1.26,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    textShadow: '0 1px 2px rgba(0, 0, 0, 0.8)',
                  }}
                >
                  {lp.title}
                </div>
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: '#94A3B8',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {brandLabel} · Instant Checkout
                </div>
                <div
                  style={{
                    padding: '7px 10px',
                    borderRadius: 9,
                    background: 'linear-gradient(135deg, #34D399, #10B981)',
                    color: '#022C22',
                    fontSize: 12,
                    fontWeight: 900,
                    textAlign: 'center',
                    letterSpacing: '0.01em',
                  }}
                >
                  ⚡ Tap to Shop · {priceLabel} →
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
