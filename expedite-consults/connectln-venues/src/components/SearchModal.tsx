"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Search, X, MapPin, Users, ArrowRight, Sparkles } from "lucide-react";
import type { VenueWithDistance } from "@/lib/types";
import { formatUSD } from "@/lib/format";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_ZIPS = [
  { zip: "10019", label: "NYC · 10019" },
  { zip: "90210", label: "Beverly Hills · 90210" },
  { zip: "60603", label: "Chicago · 60603" },
  { zip: "33140", label: "Miami · 33140" },
  { zip: "20004", label: "DC · 20004" },
  { zip: "75202", label: "Dallas · 75202" },
];

export function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [venues, setVenues] = useState<VenueWithDistance[]>([]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const trimmed = query.trim();
    const isZip = /^\d{3,5}$/.test(trimmed);
    const endpoint = isZip
      ? `/api/venues?zip=${encodeURIComponent(trimmed)}&radius=0`
      : `/api/venues?q=${encodeURIComponent(trimmed)}`;

    fetch(endpoint, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.venues)) setVenues(data.venues);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [open, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-20 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Quick US ballroom search by ZIP or city"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#1E2A4A] bg-[#10172C] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[#1E2A4A] bg-[#0B1022] px-5 py-4">
          <Search className="h-5 w-5 text-[#F5A623]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter US ZIP code (e.g. 10019, 90210) or ballroom name..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-[#1E2A4A] hover:text-white"
            aria-label="Close search"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Popular US ZIPs:
            </span>
            {QUICK_ZIPS.map((item) => (
              <Link
                key={item.zip}
                href={`/venues?zip=${item.zip}&radius=100`}
                onClick={onClose}
                className="rounded-full border border-[#1E2A4A] bg-[#070B19] px-3 py-1 text-xs text-slate-300 transition hover:border-[#F5A623] hover:text-[#F5A623]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {venues.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No matching US ballrooms found. Try a ZIP like &quot;10019&quot; or &quot;60603&quot;.
              </p>
            ) : (
              venues.map((v) => (
                <Link
                  key={v.id}
                  href={`/venues/${v.id}`}
                  onClick={onClose}
                  className="flex items-center justify-between rounded-xl border border-[#1E2A4A] bg-[#0B1022] p-3.5 transition hover:border-[#F5A623]/70 hover:bg-[#131C36]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{v.name}</span>
                      <span className="rounded-full bg-[#F5A623]/15 px-2 py-0.5 text-[10px] font-semibold text-[#F5A623]">
                        {v.category}
                      </span>
                      {typeof v.distanceMiles === "number" && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          {v.distanceMiles} mi away
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#F5A623]" />
                        {v.city}, {v.state} {v.zipCode}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-emerald-400" />
                        {v.maxGuests.toLocaleString("en-US")} Guests
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#F5A623]">From {formatUSD(v.basePrice)}</p>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      Lock Date <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#1E2A4A] pt-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#F5A623]" />
              Real-time availability powered by ConnectLn Redlock
            </span>
            <Link
              href="/venues"
              onClick={onClose}
              className="font-semibold text-[#F5A623] hover:underline"
            >
              Browse All 16 US Ballrooms →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
