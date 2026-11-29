import dns from "node:dns/promises";
import net from "node:net";
import tls from "node:tls";
import type { SiteStatus } from "./types";

const USER_AGENT = "ConnectLnApp/1.0";
const HTTP_TIMEOUT_MS = 5000;
const TLS_TIMEOUT_MS = 4000;
const DNS_TIMEOUT_MS = 4500;
const LOCAL_ECOSYSTEM_MIN_PORT = 3011;
const LOCAL_ECOSYSTEM_MAX_PORT = 3025;

export interface TlsInspectionResult {
  ok: boolean;
  validTo: string | null;
  daysLeft: number | null;
  issuer: string | null;
  authorized?: boolean;
  error?: string;
}

export interface DnsInspectionResult {
  ok: boolean;
  domain: string;
  aRecords: string[];
  mxRecords: string[];
  nsRecords: string[];
  error?: string;
}

export interface HttpCheckResult {
  ok: boolean;
  up: boolean;
  url: string;
  httpStatus: number | null;
  siteStatus: SiteStatus;
  latencyMs: number;
  tls: TlsInspectionResult | null;
  blocked?: boolean;
  error?: string;
  checkedAt: string;
}

type UrlValidationResult =
  | { ok: true; url: string; parsed: URL; isLocalEcosystem: boolean }
  | { ok: false; error: string };

type DomainValidationResult =
  | { ok: true; domain: string }
  | { ok: false; error: string };

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split(".");
  if (parts.length !== 4) return true;
  const octets = parts.map((p) => Number(p));
  if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }

  const [a, b] = octets;
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 10) return true; // 10.0.0.0/8 private
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local
  if (a === 0) return true; // 0.0.0.0/8 unspecified
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function expandIpv6(ip: string): number[] | null {
  const clean = ip.toLowerCase().split("%")[0];
  const halves = clean.split("::");
  if (halves.length > 2) return null;

  const parseSide = (side: string): number[] | null => {
    if (!side) return [];
    const tokens = side.split(":");
    const result: number[] = [];
    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i];
      if (token.includes(".")) {
        // Embedded IPv4 tail
        if (i !== tokens.length - 1) return null;
        const v4 = token.split(".").map((n) => Number(n));
        if (v4.length !== 4 || v4.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
          return null;
        }
        result.push((v4[0] << 8) | v4[1], (v4[2] << 8) | v4[3]);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(token)) return null;
        result.push(parseInt(token, 16));
      }
    }
    return result;
  };

  const left = parseSide(halves[0]);
  if (!left) return null;

  if (halves.length === 1) {
    return left.length === 8 ? left : null;
  }

  const right = parseSide(halves[1]);
  if (!right) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;

  return [...left, ...Array<number>(missing).fill(0), ...right];
}

export function isBlockedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const ipVersion = net.isIP(ip);
  if (ipVersion === 4) {
    return isBlockedIpv4(ip);
  }
  if (ipVersion === 6) {
    const hextets = expandIpv6(ip);
    if (!hextets) return true;

    const allZero = hextets.every((h) => h === 0);
    if (allZero) return true; // ::

    const isLoopback = hextets.slice(0, 7).every((h) => h === 0) && hextets[7] === 1;
    if (isLoopback) return true; // ::1

    const isV4Mapped =
      hextets[0] === 0 &&
      hextets[1] === 0 &&
      hextets[2] === 0 &&
      hextets[3] === 0 &&
      hextets[4] === 0 &&
      (hextets[5] === 0xffff || hextets[5] === 0);
    if (isV4Mapped) {
      const a = (hextets[6] >> 8) & 0xff;
      const b = hextets[6] & 0xff;
      const c = (hextets[7] >> 8) & 0xff;
      const d = hextets[7] & 0xff;
      return isBlockedIpv4(`${a}.${b}.${c}.${d}`);
    }

    // fc00::/7 Unique Local IPv6
    if ((hextets[0] & 0xfe00) === 0xfc00) return true;
    // fe80::/10 Link-Local IPv6
    if ((hextets[0] & 0xffc0) === 0xfe80) return true;
    // ff00::/8 Multicast
    if ((hextets[0] & 0xff00) === 0xff00) return true;
    return false;
  }
  return true;
}

function isAllowedLocalEcosystemUrl(parsed: URL): boolean {
  if (parsed.protocol !== "http:") return false;
  if (parsed.hostname.toLowerCase() !== "localhost") return false;
  if (parsed.username || parsed.password) return false;
  if (!parsed.port) return false;
  const port = Number(parsed.port);
  return (
    Number.isInteger(port) &&
    port >= LOCAL_ECOSYSTEM_MIN_PORT &&
    port <= LOCAL_ECOSYSTEM_MAX_PORT
  );
}

export function validateTargetUrl(rawInput: string): UrlValidationResult {
  const trimmed = (rawInput ?? "").trim();
  if (!trimmed) {
    return { ok: false, error: "URL is required." };
  }
  if (trimmed.length > 2048 || /[\s\u0000-\u001f]/.test(trimmed)) {
    return { ok: false, error: "URL contains invalid whitespace or control characters." };
  }

  let candidate = trimmed;
  const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(trimmed);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== "http" && scheme !== "https") {
      return { ok: false, error: "Only http: and https: protocols are allowed." };
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      return { ok: false, error: "Invalid HTTP/HTTPS URL format." };
    }
  } else {
    candidate = /^localhost:\d+(\/|$)/i.test(trimmed)
      ? `http://${trimmed}`
      : `https://${trimmed}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: "Malformed URL." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Only http: and https: protocols are allowed." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "URL credentials are not permitted." };
  }

  if (isAllowedLocalEcosystemUrl(parsed)) {
    return { ok: true, url: parsed.toString(), parsed, isLocalEcosystem: true };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) {
    return { ok: false, error: "Hostname is missing." };
  }

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return {
      ok: false,
      error: "Localhost and internal hostnames are blocked (except http://localhost:3011-3025).",
    };
  }

  if (net.isIP(host) !== 0) {
    if (isBlockedIp(host)) {
      return { ok: false, error: "Private, loopback, or link-local IP addresses are blocked." };
    }
  } else if (!host.includes(".")) {
    return { ok: false, error: "Hostname must be a valid fully qualified domain name." };
  }

  return { ok: true, url: parsed.toString(), parsed, isLocalEcosystem: false };
}

export function validateDomain(rawInput: string): DomainValidationResult {
  const clean = (rawInput ?? "").trim().toLowerCase().replace(/\.$/, "");
  if (!clean) {
    return { ok: false, error: "Domain name is required." };
  }
  if (
    clean.length > 253 ||
    /[\s/:@?#\u0000-\u001f]/.test(clean) ||
    clean === "localhost" ||
    clean.endsWith(".localhost") ||
    clean.endsWith(".local") ||
    clean.endsWith(".internal")
  ) {
    return { ok: false, error: "Invalid or restricted domain name." };
  }

  if (net.isIP(clean) !== 0) {
    return { ok: false, error: "IP addresses cannot be registered as domain names." };
  }

  const domainRegex = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  if (!domainRegex.test(clean)) {
    return { ok: false, error: "Domain must be a valid public hostname (e.g. github.com)." };
  }

  return { ok: true, domain: clean };
}

async function resolvePublicHostCheck(hostname: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const clean = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (net.isIP(clean) !== 0) {
    return isBlockedIp(clean)
      ? { ok: false, error: "Blocked private, loopback, or link-local IP." }
      : { ok: true };
  }

  try {
    const records = await withTimeout(dns.lookup(clean, { all: true }), DNS_TIMEOUT_MS);
    if (!records || records.length === 0) {
      return { ok: false, error: "DNS lookup returned no addresses." };
    }
    for (const rec of records) {
      if (isBlockedIp(rec.address)) {
        return {
          ok: false,
          error: `SSRF guard blocked resolution to private/local IP (${rec.address}).`,
        };
      }
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "DNS resolution failed";
    return { ok: false, error: msg };
  }
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Operation timed out")), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function inspectTlsCert(hostname: string): Promise<TlsInspectionResult> {
  const domainCheck = validateDomain(hostname);
  if (!domainCheck.ok) {
    return {
      ok: false,
      validTo: null,
      daysLeft: null,
      issuer: null,
      error: domainCheck.error,
    };
  }

  const hostCheck = await resolvePublicHostCheck(domainCheck.domain);
  if (!hostCheck.ok) {
    return {
      ok: false,
      validTo: null,
      daysLeft: null,
      issuer: null,
      error: hostCheck.error,
    };
  }

  return new Promise<TlsInspectionResult>((resolve) => {
    let settled = false;
    let hardTimer: ReturnType<typeof setTimeout> | undefined;

    const finish = (result: TlsInspectionResult, socket?: tls.TLSSocket) => {
      if (settled) return;
      settled = true;
      if (hardTimer) clearTimeout(hardTimer);
      if (socket && !socket.destroyed) {
        socket.destroy();
      }
      resolve(result);
    };

    try {
      const socket = tls.connect({
        host: domainCheck.domain,
        port: 443,
        servername: domainCheck.domain,
        rejectUnauthorized: false,
      });

      socket.setTimeout(TLS_TIMEOUT_MS, () => {
        finish(
          {
            ok: false,
            validTo: null,
            daysLeft: null,
            issuer: null,
            error: "TLS handshake timed out",
          },
          socket
        );
      });

      hardTimer = setTimeout(() => {
        finish(
          {
            ok: false,
            validTo: null,
            daysLeft: null,
            issuer: null,
            error: "TLS inspection timed out",
          },
          socket
        );
      }, TLS_TIMEOUT_MS + 300);

      socket.once("secureConnect", () => {
        try {
          const cert = socket.getPeerCertificate();
          if (!cert || !cert.valid_to) {
            finish(
              {
                ok: false,
                validTo: null,
                daysLeft: null,
                issuer: null,
                error: "No peer certificate presented",
              },
              socket
            );
            return;
          }

          const expiresMs = new Date(cert.valid_to).getTime();
          const daysLeft = Number.isFinite(expiresMs)
            ? Math.max(0, Math.ceil((expiresMs - Date.now()) / (1000 * 60 * 60 * 24)))
            : null;
          const validTo = Number.isFinite(expiresMs)
            ? new Date(expiresMs).toISOString().slice(0, 10)
            : cert.valid_to;
          const pickCertField = (val: string | string[] | undefined): string | null => {
            if (Array.isArray(val)) return val[0] ?? null;
            return typeof val === "string" && val.trim() ? val.trim() : null;
          };

          const issuer: string =
            pickCertField(cert.issuer?.O) ??
            pickCertField(cert.issuer?.CN) ??
            (typeof cert.issuer === "string" ? cert.issuer : null) ??
            "Unknown Issuer";

          finish(
            {
              ok: true,
              validTo,
              daysLeft,
              issuer,
              authorized: socket.authorized,
            },
            socket
          );
        } catch (err) {
          finish(
            {
              ok: false,
              validTo: null,
              daysLeft: null,
              issuer: null,
              error: err instanceof Error ? err.message : "Certificate parse error",
            },
            socket
          );
        }
      });

      socket.once("error", (err) => {
        finish(
          {
            ok: false,
            validTo: null,
            daysLeft: null,
            issuer: null,
            error: err.message || "TLS connection error",
          },
          socket
        );
      });
    } catch (err) {
      finish({
        ok: false,
        validTo: null,
        daysLeft: null,
        issuer: null,
        error: err instanceof Error ? err.message : "TLS connection failed",
      });
    }
  });
}

export async function inspectDnsRecords(domain: string): Promise<DnsInspectionResult> {
  const validation = validateDomain(domain);
  if (!validation.ok) {
    return {
      ok: false,
      domain,
      aRecords: [],
      mxRecords: [],
      nsRecords: [],
      error: validation.error,
    };
  }

  const cleanDomain = validation.domain;
  const [aResult, mxResult, nsResult] = await Promise.allSettled([
    withTimeout(dns.resolve4(cleanDomain), DNS_TIMEOUT_MS),
    withTimeout(dns.resolveMx(cleanDomain), DNS_TIMEOUT_MS),
    withTimeout(dns.resolveNs(cleanDomain), DNS_TIMEOUT_MS),
  ]);

  const aRecords =
    aResult.status === "fulfilled"
      ? aResult.value.filter((ip) => !isBlockedIp(ip)).slice(0, 8)
      : [];
  const mxRecords =
    mxResult.status === "fulfilled"
      ? [...mxResult.value]
          .sort((a, b) => a.priority - b.priority)
          .map((mx) => `${mx.exchange} (pri ${mx.priority})`)
          .slice(0, 6)
      : [];
  const nsRecords =
    nsResult.status === "fulfilled" ? [...nsResult.value].sort().slice(0, 6) : [];

  const anyResolved = aRecords.length > 0 || mxRecords.length > 0 || nsRecords.length > 0;
  let error: string | undefined;
  if (!anyResolved) {
    const firstRejection = [aResult, nsResult, mxResult].find(
      (r): r is PromiseRejectedResult => r.status === "rejected"
    );
    error =
      firstRejection?.reason instanceof Error
        ? firstRejection.reason.message
        : "No DNS records resolved";
  }

  return {
    ok: anyResolved,
    domain: cleanDomain,
    aRecords,
    mxRecords,
    nsRecords,
    error,
  };
}

export async function checkHttpEndpoint(url: string): Promise<HttpCheckResult> {
  const checkedAt = new Date().toISOString();
  const validation = validateTargetUrl(url);

  if (!validation.ok) {
    return {
      ok: false,
      up: false,
      url,
      httpStatus: null,
      siteStatus: "down",
      latencyMs: 0,
      tls: null,
      blocked: true,
      error: validation.error,
      checkedAt,
    };
  }

  if (!validation.isLocalEcosystem) {
    const hostCheck = await resolvePublicHostCheck(validation.parsed.hostname);
    if (!hostCheck.ok) {
      return {
        ok: false,
        up: false,
        url: validation.url,
        httpStatus: null,
        siteStatus: "down",
        latencyMs: 0,
        tls: null,
        blocked: hostCheck.error.includes("SSRF guard"),
        error: hostCheck.error,
        checkedAt,
      };
    }
  }

  const startedAt = performance.now();
  try {
    const response = await fetch(validation.url, {
      method: "GET",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/json;q=0.9,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
      redirect: "follow",
      cache: "no-store",
    });

    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    await response.body?.cancel().catch(() => {});

    // Verify redirected target against SSRF guard as well
    if (response.url) {
      const redirectCheck = validateTargetUrl(response.url);
      if (!redirectCheck.ok) {
        return {
          ok: false,
          up: false,
          url: validation.url,
          httpStatus: null,
          siteStatus: "down",
          latencyMs,
          tls: null,
          blocked: true,
          error: `Redirect blocked by SSRF guard: ${redirectCheck.error}`,
          checkedAt,
        };
      }
    }

    const httpStatus = response.status;
    const up = httpStatus < 500;
    const siteStatus: SiteStatus = !up
      ? "down"
      : latencyMs > 1500
      ? "degraded"
      : "up";

    let tlsResult: TlsInspectionResult | null = null;
    if (validation.parsed.protocol === "https:") {
      tlsResult = await inspectTlsCert(validation.parsed.hostname);
    }

    return {
      ok: response.ok,
      up,
      url: validation.url,
      httpStatus,
      siteStatus,
      latencyMs,
      tls: tlsResult,
      checkedAt,
    };
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    const message =
      err instanceof Error
        ? err.name === "TimeoutError" || err.name === "AbortError"
          ? "Request timed out (5000 ms)"
          : err.message
        : "Target unreachable";

    let tlsResult: TlsInspectionResult | null = null;
    if (validation.parsed.protocol === "https:") {
      tlsResult = await inspectTlsCert(validation.parsed.hostname);
    }

    return {
      ok: false,
      up: false,
      url: validation.url,
      httpStatus: null,
      siteStatus: "down",
      latencyMs,
      tls: tlsResult,
      error: message,
      checkedAt,
    };
  }
}
