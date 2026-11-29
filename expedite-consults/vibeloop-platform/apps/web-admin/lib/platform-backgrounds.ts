'use client';

import { useCallback, useEffect, useState } from 'react';

export type BackgroundPresetId = 'none' | 'expedite_circuit' | 'expedite_shield' | 'custom';

export interface PlatformBackgroundPreset {
  id: Exclude<BackgroundPresetId, 'custom'>;
  label: string;
  shortLabel: string;
  description: string;
  imageUrl: string | null;
  bgColor: string;
}

export const PLATFORM_BACKGROUND_PRESETS: PlatformBackgroundPreset[] = [
  {
    id: 'none',
    label: 'Default VibeLoop Dark',
    shortLabel: 'Default Dark',
    description: 'Clean studio dark slate (#10131D)',
    imageUrl: null,
    bgColor: '#10131D',
  },
  {
    id: 'expedite_circuit',
    label: 'Expedite Consults — Circuit Tech',
    shortLabel: 'Expedite Circuit',
    description: 'Expedite Consults LLC digital circuit chevron backdrop',
    imageUrl: '/backgrounds/expedite-circuit.png',
    bgColor: '#030E24',
  },
  {
    id: 'expedite_shield',
    label: 'Expedite Consults — Cyber Shield',
    shortLabel: 'Expedite Shield',
    description: 'Expedite Consults LLC security padlock emblem backdrop',
    imageUrl: '/backgrounds/expedite-shield.png',
    bgColor: '#030C1D',
  },
];

export interface PlatformBackgroundState {
  presetId: BackgroundPresetId;
  customUrl: string;
  applyToPages: boolean;
  virtualCamEnabled: boolean;
  virtualCamExplicit?: boolean;
}

const STORAGE_KEY = 'vibeloop_platform_bg_v1';
const CHANGE_EVENT = 'vibeloop-bg-change';

let cachedViewerScope = 'default';

function scopedStorageKey(): string {
  return cachedViewerScope && cachedViewerScope !== 'default'
    ? `${STORAGE_KEY}:${cachedViewerScope}`
    : STORAGE_KEY;
}

export const DEFAULT_BG_STATE: PlatformBackgroundState = {
  presetId: 'none',
  customUrl: '',
  applyToPages: true,
  virtualCamEnabled: true,
  virtualCamExplicit: false,
};

export function readPlatformBackground(): PlatformBackgroundState {
  if (typeof window === 'undefined') return DEFAULT_BG_STATE;
  try {
    const raw =
      window.localStorage.getItem(scopedStorageKey()) ||
      window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BG_STATE;
    const parsed = JSON.parse(raw);
    const presetId: BackgroundPresetId = [
      'none',
      'expedite_circuit',
      'expedite_shield',
      'custom',
    ].includes(parsed?.presetId)
      ? parsed.presetId
      : 'none';
    const hasExplicitToggle = parsed?.virtualCamExplicit === true;
    return {
      presetId,
      customUrl: typeof parsed?.customUrl === 'string' ? parsed.customUrl : '',
      applyToPages: parsed?.applyToPages !== false,
      virtualCamEnabled: hasExplicitToggle ? Boolean(parsed?.virtualCamEnabled) : true,
      virtualCamExplicit: hasExplicitToggle,
    };
  } catch {
    return DEFAULT_BG_STATE;
  }
}

export function writePlatformBackground(
  patch: Partial<PlatformBackgroundState>
): PlatformBackgroundState {
  const prev = readPlatformBackground();
  const next: PlatformBackgroundState = {
    ...prev,
    ...patch,
  };
  if (typeof window !== 'undefined') {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(scopedStorageKey(), serialized);
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {}
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: next }));
  }
  return next;
}

export function resolveActiveBackgroundUrl(state: PlatformBackgroundState): string | null {
  if (state.presetId === 'none') return null;
  if (state.presetId === 'custom') {
    return state.customUrl?.trim() ? state.customUrl.trim() : null;
  }
  const found = PLATFORM_BACKGROUND_PRESETS.find((p) => p.id === state.presetId);
  return found?.imageUrl || null;
}

export function resolveActiveBackgroundLabel(state: PlatformBackgroundState): string {
  if (state.presetId === 'custom') return 'Custom Backdrop';
  const found = PLATFORM_BACKGROUND_PRESETS.find((p) => p.id === state.presetId);
  return found?.shortLabel || 'Default Dark';
}

export function usePlatformBackground() {
  const [bgState, setBgState] = useState<PlatformBackgroundState>(DEFAULT_BG_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setBgState(readPlatformBackground());
    setHydrated(true);

    fetch('/api/v1/auth', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const uid = d?.authenticated && d?.user?.id ? String(d.user.id) : 'guest';
        if (cachedViewerScope !== uid) {
          cachedViewerScope = uid;
          window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
        } else {
          setBgState(readPlatformBackground());
        }
      })
      .catch(() => {});

    const onSync = () => {
      setBgState(readPlatformBackground());
    };
    window.addEventListener(CHANGE_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const updateBackground = useCallback((patch: Partial<PlatformBackgroundState>) => {
    const next = writePlatformBackground(patch);
    setBgState(next);
    return next;
  }, []);

  const activeImageUrl = resolveActiveBackgroundUrl(bgState);
  const activeLabel = resolveActiveBackgroundLabel(bgState);

  return {
    bgState,
    hydrated,
    activeImageUrl,
    activeLabel,
    updateBackground,
  };
}

/**
 * Draws an HTMLImageElement into a destination box using `object-fit: cover` (or `contain`).
 */
export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  box: { x: number; y: number; width: number; height: number },
  mode: 'cover' | 'contain' = 'cover'
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale =
    mode === 'cover'
      ? Math.max(box.width / iw, box.height / ih)
      : Math.min(box.width / iw, box.height / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = box.x + (box.width - dw) / 2;
  const dy = box.y + (box.height - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

let selfieSegScriptPromise: Promise<any> | null = null;

function ensureSelfieSegmentationClass(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if ((window as any).SelfieSegmentation) {
    return Promise.resolve((window as any).SelfieSegmentation);
  }
  if (selfieSegScriptPromise) return selfieSegScriptPromise;

  selfieSegScriptPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src =
      'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/selfie_segmentation.js';
    s.crossOrigin = 'anonymous';
    s.async = true;
    s.onload = () => {
      if ((window as any).SelfieSegmentation) {
        resolve((window as any).SelfieSegmentation);
      } else {
        reject(new Error('SelfieSegmentation did not attach to window'));
      }
    };
    s.onerror = () => {
      selfieSegScriptPromise = null;
      reject(new Error('Could not load MediaPipe SelfieSegmentation CDN script'));
    };
    document.head.appendChild(s);
  });

  return selfieSegScriptPromise;
}

/**
 * Real-time Zoom/Teams-style Virtual Camera Background Compositor.
 * Segments the speaker from their room webcam and composites them cleanly in front of
 * Expedite Consults LLC (or any custom studio backdrop).
 */
export class VirtualCameraCompositor {
  public readonly canvas: HTMLCanvasElement;
  public hasSegmentedFrame = false;
  private ctx: CanvasRenderingContext2D;
  private workCanvas: HTMLCanvasElement;
  private workCtx: CanvasRenderingContext2D;
  private bgLayerCanvas: HTMLCanvasElement;
  private bgLayerCtx: CanvasRenderingContext2D;
  private personCanvas: HTMLCanvasElement;
  private personCtx: CanvasRenderingContext2D;
  private maskSmallCanvas: HTMLCanvasElement;
  private maskSmallCtx: CanvasRenderingContext2D;
  private prevAlphaBuf: Float32Array;
  private erodedBuf: Float32Array;
  private maskInitialized = false;
  private segmenter: any = null;
  private bgImg: HTMLImageElement | null = null;
  private rafId: number | null = null;
  private busy = false;
  private disposed = false;
  private sourceVideo: HTMLVideoElement | null = null;

  private static readonly MASK_W = 256;
  private static readonly MASK_H = 144;

  constructor(width = 1280, height = 720) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    this.ctx = ctx;

    this.workCanvas = document.createElement('canvas');
    this.workCanvas.width = width;
    this.workCanvas.height = height;
    this.workCtx = this.workCanvas.getContext('2d')!;

    this.bgLayerCanvas = document.createElement('canvas');
    this.bgLayerCanvas.width = width;
    this.bgLayerCanvas.height = height;
    this.bgLayerCtx = this.bgLayerCanvas.getContext('2d')!;

    this.personCanvas = document.createElement('canvas');
    this.personCanvas.width = width;
    this.personCanvas.height = height;
    this.personCtx = this.personCanvas.getContext('2d')!;

    this.maskSmallCanvas = document.createElement('canvas');
    this.maskSmallCanvas.width = VirtualCameraCompositor.MASK_W;
    this.maskSmallCanvas.height = VirtualCameraCompositor.MASK_H;
    this.maskSmallCtx = this.maskSmallCanvas.getContext('2d', { willReadFrequently: true })!;

    this.prevAlphaBuf = new Float32Array(
      VirtualCameraCompositor.MASK_W * VirtualCameraCompositor.MASK_H
    );
    this.erodedBuf = new Float32Array(
      VirtualCameraCompositor.MASK_W * VirtualCameraCompositor.MASK_H
    );

    this.rebuildFixedBackgroundLayer();
  }

  /**
   * Renders the selected background image ONCE onto a fixed, stationary 1280x720 studio layer.
   * Positions branded studio backdrops (like "Expedite Consults LLC") cleanly in the upper
   * broadcast wall zone above the speaker's head so the speaker's head never blocks the company name.
   */
  private rebuildFixedBackgroundLayer() {
    const cw = this.bgLayerCanvas.width;
    const ch = this.bgLayerCanvas.height;
    const bctx = this.bgLayerCtx;
    bctx.save();
    bctx.clearRect(0, 0, cw, ch);
    bctx.fillStyle = '#020B1C';
    bctx.fillRect(0, 0, cw, ch);

    if (this.bgImg && this.bgImg.complete && this.bgImg.naturalWidth > 0) {
      // Sample top-left corner pixel of bgImg so the studio wall matches the backdrop's exact navy color seamlessly
      try {
        const probe = document.createElement('canvas');
        probe.width = 4;
        probe.height = 4;
        const pctx = probe.getContext('2d');
        if (pctx) {
          pctx.drawImage(this.bgImg, 0, 0, 4, 4);
          const px = pctx.getImageData(0, 0, 1, 1).data;
          if (px[3] > 200) {
            bctx.fillStyle = `rgb(${px[0]}, ${px[1]}, ${px[2]})`;
            bctx.fillRect(0, 0, cw, ch);
          }
        }
      } catch {}

      // Place the full uncropped logo/backdrop in the upper broadcast studio wall zone (y: 2%..50%)
      // so "Expedite Consults LLC" sits clearly above the speaker's head like a real TV newsroom wall!
      drawImageCover(
        bctx,
        this.bgImg,
        {
          x: Math.round(cw * 0.08),
          y: Math.round(ch * 0.01),
          width: Math.round(cw * 0.84),
          height: Math.round(ch * 0.48),
        },
        'contain'
      );
    }
    bctx.restore();
  }

  public setBackgroundImage(url: string | null) {
    if (!url) {
      this.bgImg = null;
      this.rebuildFixedBackgroundLayer();
      return;
    }
    const img = new Image();
    if (!url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (!this.disposed) {
        this.bgImg = img;
        this.rebuildFixedBackgroundLayer();
      }
    };
    img.onerror = () => {
      if (this.disposed || url.startsWith('data:')) return;
      const retry = new Image();
      retry.onload = () => {
        if (!this.disposed) {
          this.bgImg = retry;
          this.rebuildFixedBackgroundLayer();
        }
      };
      retry.src = url;
    };
    img.src = url;
  }

  private drawSourceCentered16x9(
    targetCtx: CanvasRenderingContext2D,
    source: CanvasImageSource,
    srcW: number,
    srcH: number,
    dstW: number,
    dstH: number,
    mirrorHorizontal: boolean
  ) {
    if (!srcW || !srcH) return;
    // Use uncropped vertical height (Math.min) anchored to bottom of frame so 4:3 webcams
    // NEVER crop off the speaker's mouth, chin, or shoulders!
    const scale = Math.min(dstW / srcW, dstH / srcH);
    const dw = srcW * scale;
    const dh = srcH * scale;
    const dx = (dstW - dw) / 2;
    const dy = dstH - dh;
    targetCtx.save();
    if (mirrorHorizontal) {
      targetCtx.translate(dstW, 0);
      targetCtx.scale(-1, 1);
    }
    targetCtx.drawImage(source, dx, dy, dw, dh);
    targetCtx.restore();
  }

  private drawFallbackFrame() {
    const v = this.sourceVideo;
    if (!v || v.readyState < 2 || v.videoWidth <= 0 || v.videoHeight <= 0) return;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const wctx = this.workCtx;
    wctx.save();
    wctx.globalCompositeOperation = 'source-over';
    wctx.drawImage(this.bgLayerCanvas, 0, 0, cw, ch);
    if (!this.bgImg) {
      this.drawSourceCentered16x9(wctx, v, v.videoWidth, v.videoHeight, cw, ch, true);
    }
    wctx.restore();
    this.ctx.drawImage(this.workCanvas, 0, 0);
  }

  public async start(videoEl: HTMLVideoElement, bgUrl: string | null): Promise<boolean> {
    this.sourceVideo = videoEl;
    this.setBackgroundImage(bgUrl);

    const startPump = () => {
      const pump = async () => {
        if (this.disposed) return;
        const v = this.sourceVideo;
        if (v && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
          if (this.segmenter && !this.busy && this.bgImg) {
            this.busy = true;
            try {
              await this.segmenter.send({ image: v });
            } catch {
              if (!this.hasSegmentedFrame) this.drawFallbackFrame();
            }
            this.busy = false;
          } else if (!this.hasSegmentedFrame || !this.bgImg) {
            this.drawFallbackFrame();
          }
        }
        if (!this.disposed) {
          this.rafId = requestAnimationFrame(pump);
        }
      };
      if (this.rafId === null) {
        this.rafId = requestAnimationFrame(pump);
      }
    };

    startPump();

    try {
      const SelfieSegmentation = await ensureSelfieSegmentationClass();
      if (this.disposed) return false;
      const seg = new SelfieSegmentation({
        locateFile: (file: string) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/${file}`,
      });
      // modelSelection: 0 is the higher-precision 256x256 general segmentation model for stable Teams-style edges
      seg.setOptions({ modelSelection: 0 });
      seg.onResults((results: any) => {
        if (this.disposed) return;
        const cw = this.canvas.width;
        const ch = this.canvas.height;
        const mw = VirtualCameraCompositor.MASK_W;
        const mh = VirtualCameraCompositor.MASK_H;
        const v = this.sourceVideo;
        const srcW = (results.image as any)?.width || v?.videoWidth || cw;
        const srcH = (results.image as any)?.height || v?.videoHeight || ch;

        // 1. Draw raw segmentation mask into 256x144 buffer using identical 16:9 crop & mirror
        const mctx = this.maskSmallCtx;
        mctx.save();
        mctx.clearRect(0, 0, mw, mh);
        this.drawSourceCentered16x9(mctx, results.segmentationMask, srcW, srcH, mw, mh, true);
        mctx.restore();

        // 2. Teams-style Temporal Hysteresis Stabilization + Strict Confidence Cutoff
        // Eliminates the bookshelf halo around the head and stops all edge shaking/vibration
        const imgData = mctx.getImageData(0, 0, mw, mh);
        const data = imgData.data;
        const prevBuf = this.prevAlphaBuf;
        const firstFrame = !this.maskInitialized;
        this.maskInitialized = true;

        const totalPixels = mw * mh;
        for (let i = 0; i < totalPixels; i++) {
          const p = i * 4;
          const rawA = data[p + 3];
          const rawR = data[p];
          const raw = rawA < 255 ? rawA : rawR;

          let smoothed: number;
          if (firstFrame) {
            smoothed = raw;
          } else {
            const prev = prevBuf[i];
            const diff = Math.abs(raw - prev);
            // Strong temporal deadband (< 32) locks contour against webcam noise
            const weight = diff < 32 ? 0.03 : diff < 72 ? 0.22 : 0.7;
            smoothed = prev + (raw - prev) * weight;
          }
          prevBuf[i] = smoothed;
        }

        // 2b. 3x3 Inward Morphological Erosion (trims ~1.5px off the outer head/ear boundary
        // so zero brown bookshelf/wall fringe ever clings to the side of the head or ear!)
        const eroded = this.erodedBuf;
        for (let y = 0; y < mh; y++) {
          const yUp = Math.max(0, y - 1) * mw;
          const yCur = y * mw;
          const yDn = Math.min(mh - 1, y + 1) * mw;
          for (let x = 0; x < mw; x++) {
            const xL1 = Math.max(0, x - 1);
            const xL2 = Math.max(0, x - 2);
            const xR1 = Math.min(mw - 1, x + 1);
            const xR2 = Math.min(mw - 1, x + 2);
            const c = prevBuf[yCur + x];
            const minN = Math.min(
              c,
              prevBuf[yCur + xL1],
              prevBuf[yCur + xR1],
              prevBuf[yUp + x],
              prevBuf[yDn + x],
              prevBuf[yCur + xL2],
              prevBuf[yCur + xR2]
            );
            eroded[yCur + x] = minN * 0.74 + c * 0.26;
          }
        }

        for (let i = 0; i < totalPixels; i++) {
          const p = i * 4;
          const val = eroded[i];
          // Tight threshold [158..182]:
          // < 158 -> 0 (100% clean background, zero bookshelf edge)
          // >= 182 -> 255 (100% solid opaque head/face so white logo letters NEVER bleed through scalp)
          let outAlpha = 0;
          if (val >= 182) {
            outAlpha = 255;
          } else if (val > 158) {
            const t = (val - 158) / (182 - 158);
            outAlpha = Math.round(t * t * (3 - 2 * t) * 255);
          }
          data[p] = 255;
          data[p + 1] = 255;
          data[p + 2] = 255;
          data[p + 3] = outAlpha;
        }
        mctx.putImageData(imgData, 0, 0);

        // 3. Cut out the speaker onto offscreen personCanvas with a tight 1.5px anti-aliased edge
        const pctx = this.personCtx;
        pctx.save();
        pctx.clearRect(0, 0, cw, ch);
        pctx.filter = 'blur(1.5px)';
        pctx.drawImage(this.maskSmallCanvas, 0, 0, cw, ch);
        pctx.filter = 'none';
        pctx.globalCompositeOperation = 'source-in';
        this.drawSourceCentered16x9(pctx, results.image, srcW, srcH, cw, ch, true);
        pctx.restore();

        // 4. Composite onto offscreen workCanvas: Fixed Stationary Background Layer + Stabilized Person
        const wctx = this.workCtx;
        wctx.save();
        wctx.globalCompositeOperation = 'source-over';
        wctx.drawImage(this.bgLayerCanvas, 0, 0, cw, ch);
        wctx.drawImage(this.personCanvas, 0, 0, cw, ch);
        wctx.restore();

        // 5. Single atomic copy to public canvas (zero flicker or partial-frame tearing)
        this.ctx.drawImage(this.workCanvas, 0, 0);
        this.hasSegmentedFrame = true;
      });
      this.segmenter = seg;
      return true;
    } catch {
      return true;
    }
  }

  public stop() {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.segmenter && typeof this.segmenter.close === 'function') {
      try {
        this.segmenter.close();
      } catch {}
    }
    this.segmenter = null;
  }
}
