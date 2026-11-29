import { NextRequest, NextResponse } from 'next/server';
import { closeSync, existsSync, openSync, readSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { UPLOADS_DIR } from '@/lib/server-db';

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
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ppt: 'application/vnd.ms-powerpoint',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  doc: 'application/msword',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xls: 'application/vnd.ms-excel',
  csv: 'text/csv',
  txt: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8',
  zip: 'application/zip',
};

/**
 * Adaptive Byte-Range Video Streaming Route (VID-03)
 * Reads only the requested byte slice via file descriptor so 90 MB+ and multi-hour
 * TV broadcasts stream & pause/resume instantaneously without event-loop stalls.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const safeName = basename(filename);
  const filePath = join(UPLOADS_DIR, safeName);

  if (!existsSync(filePath)) {
    return NextResponse.json({ error: 'Media asset not found' }, { status: 404 });
  }

  const stat = statSync(filePath);
  const fileSize = stat.size;
  if (fileSize === 0) {
    return new NextResponse(new Uint8Array(0), {
      status: 200,
      headers: { 'Content-Length': '0', 'Content-Type': 'video/mp4' },
    });
  }

  const ext = safeName.split('.').pop()?.toLowerCase() || 'mp4';
  const contentType = MIME_BY_EXT[ext] || 'video/mp4';
  const forceDownload = req.nextUrl.searchParams.get('download') === '1';
  const dlName = (req.nextUrl.searchParams.get('name') || safeName).replace(/[^a-zA-Z0-9._@-]/g, '_');
  const dispositionHeaders: Record<string, string> = forceDownload
    ? { 'Content-Disposition': `attachment; filename="${dlName}"` }
    : {};

  const range = req.headers.get('range');

  if (range && !forceDownload) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (match) {
      const start = parseInt(match[1], 10);
      const requestedEnd = match[2] ? parseInt(match[2], 10) : fileSize - 1;
      const end = Math.min(requestedEnd, fileSize - 1);

      if (start >= fileSize || start > end) {
        return new NextResponse(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${fileSize}` },
        });
      }

      const chunkLen = end - start + 1;
      const buf = Buffer.allocUnsafe(chunkLen);
      const fd = openSync(filePath, 'r');
      try {
        readSync(fd, buf, 0, chunkLen, start);
      } finally {
        closeSync(fd);
      }

      return new NextResponse(buf, {
        status: 206,
        headers: {
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(chunkLen),
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
          ...dispositionHeaders,
        },
      });
    }
  }

  const fullBuf = Buffer.allocUnsafe(fileSize);
  const fd = openSync(filePath, 'r');
  try {
    readSync(fd, fullBuf, 0, fileSize, 0);
  } finally {
    closeSync(fd);
  }

  return new NextResponse(fullBuf, {
    status: 200,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Length': String(fileSize),
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      ...dispositionHeaders,
    },
  });
}
