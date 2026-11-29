import { NextRequest, NextResponse } from "next/server";
import { addCarListing } from "@/lib/storage";
import { BodyStyle, Drivetrain, FuelType } from "@/lib/types";

const VALID_BODY_STYLES: BodyStyle[] = [
  "SUV",
  "Sedan",
  "Truck",
  "Coupe",
  "Crossover",
  "Sports Car",
];
const VALID_DRIVETRAINS: Drivetrain[] = ["AWD", "4WD", "RWD", "FWD"];
const VALID_FUELS: FuelType[] = ["Electric", "Gasoline", "Hybrid", "Diesel"];

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    const year = Number(body.year);
    const make = String(body.make ?? "").trim();
    const model = String(body.model ?? "").trim();
    const trim = String(body.trim ?? "Standard").trim();
    const price = Number(body.price);
    const marketAvg = Number(body.marketAvg || Math.round(price * 1.08));
    const mileage = Number(body.mileage);
    const location = String(body.location ?? "Chicago, IL").trim();
    const bodyStyle = String(body.bodyStyle ?? "SUV") as BodyStyle;
    const drivetrain = String(body.drivetrain ?? "AWD") as Drivetrain;
    const fuelType = String(body.fuelType ?? "Gasoline") as FuelType;

    if (!make || !model || !Number.isFinite(year) || year < 1995 || year > 2027) {
      return NextResponse.json(
        { error: "Please provide valid vehicle year, make, and model." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(price) || price < 1500 || price > 500000) {
      return NextResponse.json(
        { error: "Please enter a valid asking price between $1,500 and $500,000." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(mileage) || mileage < 0 || mileage > 400000) {
      return NextResponse.json(
        { error: "Please enter valid mileage." },
        { status: 400 }
      );
    }

    const car = await addCarListing({
      year,
      make,
      model,
      trim,
      price: Math.round(price),
      marketAvg: Math.round(marketAvg),
      mileage: Math.round(mileage),
      location,
      bodyStyle: VALID_BODY_STYLES.includes(bodyStyle) ? bodyStyle : "SUV",
      drivetrain: VALID_DRIVETRAINS.includes(drivetrain) ? drivetrain : "AWD",
      fuelType: VALID_FUELS.includes(fuelType) ? fuelType : "Gasoline",
      exteriorColor: String(body.exteriorColor ?? "Metallic Slate").trim(),
      paintHex: String(body.paintHex ?? "#2563EB").trim(),
      dealerName: String(body.sellerName ?? "Private Seller · ConnectLn Verified").trim(),
      features: Array.isArray(body.features)
        ? body.features.map((f) => String(f)).slice(0, 8)
        : undefined,
    });

    return NextResponse.json({ car }, { status: 201 });
  } catch (error) {
    console.error("POST /api/listings failed:", error);
    return NextResponse.json(
      { error: "Failed to publish listing." },
      { status: 500 }
    );
  }
}
