"use client";

import React, { useState } from "react";
import { Image as ImageIcon, Hash, Sparkles, X } from "lucide-react";
import { useConnectLn } from "./ConnectLnContext";
import { PostMediaArtwork, UserAvatar } from "./ConnectLnArtwork";
import type { MediaKind } from "@/lib/types";

const MEDIA_OPTIONS: { kind: MediaKind; label: string }[] = [
  { kind: "desk-setup", label: "Neural Kit Desk" },
  { kind: "ux-system", label: "Design System" },
  { kind: "nomad-balcony", label: "Lisbon Terrace" },
];

export function PostComposer({
  placeholder = "What's happening in your world?",
  onSuccess,
  autoFocus = false,
  compact = false,
}: {
  placeholder?: string;
  onSuccess?: () => void;
  autoFocus?: boolean;
  compact?: boolean;
}) {
  const { currentUser, createPost } = useConnectLn();
  const [content, setContent] = useState("");
  const [selectedMedia, setSelectedMedia] = useState<MediaKind | undefined>(
    undefined
  );
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const maxChars = 280;
  const remaining = maxChars - content.length;
  const canPost = content.trim().length > 0 && remaining >= 0 && !submitting;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canPost) return;
    setSubmitting(true);
    const ok = await createPost(content.trim(), selectedMedia);
    setSubmitting(false);
    if (ok) {
      setContent("");
      setSelectedMedia(undefined);
      setShowMediaPicker(false);
      onSuccess?.();
    }
  }

  function appendTag(tag: string) {
    const spacer = content.length > 0 && !content.endsWith(" ") ? " " : "";
    const next = `${content}${spacer}${tag} `;
    if (next.length <= maxChars) {
      setContent(next);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex gap-3 ${compact ? "p-3" : "px-4 py-3.5"}`}
    >
      <UserAvatar
        variant={currentUser?.avatarVariant ?? "alex"}
        name={currentUser?.name ?? "Alex Morgan"}
        size={40}
      />

      <div className="flex-1 min-w-0">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          rows={compact ? 3 : 2}
          className="w-full resize-none border-0 bg-transparent text-[15px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
        />

        {selectedMedia && (
          <div className="relative mt-2 mb-3 overflow-hidden rounded-2xl border border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setSelectedMedia(undefined)}
              aria-label="Remove attached illustration"
              className="absolute top-2.5 right-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
            <PostMediaArtwork kind={selectedMedia} />
          </div>
        )}

        {showMediaPicker && (
          <div className="mb-3 flex flex-wrap gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-2.5">
            {MEDIA_OPTIONS.map((opt) => (
              <button
                key={opt.kind}
                type="button"
                onClick={() => {
                  setSelectedMedia(opt.kind);
                  setShowMediaPicker(false);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  selectedMedia === opt.kind
                    ? "border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]"
                    : "border-[#E5E7EB] bg-white text-[#475569] hover:border-slate-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowMediaPicker((prev) => !prev)}
              title="Attach editorial artwork"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#2563EB] transition hover:bg-[#EFF6FF]"
            >
              <ImageIcon className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => appendTag("#Innovation")}
              title="Add #Innovation"
              className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#2563EB] transition hover:bg-[#EFF6FF]"
            >
              <Hash className="h-3.5 w-3.5" />
              Innovation
            </button>
            <button
              type="button"
              onClick={() => appendTag("#UXDesign")}
              title="Add #UXDesign"
              className="hidden sm:flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#2563EB]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              UXDesign
            </button>
          </div>

          <div className="flex items-center gap-3">
            {content.length > 0 && (
              <span
                className={`text-xs font-medium ${
                  remaining < 20 ? "text-[#EF4444]" : "text-[#94A3B8]"
                }`}
              >
                {remaining}
              </span>
            )}
            <button
              type="submit"
              disabled={!canPost}
              className="rounded-full bg-[#2563EB] px-4 py-1.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {submitting ? "Posting..." : "Post"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
