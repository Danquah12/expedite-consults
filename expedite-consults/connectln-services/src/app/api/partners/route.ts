import { NextRequest, NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/storage";
import { CityCode, isValidCityCode, PartnerApplication, PartnerStatus, ServiceCategory } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city")?.toUpperCase();
  const status = searchParams.get("status");
  const category = searchParams.get("category");

  const store = readStore();
  let partners = [...store.partners];

  if (isValidCityCode(city)) {
    partners = partners.filter((p) => p.city === city);
  }
  if (status && status !== "All") {
    partners = partners.filter((p) => p.status === status);
  }
  if (category && category !== "All") {
    partners = partners.filter((p) => p.category === category);
  }

  partners.sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));

  return NextResponse.json({
    partners,
    summary: {
      total: store.partners.length,
      activePros: store.partners.filter((p) => p.status === "Active Pro" || p.status === "Verified").length,
      pendingQueue: store.partners.filter((p) => p.status === "Pending Review" || p.status === "Background Check").length,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      fullName?: string;
      phone?: string;
      email?: string;
      city?: CityCode;
      category?: ServiceCategory;
      experienceYears?: number;
      bio?: string;
    };

    if (!body.fullName?.trim() || !body.phone?.trim() || !body.email?.trim() || !body.category) {
      return NextResponse.json(
        { error: "Full name, phone, email, and primary service category are required." },
        { status: 400 }
      );
    }

    const store = readStore();
    const city: CityCode = isValidCityCode(body.city) ? body.city : "NYC";
    const codeNum = Math.floor(600 + Math.random() * 399);

    const application: PartnerApplication = {
      id: `prt-${Date.now()}`,
      partnerCode: `PRO-${city}-${codeNum}`,
      fullName: body.fullName.trim(),
      phone: body.phone.trim(),
      email: body.email.trim(),
      city,
      category: body.category,
      experienceYears: Math.max(1, Number(body.experienceYears) || 2),
      idVerified: true,
      backgroundCheckStatus: "In Progress",
      status: "Pending Review",
      completedJobs: 0,
      rating: 0,
      onTimeRate: 0,
      bio:
        body.bio?.trim() ||
        `Certified ${body.category} specialist applying for ${city} neighborhood dispatch.`,
      appliedAt: new Date().toISOString(),
    };

    store.partners.unshift(application);
    writeStore(store);

    return NextResponse.json({ partner: application }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid partner application payload." }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      id?: string;
      status?: PartnerStatus;
      backgroundCheckStatus?: "Cleared" | "In Progress" | "Pending";
    };

    if (!body.id || !body.status) {
      return NextResponse.json({ error: "Partner id and new status are required." }, { status: 400 });
    }

    const store = readStore();
    const idx = store.partners.findIndex((p) => p.id === body.id);
    if (idx === -1) {
      return NextResponse.json({ error: "Partner application not found." }, { status: 404 });
    }

    const partner = store.partners[idx];
    partner.status = body.status;

    if (body.backgroundCheckStatus) {
      partner.backgroundCheckStatus = body.backgroundCheckStatus;
    } else if (body.status === "Active Pro" || body.status === "Verified") {
      partner.backgroundCheckStatus = "Cleared";
      if (partner.rating === 0) {
        partner.rating = 4.9;
        partner.onTimeRate = 98.0;
      }
    } else if (body.status === "Background Check") {
      partner.backgroundCheckStatus = "In Progress";
    }

    store.partners[idx] = partner;
    writeStore(store);

    return NextResponse.json({ partner });
  } catch {
    return NextResponse.json({ error: "Invalid partner update payload." }, { status: 400 });
  }
}
