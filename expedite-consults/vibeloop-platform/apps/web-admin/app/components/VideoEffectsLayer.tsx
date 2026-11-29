'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  computeCompositePreview,
  drawArDescriptorOnCanvas,
  type PlacedSticker,
  type VideoEffectsConfig,
  type VideoTextOverlay,
} from '@/lib/video-effects';
import VideoTextOverlayBadge from './VideoTextOverlayBadge';

export interface VideoEffectsLayerProps {
  effectsConfig?: VideoEffectsConfig | null;
  filterPreset?: string | null;
  textOverlay?: VideoTextOverlay | null;
  elapsedSec?: number;
  durationSec?: number;
  compact?: boolean;
  videoElRef?: React.MutableRefObject<HTMLVideoElement | null>;
  selectedStickerId?: string | null;
  onSelectSticker?: (id: string) => void;
  onMoveSticker?: (id: string, xPct: number, yPct: number) => void;
}

export default function VideoEffectsLayer({
  effectsConfig,
  filterPreset,
  textOverlay,
  elapsedSec = 0,
  durationSec = 15,
  compact = false,
  videoElRef,
  selectedStickerId,
  onSelectSticker,
  onMoveSticker,
}: VideoEffectsLayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const arCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mirrorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const faceAnchorRef = useRef<{ xPct: number; yPct: number; widthPct: number } | null>(null);
  const [draggingStickerId, setDraggingStickerId] = useState<string | null>(null);

  const comp = computeCompositePreview(effectsConfig, filterPreset, {
    elapsedSec,
    durationSec: Math.max(1, durationSec),
  });

  // Live 30fps 2x / 4x Mirror Clone Split-Screen Canvas
  useEffect(() => {
    const mode = comp.mirrorMode;
    const canvas = mirrorCanvasRef.current;
    if (!mode || mode === 'none' || !canvas || !videoElRef?.current) return;

    let raf = 0;
    const renderMirror = () => {
      const vid = videoElRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx && vid && vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0) {
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(180, Math.round(rect.width || 360));
        const h = Math.max(260, Math.round(rect.height || 600));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        ctx.clearRect(0, 0, w, h);
        try {
          if (mode === '2x') {
            // Left normal half + Right mirrored half
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, w / 2, h);
            ctx.clip();
            ctx.drawImage(vid, 0, 0, w, h);
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.rect(w / 2, 0, w / 2, h);
            ctx.clip();
            ctx.translate(w, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(vid, 0, 0, w, h);
            ctx.restore();
          } else {
            // 4x Quad Kaleidoscope
            const hw = w / 2;
            const hh = h / 2;
            ctx.drawImage(vid, 0, 0, hw, hh);

            ctx.save();
            ctx.translate(w, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(vid, 0, 0, hw, hh);
            ctx.restore();

            ctx.save();
            ctx.translate(0, h);
            ctx.scale(1, -1);
            ctx.drawImage(vid, 0, 0, hw, hh);
            ctx.restore();

            ctx.save();
            ctx.translate(w, h);
            ctx.scale(-1, -1);
            ctx.drawImage(vid, 0, 0, hw, hh);
            ctx.restore();
          }
        } catch {
          // Cross-origin fallback draws glowing split grid dividers
        }
      }
      raf = requestAnimationFrame(renderMirror);
    };
    raf = requestAnimationFrame(renderMirror);
    return () => cancelAnimationFrame(raf);
  }, [comp.mirrorMode, videoElRef]);

  // Optional native browser FaceDetector tracking when an AR effect is active
  useEffect(() => {
    if (!comp.arOverlay || !videoElRef?.current) {
      faceAnchorRef.current = null;
      return;
    }
    const FaceDetectorCtor = typeof window !== 'undefined' ? (window as any).FaceDetector : null;
    if (!FaceDetectorCtor) return;

    let cancelled = false;
    let detector: any = null;
    try {
      detector = new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 1 });
    } catch {
      return;
    }

    const timer = setInterval(async () => {
      if (cancelled || !detector) return;
      const vid = videoElRef.current;
      if (!vid || vid.readyState < 2 || !vid.videoWidth || !vid.videoHeight) return;
      try {
        const faces = await detector.detect(vid);
        if (faces && faces.length > 0) {
          const box = faces[0].boundingBox;
          const xPct = ((box.x + box.width / 2) / vid.videoWidth) * 100;
          const yPct = ((box.y + box.height * 0.42) / vid.videoHeight) * 100;
          const widthPct = (box.width / vid.videoWidth) * 100;
          faceAnchorRef.current = {
            xPct: Math.min(85, Math.max(15, xPct)),
            yPct: Math.min(78, Math.max(14, yPct)),
            widthPct: Math.min(68, Math.max(20, widthPct)),
          };
        }
      } catch {}
    }, 380);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [Boolean(comp.arOverlay), videoElRef]);

  // Animate AR canvas smoothly when an AR effect is enabled
  useEffect(() => {
    const ar = comp.arOverlay;
    const canvas = arCanvasRef.current;
    if (!ar || !canvas) return;

    let raf = 0;
    const startMs = performance.now();
    const render = (now: number) => {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(180, Math.round(rect.width || 300));
        const h = Math.max(260, Math.round(rect.height || 500));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        ctx.clearRect(0, 0, w, h);
        const tSec = (now - startMs) / 1000;
        drawArDescriptorOnCanvas(ctx, w, h, tSec, ar, faceAnchorRef.current);
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [
    comp.arOverlay?.kind,
    comp.arOverlay?.color,
    comp.arOverlay?.scale,
    comp.arOverlay?.density,
    comp.arOverlay?.yOffsetPct,
  ]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingStickerId || !onMoveSticker || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = Math.min(90, Math.max(10, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.min(86, Math.max(14, ((e.clientY - rect.top) / rect.height) * 100));
    onMoveSticker(draggingStickerId, Number(xPct.toFixed(1)), Number(yPct.toFixed(1)));
  };

  const stickers = effectsConfig?.stickers || [];
  const hasAnything =
    comp.fadeBlackOpacity > 0.01 ||
    comp.flashWhiteOpacity > 0.01 ||
    comp.vignetteOpacity > 0.01 ||
    comp.softGlowOpacity > 0.01 ||
    comp.portraitBlurPx > 0.2 ||
    comp.glitchIntensity > 0.01 ||
    comp.grainIntensity > 0.01 ||
    comp.mirrorMode !== 'none' ||
    comp.vhsHud ||
    comp.animeInkIntensity > 0.01 ||
    Boolean(comp.backdropAura) ||
    Boolean(comp.arOverlay) ||
    stickers.length > 0 ||
    Boolean(textOverlay?.text);

  if (!hasAnything) return null;

  const auraGradient = comp.backdropAura
    ? comp.backdropAura.scene === 'aurora'
      ? `radial-gradient(ellipse 52% 60% at 50% 45%, rgba(0,0,0,0) 40%, rgba(16,185,129,${(
          0.55 * comp.backdropAura.strength
        ).toFixed(2)}) 82%, rgba(56,189,248,${(0.65 * comp.backdropAura.strength).toFixed(2)}) 100%)`
      : comp.backdropAura.scene === 'sunset_loft'
      ? `radial-gradient(ellipse 52% 60% at 50% 45%, rgba(0,0,0,0) 40%, rgba(249,115,22,${(
          0.52 * comp.backdropAura.strength
        ).toFixed(2)}) 85%, rgba(225,29,72,${(0.6 * comp.backdropAura.strength).toFixed(2)}) 100%)`
      : comp.backdropAura.scene === 'studio_bokeh'
      ? `radial-gradient(ellipse 48% 56% at 50% 44%, rgba(0,0,0,0) 36%, rgba(8,10,18,${(
          0.84 * comp.backdropAura.strength
        ).toFixed(2)}) 100%)`
      : comp.backdropAura.scene === 'green_screen_studio'
      ? `radial-gradient(ellipse 50% 58% at 50% 44%, rgba(0,0,0,0) 38%, rgba(34,197,94,${(
          0.62 * comp.backdropAura.strength
        ).toFixed(2)}) 82%, rgba(21,128,61,${(0.75 * comp.backdropAura.strength).toFixed(2)}) 100%)`
      : comp.backdropAura.scene === 'tropical_beach'
      ? `radial-gradient(ellipse 52% 60% at 50% 45%, rgba(0,0,0,0) 38%, rgba(14,165,233,${(
          0.58 * comp.backdropAura.strength
        ).toFixed(2)}) 80%, rgba(250,204,21,${(0.64 * comp.backdropAura.strength).toFixed(2)}) 100%)`
      : comp.backdropAura.scene === 'executive_newsroom'
      ? `radial-gradient(ellipse 50% 58% at 50% 44%, rgba(0,0,0,0) 38%, rgba(30,58,138,${(
          0.72 * comp.backdropAura.strength
        ).toFixed(2)}) 82%, rgba(239,68,68,${(0.55 * comp.backdropAura.strength).toFixed(2)}) 100%)`
      : `radial-gradient(ellipse 52% 60% at 50% 45%, rgba(0,0,0,0) 38%, rgba(116,102,245,${(
          0.58 * comp.backdropAura.strength
        ).toFixed(2)}) 82%, rgba(33,201,183,${(0.62 * comp.backdropAura.strength).toFixed(2)}) 100%)`
    : undefined;

  return (
    <div
      ref={containerRef}
      onPointerMove={draggingStickerId ? handlePointerMove : undefined}
      onPointerUp={draggingStickerId ? () => setDraggingStickerId(null) : undefined}
      onPointerLeave={draggingStickerId ? () => setDraggingStickerId(null) : undefined}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 17,
        pointerEvents: draggingStickerId ? 'auto' : 'none',
        overflow: 'hidden',
      }}
    >
      {/* AI Virtual Backdrop Scene Aura */}
      {auraGradient && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: auraGradient,
            mixBlendMode: comp.backdropAura?.scene === 'studio_bokeh' ? 'normal' : 'screen',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Portrait Edge Depth Blur */}
      {comp.portraitBlurPx > 0.2 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backdropFilter: `blur(${comp.portraitBlurPx.toFixed(1)}px)`,
            WebkitBackdropFilter: `blur(${comp.portraitBlurPx.toFixed(1)}px)`,
            maskImage:
              'radial-gradient(ellipse 46% 54% at 50% 44%, transparent 52%, rgba(0,0,0,0.95) 88%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 46% 54% at 50% 44%, transparent 52%, rgba(0,0,0,0.95) 88%)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Beauty Soft Skin Glow */}
      {comp.softGlowOpacity > 0.01 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle at 50% 38%, rgba(255,236,226,${(
              comp.softGlowOpacity * 0.45
            ).toFixed(2)}) 0%, rgba(255,220,240,${(comp.softGlowOpacity * 0.18).toFixed(
              2
            )}) 48%, transparent 78%)`,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* AI Anime / Comic Halftone Ink Lines */}
      {comp.animeInkIntensity > 0.01 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: Number((comp.animeInkIntensity * 0.28).toFixed(2)),
            backgroundImage:
              'radial-gradient(rgba(16,19,29,0.75) 1px, transparent 1px), linear-gradient(to bottom, rgba(116,102,245,0.14), rgba(251,113,133,0.14))',
            backgroundSize: '5px 5px, 100% 100%',
            mixBlendMode: 'overlay',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* RGB Glitch Scanlines */}
      {comp.glitchIntensity > 0.01 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `repeating-linear-gradient(0deg, rgba(33,201,183,${(
              0.11 * comp.glitchIntensity
            ).toFixed(2)}) 0px, rgba(33,201,183,0) 2px, rgba(251,113,133,${(
              0.11 * comp.glitchIntensity
            ).toFixed(2)}) 4px, transparent 7px)`,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* 35mm Cinema Grain */}
      {comp.grainIntensity > 0.01 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: Number((comp.grainIntensity * 0.32).toFixed(2)),
            backgroundImage:
              'repeating-radial-gradient(circle at 17% 32%, rgba(255,255,255,0.22) 0, rgba(0,0,0,0.22) 1px, transparent 2px)',
            backgroundSize: '6px 6px',
            mixBlendMode: 'overlay',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* 2x / 4x Mirror Clone Split-Screen Overlay */}
      {comp.mirrorMode !== 'none' && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
          }}
        >
          <canvas
            ref={mirrorCanvasRef}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
            }}
          />
          {/* Crisp Neon Split Grid Hairlines + Mirror Prism Reflection */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: '50%',
              width: 2,
              background: 'linear-gradient(180deg, #21C9B7, #7466F5, #F43F5E)',
              boxShadow: '0 0 12px rgba(33, 201, 183, 0.85)',
            }}
          />
          {comp.mirrorMode === '4x' && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '50%',
                height: 2,
                background: 'linear-gradient(90deg, #21C9B7, #7466F5, #F43F5E)',
                boxShadow: '0 0 12px rgba(116, 102, 245, 0.85)',
              }}
            />
          )}
          <div
            style={{
              position: 'absolute',
              top: 56,
              right: 12,
              padding: '2px 8px',
              borderRadius: 6,
              background: 'rgba(16, 19, 29, 0.78)',
              border: '1px solid rgba(33, 201, 183, 0.55)',
              color: '#5EEAD4',
              fontSize: 10,
              fontWeight: 900,
              letterSpacing: 0.5,
            }}
          >
            🪞 {comp.mirrorMode.toUpperCase()} MIRROR SPLIT
          </div>
        </div>
      )}

      {/* VHS 1998 Camcorder Timestamp & Viewfinder HUD */}
      {comp.vhsHud && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            fontFamily: '"Courier New", Courier, monospace',
            color: '#FFFFFF',
            textShadow: '1px 1px 0 #000, -1px -1px 0 #000',
          }}
        >
          {/* VHS Horizontal Tracking Glitch Bar */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${((elapsedSec * 28) % 88) + 6}%`,
              height: 6,
              background:
                'linear-gradient(90deg, rgba(255,255,255,0.28), rgba(33,201,183,0.22), rgba(244,63,94,0.25))',
              mixBlendMode: 'screen',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 54,
              left: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              fontSize: compact ? 11 : 13,
              fontWeight: 900,
              letterSpacing: 1,
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: '#EF4444',
                boxShadow: '0 0 8px #EF4444',
                opacity: Math.floor(elapsedSec * 2) % 2 === 0 ? 1 : 0.25,
              }}
            />
            <span>REC · PLAY ► · SP</span>
          </div>
          <div
            style={{
              position: 'absolute',
              top: 54,
              right: 16,
              fontSize: compact ? 10 : 12,
              fontWeight: 900,
              letterSpacing: 1,
            }}
          >
            [▊▊▊] VHS-HQ
          </div>
          <div
            style={{
              position: 'absolute',
              bottom: 118,
              left: 16,
              fontSize: compact ? 11 : 13,
              fontWeight: 900,
              letterSpacing: 1.2,
            }}
          >
            {`TC 00:${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(
              Math.floor(elapsedSec % 60)
            ).padStart(2, '0')}:${String(Math.floor((elapsedSec % 1) * 30)).padStart(2, '0')}`}
          </div>
          <div
            style={{
              position: 'absolute',
              bottom: 118,
              right: 68,
              fontSize: compact ? 10 : 12,
              fontWeight: 900,
              color: '#FDE047',
              letterSpacing: 1,
            }}
          >
            AUG 24 1998
          </div>
        </div>
      )}

      {/* Lens Vignette */}
      {comp.vignetteOpacity > 0.01 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle at 50% 50%, transparent 42%, rgba(0,0,0,${comp.vignetteOpacity.toFixed(
              2
            )}) 100%)`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* 60fps AR Overlay Canvas */}
      {comp.arOverlay && (
        <canvas
          ref={arCanvasRef}
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Placed Stickers */}
      {stickers.map((stk) => {
        const editable = Boolean(onMoveSticker);
        const selected = selectedStickerId === stk.id;
        return (
          <div
            key={stk.id}
            onPointerDown={
              editable
                ? (e) => {
                    e.stopPropagation();
                    onSelectSticker?.(stk.id);
                    setDraggingStickerId(stk.id);
                  }
                : undefined
            }
            style={{
              position: 'absolute',
              left: `${stk.xPct}%`,
              top: `${stk.yPct}%`,
              transform: `translate(-50%, -50%) scale(${stk.scale})`,
              pointerEvents: editable ? 'auto' : 'none',
              cursor: editable ? 'grab' : 'default',
              userSelect: 'none',
              touchAction: 'none',
              padding: stk.label ? (compact ? '3px 8px' : '5px 11px') : 2,
              borderRadius: stk.label ? 999 : 10,
              background: stk.label ? 'rgba(16, 19, 29, 0.88)' : 'transparent',
              border: selected
                ? '2px dashed #21C9B7'
                : stk.label
                ? '1.5px solid #7466F5'
                : 'none',
              color: '#FFFFFF',
              fontWeight: 900,
              fontSize: stk.label ? (compact ? 10 : 12) : compact ? 24 : 34,
              lineHeight: 1.1,
              whiteSpace: 'nowrap',
              boxShadow: stk.label ? '0 6px 18px rgba(0,0,0,0.45)' : undefined,
              textShadow: stk.label ? undefined : '0 4px 12px rgba(0,0,0,0.55)',
            }}
          >
            {stk.label ? `${stk.emoji} ${stk.label}` : stk.emoji}
          </div>
        );
      })}

      {/* Headline Text Overlay */}
      <VideoTextOverlayBadge overlay={textOverlay} compact={compact} />

      {/* Entry/Exit Fade & Flash Transitions */}
      {comp.fadeBlackOpacity > 0.01 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: '#000000',
            opacity: Number(comp.fadeBlackOpacity.toFixed(2)),
            pointerEvents: 'none',
          }}
        />
      )}
      {comp.flashWhiteOpacity > 0.01 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: '#FFFFFF',
            opacity: Number(comp.flashWhiteOpacity.toFixed(2)),
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
}
