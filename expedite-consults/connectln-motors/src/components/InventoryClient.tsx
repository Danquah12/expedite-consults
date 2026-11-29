"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { Vehicle } from "@/lib/types";
import { VehicleCard } from "./VehicleCard";

interface InventoryClientProps {
  initialCars: Vehicle[];
}

export function InventoryClient({ initialCars }: InventoryClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [cars, setCars] = useState<Vehicle[]>(initialCars);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [make, setMake] = useState(searchParams.get("make") ?? "All");
  const [bodyStyle, setBodyStyle] = useState(searchParams.get("bodyStyle") ?? "All");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") ?? "All");
  const [dealRating, setDealRating] = useState(searchParams.get("dealRating") ?? "All");
  const [fuelType, setFuelType] = useState(searchParams.get("fuelType") ?? "All");
  const [drivetrain, setDrivetrain] = useState(searchParams.get("drivetrain") ?? "All");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "savings_desc");

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
    setMake(searchParams.get("make") ?? "All");
    setBodyStyle(searchParams.get("bodyStyle") ?? "All");
    setMaxPrice(searchParams.get("maxPrice") ?? "All");
    setDealRating(searchParams.get("dealRating") ?? "All");
    setFuelType(searchParams.get("fuelType") ?? "All");
    setDrivetrain(searchParams.get("drivetrain") ?? "All");
    setSort(searchParams.get("sort") ?? "savings_desc");
  }, [searchParams]);

  // Fetch fresh inventory from API so newly listed cars from /sell appear immediately
  useEffect(() => {
    fetch("/api/cars", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { cars?: Vehicle[] }) => {
        if (Array.isArray(data.cars)) {
          setCars(data.cars);
        }
      })
      .catch(() => {});
  }, []);

  const makes = useMemo(
    () => Array.from(new Set(cars.map((c) => c.make))).sort(),
    [cars]
  );

  const filteredCars = useMemo(() => {
    let list = [...cars];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (c) =>
          `${c.year} ${c.make} ${c.model} ${c.trim}`.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q) ||
          c.bodyStyle.toLowerCase().includes(q) ||
          c.fuelType.toLowerCase().includes(q)
      );
    }

    if (make !== "All") {
      list = list.filter((c) => c.make.toLowerCase() === make.toLowerCase());
    }
    if (bodyStyle !== "All") {
      list = list.filter(
        (c) => c.bodyStyle.toLowerCase() === bodyStyle.toLowerCase()
      );
    }
    if (maxPrice !== "All") {
      const num = Number(maxPrice);
      if (Number.isFinite(num) && num > 0) {
        list = list.filter((c) => c.price <= num);
      }
    }
    if (dealRating !== "All") {
      list = list.filter(
        (c) => c.dealRating.toLowerCase() === dealRating.toLowerCase()
      );
    }
    if (fuelType !== "All") {
      list = list.filter(
        (c) => c.fuelType.toLowerCase() === fuelType.toLowerCase()
      );
    }
    if (drivetrain !== "All") {
      list = list.filter(
        (c) => c.drivetrain.toLowerCase() === drivetrain.toLowerCase()
      );
    }

    switch (sort) {
      case "price_asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        list.sort((a, b) => b.price - a.price);
        break;
      case "mileage_asc":
        list.sort((a, b) => a.mileage - b.mileage);
        break;
      case "year_desc":
        list.sort((a, b) => b.year - a.year);
        break;
      case "savings_desc":
      default:
        list.sort((a, b) => b.savings - a.savings);
        break;
    }

    return list;
  }, [cars, query, make, bodyStyle, maxPrice, dealRating, fuelType, drivetrain, sort]);

  const resetFilters = () => {
    setQuery("");
    setMake("All");
    setBodyStyle("All");
    setMaxPrice("All");
    setDealRating("All");
    setFuelType("All");
    setDrivetrain("All");
    setSort("savings_desc");
    router.replace("/inventory");
  };

  const hasActiveFilters =
    query !== "" ||
    make !== "All" ||
    bodyStyle !== "All" ||
    maxPrice !== "All" ||
    dealRating !== "All" ||
    fuelType !== "All" ||
    drivetrain !== "All";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#2563EB]">
            LIVE MARKETPLACE INVENTORY
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
            Search Used Cars
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Showing <span className="font-bold text-[#0F172A]">{filteredCars.length}</span>{" "}
            of {cars.length} verified vehicles graded against real-time market comps.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="inv-sort" className="text-xs font-bold text-slate-500">
            Sort by:
          </label>
          <select
            id="inv-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="savings_desc">Biggest Market Savings ($)</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="mileage_asc">Lowest Mileage</option>
            <option value="year_desc">Newest Year</option>
          </select>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#2563EB]" />
            Filter Inventory
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Reset All
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {/* Keyword Search */}
          <div className="lg:col-span-2 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search make, model, city..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by Make"
            value={make}
            onChange={(e) => setMake(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="All">All Makes</option>
            {makes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Body Style"
            value={bodyStyle}
            onChange={(e) => setBodyStyle(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="All">All Body Styles</option>
            <option value="SUV">SUV</option>
            <option value="Crossover">Crossover</option>
            <option value="Sedan">Sedan</option>
            <option value="Truck">Truck</option>
            <option value="Sports Car">Sports Car</option>
            <option value="Coupe">Coupe</option>
          </select>

          <select
            aria-label="Filter by Max Price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="All">Any Price</option>
            <option value="30000">Under $30,000</option>
            <option value="35000">Under $35,000</option>
            <option value="40000">Under $40,000</option>
            <option value="50000">Under $50,000</option>
          </select>

          <select
            aria-label="Filter by Deal Rating"
            value={dealRating}
            onChange={(e) => setDealRating(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="All">All Deal Tiers</option>
            <option value="Great Deal">Great Deal</option>
            <option value="Good Deal">Good Deal</option>
            <option value="Fair Price">Fair Price</option>
            <option value="Overpriced">Overpriced</option>
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Filter by Fuel Type"
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            >
              <option value="All">All Fuel</option>
              <option value="Electric">Electric</option>
              <option value="Gasoline">Gasoline</option>
              <option value="Diesel">Diesel</option>
              <option value="Hybrid">Hybrid</option>
            </select>

            <select
              aria-label="Filter by Drivetrain"
              value={drivetrain}
              onChange={(e) => setDrivetrain(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            >
              <option value="All">Drive</option>
              <option value="AWD">AWD</option>
              <option value="4WD">4WD</option>
              <option value="FWD">FWD</option>
              <option value="RWD">RWD</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filteredCars.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-[#0F172A]">
            No vehicles match your current filters
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try raising your max price or clearing one of your active filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCars.map((car) => (
            <VehicleCard key={car.id} car={car} />
          ))}
        </div>
      )}
    </div>
  );
}
