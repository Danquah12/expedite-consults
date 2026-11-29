import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { withStoreLock } from "@/lib/storage";
import { calculatePricing } from "@/lib/format";
import type { Booking } from "@/lib/types";

interface LockRequestBody {
  venueId?: string;
  date?: string;
  packageId?: string;
  roomsCount?: number;
  nightsCount?: number;
  paymentOption?: "advance25" | "full100";
  coupleName?: string;
  email?: string;
  phone?: string;
  eventType?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as LockRequestBody;
    const {
      venueId,
      date,
      packageId,
      roomsCount = 25,
      nightsCount = 2,
      paymentOption = "advance25",
      coupleName = "Hannah & Liam Parker",
      email = "couple@connectln.app",
      phone = "+1 (310) 555-0188",
      eventType = "Black-Tie Wedding & Reception",
    } = body;

    if (!venueId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: "Valid venueId and YYYY-MM-DD date are required." },
        { status: 400 }
      );
    }

    const safeRooms = Math.max(0, Math.min(200, Math.round(Number(roomsCount) || 0)));
    const safeNights = Math.max(1, Math.min(7, Math.round(Number(nightsCount) || 1)));
    const safePaymentOption = paymentOption === "full100" ? "full100" : "advance25";

    type LockOutcome =
      | { status: 404; error: string }
      | { status: 409; error: string; bookedDates: string[] }
      | { status: 201; booking: Booking; bookedDates: string[] };

    const outcome = await withStoreLock<LockOutcome>(async (store) => {
      const venueIndex = store.venues.findIndex((v) => v.id === venueId);
      if (venueIndex === -1) {
        return {
          store,
          result: { status: 404, error: "Venue not found." },
        };
      }

      const venue = store.venues[venueIndex];
      const alreadyBooked =
        venue.bookedDates.includes(date) ||
        store.bookings.some((b) => b.venueId === venueId && b.date === date);

      if (alreadyBooked) {
        return {
          store,
          result: {
            status: 409,
            error: `Redlock Conflict: ${date} at ${venue.name} was just locked by another couple.`,
            bookedDates: venue.bookedDates,
          },
        };
      }

      const pkg =
        store.packages.find((p) => p.id === packageId) ?? store.packages[0];

      const pricing = calculatePricing({
        packagePrice: pkg.price,
        roomsCount: safeRooms,
        nightsCount: safeNights,
        roomNightRate: venue.roomNightRate,
        paymentOption: safePaymentOption,
      });

      const bookingId = `CLN-2026-${crypto.randomInt(1000, 9999)}`;
      const redlockToken = `redlock:${venue.id}:${date}:${crypto.randomBytes(4).toString("hex")}`;

      const newBooking: Booking = {
        id: bookingId,
        redlockToken,
        venueId: venue.id,
        venueName: venue.name,
        venueCity: venue.city,
        date,
        packageId: pkg.id,
        packageName: pkg.name,
        packagePrice: pkg.price,
        roomsCount: safeRooms,
        nightsCount: safeNights,
        roomsCost: pricing.roomsCost,
        taxAmount: pricing.taxAmount,
        discountAmount: pricing.discountAmount,
        totalCost: pricing.totalCost,
        paymentOption: safePaymentOption,
        amountPaidNow: pricing.amountPayableNow,
        remainingBalance: pricing.remainingBalance,
        coupleName: coupleName.trim() || "Hannah & Liam Parker",
        email: email.trim() || "couple@connectln.app",
        phone: phone.trim() || "+1 (310) 555-0188",
        eventType: eventType.trim() || "Black-Tie Wedding & Reception",
        status: "LOCKED_CONFIRMED",
        createdAt: new Date().toISOString(),
      };

      const updatedVenues = [...store.venues];
      updatedVenues[venueIndex] = {
        ...venue,
        bookedDates: [...venue.bookedDates, date].sort(),
      };

      const updatedStore = {
        ...store,
        venues: updatedVenues,
        bookings: [newBooking, ...store.bookings],
      };

      return {
        store: updatedStore,
        result: {
          status: 201,
          booking: newBooking,
          bookedDates: updatedVenues[venueIndex].bookedDates,
        },
      };
    });

    if ("error" in outcome) {
      return NextResponse.json(outcome, { status: outcome.status });
    }

    return NextResponse.json(
      {
        message: "Slot locked and confirmed via ConnectLn Redlock Slot Engine.",
        booking: outcome.booking,
        bookedDates: outcome.bookedDates,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to process slot lock request." },
      { status: 500 }
    );
  }
}
