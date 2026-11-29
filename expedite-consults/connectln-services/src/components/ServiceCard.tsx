"use client";

import React from "react";
import { Star, Clock, Shield, Check } from "lucide-react";
import { CityCode, formatUsd, LocalService } from "@/lib/types";
import { ServiceArtwork } from "./ServiceIcons";
import { useServices } from "./ServicesProvider";

export function ServiceCard({
  service,
  cityOverride,
}: {
  service: LocalService;
  cityOverride?: CityCode;
}) {
  const { city: globalCity, openBookingModal } = useServices();
  const activeCity = cityOverride || globalCity;
  const price = service.cityPricing[activeCity];
  const availability = service.cityAvailability[activeCity];

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-lg hover:border-blue-200 transition-all duration-200">
      <div>
        <div className="flex items-start justify-between gap-3">
          <ServiceArtwork iconKey={service.iconKey} className="w-13 h-13 shrink-0" />
          <div className="flex flex-col items-end gap-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              {service.rating.toFixed(2)}
              <span className="text-amber-600/80 font-medium">
                ({(service.reviewCount / 1000).toFixed(1)}k)
              </span>
            </span>
            {service.warrantyDays > 0 && (
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                <Shield className="w-3 h-3" />
                {service.warrantyDays}-day cover
              </span>
            )}
          </div>
        </div>

        <div className="mt-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
            {service.category}
          </span>
          <h3 className="text-base font-extrabold text-[#0D1838] mt-1 group-hover:text-[#2563EB] transition">
            {service.title}
          </h3>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed line-clamp-2">
            {service.description}
          </p>
        </div>

        <ul className="mt-3.5 space-y-1.5">
          {service.highlights.slice(0, 3).map((item) => (
            <li key={item} className="flex items-center gap-1.5 text-[11.5px] text-slate-600">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-3">
          <span className="inline-flex items-center gap-1 font-medium">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {service.durationMins} mins
          </span>
          <span className="font-semibold text-emerald-700">
            {availability.prosOnline} pros · ~{availability.etaMins}m ETA
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
              Fixed Rate
            </p>
            <p className="text-xl font-extrabold text-[#0D1838]">
              {formatUsd(price)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openBookingModal(service)}
            className="inline-flex items-center justify-center rounded-xl bg-[#2563EB] hover:bg-[#3B28CC] text-white px-4 py-2.5 text-xs font-bold shadow-xs transition cursor-pointer"
          >
            Book Slot
          </button>
        </div>
      </div>
    </div>
  );
}
