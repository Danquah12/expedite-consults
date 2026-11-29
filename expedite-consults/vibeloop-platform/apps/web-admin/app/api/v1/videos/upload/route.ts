import { NextRequest, NextResponse } from 'next/server';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BRAND_CONFIG } from '@vibeloop/shared';
import {
  randomUUID,
  SESSION_COOKIE_NAME,
  UPLOADS_DIR,
  verifySessionToken,
} from '@/lib/server-db';

const ALLOWED_TYPES: Record<string, string> = {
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

/**
 * Sprint 3 Direct Media Upload Endpoint (VID-01, VID-02)
 * Accepts real MP4 / MOV / WebM binary uploads up to 150 MB (from file picker or live webcam recorder).
 */
export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json(
      { error: 'Please sign in before uploading a video (AUTH-02).' },
      { status: 401 }
    );
  }

  const formData = await req.formData();
  const file = formData.get('file');
  if (!file || typeof file === 'string') {
    return NextResponse.json({ error: 'No video file attached (VID-01).' }, { status: 400 });
  }

  const baseMime = (file.type || 'video/mp4').split(';')[0].trim().toLowerCase();
  const ext = ALLOWED_TYPES[baseMime];
  if (!ext) {
    return NextResponse.json(
      { error: `Unsupported format (${file.type}). Upload MP4, MOV, or WebM.` },
      { status: 400 }
    );
  }

  const maxUploadBytes = Math.max(
    BRAND_CONFIG.mediaLimits.maxUploadSizeBytes,
    2 * 1024 * 1024 * 1024 // Up to 2 GB for Long-Form TV Broadcasts, Interviews & News Conferences
  );
  if (file.size > maxUploadBytes) {
    return NextResponse.json(
      { error: 'Video exceeds the 2 GB maximum broadcast upload size.' },
      { status: 413 }
    );
  }

  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const assetFilename = `${randomUUID()}.${ext}`;
  const destPath = join(UPLOADS_DIR, assetFilename);
  const buffer = Buffer.from(await file.arrayBuffer());
  writeFileSync(destPath, buffer);

  return NextResponse.json({
    assetFilename,
    videoUrl: `/api/v1/media/${assetFilename}`,
    mimeType: baseMime,
    sizeBytes: file.size,
  });
}
