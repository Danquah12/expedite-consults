import { NextRequest, NextResponse } from 'next/server';
import {
  getGlobalVideoSyncStatus,
  runGlobalDailyVideoSync,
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
    const todayUtc = new Date().toISOString().slice(0, 10);

    // Auto-catch-up if today's 2026 global sync hasn't run yet
    if (auto && (status.lastSyncDateUtc !== todayUtc || status.totalSyncedVideos === 0)) {
      status = await runGlobalDailyVideoSync({ maxNewVideos: 14 });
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
    const status = await runGlobalDailyVideoSync({
      force: true,
      maxNewVideos,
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
