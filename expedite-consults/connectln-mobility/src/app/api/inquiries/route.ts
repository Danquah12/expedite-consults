import { NextRequest, NextResponse } from "next/server";
import { generateReferenceId, readStore, writeStore } from "@/lib/storage";
import type { InquiryServiceType, VisaInquiry } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const store = await readStore();
    const { searchParams } = new URL(request.url);
    const ref = searchParams.get("ref")?.trim().toLowerCase() ?? "";
    const q = searchParams.get("q")?.trim().toLowerCase() ?? "";

    let items = store.inquiries;
    const term = ref || q;

    if (term) {
      items = items.filter(
        (inq) =>
          inq.referenceId.toLowerCase().includes(term) ||
          inq.email.toLowerCase().includes(term) ||
          inq.phone.replace(/\s+/g, "").toLowerCase().includes(term.replace(/\s+/g, "")) ||
          inq.fullName.toLowerCase().includes(term)
      );
    }

    return NextResponse.json({
      inquiries: items,
      total: items.length,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve inquiries." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<{
      serviceType: InquiryServiceType;
      fullName: string;
      phone: string;
      email: string;
      targetCountry: string;
      message: string;
      metadata: Record<string, string>;
    }>;

    const fullName = body.fullName?.trim() ?? "";
    const phone = body.phone?.trim() ?? "";

    if (!fullName || !phone) {
      return NextResponse.json(
        { error: "Full name and phone number are required." },
        { status: 400 }
      );
    }

    const store = await readStore();
    const referenceId = generateReferenceId("INQ");
    const newInquiry: VisaInquiry = {
      id: `inq-${Date.now()}`,
      referenceId,
      serviceType: body.serviceType ?? "General",
      fullName,
      phone,
      email: body.email?.trim() || "client@mobility.connectln.app",
      targetCountry: body.targetCountry?.trim() || "Multiple Destinations",
      message:
        body.message?.trim() ||
        "Requested consultation from ConnectLn Global Mobility portal.",
      metadata: body.metadata,
      status: "Assigned to Advisor",
      advisorNote:
        "Assigned to Senior Mobility Specialist at New York HQ. Expect a response within 2 business hours.",
      createdAt: new Date().toISOString(),
    };

    store.inquiries.unshift(newInquiry);
    await writeStore(store);

    return NextResponse.json(
      {
        inquiry: newInquiry,
        referenceId,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to submit inquiry." },
      { status: 500 }
    );
  }
}
