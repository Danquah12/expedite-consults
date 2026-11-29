import { NextRequest, NextResponse } from "next/server";
import dns from "node:dns/promises";
import net from "node:net";
import tls from "node:tls";
import {
  DnsInspectionResult,
  LiveScanResponse,
  ScanFinding,
  ScanGrade,
  SecurityHeaderName,
  SecurityHeaderResult,
  TlsInspectionResult,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SCAN_USER_AGENT = "ConnectLnShield/1.0";
const HEADER_DEFS: { name: SecurityHeaderName; label: string; weight: number }[] = [
  {
    name: "strict-transport-security",
    label: "Strict-Transport-Security (HSTS)",
    weight: 10,
  },
  {
    name: "content-security-policy",
    label: "Content-Security-Policy (CSP)",
    weight: 10,
  },
  {
    name: "x-frame-options",
    label: "X-Frame-Options",
    weight: 5,
  },
  {
    name: "x-content-type-options",
    label: "X-Content-Type-Options",
    weight: 5,
  },
  {
    name: "referrer-policy",
    label: "Referrer-Policy",
    weight: 5,
  },
  {
    name: "permissions-policy",
    label: "Permissions-Policy",
    weight: 5,
  },
];

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "broadcasthost",
  "0.0.0.0",
  "metadata.google.internal",
  "metadata",
]);

const BLOCKED_SUFFIXES = [
  ".local",
  ".internal",
  ".localhost",
  ".localdomain",
  ".arpa",
  ".home",
  ".lan",
  ".intranet",
  ".corp",
];

const DOMAIN_REGEX =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

function isBlockedIPv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;

  // 0.0.0.0/8 ("This" network)
  if (a === 0) return true;
  // 10.0.0.0/8 (Private)
  if (a === 10) return true;
  // 100.64.0.0/10 (CGNAT)
  if (a === 100 && b >= 64 && b <= 127) return true;
  // 127.0.0.0/8 (Loopback)
  if (a === 127) return true;
  // 169.254.0.0/16 (Link-local / cloud metadata)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 (Private)
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.0.0.0/24 (IETF protocol assignments)
  if (a === 192 && b === 0 && parts[2] === 0) return true;
  // 192.168.0.0/16 (Private)
  if (a === 192 && b === 168) return true;
  // 198.18.0.0/15 (Benchmarking)
  if (a === 198 && (b === 18 || b === 19)) return true;
  // 224.0.0.0/4 & 240.0.0.0/4 (Multicast / Reserved)
  if (a >= 224) return true;

  return false;
}

function isBlockedIPv6(rawIp: string): boolean {
  const ip = rawIp.split("%")[0].toLowerCase();

  if (ip === "::" || ip === "::1" || ip === "0:0:0:0:0:0:0:1" || ip === "0:0:0:0:0:0:0:0") {
    return true;
  }

  // IPv4-mapped IPv6 (e.g., ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (ip.startsWith("::ffff:")) {
    const mapped = ip.slice(7);
    if (net.isIPv4(mapped)) {
      return isBlockedIPv4(mapped);
    }
    const hexGroups = mapped.split(":");
    if (hexGroups.length === 2) {
      const hi = Number.parseInt(hexGroups[0], 16);
      const lo = Number.parseInt(hexGroups[1], 16);
      if (Number.isFinite(hi) && Number.isFinite(lo)) {
        const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
        return isBlockedIPv4(ipv4);
      }
    }
    return true;
  }

  // Expand first hextet to evaluate fc00::/7, fe80::/10, ff00::/8
  const firstSegment = ip.split(":")[0] || "0";
  const firstVal = Number.parseInt(firstSegment, 16);
  if (!Number.isFinite(firstVal)) return true;

  // fc00::/7 (Unique local IPv6: 0xfc00 - 0xfdff)
  if ((firstVal & 0xfe00) === 0xfc00) return true;
  // fe80::/10 (Link-local IPv6: 0xfe80 - 0xfebf)
  if ((firstVal & 0xffc0) === 0xfe80) return true;
  // ff00::/8 (Multicast)
  if ((firstVal & 0xff00) === 0xff00) return true;

  return false;
}

function isBlockedIp(ip: string): boolean {
  const ipVersion = net.isIP(ip);
  if (ipVersion === 4) return isBlockedIPv4(ip);
  if (ipVersion === 6) return isBlockedIPv6(ip);
  return true;
}

function normalizeDomainInput(rawInput: string): { ok: true; domain: string } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: "Please enter a domain name (e.g., cloudflare.com)." };
  }
  if (trimmed.length > 512) {
    return { ok: false, error: "Domain input is too long." };
  }

  // Strip scheme or add https:// so URL parser handles credentials, path, query, port uniformly
  const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: "Invalid domain format. Enter a hostname such as example.com." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, error: "Only standard web domains (HTTP/HTTPS) are supported." };
  }

  // Strip credentials explicitly (reject if user supplied credentials in input)
  if (parsed.username || parsed.password) {
    return { ok: false, error: "Credentials in domain input are not allowed." };
  }

  // Reject explicit non-standard ports to prevent internal port probing
  if (parsed.port && parsed.port !== "443" && parsed.port !== "80") {
    return { ok: false, error: "Custom ports are not permitted in domain scans." };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, "");

  if (!hostname) {
    return { ok: false, error: "Invalid domain name." };
  }

  // Block raw IP literals (IPv4, bracketed IPv6, decimal/hex IP literals)
  const unbracketed = hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(unbracketed) !== 0 || /^\d+$/.test(unbracketed)) {
    return { ok: false, error: "Direct IP addresses are blocked. Enter a public domain name." };
  }

  if (BLOCKED_HOSTNAMES.has(hostname)) {
    return { ok: false, error: `Target "${hostname}" is a restricted local/internal host.` };
  }

  if (BLOCKED_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) {
    return { ok: false, error: `Target "${hostname}" uses a restricted internal domain suffix.` };
  }

  if (!DOMAIN_REGEX.test(hostname)) {
    return { ok: false, error: "Enter a valid public domain name (e.g., cloudflare.com)." };
  }

  return { ok: true, domain: hostname };
}

async function resolveAndGuardDomain(
  domain: string
): Promise<{ ok: true; primaryIp: string } | { ok: false; error: string }> {
  try {
    const records = await withTimeout(
      dns.lookup(domain, { all: true, verbatim: true }),
      4000,
      "DNS lookup timed out"
    );

    if (!records || records.length === 0) {
      return { ok: false, error: `No DNS A/AAAA records found for ${domain}.` };
    }

    for (const record of records) {
      if (isBlockedIp(record.address)) {
        return {
          ok: false,
          error: `Blocked target: ${domain} resolves to a private, loopback, or link-local IP address.`,
        };
      }
    }

    const ipv4 = records.find((r) => r.family === 4);
    return { ok: true, primaryIp: (ipv4 ?? records[0]).address };
  } catch (err) {
    const message = err instanceof Error ? err.message : "DNS resolution failed";
    return { ok: false, error: `Unable to resolve ${domain}: ${message}` };
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(timeoutMessage)), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

interface HttpScanOutcome {
  httpStatus: number | null;
  latencyMs: number;
  headers: SecurityHeaderResult[];
  error?: string;
}

async function inspectHttpsHeaders(domain: string): Promise<HttpScanOutcome> {
  const started = performance.now();
  let currentUrl = `https://${domain}/`;
  const visited = new Set<string>();

  try {
    let response: Response | null = null;

    for (let hop = 0; hop <= 3; hop += 1) {
      if (visited.has(currentUrl)) break;
      visited.add(currentUrl);

      response = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(5500),
        headers: {
          "User-Agent": SCAN_USER_AGENT,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
      });

      const isRedirect = response.status >= 300 && response.status < 400;
      const location = response.headers.get("location");
      if (!isRedirect || !location) {
        break;
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(location, currentUrl);
      } catch {
        break;
      }

      if (nextUrl.protocol !== "https:") {
        break;
      }

      const normalizedRedirect = normalizeDomainInput(nextUrl.hostname);
      if (!normalizedRedirect.ok) {
        break;
      }

      const redirectDns = await resolveAndGuardDomain(normalizedRedirect.domain);
      if (!redirectDns.ok) {
        break;
      }

      currentUrl = nextUrl.toString();
    }

    const latencyMs = Math.max(1, Math.round(performance.now() - started));

    if (!response) {
      return {
        httpStatus: null,
        latencyMs,
        headers: HEADER_DEFS.map((def) => ({
          name: def.name,
          label: def.label,
          present: false,
          value: null,
        })),
        error: "No HTTP response received",
      };
    }

    const headers: SecurityHeaderResult[] = HEADER_DEFS.map((def) => {
      const rawValue = response.headers.get(def.name);
      const present = typeof rawValue === "string" && rawValue.trim().length > 0;
      return {
        name: def.name,
        label: def.label,
        present,
        value: present ? rawValue.trim().slice(0, 220) : null,
      };
    });

    return {
      httpStatus: response.status,
      latencyMs,
      headers,
    };
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(performance.now() - started));
    return {
      httpStatus: null,
      latencyMs,
      headers: HEADER_DEFS.map((def) => ({
        name: def.name,
        label: def.label,
        present: false,
        value: null,
      })),
      error: err instanceof Error ? err.message : "HTTPS request failed",
    };
  }
}

function firstCertValue(val: string | string[] | undefined): string | null {
  if (typeof val === "string") return val;
  if (Array.isArray(val) && val.length > 0 && typeof val[0] === "string") {
    return val[0];
  }
  return null;
}

function formatX509Entity(entity: tls.Certificate | undefined): string | null {
  if (!entity) return null;
  const org = firstCertValue(entity.O);
  const cn = firstCertValue(entity.CN);
  if (org && cn) {
    return org === cn ? org : `${org} (${cn})`;
  }
  return org || cn || null;
}

function inspectTlsCertificate(domain: string, primaryIp: string): Promise<TlsInspectionResult> {
  return new Promise((resolve) => {
    let settled = false;

    const finish = (result: TlsInspectionResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      resolve(result);
    };

    const socket = tls.connect({
      host: primaryIp,
      port: 443,
      servername: domain,
      rejectUnauthorized: false,
    });

    const hardTimer = setTimeout(() => {
      socket.destroy();
      finish({
        available: false,
        issuer: null,
        subject: null,
        protocol: null,
        validFrom: null,
        validTo: null,
        daysRemaining: null,
        authorized: false,
        authorizationError: "TLS handshake timed out (4s)",
      });
    }, 4000);

    socket.setTimeout(4000);

    socket.on("secureConnect", () => {
      try {
        const cert = socket.getPeerCertificate(false);
        const protocol = socket.getProtocol() ?? null;
        const authorized = socket.authorized;
        const authorizationError = socket.authorizationError
          ? String(socket.authorizationError)
          : null;

        const validToRaw = cert?.valid_to ?? null;
        const validFromRaw = cert?.valid_from ?? null;

        let validToIso: string | null = null;
        let validFromIso: string | null = null;
        let daysRemaining: number | null = null;

        if (validToRaw) {
          const parsedTo = new Date(validToRaw);
          if (!Number.isNaN(parsedTo.getTime())) {
            validToIso = parsedTo.toISOString();
            daysRemaining = Math.floor(
              (parsedTo.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
            );
          }
        }

        if (validFromRaw) {
          const parsedFrom = new Date(validFromRaw);
          if (!Number.isNaN(parsedFrom.getTime())) {
            validFromIso = parsedFrom.toISOString();
          }
        }

        const hasCert = Boolean(cert && Object.keys(cert).length > 0);
        socket.end();

        finish({
          available: hasCert,
          issuer: formatX509Entity(cert?.issuer),
          subject: firstCertValue(cert?.subject?.CN) ?? domain,
          protocol,
          validFrom: validFromIso,
          validTo: validToIso,
          daysRemaining,
          authorized,
          authorizationError,
        });
      } catch {
        socket.destroy();
        finish({
          available: false,
          issuer: null,
          subject: null,
          protocol: null,
          validFrom: null,
          validTo: null,
          daysRemaining: null,
          authorized: false,
          authorizationError: "Unable to parse TLS certificate",
        });
      }
    });

    socket.on("timeout", () => {
      socket.destroy();
      finish({
        available: false,
        issuer: null,
        subject: null,
        protocol: null,
        validFrom: null,
        validTo: null,
        daysRemaining: null,
        authorized: false,
        authorizationError: "TLS socket timed out",
      });
    });

    socket.on("error", (err) => {
      socket.destroy();
      finish({
        available: false,
        issuer: null,
        subject: null,
        protocol: null,
        validFrom: null,
        validTo: null,
        daysRemaining: null,
        authorized: false,
        authorizationError: err.message || "TLS connection error",
      });
    });
  });
}

async function inspectDnsRecords(domain: string): Promise<DnsInspectionResult> {
  const [txtResult, dmarcResult, mxResult] = await Promise.allSettled([
    withTimeout(dns.resolveTxt(domain), 4000, "TXT lookup timed out"),
    withTimeout(dns.resolveTxt(`_dmarc.${domain}`), 4000, "DMARC lookup timed out"),
    withTimeout(dns.resolveMx(domain), 4000, "MX lookup timed out"),
  ]);

  let spfRecord: string | null = null;
  if (txtResult.status === "fulfilled") {
    const joined = txtResult.value.map((chunks) => chunks.join(""));
    spfRecord = joined.find((entry) => /^v=spf1\b/i.test(entry.trim())) ?? null;
  }

  let dmarcRecord: string | null = null;
  let dmarcPolicy: string | null = null;
  if (dmarcResult.status === "fulfilled") {
    const joined = dmarcResult.value.map((chunks) => chunks.join(""));
    dmarcRecord = joined.find((entry) => /^v=DMARC1\b/i.test(entry.trim())) ?? null;
    if (dmarcRecord) {
      const policyMatch = dmarcRecord.match(/\bp=([a-zA-Z]+)/i);
      dmarcPolicy = policyMatch ? policyMatch[1].toLowerCase() : null;
    }
  }

  const mxHosts =
    mxResult.status === "fulfilled"
      ? [...mxResult.value]
          .sort((a, b) => a.priority - b.priority)
          .slice(0, 6)
          .map((m) => ({ exchange: m.exchange, priority: m.priority }))
      : [];

  return {
    spf: {
      present: Boolean(spfRecord),
      record: spfRecord ? spfRecord.slice(0, 220) : null,
    },
    dmarc: {
      present: Boolean(dmarcRecord),
      policy: dmarcPolicy,
      record: dmarcRecord ? dmarcRecord.slice(0, 220) : null,
    },
    mx: {
      present: mxHosts.length > 0,
      hosts: mxHosts,
    },
  };
}

function computeScoreAndFindings(
  http: HttpScanOutcome,
  tlsResult: TlsInspectionResult,
  dnsResult: DnsInspectionResult
): { score: number; grade: ScanGrade; findings: ScanFinding[] } {
  let score = 0;
  const findings: ScanFinding[] = [];

  // 1. HTTPS reachability (10 pts)
  if (http.httpStatus !== null && http.httpStatus < 500) {
    score += 10;
    findings.push({
      id: "https-reachable",
      category: "HTTPS & Headers",
      title: `HTTPS endpoint responded (HTTP ${http.httpStatus} in ${http.latencyMs}ms)`,
      status: "pass",
      detail: "Edge HTTPS service is reachable and accepting encrypted connections.",
    });
  } else {
    findings.push({
      id: "https-reachable",
      category: "HTTPS & Headers",
      title: http.httpStatus
        ? `HTTPS endpoint returned server error (HTTP ${http.httpStatus})`
        : "HTTPS endpoint unreachable",
      status: "fail",
      detail: http.error || "Unable to complete an HTTPS GET check against the domain.",
      recommendation: "Verify public HTTPS ingress, WAF rules, and origin availability on port 443.",
    });
  }

  // 2. Security headers (40 pts)
  const cspHeader = http.headers.find((h) => h.name === "content-security-policy");
  const hasCspFrameAncestors = Boolean(
    cspHeader?.value && /frame-ancestors\b/i.test(cspHeader.value)
  );

  for (const def of HEADER_DEFS) {
    const header = http.headers.find((h) => h.name === def.name);
    if (header?.present) {
      score += def.weight;
      findings.push({
        id: `header-${def.name}`,
        category: "HTTPS & Headers",
        title: `${def.label} present`,
        status: "pass",
        detail: header.value ?? "Configured",
      });
    } else if (def.name === "x-frame-options" && hasCspFrameAncestors) {
      score += def.weight;
      findings.push({
        id: `header-${def.name}`,
        category: "HTTPS & Headers",
        title: "Clickjacking protection via CSP frame-ancestors",
        status: "pass",
        detail: "X-Frame-Options omitted, but CSP frame-ancestors is enforced.",
      });
    } else {
      const isCoreHeader =
        def.name === "strict-transport-security" || def.name === "content-security-policy";
      findings.push({
        id: `header-${def.name}`,
        category: "HTTPS & Headers",
        title: `${def.label} missing`,
        status: isCoreHeader ? "fail" : "warn",
        detail: "Header was not returned on the HTTPS response.",
        recommendation:
          def.name === "strict-transport-security"
            ? "Enable HSTS (max-age=31536000; includeSubDomains) to prevent protocol downgrade."
            : def.name === "content-security-policy"
            ? "Deploy a restrictive Content-Security-Policy to mitigate XSS and script injection."
            : `Add ${def.label} at your CDN, reverse proxy, or application security middleware.`,
      });
    }
  }

  // 3. TLS certificate & protocol (25 pts)
  if (tlsResult.available && tlsResult.authorized) {
    score += 15;
    if (tlsResult.daysRemaining !== null && tlsResult.daysRemaining >= 14) {
      score += 10;
      findings.push({
        id: "tls-cert",
        category: "TLS Certificate",
        title: `Valid TLS certificate (${tlsResult.protocol ?? "TLS"}, ${tlsResult.daysRemaining}d remaining)`,
        status: "pass",
        detail: `Issued by ${tlsResult.issuer ?? "Trusted CA"}. Chain verified.`,
      });
    } else if (tlsResult.daysRemaining !== null && tlsResult.daysRemaining >= 0) {
      score += 5;
      findings.push({
        id: "tls-cert",
        category: "TLS Certificate",
        title: `TLS certificate expiring soon (${tlsResult.daysRemaining}d remaining)`,
        status: "warn",
        detail: `Issued by ${tlsResult.issuer ?? "Trusted CA"}. Renew promptly.`,
        recommendation: "Automate ACME/Let's Encrypt or managed CA certificate renewal.",
      });
    } else {
      findings.push({
        id: "tls-cert",
        category: "TLS Certificate",
        title: "TLS certificate expired or invalid validity window",
        status: "fail",
        detail: tlsResult.validTo ? `Expired on ${tlsResult.validTo}` : "Invalid certificate dates.",
        recommendation: "Replace the expired certificate immediately to restore browser trust.",
      });
    }
  } else {
    findings.push({
      id: "tls-cert",
      category: "TLS Certificate",
      title: tlsResult.available
        ? "TLS certificate trust verification failed"
        : "TLS handshake on port 443 failed",
      status: "fail",
      detail:
        tlsResult.authorizationError ||
        "Could not verify a trusted TLS certificate on port 443.",
      recommendation:
        "Ensure a valid full certificate chain signed by a trusted CA is served on port 443.",
    });
  }

  // 4. DNS Email Authentication (25 pts)
  if (dnsResult.spf.present) {
    score += 10;
    findings.push({
      id: "dns-spf",
      category: "DNS & Email Auth",
      title: "SPF record (v=spf1) published",
      status: "pass",
      detail: dnsResult.spf.record ?? "SPF policy configured.",
    });
  } else {
    findings.push({
      id: "dns-spf",
      category: "DNS & Email Auth",
      title: "SPF TXT record missing",
      status: "warn",
      detail: "No v=spf1 record found on the apex domain.",
      recommendation: "Publish an SPF TXT record authorizing only legitimate mail senders.",
    });
  }

  if (dnsResult.dmarc.present) {
    const enforced =
      dnsResult.dmarc.policy === "reject" || dnsResult.dmarc.policy === "quarantine";
    score += enforced ? 10 : 6;
    findings.push({
      id: "dns-dmarc",
      category: "DNS & Email Auth",
      title: enforced
        ? `DMARC enforced (p=${dnsResult.dmarc.policy})`
        : `DMARC present in monitor mode (p=${dnsResult.dmarc.policy ?? "none"})`,
      status: enforced ? "pass" : "warn",
      detail: dnsResult.dmarc.record ?? "DMARC record detected.",
      recommendation: enforced
        ? undefined
        : "Upgrade _dmarc policy from p=none to p=quarantine or p=reject to stop spoofing.",
    });
  } else {
    findings.push({
      id: "dns-dmarc",
      category: "DNS & Email Auth",
      title: "DMARC record (_dmarc) missing",
      status: "fail",
      detail: "Domain has no DMARC policy, increasing phishing/brand-spoofing risk.",
      recommendation: "Add a _dmarc TXT record starting with v=DMARC1; p=quarantine; rua=...",
    });
  }

  if (dnsResult.mx.present) {
    score += 5;
    findings.push({
      id: "dns-mx",
      category: "DNS & Email Auth",
      title: `MX mail routing configured (${dnsResult.mx.hosts.length} host${
        dnsResult.mx.hosts.length === 1 ? "" : "s"
      })`,
      status: "pass",
      detail: `Primary MX: ${dnsResult.mx.hosts[0].exchange} (priority ${dnsResult.mx.hosts[0].priority})`,
    });
  } else {
    findings.push({
      id: "dns-mx",
      category: "DNS & Email Auth",
      title: "No MX records published",
      status: "warn",
      detail: "No mail exchanger records found (expected if domain does not receive email).",
      recommendation: "If unused for email, set a null MX (0 .) alongside p=reject DMARC.",
    });
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  let grade: ScanGrade = "F";
  if (clampedScore >= 95) grade = "A+";
  else if (clampedScore >= 85) grade = "A";
  else if (clampedScore >= 75) grade = "B";
  else if (clampedScore >= 60) grade = "C";
  else if (clampedScore >= 40) grade = "D";

  return { score: clampedScore, grade, findings };
}

export async function POST(req: NextRequest) {
  try {
    let body: { domain?: unknown } = {};
    try {
      body = (await req.json()) as { domain?: unknown };
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON payload. Expected { domain }." },
        { status: 400 }
      );
    }

    if (typeof body.domain !== "string") {
      return NextResponse.json(
        { ok: false, error: "Field 'domain' is required." },
        { status: 400 }
      );
    }

    const normalized = normalizeDomainInput(body.domain);
    if (!normalized.ok) {
      return NextResponse.json({ ok: false, error: normalized.error }, { status: 400 });
    }

    const dnsGuard = await resolveAndGuardDomain(normalized.domain);
    if (!dnsGuard.ok) {
      return NextResponse.json({ ok: false, error: dnsGuard.error }, { status: 400 });
    }

    const [httpResult, tlsResult, dnsResult] = await Promise.all([
      inspectHttpsHeaders(normalized.domain),
      inspectTlsCertificate(normalized.domain, dnsGuard.primaryIp),
      inspectDnsRecords(normalized.domain),
    ]);

    const { score, grade, findings } = computeScoreAndFindings(
      httpResult,
      tlsResult,
      dnsResult
    );

    const payload: LiveScanResponse = {
      ok: true,
      source: "LIVE_SCAN",
      domain: normalized.domain,
      scannedAt: new Date().toISOString(),
      score,
      grade,
      httpStatus: httpResult.httpStatus,
      latencyMs: httpResult.latencyMs,
      headers: httpResult.headers,
      tls: tlsResult,
      dns: dnsResult,
      findings,
    };

    return NextResponse.json(payload);
  } catch (err) {
    console.error("Live domain scan error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to complete live security scan." },
      { status: 500 }
    );
  }
}
