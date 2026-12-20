'use client';

import React, { useEffect, useRef } from 'react';
import {
  resolveAdPillar,
  resolveAdPillarBadge,
} from '@/lib/universal-platform-ad-catalog';

/**
 * Crisp Animated High-Resolution Studio Showcase for Ad Breaks & In-Player Corner Cards
 * when an offering is one of the 650+ Bazaar / Bazaar Eat / Music & Books catalog items
 * without a dedicated zero-text 1080p MP4.
 *
 * Keeps 85%+ of the viewport pure, unobstructed high-resolution product/dish/book-cover
 * imagery so mobile & iPhone viewers see the offering with crystal clarity.
 */
export function VibeLoopStageShowcaseSpot({
  adClip,
  muted = false,
  active = true,
  compact = false,
  onTimeTick,
  onEnded,
}: {
  adClip: any;
  muted?: boolean;
  active?: boolean;
  compact?: boolean;
  onTimeTick?: (elapsedMs: number, totalMs: number) => void;
  onEnded?: () => void;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onEndedRef = useRef(onEnded);
  const onTimeTickRef = useRef(onTimeTick);
  onEndedRef.current = onEnded;
  onTimeTickRef.current = onTimeTick;

  const lp = adClip?.linkedProduct || adClip || {};
  const imageUrl = String(lp.imageUrl || adClip?.coverUrl || '');
  const pillar = resolveAdPillar(lp);
  const badgeText = resolveAdPillarBadge(lp);
  const durationMs = Math.max(6000, Math.min(14000, Math.round(Number(adClip?.duration || 9) * 1000)));
  const audioUrl = !compact ? String(adClip?.showcaseAudioUrl || '') : '';

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !audioUrl) return;
    el.muted = Boolean(muted || !active);
    el.volume = 0.45;
    if (active && !muted) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
    return () => {
      try {
        el.pause();
      } catch {}
    };
  }, [audioUrl, muted, active, adClip?.id]);

  useEffect(() => {
    if (!active || compact) return;
    const startedAt = performance.now();
    onTimeTickRef.current?.(0, durationMs);
    const interval = window.setInterval(() => {
      const elapsed = Math.min(durationMs, Math.round(performance.now() - startedAt));
      onTimeTickRef.current?.(elapsed, durationMs);
      if (elapsed >= durationMs) {
        window.clearInterval(interval);
        onEndedRef.current?.();
      }
    }, 200);
    return () => window.clearInterval(interval);
  }, [active, compact, durationMs, adClip?.id]);

  const accentBorder =
    pillar === 'bazaar_eat'
      ? 'rgba(249, 115, 22, 0.78)'
      : pillar === 'music_books'
        ? 'rgba(192, 132, 252, 0.78)'
        : 'rgba(52, 211, 153, 0.78)';

  const badgeBg =
    pillar === 'bazaar_eat'
      ? 'rgba(154, 52, 18, 0.90)'
      : pillar === 'music_books'
        ? 'rgba(107, 33, 168, 0.90)'
        : 'rgba(6, 78, 59, 0.90)';

  return (
    <div
      data-vl-studio-showcase-spot="true"
      data-vl-ad-pillar={pillar}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#060A16',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <style>{`
        @keyframes vlStudioKenBurns {
          0% { transform: scale(1) translateY(0px); }
          50% { transform: scale(1.045) translateY(-2px); }
          100% { transform: scale(1) translateY(0px); }
        }
      `}</style>

      {audioUrl && !compact && (
        <audio ref={audioRef} src={audioUrl} loop muted={muted || !active} preload="none" />
      )}

      {/* Soft Ambient Color-Matched Backdrop */}
      {imageUrl && (
        <img
          src={imageUrl}
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: -18,
            width: 'calc(100% + 36px)',
            height: 'calc(100% + 36px)',
            objectFit: 'cover',
            filter: 'blur(26px) saturate(1.25) brightness(0.38)',
            transform: 'scale(1.12)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Subtle Vignette for Crisp Contrast */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 48%, rgba(15, 23, 42, 0.12) 0%, rgba(5, 8, 20, 0.76) 88%)',
          pointerEvents: 'none',
        }}
      />

      {/* Unobstructed High-Resolution Hero Product / Restaurant Dish / Book Cover */}
      {imageUrl && (
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            width: compact ? '84%' : 'min(74%, 440px)',
            height: compact ? '82%' : '68%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            animation: 'vlStudioKenBurns 8.5s ease-in-out infinite',
          }}
        >
          <img
            src={imageUrl}
            alt={lp.title || 'Featured Offering'}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: pillar === 'bazaar_eat' ? 'cover' : 'contain',
              borderRadius: compact ? 10 : 16,
              background: pillar === 'bazaar' ? '#FFFFFF' : '#0F172A',
              padding: pillar === 'bazaar' ? (compact ? 4 : 10) : 0,
              border: `2px solid ${accentBorder}`,
              boxShadow: '0 18px 44px rgba(0, 0, 0, 0.72)',
            }}
          />
        </div>
      )}

      {/* Compact Non-Overlapping Pillar Pill (hidden in compact corner mode) */}
      {!compact && (
        <span
          className="vl-ad-break-verbose"
          style={{
            position: 'absolute',
            left: 14,
            top: 46,
            zIndex: 3,
            padding: '4px 10px',
            borderRadius: 999,
            background: badgeBg,
            border: `1px solid ${accentBorder}`,
            color: '#F8FAFC',
            fontSize: 10.5,
            fontWeight: 900,
            letterSpacing: '0.04em',
            pointerEvents: 'none',
            boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
          }}
        >
          {badgeText}
        </span>
      )}
    </div>
  );
}
