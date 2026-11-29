import { NextRequest, NextResponse } from "next/server";
import {
  addConsultation,
  getConsultations,
  updateConsultationStatus,
} from "@/lib/storage";
import type {
  ConsultationStatus,
  DeliveryVelocity,
  ProjectComplexity,
} from "@/lib/types";

const VALID_STATUSES: ConsultationStatus[] = [
  "New",
  "In Review",
  "Scheduled",
  "Proposal Sent",
  "Archived",
];

const VALID_COMPLEXITIES: ProjectComplexity[] = [
  "Growth MVP",
  "Enterprise Scale",
  "Mission-Critical",
];

const VALID_VELOCITIES: DeliveryVelocity[] = ["Standard", "Accelerated"];

export async function GET() {
  try {
    const consultations = await getConsultations();
    return NextResponse.json({
      consultations,
      total: consultations.length,
    });
  } catch (error) {
    console.error("Failed to load consultations:", error);
    return NextResponse.json(
      { error: "Unable to retrieve consultations." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const company =
      typeof body.company === "string" && body.company.trim()
        ? body.company.trim()
        : "Independent Venture";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const projectBrief =
      typeof body.projectBrief === "string" ? body.projectBrief.trim() : "";

    if (!fullName || !email || !projectBrief) {
      return NextResponse.json(
        {
          error:
            "Please provide your full name, work email, and a brief project overview.",
        },
        { status: 400 }
      );
    }

    const services = Array.isArray(body.services)
      ? body.services.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
      : ["Custom Software Development"];

    const complexity: ProjectComplexity = VALID_COMPLEXITIES.includes(
      body.complexity as ProjectComplexity
    )
      ? (body.complexity as ProjectComplexity)
      : "Enterprise Scale";

    const velocity: DeliveryVelocity = VALID_VELOCITIES.includes(
      body.velocity as DeliveryVelocity
    )
      ? (body.velocity as DeliveryVelocity)
      : "Standard";

    const estimatedBudgetRange =
      typeof body.estimatedBudgetRange === "string" &&
      body.estimatedBudgetRange.trim()
        ? body.estimatedBudgetRange.trim()
        : "$35k–$75k";

    const estimatedTimeline =
      typeof body.estimatedTimeline === "string" && body.estimatedTimeline.trim()
        ? body.estimatedTimeline.trim()
        : "6–9 Weeks";

    const source =
      body.source === "Live Desk Quick Brief" ||
      body.source === "Modal Booking"
        ? body.source
        : "Consultation Form";

    const created = await addConsultation({
      fullName,
      email,
      company,
      phone,
      services: services.length > 0 ? services : ["Custom Software Development"],
      complexity,
      velocity,
      estimatedBudgetRange,
      estimatedTimeline,
      projectBrief,
      source,
    });

    return NextResponse.json(
      {
        consultation: created,
        message: "Consultation request received by ConnectLn Studio.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create consultation:", error);
    return NextResponse.json(
      { error: "Unable to submit consultation request." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = typeof body.id === "string" ? body.id.trim() : "";
    const status = body.status as ConsultationStatus;
    const notes = typeof body.notes === "string" ? body.notes.trim() : undefined;

    if (!id || !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Valid consultation id and status are required." },
        { status: 400 }
      );
    }

    const updated = await updateConsultationStatus(id, status, notes);
    if (!updated) {
      return NextResponse.json(
        { error: "Consultation record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ consultation: updated });
  } catch (error) {
    console.error("Failed to update consultation:", error);
    return NextResponse.json(
      { error: "Unable to update consultation status." },
      { status: 500 }
    );
  }
}
