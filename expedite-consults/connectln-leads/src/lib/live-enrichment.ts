import { lookup, resolveMx, resolveTxt } from "node:dns/promises";
import net from "node:net";
import type { AuditSource, MxRecordInfo } from "./types";

const USER_AGENT = "ConnectLnLeadGen/1.0 (https://connectln.app)";
const REQUEST_TIMEOUT_MS = 5500;
const OSM_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_HTML_BYTES = 262_144;

export interface LiveDomainAuditResult {
  ok: boolean;
  blocked?: boolean;
  error?: string;
  auditSource: AuditSource;
  domain: string;
  title: string | null;
  description: string | null;
  httpStatus: number | null;
  latencyMs: number | null;
  sslEnabled: boolean;
  hasGoogleAnalytics: boolean;
  hasMetaPixel: boolean;
  hasSchemaMarkup: boolean;
  techStack: string[];
  mxRecords: MxRecordInfo[];
  mailProvider: string | null;
  hasSpf: boolean;
  hasDmarc: boolean;
  score: number;
  recommendations: string[];
}

export interface OsmLiveBusiness {
  osmId: string;
  name: string;
  address: string;
  city: string;
  website: string | null;
  phone: string | null;
  category: string;
  isLive: true;
  source: "OSM_LIVE";
}

interface OsmCacheEntry {
  expiresAt: number;
  results: OsmLiveBusiness[];
}

const osmMemoryCache = new Map<string, OsmCacheEntry>();

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split(".").map((segment) => Number(segment));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;

  // 0.0.0.0/8 ("this" network)
  if (a === 0) return true;
  // 10.0.0.0/8 (RFC1918)
  if (a === 10) return true;
  // 100.64.0.0/10 (CGNAT)
  if (a === 100 && b >= 64 && b <= 127) return true;
  // 127.0.0.0/8 (loopback)
  if (a === 127) return true;
  // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 (RFC1918)
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.0.0.0/24 (IETF protocol assignments)
  if (a === 192 && b === 0 && parts[2] === 0) return true;
  // 192.168.0.0/16 (RFC1918)
  if (a === 192 && b === 168) return true;
  // 198.18.0.0/15 (benchmarking)
  if (a === 198 && (b === 18 || b === 19)) return true;
  // 224.0.0.0/4 (multicast) & 240.0.0.0/4 (reserved/broadcast)
  if (a >= 224) return true;

  return false;
}

function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const ipVersion = net.isIP(ip);
  if (ipVersion === 4) {
    return isPrivateOrReservedIpv4(ip);
  }
  if (ipVersion === 6) {
    if (ip === "::" || ip === "::1") return true;
    // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1
    if (ip.startsWith("::ffff:")) {
      const mapped = ip.slice("::ffff:".length);
      if (net.isIP(mapped) === 4) {
        return isPrivateOrReservedIpv4(mapped);
      }
      const hexMatch = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
      if (hexMatch) {
        const hi = parseInt(hexMatch[1], 16);
        const lo = parseInt(hexMatch[2], 16);
        const v4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
        return isPrivateOrReservedIpv4(v4);
      }
      return true;
    }
    // fc00::/7 Unique local addresses (fc00..fdff)
    const firstWord = parseInt(ip.split(":")[0] || "0", 16);
    if (!Number.isNaN(firstWord)) {
      if ((firstWord & 0xfe00) === 0xfc00) return true; // fc00::/7
      if ((firstWord & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
      if ((firstWord & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    }
    return false;
  }
  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/\.+$/, "");
  if (!h) return true;

  if (
    h === "localhost" ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h === "[::1]" ||
    h.endsWith(".localhost") ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h.endsWith(".arpa")
  ) {
    return true;
  }

  const unbracketed = h.replace(/^\[|\]$/g, "");
  if (net.isIP(unbracketed) !== 0) {
    return isPrivateOrReservedIp(unbracketed);
  }

  return false;
}

interface TargetValidationResult {
  valid: boolean;
  blocked?: boolean;
  error?: string;
  hostname: string;
  dnsDomain: string;
  url: URL | null;
}

async function validateTargetUrl(rawInput: string): Promise<TargetValidationResult> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: "Please provide a valid domain or website URL.",
      hostname: "",
      dnsDomain: "",
      url: null,
    };
  }

  // Reject explicit non-http(s) schemes
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return {
      valid: false,
      blocked: true,
      error: "Only http:// and https:// URLs are permitted.",
      hostname: "",
      dnsDomain: "",
      url: null,
    };
  }

  // Reject javascript:, data:, file:, etc.
  if (/^(javascript|data|file|ftp|gopher):/i.test(trimmed)) {
    return {
      valid: false,
      blocked: true,
      error: "Only http:// and https:// domains are permitted.",
      hostname: "",
      dnsDomain: "",
      url: null,
    };
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      valid: false,
      error: "Invalid domain or URL format.",
      hostname: "",
      dnsDomain: "",
      url: null,
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      valid: false,
      blocked: true,
      error: "Only http:// and https:// protocols are permitted.",
      hostname: "",
      dnsDomain: "",
      url: null,
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      blocked: true,
      error: "URLs with embedded credentials are not permitted.",
      hostname: "",
      dnsDomain: "",
      url: null,
    };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (isBlockedHostname(hostname)) {
    return {
      valid: false,
      blocked: true,
      error: `Target "${hostname}" is blocked by SSRF security policy (private/loopback/internal host).`,
      hostname,
      dnsDomain: hostname,
      url: null,
    };
  }

  // Resolve DNS A/AAAA records to verify the target does not point to a private/loopback IP
  try {
    const records = await lookup(hostname, { all: true, verbatim: true });
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return {
          valid: false,
          blocked: true,
          error: `Resolved IP (${rec.address}) for "${hostname}" is blocked by SSRF security policy.`,
          hostname,
          dnsDomain: hostname.replace(/^www\./i, ""),
          url: null,
        };
      }
    }
  } catch {
    // Domain may not resolve (e.g. .example demo domains or offline); let live fetch/DNS checks handle fallback
  }

  return {
    valid: true,
    hostname,
    dnsDomain: hostname.replace(/^www\./i, ""),
    url: parsed,
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 65536
        ? String.fromCharCode(code)
        : "";
    });
}

function stripTagsAndClean(raw: string): string {
  const withoutTags = raw.replace(/<[^>]*>/g, " ");
  return decodeHtmlEntities(withoutTags).replace(/\s+/g, " ").trim();
}

function extractTitle(html: string): string | null {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match?.[1]) return null;
  const cleaned = stripTagsAndClean(match[1]);
  return cleaned ? cleaned.slice(0, 180) : null;
}

function extractMetaDescription(html: string): string | null {
  const metaTags = html.match(/<meta\s+[^>]*>/gi) || [];
  for (const tag of metaTags) {
    const isDescription =
      /\bname\s*=\s*["']description["']/i.test(tag) ||
      /\bproperty\s*=\s*["']og:description["']/i.test(tag);
    if (!isDescription) continue;

    const contentMatch = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const rawContent = contentMatch?.[1] ?? contentMatch?.[2] ?? contentMatch?.[3];
    if (rawContent) {
      const cleaned = stripTagsAndClean(rawContent);
      if (cleaned) return cleaned.slice(0, 280);
    }
  }
  return null;
}

function detectTechStack(
  html: string,
  headers: Headers
): {
  techStack: string[];
  hasGoogleAnalytics: boolean;
  hasMetaPixel: boolean;
  hasSchemaMarkup: boolean;
} {
  const detected = new Set<string>();
  const lowerHtml = html.toLowerCase();
  const serverHeader = (headers.get("server") || "").toLowerCase();
  const poweredBy = (headers.get("x-powered-by") || "").toLowerCase();
  const hasCfRay = headers.has("cf-ray") || headers.has("cf-cache-status");
  const hasNextHeader =
    headers.has("x-nextjs-cache") ||
    headers.has("x-vercel-id") ||
    poweredBy.includes("next.js");

  if (
    hasNextHeader ||
    lowerHtml.includes("/_next/static") ||
    lowerHtml.includes("__next_data__")
  ) {
    detected.add("Next.js");
  }

  if (
    detected.has("Next.js") ||
    lowerHtml.includes("data-reactroot") ||
    lowerHtml.includes("react-dom") ||
    lowerHtml.includes("react.production.min.js") ||
    lowerHtml.includes("__react")
  ) {
    detected.add("React");
  }

  if (
    lowerHtml.includes("cdn.shopify.com") ||
    lowerHtml.includes("shopify.theme") ||
    headers.has("x-shopify-stage") ||
    lowerHtml.includes("myshopify.com")
  ) {
    detected.add("Shopify");
  }

  if (
    lowerHtml.includes("/wp-content/") ||
    lowerHtml.includes("/wp-includes/") ||
    /name=["']generator["'][^>]*wordpress/i.test(html) ||
    headers.has("x-pingback")
  ) {
    detected.add("WordPress");
  }

  if (
    lowerHtml.includes("data-wf-domain") ||
    lowerHtml.includes("data-wf-page") ||
    lowerHtml.includes("website-files.com") ||
    /name=["']generator["'][^>]*webflow/i.test(html)
  ) {
    detected.add("Webflow");
  }

  if (
    hasCfRay ||
    serverHeader.includes("cloudflare") ||
    lowerHtml.includes("challenges.cloudflare.com")
  ) {
    detected.add("Cloudflare");
  }

  if (
    lowerHtml.includes("js.stripe.com") ||
    lowerHtml.includes("checkout.stripe.com") ||
    lowerHtml.includes("stripe.com/v3")
  ) {
    detected.add("Stripe");
  }

  if (
    lowerHtml.includes("js.hs-scripts.com") ||
    lowerHtml.includes("js.hsforms.net") ||
    lowerHtml.includes("hbspt.forms") ||
    lowerHtml.includes("hubspot.com")
  ) {
    detected.add("HubSpot");
  }

  const hasGoogleAnalytics =
    lowerHtml.includes("googletagmanager.com/gtag/js") ||
    lowerHtml.includes("google-analytics.com/analytics.js") ||
    lowerHtml.includes("googletagmanager.com/gtm.js") ||
    /\bgtag\s*\(/.test(lowerHtml) ||
    /\bG-[A-Z0-9]{6,12}\b/.test(html);

  if (hasGoogleAnalytics) {
    detected.add("Google Analytics");
  }

  if (
    lowerHtml.includes("tailwindcss") ||
    lowerHtml.includes("--tw-ring-") ||
    lowerHtml.includes("--tw-bg-opacity") ||
    lowerHtml.includes("--tw-gradient-") ||
    /class=["'][^"']*(?:sm:|md:|lg:|hover:|bg-slate-|text-slate-)[^"']*["']/.test(html)
  ) {
    detected.add("Tailwind");
  }

  const hasMetaPixel =
    lowerHtml.includes("connect.facebook.net") ||
    lowerHtml.includes("fbq(");

  const hasSchemaMarkup =
    lowerHtml.includes("application/ld+json") ||
    lowerHtml.includes("schema.org");

  return {
    techStack: Array.from(detected),
    hasGoogleAnalytics,
    hasMetaPixel,
    hasSchemaMarkup,
  };
}

function identifyMailProvider(mxRecords: MxRecordInfo[]): string | null {
  if (mxRecords.length === 0) return null;
  const combined = mxRecords.map((r) => r.exchange.toLowerCase()).join(" ");

  if (combined.includes("google.com") || combined.includes("googlemail.com")) {
    return "Google Workspace";
  }
  if (combined.includes("outlook.com") || combined.includes("protection.outlook")) {
    return "Microsoft 365";
  }
  if (combined.includes("zoho.")) {
    return "Zoho Mail";
  }
  if (combined.includes("protonmail.ch") || combined.includes("proton.ch")) {
    return "Proton Mail";
  }
  if (combined.includes("messagingengine.com")) {
    return "Fastmail";
  }
  if (combined.includes("mimecast.com")) {
    return "Mimecast";
  }
  if (combined.includes("pphosted.com") || combined.includes("proofpoint.com")) {
    return "Proofpoint";
  }
  if (combined.includes("mx.cloudflare.net")) {
    return "Cloudflare Email Routing";
  }
  if (combined.includes("amazonses.com")) {
    return "Amazon SES";
  }
  if (combined.includes("secureserver.net")) {
    return "GoDaddy Email";
  }
  if (combined.includes("privateemail.com") || combined.includes("registrar-servers.com")) {
    return "Namecheap Private Email";
  }
  if (combined.includes("emailsrvr.com")) {
    return "Rackspace Email";
  }
  if (combined.includes("yahoodns.net")) {
    return "Yahoo Mail";
  }
  if (combined.includes("icloud.com")) {
    return "Apple iCloud Mail";
  }
  if (combined.includes("mailgun.org")) {
    return "Mailgun";
  }
  if (combined.includes("sendgrid.net")) {
    return "SendGrid";
  }
  if (combined.includes("improvmx.com")) {
    return "ImprovMX";
  }

  return `Custom MX (${mxRecords[0].exchange})`;
}

async function fetchWithSsrfSafeRedirects(
  startUrl: URL
): Promise<{ response: Response; finalUrl: URL; latencyMs: number }> {
  let currentUrl = startUrl;
  const startedAt = Date.now();

  for (let hop = 0; hop <= 3; hop++) {
    const res = await fetch(currentUrl.toString(), {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) {
        return { response: res, finalUrl: currentUrl, latencyMs: Date.now() - startedAt };
      }
      const nextUrl = new URL(location, currentUrl);
      const validation = await validateTargetUrl(nextUrl.toString());
      if (!validation.valid || !validation.url) {
        throw new Error(validation.error || "Redirect target blocked by SSRF guard.");
      }
      currentUrl = validation.url;
      continue;
    }

    return { response: res, finalUrl: currentUrl, latencyMs: Date.now() - startedAt };
  }

  throw new Error("Too many redirects while fetching target domain.");
}

async function fetchWebsiteLive(
  hostname: string,
  preferredProtocol: string
): Promise<{
  ok: boolean;
  httpStatus: number | null;
  latencyMs: number | null;
  sslEnabled: boolean;
  title: string | null;
  description: string | null;
  techStack: string[];
  hasGoogleAnalytics: boolean;
  hasMetaPixel: boolean;
  hasSchemaMarkup: boolean;
  ssrfError?: string;
}> {
  const protocols =
    preferredProtocol === "http:" ? ["http:", "https:"] : ["https:", "http:"];

  for (const proto of protocols) {
    try {
      const targetUrl = new URL(`${proto}//${hostname}`);
      const { response, finalUrl, latencyMs } = await fetchWithSsrfSafeRedirects(targetUrl);

      let html = "";
      try {
        const reader = response.body?.getReader();
        if (reader) {
          const chunks: Uint8Array[] = [];
          let totalBytes = 0;
          while (totalBytes < MAX_HTML_BYTES) {
            const { done, value } = await reader.read();
            if (done || !value) break;
            chunks.push(value);
            totalBytes += value.byteLength;
          }
          await reader.cancel().catch(() => undefined);
          const merged = new Uint8Array(totalBytes);
          let offset = 0;
          for (const chunk of chunks) {
            merged.set(chunk, offset);
            offset += chunk.byteLength;
          }
          html = new TextDecoder("utf-8", { fatal: false }).decode(merged);
        } else {
          html = (await response.text()).slice(0, MAX_HTML_BYTES);
        }
      } catch {
        html = "";
      }

      const title = extractTitle(html);
      const description = extractMetaDescription(html);
      const stack = detectTechStack(html, response.headers);

      return {
        ok: true,
        httpStatus: response.status,
        latencyMs,
        sslEnabled: finalUrl.protocol === "https:",
        title,
        description,
        techStack: stack.techStack,
        hasGoogleAnalytics: stack.hasGoogleAnalytics,
        hasMetaPixel: stack.hasMetaPixel,
        hasSchemaMarkup: stack.hasSchemaMarkup,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (message.includes("SSRF")) {
        return {
          ok: false,
          httpStatus: null,
          latencyMs: null,
          sslEnabled: false,
          title: null,
          description: null,
          techStack: [],
          hasGoogleAnalytics: false,
          hasMetaPixel: false,
          hasSchemaMarkup: false,
          ssrfError: message,
        };
      }
      // Try next protocol fallback
    }
  }

  return {
    ok: false,
    httpStatus: null,
    latencyMs: null,
    sslEnabled: false,
    title: null,
    description: null,
    techStack: [],
    hasGoogleAnalytics: false,
    hasMetaPixel: false,
    hasSchemaMarkup: false,
  };
}

async function inspectDnsEmail(dnsDomain: string): Promise<{
  ok: boolean;
  mxRecords: MxRecordInfo[];
  mailProvider: string | null;
  hasSpf: boolean;
  hasDmarc: boolean;
}> {
  const [mxRes, txtRes, dmarcRes] = await Promise.allSettled([
    resolveMx(dnsDomain),
    resolveTxt(dnsDomain),
    resolveTxt(`_dmarc.${dnsDomain}`),
  ]);

  const mxRecords: MxRecordInfo[] =
    mxRes.status === "fulfilled"
      ? mxRes.value
          .map((rec) => ({ exchange: rec.exchange, priority: rec.priority }))
          .sort((a, b) => a.priority - b.priority)
      : [];

  const txtRecords: string[] =
    txtRes.status === "fulfilled"
      ? txtRes.value.map((parts) => parts.join(""))
      : [];

  const dmarcRecords: string[] =
    dmarcRes.status === "fulfilled"
      ? dmarcRes.value.map((parts) => parts.join(""))
      : [];

  const hasSpf = txtRecords.some((txt) => txt.toLowerCase().includes("v=spf1"));
  const hasDmarc = dmarcRecords.some((txt) => txt.toLowerCase().includes("v=dmarc1"));
  const mailProvider = identifyMailProvider(mxRecords);

  const dnsResolved =
    mxRes.status === "fulfilled" ||
    txtRes.status === "fulfilled" ||
    dmarcRes.status === "fulfilled";

  return {
    ok: dnsResolved,
    mxRecords,
    mailProvider,
    hasSpf,
    hasDmarc,
  };
}

function computeDigitalScore(params: {
  httpStatus: number | null;
  latencyMs: number | null;
  sslEnabled: boolean;
  title: string | null;
  description: string | null;
  techStack: string[];
  hasGoogleAnalytics: boolean;
  hasSchemaMarkup: boolean;
  mxRecords: MxRecordInfo[];
  hasSpf: boolean;
  hasDmarc: boolean;
}): { score: number; recommendations: string[] } {
  let score = 0;
  const recommendations: string[] = [];

  if (params.httpStatus !== null && params.httpStatus >= 200 && params.httpStatus < 400) {
    score += 22;
  } else {
    recommendations.push(
      "Website did not respond with a healthy 2xx/3xx HTTP status — audit hosting & uptime."
    );
  }

  if (params.sslEnabled) {
    score += 10;
  } else {
    recommendations.push("Enforce HTTPS / SSL across all domain endpoints.");
  }

  if (params.latencyMs !== null) {
    if (params.latencyMs <= 600) score += 12;
    else if (params.latencyMs <= 1400) score += 8;
    else {
      score += 4;
      recommendations.push(
        `Optimize TTFB/page load latency (currently ${params.latencyMs}ms) with CDN edge caching.`
      );
    }
  }

  if (params.title) {
    score += 8;
  } else {
    recommendations.push("Add a keyword-rich <title> tag for local search visibility.");
  }

  if (params.description) {
    score += 7;
  } else {
    recommendations.push("Add a compelling <meta name=\"description\"> to boost search CTR.");
  }

  if (params.hasGoogleAnalytics) {
    score += 7;
  } else {
    recommendations.push("Install Google Analytics 4 / Tag Manager to measure inbound lead conversions.");
  }

  if (params.hasSchemaMarkup) {
    score += 5;
  } else {
    recommendations.push("Add LocalBusiness JSON-LD Schema markup to qualify for rich local pack snippets.");
  }

  if (params.techStack.length > 0) {
    score += Math.min(8, params.techStack.length * 2);
  }

  if (params.mxRecords.length > 0) {
    score += 7;
  } else {
    recommendations.push("Configure business MX email records (Google Workspace or Microsoft 365).");
  }

  if (params.hasSpf) {
    score += 7;
  } else {
    recommendations.push("Publish an SPF TXT record to prevent outbound cold-email spoofing & spam filtering.");
  }

  if (params.hasDmarc) {
    score += 7;
  } else {
    recommendations.push("Publish a _dmarc TXT policy to protect domain sender reputation and deliverability.");
  }

  if (recommendations.length === 0) {
    recommendations.push(
      "Strong technical & DNS deliverability posture — pitch conversion rate optimization & automated SMS/WhatsApp follow-up."
    );
  }

  return {
    score: Math.max(0, Math.min(100, score)),
    recommendations: recommendations.slice(0, 5),
  };
}

export async function enrichDomainLive(
  domainOrWebsite: string
): Promise<LiveDomainAuditResult> {
  const validation = await validateTargetUrl(domainOrWebsite);
  if (!validation.valid || !validation.url) {
    return {
      ok: false,
      blocked: validation.blocked,
      error: validation.error || "Invalid target domain.",
      auditSource: "FALLBACK",
      domain: validation.dnsDomain || domainOrWebsite.trim(),
      title: null,
      description: null,
      httpStatus: null,
      latencyMs: null,
      sslEnabled: false,
      hasGoogleAnalytics: false,
      hasMetaPixel: false,
      hasSchemaMarkup: false,
      techStack: [],
      mxRecords: [],
      mailProvider: null,
      hasSpf: false,
      hasDmarc: false,
      score: 0,
      recommendations: [
        validation.error || "Provide a valid public domain (e.g. stripe.com) to run a live audit.",
      ],
    };
  }

  const [httpResult, dnsResult] = await Promise.all([
    fetchWebsiteLive(validation.hostname, validation.url.protocol),
    inspectDnsEmail(validation.dnsDomain),
  ]);

  if (httpResult.ssrfError) {
    return {
      ok: false,
      blocked: true,
      error: httpResult.ssrfError,
      auditSource: "FALLBACK",
      domain: validation.dnsDomain,
      title: null,
      description: null,
      httpStatus: null,
      latencyMs: null,
      sslEnabled: false,
      hasGoogleAnalytics: false,
      hasMetaPixel: false,
      hasSchemaMarkup: false,
      techStack: [],
      mxRecords: [],
      mailProvider: null,
      hasSpf: false,
      hasDmarc: false,
      score: 0,
      recommendations: [httpResult.ssrfError],
    };
  }

  const isLive = httpResult.ok || dnsResult.ok;

  const { score, recommendations } = computeDigitalScore({
    httpStatus: httpResult.httpStatus,
    latencyMs: httpResult.latencyMs,
    sslEnabled: httpResult.sslEnabled,
    title: httpResult.title,
    description: httpResult.description,
    techStack: httpResult.techStack,
    hasGoogleAnalytics: httpResult.hasGoogleAnalytics,
    hasSchemaMarkup: httpResult.hasSchemaMarkup,
    mxRecords: dnsResult.mxRecords,
    hasSpf: dnsResult.hasSpf,
    hasDmarc: dnsResult.hasDmarc,
  });

  return {
    ok: true,
    auditSource: isLive ? "LIVE_AUDIT" : "FALLBACK",
    domain: validation.dnsDomain,
    title: httpResult.title,
    description: httpResult.description,
    httpStatus: httpResult.httpStatus,
    latencyMs: httpResult.latencyMs,
    sslEnabled: httpResult.sslEnabled,
    hasGoogleAnalytics: httpResult.hasGoogleAnalytics,
    hasMetaPixel: httpResult.hasMetaPixel,
    hasSchemaMarkup: httpResult.hasSchemaMarkup,
    techStack: httpResult.techStack,
    mxRecords: dnsResult.mxRecords,
    mailProvider: dnsResult.mailProvider,
    hasSpf: dnsResult.hasSpf,
    hasDmarc: dnsResult.hasDmarc,
    score: isLive ? score : 32,
    recommendations,
  };
}

interface NominatimItem {
  place_id?: number;
  osm_id?: number;
  name?: string;
  display_name?: string;
  class?: string;
  type?: string;
  address?: Record<string, string | undefined>;
  extratags?: Record<string, string | undefined>;
}

function normalizeWebsiteUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return null;
}

function formatOsmAddress(item: NominatimItem, fallbackLocation: string): {
  address: string;
  city: string;
} {
  const addr = item.address || {};
  const streetPart = [addr.house_number, addr.road].filter(Boolean).join(" ").trim();
  const cityPart =
    addr.city || addr.town || addr.village || addr.suburb || addr.county || "";
  const statePart = addr.state || "";
  const postcode = addr.postcode || "";

  const formattedCity = [cityPart, statePart].filter(Boolean).join(", ") || fallbackLocation;
  const parts = [streetPart, cityPart, [statePart, postcode].filter(Boolean).join(" ")].filter(
    Boolean
  );

  if (parts.length > 0) {
    return { address: parts.join(", "), city: formattedCity };
  }

  if (item.display_name) {
    const tokens = item.display_name
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      address: tokens.slice(0, 4).join(", "),
      city: tokens.slice(1, 3).join(", ") || fallbackLocation,
    };
  }

  return { address: fallbackLocation, city: fallbackLocation };
}

function formatOsmCategory(item: NominatimItem, fallbackNiche: string): string {
  const rawType =
    item.extratags?.craft ||
    item.extratags?.healthcare ||
    item.extratags?.office ||
    item.extratags?.shop ||
    item.extratags?.amenity ||
    item.type ||
    fallbackNiche;

  return rawType
    .replace(/[_-]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export async function discoverLiveBusinessesOsm(
  niche: string,
  location: string
): Promise<OsmLiveBusiness[]> {
  const cleanNiche = niche.trim();
  const cleanLocation = location.trim();
  const queryText = [cleanNiche, cleanLocation].filter(Boolean).join(" ").trim();
  if (!queryText) return [];

  const cacheKey = queryText.toLowerCase();
  const cached = osmMemoryCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.results;
  }

  const endpoint = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    `${cleanNiche} ${cleanLocation}`.trim()
  )}&format=json&addressdetails=1&extratags=1&limit=10`;

  try {
    const res = await fetch(endpoint, {
      method: "GET",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      return [];
    }

    const payload = (await res.json()) as unknown;
    if (!Array.isArray(payload)) {
      return [];
    }

    const businesses: OsmLiveBusiness[] = [];

    for (const rawItem of payload as NominatimItem[]) {
      // Filter out purely administrative boundary hits (states/counties/cities without a venue)
      if (rawItem.class === "boundary" || rawItem.type === "administrative") {
        continue;
      }

      const rawName =
        rawItem.name?.trim() ||
        rawItem.display_name?.split(",")[0]?.trim() ||
        "";
      if (!rawName) continue;

      const extratags = rawItem.extratags || {};
      const website = normalizeWebsiteUrl(
        extratags.website || extratags["contact:website"] || extratags.url
      );
      const phone =
        extratags.phone?.trim() || extratags["contact:phone"]?.trim() || null;

      const { address, city } = formatOsmAddress(
        rawItem,
        cleanLocation || "Local Area"
      );

      businesses.push({
        osmId: String(rawItem.place_id || rawItem.osm_id || `${rawName}-${businesses.length}`),
        name: rawName,
        address,
        city,
        website,
        phone,
        category: formatOsmCategory(rawItem, cleanNiche),
        isLive: true,
        source: "OSM_LIVE",
      });
    }

    osmMemoryCache.set(cacheKey, {
      expiresAt: Date.now() + OSM_CACHE_TTL_MS,
      results: businesses,
    });

    return businesses;
  } catch {
    return [];
  }
}
