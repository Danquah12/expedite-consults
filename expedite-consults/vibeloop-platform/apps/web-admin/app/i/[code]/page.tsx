import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getEmailInviteByCode, mutateEmailInviteByCode, readDbAsync } from '@/lib/server-db';
import InviteLandingClient, { type PublicInviteView } from './InviteLandingClient';

export const dynamic = 'force-dynamic';

async function resolveOrigin(): Promise<string> {
  try {
    const h = await headers();
    const proto = h.get('x-forwarded-proto') || 'https';
    const host = h.get('x-forwarded-host') || h.get('host') || 'noctis.social';
    if (host.includes('localhost') || host.startsWith('127.0.0.1')) {
      return `http://${host}`;
    }
    return `${proto}://${host}`;
  } catch {
    return 'https://noctis.social';
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const origin = await resolveOrigin();
  const db = await readDbAsync();
  const inv = await getEmailInviteByCode(db, code);

  if (!inv) {
    return {
      title: 'VibeLoop Invitation',
      description: 'Short Video, Live TV Studio & Podcasts on VibeLoop.',
    };
  }

  const ogImg = inv.coverImageUrl
    ? inv.coverImageUrl.startsWith('/')
      ? `${origin}${inv.coverImageUrl}`
      : inv.coverImageUrl
    : undefined;

  return {
    title: `${inv.headline} — Invited by @${inv.senderUsername} on VibeLoop`,
    description: inv.personalMessage.slice(0, 200),
    openGraph: {
      title: inv.headline,
      description: `Invited by ${inv.senderDisplayName} (@${inv.senderUsername}) on VibeLoop: ${inv.personalMessage.slice(0, 160)}`,
      url: `${origin}/i/${encodeURIComponent(inv.code)}`,
      siteName: 'VibeLoop',
      type: 'website',
      ...(ogImg ? { images: [{ url: ogImg, width: 1200, height: 630 }] } : {}),
    },
    twitter: {
      card: ogImg ? 'summary_large_image' : 'summary',
      title: inv.headline,
      description: inv.personalMessage.slice(0, 180),
      ...(ogImg ? { images: [ogImg] } : {}),
    },
  };
}

export default async function PublicInviteLandingPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const db = await readDbAsync();
  let inv = await getEmailInviteByCode(db, code);

  if (!inv) {
    return (
      <main
        style={{
          minHeight: '100vh',
          background: '#10131D',
          color: '#FAFAFA',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <div
          style={{
            maxWidth: 480,
            width: '100%',
            padding: 32,
            borderRadius: 20,
            background: '#1C2030',
            border: '1px solid #34394C',
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 10px' }}>
            Invitation link not found
          </h1>
          <p style={{ color: '#A8AEC2', fontSize: 14, margin: '0 0 20px' }}>
            This invitation code may have been mistyped, or you can explore VibeLoop directly below.
          </p>
          <Link
            href="/"
            style={{
              display: 'inline-block',
              padding: '12px 22px',
              borderRadius: 999,
              background: '#7466F5',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 14,
              textDecoration: 'none',
            }}
          >
            Go to VibeLoop →
          </Link>
        </div>
      </main>
    );
  }

  // Record invite open automatically
  if (inv.status !== 'revoked') {
    try {
      const updated = await mutateEmailInviteByCode(db, code, (cur) => {
        cur.opensCount = (cur.opensCount || 0) + 1;
        if (!cur.firstOpenedAt) cur.firstOpenedAt = new Date().toISOString();
        if (cur.status === 'sent') cur.status = 'opened';
        return cur;
      });
      if (updated) inv = updated;
    } catch {}
  }

  const view: PublicInviteView = {
    code: inv.code,
    senderUsername: inv.senderUsername,
    senderDisplayName: inv.senderDisplayName,
    senderAvatarColor: inv.senderAvatarColor,
    recipientName: inv.recipientName || null,
    recipientEmailPrefill: inv.recipientEmail || '',
    inviteKind: inv.inviteKind,
    templateTone: inv.templateTone,
    subject: inv.subject,
    headline: inv.headline,
    personalMessage: inv.personalMessage,
    targetPath: inv.targetPath,
    targetLabel: inv.targetLabel,
    coverImageUrl: inv.coverImageUrl || null,
    status: inv.status,
    rsvpName: inv.rsvpName || null,
    rsvpAt: inv.rsvpAt || null,
  };

  return <InviteLandingClient initialInvite={view} />;
}
