import type { Job, WorkMode } from "./types";

interface GreenhouseJob {
  id: number;
  title: string;
  absolute_url: string;
  updated_at?: string;
  first_published?: string;
  location?: { name?: string };
  departments?: Array<{ name?: string }>;
}

interface JobicyJob {
  id: number;
  url: string;
  jobTitle: string;
  companyName: string;
  companyLogo?: string;
  jobIndustry?: string[];
  jobType?: string[];
  jobGeo?: string;
  jobLevel?: string;
  jobExcerpt?: string;
  pubDate?: string;
  annualSalaryMin?: string | number;
  annualSalaryMax?: string | number;
  salaryCurrency?: string;
}

interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  company_logo?: string;
  category?: string;
  tags?: string[];
  job_type?: string;
  publication_date?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
}

export interface LiveJobsFeedResult {
  jobs: Job[];
  sources: string[];
  fetchedAt: string;
}

const LIVE_CACHE_TTL_MS = 10 * 60 * 1000;
const FETCH_TIMEOUT_MS = 6500;
const USER_AGENT = "ConnectLnTalent/1.0 (https://connectln.app)";

let liveCache: {
  data: LiveJobsFeedResult;
  expiresAt: number;
} | null = null;

const GREENHOUSE_BOARDS: Array<{
  token: string;
  company: string;
  defaultDept: string;
}> = [
  { token: "stripe", company: "Stripe", defaultDept: "Engineering" },
  { token: "airbnb", company: "Airbnb", defaultDept: "Product & Engineering" },
  { token: "cloudflare", company: "Cloudflare", defaultDept: "Infrastructure" },
  { token: "datadog", company: "Datadog", defaultDept: "Engineering" },
  { token: "databricks", company: "Databricks", defaultDept: "Data & AI" },
  { token: "coinbase", company: "Coinbase", defaultDept: "Engineering" },
  { token: "figma", company: "Figma", defaultDept: "Product & Design" },
];

const US_INDICATOR_REGEX =
  /(united states|\busa\b|\bu\.s\.a?\b|remote\s*[-–—]?\s*us\b|us\s*[-–—]?\s*remote\b|\b(AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\b|san francisco|new york|nyc|seattle|austin|chicago|boston|los angeles|denver|atlanta|miami|dallas|houston|washington|philadelphia|san jose|palo alto|bellevue|portland|phoenix|charlotte|nashville|raleigh|salt lake city|minneapolis|mountain view|menlo park|culver city|brooklyn|cambridge)/i;

const NON_US_REGEX =
  /(dublin|london|toronto|bengaluru|bangalore|hyderabad|tokyo|singapore|sydney|melbourne|paris|berlin|munich|amsterdam|madrid|barcelona|mexico city|sao paulo|emea|apac|latam|\bindia\b|\buk\b|united kingdom|\bcanada\b|\bgermany\b|\bfrance\b|\bbrazil\b|\bireland\b|\bjapan\b|\baustralia\b|\bpoland\b|\bromania\b|\bcosta rica\b)/i;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&#39;|&apos;/gi, "'")
    .replace(/&rsquo;|&lsquo;/gi, "'")
    .replace(/&rdquo;|&ldquo;/gi, '"')
    .replace(/&ndash;|&mdash;/gi, "–")
    .replace(/&nbsp;/gi, " ");
}

function stripHtmlSummary(html?: string, maxLen = 240): string {
  if (!html) return "";
  const plain = decodeHtmlEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen - 3).trim()}...`;
}

function isUsLocation(rawLoc: string): boolean {
  const loc = rawLoc.trim();
  if (!loc) return false;
  if (US_INDICATOR_REGEX.test(loc)) return true;
  if (NON_US_REGEX.test(loc)) return false;
  return false;
}

function normalizeUsLocation(rawLoc: string): string {
  const loc = rawLoc.trim();
  if (/remote/i.test(loc) && /us|united states/i.test(loc)) {
    return "Remote (USA)";
  }
  const firstSegment = loc.split(";")[0].split("|")[0].trim();
  return firstSegment.length > 52
    ? `${firstSegment.slice(0, 49).trim()}...`
    : firstSegment || "United States";
}

function inferWorkMode(location: string, title = ""): WorkMode {
  const combined = `${location} ${title}`.toLowerCase();
  if (combined.includes("remote")) return "Remote";
  if (combined.includes("hybrid")) return "Hybrid";
  return "Onsite";
}

function inferDepartment(title: string, fallback = "Engineering"): string {
  const t = title.toLowerCase();
  if (/\b(vp|vice president|chief|head of|director)\b/.test(t)) return "Executive";
  if (/\b(security|appsec|infosec|trust|privacy|soc2)\b/.test(t)) return "Security";
  if (/\b(ai|ml|machine learning|llm|data scientist|analytics)\b/.test(t)) return "Data & AI";
  if (/\b(product manager|product lead|design|ux)\b/.test(t)) return "Product";
  if (/\b(people|hr|recruiter|talent|compliance|legal|counsel|payroll)\b/.test(t))
    return "People & Compliance";
  if (/\b(infrastructure|cloud|sre|devops|platform|systems)\b/.test(t))
    return "Infrastructure";
  if (/\b(sales|account executive|solutions|marketing|revenue)\b/.test(t))
    return "Go-To-Market";
  return fallback;
}

function inferSkillsFromText(title: string, extra: string[] = []): string[] {
  const pool: Array<[RegExp, string]> = [
    [/\b(react|frontend|ui)\b/i, "React / TypeScript"],
    [/\b(go|golang)\b/i, "Go"],
    [/\b(rust)\b/i, "Rust"],
    [/\b(python|pytorch)\b/i, "Python"],
    [/\b(kubernetes|k8s|docker)\b/i, "Kubernetes"],
    [/\b(aws|cloud|infra|sre|platform)\b/i, "Cloud Infrastructure"],
    [/\b(ai|ml|llm|generative|machine learning)\b/i, "Applied AI / ML"],
    [/\b(data|sql|spark|lakehouse)\b/i, "Distributed Data"],
    [/\b(security|appsec|trust|risk|fraud|abuse)\b/i, "Security & Risk"],
    [/\b(payments|treasury|fintech|billing|financial)\b/i, "FinTech Systems"],
    [/\b(product|strategy)\b/i, "Product Strategy"],
    [/\b(ios|android|mobile)\b/i, "Mobile Systems"],
  ];

  const found = new Set<string>(extra.map((s) => s.trim()).filter(Boolean));
  for (const [rx, label] of pool) {
    if (rx.test(title) && found.size < 5) {
      found.add(label);
    }
  }
  if (found.size === 0) {
    found.add("USA Enterprise");
    found.add("Cross-Functional");
  }
  return Array.from(found).slice(0, 5);
}

function inferExperienceRange(title: string): [number, number] {
  const t = title.toLowerCase();
  if (/\b(vp|vice president|chief|director)\b/.test(t)) return [10, 16];
  if (/\b(principal|distinguished|fellow|staff)\b/.test(t)) return [8, 13];
  if (/\b(senior|sr\.|lead|manager)\b/.test(t)) return [5, 9];
  return [3, 6];
}

function parseUsdFromText(raw?: string): { min: number; max: number; disclosed: boolean } {
  if (!raw) return { min: 0, max: 0, disclosed: false };
  const matches = Array.from(
    raw.matchAll(/\$?\s*(\d{2,3})(?:,(\d{3}))?\s*(k)?/gi)
  );
  const amounts: number[] = [];
  for (const m of matches) {
    let val = Number(`${m[1]}${m[2] || ""}`);
    if (m[3] || val < 1000) {
      if (val < 1000) val *= 1000;
    }
    if (val >= 35000 && val <= 900000) {
      amounts.push(val);
    }
  }
  if (amounts.length === 0) return { min: 0, max: 0, disclosed: false };
  const min = Math.min(...amounts);
  const max = Math.max(...amounts);
  return { min, max, disclosed: true };
}

async function fetchGreenhouseBoard(spec: {
  token: string;
  company: string;
  defaultDept: string;
}): Promise<Job[]> {
  const res = await fetch(
    `https://boards-api.greenhouse.io/v1/boards/${spec.token}/jobs`,
    {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
    }
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { jobs?: GreenhouseJob[] };
  const rawJobs = Array.isArray(data.jobs) ? data.jobs : [];

  const usJobs = rawJobs.filter((j) => isUsLocation(j.location?.name || ""));
  const selected = usJobs.slice(0, 14);

  return selected.map((j) => {
    const cleanTitle = decodeHtmlEntities(j.title || "Open Role").trim();
    const normLoc = normalizeUsLocation(j.location?.name || "United States");
    const dept = inferDepartment(cleanTitle, spec.defaultDept);
    const [expMin, expMax] = inferExperienceRange(cleanTitle);

    return {
      id: `gh-${spec.token}-${j.id}`,
      title: cleanTitle,
      company: spec.company,
      department: dept,
      location: normLoc,
      workMode: inferWorkMode(normLoc, cleanTitle),
      experienceMin: expMin,
      experienceMax: expMax,
      salaryMinUsd: 0,
      salaryMaxUsd: 0,
      salaryDisclosed: false,
      equitySignOnAvailable: true,
      urgent: false,
      skills: inferSkillsFromText(cleanTitle, [spec.company, dept]),
      description: `Live open US position at ${spec.company} (${normLoc}). Apply directly on the official ${spec.company} careers portal for full compensation bands and team details.`,
      responsibilities: [
        `Direct ${normLoc} opening on ${spec.company}'s live Greenhouse careers board`,
        "Apply directly via employer portal with optional ATS tracking in ConnectLn",
      ],
      postedAt: j.updated_at || j.first_published || new Date().toISOString(),
      status: "Active",
      applyUrl: j.absolute_url,
      source: "Greenhouse Live",
      isLive: true,
    };
  });
}

async function fetchJobicyUsJobs(): Promise<Job[]> {
  const res = await fetch(
    "https://jobicy.com/api/v2/remote-jobs?geo=usa&count=30",
    {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
    }
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { jobs?: JobicyJob[] };
  const rawJobs = Array.isArray(data.jobs) ? data.jobs : [];

  return rawJobs
    .filter((j) => Boolean(j.jobTitle && j.companyName && j.url))
    .map((j) => {
      const title = decodeHtmlEntities(j.jobTitle).trim();
      const company = decodeHtmlEntities(j.companyName).trim();
      const sMin = Number(j.annualSalaryMin || 0);
      const sMax = Number(j.annualSalaryMax || 0);
      const disclosed =
        Number.isFinite(sMin) &&
        Number.isFinite(sMax) &&
        (sMin > 0 || sMax > 0) &&
        (!j.salaryCurrency || j.salaryCurrency.toUpperCase() === "USD");
      const [expMin, expMax] = inferExperienceRange(title);
      const industryTags = (j.jobIndustry || [])
        .map((x) => decodeHtmlEntities(x))
        .filter(Boolean);

      return {
        id: `jobicy-${j.id}`,
        title,
        company,
        department: inferDepartment(title, industryTags[0] || "Engineering"),
        location: "Remote (USA)",
        workMode: "Remote",
        experienceMin: expMin,
        experienceMax: expMax,
        salaryMinUsd: disclosed ? Math.max(0, Math.round(sMin || sMax)) : 0,
        salaryMaxUsd: disclosed ? Math.max(0, Math.round(sMax || sMin)) : 0,
        salaryDisclosed: disclosed,
        equitySignOnAvailable: false,
        urgent: false,
        skills: inferSkillsFromText(title, industryTags),
        description:
          stripHtmlSummary(j.jobExcerpt) ||
          `Live USA remote opening at ${company}.`,
        responsibilities: [
          "Live USA remote listing sourced via Jobicy public feed",
          "Apply directly on the employer listing link",
        ],
        postedAt: j.pubDate
          ? new Date(j.pubDate).toISOString()
          : new Date().toISOString(),
        status: "Active",
        applyUrl: j.url,
        source: "Jobicy USA",
        companyLogo: j.companyLogo,
        isLive: true,
      };
    });
}

async function fetchRemotiveUsJobs(): Promise<Job[]> {
  const res = await fetch(
    "https://remotive.com/api/remote-jobs?limit=40",
    {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
    }
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { jobs?: RemotiveJob[] };
  const rawJobs = Array.isArray(data.jobs) ? data.jobs : [];

  const usEligible = rawJobs.filter((j) => {
    const loc = (j.candidate_required_location || "").trim();
    if (!loc) return true;
    return /usa|united states|\bus\b|worldwide|americas|north america/i.test(
      loc
    );
  });

  return usEligible.slice(0, 24).map((j) => {
    const title = decodeHtmlEntities(j.title || "Remote Role").trim();
    const company = decodeHtmlEntities(j.company_name || "Company").trim();
    const parsedSal = parseUsdFromText(j.salary);
    const [expMin, expMax] = inferExperienceRange(title);
    const cleanCategory = j.category
      ? decodeHtmlEntities(j.category)
      : "Engineering";

    return {
      id: `remotive-${j.id}`,
      title,
      company,
      department: inferDepartment(title, cleanCategory),
      location: "Remote (USA)",
      workMode: "Remote",
      experienceMin: expMin,
      experienceMax: expMax,
      salaryMinUsd: parsedSal.min,
      salaryMaxUsd: parsedSal.max,
      salaryDisclosed: parsedSal.disclosed,
      equitySignOnAvailable: false,
      urgent: false,
      skills: inferSkillsFromText(title, j.tags || []),
      description:
        stripHtmlSummary(j.description) ||
        `Live remote US-eligible position at ${company}.`,
      responsibilities: [
        "Live US-eligible role sourced from Remotive public feed",
        "Submit directly through the linked employer posting",
      ],
      postedAt: j.publication_date
        ? new Date(j.publication_date).toISOString()
        : new Date().toISOString(),
      status: "Active",
      applyUrl: j.url,
      source: "Remotive USA",
      companyLogo: j.company_logo,
      isLive: true,
    };
  });
}

function roundRobinInterleave(groups: Job[][]): Job[] {
  const seen = new Set<string>();
  const merged: Job[] = [];
  let idx = 0;
  let remaining = true;

  while (remaining) {
    remaining = false;
    for (const group of groups) {
      if (idx < group.length) {
        remaining = true;
        const job = group[idx];
        const key = `${job.company.toLowerCase()}::${job.title.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(job);
        }
      }
    }
    idx++;
  }
  return merged;
}

export async function fetchLiveUsJobs(options?: {
  forceRefresh?: boolean;
}): Promise<LiveJobsFeedResult> {
  const now = Date.now();
  if (!options?.forceRefresh && liveCache && liveCache.expiresAt > now) {
    return liveCache.data;
  }

  const tasks = [
    ...GREENHOUSE_BOARDS.map((b) => fetchGreenhouseBoard(b)),
    fetchJobicyUsJobs(),
    fetchRemotiveUsJobs(),
  ];

  const settled = await Promise.allSettled(tasks);
  const groups: Job[][] = settled
    .filter(
      (r): r is PromiseFulfilledResult<Job[]> =>
        r.status === "fulfilled" && Array.isArray(r.value) && r.value.length > 0
    )
    .map((r) => r.value);

  const jobs = roundRobinInterleave(groups);
  const sources = Array.from(
    new Set(jobs.map((j) => j.source).filter((s): s is string => Boolean(s)))
  );

  const result: LiveJobsFeedResult = {
    jobs,
    sources,
    fetchedAt: new Date().toISOString(),
  };

  if (jobs.length > 0) {
    liveCache = {
      data: result,
      expiresAt: now + LIVE_CACHE_TTL_MS,
    };
  }

  return result;
}
