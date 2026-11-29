"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Plus,
  Scale,
  Trash2,
  X,
} from "lucide-react";
import { Vehicle, formatCurrency, formatNumber } from "@/lib/types";
import { useMarketplace } from "./MarketplaceProvider";
import { CarArtwork } from "./CarArtwork";
import { DealBadge } from "./DealBadge";

interface CompareClientProps {
  allCars: Vehicle[];
}

export function CompareClient({ allCars }: CompareClientProps) {
  const {
    compareIds,
    addCompare,
    removeCompare,
    clearCompare,
    setCompareIds,
  } = useMarketplace();

  const comparedCars = useMemo(() => {
    return compareIds
      .map((id) => allCars.find((c) => c.id === id))
      .filter((c): c is Vehicle => Boolean(c));
  }, [compareIds, allCars]);

  const availableToAdd = useMemo(
    () => allCars.filter((c) => !compareIds.includes(c.id)),
    [allCars, compareIds]
  );

  // Best metrics across compared cars
  const bestPrice =
    comparedCars.length > 1
      ? Math.min(...comparedCars.map((c) => c.price))
      : null;
  const lowestMileage =
    comparedCars.length > 1
      ? Math.min(...comparedCars.map((c) => c.mileage))
      : null;
  const biggestSavings =
    comparedCars.length > 1
      ? Math.max(...comparedCars.map((c) => c.savings))
      : null;

  const swapCar = (oldId: string, newId: string) => {
    if (!newId || newId === oldId) return;
    const next = compareIds.map((id) => (id === oldId ? newId : id));
    setCompareIds(next);
  };

  const loadPopularComparison = () => {
    const ids = allCars.slice(0, 3).map((c) => c.id);
    setCompareIds(ids);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#2563EB]">
            SIDE-BY-SIDE ANALYTICS
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
            Compare Vehicles ({comparedCars.length}/3)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare up to 3 vehicles side by side. ConnectLn Motors automatically
            highlights best price, lowest mileage, and biggest market savings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {comparedCars.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All
            </button>
          )}
          <Link
            href="/inventory"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Browse Inventory
          </Link>
        </div>
      </div>

      {comparedCars.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#2563EB]">
            <Scale className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-[#0F172A]">
            Your comparison tray is empty
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500">
            Select “Compare” on any vehicle card across ConnectLn Motors, or load our
            top 3 featured Great Deals right now to compare them side by side.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={loadPopularComparison}
              className="rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
            >
              Load Top 3 Great Deals
            </button>
            <Link
              href="/inventory"
              className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-bold text-[#0F172A] hover:bg-slate-100"
            >
              Pick From Inventory
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 align-top">
                <th className="w-52 bg-slate-50/80 p-5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Vehicle Overview
                  {comparedCars.length < 3 && availableToAdd.length > 0 && (
                    <div className="mt-4">
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">
                        + ADD VEHICLE
                      </label>
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) addCompare(e.target.value);
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-[#0F172A]"
                      >
                        <option value="">Select a vehicle...</option>
                        {availableToAdd.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.year} {c.make} {c.model} ({formatCurrency(c.price)})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </th>

                {comparedCars.map((car) => (
                  <th
                    key={car.id}
                    className="w-72 border-l border-slate-200 p-4 align-top"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <select
                        aria-label={`Swap ${car.year} ${car.make} ${car.model}`}
                        value={car.id}
                        onChange={(e) => swapCar(car.id, e.target.value)}
                        className="max-w-[210px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700"
                      >
                        <option value={car.id}>
                          {car.year} {car.make} {car.model}
                        </option>
                        {availableToAdd.map((alt) => (
                          <option key={alt.id} value={alt.id}>
                            Swap: {alt.year} {alt.make} {alt.model}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeCompare(car.id)}
                        aria-label="Remove from compare"
                        className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-500"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <Link href={`/cars/${car.id}`} className="block group">
                      <div className="aspect-[16/9] overflow-hidden rounded-xl bg-slate-100">
                        <CarArtwork
                          imageUrl={car.imageUrl}
                          make={car.make}
                          model={car.model}
                          year={car.year}
                          bodyStyle={car.bodyStyle}
                          paintHex={car.paintHex}
                          fuelType={car.fuelType}
                        />
                      </div>
                      <h3 className="mt-3 text-base font-extrabold text-[#0F172A] group-hover:text-[#2563EB]">
                        {car.year} {car.make} {car.model}
                      </h3>
                      <p className="text-xs font-medium text-slate-500">
                        {car.trim}
                      </p>
                    </Link>

                    <div className="mt-2.5 flex items-center justify-between">
                      <DealBadge rating={car.dealRating} />
                      <Link
                        href={`/cars/${car.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
                      >
                        View <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-sm">
              {/* Listing Price */}
              <tr>
                <td className="bg-slate-50/80 px-5 py-3.5 text-xs font-bold text-slate-600">
                  Listing Price
                </td>
                {comparedCars.map((car) => {
                  const isBest = bestPrice !== null && car.price === bestPrice;
                  return (
                    <td
                      key={car.id}
                      className={`border-l border-slate-200 px-5 py-3.5 ${
                        isBest ? "bg-[#ECFDF5]/50" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-extrabold text-[#0F172A]">
                          {formatCurrency(car.price)}
                        </span>
                        {isBest && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981] px-2 py-0.5 text-[10px] font-bold text-white">
                            <Award className="h-3 w-3" />
                            Best Price
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        est. ${formatNumber(car.monthlyEst)}/mo
                      </p>
                    </td>
                  );
                })}
              </tr>

              {/* ConnectLn Market Savings */}
              <tr>
                <td className="bg-slate-50/80 px-5 py-3.5 text-xs font-bold text-slate-600">
                  Market Savings vs Avg
                </td>
                {comparedCars.map((car) => {
                  const isBest =
                    biggestSavings !== null && car.savings === biggestSavings;
                  return (
                    <td
                      key={car.id}
                      className={`border-l border-slate-200 px-5 py-3.5 ${
                        isBest ? "bg-[#ECFDF5]/50" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-[#047857]">
                          {car.savings >= 0
                            ? `${formatCurrency(car.savings)} below`
                            : `${formatCurrency(Math.abs(car.savings))} above`}
                        </span>
                        {isBest && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981] px-2 py-0.5 text-[10px] font-bold text-white">
                            <Award className="h-3 w-3" />
                            Top Savings
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        ConnectLn Market Value: {formatCurrency(car.marketAvg)} ({car.savingsPct}%)
                      </p>
                    </td>
                  );
                })}
              </tr>

              {/* Mileage */}
              <tr>
                <td className="bg-slate-50/80 px-5 py-3.5 text-xs font-bold text-slate-600">
                  Mileage
                </td>
                {comparedCars.map((car) => {
                  const isBest =
                    lowestMileage !== null && car.mileage === lowestMileage;
                  return (
                    <td
                      key={car.id}
                      className={`border-l border-slate-200 px-5 py-3.5 ${
                        isBest ? "bg-[#ECFDF5]/50" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0F172A]">
                          {formatNumber(car.mileage)} mi
                        </span>
                        {isBest && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981] px-2 py-0.5 text-[10px] font-bold text-white">
                            Lowest Miles
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Specs Rows */}
              {[
                { label: "Body Style", render: (c: Vehicle) => c.bodyStyle },
                { label: "Drivetrain", render: (c: Vehicle) => c.drivetrain },
                { label: "Fuel Type", render: (c: Vehicle) => c.fuelType },
                { label: "Efficiency / Range", render: (c: Vehicle) => c.mpgOrRange },
                { label: "Engine / Powertrain", render: (c: Vehicle) => c.engine },
                { label: "Transmission", render: (c: Vehicle) => c.transmission },
                { label: "Location", render: (c: Vehicle) => c.location },
                {
                  label: "History",
                  render: (c: Vehicle) =>
                    `${c.history.oneOwner ? "1-Owner · " : ""}${
                      c.history.cleanTitle ? "Clean Title" : "Check Title"
                    } · ${c.history.accidents} Accidents`,
                },
              ].map((row) => (
                <tr key={row.label}>
                  <td className="bg-slate-50/80 px-5 py-3 text-xs font-bold text-slate-600">
                    {row.label}
                  </td>
                  {comparedCars.map((car) => (
                    <td
                      key={car.id}
                      className="border-l border-slate-200 px-5 py-3 text-xs font-semibold text-slate-700"
                    >
                      {row.render(car)}
                    </td>
                  ))}
                </tr>
              ))}

              {/* Key Highlights */}
              <tr>
                <td className="bg-slate-50/80 px-5 py-4 text-xs font-bold text-slate-600 align-top">
                  Key Features
                </td>
                {comparedCars.map((car) => (
                  <td
                    key={car.id}
                    className="border-l border-slate-200 px-5 py-4 align-top"
                  >
                    <ul className="space-y-1.5">
                      {car.features.slice(0, 4).map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-1.5 text-xs text-slate-600"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981] mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
