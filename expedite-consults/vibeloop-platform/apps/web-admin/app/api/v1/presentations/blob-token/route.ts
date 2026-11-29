import { NextRequest, NextResponse } from 'next/server';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { put } from '@vercel/blob';
import {
  randomUUID,
  SESSION_COOKIE_NAME,
  UPLOADS_DIR,
  verifySessionToken,
} from '@/lib/server-db';

export const dynamic = 'force-dynamic';

const EXT_TO_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ppt: 'application/vnd.ms-powerpoint',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  doc: 'application/msword',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xls: 'application/vnd.ms-excel',
  csv: 'text/csv',
  txt: 'text/plain',
  md: 'text/markdown',
  zip: 'application/zip',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  mp4: 'video/mp4',
};

const ALLOWED_BLOB_CONTENT_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
  'text/plain',
  'text/markdown',
  'application/zip',
  'application/x-zip-compressed',
  'image/png',
  'image/jpeg',
  'image/webp',
  'video/mp4',
  'application/octet-stream',
];

export async function GET() {
  return NextResponse.json({
    blobEnabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
  });
}

export async function POST(req: NextRequest) {
  const contentType = (req.headers.get('content-type') || '').toLowerCase();

  // Direct multipart upload path (used for rendered slide frames & local dev fallback)
  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    const file = formData.get('file');
    const roomId = String(formData.get('roomId') || 'hub').trim().slice(0, 64);
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = verifySessionToken(token);

    if (!session && !roomId) {
      return NextResponse.json(
        { error: 'Sign in or open an active studio room to upload presentation files.' },
        { status: 401 }
      );
    }

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No presentation file attached.' }, { status: 400 });
    }

    const rawName = file.name || 'slide.jpg';
    const ext = (rawName.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const resolvedMime = EXT_TO_MIME[ext] || file.type || 'application/octet-stream';

    if (file.size > 250 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Presentation file exceeds the 250 MB limit.' },
        { status: 413 }
      );
    }

    const safeStem =
      rawName
        .replace(/\.[^.]+$/, '')
        .replace(/[^a-zA-Z0-9._-]/g, '-')
        .slice(0, 48) || 'slide';
    const finalName = `${safeStem}-${randomUUID().slice(0, 8)}.${ext || 'bin'}`;

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`presentations/${roomId}/${finalName}`, file, {
        access: 'public',
        contentType: resolvedMime,
        addRandomSuffix: false,
      });
      return NextResponse.json({
        url: blob.url,
        fileName: rawName,
        mimeType: resolvedMime,
        sizeBytes: file.size,
      });
    }

    if (!existsSync(UPLOADS_DIR)) {
      mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    const destPath = join(UPLOADS_DIR, finalName);
    writeFileSync(destPath, Buffer.from(await file.arrayBuffer()));

    return NextResponse.json({
      url: `/api/v1/media/${finalName}`,
      fileName: rawName,
      mimeType: resolvedMime,
      sizeBytes: file.size,
    });
  }

  // Client-direct Vercel Blob multipart token handshake (up to 250 MB straight from browser to CDN)
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: 'Cloud Blob storage is not configured on this instance.' },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as HandleUploadBody;
    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
        const session = verifySessionToken(token);
        let hasRoomScope = false;
        if (clientPayload) {
          try {
            const parsed = JSON.parse(clientPayload);
            hasRoomScope = Boolean(parsed?.roomId && String(parsed.roomId).trim().length >= 2);
          } catch {}
        }
        if (!session && !hasRoomScope) {
          throw new Error('Sign in or join a live studio room to upload presentation materials.');
        }

        return {
          allowedContentTypes: ALLOWED_BLOB_CONTENT_TYPES,
          maximumSizeInBytes: 250 * 1024 * 1024, // Up to 250 MB Slide Decks & Course Materials
          addRandomSuffix: true,
        };
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unable to authorize presentation upload.' },
      { status: 400 }
    );
  }
}
