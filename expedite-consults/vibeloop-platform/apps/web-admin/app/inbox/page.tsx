'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import AppNav from '../components/AppNav';

type FilterType = 'all' | 'like' | 'comments' | 'follow' | 'duet' | 'tip' | 'moderation_notice';

export default function InboxNotificationsPage() {
  const [session, setSession] = useState<any>({ authenticated: false, profile: null });
  const [items, setItems] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<FilterType>('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [authRes, notifRes] = await Promise.all([
        fetch('/api/v1/auth').then((r) => r.json()),
        fetch('/api/v1/notifications').then((r) => r.json()),
      ]);
      setSession(authRes);
      setItems(notifRes.items || []);
      setUnreadCount(notifRes.unreadCount || 0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markAllRead = async () => {
    await fetch('/api/v1/notifications', { method: 'POST' });
    load();
  };

  const filteredItems = items.filter((n) => {
    if (filter === 'all') return true;
    if (filter === 'comments') return n.type === 'comment' || n.type === 'reply';
    return n.type === filter;
  });

  const formatTime = (iso: string) => {
    const diffSec = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  };

  return (
    <div style={{ minHeight: '100vh', background: '#10131D', color: '#FAFAFA', display: 'flex', flexDirection: 'column' }}>
      {/* Consumer Top Header */}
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
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#FAFAFA' }}>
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
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link
            href="/"
            style={{
              padding: '9px 16px',
              borderRadius: 999,
              background: '#7466F5',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 13,
              textDecoration: 'none',
            }}
          >
            Watch Feed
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
                padding: '9px 16px',
                borderRadius: 999,
                background: '#1C2030',
                border: '1px solid #7466F5',
                color: '#9D95FF',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      <div
        style={{
          flex: 1,
          maxWidth: 1120,
          width: '100%',
          margin: '0 auto',
          padding: '20px',
          display: 'grid',
          gridTemplateColumns: '210px 1fr',
          gap: 24,
          alignItems: 'start',
        }}
      >
        {/* Left Navigation Rail */}
        <AppNav active="inbox" unreadCount={unreadCount} />

        {/* Notifications Activity Panel */}
        <main
          style={{
            padding: 24,
            borderRadius: 22,
            background: '#1C2030',
            border: '1px solid #2C3144',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Activity & Notifications</h1>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#A8AEC2' }}>
                Likes, comment replies, new followers, and community updates.
              </p>
            </div>

            {session.authenticated && unreadCount > 0 && (
              <button
                onClick={markAllRead}
                style={{
                  padding: '8px 14px',
                  borderRadius: 999,
                  border: '1px solid #7466F5',
                  background: 'rgba(116, 102, 245,0.12)',
                  color: '#9D95FF',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ✓ Mark all read ({unreadCount})
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 18, marginBottom: 20 }}>
            {[
              { id: 'all', label: 'All Activity' },
              { id: 'like', label: 'Likes' },
              { id: 'comments', label: 'Comments & Replies' },
              { id: 'follow', label: 'Followers' },
              { id: 'duet', label: 'Duets 🎭' },
              { id: 'tip', label: 'Creator Tips ⚡' },
              { id: 'moderation_notice', label: 'Safety Notices' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as FilterType)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 999,
                  border: filter === tab.id ? 'none' : '1px solid #34394C',
                  background: filter === tab.id ? '#7466F5' : '#282D40',
                  color: filter === tab.id ? '#10131D' : '#E4E4E7',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!session.authenticated ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#A8AEC2' }}>
              <p style={{ fontSize: 15, fontWeight: 700, color: '#FAFAFA' }}>Sign in to see your activity</p>
              <p style={{ fontSize: 13, marginBottom: 18 }}>
                Likes, comments, replies, and new followers appear here in real time.
              </p>
              <Link
                href="/auth"
                style={{
                  padding: '10px 20px',
                  borderRadius: 999,
                  background: '#7466F5',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: 13,
                  textDecoration: 'none',
                }}
              >
                Sign In / Register
              </Link>
            </div>
          ) : loading ? (
            <div style={{ padding: 36, textAlign: 'center', color: '#8B91A8', fontSize: 13 }}>
              Loading notifications...
            </div>
          ) : filteredItems.length === 0 ? (
            <div style={{ padding: 44, textAlign: 'center', color: '#8B91A8', fontSize: 14 }}>
              No notifications in this category yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredItems.map((n: any) => {
                const isUnread = !n.readAt;
                const targetHref =
                  n.type === 'follow' && n.actorUsername
                    ? `/u/${encodeURIComponent(n.actorUsername)}`
                    : n.entityId && String(n.entityId).startsWith('vid-')
                    ? `/?v=${encodeURIComponent(n.entityId)}`
                    : '/';

                return (
                  <div
                    key={n.id}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 14,
                      background: isUnread ? 'rgba(116, 102, 245,0.07)' : '#16161B',
                      border: isUnread ? '1px solid rgba(116, 102, 245,0.35)' : '1px solid #222228',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 14,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      {n.actorUsername ? (
                        <Link
                          href={`/u/${encodeURIComponent(n.actorUsername)}`}
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 21,
                            border: `2px solid ${n.actorColor || '#7466F5'}`,
                            background: '#10131D',
                            color: '#FAFAFA',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 900,
                            fontSize: 15,
                            textDecoration: 'none',
                            flexShrink: 0,
                          }}
                        >
                          {n.actorUsername[0]?.toUpperCase()}
                        </Link>
                      ) : (
                        <div
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 21,
                            border: '2px solid #8B5CF6',
                            background: '#10131D',
                            color: '#C4B5FD',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 900,
                            fontSize: 15,
                            flexShrink: 0,
                          }}
                        >
                          ★
                        </div>
                      )}

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {isUnread && (
                            <span
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: 4,
                                background: '#7466F5',
                                display: 'inline-block',
                              }}
                            />
                          )}
                          <span style={{ fontSize: 13, fontWeight: isUnread ? 700 : 500, color: '#F4F4F5' }}>
                            {n.message}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: '#8B91A8', marginTop: 4 }}>
                          {formatTime(n.createdAt)}
                        </div>
                      </div>
                    </div>

                    <Link
                      href={targetHref}
                      style={{
                        padding: '7px 12px',
                        borderRadius: 10,
                        border: '1px solid #34394C',
                        background: '#10131D',
                        color: '#9D95FF',
                        fontSize: 12,
                        fontWeight: 700,
                        textDecoration: 'none',
                        flexShrink: 0,
                      }}
                    >
                      {n.type === 'follow' ? 'View Profile →' : 'Open Clip →'}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

const navLinkStyle = (active: boolean): React.CSSProperties => ({
  padding: '11px 14px',
  borderRadius: 12,
  background: active ? 'rgba(116, 102, 245,0.14)' : 'transparent',
  color: active ? '#7466F5' : '#E4E4E7',
  fontWeight: active ? 800 : 600,
  fontSize: 14,
  textDecoration: 'none',
});