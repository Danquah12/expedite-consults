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
const MODEL_ID = 'gemini-omni-1.2-flash';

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

function extractVideoUriFromInteraction(data: any): string | null {
  if (!data || typeof data !== 'object') return null;
  if (typeof data.output_video?.uri === 'string' && data.output_video.uri) {
    return data.output_video.uri;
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
      return item.uri;
    }
    if (typeof item.video?.uri === 'string' && item.video.uri) {
      return item.video.uri;
    }
    if (typeof item.file_data?.file_uri === 'string' && item.file_data.file_uri) {
      return item.file_data.file_uri;
    }
  }
  return null;
}

async function persistGeneratedVideo(interactionId: string, remoteUri: string, apiKey: string): Promise<string> {
  const cache = getPersistedVideoCache();
  const cached = cache.get(interactionId);
  if (cached) return cached;

  // Ensure `:download` suffix if it's a Files API resource URI
  let downloadUrl = remoteUri;
  if (downloadUrl.startsWith('files/')) {
    downloadUrl = `${GEMINI_API_BASE}/${downloadUrl}:download?alt=media`;
  } else if (downloadUrl.includes('/files/') && !downloadUrl.includes(':download') && !downloadUrl.includes('alt=media')) {
    downloadUrl = `${downloadUrl}:download?alt=media`;
  } else if (downloadUrl.includes(':download') && !downloadUrl.includes('alt=media')) {
    downloadUrl = downloadUrl.includes('?') ? `${downloadUrl}&alt=media` : `${downloadUrl}?alt=media`;
  }

  const dlRes = await fetch(downloadUrl, {
    headers: { 'x-goog-api-key': apiKey },
    redirect: 'follow',
  });
  if (!dlRes.ok) {
    throw new Error(`Failed to download generated video (${dlRes.status})`);
  }
  const arrBuf = await dlRes.arrayBuffer();
  const buffer = Buffer.from(arrBuf);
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
      model: MODEL_ID,
      supportedResolutions: ['720p', '1080p'],
      supportedAspectRatios: ['16:9', '9:16'],
      supportedDurations: [5, 8, 10],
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
      model: MODEL_ID,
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
      const remoteUri = extractVideoUriFromInteraction(data);
      if (!remoteUri) {
        return NextResponse.json({
          ok: false,
          id,
          status: 'failed',
          error: 'Generation completed without a playable video output. Try adjusting your prompt.',
        });
      }
      const videoUrl = await persistGeneratedVideo(id, remoteUri, apiKey);
      return NextResponse.json({
        ok: true,
        id,
        status: 'completed',
        videoUrl,
        model: MODEL_ID,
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
      model: MODEL_ID,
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
 * - Default / action: 'generate' -> starts async Gemini Omni 1.2 Flash video generation with sound.
 * - action: 'publish_to_feed' -> publishes a generated AI MP4 directly onto the live VibeLoop Feed!
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || 'generate');

  if (action === 'publish_to_feed') {
    const videoUrl = String(body.videoUrl || '').trim();
    const rawCaption = String(body.caption || body.prompt || 'AI Generated Video on VibeLoop').trim();
    const duration = Math.min(30, Math.max(3, Number(body.duration || 10)));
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

  // Start async Gemini Omni 1.2 Flash video generation
  const prompt = String(body.prompt || '').trim();
  if (!prompt || prompt.length < 3) {
    return NextResponse.json({ error: 'Please enter a descriptive prompt (at least 3 characters).' }, { status: 400 });
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured yet on the server.' },
      { status: 503 }
    );
  }

  const aspectRatio = body.aspectRatio === '9:16' ? '9:16' : '16:9';
  const resolution = body.resolution === '1080p' ? '1080p' : '720p';
  const durationNum = Math.min(15, Math.max(3, Math.round(Number(body.duration || 8))));
  const withSound = body.withSound !== false;

  const enrichedPrompt = withSound
    ? `${prompt}. Include rich, natural synchronized stereo sound effects and fitting cinematic studio audio. Photorealistic high-definition cinematography, smooth motion.`
    : `${prompt}. Photorealistic high-definition cinematography, smooth motion.`;

  try {
    const createRes = await fetch(`${GEMINI_API_BASE}/interactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model: MODEL_ID,
        background: true,
        input: [{ type: 'text', text: enrichedPrompt }],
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
      const remoteUri = extractVideoUriFromInteraction(data);
      if (remoteUri) {
        const videoUrl = await persistGeneratedVideo(id, remoteUri, apiKey);
        return NextResponse.json({ ok: true, id, status: 'completed', videoUrl, model: MODEL_ID });
      }
    }

    return NextResponse.json({
      ok: true,
      id,
      status,
      model: MODEL_ID,
      aspectRatio,
      resolution,
      duration: durationNum,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to launch Gemini AI video generation.' },
      { status: 500 }
    );
  }
}
