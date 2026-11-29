'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildDefaultInviteDraft,
  buildExternalMailClientUrls,
  parsePastedRecipients,
  renderInviteEmailPayloads,
} from '@/lib/email-service';
import type { EmailProviderType, InviteKind, InviteTemplateTone } from '@/lib/server-db';
import { ActivityBackgroundBar } from './PlatformBackgroundPicker';

export interface EmailInvitePreset {
  inviteKind: InviteKind;
  entityTitle?: string;
  targetPath?: string;
  entityId?: string | null;
  coverImageUrl?: string | null;
  senderUsername?: string;
  senderDisplayName?: string;
}

function makeClientInviteCode(): string {
  const alphabet = '23456789abcdefghjkmnpqrstuvwxyz';
  let out = 'vl-';
  for (let i = 0; i < 8; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function copyRichHtmlAndPlainSync(html: string, plainText: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plainText], { type: 'text/plain' }),
      });
      return navigator.clipboard
        .write([item])
        .then(() => true)
        .catch(() => fallbackDomRichCopy(html, plainText));
    } catch {
      return Promise.resolve(fallbackDomRichCopy(html, plainText));
    }
  }
  return Promise.resolve(fallbackDomRichCopy(html, plainText));
}

function fallbackDomRichCopy(html: string, plainText: string): boolean {
  try {
    const holder = document.createElement('div');
    holder.contentEditable = 'true';
    holder.style.position = 'fixed';
    holder.style.left = '-9999px';
    holder.style.top = '0';
    holder.style.opacity = '0';
    holder.innerHTML = html;
    document.body.appendChild(holder);

    const range = document.createRange();
    range.selectNodeContents(holder);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    const ok = document.execCommand('copy');
    sel?.removeAllRanges();
    document.body.removeChild(holder);
    if (ok) return true;
  } catch {}
  try {
    navigator.clipboard?.writeText(plainText);
    return true;
  } catch {
    return false;
  }
}

const KIND_OPTIONS: Array<{ id: InviteKind; label: string; desc: string }> = [
  {
    id: 'platform_join',
    label: '✨ Join VibeLoop',
    desc: 'Invite friends, colleagues, or creators outside VibeLoop',
  },
  {
    id: 'live_tv_guest',
    label: '🎙️ Live TV Guest Pass',
    desc: 'Dial external guests straight into your Live TV Studio',
  },
  {
    id: 'live_tv_watch',
    label: '📺 Live Broadcast & Press',
    desc: 'Invite viewers & journalists to watch + submit live Q&A',
  },
  {
    id: 'video_watch',
    label: '🎬 Share HD Video',
    desc: 'Send a recorded TV broadcast or clip via email card',
  },
  {
    id: 'podcast_episode',
    label: '🎧 Podcast Episode',
    desc: 'Invite external listeners or guests to your podcast',
  },
];

const TONE_OPTIONS: Array<{ id: InviteTemplateTone; label: string }> = [
  { id: 'vip_invite', label: '🌟 Friendly VIP Invite' },
  { id: 'press_briefing', label: '📰 Press / Executive Briefing' },
  { id: 'creator_collab', label: '🎬 Creator / Guest Collab' },
];

export function EmailInviteStudio({
  preset,
  compact = false,
  onNotify,
}: {
  preset?: EmailInvitePreset | null;
  compact?: boolean;
  onNotify?: (msg: string) => void;
}) {
  const [origin, setOrigin] = useState('https://noctis.social');
  const [inviteCode, setInviteCode] = useState<string>('vl-invite01');
  const [authenticated, setAuthenticated] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [providerStatus, setProviderStatus] = useState<any>({
    configured: false,
    provider: 'gmail_smtp',
    fromName: 'VibeLoop Invites',
    fromEmail: '',
    smtpHost: 'smtp.gmail.com',
    smtpPort: 465,
    smtpUser: '',
    maskedKey: '',
  });
  const [stats, setStats] = useState({
    totalInvites: 0,
    totalOpened: 0,
    totalRsvp: 0,
    totalAccepted: 0,
  });
  const [history, setHistory] = useState<any[]>([]);
  const [recentVideos, setRecentVideos] = useState<any[]>([]);
  const [episodes, setEpisodes] = useState<any[]>([]);

  // Composer State
  const [inviteKind, setInviteKind] = useState<InviteKind>(preset?.inviteKind || 'platform_join');
  const [templateTone, setTemplateTone] = useState<InviteTemplateTone>('vip_invite');
  const [recipientsText, setRecipientsText] = useState('');
  const [entityTitle, setEntityTitle] = useState(preset?.entityTitle || '');
  const [targetPath, setTargetPath] = useState(preset?.targetPath || '/auth');
  const [entityId, setEntityId] = useState<string | null>(preset?.entityId || null);
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(preset?.coverImageUrl || null);

  const [subject, setSubject] = useState('');
  const [headline, setHeadline] = useState('');
  const [personalMessage, setPersonalMessage] = useState('');
  const [targetLabel, setTargetLabel] = useState('');
  const [customEdited, setCustomEdited] = useState(false);

  const [previewMode, setPreviewMode] = useState<'visual' | 'plain'>('visual');
  const [statusBanner, setStatusBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [sendingDirect, setSendingDirect] = useState(false);

  // Provider Config Drawer State
  const [showProviderDrawer, setShowProviderDrawer] = useState(false);
  const [provType, setProvType] = useState<EmailProviderType>('gmail_smtp');
  const [provApiKey, setProvApiKey] = useState('');
  const [provFromName, setProvFromName] = useState('VibeLoop Invites');
  const [provFromEmail, setProvFromEmail] = useState('');
  const [provReplyTo, setProvReplyTo] = useState('');
  const [provWebhookUrl, setProvWebhookUrl] = useState('');
  const [provSmtpHost, setProvSmtpHost] = useState('smtp.office365.com');
  const [provSmtpPort, setProvSmtpPort] = useState('587');
  const [provSmtpUser, setProvSmtpUser] = useState('');
  const [savingProv, setSavingProv] = useState(false);

  const announce = useCallback(
    (msg: string, kind: 'ok' | 'err' = 'ok') => {
      setStatusBanner({ kind, text: msg });
      onNotify?.(msg);
    },
    [onNotify]
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
      setInviteCode(makeClientInviteCode());
    }
  }, []);

  const loadHubData = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/invites', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      if (data.profile) setProfile(data.profile);
      if (data.providerStatus) {
        setProviderStatus(data.providerStatus);
        setProvType(data.providerStatus.provider || 'gmail_smtp');
        setProvFromName(data.providerStatus.fromName || data.profile?.displayName || 'VibeLoop Invites');
        setProvFromEmail(data.providerStatus.fromEmail || data.userEmail || '');
        setProvReplyTo(data.providerStatus.replyTo || data.userEmail || '');
        setProvWebhookUrl(data.providerStatus.webhookUrl || '');
        setProvSmtpHost(data.providerStatus.smtpHost || 'smtp.office365.com');
        setProvSmtpPort(String(data.providerStatus.smtpPort || 587));
        setProvSmtpUser(data.providerStatus.smtpUser || data.providerStatus.fromEmail || data.userEmail || '');
      }
      if (data.stats) setStats(data.stats);
      if (Array.isArray(data.invites)) setHistory(data.invites);
      if (Array.isArray(data.recentVideos)) setRecentVideos(data.recentVideos);
      if (Array.isArray(data.episodes)) setEpisodes(data.episodes);
    } catch {}
  }, []);

  useEffect(() => {
    loadHubData();
  }, [loadHubData]);

  // Sync preset when opened in modal for a specific broadcast/video/podcast/room
  useEffect(() => {
    if (!preset) return;
    setInviteKind(preset.inviteKind);
    setEntityTitle(preset.entityTitle || '');
    setTargetPath(preset.targetPath || '/auth');
    setEntityId(preset.entityId || null);
    setCoverImageUrl(preset.coverImageUrl || null);
    setCustomEdited(false);
    setInviteCode(makeClientInviteCode());
  }, [preset]);

  const senderUsername =
    profile?.username || preset?.senderUsername || 'vibeloop_creator';
  const senderDisplayName =
    profile?.displayName || preset?.senderDisplayName || `@${senderUsername}`;

  // Auto-populate smart template whenever kind/tone/sender/entity changes (unless manually customized)
  useEffect(() => {
    if (customEdited) return;
    const draft = buildDefaultInviteDraft({
      inviteKind,
      templateTone,
      senderDisplayName,
      senderUsername,
      entityTitle: entityTitle || undefined,
      targetPath: targetPath || undefined,
    });
    setSubject(draft.subject);
    setHeadline(draft.headline);
    setPersonalMessage(draft.personalMessage);
    setTargetLabel(draft.targetLabel);
    if (!preset?.targetPath) {
      setTargetPath(draft.targetPath);
    }
  }, [
    inviteKind,
    templateTone,
    senderDisplayName,
    senderUsername,
    entityTitle,
    targetPath,
    customEdited,
    preset?.targetPath,
  ]);

  const parsedRecipients = useMemo(
    () => parsePastedRecipients(recipientsText),
    [recipientsText]
  );

  const liveRendered = useMemo(
    () =>
      renderInviteEmailPayloads({
        origin,
        inviteCode,
        recipientName: parsedRecipients.length === 1 ? parsedRecipients[0].name : null,
        senderDisplayName,
        senderUsername,
        inviteKind,
        templateTone,
        subject: subject || 'You are invited to VibeLoop',
        headline: headline || 'Join VibeLoop',
        personalMessage: personalMessage || 'Click below to open your invitation.',
        targetPath: targetPath || '/auth',
        targetLabel: targetLabel || 'Open Invitation on VibeLoop →',
        coverImageUrl,
        includeTrackingPixel: true,
      }),
    [
      origin,
      inviteCode,
      parsedRecipients,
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
    ]
  );

  const mailClientUrls = useMemo(
    () =>
      buildExternalMailClientUrls({
        recipients: parsedRecipients.map((r) => r.email),
        subject: liveRendered.subject,
        plainText: liveRendered.plainText,
      }),
    [parsedRecipients, liveRendered.subject, liveRendered.plainText]
  );

  const persistInviteBatch = async (opts: {
    mode: 'prepare_copy' | 'mail_client' | 'send_direct';
    copyFormat?: 'rich' | 'plain';
    mailClientName?: string;
    codeToSave: string;
  }) => {
    const res = await fetch('/api/v1/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_or_send',
        origin,
        preferredCode: opts.codeToSave,
        mode: opts.mode,
        copyFormat: opts.copyFormat,
        mailClientName: opts.mailClientName,
        recipientsText,
        inviteKind,
        templateTone,
        entityTitle,
        subject: liveRendered.subject,
        headline,
        personalMessage,
        targetPath,
        targetLabel,
        entityId,
        coverImageUrl,
        senderUsername,
        senderDisplayName,
      }),
    });
    const data = await res.json().catch(() => ({}));
    loadHubData();
    return { ok: res.ok && data.ok !== false, data };
  };

  const handleCopyRichEmail = async () => {
    const codeUsed = inviteCode;
    const copied = await copyRichHtmlAndPlainSync(
      liveRendered.clipboardHtml,
      liveRendered.plainText
    );
    setInviteCode(makeClientInviteCode());
    persistInviteBatch({
      mode: 'prepare_copy',
      copyFormat: 'rich',
      codeToSave: codeUsed,
    }).catch(() => {});

    if (copied) {
      announce(
        `📋 Rich Visual Email Card copied! Paste (Ctrl+V / Cmd+V) directly into Gmail, Outlook, Yahoo, or Apple Mail — tracked link: ${origin}/i/${codeUsed}`
      );
    } else {
      announce('Could not access clipboard — select and copy from the preview box on the right.', 'err');
    }
  };

  const handleCopyPlainText = async () => {
    const codeUsed = inviteCode;
    try {
      await navigator.clipboard.writeText(liveRendered.plainText);
    } catch {
      fallbackDomRichCopy(liveRendered.plainText, liveRendered.plainText);
    }
    setInviteCode(makeClientInviteCode());
    persistInviteBatch({
      mode: 'prepare_copy',
      copyFormat: 'plain',
      codeToSave: codeUsed,
    }).catch(() => {});
    announce(
      `📄 Plain-Text Invite + Tracked Link (${origin}/i/${codeUsed}) copied! Ready to paste into any email, SMS, LinkedIn, or WhatsApp.`
    );
  };

  const handleCopyInviteLinkOnly = async () => {
    const codeUsed = inviteCode;
    const url = `${origin}/i/${codeUsed}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {}
    setInviteCode(makeClientInviteCode());
    persistInviteBatch({
      mode: 'prepare_copy',
      copyFormat: 'plain',
      codeToSave: codeUsed,
    }).catch(() => {});
    announce(`🔗 Tracked Invite Link copied: ${url}`);
  };

  const handleOpenMailClient = (
    clientLabel: string,
    clientKey: string,
    targetUrl: string
  ) => {
    const codeUsed = inviteCode;
    if (clientKey === 'mailto') {
      window.location.href = targetUrl;
    } else {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
    // Also copy the Rich HTML card to clipboard automatically so they can optionally Ctrl+V the visual card!
    copyRichHtmlAndPlainSync(liveRendered.clipboardHtml, liveRendered.plainText).catch(() => {});
    setInviteCode(makeClientInviteCode());
    persistInviteBatch({
      mode: 'mail_client',
      mailClientName: clientKey,
      codeToSave: codeUsed,
    }).catch(() => {});
    announce(
      `📨 Opened ${clientLabel} with ${
        parsedRecipients.length > 0
          ? `${parsedRecipients.length} recipient(s) + subject + invite pre-filled`
          : 'subject + invite pre-filled'
      } (Rich Visual Card also copied if you want to paste it!)`
    );
  };

  const handleSendDirectApi = async () => {
    if (parsedRecipients.length === 0) {
      announce(
        'Paste at least one external email address in the "To:" box first — or use "📋 Copy Rich Email Card" below to paste anywhere!',
        'err'
      );
      return;
    }
    if (!providerStatus.configured) {
      setShowProviderDrawer(true);
      announce(
        '💡 No setup needed if you click "📨 Open in Gmail ↗" or "📋 Copy Rich Email Card" right above! Or connect Gmail (App Password) / Work SMTP / Resend below for 1-click automated delivery.',
        'ok'
      );
      return;
    }
    setSendingDirect(true);
    try {
      const codeUsed = inviteCode;
      setInviteCode(makeClientInviteCode());
      const { ok, data } = await persistInviteBatch({
        mode: 'send_direct',
        codeToSave: codeUsed,
      });
      if (!ok) {
        announce(data?.error || 'Direct email send failed — check your Email Sender settings.', 'err');
        return;
      }
      const sentCodes = new Set(
        Array.isArray(data?.invites) ? data.invites.map((i: any) => i.code) : [codeUsed]
      );
      const targetListLabel = parsedRecipients
        .map((r) => r.email)
        .slice(0, 3)
        .join(', ');
      announce(
        `📨 Dispatched ${data.sentCount} personal-note invitation(s) to ${targetListLabel}${
          parsedRecipients.length > 3 ? ` +${parsedRecipients.length - 3} more` : ''
        } — checking live recipient mail server status...`
      );
      setRecipientsText('');

      setTimeout(async () => {
        try {
          const checkRes = await fetch('/api/v1/invites', { cache: 'no-store' });
          if (!checkRes.ok) return;
          const checkJson = await checkRes.json();
          if (Array.isArray(checkJson.invites)) {
            setHistory(checkJson.invites);
            const justSent = checkJson.invites.filter((i: any) => sentCodes.has(i.code));
            const bounced = justSent.filter((i: any) => i.providerEvent === 'bounced');
            const delivered = justSent.filter((i: any) => i.providerEvent === 'delivered');
            if (bounced.length > 0) {
              announce(
                `❌ Hard Bounce from recipient mail server for: ${bounced
                  .map((b: any) => b.recipientEmail)
                  .join(', ')} — that email address does not exist (please check spelling and resend)!`,
                'err'
              );
            } else if (delivered.length > 0) {
              announce(
                `✅ Mail server accepted (250 OK Delivered) for ${delivered
                  .map((d: any) => d.recipientEmail)
                  .join(', ')}! On a recipient's first email from @noctis.social, check Gmail "☰ Menu → Spam" once and tap "Report not spam" (or use "📨 Open in Gmail ↗" to send straight from your personal Gmail).`
              );
            }
          }
        } catch {}
      }, 4500);
    } finally {
      setSendingDirect(false);
    }
  };

  const handleSaveProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProv(true);
    try {
      const res = await fetch('/api/v1/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_provider',
          provider: provType,
          apiKey: provApiKey,
          fromName: provFromName,
          fromEmail: provType === 'custom_smtp' ? provFromEmail || provSmtpUser : provFromEmail,
          replyTo: provReplyTo,
          webhookUrl: provWebhookUrl,
          smtpHost: provSmtpHost,
          smtpPort: Number(provSmtpPort || 587),
          smtpUser: provType === 'gmail_smtp' ? provFromEmail : provSmtpUser || provFromEmail,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        announce(data.error || 'Could not save Email Sender settings.', 'err');
        return;
      }
      setProviderStatus(data.providerStatus);
      setProvApiKey('');
      setShowProviderDrawer(false);
      announce(`✓ Connected ${provType.replace('_', ' ').toUpperCase()} Direct Email Sender (${data.providerStatus?.fromEmail || provFromEmail})!`);
    } finally {
      setSavingProv(false);
    }
  };

  const handleDisconnectProvider = async () => {
    setSavingProv(true);
    try {
      const res = await fetch('/api/v1/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'disconnect_provider' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.providerStatus) {
        setProviderStatus(data.providerStatus);
        setProvApiKey('');
        announce(
          data.providerStatus.configured
            ? `✓ Switched back to built-in ${data.providerStatus.fromEmail} sender!`
            : '✓ Cleared saved Email Sender settings.'
        );
      }
    } finally {
      setSavingProv(false);
    }
  };

  const removeRecipientChip = (emailToRemove: string) => {
    const remaining = parsedRecipients.filter((r) => r.email !== emailToRemove);
    setRecipientsText(
      remaining.map((r) => (r.name ? `${r.name} <${r.email}>` : r.email)).join(', ')
    );
  };

  const handleRevoke = async (code: string) => {
    const res = await fetch('/api/v1/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'revoke', code }),
    });
    if (res.ok) {
      announce(`Revoked invite ${code}.`);
      loadHubData();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Compact one-line summary (full-page hub) */}
      {!compact && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 18,
            fontSize: 13,
            color: '#94A3B8',
            fontWeight: 700,
          }}
        >
          <span>
            <strong style={{ color: '#9D95FF' }}>{stats.totalInvites}</strong> invites sent
          </span>
          <span>
            <strong style={{ color: '#38BDF8' }}>{stats.totalOpened}</strong> opened
          </span>
          <span>
            <strong style={{ color: '#21C9B7' }}>{stats.totalRsvp}</strong> RSVPs
          </span>
          <span>
            <strong style={{ color: '#86EFAC' }}>{stats.totalAccepted}</strong> joined
          </span>
        </div>
      )}

      {statusBanner && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 12,
            background:
              statusBanner.kind === 'ok'
                ? 'rgba(33, 201, 183, 0.14)'
                : 'rgba(244, 63, 94, 0.15)',
            border:
              statusBanner.kind === 'ok'
                ? '1px solid rgba(33, 201, 183, 0.5)'
                : '1px solid rgba(244, 63, 94, 0.5)',
            color: statusBanner.kind === 'ok' ? '#99F6E4' : '#FDA4AF',
            fontSize: 13,
            fontWeight: 700,
            lineHeight: 1.5,
          }}
        >
          {statusBanner.text}
        </div>
      )}

      {/* Main 2-Column Composer + Live Preview */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: compact ? '1fr' : 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: 20,
          alignItems: 'start',
        }}
      >
        {/* LEFT: COPY-PASTE RECIPIENTS & INVITE COMPOSER */}
        <div
          style={{
            padding: 20,
            borderRadius: 18,
            background: '#1C2030',
            border: '1px solid #2E354D',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 900, color: '#FAFAFA' }}>
              ✉️ Invite someone
            </div>
            <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 3 }}>
              Invite anyone by email.
            </div>
          </div>

          {/* 1. Invite Purpose Selector */}
          <div>
            <label style={labelStyle}>What are you inviting them to?</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {KIND_OPTIONS.map((k) => {
                const active = inviteKind === k.id;
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => {
                      setInviteKind(k.id);
                      setCustomEdited(false);
                      if (k.id === 'platform_join') {
                        setTargetPath('/auth');
                        setCoverImageUrl(null);
                      } else if (k.id === 'live_tv_guest' || k.id === 'live_tv_watch') {
                        if (!preset?.targetPath) setTargetPath('/live');
                      } else if (k.id === 'video_watch' && recentVideos[0]) {
                        const v = recentVideos[0];
                        setEntityId(v.id);
                        setEntityTitle(v.caption.slice(0, 90));
                        setTargetPath(`/v/${encodeURIComponent(v.id)}`);
                        setCoverImageUrl(v.coverImageUrl);
                      } else if (k.id === 'podcast_episode' && episodes[0]) {
                        const ep = episodes[0];
                        setEntityId(ep.id);
                        setEntityTitle(ep.title);
                        setTargetPath(`/podcasts?ep=${encodeURIComponent(ep.id)}`);
                        setCoverImageUrl(ep.coverImageUrl);
                      }
                    }}
                    style={{
                      padding: '7px 12px',
                      borderRadius: 999,
                      border: active ? '1.5px solid #7466F5' : '1px solid #343C56',
                      background: active ? 'rgba(116,102,245,0.2)' : '#121624',
                      color: active ? '#E0E7FF' : '#CBD5E1',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {k.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content Picker when Video or Podcast is chosen */}
          {inviteKind === 'video_watch' && recentVideos.length > 0 && !preset?.entityId && (
            <div>
              <label style={labelStyle}>Select Broadcast / Video to Feature in Email</label>
              <select
                value={entityId || ''}
                onChange={(e) => {
                  const chosen = recentVideos.find((v) => v.id === e.target.value);
                  if (chosen) {
                    setEntityId(chosen.id);
                    setEntityTitle(chosen.caption.slice(0, 90));
                    setTargetPath(`/v/${encodeURIComponent(chosen.id)}`);
                    setCoverImageUrl(chosen.coverImageUrl);
                    setCustomEdited(false);
                  }
                }}
                style={inputStyle}
              >
                {recentVideos.map((v) => (
                  <option key={v.id} value={v.id}>
                    @{v.creatorUsername} — {v.caption.slice(0, 72)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {inviteKind === 'podcast_episode' && episodes.length > 0 && !preset?.entityId && (
            <div>
              <label style={labelStyle}>Select Podcast Episode to Feature in Email</label>
              <select
                value={entityId || ''}
                onChange={(e) => {
                  const chosen = episodes.find((ep) => ep.id === e.target.value);
                  if (chosen) {
                    setEntityId(chosen.id);
                    setEntityTitle(chosen.title);
                    setTargetPath(`/podcasts?ep=${encodeURIComponent(chosen.id)}`);
                    setCoverImageUrl(chosen.coverImageUrl);
                    setCustomEdited(false);
                  }
                }}
                style={inputStyle}
              >
                {episodes.map((ep) => (
                  <option key={ep.id} value={ep.id}>
                    {ep.title.slice(0, 84)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 2. Copy & Paste External Emails Box */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 5,
              }}
            >
              <label style={{ ...labelStyle, marginBottom: 0 }}>
                Who are you inviting? (paste emails — optional)
              </label>
              {parsedRecipients.length > 0 && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        parsedRecipients.map((r) => r.email).join(', ')
                      );
                      announce(
                        `📋 Copied ${parsedRecipients.length} clean email address(es) for your To/BCC field!`
                      );
                    }}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: '1px solid #38BDF8',
                      background: 'rgba(56,189,248,0.14)',
                      color: '#7DD3FC',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    📋 Copy {parsedRecipients.length} Clean Email(s)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecipientsText('')}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: '1px solid #343C56',
                      background: 'transparent',
                      color: '#94A3B8',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            <textarea
              rows={3}
              value={recipientsText}
              onChange={(e) => setRecipientsText(e.target.value)}
              placeholder={`Copy & paste emails from Outlook, Gmail, Excel, or Sheets:\ne.g. Jane Doe <jane@bbc.com>, producer@nytimes.com, alex@company.org`}
              style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
            />

            {parsedRecipients.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {parsedRecipients.slice(0, 24).map((r) => (
                  <span
                    key={r.email}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: 'rgba(33,201,183,0.14)',
                      border: '1px solid rgba(33,201,183,0.4)',
                      color: '#99F6E4',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {r.name ? `${r.name} (${r.email})` : r.email}
                    <button
                      type="button"
                      onClick={() => removeRecipientChip(r.email)}
                      aria-label={`Remove ${r.email}`}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#99F6E4',
                        cursor: 'pointer',
                        padding: 0,
                        fontWeight: 900,
                      }}
                    >
                      ×
                    </button>
                  </span>
                ))}
                {parsedRecipients.length > 24 && (
                  <span style={{ fontSize: 11, color: '#94A3B8', alignSelf: 'center' }}>
                    +{parsedRecipients.length - 24} more
                  </span>
                )}
              </div>
            )}
          </div>

          <details
            style={{
              borderRadius: 12,
              border: '1px solid #2E3650',
              background: '#161A29',
              padding: '10px 14px',
            }}
          >
            <summary
              style={{ cursor: 'pointer', fontSize: 13, fontWeight: 800, color: '#CBD5E1' }}
            >
              ✏️ Customize message &amp; banner (optional)
            </summary>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 12 }}>
          <ActivityBackgroundBar
            title="🖼️ Invitation Card Banner / Platform Background"
            subtitle="Click Expedite Consults LLC to feature it inside your Rich Email Card & across VibeLoop"
            compact={true}
            onSelectImageUrl={(url) => {
              setCoverImageUrl(url);
            }}
          />

          {/* 3. Tone & Custom Message */}
          <div>
            <label style={labelStyle}>Email tone & personal message</label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              {TONE_OPTIONS.map((t) => {
                const active = templateTone === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTemplateTone(t.id);
                      setCustomEdited(false);
                    }}
                    style={{
                      padding: '6px 11px',
                      borderRadius: 8,
                      border: active ? '1px solid #21C9B7' : '1px solid #343C56',
                      background: active ? 'rgba(33,201,183,0.16)' : '#121624',
                      color: active ? '#5EEAD4' : '#CBD5E1',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              <input
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setCustomEdited(true);
                }}
                placeholder="Email Subject Line"
                style={{ ...inputStyle, flex: 1 }}
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(liveRendered.subject);
                  announce('📋 Email Subject Line copied!');
                }}
                style={{
                  padding: '0 12px',
                  borderRadius: 10,
                  border: '1px solid #343C56',
                  background: '#121624',
                  color: '#CBD5E1',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                Copy Subject
              </button>
            </div>

            <input
              value={headline}
              onChange={(e) => {
                setHeadline(e.target.value);
                setCustomEdited(true);
              }}
              placeholder="Card Headline"
              style={{ ...inputStyle, marginBottom: 8 }}
            />

            <textarea
              rows={4}
              value={personalMessage}
              onChange={(e) => {
                setPersonalMessage(e.target.value);
                setCustomEdited(true);
              }}
              placeholder="Personal note to include in the invitation..."
              style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
            />
          </div>
            </div>
          </details>

          {/* PRIMARY COPY & PASTE + SEND ACTION DECK */}
          <div
            style={{
              padding: 14,
              borderRadius: 14,
              background: '#121624',
              border: '1px solid #2E3650',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 900, color: '#A5B4FC', letterSpacing: 0.4 }}>
                SEND YOUR INVITE
              </div>
              <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                Open it in Gmail, or copy the card and paste it into any email.
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                onClick={handleCopyRichEmail}
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: 'none',
                  background: '#7466F5',
                  color: '#FFFFFF',
                  fontWeight: 900,
                  fontSize: 13,
                  cursor: 'pointer',
                  boxShadow: '0 8px 22px rgba(116,102,245,0.35)',
                }}
              >
                📋 Copy Rich Email Card
              </button>

              <button
                type="button"
                onClick={handleCopyPlainText}
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: '1px solid #21C9B7',
                  background: 'rgba(33,201,183,0.16)',
                  color: '#5EEAD4',
                  fontWeight: 900,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                📄 Copy Text + Link
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button
                type="button"
                onClick={() =>
                  handleOpenMailClient('Gmail Web', 'gmail_web', mailClientUrls.gmailWebUrl)
                }
                style={{
                  ...mailChipBtnStyle,
                  border: '1.5px solid #21C9B7',
                  background: 'rgba(33,201,183,0.18)',
                  color: '#99F6E4',
                  fontWeight: 900,
                }}
              >
                📨 Open in Gmail ↗
              </button>
              <button type="button" onClick={handleCopyInviteLinkOnly} style={mailChipBtnStyle}>
                🔗 Copy Invite Link
              </button>
            </div>
            <details style={{ fontSize: 12, color: '#94A3B8' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700 }}>More ways to send</summary>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              <button
                type="button"
                onClick={() =>
                  handleOpenMailClient('Outlook Web', 'outlook_web', mailClientUrls.outlookWebUrl)
                }
                style={mailChipBtnStyle}
              >
                📨 Open in Outlook ↗
              </button>
              <button
                type="button"
                onClick={() =>
                  handleOpenMailClient('Yahoo Mail', 'yahoo_web', mailClientUrls.yahooWebUrl)
                }
                style={mailChipBtnStyle}
              >
                📨 Yahoo Mail ↗
              </button>
              <button
                type="button"
                onClick={() =>
                  handleOpenMailClient('Default Mail App', 'mailto', mailClientUrls.mailtoUrl)
                }
                style={mailChipBtnStyle}
              >
                ✉️ Mail App ↗
              </button>
              </div>
            </details>

            {/* Direct Server-to-Server Email API / Gmail SMTP Row (advanced, collapsed unless already set up) */}
            <details open={providerStatus.configured}>
              <summary
                style={{ cursor: 'pointer', fontSize: 12, fontWeight: 700, color: '#94A3B8' }}
              >
                Advanced: send directly from VibeLoop
              </summary>
            <div
              style={{
                borderTop: '1px solid #262E45',
                paddingTop: 10,
                marginTop: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <button
                type="button"
                disabled={sendingDirect}
                onClick={handleSendDirectApi}
                style={{
                  flex: '1 1 210px',
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: '1px solid rgba(56,189,248,0.5)',
                  background: providerStatus.configured
                    ? 'linear-gradient(135deg, #0284C7 0%, #4F46E5 100%)'
                    : 'rgba(56,189,248,0.12)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: sendingDirect ? 'wait' : 'pointer',
                }}
              >
                {sendingDirect
                  ? 'Sending Emails...'
                  : providerStatus.configured
                  ? `🚀 Send Direct Personal Email (${providerStatus.provider.replace('_', ' ').toUpperCase()})`
                  : '⚡ Optional: Send Direct Inside VibeLoop (Connect Gmail / SMTP / API)'}
              </button>

              <button
                type="button"
                onClick={() => setShowProviderDrawer((s) => !s)}
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid #343C56',
                  background: '#1C2030',
                  color: '#CBD5E1',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ⚙️{' '}
                {providerStatus.configured
                  ? `${providerStatus.provider.replace('_', ' ')} ✓`
                  : 'Email Sender Setup'}
              </button>
            </div>

            {showProviderDrawer && (
              <form
                onSubmit={handleSaveProvider}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  background: '#181C2B',
                  border: '1px solid #343C56',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 800, color: '#E2E8F0' }}>
                  Optional 1-Click Direct Sender (Gmail App Password, Work SMTP, or Email API)
                </div>

                <select
                  value={provType}
                  onChange={(e) => {
                    const next = e.target.value as EmailProviderType;
                    setProvType(next);
                    if (next === 'resend' && !provFromEmail) {
                      setProvFromEmail('onboarding@resend.dev');
                    }
                  }}
                  style={inputStyle}
                >
                  <option value="gmail_smtp">
                    Gmail Direct (Google 16-Char App Password — Sends to Any Email!)
                  </option>
                  <option value="custom_smtp">
                    Work / Custom SMTP (Microsoft 365, Syneren, Yahoo, cPanel)
                  </option>
                  <option value="resend">Resend API (re_...)</option>
                  <option value="sendgrid">SendGrid API (SG....)</option>
                  <option value="brevo">Brevo SMTP API</option>
                  <option value="webhook">Custom HTTPS Webhook</option>
                </select>

                {provType === 'gmail_smtp' && (
                  <>
                    <div
                      style={{
                        fontSize: 11,
                        lineHeight: 1.5,
                        color: '#99F6E4',
                        background: 'rgba(33,201,183,0.1)',
                        border: '1px solid rgba(33,201,183,0.35)',
                        borderRadius: 8,
                        padding: '7px 10px',
                      }}
                    >
                      Sends real HTML cards straight from your Gmail to any external address. Use a{' '}
                      <a
                        href="https://myaccount.google.com/apppasswords"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#5EEAD4', fontWeight: 800, textDecoration: 'underline' }}
                      >
                        16-character Google App Password ↗
                      </a>{' '}
                      (not your regular login password) — or skip this and click{' '}
                      <strong>📨 Open in Gmail ↗</strong> above!
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <input
                        value={provFromEmail}
                        onChange={(e) => setProvFromEmail(e.target.value)}
                        placeholder="Your Gmail (e.g. asiedudanquah@gmail.com)"
                        style={inputStyle}
                      />
                      <input
                        type="password"
                        value={provApiKey}
                        onChange={(e) => setProvApiKey(e.target.value)}
                        placeholder={
                          providerStatus.maskedKey
                            ? `Saved (${providerStatus.maskedKey}) — paste new App Password`
                            : '16-char Google App Password (abcd efgh ijkl mnop)'
                        }
                        style={inputStyle}
                      />
                    </div>
                  </>
                )}

                {provType === 'custom_smtp' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 96px', gap: 8 }}>
                      <input
                        value={provSmtpHost}
                        onChange={(e) => setProvSmtpHost(e.target.value)}
                        placeholder="SMTP Host (e.g. smtp.office365.com)"
                        style={inputStyle}
                      />
                      <input
                        value={provSmtpPort}
                        onChange={(e) => setProvSmtpPort(e.target.value)}
                        placeholder="Port (587)"
                        style={inputStyle}
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <input
                        value={provSmtpUser}
                        onChange={(e) => {
                          setProvSmtpUser(e.target.value);
                          if (!provFromEmail) setProvFromEmail(e.target.value);
                        }}
                        placeholder="Work Email / SMTP User (e.g. kasiedu@syneren.com)"
                        style={inputStyle}
                      />
                      <input
                        type="password"
                        value={provApiKey}
                        onChange={(e) => setProvApiKey(e.target.value)}
                        placeholder={
                          providerStatus.maskedKey
                            ? `Saved (${providerStatus.maskedKey}) — enter new SMTP password`
                            : 'SMTP Password / App Password'
                        }
                        style={inputStyle}
                      />
                    </div>
                  </>
                )}

                {(provType === 'resend' || provType === 'sendgrid' || provType === 'brevo') && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <input
                      type="password"
                      value={provApiKey}
                      onChange={(e) => setProvApiKey(e.target.value)}
                      placeholder={
                        providerStatus.maskedKey
                          ? `Saved (${providerStatus.maskedKey}) — paste new key`
                          : provType === 'resend'
                          ? 'Paste Resend API Key (re_xxxxxxxxx)'
                          : 'Paste Provider API Key'
                      }
                      style={inputStyle}
                    />
                    <input
                      value={provFromEmail}
                      onChange={(e) => setProvFromEmail(e.target.value)}
                      placeholder="Verified Sender Email (e.g. invites@noctis.social)"
                      style={inputStyle}
                    />
                  </div>
                )}

                {provType === 'webhook' && (
                  <input
                    value={provWebhookUrl}
                    onChange={(e) => setProvWebhookUrl(e.target.value)}
                    placeholder="https://hooks.zapier.com/... or your HTTPS email relay endpoint"
                    style={inputStyle}
                  />
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8 }}>
                  <input
                    value={provFromName}
                    onChange={(e) => setProvFromName(e.target.value)}
                    placeholder="Sender Display Name (e.g. Kwesi Asiedu · VibeLoop)"
                    style={inputStyle}
                  />
                  <input
                    value={provReplyTo}
                    onChange={(e) => setProvReplyTo(e.target.value)}
                    placeholder="Reply-To Email (e.g. asiedudanquah@gmail.com)"
                    style={inputStyle}
                  />
                  <button
                    type="submit"
                    disabled={savingProv}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#21C9B7',
                      color: '#0F172A',
                      fontWeight: 900,
                      fontSize: 12,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {savingProv ? 'Saving...' : 'Save Sender'}
                  </button>
                </div>
                {providerStatus.configured && providerStatus.source === 'database' && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      disabled={savingProv}
                      onClick={handleDisconnectProvider}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 8,
                        border: '1px solid rgba(244,63,94,0.45)',
                        background: 'rgba(244,63,94,0.12)',
                        color: '#FDA4AF',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      ✕ Disconnect / Reset Saved Sender
                    </button>
                  </div>
                )}
              </form>
            )}
            </details>
          </div>
        </div>

        {/* RIGHT: LIVE VISUAL CARD PREVIEW & COPY-PASTE TEXT BOX */}
        <div
          style={{
            padding: 20,
            borderRadius: 18,
            background: '#1C2030',
            border: '1px solid #2E354D',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div>
              <div style={{ fontSize: 14, fontWeight: 900, color: '#FAFAFA' }}>
                Live Email Invitation Preview
              </div>
              <div style={{ fontSize: 11, color: '#94A3B8' }}>
                Tracked invite link: <code style={{ color: '#A5B4FC' }}>{liveRendered.inviteUrl}</code>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setPreviewMode('visual')}
                style={{
                  padding: '5px 11px',
                  borderRadius: 999,
                  border: previewMode === 'visual' ? '1px solid #7466F5' : '1px solid #343C56',
                  background: previewMode === 'visual' ? 'rgba(116,102,245,0.2)' : '#121624',
                  color: previewMode === 'visual' ? '#E0E7FF' : '#94A3B8',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🎨 Visual Card
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('plain')}
                style={{
                  padding: '5px 11px',
                  borderRadius: 999,
                  border: previewMode === 'plain' ? '1px solid #21C9B7' : '1px solid #343C56',
                  background: previewMode === 'plain' ? 'rgba(33,201,183,0.18)' : '#121624',
                  color: previewMode === 'plain' ? '#5EEAD4' : '#94A3B8',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                📝 Plain Text Copy Box
              </button>
            </div>
          </div>

          <div
            style={{
              padding: '8px 12px',
              borderRadius: 10,
              background: '#121624',
              border: '1px solid #283048',
              fontSize: 12,
              color: '#CBD5E1',
            }}
          >
            <strong style={{ color: '#94A3B8' }}>Subject:</strong> {liveRendered.subject}
          </div>

          {previewMode === 'visual' ? (
            <div
              style={{
                padding: 14,
                borderRadius: 14,
                background: '#F1F5F9',
                overflowX: 'auto',
              }}
              dangerouslySetInnerHTML={{ __html: liveRendered.clipboardHtml }}
            />
          ) : (
            <textarea
              readOnly
              rows={16}
              value={liveRendered.plainText}
              onClick={(e) => (e.target as HTMLTextAreaElement).select()}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: 14,
                borderRadius: 12,
                border: '1px solid #343C56',
                background: '#10131D',
                color: '#E2E8F0',
                fontSize: 13,
                lineHeight: 1.55,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
              }}
            />
          )}
        </div>
      </div>

      {/* TRACKED INVITES ACTIVITY TABLE (Full-Page Mode) */}
      {!compact && (
        <div
          style={{
            padding: 20,
            borderRadius: 18,
            background: '#1C2030',
            border: '1px solid #2E354D',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#FAFAFA' }}>
                📊 Your invites
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>
                {authenticated
                  ? 'See who opened your invite, RSVP’d, or joined.'
                  : 'Sign in to keep a permanent history of your sent invites, opens, and RSVPs.'}
              </div>
            </div>
            <button
              type="button"
              onClick={loadHubData}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: '1px solid #343C56',
                background: '#121624',
                color: '#CBD5E1',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ↻ Refresh Status
            </button>
          </div>

          {history.length === 0 ? (
            <div
              style={{
                padding: 24,
                borderRadius: 12,
                background: '#121624',
                color: '#94A3B8',
                fontSize: 13,
                textAlign: 'center',
              }}
            >
              No external email invites tracked yet — click{' '}
              <strong style={{ color: '#FAFAFA' }}>📋 Copy Rich Email Card</strong> or{' '}
              <strong style={{ color: '#FAFAFA' }}>🚀 Send Direct Email</strong> above to create your
              first tracked invitation!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {history.slice(0, 25).map((item) => {
                const fullLink = `${origin}/i/${item.code}`;
                const isBounced =
                  item.providerEvent === 'bounced' ||
                  item.providerEvent === 'failed' ||
                  Boolean(item.deliveryError);
                const isDelivered = item.providerEvent === 'delivered';
                const statusColor =
                  item.status === 'accepted'
                    ? '#86EFAC'
                    : item.status === 'rsvp_yes'
                    ? '#5EEAD4'
                    : item.status === 'opened' || item.opensCount > 0
                    ? '#7DD3FC'
                    : item.status === 'revoked'
                    ? '#FCA5A5'
                    : isBounced
                    ? '#FDA4AF'
                    : isDelivered
                    ? '#86EFAC'
                    : '#CBD5E1';
                const statusLabel =
                  item.status === 'accepted'
                    ? `🎉 Joined (@${item.acceptedByUsername || 'member'})`
                    : item.status === 'rsvp_yes'
                    ? `✓ RSVP'd (${item.rsvpName || 'Guest'})`
                    : item.status === 'opened' || item.opensCount > 0
                    ? `👀 Opened (${item.opensCount}x)`
                    : item.status === 'revoked'
                    ? '✕ Revoked'
                    : isBounced
                    ? '❌ Bounced — Invalid Email (Check Spelling)'
                    : item.providerEvent === 'complained'
                    ? '⚠️ Marked Spam'
                    : item.providerEvent === 'delivery_delayed'
                    ? '⏳ Delivery Delayed'
                    : isDelivered
                    ? '✅ Delivered (250 OK · Check Spam on 1st Send)'
                    : item.deliveryChannel === 'mail_client'
                    ? '📨 Opened in Mail App'
                    : item.deliveryChannel === 'copied_rich' || item.deliveryChannel === 'copied_text'
                    ? '📋 Copied Invite'
                    : '📤 Dispatched';

                return (
                  <div
                    key={item.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 12,
                      background: '#121624',
                      border: '1px solid #283048',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div style={{ minWidth: 220 }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#FAFAFA' }}>
                        {item.recipientEmail
                          ? `${item.recipientName ? `${item.recipientName} · ` : ''}${item.recipientEmail}`
                          : 'Universal Copy-and-Paste Invite Pass'}{' '}
                        <span style={{ color: '#94A3B8', fontWeight: 600 }}>({item.code})</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                        {item.headline}
                        {item.rsvpNote ? ` · Note: "${item.rsvpNote}"` : ''}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: 999,
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid #343C56',
                          color: statusColor,
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        {statusLabel}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(fullLink);
                          announce(`🔗 Copied ${fullLink}`);
                        }}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 8,
                          border: '1px solid #343C56',
                          background: '#1C2030',
                          color: '#E2E8F0',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Copy Link
                      </button>

                      {item.status !== 'revoked' && (
                        <button
                          type="button"
                          onClick={() => handleRevoke(item.code)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 8,
                            border: '1px solid rgba(244,63,94,0.35)',
                            background: 'transparent',
                            color: '#FDA4AF',
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function EmailInviteModal({
  open,
  preset,
  onClose,
  onNotify,
}: {
  open: boolean;
  preset: EmailInvitePreset | null;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Send Email Invitation"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10020,
        background: 'rgba(6, 9, 18, 0.82)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 1060,
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          borderRadius: 22,
          background: '#10131D',
          border: '1px solid #38415E',
          boxShadow: '0 28px 70px rgba(0,0,0,0.7)',
          padding: 20,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
            paddingBottom: 12,
            borderBottom: '1px solid #262C40',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: '#7466F5',
                color: '#FFFFFF',
                fontWeight: 900,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              ✉️
            </span>
            <div>
              <div style={{ fontSize: 16, fontWeight: 900, color: '#FAFAFA' }}>
                VibeLoop External Email & Copy-Paste Invite Studio
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>
                Copy a rich visual card for Gmail/Outlook, paste external contact lists, or send
                directly via Email API
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close email invite modal"
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              border: '1px solid #343C56',
              background: '#1C2030',
              color: '#FAFAFA',
              fontSize: 18,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ×
          </button>
        </div>

        <EmailInviteStudio preset={preset} compact={false} onNotify={onNotify} />
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 800,
  color: '#CBD5E1',
  marginBottom: 6,
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '9px 12px',
  borderRadius: 10,
  border: '1px solid #343C56',
  background: '#10131D',
  color: '#FAFAFA',
  fontSize: 13,
};

const mailChipBtnStyle: React.CSSProperties = {
  padding: '7px 11px',
  borderRadius: 9,
  border: '1px solid #343C56',
  background: '#1C2030',
  color: '#E2E8F0',
  fontSize: 11,
  fontWeight: 800,
  cursor: 'pointer',
};
