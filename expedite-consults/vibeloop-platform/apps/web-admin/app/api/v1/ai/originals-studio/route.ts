import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegStatic from 'ffmpeg-static';
import { extractHashtags, generateTimedCaptions } from '@vibeloop/shared';
import {
  ensureSessionAccount,
  randomUUID,
  readDbAsync,
  SESSION_COOKIE_NAME,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const execFileAsync = promisify(execFile);

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const VIDEO_MODEL_ID = 'gemini-omni-1.2-flash';
const SCREENWRITER_PRIMARY_MODEL = 'gemini-4-hydrogen';
const SCREENWRITER_FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const PORTRAIT_PRIMARY_MODEL = 'gemini-nano-banana-2.1';
const PORTRAIT_FALLBACK_MODEL = 'gemini-3.1-flash-image';

const ORIGINALS_RUNTIME_COINS: Record<number, number> = {
  30: 150,
  60: 300,
  90: 450,
  120: 600,
};
const ORIGINALS_PRO_PASS_COINS = 1450;
const ADMIN_STUDIO_HANDLES = new Set([
  'asiedudanquahg',
  'kasiedu12',
  'staff_admin',
  'admin',
]);

function resolveStudioBillingState(db: any, req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const hydrated = session ? ensureSessionAccount(db, session) : null;
  if (!session || !hydrated) {
    return {
      authenticated: false,
      user: null,
      profile: null,
      username: null,
      isAdminBypass: false,
      hasProPass: false,
      proPassExpiresAt: null as string | null,
      coinBalance: 0,
    };
  }
  const { user, profile } = hydrated;
  const uname = String(profile?.username || session.username || '').toLowerCase();
  const isAdminBypass =
    session.role === 'admin' ||
    user?.role === 'admin' ||
    ADMIN_STUDIO_HANDLES.has(uname);
  const proUntil = String((profile as any)?.originalsProUntil || '');
  const hasProPass = Boolean(proUntil && new Date(proUntil).getTime() > Date.now());
  const coinBalance =
    typeof profile.coinBalance === 'number' ? profile.coinBalance : 1500;
  return {
    authenticated: true,
    user,
    profile,
    username: profile.username,
    isAdminBypass,
    hasProPass,
    proPassExpiresAt: hasProPass ? proUntil : null,
    coinBalance,
  };
}

export type OriginalsGenreId =
  | 'historical_epic'
  | 'biblical_drama'
  | 'modern_global_drama'
  | 'scifi_thriller'
  | 'cinema_documentary';

export type OriginalsAudioMode =
  | 'dialogue_and_score'
  | 'narrator_and_score'
  | 'score_only';

export interface OriginalsCastCharacter {
  id: string;
  name: string;
  role: string;
  physicalDescription: string;
  wardrobeAndProps: string;
  portraitPrompt: string;
  portraitUrl?: string;
}

export interface OriginalsSubtitleCue {
  start: number;
  end: number;
  text: string;
  speaker?: string;
}

export interface OriginalsChapterTurnExt {
  turnNumber: 2 | 3;
  stageLabel: string;
  extensionDurationSec: number;
  cumulativeEndSec: number;
  compiledExtensionPrompt: string;
}

export interface OriginalsChapterPlan {
  chapterIndex: number;
  chapterTitle: string;
  timeRangeLabel: string;
  setting: string;
  turn1Visual: string;
  turn2Visual: string;
  turn3Visual: string;
  turn1Speech: string;
  turn2Speech: string;
  turn3Speech: string;
  musicAndFoley: string;
  subtitles: OriginalsSubtitleCue[];
}

export interface OriginalsMoviePlan {
  title: string;
  logline: string;
  genre: OriginalsGenreId;
  genreLabel: string;
  audioMode: OriginalsAudioMode;
  runtimeSec: number;
  chapterCount: number;
  aspectRatio: '16:9' | '9:16';
  visualStyleBible: string;
  castBible: OriginalsCastCharacter[];
  chapters: OriginalsChapterPlan[];
}

const GENRE_META: Record<
  OriginalsGenreId,
  { label: string; styleDefault: string; scoreDefault: string }
> = {
  historical_epic: {
    label: 'Historical & Mythic Epic',
    styleDefault:
      'Shot on 35mm and 85mm anamorphic Panavision cinema lenses, natural Mediterranean golden-hour sunlight and torchlit interiors, authentic period textiles, weathered bronze and hand-carved wood, organic 35mm film grain, zero modern objects.',
    scoreDefault:
      'Sweeping orchestral cello and French horn motif with authentic outdoor wind, rustling olive leaves, leather armor foley, and resonant acoustic footsteps.',
  },
  biblical_drama: {
    label: 'Biblical & Faith Restoration Drama',
    styleDefault:
      'Shot on large-format ARRI Alexa 65 cinema glass, warm natural desert daylight and oil-lamp sandstone interiors, authentic ancient Near Eastern woven linen tunics, dignified human expressions, rich chiaroscuro lighting, zero modern artifacts.',
    scoreDefault:
      'Warm solo duduk, gentle strings, and soft chamber choir swell with authentic courtyard stone acoustics and natural breeze.',
  },
  modern_global_drama: {
    label: 'Modern Global & Nollywood Prestige Drama',
    styleDefault:
      'Shot on Cooke S4 prime cinema lenses, shallow depth of field, warm architectural tungsten and twilight skyline bokeh, tailored contemporary executive and cultural evening attire, expressive close-up acting.',
    scoreDefault:
      'Atmospheric piano and subtle rhythmic percussion underscore with crisp room-tone dialogue acoustics.',
  },
  scifi_thriller: {
    label: 'Sci-Fi & Frontier Thriller',
    styleDefault:
      'Shot on anamorphic Atlas Orion cinema lenses, volumetric atmospheric haze, high-contrast teal and amber practical lighting, tactile expedition suits and brushed titanium consoles, grounded photorealistic physics.',
    scoreDefault:
      'Deep analog synthesizer pulse, tense low strings, and crisp mechanical airlock and environmental foley.',
  },
  cinema_documentary: {
    label: 'Narrated Feature Documentary',
    styleDefault:
      'Shot on RED V-Raptor 8K cinema cameras with prime lenses, crisp natural lighting, intimate human portraits and sweeping location establishing shots, BBC/Netflix prestige documentary color grade.',
    scoreDefault:
      'Warm minimalist neoclassical strings and felt piano underscore with authentic location ambience.',
  },
};

function getApiKey(): string {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    ''
  ).trim();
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

function trimSpeechToMaxWords(raw: string, maxWords: number): string {
  const cleaned = String(raw || '')
    .replace(/\s+/g, ' ')
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .trim();
  if (!cleaned) return '';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) {
    return /[.!?]$/.test(cleaned) ? cleaned : `${cleaned}.`;
  }
  const sentences = cleaned.match(/[^.!?]+[.!?]+/g) || [];
  let acc = '';
  let count = 0;
  for (const s of sentences) {
    const sw = s.trim().split(/\s+/).filter(Boolean);
    if (count + sw.length <= maxWords) {
      acc = acc ? `${acc} ${s.trim()}` : s.trim();
      count += sw.length;
    } else {
      break;
    }
  }
  if (acc && count >= Math.min(5, maxWords)) return acc;
  const sliced = words
    .slice(0, maxWords)
    .join(' ')
    .replace(/[,;:\-–—]+$/, '');
  return /[.!?]$/.test(sliced) ? sliced : `${sliced}.`;
}

function extractTextFromInteraction(data: any): string {
  if (!data) return '';
  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  const buckets: any[] = [];
  if (Array.isArray(data.outputs)) buckets.push(...data.outputs);
  if (Array.isArray(data.steps)) {
    for (const s of data.steps) {
      if (s?.type === 'thought') continue;
      if (Array.isArray(s?.content)) buckets.push(...s.content);
    }
  }
  const parts: string[] = [];
  for (const item of buckets) {
    if (item?.type === 'text' && typeof item.text === 'string') {
      parts.push(item.text);
    }
  }
  return parts.join('\n').trim();
}

function extractImageFromInteraction(data: any): { base64?: string; uri?: string; mimeType: string } | null {
  if (!data) return null;
  if (data.output_image?.data) {
    return {
      base64: data.output_image.data,
      mimeType: data.output_image.mime_type || 'image/png',
    };
  }
  if (data.output_image?.uri) {
    return {
      uri: data.output_image.uri,
      mimeType: data.output_image.mime_type || 'image/png',
    };
  }
  const buckets: any[] = [];
  if (Array.isArray(data.outputs)) buckets.push(...data.outputs);
  if (Array.isArray(data.steps)) {
    for (const step of data.steps) {
      if (Array.isArray(step?.content)) buckets.push(...step.content);
    }
  }
  for (const item of buckets) {
    if (item?.type === 'image' || String(item?.mime_type || '').startsWith('image/')) {
      if (item.data) {
        return { base64: item.data, mimeType: item.mime_type || 'image/png' };
      }
      if (item.uri) {
        return { uri: item.uri, mimeType: item.mime_type || 'image/png' };
      }
    }
  }
  return null;
}

function extractVideoPayloadFromInteraction(
  data: any
): { base64?: string; uri?: string; mimeType: string } | null {
  if (!data) return null;
  if (data.output_video?.data) {
    return {
      base64: data.output_video.data,
      mimeType: data.output_video.mime_type || 'video/mp4',
    };
  }
  if (data.output_video?.uri) {
    return {
      uri: data.output_video.uri,
      mimeType: data.output_video.mime_type || 'video/mp4',
    };
  }
  const buckets: any[] = [];
  if (Array.isArray(data.outputs)) buckets.push(...data.outputs);
  if (Array.isArray(data.steps)) {
    for (const step of data.steps) {
      if (Array.isArray(step?.content)) buckets.push(...step.content);
    }
  }
  for (const item of buckets) {
    if (item?.type === 'video' || String(item?.mime_type || '').startsWith('video/')) {
      if (item.data) return { base64: item.data, mimeType: item.mime_type || 'video/mp4' };
      if (item.uri) return { uri: item.uri, mimeType: item.mime_type || 'video/mp4' };
    }
  }
  return null;
}

function buildChapterSubtitles(
  chapterIndex: number,
  t1Speech: string,
  t2Speech: string,
  t3Speech: string
): OriginalsSubtitleCue[] {
  const offset = chapterIndex * 30;
  const cues: OriginalsSubtitleCue[] = [];
  if (t1Speech) {
    cues.push({
      start: Number((offset + 0.8).toFixed(1)),
      end: Number((offset + 11.2).toFixed(1)),
      text: t1Speech,
    });
  }
  if (t2Speech) {
    cues.push({
      start: Number((offset + 12.6).toFixed(1)),
      end: Number((offset + 21.3).toFixed(1)),
      text: t2Speech,
    });
  }
  if (t3Speech) {
    cues.push({
      start: Number((offset + 22.5).toFixed(1)),
      end: Number((offset + 28.6).toFixed(1)),
      text: t3Speech,
    });
  }
  return cues;
}

function buildDeterministicMoviePlan(
  rawIdea: string,
  genre: OriginalsGenreId,
  runtimeSec: number,
  aspectRatio: '16:9' | '9:16',
  audioMode: OriginalsAudioMode
): OriginalsMoviePlan {
  const meta = GENRE_META[genre] || GENRE_META.historical_epic;
  const chapterCount = Math.max(1, Math.min(4, Math.round(runtimeSec / 30)));
  const normalizedRuntime = chapterCount * 30;
  const cleanIdea = rawIdea.replace(/\s+/g, ' ').trim();
  const shortTitle =
    cleanIdea
      .split(/[.!?\n—–-]/)[0]
      .trim()
      .split(/\s+/)
      .slice(0, 6)
      .join(' ') || 'The Covenant of Ithaca';

  const castBible: OriginalsCastCharacter[] =
    genre === 'historical_epic'
      ? [
          {
            id: 'cast-1',
            name: 'Commander Theron',
            role: 'Veteran Archer & Father',
            physicalDescription:
              'Seasoned Mediterranean man in his early 40s, trimmed dark beard with silver threads, piercing amber-brown eyes, sun-weathered olive skin, strong jawline.',
            wardrobeAndProps:
              'Hand-stitched dark bronze leather lamellar cuirass over burgundy linen tunic, leather bracers, curved ash-wood longbow and quiver.',
            portraitPrompt:
              'Photorealistic 35mm cinema still portrait of a seasoned Mediterranean warrior father in his early 40s with a full dark beard, wearing dark bronze leather armor over a burgundy woven linen tunic, holding an ash-wood longbow in a sunlit ancient olive grove, shallow depth of field, zero text.',
            portraitUrl:
              'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110482211-07e37539.jpg',
          },
          {
            id: 'cast-2',
            name: 'Kaelen',
            role: 'Young Heir & Apprentice',
            physicalDescription:
              'Earnest young Mediterranean man, age 20, curly dark brown hair, expressive dark eyes, lean athletic build.',
            wardrobeAndProps:
              'Slate-blue molded leather tunic over off-white woven linen shirt, wrapped forearm leather guards, lightweight recurve bow.',
            portraitPrompt:
              'Photorealistic 35mm cinema still portrait of an earnest 20-year-old Mediterranean young man with curly dark brown hair, wearing a slate-blue molded leather breastplate over an off-white woven linen tunic in an ancient wildflower olive grove, natural golden daylight, zero text.',
            portraitUrl:
              'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110494645-9a45f8df.jpg',
          },
        ]
      : genre === 'biblical_drama'
        ? [
            {
              id: 'cast-1',
              name: 'Joseph',
              role: 'Steward of Wisdom & Faith',
              physicalDescription:
                'Dignified Semitic man in his late 20s, warm deep-brown eyes, neatly trimmed beard, calm resilient expression.',
              wardrobeAndProps:
                'Natural earth-toned handwoven linen tunic, transitioning to royal cream and gold-bordered Egyptian steward vestments.',
              portraitPrompt:
                'Photorealistic large-format cinema portrait of a dignified ancient Near Eastern man in his late 20s with warm brown eyes and neatly trimmed dark beard, wearing authentic handwoven cream linen steward robes inside a warm torchlit sandstone hall, ARRI Alexa 65 look, zero text.',
              portraitUrl:
                'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110509157-5898db51.jpg',
            },
            {
              id: 'cast-2',
              name: 'Captain Amenhotep',
              role: 'Royal Palace Guard Commander',
              physicalDescription:
                'Broad-shouldered Egyptian officer in his 40s, shaved head, bronze complexion, solemn observant gaze.',
              wardrobeAndProps:
                'Authentic bronze-trimmed linen collar and pleated royal court tunic with leather belt.',
              portraitPrompt:
                'Photorealistic cinema portrait of a 40-year-old ancient Egyptian royal guard officer in authentic pleated linen and hammered bronze collar inside a sunlit limestone colonnade, 35mm film grain, zero text.',
              portraitUrl:
                'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110522271-a65ea37e.jpg',
            },
          ]
        : [
            {
              id: 'cast-1',
              name: 'Elena Mensah',
              role: 'Lead Protagonist',
              physicalDescription:
                'Charismatic woman in her early 30s, expressive dark eyes, natural skin texture, poised commanding screen presence.',
              wardrobeAndProps:
                'Tailored midnight-navy structured coat over silk ivory blouse, minimalist gold watch.',
              portraitPrompt:
                'Photorealistic Cooke prime cinema close-up portrait of a charismatic woman in her early 30s wearing a midnight-navy tailored coat over ivory silk, warm twilight architectural bokeh background, natural skin texture, zero text.',
              portraitUrl:
                'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110532692-e65c7fe8.jpg',
            },
            {
              id: 'cast-2',
              name: 'Marcus Vance',
              role: 'Co-Lead & Confidant',
              physicalDescription:
                'Thoughtful man in his late 30s, close-cropped hair, neat beard, intense focused expression.',
              wardrobeAndProps:
                'Charcoal wool blazer over slate turtleneck, classic field chronograph.',
              portraitPrompt:
                'Photorealistic 35mm anamorphic cinema portrait of a thoughtful man in his late 30s wearing a charcoal wool blazer and slate turtleneck in warm tungsten studio lighting, shallow depth of field, zero text.',
              portraitUrl:
                'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-originals/cast-1797110543372-58821ef6.jpg',
            },
          ];

  const chapterTemplates = [
    {
      title: 'Chapter I — The Gathering Storm',
      setting: 'Wide establishing vista moving into an intimate two-shot in golden natural light',
      t1v: `${castBible[0].name} and ${castBible[1].name} stand together in the hero location establishing the world of "${cleanIdea}". Slow anamorphic dolly-in reveals authentic textures and emotional tension.`,
      t2v: `Medium close-up on ${castBible[0].name} demonstrating deliberate action while ${castBible[1].name} watches intently in shallow depth of field.`,
      t3v: `Tight emotional reaction shot as both characters lock eyes on the horizon, camera settling into a poised dramatic hold.`,
      t1s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(
              `Every great journey begins before the storm breaks. Watch the horizon and steady your hand.`,
              16
            ),
      t2s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(
              `What we protect today will echo beyond our lifetime. Stand firm when the test arrives.`,
              14
            ),
      t3s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(`The hour has come. Follow my lead.`, 8),
    },
    {
      title: 'Chapter II — The Trial of Conviction',
      setting: 'Dramatic mid-story confrontation with shifting light and kinetic tracking camera',
      t1v: `Tracking 35mm Steadicam shot follows ${castBible[0].name} and ${castBible[1].name} stepping through dramatic shadows into warm directional light as stakes escalate.`,
      t2v: `Over-the-shoulder two-shot capturing urgent facial micro-expressions and tactile physical movement in the environment.`,
      t3v: `Low-angle hero framing on ${castBible[0].name} making a decisive vow, holding steady as dust motes drift in golden beams.`,
      t1s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(
              `Doubt is the heaviest armor a person can carry. Leave fear behind these walls.`,
              15
            ),
      t2s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(
              `They expected us to falter in silence, yet truth outlasts every shadow.`,
              13
            ),
      t3s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(`We move forward together, without turning back.`, 8),
    },
    {
      title: 'Chapter III — Turning of the Tide',
      setting: 'High-emotion pivotal turning point with sweeping crane movement',
      t1v: `Sweeping cinema crane shot reveals ${castBible[1].name} stepping forward beside ${castBible[0].name} at the decisive turning point of the story.`,
      t2v: `Intimate 85mm close-up captures authentic emotion, subtle wind moving through their garments as light breaks across their faces.`,
      t3v: `Balanced widescreen tableau of courage and unity, camera gliding smoothly to a composed stillness.`,
      t1s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(
              `Now I see what you meant back in the valley. Courage is chosen in stillness.`,
              15
            ),
      t2s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(
              `Every season of waiting prepared our hands for this exact moment.`,
              12
            ),
      t3s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(`Hold fast. Dawn is breaking over us.`, 8),
    },
    {
      title: 'Chapter IV — Legacy & Resolution',
      setting: 'Triumphant golden-hour finale vista with poised theatrical closing frame',
      t1v: `Panoramic golden-hour widescreen shot as ${castBible[0].name} and ${castBible[1].name} emerge victorious into open light, world restored around them.`,
      t2v: `Warm two-shot of genuine relief, gratitude, and quiet strength as they survey the horizon side by side.`,
      t3v: `Iconic final cinema tableau holding steady for the last two seconds as warm sunlight bathes the landscape.`,
      t1s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(
              `Through fire and trial, what was promised now stands alive before our eyes.`,
              14
            ),
      t2s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(
              `Remember this day, and pass its wisdom to those who follow.`,
              12
            ),
      t3s:
        audioMode === 'score_only'
          ? ''
          : trimSpeechToMaxWords(`Our story endures. Peace be upon this land.`, 8),
    },
  ];

  const chapters: OriginalsChapterPlan[] = Array.from({ length: chapterCount }).map((_, idx) => {
    const tpl = chapterTemplates[idx] || chapterTemplates[chapterTemplates.length - 1];
    const startSec = idx * 30;
    const endSec = startSec + 30;
    return {
      chapterIndex: idx,
      chapterTitle: tpl.title,
      timeRangeLabel: `${startSec}s–${endSec}s`,
      setting: tpl.setting,
      turn1Visual: tpl.t1v,
      turn2Visual: tpl.t2v,
      turn3Visual: tpl.t3v,
      turn1Speech: tpl.t1s,
      turn2Speech: tpl.t2s,
      turn3Speech: tpl.t3s,
      musicAndFoley: meta.scoreDefault,
      subtitles: buildChapterSubtitles(idx, tpl.t1s, tpl.t2s, tpl.t3s),
    };
  });

  return {
    title: shortTitle,
    logline: cleanIdea,
    genre,
    genreLabel: meta.label,
    audioMode,
    runtimeSec: normalizedRuntime,
    chapterCount,
    aspectRatio,
    visualStyleBible: meta.styleDefault,
    castBible,
    chapters,
  };
}

async function planOriginalsMovieWithGemini(
  idea: string,
  genre: OriginalsGenreId,
  runtimeSec: number,
  aspectRatio: '16:9' | '9:16',
  audioMode: OriginalsAudioMode,
  apiKey: string
): Promise<OriginalsMoviePlan> {
  const chapterCount = Math.max(1, Math.min(4, Math.round(runtimeSec / 30)));
  const normalizedRuntime = chapterCount * 30;
  const fallback = buildDeterministicMoviePlan(
    idea,
    genre,
    normalizedRuntime,
    aspectRatio,
    audioMode
  );
  const meta = GENRE_META[genre] || GENRE_META.historical_epic;

  const systemInstruction = [
    `You are an Academy-caliber Film Director, Cinematographer, and Screenwriter creating a ${normalizedRuntime}-second (${chapterCount} chapters x 30 seconds each) photorealistic original film for VibeLoop Originals.`,
    `Genre: ${meta.label}. Framing: ${aspectRatio}. Audio Mode: ${audioMode}.`,
    `Return ONLY valid raw JSON (no markdown fences) matching this exact structure:`,
    `{`,
    `  "title": "Compelling Movie or Episode Title",`,
    `  "logline": "1-2 sentence theatrical logline faithful to the user's premise",`,
    `  "visualStyleBible": "Camera lenses (e.g. 35mm/85mm anamorphic), lighting palette, authentic era/world production design, film grain, zero modern anachronisms",`,
    `  "castBible": [`,
    `    {`,
    `      "id": "cast-1",`,
    `      "name": "Character Name",`,
    `      "role": "Role Archetype",`,
    `      "physicalDescription": "Exact age, heritage, hair, beard/facial features, eyes, build so every chapter renders the exact same human face",`,
    `      "wardrobeAndProps": "Exact period-accurate or story-accurate clothing, colors, materials, props",`,
    `      "portraitPrompt": "Photorealistic 16:9 35mm cinema still portrait of this exact character in costume and setting, natural skin texture, shallow depth of field, zero text"`,
    `    }`,
    `  ],`,
    `  "chapters": [`,
    `    {`,
    `      "chapterIndex": 0,`,
    `      "chapterTitle": "Chapter I — Descriptive Title",`,
    `      "setting": "Specific location, time of day, lighting",`,
    `      "turn1Visual": "0s-12s concrete camera move and character action using exact character names",`,
    `      "turn2Visual": "12s-22s continuous shot progression, emotional reaction or physical action",`,
    `      "turn3Visual": "22s-30s resolved closing action ending on a calm 2-second cinematic hold",`,
    `      "turn1Speech": "Complete spoken dialogue or narration for 0s-11s (MAX 16 WORDS, complete sentence, empty string if score_only)",`,
    `      "turn2Speech": "Complete spoken dialogue or narration for 12s-21s (MAX 13 WORDS, complete sentence, empty string if score_only)",`,
    `      "turn3Speech": "Complete closing spoken line for 22s-28s (MAX 8 WORDS, complete sentence, empty string if score_only)",`,
    `      "musicAndFoley": "Specific musical score instruments and realistic environmental foley"`,
    `    }`,
    `  ]`,
    `}`,
    `CRITICAL RULES:`,
    `1. Create 2 or 3 recurring characters in castBible and generate EXACTLY ${chapterCount} chapters in the chapters array (chapterIndex 0 to ${chapterCount - 1}).`,
    `2. Every speech line MUST fit comfortably within its word limit (16 words, 13 words, 8 words) and end with a complete period/question/exclamation mark so ZERO words ever cut off!`,
    `3. If audioMode is "dialogue_and_score", write expressive cinema dialogue spoken by the characters. If "narrator_and_score", write prestige film narration. If "score_only", set turn1Speech, turn2Speech, turn3Speech to "".`,
    `4. For historical or biblical stories, enforce 100% authentic period wardrobe/props and accurate scriptural/historical details with zero modern objects.`,
  ].join('\n');

  for (const modelId of [SCREENWRITER_PRIMARY_MODEL, SCREENWRITER_FALLBACK_MODEL]) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 16000);
      const res = await fetch(`${GEMINI_API_BASE}/interactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
          'Api-Revision': '2026-05-20',
        },
        body: JSON.stringify({
          model: modelId,
          system_instruction: systemInstruction,
          input: `User movie/episode premise:\n"""\n${idea}\n"""\nWrite the ${chapterCount}-chapter (${normalizedRuntime}s) VibeLoop Originals screenplay JSON now.`,
          generation_config: {
            temperature: 0.35,
            max_output_tokens: 2600,
          },
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      const rawText = extractTextFromInteraction(data);
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) continue;
      const parsed = JSON.parse(jsonMatch[0]);

      const rawCast = Array.isArray(parsed.castBible) ? parsed.castBible : [];
      const castBible: OriginalsCastCharacter[] =
        rawCast.length > 0
          ? rawCast.slice(0, 3).map((c: any, idx: number) => ({
              id: String(c?.id || `cast-${idx + 1}`),
              name: String(c?.name || `Lead ${idx + 1}`).trim(),
              role: String(c?.role || 'Lead Role').trim(),
              physicalDescription: String(
                c?.physicalDescription || fallback.castBible[0].physicalDescription
              ).trim(),
              wardrobeAndProps: String(
                c?.wardrobeAndProps || fallback.castBible[0].wardrobeAndProps
              ).trim(),
              portraitPrompt: String(
                c?.portraitPrompt ||
                  `Photorealistic 35mm cinema still portrait of ${c?.name || 'lead actor'}, ${c?.physicalDescription || ''}, wearing ${c?.wardrobeAndProps || ''}, shallow depth of field, zero text.`
              ).trim(),
            }))
          : fallback.castBible;

      const rawChapters = Array.isArray(parsed.chapters) ? parsed.chapters : [];
      if (rawChapters.length === 0) continue;

      const chapters: OriginalsChapterPlan[] = Array.from({ length: chapterCount }).map(
        (_, idx) => {
          const src = rawChapters[idx] || fallback.chapters[idx] || rawChapters[rawChapters.length - 1];
          const fb = fallback.chapters[idx] || fallback.chapters[0];
          const t1s =
            audioMode === 'score_only'
              ? ''
              : trimSpeechToMaxWords(String(src?.turn1Speech ?? fb.turn1Speech), 16);
          const t2s =
            audioMode === 'score_only'
              ? ''
              : trimSpeechToMaxWords(String(src?.turn2Speech ?? fb.turn2Speech), 13);
          const t3s =
            audioMode === 'score_only'
              ? ''
              : trimSpeechToMaxWords(String(src?.turn3Speech ?? fb.turn3Speech), 8);
          const startSec = idx * 30;
          return {
            chapterIndex: idx,
            chapterTitle: String(src?.chapterTitle || `Chapter ${idx + 1}`).trim(),
            timeRangeLabel: `${startSec}s–${startSec + 30}s`,
            setting: String(src?.setting || fb.setting).trim(),
            turn1Visual: String(src?.turn1Visual || fb.turn1Visual).trim(),
            turn2Visual: String(src?.turn2Visual || fb.turn2Visual).trim(),
            turn3Visual: String(src?.turn3Visual || fb.turn3Visual).trim(),
            turn1Speech: t1s,
            turn2Speech: t2s,
            turn3Speech: t3s,
            musicAndFoley: String(src?.musicAndFoley || meta.scoreDefault).trim(),
            subtitles: buildChapterSubtitles(idx, t1s, t2s, t3s),
          };
        }
      );

      return {
        title: String(parsed.title || fallback.title).trim(),
        logline: String(parsed.logline || fallback.logline).trim(),
        genre,
        genreLabel: meta.label,
        audioMode,
        runtimeSec: normalizedRuntime,
        chapterCount,
        aspectRatio,
        visualStyleBible: String(parsed.visualStyleBible || meta.styleDefault).trim(),
        castBible,
        chapters,
      };
    } catch {
      // Fall through to next model or deterministic fallback
    }
  }

  return fallback;
}

function compileChapterPrompts(
  plan: OriginalsMoviePlan,
  chapter: OriginalsChapterPlan,
  hasReferenceImages: boolean
): {
  baseDurationSec: number;
  compiledTurn1Prompt: string;
  extensionTurns: OriginalsChapterTurnExt[];
} {
  const castLockLines = (plan.castBible || [])
    .map(
      (c, i) =>
        `Character ${i + 1} (${c.name} — ${c.role}): ${c.physicalDescription}. Wardrobe & props: ${c.wardrobeAndProps}.`
    )
    .join(' ');

  const refInstruction = hasReferenceImages
    ? 'Match the attached character reference portrait(s) for facial identity, costume texture, and world lighting consistency.'
    : 'Maintain strict visual character continuity across the entire shot.';

  const speechLabel =
    plan.audioMode === 'narrator_and_score'
      ? 'Warm, articulate theatrical narrator voiceover speaks clearly'
      : 'Expressive, lip-synced cinema actor dialogue speaks naturally';

  const turn1Audio =
    plan.audioMode === 'score_only' || !chapter.turn1Speech
      ? `Audio: ${chapter.musicAndFoley}. Pure cinematic score and realistic environmental foley with zero spoken words.`
      : `Audio: ${speechLabel} "${chapter.turn1Speech}" over ${chapter.musicAndFoley}, finishing cleanly by 11.2 seconds.`;

  const compiledTurn1Prompt = [
    `Photorealistic theatrical cinema scene (${plan.aspectRatio === '9:16' ? 'vertical 9:16' : 'widescreen 16:9'}, ${plan.genreLabel}): "${plan.title}" — ${chapter.chapterTitle}.`,
    `Cinematography & Production Design: ${plan.visualStyleBible}`,
    `Cast Continuity Bible: ${castLockLines} ${refInstruction}`,
    `Setting: ${chapter.setting}.`,
    `0s–12s Action: ${chapter.turn1Visual}`,
    turn1Audio,
    `Visual Purity Rule: Pure photographic motion picture frame with natural human skin texture and realistic physics — do NOT render any burned-in subtitles, captions, watermarks, or floating text inside the video pixels.`,
  ].join(' ');

  const turn2Audio =
    plan.audioMode === 'score_only' || !chapter.turn2Speech
      ? `Continue the musical score (${chapter.musicAndFoley}) seamlessly with natural environmental foley.`
      : `${speechLabel}: "${chapter.turn2Speech}" finishing cleanly before the end of this segment over ${chapter.musicAndFoley}.`;

  const turn3Audio =
    plan.audioMode === 'score_only' || !chapter.turn3Speech
      ? `Bring the musical score (${chapter.musicAndFoley}) to a warm, resonant cadence during the final 2 seconds.`
      : `${speechLabel}: "${chapter.turn3Speech}" completing cleanly with 1.8 seconds to spare while ${chapter.musicAndFoley} resolves gently.`;

  const extensionTurns: OriginalsChapterTurnExt[] = [
    {
      turnNumber: 2,
      stageLabel: `${chapter.chapterTitle} · Beat 2 (12s–22s)`,
      extensionDurationSec: 10,
      cumulativeEndSec: 22,
      compiledExtensionPrompt: [
        `Seamlessly extend the scene for 10 more seconds preserving the exact same actors (${castLockLines}), costumes, lighting, and ${plan.visualStyleBible}.`,
        `Action (12s–22s): ${chapter.turn2Visual}`,
        `Audio: ${turn2Audio}`,
        `Keep the frame 100% free of burned-in text or subtitles.`,
      ].join(' '),
    },
    {
      turnNumber: 3,
      stageLabel: `${chapter.chapterTitle} · Finale Beat (22s–30s)`,
      extensionDurationSec: 8,
      cumulativeEndSec: 30,
      compiledExtensionPrompt: [
        `Seamlessly extend the scene for the final 8 seconds preserving the exact same actors, wardrobe, and lighting.`,
        `Closing Action (22s–30s): ${chapter.turn3Visual} Hold steady on a composed cinema frame for the final 1.8 seconds.`,
        `Audio: ${turn3Audio}`,
        `Keep the frame 100% free of burned-in text or subtitles.`,
      ].join(' '),
    },
  ];

  return {
    baseDurationSec: 12,
    compiledTurn1Prompt,
    extensionTurns,
  };
}

async function fetchImageAsInlinePart(
  imageUrl: string
): Promise<{ type: 'image'; data: string; mime_type: string } | null> {
  try {
    if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(imageUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    const mimeType = contentType.split(';')[0].trim() || 'image/jpeg';
    const arr = await res.arrayBuffer();
    if (arr.byteLength < 200 || arr.byteLength > 6 * 1024 * 1024) return null;
    return {
      type: 'image',
      data: Buffer.from(arr).toString('base64'),
      mime_type: mimeType,
    };
  } catch {
    return null;
  }
}

async function persistOriginalVideoBlob(
  interactionId: string,
  payload: { base64?: string; uri?: string; mimeType: string },
  apiKey: string,
  prefix = 'chapter'
): Promise<string> {
  let buffer: Buffer;
  if (payload.base64) {
    buffer = Buffer.from(payload.base64, 'base64');
  } else if (payload.uri) {
    const dlRes = await fetch(payload.uri, {
      headers: payload.uri.includes('generativelanguage.googleapis.com')
        ? { 'x-goog-api-key': apiKey }
        : {},
    });
    if (!dlRes.ok) {
      throw new Error(`Failed to download rendered video stream (${dlRes.status})`);
    }
    buffer = Buffer.from(await dlRes.arrayBuffer());
  } else {
    throw new Error('No video bytes returned by Gemini Omni.');
  }

  const safeId = interactionId.replace(/[^a-zA-Z0-9_-]/g, '').slice(-18) || randomUUID().slice(0, 10);
  const fileName = `ai-originals/vl-orig-${prefix}-${Date.now()}-${safeId}.mp4`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const uploaded = await put(fileName, buffer, {
      access: 'public',
      contentType: 'video/mp4',
      addRandomSuffix: false,
    });
    return uploaded.url;
  }

  const publicDir = path.join(process.cwd(), 'public', 'media', 'ai-originals');
  fs.mkdirSync(publicDir, { recursive: true });
  const localName = `vl-orig-${prefix}-${Date.now()}-${safeId}.mp4`;
  fs.writeFileSync(path.join(publicDir, localName), buffer);
  return `/media/ai-originals/${localName}`;
}

async function stitchChaptersWithFfmpeg(chapterUrls: string[]): Promise<string> {
  if (chapterUrls.length === 0) {
    throw new Error('No completed chapter URLs provided to stitch.');
  }
  if (chapterUrls.length === 1) {
    return chapterUrls[0];
  }

  const ffmpegBin = resolveFfmpegBinary();
  if (!ffmpegBin) {
    throw new Error('FFMPEG_UNAVAILABLE');
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vl-orig-stitch-'));
  try {
    const localFiles: string[] = [];
    for (let i = 0; i < chapterUrls.length; i++) {
      const u = chapterUrls[i];
      const res = await fetch(u);
      if (!res.ok) {
        throw new Error(`Could not fetch chapter ${i + 1} MP4 (${res.status})`);
      }
      const buf = Buffer.from(await res.arrayBuffer());
      const fp = path.join(workDir, `ch-${i}.mp4`);
      fs.writeFileSync(fp, buf);
      localFiles.push(fp);
    }

    const concatListPath = path.join(workDir, 'concat.txt');
    const listBody = localFiles
      .map((fp) => `file '${fp.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`)
      .join('\n');
    fs.writeFileSync(concatListPath, listBody, 'utf8');

    const outputMp4 = path.join(workDir, 'master.mp4');
    try {
      // Fast lossless stream copy first (identical Gemini Omni codec/resolution across chapters)
      await execFileAsync(
        ffmpegBin,
        [
          '-y',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          concatListPath,
          '-c',
          'copy',
          '-movflags',
          '+faststart',
          outputMp4,
        ],
        { timeout: 42000 }
      );
    } catch {
      // Fallback normalized H.264 + AAC stitch if stream timestamps/headers vary
      await execFileAsync(
        ffmpegBin,
        [
          '-y',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          concatListPath,
          '-c:v',
          'libx264',
          '-preset',
          'ultrafast',
          '-crf',
          '21',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          '-movflags',
          '+faststart',
          outputMp4,
        ],
        { timeout: 52000 }
      );
    }

    const masterBuf = fs.readFileSync(outputMp4);
    const blobPath = `ai-originals/vl-original-master-${Date.now()}-${randomUUID().slice(0, 8)}.mp4`;
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const uploaded = await put(blobPath, masterBuf, {
        access: 'public',
        contentType: 'video/mp4',
        addRandomSuffix: false,
      });
      return uploaded.url;
    }

    const publicDir = path.join(process.cwd(), 'public', 'media', 'ai-originals');
    fs.mkdirSync(publicDir, { recursive: true });
    const localName = path.basename(blobPath);
    fs.writeFileSync(path.join(publicDir, localName), masterBuf);
    return `/media/ai-originals/${localName}`;
  } finally {
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {}
  }
}

/**
 * GET /api/v1/ai/originals-studio?id=<interaction_id>&persist=0|1
 * Polls Gemini Omni 1.2 Flash background chapter turn and persists final 30s chapter MP4 to Vercel Blob.
 */
export async function GET(req: NextRequest) {
  if (req.nextUrl.searchParams.get('wallet') === '1') {
    const db = await readDbAsync();
    const billing = resolveStudioBillingState(db, req);
    return NextResponse.json({
      ok: true,
      authenticated: billing.authenticated,
      username: billing.username,
      isAdminBypass: billing.isAdminBypass,
      hasProPass: billing.hasProPass,
      proPassExpiresAt: billing.proPassExpiresAt,
      coinBalance: billing.coinBalance,
      pricing: {
        runtimeCoins: ORIGINALS_RUNTIME_COINS,
        proPassCoins: ORIGINALS_PRO_PASS_COINS,
        proPassUsd: 29,
      },
    });
  }

  const id = (req.nextUrl.searchParams.get('id') || '').trim();
  const shouldPersist = req.nextUrl.searchParams.get('persist') !== '0';
  if (!id) {
    return NextResponse.json({ error: 'Missing interaction id' }, { status: 400 });
  }
  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured on the server.' },
      { status: 503 }
    );
  }

  try {
    let res = await fetch(`${GEMINI_API_BASE}/interactions/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: {
        'x-goog-api-key': apiKey,
        'Api-Revision': '2026-05-20',
      },
      cache: 'no-store',
    });
    if (!res.ok && res.status >= 500) {
      await new Promise((r) => setTimeout(r, 1200));
      res = await fetch(`${GEMINI_API_BASE}/interactions/${encodeURIComponent(id)}`, {
        method: 'GET',
        headers: {
          'x-goog-api-key': apiKey,
          'Api-Revision': '2026-05-20',
        },
        cache: 'no-store',
      });
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status >= 500 || res.status === 429) {
        return NextResponse.json({
          id,
          status: 'in_progress',
          transientRetry: true,
        });
      }
      return NextResponse.json(
        { error: data?.error?.message || `Gemini poll failed (${res.status})`, status: 'failed' },
        { status: res.status }
      );
    }

    const status = String(data.status || 'in_progress').toLowerCase();
    if (status === 'completed') {
      if (!shouldPersist) {
        return NextResponse.json({
          id,
          status: 'completed',
          readyForExtension: true,
          model: data.model || VIDEO_MODEL_ID,
        });
      }
      const payload = extractVideoPayloadFromInteraction(data);
      if (!payload) {
        return NextResponse.json(
          { id, status: 'failed', error: 'Chapter completed without video stream output.' },
          { status: 502 }
        );
      }
      const videoUrl = await persistOriginalVideoBlob(id, payload, apiKey, 'chapter');
      return NextResponse.json({
        id,
        status: 'completed',
        videoUrl,
        model: data.model || VIDEO_MODEL_ID,
      });
    }

    if (status === 'failed' || status === 'cancelled' || status === 'canceled') {
      return NextResponse.json(
        {
          id,
          status: 'failed',
          error: data?.error?.message || 'Gemini chapter render failed.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ id, status });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unexpected error polling chapter render.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/v1/ai/originals-studio
 * Actions:
 * - plan_movie (0 video credits — AI Screenwriter & Multi-Chapter Shot Director)
 * - generate_cast_portrait (Nano Banana 2.1 photorealistic 16:9 Cast Bible reference portrait)
 * - upload_cast_portrait (User-uploaded actor/costume reference photo -> Vercel Blob)
 * - start_chapter (Launches 12s Turn 1 of a 30s chapter with Cast Bible reference image lock + auto regional fallback)
 * - extend_chapter_turn (Launches +10s Turn 2 or +8s Turn 3 stateful continuation via previous_interaction_id)
 * - stitch_master (Concatenates N x 30s chapter MP4s into one seamless master MP4 on Vercel Blob)
 * - publish_original (Publishes finished VibeLoop Original movie/episode with timed cinema subtitles to VL Tube & For You)
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || 'plan_movie');

  // 0. Creator Wallet Top-Up & Originals Pro Pass Activation
  if (action === 'topup_studio_coins' || action === 'activate_pro_pass') {
    const db = await readDbAsync();
    const billing = resolveStudioBillingState(db, req);
    if (!billing.authenticated || !billing.profile) {
      return NextResponse.json(
        { error: 'Please sign in to your VibeLoop account to add VL Coins or activate Originals Pro.' },
        { status: 401 }
      );
    }
    if (action === 'topup_studio_coins') {
      const addCoins = [500, 1000, 2500, 5000].includes(Number(body.coins))
        ? Number(body.coins)
        : 1000;
      billing.profile.coinBalance = billing.coinBalance + addCoins;
      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        addedCoins: addCoins,
        coinBalance: billing.profile.coinBalance,
      });
    }
    // activate_pro_pass
    if (!billing.isAdminBypass && billing.coinBalance < ORIGINALS_PRO_PASS_COINS) {
      return NextResponse.json(
        {
          error: `Originals Unlimited Pro Pass requires ${ORIGINALS_PRO_PASS_COINS.toLocaleString()} VL Coins ($29). Top up your wallet first!`,
          code: 'INSUFFICIENT_COINS',
          requiredCoins: ORIGINALS_PRO_PASS_COINS,
          coinBalance: billing.coinBalance,
        },
        { status: 402 }
      );
    }
    if (!billing.isAdminBypass) {
      billing.profile.coinBalance = billing.coinBalance - ORIGINALS_PRO_PASS_COINS;
    }
    const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    (billing.profile as any).originalsProUntil = expires;
    await writeDbAsync(db);
    return NextResponse.json({
      ok: true,
      hasProPass: true,
      proPassExpiresAt: expires,
      coinBalance: billing.profile.coinBalance ?? billing.coinBalance,
    });
  }

  // 1. Upload user-provided actor/character reference portrait
  if (action === 'upload_cast_portrait') {
    const dataUrl = String(body.dataUrl || '').trim();
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json(
        { error: 'Please upload a valid PNG, JPG, or WebP character image.' },
        { status: 400 }
      );
    }
    const mimeType = match[1];
    const buf = Buffer.from(match[2], 'base64');
    if (buf.byteLength > 6 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Portrait image must be under 6 MB.' },
        { status: 400 }
      );
    }
    const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
    const blobName = `ai-originals/cast-upload-${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const uploaded = await put(blobName, buf, {
        access: 'public',
        contentType: mimeType,
        addRandomSuffix: false,
      });
      return NextResponse.json({ ok: true, portraitUrl: uploaded.url });
    }
    const publicDir = path.join(process.cwd(), 'public', 'media', 'ai-originals');
    fs.mkdirSync(publicDir, { recursive: true });
    const localName = path.basename(blobName);
    fs.writeFileSync(path.join(publicDir, localName), buf);
    return NextResponse.json({ ok: true, portraitUrl: `/media/ai-originals/${localName}` });
  }

  // 2. Stitch completed 30s chapters into one continuous master .MP4
  if (action === 'stitch_master') {
    const chapterUrls: string[] = Array.isArray(body.chapterUrls)
      ? body.chapterUrls.map((u: any) => String(u || '').trim()).filter(Boolean)
      : [];
    if (chapterUrls.length === 0) {
      return NextResponse.json({ error: 'No chapter video URLs provided.' }, { status: 400 });
    }
    try {
      const masterVideoUrl = await stitchChaptersWithFfmpeg(chapterUrls);
      return NextResponse.json({
        ok: true,
        masterVideoUrl,
        stitchedChapters: chapterUrls.length,
        singleFileMp4: true,
      });
    } catch (err: any) {
      if (String(err?.message || '').includes('FFMPEG_UNAVAILABLE')) {
        return NextResponse.json({
          ok: true,
          masterVideoUrl: chapterUrls[0],
          chapterUrls,
          needsClientStitch: chapterUrls.length > 1,
        });
      }
      return NextResponse.json(
        { error: err?.message || 'Could not stitch chapters into master MP4.' },
        { status: 500 }
      );
    }
  }

  // 3. Publish completed VibeLoop Original movie/episode with timed cinema subtitles
  if (action === 'publish_original') {
    const videoUrl = String(body.videoUrl || '').trim();
    const title = String(body.title || 'VibeLoop Original Film').trim();
    const logline = String(body.logline || '').trim();
    const genreLabel = String(body.genreLabel || 'VibeLoop Original').trim();
    const duration = Math.min(300, Math.max(10, Math.round(Number(body.duration || 60))));
    const coverUrl = String(
      body.coverUrl || '/media/new-arrival-sphera-bazaar-cover.jpg'
    ).trim();
    const rawSubtitles = Array.isArray(body.subtitles) ? body.subtitles : [];

    if (!videoUrl) {
      return NextResponse.json({ error: 'Missing master videoUrl to publish.' }, { status: 400 });
    }

    const db = await readDbAsync();
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = verifySessionToken(token);
    let creatorId = db.users[0]?.id || '00000000-0000-4000-8000-000000000002';
    if (session) {
      const acct = ensureSessionAccount(db, session);
      if (acct?.user?.id) creatorId = acct.user.id;
    }

    const cleanSummary = logline ? `${title} — ${logline}` : title;
    const caption = `${cleanSummary} #vibelooporiginals #2026cinema #movies #vltube #newarrival`;
    const hashtags = extractHashtags(caption);
    const id = `vid-orig-${randomUUID().slice(0, 8)}`;

    const captions =
      rawSubtitles.length > 0
        ? rawSubtitles
            .map((cue: any) => {
              const s = Math.max(0, Number(cue?.startSec ?? cue?.start ?? 0));
              const e = Math.max(0.5, Number(cue?.endSec ?? cue?.end ?? 4));
              return {
                startSec: s,
                endSec: e,
                start: s,
                end: e,
                text: String(cue?.text || '').trim(),
              };
            })
            .filter((c: { text: string }) => Boolean(c.text))
        : generateTimedCaptions(cleanSummary, duration);

    db.videos.unshift({
      id,
      creatorId,
      caption,
      hashtags:
        hashtags.length > 0
          ? hashtags
          : ['vibelooporiginals', '2026cinema', 'movies', 'vltube', 'newarrival'],
      visibility: 'public',
      status: 'published',
      videoUrl,
      shareMp4Url: videoUrl,
      coverUrl,
      duration,
      hue1: 222,
      hue2: 168,
      viewsCount: 1,
      completionRate: 0.97,
      likesCount: 1,
      commentsCount: 0,
      bookmarksCount: 0,
      sharesCount: 0,
      soundTrackId: 'original',
      captions,
      genreLabel,
      isVibeLoopOriginal: true,
      createdAt: new Date().toISOString(),
    } as any);

    await writeDbAsync(db);
    return NextResponse.json({
      ok: true,
      videoId: id,
      feedUrl: `/?v=${encodeURIComponent(id)}`,
      videoUrl,
      captionsCount: captions.length,
    });
  }

  // Remaining actions require GEMINI_API_KEY
  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured on the server.' },
      { status: 503 }
    );
  }

  // 4. Plan Multi-Chapter Screenplay & Cast Bible (0 Video Credits!)
  if (action === 'plan_movie') {
    const idea = String(body.idea || '').trim();
    if (idea.length < 4) {
      return NextResponse.json(
        { error: 'Please enter a movie or episode story idea (at least 4 characters).' },
        { status: 400 }
      );
    }
    const genre: OriginalsGenreId =
      body.genre && Object.prototype.hasOwnProperty.call(GENRE_META, body.genre)
        ? body.genre
        : 'historical_epic';
    const runtimeSec = [30, 60, 90, 120].includes(Number(body.runtimeSec))
      ? Number(body.runtimeSec)
      : 60;
    const aspectRatio: '16:9' | '9:16' = body.aspectRatio === '9:16' ? '9:16' : '16:9';
    const audioMode: OriginalsAudioMode =
      body.audioMode === 'narrator_and_score' || body.audioMode === 'score_only'
        ? body.audioMode
        : 'dialogue_and_score';

    const plan = await planOriginalsMovieWithGemini(
      idea,
      genre,
      runtimeSec,
      aspectRatio,
      audioMode,
      apiKey
    );
    return NextResponse.json({ ok: true, plan });
  }

  // 5. Generate Photorealistic Cast Bible Character Reference Portrait (Nano Banana 2.1)
  if (action === 'generate_cast_portrait') {
    const portraitPrompt = String(body.portraitPrompt || '').trim();
    const aspectRatio: '16:9' | '9:16' = body.aspectRatio === '9:16' ? '9:16' : '16:9';
    if (!portraitPrompt) {
      return NextResponse.json({ error: 'Missing character portrait prompt.' }, { status: 400 });
    }

    let lastErr = 'Could not generate character reference portrait.';
    for (const modelId of [PORTRAIT_PRIMARY_MODEL, PORTRAIT_FALLBACK_MODEL]) {
      try {
        const res = await fetch(`${GEMINI_API_BASE}/interactions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
            'Api-Revision': '2026-05-20',
          },
          body: JSON.stringify({
            model: modelId,
            input: `${portraitPrompt} Photorealistic live-action cinema still frame, authentic human skin pores and fabric weave, dramatic natural cinema lighting, zero text, zero watermarks.`,
            response_format: {
              type: 'image',
              aspect_ratio: aspectRatio,
              image_size: '1K',
            },
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          lastErr = data?.error?.message || `Portrait request failed (${res.status})`;
          continue;
        }
        const imgPayload = extractImageFromInteraction(data);
        if (!imgPayload) {
          lastErr = 'No image returned by Gemini image studio.';
          continue;
        }
        let imgBuf: Buffer;
        if (imgPayload.base64) {
          imgBuf = Buffer.from(imgPayload.base64, 'base64');
        } else if (imgPayload.uri) {
          const dl = await fetch(imgPayload.uri, {
            headers: imgPayload.uri.includes('generativelanguage.googleapis.com')
              ? { 'x-goog-api-key': apiKey }
              : {},
          });
          if (!dl.ok) continue;
          imgBuf = Buffer.from(await dl.arrayBuffer());
        } else {
          continue;
        }

        const ext = imgPayload.mimeType.includes('jpeg') || imgPayload.mimeType.includes('jpg') ? 'jpg' : 'png';
        const blobName = `ai-originals/cast-${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
        if (process.env.BLOB_READ_WRITE_TOKEN) {
          const uploaded = await put(blobName, imgBuf, {
            access: 'public',
            contentType: imgPayload.mimeType,
            addRandomSuffix: false,
          });
          return NextResponse.json({
            ok: true,
            portraitUrl: uploaded.url,
            model: modelId,
          });
        }

        const publicDir = path.join(process.cwd(), 'public', 'media', 'ai-originals');
        fs.mkdirSync(publicDir, { recursive: true });
        const localName = path.basename(blobName);
        fs.writeFileSync(path.join(publicDir, localName), imgBuf);
        return NextResponse.json({
          ok: true,
          portraitUrl: `/media/ai-originals/${localName}`,
          model: modelId,
        });
      } catch (err: any) {
        lastErr = err?.message || lastErr;
      }
    }

    return NextResponse.json({ error: lastErr }, { status: 502 });
  }

  // 6. Start a 30s Chapter (Turn 1: 12s with optional Cast Bible reference portraits + auto text-lock fallback)
  if (action === 'start_chapter') {
    const plan = body.plan as OriginalsMoviePlan | undefined;
    const chapterIndex = Math.max(0, Number(body.chapterIndex || 0));
    const resolution = body.resolution === '1080p' ? '1080p' : '720p';
    if (!plan || !Array.isArray(plan.chapters) || !plan.chapters[chapterIndex]) {
      return NextResponse.json(
        { error: 'Missing screenplay plan or valid chapterIndex.' },
        { status: 400 }
      );
    }

    // Enforce Creator Coin / Originals Pro Pass gate once at Chapter 0 (Admins bypass at 0 Coins!)
    let coinsCharged = 0;
    let updatedCoinBalance: number | undefined;
    if (chapterIndex === 0) {
      const db = await readDbAsync();
      const billing = resolveStudioBillingState(db, req);
      const runtimeKey = [30, 60, 90, 120].includes(Number(plan.runtimeSec))
        ? Number(plan.runtimeSec)
        : Math.max(1, plan.chapters.length) * 30;
      const requiredCoins =
        ORIGINALS_RUNTIME_COINS[runtimeKey] || Math.max(1, plan.chapters.length) * 150;

      if (!billing.authenticated || !billing.profile) {
        return NextResponse.json(
          {
            error: `Sign in to your VibeLoop account to render this ${runtimeKey}s Original Movie (${requiredCoins} VL Coins, or 0 Coins for Admins / Pro Pass). Screenplay planning is always free!`,
            code: 'AUTH_REQUIRED',
            requiredCoins,
          },
          { status: 402 }
        );
      }

      if (!billing.isAdminBypass && !billing.hasProPass) {
        if (billing.coinBalance < requiredCoins) {
          return NextResponse.json(
            {
              error: `Rendering a ${runtimeKey}s Original Movie costs ${requiredCoins} VL Coins (you have ${billing.coinBalance} VL Coins). Click "+1,000 VL Coins" or unlock the Originals Pro Pass to continue!`,
              code: 'INSUFFICIENT_COINS',
              requiredCoins,
              coinBalance: billing.coinBalance,
            },
            { status: 402 }
          );
        }
        billing.profile.coinBalance = billing.coinBalance - requiredCoins;
        coinsCharged = requiredCoins;
        updatedCoinBalance = billing.profile.coinBalance;
        await writeDbAsync(db);
      } else {
        updatedCoinBalance = billing.coinBalance;
      }
    }

    const chapter = plan.chapters[chapterIndex];
    const aspectRatio: '16:9' | '9:16' = plan.aspectRatio === '9:16' ? '9:16' : '16:9';

    // Gather up to 3 locked Cast Bible portrait URLs (unless caller requested text-only retry)
    const portraitUrls = body.skipReferenceImages
      ? []
      : (plan.castBible || [])
          .map((c) => String(c?.portraitUrl || '').trim())
          .filter((u) => /^https?:\/\//i.test(u))
          .slice(0, 3);

    const inlineImageParts: Array<{ type: 'image'; data: string; mime_type: string }> = [];
    for (const u of portraitUrls) {
      const part = await fetchImageAsInlinePart(u);
      if (part) inlineImageParts.push(part);
    }

    const compiled = compileChapterPrompts(plan, chapter, inlineImageParts.length > 0);

    const launchTurn1 = async (useImages: boolean) => {
      const inputParts: any[] = useImages
        ? [...inlineImageParts, { type: 'text', text: compiled.compiledTurn1Prompt }]
        : [{ type: 'text', text: compiled.compiledTurn1Prompt }];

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
          input: inputParts,
          response_format: {
            type: 'video',
            delivery: 'uri',
            aspect_ratio: aspectRatio,
            resolution,
            duration: `${compiled.baseDurationSec}s`,
          },
        }),
      });
    };

    try {
      let createRes = await launchTurn1(inlineImageParts.length > 0);
      let usedReferenceImages = inlineImageParts.length > 0;

      // Automatic fallback to pure Cast-Bible text lock if reference image upload is regionally restricted
      if (!createRes.ok && usedReferenceImages && createRes.status >= 400 && createRes.status < 500) {
        usedReferenceImages = false;
        createRes = await launchTurn1(false);
      }

      const data = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        return NextResponse.json(
          { error: data?.error?.message || `Gemini chapter launch failed (${createRes.status})` },
          { status: createRes.status }
        );
      }

      return NextResponse.json({
        ok: true,
        id: String(data.id || ''),
        status: String(data.status || 'queued').toLowerCase(),
        chapterIndex,
        baseDurationSec: compiled.baseDurationSec,
        extensionTurns: compiled.extensionTurns,
        usedReferenceImages,
        coinsCharged,
        coinBalance: updatedCoinBalance,
      });
    } catch (err: any) {
      return NextResponse.json(
        { error: err?.message || 'Failed to launch chapter Turn 1.' },
        { status: 500 }
      );
    }
  }

  // 7. Extend Chapter Turn (+10s Turn 2 -> 22s, +8s Turn 3 -> 30s single chapter MP4)
  if (action === 'extend_chapter_turn') {
    const previousInteractionId = String(body.previousInteractionId || '').trim();
    const extensionPrompt = String(body.extensionPrompt || '').trim();
    const extDur = Math.min(10, Math.max(3, Math.round(Number(body.extensionDuration || 10))));
    const aspectRatio: '16:9' | '9:16' = body.aspectRatio === '9:16' ? '9:16' : '16:9';
    const resolution = body.resolution === '1080p' ? '1080p' : '720p';
    const hasMoreExtensions = Boolean(body.hasMoreExtensions);

    if (!previousInteractionId || !extensionPrompt) {
      return NextResponse.json(
        { error: 'Missing previousInteractionId or extensionPrompt.' },
        { status: 400 }
      );
    }

    const launchExt = async () =>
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
      let extRes = await launchExt();
      if (!extRes.ok && extRes.status >= 500) {
        await new Promise((r) => setTimeout(r, 1400));
        extRes = await launchExt();
      }
      const extData = await extRes.json().catch(() => ({}));
      if (!extRes.ok) {
        return NextResponse.json(
          { error: extData?.error?.message || `Chapter extension failed (${extRes.status})` },
          { status: extRes.status }
        );
      }

      const extId = String(extData.id || '');
      const extStatus = String(extData.status || 'queued').toLowerCase();

      if (extStatus === 'completed' && !hasMoreExtensions) {
        const payload = extractVideoPayloadFromInteraction(extData);
        if (payload) {
          const videoUrl = await persistOriginalVideoBlob(extId, payload, apiKey, 'chapter');
          return NextResponse.json({
            ok: true,
            id: extId,
            status: 'completed',
            videoUrl,
          });
        }
      }

      return NextResponse.json({
        ok: true,
        id: extId,
        status: extStatus,
        extensionDuration: extDur,
      });
    } catch (err: any) {
      return NextResponse.json(
        { error: err?.message || 'Failed to extend chapter turn.' },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ error: `Unsupported action: ${action}` }, { status: 400 });
}
