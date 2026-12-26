'use client';

import React from 'react';
import {
  formatAdCtaLabel,
  formatAdPriceLabel,
  resolveAdPillar,
  resolveAdPillarBadge,
} from '@/lib/universal-platform-ad-catalog';
import { upgradeToFastStartUrl } from '@/lib/faststart-video-upgrades';
import { attachVideoFreezeWatchdog } from '@/lib/video-playback-resilience';

export interface SideAdRailCommercial {
  id: string;
  videoUrl: string;
  coverUrl?: string | null;
  hasDedicatedMotionVideo?: boolean;
  pillar?: 'bazaar' | 'bazaar_eat' | 'music_books';
  isSimilarProductMatch?: boolean;
  buyOursPitch?: string;
  shortRailHeader?: string;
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
  /** Pause side-rail motion while a full-stage Ad Break is playing to give 100% bandwidth & decoder priority to the active ad */
  pauseMotion?: boolean;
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

const SideRailAdVideo = React.memo(function SideRailAdVideo({
  videoUrl,
  poster,
  paused = false,
  slotIndex = 0,
  onPlaybackFailed,
}: {
  videoUrl: string;
  poster?: string;
  paused?: boolean;
  slotIndex?: number;
  onPlaybackFailed?: () => void;
}) {
  const vidRef = React.useRef<HTMLVideoElement | null>(null);
  const pausedRef = React.useRef(paused);
  const onFailedRef = React.useRef(onPlaybackFailed);
  pausedRef.current = paused;
  onFailedRef.current = onPlaybackFailed;

  const fastUrl = upgradeToFastStartUrl(videoUrl);

  const ensurePlaying = React.useCallback(() => {
    const el = vidRef.current;
    if (!el || pausedRef.current || document.hidden) return;
    el.muted = true;
    el.defaultMuted = true;
    el.loop = true;
    if (el.paused) {
      el.play().catch(() => {});
    }
  }, []);

  React.useEffect(() => {
    const el = vidRef.current;
    if (!el || !fastUrl) return;
    el.muted = true;
    el.defaultMuted = true;
    el.loop = true;

    if (paused) {
      if (!el.paused) {
        try {
          el.pause();
        } catch {}
      }
      return;
    }

    // Stagger start slightly across the 3 side-rail slots so all 3 decoders don't spike simultaneously
    const staggerMs = Math.min(600, Math.max(0, slotIndex) * 200);
    const kick1 = window.setTimeout(ensurePlaying, staggerMs);
    const kick2 = window.setTimeout(ensurePlaying, staggerMs + 650);

    const stopWatchdog = attachVideoFreezeWatchdog(() => vidRef.current, {
      shouldBePlaying: () => !pausedRef.current && !document.hidden,
      forceMuted: true,
      softNudgeMs: 2600,
      hardReloadMs: 5600,
      giveUpMs: 9500,
      onUnrecoverableStall: () => {
        onFailedRef.current?.();
      },
    });

    const onVis = () => {
      if (!document.hidden && !pausedRef.current) ensurePlaying();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearTimeout(kick1);
      window.clearTimeout(kick2);
      stopWatchdog();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [fastUrl, paused, slotIndex, ensurePlaying]);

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
      src={fastUrl}
      poster={poster}
      autoPlay={!paused}
      loop
      muted
      playsInline
      preload={paused ? 'metadata' : 'auto'}
      onLoadedData={ensurePlaying}
      onCanPlay={ensurePlaying}
      onPause={() => {
        if (!document.hidden && !pausedRef.current) {
          window.setTimeout(ensurePlaying, 120);
        }
      }}
      onEnded={() => {
        const el = vidRef.current;
        if (el && !pausedRef.current) {
          try {
            el.currentTime = 0;
            el.play().catch(() => {});
          } catch {}
        }
      }}
      onError={() => {
        onFailedRef.current?.();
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
});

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
  pauseMotion = false,
  minHeight,
  maxHeight,
  width = 320,
  stickyTop = 76,
  dataAttrName = 'data-vl-yt-side-ad-rail',
  onNextBatch,
  onSelectAd,
}: VibeLoopSideAdRailProps) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const onNextBatchRef = React.useRef(onNextBatch);
  onNextBatchRef.current = onNextBatch;
  const pauseMotionRef = React.useRef(pauseMotion);
  pauseMotionRef.current = pauseMotion;
  const adsKey = ads.map((a) => a.id).join('|');
  const stableNextBatch = React.useCallback(() => {
    onNextBatchRef.current();
  }, []);

  // Rotate all 3 platform spotlights every 22 seconds across Bazaar, Bazaar Eat, and Music & Books
  // Uses stable refs so parent timeupdate re-renders never tear down and restart the timer!
  React.useEffect(() => {
    if (!adsKey) return;
    const t = window.setInterval(() => {
      if (!document.hidden && !pauseMotionRef.current) {
        onNextBatchRef.current();
      }
    }, 22000);
    return () => window.clearInterval(t);
  }, [adsKey]);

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
            title={
              ads.find((a) => a.isSimilarProductMatch)?.buyOursPitch ||
              'VibeLoop & Sphera Bazaar · Bazaar Eat · Music & Books'
            }
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: ads.some((a) => a.isSimilarProductMatch) ? '#6EE7B7' : '#CBD5E1',
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {ads.find((a) => a.isSimilarProductMatch)?.shortRailHeader ||
              'Bazaar · Eat · Music & Books'}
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
          const isSimilar = Boolean(adItem.isSimilarProductMatch);
          const baseCta = formatAdCtaLabel(lp);
          const ctaLabel = isSimilar
            ? pillar === 'bazaar_eat'
              ? 'Order Ours →'
              : pillar === 'music_books'
                ? baseCta
                : 'Buy Ours →'
            : baseCta;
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
              title={
                isSimilar
                  ? `${adItem.buyOursPitch || 'Similar to this video — Buy Ours on Sphera Bazaar'} · ${lp.title} (${priceLabel})`
                  : `${pillarBadge}: ${lp.title} (${priceLabel})`
              }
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
                      paused={pauseMotion}
                      slotIndex={idx}
                      onPlaybackFailed={stableNextBatch}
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

                {/* Top-Left Pillar / Similar-Product Match Tag (Small & Clean — Never Obscures Product) */}
                <span
                  style={{
                    position: 'absolute',
                    left: 6,
                    top: 6,
                    zIndex: 2,
                    padding: '2px 7px',
                    borderRadius: 999,
                    background: isSimilar ? 'rgba(6, 78, 59, 0.9)' : 'rgba(8, 12, 24, 0.82)',
                    border: isSimilar
                      ? '1px solid rgba(52, 211, 153, 0.72)'
                      : '1px solid rgba(148, 163, 184, 0.32)',
                    color: isSimilar ? '#A7F3D0' : '#F1F5F9',
                    fontSize: 9.5,
                    fontWeight: 800,
                    maxWidth: '82%',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    pointerEvents: 'none',
                  }}
                >
                  {isSimilar ? '✨ Similar · Buy Ours' : pillarBadge}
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
