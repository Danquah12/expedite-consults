import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { formatE164Phone } from '@/lib/connectin-sms';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PORTAL_URL = 'https://expedite-consults-production.up.railway.app/veritaslens';

function cleanEnv(val: string | undefined): string {
  return (val || '').replace(/\\r|\\n/g, '').trim();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEditorialEmailHtml(params: {
  headline: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  leftPct?: number;
  centerPct?: number;
  rightPct?: number;
  message: string;
}): string {
  const { headline, summary, sourceName, sourceUrl, leftPct, centerPct, rightPct, message } = params;
  const hasSplit =
    typeof leftPct === 'number' && typeof centerPct === 'number' && typeof rightPct === 'number';
  const safeHref = /^https?:\/\//i.test(sourceUrl) ? sourceUrl : PORTAL_URL;
  const dateStr = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(headline)}</title>
</head>
<body style="margin:0;padding:0;background-color:#efeae0;color:#12100d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#efeae0;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#fdfbf7;border:1px solid #d5c9b8;border-radius:14px;overflow:hidden;">
          <tr>
            <td style="padding:20px 28px;background-color:#f4efe5;border-bottom:1px solid #d5c9b8;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#12100d;">VeritasLens</div>
              <div style="font-size:12px;color:#4a4239;margin-top:2px;">Live news brief · ${escapeHtml(dateStr)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 12px 0;font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:1.3;color:#12100d;">
                ${escapeHtml(headline)}
              </h1>
              ${
                hasSplit
                  ? `<div style="margin:14px 0 18px 0;padding:12px 14px;background-color:#f4efe5;border:1px solid #d5c9b8;border-radius:10px;font-size:12px;color:#4a4239;">
                      <strong style="color:#12100d;">Coverage split:</strong>
                      Left ${leftPct}% · Center ${centerPct}% · Right ${rightPct}%
                    </div>`
                  : ''
              }
              <p style="margin:0 0 16px 0;font-size:14px;line-height:1.65;color:#12100d;">
                ${escapeHtml(summary || message).replace(/\n/g, '<br/>')}
              </p>
              ${
                sourceName
                  ? `<p style="margin:0 0 22px 0;font-size:12px;color:#4a4239;">
                      Primary source: <strong style="color:#12100d;">${escapeHtml(sourceName)}</strong>
                    </p>`
                  : ''
              }
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding-right:10px;">
                    <a href="${escapeHtml(safeHref)}" style="display:inline-block;padding:10px 18px;background-color:#7c381c;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;border-radius:8px;">
                      Read original source
                    </a>
                  </td>
                  <td>
                    <a href="${PORTAL_URL}" style="display:inline-block;padding:10px 16px;background-color:#fdfbf7;color:#12100d;text-decoration:none;font-size:13px;font-weight:600;border-radius:8px;border:1px solid #d5c9b8;">
                      Open VeritasLens
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;border-top:1px solid #d5c9b8;background-color:#f4efe5;font-size:11px;color:#4a4239;">
              Sent from VeritasLens · Live source verification and media coverage comparison.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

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

    // ── SMS via Twilio ──
    if (channel === 'sms') {
      const accountSid = cleanEnv(process.env.TWILIO_ACCOUNT_SID);
      const authToken = cleanEnv(process.env.TWILIO_AUTH_TOKEN);
      const fromPhone = cleanEnv(process.env.TWILIO_PHONE_NUMBER);

      if (!accountSid || !authToken || !fromPhone) {
        return NextResponse.json(
          {
            ok: false,
            error:
              'Twilio SMS is not fully configured on the server (missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, or TWILIO_PHONE_NUMBER).',
          },
          { status: 503 }
        );
      }

      const digitsOnly = rawTo.replace(/\D/g, '');
      if (digitsOnly.length < 10 || digitsOnly.length > 15) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Enter a valid phone number (10 to 15 digits, e.g. +1 555 123 4567).',
          },
          { status: 400 }
        );
      }

      const toPhone = formatE164Phone(rawTo);
      const smsBody = message.slice(0, 1500);
      const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString('base64');

      const params = new URLSearchParams();
      params.append('To', toPhone);
      params.append('From', formatE164Phone(fromPhone));
      params.append('Body', smsBody);

      const twilioRes = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
          signal: AbortSignal.timeout(12000),
        }
      );

      const twilioData = await twilioRes.json().catch(() => ({}));
      if (!twilioRes.ok) {
        return NextResponse.json(
          {
            ok: false,
            error:
              (twilioData as { message?: string })?.message ||
              `Twilio rejected the SMS request (HTTP ${twilioRes.status}).`,
            code: (twilioData as { code?: number })?.code,
          },
          { status: twilioRes.status >= 400 && twilioRes.status < 500 ? twilioRes.status : 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        channel: 'sms',
        sid: (twilioData as { sid?: string })?.sid,
        status: (twilioData as { status?: string })?.status || 'queued',
        to: toPhone,
      });
    }

    // ── Email via Resend ──
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(rawTo)) {
      return NextResponse.json(
        { ok: false, error: 'Enter a valid email address (e.g. name@example.com).' },
        { status: 400 }
      );
    }

    const resendKey = cleanEnv(process.env.RESEND_API_KEY);
    if (!resendKey) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Resend email is not configured on the server (missing RESEND_API_KEY).',
        },
        { status: 503 }
      );
    }

    const envFrom = cleanEnv(process.env.RESEND_FROM_EMAIL || process.env.RESEND_FORM_EMAIL);
    const defaultFrom = envFrom
      ? envFrom.includes('<')
        ? envFrom
        : `VeritasLens Desk <${envFrom}>`
      : 'VeritasLens Desk <auth@expediteconsults.com>';

    const subject = String(body?.subject || `VeritasLens Brief: ${headline}`).trim().slice(0, 160);
    const html = buildEditorialEmailHtml({
      headline,
      summary,
      sourceName,
      sourceUrl,
      leftPct: typeof body?.leftPct === 'number' ? body.leftPct : undefined,
      centerPct: typeof body?.centerPct === 'number' ? body.centerPct : undefined,
      rightPct: typeof body?.rightPct === 'number' ? body.rightPct : undefined,
      message,
    });

    const resend = new Resend(resendKey);
    let sendRes = await resend.emails.send({
      from: defaultFrom,
      to: [rawTo.toLowerCase()],
      subject,
      text: message,
      html,
    });

    // If the custom domain isn't verified on Resend yet, retry once with Resend onboarding sender
    if (
      sendRes.error &&
      /domain|verify|sender|from/i.test(sendRes.error.message || '') &&
      !defaultFrom.includes('onboarding@resend.dev')
    ) {
      sendRes = await resend.emails.send({
        from: 'VeritasLens Desk <onboarding@resend.dev>',
        to: [rawTo.toLowerCase()],
        subject,
        text: message,
        html,
      });
    }

    if (sendRes.error) {
      const errStatus =
        /api key|unauthorized|invalid/i.test(sendRes.error.message || '') ? 401 : 502;
      return NextResponse.json(
        {
          ok: false,
          error: sendRes.error.message || 'Resend failed to send the email.',
        },
        { status: errStatus }
      );
    }

    return NextResponse.json({
      ok: true,
      channel: 'email',
      id: sendRes.data?.id,
      to: rawTo.toLowerCase(),
    });
  } catch (err: any) {
    console.error('[veritaslens/alert error]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unable to send alert.' },
      { status: 500 }
    );
  }
}
