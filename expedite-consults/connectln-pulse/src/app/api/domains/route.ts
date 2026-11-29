import { NextResponse } from "next/server";
import {
  inspectDnsRecords,
  inspectTlsCert,
  validateDomain,
} from "@/lib/live-monitor";
import { readDatabase, updateDatabase } from "@/lib/storage";
import type { DomainRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

async function refreshDomainRecords(
  domains: DomainRecord[],
  targetId?: string,
  targetDomain?: string
): Promise<{ nextDomains: DomainRecord[]; checkedCount: number }> {
  const cleanTargetDomain = targetDomain?.trim().toLowerCase();
  const targets = domains.filter((dom) => {
    if (targetId) return dom.id === targetId;
    if (cleanTargetDomain) return dom.domain.toLowerCase() === cleanTargetDomain;
    return true;
  });

  const now = new Date().toISOString();
  const refreshedMap = new Map<string, Partial<DomainRecord>>();

  await Promise.all(
    targets.map(async (dom) => {
      const [dnsRes, tlsRes] = await Promise.all([
        inspectDnsRecords(dom.domain),
        inspectTlsCert(dom.domain),
      ]);

      refreshedMap.set(dom.id, {
        checkSource: "LIVE_CHECK",
        aRecords: dnsRes.aRecords,
        mxRecords: dnsRes.mxRecords,
        nsRecords: dnsRes.nsRecords,
        sslDaysLeft: tlsRes.daysLeft,
        sslIssuer: tlsRes.issuer ?? (tlsRes.error ? "TLS Unavailable" : dom.sslIssuer ?? null),
        sslValidTo: tlsRes.validTo,
        lastVerifiedAt: now,
      });
    })
  );

  const nextDomains = domains.map((dom) => {
    const patch = refreshedMap.get(dom.id);
    return patch ? { ...dom, ...patch } : dom;
  });

  return { nextDomains, checkedCount: targets.length };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const live = searchParams.get("live") === "1" || searchParams.get("live") === "true";
  const targetId = searchParams.get("id") ?? undefined;
  const targetDomain = searchParams.get("domain") ?? undefined;

  const db = await readDatabase();
  if (!live) {
    return NextResponse.json({ domains: db.domains });
  }

  const { nextDomains, checkedCount } = await refreshDomainRecords(
    db.domains,
    targetId,
    targetDomain
  );

  const updated = await updateDatabase((current) => {
    current.domains = nextDomains;
  });

  return NextResponse.json({ domains: updated.domains, checkedCount });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "refresh" | "check" | "add";
      id?: string;
      domain?: string;
      registrar?: string;
      dnsHost?: string;
      expiresAt?: string;
      autoRenew?: boolean;
    };

    if (body.action === "refresh" || body.action === "check") {
      if (body.domain && !body.id) {
        const domainCheck = validateDomain(body.domain);
        if (!domainCheck.ok) {
          return NextResponse.json({ error: domainCheck.error }, { status: 400 });
        }
      }

      const db = await readDatabase();
      const { nextDomains, checkedCount } = await refreshDomainRecords(
        db.domains,
        body.id,
        body.domain
      );

      if (checkedCount === 0) {
        return NextResponse.json({ error: "Domain record not found." }, { status: 404 });
      }

      const updated = await updateDatabase((current) => {
        current.domains = nextDomains;
      });

      return NextResponse.json({
        domains: updated.domains,
        checkedCount,
      });
    }

    const strippedDomain = (body.domain ?? "")
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//i, "")
      .replace(/\/.*$/, "");

    const validation = validateDomain(strippedDomain);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const cleanDomain = validation.domain;
    const [dnsRes, tlsRes] = await Promise.all([
      inspectDnsRecords(cleanDomain),
      inspectTlsCert(cleanDomain),
    ]);

    const now = new Date().toISOString();
    const expiresAt = body.expiresAt || "2027-06-15";
    const msDiff = new Date(expiresAt).getTime() - Date.now();
    const daysRemaining = Math.max(1, Math.round(msDiff / (1000 * 60 * 60 * 24)));

    const newDomain: DomainRecord = {
      id: `dom-${Date.now()}`,
      domain: cleanDomain,
      expiresAt,
      daysRemaining: Number.isFinite(daysRemaining) ? daysRemaining : 180,
      registrar: (body.registrar ?? "").trim() || "Cloudflare Registrar",
      dnsHost: (body.dnsHost ?? "").trim() || (dnsRes.nsRecords[0] ? dnsRes.nsRecords[0] : "Live DNS"),
      autoRenew: body.autoRenew ?? true,
      linkedSiteCount: 0,
      checkSource: "LIVE_CHECK",
      aRecords: dnsRes.aRecords,
      mxRecords: dnsRes.mxRecords,
      nsRecords: dnsRes.nsRecords,
      sslDaysLeft: tlsRes.daysLeft,
      sslIssuer: tlsRes.issuer,
      sslValidTo: tlsRes.validTo,
      lastVerifiedAt: now,
    };

    const updated = await updateDatabase((db) => {
      db.domains.push(newDomain);
    });

    return NextResponse.json({ domain: newDomain, domains: updated.domains }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid domain payload." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { id?: string; autoRenew?: boolean };
    if (!body.id) {
      return NextResponse.json({ error: "Domain id is required." }, { status: 400 });
    }

    const updated = await updateDatabase((db) => {
      db.domains = db.domains.map((dom) =>
        dom.id === body.id
          ? { ...dom, autoRenew: typeof body.autoRenew === "boolean" ? body.autoRenew : !dom.autoRenew }
          : dom
      );
    });

    return NextResponse.json({ domains: updated.domains });
  } catch {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }
}
