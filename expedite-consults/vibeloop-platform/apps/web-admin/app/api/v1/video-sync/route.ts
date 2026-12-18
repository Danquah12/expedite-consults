import { NextRequest, NextResponse } from 'next/server';
import {
  getGlobalVideoSyncStatus,
  runGlobalDailyVideoSync,
  SHORT_SYNC_CADENCE_MS,
} from '@/lib/global-daily-video-sync';
import { buildFeedForViewer, readDbAsync } from '@/lib/server-db';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function buildSyncedFeedItems() {
  const db = await readDbAsync();
  const allItems = buildFeedForViewer(db, null, 'for_you', '');
  return allItems
    .filter(
      (it: any) =>
        String(it?.id || '').startsWith('vid-gsync-') ||
        (Array.isArray(it?.hashtags) && it.hashtags.includes('globalsync'))
    )
    .sort((a: any, b: any) =>
      String(b?.publishedAt || '').localeCompare(String(a?.publishedAt || ''))
    );
}

export async function GET(req: NextRequest) {
  try {
    const auto = req.nextUrl.searchParams.get('auto') === '1';
    let status = await getGlobalVideoSyncStatus();
    const lastTs = status.lastSyncAt ? Date.parse(status.lastSyncAt) : 0;
    const cadenceDue = !lastTs || !Number.isFinite(lastTs) || Date.now() - lastTs >= SHORT_SYNC_CADENCE_MS;

    // Auto-catch-up on short 15-minute cadence whenever due or empty
    if (auto && (cadenceDue || status.totalSyncedVideos === 0)) {
      status = await runGlobalDailyVideoSync({ maxNewVideos: 16 });
    }

    const syncedFeedVideos = await buildSyncedFeedItems();
    return NextResponse.json({
      ok: true,
      status,
      videos: syncedFeedVideos,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to read 2026 global sync status' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const maxNewVideos = Math.max(4, Math.min(20, Number(body?.maxNewVideos || 14)));
    const purgeUnavailable = Boolean(body?.purgeUnavailable);
    const status = await runGlobalDailyVideoSync({
      force: true,
      maxNewVideos,
      purgeUnavailable,
    });
    const syncedFeedVideos = await buildSyncedFeedItems();
    return NextResponse.json({
      ok: true,
      status,
      videos: syncedFeedVideos,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to run 2026 global video sync' },
      { status: 500 }
    );
  }
}
