import React from "react";
import { readStore } from "@/lib/storage";
import { OffersClient } from "@/components/OffersClient";

export const dynamic = "force-dynamic";

export default async function OffersPage() {
  const store = await readStore();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#F5A623]">
          EXCLUSIVE PRIVILEGES
        </span>
        <h1 className="mt-2 font-serif-luxury text-4xl font-bold text-white sm:text-5xl">
          Seasonal Wedding Offers
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Unlock 5% instant full-pay savings, complimentary penthouse bridal suites, and curated mid-week estate buyout privileges.
        </p>
      </div>

      <OffersClient offers={store.offers} />
    </div>
  );
}
