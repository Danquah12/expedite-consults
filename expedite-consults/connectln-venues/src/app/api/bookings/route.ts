import { NextRequest, NextResponse } from "next/server";
import { readStore } from "@/lib/storage";

export async function GET(req: NextRequest) {
  try {
    const store = await readStore();
    const { searchParams } = new URL(req.url);
    const venueId = searchParams.get("venueId");
    const email = searchParams.get("email")?.toLowerCase();

    const bookings = store.bookings.filter((b) => {
      if (venueId && b.venueId !== venueId) return false;
      if (email && b.email.toLowerCase() !== email) return false;
      return true;
    });

    return NextResponse.json({ bookings });
  } catch {
    return NextResponse.json({ error: "Failed to load bookings" }, { status: 500 });
  }
}
