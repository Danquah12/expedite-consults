import { NextRequest, NextResponse } from "next/server";
import { getCars } from "@/lib/storage";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const maxPriceRaw = sp.get("maxPrice");
    const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : undefined;

    const cars = await getCars({
      q: sp.get("q") ?? undefined,
      make: sp.get("make") ?? undefined,
      bodyStyle: sp.get("bodyStyle") ?? undefined,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
      dealRating: sp.get("dealRating") ?? undefined,
      fuelType: sp.get("fuelType") ?? undefined,
      drivetrain: sp.get("drivetrain") ?? undefined,
      sort: sp.get("sort") ?? undefined,
    });

    return NextResponse.json({ cars, total: cars.length });
  } catch (error) {
    console.error("GET /api/cars failed:", error);
    return NextResponse.json(
      { error: "Failed to load vehicle inventory." },
      { status: 500 }
    );
  }
}
