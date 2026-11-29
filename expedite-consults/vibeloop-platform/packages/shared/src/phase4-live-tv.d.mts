export type LiveTvLayoutId =
  | 'split_interview'
  | 'anchor_solo'
  | 'panel_grid'
  | 'screen_news_desk'
  | 'slide_fullscreen'
  | 'slide_cinema';

export interface LiveTvLayoutDef {
  id: LiveTvLayoutId;
  label: string;
  description: string;
}

export interface LiveTvBoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LowerThirdConfig {
  showLowerThird: boolean;
  badge: string;
  headline: string;
  subline: string;
  showTicker: boolean;
  tickerText: string;
}

export const LIVE_TV_LAYOUTS: readonly LiveTvLayoutDef[];
export const LIVE_TV_BADGES: readonly string[];

export function computeLiveTvSlotRects(
  layout?: LiveTvLayoutId,
  slotCount?: number,
  canvasWidth?: number,
  canvasHeight?: number,
  reserveLowerThird?: boolean
): LiveTvBoxRect[];

export function normalizeLowerThird(raw?: Partial<LowerThirdConfig> | null): LowerThirdConfig;
