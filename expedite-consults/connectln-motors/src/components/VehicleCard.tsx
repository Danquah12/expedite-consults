"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Gauge,
  Heart,
  MapPin,
  Scale,
} from "lucide-react";
import { Vehicle, formatCurrency, formatNumber } from "@/lib/types";
import { CarArtwork } from "./CarArtwork";
import { DealBadge } from "./DealBadge";
import { useMarketplace } from "./MarketplaceProvider";

interface VehicleCardProps {
  car: Vehicle;
}

export function VehicleCard({ car }: VehicleCardProps) {
  const { savedIds, compareIds, toggleSaved, toggleCompare } = useMarketplace();
  const isSaved = savedIds.includes(car.id);
  const isCompared = compareIds.includes(car.id);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg">
      {/* Image / Studio Illustration Header */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
        <Link href={`/cars/${car.id}`} className="block h-full w-full">
          <CarArtwork
            imageUrl={car.imageUrl}
            make={car.make}
            model={car.model}
            year={car.year}
            bodyStyle={car.bodyStyle}
            paintHex={car.paintHex}
            fuelType={car.fuelType}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Top-left Deal Badge */}
        <div className="absolute left-3 top-3">
          <DealBadge rating={car.dealRating} />
        </div>

        {/* Top-right Save Heart */}
        <button
          type="button"
          onClick={() => toggleSaved(car.id)}
          aria-label={isSaved ? "Remove from saved" : "Save vehicle"}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-sm backdrop-blur transition-colors hover:bg-white hover:text-rose-500"
        >
          <Heart
            className={`h-4 w-4 ${isSaved ? "fill-rose-500 text-rose-500" : ""}`}
          />
        </button>

        {/* Bottom-right Photo Count Tag */}
        <div className="absolute bottom-2.5 right-3 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
          1/{car.photoCount || 1}
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-medium">
            {car.condition} · <span className="font-semibold text-slate-700">{car.drivetrain}</span>
          </span>
          {car.savings > 0 && (
            <span className="font-bold text-[#047857]">
              {formatCurrency(car.savings)} below market
            </span>
          )}
        </div>

        <Link href={`/cars/${car.id}`} className="mt-1.5 block">
          <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
            {car.year} {car.make} {car.model}
          </h3>
          <p className="truncate text-xs sm:text-sm font-medium text-slate-500">
            {car.trim}
          </p>
        </Link>

        {/* Price Row */}
        <div className="mt-3.5 flex flex-wrap items-baseline gap-2.5">
          <span className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
            {formatCurrency(car.price)}
          </span>
          <span className="text-xs font-medium text-slate-500">
            est. ${formatNumber(car.monthlyEst)}/mo
          </span>
          {car.msrpNew && (
            <span className="text-[11px] font-medium text-slate-400">
              · OEM MSRP {formatCurrency(car.msrpNew)}
            </span>
          )}
        </div>

        {/* Mileage & Location */}
        <div className="mt-2.5 flex items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-medium">
            <Gauge className="h-3.5 w-3.5 text-slate-400" />
            {formatNumber(car.mileage)} mi
          </span>
          <span className="inline-flex items-center gap-1 font-medium truncate">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            {car.location}
          </span>
        </div>

        {/* Footer Actions */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
          <button
            type="button"
            onClick={() => toggleCompare(car.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
              isCompared
                ? "bg-blue-50 text-[#2563EB] border border-blue-200"
                : "text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] border border-transparent"
            }`}
          >
            {isCompared ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Compared
              </>
            ) : (
              <>
                <Scale className="h-3.5 w-3.5" />
                Compare
              </>
            )}
          </button>

          <Link
            href={`/cars/${car.id}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:text-blue-700"
          >
            Details
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
