import { NextRequest, NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/server-db';

export async function GET() {
  return NextResponse.json({
    blobEnabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
  });
}

export async function POST(req: NextRequest) {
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
      onBeforeGenerateToken: async () => {
        const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
        const session = verifySessionToken(token);
        if (!session) {
          throw new Error('Please sign in first before uploading a video.');
        }

        return {
          allowedContentTypes: [
            'video/mp4',
            'video/webm',
            'video/quicktime',
            'image/jpeg',
            'image/png',
            'image/webp',
            'audio/webm',
            'audio/mp4',
            'audio/x-m4a',
            'audio/mpeg',
            'audio/mp3',
            'audio/ogg',
            'audio/wav',
            'audio/x-wav',
            'audio/aac',
            'audio/flac',
            'application/octet-stream',
          ],
          maximumSizeInBytes: 2 * 1024 * 1024 * 1024, // Up to 2 GB
          addRandomSuffix: true,
        };
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unable to authorize cloud video upload.' },
      { status: 400 }
    );
  }
}
