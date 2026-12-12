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
  dataAttrName?:
    | 'data-vl-yt-side-ad-rail'
    | 'data-vl-tube-yt-side-ad-rail'
    | 'data-vl-watchparty-yt-side-rail'
    | 'data-vl-shared-yt-side-rail';
  onNextBatch: () => void;
  onSelectAd: (adItem: SideAdRailCommercial) => void;
}

/**
 * Persistent Live-Motion Video Slot:
 * Reuses the exact same <video> DOM node across product rotations (zero Chromium decoder churn)
 * while running a continuous auto-resume watchdog so ALL 3 side-rail product videos stay in motion 100% of the time.
 */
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

  // Swap source smoothly on the persistent <video> element and immediately start playback
  React.useEffect(() => {
    const el = vidRef.current;
    if (!el || !videoUrl) return;
    el.muted = true;
    el.defaultMuted = true;
    el.loop = true;
    ensurePlaying();
    const kick1 = window.setTimeout(ensurePlaying, 160);
    const kick2 = window.setTimeout(ensurePlaying, 700);
    // Watchdog: keep all 3 cards actively playing even if browser background-power-saver tries to pause an off-center video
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

  // Explicit buffer release ONLY when the entire side rail unmounts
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

  // Rotate all 3 playing product commercials to the next 3 platform deals every 22 seconds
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
              fontSize: 11.5,
              fontWeight: 800,
              color: '#CBD5E1',
              letterSpacing: '0.03em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            VibeLoop &amp; Bazaar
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

      {/* Sleek Dark-Glass 3-Product Stack — ALL 3 Cards Fit Above the Fold & Play Live Video Continuously */}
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
          if (!lp?.title) return null;
          const priceLabel = `$${Number(lp.priceUsd || 29.99).toFixed(2)}`;
          const isBazaarEat = String(lp.brand || '').toUpperCase() === 'BAZAAR EAT';
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={`rail-slot-${idx}`}
              className="vl-side-ad-card"
              onClick={() => onSelectAd(adItem)}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx((cur) => (cur === idx ? null : cur))}
              title={`Shop on VibeLoop & Sphera Bazaar: ${lp.title} (${priceLabel})`}
              style={{
                flex: minHeight ? '1 1 0' : undefined,
                borderRadius: 12,
                overflow: 'hidden',
                background: '#0B0F1B',
                border: isHovered ? '1.5px solid rgba(52, 211, 153, 0.85)' : '1px solid rgba(52, 211, 153, 0.32)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                transition: 'border-color 150ms ease, transform 150ms ease',
              }}
            >
              {/* Crisp Full-Bleed HD Live-Motion Product Video + High-Res Studio Product Cutout */}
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
                <SideRailAdVideo
                  videoUrl={adItem.videoUrl}
                  poster={adItem.coverUrl || lp.imageUrl || undefined}
                  onPlaybackFailed={onNextBatch}
                />
                {lp.imageUrl && lp.imageUrl !== adItem.coverUrl && (
                  <img
                    className="vl-side-ad-cutout"
                    src={lp.imageUrl}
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
              </div>

              {/* Compact High-Contrast Title + Single-Row Price & Shop Pill */}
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
                  <span style={{ fontSize: 13.5, fontWeight: 900, color: '#34D399' }}>
                    {priceLabel}
                  </span>
                  <span
                    style={{
                      padding: '3.5px 10px',
                      borderRadius: 999,
                      background: isBazaarEat ? '#EA580C' : '#10B981',
                      color: isBazaarEat ? '#FFFFFF' : '#022C22',
                      fontSize: 10.5,
                      fontWeight: 900,
                    }}
                  >
                    {isBazaarEat ? 'Order →' : 'Shop →'}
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
