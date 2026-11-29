import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getLiveRoomMeta } from '@/lib/server-db';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ roomId: string }>;
}): Promise<Metadata> {
  const { roomId } = await params;
  const h = await headers();
  const hostHdr = h.get('x-forwarded-host') || h.get('host') || 'noctis.social';
  const proto = h.get('x-forwarded-proto') || (hostHdr.includes('localhost') ? 'http' : 'https');
  const origin = `${proto}://${hostHdr}`;

  const cleanRoom = decodeURIComponent(roomId || 'studio');
  const meta = await getLiveRoomMeta(cleanRoom);

  const showTitle = meta?.title || 'Live TV Interview, Panel & Classroom';
  const hostName = meta?.hostDisplayName || (meta?.hostUsername ? `@${meta.hostUsername}` : 'VibeLoop Host');
  const hostHandle = meta?.hostUsername || 'vibeloop';
  const badge = meta?.badge || 'OFFICIAL STUDIO GUEST PASS';

  const title = `🔴 Click Card to Join — ${showTitle.slice(0, 60)}`;
  const description = `Live Studio with ${hostName} on VibeLoop · Tap card to connect`;
  const ogImage = `${origin}/api/v1/og/live/${encodeURIComponent(cleanRoom)}?role=guest&title=${encodeURIComponent(
    showTitle
  )}&host=${encodeURIComponent(hostHandle)}&badge=${encodeURIComponent(badge)}&card=sq7`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${origin}/live/${encodeURIComponent(cleanRoom)}`,
      type: 'website',
      siteName: 'VibeLoop',
      images: [
        {
          url: ogImage,
          width: 1080,
          height: 1080,
          type: 'image/png',
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default function LiveStudioRoomLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
