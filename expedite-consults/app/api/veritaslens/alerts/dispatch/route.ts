import { NextRequest, NextResponse } from 'next/server';
import { ensureAlertSchedulerStarted, runScheduledAlertDispatch } from '@/lib/veritaslens/alert-scheduler';
import { loadAlertConfig, verifyAdminAccess } from '@/lib/veritaslens/alert-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  ensureAlertSchedulerStarted();
  try {
    const summary = await runScheduledAlertDispatch({ trigger: 'scheduled' });
    return NextResponse.json(summary, {
      status: summary.ok ? 200 : 500,
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (err: any) {
    console.error('[veritaslens/alerts/dispatch GET error]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Scheduled alert dispatch failed.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  ensureAlertSchedulerStarted();
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = typeof body.action === 'string' ? body.action : 'scheduled';
    const dryRun = Boolean(body.dryRun);

    if (action === 'test_recipient') {
      const recipientId = typeof body.recipientId === 'string' ? body.recipientId.trim() : '';
      if (!recipientId) {
        return NextResponse.json(
          { ok: false, error: 'recipientId is required for a test alert.' },
          { status: 400 }
        );
      }

      const { config } = await loadAlertConfig();
      const access = await verifyAdminAccess(req, config);
      if (!access.authorized) {
        return NextResponse.json(
          { ok: false, error: 'Admin passcode required to send a test alert.', pinProtected: true },
          { status: 401 }
        );
      }

      const summary = await runScheduledAlertDispatch({
        trigger: 'manual_test',
        recipientId,
        force: true,
        dryRun,
      });
      return NextResponse.json(summary, { status: summary.ok ? 200 : 400 });
    }

    const summary = await runScheduledAlertDispatch({
      trigger: body.manual ? 'manual_run' : 'scheduled',
      dryRun,
    });
    return NextResponse.json(summary, {
      status: summary.ok ? 200 : 500,
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (err: any) {
    console.error('[veritaslens/alerts/dispatch POST error]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Alert dispatch failed.' },
      { status: 500 }
    );
  }
}
