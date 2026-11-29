"use client";

import React, { useState } from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Gift,
  MapPin,
  Shirt,
  Sparkles,
  Utensils,
} from "lucide-react";
import { ENTREE_OPTIONS } from "@/lib/seed";
import type {
  EntreePreference,
  InvitationRsvp,
  InvitationTemplate,
} from "@/lib/types";

export interface StorybookContent {
  occasion: string;
  invitationHeader: string;
  host1Name: string;
  host2Name: string;
  eventSubtitle: string;
  headline: string;
  eventDate: string;
  eventTime: string;
  scheduleLine: string;
  dressCode: string;
  registryNote: string;
  venueName: string;
  venueAddress: string;
  storyQuote: string;
}

interface InvitationStorybookProps {
  template: InvitationTemplate;
  content: StorybookContent;
  opened: boolean;
  onOpen: () => void;
  isPreview?: boolean;
  slug?: string;
  initialRsvps?: InvitationRsvp[];
}

export function InvitationStorybook({
  template,
  content,
  opened,
  onOpen,
  isPreview = false,
  slug,
  initialRsvps = [],
}: InvitationStorybookProps) {
  const [showMapToast, setShowMapToast] = useState(false);
  const [rsvps, setRsvps] = useState<InvitationRsvp[]>(initialRsvps);
  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [guestsCount, setGuestsCount] = useState(2);
  const [attending, setAttending] = useState<"yes" | "maybe" | "no">("yes");
  const [entreePreference, setEntreePreference] =
    useState<EntreePreference>("Filet Mignon");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const initials = `${content.host1Name.charAt(0) || "C"} & ${
    content.host2Name ? content.host2Name.charAt(0) : "L"
  }`;

  const scheduleParts = (content.scheduleLine || content.eventTime || "")
    .split("·")
    .map((part) => part.trim())
    .filter(Boolean);

  async function handleRsvpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPreview) {
      setSubmittedMsg(
        "Preview RSVP recorded! Publish your invite to collect real guest RSVPs."
      );
      return;
    }
    if (!slug) return;
    if (!guestName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/invitations/${encodeURIComponent(slug)}/rsvp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            guestName: guestName.trim(),
            phone: phone.trim(),
            guestsCount,
            attending,
            entreePreference: attending === "no" ? undefined : entreePreference,
            note: note.trim(),
          }),
        }
      );
      const data = (await res.json()) as {
        rsvp?: InvitationRsvp;
        error?: string;
      };
      if (!res.ok || !data.rsvp) {
        setErrorMsg(data.error || "Could not submit RSVP.");
      } else {
        setRsvps((prev) => [data.rsvp!, ...prev]);
        setSubmittedMsg(
          `Thank you, ${data.rsvp.guestName}! Your RSVP has been saved.`
        );
        setGuestName("");
        setPhone("");
        setNote("");
      }
    } catch {
      setErrorMsg("Network error while saving RSVP.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative mx-auto h-[610px] w-[328px] sm:w-[360px] overflow-hidden rounded-[38px] border-[7px] border-[#0F172A] bg-[#FAF9F7] shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
      {/* Top Phone Speaker Notch */}
      <div className="pointer-events-none absolute left-1/2 top-2.5 z-50 h-4 w-24 -translate-x-1/2 rounded-full bg-[#0F172A]/90" />

      {/* INNER SCROLLABLE INVITATION VIEWPORT */}
      <div
        className={`relative h-full w-full overflow-y-auto scroll-smooth transition-opacity duration-700 ${
          opened ? "opacity-100" : "opacity-25 pointer-events-none"
        }`}
        style={{ backgroundColor: template.accentBg }}
      >
        {/* Floating Botanical Petals */}
        {opened && (
          <div className="pointer-events-none sticky top-0 z-20 h-0 w-full overflow-visible">
            {[
              { left: "10%", delay: "0s", alt: false },
              { left: "28%", delay: "1.5s", alt: true },
              { left: "54%", delay: "0.7s", alt: false },
              { left: "76%", delay: "2.3s", alt: true },
              { left: "88%", delay: "3.1s", alt: false },
            ].map((petal, idx) => (
              <div
                key={idx}
                className={`absolute top-2 h-3 w-2 rounded-full bg-white shadow-xs ring-1 ring-[#E5E0D8]/70 ${
                  petal.alt ? "animate-float-petal-alt" : "animate-float-petal"
                }`}
                style={{ left: petal.left, animationDelay: petal.delay }}
              />
            ))}
          </div>
        )}

        <div className="relative z-10 flex flex-col items-center px-5 pb-12 pt-12 text-center">
          {/* Champagne Top Divider Strip */}
          <div className="mb-4 flex w-full items-center justify-center gap-2">
            <span className="h-px flex-1 bg-[#B8935A]/50" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#7C6239]">
              {content.occasion || "CELEBRATION"}
            </span>
            <span className="h-px flex-1 bg-[#B8935A]/50" />
          </div>

          {/* Western Botanical / Crest Artwork */}
          <svg viewBox="0 0 120 68" className="mb-3 h-14 w-28" aria-hidden="true">
            <path d="M18 46 Q24 22 46 18" fill="none" stroke="#4D6E48" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M102 46 Q96 22 74 18" fill="none" stroke="#4D6E48" strokeWidth="1.8" strokeLinecap="round" />
            <ellipse cx="32" cy="27" rx="6" ry="3" fill="#7D9B76" transform="rotate(-30 32 27)" />
            <ellipse cx="88" cy="27" rx="6" ry="3" fill="#7D9B76" transform="rotate(30 88 27)" />
            <rect x="42" y="14" width="36" height="40" rx="4" fill="white" stroke="#B8935A" strokeWidth="1.5" />
            <text
              x="60"
              y="39"
              textAnchor="middle"
              fill="#1B2A4A"
              fontSize="13"
              fontWeight="600"
              style={{ fontFamily: "var(--font-serif), Georgia, serif" }}
            >
              {initials}
            </text>
          </svg>

          {/* Western Formal Invitation Header */}
          {content.invitationHeader && (
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7C6239]">
              {content.invitationHeader}
            </p>
          )}

          {/* Couple / Host Names */}
          <div className="space-y-0.5">
            <h3 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1B2A4A]">
              {content.host1Name}
            </h3>

            {content.host2Name && (
              <>
                <div className="py-0.5 font-serif text-xl italic text-[#B8935A]">
                  &amp;
                </div>
                <h3 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1B2A4A]">
                  {content.host2Name}
                </h3>
              </>
            )}
          </div>

          {content.eventSubtitle && (
            <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5A6475]">
              {content.eventSubtitle}
            </p>
          )}

          <p className="mt-3 font-serif text-lg italic text-[#424C5C]">
            {content.headline}
          </p>

          {/* Scroll Prompt */}
          <div className="mt-4 flex flex-col items-center gap-1 text-[#7C6239]">
            <span className="text-[9px] font-bold tracking-[0.3em] uppercase">
              SCROLL
            </span>
            <ChevronDown className="h-4 w-4 animate-gentle-bounce" />
          </div>

          {/* Date & Time Pill */}
          <div className="mt-5 w-full rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-xs">
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#1B2A4A]">
              <Calendar className="h-3.5 w-3.5 text-[#B8935A]" />
              <span>{content.eventDate}</span>
            </div>
            {content.eventTime && (
              <div className="mt-1.5 flex items-center justify-center gap-1.5 text-[11px] text-[#5A6475]">
                <Clock className="h-3 w-3 text-[#B8935A]" />
                <span>{content.eventTime}</span>
              </div>
            )}
          </div>

          {/* Schedule of Events Card */}
          {scheduleParts.length > 0 && (
            <div className="mt-4 w-full rounded-2xl border border-[#E5E0D8] bg-white p-4 text-left shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B8935A]">
                SCHEDULE OF EVENTS
              </p>
              <ul className="mt-2.5 space-y-2">
                {scheduleParts.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-2.5 rounded-xl bg-[#FAF9F7] px-3 py-2 text-xs font-medium text-[#1B2A4A]"
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#B8935A]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Dress Code & Registry Card */}
          {(content.dressCode || content.registryNote) && (
            <div className="mt-4 w-full rounded-2xl border border-[#E5E0D8] bg-white p-4 text-left shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B8935A]">
                DRESS CODE &amp; REGISTRY
              </p>
              <div className="mt-2.5 space-y-2.5 text-xs">
                {content.dressCode && (
                  <div className="flex items-start gap-2">
                    <Shirt className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7C6239]" />
                    <div>
                      <span className="font-semibold text-[#1B2A4A]">
                        Attire:{" "}
                      </span>
                      <span className="text-[#5A6475]">{content.dressCode}</span>
                    </div>
                  </div>
                )}
                {content.registryNote && (
                  <div className="flex items-start gap-2">
                    <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7C6239]" />
                    <div>
                      <span className="font-semibold text-[#1B2A4A]">
                        Registry:{" "}
                      </span>
                      <span className="text-[#5A6475]">
                        {content.registryNote}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Reception Venue Card + Stylized Street Map SVG */}
          <div className="mt-4 w-full overflow-hidden rounded-2xl border border-[#E5E0D8] bg-white text-left shadow-xs">
            <div className="p-4 pb-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B8935A]">
                VENUE &amp; RECEPTION
              </p>
              <h4 className="mt-1 font-serif text-lg font-bold tracking-wide text-[#1B2A4A]">
                {content.venueName}
              </h4>
              <p className="text-xs text-[#5A6475]">{content.venueAddress}</p>
            </div>

            {/* Stylized Street Map SVG */}
            <div className="relative h-32 w-full border-t border-[#ECE8E0] bg-[#ECEAE4]">
              <svg viewBox="0 0 320 130" className="h-full w-full" aria-hidden="true">
                <rect x="14" y="16" width="120" height="96" rx="12" fill="#D5E3C8" />
                <ellipse cx="64" cy="78" rx="28" ry="18" fill="#C7DFE0" />
                <path d="M148 0 L152 130" stroke="#FFFFFF" strokeWidth="7" fill="none" />
                <path d="M0 54 L320 50" stroke="#FFFFFF" strokeWidth="6" fill="none" />
                <path d="M232 0 L236 130" stroke="#F8F7F4" strokeWidth="4.5" fill="none" />
                <path d="M150 96 L320 92" stroke="#F8F7F4" strokeWidth="3.5" fill="none" />
                <text x="164" y="45" fontSize="8" fill="#5A6475" fontWeight="600">
                  105th St &amp; 5th Ave
                </text>
                <g transform="translate(152, 54)">
                  <circle cx="0" cy="4" r="14" fill="#B8935A" opacity="0.25" />
                  <path
                    d="M0 -18 C-7 -18, -12 -12, -12 -6 C-12 3, 0 14, 0 14 C0 14, 12 3, 12 -6 C12 -12, 7 -18, 0 -18 Z"
                    fill="#1B2A4A"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <circle cx="0" cy="-6" r="4" fill="#FFFFFF" />
                </g>
              </svg>
              <button
                type="button"
                onClick={() => setShowMapToast((prev) => !prev)}
                className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#1B2A4A] px-3 py-1 text-[11px] font-semibold text-white shadow cursor-pointer hover:bg-[#121D34]"
              >
                <MapPin className="h-3 w-3 text-[#E5CFA4]" />
                Directions
              </button>
            </div>
            {showMapToast && (
              <div className="border-t border-[#ECE8E0] bg-[#F3F1EC] px-4 py-2 text-[11px] text-[#424C5C]">
                📍 {content.venueName}, {content.venueAddress}
              </div>
            )}
          </div>

          {/* OUR STORY Quote */}
          <div className="mt-4 w-full rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-xs">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#7C6239]">
              OUR STORY
            </p>
            <blockquote className="mt-2 font-serif text-base italic leading-relaxed text-[#1B2A4A]">
              &ldquo;{content.storyQuote}&rdquo;
            </blockquote>
          </div>

          {/* Western RSVP Card */}
          <div className="mt-4 w-full rounded-2xl border border-[#E5E0D8] bg-white p-4 text-left shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#7C6239]">
                KINDLY RESPOND · RSVP
              </p>
              <Sparkles className="h-3.5 w-3.5 text-[#B8935A]" />
            </div>

            <form onSubmit={handleRsvpSubmit} className="mt-3 space-y-2.5">
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-2 text-xs text-[#1B2A4A] placeholder:text-[#8A94A6] focus:border-[#B8935A] focus:outline-none"
              />

              {!isPreview && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    className="w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-2 text-xs text-[#1B2A4A] placeholder:text-[#8A94A6] focus:border-[#B8935A] focus:outline-none"
                  />
                  <select
                    value={guestsCount}
                    onChange={(e) => setGuestsCount(Number(e.target.value))}
                    aria-label="Party size"
                    className="w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-2.5 py-2 text-xs text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        Party of {n}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { val: "yes", label: "Joyfully Accepts" },
                    { val: "maybe", label: "Tentative" },
                    { val: "no", label: "Regretfully Declines" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setAttending(opt.val)}
                    className={`rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold leading-tight transition cursor-pointer ${
                      attending === opt.val
                        ? "border-[#1B2A4A] bg-[#1B2A4A] text-white"
                        : "border-[#D8D0C5] bg-[#FAF9F7] text-[#5A6475]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {attending !== "no" && (
                <div>
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#7C6239]">
                    <Utensils className="h-3 w-3" />
                    Entrée Preference
                  </label>
                  <select
                    value={entreePreference}
                    onChange={(e) =>
                      setEntreePreference(e.target.value as EntreePreference)
                    }
                    className="w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-2.5 py-2 text-xs text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                  >
                    {ENTREE_OPTIONS.map((entree) => (
                      <option key={entree} value={entree}>
                        {entree}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {!isPreview && (
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Dietary notes, song request, or warm wishes..."
                  className="w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-2 text-xs text-[#1B2A4A] placeholder:text-[#8A94A6] focus:border-[#B8935A] focus:outline-none"
                />
              )}

              {errorMsg && (
                <p className="text-[11px] font-medium text-[#9E2B2B]">
                  {errorMsg}
                </p>
              )}
              {submittedMsg && (
                <div className="flex items-start gap-1.5 rounded-xl bg-[#EDF5EE] p-2.5 text-[11px] font-medium text-[#22543D]">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{submittedMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[#1B2A4A] py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#121D34] disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? "Sending..."
                  : isPreview
                  ? "Test RSVP Interaction"
                  : "Submit RSVP"}
              </button>
            </form>

            {!isPreview && rsvps.length > 0 && (
              <div className="mt-4 border-t border-[#ECE8E0] pt-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7C6239]">
                  Guest Responses ({rsvps.length})
                </p>
                <div className="mt-2 max-h-40 space-y-2 overflow-y-auto pr-1">
                  {rsvps.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl bg-[#FAF9F7] p-2.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between font-semibold text-[#1B2A4A]">
                        <span>{r.guestName}</span>
                        <span className="rounded-full bg-[#EFECE6] px-2 py-0.5 text-[10px] text-[#5A6475]">
                          {r.attending === "yes"
                            ? `${r.guestsCount} attending`
                            : r.attending === "no"
                            ? "declined"
                            : "tentative"}
                        </span>
                      </div>
                      {r.entreePreference && r.attending !== "no" && (
                        <p className="mt-0.5 text-[10px] font-medium text-[#7C6239]">
                          Entrée: {r.entreePreference}
                        </p>
                      )}
                      {r.note && (
                        <p className="mt-1 text-[#5A6475]">&ldquo;{r.note}&rdquo;</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          INTERACTIVE OPENING OVERLAYS (3 DISTINCT ANIMATIONS)
         ===================================================================== */}

      {/* 1. SEALED ENVELOPE OVERLAY */}
      {template.opensWithKey === "envelope" && (
        <div
          className={`perspective-1000 absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#EBE8E1] transition-all duration-700 ease-in-out ${
            opened ? "pointer-events-none opacity-0 scale-105" : "opacity-100"
          }`}
        >
          {/* Rising Card Peek */}
          <div
            className={`absolute left-1/2 top-16 w-[84%] -translate-x-1/2 rounded-t-2xl border border-[#D8D0C5] bg-white p-5 text-center shadow-lg transition-transform duration-700 ${
              opened ? "-translate-y-24" : "translate-y-4"
            }`}
          >
            <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-[#7C6239]">
              CONNECTLN KEEPSAKE
            </p>
            <p className="mt-2 font-serif text-xl font-semibold text-[#1B2A4A]">
              {content.host1Name}
              {content.host2Name ? ` & ${content.host2Name}` : ""}
            </p>
            <p className="mt-1 text-[11px] text-[#5A6475]">{content.eventDate}</p>
          </div>

          {/* Envelope Body */}
          <div className="relative mt-28 h-[320px] w-[90%] overflow-visible rounded-b-2xl border border-[#D1C9BC] bg-[#E5E0D5] shadow-xl">
            {/* Envelope Flap */}
            <div
              className={`preserve-3d absolute left-0 right-0 top-0 h-40 origin-top transition-transform duration-700 ${
                opened ? "[transform:rotateX(170deg)]" : "[transform:rotateX(0deg)]"
              }`}
            >
              <svg viewBox="0 0 300 160" className="h-full w-full drop-shadow-md" preserveAspectRatio="none">
                <polygon points="0,0 300,0 150,140" fill="#F3F1EC" stroke="#D1C9BC" strokeWidth="1.5" />
              </svg>
            </div>

            {/* Interactive Wax Seal Button */}
            <button
              type="button"
              onClick={onOpen}
              className="animate-seal-pulse absolute left-1/2 top-[118px] z-20 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 border-[#E5CFA4] bg-gradient-to-br from-[#C8A66A] to-[#8F6F3D] text-white cursor-pointer"
              aria-label="Tap wax seal to open invitation"
            >
              <span className="font-serif text-base font-bold tracking-wider">
                {initials}
              </span>
              <span className="text-[8px] uppercase tracking-widest opacity-90">
                TAP SEAL
              </span>
            </button>

            <div className="absolute bottom-8 inset-x-0 text-center px-6">
              <p className="font-serif text-lg font-semibold text-[#1B2A4A]">
                You are cordially invited
              </p>
              <p className="mt-1 text-xs text-[#5A6475]">
                Tap the gold wax seal to unseal &amp; read
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. FRENCH GATEFOLD / LINEN POCKETFOLD DOUBLE-FLAP OVERLAY */}
      {template.opensWithKey === "estate-door" && (
        <div
          className={`perspective-1000 absolute inset-0 z-30 flex overflow-hidden transition-opacity duration-500 ${
            opened ? "pointer-events-none opacity-0 delay-500" : "opacity-100"
          }`}
          onClick={!opened ? onOpen : undefined}
        >
          {/* Left Linen Gatefold Panel */}
          <div
            className={`relative flex h-full w-1/2 origin-left flex-col justify-between border-r border-[#B8935A] p-4 transition-transform duration-700 ease-out cursor-pointer ${
              opened ? "[transform:rotateY(-112deg)]" : "[transform:rotateY(0deg)]"
            }`}
            style={{ backgroundColor: template.accentPrimary }}
          >
            <div className="flex h-full w-full flex-col justify-between rounded border border-[#E5CFA4]/45 p-3">
              <div className="h-px w-full bg-[#E5CFA4]/35" />
              <div className="h-full my-3 border border-[#E5CFA4]/25" />
              <div className="h-px w-full bg-[#E5CFA4]/35" />
            </div>
          </div>

          {/* Right Linen Gatefold Panel */}
          <div
            className={`relative flex h-full w-1/2 origin-right flex-col justify-between border-l border-[#B8935A] p-4 transition-transform duration-700 ease-out cursor-pointer ${
              opened ? "[transform:rotateY(112deg)]" : "[transform:rotateY(0deg)]"
            }`}
            style={{ backgroundColor: template.accentPrimary }}
          >
            <div className="flex h-full w-full flex-col justify-between rounded border border-[#E5CFA4]/45 p-3">
              <div className="h-px w-full bg-[#E5CFA4]/35" />
              <div className="h-full my-3 border border-[#E5CFA4]/25" />
              <div className="h-px w-full bg-[#E5CFA4]/35" />
            </div>
          </div>

          {!opened && (
            <button
              type="button"
              onClick={onOpen}
              className="animate-seal-pulse absolute left-1/2 top-1/2 z-40 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 border-[#E5CFA4] bg-[#1B2A4A]/95 text-white shadow-2xl cursor-pointer"
            >
              <span className="font-serif text-lg font-bold text-[#F3DFB4]">
                {initials}
              </span>
              <span className="mt-0.5 text-[9px] uppercase tracking-widest text-slate-200">
                TAP TO OPEN
              </span>
            </button>
          )}
        </div>
      )}

      {/* 3. VELVET CURTAIN OVERLAY */}
      {template.opensWithKey === "curtain" && (
        <div
          className={`absolute inset-0 z-30 flex overflow-hidden transition-opacity duration-500 ${
            opened ? "pointer-events-none opacity-0 delay-500" : "opacity-100"
          }`}
          onClick={!opened ? onOpen : undefined}
        >
          <div
            className={`relative h-full w-1/2 border-r-2 border-[#D4B47C] transition-transform duration-700 ease-in-out cursor-pointer ${
              opened ? "-translate-x-[96%]" : "translate-x-0"
            }`}
            style={{
              background:
                "repeating-linear-gradient(90deg, #0D2F25 0px, #174B3C 18px, #0F372B 36px)",
            }}
          >
            <div className="absolute right-3 top-1/2 h-24 w-1.5 -translate-y-1/2 rounded-full bg-[#D4B47C] opacity-80" />
          </div>

          <div
            className={`relative h-full w-1/2 border-l-2 border-[#D4B47C] transition-transform duration-700 ease-in-out cursor-pointer ${
              opened ? "translate-x-[96%]" : "translate-x-0"
            }`}
            style={{
              background:
                "repeating-linear-gradient(90deg, #0F372B 0px, #174B3C 18px, #0D2F25 36px)",
            }}
          >
            <div className="absolute left-3 top-1/2 h-24 w-1.5 -translate-y-1/2 rounded-full bg-[#D4B47C] opacity-80" />
          </div>

          {!opened && (
            <button
              type="button"
              onClick={onOpen}
              className="animate-seal-pulse absolute left-1/2 top-1/2 z-40 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 border-[#E5CFA4] bg-[#0F372B]/95 text-white shadow-2xl cursor-pointer"
            >
              <span className="font-serif text-lg font-bold text-[#F3DFB4]">
                {initials}
              </span>
              <span className="mt-0.5 text-[9px] uppercase tracking-widest text-slate-200">
                PART CURTAINS
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
