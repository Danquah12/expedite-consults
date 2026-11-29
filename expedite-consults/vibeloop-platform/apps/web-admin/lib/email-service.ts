import type {
  EmailProviderType,
  InviteKind,
  InviteTemplateTone,
  StoredEmailProviderSettings,
} from './server-db';

export interface ParsedRecipient {
  email: string;
  name: string | null;
}

const EMAIL_TOKEN_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,24}/g;

const GLUED_EMAIL_RE =
  /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*?\.(?:(?:com|co|org|net|ac|gov|edu)\.[a-zA-Z]{2}(?=\.[a-zA-Z0-9._%+-]+@)|(?:com|org|net|edu|gov|mil|int|io|co|ai|app|dev|tv|me|us|uk|ca|gh|ng|za|de|fr|au|in|info|biz|social|live|media|news|press|tech|cloud|online|site|xyz)))\.([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,24})/gi;

/**
 * Separates email addresses that were accidentally typed with a period "." instead of a comma ","
 * (e.g. "kasiedu@syneren.com.asiedudanquah@yahoo.com" -> "kasiedu@syneren.com, asiedudanquah@yahoo.com").
 */
function splitDotGluedEmails(input: string): string {
  let current = input;
  for (let pass = 0; pass < 8; pass++) {
    const next = current.replace(GLUED_EMAIL_RE, '$1, $2');
    if (next === current) break;
    current = next;
  }
  return current;
}

/**
 * Parses any copy-pasted text block (Outlook/Gmail headers, CSV/Excel rows, newline/comma/semicolon lists,
 * including accidental dot-concatenated emails) into clean deduplicated { email, name } recipients.
 */
export function parsePastedRecipients(rawText: string): ParsedRecipient[] {
  if (!rawText || !rawText.trim()) return [];
  const seen = new Set<string>();
  const results: ParsedRecipient[] = [];

  const normalizedText = splitDotGluedEmails(rawText);

  // Split into logical chunks by newline or semicolon first, while preserving "Name <email>" pairs
  const lines = normalizedText
    .split(/[\r\n;]+/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    // Handle comma-separated angle-bracket pairs or CSV pairs
    // First check for explicit "Display Name <user@domain.com>" matches
    const angleRe = /([^<,;|\t]+?)\s*<\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,24})\s*>/g;
    let m: RegExpExecArray | null;
    let matchedAngleInLine = false;
    while ((m = angleRe.exec(line)) !== null) {
      matchedAngleInLine = true;
      const rawName = m[1].replace(/^["']+|["']+$/g, '').trim();
      const email = m[2].trim().toLowerCase();
      if (!seen.has(email)) {
        seen.add(email);
        results.push({
          email,
          name: rawName && !rawName.includes('@') ? rawName.slice(0, 64) : null,
        });
      }
    }
    if (matchedAngleInLine) continue;

    // Handle tab- or comma-separated spreadsheet rows like "Jane Doe\tjane@acme.com" or "Jane Doe, jane@acme.com"
    const tabOrCsvMatch = line.match(
      /^([A-Za-z][A-Za-z .'-]{1,50})[\t,|]+\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,24})$/
    );
    if (tabOrCsvMatch) {
      const name = tabOrCsvMatch[1].trim();
      const email = tabOrCsvMatch[2].trim().toLowerCase();
      if (!seen.has(email)) {
        seen.add(email);
        results.push({ email, name });
      }
      continue;
    }

    // Fallback: extract every email token anywhere in the line
    const found = line.match(EMAIL_TOKEN_RE) || [];
    for (const tok of found) {
      const email = tok.trim().toLowerCase();
      if (!seen.has(email)) {
        seen.add(email);
        results.push({ email, name: null });
      }
    }
  }

  return results.slice(0, 200);
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface InviteDraftDefaults {
  subject: string;
  headline: string;
  personalMessage: string;
  targetPath: string;
  targetLabel: string;
  badgeText: string;
}

export function buildDefaultInviteDraft(params: {
  inviteKind: InviteKind;
  templateTone: InviteTemplateTone;
  senderDisplayName: string;
  senderUsername: string;
  entityTitle?: string;
  targetPath?: string;
}): InviteDraftDefaults {
  const sender = params.senderDisplayName || `@${params.senderUsername || 'creator'}`;
  const handle = `@${(params.senderUsername || 'creator').replace(/^@/, '')}`;
  const title = params.entityTitle?.trim();

  if (params.inviteKind === 'live_tv_guest') {
    const showName = title || 'Live TV Interview & Press Studio';
    return {
      badgeText: 'Live Studio Guest Pass',
      subject:
        params.templateTone === 'press_briefing'
          ? `Guest Dial-In Invitation: ${showName}`
          : `${sender} invited you to join "${showName}" on VibeLoop`,
      headline: `Join ${sender} on camera: ${showName}`,
      personalMessage:
        params.templateTone === 'press_briefing'
          ? `You are invited as a featured speaker for "${showName}" hosted by ${sender} (${handle}). Open your studio link below in Chrome or Safari on laptop or phone to step into the broadcast — no account required.`
          : `Hi! I'd love to have you join me on camera for "${showName}" on VibeLoop. Open the studio link below from your computer or phone browser to step right into the studio — no sign-up needed.`,
      targetPath: params.targetPath || '/live',
      targetLabel: 'Join Studio Session →',
    };
  }

  if (params.inviteKind === 'live_tv_watch') {
    const showName = title || 'Official Briefing & Live Q&A';
    return {
      badgeText: 'Live Session Pass',
      subject:
        params.templateTone === 'press_briefing'
          ? `Invitation: ${showName} (${sender})`
          : `${sender} invited you to "${showName}" on VibeLoop`,
      headline: showName,
      personalMessage: `${sender} (${handle}) invited you to tune into "${showName}" on VibeLoop and submit live audience or press questions in your browser — no login required.`,
      targetPath: params.targetPath || '/live',
      targetLabel: 'Open Live Broadcast →',
    };
  }

  if (params.inviteKind === 'video_watch') {
    const clipTitle = title || `Recorded Broadcast by ${handle}`;
    return {
      badgeText: 'Video Broadcast',
      subject: `${sender} shared a video with you: ${clipTitle}`,
      headline: clipTitle,
      personalMessage:
        params.templateTone === 'press_briefing'
          ? `Sharing our recorded HD broadcast from VibeLoop TV for viewing and reference. You can watch the full video directly in your browser using the link below.`
          : `Hi! Wanted to share this video broadcast with you on VibeLoop. You can watch it directly in your browser using the link below — no login needed.`,
      targetPath: params.targetPath || '/',
      targetLabel: 'Watch Video Broadcast →',
    };
  }

  if (params.inviteKind === 'podcast_episode') {
    const epTitle = title || `Episode on VibeLoop Podcasts`;
    return {
      badgeText: 'Podcast Episode',
      subject: `${sender} shared an episode: ${epTitle}`,
      headline: epTitle,
      personalMessage:
        params.templateTone === 'creator_collab'
          ? `Hi! Here is a recent episode on VibeLoop Podcasts — let me know if you'd like to record an upcoming guest episode together.`
          : `Hi! Thought you might enjoy this episode on VibeLoop Podcasts. You can listen or watch directly in your browser using the link below.`,
      targetPath: params.targetPath || '/podcasts',
      targetLabel: 'Open Episode on VibeLoop →',
    };
  }

  // Default: platform_join (Invite external people to join VibeLoop!)
  return {
    badgeText: 'Personal Invitation',
    subject:
      params.templateTone === 'creator_collab'
        ? `${sender} (${handle}) invited you to collaborate on VibeLoop`
        : params.templateTone === 'press_briefing'
        ? `Invitation from ${sender}: Connect on VibeLoop`
        : `Note from ${sender}: Join me on VibeLoop`,
    headline: `${sender} invited you to VibeLoop`,
    personalMessage:
      params.templateTone === 'creator_collab'
        ? `Hi! I'm hosting live video conversations and recording podcasts on VibeLoop (${handle}). Here is a direct link if you'd like to connect and collaborate on an upcoming session.`
        : params.templateTone === 'press_briefing'
        ? `You are invited to connect with ${sender} (${handle}) on VibeLoop for live press briefings, multi-guest interviews, and recorded broadcasts.`
        : `Hi! I'm using VibeLoop (${handle}) for live video interviews, short clips, and podcasts, and wanted to share a direct invitation link so you can join us.`,
    targetPath: params.targetPath || '/auth',
    targetLabel: 'Open Invitation →',
  };
}

export interface RenderInviteEmailInput {
  origin: string;
  inviteCode: string;
  recipientName?: string | null;
  senderDisplayName: string;
  senderUsername: string;
  inviteKind: InviteKind;
  templateTone: InviteTemplateTone;
  subject: string;
  headline: string;
  personalMessage: string;
  targetPath: string;
  targetLabel: string;
  coverImageUrl?: string | null;
  includeTrackingPixel?: boolean;
}

export interface RenderedInviteEmail {
  subject: string;
  inviteUrl: string;
  directTargetUrl: string;
  plainText: string;
  clipboardHtml: string;
  fullHtml: string;
}

export function renderInviteEmailPayloads(input: RenderInviteEmailInput): RenderedInviteEmail {
  const cleanOrigin = (input.origin || 'https://noctis.social').replace(/\/$/, '');
  const inviteUrl = `${cleanOrigin}/i/${encodeURIComponent(input.inviteCode)}`;
  const directTargetUrl = input.targetPath.startsWith('http')
    ? input.targetPath
    : `${cleanOrigin}${input.targetPath.startsWith('/') ? '' : '/'}${input.targetPath}`;

  const senderName = input.senderDisplayName || `@${input.senderUsername || 'creator'}`;
  const senderHandle = `@${(input.senderUsername || 'creator').replace(/^@/, '')}`;
  const greeting = input.recipientName ? `Hi ${input.recipientName},` : 'Hello,';

  const badgeByKind: Record<InviteKind, string> = {
    platform_join: 'Personal Invitation',
    live_tv_guest: 'Live Studio Guest Pass',
    live_tv_watch: 'Live Broadcast Invitation',
    video_watch: 'Video Broadcast',
    podcast_episode: 'VibeLoop Podcasts',
  };
  const badge = badgeByKind[input.inviteKind] || 'VibeLoop Invitation';

  const absoluteCover =
    input.coverImageUrl && input.coverImageUrl.startsWith('/')
      ? `${cleanOrigin}${input.coverImageUrl}`
      : input.coverImageUrl || '';

  const plainLines = [
    greeting,
    '',
    input.personalMessage.trim(),
    '',
    `${input.headline}`,
    `${input.targetLabel.replace(/\s*→$/, '')}: ${inviteUrl}`,
    '',
    input.inviteKind === 'live_tv_guest'
      ? '(Opens directly in Chrome or Safari on your phone or computer — no account download required.)'
      : '(Opens directly in your browser — you can also leave a quick RSVP note on the page.)',
    '',
    'Best,',
    `${senderName} (${senderHandle})`,
  ];
  const plainText = plainLines.join('\n');

  const paragraphsHtml = escapeHtml(input.personalMessage.trim())
    .split(/\r?\n+/)
    .map(
      (p) =>
        `<p style="margin:0 0 12px 0;font-size:15px;line-height:1.62;color:#334155;">${p}</p>`
    )
    .join('');

  const personalParagraphsHtml = escapeHtml(input.personalMessage.trim())
    .split(/\r?\n+/)
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.62;color:#111827;">${p}</p>`
    )
    .join('');

  const coverBlockHtml = absoluteCover
    ? `<tr>
        <td style="padding:0 28px 18px 28px;">
          <a href="${escapeHtml(inviteUrl)}" target="_blank" style="text-decoration:none;display:block;">
            <img src="${escapeHtml(absoluteCover)}" alt="${escapeHtml(input.headline)}" width="544" style="width:100%;max-width:544px;height:auto;border-radius:12px;display:block;border:1px solid #E2E8F0;" />
          </a>
        </td>
      </tr>`
    : '';

  const pixelHtml = input.includeTrackingPixel
    ? `<img src="${escapeHtml(cleanOrigin)}/api/v1/invites/pixel/${encodeURIComponent(input.inviteCode)}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;opacity:0;" />`
    : '';

  // Inline-table rich card for manual Copy & Paste into Gmail, Outlook, Apple Mail & Yahoo Mail
  const cardTableHtml = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;margin:0 auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;box-shadow:0 8px 28px rgba(15,23,42,0.08);">
  <tr>
    <td style="background:linear-gradient(135deg,#10131D 0%,#1E1B4B 60%,#312E81 100%);background-color:#16192B;padding:22px 28px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
        <tr>
          <td valign="middle">
            <span style="display:inline-block;width:32px;height:32px;line-height:32px;text-align:center;border-radius:9px;background:#7466F5;color:#FFFFFF;font-weight:900;font-size:17px;vertical-align:middle;margin-right:10px;">V</span>
            <span style="color:#FFFFFF;font-weight:800;font-size:18px;vertical-align:middle;letter-spacing:-0.3px;">VibeLoop</span>
          </td>
          <td align="right" valign="middle">
            <span style="display:inline-block;padding:5px 11px;border-radius:999px;background:rgba(116,102,245,0.28);border:1px solid rgba(165,180,252,0.45);color:#E0E7FF;font-size:11px;font-weight:800;letter-spacing:0.3px;">${escapeHtml(badge)}</span>
          </td>
        </tr>
      </table>
    </td>
  </tr>
  <tr>
    <td style="padding:26px 28px 14px 28px;">
      <div style="font-size:12px;font-weight:700;color:#6366F1;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">
        Invitation from ${escapeHtml(senderName)} (${escapeHtml(senderHandle)})
      </div>
      <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.3;font-weight:800;color:#0F172A;">
        ${escapeHtml(input.headline)}
      </h1>
      <p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#0F172A;font-weight:600;">
        ${escapeHtml(greeting)}
      </p>
      <div style="padding:16px 18px;border-radius:12px;background:#F8FAFC;border-left:4px solid #7466F5;margin-bottom:18px;">
        ${paragraphsHtml}
      </div>
    </td>
  </tr>
  ${coverBlockHtml}
  <tr>
    <td style="padding:4px 28px 24px 28px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td align="center" bgcolor="#7466F5" style="border-radius:999px;background:#7466F5;">
            <a href="${escapeHtml(inviteUrl)}" target="_blank" style="display:inline-block;padding:14px 26px;font-size:15px;font-weight:800;color:#FFFFFF;text-decoration:none;border-radius:999px;">
              ${escapeHtml(input.targetLabel)}
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:16px 0 0 0;font-size:12px;line-height:1.55;color:#64748B;">
        No VibeLoop account needed to open this invitation or RSVP. Or copy and paste this direct link into your browser:<br />
        <a href="${escapeHtml(inviteUrl)}" target="_blank" style="color:#4F46E5;font-weight:700;word-break:break-all;">${escapeHtml(inviteUrl)}</a>
      </p>
    </td>
  </tr>
  <tr>
    <td style="padding:14px 28px;background:#F1F5F9;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
      Sent by <strong>${escapeHtml(senderName)}</strong> (${escapeHtml(senderHandle)}) via <a href="${escapeHtml(cleanOrigin)}" target="_blank" style="color:#4F46E5;text-decoration:none;font-weight:700;">VibeLoop</a> · Short Video, Live TV Studio &amp; Podcasts
      ${pixelHtml}
    </td>
  </tr>
</table>`;

  // Clean, spam-safe Transactional VibeLoop Branded Template (Zoom / Calendly style — crisp brand header, session card & CTA button, zero spam-trigger vocabulary)
  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(input.subject)}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#F8FAFC;color:#0F172A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:580px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="background-color:#131726;padding:18px 24px;border-bottom:3px solid #6366F1;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
          <tr>
            <td valign="middle">
              <span style="display:inline-block;width:30px;height:30px;line-height:30px;text-align:center;border-radius:8px;background-color:#6366F1;color:#FFFFFF;font-weight:900;font-size:16px;vertical-align:middle;margin-right:10px;">V</span>
              <span style="color:#FFFFFF;font-weight:800;font-size:17px;vertical-align:middle;">VibeLoop</span>
            </td>
            <td align="right" valign="middle">
              <span style="display:inline-block;padding:4px 10px;border-radius:6px;background-color:#1E293B;border:1px solid #334155;color:#93C5FD;font-size:11px;font-weight:700;">${escapeHtml(badge)}</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 24px 8px 24px;">
        <p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#0F172A;font-weight:600;">${escapeHtml(greeting)}</p>
        ${personalParagraphsHtml}
        <div style="margin:16px 0 20px 0;padding:16px 18px;border-radius:10px;background-color:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #6366F1;">
          <div style="font-size:11px;font-weight:700;color:#4F46E5;text-transform:uppercase;letter-spacing:0.4px;margin-bottom:4px;">
            Hosted by ${escapeHtml(senderName)} (${escapeHtml(senderHandle)})
          </div>
          <div style="font-size:18px;font-weight:800;color:#0F172A;line-height:1.35;">
            ${escapeHtml(input.headline)}
          </div>
        </div>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px 0;">
          <tr>
            <td align="center" bgcolor="#5B4EF5" style="border-radius:10px;background-color:#5B4EF5;">
              <a href="${escapeHtml(inviteUrl)}" target="_blank" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:10px;">
                ${escapeHtml(input.targetLabel)}
              </a>
            </td>
          </tr>
        </table>
        <p style="margin:0 0 16px 0;font-size:12px;line-height:1.55;color:#64748B;">
          Opens directly in your browser on phone or computer:<br />
          <a href="${escapeHtml(inviteUrl)}" target="_blank" style="color:#4F46E5;text-decoration:underline;word-break:break-all;">${escapeHtml(inviteUrl)}</a>
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:14px 24px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
        Invitation from <strong>${escapeHtml(senderName)}</strong> (${escapeHtml(senderHandle)}) · <a href="${escapeHtml(cleanOrigin)}" target="_blank" style="color:#4F46E5;text-decoration:none;font-weight:600;">VibeLoop Live Studio</a>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    subject: input.subject,
    inviteUrl,
    directTargetUrl,
    plainText,
    clipboardHtml: cardTableHtml,
    fullHtml,
  };
}

export function buildExternalMailClientUrls(params: {
  recipients: string[];
  subject: string;
  plainText: string;
}) {
  const cleanEmails = params.recipients.map((e) => e.trim()).filter(Boolean);
  const singleTo = cleanEmails.length === 1 ? cleanEmails[0] : '';
  const bccList = cleanEmails.length > 1 ? cleanEmails.join(',') : '';

  const encSub = encodeURIComponent(params.subject);
  const encBody = encodeURIComponent(params.plainText);
  const encTo = encodeURIComponent(singleTo);
  const encBcc = encodeURIComponent(bccList);

  const gmailWebUrl = `https://mail.google.com/mail/?view=cm&fs=1${
    singleTo ? `&to=${encTo}` : ''
  }${bccList ? `&bcc=${encBcc}` : ''}&su=${encSub}&body=${encBody}`;

  const outlookWebUrl = `https://outlook.office.com/mail/deeplink/compose?${
    singleTo ? `to=${encTo}&` : bccList ? `bcc=${encBcc}&` : ''
  }subject=${encSub}&body=${encBody}`;

  const yahooWebUrl = `https://compose.mail.yahoo.com/?${
    singleTo ? `to=${encTo}&` : bccList ? `bcc=${encBcc}&` : ''
  }subject=${encSub}&body=${encBody}`;

  const mailtoQuery: string[] = [];
  if (bccList) mailtoQuery.push(`bcc=${encBcc}`);
  mailtoQuery.push(`subject=${encSub}`);
  mailtoQuery.push(`body=${encBody}`);
  const mailtoUrl = `mailto:${singleTo ? encodeURIComponent(singleTo) : ''}?${mailtoQuery.join('&')}`;

  return {
    gmailWebUrl,
    outlookWebUrl,
    yahooWebUrl,
    mailtoUrl,
  };
}

export interface EffectiveEmailProvider {
  configured: boolean;
  source: 'database' | 'env' | 'none';
  provider: EmailProviderType;
  apiKey: string;
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  webhookUrl?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  maskedKey: string;
}

function maskSecret(s: string): string {
  if (!s) return '';
  if (s.length <= 8) return '••••••••';
  return `${s.slice(0, 4)}••••${s.slice(-4)}`;
}

export function resolveEffectiveEmailProvider(
  stored?: StoredEmailProviderSettings | null
): EffectiveEmailProvider {
  if (stored && (stored.apiKey || stored.webhookUrl)) {
    const cleanKey =
      stored.provider === 'gmail_smtp'
        ? (stored.apiKey || '').replace(/\s+/g, '')
        : stored.apiKey || '';
    return {
      configured: true,
      source: 'database',
      provider: stored.provider,
      apiKey: cleanKey,
      fromName: stored.fromName || 'VibeLoop Invites',
      fromEmail: stored.fromEmail || stored.smtpUser || 'onboarding@resend.dev',
      replyTo: stored.replyTo || '',
      webhookUrl: stored.webhookUrl || '',
      smtpHost:
        stored.provider === 'gmail_smtp'
          ? 'smtp.gmail.com'
          : stored.smtpHost || '',
      smtpPort:
        stored.provider === 'gmail_smtp'
          ? 465
          : Number(stored.smtpPort || 587),
      smtpUser: stored.smtpUser || stored.fromEmail || '',
      maskedKey: maskSecret(cleanKey || stored.webhookUrl || ''),
    };
  }

  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    const cleanPass = process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, '');
    return {
      configured: true,
      source: 'env',
      provider: 'gmail_smtp',
      apiKey: cleanPass,
      fromName: process.env.EMAIL_FROM_NAME || 'VibeLoop Invites',
      fromEmail: process.env.GMAIL_USER,
      smtpHost: 'smtp.gmail.com',
      smtpPort: 465,
      smtpUser: process.env.GMAIL_USER,
      maskedKey: maskSecret(cleanPass),
    };
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return {
      configured: true,
      source: 'env',
      provider: 'custom_smtp',
      apiKey: process.env.SMTP_PASS,
      fromName: process.env.EMAIL_FROM_NAME || 'VibeLoop Invites',
      fromEmail: process.env.EMAIL_FROM || process.env.SMTP_USER,
      smtpHost: process.env.SMTP_HOST,
      smtpPort: Number(process.env.SMTP_PORT || 587),
      smtpUser: process.env.SMTP_USER,
      maskedKey: maskSecret(process.env.SMTP_PASS),
    };
  }

  if (process.env.RESEND_API_KEY) {
    const rawFrom = process.env.RESEND_FROM || 'VibeLoop <hello@noctis.social>';
    const m = rawFrom.match(/^(.+?)\s*<([^>]+)>$/);
    return {
      configured: true,
      source: 'env',
      provider: 'resend',
      apiKey: process.env.RESEND_API_KEY,
      fromName: m ? m[1].trim() : 'VibeLoop',
      fromEmail: m ? m[2].trim() : rawFrom,
      maskedKey: maskSecret(process.env.RESEND_API_KEY),
    };
  }

  if (process.env.SENDGRID_API_KEY) {
    return {
      configured: true,
      source: 'env',
      provider: 'sendgrid',
      apiKey: process.env.SENDGRID_API_KEY,
      fromName: process.env.EMAIL_FROM_NAME || 'VibeLoop',
      fromEmail: process.env.EMAIL_FROM || 'invites@noctis.social',
      maskedKey: maskSecret(process.env.SENDGRID_API_KEY),
    };
  }

  if (process.env.BREVO_API_KEY) {
    return {
      configured: true,
      source: 'env',
      provider: 'brevo',
      apiKey: process.env.BREVO_API_KEY,
      fromName: process.env.EMAIL_FROM_NAME || 'VibeLoop',
      fromEmail: process.env.EMAIL_FROM || 'invites@noctis.social',
      maskedKey: maskSecret(process.env.BREVO_API_KEY),
    };
  }

  if (process.env.EMAIL_WEBHOOK_URL) {
    return {
      configured: true,
      source: 'env',
      provider: 'webhook',
      apiKey: '',
      fromName: process.env.EMAIL_FROM_NAME || 'VibeLoop',
      fromEmail: process.env.EMAIL_FROM || 'invites@noctis.social',
      webhookUrl: process.env.EMAIL_WEBHOOK_URL,
      maskedKey: maskSecret(process.env.EMAIL_WEBHOOK_URL),
    };
  }

  return {
    configured: false,
    source: 'none',
    provider: 'gmail_smtp',
    apiKey: '',
    fromName: 'VibeLoop Invites',
    fromEmail: '',
    smtpHost: 'smtp.gmail.com',
    smtpPort: 465,
    smtpUser: '',
    maskedKey: '',
  };
}

export async function dispatchEmailViaProvider(params: {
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
        'Direct Email API is not connected yet — connect Resend / SendGrid / Brevo / Webhook in Email Sender Settings, or use 1-Click Copy Rich Email / Open in Gmail or Outlook!',
    };
  }

  const displayFromName = params.senderDisplayName?.trim()
    ? `${params.senderDisplayName.trim().replace(/["<>]/g, '')} via VibeLoop`
    : cfg.fromName || 'VibeLoop';
  const fromHeader = displayFromName ? `${displayFromName} <${cfg.fromEmail}>` : cfg.fromEmail;

  // Prevent cross-domain free-webmail Reply-To mismatch (a top Gmail/Outlook BEC spam trigger on new domains)
  const fromDomain = (cfg.fromEmail.split('@')[1] || '').toLowerCase();
  const rawReply = (params.replyTo || cfg.replyTo || '').trim();
  const replyDomain = (rawReply.split('@')[1] || '').toLowerCase();
  const replyToEmail =
    rawReply && fromDomain && replyDomain === fromDomain ? rawReply : undefined;
  const entityRefId = `vl-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  try {
    if (cfg.provider === 'resend') {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromHeader,
          to: [params.toEmail],
          ...(replyToEmail ? { reply_to: replyToEmail } : {}),
          subject: params.subject,
          html: params.html,
          text: params.text,
          headers: {
            'X-Entity-Ref-ID': entityRefId,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          provider: 'resend',
          error: data?.message || data?.error || `Resend HTTP ${res.status}`,
        };
      }
      return { ok: true, provider: 'resend', messageId: data?.id };
    }

    if (cfg.provider === 'sendgrid') {
      const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [
            {
              to: [{ email: params.toEmail, ...(params.toName ? { name: params.toName } : {}) }],
            },
          ],
          from: { email: cfg.fromEmail, name: cfg.fromName || 'VibeLoop' },
          ...(replyToEmail ? { reply_to: { email: replyToEmail } } : {}),
          subject: params.subject,
          content: [
            { type: 'text/plain', value: params.text },
            { type: 'text/html', value: params.html },
          ],
        }),
      });
      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        return {
          ok: false,
          provider: 'sendgrid',
          error: errTxt.slice(0, 180) || `SendGrid HTTP ${res.status}`,
        };
      }
      return { ok: true, provider: 'sendgrid' };
    }

    if (cfg.provider === 'brevo') {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': cfg.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: cfg.fromName || 'VibeLoop', email: cfg.fromEmail },
          to: [{ email: params.toEmail, ...(params.toName ? { name: params.toName } : {}) }],
          ...(replyToEmail ? { replyTo: { email: replyToEmail } } : {}),
          subject: params.subject,
          htmlContent: params.html,
          textContent: params.text,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          provider: 'brevo',
          error: data?.message || `Brevo HTTP ${res.status}`,
        };
      }
      return { ok: true, provider: 'brevo', messageId: data?.messageId };
    }

    if (cfg.provider === 'webhook' && cfg.webhookUrl) {
      const res = await fetch(cfg.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}),
        },
        body: JSON.stringify({
          to: params.toEmail,
          toName: params.toName || null,
          fromName: cfg.fromName,
          fromEmail: cfg.fromEmail,
          replyTo: replyToEmail || null,
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
      });
      if (!res.ok) {
        return { ok: false, provider: 'webhook', error: `Webhook HTTP ${res.status}` };
      }
      return { ok: true, provider: 'webhook' };
    }

    return { ok: false, provider: cfg.provider, error: 'Unsupported email provider configuration' };
  } catch (err: any) {
    return {
      ok: false,
      provider: cfg.provider,
      error: err?.message || 'Network error dispatching email',
    };
  }
}

export interface ResendEmailEventItem {
  id: string;
  to: string[];
  subject: string;
  created_at: string;
  last_event: string;
}

export async function fetchRecentResendEvents(apiKey?: string | null): Promise<ResendEmailEventItem[]> {
  const key = (apiKey || process.env.RESEND_API_KEY || '').trim();
  if (!key) return [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'GET',
      headers: { Authorization: `Bearer ${key}` },
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const json = await res.json().catch(() => ({}));
    if (!Array.isArray(json?.data)) return [];
    return json.data.map((item: any) => ({
      id: String(item.id || ''),
      to: Array.isArray(item.to) ? item.to.map((e: any) => String(e || '').toLowerCase()) : [],
      subject: String(item.subject || ''),
      created_at: String(item.created_at || ''),
      last_event: String(item.last_event || ''),
    }));
  } catch {
    return [];
  }
}
