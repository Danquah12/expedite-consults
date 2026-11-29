import React from "react";
import Link from "next/link";
import {
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Star,
  MapPin,
  CheckCircle2,
  CalendarCheck2,
  Crown,
} from "lucide-react";
import { readStore } from "@/lib/storage";
import { formatUSD, formatRating } from "@/lib/format";
import { VenueCard } from "@/components/VenueCard";
import { HeroSearchBar } from "@/components/HeroSearchBar";

export const dynamic = "force-dynamic";

const TOP_ZIP_METROS = [
  {
    city: "New York, NY",
    zip: "10019",
    tag: "Fifth Ave Ballrooms",
    count: "ZIP 10019 · Northeast",
    accent: "from-amber-500/20 to-rose-500/10",
  },
  {
    city: "Beverly Hills, CA",
    zip: "90210",
    tag: "Rodeo Drive Ballrooms",
    count: "ZIP 90210 · West Coast",
    accent: "from-orange-500/20 to-amber-500/10",
  },
  {
    city: "Chicago, IL",
    zip: "60603",
    tag: "Historic Loop Ballrooms",
    count: "ZIP 60603 · Midwest",
    accent: "from-emerald-500/20 to-cyan-500/10",
  },
  {
    city: "Miami Beach, FL",
    zip: "33140",
    tag: "Oceanfront Ballrooms",
    count: "ZIP 33140 · Southeast",
    accent: "from-indigo-500/20 to-purple-500/10",
  },
  {
    city: "Washington, DC",
    zip: "20004",
    tag: "Presidential Ballrooms",
    count: "ZIP 20004 · Mid-Atlantic",
    accent: "from-teal-500/20 to-emerald-500/10",
  },
  {
    city: "Dallas, TX",
    zip: "75202",
    tag: "Beaux-Arts Ballrooms",
    count: "ZIP 75202 · Southwest",
    accent: "from-amber-400/20 to-indigo-500/10",
  },
];

export default async function HomePage() {
  const store = await readStore();
  const featuredVenues = store.venues.filter((v) => ["v1", "v2", "v3"].includes(v.id));
  const featuredVendors = store.vendors.slice(0, 3);

  return (
    <div className="bg-[#070B19]">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#1E2A4A] pb-20 pt-16 sm:pt-24">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[480px] w-[820px] -translate-x-1/2 rounded-full bg-[#F5A623]/10 blur-[130px]" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-emerald-500/10 blur-[110px]" />

        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F5A623]/35 bg-[#10172C] px-4 py-1.5 text-xs font-semibold text-[#F5A623] shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            16 Iconic Ballrooms Across the United States · Search by US ZIP Code
          </div>

          <h1 className="mx-auto mt-6 max-w-4xl font-serif-luxury text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-6xl lg:text-7xl">
            Premier US Ballrooms.{" "}
            <span className="bg-gradient-to-r from-[#FDE68A] via-[#F5A623] to-[#F5B014] bg-clip-text text-transparent">
              Matched by ZIP Code
            </span>{" "}
            &amp; Locked Live.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Enter any 5-digit United States ZIP code to discover grand crystal ballrooms, historic hotel halls, and waterfront resort ballrooms ranked by mileage with instant date locking.
          </p>

          <HeroSearchBar />

          <div className="mx-auto mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400 sm:gap-10">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Protected by ConnectLn Redlock Slot Engine
            </span>
            <span className="inline-flex items-center gap-2">
              <CalendarCheck2 className="h-4 w-4 text-[#F5A623]" />
              Live US ZIP-Radius &amp; Mileage Matching
            </span>
            <span className="inline-flex items-center gap-2">
              <Crown className="h-4 w-4 text-[#F5A623]" />
              25% Advance Lock or 5% Off Full Pay
            </span>
          </div>
        </div>
      </section>

      {/* VERIFIED PROPERTIES — Featured US Ballrooms */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#F5A623]">
              VERIFIED US BALLROOMS
            </span>
            <h2 className="mt-2 font-serif-luxury text-3xl font-bold text-white sm:text-4xl">
              Featured Grand Ballrooms
            </h2>
          </div>
          <Link
            href="/venues"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5A623] transition hover:text-[#FDE68A]"
          >
            Search All 16 US Ballrooms by ZIP
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {featuredVenues.map((venue) => (
            <VenueCard key={venue.id} venue={venue} />
          ))}
        </div>
      </section>

      {/* TOP US METROS BY ZIP */}
      <section className="border-y border-[#1E2A4A] bg-[#0B1022]/80 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#F5A623]">
                SEARCH BY ZIP HUB
              </span>
              <h2 className="mt-2 font-serif-luxury text-3xl font-bold text-white sm:text-4xl">
                Top US Ballroom Metros by ZIP Code
              </h2>
            </div>
            <Link
              href="/resorts"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-[#F5A623]"
            >
              Explore Resort Ballrooms
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TOP_ZIP_METROS.map((dest) => (
              <Link
                key={dest.zip}
                href={`/venues?zip=${dest.zip}&radius=100`}
                className="group relative overflow-hidden rounded-2xl border border-[#1E2A4A] bg-[#10172C] p-6 transition hover:border-[#F5A623]/60"
              >
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${dest.accent} opacity-45 transition group-hover:opacity-75`}
                />
                <div className="relative flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F5A623]">
                      {dest.tag}
                    </span>
                    <h3 className="mt-1 font-serif-luxury text-2xl font-bold text-white">
                      {dest.city}
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
                      <MapPin className="h-3.5 w-3.5 text-[#F5A623]" />
                      {dest.count}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#1E2A4A] bg-[#070B19]/80 text-[#F5A623] transition group-hover:bg-[#F5A623] group-hover:text-[#070B19]">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Curated Wedding Packages Preview */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#F5A623]">
              TURNKEY CELEBRATIONS
            </span>
            <h2 className="mt-2 font-serif-luxury text-3xl font-bold text-white sm:text-4xl">
              Signature Ballroom Function Packages
            </h2>
          </div>
          <Link
            href="/packages"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5A623] hover:text-[#FDE68A]"
          >
            Compare All Packages
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {store.packages.map((pkg) => (
            <div
              key={pkg.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 ${
                pkg.id === "pkg-gold"
                  ? "border-[#F5A623]/60 bg-gradient-to-b from-[#131C36] to-[#10172C] shadow-xl shadow-[#F5A623]/10"
                  : "border-[#1E2A4A] bg-[#10172C]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#F5A623]">
                    {pkg.tier} Tier
                  </span>
                  {pkg.badge && (
                    <span className="rounded-full bg-[#F5A623]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#F5A623]">
                      {pkg.badge}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 font-serif-luxury text-2xl font-bold text-white">
                  {pkg.name}
                </h3>
                <p className="mt-1 text-xs text-slate-400">{pkg.idealGuests}</p>
                <p className="mt-4 text-3xl font-bold text-white">
                  {formatUSD(pkg.price)}
                  <span className="ml-1.5 text-xs font-normal text-slate-400">
                    + rooms &amp; local tax
                  </span>
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">{pkg.summary}</p>
                <ul className="mt-5 space-y-2.5 border-t border-[#1E2A4A] pt-4 text-xs text-slate-300">
                  {pkg.inclusions.slice(0, 4).map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={`/venues/v1?package=${pkg.id}`}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#F5A623]/50 bg-[#070B19] px-4 py-2.5 text-xs font-bold text-[#F5A623] transition hover:bg-[#F5A623] hover:text-[#070B19]"
              >
                Select with Live Date Calendar
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Vendors Strip */}
      <section className="border-t border-[#1E2A4A] bg-[#0B1022]/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#F5A623]">
                ARTISANS &amp; ATELIERS
              </span>
              <h2 className="mt-2 font-serif-luxury text-3xl font-bold text-white sm:text-4xl">
                Featured US Ballroom Vendors
              </h2>
            </div>
            <Link
              href="/vendors"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5A623] hover:text-[#FDE68A]"
            >
              Browse All Vendors
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {featuredVendors.map((vendor) => (
              <div
                key={vendor.id}
                className="rounded-2xl border border-[#1E2A4A] bg-[#10172C] p-6 transition hover:border-[#F5A623]/50"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#131C36] px-3 py-1 text-[11px] font-semibold text-[#F5A623]">
                    {vendor.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F5A623]">
                    <Star className="h-3.5 w-3.5 fill-[#F5A623]" />
                    {formatRating(vendor.rating)}
                  </span>
                </div>
                <h3 className="mt-4 font-serif-luxury text-xl font-bold text-white">
                  {vendor.name}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {vendor.city} · {vendor.experienceYears} yrs experience
                </p>
                <p className="mt-3 text-sm text-slate-300">{vendor.specialty}</p>
                <div className="mt-5 flex items-center justify-between border-t border-[#1E2A4A] pt-4">
                  <span className="text-sm font-bold text-white">
                    From <span className="text-[#F5A623]">{formatUSD(vendor.startingPrice)}</span>
                  </span>
                  <Link
                    href="/vendors"
                    className="text-xs font-semibold text-[#F5A623] hover:underline"
                  >
                    Request Quote →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
