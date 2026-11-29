import { NextRequest, NextResponse } from "next/server";
import { addAudit, readStore } from "@/lib/storage";
import type { AuditAnswers, AuditRequest } from "@/lib/types";

export async function GET() {
  try {
    const store = readStore();
    return NextResponse.json({ audits: store.audits });
  } catch {
    return NextResponse.json({ error: "Failed to load audit requests" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<{
      companyName: string;
      contactName: string;
      contactEmail: string;
      phone: string;
      employeeCount: string;
      city: string;
      complianceScore: number;
      answers: AuditAnswers;
      riskFlags: string[];
    }>;

    const companyName = body.companyName?.trim();
    const contactName = body.contactName?.trim();
    const contactEmail = body.contactEmail?.trim();

    if (!companyName || !contactName || !contactEmail) {
      return NextResponse.json(
        { error: "Company name, contact name, and email are required." },
        { status: 400 }
      );
    }

    const defaultAnswers: AuditAnswers = {
      flsaStatus: body.answers?.flsaStatus ?? "partial",
      eeocStatus: body.answers?.eeocStatus ?? "partial",
      erisaStatus: body.answers?.erisaStatus ?? "partial",
      multiStateEorStatus: body.answers?.multiStateEorStatus ?? "partial",
      dataPrivacyStatus: body.answers?.dataPrivacyStatus ?? "non-compliant",
    };

    const score = Number(body.complianceScore ?? 70);
    const boundedScore = Number.isNaN(score) ? 70 : Math.max(0, Math.min(100, Math.round(score)));

    const newAudit: AuditRequest = {
      id: `aud-${Date.now()}`,
      companyName,
      contactName,
      contactEmail,
      phone: body.phone?.trim() || "+1 (415) 555-0100",
      employeeCount: body.employeeCount?.trim() || "20-49",
      city: body.city?.trim() || "San Francisco, CA",
      complianceScore: boundedScore,
      answers: defaultAnswers,
      riskFlags: Array.isArray(body.riskFlags) ? body.riskFlags : [],
      status: "Pending Review",
      submittedAt: new Date().toISOString(),
    };

    const created = addAudit(newAudit);
    return NextResponse.json({ audit: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid audit submission payload" }, { status: 400 });
  }
}
