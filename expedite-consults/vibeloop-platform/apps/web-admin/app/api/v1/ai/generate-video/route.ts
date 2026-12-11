import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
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

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const VIDEO_MODEL_ID = 'gemini-omni-1.2-flash';
const DIRECTOR_MODELS = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;

export interface CommercialStoryboardPlan {
  brandOrSubject: string;
  narrationStyle: 'off_camera_voiceover' | 'cinematic_audio_only' | 'on_camera_presenter';
  durationSec: number;
  act1Range: string;
  act2Range: string;
  act3Range: string;
  act1Opening: string;
  act2Showcase: string;
  act3ClosingResolve: string;
  closingTitleText: string;
  voiceoverScript: string;
  voiceoverWordCount: number;
  maxVoiceoverWords: number;
  speechEndSec: number;
  soundDesign: string;
  compiledOmniPrompt: string;
}

const g = globalThis as any;
function getPersistedVideoCache(): Map<string, string> {
  if (!g.__vlAiVideoUrlCache) {
    g.__vlAiVideoUrlCache = new Map<string, string>();
  }
  return g.__vlAiVideoUrlCache as Map<string, string>;
}

function getApiKey(): string {
  return String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
}

function countWords(text: string): number {
  const cleaned = String(text || '').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

function computeActTimings(durationSec: number): {
  t1: number;
  t2: number;
  speechEndSec: number;
  maxVoiceoverWords: number;
  act1Range: string;
  act2Range: string;
  act3Range: string;
} {
  const d = Math.min(15, Math.max(8, Math.round(durationSec || 15)));
  const t1 = d >= 14 ? 5 : d >= 12 ? 4 : 3;
  const t2 = d >= 14 ? 11 : d >= 12 ? 9 : d - 3;
  const speechEndSec = Number(Math.max(4, d - 2.5).toFixed(1));
  // 1.8 words/sec calm broadcast cadence inside speechEndSec ensures 100% completion before final 2.5s visual/music hold
  const maxVoiceoverWords = Math.max(9, Math.min(23, Math.floor(speechEndSec * 1.8)));
  return {
    t1,
    t2,
    speechEndSec,
    maxVoiceoverWords,
    act1Range: `0-${t1}s`,
    act2Range: `${t1}-${t2}s`,
    act3Range: `${t2}-${d}s`,
  };
}

function enforceVoiceoverWordBudget(rawScript: string, maxWords: number): string {
  const cleaned = String(rawScript || '')
    .replace(/\s+/g, ' ')
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .trim();
  if (!cleaned) return '';

  const words = cleaned.split(/\s+/);
  if (words.length <= maxWords) {
    return /[.!?]$/.test(cleaned) ? cleaned : `${cleaned}.`;
  }

  // Prefer keeping complete sentences that fit inside maxWords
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
  if (acc && countWords(acc) >= Math.min(7, maxWords)) {
    return acc;
  }

  // Otherwise trim cleanly at clause/phrase boundary and close with a period
  const sliced = words
    .slice(0, maxWords)
    .join(' ')
    .replace(/[,;:\-–—]+$/, '')
    .replace(/\b(and|or|but|with|for|to|in|of|the|a|an)$/i, '')
    .trim();
  return /[.!?]$/.test(sliced) ? sliced : `${sliced}.`;
}

function detectExplicitPresenterRequest(rawPrompt: string): boolean {
  return /\b(spokesperson|presenter|talking head|speaking to (?:the )?camera|talk(?:ing)? directly to camera|host on camera|monologue on camera)\b/i.test(
    rawPrompt
  );
}

function detectPureVisualCinematicPrompt(rawPrompt: string): boolean {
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
  // Look for uppercase acronyms like ISACA, AWS, DJI, etc.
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

function compileOmniPromptFromPlan(
  plan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt'>,
  withSound: boolean
): string {
  const cleanAct1 = plan.act1Opening.replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
  const cleanAct2 = plan.act2Showcase.replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
  const cleanAct3 = plan.act3ClosingResolve.replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
  const titleCue = plan.closingTitleText.trim()
    ? ` Clean, crisp on-screen closing title text reads "${plan.closingTitleText.trim()}".`
    : '';

  const visualTimeline = [
    `Complete, coherent ${plan.durationSec}-second commercial film for ${plan.brandOrSubject} with a clear beginning, middle, and fully resolved ending.`,
    `[${plan.act1Range}] Opening Scene: ${cleanAct1}.`,
    `[${plan.act2Range}] Core Story & Value Showcase: ${cleanAct2}.`,
    `[${plan.act3Range}] Final Resolve & Hero Ending: ${cleanAct3}.${titleCue} Camera movement settles smoothly into a poised, steady 2-second final hero hold so the scene finishes completely without any abrupt cut.`,
  ];

  if (!withSound) {
    visualTimeline.push(
      'Silent visual commercial. No spoken dialogue, no lip-syncing to camera. Photorealistic high-definition cinematography, natural human motion, coherent visual storytelling.'
    );
    return visualTimeline.join(' ');
  }

  if (plan.narrationStyle === 'cinematic_audio_only' || !plan.voiceoverScript.trim()) {
    visualTimeline.push(
      `Audio & Music Direction: ${plan.soundDesign || 'Rich synchronized stereo ambience and modern studio score'} that builds naturally and resolves cleanly on a finished musical chord at ${plan.durationSec}s. No spoken dialogue and no talking-head lip-syncing.`
    );
    return visualTimeline.join(' ');
  }

  if (plan.narrationStyle === 'on_camera_presenter') {
    visualTimeline.push(
      `Spoken Dialogue & Audio Direction: Clear, natural studio voice delivers this exact complete message calmly and finishes speaking completely before ${plan.speechEndSec}s: "${plan.voiceoverScript}". From ${plan.speechEndSec}s to ${plan.durationSec}s, no new words are spoken — the speaker rests with a confident, natural closed-mouth smile while ${plan.soundDesign || 'warm background studio music'} resolves on a clean final chord.`
    );
    return visualTimeline.join(' ');
  }

  // Default & best for commercials: visual B-roll action scenes + off-camera studio voiceover!
  visualTimeline.push(
    `Visual Acting Rule: Show real-world visual action and authentic environments matching the story — DO NOT show a static talking-head spokesperson lip-syncing to the camera; people on screen interact naturally with their work, product, or team without speaking to camera.`,
    `Audio & Off-Camera Voiceover Direction: Warm, authoritative off-camera broadcast narrator speaks clearly at an unhurried pace and finishes speaking completely by ${plan.speechEndSec}s: "${plan.voiceoverScript}". From ${plan.speechEndSec}s to ${plan.durationSec}s, zero spoken words — ${plan.soundDesign || 'uplifting modern cinematic music and subtle ambient studio sound'} resolves smoothly on a finished closing chord.`
  );

  return visualTimeline.join(' ');
}

function buildFallbackStoryboard(
  rawPrompt: string,
  durationSec: number,
  withSound: boolean
): CommercialStoryboardPlan {
  const timings = computeActTimings(durationSec);
  const brandOrSubject = detectBrandOrSubjectFallback(rawPrompt);
  const pureVisual = detectPureVisualCinematicPrompt(rawPrompt);
  const explicitPresenter = detectExplicitPresenterRequest(rawPrompt);

  const narrationStyle: CommercialStoryboardPlan['narrationStyle'] = !withSound || pureVisual
    ? 'cinematic_audio_only'
    : explicitPresenter
    ? 'on_camera_presenter'
    : 'off_camera_voiceover';

  const voiceoverScript =
    narrationStyle === 'cinematic_audio_only'
      ? ''
      : enforceVoiceoverWordBudget(rawPrompt, timings.maxVoiceoverWords);

  const act1Opening = pureVisual
    ? `Establishing cinematic shot introducing ${rawPrompt.trim().replace(/[.]+$/, '')} with crisp lighting and purposeful camera movement`
    : `Cinematic establishing shot showcasing ${brandOrSubject} in an authentic, modern real-world environment with confident professionals and purposeful visual focus`;

  const act2Showcase = pureVisual
    ? `Dynamic mid-sequence visual progression showcasing the richest motion, texture, and focal details of ${brandOrSubject} in smooth continuous cinematography`
    : `Engaging close-up and medium visual showcase demonstrating the real-world impact, craftsmanship, and core value of ${brandOrSubject} in action`;

  const act3ClosingResolve = `Polished final hero composition celebrating ${brandOrSubject} under warm studio rim lighting as all motion settles cleanly onto a composed closing frame`;
  const closingTitleText = brandOrSubject.split(/\s+/).slice(0, 4).join(' ');
  const soundDesign = 'Uplifting modern broadcast soundtrack with subtle natural room ambience';

  const basePlan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt'> = {
    brandOrSubject,
    narrationStyle,
    durationSec,
    act1Range: timings.act1Range,
    act2Range: timings.act2Range,
    act3Range: timings.act3Range,
    act1Opening,
    act2Showcase,
    act3ClosingResolve,
    closingTitleText,
    voiceoverScript,
    voiceoverWordCount: countWords(voiceoverScript),
    maxVoiceoverWords: timings.maxVoiceoverWords,
    speechEndSec: timings.speechEndSec,
    soundDesign,
  };

  return {
    ...basePlan,
    compiledOmniPrompt: compileOmniPromptFromPlan(basePlan, withSound),
  };
}

/**
 * One-Shot AI Commercial Director:
 * Uses Gemini 4 Hydrogen (zero video credits) to convert raw marketing copy, product pitches,
 * or rough prompts into a 3-scene timecoded visual storyboard + exact word-budgeted broadcast voiceover
 * that finishes 2.5s before the end of the clip so ONE single video generation pass comes out complete and coherent.
 */
async function planOneShotCommercial(
  rawPrompt: string,
  durationSec: number,
  aspectRatio: '16:9' | '9:16',
  withSound: boolean,
  apiKey: string
): Promise<CommercialStoryboardPlan> {
  const timings = computeActTimings(durationSec);
  const explicitPresenter = detectExplicitPresenterRequest(rawPrompt);
  const framingNote =
    aspectRatio === '9:16'
      ? 'vertical 9:16 mobile reel framing with centered subject composition'
      : 'widescreen 16:9 broadcast commercial framing';

  const directorInstruction = `You are an award-winning Commercial Film Director preparing a ONE-SHOT ${durationSec}-second ${framingNote} video specification for Gemini Omni 1.2 Flash.

USER INPUT / SCRIPT:
"""
${rawPrompt.trim()}
"""

CRITICAL PROBLEMS YOU MUST PREVENT:
1. NEVER let the video turn into a random static talking-head avatar mumbling or cutting off mid-sentence! Unless explicitPresenter=${explicitPresenter} is true, set narrationStyle to "off_camera_voiceover" (for brand/product/educational/career copy) or "cinematic_audio_only" (ONLY when the user input is purely a visual camera/music/film scene with no brand message or speech).
2. Translate abstract marketing sentences (like "55 years equipping professionals", "advancing trust in technology", "organic ingredients", "fast shipping") into CONCRETE, MEANINGFUL VISUAL B-ROLL SCENES showing real people, products, and environments visibly demonstrating that exact story! People in B-roll scenes must be actively working, collaborating, or using the product — NOT speaking/lip-syncing to the camera.
3. STRICT VOICEOVER TIMING BUDGET (NO CUT-OFFS):
   - Total video length is ${durationSec} seconds.
   - All spoken voiceover MUST finish completely by ${timings.speechEndSec} seconds so the final 2.5 seconds (${timings.speechEndSec}s–${durationSec}s) settle cleanly on a closing hero visual + musical resolve with ZERO cut-off words.
   - Therefore, if narrationStyle is "off_camera_voiceover" or "on_camera_presenter", voiceoverScript MUST be 1 to 2 complete, natural, grammatically finished sentences containing AT MOST ${timings.maxVoiceoverWords} WORDS TOTAL, preserving the brand/product name and core message. If narrationStyle is "cinematic_audio_only", set voiceoverScript to "".
4. THREE COMPLETE VISUAL ACTS:
   - act1Opening ([${timings.act1Range}]): Concrete opening visual hook establishing the subject/brand world in motion (18–32 words, concrete visual details only).
   - act2Showcase ([${timings.act2Range}]): Concrete middle showcase visually proving the benefit, product, credential, or transformation described by the user (18–34 words, concrete visual details only).
   - act3ClosingResolve ([${timings.act3Range}]): Decisive closing hero shot that brings the visual story to a complete, satisfying finish and holds steady for the final 2 seconds (16–28 words).
   - closingTitleText: Short, clean closing on-screen brand/headline title (2 to 5 words max, e.g. "ISACA — Advancing Digital Trust" or the product name).
   - soundDesign: Brief music & stereo ambience direction (10–18 words) that resolves on a clean final chord at ${durationSec}s.`;

  const schema = {
    type: 'object',
    properties: {
      brandOrSubject: { type: 'string' },
      narrationStyle: {
        type: 'string',
        enum: ['off_camera_voiceover', 'cinematic_audio_only', 'on_camera_presenter'],
      },
      act1Opening: { type: 'string' },
      act2Showcase: { type: 'string' },
      act3ClosingResolve: { type: 'string' },
      closingTitleText: { type: 'string' },
      voiceoverScript: { type: 'string' },
      soundDesign: { type: 'string' },
    },
    required: [
      'brandOrSubject',
      'narrationStyle',
      'act1Opening',
      'act2Showcase',
      'act3ClosingResolve',
      'closingTitleText',
      'voiceoverScript',
      'soundDesign',
    ],
  };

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
            schema,
          },
        }),
        signal: AbortSignal.timeout(9000),
      });

      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      const rawJson = extractTextFromInteractionResponse(data);
      if (!rawJson) continue;

      const parsed = JSON.parse(rawJson);
      if (!parsed?.act1Opening || !parsed?.act2Showcase || !parsed?.act3ClosingResolve) {
        continue;
      }

      const narrationStyle: CommercialStoryboardPlan['narrationStyle'] = !withSound
        ? 'cinematic_audio_only'
        : parsed.narrationStyle === 'cinematic_audio_only'
        ? 'cinematic_audio_only'
        : explicitPresenter && parsed.narrationStyle === 'on_camera_presenter'
        ? 'on_camera_presenter'
        : 'off_camera_voiceover';

      const voiceoverScript =
        narrationStyle === 'cinematic_audio_only'
          ? ''
          : enforceVoiceoverWordBudget(String(parsed.voiceoverScript || ''), timings.maxVoiceoverWords);

      const basePlan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt'> = {
        brandOrSubject: String(parsed.brandOrSubject || detectBrandOrSubjectFallback(rawPrompt)).trim(),
        narrationStyle,
        durationSec,
        act1Range: timings.act1Range,
        act2Range: timings.act2Range,
        act3Range: timings.act3Range,
        act1Opening: String(parsed.act1Opening).trim(),
        act2Showcase: String(parsed.act2Showcase).trim(),
        act3ClosingResolve: String(parsed.act3ClosingResolve).trim(),
        closingTitleText: String(parsed.closingTitleText || '').trim().slice(0, 48),
        voiceoverScript,
        voiceoverWordCount: countWords(voiceoverScript),
        maxVoiceoverWords: timings.maxVoiceoverWords,
        speechEndSec: timings.speechEndSec,
        soundDesign: String(parsed.soundDesign || 'Uplifting modern studio commercial score').trim(),
      };

      return {
        ...basePlan,
        compiledOmniPrompt: compileOmniPromptFromPlan(basePlan, withSound),
      };
    } catch {
      // Try next director model or deterministic fallback
    }
  }

  return buildFallbackStoryboard(rawPrompt, durationSec, withSound);
}

function hydrateCustomStoryboard(
  custom: any,
  rawPrompt: string,
  durationSec: number,
  withSound: boolean
): CommercialStoryboardPlan {
  const timings = computeActTimings(durationSec);
  const fallback = buildFallbackStoryboard(rawPrompt, durationSec, withSound);
  const narrationStyle: CommercialStoryboardPlan['narrationStyle'] = !withSound
    ? 'cinematic_audio_only'
    : custom?.narrationStyle === 'cinematic_audio_only' || custom?.narrationStyle === 'on_camera_presenter'
    ? custom.narrationStyle
    : 'off_camera_voiceover';

  const voiceoverScript =
    narrationStyle === 'cinematic_audio_only'
      ? ''
      : enforceVoiceoverWordBudget(
          String(custom?.voiceoverScript ?? fallback.voiceoverScript),
          timings.maxVoiceoverWords
        );

  const basePlan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt'> = {
    brandOrSubject: String(custom?.brandOrSubject || fallback.brandOrSubject).trim(),
    narrationStyle,
    durationSec,
    act1Range: timings.act1Range,
    act2Range: timings.act2Range,
    act3Range: timings.act3Range,
    act1Opening: String(custom?.act1Opening || fallback.act1Opening).trim(),
    act2Showcase: String(custom?.act2Showcase || fallback.act2Showcase).trim(),
    act3ClosingResolve: String(custom?.act3ClosingResolve || fallback.act3ClosingResolve).trim(),
    closingTitleText: String(custom?.closingTitleText ?? fallback.closingTitleText).trim().slice(0, 48),
    voiceoverScript,
    voiceoverWordCount: countWords(voiceoverScript),
    maxVoiceoverWords: timings.maxVoiceoverWords,
    speechEndSec: timings.speechEndSec,
    soundDesign: String(custom?.soundDesign || fallback.soundDesign).trim(),
  };

  return {
    ...basePlan,
    compiledOmniPrompt: compileOmniPromptFromPlan(basePlan, withSound),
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
    if (typeof item.video?.data === 'string' && item.video.data) {
      return { kind: 'base64', data: item.video.data };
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
      // Brief retry in case Files API resource is transitioning to ACTIVE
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

  // Persist permanently to Vercel Blob when token is available
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`ai-videos/${filename}`, buffer, {
      access: 'public',
      contentType: 'video/mp4',
      addRandomSuffix: false,
    });
    cache.set(interactionId, blob.url);
    return blob.url;
  }

  // Local fallback
  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  writeFileSync(join(UPLOADS_DIR, filename), buffer);
  const localUrl = `/api/v1/media/${filename}`;
  cache.set(interactionId, localUrl);
  return localUrl;
}

/**
 * GET /api/v1/ai/generate-video?id=<interactionId>
 * Polls Gemini Omni 1.2 Flash background interaction status & persists completed MP4 to Vercel Blob.
 */
export async function GET(req: NextRequest) {
  const id = String(req.nextUrl.searchParams.get('id') || '').trim();
  if (!id) {
    return NextResponse.json({
      ok: true,
      configured: Boolean(getApiKey()),
      model: VIDEO_MODEL_ID,
      supportedResolutions: ['720p', '1080p'],
      supportedAspectRatios: ['16:9', '9:16'],
      supportedDurations: [10, 12, 15],
      defaultDuration: 15,
    });
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json({ error: 'GEMINI_API_KEY is not configured on the server.' }, { status: 503 });
  }

  const cache = getPersistedVideoCache();
  if (cache.has(id)) {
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
 * - action: 'plan_storyboard' -> Free (0 video credit) AI Commercial Director 3-scene storyboard + exact voiceover preview!
 * - Default / action: 'generate' -> Runs One-Shot AI Commercial Director + launches single complete Gemini Omni 1.2 Flash video render.
 * - action: 'publish_to_feed' -> Publishes a generated AI MP4 directly onto the live VibeLoop Feed!
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || 'generate');

  if (action === 'publish_to_feed') {
    const videoUrl = String(body.videoUrl || '').trim();
    const rawCaption = String(body.caption || body.prompt || 'AI Generated Video on VibeLoop').trim();
    const duration = Math.min(30, Math.max(3, Number(body.duration || 15)));
    const isNewArrival = Boolean(body.tagAsNewArrival);
    if (!videoUrl) {
      return NextResponse.json({ error: 'Missing videoUrl to publish.' }, { status: 400 });
    }

    const db = await readDbAsync();
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = verifySessionToken(token);
    let creatorId = db.users[0]?.id || '00000000-0000-4000-8000-000000000002';
    if (session) {
      const acct = ensureSessionAccount(db, session);
      if (acct?.user?.id) creatorId = acct.user.id;
    }

    const suffixTags = isNewArrival ? ' #newarrival #aivideo #vibeloop' : ' #aivideo #vibeloop';
    const caption = rawCaption.includes('#') ? rawCaption : `${rawCaption}${suffixTags}`;
    const hashtags = extractHashtags(caption);
    const id = `vid-ai-${randomUUID().slice(0, 8)}`;

    db.videos.unshift({
      id,
      creatorId,
      caption,
      hashtags: hashtags.length > 0 ? hashtags : ['aivideo', 'vibeloop'],
      visibility: 'public',
      status: 'published',
      videoUrl,
      coverUrl: String(body.coverUrl || '/media/new-arrival-sphera-bazaar-cover.jpg'),
      duration,
      hue1: 176,
      hue2: 252,
      viewsCount: 1,
      completionRate: 0.96,
      likesCount: 1,
      commentsCount: 0,
      bookmarksCount: 0,
      sharesCount: 0,
      soundTrackId: 'original',
      captions: generateTimedCaptions(caption, duration),
      createdAt: new Date().toISOString(),
    } as any);

    await writeDbAsync(db);
    return NextResponse.json({
      ok: true,
      videoId: id,
      feedUrl: `/?v=${encodeURIComponent(id)}`,
      videoUrl,
    });
  }

  const prompt = String(body.prompt || '').trim();
  if (!prompt || prompt.length < 3) {
    return NextResponse.json(
      { error: 'Please enter a descriptive prompt or commercial script (at least 3 characters).' },
      { status: 400 }
    );
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured yet on the server.' },
      { status: 503 }
    );
  }

  const aspectRatio: '16:9' | '9:16' = body.aspectRatio === '9:16' ? '9:16' : '16:9';
  const resolution = body.resolution === '1080p' ? '1080p' : '720p';
  // If user pasted a paragraph (>20 words) and left an old short duration (<12s), auto-upgrade to 15s single-pass max so nothing cuts off
  const requestedDuration = Math.min(15, Math.max(8, Math.round(Number(body.duration || 15))));
  const durationNum =
    countWords(prompt) > 22 && !body.lockShortDuration && requestedDuration < 15 ? 15 : requestedDuration;
  const withSound = body.withSound !== false;

  // Action 1: Zero-video-credit pre-flight storyboard & voiceover preview
  if (action === 'plan_storyboard') {
    const storyboard = await planOneShotCommercial(prompt, durationNum, aspectRatio, withSound, apiKey);
    return NextResponse.json({
      ok: true,
      storyboard,
      duration: durationNum,
      aspectRatio,
      resolution,
    });
  }

  // Action 2: One-Shot Complete Commercial Generation (uses approved customStoryboard if provided, otherwise runs AI Director automatically)
  const storyboard =
    body.customStoryboard && typeof body.customStoryboard === 'object'
      ? hydrateCustomStoryboard(body.customStoryboard, prompt, durationNum, withSound)
      : await planOneShotCommercial(prompt, durationNum, aspectRatio, withSound, apiKey);

  try {
    const createRes = await fetch(`${GEMINI_API_BASE}/interactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model: VIDEO_MODEL_ID,
        background: true,
        input: [{ type: 'text', text: storyboard.compiledOmniPrompt }],
        response_format: {
          type: 'video',
          delivery: 'uri',
          aspect_ratio: aspectRatio,
          resolution,
          duration: `${durationNum}s`,
        },
      }),
    });

    const data = await createRes.json().catch(() => ({}));
    if (!createRes.ok) {
      return NextResponse.json(
        { error: data?.error?.message || `Gemini video request failed (${createRes.status})` },
        { status: createRes.status }
      );
    }

    const id = String(data.id || '');
    const status = String(data.status || 'queued').toLowerCase();

    // If it already completed synchronously, persist right away
    if (status === 'completed') {
      const payload = extractVideoPayloadFromInteraction(data);
      if (payload) {
        const videoUrl = await persistGeneratedVideo(id, payload, apiKey);
        return NextResponse.json({
          ok: true,
          id,
          status: 'completed',
          videoUrl,
          model: VIDEO_MODEL_ID,
          duration: durationNum,
          storyboard,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      id,
      status,
      model: VIDEO_MODEL_ID,
      aspectRatio,
      resolution,
      duration: durationNum,
      storyboard,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to launch Gemini AI video generation.' },
      { status: 500 }
    );
  }
}
