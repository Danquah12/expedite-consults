'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LIVE_TV_BADGES, LIVE_TV_LAYOUTS } from '@vibeloop/shared';
import { NativeMp4ShareSlot, tryMainWindowMp4Share } from '../components/NativeMp4ShareSlot';
import {
  launchDesktopSocialVideoFlow,
  SocialVideoPublisherModal,
  type SocialVideoShareContext,
} from '../components/SocialVideoPublisherModal';
import { EmailInviteModal, type EmailInvitePreset } from '../components/EmailInviteStudio';
import { ActivityBackgroundBar } from '../components/PlatformBackgroundPicker';
import {
  parseImageFilesToSlides,
  parsePdfFileToSlides,
  parsePptxFileToSlides,
  STARTER_EDUCATION_TEMPLATES,
} from '@/lib/presentation-engine';
import {
  buildYouTubeEmbedUrl,
  sendYouTubePlayerCommand,
} from '@/lib/smart-ad-engine';

function extractMonitorYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const m = String(url).match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return m ? m[1] : null;
}

export default function LiveTvHubPage() {
  const router = useRouter();
  const [activeRooms, setActiveRooms] = useState<any[]>([]);
  const [recentRooms, setRecentRooms] = useState<any[]>([]);
  const [recordedBroadcasts, setRecordedBroadcasts] = useState<any[]>([]);
  const [selectedMonitorClip, setSelectedMonitorClip] = useState<any | null>(null);
  const liveMonitorRef = useRef<HTMLDivElement | null>(null);
  const liveMonitorVideoRef = useRef<HTMLVideoElement | null>(null);
  const liveMonitorYtRef = useRef<HTMLIFrameElement | null>(null);
  const [monitorMuted, setMonitorMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [mp4ReadyMap, setMp4ReadyMap] = useState<Record<string, boolean>>({});
  const [isMobileClient, setIsMobileClient] = useState(false);
  const [socialPublisherCtx, setSocialPublisherCtx] = useState<SocialVideoShareContext | null>(null);
  const [emailInvitePreset, setEmailInvitePreset] = useState<EmailInvitePreset | null>(null);
  const [readyVideoShare, setReadyVideoShare] = useState<{
    clip: any;
    platform: 'whatsapp' | 'messenger' | 'facebook' | 'linkedin' | 'instagram';
    file: File;
  } | null>(null);
  const [shareOrigin, setShareOrigin] = useState('https://noctis.social');
  const [vlaAlertsEnabled, setVlaAlertsEnabled] = useState(false);
  const vlaNotifiedRoomIdsRef = useRef<Set<string>>(new Set());
  const cachedMp4FilesRef = useRef<Record<string, File>>({});
  const inflightMp4Ref = useRef<Record<string, Promise<File | null>>>({});

  // New Broadcast Preset Form
  const [title, setTitle] = useState('Live News Conference & Exclusive Interview');
  const [badge, setBadge] = useState<string>('LIVE INTERVIEW');
  const [eventKind, setEventKind] = useState<'funeral' | 'wedding' | 'party' | 'other' | null>(null);
  const [isPrivateEvent, setIsPrivateEvent] = useState(false);
  const [layout, setLayout] = useState<string>('split_interview');
  const [subline, setSubline] = useState('Live Guest Dial-In • Open Press & Audience Q&A');
  const [tickerText, setTickerText] = useState(
    'BREAKING • Welcome to VibeLoop Live TV • Remote guests join via 1-click browser link • Submit live press questions below • Up to 4 hours continuous broadcast recording'
  );
  const [stagedDeck, setStagedDeck] = useState<{
    id: string;
    title: string;
    slideCount: number;
  } | null>(null);
  const [stagingDeckStatus, setStagingDeckStatus] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function closeStudioRoomFromHub(targetRoomId: string) {
    try {
      await fetch('/api/v1/live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'close_room', roomId: targetRoomId }),
      });
      setActiveRooms((prev) => prev.filter((r) => r.id !== targetRoomId));
      notify(`Closed studio room ${targetRoomId}.`);
    } catch {
      notify('Could not close studio room.');
    }
  }

  async function loadRooms(loadFeedToo = false) {
    try {
      const requests: Promise<Response>[] = [fetch('/api/v1/live', { cache: 'no-store' })];
      if (loadFeedToo) {
        requests.push(fetch('/api/v1/feed?mode=for_you', { cache: 'no-store' }));
      }
      const [liveRes, feedRes] = await Promise.all(requests);
      const data = await liveRes.json();
      const nextActive = Array.isArray(data.activeRooms) ? data.activeRooms : [];
      setActiveRooms(nextActive);
      setRecentRooms(Array.isArray(data.recentRooms) ? data.recentRooms : []);

      if (
        typeof window !== 'undefined' &&
        window.localStorage.getItem('vl_vla_alerts') === '1' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        for (const r of nextActive) {
          if (r?.id && !vlaNotifiedRoomIdsRef.current.has(r.id)) {
            vlaNotifiedRoomIdsRef.current.add(r.id);
            try {
              new Notification(`🔴 VLA On-Air Alert · ${r.title || 'VibeLoop Live TV'}`, {
                body: `@${r.hostUsername || 'creator'} is live now on VibeLoop TV Studio.`,
              });
            } catch {
              // ignore browser notification restrictions
            }
          }
        }
      }

      if (feedRes && feedRes.ok) {
        const feedData = await feedRes.json();
        const items = Array.isArray(feedData.items) ? feedData.items : [];
        const tvClips = items.filter(
          (v: any) =>
            v.broadcastMode === 'tv_broadcast' ||
            String(v.caption || '').includes('#VibeLoopTV') ||
            String(v.caption || '').includes('Duet with') ||
            Boolean(v.videoUrl)
        );
        setRecordedBroadcasts(tvClips);
        setSelectedMonitorClip((prev: any) => prev || tvClips[0] || items[0] || null);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const raw = window.location.origin;
      if (raw && !raw.includes('localhost') && !raw.includes('127.0.0.1')) {
        setShareOrigin(raw);
      }
      setVlaAlertsEnabled(window.localStorage.getItem('vl_vla_alerts') === '1');
    }
    loadRooms(true);
    const timer = setInterval(() => loadRooms(false), 4000);
    return () => clearInterval(timer);
  }, []);

  async function toggleVlaAlerts() {
    if (typeof window === 'undefined') return;
    if (vlaAlertsEnabled) {
      window.localStorage.setItem('vl_vla_alerts', '0');
      setVlaAlertsEnabled(false);
      notify('🔕 VLA · VibeLoop On-Air Alerts paused.');
      return;
    }
    if ('Notification' in window && Notification.permission !== 'granted') {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore
      }
    }
    window.localStorage.setItem('vl_vla_alerts', '1');
    setVlaAlertsEnabled(true);
    notify('🔔 VLA · VibeLoop On-Air Alerts enabled — you will be alerted when a Live Studio goes on air!');
  }

  function buildDownloadHref(rawUrl: string, filename: string) {
    if (!rawUrl) return '';
    if (rawUrl.includes('.public.blob.vercel-storage.com/')) {
      return `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}download=1`;
    }
    if (rawUrl.startsWith('/api/v1/media/')) {
      return `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}download=1&name=${encodeURIComponent(filename)}`;
    }
    return rawUrl;
  }

  function triggerInstantMp4Download(rawUrl: string, filename: string) {
    const dlHref = buildDownloadHref(rawUrl, filename);
    if (!dlHref) return;
    const a = document.createElement('a');
    a.href = dlHref;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function shareLiveRoomLink(
    room: any,
    platform: 'whatsapp' | 'messenger' | 'facebook' | 'linkedin' | 'instagram'
  ) {
    const watchUrl = `${shareOrigin}/live/${encodeURIComponent(room.id)}?role=viewer`;
    const captionOnly = `📺 Watch "${room.title || 'Live TV Broadcast'}" live on VibeLoop TV (@${room.hostUsername || 'creator'}) #VibeLoopTV #LiveInterview`;
    const fullPayload = `${captionOnly}\n${watchUrl}`;
    navigator.clipboard?.writeText(fullPayload).catch(() => {});

    const urls: Record<string, string> = {
      whatsapp: `https://api.whatsapp.com/send/?text=${encodeURIComponent(fullPayload)}&type=custom_url&app_absent=0`,
      messenger: 'https://www.messenger.com/',
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(watchUrl)}&quote=${encodeURIComponent(captionOnly)}`,
      linkedin: `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(fullPayload)}`,
      instagram: 'https://www.instagram.com/',
    };
    window.open(urls[platform] || watchUrl, '_blank', 'noopener,noreferrer');
    notify(`Opened ${platform.charAt(0).toUpperCase() + platform.slice(1)} (watch link copied to clipboard)!`);
  }

  const MAX_WEB_SHARE_BYTES = 49 * 1024 * 1024;

  function getShareableMp4CandidateUrl(clip: any): string | null {
    if (clip?.shareMp4Url) return String(clip.shareMp4Url);
    const rawUrl = String(clip?.videoUrl || '');
    const lower = rawUrl.split('?')[0].toLowerCase();
    const isWebm =
      lower.endsWith('.webm') ||
      (!lower.endsWith('.mp4') && String(clip?.mimeType || '').toLowerCase().includes('webm'));
    if (isWebm || !rawUrl) return null;
    if (Number(clip?.sizeBytes || 0) > MAX_WEB_SHARE_BYTES) return null;
    return rawUrl;
  }

  function prewarmBroadcastMp4(clip: any): Promise<File | null> {
    if (!clip?.id) return Promise.resolve(null);
    if (cachedMp4FilesRef.current[clip.id]) {
      return Promise.resolve(cachedMp4FilesRef.current[clip.id]);
    }
    const existing = inflightMp4Ref.current[clip.id];
    if (existing !== undefined) {
      return existing;
    }
    const candidateUrl = getShareableMp4CandidateUrl(clip);
    if (!candidateUrl) return Promise.resolve(null);

    const dlName = `VibeLoop-TV-@${clip.creatorUsername}-${clip.id}.mp4`;
    const p = (async () => {
      try {
        const res = await fetch(candidateUrl);
        if (!res.ok) return null;
        const blob = await res.blob();
        if (blob.size === 0 || blob.size > MAX_WEB_SHARE_BYTES) return null;
        const f = new File([blob], dlName, { type: 'video/mp4' });
        cachedMp4FilesRef.current[clip.id] = f;
        setMp4ReadyMap((prev) => (prev[clip.id] ? prev : { ...prev, [clip.id]: true }));
        setSocialPublisherCtx((prev) =>
          prev && prev.videoId === clip.id && !prev.mp4File ? { ...prev, mp4File: f } : prev
        );
        return f;
      } catch {
        return null;
      } finally {
        delete inflightMp4Ref.current[clip.id];
      }
    })();

    inflightMp4Ref.current[clip.id] = p;
    return p;
  }

  // Pre-warm visible broadcasts automatically so 1st, 2nd, 3rd+ clicks on WhatsApp attach the .mp4 video at 0ms!
  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      setIsMobileClient(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent || ''));
    }
  }, []);

  useEffect(() => {
    if (recordedBroadcasts.length === 0) return;
    recordedBroadcasts.slice(0, 4).forEach((clip) => {
      prewarmBroadcastMp4(clip);
    });
    const timer = setTimeout(() => {
      recordedBroadcasts.slice(4, 8).forEach((clip) => {
        prewarmBroadcastMp4(clip);
      });
    }, 1800);
    return () => clearTimeout(timer);
  }, [recordedBroadcasts]);

  function checkOsSupportsMp4Share(): boolean {
    try {
      return (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({
          files: [new File([new Uint8Array(4)], 'probe.mp4', { type: 'video/mp4' })],
        })
      );
    } catch {
      return false;
    }
  }

  function saveFileBlobLocally(file: File) {
    const u = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = u;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  }

  async function shareRecordedBroadcast(
    clip: any,
    platform: 'whatsapp' | 'messenger' | 'facebook' | 'linkedin' | 'instagram',
    forceOsShare = false
  ) {
    setReadyVideoShare(null);
    const captionOnly = `${clip.caption}\n🎬 @${clip.creatorUsername} on VibeLoop`;
    const dlName = `VibeLoop-TV-@${clip.creatorUsername}-${clip.id}.mp4`;
    const mediaUrl = clip.shareMp4Url || clip.videoUrl || '';

    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);
    const preferOsShare = forceOsShare || isMobile || platform === 'whatsapp';
    const osSupportsMp4Files = checkOsSupportsMp4Share();
    const candidateMp4Url = getShareableMp4CandidateUrl(clip);

    // If the user wants native app video share (WhatsApp / Mobile / OS Share) and the clip needs < 38 MB MP4 compression first,
    // route straight into our H.264 compressor modal instead of dumping a text link!
    if (preferOsShare && osSupportsMp4Files && !candidateMp4Url) {
      router.push(`/?v=${encodeURIComponent(clip.id)}&share=1`);
      return;
    }

    if (preferOsShare && osSupportsMp4Files && candidateMp4Url) {
      let mp4File: File | null = cachedMp4FilesRef.current[clip.id] || null;
      if (!mp4File) {
        setSharingId(`${clip.id}:${platform}`);
        mp4File = await prewarmBroadcastMp4(clip);
        setSharingId(null);
      }

      if (mp4File && navigator.canShare({ files: [mp4File] })) {
        const readyFile = mp4File;
        const outcome = await tryMainWindowMp4Share({
          file: readyFile,
          filesOnly: platform === 'whatsapp' || platform === 'messenger',
          title: `@${clip.creatorUsername} on VibeLoop TV`,
          text: captionOnly,
        });
        if (outcome === 'ABORTED') return;
        if (outcome === 'SHARED_OR_OPENED') {
          navigator.clipboard?.writeText(captionOnly).catch(() => {});
          notify(
            `OS Share Sheet opened with MP4 video "${dlName}" — select ${platform.charAt(0).toUpperCase() + platform.slice(1)}!`
          );
          fetch('/api/v1/feed', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'share_video', videoId: clip.id, platform: `${platform}_live_hub_mp4` }),
          }).catch(() => {});
          return;
        }
        if (outcome === 'NEEDS_FRESH_CLICK') {
          // Transient gesture expired while fetching MP4 or previous main-window share hung —
          // reveal 1-click green button backed by a fresh disposable <iframe allow="web-share">!
          setReadyVideoShare({ clip, platform, file: readyFile });
          notify('🎬 MP4 Video loaded! Click the green button to attach the actual video to WhatsApp.');
          return;
        }
      }
    }

    // Desktop Social Video Flow (LinkedIn, Facebook, Instagram, Messenger, or browsers without OS File Share):
    // 1. Saves the actual .mp4 video file to Downloads
    // 2. Opens the platform in a Side-by-Side Window with the HD Broadcast Card pre-loaded (never bare text!)
    // 3. Opens our left-side Social Video Publisher modal with 1-step MP4 attach + OS Share Sheet + 1-Click Direct Video API!
    const cachedFile = cachedMp4FilesRef.current[clip.id] || null;
    if (!cachedFile) {
      prewarmBroadcastMp4(clip);
    }
    const publicVideoLink = `${shareOrigin}/v/${encodeURIComponent(clip.id)}`;

    fetch('/api/v1/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'share_video', videoId: clip.id, platform: `${platform}_live_hub_web` }),
    }).catch(() => {});

    if (platform === 'whatsapp' && !isMobile) {
      if (cachedFile) {
        saveFileBlobLocally(cachedFile);
      } else if (mediaUrl) {
        triggerInstantMp4Download(mediaUrl, dlName);
      }
      navigator.clipboard?.writeText(captionOnly).catch(() => {});
      const a = document.createElement('a');
      a.href = `whatsapp://send?text=${encodeURIComponent(`${captionOnly}\n${publicVideoLink}`)}`;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      notify(`Saved "${dlName}" + opened WhatsApp Desktop — drag the MP4 video file into your chat!`);
      return;
    }

    const ctx: SocialVideoShareContext = {
      platform,
      videoId: clip.id,
      creatorUsername: clip.creatorUsername || 'creator',
      captionOnly,
      publicVideoLink,
      dlFileName: dlName,
      mp4File: cachedFile,
      mediaUrl,
    };
    launchDesktopSocialVideoFlow(ctx);
    setSocialPublisherCtx(ctx);
    notify(
      `Saved MP4 video "${dlName}" + opened ${platform.charAt(0).toUpperCase() + platform.slice(1)} side-by-side!`
    );
  }

  async function handlePreStageDeckFile(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;
    const first = files[0];
    const ext = (first.name.split('.').pop() || '').toLowerCase();
    try {
      let parsedTitle = '';
      let parsedSlides: any[] = [];
      let sourceKind: 'pdf' | 'pptx' | 'images' = 'pdf';
      let sourceFileUrl: string | null = null;

      if (ext === 'pdf') {
        const p = await parsePdfFileToSlides(first, 'hub-staged', setStagingDeckStatus);
        parsedTitle = p.title;
        parsedSlides = p.slides;
        sourceKind = 'pdf';
        sourceFileUrl = p.sourceAsset?.url || null;
      } else if (ext === 'pptx') {
        const p = await parsePptxFileToSlides(first, 'hub-staged', 'expedite_dark', setStagingDeckStatus);
        parsedTitle = p.title;
        parsedSlides = p.slides;
        sourceKind = 'pptx';
        sourceFileUrl = p.sourceAsset?.url || null;
      } else if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
        const p = await parseImageFilesToSlides(files, 'hub-staged', setStagingDeckStatus);
        parsedTitle = p.title;
        parsedSlides = p.slides;
        sourceKind = 'images';
      } else {
        notify('Please pick a .pdf, .pptx, or .png/.jpg slide file.');
        return;
      }

      setStagingDeckStatus('Saving slide deck to classroom cloud...');
      const saveRes = await fetch('/api/v1/presentations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_deck',
          title: parsedTitle,
          sourceKind,
          slides: parsedSlides,
          sourceFileUrl,
          sourceFileName: first.name,
          sourceFileSize: first.size,
          allowDownload: true,
          activateInRoom: false,
        }),
      });
      const saveData = await saveRes.json();
      if (saveRes.ok && saveData?.deck) {
        setStagedDeck({
          id: saveData.deck.id,
          title: saveData.deck.title,
          slideCount: saveData.deck.slides.length,
        });
        if (layout !== 'screen_news_desk' && layout !== 'slide_fullscreen') {
          setLayout('screen_news_desk');
        }
        notify(`📊 Pre-staged "${saveData.deck.title}" (${saveData.deck.slides.length} slides)!`);
      }
    } catch (err: any) {
      notify(err?.message || 'Could not pre-stage presentation file.');
    } finally {
      setStagingDeckStatus(null);
    }
  }

  async function handlePreStageStarterTemplate(tplId: string) {
    const tpl = STARTER_EDUCATION_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setStagingDeckStatus('Preparing teaching template...');
    try {
      const saveRes = await fetch('/api/v1/presentations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_deck',
          title: tpl.title,
          sourceKind: 'builder',
          theme: tpl.theme,
          slides: tpl.slides.map((s, idx) => ({ ...s, id: `slide-${idx + 1}`, index: idx })),
          activateInRoom: false,
        }),
      });
      const saveData = await saveRes.json();
      if (saveRes.ok && saveData?.deck) {
        setStagedDeck({
          id: saveData.deck.id,
          title: saveData.deck.title,
          slideCount: saveData.deck.slides.length,
        });
        setLayout('screen_news_desk');
        setBadge('CLASSROOM & LECTURE');
        setTitle(tpl.title);
      }
    } finally {
      setStagingDeckStatus(null);
    }
  }

  async function handleCreateStudio(e: React.FormEvent) {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      const res = await fetch('/api/v1/live', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'create_room',
          title,
          badge,
          layout,
          subline,
          tickerText,
          isPrivate: Boolean(eventKind) && isPrivateEvent,
        }),
      });
      const data = await res.json();
      const targetId = data?.room?.id || 'tv-' + Math.floor(1000 + Math.random() * 9000);

      const effectiveLaunchLayout =
        stagedDeck?.id && layout !== 'slide_fullscreen' && layout !== 'screen_news_desk'
          ? 'slide_cinema'
          : layout;

      if (stagedDeck?.id) {
        await fetch('/api/v1/presentations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'attach_deck_to_room',
            roomId: targetId,
            deckId: stagedDeck.id,
            presentingActive: true,
            slideLayoutMode:
              effectiveLaunchLayout === 'slide_fullscreen'
                ? 'slide_fullscreen'
                : effectiveLaunchLayout === 'screen_news_desk'
                ? 'screen_news_desk'
                : 'slide_cinema',
          }),
        }).catch(() => {});
      }

      const qs = new URLSearchParams({
        role: 'host',
        title,
        badge,
        layout: effectiveLaunchLayout,
        ...(stagedDeck?.id ? { deckId: stagedDeck.id } : {}),
      });
      router.push(`/live/${targetId}?${qs.toString()}`);
    } finally {
      setCreating(false);
    }
  }

  function applyEventKind(kind: 'funeral' | 'wedding' | 'party' | 'other') {
    setEventKind(kind);
    setLayout('anchor_solo');
    const presets = {
      funeral: {
        badge: 'CELEBRATION OF LIFE',
        title: 'In Loving Memory',
        subline: 'Family & friends joining live • Leave a tribute in the Guest Book',
        ticker: 'Celebration of Life • Join us live • Leave your tribute in the Guest Book',
        priv: true,
      },
      wedding: {
        badge: 'WEDDING',
        title: 'Wedding Celebration',
        subline: 'Join the celebration live • Leave your wishes in the Guest Book',
        ticker: 'Wedding Celebration • Join us live • Leave your wishes in the Guest Book',
        priv: false,
      },
      party: {
        badge: 'LIVE PARTY',
        title: 'Live Celebration',
        subline: 'Join the party live • Say hello in the Guest Book',
        ticker: 'Live Celebration • Join the party • Say hello in the Guest Book',
        priv: false,
      },
      other: {
        badge: 'LIVE EVENT',
        title: 'Live Event',
        subline: 'Join us live • Leave a message in the Guest Book',
        ticker: 'Live Event • Join us live • Leave a message in the Guest Book',
        priv: false,
      },
    }[kind];
    setBadge(presets.badge);
    setTitle(presets.title);
    setSubline(presets.subline);
    setTickerText(presets.ticker);
    setIsPrivateEvent(presets.priv);
  }

  function applyPreset(kind: 'interview' | 'press' | 'panel' | 'education' | 'event') {
    if (kind === 'event') {
      applyEventKind('party');
      return;
    }
    setEventKind(null);
    setIsPrivateEvent(false);
    if (kind === 'interview') {
      setBadge('LIVE INTERVIEW');
      setLayout('split_interview');
      setTitle('1-on-1 Live Television Interview');
      setSubline('Host & Special Guest • Centered 2-Box Split Screen');
    } else if (kind === 'press') {
      setBadge('PRESS CONFERENCE');
      setLayout('anchor_solo');
      setTitle('Official Press Briefing & Media Q&A');
      setSubline('Opening Statement Followed by Live Reporter Questions');
    } else if (kind === 'education') {
      setBadge('CLASSROOM & LECTURE');
      setLayout('slide_cinema');
      setTitle('Live Interactive Lecture, Slide Deck & Training Session');
      setSubline('Slide Presentation • Live Whiteboard • Downloadable Handouts & Q&A');
    } else {
      setBadge('TOWN HALL Q&A');
      setLayout('panel_grid');
      setTitle('Live Roundtable Panel Discussion');
      setSubline('Multi-Guest Television Panel • Audience Q&A Open');
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#10131D',
        color: '#FAFAFA',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      {/* Top Broadcast Header */}
      <header
        style={{
          height: 64,
          padding: '0 24px',
          borderBottom: '1px solid #2C3144',
          background: 'rgba(9,9,11,0.94)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link
            href="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              textDecoration: 'none',
              color: '#FAFAFA',
            }}
          >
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
            <span style={{ fontWeight: 800, fontSize: 18 }}>VibeLoop</span>
          </Link>
          <span
            style={{
              padding: '4px 10px',
              borderRadius: 999,
              background: 'rgba(239,68,68,0.16)',
              border: '1px solid rgba(239,68,68,0.5)',
              color: '#FCA5A5',
              fontSize: 11,
              fontWeight: 900,
              letterSpacing: 0.6,
            }}
          >
            🔴 LIVE TV & PRESS STUDIO
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={toggleVlaAlerts}
            title="VLA — VibeLoop On-Air Alerts (Instant notification when a Live Studio goes on air)"
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              border: vlaAlertsEnabled
                ? '1px solid rgba(250,204,21,0.75)'
                : '1px solid rgba(148,163,184,0.35)',
              background: vlaAlertsEnabled
                ? 'rgba(250,204,21,0.16)'
                : 'rgba(30,41,59,0.55)',
              color: vlaAlertsEnabled ? '#FDE047' : '#CBD5E1',
              fontSize: 12.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            {vlaAlertsEnabled ? '🔔 VLA · Alerts On' : '🔕 VLA · On-Air Alerts'}
          </button>
          <Link
            href="/podcasts"
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              border: '1px solid rgba(33,201,183,0.55)',
              background: 'rgba(33,201,183,0.14)',
              color: '#5EEAD4',
              textDecoration: 'none',
              fontSize: 13,
              fontWeight: 800,
            }}
          >
            🎙️ Podcasts
          </Link>
          <button
            type="button"
            onClick={() =>
              setEmailInvitePreset({
                inviteKind: 'live_tv_guest',
                entityTitle: title || 'Live TV Studio & Press Room',
                targetPath: '/live',
              })
            }
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              border: '1px solid rgba(116,102,245,0.6)',
              background: 'rgba(116,102,245,0.18)',
              color: '#C7D2FE',
              fontSize: 13,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ✉️ Email Invite
          </button>
          <Link
            href="/"
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              border: '1px solid #34394C',
              background: '#1C2030',
              color: '#E4E4E7',
              textDecoration: 'none',
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            ← Back to Video Feed
          </Link>
        </div>
      </header>

      <main
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: '28px 20px 64px',
          display: 'grid',
          gridTemplateColumns: '1.15fr 0.85fr',
          gap: 28,
          alignItems: 'start',
        }}
      >
        {/* Left: Launch New TV News Conference / Interview Control Room */}
        <section
          style={{
            padding: 24,
            borderRadius: 20,
            background: '#1C2030',
            border: '1px solid #34394C',
            boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>
              🎬 Launch Live TV Interview & News Studio
            </h1>
            <span style={{ fontSize: 12, color: '#9D95FF', fontWeight: 800 }}>
              Up to 4 Hours • HD 1280×720
            </span>
          </div>
          <p style={{ margin: '0 0 18px', fontSize: 13, color: '#A8AEC2', lineHeight: 1.5 }}>
            Host television-style 1-on-1 interviews, multi-guest panels, and official press conferences.
            Send a 1-click dial-in link to remote guests, put live reporter Q&amp;A questions on screen,
            and share full HD video broadcasts across WhatsApp, LinkedIn, Facebook, Instagram &amp; Messenger.
          </p>

          {/* Quick Format Presets */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginBottom: 18 }}>
            <button
              type="button"
              onClick={() => applyPreset('interview')}
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                border: layout === 'split_interview' ? '1.5px solid #7466F5' : '1px solid #34394C',
                background: layout === 'split_interview' ? 'rgba(116, 102, 245,0.12)' : '#282D40',
                color: '#FAFAFA',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800 }}>🎙 1-on-1 Interview</div>
              <div style={{ fontSize: 11, color: '#A8AEC2', marginTop: 2 }}>Anchor + Remote Guest</div>
            </button>
            <button
              type="button"
              onClick={() => applyPreset('education')}
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                border:
                  badge === 'CLASSROOM & LECTURE' || layout === 'screen_news_desk' || layout === 'slide_fullscreen'
                    ? '1.5px solid #38BDF8'
                    : '1px solid #34394C',
                background:
                  badge === 'CLASSROOM & LECTURE' || layout === 'screen_news_desk' || layout === 'slide_fullscreen'
                    ? 'rgba(56, 189, 248, 0.14)'
                    : '#282D40',
                color: '#FAFAFA',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800 }}>🎓 Lecture &amp; Slide Class</div>
              <div style={{ fontSize: 11, color: '#A8AEC2', marginTop: 2 }}>PDF / PPTX Slides + Handouts</div>
            </button>
            <button
              type="button"
              onClick={() => applyPreset('press')}
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                border: badge === 'PRESS CONFERENCE' ? '1.5px solid #EF4444' : '1px solid #34394C',
                background: badge === 'PRESS CONFERENCE' ? 'rgba(239,68,68,0.12)' : '#282D40',
                color: '#FAFAFA',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800 }}>🏛 News Conference</div>
              <div style={{ fontSize: 11, color: '#A8AEC2', marginTop: 2 }}>Briefing + Press Q&amp;A</div>
            </button>
            <button
              type="button"
              onClick={() => applyPreset('panel')}
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                border: layout === 'panel_grid' ? '1.5px solid #21C9B7' : '1px solid #34394C',
                background: layout === 'panel_grid' ? 'rgba(33, 201, 183,0.12)' : '#282D40',
                color: '#FAFAFA',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800 }}>🌐 Multi-Guest Panel (Up to 16)</div>
              <div style={{ fontSize: 11, color: '#A8AEC2', marginTop: 2 }}>4–16 Person Town Hall Grid</div>
            </button>
            <button
              type="button"
              onClick={() => applyPreset('event')}
              style={{
                gridColumn: '1 / -1',
                padding: '10px 12px',
                borderRadius: 12,
                border: eventKind ? '1.5px solid #F59E0B' : '1px solid #34394C',
                background: eventKind ? 'rgba(245, 158, 11, 0.12)' : '#282D40',
                color: '#FAFAFA',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800 }}>🎉 Live Event</div>
              <div style={{ fontSize: 11, color: '#A8AEC2', marginTop: 2 }}>
                Funeral, wedding, party — one camera, guest book
              </div>
            </button>
          </div>

          {eventKind && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 8,
                marginTop: -6,
                marginBottom: 18,
              }}
            >
              {(
                [
                  ['funeral', '🕊 Funeral'],
                  ['wedding', '💍 Wedding'],
                  ['party', '🎈 Party'],
                  ['other', 'Other'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => applyEventKind(k)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: eventKind === k ? '1.5px solid #F59E0B' : '1px solid #34394C',
                    background: eventKind === k ? 'rgba(245, 158, 11, 0.16)' : 'transparent',
                    color: '#FAFAFA',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
              <label
                style={{
                  marginLeft: 'auto',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: '#D4D4D8',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={isPrivateEvent}
                  onChange={(e) => setIsPrivateEvent(e.target.checked)}
                />
                🔒 Link-only (not listed publicly)
              </label>
            </div>
          )}

          <form onSubmit={handleCreateStudio} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#D4D4D8', marginBottom: 6 }}>
                Broadcast Headline (TV Lower-Third Title)
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Special Economic Press Conference & Guest Interview"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid #34394C',
                  background: '#10131D',
                  color: '#FAFAFA',
                  fontSize: 14,
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#D4D4D8', marginBottom: 6 }}>
                  On-Screen Chyron Badge
                </label>
                <select
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid #34394C',
                    background: '#10131D',
                    color: '#FAFAFA',
                    fontSize: 13,
                  }}
                >
                  {[
                    ...LIVE_TV_BADGES,
                    ...['CELEBRATION OF LIFE', 'WEDDING', 'LIVE PARTY', 'LIVE EVENT'].filter(
                      (eb) => !(LIVE_TV_BADGES as readonly string[]).includes(eb)
                    ),
                  ].map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#D4D4D8', marginBottom: 6 }}>
                  Starting Camera Layout (Centered Uncropped)
                </label>
                <select
                  value={layout}
                  onChange={(e) => setLayout(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid #34394C',
                    background: '#10131D',
                    color: '#FAFAFA',
                    fontSize: 13,
                  }}
                >
                  {LIVE_TV_LAYOUTS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#D4D4D8', marginBottom: 6 }}>
                Lower-Third Subtitle
              </label>
              <input
                value={subline}
                onChange={(e) => setSubline(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid #34394C',
                  background: '#10131D',
                  color: '#FAFAFA',
                  fontSize: 13,
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#D4D4D8', marginBottom: 6 }}>
                Scrolling Bottom TV News Ticker
              </label>
              <input
                value={tickerText}
                onChange={(e) => setTickerText(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid #34394C',
                  background: '#10131D',
                  color: '#FAFAFA',
                  fontSize: 13,
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: '#121624',
                border: stagedDeck ? '1px solid #38BDF8' : '1px solid #2E3650',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 900, color: '#38BDF8' }}>
                    📊 Pre-Stage Slide Deck &amp; Education Materials (Optional)
                  </div>
                  <div style={{ fontSize: 11, color: '#94A3B8' }}>
                    Upload a PDF / PowerPoint (.pptx) now or load a teaching template so slides are ready on arrival
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <label
                    style={{
                      padding: '6px 11px',
                      borderRadius: 8,
                      background: '#2563EB',
                      color: '#FFFFFF',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    📤 Upload .PDF / .PPTX
                    <input
                      type="file"
                      accept=".pdf,.pptx,image/png,image/jpeg,image/webp"
                      multiple
                      onChange={handlePreStageDeckFile}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) handlePreStageStarterTemplate(e.target.value);
                    }}
                    style={{
                      padding: '6px 9px',
                      borderRadius: 8,
                      border: '1px solid #343C56',
                      background: '#1C2030',
                      color: '#CBD5E1',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    <option value="">🎓 Load Starter Deck...</option>
                    {STARTER_EDUCATION_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {stagingDeckStatus && (
                <div style={{ fontSize: 11, color: '#7DD3FC', fontWeight: 700 }}>
                  ⏳ {stagingDeckStatus}
                </div>
              )}

              {stagedDeck && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    borderRadius: 8,
                    background: 'rgba(56, 189, 248, 0.14)',
                    fontSize: 12,
                    color: '#E0F2FE',
                  }}
                >
                  <span>
                    ✓ Staged: <strong>{stagedDeck.title}</strong> ({stagedDeck.slideCount} slides — ready for stage)
                  </span>
                  <button
                    type="button"
                    onClick={() => setStagedDeck(null)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#FDA4AF',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ✕ Remove
                  </button>
                </div>
              )}
            </div>

            <ActivityBackgroundBar
              title="🖼️ Studio Backdrop & Virtual Camera Background"
              subtitle="Select Expedite Consults LLC or custom backdrop for your Live TV stage & recorded MP4"
              showVirtualCamToggle={true}
              compact={true}
            />

            <button
              type="submit"
              disabled={creating}
              style={{
                marginTop: 4,
                padding: '13px 20px',
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(90deg, #EF4444, #DC2626)',
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: 15,
                cursor: creating ? 'wait' : 'pointer',
                boxShadow: '0 10px 26px rgba(239,68,68,0.35)',
              }}
            >
              {creating ? 'Opening Control Room...' : '🔴 Enter TV Control Room & Get Guest Link →'}
            </button>
          </form>
        </section>

        {/* Right: Big Live Video Screen Monitor + Active On-Air Rooms & Recorded Broadcasts */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* BIG LIVE VIDEO SCREEN MONITOR (Displays any clicked broadcast immediately!) */}
          <div
            ref={liveMonitorRef}
            data-vl-live-video-screen="true"
            style={{
              padding: 18,
              borderRadius: 20,
              background: 'linear-gradient(145deg, #161B2B 0%, #0F131F 100%)',
              border: '2px solid #38BDF8',
              boxShadow: '0 20px 50px rgba(0,0,0,0.55)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    background: '#EF4444',
                    color: '#FFFFFF',
                    fontSize: 11,
                    fontWeight: 900,
                  }}
                >
                  ● LIVE VIDEO SCREEN
                </span>
                <span style={{ fontSize: 13.5, fontWeight: 900, color: '#FFFFFF' }}>
                  {selectedMonitorClip
                    ? `@${selectedMonitorClip.creatorUsername || 'creator'} ·Now Playing on Stage`
                    : 'VibeLoop Live TV Stage Monitor'}
                </span>
              </div>
              <span
                style={{
                  padding: '3px 9px',
                  borderRadius: 6,
                  background: 'rgba(56, 189, 248, 0.16)',
                  border: '1px solid rgba(56, 189, 248, 0.45)',
                  color: '#38BDF8',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                HD 16:9 Program Output
              </span>
            </div>

            {selectedMonitorClip && (selectedMonitorClip.shareMp4Url || selectedMonitorClip.videoUrl) ? (
              <div>
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    borderRadius: 14,
                    overflow: 'hidden',
                    background: '#05070B',
                    border: '1px solid #2C3144',
                  }}
                >
                  {(() => {
                    const monitorUrl = String(selectedMonitorClip.shareMp4Url || selectedMonitorClip.videoUrl || '');
                    const monitorYtId = extractMonitorYouTubeId(monitorUrl);
                    return monitorYtId ? (
                      <iframe
                        key={`monitor-yt-${selectedMonitorClip.id}`}
                        ref={liveMonitorYtRef}
                        data-vl-muted={monitorMuted ? 'true' : 'false'}
                        src={buildYouTubeEmbedUrl(monitorYtId, { autoplay: true })}
                        title={String(selectedMonitorClip.caption || 'Live Monitor')}
                        referrerPolicy="strict-origin-when-cross-origin"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                        allowFullScreen
                        onLoad={() => {
                          if (!monitorMuted) {
                            window.setTimeout(() => {
                              sendYouTubePlayerCommand(liveMonitorYtRef.current, 'unMute');
                              sendYouTubePlayerCommand(liveMonitorYtRef.current, 'setVolume', [100]);
                              sendYouTubePlayerCommand(liveMonitorYtRef.current, 'playVideo');
                            }, 350);
                          }
                        }}
                        style={{
                          width: '100%',
                          height: 310,
                          border: 'none',
                          display: 'block',
                          background: '#05070B',
                        }}
                      />
                    ) : (
                      <video
                        key={`monitor-${selectedMonitorClip.id}`}
                        ref={liveMonitorVideoRef}
                        src={monitorUrl}
                        poster={selectedMonitorClip.coverUrl || undefined}
                        controls
                        autoPlay
                        muted={monitorMuted}
                        playsInline
                        onLoadedMetadata={(e) => {
                          const v = e.currentTarget;
                          v.volume = 1;
                          v.muted = monitorMuted;
                          v.play().catch((err: any) => {
                            if (err?.name === 'NotAllowedError') {
                              v.muted = true;
                              setMonitorMuted(true);
                              v.play().catch(() => {});
                            }
                          });
                        }}
                        onVolumeChange={(e) => {
                          const v = e.currentTarget;
                          setMonitorMuted(Boolean(v.muted || v.volume === 0));
                        }}
                        style={{
                          width: '100%',
                          height: 310,
                          display: 'block',
                          background: '#05070B',
                          objectFit: 'contain',
                        }}
                      />
                    );
                  })()}
                </div>
                <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#F8FAFC', lineHeight: 1.35 }}>
                      {selectedMonitorClip.caption}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}>
                      Click any broadcast below to switch the Live Video Screen immediately
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !monitorMuted;
                      setMonitorMuted(next);
                      if (liveMonitorVideoRef.current) {
                        liveMonitorVideoRef.current.volume = 1;
                        liveMonitorVideoRef.current.muted = next;
                        if (!next) liveMonitorVideoRef.current.play().catch(() => {});
                      }
                      if (liveMonitorYtRef.current) {
                        sendYouTubePlayerCommand(liveMonitorYtRef.current, next ? 'mute' : 'unMute');
                        if (!next) {
                          sendYouTubePlayerCommand(liveMonitorYtRef.current, 'setVolume', [100]);
                          sendYouTubePlayerCommand(liveMonitorYtRef.current, 'playVideo');
                        }
                      }
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 10,
                      border: monitorMuted ? '1.5px solid #FDE047' : '1px solid #34D399',
                      background: monitorMuted ? '#F59E0B' : 'rgba(16, 185, 129, 0.18)',
                      color: monitorMuted ? '#0F172A' : '#6EE7B7',
                      fontSize: 12,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    {monitorMuted ? '🔇 Tap to Unmute' : '🔊 Sound On'}
                  </button>
                  <Link
                    href={`/live/tv-${selectedMonitorClip.id}?role=host&title=${encodeURIComponent(
                      String(selectedMonitorClip.caption || 'Live TV Broadcast').slice(0, 70)
                    )}&clipUrl=${encodeURIComponent(
                      selectedMonitorClip.shareMp4Url || selectedMonitorClip.videoUrl || ''
                    )}&clipName=${encodeURIComponent(
                      String(selectedMonitorClip.caption || 'Featured Broadcast').slice(0, 64)
                    )}`}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 10,
                      background: 'linear-gradient(90deg, #0078D4, #4F46E5)',
                      color: '#FFFFFF',
                      fontSize: 12,
                      fontWeight: 900,
                      textDecoration: 'none',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    🎛️ Open in Full TV Control Room →
                  </Link>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: 24,
                  borderRadius: 12,
                  background: '#1C2030',
                  border: '1px dashed #34394C',
                  fontSize: 13,
                  color: '#A8AEC2',
                  textAlign: 'center',
                }}
              >
                Click any broadcast in <strong>Recorded TV Broadcasts — Watch &amp; Share</strong> below to display and play it on the Live Video Screen!
              </div>
            )}
          </div>

          <div
            style={{
              padding: 20,
              borderRadius: 20,
              background: '#1C2030',
              border: '1px solid #34394C',
            }}
          >
            <h2 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 800 }}>
              📡 On-Air & Rehearsal Studios ({activeRooms.length})
            </h2>
            {loading ? (
              <div style={{ fontSize: 13, color: '#8B91A8' }}>Checking active studios...</div>
            ) : activeRooms.length === 0 ? (
              <div
                style={{
                  padding: 16,
                  borderRadius: 12,
                  background: '#282D40',
                  border: '1px dashed #34394C',
                  fontSize: 13,
                  color: '#A8AEC2',
                }}
              >
                No live broadcasts on air right now. Launch a new studio on the left to start your
                interview or press conference!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {activeRooms.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      padding: 14,
                      borderRadius: 14,
                      background: '#282D40',
                      border:
                        r.status === 'live'
                          ? '1px solid rgba(239,68,68,0.6)'
                          : '1px solid #34394C',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: r.status === 'live' ? '#EF4444' : '#3F3F46',
                          color: '#FFFFFF',
                          fontSize: 10,
                          fontWeight: 900,
                        }}
                      >
                        {r.status === 'live' ? '🔴 LIVE ON AIR' : '🎙 STUDIO OPEN'}
                      </span>
                      <span style={{ fontSize: 11, color: '#A8AEC2' }}>
                        Room <code>{r.id}</code> • {r.guestsCount} guest(s) • {r.viewersCount} watching
                      </span>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 14, marginTop: 8 }}>{r.title}</div>
                    <div style={{ fontSize: 12, color: '#A8AEC2', marginTop: 2 }}>
                      Hosted by @{r.hostUsername}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                      <Link
                        href={`/live/${r.id}?role=viewer`}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          background: '#7466F5',
                          color: '#FFFFFF',
                          fontSize: 12,
                          fontWeight: 800,
                          textDecoration: 'none',
                        }}
                      >
                        📺 Watch & Ask Q&A
                      </Link>
                      <Link
                        href={`/live/${r.id}?role=guest`}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          background: '#34394C',
                          color: '#FAFAFA',
                          fontSize: 12,
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        🎙 Dial In as Guest
                      </Link>
                      <Link
                        href={`/live/${r.id}?role=host`}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          border: '1px solid #3F3F46',
                          color: '#D4D4D8',
                          fontSize: 12,
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        🎛 Control Room
                      </Link>
                      <button
                        type="button"
                        onClick={() => closeStudioRoomFromHub(r.id)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          border: '1px solid rgba(239,68,68,0.55)',
                          background: 'rgba(239,68,68,0.14)',
                          color: '#FCA5A5',
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ✕ Close Meeting
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span style={{ fontSize: 11, color: '#8B91A8', fontWeight: 700 }}>Share Live:</span>
                      {[
                        { id: 'whatsapp' as const, label: 'WhatsApp', color: '#86EFAC', bg: 'rgba(37,211,102,0.14)' },
                        { id: 'linkedin' as const, label: 'LinkedIn', color: '#93C5FD', bg: 'rgba(10,102,194,0.2)' },
                        { id: 'facebook' as const, label: 'Facebook', color: '#BFDBFE', bg: 'rgba(24,119,242,0.18)' },
                        { id: 'instagram' as const, label: 'Instagram', color: '#F9A8D4', bg: 'rgba(221,42,123,0.16)' },
                        { id: 'messenger' as const, label: 'Messenger', color: '#7DD3FC', bg: 'rgba(0,132,255,0.16)' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => shareLiveRoomLink(r, p.id)}
                          style={{
                            padding: '4px 9px',
                            borderRadius: 999,
                            border: '1px solid rgba(255,255,255,0.14)',
                            background: p.bg,
                            color: p.color,
                            fontSize: 10.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {p.label} ↗
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recorded TV Broadcasts — Watch & Multi-Platform Video Share */}
          <div
            style={{
              padding: 20,
              borderRadius: 20,
              background: '#1C2030',
              border: '1px solid #34394C',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                📺 Recorded TV Broadcasts — Watch &amp; Share ({recordedBroadcasts.length})
              </h2>
              <span style={{ fontSize: 11, color: '#21C9B7', fontWeight: 800 }}>
                Direct MP4 Video
              </span>
            </div>

            {loading ? (
              <div style={{ fontSize: 13, color: '#8B91A8' }}>Loading recorded broadcasts...</div>
            ) : recordedBroadcasts.length === 0 ? (
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: '#282D40',
                  border: '1px dashed #34394C',
                  fontSize: 12.5,
                  color: '#A8AEC2',
                }}
              >
                Completed Live TV broadcasts appear here automatically with 1-click MP4 video sharing to WhatsApp, LinkedIn, Facebook, Instagram, and Messenger.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {recordedBroadcasts.slice(0, 8).map((b) => {
                  const isReadyInRam = Boolean(mp4ReadyMap[b.id]);
                  const cachedSizeMb = cachedMp4FilesRef.current[b.id]
                    ? (cachedMp4FilesRef.current[b.id].size / (1024 * 1024)).toFixed(1)
                    : b.sizeBytes
                    ? (Number(b.sizeBytes) / (1024 * 1024)).toFixed(1)
                    : null;
                  const durSec = Math.max(1, Math.round(Number(b.duration || 0)));
                  const mins = Math.floor(durSec / 60);
                  const secs = String(durSec % 60).padStart(2, '0');
                  const isDisplayingOnScreen = selectedMonitorClip?.id === b.id;
                  return (
                    <div
                      key={b.id}
                      data-vl-recorded-broadcast-card={b.id}
                      onMouseEnter={() => prewarmBroadcastMp4(b)}
                      onTouchStart={() => prewarmBroadcastMp4(b)}
                      onClick={() => {
                        setSelectedMonitorClip(b);
                        setMonitorMuted(false);
                        liveMonitorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        setTimeout(() => {
                          if (liveMonitorVideoRef.current) {
                            liveMonitorVideoRef.current.volume = 1;
                            liveMonitorVideoRef.current.muted = false;
                            liveMonitorVideoRef.current.play().catch(() => {});
                          }
                          if (liveMonitorYtRef.current) {
                            sendYouTubePlayerCommand(liveMonitorYtRef.current, 'unMute');
                            sendYouTubePlayerCommand(liveMonitorYtRef.current, 'setVolume', [100]);
                            sendYouTubePlayerCommand(liveMonitorYtRef.current, 'playVideo');
                          }
                        }, 120);
                        notify(`📺 Now displaying @${b.creatorUsername}'s broadcast with sound on the Live Video Screen!`);
                      }}
                      style={{
                        padding: 13,
                        borderRadius: 14,
                        background: isDisplayingOnScreen ? 'rgba(56, 189, 248, 0.14)' : '#282D40',
                        border: isDisplayingOnScreen ? '2px solid #38BDF8' : '1px solid #34394C',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                        cursor: 'pointer',
                        transition: 'all 0.16s ease',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            padding: '3px 9px',
                            borderRadius: 6,
                            background: isDisplayingOnScreen ? '#38BDF8' : 'rgba(56, 189, 248, 0.18)',
                            color: isDisplayingOnScreen ? '#0F172A' : '#38BDF8',
                            fontSize: 11,
                            fontWeight: 900,
                          }}
                        >
                          {isDisplayingOnScreen ? '● NOW ON LIVE VIDEO SCREEN' : '▶ Click to Display on Live Video Screen'}
                        </span>
                        <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>
                          {mins}:{secs}
                        </span>
                      </div>
                      {(b.shareMp4Url || b.videoUrl) && (
                        extractMonitorYouTubeId(b.shareMp4Url || b.videoUrl) ? (
                          <img
                            src={
                              b.coverUrl ||
                              `https://i.ytimg.com/vi/${extractMonitorYouTubeId(b.shareMp4Url || b.videoUrl)}/hqdefault.jpg`
                            }
                            alt={b.caption || 'Broadcast'}
                            loading="lazy"
                            style={{
                              width: '100%',
                              maxHeight: 190,
                              borderRadius: 10,
                              background: '#090B11',
                              objectFit: 'cover',
                              display: 'block',
                            }}
                          />
                        ) : (
                          <video
                            src={b.shareMp4Url || b.videoUrl}
                            controls
                            playsInline
                            preload="metadata"
                            onPlay={() => {
                              if (selectedMonitorClip?.id !== b.id) {
                                setSelectedMonitorClip(b);
                              }
                            }}
                            style={{
                              width: '100%',
                              maxHeight: 190,
                              borderRadius: 10,
                              background: '#090B11',
                              objectFit: 'contain',
                            }}
                          />
                        )
                      )}

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 12, fontWeight: 800, color: '#9D95FF' }}>
                            @{b.creatorUsername}
                          </span>
                          <span style={{ fontSize: 11, color: isReadyInRam ? '#4ADE80' : '#A8AEC2', fontWeight: isReadyInRam ? 800 : 500 }}>
                            {mins}:{secs} {cachedSizeMb ? `• ${cachedSizeMb} MB` : ''} {isReadyInRam ? '• ✓ MP4 Ready' : ''}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            color: '#FAFAFA',
                            marginTop: 4,
                            lineHeight: 1.4,
                          }}
                        >
                          {b.caption}
                        </div>
                      </div>

                      {/* 5 Social Platforms Direct Video Share Strip */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {[
                          { id: 'whatsapp' as const, label: 'WhatsApp', bg: 'rgba(37,211,102,0.18)', border: 'rgba(37,211,102,0.5)', color: '#86EFAC' },
                          { id: 'linkedin' as const, label: 'LinkedIn', bg: 'rgba(10,102,194,0.22)', border: 'rgba(56,189,248,0.5)', color: '#93C5FD' },
                          { id: 'facebook' as const, label: 'Facebook', bg: 'rgba(24,119,242,0.18)', border: 'rgba(24,119,242,0.5)', color: '#BFDBFE' },
                          { id: 'instagram' as const, label: 'Instagram', bg: 'rgba(221,42,123,0.18)', border: 'rgba(221,42,123,0.5)', color: '#F9A8D4' },
                          { id: 'messenger' as const, label: 'Messenger', bg: 'rgba(0,132,255,0.18)', border: 'rgba(0,132,255,0.5)', color: '#7DD3FC' },
                        ].map((p) => {
                          const busy = sharingId === `${b.id}:${p.id}`;
                          const readyClipFile = isReadyInRam ? cachedMp4FilesRef.current[b.id] : null;
                          const useDirectSlot = Boolean(readyClipFile) && (p.id === 'whatsapp' || isMobileClient);
                          const clipCaptionOnly = `${b.caption}\n🎬 @${b.creatorUsername} on VibeLoop`;
                          return (
                            <NativeMp4ShareSlot
                              key={p.id}
                              file={readyClipFile}
                              enabled={useDirectSlot}
                              filesOnly={p.id === 'whatsapp' || p.id === 'messenger'}
                              title={`@${b.creatorUsername} on VibeLoop TV`}
                              text={clipCaptionOnly}
                              clipboardText={clipCaptionOnly}
                              tooltip={`Share MP4 video to ${p.label}`}
                              onShareOpened={({ fileName }) => {
                                setReadyVideoShare(null);
                                notify(`OS Share Sheet opened ("${fileName}") — select ${p.label} to send the MP4 video!`);
                                fetch('/api/v1/feed', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    action: 'share_video',
                                    videoId: b.id,
                                    platform: `${p.id}_live_hub_mp4`,
                                  }),
                                }).catch(() => {});
                              }}
                              onFallback={() => shareRecordedBroadcast(b, p.id)}
                            >
                              <button
                                type="button"
                                onClick={() => shareRecordedBroadcast(b, p.id)}
                                style={{
                                  padding: '5px 10px',
                                  borderRadius: 999,
                                  background: p.bg,
                                  border: `1px solid ${p.border}`,
                                  color: p.color,
                                  fontSize: 11,
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                {busy ? '⏳ Loading MP4...' : `📲 ${p.label}`}
                              </button>
                            </NativeMp4ShareSlot>
                          );
                        })}
                        <NativeMp4ShareSlot
                          file={isReadyInRam ? cachedMp4FilesRef.current[b.id] : null}
                          enabled={isReadyInRam && Boolean(cachedMp4FilesRef.current[b.id])}
                          filesOnly={false}
                          title={`@${b.creatorUsername} on VibeLoop TV`}
                          text={`${b.caption}\n🎬 @${b.creatorUsername} on VibeLoop`}
                          clipboardText={`${b.caption}\n🎬 @${b.creatorUsername} on VibeLoop`}
                          tooltip="Attach MP4 video file directly via your device Share Sheet to any installed app"
                          onShareOpened={({ fileName }) => {
                            setReadyVideoShare(null);
                            notify(`OS Share Sheet opened ("${fileName}") — choose any app to attach the MP4 video!`);
                            fetch('/api/v1/feed', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                action: 'share_video',
                                videoId: b.id,
                                platform: 'os_share_live_hub_mp4',
                              }),
                            }).catch(() => {});
                          }}
                          onFallback={() => shareRecordedBroadcast(b, 'whatsapp', true)}
                        >
                          <button
                            type="button"
                            onClick={() => shareRecordedBroadcast(b, 'whatsapp', true)}
                            title="Attach MP4 video file directly via your device Share Sheet to any installed app"
                            style={{
                              padding: '5px 10px',
                              borderRadius: 999,
                              background: 'rgba(116, 102, 245, 0.18)',
                              border: '1px solid rgba(116, 102, 245, 0.5)',
                              color: '#C4B5FD',
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            📤 Attach MP4 (OS Share)
                          </button>
                        </NativeMp4ShareSlot>
                      </div>

                      {readyVideoShare && readyVideoShare.clip.id === b.id && (
                        <NativeMp4ShareSlot
                          file={readyVideoShare.file}
                          enabled={true}
                          filesOnly={
                            readyVideoShare.platform === 'whatsapp' || readyVideoShare.platform === 'messenger'
                          }
                          title={`@${b.creatorUsername} on VibeLoop TV`}
                          text={`${b.caption}\n🎬 @${b.creatorUsername} on VibeLoop`}
                          clipboardText={`${b.caption}\n🎬 @${b.creatorUsername} on VibeLoop`}
                          wrapperStyle={{ display: 'block', width: '100%' }}
                          onShareOpened={({ fileName }) => {
                            const plat = readyVideoShare.platform;
                            notify(
                              `OS Share Sheet opened ("${fileName}") — select ${plat.charAt(0).toUpperCase() + plat.slice(1)}!`
                            );
                            fetch('/api/v1/feed', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                action: 'share_video',
                                videoId: b.id,
                                platform: `${plat}_live_hub_mp4`,
                              }),
                            }).catch(() => {});
                          }}
                          onShareResolved={() => setReadyVideoShare(null)}
                        >
                          <button
                            type="button"
                            onClick={async () => {
                              const { file, platform } = readyVideoShare;
                              const cap = `${b.caption}\n🎬 @${b.creatorUsername} on VibeLoop`;
                              const res = await tryMainWindowMp4Share({
                                file,
                                filesOnly: platform === 'whatsapp' || platform === 'messenger',
                                title: `@${b.creatorUsername} on VibeLoop TV`,
                                text: cap,
                              });
                              if (res === 'SHARED_OR_OPENED') {
                                notify(
                                  `OS Share Sheet opened — select ${platform.charAt(0).toUpperCase() + platform.slice(1)}!`
                                );
                              }
                            }}
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: 10,
                              border: '1.5px solid #25D366',
                              background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                              color: '#07130B',
                              fontSize: 12.5,
                              fontWeight: 900,
                              cursor: 'pointer',
                              boxShadow: '0 6px 18px rgba(37, 211, 102, 0.35)',
                            }}
                          >
                            🎬 Video MP4 Ready ({(readyVideoShare.file.size / 1048576).toFixed(1)} MB) — Click to Attach Video to {readyVideoShare.platform.charAt(0).toUpperCase() + readyVideoShare.platform.slice(1)}!
                          </button>
                        </NativeMp4ShareSlot>
                      )}

                      {/* Framed Share Studio + Download MP4 + Copy Link */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, paddingTop: 2 }}>
                        <Link
                          href={`/?v=${encodeURIComponent(b.id)}&share=1`}
                          style={{
                            padding: '6px 11px',
                            borderRadius: 8,
                            background: '#7466F5',
                            color: '#FFFFFF',
                            fontSize: 11.5,
                            fontWeight: 800,
                            textDecoration: 'none',
                          }}
                        >
                          🖼 Framed Share Studio →
                        </Link>
                        {b.videoUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              const dlName = `VibeLoop-TV-@${b.creatorUsername}-${b.id}.mp4`;
                              triggerInstantMp4Download(b.shareMp4Url || b.videoUrl, dlName);
                              notify(`Downloading "${dlName}"!`);
                            }}
                            style={{
                              padding: '6px 11px',
                              borderRadius: 8,
                              border: '1px solid #3F3F46',
                              background: '#1C2030',
                              color: '#E4E4E7',
                              fontSize: 11.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            ⬇ Download MP4
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setEmailInvitePreset({
                              inviteKind: 'video_watch',
                              entityTitle: String(b.caption || 'Recorded TV Broadcast').slice(0, 90),
                              targetPath: `/v/${encodeURIComponent(b.id)}`,
                              entityId: b.id,
                              coverImageUrl: `/api/v1/og/${encodeURIComponent(b.id)}`,
                              senderUsername: b.creatorUsername,
                              senderDisplayName: `@${b.creatorUsername}`,
                            })
                          }
                          style={{
                            padding: '6px 11px',
                            borderRadius: 8,
                            border: '1px solid rgba(56,189,248,0.5)',
                            background: 'rgba(56,189,248,0.14)',
                            color: '#7DD3FC',
                            fontSize: 11.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          ✉️ Email Invite
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const url = `${shareOrigin}/v/${encodeURIComponent(b.id)}`;
                            navigator.clipboard?.writeText(url).catch(() => {});
                            notify('Broadcast player link copied!');
                          }}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: '1px solid #34394C',
                            background: '#10131D',
                            color: '#A8AEC2',
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          🔗 Copy Link
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {recentRooms.length > 0 && (
            <div
              style={{
                padding: 20,
                borderRadius: 20,
                background: '#1C2030',
                border: '1px solid #34394C',
              }}
            >
              <h3 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 800, color: '#D4D4D8' }}>
                🗂 Recent Broadcast Studios
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {recentRooms.slice(0, 5).map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: '#282D40',
                      fontSize: 12,
                      gap: 8,
                    }}
                  >
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 210 }}>
                      <strong style={{ color: '#FAFAFA' }}>{r.title}</strong>
                      <div style={{ fontSize: 11, color: '#8B91A8' }}>
                        @{r.hostUsername} • {r.status.toUpperCase()}
                      </div>
                    </div>
                    {r.publishedVideoId ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link
                          href={`/?v=${r.publishedVideoId}`}
                          style={{
                            padding: '5px 9px',
                            borderRadius: 8,
                            background: 'rgba(116, 102, 245,0.15)',
                            color: '#9D95FF',
                            textDecoration: 'none',
                            fontWeight: 800,
                            fontSize: 11,
                          }}
                        >
                          ▶ Watch
                        </Link>
                        <Link
                          href={`/?v=${r.publishedVideoId}&share=1`}
                          style={{
                            padding: '5px 9px',
                            borderRadius: 8,
                            background: 'rgba(37, 211, 102, 0.16)',
                            border: '1px solid rgba(37, 211, 102, 0.45)',
                            color: '#86EFAC',
                            textDecoration: 'none',
                            fontWeight: 800,
                            fontSize: 11,
                          }}
                        >
                          📲 Share
                        </Link>
                      </div>
                    ) : (
                      <Link
                        href={`/live/${r.id}?role=host`}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 8,
                          background: '#34394C',
                          color: '#E4E4E7',
                          textDecoration: 'none',
                          fontWeight: 700,
                          fontSize: 11,
                        }}
                      >
                        Reopen
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <SocialVideoPublisherModal
        context={socialPublisherCtx}
        onClose={() => setSocialPublisherCtx(null)}
        onNotify={notify}
      />

      <EmailInviteModal
        open={Boolean(emailInvitePreset)}
        preset={emailInvitePreset}
        onClose={() => setEmailInvitePreset(null)}
        onNotify={notify}
      />

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            padding: '11px 16px',
            borderRadius: 12,
            background: '#181C2A',
            border: '1px solid #7466F5',
            color: '#FAFAFA',
            fontSize: 12.5,
            fontWeight: 800,
            boxShadow: '0 14px 34px rgba(0,0,0,0.55)',
            zIndex: 90,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
