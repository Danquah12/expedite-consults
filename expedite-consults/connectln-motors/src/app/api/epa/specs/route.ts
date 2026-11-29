import { NextRequest, NextResponse } from "next/server";

interface MenuItem {
  text?: string;
  value?: string;
}

function normalizeMenuItems(raw: unknown): MenuItem[] {
  if (!raw || typeof raw !== "object") return [];
  const item = (raw as { menuItem?: MenuItem | MenuItem[] }).menuItem;
  if (!item) return [];
  return Array.isArray(item) ? item : [item];
}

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
    const modelsRes = await fetch(
      `https://www.fueleconomy.gov/ws/rest/vehicle/menu/model?year=${encodeURIComponent(
        year
      )}&make=${encodeURIComponent(make)}`,
      {
        headers: { Accept: "application/json", "User-Agent": "ConnectLnMotors/1.0" },
        signal: AbortSignal.timeout(6000),
      }
    );

    if (!modelsRes.ok) {
      return NextResponse.json(
        { error: `EPA model lookup HTTP ${modelsRes.status}` },
        { status: 502 }
      );
    }

    const modelsJson = (await modelsRes.json()) as unknown;
    const modelItems = normalizeMenuItems(modelsJson);
    const modelLower = model.toLowerCase();

    const matchedModel =
      modelItems.find((m) => (m.value || "").toLowerCase() === modelLower) ||
      modelItems.find((m) =>
        (m.value || "").toLowerCase().includes(modelLower)
      ) ||
      modelItems.find((m) =>
        modelLower
          .split(/[\s-]+/)
          .some((tok) => tok.length >= 2 && (m.value || "").toLowerCase().includes(tok))
      ) ||
      modelItems[0];

    const epaModelName = matchedModel?.value || model;

    const optionsRes = await fetch(
      `https://www.fueleconomy.gov/ws/rest/vehicle/menu/options?year=${encodeURIComponent(
        year
      )}&make=${encodeURIComponent(make)}&model=${encodeURIComponent(epaModelName)}`,
      {
        headers: { Accept: "application/json", "User-Agent": "ConnectLnMotors/1.0" },
        signal: AbortSignal.timeout(6000),
      }
    );

    if (!optionsRes.ok) {
      return NextResponse.json(
        { source: "US EPA FuelEconomy.gov LIVE", epaModel: epaModelName, unavailable: true },
        { status: 200 }
      );
    }

    const optionsJson = (await optionsRes.json()) as unknown;
    const optionItems = normalizeMenuItems(optionsJson);
    const vehicleId = optionItems[0]?.value;

    if (!vehicleId) {
      return NextResponse.json({
        source: "US EPA FuelEconomy.gov LIVE",
        epaModel: epaModelName,
        unavailable: true,
      });
    }

    const detailRes = await fetch(
      `https://www.fueleconomy.gov/ws/rest/vehicle/${encodeURIComponent(vehicleId)}`,
      {
        headers: { Accept: "application/json", "User-Agent": "ConnectLnMotors/1.0" },
        signal: AbortSignal.timeout(6000),
      }
    );

    if (!detailRes.ok) {
      return NextResponse.json({
        source: "US EPA FuelEconomy.gov LIVE",
        epaModel: epaModelName,
        unavailable: true,
      });
    }

    const d = (await detailRes.json()) as {
      city08?: string | number;
      highway08?: string | number;
      comb08?: string | number;
      range?: string | number;
      rangeA?: string | number;
      fuelCost08?: string | number;
      fuelType1?: string;
      cylinders?: string | number;
      displ?: string | number;
      trany?: string;
      drive?: string;
      model?: string;
    };

    const rawRange = Number(d.range || d.rangeA || 0);

    return NextResponse.json({
      source: "US EPA FuelEconomy.gov LIVE",
      vehicleId,
      epaModel: d.model || epaModelName,
      cityMpg: Number(d.city08 || 0) || null,
      highwayMpg: Number(d.highway08 || 0) || null,
      combinedMpg: Number(d.comb08 || 0) || null,
      rangeMiles: Number.isFinite(rawRange) && rawRange > 0 ? rawRange : null,
      annualFuelCostUsd: Number(d.fuelCost08 || 0) || null,
      fuelType: d.fuelType1 || null,
      engineCylinders: Number(d.cylinders || 0) || null,
      displacementL: Number(d.displ || 0) || null,
      transmission: d.trany || null,
      drive: d.drive || null,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to query EPA specs.",
      },
      { status: 500 }
    );
  }
}
