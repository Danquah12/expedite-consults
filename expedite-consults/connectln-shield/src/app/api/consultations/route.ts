import { NextRequest, NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/storage";
import { ConsultationRequest } from "@/lib/types";

export async function GET() {
  try {
    const store = await readStore();
    const sorted = [...store.consultations].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return NextResponse.json({ consultations: sorted });
  } catch (error) {
    console.error("Failed to fetch consultations:", error);
    return NextResponse.json(
      { error: "Unable to load consultation requests." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      company?: string;
      phone?: string;
      serviceFocus?: string;
      urgency?: string;
      message?: string;
    };

    const name = body.name?.trim() ?? "";
    const email = body.email?.trim() ?? "";
    const company = body.company?.trim() ?? "";
    const message = body.message?.trim() ?? "";

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Name, work email, and project or incident details are required." },
        { status: 400 }
      );
    }

    const urgency: ConsultationRequest["urgency"] =
      body.urgency === "Urgent Incident" ? "Urgent Incident" : "Standard";

    const newRequest: ConsultationRequest = {
      id: `con-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      email,
      company: company || "Independent / Startup",
      phone: body.phone?.trim() || "Not provided",
      serviceFocus: body.serviceFocus?.trim() || "Managed Cyber Security",
      urgency,
      message,
      status: urgency === "Urgent Incident" ? "Triaged" : "New",
      createdAt: new Date().toISOString(),
    };

    const store = await readStore();
    store.consultations = [newRequest, ...store.consultations];
    await writeStore(store);

    return NextResponse.json({ consultation: newRequest }, { status: 201 });
  } catch (error) {
    console.error("Failed to save consultation:", error);
    return NextResponse.json(
      { error: "Unable to submit consultation request." },
      { status: 500 }
    );
  }
}
