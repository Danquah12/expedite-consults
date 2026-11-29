export type DownloadStatus = 'downloading' | 'completed' | 'paused' | 'queued' | 'failed';

export type DownloadCategory = 'Video' | 'Music' | 'Documents' | 'Compressed' | 'Programs';

export type SegmentState = 'done' | 'active' | 'pending';

export interface Segment {
  index: number;
  startByte: number;
  endByte: number;
  downloadedBytes: number;
  state: SegmentState;
}

export interface DownloadItem {
  id: string;
  filename: string;
  url: string;
  category: DownloadCategory;
  status: DownloadStatus;
  totalBytes: number;
  downloadedBytes: number;
  speedBps: number;
  speedHistory: number[];
  segments: Segment[];
  connectionsMode: string;
  activeConnections: number;
  maxConnections: number;
  splitsRaces: string;
  reconnects: number;
  serverPushbacks: number;
  source: string;
  speedLimitBps: number | null;
  addedAt: string;
  savePath: string;
  errorMessage?: string;
  liveProbed?: boolean;
  contentType?: string;
  acceptRanges?: boolean;
  httpStatus?: number;
}

export interface CloudFile {
  id: string;
  name: string;
  sizeBytes: number;
  category: DownloadCategory;
  type: 'video' | 'iso' | 'archive' | 'document' | 'audio';
  streamable: boolean;
  directUrl: string;
}

export interface CloudFolder {
  id: string;
  name: string;
  createdAt: string;
  status: 'ready' | 'fetching';
  progress: number;
  totalBytes: number;
  sourceUrl: string;
  files: CloudFile[];
}

export interface CloudFetchState {
  usedBytes: number;
  quotaBytes: number;
  folders: CloudFolder[];
}

export interface AppSettings {
  globalSpeedLimitBps: number | null;
  defaultSavePath: string;
  defaultMaxConnections: number;
  theme: 'dark' | 'light';
  engineVersion: string;
}

export interface ConnectLnFetchDatabase {
  downloads: DownloadItem[];
  cloudFetch: CloudFetchState;
  settings: AppSettings;
}

export type SidebarFilter =
  | { kind: 'status'; value: 'all' | 'downloading' | 'completed' | 'paused_queued' | 'failed' }
  | { kind: 'category'; value: DownloadCategory }
  | { kind: 'workspace'; value: 'cloud_fetch' };
