import fs from "fs/promises";
import os from "os";
import path from "path";
import type { ConnectLnDatabase, DomainRecord, SiteMonitor } from "./types";

const PRIMARY_DATA_DIR = path.join(process.cwd(), ".data");
const PRIMARY_FILE = path.join(PRIMARY_DATA_DIR, "connectln-pulse.json");
const FALLBACK_FILE = path.join(os.tmpdir(), "connectln-pulse.json");

function createSeedSites(now: string): SiteMonitor[] {
  return [
    {
      id: "site-local-markets",
      url: "http://localhost:3016/login",
      sublabel: "ConnectLn Markets Auth Portal (Local)",
      projectTag: "ConnectLn Markets",
      status: "up",
      httpStatus: null,
      checkSource: "SEED",
      latencyMs: 24,
      uptime24h: 100,
      uptime30d: 100,
      sslDaysRemaining: 0,
      sslDaysLeft: null,
      sslIssuer: "Plain HTTP (Local)",
      sslValidTo: null,
      speedScore: 100,
      seoScore: 92,
      a11yScore: 100,
      brokenLinksCount: 0,
      brokenLinks: [],
      recommendations: [
        "Run Live Check to probe local ecosystem port 3016 (/login).",
      ],
      lastCheckedAt: now,
      latencyHistory: [28, 25, 22, 26, 23, 25, 24],
    },
    {
      id: "site-local-talent",
      url: "http://localhost:3012",
      sublabel: "ConnectLn Talent Screening Hub (Local)",
      projectTag: "ConnectLn Talent",
      status: "up",
      httpStatus: null,
      checkSource: "SEED",
      latencyMs: 32,
      uptime24h: 100,
      uptime30d: 100,
      sslDaysRemaining: 0,
      sslDaysLeft: null,
      sslIssuer: "Plain HTTP (Local)",
      sslValidTo: null,
      speedScore: 98,
      seoScore: 95,
      a11yScore: 96,
      brokenLinksCount: 0,
      brokenLinks: [],
      recommendations: [
        "Run Live Check to verify local ecosystem service on port 3012.",
      ],
      lastCheckedAt: now,
      latencyHistory: [36, 33, 30, 35, 31, 34, 32],
    },
    {
      id: "site-local-fit",
      url: "http://localhost:3014",
      sublabel: "ConnectLn Fit Performance Portal (Local)",
      projectTag: "ConnectLn Fit",
      status: "up",
      httpStatus: null,
      checkSource: "SEED",
      latencyMs: 29,
      uptime24h: 100,
      uptime30d: 100,
      sslDaysRemaining: 0,
      sslDaysLeft: null,
      sslIssuer: "Plain HTTP (Local)",
      sslValidTo: null,
      speedScore: 99,
      seoScore: 97,
      a11yScore: 94,
      brokenLinksCount: 0,
      brokenLinks: [],
      recommendations: [
        "Run Live Check to verify local ecosystem service on port 3014.",
      ],
      lastCheckedAt: now,
      latencyHistory: [33, 30, 28, 31, 27, 30, 29],
    },
    {
      id: "site-github",
      url: "https://github.com",
      sublabel: "Source Control & CI/CD Upstream",
      projectTag: "Core Infrastructure",
      status: "up",
      httpStatus: null,
      checkSource: "SEED",
      latencyMs: 88,
      uptime24h: 100,
      uptime30d: 99.98,
      sslDaysRemaining: 90,
      sslDaysLeft: 90,
      sslIssuer: "Sectigo Public Server Authentication",
      sslValidTo: null,
      speedScore: 96,
      seoScore: 98,
      a11yScore: 97,
      brokenLinksCount: 0,
      brokenLinks: [],
      recommendations: [
        "Run Live Check to fetch live HTTP status, TTFB latency, and TLS cert expiry.",
      ],
      lastCheckedAt: now,
      latencyHistory: [92, 85, 90, 86, 89, 84, 88],
    },
    {
      id: "site-cloudflare",
      url: "https://cloudflare.com",
      sublabel: "Global Edge DNS & WAF Backbone",
      projectTag: "Edge & Security",
      status: "up",
      httpStatus: null,
      checkSource: "SEED",
      latencyMs: 64,
      uptime24h: 100,
      uptime30d: 100,
      sslDaysRemaining: 90,
      sslDaysLeft: 90,
      sslIssuer: "Google Trust Services",
      sslValidTo: null,
      speedScore: 98,
      seoScore: 99,
      a11yScore: 96,
      brokenLinksCount: 0,
      brokenLinks: [],
      recommendations: [
        "Run Live Check to measure live edge latency and inspect live TLS certificate.",
      ],
      lastCheckedAt: now,
      latencyHistory: [68, 62, 65, 61, 66, 63, 64],
    },
    {
      id: "site-nextjs",
      url: "https://nextjs.org",
      sublabel: "App Router Framework & Docs Origin",
      projectTag: "Platform Stack",
      status: "up",
      httpStatus: null,
      checkSource: "SEED",
      latencyMs: 72,
      uptime24h: 100,
      uptime30d: 100,
      sslDaysRemaining: 90,
      sslDaysLeft: 90,
      sslIssuer: "Let's Encrypt",
      sslValidTo: null,
      speedScore: 99,
      seoScore: 100,
      a11yScore: 98,
      brokenLinksCount: 0,
      brokenLinks: [],
      recommendations: [
        "Run Live Check to inspect live HTTP response and TLS certificate chain.",
      ],
      lastCheckedAt: now,
      latencyHistory: [77, 70, 74, 69, 73, 71, 72],
    },
  ];
}

function createSeedDomains(): DomainRecord[] {
  return [
    {
      id: "dom-github-com",
      domain: "github.com",
      expiresAt: "2027-10-09",
      daysRemaining: 317,
      registrar: "MarkMonitor Inc.",
      dnsHost: "NSOne / AWS Route 53",
      autoRenew: true,
      linkedSiteCount: 1,
      checkSource: "SEED",
      aRecords: [],
      mxRecords: [],
      nsRecords: [],
      sslDaysLeft: null,
      sslIssuer: null,
      sslValidTo: null,
      lastVerifiedAt: null,
    },
    {
      id: "dom-cloudflare-com",
      domain: "cloudflare.com",
      expiresAt: "2027-06-21",
      daysRemaining: 207,
      registrar: "Cloudflare, Inc.",
      dnsHost: "Cloudflare DNS",
      autoRenew: true,
      linkedSiteCount: 1,
      checkSource: "SEED",
      aRecords: [],
      mxRecords: [],
      nsRecords: [],
      sslDaysLeft: null,
      sslIssuer: null,
      sslValidTo: null,
      lastVerifiedAt: null,
    },
    {
      id: "dom-vercel-com",
      domain: "vercel.com",
      expiresAt: "2027-08-14",
      daysRemaining: 261,
      registrar: "MarkMonitor Inc.",
      dnsHost: "Vercel Edge DNS",
      autoRenew: true,
      linkedSiteCount: 1,
      checkSource: "SEED",
      aRecords: [],
      mxRecords: [],
      nsRecords: [],
      sslDaysLeft: null,
      sslIssuer: null,
      sslValidTo: null,
      lastVerifiedAt: null,
    },
    {
      id: "dom-nextjs-org",
      domain: "nextjs.org",
      expiresAt: "2027-09-18",
      daysRemaining: 296,
      registrar: "GoDaddy.com, LLC",
      dnsHost: "Vercel Edge DNS",
      autoRenew: true,
      linkedSiteCount: 1,
      checkSource: "SEED",
      aRecords: [],
      mxRecords: [],
      nsRecords: [],
      sslDaysLeft: null,
      sslIssuer: null,
      sslValidTo: null,
      lastVerifiedAt: null,
    },
  ];
}

function createSeedDatabase(): ConnectLnDatabase {
  const now = new Date().toISOString();

  return {
    lastGlobalCheckAt: now,
    sites: createSeedSites(now),
    domains: createSeedDomains(),
    projects: [
      {
        id: "proj-1",
        name: "ConnectLn Pulse Control Center",
        client: "ConnectLn Ecosystem",
        domainUrl: "http://localhost:3020",
        stage: "Live",
        progress: 98,
        launchReadiness: "Ready",
        lead: "Marcus Vance",
        targetLaunch: "2026-11-30",
        summary: "Unified live HTTP/TLS/DNS telemetry, SSL watch, and ecosystem operations.",
      },
      {
        id: "proj-2",
        name: "ConnectLn Talent AI Screening",
        client: "ConnectLn Talent",
        domainUrl: "http://localhost:3012",
        stage: "QA & Audit",
        progress: 88,
        launchReadiness: "Needs Fixes",
        lead: "Elena Rostova",
        targetLaunch: "2026-12-03",
        summary: "Live endpoint probing on local ecosystem port 3012 and recruiter webhook retries.",
      },
      {
        id: "proj-3",
        name: "ConnectLn Fit Training Hub",
        client: "ConnectLn Fit",
        domainUrl: "http://localhost:3014",
        stage: "Building",
        progress: 78,
        launchReadiness: "In Progress",
        lead: "Devon Brooks",
        targetLaunch: "2026-12-10",
        summary: "Performance coaching portal wired into live local HTTP health checks.",
      },
      {
        id: "proj-4",
        name: "ConnectLn Markets Auth Portal",
        client: "ConnectLn Markets",
        domainUrl: "http://localhost:3016/login",
        stage: "QA & Audit",
        progress: 91,
        launchReadiness: "Ready",
        lead: "Claire Bennett",
        targetLaunch: "2026-12-05",
        summary: "Verify /login endpoint responds cleanly without unexpected redirect loops.",
      },
    ],
    logs: [
      {
        id: "log-1",
        date: "2026-11-26",
        author: "Marcus Vance",
        category: "Infra",
        project: "connectln-pulse",
        summary: "Upgraded telemetry engine to real live HTTP fetch, node:tls certificate inspection, and node:dns lookups.",
        impactMetric: "Live HTTP/TLS/DNS",
        createdAt: "2026-11-26T14:20:00Z",
      },
      {
        id: "log-2",
        date: "2026-11-26",
        author: "Elena Rostova",
        category: "Fix",
        project: "http://localhost:3016/login",
        summary: "Configured SSRF-guarded local ecosystem allowlist for ports 3011-3025.",
        impactMetric: "Ports 3011-3025",
        createdAt: "2026-11-26T11:05:00Z",
      },
      {
        id: "log-3",
        date: "2026-11-25",
        author: "Claire Bennett",
        category: "Ship",
        project: "https://cloudflare.com",
        summary: "Enabled live A, MX, NS record verification and SSL expiry tracking on Domains table.",
        impactMetric: "4 root domains",
        createdAt: "2026-11-25T18:45:00Z",
      },
    ],
    tasks: [
      {
        id: "task-1",
        title: "Verify live HTTP 200 & TLS cert status across upstream dependencies",
        project: "ConnectLn Ecosystem",
        priority: "Urgent",
        status: "In Progress",
        dueDate: "2026-11-27",
        assignee: "Elena Rostova",
      },
      {
        id: "task-2",
        title: "Audit DNS A/MX/NS propagation for github.com, cloudflare.com, vercel.com, nextjs.org",
        project: "Core Infrastructure",
        priority: "High",
        status: "Todo",
        dueDate: "2026-11-27",
        assignee: "Marcus Vance",
      },
      {
        id: "task-3",
        title: "Confirm local ConnectLn Markets /login (port 3016) probe health",
        project: "ConnectLn Markets",
        priority: "High",
        status: "Todo",
        dueDate: "2026-11-28",
        assignee: "Marcus Vance",
      },
      {
        id: "task-4",
        title: "Review SSL warning window threshold (30 days) in Admin settings",
        project: "ConnectLn Security",
        priority: "Medium",
        status: "Done",
        dueDate: "2026-11-25",
        assignee: "Claire Bennett",
      },
    ],
    prospects: [
      {
        id: "pros-1",
        company: "Northstar Logistics Group",
        contactName: "Daniel Mercer",
        website: "northstarlogistics.com",
        stage: "Proposal",
        dealValueUsd: 14800,
        auditNote: "Enterprise fleet dispatch portal; pitched ConnectLn Mobility + 99.99% uptime SLA.",
        nextFollowUp: "2026-11-28",
      },
      {
        id: "pros-2",
        company: "Atlantic Harbor Freight",
        contactName: "Rachel Donovan",
        website: "atlanticharbor.io",
        stage: "Audit Call",
        dealValueUsd: 18500,
        auditNote: "Legacy CMS running 2.1s TTFB; proposed Next.js global edge rebuild on ConnectLn Cloud.",
        nextFollowUp: "2026-11-29",
      },
      {
        id: "pros-3",
        company: "Pacific Crest Dental",
        contactName: "Dr. Hannah Cole",
        website: "pacificcrestdental.com",
        stage: "Outreach Sent",
        dealValueUsd: 7200,
        auditNote: "Sent Lighthouse Speed & multi-location SEO teardown video via ConnectLn Leads.",
        nextFollowUp: "2026-11-30",
      },
    ],
    campaigns: [
      {
        id: "camp-1",
        name: "ConnectLn Leads Lighthouse Teardown Sequence",
        channel: "Cold Email",
        status: "Active",
        leadsGenerated: 46,
        conversionRate: 15.4,
        monthlySpendUsd: 420,
        targetAudience: "US & Global B2B SaaS Founders with Speed < 75",
      },
      {
        id: "camp-2",
        name: "Enterprise Case Studies: Sub-50ms Edge Builds",
        channel: "LinkedIn",
        status: "Active",
        leadsGenerated: 31,
        conversionRate: 19.2,
        monthlySpendUsd: 0,
        targetAudience: "VP Engineering & CTOs across North America & EU",
      },
    ],
    admin: {
      latencyAlertMs: 800,
      uptimeAlertThreshold: 99.0,
      sslWarningDays: 30,
      pingIntervalSeconds: 60,
      slackWebhookUrl: "https://hooks.slack.com/services/T00CONNECTLN/B00PULSE/alerts",
      pagerEmail: "admin@connectln.app",
      autoAuditBrokenLinks: true,
    },
    notifications: [
      {
        id: "notif-1",
        title: "Live HTTP, TLS & DNS Engine Ready",
        detail: "Click 'Run Live Check' on Sites or Domains to probe real endpoints, TLS certs, and DNS records.",
        severity: "info",
        timestamp: "Just now",
        read: false,
        href: "/sites",
      },
      {
        id: "notif-2",
        title: "Local Ecosystem Allowlist Active",
        detail: "Ports http://localhost:3011-3025 enabled for local ConnectLn service monitoring.",
        severity: "info",
        timestamp: "5m ago",
        read: false,
        href: "/sites",
      },
    ],
  };
}

const LEGACY_SITE_IDS = new Set([
  "site-pulse",
  "site-talent",
  "site-keepsake",
  "site-fit",
  "site-markets",
  "site-index",
  "site-motors",
  "site-social",
  "site-services",
  "site-studio",
  "site-shield",
  "site-leads",
  "site-mobility",
  "site-venues",
  "site-fetch",
]);

const LEGACY_DOMAIN_IDS = new Set([
  "dom-connectln-app",
  "dom-conectln-com",
  "dom-connectln-io",
  "dom-connectln-cloud",
  "dom-connectln-ai",
]);

function isLegacyFakeSite(site: SiteMonitor): boolean {
  if (LEGACY_SITE_IDS.has(site.id)) return true;
  const lower = site.url.toLowerCase();
  return lower.includes(".connectln.app");
}

function isLegacyFakeDomain(dom: DomainRecord): boolean {
  if (LEGACY_DOMAIN_IDS.has(dom.id)) return true;
  const lower = dom.domain.toLowerCase();
  return (
    lower === "connectln.app" ||
    lower === "conectln.com" ||
    lower === "connectln.io" ||
    lower === "connectln.cloud" ||
    lower === "connectln.ai"
  );
}

function migrateDatabase(db: ConnectLnDatabase): { db: ConnectLnDatabase; changed: boolean } {
  let changed = false;
  const now = new Date().toISOString();
  const seedSites = createSeedSites(now);
  const seedDomains = createSeedDomains();

  const hasLegacySites = db.sites.some(isLegacyFakeSite);
  let nextSites = db.sites.filter((s) => !isLegacyFakeSite(s));
  if (hasLegacySites) {
    changed = true;
  }

  const existingUrls = new Set(nextSites.map((s) => s.url.toLowerCase()));
  for (const seedSite of seedSites) {
    if (!existingUrls.has(seedSite.url.toLowerCase())) {
      nextSites.push(seedSite);
      existingUrls.add(seedSite.url.toLowerCase());
      changed = true;
    }
  }

  nextSites = nextSites.map((site) => {
    if (!site.checkSource) {
      changed = true;
      return {
        ...site,
        checkSource: "SEED",
        sslDaysLeft: site.sslDaysLeft ?? site.sslDaysRemaining,
      };
    }
    return site;
  });

  const currentDomains = Array.isArray(db.domains) ? db.domains : [];
  const hasLegacyDomains = currentDomains.some(isLegacyFakeDomain);
  let nextDomains = currentDomains.filter((d) => !isLegacyFakeDomain(d));
  if (hasLegacyDomains) {
    changed = true;
  }

  const existingDomainNames = new Set(nextDomains.map((d) => d.domain.toLowerCase()));
  for (const seedDom of seedDomains) {
    if (!existingDomainNames.has(seedDom.domain.toLowerCase())) {
      nextDomains.push(seedDom);
      existingDomainNames.add(seedDom.domain.toLowerCase());
      changed = true;
    }
  }

  nextDomains = nextDomains.map((dom) => {
    if (!dom.checkSource) {
      changed = true;
      return {
        ...dom,
        checkSource: "SEED",
        aRecords: dom.aRecords ?? [],
        mxRecords: dom.mxRecords ?? [],
        nsRecords: dom.nsRecords ?? [],
      };
    }
    return dom;
  });

  if (!changed) {
    return { db, changed: false };
  }

  return {
    db: {
      ...db,
      sites: nextSites,
      domains: nextDomains,
    },
    changed: true,
  };
}

let activePathPromise: Promise<string> | null = null;

async function resolveStoragePath(): Promise<string> {
  if (activePathPromise) return activePathPromise;

  activePathPromise = (async () => {
    try {
      await fs.mkdir(PRIMARY_DATA_DIR, { recursive: true });
      const testFile = path.join(PRIMARY_DATA_DIR, ".write-check");
      await fs.writeFile(testFile, "ok", "utf8");
      await fs.unlink(testFile).catch(() => {});
      return PRIMARY_FILE;
    } catch {
      return FALLBACK_FILE;
    }
  })();

  return activePathPromise;
}

export async function readDatabase(): Promise<ConnectLnDatabase> {
  const filePath = await resolveStoragePath();
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as ConnectLnDatabase;
    if (!parsed || !Array.isArray(parsed.sites)) {
      throw new Error("Invalid database format");
    }
    const migrated = migrateDatabase(parsed);
    if (migrated.changed) {
      await writeDatabase(migrated.db);
    }
    return migrated.db;
  } catch {
    const seed = createSeedDatabase();
    await writeDatabase(seed);
    return seed;
  }
}

export async function writeDatabase(db: ConnectLnDatabase): Promise<void> {
  const filePath = await resolveStoragePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(db, null, 2), "utf8");
}

export async function updateDatabase(
  mutator: (db: ConnectLnDatabase) => ConnectLnDatabase | void
): Promise<ConnectLnDatabase> {
  const current = await readDatabase();
  const maybeNext = mutator(current);
  const next = maybeNext ?? current;
  await writeDatabase(next);
  return next;
}
