import { NextRequest, NextResponse } from "next/server";
import { searchLiveOpenIndex } from "@/lib/live-index";
import { queryTorrents, readStore } from "@/lib/storage";
import type { TorrentEntry } from "@/lib/types";

export const dynamic = "force-dynamic";

const ONE_GB = 1024 * 1024 * 1024;
const FIVE_GB = 5 * ONE_GB;

function filterLiveBySize(items: TorrentEntry[], size: string): TorrentEntry[] {
  if (size === "lt1") {
    return items.filter((item) => item.sizeBytes < ONE_GB);
  }
  if (size === "1to5") {
    return items.filter(
      (item) => item.sizeBytes >= ONE_GB && item.sizeBytes <= FIVE_GB
    );
  }
  if (size === "gt5") {
    return items.filter((item) => item.sizeBytes > FIVE_GB);
  }
  return items;
}

function sortLiveItems(items: TorrentEntry[], sort: string): TorrentEntry[] {
  if (sort === "newest") {
    return [...items].sort(
      (a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime()
    );
  }
  if (sort === "size") {
    return [...items].sort((a, b) => b.sizeBytes - a.sizeBytes);
  }
  return items;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "All";
  const size = searchParams.get("size") ?? "any";
  const sort = searchParams.get("sort") ?? "seeders";
  const section = searchParams.get("section") ?? "";
  const live = searchParams.get("live") ?? "";

  const trimmedQuery = q.trim();
  const shouldSearchLive = trimmedQuery.length > 0 || live === "1";
  const liveQuery = trimmedQuery.length > 0 ? trimmedQuery : "open source";

  const [curatedTorrents, store, rawLiveTorrents] = await Promise.all([
    queryTorrents({ q, category, size, sort, section }),
    readStore(),
    shouldSearchLive
      ? searchLiveOpenIndex(liveQuery, category)
      : Promise.resolve([] as TorrentEntry[]),
  ]);

  const filteredLive = sortLiveItems(
    filterLiveBySize(rawLiveTorrents, size),
    sort
  );

  const seenIds = new Set<string>();
  const combined: TorrentEntry[] = [];

  for (const item of filteredLive) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      combined.push(item);
    }
  }

  for (const item of curatedTorrents) {
    const normalizedItem: TorrentEntry = item.liveSource
      ? item
      : { ...item, liveSource: "Curated" };
    if (!seenIds.has(normalizedItem.id)) {
      seenIds.add(normalizedItem.id);
      combined.push(normalizedItem);
    }
  }

  const counts = store.torrents.reduce<Record<string, number>>(
    (acc, item) => {
      acc.All = (acc.All ?? 0) + 1;
      acc[item.category] = (acc[item.category] ?? 0) + 1;
      return acc;
    },
    { All: 0 }
  );

  const dataSource: "LIVE_API" | "CURATED" =
    filteredLive.length > 0 ? "LIVE_API" : "CURATED";

  return NextResponse.json({
    torrents: combined,
    total: combined.length,
    liveCount: filteredLive.length,
    dataSource,
    counts,
  });
}
