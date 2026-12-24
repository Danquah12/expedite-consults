import { NextRequest, NextResponse } from 'next/server';
import { metric } from '@vercel/functions';
import { put } from '@vercel/blob';
import fs, { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path, { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegStatic from 'ffmpeg-static';
import {
  extractHashtags,
  generateTimedCaptions,
} from '@vibeloop/shared';
import {
  ensureSessionAccount,
  randomUUID,
  readDbAsync,
  SESSION_COOKIE_NAME,
  UPLOADS_DIR,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';
import { runFfmpegOfficialWatermark } from '@/lib/server-video-watermark';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const execFileAsync = promisify(execFile);

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const VIDEO_MODEL_ID = 'gemini-omni-1.2-flash';
const DIRECTOR_MODELS = ['gemini-helium', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;

export type CreatorCategoryId =
  | 'cinematic_lifestyle'
  | 'ai_animation'
  | 'motivational'
  | 'sports_action'
  | 'business_ads'
  | 'scifi_fantasy'
  | 'educational'
  | 'ai_presenters';

const CREATOR_CATEGORY_META: Record<
  CreatorCategoryId,
  {
    label: string;
    visualDirective: string;
    defaultAudioDirective: string;
    defaultHashtags: string[];
    forcePresenter?: boolean;
  }
> = {
  cinematic_lifestyle: {
    label: 'Cinematic Lifestyle & Travel',
    visualDirective:
      'Shot on ARRI Alexa Mini LF with anamorphic prime glass, golden-hour natural sunlight and rich city/coastal atmosphere, luxury wardrobe and architectural depth, smooth gimbal tracking and aerial reveals.',
    defaultAudioDirective: 'Lush modern cinematic ambient electronic and warm acoustic score with authentic location atmosphere',
    defaultHashtags: ['lifestyle', 'cinematic', 'travel', 'aesthetic', 'vibeloop'],
  },
  ai_animation: {
    label: 'AI Animation & Cartoons',
    visualDirective:
      'Feature-film 3D stylized animation and vibrant expressive character artistry with rich volumetric lighting, fluid Pixar/anime-grade character motion, colorful detailed environments, and lively visual storytelling.',
    defaultAudioDirective: 'Playful expressive orchestral and modern animated film score with crisp cartoon movement foley',
    defaultHashtags: ['animation', 'aicartoon', '3danimation', 'storytime', 'vibeloop'],
  },
  motivational: {
    label: 'Motivational, Faith & Leadership',
    visualDirective:
      'Inspiring cinematic storytelling at sunrise with dramatic golden rim light, determined human perseverance, authentic real-world breakthroughs, sweeping camera push-ins, and dignified emotional resonance.',
    defaultAudioDirective: 'Emotional building piano, warm cello, and uplifting cinematic orchestral crescendo',
    defaultHashtags: ['motivation', 'inspiration', 'leadership', 'mindset', 'vibeloop'],
  },
  sports_action: {
    label: 'Sports, Fitness & Entertainment',
    visualDirective:
      'High-speed 120fps shutter sports cinematography, dynamic low-angle tracking shots, stadium floodlights, sweat and chalk micro-detail, explosive athletic movement, choreography, and adrenaline pacing.',
    defaultAudioDirective: 'High-energy stadium percussion, punchy bass groove, and crisp athletic impact foley',
    defaultHashtags: ['sports', 'fitness', 'training', 'action', 'vibeloop'],
  },
  business_ads: {
    label: 'Business & Product Advertisements',
    visualDirective:
      'Award-winning commercial studio and lifestyle B-roll cinematography, macro product craftsmanship, tactile textures, natural customer usage in upscale real-world settings, and poised closing hero framing.',
    defaultAudioDirective: 'Polished modern broadcast commercial soundtrack with crisp product foley',
    defaultHashtags: ['commercial', 'newarrival', 'business', 'shoppable', 'vibeloop'],
  },
  scifi_fantasy: {
    label: 'Sci-Fi, Space & Historical Epic',
    visualDirective:
      'Blockbuster IMAX widescreen world-building, volumetric atmospheric lighting, intricate futuristic or period production design, epic scale landscapes, and grounded photorealistic VFX physics.',
    defaultAudioDirective: 'Epic theatrical synthesizer and orchestral brass/strings score with immersive environmental sound design',
    defaultHashtags: ['scifi', 'fantasy', 'shortmovie', 'cinema', 'vibeloop'],
  },
  educational: {
    label: 'Educational & How-To Tutorials',
    visualDirective:
      'Crystal-clear overhead and medium instructional cinematography, step-by-step hands-on visual demonstrations, clean well-lit workspace or kitchen staging, and easy-to-follow visual progression.',
    defaultAudioDirective: 'Clean warm marimba and light acoustic instructional background underscore with subtle step foley',
    defaultHashtags: ['howto', 'tutorial', 'learn', 'education', 'vibeloop'],
  },
  ai_presenters: {
    label: 'AI Presenters & Digital Influencers',
    visualDirective:
      'Charismatic, photorealistic on-camera digital presenter / virtual influencer framed in a modern studio or lifestyle set with natural eye contact, expressive hand gestures, shallow depth-of-field prime lens bokeh, and professional key/rim lighting.',
    defaultAudioDirective: 'Clear broadcast studio room-tone with subtle modern background music underscore beneath presenter speech',
    defaultHashtags: ['aipresenter', 'creator', 'virtualinfluencer', 'briefing', 'vibeloop'],
    forcePresenter: true,
  },
};

export interface CommercialExtensionTurn {
  stageLabel: string;
  extensionDurationSec: number;
  cumulativeEndSec: number;
  compiledExtensionPrompt: string;
}

export interface CommercialStoryboardPlan {
  brandOrSubject: string;
  category?: CreatorCategoryId;
  categoryLabel?: string;
  suggestedTitle?: string;
  suggestedCaption?: string;
  suggestedHashtags?: string[];
  klingReadyPrompts?: string[];
  narrationStyle: 'off_camera_voiceover' | 'cinematic_audio_only' | 'on_camera_presenter';
  durationSec: number;
  baseDurationSec: number;
  act1Range: string;
  act2Range: string;
  act3Range: string;
  act4Range?: string;
  act1Opening: string;
  act2Showcase: string;
  act3DeepDetails: string;
  act4ClosingResolve: string;
  closingTitleText: string;
  voiceoverScript: string;
  voiceoverTurn1: string;
  voiceoverTurn2: string;
  voiceoverTurn3: string;
  voiceoverWordCount: number;
  maxVoiceoverWords: number;
  speechEndSec: number;
  soundDesign: string;
  compiledOmniPrompt: string;
  extensionTurns: CommercialExtensionTurn[];
  /** Present when requested duration is 45s or 60s (Chapter 2 continuation plan stitched seamlessly via FFmpeg) */
  partBPlan?: Omit<CommercialStoryboardPlan, 'partBPlan'>;
}

interface UserQuotaRecord {
  dayKey: string;
  creditsUsedToday: number;
  videosGeneratedToday: number;
  dailyCreditCap: number;
}

const ADMIN_HANDLES = new Set(['asiedudanquahg', 'kasiedu12', 'staff_admin', 'admin']);

const g = globalThis as any;
function getPersistedVideoCache(): Map<string, string> {
  if (!g.__vlAiVideoUrlCache) {
    g.__vlAiVideoUrlCache = new Map<string, string>();
  }
  return g.__vlAiVideoUrlCache as Map<string, string>;
}

function getQuotaStore(): Map<string, UserQuotaRecord> {
  if (!g.__vlCreatorQuotaStore) {
    g.__vlCreatorQuotaStore = new Map<string, UserQuotaRecord>();
  }
  return g.__vlCreatorQuotaStore as Map<string, UserQuotaRecord>;
}

function estimateVideoCredits(durationSec: number, resolution: '720p' | '1080p' = '720p'): number {
  const base =
    durationSec >= 55
      ? 240
      : durationSec >= 40
        ? 180
        : durationSec >= 26
          ? 120
          : durationSec >= 18
            ? 80
            : durationSec >= 13
              ? 60
              : 45;
  return resolution === '1080p' ? Math.round(base * 1.25) : base;
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function resolveCallerIdentity(req: NextRequest, db?: any): {
  actorKey: string;
  username: string;
  authenticated: boolean;
  isAdmin: boolean;
} {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (session) {
    const acct = db ? ensureSessionAccount(db, session) : null;
    const uname = String(acct?.profile?.username || session.username || 'creator').trim();
    const isAdmin =
      session.role === 'admin' ||
      acct?.user?.role === 'admin' ||
      ADMIN_HANDLES.has(uname.toLowerCase());
    return {
      actorKey: `user:${(session as any).sub || (session as any).userId || uname.toLowerCase()}`,
      username: uname,
      authenticated: true,
      isAdmin,
    };
  }
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'guest';
  return {
    actorKey: `guest:${ip}`,
    username: 'vibeloop',
    authenticated: false,
    isAdmin: false,
  };
}

function getOrInitUserQuota(actorKey: string, isAdmin: boolean): UserQuotaRecord {
  const store = getQuotaStore();
  const today = getTodayKey();
  const defaultCap = isAdmin ? 4800 : 1200;
  const existing = store.get(actorKey);
  if (!existing || existing.dayKey !== today) {
    const rec: UserQuotaRecord = {
      dayKey: today,
      creditsUsedToday: 0,
      videosGeneratedToday: 0,
      dailyCreditCap: existing?.dailyCreditCap || defaultCap,
    };
    store.set(actorKey, rec);
    return rec;
  }
  return existing;
}

function getApiKey(): string {
  return String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
}

function resolveFfmpegBinary(): string | null {
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const candidates = [
    ffmpegStatic,
    path.join(process.cwd(), 'node_modules', 'ffmpeg-static', exe),
    path.join(process.cwd(), '..', '..', 'node_modules', 'ffmpeg-static', exe),
  ].filter(Boolean) as string[];
  for (const bin of candidates) {
    try {
      if (fs.existsSync(bin)) return bin;
    } catch {}
  }
  return null;
}

function getOriginFromReq(req: NextRequest): string {
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'noctis.social';
  const proto = req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

function countWords(text: string): number {
  const cleaned = String(text || '').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

interface CommercialTimingLayout {
  totalSec: number;
  baseDurationSec: number;
  ext1Sec: number;
  ext2Sec: number;
  isFourAct30s: boolean;
  isTwoTurn: boolean;
  t1: number;
  turn1SpeechEndSec: number;
  ext1LocalSpeechEndSec: number;
  ext2LocalSpeechEndSec: number;
  speechEndSec: number;
  maxTurn1Words: number;
  maxTurn2Words: number;
  maxTurn3Words: number;
  maxVoiceoverWords: number;
  act1Range: string;
  act2Range: string;
  act3Range: string;
  act4Range?: string;
}

function computeCommercialLayout(requestedSec: number): CommercialTimingLayout {
  const clamped = Math.min(30, Math.max(8, Math.round(requestedSec || 30)));

  if (clamped >= 26) {
    const baseDurationSec = 12;
    const ext1Sec = 10;
    const ext2Sec = 8;
    const totalSec = 30;
    const turn1SpeechEndSec = 10.5;
    const ext1LocalSpeechEndSec = 8.5;
    const ext2LocalSpeechEndSec = 5.5;
    const maxTurn1Words = 17;
    const maxTurn2Words = 15;
    const maxTurn3Words = 10;
    return {
      totalSec,
      baseDurationSec,
      ext1Sec,
      ext2Sec,
      isFourAct30s: true,
      isTwoTurn: false,
      t1: 5,
      turn1SpeechEndSec,
      ext1LocalSpeechEndSec,
      ext2LocalSpeechEndSec,
      speechEndSec: 27.5,
      maxTurn1Words,
      maxTurn2Words,
      maxTurn3Words,
      maxVoiceoverWords: maxTurn1Words + maxTurn2Words + maxTurn3Words,
      act1Range: '0-5s',
      act2Range: '5-12s',
      act3Range: '12-22s',
      act4Range: '22-30s',
    };
  }

  if (clamped > 15) {
    const baseDurationSec = clamped <= 20 ? 12 : 15;
    const ext1Sec = Math.min(10, Math.max(5, clamped - baseDurationSec));
    const totalSec = baseDurationSec + ext1Sec;
    const t1 = baseDurationSec >= 15 ? 6 : 5;
    const turn1SpeechEndSec = Number((baseDurationSec - 1.5).toFixed(1));
    const ext1LocalSpeechEndSec = Number(Math.max(3.5, ext1Sec - 2.5).toFixed(1));
    const maxTurn1Words = Math.max(12, Math.min(21, Math.floor(turn1SpeechEndSec * 1.75)));
    const maxTurn2Words = Math.max(7, Math.min(14, Math.floor(ext1LocalSpeechEndSec * 1.8)));
    return {
      totalSec,
      baseDurationSec,
      ext1Sec,
      ext2Sec: 0,
      isFourAct30s: false,
      isTwoTurn: true,
      t1,
      turn1SpeechEndSec,
      ext1LocalSpeechEndSec,
      ext2LocalSpeechEndSec: 0,
      speechEndSec: Number((baseDurationSec + ext1LocalSpeechEndSec).toFixed(1)),
      maxTurn1Words,
      maxTurn2Words,
      maxTurn3Words: 0,
      maxVoiceoverWords: maxTurn1Words + maxTurn2Words,
      act1Range: `0-${t1}s`,
      act2Range: `${t1}-${baseDurationSec}s`,
      act3Range: `${baseDurationSec}-${totalSec}s`,
    };
  }

  const d = clamped;
  const t1 = d >= 14 ? 5 : d >= 12 ? 4 : 3;
  const t2 = d >= 14 ? 11 : d >= 12 ? 9 : d - 3;
  const speechEndSec = Number(Math.max(4, d - 2.5).toFixed(1));
  const maxTurn1Words = Math.max(9, Math.min(22, Math.floor(speechEndSec * 1.8)));
  return {
    totalSec: d,
    baseDurationSec: d,
    ext1Sec: 0,
    ext2Sec: 0,
    isFourAct30s: false,
    isTwoTurn: false,
    t1,
    turn1SpeechEndSec: speechEndSec,
    ext1LocalSpeechEndSec: 0,
    ext2LocalSpeechEndSec: 0,
    speechEndSec,
    maxTurn1Words,
    maxTurn2Words: 0,
    maxTurn3Words: 0,
    maxVoiceoverWords: maxTurn1Words,
    act1Range: `0-${t1}s`,
    act2Range: `${t1}-${t2}s`,
    act3Range: `${t2}-${d}s`,
  };
}

function enforceVoiceoverWordBudget(rawScript: string, maxWords: number): string {
  if (maxWords <= 0) return '';
  const cleaned = String(rawScript || '')
    .replace(/\s+/g, ' ')
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .trim();
  if (!cleaned) return '';

  const words = cleaned.split(/\s+/);
  if (words.length <= maxWords) {
    return /[.!?]$/.test(cleaned) ? cleaned : `${cleaned}.`;
  }

  const sentences = cleaned.match(/[^.!?]+[.!?]+/g) || [];
  let acc = '';
  for (const s of sentences) {
    const candidate = acc ? `${acc} ${s.trim()}` : s.trim();
    if (countWords(candidate) <= maxWords) {
      acc = candidate;
    } else {
      break;
    }
  }
  if (acc && countWords(acc) >= Math.min(6, maxWords)) {
    return acc;
  }

  const sliced = words
    .slice(0, maxWords)
    .join(' ')
    .replace(/[,;:\-–—]+$/, '')
    .replace(/\b(and|or|but|with|for|to|in|of|the|a|an)$/i, '')
    .trim();
  return /[.!?]$/.test(sliced) ? sliced : `${sliced}.`;
}

function splitScriptAcrossBuckets(rawText: string, budgets: number[]): string[] {
  const activeBudgets = budgets.filter((b) => b > 0);
  if (activeBudgets.length === 0) return budgets.map(() => '');

  const totalMax = activeBudgets.reduce((a, b) => a + b, 0);
  const budgeted = enforceVoiceoverWordBudget(rawText, totalMax);
  if (!budgeted) return budgets.map(() => '');

  if (activeBudgets.length === 1) {
    return budgets.map((b, i) => (i === 0 ? enforceVoiceoverWordBudget(budgeted, b) : ''));
  }

  const words = budgeted.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cursor = 0;
  for (let i = 0; i < budgets.length; i++) {
    const b = budgets[i];
    if (b <= 0 || cursor >= words.length) {
      out.push('');
      continue;
    }
    const remainingBuckets = budgets.slice(i + 1).reduce((acc, x) => acc + x, 0);
    const remainingWords = words.length - cursor;
    const share =
      remainingBuckets === 0
        ? Math.min(b, remainingWords)
        : Math.min(b, Math.max(5, Math.round((b / (b + remainingBuckets)) * remainingWords)));
    let endIdx = Math.min(words.length, cursor + share);
    for (
      let probe = endIdx;
      probe >= Math.max(cursor + 4, endIdx - 3) && probe <= Math.min(words.length, cursor + b);
      probe++
    ) {
      if (/[.!?,;:]$/.test(words[probe - 1] || '')) {
        endIdx = probe;
        break;
      }
    }
    const chunk = enforceVoiceoverWordBudget(words.slice(cursor, endIdx).join(' '), b);
    out.push(chunk);
    cursor = endIdx;
  }
  return out;
}

function detectExplicitPresenterRequest(rawPrompt: string, category?: CreatorCategoryId): boolean {
  if (category === 'ai_presenters') return true;
  return /\b(spokesperson|presenter|talking head|virtual influencer|talking avatar|speaking to (?:the )?camera|talk(?:ing)? directly to camera|host on camera|monologue on camera)\b/i.test(
    rawPrompt
  );
}

function detectPureVisualCinematicPrompt(rawPrompt: string, category?: CreatorCategoryId): boolean {
  if (category === 'ai_presenters') return false;
  const wordCount = countWords(rawPrompt);
  const looksLikeShotPrompt =
    /\b(drone shot|macro orbit|anamorphic|rooftop sunset concert|choreography|cyberpunk spy thriller|slow-motion culinary|no dialogue|instrumental)\b/i.test(
      rawPrompt
    );
  const looksLikeMarketingCopy =
    /\b(we will|let us|our |your career|years|dedicated to|buy now|shop |order |discount|certified|credentials|organizations|customers|guarantee)\b/i.test(
      rawPrompt
    );
  return looksLikeShotPrompt && !looksLikeMarketingCopy && wordCount <= 36;
}

function extractTextFromInteractionResponse(data: any): string {
  if (!data || typeof data !== 'object') return '';
  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  const chunks: string[] = [];
  if (Array.isArray(data.steps)) {
    for (const step of data.steps) {
      if (step?.type === 'thought') continue;
      if (step?.type && step.type !== 'model_output') continue;
      if (Array.isArray(step?.content)) {
        for (const c of step.content) {
          if (c?.type === 'text' && typeof c.text === 'string') {
            chunks.push(c.text);
          }
        }
      }
    }
  }
  if (chunks.length === 0 && Array.isArray(data.outputs)) {
    for (const out of data.outputs) {
      if (out?.type === 'text' && typeof out.text === 'string') {
        chunks.push(out.text);
      }
    }
  }
  return chunks.join('\n').trim();
}

function detectBrandOrSubjectFallback(rawPrompt: string): string {
  const acronymMatch = rawPrompt.match(/\b([A-Z]{3,12})\b/);
  if (acronymMatch?.[1] && !['THE', 'AND', 'FOR', 'WITH', 'YOU', 'OUR', 'NEW'].includes(acronymMatch[1])) {
    return acronymMatch[1];
  }
  const firstClause = rawPrompt
    .split(/[.!?\n]/)[0]
    ?.replace(/\s+/g, ' ')
    .trim();
  if (firstClause && firstClause.length <= 42) return firstClause;
  return rawPrompt.trim().split(/\s+/).slice(0, 5).join(' ');
}

function buildKlingReadyScenePrompts(
  plan: {
    brandOrSubject: string;
    act1Opening: string;
    act2Showcase: string;
    act3DeepDetails: string;
    act4ClosingResolve: string;
    soundDesign: string;
  },
  aspectRatio: '16:9' | '9:16',
  category?: CreatorCategoryId
): string[] {
  const catStyle = category ? CREATOR_CATEGORY_META[category]?.visualDirective || '' : '';
  const fmt = aspectRatio === '9:16' ? 'Vertical 9:16 cinema shot' : 'Widescreen 16:9 cinema shot';
  return [
    `${fmt}, 8s — Scene 1 (Hook): ${plan.act1Opening}. ${catStyle} Audio: ${plan.soundDesign}. No watermark.`,
    `${fmt}, 8s — Scene 2 (Development): ${plan.act2Showcase}. ${catStyle} Smooth continuous camera movement, no watermark.`,
    `${fmt}, 8s — Scene 3 (Deep Detail): ${plan.act3DeepDetails}. ${catStyle} Rich lighting & natural physics, no watermark.`,
    `${fmt}, 6s — Scene 4 (Finale Hold): ${plan.act4ClosingResolve}. Camera settles into poised 2.5s hero frame, no watermark.`,
  ].filter(Boolean);
}

function compileOmniPromptsFromPlan(
  plan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt' | 'extensionTurns' | 'partBPlan'>,
  layout: CommercialTimingLayout,
  withSound: boolean,
  photoBindingPrefix = ''
): { compiledOmniPrompt: string; extensionTurns: CommercialExtensionTurn[] } {
  const cleanAct1 = plan.act1Opening.replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
  const cleanAct2 = plan.act2Showcase.replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
  const cleanAct3 = plan.act3DeepDetails.replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
  const cleanAct4 = plan.act4ClosingResolve.replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
  const catStyle = plan.category ? ` Visual Style: ${CREATOR_CATEGORY_META[plan.category]?.visualDirective || ''}` : '';
  const titleCue = plan.closingTitleText.trim()
    ? ` Clean, crisp on-screen closing title text reads "${plan.closingTitleText.trim()}".`
    : '';

  const noTalkingHeadRule =
    plan.narrationStyle === 'on_camera_presenter'
      ? 'On-Camera Presenter Rule: Feature the charismatic presenter speaking naturally and expressively to camera with synchronized lip movement, natural eye contact, and poised hand gestures. '
      : 'Visual Acting Rule: Show authentic real-world visual scenes and action — DO NOT show a static talking-head spokesperson lip-syncing to the camera; people on screen interact naturally with their environment without speaking directly to camera. ';

  if (layout.isFourAct30s) {
    const turn1Lines = [
      `${photoBindingPrefix}Part 1 (${layout.baseDurationSec} seconds) of a detailed 30-second film for ${plan.brandOrSubject}.${catStyle}`,
      `[0-5s] Scene 1 — Opening Visual Hook: ${cleanAct1}.`,
      `[5-12s] Scene 2 — Story & Details Part 1: ${cleanAct2}. Smooth, detailed cinematography ending on a clean visual transition beat at 12s.`,
    ];

    const turn2Lines = [
      `Extend this video seamlessly by ${layout.ext1Sec} seconds to advance the story, visual depth, and signature details for ${plan.brandOrSubject}, preserving consistent visual style, character identity, lighting, color grading, and musical key.`,
      `[0-5s] Scene 3A — Deep Visual Showcase: Cut smoothly to: ${cleanAct3}.`,
      `[5-10s] Scene 3B — Momentum & Impact in Action: Continue the rich visual sequence highlighting authentic motion and expressive detail, ending on a smooth visual transition beat at 10s.`,
    ];

    const holdStart = layout.ext2LocalSpeechEndSec;
    const turn3Lines = [
      `Extend this video seamlessly by ${layout.ext2Sec} seconds to deliver the grand finale and resolved ending for ${plan.brandOrSubject}, maintaining exact visual, lighting, and musical continuity.`,
      `[0-${holdStart}s] Scene 4 — Climax & Hero Reveal: Cut smoothly to the concluding hero scene: ${cleanAct4}.`,
      `[${holdStart}-${layout.ext2Sec}s] Final Title Card & Steady Hold:${titleCue} Camera movement settles smoothly into a poised, steady 2.5-second final hero hold so the film concludes completely without any abrupt cut.`,
    ];

    if (!withSound) {
      turn1Lines.push('Silent visual film. No spoken dialogue, no lip-syncing.');
      turn2Lines.push('Continue silent detailed visual film with zero spoken dialogue.');
      turn3Lines.push('Conclude silent visual film cleanly on the settled 2.5-second hero frame.');
    } else if (
      plan.narrationStyle === 'cinematic_audio_only' ||
      (!plan.voiceoverTurn1 && !plan.voiceoverTurn2 && !plan.voiceoverTurn3)
    ) {
      turn1Lines.push(
        `Audio & Music Direction: ${plan.soundDesign || 'Rich synchronized stereo ambience and modern studio score'} building smoothly. No spoken dialogue.`
      );
      turn2Lines.push(
        `Audio Continuation: Continue the ${plan.soundDesign || 'modern studio score'} seamlessly with crisp detail foley and zero spoken dialogue.`
      );
      turn3Lines.push(
        `Audio Finale: The musical score swells into a warm climax and resolves cleanly on a finished final chord at ${layout.ext2Sec}s. No spoken dialogue.`
      );
    } else {
      const speakerRole =
        plan.narrationStyle === 'on_camera_presenter'
          ? 'on-camera presenter'
          : 'warm, authoritative off-camera narrator';
      turn1Lines.push(
        plan.voiceoverTurn1
          ? `${noTalkingHeadRule}Audio & Narration (Part 1): The ${speakerRole} speaks clearly and finishes this complete opening statement before ${layout.turn1SpeechEndSec}s: "${plan.voiceoverTurn1}". From ${layout.turn1SpeechEndSec}s to 12s, pause speech cleanly while ${plan.soundDesign || 'uplifting modern cinematic background score'} flows smoothly.`
          : `${noTalkingHeadRule}Audio Direction: ${plan.soundDesign || 'Uplifting modern cinematic background score'} without spoken dialogue in Part 1.`
      );

      turn2Lines.push(
        plan.voiceoverTurn2
          ? `${noTalkingHeadRule}Audio & Narration Continuation (Part 2): Continuing seamlessly in the exact same ${speakerRole} voice and musical score, finish speaking completely before ${layout.ext1LocalSpeechEndSec}s: "${plan.voiceoverTurn2}". From ${layout.ext1LocalSpeechEndSec}s to 10s, pause speech cleanly while the music bridges forward.`
          : `${noTalkingHeadRule}Audio Continuation: Continue the musical score smoothly with rich ambient detail and zero spoken words in this middle showcase.`
      );

      turn3Lines.push(
        plan.voiceoverTurn3
          ? `${noTalkingHeadRule}Audio & Narration Finale (Part 3): Continuing seamlessly in the exact same ${speakerRole} voice, deliver the final closing line calmly and finish speaking completely before ${holdStart}s: "${plan.voiceoverTurn3}". From ${holdStart}s to ${layout.ext2Sec}s, zero spoken words — the musical score resolves smoothly on a finished closing chord.`
          : `${noTalkingHeadRule}Audio Finale: Keep zero spoken words while the musical score swells gently and resolves smoothly on a finished closing chord by ${layout.ext2Sec}s.`
      );
    }

    return {
      compiledOmniPrompt: turn1Lines.join(' '),
      extensionTurns: [
        {
          stageLabel: 'Part 2 of 3 · Deep Story & Detail Showcase (12s–22s)',
          extensionDurationSec: layout.ext1Sec,
          cumulativeEndSec: 22,
          compiledExtensionPrompt: turn2Lines.join(' '),
        },
        {
          stageLabel: 'Part 3 of 3 · Closing Finale & Hero Hold (22s–30s)',
          extensionDurationSec: layout.ext2Sec,
          cumulativeEndSec: 30,
          compiledExtensionPrompt: turn3Lines.join(' '),
        },
      ],
    };
  }

  if (layout.isTwoTurn) {
    const extDur = layout.ext1Sec;
    const extHoldStart = layout.ext1LocalSpeechEndSec;
    const turn1Lines = [
      `${photoBindingPrefix}Opening and middle sequence (${layout.baseDurationSec} seconds) of a polished ${layout.totalSec}-second film for ${plan.brandOrSubject}.${catStyle}`,
      `[0-${layout.t1}s] Scene 1 — Opening Visual Hook: ${cleanAct1}.`,
      `[${layout.t1}-${layout.baseDurationSec}s] Scene 2 — Core Story & Detail Showcase: ${cleanAct2}. Smooth camera motion ending on a clean visual transition beat at ${layout.baseDurationSec}s.`,
    ];

    const turn2Lines = [
      `Extend this video seamlessly by ${extDur} seconds to deliver the complete closing act and final resolution for ${plan.brandOrSubject}, preserving consistent visual style, lighting, and musical key.`,
      `[0-${extHoldStart}s] Scene 3 — Closing Story & Proof: Cut smoothly to the concluding hero scene: ${cleanAct4 || cleanAct3}.`,
      `[${extHoldStart}-${extDur}s] Final Resolve & Steady Hold:${titleCue} Camera movement settles smoothly into a poised, steady 2.5-second final hero hold so the ${layout.totalSec}-second film finishes completely.`,
    ];

    if (!withSound) {
      turn1Lines.push('Silent visual film. No spoken dialogue.');
      turn2Lines.push('Continue silent visual film with smooth final frame settle.');
    } else if (plan.narrationStyle === 'cinematic_audio_only' || (!plan.voiceoverTurn1 && !plan.voiceoverTurn2)) {
      turn1Lines.push(
        `Audio & Music Direction: ${plan.soundDesign || 'Rich synchronized stereo ambience and modern studio score'}. No spoken dialogue.`
      );
      turn2Lines.push(
        `Audio Continuation: The score resolves cleanly on a finished closing chord at ${extDur}s. No spoken dialogue.`
      );
    } else {
      turn1Lines.push(
        plan.voiceoverTurn1
          ? `${noTalkingHeadRule}Audio & Narration: Speak clearly and finish before ${layout.turn1SpeechEndSec}s: "${plan.voiceoverTurn1}". Pause speech cleanly from ${layout.turn1SpeechEndSec}s to ${layout.baseDurationSec}s while ${plan.soundDesign || 'uplifting background score'} continues.`
          : `${noTalkingHeadRule}Audio Direction: ${plan.soundDesign || 'Uplifting background score'} without speech.`
      );
      turn2Lines.push(
        plan.voiceoverTurn2
          ? `${noTalkingHeadRule}Audio & Narration Finale: Continuing in the exact same voice, finish speaking completely before ${extHoldStart}s: "${plan.voiceoverTurn2}". From ${extHoldStart}s to ${extDur}s, zero spoken words — music resolves on a clean final chord.`
          : `${noTalkingHeadRule}Audio Finale: Music resolves smoothly on a finished closing chord by ${extDur}s.`
      );
    }

    return {
      compiledOmniPrompt: turn1Lines.join(' '),
      extensionTurns: [
        {
          stageLabel: `Part 2 of 2 · Closing Story & Finale (${layout.baseDurationSec}s–${layout.totalSec}s)`,
          extensionDurationSec: extDur,
          cumulativeEndSec: layout.totalSec,
          compiledExtensionPrompt: turn2Lines.join(' '),
        },
      ],
    };
  }

  const visualTimeline = [
    `${photoBindingPrefix}Complete, coherent ${plan.durationSec}-second film for ${plan.brandOrSubject} with a clear beginning, middle, and fully resolved ending.${catStyle}`,
    `[${plan.act1Range}] Opening Scene: ${cleanAct1}.`,
    `[${plan.act2Range}] Core Story & Value Showcase: ${cleanAct2}.`,
    `[${plan.act3Range}] Final Resolve & Hero Ending: ${cleanAct4 || cleanAct3}.${titleCue} Camera movement settles smoothly into a poised, steady 2-second final hero hold so the scene finishes completely without any abrupt cut.`,
  ];

  if (!withSound) {
    visualTimeline.push(
      'Silent visual film. No spoken dialogue, no lip-syncing to camera. Photorealistic high-definition cinematography.'
    );
    return { compiledOmniPrompt: visualTimeline.join(' '), extensionTurns: [] };
  }

  if (plan.narrationStyle === 'cinematic_audio_only' || !plan.voiceoverScript.trim()) {
    visualTimeline.push(
      `Audio & Music Direction: ${plan.soundDesign || 'Rich synchronized stereo ambience and modern studio score'} resolving cleanly on a finished musical chord at ${plan.durationSec}s. No spoken dialogue.`
    );
    return { compiledOmniPrompt: visualTimeline.join(' '), extensionTurns: [] };
  }

  visualTimeline.push(
    `${noTalkingHeadRule}Audio & Narration Direction: Speak clearly and finish speaking completely by ${plan.speechEndSec}s: "${plan.voiceoverScript}". From ${plan.speechEndSec}s to ${plan.durationSec}s, zero spoken words — ${plan.soundDesign || 'uplifting modern cinematic music'} resolves smoothly on a finished closing chord.`
  );

  return { compiledOmniPrompt: visualTimeline.join(' '), extensionTurns: [] };
}

function buildFallbackStoryboard(
  rawPrompt: string,
  durationSec: number,
  withSound: boolean,
  aspectRatio: '16:9' | '9:16' = '16:9',
  category?: CreatorCategoryId,
  photoBindingPrefix = ''
): CommercialStoryboardPlan {
  const isExtended = durationSec > 30;
  const partASec = isExtended ? 30 : durationSec;
  const partBSec = isExtended ? Math.min(30, Math.max(15, durationSec - 30)) : 0;

  const layout = computeCommercialLayout(partASec);
  const catMeta = category ? CREATOR_CATEGORY_META[category] : undefined;
  const brandOrSubject = detectBrandOrSubjectFallback(rawPrompt);
  const pureVisual = detectPureVisualCinematicPrompt(rawPrompt, category);
  const explicitPresenter = detectExplicitPresenterRequest(rawPrompt, category);

  const narrationStyle: CommercialStoryboardPlan['narrationStyle'] = !withSound || pureVisual
    ? 'cinematic_audio_only'
    : explicitPresenter
      ? 'on_camera_presenter'
      : 'off_camera_voiceover';

  const [voiceoverTurn1, voiceoverTurn2, voiceoverTurn3] =
    narrationStyle === 'cinematic_audio_only'
      ? ['', '', '']
      : splitScriptAcrossBuckets(rawPrompt, [
          layout.maxTurn1Words,
          layout.maxTurn2Words,
          layout.maxTurn3Words,
        ]);
  const voiceoverScript = [voiceoverTurn1, voiceoverTurn2, voiceoverTurn3].filter(Boolean).join(' ');

  const act1Opening = pureVisual
    ? `Establishing cinematic shot introducing ${rawPrompt.trim().replace(/[.]+$/, '')} with crisp lighting and purposeful camera motion`
    : explicitPresenter
      ? `Charismatic presenter on set welcoming viewers and introducing ${brandOrSubject} with warm studio lighting and shallow depth of field`
      : `Cinematic wide establishing shot introducing ${brandOrSubject} in an authentic, vivid setting with rich environmental detail`;

  const act2Showcase = `Medium and close-up visual sequence developing ${brandOrSubject} with dynamic motion and tactile detail`;
  const act3DeepDetails = `Detailed visual demonstration highlighting emotional stakes, craftsmanship, and real-world momentum for ${brandOrSubject}`;
  const act4ClosingResolve = `Polished final hero composition celebrating ${brandOrSubject} under warm rim lighting as camera movement settles onto a poised closing frame`;
  const closingTitleText = brandOrSubject.split(/\s+/).slice(0, 4).join(' ');
  const soundDesign = catMeta?.defaultAudioDirective || 'Uplifting modern broadcast soundtrack with subtle natural stereo ambience';
  const tags = catMeta?.defaultHashtags || ['aivideo', 'creatorstudio', 'vibeloop'];

  const basePlan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt' | 'extensionTurns' | 'partBPlan'> = {
    brandOrSubject,
    category,
    categoryLabel: catMeta?.label,
    suggestedTitle: brandOrSubject,
    suggestedCaption: `${brandOrSubject} — Created in VibeLoop AI Creator Studio ${tags.map((t) => `#${t}`).join(' ')}`,
    suggestedHashtags: tags,
    klingReadyPrompts: buildKlingReadyScenePrompts(
      { brandOrSubject, act1Opening, act2Showcase, act3DeepDetails, act4ClosingResolve, soundDesign },
      aspectRatio,
      category
    ),
    narrationStyle,
    durationSec: isExtended ? partASec + partBSec : layout.totalSec,
    baseDurationSec: layout.baseDurationSec,
    act1Range: layout.act1Range,
    act2Range: layout.act2Range,
    act3Range: layout.act3Range,
    act4Range: layout.act4Range,
    act1Opening,
    act2Showcase,
    act3DeepDetails,
    act4ClosingResolve,
    closingTitleText: isExtended ? '' : closingTitleText,
    voiceoverScript,
    voiceoverTurn1,
    voiceoverTurn2,
    voiceoverTurn3,
    voiceoverWordCount: countWords(voiceoverScript),
    maxVoiceoverWords: layout.maxVoiceoverWords,
    speechEndSec: layout.speechEndSec,
    soundDesign,
  };

  const compiled = compileOmniPromptsFromPlan(basePlan, layout, withSound, photoBindingPrefix);

  let partBPlan: Omit<CommercialStoryboardPlan, 'partBPlan'> | undefined;
  if (isExtended && partBSec > 0) {
    const layoutB = computeCommercialLayout(partBSec);
    const bBase: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt' | 'extensionTurns' | 'partBPlan'> = {
      ...basePlan,
      durationSec: layoutB.totalSec,
      baseDurationSec: layoutB.baseDurationSec,
      act1Range: layoutB.act1Range,
      act2Range: layoutB.act2Range,
      act3Range: layoutB.act3Range,
      act4Range: layoutB.act4Range,
      act1Opening: `Chapter 2 continuation escalating the story and visual world of ${brandOrSubject} in seamless visual continuity`,
      act2Showcase: `Climactic showcase sequence revealing the defining breakthrough and signature highlights of ${brandOrSubject}`,
      act3DeepDetails: `Sweeping high-impact payoff shots bringing every detail of ${brandOrSubject} together`,
      act4ClosingResolve: `Triumphant grand finale hero composition of ${brandOrSubject} settling into a poised 2.5-second final hold`,
      closingTitleText,
    };
    const bCompiled = compileOmniPromptsFromPlan(bBase, layoutB, withSound, photoBindingPrefix);
    partBPlan = { ...bBase, ...bCompiled };
  }

  return {
    ...basePlan,
    ...compiled,
    ...(partBPlan ? { partBPlan } : {}),
  };
}

async function planCommercialStoryboard(
  rawPrompt: string,
  durationSec: number,
  aspectRatio: '16:9' | '9:16',
  withSound: boolean,
  apiKey: string,
  category?: CreatorCategoryId,
  photoBindingPrefix = ''
): Promise<CommercialStoryboardPlan> {
  const isExtended = durationSec > 30;
  const partASec = isExtended ? 30 : durationSec;
  const partBSec = isExtended ? Math.min(30, Math.max(15, durationSec - 30)) : 0;

  const layout = computeCommercialLayout(partASec);
  const catMeta = category ? CREATOR_CATEGORY_META[category] : undefined;
  const explicitPresenter = detectExplicitPresenterRequest(rawPrompt, category);
  const framingNote =
    aspectRatio === '9:16'
      ? 'vertical 9:16 mobile social reel framing with centered subject details'
      : 'widescreen 16:9 cinema/broadcast framing';

  const pacingInstructions = layout.isFourAct30s
    ? `- Part A is a FULL 30-SECOND 4-SCENE FILM rendered across 3 seamless turns:
     * Turn 1 (0–12s): covers act1Opening ([0-5s]) + act2Showcase ([5-12s]). Set voiceoverTurn1 to 1–2 complete sentences, AT MOST ${layout.maxTurn1Words} WORDS.
     * Turn 2 (12–22s): covers act3DeepDetails ([12-22s]). Set voiceoverTurn2 to 1–2 complete sentences, AT MOST ${layout.maxTurn2Words} WORDS.
     * Turn 3 (22–30s): covers act4ClosingResolve ([22-30s]). Set voiceoverTurn3 to 1 complete sentence, AT MOST ${layout.maxTurn3Words} WORDS.`
    : layout.isTwoTurn
      ? `- This ${layout.totalSec}s video renders across 2 seamless turns:
     * Turn 1 (0–${layout.baseDurationSec}s): act1Opening + act2Showcase. Set voiceoverTurn1 to AT MOST ${layout.maxTurn1Words} WORDS.
     * Turn 2 (${layout.baseDurationSec}–${layout.totalSec}s): act4ClosingResolve. Set voiceoverTurn2 to AT MOST ${layout.maxTurn2Words} WORDS and voiceoverTurn3="".`
      : `- Single-pass ${layout.totalSec}s video. Put complete narration in voiceoverTurn1 (AT MOST ${layout.maxTurn1Words} WORDS) and set voiceoverTurn2="", voiceoverTurn3="".`;

  const extendedInstructions = isExtended
    ? `\n5. EXTENDED ${partASec + partBSec}-SECOND TWO-CHAPTER SHORT FILM:
   - Also populate partBAct1, partBAct2, partBAct3, partBAct4, partBVoiceover1, partBVoiceover2, partBVoiceover3 for Chapter 2 (30s–${partASec + partBSec}s) so Chapter 1 (0–30s) builds the story and Chapter 2 (30s–${partASec + partBSec}s) delivers the climax and resolved finale!`
    : '';

  const directorInstruction = `You are VibeLoop's Chief AI Film & Commercial Director powered by Google Gemini, designing a ${isExtended ? partASec + partBSec : layout.totalSec}-second ${framingNote} production${catMeta ? ` in the "${catMeta.label}" category (${catMeta.visualDirective})` : ''}.

CREATOR IDEA / SCRIPT:
"""
${rawPrompt.trim()}
"""

DIRECTION RULES:
1. ${
    explicitPresenter
      ? 'ON-CAMERA AI PRESENTER MODE: Set narrationStyle to "on_camera_presenter" and describe a charismatic, expressive presenter speaking naturally to camera with poised studio/location framing.'
      : 'CINEMATIC VISUAL ACTION (NO MUMBLING TALKING HEADS): Set narrationStyle to "off_camera_voiceover" (when narration enhances the story/ad) or "cinematic_audio_only" (for pure visual/music/ambient films). Show rich real-world B-roll or animated scenes — people interact naturally with their world rather than lip-syncing to camera.'
  }
2. STRICT VOICEOVER WORD BUDGET (ZERO CUT-OFFS):
${pacingInstructions}
3. DETAILED VISUAL SCENES:
   - act1Opening, act2Showcase, act3DeepDetails, act4ClosingResolve: each 20–34 words of concrete visual, camera, lighting, and character/product detail.
   - closingTitleText: short 2–6 word closing title (or "" if pure cinema).
   - soundDesign: 10–18 words describing music & foley (default mood: ${catMeta?.defaultAudioDirective || 'modern cinematic studio score'}).
4. SOCIAL PUBLISHING METADATA:
   - suggestedTitle: catchy 3–8 word video title.
   - suggestedCaption: engaging 1–2 sentence VibeLoop social post caption.
   - suggestedHashtags: 4–6 lowercase hashtags without '#'.${extendedInstructions}`;

  const schemaProperties: Record<string, any> = {
    brandOrSubject: { type: 'string' },
    suggestedTitle: { type: 'string' },
    suggestedCaption: { type: 'string' },
    suggestedHashtags: { type: 'array', items: { type: 'string' } },
    narrationStyle: {
      type: 'string',
      enum: ['off_camera_voiceover', 'cinematic_audio_only', 'on_camera_presenter'],
    },
    act1Opening: { type: 'string' },
    act2Showcase: { type: 'string' },
    act3DeepDetails: { type: 'string' },
    act4ClosingResolve: { type: 'string' },
    closingTitleText: { type: 'string' },
    voiceoverTurn1: { type: 'string' },
    voiceoverTurn2: { type: 'string' },
    voiceoverTurn3: { type: 'string' },
    soundDesign: { type: 'string' },
  };
  const requiredFields = [
    'brandOrSubject',
    'suggestedTitle',
    'suggestedCaption',
    'suggestedHashtags',
    'narrationStyle',
    'act1Opening',
    'act2Showcase',
    'act3DeepDetails',
    'act4ClosingResolve',
    'closingTitleText',
    'voiceoverTurn1',
    'voiceoverTurn2',
    'voiceoverTurn3',
    'soundDesign',
  ];

  if (isExtended) {
    schemaProperties.partBAct1 = { type: 'string' };
    schemaProperties.partBAct2 = { type: 'string' };
    schemaProperties.partBAct3 = { type: 'string' };
    schemaProperties.partBAct4 = { type: 'string' };
    schemaProperties.partBVoiceover1 = { type: 'string' };
    schemaProperties.partBVoiceover2 = { type: 'string' };
    schemaProperties.partBVoiceover3 = { type: 'string' };
    requiredFields.push(
      'partBAct1',
      'partBAct2',
      'partBAct3',
      'partBAct4',
      'partBVoiceover1',
      'partBVoiceover2',
      'partBVoiceover3'
    );
  }

  for (const directorModel of DIRECTOR_MODELS) {
    try {
      const res = await fetch(`${GEMINI_API_BASE}/interactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          model: directorModel,
          store: false,
          input: directorInstruction,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: schemaProperties,
              required: requiredFields,
            },
          },
        }),
        signal: AbortSignal.timeout(11500),
      });

      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      const rawJson = extractTextFromInteractionResponse(data);
      if (!rawJson) continue;

      const parsed = JSON.parse(rawJson);
      if (!parsed?.act1Opening || !parsed?.act2Showcase || !parsed?.act4ClosingResolve) {
        continue;
      }

      const narrationStyle: CommercialStoryboardPlan['narrationStyle'] = !withSound
        ? 'cinematic_audio_only'
        : explicitPresenter
          ? 'on_camera_presenter'
          : parsed.narrationStyle === 'cinematic_audio_only'
            ? 'cinematic_audio_only'
            : 'off_camera_voiceover';

      const voiceoverTurn1 =
        narrationStyle === 'cinematic_audio_only'
          ? ''
          : enforceVoiceoverWordBudget(String(parsed.voiceoverTurn1 || ''), layout.maxTurn1Words);
      const voiceoverTurn2 =
        narrationStyle === 'cinematic_audio_only' || layout.maxTurn2Words === 0
          ? ''
          : enforceVoiceoverWordBudget(String(parsed.voiceoverTurn2 || ''), layout.maxTurn2Words);
      const voiceoverTurn3 =
        narrationStyle === 'cinematic_audio_only' || layout.maxTurn3Words === 0
          ? ''
          : enforceVoiceoverWordBudget(String(parsed.voiceoverTurn3 || ''), layout.maxTurn3Words);
      const voiceoverScript = [voiceoverTurn1, voiceoverTurn2, voiceoverTurn3].filter(Boolean).join(' ');

      const brandOrSubject = String(parsed.brandOrSubject || detectBrandOrSubjectFallback(rawPrompt)).trim();
      const soundDesign = String(
        parsed.soundDesign || catMeta?.defaultAudioDirective || 'Uplifting modern studio commercial score'
      ).trim();
      const rawTags = Array.isArray(parsed.suggestedHashtags)
        ? parsed.suggestedHashtags
            .map((t: any) => String(t || '').replace(/^#/, '').toLowerCase().trim())
            .filter(Boolean)
            .slice(0, 6)
        : catMeta?.defaultHashtags || ['aivideo', 'vibeloop'];

      const act1Opening = String(parsed.act1Opening).trim();
      const act2Showcase = String(parsed.act2Showcase).trim();
      const act3DeepDetails = String(parsed.act3DeepDetails || parsed.act2Showcase).trim();
      const act4ClosingResolve = String(parsed.act4ClosingResolve).trim();
      const closingTitle = String(parsed.closingTitleText || '').trim().slice(0, 52);

      const basePlan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt' | 'extensionTurns' | 'partBPlan'> = {
        brandOrSubject,
        category,
        categoryLabel: catMeta?.label,
        suggestedTitle: String(parsed.suggestedTitle || brandOrSubject).trim(),
        suggestedCaption: String(
          parsed.suggestedCaption || `${brandOrSubject} ${rawTags.map((t: string) => `#${t}`).join(' ')}`
        ).trim(),
        suggestedHashtags: rawTags,
        klingReadyPrompts: buildKlingReadyScenePrompts(
          { brandOrSubject, act1Opening, act2Showcase, act3DeepDetails, act4ClosingResolve, soundDesign },
          aspectRatio,
          category
        ),
        narrationStyle,
        durationSec: isExtended ? partASec + partBSec : layout.totalSec,
        baseDurationSec: layout.baseDurationSec,
        act1Range: layout.act1Range,
        act2Range: layout.act2Range,
        act3Range: layout.act3Range,
        act4Range: layout.act4Range,
        act1Opening,
        act2Showcase,
        act3DeepDetails,
        act4ClosingResolve,
        closingTitleText: isExtended ? '' : closingTitle,
        voiceoverScript,
        voiceoverTurn1,
        voiceoverTurn2,
        voiceoverTurn3,
        voiceoverWordCount: countWords(voiceoverScript),
        maxVoiceoverWords: layout.maxVoiceoverWords,
        speechEndSec: layout.speechEndSec,
        soundDesign,
      };

      const compiled = compileOmniPromptsFromPlan(basePlan, layout, withSound, photoBindingPrefix);

      let partBPlan: Omit<CommercialStoryboardPlan, 'partBPlan'> | undefined;
      if (isExtended && partBSec > 0) {
        const layoutB = computeCommercialLayout(partBSec);
        const bv1 =
          narrationStyle === 'cinematic_audio_only'
            ? ''
            : enforceVoiceoverWordBudget(String(parsed.partBVoiceover1 || ''), layoutB.maxTurn1Words);
        const bv2 =
          narrationStyle === 'cinematic_audio_only' || layoutB.maxTurn2Words === 0
            ? ''
            : enforceVoiceoverWordBudget(String(parsed.partBVoiceover2 || ''), layoutB.maxTurn2Words);
        const bv3 =
          narrationStyle === 'cinematic_audio_only' || layoutB.maxTurn3Words === 0
            ? ''
            : enforceVoiceoverWordBudget(String(parsed.partBVoiceover3 || ''), layoutB.maxTurn3Words);
        const bScript = [bv1, bv2, bv3].filter(Boolean).join(' ');
        const bAct1 = String(parsed.partBAct1 || act3DeepDetails).trim();
        const bAct2 = String(parsed.partBAct2 || act2Showcase).trim();
        const bAct3 = String(parsed.partBAct3 || act3DeepDetails).trim();
        const bAct4 = String(parsed.partBAct4 || act4ClosingResolve).trim();

        const bBase: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt' | 'extensionTurns' | 'partBPlan'> = {
          ...basePlan,
          durationSec: layoutB.totalSec,
          baseDurationSec: layoutB.baseDurationSec,
          act1Range: layoutB.act1Range,
          act2Range: layoutB.act2Range,
          act3Range: layoutB.act3Range,
          act4Range: layoutB.act4Range,
          act1Opening: bAct1,
          act2Showcase: bAct2,
          act3DeepDetails: bAct3,
          act4ClosingResolve: bAct4,
          closingTitleText: closingTitle,
          voiceoverTurn1: bv1,
          voiceoverTurn2: bv2,
          voiceoverTurn3: bv3,
          voiceoverScript: bScript,
          voiceoverWordCount: countWords(bScript),
          maxVoiceoverWords: layoutB.maxVoiceoverWords,
          speechEndSec: layoutB.speechEndSec,
        };
        const bCompiled = compileOmniPromptsFromPlan(bBase, layoutB, withSound, photoBindingPrefix);
        partBPlan = { ...bBase, ...bCompiled };
        basePlan.klingReadyPrompts = [
          ...(basePlan.klingReadyPrompts || []),
          ...buildKlingReadyScenePrompts(
            {
              brandOrSubject: `${brandOrSubject} (Chapter 2)`,
              act1Opening: bAct1,
              act2Showcase: bAct2,
              act3DeepDetails: bAct3,
              act4ClosingResolve: bAct4,
              soundDesign,
            },
            aspectRatio,
            category
          ),
        ];
      }

      return {
        ...basePlan,
        ...compiled,
        ...(partBPlan ? { partBPlan } : {}),
      };
    } catch {
      // Try next director model or deterministic fallback
    }
  }

  return buildFallbackStoryboard(rawPrompt, durationSec, withSound, aspectRatio, category, photoBindingPrefix);
}

function hydrateCustomStoryboard(
  custom: any,
  rawPrompt: string,
  durationSec: number,
  withSound: boolean,
  aspectRatio: '16:9' | '9:16' = '16:9',
  category?: CreatorCategoryId,
  photoBindingPrefix = ''
): CommercialStoryboardPlan {
  const isExtended = durationSec > 30 && custom?.partBPlan;
  const partASec = durationSec > 30 ? 30 : durationSec;
  const layout = computeCommercialLayout(partASec);
  const fallback = buildFallbackStoryboard(rawPrompt, durationSec, withSound, aspectRatio, category, photoBindingPrefix);

  const narrationStyle: CommercialStoryboardPlan['narrationStyle'] = !withSound
    ? 'cinematic_audio_only'
    : custom?.narrationStyle === 'cinematic_audio_only' ||
        custom?.narrationStyle === 'on_camera_presenter' ||
        custom?.narrationStyle === 'off_camera_voiceover'
      ? custom.narrationStyle
      : fallback.narrationStyle;

  let voiceoverTurn1 = '';
  let voiceoverTurn2 = '';
  let voiceoverTurn3 = '';

  if (narrationStyle !== 'cinematic_audio_only') {
    const combinedEdited = typeof custom?.voiceoverScript === 'string' ? custom.voiceoverScript.trim() : '';
    const originalCombined = [custom?.voiceoverTurn1, custom?.voiceoverTurn2, custom?.voiceoverTurn3]
      .filter(Boolean)
      .join(' ')
      .trim();

    if (combinedEdited && combinedEdited !== originalCombined) {
      [voiceoverTurn1, voiceoverTurn2, voiceoverTurn3] = splitScriptAcrossBuckets(combinedEdited, [
        layout.maxTurn1Words,
        layout.maxTurn2Words,
        layout.maxTurn3Words,
      ]);
    } else {
      voiceoverTurn1 = enforceVoiceoverWordBudget(
        String(custom?.voiceoverTurn1 ?? fallback.voiceoverTurn1),
        layout.maxTurn1Words
      );
      voiceoverTurn2 = enforceVoiceoverWordBudget(
        String(custom?.voiceoverTurn2 ?? fallback.voiceoverTurn2),
        layout.maxTurn2Words
      );
      voiceoverTurn3 = enforceVoiceoverWordBudget(
        String(custom?.voiceoverTurn3 ?? fallback.voiceoverTurn3),
        layout.maxTurn3Words
      );
    }
  }

  const voiceoverScript = [voiceoverTurn1, voiceoverTurn2, voiceoverTurn3].filter(Boolean).join(' ');

  const basePlan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt' | 'extensionTurns' | 'partBPlan'> = {
    brandOrSubject: String(custom?.brandOrSubject || fallback.brandOrSubject).trim(),
    category: category || custom?.category,
    categoryLabel: custom?.categoryLabel || fallback.categoryLabel,
    suggestedTitle: custom?.suggestedTitle || fallback.suggestedTitle,
    suggestedCaption: custom?.suggestedCaption || fallback.suggestedCaption,
    suggestedHashtags: Array.isArray(custom?.suggestedHashtags)
      ? custom.suggestedHashtags
      : fallback.suggestedHashtags,
    klingReadyPrompts: Array.isArray(custom?.klingReadyPrompts)
      ? custom.klingReadyPrompts
      : fallback.klingReadyPrompts,
    narrationStyle,
    durationSec: isExtended ? durationSec : layout.totalSec,
    baseDurationSec: layout.baseDurationSec,
    act1Range: layout.act1Range,
    act2Range: layout.act2Range,
    act3Range: layout.act3Range,
    act4Range: layout.act4Range,
    act1Opening: String(custom?.act1Opening || fallback.act1Opening).trim(),
    act2Showcase: String(custom?.act2Showcase || fallback.act2Showcase).trim(),
    act3DeepDetails: String(custom?.act3DeepDetails || fallback.act3DeepDetails).trim(),
    act4ClosingResolve: String(
      custom?.act4ClosingResolve || custom?.act3ClosingResolve || fallback.act4ClosingResolve
    ).trim(),
    closingTitleText: String(custom?.closingTitleText ?? fallback.closingTitleText).trim().slice(0, 52),
    voiceoverScript,
    voiceoverTurn1,
    voiceoverTurn2,
    voiceoverTurn3,
    voiceoverWordCount: countWords(voiceoverScript),
    maxVoiceoverWords: layout.maxVoiceoverWords,
    speechEndSec: layout.speechEndSec,
    soundDesign: String(custom?.soundDesign || fallback.soundDesign).trim(),
  };

  const compiled = compileOmniPromptsFromPlan(basePlan, layout, withSound, photoBindingPrefix);

  let hydratedPartB: Omit<CommercialStoryboardPlan, 'partBPlan'> | undefined;
  if (isExtended && custom.partBPlan) {
    const partBSec = Math.min(30, Math.max(15, durationSec - 30));
    const singlePartB = hydrateCustomStoryboard(
      custom.partBPlan,
      rawPrompt,
      partBSec,
      withSound,
      aspectRatio,
      category,
      photoBindingPrefix
    );
    const { partBPlan: _unused, ...cleanPartB } = singlePartB;
    hydratedPartB = cleanPartB;
  }

  return {
    ...basePlan,
    ...compiled,
    ...(hydratedPartB ? { partBPlan: hydratedPartB } : {}),
  };
}

type ExtractedVideoPayload =
  | { kind: 'uri'; uri: string }
  | { kind: 'base64'; data: string };

function extractVideoPayloadFromInteraction(data: any): ExtractedVideoPayload | null {
  if (!data || typeof data !== 'object') return null;
  if (typeof data.output_video?.uri === 'string' && data.output_video.uri) {
    return { kind: 'uri', uri: data.output_video.uri };
  }
  if (typeof data.output_video?.data === 'string' && data.output_video.data) {
    return { kind: 'base64', data: data.output_video.data };
  }
  const candidates: any[] = [];
  if (Array.isArray(data.outputs)) candidates.push(...data.outputs);
  if (Array.isArray(data.steps)) {
    for (const s of data.steps) {
      if (Array.isArray(s?.content)) candidates.push(...s.content);
      if (Array.isArray(s?.outputs)) candidates.push(...s.outputs);
    }
  }
  for (const item of candidates) {
    if (!item || typeof item !== 'object') continue;
    if (item.type === 'video' && typeof item.uri === 'string' && item.uri) {
      return { kind: 'uri', uri: item.uri };
    }
    if (item.type === 'video' && typeof item.data === 'string' && item.data) {
      return { kind: 'base64', data: item.data };
    }
    if (typeof item.video?.uri === 'string' && item.video.uri) {
      return { kind: 'uri', uri: item.video.uri };
    }
    if (typeof item.file_data?.file_uri === 'string' && item.file_data.file_uri) {
      return { kind: 'uri', uri: item.file_data.file_uri };
    }
    if (typeof item.inline_data?.data === 'string' && item.inline_data.data) {
      return { kind: 'base64', data: item.inline_data.data };
    }
  }
  return null;
}

async function persistGeneratedVideo(
  interactionId: string,
  payload: ExtractedVideoPayload,
  apiKey: string
): Promise<string> {
  const cache = getPersistedVideoCache();
  const cached = cache.get(interactionId);
  if (cached) return cached;

  let buffer: Buffer;
  if (payload.kind === 'base64') {
    buffer = Buffer.from(payload.data, 'base64');
  } else {
    let downloadUrl = payload.uri;
    if (downloadUrl.startsWith('files/')) {
      downloadUrl = `${GEMINI_API_BASE}/${downloadUrl}:download?alt=media`;
    } else if (
      downloadUrl.includes('/files/') &&
      !downloadUrl.includes(':download') &&
      !downloadUrl.includes('alt=media')
    ) {
      downloadUrl = `${downloadUrl}:download?alt=media`;
    } else if (downloadUrl.includes(':download') && !downloadUrl.includes('alt=media')) {
      downloadUrl = downloadUrl.includes('?') ? `${downloadUrl}&alt=media` : `${downloadUrl}?alt=media`;
    }

    let dlRes = await fetch(downloadUrl, {
      headers: { 'x-goog-api-key': apiKey },
      redirect: 'follow',
    });
    if (!dlRes.ok) {
      await new Promise((r) => setTimeout(r, 1800));
      dlRes = await fetch(downloadUrl, {
        headers: { 'x-goog-api-key': apiKey },
        redirect: 'follow',
      });
    }
    if (!dlRes.ok) {
      throw new Error(`Failed to download generated video (${dlRes.status})`);
    }
    const arrBuf = await dlRes.arrayBuffer();
    buffer = Buffer.from(arrBuf);
  }

  const filename = `vl-ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.mp4`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`ai-videos/${filename}`, buffer, {
      access: 'public',
      contentType: 'video/mp4',
      addRandomSuffix: false,
    });
    cache.set(interactionId, blob.url);
    return blob.url;
  }

  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  writeFileSync(join(UPLOADS_DIR, filename), buffer);
  const localUrl = `/api/v1/media/${filename}`;
  cache.set(interactionId, localUrl);
  return localUrl;
}

async function stitchSegmentsWithFfmpeg(segmentUrls: string[], origin: string): Promise<string> {
  if (segmentUrls.length === 1) return segmentUrls[0];
  const ffmpegBin = resolveFfmpegBinary();
  if (!ffmpegBin) {
    throw new Error('FFMPEG_UNAVAILABLE');
  }
  const tmpDir = os.tmpdir();
  const workId = `vl-creator-stitch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const localPaths: string[] = [];
  const listPath = path.join(tmpDir, `${workId}-list.txt`);
  const outPath = path.join(tmpDir, `${workId}-master.mp4`);

  try {
    for (let i = 0; i < segmentUrls.length; i++) {
      const rawUrl = segmentUrls[i];
      const absUrl = rawUrl.startsWith('http') ? rawUrl : `${origin}${rawUrl}`;
      const res = await fetch(absUrl);
      if (!res.ok) throw new Error(`Failed to fetch segment ${i + 1} (${res.status})`);
      const p = path.join(tmpDir, `${workId}-seg-${i}.mp4`);
      fs.writeFileSync(p, Buffer.from(await res.arrayBuffer()));
      localPaths.push(p);
    }

    const concatTxt = localPaths
      .map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`)
      .join('\n');
    fs.writeFileSync(listPath, concatTxt, 'utf8');

    try {
      await execFileAsync(
        ffmpegBin,
        ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', '-movflags', '+faststart', outPath],
        { timeout: 45000 }
      );
    } catch {
      await execFileAsync(
        ffmpegBin,
        [
          '-y',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          listPath,
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '21',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          '-movflags',
          '+faststart',
          outPath,
        ],
        { timeout: 52000 }
      );
    }

    const outBuf = fs.readFileSync(outPath);
    const filename = `vl-master-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.mp4`;
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`ai-videos/${filename}`, outBuf, {
        access: 'public',
        contentType: 'video/mp4',
        addRandomSuffix: false,
      });
      return blob.url;
    }
    if (!existsSync(UPLOADS_DIR)) mkdirSync(UPLOADS_DIR, { recursive: true });
    writeFileSync(join(UPLOADS_DIR, filename), outBuf);
    return `/api/v1/media/${filename}`;
  } finally {
    for (const p of [...localPaths, listPath, outPath]) {
      try {
        if (fs.existsSync(p)) fs.unlinkSync(p);
      } catch {}
    }
  }
}

async function resolveInlinePhotoInput(params: {
  photoDataUrl?: string;
  photoUrl?: string;
  origin: string;
}): Promise<{
  inlinePart: { type: 'image'; data: string; mime_type: string } | null;
  persistedPhotoUrl: string | null;
}> {
  const dataUrl = String(params.photoDataUrl || '').trim();
  if (dataUrl.startsWith('data:image/')) {
    const m = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (m) {
      const mimeType = m[1];
      const b64 = m[2];
      const buf = Buffer.from(b64, 'base64');
      let persistedPhotoUrl: string | null = null;
      const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
      const blobName = `ai-creator-photos/photo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
      if (process.env.BLOB_READ_WRITE_TOKEN && buf.byteLength <= 6 * 1024 * 1024) {
        try {
          const uploaded = await put(blobName, buf, {
            access: 'public',
            contentType: mimeType,
            addRandomSuffix: false,
          });
          persistedPhotoUrl = uploaded.url;
        } catch {}
      }
      return {
        inlinePart: { type: 'image', data: b64, mime_type: mimeType },
        persistedPhotoUrl,
      };
    }
  }

  const rawUrl = String(params.photoUrl || '').trim();
  if (rawUrl && (rawUrl.startsWith('http://') || rawUrl.startsWith('https://') || rawUrl.startsWith('/'))) {
    try {
      const abs = rawUrl.startsWith('http') ? rawUrl : `${params.origin}${rawUrl}`;
      const r = await fetch(abs, { signal: AbortSignal.timeout(8000) });
      if (r.ok) {
        const ct = r.headers.get('content-type') || 'image/jpeg';
        const mime = ct.split(';')[0].trim() || 'image/jpeg';
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.byteLength <= 6 * 1024 * 1024) {
          return {
            inlinePart: { type: 'image', data: buf.toString('base64'), mime_type: mime },
            persistedPhotoUrl: rawUrl,
          };
        }
      }
    } catch {}
  }

  return { inlinePart: null, persistedPhotoUrl: null };
}

/**
 * GET /api/v1/ai/generate-video?id=<interactionId>[&skipPersist=1]
 */
export async function GET(req: NextRequest) {
  const id = String(req.nextUrl.searchParams.get('id') || '').trim();
  const skipPersist = req.nextUrl.searchParams.get('skipPersist') === '1';

  if (!id) {
    const caller = resolveCallerIdentity(req);
    const quota = getOrInitUserQuota(caller.actorKey, caller.isAdmin);
    return NextResponse.json({
      ok: true,
      configured: Boolean(getApiKey()),
      model: VIDEO_MODEL_ID,
      supportedResolutions: ['720p', '1080p'],
      supportedAspectRatios: ['16:9', '9:16'],
      supportedDurations: [10, 15, 20, 30, 45, 60],
      defaultDuration: 60,
      categories: Object.entries(CREATOR_CATEGORY_META).map(([key, val]) => ({
        id: key,
        label: val.label,
      })),
      quota: {
        username: caller.username,
        authenticated: caller.authenticated,
        isAdmin: caller.isAdmin,
        creditsUsedToday: quota.creditsUsedToday,
        videosGeneratedToday: quota.videosGeneratedToday,
        dailyCreditCap: quota.dailyCreditCap,
        remainingCreditsToday: Math.max(0, quota.dailyCreditCap - quota.creditsUsedToday),
      },
    });
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json({ error: 'GEMINI_API_KEY is not configured on the server.' }, { status: 503 });
  }

  const cache = getPersistedVideoCache();
  if (!skipPersist && cache.has(id)) {
    return NextResponse.json({
      ok: true,
      id,
      status: 'completed',
      videoUrl: cache.get(id),
      model: VIDEO_MODEL_ID,
    });
  }

  try {
    const pollRes = await fetch(`${GEMINI_API_BASE}/interactions/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: { 'x-goog-api-key': apiKey },
      cache: 'no-store',
    });
    const data = await pollRes.json().catch(() => ({}));
    if (!pollRes.ok) {
      return NextResponse.json(
        { error: data?.error?.message || `Gemini status check failed (${pollRes.status})` },
        { status: pollRes.status }
      );
    }

    const status = String(data.status || 'in_progress').toLowerCase();
    if (status === 'completed') {
      const payload = extractVideoPayloadFromInteraction(data);
      if (!payload) {
        return NextResponse.json({
          ok: false,
          id,
          status: 'failed',
          error: 'Generation completed without a playable video output. Try adjusting your prompt.',
        });
      }
      if (skipPersist) {
        return NextResponse.json({
          ok: true,
          id,
          status: 'completed',
          readyForExtension: true,
          model: VIDEO_MODEL_ID,
        });
      }
      const videoUrl = await persistGeneratedVideo(id, payload, apiKey);
      return NextResponse.json({
        ok: true,
        id,
        status: 'completed',
        videoUrl,
        model: VIDEO_MODEL_ID,
      });
    }

    if (status === 'failed' || status === 'cancelled' || status === 'incomplete') {
      return NextResponse.json({
        ok: false,
        id,
        status,
        error: data?.error?.message || `Video generation ended with status: ${status}`,
      });
    }

    return NextResponse.json({
      ok: true,
      id,
      status,
      model: VIDEO_MODEL_ID,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unexpected error polling AI video generation.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/v1/ai/generate-video
 * - action: 'quota_status' | 'set_spending_cap' -> Per-user AI Creator Studio spending controls
 * - action: 'apply_watermark' -> Optional VibeLoop branded MP4 watermark (preserves clean original MP4!)
 * - action: 'stitch_segments' -> Stitches 30s + 15s/30s chapters into a single 45s / 60s master MP4
 * - action: 'plan_storyboard' -> Free (0 credit) Gemini Director screenplay, scenes, Kling prompts & hashtags
 * - action: 'extend_turn' -> Launches stateful continuation via previous_interaction_id
 * - action: 'generate' -> Launches Gemini Omni 1.2 Flash (Text-to-Video or Photo-to-Video!)
 * - action: 'publish_to_feed' -> Publishes generated AI video (watermarked or original) to user's profile & feed!
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || 'generate');
  const origin = getOriginFromReq(req);

  // 1. Per-User Spending Controls & Quota Status
  if (action === 'quota_status' || action === 'set_spending_cap') {
    const db = await readDbAsync();
    const caller = resolveCallerIdentity(req, db);
    const quota = getOrInitUserQuota(caller.actorKey, caller.isAdmin);
    if (action === 'set_spending_cap') {
      const requestedCap = Math.min(9600, Math.max(120, Math.round(Number(body.dailyCreditCap || 1200))));
      quota.dailyCreditCap = requestedCap;
    }
    return NextResponse.json({
      ok: true,
      quota: {
        username: caller.username,
        authenticated: caller.authenticated,
        isAdmin: caller.isAdmin,
        creditsUsedToday: quota.creditsUsedToday,
        videosGeneratedToday: quota.videosGeneratedToday,
        dailyCreditCap: quota.dailyCreditCap,
        remainingCreditsToday: Math.max(0, quota.dailyCreditCap - quota.creditsUsedToday),
      },
    });
  }

  // 2. Optional VibeLoop Watermark on Shared / Exported Video (Preserves Original Creator Asset!)
  if (action === 'apply_watermark') {
    const sourceUrl = String(body.videoUrl || '').trim();
    if (!sourceUrl) {
      return NextResponse.json({ error: 'Missing videoUrl to watermark.' }, { status: 400 });
    }
    const db = await readDbAsync();
    const caller = resolveCallerIdentity(req, db);
    try {
      const wm = await runFfmpegOfficialWatermark({
        origin,
        sourceUrl,
        creatorUsername: String(body.creatorUsername || caller.username || 'vibeloop'),
        itemId: `creator-${Date.now().toString(36)}`,
      });
      return NextResponse.json({
        ok: true,
        watermarkedVideoUrl: wm.url,
        originalVideoUrl: sourceUrl,
        sizeBytes: wm.sizeBytes,
      });
    } catch (err: any) {
      return NextResponse.json(
        { error: err?.message || 'Could not apply VibeLoop watermark.' },
        { status: 500 }
      );
    }
  }

  // 3. Stitch Multi-Chapter Extended Short Movie (45s / 60s single MP4!)
  if (action === 'stitch_segments') {
    const segmentUrls: string[] = Array.isArray(body.segmentUrls)
      ? body.segmentUrls.map((u: any) => String(u || '').trim()).filter(Boolean)
      : [];
    if (segmentUrls.length === 0) {
      return NextResponse.json({ error: 'No video segments provided to stitch.' }, { status: 400 });
    }
    try {
      const masterVideoUrl = await stitchSegmentsWithFfmpeg(segmentUrls, origin);
      return NextResponse.json({
        ok: true,
        videoUrl: masterVideoUrl,
        stitchedCount: segmentUrls.length,
      });
    } catch (err: any) {
      if (String(err?.message || '').includes('FFMPEG_UNAVAILABLE')) {
        return NextResponse.json({
          ok: true,
          videoUrl: segmentUrls[0],
          segmentUrls,
        });
      }
      return NextResponse.json(
        { error: err?.message || 'Failed to stitch extended video segments.' },
        { status: 500 }
      );
    }
  }

  // 4. Publish to Creator Profile, For You Feed & VL Tube
  if (action === 'publish_to_feed') {
    const rawVideoUrl = String(body.videoUrl || '').trim();
    const rawCaption = String(body.caption || body.prompt || 'AI Generated Video on VibeLoop').trim();
    const duration = Math.min(90, Math.max(3, Number(body.duration || 60)));
    const isNewArrival = Boolean(body.tagAsNewArrival);
    const applyWatermark = Boolean(body.applyWatermark);
    const categoryTag = body.category ? String(body.category).replace(/[^a-z0-9_]/gi, '').toLowerCase() : '';
    if (!rawVideoUrl) {
      return NextResponse.json({ error: 'Missing videoUrl to publish.' }, { status: 400 });
    }

    const db = await readDbAsync();
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = verifySessionToken(token);
    let creatorId = db.users[0]?.id || '00000000-0000-4000-8000-000000000002';
    let creatorUsername = 'vibeloop';
    if (session) {
      const acct = ensureSessionAccount(db, session);
      if (acct?.user?.id) creatorId = acct.user.id;
      if (acct?.profile?.username) creatorUsername = acct.profile.username;
    }

    let finalPublishedUrl = rawVideoUrl;
    if (applyWatermark && !body.alreadyWatermarked) {
      try {
        const wm = await runFfmpegOfficialWatermark({
          origin,
          sourceUrl: rawVideoUrl,
          creatorUsername,
          itemId: `pub-${Date.now().toString(36)}`,
        });
        if (wm?.url) finalPublishedUrl = wm.url;
      } catch {
        // Keep unwatermarked original if FFmpeg binary unavailable
      }
    }

    const catHash = categoryTag ? ` #${categoryTag}` : '';
    const suffixTags = isNewArrival
      ? ` #newarrival #aicreatorstudio #aivideo #vibeloop${catHash}`
      : ` #aicreatorstudio #aivideo #vibeloop${catHash}`;
    const caption = rawCaption.includes('#') ? rawCaption : `${rawCaption}${suffixTags}`;
    const hashtags = extractHashtags(caption);

    // Business Ad Boost Commercials (`promoteAsPlatformAd: true`) automatically enter live VibeLoop ad pods!
    const promoteAsAd = Boolean(body.promoteAsPlatformAd && body.adProductTitle);
    const id = promoteAsAd
      ? `vid-ai-sell-${randomUUID().slice(0, 8)}`
      : `vid-ai-${randomUUID().slice(0, 8)}`;
    const adPrice = Math.max(0, Number(body.adProductPriceUsd || 29.99));
    const linkedProduct = promoteAsAd
      ? {
          id: `ai-biz-${id}`,
          title: String(body.adProductTitle).trim().slice(0, 90),
          priceUsd: adPrice,
          priceDisplay: adPrice > 0 ? `$${adPrice.toFixed(2)}` : 'Learn More',
          imageUrl: String(body.coverUrl || '/media/new-arrival-sphera-bazaar-cover.jpg'),
          ctaText: String(body.adCtaText || 'Shop →'),
          brand: `@${creatorUsername} · VibeLoop Business`,
          pillarBadge: '🚀 Featured Business Ad',
          sku: id.toUpperCase(),
          adPillar: 'bazaar',
        }
      : undefined;

    db.videos.unshift({
      id,
      creatorId,
      caption,
      hashtags: hashtags.length > 0 ? hashtags : ['aicreatorstudio', 'aivideo', 'vibeloop'],
      visibility: 'public',
      status: 'published',
      videoUrl: finalPublishedUrl,
      shareMp4Url: finalPublishedUrl,
      originalCleanVideoUrl: rawVideoUrl,
      coverUrl: String(body.coverUrl || '/media/new-arrival-sphera-bazaar-cover.jpg'),
      duration,
      hue1: 176,
      hue2: 252,
      viewsCount: 1,
      completionRate: 0.97,
      likesCount: 1,
      commentsCount: 0,
      bookmarksCount: 0,
      sharesCount: 0,
      soundTrackId: String(body.soundTrackId || 'original'),
      ...(body.voiceoverUrl ? { voiceoverUrl: String(body.voiceoverUrl) } : {}),
      ...(linkedProduct ? { linkedProduct } : {}),
      captions:
        Array.isArray(body.customCaptions) && body.customCaptions.length > 0
          ? body.customCaptions
          : generateTimedCaptions(String(body.voiceoverText || caption), duration),
      createdAt: new Date().toISOString(),
    } as any);

    await writeDbAsync(db);
    return NextResponse.json({
      ok: true,
      videoId: id,
      feedUrl: `/?v=${encodeURIComponent(id)}`,
      videoUrl: finalPublishedUrl,
      originalVideoUrl: rawVideoUrl,
      watermarked: finalPublishedUrl !== rawVideoUrl || Boolean(body.alreadyWatermarked),
    });
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured yet on the server.' },
      { status: 503 }
    );
  }

  const aspectRatio: '16:9' | '9:16' = body.aspectRatio === '9:16' ? '9:16' : '16:9';
  const resolution: '720p' | '1080p' = body.resolution === '1080p' ? '1080p' : '720p';
  const category: CreatorCategoryId | undefined =
    body.category && Object.prototype.hasOwnProperty.call(CREATOR_CATEGORY_META, body.category)
      ? (body.category as CreatorCategoryId)
      : undefined;

  // 5. Stateful extension turn via previous_interaction_id
  if (action === 'extend_turn') {
    const previousInteractionId = String(body.previousInteractionId || '').trim();
    const extensionPrompt = String(body.extensionPrompt || '').trim();
    const extDur = Math.min(10, Math.max(3, Math.round(Number(body.extensionDuration || 10))));
    if (!previousInteractionId || !extensionPrompt) {
      return NextResponse.json(
        { error: 'Missing previousInteractionId or extensionPrompt for video continuation.' },
        { status: 400 }
      );
    }

    const launchExtension = async () =>
      fetch(`${GEMINI_API_BASE}/interactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
          'Api-Revision': '2026-05-20',
        },
        body: JSON.stringify({
          model: VIDEO_MODEL_ID,
          background: true,
          previous_interaction_id: previousInteractionId,
          input: [{ type: 'text', text: extensionPrompt }],
          response_format: {
            type: 'video',
            delivery: 'uri',
            aspect_ratio: aspectRatio,
            resolution,
            duration: `${extDur}s`,
          },
        }),
      });

    try {
      let extRes = await launchExtension();
      if (!extRes.ok && extRes.status >= 500) {
        await new Promise((r) => setTimeout(r, 1500));
        extRes = await launchExtension();
      }

      const extData = await extRes.json().catch(() => ({}));
      if (!extRes.ok) {
        return NextResponse.json(
          { error: extData?.error?.message || `Gemini extension request failed (${extRes.status})` },
          { status: extRes.status }
        );
      }

      const extId = String(extData.id || '');
      const extStatus = String(extData.status || 'queued').toLowerCase();
      if (extStatus === 'completed' && !body.hasMoreExtensions) {
        const payload = extractVideoPayloadFromInteraction(extData);
        if (payload) {
          const videoUrl = await persistGeneratedVideo(extId, payload, apiKey);
          return NextResponse.json({
            ok: true,
            id: extId,
            status: 'completed',
            videoUrl,
            model: VIDEO_MODEL_ID,
          });
        }
      }

      return NextResponse.json({
        ok: true,
        id: extId,
        status: extStatus,
        model: VIDEO_MODEL_ID,
        extensionDuration: extDur,
      });
    } catch (err: any) {
      return NextResponse.json(
        { error: err?.message || 'Failed to launch seamless video extension.' },
        { status: 500 }
      );
    }
  }

  const prompt = String(body.prompt || '').trim();
  if (!prompt || prompt.length < 3) {
    return NextResponse.json(
      { error: 'Please enter a descriptive idea, script, or scene prompt (at least 3 characters).' },
      { status: 400 }
    );
  }

  const requestedDuration = Math.min(60, Math.max(8, Math.round(Number(body.duration || 30))));
  const withSound = body.withSound !== false;
  const photoRole: 'first_frame' | 'reference' =
    body.photoRole === 'reference' ? 'reference' : 'first_frame';
  const hasPhotoInput = Boolean(body.photoDataUrl || body.photoUrl);
  const photoBindingPrefix = hasPhotoInput
    ? photoRole === 'first_frame'
      ? 'Use this uploaded image as the starting frame and animate the subject and environment naturally with smooth cinematic motion. '
      : 'Use the uploaded image as the primary character, product, and visual style reference throughout the scene. '
    : '';

  // 6. Free 0-Credit Gemini Screenplay, Storyboard, Kling Prompts & Hashtag Planner
  if (action === 'plan_storyboard') {
    const storyboard = await planCommercialStoryboard(
      prompt,
      requestedDuration,
      aspectRatio,
      withSound,
      apiKey,
      category,
      photoBindingPrefix
    );
    return NextResponse.json({
      ok: true,
      storyboard,
      duration: storyboard.durationSec,
      aspectRatio,
      resolution,
      estimatedCredits: estimateVideoCredits(storyboard.durationSec, resolution),
    });
  }

  // 7. Enforce Per-User Spending Control Cap when launched from AI Creator Studio UI
  const estimatedCredits = estimateVideoCredits(requestedDuration, resolution);
  let updatedQuotaInfo: any = undefined;
  if (body.enforceStudioQuota && !body.isContinuationPartB) {
    const caller = resolveCallerIdentity(req);
    const quota = getOrInitUserQuota(caller.actorKey, caller.isAdmin);
    if (quota.creditsUsedToday + estimatedCredits > quota.dailyCreditCap) {
      return NextResponse.json(
        {
          error: `Daily Studio Spending Cap reached (${quota.creditsUsedToday} / ${quota.dailyCreditCap} VL Credits used today; this ${requestedDuration}s render needs ${estimatedCredits} VL Credits). Raise your Daily Spending Cap in the Studio Spending Guard bar to continue.`,
          code: 'SPENDING_CAP_REACHED',
          quota: {
            creditsUsedToday: quota.creditsUsedToday,
            dailyCreditCap: quota.dailyCreditCap,
            estimatedCredits,
          },
        },
        { status: 429 }
      );
    }
    quota.creditsUsedToday += estimatedCredits;
    quota.videosGeneratedToday += 1;
    updatedQuotaInfo = {
      creditsUsedToday: quota.creditsUsedToday,
      videosGeneratedToday: quota.videosGeneratedToday,
      dailyCreditCap: quota.dailyCreditCap,
      remainingCreditsToday: Math.max(0, quota.dailyCreditCap - quota.creditsUsedToday),
    };
  }

  const { inlinePart, persistedPhotoUrl } = hasPhotoInput
    ? await resolveInlinePhotoInput({
        photoDataUrl: body.photoDataUrl,
        photoUrl: body.photoUrl,
        origin,
      })
    : { inlinePart: null, persistedPhotoUrl: null };

  const effectivePrefix = inlinePart ? photoBindingPrefix : '';

  const storyboard =
    body.customStoryboard && typeof body.customStoryboard === 'object'
      ? hydrateCustomStoryboard(
          body.customStoryboard,
          prompt,
          requestedDuration,
          withSound,
          aspectRatio,
          category,
          effectivePrefix
        )
      : await planCommercialStoryboard(
          prompt,
          requestedDuration,
          aspectRatio,
          withSound,
          apiKey,
          category,
          effectivePrefix
        );

  const launchInitialTurn = async (usePhoto: boolean) => {
    const inputArr: any[] =
      usePhoto && inlinePart
        ? [inlinePart, { type: 'text', text: storyboard.compiledOmniPrompt }]
        : [{ type: 'text', text: storyboard.compiledOmniPrompt }];

    return fetch(`${GEMINI_API_BASE}/interactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
        'Api-Revision': '2026-05-20',
      },
      body: JSON.stringify({
        model: VIDEO_MODEL_ID,
        background: true,
        input: inputArr,
        response_format: {
          type: 'video',
          delivery: 'uri',
          aspect_ratio: aspectRatio,
          resolution,
          duration: `${storyboard.baseDurationSec}s`,
        },
      }),
    });
  };

  try {
    let usedPhotoReference = Boolean(inlinePart);
    let createRes = await launchInitialTurn(usedPhotoReference);

    // Graceful fallback if image-to-video upload is regionally restricted on the API gateway
    if (!createRes.ok && usedPhotoReference && createRes.status >= 400 && createRes.status < 500 && createRes.status !== 402 && createRes.status !== 429) {
      usedPhotoReference = false;
      createRes = await launchInitialTurn(false);
    }

    const data = await createRes.json().catch(() => ({}));
    if (!createRes.ok) {
      metric('ai_video.generation_started', 1, {
        outcome: 'error',
        category: String(category || 'cinematic_lifestyle'),
      });
      return NextResponse.json(
        { error: data?.error?.message || `Gemini video request failed (${createRes.status})` },
        { status: createRes.status }
      );
    }

    metric('ai_video.generation_started', 1, {
      outcome: 'success',
      category: String(category || 'cinematic_lifestyle'),
    });
    const id = String(data.id || '');
    const status = String(data.status || 'queued').toLowerCase();

    if (status === 'completed' && storyboard.extensionTurns.length === 0 && !storyboard.partBPlan) {
      const payload = extractVideoPayloadFromInteraction(data);
      if (payload) {
        const videoUrl = await persistGeneratedVideo(id, payload, apiKey);
        return NextResponse.json({
          ok: true,
          id,
          status: 'completed',
          videoUrl,
          persistedPhotoUrl,
          usedPhotoReference,
          model: VIDEO_MODEL_ID,
          duration: storyboard.durationSec,
          extensionTurns: [],
          storyboard,
          estimatedCredits,
          quota: updatedQuotaInfo,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      id,
      status,
      persistedPhotoUrl,
      usedPhotoReference,
      model: VIDEO_MODEL_ID,
      aspectRatio,
      resolution,
      duration: storyboard.durationSec,
      baseDuration: storyboard.baseDurationSec,
      extensionTurns: storyboard.extensionTurns,
      partBPlan: storyboard.partBPlan || null,
      storyboard,
      estimatedCredits,
      quota: updatedQuotaInfo,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to launch Gemini AI video generation.' },
      { status: 500 }
    );
  }
}
