"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Users, Compass, Search } from "lucide-react";
import { normalizeZipInput } from "@/lib/zip-geo";

const QUICK_ZIPS = [
  { zip: "10019", label: "10019 NYC" },
  { zip: "90210", label: "90210 Beverly Hills" },
  { zip: "60603", label: "60603 Chicago" },
  { zip: "33140", label: "33140 Miami" },
  { zip: "20004", label: "20004 Washington DC" },
  { zip: "75202", label: "75202 Dallas" },
  { zip: "30305", label: "30305 Atlanta" },
  { zip: "02116", label: "02116 Boston" },
];

export function HeroSearchBar() {
  const router = useRouter();
  const [zip, setZip] = useState("");
  const [radius, setRadius] = useState("100");
  const [guests, setGuests] = useState("300");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    const cleanZip = normalizeZipInput(zip);
    if (cleanZip.length >= 3) {
      params.set("zip", cleanZip);
      if (radius !== "0") params.set("radius", radius);
    }
    if (guests !== "0") params.set("guests", guests);
    const qs = params.toString();
    router.push(qs ? `/venues?${qs}` : "/venues");
  }

  return (
    <div className="mx-auto mt-9 max-w-4xl">
      <form
        onSubmit={handleSearch}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#1E2A4A] bg-[#10172C]/95 p-3 shadow-2xl shadow-black/50 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="flex items-center gap-3 rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 focus-within:border-[#F5A623]">
          <MapPin className="h-4 w-4 shrink-0 text-[#F5A623]" />
          <div className="w-full text-left">
            <label
              htmlFor="hero-zip"
              className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400"
            >
              US ZIP Code
            </label>
            <input
              id="hero-zip"
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={zip}
              onChange={(e) => setZip(normalizeZipInput(e.target.value))}
              placeholder="e.g. 10019 or 90210"
              className="w-full bg-transparent text-sm font-medium text-white placeholder-slate-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5">
          <Compass className="h-4 w-4 shrink-0 text-[#F5A623]" />
          <div className="w-full text-left">
            <label
              htmlFor="hero-radius"
              className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400"
            >
              Search Radius
            </label>
            <select
              id="hero-radius"
              value={radius}
              onChange={(e) => setRadius(e.target.value)}
              className="w-full bg-transparent text-sm font-medium text-white focus:outline-none"
            >
              <option value="50" className="bg-[#070B19]">Within 50 miles</option>
              <option value="100" className="bg-[#070B19]">Within 100 miles</option>
              <option value="250" className="bg-[#070B19]">Within 250 miles</option>
              <option value="0" className="bg-[#070B19]">All US (Sorted by Distance)</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5">
          <Users className="h-4 w-4 shrink-0 text-emerald-400" />
          <div className="w-full text-left">
            <label
              htmlFor="hero-guests"
              className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400"
            >
              Ballroom Capacity
            </label>
            <select
              id="hero-guests"
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              className="w-full bg-transparent text-sm font-medium text-white focus:outline-none"
            >
              <option value="0" className="bg-[#070B19]">Any Guest Count</option>
              <option value="300" className="bg-[#070B19]">300+ Guests</option>
              <option value="500" className="bg-[#070B19]">500+ Guests</option>
              <option value="800" className="bg-[#070B19]">800+ Guests</option>
              <option value="1000" className="bg-[#070B19]">1,000+ Guests</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-5 py-3 text-sm font-bold text-[#070B19] shadow-lg shadow-[#F5A623]/25 transition hover:brightness-110"
        >
          <Search className="h-4 w-4" />
          Find Ballrooms by ZIP
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
        <span className="font-semibold uppercase tracking-wider text-slate-500">
          Popular ZIPs:
        </span>
        {QUICK_ZIPS.map((item) => (
          <button
            key={item.zip}
            type="button"
            onClick={() => router.push(`/venues?zip=${item.zip}&radius=100`)}
            className="rounded-full border border-[#1E2A4A] bg-[#10172C] px-3 py-1 text-[11px] font-medium text-slate-300 transition hover:border-[#F5A623] hover:text-[#F5A623]"
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
