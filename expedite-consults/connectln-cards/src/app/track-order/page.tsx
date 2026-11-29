import React, { Suspense } from "react";
import { TrackOrderClient } from "@/components/TrackOrderClient";

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[#5A6475]">
          Loading order tracker...
        </div>
      }
    >
      <TrackOrderClient />
    </Suspense>
  );
}
