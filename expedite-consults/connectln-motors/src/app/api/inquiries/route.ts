import { NextRequest, NextResponse } from "next/server";
import { addInquiry, getCarById, getInquiries } from "@/lib/storage";

export async function GET() {
  try {
    const inquiries = await getInquiries();
    return NextResponse.json({ inquiries });
  } catch (error) {
    console.error("GET /api/inquiries failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch inquiries." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const carId = String(body.carId ?? "").trim();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const message = String(body.message ?? "").trim();
    const preferredContactRaw = String(body.preferredContact ?? "Email");
    const preferredContact =
      preferredContactRaw === "Phone" || preferredContactRaw === "Text"
        ? preferredContactRaw
        : "Email";

    if (!carId || !name || !email || !message) {
      return NextResponse.json(
        { error: "Name, email, vehicle ID, and message are required." },
        { status: 400 }
      );
    }

    const car = await getCarById(carId);
    const carTitle = car
      ? `${car.year} ${car.make} ${car.model} ${car.trim}`
      : String(body.carTitle ?? "Vehicle Inquiry");

    const inquiry = await addInquiry({
      carId,
      carTitle,
      name,
      email,
      phone: phone || "Not provided",
      message,
      preferredContact,
    });

    return NextResponse.json({ inquiry }, { status: 201 });
  } catch (error) {
    console.error("POST /api/inquiries failed:", error);
    return NextResponse.json(
      { error: "Failed to send inquiry." },
      { status: 500 }
    );
  }
}
