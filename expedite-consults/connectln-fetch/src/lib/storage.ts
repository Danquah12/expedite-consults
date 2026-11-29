import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createSegments } from './format';
import type { ConnectLnFetchDatabase, DownloadItem } from './types';

function makeCompletedSegments(totalBytes: number, count = 4) {
  return createSegments(totalBytes, count, totalBytes);
}

function buildSeedData(): ConnectLnFetchDatabase {
  const ubuntuTotal = 1717986918; // ~1.6 GB
  const ubuntuDownloaded = 170000000; // ~162.1 MB (~9.9%)
  const ubuntuSegments = createSegments(ubuntuTotal, 4, ubuntuDownloaded);

  const downloads: DownloadItem[] = [
    {
      id: 'dl-ubuntu-2604',
      filename: 'Ubuntu-26.04.1-Desktop-amd64.iso',
      url: 'https://releases.ubuntu.com/26.04.1/ubuntu-26.04.1-desktop-amd64.iso',
      category: 'Programs',
      status: 'downloading',
      totalBytes: ubuntuTotal,
      downloadedBytes: ubuntuDownloaded,
      speedBps: 8.5 * 1024 * 1024,
      speedHistory: [
        6.1, 6.4, 7.2, 7.0, 7.8, 8.1, 7.9, 8.4, 8.9, 8.3, 8.6, 9.1, 8.8, 8.2,
        8.7, 9.0, 8.5, 8.1, 8.6, 8.9, 8.4, 8.7, 8.5,
      ],
      segments: ubuntuSegments,
      connectionsMode: 'Auto, peak 4',
      activeConnections: 1,
      maxConnections: 4,
      splitsRaces: '1 / 0',
      reconnects: 0,
      serverPushbacks: 0,
      source: 'Browser extension',
      speedLimitBps: null,
      addedAt: '11/26/2026, 11:47 AM',
      savePath: 'C:\\Users\\connectln\\Downloads',
    },
    {
      id: 'dl-connectln-sdk',
      filename: 'ConnectLn_SDK_v4.2_Reference.pdf',
      url: 'https://docs.connectln.app/sdk/v4.2/ConnectLn_SDK_v4.2_Reference.pdf',
      category: 'Documents',
      status: 'completed',
      totalBytes: 3670016, // 3.5 MB
      downloadedBytes: 3670016,
      speedBps: 0,
      speedHistory: [2.4, 3.6, 4.1],
      segments: makeCompletedSegments(3670016, 2),
      connectionsMode: 'Auto, peak 4',
      activeConnections: 0,
      maxConnections: 4,
      splitsRaces: '1 / 0',
      reconnects: 0,
      serverPushbacks: 0,
      source: 'Browser extension',
      speedLimitBps: null,
      addedAt: '11/26/2026, 10:15 AM',
      savePath: 'C:\\Users\\connectln\\Downloads',
    },
    {
      id: 'dl-blender-450',
      filename: 'Blender-4.5.0-linux-x64.tar.xz',
      url: 'https://download.blender.org/release/Blender4.5/blender-4.5.0-linux-x64.tar.xz',
      category: 'Programs',
      status: 'completed',
      totalBytes: 440401920, // 420 MB
      downloadedBytes: 440401920,
      speedBps: 0,
      speedHistory: [9.4, 10.2, 11.1, 10.8, 11.4, 10.9],
      segments: makeCompletedSegments(440401920, 4),
      connectionsMode: 'Auto, peak 4',
      activeConnections: 0,
      maxConnections: 4,
      splitsRaces: '3 / 1',
      reconnects: 0,
      serverPushbacks: 0,
      source: 'Direct URL',
      speedLimitBps: null,
      addedAt: '11/25/2026, 09:32 PM',
      savePath: 'C:\\Users\\connectln\\Downloads',
    },
    {
      id: 'dl-nasa-artemis',
      filename: 'NASA_Artemis_4K_Mission_Reel.mp4',
      url: 'https://images-assets.nasa.gov/video/Artemis-IV/NASA_Artemis_4K_Mission_Reel.mp4',
      category: 'Video',
      status: 'completed',
      totalBytes: 875560960, // 835 MB
      downloadedBytes: 875560960,
      speedBps: 0,
      speedHistory: [11.2, 12.0, 11.8, 12.5, 11.9, 12.1],
      segments: makeCompletedSegments(875560960, 4),
      connectionsMode: 'Auto, peak 4',
      activeConnections: 0,
      maxConnections: 4,
      splitsRaces: '4 / 0',
      reconnects: 0,
      serverPushbacks: 0,
      source: 'Browser extension',
      speedLimitBps: null,
      addedAt: '11/25/2026, 06:18 PM',
      savePath: 'C:\\Users\\connectln\\Downloads',
    },
    {
      id: 'dl-soc2-framework',
      filename: 'SOC2_Compliance_Framework_2026.pdf',
      url: 'https://trust.connectln.app/compliance/SOC2_Compliance_Framework_2026.pdf',
      category: 'Documents',
      status: 'completed',
      totalBytes: 12373196, // 11.8 MB
      downloadedBytes: 12373196,
      speedBps: 0,
      speedHistory: [4.2, 5.1, 4.9],
      segments: makeCompletedSegments(12373196, 2),
      connectionsMode: 'Auto, peak 4',
      activeConnections: 0,
      maxConnections: 4,
      splitsRaces: '1 / 0',
      reconnects: 0,
      serverPushbacks: 0,
      source: 'Browser extension',
      speedLimitBps: null,
      addedAt: '11/24/2026, 03:40 PM',
      savePath: 'C:\\Users\\connectln\\Downloads',
    },
    {
      id: 'dl-cloud-blueprint',
      filename: 'Cloud_Architecture_Blueprint.pdf',
      url: 'https://docs.connectln.app/architecture/Cloud_Architecture_Blueprint.pdf',
      category: 'Documents',
      status: 'completed',
      totalBytes: 4928307, // 4.7 MB
      downloadedBytes: 4928307,
      speedBps: 0,
      speedHistory: [3.8, 4.4],
      segments: makeCompletedSegments(4928307, 2),
      connectionsMode: 'Auto, peak 4',
      activeConnections: 0,
      maxConnections: 4,
      splitsRaces: '1 / 0',
      reconnects: 0,
      serverPushbacks: 0,
      source: 'Browser extension',
      speedLimitBps: null,
      addedAt: '11/24/2026, 03:38 PM',
      savePath: 'C:\\Users\\connectln\\Downloads',
    },
    {
      id: 'dl-cat9k-iosxe',
      filename: 'cat9k_lite_iosxe.26.01.02.SPA.bin',
      url: 'https://software.cisco.com/download/cat9k/cat9k_lite_iosxe.26.01.02.SPA.bin',
      category: 'Programs',
      status: 'completed',
      totalBytes: 507510784, // 484 MB
      downloadedBytes: 507510784,
      speedBps: 0,
      speedHistory: [7.6, 8.2, 8.9, 8.5, 9.0],
      segments: makeCompletedSegments(507510784, 4),
      connectionsMode: 'Auto, peak 4',
      activeConnections: 0,
      maxConnections: 4,
      splitsRaces: '3 / 0',
      reconnects: 1,
      serverPushbacks: 0,
      source: 'Direct URL',
      speedLimitBps: null,
      addedAt: '11/23/2026, 01:12 PM',
      savePath: 'C:\\Users\\connectln\\Downloads',
    },
    {
      id: 'dl-ambient-flac',
      filename: 'CreativeCommons_Ambient_FLAC_Pack.zip',
      url: 'https://archive.org/download/cc-ambient-flac-2026/CreativeCommons_Ambient_FLAC_Pack.zip',
      category: 'Music',
      status: 'completed',
      totalBytes: 342884352, // 327 MB
      downloadedBytes: 342884352,
      speedBps: 0,
      speedHistory: [6.5, 7.1, 7.8, 8.0],
      segments: makeCompletedSegments(342884352, 4),
      connectionsMode: 'Auto, peak 4',
      activeConnections: 0,
      maxConnections: 4,
      splitsRaces: '3 / 0',
      reconnects: 0,
      serverPushbacks: 0,
      source: 'ConnectLn Cloud Vault',
      speedLimitBps: null,
      addedAt: '11/22/2026, 08:50 PM',
      savePath: 'C:\\Users\\connectln\\Downloads',
    },
    {
      id: 'dl-dataset-paused',
      filename: 'OpenWeights_Telemetry_Snapshot_2026.tar.zst',
      url: 'https://cdn.openweights.org/datasets/OpenWeights_Telemetry_Snapshot_2026.tar.zst',
      category: 'Compressed',
      status: 'paused',
      totalBytes: 989855744, // 944 MB
      downloadedBytes: 475130757, // 48%
      speedBps: 0,
      speedHistory: [5.2, 5.9, 6.4, 6.1, 5.8, 0],
      segments: createSegments(989855744, 4, 475130757),
      connectionsMode: 'Auto, peak 4',
      activeConnections: 0,
      maxConnections: 4,
      splitsRaces: '2 / 0',
      reconnects: 0,
      serverPushbacks: 0,
      source: 'Direct URL',
      speedLimitBps: 5 * 1024 * 1024,
      addedAt: '11/26/2026, 09:05 AM',
      savePath: 'C:\\Users\\connectln\\Downloads',
    },
    {
      id: 'dl-fedora-failed',
      filename: 'Fedora-Workstation-Live-x86_64-42.iso',
      url: 'https://download.fedoraproject.org/pub/fedora/linux/releases/42/Workstation/x86_64/iso/Fedora-Workstation-Live-x86_64-42.iso',
      category: 'Programs',
      status: 'failed',
      totalBytes: 2254857830, // 2.1 GB
      downloadedBytes: 698995927, // ~31%
      speedBps: 0,
      speedHistory: [7.4, 6.8, 4.1, 1.2, 0],
      segments: createSegments(2254857830, 4, 698995927),
      connectionsMode: 'Auto, peak 4',
      activeConnections: 0,
      maxConnections: 4,
      splitsRaces: '2 / 1',
      reconnects: 3,
      serverPushbacks: 2,
      source: 'Browser extension',
      speedLimitBps: null,
      addedAt: '11/25/2026, 11:20 PM',
      savePath: 'C:\\Users\\connectln\\Downloads',
      errorMessage: 'HTTP 503 Service Unavailable — upstream mirror closed range stream',
    },
  ];

  const cloudFetch: ConnectLnFetchDatabase['cloudFetch'] = {
    usedBytes: 1696512000, // 1.58 GB
    quotaBytes: 2147483648, // 2.00 GB
    folders: [
      {
        id: 'cf-big-buck-bunny',
        name: 'Big_Buck_Bunny_4K_OpenMovie',
        createdAt: '11/26/2026, 10:02 AM',
        status: 'ready',
        progress: 100,
        totalBytes: 641728512,
        sourceUrl: 'magnet:?xt=urn:btih:dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c&dn=Big_Buck_Bunny_4K_OpenMovie',
        files: [
          {
            id: 'cff-bbb-mp4',
            name: 'Big_Buck_Bunny_4K_60fps.mp4',
            sizeBytes: 612432896,
            category: 'Video',
            type: 'video',
            streamable: true,
            directUrl: 'https://fetch.connectln.app/node-us1/Big_Buck_Bunny_4K_60fps.mp4',
          },
          {
            id: 'cff-bbb-srt',
            name: 'Subtitles_EN_CC.srt',
            sizeBytes: 131072,
            category: 'Documents',
            type: 'document',
            streamable: false,
            directUrl: 'https://fetch.connectln.app/node-us1/Subtitles_EN_CC.srt',
          },
          {
            id: 'cff-bbb-poster',
            name: 'Blender_Studio_Press_Kit.zip',
            sizeBytes: 29164544,
            category: 'Compressed',
            type: 'archive',
            streamable: false,
            directUrl: 'https://fetch.connectln.app/node-us1/Blender_Studio_Press_Kit.zip',
          },
        ],
      },
      {
        id: 'cf-ubuntu-iso',
        name: 'Ubuntu_26_04_LTS_ISO',
        createdAt: '11/25/2026, 08:14 PM',
        status: 'ready',
        progress: 100,
        totalBytes: 1054783488,
        sourceUrl: 'https://releases.ubuntu.com/26.04/ubuntu-26.04-live-server-amd64.iso',
        files: [
          {
            id: 'cff-ubuntu-server',
            name: 'ubuntu-26.04-live-server-amd64.iso',
            sizeBytes: 1054779392,
            category: 'Programs',
            type: 'iso',
            streamable: false,
            directUrl: 'https://fetch.connectln.app/node-us1/ubuntu-26.04-live-server-amd64.iso',
          },
          {
            id: 'cff-ubuntu-sha',
            name: 'SHA256SUMS.txt',
            sizeBytes: 4096,
            category: 'Documents',
            type: 'document',
            streamable: false,
            directUrl: 'https://fetch.connectln.app/node-us1/SHA256SUMS.txt',
          },
        ],
      },
    ],
  };

  return {
    downloads,
    cloudFetch,
    settings: {
      globalSpeedLimitBps: null,
      defaultSavePath: 'C:\\Users\\connectln\\Downloads',
      defaultMaxConnections: 4,
      theme: 'dark',
      engineVersion: '1.0',
    },
  };
}

let resolvedStorePath: string | null = null;
let writeQueue: Promise<void> = Promise.resolve();

async function getStorePath(): Promise<string> {
  if (resolvedStorePath) return resolvedStorePath;

  const primaryDir = path.join(process.cwd(), '.data');
  const primaryPath = path.join(primaryDir, 'connectln-fetch.json');
  try {
    await fs.mkdir(primaryDir, { recursive: true });
    await fs.access(primaryDir, fs.constants.W_OK);
    resolvedStorePath = primaryPath;
    return primaryPath;
  } catch {
    const fallbackPath = path.join(os.tmpdir(), 'connectln-fetch.json');
    resolvedStorePath = fallbackPath;
    return fallbackPath;
  }
}

export async function readDatabase(): Promise<ConnectLnFetchDatabase> {
  const filePath = await getStorePath();
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as ConnectLnFetchDatabase;
    if (!parsed || !Array.isArray(parsed.downloads) || !parsed.cloudFetch) {
      throw new Error('Malformed database');
    }
    return parsed;
  } catch {
    const seed = buildSeedData();
    await writeDatabase(seed);
    return seed;
  }
}

export async function writeDatabase(data: ConnectLnFetchDatabase): Promise<void> {
  const filePath = await getStorePath();
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
  });
  await writeQueue;
}

export async function mutateDatabase<T>(
  updater: (db: ConnectLnFetchDatabase) => Promise<T> | T
): Promise<{ db: ConnectLnFetchDatabase; result: T }> {
  const db = await readDatabase();
  const result = await updater(db);
  await writeDatabase(db);
  return { db, result };
}
