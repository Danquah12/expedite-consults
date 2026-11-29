"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Database,
  Flame,
  History,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import type { TorrentEntry } from "@/lib/types";
import { TorrentCard } from "./TorrentCard";
import { TorrentDetailModal } from "./TorrentDetailModal";

interface HomeClientProps {
  initialPopular: TorrentEntry[];
  initialRecent: TorrentEntry[];
  initialHistory: string[];
}

export function HomeClient({
  initialPopular,
  initialRecent,
  initialHistory,
}: HomeClientProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<string[]>(initialHistory);
  const [selectedTorrent, setSelectedTorrent] = useState<TorrentEntry | null>(
    null
  );
  const [clearing, setClearing] = useState(false);

  async function navigateWithQuery(rawQuery: string) {
    const trimmed = rawQuery.trim();
    if (trimmed) {
      try {
        const res = await fetch("/api/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: trimmed }),
        });
        if (res.ok) {
          const data = (await res.json()) as { history?: string[] };
          if (Array.isArray(data.history)) {
            setHistory(data.history);
          }
        }
      } catch {
        // Proceed to search page even if history write fails
      }
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/search");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void navigateWithQuery(query);
  }

  async function handleClearHistory() {
    setClearing(true);
    try {
      const res = await fetch("/api/history", { method: "DELETE" });
      if (res.ok) {
        const data = (await res.json()) as { history?: string[] };
        setHistory(Array.isArray(data.history) ? data.history : []);
      } else {
        setHistory([]);
      }
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-10">
      {/* Hero Section */}
      <section className="pt-14 pb-12 sm:pt-20 sm:pb-14 text-center">
        <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-[#0E2228]/70 px-3.5 py-1 text-xs font-medium text-teal-300 shadow-[0_0_24px_rgba(20,184,166,0.12)]">
          <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
          <span>Public Domain · Creative Commons · Open Source Index</span>
        </div>

        <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-[1.1]">
          Find Open Datasets &amp;
          <span className="mt-1 block bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-500 bg-clip-text text-transparent">
            Copy Magnet Links
          </span>
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg text-slate-300">
          Instantly search curated public trackers on index.connectln.app. No login required.
        </p>

        {/* Pill Search Bar */}
        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-8 max-w-2xl"
          role="search"
        >
          <div className="flex items-center rounded-full border border-teal-500/45 bg-[#0C121A]/95 p-1.5 pl-5 shadow-[0_0_45px_rgba(20,184,166,0.14)] transition-all focus-within:border-cyan-400 focus-within:shadow-[0_0_50px_rgba(34,211,238,0.22)]">
            <Search className="h-5 w-5 shrink-0 text-teal-400/80" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search open datasets & copy magnet links..."
              aria-label="Search open datasets and copy magnet links"
              className="w-full bg-transparent px-3.5 py-2.5 text-sm sm:text-base text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-full bg-gradient-to-r from-cyan-500 via-sky-500 to-purple-500 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(56,189,248,0.3)] transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer"
            >
              Search
            </button>
          </div>
        </form>

        {/* Recent Searches */}
        <div className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-400 mr-1">
            <History className="h-3.5 w-3.5 text-teal-400" />
            Recent Searches:
          </span>

          {history.length > 0 ? (
            <>
              {history.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => void navigateWithQuery(term)}
                  className="rounded-full border border-[#1E2634] bg-[#11161F] px-3 py-1 text-slate-300 transition-colors hover:border-cyan-400/50 hover:bg-[#17202D] hover:text-cyan-300 cursor-pointer"
                >
                  {term}
                </button>
              ))}
              <button
                type="button"
                onClick={() => void handleClearHistory()}
                disabled={clearing}
                className="inline-flex items-center gap-1 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1 text-red-300 transition-colors hover:border-red-500/45 hover:bg-red-500/20 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                <span>Clear History</span>
              </button>
            </>
          ) : (
            <span className="text-slate-500 italic">
              No recent searches yet
            </span>
          )}
        </div>
      </section>

      {/* 3 Feature Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-14">
        <div className="rounded-xl border border-[#1E2634] bg-[#11161F]/90 p-5 transition-colors hover:border-emerald-500/35">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-white">
            Safe &amp; Secure
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
            Strictly curated public-domain, Creative Commons, and official
            open-source releases with verified BTIH infohashes.
          </p>
        </div>

        <div className="rounded-xl border border-[#1E2634] bg-[#11161F]/90 p-5 transition-colors hover:border-cyan-500/35">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Zap className="h-5 w-5" />
          </div>
          <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-white">
            Lightning Fast
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
            One-click clipboard copy for standards-compliant magnet URIs. No
            pop-ups, countdown timers, or account walls.
          </p>
        </div>

        <div className="rounded-xl border border-[#1E2634] bg-[#11161F]/90 p-5 transition-colors hover:border-purple-500/35">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-purple-500/30 bg-purple-500/10 text-purple-400">
            <Database className="h-5 w-5" />
          </div>
          <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-white">
            Public Metadata
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
            Inspect full file trees, announce trackers, license attribution,
            and live seeder/leecher health before opening your client.
          </p>
        </div>
      </section>

      {/* Popular Downloads */}
      <section className="mb-14">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Flame className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
                Popular Downloads
              </h2>
            </div>
          </div>
          <Link
            href="/search?sort=seeders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            <span>Browse all</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {initialPopular.map((torrent) => (
            <TorrentCard
              key={torrent.id}
              torrent={torrent}
              onSelect={setSelectedTorrent}
            />
          ))}
        </div>
      </section>

      {/* Recently Added */}
      <section>
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
              <Clock className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
                Recently Added
              </h2>
            </div>
          </div>
          <Link
            href="/search?sort=newest"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            <span>View newest</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {initialRecent.map((torrent) => (
            <TorrentCard
              key={torrent.id}
              torrent={torrent}
              onSelect={setSelectedTorrent}
            />
          ))}
        </div>
      </section>

      <TorrentDetailModal
        torrent={selectedTorrent}
        onClose={() => setSelectedTorrent(null)}
      />
    </div>
  );
}
