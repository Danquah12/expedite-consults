import {
  AUSTIN_DENTAL_SEED,
  CALIFORNIA_SOLAR_SEED,
  MARYLAND_PLUMBERS_SEED,
} from "./seed";
import type { CrmLead, DiscoveredLead, LeadSource, TechAuditReport } from "./types";

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function titleCase(str: string): string {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

function extractCategoryAndLocation(query: string): {
  niche: string;
  location: string;
} {
  const cleaned = query.trim();
  const inMatch = cleaned.match(/^(.+?)\s+(?:in|near|at)\s+(.+)$/i);
  const nicheRaw = inMatch ? inMatch[1].trim() : cleaned;
  const locationRaw = inMatch ? inMatch[2].trim() : "Austin, TX";

  // Singularize common plural business terms nicely
  let niche = titleCase(nicheRaw);
  if (niche.endsWith("s") && !niche.endsWith("ss") && niche.length > 4) {
    niche = niche.slice(0, -1);
  }

  return {
    niche: niche || "Local Business",
    location: titleCase(locationRaw),
  };
}

const PREFIXES = [
  "Apex",
  "Prime",
  "Summit",
  "Beacon",
  "Crown",
  "Atlas",
  "Metro",
  "Vanguard",
  "Harbor",
  "Crestview",
  "Elite",
  "Horizon",
  "Keystone",
  "Signature",
  "Bright",
  "TrueNorth",
  "Greenleaf",
  "Silverline",
];

const SUFFIXES = [
  "Studio",
  "Associates",
  "Group",
  "Collective",
  "Partners",
  "Solutions",
  "Specialists",
  "Center",
  "Co.",
  "LLC",
  "Care",
  "Hub",
];

const GLOBAL_STREETS = [
  "Oak Ridge Blvd",
  "Market St",
  "Congress Ave",
  "Liberty Pkwy",
  "Maple Grove Rd",
  "Commerce Dr",
  "Main St",
  "Highland Ave",
  "Cedar Park Way",
  "Westlake Dr",
];

export function discoverLeadsForQuery(
  rawQuery: string,
  source: LeadSource
): DiscoveredLead[] {
  const q = rawQuery.trim().toLowerCase();

  // Exact or close matches to seeded Maryland plumbers
  if (
    !q ||
    (q.includes("plumber") && (q.includes("maryland") || q.includes("md")))
  ) {
    return MARYLAND_PLUMBERS_SEED.map((lead) => ({ ...lead, source }));
  }

  // Matches for seeded Austin dental clinics
  if (
    q.includes("austin") &&
    (q.includes("dental") || q.includes("dentist") || q.includes("clinic"))
  ) {
    return AUSTIN_DENTAL_SEED.map((lead) => ({ ...lead, source }));
  }

  // Matches for seeded California solar installers
  if (
    q.includes("solar") &&
    (q.includes("california") || q.includes("ca") || q.includes("san diego"))
  ) {
    return CALIFORNIA_SOLAR_SEED.map((lead) => ({ ...lead, source }));
  }

  // Procedural deterministic generation for ANY US & Global query
  const { niche, location } = extractCategoryAndLocation(rawQuery);
  const baseSeed = hashString(q + source);
  const count = 18;
  const leads: DiscoveredLead[] = [];

  for (let i = 0; i < count; i++) {
    const h = hashString(`${q}-${source}-${i}`);
    const prefix = PREFIXES[(baseSeed + i * 3) % PREFIXES.length];
    const suffix = SUFFIXES[(baseSeed + i * 5) % SUFFIXES.length];
    const businessName =
      i % 3 === 0
        ? `${location.split(",")[0]} ${niche} ${suffix}`
        : `${prefix} ${niche} ${suffix}`;

    const street = GLOBAL_STREETS[(h + i) % GLOBAL_STREETS.length];
    const streetNum = 104 + ((h + i * 37) % 880);
    const hasWebsite = i % 3 !== 1; // ~33% missing websites for strong sales opportunity

    const slug = businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 22);

    const leadScore = hasWebsite
      ? 68 + (h % 24) // 68..91
      : 82 + (h % 16); // 82..97 (hot leads when missing website!)

    const rating = Number((4.2 + (h % 8) * 0.1).toFixed(1));
    const reviewCount = 24 + (h % 260);

    const phone = `+1 (${210 + (h % 700)}) 555-${String(
      1000 + ((h * 13) % 8999)
    ).slice(0, 4)}`;

    const address = `${streetNum} ${street}, ${location}`;

    const recommendedService = !hasWebsite
      ? "Website + SEO + Social Media Package"
      : i % 2 === 0
      ? "Local SEO + Google Ads + Reputation"
      : "CRM + SMS & WhatsApp Booking Automation";

    leads.push({
      id: `gen-${baseSeed}-${i}`,
      businessName,
      category: `${niche} Service`,
      address,
      city: location,
      phone,
      website: hasWebsite ? `https://${slug}.example` : null,
      hasWebsite,
      rating,
      reviewCount,
      leadScore: Math.min(98, leadScore),
      recommendedService,
      serviceSublabel: hasWebsite
        ? "Business appears active and growing"
        : "General Digital Upgrade",
      instagramHandle: slug,
      source,
      queryTag: rawQuery.trim(),
    });
  }

  return leads.sort((a, b) => b.leadScore - a.leadScore);
}

export function generateTechAudit(lead: CrmLead): TechAuditReport {
  const h = hashString(lead.id + lead.businessName);
  const now = new Date().toISOString();

  if (!lead.hasWebsite) {
    return {
      analyzedAt: now,
      cmsPlatform: "No Website Detected",
      mobileScore: 0,
      seoScore: 24 + (h % 15),
      sslEnabled: false,
      hasGoogleAnalytics: false,
      hasMetaPixel: false,
      hasSchemaMarkup: false,
      detectedTools: ["Google Business Profile", "Direct Phone Listing"],
      criticalGaps: [
        `No conversion-ready website found for ${lead.businessName}`,
        "Zero tracking pixels (GA4 / Meta Pixel) for local retargeting",
        `High-intent ${lead.city} searchers bounce to competitors with online booking`,
      ],
      recommendedPitch: `Pitch Turnkey Website + Local SEO + Instant Lead Capture (${lead.recommendedService})`,
      estimatedDealValue: "$2,200 + $950/mo",
    };
  }

  const platforms = [
    "WordPress 6.4 + Elementor",
    "Wix Studio Template",
    "Squarespace 7.1",
    "Custom Static HTML5",
    "GoDaddy Website Builder",
  ];
  const cmsPlatform = platforms[h % platforms.length];
  const mobileScore = 46 + (h % 34);
  const seoScore = 52 + (h % 30);
  const hasMetaPixel = h % 3 === 0;
  const hasSchemaMarkup = h % 4 === 0;

  const detectedTools = [
    cmsPlatform.split(" ")[0],
    "SSL / HTTPS",
    "Google Analytics 4",
  ];
  if (hasMetaPixel) detectedTools.push("Meta Pixel");
  if (hasSchemaMarkup) detectedTools.push("JSON-LD Schema");

  const criticalGaps: string[] = [];
  if (!hasMetaPixel) {
    criticalGaps.push("Missing Meta Pixel — losing warm local website visitors");
  }
  if (!hasSchemaMarkup) {
    criticalGaps.push(
      `Missing LocalBusiness Schema markup for ${lead.category} keywords`
    );
  }
  if (mobileScore < 70) {
    criticalGaps.push(
      `Mobile PageSpeed (${mobileScore}/100) needs Core Web Vitals optimization`
    );
  }
  criticalGaps.push(
    "No automated SMS / WhatsApp instant quote widget above the fold"
  );

  return {
    analyzedAt: now,
    cmsPlatform,
    mobileScore,
    seoScore,
    sslEnabled: true,
    hasGoogleAnalytics: true,
    hasMetaPixel,
    hasSchemaMarkup,
    detectedTools,
    criticalGaps: criticalGaps.slice(0, 3),
    recommendedPitch: `Pitch ${lead.recommendedService} focusing on mobile conversion & local pack rankings.`,
    estimatedDealValue: "$1,450/mo",
  };
}
