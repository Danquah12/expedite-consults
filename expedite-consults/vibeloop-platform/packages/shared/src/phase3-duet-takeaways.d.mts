export interface DuetLayoutOption {
  id: 'split_50_50' | 'pip_corner';
  label: string;
  description: string;
}

export interface DuetFrameRect {
  x: number;
  y: number;
  width: number;
  height: number;
  borderRadius?: number;
}

export interface DuetCompositeGeometry {
  layout: 'split_50_50' | 'pip_corner';
  cameraRect: DuetFrameRect;
  sourceRect: DuetFrameRect;
}

export interface TakeawayCardData {
  title: string;
  bullets: string[];
  ctaLabel: string;
  ctaUrl: string;
}

export const DUET_LAYOUTS: readonly DuetLayoutOption[];

export function computeDuetFrameRects(
  layout?: 'split_50_50' | 'pip_corner' | string,
  canvasWidth?: number,
  canvasHeight?: number
): DuetCompositeGeometry;

export function normalizeTakeawayCard(raw?: {
  title?: string;
  bullets?: string[];
  bulletsText?: string;
  ctaLabel?: string;
  ctaUrl?: string;
} | null): TakeawayCardData | null;
