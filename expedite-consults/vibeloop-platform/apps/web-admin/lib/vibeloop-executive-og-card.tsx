import React from 'react';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ImageResponse } from 'next/og';
import { put } from '@vercel/blob';
import ffmpegStatic from 'ffmpeg-static';

const execFileAsync = promisify(execFile);

export interface ExecutiveShareCardSpec {
  badgeTop: string;
  headline: string;
  subheadline: string;
  creatorHandle: string;
  creatorDisplayName: string;
  creatorRoleLabel: string;
  portraitUrl?: string | null;
  connectUrl: string;
  connectLabel?: string;
  infoRows: [
    { label: string; value: string; pct?: number },
    { label: string; value: string; pct?: number },
    { label: string; value: string; pct?: number },
    { label: string; value: string; pct?: number }
  ];
  ctaLabel?: string;
}

function resolveFfmpegBin(): string | null {
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const candidates = [
    ffmpegStatic,
    path.join(process.cwd(), 'node_modules', 'ffmpeg-static', exe),
    path.join(process.cwd(), '..', '..', 'node_modules', 'ffmpeg-static', exe),
  ].filter(Boolean) as string[];
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) return c;
    } catch {}
  }
  return null;
}

export async function extractSpeakerPortraitFromVideo(opts: {
  origin: string;
  videoUrl: string;
  itemId: string;
}): Promise<{ dataUri: string; uploadedUrl: string | null } | null> {
  const ffmpegBin = resolveFfmpegBin();
  if (!ffmpegBin || !opts.videoUrl) return null;

  const absUrl =
    opts.videoUrl.startsWith('http://') || opts.videoUrl.startsWith('https://')
      ? opts.videoUrl
      : `${opts.origin}${opts.videoUrl}`;

  const workId = `${opts.itemId.replace(/[^a-zA-Z0-9_-]/g, '')}-${Date.now()}`;
  const tmpDir = os.tmpdir();
  const inVid = path.join(tmpDir, `vl-p-in-${workId}.mp4`);
  const outJpg = path.join(tmpDir, `vl-p-out-${workId}.jpg`);

  try {
    const res = await fetch(absUrl);
    if (!res.ok) return null;
    fs.writeFileSync(inVid, Buffer.from(await res.arrayBuffer()));

    const cropFilter = "crop='min(iw,ih)':'min(iw,ih)',scale=440:440";
    try {
      await execFileAsync(
        ffmpegBin,
        ['-y', '-ss', '00:00:01.50', '-i', inVid, '-vf', cropFilter, '-frames:v', '1', '-q:v', '3', outJpg],
        { timeout: 18_000 }
      );
    } catch {}

    if (!fs.existsSync(outJpg) || fs.statSync(outJpg).size < 1000) {
      await execFileAsync(
        ffmpegBin,
        ['-y', '-i', inVid, '-vf', cropFilter, '-frames:v', '1', '-q:v', '3', outJpg],
        { timeout: 18_000 }
      );
    }

    if (!fs.existsSync(outJpg)) return null;
    const jpgBuf = fs.readFileSync(outJpg);
    if (jpgBuf.byteLength < 800) return null;

    const dataUri = `data:image/jpeg;base64,${jpgBuf.toString('base64')}`;
    let uploadedUrl: string | null = null;
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      try {
        const up = await put(`portraits/speaker-${opts.itemId}-${Date.now()}.jpg`, jpgBuf, {
          access: 'public',
          contentType: 'image/jpeg',
          addRandomSuffix: false,
        });
        uploadedUrl = up.url;
      } catch {}
    }
    return { dataUri, uploadedUrl };
  } catch {
    return null;
  } finally {
    for (const p of [inVid, outJpg]) {
      try {
        if (fs.existsSync(p)) fs.unlinkSync(p);
      } catch {}
    }
  }
}

/**
 * Generates the Official 1080x1080 BIG SQUARE VibeLoop Executive Share Card
 * with Speaker Portrait + Broadcast Headline + Dual Midnight Navy Panels + Full Connect Link!
 */
export function createExecutiveVibeLoopOgResponse(spec: ExecutiveShareCardSpec): ImageResponse {
  const cleanHandle = `@${String(spec.creatorHandle || 'vibeloop').replace(/^@/, '')}`;
  const initials = String(spec.creatorDisplayName || cleanHandle.slice(1) || 'VL')
    .trim()
    .slice(0, 2)
    .toUpperCase();
  const titleText = String(spec.headline || 'VibeLoop Official Broadcast').slice(0, 110);
  const subText = String(spec.subheadline || 'Official VibeLoop Broadcast').slice(0, 78);
  const ctaText = spec.ctaLabel || '▶ OFFICIAL VIBELOOP BROADCAST';
  const connectHeading = spec.connectLabel || '🔗 LINK TO CONNECT & WATCH ON VIBELOOP:';
  const cleanConnectUrl = String(spec.connectUrl || 'https://noctis.social').trim();

  return new ImageResponse(
    (
      <div
        style={{
          width: '1080px',
          height: '1080px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#FFFFFF',
          color: '#0B1320',
          fontFamily: 'sans-serif',
          border: '4px solid #CBD5E1',
          padding: '34px 40px',
          boxSizing: 'border-box',
        }}
      >
        {/* ZONE 1: GIANT OFFICIAL [V⚡] VIBELOOP BRAND HEADER */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '22px',
            width: '100%',
            height: '122px',
          }}
        >
          <svg width="112" height="112" viewBox="0 0 120 120">
            <rect x="6" y="6" width="104" height="104" rx="26" fill="#0B1320" />
            <path
              d="M28 30 L47 30 L60 72 L73 30 L92 30 L67 94 L53 94 Z"
              fill="#FFFFFF"
            />
            <path
              d="M62 62 L98 26 L84 68 L100 68 L56 114 L68 74 L54 74 Z"
              fill="#0A66FF"
            />
          </svg>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline' }}>
              <span
                style={{
                  fontSize: '74px',
                  fontWeight: 900,
                  color: '#0B1320',
                  letterSpacing: '3px',
                  lineHeight: 1,
                }}
              >
                VIBE
              </span>
              <span
                style={{
                  fontSize: '74px',
                  fontWeight: 900,
                  color: '#0A66FF',
                  letterSpacing: '3px',
                  lineHeight: 1,
                }}
              >
                L
              </span>
              <span
                style={{
                  fontSize: '74px',
                  fontWeight: 900,
                  color: '#0B1320',
                  letterSpacing: '3px',
                  lineHeight: 1,
                }}
              >
                OOP
              </span>
            </div>
            <span
              style={{
                fontSize: '14.5px',
                fontWeight: 800,
                color: '#475569',
                letterSpacing: '2px',
              }}
            >
              OFFICIAL VIDEO · PODCASTS · LIVE BROADCAST STUDIO
            </span>
          </div>
        </div>

        {/* ZONE 2: CIRCULAR BLUE-RINGED SPEAKER PORTRAIT + FULL WRITTEN BROADCAST HEADLINE */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: '26px',
            width: '100%',
            height: '262px',
          }}
        >
          <div
            style={{
              width: '246px',
              height: '262px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: '206px',
                height: '206px',
                borderRadius: '103px',
                border: '7px solid #0A66FF',
                background: '#EEF2FF',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {spec.portraitUrl ? (
                <img
                  src={spec.portraitUrl}
                  width={206}
                  height={206}
                  style={{
                    width: '206px',
                    height: '206px',
                    objectFit: 'cover',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '206px',
                    height: '206px',
                    background: 'linear-gradient(145deg, #0B1320 0%, #1E293B 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF',
                  }}
                >
                  <span style={{ fontSize: '68px', fontWeight: 900, color: '#38BDF8' }}>{initials}</span>
                  <span style={{ fontSize: '14px', fontWeight: 800, color: '#CBD5E1', marginTop: '4px' }}>
                    VIBELOOP
                  </span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
              <span style={{ fontSize: '17px', fontWeight: 900, color: '#0B1320' }}>
                {cleanHandle.slice(0, 22)}
              </span>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              height: '242px',
              borderRadius: '20px',
              background: '#F8FAFC',
              border: '2.5px solid #BFDBFE',
              padding: '22px 26px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <div
                style={{
                  display: 'flex',
                  padding: '5px 14px',
                  borderRadius: '8px',
                  background: '#0A66FF',
                  color: '#FFFFFF',
                  fontSize: '13.5px',
                  fontWeight: 900,
                  letterSpacing: '0.6px',
                }}
              >
                {spec.badgeTop.toUpperCase()}
              </div>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 900,
                  color: '#1D4ED8',
                  letterSpacing: '0.6px',
                }}
              >
                {spec.creatorRoleLabel.toUpperCase()}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                fontSize: titleText.length > 56 ? '29px' : '35px',
                fontWeight: 900,
                color: '#0B1320',
                lineHeight: 1.18,
              }}
            >
              {titleText}
            </div>

            <div
              style={{
                display: 'flex',
                fontSize: '17px',
                fontWeight: 800,
                color: '#334155',
              }}
            >
              {subText}
            </div>
          </div>
        </div>

        {/* ZONE 3: DUAL MIDNIGHT NAVY EXECUTIVE PANELS */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            gap: '22px',
            width: '100%',
            height: '386px',
          }}
        >
          <div
            style={{
              flex: 1,
              height: '100%',
              background: '#08101E',
              borderTop: '8px solid #0A66FF',
              padding: '20px 24px 18px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 900,
                  color: '#60A5FA',
                  letterSpacing: '0.9px',
                }}
              >
                VIBELOOP HD BROADCAST STREAM
              </span>
              <span style={{ fontSize: '20px', fontWeight: 900, color: '#FFFFFF' }}>
                {`${spec.creatorDisplayName.slice(0, 26)} (${cleanHandle.slice(0, 18)})`}
              </span>
            </div>

            <svg width="438" height="214" viewBox="0 0 438 214">
              <defs>
                <linearGradient id="vlSqArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0A66FF" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#0A66FF" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <line x1="16" y1="42" x2="422" y2="42" stroke="#162238" strokeWidth="1.5" />
              <line x1="16" y1="96" x2="422" y2="96" stroke="#162238" strokeWidth="1.5" />
              <line x1="16" y1="150" x2="422" y2="150" stroke="#162238" strokeWidth="1.5" />
              <path
                d="M 22 186 L 94 146 L 154 166 L 228 96 L 298 56 L 360 82 L 416 26 L 416 198 L 22 198 Z"
                fill="url(#vlSqArea)"
              />
              <path
                d="M 22 186 L 94 146 L 154 166 L 228 96 L 298 56 L 360 82 L 416 26"
                fill="none"
                stroke="#0A66FF"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {[
                [22, 186],
                [94, 146],
                [154, 166],
                [228, 96],
                [298, 56],
                [360, 82],
                [416, 26],
              ].map(([cx, cy], idx) => (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r="7.5"
                  fill="#08101E"
                  stroke="#FFFFFF"
                  strokeWidth="4"
                />
              ))}
            </svg>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '10px 16px',
                borderRadius: '10px',
                background: '#0A66FF',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 900,
                letterSpacing: '0.6px',
              }}
            >
              {ctaText}
            </div>
          </div>

          <div
            style={{
              flex: 1,
              height: '100%',
              background: '#08101E',
              borderTop: '8px solid #DFB063',
              padding: '20px 24px 18px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxSizing: 'border-box',
            }}
          >
            {spec.infoRows.map((row, idx) => {
              const isGold = idx % 2 === 1;
              const fillBg = isGold ? '#DFB063' : '#0A66FF';
              const textCol = isGold ? '#08101E' : '#FFFFFF';
              const pct = Math.max(58, Math.min(96, row.pct ?? (isGold ? 74 : 88)));
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    width: '100%',
                  }}
                >
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 900,
                      color: isGold ? '#FCD34D' : '#93C5FD',
                      letterSpacing: '0.8px',
                    }}
                  >
                    {row.label.toUpperCase().slice(0, 34)}
                  </span>
                  <div
                    style={{
                      width: '100%',
                      height: '46px',
                      borderRadius: '8px',
                      background: '#1E293B',
                      display: 'flex',
                      alignItems: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: fillBg,
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        paddingLeft: '14px',
                        paddingRight: '12px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '15.5px',
                          fontWeight: 900,
                          color: textCol,
                        }}
                      >
                        {String(row.value || '').slice(0, 38)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ZONE 4: FULL-WIDTH "LINK TO CONNECT" BANNER ON THE BIG SQUARE CARD */}
        <div
          style={{
            width: '100%',
            height: '148px',
            borderRadius: '20px',
            background: '#08101E',
            border: '3.5px solid #0A66FF',
            padding: '16px 26px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <span
              style={{
                fontSize: '14.5px',
                fontWeight: 900,
                color: '#DFB063',
                letterSpacing: '1px',
              }}
            >
              {connectHeading}
            </span>
            <span
              style={{
                fontSize: '12.5px',
                fontWeight: 800,
                color: '#93C5FD',
                letterSpacing: '0.6px',
              }}
            >
              OPEN IN ANY PHONE OR COMPUTER BROWSER
            </span>
          </div>

          <div
            style={{
              width: '100%',
              height: '74px',
              borderRadius: '12px',
              background: '#0E1C36',
              border: '2px solid #3B82F6',
              padding: '0 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxSizing: 'border-box',
            }}
          >
            <span
              style={{
                fontSize: cleanConnectUrl.length > 44 ? '24px' : '30px',
                fontWeight: 900,
                color: '#FFFFFF',
                letterSpacing: '0.3px',
              }}
            >
              {cleanConnectUrl.slice(0, 56)}
            </span>

            <div
              style={{
                display: 'flex',
                padding: '9px 18px',
                borderRadius: '999px',
                background: '#DFB063',
                color: '#08101E',
                fontSize: '14px',
                fontWeight: 900,
              }}
            >
              CONNECT →
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1080,
      headers: {
        'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
        'CDN-Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
      },
    }
  );
}
