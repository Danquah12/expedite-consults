"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Download,
  ExternalLink,
  GitBranch,
  Globe,
  HardDrive,
  Magnet,
  ShieldCheck,
  Star,
} from "lucide-react";
import { copyTextToClipboard } from "@/lib/clipboard";
import type { LiveSource, TorrentCategory, TorrentEntry } from "@/lib/types";
import { useToast } from "./ToastProvider";

interface TorrentCardProps {
  torrent: TorrentEntry;
  onSelect: (torrent: TorrentEntry) => void;
  dense?: boolean;
}

const CATEGORY_STYLES: Record<TorrentCategory, string> = {
  Movies: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
  "TV Shows": "border-purple-500/30 bg-purple-500/10 text-purple-300",
  Software: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  Games: "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300",
  Music: "border-teal-500/30 bg-teal-500/10 text-teal-300",
};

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

export function TorrentCard({ torrent, onSelect, dense = false }: TorrentCardProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  async function handleCopy(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    await copyTextToClipboard(torrent.magnetUri);
    setCopied(true);
    showToast("Magnet link copied successfully!");
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setCopied(false), 2200);
  }

  const sourceBadge = getSourceBadgeMeta(torrent.liveSource);
  const hasExternalLinks = Boolean(
    torrent.externalUrl || torrent.torrentDownloadUrl
  );

  return (
    <article className="group relative flex flex-col justify-between rounded-xl border border-[#1E2634] bg-[#11161F] p-4 transition-all duration-200 hover:border-cyan-500/45 hover:bg-[#141B26] hover:shadow-[0_10px_30px_rgba(6,182,212,0.08)]">
      <div>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide ${
                CATEGORY_STYLES[torrent.category]
              }`}
            >
              {torrent.category}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-400">
              <ShieldCheck className="h-3 w-3" />
              {torrent.badge}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${sourceBadge.className}`}
            >
              {torrent.liveSource === "GitHub" ? (
                <GitBranch className="h-2.5 w-2.5" />
              ) : torrent.liveSource === "Internet Archive" ? (
                <Globe className="h-2.5 w-2.5" />
              ) : null}
              {sourceBadge.label}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy magnet link for ${torrent.title}`}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              copied
                ? "border border-emerald-500/50 bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.2)]"
                : "border border-[#263144] bg-[#18202C] text-cyan-300 hover:border-cyan-400/50 hover:bg-cyan-500/15 hover:text-cyan-200"
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Magnet className="h-3.5 w-3.5" />
                <span>Magnet</span>
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelect(torrent)}
          className="text-left w-full cursor-pointer"
        >
          <h3
            className={`font-semibold text-slate-100 group-hover:text-cyan-300 transition-colors line-clamp-2 ${
              dense
                ? "text-sm leading-snug min-h-[2.5rem]"
                : "text-[15px] leading-snug min-h-[2.65rem]"
            }`}
          >
            {torrent.title}
          </h3>
        </button>

        <p className="mt-1.5 truncate text-xs text-slate-400">
          {torrent.source} · {torrent.license}
        </p>
      </div>

      <div className="mt-4 space-y-2.5 border-t border-[#1E2634]/90 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300">
              <HardDrive className="h-3.5 w-3.5 text-slate-400" />
              {torrent.size}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              {torrent.date}
            </span>
          </div>

          <div className="flex items-center gap-2.5 font-[family-name:var(--font-mono)] text-xs font-semibold">
            {typeof torrent.stars === "number" ? (
              <span
                className="inline-flex items-center gap-1 text-amber-300"
                title="GitHub Stars"
              >
                <Star className="h-3.5 w-3.5 fill-amber-400/20 text-amber-400" />
                {torrent.stars.toLocaleString()}
              </span>
            ) : (
              <>
                <span
                  className="inline-flex items-center gap-0.5 text-[#10B981]"
                  title="Seeders"
                >
                  <ArrowUp className="h-3.5 w-3.5 stroke-[2.4]" />
                  {torrent.seeders.toLocaleString()}
                </span>
                <span
                  className="inline-flex items-center gap-0.5 text-[#EF4444]"
                  title="Leechers"
                >
                  <ArrowDown className="h-3.5 w-3.5 stroke-[2.4]" />
                  {torrent.leechers.toLocaleString()}
                </span>
              </>
            )}
          </div>
        </div>

        {hasExternalLinks && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {torrent.liveSource === "Internet Archive" && torrent.externalUrl && (
              <a
                href={torrent.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-200 hover:border-amber-400/60 hover:bg-amber-500/20 transition-colors"
              >
                <ExternalLink className="h-3 w-3" />
                Open on Internet Archive
              </a>
            )}
            {torrent.torrentDownloadUrl && (
              <a
                href={torrent.torrentDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 text-[11px] font-medium text-cyan-200 hover:border-cyan-400/60 hover:bg-cyan-500/20 transition-colors"
              >
                <Download className="h-3 w-3" />
                Download .torrent
              </a>
            )}
            {torrent.liveSource === "GitHub" && torrent.externalUrl && (
              <a
                href={torrent.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 rounded-md border border-indigo-500/35 bg-indigo-500/12 px-2 py-1 text-[11px] font-medium text-indigo-200 hover:border-indigo-400/60 hover:bg-indigo-500/20 transition-colors"
              >
                <ExternalLink className="h-3 w-3" />
                Open GitHub Repo
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
