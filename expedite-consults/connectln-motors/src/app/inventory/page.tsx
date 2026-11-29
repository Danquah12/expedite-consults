import React, { Suspense } from "react";
import { getCars } from "@/lib/storage";
import { InventoryClient } from "@/components/InventoryClient";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const initialCars = await getCars({ sort: "savings_desc" });

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl bg-slate-200/70"
              />
            ))}
          </div>
        </div>
      }
    >
      <InventoryClient initialCars={initialCars} />
    </Suspense>
  );
}
