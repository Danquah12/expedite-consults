import { NextRequest, NextResponse } from "next/server";
import { readStore } from "@/lib/storage";
import { CityCode, isValidCityCode, SERVICE_CATEGORIES } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category")?.trim() || "";
  const query = searchParams.get("q")?.trim().toLowerCase() || "";
  const cityParam = searchParams.get("city")?.toUpperCase();
  const city: CityCode = isValidCityCode(cityParam) ? cityParam : "NYC";
  const mostBookedOnly = searchParams.get("mostBooked") === "true";
  const sort = searchParams.get("sort") || "popular";

  const store = readStore();
  let list = [...store.services];

  const categoryCounts: Record<string, number> = {};
  for (const cat of SERVICE_CATEGORIES) {
    categoryCounts[cat] = store.services.filter((s) => s.category === cat).length;
  }

  if (category && category !== "All") {
    list = list.filter((s) => s.category.toLowerCase() === category.toLowerCase());
  }

  if (mostBookedOnly) {
    list = list.filter((s) => s.mostBooked);
  }

  if (query) {
    list = list.filter(
      (s) =>
        s.title.toLowerCase().includes(query) ||
        s.category.toLowerCase().includes(query) ||
        s.description.toLowerCase().includes(query) ||
        s.highlights.some((h) => h.toLowerCase().includes(query))
    );
  }

  if (sort === "price_asc") {
    list.sort((a, b) => a.cityPricing[city] - b.cityPricing[city]);
  } else if (sort === "price_desc") {
    list.sort((a, b) => b.cityPricing[city] - a.cityPricing[city]);
  } else if (sort === "rating") {
    list.sort((a, b) => b.rating - a.rating);
  } else {
    list.sort((a, b) => {
      if (a.mostBooked !== b.mostBooked) return a.mostBooked ? -1 : 1;
      return b.reviewCount - a.reviewCount;
    });
  }

  return NextResponse.json({
    city,
    services: list,
    categoryCounts,
    totalCount: store.services.length,
  });
}
