import { NextRequest } from 'next/server';
import { readDbAsync } from '@/lib/server-db';
import { createExecutiveVibeLoopOgResponse } from '@/lib/vibeloop-executive-og-card';

export const runtime = 'nodejs';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await context.params;
  const sp = req.nextUrl.searchParams;
  const role = sp.get('role') === 'guest' ? 'guest' : 'viewer';
  const title =
    (sp.get('title') || '').trim().slice(0, 96) ||
    'Live TV Broadcast, Panel & Interactive Presentation';
  const badge =
    (sp.get('badge') || '').trim().slice(0, 36) ||
    (role === 'guest' ? 'VIP GUEST STUDIO PASS' : 'LIVE ON VIBELOOP TV');
  const hostHandle = (sp.get('host') || 'vibeloop').trim().replace(/^@/, '').slice(0, 32);

  const hostHdr = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'noctis.social';
  const proto = req.headers.get('x-forwarded-proto') || (hostHdr.includes('localhost') ? 'http' : 'https');
  const origin = `${proto}://${hostHdr}`;
  const publicOrigin = hostHdr.includes('localhost') ? 'https://noctis.social' : origin;

  let portraitUrl: string | null = null;
  let hostDisplayName = hostHandle;
  try {
    const db = await readDbAsync();
    const prof = db.profiles.find(
      (p) => p.username.toLowerCase() === hostHandle.toLowerCase()
    );
    if (prof) {
      hostDisplayName = prof.displayName || prof.username;
      if (prof.avatarUrl && !prof.avatarUrl.startsWith('/backgrounds/')) {
        portraitUrl = prof.avatarUrl.startsWith('http')
          ? prof.avatarUrl
          : `${origin}${prof.avatarUrl}`;
      }
    }
  } catch {}

  const connectUrl =
    role === 'guest'
      ? `${publicOrigin}/live/${encodeURIComponent(roomId)}?role=guest`
      : `${publicOrigin}/live/${encodeURIComponent(roomId)}?role=viewer`;

  return createExecutiveVibeLoopOgResponse({
    badgeTop: role === 'guest' ? `🎙 ${badge}` : `🔴 ${badge}`,
    headline: title,
    subheadline:
      role === 'guest'
        ? `Invited by @${hostHandle} · 1-Click Camera & Mic Green Room`
        : `Live HD Presentation by @${hostHandle} · Slides & Comments`,
    creatorHandle: hostHandle,
    creatorDisplayName: hostDisplayName,
    creatorRoleLabel: 'Live Broadcast Host',
    portraitUrl,
    connectUrl,
    connectLabel:
      role === 'guest'
        ? '🔗 LINK TO CONNECT & JOIN STUDIO AS GUEST:'
        : '🔗 LINK TO CONNECT & WATCH LIVE BROADCAST:',
    ctaLabel: role === 'guest' ? '🎙 VIP ON-CAMERA GUEST INVITATION' : '🔴 LIVE VIBELOOP TV BROADCAST',
    infoRows: [
      { label: 'Host', value: `@${hostHandle}`, pct: 86 },
      { label: 'Studio Room', value: `Room ${roomId}`, pct: 70 },
      {
        label: 'Access Level',
        value: role === 'guest' ? 'On-Camera Guest (Up to 16)' : 'HD Audience Stream & Chat',
        pct: 92,
      },
      { label: 'Features', value: 'Live Slides · Laser · Q&A Comments', pct: 74 },
    ],
  });
}
