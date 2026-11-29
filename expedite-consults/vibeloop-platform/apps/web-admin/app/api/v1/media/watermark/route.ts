import { NextRequest, NextResponse } from 'next/server';
import { ensureServerWatermarkedMp4 } from '@/lib/server-video-watermark';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function getOriginFromReq(req: NextRequest): string {
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'noctis.social';
  const proto = req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const videoId = sp.get('videoId') || undefined;
    const podcastId = sp.get('podcastId') || undefined;
    const download = sp.get('download') === '1';
    const origin = getOriginFromReq(req);

    const out = await ensureServerWatermarkedMp4({ origin, videoId, podcastId });
    const targetUrl = out.shareMp4Url.startsWith('http')
      ? out.shareMp4Url
      : `${origin}${out.shareMp4Url}`;

    if (download) {
      const dlUrl = targetUrl.includes('.public.blob.vercel-storage.com/')
        ? `${targetUrl}${targetUrl.includes('?') ? '&' : '?'}download=1`
        : `${targetUrl}${targetUrl.includes('?') ? '&' : '?'}download=1&name=${encodeURIComponent(out.dlFileName)}`;
      return NextResponse.redirect(dlUrl, 302);
    }

    return NextResponse.json({ ok: true, ...out });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unable to watermark video.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const videoId = body?.videoId ? String(body.videoId).trim() : undefined;
    const podcastId = body?.podcastId ? String(body.podcastId).trim() : undefined;
    const forceRebuild = Boolean(body?.forceRebuild);
    const origin = getOriginFromReq(req);

    const out = await ensureServerWatermarkedMp4({
      origin,
      videoId,
      podcastId,
      forceRebuild,
    });

    return NextResponse.json({ ok: true, ...out });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unable to watermark video.' },
      { status: 500 }
    );
  }
}
