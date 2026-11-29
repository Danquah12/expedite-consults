"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Filter,
  Globe,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import type { SizeFilter, SortOption, TorrentEntry } from "@/lib/types";
import { TorrentCard } from "./TorrentCard";
import { TorrentDetailModal } from "./TorrentDetailModal";

const CATEGORIES = [
  "All",
  "Movies",
  "TV Shows",
  "Software",
  "Games",
  "Music",
] as const;

interface SearchClientProps {
  initialTorrents: TorrentEntry[];
}

export function SearchClient({ initialTorrents }: SearchClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlQuery = searchParams.get("q") ?? "";
  const urlCategory = searchParams.get("category") ?? "All";
  const urlSize = (searchParams.get("size") ?? "any") as SizeFilter;
  const urlSort = (searchParams.get("sort") ?? "seeders") as SortOption;
  const urlLive = searchParams.get("live") === "1";

  const [inputQuery, setInputQuery] = useState(urlQuery);
  const [torrents, setTorrents] = useState<TorrentEntry[]>(initialTorrents);
  const [dataSource, setDataSource] = useState<"LIVE_API" | "CURATED">(
    "CURATED"
  );
  const [liveCount, setLiveCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedTorrent, setSelectedTorrent] = useState<TorrentEntry | null>(
    null
  );

  useEffect(() => {
    setInputQuery(urlQuery);
  }, [urlQuery]);

  const fetchResults = useCallback(
    async (
      q: string,
      category: string,
      size: string,
      sort: string,
      live: boolean
    ) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        if (category && category !== "All") params.set("category", category);
        if (size && size !== "any") params.set("size", size);
        if (sort) params.set("sort", sort);
        if (live) params.set("live", "1");

        const res = await fetch(`/api/torrents?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as {
            torrents?: TorrentEntry[];
            dataSource?: "LIVE_API" | "CURATED";
            liveCount?: number;
          };
          if (Array.isArray(data.torrents)) {
            setTorrents(data.torrents);
          }
          if (data.dataSource === "LIVE_API" || data.dataSource === "CURATED") {
            setDataSource(data.dataSource);
          }
          if (typeof data.liveCount === "number") {
            setLiveCount(data.liveCount);
          }
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchResults(urlQuery, urlCategory, urlSize, urlSort, urlLive);
  }, [urlQuery, urlCategory, urlSize, urlSort, urlLive, fetchResults]);

  function pushFilters(next: {
    q?: string;
    category?: string;
    size?: string;
    sort?: string;
    live?: boolean;
  }) {
    const q = next.q !== undefined ? next.q : urlQuery;
    const category = next.category !== undefined ? next.category : urlCategory;
    const size = next.size !== undefined ? next.size : urlSize;
    const sort = next.sort !== undefined ? next.sort : urlSort;
    const live = next.live !== undefined ? next.live : urlLive;

    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category && category !== "All") params.set("category", category);
    if (size && size !== "any") params.set("size", size);
    if (sort && sort !== "seeders") params.set("sort", sort);
    if (live) params.set("live", "1");

    const qs = params.toString();
    router.push(qs ? `/search?${qs}` : "/search");
  }

  async function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = inputQuery.trim();
    if (trimmed) {
      void fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });
    }
    pushFilters({ q: trimmed });
  }

  function handleReset() {
    setInputQuery("");
    router.push("/search");
  }

  const hasActiveFilters =
    urlQuery.trim() !== "" ||
    urlCategory !== "All" ||
    urlSize !== "any" ||
    urlSort !== "seeders" ||
    urlLive;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Filter Bar */}
      <div className="rounded-2xl border border-[#1E2634] bg-[#0D131C]/95 p-4 sm:p-5 shadow-[0_12px_40px_rgba(0,0,0,0.35)]">
        <form
          onSubmit={(e) => void handleSearchSubmit(e)}
          className="flex flex-col sm:flex-row gap-3"
          role="search"
        >
          <div className="relative flex-1 flex items-center rounded-full border border-teal-500/40 bg-[#080C12] pl-4 pr-1.5 py-1 focus-within:border-cyan-400 transition-colors">
            <Search className="h-4.5 w-4.5 shrink-0 text-teal-400/80" />
            <input
              type="search"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Search live Internet Archive, GitHub & curated open datasets..."
              aria-label="Search open datasets"
              className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-full bg-gradient-to-r from-cyan-500 via-sky-500 to-purple-500 px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
            >
              Search
            </button>
          </div>
        </form>

        {/* Category pills + Size & Sort Dropdowns */}
        <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-t border-[#1E2634]/80 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 mr-1">
              <Filter className="h-3.5 w-3.5 text-cyan-400" />
              Category:
            </span>
            {CATEGORIES.map((cat) => {
              const active = urlCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => pushFilters({ category: cat })}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? "border border-cyan-400/60 bg-cyan-500/20 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.18)]"
                      : "border border-[#1E2634] bg-[#11161F] text-slate-300 hover:border-slate-600 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => pushFilters({ live: !urlLive })}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                urlLive || urlQuery.trim() !== ""
                  ? "border-amber-500/45 bg-amber-500/15 text-amber-200"
                  : "border-[#1E2634] bg-[#11161F] text-slate-300 hover:border-slate-600 hover:text-white"
              }`}
              title="Query live Internet Archive and GitHub Open-Source releases"
            >
              <Globe className="h-3.5 w-3.5 text-amber-400" />
              <span>Live Index</span>
            </button>

            <label className="inline-flex items-center gap-2 text-xs text-slate-400">
              <SlidersHorizontal className="h-3.5 w-3.5 text-teal-400" />
              <span className="sr-only">Filter by file size</span>
              <select
                value={urlSize}
                onChange={(e) => pushFilters({ size: e.target.value })}
                aria-label="Filter by size"
                className="rounded-lg border border-[#1E2634] bg-[#11161F] px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-cyan-400 focus:outline-none cursor-pointer"
              >
                <option value="any">Any Size</option>
                <option value="lt1">&lt; 1 GB</option>
                <option value="1to5">1 - 5 GB</option>
                <option value="gt5">&gt; 5 GB</option>
              </select>
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-slate-400">
              <span>Sort:</span>
              <select
                value={urlSort}
                onChange={(e) => pushFilters({ sort: e.target.value })}
                aria-label="Sort results"
                className="rounded-lg border border-[#1E2634] bg-[#11161F] px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-cyan-400 focus:outline-none cursor-pointer"
              >
                <option value="seeders">Seeders</option>
                <option value="newest">Newest</option>
                <option value="size">Size</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="mt-6 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-sm text-slate-300">
          <span>
            Showing{" "}
            <span className="font-semibold text-white">{torrents.length}</span>{" "}
            verified {torrents.length === 1 ? "release" : "releases"}
            {urlQuery.trim() ? (
              <>
                {" "}
                for{" "}
                <span className="font-medium text-cyan-300">
                  &ldquo;{urlQuery.trim()}&rdquo;
                </span>
              </>
            ) : null}
            {urlCategory !== "All" ? (
              <>
                {" "}
                in{" "}
                <span className="font-medium text-purple-300">
                  {urlCategory}
                </span>
              </>
            ) : null}
          </span>

          {dataSource === "LIVE_API" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              LIVE · {liveCount} FROM INTERNET ARCHIVE &amp; GITHUB
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-600/45 bg-slate-700/25 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
              CURATED INDEX
            </span>
          )}

          {loading && (
            <span className="text-xs text-cyan-400 animate-pulse">
              Querying live index...
            </span>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2634] bg-[#11161F] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400/40 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        )}
      </div>

      {/* Dense 4-Column Results Grid */}
      {loading && torrents.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-xl border border-[#1E2634] bg-[#11161F]/70"
            />
          ))}
        </div>
      ) : torrents.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {torrents.map((torrent) => (
            <TorrentCard
              key={torrent.id}
              torrent={torrent}
              onSelect={setSelectedTorrent}
              dense
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#1E2634] bg-[#11161F]/80 px-6 py-16 text-center">
          <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
            No matching releases found
          </p>
          <p className="mt-2 text-sm text-slate-400">
            Try adjusting your search keywords, category filter, or file size
            range.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-500 to-purple-500 px-5 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Show All Indexed Releases
          </button>
        </div>
      )}

      <TorrentDetailModal
        torrent={selectedTorrent}
        onClose={() => setSelectedTorrent(null)}
      />
    </div>
  );
}
