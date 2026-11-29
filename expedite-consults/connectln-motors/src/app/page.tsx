import React from "react";
import Link from "next/link";
import { ChevronRight, ShieldCheck, Sparkles, TrendingDown } from "lucide-react";
import { getCars } from "@/lib/storage";
import { VehicleCard } from "@/components/VehicleCard";
import { HomeSearchCard } from "@/components/HomeSearchCard";
import { DealGradingSection } from "@/components/DealGradingSection";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const allCars = await getCars({ sort: "savings_desc" });
  const makes = Array.from(new Set(allCars.map((c) => c.make))).sort();
  const greatDeals = allCars.filter((c) => c.dealRating === "Great Deal");
  const featuredDeals = greatDeals.slice(0, 6);

  return (
    <div>
      {/* Midnight Navy Hero */}
      <section className="relative overflow-hidden bg-[#071022] pb-16 pt-12 sm:pb-20 sm:pt-16">
        {/* Subtle radial accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-[#2563EB]/20 blur-[110px]"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-bold text-blue-300">
            <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
            CONNECTLN MOTORS MARKET INTELLIGENCE · LIVE VALUATIONS
          </div>

          <p className="mt-4 text-sm sm:text-base font-bold uppercase tracking-[0.2em] text-[#3B82F6]">
            Before You Buy.
          </p>
          <h1 className="mx-auto mt-2 max-w-3xl text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
            Know the True Value Before You Buy.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm sm:text-base text-slate-300 leading-relaxed">
            ConnectLn Motors grades every used vehicle against thousands of verified
            market transactions so you spot genuine{" "}
            <span className="font-semibold text-[#10B981]">Great Deals</span>{" "}
            priced 10%+ below ConnectLn Market Value in seconds.
          </p>

          {/* Floating White 4-Filter Search Card */}
          <HomeSearchCard makes={makes} />

          {/* Trust Micro-Bar */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs font-medium text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <TrendingDown className="h-4 w-4 text-[#10B981]" />
              {greatDeals.length} Verified Great Deals Live
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#3B82F6]" />
              VIN History & Clean Title Checked
            </span>
          </div>
        </div>
      </section>

      {/* VERIFIED MARKET BARGAINS — Featured Great Deals */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#10B981]">
              VERIFIED MARKET BARGAINS
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
              Featured Great Deals
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Priced at least 10% below average market price for identical year,
              make, model &amp; mileage.
            </p>
          </div>

          <Link
            href="/great-deals"
            className="inline-flex items-center gap-1 text-sm font-bold text-[#2563EB] hover:text-blue-700 shrink-0"
          >
            View all great deals
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredDeals.map((car) => (
            <VehicleCard key={car.id} car={car} />
          ))}
        </div>
      </section>

      {/* THE CONNECTLN ADVANTAGE */}
      <DealGradingSection />
    </div>
  );
}
