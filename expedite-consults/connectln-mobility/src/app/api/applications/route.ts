import { NextRequest, NextResponse } from "next/server";
import { generateReferenceId, readStore, writeStore } from "@/lib/storage";
import type { JobApplication } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const store = await readStore();
    const { searchParams } = new URL(request.url);
    const ref = searchParams.get("ref")?.trim().toLowerCase() ?? "";
    const q = searchParams.get("q")?.trim().toLowerCase() ?? "";

    let items = store.applications;
    const term = ref || q;

    if (term) {
      items = items.filter(
        (app) =>
          app.referenceId.toLowerCase().includes(term) ||
          app.email.toLowerCase().includes(term) ||
          app.phone.replace(/\s+/g, "").toLowerCase().includes(term.replace(/\s+/g, "")) ||
          app.fullName.toLowerCase().includes(term)
      );
    }

    return NextResponse.json({
      applications: items,
      total: items.length,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve applications." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<{
      jobId: string;
      jobTitle: string;
      country: string;
      fullName: string;
      email: string;
      phone: string;
      passportNumber: string;
      experienceYears: string;
      currentLocation: string;
      coverNote: string;
    }>;

    const fullName = body.fullName?.trim() ?? "";
    const email = body.email?.trim() ?? "";
    const phone = body.phone?.trim() ?? "";
    const jobTitle = body.jobTitle?.trim() ?? "";

    if (!fullName || !email || !phone || !jobTitle) {
      return NextResponse.json(
        { error: "Full name, email, phone number, and job title are required." },
        { status: 400 }
      );
    }

    const store = await readStore();
    const referenceId = generateReferenceId("APP");
    const newApplication: JobApplication = {
      id: `app-${Date.now()}`,
      referenceId,
      jobId: body.jobId?.trim() || "general-overseas",
      jobTitle,
      country: body.country?.trim() || "International",
      fullName,
      email,
      phone,
      passportNumber: body.passportNumber?.trim() || "Pending Submission",
      experienceYears: body.experienceYears?.trim() || "2+ Years",
      currentLocation: body.currentLocation?.trim() || "United States",
      coverNote: body.coverNote?.trim() || "",
      status: "Under Verification",
      advisorNote:
        "Application received by ConnectLn Global Mobility Desk. Initial credential & employer compliance review in progress.",
      createdAt: new Date().toISOString(),
    };

    store.applications.unshift(newApplication);
    await writeStore(store);

    return NextResponse.json(
      {
        application: newApplication,
        referenceId,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to submit job application." },
      { status: 500 }
    );
  }
}
