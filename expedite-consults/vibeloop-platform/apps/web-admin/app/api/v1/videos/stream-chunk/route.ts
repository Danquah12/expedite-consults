import { NextRequest, NextResponse } from 'next/server';
import { appendFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  randomUUID,
  SESSION_COOKIE_NAME,
  UPLOADS_DIR,
  verifySessionToken,
} from '@/lib/server-db';

/**
 * Multi-Hour TV Broadcast & News Conference Chunked Stream-to-Disk Endpoint
 * Appends live MediaRecorder chunks every few seconds directly to disk so
 * 1-hour to 4-hour+ broadcasts use near-zero browser RAM.
 */
export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const phase = req.nextUrl.searchParams.get('phase') || 'append';

  if (phase === 'init') {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      // On Vercel with Blob storage linked, keep chunks in client Blob and upload directly to Vercel Blob CDN on stop
      return NextResponse.json({
        cloudBlobDirect: true,
        fileName: null,
      });
    }
    const queryMime = req.nextUrl.searchParams.get('mime') || '';
    const body = await req.json().catch(() => ({}));
    const rawMime = String(queryMime || body.mimeType || 'video/mp4').toLowerCase();
    const ext =
      rawMime === 'audio/mpeg' || rawMime === 'audio/mp3'
        ? 'mp3'
        : rawMime === 'audio/mp4' || rawMime === 'audio/x-m4a'
        ? 'm4a'
        : rawMime === 'audio/wav' || rawMime === 'audio/x-wav'
        ? 'wav'
        : rawMime === 'audio/ogg'
        ? 'ogg'
        : rawMime === 'audio/aac'
        ? 'aac'
        : rawMime === 'audio/flac'
        ? 'flac'
        : rawMime === 'audio/webm'
        ? 'webm'
        : rawMime.includes('mp4')
        ? 'mp4'
        : rawMime.includes('quicktime')
        ? 'mov'
        : 'webm';
    const mimeByExt: Record<string, string> = {
      mp3: 'audio/mpeg',
      m4a: 'audio/mp4',
      wav: 'audio/wav',
      ogg: 'audio/ogg',
      aac: 'audio/aac',
      flac: 'audio/flac',
      mp4: 'video/mp4',
      mov: 'video/quicktime',
      webm: rawMime.startsWith('audio/') ? 'audio/webm' : 'video/webm',
    };
    const streamFile = `broadcast-${randomUUID()}.${ext}`;
    const destPath = join(UPLOADS_DIR, streamFile);
    writeFileSync(destPath, Buffer.alloc(0));
    return NextResponse.json({
      fileName: streamFile,
      streamFile,
      videoUrl: `/api/v1/media/${streamFile}`,
      mimeType: mimeByExt[ext] || 'video/webm',
    });
  }

  const streamFile = String(req.nextUrl.searchParams.get('file') || '').replace(/[^a-zA-Z0-9._-]/g, '');
  if (
    !streamFile ||
    !/\.(mp4|webm|mov|mp3|m4a|wav|ogg|aac|flac)$/i.test(streamFile)
  ) {
    return NextResponse.json({ error: 'Invalid stream filename.' }, { status: 400 });
  }

  const destPath = join(UPLOADS_DIR, streamFile);
  if (!existsSync(destPath)) {
    return NextResponse.json({ error: 'Broadcast stream not initialized.' }, { status: 404 });
  }

  if (phase === 'finalize') {
    const stats = statSync(destPath);
    const finalizeMime = String(req.nextUrl.searchParams.get('mime') || '').toLowerCase();
    const ext = (streamFile.split('.').pop() || 'webm').toLowerCase();
    const mimeByExt: Record<string, string> = {
      mp3: 'audio/mpeg',
      m4a: 'audio/mp4',
      wav: 'audio/wav',
      ogg: 'audio/ogg',
      aac: 'audio/aac',
      flac: 'audio/flac',
      mp4: 'video/mp4',
      mov: 'video/quicktime',
      webm: finalizeMime.startsWith('audio/') ? 'audio/webm' : 'video/webm',
    };
    return NextResponse.json({
      finalized: true,
      fileName: streamFile,
      videoUrl: `/api/v1/media/${streamFile}`,
      mimeType: mimeByExt[ext] || 'video/webm',
      sizeBytes: stats.size,
    });
  }

  const chunkBuf = Buffer.from(await req.arrayBuffer());
  if (chunkBuf.length > 0) {
    appendFileSync(destPath, chunkBuf);
  }
  const stats = statSync(destPath);
  return NextResponse.json({ appendedBytes: chunkBuf.length, totalBytes: stats.size });
}
