"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, Sparkles } from "lucide-react";

interface HomeSearchCardProps {
  makes: string[];
}

export function HomeSearchCard({ makes }: HomeSearchCardProps) {
  const router = useRouter();
  const [make, setMake] = useState("All");
  const [bodyStyle, setBodyStyle] = useState("All");
  const [maxPrice, setMaxPrice] = useState("All");
  const [dealRating, setDealRating] = useState("All");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (make !== "All") params.set("make", make);
    if (bodyStyle !== "All") params.set("bodyStyle", bodyStyle);
    if (maxPrice !== "All") params.set("maxPrice", maxPrice);
    if (dealRating !== "All") params.set("dealRating", dealRating);
    const qs = params.toString();
    router.push(qs ? `/inventory?${qs}` : "/inventory");
  };

  return (
    <div className="mx-auto mt-8 max-w-5xl rounded-2xl bg-white p-4 sm:p-5 shadow-2xl border border-slate-200/80 text-left">
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end"
      >
        <div>
          <label
            htmlFor="hero-make"
            className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5"
          >
            MAKE
          </label>
          <select
            id="hero-make"
            value={make}
            onChange={(e) => setMake(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="All">All Makes</option>
            {makes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="hero-body"
            className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5"
          >
            BODY STYLE
          </label>
          <select
            id="hero-body"
            value={bodyStyle}
            onChange={(e) => setBodyStyle(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="All">All Styles</option>
            <option value="SUV">SUV</option>
            <option value="Crossover">Crossover</option>
            <option value="Sedan">Sedan</option>
            <option value="Truck">Truck</option>
            <option value="Sports Car">Sports Car</option>
            <option value="Coupe">Coupe</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="hero-price"
            className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5"
          >
            MAX PRICE
          </label>
          <select
            id="hero-price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="All">Any Price</option>
            <option value="30000">Under $30,000</option>
            <option value="35000">Under $35,000</option>
            <option value="40000">Under $40,000</option>
            <option value="50000">Under $50,000</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="hero-deal"
            className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5"
          >
            DEAL RATING
          </label>
          <select
            id="hero-deal"
            value={dealRating}
            onChange={(e) => setDealRating(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="All">All Ratings</option>
            <option value="Great Deal">● Great Deal (10%+ off)</option>
            <option value="Good Deal">● Good Deal (3-9% off)</option>
            <option value="Fair Price">● Fair Price</option>
          </select>
        </div>

        <button
          type="submit"
          className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 transition-colors cursor-pointer"
        >
          <Search className="h-4 w-4" />
          Search Inventory
        </button>
      </form>

      {/* Popular Searches Bar */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
        <span className="font-semibold text-slate-400">Popular Searches:</span>
        <Link
          href="/inventory?q=Toyota+Camry"
          className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
        >
          Toyota Camry
        </Link>
        <Link
          href="/inventory?q=Ford+F-150"
          className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
        >
          Ford F-150
        </Link>
        <Link
          href="/inventory?q=Tesla+Model+3"
          className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
        >
          Tesla Model 3
        </Link>
        <Link
          href="/great-deals"
          className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1 font-bold text-[#047857] hover:bg-emerald-100 transition-colors"
        >
          <Sparkles className="h-3 w-3 text-[#10B981]" />
          ★ All Great Deals
        </Link>
      </div>
    </div>
  );
}
