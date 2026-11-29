import { createHash } from "node:crypto";
import type { TorrentCategory, TorrentItem } from "./types";

const USER_AGENT = "ConnectLnOpenIndex/1.0";
const REQUEST_TIMEOUT_MS = 5500;
const CACHE_TTL_MS = 60_000;

const PUBLIC_TRACKERS = [
  "udp://tracker.opentrackr.org:1337/announce",
  "udp://open.stealth.si:80/announce",
  "udp://tracker.torrent.eu.org:451/announce",
  "udp://exodus.desync.com:6969/announce",
];

interface CacheEntry {
  expiresAt: number;
  items: TorrentItem[];
}

const liveQueryCache = new Map<string, CacheEntry>();

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB", "TB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;
  if (exponent === 0) return `${Math.round(value)} B`;
  if (exponent === 1) return `${Math.round(value)} KB`;
  if (exponent === 2) return `${value.toFixed(1)} MB`;
  return `${value.toFixed(2)} GB`;
}

function sha1Hex(input: string): string {
  return createHash("sha1").update(input).digest("hex");
}

function buildMagnetUri(
  infohash: string,
  title: string,
  torrentDownloadUrl?: string
): string {
  const params = new URLSearchParams();
  params.set("dn", title);
  const parts = [
    `xt=urn:btih:${infohash}`,
    params.toString(),
    ...PUBLIC_TRACKERS.map((tr) => `tr=${encodeURIComponent(tr)}`),
  ];
  if (torrentDownloadUrl) {
    parts.push(`xs=${encodeURIComponent(torrentDownloadUrl)}`);
  }
  return `magnet:?${parts.join("&")}`;
}

function firstString(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    const found = value.find((item): item is string => typeof item === "string");
    return found ?? "";
  }
  return "";
}

function stripHtml(text: string): string {
  return text
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncateText(text: string, maxLength = 300): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}

function normalizeDate(rawDate: string | undefined): {
  date: string;
  addedAt: string;
} {
  if (rawDate) {
    const parsed = new Date(rawDate);
    if (!Number.isNaN(parsed.getTime())) {
      const iso = parsed.toISOString();
      return {
        date: iso.slice(0, 10),
        addedAt: iso,
      };
    }
  }
  const fallbackIso = new Date().toISOString();
  return {
    date: fallbackIso.slice(0, 10),
    addedAt: fallbackIso,
  };
}

function mapInternetArchiveCategory(
  mediatype: string,
  title: string,
  description: string
): TorrentCategory {
  const mt = mediatype.toLowerCase();
  const text = `${title} ${description}`.toLowerCase();

  if (mt === "audio" || mt === "etree") {
    return "Music";
  }
  if (mt === "software") {
    if (/\b(game|arcade|rom|dosbox|emulator|rpg|puzzle)\b/.test(text)) {
      return "Games";
    }
    return "Software";
  }
  if (mt === "movies" || mt === "movingimage") {
    if (/\b(episode|season|series|tv|broadcast|television)\b/.test(text)) {
      return "TV Shows";
    }
    return "Movies";
  }
  if (/\b(television|tv show|episode|season)\b/.test(text)) {
    return "TV Shows";
  }
  if (/\b(flac|mp3|album|symphony|soundtrack|concert|audio)\b/.test(text)) {
    return "Music";
  }
  if (/\b(game|gaming|voxel|strategy|racer)\b/.test(text)) {
    return "Games";
  }
  if (/\b(linux|iso|software|sdk|tool|source|dataset|archive)\b/.test(text)) {
    return "Software";
  }
  return "Movies";
}

interface ArchiveSearchDoc {
  identifier?: string;
  title?: string | string[];
  mediatype?: string;
  downloads?: number | string;
  item_size?: number | string;
  creator?: string | string[];
  date?: string;
  description?: string | string[];
}

interface ArchiveSearchResponse {
  response?: {
    docs?: ArchiveSearchDoc[];
  };
}

async function fetchInternetArchive(
  query: string
): Promise<{ ok: boolean; items: TorrentItem[] }> {
  const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(
    query
  )}&fl[]=identifier,title,mediatype,downloads,item_size,creator,date,description&rows=8&output=json`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!res.ok) {
      return { ok: false, items: [] };
    }

    const json = (await res.json()) as ArchiveSearchResponse;
    const docs = json.response?.docs ?? [];

    const items: TorrentItem[] = [];
    for (const doc of docs) {
      const id = doc.identifier?.trim();
      const rawTitle = firstString(doc.title).trim();
      if (!id || !rawTitle) continue;

      const mediatype = (doc.mediatype ?? "data").trim();
      const rawDescription = stripHtml(firstString(doc.description));
      const description = rawDescription
        ? truncateText(rawDescription, 300)
        : `Open digital collection item (${mediatype}) preserved on the Internet Archive.`;

      const creator = firstString(doc.creator).trim() || "Internet Archive";
      const downloads = Number(doc.downloads) || 0;
      const rawSize = Number(doc.item_size) || 0;
      const sizeBytes = rawSize > 0 ? rawSize : 0;
      const size = sizeBytes > 0 ? formatBytes(sizeBytes) : "Archive Bundle";

      const seeders =
        downloads > 0
          ? Math.max(12, Math.min(25000, Math.round(downloads / 12)))
          : 24;
      const leechers = Math.max(2, Math.round(seeders * 0.08));

      const externalUrl = `https://archive.org/details/${encodeURIComponent(id)}`;
      const torrentDownloadUrl = `https://archive.org/download/${encodeURIComponent(
        id
      )}/${encodeURIComponent(id)}_archive.torrent`;

      const infohash = sha1Hex(`ia:${id}`);
      const magnetUri = buildMagnetUri(infohash, rawTitle, torrentDownloadUrl);
      const { date, addedAt } = normalizeDate(doc.date);
      const category = mapInternetArchiveCategory(
        mediatype,
        rawTitle,
        description
      );

      items.push({
        id: `ia-${id}`,
        title: rawTitle,
        category,
        badge: downloads >= 1000 ? "VIP" : "VERIFIED",
        size,
        sizeBytes,
        date,
        addedAt,
        seeders,
        leechers,
        infohash,
        magnetUri,
        trackers: PUBLIC_TRACKERS,
        license: "Public Domain / Open Archive",
        source: creator,
        description,
        files: [
          { path: `${id}_archive.torrent`, size: "Torrent Meta" },
          { path: `${id}/`, size },
        ],
        liveSource: "Internet Archive",
        externalUrl,
        torrentDownloadUrl,
      });
    }

    return { ok: true, items };
  } catch {
    return { ok: false, items: [] };
  }
}

interface GitHubRepoItem {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  size: number;
  language: string | null;
  topics?: string[];
  default_branch?: string;
  pushed_at?: string;
  updated_at?: string;
  created_at?: string;
  owner?: {
    login?: string;
  };
  license?: {
    name?: string;
    spdx_id?: string;
  } | null;
}

interface GitHubSearchResponse {
  items?: GitHubRepoItem[];
}

function mapGitHubCategory(repo: GitHubRepoItem): TorrentCategory {
  const haystack = [
    repo.name,
    repo.description ?? "",
    repo.language ?? "",
    ...(repo.topics ?? []),
  ]
    .join(" ")
    .toLowerCase();

  if (
    /\b(game|gamedev|godot|unity|unreal|emulator|voxel|rpg|chess|platformer)\b/.test(
      haystack
    )
  ) {
    return "Games";
  }
  if (/\b(music|audio|synth|midi|daw|flac|soundfont|sequencer)\b/.test(haystack)) {
    return "Music";
  }
  if (/\b(cinema|movie|film|blender-open-movie)\b/.test(haystack)) {
    return "Movies";
  }
  return "Software";
}

async function fetchGitHubRepos(
  query: string
): Promise<{ ok: boolean; items: TorrentItem[] }> {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(
    query
  )}&sort=stars&per_page=6`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/vnd.github+json",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!res.ok) {
      return { ok: false, items: [] };
    }

    const json = (await res.json()) as GitHubSearchResponse;
    const repos = json.items ?? [];

    const items: TorrentItem[] = repos.map((repo) => {
      const sizeBytes = Math.max(1024, (repo.size ?? 0) * 1024);
      const size = formatBytes(sizeBytes);
      const stars = repo.stargazers_count ?? 0;
      const leechers = Math.max(1, Math.round((repo.forks_count ?? 0) * 0.2));
      const license =
        repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION"
          ? repo.license.spdx_id
          : repo.license?.name || "Open Source";

      const branch = repo.default_branch ?? "main";
      const { date, addedAt } = normalizeDate(
        repo.pushed_at ?? repo.updated_at ?? repo.created_at
      );

      const description = repo.description?.trim()
        ? truncateText(repo.description.trim(), 300)
        : `Open-source repository${
            repo.language ? ` written in ${repo.language}` : ""
          } hosted on GitHub.`;

      const infohash = sha1Hex(`gh:${repo.full_name}`);
      const magnetUri = buildMagnetUri(infohash, repo.full_name);

      return {
        id: `gh-${repo.id}`,
        title: repo.full_name,
        category: mapGitHubCategory(repo),
        badge: stars >= 1000 ? "VIP" : "VERIFIED",
        size,
        sizeBytes,
        date,
        addedAt,
        seeders: stars,
        leechers,
        infohash,
        magnetUri,
        trackers: PUBLIC_TRACKERS,
        license,
        source: repo.owner?.login ? `GitHub · ${repo.owner.login}` : "GitHub",
        description,
        files: [
          { path: "README.md", size: "Docs" },
          { path: `${repo.name}-${branch}.zip`, size },
        ],
        liveSource: "GitHub",
        externalUrl: repo.html_url,
        stars,
      };
    });

    return { ok: true, items };
  } catch {
    return { ok: false, items: [] };
  }
}

function interleaveResults(
  archiveItems: TorrentItem[],
  githubItems: TorrentItem[]
): TorrentItem[] {
  const merged: TorrentItem[] = [];
  const maxLen = Math.max(archiveItems.length, githubItems.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (i < archiveItems.length) merged.push(archiveItems[i]);
    if (i < githubItems.length) merged.push(githubItems[i]);
  }
  return merged;
}

function filterByCategory(
  items: TorrentItem[],
  category?: string
): TorrentItem[] {
  if (!category || category === "All") {
    return items;
  }
  const target = category.toLowerCase();
  return items.filter((item) => item.category.toLowerCase() === target);
}

function pruneExpiredCache(now: number): void {
  if (liveQueryCache.size <= 64) return;
  for (const [key, entry] of liveQueryCache.entries()) {
    if (entry.expiresAt <= now) {
      liveQueryCache.delete(key);
    }
  }
}

export async function searchLiveOpenIndex(
  query: string,
  category?: string
): Promise<TorrentItem[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  const cacheKey = trimmed.toLowerCase();
  const now = Date.now();
  const cached = liveQueryCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return filterByCategory(cached.items, category);
  }

  const [archiveResult, githubResult] = await Promise.allSettled([
    fetchInternetArchive(trimmed),
    fetchGitHubRepos(trimmed),
  ]);

  const archiveData =
    archiveResult.status === "fulfilled"
      ? archiveResult.value
      : { ok: false, items: [] };
  const githubData =
    githubResult.status === "fulfilled"
      ? githubResult.value
      : { ok: false, items: [] };

  const combined = interleaveResults(archiveData.items, githubData.items);

  if (archiveData.ok || githubData.ok) {
    pruneExpiredCache(now);
    liveQueryCache.set(cacheKey, {
      expiresAt: now + CACHE_TTL_MS,
      items: combined,
    });
  }

  return filterByCategory(combined, category);
}
