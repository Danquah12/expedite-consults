import { upload } from '@vercel/blob/client';

export interface UploadedMediaResult {
  videoUrl: string;
  mimeType: string;
  sizeBytes: number;
}

const MIME_BY_EXT: Record<string, string> = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  aac: 'audio/aac',
  flac: 'audio/flac',
};

const EXT_BY_MIME: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/aac': 'aac',
  'audio/flac': 'flac',
};

let cachedBlobEnabled: boolean | null = null;

async function isCloudBlobEnabled(): Promise<boolean> {
  if (cachedBlobEnabled !== null) return cachedBlobEnabled;
  try {
    const res = await fetch('/api/v1/videos/blob-token', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      cachedBlobEnabled = Boolean(data?.blobEnabled);
      return cachedBlobEnabled;
    }
  } catch {
    // Fallback to local upload routes
  }
  cachedBlobEnabled = false;
  return false;
}

function normalizeVideoMime(file: File | Blob, fallbackName = 'video.mp4'): {
  mimeType: string;
  ext: string;
  cleanFilename: string;
} {
  const rawName = (file as File).name || fallbackName;
  const rawExt = (rawName.split('.').pop() || '').toLowerCase();
  const rawMime = (file.type || '').split(';')[0].trim().toLowerCase();

  const mimeType = EXT_BY_MIME[rawMime]
    ? rawMime
    : MIME_BY_EXT[rawExt] || 'video/mp4';
  const ext = EXT_BY_MIME[mimeType] || 'mp4';

  const baseStem = rawName
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .slice(0, 64) || `vibeloop-${Date.now()}`;

  return {
    mimeType,
    ext,
    cleanFilename: `${baseStem}.${ext}`,
  };
}

async function safeParseJson(res: Response): Promise<any> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    if (res.status === 413) {
      return { error: 'Video file exceeded single-request limit; retrying via multipart stream.' };
    }
    return { error: text?.slice(0, 160) || `Upload failed (${res.status})` };
  }
}

/**
 * Universal Direct-to-Cloud / Chunked Local Video Uploader
 * - On Vercel (when Vercel Blob is linked): streams directly from browser to Vercel Blob CDN
 *   using multipart uploads for files > 4 MB (supports 13 MB, 100 MB, up to 2 GB with zero 4.5 MB limit!).
 * - On localhost (no cloud token): uses single-shot upload for <= 3.5 MB or 3 MB chunked stream-to-disk.
 */
export async function uploadMediaFile(
  file: File | Blob,
  options?: {
    filename?: string;
    onProgress?: (pct: number) => void;
  }
): Promise<UploadedMediaResult> {
  const { mimeType, cleanFilename } = normalizeVideoMime(file, options?.filename);
  const sizeBytes = file.size;

  const useBlob = await isCloudBlobEnabled();
  if (useBlob) {
    const normalizedBlob =
      file.type === mimeType ? file : new Blob([file], { type: mimeType });

    const folder = mimeType.startsWith('image/')
      ? 'covers'
      : mimeType.startsWith('audio/')
      ? 'voiceovers'
      : 'videos';
    const blob = await upload(`${folder}/${cleanFilename}`, normalizedBlob, {
      access: 'public',
      handleUploadUrl: '/api/v1/videos/blob-token',
      contentType: mimeType,
      multipart: sizeBytes > 4 * 1024 * 1024,
      onUploadProgress: (ev) => {
        if (options?.onProgress && Number.isFinite(ev.percentage)) {
          options.onProgress(Math.min(99, Math.max(1, Math.round(ev.percentage))));
        }
      },
    });

    options?.onProgress?.(100);
    return {
      videoUrl: blob.url,
      mimeType,
      sizeBytes,
    };
  }

  const CHUNK_BYTES = 3 * 1024 * 1024; // 3 MB chunks (< 4.5 MB gateway cap)
  if (sizeBytes <= 3.5 * 1024 * 1024) {
    const fd = new FormData();
    const uploadFileObj =
      file instanceof File && file.type === mimeType
        ? file
        : new File([file], cleanFilename, { type: mimeType });
    fd.append('file', uploadFileObj);
    const upRes = await fetch('/api/v1/videos/upload', { method: 'POST', body: fd });
    const upData = await safeParseJson(upRes);
    if (!upRes.ok) {
      throw new Error(upData?.error || 'Video upload failed.');
    }
    options?.onProgress?.(100);
    return {
      videoUrl: upData.videoUrl,
      mimeType: upData.mimeType || mimeType,
      sizeBytes: Number(upData.sizeBytes) || sizeBytes,
    };
  }

  // Large local file (> 3.5 MB): stream in 3 MB slices via /api/v1/videos/stream-chunk
  const initRes = await fetch(
    `/api/v1/videos/stream-chunk?phase=init&mime=${encodeURIComponent(mimeType)}`,
    { method: 'POST' }
  );
  const initData = await safeParseJson(initRes);
  if (!initRes.ok || !initData?.fileName) {
    throw new Error(initData?.error || 'Could not initialize large video upload.');
  }

  const streamFile = initData.fileName as string;
  let offset = 0;
  while (offset < sizeBytes) {
    const end = Math.min(offset + CHUNK_BYTES, sizeBytes);
    const slice = file.slice(offset, end, mimeType);
    const appRes = await fetch(
      `/api/v1/videos/stream-chunk?phase=append&file=${encodeURIComponent(streamFile)}`,
      { method: 'POST', body: slice }
    );
    if (!appRes.ok) {
      const appErr = await safeParseJson(appRes);
      throw new Error(appErr?.error || 'Interrupted while uploading video chunk.');
    }
    offset = end;
    options?.onProgress?.(Math.min(98, Math.round((offset / sizeBytes) * 98)));
  }

  const finRes = await fetch(
    `/api/v1/videos/stream-chunk?phase=finalize&file=${encodeURIComponent(
      streamFile
    )}&mime=${encodeURIComponent(mimeType)}`,
    { method: 'POST' }
  );
  const finData = await safeParseJson(finRes);
  if (!finRes.ok || !finData?.videoUrl) {
    throw new Error(finData?.error || 'Could not finalize uploaded video.');
  }

  options?.onProgress?.(100);
  return {
    videoUrl: finData.videoUrl,
    mimeType: finData.mimeType || mimeType,
    sizeBytes: Number(finData.sizeBytes) || sizeBytes,
  };
}
