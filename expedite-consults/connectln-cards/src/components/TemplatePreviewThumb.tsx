import React from "react";
import type { InvitationTemplate } from "@/lib/types";

export function TemplatePreviewThumb({
  template,
}: {
  template: InvitationTemplate;
}) {
  const firstInitial = template.defaultContent.host1Name.charAt(0) || "C";
  const secondInitial = template.defaultContent.host2Name
    ? template.defaultContent.host2Name.charAt(0)
    : "L";
  const initials = `${firstInitial}&${secondInitial}`;

  return (
    <div
      className="relative flex h-64 w-full items-center justify-center overflow-hidden rounded-t-2xl p-4"
      style={{ backgroundColor: template.accentBg }}
    >
      {/* Fine letterpress inset frame */}
      <div
        className="pointer-events-none absolute inset-3 rounded-xl border opacity-45"
        style={{ borderColor: template.accentGold }}
      />

      {/* Mini Invite Visual */}
      {template.opensWithKey === "envelope" && (
        <div className="relative flex h-48 w-36 flex-col items-center justify-end">
          {/* Emerging Card */}
          <div className="absolute top-1 z-10 flex h-32 w-28 flex-col items-center justify-center rounded-t-lg border border-[#E5E0D8] bg-white p-2 text-center shadow-sm">
            <span className="text-[7px] uppercase tracking-[0.2em] text-[#7C6239]">
              INVITATION
            </span>
            <span className="mt-1 font-serif text-xs font-semibold leading-tight text-[#1B2A4A]">
              {template.defaultContent.host1Name}
              {template.defaultContent.host2Name
                ? ` & ${template.defaultContent.host2Name}`
                : ""}
            </span>
            <span className="mt-1 h-px w-8 bg-[#B8935A]" />
            <span className="mt-1 text-[7.5px] text-[#5A6475]">
              {template.defaultContent.eventDate}
            </span>
          </div>
          {/* Envelope Pocket */}
          <div
            className="relative z-20 flex h-24 w-36 items-center justify-center rounded-b-lg border shadow-md"
            style={{
              backgroundColor: "#EFECE6",
              borderColor: "#D8D0C5",
            }}
          >
            {/* Wax Seal */}
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#E5CFA4] text-[10px] font-bold text-white shadow-md"
              style={{ backgroundColor: template.accentGold }}
            >
              {initials}
            </div>
          </div>
        </div>
      )}

      {template.opensWithKey === "estate-door" && (
        /* French Gatefold / Linen Pocketfold Rectangular Double-Flap Card */
        <div className="relative flex h-48 w-36 overflow-hidden rounded-lg border border-[#B8935A] bg-white shadow-md">
          {/* Left Gatefold Flap */}
          <div
            className="flex h-full w-1/2 flex-col justify-between border-r border-[#B8935A]/60 p-2"
            style={{ backgroundColor: template.accentPrimary }}
          >
            <div className="h-full w-full rounded-sm border border-[#E5CFA4]/40 p-1.5">
              <div className="h-full w-full border border-[#E5CFA4]/25" />
            </div>
          </div>
          {/* Right Gatefold Flap */}
          <div
            className="flex h-full w-1/2 flex-col justify-between p-2"
            style={{ backgroundColor: template.accentPrimary }}
          >
            <div className="h-full w-full rounded-sm border border-[#E5CFA4]/40 p-1.5">
              <div className="h-full w-full border border-[#E5CFA4]/25" />
            </div>
          </div>
          {/* Center Monogram Wax Seal */}
          <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#E5CFA4] bg-[#1B2A4A] text-[8.5px] font-bold text-[#F3DFB4] shadow">
            {initials}
          </div>
        </div>
      )}

      {template.opensWithKey === "curtain" && (
        <div className="relative flex h-48 w-36 overflow-hidden rounded-lg border border-[#B8935A] bg-white shadow-md">
          {/* Inner Peek */}
          <div className="flex h-full w-full flex-col items-center justify-center px-3 text-center">
            <span className="text-[9px] text-[#B8935A]">✦</span>
            <span className="mt-1 font-serif text-[11px] font-semibold leading-tight text-[#143D32]">
              {template.defaultContent.host1Name} &amp;{" "}
              {template.defaultContent.host2Name}
            </span>
          </div>
          {/* Left Velvet Drape */}
          <div
            className="absolute inset-y-0 left-0 w-[40%] border-r border-[#D4B47C]"
            style={{
              background:
                "linear-gradient(90deg, #0D2F25 0%, #174B3C 65%, #0F372B 100%)",
            }}
          />
          {/* Right Velvet Drape */}
          <div
            className="absolute inset-y-0 right-0 w-[40%] border-l border-[#D4B47C]"
            style={{
              background:
                "linear-gradient(270deg, #0D2F25 0%, #174B3C 65%, #0F372B 100%)",
            }}
          />
        </div>
      )}
    </div>
  );
}
