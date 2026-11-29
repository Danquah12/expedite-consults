'use client';

import React from 'react';
import Link from 'next/link';

type Tab = 'home' | 'discover' | 'podcasts' | 'music' | 'invites' | 'inbox' | 'profile';

const icon = (d: React.ReactNode) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

/** Shared five-tab navigation (left rail on desktop, bottom bar on phones). */
export default function AppNav({ active, unreadCount = 0 }: { active?: Tab; unreadCount?: number }) {
  const cls = (t: Tab) => (active === t ? 'vl-tab vl-tab-active' : 'vl-tab');
  const cur = (t: Tab) => (active === t ? ('page' as const) : undefined);
  return (
    <nav
      aria-label="Main"
      className="vl-nav"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        padding: 12,
        borderRadius: 18,
        background: '#1C2030',
        border: '1px solid #2C3144',
      }}
    >
      <Link href="/" aria-label="Home feed" aria-current={cur('home')} className={cls('home')}>
        {icon(<><path d="M3 11.5 12 4l9 7.5" /><path d="M5 10v10h5v-6h4v6h5V10" /></>)}
        <span>Home</span>
      </Link>
      <Link href="/discover" aria-label="Discover" aria-current={cur('discover')} className={cls('discover')}>
        {icon(<><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>)}
        <span>Discover</span>
      </Link>
      <Link href="/podcasts" aria-label="Podcasts" aria-current={cur('podcasts')} className={cls('podcasts')}>
        {icon(<><rect x="9" y="2" width="6" height="11" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><path d="M12 17v4" /><path d="M8 21h8" /></>)}
        <span>Podcasts</span>
      </Link>
      <Link href="/music" aria-label="Music Hub" aria-current={cur('music')} className={cls('music')}>
        {icon(<><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></>)}
        <span>Music</span>
      </Link>
      <Link href="/invites" aria-label="Email Invites" aria-current={cur('invites')} className={cls('invites')}>
        {icon(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>)}
        <span>Invites</span>
      </Link>
      <Link href="/?create=1" aria-label="Create a video" className="vl-tab vl-tab-create">
        <span className="vl-create-plus" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </span>
        <span>Create</span>
      </Link>
      <Link
        href="/inbox"
        aria-label={unreadCount > 0 ? `Inbox, ${unreadCount} unread` : 'Inbox'}
        aria-current={cur('inbox')}
        className={cls('inbox')}
        style={{ position: 'relative' }}
      >
        {icon(<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.3A8 8 0 1 1 21 12z" />)}
        <span>Inbox</span>
        {unreadCount > 0 && <span className="vl-badge" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </Link>
      <Link href="/profile" aria-label="Profile and tools" aria-current={cur('profile')} className={cls('profile')}>
        {icon(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>)}
        <span>Profile</span>
      </Link>
      <Link href="/suite" aria-label="VibeLoop Suite" className="vl-tab">
        {icon(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>)}
        <span>VL Suite</span>
      </Link>
      <button
        type="button"
        aria-label="Choose platform and studio background"
        onClick={() => {
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('vibeloop-toggle-bg-picker'));
          }
        }}
        className="vl-tab vl-hide-sm"
        style={{ marginTop: 4, borderTop: '1px solid #2C3144', borderRadius: 12 }}
      >
        {icon(<><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m21 15-5-5L5 20" /></>)}
        <span>Background</span>
      </button>
      <button
        type="button"
        data-vl-nav-logout="true"
        aria-label="Log out and return to VibeLoop Suite"
        onClick={async () => {
          await fetch('/api/v1/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'logout' }),
          });
          window.location.href = '/suite';
        }}
        className="vl-tab vl-hide-sm"
        style={{ color: '#FDA4AF', borderRadius: 12 }}
      >
        {icon(<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></>)}
        <span>Log out</span>
      </button>
    </nav>
  );
}
