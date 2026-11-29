"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Mail,
  RotateCcw,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";
import { parseRecipientList } from "@/lib/recipient-parser";
import { INVITATION_OCCASIONS, INVITATION_TEMPLATES } from "@/lib/seed";
import type {
  DigitalInvitation,
  EmailCampaign,
  EmailDeliveryLog,
  EmailRecipient,
} from "@/lib/types";
import { InvitationStorybook } from "./InvitationStorybook";
import MultiChannelShareBar from "./MultiChannelShareBar";

export function CreateInvitationClient() {
  const searchParams = useSearchParams();
  const initialTemplateId = searchParams.get("template") || "botanical-arch";
  const matchedTemplate =
    INVITATION_TEMPLATES.find((t) => t.id === initialTemplateId) ||
    INVITATION_TEMPLATES[0];

  const [templateId, setTemplateId] = useState(matchedTemplate.id);
  const activeTemplate =
    INVITATION_TEMPLATES.find((t) => t.id === templateId) ||
    INVITATION_TEMPLATES[0];

  const [occasion, setOccasion] = useState(activeTemplate.occasion);
  const [invitationHeader, setInvitationHeader] = useState(
    activeTemplate.defaultContent.invitationHeader
  );
  const [host1Name, setHost1Name] = useState(
    activeTemplate.defaultContent.host1Name
  );
  const [host2Name, setHost2Name] = useState(
    activeTemplate.defaultContent.host2Name
  );
  const [eventSubtitle, setEventSubtitle] = useState(
    activeTemplate.defaultContent.eventSubtitle
  );
  const [headline, setHeadline] = useState(
    activeTemplate.defaultContent.headline
  );
  const [eventDate, setEventDate] = useState(
    activeTemplate.defaultContent.eventDate
  );
  const [eventTime, setEventTime] = useState(
    activeTemplate.defaultContent.eventTime
  );
  const [scheduleLine, setScheduleLine] = useState(
    activeTemplate.defaultContent.scheduleLine
  );
  const [dressCode, setDressCode] = useState(
    activeTemplate.defaultContent.dressCode
  );
  const [registryNote, setRegistryNote] = useState(
    activeTemplate.defaultContent.registryNote
  );
  const [venueName, setVenueName] = useState(
    activeTemplate.defaultContent.venueName
  );
  const [venueAddress, setVenueAddress] = useState(
    activeTemplate.defaultContent.venueAddress
  );
  const [storyQuote, setStoryQuote] = useState(
    activeTemplate.defaultContent.storyQuote
  );

  const [previewOpened, setPreviewOpened] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [published, setPublished] = useState<DigitalInvitation | null>(null);
  const [copied, setCopied] = useState(false);

  const [guestEmailsInput, setGuestEmailsInput] = useState("");
  const [sendingInvites, setSendingInvites] = useState(false);
  const [inviteEmailError, setInviteEmailError] = useState("");
  const [inviteCampaign, setInviteCampaign] = useState<EmailCampaign | null>(null);
  const [inviteLogs, setInviteLogs] = useState<EmailDeliveryLog[]>([]);

  const parsedGuestRecipients = useMemo(
    () => parseRecipientList(guestEmailsInput),
    [guestEmailsInput]
  );

  async function handleGuestCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setGuestEmailsInput((prev) =>
      prev.trim() ? `${prev.trim()}\n${text.trim()}` : text.trim()
    );
    e.target.value = "";
  }

  async function handleLoadSavedGuests() {
    try {
      const res = await fetch("/api/email/logs");
      const data = (await res.json()) as { savedRecipients?: EmailRecipient[] };
      const saved = data.savedRecipients ?? [];
      if (saved.length > 0) {
        const lines = saved
          .map((r) => (r.name ? `${r.name} <${r.email}>` : r.email))
          .join("\n");
        setGuestEmailsInput((prev) =>
          prev.trim() ? `${prev.trim()}\n${lines}` : lines
        );
      }
    } catch {
      // ignore
    }
  }

  async function handleEmailAllGuests() {
    if (!published) return;
    setInviteEmailError("");
    if (parsedGuestRecipients.length === 0) {
      setInviteEmailError("Enter at least one valid guest email address.");
      return;
    }
    setSendingInvites(true);
    try {
      const res = await fetch("/api/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "invitation",
          invitationSlug: published.slug,
          recipients: parsedGuestRecipients,
          senderName: published.host1Name,
        }),
      });
      const data = (await res.json()) as {
        campaign?: EmailCampaign;
        logs?: EmailDeliveryLog[];
        error?: string;
      };
      if (!res.ok) {
        setInviteEmailError(data.error || "Could not send guest invitations.");
      } else {
        setInviteCampaign(data.campaign ?? null);
        setInviteLogs(data.logs ?? []);
      }
    } catch {
      setInviteEmailError("Network error while sending invitations.");
    } finally {
      setSendingInvites(false);
    }
  }

  useEffect(() => {
    const tpl = INVITATION_TEMPLATES.find((t) => t.id === templateId);
    if (tpl) {
      setOccasion(tpl.occasion);
    }
  }, [templateId]);

  function handleSelectTemplate(id: string) {
    const tpl = INVITATION_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setTemplateId(id);
    setOccasion(tpl.occasion);
    setInvitationHeader(tpl.defaultContent.invitationHeader);
    setHost1Name(tpl.defaultContent.host1Name);
    setHost2Name(tpl.defaultContent.host2Name);
    setEventSubtitle(tpl.defaultContent.eventSubtitle);
    setHeadline(tpl.defaultContent.headline);
    setEventDate(tpl.defaultContent.eventDate);
    setEventTime(tpl.defaultContent.eventTime);
    setScheduleLine(tpl.defaultContent.scheduleLine);
    setDressCode(tpl.defaultContent.dressCode);
    setRegistryNote(tpl.defaultContent.registryNote);
    setVenueName(tpl.defaultContent.venueName);
    setVenueAddress(tpl.defaultContent.venueAddress);
    setStoryQuote(tpl.defaultContent.storyQuote);
    setPreviewOpened(false);
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!host1Name.trim() || !eventDate.trim() || !venueName.trim()) {
      setError("Please provide host name, event date, and venue name.");
      return;
    }

    setPublishing(true);
    try {
      const res = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId,
          occasion,
          invitationHeader,
          host1Name,
          host2Name,
          eventSubtitle,
          headline,
          eventDate,
          eventTime,
          scheduleLine,
          dressCode,
          registryNote,
          venueName,
          venueAddress,
          storyQuote,
          language: "en",
        }),
      });
      const data = (await res.json()) as {
        invitation?: DigitalInvitation;
        error?: string;
      };
      if (!res.ok || !data.invitation) {
        setError(data.error || "Could not publish invitation.");
      } else {
        setPublished(data.invitation);
      }
    } catch {
      setError("Network error while publishing.");
    } finally {
      setPublishing(false);
    }
  }

  function handleCopyLink() {
    if (!published || typeof window === "undefined") return;
    const url = `${window.location.origin}/invite/${published.slug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (published) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[#D8D0C5] bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EDF5EE] text-[#22543D]">
            <Sparkles className="h-7 w-7" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-[#7C6239]">
            DIGITAL INVITATION LIVE
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1B2A4A]">
            {published.host1Name}
            {published.host2Name ? ` & ${published.host2Name}` : ""}&apos;s
            Invitation is Ready!
          </h1>
          <p className="mt-2 text-sm text-[#5A6475]">
            Share this personalized animated storybook link with friends and family
            by text or email to collect live RSVPs &amp; entrée selections.
          </p>

          <div className="mt-6 flex items-center justify-between gap-2 rounded-2xl border border-[#D8D0C5] bg-[#FAF9F7] px-4 py-3 text-left">
            <span className="truncate font-mono text-xs font-semibold text-[#1B2A4A]">
              /invite/{published.slug}
            </span>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EFECE6] px-3 py-1.5 text-xs font-semibold text-[#1B2A4A] hover:bg-[#E5DFD3] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#22543D]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy link
                </>
              )}
            </button>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/invite/${published.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1B2A4A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#121D34]"
            >
              <span>Open live invitation</span>
              <ExternalLink className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setPublished(null)}
              className="rounded-full border border-[#D8D0C5] bg-white px-6 py-2.5 text-sm font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC] cursor-pointer"
            >
              Edit details
            </button>
          </div>

          <div className="mt-8 rounded-2xl border border-[#E5E0D8] bg-[#FAF9F7] p-5 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#1B2A4A]">
                <Mail className="h-4 w-4 text-[#B8935A]" />
                Email This Invitation to All Guests
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D8D0C5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC]">
                  <Upload className="h-3 w-3" />
                  Upload CSV
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleGuestCsvUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleLoadSavedGuests}
                  className="inline-flex items-center gap-1 rounded-full border border-[#D8D0C5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC] cursor-pointer"
                >
                  <Users className="h-3 w-3" />
                  Load Saved
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={guestEmailsInput}
              onChange={(e) => setGuestEmailsInput(e.target.value)}
              placeholder={"Clara Sterling <clara@example.com>, liam@example.com\nNoah Vance, noah@example.com"}
              className="mt-3 w-full rounded-xl border border-[#D8D0C5] bg-white px-3 py-2 text-xs text-[#1B2A4A] placeholder:text-[#94A3B8] focus:border-[#B8935A] focus:outline-none"
            />

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#7C6239]">
                {parsedGuestRecipients.length} guest email
                {parsedGuestRecipients.length === 1 ? "" : "s"} ready
              </span>
              <button
                type="button"
                onClick={handleEmailAllGuests}
                disabled={sendingInvites}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1B2A4A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#121D34] disabled:opacity-60 cursor-pointer"
              >
                <Mail className="h-3.5 w-3.5" />
                {sendingInvites
                  ? "Sending guest invitations..."
                  : `Email All Guests (${parsedGuestRecipients.length})`}
              </button>
            </div>

            {inviteEmailError && (
              <p className="mt-2 rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
                {inviteEmailError}
              </p>
            )}

            {inviteLogs.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {inviteCampaign && (
                  <p className="text-xs font-semibold text-emerald-800">
                    Dispatched {inviteCampaign.sentCount}/{inviteCampaign.totalRecipients} via{" "}
                    {inviteCampaign.provider.toUpperCase()}
                  </p>
                )}
                {inviteLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-xs"
                  >
                    <span>
                      <span
                        className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          log.status !== "FAILED"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {log.status}
                      </span>
                      {log.recipientName
                        ? `${log.recipientName} <${log.recipientEmail}>`
                        : log.recipientEmail}
                    </span>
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
            )}
          </div>

          <div className="mt-6">
            <MultiChannelShareBar
              title={`${published.host1Name}${published.host2Name ? ` & ${published.host2Name}` : ""} — ${published.headline}`}
              message={`${published.eventDate} at ${published.eventTime} · ${published.venueName}`}
              senderName={published.host1Name}
              shareUrl={
                typeof window !== "undefined"
                  ? `${window.location.origin}/invite/${published.slug}`
                  : `/invite/${published.slug}`
              }
              hashtags={["ConnectLnKeepsake", "Invitation", published.occasion.replace(/[^a-zA-Z0-9]/g, "")]}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/invitations"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A6475] hover:text-[#1B2A4A]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to invitation templates
      </Link>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#1B2A4A] sm:text-4xl">
            Craft your animated invitation
          </h1>
          <p className="mt-1 text-sm text-[#5A6475]">
            Customize every name, ceremony schedule, dress code, registry, and venue—live preview updates as you type.
          </p>
        </div>
        <span className="rounded-full bg-[#EFECE6] px-4 py-1.5 text-xs font-bold text-[#1B2A4A]">
          {activeTemplate.name} · ${activeTemplate.price}
        </span>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        {/* LEFT: Form */}
        <form onSubmit={handlePublish} className="space-y-6 lg:col-span-7">
          {/* Template Selector */}
          <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5">
            <h2 className="text-sm font-bold text-[#1B2A4A]">
              1. Choose design &amp; opening animation
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {INVITATION_TEMPLATES.map((tpl) => {
                const selected = tpl.id === templateId;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left transition cursor-pointer ${
                      selected
                        ? "border-[#1B2A4A] bg-[#F3F1EC] ring-1 ring-[#1B2A4A]"
                        : "border-[#D8D0C5] bg-[#FAF9F7] hover:border-[#B8935A]"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-[#1B2A4A]">
                        {tpl.name}
                      </p>
                      <p className="text-[11px] text-[#5A6475]">
                        Opens: {tpl.opensWith}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#7C6239]">
                      ${tpl.price}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#5A6475]">
                Occasion
              </label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
              >
                {INVITATION_OCCASIONS.map((occ) => (
                  <option key={occ.id} value={occ.id}>
                    {occ.icon} {occ.nameEn} ({occ.nameFr})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Couple / Host Names */}
          <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5">
            <h2 className="text-sm font-bold text-[#1B2A4A]">
              2. Couple or host wording
            </h2>
            <div className="mt-3">
              <label className="block text-xs font-semibold text-[#5A6475]">
                Formal Invitation Header (above names)
              </label>
              <input
                type="text"
                value={invitationHeader}
                onChange={(e) => setInvitationHeader(e.target.value)}
                placeholder="Together with their families"
                className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
              />
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Primary Name *
                </label>
                <input
                  type="text"
                  required
                  value={host1Name}
                  onChange={(e) => setHost1Name(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Partner / Co-host Name
                </label>
                <input
                  type="text"
                  value={host2Name}
                  onChange={(e) => setHost2Name(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Formal Subtitle (below names)
                </label>
                <input
                  type="text"
                  value={eventSubtitle}
                  onChange={(e) => setEventSubtitle(e.target.value)}
                  placeholder="Request the honor of your presence"
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Poetic Tagline
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Date, Schedule, Dress Code, Registry, Venue & Story */}
          <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5">
            <h2 className="text-sm font-bold text-[#1B2A4A]">
              3. Schedule, dress code, venue &amp; story
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Event Date *
                </label>
                <input
                  type="text"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Ceremony &amp; Reception Time
                </label>
                <input
                  type="text"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Schedule of Events (separate items with ·)
                </label>
                <input
                  type="text"
                  value={scheduleLine}
                  onChange={(e) => setScheduleLine(e.target.value)}
                  placeholder="4:30 PM Ceremony · 5:30 PM Cocktail Hour · 7:00 PM Dinner & Dancing"
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Dress Code
                </label>
                <input
                  type="text"
                  value={dressCode}
                  onChange={(e) => setDressCode(e.target.value)}
                  placeholder="Black Tie Optional"
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Registry Note
                </label>
                <input
                  type="text"
                  value={registryNote}
                  onChange={(e) => setRegistryNote(e.target.value)}
                  placeholder="Crate & Barrel · Williams Sonoma · Zola"
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Venue Name *
                </label>
                <input
                  type="text"
                  required
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Venue Address / City
                </label>
                <input
                  type="text"
                  value={venueAddress}
                  onChange={(e) => setVenueAddress(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-semibold text-[#5A6475]">
                Our Story Quote
              </label>
              <textarea
                rows={3}
                value={storyQuote}
                onChange={(e) => setStoryQuote(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#E5B8B8] bg-[#FDF2F2] px-4 py-3 text-xs font-medium text-[#8B2323]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={publishing}
            className="w-full rounded-full bg-[#1B2A4A] py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#121D34] disabled:opacity-60 cursor-pointer"
          >
            {publishing
              ? "Publishing your digital invitation..."
              : `Publish shareable invitation · $${activeTemplate.price}`}
          </button>
        </form>

        {/* RIGHT: Live Mobile Storybook Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 flex flex-col items-center rounded-3xl border border-[#E5E0D8] bg-[#1B2A4A] p-6 text-white shadow-lg">
            <div className="mb-4 flex w-full items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5CFA4]">
                  LIVE MOBILE PREVIEW
                </p>
                <p className="text-xs text-slate-300">
                  {activeTemplate.name} ({activeTemplate.opensWith})
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPreviewOpened((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                {previewOpened ? "Test Opening" : "Show Inside"}
              </button>
            </div>

            <InvitationStorybook
              template={activeTemplate}
              content={{
                occasion,
                invitationHeader,
                host1Name: host1Name || "Clara Sterling",
                host2Name,
                eventSubtitle,
                headline,
                eventDate: eventDate || "Saturday, May 15, 2027",
                eventTime,
                scheduleLine,
                dressCode,
                registryNote,
                venueName: venueName || "THE CONSERVATORY AT CENTRAL PARK",
                venueAddress,
                storyQuote,
              }}
              opened={previewOpened}
              onOpen={() => setPreviewOpened(true)}
              isPreview
            />
          </div>
        </div>
      </div>
    </div>
  );
}
