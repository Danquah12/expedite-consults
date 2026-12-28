import { Resend } from 'resend';
import { formatE164Phone } from '@/lib/connectin-sms';

export const PORTAL_URL = 'https://expedite-consults-production.up.railway.app/veritaslens';

export function cleanEnv(val: string | undefined): string {
  return (val || '').replace(/\\r|\\n/g, '').trim();
}

export function isTwilioConfigured(): boolean {
  return Boolean(
    cleanEnv(process.env.TWILIO_ACCOUNT_SID) &&
      cleanEnv(process.env.TWILIO_AUTH_TOKEN) &&
      cleanEnv(process.env.TWILIO_PHONE_NUMBER)
  );
}

export function isResendConfigured(): boolean {
  return Boolean(cleanEnv(process.env.RESEND_API_KEY));
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatIntervalLabel(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return 'Hourly';
  if (minutes === 15) return 'Every 15 min';
  if (minutes === 30) return 'Every 30 min';
  if (minutes === 60) return 'Hourly';
  if (minutes === 180) return 'Every 3 hours';
  if (minutes === 360) return 'Every 6 hours';
  if (minutes === 720) return 'Every 12 hours';
  if (minutes === 1440) return 'Daily';
  if (minutes % 1440 === 0) return `Every ${minutes / 1440} days`;
  if (minutes % 60 === 0) return `Every ${minutes / 60} hours`;
  return `Every ${minutes} min`;
}

export function buildEditorialEmailHtml(params: {
  headline: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  leftPct?: number;
  centerPct?: number;
  rightPct?: number;
  message: string;
  badgeLabel?: string;
}): string {
  const {
    headline,
    summary,
    sourceName,
    sourceUrl,
    leftPct,
    centerPct,
    rightPct,
    message,
    badgeLabel = 'Live news brief',
  } = params;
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
              <div style="font-size:12px;color:#4a4239;margin-top:2px;">${escapeHtml(badgeLabel)} · ${escapeHtml(dateStr)}</div>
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

export interface DeliveryResult {
  ok: boolean;
  channel: 'sms' | 'email';
  to: string;
  providerId?: string;
  status?: string;
  error?: string;
  code?: number;
  httpStatus?: number;
}

export async function sendTwilioSms(params: {
  to: string;
  message: string;
}): Promise<DeliveryResult> {
  const rawTo = String(params.to || '').trim();
  const accountSid = cleanEnv(process.env.TWILIO_ACCOUNT_SID);
  const authToken = cleanEnv(process.env.TWILIO_AUTH_TOKEN);
  const fromPhone = cleanEnv(process.env.TWILIO_PHONE_NUMBER);

  if (!accountSid || !authToken || !fromPhone) {
    return {
      ok: false,
      channel: 'sms',
      to: rawTo,
      httpStatus: 503,
      error:
        'Twilio SMS is not fully configured on the server (missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, or TWILIO_PHONE_NUMBER).',
    };
  }

  const digitsOnly = rawTo.replace(/\D/g, '');
  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    return {
      ok: false,
      channel: 'sms',
      to: rawTo,
      httpStatus: 400,
      error: 'Enter a valid phone number (10 to 15 digits, e.g. +1 555 123 4567).',
    };
  }

  const toPhone = formatE164Phone(rawTo);
  const smsBody = String(params.message || '').trim().slice(0, 1500);
  const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString('base64');

  const form = new URLSearchParams();
  form.append('To', toPhone);
  form.append('From', formatE164Phone(fromPhone));
  form.append('Body', smsBody);

  const twilioRes = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
      signal: AbortSignal.timeout(12000),
    }
  );

  const twilioData = await twilioRes.json().catch(() => ({}));
  if (!twilioRes.ok) {
    return {
      ok: false,
      channel: 'sms',
      to: toPhone,
      httpStatus: twilioRes.status >= 400 && twilioRes.status < 500 ? twilioRes.status : 502,
      code: (twilioData as { code?: number })?.code,
      error:
        (twilioData as { message?: string })?.message ||
        `Twilio rejected the SMS request (HTTP ${twilioRes.status}).`,
    };
  }

  return {
    ok: true,
    channel: 'sms',
    to: toPhone,
    providerId: (twilioData as { sid?: string })?.sid,
    status: (twilioData as { status?: string })?.status || 'queued',
    httpStatus: 200,
  };
}

export async function sendResendEmail(params: {
  to: string;
  subject?: string;
  headline: string;
  summary?: string;
  sourceName?: string;
  sourceUrl?: string;
  leftPct?: number;
  centerPct?: number;
  rightPct?: number;
  message: string;
  badgeLabel?: string;
}): Promise<DeliveryResult> {
  const rawTo = String(params.to || '').trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(rawTo)) {
    return {
      ok: false,
      channel: 'email',
      to: rawTo,
      httpStatus: 400,
      error: 'Enter a valid email address (e.g. name@example.com).',
    };
  }

  const resendKey = cleanEnv(process.env.RESEND_API_KEY);
  if (!resendKey) {
    return {
      ok: false,
      channel: 'email',
      to: rawTo,
      httpStatus: 503,
      error: 'Resend email is not configured on the server (missing RESEND_API_KEY).',
    };
  }

  const envFrom = cleanEnv(process.env.RESEND_FROM_EMAIL || process.env.RESEND_FORM_EMAIL);
  const defaultFrom = envFrom
    ? envFrom.includes('<')
      ? envFrom
      : `VeritasLens Desk <${envFrom}>`
    : 'VeritasLens Desk <auth@expediteconsults.com>';

  const subject = String(params.subject || `VeritasLens Brief: ${params.headline}`)
    .trim()
    .slice(0, 160);
  const html = buildEditorialEmailHtml({
    headline: params.headline,
    summary: params.summary || '',
    sourceName: params.sourceName || '',
    sourceUrl: params.sourceUrl || PORTAL_URL,
    leftPct: params.leftPct,
    centerPct: params.centerPct,
    rightPct: params.rightPct,
    message: params.message,
    badgeLabel: params.badgeLabel,
  });

  const resend = new Resend(resendKey);
  let sendRes = await resend.emails.send({
    from: defaultFrom,
    to: [rawTo],
    subject,
    text: params.message,
    html,
  });

  if (
    sendRes.error &&
    /domain|verify|sender|from/i.test(sendRes.error.message || '') &&
    !defaultFrom.includes('onboarding@resend.dev')
  ) {
    sendRes = await resend.emails.send({
      from: 'VeritasLens Desk <onboarding@resend.dev>',
      to: [rawTo],
      subject,
      text: params.message,
      html,
    });
  }

  if (sendRes.error) {
    const errStatus = /api key|unauthorized|invalid/i.test(sendRes.error.message || '') ? 401 : 502;
    return {
      ok: false,
      channel: 'email',
      to: rawTo,
      httpStatus: errStatus,
      error: sendRes.error.message || 'Resend failed to send the email.',
    };
  }

  return {
    ok: true,
    channel: 'email',
    to: rawTo,
    providerId: sendRes.data?.id,
    status: 'sent',
    httpStatus: 200,
  };
}

export function formatPeriodicAlertMessage(params: {
  headline: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  leftPct?: number;
  centerPct?: number;
  rightPct?: number;
  scopeLabel: string;
  intervalMinutes: number;
  isTest?: boolean;
}): { smsBody: string; emailSubject: string; emailText: string; badgeLabel: string } {
  const {
    headline,
    summary,
    sourceName,
    sourceUrl,
    leftPct,
    centerPct,
    rightPct,
    scopeLabel,
    intervalMinutes,
    isTest,
  } = params;

  const hasSplit =
    typeof leftPct === 'number' && typeof centerPct === 'number' && typeof rightPct === 'number';
  const splitLine = hasSplit ? `Coverage: L ${leftPct}% | C ${centerPct}% | R ${rightPct}%` : '';
  const prefix = isTest ? 'VeritasLens Test Alert' : 'VeritasLens Brief';
  const shortHeadline = headline.length > 110 ? `${headline.slice(0, 107)}...` : headline;
  const shortSummary = summary
    ? summary.length > 140
      ? `${summary.slice(0, 137)}...`
      : summary
    : '';
  const safeUrl = /^https?:\/\//i.test(sourceUrl) ? sourceUrl : PORTAL_URL;
  const sourceLine = sourceName ? `${sourceName}: ${safeUrl}` : safeUrl;

  const smsLines = [prefix, shortHeadline, splitLine, shortSummary, sourceLine].filter(Boolean);
  let smsBody = smsLines.join('\n');
  if (smsBody.length > 480) {
    smsBody = [prefix, shortHeadline, splitLine, sourceLine].filter(Boolean).join('\n').slice(0, 480);
  }

  const cadence = formatIntervalLabel(intervalMinutes);
  const badgeLabel = isTest
    ? `Test alert · ${scopeLabel}`
    : `${cadence} · ${scopeLabel}`;
  const emailSubject = `${isTest ? '[Test] ' : ''}VeritasLens: ${headline.slice(0, 100)}`;
  const emailText = [
    `${prefix} (${badgeLabel})`,
    '',
    headline,
    splitLine,
    '',
    summary,
    '',
    sourceName ? `Primary source (${sourceName}): ${safeUrl}` : `Source: ${safeUrl}`,
    `Open VeritasLens: ${PORTAL_URL}`,
  ]
    .filter((line, idx, arr) => line !== '' || arr[idx - 1] !== '')
    .join('\n');

  return { smsBody, emailSubject, emailText, badgeLabel };
}
