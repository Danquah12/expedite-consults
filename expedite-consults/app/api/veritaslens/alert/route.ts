import { NextRequest, NextResponse } from 'next/server';
import { PORTAL_URL, sendResendEmail, sendTwilioSms } from '@/lib/veritaslens/alert-delivery';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const channel = body?.channel === 'email' ? 'email' : 'sms';
    const rawTo = String(body?.to || '').trim();
    const headline = String(body?.headline || 'VeritasLens News Alert').trim();
    const summary = String(body?.summary || '').trim();
    const sourceName = String(body?.sourceName || '').trim();
    const sourceUrl = String(body?.sourceUrl || PORTAL_URL).trim();
    const message = String(body?.message || `${headline}\n${sourceUrl}`).trim();

    if (!rawTo) {
      return NextResponse.json(
        {
          ok: false,
          error:
            channel === 'email'
              ? 'Please enter a recipient email address.'
              : 'Please enter a recipient phone number.',
        },
        { status: 400 }
      );
    }

    if (channel === 'sms') {
      const result = await sendTwilioSms({ to: rawTo, message });
      if (!result.ok) {
        return NextResponse.json(
          { ok: false, error: result.error, code: result.code },
          { status: result.httpStatus || 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        channel: 'sms',
        sid: result.providerId,
        status: result.status || 'queued',
        to: result.to,
      });
    }

    const result = await sendResendEmail({
      to: rawTo,
      subject: String(body?.subject || `VeritasLens Brief: ${headline}`).trim(),
      headline,
      summary,
      sourceName,
      sourceUrl,
      leftPct: typeof body?.leftPct === 'number' ? body.leftPct : undefined,
      centerPct: typeof body?.centerPct === 'number' ? body.centerPct : undefined,
      rightPct: typeof body?.rightPct === 'number' ? body.rightPct : undefined,
      message,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.httpStatus || 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      channel: 'email',
      id: result.providerId,
      to: result.to,
    });
  } catch (err: any) {
    console.error('[veritaslens/alert error]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unable to send alert.' },
      { status: 500 }
    );
  }
}
