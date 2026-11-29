import nodemailer from 'nodemailer';
import {
  dispatchEmailViaProvider,
  resolveEffectiveEmailProvider,
  type EffectiveEmailProvider,
} from './email-service';

async function tryEnvProviderFallback(params: {
  providerConfig: EffectiveEmailProvider;
  toEmail: string;
  toName?: string | null;
  senderDisplayName?: string | null;
  subject: string;
  html: string;
  text: string;
  replyTo?: string | null;
}) {
  if (params.providerConfig.source !== 'database') return null;
  const envEff = resolveEffectiveEmailProvider(null);
  if (!envEff.configured || envEff.source !== 'env') return null;
  const fallbackRes = await dispatchEmailViaProvider({
    ...params,
    providerConfig: envEff,
  });
  return fallbackRes.ok ? fallbackRes : null;
}

export async function dispatchServerEmail(params: {
  providerConfig: EffectiveEmailProvider;
  toEmail: string;
  toName?: string | null;
  senderDisplayName?: string | null;
  subject: string;
  html: string;
  text: string;
  replyTo?: string | null;
}): Promise<{ ok: boolean; provider: string; messageId?: string; error?: string }> {
  const cfg = params.providerConfig;
  if (!cfg.configured) {
    return {
      ok: false,
      provider: 'none',
      error:
        'Direct Email Sender is not connected yet — connect Gmail (App Password), Work SMTP, or Resend/SendGrid in Email Sender Setup, or click "📨 Open in Gmail ↗" / "📋 Copy Rich Email Card" right above to send immediately!',
    };
  }

  const fromEmail = (cfg.fromEmail || cfg.smtpUser || '').trim();
  const fromHeader = cfg.fromName && fromEmail ? `"${cfg.fromName.replace(/"/g, '')}" <${fromEmail}>` : fromEmail;
  const replyToEmail = params.replyTo || cfg.replyTo || undefined;
  const toHeader =
    params.toName && params.toName.trim()
      ? `"${params.toName.replace(/"/g, '')}" <${params.toEmail}>`
      : params.toEmail;

  if (cfg.provider === 'gmail_smtp') {
    const gmailUser = (cfg.smtpUser || cfg.fromEmail || '').trim();
    const appPassword = (cfg.apiKey || '').replace(/\s+/g, '');
    if (!gmailUser || !appPassword) {
      return {
        ok: false,
        provider: 'gmail_smtp',
        error: 'Enter your Gmail address and 16-character Google App Password in Email Sender Setup.',
      };
    }

    try {
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
          user: gmailUser,
          pass: appPassword,
        },
        connectionTimeout: 12000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });

      const info = await transporter.sendMail({
        from: cfg.fromName ? `"${cfg.fromName.replace(/"/g, '')}" <${gmailUser}>` : gmailUser,
        to: toHeader,
        ...(replyToEmail ? { replyTo: replyToEmail } : {}),
        subject: params.subject,
        text: params.text,
        html: params.html,
      });

      return { ok: true, provider: 'gmail_smtp', messageId: info.messageId };
    } catch (err: any) {
      const envFallback = await tryEnvProviderFallback(params);
      if (envFallback) return envFallback;
      const rawMsg = String(err?.message || 'Gmail SMTP error');
      const hint =
        /535|Username and Password not accepted|Application-specific password/i.test(rawMsg)
          ? 'Google requires a 16-character App Password (not your regular Gmail login password). Create one in 15 seconds at https://myaccount.google.com/apppasswords — or click "📨 Open in Gmail ↗" above to send with zero setup!'
          : rawMsg.slice(0, 220);
      return {
        ok: false,
        provider: 'gmail_smtp',
        error: hint,
      };
    }
  }

  if (cfg.provider === 'custom_smtp') {
    const host = (cfg.smtpHost || '').trim();
    const port = Number(cfg.smtpPort || 587);
    const smtpUser = (cfg.smtpUser || cfg.fromEmail || '').trim();
    const smtpPass = cfg.apiKey || '';

    if (!host || !smtpUser || !smtpPass) {
      return {
        ok: false,
        provider: 'custom_smtp',
        error: 'Please enter SMTP Host, Username/Email, and Password in Email Sender Setup.',
      };
    }

    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        connectionTimeout: 12000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });

      const info = await transporter.sendMail({
        from: fromHeader || smtpUser,
        to: toHeader,
        ...(replyToEmail ? { replyTo: replyToEmail } : {}),
        subject: params.subject,
        text: params.text,
        html: params.html,
      });

      return { ok: true, provider: 'custom_smtp', messageId: info.messageId };
    } catch (err: any) {
      const envFallback = await tryEnvProviderFallback(params);
      if (envFallback) return envFallback;
      return {
        ok: false,
        provider: 'custom_smtp',
        error: String(err?.message || 'Custom SMTP connection error').slice(0, 220),
      };
    }
  }

  const res = await dispatchEmailViaProvider(params);
  if (!res.ok) {
    const envFallback = await tryEnvProviderFallback(params);
    if (envFallback) return envFallback;
  }
  return res;
}
