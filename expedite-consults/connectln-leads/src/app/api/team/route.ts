import { NextRequest, NextResponse } from "next/server";
import { readDatabase, writeDatabase } from "@/lib/storage";
import type { TeamMember } from "@/lib/types";

const AVATAR_COLORS = ["#2563EB", "#10B981", "#EA580C", "#DB2777", "#7C3AED"];

function enrichTeamWithLeadStats(
  team: TeamMember[],
  crmLists: ReturnType<typeof readDatabase>["crmLists"]
) {
  const allLeads = crmLists.flatMap((l) => l.leads);
  return team.map((member) => {
    const assigned = allLeads.filter(
      (lead) => lead.assignedTo.toLowerCase() === member.name.toLowerCase()
    );
    const wonInPipeline = assigned.filter((lead) => lead.status === "Won").length;
    return {
      ...member,
      assignedLeadsCount: assigned.length,
      pipelineWonCount: wonInPipeline,
    };
  });
}

export async function GET() {
  const db = readDatabase();
  const team = enrichTeamWithLeadStats(db.team, db.crmLists);
  return NextResponse.json({ team });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      role?: TeamMember["role"];
      monthlyQuota?: number;
    };

    const name = (body.name || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    if (!name || !email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Valid name and email are required." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    if (db.team.some((m) => m.email.toLowerCase() === email)) {
      return NextResponse.json(
        { error: "A team member with this email already exists." },
        { status: 409 }
      );
    }

    const newMember: TeamMember = {
      id: `team-${Date.now()}`,
      name,
      email,
      role: body.role || "SDR",
      monthlyQuota: Number(body.monthlyQuota) > 0 ? Number(body.monthlyQuota) : 12,
      wonDeals: 0,
      status: "Invited",
      avatarColor: AVATAR_COLORS[db.team.length % AVATAR_COLORS.length],
      joinedAt: new Date().toISOString(),
    };

    db.team.push(newMember);
    writeDatabase(db);

    return NextResponse.json({
      ok: true,
      member: newMember,
      team: enrichTeamWithLeadStats(db.team, db.crmLists),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to invite team member." },
      { status: 500 }
    );
  }
}
