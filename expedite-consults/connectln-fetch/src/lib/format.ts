import type { DownloadCategory, Segment } from './types';

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
  const value = bytes / Math.pow(k, i);
  if (i === 0) return `${Math.round(value)} B`;
  if (i === 3) {
    // Show 2 decimals for GB if >= 1 GB for clean quota / ISO precision when needed
    const d = decimals === 2 ? 2 : 1;
    return `${value.toFixed(d)} ${units[i]}`;
  }
  return `${value.toFixed(value >= 100 ? 0 : decimals)} ${units[i]}`;
}

export function formatSpeed(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '0.0 MB/s';
  const mb = bytesPerSec / (1024 * 1024);
  if (mb >= 0.1) return `${mb.toFixed(1)} MB/s`;
  const kb = bytesPerSec / 1024;
  return `${kb.toFixed(0)} KB/s`;
}

export function formatEta(remainingBytes: number, speedBps: number): string {
  if (remainingBytes <= 0) return '0s';
  if (!Number.isFinite(speedBps) || speedBps <= 0) return 'Calculating...';
  const totalSeconds = Math.max(1, Math.round(remainingBytes / speedBps));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  if (minutes > 0) return `${minutes}m ${seconds}s left`;
  return `${seconds}s left`;
}

export function formatTimestampNow(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${mm}/${dd}/${yyyy}, ${hours}:${minutes} ${ampm}`;
}

export function inferCategoryFromFilename(filename: string): DownloadCategory {
  const lower = filename.toLowerCase();
  if (/\.(mp4|mkv|avi|mov|webm|m4v)$/.test(lower)) return 'Video';
  if (/\.(mp3|flac|wav|aac|ogg|m4a)$/.test(lower)) return 'Music';
  if (/\.(pdf|doc|docx|txt|md|csv|xlsx|pptx|srt)$/.test(lower)) return 'Documents';
  if (/\.(zip|rar|7z|tar\.gz|tgz|tar\.zst|zst|bz2)$/.test(lower)) return 'Compressed';
  return 'Programs';
}

export function createSegments(totalBytes: number, count: number, downloadedBytes = 0): Segment[] {
  const safeCount = Math.max(1, Math.min(8, count));
  const chunkSize = Math.floor(totalBytes / safeCount);
  const segments: Segment[] = [];
  let remainingDownloaded = Math.max(0, Math.min(totalBytes, downloadedBytes));

  for (let i = 0; i < safeCount; i++) {
    const startByte = i * chunkSize;
    const endByte = i === safeCount - 1 ? totalBytes - 1 : (i + 1) * chunkSize - 1;
    const segLength = Math.max(1, endByte - startByte + 1);
    const segDownloaded = Math.min(segLength, remainingDownloaded);
    remainingDownloaded = Math.max(0, remainingDownloaded - segDownloaded);

    let state: Segment['state'] = 'pending';
    if (segDownloaded >= segLength) {
      state = 'done';
    } else if (segDownloaded > 0 || (i === 0 && downloadedBytes > 0)) {
      state = 'active';
    } else if (i === 0 && downloadedBytes === 0) {
      state = 'active';
    }

    segments.push({
      index: i,
      startByte,
      endByte,
      downloadedBytes: segDownloaded,
      state,
    });
  }

  return segments;
}

export function distributeBytesAcrossSegments(
  segments: Segment[],
  deltaBytes: number,
  totalBytes: number
): Segment[] {
  if (deltaBytes <= 0 || segments.length === 0) return segments;
  const next = segments.map((s) => ({ ...s }));

  // Advance active segments first; if none active, activate next pending
  let activeIndices = next
    .map((s, idx) => (s.state === 'active' ? idx : -1))
    .filter((idx) => idx !== -1);

  if (activeIndices.length === 0) {
    const firstPending = next.findIndex((s) => s.state === 'pending');
    if (firstPending !== -1) {
      next[firstPending].state = 'active';
      activeIndices = [firstPending];
    }
  }

  let remaining = deltaBytes;
  for (const idx of activeIndices) {
    if (remaining <= 0) break;
    const seg = next[idx];
    const segCap = seg.endByte - seg.startByte + 1;
    const room = Math.max(0, segCap - seg.downloadedBytes);
    const add = Math.min(room, remaining);
    seg.downloadedBytes += add;
    remaining -= add;
    if (seg.downloadedBytes >= segCap) {
      seg.downloadedBytes = segCap;
      seg.state = 'done';
    }
  }

  // Cascade overflow to subsequent pending segments
  while (remaining > 0) {
    const nextPending = next.findIndex((s) => s.state === 'pending' || (s.state === 'active' && s.downloadedBytes < s.endByte - s.startByte + 1));
    if (nextPending === -1) break;
    const seg = next[nextPending];
    const segCap = seg.endByte - seg.startByte + 1;
    const room = Math.max(0, segCap - seg.downloadedBytes);
    const add = Math.min(room, remaining);
    seg.downloadedBytes += add;
    remaining -= add;
    seg.state = seg.downloadedBytes >= segCap ? 'done' : 'active';
  }

  // Ensure at least one pending segment becomes active if download isn't finished
  const totalDownloaded = next.reduce((acc, s) => acc + s.downloadedBytes, 0);
  if (totalDownloaded < totalBytes && !next.some((s) => s.state === 'active')) {
    const pendingIdx = next.findIndex((s) => s.state === 'pending');
    if (pendingIdx !== -1) {
      next[pendingIdx].state = 'active';
    }
  }

  return next;
}
