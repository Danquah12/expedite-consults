import React, { Suspense } from "react";
import { readStore } from "@/lib/storage";
import { VenuesFilterClient } from "@/components/VenuesFilterClient";

export const dynamic = "force-dynamic";

export default async function VenuesPage() {
  const store = await readStore();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#F5A623]">
          UNITED STATES BALLROOM DIRECTORY
        </span>
        <h1 className="mt-2 font-serif-luxury text-4xl font-bold text-white sm:text-5xl">
          US Ballrooms by ZIP Code
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Enter any 5-digit US ZIP code to rank verified grand ballrooms by distance, then open the live Redlock calendar to lock your date.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-[#1E2A4A] bg-[#10172C] p-10 text-center text-sm text-slate-400">
            Loading verified US ballrooms...
          </div>
        }
      >
        <VenuesFilterClient venues={store.venues} />
      </Suspense>
    </div>
  );
}
