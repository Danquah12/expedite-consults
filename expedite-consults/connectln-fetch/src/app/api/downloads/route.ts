import { NextRequest, NextResponse } from 'next/server';
import {
  createSegments,
  formatTimestampNow,
  inferCategoryFromFilename,
} from '@/lib/format';
import { mutateDatabase, readDatabase } from '@/lib/storage';
import type { AppSettings, DownloadCategory, DownloadItem, DownloadStatus } from '@/lib/types';

export async function GET() {
  const db = await readDatabase();
  return NextResponse.json({
    downloads: db.downloads,
    settings: db.settings,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      url?: string;
      filename?: string;
      category?: DownloadCategory;
      totalBytes?: number;
      maxConnections?: number;
      speedLimitBps?: number | null;
      savePath?: string;
      source?: string;
      status?: DownloadStatus;
      liveProbed?: boolean;
      contentType?: string;
      acceptRanges?: boolean;
      httpStatus?: number;
    };

    const rawUrl = (body.url ?? '').trim();
    if (!rawUrl) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    let derivedName = body.filename?.trim() ?? '';
    if (!derivedName) {
      try {
        const parsed = new URL(rawUrl);
        const lastPart = parsed.pathname.split('/').filter(Boolean).pop();
        derivedName = lastPart ? decodeURIComponent(lastPart) : 'download_payload.bin';
      } catch {
        derivedName = 'download_payload.bin';
      }
    }

    const totalBytes =
      typeof body.totalBytes === 'number' && body.totalBytes > 0
        ? Math.round(body.totalBytes)
        : 368 * 1024 * 1024; // default 368 MB if not probed

    const maxConnections = Math.max(1, Math.min(8, body.maxConnections ?? 4));
    const category = body.category ?? inferCategoryFromFilename(derivedName);
    const initialStatus: DownloadStatus = body.status ?? 'downloading';

    const { result: created } = await mutateDatabase((db) => {
      const id = `dl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const item: DownloadItem = {
        id,
        filename: derivedName,
        url: rawUrl,
        category,
        status: initialStatus,
        totalBytes,
        downloadedBytes: 0,
        speedBps: initialStatus === 'downloading' ? 8.2 * 1024 * 1024 : 0,
        speedHistory: initialStatus === 'downloading' ? [4.8, 6.2, 7.5, 8.2] : [0],
        segments: createSegments(totalBytes, maxConnections, 0),
        connectionsMode: maxConnections === 1 ? 'Single stream' : `Auto, peak ${maxConnections}`,
        activeConnections: initialStatus === 'downloading' ? 1 : 0,
        maxConnections,
        splitsRaces: '1 / 0',
        reconnects: 0,
        serverPushbacks: 0,
        source: body.source ?? 'Direct URL',
        speedLimitBps: body.speedLimitBps ?? null,
        addedAt: formatTimestampNow(),
        savePath: body.savePath?.trim() || db.settings.defaultSavePath,
        ...(typeof body.liveProbed === 'boolean' ? { liveProbed: body.liveProbed } : {}),
        ...(body.contentType ? { contentType: body.contentType } : {}),
        ...(typeof body.acceptRanges === 'boolean' ? { acceptRanges: body.acceptRanges } : {}),
        ...(typeof body.httpStatus === 'number' ? { httpStatus: body.httpStatus } : {}),
      };
      db.downloads.unshift(item);
      return item;
    });

    return NextResponse.json({ download: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      settings?: Partial<AppSettings>;
      batchAction?: 'resume' | 'pause' | 'delete';
      ids?: string[];
    };

    const { db } = await mutateDatabase((database) => {
      if (body.settings) {
        database.settings = {
          ...database.settings,
          ...body.settings,
        };
      }

      if (body.batchAction && Array.isArray(body.ids) && body.ids.length > 0) {
        const idSet = new Set(body.ids);
        if (body.batchAction === 'delete') {
          database.downloads = database.downloads.filter((d) => !idSet.has(d.id));
        } else if (body.batchAction === 'pause') {
          database.downloads = database.downloads.map((d) =>
            idSet.has(d.id) && d.status === 'downloading'
              ? { ...d, status: 'paused', speedBps: 0, activeConnections: 0 }
              : d
          );
        } else if (body.batchAction === 'resume') {
          database.downloads = database.downloads.map((d) =>
            idSet.has(d.id) && (d.status === 'paused' || d.status === 'queued' || d.status === 'failed')
              ? {
                  ...d,
                  status: 'downloading',
                  speedBps: d.speedBps > 0 ? d.speedBps : 7.8 * 1024 * 1024,
                  activeConnections: 1,
                  errorMessage: undefined,
                }
              : d
          );
        }
      }
    });

    return NextResponse.json({
      downloads: db.downloads,
      settings: db.settings,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to update downloads or settings' }, { status: 400 });
  }
}
