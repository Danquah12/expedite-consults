import { NextRequest, NextResponse } from 'next/server';
import { metric } from '@vercel/functions';
import { put } from '@vercel/blob';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegStatic from 'ffmpeg-static';
import { runFfmpegOfficialWatermark } from '@/lib/server-video-watermark';
import {
  ensureSessionAccount,
  readDbAsync,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '@/lib/server-db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const execFileAsync = promisify(execFile);
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

interface VoicePresetSpec {
  id: string;
  geminiVoice: string;
  label: string;
  styleDirective: string;
  bestFor: string;
}

const STUDIO_VOICE_PRESETS: VoicePresetSpec[] = [
  {
    id: 'kore_storyteller',
    geminiVoice: 'Kore',
    label: '🎙️ Kore — Warm Studio Storyteller',
    styleDirective: 'warm, clear, engaging and expressive studio narrator',
    bestFor: 'Lifestyle, Brand Stories & Tutorials',
  },
  {
    id: 'charon_cinema',
    geminiVoice: 'Charon',
    label: '🎬 Charon — Deep Cinema Narrator',
    styleDirective: 'deep, resonant, authoritative movie trailer narrator',
    bestFor: 'Sci-Fi, Historical Epics & Short Movies',
  },
  {
    id: 'aoede_host',
    geminiVoice: 'Aoede',
    label: '✨ Aoede — Charismatic Presenter & Host',
    styleDirective: 'bright, poised, charismatic broadcast host',
    bestFor: 'AI Presenters, News Briefings & Fashion Ads',
  },
  {
    id: 'fenrir_motivational',
    geminiVoice: 'Fenrir',
    label: '🔥 Fenrir — Bold Motivational & Sports',
    styleDirective: 'powerful, inspiring, determined motivational speaker',
    bestFor: 'Motivation, Entrepreneurship & Sports Edits',
  },
  {
    id: 'puck_animation',
    geminiVoice: 'Puck',
    label: '🎨 Puck — Playful Character & Animation',
    styleDirective: 'upbeat, expressive, animated character storyteller',
    bestFor: '3D Animation, Cartoons & Comedy',
  },
  {
    id: 'zephyr_peaceful',
    geminiVoice: 'Zephyr',
    label: '🕊️ Zephyr — Serene Faith & Documentary',
    styleDirective: 'calm, peaceful, reflective and reassuring guide',
    bestFor: 'Faith Reflections, Wellness & Documentaries',
  },
];

const SUPPORTED_STUDIO_LANGUAGES = [
  { code: 'en', label: '🇺🇸 English (Global Studio)' },
  { code: 'fr', label: '🇫🇷 Français (French)' },
  { code: 'es', label: '🇪🇸 Español (Spanish)' },
  { code: 'tw_en', label: '🇬🇭 West African / Ghana-Nigeria English' },
  { code: 'sw', label: '🇰🇪 Kiswahili (Swahili)' },
  { code: 'ar', label: '🇦🇪 العربية (Arabic)' },
  { code: 'pt', label: '🇧🇷 Português (Portuguese)' },
  { code: 'zh', label: '🇨🇳 中文 (Mandarin Chinese)' },
];

const STUDIO_MUSIC_STYLES = [
  {
    id: 'afrobeats_sunset',
    label: '🥁 Afrobeats & Afro-House Sunset (108 BPM)',
    soundTrackId: 'afrobeats-sunset',
    lyriaPrompt:
      'Uplifting modern Afrobeats and Afro-house instrumental at 108 BPM with warm log drums, rhythmic shakers, sunlit electric guitar plucks, and lush sunset chords. Instrumental only, no vocals.',
  },
  {
    id: 'cinematic_orchestra',
    label: '🎻 Epic Cinema Strings & Brass (92 BPM)',
    soundTrackId: 'cinema-epic',
    lyriaPrompt:
      'Sweeping Hollywood cinematic score at 92 BPM building from intimate cello and piano into soaring orchestral strings, French horns, and deep percussion. Instrumental only, no vocals.',
  },
  {
    id: 'inspirational_piano',
    label: '🌅 Inspirational Sunrise Piano (84 BPM)',
    soundTrackId: 'sunrise-piano',
    lyriaPrompt:
      'Emotional, hopeful inspirational piano and warm string ensemble at 84 BPM that builds gently toward an uplifting sunrise crescendo. Instrumental only, no vocals.',
  },
  {
    id: 'neon_synthwave',
    label: '⚡ Futuristic Tech & Synthwave (116 BPM)',
    soundTrackId: 'neon-pulse',
    lyriaPrompt:
      'Crisp modern electronic synthwave and tech showcase beat at 116 BPM with analog arpeggios, clean sub-bass, and punchy drums. Instrumental only, no vocals.',
  },
  {
    id: 'luxury_lounge',
    label: '✨ Luxury Villa & Fashion Lounge (100 BPM)',
    soundTrackId: 'luxury-acoustic',
    lyriaPrompt:
      'Sophisticated Mediterranean luxury lifestyle instrumental at 100 BPM with nylon acoustic guitar, warm Rhodes electric piano, and silky bass groove. Instrumental only, no vocals.',
  },
  {
    id: 'arena_percussion',
    label: '🏆 Stadium Sports & Action Drums (126 BPM)',
    soundTrackId: 'arena-drums',
    lyriaPrompt:
      'High-intensity stadium sports edit soundtrack at 126 BPM with thunderous hybrid percussion, brass stabs, and adrenaline bass drops. Instrumental only, no vocals.',
  },
];

const VISUAL_EFFECT_FILTERS: Record<
  string,
  { label: string; badge: string; ffmpegVf: string }
> = {
  none: {
    label: '🎞️ Original Studio Color',
    badge: 'Clean',
    ffmpegVf: '',
  },
  cinema_anamorphic: {
    label: '🎬 Cinema Teal & Gold Grade',
    badge: 'Cinema',
    ffmpegVf: 'eq=contrast=1.10:saturation=1.16:brightness=0.01,colorbalance=rs=0.05:bs=-0.04:rm=-0.02:bm=0.04',
  },
  golden_hour: {
    label: '🌅 Golden Hour Sunset Glow',
    badge: 'Warm',
    ffmpegVf: 'eq=contrast=1.06:saturation=1.20:brightness=0.02,colorbalance=rm=0.07:gm=0.02:bm=-0.06',
  },
  crisp_4k: {
    label: '💎 VL4K Crystal Detail & Contrast',
    badge: '4K HDR',
    ffmpegVf: 'unsharp=5:5:0.75:5:5:0.0,eq=contrast=1.12:saturation=1.12',
  },
  cyberpunk_neon: {
    label: '⚡ Electric Cyberpunk Neon',
    badge: 'Sci-Fi',
    ffmpegVf: 'eq=contrast=1.16:saturation=1.32,colorbalance=rm=0.05:gm=-0.04:bm=0.10',
  },
  vintage_film: {
    label: '📽️ 35mm Heritage Film Look',
    badge: '35mm',
    ffmpegVf: 'eq=contrast=1.05:saturation=0.88:gamma=1.04,colorbalance=rs=0.04:gs=0.02:bs=-0.03',
  },
};

function buildTimedCaptionsFromScript(
  script: string,
  totalDurationSec: number
): {
  cues: Array<{ start: number; end: number; text: string }>;
  vtt: string;
} {
  const words = script
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (words.length === 0) {
    return { cues: [], vtt: 'WEBVTT\n\n' };
  }

  // Group into readable 5–7 word subtitle phrases for high retention on mobile & widescreen
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += 6) {
    chunks.push(words.slice(i, i + 6).join(' '));
  }

  const effectiveSpan = Math.max(4, Math.min(totalDurationSec - 0.4, words.length * 0.44));
  const stepSec = effectiveSpan / chunks.length;

  const fmtVttTime = (sec: number) => {
    const whole = Math.max(0, sec);
    const mm = Math.floor(whole / 60)
      .toString()
      .padStart(2, '0');
    const ss = Math.floor(whole % 60)
      .toString()
      .padStart(2, '0');
    const ms = Math.round((whole - Math.floor(whole)) * 1000)
      .toString()
      .padStart(3, '0');
    return `00:${mm}:${ss}.${ms}`;
  };

  const cues = chunks.map((text, idx) => {
    const start = Number((idx * stepSec).toFixed(2));
    const end = Number(Math.min(totalDurationSec, (idx + 1) * stepSec).toFixed(2));
    return { start, end, text };
  });

  const vttLines = ['WEBVTT', ''];
  cues.forEach((c, idx) => {
    vttLines.push(`${idx + 1}`);
    vttLines.push(`${fmtVttTime(c.start)} --> ${fmtVttTime(c.end)}`);
    vttLines.push(c.text);
    vttLines.push('');
  });

  return { cues, vtt: vttLines.join('\n') };
}

function extractAudioFromInteractionResponse(data: any): {
  base64: string;
  mimeType: string;
} | null {
  // Check `steps[].content[]` (Interactions v1beta format) and `outputs[]`
  if (Array.isArray(data?.steps)) {
    for (let i = data.steps.length - 1; i >= 0; i--) {
      const st = data.steps[i];
      if (st?.type === 'model_output' && Array.isArray(st.content)) {
        for (let j = st.content.length - 1; j >= 0; j--) {
          const c = st.content[j];
          if (c?.type === 'audio' && c?.data) {
            return {
              base64: String(c.data),
              mimeType: String(c.mime_type || 'audio/wav'),
            };
          }
        }
      }
    }
  }
  if (Array.isArray(data?.outputs)) {
    for (let i = data.outputs.length - 1; i >= 0; i--) {
      const o = data.outputs[i];
      if (o?.type === 'audio' && o?.data) {
        return {
          base64: String(o.data),
          mimeType: String(o.mime_type || 'audio/wav'),
        };
      }
    }
  }
  if (data?.output_audio?.data) {
    return {
      base64: String(data.output_audio.data),
      mimeType: String(data.output_audio.mime_type || 'audio/wav'),
    };
  }
  return null;
}

async function localizeScriptIfNeeded(
  text: string,
  langCode: string,
  apiKey: string
): Promise<string> {
  if (!langCode || langCode === 'en') return text;
  const langLabel =
    SUPPORTED_STUDIO_LANGUAGES.find((l) => l.code === langCode)?.label || langCode;
  try {
    const res = await fetch(`${GEMINI_API_BASE}/interactions`, {
      method: 'POST',
      signal: AbortSignal.timeout(12000),
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model: 'gemini-3.5-flash-lite',
        store: false,
        input:
          langCode === 'tw_en'
            ? `Adapt this short video narration into warm, natural West African / Ghanaian-Nigerian broadcast English (keeping roughly the same word count, Return ONLY the spoken narration text with no quotes):\n${text}`
            : `Translate this short video narration naturally into ${langLabel} for spoken voiceover (keep roughly the same speaking duration, Return ONLY the translated spoken text with no quotes):\n${text}`,
      }),
    });
    const d = await res.json().catch(() => ({}));
    const out =
      d?.output_text ||
      d?.outputs?.find((o: any) => o?.type === 'text')?.text ||
      d?.steps
        ?.filter((s: any) => s?.type === 'model_output')
        ?.flatMap((s: any) => s?.content || [])
        ?.find((c: any) => c?.type === 'text')?.text;
    if (typeof out === 'string' && out.trim().length > 3) {
      return out.trim();
    }
  } catch {}
  return text;
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    voices: STUDIO_VOICE_PRESETS,
    languages: SUPPORTED_STUDIO_LANGUAGES,
    musicStyles: STUDIO_MUSIC_STYLES,
    visualEffects: Object.entries(VISUAL_EFFECT_FILTERS).map(([id, spec]) => ({
      id,
      label: spec.label,
      badge: spec.badge,
    })),
  });
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '');
  const apiKey = process.env.GEMINI_API_KEY || '';

  // 1. AI CAPTION GENERATOR ONLY (0 Credits — instant timed word-by-word captions + .vtt)
  if (action === 'generate_captions') {
    const rawScript = String(body.script || '').trim().slice(0, 1800);
    const durationSec = Math.max(5, Math.min(180, Number(body.durationSec || 30)));
    const langCode = String(body.language || 'en');
    if (!rawScript) {
      return NextResponse.json({ ok: false, error: 'Enter a narration or caption script first.' }, { status: 400 });
    }
    const localized = apiKey ? await localizeScriptIfNeeded(rawScript, langCode, apiKey) : rawScript;
    const { cues, vtt } = buildTimedCaptionsFromScript(localized, durationSec);
    return NextResponse.json({
      ok: true,
      localizedScript: localized,
      captions: cues,
      vtt,
    });
  }

  // 2. AI VOICE STUDIO (Gemini 3.8 TTS + Multilingual Narration + Timed Subtitles)
  if (action === 'synthesize_voice') {
    const rawScript = String(body.script || '').trim().slice(0, 1400);
    if (rawScript.length < 3) {
      return NextResponse.json(
        { ok: false, error: 'Enter at least one sentence of narration for AI Voice Studio.' },
        { status: 400 }
      );
    }
    if (!apiKey) {
      return NextResponse.json(
        { ok: false, error: 'GEMINI_API_KEY is not configured on this server.' },
        { status: 503 }
      );
    }

    const presetId = String(body.voicePresetId || 'kore_storyteller');
    const preset =
      STUDIO_VOICE_PRESETS.find((v) => v.id === presetId) || STUDIO_VOICE_PRESETS[0];
    const langCode = String(body.language || 'en');
    const durationSec = Math.max(5, Math.min(180, Number(body.durationSec || 30)));

    try {
      const spokenScript = await localizeScriptIfNeeded(rawScript, langCode, apiKey);
      let audioHit: { base64: string; mimeType: string } | null = null;

      for (const ttsModel of ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts']) {
        const ttsRes = await fetch(`${GEMINI_API_BASE}/interactions`, {
          method: 'POST',
          signal: AbortSignal.timeout(30000),
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            model: ttsModel,
            store: false,
            input: [
              {
                type: 'user_input',
                content: [
                  {
                    type: 'text',
                    text: spokenScript,
                    annotations: [
                      {
                        type: 'speech_metadata',
                        style: preset.styleDirective,
                      },
                    ],
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [{ voice: preset.geminiVoice }],
            },
          }),
        });

        const ttsJson = await ttsRes.json().catch(() => ({}));
        if (ttsRes.ok) {
          audioHit = extractAudioFromInteractionResponse(ttsJson);
          if (audioHit) break;
        }
      }

      if (!audioHit) {
        metric('ai_postprod.voice_synthesized', 1, { outcome: 'error' });
        return NextResponse.json(
          { ok: false, error: 'Gemini 3.8 Voice Studio could not synthesize audio right now.' },
          { status: 502 }
        );
      }

      const buf = Buffer.from(audioHit.base64, 'base64');
      const ext = audioHit.mimeType.includes('mp3') ? 'mp3' : 'wav';
      let audioUrl = '';

      if (process.env.BLOB_READ_WRITE_TOKEN) {
        const uploaded = await put(
          `ai-voices/vl-voice-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.${ext}`,
          buf,
          { access: 'public', contentType: audioHit.mimeType || 'audio/wav' }
        );
        audioUrl = uploaded.url;
      } else {
        audioUrl = `data:${audioHit.mimeType || 'audio/wav'};base64,${audioHit.base64}`;
      }

      const { cues, vtt } = buildTimedCaptionsFromScript(spokenScript, durationSec);
      metric('ai_postprod.voice_synthesized', 1, {
        outcome: 'success',
        voice: preset.geminiVoice,
      });
      metric('ai_postprod.duration_ms', performance.now() - startedAt, {
        action: 'synthesize_voice',
      });

      return NextResponse.json({
        ok: true,
        audioUrl,
        voiceLabel: preset.label,
        language: langCode,
        spokenScript,
        captions: cues,
        vtt,
      });
    } catch (err: any) {
      metric('ai_postprod.voice_synthesized', 1, { outcome: 'error' });
      return NextResponse.json(
        { ok: false, error: err?.message || 'Voice synthesis failed.' },
        { status: 500 }
      );
    }
  }

  // 3. AI MUSIC VIDEO SOUNDTRACK GENERATOR (Lyria 3 Clip Preview / Lyria 3.5)
  if (action === 'generate_music') {
    if (!apiKey) {
      return NextResponse.json(
        { ok: false, error: 'GEMINI_API_KEY is not configured on this server.' },
        { status: 503 }
      );
    }
    const styleId = String(body.musicStyleId || 'afrobeats_sunset');
    const stylePreset =
      STUDIO_MUSIC_STYLES.find((m) => m.id === styleId) || STUDIO_MUSIC_STYLES[0];
    const customPrompt = String(body.customMusicPrompt || '').trim().slice(0, 600);
    const fullLength = Number(body.durationSec || 30) > 35;
    const targetModel = fullLength ? 'lyria-3.5' : 'lyria-3-clip-preview';
    const musicInput = customPrompt || stylePreset.lyriaPrompt;

    try {
      const musicRes = await fetch(`${GEMINI_API_BASE}/interactions`, {
        method: 'POST',
        signal: AbortSignal.timeout(52000),
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
          'Api-Revision': '2026-05-20',
        },
        body: JSON.stringify({
          model: targetModel,
          store: false,
          input: musicInput,
        }),
      });
      const musicJson = await musicRes.json().catch(() => ({}));
      const audioHit = musicRes.ok ? extractAudioFromInteractionResponse(musicJson) : null;
      if (!audioHit) {
        metric('ai_postprod.music_generated', 1, { outcome: 'error', model: targetModel });
        return NextResponse.json(
          {
            ok: false,
            error:
              musicJson?.error?.message ||
              'Lyria Music Studio could not generate an audio track right now.',
          },
          { status: musicRes.status || 502 }
        );
      }

      const buf = Buffer.from(audioHit.base64, 'base64');
      const ext = audioHit.mimeType.includes('wav') ? 'wav' : 'mp3';
      let musicUrl = '';
      if (process.env.BLOB_READ_WRITE_TOKEN) {
        const uploaded = await put(
          `ai-music/vl-music-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.${ext}`,
          buf,
          { access: 'public', contentType: audioHit.mimeType || 'audio/mpeg' }
        );
        musicUrl = uploaded.url;
      } else {
        musicUrl = `data:${audioHit.mimeType || 'audio/mpeg'};base64,${audioHit.base64}`;
      }

      metric('ai_postprod.music_generated', 1, { outcome: 'success', model: targetModel });
      metric('ai_postprod.duration_ms', performance.now() - startedAt, {
        action: 'generate_music',
      });

      return NextResponse.json({
        ok: true,
        musicUrl,
        model: targetModel,
        styleLabel: stylePreset.label,
        soundTrackId: stylePreset.soundTrackId,
      });
    } catch (err: any) {
      metric('ai_postprod.music_generated', 1, { outcome: 'error' });
      return NextResponse.json(
        { ok: false, error: err?.message || 'AI Music generation failed.' },
        { status: 500 }
      );
    }
  }

  // 4. AI EFFECTS & POST-PRODUCTION MASTERING (FFmpeg Color Grade + Narration/Music Mix + Optional Trim & Watermark)
  if (action === 'master_video') {
    const videoUrl = String(body.videoUrl || '').trim();
    if (!videoUrl.startsWith('http')) {
      return NextResponse.json(
        { ok: false, error: 'Provide a valid HTTP MP4 videoUrl to apply AI post-production.' },
        { status: 400 }
      );
    }
    if (!ffmpegStatic) {
      return NextResponse.json(
        { ok: false, error: 'FFmpeg binary unavailable on this host.' },
        { status: 503 }
      );
    }

    const effectId = String(body.visualEffect || 'none');
    const effectSpec = VISUAL_EFFECT_FILTERS[effectId] || VISUAL_EFFECT_FILTERS.none;
    const voiceoverUrl = String(body.voiceoverUrl || '').trim();
    const musicUrl = String(body.musicUrl || '').trim();
    const applyWatermark = Boolean(body.applyWatermark);
    const trimStart = Math.max(0, Number(body.trimStartSec || 0));
    const trimEnd = Number(body.trimEndSec || 0);

    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = verifySessionToken(token);
    const db = await readDbAsync();
    const hydrated = session ? ensureSessionAccount(db, session) : null;
    const creatorHandle = hydrated?.profile?.username || session?.username || 'vibeloop';

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vl-postprod-'));
    const inVid = path.join(tmpDir, 'in.mp4');
    const inVoice = path.join(tmpDir, 'voice.wav');
    const inMusic = path.join(tmpDir, 'music.mp3');
    const gradedVid = path.join(tmpDir, 'graded.mp4');
    const origin =
      req.headers.get('origin') ||
      `${req.headers.get('x-forwarded-proto') || 'https'}://${req.headers.get('x-forwarded-host') || req.headers.get('host') || 'noctis.social'}`;

    try {
      const vidResp = await fetch(videoUrl, { signal: AbortSignal.timeout(25000) });
      if (!vidResp.ok) throw new Error('Could not fetch source video MP4.');
      fs.writeFileSync(inVid, Buffer.from(await vidResp.arrayBuffer()));

      let hasVoice = false;
      if (voiceoverUrl.startsWith('http')) {
        const vr = await fetch(voiceoverUrl, { signal: AbortSignal.timeout(15000) });
        if (vr.ok) {
          fs.writeFileSync(inVoice, Buffer.from(await vr.arrayBuffer()));
          hasVoice = true;
        }
      }

      let hasMusic = false;
      if (musicUrl.startsWith('http')) {
        const mr = await fetch(musicUrl, { signal: AbortSignal.timeout(15000) });
        if (mr.ok) {
          fs.writeFileSync(inMusic, Buffer.from(await mr.arrayBuffer()));
          hasMusic = true;
        }
      }

      const args: string[] = ['-y'];
      if (trimStart > 0) {
        args.push('-ss', String(trimStart));
      }
      if (trimEnd > trimStart + 1) {
        args.push('-to', String(trimEnd));
      }
      args.push('-i', inVid);
      if (hasVoice) args.push('-i', inVoice);
      if (hasMusic) args.push('-i', inMusic);

      if (effectSpec.ffmpegVf) {
        args.push('-vf', effectSpec.ffmpegVf);
        args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '22');
      } else if (trimStart > 0 || trimEnd > trimStart + 1) {
        args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '22');
      } else {
        args.push('-c:v', 'copy');
      }

      if (hasVoice && hasMusic) {
        args.push(
          '-filter_complex',
          '[1:a]volume=1.15[vo];[2:a]volume=0.26[bg];[vo][bg]amix=inputs=2:duration=longest:dropout_transition=2[aout]',
          '-map',
          '0:v:0',
          '-map',
          '[aout]',
          '-c:a',
          'aac',
          '-shortest'
        );
      } else if (hasVoice) {
        args.push(
          '-filter_complex',
          '[1:a]volume=1.15[aout]',
          '-map',
          '0:v:0',
          '-map',
          '[aout]',
          '-c:a',
          'aac',
          '-shortest'
        );
      } else if (hasMusic) {
        args.push(
          '-filter_complex',
          '[1:a]volume=0.85[aout]',
          '-map',
          '0:v:0',
          '-map',
          '[aout]',
          '-c:a',
          'aac',
          '-shortest'
        );
      } else {
        args.push('-c:a', 'aac');
      }

      args.push('-movflags', '+faststart', gradedVid);
      await execFileAsync(ffmpegStatic, args, { timeout: 45000 });

      const outBuf = fs.readFileSync(gradedVid);
      if (!process.env.BLOB_READ_WRITE_TOKEN) {
        throw new Error('BLOB_READ_WRITE_TOKEN is required to save mastered MP4.');
      }
      const blob = await put(
        `ai-masters/vl-master-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.mp4`,
        outBuf,
        { access: 'public', contentType: 'video/mp4' }
      );

      let finalUrl = blob.url;
      if (applyWatermark) {
        try {
          const wm = await runFfmpegOfficialWatermark({
            origin,
            sourceUrl: blob.url,
            creatorUsername: creatorHandle,
            itemId: `master-${Date.now().toString(36)}`,
          });
          if (wm?.url) finalUrl = wm.url;
        } catch {}
      }

      metric('ai_postprod.video_mastered', 1, { outcome: 'success', effect: effectId });
      metric('ai_postprod.duration_ms', performance.now() - startedAt, {
        action: 'master_video',
      });

      return NextResponse.json({
        ok: true,
        masteredVideoUrl: finalUrl,
        cleanGradedUrl: blob.url,
        visualEffect: effectId,
        watermarked: finalUrl !== blob.url,
      });
    } catch (err: any) {
      metric('ai_postprod.video_mastered', 1, { outcome: 'error' });
      return NextResponse.json(
        { ok: false, error: err?.message || 'Post-production mastering failed.' },
        { status: 500 }
      );
    } finally {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {}
    }
  }

  return NextResponse.json({ ok: false, error: `Unsupported action: ${action}` }, { status: 400 });
}
