import { NextRequest, NextResponse } from 'next/server';
import { mutateDatabase } from '@/lib/storage';
import type { DownloadItem, DownloadStatus, Segment } from '@/lib/types';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      action?: 'pause' | 'resume' | 'retry';
      status?: DownloadStatus;
      downloadedBytes?: number;
      speedBps?: number;
      speedHistory?: number[];
      segments?: Segment[];
      speedLimitBps?: number | null;
      activeConnections?: number;
      reconnects?: number;
      serverPushbacks?: number;
    };

    const { result: updated } = await mutateDatabase<DownloadItem | null>((db) => {
      const idx = db.downloads.findIndex((item) => item.id === id);
      if (idx === -1) return null;

      const current = db.downloads[idx];
      let next: DownloadItem = { ...current };

      if (body.action === 'pause') {
        next.status = 'paused';
        next.speedBps = 0;
        next.activeConnections = 0;
      } else if (body.action === 'resume' || body.action === 'retry') {
        next.status = 'downloading';
        next.speedBps = current.speedBps > 0 ? current.speedBps : 8.1 * 1024 * 1024;
        next.activeConnections = 1;
        next.errorMessage = undefined;
        if (body.action === 'retry') {
          next.reconnects = current.reconnects + 1;
        }
      }

      if (body.status !== undefined) next.status = body.status;
      if (typeof body.downloadedBytes === 'number') {
        next.downloadedBytes = Math.min(next.totalBytes, Math.max(0, body.downloadedBytes));
      }
      if (typeof body.speedBps === 'number') next.speedBps = Math.max(0, body.speedBps);
      if (Array.isArray(body.speedHistory)) next.speedHistory = body.speedHistory.slice(-32);
      if (Array.isArray(body.segments)) next.segments = body.segments;
      if (body.speedLimitBps !== undefined) next.speedLimitBps = body.speedLimitBps;
      if (typeof body.activeConnections === 'number') next.activeConnections = body.activeConnections;
      if (typeof body.reconnects === 'number') next.reconnects = body.reconnects;
      if (typeof body.serverPushbacks === 'number') next.serverPushbacks = body.serverPushbacks;

      if (next.downloadedBytes >= next.totalBytes && next.totalBytes > 0) {
        next.status = 'completed';
        next.speedBps = 0;
        next.activeConnections = 0;
        next.segments = next.segments.map((s) => ({
          ...s,
          downloadedBytes: s.endByte - s.startByte + 1,
          state: 'done',
        }));
      }

      db.downloads[idx] = next;
      return next;
    });

    if (!updated) {
      return NextResponse.json({ error: 'Download not found' }, { status: 404 });
    }

    return NextResponse.json({ download: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update download' }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { result: deleted } = await mutateDatabase<boolean>((db) => {
    const before = db.downloads.length;
    db.downloads = db.downloads.filter((item) => item.id !== id);
    return db.downloads.length < before;
  });

  if (!deleted) {
    return NextResponse.json({ error: 'Download not found' }, { status: 404 });
  }

  return NextResponse.json({ deletedId: id });
}
