'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  computeCompositePreview,
  type VideoEffectsConfig,
  type VideoTextOverlay,
} from '@/lib/video-effects';
import VideoEffectsLayer from '@/app/components/VideoEffectsLayer';

/**
 * Shared-link player: when the video finishes, show the VibeLoop signature end card
 * (logo + @creator + "Watch & Create on VibeLoop") instead of looping/freezing.
 */
export default function EndCardVideo({
  src,
  handle,
  videoId,
  maxHeight = 620,
  poster,
  filterPreset,
  effectsConfig,
  textOverlay,
  voiceoverUrl,
  originalVolume = 1,
  voiceoverVolume = 1,
  durationSec = 15,
}: {
  src: string;
  handle: string;
  videoId: string;
  maxHeight?: number;
  poster?: string | null;
  filterPreset?: string | null;
  effectsConfig?: VideoEffectsConfig | null;
  textOverlay?: VideoTextOverlay | null;
  voiceoverUrl?: string | null;
  originalVolume?: number;
  voiceoverVolume?: number;
  durationSec?: number;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const voRef = useRef<HTMLAudioElement | null>(null);
  const [ended, setEnded] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (ref.current) {
      ref.current.volume = Math.min(1, Math.max(0, originalVolume));
      ref.current.playbackRate = effectsConfig?.playbackRate || 1;
    }
    if (voRef.current) voRef.current.volume = Math.min(1, Math.max(0, voiceoverVolume));
  }, [originalVolume, voiceoverVolume, effectsConfig?.playbackRate]);

  const comp = computeCompositePreview(effectsConfig, filterPreset, {
    elapsedSec,
    durationSec: Math.max(1, durationSec),
  });

  const replay = () => {
    setEnded(false);
    setElapsedSec(0);
    const el = ref.current;
    if (el) {
      el.currentTime = 0;
      el.playbackRate = effectsConfig?.playbackRate || 1;
      el.play().catch(() => {});
    }
    if (voRef.current) {
      voRef.current.currentTime = 0;
      voRef.current.play().catch(() => {});
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', overflow: 'hidden' }}>
      <video
        ref={ref}
        src={src}
        poster={poster || undefined}
        controls
        autoPlay
        playsInline
        onTimeUpdate={(e) => setElapsedSec(e.currentTarget.currentTime || 0)}
        onEnded={() => {
          voRef.current?.pause();
          setEnded(true);
        }}
        onPlay={() => {
          setEnded(false);
          if (ref.current) {
            ref.current.playbackRate = effectsConfig?.playbackRate || 1;
          }
          if (voRef.current) {
            voRef.current.currentTime = ref.current?.currentTime || 0;
            voRef.current.play().catch(() => {});
          }
        }}
        onPause={() => voRef.current?.pause()}
        onVolumeChange={() => {
          if (voRef.current && ref.current) voRef.current.muted = ref.current.muted;
        }}
        style={{
          width: '100%',
          maxHeight,
          objectFit: 'contain',
          display: 'block',
          margin: '0 auto',
          background: '#000',
          filter: comp.cssFilter,
          transform: comp.cssTransform,
        }}
      />
      {voiceoverUrl && <audio ref={voRef} src={voiceoverUrl} preload="auto" />}
      {!ended && (
        <VideoEffectsLayer
          effectsConfig={effectsConfig}
          filterPreset={filterPreset}
          textOverlay={textOverlay}
          elapsedSec={elapsedSec}
          durationSec={Math.max(1, durationSec)}
          videoElRef={ref}
        />
      )}
      {ended && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 50% 42%, rgba(116, 102, 245,0.22) 0%, rgba(0,0,0,0.96) 55%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            textAlign: 'center',
            padding: 16,
          }}
        >
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: 20,
              background: '#7466F5',
              color: '#FFFFFF',
              fontSize: 46,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            V
          </div>
          <div style={{ fontSize: 30, fontWeight: 900, color: '#FAFAFA' }}>VibeLoop</div>
          <div
            style={{
              padding: '7px 18px',
              borderRadius: 999,
              border: '1.5px solid rgba(116, 102, 245,0.55)',
              background: 'rgba(116, 102, 245,0.14)',
              color: '#9D95FF',
              fontWeight: 800,
              fontSize: 16,
            }}
          >
            {handle}
          </div>
          <div style={{ fontSize: 13, color: '#A8AEC2', fontWeight: 600 }}>
            Watch &amp; Create on VibeLoop
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              onClick={replay}
              style={{
                padding: '9px 18px',
                borderRadius: 10,
                border: '1px solid #3F3F46',
                background: 'transparent',
                color: '#FAFAFA',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              ↻ Replay
            </button>
            <Link
              href={`/?v=${encodeURIComponent(videoId)}`}
              style={{
                padding: '9px 18px',
                borderRadius: 10,
                background: '#7466F5',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: 13,
                textDecoration: 'none',
              }}
            >
              Watch more on VibeLoop →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
