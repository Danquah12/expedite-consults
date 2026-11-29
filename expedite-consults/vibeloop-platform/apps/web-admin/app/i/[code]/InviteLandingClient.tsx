'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export interface PublicInviteView {
  code: string;
  senderUsername: string;
  senderDisplayName: string;
  senderAvatarColor: string;
  recipientName: string | null;
  recipientEmailPrefill: string;
  inviteKind:
    | 'platform_join'
    | 'live_tv_guest'
    | 'live_tv_watch'
    | 'video_watch'
    | 'podcast_episode';
  templateTone: string;
  subject: string;
  headline: string;
  personalMessage: string;
  targetPath: string;
  targetLabel: string;
  coverImageUrl: string | null;
  status: string;
  rsvpName: string | null;
  rsvpAt: string | null;
}

export default function InviteLandingClient({
  initialInvite,
}: {
  initialInvite: PublicInviteView;
}) {
  const [invite, setInvite] = useState<PublicInviteView>(initialInvite);
  const [rsvpName, setRsvpName] = useState(initialInvite.rsvpName || initialInvite.recipientName || '');
  const [rsvpEmail, setRsvpEmail] = useState(initialInvite.recipientEmailPrefill || '');
  const [rsvpNote, setRsvpNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<string | null>(
    initialInvite.rsvpAt
      ? `✓ RSVP confirmed as ${initialInvite.rsvpName || 'Guest'}!`
      : null
  );
  const [rsvpError, setRsvpError] = useState<string | null>(null);

  const registerHref = `/auth?tab=register&invite=${encodeURIComponent(invite.code)}${
    invite.recipientEmailPrefill ? `&email=${encodeURIComponent(invite.recipientEmailPrefill)}` : ''
  }${invite.recipientName ? `&name=${encodeURIComponent(invite.recipientName)}` : ''}`;

  const primaryHref =
    invite.inviteKind === 'platform_join' ? registerHref : invite.targetPath || '/';

  const badgeLabels: Record<PublicInviteView['inviteKind'], string> = {
    platform_join: '✨ VIP INVITATION TO VIBELOOP',
    live_tv_guest: '🔴 LIVE TV STUDIO GUEST DIAL-IN PASS',
    live_tv_watch: '📺 LIVE TV BROADCAST & PRESS PASS',
    video_watch: '🎬 FEATURED HD VIDEO BROADCAST',
    podcast_episode: '🎙️ VIBELOOP PODCAST INVITATION',
  };

  const handleRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim() || submitting) return;
    setSubmitting(true);
    setRsvpError(null);
    try {
      const res = await fetch('/api/v1/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'rsvp',
          code: invite.code,
          name: rsvpName.trim(),
          email: rsvpEmail.trim(),
          note: rsvpNote.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRsvpError(data.error || 'Could not submit RSVP.');
        return;
      }
      if (data.invite) setInvite(data.invite);
      setRsvpFeedback(`✓ Thank you, ${rsvpName.trim()}! @${invite.senderUsername} has been notified.`);
      setRsvpNote('');
    } catch {
      setRsvpError('Network error — please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (invite.status === 'revoked') {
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
            This invitation is no longer active
          </h1>
          <p style={{ color: '#A8AEC2', fontSize: 14, margin: '0 0 20px' }}>
            You can still explore live broadcasts, short videos, and podcasts on VibeLoop below.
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
            Explore VibeLoop →
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at top, #1E1B4B 0%, #10131D 58%)',
        color: '#FAFAFA',
        padding: '32px 18px 64px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      {/* Brand Top Bar */}
      <div
        style={{
          maxWidth: 640,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 22,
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
              fontSize: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            V
          </div>
          <span style={{ fontWeight: 800, fontSize: 19, letterSpacing: -0.3 }}>VibeLoop</span>
        </Link>

        <Link
          href={registerHref}
          style={{
            padding: '8px 15px',
            borderRadius: 999,
            background: 'rgba(116,102,245,0.18)',
            border: '1px solid rgba(116,102,245,0.55)',
            color: '#C7D2FE',
            fontSize: 12,
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          Claim Free Account
        </Link>
      </div>

      {/* Main Invitation Card */}
      <div
        style={{
          maxWidth: 640,
          width: '100%',
          borderRadius: 24,
          background: '#181C2B',
          border: '1px solid #343C56',
          boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
          overflow: 'hidden',
        }}
      >
        {/* Card Header Banner */}
        <div
          style={{
            padding: '22px 26px',
            background: 'linear-gradient(135deg, rgba(116,102,245,0.25) 0%, rgba(33,201,183,0.14) 100%)',
            borderBottom: '1px solid #2C334B',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                background: invite.senderAvatarColor || '#7466F5',
                color: '#10131D',
                fontWeight: 900,
                fontSize: 18,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {(invite.senderDisplayName || invite.senderUsername || 'V')[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 800, color: '#FAFAFA' }}>
                {invite.senderDisplayName}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#A5B4FC' }}>
                @{invite.senderUsername} invited you on VibeLoop
              </div>
            </div>
          </div>

          <span
            style={{
              padding: '5px 12px',
              borderRadius: 999,
              background: 'rgba(16,19,29,0.65)',
              border: '1px solid rgba(165,180,252,0.4)',
              color: '#E0E7FF',
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: 0.3,
            }}
          >
            {badgeLabels[invite.inviteKind]}
          </span>
        </div>

        {/* Body */}
        <div style={{ padding: '26px 26px 28px' }}>
          <h1 style={{ margin: '0 0 16px', fontSize: 24, fontWeight: 900, lineHeight: 1.3 }}>
            {invite.headline}
          </h1>

          <div
            style={{
              padding: '16px 18px',
              borderRadius: 14,
              background: '#10131D',
              borderLeft: '4px solid #7466F5',
              color: '#E2E8F0',
              fontSize: 15,
              lineHeight: 1.65,
              whiteSpace: 'pre-line',
              marginBottom: 20,
            }}
          >
            {invite.personalMessage}
          </div>

          {invite.coverImageUrl && (
            <Link
              href={primaryHref}
              style={{
                display: 'block',
                marginBottom: 22,
                borderRadius: 14,
                overflow: 'hidden',
                border: '1px solid #2E364F',
              }}
            >
              <img
                src={invite.coverImageUrl}
                alt={invite.headline}
                style={{ width: '100%', height: 'auto', display: 'block' }}
              />
            </Link>
          )}

          {/* Primary & Secondary CTA Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 26 }}>
            <Link
              href={primaryHref}
              style={{
                flex: '1 1 260px',
                textAlign: 'center',
                padding: '15px 24px',
                borderRadius: 999,
                background: '#7466F5',
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: 15,
                textDecoration: 'none',
                boxShadow: '0 10px 26px rgba(116,102,245,0.4)',
              }}
            >
              {invite.targetLabel}
            </Link>

            {invite.inviteKind !== 'platform_join' ? (
              <Link
                href={registerHref}
                style={{
                  padding: '15px 20px',
                  borderRadius: 999,
                  background: '#22283C',
                  border: '1px solid #394260',
                  color: '#FAFAFA',
                  fontWeight: 800,
                  fontSize: 14,
                  textDecoration: 'none',
                  textAlign: 'center',
                }}
              >
                ✨ Also Join VibeLoop Free
              </Link>
            ) : (
              <Link
                href="/"
                style={{
                  padding: '15px 20px',
                  borderRadius: 999,
                  background: '#22283C',
                  border: '1px solid #394260',
                  color: '#FAFAFA',
                  fontWeight: 800,
                  fontSize: 14,
                  textDecoration: 'none',
                  textAlign: 'center',
                }}
              >
                Explore Videos & Live TV →
              </Link>
            )}
          </div>

          {/* 1-Click External Guest RSVP (No Account Required!) */}
          <div
            style={{
              padding: 18,
              borderRadius: 16,
              background: '#121624',
              border: '1px solid #2A3147',
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 800, color: '#5EEAD4', marginBottom: 4 }}>
              📩 Quick Guest RSVP to @{invite.senderUsername} (No Login Needed)
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 12, color: '#94A3B8' }}>
              Let {invite.senderDisplayName} know you received their invitation or confirm your attendance.
            </p>

            {rsvpFeedback && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(34,197,94,0.16)',
                  border: '1px solid rgba(34,197,94,0.45)',
                  color: '#86EFAC',
                  fontSize: 13,
                  fontWeight: 700,
                  marginBottom: 12,
                }}
              >
                {rsvpFeedback}
              </div>
            )}

            {rsvpError && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(244,63,94,0.16)',
                  border: '1px solid rgba(244,63,94,0.45)',
                  color: '#FDA4AF',
                  fontSize: 13,
                  marginBottom: 12,
                }}
              >
                {rsvpError}
              </div>
            )}

            <form onSubmit={handleRsvp} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <input
                  required
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Your Name *"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid #343C56',
                    background: '#181C2B',
                    color: '#FAFAFA',
                    fontSize: 13,
                  }}
                />
                <input
                  type="email"
                  value={rsvpEmail}
                  onChange={(e) => setRsvpEmail(e.target.value)}
                  placeholder="Your Email (optional)"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid #343C56',
                    background: '#181C2B',
                    color: '#FAFAFA',
                    fontSize: 13,
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input
                  value={rsvpNote}
                  onChange={(e) => setRsvpNote(e.target.value)}
                  placeholder="Optional note (e.g. See you on air at 3 PM!)"
                  style={{
                    flex: '1 1 220px',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid #343C56',
                    background: '#181C2B',
                    color: '#FAFAFA',
                    fontSize: 13,
                  }}
                />
                <button
                  type="submit"
                  disabled={submitting || !rsvpName.trim()}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#21C9B7',
                    color: '#0F172A',
                    fontWeight: 900,
                    fontSize: 13,
                    cursor: submitting ? 'wait' : 'pointer',
                  }}
                >
                  {submitting ? 'Sending...' : '✓ Send RSVP'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
