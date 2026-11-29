import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const year = (searchParams.get("year") || "2023").trim();
  const make = (searchParams.get("make") || "").trim();
  const model = (searchParams.get("model") || "").trim();

  if (!make || !model) {
    return NextResponse.json(
      { error: "year, make, and model are required." },
      { status: 400 }
    );
  }

  try {
    const listRes = await fetch(
      `https://api.nhtsa.gov/SafetyRatings/modelyear/${encodeURIComponent(
        year
      )}/make/${encodeURIComponent(make)}/model/${encodeURIComponent(model)}`,
      {
        headers: { Accept: "application/json", "User-Agent": "ConnectLnMotors/1.0" },
        signal: AbortSignal.timeout(6000),
      }
    );

    if (!listRes.ok) {
      return NextResponse.json(
        { source: "US NHTSA SafetyRatings LIVE", unavailable: true },
        { status: 200 }
      );
    }

    const listJson = (await listRes.json()) as {
      Results?: Array<{ VehicleId?: number; VehicleDescription?: string }>;
    };
    const first = listJson.Results?.[0];
    if (!first?.VehicleId) {
      return NextResponse.json({
        source: "US NHTSA SafetyRatings LIVE",
        unavailable: true,
        vehicleDescription: `${year} ${make} ${model}`,
      });
    }

    const detailRes = await fetch(
      `https://api.nhtsa.gov/SafetyRatings/VehicleId/${encodeURIComponent(
        String(first.VehicleId)
      )}`,
      {
        headers: { Accept: "application/json", "User-Agent": "ConnectLnMotors/1.0" },
        signal: AbortSignal.timeout(6000),
      }
    );

    if (!detailRes.ok) {
      return NextResponse.json({
        source: "US NHTSA SafetyRatings LIVE",
        vehicleDescription: first.VehicleDescription || `${year} ${make} ${model}`,
        unavailable: true,
      });
    }

    const detailJson = (await detailRes.json()) as {
      Results?: Array<{
        VehicleDescription?: string;
        OverallRating?: string;
        OverallFrontCrashRating?: string;
        OverallSideCrashRating?: string;
        RolloverRating?: string;
        ComplaintsCount?: number;
        RecallsCount?: number;
      }>;
    };

    const r = detailJson.Results?.[0];
    return NextResponse.json({
      source: "US NHTSA SafetyRatings LIVE",
      vehicleId: first.VehicleId,
      vehicleDescription:
        r?.VehicleDescription || first.VehicleDescription || `${year} ${make} ${model}`,
      overallRating: r?.OverallRating || "Not Rated",
      frontCrashRating: r?.OverallFrontCrashRating || "Not Rated",
      sideCrashRating: r?.OverallSideCrashRating || "Not Rated",
      rolloverRating: r?.RolloverRating || "Not Rated",
      complaintsCount: typeof r?.ComplaintsCount === "number" ? r.ComplaintsCount : 0,
      recallsCount: typeof r?.RecallsCount === "number" ? r.RecallsCount : 0,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to query NHTSA safety ratings.",
      },
      { status: 500 }
    );
  }
}
