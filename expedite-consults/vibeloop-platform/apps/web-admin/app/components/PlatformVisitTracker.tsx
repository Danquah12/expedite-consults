'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const HUB_ENDPOINT = 'https://bazaar-standalone.vercel.app/api/order-email';

function isFilteredHost(host: string): boolean {
  const h = (host || '').toLowerCase();
  return (
    !h ||
    h.includes('localhost') ||
    h.includes('127.0.0.1') ||
    h.includes('-kwesi-asiedus-projects.vercel.app')
  );
}

function getOrCreateSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem('ec_trk_sid');
    if (existing) return existing;
    const sid = 'vl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    window.sessionStorage.setItem('ec_trk_sid', sid);
    return sid;
  } catch {
    return 'vl_' + Date.now().toString(36);
  }
}

function detectSource(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = (params.get('utm_source') || '').trim();
    if (utm) return utm;
    if (params.get('gclid') || params.get('srsltid')) return 'Google Shopping';
    if (params.get('fbclid')) return 'Meta (FB/IG)';
    if (params.get('ttclid')) return 'TikTok';
    if (params.get('msclkid')) return 'Microsoft/Bing';
    return document.referrer ? '' : 'Direct';
  } catch {
    return 'Direct';
  }
}

export function PlatformVisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isFilteredHost(window.location.hostname)) return;

    const payload = {
      action: 'track_event',
      platform: 'vibeloop',
      eventType: 'page_view',
      sessionId: getOrCreateSessionId(),
      source: detectSource(),
      referrer: document.referrer || '',
      pagePath: pathname || '/',
    };

    fetch(HUB_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify(payload),
    }).catch(() => {});
  }, [pathname]);

  return null;
}
