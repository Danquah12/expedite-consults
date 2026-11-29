import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DEFAULT_RECENT_SEARCHES, SEED_TORRENTS } from "./seed";
import type {
  ConnectLnIndexStore,
  SizeFilter,
  SortOption,
  TorrentCategory,
  TorrentEntry,
} from "./types";

const PRIMARY_DIR = path.join(process.cwd(), ".data");
const PRIMARY_FILE = path.join(PRIMARY_DIR, "connectln-index.json");
const FALLBACK_FILE = path.join(os.tmpdir(), "connectln-index.json");

let resolvedPath: string | null = null;
let memoryStore: ConnectLnIndexStore | null = null;

function createInitialStore(): ConnectLnIndexStore {
  return {
    torrents: SEED_TORRENTS,
    recentSearches: [...DEFAULT_RECENT_SEARCHES],
  };
}

async function ensureWritablePath(): Promise<string> {
  if (resolvedPath) return resolvedPath;

  try {
    await fs.mkdir(PRIMARY_DIR, { recursive: true });
    await fs.access(PRIMARY_DIR, fs.constants.W_OK);
    resolvedPath = PRIMARY_FILE;
    return resolvedPath;
  } catch {
    resolvedPath = FALLBACK_FILE;
    return resolvedPath;
  }
}

export async function readStore(): Promise<ConnectLnIndexStore> {
  if (memoryStore) {
    return memoryStore;
  }

  const target = await ensureWritablePath();
  try {
    const raw = await fs.readFile(target, "utf8");
    const parsed = JSON.parse(raw) as Partial<ConnectLnIndexStore>;
    const store: ConnectLnIndexStore = {
      torrents:
        Array.isArray(parsed.torrents) && parsed.torrents.length > 0
          ? parsed.torrents
          : SEED_TORRENTS,
      recentSearches: Array.isArray(parsed.recentSearches)
        ? parsed.recentSearches
        : [...DEFAULT_RECENT_SEARCHES],
    };
    memoryStore = store;
    return store;
  } catch {
    const initial = createInitialStore();
    memoryStore = initial;
    await writeStore(initial);
    return initial;
  }
}

export async function writeStore(store: ConnectLnIndexStore): Promise<void> {
  memoryStore = store;
  const target = await ensureWritablePath();
  try {
    await fs.writeFile(target, JSON.stringify(store, null, 2), "utf8");
  } catch {
    try {
      resolvedPath = FALLBACK_FILE;
      await fs.writeFile(FALLBACK_FILE, JSON.stringify(store, null, 2), "utf8");
    } catch {
      // Keep in-memory state if both filesystem locations fail
    }
  }
}

export async function getRecentSearches(): Promise<string[]> {
  const store = await readStore();
  return store.recentSearches;
}

export async function addSearchHistory(query: string): Promise<string[]> {
  const cleaned = query.trim();
  const store = await readStore();
  if (!cleaned) {
    return store.recentSearches;
  }

  const normalized = cleaned.toLowerCase();
  const next = [
    cleaned,
    ...store.recentSearches.filter((item) => item.toLowerCase() !== normalized),
  ].slice(0, 10);

  const updated: ConnectLnIndexStore = {
    ...store,
    recentSearches: next,
  };
  await writeStore(updated);
  return next;
}

export async function clearSearchHistory(singleQuery?: string): Promise<string[]> {
  const store = await readStore();
  const next = singleQuery
    ? store.recentSearches.filter(
        (item) => item.toLowerCase() !== singleQuery.trim().toLowerCase()
      )
    : [];

  const updated: ConnectLnIndexStore = {
    ...store,
    recentSearches: next,
  };
  await writeStore(updated);
  return next;
}

export interface TorrentFilterOptions {
  q?: string;
  category?: TorrentCategory | "All" | string;
  size?: SizeFilter | string;
  sort?: SortOption | string;
  section?: "popular" | "recent" | string;
}

const ONE_GB = 1024 * 1024 * 1024;
const FIVE_GB = 5 * ONE_GB;

export async function queryTorrents(
  options: TorrentFilterOptions = {}
): Promise<TorrentEntry[]> {
  const store = await readStore();
  let list = [...store.torrents];

  if (options.section === "popular") {
    list = list.filter((t) => t.popular);
  } else if (options.section === "recent") {
    list = list.filter((t) => t.recent);
  }

  if (options.category && options.category !== "All") {
    list = list.filter(
      (t) => t.category.toLowerCase() === options.category!.toLowerCase()
    );
  }

  if (options.q && options.q.trim().length > 0) {
    const terms = options.q.trim().toLowerCase().split(/\s+/);
    list = list.filter((t) => {
      const haystack = `${t.title} ${t.category} ${t.source} ${t.license} ${t.description}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }

  if (options.size === "lt1") {
    list = list.filter((t) => t.sizeBytes < ONE_GB);
  } else if (options.size === "1to5") {
    list = list.filter((t) => t.sizeBytes >= ONE_GB && t.sizeBytes <= FIVE_GB);
  } else if (options.size === "gt5") {
    list = list.filter((t) => t.sizeBytes > FIVE_GB);
  }

  const sortBy = options.sort ?? "seeders";
  list.sort((a, b) => {
    if (sortBy === "newest") {
      return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
    }
    if (sortBy === "size") {
      return b.sizeBytes - a.sizeBytes;
    }
    return b.seeders - a.seeders;
  });

  return list;
}
