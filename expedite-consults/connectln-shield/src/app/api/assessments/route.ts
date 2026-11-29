import { NextRequest, NextResponse } from "next/server";
import { evaluateAssessment } from "@/lib/assessment-engine";
import { readStore, writeStore } from "@/lib/storage";
import { AssessmentRecord } from "@/lib/types";

export async function GET() {
  try {
    const store = await readStore();
    const sorted = [...store.assessments].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return NextResponse.json({ assessments: sorted });
  } catch (error) {
    console.error("Failed to fetch assessments:", error);
    return NextResponse.json(
      { error: "Unable to load assessment records." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      organizationName?: string;
      email?: string;
      controls?: Record<string, boolean>;
    };

    if (!body || typeof body.controls !== "object" || body.controls === null) {
      return NextResponse.json(
        { error: "Controls payload is required." },
        { status: 400 }
      );
    }

    const orgName =
      typeof body.organizationName === "string" && body.organizationName.trim().length > 0
        ? body.organizationName.trim()
        : "Self-Assessment Organization";

    const evaluated = evaluateAssessment(body.controls, orgName, body.email);

    const record: AssessmentRecord = {
      ...evaluated,
      id: `asm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    const store = await readStore();
    store.assessments = [record, ...store.assessments];
    await writeStore(store);

    return NextResponse.json({ assessment: record }, { status: 201 });
  } catch (error) {
    console.error("Failed to save assessment:", error);
    return NextResponse.json(
      { error: "Unable to save self-assessment." },
      { status: 500 }
    );
  }
}
