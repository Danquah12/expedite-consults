'use client';

import React, { useEffect, useRef } from 'react';
import { OMNI_WAVE2_VIDEOS } from '@/lib/omni-wave2-videos';
import { upgradeToFastStartUrl } from '@/lib/faststart-video-upgrades';
import { attachVideoFreezeWatchdog } from '@/lib/video-playback-resilience';

/**
 * 100% Video-Only Fallback Commercial Player:
 * Guarantees that even if any legacy ad fallback path invokes `VibeLoopStageShowcaseSpot`,
 * it ALWAYS plays a real full-motion `<video>` commercial — NEVER a static picture!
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
  const vidRef = useRef<HTMLVideoElement | null>(null);
  const onEndedRef = useRef(onEnded);
  const onTimeTickRef = useRef(onTimeTick);
  onEndedRef.current = onEnded;
  onTimeTickRef.current = onTimeTick;

  const videoSrc = upgradeToFastStartUrl(String(adClip?.videoUrl || OMNI_WAVE2_VIDEOS[0]?.videoUrl || ''));
  const poster = String(adClip?.coverUrl || adClip?.linkedProduct?.imageUrl || '');

  useEffect(() => {
    const el = vidRef.current;
    if (!el || !videoSrc) return;
    el.muted = Boolean(muted || compact || !active);
    if (active) {
      el.play().catch(() => {
        el.muted = true;
        el.play().catch(() => {});
      });
    } else {
      el.pause();
    }
    if (!active) return;
    return attachVideoFreezeWatchdog(() => vidRef.current, {
      shouldBePlaying: () => Boolean(active),
      forceMuted: Boolean(muted || compact),
      onUnrecoverableStall: () => {
        if (!compact) onEndedRef.current?.();
      },
    });
  }, [videoSrc, muted, compact, active]);

  return (
    <video
      ref={vidRef}
      src={videoSrc}
      poster={poster || undefined}
      autoPlay={active}
      loop={compact}
      muted={muted || compact || !active}
      playsInline
      preload="auto"
      onTimeUpdate={(e) => {
        if (compact) return;
        const v = e.currentTarget;
        const totalMs = Math.max(5000, Math.round((Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 10) * 1000));
        const elapsedMs = Math.min(totalMs, Math.round(v.currentTime * 1000));
        onTimeTickRef.current?.(elapsedMs, totalMs);
      }}
      onEnded={() => {
        if (!compact) onEndedRef.current?.();
      }}
      onError={() => {
        if (!compact) onEndedRef.current?.();
      }}
      style={{
        width: '100%',
        height: '100%',
        objectFit: compact ? 'cover' : 'contain',
        background: '#050814',
        display: 'block',
      }}
    />
  );
}
