import { NextRequest, NextResponse } from "next/server";
import { fetchLiveUsJobs } from "@/lib/live-us-jobs";
import { addJob, readStore } from "@/lib/storage";
import type { Job, WorkMode } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const location = (searchParams.get("location") || "").trim().toLowerCase();
    const department = (searchParams.get("department") || "").trim().toLowerCase();
    const workMode = (searchParams.get("workMode") || "").trim().toLowerCase();
    const source = (searchParams.get("source") || "").trim().toLowerCase();
    const minComp = Number(searchParams.get("minComp") || "0");
    const minExp = searchParams.get("minExp");
    const maxExp = searchParams.get("maxExp");
    const forceRefresh = searchParams.get("refresh") === "1";

    const [liveFeed, store] = await Promise.all([
      fetchLiveUsJobs({ forceRefresh }),
      Promise.resolve(readStore()),
    ]);

    const directJobs: Job[] = store.jobs.map((j) => ({
      ...j,
      source: j.source || "Employer Direct",
      salaryDisclosed: j.salaryMaxUsd > 0,
    }));

    let jobs: Job[] = [...directJobs, ...liveFeed.jobs];

    if (q) {
      jobs = jobs.filter(
        (j) =>
          j.title.toLowerCase().includes(q) ||
          j.company.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          j.location.toLowerCase().includes(q) ||
          j.skills.some((s) => s.toLowerCase().includes(q))
      );
    }

    if (location && location !== "all") {
      jobs = jobs.filter((j) => j.location.toLowerCase().includes(location));
    }

    if (department && department !== "all") {
      jobs = jobs.filter((j) => j.department.toLowerCase() === department);
    }

    if (workMode && workMode !== "all") {
      jobs = jobs.filter((j) => j.workMode.toLowerCase() === workMode);
    }

    if (source && source !== "all") {
      jobs = jobs.filter((j) => (j.source || "").toLowerCase() === source);
    }

    if (!Number.isNaN(minComp) && minComp > 0) {
      jobs = jobs.filter((j) => j.salaryMaxUsd >= minComp);
    }

    if (minExp !== null && minExp !== "") {
      const minE = Number(minExp);
      if (!Number.isNaN(minE)) {
        jobs = jobs.filter((j) => j.experienceMax >= minE);
      }
    }

    if (maxExp !== null && maxExp !== "") {
      const maxE = Number(maxExp);
      if (!Number.isNaN(maxE)) {
        jobs = jobs.filter((j) => j.experienceMin <= maxE);
      }
    }

    return NextResponse.json({
      jobs,
      meta: {
        totalLive: liveFeed.jobs.length,
        totalDirect: directJobs.length,
        sources: liveFeed.sources,
        fetchedAt: liveFeed.fetchedAt,
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load jobs" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<{
      title: string;
      company: string;
      department: string;
      location: string;
      workMode: WorkMode;
      experienceMin: number;
      experienceMax: number;
      salaryMinUsd: number;
      salaryMaxUsd: number;
      equitySignOnAvailable: boolean;
      urgent: boolean;
      skills: string[] | string;
      description: string;
      responsibilities: string[] | string;
    }>;

    const title = body.title?.trim();
    const company = body.company?.trim();
    const department = body.department?.trim() || "Engineering";
    const location = body.location?.trim() || "San Francisco, CA";
    const workMode: WorkMode =
      body.workMode === "Remote" || body.workMode === "Hybrid" || body.workMode === "Onsite"
        ? body.workMode
        : "Hybrid";

    if (!title || !company) {
      return NextResponse.json(
        { error: "Job title and company name are required." },
        { status: 400 }
      );
    }

    const parsedSkills = Array.isArray(body.skills)
      ? body.skills.map((s) => s.trim()).filter(Boolean)
      : typeof body.skills === "string"
        ? body.skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : ["Leadership", "Strategy"];

    const parsedResponsibilities = Array.isArray(body.responsibilities)
      ? body.responsibilities.map((r) => r.trim()).filter(Boolean)
      : typeof body.responsibilities === "string"
        ? body.responsibilities
            .split("\n")
            .map((r) => r.trim())
            .filter(Boolean)
        : [
            "Lead core execution and cross-functional stakeholder alignment",
            "Establish engineering or operational excellence benchmarks",
          ];

    const expMin = Number(body.experienceMin ?? 5);
    const expMax = Number(body.experienceMax ?? Math.max(expMin + 3, 8));
    const salaryMin = Number(body.salaryMinUsd ?? 160000);
    const salaryMax = Number(body.salaryMaxUsd ?? Math.max(salaryMin + 40000, 220000));

    const newJob: Job = {
      id: `job-${Date.now()}`,
      title,
      company,
      department,
      location,
      workMode,
      experienceMin: Number.isNaN(expMin) ? 5 : expMin,
      experienceMax: Number.isNaN(expMax) ? 10 : expMax,
      salaryMinUsd: Number.isNaN(salaryMin) ? 160000 : salaryMin,
      salaryMaxUsd: Number.isNaN(salaryMax) ? 220000 : salaryMax,
      equitySignOnAvailable: Boolean(body.equitySignOnAvailable),
      urgent: Boolean(body.urgent),
      skills: parsedSkills.length > 0 ? parsedSkills : ["Domain Expertise"],
      description:
        body.description?.trim() ||
        `Mandate for ${title} at ${company} (${location}, ${workMode}).`,
      responsibilities:
        parsedResponsibilities.length > 0
          ? parsedResponsibilities
          : ["Drive high-impact initiatives across core product and operational teams."],
      postedAt: new Date().toISOString(),
      status: "Active",
    };

    const created = addJob(newJob);
    return NextResponse.json({ job: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
