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

function SideRailAdVideo({
  videoUrl,
  poster,
  isPlaying,
  onSpotEnded,
  onPlaybackFailed,
}: {
  videoUrl: string;
  poster?: string;
  isPlaying: boolean;
  onSpotEnded?: () => void;
  onPlaybackFailed?: () => void;
}) {
  const vidRef = React.useRef<HTMLVideoElement | null>(null);

  const ensurePlaying = React.useCallback(() => {
    const el = vidRef.current;
    if (!el || !isPlaying) return;
    el.muted = true;
    el.defaultMuted = true;
    if (el.paused) {
      el.play().catch(() => {});
    }
  }, [isPlaying]);

  React.useEffect(() => {
    if (!isPlaying) return;
    ensurePlaying();
    const kickTimer = window.setTimeout(ensurePlaying, 240);
    return () => {
      window.clearTimeout(kickTimer);
      // Explicitly release Chromium hardware video decoder & GPU buffer on unmount / source swap to prevent tab OOM!
      const el = vidRef.current;
      if (el) {
        try {
          el.pause();
          el.removeAttribute('src');
          el.load();
        } catch {}
      }
    };
  }, [videoUrl, isPlaying, ensurePlaying]);

  if (!isPlaying) {
    return poster ? (
      <img
        src={poster}
        alt=""
        loading="lazy"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    ) : null;
  }

  return (
    <video
      ref={vidRef}
      src={videoUrl}
      poster={poster}
      autoPlay
      muted
      playsInline
      preload="metadata"
      onLoadedData={ensurePlaying}
      onCanPlay={ensurePlaying}
      onEnded={() => {
        if (onSpotEnded) {
          onSpotEnded();
        } else {
          const el = vidRef.current;
          if (el) {
            try {
              el.currentTime = 0;
              el.play().catch(() => {});
            } catch {}
          }
        }
      }}
      onError={() => {
        onPlaybackFailed?.();
      }}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        display: 'block',
      }}
    />
  );
}

export function VibeLoopSideAdRail({
  ads,
  isPlaying = true,
  minHeight,
  maxHeight,
  width = 320,
  stickyTop = 76,
  dataAttrName = 'data-vl-yt-side-ad-rail',
  onNextBatch,
  onSelectAd,
}: VibeLoopSideAdRailProps) {
  const [activeSpotIdx, setActiveSpotIdx] = React.useState(0);
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  const adsKey = ads.map((a) => a.id).join('|');
  React.useEffect(() => {
    setActiveSpotIdx(0);
  }, [adsKey]);

  const advanceSpotlight = React.useCallback(() => {
    if (!ads || ads.length === 0) return;
    setActiveSpotIdx((prev) => {
      if (prev + 1 < ads.length) {
        return prev + 1;
      }
      // After all 3 visible product commercials finish playing, rotate to the next 3 platform products!
      window.setTimeout(() => {
        onNextBatch();
      }, 0);
      return 0;
    });
  }, [ads, onNextBatch]);

  // Safety fallback timer (14s per spotlight card) so rotation continues smoothly even if a browser throttles <video>
  React.useEffect(() => {
    if (!isPlaying || !ads || ads.length === 0) return;
    const t = window.setTimeout(advanceSpotlight, 14000);
    return () => window.clearTimeout(t);
  }, [isPlaying, activeSpotIdx, adsKey, advanceSpotlight, ads]);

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
        padding: 12,
        borderRadius: 18,
        background: '#121726',
        border: '1px solid #26314E',
        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.5)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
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

      {/* Sleek Dark-Glass 3-Product Stack */}
      <div
        className="vl-side-ad-rail-cards"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          minHeight: 0,
        }}
      >
        {ads.map((adItem, idx) => {
          const lp = adItem.linkedProduct;
          if (!lp?.title) return null;
          const priceLabel = `$${Number(lp.priceUsd || 29.99).toFixed(2)}`;
          const isBazaarEat = String(lp.brand || '').toUpperCase() === 'BAZAAR EAT';
          const isSpotActive =
            isPlaying && (hoveredIdx !== null ? hoveredIdx === idx : activeSpotIdx === idx);

          return (
            <div
              key={String(adItem.id || idx)}
              className="vl-side-ad-card"
              onClick={() => onSelectAd(adItem)}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx((cur) => (cur === idx ? null : cur))}
              title={`Shop on VibeLoop & Sphera Bazaar: ${lp.title} (${priceLabel})`}
              style={{
                flex: minHeight ? '1 1 0' : undefined,
                borderRadius: 14,
                overflow: 'hidden',
                background: '#0B0F1B',
                border: isSpotActive ? '1.5px solid rgba(52, 211, 153, 0.72)' : '1px solid #232D46',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                transition: 'border-color 150ms ease, transform 150ms ease',
              }}
            >
              {/* Crisp Uncropped Live-Motion Product Preview + Studio Product Cutout */}
              <div
                className="vl-side-ad-media"
                style={{
                  position: 'relative',
                  width: '100%',
                  flex: minHeight ? '1 1 0' : undefined,
                  height: minHeight ? undefined : 156,
                  minHeight: minHeight ? 156 : undefined,
                  background: 'radial-gradient(circle at 50% 45%, #11192E 0%, #060913 78%)',
                  overflow: 'hidden',
                }}
              >
                <SideRailAdVideo
                  videoUrl={adItem.videoUrl}
                  poster={adItem.coverUrl || lp.imageUrl || undefined}
                  isPlaying={isSpotActive}
                  onSpotEnded={advanceSpotlight}
                  onPlaybackFailed={advanceSpotlight}
                />
                {lp.imageUrl && (
                  <img
                    className="vl-side-ad-cutout"
                    src={lp.imageUrl}
                    alt={lp.title}
                    style={{
                      position: 'absolute',
                      right: 8,
                      bottom: 8,
                      width: 48,
                      height: 48,
                      borderRadius: 10,
                      objectFit: 'contain',
                      background: '#FFFFFF',
                      padding: 3,
                      border: '1.5px solid rgba(52, 211, 153, 0.85)',
                      boxShadow: '0 6px 16px rgba(0, 0, 0, 0.7)',
                    }}
                  />
                )}
              </div>

              {/* Clean Single-Price Footer */}
              <div
                style={{
                  padding: '9px 11px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: '#F8FAFC',
                    lineHeight: 1.3,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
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
                  <span style={{ fontSize: 14, fontWeight: 900, color: '#6EE7B7' }}>
                    {priceLabel}
                  </span>
                  <span
                    style={{
                      padding: '5px 11px',
                      borderRadius: 999,
                      background: isBazaarEat ? '#EA580C' : '#10B981',
                      color: isBazaarEat ? '#FFFFFF' : '#022C22',
                      fontSize: 11,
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
