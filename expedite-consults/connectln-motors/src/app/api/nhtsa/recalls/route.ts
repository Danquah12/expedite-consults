import { NextRequest, NextResponse } from "next/server";
import { fetchNhtsaRecalls } from "@/lib/nhtsa";

export async function GET(request: NextRequest) {
  const make = (request.nextUrl.searchParams.get("make") ?? "").trim();
  const model = (request.nextUrl.searchParams.get("model") ?? "").trim();
  const year = (request.nextUrl.searchParams.get("year") ?? "").trim();

  if (!make || !model || !year) {
    return NextResponse.json(
      {
        ok: false,
        error: "Query parameters make, model, and year are all required.",
      },
      { status: 400 }
    );
  }

  if (!/^\d{4}$/.test(year)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Parameter year must be a valid 4-digit model year.",
      },
      { status: 400 }
    );
  }

  try {
    const result = await fetchNhtsaRecalls(make, model, year);
    return NextResponse.json({
      ok: true,
      source: "NHTSA_LIVE",
      make,
      model,
      year,
      count: result.count,
      recalls: result.items,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch safety recalls from US DOT NHTSA.";
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    return NextResponse.json(
      {
        ok: false,
        error: isTimeout
          ? "NHTSA recalls request timed out. Please try again."
          : message,
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
