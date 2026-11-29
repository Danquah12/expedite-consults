'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

/**
 * Screen 19 · Live Moderation Queue & Immutable Audit History (SAFE-03, ADMIN-01, ADMIN-02)
 */
export default function ModerationQueuePage() {
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch('/api/v1/admin/reports');
    if (res.status === 403) {
      router.push('/admin/login');
      return;
    }
    const data = await res.json();
    setReports(data.reports || []);
    setAuditLogs(data.auditLogs || []);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (reportId: string, action: string) => {
    await fetch('/api/v1/admin/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reportId, action }),
    });
    load();
  };

  if (loading) {
    return <main style={{ padding: 48, textAlign: 'center' }}>Loading moderation queue...</main>;
  }

  return (
    <main style={{ maxWidth: 1120, margin: '0 auto', padding: '36px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
        <Link href="/admin" style={{ color: '#9D95FF', textDecoration: 'none', fontSize: 13, fontWeight: 700 }}>
          ← Back to Admin Dashboard (18)
        </Link>
        <Link href="/" style={{ color: '#E4E4E7', textDecoration: 'none', fontSize: 13 }}>
          Public Feed →
        </Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24 }}>
        <section>
          <div style={{ fontSize: 12, color: '#9D95FF', fontWeight: 700 }}>Trust & Safety Queue</div>
          <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 16 }}>Reported Content ({reports.length})</h1>
          {reports.map((r) => (
            <div key={r.id} style={{ padding: 18, borderRadius: 14, background: '#1C2030', border: '1px solid #34394C', marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <strong>{r.id} • {r.targetType.toUpperCase()} ({r.targetId})</strong>
                <span style={{ color: r.status === 'open' ? '#F43F5E' : '#7466F5', fontWeight: 700 }}>{r.status}</span>
              </div>
              <div style={{ fontSize: 13, marginTop: 6 }}>{r.targetSummary}</div>
              {r.targetVideoUrl && (
                <video
                  src={r.targetVideoUrl}
                  controls
                  playsInline
                  style={{ width: 180, height: 260, objectFit: 'cover', borderRadius: 10, marginTop: 10, border: '1px solid #34394C' }}
                />
              )}
              <p style={{ fontSize: 13, color: '#A8AEC2', margin: '8px 0 12px' }}>
                Reason: {r.reason} • Reported by {r.reporterHandle}
              </p>
              {r.status === 'open' && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button onClick={() => handleAction(r.id, 'remove_content')} style={{ padding: '8px 12px', borderRadius: 8, border: 'none', background: '#F43F5E', color: '#FFF', fontWeight: 700, cursor: 'pointer' }}>
                    Remove Content
                  </button>
                  <button onClick={() => handleAction(r.id, 'restrict_visibility')} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #34394C', background: '#10131D', color: '#FFF', cursor: 'pointer' }}>
                    Restrict
                  </button>
                  <button onClick={() => handleAction(r.id, 'suspend_user')} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #34394C', background: '#10131D', color: '#FFF', cursor: 'pointer' }}>
                    Suspend User
                  </button>
                  <button onClick={() => handleAction(r.id, 'dismiss_report')} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #34394C', background: '#10131D', color: '#A8AEC2', cursor: 'pointer' }}>
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))}
        </section>

        <aside>
          <div style={{ fontSize: 12, color: '#9D95FF', fontWeight: 700 }}>ADMIN-02</div>
          <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 16 }}>Immutable Audit History</h2>
          {auditLogs.map((log) => (
            <div key={log.id} style={{ padding: 14, borderRadius: 12, background: '#1C2030', border: '1px solid #34394C', marginBottom: 10, fontFamily: 'monospace', fontSize: 12 }}>
              <div><strong>{log.action}</strong></div>
              <div style={{ color: '#9D95FF', marginTop: 4 }}>
                {log.actorHandle} → {log.resourceType}:{log.resourceId}
              </div>
              <div style={{ color: '#A8AEC2', marginTop: 4 }}>{log.reason}</div>
            </div>
          ))}
        </aside>
      </div>
    </main>
  );
}
