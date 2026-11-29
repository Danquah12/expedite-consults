import { NextRequest, NextResponse } from "next/server";
import { addApplication, readStore, updateApplication } from "@/lib/storage";
import { APPLICATION_STAGES, type ApplicationStage, type CandidateApplication } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const email = (searchParams.get("email") || "").trim().toLowerCase();
    const jobId = (searchParams.get("jobId") || "").trim();
    const stage = (searchParams.get("stage") || "").trim();

    const store = readStore();
    let applications = store.applications;

    if (email) {
      applications = applications.filter((a) => a.candidateEmail.toLowerCase() === email);
    }

    if (jobId && jobId !== "all") {
      applications = applications.filter((a) => a.jobId === jobId);
    }

    if (stage && stage !== "all") {
      applications = applications.filter((a) => a.stage === stage);
    }

    return NextResponse.json({ applications });
  } catch {
    return NextResponse.json({ error: "Failed to load applications" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<{
      jobId: string;
      jobTitle: string;
      company: string;
      jobLocation: string;
      candidateName: string;
      candidateEmail: string;
      candidatePhone: string;
      currentCity: string;
      currentCompUsd: number;
      expectedCompUsd: number;
      experienceYears: number;
      noticePeriodDays: number;
      equitySignOnRequested: boolean;
      resumeSummary: string;
      linkedinUrl: string;
      skills: string[] | string;
    }>;

    const jobId = body.jobId?.trim();
    const candidateName = body.candidateName?.trim();
    const candidateEmail = body.candidateEmail?.trim().toLowerCase();

    if (!jobId || !candidateName || !candidateEmail) {
      return NextResponse.json(
        { error: "Job ID, candidate name, and email are required." },
        { status: 400 }
      );
    }

    const store = readStore();
    const storedJob = store.jobs.find((j) => j.id === jobId);
    const resolvedTitle = storedJob?.title || body.jobTitle?.trim();
    const resolvedCompany = storedJob?.company || body.company?.trim();
    const resolvedLocation =
      storedJob?.location || body.jobLocation?.trim() || "United States";

    if (!resolvedTitle || !resolvedCompany) {
      return NextResponse.json({ error: "Referenced job mandate not found." }, { status: 404 });
    }

    const fallbackSkills = storedJob?.skills ?? ["USA Role"];
    const parsedSkills = Array.isArray(body.skills)
      ? body.skills.map((s) => s.trim()).filter(Boolean)
      : typeof body.skills === "string"
        ? body.skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : fallbackSkills.slice(0, 3);

    const now = new Date().toISOString();
    const newApplication: CandidateApplication = {
      id: `app-${Date.now()}`,
      jobId,
      jobTitle: resolvedTitle,
      company: resolvedCompany,
      candidateName,
      candidateEmail,
      candidatePhone: body.candidatePhone?.trim() || "+1 (415) 555-0100",
      currentCity: body.currentCity?.trim() || resolvedLocation,
      currentCompUsd: Number(body.currentCompUsd ?? 165000) || 165000,
      expectedCompUsd: Number(body.expectedCompUsd ?? 210000) || 210000,
      experienceYears: Number(body.experienceYears ?? 7) || 7,
      noticePeriodDays: Number(body.noticePeriodDays ?? 14) || 14,
      equitySignOnRequested: Boolean(body.equitySignOnRequested),
      resumeSummary:
        body.resumeSummary?.trim() ||
        "Senior professional applying via ConnectLn Talent Advisory portal.",
      linkedinUrl: body.linkedinUrl?.trim() || "",
      skills: parsedSkills.length > 0 ? parsedSkills : fallbackSkills.slice(0, 3),
      stage: "Applied",
      notes: body.equitySignOnRequested
        ? "Application received. Candidate requested sign-on bonus & RSU/equity package evaluation."
        : "Application received via ConnectLn Talent Advisory Job Board.",
      appliedAt: now,
      updatedAt: now,
    };

    const created = addApplication(newApplication);
    return NextResponse.json({ application: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid application payload" }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<{
      id: string;
      stage: ApplicationStage;
      notes: string;
    }>;

    const id = body.id?.trim();
    if (!id) {
      return NextResponse.json({ error: "Application id is required." }, { status: 400 });
    }

    const updates: Partial<Pick<CandidateApplication, "stage" | "notes">> = {};

    if (body.stage) {
      if (!APPLICATION_STAGES.includes(body.stage)) {
        return NextResponse.json({ error: "Invalid pipeline stage." }, { status: 400 });
      }
      updates.stage = body.stage;
    }

    if (typeof body.notes === "string") {
      updates.notes = body.notes.trim();
    }

    const updated = updateApplication(id, updates);
    if (!updated) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    return NextResponse.json({ application: updated });
  } catch {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }
}
