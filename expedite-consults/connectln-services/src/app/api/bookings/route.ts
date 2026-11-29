import { NextRequest, NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/storage";
import { BookingRecord, CityCode, isValidCityCode, PaymentMode } from "@/lib/types";

const FALLBACK_PROS: Record<CityCode, { name: string; phone: string }> = {
  NYC: { name: "Marcus Vance", phone: "+1 (212) 555-0182" },
  ATX: { name: "Carlos Alvarez", phone: "+1 (512) 555-0175" },
  SFO: { name: "Devon Brooks", phone: "+1 (415) 555-0191" },
  LDN: { name: "Sophie Clarke", phone: "+44 20 7946 0419" },
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city")?.toUpperCase();
  const status = searchParams.get("status");
  const category = searchParams.get("category");

  const store = readStore();
  let bookings = [...store.bookings];

  if (isValidCityCode(city)) {
    bookings = bookings.filter((b) => b.city === city);
  }
  if (status && status !== "All") {
    bookings = bookings.filter((b) => b.status === status);
  }
  if (category && category !== "All") {
    bookings = bookings.filter((b) => b.category === category);
  }

  bookings.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({
    bookings,
    walletCredits: store.walletCredits,
    stats: {
      total: store.bookings.length,
      active: store.bookings.filter(
        (b) => b.status === "Confirmed" || b.status === "Partner Assigned" || b.status === "In Progress" || b.status === "Delayed"
      ).length,
      completed: store.bookings.filter((b) => b.status === "Completed").length,
      delayed: store.bookings.filter((b) => b.isLate || b.status === "Delayed").length,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      serviceId?: string;
      city?: CityCode;
      customerName?: string;
      customerPhone?: string;
      address?: string;
      date?: string;
      timeSlot?: string;
      paymentMode?: PaymentMode;
      connectlnPlus?: boolean;
      notes?: string;
    };

    if (!body.serviceId || !body.customerName?.trim() || !body.address?.trim() || !body.date || !body.timeSlot) {
      return NextResponse.json(
        { error: "Please provide service, customer name, address, date, and time slot." },
        { status: 400 }
      );
    }

    const store = readStore();
    const service = store.services.find((s) => s.id === body.serviceId);
    if (!service) {
      return NextResponse.json({ error: "Selected service not found." }, { status: 404 });
    }

    const city: CityCode = isValidCityCode(body.city) ? body.city : "NYC";
    const baseAmount = service.cityPricing[city];
    const connectlnPlus = Boolean(body.connectlnPlus);
    // ConnectLn Plus gives instant $25 member discount on bookings >= $99 + zero inspection fee
    const discount = connectlnPlus && baseAmount >= 99 ? 25 : 0;
    const finalAmount = Math.max(39, baseAmount - discount);

    const matchedPro = store.partners.find(
      (p) => p.city === city && p.category === service.category && (p.status === "Active Pro" || p.status === "Verified")
    );
    const fallbackPro = FALLBACK_PROS[city];

    const now = new Date().toISOString();
    const randomDigits = Math.floor(10000 + Math.random() * 89999);

    const newBooking: BookingRecord = {
      id: `bk-${Date.now()}`,
      bookingCode: `CLN-${randomDigits}`,
      serviceId: service.id,
      serviceTitle: service.title,
      category: service.category,
      city,
      customerName: body.customerName.trim(),
      customerPhone: body.customerPhone?.trim() || "+1 (212) 555-0148",
      address: body.address.trim(),
      date: body.date,
      timeSlot: body.timeSlot,
      paymentMode: body.paymentMode || "Apple Pay",
      amount: finalAmount,
      connectlnPlus,
      status: "Confirmed",
      proName: matchedPro ? matchedPro.fullName : fallbackPro.name,
      proPhone: matchedPro ? matchedPro.phone : fallbackPro.phone,
      proRating: matchedPro && matchedPro.rating > 0 ? matchedPro.rating : 4.92,
      isLate: false,
      arrivalCreditClaimed: false,
      creditAmountUsd: 0,
      notes: body.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    store.bookings.unshift(newBooking);
    writeStore(store);

    return NextResponse.json({ booking: newBooking }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid booking request payload." }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      id?: string;
      action?: "reschedule" | "cancel" | "claimCredit" | "accept" | "start" | "complete" | "markLate";
      date?: string;
      timeSlot?: string;
    };

    if (!body.id || !body.action) {
      return NextResponse.json({ error: "Booking id and action are required." }, { status: 400 });
    }

    const store = readStore();
    const idx = store.bookings.findIndex((b) => b.id === body.id);
    if (idx === -1) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const booking = store.bookings[idx];
    const now = new Date().toISOString();

    switch (body.action) {
      case "reschedule": {
        if (!body.date || !body.timeSlot) {
          return NextResponse.json({ error: "New date and time slot required." }, { status: 400 });
        }
        booking.date = body.date;
        booking.timeSlot = body.timeSlot;
        booking.status = "Confirmed";
        booking.isLate = false;
        booking.updatedAt = now;
        break;
      }
      case "cancel": {
        booking.status = "Cancelled";
        booking.updatedAt = now;
        break;
      }
      case "claimCredit": {
        if (booking.arrivalCreditClaimed) {
          return NextResponse.json({ error: "$25 On-Time Arrival Credit already claimed for this booking." }, { status: 400 });
        }
        booking.arrivalCreditClaimed = true;
        booking.creditAmountUsd = 25;
        booking.isLate = true;
        booking.updatedAt = now;
        store.walletCredits += 25;
        break;
      }
      case "accept": {
        booking.status = "Partner Assigned";
        booking.updatedAt = now;
        break;
      }
      case "start": {
        booking.status = "In Progress";
        booking.updatedAt = now;
        break;
      }
      case "complete": {
        booking.status = "Completed";
        booking.isLate = false;
        booking.updatedAt = now;
        const pro = store.partners.find((p) => p.fullName === booking.proName);
        if (pro) {
          pro.completedJobs += 1;
        }
        break;
      }
      case "markLate": {
        booking.isLate = true;
        booking.status = "Delayed";
        booking.updatedAt = now;
        break;
      }
    }

    store.bookings[idx] = booking;
    writeStore(store);

    return NextResponse.json({
      booking,
      walletCredits: store.walletCredits,
    });
  } catch {
    return NextResponse.json({ error: "Invalid booking update payload." }, { status: 400 });
  }
}
