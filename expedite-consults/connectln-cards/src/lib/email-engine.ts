import fs from "fs/promises";
import path from "path";
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { parseRecipientList } from "./recipient-parser";
import { GREETING_CARDS, INVITATION_TEMPLATES } from "./seed";
import { getEmailConfig, recordEmailCampaign } from "./storage";
import type {
  CardOccasionId,
  DigitalInvitation,
  EmailCampaign,
  EmailConfig,
  EmailDeliveryLog,
  EmailProvider,
  EmailRecipient,
  GreetingCard,
} from "./types";

export { parseRecipientList };

interface EtherealCachedAccount {
  user: string;
  pass: string;
  host: string;
  port: number;
  secure: boolean;
}

let cachedEtherealAccount: EtherealCachedAccount | null = null;

async function getEtherealAccount(): Promise<EtherealCachedAccount> {
  if (cachedEtherealAccount) return cachedEtherealAccount;
  const account = await nodemailer.createTestAccount();
  cachedEtherealAccount = {
    user: account.user,
    pass: account.pass,
    host: account.smtp.host,
    port: account.smtp.port,
    secure: account.smtp.secure,
  };
  return cachedEtherealAccount;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function loadCardPngBuffer(
  artworkKey: CardOccasionId
): Promise<Buffer | null> {
  try {
    const filePath = path.join(
      process.cwd(),
      "public",
      "cards",
      `${artworkKey}.png`
    );
    return await fs.readFile(filePath);
  } catch {
    return null;
  }
}

export function renderGreetingCardEmailHtml(params: {
  card: GreetingCard;
  recipientName?: string;
  senderName: string;
  message: string;
  paperStock: string;
  envelopeColor: string;
  trackingCode?: string;
  baseUrl: string;
  useCidImage: boolean;
}): { html: string; text: string } {
  const {
    card,
    recipientName,
    senderName,
    message,
    paperStock,
    envelopeColor,
    trackingCode,
    baseUrl,
    useCidImage,
  } = params;

  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cardImgSrc = useCidImage
    ? "cid:card-cover"
    : `${cleanBase}/cards/${card.artworkKey}.png`;
  const cardPageUrl = `${cleanBase}/cards/${card.id}`;
  const trackUrl = trackingCode
    ? `${cleanBase}/track-order?q=${encodeURIComponent(trackingCode)}`
    : "";

  const greetingLine = recipientName
    ? `Dear ${escapeHtml(recipientName)},`
    : "Warm greetings,";

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background-color:#FAF9F7;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#1B2A4A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E5E0D8;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="background-color:#1B2A4A;padding:24px 32px;text-align:center;">
              <p style="margin:0;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#B8935A;font-weight:700;">CONNECTLN KEEPSAKE</p>
              <h1 style="margin:8px 0 0;font-family:Georgia,serif;font-size:26px;font-weight:600;color:#FFFFFF;">${escapeHtml(card.titleEn)}</h1>
              <p style="margin:4px 0 0;font-size:12px;color:#CBD5E1;">${escapeHtml(card.occasionEn)} · ${escapeHtml(card.occasionFr)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px 16px;text-align:center;background-color:#F3F1EC;">
              <img src="${cardImgSrc}" alt="${escapeHtml(card.titleEn)}" width="300" style="display:block;margin:0 auto;max-width:300px;width:100%;height:auto;border-radius:12px;border:1px solid #D8D0C5;" />
            </td>
          </tr>
          <tr>
            <td style="padding:28px 36px;">
              <p style="margin:0 0 12px;font-size:13px;font-weight:600;color:#7C6239;">${greetingLine}</p>
              <div style="border-left:3px solid #B8935A;padding:12px 18px;background-color:#FAF9F7;border-radius:0 12px 12px 0;">
                <p style="margin:0;font-family:Georgia,serif;font-size:19px;line-height:1.6;font-style:italic;color:#1B2A4A;">&ldquo;${escapeHtml(message)}&rdquo;</p>
              </div>
              <p style="margin:20px 0 0;font-family:Georgia,serif;font-size:17px;font-weight:600;color:#1B2A4A;text-align:right;">${escapeHtml(senderName)}</p>
              <p style="margin:6px 0 0;font-size:11px;color:#5A6475;text-align:right;">Presented on ${escapeHtml(paperStock)} · ${escapeHtml(envelopeColor)} Envelope</p>
              ${
                trackUrl
                  ? `<div style="margin-top:24px;padding:14px 18px;border:1px dashed #B8935A;border-radius:12px;background-color:#FAF9F7;text-align:center;">
                      <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#7C6239;">Physical Print Dispatch Tracking</p>
                      <p style="margin:6px 0 10px;font-family:monospace;font-size:16px;font-weight:700;color:#1B2A4A;">${escapeHtml(trackingCode!)}</p>
                      <a href="${trackUrl}" style="display:inline-block;padding:9px 20px;background-color:#1B2A4A;color:#FFFFFF;text-decoration:none;border-radius:999px;font-size:12px;font-weight:600;">Track Delivery</a>
                    </div>`
                  : `<div style="margin-top:26px;text-align:center;">
                      <a href="${cardPageUrl}" style="display:inline-block;padding:11px 24px;background-color:#1B2A4A;color:#FFFFFF;text-decoration:none;border-radius:999px;font-size:13px;font-weight:600;">Send Your Own Keepsake Card</a>
                    </div>`
              }
            </td>
          </tr>
          <tr>
            <td style="border-top:1px solid #E5E0D8;background-color:#F3F1EC;padding:16px 32px;text-align:center;">
              <p style="margin:0;font-size:11px;color:#5A6475;">Sent via <strong>ConnectLn Keepsake</strong> · Fine Letterpress &amp; Digital Stationery</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `${card.titleEn} (${card.occasionEn})
${recipientName ? `Dear ${recipientName},\n` : ""}
"${message}"

— ${senderName}
(${paperStock} · ${envelopeColor} Envelope)
${trackUrl ? `\nTrack your physical card (${trackingCode}): ${trackUrl}` : ""}
View on ConnectLn Keepsake: ${cardPageUrl}`;

  return { html, text };
}

export function renderInvitationEmailHtml(params: {
  invitation: DigitalInvitation;
  recipientName?: string;
  customMessage?: string;
  senderName?: string;
  baseUrl: string;
}): { html: string; text: string } {
  const { invitation, recipientName, customMessage, senderName, baseUrl } =
    params;
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const inviteUrl = `${cleanBase}/invite/${encodeURIComponent(invitation.slug)}`;
  const hosts = invitation.host2Name
    ? `${invitation.host1Name} & ${invitation.host2Name}`
    : invitation.host1Name;

  const tpl = INVITATION_TEMPLATES.find((t) => t.id === invitation.templateId);
  const openingLabel = tpl?.opensWith || "Wax-Sealed Digital Invitation";

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background-color:#FAF9F7;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#1B2A4A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E5E0D8;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="background-color:#1B2A4A;padding:30px 32px;text-align:center;">
              <p style="margin:0;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#B8935A;font-weight:700;">CONNECTLN KEEPSAKE · ${escapeHtml(invitation.occasion.toUpperCase())}</p>
              <h1 style="margin:10px 0 0;font-family:Georgia,serif;font-size:32px;font-weight:600;color:#FFFFFF;">${escapeHtml(hosts)}</h1>
              <p style="margin:6px 0 0;font-size:13px;color:#E2E8F0;font-style:italic;font-family:Georgia,serif;">${escapeHtml(invitation.headline)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 36px;text-align:center;">
              ${recipientName ? `<p style="margin:0 0 10px;font-size:13px;font-weight:600;color:#7C6239;">Dear ${escapeHtml(recipientName)},</p>` : ""}
              <p style="margin:0;font-size:12px;letter-spacing:1.8px;text-transform:uppercase;color:#7C6239;">${escapeHtml(invitation.invitationHeader || "You are cordially invited")}</p>
              <p style="margin:8px 0 0;font-size:14px;color:#5A6475;">${escapeHtml(invitation.eventSubtitle)}</p>

              ${
                customMessage
                  ? `<div style="margin:20px 0;border-left:3px solid #B8935A;padding:12px 16px;background-color:#FAF9F7;text-align:left;border-radius:0 12px 12px 0;">
                      <p style="margin:0;font-family:Georgia,serif;font-size:16px;line-height:1.5;font-style:italic;color:#1B2A4A;">${escapeHtml(customMessage)}</p>
                      ${senderName ? `<p style="margin:6px 0 0;font-size:12px;font-weight:600;color:#7C6239;">— ${escapeHtml(senderName)}</p>` : ""}
                    </div>`
                  : ""
              }

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:22px 0;background-color:#F3F1EC;border:1px solid #E5E0D8;border-radius:14px;">
                <tr>
                  <td style="padding:18px 22px;text-align:left;">
                    <p style="margin:0 0 6px;font-size:13px;color:#1B2A4A;"><strong>Date:</strong> ${escapeHtml(invitation.eventDate)}</p>
                    <p style="margin:0 0 6px;font-size:13px;color:#1B2A4A;"><strong>Time:</strong> ${escapeHtml(invitation.eventTime)}</p>
                    <p style="margin:0 0 6px;font-size:13px;color:#1B2A4A;"><strong>Venue:</strong> ${escapeHtml(invitation.venueName)} (${escapeHtml(invitation.venueAddress)})</p>
                    ${invitation.dressCode ? `<p style="margin:0;font-size:13px;color:#1B2A4A;"><strong>Attire:</strong> ${escapeHtml(invitation.dressCode)}</p>` : ""}
                  </td>
                </tr>
              </table>

              <a href="${inviteUrl}" style="display:inline-block;padding:13px 28px;background-color:#1B2A4A;color:#FFFFFF;text-decoration:none;border-radius:999px;font-size:14px;font-weight:700;">Open ${escapeHtml(openingLabel)} &amp; RSVP</a>
              <p style="margin:12px 0 0;font-size:11px;color:#5A6475;">Or open directly: ${escapeHtml(inviteUrl)}</p>
            </td>
          </tr>
          <tr>
            <td style="border-top:1px solid #E5E0D8;background-color:#F3F1EC;padding:16px 32px;text-align:center;">
              <p style="margin:0;font-size:11px;color:#5A6475;">ConnectLn Keepsake · Animated Invitations &amp; Live Entrée RSVP</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `CONNECTLN KEEPSAKE INVITATION: ${hosts}
${recipientName ? `Dear ${recipientName},\n` : ""}
${invitation.headline}
Date: ${invitation.eventDate}
Time: ${invitation.eventTime}
Venue: ${invitation.venueName} (${invitation.venueAddress})
${invitation.dressCode ? `Attire: ${invitation.dressCode}\n` : ""}${customMessage ? `\nNote: ${customMessage}\n` : ""}
Open invitation & RSVP: ${inviteUrl}`;

  return { html, text };
}

interface SingleSendPayload {
  to: EmailRecipient;
  subject: string;
  html: string;
  text: string;
  artworkBuffer?: Buffer | null;
  artworkFilename?: string;
}

async function dispatchSingleWithProvider(
  config: EmailConfig,
  payload: SingleSendPayload,
  smtpTransport: Transporter | null
): Promise<{
  status: EmailDeliveryLog["status"];
  messageId?: string;
  previewUrl?: string;
  error?: string;
}> {
  const fromHeader = `${config.fromName || "ConnectLn Keepsake"} <${
    config.fromEmail || "cards@connectln.app"
  }>`;

  if (config.provider === "ethereal" || config.provider === "smtp") {
    if (!smtpTransport) {
      return {
        status: "FAILED",
        error: "SMTP transporter could not be initialized.",
      };
    }

    const attachments = payload.artworkBuffer
      ? [
          {
            filename: payload.artworkFilename || "greeting-card.png",
            content: payload.artworkBuffer,
            cid: "card-cover",
            contentType: "image/png",
          },
        ]
      : undefined;

    const info = await smtpTransport.sendMail({
      from: fromHeader,
      to: payload.to.name
        ? `${payload.to.name} <${payload.to.email}>`
        : payload.to.email,
      ...(config.replyTo.trim() ? { replyTo: config.replyTo.trim() } : {}),
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
      attachments,
    });

    const previewRaw =
      config.provider === "ethereal" ? nodemailer.getTestMessageUrl(info) : false;

    return {
      status: config.provider === "ethereal" ? "SANDBOX_SENT" : "SENT",
      messageId: info.messageId,
      previewUrl: typeof previewRaw === "string" ? previewRaw : undefined,
    };
  }

  if (config.provider === "resend") {
    if (!config.resendApiKey.trim()) {
      return {
        status: "FAILED",
        error: "Resend API key is not configured in Email Studio.",
      };
    }

    const sendViaResend = async (fromAddress: string) => {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.resendApiKey.trim()}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          from: fromAddress,
          to: [payload.to.email],
          ...(config.replyTo.trim() ? { reply_to: config.replyTo.trim() } : {}),
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
          ...(payload.artworkBuffer
            ? {
                attachments: [
                  {
                    filename: payload.artworkFilename || "greeting-card.png",
                    content: payload.artworkBuffer.toString("base64"),
                    content_id: "card-cover",
                  },
                ],
              }
            : {}),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
      };
      return { res, json };
    };

    let { res, json } = await sendViaResend(fromHeader);
    if (
      !res.ok &&
      (res.status === 403 || res.status === 422) &&
      !fromHeader.includes("onboarding@resend.dev")
    ) {
      ({ res, json } = await sendViaResend(
        `${config.fromName || "ConnectLn Keepsake"} <onboarding@resend.dev>`
      ));
    }

    if (!res.ok) {
      return {
        status: "FAILED",
        error: json.message || `Resend HTTP ${res.status}`,
      };
    }
    return {
      status: "SENT",
      messageId: json.id,
    };
  }

  if (config.provider === "sendgrid") {
    if (!config.sendgridApiKey.trim()) {
      return {
        status: "FAILED",
        error: "SendGrid API key is not configured in Email Studio.",
      };
    }

    const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.sendgridApiKey.trim()}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        personalizations: [
          {
            to: [
              {
                email: payload.to.email,
                ...(payload.to.name ? { name: payload.to.name } : {}),
              },
            ],
          },
        ],
        from: {
          email: config.fromEmail || "cards@connectln.app",
          name: config.fromName || "ConnectLn Keepsake",
        },
        ...(config.replyTo.trim()
          ? { reply_to: { email: config.replyTo.trim() } }
          : {}),
        subject: payload.subject,
        content: [
          { type: "text/plain", value: payload.text },
          { type: "text/html", value: payload.html },
        ],
        ...(payload.artworkBuffer
          ? {
              attachments: [
                {
                  content: payload.artworkBuffer.toString("base64"),
                  filename: payload.artworkFilename || "greeting-card.png",
                  type: "image/png",
                  disposition: "inline",
                  content_id: "card-cover",
                },
              ],
            }
          : {}),
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        status: "FAILED",
        error: errText.slice(0, 180) || `SendGrid HTTP ${res.status}`,
      };
    }

    return {
      status: "SENT",
      messageId: res.headers.get("x-message-id") || `sg-${Date.now()}`,
    };
  }

  return {
    status: "FAILED",
    error: `Unsupported provider: ${String(config.provider)}`,
  };
}

async function createSmtpTransportForConfig(
  config: EmailConfig
): Promise<{
  config: EmailConfig;
  transport: Transporter | null;
  initError?: string;
}> {
  if (config.provider === "ethereal") {
    try {
      const eth = await getEtherealAccount();
      const effectiveConfig: EmailConfig = {
        ...config,
        fromEmail:
          config.fromEmail && !config.fromEmail.endsWith(".app")
            ? config.fromEmail
            : eth.user,
      };
      const transport = nodemailer.createTransport({
        host: eth.host,
        port: eth.port,
        secure: eth.secure,
        auth: { user: eth.user, pass: eth.pass },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
      });
      return { config: effectiveConfig, transport };
    } catch (err) {
      return {
        config,
        transport: null,
        initError:
          err instanceof Error
            ? `Unable to create Ethereal test mailbox: ${err.message}`
            : "Unable to create Ethereal test mailbox.",
      };
    }
  }

  if (config.provider === "smtp") {
    if (!config.smtpHost.trim() || !config.smtpUser.trim() || !config.smtpPass.trim()) {
      return {
        config,
        transport: null,
        initError:
          "SMTP Host, Username, and Password are required for custom SMTP.",
      };
    }
    const transport = nodemailer.createTransport({
      host: config.smtpHost.trim(),
      port: Number(config.smtpPort) || 465,
      secure: Boolean(config.smtpSecure),
      auth: {
        user: config.smtpUser.trim(),
        pass: config.smtpPass,
      },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
    return { config, transport };
  }

  return { config, transport: null };
}

export interface SendBatchRequest {
  kind: "card" | "invitation";
  card?: GreetingCard;
  invitation?: DigitalInvitation;
  subject?: string;
  message?: string;
  senderName?: string;
  paperStock?: string;
  envelopeColor?: string;
  trackingCode?: string;
  recipients: string | EmailRecipient[];
  baseUrl?: string;
}

export async function sendEmailBatch(req: SendBatchRequest): Promise<{
  campaign: EmailCampaign;
  logs: EmailDeliveryLog[];
  summary: { total: number; sent: number; failed: number; provider: EmailProvider };
}> {
  const recipients = parseRecipientList(req.recipients);
  if (recipients.length === 0) {
    throw new Error("At least one valid recipient email address is required.");
  }

  const storedConfig = await getEmailConfig();
  const baseUrl = (
    req.baseUrl ||
    storedConfig.publicBaseUrl ||
    "http://127.0.0.1:3014"
  ).replace(/\/+$/, "");

  const {
    config: effectiveConfig,
    transport,
    initError,
  } = await createSmtpTransportForConfig(storedConfig);

  const isSmtpMode =
    effectiveConfig.provider === "ethereal" ||
    effectiveConfig.provider === "smtp";
  const campaignId = `CMP-${Date.now()}`;

  const defaultSubject =
    req.kind === "invitation" && req.invitation
      ? `You're Invited: ${req.invitation.host1Name}${
          req.invitation.host2Name ? ` & ${req.invitation.host2Name}` : ""
        } — ${req.invitation.occasion}`
      : req.card
        ? `${req.card.titleEn} · A Keepsake Card from ${
            req.senderName || "A Friend"
          }`
        : "A Card from ConnectLn Keepsake";

  const subject = (req.subject || defaultSubject).trim();
  const senderName = (
    req.senderName ||
    req.invitation?.host1Name ||
    effectiveConfig.fromName ||
    "ConnectLn Keepsake"
  ).trim();
  const message = (
    req.message ||
    req.card?.defaultMessageEn ||
    req.invitation?.headline ||
    ""
  ).trim();

  const artworkBuffer =
    req.kind === "card" && req.card
      ? await loadCardPngBuffer(req.card.artworkKey)
      : null;

  const useCidImage =
    (isSmtpMode || effectiveConfig.provider === "resend") &&
    Boolean(artworkBuffer);

  const logs: EmailDeliveryLog[] = [];
  const CHUNK_SIZE = 5;

  for (let i = 0; i < recipients.length; i += CHUNK_SIZE) {
    const chunk = recipients.slice(i, i + CHUNK_SIZE);
    const chunkLogs = await Promise.all(
      chunk.map(async (recipient): Promise<EmailDeliveryLog> => {
        const sentAt = new Date().toISOString();
        const logId = `EML-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 7)}`;

        if (initError) {
          return {
            id: logId,
            campaignId,
            recipientEmail: recipient.email,
            recipientName: recipient.name,
            subject,
            kind: req.kind,
            cardId: req.card?.id,
            invitationSlug: req.invitation?.slug,
            provider: effectiveConfig.provider,
            status: "FAILED",
            error: initError,
            sentAt,
          };
        }

        const rendered =
          req.kind === "invitation" && req.invitation
            ? renderInvitationEmailHtml({
                invitation: req.invitation,
                recipientName: recipient.name,
                customMessage: req.message,
                senderName: req.senderName,
                baseUrl,
              })
            : renderGreetingCardEmailHtml({
                card: req.card || GREETING_CARDS[0],
                recipientName: recipient.name,
                senderName,
                message,
                paperStock: req.paperStock || "350gsm Cotton",
                envelopeColor: req.envelopeColor || "Cotton Ivory",
                trackingCode: req.trackingCode,
                baseUrl,
                useCidImage,
              });

        try {
          const outcome = await dispatchSingleWithProvider(
            effectiveConfig,
            {
              to: recipient,
              subject,
              html: rendered.html,
              text: rendered.text,
              artworkBuffer,
              artworkFilename: req.card
                ? `${req.card.artworkKey}.png`
                : undefined,
            },
            transport
          );

          return {
            id: logId,
            campaignId,
            recipientEmail: recipient.email,
            recipientName: recipient.name,
            subject,
            kind: req.kind,
            cardId: req.card?.id,
            invitationSlug: req.invitation?.slug,
            provider: effectiveConfig.provider,
            status: outcome.status,
            messageId: outcome.messageId,
            previewUrl: outcome.previewUrl,
            error: outcome.error,
            sentAt,
          };
        } catch (err) {
          return {
            id: logId,
            campaignId,
            recipientEmail: recipient.email,
            recipientName: recipient.name,
            subject,
            kind: req.kind,
            cardId: req.card?.id,
            invitationSlug: req.invitation?.slug,
            provider: effectiveConfig.provider,
            status: "FAILED",
            error: err instanceof Error ? err.message : "Delivery failed",
            sentAt,
          };
        }
      })
    );

    logs.push(...chunkLogs);
  }

  try {
    transport?.close();
  } catch {
    // ignore socket cleanup error
  }

  const sentCount = logs.filter((l) => l.status !== "FAILED").length;
  const failedCount = logs.length - sentCount;

  const campaign: EmailCampaign = {
    id: campaignId,
    kind: req.kind,
    title:
      req.kind === "invitation" && req.invitation
        ? `${req.invitation.host1Name}${
            req.invitation.host2Name ? ` & ${req.invitation.host2Name}` : ""
          }`
        : req.card?.titleEn || "Greeting Card",
    subject,
    senderName,
    message,
    totalRecipients: recipients.length,
    sentCount,
    failedCount,
    provider: effectiveConfig.provider,
    createdAt: new Date().toISOString(),
  };

  await recordEmailCampaign(campaign, logs);

  return {
    campaign,
    logs,
    summary: {
      total: recipients.length,
      sent: sentCount,
      failed: failedCount,
      provider: effectiveConfig.provider,
    },
  };
}

export async function sendTestEmail(params: {
  toEmail: string;
  baseUrl?: string;
}): Promise<EmailDeliveryLog> {
  const parsed = parseRecipientList(params.toEmail);
  if (parsed.length === 0) {
    throw new Error("Please enter a valid test recipient email address.");
  }
  const recipient = parsed[0];
  const storedConfig = await getEmailConfig();
  const baseUrl = (
    params.baseUrl ||
    storedConfig.publicBaseUrl ||
    "http://127.0.0.1:3014"
  ).replace(/\/+$/, "");

  const { config: effectiveConfig, transport, initError } =
    await createSmtpTransportForConfig(storedConfig);

  const subject = `ConnectLn Keepsake · Live Email Test (${effectiveConfig.provider.toUpperCase()})`;
  const sentAt = new Date().toISOString();
  const logId = `EML-TEST-${Date.now()}`;
  const campaignId = `TEST-${Date.now()}`;

  if (initError) {
    const failedLog: EmailDeliveryLog = {
      id: logId,
      campaignId,
      recipientEmail: recipient.email,
      subject,
      kind: "test",
      provider: effectiveConfig.provider,
      status: "FAILED",
      error: initError,
      sentAt,
    };
    await recordEmailCampaign(null, [failedLog]);
    return failedLog;
  }

  const card = GREETING_CARDS[0];
  const artworkBuffer = await loadCardPngBuffer(card.artworkKey);
  const useCidImage =
    (effectiveConfig.provider === "ethereal" ||
      effectiveConfig.provider === "smtp") &&
    Boolean(artworkBuffer);

  const rendered = renderGreetingCardEmailHtml({
    card,
    recipientName: recipient.name || "Friend",
    senderName: "ConnectLn Keepsake Studio",
    message:
      "Your email infrastructure is connected and ready to deliver greeting cards and animated invitations to all recipients.",
    paperStock: "350gsm Cotton",
    envelopeColor: "Cotton Ivory",
    baseUrl,
    useCidImage,
  });

  try {
    const outcome = await dispatchSingleWithProvider(
      effectiveConfig,
      {
        to: recipient,
        subject,
        html: rendered.html,
        text: rendered.text,
        artworkBuffer,
        artworkFilename: `${card.artworkKey}.png`,
      },
      transport
    );

    const log: EmailDeliveryLog = {
      id: logId,
      campaignId,
      recipientEmail: recipient.email,
      subject,
      kind: "test",
      cardId: card.id,
      provider: effectiveConfig.provider,
      status: outcome.status,
      messageId: outcome.messageId,
      previewUrl: outcome.previewUrl,
      error: outcome.error,
      sentAt,
    };
    await recordEmailCampaign(null, [log]);
    return log;
  } catch (err) {
    const failedLog: EmailDeliveryLog = {
      id: logId,
      campaignId,
      recipientEmail: recipient.email,
      subject,
      kind: "test",
      provider: effectiveConfig.provider,
      status: "FAILED",
      error: err instanceof Error ? err.message : "Test send failed",
      sentAt,
    };
    await recordEmailCampaign(null, [failedLog]);
    return failedLog;
  } finally {
    try {
      transport?.close();
    } catch {
      // ignore
    }
  }
}
