/**
 * VibeLoop Extensible Video Effects Catalog (v1.0)
 *
 * Architecture:
 * Every effect in `VIDEO_EFFECTS_CATALOG` defines:
 *  - `id`: globally unique identifier (e.g. `filter.cinematic`, `motion.rgb_glitch`)
 *  - `name`: display label
 *  - `category`: studio tab category (zero overlap across categories)
 *  - `version`: semantic version string (`1.0.0`)
 *  - `supportedPlatforms`: `['web', 'ios', 'android']`
 *  - `implementationTier`: `'native_realtime'` | `'browser_stylized'` | `'sdk_roadmap'`
 *  - `mutuallyExclusiveGroup`: optional group key preventing conflicting/duplicate effects
 *  - `parameters`: declarative UI parameter schemas (`slider`, `select`, `toggle`, `color`)
 *  - `previewRenderer`: pure real-time preview & playback instruction generator
 *  - `exportRenderer`: Canvas 2D frame renderer for baked video/cover export
 */

export type EffectPlatform = 'web' | 'ios' | 'android';

export type EffectCategory =
  | 'filters'
  | 'adjust'
  | 'motion'
  | 'beauty'
  | 'ar'
  | 'audio'
  | 'ai';

export type EffectImplementationTier =
  | 'native_realtime'
  | 'browser_stylized'
  | 'sdk_roadmap';

export interface EffectParameterOption {
  value: string;
  label: string;
}

export interface EffectParameterSchema {
  key: string;
  label: string;
  type: 'slider' | 'select' | 'toggle' | 'color';
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  defaultValue: number | string | boolean;
  options?: EffectParameterOption[];
}

export interface EffectRenderClock {
  elapsedSec: number;
  durationSec: number;
}

export interface ArRenderDescriptor {
  kind:
    | 'heart_glasses'
    | 'floating_hearts'
    | 'cyber_hud'
    | 'gold_sparkles'
    | 'confetti_rain'
    | 'fire_embers'
    | 'money_rain';
  color: string;
  scale: number;
  density: number;
  yOffsetPct: number;
}

export interface BackdropAuraDescriptor {
  scene:
    | 'cyber_city'
    | 'aurora'
    | 'studio_bokeh'
    | 'sunset_loft'
    | 'green_screen_studio'
    | 'tropical_beach'
    | 'executive_newsroom';
  strength: number; // 0..1
  customImageUrl?: string;
}

export interface EffectPreviewInstruction {
  cssFilters?: string[];
  scaleMultiplier?: number;
  translateXPct?: number;
  translateYPct?: number;
  rotateDeg?: number;
  fadeBlackOpacity?: number;
  flashWhiteOpacity?: number;
  vignetteOpacity?: number;
  softGlowOpacity?: number;
  portraitBlurPx?: number;
  glitchIntensity?: number;
  grainIntensity?: number;
  mirrorSplit?: boolean;
  mirrorMode?: 'none' | '2x' | '4x';
  vhsHud?: boolean;
  animeInkIntensity?: number;
  backdropAura?: BackdropAuraDescriptor;
  arOverlay?: ArRenderDescriptor;
}

export interface EffectExportFrameContext {
  width: number;
  height: number;
  elapsedSec: number;
  durationSec: number;
  faceAnchor?: { xPct: number; yPct: number; widthPct: number } | null;
}

export interface VideoEffectDefinition {
  id: string;
  name: string;
  icon: string;
  category: EffectCategory;
  version: string;
  supportedPlatforms: EffectPlatform[];
  implementationTier: EffectImplementationTier;
  mutuallyExclusiveGroup?: string;
  description: string;
  legacyFilterPreset?: VideoFilterPreset;
  parameters: EffectParameterSchema[];
  previewRenderer: (
    params: Record<string, number | string | boolean>,
    clock: EffectRenderClock
  ) => EffectPreviewInstruction;
  exportRenderer: (
    ctx: CanvasRenderingContext2D,
    frame: EffectExportFrameContext,
    params: Record<string, number | string | boolean>
  ) => void;
}

// ============================================================================
// Backward-compatible Filter & Text Overlay Types + Expanded 12 Color Filters
// ============================================================================

export type VideoFilterPreset =
  | 'none'
  | 'cinematic'
  | 'vivid'
  | 'warm'
  | 'cool'
  | 'mono'
  | 'vintage'
  | 'sepia'
  | 'retro90s'
  | 'pastel'
  | 'cyberpunk'
  | 'nightvision';

export interface VideoTextOverlay {
  text: string;
  style: 'pill' | 'neon' | 'outline';
  position: 'top' | 'center' | 'bottom';
  color: string;
}

export interface AppliedEffect {
  effectId: string;
  version: string;
  enabled: boolean;
  params: Record<string, number | string | boolean>;
}

export interface PlacedSticker {
  id: string;
  emoji: string;
  label?: string;
  xPct: number; // 8..92
  yPct: number; // 12..88
  scale: number; // 0.7..1.8
}

export interface VideoCropSettings {
  aspect: 'original' | '9:16' | '1:1' | '16:9';
  zoom: number; // 1.0 .. 2.0
  panY: number; // -25 .. 25
}

export interface VideoEffectsConfig {
  schemaVersion: 1;
  playbackRate: number; // 0.5 .. 2.0
  crop: VideoCropSettings;
  appliedEffects: AppliedEffect[];
  stickers: PlacedSticker[];
  voiceEffectId?: string | null;
  noiseCleanup?: boolean;
  translatedLanguage?: string | null;
  translatedCaptions?: Array<{ startSec: number; endSec: number; text: string }>;
}

export const DEFAULT_VIDEO_EFFECTS_CONFIG: VideoEffectsConfig = {
  schemaVersion: 1,
  playbackRate: 1,
  crop: { aspect: 'original', zoom: 1, panY: 0 },
  appliedEffects: [],
  stickers: [],
  voiceEffectId: null,
  noiseCleanup: false,
  translatedLanguage: null,
  translatedCaptions: [],
};

export const PLAYBACK_SPEED_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 0.5, label: '0.5x' },
  { value: 0.75, label: '0.75x' },
  { value: 1, label: '1x' },
  { value: 1.25, label: '1.25x' },
  { value: 1.5, label: '1.5x' },
  { value: 2, label: '2x' },
];

export const STICKER_CATALOG: Array<{ id: string; emoji: string; label?: string }> = [
  { id: 'stk-fire', emoji: '🔥' },
  { id: 'stk-100', emoji: '💯' },
  { id: 'stk-laugh', emoji: '😂' },
  { id: 'stk-heart', emoji: '❤️' },
  { id: 'stk-clap', emoji: '👏' },
  { id: 'stk-spark', emoji: '✨' },
  { id: 'stk-bolt', emoji: '⚡' },
  { id: 'stk-target', emoji: '🎯' },
  { id: 'stk-new', emoji: '🆕', label: 'NEW' },
  { id: 'stk-watch', emoji: '👀', label: 'WATCH TILL END' },
  { id: 'stk-sound', emoji: '🔊', label: 'SOUND ON' },
  { id: 'stk-link', emoji: '🔗', label: 'LINK IN BIO' },
];

export const TRANSLATION_LANGUAGES: Array<{ code: string; label: string; speechLang: string }> = [
  { code: 'es', label: 'Spanish (Español)', speechLang: 'es-ES' },
  { code: 'fr', label: 'French (Français)', speechLang: 'fr-FR' },
  { code: 'pt', label: 'Portuguese (Português)', speechLang: 'pt-BR' },
  { code: 'de', label: 'German (Deutsch)', speechLang: 'de-DE' },
  { code: 'sw', label: 'Swahili (Kiswahili)', speechLang: 'sw-KE' },
  { code: 'ak', label: 'Twi / Akan', speechLang: 'en-GH' },
  { code: 'ar', label: 'Arabic (العربية)', speechLang: 'ar-SA' },
  { code: 'ja', label: 'Japanese (日本語)', speechLang: 'ja-JP' },
];

interface ColorGradeSpec {
  preset: Exclude<VideoFilterPreset, 'none'>;
  id: string;
  name: string;
  icon: string;
  description: string;
  buildCss: (t: number) => string; // t in 0..1
  tintRgba?: (t: number) => string;
}

const lerp = (a: number, b: number, t: number) => Number((a + (b - a) * t).toFixed(3));

const COLOR_GRADE_SPECS: ColorGradeSpec[] = [
  {
    preset: 'cinematic',
    id: 'filter.cinematic',
    name: 'Cinematic',
    icon: '🎬',
    description: 'Teal shadows and warm skin highlights',
    buildCss: (t) =>
      `contrast(${lerp(1, 1.18, t)}) saturate(${lerp(1, 1.28, t)}) hue-rotate(${lerp(0, -8, t)}deg)`,
    tintRgba: (t) => `rgba(14, 116, 144, ${(0.1 * t).toFixed(3)})`,
  },
  {
    preset: 'vivid',
    id: 'filter.vivid',
    name: 'Vivid Pop',
    icon: '🌈',
    description: 'Crisp punchy color saturation and contrast',
    buildCss: (t) => `saturate(${lerp(1, 1.44, t)}) contrast(${lerp(1, 1.1, t)})`,
  },
  {
    preset: 'warm',
    id: 'filter.warm',
    name: 'Golden Hour',
    icon: '🌅',
    description: 'Warm sunset amber glow',
    buildCss: (t) =>
      `sepia(${lerp(0, 0.28, t)}) saturate(${lerp(1, 1.34, t)}) brightness(${lerp(1, 1.05, t)})`,
    tintRgba: (t) => `rgba(245, 158, 11, ${(0.09 * t).toFixed(3)})`,
  },
  {
    preset: 'cool',
    id: 'filter.cool',
    name: 'Cool Blue',
    icon: '❄️',
    description: 'Clean nocturnal sapphire grade',
    buildCss: (t) =>
      `hue-rotate(${lerp(0, -14, t)}deg) saturate(${lerp(1, 1.2, t)}) contrast(${lerp(1, 1.08, t)})`,
    tintRgba: (t) => `rgba(59, 130, 246, ${(0.08 * t).toFixed(3)})`,
  },
  {
    preset: 'mono',
    id: 'filter.mono',
    name: 'Black & White',
    icon: '🖤',
    description: 'High-contrast silver gelatin monochrome',
    buildCss: (t) => `grayscale(${lerp(0, 1, t)}) contrast(${lerp(1, 1.22, t)})`,
  },
  {
    preset: 'vintage',
    id: 'filter.vintage',
    name: 'Vintage VHS',
    icon: '📼',
    description: 'Faded analog tape warmth and soft blacks',
    buildCss: (t) =>
      `sepia(${lerp(0, 0.38, t)}) contrast(${lerp(1, 0.94, t)}) brightness(${lerp(1, 1.04, t)}) saturate(${lerp(1, 0.88, t)})`,
  },
  {
    preset: 'sepia',
    id: 'filter.sepia',
    name: 'Classic Sepia',
    icon: '📜',
    description: 'Timeless warm archival tone',
    buildCss: (t) => `sepia(${lerp(0, 0.78, t)}) contrast(${lerp(1, 1.06, t)})`,
  },
  {
    preset: 'retro90s',
    id: 'filter.retro90s',
    name: 'Retro 90s',
    icon: '🛹',
    description: 'Disposable camera matte contrast',
    buildCss: (t) =>
      `contrast(${lerp(1, 1.14, t)}) saturate(${lerp(1, 0.84, t)}) sepia(${lerp(0, 0.22, t)}) hue-rotate(${lerp(0, 6, t)}deg)`,
  },
  {
    preset: 'pastel',
    id: 'filter.pastel',
    name: 'Dreamy Pastel',
    icon: '☁️',
    description: 'Airy lifted shadows and soft Cotton Candy tones',
    buildCss: (t) =>
      `brightness(${lerp(1, 1.09, t)}) contrast(${lerp(1, 0.9, t)}) saturate(${lerp(1, 1.16, t)})`,
  },
  {
    preset: 'cyberpunk',
    id: 'filter.cyberpunk',
    name: 'Cyberpunk Neon',
    icon: '🔮',
    description: 'Electric magenta-cyan night grade',
    buildCss: (t) =>
      `saturate(${lerp(1, 1.65, t)}) contrast(${lerp(1, 1.18, t)}) hue-rotate(${lerp(0, 18, t)}deg)`,
    tintRgba: (t) => `rgba(168, 85, 247, ${(0.11 * t).toFixed(3)})`,
  },
  {
    preset: 'nightvision',
    id: 'filter.nightvision',
    name: 'Night Vision',
    icon: '🟢',
    description: 'Tactical emerald phosphor tint',
    buildCss: (t) =>
      `grayscale(${lerp(0, 0.65, t)}) sepia(${lerp(0, 0.85, t)}) hue-rotate(${lerp(0, 72, t)}deg) saturate(${lerp(1, 2.1, t)}) contrast(${lerp(1, 1.15, t)})`,
    tintRgba: (t) => `rgba(16, 185, 129, ${(0.12 * t).toFixed(3)})`,
  },
];

export const VIDEO_FILTER_PRESETS: Array<{
  id: VideoFilterPreset;
  label: string;
  css: string;
}> = [
  { id: 'none', label: 'Original', css: 'none' },
  ...COLOR_GRADE_SPECS.map((s) => ({
    id: s.preset,
    label: s.name,
    css: s.buildCss(1),
  })),
];

const FILTER_MAP = new Map<string, string>(VIDEO_FILTER_PRESETS.map((p) => [p.id, p.css]));

export function normalizeFilterPreset(raw: unknown): VideoFilterPreset {
  const key = typeof raw === 'string' ? raw.trim().toLowerCase() : 'none';
  return FILTER_MAP.has(key) ? (key as VideoFilterPreset) : 'none';
}

export function getVideoFilterCss(preset?: string | null): string | undefined {
  if (!preset || preset === 'none') return undefined;
  const css = FILTER_MAP.get(preset);
  return css && css !== 'none' ? css : undefined;
}

const VALID_COLORS = ['#FFFFFF', '#7466F5', '#21C9B7', '#FACC15', '#FB7185', '#38BDF8'];
export const OVERLAY_COLOR_SWATCHES = VALID_COLORS;

export function normalizeVideoTextOverlay(raw: unknown): VideoTextOverlay | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const text = String(obj.text ?? '').trim().slice(0, 90);
  if (!text) return null;
  const style: VideoTextOverlay['style'] =
    obj.style === 'neon' || obj.style === 'outline' ? obj.style : 'pill';
  const position: VideoTextOverlay['position'] =
    obj.position === 'top' || obj.position === 'bottom' ? obj.position : 'center';
  const rawColor = String(obj.color || '#FFFFFF').trim();
  const color = /^#[0-9A-Fa-f]{6}$/.test(rawColor) ? rawColor.toUpperCase() : '#FFFFFF';
  return { text, style, position, color };
}

// ============================================================================
// Canvas AR Helper Drawers (shared by preview overlay & exportRenderer)
// ============================================================================

export function drawArDescriptorOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsedSec: number,
  ar: ArRenderDescriptor,
  anchor?: { xPct: number; yPct: number; widthPct: number } | null
) {
  const cx = ((anchor?.xPct ?? 50) / 100) * w;
  const cy = (((anchor?.yPct ?? 36) + ar.yOffsetPct) / 100) * h;
  const baseSpan = Math.max(48, ((anchor?.widthPct ?? 34) / 100) * w * ar.scale);

  ctx.save();
  if (ar.kind === 'heart_glasses') {
    const r = baseSpan * 0.24;
    const gap = baseSpan * 0.28;
    const drawHeart = (hx: number, hy: number) => {
      ctx.beginPath();
      ctx.moveTo(hx, hy + r * 0.65);
      ctx.bezierCurveTo(hx - r * 1.2, hy - r * 0.1, hx - r * 0.9, hy - r * 1.05, hx, hy - r * 0.38);
      ctx.bezierCurveTo(hx + r * 0.9, hy - r * 1.05, hx + r * 1.2, hy - r * 0.1, hx, hy + r * 0.65);
      ctx.closePath();
      ctx.fillStyle = `${ar.color}55`;
      ctx.shadowColor = ar.color;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.lineWidth = Math.max(2.5, w * 0.008);
      ctx.strokeStyle = ar.color;
      ctx.stroke();
    };
    // Bridge
    ctx.beginPath();
    ctx.moveTo(cx - gap + r * 0.65, cy - r * 0.2);
    ctx.quadraticCurveTo(cx, cy - r * 0.45, cx + gap - r * 0.65, cy - r * 0.2);
    ctx.strokeStyle = ar.color;
    ctx.lineWidth = Math.max(2.5, w * 0.008);
    ctx.stroke();
    drawHeart(cx - gap, cy);
    drawHeart(cx + gap, cy);
  } else if (ar.kind === 'floating_hearts') {
    const count = Math.max(6, Math.min(20, Math.round(ar.density * 14)));
    for (let i = 0; i < count; i++) {
      const seed = (i * 97.31) % 1;
      const phase = ((elapsedSec * 0.42 + seed) % 1 + 1) % 1;
      const px = w * (0.12 + ((i * 0.6180339) % 0.76)) + Math.sin(elapsedSec * 2 + i) * (w * 0.03);
      const py = h * (0.92 - phase * 0.8);
      const sz = Math.max(8, w * (0.026 + (i % 3) * 0.008) * ar.scale);
      ctx.save();
      ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.92;
      ctx.fillStyle = ar.color;
      ctx.shadowColor = ar.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(px, py + sz * 0.5);
      ctx.bezierCurveTo(px - sz, py - sz * 0.15, px - sz * 0.7, py - sz * 0.85, px, py - sz * 0.3);
      ctx.bezierCurveTo(px + sz * 0.7, py - sz * 0.85, px + sz, py - sz * 0.15, px, py + sz * 0.5);
      ctx.fill();
      ctx.restore();
    }
  } else if (ar.kind === 'cyber_hud') {
    const visorW = baseSpan * 1.15;
    const visorH = baseSpan * 0.36;
    ctx.strokeStyle = ar.color;
    ctx.shadowColor = ar.color;
    ctx.shadowBlur = 12;
    ctx.lineWidth = Math.max(2, w * 0.006);
    ctx.strokeRect(cx - visorW / 2, cy - visorH / 2, visorW, visorH);
    // Scanning Reticle
    const scanX = cx - visorW / 2 + (((elapsedSec * 0.75) % 1) * visorW);
    ctx.beginPath();
    ctx.moveTo(scanX, cy - visorH / 2);
    ctx.lineTo(scanX, cy + visorH / 2);
    ctx.stroke();
    // Corner brackets around face
    const bw = baseSpan * 1.4;
    const bh = baseSpan * 1.55;
    const cLen = bw * 0.18;
    const x0 = cx - bw / 2;
    const y0 = cy - bh * 0.42;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + cLen);
    ctx.lineTo(x0, y0);
    ctx.lineTo(x0 + cLen, y0);
    ctx.moveTo(x0 + bw - cLen, y0);
    ctx.lineTo(x0 + bw, y0);
    ctx.lineTo(x0 + bw, y0 + cLen);
    ctx.moveTo(x0, y0 + bh - cLen);
    ctx.lineTo(x0, y0 + bh);
    ctx.lineTo(x0 + cLen, y0 + bh);
    ctx.moveTo(x0 + bw - cLen, y0 + bh);
    ctx.lineTo(x0 + bw, y0 + bh);
    ctx.lineTo(x0 + bw, y0 + bh - cLen);
    ctx.stroke();
  } else if (ar.kind === 'gold_sparkles') {
    const crownY = cy - baseSpan * 0.52;
    const count = Math.max(7, Math.round(ar.density * 12));
    for (let i = 0; i < count; i++) {
      const ang = (i / (count - 1) - 0.5) * Math.PI * 0.85;
      const sx = cx + Math.sin(ang) * baseSpan * 0.68;
      const sy = crownY - Math.cos(ang) * baseSpan * 0.18 + Math.sin(elapsedSec * 3 + i) * 4;
      const pulse = 0.55 + 0.45 * Math.abs(Math.sin(elapsedSec * 3.4 + i * 1.1));
      const r = Math.max(5, w * 0.022 * ar.scale * pulse);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = ar.color;
      ctx.shadowColor = ar.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      for (let p = 0; p < 8; p++) {
        const rad = p % 2 === 0 ? r : r * 0.32;
        const a = (p * Math.PI) / 4;
        if (p === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (ar.kind === 'confetti_rain') {
    const palette = ['#7466F5', '#21C9B7', '#F43F5E', '#FACC15', '#38BDF8', '#A3E635'];
    const count = Math.max(18, Math.min(48, Math.round(ar.density * 34)));
    for (let i = 0; i < count; i++) {
      const seed = (i * 73.19) % 1;
      const phase = ((elapsedSec * 0.52 + seed) % 1 + 1) % 1;
      const px = w * (0.06 + ((i * 0.6180339) % 0.88)) + Math.sin(elapsedSec * 2.8 + i) * (w * 0.04);
      const py = h * (phase * 0.96);
      const cwRect = Math.max(6, w * 0.022 * ar.scale);
      const chRect = cwRect * 0.55;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(elapsedSec * 3.5 + i * 1.4);
      ctx.fillStyle = palette[i % palette.length];
      ctx.shadowColor = palette[i % palette.length];
      ctx.shadowBlur = 6;
      ctx.fillRect(-cwRect / 2, -chRect / 2, cwRect, chRect);
      ctx.restore();
    }
  } else if (ar.kind === 'fire_embers') {
    const count = Math.max(16, Math.min(42, Math.round(ar.density * 28)));
    for (let i = 0; i < count; i++) {
      const seed = (i * 59.41) % 1;
      const phase = ((elapsedSec * 0.58 + seed) % 1 + 1) % 1;
      const px = w * (0.08 + ((i * 0.381966) % 0.84)) + Math.sin(elapsedSec * 3.4 + i) * (w * 0.035);
      const py = h * (0.98 - phase * 0.88);
      const sz = Math.max(5, w * (0.018 + (i % 3) * 0.008) * ar.scale * (1 - phase * 0.45));
      ctx.save();
      ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.95;
      const grad = ctx.createRadialGradient(px, py, 1, px, py, sz * 1.6);
      grad.addColorStop(0, '#FEF08A');
      grad.addColorStop(0.45, '#F97316');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, sz * 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (ar.kind === 'money_rain') {
    const count = Math.max(12, Math.min(28, Math.round(ar.density * 18)));
    for (let i = 0; i < count; i++) {
      const seed = (i * 41.83) % 1;
      const phase = ((elapsedSec * 0.44 + seed) % 1 + 1) % 1;
      const px = w * (0.08 + ((i * 0.6180339) % 0.84)) + Math.cos(elapsedSec * 2.1 + i) * (w * 0.035);
      const py = h * (phase * 0.94);
      const billW = Math.max(20, w * 0.068 * ar.scale);
      const billH = billW * 0.52;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.sin(elapsedSec * 2.2 + i) * 0.45);
      ctx.fillStyle = '#15803D';
      ctx.strokeStyle = '#86EFAC';
      ctx.lineWidth = 1.6;
      ctx.shadowColor = 'rgba(22, 163, 74, 0.55)';
      ctx.shadowBlur = 8;
      ctx.fillRect(-billW / 2, -billH / 2, billW, billH);
      ctx.strokeRect(-billW / 2, -billH / 2, billW, billH);
      ctx.fillStyle = '#DCFCE7';
      ctx.font = `900 ${Math.max(9, Math.round(billH * 0.68))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, 1);
      ctx.restore();
    }
  }
  ctx.restore();
}

// ============================================================================
// Master Extensible Catalog Definition
// ============================================================================

const colorFilterEffects: VideoEffectDefinition[] = COLOR_GRADE_SPECS.map((spec) => ({
  id: spec.id,
  name: spec.name,
  icon: spec.icon,
  category: 'filters',
  version: '1.0.0',
  supportedPlatforms: ['web', 'ios', 'android'],
  implementationTier: 'native_realtime',
  mutuallyExclusiveGroup: 'color_grade',
  legacyFilterPreset: spec.preset,
  description: spec.description,
  parameters: [
    {
      key: 'intensity',
      label: 'Effect intensity',
      type: 'slider',
      min: 10,
      max: 100,
      step: 5,
      unit: '%',
      defaultValue: 85,
    },
  ],
  previewRenderer: (params) => {
    const t = Math.min(1, Math.max(0, Number(params.intensity ?? 85) / 100));
    return { cssFilters: [spec.buildCss(t)] };
  },
  exportRenderer: (ctx, frame, params) => {
    if (!spec.tintRgba) return;
    const t = Math.min(1, Math.max(0, Number(params.intensity ?? 85) / 100));
    ctx.save();
    ctx.fillStyle = spec.tintRgba(t);
    ctx.fillRect(0, 0, frame.width, frame.height);
    ctx.restore();
  },
}));

export const VIDEO_EFFECTS_CATALOG: VideoEffectDefinition[] = [
  ...colorFilterEffects,

  // -------------------- ADJUSTMENTS --------------------
  {
    id: 'adjust.color_tuning',
    name: 'Color & Exposure',
    icon: '🎚',
    category: 'adjust',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    description: 'Fine-tune brightness, contrast, saturation, and lens vignette',
    parameters: [
      { key: 'brightness', label: 'Brightness', type: 'slider', min: -40, max: 40, step: 2, unit: '%', defaultValue: 0 },
      { key: 'contrast', label: 'Contrast', type: 'slider', min: -40, max: 40, step: 2, unit: '%', defaultValue: 0 },
      { key: 'saturation', label: 'Saturation', type: 'slider', min: -100, max: 80, step: 5, unit: '%', defaultValue: 0 },
      { key: 'vignette', label: 'Lens Vignette', type: 'slider', min: 0, max: 100, step: 5, unit: '%', defaultValue: 0 },
    ],
    previewRenderer: (params) => {
      const b = 1 + Number(params.brightness || 0) / 100;
      const c = 1 + Number(params.contrast || 0) / 100;
      const s = Math.max(0, 1 + Number(params.saturation || 0) / 100);
      const vig = Math.min(1, Math.max(0, Number(params.vignette || 0) / 100));
      const filters: string[] = [];
      if (Math.abs(b - 1) > 0.01) filters.push(`brightness(${b.toFixed(2)})`);
      if (Math.abs(c - 1) > 0.01) filters.push(`contrast(${c.toFixed(2)})`);
      if (Math.abs(s - 1) > 0.01) filters.push(`saturate(${s.toFixed(2)})`);
      return { cssFilters: filters, vignetteOpacity: vig * 0.72 };
    },
    exportRenderer: (ctx, frame, params) => {
      const vig = Math.min(1, Math.max(0, Number(params.vignette || 0) / 100));
      if (vig <= 0.02) return;
      const g = ctx.createRadialGradient(
        frame.width / 2,
        frame.height / 2,
        frame.width * 0.25,
        frame.width / 2,
        frame.height / 2,
        Math.max(frame.width, frame.height) * 0.72
      );
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${(vig * 0.72).toFixed(2)})`);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, frame.width, frame.height);
      ctx.restore();
    },
  },

  // -------------------- TRANSITIONS & MOTION --------------------
  {
    id: 'transition.fade',
    name: 'Cinema Fade',
    icon: '🌑',
    category: 'motion',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'transition',
    description: 'Smooth fade-in from black at start and fade-out at clip end',
    parameters: [
      { key: 'durationSec', label: 'Fade length', type: 'slider', min: 0.3, max: 1.8, step: 0.1, unit: 's', defaultValue: 0.8 },
    ],
    previewRenderer: (params, clock) => {
      const len = Math.max(0.2, Number(params.durationSec || 0.8));
      const rem = Math.max(0, clock.durationSec - clock.elapsedSec);
      let fade = 0;
      if (clock.elapsedSec < len) fade = 1 - clock.elapsedSec / len;
      else if (clock.durationSec > len * 2 && rem < len) fade = 1 - rem / len;
      return { fadeBlackOpacity: Math.min(1, Math.max(0, fade)) };
    },
    exportRenderer: (ctx, frame, params) => {
      const len = Math.max(0.2, Number(params.durationSec || 0.8));
      const rem = Math.max(0, frame.durationSec - frame.elapsedSec);
      let fade = 0;
      if (frame.elapsedSec < len) fade = 1 - frame.elapsedSec / len;
      else if (frame.durationSec > len * 2 && rem < len) fade = 1 - rem / len;
      if (fade > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(0,0,0,${Math.min(1, fade).toFixed(2)})`;
        ctx.fillRect(0, 0, frame.width, frame.height);
        ctx.restore();
      }
    },
  },
  {
    id: 'transition.flash',
    name: 'Flash Cut',
    icon: '⚡',
    category: 'motion',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'transition',
    description: 'Energetic white shutter flash on clip entry',
    parameters: [
      { key: 'intensity', label: 'Flash brightness', type: 'slider', min: 30, max: 100, step: 5, unit: '%', defaultValue: 85 },
    ],
    previewRenderer: (params, clock) => {
      const maxOp = Number(params.intensity || 85) / 100;
      const op = clock.elapsedSec < 0.45 ? (1 - clock.elapsedSec / 0.45) * maxOp : 0;
      return { flashWhiteOpacity: op };
    },
    exportRenderer: (ctx, frame, params) => {
      const maxOp = Number(params.intensity || 85) / 100;
      const op = frame.elapsedSec < 0.45 ? (1 - frame.elapsedSec / 0.45) * maxOp : 0;
      if (op > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(255,255,255,${op.toFixed(2)})`;
        ctx.fillRect(0, 0, frame.width, frame.height);
        ctx.restore();
      }
    },
  },
  {
    id: 'transition.zoom_in',
    name: 'Zoom In',
    icon: '🔍',
    category: 'motion',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'transition',
    description: 'Dynamic punch-in zoom ramp across the opening beat',
    parameters: [
      { key: 'amount', label: 'Zoom strength', type: 'slider', min: 8, max: 35, step: 1, unit: '%', defaultValue: 18 },
    ],
    previewRenderer: (params, clock) => {
      const amt = Number(params.amount || 18) / 100;
      const p = Math.min(1, clock.elapsedSec / Math.min(2.2, Math.max(0.8, clock.durationSec * 0.35)));
      const eased = 1 - Math.pow(1 - p, 3);
      return { scaleMultiplier: 1 + amt * eased };
    },
    exportRenderer: () => {},
  },
  {
    id: 'transition.zoom_out',
    name: 'Pull-Back Zoom',
    icon: '🔭',
    category: 'motion',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'transition',
    description: 'Starts tight and pulls out smoothly to reveal the full frame',
    parameters: [
      { key: 'amount', label: 'Start zoom', type: 'slider', min: 10, max: 40, step: 2, unit: '%', defaultValue: 24 },
    ],
    previewRenderer: (params, clock) => {
      const amt = Number(params.amount || 24) / 100;
      const p = Math.min(1, clock.elapsedSec / 1.4);
      const eased = 1 - Math.pow(1 - p, 3);
      return { scaleMultiplier: 1 + amt * (1 - eased) };
    },
    exportRenderer: () => {},
  },
  {
    id: 'transition.swipe_up',
    name: 'Swipe Reveal',
    icon: '⬆️',
    category: 'motion',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'transition',
    description: 'Kinetic vertical slide-in entrance',
    parameters: [
      { key: 'durationSec', label: 'Slide speed', type: 'slider', min: 0.25, max: 0.9, step: 0.05, unit: 's', defaultValue: 0.45 },
    ],
    previewRenderer: (params, clock) => {
      const d = Math.max(0.2, Number(params.durationSec || 0.45));
      if (clock.elapsedSec >= d) return {};
      const rem = 1 - clock.elapsedSec / d;
      return { translateYPct: rem * 18, scaleMultiplier: 1.04 };
    },
    exportRenderer: () => {},
  },
  {
    id: 'motion.beat_pulse',
    name: 'Beat Pulse',
    icon: '💓',
    category: 'motion',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'motion_fx',
    description: 'Rhythmic bass-pump zoom synced to tempo',
    parameters: [
      { key: 'bpm', label: 'Tempo', type: 'slider', min: 85, max: 150, step: 5, unit: ' BPM', defaultValue: 120 },
      { key: 'intensity', label: 'Pump', type: 'slider', min: 15, max: 100, step: 5, unit: '%', defaultValue: 55 },
    ],
    previewRenderer: (params, clock) => {
      const bpm = Number(params.bpm || 120);
      const str = (Number(params.intensity || 55) / 100) * 0.08;
      const beatPhase = (clock.elapsedSec * (bpm / 60)) % 1;
      const kick = Math.pow(Math.max(0, 1 - beatPhase * 2.4), 2);
      return { scaleMultiplier: 1 + kick * str };
    },
    exportRenderer: () => {},
  },
  {
    id: 'motion.camera_shake',
    name: 'Action Shake',
    icon: '📳',
    category: 'motion',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'motion_fx',
    description: 'Handheld kinetic camera energy',
    parameters: [
      { key: 'intensity', label: 'Shake energy', type: 'slider', min: 15, max: 100, step: 5, unit: '%', defaultValue: 50 },
    ],
    previewRenderer: (params, clock) => {
      const str = Number(params.intensity || 50) / 100;
      const dx = Math.sin(clock.elapsedSec * 23) * 1.8 * str;
      const dy = Math.cos(clock.elapsedSec * 19) * 1.5 * str;
      return { scaleMultiplier: 1 + 0.04 * str, translateXPct: dx, translateYPct: dy };
    },
    exportRenderer: () => {},
  },
  {
    id: 'motion.rgb_glitch',
    name: 'RGB Glitch',
    icon: '📺',
    category: 'motion',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'motion_fx',
    description: 'Cybernetic scanline slices and chromatic jitter',
    parameters: [
      { key: 'intensity', label: 'Glitch amount', type: 'slider', min: 20, max: 100, step: 5, unit: '%', defaultValue: 65 },
    ],
    previewRenderer: (params, clock) => {
      const str = Number(params.intensity || 65) / 100;
      const burst = Math.sin(clock.elapsedSec * 13) > 0.72 ? 1 : 0;
      return {
        glitchIntensity: str,
        translateXPct: burst * (Math.sin(clock.elapsedSec * 47) * 1.6 * str),
        cssFilters: burst ? [`saturate(${(1 + 0.45 * str).toFixed(2)})`] : [],
      };
    },
    exportRenderer: (ctx, frame, params) => {
      const str = Number(params.intensity || 65) / 100;
      ctx.save();
      ctx.fillStyle = `rgba(33, 201, 183, ${(0.12 * str).toFixed(2)})`;
      const barY = ((frame.elapsedSec * 180) % frame.height);
      ctx.fillRect(0, barY, frame.width, Math.max(4, frame.height * 0.025));
      ctx.fillStyle = `rgba(251, 113, 133, ${(0.12 * str).toFixed(2)})`;
      ctx.fillRect(0, (barY + frame.height * 0.43) % frame.height, frame.width, Math.max(3, frame.height * 0.018));
      ctx.restore();
    },
  },
  {
    id: 'motion.film_grain',
    name: '35mm Film Grain',
    icon: '🎞',
    category: 'motion',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'motion_fx',
    description: 'Organic cinema grain texture overlay',
    parameters: [
      { key: 'intensity', label: 'Grain texture', type: 'slider', min: 15, max: 100, step: 5, unit: '%', defaultValue: 50 },
    ],
    previewRenderer: (params) => ({
      grainIntensity: Number(params.intensity || 50) / 100,
    }),
    exportRenderer: (ctx, frame, params) => {
      const str = Math.min(1, Math.max(0, Number(params.intensity || 50) / 100));
      if (str <= 0.02) return;
      ctx.save();
      const seedBase = Math.floor(frame.elapsedSec * 24) * 97 + 13;
      const count = Math.min(220, Math.max(60, Math.round(str * 180)));
      for (let i = 0; i < count; i++) {
        const h1 = Math.sin(seedBase + i * 12.9898) * 43758.5453;
        const h2 = Math.cos(seedBase + i * 78.233) * 29432.173;
        const rx = (h1 - Math.floor(h1)) * frame.width;
        const ry = (h2 - Math.floor(h2)) * frame.height;
        const bright = i % 2 === 0;
        ctx.fillStyle = bright
          ? `rgba(255,255,255,${(str * 0.16).toFixed(3)})`
          : `rgba(0,0,0,${(str * 0.18).toFixed(3)})`;
        ctx.fillRect(rx, ry, 2, 2);
      }
      ctx.restore();
    },
  },
  {
    id: 'motion.vhs_camcorder',
    name: 'VHS 1998 Camcorder HUD',
    icon: '📼',
    category: 'motion',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    description: 'Live REC ● timestamp, VHS tracking lines, and retro 1998 camcorder viewfinder HUD',
    parameters: [
      { key: 'intensity', label: 'Tape tracking', type: 'slider', min: 20, max: 100, step: 5, unit: '%', defaultValue: 75 },
    ],
    previewRenderer: (params) => {
      const str = Number(params.intensity || 75) / 100;
      return {
        vhsHud: true,
        grainIntensity: Math.max(0.35, str * 0.6),
        cssFilters: [
          `contrast(${(1 + 0.08 * str).toFixed(2)})`,
          `saturate(${(1 - 0.14 * str).toFixed(2)})`,
          `sepia(${(0.18 * str).toFixed(2)})`,
        ],
      };
    },
    exportRenderer: (ctx, frame) => {
      ctx.save();
      const pad = Math.max(16, Math.round(frame.width * 0.045));
      const fontPx = Math.max(12, Math.round(frame.width * 0.032));
      ctx.font = `700 ${fontPx}px "Courier New", monospace`;
      ctx.fillStyle = '#EF4444';
      if (Math.floor(frame.elapsedSec * 2) % 2 === 0) {
        ctx.beginPath();
        ctx.arc(pad + fontPx * 0.4, pad + fontPx * 0.5, fontPx * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fillText('REC  PLAY ►  SP', pad + fontPx * 1.1, pad + fontPx * 0.85);
      const mins = String(Math.floor(frame.elapsedSec / 60)).padStart(2, '0');
      const secs = String(Math.floor(frame.elapsedSec % 60)).padStart(2, '0');
      const frames = String(Math.floor((frame.elapsedSec % 1) * 30)).padStart(2, '0');
      ctx.fillText(`00:${mins}:${secs}:${frames}`, pad, frame.height - pad * 1.3);
      ctx.fillText('AUG 24 1998', frame.width - pad - fontPx * 7.2, frame.height - pad * 1.3);
      ctx.restore();
    },
  },
  {
    id: 'motion.mirror_split',
    name: 'Mirror Clone Split',
    icon: '🪞',
    category: 'motion',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    description: '2x Twin Mirror or 4x Quad Kaleidoscope dance & music grid effect',
    parameters: [
      {
        key: 'grid',
        label: 'Split Mode',
        type: 'select',
        defaultValue: '2x',
        options: [
          { value: '2x', label: '2x Twin Mirror Split' },
          { value: '4x', label: '4x Quad Kaleidoscope' },
        ],
      },
    ],
    previewRenderer: (params) => ({
      mirrorSplit: true,
      mirrorMode: String(params.grid || '2x') === '4x' ? '4x' : '2x',
    }),
    exportRenderer: (ctx, frame, params) => {
      const mode = String(params.grid || '2x') === '4x' ? '4x' : '2x';
      ctx.save();
      ctx.strokeStyle = 'rgba(33, 201, 183, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(frame.width / 2, 0);
      ctx.lineTo(frame.width / 2, frame.height);
      if (mode === '4x') {
        ctx.moveTo(0, frame.height / 2);
        ctx.lineTo(frame.width, frame.height / 2);
      }
      ctx.stroke();
      ctx.restore();
    },
  },

  // -------------------- BEAUTY & PORTRAIT --------------------
  {
    id: 'beauty.portrait_enhance',
    name: 'Beauty & Soft Glow',
    icon: '✨',
    category: 'beauty',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    description: 'Adjustable skin bloom diffusion, face brightening, and portrait edge blur',
    parameters: [
      { key: 'softGlow', label: 'Soft Skin Glow', type: 'slider', min: 0, max: 100, step: 5, unit: '%', defaultValue: 45 },
      { key: 'faceBrighten', label: 'Face Brightening', type: 'slider', min: 0, max: 100, step: 5, unit: '%', defaultValue: 25 },
      { key: 'portraitBlur', label: 'Portrait Edge Blur', type: 'slider', min: 0, max: 100, step: 5, unit: '%', defaultValue: 0 },
    ],
    previewRenderer: (params) => {
      const glow = Number(params.softGlow || 0) / 100;
      const bright = Number(params.faceBrighten || 0) / 100;
      const pBlur = Number(params.portraitBlur || 0) / 100;
      const filters: string[] = [];
      if (bright > 0.02 || glow > 0.02) {
        filters.push(`brightness(${(1 + bright * 0.14 + glow * 0.04).toFixed(3)})`);
        filters.push(`contrast(${(1 - glow * 0.06).toFixed(3)})`);
        filters.push(`saturate(${(1 + glow * 0.08).toFixed(3)})`);
      }
      return {
        cssFilters: filters,
        softGlowOpacity: glow * 0.55,
        portraitBlurPx: pBlur * 7,
      };
    },
    exportRenderer: (ctx, frame, params) => {
      const glow = Number(params.softGlow || 0) / 100;
      const pBlur = Number(params.portraitBlur || 0) / 100;
      if (glow > 0.02) {
        const g = ctx.createRadialGradient(
          frame.width * 0.5,
          frame.height * 0.38,
          frame.width * 0.05,
          frame.width * 0.5,
          frame.height * 0.38,
          frame.width * 0.65
        );
        g.addColorStop(0, `rgba(255, 238, 230, ${(glow * 0.24).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 238, 230, 0)');
        ctx.save();
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, frame.width, frame.height);
        ctx.restore();
      }
      if (pBlur > 0.02) {
        const pb = ctx.createRadialGradient(
          frame.width * 0.5,
          frame.height * 0.44,
          frame.width * 0.26,
          frame.width * 0.5,
          frame.height * 0.44,
          Math.max(frame.width, frame.height) * 0.68
        );
        pb.addColorStop(0, 'rgba(16, 19, 29, 0)');
        pb.addColorStop(1, `rgba(16, 19, 29, ${(pBlur * 0.52).toFixed(3)})`);
        ctx.save();
        ctx.fillStyle = pb;
        ctx.fillRect(0, 0, frame.width, frame.height);
        ctx.restore();
      }
    },
  },
  {
    id: 'beauty.makeup_mesh',
    name: '3D Makeup Mesh',
    icon: '💄',
    category: 'beauty',
    version: '1.0.0',
    supportedPlatforms: ['ios', 'android'],
    implementationTier: 'sdk_roadmap',
    description: '468-landmark lip & eyeliner tracking (reserved for native iOS/Android FaceMesh SDK)',
    parameters: [
      { key: 'intensity', label: 'Tint opacity', type: 'slider', min: 10, max: 100, step: 5, unit: '%', defaultValue: 50 },
    ],
    previewRenderer: () => ({}),
    exportRenderer: () => {},
  },

  // -------------------- AR & INTERACTIVE OVERLAYS --------------------
  {
    id: 'ar.heart_glasses',
    name: 'Neon Heart Glasses',
    icon: '🕶',
    category: 'ar',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'ar_overlay',
    description: 'Glowing AR heart frames with live face-detector tracking',
    parameters: [
      { key: 'color', label: 'Neon color', type: 'color', defaultValue: '#FB7185' },
      { key: 'scale', label: 'Size', type: 'slider', min: 70, max: 150, step: 5, unit: '%', defaultValue: 100 },
      { key: 'yOffset', label: 'Height adjust', type: 'slider', min: -20, max: 20, step: 1, unit: '%', defaultValue: 0 },
    ],
    previewRenderer: (params) => ({
      arOverlay: {
        kind: 'heart_glasses',
        color: String(params.color || '#FB7185'),
        scale: Number(params.scale || 100) / 100,
        density: 1,
        yOffsetPct: Number(params.yOffset || 0),
      },
    }),
    exportRenderer: (ctx, frame, params) => {
      drawArDescriptorOnCanvas(
        ctx,
        frame.width,
        frame.height,
        frame.elapsedSec,
        {
          kind: 'heart_glasses',
          color: String(params.color || '#FB7185'),
          scale: Number(params.scale || 100) / 100,
          density: 1,
          yOffsetPct: Number(params.yOffset || 0),
        },
        frame.faceAnchor
      );
    },
  },
  {
    id: 'ar.floating_hearts',
    name: 'Floating Hearts',
    icon: '💖',
    category: 'ar',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'ar_overlay',
    description: 'Animated particle hearts rising through the frame',
    parameters: [
      { key: 'color', label: 'Heart color', type: 'color', defaultValue: '#FB7185' },
      { key: 'density', label: 'Particle count', type: 'slider', min: 40, max: 140, step: 10, unit: '%', defaultValue: 90 },
    ],
    previewRenderer: (params) => ({
      arOverlay: {
        kind: 'floating_hearts',
        color: String(params.color || '#FB7185'),
        scale: 1,
        density: Number(params.density || 90) / 100,
        yOffsetPct: 0,
      },
    }),
    exportRenderer: (ctx, frame, params) => {
      drawArDescriptorOnCanvas(
        ctx,
        frame.width,
        frame.height,
        frame.elapsedSec,
        {
          kind: 'floating_hearts',
          color: String(params.color || '#FB7185'),
          scale: 1,
          density: Number(params.density || 90) / 100,
          yOffsetPct: 0,
        },
        frame.faceAnchor
      );
    },
  },
  {
    id: 'ar.cyber_hud',
    name: 'Cyber HUD Mask',
    icon: '🤖',
    category: 'ar',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'ar_overlay',
    description: 'Futuristic scanning visor & face-tracking reticle',
    parameters: [
      { key: 'color', label: 'HUD color', type: 'color', defaultValue: '#21C9B7' },
      { key: 'scale', label: 'Scale', type: 'slider', min: 75, max: 140, step: 5, unit: '%', defaultValue: 100 },
      { key: 'yOffset', label: 'Height adjust', type: 'slider', min: -20, max: 20, step: 1, unit: '%', defaultValue: 0 },
    ],
    previewRenderer: (params) => ({
      arOverlay: {
        kind: 'cyber_hud',
        color: String(params.color || '#21C9B7'),
        scale: Number(params.scale || 100) / 100,
        density: 1,
        yOffsetPct: Number(params.yOffset || 0),
      },
    }),
    exportRenderer: (ctx, frame, params) => {
      drawArDescriptorOnCanvas(
        ctx,
        frame.width,
        frame.height,
        frame.elapsedSec,
        {
          kind: 'cyber_hud',
          color: String(params.color || '#21C9B7'),
          scale: Number(params.scale || 100) / 100,
          density: 1,
          yOffsetPct: Number(params.yOffset || 0),
        },
        frame.faceAnchor
      );
    },
  },
  {
    id: 'ar.gold_sparkles',
    name: 'Starlight Crown',
    icon: '👑',
    category: 'ar',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'ar_overlay',
    description: 'Shimmering crown halo tracked above subject head',
    parameters: [
      { key: 'color', label: 'Sparkle color', type: 'color', defaultValue: '#FACC15' },
      { key: 'scale', label: 'Halo size', type: 'slider', min: 75, max: 140, step: 5, unit: '%', defaultValue: 100 },
      { key: 'yOffset', label: 'Height adjust', type: 'slider', min: -20, max: 20, step: 1, unit: '%', defaultValue: 0 },
    ],
    previewRenderer: (params) => ({
      arOverlay: {
        kind: 'gold_sparkles',
        color: String(params.color || '#FACC15'),
        scale: Number(params.scale || 100) / 100,
        density: 1,
        yOffsetPct: Number(params.yOffset || 0),
      },
    }),
    exportRenderer: (ctx, frame, params) => {
      drawArDescriptorOnCanvas(
        ctx,
        frame.width,
        frame.height,
        frame.elapsedSec,
        {
          kind: 'gold_sparkles',
          color: String(params.color || '#FACC15'),
          scale: Number(params.scale || 100) / 100,
          density: 1,
          yOffsetPct: Number(params.yOffset || 0),
        },
        frame.faceAnchor
      );
    },
  },
  {
    id: 'ar.confetti_rain',
    name: 'Confetti Party Burst',
    icon: '🎉',
    category: 'ar',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'ar_overlay',
    description: 'Interactive full-screen multi-color party confetti shower on beat drops',
    parameters: [
      { key: 'density', label: 'Confetti amount', type: 'slider', min: 40, max: 140, step: 10, unit: '%', defaultValue: 100 },
    ],
    previewRenderer: (params) => ({
      arOverlay: {
        kind: 'confetti_rain',
        color: '#7466F5',
        scale: 1,
        density: Number(params.density || 100) / 100,
        yOffsetPct: 0,
      },
    }),
    exportRenderer: (ctx, frame, params) => {
      drawArDescriptorOnCanvas(
        ctx,
        frame.width,
        frame.height,
        frame.elapsedSec,
        {
          kind: 'confetti_rain',
          color: '#7466F5',
          scale: 1,
          density: Number(params.density || 100) / 100,
          yOffsetPct: 0,
        },
        frame.faceAnchor
      );
    },
  },
  {
    id: 'ar.fire_embers',
    name: 'Fire & Flame Embers',
    icon: '🔥',
    category: 'ar',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'ar_overlay',
    description: 'Rising glowing fire sparks and heat energy across the video stage',
    parameters: [
      { key: 'density', label: 'Flame intensity', type: 'slider', min: 40, max: 140, step: 10, unit: '%', defaultValue: 100 },
    ],
    previewRenderer: (params) => ({
      arOverlay: {
        kind: 'fire_embers',
        color: '#F97316',
        scale: 1,
        density: Number(params.density || 100) / 100,
        yOffsetPct: 0,
      },
    }),
    exportRenderer: (ctx, frame, params) => {
      drawArDescriptorOnCanvas(
        ctx,
        frame.width,
        frame.height,
        frame.elapsedSec,
        {
          kind: 'fire_embers',
          color: '#F97316',
          scale: 1,
          density: Number(params.density || 100) / 100,
          yOffsetPct: 0,
        },
        frame.faceAnchor
      );
    },
  },
  {
    id: 'ar.money_rain',
    name: 'Money Rain Shower',
    icon: '💸',
    category: 'ar',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'ar_overlay',
    description: 'Falling cash bills particle generator for viral music & luxury clips',
    parameters: [
      { key: 'density', label: 'Cash density', type: 'slider', min: 40, max: 140, step: 10, unit: '%', defaultValue: 100 },
    ],
    previewRenderer: (params) => ({
      arOverlay: {
        kind: 'money_rain',
        color: '#22C55E',
        scale: 1,
        density: Number(params.density || 100) / 100,
        yOffsetPct: 0,
      },
    }),
    exportRenderer: (ctx, frame, params) => {
      drawArDescriptorOnCanvas(
        ctx,
        frame.width,
        frame.height,
        frame.elapsedSec,
        {
          kind: 'money_rain',
          color: '#22C55E',
          scale: 1,
          density: Number(params.density || 100) / 100,
          yOffsetPct: 0,
        },
        frame.faceAnchor
      );
    },
  },

  // -------------------- AUDIO / VOICE EFFECTS --------------------
  {
    id: 'audio.voice_deep',
    name: 'Deep Broadcast',
    icon: '🎙',
    category: 'audio',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'voice_fx',
    description: 'Rich lower-pitched studio voiceover filter',
    parameters: [],
    previewRenderer: () => ({}),
    exportRenderer: () => {},
  },
  {
    id: 'audio.voice_chipmunk',
    name: 'Cartoon Pitch',
    icon: '🐿',
    category: 'audio',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'voice_fx',
    description: 'Playful high-pitched cartoon voice changer',
    parameters: [],
    previewRenderer: () => ({}),
    exportRenderer: () => {},
  },
  {
    id: 'audio.voice_robot',
    name: 'Cyber Robot',
    icon: '🦾',
    category: 'audio',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'voice_fx',
    description: 'Ring-modulated synth vocoder voiceover effect',
    parameters: [],
    previewRenderer: () => ({}),
    exportRenderer: () => {},
  },
  {
    id: 'audio.voice_echo',
    name: 'Arena Echo',
    icon: '🏟',
    category: 'audio',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'native_realtime',
    mutuallyExclusiveGroup: 'voice_fx',
    description: 'Spacious stereo slapback delay on narration',
    parameters: [],
    previewRenderer: () => ({}),
    exportRenderer: () => {},
  },

  // -------------------- AI VISUAL & DUBBING STUDIO --------------------
  {
    id: 'ai.anime_stylize',
    name: 'Comic / Anime Look',
    icon: '🎨',
    category: 'ai',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'browser_stylized',
    mutuallyExclusiveGroup: 'ai_visual',
    description: 'Cel-shaded hyper-saturated ink & halftone stylization',
    parameters: [
      { key: 'inkStrength', label: 'Cel contrast', type: 'slider', min: 20, max: 100, step: 5, unit: '%', defaultValue: 75 },
      { key: 'vibrance', label: 'Anime vibrance', type: 'slider', min: 20, max: 100, step: 5, unit: '%', defaultValue: 80 },
    ],
    previewRenderer: (params) => {
      const ink = Number(params.inkStrength || 75) / 100;
      const vib = Number(params.vibrance || 80) / 100;
      return {
        cssFilters: [
          `contrast(${(1 + ink * 0.48).toFixed(2)})`,
          `saturate(${(1 + vib * 0.85).toFixed(2)})`,
          `brightness(${(1 + ink * 0.05).toFixed(2)})`,
        ],
        animeInkIntensity: ink,
      };
    },
    exportRenderer: (ctx, frame, params) => {
      const ink = Math.min(1, Math.max(0, Number(params.inkStrength || 75) / 100));
      if (ink <= 0.02) return;
      ctx.save();
      const wash = ctx.createLinearGradient(0, 0, frame.width, frame.height);
      wash.addColorStop(0, `rgba(116, 102, 245, ${(ink * 0.12).toFixed(3)})`);
      wash.addColorStop(1, `rgba(251, 113, 133, ${(ink * 0.12).toFixed(3)})`);
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, frame.width, frame.height);
      ctx.strokeStyle = `rgba(16, 19, 29, ${(ink * 0.45).toFixed(2)})`;
      ctx.lineWidth = Math.max(3, Math.round(Math.min(frame.width, frame.height) * 0.012));
      ctx.strokeRect(
        ctx.lineWidth / 2,
        ctx.lineWidth / 2,
        frame.width - ctx.lineWidth,
        frame.height - ctx.lineWidth
      );
      ctx.restore();
    },
  },
  {
    id: 'ai.backdrop_aura',
    name: 'Backdrop Scene Aura',
    icon: '🌆',
    category: 'ai',
    version: '1.0.0',
    supportedPlatforms: ['web', 'ios', 'android'],
    implementationTier: 'browser_stylized',
    mutuallyExclusiveGroup: 'ai_visual',
    description: 'Spotlight center subject while tinting outer backdrop with a virtual scene',
    parameters: [
      {
        key: 'scene',
        label: 'Scene',
        type: 'select',
        defaultValue: 'cyber_city',
        options: [
          { value: 'cyber_city', label: 'Neon Cyber City' },
          { value: 'aurora', label: 'Northern Aurora' },
          { value: 'studio_bokeh', label: 'Dark Studio Spotlight' },
          { value: 'sunset_loft', label: 'Golden Sunset' },
          { value: 'green_screen_studio', label: 'Green Screen Chroma Studio' },
          { value: 'tropical_beach', label: 'Tropical Paradise Island' },
          { value: 'executive_newsroom', label: 'Executive Broadcast Newsroom' },
        ],
      },
      { key: 'strength', label: 'Backdrop blend', type: 'slider', min: 25, max: 100, step: 5, unit: '%', defaultValue: 75 },
    ],
    previewRenderer: (params) => ({
      backdropAura: {
        scene: ([
          'cyber_city',
          'aurora',
          'studio_bokeh',
          'sunset_loft',
          'green_screen_studio',
          'tropical_beach',
          'executive_newsroom',
        ].includes(String(params.scene))
          ? String(params.scene)
          : 'cyber_city') as BackdropAuraDescriptor['scene'],
        strength: Number(params.strength || 75) / 100,
      },
    }),
    exportRenderer: (ctx, frame, params) => {
      const strength = Number(params.strength || 75) / 100;
      const scene = String(params.scene || 'cyber_city');
      const edgeColor =
        scene === 'aurora'
          ? `rgba(16, 185, 129, ${(0.55 * strength).toFixed(2)})`
          : scene === 'sunset_loft'
          ? `rgba(249, 115, 22, ${(0.52 * strength).toFixed(2)})`
          : scene === 'studio_bokeh'
          ? `rgba(8, 10, 18, ${(0.78 * strength).toFixed(2)})`
          : scene === 'green_screen_studio'
          ? `rgba(34, 197, 94, ${(0.65 * strength).toFixed(2)})`
          : scene === 'tropical_beach'
          ? `rgba(14, 165, 233, ${(0.58 * strength).toFixed(2)})`
          : scene === 'executive_newsroom'
          ? `rgba(30, 58, 138, ${(0.68 * strength).toFixed(2)})`
          : `rgba(116, 102, 245, ${(0.58 * strength).toFixed(2)})`;
      const g = ctx.createRadialGradient(
        frame.width * 0.5,
        frame.height * 0.44,
        frame.width * 0.22,
        frame.width * 0.5,
        frame.height * 0.44,
        Math.max(frame.width, frame.height) * 0.68
      );
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, edgeColor);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, frame.width, frame.height);
      ctx.restore();
    },
  },
];

const CATALOG_MAP = new Map<string, VideoEffectDefinition>(
  VIDEO_EFFECTS_CATALOG.map((e) => [e.id, e])
);

export function getEffectDefinition(id: string): VideoEffectDefinition | undefined {
  return CATALOG_MAP.get(id);
}

export function getDefaultParamsForEffect(def: VideoEffectDefinition): Record<string, number | string | boolean> {
  const out: Record<string, number | string | boolean> = {};
  for (const p of def.parameters) {
    out[p.key] = p.defaultValue;
  }
  return out;
}

export function toggleOrUpdateCatalogEffect(
  current: AppliedEffect[],
  effectId: string,
  patchParams?: Record<string, number | string | boolean>
): AppliedEffect[] {
  const def = getEffectDefinition(effectId);
  if (!def || def.implementationTier === 'sdk_roadmap') return current;

  const existing = current.find((e) => e.effectId === effectId);
  if (existing && !patchParams) {
    // Toggling off when tapped without parameter patch
    return current.filter((e) => e.effectId !== effectId);
  }

  let next = current.slice();
  if (def.mutuallyExclusiveGroup) {
    next = next.filter((e) => {
      const d = getEffectDefinition(e.effectId);
      return e.effectId === effectId || d?.mutuallyExclusiveGroup !== def.mutuallyExclusiveGroup;
    });
  }

  const mergedParams = {
    ...getDefaultParamsForEffect(def),
    ...(existing?.params || {}),
    ...(patchParams || {}),
  };

  const idx = next.findIndex((e) => e.effectId === effectId);
  const entry: AppliedEffect = {
    effectId: def.id,
    version: def.version,
    enabled: true,
    params: mergedParams,
  };
  if (idx >= 0) next[idx] = entry;
  else next.push(entry);
  return next;
}

export function normalizeVideoEffectsConfig(raw: unknown): VideoEffectsConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, any>;

  const rawRate = Number(obj.playbackRate ?? 1);
  const playbackRate = Number.isFinite(rawRate) ? Math.min(2, Math.max(0.5, Number(rawRate.toFixed(2)))) : 1;

  const rawCrop = obj.crop && typeof obj.crop === 'object' ? obj.crop : {};
  const aspect: VideoCropSettings['aspect'] = ['original', '9:16', '1:1', '16:9'].includes(rawCrop.aspect)
    ? rawCrop.aspect
    : 'original';
  const zoom = Math.min(2, Math.max(1, Number(rawCrop.zoom || 1)));
  const panY = Math.min(25, Math.max(-25, Number(rawCrop.panY || 0)));

  const appliedEffects: AppliedEffect[] = Array.isArray(obj.appliedEffects)
    ? obj.appliedEffects
        .filter((e: any) => e && typeof e.effectId === 'string' && CATALOG_MAP.has(e.effectId))
        .slice(0, 12)
        .map((e: any) => {
          const def = CATALOG_MAP.get(e.effectId)!;
          const cleanParams: Record<string, number | string | boolean> = {
            ...getDefaultParamsForEffect(def),
          };
          if (e.params && typeof e.params === 'object') {
            for (const schema of def.parameters) {
              const val = e.params[schema.key];
              if (val === undefined) continue;
              if (schema.type === 'slider') {
                const n = Number(val);
                if (Number.isFinite(n)) {
                  cleanParams[schema.key] = Math.min(
                    schema.max ?? 100,
                    Math.max(schema.min ?? 0, n)
                  );
                }
              } else if (schema.type === 'toggle') {
                cleanParams[schema.key] = Boolean(val);
              } else if (schema.type === 'color') {
                const s = String(val).trim();
                if (/^#[0-9A-Fa-f]{6}$/.test(s)) cleanParams[schema.key] = s.toUpperCase();
              } else if (schema.type === 'select') {
                const s = String(val);
                if (schema.options?.some((o) => o.value === s)) cleanParams[schema.key] = s;
              }
            }
          }
          return {
            effectId: def.id,
            version: def.version,
            enabled: e.enabled !== false,
            params: cleanParams,
          };
        })
    : [];

  const stickers: PlacedSticker[] = Array.isArray(obj.stickers)
    ? obj.stickers
        .filter((s: any) => s && typeof s.emoji === 'string' && s.emoji.trim())
        .slice(0, 8)
        .map((s: any, idx: number) => ({
          id: typeof s.id === 'string' && s.id ? s.id.slice(0, 24) : `stk-${idx}`,
          emoji: String(s.emoji).slice(0, 8),
          label: typeof s.label === 'string' && s.label.trim() ? s.label.trim().slice(0, 22) : undefined,
          xPct: Math.min(90, Math.max(10, Number(s.xPct ?? 50))),
          yPct: Math.min(86, Math.max(14, Number(s.yPct ?? 30))),
          scale: Math.min(1.8, Math.max(0.7, Number(s.scale ?? 1))),
        }))
    : [];

  const translatedCaptions = Array.isArray(obj.translatedCaptions)
    ? obj.translatedCaptions
        .filter((c: any) => c && typeof c.text === 'string' && c.text.trim())
        .slice(0, 120)
        .map((c: any) => ({
          startSec: Math.max(0, Number(c.startSec || 0)),
          endSec: Math.max(0.4, Number(c.endSec || 3)),
          text: String(c.text).trim().slice(0, 160),
        }))
    : [];

  return {
    schemaVersion: 1,
    playbackRate,
    crop: { aspect, zoom, panY },
    appliedEffects,
    stickers,
    voiceEffectId: typeof obj.voiceEffectId === 'string' ? obj.voiceEffectId.slice(0, 32) : null,
    noiseCleanup: Boolean(obj.noiseCleanup),
    translatedLanguage:
      typeof obj.translatedLanguage === 'string' && obj.translatedLanguage.trim()
        ? obj.translatedLanguage.trim().slice(0, 12)
        : null,
    translatedCaptions,
  };
}

export interface CompositePreviewState {
  cssFilter?: string;
  cssTransform?: string;
  scale: number;
  translateXPct: number;
  translateYPct: number;
  rotateDeg: number;
  cropAspect: VideoCropSettings['aspect'];
  fadeBlackOpacity: number;
  flashWhiteOpacity: number;
  vignetteOpacity: number;
  softGlowOpacity: number;
  portraitBlurPx: number;
  glitchIntensity: number;
  grainIntensity: number;
  mirrorMode: 'none' | '2x' | '4x';
  vhsHud: boolean;
  animeInkIntensity: number;
  backdropAura: BackdropAuraDescriptor | null;
  arOverlay: ArRenderDescriptor | null;
}

export function computeCompositePreview(
  config?: VideoEffectsConfig | null,
  legacyFilterPreset?: string | null,
  clock: EffectRenderClock = { elapsedSec: 0, durationSec: 15 }
): CompositePreviewState {
  const filters: string[] = [];
  let scale = config?.crop?.zoom && config.crop.zoom > 1 ? config.crop.zoom : 1;
  let tx = 0;
  let ty = config?.crop?.panY || 0;
  let rot = 0;
  let fadeBlackOpacity = 0;
  let flashWhiteOpacity = 0;
  let vignetteOpacity = 0;
  let softGlowOpacity = 0;
  let portraitBlurPx = 0;
  let glitchIntensity = 0;
  let grainIntensity = 0;
  let mirrorMode: 'none' | '2x' | '4x' = 'none';
  let vhsHud = false;
  let animeInkIntensity = 0;
  let backdropAura: BackdropAuraDescriptor | null = null;
  let arOverlay: ArRenderDescriptor | null = null;

  const hasCatalogColorFilter = Boolean(
    config?.appliedEffects?.some((e) => e.enabled && e.effectId.startsWith('filter.'))
  );
  if (!hasCatalogColorFilter && legacyFilterPreset && legacyFilterPreset !== 'none') {
    const legacyCss = getVideoFilterCss(legacyFilterPreset);
    if (legacyCss) filters.push(legacyCss);
  }

  for (const item of config?.appliedEffects || []) {
    if (!item.enabled) continue;
    const def = CATALOG_MAP.get(item.effectId);
    if (!def) continue;
    const inst = def.previewRenderer(item.params || {}, clock);
    if (inst.cssFilters?.length) filters.push(...inst.cssFilters);
    if (inst.scaleMultiplier) scale *= inst.scaleMultiplier;
    if (inst.translateXPct) tx += inst.translateXPct;
    if (inst.translateYPct) ty += inst.translateYPct;
    if (inst.rotateDeg) rot += inst.rotateDeg;
    if (inst.fadeBlackOpacity) fadeBlackOpacity = Math.max(fadeBlackOpacity, inst.fadeBlackOpacity);
    if (inst.flashWhiteOpacity) flashWhiteOpacity = Math.max(flashWhiteOpacity, inst.flashWhiteOpacity);
    if (inst.vignetteOpacity) vignetteOpacity = Math.max(vignetteOpacity, inst.vignetteOpacity);
    if (inst.softGlowOpacity) softGlowOpacity = Math.max(softGlowOpacity, inst.softGlowOpacity);
    if (inst.portraitBlurPx) portraitBlurPx = Math.max(portraitBlurPx, inst.portraitBlurPx);
    if (inst.glitchIntensity) glitchIntensity = Math.max(glitchIntensity, inst.glitchIntensity);
    if (inst.grainIntensity) grainIntensity = Math.max(grainIntensity, inst.grainIntensity);
    if (inst.mirrorMode && inst.mirrorMode !== 'none') mirrorMode = inst.mirrorMode;
    else if (inst.mirrorSplit) mirrorMode = '2x';
    if (inst.vhsHud) vhsHud = true;
    if (inst.animeInkIntensity) animeInkIntensity = Math.max(animeInkIntensity, inst.animeInkIntensity);
    if (inst.backdropAura) backdropAura = inst.backdropAura;
    if (inst.arOverlay) arOverlay = inst.arOverlay;
  }

  const transforms: string[] = [];
  if (Math.abs(scale - 1) > 0.005) transforms.push(`scale(${scale.toFixed(3)})`);
  if (Math.abs(tx) > 0.05 || Math.abs(ty) > 0.05) {
    transforms.push(`translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%)`);
  }
  if (Math.abs(rot) > 0.05) transforms.push(`rotate(${rot.toFixed(2)}deg)`);

  return {
    cssFilter: filters.length > 0 ? filters.join(' ') : undefined,
    cssTransform: transforms.length > 0 ? transforms.join(' ') : undefined,
    scale,
    translateXPct: tx,
    translateYPct: ty,
    rotateDeg: rot,
    cropAspect: config?.crop?.aspect || 'original',
    fadeBlackOpacity,
    flashWhiteOpacity,
    vignetteOpacity,
    softGlowOpacity,
    portraitBlurPx,
    glitchIntensity,
    grainIntensity,
    mirrorMode,
    vhsHud,
    animeInkIntensity,
    backdropAura,
    arOverlay,
  };
}

/**
 * Renders a full video frame + all active catalog `exportRenderer` passes + stickers + text overlay
 * + optional active subtitle cue onto a 2D Canvas (used for Cover Thumbnail capture AND Baked Video Export).
 */
export function renderCompositeFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  videoEl: HTMLVideoElement,
  width: number,
  height: number,
  clock: EffectRenderClock,
  config?: VideoEffectsConfig | null,
  legacyFilterPreset?: string | null,
  textOverlay?: VideoTextOverlay | null,
  faceAnchor?: { xPct: number; yPct: number; widthPct: number } | null,
  activeSubtitleText?: string | null
) {
  const comp = computeCompositePreview(config, legacyFilterPreset, clock);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#10131D';
  ctx.fillRect(0, 0, width, height);

  const vw = videoEl.videoWidth || width;
  const vh = videoEl.videoHeight || height;
  const cropAspect = config?.crop?.aspect || 'original';
  // Cover-fit when an explicit crop aspect (9:16, 1:1, 16:9) is chosen; contain-fit for 'original'
  const baseScale =
    cropAspect !== 'original'
      ? Math.max(width / vw, height / vh)
      : Math.min(width / vw, height / vh);
  const baseW = vw * baseScale;
  const baseH = vh * baseScale;

  ctx.save();
  if (comp.cssFilter) ctx.filter = comp.cssFilter;
  const txPx = (comp.translateXPct / 100) * width;
  const tyPx = (comp.translateYPct / 100) * height;
  ctx.translate(width / 2 + txPx, height / 2 + tyPx);
  if (Math.abs(comp.rotateDeg) > 0.05) {
    ctx.rotate((comp.rotateDeg * Math.PI) / 180);
  }
  if (Math.abs(comp.scale - 1) > 0.002) {
    ctx.scale(comp.scale, comp.scale);
  }
  ctx.drawImage(videoEl, -baseW / 2, -baseH / 2, baseW, baseH);
  ctx.restore();

  // Execute each active effect's exportRenderer
  const frameCtx: EffectExportFrameContext = {
    width,
    height,
    elapsedSec: clock.elapsedSec,
    durationSec: clock.durationSec,
    faceAnchor,
  };
  for (const item of config?.appliedEffects || []) {
    if (!item.enabled) continue;
    const def = CATALOG_MAP.get(item.effectId);
    def?.exportRenderer(ctx, frameCtx, item.params || {});
  }

  // Draw placed stickers
  for (const stk of config?.stickers || []) {
    const sx = (stk.xPct / 100) * width;
    const sy = (stk.yPct / 100) * height;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (stk.label) {
      const fontPx = Math.max(12, Math.round(width * 0.036 * stk.scale));
      ctx.font = `800 ${fontPx}px Inter, system-ui, sans-serif`;
      const txt = `${stk.emoji} ${stk.label}`;
      const m = ctx.measureText(txt);
      const pw = m.width + fontPx * 1.1;
      const ph = fontPx * 1.7;
      ctx.fillStyle = 'rgba(16, 19, 29, 0.88)';
      ctx.beginPath();
      ctx.roundRect(sx - pw / 2, sy - ph / 2, pw, ph, ph / 2);
      ctx.fill();
      ctx.strokeStyle = '#7466F5';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(txt, sx, sy + 1);
    } else {
      const fontPx = Math.max(22, Math.round(width * 0.095 * stk.scale));
      ctx.font = `${fontPx}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 10;
      ctx.fillText(stk.emoji, sx, sy);
    }
    ctx.restore();
  }

  // Draw Text Overlay
  if (textOverlay?.text) {
    ctx.save();
    const fontPx = Math.max(16, Math.round(width * 0.046));
    ctx.font = `800 ${fontPx}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const ty =
      textOverlay.position === 'top'
        ? height * 0.14
        : textOverlay.position === 'bottom'
        ? height * 0.78
        : height * 0.48;
    const m = ctx.measureText(textOverlay.text);
    const pw = Math.min(width * 0.88, m.width + fontPx * 1.4);
    const ph = fontPx * 1.85;
    if (textOverlay.style !== 'outline') {
      ctx.fillStyle =
        textOverlay.style === 'neon'
          ? 'rgba(16, 19, 29, 0.78)'
          : textOverlay.color === '#FFFFFF'
          ? 'rgba(16, 19, 29, 0.88)'
          : textOverlay.color;
      ctx.beginPath();
      ctx.roundRect(width / 2 - pw / 2, ty - ph / 2, pw, ph, 12);
      ctx.fill();
      if (textOverlay.style === 'neon') {
        ctx.strokeStyle = textOverlay.color || '#21C9B7';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
      ctx.lineWidth = Math.max(3, Math.round(fontPx * 0.22));
      ctx.strokeText(textOverlay.text, width / 2, ty, width * 0.84);
    }
    ctx.fillStyle =
      textOverlay.style === 'pill' && textOverlay.color === '#FACC15'
        ? '#10131D'
        : textOverlay.color || '#FFFFFF';
    ctx.fillText(textOverlay.text, width / 2, ty, width * 0.84);
    ctx.restore();
  }

  // Draw Burned-In Translated / Active Subtitle Cue
  if (activeSubtitleText && activeSubtitleText.trim()) {
    ctx.save();
    const subText = activeSubtitleText.trim().slice(0, 140);
    const fontPx = Math.max(13, Math.round(width * 0.034));
    ctx.font = `700 ${fontPx}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const subY = height * 0.885;
    const m = ctx.measureText(subText);
    const pw = Math.min(width * 0.9, m.width + fontPx * 1.4);
    const ph = fontPx * 1.8;
    ctx.fillStyle = 'rgba(10, 13, 22, 0.84)';
    ctx.strokeStyle = 'rgba(33, 201, 183, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(width / 2 - pw / 2, subY - ph / 2, pw, ph, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FAFAFA';
    ctx.fillText(subText, width / 2, subY, width * 0.86);
    ctx.restore();
  }
}

export function summarizeConfiguredEffects(clip: {
  effectsConfig?: VideoEffectsConfig | null;
  filterPreset?: string | null;
  textOverlay?: VideoTextOverlay | null;
  voiceoverUrl?: string | null;
  trimStart?: number | null;
  trimEnd?: number | null;
  duration?: number | null;
}): string[] {
  const labels: string[] = [];
  const cfg = clip?.effectsConfig;
  const hasCatalogFilter = Boolean(
    cfg?.appliedEffects?.some((e) => e.enabled && e.effectId.startsWith('filter.'))
  );
  if (!hasCatalogFilter && clip?.filterPreset && clip.filterPreset !== 'none') {
    const preset = VIDEO_FILTER_PRESETS.find((p) => p.id === clip.filterPreset);
    if (preset) labels.push(preset.label);
  }
  for (const item of cfg?.appliedEffects || []) {
    if (!item.enabled) continue;
    const def = CATALOG_MAP.get(item.effectId);
    if (def) labels.push(def.name);
  }
  if (cfg?.crop && (cfg.crop.aspect !== 'original' || cfg.crop.zoom > 1.02)) {
    labels.push(cfg.crop.aspect !== 'original' ? `Crop ${cfg.crop.aspect}` : `Zoom ${cfg.crop.zoom.toFixed(1)}x`);
  }
  if (cfg?.playbackRate && Math.abs(cfg.playbackRate - 1) > 0.02) {
    labels.push(`${cfg.playbackRate}x Speed`);
  }
  if (cfg?.stickers?.length) {
    labels.push(`Stickers (${cfg.stickers.length})`);
  }
  if (clip?.textOverlay?.text) {
    labels.push('Text Overlay');
  }
  if (clip?.voiceoverUrl) {
    const voDef = cfg?.voiceEffectId ? CATALOG_MAP.get(cfg.voiceEffectId) : null;
    labels.push(voDef ? `Voiceover (${voDef.name})` : 'Voiceover');
  }
  if (cfg?.translatedLanguage && cfg.translatedCaptions?.length) {
    labels.push(`Dubbed Subtitles (${cfg.translatedLanguage.toUpperCase()})`);
  }
  if (Number(clip?.trimStart || 0) > 0.2) {
    labels.push('Trimmed');
  }
  return labels;
}

export function hasConfiguredVideoEffects(clip: {
  effectsConfig?: VideoEffectsConfig | null;
  filterPreset?: string | null;
  textOverlay?: VideoTextOverlay | null;
  voiceoverUrl?: string | null;
  trimStart?: number | null;
  trimEnd?: number | null;
  duration?: number | null;
}): boolean {
  return summarizeConfiguredEffects(clip).length > 0;
}

export function serializeEffectsCatalog() {
  return VIDEO_EFFECTS_CATALOG.map((e) => ({
    id: e.id,
    name: e.name,
    icon: e.icon,
    category: e.category,
    version: e.version,
    supportedPlatforms: e.supportedPlatforms,
    implementationTier: e.implementationTier,
    mutuallyExclusiveGroup: e.mutuallyExclusiveGroup || null,
    description: e.description,
    parameters: e.parameters,
  }));
}

// ============================================================================
// SHARE VIDEO BORDER FRAMES (Baked into exported MP4s for WhatsApp / Socials)
// ============================================================================
export type ShareBorderStyle =
  | 'vibeloop_signature'
  | 'cyber_pulse'
  | 'cinema_gold'
  | 'clean_studio'
  | 'none';

export interface ShareBorderOption {
  id: ShareBorderStyle;
  label: string;
  badge: string;
  accentCss: string;
}

export const SHARE_BORDER_OPTIONS: ShareBorderOption[] = [
  {
    id: 'vibeloop_signature',
    label: 'VibeLoop Neon',
    badge: '✨',
    accentCss: 'linear-gradient(135deg, #7466F5, #21C9B7)',
  },
  {
    id: 'cyber_pulse',
    label: 'Cyber Pulse',
    badge: '⚡',
    accentCss: 'linear-gradient(135deg, #21C9B7, #7466F5, #F43F5E)',
  },
  {
    id: 'cinema_gold',
    label: 'Cinema Gold',
    badge: '🏆',
    accentCss: 'linear-gradient(135deg, #FDE68A, #D97706)',
  },
  {
    id: 'clean_studio',
    label: 'Studio Slate',
    badge: '◻',
    accentCss: 'linear-gradient(135deg, #E4E4E7, #64748B)',
  },
  {
    id: 'none',
    label: 'No Border',
    badge: '✕',
    accentCss: '#282D40',
  },
];

export function normalizeShareBorderStyle(raw?: string | null): ShareBorderStyle {
  if (
    raw === 'vibeloop_signature' ||
    raw === 'cyber_pulse' ||
    raw === 'cinema_gold' ||
    raw === 'clean_studio' ||
    raw === 'none'
  ) {
    return raw;
  }
  return 'vibeloop_signature';
}

export function getShareBorderMetrics(style: ShareBorderStyle, scaleFactor: number) {
  if (style === 'none') {
    return { pad: 0, radius: 0 };
  }
  const pad = Math.max(10, Math.round(15 * scaleFactor));
  const radius = Math.max(12, Math.round(18 * scaleFactor));
  return { pad, radius };
}

export function renderShareBorderBackdrop(
  ctx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  style: ShareBorderStyle
) {
  if (style === 'none') return;

  if (style === 'cinema_gold') {
    ctx.fillStyle = '#0B0C10';
    ctx.fillRect(0, 0, cw, ch);
    return;
  }

  if (style === 'clean_studio') {
    ctx.fillStyle = '#1C2030';
    ctx.fillRect(0, 0, cw, ch);
    return;
  }

  // Dark slate bezel (#10131D / #0A0D16) with subtle corner ambient washes
  ctx.fillStyle = style === 'cyber_pulse' ? '#0A0D16' : '#10131D';
  ctx.fillRect(0, 0, cw, ch);

  const glowRadius = Math.round(Math.max(cw, ch) * 0.55);
  const g1 = ctx.createRadialGradient(0, 0, 8, 0, 0, glowRadius);
  g1.addColorStop(0, 'rgba(116, 102, 245, 0.28)');
  g1.addColorStop(1, 'rgba(16, 19, 29, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, cw, ch);

  const g2 = ctx.createRadialGradient(cw, ch, 8, cw, ch, glowRadius);
  g2.addColorStop(0, 'rgba(33, 201, 183, 0.24)');
  g2.addColorStop(1, 'rgba(16, 19, 29, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, cw, ch);
}

export function renderShareBorderOverlay(
  ctx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  style: ShareBorderStyle,
  scaleFactor: number,
  elapsedMs = 0
) {
  if (style === 'none') return;
  const { pad, radius } = getShareBorderMetrics(style, scaleFactor);
  const innerW = cw - pad * 2;
  const innerH = ch - pad * 2;

  ctx.save();

  let mainStroke: string | CanvasGradient = '#7466F5';
  let outerStroke: string | CanvasGradient = '#7466F5';
  let innerHighlight = 'rgba(255, 255, 255, 0.24)';
  let cornerTickColor: string | null = null;

  if (style === 'vibeloop_signature') {
    const grad = ctx.createLinearGradient(0, 0, cw, ch);
    grad.addColorStop(0, '#7466F5');
    grad.addColorStop(0.45, '#9D95FF');
    grad.addColorStop(0.8, '#21C9B7');
    grad.addColorStop(1, '#7466F5');
    mainStroke = grad;
    outerStroke = grad;
    cornerTickColor = '#21C9B7';
  } else if (style === 'cyber_pulse') {
    const angle = (elapsedMs / 850) % (Math.PI * 2);
    const cx = cw / 2;
    const cy = ch / 2;
    const reach = Math.hypot(cw, ch) * 0.55;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(angle) * reach,
      cy - Math.sin(angle) * reach,
      cx + Math.cos(angle) * reach,
      cy + Math.sin(angle) * reach
    );
    grad.addColorStop(0, '#21C9B7');
    grad.addColorStop(0.5, '#7466F5');
    grad.addColorStop(1, '#F43F5E');
    mainStroke = grad;
    outerStroke = grad;
    cornerTickColor = '#F43F5E';
  } else if (style === 'cinema_gold') {
    const grad = ctx.createLinearGradient(0, 0, cw, ch);
    grad.addColorStop(0, '#FDE68A');
    grad.addColorStop(0.35, '#D97706');
    grad.addColorStop(0.7, '#FEF3C7');
    grad.addColorStop(1, '#B45309');
    mainStroke = grad;
    outerStroke = grad;
    innerHighlight = 'rgba(254, 243, 199, 0.28)';
    cornerTickColor = '#FDE68A';
  } else if (style === 'clean_studio') {
    mainStroke = '#E4E4E7';
    outerStroke = '#475569';
    innerHighlight = 'rgba(255, 255, 255, 0.32)';
  }

  // 1. Crisp Outer Perimeter Border (separates MP4 cleanly on BOTH pure white WhatsApp Light Mode & dark chats)
  const outerW = Math.max(2, Math.round(3 * scaleFactor));
  ctx.strokeStyle = outerStroke;
  ctx.lineWidth = outerW;
  ctx.strokeRect(outerW / 2, outerW / 2, cw - outerW, ch - outerW);

  // 2. Inner Rounded Video Viewport Primary Border
  ctx.strokeStyle = mainStroke;
  ctx.lineWidth = Math.max(2.2, 3.2 * scaleFactor);
  ctx.beginPath();
  ctx.roundRect(pad, pad, innerW, innerH, radius);
  ctx.stroke();

  // 3. Subtle Inner Glass Hairline (separates dark video footage cleanly from dark bezel)
  const hiInset = Math.max(2, Math.round(2.5 * scaleFactor));
  ctx.strokeStyle = innerHighlight;
  ctx.lineWidth = Math.max(1, 1.1 * scaleFactor);
  ctx.beginPath();
  ctx.roundRect(
    pad + hiInset,
    pad + hiInset,
    innerW - hiInset * 2,
    innerH - hiInset * 2,
    Math.max(4, radius - hiInset)
  );
  ctx.stroke();

  // 4. Broadcast Corner Accent Brackets (subtle editorial signature)
  if (cornerTickColor) {
    const tickOffset = Math.max(5, Math.round(6 * scaleFactor));
    const tickLen = Math.max(14, Math.round(20 * scaleFactor));
    ctx.strokeStyle = cornerTickColor;
    ctx.lineWidth = Math.max(1.8, 2.2 * scaleFactor);
    ctx.lineCap = 'round';

    const corners: Array<[number, number, number, number]> = [
      [tickOffset, tickOffset, 1, 1],
      [cw - tickOffset, tickOffset, -1, 1],
      [tickOffset, ch - tickOffset, 1, -1],
      [cw - tickOffset, ch - tickOffset, -1, -1],
    ];
    for (const [x, y, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x + dx * tickLen, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * tickLen);
      ctx.stroke();
    }
  }

  ctx.restore();
}
