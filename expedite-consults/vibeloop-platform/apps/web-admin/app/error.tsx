'use client';

import React, { useEffect } from 'react';

const AUTO_RELOAD_KEY = 'vl_auto_error_recover_ts';

function isRecoverableChunkOrDomError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || '');
  const name = String((err as any)?.name || '');
  return (
    name === 'ChunkLoadError' ||
    /ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed|Failed to load|network error/i.test(
      msg
    ) ||
    /removeChild|insertBefore|Hydration/i.test(msg)
  );
}

export default function VibeLoopAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const msg = String(error?.message || '');
      if (/removeChild|insertBefore/i.test(msg)) {
        const t = window.setTimeout(() => reset(), 60);
        return () => window.clearTimeout(t);
      }
      const lastReload = Number(window.sessionStorage.getItem(AUTO_RELOAD_KEY) || 0);
      if (Date.now() - lastReload > 15000 && (isRecoverableChunkOrDomError(error) || !lastReload)) {
        window.sessionStorage.setItem(AUTO_RELOAD_KEY, String(Date.now()));
        const u = new URL(window.location.href);
        u.searchParams.set('_vlr', String(Date.now()).slice(-5));
        window.location.replace(u.toString());
      }
    } catch {}
  }, [error, reset]);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#10131D',
        color: '#F8FAFC',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: 440,
          width: '100%',
          padding: '28px 26px',
          borderRadius: 18,
          background: '#161B2E',
          border: '1px solid #2A3454',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            margin: '0 auto 14px',
            borderRadius: 12,
            background: 'linear-gradient(135deg, #0078D4, #7466F5)',
            color: '#FFFFFF',
            fontWeight: 900,
            fontSize: 22,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          V
        </div>
        <h2 style={{ margin: '0 0 8px', fontSize: 19, fontWeight: 900 }}>
          Refreshing VibeLoop Session…
        </h2>
        <p style={{ margin: '0 0 20px', fontSize: 13.5, color: '#94A3B8', lineHeight: 1.5 }}>
          A new VibeLoop update was just published. Tap below to continue straight into your feed.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              try {
                window.location.reload();
              } catch {
                reset();
              }
            }}
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, #10B981, #059669)',
              color: '#042F2E',
              fontSize: 13.5,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            ↻ Reload VibeLoop
          </button>
          <a
            href="/"
            style={{
              padding: '10px 16px',
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#0F1424',
              color: '#E2E8F0',
              fontSize: 13.5,
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            Go to Home
          </a>
        </div>
      </div>
    </div>
  );
}
