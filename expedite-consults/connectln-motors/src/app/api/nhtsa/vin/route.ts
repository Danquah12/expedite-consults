import { NextRequest, NextResponse } from "next/server";
import {
  NhtsaRecallsResult,
  fetchNhtsaRecalls,
  fetchNhtsaVinDecode,
  normalizeAndValidateVin,
} from "@/lib/nhtsa";

export async function GET(request: NextRequest) {
  const rawVin = request.nextUrl.searchParams.get("vin") ?? "";
  const validation = normalizeAndValidateVin(rawVin);

  if (!validation.valid) {
    return NextResponse.json(
      { ok: false, error: validation.error },
      { status: 400 }
    );
  }

  try {
    const decoded = await fetchNhtsaVinDecode(validation.vin);

    let recalls: NhtsaRecallsResult = { count: 0, items: [] };
    if (decoded.Make && decoded.Model && decoded.ModelYear) {
      try {
        recalls = await fetchNhtsaRecalls(
          decoded.Make,
          decoded.Model,
          decoded.ModelYear
        );
      } catch (recallErr) {
        console.warn("NHTSA recalls lookup during VIN decode failed:", recallErr);
      }
    }

    return NextResponse.json({
      ok: true,
      source: "NHTSA_LIVE",
      vin: validation.vin,
      decoded,
      recalls: {
        count: recalls.count,
        items: recalls.items,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to decode VIN from US DOT NHTSA.";
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    return NextResponse.json(
      {
        ok: false,
        error: isTimeout
          ? "NHTSA VIN decoder timed out. Please try again."
          : message,
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
