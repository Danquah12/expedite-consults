'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppNav from '../components/AppNav';
import { VibeLoopAppLauncher } from '../components/VibeLoopWorkspace';
import { getVideoFilterCss } from '@/lib/video-effects';
import { uploadMediaFile } from '@/lib/upload-media-client';

export default function ProfileSettingsPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [privacy, setPrivacy] = useState<'public' | 'private'>('public');
  const [avatarColor, setAvatarColor] = useState('#7466F5');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [gridTab, setGridTab] = useState<'own' | 'playlists' | 'saved' | 'liked' | 'drafts'>('own');
  const [sortOrder, setSortOrder] = useState<'latest' | 'popular' | 'oldest'>('latest');
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [editingOpen, setEditingOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [usernameHint, setUsernameHint] = useState<string | null>(null);

  // Playlists state
  const [showPlaylistForm, setShowPlaylistForm] = useState(false);
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(null);
  const [plTitle, setPlTitle] = useState('');
  const [plDesc, setPlDesc] = useState('');
  const [plVisibility, setPlVisibility] = useState<'public' | 'private'>('public');
  const [plVideoIds, setPlVideoIds] = useState<string[]>([]);
  const [savingPlaylist, setSavingPlaylist] = useState(false);
  const [expandedPlaylistId, setExpandedPlaylistId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [res, notifRes] = await Promise.all([
      fetch('/api/v1/users/me', { cache: 'no-store' }),
      fetch('/api/v1/notifications', { cache: 'no-store' }).catch(() => null),
    ]);
    if (!res.ok) {
      router.push('/auth');
      return;
    }
    const payload = await res.json();
    if (!payload?.profile) {
      router.push('/auth');
      return;
    }
    if (notifRes && notifRes.ok) {
      const nj = await notifRes.json().catch(() => ({}));
      setUnreadCount(Number(nj.unreadCount || 0));
    }
    setData(payload);
    setDisplayName(payload.profile.displayName);
    setUsername(payload.profile.username);
    setBio(payload.profile.bio || '');
    setPrivacy(payload.profile.privacy);
    setAvatarColor(payload.profile.avatarColor || '#7466F5');
    setAvatarUrl(payload.profile.avatarUrl || null);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!data || username === data.profile.username || username.trim().length < 3) {
      setUsernameHint(null);
      return;
    }
    const t = setTimeout(async () => {
      const r = await fetch(
        `/api/v1/users/me?checkUsername=${encodeURIComponent(username)}`
      ).then((x) => x.json());
      setUsernameHint(r.available ? `✓ @${r.username} is available` : `✕ @${r.username} is taken`);
    }, 220);
    return () => clearTimeout(t);
  }, [username, data]);

  if (!data) {
    return (
      <main style={{ minHeight: '100vh', background: '#10131D', color: '#FAFAFA', padding: 48, textAlign: 'center' }}>
        Loading profile...
      </main>
    );
  }

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback('Error: Please choose a JPG, PNG, or WebP image.');
      return;
    }
    setUploadingAvatar(true);
    setFeedback(null);
    try {
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const up = await uploadMediaFile(file, { filename: `avatar-${Date.now()}.${ext}` });
      setAvatarUrl(up.videoUrl);
      const res = await fetch('/api/v1/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: up.videoUrl }),
      });
      if (res.ok) {
        setFeedback('Profile photo updated!');
        load();
      } else {
        const out = await res.json().catch(() => ({}));
        setFeedback(`Error: ${out.error || 'Could not save profile photo'}`);
      }
    } catch (err: any) {
      setFeedback(`Error: ${err?.message || 'Photo upload failed'}`);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarUrl(null);
    await fetch('/api/v1/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatarUrl: null }),
    });
    setFeedback('Profile photo removed.');
    load();
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch('/api/v1/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName, username, bio, privacy, avatarColor, avatarUrl }),
    });
    const out = await res.json();
    if (!res.ok) {
      setFeedback(`Error: ${out.error}`);
      return;
    }
    setFeedback('Profile saved!');
    setEditingOpen(false);
    load();
  };

  const togglePublishStatus = async (videoId: string) => {
    await fetch('/api/v1/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_publish_video', videoId }),
    });
    load();
  };

  const deleteOwnClip = async (videoId: string) => {
    if (!confirm('Permanently delete this video?')) return;
    await fetch('/api/v1/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_video', videoId }),
    });
    load();
  };

  const deleteDraft = async (draftId: string) => {
    if (!confirm('Delete this saved draft?')) return;
    await fetch(`/api/v1/drafts?id=${encodeURIComponent(draftId)}`, { method: 'DELETE' });
    load();
  };

  const openCreatePlaylist = () => {
    setEditingPlaylistId(null);
    setPlTitle('');
    setPlDesc('');
    setPlVisibility('public');
    setPlVideoIds([]);
    setShowPlaylistForm(true);
  };

  const openEditPlaylist = (pl: any) => {
    setEditingPlaylistId(pl.id);
    setPlTitle(pl.title || '');
    setPlDesc(pl.description || '');
    setPlVisibility(pl.visibility || 'public');
    setPlVideoIds(Array.isArray(pl.videoIds) ? pl.videoIds : []);
    setShowPlaylistForm(true);
  };

  const savePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plTitle.trim()) {
      setFeedback('Error: Playlist title is required.');
      return;
    }
    setSavingPlaylist(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: editingPlaylistId ? 'update' : 'create',
          id: editingPlaylistId || undefined,
          title: plTitle.trim(),
          description: plDesc.trim(),
          visibility: plVisibility,
          videoIds: plVideoIds,
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${out.error || 'Could not save playlist'}`);
        return;
      }
      setShowPlaylistForm(false);
      setEditingPlaylistId(null);
      setFeedback(editingPlaylistId ? 'Playlist updated!' : 'Playlist created!');
      load();
    } finally {
      setSavingPlaylist(false);
    }
  };

  const deletePlaylist = async (id: string) => {
    if (!confirm('Delete this playlist? (Videos in it will not be deleted.)')) return;
    await fetch(`/api/v1/playlists?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (expandedPlaylistId === id) setExpandedPlaylistId(null);
    load();
  };

  const ownVideos = data.ownVideos || [];
  const savedVideos = data.savedVideos || [];
  const likedVideos = data.likedVideos || savedVideos;
  const drafts = data.drafts || [];
  const playlists = data.playlists || [];
  const totalLikesCount = ownVideos.reduce((acc: number, v: any) => acc + Number(v.likesCount || 0), 0);
  const rawGridItems = gridTab === 'own' ? ownVideos : gridTab === 'liked' ? likedVideos : savedVideos;
  const gridItems = [...rawGridItems].sort((a: any, b: any) => {
    if (a.vlpin && !b.vlpin) return -1;
    if (!a.vlpin && b.vlpin) return 1;
    if (sortOrder === 'popular') {
      return Number(b.viewsCount || 0) + Number(b.likesCount || 0) * 3 - (Number(a.viewsCount || 0) + Number(a.likesCount || 0) * 3);
    }
    const ta = new Date(a.createdAt || 0).getTime();
    const tb = new Date(b.createdAt || 0).getTime();
    return sortOrder === 'oldest' ? ta - tb : tb - ta;
  });

  return (
    <div className="vl-root" style={{ minHeight: '100vh', background: '#10131D', color: '#FAFAFA', display: 'flex', flexDirection: 'column' }}>
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleAvatarFileChange}
        style={{ display: 'none' }}
      />

      <header
        style={{
          height: 60,
          borderBottom: '1px solid #2C3144',
          padding: '0 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#10131D',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <VibeLoopAppLauncher />
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#FAFAFA' }}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 9,
                background: 'linear-gradient(135deg, #0078D4, #7466F5)',
                color: '#FFF',
                fontWeight: 900,
                fontSize: 16,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              V
            </span>
            <span style={{ fontWeight: 900, fontSize: 17 }}>VibeLoop</span>
          </Link>
        </div>

        <span style={{ fontWeight: 800, fontSize: 15, color: '#A8AEC2' }}>@{data.profile.username}</span>

        <button
          data-vl-logout-btn="true"
          onClick={async () => {
            await fetch('/api/v1/auth', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'logout' }),
            });
            window.location.href = '/suite';
          }}
          style={{
            padding: '8px 14px',
            borderRadius: 999,
            border: '1px solid #34394C',
            background: '#1C2030',
            color: '#E4E4E7',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          Sign Out
        </button>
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
          boxSizing: 'border-box',
        }}
      >
        <AppNav active="profile" unreadCount={unreadCount} />

        <main style={{ minWidth: 0, paddingBottom: 48 }}>
          {/* Creator Header Card */}
          <section
            style={{
              padding: 24,
              borderRadius: 24,
              background: '#1C2030',
              border: '1px solid #2C3144',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <div
                    style={{
                      width: 76,
                      height: 76,
                      borderRadius: 38,
                      border: `3px solid ${avatarColor}`,
                      background: '#10131D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 28,
                      fontWeight: 900,
                      overflow: 'hidden',
                    }}
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={data.profile.displayName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      data.profile.displayName[0]
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    aria-label="Upload profile photo"
                    title="Upload profile photo"
                    style={{
                      position: 'absolute',
                      right: -4,
                      bottom: -4,
                      width: 30,
                      height: 30,
                      minHeight: 30,
                      borderRadius: 15,
                      border: '2px solid #1C2030',
                      background: '#7466F5',
                      color: '#FFF',
                      fontSize: 13,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 0,
                    }}
                  >
                    {uploadingAvatar ? '…' : '📷'}
                  </button>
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
                    @{data.profile.username} • {data.profile.privacy === 'private' ? '🔒 Private Account' : 'Public Creator'}
                  </div>
                  <p style={{ fontSize: 14, color: '#E4E4E7', margin: '8px 0 0', maxWidth: 440 }}>
                    {data.profile.bio || 'Tap Edit Profile to add a bio.'}
                  </p>
                </div>
              </div>

              {/* 4-Column Real Metrics: Following · Followers · Likes · Videos */}
              <div style={{ display: 'flex', gap: 24, textAlign: 'center', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 20 }}>{data.profile.followingCount}</div>
                  <div style={{ fontSize: 12, color: '#A8AEC2' }}>Following</div>
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 20 }}>{data.profile.followersCount}</div>
                  <div style={{ fontSize: 12, color: '#A8AEC2' }}>Followers</div>
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 20 }}>{totalLikesCount}</div>
                  <div style={{ fontSize: 12, color: '#A8AEC2' }}>Likes</div>
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 20 }}>{ownVideos.length}</div>
                  <div style={{ fontSize: 12, color: '#A8AEC2' }}>Videos</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
              <button
                onClick={() => setEditingOpen((o) => !o)}
                style={{
                  padding: '10px 18px',
                  minHeight: 44,
                  borderRadius: 12,
                  border: 'none',
                  background: '#0078D4',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                {editingOpen ? 'Close Profile Editor' : 'Edit profile'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPromoteModal((p) => !p);
                  setFeedback('🚀 Promote Post Campaign Booster: Select any clip below to amplify reach across For You & ConnectLn!');
                }}
                style={{
                  padding: '10px 18px',
                  minHeight: 44,
                  borderRadius: 12,
                  border: '1px solid #34394C',
                  background: '#282D40',
                  color: '#FAFAFA',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                🚀 Promote post
              </button>
              <button
                type="button"
                onClick={() => setEditingOpen((o) => !o)}
                title="Account & Privacy Settings"
                style={{
                  padding: '10px 14px',
                  minHeight: 44,
                  borderRadius: 12,
                  border: '1px solid #34394C',
                  background: '#282D40',
                  color: '#FAFAFA',
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                ⚙
              </button>
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/u/${encodeURIComponent(data.profile.username)}`;
                  navigator.clipboard?.writeText(url).catch(() => {});
                  setFeedback(`🔗 Copied channel link: ${url}`);
                }}
                title="Share profile link"
                style={{
                  padding: '10px 14px',
                  minHeight: 44,
                  borderRadius: 12,
                  border: '1px solid #34394C',
                  background: '#282D40',
                  color: '#FAFAFA',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                ↗ Share
              </button>
              <Link
                href="/?create=1"
                style={{
                  padding: '10px 18px',
                  minHeight: 44,
                  boxSizing: 'border-box',
                  display: 'inline-flex',
                  alignItems: 'center',
                  borderRadius: 12,
                  border: '1px solid #34394C',
                  background: '#282D40',
                  color: '#FAFAFA',
                  fontWeight: 700,
                  fontSize: 13,
                  textDecoration: 'none',
                }}
              >
                + Create Video
              </Link>
            </div>

            {/* Secondary Creator Tools — tucked neatly under Profile so main nav stays 5 tabs */}
            <div
              aria-label="Creator tools"
              style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}
            >
              {[
                { href: '/studio', label: '📊 Creator Studio' },
                { href: '/live', label: '🔴 Live TV Studio' },
                ...(['admin', 'moderator'].includes(data.user?.role)
                  ? [{ href: '/admin', label: '🛡 Admin Console' }]
                  : []),
              ].map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  style={{
                    padding: '10px 14px',
                    minHeight: 44,
                    boxSizing: 'border-box',
                    display: 'inline-flex',
                    alignItems: 'center',
                    borderRadius: 12,
                    border: '1px solid #34394C',
                    background: '#10131D',
                    color: '#E4E4E7',
                    fontWeight: 700,
                    fontSize: 13,
                    textDecoration: 'none',
                  }}
                >
                  {t.label}
                </Link>
              ))}
            </div>

            {feedback && (
              <div style={{ marginTop: 14, padding: 10, borderRadius: 10, background: 'rgba(116, 102, 245,0.14)', border: '1px solid #7466F5', fontSize: 13 }}>
                {feedback}
              </div>
            )}

            {/* Collapsible Edit Profile & Privacy Drawer */}
            {editingOpen && (
              <form
                onSubmit={saveProfile}
                style={{
                  marginTop: 20,
                  paddingTop: 20,
                  borderTop: '1px solid #34394C',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 14,
                }}
              >
                <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 10,
                      border: '1px solid #7466F5',
                      background: 'rgba(116, 102, 245, 0.14)',
                      color: '#FAFAFA',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {uploadingAvatar ? 'Uploading Photo…' : '📷 Upload Profile Photo'}
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 10,
                        border: '1px solid #34394C',
                        background: '#10131D',
                        color: '#FDA4AF',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Remove Photo
                    </button>
                  )}
                  <span style={{ fontSize: 12, color: '#A8AEC2' }}>JPG, PNG, or WebP</span>
                </div>

                <div>
                  <label style={lblStyle}>Display Name</label>
                  <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} style={fieldStyle} />
                </div>

                <div>
                  <label style={lblStyle}>Username</label>
                  <input value={username} onChange={(e) => setUsername(e.target.value)} style={fieldStyle} />
                  {usernameHint && (
                    <div style={{ fontSize: 12, marginTop: 4, color: usernameHint.startsWith('✓') ? '#7466F5' : '#F43F5E' }}>
                      {usernameHint}
                    </div>
                  )}
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={lblStyle}>Bio ({bio.length}/160)</label>
                  <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} style={fieldStyle} />
                </div>

                <div>
                  <label style={lblStyle}>Account Privacy</label>
                  <select
                    value={privacy}
                    onChange={(e) => setPrivacy(e.target.value as 'public' | 'private')}
                    style={fieldStyle}
                  >
                    <option value="public">Public (Discoverable)</option>
                    <option value="private">Private (Followers only)</option>
                  </select>
                </div>

                <div>
                  <label style={lblStyle}>Avatar Ring Color</label>
                  <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                    {['#7466F5', '#21C9B7', '#8B5CF6', '#F43F5E'].map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setAvatarColor(col)}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          background: col,
                          border: avatarColor === col ? '3px solid #FFF' : '1px solid #27272A',
                          cursor: 'pointer',
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, flexWrap: 'wrap', gap: 10 }}>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm('Delete your account and remove all owned videos?')) return;
                      await fetch('/api/v1/users/me', { method: 'DELETE' });
                      router.push('/auth');
                    }}
                    style={{
                      padding: '9px 14px',
                      borderRadius: 10,
                      border: '1px solid #F43F5E',
                      background: 'transparent',
                      color: '#F43F5E',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Delete Account
                  </button>

                  <button
                    type="submit"
                    style={{
                      padding: '10px 20px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#7466F5',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* 5-Tab Content Grid (Videos | Favorites | Liked | Playlists | Drafts) + Sort Switcher (Latest | Popular | Oldest) */}
          <section style={{ marginTop: 24 }}>
            <div
              className="vl-no-scrollbar"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                borderBottom: '1px solid #2C3144',
                marginBottom: 16,
              }}
            >
              <div style={{ display: 'flex', gap: 18, overflowX: 'auto' }}>
                {(
                  [
                    { id: 'own' as const, label: `🎬 Videos (${ownVideos.length})` },
                    { id: 'saved' as const, label: `🔖 Favorites (${savedVideos.length})` },
                    { id: 'liked' as const, label: `♥ Liked (${likedVideos.length})` },
                    { id: 'playlists' as const, label: `📂 Playlists (${playlists.length})` },
                    { id: 'drafts' as const, label: `📝 Drafts (${drafts.length})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={gridTab === t.id}
                    onClick={() => setGridTab(t.id)}
                    style={{
                      padding: '10px 4px',
                      minHeight: 44,
                      background: 'none',
                      border: 'none',
                      borderBottom: gridTab === t.id ? '2px solid #0078D4' : '2px solid transparent',
                      color: gridTab === t.id ? '#FAFAFA' : '#8B91A8',
                      fontWeight: 800,
                      fontSize: 14,
                      whiteSpace: 'nowrap',
                      cursor: 'pointer',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Sort Toggle: Latest | Popular | Oldest */}
              <div
                style={{
                  display: 'inline-flex',
                  padding: 3,
                  borderRadius: 10,
                  background: '#1C2030',
                  border: '1px solid #2C3144',
                  gap: 4,
                }}
              >
                {(
                  [
                    { id: 'latest' as const, label: 'Latest' },
                    { id: 'popular' as const, label: 'Popular' },
                    { id: 'oldest' as const, label: 'Oldest' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortOrder(s.id)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: 7,
                      border: 'none',
                      background: sortOrder === s.id ? '#282D40' : 'transparent',
                      color: sortOrder === s.id ? '#FAFAFA' : '#8B91A8',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {gridTab === 'playlists' ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
                  <span style={{ fontSize: 13, color: '#A8AEC2' }}>
                    Group your videos into series or topic collections for your profile visitors.
                  </span>
                  <button
                    type="button"
                    onClick={openCreatePlaylist}
                    style={{
                      padding: '9px 16px',
                      minHeight: 40,
                      borderRadius: 10,
                      border: 'none',
                      background: '#7466F5',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: 13,
                      cursor: 'pointer',
                    }}
                  >
                    + New Playlist
                  </button>
                </div>

                {showPlaylistForm && (
                  <form
                    onSubmit={savePlaylist}
                    style={{
                      padding: 18,
                      borderRadius: 18,
                      background: '#1C2030',
                      border: '1px solid #7466F5',
                      marginBottom: 18,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 15 }}>
                        {editingPlaylistId ? 'Edit Playlist' : 'Create New Playlist'}
                      </strong>
                      <button
                        type="button"
                        onClick={() => setShowPlaylistForm(false)}
                        style={{ background: 'none', border: 'none', color: '#A8AEC2', cursor: 'pointer', fontSize: 14 }}
                      >
                        ✕
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                      <div>
                        <label style={lblStyle}>Playlist Title</label>
                        <input
                          value={plTitle}
                          onChange={(e) => setPlTitle(e.target.value)}
                          placeholder="e.g. Lighting Masterclass Series"
                          maxLength={60}
                          style={fieldStyle}
                        />
                      </div>
                      <div>
                        <label style={lblStyle}>Visibility</label>
                        <select
                          value={plVisibility}
                          onChange={(e) => setPlVisibility(e.target.value as 'public' | 'private')}
                          style={fieldStyle}
                        >
                          <option value="public">Public (Shown on your profile)</option>
                          <option value="private">Private (Only you)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label style={lblStyle}>Description (optional)</label>
                      <input
                        value={plDesc}
                        onChange={(e) => setPlDesc(e.target.value)}
                        placeholder="Short summary of what viewers will learn..."
                        maxLength={200}
                        style={fieldStyle}
                      />
                    </div>

                    <div>
                      <label style={lblStyle}>
                        Select Videos to Include ({plVideoIds.length} selected)
                      </label>
                      {ownVideos.length === 0 ? (
                        <div style={{ fontSize: 12, color: '#A8AEC2', marginTop: 6 }}>
                          No published videos yet — you can add videos to this playlist anytime after posting.
                        </div>
                      ) : (
                        <div
                          style={{
                            marginTop: 8,
                            maxHeight: 190,
                            overflowY: 'auto',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                          }}
                        >
                          {ownVideos.map((v: any) => {
                            const checked = plVideoIds.includes(v.id);
                            return (
                              <label
                                key={v.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 10,
                                  padding: '8px 10px',
                                  borderRadius: 10,
                                  background: checked ? 'rgba(116,102,245,0.16)' : '#10131D',
                                  border: checked ? '1px solid #7466F5' : '1px solid #34394C',
                                  fontSize: 13,
                                  cursor: 'pointer',
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setPlVideoIds((prev) =>
                                      checked ? prev.filter((id) => id !== v.id) : [...prev, v.id]
                                    )
                                  }
                                />
                                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {v.caption}
                                </span>
                                <span style={{ fontSize: 11, color: '#A8AEC2' }}>{v.duration}s</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                      <button
                        type="button"
                        onClick={() => setShowPlaylistForm(false)}
                        style={{
                          padding: '9px 14px',
                          borderRadius: 10,
                          border: '1px solid #34394C',
                          background: '#10131D',
                          color: '#FAFAFA',
                          fontWeight: 700,
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingPlaylist}
                        style={{
                          padding: '9px 18px',
                          borderRadius: 10,
                          border: 'none',
                          background: '#7466F5',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          fontSize: 13,
                          cursor: 'pointer',
                        }}
                      >
                        {savingPlaylist ? 'Saving…' : editingPlaylistId ? 'Update Playlist' : 'Create Playlist'}
                      </button>
                    </div>
                  </form>
                )}

                {playlists.length === 0 ? (
                  <div style={{ padding: 44, textAlign: 'center', color: '#8B91A8', fontSize: 14 }}>
                    No playlists yet. Tap <strong>+ New Playlist</strong> to organize your videos into series.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
                    {playlists.map((pl: any) => {
                      const isExpanded = expandedPlaylistId === pl.id;
                      return (
                        <div
                          key={pl.id}
                          style={{
                            padding: 16,
                            borderRadius: 18,
                            background: '#1C2030',
                            border: '1px solid #34394C',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 12,
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: 15, color: '#FAFAFA' }}>
                                  📂 {pl.title}
                                </div>
                                <div style={{ fontSize: 12, color: '#A8AEC2', marginTop: 2 }}>
                                  {pl.videosCount || (pl.videos || []).length} {(pl.videosCount || (pl.videos || []).length) === 1 ? 'video' : 'videos'} •{' '}
                                  {pl.visibility === 'private' ? '🔒 Private' : 'Public'}
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  type="button"
                                  onClick={() => openEditPlaylist(pl)}
                                  style={tileActionBtn}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deletePlaylist(pl.id)}
                                  style={{ ...tileActionBtn, color: '#FDA4AF' }}
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                            {pl.description && (
                              <p style={{ fontSize: 13, color: '#D4D4D8', margin: '8px 0 0' }}>{pl.description}</p>
                            )}
                          </div>

                          {(pl.videos || []).length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {(isExpanded ? pl.videos : pl.videos.slice(0, 3)).map((v: any, idx: number) => (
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
                              {pl.videos.length > 3 && (
                                <button
                                  type="button"
                                  onClick={() => setExpandedPlaylistId(isExpanded ? null : pl.id)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#9D95FF',
                                    fontSize: 12,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    padding: '2px 0',
                                  }}
                                >
                                  {isExpanded ? 'Show fewer' : `View all ${pl.videos.length} videos`}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : gridTab === 'drafts' ? (
              drafts.length === 0 ? (
                <div style={{ padding: 44, textAlign: 'center', color: '#8B91A8', fontSize: 14 }}>
                  No saved drafts yet. Start creating and tap <strong>Save Draft</strong> anytime to finish later.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))', gap: 12 }}>
                  {drafts.map((d: any) => {
                    const lenSec = Math.max(1, Math.round((d.trimEnd || d.duration || 15) - (d.trimStart || 0)));
                    return (
                      <div
                        key={d.id}
                        style={{
                          height: 290,
                          borderRadius: 16,
                          overflow: 'hidden',
                          position: 'relative',
                          border: '1px solid #34394C',
                          background: '#1C2030',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                        }}
                      >
                        {d.coverUrl ? (
                          <img
                            src={d.coverUrl}
                            alt="Draft cover"
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <video
                            src={d.videoUrl}
                            muted
                            playsInline
                            preload="metadata"
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              filter: getVideoFilterCss(d.filterPreset),
                            }}
                          />
                        )}
                        <div style={{ position: 'relative', zIndex: 2, padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span
                            style={{
                              fontSize: 11,
                              padding: '3px 8px',
                              borderRadius: 6,
                              background: 'rgba(16,19,29,0.82)',
                              color: '#21C9B7',
                              fontWeight: 800,
                            }}
                          >
                            Draft · {lenSec}s
                          </span>
                          <button
                            onClick={() => deleteDraft(d.id)}
                            style={{ ...tileActionBtn, color: '#FDA4AF' }}
                            title="Delete draft"
                          >
                            ✕
                          </button>
                        </div>

                        <Link
                          href={`/?draft=${encodeURIComponent(d.id)}`}
                          style={{
                            position: 'relative',
                            zIndex: 2,
                            padding: 12,
                            background: 'linear-gradient(to top, rgba(0,0,0,0.92), rgba(0,0,0,0.4), transparent)',
                            textDecoration: 'none',
                            color: '#FAFAFA',
                          }}
                        >
                          <div style={{ fontSize: 12, color: '#E4E4E7', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {d.caption || d.textOverlay?.text || 'Untitled draft'}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, marginTop: 4 }}>
                            <span style={{ color: '#A8AEC2' }}>
                              {d.filterPreset && d.filterPreset !== 'none' ? d.filterPreset : 'Ready to edit'}
                            </span>
                            <span style={{ color: '#9D95FF' }}>Continue →</span>
                          </div>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )
            ) : gridItems.length === 0 ? (
              <div style={{ padding: 48, textAlign: 'center', color: '#8B91A8', fontSize: 14 }}>
                {gridTab === 'own'
                  ? 'You have not uploaded any videos yet. Click "+ Create Video" above!'
                  : 'Bookmarked videos will appear here.'}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))', gap: 12 }}>
                {gridItems.map((v: any) => (
                  <div
                    key={v.id}
                    style={{
                      height: 290,
                      borderRadius: 16,
                      overflow: 'hidden',
                      position: 'relative',
                      border: '1px solid #34394C',
                      background: `linear-gradient(155deg, hsl(${v.hue1 || 160},65%,25%), #10131D)`,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    {v.videoUrl && (
                      <video
                        src={v.videoUrl}
                        poster={v.coverUrl || undefined}
                        muted
                        loop
                        playsInline
                        preload="metadata"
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

                    <div style={{ position: 'relative', zIndex: 2, padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                        {v.vlpin && (
                          <span
                            style={{
                              fontSize: 11,
                              padding: '2px 7px',
                              borderRadius: 6,
                              background: 'rgba(250, 204, 21, 0.92)',
                              color: '#08101E',
                              fontWeight: 900,
                            }}
                          >
                            📌 VLPIN
                          </span>
                        )}
                        <span
                          style={{
                            fontSize: 12,
                            padding: '2px 8px',
                            borderRadius: 6,
                            background: 'rgba(0,0,0,0.65)',
                            color: v.status === 'published' ? '#7466F5' : '#FACC15',
                            fontWeight: 700,
                          }}
                        >
                          {v.status}
                        </span>
                      </div>
                      {gridTab === 'own' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            onClick={async () => {
                              const r = await fetch('/api/v1/feed', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'toggle_vlpin', videoId: v.id }),
                              });
                              const d = await r.json();
                              if (!r.ok) {
                                setFeedback(d.error || 'Could not toggle VLPIN');
                              } else {
                                setFeedback(d.vlpin ? '📌 Pinned to top of profile (VLPIN)!' : 'Unpinned from profile');
                                load();
                              }
                            }}
                            style={{
                              ...tileActionBtn,
                              color: v.vlpin ? '#FACC15' : '#E2E8F0',
                            }}
                            title="VLPIN · Pin/Unpin to top of profile (up to 3)"
                          >
                            {v.vlpin ? '📌 Unpin' : '📌 VLPIN'}
                          </button>
                          <button
                            onClick={() => togglePublishStatus(v.id)}
                            style={tileActionBtn}
                            title="Publish / Unpublish"
                          >
                            {v.status === 'published' ? 'Hide' : 'Publish'}
                          </button>
                          <button
                            onClick={() => deleteOwnClip(v.id)}
                            style={{ ...tileActionBtn, color: '#FDA4AF' }}
                            title="Delete video"
                          >
                            ✕
                          </button>
                        </div>
                      )}
                    </div>

                    <Link
                      href={`/?v=${encodeURIComponent(v.id)}`}
                      style={{
                        position: 'relative',
                        zIndex: 2,
                        padding: 12,
                        background: 'linear-gradient(to top, rgba(0,0,0,0.88), transparent)',
                        textDecoration: 'none',
                        color: '#FAFAFA',
                      }}
                    >
                      <div style={{ fontSize: 12, color: '#E4E4E7', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {v.caption}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, marginTop: 4 }}>
                        <span>▷ {v.viewsCount} • {v.duration}s</span>
                        <span style={{ color: '#9D95FF' }}>Watch →</span>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

const lblStyle: React.CSSProperties = { fontSize: 12, color: '#A8AEC2', fontWeight: 600 };
const fieldStyle: React.CSSProperties = {
  width: '100%',
  marginTop: 5,
  padding: '10px 12px',
  borderRadius: 10,
  border: '1px solid #34394C',
  background: '#10131D',
  color: '#FAFAFA',
  fontSize: 13,
  boxSizing: 'border-box',
};
const tileActionBtn: React.CSSProperties = {
  padding: '4px 9px',
  borderRadius: 6,
  border: '1px solid rgba(255,255,255,0.2)',
  background: 'rgba(0,0,0,0.65)',
  color: '#FFF',
  fontSize: 12,
  cursor: 'pointer',
};
