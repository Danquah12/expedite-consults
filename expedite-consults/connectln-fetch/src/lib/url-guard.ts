import dns from 'node:dns/promises';
import net from 'node:net';

export class UrlGuardError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'UrlGuardError';
    this.status = status;
  }
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  '0.0.0.0',
  '::',
  '::1',
  'metadata.google.internal',
  'metadata',
]);

const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal', '.localdomain'];

function parseIpv4Parts(ip: string): [number, number, number, number] | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    nums.push(n);
  }
  return [nums[0], nums[1], nums[2], nums[3]];
}

function isBlockedIpv4(ip: string): boolean {
  const parts = parseIpv4Parts(ip);
  if (!parts) return true;
  const [a, b] = parts;

  // 0.0.0.0/8 (this network / unspecified)
  if (a === 0) return true;
  // 10.0.0.0/8 (RFC1918 private)
  if (a === 10) return true;
  // 100.64.0.0/10 (CGNAT)
  if (a === 100 && b >= 64 && b <= 127) return true;
  // 127.0.0.0/8 (loopback)
  if (a === 127) return true;
  // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 (RFC1918 private)
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.0.0.0/24 & 192.0.2.0/24 (IETF / TEST-NET)
  if (a === 192 && b === 0) return true;
  // 192.168.0.0/16 (RFC1918 private)
  if (a === 192 && b === 168) return true;
  // 198.18.0.0/15 (benchmarking)
  if (a === 198 && (b === 18 || b === 19)) return true;
  // 224.0.0.0/4 (multicast) and 240.0.0.0/4 (reserved/broadcast)
  if (a >= 224) return true;

  return false;
}

function expandIpv6(ip: string): number[] | null {
  let clean = ip.toLowerCase();
  const zoneIdx = clean.indexOf('%');
  if (zoneIdx !== -1) {
    clean = clean.slice(0, zoneIdx);
  }

  // Handle embedded IPv4 tail (e.g. ::ffff:127.0.0.1)
  const lastColon = clean.lastIndexOf(':');
  if (lastColon !== -1 && clean.slice(lastColon + 1).includes('.')) {
    const v4 = parseIpv4Parts(clean.slice(lastColon + 1));
    if (!v4) return null;
    const hi = ((v4[0] << 8) | v4[1]).toString(16);
    const lo = ((v4[2] << 8) | v4[3]).toString(16);
    clean = `${clean.slice(0, lastColon)}:${hi}:${lo}`;
  }

  const halves = clean.split('::');
  if (halves.length > 2) return null;

  const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];

  if (halves.length === 1 && left.length !== 8) return null;
  if (halves.length === 2 && left.length + right.length > 8) return null;

  const missing = halves.length === 2 ? 8 - (left.length + right.length) : 0;
  const hextets = [...left, ...Array<string>(missing).fill('0'), ...right];
  if (hextets.length !== 8) return null;

  const nums: number[] = [];
  for (const h of hextets) {
    if (!/^[0-9a-f]{1,4}$/.test(h)) return null;
    nums.push(parseInt(h, 16));
  }
  return nums;
}

function isBlockedIpv6(ip: string): boolean {
  const parts = expandIpv6(ip);
  if (!parts) return true;

  // :: (unspecified)
  if (parts.every((p) => p === 0)) return true;

  // ::1 (loopback)
  if (parts.slice(0, 7).every((p) => p === 0) && parts[7] === 1) return true;

  // ::ffff:0:0/96 (IPv4-mapped IPv6)
  if (
    parts[0] === 0 &&
    parts[1] === 0 &&
    parts[2] === 0 &&
    parts[3] === 0 &&
    parts[4] === 0 &&
    parts[5] === 0xffff
  ) {
    const v4 = `${(parts[6] >> 8) & 0xff}.${parts[6] & 0xff}.${(parts[7] >> 8) & 0xff}.${parts[7] & 0xff}`;
    return isBlockedIpv4(v4);
  }

  // ::/96 (deprecated IPv4-compatible IPv6)
  if (parts.slice(0, 6).every((p) => p === 0)) {
    const v4 = `${(parts[6] >> 8) & 0xff}.${parts[6] & 0xff}.${(parts[7] >> 8) & 0xff}.${parts[7] & 0xff}`;
    return isBlockedIpv4(v4);
  }

  // 64:ff9b::/96 (NAT64) & 64:ff9b:1::/48
  if (parts[0] === 0x0064 && parts[1] === 0xff9b) {
    const v4 = `${(parts[6] >> 8) & 0xff}.${parts[6] & 0xff}.${(parts[7] >> 8) & 0xff}.${parts[7] & 0xff}`;
    return isBlockedIpv4(v4);
  }

  // fc00::/7 (Unique local IPv6)
  if ((parts[0] & 0xfe00) === 0xfc00) return true;

  // fe80::/10 (Link-local IPv6)
  if ((parts[0] & 0xffc0) === 0xfe80) return true;

  // fec0::/10 (Deprecated site-local)
  if ((parts[0] & 0xffc0) === 0xfec0) return true;

  // ff00::/8 (Multicast)
  if ((parts[0] & 0xff00) === 0xff00) return true;

  return false;
}

export function isPrivateOrBlockedIp(ip: string): boolean {
  const clean = ip.trim().replace(/^\[|\]$/g, '');
  const zoneFree = clean.split('%')[0];
  const version = net.isIP(zoneFree);
  if (version === 4) return isBlockedIpv4(zoneFree);
  if (version === 6) return isBlockedIpv6(zoneFree);
  return true;
}

export function isBlockedHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  if (!host) return true;
  if (BLOCKED_HOSTNAMES.has(host)) return true;
  for (const suffix of BLOCKED_SUFFIXES) {
    if (host.endsWith(suffix)) return true;
  }
  if (net.isIP(host) !== 0) {
    return isPrivateOrBlockedIp(host);
  }
  return false;
}

export interface ValidatedUrlResult {
  url: URL;
  normalizedUrl: string;
  hostname: string;
  resolvedAddresses: string[];
}

export async function validatePublicUrl(rawUrl: string): Promise<ValidatedUrlResult> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new UrlGuardError('URL is required', 400);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new UrlGuardError('Malformed URL format', 400);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new UrlGuardError('Only http: and https: URLs are permitted', 400);
  }

  if (parsed.username || parsed.password) {
    throw new UrlGuardError('Embedded URL credentials are not permitted', 400);
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (isBlockedHostname(hostname)) {
    throw new UrlGuardError(
      `Blocked target host "${hostname}": loopback, private, and local addresses are forbidden`,
      403
    );
  }

  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new UrlGuardError(`Blocked private or loopback IP "${hostname}"`, 403);
    }
    return {
      url: parsed,
      normalizedUrl: parsed.toString(),
      hostname,
      resolvedAddresses: [hostname],
    };
  }

  let records: { address: string; family: number }[];
  try {
    records = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new UrlGuardError(`DNS resolution failed for "${hostname}"`, 400);
  }

  if (!records || records.length === 0) {
    throw new UrlGuardError(`No DNS records resolved for "${hostname}"`, 400);
  }

  for (const record of records) {
    if (isPrivateOrBlockedIp(record.address)) {
      throw new UrlGuardError(
        `Blocked target "${hostname}": resolved to private or loopback IP (${record.address})`,
        403
      );
    }
  }

  return {
    url: parsed,
    normalizedUrl: parsed.toString(),
    hostname,
    resolvedAddresses: records.map((r) => r.address),
  };
}

export async function safeFetchWithRedirects(
  initialUrl: string,
  init: RequestInit,
  maxRedirects = 5
): Promise<{ response: Response; finalUrl: URL }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const validated = await validatePublicUrl(currentUrl);
    const response = await fetch(validated.normalizedUrl, {
      ...init,
      redirect: 'manual',
    });

    if (
      response.status === 301 ||
      response.status === 302 ||
      response.status === 303 ||
      response.status === 307 ||
      response.status === 308
    ) {
      const location = response.headers.get('location');
      await response.body?.cancel().catch(() => {});
      if (!location) {
        return { response, finalUrl: validated.url };
      }
      if (hop === maxRedirects) {
        throw new UrlGuardError('Too many HTTP redirects', 502);
      }
      currentUrl = new URL(location, validated.url).toString();
      continue;
    }

    return { response, finalUrl: validated.url };
  }

  throw new UrlGuardError('Exceeded redirect limit', 502);
}

export function sanitizeFilename(raw: string, fallback = 'download.bin'): string {
  const stripped = raw
    .replace(/[\r\n\0]/g, '')
    .replace(/[/\\]/g, '_')
    .replace(/\.\.+/g, '.')
    .replace(/["<>|:*?]/g, '_')
    .trim()
    .replace(/^\.+|\.+$/g, '');

  if (!stripped || stripped === '.' || stripped === '..') {
    return fallback;
  }
  return stripped.slice(0, 200);
}

export function parseContentDispositionFilename(header: string | null): string | null {
  if (!header) return null;

  // Check RFC 5987 filename*=UTF-8''...
  const extMatch = header.match(/filename\*\s*=\s*(?:UTF-8''|utf-8'')([^;\r\n]+)/i);
  if (extMatch && extMatch[1]) {
    try {
      const decoded = decodeURIComponent(extMatch[1].trim().replace(/^["']|["']$/g, ''));
      const clean = sanitizeFilename(decoded, '');
      if (clean) return clean;
    } catch {
      // fall through
    }
  }

  // Check filename="..." or filename=...
  const basicMatch = header.match(/filename\s*=\s*(?:"([^"]+)"|([^;\r\n]+))/i);
  const candidate = basicMatch?.[1] ?? basicMatch?.[2];
  if (candidate) {
    const clean = sanitizeFilename(candidate.trim(), '');
    if (clean) return clean;
  }

  return null;
}

export function deriveFilenameFromUrl(url: URL, contentType?: string | null): string {
  const segments = url.pathname.split('/').filter(Boolean);
  const lastSeg = segments.pop();
  if (lastSeg) {
    try {
      const decoded = decodeURIComponent(lastSeg);
      const clean = sanitizeFilename(decoded, '');
      if (clean) return clean;
    } catch {
      const clean = sanitizeFilename(lastSeg, '');
      if (clean) return clean;
    }
  }

  const mime = (contentType ?? '').split(';')[0].trim().toLowerCase();
  const extMap: Record<string, string> = {
    'text/plain': 'txt',
    'text/markdown': 'md',
    'text/html': 'html',
    'application/json': 'json',
    'application/pdf': 'pdf',
    'application/zip': 'zip',
  };
  const ext = extMap[mime] ?? 'bin';
  return sanitizeFilename(`${url.hostname}.${ext}`, `download.${ext}`);
}
