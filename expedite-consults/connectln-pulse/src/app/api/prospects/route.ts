import { NextResponse } from "next/server";
import { readDatabase, updateDatabase } from "@/lib/storage";
import type { ProspectLead, ProspectStage } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDatabase();
  return NextResponse.json({ prospects: db.prospects });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      company?: string;
      contactName?: string;
      website?: string;
      stage?: ProspectStage;
      dealValueUsd?: number;
      auditNote?: string;
      nextFollowUp?: string;
    };

    const company = (body.company ?? "").trim();
    if (!company) {
      return NextResponse.json({ error: "Company name is required." }, { status: 400 });
    }

    const newProspect: ProspectLead = {
      id: `pros-${Date.now()}`,
      company,
      contactName: (body.contactName ?? "").trim() || "Founder",
      website: (body.website ?? "").trim().replace(/^https?:\/\//, "") || "example.com",
      stage: body.stage ?? "New Lead",
      dealValueUsd: Number(body.dealValueUsd) || 3500,
      auditNote: (body.auditNote ?? "").trim() || "Queued for Lighthouse + SEO audit.",
      nextFollowUp: body.nextFollowUp || new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
    };

    const updated = await updateDatabase((db) => {
      db.prospects.unshift(newProspect);
    });

    return NextResponse.json({ prospect: newProspect, prospects: updated.prospects }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid prospect payload." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      stage?: ProspectStage;
      auditNote?: string;
    };

    if (!body.id) {
      return NextResponse.json({ error: "Prospect id is required." }, { status: 400 });
    }

    const updated = await updateDatabase((db) => {
      db.prospects = db.prospects.map((prospect) => {
        if (prospect.id !== body.id) return prospect;
        return {
          ...prospect,
          stage: body.stage ?? prospect.stage,
          auditNote: body.auditNote?.trim() || prospect.auditNote,
        };
      });
    });

    return NextResponse.json({ prospects: updated.prospects });
  } catch {
    return NextResponse.json({ error: "Invalid prospect update." }, { status: 400 });
  }
}
