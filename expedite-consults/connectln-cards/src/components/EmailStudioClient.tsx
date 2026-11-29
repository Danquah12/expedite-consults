"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  History,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  Settings2,
  Share2,
  Upload,
  Users,
} from "lucide-react";
import { parseRecipientList } from "@/lib/recipient-parser";
import { SOCIAL_CHANNEL_META } from "@/lib/social-share";
import type {
  DigitalInvitation,
  EmailCampaign,
  EmailDeliveryLog,
  EmailProvider,
  EmailRecipient,
  GreetingCard,
  SocialChannel,
  SocialDispatchLog,
} from "@/lib/types";
import MultiChannelShareBar from "./MultiChannelShareBar";

interface PublicEmailConfig {
  provider: EmailProvider;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  resendApiKey: string;
  sendgridApiKey: string;
  publicBaseUrl: string;
  hasSmtpPass: boolean;
  hasResendKey: boolean;
  hasSendgridKey: boolean;
}

interface PublicSocialConfig {
  connectlnBaseUrl: string;
  connectlnAutoPost: boolean;
  whatsappPhoneId: string;
  whatsappAccessToken: string;
  hasWhatsappToken: boolean;
  whatsappDefaultPrefix: string;
  facebookPageId: string;
  facebookPageToken: string;
  hasFacebookToken: boolean;
  instagramAccountId: string;
  instagramAccessToken: string;
  hasInstagramToken: boolean;
  xBearerToken: string;
  hasXToken: boolean;
}

export function EmailStudioClient({
  cards,
  invitations,
}: {
  cards: GreetingCard[];
  invitations: DigitalInvitation[];
}) {
  const [activeTab, setActiveTab] = useState<
    "email" | "social" | "logs" | "config"
  >("email");

  // Batch Email Composer State
  const [sendKind, setSendKind] = useState<"card" | "invitation">("card");
  const [selectedCardId, setSelectedCardId] = useState(
    cards[0]?.id || "golden-harvest"
  );
  const [selectedInviteSlug, setSelectedInviteSlug] = useState(
    invitations[0]?.slug || ""
  );
  const [subject, setSubject] = useState(
    cards[0]
      ? `${cards[0].titleEn} — Warm Wishes from ConnectLn Keepsake`
      : "Warm Wishes from ConnectLn Keepsake"
  );
  const [message, setMessage] = useState(cards[0]?.defaultMessageEn || "");
  const [senderName, setSenderName] = useState("Clara & Team");
  const [envelopeColor, setEnvelopeColor] = useState("Cotton Ivory");
  const [paperStock, setPaperStock] = useState("350gsm Cotton");
  const [recipientsInput, setRecipientsInput] = useState("");

  const [sendingBatch, setSendingBatch] = useState(false);
  const [batchError, setBatchError] = useState("");
  const [batchResult, setBatchResult] = useState<{
    campaign: EmailCampaign;
    logs: EmailDeliveryLog[];
  } | null>(null);

  // Social Broadcast State
  const [socialChannels, setSocialChannels] = useState<SocialChannel[]>([
    "connectln",
    "whatsapp",
    "facebook",
    "instagram",
    "x",
  ]);
  const [socialTitle, setSocialTitle] = useState(
    cards[0]?.titleEn || "ConnectLn Keepsake Greeting"
  );
  const [socialMessage, setSocialMessage] = useState(
    cards[0]?.defaultMessageEn || ""
  );
  const [socialPhone, setSocialPhone] = useState("");
  const [socialHashtags, setSocialHashtags] = useState(
    "ConnectLnKeepsake, Greetings, Celebration"
  );
  const [socialDispatching, setSocialDispatching] = useState(false);
  const [socialResults, setSocialResults] = useState<SocialDispatchLog[]>([]);
  const [socialError, setSocialError] = useState("");

  // Logs & Saved Recipients
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailDeliveryLog[]>([]);
  const [savedRecipients, setSavedRecipients] = useState<EmailRecipient[]>([]);
  const [socialLogs, setSocialLogs] = useState<SocialDispatchLog[]>([]);
  const [resendingCampaignId, setResendingCampaignId] = useState<string | null>(
    null
  );

  // Config States
  const [emailConfig, setEmailConfig] = useState<PublicEmailConfig | null>(null);
  const [socialConfig, setSocialConfig] = useState<PublicSocialConfig | null>(
    null
  );
  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [savingEmailConfig, setSavingEmailConfig] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testLog, setTestLog] = useState<EmailDeliveryLog | null>(null);
  const [configBanner, setConfigBanner] = useState("");
  const [savingSocialConfig, setSavingSocialConfig] = useState(false);
  const [socialConfigBanner, setSocialConfigBanner] = useState("");

  const parsedRecipients = useMemo(
    () => parseRecipientList(recipientsInput),
    [recipientsInput]
  );

  const selectedCard = useMemo(
    () => cards.find((c) => c.id === selectedCardId) || cards[0],
    [cards, selectedCardId]
  );

  const selectedInvite = useMemo(
    () => invitations.find((i) => i.slug === selectedInviteSlug) || invitations[0],
    [invitations, selectedInviteSlug]
  );

  async function refreshAllData() {
    try {
      const [cfgRes, logsRes, socCfgRes, socLogsRes] = await Promise.all([
        fetch("/api/email/config"),
        fetch("/api/email/logs"),
        fetch("/api/share/config"),
        fetch("/api/share/dispatch"),
      ]);
      const cfgJson = (await cfgRes.json()) as {
        config?: PublicEmailConfig;
        savedRecipients?: EmailRecipient[];
      };
      const logsJson = (await logsRes.json()) as {
        campaigns?: EmailCampaign[];
        logs?: EmailDeliveryLog[];
        savedRecipients?: EmailRecipient[];
      };
      const socCfgJson = (await socCfgRes.json()) as {
        config?: PublicSocialConfig;
      };
      const socLogsJson = (await socLogsRes.json()) as {
        logs?: SocialDispatchLog[];
      };

      if (cfgJson.config) setEmailConfig(cfgJson.config);
      if (logsJson.campaigns) setCampaigns(logsJson.campaigns);
      if (logsJson.logs) setEmailLogs(logsJson.logs);
      if (logsJson.savedRecipients || cfgJson.savedRecipients) {
        setSavedRecipients(
          logsJson.savedRecipients || cfgJson.savedRecipients || []
        );
      }
      if (socCfgJson.config) setSocialConfig(socCfgJson.config);
      if (socLogsJson.logs) setSocialLogs(socLogsJson.logs);
    } catch {
      // ignore initial transient errors
    }
  }

  useEffect(() => {
    refreshAllData();
  }, []);

  function handleCardSelection(cardId: string) {
    setSelectedCardId(cardId);
    const card = cards.find((c) => c.id === cardId);
    if (card) {
      setSubject(`${card.titleEn} — Warm Wishes from ConnectLn Keepsake`);
      setMessage(card.defaultMessageEn);
      setSocialTitle(card.titleEn);
      setSocialMessage(card.defaultMessageEn);
    }
  }

  function handleInviteSelection(slug: string) {
    setSelectedInviteSlug(slug);
    const inv = invitations.find((i) => i.slug === slug);
    if (inv) {
      const hosts = `${inv.host1Name}${inv.host2Name ? ` & ${inv.host2Name}` : ""}`;
      setSubject(`${hosts} Invite You · ${inv.headline}`);
      setMessage(
        `Join us on ${inv.eventDate} at ${inv.eventTime} at ${inv.venueName}.`
      );
      setSenderName(hosts);
      setSocialTitle(`${hosts} — ${inv.headline}`);
      setSocialMessage(`${inv.eventDate} at ${inv.eventTime} · ${inv.venueName}`);
    }
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRecipientsInput((prev) =>
      prev.trim() ? `${prev.trim()}\n${text.trim()}` : text.trim()
    );
    e.target.value = "";
  }

  function handleLoadSavedIntoBatch() {
    if (savedRecipients.length === 0) return;
    const lines = savedRecipients
      .map((r) => (r.name ? `${r.name} <${r.email}>` : r.email))
      .join("\n");
    setRecipientsInput((prev) =>
      prev.trim() ? `${prev.trim()}\n${lines}` : lines
    );
  }

  async function handleSendBatch(e: React.FormEvent) {
    e.preventDefault();
    setBatchError("");
    setBatchResult(null);
    if (parsedRecipients.length === 0) {
      setBatchError("Enter at least one valid email address.");
      return;
    }

    setSendingBatch(true);
    try {
      const res = await fetch("/api/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: sendKind,
          cardId: selectedCardId,
          invitationSlug: selectedInviteSlug,
          subject,
          message,
          senderName,
          envelopeColor,
          paperStock,
          recipients: parsedRecipients,
        }),
      });
      const json = (await res.json()) as {
        campaign?: EmailCampaign;
        logs?: EmailDeliveryLog[];
        error?: string;
      };
      if (!res.ok || !json.campaign) {
        setBatchError(json.error || "Batch send failed.");
      } else {
        setBatchResult({
          campaign: json.campaign,
          logs: json.logs ?? [],
        });
        await refreshAllData();
      }
    } catch {
      setBatchError("Network error while sending batch emails.");
    } finally {
      setSendingBatch(false);
    }
  }

  async function handleDispatchSelectedSocial() {
    setSocialError("");
    if (socialChannels.length === 0) {
      setSocialError("Select at least one platform.");
      return;
    }
    setSocialDispatching(true);
    try {
      const shareUrl =
        typeof window !== "undefined"
          ? sendKind === "invitation" && selectedInvite
            ? `${window.location.origin}/invite/${selectedInvite.slug}`
            : `${window.location.origin}/cards/${selectedCardId}`
          : sendKind === "invitation" && selectedInvite
            ? `/invite/${selectedInvite.slug}`
            : `/cards/${selectedCardId}`;

      const res = await fetch("/api/share/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channels: socialChannels,
          cardId: sendKind === "card" ? selectedCard?.id : undefined,
          artworkKey: sendKind === "card" ? selectedCard?.artworkKey : undefined,
          occasion: sendKind === "card" ? selectedCard?.occasionEn : selectedInvite?.occasion,
          envelopeColor,
          paperStock,
          title: socialTitle,
          message: socialMessage,
          senderName,
          shareUrl,
          imageUrl:
            sendKind === "card" && selectedCard
              ? `/cards/${selectedCard.artworkKey}.png`
              : undefined,
          phoneNumber: socialPhone,
          hashtags: socialHashtags
            .split(",")
            .map((h) => h.trim())
            .filter(Boolean),
        }),
      });
      const json = (await res.json()) as {
        results?: SocialDispatchLog[];
        error?: string;
      };
      if (!res.ok) {
        setSocialError(json.error || "Failed to dispatch social broadcast.");
      } else {
        setSocialResults(json.results ?? []);
        await refreshAllData();
      }
    } catch {
      setSocialError("Network error dispatching social broadcast.");
    } finally {
      setSocialDispatching(false);
    }
  }

  async function handleResendFailed(campaign: EmailCampaign) {
    const failed = emailLogs.filter(
      (l) => l.campaignId === campaign.id && l.status === "FAILED"
    );
    if (failed.length === 0) return;

    setResendingCampaignId(campaign.id);
    try {
      await fetch("/api/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: campaign.kind === "invitation" ? "invitation" : "card",
          cardId: failed[0]?.cardId || selectedCardId,
          invitationSlug: failed[0]?.invitationSlug || selectedInviteSlug,
          subject: campaign.subject,
          message: campaign.message,
          senderName: campaign.senderName,
          recipients: failed.map((f) => ({
            email: f.recipientEmail,
            name: f.recipientName,
          })),
        }),
      });
      await refreshAllData();
    } finally {
      setResendingCampaignId(null);
    }
  }

  async function handleSaveEmailConfig(action: "save" | "test") {
    if (!emailConfig) return;
    setConfigBanner("");
    setTestLog(null);
    if (action === "test") {
      setTestingEmail(true);
    } else {
      setSavingEmailConfig(true);
    }
    try {
      const res = await fetch("/api/email/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...emailConfig,
          action,
          testEmail: testEmailAddress,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        config?: PublicEmailConfig;
        log?: EmailDeliveryLog;
        error?: string;
      };
      if (json.config) setEmailConfig(json.config);
      if (json.log) setTestLog(json.log);
      if (!res.ok || json.ok === false) {
        setConfigBanner(json.error || "Action encountered an error.");
      } else {
        setConfigBanner(
          action === "test"
            ? "Live test email dispatched!"
            : "Email delivery settings saved."
        );
        await refreshAllData();
      }
    } finally {
      setSavingEmailConfig(false);
      setTestingEmail(false);
    }
  }

  async function handleSaveSocialConfig() {
    if (!socialConfig) return;
    setSocialConfigBanner("");
    setSavingSocialConfig(true);
    try {
      const res = await fetch("/api/share/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(socialConfig),
      });
      const json = (await res.json()) as {
        config?: PublicSocialConfig;
        message?: string;
        error?: string;
      };
      if (json.config) setSocialConfig(json.config);
      setSocialConfigBanner(
        res.ok
          ? json.message || "Social credentials saved."
          : json.error || "Unable to save settings."
      );
    } finally {
      setSavingSocialConfig(false);
    }
  }

  function applySmtpPreset(preset: "gmail" | "outlook" | "ses") {
    if (!emailConfig) return;
    if (preset === "gmail") {
      setEmailConfig({
        ...emailConfig,
        provider: "smtp",
        smtpHost: "smtp.gmail.com",
        smtpPort: 465,
        smtpSecure: true,
      });
    } else if (preset === "outlook") {
      setEmailConfig({
        ...emailConfig,
        provider: "smtp",
        smtpHost: "smtp.office365.com",
        smtpPort: 587,
        smtpSecure: false,
      });
    } else {
      setEmailConfig({
        ...emailConfig,
        provider: "smtp",
        smtpHost: "email-smtp.us-east-1.amazonaws.com",
        smtpPort: 587,
        smtpSecure: false,
      });
    }
  }

  const sharePreviewUrl =
    sendKind === "invitation" && selectedInvite
      ? `/invite/${selectedInvite.slug}`
      : `/cards/${selectedCardId}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B8935A]">
            CONNECTLN KEEPSAKE DISTRIBUTION STUDIO
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-semibold text-[#1B2A4A] sm:text-4xl">
            Send Email & Multi-Channel Social Hub
          </h1>
          <p className="mt-1.5 text-sm text-[#5A6475]">
            Dispatch greeting cards & invitations to all email recipients and share live across ConnectLn, WhatsApp, Facebook, Instagram & X.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-[#EFECE6] px-3 py-1 font-semibold text-[#1B2A4A]">
            Active Email: {(emailConfig?.provider || "ethereal").toUpperCase()}
          </span>
          <Link
            href="/"
            className="rounded-full border border-[#D8D0C5] bg-white px-4 py-1.5 font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC]"
          >
            Browse Cards
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: "email" as const, label: "Email All Recipients", icon: Mail },
          {
            id: "social" as const,
            label: "Social Channels (ConnectLn · WA · FB · IG · X)",
            icon: Share2,
          },
          {
            id: "logs" as const,
            label: `Delivery & Share Logs (${emailLogs.length + socialLogs.length})`,
            icon: History,
          },
          {
            id: "config" as const,
            label: "Provider & Channel Setup",
            icon: Settings2,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                active
                  ? "bg-[#1B2A4A] text-white shadow-sm"
                  : "border border-[#D8D0C5] bg-white text-[#1B2A4A] hover:bg-[#F3F1EC]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: EMAIL ALL RECIPIENTS */}
      {activeTab === "email" && (
        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSendBatch}
            className="space-y-5 rounded-3xl border border-[#E5E0D8] bg-white p-6 shadow-sm lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-semibold text-[#1B2A4A]">
                Compose Keepsake Email Broadcast
              </h2>
              <div className="inline-flex rounded-full border border-[#D8D0C5] bg-[#FAF9F7] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setSendKind("card");
                    handleCardSelection(selectedCardId);
                  }}
                  className={`rounded-full px-3 py-1 cursor-pointer ${
                    sendKind === "card"
                      ? "bg-[#1B2A4A] text-white"
                      : "text-[#5A6475]"
                  }`}
                >
                  Greeting Card
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSendKind("invitation");
                    if (selectedInviteSlug) handleInviteSelection(selectedInviteSlug);
                  }}
                  className={`rounded-full px-3 py-1 cursor-pointer ${
                    sendKind === "invitation"
                      ? "bg-[#1B2A4A] text-white"
                      : "text-[#5A6475]"
                  }`}
                >
                  Animated Invitation
                </button>
              </div>
            </div>

            {sendKind === "card" ? (
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Greeting Card Design
                </label>
                <select
                  value={selectedCardId}
                  onChange={(e) => handleCardSelection(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A]"
                >
                  {cards.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titleEn} · {c.occasionEn}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Published Digital Invitation
                </label>
                <select
                  value={selectedInviteSlug}
                  onChange={(e) => handleInviteSelection(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A]"
                >
                  {invitations.map((inv) => (
                    <option key={inv.slug} value={inv.slug}>
                      {inv.host1Name}
                      {inv.host2Name ? ` & ${inv.host2Name}` : ""} · {inv.headline} ({inv.eventDate})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Email Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Sender Signature
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6475]">
                Personal Message
              </label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A]"
              />
            </div>

            {sendKind === "card" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#5A6475]">
                    Envelope Presentation
                  </label>
                  <select
                    value={envelopeColor}
                    onChange={(e) => setEnvelopeColor(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A]"
                  >
                    <option value="Cotton Ivory">Cotton Ivory</option>
                    <option value="Midnight Navy">Midnight Navy</option>
                    <option value="Sage Eucalyptus">Sage Eucalyptus</option>
                    <option value="Blush Linen">Blush Linen</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5A6475]">
                    Paper Finish Tag
                  </label>
                  <select
                    value={paperStock}
                    onChange={(e) => setPaperStock(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A]"
                  >
                    <option value="350gsm Cotton">350gsm Cotton</option>
                    <option value="Handmade Stock">Handmade Stock</option>
                  </select>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[#E5E0D8] bg-[#FAF9F7] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#1B2A4A]">
                  All Recipients (one per line, comma-separated, or CSV)
                </label>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D8D0C5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC]">
                    <Upload className="h-3 w-3" />
                    Import CSV
                    <input
                      type="file"
                      accept=".csv,.txt"
                      onChange={handleCsvUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleLoadSavedIntoBatch}
                    className="inline-flex items-center gap-1 rounded-full border border-[#D8D0C5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC] cursor-pointer"
                  >
                    <Users className="h-3 w-3" />
                    Load Saved ({savedRecipients.length})
                  </button>
                </div>
              </div>

              <textarea
                rows={4}
                value={recipientsInput}
                onChange={(e) => setRecipientsInput(e.target.value)}
                placeholder={"Claire Sterling <clara@example.com>\nliam@example.com\nMaya Chen, maya@example.com"}
                className="mt-2.5 w-full rounded-xl border border-[#D8D0C5] bg-white px-3 py-2 text-xs text-[#1B2A4A] placeholder:text-[#94A3B8]"
              />

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[#7C6239]">
                  {parsedRecipients.length} valid recipient
                  {parsedRecipients.length === 1 ? "" : "s"}
                </span>
                {parsedRecipients.slice(0, 8).map((r) => (
                  <span
                    key={r.email}
                    className="rounded-full border border-[#E5E0D8] bg-white px-2 py-0.5 text-[11px] text-[#1B2A4A]"
                  >
                    {r.name ? `${r.name} <${r.email}>` : r.email}
                  </span>
                ))}
              </div>
            </div>

            {batchError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
                {batchError}
              </div>
            )}

            <button
              type="submit"
              disabled={sendingBatch}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1B2A4A] py-3.5 text-sm font-semibold text-white shadow-md hover:bg-[#121D34] disabled:opacity-60 cursor-pointer"
            >
              {sendingBatch ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {sendingBatch
                ? "Sending to all recipients..."
                : `Send Email Batch to ${parsedRecipients.length} Recipient${parsedRecipients.length === 1 ? "" : "s"}`}
            </button>
          </form>

          {/* Right Column: Live Email Result & Quick Multi-Channel Share */}
          <div className="space-y-6 lg:col-span-5">
            {batchResult && (
              <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                  <h3 className="text-sm font-bold">
                    Batch Complete ({batchResult.campaign.sentCount}/
                    {batchResult.campaign.totalRecipients} sent via{" "}
                    {batchResult.campaign.provider.toUpperCase()})
                  </h3>
                </div>
                <div className="mt-4 space-y-2">
                  {batchResult.logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF9F7] px-3 py-2 text-xs"
                    >
                      <div>
                        <span
                          className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            log.status !== "FAILED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {log.status}
                        </span>
                        <span className="font-semibold text-[#1B2A4A]">
                          {log.recipientEmail}
                        </span>
                      </div>
                      {log.previewUrl && (
                        <a
                          href={log.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#7C6239] underline"
                        >
                          Preview Email <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <MultiChannelShareBar
              cardId={sendKind === "card" ? selectedCard?.id : undefined}
              artworkKey={sendKind === "card" ? selectedCard?.artworkKey : undefined}
              occasion={sendKind === "card" ? selectedCard?.occasionEn : selectedInvite?.occasion}
              envelopeColor={envelopeColor}
              paperStock={paperStock}
              title={
                sendKind === "card"
                  ? selectedCard?.titleEn || "ConnectLn Keepsake"
                  : selectedInvite
                    ? `${selectedInvite.host1Name} — ${selectedInvite.headline}`
                    : "ConnectLn Invitation"
              }
              message={message}
              senderName={senderName}
              shareUrl={sharePreviewUrl}
              imageUrl={
                sendKind === "card" && selectedCard
                  ? `/cards/${selectedCard.artworkKey}.png`
                  : undefined
              }
            />
          </div>
        </div>
      )}

      {/* TAB 2: SOCIAL CHANNELS BROADCAST */}
      {activeTab === "social" && (
        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 rounded-3xl border border-[#E5E0D8] bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="font-serif text-xl font-semibold text-[#1B2A4A]">
              Provisioned Social Broadcast (ConnectLn, WhatsApp, Facebook, Instagram, X)
            </h2>
            <p className="text-xs text-[#5A6475]">
              Select your target platforms and dispatch formatted keepsake announcements. ConnectLn publishes directly to port 3021; WhatsApp, Facebook, Instagram, and X generate one-click share packages or publish via configured Graph/X tokens.
            </p>

            <div className="grid gap-2.5 sm:grid-cols-5">
              {SOCIAL_CHANNEL_META.map((ch) => {
                const checked = socialChannels.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() =>
                      setSocialChannels((prev) =>
                        checked
                          ? prev.filter((c) => c !== ch.id)
                          : [...prev, ch.id]
                      )
                    }
                    className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                      checked
                        ? "border-[#1B2A4A] bg-[#FAF9F7] ring-1 ring-[#1B2A4A]"
                        : "border-[#E5E0D8] bg-white opacity-70"
                    }`}
                  >
                    <p
                      className="text-xs font-bold"
                      style={{ color: ch.accentHex }}
                    >
                      {ch.shortLabel}
                    </p>
                    <p className="mt-1 text-[10px] text-[#64748B]">
                      {checked ? "Selected" : "Tap to include"}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Headline / Post Title
                </label>
                <input
                  type="text"
                  value={socialTitle}
                  onChange={(e) => setSocialTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Optional WhatsApp Target Number
                </label>
                <input
                  type="tel"
                  value={socialPhone}
                  onChange={(e) => setSocialPhone(e.target.value)}
                  placeholder="+14155550199"
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6475]">
                Message Caption
              </label>
              <textarea
                rows={3}
                value={socialMessage}
                onChange={(e) => setSocialMessage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6475]">
                Hashtags (comma-separated)
              </label>
              <input
                type="text"
                value={socialHashtags}
                onChange={(e) => setSocialHashtags(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A]"
              />
            </div>

            {socialError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {socialError}
              </p>
            )}

            <button
              type="button"
              onClick={handleDispatchSelectedSocial}
              disabled={socialDispatching}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1B2A4A] py-3.5 text-sm font-semibold text-white hover:bg-[#121D34] disabled:opacity-60 cursor-pointer"
            >
              {socialDispatching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
              {socialDispatching
                ? "Dispatching to social channels..."
                : `Dispatch to ${socialChannels.length} Selected Channel${socialChannels.length === 1 ? "" : "s"}`}
            </button>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <MultiChannelShareBar
              cardId={sendKind === "card" ? selectedCard?.id : undefined}
              artworkKey={sendKind === "card" ? selectedCard?.artworkKey : undefined}
              occasion={sendKind === "card" ? selectedCard?.occasionEn : selectedInvite?.occasion}
              envelopeColor={envelopeColor}
              paperStock={paperStock}
              title={socialTitle}
              message={socialMessage}
              senderName={senderName}
              shareUrl={sharePreviewUrl}
              imageUrl={
                sendKind === "card" && selectedCard
                  ? `/cards/${selectedCard.artworkKey}.png`
                  : undefined
              }
              defaultPhone={socialPhone}
              hashtags={socialHashtags
                .split(",")
                .map((h) => h.trim())
                .filter(Boolean)}
            />

            {socialResults.length > 0 && (
              <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-[#1B2A4A]">
                  Latest Social Dispatch Results
                </h3>
                <div className="mt-3 space-y-2">
                  {socialResults.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF9F7] px-3 py-2 text-xs"
                    >
                      <div>
                        <span
                          className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            r.status === "PUBLISHED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {r.status}
                        </span>
                        <span className="font-semibold capitalize">
                          {r.channel}
                        </span>
                        {r.externalId && (
                          <span className="ml-2 font-mono text-[11px] text-[#64748B]">
                            #{r.externalId}
                          </span>
                        )}
                      </div>
                      {r.targetUrl && (
                        <a
                          href={r.targetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#1B2A4A] underline"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LOGS & RETRY */}
      {activeTab === "logs" && (
        <div className="mt-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#1B2A4A]">
              Email Campaigns & Multi-Channel Activity
            </h2>
            <button
              type="button"
              onClick={refreshAllData}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D0C5] bg-white px-4 py-1.5 text-xs font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh Logs
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-[#E5E0D8] bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-[#1B2A4A]">
                Email Campaigns ({campaigns.length})
              </h3>
              <div className="mt-3 space-y-2.5">
                {campaigns.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No email campaigns sent yet.
                  </p>
                ) : (
                  campaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="rounded-2xl border border-[#E6DFD3] bg-[#FAF9F7] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#1B2A4A]">
                          {camp.subject}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#7C6239]">
                          {camp.provider.toUpperCase()}
                        </span>
                      </div>
                      <p className="mt-1 text-[#5A6475]">
                        Sent: {camp.sentCount}/{camp.totalRecipients} · Failed:{" "}
                        {camp.failedCount} · {new Date(camp.createdAt).toLocaleString()}
                      </p>
                      {camp.failedCount > 0 && (
                        <button
                          type="button"
                          onClick={() => handleResendFailed(camp)}
                          disabled={resendingCampaignId === camp.id}
                          className="mt-2 rounded-full bg-[#1B2A4A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#121D34] cursor-pointer"
                        >
                          {resendingCampaignId === camp.id
                            ? "Retrying..."
                            : "Resend Failed Recipients"}
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-[#E5E0D8] bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-[#1B2A4A]">
                Recent Recipient & Social Logs
              </h3>
              <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {emailLogs.slice(0, 20).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF9F7] px-3 py-2 text-xs"
                  >
                    <div>
                      <span
                        className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          log.status === "SENT"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        EMAIL · {log.status}
                      </span>
                      <span className="font-semibold text-[#1B2A4A]">
                        {log.recipientEmail}
                      </span>
                    </div>
                    {log.previewUrl && (
                      <a
                        href={log.previewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#7C6239] underline"
                      >
                        Preview <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}

                {socialLogs.slice(0, 20).map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-xs"
                  >
                    <div>
                      <span
                        className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          s.status === "PUBLISHED"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {s.channel.toUpperCase()} · {s.status}
                      </span>
                      <span className="font-medium text-[#1B2A4A]">
                        {s.title}
                      </span>
                    </div>
                    {s.targetUrl && (
                      <a
                        href={s.targetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#1B2A4A] underline"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PROVIDER & SOCIAL SETUP */}
      {activeTab === "config" && emailConfig && socialConfig && (
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          {/* Email Provider Card */}
          <div className="space-y-4 rounded-3xl border border-[#E5E0D8] bg-white p-6 shadow-sm">
            <h2 className="font-serif text-xl font-semibold text-[#1B2A4A]">
              Email Delivery Infrastructure
            </h2>
            <p className="text-xs text-[#5A6475]">
              Defaults to Ethereal live SMTP sandbox (real RFC email transmission with hosted browser preview URLs). Switch to Gmail/Outlook SMTP, Resend, or SendGrid for production inboxes.
            </p>

            <div className="flex flex-wrap gap-2">
              {(["ethereal", "smtp", "resend", "sendgrid"] as EmailProvider[]).map(
                (p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() =>
                      setEmailConfig({ ...emailConfig, provider: p })
                    }
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase cursor-pointer ${
                      emailConfig.provider === p
                        ? "bg-[#1B2A4A] text-white"
                        : "border border-[#D8D0C5] bg-[#FAF9F7] text-[#1B2A4A]"
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
            </div>

            {emailConfig.provider === "smtp" && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[#5A6475]">Presets:</span>
                <button
                  type="button"
                  onClick={() => applySmtpPreset("gmail")}
                  className="rounded-full border border-[#D8D0C5] px-3 py-1 hover:bg-[#F3F1EC] cursor-pointer"
                >
                  Gmail SMTP
                </button>
                <button
                  type="button"
                  onClick={() => applySmtpPreset("outlook")}
                  className="rounded-full border border-[#D8D0C5] px-3 py-1 hover:bg-[#F3F1EC] cursor-pointer"
                >
                  Outlook 365
                </button>
                <button
                  type="button"
                  onClick={() => applySmtpPreset("ses")}
                  className="rounded-full border border-[#D8D0C5] px-3 py-1 hover:bg-[#F3F1EC] cursor-pointer"
                >
                  Amazon SES
                </button>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  From Name
                </label>
                <input
                  type="text"
                  value={emailConfig.fromName}
                  onChange={(e) =>
                    setEmailConfig({ ...emailConfig, fromName: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  From Email
                </label>
                <input
                  type="email"
                  value={emailConfig.fromEmail}
                  onChange={(e) =>
                    setEmailConfig({
                      ...emailConfig,
                      fromEmail: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            {emailConfig.provider === "smtp" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="SMTP Host (e.g. smtp.gmail.com)"
                  value={emailConfig.smtpHost}
                  onChange={(e) =>
                    setEmailConfig({ ...emailConfig, smtpHost: e.target.value })
                  }
                  className="rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
                <input
                  type="number"
                  placeholder="Port (465 or 587)"
                  value={emailConfig.smtpPort}
                  onChange={(e) =>
                    setEmailConfig({
                      ...emailConfig,
                      smtpPort: Number(e.target.value) || 587,
                    })
                  }
                  className="rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="SMTP Username"
                  value={emailConfig.smtpUser}
                  onChange={(e) =>
                    setEmailConfig({ ...emailConfig, smtpUser: e.target.value })
                  }
                  className="rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
                <input
                  type="password"
                  placeholder="SMTP App Password"
                  value={emailConfig.smtpPass}
                  onChange={(e) =>
                    setEmailConfig({ ...emailConfig, smtpPass: e.target.value })
                  }
                  className="rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
              </div>
            )}

            {emailConfig.provider === "resend" && (
              <input
                type="password"
                placeholder="Resend API Key (re_...)"
                value={emailConfig.resendApiKey}
                onChange={(e) =>
                  setEmailConfig({
                    ...emailConfig,
                    resendApiKey: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
              />
            )}

            {emailConfig.provider === "sendgrid" && (
              <input
                type="password"
                placeholder="SendGrid API Key (SG....)"
                value={emailConfig.sendgridApiKey}
                onChange={(e) =>
                  setEmailConfig({
                    ...emailConfig,
                    sendgridApiKey: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
              />
            )}

            <button
              type="button"
              onClick={() => handleSaveEmailConfig("save")}
              disabled={savingEmailConfig}
              className="w-full rounded-full bg-[#1B2A4A] py-2.5 text-xs font-semibold text-white hover:bg-[#121D34] cursor-pointer"
            >
              {savingEmailConfig ? "Saving..." : "Save Email Provider Settings"}
            </button>

            <div className="border-t border-[#ECE8E0] pt-4">
              <label className="block text-xs font-semibold text-[#1B2A4A]">
                Send Live Test Email
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="email"
                  value={testEmailAddress}
                  onChange={(e) => setTestEmailAddress(e.target.value)}
                  placeholder="recipient@example.com"
                  className="flex-1 rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleSaveEmailConfig("test")}
                  disabled={testingEmail}
                  className="rounded-full bg-[#B8935A] px-4 py-1.5 text-xs font-bold text-[#1B2A4A] hover:bg-[#C9A46B] cursor-pointer"
                >
                  {testingEmail ? "Testing..." : "Send Test"}
                </button>
              </div>
              {configBanner && (
                <p className="mt-2 text-xs font-medium text-[#1B2A4A]">
                  {configBanner}
                </p>
              )}
              {testLog?.previewUrl && (
                <a
                  href={testLog.previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#7C6239] underline"
                >
                  Open Live Test Email Preview{" "}
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          {/* Social Channel Credentials Card */}
          <div className="space-y-4 rounded-3xl border border-[#E5E0D8] bg-white p-6 shadow-sm">
            <h2 className="font-serif text-xl font-semibold text-[#1B2A4A]">
              Social Channels & ConnectLn Integration
            </h2>
            <p className="text-xs text-[#5A6475]">
              ConnectLn posts directly out of the box. Add Meta Cloud / Graph or X API v2 tokens below for headless direct publishing on WhatsApp, Facebook Pages, Instagram, and X.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  ConnectLn Social Base URL
                </label>
                <input
                  type="text"
                  value={socialConfig.connectlnBaseUrl}
                  onChange={(e) =>
                    setSocialConfig({
                      ...socialConfig,
                      connectlnBaseUrl: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="WhatsApp Cloud Phone ID"
                  value={socialConfig.whatsappPhoneId}
                  onChange={(e) =>
                    setSocialConfig({
                      ...socialConfig,
                      whatsappPhoneId: e.target.value,
                    })
                  }
                  className="rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
                <input
                  type="password"
                  placeholder="WhatsApp Access Token"
                  value={socialConfig.whatsappAccessToken}
                  onChange={(e) =>
                    setSocialConfig({
                      ...socialConfig,
                      whatsappAccessToken: e.target.value,
                    })
                  }
                  className="rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Facebook Page ID"
                  value={socialConfig.facebookPageId}
                  onChange={(e) =>
                    setSocialConfig({
                      ...socialConfig,
                      facebookPageId: e.target.value,
                    })
                  }
                  className="rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
                <input
                  type="password"
                  placeholder="Facebook Page Token"
                  value={socialConfig.facebookPageToken}
                  onChange={(e) =>
                    setSocialConfig({
                      ...socialConfig,
                      facebookPageToken: e.target.value,
                    })
                  }
                  className="rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Instagram Business Account ID"
                  value={socialConfig.instagramAccountId}
                  onChange={(e) =>
                    setSocialConfig({
                      ...socialConfig,
                      instagramAccountId: e.target.value,
                    })
                  }
                  className="rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
                <input
                  type="password"
                  placeholder="Instagram Access Token"
                  value={socialConfig.instagramAccessToken}
                  onChange={(e) =>
                    setSocialConfig({
                      ...socialConfig,
                      instagramAccessToken: e.target.value,
                    })
                  }
                  className="rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
                />
              </div>

              <input
                type="password"
                placeholder="X API v2 Bearer Token"
                value={socialConfig.xBearerToken}
                onChange={(e) =>
                  setSocialConfig({
                    ...socialConfig,
                    xBearerToken: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1.5 text-xs"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveSocialConfig}
              disabled={savingSocialConfig}
              className="w-full rounded-full bg-[#1B2A4A] py-2.5 text-xs font-semibold text-white hover:bg-[#121D34] cursor-pointer"
            >
              {savingSocialConfig ? "Saving..." : "Save Social Channel Settings"}
            </button>

            {socialConfigBanner && (
              <p className="text-xs font-medium text-[#1B2A4A]">
                {socialConfigBanner}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
