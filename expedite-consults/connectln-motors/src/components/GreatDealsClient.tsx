"use client";

import React, { useMemo, useState } from "react";
import { Sparkles, TrendingDown } from "lucide-react";
import { Vehicle, formatCurrency } from "@/lib/types";
import { VehicleCard } from "./VehicleCard";

interface GreatDealsClientProps {
  greatDeals: Vehicle[];
}

export function GreatDealsClient({ greatDeals }: GreatDealsClientProps) {
  const [bodyFilter, setBodyFilter] = useState("All");
  const [fuelFilter, setFuelFilter] = useState("All");

  const filtered = useMemo(() => {
    return greatDeals
      .filter((c) => (bodyFilter === "All" ? true : c.bodyStyle === bodyFilter))
      .filter((c) => (fuelFilter === "All" ? true : c.fuelType === fuelFilter))
      .sort((a, b) => b.savings - a.savings);
  }, [greatDeals, bodyFilter, fuelFilter]);

  const totalSavings = filtered.reduce((sum, c) => sum + Math.max(0, c.savings), 0);
  const avgDiscountPct =
    filtered.length > 0
      ? Math.round(
          (filtered.reduce((sum, c) => sum + c.savingsPct, 0) / filtered.length) *
            10
        ) / 10
      : 0;

  const bodyStyles = Array.from(new Set(greatDeals.map((c) => c.bodyStyle)));
  const fuelTypes = Array.from(new Set(greatDeals.map((c) => c.fuelType)));

  return (
    <div>
      {/* Emerald & Midnight Navy Header */}
      <section className="bg-[#071022] py-12 text-white border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-extrabold text-[#047857]">
                <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
                VERIFIED MARKET BARGAINS · 10%+ BELOW MARKET
              </span>
              <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
                ConnectLn Motors Great Deals Showcase
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Sorted automatically by biggest dollar savings below ConnectLn
                Market Value so you spot underpriced vehicles first.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Live Deals
                </p>
                <p className="mt-1 text-xl font-extrabold text-white">
                  {filtered.length}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Total Savings
                </p>
                <p className="mt-1 text-xl font-extrabold text-[#10B981]">
                  {formatCurrency(totalSavings)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Avg Discount
                </p>
                <p className="mt-1 text-xl font-extrabold text-blue-400">
                  {avgDiscountPct}%
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Pills + Grid */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 mr-1">
              Body Style:
            </span>
            <button
              type="button"
              onClick={() => setBodyFilter("All")}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                bodyFilter === "All"
                  ? "bg-[#071022] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All
            </button>
            {bodyStyles.map((bs) => (
              <button
                key={bs}
                type="button"
                onClick={() => setBodyFilter(bs)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                  bodyFilter === bs
                    ? "bg-[#2563EB] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {bs}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 mr-1">Fuel:</span>
            <button
              type="button"
              onClick={() => setFuelFilter("All")}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                fuelFilter === "All"
                  ? "bg-[#071022] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All
            </button>
            {fuelTypes.map((ft) => (
              <button
                key={ft}
                type="button"
                onClick={() => setFuelFilter(ft)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                  fuelFilter === ft
                    ? "bg-[#10B981] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {ft}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((car, index) => (
            <div key={car.id} className="relative">
              {index === 0 && (
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#047857]">
                  <TrendingDown className="h-3 w-3" />
                  #1 Biggest Dollar Savings · Save {formatCurrency(car.savings)}
                </div>
              )}
              <VehicleCard car={car} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
