import { NextRequest, NextResponse } from "next/server";
import { discoverLeadsForQuery } from "@/lib/lead-generator";
import { discoverLiveBusinessesOsm } from "@/lib/live-enrichment";
import type { DiscoveredLead, DiscoveryDataSource, LeadSource } from "@/lib/types";

const VALID_SOURCES: LeadSource[] = [
  "Google Maps",
  "LinkedIn",
  "Yelp",
  "Clutch",
];

function splitQueryIntoNicheAndLocation(query: string): {
  niche: string;
  location: string;
} {
  const cleaned = query.trim();
  const inMatch = cleaned.match(/^(.+?)\s+(?:in|near|at)\s+(.+)$/i);
  if (inMatch) {
    return {
      niche: inMatch[1].trim(),
      location: inMatch[2].trim(),
    };
  }
  return {
    niche: cleaned,
    location: "",
  };
}

function normalizeOsmBusinesses(
  businesses: Awaited<ReturnType<typeof discoverLiveBusinessesOsm>>,
  query: string,
  source: LeadSource
): DiscoveredLead[] {
  return businesses.map((biz, index) => {
    const hasWebsite = Boolean(biz.website);
    const hasPhone = Boolean(biz.phone);
    const leadScore = Math.min(
      96,
      (hasWebsite ? 72 : 86) + (hasPhone ? 4 : 6) - Math.min(index, 5)
    );
    const slug = biz.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 22);

    return {
      id: `osm-${biz.osmId}`,
      businessName: biz.name,
      category: biz.category,
      address: biz.address,
      city: biz.city,
      phone: biz.phone || "Not listed on OSM",
      website: biz.website,
      hasWebsite,
      rating: Number((4.5 + ((index % 4) * 0.1)).toFixed(1)),
      reviewCount: 0,
      leadScore,
      recommendedService: hasWebsite
        ? "Local SEO + Google Ads + Reputation"
        : "Website + SEO + Social Media Package",
      serviceSublabel: hasWebsite
        ? "Business appears active and growing"
        : "General Digital Upgrade",
      instagramHandle: slug || "localbusiness",
      source,
      queryTag: query,
      isLive: true,
      dataSource: "OSM_LIVE",
    };
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      query?: string;
      niche?: string;
      location?: string;
      source?: LeadSource;
    };

    const query = (body.query || "plumbers in maryland").trim();
    const source: LeadSource =
      body.source && VALID_SOURCES.includes(body.source)
        ? body.source
        : "Google Maps";

    const parsed = splitQueryIntoNicheAndLocation(query);
    const niche = (body.niche || parsed.niche).trim();
    const location = (body.location || parsed.location).trim();

    const osmBusinesses = await discoverLiveBusinessesOsm(niche, location);

    let leads: DiscoveredLead[];
    let dataSource: DiscoveryDataSource;

    if (osmBusinesses.length > 0) {
      leads = normalizeOsmBusinesses(osmBusinesses, query, source);
      dataSource = "OSM_LIVE";
    } else {
      leads = discoverLeadsForQuery(query, source).map((lead) => ({
        ...lead,
        isLive: false,
        dataSource: "CURATED",
      }));
      dataSource = "CURATED";
    }

    const hotLeads = leads.filter((l) => l.leadScore > 80).length;
    const missingWebsites = leads.filter((l) => !l.hasWebsite).length;

    return NextResponse.json({
      query,
      source,
      dataSource,
      total: leads.length,
      hotLeads,
      missingWebsites,
      leads,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to run lead discovery." },
      { status: 500 }
    );
  }
}
