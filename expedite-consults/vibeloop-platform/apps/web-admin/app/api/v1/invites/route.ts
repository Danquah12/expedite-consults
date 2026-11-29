import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import {
  EmailProviderType,
  ensureSessionAccount,
  generateInviteCode,
  getEmailInviteByCode,
  getEmailProviderSettings,
  InviteKind,
  InviteTemplateTone,
  listEmailInvitesForSender,
  listPodcastEpisodes,
  mutateEmailInviteByCode,
  pushNotification,
  randomUUID,
  readDbAsync,
  saveEmailInvites,
  saveEmailProviderSettings,
  SESSION_COOKIE_NAME,
  StoredEmailInvite,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';
import {
  buildDefaultInviteDraft,
  buildExternalMailClientUrls,
  fetchRecentResendEvents,
  parsePastedRecipients,
  renderInviteEmailPayloads,
  resolveEffectiveEmailProvider,
} from '@/lib/email-service';
import { dispatchServerEmail } from '@/lib/email-smtp-server';

const VALID_KINDS: InviteKind[] = [
  'platform_join',
  'live_tv_guest',
  'live_tv_watch',
  'video_watch',
  'podcast_episode',
];

const VALID_TONES: InviteTemplateTone[] = ['vip_invite', 'press_briefing', 'creator_collab'];

function getRequestOrigin(req: NextRequest): string {
  const proto = req.headers.get('x-forwarded-proto') || 'https';
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'noctis.social';
  if (host.includes('localhost') || host.startsWith('127.0.0.1')) {
    return `http://${host}`;
  }
  return `${proto}://${host}`;
}

function sanitizeInvitePublic(inv: StoredEmailInvite) {
  return {
    code: inv.code,
    senderUsername: inv.senderUsername,
    senderDisplayName: inv.senderDisplayName,
    senderAvatarColor: inv.senderAvatarColor,
    recipientName: inv.recipientName || null,
    recipientEmailHint: inv.recipientEmail
      ? inv.recipientEmail.replace(/^(..).*(@.+)$/, '$1•••$2')
      : null,
    recipientEmailPrefill: inv.recipientEmail || '',
    inviteKind: inv.inviteKind,
    templateTone: inv.templateTone,
    subject: inv.subject,
    headline: inv.headline,
    personalMessage: inv.personalMessage,
    targetPath: inv.targetPath,
    targetLabel: inv.targetLabel,
    entityId: inv.entityId || null,
    coverImageUrl: inv.coverImageUrl || null,
    status: inv.status,
    rsvpName: inv.rsvpName || null,
    rsvpAt: inv.rsvpAt || null,
    acceptedByUsername: inv.acceptedByUsername || null,
    createdAt: inv.createdAt,
  };
}

export async function GET(req: NextRequest) {
  const db = await readDbAsync();
  const code = req.nextUrl.searchParams.get('code');

  if (code) {
    const track = req.nextUrl.searchParams.get('track') === '1';
    let inv = await getEmailInviteByCode(db, code);
    if (!inv) {
      return NextResponse.json({ error: 'Invitation not found or expired.' }, { status: 404 });
    }
    if (track && inv.status !== 'revoked') {
      const updated = await mutateEmailInviteByCode(db, code, (cur) => {
        cur.opensCount = (cur.opensCount || 0) + 1;
        if (!cur.firstOpenedAt) cur.firstOpenedAt = new Date().toISOString();
        if (cur.status === 'sent') cur.status = 'opened';
        return cur;
      });
      if (updated) inv = updated;
    }
    return NextResponse.json({ invite: sanitizeInvitePublic(inv) });
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const ensured = session ? ensureSessionAccount(db, session) : null;
  const user = ensured?.user || null;
  const profile = ensured?.profile || null;

  const ownerKey = user?.id || 'platform_default';
  const storedProvider = await getEmailProviderSettings(db, ownerKey);
  const effProvider = resolveEffectiveEmailProvider(storedProvider);

  const invites = user ? await listEmailInvitesForSender(db, user.id, 100) : [];

  // Sync real-time SMTP delivery / bounce status from Resend so typos (hard bounces) & 250 OK deliveries appear live
  if (invites.length > 0 && (effProvider.provider === 'resend' || process.env.RESEND_API_KEY)) {
    const resendKey =
      effProvider.provider === 'resend' ? effProvider.apiKey : process.env.RESEND_API_KEY;
    const resendEvents = await fetchRecentResendEvents(resendKey);
    if (resendEvents.length > 0) {
      const usedEventIds = new Set<string>();
      for (const inv of invites) {
        if (inv.deliveryChannel !== 'sent_api' || !inv.recipientEmail) continue;
        const targetEmail = inv.recipientEmail.toLowerCase();
        let matched = inv.providerMessageId
          ? resendEvents.find((ev) => ev.id === inv.providerMessageId)
          : undefined;
        if (!matched) {
          const invTs = new Date(inv.createdAt).getTime();
          matched = resendEvents.find((ev) => {
            if (usedEventIds.has(ev.id)) return false;
            if (!ev.to.includes(targetEmail)) return false;
            const evTs = new Date(ev.created_at).getTime();
            return Number.isFinite(invTs) && Number.isFinite(evTs) && Math.abs(evTs - invTs) < 180000;
          });
        }
        if (matched) {
          usedEventIds.add(matched.id);
          inv.providerMessageId = inv.providerMessageId || matched.id;
          inv.providerEvent = matched.last_event || inv.providerEvent || 'sent';
          if (matched.last_event === 'bounced' && !inv.deliveryError) {
            inv.deliveryError = 'Bounced — recipient email address does not exist or rejected mail';
          }
        }
      }
    }
  }

  const stats = {
    totalInvites: invites.length,
    totalOpened: invites.filter((i) => (i.opensCount || 0) > 0 || i.status === 'opened' || i.status === 'rsvp_yes' || i.status === 'accepted').length,
    totalRsvp: invites.filter((i) => Boolean(i.rsvpAt) || i.status === 'rsvp_yes').length,
    totalAccepted: invites.filter((i) => Boolean(i.acceptedAt) || i.status === 'accepted').length,
  };

  // Provide quick-pickable videos & podcasts so the user can invite external people to any broadcast/episode in 1 click
  const recentVideos = (db.videos || [])
    .filter((v) => v.status === 'published' && v.visibility === 'public')
    .slice(0, 20)
    .map((v) => {
      const creator = db.profiles.find((p) => p.userId === v.creatorId);
      return {
        id: v.id,
        caption: v.caption,
        broadcastMode: v.broadcastMode || 'short',
        creatorUsername: creator?.username || 'creator',
        coverImageUrl: `/api/v1/og/${encodeURIComponent(v.id)}`,
      };
    });

  const episodes = (await listPodcastEpisodes(db, user?.id || null)).slice(0, 12).map((ep) => ({
    id: ep.id,
    title: `${ep.showTitle} (Ep. ${ep.episodeNumber}): ${ep.title}`,
    creatorUsername: ep.creatorUsername,
    coverImageUrl: ep.coverUrl || null,
  }));

  const unreadCount = user
    ? (db.notifications || []).filter((n) => n.recipientId === user.id && !n.readAt).length
    : 0;

  return NextResponse.json({
    authenticated: Boolean(user),
    profile: profile
      ? {
          userId: profile.userId,
          username: profile.username,
          displayName: profile.displayName,
          avatarColor: profile.avatarColor,
          avatarUrl: profile.avatarUrl || null,
        }
      : null,
    userEmail: user?.email || null,
    unreadCount,
    providerStatus: {
      configured: effProvider.configured,
      source: effProvider.source,
      provider: effProvider.provider,
      fromName: effProvider.fromName,
      fromEmail: effProvider.fromEmail,
      replyTo: effProvider.replyTo || '',
      webhookUrl: effProvider.webhookUrl || '',
      smtpHost: effProvider.smtpHost || '',
      smtpPort: effProvider.smtpPort || 587,
      smtpUser: effProvider.smtpUser || '',
      maskedKey: effProvider.maskedKey,
    },
    stats,
    invites,
    recentVideos,
    episodes,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '');
  const db = await readDbAsync();
  const origin = String(body.origin || '').trim() || getRequestOrigin(req);

  // Public action: External invitee submits 1-click RSVP from /i/[code] (no login required!)
  if (action === 'rsvp') {
    const code = String(body.code || '').trim();
    const rsvpName = String(body.name || '').trim().slice(0, 80);
    const rsvpEmail = String(body.email || '').trim().toLowerCase().slice(0, 120);
    const rsvpNote = String(body.note || '').trim().slice(0, 280);

    if (!code || !rsvpName) {
      return NextResponse.json(
        { error: 'Please enter your name to confirm your RSVP.' },
        { status: 400 }
      );
    }

    const updated = await mutateEmailInviteByCode(db, code, (cur) => {
      if (cur.status === 'revoked') return null;
      cur.rsvpName = rsvpName;
      if (rsvpEmail) cur.rsvpEmail = rsvpEmail;
      cur.rsvpNote = rsvpNote || null;
      cur.rsvpAt = new Date().toISOString();
      if (cur.status !== 'accepted') {
        cur.status = 'rsvp_yes';
      }
      cur.opensCount = Math.max(1, cur.opensCount || 0);
      if (!cur.firstOpenedAt) cur.firstOpenedAt = cur.rsvpAt;
      return cur;
    });

    if (!updated) {
      return NextResponse.json({ error: 'Invitation not found or revoked.' }, { status: 404 });
    }

    if (updated.senderId) {
      pushNotification(db, {
        recipientId: updated.senderId,
        actorId: null,
        type: 'mention',
        entityId: updated.code,
        message: `📩 ${rsvpName}${rsvpEmail ? ` (${rsvpEmail})` : ''} RSVP'd to your email invite "${updated.headline.slice(0, 44)}"${rsvpNote ? `: "${rsvpNote.slice(0, 60)}"` : '!'}`,
      });
      await writeDbAsync(db);
    }

    return NextResponse.json({ ok: true, invite: sanitizeInvitePublic(updated) });
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const ensured = session ? ensureSessionAccount(db, session) : null;
  const user = ensured?.user || null;
  const profile = ensured?.profile || null;

  // Provider configuration actions (requires sign-in)
  if (action === 'save_provider') {
    if (!user) {
      return NextResponse.json(
        { error: 'Please sign in first to save Email Sender settings.' },
        { status: 401 }
      );
    }
    const providerRaw = String(body.provider || 'gmail_smtp') as EmailProviderType;
    const provider: EmailProviderType = [
      'gmail_smtp',
      'custom_smtp',
      'resend',
      'sendgrid',
      'brevo',
      'webhook',
    ].includes(providerRaw)
      ? providerRaw
      : 'gmail_smtp';
    const rawKey = String(body.apiKey || '').trim();
    const apiKey = provider === 'gmail_smtp' ? rawKey.replace(/\s+/g, '') : rawKey;
    const webhookUrl = String(body.webhookUrl || '').trim();
    const smtpHost =
      provider === 'gmail_smtp'
        ? 'smtp.gmail.com'
        : String(body.smtpHost || '').trim().slice(0, 140);
    const smtpPort =
      provider === 'gmail_smtp'
        ? 465
        : Number(body.smtpPort || 587) || 587;
    const smtpUser = String(body.smtpUser || body.fromEmail || '').trim().slice(0, 120);
    const fromName = String(body.fromName || profile?.displayName || 'VibeLoop Invites')
      .trim()
      .slice(0, 80);
    const fromEmail = String(
      body.fromEmail || smtpUser || (provider === 'resend' ? 'onboarding@resend.dev' : '')
    )
      .trim()
      .slice(0, 120);
    const replyTo = String(body.replyTo || user.email || '').trim().slice(0, 120);

    if (provider === 'webhook' && !webhookUrl.startsWith('http')) {
      return NextResponse.json(
        { error: 'Please provide a valid HTTPS Webhook URL.' },
        { status: 400 }
      );
    }
    if (provider === 'gmail_smtp') {
      if (!fromEmail.includes('@')) {
        return NextResponse.json(
          { error: 'Please enter your Gmail address (e.g. asiedudanquah@gmail.com).' },
          { status: 400 }
        );
      }
      if (apiKey.length < 8) {
        return NextResponse.json(
          {
            error:
              'Please enter your 16-character Google App Password (create one at myaccount.google.com/apppasswords).',
          },
          { status: 400 }
        );
      }
    } else if (provider === 'custom_smtp') {
      if (!smtpHost || !smtpUser || apiKey.length < 4) {
        return NextResponse.json(
          { error: 'Please enter your SMTP Host, Email/Username, and Password.' },
          { status: 400 }
        );
      }
    } else if (provider !== 'webhook' && apiKey.length < 8) {
      return NextResponse.json(
        { error: 'Please enter a valid Email Provider API Key.' },
        { status: 400 }
      );
    }

    const ownerKey = user.role === 'admin' ? 'platform_default' : user.id;
    const saved = {
      ownerId: ownerKey,
      provider,
      apiKey,
      fromName,
      fromEmail: provider === 'gmail_smtp' ? fromEmail : fromEmail || smtpUser,
      replyTo,
      webhookUrl,
      smtpHost,
      smtpPort,
      smtpUser: provider === 'gmail_smtp' ? fromEmail : smtpUser,
      updatedAt: new Date().toISOString(),
    };
    await saveEmailProviderSettings(db, ownerKey, saved);
    const eff = resolveEffectiveEmailProvider(saved);
    return NextResponse.json({
      saved: true,
      providerStatus: {
        configured: eff.configured,
        source: eff.source,
        provider: eff.provider,
        fromName: eff.fromName,
        fromEmail: eff.fromEmail,
        replyTo: eff.replyTo || '',
        webhookUrl: eff.webhookUrl || '',
        smtpHost: eff.smtpHost || '',
        smtpPort: eff.smtpPort || 587,
        smtpUser: eff.smtpUser || '',
        maskedKey: eff.maskedKey,
      },
    });
  }

  if (action === 'disconnect_provider') {
    if (!user) {
      return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    }
    const ownerKey = user.role === 'admin' ? 'platform_default' : user.id;
    await saveEmailProviderSettings(db, ownerKey, null);
    const eff = resolveEffectiveEmailProvider(null);
    return NextResponse.json({
      disconnected: true,
      providerStatus: {
        configured: eff.configured,
        source: eff.source,
        provider: eff.provider,
        fromName: eff.fromName,
        fromEmail: eff.fromEmail,
        replyTo: eff.replyTo || '',
        webhookUrl: eff.webhookUrl || '',
        smtpHost: eff.smtpHost || '',
        smtpPort: eff.smtpPort || 587,
        smtpUser: eff.smtpUser || '',
        maskedKey: eff.maskedKey,
      },
    });
  }

  if (action === 'revoke') {
    if (!user) {
      return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    }
    const code = String(body.code || '').trim();
    const updated = await mutateEmailInviteByCode(db, code, (cur) => {
      if (cur.senderId !== user.id && user.role !== 'admin') return null;
      cur.status = 'revoked';
      return cur;
    });
    if (!updated) {
      return NextResponse.json({ error: 'Invite not found.' }, { status: 404 });
    }
    return NextResponse.json({ revoked: true, invite: updated });
  }

  // Create & optionally dispatch Email Invitations (works for both Copy-and-Paste AND Direct Email API!)
  if (action === 'create_or_send') {
    const inviteKind: InviteKind = VALID_KINDS.includes(body.inviteKind)
      ? body.inviteKind
      : 'platform_join';
    const templateTone: InviteTemplateTone = VALID_TONES.includes(body.templateTone)
      ? body.templateTone
      : 'vip_invite';

    const senderUsername =
      profile?.username || String(body.senderUsername || 'vibeloop_host').replace(/^@/, '').slice(0, 32);
    const senderDisplayName =
      profile?.displayName || String(body.senderDisplayName || senderUsername).slice(0, 64);
    const senderAvatarColor = profile?.avatarColor || '#7466F5';

    const defaults = buildDefaultInviteDraft({
      inviteKind,
      templateTone,
      senderDisplayName,
      senderUsername,
      entityTitle: body.entityTitle ? String(body.entityTitle) : undefined,
      targetPath: body.targetPath ? String(body.targetPath) : undefined,
    });

    const subject = String(body.subject || defaults.subject).trim().slice(0, 180);
    const headline = String(body.headline || defaults.headline).trim().slice(0, 180);
    const personalMessage = String(body.personalMessage || defaults.personalMessage)
      .trim()
      .slice(0, 2400);
    const targetPath = String(body.targetPath || defaults.targetPath).trim().slice(0, 500);
    const targetLabel = String(body.targetLabel || defaults.targetLabel).trim().slice(0, 90);
    const entityId = body.entityId ? String(body.entityId).slice(0, 80) : null;
    const coverImageUrl = body.coverImageUrl ? String(body.coverImageUrl).slice(0, 500) : null;
    const mode: 'prepare_copy' | 'mail_client' | 'send_direct' =
      body.mode === 'send_direct'
        ? 'send_direct'
        : body.mode === 'mail_client'
        ? 'mail_client'
        : 'prepare_copy';

    const rawRecipientsText = String(body.recipientsText || '');
    const parsedRecipients = parsePastedRecipients(rawRecipientsText);

    if (mode === 'send_direct' && parsedRecipients.length === 0) {
      return NextResponse.json(
        {
          error:
            'Paste at least one recipient email address in the "To" box to send directly, or click "Copy Rich Email" / "Copy Text" to paste anywhere!',
        },
        { status: 400 }
      );
    }

    const batchId = `batch-${randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    const recipientEntries =
      parsedRecipients.length > 0
        ? parsedRecipients
        : [{ email: '', name: null }];

    const ownerKey = user?.id || 'platform_default';
    const storedProvider = await getEmailProviderSettings(db, ownerKey);
    const effProvider = resolveEffectiveEmailProvider(storedProvider);

    const createdInvites: StoredEmailInvite[] = [];
    const deliveryResults: Array<{
      email: string;
      code: string;
      inviteUrl: string;
      sent: boolean;
      error?: string;
    }> = [];

    const rawPreferred = String(body.preferredCode || '').trim().toLowerCase();
    const validPreferred =
      /^vl-[a-z0-9]{6,14}$/.test(rawPreferred) && !(await getEmailInviteByCode(db, rawPreferred))
        ? rawPreferred
        : '';

    for (let idx = 0; idx < recipientEntries.length; idx++) {
      const rec = recipientEntries[idx];
      const code = idx === 0 && validPreferred ? validPreferred : generateInviteCode();
      const channel: StoredEmailInvite['deliveryChannel'] =
        mode === 'send_direct'
          ? 'sent_api'
          : mode === 'mail_client'
          ? 'mail_client'
          : body.copyFormat === 'plain'
          ? 'copied_text'
          : 'copied_rich';

      const inv: StoredEmailInvite = {
        id: `inv-${randomUUID()}`,
        code,
        batchId,
        senderId: user?.id || null,
        senderUsername,
        senderDisplayName,
        senderAvatarColor,
        senderEmail: user?.email || null,
        recipientEmail: rec.email || null,
        recipientName: rec.name || null,
        inviteKind,
        templateTone,
        subject,
        headline,
        personalMessage,
        targetPath,
        targetLabel,
        entityId,
        coverImageUrl,
        deliveryChannel: channel,
        providerUsed:
          mode === 'send_direct'
            ? effProvider.provider
            : body.mailClientName
            ? String(body.mailClientName).slice(0, 32)
            : 'clipboard',
        status: 'sent',
        opensCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      const rendered = renderInviteEmailPayloads({
        origin,
        inviteCode: code,
        recipientName: rec.name,
        senderDisplayName,
        senderUsername,
        inviteKind,
        templateTone,
        subject,
        headline,
        personalMessage,
        targetPath,
        targetLabel,
        coverImageUrl,
        includeTrackingPixel: false,
      });

      if (mode === 'send_direct' && rec.email) {
        const res = await dispatchServerEmail({
          providerConfig: effProvider,
          toEmail: rec.email,
          toName: rec.name,
          senderDisplayName,
          subject: rendered.subject,
          html: rendered.fullHtml,
          text: rendered.plainText,
          replyTo: effProvider.replyTo || undefined,
        });
        if (res.messageId) {
          inv.providerMessageId = res.messageId;
        }
        inv.providerEvent = res.ok ? 'sent' : 'failed';
        if (!res.ok) {
          inv.deliveryError = res.error || 'Failed to send';
        }
        deliveryResults.push({
          email: rec.email,
          code,
          inviteUrl: rendered.inviteUrl,
          sent: res.ok,
          error: res.error,
        });
      } else {
        deliveryResults.push({
          email: rec.email || 'universal-copy-link',
          code,
          inviteUrl: rendered.inviteUrl,
          sent: mode !== 'send_direct',
        });
      }

      createdInvites.push(inv);
    }

    await saveEmailInvites(db, createdInvites);

    const primaryInvite = createdInvites[0];
    const primaryRendered = renderInviteEmailPayloads({
      origin,
      inviteCode: primaryInvite.code,
      recipientName: parsedRecipients.length === 1 ? parsedRecipients[0].name : null,
      senderDisplayName,
      senderUsername,
      inviteKind,
      templateTone,
      subject,
      headline,
      personalMessage,
      targetPath,
      targetLabel,
      coverImageUrl,
      includeTrackingPixel: true,
    });

    const mailClientUrls = buildExternalMailClientUrls({
      recipients: parsedRecipients.map((r) => r.email),
      subject: primaryRendered.subject,
      plainText: primaryRendered.plainText,
    });

    const sentSuccessCount = deliveryResults.filter((d) => d.sent).length;

    return NextResponse.json({
      ok: mode !== 'send_direct' || sentSuccessCount > 0,
      mode,
      sentCount: mode === 'send_direct' ? sentSuccessCount : createdInvites.length,
      totalRecipients: parsedRecipients.length,
      primaryCode: primaryInvite.code,
      inviteUrl: primaryRendered.inviteUrl,
      subject: primaryRendered.subject,
      plainText: primaryRendered.plainText,
      clipboardHtml: primaryRendered.clipboardHtml,
      fullHtml: primaryRendered.fullHtml,
      mailClientUrls,
      deliveryResults,
      invites: createdInvites,
      error:
        mode === 'send_direct' && sentSuccessCount === 0
          ? deliveryResults[0]?.error || 'Direct email provider returned an error.'
          : undefined,
    });
  }

  return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
}
