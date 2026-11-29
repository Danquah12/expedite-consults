'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AppNav from '../components/AppNav';
import { EmailInviteStudio, type EmailInvitePreset } from '../components/EmailInviteStudio';
import type { InviteKind } from '@/lib/server-db';

export default function EmailInvitesHubPage() {
  const [session, setSession] = useState<any>({ authenticated: false, profile: null });
  const [unreadCount, setUnreadCount] = useState(0);
  const [preset, setPreset] = useState<EmailInvitePreset | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const kind = sp.get('kind') as InviteKind | null;
    const title = sp.get('title') || '';
    const target = sp.get('target') || '';
    const entityId = sp.get('id') || '';
    const cover = sp.get('cover') || '';
    if (kind) {
      setPreset({
        inviteKind: kind,
        entityTitle: title || undefined,
        targetPath: target || undefined,
        entityId: entityId || null,
        coverImageUrl: cover || null,
      });
    }

    fetch('/api/v1/invites', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setSession({ authenticated: Boolean(d.authenticated), profile: d.profile });
          setUnreadCount(Number(d.unreadCount || 0));
        }
      })
      .catch(() => {});
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4500);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#10131D',
        color: '#FAFAFA',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Header */}
      <header
        style={{
          height: 64,
          borderBottom: '1px solid #2C3144',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#10131D',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <Link
          href="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            textDecoration: 'none',
            color: '#FAFAFA',
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: '#7466F5',
              color: '#FFFFFF',
              fontWeight: 900,
              fontSize: 19,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            V
          </div>
          <span style={{ fontWeight: 800, fontSize: 19, letterSpacing: -0.3 }}>VibeLoop</span>
          <span
            style={{
              padding: '3px 9px',
              borderRadius: 999,
              background: 'rgba(116,102,245,0.2)',
              border: '1px solid rgba(116,102,245,0.5)',
              color: '#C7D2FE',
              fontSize: 11,
              fontWeight: 800,
            }}
          >
            ✉️ EMAIL & INVITE STUDIO
          </span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link
            href="/live"
            className="vl-hide-sm"
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              border: '1px solid rgba(239,68,68,0.55)',
              background: 'rgba(239,68,68,0.14)',
              color: '#FCA5A5',
              fontWeight: 800,
              fontSize: 12,
              textDecoration: 'none',
            }}
          >
            🔴 Live TV Studio
          </Link>
          <Link
            href="/"
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              background: '#1C2030',
              border: '1px solid #34394C',
              color: '#FAFAFA',
              fontWeight: 800,
              fontSize: 12,
              textDecoration: 'none',
            }}
          >
            ← Back to Feed
          </Link>
          {session.authenticated ? (
            <Link
              href="/profile"
              style={{
                padding: '7px 14px',
                borderRadius: 999,
                background: '#1C2030',
                border: '1px solid #34394C',
                color: '#FAFAFA',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              @{session.profile?.username}
            </Link>
          ) : (
            <Link
              href="/auth"
              style={{
                padding: '8px 15px',
                borderRadius: 999,
                background: '#7466F5',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: 800,
              }}
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 9999,
            maxWidth: 420,
            padding: '12px 18px',
            borderRadius: 12,
            background: '#1C2030',
            border: '1px solid #21C9B7',
            color: '#FAFAFA',
            fontSize: 13,
            fontWeight: 600,
            boxShadow: '0 10px 30px rgba(0,0,0,0.55)',
          }}
        >
          {toast}
        </div>
      )}

      <div
        className="vl-workspace"
        style={{
          flex: 1,
          maxWidth: 1340,
          width: '100%',
          margin: '0 auto',
          padding: '22px 20px 64px',
          display: 'grid',
          gridTemplateColumns: '210px 1fr',
          gap: 24,
          alignItems: 'start',
        }}
      >
        <AppNav active="invites" unreadCount={unreadCount} />

        <main style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 900 }}>
              Invite friends & guests
            </h1>
            <p style={{ margin: 0, fontSize: 13, color: '#A8AEC2', lineHeight: 1.55 }}>
              Pick what you&apos;re inviting them to, add their emails, and send.
            </p>
          </div>

          <EmailInviteStudio preset={preset} compact={false} onNotify={notify} />
        </main>
      </div>
    </div>
  );
}
