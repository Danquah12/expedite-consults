export type TorrentCategory =
  | "Movies"
  | "TV Shows"
  | "Software"
  | "Games"
  | "Music";

export type VerificationBadge = "VIP" | "VERIFIED";

export type LiveSource = "Internet Archive" | "GitHub" | "Curated";

export interface TorrentFileItem {
  path: string;
  size: string;
}

export interface TorrentEntry {
  id: string;
  title: string;
  category: TorrentCategory;
  badge: VerificationBadge;
  size: string;
  sizeBytes: number;
  date: string;
  addedAt: string;
  seeders: number;
  leechers: number;
  infohash: string;
  magnetUri: string;
  trackers: string[];
  license: string;
  source: string;
  description: string;
  popular?: boolean;
  recent?: boolean;
  files: TorrentFileItem[];
  liveSource?: LiveSource;
  externalUrl?: string;
  torrentDownloadUrl?: string;
  stars?: number;
}

export type TorrentItem = TorrentEntry;

export interface ConnectLnIndexStore {
  torrents: TorrentEntry[];
  recentSearches: string[];
}

export type SizeFilter = "any" | "lt1" | "1to5" | "gt5";
export type SortOption = "seeders" | "newest" | "size";
