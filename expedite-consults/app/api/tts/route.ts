import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const OPENAI_VALID_VOICES = new Set([
  'coral',
  'ash',
  'sage',
  'ballad',
  'verse',
  'marin',
  'cedar',
  'alloy',
  'echo',
  'fable',
  'onyx',
  'nova',
  'shimmer',
]);

const LEGACY_VOICES = new Set(['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer']);

const BROADCAST_INSTRUCTIONS =
  'Speak in a warm, calm, natural human broadcast journalist voice with conversational phrasing, subtle pauses at punctuation, and steady editorial pacing. Never sound robotic or overly dramatic.';

function pcm16ToWav(pcmBuffer: Buffer, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function cleanEnvKey(val: string | undefined): string {
  return (val || '').replace(/\\r|\\n/g, '').trim();
}

async function tryOpenAiTts(
  apiKey: string,
  text: string,
  requestedVoice: string,
  requestedModel: string,
  speed: number
): Promise<{ ok: true; audio: ArrayBuffer; contentType: string; provider: string; voice: string } | { ok: false; status: number; message: string }> {
  const isFemale = !['ash', 'onyx', 'echo', 'fable', 'cedar', 'verse'].includes(requestedVoice);
  const preferredVoice = OPENAI_VALID_VOICES.has(requestedVoice)
    ? requestedVoice
    : isFemale
      ? 'coral'
      : 'ash';
  const legacyVoice = LEGACY_VOICES.has(preferredVoice)
    ? preferredVoice
    : isFemale
      ? 'nova'
      : 'onyx';

  const attempts: Array<{ model: string; voice: string; withInstructions: boolean }> =
    requestedModel === 'tts-1' || requestedModel === 'tts-1-hd'
      ? [{ model: requestedModel, voice: legacyVoice, withInstructions: false }]
      : [
          { model: 'gpt-4o-mini-tts', voice: preferredVoice, withInstructions: true },
          { model: 'tts-1-hd', voice: legacyVoice, withInstructions: false },
        ];

  let lastStatus = 500;
  let lastMessage = 'OpenAI TTS request failed';

  for (const attempt of attempts) {
    try {
      const payload: Record<string, unknown> = {
        model: attempt.model,
        input: text,
        voice: attempt.voice,
        response_format: 'mp3',
        speed,
      };
      if (attempt.withInstructions) {
        payload.instructions = BROADCAST_INSTRUCTIONS;
      }

      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
      });

      if (res.ok) {
        return {
          ok: true,
          audio: await res.arrayBuffer(),
          contentType: 'audio/mpeg',
          provider: attempt.model,
          voice: attempt.voice,
        };
      }

      const errBody = await res.json().catch(() => ({}));
      lastStatus = res.status;
      lastMessage =
        (errBody as { error?: { message?: string } })?.error?.message ||
        `OpenAI TTS HTTP ${res.status}`;

      // Don't retry auth errors on the same key
      if (res.status === 401 || res.status === 403) break;
    } catch (e: any) {
      lastStatus = 502;
      lastMessage = e?.message || 'OpenAI TTS network error';
    }
  }

  return { ok: false, status: lastStatus, message: lastMessage };
}

async function tryGeminiTts(
  apiKey: string,
  text: string,
  gender: 'female' | 'male'
): Promise<{ ok: true; audio: Buffer; contentType: string; provider: string; voice: string } | { ok: false; status: number; message: string }> {
  const voiceName = gender === 'male' ? 'Charon' : 'Kore';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Read the following news brief aloud in a warm, calm, natural human broadcast journalist voice:\n\n${text}`,
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      }),
      signal: AbortSignal.timeout(18000),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      return {
        ok: false,
        status: res.status,
        message:
          (errBody as { error?: { message?: string } })?.error?.message ||
          `Gemini TTS HTTP ${res.status}`,
      };
    }

    const data = await res.json();
    const inline = data?.candidates?.[0]?.content?.parts?.find(
      (p: any) => p?.inlineData?.data
    )?.inlineData;

    if (!inline?.data) {
      return { ok: false, status: 502, message: 'Gemini TTS returned no audio payload' };
    }

    const rawBuf = Buffer.from(inline.data, 'base64');
    const mime = String(inline.mimeType || '').toLowerCase();
    const wavBuf = mime.includes('wav') ? rawBuf : pcm16ToWav(rawBuf, 24000, 1, 16);

    return {
      ok: true,
      audio: wavBuf,
      contentType: 'audio/wav',
      provider: 'gemini-2.5-flash-preview-tts',
      voice: voiceName,
    };
  } catch (e: any) {
    return { ok: false, status: 502, message: e?.message || 'Gemini TTS network error' };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      text,
      voice = 'coral',
      speed = 1.0,
      model = 'gpt-4o-mini-tts',
      gender,
    } = body || {};

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json(
        { error: 'Text prompt is required for speech synthesis' },
        { status: 400 }
      );
    }

    const cleanText = text.trim().slice(0, 3500);
    const clampedSpeed = Math.max(0.5, Math.min(2.0, Number(speed) || 1.0));
    const resolvedGender: 'female' | 'male' =
      gender === 'male' || ['ash', 'onyx', 'echo', 'fable', 'cedar', 'verse'].includes(String(voice))
        ? 'male'
        : 'female';

    const openAiKey = cleanEnvKey(process.env.OPENAI_API_KEY);
    const geminiKey = cleanEnvKey(process.env.GEMINI_API_KEY);

    let lastError = 'No studio TTS provider is configured.';
    let lastStatus = 503;

    // 1. Primary: OpenAI gpt-4o-mini-tts (auto-fallback to tts-1-hd)
    if (openAiKey) {
      const oaiResult = await tryOpenAiTts(openAiKey, cleanText, String(voice), String(model), clampedSpeed);
      if (oaiResult.ok) {
        return new NextResponse(oaiResult.audio, {
          status: 200,
          headers: {
            'Content-Type': oaiResult.contentType,
            'Content-Length': oaiResult.audio.byteLength.toString(),
            'X-TTS-Provider': oaiResult.provider,
            'X-TTS-Voice': oaiResult.voice,
            'Cache-Control': 'public, max-age=86400',
          },
        });
      }
      lastError = oaiResult.message;
      lastStatus = oaiResult.status;
    }

    // 2. Secondary: Google Gemini natural studio TTS
    if (geminiKey) {
      const gemResult = await tryGeminiTts(geminiKey, cleanText, resolvedGender);
      if (gemResult.ok) {
        return new NextResponse(new Uint8Array(gemResult.audio), {
          status: 200,
          headers: {
            'Content-Type': gemResult.contentType,
            'Content-Length': gemResult.audio.byteLength.toString(),
            'X-TTS-Provider': gemResult.provider,
            'X-TTS-Voice': gemResult.voice,
            'Cache-Control': 'public, max-age=86400',
          },
        });
      }
      lastError = gemResult.message;
      lastStatus = gemResult.status;
    }

    return NextResponse.json(
      {
        error: lastError,
        code: lastStatus === 401 || lastStatus === 403 ? 'tts_auth_required' : 'tts_unavailable',
      },
      { status: lastStatus === 401 || lastStatus === 403 ? 401 : 503 }
    );
  } catch (error) {
    console.error('TTS handler error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error in TTS engine' },
      { status: 500 }
    );
  }
}
