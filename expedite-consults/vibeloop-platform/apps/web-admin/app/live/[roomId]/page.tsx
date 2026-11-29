'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  computeLiveTvSlotRects,
  LIVE_TV_BADGES,
  LIVE_TV_LAYOUTS,
  normalizeLowerThird,
} from '@vibeloop/shared';
import { uploadMediaFile } from '@/lib/upload-media-client';
import { NativeMp4ShareSlot, tryMainWindowMp4Share } from '../../components/NativeMp4ShareSlot';
import {
  launchDesktopSocialVideoFlow,
  SocialVideoPublisherModal,
  type SocialVideoShareContext,
} from '../../components/SocialVideoPublisherModal';
import { EmailInviteModal, type EmailInvitePreset } from '../../components/EmailInviteStudio';
import { ActivityBackgroundBar } from '../../components/PlatformBackgroundPicker';
import { PresentationStudioPanel } from '../../components/PresentationStudioPanel';
import {
  drawImageCover,
  usePlatformBackground,
  VirtualCameraCompositor,
} from '@/lib/platform-backgrounds';
import {
  drawSlideWithAnnotations,
  ensureHighDpiPdfSlideCanvas,
  type LaserPointerState,
} from '@/lib/presentation-engine';
import type {
  LiveRoomPresentationState,
  StoredEducationMaterial,
  StoredSlideDeck,
} from '@/lib/server-db';

function formatTvClock(sec: number): string {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

function makeDeterministicHostPeerId(roomId: string): string {
  const clean = String(roomId || 'studio')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-');
  return `noctis-vl-tv-host-${clean}`;
}

/**
 * Draws a <video> centered inside `box` using `object-fit: contain` so zero faces/foreheads are cropped.
 */
function drawVideoCenteredUncropped(
  ctx: CanvasRenderingContext2D,
  sourceEl: HTMLVideoElement | HTMLCanvasElement | null,
  box: { x: number; y: number; width: number; height: number },
  mirrorHorizontal = false,
  backdropImg: HTMLImageElement | null = null
) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.width, box.height, 14);
  ctx.clip();

  ctx.fillStyle = backdropImg ? '#030E24' : '#07090E';
  ctx.fillRect(box.x, box.y, box.width, box.height);
  if (backdropImg && backdropImg.complete && backdropImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    drawImageCover(ctx, backdropImg, box, 'cover');
    ctx.restore();
  }

  let vw = 0;
  let vh = 0;
  let ready = false;
  if (sourceEl && typeof (sourceEl as HTMLVideoElement).videoWidth === 'number') {
    const vid = sourceEl as HTMLVideoElement;
    vw = vid.videoWidth;
    vh = vid.videoHeight;
    ready = vid.readyState >= 2 && vw > 0 && vh > 0;
  } else if (sourceEl) {
    const cnv = sourceEl as HTMLCanvasElement;
    vw = cnv.width;
    vh = cnv.height;
    ready = vw > 0 && vh > 0;
  }

  if (sourceEl && ready) {
    const scale = Math.min(box.width / vw, box.height / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    const dx = box.x + (box.width - dw) / 2;
    const dy = box.y + (box.height - dh) / 2;

    if (mirrorHorizontal) {
      ctx.save();
      ctx.translate(dx + dw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(sourceEl, 0, 0, dw, dh);
      ctx.restore();
    } else {
      ctx.drawImage(sourceEl, dx, dy, dw, dh);
    }
  }

  ctx.restore();
}

export default function LiveTvRoomStudioPage() {
  const params = useParams<{ roomId: string }>();
  const router = useRouter();
  const roomId = decodeURIComponent(String(params?.roomId || 'tv-live'));

  const [role, setRole] = useState<'host' | 'guest' | 'viewer'>('host');
  const [roleReady, setRoleReady] = useState(false);
  const [peerId] = useState(
    () => 'peer-' + Math.random().toString(36).slice(2, 9) + '-' + Date.now().toString(36).slice(-4)
  );

  const [session, setSession] = useState<any>({ authenticated: false, profile: null });
  const [socialPublisherCtx, setSocialPublisherCtx] = useState<SocialVideoShareContext | null>(null);
  const [room, setRoom] = useState<any>(() => ({
    id: roomId,
    title: 'Live News Conference & Exclusive Interview',
    status: 'rehearsal',
    layout: 'split_interview',
    hostUsername: 'studio_anchor',
    hostDisplayName: 'Studio Anchor',
    lowerThird: normalizeLowerThird({}),
    featuredQuestionId: null,
    featuredQuestion: null,
    featuredCommentId: null,
    featuredComment: null,
    participants: [],
    comments: [],
    questions: [
      {
        id: 'q-welcome',
        authorName: 'Press Desk',
        organization: 'VibeLoop Newsroom',
        text: 'Welcome to the broadcast! What is the headline takeaway for viewers tuning in today?',
        createdAt: new Date().toISOString(),
      },
    ],
  }));
  const [toast, setToast] = useState<string | null>(null);
  const [p2pStatus, setP2pStatus] = useState<'connecting' | 'ready' | 'fallback'>('connecting');

  // Speaker Identity & Media State
  const [displayName, setDisplayName] = useState('');
  const [titleRole, setTitleRole] = useState('Host / Anchor');
  const [joinedStudio, setJoinedStudio] = useState(false);
  const [camEnabled, setCamEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const audioOnlyModeRef = useRef(false);
  const [screenSharing, setScreenSharing] = useState(false);

  // Optional Press Clip / Evidence Video inside Control Room (Supports Pause -> Comment -> Continue to End!)
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [clipName, setClipName] = useState<string>('');
  const [clipPaused, setClipPaused] = useState(true);
  const [clipElapsed, setClipElapsed] = useState(0);
  const [clipTotal, setClipTotal] = useState(0);
  const [clipEnded, setClipEnded] = useState(false);

  // Host Lower-Third & Ticker Live Drafts
  const [ltBadge, setLtBadge] = useState('LIVE INTERVIEW');
  const [ltHeadline, setLtHeadline] = useState('Live News Conference & Exclusive Interview');
  const [ltSubline, setLtSubline] = useState('Live Guest Dial-In • Open Press & Audience Q&A');
  const [ltShow, setLtShow] = useState(true);
  const [tickerShow, setTickerShow] = useState(true);
  const [tickerText, setTickerText] = useState(
    'LIVE ON VIBELOOP TV • Remote guests join via 1-click studio link • Submit live press questions in real time'
  );
  const graphicsHydratedRef = useRef(false);

  // Live Comments & Press Q&A State
  const [discussionTab, setDiscussionTab] = useState<'comments' | 'qa'>('comments');
  const [liveCommentAuthor, setLiveCommentAuthor] = useState('');
  const [liveCommentText, setLiveCommentText] = useState('');
  const [liveCommentReplyTo, setLiveCommentReplyTo] = useState<{ id: string; authorName: string } | null>(null);
  const [tagActiveSlide, setTagActiveSlide] = useState(true);
  const [qaAuthor, setQaAuthor] = useState('');
  const [qaOrg, setQaOrg] = useState('Press / Audience');
  const [qaText, setQaText] = useState('');

  // Live Broadcast Recording & Publishing (Up to 4 Hours / 14,400s)
  const [isRecordingBroadcast, setIsRecordingBroadcast] = useState(false);
  const [broadcastSeconds, setBroadcastSeconds] = useState(0);
  const [diskBytesWritten, setDiskBytesWritten] = useState(0);
  const [publishingBroadcast, setPublishingBroadcast] = useState(false);
  const [publishedVideoId, setPublishedVideoId] = useState<string | null>(null);
  const [publishedVideoUrl, setPublishedVideoUrl] = useState<string | null>(null);
  const [recordedBroadcastFile, setRecordedBroadcastFile] = useState<File | null>(null);
  const [localDownloadUrl, setLocalDownloadUrl] = useState<string | null>(null);

  // Connected P2P Remote Guests & Viewers
  const [p2pGuests, setP2pGuests] = useState<
    Record<
      string,
      {
        peerId: string;
        displayName: string;
        titleRole: string;
        admitted: boolean;
        cameraEnabled: boolean;
        micEnabled: boolean;
      }
    >
  >({});
  const [remotePeerIds, setRemotePeerIds] = useState<string[]>([]);
  const [viewerProgramConnected, setViewerProgramConnected] = useState(false);
  const [hostSessionActive, setHostSessionActive] = useState(false);
  const [studioClock, setStudioClock] = useState('');
  const [meetingExited, setMeetingExited] = useState<
    null | 'left_by_self' | 'closed_by_host' | 'ended_for_all' | 'removed_by_host'
  >(null);
  const [showExitConfirmModal, setShowExitConfirmModal] = useState(false);
  const [closingMeeting, setClosingMeeting] = useState(false);

  // Refs for Media, Canvas Compositor, Audio Mixer & PeerJS
  const hiddenMediaRackRef = useRef<HTMLDivElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const greenRoomVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const clipVideoRef = useRef<HTMLVideoElement | null>(null);
  const viewerVideoRef = useRef<HTMLVideoElement | null>(null);
  const programCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const guestReturnCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const guestReturnVideoTrackRef = useRef<MediaStreamTrack | null>(null);
  const slideCompositorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageSlideImgsCacheRef = useRef<Record<string, HTMLImageElement>>({});

  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamsRef = useRef<Record<string, MediaStream>>({});
  const remoteVideoElsRef = useRef<Record<string, HTMLVideoElement>>({});
  const remoteAudioElsRef = useRef<Record<string, HTMLAudioElement>>({});
  const remoteAudioNodesRef = useRef<Record<string, MediaStreamAudioSourceNode>>({});
  const speakerMonitorGainRefs = useRef<Record<string, GainNode>>({});
  const routedGuestAudioPairsRef = useRef<Set<string>>(new Set());

  const [greenRoomMicLevel, setGreenRoomMicLevel] = useState(0);
  const [urlHostHint, setUrlHostHint] = useState('');
  const [presentation, setPresentation] = useState<LiveRoomPresentationState>(() => ({
    roomId,
    presentingActive: false,
    allowGuestPresent: true,
    presenterRole: 'host',
    presenterName: 'Presenter',
    activeDeck: null,
    currentSlideIndex: 0,
    slideLayoutMode: 'slide_cinema',
    viewFitMode: 'auto',
    zoom: 1,
    panX: 0.5,
    panY: 0,
    strokesBySlide: {},
    updatedAt: new Date().toISOString(),
  }));
  const presentationRef = useRef<LiveRoomPresentationState>(presentation);
  presentationRef.current = presentation;
  const [savedDecks, setSavedDecks] = useState<StoredSlideDeck[]>([]);
  const [materials, setMaterials] = useState<StoredEducationMaterial[]>([]);
  const [laser, setLaser] = useState<LaserPointerState | null>(null);
  const laserRef = useRef<LaserPointerState | null>(null);
  laserRef.current = laser;

  const programStageWrapRef = useRef<HTMLDivElement | null>(null);
  const projectorWinRef = useRef<Window | null>(null);
  const projectorTrackCleanupRef = useRef<(() => void) | null>(null);
  const [projectorActive, setProjectorActive] = useState(false);
  const [stageFullscreen, setStageFullscreen] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterAudioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const perGuestAudioDestsRef = useRef<Record<string, MediaStreamAudioDestinationNode>>({});
  const clipAudioConnectedRef = useRef(false);

  const peerInstanceRef = useRef<any>(null);
  const hostDataConnsRef = useRef<Record<string, any>>({});
  const guestToHostConnRef = useRef<any>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamFileNameRef = useRef<string | null>(null);
  const localChunksRef = useRef<BlobPart[]>([]);
  const chunkUploadsRef = useRef<Promise<any>[]>([]);
  const broadcastTimerRef = useRef<any>(null);
  const roomRef = useRef<any>(room);
  const p2pRoomSyncedRef = useRef(false);
  const joinedAtMsRef = useRef<number>(Date.now());
  const closingRoomRef = useRef(false);
  const p2pGuestsRef = useRef<typeof p2pGuests>({});
  const guestLiveMetaRef = useRef({
    displayName: displayName || 'Special Guest',
    titleRole: titleRole || 'Live Guest',
    cameraEnabled: camEnabled,
    micEnabled: micEnabled,
  });
  guestLiveMetaRef.current = {
    displayName: displayName || 'Special Guest',
    titleRole: titleRole || 'Live Guest',
    cameraEnabled: camEnabled,
    micEnabled: micEnabled,
  };
  const [emailInvitePreset, setEmailInvitePreset] = useState<EmailInvitePreset | null>(null);
  const { bgState, activeImageUrl } = usePlatformBackground();
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const virtualCamRef = useRef<VirtualCameraCompositor | null>(null);
  const [virtualCamReady, setVirtualCamReady] = useState(false);

  useEffect(() => {
    if (!activeImageUrl) {
      bgImgRef.current = null;
      virtualCamRef.current?.setBackgroundImage(null);
      return;
    }
    virtualCamRef.current?.setBackgroundImage(activeImageUrl);
    const img = new Image();
    if (!activeImageUrl.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      bgImgRef.current = img;
    };
    img.onerror = () => {
      if (activeImageUrl.startsWith('data:')) return;
      const retry = new Image();
      retry.onload = () => {
        bgImgRef.current = retry;
      };
      retry.src = activeImageUrl;
    };
    img.src = activeImageUrl;
  }, [activeImageUrl]);

  useEffect(() => {
    if (!bgState.virtualCamEnabled || !activeImageUrl || !camEnabled || !localVideoRef.current) {
      if (virtualCamRef.current) {
        virtualCamRef.current.stop();
        virtualCamRef.current = null;
      }
      setVirtualCamReady(false);
      return;
    }
    if (virtualCamRef.current) {
      virtualCamRef.current.setBackgroundImage(activeImageUrl);
      setVirtualCamReady(true);
      return;
    }
    const comp = new VirtualCameraCompositor(1280, 720);
    virtualCamRef.current = comp;
    comp.start(localVideoRef.current, activeImageUrl).then((ok) => {
      if (virtualCamRef.current === comp) setVirtualCamReady(ok);
    });
  }, [bgState.virtualCamEnabled, activeImageUrl, camEnabled]);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  const prevAdmittedCountRef = useRef(0);

  useEffect(() => {
    p2pGuestsRef.current = p2pGuests;
    if (role === 'host' && roomRef.current) {
      const liveRoster = Object.values(p2pGuests)
        .filter((g) => g.admitted)
        .map((g) => ({
          id: g.peerId,
          role: 'guest',
          displayName: g.displayName,
          title: g.titleRole,
        }));
      const prevCount = prevAdmittedCountRef.current;
      prevAdmittedCountRef.current = liveRoster.length;

      let nextLayout = roomRef.current.layout || 'split_interview';
      if (liveRoster.length > prevCount) {
        if (liveRoster.length >= 2 && (nextLayout === 'split_interview' || nextLayout === 'anchor_solo')) {
          nextLayout = 'panel_grid';
          setRoom((r: any) => (r ? { ...r, layout: 'panel_grid' } : r));
          roomRef.current = { ...roomRef.current, layout: 'panel_grid' };
        } else if (liveRoster.length === 1 && nextLayout === 'anchor_solo') {
          nextLayout = 'split_interview';
          setRoom((r: any) => (r ? { ...r, layout: 'split_interview' } : r));
          roomRef.current = { ...roomRef.current, layout: 'split_interview' };
        }
      }

      const featuredQuestion = roomRef.current.featuredQuestionId
        ? (roomRef.current.questions || []).find(
            (q: any) => q.id === roomRef.current.featuredQuestionId
          ) || null
        : null;
      const packet = {
        type: 'room_sync',
        room: {
          ...roomRef.current,
          layout: nextLayout,
          participants: liveRoster,
          featuredQuestion,
        },
      };
      Object.values(hostDataConnsRef.current).forEach((conn: any) => {
        try {
          if (conn?.open) conn.send(packet);
        } catch {}
      });
    }
  }, [p2pGuests, role]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Live Studio Clock + Client Origin for Television Standby & Control Room
  const [shareOrigin, setShareOrigin] = useState('https://noctis.social');
  useEffect(() => {
    const raw = window.location.origin;
    if (raw && !raw.includes('localhost') && !raw.includes('127.0.0.1')) {
      setShareOrigin(raw);
    }
    const tick = () =>
      setStudioClock(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const switchStudioRole = useCallback((nextRole: 'host' | 'guest' | 'viewer') => {
    setRole(nextRole);
    if (typeof window !== 'undefined') {
      try {
        const u = new URL(window.location.href);
        u.searchParams.set('role', nextRole);
        window.history.replaceState(null, '', `${u.pathname}${u.search}${u.hash}`);
      } catch {}
    }
    if (nextRole === 'host') {
      setHostSessionActive(true);
      setTitleRole('Host / Anchor');
      setJoinedStudio(true);
    } else if (nextRole === 'guest') {
      setJoinedStudio(false);
    } else {
      setJoinedStudio(true);
    }
  }, []);

  // 1. Hydrate URL query role & initial broadcast title/badge/layout + user session
  useEffect(() => {
    const applyUrlRoleAndMeta = () => {
      const paramsObj = new URLSearchParams(window.location.search);
      const r = paramsObj.get('role');
      const urlTitle = paramsObj.get('title');
      const urlBadge = paramsObj.get('badge');
      const urlLayout = paramsObj.get('layout');
      const urlHost = paramsObj.get('host');
      const urlMode = paramsObj.get('mode');
      const urlGuestName = paramsObj.get('guestName');
      const urlClipUrl = paramsObj.get('clipUrl');
      const urlClipName = paramsObj.get('clipName');
      if (urlHost) setUrlHostHint(urlHost.replace(/^@/, ''));
      if (urlGuestName) setDisplayName(urlGuestName);
      if (urlClipUrl) {
        setClipUrl(urlClipUrl);
        setClipName(urlClipName || urlTitle || 'Featured Broadcast Clip');
        setClipPaused(false);
        setClipEnded(false);
      }
      if (urlMode === 'audio') {
        audioOnlyModeRef.current = true;
        setCamEnabled(false);
      } else if (urlMode === 'video') {
        audioOnlyModeRef.current = false;
        setCamEnabled(true);
      }

      if (urlTitle || urlBadge || urlLayout) {
        graphicsHydratedRef.current = true;
        const nextBadge = urlBadge || 'LIVE INTERVIEW';
        const nextTitle = urlTitle || 'Live News Conference & Exclusive Interview';
        const nextLayout =
          urlLayout &&
          [
            'split_interview',
            'anchor_solo',
            'panel_grid',
            'screen_news_desk',
            'slide_fullscreen',
            'slide_cinema',
          ].includes(urlLayout)
            ? urlLayout
            : 'split_interview';
        setLtBadge(nextBadge);
        setLtHeadline(nextTitle);
        setRoom((prev: any) => ({
          ...prev,
          ...(urlHost ? { hostUsername: urlHost.replace(/^@/, '') } : {}),
          title: nextTitle,
          layout: nextLayout,
          lowerThird: normalizeLowerThird({
            ...prev.lowerThird,
            badge: nextBadge,
            headline: nextTitle,
          }),
        }));
      }

      if (r === 'guest') {
        setRole('guest');
        setTitleRole('Special Guest');
      } else if (r === 'viewer') {
        setRole('viewer');
        setTitleRole('Audience / Press');
      } else {
        setRole('host');
        setHostSessionActive(true);
        setTitleRole('Host / Anchor');
      }
      setRoleReady(true);
    };

    applyUrlRoleAndMeta();
    window.addEventListener('popstate', applyUrlRoleAndMeta);

    fetch('/api/v1/auth')
      .then((res) => res.json())
      .then((d) => {
        setSession(d);
        if (d?.profile) {
          setDisplayName((prev) => prev || d.profile.displayName || `@${d.profile.username}`);
          setQaAuthor((prev) => prev || `@${d.profile.username}`);
        }
      })
      .catch(() => {});

    // Automatically resolve & load the clicked video into the Right-Side TV Studio Screen Monitor
    // when roomId is e.g. "tv-vid-starter-01" or matches a feed video or LIVE Hub channel!
    const spInit = new URLSearchParams(window.location.search);
    if (!spInit.get('clipUrl')) {
      const SLUG_TO_VIDEO: Record<string, { url: string; name: string }> = {
        'keynote-stage': { url: 'https://assets.mixkit.co/videos/40031/40031-720.mp4', name: 'Afrobeats & Neon Studio Live Choreography Showcase' },
        'creator-townhall': { url: 'https://assets.mixkit.co/videos/48883/48883-720.mp4', name: 'Street Trivia Live & Real-Time Viewer Q&A Challenge' },
        'noctis-ai-lab': { url: 'https://assets.mixkit.co/videos/308/308-720.mp4', name: 'Building Autonomous AI Voice Agents & Dual-Screen Studio' },
        'cloud-sec-desk': { url: 'https://assets.mixkit.co/videos/1222/1222-720.mp4', name: 'Zero-Trust Edge Infrastructure & Live DevSecOps Audit' },
        'executive-briefing': { url: 'https://assets.mixkit.co/videos/41576/41576-720.mp4', name: 'Executive Press Briefing: Scaling Creator Commerce' },
        'series-a-desk': { url: 'https://assets.mixkit.co/videos/39878/39878-720.mp4', name: 'Founder Pitch Deck Teardowns & Capital Markets Outlook' },
        'podcast-stage': { url: 'https://assets.mixkit.co/videos/48884/48884-720.mp4', name: 'The Creator Signal Live Video Podcast' },
        'chef-kenji-kitchen': { url: 'https://assets.mixkit.co/videos/42466/42466-720.mp4', name: 'Live Kitchen Service: High-Heat Wok Chili Garlic Noodles' },
        'late-night-grill': { url: 'https://assets.mixkit.co/videos/42465/42465-720.mp4', name: 'Late-Night Smash Burger & Espresso Barista Session' },
        'nora-design-crit': { url: 'https://assets.mixkit.co/videos/34487/34487-720.mp4', name: 'Live UI/UX Product Critique: Spatial Typography' },
        'cinema-vfx-room': { url: 'https://media.w3.org/2010/05/sintel/trailer.mp4', name: 'Sintel 4K Open Cinema Color Grading Breakdown' },
        'midnight-dj-arena': { url: 'https://assets.mixkit.co/videos/4344/4344-720.mp4', name: 'Live Midnight Club DJ Set & Spatial Bass Mastering' },
        'street-cypher-live': { url: 'https://assets.mixkit.co/videos/40032/40032-720.mp4', name: 'Freestyle Street Dance Battle & Live Beat-Making Session' },
      };
      if (SLUG_TO_VIDEO[roomId]) {
        setClipUrl(SLUG_TO_VIDEO[roomId].url);
        setClipName(SLUG_TO_VIDEO[roomId].name);
        setClipPaused(false);
        setClipEnded(false);
      } else {
        const candidateVidId = roomId.startsWith('tv-') ? roomId.slice(3) : roomId;
        const urlHeadline = (spInit.get('title') || '').trim().toLowerCase();
        fetch('/api/v1/feed?limit=50', { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : null))
          .then((feedJson) => {
            const items: any[] = Array.isArray(feedJson?.items) ? feedJson.items : [];
            const matched =
              items.find((v) => v.id === candidateVidId || v.id === roomId) ||
              (urlHeadline
                ? items.find((v) =>
                    String(v.caption || '')
                      .toLowerCase()
                      .includes(urlHeadline.slice(0, 24))
                  )
                : null) ||
              items[0];
            if (matched && (matched.shareMp4Url || matched.videoUrl)) {
              setClipUrl((prev) => prev || matched.shareMp4Url || matched.videoUrl);
              setClipName((prev) => prev || String(matched.caption || 'Featured Broadcast').slice(0, 64));
              setClipPaused(false);
              setClipEnded(false);
            }
          })
          .catch(() => {});
      }
    }

    return () => window.removeEventListener('popstate', applyUrlRoleAndMeta);
  }, [roomId]);

  // Auto-play clipVideoRef whenever clipUrl is loaded so it immediately displays inside the Right-Side TV Monitor!
  useEffect(() => {
    const el = clipVideoRef.current;
    if (!el || !clipUrl) return;
    el.muted = false;
    el.loop = true;
    const tryPlayClip = () => {
      el.play()
        .then(() => {
          setClipPaused(false);
          setClipEnded(false);
        })
        .catch(() => {
          // If browser blocks unmuted autoplay before gesture, start muted so the video still displays immediately on the TV screen!
          el.muted = true;
          el.play()
            .then(() => {
              setClipPaused(false);
              setClipEnded(false);
            })
            .catch(() => {});
        });
    };
    tryPlayClip();
  }, [clipUrl]);

  // Hydrate Room Slide Decks, Active Presentation State & Course Materials
  useEffect(() => {
    if (!roomId) return;
    const urlDeckId =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('deckId')
        : null;
    fetch(`/api/v1/presentations?roomId=${encodeURIComponent(roomId)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (d) => {
        if (!d) return;
        if (Array.isArray(d.decks)) setSavedDecks(d.decks);
        if (Array.isArray(d.materials)) setMaterials(d.materials);

        if (d.presentation && d.presentation.activeDeck) {
          const upgraded: LiveRoomPresentationState =
            !d.presentation.viewFitMode &&
            d.presentation.slideLayoutMode === 'screen_news_desk'
              ? {
                  ...d.presentation,
                  slideLayoutMode: 'slide_cinema',
                  viewFitMode: 'auto',
                  zoom: d.presentation.zoom || 1,
                  panX: d.presentation.panX ?? 0.5,
                  panY: d.presentation.panY ?? 0,
                }
              : d.presentation;
          setPresentation(upgraded);
          presentationRef.current = upgraded;
        } else if (urlDeckId) {
          const deckRes = await fetch(
            `/api/v1/presentations?deckId=${encodeURIComponent(urlDeckId)}`,
            { cache: 'no-store' }
          )
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null);
          if (deckRes?.deck) {
            const hydrated: LiveRoomPresentationState = {
              roomId,
              presentingActive: true,
              allowGuestPresent: true,
              presenterRole: 'host',
              presenterName: deckRes.deck.ownerName || 'Presenter',
              activeDeck: deckRes.deck,
              currentSlideIndex: 0,
              slideLayoutMode: 'slide_cinema',
              viewFitMode: 'auto',
              zoom: 1,
              panX: 0.5,
              panY: 0,
              strokesBySlide: {},
              updatedAt: new Date().toISOString(),
            };
            setPresentation(hydrated);
            presentationRef.current = hydrated;
          }
        } else if (d.presentation) {
          setPresentation(d.presentation);
          presentationRef.current = d.presentation;
        }
      })
      .catch(() => {});
  }, [roomId]);

  // Global user-gesture audio unlocker so Guests #5..#16 are always audible across Chrome, Safari & mobile browsers
  useEffect(() => {
    const unlockAllAudio = () => {
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      for (const [remId, audEl] of Object.entries(remoteAudioElsRef.current)) {
        if (audEl && audEl.paused) {
          audEl
            .play()
            .then(() => {
              const g = speakerMonitorGainRefs.current[`peer-${remId}`];
              if (g) g.gain.value = 0;
            })
            .catch(() => {});
        }
      }
    };
    window.addEventListener('pointerdown', unlockAllAudio, { passive: true });
    window.addEventListener('keydown', unlockAllAudio, { passive: true });
    window.addEventListener('touchstart', unlockAllAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAllAudio);
      window.removeEventListener('keydown', unlockAllAudio);
      window.removeEventListener('touchstart', unlockAllAudio);
    };
  }, []);

  // 2. Master Web Audio Mixer for Host Broadcast, Recording & 16-Speaker Output Bus
  const ensureMasterAudioMixer = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const dest = ctx.createMediaStreamDestination();
      audioCtxRef.current = ctx;
      masterAudioDestRef.current = dest;
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return { ctx: audioCtxRef.current, dest: masterAudioDestRef.current! };
  }, []);

  const connectStreamAudioToMaster = useCallback(
    (key: string, stream: MediaStream | null, enableSpeakerFallback = false) => {
      if (!stream || stream.getAudioTracks().length === 0) return null;
      const mixer = ensureMasterAudioMixer();
      if (!mixer) return null;
      if (remoteAudioNodesRef.current[key]) {
        try {
          remoteAudioNodesRef.current[key].disconnect();
        } catch {}
      }
      if (speakerMonitorGainRefs.current[key]) {
        try {
          speakerMonitorGainRefs.current[key].disconnect();
        } catch {}
        delete speakerMonitorGainRefs.current[key];
      }
      try {
        const src = mixer.ctx.createMediaStreamSource(stream);
        src.connect(mixer.dest);
        if (enableSpeakerFallback) {
          const monGain = mixer.ctx.createGain();
          monGain.gain.value = 1.0;
          src.connect(monGain);
          monGain.connect(mixer.ctx.destination);
          speakerMonitorGainRefs.current[key] = monGain;
        }
        remoteAudioNodesRef.current[key] = src;
        return src;
      } catch {
        return null;
      }
    },
    [ensureMasterAudioMixer]
  );

  const attachRemoteMediaStream = useCallback(
    (remoteId: string, stream: MediaStream) => {
      remoteStreamsRef.current[remoteId] = stream;

      // 1. Mount MUTED <video> element inside real DOM rack so Chrome/Safari decode all 16 streams without autoplay/background throttling!
      let vidEl = remoteVideoElsRef.current[remoteId];
      if (!vidEl) {
        vidEl = document.createElement('video');
        vidEl.autoplay = true;
        vidEl.playsInline = true;
        vidEl.muted = true;
        vidEl.setAttribute('playsinline', 'true');
        vidEl.setAttribute('muted', 'true');
        vidEl.style.width = '2px';
        vidEl.style.height = '2px';
        if (hiddenMediaRackRef.current) {
          hiddenMediaRackRef.current.appendChild(vidEl);
        }
        remoteVideoElsRef.current[remoteId] = vidEl;
      }
      if (vidEl.srcObject !== stream) {
        vidEl.srcObject = stream;
      }
      vidEl.play().catch(() => {});

      // 2. Dual Audio Bus: WebAudio Speaker Monitor + Dedicated DOM <audio> element so Guests #1..#16 are ALWAYS heard!
      const audioKey = `peer-${remoteId}`;
      const srcNode = connectStreamAudioToMaster(audioKey, stream, true);

      if (stream.getAudioTracks().length > 0) {
        let audEl = remoteAudioElsRef.current[remoteId];
        if (!audEl) {
          audEl = document.createElement('audio');
          audEl.autoplay = true;
          audEl.setAttribute('playsinline', 'true');
          if (hiddenMediaRackRef.current) {
            hiddenMediaRackRef.current.appendChild(audEl);
          }
          remoteAudioElsRef.current[remoteId] = audEl;
        }
        const audioOnlyStream = new MediaStream(stream.getAudioTracks());
        audEl.srcObject = audioOnlyStream;
        audEl.muted = false;
        audEl.volume = 1.0;
        audEl
          .play()
          .then(() => {
            // Native <audio> element is actively playing -> mute WebAudio speaker fallback to prevent double volume
            const mon = speakerMonitorGainRefs.current[audioKey];
            if (mon) mon.gain.value = 0;
          })
          .catch(() => {
            // Browser deferred <audio>.play() -> keep WebAudio speaker monitor active at 1.0 gain so user still hears them!
            const mon = speakerMonitorGainRefs.current[audioKey];
            if (mon) mon.gain.value = 1.0;
          });
      }

      // 3. Dynamically cross-route this guest's mic to all other already-connected guests (deduplicated, echo-free)
      if (remoteId !== 'host-anchor' && srcNode) {
        for (const [otherPeerId, guestDest] of Object.entries(perGuestAudioDestsRef.current)) {
          const pairKey = `${remoteId}->${otherPeerId}`;
          if (otherPeerId !== remoteId && !routedGuestAudioPairsRef.current.has(pairKey)) {
            try {
              srcNode.connect(guestDest);
              routedGuestAudioPairsRef.current.add(pairKey);
            } catch {}
          }
        }
      }
      setRemotePeerIds(Object.keys(remoteStreamsRef.current));
    },
    [connectStreamAudioToMaster]
  );

  // 3. Start Local Camera & Microphone (lightweight 640x360@20fps for guests so 16 simultaneous streams run smoothly!)
  const startLocalCamera = useCallback(async () => {
    if (localStreamRef.current) {
      if (greenRoomVideoRef.current && greenRoomVideoRef.current.srcObject !== localStreamRef.current) {
        greenRoomVideoRef.current.srcObject = localStreamRef.current;
        greenRoomVideoRef.current.play().catch(() => {});
      }
      return localStreamRef.current;
    }

    const createPlaceholderVideoTrack = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 320;
        c.height = 180;
        const cctx = c.getContext('2d');
        if (cctx) {
          cctx.fillStyle = '#030E24';
          cctx.fillRect(0, 0, 320, 180);
        }
        const cs: MediaStream = (c as any).captureStream ? (c as any).captureStream(5) : new MediaStream();
        return cs.getVideoTracks()[0] || null;
      } catch {
        return null;
      }
    };

    const isGuestRole = role === 'guest';
    if (audioOnlyModeRef.current) {
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        setCamEnabled(false);
        guestLiveMetaRef.current.cameraEnabled = false;
        const vt = createPlaceholderVideoTrack();
        if (vt) audioOnly.addTrack(vt);
        localStreamRef.current = audioOnly;
        connectStreamAudioToMaster('local-host', audioOnly, false);
        notify('🎙️ Joined in Audio Consultation Call mode (Microphone active, camera off).');
        return audioOnly;
      } catch {}
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: isGuestRole
          ? { width: { ideal: 640, max: 640 }, height: { ideal: 360, max: 360 }, frameRate: { ideal: 20, max: 24 } }
          : { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 } },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.play().catch(() => {});
      }
      if (greenRoomVideoRef.current) {
        greenRoomVideoRef.current.srcObject = stream;
        greenRoomVideoRef.current.play().catch(() => {});
      }
      connectStreamAudioToMaster('local-host', stream, false);
      return stream;
    } catch {
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        setCamEnabled(false);
        guestLiveMetaRef.current.cameraEnabled = false;
        const vt = createPlaceholderVideoTrack();
        if (vt) audioOnly.addTrack(vt);
        localStreamRef.current = audioOnly;
        connectStreamAudioToMaster('local-host', audioOnly, false);
        notify('Joined with Microphone (camera unavailable — your branded studio card is shown on screen).');
        return audioOnly;
      } catch (err2: any) {
        setCamEnabled(false);
        setMicEnabled(false);
        guestLiveMetaRef.current.cameraEnabled = false;
        guestLiveMetaRef.current.micEnabled = false;
        const dummy = new MediaStream();
        const vt = createPlaceholderVideoTrack();
        if (vt) dummy.addTrack(vt);
        localStreamRef.current = dummy;
        notify('Joined studio without camera/mic (' + (err2?.message || 'permissions blocked') + ')');
        return dummy;
      }
    }
  }, [connectStreamAudioToMaster, notify, role]);

  // Builds a return MediaStream for a specific Guest using ONE shared 854x480@20fps return video track
  // (cloned per guest so Host GPU hardware encoders never saturate at 5–16 guests!) + echo-free mixed audio!
  const buildReturnStreamForGuest = useCallback(
    (excludePeerId: string) => {
      const out = new MediaStream();

      if (
        !guestReturnVideoTrackRef.current ||
        guestReturnVideoTrackRef.current.readyState === 'ended'
      ) {
        if (!guestReturnCanvasRef.current && typeof document !== 'undefined') {
          const rc = document.createElement('canvas');
          rc.width = 854;
          rc.height = 480;
          guestReturnCanvasRef.current = rc;
        }
        const rc = guestReturnCanvasRef.current || programCanvasRef.current;
        if (rc && typeof (rc as any).captureStream === 'function') {
          const cs: MediaStream = (rc as any).captureStream(20);
          guestReturnVideoTrackRef.current = cs.getVideoTracks()[0] || null;
        }
      }

      if (guestReturnVideoTrackRef.current) {
        try {
          out.addTrack(guestReturnVideoTrackRef.current.clone());
        } catch {
          out.addTrack(guestReturnVideoTrackRef.current);
        }
      } else if (localStreamRef.current) {
        const hostVt = localStreamRef.current.getVideoTracks()[0];
        if (hostVt) out.addTrack(hostVt.clone());
      }

      const mixer = ensureMasterAudioMixer();
      if (mixer?.ctx) {
        try {
          const guestDest =
            perGuestAudioDestsRef.current[excludePeerId] ||
            mixer.ctx.createMediaStreamDestination();
          perGuestAudioDestsRef.current[excludePeerId] = guestDest;

          const hostNode =
            remoteAudioNodesRef.current['local-host'] ||
            (localStreamRef.current && localStreamRef.current.getAudioTracks().length > 0
              ? connectStreamAudioToMaster('local-host', localStreamRef.current, false)
              : null);
          const hostPair = `local-host->${excludePeerId}`;
          if (hostNode && !routedGuestAudioPairsRef.current.has(hostPair)) {
            try {
              hostNode.connect(guestDest);
              routedGuestAudioPairsRef.current.add(hostPair);
            } catch {}
          }

          for (const [remId, remStream] of Object.entries(remoteStreamsRef.current)) {
            if (remId === excludePeerId || remId === 'host-anchor') continue;
            const pairKey = `${remId}->${excludePeerId}`;
            if (routedGuestAudioPairsRef.current.has(pairKey)) continue;
            const existingNode =
              remoteAudioNodesRef.current[`peer-${remId}`] ||
              (remStream && remStream.getAudioTracks().length > 0
                ? connectStreamAudioToMaster(`peer-${remId}`, remStream, true)
                : null);
            if (existingNode) {
              try {
                existingNode.connect(guestDest);
                routedGuestAudioPairsRef.current.add(pairKey);
              } catch {}
            }
          }
          const mixedAt = guestDest.stream.getAudioTracks()[0];
          if (mixedAt) out.addTrack(mixedAt);
        } catch {}
      }

      if (out.getAudioTracks().length === 0 && localStreamRef.current) {
        const hostAt = localStreamRef.current.getAudioTracks()[0];
        if (hostAt) out.addTrack(hostAt.clone());
      }
      return out;
    },
    [connectStreamAudioToMaster, ensureMasterAudioMixer]
  );

  // Helper to build the 1280x720 30fps Composited Program Stream + Mixed Audio for Viewers & Guests
  const captureProgramStream = useCallback(() => {
    const out = new MediaStream();
    const canvas = programCanvasRef.current;
    if (canvas && typeof (canvas as any).captureStream === 'function') {
      const cs: MediaStream = (canvas as any).captureStream(30);
      const vt = cs.getVideoTracks()[0];
      if (vt) out.addTrack(vt);
    }
    const mixer = ensureMasterAudioMixer();
    if (mixer?.dest) {
      const at = mixer.dest.stream.getAudioTracks()[0];
      if (at) out.addTrack(at);
    }
    if (out.getAudioTracks().length === 0 && localStreamRef.current) {
      const fallbackAudio = localStreamRef.current.getAudioTracks()[0];
      if (fallbackAudio) out.addTrack(fallbackAudio);
    }
    return out;
  }, [ensureMasterAudioMixer]);

  // Broadcast authoritative Host Room State over all P2P DataChannels
  const broadcastRoomSyncToPeers = useCallback((nextRoomState: any) => {
    if (!nextRoomState) return;
    const featuredQuestion = nextRoomState.featuredQuestionId
      ? (nextRoomState.questions || []).find((q: any) => q.id === nextRoomState.featuredQuestionId) || null
      : null;
    const featuredComment = nextRoomState.featuredCommentId
      ? (nextRoomState.comments || []).find((c: any) => c.id === nextRoomState.featuredCommentId) || null
      : null;
    const liveRoster = Object.values(p2pGuestsRef.current)
      .filter((g) => g.admitted)
      .map((g) => ({
        id: g.peerId,
        role: 'guest',
        displayName: g.displayName,
        title: g.titleRole,
      }));
    const packet = {
      type: 'room_sync',
      room: {
        ...nextRoomState,
        participants: liveRoster.length > 0 ? liveRoster : nextRoomState.participants || [],
        featuredQuestion,
        featuredComment,
      },
    };
    Object.values(hostDataConnsRef.current).forEach((conn: any) => {
      try {
        if (conn?.open) conn.send(packet);
      } catch {}
    });
  }, []);

  const networkRole: 'host' | 'guest' | 'viewer' =
    hostSessionActive && role === 'viewer' ? 'host' : role;

  // Complete hardware & WebRTC teardown so Camera/Mic LEDs turn OFF immediately upon leaving or closing a meeting
  const shutdownLocalMediaAndConnections = useCallback(() => {
    if (broadcastTimerRef.current) {
      clearInterval(broadcastTimerRef.current);
      broadcastTimerRef.current = null;
    }
    if (recorderRef.current) {
      try {
        if (recorderRef.current.state !== 'inactive') {
          recorderRef.current.stop();
        }
      } catch {}
      recorderRef.current = null;
    }
    setIsRecordingBroadcast(false);

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      screenStreamRef.current = null;
    }
    if (screenVideoRef.current) {
      screenVideoRef.current.srcObject = null;
    }
    setScreenSharing(false);

    if (virtualCamRef.current) {
      try {
        virtualCamRef.current.stop();
      } catch {}
      virtualCamRef.current = null;
      setVirtualCamReady(false);
    }

    if (clipVideoRef.current) {
      try {
        clipVideoRef.current.pause();
      } catch {}
    }

    if (viewerVideoRef.current) {
      viewerVideoRef.current.srcObject = null;
    }
    setViewerProgramConnected(false);

    Object.values(remoteStreamsRef.current).forEach((s) => {
      try {
        s.getTracks().forEach((t) => t.stop());
      } catch {}
    });
    remoteStreamsRef.current = {};

    Object.values(remoteVideoElsRef.current).forEach((el) => {
      try {
        el.pause();
        el.srcObject = null;
        el.remove();
      } catch {}
    });
    remoteVideoElsRef.current = {};

    Object.values(remoteAudioElsRef.current).forEach((el) => {
      try {
        el.pause();
        el.srcObject = null;
        el.remove();
      } catch {}
    });
    remoteAudioElsRef.current = {};

    Object.values(speakerMonitorGainRefs.current).forEach((g) => {
      try {
        g.disconnect();
      } catch {}
    });
    speakerMonitorGainRefs.current = {};
    routedGuestAudioPairsRef.current.clear();

    if (guestReturnVideoTrackRef.current) {
      try {
        guestReturnVideoTrackRef.current.stop();
      } catch {}
      guestReturnVideoTrackRef.current = null;
    }

    remoteAudioNodesRef.current = {};
    perGuestAudioDestsRef.current = {};

    setRemotePeerIds([]);
    setP2pGuests({});
    p2pGuestsRef.current = {};

    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close().catch(() => {});
      } catch {}
      audioCtxRef.current = null;
      masterAudioDestRef.current = null;
    }

    Object.values(hostDataConnsRef.current).forEach((c: any) => {
      try {
        c?.close?.();
      } catch {}
    });
    hostDataConnsRef.current = {};

    if (guestToHostConnRef.current) {
      try {
        guestToHostConnRef.current.close?.();
      } catch {}
      guestToHostConnRef.current = null;
    }

    if (peerInstanceRef.current) {
      try {
        peerInstanceRef.current.destroy();
      } catch {}
      peerInstanceRef.current = null;
    }
  }, []);

  // Ensure camera & microphone hardware tracks are always released if user navigates away or closes the browser tab
  useEffect(() => {
    const handleBeforeUnload = () => {
      try {
        if (guestToHostConnRef.current?.open) {
          guestToHostConnRef.current.send({
            type: 'guest_leave',
            displayName: guestLiveMetaRef.current.displayName,
          });
        }
        fetch('/api/v1/live', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'leave_room', roomId, peerId }),
          keepalive: true,
        }).catch(() => {});
      } catch {}
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      shutdownLocalMediaAndConnections();
    };
  }, [peerId, roomId, shutdownLocalMediaAndConnections]);

  // When Host switches to Viewer/Press in the same tab to preview audience output, pipe composited Program stream directly!
  useEffect(() => {
    if (role === 'viewer' && hostSessionActive) {
      const prog = captureProgramStream();
      if (viewerVideoRef.current && prog.getTracks().length > 0) {
        viewerVideoRef.current.srcObject = prog;
        viewerVideoRef.current.muted = true;
        viewerVideoRef.current.play().catch(() => {});
        setViewerProgramConnected(true);
      }
    } else if (role === 'viewer' && !hostSessionActive) {
      if (viewerVideoRef.current && !viewerVideoRef.current.srcObject) {
        setViewerProgramConnected(false);
      }
    }
  }, [role, hostSessionActive, captureProgramStream]);

  // 4. Global WebSocket/WebRTC P2P Engine via PeerJS (Works across all phones, cities & Vercel serverless instances!)
  useEffect(() => {
    if (!roleReady || !roomId || meetingExited) return;
    if (networkRole === 'guest' && !joinedStudio) return;

    let disposed = false;
    let activePeer: any = null;
    let viewerRetryTimer: any = null;
    let guestRetryTimer: any = null;

    const peerIceConfig: any = {
      iceCandidatePoolSize: 8,
      sdpSemantics: 'unified-plan',
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:global.stun.twilio.com:3478' },
        {
          urls: [
            'turn:openrelay.metered.ca:80',
            'turn:openrelay.metered.ca:443',
            'turn:openrelay.metered.ca:443?transport=tcp',
          ],
          username: 'openrelayproject',
          credential: 'openrelayproject',
        },
      ],
    };

    const tuneCallVideoBitrate = (mediaCall: any, maxBitrateBps: number) => {
      setTimeout(() => {
        try {
          const pc: RTCPeerConnection | undefined = mediaCall?.peerConnection;
          if (!pc || typeof pc.getSenders !== 'function') return;
          for (const sender of pc.getSenders()) {
            if (sender.track?.kind === 'video' && typeof sender.getParameters === 'function') {
              const params = sender.getParameters();
              if (!params.encodings || params.encodings.length === 0) {
                params.encodings = [{}];
              }
              params.encodings[0].maxBitrate = maxBitrateBps;
              sender.setParameters(params).catch(() => {});
            }
          }
        } catch {}
      }, 900);
    };

    async function bootPeerNetwork() {
      try {
        const mod = await import('peerjs');
        const PeerCtor = mod.Peer || mod.default;
        if (disposed || !PeerCtor) return;

        const targetHostId = makeDeterministicHostPeerId(roomId);

        if (networkRole === 'host') {
          await startLocalCamera();
          setJoinedStudio(true);

          const hostPeer = new PeerCtor(targetHostId, { debug: 0, config: peerIceConfig });
          activePeer = hostPeer;
          peerInstanceRef.current = hostPeer;

          hostPeer.on('open', () => {
            if (!disposed) setP2pStatus('ready');
          });

          hostPeer.on('error', () => {
            if (!disposed) setP2pStatus('fallback');
          });

          // Answer incoming Remote Guest video+audio calls with the Full Multi-Guest Program Video + Echo-Free Mixed Audio!
          hostPeer.on('call', (call: any) => {
            const meta = call?.metadata && typeof call.metadata === 'object' ? call.metadata : null;
            if (meta && (meta.role === 'guest' || meta.displayName)) {
              setP2pGuests((prev) => ({
                ...prev,
                [call.peer]: {
                  peerId: call.peer,
                  displayName: String(
                    meta.displayName || prev[call.peer]?.displayName || 'Remote Guest'
                  ).slice(0, 48),
                  titleRole: String(
                    meta.titleRole || prev[call.peer]?.titleRole || 'Live Guest'
                  ).slice(0, 48),
                  admitted: prev[call.peer]?.admitted ?? true,
                  cameraEnabled:
                    typeof meta.cameraEnabled === 'boolean'
                      ? meta.cameraEnabled
                      : prev[call.peer]?.cameraEnabled ?? true,
                  micEnabled:
                    typeof meta.micEnabled === 'boolean'
                      ? meta.micEnabled
                      : prev[call.peer]?.micEnabled ?? true,
                },
              }));
            }

            const replyStream = buildReturnStreamForGuest(call.peer);
            call.answer(replyStream);
            const activeCount = Object.keys(p2pGuestsRef.current).length + 1;
            const adaptiveBps =
              activeCount <= 3 ? 620_000 : activeCount <= 8 ? 380_000 : 230_000;
            tuneCallVideoBitrate(call, adaptiveBps);

            call.on('stream', (guestStream: MediaStream) => {
              attachRemoteMediaStream(call.peer, guestStream);
              // Guarantee the guest is registered in p2pGuests even if DataChannel packet was delayed/dropped
              setP2pGuests((prev) => {
                if (prev[call.peer]) return prev;
                return {
                  ...prev,
                  [call.peer]: {
                    peerId: call.peer,
                    displayName: String(meta?.displayName || `Guest ${Object.keys(prev).length + 1}`).slice(0, 48),
                    titleRole: String(meta?.titleRole || 'Live Guest').slice(0, 48),
                    admitted: true,
                    cameraEnabled: guestStream.getVideoTracks().length > 0,
                    micEnabled: guestStream.getAudioTracks().length > 0,
                  },
                };
              });
            });
            call.on('close', () => {
              delete remoteStreamsRef.current[call.peer];
              delete perGuestAudioDestsRef.current[call.peer];
              if (remoteVideoElsRef.current[call.peer]) {
                try {
                  remoteVideoElsRef.current[call.peer].srcObject = null;
                  remoteVideoElsRef.current[call.peer].remove();
                } catch {}
                delete remoteVideoElsRef.current[call.peer];
              }
              if (remoteAudioElsRef.current[call.peer]) {
                try {
                  remoteAudioElsRef.current[call.peer].srcObject = null;
                  remoteAudioElsRef.current[call.peer].remove();
                } catch {}
                delete remoteAudioElsRef.current[call.peer];
              }
              setRemotePeerIds(Object.keys(remoteStreamsRef.current));
              if (!hostDataConnsRef.current[call.peer]?.open) {
                setP2pGuests((prev) => {
                  if (!prev[call.peer]) return prev;
                  const copy = { ...prev };
                  delete copy[call.peer];
                  return copy;
                });
              }
            });
          });

          // Handle incoming Guest & Viewer DataChannels
          hostPeer.on('connection', (conn: any) => {
            hostDataConnsRef.current[conn.peer] = conn;

            conn.on('open', () => {
              if (closingRoomRef.current) {
                try {
                  conn.send({ type: 'meeting_closed' });
                } catch {}
                return;
              }
              broadcastRoomSyncToPeers(roomRef.current);
              if (presentationRef.current?.activeDeck) {
                try {
                  conn.send({
                    type: 'presentation_sync',
                    presentation: presentationRef.current,
                  });
                } catch {}
              }
            });

            conn.on('data', (msg: any) => {
              if (!msg || typeof msg !== 'object') return;

              if (msg.type === 'guest_hello') {
                setP2pGuests((prev) => {
                  const alreadyKnown = Boolean(prev[conn.peer]);
                  if (!alreadyKnown) {
                    notify(`🎙 ${msg.displayName || 'Remote Guest'} joined the TV Studio!`);
                  }
                  return {
                    ...prev,
                    [conn.peer]: {
                      peerId: conn.peer,
                      displayName: String(msg.displayName || 'Remote Guest').slice(0, 48),
                      titleRole: String(msg.titleRole || 'Live Guest').slice(0, 48),
                      admitted: prev[conn.peer]?.admitted ?? true,
                      cameraEnabled: msg.cameraEnabled !== false,
                      micEnabled: msg.micEnabled !== false,
                    },
                  };
                });
              } else if (msg.type === 'guest_media') {
                setP2pGuests((prev) => {
                  const cur = prev[conn.peer];
                  if (!cur) return prev;
                  return {
                    ...prev,
                    [conn.peer]: {
                      ...cur,
                      cameraEnabled:
                        typeof msg.cameraEnabled === 'boolean' ? msg.cameraEnabled : cur.cameraEnabled,
                      micEnabled:
                        typeof msg.micEnabled === 'boolean' ? msg.micEnabled : cur.micEnabled,
                    },
                  };
                });
              } else if (msg.type === 'presentation_sync' && msg.presentation) {
                if (presentationRef.current.allowGuestPresent !== false) {
                  setPresentation(msg.presentation);
                  presentationRef.current = msg.presentation;
                  if (msg.switchRoomLayout) {
                    setRoom((r: any) => (r ? { ...r, layout: msg.switchRoomLayout } : r));
                    roomRef.current = { ...roomRef.current, layout: msg.switchRoomLayout };
                    broadcastRoomSyncToPeers(roomRef.current);
                  }
                  Object.entries(hostDataConnsRef.current).forEach(([pid, c]: [string, any]) => {
                    if (pid !== conn.peer && c?.open) {
                      try {
                        c.send(msg);
                      } catch {}
                    }
                  });
                }
              } else if (msg.type === 'presentation_laser') {
                if (presentationRef.current.allowGuestPresent !== false) {
                  setLaser(msg.laser || null);
                  laserRef.current = msg.laser || null;
                  Object.entries(hostDataConnsRef.current).forEach(([pid, c]: [string, any]) => {
                    if (pid !== conn.peer && c?.open) {
                      try {
                        c.send(msg);
                      } catch {}
                    }
                  });
                }
              } else if (msg.type === 'materials_sync' && Array.isArray(msg.materials)) {
                setMaterials(msg.materials);
                Object.entries(hostDataConnsRef.current).forEach(([pid, c]: [string, any]) => {
                  if (pid !== conn.peer && c?.open) {
                    try {
                      c.send(msg);
                    } catch {}
                  }
                });
              } else if (msg.type === 'guest_leave') {
                const leavingName =
                  msg.displayName || p2pGuestsRef.current[conn.peer]?.displayName || 'Guest';
                delete hostDataConnsRef.current[conn.peer];
                delete remoteStreamsRef.current[conn.peer];
                delete perGuestAudioDestsRef.current[conn.peer];
                if (remoteVideoElsRef.current[conn.peer]) {
                  try {
                    remoteVideoElsRef.current[conn.peer].srcObject = null;
                    remoteVideoElsRef.current[conn.peer].remove();
                  } catch {}
                  delete remoteVideoElsRef.current[conn.peer];
                }
                if (remoteAudioElsRef.current[conn.peer]) {
                  try {
                    remoteAudioElsRef.current[conn.peer].srcObject = null;
                    remoteAudioElsRef.current[conn.peer].remove();
                  } catch {}
                  delete remoteAudioElsRef.current[conn.peer];
                }
                setRemotePeerIds(Object.keys(remoteStreamsRef.current));
                setP2pGuests((prev) => {
                  const copy = { ...prev };
                  delete copy[conn.peer];
                  return copy;
                });
                notify(`👋 ${leavingName} left the meeting.`);
              } else if (msg.type === 'request_program') {
                // Call the Viewer back with the 1280x720 30fps Composited TV Broadcast Stream!
                const prog = captureProgramStream();
                if (prog.getTracks().length > 0) {
                  hostPeer.call(conn.peer, prog);
                }
              } else if (msg.type === 'submit_question' && msg.question) {
                setRoom((prev: any) => {
                  const exists = (prev.questions || []).some((q: any) => q.id === msg.question.id);
                  if (exists) return prev;
                  const next = {
                    ...prev,
                    questions: [msg.question, ...(prev.questions || [])].slice(0, 80),
                  };
                  roomRef.current = next;
                  setTimeout(() => broadcastRoomSyncToPeers(next), 10);
                  return next;
                });
                notify(`🎤 New Q&A from ${msg.question.authorName}`);
              } else if (msg.type === 'submit_live_comment' && msg.comment) {
                setRoom((prev: any) => {
                  const exists = (prev.comments || []).some((c: any) => c.id === msg.comment.id);
                  if (exists) return prev;
                  const next = {
                    ...prev,
                    comments: [msg.comment, ...(prev.comments || [])].slice(0, 200),
                  };
                  roomRef.current = next;
                  setTimeout(() => broadcastRoomSyncToPeers(next), 10);
                  return next;
                });
                notify(`💬 ${msg.comment.authorName}: ${String(msg.comment.body || '').slice(0, 48)}`);
              } else if (msg.type === 'react_live_comment' && msg.commentId && msg.emoji) {
                setRoom((prev: any) => {
                  const next = {
                    ...prev,
                    comments: (prev.comments || []).map((c: any) => {
                      if (c.id !== msg.commentId) return c;
                      const rx = { ...(c.reactions || {}) };
                      rx[msg.emoji] = Number(rx[msg.emoji] || 0) + 1;
                      return { ...c, reactions: rx };
                    }),
                  };
                  roomRef.current = next;
                  setTimeout(() => broadcastRoomSyncToPeers(next), 10);
                  return next;
                });
              }
            });

            conn.on('close', () => {
              // Guard 1: Ignore stale close events from superseded DataConnection handshakes!
              if (hostDataConnsRef.current[conn.peer] && hostDataConnsRef.current[conn.peer] !== conn) {
                return;
              }
              delete hostDataConnsRef.current[conn.peer];
              // Guard 2: Never wipe out a Guest's live video/audio stream if their WebRTC MediaConnection is still alive!
              const activeStream = remoteStreamsRef.current[conn.peer];
              const mediaStillLive = Boolean(
                activeStream && activeStream.getTracks().some((t) => t.readyState === 'live')
              );
              if (mediaStillLive) {
                return;
              }
              delete remoteStreamsRef.current[conn.peer];
              delete perGuestAudioDestsRef.current[conn.peer];
              setRemotePeerIds(Object.keys(remoteStreamsRef.current));
              setP2pGuests((prev) => {
                const copy = { ...prev };
                delete copy[conn.peer];
                return copy;
              });
            });
          });
        } else if (networkRole === 'guest') {
          const stream = await startLocalCamera();
          const guestPeer = new PeerCtor({ debug: 0, config: peerIceConfig });
          activePeer = guestPeer;
          peerInstanceRef.current = guestPeer;
          let lastDialAttemptAt = 0;
          let lastConnAttemptAt = 0;

          const connectAndDialHost = () => {
            if (disposed || !guestPeer || guestPeer.destroyed || !guestPeer.open) return;
            const nowMs = Date.now();
            const liveMeta = guestLiveMetaRef.current;
            const guestMeta = {
              role: 'guest',
              displayName: liveMeta.displayName || 'Special Guest',
              titleRole: liveMeta.titleRole || 'Live Guest',
              cameraEnabled: liveMeta.cameraEnabled,
              micEnabled: liveMeta.micEnabled,
            };

            // 1. Ensure DataChannel is open without aborting an in-flight SCTP handshake (< 8.5s)
            const existingConn = guestToHostConnRef.current;
            if (existingConn?.open) {
              try {
                existingConn.send({ type: 'guest_hello', ...guestMeta });
              } catch {}
            } else if (!existingConn || nowMs - lastConnAttemptAt > 8500) {
              lastConnAttemptAt = nowMs;
              try {
                const conn = guestPeer.connect(targetHostId, { reliable: true });
                guestToHostConnRef.current = conn;
                conn.on('open', () => {
                  conn.send({ type: 'guest_hello', ...guestMeta });
                });
                conn.on('data', (msg: any) => {
                  if (msg?.type === 'room_sync' && msg.room) {
                    p2pRoomSyncedRef.current = true;
                    setRoom(msg.room);
                    roomRef.current = msg.room;
                  } else if (msg?.type === 'presentation_sync' && msg.presentation) {
                    setPresentation(msg.presentation);
                    presentationRef.current = msg.presentation;
                  } else if (msg?.type === 'presentation_laser') {
                    setLaser(msg.laser || null);
                    laserRef.current = msg.laser || null;
                  } else if (msg?.type === 'materials_sync' && Array.isArray(msg.materials)) {
                    setMaterials(msg.materials);
                  } else if (msg?.type === 'meeting_closed') {
                    shutdownLocalMediaAndConnections();
                    setJoinedStudio(false);
                    setMeetingExited('closed_by_host');
                  } else if (msg?.type === 'kicked_by_host') {
                    shutdownLocalMediaAndConnections();
                    setJoinedStudio(false);
                    setMeetingExited('removed_by_host');
                  }
                });
              } catch {}
            }

            // 2. Ensure MediaConnection is streaming to & from Host without interrupting in-flight ICE negotiation (< 8.5s)
            const curStream = localStreamRef.current || stream;
            const hostStream = remoteStreamsRef.current['host-anchor'];
            const hasLiveHostStream = Boolean(
              hostStream && hostStream.getTracks().some((t) => t.readyState === 'live')
            );
            if (curStream && !hasLiveHostStream && nowMs - lastDialAttemptAt > 8500) {
              lastDialAttemptAt = nowMs;
              try {
                const mediaCall = guestPeer.call(targetHostId, curStream, { metadata: guestMeta });
                tuneCallVideoBitrate(mediaCall, 360_000);
                mediaCall.on('stream', (incomingHostStream: MediaStream) => {
                  attachRemoteMediaStream('host-anchor', incomingHostStream);
                });
              } catch {}
            }
          };

          guestPeer.on('open', () => {
            if (disposed) return;
            setP2pStatus('ready');
            connectAndDialHost();
            guestRetryTimer = setInterval(connectAndDialHost, 3500);
          });
        } else if (networkRole === 'viewer') {
          setJoinedStudio(true);
          const viewerPeer = new PeerCtor({ debug: 0, config: peerIceConfig });
          activePeer = viewerPeer;
          peerInstanceRef.current = viewerPeer;
          let streamReceived = false;

          viewerPeer.on('call', (call: any) => {
            call.answer();
            call.on('stream', (programStream: MediaStream) => {
              streamReceived = true;
              if (viewerVideoRef.current) {
                viewerVideoRef.current.srcObject = programStream;
                viewerVideoRef.current.play().catch(() => {});
              }
              setViewerProgramConnected(true);
            });
          });

          const tryRequestProgram = () => {
            if (disposed || streamReceived || !viewerPeer || viewerPeer.destroyed) return;
            try {
              const existingConn = guestToHostConnRef.current;
              if (existingConn?.open) {
                existingConn.send({ type: 'request_program' });
                return;
              }
              const conn = viewerPeer.connect(targetHostId, { reliable: true });
              guestToHostConnRef.current = conn;
              conn.on('open', () => {
                conn.send({ type: 'request_program' });
              });
              conn.on('data', (msg: any) => {
                if (msg?.type === 'room_sync' && msg.room) {
                  p2pRoomSyncedRef.current = true;
                  setRoom(msg.room);
                  roomRef.current = msg.room;
                } else if (msg?.type === 'presentation_sync' && msg.presentation) {
                  setPresentation(msg.presentation);
                  presentationRef.current = msg.presentation;
                } else if (msg?.type === 'presentation_laser') {
                  setLaser(msg.laser || null);
                  laserRef.current = msg.laser || null;
                } else if (msg?.type === 'materials_sync' && Array.isArray(msg.materials)) {
                  setMaterials(msg.materials);
                } else if (msg?.type === 'meeting_closed') {
                  shutdownLocalMediaAndConnections();
                  setJoinedStudio(false);
                  setMeetingExited('closed_by_host');
                }
              });
            } catch {}
          };

          viewerPeer.on('open', () => {
            if (disposed) return;
            setP2pStatus('ready');
            tryRequestProgram();
            viewerRetryTimer = setInterval(tryRequestProgram, 4000);
          });
        }
      } catch {
        if (!disposed) setP2pStatus('fallback');
      }
    }

    bootPeerNetwork();

    return () => {
      disposed = true;
      if (viewerRetryTimer) clearInterval(viewerRetryTimer);
      if (guestRetryTimer) clearInterval(guestRetryTimer);
      if (activePeer) {
        try {
          activePeer.destroy();
        } catch {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleReady, networkRole, roomId, joinedStudio, meetingExited]);

  // Preview camera + live microphone level meter immediately in Guest Green Room
  useEffect(() => {
    if (!roleReady || role !== 'guest' || joinedStudio || meetingExited) return;
    let alive = true;
    let anim = 0;
    let meterCtx: AudioContext | null = null;

    startLocalCamera().then((stream) => {
      if (!alive || !stream) return;
      if (greenRoomVideoRef.current) {
        greenRoomVideoRef.current.srcObject = stream;
        greenRoomVideoRef.current.play().catch(() => {});
      }
      if (stream.getAudioTracks().length > 0) {
        try {
          const AudioCtor = window.AudioContext || (window as any).webkitAudioContext;
          meterCtx = new AudioCtor();
          const src = meterCtx.createMediaStreamSource(stream);
          const analyser = meterCtx.createAnalyser();
          analyser.fftSize = 64;
          src.connect(analyser);
          const buf = new Uint8Array(analyser.frequencyBinCount);
          const tickMeter = () => {
            if (!alive) return;
            analyser.getByteFrequencyData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i++) sum += buf[i];
            const avg = sum / (buf.length * 255);
            setGreenRoomMicLevel(Math.min(100, Math.round(avg * 260)));
            anim = requestAnimationFrame(tickMeter);
          };
          anim = requestAnimationFrame(tickMeter);
        } catch {}
      }
    });

    return () => {
      alive = false;
      if (anim) cancelAnimationFrame(anim);
      if (meterCtx) {
        try {
          meterCtx.close().catch(() => {});
        } catch {}
      }
    };
  }, [roleReady, role, joinedStudio, meetingExited, startLocalCamera]);

  // 5. Server Room Directory Registration & Backup Sync (/api/v1/live)
  useEffect(() => {
    if (!roleReady || !roomId || meetingExited) return;
    if (role === 'guest' && !joinedStudio) return;

    fetch('/api/v1/live', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'join_room',
        roomId,
        peerId,
        role: networkRole,
        title: roomRef.current?.title,
        badge: roomRef.current?.lowerThird?.badge,
        layout: roomRef.current?.layout,
        displayName:
          displayName.trim() ||
          (networkRole === 'host' ? 'Studio Anchor' : networkRole === 'guest' ? 'Special Guest' : 'Viewer'),
        titleRole,
        cameraEnabled: camEnabled,
        micEnabled: micEnabled,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.room && !graphicsHydratedRef.current && !p2pRoomSyncedRef.current) {
          graphicsHydratedRef.current = true;
          setRoom(d.room);
          if (d.room.lowerThird) {
            setLtBadge(d.room.lowerThird.badge || 'LIVE INTERVIEW');
            setLtHeadline(d.room.lowerThird.headline || d.room.title || '');
            setLtSubline(d.room.lowerThird.subline || '');
            setLtShow(d.room.lowerThird.showLowerThird !== false);
            setTickerShow(d.room.lowerThird.showTicker !== false);
            setTickerText(d.room.lowerThird.tickerText || '');
          }
        }
      })
      .catch(() => {});

    const timer = setInterval(() => {
      fetch(`/api/v1/live?roomId=${encodeURIComponent(roomId)}&peerId=${encodeURIComponent(peerId)}`, {
        cache: 'no-store',
      })
        .then((r) => r.json())
        .then((d) => {
          if (d?.room && networkRole === 'host') {
            // Merge any server-submitted Q&A items & Live Presentation Comments (e.g. from Home Feed viewers!) into Host's authoritative room state
            setRoom((prev: any) => {
              const knownQIds = new Set((prev.questions || []).map((q: any) => q.id));
              const incomingQ = (d.room.questions || []).filter((q: any) => !knownQIds.has(q.id));
              const knownCIds = new Set((prev.comments || []).map((c: any) => c.id));
              const incomingC = (d.room.comments || []).filter((c: any) => !knownCIds.has(c.id));
              if (incomingQ.length === 0 && incomingC.length === 0) return prev;
              const merged = {
                ...prev,
                questions: [...incomingQ, ...(prev.questions || [])].slice(0, 80),
                comments: [...incomingC, ...(prev.comments || [])].slice(0, 200),
              };
              roomRef.current = merged;
              broadcastRoomSyncToPeers(merged);
              return merged;
            });
          } else if (d?.room && networkRole !== 'host') {
            if (d.room.closedAt) {
              const closedMs = new Date(d.room.closedAt).getTime();
              if (Number.isFinite(closedMs) && closedMs >= joinedAtMsRef.current - 5000) {
                shutdownLocalMediaAndConnections();
                setJoinedStudio(false);
                setMeetingExited('closed_by_host');
                return;
              }
            }
            if (!p2pRoomSyncedRef.current) {
              setRoom(d.room);
              roomRef.current = d.room;
            } else if (Array.isArray(d.room.comments)) {
              setRoom((prev: any) => {
                const known = new Set((prev.comments || []).map((c: any) => c.id));
                const fresh = d.room.comments.filter((c: any) => !known.has(c.id));
                if (fresh.length === 0) return prev;
                return { ...prev, comments: [...fresh, ...(prev.comments || [])].slice(0, 200) };
              });
            }
          }
        })
        .catch(() => {});
    }, 3000);

    return () => clearInterval(timer);
  }, [
    broadcastRoomSyncToPeers,
    camEnabled,
    displayName,
    joinedStudio,
    meetingExited,
    micEnabled,
    networkRole,
    peerId,
    role,
    roleReady,
    roomId,
    titleRole,
  ]);

  // Cleanup camera & screen streams on unmount
  useEffect(() => {
    return () => {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // 6. 30fps Real-Time Television Broadcast Compositor (1280x720 HD)
  useEffect(() => {
    if (meetingExited) return;
    if (role === 'viewer' && !hostSessionActive) return;
    const canvas = programCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastDraw = 0;

    const renderFrame = (ts: number) => {
      animId = requestAnimationFrame(renderFrame);
      if (ts - lastDraw < 31) return; // ~30fps
      lastDraw = ts;

      const curRoom = roomRef.current;
      const cw = canvas.width;
      const ch = canvas.height;

      // 1. Television Newsroom Backdrop (or Selected Expedite Consults / Custom Studio Backdrop)
      const activeBackdropImg =
        bgImgRef.current && bgImgRef.current.complete && bgImgRef.current.naturalWidth > 0
          ? bgImgRef.current
          : null;

      if (activeBackdropImg) {
        ctx.fillStyle = '#030E24';
        ctx.fillRect(0, 0, cw, ch);
        drawImageCover(ctx, activeBackdropImg, { x: 0, y: 0, width: cw, height: ch }, 'contain');
        ctx.fillStyle = 'rgba(3, 10, 24, 0.34)';
        ctx.fillRect(0, 0, cw, ch);
      } else {
        const bg = ctx.createLinearGradient(0, 0, cw, ch);
        bg.addColorStop(0, '#090D16');
        bg.addColorStop(0.55, '#0F172A');
        bg.addColorStop(1, '#10131D');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cw, ch);
      }

      ctx.fillStyle = 'rgba(116, 102, 245, 0.04)';
      ctx.fillRect(0, 0, cw, 58);

      // 2. Assemble Ordered Video Sources (Anchor, Screen/Clip, Remote P2P Guests)
      type StageFeed = {
        label: string;
        roleBadge: string;
        videoEl: HTMLVideoElement | HTMLCanvasElement | null;
        mirror: boolean;
        accent: string;
        placeholderInitials: string;
        subStatus?: string;
      };

      const feeds: StageFeed[] = [];
      const activeLayout:
        | 'split_interview'
        | 'anchor_solo'
        | 'panel_grid'
        | 'screen_news_desk'
        | 'slide_fullscreen'
        | 'slide_cinema' = curRoom?.layout || 'split_interview';

      const pres = presentationRef.current;
      const hasLiveSlideDeck = Boolean(
        pres?.presentingActive && pres?.activeDeck && pres.activeDeck.slides?.length > 0
      );
      const hasScreen = screenSharing && screenVideoRef.current;
      const hasLoadedClip = Boolean(clipUrl && clipVideoRef.current);

      let activeSlideImg: HTMLImageElement | null = null;
      let activeSlideIdx = 0;

      if (hasLiveSlideDeck && pres.activeDeck) {
        const deck = pres.activeDeck;
        activeSlideIdx = Math.max(0, Math.min(deck.slides.length - 1, pres.currentSlideIndex || 0));
        const curSlide = deck.slides[activeSlideIdx];
        if (curSlide?.imageUrl) {
          if (!stageSlideImgsCacheRef.current[curSlide.imageUrl]) {
            const im = new Image();
            im.crossOrigin = 'anonymous';
            im.src = curSlide.imageUrl;
            stageSlideImgsCacheRef.current[curSlide.imageUrl] = im;
          }
          activeSlideImg = stageSlideImgsCacheRef.current[curSlide.imageUrl];
        }
        if (deck.sourceKind === 'pdf' && deck.sourceFileUrl) {
          ensureHighDpiPdfSlideCanvas(deck, activeSlideIdx);
        }
        feeds.push({
          label: `${deck.title} (${activeSlideIdx + 1}/${deck.slides.length})`,
          roleBadge: '📊 LIVE SLIDE',
          videoEl: null,
          mirror: false,
          accent: '#38BDF8',
          placeholderInitials: '📊',
        });
      } else if (
        (activeLayout === 'screen_news_desk' ||
          activeLayout === 'slide_fullscreen' ||
          activeLayout === 'slide_cinema') &&
        (hasScreen || hasLoadedClip)
      ) {
        feeds.push({
          label: hasScreen ? 'Press Presentation / Screen' : clipName || 'Press Video Clip',
          roleBadge: hasScreen
            ? 'SCREEN SHARE'
            : clipPaused
            ? '⏸ PAUSED FOR COMMENTARY'
            : '▶ PLAYING CLIP',
          videoEl: hasScreen ? screenVideoRef.current : clipVideoRef.current,
          mirror: false,
          accent: '#21C9B7',
          placeholderInitials: 'TV',
        });
      }

      const myName =
        displayName || (networkRole === 'host' ? curRoom?.hostDisplayName || 'Anchor' : 'Guest');

      const isVirtualCamCanvas = Boolean(camEnabled && virtualCamReady && virtualCamRef.current);
      const localCameraSource: HTMLVideoElement | HTMLCanvasElement | null = camEnabled
        ? isVirtualCamCanvas
          ? virtualCamRef.current!.canvas
          : localVideoRef.current
        : null;

      if (networkRole === 'host') {
        feeds.push({
          label: myName,
          roleBadge: titleRole || 'HOST / ANCHOR',
          videoEl: localCameraSource,
          mirror: !isVirtualCamCanvas,
          accent: '#7466F5',
          placeholderInitials: myName.replace(/^@/, '')[0]?.toUpperCase() || 'A',
          subStatus: !micEnabled ? '🔇 Muted' : undefined,
        });

        const liveGuests = Object.values(p2pGuestsRef.current).filter((g) => g.admitted);

        if (activeLayout !== 'screen_news_desk' && hasLoadedClip && liveGuests.length === 0) {
          feeds.push({
            label: clipName || 'Featured Video Clip',
            roleBadge: clipEnded
              ? '✓ CLIP COMPLETED'
              : clipPaused
              ? '⏸ PAUSED — ANCHOR COMMENTARY'
              : '▶ PLAYING CLIP',
            videoEl: clipVideoRef.current,
            mirror: false,
            accent: '#21C9B7',
            placeholderInitials: '🎬',
          });
        }

        for (const g of liveGuests) {
          feeds.push({
            label: g.displayName || 'Remote Guest',
            roleBadge: g.titleRole || 'LIVE GUEST',
            videoEl: g.cameraEnabled ? remoteVideoElsRef.current[g.peerId] || null : null,
            mirror: false,
            accent: '#38BDF8',
            placeholderInitials: (g.displayName || 'G')[0]?.toUpperCase() || 'G',
            subStatus: !g.micEnabled ? '🔇 Muted' : undefined,
          });
        }
      } else {
        // If Host's full 1280x720 Multi-Guest Composited TV Broadcast Stream is active,
        // render it directly so every Guest sees ALL 4–16 participants & studio graphics together!
        const hostProgVid = remoteVideoElsRef.current['host-anchor'] || null;
        if (hostProgVid && hostProgVid.readyState >= 2 && hostProgVid.videoWidth > 0) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(hostProgVid, 0, 0, cw, ch);
          // Overdraw crisp uncompressed vector/HD slide locally for Remote Guests when Centered Full Slide is active!
          if (hasLiveSlideDeck && pres.activeDeck && (pres.slideLayoutMode || 'slide_cinema') === 'slide_cinema') {
            const guestCinemaBoxes = computeLiveTvSlotRects('slide_cinema', 1, cw, ch, false);
            if (guestCinemaBoxes[0]) {
              const gStrokes = pres.strokesBySlide?.[activeSlideIdx] || [];
              drawSlideWithAnnotations(
                ctx,
                guestCinemaBoxes[0],
                pres.activeDeck,
                activeSlideIdx,
                activeSlideImg,
                gStrokes,
                laserRef.current,
                {
                  viewFitMode: pres.viewFitMode,
                  zoom: pres.zoom,
                  panX: pres.panX,
                  panY: pres.panY,
                }
              );
            }
          }
          return;
        }

        // Initial Green-Room Handshake View (first 1–2s while connecting to Host)
        feeds.push({
          label: curRoom?.hostDisplayName || 'Studio Anchor',
          roleBadge: 'HOST / ANCHOR',
          videoEl: hostProgVid,
          mirror: false,
          accent: '#7466F5',
          placeholderInitials: 'A',
          subStatus: 'Connecting to Multi-Guest Studio Feed...',
        });
        feeds.push({
          label: myName,
          roleBadge: titleRole || 'LIVE GUEST',
          videoEl: localCameraSource,
          mirror: true,
          accent: '#38BDF8',
          placeholderInitials: myName[0]?.toUpperCase() || 'G',
          subStatus: !micEnabled ? '🔇 Muted' : undefined,
        });
      }

      if (activeLayout === 'split_interview' && feeds.length < 2) {
        feeds.push({
          label: 'Awaiting Remote Guest Dial-In...',
          roleBadge: 'GUEST SLOT READY',
          videoEl: null,
          mirror: false,
          accent: '#52525B',
          placeholderInitials: '🎙',
          subStatus: 'Share Guest Invite Link on right or Load Video Clip',
        });
      }

      const lt = curRoom?.lowerThird || {
        showLowerThird: ltShow,
        badge: ltBadge,
        headline: ltHeadline || curRoom?.title || 'Live TV Broadcast',
        subline: ltSubline,
        showTicker: tickerShow,
        tickerText,
      };
      const featuredQ =
        curRoom?.featuredQuestion ||
        (curRoom?.featuredQuestionId
          ? (curRoom?.questions || []).find((q: any) => q.id === curRoom.featuredQuestionId)
          : null);
      const featuredC =
        curRoom?.featuredComment ||
        (curRoom?.featuredCommentId
          ? (curRoom?.comments || []).find((c: any) => c.id === curRoom.featuredCommentId)
          : null);

      // When presenting slides/documents, hide bulky bottom TV news chyron & ticker so 100% of text is unobstructed & centered!
      const showOverlayChyron = Boolean(lt.showLowerThird && !hasLiveSlideDeck);
      const showOverlayTicker = Boolean(lt.showTicker && !hasLiveSlideDeck);
      const reserveBottom = Boolean(showOverlayChyron || showOverlayTicker || featuredQ || featuredC);
      const preferredSlideMode = pres?.slideLayoutMode || 'slide_cinema';
      const effectiveLayout:
        | 'split_interview'
        | 'anchor_solo'
        | 'panel_grid'
        | 'screen_news_desk'
        | 'slide_fullscreen'
        | 'slide_cinema' = hasLiveSlideDeck
        ? preferredSlideMode === 'slide_cinema' || activeLayout === 'slide_cinema'
          ? 'slide_cinema'
          : preferredSlideMode === 'slide_fullscreen' || activeLayout === 'slide_fullscreen'
          ? 'slide_fullscreen'
          : 'screen_news_desk'
        : activeLayout === 'split_interview' && feeds.length > 2
        ? 'panel_grid'
        : activeLayout;

      const boxes = computeLiveTvSlotRects(
        effectiveLayout,
        Math.min(16, Math.max(1, feeds.length)),
        cw,
        ch,
        reserveBottom
      );

      const ui = cw / 1280;
      const compactCard = boxes.length >= 5;
      const ultraCompact = boxes.length >= 10;
      const boxRadius = Math.round((ultraCompact ? 10 : 14) * ui);

      boxes.forEach((box, idx) => {
        const feed = feeds[idx];
        if (!feed) return;

        // Direct 1080p Full HD Sub-Pixel Slide & Document Rendering (zero intermediate downscale!)
        if (idx === 0 && hasLiveSlideDeck && pres.activeDeck) {
          const strokes = pres.strokesBySlide?.[activeSlideIdx] || [];
          drawSlideWithAnnotations(
            ctx,
            box,
            pres.activeDeck,
            activeSlideIdx,
            activeSlideImg,
            strokes,
            laserRef.current,
            {
              viewFitMode: pres.viewFitMode,
              zoom: pres.zoom,
              panX: pres.panX,
              panY: pres.panY,
            }
          );
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = Math.max(1.5, 1.8 * ui);
          ctx.beginPath();
          ctx.roundRect(box.x, box.y, box.width, box.height, Math.round(12 * ui));
          ctx.stroke();
          ctx.restore();
          return;
        }

        drawVideoCenteredUncropped(ctx, feed.videoEl, box, feed.mirror, activeBackdropImg);

        const isCanvasFeed =
          Boolean(feed.videoEl) &&
          typeof (feed.videoEl as HTMLVideoElement).videoWidth !== 'number';
        const isVideoReady =
          isCanvasFeed ||
          Boolean(
            feed.videoEl &&
              (feed.videoEl as HTMLVideoElement).readyState >= 2 &&
              (feed.videoEl as HTMLVideoElement).videoWidth > 0
          );

        if (!isVideoReady) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(box.x, box.y, box.width, box.height, boxRadius);
          ctx.clip();

          if (activeBackdropImg) {
            ctx.fillStyle = '#030E24';
            ctx.fillRect(box.x, box.y, box.width, box.height);
            drawImageCover(ctx, activeBackdropImg, box, 'contain');
            ctx.fillStyle = 'rgba(3, 10, 24, 0.28)';
            ctx.fillRect(box.x, box.y, box.width, box.height);
          } else {
            const avatarR = Math.round((ultraCompact ? 20 : compactCard ? 26 : 38) * ui);
            ctx.fillStyle = '#18181B';
            ctx.beginPath();
            ctx.arc(box.x + box.width / 2, box.y + box.height / 2 - 8 * ui, avatarR, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = feed.accent;
            ctx.lineWidth = 2 * ui;
            ctx.stroke();

            ctx.fillStyle = '#FAFAFA';
            ctx.font = `900 ${Math.round((ultraCompact ? 16 : compactCard ? 20 : 28) * ui)}px Inter, system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(feed.placeholderInitials, box.x + box.width / 2, box.y + box.height / 2 - 7 * ui);
          }

          if (feed.subStatus && !ultraCompact) {
            ctx.fillStyle = '#E2E8F0';
            ctx.font = `600 ${Math.round((compactCard ? 11 : 13) * ui)}px Inter, system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(
              feed.subStatus.slice(0, compactCard ? 32 : 54),
              box.x + box.width / 2,
              activeBackdropImg
                ? box.y + box.height - (compactCard ? 40 : 56) * ui
                : box.y + box.height / 2 + (compactCard ? 28 : 44) * ui
            );
          }
          ctx.restore();
        }

        ctx.save();
        ctx.strokeStyle = feed.accent;
        ctx.lineWidth = (ultraCompact ? 1.8 : 2.5) * ui;
        ctx.beginPath();
        ctx.roundRect(box.x, box.y, box.width, box.height, boxRadius);
        ctx.stroke();

        const plateH = Math.round((ultraCompact ? 20 : compactCard ? 24 : 30) * ui);
        const plateMargin = Math.round((ultraCompact ? 6 : 10) * ui);
        const plateY = box.y + box.height - plateH - plateMargin;
        const plateX = box.x + plateMargin;
        const maxPlateW = Math.max(Math.round(80 * ui), Math.min(box.width - plateMargin * 2, Math.round(300 * ui)));
        ctx.fillStyle = 'rgba(9, 9, 11, 0.84)';
        ctx.beginPath();
        ctx.roundRect(plateX, plateY, maxPlateW, plateH, Math.round(7 * ui));
        ctx.fill();
        ctx.clip();

        ctx.fillStyle = feed.accent;
        ctx.font = `800 ${Math.round((ultraCompact ? 8.5 : compactCard ? 9.5 : 10) * ui)}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const shortRole = ultraCompact ? feed.roleBadge.slice(0, 12) : feed.roleBadge;
        ctx.fillText(shortRole, plateX + 8 * ui, plateY + plateH / 2);

        const badgeW = ctx.measureText(shortRole).width;
        ctx.fillStyle = '#FAFAFA';
        ctx.font = `700 ${Math.round((ultraCompact ? 10 : compactCard ? 11 : 12) * ui)}px Inter, system-ui, sans-serif`;
        ctx.fillText(
          ' • ' + feed.label.slice(0, ultraCompact ? 16 : 26),
          plateX + 10 * ui + badgeW,
          plateY + plateH / 2
        );
        ctx.restore();
      });

      // 3. Top-Left ON AIR Status Bug + Broadcast Clock
      const isLiveNow = curRoom?.status === 'live' || isRecordingBroadcast;
      ctx.save();
      ctx.fillStyle = isLiveNow ? '#DC2626' : '#34394C';
      ctx.beginPath();
      ctx.roundRect(42 * ui, 14 * ui, (isLiveNow ? 124 : 138) * ui, 30 * ui, 8 * ui);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${Math.round(12 * ui)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(isLiveNow ? '● LIVE ON AIR' : '🎙 STUDIO PREP', 54 * ui, 29 * ui);

      ctx.fillStyle = 'rgba(9, 9, 11, 0.78)';
      ctx.beginPath();
      ctx.roundRect((isLiveNow ? 174 : 188) * ui, 14 * ui, 134 * ui, 30 * ui, 8 * ui);
      ctx.fill();
      ctx.fillStyle = '#E4E4E7';
      ctx.font = `800 ${Math.round(12 * ui)}px monospace`;
      ctx.fillText(
        isRecordingBroadcast
          ? `REC ${formatTvClock(broadcastSeconds)}`
          : new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
        (isLiveNow ? 186 : 200) * ui,
        29 * ui
      );

      // Compact Slide Badge in Top Center when Slides/Documents are Live
      if (hasLiveSlideDeck && pres.activeDeck) {
        const slideTitleBadge = `📊 ${pres.activeDeck.title.slice(0, 42)} · Slide ${activeSlideIdx + 1}/${pres.activeDeck.slides.length}`;
        ctx.font = `800 ${Math.round(11.5 * ui)}px Inter, system-ui, sans-serif`;
        const sbW = Math.min(cw * 0.46, ctx.measureText(slideTitleBadge).width + 28 * ui);
        const sbX = (cw - sbW) / 2;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.beginPath();
        ctx.roundRect(sbX, 14 * ui, sbW, 30 * ui, 8 * ui);
        ctx.fill();
        ctx.fillStyle = '#7DD3FC';
        ctx.textAlign = 'center';
        ctx.fillText(slideTitleBadge, cw / 2, 29 * ui);
        ctx.textAlign = 'left';
      }

      // Top-Right VibeLoop TV Network Watermark
      ctx.fillStyle = 'rgba(9, 9, 11, 0.8)';
      ctx.beginPath();
      ctx.roundRect(cw - 186 * ui, 14 * ui, 144 * ui, 30 * ui, 8 * ui);
      ctx.fill();
      ctx.fillStyle = '#8B80FA';
      ctx.beginPath();
      ctx.roundRect(cw - 178 * ui, 18.5 * ui, 21 * ui, 21 * ui, 6 * ui);
      ctx.fill();
      ctx.fillStyle = '#10131D';
      ctx.font = `900 ${Math.round(12.5 * ui)}px Inter, system-ui, sans-serif`;
      ctx.fillText('V', cw - 171 * ui, 29.5 * ui);
      ctx.fillStyle = '#FAFAFA';
      ctx.font = `800 ${Math.round(12.5 * ui)}px Inter, system-ui, sans-serif`;
      ctx.fillText('VibeLoop TV', cw - 148 * ui, 29.5 * ui);
      ctx.restore();

      // 4. Featured Live Presentation Comment or Press Q&A Card
      const featuredItem = featuredC || featuredQ;
      if (featuredItem) {
        ctx.save();
        const qW = cw - 160 * ui;
        const qH = 64 * ui;
        const qX = 80 * ui;
        const qY = showOverlayChyron ? ch - 196 * ui : ch - 110 * ui;
        const isLiveCom = Boolean(featuredC);
        ctx.fillStyle = 'rgba(12, 18, 36, 0.95)';
        ctx.strokeStyle = isLiveCom ? '#7466F5' : '#21C9B7';
        ctx.lineWidth = 2.2 * ui;
        ctx.beginPath();
        ctx.roundRect(qX, qY, qW, qH, 12 * ui);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isLiveCom ? '#C4B5FD' : '#21C9B7';
        ctx.font = `900 ${Math.round(11.5 * ui)}px Inter, system-ui, sans-serif`;
        const headerTag = isLiveCom
          ? `💬 LIVE COMMENT • ${String(featuredC.authorName || '').toUpperCase()}${
              featuredC.slideNumber ? ` (SLIDE ${featuredC.slideNumber})` : ''
            }`
          : `PRESS Q&A • ${String(featuredQ.authorName || '').toUpperCase()} (${
              featuredQ.organization || 'LIVE'
            })`;
        ctx.fillText(headerTag, qX + 18 * ui, qY + 21 * ui);

        ctx.fillStyle = '#FAFAFA';
        ctx.font = `700 ${Math.round(15.5 * ui)}px Inter, system-ui, sans-serif`;
        const bodyTxt = isLiveCom ? featuredC.body : featuredQ.text;
        ctx.fillText(`“${String(bodyTxt || '').slice(0, 112)}”`, qX + 18 * ui, qY + 45 * ui);
        ctx.restore();
      }

      // 5. Television Lower-Third Chyron Banner
      if (showOverlayChyron) {
        ctx.save();
        const barX = 44 * ui;
        const barY = showOverlayTicker ? ch - 124 * ui : ch - 92 * ui;
        const barW = cw - 88 * ui;
        const barH = 74 * ui;

        ctx.fillStyle = 'rgba(9, 9, 11, 0.92)';
        ctx.strokeStyle = 'rgba(116, 102, 245, 0.55)';
        ctx.lineWidth = 1.5 * ui;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, 10 * ui);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.roundRect(barX, barY, 8 * ui, barH, [10 * ui, 0, 0, 10 * ui]);
        ctx.fill();

        const badgeText = String(lt.badge || 'LIVE INTERVIEW').toUpperCase();
        ctx.font = `900 ${Math.round(11 * ui)}px Inter, system-ui, sans-serif`;
        const bw = ctx.measureText(badgeText).width + 20 * ui;
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.roundRect(barX + 20 * ui, barY - 12 * ui, bw, 22 * ui, 5 * ui);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(badgeText, barX + 30 * ui, barY - 1 * ui);

        ctx.fillStyle = '#FAFAFA';
        ctx.font = `900 ${Math.round(22 * ui)}px Inter, system-ui, sans-serif`;
        ctx.fillText(String(lt.headline || '').slice(0, 72), barX + 22 * ui, barY + 32 * ui);

        ctx.fillStyle = '#8B80FA';
        ctx.font = `700 ${Math.round(13 * ui)}px Inter, system-ui, sans-serif`;
        ctx.fillText(String(lt.subline || '').slice(0, 96), barX + 22 * ui, barY + 56 * ui);
        ctx.restore();
      }

      // 6. Scrolling Bottom TV News Ticker Crawl
      if (showOverlayTicker) {
        ctx.save();
        const tickH = 34 * ui;
        const tickY = ch - tickH;
        ctx.fillStyle = '#10131D';
        ctx.fillRect(0, tickY, cw, tickH);
        ctx.fillStyle = '#8B80FA';
        ctx.fillRect(0, tickY, 132 * ui, tickH);

        ctx.fillStyle = '#10131D';
        ctx.font = `900 ${Math.round(12 * ui)}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('VIBELOOP NEWS', 16 * ui, tickY + tickH / 2 + 1);

        const rawTicker =
          String(lt.tickerText || 'LIVE BROADCAST ON VIBELOOP TV').trim() + '   •   ';
        ctx.font = `700 ${Math.round(13 * ui)}px Inter, system-ui, sans-serif`;
        const unitW = Math.max(200 * ui, ctx.measureText(rawTicker).width);
        const scrollOffset = (ts * 0.075 * ui) % unitW;

        ctx.beginPath();
        ctx.rect(132 * ui, tickY, cw - 132 * ui, tickH);
        ctx.clip();

        ctx.fillStyle = '#FAFAFA';
        for (let x = 144 * ui - scrollOffset; x < cw + unitW; x += unitW) {
          ctx.fillText(rawTicker, x, tickY + tickH / 2 + 1);
        }
        ctx.restore();
      }

      // Mirror 1280x720 broadcast frame onto shared 854x480 Guest Return Canvas (single GPU stream cloned for up to 15 guests!)
      if (networkRole === 'host' && guestReturnCanvasRef.current) {
        const grc = guestReturnCanvasRef.current;
        const grCtx = grc.getContext('2d');
        if (grCtx) {
          grCtx.drawImage(canvas, 0, 0, grc.width, grc.height);
        }
      }
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, [
    activeImageUrl,
    broadcastSeconds,
    camEnabled,
    virtualCamReady,
    clipEnded,
    clipName,
    clipPaused,
    clipUrl,
    displayName,
    hostSessionActive,
    isRecordingBroadcast,
    joinedStudio,
    ltBadge,
    ltHeadline,
    ltShow,
    ltSubline,
    meetingExited,
    micEnabled,
    networkRole,
    role,
    screenSharing,
    tickerShow,
    tickerText,
    titleRole,
  ]);

  // 7. Toggle Camera / Mic / Screen Share
  async function toggleCamera() {
    const stream = await startLocalCamera();
    if (!stream) return;
    const next = !camEnabled;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setCamEnabled(next);
    if (guestToHostConnRef.current?.open) {
      guestToHostConnRef.current.send({ type: 'guest_media', cameraEnabled: next });
    }
  }

  async function toggleMic() {
    const stream = await startLocalCamera();
    if (!stream) return;
    const next = !micEnabled;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    setMicEnabled(next);
    if (guestToHostConnRef.current?.open) {
      guestToHostConnRef.current.send({ type: 'guest_media', micEnabled: next });
    }
  }

  async function toggleScreenShare() {
    if (screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenSharing(false);
      await updateStudioGraphics({ layout: 'split_interview' });
      return;
    }
    try {
      const disp = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      screenStreamRef.current = disp;
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = disp;
        screenVideoRef.current.play().catch(() => {});
      }
      connectStreamAudioToMaster('screen-share', disp);
      setScreenSharing(true);
      await updateStudioGraphics({ layout: 'screen_news_desk' });
      disp.getVideoTracks()[0].onended = () => {
        setScreenSharing(false);
      };
    } catch {
      notify('Screen sharing cancelled.');
    }
  }

  // 8. Load Pre-Recorded Video Clip into Broadcast (Pause -> Comment -> Continue to End!)
  function handlePickPressClip(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (clipUrl) URL.revokeObjectURL(clipUrl);
    const url = URL.createObjectURL(f);
    setClipUrl(url);
    setClipName(f.name.replace(/\.[^.]+$/, ''));
    setClipPaused(true);
    setClipEnded(false);
    setClipElapsed(0);
    notify('Clip loaded into Studio Slot! Click Play / Pause to Comment anytime.');
  }

  function togglePlayPausePressClip() {
    const el = clipVideoRef.current;
    if (!el || !clipUrl) return;
    if (!clipAudioConnectedRef.current && typeof (el as any).captureStream === 'function') {
      try {
        const cs: MediaStream = (el as any).captureStream();
        connectStreamAudioToMaster('press-clip', cs);
        clipAudioConnectedRef.current = true;
      } catch {}
    }
    if (el.paused || el.ended) {
      if (el.ended) {
        el.currentTime = 0;
        setClipEnded(false);
      }
      el.play()
        .then(() => setClipPaused(false))
        .catch(() => {});
    } else {
      el.pause();
      setClipPaused(true);
    }
  }

  // 9. Update Graphics / Layout Locally + Over P2P DataChannels + Server
  async function updateStudioGraphics(patch: any) {
    setRoom((prev: any) => {
      const mergedLt = patch.lowerThird
        ? normalizeLowerThird({ ...(prev.lowerThird || {}), ...patch.lowerThird })
        : prev.lowerThird;
      const next = {
        ...prev,
        ...(patch.layout ? { layout: patch.layout } : {}),
        ...(patch.title ? { title: patch.title } : {}),
        ...(patch.status ? { status: patch.status } : {}),
        ...(patch.featuredQuestionId !== undefined
          ? { featuredQuestionId: patch.featuredQuestionId }
          : {}),
        ...(patch.featuredCommentId !== undefined
          ? { featuredCommentId: patch.featuredCommentId }
          : {}),
        ...(patch.publishedVideoId ? { publishedVideoId: patch.publishedVideoId } : {}),
        lowerThird: mergedLt,
      };
      next.featuredQuestion = next.featuredQuestionId
        ? (next.questions || []).find((q: any) => q.id === next.featuredQuestionId) || null
        : null;
      next.featuredComment = next.featuredCommentId
        ? (next.comments || []).find((c: any) => c.id === next.featuredCommentId) || null
        : null;
      roomRef.current = next;
      broadcastRoomSyncToPeers(next);
      return next;
    });

    fetch('/api/v1/live', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'update_graphics',
        roomId,
        ...patch,
      }),
    }).catch(() => {});
  }

  async function applyLowerThirdLive(e?: React.FormEvent) {
    if (e) e.preventDefault();
    await updateStudioGraphics({
      title: ltHeadline,
      lowerThird: {
        badge: ltBadge,
        headline: ltHeadline,
        subline: ltSubline,
        showLowerThird: ltShow,
        showTicker: tickerShow,
        tickerText,
      },
    });
    notify('TV Lower-Third & News Ticker updated live on air!');
  }

  // 10. GO LIVE & RECORD Broadcast (Up to 4 Continuous Hours)
  async function startLiveBroadcastAndRecord() {
    const canvas = programCanvasRef.current;
    if (!canvas) return;
    await startLocalCamera();
    const combined = captureProgramStream();

    const candidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const chosenMime =
      candidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) ||
      '';

    streamFileNameRef.current = null;
    localChunksRef.current = [];
    chunkUploadsRef.current = [];
    setDiskBytesWritten(0);
    setBroadcastSeconds(0);

    // Always retain local chunks in browser as guaranteed download/publish source on serverless,
    // AND stream to local disk when running long multi-hour local broadcasts
    if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
      try {
        const initRes = await fetch(
          `/api/v1/videos/stream-chunk?phase=init&mime=${encodeURIComponent(chosenMime || 'video/webm')}`,
          { method: 'POST' }
        );
        if (initRes.ok) {
          const initData = await initRes.json();
          streamFileNameRef.current = initData.fileName || initData.streamFile || null;
        }
      } catch {
        streamFileNameRef.current = null;
      }
    }

    setRecordedBroadcastFile(null);
    setPublishedVideoUrl(null);
    // ~1.05 Mbps video + 128 kbps audio keeps 1-5.5 min HD 720p TV broadcasts <= 48 MB for instant OS Share Sheet (.mp4) attachment!
    const recorder = chosenMime
      ? new MediaRecorder(combined, {
          mimeType: chosenMime,
          videoBitsPerSecond: 1_050_000,
          audioBitsPerSecond: 128_000,
        })
      : new MediaRecorder(combined);

    recorder.ondataavailable = (ev) => {
      if (!ev.data || ev.data.size === 0) return;
      if (streamFileNameRef.current) {
        const p = fetch(
          `/api/v1/videos/stream-chunk?phase=append&file=${encodeURIComponent(streamFileNameRef.current)}`,
          {
            method: 'POST',
            body: ev.data,
          }
        )
          .then((r) => r.json())
          .then((d) => {
            if (d?.totalBytes) setDiskBytesWritten(d.totalBytes);
          })
          .catch(() => {});
        chunkUploadsRef.current.push(p);
      } else {
        localChunksRef.current.push(ev.data);
        setDiskBytesWritten((prev) => prev + ev.data.size);
      }
    };

    recorderRef.current = recorder;
    recorder.start(3000);
    setIsRecordingBroadcast(true);

    broadcastTimerRef.current = setInterval(() => {
      setBroadcastSeconds((s) => {
        if (s + 1 >= 14400) {
          stopAndPublishBroadcast();
          return 14400;
        }
        return s + 1;
      });
    }, 1000);

    await updateStudioGraphics({ status: 'live' });
    notify('🔴 YOU ARE LIVE ON AIR! Recording HD TV Broadcast.');
  }

  async function stopAndPublishBroadcast() {
    if (broadcastTimerRef.current) {
      clearInterval(broadcastTimerRef.current);
      broadcastTimerRef.current = null;
    }
    const rec = recorderRef.current;
    if (!rec) return;

    setPublishingBroadcast(true);
    const finalMime = rec.mimeType || 'video/webm';

    // Capture a crisp 1200x630 HD speaker frame from the live TV Studio canvas before stopping
    // so LinkedIn, Facebook, WhatsApp & OG social cards always show the real broadcast speaker frame!
    let capturedCoverBlob: Blob | null = null;
    try {
      const liveCanvas = programCanvasRef.current;
      if (liveCanvas && liveCanvas.width > 0 && liveCanvas.height > 0) {
        const snap = document.createElement('canvas');
        snap.width = 1200;
        snap.height = 630;
        const sctx = snap.getContext('2d');
        if (sctx) {
          sctx.drawImage(liveCanvas, 0, 0, 1200, 630);
          capturedCoverBlob = await new Promise<Blob | null>((resolve) =>
            snap.toBlob((b) => resolve(b), 'image/jpeg', 0.88)
          );
        }
      }
    } catch {
      capturedCoverBlob = null;
    }

    await new Promise<void>((resolve) => {
      rec.onstop = () => resolve();
      if (rec.state !== 'inactive') {
        rec.stop();
      } else {
        resolve();
      }
    });
    recorderRef.current = null;
    setIsRecordingBroadcast(false);

    await Promise.allSettled(chunkUploadsRef.current);

    let uploadedVideoUrl = '';
    let uploadedMime = finalMime.includes('mp4') ? 'video/mp4' : 'video/webm';
    let uploadedSize = diskBytesWritten;

    if (streamFileNameRef.current) {
      const finRes = await fetch(
        `/api/v1/videos/stream-chunk?phase=finalize&file=${encodeURIComponent(streamFileNameRef.current)}`,
        { method: 'POST' }
      );
      if (finRes.ok) {
        const finData = await finRes.json();
        uploadedVideoUrl = finData.videoUrl;
        uploadedMime = finData.mimeType || uploadedMime;
        uploadedSize = finData.sizeBytes || uploadedSize;
        setPublishedVideoUrl(uploadedVideoUrl);
        setLocalDownloadUrl(`${uploadedVideoUrl}?download=1&name=VibeLoop-TV-${roomId}.mp4`);
        if (uploadedMime.includes('mp4') && uploadedSize > 0 && uploadedSize <= 49 * 1024 * 1024) {
          fetch(uploadedVideoUrl)
            .then((r) => (r.ok ? r.blob() : null))
            .then((b) => {
              if (b && b.size <= 49 * 1024 * 1024) {
                setRecordedBroadcastFile(
                  new File([b], `VibeLoop-TV-${roomId}.mp4`, { type: 'video/mp4' })
                );
              }
            })
            .catch(() => {});
        }
      }
    } else if (localChunksRef.current.length > 0) {
      const blob = new Blob(localChunksRef.current, { type: uploadedMime });
      const dlUrl = URL.createObjectURL(blob);
      setLocalDownloadUrl(dlUrl);
      const ext = uploadedMime.includes('mp4') ? 'mp4' : 'webm';
      const localFile = new File([blob], `VibeLoop-TV-${roomId}.${ext}`, { type: uploadedMime });
      if (ext === 'mp4' && localFile.size <= 49 * 1024 * 1024) {
        setRecordedBroadcastFile(localFile);
      }

      if (session?.authenticated) {
        try {
          const upData = await uploadMediaFile(
            new File([blob], `tv-broadcast-${roomId}.${ext}`, { type: uploadedMime })
          );
          uploadedVideoUrl = upData.videoUrl;
          uploadedSize = upData.sizeBytes;
          setPublishedVideoUrl(upData.videoUrl);
        } catch {
          // Keep local download URL available even if cloud upload is skipped
        }
      }
    }

    if (uploadedVideoUrl && session?.authenticated) {
      let uploadedCoverUrl: string | undefined;
      if (capturedCoverBlob && capturedCoverBlob.size > 0) {
        try {
          const covRes = await uploadMediaFile(
            new File([capturedCoverBlob], `tv-cover-${roomId}.jpg`, { type: 'image/jpeg' })
          );
          if (covRes?.videoUrl) {
            uploadedCoverUrl = covRes.videoUrl;
          }
        } catch {
          // Non-fatal: OG card still renders stylized broadcast card if cover upload is skipped
        }
      }

      const pubRes = await fetch('/api/v1/feed', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'publish_video',
          caption: /FUNERAL|CELEBRATION OF LIFE|WEDDING|PARTY|LIVE EVENT|MEMORIAL/i.test(String(ltBadge || ''))
            ? `📺 ${ltBadge}: ${ltHeadline || room?.title || 'Live Event'} #VibeLoopTV`
            : `📺 ${ltBadge}: ${ltHeadline || room?.title || 'Live TV Broadcast'} #VibeLoopTV #LiveInterview #NewsConference`,
          duration: Math.max(3, broadcastSeconds),
          // Link-only events stay off the public feed; anyone with the link can still watch the replay
          visibility: (room as any)?.isPrivate ? 'private' : 'public',
          broadcastMode: 'tv_broadcast',
          videoUrl: uploadedVideoUrl,
          coverUrl: uploadedCoverUrl,
          // No pre-stamped share file: the share pipeline adds the VibeLoop watermark + end card
          shareMp4Url: undefined,
          mimeType: uploadedMime,
          sizeBytes: uploadedSize,
          liveComments: room?.comments || [],
          takeawayCard: {
            title: `${ltBadge} — Broadcast Summary`,
            bullets: [
              ltHeadline || room?.title || 'Full Television Broadcast',
              ltSubline || 'Recorded live in VibeLoop TV Control Room',
              `${(room?.comments || []).length} Live Presentation Comments · ${(room?.questions || []).length} Press Q&A`,
            ],
          },
        }),
      });
      const pubData = await pubRes.json();
      if (pubRes.ok && pubData?.video?.id) {
        setPublishedVideoId(pubData.video.id);
        await updateStudioGraphics({ status: 'ended', publishedVideoId: pubData.video.id });
        notify('Broadcast published to the Feed & ready to share!');
        setPublishingBroadcast(false);
        return;
      }
    }

    await updateStudioGraphics({ status: 'ended' });
    setPublishingBroadcast(false);
    notify(
      session?.authenticated
        ? 'Broadcast ended! Download copy ready below.'
        : 'Broadcast recorded! Click Download Broadcast File below or Sign In to publish.'
    );
  }

  // 11. Submit Press / Audience Q&A Question (Instant P2P DataChannel + Server Backup)
  async function handleSubmitQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!qaText.trim()) return;
    const newQ = {
      id: 'q-' + Math.random().toString(36).slice(2, 9),
      authorName: qaAuthor.trim() || displayName || 'Audience',
      organization: qaOrg.trim() || 'Live Q&A',
      text: qaText.trim().slice(0, 220),
      createdAt: new Date().toISOString(),
    };

    if (role === 'host') {
      setRoom((prev: any) => {
        const next = {
          ...prev,
          questions: [newQ, ...(prev.questions || [])].slice(0, 80),
        };
        roomRef.current = next;
        broadcastRoomSyncToPeers(next);
        return next;
      });
    } else if (guestToHostConnRef.current?.open) {
      guestToHostConnRef.current.send({ type: 'submit_question', question: newQ });
    }

    fetch('/api/v1/live', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'submit_question',
        roomId,
        authorName: newQ.authorName,
        organization: newQ.organization,
        text: newQ.text,
      }),
    }).catch(() => {});

    setQaText('');
    notify('Question sent to the TV Control Room!');
  }

  // 11b. Submit Real-Time Live Presentation Comment (Instant P2P DataChannel + MongoDB Atlas Sync)
  async function handleSubmitLiveComment(e: React.FormEvent) {
    e.preventDefault();
    if (!liveCommentText.trim()) return;
    const activeSlideIdx =
      tagActiveSlide && presentation?.presentingActive && presentation?.activeDeck
        ? Number(presentation.currentSlideIndex || 0) + 1
        : null;
    const activeSlideObj =
      activeSlideIdx && presentation?.activeDeck?.slides
        ? presentation.activeDeck.slides[activeSlideIdx - 1]
        : null;
    const resolvedAuthorName =
      liveCommentAuthor.trim() ||
      displayName.trim() ||
      session?.profile?.displayName ||
      (session?.profile?.username ? `@${session.profile.username}` : 'Audience');
    const resolvedUsername =
      session?.profile?.username ||
      resolvedAuthorName
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 24) ||
      'viewer';

    const newComment = {
      id: 'lc-' + Math.random().toString(36).slice(2, 9),
      authorName: resolvedAuthorName,
      authorUsername: resolvedUsername,
      authorRole: role,
      authorColor: role === 'host' ? '#7466F5' : role === 'guest' ? '#21C9B7' : '#38BDF8',
      body: liveCommentText.trim().slice(0, 500),
      parentId: liveCommentReplyTo?.id || null,
      slideNumber: activeSlideIdx,
      slideTitle: activeSlideObj?.title || null,
      reactions: {},
      createdAt: new Date().toISOString(),
    };

    if (role === 'host') {
      setRoom((prev: any) => {
        const next = {
          ...prev,
          comments: [newComment, ...(prev.comments || [])].slice(0, 200),
        };
        roomRef.current = next;
        broadcastRoomSyncToPeers(next);
        return next;
      });
    } else {
      setRoom((prev: any) => ({
        ...prev,
        comments: [newComment, ...(prev.comments || [])].slice(0, 200),
      }));
      if (guestToHostConnRef.current?.open) {
        guestToHostConnRef.current.send({ type: 'submit_live_comment', comment: newComment });
      }
    }

    fetch('/api/v1/live', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'add_live_comment',
        roomId,
        id: newComment.id,
        authorName: newComment.authorName,
        authorUsername: newComment.authorUsername,
        authorRole: newComment.authorRole,
        authorColor: newComment.authorColor,
        body: newComment.body,
        parentId: newComment.parentId,
        slideNumber: newComment.slideNumber,
        slideTitle: newComment.slideTitle,
      }),
    }).catch(() => {});

    setLiveCommentText('');
    setLiveCommentReplyTo(null);
    notify('💬 Live comment posted!');
  }

  function handleSendVlgTribute(emoji: string, label: string) {
    const resolvedAuthorName =
      liveCommentAuthor.trim() ||
      displayName.trim() ||
      session?.profile?.displayName ||
      (session?.profile?.username ? `@${session.profile.username}` : 'Audience');
    const resolvedUsername =
      session?.profile?.username ||
      resolvedAuthorName
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 24) ||
      'viewer';
    const newComment = {
      id: 'lc-vlg-' + Math.random().toString(36).slice(2, 9),
      authorName: resolvedAuthorName,
      authorUsername: resolvedUsername,
      authorRole: role,
      authorColor: '#FACC15',
      body: `${emoji} VLG Tribute · ${label}`,
      parentId: null,
      slideNumber: null,
      slideTitle: null,
      reactions: { [emoji]: 1 },
      createdAt: new Date().toISOString(),
    };

    if (role === 'host') {
      setRoom((prev: any) => {
        const next = {
          ...prev,
          comments: [newComment, ...(prev.comments || [])].slice(0, 200),
        };
        roomRef.current = next;
        broadcastRoomSyncToPeers(next);
        return next;
      });
    } else {
      setRoom((prev: any) => ({
        ...prev,
        comments: [newComment, ...(prev.comments || [])].slice(0, 200),
      }));
      if (guestToHostConnRef.current?.open) {
        guestToHostConnRef.current.send({ type: 'submit_live_comment', comment: newComment });
      }
    }

    fetch('/api/v1/live', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'add_live_comment',
        roomId,
        id: newComment.id,
        authorName: newComment.authorName,
        authorUsername: newComment.authorUsername,
        authorRole: newComment.authorRole,
        authorColor: newComment.authorColor,
        body: newComment.body,
        parentId: null,
      }),
    }).catch(() => {});

    notify(`${emoji} VLG · ${label} sent to the Live Broadcast!`);
  }

  function handleReactLiveComment(commentId: string, emoji: string) {
    setRoom((prev: any) => {
      const next = {
        ...prev,
        comments: (prev.comments || []).map((c: any) => {
          if (c.id !== commentId) return c;
          const rx = { ...(c.reactions || {}) };
          rx[emoji] = Number(rx[emoji] || 0) + 1;
          return { ...c, reactions: rx };
        }),
      };
      roomRef.current = next;
      if (role === 'host') {
        broadcastRoomSyncToPeers(next);
      } else if (guestToHostConnRef.current?.open) {
        guestToHostConnRef.current.send({ type: 'react_live_comment', commentId, emoji });
      }
      return next;
    });

    fetch('/api/v1/live', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'react_live_comment',
        roomId,
        commentId,
        emoji,
      }),
    }).catch(() => {});
  }

  // Presentation & Laser Real-Time Broadcast Helpers
  const handleUpdatePresentation = useCallback(
    (
      nextPres: LiveRoomPresentationState,
      opts?: {
        persistServer?: boolean;
        switchRoomLayout?: 'slide_cinema' | 'slide_fullscreen' | 'screen_news_desk' | 'panel_grid';
      }
    ) => {
      setPresentation(nextPres);
      presentationRef.current = nextPres;

      if (opts?.switchRoomLayout && role === 'host') {
        updateStudioGraphics({ layout: opts.switchRoomLayout });
      }

      const packet = {
        type: 'presentation_sync',
        presentation: nextPres,
        ...(opts?.switchRoomLayout ? { switchRoomLayout: opts.switchRoomLayout } : {}),
      };

      if (role === 'host') {
        Object.values(hostDataConnsRef.current).forEach((conn: any) => {
          try {
            if (conn?.open) conn.send(packet);
          } catch {}
        });
      } else if (guestToHostConnRef.current?.open) {
        try {
          guestToHostConnRef.current.send(packet);
        } catch {}
      }

      if (opts?.persistServer) {
        fetch('/api/v1/presentations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...nextPres,
            action: 'sync_stage',
            roomId,
            actorName: displayName || 'Presenter',
          }),
        }).catch(() => {});
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [displayName, role, roomId]
  );

  const handleLaserMove = useCallback(
    (nextLaser: LaserPointerState | null) => {
      setLaser(nextLaser);
      laserRef.current = nextLaser;
      const packet = { type: 'presentation_laser', laser: nextLaser };
      if (role === 'host') {
        Object.values(hostDataConnsRef.current).forEach((conn: any) => {
          try {
            if (conn?.open) conn.send(packet);
          } catch {}
        });
      } else if (guestToHostConnRef.current?.open) {
        try {
          guestToHostConnRef.current.send(packet);
        } catch {}
      }
    },
    [role]
  );

  const handleMaterialsChange = useCallback(
    (nextMaterials: StoredEducationMaterial[]) => {
      setMaterials(nextMaterials);
      const packet = { type: 'materials_sync', materials: nextMaterials };
      if (role === 'host') {
        Object.values(hostDataConnsRef.current).forEach((conn: any) => {
          try {
            if (conn?.open) conn.send(packet);
          } catch {}
        });
      } else if (guestToHostConnRef.current?.open) {
        try {
          guestToHostConnRef.current.send(packet);
        } catch {}
      }
    },
    [role]
  );

  useEffect(() => {
    const onFsChange = () => {
      setStageFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (projectorTrackCleanupRef.current) {
        projectorTrackCleanupRef.current();
        projectorTrackCleanupRef.current = null;
      }
      if (projectorWinRef.current && !projectorWinRef.current.closed) {
        try {
          projectorWinRef.current.close();
        } catch {}
      }
    };
  }, []);

  const toggleStageFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (programStageWrapRef.current?.requestFullscreen) {
        await programStageWrapRef.current.requestFullscreen();
      }
    } catch {
      notify('Press F11 to toggle full-screen display for your projector.');
    }
  }, [notify]);

  const openProjectorWindow = useCallback(() => {
    if (projectorWinRef.current && !projectorWinRef.current.closed) {
      projectorWinRef.current.focus();
      notify('📽️ Projector Display focused — drag it to your Extended Projector screen & click Fullscreen!');
      return;
    }
    const canvas = programCanvasRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function') {
      notify('Stage canvas is initializing — try again in 1 second.');
      return;
    }
    const projWin = window.open(
      '',
      'vibeloop_projector_out',
      'popup=yes,width=1280,height=720,menubar=no,toolbar=no,location=no,status=no'
    );
    if (!projWin) {
      notify('Allow pop-ups for this site to open the dedicated Projector Display window.');
      return;
    }

    const stageStream = canvas.captureStream(30);
    const combined = new MediaStream();
    stageStream.getVideoTracks().forEach((t) => combined.addTrack(t));
    if (masterAudioDestRef.current) {
      masterAudioDestRef.current.stream.getAudioTracks().forEach((t) => {
        try {
          combined.addTrack(t.clone());
        } catch {}
      });
    }

    const doc = projWin.document;
    doc.open();
    doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>VibeLoop Projector Output — Clean Stage Display</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #000; overflow: hidden; font-family: system-ui, -apple-system, sans-serif; }
    video { width: 100vw; height: 100vh; object-fit: contain; background: #000; display: block; }
    #bar {
      position: fixed; top: 14px; left: 50%; transform: translateX(-50%);
      display: flex; align-items: center; gap: 10px; padding: 8px 14px;
      border-radius: 999px; background: rgba(16, 19, 29, 0.9);
      border: 1px solid rgba(116, 102, 245, 0.6); color: #FAFAFA;
      box-shadow: 0 12px 32px rgba(0,0,0,0.65); transition: opacity 0.3s ease; z-index: 20;
    }
    body.idle #bar { opacity: 0; pointer-events: none; }
    button {
      padding: 7px 13px; border-radius: 999px; border: 1px solid #34394C;
      background: #282D40; color: #FAFAFA; font-size: 12px; font-weight: 800; cursor: pointer;
    }
    button.primary { background: #7466F5; border-color: #8B7FF9; color: #FFF; }
  </style>
</head>
<body>
  <div id="bar">
    <span style="font-size:12px;font-weight:900;color:#21C9B7;">📽️ Projector Clean Stage</span>
    <span style="font-size:11px;color:#A8AEC2;">Drag to Extended Projector →</span>
    <button id="fsBtn" class="primary">⛶ Fullscreen on Projector</button>
    <button id="audBtn">🔇 Projector Muted (No Echo)</button>
    <button id="closeBtn">✕ Close</button>
  </div>
  <video id="projVid" autoplay playsinline muted></video>
  <script>
    let idleTimer = null;
    const resetIdle = () => {
      document.body.classList.remove('idle');
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => document.body.classList.add('idle'), 3200);
    };
    window.addEventListener('mousemove', resetIdle);
    window.addEventListener('click', resetIdle);
    resetIdle();
    document.getElementById('fsBtn').onclick = async () => {
      if (document.fullscreenElement) { await document.exitFullscreen(); }
      else { await document.documentElement.requestFullscreen(); }
    };
    document.getElementById('audBtn').onclick = (e) => {
      const v = document.getElementById('projVid');
      v.muted = !v.muted;
      e.target.textContent = v.muted ? '🔇 Projector Muted (No Echo)' : '🔊 HDMI Projector Audio ON';
    };
    document.getElementById('closeBtn').onclick = () => window.close();
  </script>
</body>
</html>`);
    doc.close();

    const vid = doc.getElementById('projVid') as HTMLVideoElement | null;
    if (vid) {
      vid.srcObject = combined;
      vid.play().catch(() => {});
    }

    const cleanupTracks = () => {
      combined.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      setProjectorActive(false);
    };
    projectorTrackCleanupRef.current = cleanupTracks;
    projectorWinRef.current = projWin;
    setProjectorActive(true);

    const watchClose = setInterval(() => {
      if (!projectorWinRef.current || projectorWinRef.current.closed) {
        clearInterval(watchClose);
        cleanupTracks();
        projectorWinRef.current = null;
      }
    }, 1000);

    notify('📽️ Projector Display opened! Drag that window onto your Projector & click Fullscreen.');
  }, [notify]);

  const resolvedHostHandle =
    session?.profile?.username || urlHostHint || room?.hostUsername || 'vibeloop_host';
  const resolvedShowHeadline =
    ltHeadline || room?.title || 'Live News Conference & Exclusive Interview';
  const resolvedShowBadge = ltBadge || room?.lowerThird?.badge || 'LIVE INTERVIEW';

  const guestInviteParams = new URLSearchParams({
    role: 'guest',
    title: resolvedShowHeadline.slice(0, 90),
    badge: resolvedShowBadge.slice(0, 36),
    host: resolvedHostHandle.slice(0, 36),
  });
  const guestInvitePath = `/live/${encodeURIComponent(roomId)}?${guestInviteParams.toString()}`;
  const guestInviteUrl = `${shareOrigin}${guestInvitePath}`;
  const viewerWatchUrl = `${shareOrigin}/live/${encodeURIComponent(roomId)}?role=viewer`;
  const guestOgCardPath = `/api/v1/og/live/${encodeURIComponent(roomId)}?${guestInviteParams.toString()}`;
  const activeGuestList = Object.values(p2pGuests);

  const shareLiveRoomToPlatform = async (
    platform: 'whatsapp' | 'messenger' | 'facebook' | 'linkedin' | 'instagram',
    linkType: 'watch' | 'guest' = 'watch'
  ) => {
    const targetUrl = linkType === 'guest' ? guestInviteUrl : viewerWatchUrl;
    const headline = ltHeadline || room?.title || 'Live News Conference & Exclusive Interview';
    const hostHandle = session?.user?.username || room?.hostUsername || 'vibeloop';
    const ogCardUrl =
      linkType === 'guest'
        ? `${shareOrigin}${guestOgCardPath}&tpl=exec2`
        : `${shareOrigin}/api/v1/og/live/${encodeURIComponent(roomId)}?role=viewer&title=${encodeURIComponent(
            headline
          )}&host=${encodeURIComponent(hostHandle)}&tpl=exec2`;

    const ctx: SocialVideoShareContext = {
      platform,
      videoId: '',
      creatorUsername: hostHandle,
      creatorDisplayName: displayName || room?.hostDisplayName || hostHandle,
      headlineTitle: headline,
      subtitleLine:
        linkType === 'guest' ? 'VIP GUEST STUDIO PASS' : 'LIVE ON VIBELOOP TV',
      descriptionLine: headline,
      badgeLabel: linkType === 'guest' ? '🎙 VIP GUEST PASS' : '🔴 LIVE BROADCAST',
      ogCardUrl,
      captionOnly: headline,
      publicVideoLink: targetUrl,
      dlFileName: `VibeLoop-Live-${roomId}.mp4`,
      mp4File: null,
      mediaUrl: '',
    };

    launchDesktopSocialVideoFlow(ctx);
    setSocialPublisherCtx(ctx);
    notify(
      `Opened ${platform.charAt(0).toUpperCase() + platform.slice(1)} with your Executive VibeLoop Card!`
    );
  };

  const shareSavedBroadcastToPlatform = async (
    platform: 'whatsapp' | 'messenger' | 'facebook' | 'linkedin' | 'instagram'
  ) => {
    const headline = ltHeadline || room?.title || 'Live TV Broadcast';
    const hostHandle = session?.user?.username || room?.hostUsername || 'vibeloop';
    const publicVideoLink = publishedVideoId
      ? `${shareOrigin}/v/${encodeURIComponent(publishedVideoId)}`
      : viewerWatchUrl;
    const dlName = `VibeLoop-TV-@${hostHandle}-${publishedVideoId || roomId}.mp4`;
    const ogCardUrl = publishedVideoId
      ? `${shareOrigin}/api/v1/og/${encodeURIComponent(publishedVideoId)}?tpl=exec2`
      : `${shareOrigin}/api/v1/og/live/${encodeURIComponent(roomId)}?role=viewer&title=${encodeURIComponent(
          headline
        )}&host=${encodeURIComponent(hostHandle)}&tpl=exec2`;

    const ctx: SocialVideoShareContext = {
      platform,
      videoId: publishedVideoId || '',
      creatorUsername: hostHandle,
      creatorDisplayName: displayName || room?.hostDisplayName || hostHandle,
      headlineTitle: headline,
      subtitleLine: `${ltBadge} · VIBELOOP TV`,
      descriptionLine: headline,
      badgeLabel: `📺 TV BROADCAST`,
      durationSec: broadcastSeconds || undefined,
      ogCardUrl,
      captionOnly: headline,
      publicVideoLink,
      dlFileName: dlName,
      mp4File: recordedBroadcastFile || null,
      mediaUrl: publishedVideoUrl || localDownloadUrl || '',
    };
    launchDesktopSocialVideoFlow(ctx);
    setSocialPublisherCtx(ctx);
    notify(
      `Opened ${platform.charAt(0).toUpperCase() + platform.slice(1)} with your Executive VibeLoop Card!`
    );
  };

  // 12. Leave / Close / End Meeting Actions (Mid-Meeting & Post-Meeting)
  const handleGuestOrViewerLeave = (navigateToHub = false) => {
    try {
      if (guestToHostConnRef.current?.open) {
        guestToHostConnRef.current.send({
          type: 'guest_leave',
          displayName: guestLiveMetaRef.current.displayName || displayName || 'Guest',
        });
      }
    } catch {}
    fetch('/api/v1/live', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'leave_room', roomId, peerId }),
      keepalive: true,
    }).catch(() => {});

    shutdownLocalMediaAndConnections();
    setJoinedStudio(false);
    if (navigateToHub) {
      router.push('/live');
      return;
    }
    setMeetingExited('left_by_self');
  };

  const handleHostEndAndCloseForAll = async (
    saveIfRecording = true,
    navigateToHub = false
  ) => {
    setClosingMeeting(true);
    try {
      if (isRecordingBroadcast && saveIfRecording) {
        await stopAndPublishBroadcast();
      } else if (isRecordingBroadcast && !saveIfRecording) {
        if (broadcastTimerRef.current) {
          clearInterval(broadcastTimerRef.current);
          broadcastTimerRef.current = null;
        }
        if (recorderRef.current) {
          try {
            if (recorderRef.current.state !== 'inactive') recorderRef.current.stop();
          } catch {}
          recorderRef.current = null;
        }
        setIsRecordingBroadcast(false);
      }

      closingRoomRef.current = true;
      // Stop local camera & mic hardware tracks immediately at 0ms
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => {
          try {
            t.stop();
          } catch {}
        });
        localStreamRef.current = null;
      }

      const endPacket = {
        type: 'meeting_closed',
        hostName: displayName || room?.hostDisplayName || 'Host',
        publishedVideoId: roomRef.current?.publishedVideoId || publishedVideoId || null,
      };
      Object.values(hostDataConnsRef.current).forEach((conn: any) => {
        try {
          if (conn?.open) conn.send(endPacket);
        } catch {}
      });
      // Also push endPacket to any guest registered via MediaConnection whose DataChannel was still negotiating
      if (peerInstanceRef.current && !peerInstanceRef.current.destroyed) {
        for (const gPeerId of Object.keys(p2pGuestsRef.current)) {
          if (!hostDataConnsRef.current[gPeerId]?.open) {
            try {
              const extraConn = peerInstanceRef.current.connect(gPeerId, { reliable: true });
              extraConn.on('open', () => {
                try {
                  extraConn.send(endPacket);
                } catch {}
              });
            } catch {}
          }
        }
      }

      await Promise.all([
        fetch('/api/v1/live', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'close_room', roomId }),
          keepalive: true,
        }).catch(() => {}),
        new Promise((r) => setTimeout(r, 350)),
      ]);

      setRoom((prev: any) => (prev ? { ...prev, status: 'ended', participants: [] } : prev));
      shutdownLocalMediaAndConnections();
      setShowExitConfirmModal(false);

      if (navigateToHub) {
        router.push('/live');
        return;
      }
      setMeetingExited('ended_for_all');
    } finally {
      setClosingMeeting(false);
    }
  };

  const handleHostLeaveOnly = () => {
    fetch('/api/v1/live', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'leave_room', roomId, peerId }),
      keepalive: true,
    }).catch(() => {});
    shutdownLocalMediaAndConnections();
    setShowExitConfirmModal(false);
    router.push('/live');
  };

  const handlePrimaryExitClick = () => {
    if (role !== 'host') {
      handleGuestOrViewerLeave(false);
      return;
    }
    if (isRecordingBroadcast || activeGuestList.length > 0) {
      setShowExitConfirmModal(true);
      return;
    }
    // No active recording and 0 connected guests -> close cleanly in 1 click!
    handleHostEndAndCloseForAll(false, !(publishedVideoId || localDownloadUrl));
  };

  const handleKickGuest = (targetPeerId: string, guestName: string) => {
    try {
      const conn = hostDataConnsRef.current[targetPeerId];
      if (conn?.open) {
        conn.send({ type: 'kicked_by_host' });
        setTimeout(() => {
          try {
            conn.close?.();
          } catch {}
        }, 80);
      }
    } catch {}
    delete hostDataConnsRef.current[targetPeerId];
    delete remoteStreamsRef.current[targetPeerId];
    delete perGuestAudioDestsRef.current[targetPeerId];
    if (remoteVideoElsRef.current[targetPeerId]) {
      try {
        remoteVideoElsRef.current[targetPeerId].srcObject = null;
      } catch {}
      delete remoteVideoElsRef.current[targetPeerId];
    }
    setRemotePeerIds(Object.keys(remoteStreamsRef.current));
    setP2pGuests((prev) => {
      const copy = { ...prev };
      delete copy[targetPeerId];
      return copy;
    });
    notify(`Removed ${guestName} from the studio.`);
  };

  const handleRejoinMeeting = () => {
    closingRoomRef.current = false;
    joinedAtMsRef.current = Date.now();
    p2pRoomSyncedRef.current = false;
    setMeetingExited(null);
    if (role === 'host') {
      setJoinedStudio(true);
    } else if (role === 'viewer') {
      setJoinedStudio(true);
    } else {
      setJoinedStudio(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        maxWidth: '100vw',
        overflowX: 'hidden',
        boxSizing: 'border-box',
        background: '#10131D',
        color: '#FAFAFA',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <style>{`
        @media (max-width: 1120px) {
          .vl-live-main-grid {
            grid-template-columns: minmax(0, 1fr) !important;
          }
        }
      `}</style>
      {/* Hidden source elements used by the 1280x720 Television Compositor */}
      <video ref={localVideoRef} autoPlay playsInline muted style={{ display: 'none' }} />
      <video ref={screenVideoRef} autoPlay playsInline muted style={{ display: 'none' }} />
      <video
        ref={clipVideoRef}
        src={clipUrl || undefined}
        playsInline
        loop
        autoPlay
        onLoadedMetadata={(e) => {
          setClipTotal(e.currentTarget.duration || 0);
          if (!clipPaused) {
            e.currentTarget.play().catch(() => {
              e.currentTarget.muted = true;
              e.currentTarget.play().catch(() => {});
            });
          }
        }}
        onTimeUpdate={(e) => setClipElapsed(e.currentTarget.currentTime || 0)}
        onEnded={() => {
          setClipPaused(true);
          setClipEnded(true);
        }}
        style={{
          position: 'fixed',
          left: -9999,
          top: 0,
          width: 4,
          height: 4,
          opacity: 0.01,
          pointerEvents: 'none',
        }}
      />
      {/* Real DOM-mounted rack for up to 16 remote WebRTC <video> & <audio> streams (prevents detached-element throttling on Guest #5..#16) */}
      <div
        ref={hiddenMediaRackRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: -9999,
          top: 0,
          width: 4,
          height: 4,
          opacity: 0.01,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      />

      {/* Top Studio Header */}
      <header
        style={{
          minHeight: 60,
          padding: '8px 20px',
          borderBottom: '1px solid #2C3144',
          background: '#0D0D11',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link
            href="/live"
            style={{
              color: '#A8AEC2',
              textDecoration: 'none',
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            ← Studios
          </Link>
          <span
            style={{
              padding: '4px 10px',
              borderRadius: 999,
              background:
                room?.status === 'live' || isRecordingBroadcast ? '#DC2626' : '#34394C',
              color: '#FFFFFF',
              fontSize: 11,
              fontWeight: 900,
            }}
          >
            {room?.status === 'live' || isRecordingBroadcast ? '🔴 LIVE ON AIR' : '🎙 STUDIO READY'}
          </span>
          <strong style={{ fontSize: 14 }}>
            {room?.title || 'VibeLoop Live TV Studio'}{' '}
            <code style={{ color: '#8B91A8' }}>({roomId})</code>
          </strong>
          <span
            style={{
              fontSize: 11,
              color: p2pStatus === 'ready' ? '#7466F5' : '#A8AEC2',
              fontWeight: 700,
            }}
          >
            {p2pStatus === 'ready' ? '● Global Guest Line Ready' : '● Connecting Studio Line...'}
          </span>
        </div>

        {/* Role Mode Switcher + Feed Return */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              display: 'flex',
              padding: 3,
              borderRadius: 999,
              background: '#282D40',
              border: '1px solid #34394C',
            }}
          >
            {(
              [
                { id: 'host', label: '🎛 Host Control Room' },
                { id: 'guest', label: '🎙 Guest Stage' },
                { id: 'viewer', label: '📺 Viewer / Press' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => switchStudioRole(tab.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: 'none',
                  background: role === tab.id ? '#7466F5' : 'transparent',
                  color: role === tab.id ? '#FFFFFF' : '#A8AEC2',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Link
            href="/"
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              border: '1px solid #34394C',
              color: '#E4E4E7',
              textDecoration: 'none',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            Feed
          </Link>

          {!meetingExited && (
            <button
              type="button"
              disabled={closingMeeting}
              onClick={handlePrimaryExitClick}
              style={{
                padding: '7px 14px',
                borderRadius: 999,
                border: '1px solid rgba(248, 113, 113, 0.7)',
                background: 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 900,
                cursor: closingMeeting ? 'wait' : 'pointer',
                boxShadow: '0 6px 18px rgba(220, 38, 38, 0.35)',
              }}
            >
              {role === 'host'
                ? '🚪 End / Exit Meeting'
                : role === 'guest'
                ? '🚪 Leave Meeting'
                : '🚪 Exit Broadcast'}
            </button>
          )}
        </div>
      </header>

      {/* HOST END / EXIT MEETING CONFIRMATION MODAL */}
      {showExitConfirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="End or Exit Meeting"
          onClick={() => !closingMeeting && setShowExitConfirmModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10040,
            background: 'rgba(6, 9, 18, 0.82)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 460,
              width: '100%',
              padding: 24,
              borderRadius: 20,
              background: '#181C2B',
              border: '1px solid #38415E',
              boxShadow: '0 26px 65px rgba(0,0,0,0.75)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 900, color: '#F87171', letterSpacing: 0.4 }}>
              🚪 END OR EXIT LIVE STUDIO MEETING
            </div>
            <h3 style={{ margin: 0, fontSize: 19, fontWeight: 900, color: '#FFFFFF' }}>
              {isRecordingBroadcast
                ? 'You are currently recording on air — how would you like to exit?'
                : `Close meeting for ${activeGuestList.length} connected guest(s), or leave only?`}
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: '#A8AEC2', lineHeight: 1.5 }}>
              Ending the meeting for everyone disconnects all remote guests, closes this studio room,
              and turns off all cameras and microphones immediately.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 4 }}>
              <button
                type="button"
                disabled={closingMeeting}
                onClick={() => handleHostEndAndCloseForAll(true, false)}
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  border: 'none',
                  background: 'linear-gradient(90deg, #EF4444, #DC2626)',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 900,
                  cursor: closingMeeting ? 'wait' : 'pointer',
                }}
              >
                {closingMeeting
                  ? 'Closing Meeting...'
                  : isRecordingBroadcast
                  ? '💾 Save Broadcast Recording & End Meeting for Everyone'
                  : '⏹ End & Close Meeting for Everyone'}
              </button>

              {isRecordingBroadcast && (
                <button
                  type="button"
                  disabled={closingMeeting}
                  onClick={() => handleHostEndAndCloseForAll(false, true)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: '1px solid rgba(248, 113, 113, 0.45)',
                    background: 'rgba(220, 38, 38, 0.14)',
                    color: '#FCA5A5',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: closingMeeting ? 'wait' : 'pointer',
                  }}
                >
                  ✕ Discard Recording &amp; Close Meeting Now
                </button>
              )}

              <button
                type="button"
                disabled={closingMeeting}
                onClick={handleHostLeaveOnly}
                style={{
                  padding: '10px 14px',
                  borderRadius: 12,
                  border: '1px solid #343C56',
                  background: '#24293D',
                  color: '#E2E8F0',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🚪 Leave Studio Only (Keep Room Link Open)
              </button>

              <button
                type="button"
                disabled={closingMeeting}
                onClick={() => setShowExitConfirmModal(false)}
                style={{
                  padding: '9px 14px',
                  borderRadius: 12,
                  border: 'none',
                  background: 'transparent',
                  color: '#94A3B8',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Cancel — Stay in Meeting
              </button>
            </div>
          </div>
        </div>
      )}

      <SocialVideoPublisherModal
        context={socialPublisherCtx}
        onClose={() => setSocialPublisherCtx(null)}
        onNotify={notify}
      />

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            zIndex: 90,
            padding: '12px 16px',
            borderRadius: 12,
            background: '#1C2030',
            border: '1px solid #7466F5',
            color: '#FAFAFA',
            fontSize: 13,
            fontWeight: 700,
            boxShadow: '0 12px 30px rgba(0,0,0,0.55)',
          }}
        >
          {toast}
        </div>
      )}

      {/* POST-MEETING / EXITED CLEAN SUMMARY CARD */}
      {meetingExited && (
        <div
          style={{
            maxWidth: 680,
            margin: '44px auto',
            padding: '28px 26px',
            borderRadius: 22,
            background: '#1C2030',
            border: '1px solid #34394C',
            boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <span
              style={{
                display: 'inline-block',
                padding: '5px 12px',
                borderRadius: 999,
                background: 'rgba(33, 201, 183, 0.16)',
                border: '1px solid rgba(33, 201, 183, 0.45)',
                color: '#5EEAD4',
                fontSize: 11,
                fontWeight: 900,
                letterSpacing: 0.4,
                marginBottom: 10,
              }}
            >
              {meetingExited === 'ended_for_all'
                ? '✓ MEETING ENDED & STUDIO CLOSED'
                : meetingExited === 'closed_by_host'
                ? '📡 MEETING ENDED BY HOST'
                : meetingExited === 'removed_by_host'
                ? '🚪 DISCONNECTED FROM STUDIO'
                : '👋 YOU LEFT THE MEETING'}
            </span>
            <h2 style={{ margin: '0 0 8px', fontSize: 23, fontWeight: 900, color: '#FFFFFF' }}>
              {meetingExited === 'ended_for_all'
                ? `Closed “${room?.title || 'Live TV Studio'}”`
                : meetingExited === 'closed_by_host'
                ? 'The host has closed this meeting'
                : `You exited “${room?.title || 'Live TV Studio'}”`}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#A8AEC2', lineHeight: 1.55 }}>
              📷 Your camera and 🎙 microphone have been turned off and disconnected cleanly.
            </p>
          </div>

          {(publishedVideoId || localDownloadUrl) && (
            <div
              style={{
                padding: '14px 16px',
                borderRadius: 14,
                background: 'rgba(116, 102, 245, 0.14)',
                border: '1px solid rgba(116, 102, 245, 0.5)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800, color: '#ECFCCB' }}>
                ✅ Your recorded HD broadcast is ready to download or share:
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {publishedVideoId && (
                  <Link
                    href={`/?v=${publishedVideoId}&share=1`}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 999,
                      background: '#7466F5',
                      color: '#FFFFFF',
                      fontWeight: 900,
                      fontSize: 12,
                      textDecoration: 'none',
                    }}
                  >
                    🖼 Open Framed Share Studio →
                  </Link>
                )}
                {localDownloadUrl && (
                  <a
                    href={localDownloadUrl}
                    download={`VibeLoop-TV-${roomId}.mp4`}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 999,
                      background: '#282D40',
                      border: '1px solid #3F3F46',
                      color: '#FAFAFA',
                      fontWeight: 800,
                      fontSize: 12,
                      textDecoration: 'none',
                    }}
                  >
                    ⬇ Download Broadcast MP4
                  </a>
                )}
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 10,
              flexWrap: 'wrap',
              paddingTop: 4,
            }}
          >
            <Link
              href="/live"
              style={{
                padding: '12px 20px',
                borderRadius: 12,
                background: '#7466F5',
                color: '#FFFFFF',
                fontSize: 14,
                fontWeight: 900,
                textDecoration: 'none',
              }}
            >
              📺 Return to Live TV Studio Hub →
            </Link>
            <Link
              href="/"
              style={{
                padding: '12px 18px',
                borderRadius: 12,
                border: '1px solid #34394C',
                background: '#282D40',
                color: '#FAFAFA',
                fontSize: 13,
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              🏠 Back to Video Feed
            </Link>
            {meetingExited !== 'removed_by_host' && (
              <button
                type="button"
                onClick={handleRejoinMeeting}
                style={{
                  padding: '12px 18px',
                  borderRadius: 12,
                  border: '1px solid rgba(56, 189, 248, 0.45)',
                  background: 'rgba(56, 189, 248, 0.12)',
                  color: '#7DD3FC',
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🔄 Rejoin Studio
              </button>
            )}
          </div>
        </div>
      )}

      {/* BRANDED VIBELOOP STUDIO GUEST INVITATION & GREEN ROOM TEMPLATE */}
      {!meetingExited && role === 'guest' && !joinedStudio && (
        <div
          style={{
            maxWidth: 880,
            margin: '32px auto',
            borderRadius: 24,
            overflow: 'hidden',
            background: '#161A29',
            border: '1.5px solid rgba(116, 102, 245, 0.55)',
            boxShadow: '0 28px 70px rgba(0, 0, 0, 0.65)',
          }}
        >
          {/* Top Branded VibeLoop Studio Invitation Banner */}
          <div
            style={{
              padding: '20px 26px',
              background: activeImageUrl
                ? `linear-gradient(135deg, rgba(4, 13, 33, 0.88) 0%, rgba(30, 27, 75, 0.86) 100%), url("${activeImageUrl}") center/cover no-repeat`
                : 'linear-gradient(135deg, #071128 0%, #161B3D 55%, #2B246C 100%)',
              borderBottom: '1px solid rgba(116, 102, 245, 0.38)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 11,
                  background: 'linear-gradient(135deg, #7466F5 0%, #38BDF8 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 22,
                  fontWeight: 900,
                  color: '#FFFFFF',
                  boxShadow: '0 8px 20px rgba(116, 102, 245, 0.45)',
                }}
              >
                V
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 900, color: '#7DD3FC', letterSpacing: 0.6 }}>
                  🎙 OFFICIAL VIBELOOP LIVE TV — VIP GUEST STUDIO PASS
                </div>
                <div style={{ fontSize: 20, fontWeight: 900, color: '#FFFFFF', marginTop: 2 }}>
                  {room?.title || 'Live TV Interview & Panel'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                style={{
                  padding: '5px 11px',
                  borderRadius: 999,
                  background: 'rgba(116, 102, 245, 0.28)',
                  border: '1px solid rgba(165, 180, 252, 0.5)',
                  color: '#E0E7FF',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                {room?.lowerThird?.badge || ltBadge || 'LIVE STUDIO'}
              </span>
              <span
                style={{
                  padding: '5px 11px',
                  borderRadius: 999,
                  background: 'rgba(33, 201, 183, 0.18)',
                  border: '1px solid rgba(33, 201, 183, 0.45)',
                  color: '#5EEAD4',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                Hosted by @{urlHostHint || room?.hostUsername || 'studio_anchor'}
              </span>
            </div>
          </div>

          {/* 2-Column Green Room Check: Live Mirror Camera Preview + Guest Nameplate Setup */}
          <div
            style={{
              padding: 24,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 22,
              alignItems: 'center',
            }}
          >
            {/* Left: Live 16:9 Camera Mirror + Nameplate Preview + Mic Meter */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '16 / 9',
                  borderRadius: 16,
                  overflow: 'hidden',
                  background: '#070B14',
                  border: '2px solid #38BDF8',
                  boxShadow: '0 14px 34px rgba(0,0,0,0.45)',
                }}
              >
                <video
                  ref={greenRoomVideoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    transform: 'scaleX(-1)',
                    display: camEnabled ? 'block' : 'none',
                  }}
                />
                {!camEnabled && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      color: '#94A3B8',
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    <div
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: 29,
                        background: '#1E293B',
                        border: '2px solid #38BDF8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 24,
                        fontWeight: 900,
                        color: '#FFFFFF',
                      }}
                    >
                      {(displayName || 'G')[0]?.toUpperCase() || 'G'}
                    </div>
                    <span>Camera Off — Audio-Only Branded Card Ready</span>
                  </div>
                )}

                {/* Live TV Nameplate Preview Overlay */}
                <div
                  style={{
                    position: 'absolute',
                    left: 12,
                    bottom: 10,
                    padding: '6px 12px',
                    borderRadius: 8,
                    background: 'rgba(9, 9, 11, 0.86)',
                    border: '1px solid rgba(56, 189, 248, 0.45)',
                    fontSize: 12,
                  }}
                >
                  <span style={{ color: '#38BDF8', fontWeight: 900, fontSize: 10 }}>
                    {(titleRole || 'SPECIAL GUEST').toUpperCase()}
                  </span>
                  <span style={{ color: '#FFFFFF', fontWeight: 700 }}>
                    {' '}
                    • {displayName.trim() || 'Your Name'}
                  </span>
                </div>
              </div>

              {/* Live Microphone Level Check Bar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: '#10131D',
                  border: '1px solid #2A3147',
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 800, color: '#CBD5E1', whiteSpace: 'nowrap' }}>
                  {micEnabled ? '🎙 Mic Check:' : '🔇 Mic Muted'}
                </span>
                <div
                  style={{
                    flex: 1,
                    height: 8,
                    borderRadius: 999,
                    background: '#1E2436',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${micEnabled ? Math.max(6, greenRoomMicLevel) : 0}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: 'linear-gradient(90deg, #21C9B7 0%, #4ADE80 70%, #FACC15 100%)',
                      transition: 'width 90ms linear',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Right: Guest Onboarding Details & Join CTA */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
                  Welcome to the VibeLoop Green Room
                </div>
                <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#A8AEC2', lineHeight: 1.5 }}>
                  Confirm how your name and title should appear on your television lower-third
                  nameplate, check your camera &amp; mic on the left, then step onto the live stage.
                </p>
              </div>

              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your Full Name (e.g. Dr. Ama Mensah)"
                style={{
                  padding: '11px 13px',
                  borderRadius: 10,
                  border: '1px solid #34394C',
                  background: '#10131D',
                  color: '#FAFAFA',
                  fontSize: 14,
                }}
              />
              <input
                value={titleRole}
                onChange={(e) => setTitleRole(e.target.value)}
                placeholder="Your Title / Affiliation (e.g. Senior Economist)"
                style={{
                  padding: '11px 13px',
                  borderRadius: 10,
                  border: '1px solid #34394C',
                  background: '#10131D',
                  color: '#FAFAFA',
                  fontSize: 14,
                }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={toggleCamera}
                  style={{
                    flex: 1,
                    padding: '9px',
                    borderRadius: 10,
                    border: '1px solid #34394C',
                    background: camEnabled ? '#282D40' : '#3F1D1D',
                    color: '#FAFAFA',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {camEnabled ? '📷 Camera On' : '🚫 Camera Off'}
                </button>
                <button
                  type="button"
                  onClick={toggleMic}
                  style={{
                    flex: 1,
                    padding: '9px',
                    borderRadius: 10,
                    border: '1px solid #34394C',
                    background: micEnabled ? '#282D40' : '#3F1D1D',
                    color: '#FAFAFA',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {micEnabled ? '🎙 Mic On' : '🔇 Mic Muted'}
                </button>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
                <button
                  type="button"
                  onClick={async () => {
                    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
                      audioCtxRef.current.resume().catch(() => {});
                    }
                    await startLocalCamera();
                    setJoinedStudio(true);
                  }}
                  style={{
                    flex: 1,
                    padding: '13px 16px',
                    borderRadius: 12,
                    border: 'none',
                    background: 'linear-gradient(90deg, #7466F5 0%, #2563EB 100%)',
                    color: '#FFFFFF',
                    fontWeight: 900,
                    fontSize: 15,
                    cursor: 'pointer',
                    boxShadow: '0 10px 26px rgba(116, 102, 245, 0.4)',
                  }}
                >
                  🎙 Enter Live TV Studio Now →
                </button>
                <button
                  type="button"
                  onClick={() => handleGuestOrViewerLeave(true)}
                  style={{
                    padding: '13px 16px',
                    borderRadius: 12,
                    border: '1px solid rgba(248, 113, 113, 0.5)',
                    background: 'rgba(220, 38, 38, 0.15)',
                    color: '#FCA5A5',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  ✕ Exit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN STUDIO / VIEWER WORKSPACE */}
      {!meetingExited && (role !== 'guest' || joinedStudio) && (
        <main
          className="vl-live-main-grid"
          style={{
            width: '100%',
            maxWidth: 1440,
            margin: '0 auto',
            padding: '16px 20px 48px',
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 360px',
            gap: 20,
            alignItems: 'start',
          }}
        >
          {/* LEFT: 16:9 Full HD 1080p Television & Slide Stage + Studio Deck */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0, width: '100%', maxWidth: '100%' }}>
            <div
              ref={programStageWrapRef}
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: '100%',
                margin: '0 auto',
                aspectRatio: stageFullscreen ? undefined : '16 / 9',
                height: stageFullscreen ? '100vh' : undefined,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: stageFullscreen ? 0 : 18,
                overflow: 'hidden',
                background: '#05070B',
                border: stageFullscreen
                  ? 'none'
                  : room?.status === 'live' || isRecordingBroadcast
                  ? '2px solid #EF4444'
                  : '1px solid #34394C',
                boxShadow: '0 22px 55px rgba(0,0,0,0.65)',
              }}
            >
              {/* Full HD 1920x1080 Program Canvas for Razor-Sharp Centered Slides, Documents & Projector Output */}
              <canvas
                ref={programCanvasRef}
                width={1920}
                height={1080}
                onWheel={(e) => {
                  const canCtrl =
                    role === 'host' || (role === 'guest' && presentation.allowGuestPresent !== false);
                  if (!canCtrl || !presentation.presentingActive || !presentation.activeDeck) return;
                  e.preventDefault();
                  const curPan = Math.max(0, Math.min(1, Number(presentation.panY ?? 0)));
                  const nextPan = Math.max(0, Math.min(1, curPan + (e.deltaY > 0 ? 0.08 : -0.08)));
                  if (Math.abs(nextPan - curPan) < 0.002) return;
                  handleUpdatePresentation(
                    {
                      ...presentation,
                      panY: nextPan,
                      updatedAt: new Date().toISOString(),
                    },
                    { persistServer: false }
                  );
                }}
                style={{
                  width: '100%',
                  height: '100%',
                  maxWidth: '100%',
                  maxHeight: '100%',
                  margin: '0 auto',
                  display: role === 'viewer' ? 'none' : 'block',
                  objectFit: 'contain',
                }}
              />

              {role === 'viewer' && (
                <>
                  <video
                    ref={viewerVideoRef}
                    autoPlay
                    playsInline
                    controls={viewerProgramConnected}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      background: '#05070B',
                      opacity: viewerProgramConnected ? 1 : 0,
                      pointerEvents: viewerProgramConnected ? 'auto' : 'none',
                    }}
                  />

                  {viewerProgramConnected && hostSessionActive && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 14,
                        right: 14,
                        zIndex: 12,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 10px 6px 12px',
                        borderRadius: 999,
                        background: 'rgba(16, 19, 29, 0.86)',
                        border: '1px solid rgba(116, 102, 245, 0.6)',
                        backdropFilter: 'blur(8px)',
                      }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#21C9B7' }}>
                        👁 Audience / Press Monitor Preview
                      </span>
                      <button
                        type="button"
                        onClick={() => switchStudioRole('host')}
                        style={{
                          padding: '5px 11px',
                          borderRadius: 999,
                          border: 'none',
                          background: '#7466F5',
                          color: '#FFFFFF',
                          fontSize: 11,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        🎛 Back to Control Room
                      </button>
                    </div>
                  )}

                  {!viewerProgramConnected && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        backgroundColor: '#030E24',
                        backgroundImage: activeImageUrl
                          ? `linear-gradient(180deg, rgba(3,12,29,0.55) 0%, rgba(3,12,29,0.72) 100%), url("${activeImageUrl}")`
                          : 'radial-gradient(circle at 22% 20%, rgba(116,102,245,0.26), transparent 52%), radial-gradient(circle at 80% 72%, rgba(33,201,183,0.18), transparent 50%), linear-gradient(180deg, #0D111C 0%, #10131D 68%, #090C14 100%)',
                        backgroundSize: activeImageUrl ? 'cover, contain' : undefined,
                        backgroundPosition: activeImageUrl ? 'center, center' : undefined,
                        backgroundRepeat: activeImageUrl ? 'no-repeat, no-repeat' : undefined,
                        padding: '18px 22px 0',
                      }}
                    >
                      {/* Top Broadcast Header Strip */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span
                            style={{
                              padding: '5px 11px',
                              borderRadius: 999,
                              background:
                                room?.status === 'live'
                                  ? '#DC2626'
                                  : 'rgba(116, 102, 245, 0.24)',
                              border:
                                room?.status === 'live'
                                  ? '1px solid #F87171'
                                  : '1px solid rgba(116, 102, 245, 0.55)',
                              color: '#FFFFFF',
                              fontSize: 11,
                              fontWeight: 900,
                              letterSpacing: 0.4,
                            }}
                          >
                            {room?.status === 'live'
                              ? '🔴 CONNECTING LIVE FEED'
                              : `🎙 STUDIO STANDBY · ${roomId.toUpperCase()}`}
                          </span>
                          {studioClock && (
                            <span
                              style={{
                                padding: '4px 10px',
                                borderRadius: 999,
                                background: 'rgba(28, 32, 48, 0.85)',
                                border: '1px solid #34394C',
                                color: '#A8AEC2',
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              🕒 {studioClock}
                            </span>
                          )}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 7,
                            padding: '5px 12px',
                            borderRadius: 999,
                            background: 'rgba(16, 19, 29, 0.82)',
                            border: '1px solid #34394C',
                          }}
                        >
                          <span
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: 5,
                              background: '#7466F5',
                              color: '#FFFFFF',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 11,
                              fontWeight: 900,
                            }}
                          >
                            V
                          </span>
                          <span style={{ fontSize: 12, fontWeight: 900, color: '#FAFAFA' }}>
                            VibeLoop TV
                          </span>
                        </div>
                      </div>

                      {/* Center Broadcast Program Card */}
                      <div
                        style={{
                          margin: 'auto',
                          maxWidth: 620,
                          width: '100%',
                          padding: '22px 26px',
                          borderRadius: 18,
                          background: 'rgba(28, 32, 48, 0.86)',
                          border: '1px solid rgba(116, 102, 245, 0.42)',
                          boxShadow: '0 18px 44px rgba(0, 0, 0, 0.45)',
                          textAlign: 'center',
                          backdropFilter: 'blur(10px)',
                        }}
                      >
                        <div
                          style={{
                            display: 'inline-block',
                            padding: '4px 10px',
                            borderRadius: 6,
                            background: 'rgba(33, 201, 183, 0.16)',
                            border: '1px solid rgba(33, 201, 183, 0.45)',
                            color: '#21C9B7',
                            fontSize: 11,
                            fontWeight: 900,
                            letterSpacing: 0.6,
                            marginBottom: 10,
                          }}
                        >
                          {room?.lowerThird?.badge || 'LIVE INTERVIEW'}
                        </div>
                        <h2
                          style={{
                            margin: '0 0 8px',
                            fontSize: 22,
                            lineHeight: '28px',
                            fontWeight: 900,
                            color: '#FFFFFF',
                          }}
                        >
                          {room?.title || 'Live News Conference & Exclusive Interview'}
                        </h2>
                        <div style={{ fontSize: 13, color: '#A8AEC2', marginBottom: 16 }}>
                          Hosted by{' '}
                          <strong style={{ color: '#FAFAFA' }}>
                            @{room?.hostUsername || 'creator'}
                          </strong>{' '}
                          · Auto-connecting to the Host Control Room video feed every 4s. If you are
                          producing this broadcast, open the Host Control Room below to go on air.
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 10,
                            flexWrap: 'wrap',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => switchStudioRole('host')}
                            style={{
                              minHeight: 44,
                              padding: '10px 18px',
                              borderRadius: 12,
                              border: 'none',
                              background: '#7466F5',
                              color: '#FFFFFF',
                              fontSize: 13,
                              fontWeight: 900,
                              cursor: 'pointer',
                            }}
                          >
                            🎛 Enter Host Control Room →
                          </button>
                          <button
                            type="button"
                            onClick={() => switchStudioRole('guest')}
                            style={{
                              minHeight: 44,
                              padding: '10px 16px',
                              borderRadius: 12,
                              border: '1px solid #34394C',
                              background: '#282D40',
                              color: '#FAFAFA',
                              fontSize: 13,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            🎙 Join as Guest Speaker
                          </button>
                        </div>
                      </div>

                      {/* Bottom Television Lower-Third & News Ticker Preview */}
                      <div style={{ margin: '0 -22px' }}>
                        <div
                          style={{
                            margin: '0 22px 10px',
                            padding: '10px 14px',
                            borderRadius: 12,
                            background: 'rgba(16, 19, 29, 0.92)',
                            borderLeft: '4px solid #21C9B7',
                            borderTop: '1px solid #34394C',
                            borderRight: '1px solid #34394C',
                            borderBottom: '1px solid #34394C',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                          }}
                        >
                          <span
                            style={{
                              padding: '4px 8px',
                              borderRadius: 6,
                              background: '#7466F5',
                              color: '#FFFFFF',
                              fontSize: 10,
                              fontWeight: 900,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {room?.lowerThird?.badge || 'LIVE TV'}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: 13,
                                fontWeight: 900,
                                color: '#FFFFFF',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {room?.lowerThird?.headline ||
                                room?.title ||
                                'Live News Conference & Exclusive Interview'}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: '#A8AEC2',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {room?.lowerThird?.subline ||
                                `Press & Audience Q&A Open · Watch live on VibeLoop TV (${roomId})`}
                            </div>
                          </div>
                        </div>

                        <div
                          style={{
                            padding: '7px 16px',
                            background: '#0A0D16',
                            borderTop: '1px solid #282D40',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            fontSize: 11,
                          }}
                        >
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: 4,
                              background: '#21C9B7',
                              color: '#10131D',
                              fontWeight: 900,
                              fontSize: 10,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            VIBELOOP NEWS
                          </span>
                          <span
                            style={{
                              color: '#E4E4E7',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {room?.lowerThird?.tickerText ||
                              room?.tickerText ||
                              'Submit live questions in the Press & Audience Q&A panel on the right · Instant HD replay publishes to the VibeLoop feed.'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Instant Stage Slide & Document Readability Bar (Directly Beneath Monitor) */}
            {presentation.presentingActive &&
              presentation.activeDeck &&
              (role === 'host' || (role === 'guest' && presentation.allowGuestPresent !== false)) && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 14,
                    background: 'rgba(18, 22, 36, 0.96)',
                    border: '1.5px solid rgba(56, 189, 248, 0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    minWidth: 0,
                    maxWidth: '100%',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={(presentation.currentSlideIndex || 0) <= 0}
                      onClick={() =>
                        handleUpdatePresentation(
                          {
                            ...presentation,
                            currentSlideIndex: Math.max(0, (presentation.currentSlideIndex || 0) - 1),
                            panY: 0,
                            updatedAt: new Date().toISOString(),
                          },
                          { persistServer: true }
                        )
                      }
                      style={{
                        padding: '6px 11px',
                        borderRadius: 8,
                        border: '1px solid #343C56',
                        background: '#282D40',
                        color: '#FAFAFA',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ◀ Prev
                    </button>
                    <span
                      style={{
                        padding: '5px 10px',
                        borderRadius: 8,
                        background: '#1C2236',
                        color: '#7DD3FC',
                        fontSize: 12,
                        fontWeight: 900,
                      }}
                    >
                      Slide {(presentation.currentSlideIndex || 0) + 1} /{' '}
                      {presentation.activeDeck.slides.length}
                    </span>
                    <button
                      type="button"
                      disabled={
                        (presentation.currentSlideIndex || 0) >=
                        presentation.activeDeck.slides.length - 1
                      }
                      onClick={() =>
                        handleUpdatePresentation(
                          {
                            ...presentation,
                            currentSlideIndex: Math.min(
                              presentation.activeDeck!.slides.length - 1,
                              (presentation.currentSlideIndex || 0) + 1
                            ),
                            panY: 0,
                            updatedAt: new Date().toISOString(),
                          },
                          { persistServer: true }
                        )
                      }
                      style={{
                        padding: '6px 11px',
                        borderRadius: 8,
                        border: '1px solid #343C56',
                        background: '#282D40',
                        color: '#FAFAFA',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Next ▶
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdatePresentation(
                          {
                            ...presentation,
                            viewFitMode: 'fit_width',
                            zoom: 1,
                            panX: 0.5,
                            panY: 0,
                            updatedAt: new Date().toISOString(),
                          },
                          { persistServer: true }
                        )
                      }
                      style={{
                        padding: '6px 11px',
                        borderRadius: 8,
                        border:
                          presentation.viewFitMode === 'fit_width' ||
                          !presentation.viewFitMode ||
                          presentation.viewFitMode === 'auto'
                            ? '1.5px solid #21C9B7'
                            : '1px solid #343C56',
                        background:
                          presentation.viewFitMode === 'fit_width' ||
                          !presentation.viewFitMode ||
                          presentation.viewFitMode === 'auto'
                            ? 'rgba(33, 201, 183, 0.2)'
                            : '#181E30',
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      📖 Fit Width (Large Readable Text)
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdatePresentation(
                          {
                            ...presentation,
                            viewFitMode: 'contain',
                            zoom: 1,
                            panX: 0.5,
                            panY: 0,
                            updatedAt: new Date().toISOString(),
                          },
                          { persistServer: true }
                        )
                      }
                      style={{
                        padding: '6px 11px',
                        borderRadius: 8,
                        border:
                          presentation.viewFitMode === 'contain'
                            ? '1.5px solid #38BDF8'
                            : '1px solid #343C56',
                        background:
                          presentation.viewFitMode === 'contain'
                            ? 'rgba(56, 189, 248, 0.2)'
                            : '#181E30',
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      🖼️ Fit Full Page
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdatePresentation(
                          {
                            ...presentation,
                            zoom: Math.max(1, Number(((presentation.zoom || 1) - 0.25).toFixed(2))),
                            updatedAt: new Date().toISOString(),
                          },
                          { persistServer: true }
                        )
                      }
                      style={{
                        padding: '5px 9px',
                        borderRadius: 7,
                        border: '1px solid #343C56',
                        background: '#181E30',
                        color: '#FAFAFA',
                        fontSize: 11,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      −
                    </button>
                    <span style={{ fontSize: 11, fontWeight: 900, color: '#E2E8F0' }}>
                      {Math.round((presentation.zoom || 1) * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdatePresentation(
                          {
                            ...presentation,
                            zoom: Math.min(3, Number(((presentation.zoom || 1) + 0.25).toFixed(2))),
                            updatedAt: new Date().toISOString(),
                          },
                          { persistServer: true }
                        )
                      }
                      style={{
                        padding: '5px 9px',
                        borderRadius: 7,
                        border: '1px solid #343C56',
                        background: '#181E30',
                        color: '#FAFAFA',
                        fontSize: 11,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      + Zoom
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdatePresentation(
                          {
                            ...presentation,
                            panY: Math.max(0, Number(((presentation.panY ?? 0) - 0.18).toFixed(2))),
                            updatedAt: new Date().toISOString(),
                          },
                          { persistServer: true }
                        )
                      }
                      style={{
                        padding: '5px 9px',
                        borderRadius: 7,
                        border: '1px solid #343C56',
                        background: '#181E30',
                        color: '#FAFAFA',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ▲ Up
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdatePresentation(
                          {
                            ...presentation,
                            panY: Math.min(1, Number(((presentation.panY ?? 0) + 0.18).toFixed(2))),
                            updatedAt: new Date().toISOString(),
                          },
                          { persistServer: true }
                        )
                      }
                      style={{
                        padding: '5px 9px',
                        borderRadius: 7,
                        border: '1px solid #343C56',
                        background: '#181E30',
                        color: '#FAFAFA',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ▼ Down
                    </button>

                    {(
                      [
                        { id: 'slide_cinema', label: '📖 Centered Full' },
                        { id: 'slide_fullscreen', label: '🎓 + PiP' },
                        { id: 'screen_news_desk', label: '📊 + Grid' },
                      ] as const
                    ).map((m) => {
                      const activeM = (presentation.slideLayoutMode || 'slide_cinema') === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            handleUpdatePresentation(
                              {
                                ...presentation,
                                slideLayoutMode: m.id,
                                updatedAt: new Date().toISOString(),
                              },
                              { persistServer: true, switchRoomLayout: m.id }
                            )
                          }
                          style={{
                            padding: '5px 9px',
                            borderRadius: 7,
                            border: activeM ? '1.5px solid #38BDF8' : '1px solid #343C56',
                            background: activeM ? 'rgba(56, 189, 248, 0.2)' : '#181E30',
                            color: '#FFFFFF',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* Published Replay / Multi-Platform Social Video Share Banner */}
            {(publishedVideoId || localDownloadUrl) && (
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 14,
                  background: 'rgba(116, 102, 245,0.12)',
                  border: '1px solid rgba(116, 102, 245,0.5)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#ECFCCB' }}>
                    ✅ TV Broadcast Saved! Share the video directly to WhatsApp, LinkedIn, Facebook, Instagram &amp; Messenger:
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {publishedVideoId && (
                      <Link
                        href={`/?v=${publishedVideoId}&share=1`}
                        style={{
                          padding: '7px 14px',
                          borderRadius: 999,
                          background: '#7466F5',
                          color: '#FFFFFF',
                          fontWeight: 900,
                          fontSize: 12,
                          textDecoration: 'none',
                        }}
                      >
                        🖼 Framed Share Studio →
                      </Link>
                    )}
                    {localDownloadUrl && (
                      <a
                        href={localDownloadUrl}
                        download={`VibeLoop-TV-${roomId}.mp4`}
                        style={{
                          padding: '7px 14px',
                          borderRadius: 999,
                          background: '#282D40',
                          border: '1px solid #3F3F46',
                          color: '#FAFAFA',
                          fontWeight: 800,
                          fontSize: 12,
                          textDecoration: 'none',
                        }}
                      >
                        ⬇ Download MP4
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={closingMeeting}
                      onClick={() => handleHostEndAndCloseForAll(false, false)}
                      style={{
                        padding: '7px 14px',
                        borderRadius: 999,
                        border: '1px solid rgba(248, 113, 113, 0.7)',
                        background: 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)',
                        color: '#FFFFFF',
                        fontWeight: 900,
                        fontSize: 12,
                        cursor: closingMeeting ? 'wait' : 'pointer',
                      }}
                    >
                      🚪 Close &amp; Exit Meeting →
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {[
                    { id: 'whatsapp' as const, label: 'WhatsApp', bg: 'rgba(37,211,102,0.18)', border: 'rgba(37,211,102,0.5)', color: '#86EFAC' },
                    { id: 'messenger' as const, label: 'Messenger', bg: 'rgba(0,132,255,0.18)', border: 'rgba(0,132,255,0.5)', color: '#93C5FD' },
                    { id: 'facebook' as const, label: 'Facebook', bg: 'rgba(24,119,242,0.18)', border: 'rgba(24,119,242,0.5)', color: '#BFDBFE' },
                    { id: 'linkedin' as const, label: 'LinkedIn', bg: 'rgba(10,102,194,0.22)', border: 'rgba(56,189,248,0.5)', color: '#7DD3FC' },
                    { id: 'instagram' as const, label: 'Instagram', bg: 'rgba(221,42,123,0.18)', border: 'rgba(221,42,123,0.5)', color: '#F9A8D4' },
                  ].map((p) => {
                    const isMob =
                      typeof navigator !== 'undefined' &&
                      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
                    const hostHandle = session?.user?.username || room?.hostUsername || 'creator';
                    const headline = ltHeadline || room?.title || 'Live TV Broadcast';
                    const capOnly = `📺 ${ltBadge}: ${headline} #VibeLoopTV #LiveInterview #NewsConference\n🎬 @${hostHandle} on VibeLoop`;
                    const useSlot =
                      Boolean(recordedBroadcastFile) &&
                      (recordedBroadcastFile?.size || 0) <= 49 * 1024 * 1024 &&
                      String(recordedBroadcastFile?.type || recordedBroadcastFile?.name || '').includes('mp4') &&
                      (p.id === 'whatsapp' || isMob);
                    return (
                      <NativeMp4ShareSlot
                        key={p.id}
                        file={recordedBroadcastFile}
                        enabled={useSlot}
                        filesOnly={p.id === 'whatsapp' || p.id === 'messenger'}
                        title={`@${hostHandle} on VibeLoop TV`}
                        text={capOnly}
                        clipboardText={capOnly}
                        tooltip={`Share TV Broadcast MP4 to ${p.label}`}
                        onShareOpened={({ fileName }) => {
                          notify(`OS Share Sheet opened ("${fileName}") — select ${p.label}!`);
                        }}
                        onFallback={() => shareSavedBroadcastToPlatform(p.id)}
                      >
                        <button
                          type="button"
                          onClick={() => shareSavedBroadcastToPlatform(p.id)}
                          style={{
                            padding: '7px 13px',
                            borderRadius: 999,
                            background: p.bg,
                            border: `1px solid ${p.border}`,
                            color: p.color,
                            fontSize: 12,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          📲 {p.label}
                        </button>
                      </NativeMp4ShareSlot>
                    );
                  })}
                </div>
              </div>
            )}

            {/* VIEWER / PRESS PROGRAM GUIDE & SHARE DECK */}
            {role === 'viewer' && (
              <div
                style={{
                  padding: 18,
                  borderRadius: 16,
                  background: '#1C2030',
                  border: '1px solid #34394C',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 6,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: 'rgba(33, 201, 183, 0.16)',
                          border: '1px solid rgba(33, 201, 183, 0.45)',
                          color: '#21C9B7',
                          fontSize: 11,
                          fontWeight: 900,
                        }}
                      >
                        📺 PROGRAM GUIDE
                      </span>
                      <span style={{ fontSize: 12, color: '#A8AEC2', fontWeight: 700 }}>
                        Channel <code style={{ color: '#FAFAFA' }}>{roomId}</code> · Anchor{' '}
                        <strong style={{ color: '#FAFAFA' }}>
                          @{room?.hostUsername || 'creator'}
                        </strong>
                      </span>
                    </div>
                    <h3 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 900 }}>
                      {room?.title || 'Live News Conference & Exclusive Interview'}
                    </h3>
                    <p style={{ margin: 0, fontSize: 13, color: '#A8AEC2', lineHeight: 1.5 }}>
                      {room?.lowerThird?.subline ||
                        'Interactive live television broadcast with multi-guest split-screen interviews and live press Q&A.'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(viewerWatchUrl);
                        notify('Watch link copied to clipboard!');
                      }}
                      style={{
                        minHeight: 38,
                        padding: '7px 12px',
                        borderRadius: 10,
                        border: '1px solid #34394C',
                        background: '#282D40',
                        color: '#FAFAFA',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      🔗 Copy Link
                    </button>
                    {[
                      { id: 'whatsapp' as const, label: 'WhatsApp', bg: 'rgba(37, 211, 102, 0.16)', border: 'rgba(37, 211, 102, 0.45)', color: '#86EFAC' },
                      { id: 'linkedin' as const, label: 'LinkedIn', bg: 'rgba(10, 102, 194, 0.2)', border: 'rgba(56, 189, 248, 0.45)', color: '#93C5FD' },
                      { id: 'facebook' as const, label: 'Facebook', bg: 'rgba(24, 119, 242, 0.18)', border: 'rgba(24, 119, 242, 0.45)', color: '#BFDBFE' },
                      { id: 'instagram' as const, label: 'Instagram', bg: 'rgba(221, 42, 123, 0.16)', border: 'rgba(221, 42, 123, 0.45)', color: '#F9A8D4' },
                      { id: 'messenger' as const, label: 'Messenger', bg: 'rgba(0, 132, 255, 0.16)', border: 'rgba(0, 132, 255, 0.45)', color: '#7DD3FC' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => shareLiveRoomToPlatform(p.id, 'watch')}
                        style={{
                          minHeight: 38,
                          padding: '7px 12px',
                          borderRadius: 10,
                          background: p.bg,
                          border: `1px solid ${p.border}`,
                          color: p.color,
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {p.label} ↗
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    paddingTop: 12,
                    borderTop: '1px solid #282D40',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12, color: '#A8AEC2' }}>
                    <span>
                      🎬 Format:{' '}
                      <strong style={{ color: '#FAFAFA' }}>
                        {room?.layout === 'anchor_solo'
                          ? 'Anchor Solo Desk'
                          : room?.layout === 'panel_grid'
                            ? 'Multi-Guest Panel Grid'
                            : room?.layout === 'screen_news_desk'
                              ? 'Screen + Anchor News Desk'
                              : '2-Box Split-Screen Interview'}
                      </strong>
                    </span>
                    <span>
                      🎤 Press Questions:{' '}
                      <strong style={{ color: '#FAFAFA' }}>
                        {(room?.questions || []).length}
                      </strong>
                    </span>
                    <span>
                      📡 Feed Status:{' '}
                      <strong style={{ color: viewerProgramConnected ? '#34D399' : '#21C9B7' }}>
                        {viewerProgramConnected ? 'Connected HD Stream' : 'Standby / Auto-Connecting'}
                      </strong>
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => switchStudioRole('host')}
                      style={{
                        padding: '7px 12px',
                        borderRadius: 10,
                        border: '1px solid rgba(116, 102, 245, 0.5)',
                        background: 'rgba(116, 102, 245, 0.16)',
                        color: '#FFFFFF',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      🎛 Open Host Control Room
                    </button>
                    <button
                      type="button"
                      onClick={() => switchStudioRole('guest')}
                      style={{
                        padding: '7px 12px',
                        borderRadius: 10,
                        border: '1px solid #34394C',
                        background: '#282D40',
                        color: '#E4E4E7',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      🎙 Dial In as Guest
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGuestOrViewerLeave(false)}
                      style={{
                        padding: '7px 12px',
                        borderRadius: 10,
                        border: '1px solid rgba(248, 113, 113, 0.6)',
                        background: 'rgba(220, 38, 38, 0.16)',
                        color: '#FCA5A5',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      🚪 Exit Broadcast
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SPEAKER / HOST CONTROL BAR */}
            {role !== 'viewer' && (
              <div
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: '#1C2030',
                  border: '1px solid #34394C',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <ActivityBackgroundBar
                  title="🖼️ Live Broadcast & Virtual Camera Background"
                  subtitle="Select Expedite Consults LLC for your TV stage wall, standby screen & virtual webcam backdrop"
                  showVirtualCamToggle={true}
                  compact={true}
                />
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      onClick={toggleCamera}
                      style={{
                        padding: '9px 14px',
                        borderRadius: 10,
                        border: '1px solid #34394C',
                        background: camEnabled ? '#282D40' : '#451A1A',
                        color: '#FAFAFA',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {camEnabled ? '📷 Cam On' : '🚫 Cam Off'}
                    </button>
                    <button
                      onClick={toggleMic}
                      style={{
                        padding: '9px 14px',
                        borderRadius: 10,
                        border: '1px solid #34394C',
                        background: micEnabled ? '#282D40' : '#451A1A',
                        color: '#FAFAFA',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {micEnabled ? '🎙 Mic On' : '🔇 Muted'}
                    </button>

                    <button
                      type="button"
                      onClick={openProjectorWindow}
                      title="Open a clean 16:9 stage window to drag onto an Extended HDMI / Wireless Projector (hides control room & private speaker notes)"
                      style={{
                        padding: '9px 14px',
                        borderRadius: 10,
                        border: projectorActive ? '1px solid #21C9B7' : '1px solid rgba(116, 102, 245, 0.55)',
                        background: projectorActive
                          ? 'rgba(33, 201, 183, 0.18)'
                          : 'rgba(116, 102, 245, 0.16)',
                        color: projectorActive ? '#21C9B7' : '#E0E7FF',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {projectorActive ? '📽️ Projector Active ↗' : '📽️ Projector Out ↗'}
                    </button>

                    <button
                      type="button"
                      onClick={toggleStageFullscreen}
                      title="Expand only the clean 16:9 broadcast & slide stage to Fullscreen (Esc to exit)"
                      style={{
                        padding: '9px 14px',
                        borderRadius: 10,
                        border: stageFullscreen ? '1px solid #21C9B7' : '1px solid #34394C',
                        background: stageFullscreen ? 'rgba(33, 201, 183, 0.16)' : '#282D40',
                        color: '#FAFAFA',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {stageFullscreen ? '✕ Exit Fullscreen' : '⛶ Fullscreen Stage'}
                    </button>

                    {role === 'host' && (
                      <>
                        <button
                          onClick={toggleScreenShare}
                          style={{
                            padding: '9px 14px',
                            borderRadius: 10,
                            border: screenSharing ? '1px solid #21C9B7' : '1px solid #34394C',
                            background: screenSharing ? 'rgba(33, 201, 183,0.16)' : '#282D40',
                            color: '#FAFAFA',
                            fontSize: 12,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {screenSharing ? '⏹ Stop Screen' : '🖥 Share Screen / Slides'}
                        </button>

                        <label
                          style={{
                            padding: '9px 14px',
                            borderRadius: 10,
                            border: clipUrl ? '1px solid #7466F5' : '1px solid #34394C',
                            background: '#282D40',
                            color: '#FAFAFA',
                            fontSize: 12,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          🎬 {clipUrl ? 'Change Video Clip' : 'Load Video Clip'}
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime"
                            onChange={handlePickPressClip}
                            style={{ display: 'none' }}
                          />
                        </label>

                        {clipUrl && (
                          <button
                            onClick={togglePlayPausePressClip}
                            style={{
                              padding: '9px 14px',
                              borderRadius: 10,
                              border: 'none',
                              background: clipPaused ? '#21C9B7' : '#F59E0B',
                              color: '#10131D',
                              fontSize: 12,
                              fontWeight: 900,
                              cursor: 'pointer',
                            }}
                          >
                            {clipEnded
                              ? '↻ Replay Clip'
                              : clipPaused
                              ? `▶ Play / Continue Clip (${formatTvClock(clipElapsed)} / ${formatTvClock(clipTotal)})`
                              : `⏸ Pause Clip to Comment (${formatTvClock(clipElapsed)})`}
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {role === 'guest' && (
                    <button
                      type="button"
                      onClick={() => handleGuestOrViewerLeave(false)}
                      style={{
                        padding: '10px 18px',
                        borderRadius: 999,
                        border: '1px solid rgba(248, 113, 113, 0.75)',
                        background: 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)',
                        color: '#FFFFFF',
                        fontWeight: 900,
                        fontSize: 13,
                        cursor: 'pointer',
                        boxShadow: '0 8px 20px rgba(220, 38, 38, 0.35)',
                      }}
                    >
                      🚪 Leave Meeting
                    </button>
                  )}

                  {role === 'host' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {isRecordingBroadcast && (
                        <span style={{ fontSize: 12, color: '#FCA5A5', fontWeight: 800 }}>
                          ● {formatTvClock(broadcastSeconds)} / 04:00:00 (
                          {(diskBytesWritten / (1024 * 1024)).toFixed(1)} MB)
                        </span>
                      )}
                      {!isRecordingBroadcast ? (
                        <button
                          disabled={publishingBroadcast}
                          onClick={startLiveBroadcastAndRecord}
                          style={{
                            padding: '10px 18px',
                            borderRadius: 999,
                            border: 'none',
                            background: 'linear-gradient(90deg, #EF4444, #DC2626)',
                            color: '#FFFFFF',
                            fontWeight: 900,
                            fontSize: 13,
                            cursor: 'pointer',
                            boxShadow: '0 8px 22px rgba(239,68,68,0.4)',
                          }}
                        >
                          🔴 GO LIVE & RECORD (Up to 4 Hrs)
                        </button>
                      ) : (
                        <button
                          disabled={publishingBroadcast}
                          onClick={stopAndPublishBroadcast}
                          style={{
                            padding: '10px 18px',
                            borderRadius: 999,
                            border: 'none',
                            background: '#7466F5',
                            color: '#FFFFFF',
                            fontWeight: 900,
                            fontSize: 13,
                            cursor: 'pointer',
                          }}
                        >
                          {publishingBroadcast
                            ? 'Publishing Broadcast...'
                            : '■ End Broadcast & Publish'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={closingMeeting || publishingBroadcast}
                        onClick={handlePrimaryExitClick}
                        style={{
                          padding: '10px 15px',
                          borderRadius: 999,
                          border: '1px solid rgba(248, 113, 113, 0.55)',
                          background: 'rgba(220, 38, 38, 0.16)',
                          color: '#FCA5A5',
                          fontWeight: 900,
                          fontSize: 12,
                          cursor: closingMeeting ? 'wait' : 'pointer',
                        }}
                      >
                        🚪 Close / Exit Meeting
                      </button>
                    </div>
                  )}
                </div>

                {role === 'host' && (
                  <div style={{ borderTop: '1px solid #2C3144', paddingTop: 12 }}>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        color: '#A8AEC2',
                        marginBottom: 8,
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>📺 TELEVISION CAMERA SWITCHER (UP TO 16 LIVE SPEAKERS)</span>
                      <span style={{ color: '#9D95FF' }}>
                        {activeGuestList.length > 0
                          ? `${activeGuestList.length} Remote Guest(s) Connected (${activeGuestList.filter((g) => g.admitted).length + 1}/16 On Screen)`
                          : 'Ready for Up to 15 Remote Guests'}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                        gap: 8,
                      }}
                    >
                      {LIVE_TV_LAYOUTS.map((l) => {
                        const active = (room?.layout || 'split_interview') === l.id;
                        return (
                          <button
                            key={l.id}
                            onClick={() => updateStudioGraphics({ layout: l.id })}
                            style={{
                              padding: '8px 10px',
                              borderRadius: 10,
                              border: active ? '1.5px solid #7466F5' : '1px solid #34394C',
                              background: active ? 'rgba(116, 102, 245,0.14)' : '#282D40',
                              color: '#FAFAFA',
                              fontSize: 12,
                              fontWeight: 800,
                              cursor: 'pointer',
                              textAlign: 'center',
                            }}
                          >
                            {l.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SLIDE DECKS, POWERPOINT / PDF PRESENTER, WHITEBOARD & EDUCATION MATERIALS */}
            <PresentationStudioPanel
              roomId={roomId}
              role={role}
              actorName={
                displayName ||
                session?.profile?.displayName ||
                (role === 'host' ? room?.hostDisplayName || 'Host' : 'Presenter')
              }
              presentation={presentation}
              savedDecks={savedDecks}
              materials={materials}
              laser={laser}
              onUpdatePresentation={handleUpdatePresentation}
              onLaserMove={handleLaserMove}
              onDeckSaved={(deck, addedMat) => {
                setSavedDecks((prev) => [deck, ...prev.filter((d) => d.id !== deck.id)]);
                if (addedMat) {
                  handleMaterialsChange([
                    addedMat,
                    ...materials.filter((m) => m.id !== addedMat.id),
                  ]);
                }
              }}
              onMaterialsChange={handleMaterialsChange}
              onNotify={notify}
            />

            {/* HOST LOWER-THIRD CHYRON & NEWS TICKER CONTROL DESK */}
            {role === 'host' && (
              <form
                onSubmit={applyLowerThirdLive}
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: '#1C2030',
                  border: '1px solid #34394C',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, fontWeight: 900, color: '#E4E4E7' }}>
                    📰 LIVE TV LOWER-THIRD BANNER & SCROLLING NEWS TICKER
                  </span>
                  <div style={{ display: 'flex', gap: 12, fontSize: 12 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={ltShow}
                        onChange={(e) => {
                          setLtShow(e.target.checked);
                          updateStudioGraphics({
                            lowerThird: { showLowerThird: e.target.checked },
                          });
                        }}
                      />
                      Show Lower-Third
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={tickerShow}
                        onChange={(e) => {
                          setTickerShow(e.target.checked);
                          updateStudioGraphics({
                            lowerThird: { showTicker: e.target.checked },
                          });
                        }}
                      />
                      Scrolling Ticker
                    </label>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: 8 }}>
                  <select
                    value={ltBadge}
                    onChange={(e) => setLtBadge(e.target.value)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid #34394C',
                      background: '#10131D',
                      color: '#FAFAFA',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {LIVE_TV_BADGES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                  <input
                    value={ltHeadline}
                    onChange={(e) => setLtHeadline(e.target.value)}
                    placeholder="Main Broadcast Headline..."
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid #34394C',
                      background: '#10131D',
                      color: '#FAFAFA',
                      fontSize: 13,
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8 }}>
                  <input
                    value={ltSubline}
                    onChange={(e) => setLtSubline(e.target.value)}
                    placeholder="Lower-third subtitle (speaker names / topic)..."
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid #34394C',
                      background: '#10131D',
                      color: '#FAFAFA',
                      fontSize: 12,
                    }}
                  />
                  <input
                    value={tickerText}
                    onChange={(e) => setTickerText(e.target.value)}
                    placeholder="Scrolling bottom ticker news items..."
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid #34394C',
                      background: '#10131D',
                      color: '#FAFAFA',
                      fontSize: 12,
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      padding: '8px 14px',
                      borderRadius: 8,
                      border: 'none',
                      background: '#7466F5',
                      color: '#FFFFFF',
                      fontWeight: 900,
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    Update Live
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* RIGHT SIDEBAR: Remote Guest Invite Dial-In + Studio Roster + Live Press Q&A */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0, width: '100%', maxWidth: '100%' }}>
            {role === 'host' && (
              <div
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: '#1C2030',
                  border: '1px solid rgba(56,189,248,0.4)',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 900, color: '#38BDF8', marginBottom: 4 }}>
                  🎙 INVITE UP TO 15 REMOTE GUESTS TO DIAL IN LIVE
                </div>
                <p style={{ margin: '0 0 10px', fontSize: 12, color: '#A8AEC2', lineHeight: 1.45 }}>
                  Send this link to up to 15 interviewees or panelists on any phone or computer.
                  Everyone who joins automatically tiles live onto the TV screen (up to 16 people total).
                </p>

                <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                  <input
                    readOnly
                    value={guestInviteUrl}
                    style={{
                      flex: 1,
                      padding: '7px 9px',
                      borderRadius: 8,
                      border: '1px solid #34394C',
                      background: '#10131D',
                      color: '#E4E4E7',
                      fontSize: 11,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(guestInviteUrl);
                      notify('Guest Dial-In Link copied!');
                    }}
                    style={{
                      padding: '7px 11px',
                      borderRadius: 8,
                      border: 'none',
                      background: '#38BDF8',
                      color: '#10131D',
                      fontWeight: 900,
                      fontSize: 11,
                      cursor: 'pointer',
                    }}
                  >
                    Copy
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() =>
                      setEmailInvitePreset({
                        inviteKind: 'live_tv_guest',
                        entityTitle: resolvedShowHeadline,
                        targetPath: guestInvitePath,
                        entityId: roomId,
                        coverImageUrl: guestOgCardPath,
                        senderUsername: session?.profile?.username || room?.hostUsername,
                        senderDisplayName:
                          session?.profile?.displayName || displayName || room?.hostDisplayName,
                      })
                    }
                    style={{
                      padding: '5px 10px',
                      borderRadius: 8,
                      background: 'rgba(116,102,245,0.22)',
                      border: '1px solid rgba(116,102,245,0.6)',
                      color: '#C7D2FE',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ✉️ Email Guest Pass
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEmailInvitePreset({
                        inviteKind: 'live_tv_watch',
                        entityTitle: ltHeadline || room?.title || 'Live TV Broadcast & Press Room',
                        targetPath: `/live/${encodeURIComponent(roomId)}?role=viewer`,
                        entityId: roomId,
                        senderUsername: session?.profile?.username || room?.hostUsername,
                        senderDisplayName:
                          session?.profile?.displayName || displayName || room?.hostDisplayName,
                      })
                    }
                    style={{
                      padding: '5px 10px',
                      borderRadius: 8,
                      background: 'rgba(33,201,183,0.16)',
                      border: '1px solid rgba(33,201,183,0.45)',
                      color: '#5EEAD4',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ✉️ Email Watch/Press
                  </button>
                  <button
                    type="button"
                    onClick={() => shareLiveRoomToPlatform('whatsapp', 'guest')}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 8,
                      background: 'rgba(37,211,102,0.16)',
                      border: '1px solid rgba(37,211,102,0.45)',
                      color: '#86EFAC',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    WhatsApp Guest ↗
                  </button>
                  {[
                    { id: 'whatsapp' as const, label: 'WhatsApp Watch', bg: 'rgba(37,211,102,0.12)', border: 'rgba(37,211,102,0.35)', color: '#86EFAC' },
                    { id: 'linkedin' as const, label: 'LinkedIn', bg: 'rgba(10,102,194,0.2)', border: 'rgba(56,189,248,0.4)', color: '#93C5FD' },
                    { id: 'facebook' as const, label: 'Facebook', bg: 'rgba(24,119,242,0.18)', border: 'rgba(24,119,242,0.4)', color: '#BFDBFE' },
                    { id: 'instagram' as const, label: 'Instagram', bg: 'rgba(221,42,123,0.16)', border: 'rgba(221,42,123,0.4)', color: '#F9A8D4' },
                    { id: 'messenger' as const, label: 'Messenger', bg: 'rgba(0,132,255,0.16)', border: 'rgba(0,132,255,0.4)', color: '#7DD3FC' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => shareLiveRoomToPlatform(p.id, 'watch')}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 8,
                        background: p.bg,
                        border: `1px solid ${p.border}`,
                        color: p.color,
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {p.label} ↗
                    </button>
                  ))}
                  <a
                    href={guestInviteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: '5px 10px',
                      borderRadius: 8,
                      background: '#34394C',
                      color: '#FAFAFA',
                      fontSize: 11,
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    🧪 Open Guest Tab ↗
                  </a>
                </div>

                {activeGuestList.length > 0 && (
                  <div style={{ marginTop: 12, borderTop: '1px solid #2C3144', paddingTop: 10 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#A8AEC2', marginBottom: 6 }}>
                      CONNECTED GUESTS ({activeGuestList.length} / 15 SLOTS)
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        maxHeight: 280,
                        overflowY: 'auto',
                      }}
                    >
                      {activeGuestList.map((g) => (
                        <div
                          key={g.peerId}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 8px',
                            borderRadius: 8,
                            background: '#282D40',
                            fontSize: 12,
                          }}
                        >
                          <div>
                            <strong>{g.displayName}</strong>{' '}
                            <span style={{ fontSize: 10, color: '#38BDF8' }}>({g.titleRole})</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <button
                              onClick={() =>
                                setP2pGuests((prev) => ({
                                  ...prev,
                                  [g.peerId]: { ...g, admitted: !g.admitted },
                                }))
                              }
                              style={{
                                padding: '3px 8px',
                                borderRadius: 6,
                                border: 'none',
                                background: g.admitted ? '#34394C' : '#7466F5',
                                color: g.admitted ? '#E4E4E7' : '#10131D',
                                fontSize: 10,
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {g.admitted ? 'On Stage ✓' : 'Put On Stage'}
                            </button>
                            <button
                              type="button"
                              title={`Remove ${g.displayName}`}
                              onClick={() => handleKickGuest(g.peerId, g.displayName)}
                              style={{
                                padding: '3px 7px',
                                borderRadius: 6,
                                border: '1px solid rgba(248, 113, 113, 0.4)',
                                background: 'rgba(220, 38, 38, 0.14)',
                                color: '#FCA5A5',
                                fontSize: 10,
                                fontWeight: 900,
                                cursor: 'pointer',
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {role !== 'host' && (
              <div
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: '#1C2030',
                  border: '1px solid #34394C',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, fontWeight: 900, color: '#21C9B7' }}>
                    📡 BROADCAST LINE & STUDIO ROSTER
                  </span>
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: 999,
                      background:
                        room?.status === 'live' || viewerProgramConnected
                          ? 'rgba(220, 38, 38, 0.2)'
                          : '#282D40',
                      color:
                        room?.status === 'live' || viewerProgramConnected ? '#FCA5A5' : '#A8AEC2',
                      fontSize: 10,
                      fontWeight: 900,
                    }}
                  >
                    {room?.status === 'live' || viewerProgramConnected ? '● ON AIR' : '● STANDBY'}
                  </span>
                </div>

                <div
                  style={{
                    padding: '9px 11px',
                    borderRadius: 10,
                    background: '#282D40',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 12,
                  }}
                >
                  <div>
                    <strong style={{ color: '#FFFFFF' }}>@{room?.hostUsername || 'creator'}</strong>
                    <div style={{ fontSize: 11, color: '#A8AEC2' }}>Host / Lead Anchor</div>
                  </div>
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: 'rgba(116, 102, 245, 0.2)',
                      color: '#C4B5FD',
                      fontSize: 10,
                      fontWeight: 800,
                    }}
                  >
                    Anchor Desk
                  </span>
                </div>

                {(room?.participants || [])
                  .filter((p: any) => p.role === 'guest')
                  .map((p: any, idx: number) => (
                    <div
                      key={p.id || idx}
                      style={{
                        padding: '8px 11px',
                        borderRadius: 10,
                        background: '#10131D',
                        border: '1px solid #282D40',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 12,
                      }}
                    >
                      <div>
                        <strong style={{ color: '#FAFAFA' }}>{p.displayName || 'Guest Speaker'}</strong>
                        <div style={{ fontSize: 11, color: '#A8AEC2' }}>
                          {p.title || 'Panelist'}
                        </div>
                      </div>
                      <span style={{ fontSize: 10, fontWeight: 800, color: '#21C9B7' }}>
                        Guest Line
                      </span>
                    </div>
                  ))}

                <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => switchStudioRole('guest')}
                    style={{
                      flex: 1,
                      minHeight: 38,
                      padding: '7px 10px',
                      borderRadius: 9,
                      border: '1px solid #34394C',
                      background: '#282D40',
                      color: '#FAFAFA',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    🎙 Request Guest Mic
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(viewerWatchUrl);
                      notify('Watch link copied!');
                    }}
                    style={{
                      flex: 1,
                      minHeight: 38,
                      padding: '7px 10px',
                      borderRadius: 9,
                      border: 'none',
                      background: '#7466F5',
                      color: '#FFFFFF',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    🔗 Share Broadcast
                  </button>
                </div>
              </div>
            )}

            {/* 2. Live Presentation Comments & Press Q&A Desk */}
            <div
              style={{
                padding: 16,
                borderRadius: 16,
                background: '#1C2030',
                border: '1px solid #34394C',
                display: 'flex',
                flexDirection: 'column',
                gap: 11,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 900 }}>
                  💬 Live Discussion &amp; Q&amp;A
                </span>
                {role === 'host' && (room?.featuredQuestionId || room?.featuredCommentId) && (
                  <button
                    onClick={() =>
                      updateStudioGraphics({ featuredQuestionId: null, featuredCommentId: null })
                    }
                    style={{
                      padding: '4px 9px',
                      borderRadius: 6,
                      border: 'none',
                      background: '#EF4444',
                      color: '#FFFFFF',
                      fontSize: 10,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    ✕ Hide From TV
                  </button>
                )}
              </div>

              {/* Dual Tab Switcher: Live Presentation Comments vs Press Q&A */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 6,
                  padding: 4,
                  borderRadius: 10,
                  background: '#111522',
                  border: '1px solid #2A3046',
                }}
              >
                <button
                  type="button"
                  onClick={() => setDiscussionTab('comments')}
                  style={{
                    padding: '7px 8px',
                    borderRadius: 7,
                    border: 'none',
                    background: discussionTab === 'comments' ? '#7466F5' : 'transparent',
                    color: discussionTab === 'comments' ? '#FFFFFF' : '#94A3B8',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {/FUNERAL|CELEBRATION OF LIFE|WEDDING|PARTY|LIVE EVENT|MEMORIAL/i.test(
                    String(room?.lowerThird?.badge || ltBadge || '')
                  )
                    ? '🕊 Guest Book'
                    : '💬 Comments'}{' '}
                  ({(room?.comments || []).length})
                </button>
                <button
                  type="button"
                  onClick={() => setDiscussionTab('qa')}
                  style={{
                    padding: '7px 8px',
                    borderRadius: 7,
                    border: 'none',
                    background: discussionTab === 'qa' ? '#21C9B7' : 'transparent',
                    color: discussionTab === 'qa' ? '#071418' : '#94A3B8',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  🎤 Press Q&amp;A ({(room?.questions || []).length})
                </button>
              </div>

              {/* VLG — VibeLoop Gratitude & Tributes (1-Tap Live Broadcast Reactions) */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  padding: '6px 9px',
                  borderRadius: 9,
                  background: 'rgba(250,204,21,0.08)',
                  border: '1px solid rgba(250,204,21,0.28)',
                }}
              >
                <span style={{ fontSize: 10.5, fontWeight: 900, color: '#FDE047' }}>
                  💛 VLG · Tributes
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  {[
                    { emoji: '❤️', label: 'Sending Love' },
                    { emoji: '🕊️', label: 'Peace & Blessing' },
                    { emoji: '👏', label: 'Standing Ovation' },
                    { emoji: '🎉', label: 'Celebration' },
                    { emoji: '🔥', label: 'Spotlight Tribute' },
                  ].map((item) => (
                    <button
                      key={item.emoji}
                      type="button"
                      onClick={() => handleSendVlgTribute(item.emoji, item.label)}
                      title={`VLG Tribute: ${item.label}`}
                      style={{
                        padding: '3px 7px',
                        borderRadius: 999,
                        border: '1px solid rgba(250,204,21,0.35)',
                        background: 'rgba(15,23,42,0.75)',
                        color: '#FAFAFA',
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      {item.emoji}
                    </button>
                  ))}
                </div>
              </div>

              {discussionTab === 'comments' ? (
                <>
                  <form
                    onSubmit={handleSubmitLiveComment}
                    style={{ display: 'flex', flexDirection: 'column', gap: 7 }}
                  >
                    {!displayName && !session?.authenticated && (
                      <input
                        value={liveCommentAuthor}
                        onChange={(e) => setLiveCommentAuthor(e.target.value)}
                        placeholder="Your Name / Handle"
                        style={{
                          padding: '7px 9px',
                          borderRadius: 8,
                          border: '1px solid #34394C',
                          background: '#10131D',
                          color: '#5EEAD4',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      />
                    )}

                    {presentation?.presentingActive && presentation?.activeDeck && (
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 11,
                          color: '#A5B4FC',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={tagActiveSlide}
                          onChange={(e) => setTagActiveSlide(e.target.checked)}
                        />
                        📊 Tag current Slide {Number(presentation.currentSlideIndex || 0) + 1}
                      </label>
                    )}

                    {liveCommentReplyTo && (
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '4px 8px',
                          borderRadius: 7,
                          background: 'rgba(116, 102, 245, 0.14)',
                          border: '1px solid rgba(116, 102, 245, 0.4)',
                          fontSize: 11,
                          color: '#C4B5FD',
                        }}
                      >
                        <span>Replying to {liveCommentReplyTo.authorName}</span>
                        <button
                          type="button"
                          onClick={() => setLiveCommentReplyTo(null)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#C4B5FD',
                            cursor: 'pointer',
                            fontWeight: 800,
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        value={liveCommentText}
                        onChange={(e) => setLiveCommentText(e.target.value)}
                        placeholder="Comment on the live presentation..."
                        style={{
                          flex: 1,
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1px solid #34394C',
                          background: '#10131D',
                          color: '#FAFAFA',
                          fontSize: 12,
                        }}
                      />
                      <button
                        type="submit"
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#7466F5',
                          color: '#FFFFFF',
                          fontWeight: 900,
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        Post
                      </button>
                    </div>
                  </form>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      maxHeight: 350,
                      overflowY: 'auto',
                    }}
                  >
                    {(room?.comments || []).length === 0 ? (
                      <div style={{ fontSize: 12, color: '#8B91A8', textAlign: 'center', padding: '22px 8px' }}>
                        No live comments yet — share your thoughts on what is being presented!
                      </div>
                    ) : (
                      (room?.comments || []).map((c: any) => {
                        const isFeatured = room?.featuredCommentId === c.id;
                        return (
                          <div
                            key={c.id}
                            style={{
                              padding: 10,
                              borderRadius: 10,
                              background: isFeatured ? 'rgba(116, 102, 245, 0.18)' : '#252A3D',
                              border: isFeatured ? '1px solid #7466F5' : '1px solid #34394C',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 6,
                                flexWrap: 'wrap',
                                marginBottom: 4,
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span
                                  style={{
                                    fontSize: 11.5,
                                    fontWeight: 800,
                                    color: c.authorRole === 'host' ? '#C4B5FD' : '#5EEAD4',
                                  }}
                                >
                                  {c.authorName}
                                </span>
                                {c.slideNumber ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (role === 'host' && presentation?.activeDeck) {
                                        handleUpdatePresentation(
                                          {
                                            ...presentation,
                                            currentSlideIndex: Math.max(0, Number(c.slideNumber) - 1),
                                          },
                                          { persistServer: true }
                                        );
                                      }
                                    }}
                                    style={{
                                      padding: '1px 6px',
                                      borderRadius: 6,
                                      border: '1px solid rgba(33, 201, 183, 0.45)',
                                      background: 'rgba(33, 201, 183, 0.14)',
                                      color: '#99F6E4',
                                      fontSize: 10,
                                      fontWeight: 800,
                                      cursor: role === 'host' ? 'pointer' : 'default',
                                    }}
                                  >
                                    📊 Slide {c.slideNumber}
                                  </button>
                                ) : null}
                              </div>

                              {role === 'host' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateStudioGraphics({
                                      featuredCommentId: isFeatured ? null : c.id,
                                      featuredQuestionId: null,
                                    })
                                  }
                                  style={{
                                    padding: '3px 8px',
                                    borderRadius: 6,
                                    border: 'none',
                                    background: isFeatured ? '#EF4444' : '#7466F5',
                                    color: '#FFFFFF',
                                    fontSize: 10,
                                    fontWeight: 900,
                                    cursor: 'pointer',
                                  }}
                                >
                                  {isFeatured ? 'On TV (Hide)' : '📺 Show On TV'}
                                </button>
                              )}
                            </div>

                            <div style={{ fontSize: 12.2, color: '#F4F4F5', lineHeight: 1.42 }}>
                              {c.body}
                            </div>

                            <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
                              {(['👍', '🔥', '💡', '❤️'] as const).map((emo) => {
                                const cnt = Number(c.reactions?.[emo] || 0);
                                return (
                                  <button
                                    key={emo}
                                    type="button"
                                    onClick={() => handleReactLiveComment(c.id, emo)}
                                    style={{
                                      padding: '2px 6px',
                                      borderRadius: 999,
                                      border: '1px solid #34394C',
                                      background: cnt > 0 ? 'rgba(116,102,245,0.2)' : '#1A1E2E',
                                      color: '#E2E8F0',
                                      fontSize: 10.5,
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {emo} {cnt > 0 ? cnt : ''}
                                  </button>
                                );
                              })}
                              <button
                                type="button"
                                onClick={() =>
                                  setLiveCommentReplyTo({ id: c.id, authorName: c.authorName })
                                }
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: '#94A3B8',
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                Reply
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              ) : (
                <>
                  <form onSubmit={handleSubmitQuestion} style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      <input
                        value={qaAuthor}
                        onChange={(e) => setQaAuthor(e.target.value)}
                        placeholder="Your Name / Handle"
                        style={{
                          padding: '7px 9px',
                          borderRadius: 8,
                          border: '1px solid #34394C',
                          background: '#10131D',
                          color: '#FAFAFA',
                          fontSize: 12,
                        }}
                      />
                      <input
                        value={qaOrg}
                        onChange={(e) => setQaOrg(e.target.value)}
                        placeholder="Outlet / City"
                        style={{
                          padding: '7px 9px',
                          borderRadius: 8,
                          border: '1px solid #34394C',
                          background: '#10131D',
                          color: '#FAFAFA',
                          fontSize: 12,
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        value={qaText}
                        onChange={(e) => setQaText(e.target.value)}
                        placeholder="Ask a press or interview question..."
                        style={{
                          flex: 1,
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1px solid #34394C',
                          background: '#10131D',
                          color: '#FAFAFA',
                          fontSize: 12,
                        }}
                      />
                      <button
                        type="submit"
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#7466F5',
                          color: '#FFFFFF',
                          fontWeight: 900,
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        Ask
                      </button>
                    </div>
                  </form>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      maxHeight: 340,
                      overflowY: 'auto',
                    }}
                  >
                    {(room?.questions || []).map((q: any) => {
                      const isFeatured = room?.featuredQuestionId === q.id;
                      return (
                        <div
                          key={q.id}
                          style={{
                            padding: 10,
                            borderRadius: 10,
                            background: isFeatured ? 'rgba(33, 201, 183,0.14)' : '#282D40',
                            border: isFeatured ? '1px solid #21C9B7' : '1px solid #34394C',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 6,
                              marginBottom: 4,
                            }}
                          >
                            <span style={{ fontSize: 11, fontWeight: 800, color: '#21C9B7' }}>
                              {q.authorName}{' '}
                              <span style={{ color: '#8B91A8', fontWeight: 600 }}>• {q.organization}</span>
                            </span>
                            {role === 'host' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateStudioGraphics({
                                    featuredQuestionId: isFeatured ? null : q.id,
                                    featuredCommentId: null,
                                  })
                                }
                                style={{
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  border: 'none',
                                  background: isFeatured ? '#EF4444' : '#21C9B7',
                                  color: isFeatured ? '#FFFFFF' : '#10131D',
                                  fontSize: 10,
                                  fontWeight: 900,
                                  cursor: 'pointer',
                                }}
                              >
                                {isFeatured ? 'On TV (Hide)' : '📺 Show On TV'}
                              </button>
                            )}
                          </div>
                          <div style={{ fontSize: 12, color: '#F4F4F5', lineHeight: 1.4 }}>{q.text}</div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </aside>
        </main>
      )}

      <EmailInviteModal
        open={Boolean(emailInvitePreset)}
        preset={emailInvitePreset}
        onClose={() => setEmailInvitePreset(null)}
        onNotify={notify}
      />
    </div>
  );
}
