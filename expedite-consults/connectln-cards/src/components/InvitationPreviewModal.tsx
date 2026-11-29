"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { RotateCcw, X, ArrowRight } from "lucide-react";
import type { InvitationTemplate } from "@/lib/types";
import { InvitationStorybook } from "./InvitationStorybook";

export function InvitationPreviewModal({
  template,
  onClose,
}: {
  template: InvitationTemplate | null;
  onClose: () => void;
}) {
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    setOpened(false);
  }, [template]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (template) {
      window.addEventListener("keydown", handleKey);
    }
    return () => window.removeEventListener("keydown", handleKey);
  }, [template, onClose]);

  if (!template) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0F172A]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${template.name} animated invitation preview`}
    >
      {/* Top Bar */}
      <div className="mb-3 flex w-full max-w-lg items-start justify-between gap-4 text-white">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-2xl font-semibold text-white">
              {template.name}
            </h2>
            {template.badge && (
              <span className="rounded-full bg-[#B8935A] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#1B2A4A]">
                {template.badge}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-300">
            {template.opensWith} · {template.opensHint}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
          aria-label="Close preview"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Centered Mobile Storybook Frame */}
      <InvitationStorybook
        template={template}
        content={{
          occasion: template.occasion,
          ...template.defaultContent,
        }}
        opened={opened}
        onOpen={() => setOpened(true)}
        isPreview
      />

      {/* Bottom Controls */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setOpened(false)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Replay
        </button>

        <Link
          href={`/invitations/create?template=${encodeURIComponent(template.id)}`}
          className="inline-flex items-center gap-2 rounded-full bg-[#B8935A] px-5 py-2 text-xs font-bold text-[#1B2A4A] shadow-md transition hover:bg-[#D4B47C]"
        >
          <span>Use this template · ${template.price}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
