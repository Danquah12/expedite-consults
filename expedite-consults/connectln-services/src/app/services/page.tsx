"use client";

import React, { Suspense, useEffect, useState, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { CITIES, LocalService, SERVICE_CATEGORIES } from "@/lib/types";
import { useServices } from "@/components/ServicesProvider";
import { ServiceCard } from "@/components/ServiceCard";

function ServicesCatalogContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { city } = useServices();

  const initialCategory = searchParams.get("category") || "All";
  const initialQuery = searchParams.get("q") || "";

  const [services, setServices] = useState<LocalService[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [query, setQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<"popular" | "price_asc" | "price_desc" | "rating">("popular");

  useEffect(() => {
    setSelectedCategory(searchParams.get("category") || "All");
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/services?city=${city}`);
        const data = (await res.json()) as { services?: LocalService[] };
        if (active && data.services) {
          setServices(data.services);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [city]);

  const filteredServices = useMemo(() => {
    let list = [...services];
    if (selectedCategory !== "All") {
      list = list.filter((s) => s.category.toLowerCase() === selectedCategory.toLowerCase());
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.highlights.some((h) => h.toLowerCase().includes(q))
      );
    }
    if (sortBy === "price_asc") {
      list.sort((a, b) => a.cityPricing[city] - b.cityPricing[city]);
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => b.cityPricing[city] - a.cityPricing[city]);
    } else if (sortBy === "rating") {
      list.sort((a, b) => b.rating - a.rating);
    } else {
      list.sort((a, b) => (a.mostBooked === b.mostBooked ? b.reviewCount - a.reviewCount : a.mostBooked ? -1 : 1));
    }
    return list;
  }, [services, selectedCategory, query, sortBy, city]);

  const cityInfo = CITIES.find((c) => c.code === city) ?? CITIES[0];

  function selectCategory(cat: string) {
    setSelectedCategory(cat);
    const params = new URLSearchParams();
    if (cat !== "All") params.set("category", cat);
    if (query.trim()) params.set("q", query.trim());
    const qs = params.toString();
    router.replace(qs ? `/services?${qs}` : "/services");
  }

  return (
    <div className="bg-[#F8FAFC] flex-1">
      {/* Header Banner */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                <Sparkles className="w-3.5 h-3.5" />
                ConnectLn Catalog Directory · {cityInfo.label}
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0D1838] mt-1.5 tracking-tight">
                {selectedCategory === "All" ? "All Verified Local Services" : selectedCategory}
              </h1>
              <p className="text-sm text-slate-600 mt-1.5">
                Showing fixed {cityInfo.name} USD pricing, live pro availability, and instant slot booking.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by keyword..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-8 py-2.5 text-sm focus:bg-white focus:border-[#2563EB] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Clear filter"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                <SlidersHorizontal className="w-4 h-4 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sort services"
                  className="text-sm font-semibold text-slate-700 bg-transparent focus:outline-none"
                >
                  <option value="popular">Most Popular</option>
                  <option value="rating">Highest Rated</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 mt-6">
            <button
              type="button"
              onClick={() => selectCategory("All")}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                selectedCategory === "All"
                  ? "bg-[#0D1838] text-white border-[#0D1838]"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
              }`}
            >
              All Categories ({services.length})
            </button>
            {SERVICE_CATEGORIES.map((cat) => {
              const active = selectedCategory.toLowerCase() === cat.toLowerCase();
              const count = services.filter((s) => s.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => selectCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                    active
                      ? "bg-[#2563EB] text-white border-[#2563EB]"
                      : "bg-white text-slate-700 border-slate-200 hover:border-blue-300"
                  }`}
                >
                  {cat} {count > 0 ? `(${count})` : ""}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Catalog Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-72 rounded-2xl bg-white border border-slate-200 animate-pulse p-5" />
            ))}
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center max-w-lg mx-auto">
            <p className="text-lg font-bold text-[#0D1838]">No matching services found</p>
            <p className="text-sm text-slate-500 mt-1">
              Try clearing your search keyword or switching back to All Categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                selectCategory("All");
              }}
              className="mt-5 px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-[#1D4ED8] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((srv) => (
              <ServiceCard key={srv.id} service={srv} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function ServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-sm font-semibold text-slate-500">
          Loading ConnectLn Services catalog...
        </div>
      }
    >
      <ServicesCatalogContent />
    </Suspense>
  );
}
