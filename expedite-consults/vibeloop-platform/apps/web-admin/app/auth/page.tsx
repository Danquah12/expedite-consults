'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

/**
 * VibeLoop Executive Account Portal (Register, Sign In, Verify & Password Reset)
 * Styled in the Emerald, Deep Forest & Sage Enterprise Aesthetic — 100% Pure VibeLoop Identity.
 */
export default function AuthPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'login' | 'register' | 'verify' | 'reset'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStage, setResetStage] = useState<'request' | 'confirm'>('request');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isLocalDev, setIsLocalDev] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [inviteMeta, setInviteMeta] = useState<any>(null);
  const [nextDestination, setNextDestination] = useState<string>('/');

  useEffect(() => {
    setIsLocalDev(/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname));
    const sp = new URLSearchParams(window.location.search);
    const inv = sp.get('invite') || '';
    const requestedTab = sp.get('tab') || sp.get('mode');
    const preEmail = sp.get('email') || '';
    const preName = sp.get('name') || '';
    const nextUrl = sp.get('next') || '/';
    setNextDestination(nextUrl);

    if (requestedTab === 'login' || requestedTab === 'signin') {
      setTab('login');
    } else if (requestedTab === 'reset') {
      setTab('reset');
    } else {
      // Default to Register when arriving from the Suite showcase
      setTab('register');
    }

    if (preEmail) setEmail(preEmail);
    if (preName) setDisplayName(preName);
    if (inv) {
      setInviteCode(inv);
      fetch(`/api/v1/invites?code=${encodeURIComponent(inv)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.invite) {
            setInviteMeta(d.invite);
            if (!preEmail && d.invite.recipientEmailPrefill) {
              setEmail(d.invite.recipientEmailPrefill);
            }
            if (!preName && d.invite.recipientName) {
              setDisplayName(d.invite.recipientName);
            }
          }
        })
        .catch(() => {});
    }
  }, []);

  const sanitizeHandle = (val: string) => {
    let raw = String(val || '').trim().replace(/^@+/, '');
    if (raw.includes('@')) {
      raw = raw.split('@')[0] || raw;
    }
    return raw.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 30);
  };

  // Live case-insensitive username availability check
  useEffect(() => {
    const cleaned = sanitizeHandle(username);
    if (tab !== 'register' || cleaned.length < 3) {
      setUsernameStatus(null);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await fetch(
        `/api/v1/users/me?checkUsername=${encodeURIComponent(cleaned)}`
      ).then((r) => r.json());
      setUsernameStatus(
        res.available
          ? `✓ @${res.username} is available`
          : `✓ @${res.username} found — click Create Account to sync & sign in`
      );
    }, 250);
    return () => clearTimeout(timer);
  }, [username, tab]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await runSubmit();
    } catch {
      setError('Network problem — please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const runSubmit = async () => {
    setError(null);
    setMessage(null);

    if (tab === 'login') {
      const res = await fetch('/api/v1/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requiresVerification) {
          setTab('verify');
          if (data.devVerificationCode) setCode(data.devVerificationCode);
        }
        setError(data.error || 'Sign in failed');
        return;
      }
      try {
        sessionStorage.setItem('vl_entered_realm', '1');
        localStorage.removeItem('vl_cached_feed_v1');
        localStorage.removeItem('vl_cached_feed_v2');
        localStorage.removeItem('vl_watched_clips_v1');
        localStorage.setItem(
          'vl_cached_session_v1',
          JSON.stringify({
            authenticated: true,
            sessionId: data.sessionId || null,
            user: data.user || null,
            profile: data.profile || null,
          })
        );
      } catch {}
      window.location.href = data.user?.role === 'admin' ? '/admin' : nextDestination || '/';
      return;
    }

    if (tab === 'register') {
      const effectiveUsername =
        sanitizeHandle(username) ||
        sanitizeHandle(email.split('@')[0] || '') ||
        sanitizeHandle(displayName) ||
        'creator';
      const res = await fetch('/api/v1/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          email,
          password,
          username: effectiveUsername,
          displayName: displayName.trim() || effectiveUsername,
          inviteCode: inviteCode || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Registration failed');
        return;
      }
      if (data.authenticated) {
        try {
          sessionStorage.setItem('vl_entered_realm', '1');
          localStorage.removeItem('vl_cached_feed_v1');
          localStorage.removeItem('vl_cached_feed_v2');
          localStorage.removeItem('vl_watched_clips_v1');
          localStorage.setItem(
            'vl_cached_session_v1',
            JSON.stringify({
              authenticated: true,
              sessionId: data.sessionId || null,
              user: data.user || null,
              profile: data.profile || null,
            })
          );
        } catch {}
        window.location.href = nextDestination && nextDestination !== '/' ? nextDestination : '/';
        return;
      }
      setTab('verify');
      if (data.devVerificationCode) setCode(data.devVerificationCode);
      setMessage(data.message || 'Account created! Enter the verification code.');
      return;
    }

    if (tab === 'verify') {
      const res = await fetch('/api/v1/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify_email', email, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Verification failed');
        return;
      }
      try {
        sessionStorage.setItem('vl_entered_realm', '1');
        localStorage.removeItem('vl_cached_feed_v1');
        localStorage.removeItem('vl_cached_feed_v2');
        localStorage.removeItem('vl_watched_clips_v1');
        localStorage.removeItem('vl_cached_session_v1');
      } catch {}
      window.location.href = nextDestination || '/';
      return;
    }

    if (tab === 'reset') {
      if (resetStage === 'request') {
        const res = await fetch('/api/v1/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'request_reset', email }),
        });
        const data = await res.json();
        if (data.sent === false) {
          setError(data.message);
          return;
        }
        setResetStage('confirm');
        if (data.devResetCode) setCode(data.devResetCode);
        setMessage(
          data.devResetCode
            ? `Reset code issued (Local Dev Inbox Code: ${data.devResetCode})`
            : data.message
        );
      } else {
        const res = await fetch('/api/v1/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'confirm_reset', email, code, newPassword }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Reset failed');
          return;
        }
        setTab('login');
        setPassword('');
        setMessage(data.message);
      }
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #EAEDE6 0%, #D4DFD7 45%, #063724 100%)',
        color: '#072217',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Top Emerald Announcement Ribbon */}
      <div
        style={{
          background: '#041F14',
          color: '#A7F3D0',
          padding: '8px 20px',
          fontSize: 12,
          fontWeight: 800,
          textAlign: 'center',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <span>★ VibeLoop Realm Gateway · Create your account or sign in to unlock all broadcast modules</span>
        <Link href="/suite" style={{ color: '#34D399', textDecoration: 'underline', fontWeight: 900 }}>
          ← Explore VibeLoop Suite
        </Link>
      </div>

      {/* Main Split-Screen Executive Login & Registration Showcase */}
      <div
        style={{
          flex: 1,
          maxWidth: 1120,
          width: '100%',
          margin: '0 auto',
          padding: '36px 24px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 32,
          alignItems: 'center',
          boxSizing: 'border-box',
        }}
      >
        {/* Left Panel: VibeLoop Realm Value Proposition & Module Preview */}
        <div
          style={{
            padding: '36px 32px',
            borderRadius: 24,
            background: '#041F14',
            color: '#F4F5F0',
            border: '1px solid rgba(52, 211, 153, 0.35)',
            boxShadow: '0 24px 60px rgba(4, 31, 20, 0.35)',
          }}
        >
          <Link
            href="/suite"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              textDecoration: 'none',
              color: '#FFFFFF',
              marginBottom: 18,
            }}
          >
            <span
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: '#10B981',
                color: '#04130C',
                fontWeight: 900,
                fontSize: 19,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              V
            </span>
            <span style={{ fontWeight: 900, fontSize: 22, letterSpacing: -0.4 }}>
              VibeLoop <span style={{ color: '#34D399' }}>Realm</span>
            </span>
          </Link>

          <h2 style={{ margin: '0 0 12px', fontSize: 30, fontWeight: 900, lineHeight: 1.15 }}>
            Your All-in-One Creator, Broadcast &amp; Commerce Workspace.
          </h2>
          <p style={{ margin: '0 0 22px', fontSize: 14.5, lineHeight: 1.6, color: '#D1FAE5' }}>
            Register or sign in once to enter the VibeLoop Realm and unlock 4K vertical &amp; widescreen stages, multi-hour Live TV rooms, episodic series, and verified retailer deals.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
            {[
              { icon: '▶', title: 'For You 4K Stage', sub: 'VLAURA + VL4K + VLCHAP' },
              { icon: '🛍️', title: 'VL Market', sub: 'Walmart, Best Buy & Bazaar' },
              { icon: '🎞️', title: 'VL Series', sub: 'Episodic Masterclasses' },
              { icon: '🎙️', title: 'Podcast & Live TV', sub: 'Co-Branded [V][C] Export' },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  padding: '14px 12px',
                  borderRadius: 14,
                  background: '#07291B',
                  border: '1px solid rgba(52, 211, 153, 0.25)',
                }}
              >
                <div style={{ fontSize: 20, marginBottom: 4 }}>{item.icon}</div>
                <div style={{ fontSize: 13, fontWeight: 900, color: '#34D399' }}>{item.title}</div>
                <div style={{ fontSize: 11, color: '#A7F3D0', marginTop: 2 }}>{item.sub}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid rgba(52, 211, 153, 0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#A7F3D0' }}>
            <span>🛡️ Protected by VLCERT SHA-256 Provenance</span>
            <Link href="/suite" style={{ color: '#34D399', fontWeight: 800, textDecoration: 'none' }}>
              ← Back to Suite Overview
            </Link>
          </div>
        </div>

        {/* Right Panel: Crisp White/Sage Registration & Sign-In Card */}
        <main
          data-vl-auth-card="true"
          style={{
            padding: '34px 32px',
            borderRadius: 24,
            background: '#FFFFFF',
            color: '#072217',
            border: '1px solid #CFD8CC',
            boxShadow: '0 24px 60px rgba(4, 31, 20, 0.18)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: '#063724',
                  color: '#34D399',
                  fontWeight: 900,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                V
              </span>
              <span style={{ fontSize: 14, fontWeight: 900, color: '#063724' }}>VibeLoop Account Portal</span>
            </div>
            <Link href="/suite" style={{ fontSize: 12, fontWeight: 800, color: '#059669', textDecoration: 'none' }}>
              ← Suite
            </Link>
          </div>

          <h1 style={{ fontSize: 26, fontWeight: 900, margin: '4px 0 6px', color: '#041E13' }}>
            {tab === 'login'
              ? 'Sign In to Enter the Realm'
              : tab === 'register'
              ? 'Create Your VibeLoop Account'
              : tab === 'verify'
              ? 'Verify Email Address'
              : 'Reset Your Password'}
          </h1>
          <p style={{ margin: '0 0 18px', fontSize: 13, color: '#334155' }}>
            {tab === 'register'
              ? 'Register below to unlock the For You 4K Stage, VL Market, VL Series, and Creator Studio.'
              : 'Enter your credentials to continue into the VibeLoop Realm.'}
          </p>

          {inviteMeta && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: '#ECFDF5',
                border: '1px solid #10B981',
                color: '#065F46',
                fontSize: 13,
                lineHeight: 1.5,
                marginBottom: 16,
              }}
            >
              ✨ <strong>{inviteMeta.senderDisplayName}</strong> (@{inviteMeta.senderUsername}) invited you to VibeLoop! Create your account below to connect automatically.
            </div>
          )}

          {/* Tab Switcher: Register | Sign In | Reset */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: 6,
              padding: 4,
              borderRadius: 12,
              background: '#EAEDE6',
              marginBottom: 18,
            }}
          >
            {(['register', 'login', 'reset'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setError(null);
                  setMessage(null);
                  setTab(t);
                }}
                style={{
                  padding: '9px 10px',
                  borderRadius: 9,
                  border: 'none',
                  background: tab === t ? '#063724' : 'transparent',
                  color: tab === t ? '#FFFFFF' : '#1E3A2F',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                {t === 'register' ? 'Create Account' : t === 'login' ? 'Sign In' : 'Reset'}
              </button>
            ))}
          </div>

          {error && (
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: '#FEF2F2',
                border: '1px solid #EF4444',
                color: '#991B1B',
                fontSize: 13,
                fontWeight: 700,
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}
          {message && (
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: '#ECFDF5',
                border: '1px solid #10B981',
                color: '#065F46',
                fontSize: 13,
                fontWeight: 700,
                marginBottom: 14,
              }}
            >
              {message}
            </div>
          )}

          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {tab === 'register' && (
              <>
                <div>
                  <label style={lblStyle}>Full Name / Channel Display Name</label>
                  <input
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. King Asiedu"
                    style={inpStyle}
                  />
                </div>
                <div>
                  <label style={lblStyle}>Username Handle</label>
                  <input
                    required
                    name="vl_handle"
                    autoComplete="off"
                    value={username}
                    onChange={(e) => {
                      const val = e.target.value;
                      // If browser autofill drops a full email address into Username Handle, extract the handle automatically
                      if (val.includes('@') && val.includes('.')) {
                        if (!email) setEmail(val.trim());
                        setUsername(sanitizeHandle(val));
                      } else {
                        setUsername(val);
                      }
                    }}
                    placeholder="e.g. kasiedu"
                    style={{ ...inpStyle, marginBottom: 4 }}
                  />
                  {usernameStatus && (
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: usernameStatus.startsWith('✓') ? '#059669' : '#DC2626',
                      }}
                    >
                      {usernameStatus}
                    </div>
                  )}
                </div>
              </>
            )}

            <div>
              <label style={lblStyle}>{tab === 'login' ? 'Email Address or @Username' : 'Email Address'}</label>
              <input
                required
                name="email"
                autoComplete="email"
                type={tab === 'login' ? 'text' : 'email'}
                value={email}
                onChange={(e) => {
                  const nextEmail = e.target.value;
                  setEmail(nextEmail);
                  if (tab === 'register' && !username.trim() && nextEmail.includes('@')) {
                    setUsername(sanitizeHandle(nextEmail.split('@')[0]));
                  }
                }}
                placeholder={tab === 'login' ? 'you@example.com or @username' : 'you@example.com'}
                style={inpStyle}
              />
            </div>

            {(tab === 'login' || tab === 'register') && (
              <div>
                <label style={lblStyle}>Password</label>
                <input
                  required
                  name="password"
                  autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (6+ chars)"
                  style={inpStyle}
                />
              </div>
            )}

            {tab === 'verify' && (
              <div>
                <label style={lblStyle}>6-Digit Verification Code</label>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  style={inpStyle}
                />
              </div>
            )}

            {tab === 'reset' && resetStage === 'confirm' && (
              <>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="6-digit reset code"
                  style={inpStyle}
                />
                <input
                  required
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (8+ chars)"
                  style={inpStyle}
                />
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '14px 18px',
                borderRadius: 10,
                border: 'none',
                background: '#063724',
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: 14.5,
                cursor: submitting ? 'wait' : 'pointer',
                opacity: submitting ? 0.65 : 1,
                marginTop: 6,
                boxShadow: '0 10px 24px rgba(6, 55, 36, 0.25)',
              }}
            >
              {submitting
                ? 'Authenticating…'
                : tab === 'login'
                ? 'Sign In & Enter VibeLoop Realm →'
                : tab === 'register'
                ? 'Create Account & Enter VibeLoop Realm →'
                : tab === 'verify'
                ? 'Verify Email & Continue →'
                : resetStage === 'request'
                ? 'Send Password Reset Code'
                : 'Save New Password'}
            </button>
          </form>

          {tab === 'login' && isLocalDev && (
            <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #E2E8F0', fontSize: 12, color: '#475569' }}>
              <div style={{ marginBottom: 8, fontWeight: 700 }}>Quick-Fill Seeded Test Accounts:</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('alex@vibeloop.app');
                    setPassword('CreatorPass99');
                  }}
                  style={quickBtnStyle}
                >
                  Creator (@alex_builds)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@vibeloop.app');
                    setPassword('AdminPass99');
                  }}
                  style={quickBtnStyle}
                >
                  Staff Admin (@staff_admin)
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

const lblStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 800,
  color: '#1E3A2F',
  marginBottom: 4,
};

const inpStyle: React.CSSProperties = {
  width: '100%',
  padding: '11px 14px',
  borderRadius: 10,
  border: '1px solid #CBD5E1',
  background: '#F8FAFC',
  color: '#0F172A',
  fontSize: 14,
  boxSizing: 'border-box',
};

const quickBtnStyle: React.CSSProperties = {
  flex: 1,
  padding: '8px 10px',
  borderRadius: 8,
  border: '1px solid #CBD5E1',
  background: '#F8FAFC',
  color: '#063724',
  fontSize: 12,
  fontWeight: 700,
  cursor: 'pointer',
};
