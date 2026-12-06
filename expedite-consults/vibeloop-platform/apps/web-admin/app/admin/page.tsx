'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SmartAdEngineConsole } from '../components/SmartAdEngineConsole';

/**
 * Screen 18 · Live Platform Operations, Telemetry & Ranking Leaderboard
 */
export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/v1/admin/reports'),
      fetch('/api/v1/health'),
    ]).then(async ([repRes, healthRes]) => {
      if (repRes.status === 403) {
        router.push('/admin/login');
        return;
      }
      const repData = await repRes.json();
      const healthData = await healthRes.json();
      setStats(repData.stats);
      setHealth(healthData);
    });
  }, [router]);

  if (!stats) {
    return <main style={{ padding: 48, textAlign: 'center', color: '#FAFAFA' }}>Verifying staff session...</main>;
  }

  const cards = [
    { label: 'Active Accounts', value: stats.activeUsers },
    { label: 'Published Videos', value: stats.publishedVideos },
    { label: 'Open Moderation Reports', value: stats.openReports },
    { label: 'Audit Log Decisions', value: stats.totalAuditEntries },
  ];

  return (
    <main style={{ maxWidth: 1120, margin: '0 auto', padding: '40px 24px', color: '#FAFAFA' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Link href="/" style={{ color: '#9D95FF', fontSize: 13, textDecoration: 'none', fontWeight: 700 }}>
            ← Public Web Feed
          </Link>
          <div style={{ fontSize: 12, color: '#9D95FF', fontWeight: 700, marginTop: 8 }}>
            Trust, Safety & Platform Telemetry
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>Platform Operations Console</h1>
        </div>
        <Link
          href="/admin/moderation"
          style={{ padding: '11px 18px', borderRadius: 10, background: '#7466F5', color: '#FFFFFF', fontWeight: 800, textDecoration: 'none', fontSize: 14 }}
        >
          Review Moderation Queue ({stats.openReports}) →
        </Link>
      </div>

      {/* Core KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
        {cards.map((s) => (
          <div key={s.label} style={{ padding: 22, borderRadius: 16, background: '#1C2030', border: '1px solid #34394C' }}>
            <div style={{ fontSize: 13, color: '#A8AEC2' }}>{s.label}</div>
            <div style={{ fontSize: 28, fontWeight: 800, marginTop: 6 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Smart Streaming Ad Engine, Interactive Calculator, Subscription Tiers & Revenue Analytics */}
      <div style={{ marginTop: 24 }}>
        <SmartAdEngineConsole />
      </div>

      {/* System Service Health */}
      {health && (
        <section style={{ marginTop: 24, padding: 22, borderRadius: 18, background: '#1C2030', border: '1px solid #34394C' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Live Infrastructure & Service Health</h2>
            <span style={{ padding: '4px 10px', borderRadius: 999, background: 'rgba(34,197,94,0.16)', color: '#4ADE80', fontSize: 12, fontWeight: 800 }}>
              ● {health.status.toUpperCase()} • v{health.version}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            {Object.entries(health.services || {}).map(([svc, state]) => (
              <div key={svc} style={{ padding: 14, borderRadius: 12, background: '#10131D', border: '1px solid #222228' }}>
                <div style={{ fontSize: 12, color: '#A8AEC2', textTransform: 'capitalize' }}>{svc}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#9D95FF', marginTop: 4 }}>{String(state)}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Live 100-Point Feed Ranking Leaderboard */}
      {health?.leaderboard && (
        <section style={{ marginTop: 24, padding: 22, borderRadius: 18, background: '#1C2030', border: '1px solid #34394C' }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 800 }}>
            Live Feed Ranking Leaderboard (100-Point Engine)
          </h2>
          <p style={{ margin: '0 0 16px', fontSize: 13, color: '#A8AEC2' }}>
            Real-time candidate ordering across published public videos.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {health.leaderboard.map((v: any, i: number) => (
              <div
                key={v.id}
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  background: '#10131D',
                  border: '1px solid #222228',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <span style={{ color: '#9D95FF', fontWeight: 900, marginRight: 10 }}>#{i + 1}</span>
                  <strong>@{v.creatorUsername}</strong> — <span style={{ color: '#D4D4D8', fontSize: 13 }}>{v.caption}</span>
                  <div style={{ fontSize: 12, color: '#8B91A8', marginTop: 4 }}>
                    ▷ {v.viewsCount} views • {v.completionPct}% completion • ♥ {v.likesCount} likes
                  </div>
                </div>
                <div style={{ padding: '5px 12px', borderRadius: 999, background: 'rgba(116, 102, 245,0.15)', color: '#9D95FF', fontWeight: 800, fontSize: 13 }}>
                  {v.rankingScore} pts
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
