export interface SoundTrackItem {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  category: string;
  notesHz: number[];
}

export interface TipTierItem {
  id: string;
  label: string;
  icon: string;
  coins: number;
  usdValue: number;
}

export interface CaptionCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface CreatorEarningsReport {
  tipsCount: number;
  grossCoins: number;
  netCoins: number;
  grossUsd: number;
  netUsd: number;
  creatorSharePct: number;
  topSupporters: Array<{
    senderId: string;
    senderUsername: string;
    totalCoins: number;
  }>;
}

export const SOUND_LIBRARY: readonly SoundTrackItem[];
export const TIP_TIERS: readonly TipTierItem[];

export function getSoundTrackById(trackId?: string): SoundTrackItem;
export function generateTimedCaptions(rawText?: string, durationSec?: number): CaptionCue[];
export function findActiveCaptionCue(cues?: CaptionCue[], currentTimeSec?: number): CaptionCue | null;
export interface SocialShareTarget {
  id: 'messenger' | 'whatsapp' | 'facebook' | 'linkedin' | 'instagram';
  label: string;
  color: string;
  url: string;
  copyPayload: string;
  toastMessage: string;
}

export function computeCreatorEarnings(
  tipsReceived?: Array<{ senderId: string; senderUsername?: string; coins: number }>,
  platformFeeRate?: number
): CreatorEarningsReport;

export function buildSocialShareTargets(options?: {
  clipUrl?: string;
  videoId?: string;
  creatorUsername?: string;
  caption?: string;
  isMobile?: boolean;
}): SocialShareTarget[];
