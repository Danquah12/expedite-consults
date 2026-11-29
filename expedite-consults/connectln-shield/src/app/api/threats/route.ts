import { NextResponse } from "next/server";
import { CisaKevVulnerability, ThreatsFeedResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CISA_KEV_URL =
  "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";
const CACHE_TTL_MS = 15 * 60 * 1000;

interface RawCisaVulnerability {
  cveID?: unknown;
  vendorProject?: unknown;
  product?: unknown;
  vulnerabilityName?: unknown;
  dateAdded?: unknown;
  dueDate?: unknown;
  shortDescription?: unknown;
}

interface RawCisaCatalog {
  catalogVersion?: unknown;
  dateReleased?: unknown;
  count?: unknown;
  vulnerabilities?: unknown;
}

let cachedThreats: { expiresAt: number; payload: ThreatsFeedResponse } | null = null;

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export async function GET() {
  try {
    if (cachedThreats && Date.now() < cachedThreats.expiresAt) {
      return NextResponse.json(cachedThreats.payload);
    }

    const response = await fetch(CISA_KEV_URL, {
      method: "GET",
      signal: AbortSignal.timeout(5500),
      headers: {
        "User-Agent": "ConnectLnShield/1.0",
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          ok: false,
          source: "CISA_KEV_LIVE",
          error: `CISA KEV feed returned HTTP ${response.status}.`,
        },
        { status: 502 }
      );
    }

    const raw = (await response.json()) as RawCisaCatalog;
    const rawList = Array.isArray(raw.vulnerabilities)
      ? (raw.vulnerabilities as RawCisaVulnerability[])
      : [];

    const normalized: CisaKevVulnerability[] = rawList
      .filter((item) => typeof item?.cveID === "string" && typeof item?.dateAdded === "string")
      .map((item) => ({
        cveID: asString(item.cveID),
        vendorProject: asString(item.vendorProject, "Unknown Vendor"),
        product: asString(item.product, "Unknown Product"),
        vulnerabilityName: asString(item.vulnerabilityName, "Unnamed Vulnerability"),
        dateAdded: asString(item.dateAdded),
        dueDate: asString(item.dueDate, "N/A"),
        shortDescription: asString(item.shortDescription),
      }));

    normalized.sort((a, b) => {
      const dateCmp = b.dateAdded.localeCompare(a.dateAdded);
      if (dateCmp !== 0) return dateCmp;
      return b.cveID.localeCompare(a.cveID);
    });

    const payload: ThreatsFeedResponse = {
      ok: true,
      source: "CISA_KEV_LIVE",
      catalogVersion: asString(raw.catalogVersion, "Latest"),
      dateReleased: asString(raw.dateReleased, new Date().toISOString()),
      totalCount:
        typeof raw.count === "number" && Number.isFinite(raw.count)
          ? raw.count
          : normalized.length,
      recentCves: normalized.slice(0, 12),
    };

    cachedThreats = {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    };

    return NextResponse.json(payload);
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError" || /timeout/i.test(err.message));

    return NextResponse.json(
      {
        ok: false,
        source: "CISA_KEV_LIVE",
        error: isTimeout
          ? "Timed out connecting to CISA KEV feed (5.5s limit)."
          : err instanceof Error
          ? `Unable to fetch CISA KEV feed: ${err.message}`
          : "Unable to fetch CISA KEV feed.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
