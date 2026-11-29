'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import AppNav from '../components/AppNav';
import { VibeLoopAppLauncher } from '../components/VibeLoopWorkspace';
import { useRouter } from 'next/navigation';

export default function CreatorStudioPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [savingTags, setSavingTags] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [studioSection, setStudioSection] = useState<
    'home' | 'posts' | 'analytics' | 'comments' | 'inspiration' | 'monetization' | 'academy' | 'sounds'
  >('home');
  const [uploadMediaTab, setUploadMediaTab] = useState<'videos' | 'photos'>('videos');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const load = useCallback(async () => {
    const [studioRes, notifRes] = await Promise.all([
      fetch('/api/v1/analytics'),
      fetch('/api/v1/notifications').then((r) => r.json()),
    ]);
    if (!studioRes.ok) {
      router.push('/auth');
      return;
    }
    const payload = await studioRes.json();
    if (!payload?.profile) {
      router.push('/auth');
      return;
    }
    setData(payload);
    setSelectedTags(payload.profile?.onboardingTags || []);
    setUnreadCount(notifRes.unreadCount || 0);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleTopicTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const saveInterests = async () => {
    setSavingTags(true);
    try {
      const res = await fetch('/api/v1/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ onboardingTags: selectedTags }),
      });
      if (res.ok) {
        notify('For You feed interests updated!');
        load();
      }
    } finally {
      setSavingTags(false);
    }
  };

  const handleUnblock = async (userId: string, username: string) => {
    const res = await fetch('/api/v1/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ unblockUserId: userId }),
    });
    if (res.ok) {
      notify(`Unblocked @${username}`);
      load();
    }
  };

  const handleTopUpCoins = async () => {
    const res = await fetch('/api/v1/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'topup_coins', coins: 1000 }),
    });
    if (res.ok) {
      notify('+1,000 Coins added to your wallet!');
      load();
    }
  };

  if (!data) {
    return (
      <main style={{ minHeight: '100vh', background: '#10131D', color: '#FAFAFA', padding: 48, textAlign: 'center' }}>
        Loading Creator Studio...
      </main>
    );
  }

  const summary = data.analytics?.summary || {};
  const videos = data.analytics?.videos || [];
  const monetization = data.monetization || {
    coinBalance: 1500,
    earnings: { netUsd: 0, grossCoins: 0, tipsCount: 0, creatorSharePct: 90, topSupporters: [] },
    recentTipsReceived: [],
    recentTipsSent: [],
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <VibeLoopAppLauncher />
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#FAFAFA' }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #0078D4, #7466F5)',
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
            <span style={{ fontWeight: 800, fontSize: 19, letterSpacing: -0.3 }}>
              VibeLoop <span style={{ color: '#38BDF8' }}>Studio</span>
            </span>
          </Link>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <a
            href="/api/v1/analytics?export=1"
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              border: '1px solid #34394C',
              background: '#1C2030',
              color: '#E4E4E7',
              fontWeight: 700,
              fontSize: 12,
              textDecoration: 'none',
            }}
          >
            ↓ Export Account Data (.json)
          </a>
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
        </div>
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

      <div
        style={{
          flex: 1,
          maxWidth: 1240,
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
        <AppNav active="profile" unreadCount={unreadCount} />

        {/* Main Studio Content */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {/* VibeLoop Creator Studio Command Center (MANAGE & TOOLS + Videos/Photos Upload Dropzone & 4 Spec Cards) */}
          <section
            data-vl-studio-command="true"
            style={{
              padding: 22,
              borderRadius: 22,
              background: '#181D2D',
              border: '1px solid #2A3147',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            {/* MANAGE & TOOLS Ribbon */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 10.5, fontWeight: 900, color: '#94A3B8', marginRight: 4 }}>MANAGE:</span>
                {(
                  [
                    { id: 'home', label: '🏠 Home' },
                    { id: 'posts', label: '🎬 Posts' },
                    { id: 'analytics', label: '📈 Analytics' },
                    { id: 'comments', label: '💬 Comments' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStudioSection(item.id)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      border: studioSection === item.id ? '1px solid #0078D4' : '1px solid #2E364F',
                      background: studioSection === item.id ? 'rgba(0, 120, 212, 0.22)' : '#111522',
                      color: studioSection === item.id ? '#38BDF8' : '#E2E8F0',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 10.5, fontWeight: 900, color: '#94A3B8', marginRight: 4 }}>TOOLS:</span>
                {(
                  [
                    { id: 'inspiration', label: '💡 Inspiration' },
                    { id: 'monetization', label: '💲 Monetization' },
                    { id: 'academy', label: '🎓 Creator Academy' },
                    { id: 'sounds', label: '♫ Royalty-free sounds' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setStudioSection(item.id);
                      if (item.id === 'sounds') {
                        notify('♫ VLS Royalty-Free Sound Library: Use these tracks so 1 Minute+ videos are never muted!');
                      }
                    }}
                    title={
                      item.id === 'sounds'
                        ? 'Use these sounds to prevent your 1 Minute+ videos from being muted'
                        : item.label
                    }
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      border: studioSection === item.id ? '1px solid #21C9B7' : '1px solid #2E364F',
                      background: studioSection === item.id ? 'rgba(33, 201, 183, 0.18)' : '#111522',
                      color: studioSection === item.id ? '#5EEAD4' : '#E2E8F0',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic Panel Content for MANAGE & TOOLS */}
            {studioSection === 'comments' && (
              <div style={{ padding: 16, borderRadius: 14, background: '#111522', border: '1px solid #262E45' }}>
                <div style={{ fontSize: 14, fontWeight: 900, color: '#38BDF8', marginBottom: 10 }}>
                  💬 Recent Audience Comments Across Your Broadcasts ({(data.recentComments || []).length})
                </div>
                {(data.recentComments || []).length === 0 ? (
                  <div style={{ fontSize: 13, color: '#94A3B8' }}>
                    No audience comments on your clips yet — share your broadcast to start the discussion!
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(data.recentComments || []).slice(0, 6).map((c: any) => (
                      <div
                        key={c.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          background: '#181D2D',
                          border: '1px solid #2A3147',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#FAFAFA' }}>
                            @{c.authorUsername}: <span style={{ fontWeight: 600, color: '#E2E8F0' }}>{c.body}</span>
                          </div>
                          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                            On: {c.videoCaption}
                          </div>
                        </div>
                        <Link
                          href={`/?v=${encodeURIComponent(c.videoId)}`}
                          style={{ fontSize: 11.5, fontWeight: 800, color: '#38BDF8', textDecoration: 'none' }}
                        >
                          Reply →
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {studioSection === 'inspiration' && (
              <div style={{ padding: 16, borderRadius: 14, background: '#111522', border: '1px solid #262E45' }}>
                <div style={{ fontSize: 14, fontWeight: 900, color: '#5EEAD4', marginBottom: 10 }}>
                  💡 High-Retention Broadcast Hooks &amp; Story Prompts
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                  {[
                    { title: '60s Visual Hook + 3-Step Takeaway', tag: '+28% Avg Completion', desc: 'Open with the finished result in the first 3 seconds, then attach a 3-bullet Takeaway checklist.' },
                    { title: 'Split-Screen Duet Commentary', tag: '2.4x Engagement', desc: 'Use Duet Studio to pause a trending clip, add your expert breakdown, and resume seamlessly.' },
                    { title: 'Multi-Language VLDUB Export', tag: '7 Global Languages', desc: 'Enable VLC + VLDUB so viewers in Spanish, French, Twi, Swahili, Arabic, and Chinese watch to 100%.' },
                  ].map((idea) => (
                    <div key={idea.title} style={{ padding: 12, borderRadius: 10, background: '#181D2D', border: '1px solid #2A3147' }}>
                      <div style={{ fontSize: 11, fontWeight: 900, color: '#38BDF8' }}>{idea.tag}</div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#FAFAFA', marginTop: 3 }}>{idea.title}</div>
                      <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 4 }}>{idea.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {studioSection === 'academy' && (
              <div style={{ padding: 16, borderRadius: 14, background: '#111522', border: '1px solid #262E45' }}>
                <div style={{ fontSize: 14, fontWeight: 900, color: '#C4B5FD', marginBottom: 10 }}>
                  🎓 VibeLoop Creator Academy · Mastering the 100-Point VLR Algorithm
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                  {[
                    { lesson: 'Module 1: Watch Completion (30 pts)', body: 'Structure chapters with VLCHAP markers so viewers jump directly to key moments instead of scrolling away.' },
                    { lesson: 'Module 2: Topic & Interest Match (25 pts)', body: 'Tag your clips with 2–3 core pillar hashtags and configure your onboarding tags below.' },
                    { lesson: 'Module 3: Co-Branded Syndication (20 pts)', body: 'Export native watermarked MP4s to ConnectLn, LinkedIn, WhatsApp, and Instagram in 1 click.' },
                  ].map((m) => (
                    <div key={m.lesson} style={{ padding: 12, borderRadius: 10, background: '#181D2D', border: '1px solid #2A3147' }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#FAFAFA' }}>{m.lesson}</div>
                      <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 4, lineHeight: 1.4 }}>{m.body}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {studioSection === 'sounds' && (
              <div style={{ padding: 16, borderRadius: 14, background: '#111522', border: '1px solid #21C9B7' }}>
                <div style={{ fontSize: 14, fontWeight: 900, color: '#5EEAD4', marginBottom: 4 }}>
                  ♫ VLS Royalty-Free Sound Library (Safe for 1 Minute+ &amp; 4-Hour Broadcasts)
                </div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginBottom: 10 }}>
                  Every track below is 100% cleared for commercial broadcast, ConnectLn syndication, and multi-hour Live TV streams without copyright muting.
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
                  {(data.soundLibrary || [
                    { id: 'trk-lofi', title: 'Midnight Studio Lo-Fi', bpm: 84, mood: 'Focus & Tutorials' },
                    { id: 'trk-cyber', title: 'Neon Pulse Synthwave', bpm: 118, mood: 'Tech & Product Demos' },
                    { id: 'trk-acoustic', title: 'Warm Acoustic Sunrise', bpm: 96, mood: 'Culinary & Storytelling' },
                    { id: 'trk-news', title: 'Executive Keynote Theme', bpm: 110, mood: 'Live TV & Briefings' },
                  ]).map((trk: any) => (
                    <div
                      key={trk.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#181D2D',
                        border: '1px solid #2A3147',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 800, color: '#FAFAFA' }}>♫ {trk.title}</div>
                        <div style={{ fontSize: 11, color: '#5EEAD4' }}>{trk.bpm || 100} BPM · Cleared ✓</div>
                      </div>
                      <Link
                        href="/?create=1"
                        style={{
                          padding: '5px 10px',
                          borderRadius: 7,
                          background: '#0078D4',
                          color: '#FFFFFF',
                          fontSize: 11,
                          fontWeight: 800,
                          textDecoration: 'none',
                        }}
                      >
                        Use Track
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Studio Upload Dropzone (Videos | Photos) + 4 Broadcast Specification Cards */}
            <div
              style={{
                padding: 20,
                borderRadius: 18,
                background: '#111522',
                border: '1px dashed #38BDF8',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  {(['videos', 'photos'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setUploadMediaTab(tab)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 8,
                        border: uploadMediaTab === tab ? '1px solid #0078D4' : '1px solid #2E364F',
                        background: uploadMediaTab === tab ? '#0078D4' : '#181D2D',
                        color: '#FFFFFF',
                        fontSize: 12.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        textTransform: 'capitalize',
                      }}
                    >
                      {tab === 'videos' ? '🎬 Videos' : '🖼️ Photos & Slides'}
                    </button>
                  ))}
                </div>

                <span
                  style={{
                    fontSize: 11.5,
                    color: '#5EEAD4',
                    fontWeight: 700,
                    background: 'rgba(33, 201, 183, 0.12)',
                    padding: '4px 10px',
                    borderRadius: 999,
                    border: '1px solid rgba(33, 201, 183, 0.35)',
                  }}
                >
                  ♫ Use VLS Royalty-Free Sounds to prevent 1 Minute+ videos from being muted
                </span>
              </div>

              <div
                style={{
                  padding: '22px 16px',
                  borderRadius: 14,
                  background: 'rgba(24, 29, 45, 0.75)',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 17, fontWeight: 900, color: '#FAFAFA' }}>
                  {uploadMediaTab === 'videos'
                    ? 'Select video to upload — or drag and drop a file'
                    : 'Select high-resolution photos or slide decks to publish'}
                </div>
                <div style={{ fontSize: 12.5, color: '#94A3B8' }}>
                  Supports 60s Short Clips, 30m Extended Segments, and 4-Hour 16:9 Live TV Broadcasts
                </div>
                <Link
                  href="/?create=1"
                  style={{
                    marginTop: 6,
                    padding: '10px 24px',
                    borderRadius: 10,
                    background: 'linear-gradient(90deg, #0078D4, #4F46E5)',
                    color: '#FFFFFF',
                    fontWeight: 900,
                    fontSize: 13,
                    textDecoration: 'none',
                  }}
                >
                  Select {uploadMediaTab === 'videos' ? 'video' : 'photos'}
                </Link>
              </div>

              {/* 4 Studio Specification Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: 10 }}>
                {[
                  {
                    icon: '🎥',
                    title: 'Size and duration',
                    desc: 'Maximum size: 2 GB, video duration: up to 60 minutes (or 4 Hours in Live TV mode).',
                  },
                  {
                    icon: '📁',
                    title: 'File formats',
                    desc: 'Recommended: ".mp4" (H.264 + AAC). Other major formats such as ".mov" and ".webm" supported.',
                  },
                  {
                    icon: 'HD',
                    title: 'Video resolutions',
                    desc: 'High-resolution recommended: 1080p, 1440p, or 4K with VL4K Crystal Enhancer.',
                  },
                  {
                    icon: '📐',
                    title: 'Aspect ratios',
                    desc: 'Recommended: 16:9 for Widescreen TV & Duets, 9:16 for vertical mobile stage.',
                  },
                ].map((spec) => (
                  <div
                    key={spec.title}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: '#161B2A',
                      border: '1px solid #262E45',
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 900, color: '#FAFAFA', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ color: '#38BDF8' }}>{spec.icon}</span>
                      <span>{spec.title}</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 4, lineHeight: 1.4 }}>{spec.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Hero Summary */}
          <section
            style={{
              padding: 24,
              borderRadius: 22,
              background: '#1C2030',
              border: '1px solid #2C3144',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
                  Creator Studio • @{data.profile.username}
                </h1>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#A8AEC2' }}>
                  Real-time audience retention, 100-point recommendation scoring, and feed personalization.
                </p>
              </div>
              <Link
                href={`/u/${encodeURIComponent(data.profile.username)}`}
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  border: '1px solid #34394C',
                  background: '#282D40',
                  color: '#9D95FF',
                  fontSize: 12,
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                View Public Channel →
              </Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12, marginTop: 18 }}>
              {[
                { label: 'Total Video Views', value: summary.totalViews || 0, accent: '#FAFAFA' },
                { label: 'Avg Watch Completion', value: `${summary.avgCompletionPct || 0}%`, accent: '#7466F5' },
                { label: 'Engagement Rate', value: `${summary.engagementRatePct || 0}%`, accent: '#21C9B7' },
                { label: 'Followers', value: summary.followersCount || 0, accent: '#C4B5FD' },
                {
                  label: 'Likes • Saves • Shares',
                  value: `${summary.totalLikes || 0} / ${summary.totalBookmarks || 0} / ${summary.totalShares || 0}`,
                  accent: '#FAFAFA',
                },
              ].map((card) => (
                <div
                  key={card.label}
                  style={{
                    padding: 16,
                    borderRadius: 16,
                    background: '#16161B',
                    border: '1px solid #23232B',
                  }}
                >
                  <div style={{ fontSize: 12, color: '#A8AEC2' }}>{card.label}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, marginTop: 6, color: card.accent }}>
                    {card.value}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Creator Monetization & Supporter Wallet */}
          <section
            style={{
              padding: 24,
              borderRadius: 22,
              background: '#1C2030',
              border: '1px solid #2C3144',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                  Creator Monetization & Coin Wallet ⚡
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#A8AEC2' }}>
                  Earn {monetization.earnings?.creatorSharePct || 90}% net revenue share when viewers send Spark, Boost, or Super Patron tips.
                </p>
              </div>
              <button
                onClick={handleTopUpCoins}
                style={{
                  padding: '9px 16px',
                  borderRadius: 999,
                  border: '1px solid #7466F5',
                  background: 'rgba(116, 102, 245,0.14)',
                  color: '#9D95FF',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                + Add 1,000 Demo Coins
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: 12, marginTop: 16 }}>
              <div style={{ padding: 16, borderRadius: 16, background: '#16161B', border: '1px solid #23232B' }}>
                <div style={{ fontSize: 12, color: '#A8AEC2' }}>Creator Net Earnings (90%)</div>
                <div style={{ fontSize: 24, fontWeight: 900, color: '#9D95FF', marginTop: 6 }}>
                  ${Number(monetization.earnings?.netUsd || 0).toFixed(2)}
                </div>
                <div style={{ fontSize: 11, color: '#8B91A8', marginTop: 4 }}>
                  {monetization.earnings?.grossCoins || 0} coins across {monetization.earnings?.tipsCount || 0} tips
                </div>
              </div>

              <div style={{ padding: 16, borderRadius: 16, background: '#16161B', border: '1px solid #23232B' }}>
                <div style={{ fontSize: 12, color: '#A8AEC2' }}>My Coin Wallet Balance</div>
                <div style={{ fontSize: 24, fontWeight: 900, color: '#FACC15', marginTop: 6 }}>
                  ⚡ {monetization.coinBalance} Coins
                </div>
                <div style={{ fontSize: 11, color: '#8B91A8', marginTop: 4 }}>
                  Ready to support creators on the feed
                </div>
              </div>

              <div style={{ padding: 16, borderRadius: 16, background: '#16161B', border: '1px solid #23232B' }}>
                <div style={{ fontSize: 12, color: '#A8AEC2' }}>Recent Supporter Activity</div>
                {(monetization.recentTipsReceived || []).length > 0 ? (
                  <div style={{ marginTop: 6, fontSize: 12, color: '#E4E4E7' }}>
                    Latest: <strong style={{ color: '#9D95FF' }}>@{monetization.recentTipsReceived[0].senderUsername}</strong> (+{monetization.recentTipsReceived[0].coins} coins)
                  </div>
                ) : (monetization.recentTipsSent || []).length > 0 ? (
                  <div style={{ marginTop: 6, fontSize: 12, color: '#E4E4E7' }}>
                    You tipped <strong style={{ color: '#9D95FF' }}>@{monetization.recentTipsSent[0].recipientUsername}</strong> ({monetization.recentTipsSent[0].coins} coins)
                  </div>
                ) : (
                  <div style={{ marginTop: 6, fontSize: 12, color: '#8B91A8' }}>
                    Tap ⚡ Tip on any creator's video in the feed!
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Per-Video Performance & 100-Point Recommendation Breakdown */}
          <section
            style={{
              padding: 24,
              borderRadius: 22,
              background: '#1C2030',
              border: '1px solid #2C3144',
            }}
          >
            <h2 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 800 }}>
              Video Retention & Recommendation Score Breakdown
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#A8AEC2' }}>
              See how each published clip scores across Completion (30), Topic Match (25), Engagement (20), Freshness (15), and Discovery (10).
            </p>

            {videos.length === 0 ? (
              <div style={{ padding: 36, textAlign: 'center', color: '#8B91A8', fontSize: 14 }}>
                Publish your first clip from the main feed to unlock per-video retention & ranking analytics!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {videos.map((v: any) => (
                  <div
                    key={v.id}
                    style={{
                      padding: 16,
                      borderRadius: 16,
                      background: '#16161B',
                      border: '1px solid #24242C',
                      display: 'grid',
                      gridTemplateColumns: '1fr auto',
                      gap: 16,
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <Link
                          href={`/?v=${encodeURIComponent(v.id)}`}
                          style={{ color: '#FAFAFA', fontWeight: 800, fontSize: 14, textDecoration: 'none' }}
                        >
                          {v.caption}
                        </Link>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: 'rgba(116, 102, 245,0.16)',
                            color: '#9D95FF',
                            fontSize: 11,
                            fontWeight: 800,
                          }}
                        >
                          {v.rankingScore} / 100 pts
                        </span>
                      </div>

                      <div style={{ fontSize: 12, color: '#A8AEC2', marginTop: 6 }}>
                        ▷ {v.viewsCount} views • {v.completionPct}% avg completion • ♥ {v.likesCount} • 💬 {v.commentsCount} • 🔖 {v.bookmarksCount} • ↗ {v.sharesCount}
                      </div>

                      {/* 5-Signal Mini Breakdown */}
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                        {[
                          { label: 'Completion', val: v.rankingBreakdown.completion, max: 30 },
                          { label: 'Interest', val: v.rankingBreakdown.interest, max: 25 },
                          { label: 'Engagement', val: v.rankingBreakdown.engagement, max: 20 },
                          { label: 'Freshness', val: v.rankingBreakdown.freshness, max: 15 },
                          { label: 'Discovery', val: v.rankingBreakdown.diversity, max: 10 },
                        ].map((sig) => (
                          <span
                            key={sig.label}
                            style={{
                              padding: '4px 9px',
                              borderRadius: 8,
                              background: '#0E0E12',
                              border: '1px solid #34394C',
                              fontSize: 11,
                              color: '#D4D4D8',
                            }}
                          >
                            {sig.label}: <strong style={{ color: '#9D95FF' }}>{sig.val}</strong>/{sig.max}
                          </span>
                        ))}
                      </div>
                    </div>

                    <Link
                      href={`/?v=${encodeURIComponent(v.id)}`}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 10,
                        border: '1px solid #34394C',
                        background: '#10131D',
                        color: '#9D95FF',
                        fontSize: 12,
                        fontWeight: 800,
                        textDecoration: 'none',
                      }}
                    >
                      Play →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Feed Interest Personalization */}
          <section
            style={{
              padding: 24,
              borderRadius: 22,
              background: '#1C2030',
              border: '1px solid #2C3144',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Personalize Your "For You" Feed</h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#A8AEC2' }}>
                  Choose the topics you care about most — videos matching these tags earn up to +25 Interest points.
                </p>
              </div>
              <button
                onClick={saveInterests}
                disabled={savingTags}
                style={{
                  padding: '9px 18px',
                  borderRadius: 999,
                  border: 'none',
                  background: '#7466F5',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                {savingTags ? 'Saving...' : 'Save Feed Preferences'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
              {(data.availableTopics || []).map((tag: string) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTopicTag(tag)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 999,
                      border: active ? '1px solid #7466F5' : '1px solid #34394C',
                      background: active ? 'rgba(116, 102, 245,0.16)' : '#282D40',
                      color: active ? '#7466F5' : '#E4E4E7',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {active ? '✓ ' : ''}#{tag}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Blocked Accounts Manager */}
          <section
            style={{
              padding: 24,
              borderRadius: 22,
              background: '#1C2030',
              border: '1px solid #2C3144',
            }}
          >
            <h2 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 800 }}>
              Blocked Accounts ({(data.blockedProfiles || []).length})
            </h2>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#A8AEC2' }}>
              Blocked accounts cannot view your videos or interact with your profile.
            </p>

            {(data.blockedProfiles || []).length === 0 ? (
              <div style={{ fontSize: 13, color: '#8B91A8' }}>You haven't blocked any accounts.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(data.blockedProfiles || []).map((bp: any) => (
                  <div
                    key={bp.userId}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 12,
                      background: '#16161B',
                      border: '1px solid #34394C',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 700 }}>
                      {bp.displayName} (@{bp.username})
                    </span>
                    <button
                      onClick={() => handleUnblock(bp.userId, bp.username)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 8,
                        border: '1px solid #34394C',
                        background: '#10131D',
                        color: '#9D95FF',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Unblock
                    </button>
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

const navLinkStyle = (active: boolean): React.CSSProperties => ({
  padding: '11px 14px',
  borderRadius: 12,
  background: active ? 'rgba(116, 102, 245,0.14)' : 'transparent',
  color: active ? '#7466F5' : '#E4E4E7',
  fontWeight: active ? 800 : 600,
  fontSize: 14,
  textDecoration: 'none',
});