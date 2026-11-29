import { NextRequest, NextResponse } from "next/server";
import { readStore } from "@/lib/storage";
import { haversineMiles, normalizeZipInput } from "@/lib/zip-geo";
import { lookupZipLive, searchOsmVenuesNearZip } from "@/lib/live-venues";
import type { LiveOsmVenue, VenueWithDistance, ZipLookupResult } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const store = await readStore();
    const { searchParams } = new URL(req.url);
    const zipRaw = searchParams.get("zip")?.trim() || "";
    const radiusParam = Number(searchParams.get("radius") || "0");
    const region = searchParams.get("region")?.trim().toLowerCase();
    const state = searchParams.get("state")?.trim().toLowerCase();
    const city = searchParams.get("city")?.trim().toLowerCase();
    const type = searchParams.get("type")?.trim().toLowerCase();
    const guestsParam = Number(searchParams.get("guests") || "0");
    const q = searchParams.get("q")?.trim().toLowerCase();
    const resortOnly = searchParams.get("resort") === "true";

    const cleanZip = normalizeZipInput(zipRaw);
    const zipInfo: ZipLookupResult | null =
      cleanZip.length >= 3 ? await lookupZipLive(cleanZip) : null;

    let baseList: VenueWithDistance[] = store.venues.filter((venue) => {
      if (resortOnly && !venue.isResort) return false;
      if (region && region !== "all" && venue.region.toLowerCase() !== region) return false;
      if (state && state !== "all" && venue.state.toLowerCase() !== state) return false;
      if (city && city !== "all" && !venue.city.toLowerCase().includes(city)) return false;
      if (type && type !== "all" && !venue.category.toLowerCase().includes(type)) return false;
      if (guestsParam > 0 && venue.maxGuests < guestsParam) return false;
      if (q) {
        const haystack =
          `${venue.name} ${venue.city} ${venue.state} ${venue.zipCode} ${venue.region} ${venue.category} ${venue.tagline}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    let nearestFallback = false;

    if (zipInfo) {
      baseList = baseList
        .map((v) => ({
          ...v,
          distanceMiles: haversineMiles(zipInfo.lat, zipInfo.lng, v.lat, v.lng),
        }))
        .sort((a, b) => (a.distanceMiles ?? 0) - (b.distanceMiles ?? 0));

      if (radiusParam > 0) {
        const within = baseList.filter((v) => (v.distanceMiles ?? 0) <= radiusParam);
        if (within.length > 0) {
          baseList = within;
        } else if (baseList.length > 0) {
          nearestFallback = true;
        }
      }
    }

    let liveVenues: LiveOsmVenue[] = [];
    if (cleanZip.length === 5 && zipInfo) {
      liveVenues = await searchOsmVenuesNearZip({
        zip: zipInfo.zip,
        city: zipInfo.city,
        stateAbbr: zipInfo.stateAbbr,
        state: zipInfo.state,
        lat: zipInfo.lat,
        lng: zipInfo.lng,
      });
    }

    return NextResponse.json({
      venues: baseList,
      liveVenues,
      packages: store.packages,
      total: baseList.length,
      resolvedZip: zipInfo,
      zipInfo,
      zipSource: zipInfo?.source ?? null,
      nearestFallback,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load US ballrooms" }, { status: 500 });
  }
}
