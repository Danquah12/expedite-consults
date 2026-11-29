import { NextResponse } from "next/server";
import { COACHING_PLANS, computePlanPricing } from "@/lib/plans";
import {
  addEnrollment,
  readStore,
  updateEnrollmentStatus,
} from "@/lib/storage";
import type { BillingCycle, EnrollmentStatus, PlanId } from "@/lib/types";

const VALID_STATUSES: EnrollmentStatus[] = ["pending", "active", "paused"];

export async function GET() {
  const store = await readStore();
  return NextResponse.json({
    enrollments: store.enrollments,
    total: store.enrollments.length,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      phone?: string;
      email?: string;
      planId?: PlanId;
      billingCycle?: BillingCycle;
      goal?: string;
      startDate?: string;
    };

    const name = body.name?.trim() ?? "";
    const phone = body.phone?.trim() ?? "";
    const email = body.email?.trim() ?? "";
    const goal = body.goal?.trim() ?? "";
    const startDate =
      body.startDate?.trim() || new Date().toISOString().slice(0, 10);
    const billingCycle: BillingCycle =
      body.billingCycle === "quarterly" ? "quarterly" : "monthly";

    const plan = COACHING_PLANS.find((p) => p.id === body.planId);

    if (!name || !phone || !email || !plan) {
      return NextResponse.json(
        { error: "Name, phone, email, and a valid coaching plan are required." },
        { status: 400 }
      );
    }

    const pricing = computePlanPricing(plan, billingCycle);

    const created = await addEnrollment({
      name,
      phone,
      email,
      planId: plan.id,
      planName: plan.name,
      billingCycle,
      amountUsd: pricing.totalUsd,
      goal: goal || "Complete Body Transformation",
      startDate,
    });

    return NextResponse.json({ enrollment: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to process enrollment request." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      status?: EnrollmentStatus;
    };

    if (!body.id || !body.status || !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: "Valid enrollment id and status are required." },
        { status: 400 }
      );
    }

    const updated = await updateEnrollmentStatus(body.id, body.status);
    if (!updated) {
      return NextResponse.json(
        { error: "Enrollment not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ enrollment: updated });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
