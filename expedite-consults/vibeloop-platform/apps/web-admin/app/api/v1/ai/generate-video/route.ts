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

export interface CommercialExtensionTurn {
  stageLabel: string;
  extensionDurationSec: number;
  cumulativeEndSec: number;
  compiledExtensionPrompt: string;
}

export interface CommercialStoryboardPlan {
  brandOrSubject: string;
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

/**
 * Computes exact timing architecture up to Gemini Omni 1.2 Flash's full 30-second cumulative ceiling:
 * - 30s (Default Full Detailed Ad): 12s (Turn 1: [0-5s] Hook + [5-12s] Feature Details 1)
 *     + 10s (Turn 2: [12-22s] Deep Feature & Real-World Showcase)
 *     + 8s  (Turn 3: [22-30s] Proof, Call-to-Action & 2.5s Brand Title Resolve).
 *   Keeping Turn 1 = 12s and Turn 2 = 10s ensures full coverage inside Gemini Omni's 10s lookback window!
 * - 20s / 25s: 2-turn seamless commercial (12s + 8s = 20s, 15s + 10s = 25s).
 * - 10s / 15s: 1-turn single-pass commercial.
 */
function computeCommercialLayout(requestedSec: number): CommercialTimingLayout {
  const clamped = Math.min(30, Math.max(8, Math.round(requestedSec || 30)));

  // 26s–30s -> 3-turn 30s Detailed Commercial (12s + 10s + 8s = 30s)
  if (clamped >= 26) {
    const baseDurationSec = 12;
    const ext1Sec = 10;
    const ext2Sec = 8;
    const totalSec = 30;
    const turn1SpeechEndSec = 10.5; // 1.5s clean pause before 12s blend
    const ext1LocalSpeechEndSec = 8.5; // 1.5s clean pause before 22s blend
    const ext2LocalSpeechEndSec = 5.5; // 2.5s final speech-free hero hold (27.5s–30s)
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
      maxVoiceoverWords: maxTurn1Words + maxTurn2Words + maxTurn3Words, // 42 words!
      act1Range: '0-5s',
      act2Range: '5-12s',
      act3Range: '12-22s',
      act4Range: '22-30s',
    };
  }

  // 16s–25s -> 2-turn Commercial (20s = 12s + 8s; 25s = 15s + 10s)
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

  // 8s–15s -> Single-pass Commercial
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
    // Snap near punctuation if possible within +-3 words
    let endIdx = Math.min(words.length, cursor + share);
    for (let probe = endIdx; probe >= Math.max(cursor + 4, endIdx - 3) && probe <= Math.min(words.length, cursor + b); probe++) {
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

function compileOmniPromptsFromPlan(
  plan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt' | 'extensionTurns'>,
  layout: CommercialTimingLayout,
  withSound: boolean
): { compiledOmniPrompt: string; extensionTurns: CommercialExtensionTurn[] } {
  const cleanAct1 = plan.act1Opening.replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
  const cleanAct2 = plan.act2Showcase.replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
  const cleanAct3 = plan.act3DeepDetails.replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
  const cleanAct4 = plan.act4ClosingResolve.replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
  const titleCue = plan.closingTitleText.trim()
    ? ` Clean, crisp on-screen closing title text reads "${plan.closingTitleText.trim()}".`
    : '';

  const noTalkingHeadRule =
    plan.narrationStyle === 'on_camera_presenter'
      ? ''
      : 'Visual Acting Rule: Show authentic real-world B-roll visual details and product/environment action — DO NOT show a static talking-head spokesperson lip-syncing to the camera; people on screen interact naturally with their work, product, or team without speaking to camera. ';

  // CASE 1: Full 30-Second 4-Scene Detailed Broadcast Commercial (12s + 10s + 8s = 30s)
  if (layout.isFourAct30s) {
    const turn1Lines = [
      `Part 1 (${layout.baseDurationSec} seconds) of a detailed 30-second broadcast commercial film for ${plan.brandOrSubject}.`,
      `[0-5s] Scene 1 — Opening Visual Hook: ${cleanAct1}.`,
      `[5-12s] Scene 2 — Product & Brand Details Part 1: ${cleanAct2}. Smooth, detailed cinematography ending on a clean visual transition beat at 12s.`,
    ];

    // Extension 1 (+10s -> 12s–22s cumulative; local timestamps 0–10s)
    const turn2Lines = [
      `Extend this video seamlessly by ${layout.ext1Sec} seconds to showcase detailed real-world features, close-up craftsmanship, and customer value for ${plan.brandOrSubject}, preserving consistent visual style, lighting, color grading, and musical key.`,
      `[0-5s] Scene 3A — Close-Up Detail & Craftsmanship: Cut smoothly to detailed visual showcase: ${cleanAct3}.`,
      `[5-10s] Scene 3B — Real-World Impact in Action: Continue the rich visual showcase highlighting key functional details and confident real-world results, ending on a smooth visual transition beat at 10s.`,
    ];

    // Extension 2 (+8s -> 22s–30s cumulative; local timestamps 0–8s)
    const holdStart = layout.ext2LocalSpeechEndSec; // 5.5s
    const turn3Lines = [
      `Extend this video seamlessly by ${layout.ext2Sec} seconds to deliver the grand finale, call-to-action, and resolved brand ending for ${plan.brandOrSubject}, maintaining exact visual, lighting, and musical continuity.`,
      `[0-${holdStart}s] Scene 4 — Final Proof & Hero Reveal: Cut smoothly to the concluding hero scene: ${cleanAct4}.`,
      `[${holdStart}-${layout.ext2Sec}s] Final Brand Title Card & Steady Hold:${titleCue} Camera movement settles smoothly into a poised, steady 2.5-second final hero hold so the 30-second commercial concludes completely without any abrupt cut.`,
    ];

    if (!withSound) {
      turn1Lines.push('Silent visual commercial. No spoken dialogue, no lip-syncing.');
      turn2Lines.push('Continue silent detailed visual commercial with zero spoken dialogue.');
      turn3Lines.push('Conclude silent visual commercial cleanly on the settled 2.5-second hero frame.');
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
      turn1Lines.push(
        plan.voiceoverTurn1
          ? `${noTalkingHeadRule}Audio & Off-Camera Voiceover (Part 1): Warm, authoritative off-camera broadcast narrator speaks clearly and finishes this complete opening statement before ${layout.turn1SpeechEndSec}s: "${plan.voiceoverTurn1}". From ${layout.turn1SpeechEndSec}s to 12s, pause speech cleanly while ${plan.soundDesign || 'uplifting modern cinematic background score'} flows smoothly.`
          : `${noTalkingHeadRule}Audio Direction: ${plan.soundDesign || 'Uplifting modern cinematic background score'} without spoken dialogue in Part 1.`
      );

      turn2Lines.push(
        plan.voiceoverTurn2
          ? `${noTalkingHeadRule}Audio & Voiceover Continuation (Part 2): Continuing seamlessly in the exact same warm off-camera broadcast narrator voice and musical score, the narrator highlights the core details and finishes speaking completely before ${layout.ext1LocalSpeechEndSec}s: "${plan.voiceoverTurn2}". From ${layout.ext1LocalSpeechEndSec}s to 10s, pause speech cleanly while the music bridges forward.`
          : `${noTalkingHeadRule}Audio Continuation: Continue the musical score smoothly with rich ambient detail and zero spoken words in this middle showcase.`
      );

      turn3Lines.push(
        plan.voiceoverTurn3
          ? `${noTalkingHeadRule}Audio & Voiceover Finale (Part 3): Continuing seamlessly in the exact same warm off-camera broadcast narrator voice, the narrator delivers the final closing call-to-action calmly and finishes speaking completely before ${holdStart}s: "${plan.voiceoverTurn3}". From ${holdStart}s to ${layout.ext2Sec}s, zero spoken words — the musical score resolves smoothly on a finished closing chord.`
          : `${noTalkingHeadRule}Audio Finale: Keep zero spoken words while the musical score swells gently and resolves smoothly on a finished closing chord by ${layout.ext2Sec}s.`
      );
    }

    return {
      compiledOmniPrompt: turn1Lines.join(' '),
      extensionTurns: [
        {
          stageLabel: 'Part 2 of 3 · Deep Feature & Detail Showcase (12s–22s)',
          extensionDurationSec: layout.ext1Sec,
          cumulativeEndSec: 22,
          compiledExtensionPrompt: turn2Lines.join(' '),
        },
        {
          stageLabel: 'Part 3 of 3 · Closing Proof & Brand Finale (22s–30s)',
          extensionDurationSec: layout.ext2Sec,
          cumulativeEndSec: 30,
          compiledExtensionPrompt: turn3Lines.join(' '),
        },
      ],
    };
  }

  // CASE 2: 20s / 25s Two-Turn Commercial (12s + 8s or 15s + 10s)
  if (layout.isTwoTurn) {
    const extDur = layout.ext1Sec;
    const extHoldStart = layout.ext1LocalSpeechEndSec;
    const turn1Lines = [
      `Opening and middle sequence (${layout.baseDurationSec} seconds) of a polished ${layout.totalSec}-second commercial film for ${plan.brandOrSubject}.`,
      `[0-${layout.t1}s] Scene 1 — Opening Visual Hook: ${cleanAct1}.`,
      `[${layout.t1}-${layout.baseDurationSec}s] Scene 2 — Core Story & Detail Showcase: ${cleanAct2}. Smooth camera motion ending on a clean visual transition beat at ${layout.baseDurationSec}s.`,
    ];

    const turn2Lines = [
      `Extend this video seamlessly by ${extDur} seconds to deliver the complete closing act and final brand resolution for ${plan.brandOrSubject}, preserving consistent visual style, lighting, and musical key.`,
      `[0-${extHoldStart}s] Scene 3 — Closing Story & Proof: Cut smoothly to the concluding hero scene: ${cleanAct4 || cleanAct3}.`,
      `[${extHoldStart}-${extDur}s] Final Brand Resolve & Steady Hold:${titleCue} Camera movement settles smoothly into a poised, steady 2.5-second final hero hold so the ${layout.totalSec}-second commercial finishes completely.`,
    ];

    if (!withSound) {
      turn1Lines.push('Silent visual commercial. No spoken dialogue.');
      turn2Lines.push('Continue silent visual commercial with smooth final frame settle.');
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
          ? `${noTalkingHeadRule}Audio & Off-Camera Voiceover: Warm broadcast narrator speaks clearly and finishes before ${layout.turn1SpeechEndSec}s: "${plan.voiceoverTurn1}". Pause speech cleanly from ${layout.turn1SpeechEndSec}s to ${layout.baseDurationSec}s while ${plan.soundDesign || 'uplifting background score'} continues.`
          : `${noTalkingHeadRule}Audio Direction: ${plan.soundDesign || 'Uplifting background score'} without speech.`
      );
      turn2Lines.push(
        plan.voiceoverTurn2
          ? `${noTalkingHeadRule}Audio & Voiceover Finale: Continuing in the exact same narrator voice, finish speaking completely before ${extHoldStart}s: "${plan.voiceoverTurn2}". From ${extHoldStart}s to ${extDur}s, zero spoken words — music resolves on a clean final chord.`
          : `${noTalkingHeadRule}Audio Finale: Music resolves smoothly on a finished closing chord by ${extDur}s.`
      );
    }

    return {
      compiledOmniPrompt: turn1Lines.join(' '),
      extensionTurns: [
        {
          stageLabel: `Part 2 of 2 · Closing Story & Brand Finale (${layout.baseDurationSec}s–${layout.totalSec}s)`,
          extensionDurationSec: extDur,
          cumulativeEndSec: layout.totalSec,
          compiledExtensionPrompt: turn2Lines.join(' '),
        },
      ],
    };
  }

  // CASE 3: Single-pass 10s–15s Commercial
  const visualTimeline = [
    `Complete, coherent ${plan.durationSec}-second commercial film for ${plan.brandOrSubject} with a clear beginning, middle, and fully resolved ending.`,
    `[${plan.act1Range}] Opening Scene: ${cleanAct1}.`,
    `[${plan.act2Range}] Core Story & Value Showcase: ${cleanAct2}.`,
    `[${plan.act3Range}] Final Resolve & Hero Ending: ${cleanAct4 || cleanAct3}.${titleCue} Camera movement settles smoothly into a poised, steady 2-second final hero hold so the scene finishes completely without any abrupt cut.`,
  ];

  if (!withSound) {
    visualTimeline.push(
      'Silent visual commercial. No spoken dialogue, no lip-syncing to camera. Photorealistic high-definition cinematography.'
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
    `${noTalkingHeadRule}Audio & Off-Camera Voiceover Direction: Warm, authoritative broadcast narrator speaks clearly and finishes speaking completely by ${plan.speechEndSec}s: "${plan.voiceoverScript}". From ${plan.speechEndSec}s to ${plan.durationSec}s, zero spoken words — ${plan.soundDesign || 'uplifting modern cinematic music'} resolves smoothly on a finished closing chord.`
  );

  return { compiledOmniPrompt: visualTimeline.join(' '), extensionTurns: [] };
}

function buildFallbackStoryboard(
  rawPrompt: string,
  durationSec: number,
  withSound: boolean
): CommercialStoryboardPlan {
  const layout = computeCommercialLayout(durationSec);
  const brandOrSubject = detectBrandOrSubjectFallback(rawPrompt);
  const pureVisual = detectPureVisualCinematicPrompt(rawPrompt);
  const explicitPresenter = detectExplicitPresenterRequest(rawPrompt);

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
    ? `Establishing cinematic shot introducing ${rawPrompt.trim().replace(/[.]+$/, '')} with crisp studio lighting and purposeful camera motion`
    : `Cinematic wide establishing shot introducing ${brandOrSubject} in an authentic, modern real-world setting with rich environmental detail`;

  const act2Showcase = `Medium and close-up visual sequence showcasing the core features, active workflow, and signature details of ${brandOrSubject} in real-world use`;
  const act3DeepDetails = `Detailed macro and lifestyle demonstration highlighting precision craftsmanship, key benefits, and visible customer results with ${brandOrSubject}`;
  const act4ClosingResolve = `Polished final hero composition celebrating ${brandOrSubject} under warm studio rim lighting as camera movement settles onto a poised closing frame`;
  const closingTitleText = brandOrSubject.split(/\s+/).slice(0, 4).join(' ');
  const soundDesign = 'Uplifting modern broadcast soundtrack with subtle natural stereo ambience';

  const basePlan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt' | 'extensionTurns'> = {
    brandOrSubject,
    narrationStyle,
    durationSec: layout.totalSec,
    baseDurationSec: layout.baseDurationSec,
    act1Range: layout.act1Range,
    act2Range: layout.act2Range,
    act3Range: layout.act3Range,
    act4Range: layout.act4Range,
    act1Opening,
    act2Showcase,
    act3DeepDetails,
    act4ClosingResolve,
    closingTitleText,
    voiceoverScript,
    voiceoverTurn1,
    voiceoverTurn2,
    voiceoverTurn3,
    voiceoverWordCount: countWords(voiceoverScript),
    maxVoiceoverWords: layout.maxVoiceoverWords,
    speechEndSec: layout.speechEndSec,
    soundDesign,
  };

  const compiled = compileOmniPromptsFromPlan(basePlan, layout, withSound);
  return {
    ...basePlan,
    ...compiled,
  };
}

/**
 * AI Commercial Director:
 * Plans a rich, detailed 30-second 4-scene broadcast commercial (or 20s / 15s / 10s spot)
 * with concrete B-roll product/story details, clean turn boundaries, and a 2.5s final brand hold.
 */
async function planCommercialStoryboard(
  rawPrompt: string,
  durationSec: number,
  aspectRatio: '16:9' | '9:16',
  withSound: boolean,
  apiKey: string
): Promise<CommercialStoryboardPlan> {
  const layout = computeCommercialLayout(durationSec);
  const explicitPresenter = detectExplicitPresenterRequest(rawPrompt);
  const framingNote =
    aspectRatio === '9:16'
      ? 'vertical 9:16 mobile commercial framing with centered product and subject details'
      : 'widescreen 16:9 broadcast commercial framing';

  const pacingInstructions = layout.isFourAct30s
    ? `- This is a FULL 30-SECOND DETAILED COMMERCIAL rendered across 3 seamless stateful turns:
     * Turn 1 (0–12s): covers act1Opening ([0-5s]) + act2Showcase ([5-12s]). Set voiceoverTurn1 to 1–2 complete sentences, AT MOST ${layout.maxTurn1Words} WORDS, finishing before 10.5s.
     * Turn 2 (12–22s): covers act3DeepDetails ([12-22s]) showing close-up product/service details, features, and proof in action. Set voiceoverTurn2 to 1–2 complete sentences, AT MOST ${layout.maxTurn2Words} WORDS, finishing before 20.5s.
     * Turn 3 (22–30s): covers act4ClosingResolve ([22-30s]) showing the final hero reveal, call-to-action, and 2.5s steady brand card hold. Set voiceoverTurn3 to 1 complete closing sentence, AT MOST ${layout.maxTurn3Words} WORDS, finishing by 27.5s so 27.5s–30s resolves cleanly on music + closingTitleText.`
    : layout.isTwoTurn
    ? `- This ${layout.totalSec}s commercial renders across 2 seamless turns:
     * Turn 1 (0–${layout.baseDurationSec}s): covers act1Opening ([${layout.act1Range}]) + act2Showcase ([${layout.act2Range}]). Set voiceoverTurn1 to AT MOST ${layout.maxTurn1Words} WORDS.
     * Turn 2 (${layout.baseDurationSec}–${layout.totalSec}s): covers act4ClosingResolve ([${layout.act3Range}]). Set voiceoverTurn2 to AT MOST ${layout.maxTurn2Words} WORDS (finishing 2.5s before the end) and set voiceoverTurn3 to "".`
    : `- This is a single-pass ${layout.totalSec}s commercial. Put the complete spoken voiceover in voiceoverTurn1 (AT MOST ${layout.maxTurn1Words} WORDS, finishing by ${layout.speechEndSec}s) and set voiceoverTurn2="" and voiceoverTurn3="".`;

  const directorInstruction = `You are an award-winning Commercial Film Director preparing a detailed ${layout.totalSec}-second ${framingNote} screenplay for Gemini Omni 1.2 Flash.

USER INPUT / PRODUCT OR BRAND SCRIPT:
"""
${rawPrompt.trim()}
"""

CRITICAL PROBLEMS YOU MUST PREVENT:
1. NEVER let the video turn into a static talking-head avatar mumbling or cutting off mid-sentence! Unless explicitPresenter=${explicitPresenter} is true, set narrationStyle to "off_camera_voiceover" (for brand, product, educational, or career ads) or "cinematic_audio_only" (ONLY when the input is purely an instrumental visual/film/music scene with no ad message).
2. SHOW RICH VISUAL DETAILS: Translate every claim or feature into CONCRETE, DETAILED B-ROLL SCENES (close-up product textures, UI/dashboards, hands unboxing or demonstrating features, professionals/customers achieving visible real-world results). People in B-roll scenes must interact naturally with the product/environment — NOT lip-syncing to the camera!
3. STRICT VOICEOVER TIMING BUDGET (ZERO CUT-OFFS):
${pacingInstructions}
   - Every voiceover turn MUST end on a complete, grammatically finished sentence so zero words ever cut off. If narrationStyle is "cinematic_audio_only", set all voiceoverTurn fields to "".
4. FOUR DETAILED VISUAL SCENES:
   - act1Opening ([${layout.act1Range}]): Compelling opening visual hook establishing the product/brand world in crisp motion (20–34 words of concrete visual details).
   - act2Showcase ([${layout.act2Range}]): Detailed feature & workflow showcase highlighting key product/service attributes in real-world use (20–35 words of concrete visual details).
   - act3DeepDetails ([${layout.isFourAct30s ? layout.act3Range : layout.act2Range}]): Close-up macro craftsmanship, secondary product angles, credentials, or lifestyle proof showing deeper details (20–35 words of concrete visual details).
   - act4ClosingResolve ([${layout.act4Range || layout.act3Range}]): Decisive final hero shot & call-to-action visual that settles into a poised 2.5-second closing frame (18–30 words).
   - closingTitleText: Clean closing on-screen brand/offer headline (2 to 6 words max, e.g. "ISACA — Advancing Digital Trust").
   - soundDesign: Studio music & detail foley direction (10–18 words) resolving on a clean final chord at ${layout.totalSec}s.`;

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
      act3DeepDetails: { type: 'string' },
      act4ClosingResolve: { type: 'string' },
      closingTitleText: { type: 'string' },
      voiceoverTurn1: { type: 'string' },
      voiceoverTurn2: { type: 'string' },
      voiceoverTurn3: { type: 'string' },
      soundDesign: { type: 'string' },
    },
    required: [
      'brandOrSubject',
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
        signal: AbortSignal.timeout(9500),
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
        : parsed.narrationStyle === 'cinematic_audio_only'
        ? 'cinematic_audio_only'
        : explicitPresenter && parsed.narrationStyle === 'on_camera_presenter'
        ? 'on_camera_presenter'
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

      const basePlan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt' | 'extensionTurns'> = {
        brandOrSubject: String(parsed.brandOrSubject || detectBrandOrSubjectFallback(rawPrompt)).trim(),
        narrationStyle,
        durationSec: layout.totalSec,
        baseDurationSec: layout.baseDurationSec,
        act1Range: layout.act1Range,
        act2Range: layout.act2Range,
        act3Range: layout.act3Range,
        act4Range: layout.act4Range,
        act1Opening: String(parsed.act1Opening).trim(),
        act2Showcase: String(parsed.act2Showcase).trim(),
        act3DeepDetails: String(parsed.act3DeepDetails || parsed.act2Showcase).trim(),
        act4ClosingResolve: String(parsed.act4ClosingResolve).trim(),
        closingTitleText: String(parsed.closingTitleText || '').trim().slice(0, 52),
        voiceoverScript,
        voiceoverTurn1,
        voiceoverTurn2,
        voiceoverTurn3,
        voiceoverWordCount: countWords(voiceoverScript),
        maxVoiceoverWords: layout.maxVoiceoverWords,
        speechEndSec: layout.speechEndSec,
        soundDesign: String(parsed.soundDesign || 'Uplifting modern studio commercial score').trim(),
      };

      const compiled = compileOmniPromptsFromPlan(basePlan, layout, withSound);
      return {
        ...basePlan,
        ...compiled,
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
  const layout = computeCommercialLayout(durationSec);
  const fallback = buildFallbackStoryboard(rawPrompt, durationSec, withSound);
  const narrationStyle: CommercialStoryboardPlan['narrationStyle'] = !withSound
    ? 'cinematic_audio_only'
    : custom?.narrationStyle === 'cinematic_audio_only' || custom?.narrationStyle === 'on_camera_presenter'
    ? custom.narrationStyle
    : 'off_camera_voiceover';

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

  const basePlan: Omit<CommercialStoryboardPlan, 'compiledOmniPrompt' | 'extensionTurns'> = {
    brandOrSubject: String(custom?.brandOrSubject || fallback.brandOrSubject).trim(),
    narrationStyle,
    durationSec: layout.totalSec,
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

  const compiled = compileOmniPromptsFromPlan(basePlan, layout, withSound);
  return {
    ...basePlan,
    ...compiled,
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

/**
 * GET /api/v1/ai/generate-video?id=<interactionId>[&skipPersist=1]
 * Polls Gemini Omni 1.2 Flash background interaction status & persists final completed MP4 to Vercel Blob.
 */
export async function GET(req: NextRequest) {
  const id = String(req.nextUrl.searchParams.get('id') || '').trim();
  const skipPersist = req.nextUrl.searchParams.get('skipPersist') === '1';

  if (!id) {
    return NextResponse.json({
      ok: true,
      configured: Boolean(getApiKey()),
      model: VIDEO_MODEL_ID,
      supportedResolutions: ['720p', '1080p'],
      supportedAspectRatios: ['16:9', '9:16'],
      supportedDurations: [10, 15, 20, 30],
      defaultDuration: 30,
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
 * - action: 'plan_storyboard' -> Free (0 credit) 4-scene 30s Commercial Director storyboard + voiceover preview!
 * - action: 'extend_turn' -> Launches stateful continuation via previous_interaction_id to produce a single cumulative 30s MP4!
 * - Default / action: 'generate' -> Runs AI Commercial Director + launches Gemini Omni 1.2 Flash render.
 * - action: 'publish_to_feed' -> Publishes a generated AI MP4 directly onto the live VibeLoop Feed!
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || 'generate');

  if (action === 'publish_to_feed') {
    const videoUrl = String(body.videoUrl || '').trim();
    const rawCaption = String(body.caption || body.prompt || 'AI Generated Video on VibeLoop').trim();
    const duration = Math.min(35, Math.max(3, Number(body.duration || 30)));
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

  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured yet on the server.' },
      { status: 503 }
    );
  }

  const aspectRatio: '16:9' | '9:16' = body.aspectRatio === '9:16' ? '9:16' : '16:9';
  const resolution = body.resolution === '1080p' ? '1080p' : '720p';

  // Stateful extension turn via previous_interaction_id (produces single cumulative 20s / 30s MP4)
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
      { error: 'Please enter a descriptive prompt or commercial script (at least 3 characters).' },
      { status: 400 }
    );
  }

  const requestedDuration = Math.min(30, Math.max(8, Math.round(Number(body.duration || 30))));
  const withSound = body.withSound !== false;

  if (action === 'plan_storyboard') {
    const storyboard = await planCommercialStoryboard(prompt, requestedDuration, aspectRatio, withSound, apiKey);
    return NextResponse.json({
      ok: true,
      storyboard,
      duration: storyboard.durationSec,
      aspectRatio,
      resolution,
    });
  }

  const storyboard =
    body.customStoryboard && typeof body.customStoryboard === 'object'
      ? hydrateCustomStoryboard(body.customStoryboard, prompt, requestedDuration, withSound)
      : await planCommercialStoryboard(prompt, requestedDuration, aspectRatio, withSound, apiKey);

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
          duration: `${storyboard.baseDurationSec}s`,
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

    if (status === 'completed' && storyboard.extensionTurns.length === 0) {
      const payload = extractVideoPayloadFromInteraction(data);
      if (payload) {
        const videoUrl = await persistGeneratedVideo(id, payload, apiKey);
        return NextResponse.json({
          ok: true,
          id,
          status: 'completed',
          videoUrl,
          model: VIDEO_MODEL_ID,
          duration: storyboard.durationSec,
          extensionTurns: [],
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
      duration: storyboard.durationSec,
      baseDuration: storyboard.baseDurationSec,
      extensionTurns: storyboard.extensionTurns,
      storyboard,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to launch Gemini AI video generation.' },
      { status: 500 }
    );
  }
}
