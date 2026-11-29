import { NextRequest, NextResponse } from "next/server";
import { getCaseStudies } from "@/lib/storage";

export async function GET(request: NextRequest) {
  try {
    const category = request.nextUrl.searchParams.get("category") ?? undefined;
    const caseStudies = await getCaseStudies(category);

    return NextResponse.json({
      caseStudies,
      total: caseStudies.length,
    });
  } catch (error) {
    console.error("Failed to fetch portfolio case studies:", error);
    return NextResponse.json(
      { error: "Unable to load portfolio case studies." },
      { status: 500 }
    );
  }
}
