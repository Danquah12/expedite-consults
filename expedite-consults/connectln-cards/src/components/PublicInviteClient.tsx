"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Copy, RotateCcw, Sparkles } from "lucide-react";
import type { DigitalInvitation, InvitationTemplate } from "@/lib/types";
import { InvitationStorybook } from "./InvitationStorybook";
import MultiChannelShareBar from "./MultiChannelShareBar";

export function PublicInviteClient({
  invitation,
  template,
}: {
  invitation: DigitalInvitation;
  template: InvitationTemplate;
}) {
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  function copyLink() {
    if (typeof window === "undefined") return;
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-gradient-to-b from-[#131F38] via-[#1B2A4A] to-[#0F182D] px-4 py-10 text-white">
      <div className="mx-auto flex max-w-3xl flex-col items-center">
        <div className="mb-5 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-[#E5CFA4]">
            <Sparkles className="h-3 w-3" />
            CONNECTLN KEEPSAKE DIGITAL INVITE
          </span>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-white sm:text-4xl">
            {invitation.host1Name}
            {invitation.host2Name ? ` & ${invitation.host2Name}` : ""}
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            {template.opensWith} · {template.opensHint}
          </p>
        </div>

        <InvitationStorybook
          template={template}
          content={{
            occasion: invitation.occasion,
            invitationHeader:
              invitation.invitationHeader ||
              template.defaultContent.invitationHeader,
            host1Name: invitation.host1Name,
            host2Name: invitation.host2Name,
            eventSubtitle:
              invitation.eventSubtitle || template.defaultContent.eventSubtitle,
            headline: invitation.headline,
            eventDate: invitation.eventDate,
            eventTime: invitation.eventTime,
            scheduleLine:
              invitation.scheduleLine || template.defaultContent.scheduleLine,
            dressCode:
              invitation.dressCode || template.defaultContent.dressCode,
            registryNote:
              invitation.registryNote || template.defaultContent.registryNote,
            venueName: invitation.venueName,
            venueAddress: invitation.venueAddress,
            storyQuote: invitation.storyQuote,
          }}
          opened={opened}
          onOpen={() => setOpened(true)}
          isPreview={false}
          slug={invitation.slug}
          initialRsvps={invitation.rsvps}
        />

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setOpened(false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay animation
          </button>

          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#7AE582]" />
                Link copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Share invitation
              </>
            )}
          </button>

          <Link
            href={`/invitations/create?template=${encodeURIComponent(template.id)}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#B8935A] px-5 py-2 text-xs font-bold text-[#1B2A4A] hover:bg-[#D4B47C]"
          >
            Create your own invite
          </Link>
        </div>

        <div className="mt-6 w-full">
          <MultiChannelShareBar
            compact
            title={`${invitation.host1Name}${invitation.host2Name ? ` & ${invitation.host2Name}` : ""} — ${invitation.headline}`}
            message={`${invitation.eventDate} at ${invitation.eventTime} · ${invitation.venueName}`}
            senderName={invitation.host1Name}
            shareUrl={`/invite/${invitation.slug}`}
            hashtags={["ConnectLnKeepsake", "Invitation", invitation.occasion.replace(/[^a-zA-Z0-9]/g, "")]}
          />
        </div>
      </div>
    </div>
  );
}
