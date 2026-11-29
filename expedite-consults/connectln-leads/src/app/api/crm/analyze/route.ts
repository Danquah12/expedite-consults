import { NextRequest, NextResponse } from "next/server";
import { generateTechAudit } from "@/lib/lead-generator";
import {
  enrichDomainLive,
  type LiveDomainAuditResult,
} from "@/lib/live-enrichment";
import { readDatabase, writeDatabase } from "@/lib/storage";
import type { CrmLead, TechAuditReport } from "@/lib/types";

function buildTechAuditFromLive(
  live: LiveDomainAuditResult,
  lead?: CrmLead
): TechAuditReport {
  const now = new Date().toISOString();

  if (live.auditSource === "FALLBACK" && lead) {
    const base = generateTechAudit(lead);
    return {
      ...base,
      analyzedAt: now,
      auditSource: "FALLBACK",
      domain: live.domain,
      title: live.title,
      description: live.description,
      httpStatus: live.httpStatus,
      latencyMs: live.latencyMs,
      techStack: live.techStack,
      mxRecords: live.mxRecords,
      mailProvider: live.mailProvider,
      hasSpf: live.hasSpf,
      hasDmarc: live.hasDmarc,
      score: live.score,
      recommendations:
        live.recommendations.length > 0 ? live.recommendations : base.criticalGaps,
    };
  }

  const mobileScore =
    live.httpStatus !== null && live.httpStatus < 400
      ? live.latencyMs !== null && live.latencyMs <= 450
        ? 88
        : live.latencyMs !== null && live.latencyMs <= 1000
        ? 76
        : live.latencyMs !== null && live.latencyMs <= 1800
        ? 62
        : 48
      : 28;

  const detectedTools = Array.from(
    new Set([
      ...live.techStack,
      ...(live.sslEnabled ? ["SSL / HTTPS"] : []),
      ...(live.mailProvider ? [live.mailProvider] : []),
      ...(live.hasSpf ? ["SPF Verified"] : []),
      ...(live.hasDmarc ? ["DMARC Verified"] : []),
    ])
  );

  const cmsPlatform =
    live.techStack[0] ||
    (live.httpStatus !== null
      ? `HTTP ${live.httpStatus} Web Server`
      : "DNS-Only / Unreachable Web");

  const estimatedDealValue =
    live.score < 50
      ? "$2,200 + $950/mo"
      : live.score < 75
      ? "$1,450/mo"
      : "$950/mo";

  const pitchFocus = !live.hasSpf || !live.hasDmarc
    ? "email deliverability hardening (SPF/DMARC) & inbound lead capture"
    : !live.hasGoogleAnalytics
    ? "analytics attribution, local SEO & conversion optimization"
    : "Core Web Vitals speed & automated WhatsApp/SMS booking";

  return {
    analyzedAt: now,
    cmsPlatform,
    mobileScore,
    seoScore: live.score,
    sslEnabled: live.sslEnabled,
    hasGoogleAnalytics: live.hasGoogleAnalytics,
    hasMetaPixel: live.hasMetaPixel,
    hasSchemaMarkup: live.hasSchemaMarkup,
    detectedTools,
    criticalGaps: live.recommendations,
    recommendedPitch: lead
      ? `Pitch ${lead.recommendedService} focusing on ${pitchFocus} for ${live.domain}.`
      : `Pitch technical & deliverability upgrade focusing on ${pitchFocus} for ${live.domain}.`,
    estimatedDealValue,
    auditSource: live.auditSource,
    domain: live.domain,
    title: live.title,
    description: live.description,
    httpStatus: live.httpStatus,
    latencyMs: live.latencyMs,
    techStack: live.techStack,
    mxRecords: live.mxRecords,
    mailProvider: live.mailProvider,
    hasSpf: live.hasSpf,
    hasDmarc: live.hasDmarc,
    score: live.score,
    recommendations: live.recommendations,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      listId?: string;
      leadId?: string;
      domain?: string;
      website?: string;
    };

    const customTarget = (body.domain || body.website || "").trim();

    // Mode 1: Standalone custom domain audit
    if (!body.listId || !body.leadId) {
      if (!customTarget) {
        return NextResponse.json(
          { error: "Provide listId + leadId or a domain/website to audit." },
          { status: 400 }
        );
      }

      const live = await enrichDomainLive(customTarget);
      if (!live.ok) {
        return NextResponse.json(
          {
            ok: false,
            blocked: live.blocked ?? false,
            error: live.error || "Invalid or blocked domain target.",
          },
          { status: 400 }
        );
      }

      const techAudit = buildTechAuditFromLive(live);
      return NextResponse.json({
        ok: true,
        techAudit,
        auditSource: live.auditSource,
        domain: live.domain,
        title: live.title,
        description: live.description,
        httpStatus: live.httpStatus,
        latencyMs: live.latencyMs,
        techStack: live.techStack,
        mxRecords: live.mxRecords,
        mailProvider: live.mailProvider,
        hasSpf: live.hasSpf,
        hasDmarc: live.hasDmarc,
        score: live.score,
        recommendations: live.recommendations,
      });
    }

    // Mode 2: Saved CRM lead audit (with optional custom domain override)
    const db = readDatabase();
    const list = db.crmLists.find((l) => l.id === body.listId);
    if (!list) {
      return NextResponse.json({ error: "CRM list not found." }, { status: 404 });
    }

    const lead = list.leads.find((l) => l.id === body.leadId);
    if (!lead) {
      return NextResponse.json({ error: "Lead not found in list." }, { status: 404 });
    }

    const targetWebsite = customTarget || lead.website || "";

    if (!targetWebsite) {
      const baseAudit = generateTechAudit(lead);
      const fallbackAudit: TechAuditReport = {
        ...baseAudit,
        auditSource: "FALLBACK",
        domain: "",
        title: null,
        description: null,
        httpStatus: null,
        latencyMs: null,
        techStack: [],
        mxRecords: [],
        mailProvider: null,
        hasSpf: false,
        hasDmarc: false,
        score: baseAudit.seoScore,
        recommendations: baseAudit.criticalGaps,
      };
      lead.techAudit = fallbackAudit;
      writeDatabase(db);

      return NextResponse.json({
        ok: true,
        lead,
        techAudit: fallbackAudit,
        lists: db.crmLists,
        auditSource: "FALLBACK",
        domain: "",
        title: null,
        description: null,
        httpStatus: null,
        latencyMs: null,
        techStack: [],
        mxRecords: [],
        mailProvider: null,
        hasSpf: false,
        hasDmarc: false,
        score: fallbackAudit.score,
        recommendations: fallbackAudit.recommendations,
      });
    }

    const live = await enrichDomainLive(targetWebsite);
    if (!live.ok && live.blocked) {
      return NextResponse.json(
        {
          ok: false,
          blocked: true,
          error: live.error || "Target domain blocked by SSRF security policy.",
        },
        { status: 400 }
      );
    }

    const audit = buildTechAuditFromLive(live, lead);
    lead.techAudit = audit;
    writeDatabase(db);

    return NextResponse.json({
      ok: true,
      lead,
      techAudit: audit,
      lists: db.crmLists,
      auditSource: live.auditSource,
      domain: live.domain,
      title: live.title,
      description: live.description,
      httpStatus: live.httpStatus,
      latencyMs: live.latencyMs,
      techStack: live.techStack,
      mxRecords: live.mxRecords,
      mailProvider: live.mailProvider,
      hasSpf: live.hasSpf,
      hasDmarc: live.hasDmarc,
      score: live.score,
      recommendations: live.recommendations,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to run live domain & tech audit." },
      { status: 500 }
    );
  }
}
