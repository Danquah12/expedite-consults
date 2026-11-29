import { NextRequest, NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/storage";
import { CareerApplication } from "@/lib/types";

export async function GET() {
  try {
    const store = await readStore();
    return NextResponse.json({
      careers: store.careers,
      applicationsCount: store.applications.length,
    });
  } catch (error) {
    console.error("Failed to fetch careers:", error);
    return NextResponse.json(
      { error: "Unable to load career openings." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      roleId?: string;
      roleTitle?: string;
      fullName?: string;
      email?: string;
      phone?: string;
      linkedinUrl?: string;
      portfolioUrl?: string;
      note?: string;
    };

    const fullName = body.fullName?.trim() ?? "";
    const email = body.email?.trim() ?? "";
    const roleId = body.roleId?.trim() ?? "";
    const roleTitle = body.roleTitle?.trim() ?? "";

    if (!fullName || !email || !roleId || !roleTitle) {
      return NextResponse.json(
        { error: "Full name, email, and role selection are required." },
        { status: 400 }
      );
    }

    const application: CareerApplication = {
      id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      roleId,
      roleTitle,
      fullName,
      email,
      phone: body.phone?.trim() || "Not provided",
      linkedinUrl: body.linkedinUrl?.trim() || "Not provided",
      portfolioUrl: body.portfolioUrl?.trim() || undefined,
      note: body.note?.trim() || "",
      submittedAt: new Date().toISOString(),
    };

    const store = await readStore();
    store.applications = [application, ...store.applications];
    await writeStore(store);

    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    console.error("Failed to submit career application:", error);
    return NextResponse.json(
      { error: "Unable to submit application." },
      { status: 500 }
    );
  }
}
