import React from "react";
import Link from "next/link";
import { MapPin, Users, Star, ArrowRight, ShieldCheck, Navigation } from "lucide-react";
import type { VenueWithDistance } from "@/lib/types";
import { formatUSD, formatRating } from "@/lib/format";
import { VenueArtwork } from "./VenueArtwork";

export function VenueCard({ venue }: { venue: VenueWithDistance }) {
  return (
    <Link
      href={`/venues/${venue.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#1E2A4A] bg-[#10172C] transition duration-300 hover:-translate-y-1 hover:border-[#F5A623]/60 hover:shadow-2xl hover:shadow-[#F5A623]/10"
    >
      <div className="relative h-56 w-full overflow-hidden bg-[#0B1022]">
        <div className="h-full w-full transition duration-500 group-hover:scale-105">
          <VenueArtwork venueId={venue.id} />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10172C] via-transparent to-black/25" />
        <div className="absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#070B19]/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          ZIP {venue.zipCode}
        </div>
        <div className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full border border-[#F5A623]/40 bg-[#070B19]/85 px-2.5 py-1 text-xs font-bold text-[#F5A623] backdrop-blur-md">
          <Star className="h-3.5 w-3.5 fill-[#F5A623] text-[#F5A623]" />
          {formatRating(venue.rating)}
        </div>
        {typeof venue.distanceMiles === "number" && (
          <div className="absolute bottom-3 left-3.5 inline-flex items-center gap-1 rounded-full border border-[#F5A623]/50 bg-[#F5A623] px-2.5 py-0.5 text-[11px] font-bold text-[#070B19] shadow-md">
            <Navigation className="h-3 w-3" />
            {venue.distanceMiles === 0
              ? "Exact ZIP Match"
              : `${venue.distanceMiles.toLocaleString("en-US")} mi away`}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F5A623]">
            {venue.category}
          </span>
          <h3 className="mt-1 font-serif-luxury text-xl font-bold text-white transition group-hover:text-[#F5A623]">
            {venue.name}
          </h3>
          <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#F5A623]" />
              {venue.city}, {venue.state} {venue.zipCode}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-emerald-400" />
              {venue.maxGuests.toLocaleString("en-US")} Guests
            </span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#1E2A4A] pt-4">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-400">
              Starting Ballroom Fee
            </span>
            <span className="text-base font-bold text-white">
              From <span className="text-[#F5A623]">{formatUSD(venue.basePrice)}</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-xl border border-[#1E2A4A] bg-[#131C36] px-3 py-2 text-xs font-semibold text-white transition group-hover:border-[#F5A623] group-hover:bg-[#F5A623] group-hover:text-[#070B19]">
            Lock Date
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
