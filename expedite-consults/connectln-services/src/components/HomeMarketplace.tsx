"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Zap,
  Star,
} from "lucide-react";
import {
  CITIES,
  LocalService,
  SERVICE_CATEGORIES,
  ServiceCategory,
} from "@/lib/types";
import { useServices } from "./ServicesProvider";
import { CategoryGlyph, HeroMarketplaceIllustration } from "./ServiceIcons";
import { ServiceCard } from "./ServiceCard";

const CATEGORY_DESCRIPTIONS: Record<ServiceCategory, string> = {
  "Home Maintenance": "Plumbers, electricians & carpenters",
  "Appliance Services": "AC jet-wash, washer & fridge repair",
  "Deep Cleaning": "2-bed deep clean, tiles & sofa steam",
  "Salon & Beauty": "Haircuts, spa pedicures & massage",
  "Home Healthcare": "Blood panels, PT & RN nursing care",
  "Device & IT Setup": "Mesh Wi-Fi, laptops & smart TV mount",
};

export function HomeMarketplace({
  initialServices,
}: {
  initialServices: LocalService[];
}) {
  const router = useRouter();
  const { city, openAuthModal, user } = useServices();
  const [heroQuery, setHeroQuery] = useState("");
  const [plusActivated, setPlusActivated] = useState(false);

  const cityInfo = CITIES.find((c) => c.code === city) ?? CITIES[0];

  const mostBookedServices = initialServices.filter((s) => s.mostBooked);

  const categoryCounts = SERVICE_CATEGORIES.reduce<Record<string, number>>((acc, cat) => {
    acc[cat] = initialServices.filter((s) => s.category === cat).length;
    return acc;
  }, {});

  const totalProsOnline = initialServices.reduce(
    (sum, s) => sum + Math.round(s.cityAvailability[city].prosOnline / 3),
    0
  );

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = heroQuery.trim();
    router.push(q ? `/services?q=${encodeURIComponent(q)}` : "/services");
  }

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="connectln-hero-bg border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-200/80 px-3.5 py-1.5 text-xs font-bold text-[#2563EB]">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  {totalProsOnline}+ Verified Pros Active in {cityInfo.name} · ~{cityInfo.avgEtaMins} min avg arrival
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0D1838] tracking-tight leading-[1.1]">
                Book Background-Checked Local Pros in Minutes
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                Transparent USD pricing, 60-minute arrival windows, and up to $10,000 ConnectLn Guarantee
                damage cover across {cityInfo.neighborhoods.slice(0, 4).join(", ")} &amp; beyond.
              </p>

              {/* Hero Instant Search */}
              <form onSubmit={handleHeroSearch} className="max-w-xl">
                <div className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-white border border-slate-200 shadow-lg shadow-slate-200/50">
                  <div className="relative flex-1">
                    <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={heroQuery}
                      onChange={(e) => setHeroQuery(e.target.value)}
                      placeholder='Try "AC tune-up", "deep clean", "plumber"...'
                      className="w-full rounded-xl pl-10 pr-3 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#3B28CC] text-white px-6 py-3 text-sm font-bold transition cursor-pointer shrink-0"
                  >
                    Find Pros
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>

              {/* Quick Category Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
                  Quick Picks:
                </span>
                {SERVICE_CATEGORIES.map((cat) => (
                  <Link
                    key={cat}
                    href={`/services?category=${encodeURIComponent(cat)}`}
                    className="rounded-full border border-slate-200 bg-white hover:border-[#2563EB] hover:text-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition shadow-2xs"
                  >
                    {cat}
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ID &amp; Background Verified
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                  4.91 Avg Rating (48k+ jobs)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
                  $25 Credit on Late Arrival
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl shadow-2xl shadow-indigo-950/10 overflow-hidden">
                <HeroMarketplaceIllustration />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Core Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
              Explore By Trade
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D1838] mt-1">
              6 Core Service Categories
            </h2>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2563EB] hover:text-[#3B28CC] transition"
          >
            Browse All {initialServices.length} Services
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICE_CATEGORIES.map((category) => (
            <Link
              key={category}
              href={`/services?category=${encodeURIComponent(category)}`}
              className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] hover:bg-white hover:border-[#2563EB] hover:shadow-md p-5 transition-all"
            >
              <CategoryGlyph category={category} className="w-13 h-13 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-[#0D1838] group-hover:text-[#2563EB] transition truncate">
                    {category}
                  </h3>
                  <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 shrink-0">
                    {categoryCounts[category]} services
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 truncate">
                  {CATEGORY_DESCRIPTIONS[category]}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#2563EB] group-hover:translate-x-0.5 transition shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* Most Booked Services in [City] */}
      <section className="bg-[#F8FAFC] border-y border-slate-200/70 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#3B28CC]">
                Instant Slot Booking
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D1838] mt-1">
                Most Booked Services in {cityInfo.name}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Live availability and fixed {cityInfo.code} pricing — switch city in the header anytime.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:border-[#2563EB] px-4 py-2.5 text-xs font-bold text-[#0D1838] transition"
            >
              Full Catalog Directory
              <ArrowRight className="w-3.5 h-3.5 text-[#2563EB]" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mostBookedServices.map((srv) => (
              <ServiceCard key={srv.id} service={srv} />
            ))}
          </div>
        </div>
      </section>

      {/* Dark Indigo Promo Card — ConnectLn Plus */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="connectln-promo-gradient rounded-3xl p-7 sm:p-10 text-white shadow-2xl overflow-hidden relative">
          <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-cyan-400/15 blur-2xl pointer-events-none" />
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-bold text-cyan-200">
                <Sparkles className="w-3.5 h-3.5" />
                CONNECTLN PLUS MEMBERSHIP
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                ConnectLn Plus — Priority 60-Min Arrival &amp; Zero Inspection Fee
              </h2>
              <p className="text-sm sm:text-base text-indigo-100 max-w-2xl leading-relaxed">
                Get $25 instant off on every service above $99, priority dispatch during peak weekend
                slots, and automatic $25 wallet credit protection if your pro arrives late.
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-cyan-100">
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-cyan-300" />
                  60-Min Priority Dispatch
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  $0 Inspection Fee
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-cyan-300" />
                  90-Day Extended Warranty
                </span>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
              <div className="rounded-2xl bg-white/10 border border-white/15 px-5 py-4 w-full sm:w-auto lg:w-full max-w-xs">
                <p className="text-xs font-semibold text-indigo-200">Introductory Plan</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-extrabold text-white">$29</span>
                  <span className="text-xs text-indigo-200">/ 3 months</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      openAuthModal();
                    } else {
                      setPlusActivated(true);
                    }
                  }}
                  className="mt-4 w-full rounded-xl bg-white hover:bg-cyan-50 text-[#0D1838] py-2.5 px-4 text-xs font-extrabold transition cursor-pointer"
                >
                  {plusActivated || user?.connectlnPlus
                    ? "ConnectLn Plus Active ✓"
                    : "Activate ConnectLn Plus"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
