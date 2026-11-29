"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, CheckCircle2, ShieldAlert, TrendingDown } from "lucide-react";

interface TierInfo {
  id: string;
  label: string;
  threshold: string;
  dotColor: string;
  badgeBg: string;
  badgeText: string;
  borderActive: string;
  summary: string;
  exampleListing: string;
  examplePrice: string;
  exampleMarket: string;
  exampleDelta: string;
  filterHref: string;
}

const TIERS: TierInfo[] = [
  {
    id: "great",
    label: "Great Deal",
    threshold: "10%+ below market",
    dotColor: "bg-[#10B981]",
    badgeBg: "bg-[#ECFDF5]",
    badgeText: "text-[#047857]",
    borderActive: "border-[#10B981] ring-2 ring-[#10B981]/15",
    summary:
      "Immediate buy-zone pricing. Vehicles in this tier are priced at least 10% below comparable retail transactions for identical trim, drivetrain, and mileage.",
    exampleListing: "2023 Kia EV6 Wind AWD (15,200 mi)",
    examplePrice: "$33,900",
    exampleMarket: "$38,500",
    exampleDelta: "-$4,600 (11.9% below market)",
    filterHref: "/inventory?dealRating=Great+Deal",
  },
  {
    id: "good",
    label: "Good Deal",
    threshold: "3–9% below market",
    dotColor: "bg-[#F59E0B]",
    badgeBg: "bg-[#FFFBEB]",
    badgeText: "text-[#B45309]",
    borderActive: "border-[#F59E0B] ring-2 ring-[#F59E0B]/15",
    summary:
      "Strong value below the local median price. Ideal for well-equipped CPO vehicles or clean single-owner cars with minimal room left for dealer haggling.",
    exampleListing: "2021 BMW M340i xDrive (26,300 mi)",
    examplePrice: "$41,900",
    exampleMarket: "$45,200",
    exampleDelta: "-$3,300 (7.3% below market)",
    filterHref: "/inventory?dealRating=Good+Deal",
  },
  {
    id: "fair",
    label: "Fair Price",
    threshold: "Within market range",
    dotColor: "bg-slate-500",
    badgeBg: "bg-slate-100",
    badgeText: "text-slate-700",
    borderActive: "border-slate-400 ring-2 ring-slate-300/40",
    summary:
      "Priced right around ConnectLn's real-time market average (±3%). Fair value when the specific color, trim, or service history matches exactly what you want.",
    exampleListing: "2022 Audi Q5 Premium Plus (27,800 mi)",
    examplePrice: "$35,400",
    exampleMarket: "$36,100",
    exampleDelta: "-$700 (1.9% below market)",
    filterHref: "/inventory?dealRating=Fair+Price",
  },
  {
    id: "overpriced",
    label: "Overpriced",
    threshold: "Above market average",
    dotColor: "bg-red-500",
    badgeBg: "bg-red-50",
    badgeText: "text-red-700",
    borderActive: "border-red-400 ring-2 ring-red-200/50",
    summary:
      "Flagged above the market curve. ConnectLn highlights overpriced listings transparently so you have hard transaction data to negotiate down or walk away.",
    exampleListing: "Comparable Market Benchmark",
    examplePrice: "$40,800",
    exampleMarket: "$37,500",
    exampleDelta: "+$3,300 (8.8% above market)",
    filterHref: "/inventory",
  },
];

export function DealGradingSection() {
  const [activeId, setActiveId] = useState<string>("great");
  const activeTier = TIERS.find((t) => t.id === activeId) ?? TIERS[0];

  return (
    <section className="bg-white border-t border-slate-200/80 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#2563EB]">
            THE CONNECTLN ADVANTAGE
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
            How ConnectLn grades every single car deal
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600">
            Every vehicle is benchmarked against verified dealer & private-party
            comps adjusted for trim, options, regional demand, and mileage. Click
            any tier to inspect its live grading criteria.
          </p>
        </div>

        {/* 4-Tier Interactive Grid */}
        <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((tier) => {
            const isSelected = tier.id === activeId;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => setActiveId(tier.id)}
                className={`text-left rounded-2xl border p-5 transition-all cursor-pointer ${
                  isSelected
                    ? `bg-white shadow-md ${tier.borderActive}`
                    : "border-slate-200 bg-[#F8FAFC] hover:bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${tier.badgeBg} ${tier.badgeText}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${tier.dotColor}`} />
                    {tier.label}
                  </span>
                  {tier.id === "great" && (
                    <TrendingDown className="h-4 w-4 text-[#10B981]" />
                  )}
                  {tier.id === "good" && (
                    <CheckCircle2 className="h-4 w-4 text-[#F59E0B]" />
                  )}
                  {tier.id === "fair" && (
                    <BarChart3 className="h-4 w-4 text-slate-500" />
                  )}
                  {tier.id === "overpriced" && (
                    <ShieldAlert className="h-4 w-4 text-red-500" />
                  )}
                </div>

                <p className="mt-4 text-lg font-extrabold text-[#0F172A]">
                  {tier.threshold}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 line-clamp-3">
                  {tier.summary}
                </p>
              </button>
            );
          })}
        </div>

        {/* Active Tier Inspector Bar */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-[#071022] p-5 sm:p-6 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${activeTier.badgeBg} ${activeTier.badgeText}`}
              >
                <span className={`h-2 w-2 rounded-full ${activeTier.dotColor}`} />
                {activeTier.label} · {activeTier.threshold}
              </span>
              <span className="text-xs font-medium text-slate-400">
                Real-Time Comp Example
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              {activeTier.summary}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0 rounded-xl bg-slate-900/90 border border-slate-800 p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {activeTier.exampleListing}
              </p>
              <div className="mt-1 flex items-baseline gap-2.5">
                <span className="text-xl font-extrabold text-white">
                  {activeTier.examplePrice}
                </span>
                <span className="text-xs text-slate-400 line-through">
                  Avg {activeTier.exampleMarket}
                </span>
              </div>
              <p
                className={`mt-0.5 text-xs font-bold ${
                  activeTier.id === "overpriced"
                    ? "text-red-400"
                    : activeTier.id === "great"
                    ? "text-[#10B981]"
                    : "text-amber-400"
                }`}
              >
                {activeTier.exampleDelta}
              </p>
            </div>

            <Link
              href={activeTier.filterHref}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-600 transition-colors"
            >
              Explore Tier
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
