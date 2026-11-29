import { NextResponse } from "next/server";
import { checkHttpEndpoint, validateTargetUrl } from "@/lib/live-monitor";
import { readDatabase, updateDatabase } from "@/lib/storage";
import type { SiteMonitor } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDatabase();
  return NextResponse.json({
    sites: db.sites,
    lastGlobalCheckAt: db.lastGlobalCheckAt,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      url?: string;
      sublabel?: string;
      projectTag?: string;
      sslIssuer?: string;
    };

    const validation = validateTargetUrl(body.url ?? "");
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const probe = await checkHttpEndpoint(validation.url);
    const isHttpOnly = validation.parsed.protocol === "http:";
    const now = probe.checkedAt;

    const newSite: SiteMonitor = {
      id: `site-${Date.now()}`,
      url: validation.url.replace(/\/$/, ""),
      sublabel: (body.sublabel ?? "").trim() || "Monitored Web Endpoint",
      projectTag: (body.projectTag ?? "").trim() || "Custom Monitor",
      status: probe.siteStatus,
      httpStatus: probe.httpStatus,
      checkSource: "LIVE_CHECK",
      latencyMs: probe.latencyMs,
      uptime24h: probe.up ? 100 : 0,
      uptime30d: probe.up ? 100 : 99.0,
      sslDaysRemaining: isHttpOnly ? 0 : probe.tls?.daysLeft ?? 0,
      sslDaysLeft: isHttpOnly ? null : probe.tls?.daysLeft ?? null,
      sslIssuer: isHttpOnly
        ? "Plain HTTP (Local)"
        : probe.tls?.issuer || (body.sslIssuer ?? "").trim() || "TLS Unavailable",
      sslValidTo: isHttpOnly ? null : probe.tls?.validTo ?? null,
      lastError: probe.error ?? null,
      speedScore: probe.up ? 95 : 50,
      seoScore: 95,
      a11yScore: 95,
      brokenLinksCount: 0,
      brokenLinks: [],
      recommendations: [
        probe.up
          ? `Live HTTP probe responded ${probe.httpStatus ?? "OK"} in ${probe.latencyMs} ms.`
          : `Live probe offline: ${probe.error ?? "Target unreachable"}.`,
      ],
      lastCheckedAt: now,
      latencyHistory: [probe.latencyMs],
    };

    const updated = await updateDatabase((db) => {
      db.sites.unshift(newSite);
      db.lastGlobalCheckAt = now;
    });

    return NextResponse.json({ site: newSite, sites: updated.sites }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  let id = searchParams.get("id");

  if (!id) {
    try {
      const body = (await request.json()) as { id?: string };
      id = body.id ?? null;
    } catch {
      id = null;
    }
  }

  if (!id) {
    return NextResponse.json({ error: "Missing site id." }, { status: 400 });
  }

  const updated = await updateDatabase((db) => {
    db.sites = db.sites.filter((site) => site.id !== id);
  });

  return NextResponse.json({ sites: updated.sites });
}
