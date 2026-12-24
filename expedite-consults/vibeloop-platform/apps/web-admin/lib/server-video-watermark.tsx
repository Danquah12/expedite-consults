import React from 'react';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ImageResponse } from 'next/og';
import { put } from '@vercel/blob';
import ffmpegStatic from 'ffmpeg-static';
import {
  getPodcastEpisodeById,
  mutatePodcastEpisode,
  readDbAsync,
  writeDbAsync,
} from '@/lib/server-db';

const execFileAsync = promisify(execFile);

export const OFFICIAL_WATERMARK_VERSION = 8;

function resolveFfmpegBinary(): string | null {
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const candidates = [
    ffmpegStatic,
    path.join(process.cwd(), 'node_modules', 'ffmpeg-static', exe),
    path.join(process.cwd(), '..', '..', 'node_modules', 'ffmpeg-static', exe),
  ].filter(Boolean) as string[];

  for (const bin of candidates) {
    try {
      if (fs.existsSync(bin)) return bin;
    } catch {}
  }
  return null;
}

export async function renderOfficialWatermarkBadgePng(creatorUsername: string): Promise<Buffer> {
  const cleanHandle = `@${String(creatorUsername || 'vibeloop').replace(/^@/, '').slice(0, 20)}`;
  const img = new ImageResponse(
    (
      <div
        style={{
          width: '320px',
          height: '76px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '8px 14px',
          borderRadius: '18px',
          background: 'rgba(10, 14, 26, 0.86)',
          border: '2px solid rgba(116, 102, 245, 0.88)',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #7466F5 0%, #21C9B7 100%)',
            border: '2px solid rgba(255, 255, 255, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '25px',
            fontWeight: 900,
            color: '#FFFFFF',
          }}
        >
          V
        </div>
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '11px',
            background: 'linear-gradient(135deg, #0A66C2 0%, #DFB063 100%)',
            border: '2px solid rgba(255, 255, 255, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            fontWeight: 900,
            color: '#FFFFFF',
          }}
        >
          C
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span
            style={{
              fontSize: '16.5px',
              fontWeight: 900,
              color: '#FFFFFF',
              lineHeight: 1.08,
              letterSpacing: '-0.3px',
            }}
          >
            VibeLoop AI · noctis.social
          </span>
          <span
            style={{
              fontSize: '12px',
              fontWeight: 800,
              color: '#5EEAD4',
              marginTop: '3px',
              lineHeight: 1.05,
            }}
          >
            {cleanHandle} · ✨ Create Free
          </span>
        </div>
      </div>
    ),
    { width: 348, height: 76 }
  );
  return Buffer.from(await img.arrayBuffer());
}

export async function runFfmpegOfficialWatermark(params: {
  origin: string;
  sourceUrl: string;
  creatorUsername: string;
  itemId: string;
}): Promise<{ url: string; sizeBytes: number }> {
  const ffmpegBin = resolveFfmpegBinary();
  if (!ffmpegBin) {
    throw new Error('FFmpeg binary unavailable on this server.');
  }

  const absSourceUrl =
    params.sourceUrl.startsWith('http://') || params.sourceUrl.startsWith('https://')
      ? params.sourceUrl
      : `${params.origin}${params.sourceUrl}`;

  const workId = `${params.itemId.replace(/[^a-zA-Z0-9_-]/g, '')}-${Date.now()}`;
  const tmpDir = os.tmpdir();
  const inPath = path.join(tmpDir, `vl-in-${workId}.mp4`);
  const wmPath = path.join(tmpDir, `vl-wm-${workId}.png`);
  const outPath = path.join(tmpDir, `vl-out-${workId}.mp4`);

  try {
    const [srcRes, wmBuf] = await Promise.all([
      fetch(absSourceUrl),
      renderOfficialWatermarkBadgePng(params.creatorUsername),
    ]);
    if (!srcRes.ok) {
      throw new Error(`Could not fetch source video (${srcRes.status}).`);
    }
    const srcBuf = Buffer.from(await srcRes.arrayBuffer());
    fs.writeFileSync(inPath, srcBuf);
    fs.writeFileSync(wmPath, wmBuf);

    // Non-obstructive top-right official VibeLoop logo watermark + universal H.264/AAC faststart MP4
    // (Avoids scale2ref so FFmpeg 7.x on Linux repeats the 1-frame PNG across 100% of video frames!)
    const filterGraph =
      "[0:v]scale='trunc(iw/2)*2':'trunc(ih/2)*2'[vid];" +
      "[1:v]scale=208:58[wm];" +
      "[vid][wm]overlay=W-w-20:20:shortest=1:format=auto[vout]";

    await execFileAsync(
      ffmpegBin,
      [
        '-y',
        '-i',
        inPath,
        '-loop',
        '1',
        '-framerate',
        '24',
        '-i',
        wmPath,
        '-filter_complex',
        filterGraph,
        '-map',
        '[vout]',
        '-map',
        '0:a?',
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-crf',
        '25',
        '-maxrate',
        '1350k',
        '-bufsize',
        '2700k',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-ac',
        '2',
        '-movflags',
        '+faststart',
        outPath,
      ],
      { timeout: 52_000, maxBuffer: 10 * 1024 * 1024 }
    );

    const outBuf = fs.readFileSync(outPath);
    if (!outBuf.byteLength) {
      throw new Error('Watermarked MP4 output was empty.');
    }

    const blobKey = `videos/vibeloop-${params.itemId}-vlwm-${Date.now()}.mp4`;
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const uploaded = await put(blobKey, outBuf, {
        access: 'public',
        contentType: 'video/mp4',
        addRandomSuffix: false,
      });
      return { url: uploaded.url, sizeBytes: outBuf.byteLength };
    }

    const localMediaDir = path.join(process.cwd(), '.data', 'media');
    fs.mkdirSync(localMediaDir, { recursive: true });
    const localName = `vibeloop-${params.itemId}-vlwm-${Date.now()}.mp4`;
    fs.writeFileSync(path.join(localMediaDir, localName), outBuf);
    return {
      url: `/api/v1/media/${encodeURIComponent(localName)}`,
      sizeBytes: outBuf.byteLength,
    };
  } finally {
    for (const f of [inPath, wmPath, outPath]) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch {}
    }
  }
}

export async function ensureServerWatermarkedMp4(opts: {
  origin: string;
  videoId?: string;
  podcastId?: string;
  forceRebuild?: boolean;
}): Promise<{
  shareMp4Url: string;
  dlFileName: string;
  cached: boolean;
}> {
  const db = await readDbAsync();

  if (opts.podcastId) {
    const ep = await getPodcastEpisodeById(db, opts.podcastId);
    if (!ep || ep.mediaKind !== 'video' || !ep.mediaUrl) {
      throw new Error('Video podcast episode not found.');
    }
    const dlFileName = `VibeLoop-Podcast-@${ep.creatorUsername}-${ep.id}.mp4`;
    if (!opts.forceRebuild && ep.shareMp4Url && ep.shareMp4Url.includes('-vlwm-')) {
      return { shareMp4Url: ep.shareMp4Url, dlFileName, cached: true };
    }

    try {
      const watermarked = await runFfmpegOfficialWatermark({
        origin: opts.origin,
        sourceUrl: ep.mediaUrl,
        creatorUsername: ep.creatorUsername,
        itemId: ep.id,
      });

      await mutatePodcastEpisode(db, ep.id, (cur) => ({
        ...cur,
        shareMp4Url: watermarked.url,
        shareSizeBytes: watermarked.sizeBytes,
      }));

      return { shareMp4Url: watermarked.url, dlFileName, cached: false };
    } catch {
      // Serverless FFmpeg fallback: podcast studio videos already have the live stage watermark burned in!
      return { shareMp4Url: ep.shareMp4Url || ep.mediaUrl, dlFileName, cached: true };
    }
  }

  if (opts.videoId) {
    const vid = db.videos.find((v) => v.id === opts.videoId);
    if (!vid || (!vid.videoUrl && !vid.shareMp4Url)) {
      throw new Error('Video clip not found.');
    }
    const creator = db.profiles.find((p) => p.userId === vid.creatorId);
    const uname = creator?.username || 'vibeloop';
    const dlFileName = `VibeLoop-@${uname}-${vid.id}.mp4`;

    if (
      !opts.forceRebuild &&
      vid.shareMp4Url &&
      (Number(vid.shareWatermarkVersion || 0) >= OFFICIAL_WATERMARK_VERSION ||
        vid.shareMp4Url.includes('-vlwm-'))
    ) {
      return { shareMp4Url: vid.shareMp4Url, dlFileName, cached: true };
    }

    const rawUrl = vid.videoUrl || vid.shareMp4Url || '';
    try {
      const watermarked = await runFfmpegOfficialWatermark({
        origin: opts.origin,
        sourceUrl: rawUrl,
        creatorUsername: uname,
        itemId: vid.id,
      });

      vid.shareMp4Url = watermarked.url;
      vid.shareWatermarkVersion = OFFICIAL_WATERMARK_VERSION;
      await writeDbAsync(db);

      return { shareMp4Url: watermarked.url, dlFileName, cached: false };
    } catch {
      return { shareMp4Url: vid.shareMp4Url || rawUrl, dlFileName, cached: true };
    }
  }

  throw new Error('Provide videoId or podcastId.');
}
