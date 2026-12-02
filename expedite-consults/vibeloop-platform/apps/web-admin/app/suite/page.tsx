'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { VibeLoopAppLauncher } from '../components/VibeLoopWorkspace';

const CREATOR_PERSONAS = [
  {
    id: 'viral_architect',
    name: 'The Viral Architect',
    badge: '860×496 Studio Stage & Pacing Master',
    accent: '#D97706',
    bg: '#FEF3C7',
    icon: '🎬',
    desc: 'Crafts high-retention broadcasts on the 860×496 Ultra-Wide Studio Stage with Creator Portrait Rings, VLC captions, VLCHAP chapters, and 92%+ completion.',
    recommendation: 'Recommended Tier: VibeLoop Studio Standard + VLS Sonic Hub',
    recommendedPlan: 'VibeLoop Studio Standard',
    headline: '860×496 Ultra-Wide Studio Stage, Creator Portrait Rings & Smart Pacing',
    detailedInfo:
      'Designed for educators, design directors, filmmaker storytellers, and daily creators who want every broadcast on the 860×496 Ultra-Wide Studio Stage to hold 90%+ viewer retention with real creator portrait rings, @handle badges, and zero copyright mutes.',
    audienceFit: 'Daily Video Creators · Educators · Product Storytellers · Filmmakers',
    monetization: '90% Net Creator Tips + Episodic VL Series + VLPIN Featured Placements',
    targetPath: '/?view=for_you',
    ctaLabel: 'Launch 860×496 Studio Stage →',
    workflowSteps: [
      '1. Frame on the 860×496 Ultra-Wide Stage: Record or upload HD/4K clips with zero-crop framing, VLAURA stage halo, VL4K upscaling, and live Creator Portrait Rings.',
      '2. Auto-Caption & Score: Apply synchronized VLC live captions, VLDUB 7-language dubbing, and attach 100% royalty-free VLS Sonic Hub tracks.',
      '3. Chapter & Publish to VL Series: Add VLCHAP smart chapters, interactive VLPOLL & Takeaways, or publish multi-episode shows in the VL Series Cinema Theater.',
    ],
    modules: [
      { label: '▶ For You 860×496 Studio Stage', path: '/?view=for_you' },
      { label: '🎞️ VL Series Cinema Theater & Publisher', path: '/?view=series' },
      { label: '🎵 Creator Studio & VLS Audio', path: '/studio' },
      { label: '✨ Explore & Discovery Hub', path: '/discover' },
    ],
  },
  {
    id: 'marathon_broadcaster',
    name: 'The Marathon Broadcaster',
    badge: '4-Hour Live TV, Series & Duet Host',
    accent: '#059669',
    bg: '#D1FAE5',
    icon: '📺',
    desc: 'Runs multi-hour widescreen 16:9 press briefings, VL Series Cinema Theater premieres, split-screen interviews, and Live Shopping rooms.',
    recommendation: 'Recommended Tier: VibeLoop Broadcast Premium (4K + 60 FPS)',
    recommendedPlan: 'VibeLoop Broadcast Premium',
    headline: 'Multi-Hour 16:9 Widescreen Live TV, VL Series Theater & Podcast Desk',
    detailedInfo:
      'Built for talk-show hosts, media networks, executive keynote speakers, and podcasters hosting up to 4-hour uninterrupted HD/4K broadcasts with live guest dial-in passes and interactive VL Series episode playlists.',
    audienceFit: 'Live TV Hosts · Podcasters · Press & Keynote Speakers · Masterclass Directors',
    monetization: 'Live Broadcast Coin Gifting + VL Series Originals + Co-Branded Syndication',
    targetPath: '/live',
    ctaLabel: 'Open Live TV Broadcast Studio →',
    workflowSteps: [
      '1. Open Live Room or VL Series Theater: Launch a 16:9 widescreen Live TV Studio room, 90-minute podcast session, or publish a new episode in VL Series.',
      '2. Invite Guests & Co-Hosts: Send 1-click browser Guest Passes via the Email Invite Studio—no app install required for guests.',
      '3. Multi-Platform Export: Download or publish co-branded [V][C] MP4 recordings to ConnectLn, LinkedIn, and WhatsApp.',
    ],
    modules: [
      { label: '📺 Live TV Studio (4-Hr 16:9)', path: '/live' },
      { label: '🎞️ VL Series Widescreen Theater', path: '/?view=series' },
      { label: '🎙️ Podcast Studio', path: '/podcasts' },
      { label: '✉️ Guest Email Invite Studio', path: '/invites' },
    ],
  },
  {
    id: 'sovereign_guardian',
    name: 'The Sovereign Guardian',
    badge: 'Zero-Trust, KYC/KYB & Provenance',
    accent: '#0284C7',
    bg: '#E0F2FE',
    icon: '🛡️',
    desc: 'Protects every broadcast and storefront with VLCERT SHA-256 provenance, 96/100 Store Trust Scores, and Admin KYC/KYB lifecycle verification.',
    recommendation: 'Recommended Tier: VibeLoop Syndication Plan 2',
    recommendedPlan: 'VibeLoop Syndication Plan 2',
    headline: 'Cryptographic Media Provenance, KYC/KYB Store Trust & Verified Syndication',
    detailedInfo:
      'Engineered for organizations, verified merchants, journalists, and compliance teams requiring tamper-evident SHA-256 media certificates, Government ID & IRS EIN CP-575 verification, and official [V][C] watermarks.',
    audienceFit: 'Enterprise Comms · Verified Merchants · Agencies · Compliance & Executive Teams',
    monetization: 'Verified Brand Partnerships + 96/100 Trusted Storefront + Syndication Licensing',
    targetPath: '/business',
    ctaLabel: 'Open Store Trust & KYC/KYB Center →',
    workflowSteps: [
      '1. Verify Identity & Business (KYC/KYB): Upload Government ID (Front & Back), IRS EIN CP-575 Letter, and Proof of Address in the 7-Step Onboarding Wizard.',
      '2. Cryptographic Media Seal: Every uploaded video receives a verifiable VLCERT SHA-256 provenance fingerprint and official [V][C] watermark.',
      '3. Dual-Cluster Archive & Price Guard: Persist data across Neon Postgres and MongoDB Atlas with automated 96/100 Store Trust monitoring and Price Guard protection.',
    ],
    modules: [
      { label: '🛡️ VL Business Store Trust & Admin KYC', path: '/business' },
      { label: '🔐 VLCERT Provenance & Creator Studio', path: '/studio' },
      { label: '🌐 ConnectLn Syndication Bridge', path: '/podcasts' },
      { label: '👤 Verified Creator Profile', path: '/profile' },
    ],
  },
  {
    id: 'empire_mogul',
    name: 'The VibeLoop Empire Mogul',
    badge: 'Full-Stack Commerce & SPHERA-BAZAAR Guru',
    accent: '#10B981',
    bg: '#DCFCE7',
    icon: '👑',
    desc: 'Commands VL Business (SPHERA-BAZAAR), 7-Step Seller Onboarding, URL & CSV Catalog Importers, VLEF Fulfillment, VL Market, and VL Series.',
    recommendation: 'Recommended Tier: VibeLoop Enterprise Universe',
    recommendedPlan: 'VibeLoop Enterprise Universe',
    headline: 'Full-Stack Creator Commerce, VL Business (SPHERA-BAZAAR) & 7-Step Onboarding',
    detailedInfo:
      'The complete VibeLoop commerce and broadcast ecosystem—unifying One VibeLoop Account across Social, Creator, Shop, and Business with the 7-Step Seller Onboarding Wizard, URL/CSV catalog importing, VL Express (VLEF) fulfillment, Creator Affiliates, and 55 connected Bazaar companies.',
    audienceFit: 'Commerce Brands · SPHERA-BAZAAR Sellers · Masterclass Creators · Media Empires',
    monetization: 'VL Business Storefront + 55 Bazaar Partner Companies + Creator Affiliates + VL Series',
    targetPath: '/business',
    ctaLabel: 'Open VL Business (SPHERA-BAZAAR) →',
    workflowSteps: [
      '1. Complete 7-Step Seller Onboarding (<5 Min): Verify Gov ID & IRS EIN CP-575, link @sphera_bazaar, and import products via 1-Click URL Paste or CSV/Excel Bulk Upload.',
      '2. Operate VL Business & Price Guard: Manage Orders, Catalog, VL Express (VLEF) Warehouses, Creator Affiliates, AI Video Maker, Live Shopping, Deals & Coupons with Price Guard, and Noctis Reports.',
      '3. Sell Across VL Market & 55 Bazaar Companies: Reach buyers on the 860×496 Stage and VL Market with a 96/100 Transparent Store Trust Score and instant Payouts & Tax.',
    ],
    modules: [
      { label: '🏪 VL Business · SPHERA-BAZAAR Center', path: '/business' },
      { label: '🛍️ VL Market (55 Bazaar Companies)', path: '/?view=market' },
      { label: '🎞️ VL Series Originals & Cinema Theater', path: '/?view=series' },
      { label: '📊 Creator Studio & Revenue Analytics', path: '/studio' },
    ],
  },
];

const PLAN_MATRIX = [
  {
    plan: 'VibeLoop Creator Basic',
    storage: '50 GB Cloud Media',
    maxDuration: '60s Short Clips (860×496 Stage)',
    apps: 'Web + Mobile PWA + Creator Portrait Rings',
    security: 'VLCERT Standard + Auto-Captions (VLC)',
    bestFor: 'Solo creators & daily short-form storytelling',
  },
  {
    plan: 'VibeLoop Studio Standard',
    storage: '250 GB Cloud Media',
    maxDuration: '30m Segments + VL Series Episodes',
    apps: '860×496 Studio Stage, VL Series Theater + Duet Studio',
    security: 'VL4K Enhancer, VLDUB 7-Language Dubbing & ConnectLn Bridge',
    bestFor: 'Podcasters, educators & episodic series creators',
  },
  {
    plan: 'VibeLoop Broadcast Premium',
    storage: '1 TB High-Bitrate Vault',
    maxDuration: '4-Hour 16:9 Live TV & Live Shopping',
    apps: 'Full Creator Studio, VL Business Storefront, VL Market & VL Series',
    security: '96/100 Store Trust KYC/KYB, Cryptographic VLCERT & Price Guard',
    bestFor: 'Media networks, SPHERA-BAZAAR merchants & commerce brands',
  },
  {
    plan: 'VibeLoop Podcast & Audio Plan 1',
    storage: '100 GB Audio/Video Vault',
    maxDuration: '90m Video Podcasts',
    apps: 'Podcast Studio + Virtual Background Stabilizer',
    security: 'VLEQ 3-Band Mastering + Official MP4 Watermark Export',
    bestFor: 'Dedicated podcast hosts & interview shows',
  },
  {
    plan: 'VibeLoop Syndication Plan 2',
    storage: '500 GB Syndication Vault',
    maxDuration: '4-Hour Multi-Channel Simulcast',
    apps: '1-Click ConnectLn, LinkedIn, WhatsApp, IG & FB API',
    security: 'Co-Branded [V][C] Watermark + Automated Compliance Archiving',
    bestFor: 'Agencies & executive communications teams',
  },
  {
    plan: 'VibeLoop Enterprise Universe',
    storage: 'Unlimited Cloud Media + Catalog Vault',
    maxDuration: 'Unlimited 4K Live, Series & Commerce',
    apps: 'All VibeLoop Modules + Full VL Business (VLEF, Affiliates, Noctis Reports)',
    security: 'Dedicated MongoDB Atlas + Neon Dual-Cluster + Admin KYC Lifecycle',
    bestFor: 'Global enterprises, 55-company retail networks & broadcast empires',
  },
];

const FAQS = [
  {
    q: 'Which VibeLoop plan is right for my channel, studio, or storefront?',
    a: 'If you publish daily clips on the 860×496 Ultra-Wide Studio Stage with interactive takeaways, Creator Basic gives you everything you need to start. For 30-minute interviews, VL Series episodes, and 7-language VLDUB subtitles, choose Studio Standard. For 4-hour 16:9 TV broadcasts, VL Business (SPHERA-BAZAAR) storefronts with 7-step KYC/KYB onboarding, and ConnectLn enterprise syndication, choose Broadcast Premium or Enterprise Universe.',
  },
  {
    q: 'How does the new 7-Step Seller Onboarding, ID Card KYC, and URL/CSV Product Import work in VL Business?',
    a: 'Inside VL Business (/business), one unified VibeLoop account powers Social, Creator, Shop, and Business. In Step 2 of the 7-Step Seller Onboarding Wizard, you can upload your Government ID Card (Front & Back), IRS EIN CP-575 Confirmation Letter, and Proof of Address for automated KYC/KYB verification. In Step 6, you can paste any product URL (from Bazaar, Amazon, Shopify, Walmart, or Best Buy) for <60-second Noctis AI spec extraction or upload a CSV/Excel spreadsheet to bulk-import your catalog into the Master Catalog.',
  },
  {
    q: 'What is included in the upgraded VL Series Cinema Theater and 860×496 Ultra-Wide Studio Stage?',
    a: 'All feed broadcasts now play on the unified 860px × 496px Ultra-Wide Studio Stage with real Creator Portrait Rings, @username labels, clip count badges, and an integrated horizontal Studio Dock. In VL Series (/?view=series), clicking any series opens the live widescreen Cinema Theater player with multi-episode playlists, real HD video previews on all 8 original series cards, and the "+ Publish New Episode" studio modal.',
  },
  {
    q: 'Can VibeLoop syndicate directly to ConnectLn, LinkedIn, WhatsApp, Facebook, and Instagram?',
    a: 'Yes! VibeLoop includes the built-in Social Video Publisher & ConnectLn Bridge. Every clip or podcast episode is automatically framed with the official [V][C] VibeLoop · ConnectLn watermark and shared in 1 click.',
  },
  {
    q: 'Does VibeLoop include built-in AI capabilities like Noctis AI across both video and commerce?',
    a: 'Yes. Every broadcast includes VLSMART (Ask Noctis AI Deep-Dive Q&A), VLC synchronized live captions, VLDUB instant 7-language translation, and VLAURA ambient stage lighting—while VL Business includes Noctis AI <60s Product Drafts, AI Video Maker, Trending Demand, Sales Booster, Search & SEO, Price Guard, and Noctis Reports.',
  },
  {
    q: 'How is our media, store trust, and account data protected?',
    a: 'VibeLoop runs on a dual-resilient cloud architecture (Neon Serverless Postgres + MongoDB Atlas automatic failover) with VLCERT SHA-256 content provenance certificates, a transparent 96/100 Store Trust Score, Price Guard coupon protection, and Admin KYC & Lifecycle controls.',
  },
];

export default function VibeLoopSuitePage() {
  const [suiteTelemetry, setSuiteTelemetry] = useState<any>(null);
  const [activePlan, setActivePlan] = useState<string>('VibeLoop Broadcast Premium');
  const [activatingPlan, setActivatingPlan] = useState<string | null>(null);
  const [runningAudit, setRunningAudit] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<string>('empire_mogul');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [consultName, setConsultName] = useState('');
  const [consultEmail, setConsultEmail] = useState('');
  const [consultOrg, setConsultOrg] = useState('');
  const [consultRecord, setConsultRecord] = useState<any>(null);
  const [submittingConsult, setSubmittingConsult] = useState(false);
  const [calendarDate, setCalendarDate] = useState<string>(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [calendarTime, setCalendarTime] = useState<string>('10:30 AM EST');
  const [calendarCallType, setCalendarCallType] = useState<string>('VibeLoop Live Studio Video Call');
  const [calendarNotes, setCalendarNotes] = useState<string>('');
  const [submittingCalendar, setSubmittingCalendar] = useState<boolean>(false);
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Built-in Sign In & Register Portal state right on the Suite Front Door
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authDisplayName, setAuthDisplayName] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const handleEnterRealmClick = (e?: React.MouseEvent, targetView?: string) => {
    e?.preventDefault();
    const isAuthenticated = Boolean(suiteTelemetry?.authenticated);
    if (!isAuthenticated) {
      const nextPath = targetView ? `/?view=${encodeURIComponent(targetView)}` : '/';
      window.location.href = `/auth?tab=register&next=${encodeURIComponent(nextPath)}`;
      return;
    }
    try {
      sessionStorage.setItem('vl_entered_realm', '1');
    } catch {}
    window.location.href = targetView ? `/?view=${encodeURIComponent(targetView)}` : '/';
  };

  const gateModuleUrl = (path: string) => {
    if (suiteTelemetry?.authenticated) return path;
    return `/auth?tab=register&next=${encodeURIComponent(path)}`;
  };

  const handleSuiteAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const payload =
        authTab === 'login'
          ? { action: 'login', email: authEmail.trim(), password: authPassword }
          : {
              action: 'register',
              email: authEmail.trim(),
              password: authPassword,
              displayName: authDisplayName.trim() || authUsername.trim() || 'Creator',
              username: authUsername.trim() || authEmail.split('@')[0] || 'creator',
            };
      const res = await fetch('/api/v1/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const out = await res.json();
      if (!res.ok) {
        setAuthError(out.error || 'Authentication failed — please check your details.');
        return;
      }
      try {
        sessionStorage.setItem('vl_entered_realm', '1');
        localStorage.setItem(
          'vl_cached_session_v1',
          JSON.stringify({
            authenticated: true,
            user: out.user || null,
            profile: out.profile || null,
          })
        );
      } catch {}
      setShowAuthModal(false);
      notify('✅ Signed in! Entering the VibeLoop Realm…');
      window.location.href = '/?realm=1';
    } catch {
      setAuthError('Network error — please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3400);
  };

  const loadSuiteTelemetry = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/suite', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setSuiteTelemetry(json);
        if (json?.channel?.activePlan) {
          setActivePlan(json.channel.activePlan);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadSuiteTelemetry();
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const bookingId = sp.get('booking');
      const bName = sp.get('name');
      const bEmail = sp.get('email');
      const bOrg = sp.get('org');
      if (bookingId && bName && bEmail) {
        setConsultName(bName);
        setConsultEmail(bEmail);
        if (bOrg) setConsultOrg(bOrg);
        setConsultRecord({
          id: bookingId,
          name: bName,
          email: bEmail,
          org: bOrg || 'Creator Studio',
          plan: 'VibeLoop Broadcast Premium',
        });
      }
    }
  }, [loadSuiteTelemetry]);

  const handleActivatePlan = async (planName: string) => {
    setActivatingPlan(planName);
    try {
      const res = await fetch('/api/v1/suite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'activate_plan', plan: planName }),
      });
      const out = await res.json();
      if (res.ok && out.ok) {
        setActivePlan(planName);
        notify(`✅ ${out.message}`);
        loadSuiteTelemetry();
      }
    } finally {
      setActivatingPlan(null);
    }
  };

  const handleRunLiveAudit = async () => {
    setRunningAudit(true);
    try {
      await fetch('/api/v1/suite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'run_live_audit' }),
      });
      await loadSuiteTelemetry();
      notify('✅ Live 100-Point VLR & VLCERT Channel Audit refreshed from database!');
    } finally {
      setRunningAudit(false);
    }
  };

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultName.trim() || !consultEmail.trim()) {
      notify('Please enter your name and email address to schedule your assessment.');
      return;
    }
    setSubmittingConsult(true);
    try {
      const activeP = CREATOR_PERSONAS.find((x) => x.id === selectedPersona) || CREATOR_PERSONAS[3];
      const res = await fetch('/api/v1/suite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'schedule_consultation',
          name: consultName.trim(),
          email: consultEmail.trim(),
          org: consultOrg.trim() || 'Creator Studio',
          plan: activePlan,
          persona: activeP.name,
        }),
      });
      const out = await res.json();
      if (res.ok && out.ok) {
        setConsultRecord(out.consultation);
        setConfirmedBooking(null);
        notify(`✅ ${out.message}`);
        loadSuiteTelemetry();
      } else {
        notify(out.error || 'Could not submit consultation request.');
      }
    } finally {
      setSubmittingConsult(false);
    }
  };

  const handleConfirmCalendarBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultRecord || !calendarDate || !calendarTime) {
      notify('Please select a date and time on the calendar.');
      return;
    }
    setSubmittingCalendar(true);
    try {
      const activeP = CREATOR_PERSONAS.find((x) => x.id === selectedPersona) || CREATOR_PERSONAS[3];
      const res = await fetch('/api/v1/suite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'confirm_calendar_booking',
          consultationId: consultRecord.id,
          name: consultRecord.name || consultName.trim(),
          email: consultRecord.email || consultEmail.trim(),
          org: consultRecord.org || consultOrg.trim() || 'Creator Studio',
          plan: consultRecord.plan || activePlan,
          persona: activeP.name,
          scheduledDate: calendarDate,
          scheduledTime: calendarTime,
          timezone: 'America/New_York (EST/EDT)',
          callType: calendarCallType,
          notes: calendarNotes.trim(),
        }),
      });
      const out = await res.json();
      if (res.ok && out.ok) {
        setConfirmedBooking(out.booking);
        notify(`📅 ${out.message}`);
        loadSuiteTelemetry();
      } else {
        notify(out.error || 'Could not confirm calendar appointment.');
      }
    } finally {
      setSubmittingCalendar(false);
    }
  };

  const handleDownloadIcs = (booking: any) => {
    const cleanDate = String(booking.scheduledDate || '').replace(/[^0-9]/g, '') || '20261127';
    const isAudio = booking.callMode === 'audio' || /audio|phone|voice/i.test(String(booking.callType || ''));
    const callUrl = booking.callRoomUrl || 'https://noctis.social/live';
    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//VibeLoop Suite//Consultation Calendar//EN',
      'BEGIN:VEVENT',
      `UID:${booking.id}@noctis.social`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
      `DTSTART:${cleanDate}T150000Z`,
      `DTEND:${cleanDate}T154500Z`,
      `SUMMARY:VibeLoop ${isAudio ? 'Audio' : 'Video'} Consultation: ${booking.name} & Kwesi Asiedu`,
      `DESCRIPTION:Ref ${booking.id} - ${booking.callType} (${booking.scheduledDate} at ${booking.scheduledTime}). Join ${isAudio ? 'Audio' : 'Video'} Call Link: ${callUrl}`,
      `LOCATION:${callUrl}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vibeloop-${isAudio ? 'audio' : 'video'}-consultation-${booking.id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const healthScore = suiteTelemetry?.healthScore || 94;
  const avgComp = suiteTelemetry?.metrics?.avgCompletionPct || 91;
  const totalPublished = suiteTelemetry?.metrics?.totalPublishedVideos || 6;
  const totalViews = suiteTelemetry?.metrics?.totalViews || 1420;
  const moduleRows = suiteTelemetry?.moduleReadiness || [
    {
      module: 'For You 860×496 Ultra-Wide 4K Stage & Creator Portrait Rings',
      pct: 96,
      status: 'Active · 860×496 Studio Stage + VLCHAP Chapters + VLAURA Halo',
    },
    {
      module: 'VL Series Originals · Widescreen Cinema Theater & Episode Studio',
      pct: 98,
      status: 'Active · 8 Original Series + Multi-Episode Playlist + Publish Episode Modal',
    },
    {
      module: 'VL Business (SPHERA-BAZAAR) · 7-Step Seller Onboarding & KYC/KYB',
      pct: 96,
      status: 'Active · 96/100 Store Trust Score + Gov ID/EIN Upload + URL & CSV Importer',
    },
    {
      module: 'VL Market (80 Bazaar Companies) & VLEF Express Fulfillment',
      pct: 95,
      status: 'Connected Live to bazaar-standalone.vercel.app + Price Guard & Creator Affiliates',
    },
    {
      module: 'Podcast Studio & Co-Branded [V][C] Watermark MP4 Bridge',
      pct: 96,
      status: 'Ready for 1-Click Share',
    },
    {
      module: 'VLCERT SHA-256 Provenance & Dual-Cluster DB',
      pct: 99,
      status: 'Neon Postgres + MongoDB Atlas Failover Verified',
    },
  ];

  return (
    <div
      className="vl-root"
      style={{
        minHeight: '100vh',
        background: '#071A12',
        color: '#F4F6F0',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Top Emerald Announcement Ribbon */}
      <div
        style={{
          background: '#10B981',
          color: '#04130C',
          padding: '7px 20px',
          fontSize: 12.5,
          fontWeight: 800,
          textAlign: 'center',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <span>
          ★ VibeLoop is named the 2026 Flagship Creator, Broadcast &amp; Enterprise Video Suite in the ConnectLn Universe.
        </span>
        <a
          href="#vl-playbook"
          style={{ color: '#04130C', textDecoration: 'underline', fontWeight: 900 }}
        >
          Read the Creator Playbook →
        </a>
      </div>

      {/* Primary White/Sage Executive Header + Dark Forest Sub-Banner */}
      <header
        style={{
          background: '#F4F5F0',
          color: '#082016',
          borderBottom: '1px solid #D6DDD2',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            padding: '12px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <VibeLoopAppLauncher authenticated={Boolean(suiteTelemetry?.authenticated)} />
            <Link
              href="/"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                textDecoration: 'none',
                color: '#082016',
              }}
            >
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  background: '#063724',
                  color: '#34D399',
                  fontWeight: 900,
                  fontSize: 18,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                V
              </span>
              <span style={{ fontWeight: 900, fontSize: 20, letterSpacing: -0.4 }}>
                VibeLoop <span style={{ color: '#059669' }}>Suite</span>
              </span>
            </Link>
          </div>

          <nav
            aria-label="VibeLoop Enterprise Sections"
            className="vl-suite-nav vl-no-scrollbar"
            style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', fontSize: 13, fontWeight: 700 }}
          >
            <a href="#vl-power-apps" style={{ color: '#065F46', textDecoration: 'none', fontWeight: 900 }}>⚡ Power Apps ▾</a>
            <a href="#vl-overview" style={{ color: '#082016', textDecoration: 'none' }}>Broadcast Cloud ▾</a>
            <a href="#vl-benefits" style={{ color: '#082016', textDecoration: 'none' }}>Capabilities ▾</a>
            <a href="#vl-assessment" style={{ color: '#082016', textDecoration: 'none' }}>Channel Assessment ▾</a>
            <a href="#vl-matrix" style={{ color: '#082016', textDecoration: 'none' }}>Plans &amp; Matrix ▾</a>
            <a href="#vl-faqs" style={{ color: '#082016', textDecoration: 'none' }}>FAQs</a>
            <Link
              href="/business"
              style={{ color: '#0D9488', textDecoration: 'none', fontWeight: 900 }}
            >
              🏪 VL Business ↗
            </Link>
            <Link
              href={gateModuleUrl('/?view=market')}
              style={{ color: '#059669', textDecoration: 'none', fontWeight: 800 }}
            >
              🛍️ VL Market ↗
            </Link>
            <Link href={gateModuleUrl('/?view=series')} style={{ color: '#0284C7', textDecoration: 'none', fontWeight: 800 }}>
              🎞️ VL Series
            </Link>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {suiteTelemetry?.authenticated ? (
              <>
                <button
                  type="button"
                  data-vl-enter-realm-btn="true"
                  onClick={(e) => handleEnterRealmClick(e)}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 8,
                    border: '1px solid #063724',
                    background: '#FFFFFF',
                    color: '#063724',
                    fontSize: 13,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  ▶ Open Feed Stage
                </button>
                <a
                  href="#vl-assessment"
                  style={{
                    padding: '10px 18px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#063724',
                    color: '#34D399',
                    fontSize: 13,
                    fontWeight: 900,
                    textDecoration: 'none',
                  }}
                >
                  Express Studio Audit
                </a>
                <button
                  type="button"
                  data-vl-suite-logout-btn="true"
                  onClick={async () => {
                    await fetch('/api/v1/auth', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: 'logout' }),
                    });
                    window.location.href = '/suite';
                  }}
                  style={{
                    padding: '9px 14px',
                    borderRadius: 8,
                    border: '1px solid rgba(225, 29, 72, 0.35)',
                    background: '#FFF1F2',
                    color: '#BE123C',
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  🚪 Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth?tab=login"
                  data-vl-suite-signin-btn="true"
                  style={{
                    padding: '9px 16px',
                    borderRadius: 8,
                    border: '1px solid #063724',
                    background: '#FFFFFF',
                    color: '#063724',
                    fontSize: 13,
                    fontWeight: 900,
                    textDecoration: 'none',
                  }}
                >
                  🔑 Login
                </Link>
                <Link
                  href="/auth?tab=register"
                  data-vl-suite-register-btn="true"
                  style={{
                    padding: '9px 16px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#059669',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 900,
                    textDecoration: 'none',
                  }}
                >
                  ✨ Register
                </Link>
                <button
                  type="button"
                  data-vl-enter-realm-btn="true"
                  onClick={(e) => handleEnterRealmClick(e)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#063724',
                    color: '#34D399',
                    fontSize: 13,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  ▶ Enter VibeLoop Realm →
                </button>
              </>
            )}
          </div>
        </div>

        {/* Sub-Bar: ConnectLn Ecosystem Strip */}
        <div
          style={{
            background: '#041F14',
            color: '#D1FAE5',
            padding: '8px 24px',
            fontSize: 12,
            borderTop: '1px solid rgba(52, 211, 153, 0.2)',
          }}
        >
          <div
            style={{
              maxWidth: 1320,
              margin: '0 auto',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 5,
                  background: 'linear-gradient(135deg, #21C9B7, #7466F5)',
                  display: 'inline-block',
                }}
              />
              <strong>VibeLoop · ConnectLn Ecosystem</strong>
              <span style={{ color: '#6EE7B7' }}>| Active Plan: {activePlan}</span>
            </div>
            <div style={{ fontWeight: 700, color: '#A7F3D0' }}>
              🌐 24/7 Creator &amp; Enterprise Desk — Direct ConnectLn Bridge Active
            </div>
          </div>
        </div>
      </header>

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 99,
            padding: '12px 18px',
            borderRadius: 12,
            background: '#063724',
            border: '1px solid #34D399',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 700,
            boxShadow: '0 14px 36px rgba(0,0,0,0.55)',
          }}
        >
          {toast}
        </div>
      )}

      {/* SECTION 1: HERO — VIBELOOP FOR CREATORS, STUDIOS & ENTERPRISE */}
      <section className="vl-suite-hero-section" style={{ background: '#EAEDE6', color: '#072217', padding: '44px 24px' }}>
        <div
          className="vl-suite-hero-card"
          style={{
            maxWidth: 1260,
            margin: '0 auto',
            borderRadius: 24,
            background: 'linear-gradient(135deg, #B7C7BC 0%, #96B2A3 55%, #0D5C43 100%)',
            padding: '52px 48px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 32,
            alignItems: 'center',
            boxShadow: '0 24px 60px rgba(4, 31, 20, 0.16)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-block',
                padding: '5px 12px',
                borderRadius: 999,
                background: 'rgba(6, 55, 36, 0.14)',
                color: '#042216',
                fontSize: 11.5,
                fontWeight: 900,
                letterSpacing: 0.6,
                marginBottom: 14,
              }}
            >
              VIBELOOP · UNIFIED BROADCAST ARCHITECTURE
            </div>
            <h1 style={{ margin: 0, fontSize: 44, fontWeight: 900, lineHeight: 1.1, letterSpacing: -0.8, color: '#041E13' }}>
              VibeLoop for Creators, Studios and Enterprise
            </h1>
            <p style={{ margin: '18px 0 26px', fontSize: 16, lineHeight: 1.55, color: '#133225', maxWidth: 540 }}>
              Empower your channel and organization with next-generation video storytelling, 4-hour 16:9 Live TV broadcasts, episodic series, and creator commerce—powered by VibeLoop’s unified studio, Noctis AI, and ConnectLn syndication.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a
                href="#vl-consult"
                style={{
                  padding: '13px 20px',
                  borderRadius: 10,
                  border: '1px solid #CFD8CC',
                  background: '#F4F5F0',
                  color: '#063724',
                  fontWeight: 900,
                  fontSize: 13.5,
                  textDecoration: 'none',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
                }}
              >
                Schedule a Free Consultation with a Studio Expert
              </a>
              <Link
                href={gateModuleUrl('/studio')}
                style={{
                  padding: '13px 20px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#063724',
                  color: '#FFFFFF',
                  fontWeight: 900,
                  fontSize: 13.5,
                  textDecoration: 'none',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.18)',
                }}
              >
                Launch Creator Studio →
              </Link>
            </div>
            {!suiteTelemetry?.authenticated && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
                <Link
                  href="/auth?tab=register"
                  style={{
                    padding: '10px 16px',
                    borderRadius: 9,
                    border: '1px solid #063724',
                    background: '#063724',
                    color: '#34D399',
                    fontWeight: 900,
                    fontSize: 12.5,
                    textDecoration: 'none',
                  }}
                >
                  ✨ Register Account →
                </Link>
                <Link
                  href="/auth?tab=login"
                  style={{
                    padding: '10px 16px',
                    borderRadius: 9,
                    border: '1px solid #063724',
                    background: 'rgba(244, 245, 240, 0.85)',
                    color: '#063724',
                    fontWeight: 900,
                    fontSize: 12.5,
                    textDecoration: 'none',
                  }}
                >
                  🔑 Sign In to Realm
                </Link>
              </div>
            )}
          </div>

          {/* Right Column: 6 Clickable Architectural Power App Module Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 12,
              }}
            >
              {[
                { title: 'For You 860×496 Stage', sub: 'Creator Portrait Rings + VL4K + VLCHAP →', bg: '#052E1E', accent: '#34D399', icon: '▶', view: 'for_you' },
                { title: 'VL Business · SPHERA-BAZAAR', sub: '7-Step Onboarding, KYC & VLEF ↗', bg: '#0D9488', accent: '#CCFBF1', icon: '🏪', href: '/business', external: false },
                { title: 'VL Market (55 Companies)', sub: 'Bazaar Storefront & Flash Deals →', bg: '#0F766E', accent: '#99F6E4', icon: '🛍️', view: 'market' },
                { title: 'VL Series Cinema Theater', sub: '8 Originals & Publish Episode →', bg: '#064E3B', accent: '#6EE7B7', icon: '🎞️', view: 'series' },
                { title: 'Creator Studio & VLR 100', sub: 'Noctis AI, Sounds & Revenue ↗', bg: '#1E293B', accent: '#93C5FD', icon: '📊', href: gateModuleUrl('/studio'), external: false },
                { title: 'ConnectLn Bridge', sub: 'Co-Branded [V][C] Syndication ↗', bg: '#042216', accent: '#A7F3D0', icon: '🌐', href: 'https://www.connectln.app', external: true },
              ].map((blk) =>
                blk.href ? (
                  <a
                    key={blk.title}
                    href={blk.href}
                    target={blk.external ? '_blank' : undefined}
                    rel={blk.external ? 'noopener noreferrer' : undefined}
                    style={{
                      padding: '18px 18px',
                      borderRadius: 16,
                      background: blk.bg,
                      color: '#FFFFFF',
                      border: '1px solid rgba(52, 211, 153, 0.35)',
                      textDecoration: 'none',
                      display: 'block',
                      boxShadow: '0 14px 28px rgba(0,0,0,0.22)',
                    }}
                  >
                    <div style={{ fontSize: 20, marginBottom: 6 }}>{blk.icon}</div>
                    <div style={{ fontSize: 14.5, fontWeight: 900, color: blk.accent }}>{blk.title}</div>
                    <div style={{ fontSize: 11.5, color: '#D1FAE5', marginTop: 3 }}>{blk.sub}</div>
                  </a>
                ) : (
                  <button
                    key={blk.title}
                    type="button"
                    data-vl-hero-module={blk.view}
                    onClick={(e) => handleEnterRealmClick(e, blk.view)}
                    style={{
                      padding: '18px 18px',
                      borderRadius: 16,
                      background: blk.bg,
                      color: '#FFFFFF',
                      border: '1px solid rgba(52, 211, 153, 0.35)',
                      textAlign: 'left',
                      cursor: 'pointer',
                      boxShadow: '0 14px 28px rgba(0,0,0,0.22)',
                    }}
                  >
                    <div style={{ fontSize: 20, marginBottom: 6 }}>{blk.icon}</div>
                    <div style={{ fontSize: 14.5, fontWeight: 900, color: blk.accent }}>{blk.title}</div>
                    <div style={{ fontSize: 11.5, color: '#D1FAE5', marginTop: 3 }}>{blk.sub}</div>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: TRUSTED BY & WHAT EXACTLY IS VIBELOOP */}
      <section id="vl-overview" style={{ background: '#F4F5F0', color: '#072217', padding: '28px 24px 0' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto' }}>
          <div style={{ fontSize: 12, fontWeight: 900, color: '#059669', letterSpacing: 0.5, marginBottom: 12 }}>
            Trusted By Leading Creator Networks &amp; Enterprise Ecosystems
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              borderTop: '1px solid #D6DDD2',
              borderBottom: '1px solid #D6DDD2',
            }}
          >
            {[
              { name: 'CONNECTLN PORTAL', target: '/?partner=connectln' },
              { name: 'NOCTIS MEDIA LABS', target: '/' },
              { name: 'SPHERA PORTAL', target: '/?partner=sphera' },
              { name: 'BAZAAR MARKET', target: '/?view=market' },
              { name: 'GLOBAL PODCAST GUILD', target: '/podcasts' },
              { name: 'VIBELOOP NETWORK', target: '/?view=friends' },
            ].map((partner) => (
              <Link
                key={partner.name}
                data-vl-trusted-partner={partner.name}
                href={`/auth?tab=login&next=${encodeURIComponent(partner.target)}`}
                style={{
                  padding: '22px 16px',
                  textAlign: 'center',
                  fontWeight: 900,
                  fontSize: 13.5,
                  letterSpacing: 0.8,
                  color: '#0B2B1E',
                  borderRight: '1px solid #E2E7DE',
                  textDecoration: 'none',
                  display: 'block',
                  cursor: 'pointer',
                }}
              >
                {partner.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section style={{ background: '#041F14', color: '#F4F5F0', padding: '56px 24px' }}>
        <div
          style={{
            maxWidth: 1260,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: 40,
            alignItems: 'center',
          }}
        >
          {/* Floating Clickable Power App Icons Card (All 12 VibeLoop Power Apps) */}
          <div
            style={{
              padding: 24,
              borderRadius: 22,
              background: 'linear-gradient(135deg, #E2E8F0 0%, #CBD5E1 100%)',
              color: '#0F172A',
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 12,
              boxShadow: '0 24px 50px rgba(0,0,0,0.45)',
            }}
          >
            {[
              { code: 'V', name: 'For You 860×496', sub: '4K Stage & Rings', color: '#4F46E5', href: gateModuleUrl('/') },
              { code: 'B', name: 'VL Business', sub: 'SPHERA-BAZAAR', color: '#0D9488', href: '/business' },
              { code: 'M', name: 'VL Market', sub: '55 Companies', color: '#059669', href: gateModuleUrl('/?view=market') },
              { code: 'S', name: 'VL Series', sub: 'Cinema Theater', color: '#7C3AED', href: gateModuleUrl('/?view=series') },
              { code: 'L', name: 'LIVE 60FPS', sub: '4-Hr Widescreen', color: '#DC2626', href: gateModuleUrl('/live') },
              { code: 'P', name: 'Podcasts', sub: 'Video & Audio', color: '#0F766E', href: gateModuleUrl('/podcasts') },
              { code: 'A', name: 'Creator Studio', sub: '100-Pt VLR & FX', color: '#6366F1', href: gateModuleUrl('/studio') },
              { code: 'E', name: 'Explore Hub', sub: 'Discovery Grid', color: '#2563EB', href: gateModuleUrl('/discover') },
              { code: 'N', name: 'Creator Network', sub: 'Friends 3×3', color: '#0EA5E9', href: gateModuleUrl('/?view=friends') },
              { code: 'I', name: 'Email Invites', sub: 'Guest Passes', color: '#D97706', href: gateModuleUrl('/invites') },
              { code: 'K', name: '7-Step Onboarding', sub: 'KYC/ID & CSV', color: '#10B981', href: '/business' },
              { code: 'C', name: 'ConnectLn', sub: '[V][C] Bridge', color: '#0284C7', href: 'https://www.connectln.app' },
            ].map((ic) => (
              <Link
                key={ic.code}
                href={ic.href}
                style={{
                  padding: '13px 8px',
                  borderRadius: 14,
                  background: '#FFFFFF',
                  boxShadow: '0 8px 20px rgba(15,23,42,0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 4,
                  textDecoration: 'none',
                }}
              >
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: ic.color,
                    color: '#FFFFFF',
                    fontWeight: 900,
                    fontSize: 17,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {ic.code}
                </span>
                <span style={{ fontSize: 11.5, fontWeight: 900, color: '#0F172A', lineHeight: 1.15 }}>{ic.name}</span>
                <span style={{ fontSize: 9.5, fontWeight: 700, color: '#475569' }}>{ic.sub}</span>
              </Link>
            ))}
          </div>

          <div>
            <div style={{ fontSize: 11.5, fontWeight: 900, color: '#34D399', letterSpacing: 0.6, marginBottom: 6 }}>
              ONE UNIFIED VIBELOOP ACCOUNT · SOCIAL · CREATOR · SHOP · BUSINESS
            </div>
            <h2 style={{ margin: 0, fontSize: 34, fontWeight: 900, letterSpacing: -0.5 }}>
              What Exactly is the VibeLoop Suite &amp; Power Apps Ecosystem?
            </h2>
            <p style={{ margin: '16px 0 0', fontSize: 15, lineHeight: 1.65, color: '#D1FAE5' }}>
              VibeLoop is your creator and organization’s all-in-one toolkit for producing, broadcasting, and monetizing media and commerce: securely, efficiently, and from anywhere. It brings together <strong>12 integrated VibeLoop Power Apps</strong> including the <strong>860×496 Ultra-Wide For You Stage</strong> (with real Creator Portrait Rings), <strong>VL Business (SPHERA-BAZAAR)</strong> with <strong>7-Step Seller Onboarding</strong>, <strong>VL Market (55 Bazaar Companies)</strong>, <strong>VL Series Cinema Theater</strong>, <strong>Podcast Studio</strong>, and <strong>Live TV Broadcast Rooms</strong> with built-in VLCERT provenance and Noctis AI.
            </p>
            <p style={{ margin: '14px 0 0', fontSize: 15, lineHeight: 1.65, color: '#A7F3D0' }}>
              Instead of juggling disconnected video editors, seller portals, KYC tools, and social schedulers, VibeLoop gives your team a single unified workspace where creation, live commentary, 96/100 Store Trust commerce, VL Express (VLEF) fulfillment, and ConnectLn syndication all work in harmony.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2B: VIBELOOP POWER APPS & BUSINESS ECOSYSTEM HUB (SOCIAL · CREATOR · SHOP · BUSINESS) */}
      <section id="vl-power-apps" style={{ background: '#F4F5F0', color: '#072217', padding: '56px 24px', borderBottom: '1px solid #D6DDD2' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 28 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 900, color: '#059669', letterSpacing: 0.6 }}>
                ⚡ VIBELOOP POWER APPS · UNIFIED SOCIAL + CREATOR + SHOP + BUSINESS
              </div>
              <h2 style={{ margin: '4px 0 0', fontSize: 34, fontWeight: 900, color: '#041E13' }}>
                Launch Any VibeLoop Power App or VL Business Module
              </h2>
              <p style={{ margin: '6px 0 0', fontSize: 14.5, color: '#274437', maxWidth: 780 }}>
                Every update across the 860×496 Ultra-Wide Video Stage, VL Series Cinema Theater, and VL Business (SPHERA-BAZAAR) is connected directly inside the VibeLoop Suite.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link
                href="/business"
                style={{
                  padding: '11px 18px',
                  borderRadius: 10,
                  background: '#0D9488',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 900,
                  textDecoration: 'none',
                  boxShadow: '0 8px 20px rgba(13, 148, 136, 0.25)',
                }}
              >
                🏪 Open VL Business (SPHERA-BAZAAR) →
              </Link>
              <Link
                href={gateModuleUrl('/?view=series')}
                style={{
                  padding: '11px 18px',
                  borderRadius: 10,
                  background: '#063724',
                  color: '#34D399',
                  fontSize: 13,
                  fontWeight: 900,
                  textDecoration: 'none',
                }}
              >
                🎞️ Open VL Series Theater →
              </Link>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: 18,
            }}
          >
            {[
              {
                badge: '860×496 ULTRA-WIDE STAGE',
                title: '▶ For You 860×496 Stage & Creator Rings',
                desc: 'All feed broadcasts play in the 860px × 496px Ultra-Wide Studio Stage with real Creator Portrait Rings, @username labels, clip counter badges, horizontal Studio Dock, VL4K, and VLCHAP smart chapters.',
                tags: ['860×496 Stage', 'Portrait Rings', 'VL4K & VLAURA', 'Live Video FX'],
                cta: 'Open 860×496 Stage →',
                href: gateModuleUrl('/'),
                accent: '#4F46E5',
              },
              {
                badge: 'VL SERIES ORIGINALS',
                title: '🎞️ VL Series Cinema Theater & Episode Studio',
                desc: 'Watch all 8 VibeLoop Original masterclasses in the live widescreen Cinema Theater player with multi-episode playlists, real HD video previews on every card, and "+ Publish New Episode".',
                tags: ['Cinema Theater', '8 Original Series', 'Episode Playlist', '+ Publish Episode'],
                cta: 'Open VL Series Theater →',
                href: gateModuleUrl('/?view=series'),
                accent: '#7C3AED',
              },
              {
                badge: '7-STEP SELLER ONBOARDING',
                title: '🚀 7-Step Onboarding, ID KYC & URL/CSV Import',
                desc: 'Fast-track <5 min onboarding for SPHERA-BAZAAR LLC: upload Government ID (Front & Back), IRS EIN CP-575 Letter, Proof of Address, and import products via 1-Click URL Paste or CSV/Excel Bulk Upload.',
                tags: ['Gov ID & EIN Upload', '1-Click URL Import', 'CSV Bulk Catalog', 'Master Catalog'],
                cta: 'Launch 7-Step Onboarding →',
                href: '/business',
                accent: '#059669',
              },
              {
                badge: 'SPHERA-BAZAAR COMMERCE',
                title: '🏪 VL Business · Orders, Catalog & VLEF Express',
                desc: 'Manage Overview, Orders, Catalog (New Product, Reviews & Ratings, Trending Demand, Sales Booster, Search & SEO), Warehouses (3 OAK RUN RD, Laurel MD 20724), and VL Express (VLEF).',
                tags: ['Overview & Orders', 'Trending Demand', 'Sales Booster', 'VL Express (VLEF)'],
                cta: 'Open VL Business Center →',
                href: '/business',
                accent: '#0D9488',
              },
              {
                badge: 'AFFILIATES, AI VIDEO & DEALS',
                title: '🤝 Creator Affiliates, AI Video Maker & Price Guard',
                desc: 'Run Open & Target Creator Affiliate campaigns, generate shoppable product clips in AI Video Maker, host Live Shopping rooms, and protect profit margins with Deals & Coupons Price Guard.',
                tags: ['Creator Affiliates', 'AI Video Maker', 'Live Shopping', 'Price Guard'],
                cta: 'Manage Growth & Deals →',
                href: '/business',
                accent: '#D97706',
              },
              {
                badge: '96/100 STORE TRUST & REPORTS',
                title: '🛡️ Store Trust (96/100), Noctis Reports & Payouts',
                desc: 'Transparent 96/100 Store Trust Score (vs opaque violation points), Noctis Reports analytics, Payouts & Tax (W-9/1099-K), Supplier Network, Integrations, and Admin KYC & Lifecycle.',
                tags: ['96/100 Store Trust', 'Noctis Reports', 'Payouts & W-9 Tax', 'Admin KYC'],
                cta: 'Inspect Trust & Reports →',
                href: '/business',
                accent: '#0284C7',
              },
            ].map((app) => (
              <div
                key={app.title}
                style={{
                  padding: 22,
                  borderRadius: 18,
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  boxShadow: '0 12px 28px rgba(4, 31, 20, 0.07)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                <div>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '3px 9px',
                      borderRadius: 999,
                      background: `${app.accent}18`,
                      color: app.accent,
                      fontSize: 10.5,
                      fontWeight: 900,
                      letterSpacing: 0.4,
                      marginBottom: 8,
                    }}
                  >
                    {app.badge}
                  </span>
                  <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 900, color: '#041E13' }}>
                    {app.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: '#334155' }}>
                    {app.desc}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                    {app.tags.map((t) => (
                      <span
                        key={t}
                        style={{
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: '#F1F5F9',
                          border: '1px solid #E2E8F0',
                          color: '#0F172A',
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <Link
                  href={app.href}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: '#063724',
                    color: '#34D399',
                    fontSize: 12.5,
                    fontWeight: 900,
                    textDecoration: 'none',
                  }}
                >
                  <span>{app.cta}</span>
                  <span>↗</span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: VIBELOOP BENEFITS (3-COLUMN CAPABILITY COMPARISON) */}
      <section id="vl-benefits" style={{ background: '#EAEDE6', color: '#072217', padding: '56px 24px' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: 760, margin: '0 auto 36px' }}>
            <h2 style={{ margin: 0, fontSize: 36, fontWeight: 900 }}>VibeLoop Platform Benefits</h2>
            <p style={{ margin: '10px 0 0', fontSize: 15, color: '#274437' }}>
              Every broadcast module in VibeLoop is engineered to maximize audience retention, creator revenue, and cross-platform reach.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: 20,
              alignItems: 'stretch',
            }}
          >
            {/* Column 1: Benefit */}
            <div style={{ padding: 24, borderRadius: 16, background: '#F4F5F0', border: '1px solid #CFD8CC' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: 20, fontWeight: 900, borderBottom: '2px solid #063724', paddingBottom: 10 }}>
                Benefit
              </h3>
              {[
                'Create & Broadcast Anywhere',
                'Collaborate in Real Time',
                'Protect Intellectual Property',
                'Unify Creator Commerce',
                'Operationalize Noctis AI',
                'Syndicate Across Every Network',
              ].map((b) => (
                <div
                  key={b}
                  style={{
                    padding: '13px 0',
                    borderBottom: '1px solid #E2E7DE',
                    fontSize: 13.5,
                    fontWeight: 800,
                    color: '#072217',
                  }}
                >
                  {b}
                </div>
              ))}
            </div>

            {/* Column 2: VibeLoop Capability */}
            <div style={{ padding: 24, borderRadius: 16, background: '#F4F5F0', border: '1px solid #CFD8CC' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: 18, fontWeight: 900, textAlign: 'center', paddingBottom: 10, borderBottom: '1px solid #CFD8CC' }}>
                VibeLoop Capability
              </h3>
              {[
                '860×496 Ultra-Wide Stage, VL Series Cinema Theater, 4-Hr Live TV & Podcasts',
                'Split-Screen 50/50 Duets, Live Shopping Rooms & Pause-to-Comment',
                'VLCERT SHA-256 Provenance, 96/100 Store Trust & [V][C] Watermark',
                'VL Business (SPHERA-BAZAAR), 7-Step Onboarding, URL/CSV Import & VLEF',
                'VLSMART Deep-Dive Q&A, AI Video Maker, Noctis Reports & VLDUB 7-Lang',
                '1-Click Native MP4 Export to ConnectLn, LinkedIn, WhatsApp, IG & FB',
              ].map((c) => (
                <div
                  key={c}
                  style={{
                    padding: '13px 0',
                    borderBottom: '1px solid #E2E7DE',
                    fontSize: 13,
                    fontWeight: 600,
                    textAlign: 'center',
                    color: '#1E3A2F',
                  }}
                >
                  {c}
                </div>
              ))}
            </div>

            {/* Column 3: Solution with VibeLoop Studio */}
            <div style={{ padding: 24, borderRadius: 16, background: '#ECFDF5', border: '2px solid #059669' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: 18, fontWeight: 900, textAlign: 'center', color: '#065F46', paddingBottom: 10, borderBottom: '1px solid #A7F3D0' }}>
                Solution with VibeLoop Studio &amp; Business
              </h3>
              {[
                'Real Creator Portrait Rings, @username badges & zero-crop 860×496 stage',
                '30 FPS live canvas compositor with newsroom chyrons & Creator Affiliates',
                'Automated Gov ID & IRS EIN CP-575 KYC/KYB + tamper-evident attribution',
                'Price Guard coupon protection, 55 Bazaar companies & 90% net creator share',
                'Automated chapter indexing (VLCHAP), <60s AI product drafts & VLPOLL',
                'Dual-cluster MongoDB Atlas + Neon Postgres 99.99% uptime guarantee',
              ].map((s) => (
                <div
                  key={s}
                  style={{
                    padding: '13px 0',
                    borderBottom: '1px solid #A7F3D0',
                    fontSize: 13,
                    fontWeight: 700,
                    textAlign: 'center',
                    color: '#064E3B',
                  }}
                >
                  {s}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: 4-CARD NOCTIS AI & COLLABORATION BENTO GRID */}
      <section style={{ background: '#041F14', color: '#F4F5F0', padding: '56px 24px' }}>
        <div
          className="vl-suite-bento-grid"
          style={{
            maxWidth: 1260,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 440px), 1fr))',
            gap: 22,
          }}
        >
          {[
            {
              title: 'Ability to Create Smarter, Not Harder',
              body: 'Noctis AI integrates directly into the modules you use most: For You Stage, Podcast Studio, Live TV Room, and Creator Studio—automating live captions (VLC), 3-point takeaway checklists, and 7-language dubbing in seconds.',
              result: 'Result: Hours of post-production saved each week and higher completion rates across every clip.',
              badge: '✨ NOCTIS AI · VLSMART & VLC',
              visualIcon: '✨',
              visualStat: '7-Lang AI',
              visualSub: 'Auto VLC + Dub',
              ctaLabel: 'Open For You Stage & Ask Noctis AI →',
              href: '/',
            },
            {
              title: 'Accelerate Audience Decision-Making',
              body: 'Harness your channel’s real-time telemetry within the 100-Point VLR Resonance Graph to surface top-performing topics, interactive VLPOLL votes, and chapter-level retention drops.',
              result: 'Result: Content strategy decisions are faster, data-driven, and aligned with audience demand.',
              badge: '📊 100-POINT VLR RESONANCE GRAPH',
              visualIcon: '📊',
              visualStat: '100-Pt VLR',
              visualSub: 'Live Retention',
              ctaLabel: 'View 100-Point VLR Breakdown in Studio →',
              href: '/studio',
            },
            {
              title: 'Enhance Split-Screen Collaboration',
              body: 'In Duet Studio and Live TV Broadcasts, hosts can pause a featured clip as many times as needed to deliver live commentary, display newsroom chyrons, and resume seamlessly to the final frame.',
              result: 'Result: Creators co-produce compelling interviews and reactions even when recording asynchronously.',
              badge: '🎭 SPLIT-SCREEN DUET & TV CHYRONS',
              visualIcon: '🎭',
              visualStat: '4K Live TV',
              visualSub: 'Split-Screen Duet',
              ctaLabel: 'Launch Live TV & Duet Studio →',
              href: '/live',
            },
            {
              title: 'Protect What Matters with VLCERT',
              body: 'Every broadcast inherits VibeLoop’s enterprise-grade VLCERT cryptographic provenance, ConnectLn co-watermarking, and role-based privacy controls.',
              result: 'Result: Media you can trust—verifiable, compliant, and ready for global syndication.',
              badge: '🛡️ VLCERT PROVENANCE & SECURITY',
              visualIcon: '🛡️',
              visualStat: 'SHA-256',
              visualSub: 'Verified Original',
              ctaLabel: 'Manage Privacy & Provenance in Profile →',
              href: '/profile',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="vl-suite-bento-card"
              style={{
                borderRadius: 18,
                overflow: 'hidden',
                background: '#DCE3D8',
                color: '#072217',
                border: '1px solid rgba(52, 211, 153, 0.3)',
                display: 'grid',
                gridTemplateColumns: '140px 1fr',
              }}
            >
              <div
                className="vl-suite-bento-rail"
                style={{
                  background: 'linear-gradient(160deg, #063724 0%, #02140C 100%)',
                  color: '#34D399',
                  padding: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <span style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: 0.4 }}>{card.badge}</span>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: 4,
                    padding: '10px 0',
                  }}
                >
                  <span
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: 'rgba(52, 211, 153, 0.14)',
                      border: '1px solid rgba(52, 211, 153, 0.38)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                    }}
                  >
                    {card.visualIcon}
                  </span>
                  <div style={{ fontSize: 15, fontWeight: 900, color: '#ECFDF5', marginTop: 4 }}>
                    {card.visualStat}
                  </div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#6EE7B7' }}>
                    {card.visualSub}
                  </div>
                </div>
                <span style={{ fontSize: 26, fontWeight: 900, opacity: 0.9 }}>VL</span>
              </div>
              <div style={{ padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <h3 style={{ margin: '0 0 10px', fontSize: 21, fontWeight: 900, color: '#041E13' }}>{card.title}</h3>
                  <p style={{ margin: '0 0 12px', fontSize: 13.5, lineHeight: 1.55, color: '#1E3A2F' }}>{card.body}</p>
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: '#065F46', marginBottom: 14 }}>{card.result}</div>
                </div>
                <div>
                  <Link
                    href={gateModuleUrl(card.href)}
                    style={{
                      display: 'inline-block',
                      padding: '8px 14px',
                      borderRadius: 8,
                      background: '#063724',
                      color: '#34D399',
                      fontSize: 12,
                      fontWeight: 800,
                      textDecoration: 'none',
                    }}
                  >
                    {card.ctaLabel}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5: CHANNEL & STUDIO OPTIMIZATION ASSESSMENT (LIVE TELEMETRY + DOWNLOADABLE REPORT) */}
      <section id="vl-assessment" style={{ background: '#DCE2D7', color: '#072217', padding: '56px 24px' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <h2 style={{ margin: 0, fontSize: 36, fontWeight: 900 }}>
              VibeLoop Channel &amp; Studio Assessment
            </h2>
            <p style={{ margin: '8px 0 0', fontSize: 15, color: '#244235' }}>
              Gain Complete Visibility into Your Live Broadcast Retention, Audio Mastering &amp; Monetization Posture.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: 32,
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                {
                  title: '✓ Retention & Watch-Time Allocation',
                  desc: `Live telemetry across ${totalPublished} published broadcasts (${totalViews.toLocaleString()} views) tracks completion percentages, chapter drop-off points, and VLLOCK smart resume.`,
                },
                {
                  title: '✓ Standard Reach vs. Syndicated Reach',
                  desc: 'Side-by-side comparison showing how co-branded [V][C] exports multiply views across ConnectLn, LinkedIn, WhatsApp, and Instagram.',
                },
                {
                  title: '✓ Monthly Creator Revenue & Coin Impact',
                  desc: 'Distills Spark, Boost, and Super Patron tips plus VL Market orders into a transparent 90% creator net payout summary.',
                },
                {
                  title: '✓ Audio & Visual Readiness Score',
                  desc: 'Validates every clip for 1080p/4K clarity (VL4K), royalty-free backing tracks (VLS), and synchronized multi-language subtitles (VLDUB).',
                },
              ].map((item) => (
                <div key={item.title}>
                  <div style={{ fontSize: 15, fontWeight: 900, color: '#041E13' }}>{item.title}</div>
                  <div style={{ fontSize: 13.5, color: '#244235', marginTop: 4, lineHeight: 1.5 }}>{item.desc}</div>
                </div>
              ))}
            </div>

            {/* Interactive Live Usage & Resonance Report Card */}
            <div
              data-vl-health-report="true"
              style={{
                padding: 24,
                borderRadius: 18,
                background: '#FFFFFF',
                color: '#0F172A',
                border: '1px solid #CBD5E1',
                boxShadow: '0 20px 45px rgba(4, 31, 20, 0.14)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #063724', paddingBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#059669' }}>
                    VIBELOOP LIVE TELEMETRY · @{suiteTelemetry?.channel?.username || 'studio_nora'}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 900 }}>VibeLoop Channel Health Report</div>
                </div>
                <span style={{ padding: '4px 10px', borderRadius: 999, background: '#DCFCE7', color: '#065F46', fontSize: 11.5, fontWeight: 900 }}>
                  Score: {healthScore} / 100
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 14 }}>
                {[
                  { label: 'Avg Completion', val: `${avgComp}%`, tag: `${totalPublished} Active Clips` },
                  { label: 'Syndication Reach', val: '3.4x', tag: 'ConnectLn + Social' },
                  { label: 'Creator Net Share', val: '90.0%', tag: 'Instant Coin Wallet' },
                ].map((stat) => (
                  <div key={stat.label} style={{ padding: 10, borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0', textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700 }}>{stat.label}</div>
                    <div style={{ fontSize: 18, fontWeight: 900, color: '#063724', marginTop: 2 }}>{stat.val}</div>
                    <div style={{ fontSize: 10, color: '#059669', fontWeight: 800 }}>{stat.tag}</div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {moduleRows.map((row: any, idx: number) => {
                  const colors = ['#059669', '#0284C7', '#7C3AED', '#0D9488'];
                  const col = colors[idx % colors.length];
                  return (
                    <div key={row.module}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, marginBottom: 3 }}>
                        <span>{row.module}</span>
                        <span style={{ color: col }}>{row.pct}% Optimized</span>
                      </div>
                      <div style={{ height: 8, borderRadius: 999, background: '#E2E8F0', overflow: 'hidden' }}>
                        <div style={{ width: `${row.pct}%`, height: '100%', background: col }} />
                      </div>
                      {row.status && (
                        <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }}>{row.status}</div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleRunLiveAudit}
                  disabled={runningAudit}
                  style={{
                    flex: 1,
                    padding: '9px 14px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#063724',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {runningAudit ? 'Auditing Live Channel…' : '🔄 Run Live Channel Audit'}
                </button>
                <a
                  href="/api/v1/suite?download=1"
                  style={{
                    padding: '9px 14px',
                    borderRadius: 8,
                    border: '1px solid #063724',
                    background: '#F4F5F0',
                    color: '#063724',
                    fontSize: 12,
                    fontWeight: 800,
                    textDecoration: 'none',
                  }}
                >
                  ↓ Download Audit Report (.json)
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: WHAT KIND OF VIBELOOP CREATOR ARE YOU? (INTERACTIVE QUIZ) */}
      <section style={{ background: '#F4F5F0', color: '#072217', padding: '56px 24px' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 36, fontWeight: 900 }}>
            What Kind Of VibeLoop Creator Are You?
          </h2>
          <p style={{ margin: '8px 0 28px', fontSize: 15, color: '#274437' }}>
            Click your creator archetype below to reveal your tailored VibeLoop workflow and activate your recommended studio tier.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))',
              gap: 18,
            }}
          >
            {CREATOR_PERSONAS.map((p) => {
              const active = selectedPersona === p.id;
              const loginOrTargetUrl = suiteTelemetry?.authenticated
                ? p.targetPath
                : `/auth?tab=login&next=${encodeURIComponent(p.targetPath)}`;
              return (
                <div
                  key={p.id}
                  data-vl-persona-card={p.id}
                  onClick={() => setSelectedPersona(p.id)}
                  style={{
                    padding: 22,
                    borderRadius: 18,
                    border: active ? `3px solid ${p.accent}` : '1px solid #CBD5E1',
                    background: active ? '#FFFFFF' : '#EAEDE6',
                    color: '#072217',
                    cursor: 'pointer',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    boxShadow: active ? '0 16px 36px rgba(0,0,0,0.12)' : 'none',
                    transition: 'all 0.16s ease',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 84,
                        height: 84,
                        borderRadius: 20,
                        background: p.bg,
                        border: `2px solid ${p.accent}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 40,
                      }}
                    >
                      {p.icon}
                    </div>
                    <div style={{ fontSize: 17.5, fontWeight: 900, color: p.accent }}>{p.name}</div>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 900,
                        color: '#063724',
                        background: 'rgba(6, 55, 36, 0.08)',
                        padding: '4px 10px',
                        borderRadius: 999,
                      }}
                    >
                      {p.badge}
                    </div>
                    <p style={{ margin: 0, fontSize: 12.5, color: '#334155', lineHeight: 1.5 }}>{p.desc}</p>
                    <div
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: '#0F172A',
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: 10,
                        padding: '8px 10px',
                        width: '100%',
                        boxSizing: 'border-box',
                      }}
                    >
                      <div style={{ fontSize: 10, fontWeight: 900, color: '#059669', textTransform: 'uppercase', marginBottom: 2 }}>
                        Best For
                      </div>
                      {p.audienceFit}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPersona(p.id);
                        const detailEl = document.getElementById('vl-persona-blueprint');
                        if (detailEl) detailEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      }}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: 9,
                        border: `1px solid ${p.accent}`,
                        background: active ? p.bg : '#FFFFFF',
                        color: '#072217',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {active ? '✓ Viewing Full Blueprint Below' : '📖 View Full Workflow & Info'}
                    </button>
                    <Link
                      href={loginOrTargetUrl}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        display: 'block',
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '9px 12px',
                        borderRadius: 9,
                        background: '#063724',
                        color: '#34D399',
                        fontSize: 12,
                        fontWeight: 900,
                        textDecoration: 'none',
                      }}
                    >
                      {p.ctaLabel}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {(() => {
            const activeP = CREATOR_PERSONAS.find((x) => x.id === selectedPersona) || CREATOR_PERSONAS[0];
            const portalUrl = suiteTelemetry?.authenticated
              ? activeP.targetPath
              : `/auth?tab=login&next=${encodeURIComponent(activeP.targetPath)}`;
            return (
              <div
                id="vl-persona-blueprint"
                data-vl-persona-blueprint={activeP.id}
                style={{
                  marginTop: 26,
                  padding: '28px 30px',
                  borderRadius: 20,
                  background: '#041F14',
                  color: '#FFFFFF',
                  border: `2px solid ${activeP.accent}`,
                  boxShadow: '0 20px 48px rgba(4, 31, 20, 0.25)',
                  textAlign: 'left',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: 16,
                    paddingBottom: 18,
                    borderBottom: '1px solid rgba(52, 211, 153, 0.22)',
                  }}
                >
                  <div style={{ maxWidth: 740 }}>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '4px 12px',
                        borderRadius: 999,
                        background: 'rgba(16, 185, 129, 0.18)',
                        color: '#34D399',
                        fontSize: 11.5,
                        fontWeight: 900,
                        marginBottom: 8,
                      }}
                    >
                      <span>{activeP.icon} CREATOR ARCHETYPE BLUEPRINT</span>
                      <span>·</span>
                      <span>{activeP.badge}</span>
                    </div>
                    <h3 style={{ margin: '0 0 8px', fontSize: 24, fontWeight: 900, color: '#FFFFFF' }}>
                      {activeP.name}: {activeP.headline}
                    </h3>
                    <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#D1FAE5' }}>
                      {activeP.detailedInfo}
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 240 }}>
                    <Link
                      href={portalUrl}
                      style={{
                        padding: '12px 18px',
                        borderRadius: 10,
                        background: '#10B981',
                        color: '#04130C',
                        fontSize: 13.5,
                        fontWeight: 900,
                        textDecoration: 'none',
                        textAlign: 'center',
                        boxShadow: '0 8px 22px rgba(16, 185, 129, 0.3)',
                      }}
                    >
                      🔑 {activeP.ctaLabel}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleActivatePlan(activeP.recommendedPlan)}
                      style={{
                        padding: '10px 16px',
                        borderRadius: 10,
                        border: '1px solid #34D399',
                        background: activePlan === activeP.recommendedPlan ? 'rgba(16, 185, 129, 0.25)' : '#07291B',
                        color: '#A7F3D0',
                        fontSize: 12.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {activePlan === activeP.recommendedPlan
                        ? `✓ ${activeP.recommendedPlan} Active`
                        : `Activate ${activeP.recommendedPlan} →`}
                    </button>
                  </div>
                </div>

                {/* 3-Step Workflow + Included Clickable Modules */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                    gap: 20,
                    marginTop: 20,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 900, color: '#34D399', letterSpacing: 0.5, marginBottom: 10 }}>
                      HOW THIS WORKFLOW OPERATES IN VIBELOOP
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {activeP.workflowSteps.map((stepText) => (
                        <div
                          key={stepText}
                          style={{
                            padding: '12px 14px',
                            borderRadius: 12,
                            background: '#07291B',
                            border: '1px solid rgba(52, 211, 153, 0.2)',
                            fontSize: 13,
                            lineHeight: 1.5,
                            color: '#ECFDF5',
                          }}
                        >
                          {stepText}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 900, color: '#34D399', letterSpacing: 0.5, marginBottom: 10 }}>
                        CLICK ANY INCLUDED MODULE TO OPEN IN PORTAL
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {activeP.modules.map((mod) => {
                          const modHref = suiteTelemetry?.authenticated
                            ? mod.path
                            : `/auth?tab=login&next=${encodeURIComponent(mod.path)}`;
                          return (
                            <Link
                              key={mod.label}
                              href={modHref}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '11px 14px',
                                borderRadius: 10,
                                background: '#063724',
                                border: '1px solid rgba(52, 211, 153, 0.35)',
                                color: '#FFFFFF',
                                fontSize: 13,
                                fontWeight: 800,
                                textDecoration: 'none',
                              }}
                            >
                              <span>{mod.label}</span>
                              <span style={{ color: '#34D399', fontSize: 12 }}>Open in Portal →</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: 12,
                        background: 'rgba(16, 185, 129, 0.12)',
                        border: '1px solid rgba(52, 211, 153, 0.3)',
                        fontSize: 12.5,
                        color: '#D1FAE5',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                      }}
                    >
                      <div>
                        <strong style={{ color: '#34D399' }}>Monetization &amp; Revenue:</strong> {activeP.monetization}
                      </div>
                      <a
                        href="#vl-consult"
                        style={{
                          color: '#34D399',
                          fontWeight: 900,
                          textDecoration: 'underline',
                          fontSize: 12,
                        }}
                      >
                        Book Studio Audit for {activeP.name} ↓
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* SECTION 7: 4-STEP EXCELLENCE METHODOLOGY */}
      <section id="vl-playbook" style={{ background: '#041F14', color: '#F4F5F0', padding: '56px 24px' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto' }}>
          <div style={{ marginBottom: 28 }}>
            <div style={{ fontSize: 12, fontWeight: 900, color: '#34D399', letterSpacing: 0.5 }}>
              VIBELOOP EXCELLENCE FRAMEWORK
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: 34, fontWeight: 900 }}>
              A Strategic Path to VibeLoop Broadcast Excellence
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 18,
            }}
          >
            {[
              {
                icon: '🧭',
                title: '1. Assess & Configure',
                body: 'We review your channel goals, onboarding topics, and broadcast formats (60s Shorts, 30m Segments, or 4-Hour Live TV) so your Creator Studio workspace is tailored from day one.',
                href: '/studio',
                cta: 'Configure Studio →',
              },
              {
                icon: '✨',
                title: '2. Adopt & Amplify',
                body: 'Equip your broadcasts with VLC synchronized captions, VLS royalty-free tracks (preventing 1m+ copyright mutes), and interactive Takeaway checklists.',
                href: '/?create=1',
                cta: 'Create Broadcast →',
              },
              {
                icon: '📈',
                title: '3. Optimize & Scale',
                body: 'Use the 100-Point VLR Resonance breakdown in Creator Studio to boost watch completion, pin your top 3 clips (VLPIN), and launch episodic VL Series.',
                href: '/?view=series',
                cta: 'Explore VL Series →',
              },
              {
                icon: '🌐',
                title: '4. Syndicate & Monetize',
                body: 'Publish co-watermarked [V][C] MP4 videos directly to ConnectLn, LinkedIn, WhatsApp, Facebook, and Instagram while earning 90% net Coin & Market revenue.',
                href: '/podcasts',
                cta: 'Open Podcast Syndication →',
              },
            ].map((step) => (
              <div
                key={step.title}
                style={{
                  padding: 24,
                  borderRadius: 18,
                  background: '#EAEDE6',
                  color: '#072217',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <span
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      background: '#063724',
                      color: '#34D399',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                      marginBottom: 10,
                    }}
                  >
                    {step.icon}
                  </span>
                  <h3 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 900 }}>{step.title}</h3>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: '#244235' }}>{step.body}</p>
                </div>
                <Link
                  href={gateModuleUrl(step.href)}
                  style={{
                    fontSize: 12.5,
                    fontWeight: 900,
                    color: '#065F46',
                    textDecoration: 'none',
                  }}
                >
                  {step.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: VIBELOOP PLAN COMPARISON MATRIX (WITH LIVE 1-CLICK PLAN ACTIVATION) */}
      <section id="vl-matrix" style={{ background: '#EAEDE6', color: '#072217', padding: '56px 24px' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: 820, margin: '0 auto 32px' }}>
            <h2 style={{ margin: 0, fontSize: 34, fontWeight: 900 }}>
              VibeLoop Studio &amp; Broadcast Plan Matrix
            </h2>
            <p style={{ margin: '8px 0 0', fontSize: 14.5, color: '#274437' }}>
              Click <strong>Activate Plan</strong> on any tier below to configure your VibeLoop workspace capacity, broadcast duration, and syndication tools.
            </p>
          </div>

          <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', maxWidth: '100%' }}>
            <table
              className="vl-suite-matrix-table"
              style={{
                width: '100%',
                borderCollapse: 'separate',
                borderSpacing: '8px 0',
                minWidth: 760,
              }}
            >
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '14px 12px', fontSize: 13, color: '#063724' }}>Plan Tier</th>
                  <th style={matrixHeaderStyle}>Cloud Vault</th>
                  <th style={matrixHeaderStyle}>Max Broadcast</th>
                  <th style={matrixHeaderStyle}>Studio Apps</th>
                  <th style={matrixHeaderStyle}>AI, Audio &amp; Security</th>
                  <th style={matrixHeaderStyle}>Best For</th>
                  <th style={matrixHeaderStyle}>Workspace Status</th>
                </tr>
              </thead>
              <tbody>
                {PLAN_MATRIX.map((row) => {
                  const isCurrent = activePlan === row.plan;
                  return (
                    <tr key={row.plan}>
                      <td
                        style={{
                          padding: '14px 12px',
                          fontWeight: 900,
                          fontSize: 13.5,
                          color: '#041E13',
                          borderBottom: '1px solid #CFD8CC',
                        }}
                      >
                        {row.plan}
                      </td>
                      <td style={matrixCellStyle}>{row.storage}</td>
                      <td style={matrixCellStyle}>{row.maxDuration}</td>
                      <td style={matrixCellStyle}>{row.apps}</td>
                      <td style={matrixCellStyle}>{row.security}</td>
                      <td style={matrixCellStyle}>{row.bestFor}</td>
                      <td style={matrixCellStyle}>
                        <button
                          type="button"
                          disabled={activatingPlan === row.plan}
                          onClick={() => handleActivatePlan(row.plan)}
                          style={{
                            padding: '7px 13px',
                            borderRadius: 8,
                            border: isCurrent ? '1px solid #059669' : 'none',
                            background: isCurrent ? '#DCFCE7' : '#063724',
                            color: isCurrent ? '#065F46' : '#FFFFFF',
                            fontSize: 11.5,
                            fontWeight: 900,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {isCurrent
                            ? '✓ Active Plan'
                            : activatingPlan === row.plan
                            ? 'Activating…'
                            : 'Activate Plan'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 9: VIBELOOP FAQs + CONSULTATION CTA */}
      <section id="vl-faqs" style={{ background: '#FFFFFF', color: '#072217', padding: '56px 24px' }}>
        <div
          style={{
            maxWidth: 1260,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 40,
            alignItems: 'start',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 38, fontWeight: 900 }}>VibeLoop FAQs</h2>
            <p style={{ margin: '10px 0 20px', fontSize: 15, color: '#334155' }}>
              Answers to your VibeLoop studio, monetization, and ConnectLn syndication questions.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link
                href={gateModuleUrl('/')}
                style={{
                  padding: '10px 18px',
                  borderRadius: 8,
                  background: '#063724',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                ▶ Enter Feed Stage
              </Link>
              <Link
                href={gateModuleUrl('/studio')}
                style={{
                  padding: '10px 18px',
                  borderRadius: 8,
                  border: '1px solid #063724',
                  color: '#063724',
                  fontSize: 13,
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                Open Creator Studio
              </Link>
            </div>
          </div>

          <div style={{ borderTop: '2px solid #059669' }}>
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.q} style={{ borderBottom: '1px solid #E2E8F0', padding: '16px 0' }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span style={{ fontSize: 16, fontWeight: 800, color: '#072217' }}>{faq.q}</span>
                    <span
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 15,
                        background: '#FF6B4A',
                        color: '#FFFFFF',
                        fontWeight: 900,
                        fontSize: 18,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <p style={{ margin: '12px 0 4px', fontSize: 14, lineHeight: 1.6, color: '#334155' }}>
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 10: READY TO MODERNIZE YOUR BROADCAST WORKSPACE CTA BANNER */}
      <section id="vl-consult" style={{ background: '#DCE2D7', padding: '48px 24px' }}>
        <div
          style={{
            maxWidth: 1140,
            margin: '0 auto',
            borderRadius: 20,
            background: '#041F14',
            color: '#FFFFFF',
            padding: '44px 36px',
            textAlign: 'center',
            boxShadow: '0 24px 60px rgba(4, 31, 20, 0.3)',
          }}
        >
          <h2 style={{ margin: 0, fontSize: 36, fontWeight: 900 }}>
            Ready to elevate your creator &amp; broadcast studio with VibeLoop?
          </h2>
          <p style={{ margin: '12px auto 24px', fontSize: 15, color: '#D1FAE5', maxWidth: 680 }}>
            Simplify multi-format production, protect your media with VLCERT provenance, and syndicate across ConnectLn anytime, anywhere.
          </p>

          {confirmedBooking ? (
            <div
              data-vl-calendar-confirmed="true"
              style={{
                maxWidth: 780,
                margin: '0 auto',
                padding: '26px 30px',
                borderRadius: 18,
                background: '#063724',
                border: '2px solid #34D399',
                color: '#FFFFFF',
                textAlign: 'left',
                boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <span
                  style={{
                    padding: '5px 12px',
                    borderRadius: 999,
                    background: '#10B981',
                    color: '#04130C',
                    fontSize: 11.5,
                    fontWeight: 900,
                  }}
                >
                  📅 CALENDAR CALL CONFIRMED · READY FOR CALL
                </span>
                <span style={{ fontSize: 12, color: '#A7F3D0', fontWeight: 700 }}>Ref: {confirmedBooking.id}</span>
              </div>

              <h3 style={{ margin: '12px 0 6px', fontSize: 24, fontWeight: 900, color: '#FFFFFF' }}>
                {confirmedBooking.scheduledDate} at {confirmedBooking.scheduledTime} (EST/EDT)
              </h3>
              <p style={{ margin: '0 0 14px', fontSize: 14, color: '#D1FAE5', lineHeight: 1.55 }}>
                Your consultation call with <strong>Kwesi Asiedu</strong> is scheduled! Calendar invitations and call details have been emailed to <strong>{confirmedBooking.email}</strong>, <strong>kasiedu@expediteconsults.com</strong>, and <strong>kasiedu@expedite-consults.com</strong>.
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: 10,
                  padding: '14px 16px',
                  borderRadius: 12,
                  background: '#041F14',
                  border: '1px solid rgba(52, 211, 153, 0.25)',
                  fontSize: 13,
                  marginBottom: 16,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: '#34D399', fontWeight: 800 }}>ATTENDEE</div>
                  <div style={{ fontWeight: 700 }}>{confirmedBooking.name} ({confirmedBooking.email})</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#34D399', fontWeight: 800 }}>PHONE / ORGANIZATION</div>
                  <div style={{ fontWeight: 700 }}>{confirmedBooking.org}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#34D399', fontWeight: 800 }}>CALL FORMAT</div>
                  <div style={{ fontWeight: 700 }}>{confirmedBooking.callType}</div>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <div style={{ fontSize: 11, color: '#34D399', fontWeight: 800 }}>
                    {confirmedBooking.callMode === 'audio' ? '🎙️ DIRECT AUDIO CALL LINK (IN CALENDAR INVITE)' : '📹 DIRECT VIDEO CALL LINK (IN CALENDAR INVITE)'}
                  </div>
                  <a
                    href={confirmedBooking.callRoomUrl || '/live'}
                    style={{ color: '#6EE7B7', fontWeight: 800, textDecoration: 'underline', wordBreak: 'break-all' }}
                  >
                    {confirmedBooking.callRoomUrl}
                  </a>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {confirmedBooking.callRoomUrl && (
                  <a
                    href={confirmedBooking.callRoomUrl}
                    style={{
                      padding: '11px 18px',
                      borderRadius: 10,
                      background: '#10B981',
                      color: '#04130C',
                      fontSize: 13,
                      fontWeight: 900,
                      textDecoration: 'none',
                    }}
                  >
                    {confirmedBooking.callMode === 'audio' ? '🎙️ Join Audio Consultation Call →' : '📹 Join Video Consultation Call →'}
                  </a>
                )}
                {confirmedBooking.googleCalendarUrl && (
                  <a
                    href={confirmedBooking.googleCalendarUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: '11px 18px',
                      borderRadius: 10,
                      background: '#041F14',
                      border: '1px solid #34D399',
                      color: '#34D399',
                      fontSize: 13,
                      fontWeight: 900,
                      textDecoration: 'none',
                    }}
                  >
                    📅 Add to Google Calendar ↗
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleDownloadIcs(confirmedBooking)}
                  style={{
                    padding: '11px 16px',
                    borderRadius: 10,
                    border: '1px solid #34D399',
                    background: '#07291B',
                    color: '#A7F3D0',
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  📥 Download .ics Calendar Invite
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmedBooking(null)}
                  style={{
                    padding: '11px 16px',
                    borderRadius: 10,
                    border: '1px solid rgba(255,255,255,0.2)',
                    background: 'transparent',
                    color: '#D1FAE5',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Reschedule Date / Time
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedBooking(null);
                    setConsultRecord(null);
                  }}
                  style={{
                    padding: '11px 16px',
                    borderRadius: 10,
                    border: '1px solid rgba(255,255,255,0.2)',
                    background: 'transparent',
                    color: '#D1FAE5',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  New Inquiry
                </button>
              </div>
            </div>
          ) : consultRecord ? (
            <form
              onSubmit={handleConfirmCalendarBooking}
              data-vl-consult-calendar="true"
              style={{
                maxWidth: 820,
                margin: '0 auto',
                padding: '26px 28px',
                borderRadius: 18,
                background: '#063724',
                border: '2px solid #34D399',
                color: '#FFFFFF',
                textAlign: 'left',
                boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: 'rgba(16, 185, 129, 0.25)',
                      border: '1px solid #34D399',
                      color: '#34D399',
                      fontSize: 11.5,
                      fontWeight: 900,
                    }}
                  >
                    ✓ STEP 1 DELIVERED (Ref: {consultRecord.id})
                  </span>
                  <span style={{ fontSize: 12.5, color: '#A7F3D0', fontWeight: 700 }}>
                    Sent to kasiedu@expediteconsults.com &amp; kasiedu@expedite-consults.com
                  </span>
                </div>
                <span style={{ fontSize: 12, color: '#34D399', fontWeight: 800 }}>
                  📧 Calendar link also emailed to {consultRecord.email}
                </span>
              </div>

              <h3 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 900, color: '#FFFFFF' }}>
                📅 Kwesi Asiedu’s Consultation Calendar — Select Your Date &amp; Time
              </h3>
              <p style={{ margin: '0 0 18px', fontSize: 13.5, color: '#D1FAE5' }}>
                Hi <strong>{consultRecord.name}</strong>, pick a date and time below that works best for you and click <strong>Send &amp; Confirm on Calendar</strong> so we receive your slot and are ready for your call:
              </p>

              {/* Quick Upcoming Date Pills + Custom Date Picker */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 900, color: '#34D399', textTransform: 'uppercase', marginBottom: 8 }}>
                  1. Choose Your Preferred Date
                </label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {Array.from({ length: 5 }).map((_, idx) => {
                    const d = new Date(Date.now() + (idx + 1) * 24 * 60 * 60 * 1000);
                    const iso = d.toISOString().slice(0, 10);
                    const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                    const isSel = calendarDate === iso;
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setCalendarDate(iso)}
                        style={{
                          padding: '9px 14px',
                          borderRadius: 9,
                          border: isSel ? '2px solid #34D399' : '1px solid rgba(52, 211, 153, 0.3)',
                          background: isSel ? '#10B981' : '#041F14',
                          color: isSel ? '#04130C' : '#ECFDF5',
                          fontSize: 12.5,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}
                  <input
                    type="date"
                    value={calendarDate}
                    onChange={(e) => setCalendarDate(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 9,
                      border: '1px solid #34D399',
                      background: '#041F14',
                      color: '#FFFFFF',
                      fontSize: 12.5,
                      fontWeight: 800,
                    }}
                  />
                </div>
              </div>

              {/* Time Slot Selector */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 900, color: '#34D399', textTransform: 'uppercase', marginBottom: 8 }}>
                  2. Choose Your Preferred Time Slot (EST / EDT)
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: 8 }}>
                  {[
                    '09:00 AM EST',
                    '10:30 AM EST',
                    '12:00 PM EST',
                    '01:30 PM EST',
                    '03:00 PM EST',
                    '04:30 PM EST',
                    '06:00 PM EST',
                  ].map((slot) => {
                    const isSel = calendarTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setCalendarTime(slot)}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 9,
                          border: isSel ? '2px solid #34D399' : '1px solid rgba(52, 211, 153, 0.3)',
                          background: isSel ? '#10B981' : '#041F14',
                          color: isSel ? '#04130C' : '#ECFDF5',
                          fontSize: 12.5,
                          fontWeight: 900,
                          cursor: 'pointer',
                          textAlign: 'center',
                        }}
                      >
                        🕒 {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Call Format (Video Call vs Audio Call) & Optional Agenda Notes */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14, marginBottom: 18 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 900, color: '#34D399', textTransform: 'uppercase', marginBottom: 6 }}>
                    3. Choose Video Call or Audio Call (Link Added to Calendar Invite)
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {[
                      {
                        value: 'VibeLoop Live Studio Video Call',
                        label: '📹 Video Call',
                        sub: 'HD Camera + Screen Share Link',
                      },
                      {
                        value: 'VibeLoop Audio Consultation Call',
                        label: '🎙️ Audio Call',
                        sub: 'Voice-Only Studio + Phone Link',
                      },
                    ].map((opt) => {
                      const isSel = calendarCallType === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setCalendarCallType(opt.value)}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 10,
                            border: isSel ? '2px solid #34D399' : '1px solid rgba(52, 211, 153, 0.3)',
                            background: isSel ? '#10B981' : '#041F14',
                            color: isSel ? '#04130C' : '#ECFDF5',
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ fontSize: 13, fontWeight: 900 }}>{opt.label}</div>
                          <div style={{ fontSize: 10.5, fontWeight: 700, opacity: 0.85, marginTop: 2 }}>{opt.sub}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 900, color: '#34D399', textTransform: 'uppercase', marginBottom: 6 }}>
                    4. Call Agenda / Topics (Optional)
                  </label>
                  <input
                    value={calendarNotes}
                    onChange={(e) => setCalendarNotes(e.target.value)}
                    placeholder="e.g. 4K Live TV setup, VL Market seller onboarding..."
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '13px 14px',
                      borderRadius: 9,
                      border: '1px solid #34D399',
                      background: '#041F14',
                      color: '#FFFFFF',
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <button
                  type="submit"
                  data-vl-confirm-calendar-btn="true"
                  disabled={submittingCalendar}
                  style={{
                    padding: '13px 26px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#10B981',
                    color: '#04130C',
                    fontSize: 14,
                    fontWeight: 900,
                    cursor: 'pointer',
                    boxShadow: '0 10px 26px rgba(16, 185, 129, 0.35)',
                  }}
                >
                  {submittingCalendar
                    ? 'Sending Calendar Invite…'
                    : `📅 Send & Confirm Call (${calendarDate} · ${calendarTime}) →`}
                </button>

                <button
                  type="button"
                  onClick={() => setConsultRecord(null)}
                  style={{
                    padding: '9px 14px',
                    borderRadius: 8,
                    border: '1px solid rgba(255,255,255,0.2)',
                    background: 'transparent',
                    color: '#A7F3D0',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ← Edit Contact Details
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleConsultSubmit}
              style={{
                display: 'flex',
                gap: 10,
                justifyContent: 'center',
                flexWrap: 'wrap',
                maxWidth: 760,
                margin: '0 auto',
              }}
            >
              <input
                value={consultName}
                onChange={(e) => setConsultName(e.target.value)}
                placeholder="Your Full Name *"
                style={{
                  padding: '12px 16px',
                  borderRadius: 8,
                  border: '1px solid #34D399',
                  background: '#07291B',
                  color: '#FFFFFF',
                  fontSize: 13.5,
                  minWidth: 190,
                }}
              />
              <input
                type="email"
                value={consultEmail}
                onChange={(e) => setConsultEmail(e.target.value)}
                placeholder="Work or Creator Email *"
                style={{
                  padding: '12px 16px',
                  borderRadius: 8,
                  border: '1px solid #34D399',
                  background: '#07291B',
                  color: '#FFFFFF',
                  fontSize: 13.5,
                  minWidth: 210,
                }}
              />
              <input
                value={consultOrg}
                onChange={(e) => setConsultOrg(e.target.value)}
                placeholder="Phone Number or Organization"
                style={{
                  padding: '12px 16px',
                  borderRadius: 8,
                  border: '1px solid #34D399',
                  background: '#07291B',
                  color: '#FFFFFF',
                  fontSize: 13.5,
                  minWidth: 180,
                }}
              />
              <button
                type="submit"
                data-vl-schedule-consult-btn="true"
                disabled={submittingConsult}
                style={{
                  padding: '12px 24px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#EAEDE6',
                  color: '#041F14',
                  fontWeight: 900,
                  fontSize: 13.5,
                  cursor: 'pointer',
                }}
              >
                {submittingConsult ? 'Booking Audit…' : 'Schedule a Consultation'}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Modal Sign In / Register Dialog when triggered from Header Buttons */}
      {showAuthModal && (
        <div
          onClick={() => setShowAuthModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 16, 10, 0.82)',
            backdropFilter: 'blur(8px)',
            zIndex: 120,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 440,
              padding: 26,
              borderRadius: 20,
              background: '#041E13',
              color: '#FFFFFF',
              border: '1px solid #34D399',
              boxShadow: '0 24px 60px rgba(0,0,0,0.75)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 900, color: '#34D399', letterSpacing: 0.5 }}>
                  VIBELOOP REALM ACCESS
                </div>
                <h3 style={{ margin: '3px 0 0', fontSize: 20, fontWeight: 900 }}>
                  {authTab === 'login' ? 'Sign In to VibeLoop' : 'Create Your VibeLoop Account'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                style={{ background: 'none', border: 'none', color: '#A7F3D0', fontSize: 16, cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
              {(['login', 'register'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setAuthTab(t);
                    setAuthError(null);
                  }}
                  style={{
                    padding: '9px 12px',
                    borderRadius: 10,
                    border: authTab === t ? '1px solid #34D399' : '1px solid #1E4631',
                    background: authTab === t ? '#059669' : '#07291B',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {t === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              ))}
            </div>

            {authError && (
              <div
                style={{
                  marginBottom: 12,
                  padding: '9px 12px',
                  borderRadius: 8,
                  background: 'rgba(244, 63, 94, 0.2)',
                  border: '1px solid #F43F5E',
                  color: '#FECDD3',
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleSuiteAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {authTab === 'register' && (
                <>
                  <input
                    value={authDisplayName}
                    onChange={(e) => setAuthDisplayName(e.target.value)}
                    placeholder="Display Name (e.g. King Asiedu)"
                    required
                    style={{
                      padding: '11px 14px',
                      borderRadius: 10,
                      border: '1px solid #1E4631',
                      background: '#07291B',
                      color: '#FFFFFF',
                      fontSize: 13,
                    }}
                  />
                  <input
                    value={authUsername}
                    onChange={(e) => setAuthUsername(e.target.value)}
                    placeholder="Username (e.g. kasiedu)"
                    required
                    style={{
                      padding: '11px 14px',
                      borderRadius: 10,
                      border: '1px solid #1E4631',
                      background: '#07291B',
                      color: '#FFFFFF',
                      fontSize: 13,
                    }}
                  />
                </>
              )}
              <input
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="Email address"
                required
                style={{
                  padding: '11px 14px',
                  borderRadius: 10,
                  border: '1px solid #1E4631',
                  background: '#07291B',
                  color: '#FFFFFF',
                  fontSize: 13,
                }}
              />
              <input
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Password"
                required
                style={{
                  padding: '11px 14px',
                  borderRadius: 10,
                  border: '1px solid #1E4631',
                  background: '#07291B',
                  color: '#FFFFFF',
                  fontSize: 13,
                }}
              />
              <button
                type="submit"
                disabled={authSubmitting}
                style={{
                  marginTop: 4,
                  padding: '12px 18px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#10B981',
                  color: '#04130C',
                  fontWeight: 900,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                {authSubmitting
                  ? 'Authenticating…'
                  : authTab === 'login'
                  ? 'Sign In & Enter VibeLoop Realm →'
                  : 'Create Account & Enter Realm →'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Executive Footer */}
      <footer style={{ background: '#FFFFFF', color: '#072217', padding: '44px 24px', borderTop: '1px solid #E2E8F0' }}>
        <div
          style={{
            maxWidth: 1260,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 28,
            alignItems: 'start',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <span
                style={{
                  width: 32,
                  height: 32,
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
              <span style={{ fontWeight: 900, fontSize: 19 }}>VibeLoop</span>
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, lineHeight: 1.2, color: '#063724' }}>
              Empowering your media decisions with real-time answers.
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 900, fontSize: 13.5, marginBottom: 10 }}>VibeLoop Power Apps</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
              <Link href={gateModuleUrl('/')} style={{ color: '#334155', textDecoration: 'none' }}>For You 860×496 Video Stage</Link>
              <Link href="/business" style={{ color: '#0D9488', fontWeight: 900, textDecoration: 'none' }}>
                VL Business (SPHERA-BAZAAR) ↗
              </Link>
              <Link href={gateModuleUrl('/?view=market')} style={{ color: '#059669', fontWeight: 800, textDecoration: 'none' }}>
                VL Market (55 Bazaar Companies) ↗
              </Link>
              <Link href={gateModuleUrl('/?view=series')} style={{ color: '#334155', textDecoration: 'none' }}>VL Series Cinema Theater</Link>
              <Link href={gateModuleUrl('/podcasts')} style={{ color: '#334155', textDecoration: 'none' }}>Podcast Studio</Link>
              <Link href={gateModuleUrl('/live')} style={{ color: '#334155', textDecoration: 'none' }}>Live TV Broadcast Room</Link>
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 900, fontSize: 13.5, marginBottom: 10 }}>Creator &amp; Commerce Tools</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
              <Link href="/business" style={{ color: '#059669', fontWeight: 800, textDecoration: 'none' }}>7-Step Seller Onboarding &amp; KYC</Link>
              <Link href={gateModuleUrl('/studio')} style={{ color: '#334155', textDecoration: 'none' }}>Creator Studio &amp; 100-Pt VLR</Link>
              <Link href={gateModuleUrl('/discover')} style={{ color: '#334155', textDecoration: 'none' }}>Explore &amp; Discovery Hub</Link>
              <Link href={gateModuleUrl('/invites')} style={{ color: '#334155', textDecoration: 'none' }}>Email Invite Studio</Link>
              <Link href={gateModuleUrl('/profile')} style={{ color: '#334155', textDecoration: 'none' }}>Profile &amp; Playlists</Link>
              <Link href="/auth?tab=register" style={{ color: '#059669', fontWeight: 800, textDecoration: 'none' }}>
                Register / Sign In to Realm →
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

const matrixHeaderStyle: React.CSSProperties = {
  padding: '14px 12px',
  background: '#F4F5F0',
  border: '1px solid #CFD8CC',
  borderRadius: '12px 12px 0 0',
  fontSize: 13,
  fontWeight: 900,
  color: '#063724',
  textAlign: 'center',
};

const matrixCellStyle: React.CSSProperties = {
  padding: '13px 12px',
  background: '#F4F5F0',
  borderLeft: '1px solid #CFD8CC',
  borderRight: '1px solid #CFD8CC',
  borderBottom: '1px solid #E2E7DE',
  fontSize: 12.5,
  fontWeight: 700,
  color: '#1E3A2F',
  textAlign: 'center',
};
