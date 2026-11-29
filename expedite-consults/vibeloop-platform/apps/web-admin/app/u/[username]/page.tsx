'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { getVideoFilterCss } from '@/lib/video-effects';

export default function PublicCreatorProfilePage() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const handleParam = decodeURIComponent(String(params?.username || ''));

  const [data, setData] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Impersonation or inappropriate profile');
  const [tab, setTab] = useState<'videos' | 'playlists'>('videos');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const load = useCallback(async () => {
    if (!handleParam) return;
    setErrorMsg(null);
    const res = await fetch(`/api/v1/users/${encodeURIComponent(handleParam)}`);
    const out = await res.json();
    if (!res.ok) {
      setErrorMsg(out.error || 'Creator profile unavailable.');
      setData(null);
      return;
    }
    setData(out);
  }, [handleParam]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleFollow = async () => {
    if (!data?.profile) return;
    const res = await fetch('/api/v1/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_follow', creatorId: data.profile.userId }),
    });
    const out = await res.json();
    if (!res.ok) {
      notify(out.error || 'Please sign in first');
      return;
    }
    notify(out.following ? `Following @${data.profile.username}` : `Unfollowed @${data.profile.username}`);
    load();
  };

  const handleBlockCreator = async () => {
    if (!data?.profile) return;
    if (!confirm(`Block @${data.profile.username}? You will no longer see each other's videos or profiles.`)) {
      return;
    }
    const res = await fetch('/api/v1/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'block_user', targetUserId: data.profile.userId }),
    });
    if (res.ok) {
      router.push('/discover');
    } else {
      const out = await res.json();
      notify(out.error || 'Sign in first to block accounts');
    }
  };

  const submitAccountReport = async () => {
    if (!data?.profile) return;
    const res = await fetch('/api/v1/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'report',
        targetType: 'user',
        targetId: data.profile.userId,
        reason: reportReason,
      }),
    });
    if (res.ok) {
      setShowReport(false);
      notify('Account report sent to Trust & Safety.');
    } else {
      const out = await res.json();
      notify(out.error || 'Sign in first to submit reports');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#10131D', color: '#FAFAFA' }}>
      {/* Consumer Top Header */}
      <header
        style={{
          height: 60,
          borderBottom: '1px solid #2C3144',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#10131D',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link href="/" style={{ color: '#9D95FF', textDecoration: 'none', fontWeight: 800, fontSize: 14 }}>
            ← Watch Feed
          </Link>
          <Link href="/discover" style={{ color: '#A8AEC2', textDecoration: 'none', fontWeight: 700, fontSize: 13 }}>
            Explore
          </Link>
        </div>
        <span style={{ fontWeight: 800, fontSize: 15 }}>
          {data?.profile ? `@${data.profile.username}` : 'Creator Profile'}
        </span>
        <Link
          href="/profile"
          style={{
            padding: '7px 14px',
            borderRadius: 999,
            border: '1px solid #34394C',
            background: '#1C2030',
            color: '#FAFAFA',
            fontSize: 13,
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          My Profile
        </Link>
      </header>

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 80,
            padding: '12px 18px',
            borderRadius: 12,
            background: '#1C2030',
            border: '1px solid #7466F5',
            color: '#FAFAFA',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {toast}
        </div>
      )}

      <main style={{ maxWidth: 860, margin: '28px auto', padding: '0 20px 64px' }}>
        {errorMsg ? (
          <div
            style={{
              padding: 48,
              borderRadius: 24,
              background: '#1C2030',
              border: '1px solid #2C3144',
              textAlign: 'center',
            }}
          >
            <h1 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 800 }}>Profile Unavailable</h1>
            <p style={{ color: '#A8AEC2', fontSize: 14, marginBottom: 20 }}>
              This creator could not be found or is unavailable.
            </p>
            <Link
              href="/discover"
              style={{
                padding: '10px 18px',
                borderRadius: 999,
                background: '#7466F5',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: 13,
                textDecoration: 'none',
              }}
            >
              Explore Creators
            </Link>
          </div>
        ) : !data ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#A8AEC2' }}>Loading creator profile...</div>
        ) : (
          <>
            {/* Creator Hero Card */}
            <section
              style={{
                padding: 28,
                borderRadius: 24,
                background: '#1C2030',
                border: '1px solid #2C3144',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                  <div
                    style={{
                      width: 82,
                      height: 82,
                      borderRadius: 41,
                      border: `3px solid ${data.profile.avatarColor || '#A3E635'}`,
                      background: '#10131D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 30,
                      fontWeight: 900,
                      overflow: 'hidden',
                    }}
                  >
                    {data.profile.avatarUrl ? (
                      <img
                        src={data.profile.avatarUrl}
                        alt={data.profile.displayName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      data.profile.displayName?.[0] || data.profile.username[0]?.toUpperCase()
                    )}
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{data.profile.displayName}</h1>
                      <span
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: 9,
                          background: '#7466F5',
                          color: '#FFFFFF',
                          fontSize: 12,
                          fontWeight: 900,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        ✓
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: '#A8AEC2', marginTop: 3 }}>
                      @{data.profile.username}{' '}
                      {data.profile.privacy === 'private' ? '• 🔒 Private Account' : ''}
                    </div>
                    <p style={{ fontSize: 14, color: '#E4E4E7', margin: '8px 0 0', maxWidth: 460 }}>
                      {data.profile.bio || 'Sharing short-form videos on VibeLoop.'}
                    </p>
                  </div>
                </div>

                {/* 3-Column Metrics */}
                <div style={{ display: 'flex', gap: 28, textAlign: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 20 }}>{(data.videos || []).length}</div>
                    <div style={{ fontSize: 12, color: '#A8AEC2' }}>Videos</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 20 }}>{data.profile.followersCount}</div>
                    <div style={{ fontSize: 12, color: '#A8AEC2' }}>Followers</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 20 }}>{data.profile.followingCount}</div>
                    <div style={{ fontSize: 12, color: '#A8AEC2' }}>Following</div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 22 }}>
                {data.isSelf ? (
                  <Link
                    href="/profile"
                    style={{
                      padding: '10px 20px',
                      borderRadius: 12,
                      background: '#7466F5',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: 13,
                      textDecoration: 'none',
                    }}
                  >
                    Edit Profile & Saved Clips
                  </Link>
                ) : (
                  <>
                    <button
                      onClick={toggleFollow}
                      style={{
                        padding: '10px 24px',
                        borderRadius: 12,
                        border: data.isFollowing ? '1px solid #34394C' : 'none',
                        background: data.isFollowing ? '#282D40' : '#7466F5',
                        color: data.isFollowing ? '#7466F5' : '#10131D',
                        fontWeight: 800,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      {data.isFollowing ? 'Following ✓' : '+ Follow'}
                    </button>
                    <button
                      onClick={handleBlockCreator}
                      style={{
                        padding: '10px 16px',
                        borderRadius: 12,
                        border: '1px solid #34394C',
                        background: '#282D40',
                        color: '#E4E4E7',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      Block
                    </button>
                    <button
                      onClick={() => setShowReport(true)}
                      style={{
                        padding: '10px 16px',
                        borderRadius: 12,
                        border: '1px solid rgba(244,63,94,0.4)',
                        background: 'transparent',
                        color: '#FDA4AF',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      Report
                    </button>
                  </>
                )}
              </div>
            </section>

            {/* Videos & Playlists Tabs or Locked Private Notice */}
            <section style={{ marginTop: 24 }}>
              <div style={{ display: 'flex', gap: 22, borderBottom: '1px solid #2C3144', marginBottom: 16 }}>
                {(
                  [
                    { id: 'videos' as const, label: `Videos (${(data.videos || []).length})` },
                    { id: 'playlists' as const, label: `Playlists (${(data.playlists || []).length})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    style={{
                      padding: '10px 4px',
                      minHeight: 44,
                      background: 'none',
                      border: 'none',
                      borderBottom: tab === t.id ? '2px solid #7466F5' : '2px solid transparent',
                      color: tab === t.id ? '#FAFAFA' : '#8B91A8',
                      fontWeight: 800,
                      fontSize: 14,
                      cursor: 'pointer',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {data.isLockedPrivate ? (
                <div
                  style={{
                    padding: 48,
                    borderRadius: 20,
                    background: '#1C2030',
                    border: '1px solid #2C3144',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 28, marginBottom: 8 }}>🔒</div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>This account is private</div>
                  <p style={{ color: '#A8AEC2', fontSize: 13, marginTop: 6 }}>
                    Follow @{data.profile.username} to watch their published clips.
                  </p>
                </div>
              ) : tab === 'playlists' ? (
                (data.playlists || []).length === 0 ? (
                  <div style={{ padding: 48, textAlign: 'center', color: '#8B91A8', fontSize: 14 }}>
                    No public playlists yet.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
                    {(data.playlists || []).map((pl: any) => (
                      <div
                        key={pl.id}
                        style={{
                          padding: 16,
                          borderRadius: 18,
                          background: '#1C2030',
                          border: '1px solid #34394C',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 15, color: '#FAFAFA' }}>📂 {pl.title}</div>
                          <div style={{ fontSize: 12, color: '#A8AEC2', marginTop: 2 }}>
                            {pl.videosCount || (pl.videos || []).length} videos
                          </div>
                          {pl.description && (
                            <p style={{ fontSize: 13, color: '#D4D4D8', margin: '6px 0 0' }}>{pl.description}</p>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {(pl.videos || []).map((v: any, idx: number) => (
                            <Link
                              key={v.id}
                              href={`/?v=${encodeURIComponent(v.id)}`}
                              style={{
                                padding: '7px 10px',
                                borderRadius: 10,
                                background: '#10131D',
                                border: '1px solid #2C3144',
                                color: '#FAFAFA',
                                textDecoration: 'none',
                                fontSize: 12,
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 8,
                              }}
                            >
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {idx + 1}. {v.caption}
                              </span>
                              <span style={{ color: '#9D95FF', fontWeight: 800, flexShrink: 0 }}>Play →</span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (data.videos || []).length === 0 ? (
                <div style={{ padding: 48, textAlign: 'center', color: '#8B91A8', fontSize: 14 }}>
                  No public videos published yet.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
                  {(data.videos || []).map((v: any) => (
                    <Link
                      key={v.id}
                      href={`/?v=${encodeURIComponent(v.id)}`}
                      style={{
                        height: 320,
                        borderRadius: 18,
                        overflow: 'hidden',
                        position: 'relative',
                        border: '1px solid #34394C',
                        background: `linear-gradient(155deg, hsl(${v.hue1 || 160},65%,24%), #10131D)`,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        textDecoration: 'none',
                        color: '#FAFAFA',
                      }}
                    >
                      {v.videoUrl && (
                        <video
                          src={v.videoUrl}
                          poster={v.coverUrl || undefined}
                          muted
                          loop
                          playsInline
                          onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                          onMouseLeave={(e) => {
                            e.currentTarget.pause();
                            e.currentTarget.currentTime = 0;
                          }}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            filter: getVideoFilterCss(v.filterPreset),
                          }}
                        />
                      )}

                      <div style={{ position: 'relative', zIndex: 2, padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        {v.vlpin ? (
                          <span
                            style={{
                              fontSize: 10.5,
                              padding: '3px 8px',
                              borderRadius: 999,
                              background: 'rgba(250, 204, 21, 0.92)',
                              color: '#08101E',
                              fontWeight: 900,
                            }}
                          >
                            📌 VLPIN
                          </span>
                        ) : (
                          <span />
                        )}
                        <span
                          style={{
                            fontSize: 11,
                            padding: '3px 8px',
                            borderRadius: 999,
                            background: 'rgba(0,0,0,0.65)',
                            color: '#9D95FF',
                            fontWeight: 800,
                          }}
                        >
                          {v.duration}s
                        </span>
                      </div>

                      <div
                        style={{
                          position: 'relative',
                          zIndex: 2,
                          padding: 14,
                          background: 'linear-gradient(to top, rgba(0,0,0,0.92), transparent)',
                        }}
                      >
                        <div
                          style={{
                            fontSize: 13,
                            color: '#F4F4F5',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {v.caption}
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 800, marginTop: 6, color: '#D4D4D8' }}>
                          ▷ {v.viewsCount} • ♥ {v.likesCount}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {showReport && data?.profile && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 70,
            padding: 20,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 420,
              background: '#1C2030',
              border: '1px solid #34394C',
              borderRadius: 20,
              padding: 24,
            }}
          >
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Report @{data.profile.username}</h2>
            <p style={{ fontSize: 13, color: '#A8AEC2' }}>
              Reports are reviewed by our Trust & Safety team.
            </p>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              style={{
                width: '100%',
                padding: 12,
                borderRadius: 10,
                border: '1px solid #34394C',
                background: '#10131D',
                color: '#FFF',
                fontSize: 13,
                marginBottom: 16,
              }}
            >
              <option>Impersonation or inappropriate profile</option>
              <option>Harassment or abusive behavior</option>
              <option>Spam or misleading links</option>
            </select>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => setShowReport(false)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  border: '1px solid #34394C',
                  background: '#10131D',
                  color: '#E4E4E7',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={submitAccountReport}
                style={{
                  padding: '9px 16px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#F43F5E',
                  color: '#FFF',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
