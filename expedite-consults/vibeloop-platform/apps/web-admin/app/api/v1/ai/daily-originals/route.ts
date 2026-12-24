import { NextRequest, NextResponse } from 'next/server';
import {
  buildDailyOriginalsChannelsSnapshot,
  ensureSeededDailyOriginalsInDb,
  runDailyAiOriginalsSync,
} from '@/lib/daily-ai-originals-sync';
import {
  readDbAsync,
  SESSION_COOKIE_NAME,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const db: any = await readDbAsync();
  const seeded = ensureSeededDailyOriginalsInDb(db);
  if (seeded > 0) {
    await writeDbAsync(db).catch(() => {});
  }
  return NextResponse.json({
    ok: true,
    schedule: '30 7 * * *',
    channelsCount: 8,
    state: db.dailyAiOriginalsState || null,
    channels: buildDailyOriginalsChannelsSnapshot(db),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const isAdmin =
    session?.role === 'admin' ||
    ['asiedudanquahg', 'kasiedu12', 'staff_admin', 'admin'].includes(
      String(session?.username || '').toLowerCase()
    );

  const forceLiveEpisode = Boolean(body.generateLiveEpisode && isAdmin);
  const result = await runDailyAiOriginalsSync({
    forceLiveEpisode,
  });
  return NextResponse.json(result);
}
