import { NextRequest, NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/storage";
import type { CountryCode, JobCategory, JobPosting } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const store = await readStore();
    const { searchParams } = new URL(request.url);
    const country = searchParams.get("country")?.trim() ?? "";
    const category = searchParams.get("category")?.trim() ?? "";
    const query = searchParams.get("q")?.trim().toLowerCase() ?? "";

    let filtered = store.jobs;

    if (country && country !== "All") {
      filtered = filtered.filter((job) => job.country === country);
    }

    if (category && category !== "All") {
      filtered = filtered.filter((job) => job.category === category);
    }

    if (query) {
      filtered = filtered.filter(
        (job) =>
          job.title.toLowerCase().includes(query) ||
          job.employer.toLowerCase().includes(query) ||
          job.city.toLowerCase().includes(query) ||
          job.country.toLowerCase().includes(query) ||
          job.category.toLowerCase().includes(query)
      );
    }

    return NextResponse.json({
      jobs: filtered,
      total: filtered.length,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load global jobs." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<{
      title: string;
      employer: string;
      country: CountryCode;
      city: string;
      category: JobCategory;
      salaryDisplay: string;
      salaryMonthlyNumeric: number;
      currency: "USD" | "EUR" | "GBP" | "CAD";
      contractType: string;
      experienceRequired: string;
      vacancies: number;
      benefits: string[];
      requirements: string[];
    }>;

    const title = body.title?.trim() ?? "";
    const employer = body.employer?.trim() ?? "";
    const city = body.city?.trim() ?? "";
    const salaryDisplay = body.salaryDisplay?.trim() ?? "";

    if (!title || !employer || !body.country || !body.category || !salaryDisplay) {
      return NextResponse.json(
        { error: "Title, employer, country, category, and salary package are required." },
        { status: 400 }
      );
    }

    const store = await readStore();
    const newJob: JobPosting = {
      id: `job-${Date.now()}`,
      title,
      employer,
      country: body.country,
      city: city || "Major Metro",
      category: body.category,
      salaryDisplay,
      salaryMonthlyNumeric: Number(body.salaryMonthlyNumeric) || 8500,
      currency: body.currency ?? "USD",
      contractType: body.contractType?.trim() || "Full-Time • Visa Sponsored",
      experienceRequired: body.experienceRequired?.trim() || "2+ Years",
      visaSponsorship: true,
      vacancies: Number(body.vacancies) || 2,
      featured: false,
      benefits:
        Array.isArray(body.benefits) && body.benefits.length > 0
          ? body.benefits
          : ["Employer-sponsored work visa", "Relocation & onboarding guidance"],
      requirements:
        Array.isArray(body.requirements) && body.requirements.length > 0
          ? body.requirements
          : ["Relevant qualification & valid passport"],
      postedAt: new Date().toISOString().slice(0, 10),
    };

    store.jobs.unshift(newJob);
    await writeStore(store);

    return NextResponse.json({ job: newJob }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create job mandate." },
      { status: 500 }
    );
  }
}
