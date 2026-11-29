"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Folder,
  GitBranch,
  Globe,
  HardDrive,
  Hash,
  Magnet,
  Radio,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { copyTextToClipboard } from "@/lib/clipboard";
import type { LiveSource, TorrentEntry } from "@/lib/types";
import { useToast } from "./ToastProvider";

interface TorrentDetailModalProps {
  torrent: TorrentEntry | null;
  onClose: () => void;
}

function getSourceBadgeMeta(liveSource?: LiveSource): {
  label: string;
  className: string;
} {
  if (liveSource === "Internet Archive") {
    return {
      label: "LIVE · INTERNET ARCHIVE",
      className: "border-amber-500/35 bg-amber-500/12 text-amber-300",
    };
  }
  if (liveSource === "GitHub") {
    return {
      label: "LIVE · GITHUB",
      className: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300",
    };
  }
  return {
    label: "CURATED",
    className: "border-slate-600/45 bg-slate-700/25 text-slate-300",
  };
}

export function TorrentDetailModal({
  torrent,
  onClose,
}: TorrentDetailModalProps) {
  const { showToast } = useToast();
  const [copiedMagnet, setCopiedMagnet] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);

  useEffect(() => {
    setCopiedMagnet(false);
    setCopiedHash(false);
  }, [torrent]);

  useEffect(() => {
    if (!torrent) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [torrent, onClose]);

  if (!torrent) return null;

  async function handleCopyMagnet() {
    if (!torrent) return;
    await copyTextToClipboard(torrent.magnetUri);
    setCopiedMagnet(true);
    showToast("Magnet link copied successfully!");
    setTimeout(() => setCopiedMagnet(false), 2200);
  }

  async function handleCopyHash() {
    if (!torrent) return;
    await copyTextToClipboard(torrent.infohash);
    setCopiedHash(true);
    showToast("Infohash copied to clipboard!");
    setTimeout(() => setCopiedHash(false), 2000);
  }

  const sourceBadge = getSourceBadgeMeta(torrent.liveSource);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="torrent-modal-title"
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#243042] bg-[#0E141D] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-cyan-500/35 bg-cyan-500/12 px-2.5 py-0.5 text-xs font-medium text-cyan-300">
              {torrent.category}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              {torrent.badge}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-semibold ${sourceBadge.className}`}
            >
              {torrent.liveSource === "GitHub" ? (
                <GitBranch className="h-3 w-3" />
              ) : torrent.liveSource === "Internet Archive" ? (
                <Globe className="h-3 w-3" />
              ) : null}
              {sourceBadge.label}
            </span>
            <span className="rounded-md border border-[#243042] bg-[#161F2C] px-2.5 py-0.5 text-xs text-slate-300">
              {torrent.license}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-[#1E2634] bg-[#141B26] p-1.5 text-slate-400 hover:border-slate-600 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <h2
          id="torrent-modal-title"
          className="mt-4 font-[family-name:var(--font-display)] text-xl font-bold text-white leading-snug"
        >
          {torrent.title}
        </h2>
        <p className="mt-1 text-xs font-medium text-cyan-300/90">
          Published by {torrent.source}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          {torrent.description}
        </p>

        {/* Stats Grid */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-[#1E2634] bg-[#11161F] p-3">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-slate-400">
              <HardDrive className="h-3.5 w-3.5 text-cyan-400" />
              Total Size
            </div>
            <div className="mt-1 font-semibold text-slate-100">
              {torrent.size}
            </div>
          </div>
          <div className="rounded-xl border border-[#1E2634] bg-[#11161F] p-3">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-slate-400">
              <Calendar className="h-3.5 w-3.5 text-purple-400" />
              Indexed
            </div>
            <div className="mt-1 font-semibold text-slate-100">
              {torrent.date}
            </div>
          </div>
          {typeof torrent.stars === "number" ? (
            <div className="rounded-xl border border-[#1E2634] bg-[#11161F] p-3">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-slate-400">
                <Star className="h-3.5 w-3.5 text-amber-400" />
                GitHub Stars
              </div>
              <div className="mt-1 font-[family-name:var(--font-mono)] font-semibold text-amber-300">
                {torrent.stars.toLocaleString()}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#1E2634] bg-[#11161F] p-3">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-slate-400">
                <ArrowUp className="h-3.5 w-3.5 text-[#10B981]" />
                Seeders
              </div>
              <div className="mt-1 font-[family-name:var(--font-mono)] font-semibold text-[#10B981]">
                {torrent.seeders.toLocaleString()}
              </div>
            </div>
          )}
          <div className="rounded-xl border border-[#1E2634] bg-[#11161F] p-3">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-slate-400">
              <ArrowDown className="h-3.5 w-3.5 text-[#EF4444]" />
              {typeof torrent.stars === "number" ? "Forks Activity" : "Leechers"}
            </div>
            <div className="mt-1 font-[family-name:var(--font-mono)] font-semibold text-[#EF4444]">
              {torrent.leechers.toLocaleString()}
            </div>
          </div>
        </div>

        {/* InfoHash */}
        <div className="mt-5 rounded-xl border border-[#1E2634] bg-[#11161F] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Hash className="h-3.5 w-3.5 text-cyan-400" />
              BTIH InfoHash (SHA-1)
            </span>
            <button
              type="button"
              onClick={handleCopyHash}
              className="inline-flex items-center gap-1 rounded-md border border-[#263144] bg-[#18202C] px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-cyan-400/50 hover:text-white transition-colors cursor-pointer"
            >
              {copiedHash ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy Hash</span>
                </>
              )}
            </button>
          </div>
          <code className="mt-2 block break-all rounded-lg bg-[#070B10] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-cyan-300">
            {torrent.infohash}
          </code>
        </div>

        {/* File Tree */}
        <div className="mt-5 rounded-xl border border-[#1E2634] bg-[#11161F] p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Folder className="h-3.5 w-3.5 text-teal-400" />
              Included Files ({torrent.files.length})
            </span>
          </div>
          <ul className="divide-y divide-[#1E2634]/70 rounded-lg border border-[#1E2634] bg-[#0A0F16]">
            {torrent.files.map((file) => (
              <li
                key={file.path}
                className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2 text-slate-200">
                  {file.path.endsWith("/") ? (
                    <Folder className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  ) : (
                    <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  )}
                  <span className="truncate font-[family-name:var(--font-mono)]">
                    {file.path}
                  </span>
                </span>
                <span className="shrink-0 font-[family-name:var(--font-mono)] text-slate-400">
                  {file.size}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Trackers */}
        <div className="mt-5 rounded-xl border border-[#1E2634] bg-[#11161F] p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Radio className="h-3.5 w-3.5 text-purple-400" />
            Announce Trackers ({torrent.trackers.length})
          </div>
          <div className="space-y-1.5">
            {torrent.trackers.map((tr) => (
              <div
                key={tr}
                className="truncate rounded-md bg-[#070B10] px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-[11px] text-slate-300"
              >
                {tr}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-end gap-3 border-t border-[#1E2634] pt-4">
          {torrent.liveSource === "Internet Archive" && torrent.externalUrl && (
            <a
              href={torrent.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/12 px-4 py-2.5 text-sm font-medium text-amber-200 hover:border-amber-400 hover:bg-amber-500/20 hover:text-white transition-colors"
            >
              <ExternalLink className="h-4 w-4 text-amber-400" />
              Open on Internet Archive
            </a>
          )}
          {torrent.torrentDownloadUrl && (
            <a
              href={torrent.torrentDownloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/12 px-4 py-2.5 text-sm font-medium text-cyan-200 hover:border-cyan-400 hover:bg-cyan-500/20 hover:text-white transition-colors"
            >
              <Download className="h-4 w-4 text-cyan-400" />
              Download .torrent
            </a>
          )}
          {torrent.liveSource === "GitHub" && torrent.externalUrl && (
            <a
              href={torrent.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-500/45 bg-indigo-500/15 px-4 py-2.5 text-sm font-medium text-indigo-200 hover:border-indigo-400 hover:bg-indigo-500/25 hover:text-white transition-colors"
            >
              <ExternalLink className="h-4 w-4 text-indigo-300" />
              Open GitHub Repo
            </a>
          )}
          <a
            href={torrent.magnetUri}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#263144] bg-[#161E2B] px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white transition-colors"
          >
            <ExternalLink className="h-4 w-4 text-cyan-400" />
            Open in Torrent Client
          </a>
          <a
            href={`http://localhost:3018/?magnet=${encodeURIComponent(torrent.magnetUri)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-500/40 bg-teal-500/10 px-4 py-2.5 text-sm font-medium text-teal-200 hover:border-teal-400 hover:bg-teal-500/20 hover:text-white transition-colors"
          >
            <ExternalLink className="h-4 w-4 text-teal-400" />
            Send to ConnectLn Fetch
          </a>
          <button
            type="button"
            onClick={handleCopyMagnet}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
              copiedMagnet
                ? "bg-emerald-500 text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.45)]"
                : "bg-gradient-to-r from-cyan-500 via-sky-500 to-purple-500 text-white shadow-[0_0_24px_rgba(34,211,238,0.28)] hover:brightness-110"
            }`}
          >
            {copiedMagnet ? (
              <>
                <Check className="h-4 w-4 stroke-[2.5]" />
                <span>Copied Magnet Link</span>
              </>
            ) : (
              <>
                <Magnet className="h-4 w-4" />
                <span>Copy Magnet Link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
