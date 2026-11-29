import React from "react";
import { readStore } from "@/lib/storage";
import { VendorsClient } from "@/components/VendorsClient";

export const dynamic = "force-dynamic";

export default async function VendorsPage() {
  const store = await readStore();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#F5A623]">
          CURATED ARTISANS
        </span>
        <h1 className="mt-2 font-serif-luxury text-4xl font-bold text-white sm:text-5xl">
          Elite Wedding Vendors
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Hand-vetted 35mm &amp; 4K cinematographers, architectural floral ateliers, Michelin-caliber caterers, bridal stylists, and live ensembles across the USA &amp; Europe.
        </p>
      </div>

      <VendorsClient vendors={store.vendors} />
    </div>
  );
}
