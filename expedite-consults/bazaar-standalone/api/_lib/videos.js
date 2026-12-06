// Serverless Gemini Omni 1.2 Flash 15s product ad video generator + catalog video store for Bazaar.
const fs = require('fs');
const path = require('path');
const { neon } = require('@neondatabase/serverless');

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const MODEL_ID = 'gemini-omni-1.2-flash';

globalThis._bzrVideoMem = globalThis._bzrVideoMem || new Map();
globalThis._bzrVideoJobMeta = globalThis._bzrVideoJobMeta || new Map();
globalThis._bzrVideoUrlCache = globalThis._bzrVideoUrlCache || new Map();

function _getGeminiKey() {
  return String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
}

function isGeminiVideoConfigured() {
  return Boolean(_getGeminiKey());
}

function isBlobConfigured() {
  return Boolean(String(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID || '').trim());
}

function _getDbUrl() {
  return String(process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function _getSql() {
  if (!globalThis._bzrNeonSql) {
    const url = _getDbUrl();
    if (!url) return null;
    globalThis._bzrNeonSql = neon(url);
  }
  return globalThis._bzrNeonSql;
}

async function ensureVideoTable() {
  const sql = _getSql();
  if (!sql) return null;
  if (globalThis._bzrVideoSchemaReady) return sql;
  await sql`
    CREATE TABLE IF NOT EXISTS bzr_product_videos (
      product_id TEXT PRIMARY KEY,
      product_name TEXT NOT NULL DEFAULT '',
      video_url TEXT NOT NULL,
      cover_url TEXT NOT NULL DEFAULT '',
      duration INTEGER NOT NULL DEFAULT 15,
      aspect_ratio TEXT NOT NULL DEFAULT '16:9',
      resolution TEXT NOT NULL DEFAULT '720p',
      model TEXT NOT NULL DEFAULT 'gemini-omni-1.2-flash',
      prompt TEXT NOT NULL DEFAULT '',
      interaction_id TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'gemini',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  globalThis._bzrVideoSchemaReady = true;
  return sql;
}

function getStaticVideoMap() {
  if (globalThis._bzrStaticVideoMap) return globalThis._bzrStaticVideoMap;
  try {
    const p = path.join(__dirname, '..', '..', 'catalog-videos.json');
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        globalThis._bzrStaticVideoMap = parsed;
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[BAZAAR STATIC VIDEO MAP WARN]', err.message);
  }
  globalThis._bzrStaticVideoMap = {};
  return globalThis._bzrStaticVideoMap;
}

function _mapVideoRow(r) {
  return {
    productId: r.product_id,
    title: r.product_name || '',
    videoUrl: r.video_url,
    coverUrl: r.cover_url || '',
    duration: Number(r.duration || 15),
    aspectRatio: r.aspect_ratio || '16:9',
    resolution: r.resolution || '720p',
    model: r.model || MODEL_ID,
    prompt: r.prompt || '',
    interactionId: r.interaction_id || '',
    source: r.source || 'gemini',
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null
  };
}

async function listGeneratedVideos() {
  const out = {};
  for (const [k, v] of globalThis._bzrVideoMem.entries()) {
    out[k] = v;
  }
  try {
    const sql = await ensureVideoTable();
    if (sql) {
      const rows = await sql`
        SELECT product_id, product_name, video_url, cover_url, duration, aspect_ratio, resolution, model, prompt, interaction_id, source, created_at
        FROM bzr_product_videos
        ORDER BY created_at DESC
        LIMIT 500
      `;
      for (const r of rows) {
        out[r.product_id] = _mapVideoRow(r);
      }
    }
  } catch (err) {
    console.warn('[BAZAAR LIST VIDEOS WARN]', err.message);
  }
  return out;
}

async function getMergedVideoMap() {
  const staticMap = getStaticVideoMap();
  const genMap = await listGeneratedVideos();
  return { staticMap, genMap, merged: { ...staticMap, ...genMap } };
}

async function getProductVideo(productId) {
  const pid = String(productId || '').trim();
  if (!pid) return null;
  if (globalThis._bzrVideoMem.has(pid)) return globalThis._bzrVideoMem.get(pid);
  try {
    const sql = await ensureVideoTable();
    if (sql) {
      const rows = await sql`
        SELECT product_id, product_name, video_url, cover_url, duration, aspect_ratio, resolution, model, prompt, interaction_id, source, created_at
        FROM bzr_product_videos
        WHERE product_id = ${pid}
        LIMIT 1
      `;
      if (rows.length > 0) {
        const mapped = _mapVideoRow(rows[0]);
        globalThis._bzrVideoMem.set(pid, mapped);
        return mapped;
      }
    }
  } catch (_) {}
  const staticMap = getStaticVideoMap();
  return staticMap[pid] || null;
}

async function saveProductVideo(rec) {
  const pid = String(rec && rec.productId || '').trim().slice(0, 140);
  const videoUrl = String(rec && rec.videoUrl || '').trim();
  if (!pid || !videoUrl) return null;
  const normalized = {
    productId: pid,
    title: String(rec.productName || rec.title || 'Bazaar Product Ad').trim().slice(0, 180),
    videoUrl,
    coverUrl: String(rec.coverUrl || '').trim().slice(0, 600),
    duration: Math.min(30, Math.max(3, Math.round(Number(rec.duration) || 15))),
    aspectRatio: rec.aspectRatio === '9:16' ? '9:16' : '16:9',
    resolution: rec.resolution === '1080p' ? '1080p' : '720p',
    model: String(rec.model || MODEL_ID),
    prompt: String(rec.prompt || '').trim().slice(0, 1000),
    interactionId: String(rec.interactionId || '').trim().slice(0, 140),
    source: String(rec.source || 'gemini'),
    createdAt: new Date().toISOString()
  };

  globalThis._bzrVideoMem.set(pid, normalized);
  // Skip storing huge inline data URIs in Postgres if Vercel Blob wasn't configured
  if (!videoUrl.startsWith('data:')) {
    try {
      const sql = await ensureVideoTable();
      if (sql) {
        await sql`
          INSERT INTO bzr_product_videos (
            product_id, product_name, video_url, cover_url, duration, aspect_ratio, resolution, model, prompt, interaction_id, source, created_at
          ) VALUES (
            ${normalized.productId}, ${normalized.title}, ${normalized.videoUrl}, ${normalized.coverUrl},
            ${normalized.duration}, ${normalized.aspectRatio}, ${normalized.resolution}, ${normalized.model},
            ${normalized.prompt}, ${normalized.interactionId}, ${normalized.source}, ${normalized.createdAt}
          )
          ON CONFLICT (product_id) DO UPDATE SET
            product_name = EXCLUDED.product_name,
            video_url = EXCLUDED.video_url,
            cover_url = EXCLUDED.cover_url,
            duration = EXCLUDED.duration,
            aspect_ratio = EXCLUDED.aspect_ratio,
            resolution = EXCLUDED.resolution,
            model = EXCLUDED.model,
            prompt = EXCLUDED.prompt,
            interaction_id = EXCLUDED.interaction_id,
            source = EXCLUDED.source,
            created_at = EXCLUDED.created_at
        `;
      }
    } catch (err) {
      console.warn('[BAZAAR SAVE VIDEO WARN]', err.message);
    }
  }
  return normalized;
}

function _extractVideoUri(data) {
  if (!data || typeof data !== 'object') return null;
  if (typeof data.output_video?.uri === 'string' && data.output_video.uri) return data.output_video.uri;
  const candidates = [];
  if (Array.isArray(data.outputs)) candidates.push(...data.outputs);
  if (Array.isArray(data.steps)) {
    for (const s of data.steps) {
      if (Array.isArray(s?.content)) candidates.push(...s.content);
      if (Array.isArray(s?.outputs)) candidates.push(...s.outputs);
    }
  }
  for (const item of candidates) {
    if (!item || typeof item !== 'object') continue;
    if (item.type === 'video' && typeof item.uri === 'string' && item.uri) return item.uri;
    if (typeof item.video?.uri === 'string' && item.video.uri) return item.video.uri;
    if (typeof item.file_data?.file_uri === 'string' && item.file_data.file_uri) return item.file_data.file_uri;
  }
  return null;
}

async function _persistGeneratedVideo(interactionId, remoteUri, apiKey, productId) {
  if (globalThis._bzrVideoUrlCache.has(interactionId)) {
    return globalThis._bzrVideoUrlCache.get(interactionId);
  }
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
    redirect: 'follow'
  });
  if (!dlRes.ok) {
    throw new Error(`Failed to download generated video (${dlRes.status})`);
  }
  const buffer = Buffer.from(await dlRes.arrayBuffer());
  const safeSlug = String(productId || 'item').replace(/[^a-z0-9_-]+/gi, '_').slice(0, 48);
  const filename = `bzr-${safeSlug}-${Date.now().toString(36)}.mp4`;

  if (isBlobConfigured()) {
    const { put } = require('@vercel/blob');
    const blob = await put(`bazaar-ads/${filename}`, buffer, {
      access: 'public',
      contentType: 'video/mp4',
      addRandomSuffix: false
    });
    globalThis._bzrVideoUrlCache.set(interactionId, blob.url);
    return blob.url;
  }

  // Inline playback fallback if BLOB_READ_WRITE_TOKEN is not configured yet
  const dataUri = `data:video/mp4;base64,${buffer.toString('base64')}`;
  globalThis._bzrVideoUrlCache.set(interactionId, dataUri);
  return dataUri;
}

async function _fetchReferenceImagePart(imageUrl) {
  if (!imageUrl || !/^https:\/\//i.test(imageUrl)) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(imageUrl, { signal: controller.signal, redirect: 'follow' });
    clearTimeout(timer);
    if (!res.ok) return null;
    const rawCt = String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const mimeType = ['image/jpeg', 'image/png', 'image/webp'].includes(rawCt) ? rawCt : 'image/jpeg';
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length || buf.length > 4 * 1024 * 1024) return null;
    return { type: 'image', data: buf.toString('base64'), mime_type: mimeType };
  } catch (_) {
    return null;
  }
}

function buildProductAdPrompt({ productName, price, category, withSound = true, duration = 15, customPrompt = '' }) {
  const cleanCustom = String(customPrompt || '').trim();
  const baseScene = cleanCustom || (
    `Sleek ${duration}-second Bazaar marketplace commercial showcasing "${productName || 'featured product'}"` +
    `${category ? ` from the Bazaar ${category} collection` : ''}` +
    `${price ? ` (${price})` : ''}. Clean architectural studio tabletop with warm editorial key lighting, smooth macro product orbit, slow cinematic push-in highlighting craft, texture, and everyday utility.`
  );
  return withSound
    ? `${baseScene} Include synchronized upbeat boutique commercial background music and subtle crisp studio Foley sound effects. Photorealistic 4K-style product cinematography, smooth motion.`
    : `${baseScene} Photorealistic commercial product cinematography, smooth motion.`;
}

async function startGeminiProductVideo({
  productId,
  productName,
  price = '',
  category = '',
  imageUrl = '',
  duration = 15,
  aspectRatio = '16:9',
  resolution = '720p',
  withSound = true,
  customPrompt = ''
}) {
  const apiKey = _getGeminiKey();
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured.');
    err.statusCode = 503;
    throw err;
  }
  const durationNum = Math.min(15, Math.max(3, Math.round(Number(duration) || 15)));
  const safeRatio = aspectRatio === '9:16' ? '9:16' : '16:9';
  const safeRes = resolution === '1080p' ? '1080p' : '720p';
  const enrichedPrompt = buildProductAdPrompt({ productName, price, category, withSound, duration: durationNum, customPrompt });

  const inputParts = [];
  const imgPart = await _fetchReferenceImagePart(imageUrl);
  if (imgPart) {
    inputParts.push(imgPart);
  }
  inputParts.push({ type: 'text', text: enrichedPrompt });

  const createRes = await fetch(`${GEMINI_API_BASE}/interactions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    body: JSON.stringify({
      model: MODEL_ID,
      background: true,
      input: inputParts,
      response_format: {
        type: 'video',
        delivery: 'uri',
        aspect_ratio: safeRatio,
        resolution: safeRes,
        duration: `${durationNum}s`
      }
    })
  });

  const data = await createRes.json().catch(() => ({}));
  if (!createRes.ok) {
    const err = new Error(data?.error?.message || `Gemini video request failed (${createRes.status})`);
    err.statusCode = createRes.status;
    throw err;
  }

  const id = String(data.id || '');
  const status = String(data.status || 'queued').toLowerCase();
  const jobMeta = {
    productId: String(productId || '').trim(),
    productName: String(productName || 'Bazaar Item').trim(),
    coverUrl: String(imageUrl || '').trim(),
    duration: durationNum,
    aspectRatio: safeRatio,
    resolution: safeRes,
    prompt: enrichedPrompt
  };
  if (id) globalThis._bzrVideoJobMeta.set(id, jobMeta);

  if (status === 'completed') {
    const remoteUri = _extractVideoUri(data);
    if (remoteUri) {
      const videoUrl = await _persistGeneratedVideo(id, remoteUri, apiKey, jobMeta.productId);
      const saved = await saveProductVideo({ ...jobMeta, videoUrl, interactionId: id, source: 'gemini' });
      return { ok: true, id, status: 'completed', videoUrl, video: saved, model: MODEL_ID, duration: durationNum, aspectRatio: safeRatio, resolution: safeRes };
    }
  }

  return {
    ok: true,
    id,
    status,
    model: MODEL_ID,
    duration: durationNum,
    aspectRatio: safeRatio,
    resolution: safeRes
  };
}

async function pollGeminiProductVideo({
  interactionId,
  productId = '',
  productName = '',
  duration = 15,
  aspectRatio = '16:9',
  resolution = '720p',
  coverUrl = '',
  prompt = ''
}) {
  const id = String(interactionId || '').trim();
  const apiKey = _getGeminiKey();
  if (!id) {
    const err = new Error('Missing interaction id.');
    err.statusCode = 400;
    throw err;
  }
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured.');
    err.statusCode = 503;
    throw err;
  }

  const cachedUrl = globalThis._bzrVideoUrlCache.get(id);
  const meta = globalThis._bzrVideoJobMeta.get(id) || {};
  const resolvedMeta = {
    productId: String(productId || meta.productId || '').trim(),
    productName: String(productName || meta.productName || 'Bazaar Product Ad').trim(),
    coverUrl: String(coverUrl || meta.coverUrl || '').trim(),
    duration: Math.min(15, Math.max(3, Math.round(Number(duration || meta.duration || 15)))),
    aspectRatio: (aspectRatio || meta.aspectRatio) === '9:16' ? '9:16' : '16:9',
    resolution: (resolution || meta.resolution) === '1080p' ? '1080p' : '720p',
    prompt: String(prompt || meta.prompt || '').trim()
  };

  if (cachedUrl) {
    const saved = await saveProductVideo({ ...resolvedMeta, videoUrl: cachedUrl, interactionId: id, source: 'gemini' });
    return { ok: true, id, status: 'completed', videoUrl: cachedUrl, video: saved, model: MODEL_ID };
  }

  const pollRes = await fetch(`${GEMINI_API_BASE}/interactions/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: { 'x-goog-api-key': apiKey },
    cache: 'no-store'
  });
  const data = await pollRes.json().catch(() => ({}));
  if (!pollRes.ok) {
    const err = new Error(data?.error?.message || `Gemini status check failed (${pollRes.status})`);
    err.statusCode = pollRes.status;
    throw err;
  }

  const status = String(data.status || 'in_progress').toLowerCase();
  if (status === 'completed') {
    const remoteUri = _extractVideoUri(data);
    if (!remoteUri) {
      return { ok: false, id, status: 'failed', error: 'Generation completed without a playable video output.' };
    }
    const videoUrl = await _persistGeneratedVideo(id, remoteUri, apiKey, resolvedMeta.productId);
    const saved = await saveProductVideo({ ...resolvedMeta, videoUrl, interactionId: id, source: 'gemini' });
    return {
      ok: true,
      id,
      status: 'completed',
      videoUrl,
      video: saved,
      duration: resolvedMeta.duration,
      productId: resolvedMeta.productId,
      model: MODEL_ID
    };
  }

  if (status === 'failed' || status === 'cancelled' || status === 'incomplete') {
    return {
      ok: false,
      id,
      status,
      error: data?.error?.message || `Video generation ended with status: ${status}`
    };
  }

  return { ok: true, id, status, model: MODEL_ID };
}

module.exports = {
  MODEL_ID,
  isGeminiVideoConfigured,
  isBlobConfigured,
  getStaticVideoMap,
  listGeneratedVideos,
  getMergedVideoMap,
  getProductVideo,
  saveProductVideo,
  startGeminiProductVideo,
  pollGeminiProductVideo
};
