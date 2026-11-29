import { NextResponse } from "next/server";
import { checkHttpEndpoint, type HttpCheckResult } from "@/lib/live-monitor";
import { readDatabase, updateDatabase } from "@/lib/storage";
import type { SiteMonitor } from "@/lib/types";

export const dynamic = "force-dynamic";

function applyCheckResultToSite(site: SiteMonitor, result: HttpCheckResult): SiteMonitor {
  const isHttpOnly = result.url.startsWith("http://");
  const nextSslDays = isHttpOnly
    ? 0
    : result.tls?.daysLeft ?? site.sslDaysRemaining;
  const nextSslLeft = isHttpOnly ? null : result.tls?.daysLeft ?? null;
  const nextSslIssuer = isHttpOnly
    ? "Plain HTTP (Local)"
    : result.tls?.issuer || (result.tls?.error ? "TLS Unavailable" : site.sslIssuer);

  return {
    ...site,
    status: result.siteStatus,
    httpStatus: result.httpStatus,
    checkSource: "LIVE_CHECK",
    latencyMs: result.latencyMs,
    sslDaysRemaining: nextSslDays,
    sslDaysLeft: nextSslLeft,
    sslIssuer: nextSslIssuer,
    sslValidTo: isHttpOnly ? null : result.tls?.validTo ?? null,
    lastError: result.error ?? null,
    lastCheckedAt: result.checkedAt,
    latencyHistory: [...site.latencyHistory.slice(-6), result.latencyMs],
  };
}

export async function POST(request: Request) {
  let targetSiteId: string | undefined;
  let targetUrl: string | undefined;

  try {
    const body = (await request.json()) as {
      siteId?: string;
      id?: string;
      url?: string;
    };
    targetSiteId = body.siteId ?? body.id;
    targetUrl = body.url?.trim();
  } catch {
    targetSiteId = undefined;
    targetUrl = undefined;
  }

  const dbSnapshot = await readDatabase();
  const normalizedTargetUrl = targetUrl?.toLowerCase().replace(/\/+$/, "");

  const targets = dbSnapshot.sites.filter((site) => {
    if (targetSiteId) return site.id === targetSiteId;
    if (normalizedTargetUrl) {
      return site.url.toLowerCase().replace(/\/+$/, "") === normalizedTargetUrl;
    }
    return true;
  });

  // Ad-hoc URL check if caller supplied a valid external/local URL not yet in db.sites
  if (targets.length === 0 && targetUrl) {
    const adHocResult = await checkHttpEndpoint(targetUrl);
    if (adHocResult.blocked) {
      return NextResponse.json(
        { error: adHocResult.error || "URL blocked by SSRF guard." },
        { status: 400 }
      );
    }
    return NextResponse.json({
      result: adHocResult,
      sites: dbSnapshot.sites,
      lastGlobalCheckAt: dbSnapshot.lastGlobalCheckAt,
      checkedCount: 1,
    });
  }

  if (targets.length === 0) {
    return NextResponse.json(
      { error: "Requested site was not found." },
      { status: 404 }
    );
  }

  const results = await Promise.all(
    targets.map(async (site) => ({
      siteId: site.id,
      result: await checkHttpEndpoint(site.url),
    }))
  );

  const resultMap = new Map<string, HttpCheckResult>(
    results.map((entry) => [entry.siteId, entry.result])
  );
  const now = new Date().toISOString();

  const updated = await updateDatabase((db) => {
    db.sites = db.sites.map((site) => {
      const checkResult = resultMap.get(site.id);
      return checkResult ? applyCheckResultToSite(site, checkResult) : site;
    });
    db.lastGlobalCheckAt = now;
  });

  return NextResponse.json({
    sites: updated.sites,
    lastGlobalCheckAt: updated.lastGlobalCheckAt,
    checkedCount: results.length,
    results: results.map((r) => r.result),
  });
}
