import { NextResponse } from "next/server";
import {
  addConsultation,
  readStore,
  updateConsultationStatus,
} from "@/lib/storage";
import type { ConsultationStatus } from "@/lib/types";

const VALID_STATUSES: ConsultationStatus[] = [
  "pending",
  "scheduled",
  "completed",
  "cancelled",
];

export async function GET() {
  const store = await readStore();
  return NextResponse.json({
    consultations: store.consultations,
    total: store.consultations.length,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      phone?: string;
      email?: string;
      goal?: string;
      preferredSlot?: string;
      notes?: string;
    };

    const name = body.name?.trim() ?? "";
    const phone = body.phone?.trim() ?? "";
    const email = body.email?.trim() ?? "";
    const goal = body.goal?.trim() ?? "";
    const preferredSlot = body.preferredSlot?.trim() ?? "";
    const notes = body.notes?.trim() ?? "";

    if (!name || !phone || !email || !goal) {
      return NextResponse.json(
        { error: "Name, phone, email, and primary goal are required." },
        { status: 400 }
      );
    }

    const created = await addConsultation({
      name,
      phone,
      email,
      goal,
      preferredSlot: preferredSlot || "Flexible / Next Available",
      notes,
    });

    return NextResponse.json({ consultation: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to process consultation request." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      status?: ConsultationStatus;
    };

    if (!body.id || !body.status || !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: "Valid consultation id and status are required." },
        { status: 400 }
      );
    }

    const updated = await updateConsultationStatus(body.id, body.status);
    if (!updated) {
      return NextResponse.json(
        { error: "Consultation not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ consultation: updated });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
