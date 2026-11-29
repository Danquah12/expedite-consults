"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  X,
  MapPin,
  Navigation,
  ExternalLink,
  Building2,
  Radio,
} from "lucide-react";
import type {
  LiveOsmVenue,
  Venue,
  VenueWithDistance,
  ZipLookupResult,
  ZipLookupSource,
} from "@/lib/types";
import { haversineMiles, normalizeZipInput, resolveZipCode } from "@/lib/zip-geo";
import { getOsmCategoryImagePath } from "./VenueArtwork";
import { VenueCard } from "./VenueCard";

const QUICK_ZIPS = ["10019", "90210", "60603", "33140", "20004", "75202", "30305", "02116"];

interface VenuesApiResponse {
  liveVenues?: LiveOsmVenue[];
  zipInfo?: ZipLookupResult | null;
  zipSource?: ZipLookupSource | null;
}

export function VenuesFilterClient({ venues }: { venues: Venue[] }) {
  const searchParams = useSearchParams();

  const [zip, setZip] = useState(normalizeZipInput(searchParams.get("zip") || ""));
  const [radius, setRadius] = useState(searchParams.get("radius") || "100");
  const [region, setRegion] = useState(searchParams.get("region") || "all");
  const [type, setType] = useState(searchParams.get("type") || "all");
  const [minGuests, setMinGuests] = useState(searchParams.get("guests") || "0");
  const [cityFilter, setCityFilter] = useState(searchParams.get("city") || "all");
  const [query, setQuery] = useState(searchParams.get("q") || "");

  const [liveZipInfo, setLiveZipInfo] = useState<ZipLookupResult | null>(null);
  const [liveVenues, setLiveVenues] = useState<LiveOsmVenue[]>([]);
  const [isLoadingLive, setIsLoadingLive] = useState(false);

  const cleanZip = useMemo(() => normalizeZipInput(zip), [zip]);

  useEffect(() => {
    if (cleanZip.length !== 5) {
      setLiveZipInfo(null);
      setLiveVenues([]);
      setIsLoadingLive(false);
      return;
    }

    const controller = new AbortController();
    setIsLoadingLive(true);

    fetch(`/api/venues?zip=${encodeURIComponent(cleanZip)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as VenuesApiResponse;
      })
      .then((data) => {
        if (!data || controller.signal.aborted) return;
        setLiveZipInfo(data.zipInfo ?? null);
        setLiveVenues(Array.isArray(data.liveVenues) ? data.liveVenues : []);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setLiveZipInfo(null);
        setLiveVenues([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingLive(false);
        }
      });

    return () => controller.abort();
  }, [cleanZip]);

  const regions = useMemo(
    () => Array.from(new Set(venues.map((v) => v.region))),
    [venues]
  );

  const categories = useMemo(
    () => Array.from(new Set(venues.map((v) => v.category))),
    [venues]
  );

  const localResolvedZip = useMemo(() => {
    return cleanZip.length >= 3 ? resolveZipCode(cleanZip) : null;
  }, [cleanZip]);

  const effectiveZip: ZipLookupResult | null = useMemo(() => {
    if (liveZipInfo && liveZipInfo.zip === cleanZip) {
      return liveZipInfo;
    }
    if (!localResolvedZip) return null;
    return {
      zip: localResolvedZip.zip,
      city: localResolvedZip.label,
      state: "",
      stateAbbr: "",
      label: localResolvedZip.label,
      lat: localResolvedZip.lat,
      lng: localResolvedZip.lng,
      source: "LOCAL_FALLBACK",
    };
  }, [liveZipInfo, cleanZip, localResolvedZip]);

  const { filtered, usedNearestFallback } = useMemo(() => {
    const g = Number(minGuests) || 0;
    const r = Number(radius) || 0;
    const q = query.trim().toLowerCase();

    const base: VenueWithDistance[] = venues.filter((v) => {
      if (region !== "all" && v.region.toLowerCase() !== region.toLowerCase()) return false;
      if (
        cityFilter !== "all" &&
        !v.city.toLowerCase().includes(cityFilter.toLowerCase()) &&
        !v.state.toLowerCase().includes(cityFilter.toLowerCase())
      ) {
        return false;
      }
      if (type !== "all" && v.category.toLowerCase() !== type.toLowerCase()) return false;
      if (g > 0 && v.maxGuests < g) return false;
      if (q) {
        const hay =
          `${v.name} ${v.city} ${v.state} ${v.zipCode} ${v.region} ${v.category} ${v.tagline}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!effectiveZip) {
      return { filtered: base, usedNearestFallback: false };
    }

    const withDistance = base
      .map((v) => ({
        ...v,
        distanceMiles: haversineMiles(effectiveZip.lat, effectiveZip.lng, v.lat, v.lng),
      }))
      .sort((a, b) => (a.distanceMiles ?? 0) - (b.distanceMiles ?? 0));

    if (r > 0) {
      const withinRadius = withDistance.filter((v) => (v.distanceMiles ?? 0) <= r);
      if (withinRadius.length > 0) {
        return { filtered: withinRadius, usedNearestFallback: false };
      }
      if (withDistance.length > 0) {
        return { filtered: withDistance, usedNearestFallback: true };
      }
    }

    return { filtered: withDistance, usedNearestFallback: false };
  }, [venues, region, cityFilter, type, minGuests, query, effectiveZip, radius]);

  function resetFilters() {
    setZip("");
    setRadius("100");
    setRegion("all");
    setCityFilter("all");
    setType("all");
    setMinGuests("0");
    setQuery("");
  }

  const hasActiveFilter =
    zip.length > 0 ||
    region !== "all" ||
    cityFilter !== "all" ||
    type !== "all" ||
    minGuests !== "0" ||
    query.length > 0;

  return (
    <div>
      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#1E2A4A] bg-[#10172C] p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F5A623]">
            <SlidersHorizontal className="h-4 w-4" />
            Search US Ballrooms by ZIP Code &amp; Capacity
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-[#F5A623]"
            >
              <X className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#F5A623]" />
            <input
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={zip}
              onChange={(e) => setZip(normalizeZipInput(e.target.value))}
              placeholder="US ZIP (e.g. 10019)"
              aria-label="Filter by US ZIP code"
              className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] py-2.5 pl-9 pr-3 text-sm font-semibold text-white placeholder-slate-500 focus:border-[#F5A623] focus:outline-none"
            />
          </div>

          <select
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            aria-label="Search radius"
            className="rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
          >
            <option value="25">Within 25 miles</option>
            <option value="50">Within 50 miles</option>
            <option value="100">Within 100 miles</option>
            <option value="250">Within 250 miles</option>
            <option value="0">All US (Sorted)</option>
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ballroom, city, state..."
              className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#F5A623] focus:outline-none"
            />
          </div>

          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            aria-label="US Region"
            className="rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
          >
            <option value="all">All US Regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            aria-label="Ballroom Style"
            className="rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
          >
            <option value="all">All Ballroom Styles</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={minGuests}
            onChange={(e) => setMinGuests(e.target.value)}
            aria-label="Guest Capacity"
            className="rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
          >
            <option value="0">Any Guest Capacity</option>
            <option value="300">300+ Guests</option>
            <option value="500">500+ Guests</option>
            <option value="800">800+ Guests</option>
            <option value="1000">1,000+ Guests</option>
          </select>
        </div>

        {/* Quick ZIP Shortcuts */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#1E2A4A]/70 pt-3 text-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Jump to US ZIP:
          </span>
          {QUICK_ZIPS.map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZip(z)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                zip === z
                  ? "border-[#F5A623] bg-[#F5A623] text-[#070B19]"
                  : "border-[#1E2A4A] bg-[#070B19] text-slate-300 hover:border-[#F5A623]/60 hover:text-[#F5A623]"
              }`}
            >
              {z}
            </button>
          ))}
        </div>
      </div>

      {/* Active ZIP Status Banner + Live USPS Pill */}
      {effectiveZip && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5A623]/35 bg-[#10172C] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5 text-slate-200">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
                effectiveZip.source === "ZIPPOPOTAM_LIVE"
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                  : "border-[#F5A623]/40 bg-[#F5A623]/15 text-[#F5A623]"
              }`}
            >
              <Radio className="h-3 w-3" />
              {effectiveZip.source === "ZIPPOPOTAM_LIVE"
                ? `LIVE USPS ZIP: ${effectiveZip.label} ${effectiveZip.zip}`
                : `LOCAL ZIP FALLBACK: ${effectiveZip.label} ${effectiveZip.zip}`}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Navigation className="h-3.5 w-3.5 text-[#F5A623]" />
              {usedNearestFallback ? (
                <>
                  No curated ballrooms within <strong className="text-white">{radius} mi</strong> of{" "}
                  <strong className="text-[#F5A623]">{effectiveZip.zip}</strong> — showing nearest US
                  ballrooms sorted by distance.
                </>
              ) : (
                <>
                  Showing curated ballrooms near{" "}
                  <strong className="text-[#F5A623]">{effectiveZip.zip}</strong> (
                  {effectiveZip.label})
                  {Number(radius) > 0 ? ` within ${radius} miles` : " sorted by distance"}.
                </>
              )}
            </span>

            {isLoadingLive && (
              <span className="text-[11px] font-medium text-slate-400">
                Looking up live USPS &amp; OpenStreetMap venues...
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setRadius("0")}
            className="font-semibold text-[#F5A623] hover:underline"
          >
            Compare All 16 US Ballrooms
          </button>
        </div>
      )}

      <p className="mt-5 text-xs text-slate-400">
        Showing <span className="font-bold text-white">{filtered.length}</span> verified US ballrooms
      </p>

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#1E2A4A] bg-[#10172C] p-12 text-center">
          <p className="font-serif-luxury text-2xl font-bold text-white">
            No US ballrooms match your current filter
          </p>
          <p className="mt-2 text-sm text-slate-400">
            Try clearing your region or capacity filter to browse all 16 verified US ballrooms.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-xl bg-[#F5A623] px-5 py-2.5 text-xs font-bold text-[#070B19]"
          >
            Show All US Ballrooms
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((venue) => (
            <VenueCard key={venue.id} venue={venue} />
          ))}
        </div>
      )}

      {/* Live OpenStreetMap Venues Near Searched ZIP */}
      {liveVenues.length > 0 && (
        <section className="mt-14 border-t border-[#1E2A4A] pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
                <Radio className="h-3.5 w-3.5" />
                Live OpenStreetMap Directory
              </span>
              <h2 className="mt-1.5 font-serif-luxury text-2xl font-bold text-white sm:text-3xl">
                Live OpenStreetMap Ballrooms &amp; Event Hotels Near ZIP{" "}
                {liveZipInfo?.zip || cleanZip}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Real-time venues discovered around{" "}
                <span className="font-semibold text-slate-200">
                  {liveZipInfo?.label || effectiveZip?.label}
                </span>{" "}
                and ranked by Haversine distance.
              </p>
            </div>
            <span className="rounded-full border border-[#1E2A4A] bg-[#10172C] px-3 py-1 text-xs font-semibold text-slate-300">
              {liveVenues.length} live OSM venues found
            </span>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {liveVenues.map((osmVenue, idx) => (
              <article
                key={osmVenue.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#1E2A4A] bg-[#10172C] transition duration-200 hover:border-[#F5A623]/60 hover:shadow-xl hover:shadow-[#F5A623]/10"
              >
                <div>
                  <div className="relative h-40 w-full overflow-hidden bg-[#0B1022]">
                    <img
                      src={getOsmCategoryImagePath(osmVenue.category, idx)}
                      alt={`${osmVenue.name} — ${osmVenue.category}`}
                      loading="lazy"
                      className="h-full w-full object-cover object-center transition duration-300 hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10172C] via-transparent to-black/25" />
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-[#070B19]/85 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 backdrop-blur-md">
                      <Navigation className="h-3 w-3" />
                      {osmVenue.distanceMiles === 0
                        ? "0 mi away"
                        : `${osmVenue.distanceMiles.toLocaleString("en-US")} mi away`}
                    </span>
                  </div>

                  <div className="p-5 pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5A623]/30 bg-[#F5A623]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#F5A623]">
                        <Building2 className="h-3 w-3" />
                        {osmVenue.category}
                      </span>
                    </div>

                    <h3 className="mt-3 font-serif-luxury text-lg font-bold text-white">
                      {osmVenue.name}
                    </h3>

                    <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-slate-300">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5A623]" />
                      <span>{osmVenue.fullAddress}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#1E2A4A] p-5 pt-4">
                  <span className="text-[11px] font-medium text-slate-400">
                    {osmVenue.city}
                    {osmVenue.state ? `, ${osmVenue.state}` : ""} {osmVenue.zipCode}
                  </span>
                  <a
                    href={osmVenue.osmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E2A4A] bg-[#131C36] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#F5A623] hover:bg-[#F5A623] hover:text-[#070B19]"
                  >
                    View on OpenStreetMap
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
