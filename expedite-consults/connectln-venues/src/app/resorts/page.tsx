import React from "react";
import Link from "next/link";
import { Palmtree, Sparkles, ArrowRight, BedDouble, Users, MapPin } from "lucide-react";
import { readStore } from "@/lib/storage";
import { formatUSD } from "@/lib/format";
import { VenueArtwork } from "@/components/VenueArtwork";

export const dynamic = "force-dynamic";

export default async function ResortsPage() {
  const store = await readStore();
  const resorts = store.venues.filter((v) => v.isResort);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[#1E2A4A] bg-gradient-to-br from-[#10172C] via-[#131C36] to-[#070B19] p-8 sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#F5A623]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F5A623]">
          <Palmtree className="h-3.5 w-3.5" />
          DESTINATION BUYOUTS
        </span>
        <h1 className="mt-3 font-serif-luxury text-4xl font-bold text-white sm:text-5xl">
          Luxury Destination Wedding Resorts
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
          Turn your wedding into an unforgettable 3-day estate, vineyard, or lakefront retreat. Every ConnectLn Venues resort includes contiguous room blocks, private ceremony lawns, and VIP airport transfers.
        </p>
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        {resorts.map((resort) => (
          <div
            key={resort.id}
            className="overflow-hidden rounded-3xl border border-[#1E2A4A] bg-[#10172C] transition hover:border-[#F5A623]/60"
          >
            <div className="relative h-64 w-full">
              <VenueArtwork venueId={resort.id} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#10172C] via-transparent to-black/20" />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#070B19]/85 px-3 py-1 text-xs font-semibold text-[#F5A623]">
                <Sparkles className="h-3.5 w-3.5" />
                Full Buyout Available
              </span>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#F5A623]">
                  {resort.category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-300">
                  <MapPin className="h-3.5 w-3.5 text-[#F5A623]" />
                  {resort.city}, {resort.state} {resort.zipCode}
                </span>
              </div>

              <h2 className="mt-2 font-serif-luxury text-2xl font-bold text-white">
                {resort.name}
              </h2>
              <p className="mt-2 text-sm text-slate-300">{resort.description}</p>

              <div className="mt-4 grid grid-cols-3 gap-3 rounded-2xl border border-[#1E2A4A] bg-[#0B1022] p-3.5 text-xs">
                <div>
                  <span className="text-slate-400">Guest Capacity</span>
                  <p className="mt-0.5 flex items-center gap-1 font-bold text-white">
                    <Users className="h-3.5 w-3.5 text-emerald-400" />
                    {resort.maxGuests.toLocaleString("en-US")}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Suite Inventory</span>
                  <p className="mt-0.5 flex items-center gap-1 font-bold text-white">
                    <BedDouble className="h-3.5 w-3.5 text-[#F5A623]" />
                    {resort.totalRooms} Suites
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Room / Night</span>
                  <p className="mt-0.5 font-bold text-[#F5A623]">
                    {formatUSD(resort.roomNightRate)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                    Base Venue Fee
                  </span>
                  <span className="text-lg font-bold text-white">
                    From <span className="text-[#F5A623]">{formatUSD(resort.basePrice)}</span>
                  </span>
                </div>
                <Link
                  href={`/venues/${resort.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-4 py-2.5 text-xs font-bold text-[#070B19] transition hover:brightness-110"
                >
                  Check Resort Dates
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
