import { NextResponse } from 'next/server';
import { runLiveVeritasSync } from '@/lib/veritaslens/sync-engine';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const payload = await runLiveVeritasSync({ forceRefresh: true });
    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err: any) {
    console.error('[veritaslens/sync error]', err);
    return NextResponse.json(
      { status: 'error', error: err?.message || 'Live feed sync failed.' },
      { status: 500, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  }
}
