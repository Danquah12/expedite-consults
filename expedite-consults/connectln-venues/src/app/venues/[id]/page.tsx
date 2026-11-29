import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { readStore } from "@/lib/storage";
import { VenueBookingClient } from "@/components/VenueBookingClient";

export const dynamic = "force-dynamic";

export default async function VenueDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ package?: string }>;
}) {
  const { id } = await params;
  const resolvedSearch = await searchParams;
  const store = await readStore();
  const venue = store.venues.find((v) => v.id === id);

  if (!venue) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#070B19] pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <Link
          href="/venues"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition hover:text-[#F5A623]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Verified Venues
        </Link>
      </div>

      <VenueBookingClient
        venue={venue}
        packages={store.packages}
        initialPackageId={resolvedSearch.package}
      />
    </div>
  );
}
