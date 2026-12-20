'use client';

import React from 'react';
import {
  formatAdCtaLabel,
  formatAdPriceLabel,
  resolveAdPillar,
  resolveAdPillarBadge,
} from '@/lib/universal-platform-ad-catalog';

export interface SideAdRailCommercial {
  id: string;
  videoUrl: string;
  coverUrl?: string | null;
  hasDedicatedMotionVideo?: boolean;
  pillar?: 'bazaar' | 'bazaar_eat' | 'music_books';
  linkedProduct?: {
    id?: string | number;
    title?: string;
    priceUsd?: number | string;
    priceDisplay?: string;
    isFreeMedia?: boolean;
    imageUrl?: string;
    brand?: string;
    pillarBadge?: string;
    sku?: string;
    category?: string;
    ctaText?: string;
    adPillar?: 'bazaar' | 'bazaar_eat' | 'music_books';
    musicBooksTab?: 'music' | 'audiobooks' | 'books' | 'podcasts';
    musicBooksItemId?: string;
    musicBooksQuery?: string;
    eatKitchenName?: string;
  } | null;
}

interface VibeLoopSideAdRailProps {
  ads: SideAdRailCommercial[];
  isPlaying?: boolean;
  minHeight?: number;
  maxHeight?: number;
  width?: number;
  stickyTop?: number;
  dataAttrName?:
    | 'data-vl-yt-side-ad-rail'
    | 'data-vl-tube-yt-side-ad-rail'
    | 'data-vl-watchparty-yt-side-rail'
    | 'data-vl-shared-yt-side-rail';
  onNextBatch: () => void;
  onSelectAd: (adItem: SideAdRailCommercial) => void;
}

function SideRailAdVideo({
  videoUrl,
  poster,
  onPlaybackFailed,
}: {
  videoUrl: string;
  poster?: string;
  onPlaybackFailed?: () => void;
}) {
  const vidRef = React.useRef<HTMLVideoElement | null>(null);

  const ensurePlaying = React.useCallback(() => {
    const el = vidRef.current;
    if (!el) return;
    el.muted = true;
    el.defaultMuted = true;
    el.loop = true;
    if (el.paused && !document.hidden) {
      el.play().catch(() => {});
    }
  }, []);

  React.useEffect(() => {
    const el = vidRef.current;
    if (!el || !videoUrl) return;
    el.muted = true;
    el.defaultMuted = true;
    el.loop = true;
    ensurePlaying();
    const kick1 = window.setTimeout(ensurePlaying, 160);
    const kick2 = window.setTimeout(ensurePlaying, 700);
    const watchdog = window.setInterval(() => {
      const v = vidRef.current;
      if (!v || document.hidden) return;
      v.muted = true;
      if (v.paused && v.readyState >= 2) {
        v.play().catch(() => {});
      } else if (v.ended) {
        try {
          v.currentTime = 0;
          v.play().catch(() => {});
        } catch {}
      }
    }, 1500);
    const onVis = () => {
      if (!document.hidden) ensurePlaying();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearTimeout(kick1);
      window.clearTimeout(kick2);
      window.clearInterval(watchdog);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [videoUrl, ensurePlaying]);

  React.useEffect(() => {
    return () => {
      const el = vidRef.current;
      if (el) {
        try {
          el.pause();
          el.removeAttribute('src');
          el.load();
        } catch {}
      }
    };
  }, []);

  return (
    <video
      ref={vidRef}
      src={videoUrl}
      poster={poster}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      onLoadedMetadata={ensurePlaying}
      onLoadedData={ensurePlaying}
      onCanPlay={ensurePlaying}
      onCanPlayThrough={ensurePlaying}
      onSuspend={ensurePlaying}
      onStalled={ensurePlaying}
      onPause={() => {
        if (!document.hidden) {
          window.setTimeout(ensurePlaying, 80);
        }
      }}
      onEnded={() => {
        const el = vidRef.current;
        if (el) {
          try {
            el.currentTime = 0;
            el.play().catch(() => {});
          } catch {}
        }
      }}
      onError={() => {
        onPlaybackFailed?.();
      }}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        filter: 'contrast(1.05) saturate(1.08) brightness(1.03)',
        backfaceVisibility: 'hidden',
        display: 'block',
      }}
    />
  );
}

/**
 * Animated High-Resolution Studio Showcase Card for Bazaar SKUs, Bazaar Eat Dishes & Music/Books
 */
function SideRailStudioShowcase({
  imageUrl,
  title,
  pillar,
}: {
  imageUrl: string;
  title: string;
  pillar: 'bazaar' | 'bazaar_eat' | 'music_books';
}) {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#080C18',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <img
        src={imageUrl}
        alt=""
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: -10,
          width: 'calc(100% + 20px)',
          height: 'calc(100% + 20px)',
          objectFit: 'cover',
          filter: 'blur(16px) saturate(1.25) brightness(0.42)',
          transform: 'scale(1.1)',
          pointerEvents: 'none',
        }}
      />
      <img
        src={imageUrl}
        alt={title}
        style={{
          position: 'relative',
          zIndex: 1,
          width: pillar === 'bazaar_eat' ? '100%' : '86%',
          height: pillar === 'bazaar_eat' ? '100%' : '86%',
          objectFit: pillar === 'bazaar_eat' ? 'cover' : 'contain',
          borderRadius: pillar === 'bazaar_eat' ? 0 : 9,
          background: pillar === 'bazaar' ? '#FFFFFF' : 'transparent',
          padding: pillar === 'bazaar' ? 5 : 0,
          boxShadow: pillar === 'bazaar_eat' ? undefined : '0 8px 20px rgba(0, 0, 0, 0.58)',
          animation: 'vlSideRailFloat 7.5s ease-in-out infinite',
        }}
      />
    </div>
  );
}

export function VibeLoopSideAdRail({
  ads,
  minHeight,
  maxHeight,
  width = 320,
  stickyTop = 76,
  dataAttrName = 'data-vl-yt-side-ad-rail',
  onNextBatch,
  onSelectAd,
}: VibeLoopSideAdRailProps) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const adsKey = ads.map((a) => a.id).join('|');

  // Rotate all 3 platform spotlights every 22 seconds across Bazaar, Bazaar Eat, and Music & Books
  React.useEffect(() => {
    if (!ads || ads.length === 0) return;
    const t = window.setInterval(() => {
      if (!document.hidden) {
        onNextBatch();
      }
    }, 22000);
    return () => window.clearInterval(t);
  }, [adsKey, ads, onNextBatch]);

  if (!ads || ads.length === 0) return null;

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
        minHeight,
        maxHeight,
        position: 'sticky',
        top: stickyTop,
        padding: '9px 10px',
        borderRadius: 16,
        background: '#121726',
        border: '1px solid #26314E',
        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.5)',
        display: 'flex',
        flexDirection: 'column',
        gap: 7,
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        @keyframes vlSideRailFloat {
          0% { transform: scale(1); }
          50% { transform: scale(1.045); }
          100% { transform: scale(1); }
        }
      `}</style>

      {/* Clean Minimal Rail Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '0 2px',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: 999,
              background: '#10B981',
              boxShadow: '0 0 8px rgba(16, 185, 129, 0.85)',
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: '#CBD5E1',
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            Bazaar · Eat · Music &amp; Books
          </span>
        </div>
        <button
          type="button"
          onClick={onNextBatch}
          style={{
            padding: '3px 9px',
            borderRadius: 999,
            border: '1px solid #2E3A59',
            background: '#192136',
            color: '#CBD5E1',
            fontSize: 10.5,
            fontWeight: 700,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          ↻ Next 3
        </button>
      </div>

      {/* Sleek Dark-Glass 3-Item Stack Spreading Bazaar, Bazaar Eat & Music/Books */}
      <div
        className="vl-side-ad-rail-cards"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
          minHeight: 0,
        }}
      >
        {ads.map((adItem, idx) => {
          const lp = adItem.linkedProduct;
          if (!lp?.title || !adItem.videoUrl) return null;
          const pillar = resolveAdPillar(lp);
          const pillarBadge = resolveAdPillarBadge(lp);
          const priceLabel = formatAdPriceLabel(lp);
          const ctaLabel = formatAdCtaLabel(lp);
          const isHovered = hoveredIdx === idx;
          const hasMotionVideo = Boolean(adItem.videoUrl);
          const heroImg = String(lp.imageUrl || adItem.coverUrl || '');

          const borderIdle =
            pillar === 'bazaar_eat'
              ? '1px solid rgba(249, 115, 22, 0.42)'
              : pillar === 'music_books'
                ? '1px solid rgba(192, 132, 252, 0.42)'
                : '1px solid rgba(52, 211, 153, 0.34)';
          const borderHover =
            pillar === 'bazaar_eat'
              ? '1.5px solid rgba(251, 146, 60, 0.92)'
              : pillar === 'music_books'
                ? '1.5px solid rgba(216, 180, 254, 0.92)'
                : '1.5px solid rgba(52, 211, 153, 0.88)';
          const pillBg =
            pillar === 'bazaar_eat'
              ? '#EA580C'
              : pillar === 'music_books'
                ? '#9333EA'
                : '#10B981';
          const pillColor = pillar === 'bazaar' ? '#022C22' : '#FFFFFF';
          const priceColor =
            pillar === 'bazaar_eat'
              ? '#FDBA74'
              : pillar === 'music_books'
                ? '#E9D5FF'
                : '#34D399';

          return (
            <div
              key={`rail-slot-${idx}-${adItem.id}`}
              className="vl-side-ad-card"
              data-vl-ad-pillar={pillar}
              onClick={() => onSelectAd(adItem)}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx((cur) => (cur === idx ? null : cur))}
              title={`${pillarBadge}: ${lp.title} (${priceLabel})`}
              style={{
                flex: minHeight ? '1 1 0' : undefined,
                borderRadius: 12,
                overflow: 'hidden',
                background: '#0B0F1B',
                border: isHovered ? borderHover : borderIdle,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                transition: 'border-color 150ms ease, transform 150ms ease',
              }}
            >
              <div
                className="vl-side-ad-media"
                style={{
                  position: 'relative',
                  width: '100%',
                  flex: minHeight ? '1 1 0' : undefined,
                  height: minHeight ? undefined : 'clamp(84px, calc((100vh - 352px) / 3), 132px)',
                  minHeight: minHeight ? 112 : undefined,
                  background: '#080C18',
                  overflow: 'hidden',
                }}
              >
                {hasMotionVideo ? (
                  <>
                    <SideRailAdVideo
                      videoUrl={adItem.videoUrl}
                      poster={adItem.coverUrl || heroImg || undefined}
                      onPlaybackFailed={onNextBatch}
                    />
                    {heroImg && heroImg !== adItem.coverUrl && (
                      <img
                        className="vl-side-ad-cutout"
                        src={heroImg}
                        alt={lp.title}
                        style={{
                          position: 'absolute',
                          right: 6,
                          bottom: 6,
                          width: 44,
                          height: 44,
                          borderRadius: 9,
                          objectFit: 'contain',
                          background: '#FFFFFF',
                          padding: 3,
                          border: '1.5px solid rgba(52, 211, 153, 0.92)',
                          boxShadow: '0 6px 16px rgba(0, 0, 0, 0.78)',
                        }}
                      />
                    )}
                  </>
                ) : (
                  <SideRailStudioShowcase imageUrl={heroImg} title={lp.title} pillar={pillar} />
                )}

                {/* Top-Left Pillar Tag (Small & Clean — Never Obscures Product) */}
                <span
                  style={{
                    position: 'absolute',
                    left: 6,
                    top: 6,
                    zIndex: 2,
                    padding: '2px 7px',
                    borderRadius: 999,
                    background: 'rgba(8, 12, 24, 0.82)',
                    border: '1px solid rgba(148, 163, 184, 0.32)',
                    color: '#F1F5F9',
                    fontSize: 9.5,
                    fontWeight: 800,
                    maxWidth: '82%',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    pointerEvents: 'none',
                  }}
                >
                  {pillarBadge}
                </span>
              </div>

              {/* Compact High-Contrast Title + Single-Row Price & Action Pill */}
              <div
                style={{
                  padding: '6px 10px 7px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: '#FFFFFF',
                    lineHeight: 1.25,
                    display: '-webkit-box',
                    WebkitLineClamp: 1,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {lp.title}
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 900, color: priceColor }}>
                    {priceLabel}
                  </span>
                  <span
                    style={{
                      padding: '3.5px 10px',
                      borderRadius: 999,
                      background: pillBg,
                      color: pillColor,
                      fontSize: 10.5,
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
    </aside>
  );
}
