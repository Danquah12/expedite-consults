import { Suspense } from "react";
import { queryTorrents } from "@/lib/storage";
import { SearchClient } from "@/components/SearchClient";

export const dynamic = "force-dynamic";

export default async function SearchPage() {
  const initialTorrents = await queryTorrents({ sort: "seeders" });

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="h-28 animate-pulse rounded-2xl border border-[#1E2634] bg-[#11161F]" />
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-xl border border-[#1E2634] bg-[#11161F]"
              />
            ))}
          </div>
        </div>
      }
    >
      <SearchClient initialTorrents={initialTorrents} />
    </Suspense>
  );
}
