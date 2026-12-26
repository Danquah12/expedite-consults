'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  buildCommentThreads,
  buildSocialShareTargets,
  computeDuetFrameRects,
  DUET_LAYOUTS,
  findActiveCaptionCue,
  getSoundTrackById,
  normalizeTakeawayCard,
  SOUND_LIBRARY,
  TIP_TIERS,
} from '@vibeloop/shared';
import { uploadMediaFile } from '@/lib/upload-media-client';
import {
  computeCompositePreview,
  DEFAULT_VIDEO_EFFECTS_CONFIG,
  getShareBorderMetrics,
  hasConfiguredVideoEffects,
  normalizeShareBorderStyle,
  OVERLAY_COLOR_SWATCHES,
  renderCompositeFrameToCanvas,
  renderShareBorderBackdrop,
  renderShareBorderOverlay,
  SHARE_BORDER_OPTIONS,
  type ShareBorderStyle,
  STICKER_CATALOG,
  summarizeConfiguredEffects,
  toggleOrUpdateCatalogEffect,
  VIDEO_EFFECTS_CATALOG,
  type EffectCategory,
  type VideoEffectsConfig,
  type VideoTextOverlay,
} from '@/lib/video-effects';
import VideoEffectsLayer from './components/VideoEffectsLayer';
import {
  NativeMp4ShareSlot,
  releaseHungShareIframeEarly,
  tryMainWindowMp4Share,
} from './components/NativeMp4ShareSlot';
import {
  launchDesktopSocialVideoFlow,
  type SocialPlatformId,
  type SocialVideoShareContext,
} from './components/SocialVideoPublisherModal';
import type { EmailInvitePreset } from './components/EmailInviteStudio';
import { drawOfficialVibeLoopCornerWatermark } from '@/lib/vibeloop-branded-share';
import { OMNI_WAVE2_VIDEOS } from '@/lib/omni-wave2-videos';
import { OMNI_WAVE3_VIDEOS } from '@/lib/omni-wave3-videos';
import { stageVideoForAiRemix } from '@/lib/video-remix-and-viral-share';
import {
  getTopViewerAffinityTags,
  rankVideosByViewerWatchAffinity,
  recordViewerWatchTelemetry,
} from '@/lib/watch-time-recommender';
import {
  attachYouTubeTelemetryListener,
  buildYouTubeEmbedUrl,
  computeSmartMidRollScheduleSec,
  DEFAULT_SMART_AD_CONFIG,
  detectNaturalSceneTransition,
  evaluateMidRollCue,
  isEnteringClosingAdWindow,
  isSessionVideoUnavailable,
  isYouTubeEmbedTemporarilyThrottled,
  loadSmartAdConfig,
  recordSmartAdEvent,
  recordYouTubeEmbedFailure,
  reportUnavailableVideoToServer,
  resolveEffectiveEmbedDurationSec,
  resolveProgressiveAdCount,
  selectDynamicAdPod,
  sendYouTubePlayerCommand,
  type SmartAdConfig,
} from '@/lib/smart-ad-engine';
import { AdIntervalQuickControl, SmartAdEngineConsole } from './components/SmartAdEngineConsole';
import {
  declusterVideoRegionsAndCreators,
} from '@/lib/tab-video-diversity';
import { VibeLoopSideAdRail } from './components/VibeLoopSideAdRail';
import { VibeLoopThreeProductOutroGrid } from './components/VibeLoopThreeProductOutroGrid';
import { VibeLoopStageShowcaseSpot } from './components/VibeLoopStageShowcaseSpot';
import { upgradeToFastStartUrl } from '@/lib/faststart-video-upgrades';
import { attachVideoFreezeWatchdog } from '@/lib/video-playback-resilience';
import {
  formatAdCtaLabel,
  formatAdPriceLabel,
  pickBalancedContextualAdTrio,
  resolveAdPillar,
  resolveAdPillarBadge,
  routeUniversalAdDestination,
  useUniversalPlatformAdPool,
} from '@/lib/universal-platform-ad-catalog';
import {
  detectYouTubeProductIntent,
  scoreAdForYouTubeProductIntent,
} from '@/lib/youtube-product-match-engine';
import {
  CURATED_MARKET_STUDIO_PRODUCTS,
  VibeLoopBottomPlayerBar,
  VibeLoopCenterHubView,
  VibeLoopLeftRailAndBlades,
  VibeLoopAppLauncher,
  type VlFlyoutBlade,
  type VlViewMode,
} from './components/VibeLoopWorkspace';
import {
  DEFAULT_FEED_TUNER_PREFS,
  FeedTunerModal,
  FloatingMiniPlayer,
  InVideoQuickBuyDrawer,
  WatchTogetherModal,
  type FeedTunerPrefs,
  type LinkedStageProduct,
} from './components/VibeLoopCinemaUpgrades';

const CreateFlowModal = dynamic(() => import('./components/CreateFlowModal'), { ssr: false });
const SocialVideoPublisherModal = dynamic(
  () => import('./components/SocialVideoPublisherModal').then((m) => m.SocialVideoPublisherModal),
  { ssr: false }
);
const EmailInviteModal = dynamic(
  () => import('./components/EmailInviteStudio').then((m) => m.EmailInviteModal),
  { ssr: false }
);
const VibeLoopSuitePage = dynamic(() => import('./suite/page'), { ssr: false });

function formatBroadcastClock(rawSec: number): string {
  const s = Math.max(0, Math.floor(Number(rawSec) || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

function extractYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const s = String(url).trim();
  const m =
    s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/) ||
    s.match(/^youtube:([A-Za-z0-9_-]{11})$/);
  return m ? m[1] : null;
}

export default function VibeLoopWebFeedPage() {
  const [session, setSession] = useState<any>({ authenticated: false, user: null, profile: null });
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [pendingCreate, setPendingCreate] = useState<{ open: boolean; draftId: string | null }>({
    open: false,
    draftId: null,
  });
  const [studioDraftId, setStudioDraftId] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mode, setMode] = useState<'for_you' | 'following'>('for_you');
  const [search, setSearch] = useState('');
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalMarketItems, setGlobalMarketItems] = useState<any[]>(CURATED_MARKET_STUDIO_PRODUCTS);
  const [globalMarketCompanies, setGlobalMarketCompanies] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [fullCatalogVideos, setFullCatalogVideos] = useState<any[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const deepLinkAppliedRef = useRef<string | null>(null);

  // Playback & Framing state — Default all videos to the full 620px Widescreen Cinema Stage!
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const autoMutedByBrowserRef = useRef(false);
  const isMutedRef = useRef(false);
  const userInteractedRef = useRef(false);
  const [ccEnabled, setCcEnabled] = useState(true);
  const [ccTranslated, setCcTranslated] = useState(true);
  const [videoFit, setVideoFit] = useState<'cover' | 'contain'>('contain');
  const [stageFormat, setStageFormat] = useState<'auto' | 'tv_16_9' | 'phone_9_16'>('tv_16_9');
  const [isNaturalLandscape, setIsNaturalLandscape] = useState(false);
  const [clipElapsedSec, setClipElapsedSec] = useState(0);
  const [clipRealDurationSec, setClipRealDurationSec] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [heartBurst, setHeartBurst] = useState(false);
  const [tipBurst, setTipBurst] = useState<string | null>(null);
  const [emailInvitePreset, setEmailInvitePreset] = useState<EmailInvitePreset | null>(null);

  // Threaded Comments & Decluttered Bottom Sheets state
  const [commentText, setCommentText] = useState('');
  const [replyTarget, setReplyTarget] = useState<{ id: string; username: string } | null>(null);
  const [showCommentsSheet, setShowCommentsSheet] = useState(false);
  const [showMoreSheet, setShowMoreSheet] = useState(false);
  const [showPlaybackSheet, setShowPlaybackSheet] = useState(false);
  const [vlsSonicModalTrack, setVlsSonicModalTrack] = useState<{
    id: string;
    title: string;
    bpm?: number;
  } | null>(null);
  const [vlxCutExtendActive, setVlxCutExtendActive] = useState(false);
  const [viewerSpeed, setViewerSpeed] = useState<number>(1);
  const [autoAdvanceNext, setAutoAdvanceNext] = useState<boolean>(true);
  const [studioReplyComment, setStudioReplyComment] = useState<{
    commentId: string;
    authorUsername: string;
    excerpt: string;
  } | null>(null);

  // Upload & Camera Studio state (Short 60s, Extended 30m Segment, or 4-Hour TV News Conference)
  const [showStudio, setShowStudio] = useState(false);
  const [studioBroadcastMode, setStudioBroadcastMode] = useState<'short' | 'segment' | 'tv_broadcast'>('short');
  const [studioSourceTab, setStudioSourceTab] = useState<'file' | 'camera'>('file');
  const [studioFit, setStudioFit] = useState<'cover' | 'contain'>('contain');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [streamedUploadMeta, setStreamedUploadMeta] = useState<{
    videoUrl: string;
    mimeType: string;
    sizeBytes: number;
  } | null>(null);
  const [streamFinalizing, setStreamFinalizing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [clipDuration, setClipDuration] = useState<number>(15);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(15);
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadSoundTrackId, setUploadSoundTrackId] = useState<string>('original');
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [uploadVisibility, setUploadVisibility] = useState<'public' | 'followers_only' | 'private'>('public');
  const [uploading, setUploading] = useState(false);
  const [uploadProgressPct, setUploadProgressPct] = useState(0);
  const [studioError, setStudioError] = useState<string | null>(null);
  const speechRecRef = useRef<any>(null);

  // Phase 2 Creator Tipping & Live Clip Enhancer modals
  const [showTipModal, setShowTipModal] = useState(false);
  const [selectedTipTierId, setSelectedTipTierId] = useState('spark');
  const [tipNote, setTipNote] = useState('');
  const [showEnhanceModal, setShowEnhanceModal] = useState(false);
  const [enhanceTrackId, setEnhanceTrackId] = useState('original');
  const [enhanceTranscript, setEnhanceTranscript] = useState('');
  const [enhanceTakeawayTitle, setEnhanceTakeawayTitle] = useState('');
  const [enhanceTakeawayBullets, setEnhanceTakeawayBullets] = useState('');
  const [enhanceTakeawayCtaLabel, setEnhanceTakeawayCtaLabel] = useState('');
  const [enhanceTakeawayCtaUrl, setEnhanceTakeawayCtaUrl] = useState('');

  // Phase 3 Interactive Takeaway Cards & Duet / Reaction Studio state
  const [showTakeawaysDrawer, setShowTakeawaysDrawer] = useState(false);
  const [checkedTakeaways, setCheckedTakeaways] = useState<Record<string, boolean>>({});
  const [uploadTakeawayTitle, setUploadTakeawayTitle] = useState('');
  const [uploadTakeawayBullets, setUploadTakeawayBullets] = useState('');
  const [uploadTakeawayCtaLabel, setUploadTakeawayCtaLabel] = useState('');
  const [uploadTakeawayCtaUrl, setUploadTakeawayCtaUrl] = useState('');

  const [showDuetModal, setShowDuetModal] = useState(false);
  const [duetSessionKey, setDuetSessionKey] = useState(0);
  const [duetLayout, setDuetLayout] = useState<'split_50_50' | 'pip_corner'>('split_50_50');
  const [duetFrameFit, setDuetFrameFit] = useState<'tv_uncropped' | 'full_bleed'>('tv_uncropped');
  const [duetTvHeadline, setDuetTvHeadline] = useState('');
  const [duetRecording, setDuetRecording] = useState(false);
  const [duetSeconds, setDuetSeconds] = useState(0);
  const [duetSourcePaused, setDuetSourcePaused] = useState(false);
  const [duetPauseCount, setDuetPauseCount] = useState(0);
  const [duetLocalSrcUrl, setDuetLocalSrcUrl] = useState<string | null>(null);
  // While recording, the source element keeps the exact URL it started with (a late pre-buffer swap would restart it and cut its audio)
  const [duetSrcLock, setDuetSrcLock] = useState<string | null>(null);
  const [duetPreparing, setDuetPreparing] = useState(false);
  const duetPrebufferRef = useRef<Promise<string | null> | null>(null);
  const [duetSourceProgressSec, setDuetSourceProgressSec] = useState(0);
  const [duetSourceTotalSec, setDuetSourceTotalSec] = useState(15);
  const [duetSourceCompleted, setDuetSourceCompleted] = useState(false);
  const [duetAutoFinishOnEnd, setDuetAutoFinishOnEnd] = useState(false);
  const [duetCommentBanner, setDuetCommentBanner] = useState('');
  const [duetFile, setDuetFile] = useState<File | null>(null);
  const [duetStreamedMeta, setDuetStreamedMeta] = useState<{
    videoUrl: string;
    mimeType: string;
    sizeBytes: number;
  } | null>(null);
  const [duetStreamFinalizing, setDuetStreamFinalizing] = useState(false);
  const [duetPreviewUrl, setDuetPreviewUrl] = useState<string | null>(null);
  const [duetCaption, setDuetCaption] = useState('');
  const [duetTakeawayBullets, setDuetTakeawayBullets] = useState('');
  const [duetPublishing, setDuetPublishing] = useState(false);
  const [duetError, setDuetError] = useState<string | null>(null);
  const duetCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const duetCamVideoRef = useRef<HTMLVideoElement | null>(null);
  const duetSrcVideoRef = useRef<HTMLVideoElement | null>(null);
  const duetCamStreamRef = useRef<MediaStream | null>(null);
  const duetRecorderRef = useRef<MediaRecorder | null>(null);
  const duetDrawTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const duetClockTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const duetAudioCtxRef = useRef<AudioContext | null>(null);
  const duetRecordingRef = useRef(false);
  const duetRecordingStartMsRef = useRef(0);
  const duetSourcePausedRef = useRef(false);
  const duetCommentBannerRef = useRef('');
  const duetTvHeadlineRef = useRef('');
  const duetFrameFitRef = useRef<'tv_uncropped' | 'full_bleed'>('tv_uncropped');
  const duetAutoFinishRef = useRef(false);
  const duetProceduralSecRef = useRef(0);
  const duetCompletionHandledRef = useRef(false);
  const duetOutroStartMsRef = useRef(0);
  const DUET_OUTRO_MS = 2200;

  // Starts the VibeLoop signature end card; the draw loop stops the recorder once it finishes
  const beginDuetOutro = () => {
    if (duetOutroStartMsRef.current > 0) return;
    const srcEl = duetSrcVideoRef.current;
    if (srcEl) {
      try {
        srcEl.pause();
      } catch {}
    }
    duetOutroStartMsRef.current = performance.now();
  };
  const activeVideoIdRef = useRef<string | null>(null);

  // Live Camera Recorder refs & state
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraConnecting, setCameraConnecting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const liveCamVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Feed Player & Procedural Motion Canvas refs
  const feedVideoRef = useRef<HTMLVideoElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const ytLiveWatchSecRef = useRef<number>(0);
  const ytLiveElapsedSecRef = useRef<number>(0);
  const ytLiveRealDurRef = useRef<number>(0);
  const ytLiveIsLiveRef = useRef<boolean>(false);
  const tvAdBreakActiveRef = useRef<boolean>(false);
  const tvClosingAdPlayedIdRef = useRef<string>('');
  const tvPendingNextIndexRef = useRef<number | null>(null);
  const sendYtCommand = useCallback(
    (func: 'pauseVideo' | 'playVideo' | 'mute' | 'unMute', args: any[] = [], exitFs = false) => {
      sendYouTubePlayerCommand(ytIframeRef.current, func, args, exitFs);
    },
    []
  );
  const creatorStripScrollRef = useRef<HTMLDivElement | null>(null);
  const feedVoiceoverRef = useRef<HTMLAudioElement | null>(null);
  const lastVideoTimeRef = useRef<number>(0);
  const lastSavedWatchSecRef = useRef<number>(-10);
  const ambientVideoRef = useRef<HTMLVideoElement | null>(null);
  const motionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wheelCooldownRef = useRef<number>(0);

  // Share & Report modal state
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareVideoFile, setShareVideoFile] = useState<File | null>(null);
  const [sharePreviewBlobUrl, setSharePreviewBlobUrl] = useState<string | null>(null);
  const [sharePreparing, setSharePreparing] = useState(false);
  const [sharePrepProgress, setSharePrepProgress] = useState(0);
  const [shareDeliveryMode, setShareDeliveryMode] = useState<'app_video' | 'web_upload'>('app_video');
  const [shareBorderStyle, setShareBorderStyle] = useState<ShareBorderStyle>('vibeloop_signature');
  const [queuedShareTarget, setQueuedShareTarget] = useState<{
    id: string;
    label: string;
    url: string;
    copyPayload: string;
    toastMessage: string;
  } | null>(null);
  const [readyToSendTarget, setReadyToSendTarget] = useState<{
    id: string;
    label: string;
    url: string;
    copyPayload: string;
    toastMessage: string;
  } | null>(null);
  const shareCancelRef = useRef<boolean>(false);
  const shareRunIdRef = useRef<number>(0);
  const instantMp4FileRef = useRef<File | null>(null);
  const [, setInstantMp4ReadyTick] = useState(0);
  const lastShareClipIdRef = useRef<string>('');
  const [socialPublisherCtx, setSocialPublisherCtx] = useState<SocialVideoShareContext | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Inappropriate or unsafe content');
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeLiveRooms, setActiveLiveRooms] = useState<any[]>([]);
  const [guestCommentName, setGuestCommentName] = useState('');
  const [guestClientId, setGuestClientId] = useState('guest');
  const [commentsPanelTab, setCommentsPanelTab] = useState<'feed' | 'live'>('feed');
  const [liveFeedCommentText, setLiveFeedCommentText] = useState('');
  const [postingLiveComment, setPostingLiveComment] = useState(false);
  const commentsScrollRef = useRef<HTMLDivElement | null>(null);

  // 6 Next-Level VibeLoop Acronym Features: VLAURA, VL4K, VLPIP, VLCHAP, VLVN, VLCERT
  const [vlauraEnabled, setVlauraEnabled] = useState(true);
  const [vlauraRgb, setVlauraRgb] = useState<[number, number, number]>([116, 102, 245]);
  const [vl4kEnabled, setVl4kEnabled] = useState(true);
  const [showVlcertProof, setShowVlcertProof] = useState(false);
  const [vlvnRecording, setVlvnRecording] = useState(false);
  const [vlvnSeconds, setVlvnSeconds] = useState(0);
  const [vlvnUploading, setVlvnUploading] = useState(false);
  const vlvnRecorderRef = useRef<MediaRecorder | null>(null);
  const vlvnStreamRef = useRef<MediaStream | null>(null);
  const vlvnChunksRef = useRef<Blob[]>([]);
  const vlvnTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Additional 6 Cleanly-Organized VibeLoop Acronym Features: VLDUB, VLEQ, VLPOLL, VLCLIP, VLNOTES, VLREACT
  const [vldubLang, setVldubLang] = useState<'original' | 'es' | 'fr' | 'tw' | 'sw' | 'ar' | 'zh'>('original');
  const [vldubVoiceSpeak, setVldubVoiceSpeak] = useState(false);
  const vldubLastSpokenTextRef = useRef<string>('');
  const [vleqPreset, setVleqPreset] = useState<'studio' | 'bass' | 'vocal'>('studio');
  const vleqAudioCtxRef = useRef<AudioContext | null>(null);
  const vleqConnectedElRef = useRef<HTMLVideoElement | null>(null);
  const vleqBassFilterRef = useRef<BiquadFilterNode | null>(null);
  const vleqVocalFilterRef = useRef<BiquadFilterNode | null>(null);
  const [vlpollVotes, setVlpollVotes] = useState<Record<string, number>>({});
  const [vlclipRecording, setVlclipRecording] = useState(false);
  const [showVlnotesCard, setShowVlnotesCard] = useState(false);
  const [vlreactBursts, setVlreactBursts] = useState<Array<{ id: string; emoji: string; leftPct: number }>>([]);
  const [vlreactCounts, setVlreactCounts] = useState<Record<string, number>>({
    '🔥': 24,
    '💡': 18,
    '👏': 31,
    '❤️': 42,
    '🚀': 15,
  });

  // 6 Zero-Clutter Invisible Power-Ups: VLBRIDGE, VLLOCK, VLZEN, VLDOWN, VLQR, VLSMART
  const [vlzenActive, setVlzenActive] = useState(false);
  const vlzenHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [vldownSavedIds, setVldownSavedIds] = useState<Record<string, boolean>>({});
  const [showVlqrPass, setShowVlqrPass] = useState(false);
  const [vlsmartOpenIdx, setVlsmartOpenIdx] = useState<number | null>(null);
  const vllockRestoredIdRef = useRef<string>('');
  const [vlView, setVlView] = useState<VlViewMode>('for_you');
  const [vlBlade, setVlBlade] = useState<VlFlyoutBlade>(null);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);

  // 5 Zero-Clutter "Beyond TikTok" Upgrades state
  const [stageHovered, setStageHovered] = useState(false);
  const [stageChromeFaded, setStageChromeFaded] = useState(false);
  const [videoBuffering, setVideoBuffering] = useState(false);
  const [currentVideoReady, setCurrentVideoReady] = useState(false);
  const bufferingTimerRef = useRef<number | null>(null);
  const clearBufferingIndicator = useCallback(() => {
    if (bufferingTimerRef.current !== null) {
      window.clearTimeout(bufferingTimerRef.current);
      bufferingTimerRef.current = null;
    }
    setVideoBuffering(false);
  }, []);
  const markVideoReady = useCallback(() => {
    clearBufferingIndicator();
    setCurrentVideoReady(true);
  }, [clearBufferingIndicator]);
  const scheduleVideoBuffering = useCallback(() => {
    if (bufferingTimerRef.current !== null) return;
    bufferingTimerRef.current = window.setTimeout(() => {
      bufferingTimerRef.current = null;
      const el = feedVideoRef.current;
      if (el && !el.paused && el.readyState < 3) {
        setVideoBuffering(true);
      }
    }, 650);
  }, []);
  const [seekOverlayHint, setSeekOverlayHint] = useState<string | null>(null);
  const [timelineHoverPct, setTimelineHoverPct] = useState<number | null>(null);
  const [miniPlayerDismissed, setMiniPlayerDismissed] = useState(false);
  const [bizProductLinks, setBizProductLinks] = useState<any[]>([]);
  const [quickBuyProduct, setQuickBuyProduct] = useState<LinkedStageProduct | null>(null);
  const [showFeedTuner, setShowFeedTuner] = useState(false);
  const [topStripMode, setTopStripMode] = useState<'clips' | 'creators'>('creators');
  const [feedTunerPrefs, setFeedTunerPrefs] = useState<FeedTunerPrefs>(DEFAULT_FEED_TUNER_PREFS);
  const [showWatchTogether, setShowWatchTogether] = useState(false);
  const [coWatchRoomCode, setCoWatchRoomCode] = useState<string>(() =>
    Math.random().toString(36).slice(2, 7).toUpperCase()
  );
  const [coWatchSyncedBanner, setCoWatchSyncedBanner] = useState<string | null>(null);
  const [coWatchActive, setCoWatchActive] = useState(false);
  const [coWatchViewersCount, setCoWatchViewersCount] = useState(1);
  const coWatchPeerIdRef = useRef<string>(`peer-${Math.random().toString(36).slice(2, 9)}`);
  const coWatchSeenBurstsRef = useRef<Set<string>>(new Set());
  const coWatchLastRemoteTsRef = useRef<number>(0);

  // PWA Install Prompt capture (zero desktop clutter — surfaced only on mobile or when installable)
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);

  // Live Stage Video FX Studio Drawer state (1-Click Apply any Effect, AR Particle, Mirror Split, VHS HUD, Sticker, Text Overlay or Audio Voice Changer)
  const [showLiveFxDrawer, setShowLiveFxDrawer] = useState(false);
  const [liveFxCategory, setLiveFxCategory] = useState<
    EffectCategory | 'stickers' | 'text' | 'stage'
  >('filters');
  const [liveFxOverrides, setLiveFxOverrides] = useState<
    Record<
      string,
      {
        effectsConfig: VideoEffectsConfig;
        textOverlay: VideoTextOverlay | null;
      }
    >
  >({});
  const [savingLiveFx, setSavingLiveFx] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      let cid = localStorage.getItem('vl_guest_client_id') || '';
      if (!cid) {
        cid =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? `gc-${crypto.randomUUID()}`
            : `gc-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
        localStorage.setItem('vl_guest_client_id', cid);
      }
      setGuestClientId(cid);
      const savedName = localStorage.getItem('vl_guest_comment_name') || '';
      if (savedName) setGuestCommentName(savedName);

      // Instant zero-wait bootstrap from last known session & feed cache (strictly scoped by sessionId)
      let cachedSid: string | null = null;
      const cachedSessRaw = localStorage.getItem('vl_cached_session_v1');
      if (cachedSessRaw) {
        const parsedSess = JSON.parse(cachedSessRaw);
        if (parsedSess && typeof parsedSess.authenticated === 'boolean') {
          cachedSid = typeof parsedSess.sessionId === 'string' ? parsedSess.sessionId : null;
          setSession(parsedSess);
          setSessionLoaded(true);
        }
      }
      localStorage.removeItem('vl_cached_feed_v1');
      const cachedFeedRaw = localStorage.getItem('vl_cached_feed_v2');
      if (cachedFeedRaw && cachedSid) {
        const parsedFeed = JSON.parse(cachedFeedRaw);
        if (
          parsedFeed &&
          parsedFeed.sessionId === cachedSid &&
          Array.isArray(parsedFeed.items) &&
          parsedFeed.items.length > 0
        ) {
          setVideos((prev) => (prev.length === 0 ? parsedFeed.items : prev));
        }
      }
      const savedLinksRaw = localStorage.getItem('vl_biz_product_video_links_v1');
      if (savedLinksRaw) {
        const parsedLinks = JSON.parse(savedLinksRaw);
        if (Array.isArray(parsedLinks)) setBizProductLinks(parsedLinks);
      }
      const savedTunerRaw = localStorage.getItem('vl_feed_tuner_v1');
      if (savedTunerRaw) {
        const parsedTuner = JSON.parse(savedTunerRaw);
        if (parsedTuner?.topicWeights) setFeedTunerPrefs(parsedTuner);
      }
      const spInit = new URLSearchParams(window.location.search);
      const cwRoom = spInit.get('cowatch');
      if (cwRoom) {
        setCoWatchRoomCode(cwRoom.toUpperCase());
        setCoWatchActive(true);
        setCoWatchSyncedBanner(`👥 Watch Together Room #${cwRoom.toUpperCase()} Synced`);
      }
    } catch {}
  }, []);

  // Capture PWA beforeinstallprompt cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const onInstalled = () => {
      setDeferredInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    let alive = true;
    const checkLive = () => {
      fetch('/api/v1/live', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (alive && Array.isArray(d?.activeRooms)) {
            setActiveLiveRooms(d.activeRooms);
          }
        })
        .catch(() => {});
    };
    const initTimer = setTimeout(checkLive, 1800);
    const t = setInterval(checkLive, 15000);
    const mktTimer = setTimeout(() => {
      fetch('/api/v1/market', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (alive && d?.ok) {
            setGlobalMarketCompanies(d.companies || []);
            setGlobalMarketItems([
              ...(d.sellerListings || []),
              ...CURATED_MARKET_STUDIO_PRODUCTS,
              ...(d.bazaarCompanyProducts || []),
            ]);
            if (Array.isArray(d?.businessState?.productVideoLinks) && d.businessState.productVideoLinks.length > 0) {
              setBizProductLinks(d.businessState.productVideoLinks);
              try {
                localStorage.setItem(
                  'vl_biz_product_video_links_v1',
                  JSON.stringify(d.businessState.productVideoLinks)
                );
              } catch {}
            }
          }
        })
        .catch(() => {});
    }, 650);
    return () => {
      alive = false;
      clearTimeout(initTimer);
      clearTimeout(mktTimer);
      clearInterval(t);
    };
  }, []);

  // Read initial ?tag= / ?q= / ?view= URL filter once on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const initialTag = sp.get('tag') || sp.get('q') || '';
    if (initialTag) {
      setSearch(initialTag.startsWith('#') || sp.get('q') ? initialTag : `#${initialTag}`);
    }
    const initialView = sp.get('view');
    if (
      initialView === 'market' ||
      initialView === 'bazaar_eat' ||
      initialView === 'explore' ||
      initialView === 'following' ||
      initialView === 'friends' ||
      initialView === 'orders_saved' ||
      initialView === 'music_books' ||
      initialView === 'watch_party' ||
      initialView === 'series' ||
      initialView === 'deals_earn' ||
      initialView === 'live_hub' ||
      initialView === 'image_studio' ||
      initialView === 'ai_studio' ||
      initialView === 'vl_tube'
    ) {
      setVlView(initialView);
    }

    const remixVideoId = sp.get('remix') || '';
    if (remixVideoId) {
      stageVideoForAiRemix({
        id: remixVideoId,
        caption: sp.get('title') || 'VibeLoop Featured Video',
        creatorUsername: sp.get('ref') || 'vibeloop',
      });
      setVlView('ai_studio');
    }

    const checkoutStatus = sp.get('checkout');
    const checkoutSid = sp.get('session_id') || '';
    if (checkoutStatus === 'success' && checkoutSid.startsWith('cs_')) {
      sp.delete('checkout');
      sp.delete('session_id');
      const cleaned =
        window.location.pathname +
        (sp.toString() ? `?${sp.toString()}` : '') +
        window.location.hash;
      window.history.replaceState({}, '', cleaned);

      let pendingStudioRaw: string | null = null;
      try {
        pendingStudioRaw = localStorage.getItem('vl_pending_studio_checkout_v1');
      } catch {}

      if (pendingStudioRaw) {
        let pendingPlanId = 'creator_pro';
        try {
          const parsedPending = JSON.parse(pendingStudioRaw);
          if (parsedPending?.planId) pendingPlanId = String(parsedPending.planId);
          localStorage.removeItem('vl_pending_studio_checkout_v1');
        } catch {}

        setVlView('ai_studio');
        fetch('/api/v1/ai/studio-billing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'verify_and_activate',
            sessionId: checkoutSid,
            planId: pendingPlanId,
          }),
        })
          .then((r) => r.json().catch(() => ({})))
          .then((d) => {
            if (d?.ok) {
              window.dispatchEvent(new CustomEvent('vl:studio-billing-updated'));
              notify(
                `🎉 Stripe payment verified! ${d.activatedOffer?.title || 'VibeLoop AI Studio Pass'} is now active!`
              );
            } else {
              notify(d?.error || 'Verifying your Studio Stripe payment…');
            }
          })
          .catch(() => {});
      } else {
        fetch(`/api/v1/market?view=delivery_verify&session_id=${encodeURIComponent(checkoutSid)}`, {
          cache: 'no-store',
        })
          .then((r) => r.json().catch(() => ({})))
          .then((d) => {
            if (d?.ok && d?.delivery_booking?.bookingCode) {
              try {
                localStorage.setItem('vlBazaarDeliveryCode', d.delivery_booking.bookingCode);
              } catch {}
              setVlView('bazaar_eat');
              notify(`✅ Payment verified! Bazaar Delivery ${d.delivery_booking.bookingCode} is live.`);
            } else if (d?.ok) {
              setVlView('orders_saved');
              const ordNo = d?.order?.orderNumber ? `#${d.order.orderNumber} ` : '';
              notify(`✅ Payment verified via Stripe! Order ${ordNo}confirmed.`);
            }
          })
          .catch(() => {});
      }
    } else if (checkoutStatus === 'cancelled') {
      sp.delete('checkout');
      sp.delete('order');
      const cleaned =
        window.location.pathname +
        (sp.toString() ? `?${sp.toString()}` : '') +
        window.location.hash;
      window.history.replaceState({}, '', cleaned);
      notify('Stripe checkout cancelled — your items are still available.');
    }
  }, []);

  const loadAll = useCallback(async (pinCurrentVideo = false) => {
    const pinnedId = pinCurrentVideo ? activeVideoIdRef.current : null;
    let cid = 'guest';
    let tabSid = '';
    try {
      cid = localStorage.getItem('vl_guest_client_id') || 'guest';
      tabSid = sessionStorage.getItem('vl_tab_unique_sid_v1') || '';
      if (!tabSid || tabSid.length < 16) {
        const bytes = new Uint8Array(12);
        if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
        const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
        const uuid =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID().replace(/-/g, '')
            : `${Date.now().toString(36)}${hex}`;
        tabSid = `vltab_${uuid.slice(0, 16)}_${hex}`;
        sessionStorage.setItem('vl_tab_unique_sid_v1', tabSid);
      }
    } catch {}

    // 1. Auth resolves independently and unblocks UI immediately
    const authPromise = fetch('/api/v1/auth', { cache: 'no-store' })
      .then((r) => r.json())
      .then((authRes) => {
        if (authRes && typeof authRes.authenticated === 'boolean') {
          setSession(authRes);
          setSessionLoaded(true);
          try {
            localStorage.setItem('vl_cached_session_v1', JSON.stringify(authRes));
          } catch {}
        }
        return authRes;
      })
      .catch(() => {
        setSessionLoaded(true);
        return null;
      });

    // 2. Notifications resolve independently in background
    fetch('/api/v1/notifications', { cache: 'no-store' })
      .then((r) => r.json())
      .then((notifRes) => {
        if (notifRes) setUnreadCount(notifRes.unreadCount || 0);
      })
      .catch(() => {});

    // 3. Feed resolves independently and updates video stage as soon as ready
    const topAffTags = mode === 'for_you' && !search ? getTopViewerAffinityTags(5).join(',') : '';
    const feedRes = await fetch(
      `/api/v1/feed?mode=${mode}&q=${encodeURIComponent(search)}&clientId=${encodeURIComponent(cid)}&tabSid=${encodeURIComponent(tabSid)}${topAffTags ? `&affinityTags=${encodeURIComponent(topAffTags)}` : ''}`,
      { cache: 'no-store' }
    )
      .then((r) => r.json())
      .catch(() => ({ items: [] }));

    const authSnapshot = await authPromise;
    let loadedVideos = feedRes.items || [];
    const feedSid = feedRes.sessionId || authSnapshot?.sessionId || null;
    if (feedSid && (!authSnapshot || !authSnapshot.sessionId)) {
      setSession((prev: any) => (prev?.sessionId === feedSid ? prev : { ...(prev || {}), sessionId: feedSid }));
    }

    // Session Feed Personalization: keep unwatched clips fresh & gently boost shopped/clicked product categories
    const spInitial =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const hasDeepLink = Boolean(spInitial?.get('v') || spInitial?.get('video'));
    if (
      typeof window !== 'undefined' &&
      mode === 'for_you' &&
      !search &&
      !pinnedId &&
      !hasDeepLink &&
      loadedVideos.length > 6
    ) {
      try {
        const watchedRaw = localStorage.getItem('vl_watched_clips_v1');
        const watchedIds = new Set<string>(watchedRaw ? JSON.parse(watchedRaw) : []);
        const affRaw = localStorage.getItem('vl_session_affinity_v1');
        const affinity: Record<string, number> = affRaw ? JSON.parse(affRaw) : {};
        const noisyRegionAffinityWords = new Set(['chai', 'india', 'indian', 'diaspora', 'loka', 'masala']);
        const hasAffinity = Object.keys(affinity).some((k) => !noisyRegionAffinityWords.has(k));
        if (watchedIds.size > 0 || hasAffinity) {
          const scoreBoost = (v: any) => {
            if (!hasAffinity) return 0;
            const hay = `${v.caption || ''} ${(v.hashtags || []).join(' ')} ${(v as any)?.linkedProduct?.title || ''} ${(v as any)?.linkedProduct?.brand || ''}`.toLowerCase();
            let s = 0;
            for (const [kw, w] of Object.entries(affinity)) {
              if (noisyRegionAffinityWords.has(kw)) continue;
              if (kw.length >= 3 && hay.includes(kw)) s += Number(w || 0);
            }
            return s;
          };
          const isStandaloneShortAd = (v: any) =>
            /^(vid-omni-|vid-kling-prod-|vid-eats-w4-|vid-org-w5-|vid-bzr-|vid-new-arrival-)/.test(String(v?.id || ''));
          const entPool = loadedVideos.filter((v: any) => !isStandaloneShortAd(v));
          const adOnlyPool = loadedVideos.filter((v: any) => isStandaloneShortAd(v));
          const unwatched = declusterVideoRegionsAndCreators(entPool.filter((v: any) => !watchedIds.has(v.id)));
          const watched = declusterVideoRegionsAndCreators(entPool.filter((v: any) => watchedIds.has(v.id)));
          // Keep Movies & Entertainment headlining "For You" while surfacing fresh unwatched movies/shows first with balanced global regions
          if (unwatched.length >= 4) {
            if (hasAffinity) {
              const hero = unwatched[0];
              const rest: Array<{ v: any; idx: number; boost: number }> = unwatched
                .slice(1)
                .map((v: any, idx: number) => ({
                  v,
                  idx,
                  boost: scoreBoost(v),
                }));
              rest.sort((a, b) => {
                const aScore = a.idx - Math.min(4, a.boost * 1.5);
                const bScore = b.idx - Math.min(4, b.boost * 1.5);
                return aScore - bScore;
              });
              loadedVideos = [
                ...declusterVideoRegionsAndCreators(
                  rankVideosByViewerWatchAffinity([hero, ...rest.map((r) => r.v)], 1)
                ),
                ...watched,
                ...adOnlyPool,
              ];
            } else {
              loadedVideos = [
                ...declusterVideoRegionsAndCreators(rankVideosByViewerWatchAffinity(unwatched, 1)),
                ...watched,
                ...adOnlyPool,
              ];
            }
          }
        }
      } catch {}
    }

    setVideos(loadedVideos);
    if (mode === 'for_you' && !search && loadedVideos.length > 0) {
      setFullCatalogVideos(loadedVideos);
    }
    if (mode === 'for_you' && !search && loadedVideos.length > 0 && feedSid) {
      try {
        localStorage.setItem(
          'vl_cached_feed_v2',
          JSON.stringify({ sessionId: feedSid, items: loadedVideos.slice(0, 18) })
        );
      } catch {}
    }

    // Keep the currently playing video pinned when posting comments, liking, or sharing!
    if (pinnedId && loadedVideos.length > 0) {
      const pinnedIdx = loadedVideos.findIndex((x: any) => x.id === pinnedId);
      if (pinnedIdx >= 0) {
        setActiveIndex(pinnedIdx);
        return;
      }
    }

    // Jump straight to ?v=<videoId> (and optionally ?share=1) when arriving via Live TV Studio or Explore grid
    if (typeof window !== 'undefined' && loadedVideos.length > 0) {
      const spParams = new URLSearchParams(window.location.search);
      const targetVid = spParams.get('v') || spParams.get('video');
      const autoShare = spParams.get('share') === '1';
      const applyKey = targetVid ? `${targetVid}:${autoShare ? 'share' : 'view'}` : null;
      if (targetVid && applyKey && deepLinkAppliedRef.current !== applyKey) {
        const idx = loadedVideos.findIndex((x: any) => x.id === targetVid);
        if (idx >= 0) {
          setActiveIndex(idx);
          deepLinkAppliedRef.current = applyKey;
          if (autoShare) {
            const targetClip = loadedVideos[idx];
            const initialBorder = normalizeShareBorderStyle(targetClip.shareBorderStyle);
            setQueuedShareTarget(null);
            setReadyToSendTarget(null);
            setShareDeliveryMode('app_video');
            setShareBorderStyle(initialBorder);
            setShowShareModal(true);
            setTimeout(() => {
              prepareShareableMp4(targetClip, false, initialBorder);
            }, 60);
          }
        }
      }
    }
  }, [mode, search]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Real-time background sync of comments for whichever clip is displayed on the Feed
  useEffect(() => {
    const vidId = videos[activeIndex]?.id || videos[0]?.id;
    if (!vidId) return;
    let alive = true;
    const t = setInterval(() => {
      fetch(
        `/api/v1/feed?videoId=${encodeURIComponent(vidId)}&clientId=${encodeURIComponent(guestClientId)}`,
        { cache: 'no-store' }
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!alive) return;
          const fresh = (d?.items || [])[0];
          if (fresh && Array.isArray(fresh.comments)) {
            setVideos((prev) =>
              prev.map((item) =>
                item.id === vidId
                  ? {
                      ...item,
                      comments: fresh.comments,
                      commentsCount: fresh.commentsCount ?? fresh.comments.length,
                    }
                  : item
              )
            );
          }
        })
        .catch(() => {});
    }, 7000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [activeIndex, videos.length, guestClientId]);

  const current = videos[activeIndex] || videos[0] || null;
  const nextVideo = videos.length > 1 ? videos[(activeIndex + 1) % videos.length] : null;
  activeVideoIdRef.current = current?.id || null;

  // Reset buffering overlay and pause background preloading whenever switching clips so active clip gets 100% bandwidth
  useEffect(() => {
    clearBufferingIndicator();
    setCurrentVideoReady(false);
    return () => {
      clearBufferingIndicator();
    };
  }, [current?.id, clearBufferingIndicator]);

  // Cinema Auto-Fade: softly dim top toolbar after 3s of uninterrupted playback, restore instantly on hover/pause
  useEffect(() => {
    if (!isPlaying || stageHovered || showLiveFxDrawer || showPlaybackSheet || showFeedTuner || vlView !== 'for_you') {
      setStageChromeFaded(false);
      return;
    }
    const t = setTimeout(() => setStageChromeFaded(true), 3000);
    return () => clearTimeout(t);
  }, [isPlaying, stageHovered, showLiveFxDrawer, showPlaybackSheet, showFeedTuner, vlView, activeIndex]);

  // Auto-center active user inside the top Stories & Users Highlight Bar whenever activeIndex changes
  useEffect(() => {
    const container = creatorStripScrollRef.current;
    if (!container) return;
    const activeBtn = container.querySelector('[data-vl-active-creator="true"]') as HTMLElement | null;
    if (activeBtn) {
      const targetLeft = activeBtn.offsetLeft - container.clientWidth / 2 + activeBtn.clientWidth / 2;
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }, [activeIndex]);

  // Immediately silence For You media & any browser TTS whenever user switches tabs
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    if (vlView === 'for_you') {
      setMiniPlayerDismissed(false);
    } else {
      try {
        sendYtCommand('pauseVideo');
        feedVideoRef.current?.pause();
        ambientVideoRef.current?.pause();
        feedVoiceoverRef.current?.pause();
        tvAdVideoRef.current?.pause();
        if (tvAdTagAudioRef.current) {
          tvAdTagAudioRef.current.pause();
          tvAdTagAudioRef.current.currentTime = 0;
        }
      } catch {}
    }
  }, [vlView, sendYtCommand]);

  // Video-in-Video Corner Showcase: always plays a DIFFERENT VL Market product commercial from our database
  const [pipAdDismissed, setPipAdDismissed] = useState(false);
  const [pipRotationStep, setPipRotationStep] = useState(0);

  const pipCommercialPool = useUniversalPlatformAdPool(videos);

  useEffect(() => {
    const seedKey = `${(session as any)?.sessionId || guestClientId || ''}:${current?.id || ''}`;
    let h = 2166136261;
    for (let i = 0; i < seedKey.length; i++) {
      h ^= seedKey.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    setPipRotationStep((h >>> 0) % 97);
  }, [(session as any)?.sessionId, guestClientId, current?.id]);

  // ── Smart Ad Placement Engine (30s Pre-Roll + 20m Default Scene-Aware Mid-Roll Pods <= 90s + Non-Intrusive Pause Ads + Zero Post-Roll) ──
  const TV_MIDROLL_MIN_MS = 5000;
  const VIBELOOP_SPHERA_TAG_AUDIO_URL =
    'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-organic-v1/vibeloop_sphera_bazaar_tag_v1.mp3';
  const tvAdVideoRef = useRef<HTMLVideoElement | null>(null);
  const tvAdTagAudioRef = useRef<HTMLAudioElement | null>(null);
  const [smartAdCfg, setSmartAdCfg] = useState<SmartAdConfig>(DEFAULT_SMART_AD_CONFIG);
  const [showSmartAdStudioModal, setShowSmartAdStudioModal] = useState(false);
  const [preBreakNoticeSec, setPreBreakNoticeSec] = useState<number | null>(null);
  const [tvAdBreakActive, setTvAdBreakActive] = useState(false);
  const [tvAdBreakKind, setTvAdBreakKind] = useState<'preroll' | 'midroll'>('preroll');
  const [tvAdPhase, setTvAdPhase] = useState<'video' | 'outro_tag'>('video');
  const [tvAdTotalMs, setTvAdTotalMs] = useState(15000);
  const [tvAdRemainingMs, setTvAdRemainingMs] = useState(15000);
  const [tvAdSlotLabel, setTvAdSlotLabel] = useState('Pre-Roll Sponsor');
  const [tvAdCurrentCommercial, setTvAdCurrentCommercial] = useState<any | null>(null);
  const [tvAdCuePointsSec, setTvAdCuePointsSec] = useState<number[]>([]);
  const [tvAdCuePcts, setTvAdCuePcts] = useState<number[]>([]);
  const tvAdPodQueueRef = useRef<any[]>([]);
  const tvAdPodIndexRef = useRef<number>(0);
  const tvPreRollPlayedIdRef = useRef<string>('');
  const tvAdServedSecInMovieRef = useRef<number>(0);
  const scenePrevLumaRef = useRef<number>(-1);
  const tvAdResumeTimeRef = useRef<number>(0);
  const tvAdFiredSlotsRef = useRef<Set<number>>(new Set());
  const tvAdWatchSecRef = useRef<number>(0);
  const tvLastPlaybackSecRef = useRef<number>(0);
  const tvLastBreakEndedAtMsRef = useRef<number>(0);
  const ytLivePausedRef = useRef<boolean>(false);
  const tvAdBreakCountForMovieRef = useRef<number>(0);
  const tvAdGlobalStepRef = useRef<number>(0);
  const tvAdMediaDrivenRef = useRef<boolean>(false);

  useEffect(() => {
    setSmartAdCfg(loadSmartAdConfig());
    const onSmartCfg = (e: any) => {
      if (e?.detail) setSmartAdCfg(e.detail);
    };
    window.addEventListener('vl:smart-ad-config-updated', onSmartCfg);
    return () => window.removeEventListener('vl:smart-ad-config-updated', onSmartCfg);
  }, []);

  // Gently rotate the corner Video-in-Video VL Market commercial while movie is playing (pauses during full-stage TV Ad Break!)
  useEffect(() => {
    if (!isPlaying || tvAdBreakActive || pipCommercialPool.length < 2 || vlView !== 'for_you' || pipAdDismissed) return;
    const t = window.setInterval(() => {
      setPipRotationStep((s) => s + 1);
    }, 12000);
    return () => window.clearInterval(t);
  }, [isPlaying, tvAdBreakActive, pipCommercialPool.length, vlView, pipAdDismissed, current?.id]);

  // Pick a DIFFERENT VL Market commercial video (never the same videoId or productId as the clip currently in focus or the last mid-roll ad!)
  const activePipCommercial = useMemo(() => {
    if (!current || pipCommercialPool.length === 0) return null;
    const curProdId = String((current as any)?.linkedProduct?.id || '').toLowerCase();
    const curTitle = String((current as any)?.linkedProduct?.title || '').toLowerCase();
    const midRollId = String(tvAdCurrentCommercial?.id || '');
    const differentPool = pipCommercialPool.filter((v) => {
      if (v.id === current.id) return false;
      if (midRollId && v.id === midRollId) return false;
      const lp = (v as any)?.linkedProduct;
      if (curProdId && String(lp?.id || '').toLowerCase() === curProdId) return false;
      if (curTitle && String(lp?.title || '').toLowerCase() === curTitle) return false;
      return true;
    });
    if (differentPool.length === 0) return null;
    const ctxText = `${current?.caption || ''} ${(current?.hashtags || []).join(' ')}`;
    const ytIntent = detectYouTubeProductIntent(ctxText);
    if (ytIntent.matched) {
      const scored = differentPool
        .map((c, idx) => ({ c, idx, s: scoreAdForYouTubeProductIntent(c, ytIntent, ctxText) }))
        .filter((x) => x.s >= 25)
        .sort((a, b) => b.s - a.s || a.idx - b.idx);
      if (scored.length > 0) {
        const picked = scored[(activeIndex + pipRotationStep) % Math.min(scored.length, 10)].c;
        return {
          ...picked,
          isSimilarProductMatch: true,
          buyOursPitch: ytIntent.buyOursHeadline,
          shortRailHeader: ytIntent.shortRailHeader,
        };
      }
    }
    const idx = (activeIndex * 5 + 3 + pipRotationStep) % differentPool.length;
    return differentPool[idx] || null;
  }, [current, pipCommercialPool, activeIndex, pipRotationStep, tvAdCurrentCommercial?.id]);

  const activePipProduct: LinkedStageProduct | null = useMemo(() => {
    const lp = (activePipCommercial as any)?.linkedProduct;
    if (!activePipCommercial || !lp || !lp.title) return null;
    return {
      ...lp,
      id: String(lp.id || activePipCommercial.id),
      title: String(lp.title),
      priceUsd: Number(lp.priceUsd ?? 29.99),
      imageUrl: String(lp.imageUrl || activePipCommercial.coverUrl || ''),
      ctaText: String(lp.ctaText || 'Quick Buy'),
      brand: String(lp.brand || 'SPHERA-BAZAAR'),
      sku: String(lp.sku || lp.id || 'BZR-LIVE'),
      fromBusinessLinker: true,
    };
  }, [activePipCommercial]);

  const isCurrentMovieOrShow = useMemo(() => {
    if (!current) return false;
    return !/^(vid-omni-|vid-kling-prod-|vid-eats-w4-|vid-org-w5-|vid-bzr-|vid-new-arrival-)/.test(
      String(current.id || '')
    );
  }, [current]);

  const computeTvMidRollCues = useCallback((durSec: number, startSec = 0): number[] => {
    const d = Math.max(8, Number(durSec || 20));
    const s = Math.max(0, Math.min(d - 5, Number(startSec || 0)));
    let raw: number[] = [];
    if (d <= 16) {
      raw = [Math.max(s + 4.0, d * 0.48)];
    } else if (d <= 55) {
      raw = [Math.max(s + 6.5, d * 0.30), Math.max(s + 15.0, d * 0.76)];
    } else if (d <= 200) {
      raw = [Math.max(s + 14.0, 16.0), Math.max(s + 36.0, d * 0.78)];
    } else if (d <= 900) {
      // Short & mid-length cinema movies (3.5m–15m): let viewers enjoy the movie with well-spaced TV ad breaks before ending!
      raw = [Math.max(s + 16.0, 18.0), Math.max(s + 65.0, d * 0.48), Math.max(s + 120.0, d * 0.84)];
    } else {
      // Full feature-length movies (15m–95m): comfortable broadcast TV pacing all the way to the finale!
      raw = [
        Math.max(s + 18.0, 20.0),
        Math.max(s + 140.0, 180.0),
        Math.max(s + 320.0, d * 0.46),
        Math.max(s + 520.0, d * 0.85),
      ];
    }
    const valid: number[] = [];
    for (const c of raw) {
      if (c >= d - 2.5) continue;
      if (valid.length === 0 || c - valid[valid.length - 1] >= 8.0) {
        valid.push(Number(c.toFixed(2)));
      }
    }
    return valid;
  }, []);

  const activeTvAdProduct: LinkedStageProduct | null = useMemo(() => {
    const ad = tvAdCurrentCommercial || activePipCommercial;
    const lp = ad?.linkedProduct;
    if (!ad || !lp || !lp.title) return null;
    return {
      ...lp,
      id: String(lp.id || ad.id),
      title: String(lp.title),
      priceUsd: Number(lp.priceUsd ?? 29.99),
      imageUrl: String(lp.imageUrl || ad.coverUrl || ''),
      ctaText: String(lp.ctaText || 'Shop Now'),
      brand: String(lp.brand || 'VibeLoop · Sphera Bazaar'),
      sku: String(lp.sku || lp.id || 'BZR-TV-AD'),
      fromBusinessLinker: true,
    };
  }, [tvAdCurrentCommercial, activePipCommercial]);

  const finishTvMidRollAdBreak = useCallback(() => {
    if (tvAdVideoRef.current) {
      try { tvAdVideoRef.current.pause(); } catch {}
    }
    if (tvAdTagAudioRef.current) {
      try {
        tvAdTagAudioRef.current.pause();
        tvAdTagAudioRef.current.currentTime = 0;
      } catch {}
    }
    recordSmartAdEvent('complete', {
      kind: tvAdBreakKind,
      durationSec: Math.round(tvAdTotalMs / 1000),
      cfg: smartAdCfg,
    });
    tvAdMediaDrivenRef.current = false;
    tvAdPodQueueRef.current = [];
    tvAdPodIndexRef.current = 0;
    setPreBreakNoticeSec(null);
    setTvAdPhase('video');
    setTvAdBreakActive(false);
    setTvAdRemainingMs(15000);
    tvLastBreakEndedAtMsRef.current = Date.now();
    if (tvPendingNextIndexRef.current !== null) {
      const nextIdx = tvPendingNextIndexRef.current;
      tvPendingNextIndexRef.current = null;
      const nextClip = videos[nextIdx];
      if (nextClip?.id && !extractYouTubeId(nextClip.videoUrl)) {
        tvPreRollPlayedIdRef.current = nextClip.id;
      }
      setActiveIndex(nextIdx);
      setIsPlaying(true);
      return;
    }
    const el = feedVideoRef.current;
    const bg = ambientVideoRef.current;
    const vo = feedVoiceoverRef.current;
    if (el) {
      el.muted = isMuted;
      el.volume =
        current?.originalVolume != null && Number(current.originalVolume) > 0
          ? Math.min(1, Number(current.originalVolume))
          : 1;
      if (tvAdResumeTimeRef.current >= 0 && Math.abs(el.currentTime - tvAdResumeTimeRef.current) > 0.4) {
        try { el.currentTime = tvAdResumeTimeRef.current; } catch {}
      }
      if (isPlaying) {
        el.play().catch((err: any) => {
          if (err?.name === 'NotAllowedError') {
            autoMutedByBrowserRef.current = true;
            el.muted = true;
            setIsMuted(true);
            el.play().catch(() => {});
          }
        });
        bg?.play().catch(() => {});
        if (vo && current?.voiceoverUrl) {
          vo.muted = isMuted;
          vo.play().catch(() => {});
        }
      }
    }
    if (isPlaying) {
      ytLivePausedRef.current = false;
      sendYtCommand(isMuted ? 'mute' : 'unMute');
      sendYtCommand('playVideo');
      window.setTimeout(() => {
        sendYtCommand(isMuted ? 'mute' : 'unMute');
        sendYtCommand('playVideo');
      }, 280);
      window.setTimeout(() => {
        sendYtCommand('playVideo');
      }, 850);
    }
  }, [videos, isPlaying, isMuted, current?.originalVolume, current?.voiceoverUrl, sendYtCommand, tvAdBreakKind, tvAdTotalMs, smartAdCfg]);

  const beginTvAdOutroTag = useCallback(() => {
    // If the ad pod has more commercials remaining (up to maxAdsPerBreak <= 3, within 90s max break), play the next full commercial in the pod first!
    const nextPodIdx = tvAdPodIndexRef.current + 1;
    if (nextPodIdx < tvAdPodQueueRef.current.length) {
      const nextAd = tvAdPodQueueRef.current[nextPodIdx];
      tvAdPodIndexRef.current = nextPodIdx;
      const nextDurMs = Math.max(TV_MIDROLL_MIN_MS, Math.round(Number(nextAd.duration || 12) * 1000));
      tvAdServedSecInMovieRef.current += Math.round(nextDurMs / 1000);
      recordSmartAdEvent('impression', { kind: tvAdBreakKind, cfg: smartAdCfg });
      setTvAdCurrentCommercial(nextAd);
      setTvAdSlotLabel(`Ad ${nextPodIdx + 1} of ${tvAdPodQueueRef.current.length}`);
      setTvAdTotalMs(nextDurMs + 4800);
      setTvAdRemainingMs(nextDurMs + 4800);
      setTvAdPhase('video');
      return;
    }
    setTvAdPhase('outro_tag');
    setTvAdTotalMs(4800);
    setTvAdRemainingMs(4800);
  }, [tvAdBreakKind, smartAdCfg]);

  const triggerSmartAdBreak = useCallback(
    (kind: 'preroll' | 'midroll', customLabel?: string, spotCountOverride?: number) => {
      if (!current || pipCommercialPool.length === 0 || vlView !== 'for_you') return;
      if (smartAdCfg.subscriptionPlan === 'premium') return;
      const step = tvAdGlobalStepRef.current++;
      const pod = selectDynamicAdPod({
        pool: pipCommercialPool,
        currentMovie: current,
        kind,
        cfg: smartAdCfg,
        seedOffset: activeIndex * 3 + step,
        spotCountOverride:
          typeof spotCountOverride === 'number'
            ? spotCountOverride
            : resolveProgressiveAdCount(kind, null, Number(current?.duration || 0), {
                isYouTube: Boolean(extractYouTubeId(current?.videoUrl)),
                intervalMinutes: smartAdCfg.intervalMinutes,
              }),
      });
      if (pod.length === 0) return;

      tvAdWatchSecRef.current = 0;
      if (kind === 'midroll') {
        tvAdBreakCountForMovieRef.current += 1;
      }
      setPreBreakNoticeSec(null);

      const firstAd = pod[0];
      const firstMs = Math.max(12000, Math.round(Number(firstAd.duration || 12) * 1000));
      tvAdPodQueueRef.current = pod;
      tvAdPodIndexRef.current = 0;
      tvAdServedSecInMovieRef.current += Math.round(firstMs / 1000);
      recordSmartAdEvent('impression', { kind, cfg: smartAdCfg });

      const el = feedVideoRef.current;
      if (el) {
        tvAdResumeTimeRef.current = kind === 'preroll' ? 0 : el.currentTime;
        el.pause();
      } else {
        tvAdResumeTimeRef.current = 0;
      }
      sendYtCommand('pauseVideo', [], true);
      ambientVideoRef.current?.pause();
      feedVoiceoverRef.current?.pause();
      tvAdMediaDrivenRef.current = false;
      setPipRotationStep((s) => s + 1);
      setTvAdBreakKind(kind);
      setTvAdCurrentCommercial(firstAd);
      setTvAdSlotLabel(
        customLabel
          ? pod.length > 1
            ? `${customLabel} · Ad 1 of ${pod.length}`
            : customLabel
          : kind === 'preroll'
            ? pod.length > 1
              ? `Pre-Roll · Ad 1 of ${pod.length}`
              : 'Pre-Roll Sponsor'
            : pod.length > 1
              ? `Ad 1 of ${pod.length}`
              : 'Mid-Roll Sponsor'
      );
      setTvAdPhase('video');
      setTvAdTotalMs(firstMs + 4800);
      setTvAdRemainingMs(firstMs + 4800);
      setTvAdBreakActive(true);
    },
    [current, pipCommercialPool, vlView, activeIndex, smartAdCfg, sendYtCommand]
  );

  const handleHomeVideoEnded = useCallback(() => {
    const nextIdx = videos.length > 1 ? (activeIndex + 1) % videos.length : activeIndex;
    const isYtCurrent = Boolean(extractYouTubeId(current?.videoUrl));
    // YouTube videos ALWAYS start with an Opening Store Spotlight (0:00), so when auto-advancing to the next video we go straight into the next video's Opening Spotlight without stacking a closing break back-to-back!
    if (isYtCurrent && videos.length > 1) {
      setActiveIndex(nextIdx);
      setIsPlaying(true);
      return;
    }
    const knownDur =
      ytLiveRealDurRef.current > 1
        ? ytLiveRealDurRef.current
        : clipRealDurationSec > 1
          ? clipRealDurationSec
          : Number(current?.duration || 0);
    const closingSpots = resolveProgressiveAdCount('closing', null, knownDur);
    if (
      current?.id &&
      isCurrentMovieOrShow &&
      smartAdCfg.subscriptionPlan !== 'premium' &&
      pipCommercialPool.length > 0 &&
      closingSpots > 0 &&
      tvClosingAdPlayedIdRef.current !== current.id
    ) {
      tvClosingAdPlayedIdRef.current = current.id;
      if (videos.length > 1) {
        tvPendingNextIndexRef.current = nextIdx;
      }
      triggerSmartAdBreak('midroll', 'Closing Sponsor', closingSpots);
      return;
    }
    if (videos.length > 1) {
      setActiveIndex(nextIdx);
      setIsPlaying(true);
    }
  }, [
    videos.length,
    activeIndex,
    current?.id,
    current?.duration,
    clipRealDurationSec,
    isCurrentMovieOrShow,
    smartAdCfg.subscriptionPlan,
    pipCommercialPool.length,
    triggerSmartAdBreak,
  ]);

  const handleHomeVideoEndedRef = useRef(handleHomeVideoEnded);
  useEffect(() => {
    handleHomeVideoEndedRef.current = handleHomeVideoEnded;
  }, [handleHomeVideoEnded]);

  useEffect(() => {
    tvAdBreakActiveRef.current = tvAdBreakActive;
  }, [tvAdBreakActive]);

  // Reset mid-roll state cleanly whenever the user switches to a different movie/clip + trigger Pre-Roll before movie starts!
  useEffect(() => {
    if (tvAdBreakActive) {
      recordSmartAdEvent('abandon', { cfg: smartAdCfg });
    }
    tvAdMediaDrivenRef.current = false;
    tvAdPodQueueRef.current = [];
    tvAdPodIndexRef.current = 0;
    tvAdServedSecInMovieRef.current = 0;
    scenePrevLumaRef.current = -1;
    setPreBreakNoticeSec(null);
    setTvAdPhase('video');
    setTvAdBreakActive(false);
    setTvAdRemainingMs(15000);
    setClipRealDurationSec(0);
    tvAdFiredSlotsRef.current.clear();
    tvClosingAdPlayedIdRef.current = '';
    tvPendingNextIndexRef.current = null;
    tvAdWatchSecRef.current = 0;
    tvLastPlaybackSecRef.current = 0;
    tvLastBreakEndedAtMsRef.current = 0;
    ytLivePausedRef.current = false;
    ytLiveWatchSecRef.current = 0;
    ytLiveElapsedSecRef.current = 0;
    ytLiveRealDurRef.current = 0;
    ytLiveIsLiveRef.current = false;
    tvAdBreakCountForMovieRef.current = 0;
    tvAdResumeTimeRef.current = 0;
  }, [current?.id]);

  // Watch-Time & Retention Telemetry Tracker (records real watch duration & completion % when switching clips)
  const watchTelemetrySnapRef = useRef<{ video: any; startedAtMs: number; maxElapsedSec: number } | null>(null);
  useEffect(() => {
    if (watchTelemetrySnapRef.current && watchTelemetrySnapRef.current.video?.id !== current?.id) {
      const prev = watchTelemetrySnapRef.current;
      const wallSec = (Date.now() - prev.startedAtMs) / 1000;
      const effectiveWatchSec = Math.max(prev.maxElapsedSec, Math.min(wallSec, 180));
      recordViewerWatchTelemetry({
        video: prev.video,
        watchSeconds: effectiveWatchSec,
        durationSeconds: Number(prev.video?.duration || 25),
      });
    }
    if (current?.id && vlView === 'for_you') {
      watchTelemetrySnapRef.current = {
        video: current,
        startedAtMs: Date.now(),
        maxElapsedSec: 0,
      };
    }
  }, [current?.id, vlView]);

  useEffect(() => {
    if (watchTelemetrySnapRef.current && watchTelemetrySnapRef.current.video?.id === current?.id) {
      watchTelemetrySnapRef.current.maxElapsedSec = Math.max(
        watchTelemetrySnapRef.current.maxElapsedSec,
        clipElapsedSec
      );
    }
  }, [clipElapsedSec, current?.id]);

  // Guarantee native MP4 video auto-starts immediately when advancing to the next video in For You
  useEffect(() => {
    if (!current?.id || !current?.videoUrl || extractYouTubeId(current.videoUrl) || tvAdBreakActive || vlView !== 'for_you' || !isPlaying) {
      return;
    }
    const kick = () => {
      const el = feedVideoRef.current;
      if (!el || tvAdBreakActiveRef.current || !el.paused) return;
      el.play().catch((err: any) => {
        if (err?.name === 'NotAllowedError') {
          autoMutedByBrowserRef.current = true;
          el.muted = true;
          setIsMuted(true);
          el.play().catch(() => {});
        }
      });
    };
    kick();
    const t = window.setTimeout(kick, 180);
    return () => window.clearTimeout(t);
  }, [current?.id, current?.videoUrl, tvAdBreakActive, vlView, isPlaying]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Live YouTube IFrame API telemetry (`YT.Player` + `infoDelivery` + `onStateChange`)
  useEffect(() => {
    if (!current?.videoUrl || !extractYouTubeId(current.videoUrl) || vlView !== 'for_you') return;
    let unmuteAttemptsWithoutGesture = 0;
    return attachYouTubeTelemetryListener(
      () => ytIframeRef.current,
      (info) => {
        if (typeof info.isLive === 'boolean') {
          ytLiveIsLiveRef.current = info.isLive;
        }
        if (typeof info.errorCode === 'number' && !tvAdBreakActiveRef.current) {
          const failedId = String(current.id || '');
          const health = recordYouTubeEmbedFailure(failedId);
          if (!health.throttled) {
            reportUnavailableVideoToServer(failedId);
          }
          if (videos.length > 1) {
            // Find next playable video — and if YouTube is temporarily throttled in this browser, jump straight to a Native 1080p HD MP4 stream!
            let chosenIdx = -1;
            for (let step = 1; step < videos.length; step++) {
              const candIdx = (activeIndex + step) % videos.length;
              const cand = videos[candIdx];
              if (!cand || isSessionVideoUnavailable(cand.id)) continue;
              if (health.throttled && extractYouTubeId(cand.videoUrl)) continue;
              chosenIdx = candIdx;
              break;
            }
            if (chosenIdx < 0) {
              chosenIdx = (activeIndex + 1) % videos.length;
            }
            const nextVid = videos[chosenIdx];
            if (nextVid?.id) {
              // Skip back-to-back pre-roll when recovering from an unavailable YouTube video
              tvPreRollPlayedIdRef.current = nextVid.id;
            }
            setActiveIndex(chosenIdx);
            setIsPlaying(true);
          }
          return;
        }
        if (typeof info.duration === 'number' && info.duration > 1) {
          const prevDur = ytLiveRealDurRef.current;
          ytLiveRealDurRef.current = info.duration;
          if (Math.abs(info.duration - prevDur) > 0.5) {
            setClipRealDurationSec(info.duration);
          }
        }
        // Auto-heal silent YouTube playback when Sound On is expected, or truthfully flip to "Tap to Unmute" if browser blocked cold autoplay!
        const ytReportedSilent =
          info.muted === true || (typeof info.volume === 'number' && info.volume <= 0);
        if (!tvAdBreakActiveRef.current && ytReportedSilent && !isMutedRef.current) {
          const hasStickyGesture =
            userInteractedRef.current || Boolean((navigator as any)?.userActivation?.hasBeenActive);
          if (hasStickyGesture) {
            sendYouTubePlayerCommand(ytIframeRef.current, 'unMute');
          } else if (unmuteAttemptsWithoutGesture < 1) {
            unmuteAttemptsWithoutGesture += 1;
            sendYouTubePlayerCommand(ytIframeRef.current, 'unMute');
          } else {
            autoMutedByBrowserRef.current = true;
            setIsMuted(true);
          }
        }
        if (typeof info.playerState === 'number') {
          if (tvAdBreakActiveRef.current) {
            if (info.playerState === 0 && autoAdvanceNext && videos.length > 1) {
              tvPendingNextIndexRef.current = (activeIndex + 1) % videos.length;
            }
            return;
          }
          if (info.playerState === 1 || info.playerState === 3) {
            ytLivePausedRef.current = false;
          } else if (info.playerState === 2 || info.playerState === 0) {
            ytLivePausedRef.current = true;
          }
          if (info.playerState === 0) {
            handleHomeVideoEndedRef.current();
          }
        }
        if (typeof info.currentTime === 'number' && !tvAdBreakActiveRef.current) {
          ytLiveWatchSecRef.current = info.currentTime;
          setClipElapsedSec((prev) => (Math.abs(info.currentTime! - prev) >= 0.9 ? info.currentTime! : prev));
        }
      }
    );
  }, [current?.id, current?.videoUrl, vlView, autoAdvanceNext, videos.length, activeIndex, Boolean(tvAdBreakActive && tvAdBreakKind === 'preroll')]);

  const isCurrentYouTube = Boolean(extractYouTubeId(current?.videoUrl));
  const willRunPreRollForCurrent = Boolean(
    current?.id &&
      current?.videoUrl &&
      vlView === 'for_you' &&
      isCurrentMovieOrShow &&
      smartAdCfg.subscriptionPlan !== 'premium' &&
      (isCurrentYouTube || smartAdCfg.preRollEnabled) &&
      tvPreRollPlayedIdRef.current !== current.id &&
      pipCommercialPool.length > 0
  );

  // Pre-Roll Store Spotlight: ALWAYS start YouTube videos (and enabled movies) with a VibeLoop & Sphera Bazaar product advert!
  useEffect(() => {
    if (!current?.id || !current?.videoUrl || vlView !== 'for_you' || !isPlaying) return;
    if (!isCurrentMovieOrShow) return;
    if (smartAdCfg.subscriptionPlan === 'premium') return;
    if (!isCurrentYouTube && !smartAdCfg.preRollEnabled) return;
    if (tvPreRollPlayedIdRef.current === current.id) return;
    if (pipCommercialPool.length === 0) return;

    tvPreRollPlayedIdRef.current = current.id;
    triggerSmartAdBreak('preroll', 'Store Spotlight', 1);
  }, [
    current?.id,
    current?.videoUrl,
    vlView,
    isPlaying,
    isCurrentMovieOrShow,
    isCurrentYouTube,
    smartAdCfg.subscriptionPlan,
    smartAdCfg.preRollEnabled,
    pipCommercialPool.length,
    triggerSmartAdBreak,
  ]);

  // Pause & clear active TV Ad Break if user leaves For You view
  useEffect(() => {
    if (vlView !== 'for_you' && tvAdBreakActive) {
      setTvAdBreakActive(false);
      setTvAdPhase('video');
    }
  }, [vlView, tvAdBreakActive]);

  // Sync mute & play/pause state cleanly to embedded YouTube 2020s movies + drive mid-roll TV cues on YouTube streams
  useEffect(() => {
    if (!current?.videoUrl || !extractYouTubeId(current.videoUrl)) return;
    sendYtCommand(isMuted ? 'mute' : 'unMute');
  }, [current?.id, current?.videoUrl, isMuted, sendYtCommand]);

  useEffect(() => {
    if (!current?.videoUrl || !extractYouTubeId(current.videoUrl)) return;
    const holdForAd = tvAdBreakActive || willRunPreRollForCurrent;
    if (isPlaying && !holdForAd && vlView === 'for_you') {
      sendYtCommand(isMuted ? 'mute' : 'unMute');
      sendYtCommand('playVideo');
      return;
    }
    sendYtCommand('pauseVideo');
    if (!holdForAd) return;
    // Keep YouTube iframe strictly paused while our VibeLoop & Bazaar spotlight is playing (even if YouTube iframe finishes booting during Pre-Roll!)
    const holdPause = window.setInterval(() => {
      sendYtCommand('pauseVideo');
    }, 350);
    return () => window.clearInterval(holdPause);
  }, [current?.id, current?.videoUrl, isPlaying, isMuted, tvAdBreakActive, willRunPreRollForCurrent, vlView, sendYtCommand]);

  // Smart 10-Minute & Adaptive Mid-Roll Engine (15m -> 7m · 20m/1h/2h/3h/20h -> every 10m · Pause -> VibeLoop Advert -> Continue on BOTH Native MP4 & YouTube!)
  useEffect(() => {
    if (!current?.videoUrl || !isPlaying || tvAdBreakActive || Boolean(quickBuyProduct) || vlView !== 'for_you') return;
    const isYt = Boolean(extractYouTubeId(current.videoUrl));

    const watchClock = window.setInterval(() => {
      let currentPosSec = 0;
      let totalDur = 600;

      if (isYt) {
        if (ytLivePausedRef.current) return;
        ytLiveWatchSecRef.current += 0.5;
        ytLiveElapsedSecRef.current += 0.5;
        currentPosSec = ytLiveWatchSecRef.current;
        if (
          !ytLiveIsLiveRef.current &&
          ytLiveElapsedSecRef.current < 15 &&
          ytLiveRealDurRef.current > 3600 &&
          ytLiveRealDurRef.current - currentPosSec < 15
        ) {
          ytLiveIsLiveRef.current = true;
        }
        if (!ytLiveIsLiveRef.current) {
          if (
            !autoAdvanceNext &&
            isCurrentMovieOrShow &&
            smartAdCfg.subscriptionPlan !== 'premium' &&
            ytLiveRealDurRef.current > 10 &&
            tvClosingAdPlayedIdRef.current !== current.id &&
            isEnteringClosingAdWindow(currentPosSec, ytLiveRealDurRef.current)
          ) {
            tvClosingAdPlayedIdRef.current = current.id;
            const closingSpots = resolveProgressiveAdCount('closing', null, ytLiveRealDurRef.current);
            if (closingSpots > 0) {
              if (autoAdvanceNext && videos.length > 1) {
                tvPendingNextIndexRef.current = (activeIndex + 1) % videos.length;
              }
              triggerSmartAdBreak('midroll', 'Closing Sponsor', closingSpots);
              return;
            }
          }
          if (ytLiveRealDurRef.current > 10 && currentPosSec >= ytLiveRealDurRef.current - 0.25) {
            ytLivePausedRef.current = true;
            handleHomeVideoEndedRef.current();
            return;
          }
        }
        if (ytLiveIsLiveRef.current) {
          currentPosSec = ytLiveElapsedSecRef.current;
          totalDur = resolveEffectiveEmbedDurationSec(0, 3600, currentPosSec);
        } else {
          totalDur = resolveEffectiveEmbedDurationSec(
            ytLiveRealDurRef.current,
            Number(current.duration || 0),
            currentPosSec
          );
        }
        setClipElapsedSec(currentPosSec);
        setProgressPct(Math.min(100, (currentPosSec / Math.max(15, totalDur)) * 100));
      } else {
        const vEl = feedVideoRef.current;
        if (!vEl || vEl.paused || vEl.readyState < 2) return;
        currentPosSec = vEl.currentTime;
        const realNativeDur =
          Number.isFinite(vEl.duration) && vEl.duration > 0.5 ? vEl.duration : 0;
        if (
          isCurrentMovieOrShow &&
          smartAdCfg.subscriptionPlan !== 'premium' &&
          realNativeDur > 10 &&
          tvClosingAdPlayedIdRef.current !== current.id &&
          isEnteringClosingAdWindow(currentPosSec, realNativeDur)
        ) {
          tvClosingAdPlayedIdRef.current = current.id;
          const closingSpots = resolveProgressiveAdCount('closing', null, realNativeDur);
          if (closingSpots > 0) {
            if (autoAdvanceNext && videos.length > 1) {
              tvPendingNextIndexRef.current = (activeIndex + 1) % videos.length;
            }
            triggerSmartAdBreak('midroll', 'Closing Sponsor', closingSpots);
            return;
          }
        }
        totalDur = Math.max(
          15,
          Number(
            realNativeDur > 0.5
              ? realNativeDur
              : clipRealDurationSec > 0.5
                ? clipRealDurationSec
                : current.duration || 600
          )
        );
      }

      if (totalDur < 90 || !isCurrentMovieOrShow || smartAdCfg.subscriptionPlan === 'premium') return;

      const scheduleSec = computeSmartMidRollScheduleSec(totalDur, smartAdCfg, { isYouTube: isYt });
      const prevSec = tvLastPlaybackSecRef.current;
      tvLastPlaybackSecRef.current = currentPosSec;

      const decision = evaluateMidRollCue({
        currentTimeSec: currentPosSec,
        durationSec: totalDur,
        scheduleSec,
        completedCues: tvAdFiredSlotsRef.current,
        preloadLeadSec: smartAdCfg.preloadLeadSeconds || 30,
        lastPlaybackSec: prevSec,
        msSinceLastBreak:
          tvLastBreakEndedAtMsRef.current > 0
            ? Date.now() - tvLastBreakEndedAtMsRef.current
            : Number.MAX_SAFE_INTEGER,
        seekCatchUpCooldownSec: smartAdCfg.seekCatchUpCooldownSec ?? 15,
      });

      for (const sk of decision.skippedCues) {
        tvAdFiredSlotsRef.current.add(sk);
      }

      if (
        smartAdCfg.preBreakCountdownEnabled &&
        decision.secondsUntilCue !== null &&
        decision.secondsUntilCue > 0 &&
        decision.secondsUntilCue <= 5
      ) {
        setPreBreakNoticeSec(Math.max(1, Math.ceil(decision.secondsUntilCue)));
      } else {
        setPreBreakNoticeSec((prev) => (prev !== null ? null : prev));
      }

      if (decision.action === 'trigger' && decision.cueSec !== null) {
        const naturalCut =
          !isYt && smartAdCfg.sceneDetectionEnabled
            ? detectNaturalSceneTransition(feedVideoRef.current, scenePrevLumaRef)
            : false;
        if (isYt || naturalCut || currentPosSec >= decision.cueSec + (smartAdCfg.sceneDetectionEnabled ? 4 : 0)) {
          tvAdFiredSlotsRef.current.add(decision.cueSec);
          const count = resolveProgressiveAdCount('midroll', decision.cueSec, totalDur, {
            isYouTube: isYt,
            intervalMinutes: smartAdCfg.intervalMinutes,
          });
          triggerSmartAdBreak(
            'midroll',
            `${Math.round(decision.cueSec / 60) === 60 ? '1-Hour' : `${Math.round(decision.cueSec / 60)}-Min`} Store Spotlight`,
            count
          );
        }
      }
    }, 500);
    return () => window.clearInterval(watchClock);
  }, [
    current?.id,
    current?.videoUrl,
    current?.duration,
    clipRealDurationSec,
    isPlaying,
    tvAdBreakActive,
    quickBuyProduct,
    vlView,
    isCurrentMovieOrShow,
    smartAdCfg,
    triggerSmartAdBreak,
  ]);

  // Full-Advert Broadcast TV Playback Sync:
  // Phase 1 ('video'): Plays 100% full length of the product advert MP4 from 0:00 to `onEnded` (never cuts off early!)
  // Phase 2 ('outro_tag'): Plays the broadcast voiceover & slate announcing viewers can get it from VibeLoop & Sphera Bazaar, then resumes movie!
  useEffect(() => {
    if (!tvAdBreakActive) return;
    const drawerOpen = Boolean(quickBuyProduct);

    if (tvAdPhase === 'outro_tag') {
      const tagAudio = tvAdTagAudioRef.current;
      if (tagAudio) {
        tagAudio.volume = 1;
        tagAudio.muted = isMuted;
        if (isPlaying && !drawerOpen && vlView === 'for_you') {
          tagAudio.play().catch((err: any) => {
            if (err?.name === 'NotAllowedError') {
              autoMutedByBrowserRef.current = true;
              tagAudio.muted = true;
              setIsMuted(true);
              tagAudio.play().catch(() => {});
            }
          });
        } else {
          tagAudio.pause();
        }
      }
      if (!isPlaying || drawerOpen || vlView !== 'for_you') return;
      const tagTimer = window.setInterval(() => {
        const aNow = tvAdTagAudioRef.current;
        if (aNow && Number.isFinite(aNow.duration) && aNow.duration > 0.5) {
          const fullTagMs = Math.round(aNow.duration * 1000);
          const curTagMs = Math.round(aNow.currentTime * 1000);
          setTvAdTotalMs(fullTagMs);
          setTvAdRemainingMs(Math.max(0, fullTagMs - curTagMs));
          if (aNow.ended) {
            window.clearInterval(tagTimer);
            finishTvMidRollAdBreak();
          }
          return;
        }
        setTvAdRemainingMs((prev) => {
          const next = prev - 250;
          if (next <= 0) {
            window.clearInterval(tagTimer);
            finishTvMidRollAdBreak();
            return 0;
          }
          return next;
        });
      }, 250);
      return () => window.clearInterval(tagTimer);
    }

    const adEl = tvAdVideoRef.current;
    if (adEl) {
      adEl.volume = 1;
      adEl.muted = isMuted;
      if (isPlaying && !drawerOpen && vlView === 'for_you') {
        adEl.play().catch((err: any) => {
          if (err?.name === 'NotAllowedError') {
            autoMutedByBrowserRef.current = true;
            adEl.muted = true;
            setIsMuted(true);
            adEl.play().catch(() => {});
          }
        });
      } else {
        adEl.pause();
      }
    }
    if (!isPlaying || drawerOpen || vlView !== 'for_you') return;
    const timer = window.setInterval(() => {
      const elNow = tvAdVideoRef.current;
      // When the <video> advert has real duration, let 100% of the full advert play to `onEnded`, then run the VibeLoop & Sphera Bazaar tag!
      if (elNow && Number.isFinite(elNow.duration) && elNow.duration > 0.5) {
        const fullVideoMs = Math.max(TV_MIDROLL_MIN_MS, Math.round(elNow.duration * 1000));
        const curMs = Math.round(elNow.currentTime * 1000);
        const nextTotal = fullVideoMs + 4800;
        const nextRem = Math.max(4800, fullVideoMs - curMs + 4800);
        setTvAdTotalMs((prev) => (prev === nextTotal ? prev : nextTotal));
        setTvAdRemainingMs((prev) => (Math.abs(prev - nextRem) >= 350 ? nextRem : prev));
        if (elNow.ended) {
          window.clearInterval(timer);
          beginTvAdOutroTag();
        }
        return;
      }
      // Generous fallback countdown only if video metadata hasn't arrived yet
      setTvAdRemainingMs((prev) => {
        const next = prev - 500;
        if (next <= 4800) {
          window.clearInterval(timer);
          beginTvAdOutroTag();
          return 4800;
        }
        return next;
      });
    }, 500);
    const stopAdWatchdog = attachVideoFreezeWatchdog(() => tvAdVideoRef.current, {
      shouldBePlaying: () =>
        tvAdBreakActiveRef.current && tvAdPhase === 'video' && isPlaying && !drawerOpen && vlView === 'for_you',
      onUnrecoverableStall: () => {
        window.clearInterval(timer);
        beginTvAdOutroTag();
      },
    });
    return () => {
      window.clearInterval(timer);
      stopAdWatchdog();
    };
  }, [tvAdBreakActive, tvAdPhase, isPlaying, isMuted, quickBuyProduct, vlView, beginTvAdOutroTag, finishTvMidRollAdBreak]);

  // Freeze & Stall Auto-Recovery Watchdog for the main For You HTML5 <video> player
  useEffect(() => {
    if (vlView !== 'for_you' || !isPlaying || tvAdBreakActive || !current?.videoUrl || extractYouTubeId(current.videoUrl)) {
      return;
    }
    return attachVideoFreezeWatchdog(() => feedVideoRef.current, {
      shouldBePlaying: () =>
        vlView === 'for_you' && isPlaying && !tvAdBreakActiveRef.current && !Boolean(quickBuyProduct),
      onUnrecoverableStall: () => {
        const el = feedVideoRef.current;
        if (el && Number.isFinite(el.duration) && el.duration > 1 && el.currentTime >= el.duration - 1.2) {
          if (autoAdvanceNext && videos.length > 1) {
            handleHomeVideoEnded();
            return;
          }
        }
        try {
          el?.load();
          el?.play().catch(() => {});
        } catch {}
      },
    });
  }, [vlView, isPlaying, tvAdBreakActive, current?.id, current?.videoUrl, quickBuyProduct, autoAdvanceNext, videos.length, handleHomeVideoEnded]);

  // Live In-Video Shoppable Product resolved from video's exact Bazaar linkedProduct, synced corner VL Market commercial (on movies), VL Business Linker, OR curated catalog
  const activeStageLinkedProduct: LinkedStageProduct | null = useMemo(() => {
    if (!current) return null;
    const embeddedProduct = (current as any).linkedProduct;
    if (embeddedProduct && embeddedProduct.title) {
      return {
        id: String(embeddedProduct.id || current.id),
        title: String(embeddedProduct.title),
        priceUsd: Number(embeddedProduct.priceUsd || 29.99),
        imageUrl: String(embeddedProduct.imageUrl || current.coverUrl || CURATED_MARKET_STUDIO_PRODUCTS[0]?.imageUrl || ''),
        ctaText: String(embeddedProduct.ctaText || 'Quick Buy'),
        brand: String(embeddedProduct.brand || 'SPHERA-BAZAAR'),
        sku: String(embeddedProduct.sku || embeddedProduct.id || 'BZR-LIVE'),
        fromBusinessLinker: true,
      };
    }
    if (activeTvAdProduct && isCurrentMovieOrShow) {
      return activeTvAdProduct;
    }
    if (activePipProduct) {
      return activePipProduct;
    }
    const directLink = bizProductLinks.find(
      (lnk) =>
        lnk.videoId === current.id ||
        String(lnk.creatorHandle || '').replace(/^@+/, '').toLowerCase() ===
          String(current.creatorUsername || '').toLowerCase()
    );
    if (directLink) {
      return {
        id: directLink.productId || directLink.id,
        title: directLink.productTitle || 'SPHERA-BAZAAR Studio Gear',
        priceUsd: Number(directLink.productPrice || 79),
        imageUrl:
          directLink.productImage ||
          CURATED_MARKET_STUDIO_PRODUCTS[0].imageUrl,
        ctaText: directLink.ctaText || 'Quick Buy',
        brand: 'SPHERA-BAZAAR',
        sku: 'VL-LINKED',
        fromBusinessLinker: true,
      };
    }
    if (CURATED_MARKET_STUDIO_PRODUCTS.length === 0) return null;
    const cap = String(current.caption || '').toLowerCase();
    const matched =
      CURATED_MARKET_STUDIO_PRODUCTS.find((p) => {
        if (/mic|podcast|audio|voice|sound/.test(cap) && p.category === 'Podcast Audio') return true;
        if (/camera|vlog|gimbal|lens|4k/.test(cap) && p.category === 'Cameras & Optics') return true;
        if (/live|stream|switch|broadcast|tv/.test(cap) && p.category === 'Live Broadcast') return true;
        if (/light|desk|studio|setup/.test(cap) && p.category === 'Creator Gear') return true;
        return false;
      }) || CURATED_MARKET_STUDIO_PRODUCTS[activeIndex % CURATED_MARKET_STUDIO_PRODUCTS.length];
    return {
      id: matched.id,
      title: matched.title,
      priceUsd: matched.priceUsd,
      imageUrl: matched.imageUrl,
      ctaText: 'Quick Buy',
      brand: matched.brand,
      sku: matched.sku,
    };
  }, [activeIndex, activePipProduct, bizProductLinks, current]);

  const trackedImpressionIdsRef = useRef<Set<string>>(new Set());
  const trackedWatchedIdsRef = useRef<Set<string>>(new Set());

  // Track commercial impressions (after 1.5s) and watched clips (after 3s) for CTR analytics & session freshness
  useEffect(() => {
    if (!current?.id || vlView !== 'for_you') return;
    const vidId = current.id;
    const prod = activeStageLinkedProduct;

    const impTimer =
      prod && !trackedImpressionIdsRef.current.has(vidId)
        ? window.setTimeout(() => {
            trackedImpressionIdsRef.current.add(vidId);
            fetch('/api/v1/analytics', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              keepalive: true,
              body: JSON.stringify({
                action: 'track_commerce_event',
                eventType: 'impression',
                videoId: vidId,
                productId: prod.id,
                productTitle: prod.title,
                priceUsd: prod.priceUsd,
                brand: prod.brand,
              }),
            }).catch(() => {});
          }, 1500)
        : null;

    const watchTimer = !trackedWatchedIdsRef.current.has(vidId)
      ? window.setTimeout(() => {
          trackedWatchedIdsRef.current.add(vidId);
          try {
            const raw = localStorage.getItem('vl_watched_clips_v1');
            const list: string[] = raw ? JSON.parse(raw) : [];
            const next = [vidId, ...list.filter((id) => id !== vidId)].slice(0, 120);
            localStorage.setItem('vl_watched_clips_v1', JSON.stringify(next));
          } catch {}
        }, 3000)
      : null;

    return () => {
      if (impTimer !== null) window.clearTimeout(impTimer);
      if (watchTimer !== null) window.clearTimeout(watchTimer);
    };
  }, [current?.id, activeStageLinkedProduct, vlView]);

  // Direct customer straight to the specific product in VL Market (opens exact Product Detail & Buy panel)
  const openProductInMarket = useCallback((prod: LinkedStageProduct) => {
    // Track Quick Buy click CTR & boost clicked product category keywords for session personalization
    try {
      fetch('/api/v1/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          action: 'track_commerce_event',
          eventType: 'quick_buy_click',
          videoId: activeVideoIdRef.current || '',
          productId: prod.id || '',
          productTitle: prod.title || '',
          priceUsd: prod.priceUsd || 0,
          brand: prod.brand || 'SPHERA-BAZAAR',
        }),
      }).catch(() => {});

      const affRaw = localStorage.getItem('vl_session_affinity_v1');
      const aff: Record<string, number> = affRaw ? JSON.parse(affRaw) : {};
      const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'pack', 'set', 'bazaar', 'sphera', 'chai', 'india', 'indian', 'diaspora', 'loka', 'masala']);
      const tokens = `${prod.title || ''} ${prod.brand || ''}`
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 4 && !stopWords.has(w))
        .slice(0, 6);
      for (const t of tokens) {
        aff[t] = Math.min(10, Number(aff[t] || 0) + 2);
      }
      localStorage.setItem('vl_session_affinity_v1', JSON.stringify(aff));
    } catch {}

    const pillar = resolveAdPillar(prod);
    if (pillar === 'bazaar_eat' || pillar === 'music_books') {
      setQuickBuyProduct(null);
      routeUniversalAdDestination(prod, {
        onSelectView: (v: VlViewMode) => setVlView(v),
      });
      return;
    }

    const focusPayload = {
      productId: prod.id || '',
      productTitle: prod.title || '',
      query: prod.title || '',
      priceUsd: Number(prod.priceUsd || 0),
      imageUrl: prod.imageUrl || '',
      brand: prod.brand || 'SPHERA-BAZAAR',
      sku: prod.sku || prod.id || 'BZR-LIVE',
    };
    try {
      sessionStorage.setItem('vl_pending_market_focus', JSON.stringify(focusPayload));
    } catch {}
    setQuickBuyProduct(null);
    setVlView('market');
    setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('vl:market-quick-search', { detail: focusPayload })
      );
    }, 80);
  }, []);

  // Auto-Linked Multi-Part Series ("Next Part ▶"): finds the next clip from the same creator
  const creatorNextPartIdx = useMemo(() => {
    if (!current || videos.length < 2) return -1;
    const uname = String(current.creatorUsername || '').toLowerCase();
    for (let offset = 1; offset < videos.length; offset++) {
      const idx = (activeIndex + offset) % videos.length;
      if (String(videos[idx]?.creatorUsername || '').toLowerCase() === uname && videos[idx]?.id !== current.id) {
        return idx;
      }
    }
    return -1;
  }, [activeIndex, current, videos]);

  const applyFeedTunerRanking = useCallback((nextPrefs: FeedTunerPrefs) => {
    setFeedTunerPrefs(nextPrefs);
    try {
      localStorage.setItem('vl_feed_tuner_v1', JSON.stringify(nextPrefs));
    } catch {}
    setVideos((prev) => {
      if (prev.length < 2) return prev;
      const scoreVideo = (v: any) => {
        const txt = `${v.caption || ''} ${v.creatorDisplayName || ''} ${(v.hashtags || []).join(' ')}`.toLowerCase();
        let sc = 0;
        if (/tech|ai|code|build|dev|cloud|cyber/.test(txt)) sc += nextPrefs.topicWeights.tech * 20;
        if (/shop|deal|gear|mic|camera|market|bazaar|setup|unbox/.test(txt)) sc += nextPrefs.topicWeights.shoppable * 20;
        if (/music|audio|beat|song|podcast|sound|dance/.test(txt)) sc += nextPrefs.topicWeights.music * 20;
        if (/learn|step|guide|tip|tutorial|how|lesson|explain/.test(txt)) sc += nextPrefs.topicWeights.education * 20;
        if (/live|tv|news|briefing|interview|broadcast/.test(txt)) sc += nextPrefs.topicWeights.live * 20;
        if (nextPrefs.freshCreatorsFirst) {
          sc += Math.max(0, 10 - Math.min(10, Number(v.likesCount || 0) / 5));
        }
        if (nextPrefs.verifiedOriginalsOnly && Number(v.vlrScore || 85) >= 85) {
          sc += 18;
        }
        return sc;
      };
      return [...prev].sort((a, b) => scoreVideo(b) - scoreVideo(a));
    });
    setActiveIndex(0);
  }, []);

  const broadcastCoWatchState = useCallback(
    (opts: { isPlaying?: boolean; currentTime?: number; burstEmoji?: string; videoId?: string }) => {
      if (!coWatchActive && !showWatchTogether) return;
      const vidId = opts.videoId || activeVideoIdRef.current || '';
      const payload = opts.burstEmoji
        ? {
            action: 'burst',
            room: coWatchRoomCode,
            peer: coWatchPeerIdRef.current,
            emoji: opts.burstEmoji,
            videoId: vidId,
          }
        : {
            action: 'sync_state',
            room: coWatchRoomCode,
            peer: coWatchPeerIdRef.current,
            videoId: vidId,
            isPlaying: typeof opts.isPlaying === 'boolean' ? opts.isPlaying : undefined,
            currentTime: typeof opts.currentTime === 'number' ? opts.currentTime : undefined,
          };
      fetch('/api/v1/cowatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (typeof d?.viewersCount === 'number') {
            setCoWatchViewersCount(d.viewersCount);
          }
        })
        .catch(() => {});
    },
    [coWatchActive, showWatchTogether, coWatchRoomCode]
  );

  // Activate & broadcast room immediately when user opens Watch Together modal
  useEffect(() => {
    if (!showWatchTogether) return;
    setCoWatchActive(true);
    const el = feedVideoRef.current;
    broadcastCoWatchState({
      videoId: activeVideoIdRef.current || '',
      isPlaying,
      currentTime: el ? el.currentTime : clipElapsedSec,
    });
  }, [showWatchTogether]);

  // Real-time multi-device Co-Watch polling (presence, play/pause/seek sync, emoji bursts)
  useEffect(() => {
    if (!coWatchActive) return;
    let alive = true;
    const pollRoom = () => {
      const peer = coWatchPeerIdRef.current;
      const vid = activeVideoIdRef.current || '';
      fetch(
        `/api/v1/cowatch?room=${encodeURIComponent(coWatchRoomCode)}&peer=${encodeURIComponent(peer)}&videoId=${encodeURIComponent(vid)}`,
        { cache: 'no-store' }
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!alive || !d?.ok) return;
          const count = Math.max(1, Number(d.viewersCount || 1));
          setCoWatchViewersCount(count);
          if (count > 1) {
            setCoWatchSyncedBanner(`👥 Co-Watch #${coWatchRoomCode} · ${count} Live`);
          }
          // Apply remote playback state if another peer updated it
          if (d.updatedBy && d.updatedBy !== peer && Number(d.updatedAt || 0) > coWatchLastRemoteTsRef.current) {
            coWatchLastRemoteTsRef.current = Number(d.updatedAt);
            const el = feedVideoRef.current;
            if (typeof d.isPlaying === 'boolean') {
              setIsPlaying(d.isPlaying);
              if (el) {
                if (d.isPlaying) el.play().catch(() => {});
                else el.pause();
              }
            }
            if (el && typeof d.currentTime === 'number' && Number.isFinite(d.currentTime)) {
              if (Math.abs(el.currentTime - d.currentTime) > 1.8) {
                el.currentTime = d.currentTime;
                setClipElapsedSec(d.currentTime);
              }
            }
          }
          // Replay unseen live emoji bursts from other peers
          if (Array.isArray(d.bursts)) {
            for (const b of d.bursts) {
              if (!b?.id || coWatchSeenBurstsRef.current.has(b.id)) continue;
              coWatchSeenBurstsRef.current.add(b.id);
              if (b.fromPeer !== peer && b.emoji) {
                handleTriggerVlreact(b.emoji);
              }
            }
          }
        })
        .catch(() => {});
    };
    pollRoom();
    const timer = setInterval(pollRoom, 2200);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [coWatchActive, coWatchRoomCode]);

  const seekVideoToSec = useCallback((sec: number, showToastLabel?: string) => {
    if (tvAdBreakActive) return;
    const el = feedVideoRef.current;
    if (!el) return;
    const maxDur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 60;
    const clamped = Math.max(0, Math.min(maxDur - 0.15, sec));
    el.currentTime = clamped;
    setClipElapsedSec(clamped);
    setProgressPct(Math.min(100, (clamped / Math.max(0.5, maxDur)) * 100));
    if (!isPlaying) {
      setIsPlaying(true);
      el.play().catch(() => {});
    }
    broadcastCoWatchState({ isPlaying: true, currentTime: clamped });
    if (showToastLabel) {
      setSeekOverlayHint(showToastLabel);
      setTimeout(() => setSeekOverlayHint(null), 650);
    }
  }, [isPlaying, broadcastCoWatchState, tvAdBreakActive]);

  const seekRelativeSec = useCallback((deltaSec: number) => {
    const el = feedVideoRef.current;
    if (!el) return;
    seekVideoToSec(
      el.currentTime + deltaSec,
      deltaSec < 0 ? `⏪ ${deltaSec}s` : `+${deltaSec}s ⏩`
    );
  }, [seekVideoToSec]);

  const useTvStage = stageFormat !== 'phone_9_16';

  const uniqueCreatorRings = useMemo(() => {
    // 25 verified, natural-daylight candid real human portraits (0 neon/monochrome AI-looking studio shots, 0 duplicates!)
    const REAL_DAYLIGHT_HUMAN_PORTRAITS = [
      'https://images.unsplash.com/photo-1531384441138-2736e62e0919?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1534751516642-a1af1ef26a56?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1554151228-14d9def656e4?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1542909168-82c3e7fdca5c?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1507591064344-4c6ce005b128?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
      'https://images.unsplash.com/photo-1552058544-f2b08422138a?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    ];
    const RETIRED_NEON_IDS = [
      '1534528741775-53994a69daeb',
      '1517841905240-472988babdf9',
      '1539571696357-5a69c17a67c6',
      '1524504388940-b1c1722653e1',
    ];
    const EXTRA_COMMUNITY_HUMANS = [
      { username: 'kwame_mensah', displayName: 'Kwame Mensah' },
      { username: 'amara.okafor', displayName: 'Amara Okafor' },
      { username: 'david_chen', displayName: 'David Chen' },
      { username: 'elena.rossi', displayName: 'Elena Rossi' },
      { username: 'marcus_cole', displayName: 'Marcus Cole' },
      { username: 'sophia.bennett', displayName: 'Sophia Bennett' },
      { username: 'kofi_asante', displayName: 'Kofi Asante' },
      { username: 'nia.williams', displayName: 'Nia Williams' },
      { username: 'lucas_silva', displayName: 'Lucas Silva' },
      { username: 'priya.patel', displayName: 'Priya Patel' },
      { username: 'daniel_osei', displayName: 'Daniel Osei' },
      { username: 'hannah.brooks', displayName: 'Hannah Brooks' },
      { username: 'omar_hassan', displayName: 'Omar Hassan' },
      { username: 'chloe.dubois', displayName: 'Chloe Dubois' },
      { username: 'samuel_boateng', displayName: 'Samuel Boateng' },
      { username: 'grace.kim', displayName: 'Grace Kim' },
    ];
    const FALLBACK_COLORS = ['#21C9B7', '#7466F5', '#F43F5E', '#A3E635', '#22D3EE', '#F59E0B', '#EC4899', '#8B5CF6'];

    const photoIdentityKey = (url: string) => {
      const m = url.match(/photo-([0-9a-zA-Z-]+)/);
      return m ? m[1] : url.split('?')[0];
    };
    const isRetiredPhoto = (url?: string | null) => {
      if (!url) return true;
      return RETIRED_NEON_IDS.some((id) => url.includes(id));
    };

    const upgradePortraitTo400Hd = (url: string): string => {
      if (!url.includes('images.unsplash.com/photo-')) return url;
      const base = url.split('?')[0];
      return `${base}?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92`;
    };

    const usedPhotoKeys = new Set<string>();
    const claimUniqueHumanPhoto = (preferredUrl: string | null | undefined, seedHash: number): string => {
      if (preferredUrl && !isRetiredPhoto(preferredUrl)) {
        const hdPreferred = upgradePortraitTo400Hd(preferredUrl);
        const pKey = photoIdentityKey(hdPreferred);
        if (!usedPhotoKeys.has(pKey)) {
          usedPhotoKeys.add(pKey);
          return hdPreferred;
        }
      }
      for (let offset = 0; offset < REAL_DAYLIGHT_HUMAN_PORTRAITS.length; offset++) {
        const candidate = REAL_DAYLIGHT_HUMAN_PORTRAITS[(seedHash + offset) % REAL_DAYLIGHT_HUMAN_PORTRAITS.length];
        const cKey = photoIdentityKey(candidate);
        if (!usedPhotoKeys.has(cKey)) {
          usedPhotoKeys.add(cKey);
          return candidate;
        }
      }
      return REAL_DAYLIGHT_HUMAN_PORTRAITS[seedHash % REAL_DAYLIGHT_HUMAN_PORTRAITS.length];
    };

    const map = new Map<
      string,
      {
        username: string;
        displayName: string;
        avatarUrl: string;
        fallbackAvatarUrl: string;
        avatarColor: string;
        indices: number[];
      }
    >();

    videos.forEach((v, idx) => {
      const uname = String(v?.creatorUsername || 'creator');
      if (/^st_\d+/i.test(uname) || /^stress\s+\d+$/i.test(String(v?.caption || '').trim())) {
        return;
      }
      const existing = map.get(uname);
      if (existing) {
        existing.indices.push(idx);
      } else {
        let hash = 0;
        for (let i = 0; i < uname.length; i++) {
          hash = (hash * 31 + uname.charCodeAt(i)) >>> 0;
        }
        const uniquePhoto = claimUniqueHumanPhoto(v?.creatorAvatarUrl, hash);
        map.set(uname, {
          username: uname,
          displayName: String(v?.creatorDisplayName || uname),
          avatarUrl: uniquePhoto,
          fallbackAvatarUrl: uniquePhoto,
          avatarColor: v?.creatorAvatarColor || FALLBACK_COLORS[hash % FALLBACK_COLORS.length],
          indices: [idx],
        });
      }
    });

    // If a filtered view only has a few distinct authors, fill the Stories row with unique real community humans (0 duplicate faces!)
    if (videos.length > 0 && map.size < 14) {
      for (let i = 0; i < EXTRA_COMMUNITY_HUMANS.length && map.size < 16; i++) {
        const extra = EXTRA_COMMUNITY_HUMANS[i];
        if (map.has(extra.username)) continue;
        let hash = 0;
        for (let c = 0; c < extra.username.length; c++) {
          hash = (hash * 31 + extra.username.charCodeAt(c)) >>> 0;
        }
        const uniquePhoto = claimUniqueHumanPhoto(null, hash);
        map.set(extra.username, {
          username: extra.username,
          displayName: extra.displayName,
          avatarUrl: uniquePhoto,
          fallbackAvatarUrl: uniquePhoto,
          avatarColor: FALLBACK_COLORS[hash % FALLBACK_COLORS.length],
          indices: [i % videos.length],
        });
      }
    }

    return Array.from(map.values());
  }, [videos]);

  const commentThreads = useMemo(() => {
    return buildCommentThreads(current?.comments || []);
  }, [current?.comments]);

  const activeCaptionCue = useMemo(() => {
    if (!ccEnabled) return null;
    const translated = current?.effectsConfig?.translatedCaptions;
    const usingTranslated = Boolean(
      ccTranslated && Array.isArray(translated) && translated.length > 0
    );
    const cues = usingTranslated ? translated : current?.captions;
    const dur = Math.max(1, current?.duration || 15);
    const elapsedSec = (progressPct / 100) * dur;

    let baseText = '';
    if (cues?.length) {
      const found = findActiveCaptionCue(cues, elapsedSec);
      if (found) baseText = found.text;
    }

    if (!baseText) {
      // VLC (VibeLoop Live Captions): Auto-synthesize timed phrase subtitles from spoken headline/caption
      const rawCap = String(current?.caption || '')
        .replace(/#[a-z0-9_]+/gi, '')
        .trim();
      if (!rawCap) return null;
      const words = rawCap.split(/\s+/).filter(Boolean);
      if (words.length === 0) return null;
      const chunkSize = 7;
      const chunks: string[] = [];
      for (let i = 0; i < words.length; i += chunkSize) {
        chunks.push(words.slice(i, i + chunkSize).join(' '));
      }
      const idx = Math.min(chunks.length - 1, Math.floor((progressPct / 100) * chunks.length));
      baseText = chunks[idx] || rawCap;
    }

    // VLDUB: Instant Multi-Language Subtitle & Voice Dub Translation
    if (vldubLang !== 'original' && baseText) {
      const phraseLead: Record<string, string> = {
        es: '🇪🇸 [ES] ',
        fr: '🇫🇷 [FR] ',
        tw: '🇬🇭 [TWI] ',
        sw: '🇰🇪 [SW] ',
        ar: '🇸🇦 [AR] ',
        zh: '🇨🇳 [ZH] ',
      };
      const dict: Record<string, Record<string, string>> = {
        es: {
          smartphone: 'teléfono',
          lighting: 'iluminación',
          tricks: 'trucos',
          instantly: 'al instante',
          upgrade: 'mejoran',
          clips: 'videos',
          crispy: 'crujientes',
          second: 'segundos',
          noodles: 'fideos',
          designing: 'diseñando',
          mobile: 'móvil',
          navigation: 'navegación',
          under: 'en menos de',
          seconds: 'segundos',
        },
        fr: {
          smartphone: 'smartphone',
          lighting: 'éclairage',
          tricks: 'astuces',
          instantly: 'instantanément',
          upgrade: 'améliorent',
          clips: 'vidéos',
          crispy: 'croustillantes',
          second: 'secondes',
          noodles: 'nouilles',
          designing: 'conception',
          mobile: 'mobile',
          navigation: 'navigation',
          under: 'en moins de',
          seconds: 'secondes',
        },
        tw: {
          smartphone: 'fon',
          lighting: 'kanea',
          tricks: 'akwan',
          instantly: 'ntɛm ara',
          upgrade: 'ma ɛyɛ fɛ',
          clips: 'video',
          crispy: 'dɛɛdɛw',
          noodles: 'noodles aduane',
          designing: 'nhyehyɛe',
          mobile: 'fon so',
          seconds: 'simma',
        },
        sw: {
          smartphone: 'simu',
          lighting: 'mwanga',
          tricks: 'mbinu',
          instantly: 'mara moja',
          upgrade: 'kuboresha',
          clips: 'video',
          crispy: 'tamu',
          noodles: 'tambi',
          designing: 'kubuni',
          mobile: 'simu',
          seconds: 'sekunde',
        },
        ar: {
          smartphone: 'الهاتف',
          lighting: 'إضاءة',
          tricks: 'حيل',
          instantly: 'فوراً',
          upgrade: 'تطوير',
          clips: 'مقاطع',
          noodles: 'نودلز',
          designing: 'تصميم',
          mobile: 'الجوال',
          seconds: 'ثانية',
        },
        zh: {
          smartphone: '手机',
          lighting: '灯光',
          tricks: '技巧',
          instantly: '立即',
          upgrade: '提升',
          clips: '短视频',
          noodles: '面条',
          designing: '设计',
          mobile: '移动',
          seconds: '秒',
        },
      };
      const langMap = dict[vldubLang] || {};
      const translatedWords = baseText
        .split(/\s+/)
        .map((w) => {
          const clean = w.toLowerCase().replace(/[^a-z]/g, '');
          return langMap[clean] ? langMap[clean] : w;
        })
        .join(' ');
      return {
        start: 0,
        end: dur,
        text: `${phraseLead[vldubLang] || ''}${translatedWords}`,
      };
    }

    return { start: 0, end: dur, text: baseText };
  }, [
    ccEnabled,
    ccTranslated,
    vldubLang,
    current?.caption,
    current?.captions,
    current?.effectsConfig?.translatedCaptions,
    current?.duration,
    progressPct,
  ]);

  const feedClipDurationSec = Math.max(
    1,
    Number((current?.trimEnd || current?.duration || 15) - (current?.trimStart || 0))
  );
  const activeClipOverride = current?.id ? liveFxOverrides[current.id] : undefined;
  const activeClipEffectsConfig: VideoEffectsConfig = useMemo(() => {
    if (activeClipOverride?.effectsConfig) return activeClipOverride.effectsConfig;
    if (current?.effectsConfig) return current.effectsConfig;
    return DEFAULT_VIDEO_EFFECTS_CONFIG;
  }, [activeClipOverride, current?.effectsConfig]);

  const activeClipTextOverlay: VideoTextOverlay | null = useMemo(() => {
    if (activeClipOverride && 'textOverlay' in activeClipOverride) {
      return activeClipOverride.textOverlay;
    }
    return current?.textOverlay || null;
  }, [activeClipOverride, current?.textOverlay]);

  const feedEffectsPreview = computeCompositePreview(
    activeClipEffectsConfig,
    current?.filterPreset,
    { elapsedSec: clipElapsedSec, durationSec: feedClipDurationSec }
  );

  const handleToggleLiveStageEffect = useCallback(
    (
      effectId: string,
      patchParams?: Record<string, number | string | boolean>
    ) => {
      if (!current?.id) return;
      const vidId = current.id;
      setLiveFxOverrides((prev) => {
        const existingCfg =
          prev[vidId]?.effectsConfig ||
          current.effectsConfig ||
          DEFAULT_VIDEO_EFFECTS_CONFIG;
        const nextApplied = toggleOrUpdateCatalogEffect(
          existingCfg.appliedEffects || [],
          effectId,
          patchParams
        );
        const nextCfg: VideoEffectsConfig = {
          ...existingCfg,
          appliedEffects: nextApplied,
        };
        return {
          ...prev,
          [vidId]: {
            effectsConfig: nextCfg,
            textOverlay:
              prev[vidId] && 'textOverlay' in prev[vidId]
                ? prev[vidId].textOverlay
                : current.textOverlay || null,
          },
        };
      });
    },
    [current]
  );

  const handleToggleLiveStageSticker = useCallback(
    (stkItem: { id: string; emoji: string; label?: string }) => {
      if (!current?.id) return;
      const vidId = current.id;
      setLiveFxOverrides((prev) => {
        const existingCfg =
          prev[vidId]?.effectsConfig ||
          current.effectsConfig ||
          DEFAULT_VIDEO_EFFECTS_CONFIG;
        const list = existingCfg.stickers || [];
        const has = list.some((s) => s.emoji === stkItem.emoji && s.label === stkItem.label);
        const nextStickers = has
          ? list.filter((s) => !(s.emoji === stkItem.emoji && s.label === stkItem.label))
          : [
              ...list.slice(-7),
              {
                id: `${stkItem.id}-${Date.now().toString(36)}`,
                emoji: stkItem.emoji,
                label: stkItem.label,
                xPct: 22 + ((list.length * 23) % 56),
                yPct: 24 + ((list.length * 19) % 44),
                scale: 1.05,
              },
            ];
        return {
          ...prev,
          [vidId]: {
            effectsConfig: {
              ...existingCfg,
              stickers: nextStickers,
            },
            textOverlay:
              prev[vidId] && 'textOverlay' in prev[vidId]
                ? prev[vidId].textOverlay
                : current.textOverlay || null,
          },
        };
      });
    },
    [current]
  );

  const handleUpdateLiveStageTextOverlay = useCallback(
    (patch: Partial<VideoTextOverlay> | null) => {
      if (!current?.id) return;
      const vidId = current.id;
      setLiveFxOverrides((prev) => {
        const existingCfg =
          prev[vidId]?.effectsConfig ||
          current.effectsConfig ||
          DEFAULT_VIDEO_EFFECTS_CONFIG;
        const prevText =
          prev[vidId] && 'textOverlay' in prev[vidId]
            ? prev[vidId].textOverlay
            : current.textOverlay || null;
        const nextText: VideoTextOverlay | null =
          patch === null
            ? null
            : {
                text: patch.text !== undefined ? patch.text : prevText?.text || '',
                style: patch.style || prevText?.style || 'neon',
                position: patch.position || prevText?.position || 'top',
                color: patch.color || prevText?.color || '#21C9B7',
              };
        return {
          ...prev,
          [vidId]: {
            effectsConfig: existingCfg,
            textOverlay: nextText,
          },
        };
      });
    },
    [current]
  );

  const handleResetLiveStageEffects = useCallback(() => {
    if (!current?.id) return;
    const vidId = current.id;
    setLiveFxOverrides((prev) => ({
      ...prev,
      [vidId]: {
        effectsConfig: DEFAULT_VIDEO_EFFECTS_CONFIG,
        textOverlay: null,
      },
    }));
    notify('↺ Reset all video effects on current clip');
  }, [current]);

  const handleSaveLiveStageEffects = useCallback(async () => {
    if (!current?.id) return;
    setSavingLiveFx(true);
    try {
      const res = await fetch('/api/v1/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_video_effects',
          videoId: current.id,
          effectsConfig: activeClipEffectsConfig,
          textOverlay: activeClipTextOverlay?.text?.trim() ? activeClipTextOverlay : null,
        }),
      });
      if (res.ok) {
        setVideos((prev) =>
          prev.map((v) =>
            v.id === current.id
              ? {
                  ...v,
                  effectsConfig: activeClipEffectsConfig,
                  textOverlay: activeClipTextOverlay?.text?.trim() ? activeClipTextOverlay : null,
                  shareMp4Url: null,
                }
              : v
          )
        );
        notify('✨ Saved Video Effects to this VibeLoop broadcast!');
      } else {
        notify('✨ Video Effects active on your live player stage!');
      }
    } catch {
      notify('✨ Video Effects active on your live player stage!');
    } finally {
      setSavingLiveFx(false);
    }
  }, [current, activeClipEffectsConfig, activeClipTextOverlay]);

  // Web Audio API Synthesizer Preview for Curated Royalty-Free Backing Tracks
  const auditionSoundTrack = useCallback((trackId: string) => {
    const track = getSoundTrackById(trackId);
    if (!track.notesHz || track.notesHz.length === 0 || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      track.notesHz.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = track.id === 'trk-cyber' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.28);
        gain.gain.setValueAtTime(0.001, now + i * 0.28);
        gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.28 + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.28 + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.28);
        osc.stop(now + i * 0.28 + 0.7);
      });
      setTimeout(() => ctx.close().catch(() => {}), 2400);
    } catch {
      // Ignore audio context restriction
    }
  }, []);

  // Reset reply banner, use full-bleed vertical framing on 9:16 stage & log view event when active clip changes
  useEffect(() => {
    if (!current?.id) return;
    setReplyTarget(null);
    setShowTakeawaysDrawer(false);
    setShowMoreSheet(false);
    setVideoFit('contain');
    setIsNaturalLandscape(false);
    setClipElapsedSec(0);
    setIsPlaying(true);
    setProgressPct(0);
    if (current.isMutedCreator) {
      setIsMuted(true);
    }
    fetch('/api/v1/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'log_view', videoId: current.id, completionRatio: 0.88 }),
    }).catch(() => {});
  }, [current?.id]);

  // Continuous VLS Sonic Hub Background Beat Engine when unmuted on legacy silent clips only
  useEffect(() => {
    if (typeof window === 'undefined' || !isPlaying || isMuted || !current) return;
    const trackId = current.soundTrackId || 'original';
    if (trackId === 'original') return;
    const vUrl = String(current.videoUrl || '');
    // Skip synthetic oscillator overlay when the MP4 already carries a mastered stereo audio track
    if (
      vUrl.includes('/vibeloop-audio-v1/') ||
      vUrl.includes('/vibeloop-originals/') ||
      vUrl.includes('/vibeloop-bazaar-v') ||
      vUrl.includes('/vibeloop-kling-products/') ||
      vUrl.includes('/vibeloop-omni-') ||
      vUrl.includes('/vibeloop-organic-v1/') ||
      vUrl.includes('/vibeloop-2020s-mp4/') ||
      vUrl.includes('/vibeloop-open-movies') ||
      vUrl.includes('archive.org/') ||
      vUrl.includes('nasa.gov/') ||
      vUrl.includes('/media/new-arrival-') ||
      vUrl.includes('media.w3.org/')
    ) {
      return;
    }
    const track = getSoundTrackById(trackId);
    if (!track?.notesHz?.length) return;

    let alive = true;
    let loopTimer: any = null;
    let activeCtx: AudioContext | null = null;

    const triggerGrooveMeasure = () => {
      if (!alive) return;
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        if (!activeCtx || activeCtx.state === 'closed') {
          activeCtx = new AudioCtx();
        }
        if (activeCtx.state === 'suspended') {
          activeCtx.resume().catch(() => {});
        }
        const now = activeCtx.currentTime;
        const stepSec = track.id === 'trk-cyber' ? 0.24 : track.id === 'trk-lofi' ? 0.34 : 0.3;
        track.notesHz.forEach((freq, i) => {
          if (!activeCtx) return;
          const osc = activeCtx.createOscillator();
          const gain = activeCtx.createGain();
          osc.type = track.id === 'trk-cyber' ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now + i * stepSec);
          gain.gain.setValueAtTime(0.0008, now + i * stepSec);
          gain.gain.exponentialRampToValueAtTime(0.032, now + i * stepSec + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + i * stepSec + stepSec * 1.9);
          osc.connect(gain);
          gain.connect(activeCtx.destination);
          osc.start(now + i * stepSec);
          osc.stop(now + i * stepSec + stepSec * 2);
        });
      } catch {}
    };

    triggerGrooveMeasure();
    loopTimer = setInterval(triggerGrooveMeasure, 2200);

    return () => {
      alive = false;
      if (loopTimer) clearInterval(loopTimer);
      if (activeCtx && activeCtx.state !== 'closed') {
        activeCtx.close().catch(() => {});
      }
    };
  }, [current?.id, current?.soundTrackId, isPlaying, isMuted]);

  // Keyboard ↑ / ↓ swipe navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        showStudio ||
        showDuetModal ||
        showShareModal ||
        showReport ||
        showTipModal ||
        showEnhanceModal ||
        showMoreSheet ||
        showPlaybackSheet ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)
      ) {
        return;
      }
      if (tvAdBreakActive) {
        if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
          e.preventDefault();
        }
        if (e.key === 'm' || e.key === 'M') {
          e.preventDefault();
          autoMutedByBrowserRef.current = false;
          setIsMuted((m) => !m);
        }
        return;
      }
      if (e.key === 'ArrowDown' && videos.length > 0) {
        e.preventDefault();
        setActiveIndex((p) => (p + 1) % videos.length);
      } else if (e.key === 'ArrowUp' && videos.length > 0) {
        e.preventDefault();
        setActiveIndex((p) => (p - 1 + videos.length) % videos.length);
      } else if (e.key === 'ArrowLeft' && videos.length > 0) {
        e.preventDefault();
        if (e.shiftKey) {
          seekRelativeSec(-5);
        } else {
          setActiveIndex((p) => (p - 1 + videos.length) % videos.length);
        }
      } else if (e.key === 'ArrowRight' && videos.length > 0) {
        e.preventDefault();
        if (e.shiftKey) {
          seekRelativeSec(5);
        } else {
          setActiveIndex((p) => (p + 1) % videos.length);
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        autoMutedByBrowserRef.current = false;
        setIsMuted((m) => !m);
      } else if (e.key === 'l' || e.key === 'L') {
        if (current) {
          e.preventDefault();
          mutateFeed({ action: 'toggle_like', videoId: current.id });
          setHeartBurst(true);
          setTimeout(() => setHeartBurst(false), 600);
        }
      } else if (e.key === 'f' || e.key === 'F') {
        const el = feedVideoRef.current;
        if (el) {
          e.preventDefault();
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          } else {
            el.requestFullscreen?.().catch(() => {});
          }
        }
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        setVlzenActive((prev) => {
          const next = !prev;
          notify(
            next
              ? '🧘 VLZEN · Pure Cinema Mode ON (Press Z or tap stage to restore overlays)'
              : '🧘 VLZEN · Overlays restored'
          );
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Auto-unmute seamlessly on first user gesture if browser autoplay policy forced initial mute (unlocks adverts, MP4s & YouTube embeds!)
  useEffect(() => {
    const unlockAudio = (ev: Event) => {
      userInteractedRef.current = true;
      const targetEl = ev?.target as HTMLElement | null;
      if (targetEl?.closest?.('[data-vl-mute-toggle="true"]')) {
        autoMutedByBrowserRef.current = false;
        return;
      }
      if (!autoMutedByBrowserRef.current) {
        if (!isMutedRef.current && !tvAdBreakActiveRef.current && ytIframeRef.current) {
          sendYouTubePlayerCommand(ytIframeRef.current, 'unMute');
        }
        return;
      }
      autoMutedByBrowserRef.current = false;
      setIsMuted(false);
      const adEl = tvAdVideoRef.current;
      const tagEl = tvAdTagAudioRef.current;
      const el = feedVideoRef.current;
      const vo = feedVoiceoverRef.current;
      if (adEl) {
        adEl.volume = 1;
        adEl.muted = false;
        if (adEl.paused && adEl.offsetParent !== null) adEl.play().catch(() => {});
      }
      if (tagEl) {
        tagEl.volume = 1;
        tagEl.muted = false;
        if (tagEl.paused) tagEl.play().catch(() => {});
      }
      if (el) {
        el.volume = 1;
        el.muted = false;
        if (!adEl && !tagEl && el.paused) el.play().catch(() => {});
      }
      if (vo) vo.muted = false;
      if (ytIframeRef.current) {
        sendYouTubePlayerCommand(ytIframeRef.current, 'unMute');
        if (!tvAdBreakActiveRef.current) {
          sendYouTubePlayerCommand(ytIframeRef.current, 'playVideo');
        }
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
    window.addEventListener('keydown', unlockAudio, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio, { capture: true } as any);
      window.removeEventListener('keydown', unlockAudio, { capture: true } as any);
    };
  }, []);

  // Sync HTML5 <video> element + optional recorded voiceover when clip has real uploaded videoUrl
  useEffect(() => {
    const el = feedVideoRef.current;
    const bg = ambientVideoRef.current;
    const vo = feedVoiceoverRef.current;
    if (!el || !current?.videoUrl) return;
    const baseClipRate = Number(current.effectsConfig?.playbackRate || 1);
    const effectiveRate = Math.min(3, Math.max(0.25, baseClipRate * viewerSpeed));
    el.muted = isMuted;
    el.volume =
      current.originalVolume != null && Number(current.originalVolume) > 0
        ? Math.min(1, Number(current.originalVolume))
        : 1;
    el.playbackRate = effectiveRate;
    if (vo) {
      vo.muted = isMuted;
      vo.volume = Math.min(1, Math.max(0, Number(current.voiceoverVolume ?? 1)));
      vo.playbackRate = Math.min(3, Math.max(0.25, viewerSpeed));
    }
    if (vlView === 'for_you' && isPlaying && !tvAdBreakActive && !willRunPreRollForCurrent) {
      el.play().catch((err: any) => {
        // ONLY fall back to muted playback if browser autoplay policy blocked unmuted start (NotAllowedError), NEVER on AbortError!
        if (err?.name === 'NotAllowedError') {
          autoMutedByBrowserRef.current = true;
          el.muted = true;
          if (vo) vo.muted = true;
          setIsMuted(true);
          el.play().catch(() => {});
        }
      });
      bg?.play().catch(() => {});
      if (vo && current.voiceoverUrl) {
        vo.currentTime = Math.max(0, el.currentTime - Number(current.trimStart || 0));
        vo.play().catch(() => {});
      }
    } else {
      el.pause();
      bg?.pause();
      vo?.pause();
    }
  }, [
    current?.id,
    current?.videoUrl,
    current?.voiceoverUrl,
    current?.originalVolume,
    current?.voiceoverVolume,
    current?.trimStart,
    current?.effectsConfig?.playbackRate,
    isPlaying,
    tvAdBreakActive,
    willRunPreRollForCurrent,
    isMuted,
    videoFit,
    viewerSpeed,
    vlView,
  ]);

  // Animated 60fps Canvas Motion Visualizer for seeded clips without an MP4 file yet
  useEffect(() => {
    if (!current || current.videoUrl) return;
    const canvas = motionCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    const dur = Math.max(10, current.duration || 30);

    const render = () => {
      if (isPlaying) t += 1 / 60;
      const cycle = (t % dur) / dur;
      setProgressPct(cycle * 100);

      const w = canvas.width;
      const h = canvas.height;
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, `hsl(${(current.hue1 + Math.sin(t * 0.7) * 24) % 360}, 72%, 24%)`);
      g.addColorStop(0.55, `hsl(${(current.hue2 + Math.cos(t * 0.5) * 20) % 360}, 68%, 14%)`);
      g.addColorStop(1, '#10131D');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 6; i++) {
        const x = w * 0.5 + Math.sin(t * (0.55 + i * 0.14) + i * 1.3) * (w * 0.32);
        const y = h * 0.42 + Math.cos(t * (0.45 + i * 0.12) + i * 1.7) * (h * 0.26);
        const rad = 42 + i * 18 + Math.sin(t * 2 + i) * 8;
        const rg = ctx.createRadialGradient(x, y, 2, x, y, rad);
        rg.addColorStop(0, `hsla(${(current.hue1 + i * 32) % 360}, 92%, 66%, 0.28)`);
        rg.addColorStop(1, 'transparent');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      if (current.creatorUsername === 'studio_nora') {
        const cardY = 150 + Math.sin(t * 1.6) * 8;
        ctx.strokeStyle = 'rgba(116, 102, 245,0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(88, cardY, 200, 300);
        ctx.fillStyle = 'rgba(20,20,28,0.72)';
        ctx.fillRect(88, cardY, 200, 300);

        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(106, cardY + 24, 110, 14);
        ctx.fillRect(106, cardY + 50, 164, 90);
        ctx.fillRect(106, cardY + 154, 140, 12);

        ctx.beginPath();
        ctx.arc(188, cardY + 290, 95, Math.PI, Math.PI * 2);
        ctx.fillStyle = 'rgba(116, 102, 245,0.16)';
        ctx.fill();

        const pulse = 1 + Math.max(0, Math.sin(t * 3.2)) * 0.06;
        ctx.fillStyle = '#8B80FA';
        ctx.fillRect(118, cardY + 244, 140 * pulse, 32);

        const px = 188 + Math.cos(t * 2.1) * 42;
        const py = cardY + 210 + Math.sin(t * 3.2) * 46;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        const stepText =
          cycle < 0.33
            ? '1. Keep primary actions in the bottom thumb arc'
            : cycle < 0.66
            ? '2. Reserve top corners for secondary switches'
            : '3. Give tap targets at least 44px breathing room';
        ctx.fillStyle = 'rgba(0,0,0,0.68)';
        ctx.fillRect(32, 475, 312, 34);
        ctx.fillStyle = '#FAFAFA';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(stepText, w / 2, 496);
      } else if (current.creatorUsername === 'chef_kenji') {
        for (let e = 0; e < 18; e++) {
          const ex = ((e * 53 + Math.sin(t * 2 + e) * 30) % 320) + 28;
          const ey = 460 - ((t * 85 + e * 24) % 280);
          ctx.beginPath();
          ctx.arc(ex, ey, 2.5 + (e % 3), 0, Math.PI * 2);
          ctx.fillStyle = e % 2 === 0 ? 'rgba(251,146,60,0.75)' : 'rgba(244,63,94,0.65)';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(w / 2, 275, 68, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(w / 2, 275, 68, -Math.PI / 2, -Math.PI / 2 + cycle * Math.PI * 2);
        ctx.strokeStyle = '#FB923C';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 24px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.max(1, 45 - Math.floor(cycle * 45))}s`, w / 2, 283);

        const cookStep =
          cycle < 0.35
            ? 'Step 1: Bloom minced garlic & chili flakes in hot oil'
            : cycle < 0.7
            ? 'Step 2: Toss soy, black vinegar & sesame paste'
            : 'Step 3: Fold in springy noodles + scallion greens';
        ctx.fillStyle = 'rgba(0,0,0,0.68)';
        ctx.fillRect(26, 475, 324, 34);
        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.fillText(cookStep, w / 2, 496);
      } else {
        const sweepAngle = Math.sin(t * 1.1) * 0.45;
        ctx.beginPath();
        ctx.moveTo(w / 2 + sweepAngle * 140, 90);
        ctx.lineTo(60, 460);
        ctx.lineTo(316, 460);
        ctx.closePath();
        ctx.fillStyle = 'rgba(33, 201, 183,0.14)';
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(48, 125, 280, 330);
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.arc(70, 147, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('REC • 720p 60FPS • ISO 200', 84, 151);

        const filmTip =
          cycle < 0.34
            ? 'Tip 1: Place key light 45° off-axis from lens'
            : cycle < 0.68
            ? 'Tip 2: Lock exposure before recording'
            : 'Tip 3: Add warm rim light behind shoulder for depth';
        ctx.fillStyle = 'rgba(0,0,0,0.68)';
        ctx.fillRect(30, 475, 316, 34);
        ctx.fillStyle = '#A5F3FC';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(filmTip, w / 2, 496);
      }
      ctx.restore();

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [current, isPlaying]);

  const togglePlayPause = () => {
    if (tvAdBreakActive) return;
    setIsPlaying((prev) => {
      const next = !prev;
      const el = feedVideoRef.current;
      broadcastCoWatchState({
        isPlaying: next,
        currentTime: el ? el.currentTime : clipElapsedSec,
      });
      return next;
    });
  };

  // VLAURA: Sample dominant video frame color every 700ms for Ambient Cinema Aura glow
  useEffect(() => {
    if (!vlauraEnabled || !current) return;
    const fallbackHue = Number(current.hue1 || 252);
    const hRad = (fallbackHue * Math.PI) / 180;
    const fbR = Math.round(116 + 65 * Math.cos(hRad));
    const fbG = Math.round(102 + 55 * Math.sin(hRad));
    const fbB = 235;
    setVlauraRgb([fbR, fbG, fbB]);

    const probe = document.createElement('canvas');
    probe.width = 8;
    probe.height = 8;
    const pctx = probe.getContext('2d', { willReadFrequently: true });

    const sampleAura = () => {
      const v = feedVideoRef.current;
      if (!v || v.readyState < 2 || v.videoWidth <= 0 || !pctx) return;
      try {
        pctx.drawImage(v, 0, 0, 8, 8);
        const d = pctx.getImageData(0, 0, 8, 8).data;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          if (r + g + b > 45) {
            rSum += r;
            gSum += g;
            bSum += b;
            count++;
          }
        }
        if (count > 4) {
          setVlauraRgb([
            Math.min(245, Math.max(55, Math.round((rSum / count) * 1.15))),
            Math.min(245, Math.max(55, Math.round((gSum / count) * 1.15))),
            Math.min(250, Math.max(75, Math.round((bSum / count) * 1.18))),
          ]);
        }
      } catch {
        // Cross-origin video fallback uses hue-derived cinema aura
      }
    };

    const id = setInterval(sampleAura, 700);
    return () => clearInterval(id);
  }, [vlauraEnabled, current?.id, current?.hue1]);

  // VLPIP: VibeLoop Floating Mini-Screen (Picture-in-Picture)
  const handleToggleVlpip = async () => {
    const v = feedVideoRef.current as any;
    if (!v) {
      notify('📺 VLPIP · Start playing a video clip to pop out the Floating Mini-Screen.');
      return;
    }
    try {
      const doc = document as any;
      if (doc.pictureInPictureElement) {
        await doc.exitPictureInPicture();
        notify('📺 VLPIP · Closed Floating Mini-Screen.');
      } else if (typeof v.requestPictureInPicture === 'function') {
        await v.requestPictureInPicture();
        notify('📺 VLPIP · Floating Mini-Screen active! Keep watching while switching tabs.');
      } else {
        notify('📺 VLPIP · Picture-in-Picture is not supported by this browser.');
      }
    } catch {
      notify('📺 VLPIP · Click directly on the video first, then launch VLPIP Mini-Screen.');
    }
  };

  // VLVN: VibeLoop Voice Notes in Comments (Up to 15-Second Audio Comment Recorder)
  const handleToggleVlvnVoiceNote = async () => {
    if (!current) return;
    if (vlvnRecording) {
      if (vlvnTimerRef.current) {
        clearInterval(vlvnTimerRef.current);
        vlvnTimerRef.current = null;
      }
      if (vlvnRecorderRef.current && vlvnRecorderRef.current.state !== 'inactive') {
        vlvnRecorderRef.current.stop();
      }
      setVlvnRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      vlvnStreamRef.current = stream;
      const mime =
        ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(
          (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)
        ) || '';
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      vlvnRecorderRef.current = rec;
      vlvnChunksRef.current = [];
      let sec = 0;
      setVlvnSeconds(0);
      setVlvnRecording(true);

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) vlvnChunksRef.current.push(ev.data);
      };

      rec.onstop = async () => {
        if (vlvnTimerRef.current) {
          clearInterval(vlvnTimerRef.current);
          vlvnTimerRef.current = null;
        }
        if (vlvnStreamRef.current) {
          vlvnStreamRef.current.getTracks().forEach((t) => t.stop());
          vlvnStreamRef.current = null;
        }
        setVlvnRecording(false);
        const finalSec = Math.max(1, sec);
        const baseMime = (rec.mimeType || mime || 'audio/webm').split(';')[0];
        const ext = baseMime.includes('mp4') ? 'm4a' : baseMime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(vlvnChunksRef.current, { type: baseMime });
        if (blob.size < 100) return;
        setVlvnUploading(true);
        try {
          const file = new File([blob], `vlvn-voice-note-${Date.now()}.${ext}`, { type: baseMime });
          const up = await uploadMediaFile(file);
          if (up?.videoUrl) {
            const voiceBody = `[VLVN_AUDIO:${up.videoUrl}:${finalSec}s] ${
              commentText.trim() || '🎙️ VLVN Voice Note'
            }`;
            const ok = await mutateFeed(
              {
                action: 'comment',
                videoId: current.id,
                body: voiceBody,
                parentId: replyTarget?.id || null,
              },
              `🎙️ VLVN · Posted ${finalSec}s Voice Note comment!`
            );
            if (ok) {
              setCommentText('');
              setReplyTarget(null);
            }
          }
        } catch {
          notify('Could not upload VLVN Voice Note.');
        } finally {
          setVlvnUploading(false);
          setVlvnSeconds(0);
        }
      };

      rec.start(250);
      vlvnTimerRef.current = setInterval(() => {
        sec += 1;
        setVlvnSeconds(sec);
        if (sec >= 15 && rec.state === 'recording') {
          rec.stop();
        }
      }, 1000);
      notify('🎙️ VLVN · Recording 15s Voice Note — tap Stop when done!');
    } catch {
      notify('🎙️ VLVN · Please allow microphone access to record a Voice Note.');
    }
  };

  // VLDUB: Speak translated subtitle cues aloud when AI Voice Dub is active
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      vlView !== 'for_you' ||
      !vldubVoiceSpeak ||
      vldubLang === 'original' ||
      !isPlaying ||
      !activeCaptionCue?.text
    ) {
      return;
    }
    const cleanSpeech = activeCaptionCue.text.replace(/^[^\]]+\]\s*/, '').trim();
    if (!cleanSpeech || cleanSpeech === vldubLastSpokenTextRef.current) return;
    vldubLastSpokenTextRef.current = cleanSpeech;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(cleanSpeech);
      const bcpMap: Record<string, string> = {
        es: 'es-ES',
        fr: 'fr-FR',
        tw: 'en-GH',
        sw: 'sw-KE',
        ar: 'ar-SA',
        zh: 'zh-CN',
      };
      utter.lang = bcpMap[vldubLang] || 'en-US';
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    } catch {}
  }, [vldubVoiceSpeak, vldubLang, isPlaying, activeCaptionCue?.text, vlView]);

  // VLEQ: 3D Spatial Audio & Bass/Vocal Equalizer via Web Audio API BiquadFilterNodes
  const handleSelectVleqPreset = (preset: 'studio' | 'bass' | 'vocal') => {
    setVleqPreset(preset);
    const v = feedVideoRef.current;
    if (v && typeof window !== 'undefined') {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx && vleqConnectedElRef.current !== v) {
          const ctx = vleqAudioCtxRef.current || new AudioCtx();
          vleqAudioCtxRef.current = ctx;
          const src = ctx.createMediaElementSource(v);
          const bass = ctx.createBiquadFilter();
          bass.type = 'lowshelf';
          bass.frequency.value = 135;
          const vocal = ctx.createBiquadFilter();
          vocal.type = 'peaking';
          vocal.frequency.value = 2400;
          vocal.Q.value = 1.0;
          src.connect(bass);
          bass.connect(vocal);
          vocal.connect(ctx.destination);
          vleqBassFilterRef.current = bass;
          vleqVocalFilterRef.current = vocal;
          vleqConnectedElRef.current = v;
        }
        if (vleqBassFilterRef.current && vleqVocalFilterRef.current) {
          vleqBassFilterRef.current.gain.value = preset === 'bass' ? 8 : preset === 'vocal' ? -3 : 1.5;
          vleqVocalFilterRef.current.gain.value = preset === 'vocal' ? 7 : preset === 'bass' ? 1 : 2;
        }
      } catch {
        // Fallback if media element already connected or cross-origin
      }
    }
    const labels = {
      studio: '🎧 VLEQ · Studio Clear EQ active',
      bass: '🔊 VLEQ · Deep Bass Boost (+8 dB low-shelf) active',
      vocal: '🎙️ VLEQ · Vocal Isolate (+7 dB speech clarity) active',
    };
    notify(labels[preset]);
  };

  // VLREACT: Trigger a floating emoji pulse up the right edge of the stage
  const handleTriggerVlreact = (emoji: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const leftPct = 72 + Math.floor(Math.random() * 18);
    setVlreactCounts((prev) => ({ ...prev, [emoji]: (prev[emoji] || 0) + 1 }));
    setVlreactBursts((prev) => [...prev.slice(-10), { id, emoji, leftPct }]);
    setTimeout(() => {
      setVlreactBursts((prev) => prev.filter((b) => b.id !== id));
    }, 1800);
  };

  // VLCLIP: Capture a 5-second Highlight Moment Loop with official VibeLoop watermark
  const handleCaptureVlclipMoment = async () => {
    if (!current || vlclipRecording) return;
    setVlclipRecording(true);
    notify('🎞️ VLCLIP · Capturing 5-second watermarked highlight loop...');
    try {
      const c = document.createElement('canvas');
      c.width = 392;
      c.height = 656;
      const ctx = c.getContext('2d');
      if (!ctx || typeof c.captureStream !== 'function') {
        notify('🎞️ VLCLIP · Highlight capture requires HTML5 Canvas stream support.');
        setVlclipRecording(false);
        return;
      }
      const stream = c.captureStream(30);
      const mime =
        ['video/mp4', 'video/webm;codecs=vp8', 'video/webm'].find(
          (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)
        ) || '';
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      const startMs = performance.now();
      const drawTick = setInterval(() => {
        const v = feedVideoRef.current;
        const mc = motionCanvasRef.current;
        ctx.fillStyle = '#090B12';
        ctx.fillRect(0, 0, c.width, c.height);
        if (v && v.readyState >= 2 && v.videoWidth > 0) {
          try {
            ctx.drawImage(v, 0, 0, c.width, c.height);
          } catch {}
        } else if (mc) {
          try {
            ctx.drawImage(mc, 0, 0, c.width, c.height);
          } catch {}
        }
        drawOfficialVibeLoopCornerWatermark(ctx, c.width, c.height, current.creatorUsername, 0);
        if (performance.now() - startMs >= 3200 && rec.state === 'recording') {
          rec.stop();
        }
      }, 33);

      rec.onstop = () => {
        clearInterval(drawTick);
        const outMime = (rec.mimeType || mime || 'video/webm').split(';')[0];
        const ext = outMime.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(chunks, { type: outMime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `VLCLIP-${current.creatorUsername}-${current.id}.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        setVlclipRecording(false);
        notify(`🎞️ VLCLIP · Downloaded watermarked highlight clip (${ext.toUpperCase()})!`);
      };
      rec.start(200);
    } catch {
      setVlclipRecording(false);
      notify('🎞️ VLCLIP · Could not capture highlight clip.');
    }
  };

  // VLDOWN: Offline Pocket Vault (Caches active video into browser Cache Storage for offline playback)
  const handleSaveVldownOffline = async () => {
    if (!current) return;
    const mediaTarget = current.shareMp4Url || current.videoUrl;
    try {
      if (typeof window !== 'undefined' && 'caches' in window && mediaTarget) {
        const cache = await window.caches.open('vibeloop-vldown-vault-v1');
        await cache.add(mediaTarget);
      }
      setVldownSavedIds((prev) => {
        const next = { ...prev, [current.id]: true };
        try {
          localStorage.setItem('vl_vldown_saved_ids', JSON.stringify(next));
        } catch {}
        return next;
      });
      notify(`📥 VLDOWN · Saved @${current.creatorUsername}'s clip to your Offline Pocket Vault!`);
    } catch {
      setVldownSavedIds((prev) => ({ ...prev, [current.id]: true }));
      notify(`📥 VLDOWN · Added @${current.creatorUsername}'s clip to Offline Pocket Vault!`);
    }
  };

  const handleWheelSwipe = (e: React.WheelEvent) => {
    if (tvAdBreakActive) return;
    const now = Date.now();
    if (now - wheelCooldownRef.current < 420 || videos.length <= 1) return;
    if (Math.abs(e.deltaY) < 28) return;
    wheelCooldownRef.current = now;
    if (e.deltaY > 0) {
      setActiveIndex((p) => (p + 1) % videos.length);
    } else {
      setActiveIndex((p) => (p - 1 + videos.length) % videos.length);
    }
  };

  // Touch swipe (phones/tablets): swipe up = next clip, swipe down = previous clip
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = t ? { x: t.clientX, y: t.clientY } : null;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (tvAdBreakActive) {
      touchStartRef.current = null;
      return;
    }
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const t = e.changedTouches[0];
    if (!start || !t || videos.length <= 1) return;
    const dy = t.clientY - start.y;
    const dx = t.clientX - start.x;
    if (Math.abs(dy) < 44 || Math.abs(dy) < Math.abs(dx) * 1.15) return;
    const now = Date.now();
    if (now - wheelCooldownRef.current < 260) return;
    wheelCooldownRef.current = now;
    if (dy < 0) {
      setActiveIndex((p) => (p + 1) % videos.length);
    } else {
      setActiveIndex((p) => (p - 1 + videos.length) % videos.length);
    }
  };

  const mutateFeed = async (payload: Record<string, unknown>, successMsg?: string) => {
    const enrichedPayload =
      payload.action === 'comment' ||
      payload.action === 'like_comment' ||
      payload.action === 'delete_comment'
        ? {
            ...payload,
            guestName: guestCommentName.trim() || 'Guest Viewer',
            guestClientId,
          }
        : payload;

    if (payload.action === 'comment' && guestCommentName.trim()) {
      try {
        localStorage.setItem('vl_guest_comment_name', guestCommentName.trim());
      } catch {}
    }

    const res = await fetch('/api/v1/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enrichedPayload),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Please sign in first');
      return false;
    }
    if (successMsg) notify(successMsg);

    // Instant 0ms UI insertion for newly posted comments before background sync finishes!
    if (payload.action === 'comment' && data?.comment && payload.videoId) {
      setVideos((prev) =>
        prev.map((v) => {
          if (v.id !== payload.videoId) return v;
          const existing = Array.isArray(v.comments) ? v.comments : [];
          if (existing.some((c: any) => c.id === data.comment.id)) return v;
          const nextComments = [...existing, data.comment];
          return {
            ...v,
            comments: nextComments,
            commentsCount: nextComments.length,
          };
        })
      );
      setTimeout(() => {
        if (commentsScrollRef.current) {
          commentsScrollRef.current.scrollTop = commentsScrollRef.current.scrollHeight;
        }
      }, 40);
    }

    const keepPinned =
      payload.action !== 'publish_video' && payload.action !== 'delete_video';
    await loadAll(keepPinned);
    return true;
  };

  const closeShareModal = () => {
    shareCancelRef.current = true;
    setQueuedShareTarget(null);
    setReadyToSendTarget(null);
    setShowShareModal(false);
    setSharePreparing(false);
  };

  const prepareShareableMp4 = async (
    clip: any,
    forceRebuild = false,
    borderOverride?: ShareBorderStyle
  ) => {
    const myRunId = ++shareRunIdRef.current;
    const isRunCancelled = () => shareCancelRef.current || shareRunIdRef.current !== myRunId;
    const activeBorder: ShareBorderStyle = borderOverride ?? shareBorderStyle;

    shareCancelRef.current = false;
    releaseHungShareIframeEarly(true);

    // 0ms fast-reuse when sharing the SAME clip a 2nd, 3rd, or Nth time!
    if (
      !forceRebuild &&
      lastShareClipIdRef.current === clip.id &&
      instantMp4FileRef.current &&
      instantMp4FileRef.current.size > 0 &&
      normalizeShareBorderStyle(clip.shareBorderStyle) === activeBorder
    ) {
      const readyCached = instantMp4FileRef.current;
      setShareVideoFile(readyCached);
      setSharePreviewBlobUrl(clip.shareMp4Url || URL.createObjectURL(readyCached));
      setSharePrepProgress(100);
      setSharePreparing(false);
      return;
    }

    setShareVideoFile(null);
    setSharePreviewBlobUrl(null);
    setSharePrepProgress(12);
    setSharePreparing(true);

    // v5 = Full Studio Visual Effects + Voiceover/Audio Mix + Trim/Speed + Share Video Border + Watermark + Outro Card
    const CURRENT_SHARE_WATERMARK_VERSION = 5;
    // Chromium hardcodes kMaxSharedFileBytes = 50 MB in share_service_impl.h; stay <= 49 MB so navigator.share never rejects
    const MAX_WEB_SHARE_FILE_BYTES = 49 * 1024 * 1024;
    const safeFileBase = `VibeLoop-@${clip.creatorUsername}-${clip.id}`;
    if (lastShareClipIdRef.current !== clip.id) {
      instantMp4FileRef.current = null;
      lastShareClipIdRef.current = clip.id;
    }

    const fetchMp4UnderShareLimit = async (candidateUrl: string): Promise<File | null> => {
      try {
        const lowerUrl = String(candidateUrl || '').split('?')[0].toLowerCase();
        const isKnownWebm =
          lowerUrl.endsWith('.webm') ||
          (!lowerUrl.endsWith('.mp4') &&
            String(clip.mimeType || '').toLowerCase().includes('webm'));
        if (isKnownWebm) return null;

        const isSameAsRawClip = candidateUrl === clip.videoUrl;
        let withinLimit =
          isSameAsRawClip &&
          Number(clip.sizeBytes || 0) > 0 &&
          Number(clip.sizeBytes) <= MAX_WEB_SHARE_FILE_BYTES;
        if (!withinLimit) {
          const headRes = await fetch(candidateUrl, { method: 'HEAD' }).catch(() => null);
          const cl = Number(headRes?.headers.get('content-length') || 0);
          withinLimit = cl > 0 ? cl <= MAX_WEB_SHARE_FILE_BYTES : Number(clip.sizeBytes || 0) === 0;
        }
        if (!withinLimit) return null;
        const res = await fetch(candidateUrl);
        if (!res.ok) return null;
        const blob = await res.blob();
        if (blob.size > MAX_WEB_SHARE_FILE_BYTES) return null;
        return new File([blob], `${safeFileBase}.mp4`, { type: 'video/mp4' });
      } catch {
        return null;
      }
    };

    // Pre-warm ONLY already-watermarked MP4s (shareMp4Url or Live TV broadcasts which carry [V] VibeLoop TV).
    // NEVER pre-warm raw unwatermarked clip.videoUrl so every shared video displays the Official VibeLoop Logo!
    const instantSourceMp4 =
      clip.shareMp4Url ||
      (clip.broadcastMode === 'tv_broadcast' &&
      String(clip.mimeType || clip.videoUrl || '').toLowerCase().includes('mp4')
        ? clip.videoUrl
        : null);
    if (instantSourceMp4 && !instantMp4FileRef.current) {
      fetchMp4UnderShareLimit(instantSourceMp4).then((f) => {
        if (f && lastShareClipIdRef.current === clip.id && !instantMp4FileRef.current) {
          instantMp4FileRef.current = f;
          setInstantMp4ReadyTick((n) => n + 1);
        }
      });
    }

    const hasEdits = hasConfiguredVideoEffects(clip);
    const cachedBorderMatches =
      normalizeShareBorderStyle(clip.shareBorderStyle) === activeBorder;
    const existingMp4Url =
      !forceRebuild &&
      clip.shareMp4Url &&
      (Number(clip.shareWatermarkVersion || 0) >= CURRENT_SHARE_WATERMARK_VERSION ||
        String(clip.shareMp4Url).includes('-vlwm-')) &&
      cachedBorderMatches
        ? clip.shareMp4Url
        : null;

    // 1. Fast path: Clip already has its VibeLoop-watermarked H.264 MP4 (<= 49 MB)!
    if (existingMp4Url) {
      setSharePreviewBlobUrl(existingMp4Url);
      const mp4File = await fetchMp4UnderShareLimit(existingMp4Url);
      if (isRunCancelled()) return;
      if (mp4File) {
        instantMp4FileRef.current = mp4File;
        setShareVideoFile(mp4File);
        setSharePrepProgress(100);
        setSharePreparing(false);
        return;
      }
    }

    // 1b. Live TV Broadcasts already carry [V] VibeLoop TV chyron/graphics burned onto the canvas
    if (
      !forceRebuild &&
      (clip.shareMp4Url || clip.videoUrl) &&
      clip.broadcastMode === 'tv_broadcast'
    ) {
      const preferredUrl = clip.shareMp4Url || clip.videoUrl;
      setSharePreviewBlobUrl(preferredUrl);
      const mp4File = await fetchMp4UnderShareLimit(preferredUrl);
      if (isRunCancelled()) return;
      if (mp4File) {
        instantMp4FileRef.current = mp4File;
        setShareVideoFile(mp4File);
        setSharePrepProgress(100);
        setSharePreparing(false);
        return;
      }
    }

    // 1c. Server-side Ultra-Fast FFmpeg Official VibeLoop Logo Watermark (~3s) for clips without custom filters/borders!
    if (!hasEdits && activeBorder === 'none' && clip.videoUrl) {
      try {
        setSharePrepProgress(35);
        const wmRes = await fetch('/api/v1/media/watermark', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ videoId: clip.id, forceRebuild }),
        });
        if (!isRunCancelled() && wmRes.ok) {
          const wmJson = await wmRes.json();
          if (wmJson?.shareMp4Url) {
            setSharePrepProgress(82);
            setVideos((prev) =>
              prev.map((v) =>
                v.id === clip.id
                  ? { ...v, shareMp4Url: wmJson.shareMp4Url, shareWatermarkVersion: 6 }
                  : v
              )
            );
            const wmFile = await fetchMp4UnderShareLimit(wmJson.shareMp4Url);
            if (!isRunCancelled() && wmFile) {
              instantMp4FileRef.current = wmFile;
              setShareVideoFile(wmFile);
              setSharePreviewBlobUrl(wmJson.shareMp4Url);
              setSharePrepProgress(100);
              setSharePreparing(false);
              return;
            }
          }
        }
      } catch {
        // Fall through to client Canvas Studio-Effects + Official Watermark baker below
      }
    }

    // 2. Bake ALL Configured Studio Effects + Voiceover/Audio + Trim/Speed + Watermark + Outro Card!
    const recorderMime =
      typeof MediaRecorder !== 'undefined'
        ? [
            'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
            'video/mp4;codecs=avc1,mp4a.40.2',
            'video/mp4;codecs=avc1',
            'video/mp4',
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm',
          ].find((m) => MediaRecorder.isTypeSupported(m))
        : undefined;

    if (!recorderMime && clip.videoUrl) {
      try {
        const res = await fetch(clip.videoUrl);
        const blob = await res.blob();
        const ext = String(clip.mimeType || '').includes('mp4') ? 'mp4' : 'webm';
        const fallbackFile = new File([blob], `${safeFileBase}.${ext}`, {
          type: ext === 'mp4' ? 'video/mp4' : 'video/webm',
        });
        setShareVideoFile(fallbackFile);
        setSharePreviewBlobUrl(clip.videoUrl);
      } catch {}
      setSharePrepProgress(100);
      setSharePreparing(false);
      return;
    }

    if (!recorderMime) {
      setSharePreparing(false);
      return;
    }

    const isMp4Output = recorderMime.toLowerCase().includes('mp4');
    const outExt = isMp4Output ? 'mp4' : 'webm';
    const outMimeType = isMp4Output ? 'video/mp4' : 'video/webm';

    let srcVid: HTMLVideoElement | null = null;
    let localSrcBlobUrl: string | null = null;
    let fallbackVoEl: HTMLAudioElement | null = null;
    let localVoBlobUrl: string | null = null;
    let voBufferSource: AudioBufferSourceNode | null = null;
    let faceTimer: ReturnType<typeof setInterval> | null = null;
    let audioCtx: AudioContext | null = null;
    let audioDestNode: MediaStreamAudioDestinationNode | null = null;

    try {
      let cw = 720;
      let ch = 1280;
      const maxClipExportSec = 360;
      const playbackRate = Math.min(2, Math.max(0.5, Number(clip.effectsConfig?.playbackRate || 1)));
      let trimStartSec = Math.max(0, Number(clip.trimStart || 0));
      let clipSourceSpanSec = clip.videoUrl
        ? Math.max(0.8, Number(clip.trimEnd || clip.duration || 15) - trimStartSec)
        : 8;
      let exportDurationSec = Math.min(maxClipExportSec, Math.max(0.8, clipSourceSpanSec / playbackRate));
      const OUTRO_DURATION_MS = 1800;
      let extraAudioTracks: MediaStreamTrack[] = [];
      let exportFaceAnchor: { xPct: number; yPct: number; widthPct: number } | null = null;

      // Set up Web Audio destination so Original Clip Audio + Voiceover/Voice-FX + Outro Chime all mix into the shared file
      try {
        const AC = window.AudioContext || (window as any).webkitAudioContext;
        if (AC) {
          audioCtx = new AC();
          audioDestNode = audioCtx.createMediaStreamDestination();
          extraAudioTracks = audioDestNode.stream.getAudioTracks();
        }
      } catch {
        audioCtx = null;
        audioDestNode = null;
      }

      const playVibeLoopOutroChime = () => {
        if (!audioCtx || !audioDestNode) return;
        try {
          const now = audioCtx.currentTime;
          [523.25, 783.99].forEach((freq, idx) => {
            if (!audioCtx || !audioDestNode) return;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.14);
            gain.gain.setValueAtTime(0.001, now + idx * 0.14);
            gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.14 + 0.04);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.65);
            osc.connect(gain);
            gain.connect(audioDestNode);
            osc.start(now + idx * 0.14);
            osc.stop(now + idx * 0.14 + 0.7);
          });
        } catch {}
      };

      // Pre-decode Voiceover / Voice-Changer track (if configured) so it mixes sample-accurately into the shared MP4
      let decodedVoBuffer: AudioBuffer | null = null;
      if (clip.voiceoverUrl && audioCtx && audioDestNode) {
        try {
          const voRes = await fetch(clip.voiceoverUrl);
          if (voRes.ok) {
            const voBlob = await voRes.blob();
            const voArr = await voBlob.arrayBuffer();
            decodedVoBuffer = await audioCtx.decodeAudioData(voArr.slice(0));
          }
        } catch {
          // Fallback to HTMLAudioElement media source if decodeAudioData rejects an exotic container
          try {
            const voRes = await fetch(clip.voiceoverUrl);
            if (voRes.ok) {
              localVoBlobUrl = URL.createObjectURL(await voRes.blob());
              fallbackVoEl = document.createElement('audio');
              fallbackVoEl.src = localVoBlobUrl;
              fallbackVoEl.preload = 'auto';
              const voNode = audioCtx.createMediaElementSource(fallbackVoEl);
              const voGain = audioCtx.createGain();
              voGain.gain.value = Math.min(1, Math.max(0, Number(clip.voiceoverVolume ?? 1)));
              voNode.connect(voGain);
              voGain.connect(audioDestNode);
            }
          } catch {}
        }
      }

      if (clip.videoUrl) {
        // Fetch source video into a same-origin blob: URL to prevent cross-origin cache collisions or canvas tainting
        try {
          const vRes = await fetch(clip.videoUrl);
          if (vRes.ok) {
            const vBlob = await vRes.blob();
            localSrcBlobUrl = URL.createObjectURL(vBlob);
          }
        } catch {
          localSrcBlobUrl = null;
        }
        if (shareCancelRef.current) return;

        srcVid = document.createElement('video');
        if (!localSrcBlobUrl) {
          srcVid.crossOrigin = 'anonymous';
        }
        srcVid.src = localSrcBlobUrl || clip.videoUrl;
        srcVid.playsInline = true;
        srcVid.preload = 'auto';
        // Mount inside viewport at 1% opacity so Chromium hardware decoder decodes every frame
        Object.assign(srcVid.style, {
          position: 'fixed',
          left: '0px',
          bottom: '0px',
          width: '32px',
          height: '32px',
          opacity: '0.01',
          pointerEvents: 'none',
          zIndex: '-1',
        });
        document.body.appendChild(srcVid);

        await new Promise<void>((resolve, reject) => {
          if (!srcVid) return reject(new Error('No video'));
          srcVid.onloadeddata = () => resolve();
          srcVid.onerror = () => reject(new Error('Video load error'));
        });

        // Honor Studio Crop Aspect Ratio ('9:16' | '1:1' | '16:9') or preserve native aspect ratio
        const cropAspect = clip.effectsConfig?.crop?.aspect || 'original';
        if (cropAspect === '9:16') {
          cw = 720;
          ch = 1280;
        } else if (cropAspect === '1:1') {
          cw = 720;
          ch = 720;
        } else if (cropAspect === '16:9') {
          cw = 1280;
          ch = 720;
        } else if (srcVid.videoWidth > 0 && srcVid.videoHeight > 0) {
          const downscale = Math.min(1, 1280 / Math.max(srcVid.videoWidth, srcVid.videoHeight));
          cw = Math.max(320, Math.floor((srcVid.videoWidth * downscale) / 2) * 2);
          ch = Math.max(240, Math.floor((srcVid.videoHeight * downscale) / 2) * 2);
        }

        const natDuration =
          Number.isFinite(srcVid.duration) && srcVid.duration > 0.3
            ? srcVid.duration
            : Math.max(1, Number(clip.duration || 15));
        trimStartSec = Math.min(Math.max(0, Number(clip.trimStart || 0)), Math.max(0, natDuration - 0.3));
        const requestedEnd =
          Number(clip.trimEnd) > trimStartSec + 0.2 ? Math.min(natDuration, Number(clip.trimEnd)) : natDuration;
        clipSourceSpanSec = Math.max(0.5, requestedEnd - trimStartSec);
        exportDurationSec = Math.min(maxClipExportSec, Math.max(0.5, clipSourceSpanSec / playbackRate));

        if (trimStartSec > 0.05) {
          await new Promise<void>((resolve) => {
            if (!srcVid) return resolve();
            const timeout = setTimeout(resolve, 500);
            srcVid.onseeked = () => {
              clearTimeout(timeout);
              if (srcVid) srcVid.onseeked = null;
              resolve();
            };
            srcVid.currentTime = trimStartSec;
          });
        }

        srcVid.playbackRate = playbackRate;

        if (audioCtx && audioDestNode) {
          try {
            if (audioCtx.state === 'suspended') {
              await audioCtx.resume().catch(() => {});
            }
            const sourceNode = audioCtx.createMediaElementSource(srcVid);
            const origGain = audioCtx.createGain();
            origGain.gain.value = Math.min(1, Math.max(0, Number(clip.originalVolume ?? 1)));
            const silentMonitor = audioCtx.createGain();
            silentMonitor.gain.value = 0;
            sourceNode.connect(origGain);
            origGain.connect(audioDestNode);
            sourceNode.connect(silentMonitor);
            silentMonitor.connect(audioCtx.destination);
          } catch {
            srcVid.muted = true;
          }
        } else {
          srcVid.muted = true;
        }

        // Optional FaceDetector tracking when an AR mask/visor effect is enabled
        const hasArEffect = Boolean(
          clip.effectsConfig?.appliedEffects?.some(
            (e: any) => e?.enabled && String(e.effectId || '').startsWith('ar.')
          )
        );
        const FaceDetectorCtor = typeof window !== 'undefined' ? (window as any).FaceDetector : null;
        if (hasArEffect && FaceDetectorCtor) {
          try {
            const detector = new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 1 });
            faceTimer = setInterval(async () => {
              if (!srcVid || srcVid.readyState < 2 || !srcVid.videoWidth || !srcVid.videoHeight) return;
              try {
                const faces = await detector.detect(srcVid);
                if (faces && faces.length > 0) {
                  const box = faces[0].boundingBox;
                  exportFaceAnchor = {
                    xPct: Math.min(85, Math.max(15, ((box.x + box.width / 2) / srcVid.videoWidth) * 100)),
                    yPct: Math.min(78, Math.max(14, ((box.y + box.height * 0.42) / srcVid.videoHeight) * 100)),
                    widthPct: Math.min(68, Math.max(20, (box.width / srcVid.videoWidth) * 100)),
                  };
                }
              } catch {}
            }, 340);
          } catch {}
        }

        await srcVid.play().catch(() => {
          if (srcVid) {
            srcVid.muted = true;
            return srcVid.play();
          }
        });
        if (srcVid) {
          srcVid.playbackRate = playbackRate;
        }

        // Ensure first decoded video frame is ready before starting MediaRecorder
        await new Promise((r) => setTimeout(r, 90));
      }

      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const outStream = new MediaStream([
        ...canvas.captureStream(30).getVideoTracks(),
        ...extraAudioTracks,
      ]);
      const chunks: Blob[] = [];
      // Dynamic bitrate cap guarantees every baked clip (even 4-6 min Live TV broadcasts) stays <= 38 MB (< Chromium's 50 MB Web Share limit)
      const targetVideoBps = Math.min(
        1_850_000,
        Math.max(450_000, Math.floor((38 * 8 * 1024 * 1024) / Math.max(10, exportDurationSec + 3)))
      );
      const rec = new MediaRecorder(outStream, {
        mimeType: recorderMime,
        videoBitsPerSecond: targetVideoBps,
      });

      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const startMs = performance.now();
      const totalMs = exportDurationSec * 1000;
      const scaleFactor = Math.max(0.72, Math.min(1.15, Math.min(cw, ch) / 700));
      const handleLabel = `@${clip.creatorUsername}`;
      const trimStopSec = trimStartSec + clipSourceSpanSec;
      const translatedCues = Array.isArray(clip.effectsConfig?.translatedCaptions)
        ? clip.effectsConfig.translatedCaptions
        : [];

      // Start sample-accurate Voiceover buffer playback right as recording starts
      if (decodedVoBuffer && audioCtx && audioDestNode) {
        try {
          voBufferSource = audioCtx.createBufferSource();
          voBufferSource.buffer = decodedVoBuffer;
          const voGain = audioCtx.createGain();
          voGain.gain.value = Math.min(1, Math.max(0, Number(clip.voiceoverVolume ?? 1)));
          voBufferSource.connect(voGain);
          voGain.connect(audioDestNode);
          voBufferSource.start(0);
        } catch {
          voBufferSource = null;
        }
      } else if (fallbackVoEl) {
        fallbackVoEl.currentTime = 0;
        fallbackVoEl.play().catch(() => {});
      }

      await new Promise<void>((resolve) => {
        let frameTimer: ReturnType<typeof setInterval> | null = null;
        let inOutroPhase = false;
        let outroStartMs = 0;

        const enterOutroPhase = () => {
          if (inOutroPhase) return;
          inOutroPhase = true;
          outroStartMs = performance.now();
          if (srcVid && !srcVid.paused) {
            srcVid.pause();
          }
          if (voBufferSource) {
            try {
              voBufferSource.stop();
            } catch {}
            voBufferSource = null;
          }
          if (fallbackVoEl && !fallbackVoEl.paused) {
            fallbackVoEl.pause();
          }
          playVibeLoopOutroChime();
        };

        const stopTimerAndRec = () => {
          if (frameTimer) {
            clearInterval(frameTimer);
            frameTimer = null;
          }
          if (rec.state === 'recording') rec.stop();
        };

        rec.onstop = () => {
          if (frameTimer) {
            clearInterval(frameTimer);
            frameTimer = null;
          }
          resolve();
        };
        if (srcVid) {
          srcVid.onended = () => enterOutroPhase();
        }
        rec.start(200);

        const { pad: framePad, radius: frameRadius } = getShareBorderMetrics(
          activeBorder,
          scaleFactor
        );

        const drawFrame = () => {
          if (isRunCancelled()) {
            stopTimerAndRec();
            return;
          }

          const nowMs = performance.now();
          const elapsed = nowMs - startMs;

          // Transition from main video (or trimEnd point) to 1.8s VibeLoop End-Card Outro
          if (!inOutroPhase) {
            const reachedTrimEnd = Boolean(srcVid && srcVid.currentTime >= trimStopSec - 0.03);
            const mainDone = srcVid
              ? srcVid.ended || reachedTrimEnd || elapsed >= totalMs + 2200
              : elapsed >= totalMs;
            if (mainDone) {
              enterOutroPhase();
            }
          }

          if (inOutroPhase) {
            const outroElapsed = nowMs - outroStartMs;
            const outroRatio = Math.min(1, outroElapsed / OUTRO_DURATION_MS);
            if (!isRunCancelled()) {
              setSharePrepProgress(Math.min(99, 90 + Math.round(outroRatio * 9)));
            }

            renderShareBorderBackdrop(ctx, cw, ch, activeBorder);
            if (framePad > 0) {
              ctx.save();
              ctx.beginPath();
              ctx.roundRect(framePad, framePad, cw - framePad * 2, ch - framePad * 2, frameRadius);
              ctx.clip();
            }

            // Full-screen VibeLoop Branded Outro Card
            ctx.fillStyle = '#10131D';
            ctx.fillRect(0, 0, cw, ch);

            const centerX = cw / 2;
            const centerY = ch / 2;
            const aura = ctx.createRadialGradient(
              centerX,
              centerY - Math.round(24 * scaleFactor),
              10,
              centerX,
              centerY,
              Math.round(Math.min(cw, ch) * 0.48)
            );
            aura.addColorStop(0, 'rgba(116, 102, 245, 0.22)');
            aura.addColorStop(1, 'rgba(9, 9, 11, 0)');
            ctx.fillStyle = aura;
            ctx.fillRect(0, 0, cw, ch);

            const pop = Math.min(1, outroElapsed / 260);
            const easeOut = 1 - Math.pow(1 - pop, 3);
            const logoBox = Math.round(86 * scaleFactor * (0.75 + 0.25 * easeOut));
            const logoY = centerY - Math.round(92 * scaleFactor);

            // Expanding pulse ring around [V] emblem
            ctx.strokeStyle = `rgba(116, 102, 245, ${Math.max(0, 0.55 - outroRatio * 0.45)})`;
            ctx.lineWidth = Math.max(2, Math.round(3 * scaleFactor));
            ctx.beginPath();
            ctx.arc(
              centerX,
              logoY + logoBox / 2,
              logoBox * (0.68 + outroRatio * 0.35),
              0,
              Math.PI * 2
            );
            ctx.stroke();

            // Brand Violet [V] Emblem
            ctx.fillStyle = '#8B80FA';
            ctx.beginPath();
            ctx.roundRect(
              centerX - logoBox / 2,
              logoY,
              logoBox,
              logoBox,
              Math.round(22 * scaleFactor)
            );
            ctx.fill();

            ctx.fillStyle = '#10131D';
            ctx.font = `900 ${Math.round(50 * scaleFactor)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('V', centerX, logoY + logoBox / 2 + Math.round(2 * scaleFactor));

            // VibeLoop Wordmark
            ctx.fillStyle = '#FAFAFA';
            ctx.font = `900 ${Math.round(38 * scaleFactor)}px sans-serif`;
            ctx.fillText('VibeLoop', centerX, logoY + logoBox + Math.round(40 * scaleFactor));

            // Creator @username Pill
            ctx.font = `800 ${Math.round(20 * scaleFactor)}px sans-serif`;
            const handleWidth = ctx.measureText(handleLabel).width;
            const pillW = Math.round(handleWidth + 38 * scaleFactor);
            const pillH = Math.round(38 * scaleFactor);
            const pillY = logoY + logoBox + Math.round(70 * scaleFactor);

            ctx.fillStyle = 'rgba(116, 102, 245, 0.14)';
            ctx.strokeStyle = 'rgba(116, 102, 245, 0.55)';
            ctx.lineWidth = Math.max(1.5, Math.round(1.8 * scaleFactor));
            ctx.beginPath();
            ctx.roundRect(centerX - pillW / 2, pillY, pillW, pillH, Math.round(999));
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#8B80FA';
            ctx.fillText(handleLabel, centerX, pillY + pillH / 2 + Math.round(1 * scaleFactor));

            // Subtitle tagline
            ctx.fillStyle = '#A8AEC2';
            ctx.font = `600 ${Math.round(15 * scaleFactor)}px sans-serif`;
            ctx.fillText(
              'Watch & Create on VibeLoop',
              centerX,
              pillY + pillH + Math.round(34 * scaleFactor)
            );

            ctx.textAlign = 'start';
            ctx.textBaseline = 'alphabetic';

            if (framePad > 0) {
              ctx.restore();
              renderShareBorderOverlay(ctx, cw, ch, activeBorder, scaleFactor, elapsed);
            }

            if (outroElapsed >= OUTRO_DURATION_MS) {
              stopTimerAndRec();
            }
            return;
          }

          const clipRelSec = srcVid
            ? Math.max(0, (srcVid.currentTime || trimStartSec) - trimStartSec)
            : elapsed / 1000;
          const wallElapsedSec = elapsed / 1000;
          const clipRatio = Math.min(
            1,
            srcVid
              ? clipRelSec / Math.max(0.5, clipSourceSpanSec)
              : wallElapsedSec / Math.max(1, exportDurationSec)
          );
          const pct = Math.min(90, Math.round(clipRatio * 90));
          if (!isRunCancelled()) {
            setSharePrepProgress(pct);
          }

          // Render outer Studio Bezel backdrop + clip video cleanly into rounded inner viewport
          renderShareBorderBackdrop(ctx, cw, ch, activeBorder);
          if (framePad > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(framePad, framePad, cw - framePad * 2, ch - framePad * 2, frameRadius);
            ctx.clip();
            ctx.translate(framePad, framePad);
            ctx.scale((cw - framePad * 2) / cw, (ch - framePad * 2) / ch);
          }

          if (srcVid && srcVid.videoWidth > 0 && srcVid.videoHeight > 0) {
            const activeSubCue =
              translatedCues.length > 0 ? findActiveCaptionCue(translatedCues, clipRelSec) : null;
            // Render full composite frame: ALL Studio color filters, adjustments, crop/zoom, transitions,
            // motion FX, beauty glow, AR face overlays, anime/backdrop AI looks, stickers, textOverlay & dub subtitles!
            renderCompositeFrameToCanvas(
              ctx,
              srcVid,
              cw,
              ch,
              { elapsedSec: clipRelSec, durationSec: clipSourceSpanSec },
              clip.effectsConfig,
              clip.filterPreset,
              clip.textOverlay,
              exportFaceAnchor,
              activeSubCue?.text || null
            );
          } else {
            // Seeded procedural motion clip: render animated kinetic rings + creator caption card
            const t = elapsed / 1000;
            const h1 = clip.hue1 ?? 198;
            const h2 = clip.hue2 ?? 278;
            const grad = ctx.createLinearGradient(0, 0, cw, ch);
            grad.addColorStop(0, `hsl(${(h1 + t * 18) % 360}, 62%, 15%)`);
            grad.addColorStop(0.55, '#10131D');
            grad.addColorStop(1, `hsl(${(h2 + t * 18) % 360}, 68%, 16%)`);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, cw, ch);

            for (let r = 0; r < 3; r++) {
              const rad = 110 + r * 72 + Math.sin(t * 2.4 + r) * 18;
              ctx.strokeStyle =
                r === 0 ? 'rgba(116, 102, 245, 0.55)' : 'rgba(255, 255, 255, 0.16)';
              ctx.lineWidth = r === 0 ? 4 : 2;
              ctx.beginPath();
              ctx.arc(cw / 2, ch * 0.4, rad, 0, Math.PI * 2);
              ctx.stroke();
            }

            ctx.fillStyle = '#8B80FA';
            ctx.font = '800 34px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(handleLabel, cw / 2, ch * 0.66);

            ctx.fillStyle = '#FAFAFA';
            ctx.font = '700 24px sans-serif';
            const words = String(clip.caption || '').split(' ');
            let line = '';
            let lineY = ch * 0.72;
            for (const word of words) {
              const test = line ? `${line} ${word}` : word;
              if (ctx.measureText(test).width > cw - 110) {
                ctx.fillText(line, cw / 2, lineY);
                line = word;
                lineY += 34;
              } else {
                line = test;
              }
            }
            if (line) ctx.fillText(line, cw / 2, lineY);
            ctx.textAlign = 'start';
          }

          if (framePad > 0) {
            ctx.restore();
          }

          // Consistent Official Non-Obstructive VibeLoop Logo Watermark in top-right safe corner:
          drawOfficialVibeLoopCornerWatermark(ctx, cw, ch, clip.creatorUsername, framePad);

          // Render crisp Share Border Overlay (outer perimeter + rounded inner frame + corner brackets)
          if (framePad > 0) {
            renderShareBorderOverlay(ctx, cw, ch, activeBorder, scaleFactor, elapsed);
          }
        };

        drawFrame();
        frameTimer = setInterval(drawFrame, 33);
      });

      if (isRunCancelled()) return;

      const outBlob = new Blob(chunks, { type: outMimeType });
      const outFile = new File([outBlob], `${safeFileBase}.${outExt}`, { type: outMimeType });
      const localBlobUrl = URL.createObjectURL(outBlob);
      instantMp4FileRef.current = outFile;
      setShareVideoFile(outFile);
      setSharePreviewBlobUrl(localBlobUrl);
      setSharePrepProgress(100);
      setSharePreparing(false);

      // Persist Studio-Effects + Share-Border + VibeLoop-watermarked MP4 (Version 5) so subsequent shares are instant
      if (session.authenticated && isMp4Output && !isRunCancelled()) {
        try {
          const upJson = await uploadMediaFile(outFile);
          if (upJson.videoUrl && !isRunCancelled()) {
            await fetch('/api/v1/feed', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'attach_share_mp4',
                videoId: clip.id,
                shareMp4Url: upJson.videoUrl,
                shareWatermarkVersion: CURRENT_SHARE_WATERMARK_VERSION,
                shareBorderStyle: activeBorder,
              }),
            });
            setVideos((prev) =>
              prev.map((v) =>
                v.id === clip.id
                  ? {
                      ...v,
                      shareMp4Url: upJson.videoUrl,
                      shareWatermarkVersion: CURRENT_SHARE_WATERMARK_VERSION,
                      shareBorderStyle: activeBorder,
                    }
                  : v
              )
            );
          }
        } catch {
          // Non-fatal: local baked MP4 blob remains ready to share immediately
        }
      }
    } catch {
      if (!isRunCancelled()) {
        setSharePreparing(false);
      }
    } finally {
      if (faceTimer) clearInterval(faceTimer);
      if (voBufferSource) {
        try {
          voBufferSource.stop();
        } catch {}
      }
      if (fallbackVoEl) {
        fallbackVoEl.pause();
        fallbackVoEl.src = '';
      }
      if (localVoBlobUrl) {
        URL.revokeObjectURL(localVoBlobUrl);
      }
      if (srcVid) {
        srcVid.pause();
        srcVid.src = '';
        srcVid.remove();
      }
      if (localSrcBlobUrl) {
        URL.revokeObjectURL(localSrcBlobUrl);
      }
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
    }
  };

  const handleShareClip = () => {
    if (!current) return;
    const initialBorder = normalizeShareBorderStyle(current.shareBorderStyle);
    setQueuedShareTarget(null);
    setReadyToSendTarget(null);
    setShareDeliveryMode('app_video');
    setShareBorderStyle(initialBorder);
    setShowShareModal(true);
    prepareShareableMp4(current, false, initialBorder);
  };

  const skipBakeAndUseInstantMp4 = async () => {
    if (!current) return;
    shareCancelRef.current = true;
    shareRunIdRef.current += 1;
    try {
      if (instantMp4FileRef.current && instantMp4FileRef.current.size <= 49 * 1024 * 1024) {
        const cached = instantMp4FileRef.current;
        setShareVideoFile(cached);
        setSharePreviewBlobUrl(URL.createObjectURL(cached));
        setSharePrepProgress(100);
        setSharePreparing(false);
        notify('✓ Official VibeLoop-Watermarked MP4 ready — click any social icon to send!');
        return;
      }

      // Always fetch/generate an Official VibeLoop-Watermarked MP4 (never raw unwatermarked videoUrl!)
      let targetUrl =
        current.shareMp4Url && String(current.shareMp4Url).includes('-vlwm-')
          ? current.shareMp4Url
          : current.broadcastMode === 'tv_broadcast'
          ? current.shareMp4Url || current.videoUrl
          : null;

      if (!targetUrl && current.videoUrl) {
        notify('🎬 Stamping Official VibeLoop Logo Watermark onto MP4...');
        const wmRes = await fetch('/api/v1/media/watermark', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ videoId: current.id }),
        });
        if (wmRes.ok) {
          const wmJson = await wmRes.json();
          if (wmJson?.shareMp4Url) targetUrl = wmJson.shareMp4Url;
        }
      }

      if (!targetUrl) {
        setSharePreparing(false);
        return;
      }

      const res = await fetch(targetUrl);
      if (res.ok) {
        const blob = await res.blob();
        if (blob.size <= 49 * 1024 * 1024) {
          const mp4File = new File(
            [blob],
            `VibeLoop-@${current.creatorUsername}-${current.id}.mp4`,
            { type: 'video/mp4' }
          );
          instantMp4FileRef.current = mp4File;
          setShareVideoFile(mp4File);
          setSharePreviewBlobUrl(URL.createObjectURL(blob));
          setSharePrepProgress(100);
          setSharePreparing(false);
          notify('✓ Official VibeLoop-Watermarked MP4 ready — click any social icon to send!');
          return;
        }
      }
      setSharePreparing(false);
    } catch {
      setSharePreparing(false);
    }
  };

  const logShareEvent = async (platform: string) => {
    if (!current) return;
    const vidId = current.id;
    setVideos((prev) =>
      prev.map((v) =>
        v.id === vidId ? { ...v, sharesCount: Number(v.sharesCount || 0) + 1 } : v
      )
    );
    await fetch('/api/v1/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'share_video', videoId: vidId, platform }),
    }).catch(() => {});
  };

  const triggerVideoFileDownload = (file: File) => {
    const dlUrl = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(dlUrl), 5000);
  };

  const triggerDirectUrlDownload = async (url: string, filename: string) => {
    if (
      url.startsWith('/api/v1/media/') ||
      url.startsWith('blob:') ||
      url.includes('.public.blob.vercel-storage.com/')
    ) {
      let dlHref = url;
      if (url.startsWith('/api/v1/media/')) {
        dlHref = `${url}${url.includes('?') ? '&' : '?'}download=1&name=${encodeURIComponent(filename)}`;
      } else if (url.includes('.public.blob.vercel-storage.com/')) {
        dlHref = `${url}${url.includes('?') ? '&' : '?'}download=1`;
      }
      const a = document.createElement('a');
      a.href = dlHref;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    try {
      const res = await fetch(url);
      if (res.ok) {
        const blob = await res.blob();
        triggerVideoFileDownload(new File([blob], filename, { type: blob.type || 'video/mp4' }));
        return;
      }
    } catch {}
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const launchDesktopAppProtocol = (uri: string) => {
    const a = document.createElement('a');
    a.href = uri;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const getBrowserPlatformShareUrl = (
    targetId: string,
    fallbackUrl: string,
    cleanCaptionPayload: string,
    publicVideoLink: string,
    captionOnlyPayload: string
  ) => {
    const browserUploadUrls: Record<string, string> = {
      whatsapp: `https://api.whatsapp.com/send/?text=${encodeURIComponent(cleanCaptionPayload)}&type=custom_url&app_absent=0`,
      messenger: 'https://www.messenger.com/',
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(publicVideoLink)}&quote=${encodeURIComponent(captionOnlyPayload)}`,
      linkedin: `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(
        cleanCaptionPayload
      )}`,
      instagram: 'https://www.instagram.com/',
    };
    return browserUploadUrls[targetId] || fallbackUrl;
  };

  const handleSocialChannelShare = async (
    target: {
      id: string;
      label: string;
      url: string;
      copyPayload: string;
      toastMessage: string;
    },
    forceInstantFallback = false
  ) => {
    if (!current) return;

    setQueuedShareTarget(null);
    setReadyToSendTarget(null);

    const isLocalHost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(window.location.origin);
    // Always share the public noctis.social link (localhost links are useless to recipients)
    const shareOrigin = isLocalHost ? 'https://noctis.social' : window.location.origin;
    const publicVideoLink = `${shareOrigin}/v/${encodeURIComponent(current.id)}`;
    const captionOnly = `${current.caption}\n🎬 @${current.creatorUsername} on VibeLoop`;
    const cleanCaptionPayload = `${captionOnly}\n${publicVideoLink}`;

    const destUrl = getBrowserPlatformShareUrl(
      target.id,
      target.url,
      cleanCaptionPayload,
      publicVideoLink,
      captionOnly
    );

    // Use baked v5 framed MP4 if ready, or pre-warmed instant MP4 if clicked before frame bake hits 100%
    const activeVideoFile = shareVideoFile || instantMp4FileRef.current;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(ua);
    const preferOsShareSheet = isMobileDevice;

    // If an oversize (> 49 MB) or .webm Live TV broadcast is actively compressing into a < 38 MB MP4 for OS Share Sheet,
    // queue the target so it never dumps bare text without the video (unless user clicks Instant Download & Open!)
    if (
      !forceInstantFallback &&
      shareDeliveryMode === 'app_video' &&
      preferOsShareSheet &&
      !activeVideoFile &&
      sharePreparing &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      setQueuedShareTarget(target);
      notify(
        `⏳ Compressing HD Broadcast into shareable MP4 (${sharePrepProgress}%) for ${target.label} — or click Instant Download & Share below!`
      );
      return;
    }

    const canNativeShareVideo =
      !forceInstantFallback &&
      shareDeliveryMode === 'app_video' &&
      preferOsShareSheet &&
      Boolean(activeVideoFile) &&
      (activeVideoFile?.size || 0) <= 49 * 1024 * 1024 &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [activeVideoFile as File] });

    if (canNativeShareVideo && activeVideoFile) {
      const outcome = await tryMainWindowMp4Share({
        file: activeVideoFile,
        filesOnly: target.id === 'whatsapp' || target.id === 'messenger',
        title: `@${current.creatorUsername} on VibeLoop`,
        text: captionOnly,
      });
      if (outcome === 'ABORTED') {
        return;
      }
      if (outcome === 'SHARED_OR_OPENED') {
        navigator.clipboard?.writeText(cleanCaptionPayload).catch(() => {});
        notify(`OS Share Sheet opened — select ${target.label} to send the MP4 video!`);
        logShareEvent(`${target.id}_video_file`);
        return;
      }
      if (outcome === 'NEEDS_FRESH_CLICK') {
        // Transient user gesture expired or main-window share hung — show 1-click green button backed by a fresh disposable <iframe allow="web-share">!
        setShareVideoFile(activeVideoFile);
        setReadyToSendTarget(target);
        notify(`🎬 Click the green button below to attach the MP4 video to ${target.label}!`);
        return;
      }
    }

    const fileToSave = activeVideoFile;
    const dlFileName =
      fileToSave?.name || `VibeLoop-@${current.creatorUsername}-${current.id}.mp4`;
    const watermarkedMediaUrl =
      current.shareMp4Url && String(current.shareMp4Url).includes('-vlwm-')
        ? current.shareMp4Url
        : `/api/v1/media/watermark?videoId=${encodeURIComponent(current.id)}`;

    // Unified Desktop & Fallback Social Video Flow (WhatsApp, LinkedIn, Facebook, Instagram, Messenger):
    // Opens target platform with Official VibeLoop Logo Card + opens SocialVideoPublisherModal with Official VibeLoop-Watermarked MP4!
    const ctx: SocialVideoShareContext = {
      platform: target.id as SocialPlatformId,
      videoId: current.id,
      creatorUsername: current.creatorUsername || 'creator',
      headlineTitle: current.caption || 'VibeLoop Video Broadcast',
      subtitleLine:
        current.broadcastMode === 'tv_broadcast'
          ? 'VIBELOOP TV BROADCAST'
          : 'VIBELOOP FEATURED VIDEO',
      descriptionLine: current.caption || '',
      durationSec: current.duration,
      ogCardUrl: `${shareOrigin}/api/v1/og/${encodeURIComponent(current.id)}`,
      captionOnly,
      publicVideoLink,
      dlFileName,
      mp4File: fileToSave || null,
      mediaUrl: watermarkedMediaUrl,
    };
    launchDesktopSocialVideoFlow(ctx);
    closeShareModal();
    setSocialPublisherCtx(ctx);
    notify(`Opened ${target.label} with your Official VibeLoop Card & Watermarked Video!`);
    await logShareEvent(`${target.id}_web_video`);
  };

  useEffect(() => {
    if (!showShareModal || sharePreparing || !queuedShareTarget) return;
    const pendingTarget = queuedShareTarget;
    setQueuedShareTarget(null);

    const supportsNativeFile =
      shareDeliveryMode === 'app_video' &&
      Boolean(shareVideoFile) &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [shareVideoFile as File] });

    const hasActiveUserGesture =
      typeof navigator !== 'undefined' &&
      Boolean((navigator as any).userActivation?.isActive);

    if (supportsNativeFile && !hasActiveUserGesture) {
      // Browser requires a fresh click to attach a File to navigator.share — show 1-click green button instead of sending text-only!
      setReadyToSendTarget(pendingTarget);
      notify(
        `🎬 Framed MP4 ready! Click "Send MP4 Video to ${pendingTarget.label}" to attach your video.`
      );
      return;
    }

    handleSocialChannelShare(pendingTarget);
  }, [showShareModal, sharePreparing, queuedShareTarget, shareDeliveryMode, shareVideoFile]);

  const handleCopyDirectLink = async () => {
    if (!current) return;
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(window.location.origin);
    const shareUrl = `${isLocal ? 'https://noctis.social' : window.location.origin}/v/${encodeURIComponent(current.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard fallback
    }
    closeShareModal();
    notify('Video player link copied to clipboard!');
    await logShareEvent('copy_link');
  };

  const handleDoubleClickLike = (e?: React.MouseEvent<HTMLElement>) => {
    if (!current) return;
    if (e && feedVideoRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      if (relX < 0.25) {
        seekRelativeSec(-10);
        return;
      }
      if (relX > 0.75) {
        seekRelativeSec(10);
        return;
      }
    }
    setHeartBurst(true);
    setTimeout(() => setHeartBurst(false), 700);
    if (!current.likedByViewer) {
      mutateFeed({ action: 'toggle_like', videoId: current.id });
    }
  };

  // Render caption or comment with clickable #hashtags, @mentions, and clickable 0:14 video timestamps
  const renderRichCaption = (captionText: string) => {
    const parts = String(captionText || '').split(
      /(#[a-zA-Z0-9_]{1,50}|@[a-zA-Z0-9_.]{3,30}|\b\d{1,2}:\d{2}\b)/g
    );
    return parts.map((part, idx) => {
      if (/^#[a-zA-Z0-9_]{1,50}$/.test(part)) {
        return (
          <Link
            key={idx}
            href={`/discover?q=${encodeURIComponent(part)}`}
            style={{ color: '#9D95FF', fontWeight: 700, textDecoration: 'none' }}
          >
            {part}
          </Link>
        );
      }
      if (/^@[a-zA-Z0-9_.]{3,30}$/.test(part)) {
        const handle = part.slice(1);
        return (
          <Link
            key={idx}
            href={`/u/${encodeURIComponent(handle)}`}
            style={{ color: '#21C9B7', fontWeight: 700, textDecoration: 'none' }}
          >
            {part}
          </Link>
        );
      }
      if (/^\d{1,2}:\d{2}$/.test(part)) {
        const [mm, ss] = part.split(':').map(Number);
        const totalSec = mm * 60 + ss;
        return (
          <button
            key={idx}
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              seekVideoToSec(totalSec, `⏱ ${part}`);
              notify(`⏱ Jumped video to ${part}`);
            }}
            title={`Jump video to ${part}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              padding: '1px 6px',
              margin: '0 2px',
              borderRadius: 6,
              border: '1px solid rgba(33, 201, 183, 0.45)',
              background: 'rgba(33, 201, 183, 0.16)',
              color: '#5EEAD4',
              fontSize: 11.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ⏱ {part}
          </button>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  // =========================================================
  // UPLOAD & LIVE CAMERA STUDIO HANDLERS
  // =========================================================
  const stopCameraStream = useCallback(() => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setCameraReady(false);
    setCameraConnecting(false);
    setIsRecording(false);
  }, []);

  const startCameraPreview = useCallback(async (): Promise<MediaStream | null> => {
    setStudioError(null);
    if (mediaStreamRef.current && mediaStreamRef.current.active) {
      setCameraReady(true);
      if (liveCamVideoRef.current && liveCamVideoRef.current.srcObject !== mediaStreamRef.current) {
        liveCamVideoRef.current.srcObject = mediaStreamRef.current;
        liveCamVideoRef.current.play().catch(() => {});
      }
      return mediaStreamRef.current;
    }

    setCameraConnecting(true);
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: true,
        });
      } catch {
        // Fallback if microphone is busy/unavailable: video-only stream
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      mediaStreamRef.current = stream;
      setCameraReady(true);
      setCameraConnecting(false);
      if (liveCamVideoRef.current) {
        liveCamVideoRef.current.srcObject = stream;
        liveCamVideoRef.current.play().catch(() => {});
      }
      return stream;
    } catch {
      setCameraReady(false);
      setCameraConnecting(false);
      setStudioError(
        'Camera permission was blocked or dismissed. Click the camera icon in your browser address bar to allow access, or use Upload Video File.'
      );
      return null;
    }
  }, []);

  // "Create" tab or Profile Drafts link here with ?create=1 or ?draft=<id>
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const wantCreate = sp.get('create') === '1';
    const draftParam = sp.get('draft');
    if (wantCreate || draftParam) {
      const url = new URL(window.location.href);
      url.searchParams.delete('create');
      url.searchParams.delete('draft');
      window.history.replaceState({}, '', url.pathname + url.search);
      setPendingCreate({ open: true, draftId: draftParam || null });
    }
  }, []);

  useEffect(() => {
    if (!sessionLoaded || !pendingCreate.open) return;
    const draftId = pendingCreate.draftId;
    setPendingCreate({ open: false, draftId: null });
    if (!session.authenticated) {
      notify('Sign in first to upload or record videos!');
      return;
    }
    if (feedVideoRef.current) {
      feedVideoRef.current.pause();
      setIsPlaying(false);
    }
    setStudioDraftId(draftId);
    setShowStudio(true);
  }, [sessionLoaded, pendingCreate, session.authenticated]);

  const openStudioModal = () => {
    if (!session.authenticated) {
      notify('Sign in first to upload or record videos!');
      return;
    }
    if (feedVideoRef.current) {
      feedVideoRef.current.pause();
      setIsPlaying(false);
    }
    setStudioDraftId(null);
    setStudioReplyComment(null);
    setShowStudio(true);
  };

  const closeStudioModal = () => {
    stopCameraStream();
    setStudioDraftId(null);
    setStudioReplyComment(null);
    setShowStudio(false);
  };

  const handleFilePicked = (file: File | undefined) => {
    setStudioError(null);
    setStreamedUploadMeta(null);
    if (!file) return;
    const maxBytes =
      studioBroadcastMode === 'short' ? 150 * 1024 * 1024 : 2 * 1024 * 1024 * 1024;
    if (file.size > maxBytes) {
      setStudioError(
        studioBroadcastMode === 'short'
          ? 'File exceeds 150 MB for Short Clips. Switch to Extended Segment (30m) or TV Broadcast (4 Hours) above for up to 2 GB!'
          : 'File exceeds the 2 GB maximum broadcast upload size.'
      );
      return;
    }
    const maxAllowedSec =
      studioBroadcastMode === 'tv_broadcast'
        ? 14400
        : studioBroadcastMode === 'segment'
        ? 1800
        : 60.5;
    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      const dur = Number.isFinite(probe.duration) ? probe.duration : 15;
      if (dur > maxAllowedSec) {
        setStudioError(
          studioBroadcastMode === 'short'
            ? `Video is ${formatBroadcastClock(dur)} — switch to "🎙 30m Interview" or "📺 4-Hour TV Broadcast" above to upload multi-minute or multi-hour videos!`
            : `Video exceeds maximum broadcast length (${formatBroadcastClock(maxAllowedSec)}).`
        );
        URL.revokeObjectURL(url);
        return;
      }
      const rounded = Math.max(1, Math.min(Math.floor(maxAllowedSec), Math.round(dur)));
      setClipDuration(rounded);
      setTrimStart(0);
      setTrimEnd(rounded);
      setSelectedFile(file);
      setPreviewUrl(url);
    };
    probe.onerror = () => {
      setStudioError('Could not read video file. Please select a valid MP4, MOV, or WebM clip.');
      URL.revokeObjectURL(url);
    };
    probe.src = url;
  };

  const toggleRecording = async () => {
    if (isRecording && mediaRecorderRef.current) {
      if (mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    let stream = mediaStreamRef.current;
    if (!stream || !stream.active) {
      stream = await startCameraPreview();
    }
    if (!stream) {
      return;
    }

    setStudioError(null);
    setStreamedUploadMeta(null);
    recordedChunksRef.current = [];

    const maxRecordSec =
      studioBroadcastMode === 'tv_broadcast'
        ? 14400
        : studioBroadcastMode === 'segment'
        ? 1800
        : 60;

    let rec: MediaRecorder;
    let preferredMime: string | undefined;
    try {
      preferredMime = [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4;codecs=avc1',
        'video/mp4',
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp9,opus',
        'video/webm',
      ].find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m));
      rec = preferredMime
        ? new MediaRecorder(stream, {
            mimeType: preferredMime,
            videoBitsPerSecond: 1_650_000,
          })
        : new MediaRecorder(stream);
    } catch {
      rec = new MediaRecorder(stream);
    }

    const rawMime = (rec.mimeType || preferredMime || 'video/mp4').toLowerCase();
    const isMp4 = rawMime.includes('mp4');
    const cleanType = isMp4 ? 'video/mp4' : 'video/webm';
    const ext = isMp4 ? 'mp4' : 'webm';

    // For Extended Interviews (30m) & Multi-Hour TV Broadcasts (Up to 4 Hours), stream chunks straight to disk!
    let streamFileName: string | null = null;
    let appendChain = Promise.resolve();
    if (studioBroadcastMode !== 'short') {
      try {
        const initRes = await fetch(
          `/api/v1/videos/stream-chunk?phase=init&mime=${encodeURIComponent(cleanType)}`,
          { method: 'POST' }
        );
        const initJson = await initRes.json();
        if (initRes.ok && initJson.fileName) {
          streamFileName = initJson.fileName;
        }
      } catch {
        streamFileName = null;
      }
    }

    mediaRecorderRef.current = rec;
    setRecordSeconds(0);
    setIsRecording(true);

    // Optional Browser Live Speech-to-Text for Auto-Captions (CC)
    try {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SR) {
        const sr = new SR();
        sr.continuous = true;
        sr.interimResults = true;
        sr.lang = 'en-US';
        sr.onresult = (ev: any) => {
          const text = Array.from(ev.results || [])
            .map((r: any) => r[0]?.transcript || '')
            .join(' ')
            .trim();
          if (text) setSpokenTranscript(text);
        };
        sr.start();
        speechRecRef.current = sr;
      }
    } catch {
      // SpeechRecognition optional
    }

    const startedAt = Date.now();
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    recordTimerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setRecordSeconds(elapsed);
      if (elapsed >= maxRecordSec && rec.state === 'recording') {
        rec.stop();
      }
    }, 400);

    rec.ondataavailable = (ev) => {
      if (!ev.data || ev.data.size <= 0) return;
      if (streamFileName) {
        const chunkBlob = ev.data;
        const targetFile = streamFileName;
        appendChain = appendChain
          .then(async () => {
            await fetch(
              `/api/v1/videos/stream-chunk?phase=append&file=${encodeURIComponent(targetFile)}`,
              { method: 'POST', body: chunkBlob }
            );
          })
          .catch(() => {});
      } else {
        recordedChunksRef.current.push(ev.data);
      }
    };

    rec.onstop = async () => {
      if (speechRecRef.current) {
        try {
          speechRecRef.current.stop();
        } catch {}
        speechRecRef.current = null;
      }
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }

      const dur = Math.max(1, Math.min(maxRecordSec, Math.round((Date.now() - startedAt) / 1000)));
      stopCameraStream();
      setClipDuration(dur);
      setTrimStart(0);
      setTrimEnd(dur);

      if (streamFileName) {
        setStreamFinalizing(true);
        try {
          await appendChain;
          const finRes = await fetch(
            `/api/v1/videos/stream-chunk?phase=finalize&file=${encodeURIComponent(
              streamFileName
            )}&mime=${encodeURIComponent(cleanType)}`,
            { method: 'POST' }
          );
          const finJson = await finRes.json();
          if (finRes.ok && finJson.videoUrl) {
            setStreamedUploadMeta({
              videoUrl: finJson.videoUrl,
              mimeType: finJson.mimeType || cleanType,
              sizeBytes: Number(finJson.sizeBytes) || 0,
            });
            setSelectedFile(
              new File([new Uint8Array(0)], streamFileName, { type: cleanType })
            );
            setPreviewUrl(finJson.videoUrl);
            setStreamFinalizing(false);
            return;
          }
        } catch {}
        setStreamFinalizing(false);
      }

      const blob = new Blob(recordedChunksRef.current, { type: cleanType });
      const file = new File([blob], `vibeloop-camera-${Date.now()}.${ext}`, { type: cleanType });
      const url = URL.createObjectURL(blob);
      setSelectedFile(file);
      setPreviewUrl(url);
    };

    rec.start(streamFileName ? 2500 : 250);
  };

  const handlePublishClip = async () => {
    if (!selectedFile && !streamedUploadMeta) {
      setStudioError('Please choose an MP4 / MOV / WebM video file or record a broadcast first.');
      return;
    }
    setUploading(true);
    setUploadProgressPct(0);
    setStudioError(null);
    try {
      let finalUpload = streamedUploadMeta;
      if (!finalUpload && selectedFile) {
        try {
          finalUpload = await uploadMediaFile(selectedFile, {
            onProgress: (pct) => setUploadProgressPct(pct),
          });
        } catch (upErr: any) {
          setStudioError(upErr?.message || 'Video upload failed.');
          setUploading(false);
          return;
        }
      }

      if (!finalUpload) {
        setUploading(false);
        return;
      }

      const takeawayCard = normalizeTakeawayCard({
        title: uploadTakeawayTitle,
        bulletsText: uploadTakeawayBullets,
        ctaLabel: uploadTakeawayCtaLabel,
        ctaUrl: uploadTakeawayCtaUrl,
      });

      const pubOk = await mutateFeed(
        {
          action: 'publish_video',
          caption:
            uploadCaption ||
            (studioBroadcastMode === 'tv_broadcast'
              ? '📺 Live TV Broadcast & Press Briefing #VibeLoopTV #broadcast'
              : 'Shot on VibeLoop #creators'),
          spokenTranscript: spokenTranscript || uploadCaption || 'Shot on VibeLoop',
          soundTrackId: uploadSoundTrackId,
          visibility: uploadVisibility,
          broadcastMode: studioBroadcastMode,
          duration: Math.max(1, trimEnd - trimStart),
          trimStart,
          trimEnd,
          videoUrl: finalUpload.videoUrl,
          mimeType: finalUpload.mimeType,
          sizeBytes: finalUpload.sizeBytes,
          takeawayCard,
          hue1: Math.floor(Math.random() * 320),
        },
        studioBroadcastMode === 'tv_broadcast'
          ? '📺 TV Broadcast published live in Widescreen 16:9!'
          : 'Video uploaded with Auto-Captions & live in the feed!'
      );

      if (pubOk) {
        setActiveIndex(0);
        closeStudioModal();
      }
    } catch (err: any) {
      setStudioError(err?.message || 'Network error while publishing broadcast.');
    } finally {
      setUploading(false);
      setUploadProgressPct(0);
    }
  };

  // =========================================================
  // PHASE 3 (SPRINT 7): SIDE-BY-SIDE DUET & REACTION STUDIO
  // (Supports Pause-Clip-to-Comment -> Click-to-Continue Until Original Video Completes!)
  // =========================================================
  const stopDuetResources = useCallback(() => {
    setDuetSrcLock(null);
    if (duetDrawTimerRef.current) {
      clearInterval(duetDrawTimerRef.current);
      duetDrawTimerRef.current = null;
    }
    if (duetClockTimerRef.current) {
      clearInterval(duetClockTimerRef.current);
      duetClockTimerRef.current = null;
    }
    if (duetRecorderRef.current && duetRecorderRef.current.state === 'recording') {
      try {
        duetRecorderRef.current.stop();
      } catch {}
    }
    if (duetCamStreamRef.current) {
      duetCamStreamRef.current.getTracks().forEach((t) => t.stop());
      duetCamStreamRef.current = null;
    }
    if (duetAudioCtxRef.current) {
      duetAudioCtxRef.current.close().catch(() => {});
      duetAudioCtxRef.current = null;
    }
    duetRecordingRef.current = false;
    duetSourcePausedRef.current = false;
    setDuetRecording(false);
    setDuetSourcePaused(false);
  }, []);

  const openDuetStudio = () => {
    if (!current) return;
    if (!session.authenticated) {
      notify('Sign in first to record a Side-by-Side Duet or TV Interview!');
      return;
    }
    if (feedVideoRef.current) {
      feedVideoRef.current.pause();
      setIsPlaying(false);
    }
    setDuetError(null);
    setDuetFile(null);
    setDuetStreamedMeta(null);
    setDuetStreamFinalizing(false);
    if (duetPreviewUrl && duetPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(duetPreviewUrl);
    setDuetPreviewUrl(null);
    if (duetLocalSrcUrl && duetLocalSrcUrl.startsWith('blob:')) URL.revokeObjectURL(duetLocalSrcUrl);
    setDuetLocalSrcUrl(null);
    setDuetSessionKey((k) => k + 1);
    setDuetSeconds(0);
    setDuetPauseCount(0);
    setDuetSourcePaused(false);
    duetSourcePausedRef.current = false;
    setDuetSourceProgressSec(0);
    setDuetSourceTotalSec(Math.max(1, Number(current.trimEnd || current.duration || 15)));
    setDuetSourceCompleted(false);
    duetCompletionHandledRef.current = false;
    duetProceduralSecRef.current = 0;
    setDuetCommentBanner('');
    duetCommentBannerRef.current = '';
    setDuetTvHeadline('');
    duetTvHeadlineRef.current = '';
    setDuetCaption(`🎭 Duet with @${current.creatorUsername} — ${current.caption.slice(0, 70)} #duet`);
    setDuetTakeawayBullets('');
    setShowDuetModal(true);

    // Pre-buffer the original video into an in-memory Blob URL so intermittent Pause -> Comment -> Continue
    // (5x, 10x, or 20x!) NEVER drops an HTTP stream and always plays 100% to the very last frame!
    duetPrebufferRef.current = null;
    if (current.videoUrl && Number(current.sizeBytes || 0) <= 180 * 1024 * 1024) {
      const targetUrl = current.videoUrl;
      duetPrebufferRef.current = fetch(targetUrl)
        .then((r) => (r.ok ? r.blob() : null))
        .then((blob) => {
          if (blob && blob.size > 0) {
            const u = URL.createObjectURL(blob);
            setDuetLocalSrcUrl(u);
            return u;
          }
          return null;
        })
        .catch(() => null);
    }
  };

  const closeDuetStudio = () => {
    stopDuetResources();
    if (duetPreviewUrl && duetPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(duetPreviewUrl);
    setDuetPreviewUrl(null);
    if (duetLocalSrcUrl && duetLocalSrcUrl.startsWith('blob:')) URL.revokeObjectURL(duetLocalSrcUrl);
    setDuetLocalSrcUrl(null);
    setDuetFile(null);
    setDuetStreamedMeta(null);
    setDuetStreamFinalizing(false);
    setShowDuetModal(false);
  };

  // Pause ONLY the original creator's clip so you can speak/comment while your camera & mic keep recording,
  // then click Continue as many times as you like all the way until the original video finishes!
  const togglePauseDuetSource = async () => {
    const nextPaused = !duetSourcePausedRef.current;
    duetSourcePausedRef.current = nextPaused;
    setDuetSourcePaused(nextPaused);

    const srcEl = duetSrcVideoRef.current;
    if (srcEl && current?.videoUrl) {
      if (nextPaused) {
        srcEl.pause();
        setDuetPauseCount((c) => c + 1);
      } else {
        if (duetAudioCtxRef.current && duetAudioCtxRef.current.state === 'suspended') {
          await duetAudioCtxRef.current.resume().catch(() => {});
        }
        srcEl.loop = !duetRecordingRef.current;
        srcEl.muted = !duetRecordingRef.current;
        await srcEl.play().catch(() => {});
      }
    }
  };

  // Live 30fps Split-Screen / TV Studio / PiP Canvas Compositor when Duet Studio is open
  useEffect(() => {
    if (!showDuetModal || duetPreviewUrl || !current) return;
    let cancelled = false;

    const bootDuetPreview = async () => {
      try {
        let camStream = duetCamStreamRef.current;
        if (!camStream || !camStream.active) {
          try {
            camStream = await navigator.mediaDevices.getUserMedia({
              video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
              audio: true,
            });
          } catch {
            camStream = await navigator.mediaDevices.getUserMedia({ video: true });
          }
          if (cancelled) {
            camStream.getTracks().forEach((t) => t.stop());
            return;
          }
          duetCamStreamRef.current = camStream;
        }

        if (duetCamVideoRef.current) {
          duetCamVideoRef.current.srcObject = camStream;
          duetCamVideoRef.current.play().catch(() => {});
        }
        if (duetSrcVideoRef.current && current.videoUrl && !duetSourcePausedRef.current) {
          duetSrcVideoRef.current.play().catch(() => {});
        }
      } catch {
        if (!cancelled) {
          setDuetError(
            'Camera access is needed for Live Duet / Interview recording. Allow camera access in your browser address bar and try again.'
          );
        }
      }
    };

    bootDuetPreview();

    const drawFramedVideo = (
      ctx: CanvasRenderingContext2D,
      vid: HTMLVideoElement,
      rect: { x: number; y: number; width: number; height: number; borderRadius?: number },
      mirror = false,
      fitMode: 'contain' | 'cover' = 'contain'
    ) => {
      if (!vid || vid.videoWidth <= 0 || vid.videoHeight <= 0) return false;
      ctx.save();
      ctx.beginPath();
      if (rect.borderRadius && rect.borderRadius > 0) {
        ctx.roundRect(rect.x, rect.y, rect.width, rect.height, rect.borderRadius);
      } else {
        ctx.rect(rect.x, rect.y, rect.width, rect.height);
      }
      ctx.clip();

      ctx.fillStyle = '#05070D';
      ctx.fillRect(rect.x, rect.y, rect.width, rect.height);

      const scale =
        fitMode === 'contain'
          ? Math.min(rect.width / vid.videoWidth, rect.height / vid.videoHeight)
          : Math.max(rect.width / vid.videoWidth, rect.height / vid.videoHeight);
      const dw = vid.videoWidth * scale;
      const dh = vid.videoHeight * scale;
      const dx = rect.x + (rect.width - dw) / 2;
      const dy = rect.y + (rect.height - dh) / 2;

      if (mirror) {
        ctx.translate(rect.x * 2 + rect.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(vid, dx, dy, dw, dh);
      ctx.restore();
      return true;
    };

    let broadcastElapsedSec = 0;
    let prevTickMs = performance.now();
    if (duetDrawTimerRef.current) clearInterval(duetDrawTimerRef.current);
    duetDrawTimerRef.current = setInterval(() => {
      const nowMs = performance.now();
      const dtSec = Math.min(0.1, Math.max(0, (nowMs - prevTickMs) / 1000));
      prevTickMs = nowMs;
      if (duetRecordingRef.current) {
        broadcastElapsedSec += dtSec;
      } else {
        broadcastElapsedSec = 0;
      }

      const canvas = duetCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cw = canvas.width;
      const ch = canvas.height;
      const useTvUncropped = duetFrameFitRef.current === 'tv_uncropped';
      const isTvStudioBoxes = duetLayout === 'split_50_50' && useTvUncropped;

      const geom = isTvStudioBoxes
        ? {
            layout: 'split_50_50' as const,
            // Dead-center in the exact middle of the 1280×720 broadcast frame (y=190..530 -> center=360px, symmetric 24px margins/gap)!
            cameraRect: { x: 24, y: 190, width: 604, height: 340, borderRadius: 14 },
            sourceRect: { x: 652, y: 190, width: 604, height: 340, borderRadius: 14 },
          }
        : computeDuetFrameRects(duetLayout, cw, ch);

      // Studio Newsroom Backdrop
      if (isTvStudioBoxes) {
        const bgGrad = ctx.createLinearGradient(0, 0, cw, ch);
        bgGrad.addColorStop(0, '#070910');
        bgGrad.addColorStop(0.5, '#0D1220');
        bgGrad.addColorStop(1, '#070910');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, cw, ch);

        // Top Broadcast Studio Header Bar
        ctx.fillStyle = 'rgba(14, 18, 30, 0.92)';
        ctx.fillRect(0, 0, cw, 62);
        ctx.fillStyle = 'rgba(116, 102, 245, 0.35)';
        ctx.fillRect(0, 61, cw, 1);

        // Red ON-AIR / STUDIO Pill
        ctx.fillStyle = duetRecordingRef.current ? '#F43F5E' : '#34394C';
        ctx.beginPath();
        ctx.roundRect(22, 15, 114, 32, 999);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 13px sans-serif';
        ctx.fillText(duetRecordingRef.current ? '● ON AIR' : '● STUDIO', 40, 36);

        ctx.fillStyle = '#E4E4E7';
        ctx.font = '800 16px sans-serif';
        ctx.fillText('VIBELOOP TV • SPLIT-SCREEN INTERVIEW & COMMENTARY', 150, 37);

        if (duetRecordingRef.current) {
          ctx.fillStyle = '#8B80FA';
          ctx.font = '800 16px monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`REC ${formatBroadcastClock(broadcastElapsedSec)}`, cw - 24, 37);
          ctx.textAlign = 'start';
        }
      } else {
        ctx.fillStyle = '#10131D';
        ctx.fillRect(0, 0, cw, ch);
      }

      // Track Original Video Progress & True End-of-Video Detection (Never cuts off early!)
      const srcEl = duetSrcVideoRef.current;
      let srcCurSec = 0;
      let srcTotSec = Math.max(1, Number(current.trimEnd || current.duration || 15));

      if (srcEl && current.videoUrl) {
        if (Number.isFinite(srcEl.duration) && srcEl.duration > 0.5) {
          const hasExplicitTrim =
            Number(current.trimEnd) > 0 &&
            Number(current.duration) > 0 &&
            Number(current.trimEnd) < srcEl.duration - 1.0;
          srcTotSec = hasExplicitTrim ? Number(current.trimEnd) : srcEl.duration;
        }
        srcCurSec = srcEl.currentTime || 0;
        if (srcCurSec > srcTotSec) {
          srcTotSec = srcCurSec;
        }

        const recActiveEnough = nowMs - duetRecordingStartMsRef.current > 1200;
        const isTrulyEnded = Boolean(srcEl.ended) && !srcEl.seeking && recActiveEnough;

        if (
          duetRecordingRef.current &&
          !duetSourcePausedRef.current &&
          !duetCompletionHandledRef.current &&
          isTrulyEnded
        ) {
          duetCompletionHandledRef.current = true;
          srcEl.pause();
          setDuetSourceCompleted(true);
          beginDuetOutro();
        }
      } else {
        if (!duetSourcePausedRef.current && !duetCompletionHandledRef.current) {
          duetProceduralSecRef.current += dtSec;
        }
        srcCurSec = duetRecordingRef.current
          ? Math.min(srcTotSec, duetProceduralSecRef.current)
          : duetProceduralSecRef.current % srcTotSec;

        if (
          duetRecordingRef.current &&
          !duetSourcePausedRef.current &&
          !duetCompletionHandledRef.current &&
          duetProceduralSecRef.current >= srcTotSec
        ) {
          duetCompletionHandledRef.current = true;
          setDuetSourceCompleted(true);
          beginDuetOutro();
        }
      }

      setDuetSourceProgressSec(Number(srcCurSec.toFixed(1)));
      setDuetSourceTotalSec(Number(srcTotSec.toFixed(1)));

      const activeFit: 'contain' | 'cover' = useTvUncropped ? 'contain' : 'cover';

      // 1. Draw Original Creator Clip in sourceRect (100% uncropped in tv_uncropped!)
      const drewSrc =
        srcEl && current.videoUrl
          ? drawFramedVideo(ctx, srcEl, geom.sourceRect, false, activeFit)
          : false;

      if (!drewSrc) {
        const sRect = geom.sourceRect;
        const t = duetProceduralSecRef.current;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(sRect.x, sRect.y, sRect.width, sRect.height, sRect.borderRadius || 0);
        ctx.clip();
        const grad = ctx.createLinearGradient(
          sRect.x,
          sRect.y,
          sRect.x + sRect.width,
          sRect.y + sRect.height
        );
        grad.addColorStop(0, `hsl(${((current.hue1 ?? 198) + t * 18) % 360}, 62%, 16%)`);
        grad.addColorStop(1, `hsl(${((current.hue2 ?? 278) + t * 18) % 360}, 68%, 15%)`);
        ctx.fillStyle = grad;
        ctx.fillRect(sRect.x, sRect.y, sRect.width, sRect.height);

        for (let r = 0; r < 3; r++) {
          const rad = 52 + r * 36 + Math.sin(t * 2.4 + r) * 10;
          ctx.strokeStyle = r === 0 ? 'rgba(116, 102, 245,0.55)' : 'rgba(255,255,255,0.16)';
          ctx.lineWidth = r === 0 ? 3 : 1.5;
          ctx.beginPath();
          ctx.arc(sRect.x + sRect.width / 2, sRect.y + sRect.height * 0.44, rad, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = '#FAFAFA';
        ctx.font = '700 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          String(current.caption || '').slice(0, 46),
          sRect.x + sRect.width / 2,
          sRect.y + sRect.height * 0.76
        );
        ctx.textAlign = 'start';
        ctx.restore();
      }

      // 2. Draw Host / Viewer Live Camera in cameraRect (100% uncropped in tv_uncropped!)
      const camEl = duetCamVideoRef.current;
      const drewCam = camEl
        ? drawFramedVideo(ctx, camEl, geom.cameraRect, true, activeFit)
        : false;
      if (!drewCam) {
        ctx.fillStyle = '#1C2030';
        ctx.beginPath();
        ctx.roundRect(
          geom.cameraRect.x,
          geom.cameraRect.y,
          geom.cameraRect.width,
          geom.cameraRect.height,
          geom.cameraRect.borderRadius || 0
        );
        ctx.fill();
        ctx.fillStyle = '#A8AEC2';
        ctx.font = '700 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          'Connecting Camera...',
          geom.cameraRect.x + geom.cameraRect.width / 2,
          geom.cameraRect.y + geom.cameraRect.height / 2
        );
        ctx.textAlign = 'start';
      }

      // 3. Studio Borders, Speaker Nameplates & Progress Bars
      const srcPct = Math.min(1, Math.max(0, srcCurSec / Math.max(0.5, srcTotSec)));

      if (isTvStudioBoxes) {
        // Host Monitor Border
        ctx.strokeStyle = '#8B80FA';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(
          geom.cameraRect.x,
          geom.cameraRect.y,
          geom.cameraRect.width,
          geom.cameraRect.height,
          14
        );
        ctx.stroke();

        // Guest / Clip Monitor Border
        ctx.strokeStyle = duetSourcePausedRef.current ? '#21C9B7' : '#3F3F46';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(
          geom.sourceRect.x,
          geom.sourceRect.y,
          geom.sourceRect.width,
          geom.sourceRect.height,
          14
        );
        ctx.stroke();

        // Speaker Nameplates cleanly ABOVE the centered middle 16:9 monitors (y=134..178, ZERO overlap with faces!)
        ctx.fillStyle = 'rgba(17, 20, 32, 0.95)';
        ctx.beginPath();
        ctx.roundRect(geom.cameraRect.x, 134, geom.cameraRect.width, 44, 10);
        ctx.fill();
        ctx.fillStyle = '#8B80FA';
        ctx.font = '800 15px sans-serif';
        ctx.fillText(`🎙 HOST: @${session.profile?.username || 'you'}`, geom.cameraRect.x + 16, 162);

        ctx.fillStyle = 'rgba(17, 20, 32, 0.95)';
        ctx.beginPath();
        ctx.roundRect(geom.sourceRect.x, 134, geom.sourceRect.width, 44, 10);
        ctx.fill();
        ctx.fillStyle = duetSourcePausedRef.current ? '#21C9B7' : '#FAFAFA';
        ctx.font = '800 15px sans-serif';
        ctx.fillText(
          duetSourcePausedRef.current
            ? `⏸ PAUSED FOR COMMENTARY — @${current.creatorUsername}`
            : `🎬 FEATURED CLIP: @${current.creatorUsername}`,
          geom.sourceRect.x + 16,
          160
        );

        // Clip progress bar inside right nameplate
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(geom.sourceRect.x + 12, 171, geom.sourceRect.width - 24, 4);
        ctx.fillStyle = duetSourcePausedRef.current ? '#21C9B7' : '#8B80FA';
        ctx.fillRect(
          geom.sourceRect.x + 12,
          171,
          Math.round((geom.sourceRect.width - 24) * srcPct),
          4
        );
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(geom.sourceRect.x, geom.sourceRect.y + geom.sourceRect.height - 6, geom.sourceRect.width, 6);
        ctx.fillStyle = duetSourcePausedRef.current ? '#21C9B7' : '#8B80FA';
        ctx.fillRect(
          geom.sourceRect.x,
          geom.sourceRect.y + geom.sourceRect.height - 6,
          Math.round(geom.sourceRect.width * srcPct),
          6
        );

        if (geom.layout === 'pip_corner') {
          ctx.strokeStyle = '#8B80FA';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(
            geom.cameraRect.x,
            geom.cameraRect.y,
            geom.cameraRect.width,
            geom.cameraRect.height,
            geom.cameraRect.borderRadius || 18
          );
          ctx.stroke();
        } else {
          ctx.fillStyle = '#8B80FA';
          ctx.fillRect(Math.floor(cw / 2) - 2, 0, 4, ch);
        }

        const drawCornerTag = (label: string, x: number, y: number, color = '#FAFAFA') => {
          ctx.font = '800 14px sans-serif';
          const tw = ctx.measureText(label).width;
          ctx.fillStyle = 'rgba(9, 9, 11, 0.82)';
          ctx.beginPath();
          ctx.roundRect(x, y, tw + 20, 28, 999);
          ctx.fill();
          ctx.fillStyle = color;
          ctx.fillText(label, x + 10, y + 19);
        };

        drawCornerTag(
          `@${session.profile?.username || 'you'}`,
          geom.cameraRect.x + 14,
          geom.cameraRect.y + 14,
          '#7466F5'
        );
        drawCornerTag(
          `@${current.creatorUsername}`,
          geom.sourceRect.x + geom.sourceRect.width - 175,
          geom.sourceRect.y + 14,
          '#FAFAFA'
        );

        if (duetSourcePausedRef.current) {
          drawCornerTag(
            '⏸ CLIP PAUSED — COMMENTARY',
            geom.sourceRect.x + 14,
            geom.sourceRect.y + 14,
            '#21C9B7'
          );
        }
      }

      // 4. Television News Lower-Third Chyron & Live Commentary Banner
      const headlineText = duetTvHeadlineRef.current.trim();
      const bannerText = duetCommentBannerRef.current.trim();

      if (isTvStudioBoxes || headlineText || bannerText) {
        const primaryLine =
          headlineText ||
          bannerText ||
          `Discussion with @${current.creatorUsername}: ${String(current.caption || '').slice(0, 62)}`;
        const subLine =
          headlineText && bannerText
            ? `💬 ${bannerText}`
            : `VibeLoop Broadcast • @${session.profile?.username || 'host'} & @${current.creatorUsername}`;

        const chyronY = isTvStudioBoxes ? 550 : ch - 102;
        ctx.fillStyle = 'rgba(9, 11, 18, 0.94)';
        ctx.strokeStyle = duetSourcePausedRef.current ? '#21C9B7' : '#8B80FA';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(24, chyronY, cw - 48, 72, 12);
        ctx.fill();
        ctx.stroke();

        // Left Broadcast Tag Block
        ctx.fillStyle = duetSourcePausedRef.current ? '#21C9B7' : '#F43F5E';
        ctx.beginPath();
        ctx.roundRect(24, chyronY, 146, 72, [12, 0, 0, 12]);
        ctx.fill();
        ctx.fillStyle = duetSourcePausedRef.current ? '#10131D' : '#FFFFFF';
        ctx.font = '900 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(duetSourcePausedRef.current ? 'COMMENTARY' : 'LIVE REPORT', 97, chyronY + 42);
        ctx.textAlign = 'start';

        ctx.fillStyle = '#FAFAFA';
        ctx.font = '800 19px sans-serif';
        ctx.fillText(primaryLine.slice(0, 68), 188, chyronY + 31);

        ctx.fillStyle = '#A8AEC2';
        ctx.font = '600 14px sans-serif';
        ctx.fillText(subLine.slice(0, 88), 188, chyronY + 55);
      }

      // 5. Built-in [V] VibeLoop • @username Watermark Badge (so recorded Duets share in 0.0s!)
      const hostHandle = `@${session.profile?.username || 'you'}`;
      ctx.font = '900 16px sans-serif';
      const wBrand = ctx.measureText('VibeLoop').width;
      ctx.font = '700 12px sans-serif';
      const wHandle = ctx.measureText(hostHandle).width;
      const badgeW = Math.round(54 + Math.max(wBrand, wHandle));
      const badgeH = 48;
      const badgeX = cw - badgeW - 24;
      const badgeY = ch - badgeH - 18;

      ctx.fillStyle = 'rgba(9, 9, 11, 0.86)';
      ctx.strokeStyle = 'rgba(116, 102, 245, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#8B80FA';
      ctx.beginPath();
      ctx.roundRect(badgeX + 10, badgeY + 9, 30, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#10131D';
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('V', badgeX + 25, badgeY + 30);
      ctx.textAlign = 'start';

      ctx.fillStyle = '#FAFAFA';
      ctx.font = '900 15px sans-serif';
      ctx.fillText('VibeLoop', badgeX + 46, badgeY + 22);
      ctx.fillStyle = '#8B80FA';
      ctx.font = '700 12px sans-serif';
      ctx.fillText(hostHandle, badgeX + 46, badgeY + 39);

      // 6. VibeLoop Signature End Card (shown when the duet video ends or you press Stop)
      if (duetOutroStartMsRef.current > 0) {
        const outroElapsed = performance.now() - duetOutroStartMsRef.current;
        const ratio = Math.min(1, outroElapsed / DUET_OUTRO_MS);
        const fadeIn = Math.min(1, outroElapsed / 350);
        const pop = Math.min(1, outroElapsed / 450);
        const ease = 1 - Math.pow(1 - pop, 3);
        const sc = ch / 720;
        const cx = cw / 2;
        const cy = ch / 2;

        ctx.save();
        ctx.globalAlpha = fadeIn;
        const bg = ctx.createLinearGradient(0, 0, cw, ch);
        bg.addColorStop(0, '#10131D');
        bg.addColorStop(1, '#0F172A');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cw, ch);

        const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(cw, ch) * 0.5);
        aura.addColorStop(0, 'rgba(116, 102, 245, 0.22)');
        aura.addColorStop(1, 'rgba(9, 9, 11, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, cw, ch);

        const box = Math.round(110 * sc * (0.75 + 0.25 * ease));
        const boxY = cy - Math.round(120 * sc);

        ctx.strokeStyle = `rgba(116, 102, 245, ${Math.max(0, 0.55 - ratio * 0.45)})`;
        ctx.lineWidth = Math.max(2, 3 * sc);
        ctx.beginPath();
        ctx.arc(cx, boxY + box / 2, box * (0.68 + ratio * 0.4), 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#8B80FA';
        ctx.beginPath();
        ctx.roundRect(cx - box / 2, boxY, box, box, Math.round(26 * sc));
        ctx.fill();
        ctx.fillStyle = '#10131D';
        ctx.font = `900 ${Math.round(64 * sc)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('V', cx, boxY + box / 2 + 2 * sc);

        ctx.fillStyle = '#FAFAFA';
        ctx.font = `900 ${Math.round(52 * sc)}px sans-serif`;
        ctx.fillText('VibeLoop', cx, boxY + box + Math.round(52 * sc));

        ctx.font = `800 ${Math.round(26 * sc)}px sans-serif`;
        const hw = ctx.measureText(hostHandle).width;
        const pw = Math.round(hw + 50 * sc);
        const ph = Math.round(48 * sc);
        const py = boxY + box + Math.round(92 * sc);
        ctx.fillStyle = 'rgba(116, 102, 245, 0.14)';
        ctx.strokeStyle = 'rgba(116, 102, 245, 0.55)';
        ctx.lineWidth = Math.max(1.5, 2 * sc);
        ctx.beginPath();
        ctx.roundRect(cx - pw / 2, py, pw, ph, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#8B80FA';
        ctx.fillText(hostHandle, cx, py + ph / 2 + 1);

        ctx.fillStyle = '#A8AEC2';
        ctx.font = `600 ${Math.round(20 * sc)}px sans-serif`;
        ctx.fillText('Watch & Create on VibeLoop', cx, py + ph + Math.round(38 * sc));

        ctx.textAlign = 'start';
        ctx.textBaseline = 'alphabetic';
        ctx.restore();

        if (outroElapsed >= DUET_OUTRO_MS) {
          duetOutroStartMsRef.current = 0;
          if (duetRecorderRef.current && duetRecorderRef.current.state === 'recording') {
            duetRecorderRef.current.stop();
          }
          duetRecordingRef.current = false;
          setDuetRecording(false);
        }
      }
    }, 33);

    return () => {
      cancelled = true;
      if (duetDrawTimerRef.current) {
        clearInterval(duetDrawTimerRef.current);
        duetDrawTimerRef.current = null;
      }
    };
  }, [showDuetModal, duetPreviewUrl, duetLayout, current, session.profile?.username, duetSessionKey]);

  const toggleDuetRecording = async () => {
    if (duetRecording && duetRecorderRef.current) {
      // Always close with the VibeLoop signature end card instead of freezing on the last frame
      beginDuetOutro();
      return;
    }
    duetOutroStartMsRef.current = 0;
    if (duetPreparing) return;

    const canvas = duetCanvasRef.current;
    if (!canvas) return;
    setDuetError(null);
    setDuetStreamedMeta(null);

    // Make sure the ORIGINAL clip is fully downloaded into memory before recording starts. Streaming a big clip
    // while recording makes it stall (frozen video + silent audio) and is what muted the featured clip in duets.
    if (duetPrebufferRef.current) {
      setDuetPreparing(true);
      try {
        const ready = await Promise.race([
          duetPrebufferRef.current,
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 120000)),
        ]);
        if (ready) {
          const t0 = Date.now();
          while (Date.now() - t0 < 10000) {
            const el = duetSrcVideoRef.current;
            if (el && el.currentSrc.startsWith('blob:') && el.readyState >= 3) break;
            await new Promise((r) => setTimeout(r, 100));
          }
        }
      } finally {
        setDuetPreparing(false);
      }
    }
    // Reset state cleanly so intermittent Pause -> Comment -> Continue runs from 0:00 all the way to true EOF!
    duetSourcePausedRef.current = false;
    setDuetSourcePaused(false);
    setDuetPauseCount(0);
    setDuetSourceCompleted(false);
    duetCompletionHandledRef.current = false;
    duetProceduralSecRef.current = 0;
    duetRecordingStartMsRef.current = performance.now();

    const srcEl = duetSrcVideoRef.current;
    setDuetSrcLock(srcEl?.getAttribute('src') || null);
    if (srcEl && current?.videoUrl) {
      srcEl.pause();
      srcEl.loop = false;
      srcEl.muted = false;

      // WebM clips recorded via MediaRecorder have Infinity duration (no seek table):
      // calling .load() on our in-memory Blob URL restarts the WebM demuxer cleanly at 0.000s!
      if (!Number.isFinite(srcEl.duration)) {
        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            resolve();
          };
          srcEl.addEventListener('loadeddata', finish, { once: true });
          setTimeout(finish, 450);
          srcEl.load();
        });
      } else {
        const startAt = current.trimStart || 0;
        if (Math.abs((srcEl.currentTime || 0) - startAt) > 0.15) {
          await new Promise<void>((resolve) => {
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              resolve();
            };
            srcEl.addEventListener('seeked', finish, { once: true });
            setTimeout(finish, 300);
            srcEl.currentTime = startAt;
          });
        }
      }
    }

    let mixedAudioTracks: MediaStreamTrack[] = [];
    let connectSourceAudio: (() => void) | null = null;
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (AC) {
        const ac = new AC();
        if (ac.state === 'suspended') {
          await ac.resume().catch(() => {});
        }
        duetAudioCtxRef.current = ac;
        const dest = ac.createMediaStreamDestination();
        if (duetCamStreamRef.current && duetCamStreamRef.current.getAudioTracks().length > 0) {
          const micSrc = ac.createMediaStreamSource(
            new MediaStream(duetCamStreamRef.current.getAudioTracks())
          );
          micSrc.connect(dest);
        }
        if (srcEl && current?.videoUrl) {
          // The ORIGINAL clip's sound is tapped from the playing element. The tap is made AFTER playback has
          // started (tracks only exist once the media is decoding) and is retried / re-attached when tracks
          // appear late, so the featured clip is never silent in the recorded duet.
          const connected = new Set<string>();
          const tryConnect = () => {
            try {
              const capFn = (srcEl as any).captureStream || (srcEl as any).mozCaptureStream;
              if (typeof capFn !== 'function') return;
              const vidStream: MediaStream = capFn.call(srcEl);
              const hook = (t: MediaStreamTrack) => {
                if (connected.has(t.id)) return;
                connected.add(t.id);
                ac.createMediaStreamSource(new MediaStream([t])).connect(dest);
              };
              vidStream.getAudioTracks().forEach(hook);
              vidStream.addEventListener('addtrack', (ev: any) => {
                if (ev.track?.kind === 'audio') hook(ev.track);
              });
            } catch {}
          };
          connectSourceAudio = () => {
            tryConnect();
            // Late-start safety nets: if no audio was found yet, look again once the clip is really playing
            setTimeout(() => connected.size === 0 && duetRecordingRef.current && tryConnect(), 500);
            setTimeout(() => connected.size === 0 && duetRecordingRef.current && tryConnect(), 1500);
            setTimeout(() => connected.size === 0 && duetRecordingRef.current && tryConnect(), 3500);
          };
        }
        mixedAudioTracks = dest.stream.getAudioTracks();
      }
    } catch {
      if (duetCamStreamRef.current) {
        mixedAudioTracks = duetCamStreamRef.current.getAudioTracks();
      }
    }

    if (srcEl && current?.videoUrl) {
      duetRecordingStartMsRef.current = performance.now();
      srcEl.muted = false;
      srcEl.volume = 1;
      await srcEl.play().catch(() => {});
      connectSourceAudio?.();
    }

    const compositeStream = new MediaStream([
      ...canvas.captureStream(30).getVideoTracks(),
      ...mixedAudioTracks,
    ]);

    const preferredMime = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ].find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m));

    const chunks: Blob[] = [];
    const rec = preferredMime
      ? new MediaRecorder(compositeStream, {
          mimeType: preferredMime,
          videoBitsPerSecond: 1_650_000,
        })
      : new MediaRecorder(compositeStream);

    const rawMime = (rec.mimeType || preferredMime || 'video/mp4').toLowerCase();
    const isMp4 = rawMime.includes('mp4');
    const cleanType = isMp4 ? 'video/mp4' : 'video/webm';
    const ext = isMp4 ? 'mp4' : 'webm';

    duetRecorderRef.current = rec;
    setDuetSeconds(0);
    duetRecordingRef.current = true;
    setDuetRecording(true);

    const maxDuetBroadcastSec = 14400; // Up to 4 Hours continuous interview / commentary!
    const startedAt = Date.now();
    if (duetClockTimerRef.current) clearInterval(duetClockTimerRef.current);
    duetClockTimerRef.current = setInterval(() => {
      const sec = Math.floor((Date.now() - startedAt) / 1000);
      setDuetSeconds(sec);
      if (sec >= maxDuetBroadcastSec && rec.state === 'recording') {
        rec.stop();
      }
    }, 350);

    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    rec.onstop = () => {
      if (duetClockTimerRef.current) {
        clearInterval(duetClockTimerRef.current);
        duetClockTimerRef.current = null;
      }
      const dur = Math.max(
        1,
        Math.min(maxDuetBroadcastSec, Math.round((Date.now() - startedAt) / 1000))
      );
      setDuetSeconds(dur);
      stopDuetResources();

      const blob = new Blob(chunks, { type: cleanType });
      const file = new File([blob], `vibeloop-duet-${Date.now()}.${ext}`, { type: cleanType });
      setDuetFile(file);
      setDuetPreviewUrl(URL.createObjectURL(blob));
    };

    rec.start(250);
  };

  const handlePublishDuet = async () => {
    if ((!duetFile && !duetStreamedMeta) || !current) return;
    setDuetPublishing(true);
    setDuetError(null);
    try {
      let finalUpload = duetStreamedMeta;
      if (!finalUpload && duetFile) {
        try {
          finalUpload = await uploadMediaFile(duetFile);
        } catch (upErr: any) {
          setDuetError(upErr?.message || 'Duet upload failed.');
          setDuetPublishing(false);
          return;
        }
      }

      if (!finalUpload) {
        setDuetPublishing(false);
        return;
      }

      const takeawayCard = normalizeTakeawayCard({
        title: 'Broadcast & Duet Takeaways',
        bulletsText: duetTakeawayBullets,
      });

      const ok = await mutateFeed(
        {
          action: 'publish_video',
          caption: duetCaption || `🎭 Duet with @${current.creatorUsername} #duet`,
          spokenTranscript: [duetTvHeadline, duetCommentBanner]
            .filter(Boolean)
            .join(' • '),
          soundTrackId: current.soundTrack?.id || 'original',
          visibility: 'public',
          broadcastMode: 'tv_broadcast',
          duration: Math.max(1, duetSeconds || 15),
          trimStart: 0,
          trimEnd: Math.max(1, duetSeconds || 15),
          videoUrl: finalUpload.videoUrl,
          mimeType: finalUpload.mimeType,
          sizeBytes: finalUpload.sizeBytes,
          shareMp4Url: finalUpload.videoUrl.endsWith('.mp4') ? finalUpload.videoUrl : undefined,
          shareWatermarkVersion: finalUpload.videoUrl.endsWith('.mp4') ? 3 : undefined,
          duetOfVideoId: current.id,
          duetLayout,
          takeawayCard,
          hue1: Math.floor(Math.random() * 320),
        },
        `📺 Published Uncropped Broadcast Duet with @${current.creatorUsername}!`
      );
      if (ok) {
        setActiveIndex(0);
        closeDuetStudio();
      }
    } catch {
      setDuetError('Network error while publishing Duet.');
    } finally {
      setDuetPublishing(false);
    }
  };

  const renderCommentCard = (c: any, isReply = false, rootId?: string) => {
    const isOwnComment =
      session.user?.id === c.authorId ||
      c.authorId === `guest:${guestClientId}`;
    const replyParentId = rootId || c.id;

    return (
      <div
        key={c.id}
        style={{
          padding: isReply ? '9px 11px' : '11px 12px',
          borderRadius: 12,
          background: isReply ? '#222638' : '#282D40',
          borderLeft: isReply ? '2px solid #34394C' : 'none',
          marginLeft: isReply ? 16 : 0,
          fontSize: 13,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Link
              href={`/u/${encodeURIComponent(c.authorUsername)}`}
              style={{ fontWeight: 700, color: '#9D95FF', textDecoration: 'none', fontSize: 12 }}
            >
              @{c.authorUsername}
            </Link>
            {c.slideBadge && (
              <span
                style={{
                  padding: '1px 6px',
                  borderRadius: 6,
                  background: 'rgba(33, 201, 183, 0.16)',
                  border: '1px solid rgba(33, 201, 183, 0.45)',
                  color: '#5EEAD4',
                  fontSize: 10,
                  fontWeight: 800,
                }}
              >
                📊 {c.slideBadge}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => mutateFeed({ action: 'like_comment', commentId: c.id })}
              style={{
                ...commentActionBtnStyle,
                color: c.likedByViewer ? '#FB7185' : '#A8AEC2',
              }}
              title="Like comment"
            >
              ♥ {Number(c.likesCount || 0) > 0 ? c.likesCount : ''}
            </button>
            <button
              type="button"
              onClick={() => setReplyTarget({ id: replyParentId, username: c.authorUsername })}
              style={commentActionBtnStyle}
            >
              Reply
            </button>
            <button
              type="button"
              onClick={() => {
                if (!session.authenticated) {
                  notify('Sign in first to post a video reply!');
                  return;
                }
                setShowCommentsSheet(false);
                setStudioDraftId(null);
                setStudioReplyComment({
                  commentId: c.id,
                  authorUsername: c.authorUsername,
                  excerpt: c.body,
                });
                setShowStudio(true);
              }}
              style={{ ...commentActionBtnStyle, color: '#21C9B7' }}
              title={`Record or upload a Video Reply to @${c.authorUsername}`}
            >
              📹 Video Reply
            </button>
            {isOwnComment ? (
              <button
                type="button"
                onClick={() => mutateFeed({ action: 'delete_comment', commentId: c.id }, 'Comment deleted')}
                style={{ ...commentActionBtnStyle, color: '#FDA4AF' }}
              >
                Delete
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  mutateFeed(
                    {
                      action: 'report',
                      targetType: 'comment',
                      targetId: c.id,
                      reason: `Flagged comment by @${c.authorUsername}`,
                    },
                    'Comment reported to Trust & Safety'
                  )
                }
                style={{ ...commentActionBtnStyle, color: '#8B91A8' }}
                title="Report comment"
              >
                Report
              </button>
            )}
          </div>
        </div>

        <div style={{ marginTop: 4, color: '#E4E4E7', lineHeight: 1.4 }}>
          {(() => {
            const rawBody = String(c.body || '');
            const vnMatch = rawBody.match(/^\[VLVN_AUDIO:([^:\]]+):([^\]]+)\]\s*(.*)$/);
            if (!vnMatch) return renderRichCaption(rawBody);
            const [, audioUrl, durLabel, restText] = vnMatch;
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 10px',
                    borderRadius: 10,
                    background: 'rgba(33, 201, 183, 0.14)',
                    border: '1px solid rgba(33, 201, 183, 0.45)',
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 900, color: '#5EEAD4', whiteSpace: 'nowrap' }}>
                    🎙️ VLVN ({durLabel})
                  </span>
                  <audio
                    src={audioUrl}
                    controls
                    preload="metadata"
                    style={{ height: 28, width: '100%', maxWidth: 210 }}
                  />
                </div>
                {restText && <div>{renderRichCaption(restText)}</div>}
              </div>
            );
          })()}
        </div>
      </div>
    );
  };

  if (!sessionLoaded) {
    return (
      <div
        className="vl-root"
        style={{
          minHeight: '100vh',
          background: '#071A12',
          color: '#F4F6F0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 800,
          fontSize: 15,
          letterSpacing: 0.2,
        }}
      >
        Loading VibeLoop Suite…
      </div>
    );
  }

  if (!session.authenticated) {
    return <VibeLoopSuitePage />;
  }

  return (
    <div className="vl-root" style={{ minHeight: '100vh', background: '#10131D', color: '#FAFAFA', display: 'flex', flexDirection: 'column' }}>
      <style>{`
        @keyframes vlreactFloatUp {
          0% { transform: translateY(0) scale(0.82); opacity: 1; }
          60% { transform: translateY(-96px) scale(1.16); opacity: 0.92; }
          100% { transform: translateY(-175px) scale(0.95); opacity: 0; }
        }
        .vl-stage.vl-zen-active .vl-rail,
        .vl-stage.vl-zen-active [data-vlchap-bar="true"] {
          opacity: 0 !important;
          pointer-events: none !important;
          transition: opacity 0.28s ease;
        }
      `}</style>
      {/* Clean Consumer Top Header */}
      <header
        className="vl-header"
        style={{
          height: 64,
          width: '100%',
          boxSizing: 'border-box',
          borderBottom: '1px solid #2C3144',
          padding: '0 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          background: '#10131D',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <VibeLoopAppLauncher
            activeView={vlView}
            onSelectView={(v) => {
              setVlBlade(null);
              setVlView(v);
              if (v === 'for_you') setMode('for_you');
            }}
            onOpenCreate={openStudioModal}
          />
          <Link href="/" onClick={() => { setVlView('for_you'); setVlBlade(null); }} style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#FAFAFA' }}>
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
              VibeLoop
            </span>
          </Link>
        </div>

        {/* Amazon / eBay Predictive Cross-Platform Search Input (Products, Bazaar Companies, Creators & Videos) */}
        <div className="vl-search" style={{ flex: 1, maxWidth: 460, position: 'relative' }}>
          <input
            value={search}
            onFocus={() => setGlobalSearchOpen(true)}
            onBlur={() => setTimeout(() => setGlobalSearchOpen(false), 180)}
            onChange={(e) => {
              const val = e.target.value;
              setActiveIndex(0);
              setSearch(val);
              setGlobalSearchOpen(true);
              if (vlView === 'market' && typeof window !== 'undefined') {
                window.dispatchEvent(
                  new CustomEvent('vl:market-quick-search', { detail: { query: val } })
                );
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setGlobalSearchOpen(false);
            }}
            placeholder='Type first letters (e.g. "dji", "son", "mic", "@maya") for products, companies & videos…'
            style={{
              width: '100%',
              padding: '9px 34px 9px 16px',
              borderRadius: 999,
              border: globalSearchOpen ? '1.5px solid #10B981' : '1px solid #34394C',
              background: '#1C2030',
              color: '#FAFAFA',
              fontSize: 13,
              boxSizing: 'border-box',
              outline: 'none',
            }}
          />
          {search && (
            <button
              onClick={() => {
                setSearch('');
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(
                    new CustomEvent('vl:market-quick-search', { detail: { query: '' } })
                  );
                }
              }}
              style={{
                position: 'absolute',
                right: 10,
                top: 7,
                background: 'none',
                border: 'none',
                color: '#A8AEC2',
                cursor: 'pointer',
                fontSize: 13,
              }}
              title="Clear filter"
            >
              ✕
            </button>
          )}

          {globalSearchOpen && (() => {
            const q = search.trim().toLowerCase();
            const tokens = q.split(/\s+/).filter(Boolean);
            const matchTokens = (haystack: string) => {
              if (!tokens.length) return true;
              const low = haystack.toLowerCase();
              return tokens.every((t) => low.includes(t));
            };

            const matchedProducts = (q
              ? globalMarketItems.filter((p) =>
                  matchTokens(`${p.title || ''} ${p.brand || ''} ${p.category || ''} ${p.sku || ''} ${p.specs || ''}`)
                )
              : globalMarketItems.slice(0, 4)
            ).slice(0, 5);

            const matchedCompanies = (q
              ? globalMarketCompanies.filter((c) =>
                  matchTokens(`${c.name || ''} ${c.catName || ''} ${c.products || ''}`)
                )
              : globalMarketCompanies.slice(0, 3)
            ).slice(0, 4);

            const matchedVideos = (q
              ? videos.filter((v) =>
                  matchTokens(`${v.creatorUsername || ''} ${v.creatorDisplayName || ''} ${v.caption || ''}`)
                )
              : videos.slice(0, 3)
            ).slice(0, 4);

            return (
              <div
                onMouseDown={(e) => e.preventDefault()}
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  left: 0,
                  right: 0,
                  minWidth: 'min(420px, calc(100vw - 24px))',
                  zIndex: 999,
                  borderRadius: 16,
                  background: '#131826',
                  border: '1px solid #34394C',
                  boxShadow: '0 24px 64px rgba(0, 0, 0, 0.82)',
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  maxHeight: 'min(480px, 64dvh)',
                  overflowY: 'auto',
                }}
              >
                {/* 1. Market Products Match */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 10.5, fontWeight: 800, color: '#34D399', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      🛍️ VL Market Products &amp; Studio Gear
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setVlView('market');
                        setGlobalSearchOpen(false);
                        setTimeout(() => {
                          window.dispatchEvent(
                            new CustomEvent('vl:market-quick-search', { detail: { query: search } })
                          );
                        }, 40);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#38BDF8',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Search All in VL Market →
                    </button>
                  </div>
                  {matchedProducts.length === 0 ? (
                    <div style={{ fontSize: 11.5, color: '#94A3B8', padding: '4px 0' }}>
                      No product matches for &ldquo;{search}&rdquo;
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {matchedProducts.map((prod) => (
                        <div
                          key={prod.id}
                          onClick={() => {
                            setVlView('market');
                            setGlobalSearchOpen(false);
                            setTimeout(() => {
                              window.dispatchEvent(
                                new CustomEvent('vl:market-quick-search', {
                                  detail: {
                                    query: prod.title,
                                    productId: prod.id,
                                    productTitle: prod.title,
                                  },
                                })
                              );
                            }, 50);
                          }}
                          style={{
                            padding: '7px 10px',
                            borderRadius: 10,
                            background: '#1A2033',
                            border: '1px solid #262E45',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                            <img
                              src={prod.imageUrl}
                              alt={prod.title}
                              style={{ width: 32, height: 32, borderRadius: 7, objectFit: 'cover', flexShrink: 0 }}
                            />
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: 12,
                                  fontWeight: 800,
                                  color: '#F8FAFC',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {prod.title}
                              </div>
                              <div style={{ fontSize: 10.5, color: '#94A3B8' }}>
                                {prod.brand} · {prod.category}
                              </div>
                            </div>
                          </div>
                          <span style={{ fontSize: 12.5, fontWeight: 900, color: '#34D399', flexShrink: 0 }}>
                            ${Number(prod.priceUsd || 0).toFixed(0)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Bazaar Connected Companies */}
                {matchedCompanies.length > 0 && (
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#38BDF8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>
                      🏢 Bazaar Connected Companies
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {matchedCompanies.map((comp) => (
                        <button
                          key={comp.id}
                          type="button"
                          onClick={() => {
                            setVlView('market');
                            setGlobalSearchOpen(false);
                            setTimeout(() => {
                              window.dispatchEvent(
                                new CustomEvent('vl:market-quick-search', {
                                  detail: { query: '', companyId: comp.id },
                                })
                              );
                            }, 50);
                          }}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 8,
                            border: '1px solid rgba(56, 189, 248, 0.4)',
                            background: 'rgba(56, 189, 248, 0.12)',
                            color: '#7DD3FC',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          🏢 {comp.name} →
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. Matching Creator Broadcasts & Videos */}
                {matchedVideos.length > 0 && (
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#A78BFA', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>
                      🎬 Matching Creator Broadcasts &amp; Clips
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {matchedVideos.map((vid) => (
                        <div
                          key={vid.id}
                          onClick={() => {
                            const idx = videos.findIndex((x) => x.id === vid.id);
                            if (idx >= 0) setActiveIndex(idx);
                            setVlView('for_you');
                            setGlobalSearchOpen(false);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 9,
                            background: '#1A2033',
                            border: '1px solid #262E45',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            cursor: 'pointer',
                          }}
                        >
                          <span
                            style={{
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: '#E2E8F0',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            @{vid.creatorUsername} · {vid.caption}
                          </span>
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#A78BFA', flexShrink: 0 }}>
                            ▶ Play
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Streamlined Right Header Actions (Zero Visual Clutter · 100% of Apps & Tools in @username Menu) */}
        <div className="vl-actions" style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('vibeloop-open-locale-modal'))}
            title="Switch Country, Currency & Language (195+ Countries · 110+ Languages)"
            style={{
              padding: '8px 12px',
              borderRadius: 999,
              border: '1px solid #2E364F',
              background: '#171B2A',
              color: '#CBD5E1',
              fontWeight: 700,
              fontSize: 12.5,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'nowrap',
            }}
          >
            <span>🌍</span>
            <span>Region · $</span>
          </button>

          <Link
            href="/live"
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              border: '1px solid #2E364F',
              background: '#171B2A',
              color: '#F8FAFC',
              fontWeight: 700,
              fontSize: 12.5,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                background: '#EF4444',
                boxShadow: '0 0 8px rgba(239, 68, 68, 0.9)',
              }}
            />
            <span>Live Studio</span>
          </Link>

          <button
            onClick={openStudioModal}
            style={{
              padding: '8px 16px',
              borderRadius: 999,
              border: 'none',
              background: '#7466F5',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 13,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ fontSize: 16, lineHeight: 1 }}>+</span> Create
          </button>

          {session.authenticated ? (
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setHeaderMenuOpen((o) => !o)}
                aria-expanded={headerMenuOpen}
                style={{
                  padding: '6px 12px 6px 8px',
                  borderRadius: 999,
                  background: '#1C2030',
                  border: headerMenuOpen ? '1px solid #7466F5' : '1px solid #34394C',
                  color: '#FAFAFA',
                  fontSize: 13,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    background: session.profile?.avatarColor || '#A3E635',
                    color: '#10131D',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 900,
                    fontSize: 12,
                    overflow: 'hidden',
                  }}
                >
                  {session.profile?.avatarUrl ? (
                    <img
                      src={session.profile.avatarUrl}
                      alt={session.profile?.username || 'Avatar'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    session.profile?.displayName?.[0] || 'U'
                  )}
                </span>
                <span>@{session.profile?.username}</span>
                <span style={{ fontSize: 10, color: '#94A3B8' }}>▾</span>
              </button>

              {headerMenuOpen && (
                <>
                  <div
                    onClick={() => setHeaderMenuOpen(false)}
                    style={{ position: 'fixed', inset: 0, zIndex: 90 }}
                  />
                  <div
                    role="menu"
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 8px)',
                      width: 256,
                      padding: 8,
                      borderRadius: 16,
                      background: '#141929',
                      border: '1px solid #2E3754',
                      boxShadow: '0 22px 54px rgba(0, 0, 0, 0.78)',
                      zIndex: 95,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                    }}
                  >
                    {[
                      { icon: '👤', label: 'My Profile & Channel', href: '/profile' },
                      { icon: '🏪', label: 'VL Business & Seller Center', href: '/business' },
                      { icon: '🏢', label: 'VL Enterprise Suite', href: '/suite' },
                      { icon: '🎙️', label: 'Podcast Studio', href: '/podcasts' },
                      { icon: '🎵', label: 'Full Music Studio', href: '/music' },
                      { icon: '✉️', label: 'Invite Friends', href: '/invites' },
                    ].map((mItem) => (
                      <Link
                        key={mItem.href}
                        href={mItem.href}
                        onClick={() => setHeaderMenuOpen(false)}
                        style={{
                          padding: '9px 11px',
                          borderRadius: 10,
                          color: '#F1F5F9',
                          textDecoration: 'none',
                          fontSize: 12.5,
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <span style={{ width: 18, textAlign: 'center' }}>{mItem.icon}</span>
                        <span>{mItem.label}</span>
                      </Link>
                    ))}

                    <div style={{ height: 1, background: '#242C44', margin: '4px 6px' }} />

                    <button
                      type="button"
                      onClick={() => {
                        setHeaderMenuOpen(false);
                        window.dispatchEvent(new CustomEvent('vibeloop-open-locale-modal'));
                      }}
                      style={{
                        padding: '9px 11px',
                        borderRadius: 10,
                        border: 'none',
                        background: 'transparent',
                        color: '#CBD5E1',
                        fontSize: 12.5,
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ width: 18, textAlign: 'center' }}>🌍</span>
                      <span>Country, Language &amp; Currency</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setHeaderMenuOpen(false);
                        window.dispatchEvent(new CustomEvent('vibeloop-toggle-bg-picker'));
                      }}
                      style={{
                        padding: '9px 11px',
                        borderRadius: 10,
                        border: 'none',
                        background: 'transparent',
                        color: '#CBD5E1',
                        fontSize: 12.5,
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ width: 18, textAlign: 'center' }}>🖼️</span>
                      <span>Platform &amp; Studio Theme</span>
                    </button>

                    <div style={{ height: 1, background: '#242C44', margin: '4px 6px' }} />

                    <button
                      type="button"
                      data-vl-header-logout="true"
                      onClick={async () => {
                        setHeaderMenuOpen(false);
                        try {
                          localStorage.removeItem('vl_cached_session_v1');
                          localStorage.removeItem('vl_cached_feed_v1');
                          localStorage.removeItem('vl_cached_feed_v2');
                          localStorage.removeItem('vl_watched_clips_v1');
                        } catch {}
                        await fetch('/api/v1/auth', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ action: 'logout' }),
                        });
                        window.location.href = '/suite';
                      }}
                      style={{
                        padding: '9px 11px',
                        borderRadius: 10,
                        border: 'none',
                        background: 'rgba(244, 63, 94, 0.12)',
                        color: '#FDA4AF',
                        fontSize: 12.5,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ width: 18, textAlign: 'center' }}>🚪</span>
                      <span>Log out</span>
                    </button>
                  </div>
                </>
              )}
            </div>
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

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 9999,
            padding: '12px 18px',
            borderRadius: 12,
            background: '#1C2030',
            border: '1px solid #7466F5',
            color: '#FAFAFA',
            fontSize: 13,
            fontWeight: 600,
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          }}
        >
          {toast}
        </div>
      )}

      {/* Main 3-Zone VibeLoop Workspace */}
      <div
        className="vl-workspace"
        style={{
          flex: 1,
          maxWidth: vlView !== 'for_you' ? 1720 : useTvStage ? 1740 : 1280,
          width: '100%',
          boxSizing: 'border-box',
          margin: '0 auto',
          padding: '16px 18px',
          display: 'grid',
          gridTemplateColumns:
            vlView === 'for_you' &&
            !vlzenActive &&
            Boolean(current) &&
            smartAdCfg.subscriptionPlan !== 'premium' &&
            pipCommercialPool.length > 0
              ? `${vlBlade ? '64px' : '210px'} minmax(0, 1fr) 340px`
              : `${vlBlade ? '64px' : '210px'} minmax(0, 1fr)`,
          gap: 18,
          alignItems: 'start',
        }}
      >
        {/* Collapsible Left App Rail + Slide-out Flyout Blades */}
        <VibeLoopLeftRailAndBlades
          activeView={vlView}
          onSelectView={(v) => {
            setVlView(v);
            if (v === 'for_you') {
              setActiveIndex(0);
              setMode('for_you');
            }
          }}
          activeBlade={vlBlade}
          onToggleBlade={setVlBlade}
          onOpenCreate={openStudioModal}
          unreadCount={unreadCount}
          session={session}
          videos={videos}
          onSelectVideoIndex={(idx) => {
            setActiveIndex(idx);
            setVlView('for_you');
            if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNotify={notify}
          vldubLang={vldubLang}
          onChangeVldubLang={setVldubLang}
        />

        {vlView !== 'for_you' ? (
          <VibeLoopCenterHubView
            view={vlView}
            onSelectView={(v) => {
              setVlView(v);
              if (v === 'for_you') setMode('for_you');
              if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            videos={search.trim().startsWith('#') && fullCatalogVideos.length > 0 ? fullCatalogVideos : videos}
            forYouLeadVideo={current}
            sessionSeed={session?.sessionId || guestClientId || 'vl'}
            onPlayVideoIndex={(idx) => {
              if (search.trim().startsWith('#') && fullCatalogVideos.length > 0) {
                setSearch('');
                setVideos(fullCatalogVideos);
              }
              setActiveIndex(idx);
              if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            activeLiveRooms={activeLiveRooms}
            onNotify={notify}
            onOpenCreate={openStudioModal}
          />
        ) : (
        /* Center: External Player Control Strip + 9:16 Vertical Video Stage */
        <div className="vl-center" style={{ width: '100%', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <style>{`
            .vl-no-scrollbar::-webkit-scrollbar { display: none; }
            .vl-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
          `}</style>

          {/* Active Live TV Broadcast Alert Strip above Feed */}
          {activeLiveRooms.length > 0 && (
            <div
              className="vl-stage-w"
              style={{
                width: useTvStage ? '100%' : 392,
                maxWidth: '100%',
                padding: '8px 14px',
                borderRadius: 14,
                background: 'rgba(220,38,38,0.16)',
                border: '1px solid rgba(239,68,68,0.6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                boxSizing: 'border-box',
              }}
            >
              <div style={{ fontSize: 12, color: '#FAFAFA', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <strong style={{ color: '#FCA5A5' }}>
                  {activeLiveRooms[0].status === 'live' ? '🔴 LIVE ON AIR:' : '🎙 TV STUDIO:'}
                </strong>{' '}
                {activeLiveRooms[0].title}
              </div>
              <Link
                href={`/live/${activeLiveRooms[0].id}?role=viewer`}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: '#EF4444',
                  color: '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 900,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Watch Live →
              </Link>
            </div>
          )}

          {/* Feed selector: Following | For You + Clean Zero-Clutter Tune Feed & Watch Together Pills */}
          <div
            className="vl-stage-w"
            style={{
              width: useTvStage ? '100%' : 392,
              maxWidth: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {coWatchSyncedBanner && (
                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: 999,
                    background: 'rgba(33, 201, 183, 0.16)',
                    border: '1px solid rgba(33, 201, 183, 0.45)',
                    color: '#5EEAD4',
                    fontSize: 10.5,
                    fontWeight: 800,
                  }}
                >
                  {coWatchSyncedBanner}
                </span>
              )}
            </div>

            <div role="tablist" aria-label="Feed" className="vl-feed-tabs">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'following'}
                className={mode === 'following' ? 'vl-feed-tab vl-feed-tab-on' : 'vl-feed-tab'}
                onClick={() => {
                  setActiveIndex(0);
                  setMode('following');
                }}
              >
                Following
              </button>
              <span aria-hidden="true" className="vl-feed-sep">|</span>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'for_you' && !search}
                className={mode === 'for_you' && !search ? 'vl-feed-tab vl-feed-tab-on' : 'vl-feed-tab'}
                onClick={() => {
                  setSearch('');
                  setActiveIndex(0);
                  setMode('for_you');
                }}
              >
                For You
              </button>
              <span aria-hidden="true" className="vl-feed-sep">|</span>
              <button
                type="button"
                role="tab"
                data-vl-new-arrivals-tab="true"
                aria-selected={search.toLowerCase() === '#newarrival'}
                className={search.toLowerCase() === '#newarrival' ? 'vl-feed-tab vl-feed-tab-on' : 'vl-feed-tab'}
                onClick={() => {
                  setMode('for_you');
                  setSearch('#newarrival');
                  setActiveIndex(0);
                  setIsMuted(false);
                }}
                style={{ color: search.toLowerCase() === '#newarrival' ? '#5EEAD4' : '#34D399' }}
              >
                ✨ New Arrivals
              </button>
              <span aria-hidden="true" className="vl-feed-sep">|</span>
              <button
                type="button"
                role="tab"
                data-vl-for-you-bazaar-eat="true"
                aria-selected={false}
                className="vl-feed-tab"
                onClick={() => {
                  setVlBlade(null);
                  setVlView('bazaar_eat');
                }}
                style={{ color: '#FDBA74' }}
              >
                🍽️ Bazaar Eat
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                data-vl-tune-feed-btn="true"
                onClick={() => setShowFeedTuner(true)}
                title="Tune My Feed — transparently boost or mute topics"
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border:
                    Object.values(feedTunerPrefs.topicWeights).some((w) => w !== 0) ||
                    feedTunerPrefs.freshCreatorsFirst ||
                    feedTunerPrefs.verifiedOriginalsOnly
                      ? '1px solid #21C9B7'
                      : '1px solid #2C3144',
                  background: '#1C2030',
                  color: '#CBD5E1',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                🎛️ Tune Feed
              </button>
              {current && (
                <button
                  type="button"
                  data-vl-watch-together-btn="true"
                  onClick={() => setShowWatchTogether(true)}
                  title="Watch Together — share a synced co-watch room link"
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    border: '1px solid rgba(33, 201, 183, 0.45)',
                    background: 'rgba(33, 201, 183, 0.12)',
                    color: '#5EEAD4',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  👥 Co-Watch
                </button>
              )}
              <AdIntervalQuickControl
                cfg={smartAdCfg}
                onNotify={notify}
                onOpenFullStudio={() => setShowSmartAdStudioModal(true)}
              />
            </div>
          </div>

          {/* Full-Size Featured Users & Stories Highlight Bar (78px High-Clarity Circular Portraits + Vibrant Story Rings) */}
          {videos.length > 0 && (
            <div
              data-vl-users-highlight-bar="true"
              className="vl-stage-w vl-stories-highlight-bar"
              style={{
                width: useTvStage ? '100%' : 392,
                maxWidth: '100%',
                padding: '12px 14px 10px',
                borderRadius: 20,
                background: 'linear-gradient(180deg, rgba(24, 29, 46, 0.96) 0%, rgba(16, 20, 34, 0.96) 100%)',
                border: '1px solid rgba(99, 102, 241, 0.28)',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.34)',
                boxSizing: 'border-box',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              {/* Left Scroll Chevron */}
              {videos.length > 1 && (
                <button
                  type="button"
                  className="vl-stories-arrow"
                  onClick={() => {
                    creatorStripScrollRef.current?.scrollBy({ left: -340, behavior: 'smooth' });
                  }}
                  title="Scroll users left"
                  aria-label="Scroll users left"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    border: '1px solid rgba(255,255,255,0.22)',
                    background: 'rgba(255, 255, 255, 0.94)',
                    color: '#0F172A',
                    fontSize: 18,
                    fontWeight: 900,
                    cursor: 'pointer',
                    flexShrink: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
                    padding: 0,
                  }}
                >
                  ‹
                </button>
              )}

              {/* Horizontal High-Clarity Unique Real Humans Row (1 Circle Per Person · 0 Duplicate Faces!) */}
              <div
                ref={creatorStripScrollRef}
                className="vl-no-scrollbar vl-stories-scroll-track"
                style={{
                  display: 'flex',
                  gap: 16,
                  overflowX: 'auto',
                  width: '100%',
                  alignItems: 'flex-start',
                  padding: '2px 4px',
                }}
              >
                {uniqueCreatorRings.map((ring) => {
                  const isActiveCreator = current?.creatorUsername === ring.username;
                  const activePosInCreator = isActiveCreator ? ring.indices.indexOf(activeIndex) : -1;
                  const displayHandle =
                    ring.username.length > 13 ? `${ring.username.slice(0, 12)}…` : ring.username;
                  return (
                    <button
                      key={`highlight-user-${ring.username}`}
                      type="button"
                      data-vl-active-creator={isActiveCreator ? 'true' : undefined}
                      onClick={() => {
                        if (!isActiveCreator) {
                          setActiveIndex(ring.indices[0]);
                        } else if (ring.indices.length > 1) {
                          const nextPos = (Math.max(0, activePosInCreator) + 1) % ring.indices.length;
                          setActiveIndex(ring.indices[nextPos]);
                        }
                        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      style={{
                        position: 'relative',
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        flexShrink: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 6,
                        width: 84,
                      }}
                      title={`${ring.displayName} (@${ring.username})`}
                    >
                      {/* Vibrant Instagram-Style Multi-Stop Gradient Story Ring (82px Crystal-Clear HD Portrait) */}
                      <div
                        className="vl-story-ring-outer"
                        style={{
                          width: 82,
                          height: 82,
                          borderRadius: '50%',
                          padding: 3,
                          boxSizing: 'border-box',
                          background: isActiveCreator
                            ? 'linear-gradient(135deg, #21C9B7 0%, #38BDF8 50%, #818CF8 100%)'
                            : 'linear-gradient(45deg, #F59E0B 0%, #EF4444 35%, #EC4899 68%, #8B5CF6 100%)',
                          boxShadow: isActiveCreator
                            ? '0 0 0 2px rgba(33, 201, 183, 0.38), 0 6px 18px rgba(33, 201, 183, 0.42)'
                            : '0 4px 12px rgba(0, 0, 0, 0.4)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'transform 0.18s ease, box-shadow 0.18s ease',
                          transform: isActiveCreator ? 'scale(1.04)' : 'scale(1)',
                        }}
                      >
                        {/* Crisp Inner Dark Separator + Authentic Natural-Daylight Human Portrait */}
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            borderRadius: '50%',
                            border: '3px solid #121728',
                            boxSizing: 'border-box',
                            overflow: 'hidden',
                            background: `linear-gradient(135deg, ${ring.avatarColor || '#7466F5'}, #1E293B)`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#FFFFFF',
                            fontSize: 22,
                            fontWeight: 900,
                          }}
                        >
                          <img
                            src={ring.avatarUrl}
                            alt={ring.displayName || ring.username}
                            loading="lazy"
                            onError={(e) => {
                              const img = e.currentTarget as HTMLImageElement;
                              if (img.src !== ring.fallbackAvatarUrl) {
                                img.src = ring.fallbackAvatarUrl;
                              }
                            }}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              objectPosition: 'center center',
                              filter: 'contrast(1.05) saturate(1.06) brightness(1.04)',
                              display: 'block',
                            }}
                          />
                        </div>
                      </div>

                      {isActiveCreator && (
                        <span
                          className="vl-story-live-pill"
                          style={{
                            position: 'absolute',
                            top: 60,
                            padding: '1.5px 7px',
                            borderRadius: 999,
                            background: '#10B981',
                            color: '#022C22',
                            border: '2px solid #121728',
                            fontSize: 9,
                            fontWeight: 900,
                            letterSpacing: 0.4,
                            lineHeight: 1.1,
                          }}
                        >
                          LIVE
                        </span>
                      )}

                      {/* Clear, Readable Username Label */}
                      <span
                        className="vl-story-ring-label"
                        style={{
                          fontSize: 12,
                          fontWeight: isActiveCreator ? 900 : 700,
                          color: isActiveCreator ? '#5EEAD4' : '#F1F5F9',
                          maxWidth: 84,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: 1.2,
                        }}
                      >
                        {displayHandle}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right Scroll Chevron (Matches Instagram White Floating Arrow) */}
              {videos.length > 1 && (
                <button
                  type="button"
                  className="vl-stories-arrow"
                  onClick={() => {
                    creatorStripScrollRef.current?.scrollBy({ left: 340, behavior: 'smooth' });
                  }}
                  title="See more users"
                  aria-label="Scroll users right"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    border: '1px solid rgba(255,255,255,0.22)',
                    background: 'rgba(255, 255, 255, 0.94)',
                    color: '#0F172A',
                    fontSize: 18,
                    fontWeight: 900,
                    cursor: 'pointer',
                    flexShrink: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
                    padding: 0,
                  }}
                >
                  ›
                </button>
              )}
            </div>
          )}

          {/* Dedicated Player Toolbar OUTSIDE the video bezel — Cinema Auto-Fade dims gently during playback */}
          <div
            className="vl-stage-w vl-toolbar"
            onMouseEnter={() => setStageHovered(true)}
            onMouseLeave={() => setStageHovered(false)}
            style={{
              width: useTvStage ? '100%' : 392,
              maxWidth: '100%',
              padding: '6px 12px',
              borderRadius: 999,
              background: '#1C2030',
              border: '1px solid #2C3144',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxSizing: 'border-box',
              opacity: 1,
              transition: 'width 0.2s ease',
            }}
          >
            <span style={{ fontSize: 12, color: '#A8AEC2', fontWeight: 700 }}>
              {videos.length > 0 ? `Clip ${activeIndex + 1} of ${videos.length}` : 'Feed'}
              {clipRealDurationSec > 0.5 || current?.duration
                ? ` • ${formatBroadcastClock(clipElapsedSec)} / ${formatBroadcastClock(
                    clipRealDurationSec > 0.5 ? clipRealDurationSec : current.duration
                  )}`
                : ''}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {current && (
                <button
                  onClick={() => setShowTakeawaysDrawer((v) => !v)}
                  style={{
                    padding: '4px 9px',
                    borderRadius: 999,
                    border: showTakeawaysDrawer ? '1px solid #21C9B7' : '1px solid rgba(33, 201, 183,0.45)',
                    background: showTakeawaysDrawer ? 'rgba(33, 201, 183,0.2)' : '#282D40',
                    color: '#21C9B7',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                  title="Open Interactive Takeaway Card, Checklist & VLPOLL"
                >
                  📌 Steps ({current.takeawayCard?.bullets?.length || 3})
                </button>
              )}

              <button
                type="button"
                onClick={() => setCcEnabled((c) => !c)}
                title="VLC · VibeLoop Live Captions (Synchronized Subtitles)"
                style={{
                  padding: '4px 9px',
                  borderRadius: 999,
                  border: ccEnabled ? '1px solid #7466F5' : '1px solid #34394C',
                  background: ccEnabled ? 'rgba(116, 102, 245, 0.2)' : '#282D40',
                  color: ccEnabled ? '#C4B5FD' : '#A8AEC2',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {ccEnabled ? 'CC · VLC On' : 'CC · VLC Off'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !vl4kEnabled;
                  setVl4kEnabled(next);
                  notify(
                    next
                      ? '✨ VL4K · Crystal Enhancer ON (Cinema Contrast & Clarity)'
                      : '✨ VL4K · Crystal Enhancer OFF'
                  );
                }}
                title="VL4K · VibeLoop Crystal Enhancer (Cinema Contrast, Color & Clarity)"
                style={{
                  padding: '4px 9px',
                  borderRadius: 999,
                  border: vl4kEnabled ? '1px solid #21C9B7' : '1px solid #34394C',
                  background: vl4kEnabled ? 'rgba(33, 201, 183, 0.2)' : '#282D40',
                  color: vl4kEnabled ? '#5EEAD4' : '#A8AEC2',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {vl4kEnabled ? '✨ VL4K On' : '✨ VL4K'}
              </button>

              <button
                type="button"
                onClick={() => setShowLiveFxDrawer((v) => !v)}
                title="Open Live Video Effects Studio (Filters, Motion, Mirror Split, VHS 1998, Confetti/Fire/Money AR, Beauty, AI Backdrops, Stickers & Voice FX)"
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border:
                    showLiveFxDrawer || (activeClipEffectsConfig.appliedEffects?.length || 0) > 0
                      ? '1px solid #F43F5E'
                      : '1px solid rgba(116, 102, 245, 0.55)',
                  background:
                    showLiveFxDrawer || (activeClipEffectsConfig.appliedEffects?.length || 0) > 0
                      ? 'linear-gradient(135deg, rgba(116, 102, 245, 0.35), rgba(244, 63, 94, 0.32))'
                      : 'rgba(116, 102, 245, 0.16)',
                  color: '#FAFAFA',
                  fontSize: 11,
                  fontWeight: 900,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                🎨 Video FX
                {(activeClipEffectsConfig.appliedEffects?.length || 0) > 0
                  ? ` (${activeClipEffectsConfig.appliedEffects.length})`
                  : ''}
              </button>

              <button
                data-vl-mute-toggle="true"
                onClick={() => {
                  userInteractedRef.current = true;
                  autoMutedByBrowserRef.current = false;
                  const nextMute = !isMuted;
                  setIsMuted(nextMute);
                  sendYtCommand(nextMute ? 'mute' : 'unMute');
                  if (!nextMute && !tvAdBreakActive) {
                    sendYtCommand('playVideo');
                  }
                  if (feedVideoRef.current) {
                    feedVideoRef.current.volume = 1;
                    feedVideoRef.current.muted = nextMute;
                  }
                  if (tvAdVideoRef.current) {
                    tvAdVideoRef.current.volume = 1;
                    tvAdVideoRef.current.muted = nextMute;
                  }
                  if (tvAdTagAudioRef.current) {
                    tvAdTagAudioRef.current.volume = 1;
                    tvAdTagAudioRef.current.muted = nextMute;
                  }
                }}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: isMuted ? '1px solid rgba(251, 191, 36, 0.8)' : '1px solid #34394C',
                  background: isMuted ? 'rgba(245, 158, 11, 0.22)' : '#282D40',
                  color: isMuted ? '#FDE68A' : '#FAFAFA',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {isMuted ? '🔇 Tap to Unmute' : '🔊 Sound On'}
              </button>

              {current && (
                <button
                  type="button"
                  onClick={() => setShowPlaybackSheet(true)}
                  aria-label="Display and playback settings"
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    border:
                      viewerSpeed !== 1 || autoAdvanceNext
                        ? '1px solid rgba(116, 102, 245, 0.65)'
                        : '1px solid #34394C',
                    background:
                      viewerSpeed !== 1 || autoAdvanceNext
                        ? 'rgba(116, 102, 245, 0.16)'
                        : '#282D40',
                    color: viewerSpeed !== 1 || autoAdvanceNext ? '#FAFAFA' : '#A8AEC2',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                  title="Display & playback settings (Stage 16:9 / 9:16, Subtitles CC, Fit/Fill, Speed, Auto-Next)"
                >
                  ⚙ Display{viewerSpeed !== 1 ? ` · ${viewerSpeed}x` : ''}
                </button>
              )}
            </div>
          </div>

          <section
            className={`vl-stage-w vl-stage${useTvStage ? ' vl-stage-tv' : ''}${vlzenActive ? ' vl-zen-active' : ''}`}
            data-vlzen={vlzenActive ? 'on' : 'off'}
            onWheel={handleWheelSwipe}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onDoubleClick={handleDoubleClickLike}
            onMouseDown={(e) => {
              if ((e.target as HTMLElement)?.closest('button, a, input')) return;
              if (vlzenHoldTimerRef.current) clearTimeout(vlzenHoldTimerRef.current);
              vlzenHoldTimerRef.current = setTimeout(() => {
                setVlzenActive((prev) => {
                  const next = !prev;
                  notify(
                    next
                      ? '🧘 VLZEN · Pure Cinema Gesture Active (Tap or press Z to restore overlays)'
                      : '🧘 VLZEN · Overlays restored'
                  );
                  return next;
                });
              }, 550);
            }}
            onMouseUp={() => {
              if (vlzenHoldTimerRef.current) {
                clearTimeout(vlzenHoldTimerRef.current);
                vlzenHoldTimerRef.current = null;
              }
            }}
            onMouseLeave={() => {
              if (vlzenHoldTimerRef.current) {
                clearTimeout(vlzenHoldTimerRef.current);
                vlzenHoldTimerRef.current = null;
              }
            }}
            style={{
              width: useTvStage ? '100%' : 392,
              maxWidth: '100%',
              height: useTvStage ? 'auto' : 656,
              minHeight: useTvStage ? 764 : undefined,
              display: useTvStage ? 'flex' : 'block',
              flexDirection: useTvStage ? 'column' : undefined,
              borderRadius: 28,
              border: useTvStage ? '2px solid rgba(33, 201, 183,0.42)' : '2px solid #34394C',
              overflow: 'hidden',
              position: 'relative',
              background: '#050507',
              boxShadow: vlauraEnabled
                ? `0 0 68px 12px rgba(${vlauraRgb[0]}, ${vlauraRgb[1]}, ${vlauraRgb[2]}, 0.34), 0 24px 60px rgba(0,0,0,0.68)`
                : '0 24px 60px rgba(0,0,0,0.65)',
              userSelect: 'none',
              transition: 'width 0.2s ease, height 0.2s ease, box-shadow 0.65s ease',
            }}
          >
            {/* Video Surface: Supports both YouTube 2020s Full Movies/Films AND native HD MP4 streams with unified Corner Showcase & Broadcast TV Mid-Roll Adverts */}
            {current?.videoUrl ? (
              <>
                {extractYouTubeId(current.videoUrl) ? (
                  <>
                    {/* 100% YouTube-ToS-Compliant Studio Network Bezel ABOVE the YouTube iframe (never overlaps YouTube controls!) */}
                    {useTvStage && !tvAdBreakActive && (
                      <div
                        data-vl-yt-network-bezel="true"
                        style={{
                          position: 'absolute',
                          top: 66,
                          left: 16,
                          width: 'calc(100% - 32px)',
                          height: 36,
                          padding: '0 12px',
                          boxSizing: 'border-box',
                          borderRadius: '14px 14px 0 0',
                          background: 'linear-gradient(90deg, #090D1A 0%, #11182E 100%)',
                          border: '1px solid #2C3144',
                          borderBottom: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          zIndex: 20,
                        }}
                      >
                        {activePipProduct ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openProductInMarket(activePipProduct);
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 8,
                              padding: '3px 10px 3px 6px',
                              borderRadius: 999,
                              border: '1px solid rgba(52, 211, 153, 0.55)',
                              background: 'rgba(16, 185, 129, 0.14)',
                              color: '#F8FAFC',
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: 'pointer',
                              minWidth: 0,
                              maxWidth: '68%',
                            }}
                          >
                            {activePipProduct.imageUrl && (
                              <img
                                src={activePipProduct.imageUrl}
                                alt=""
                                style={{ width: 20, height: 20, borderRadius: 5, objectFit: 'contain', background: '#050814', flexShrink: 0 }}
                              />
                            )}
                            <span style={{ color: '#6EE7B7', fontWeight: 900, fontSize: 9.5, flexShrink: 0 }}>
                              {(activePipCommercial as any)?.isSimilarProductMatch
                                ? '✨ Similar · Buy Ours'
                                : resolveAdPillarBadge(activePipProduct)}
                            </span>
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {activePipProduct.title}
                            </span>
                            <span style={{ color: '#FDE68A', fontWeight: 900, flexShrink: 0 }}>
                              {(activePipCommercial as any)?.isSimilarProductMatch ? 'Buy Ours · ' : ''}
                              {formatAdPriceLabel(activePipProduct)} →
                            </span>
                          </button>
                        ) : (
                          <span />
                        )}

                        {/* Sound Toggle + Official VibeLoop TV Network Logo at the Top-Right */}
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                          <button
                            type="button"
                            data-vl-mute-toggle="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              userInteractedRef.current = true;
                              autoMutedByBrowserRef.current = false;
                              const nextMute = !isMuted;
                              setIsMuted(nextMute);
                              sendYtCommand(nextMute ? 'mute' : 'unMute');
                              if (!nextMute && !tvAdBreakActive) {
                                sendYtCommand('playVideo');
                              }
                            }}
                            style={{
                              padding: '2px 9px',
                              borderRadius: 999,
                              border: isMuted ? '1px solid rgba(251, 191, 36, 0.85)' : '1px solid rgba(52, 211, 153, 0.5)',
                              background: isMuted ? 'rgba(245, 158, 11, 0.24)' : 'rgba(16, 185, 129, 0.16)',
                              color: isMuted ? '#FEF08A' : '#6EE7B7',
                              fontSize: 10.5,
                              fontWeight: 900,
                              cursor: 'pointer',
                            }}
                          >
                            {isMuted ? '🔇 Tap for Sound' : '🔊 Sound On'}
                          </button>
                          <div
                            data-vl-network-logo="true"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '3px 10px 3px 5px',
                              borderRadius: 999,
                              background: 'rgba(116, 102, 245, 0.18)',
                              border: '1px solid rgba(116, 102, 245, 0.58)',
                              flexShrink: 0,
                            }}
                          >
                            <span
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: 6,
                                background: 'linear-gradient(135deg, #7466F5, #21C9B7)',
                                color: '#FFFFFF',
                                fontSize: 12,
                                fontWeight: 900,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              V
                            </span>
                            <span style={{ fontSize: 11.5, fontWeight: 900, color: '#FFFFFF', letterSpacing: '0.02em' }}>
                              VibeLoop
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                    {!(willRunPreRollForCurrent || (tvAdBreakActive && tvAdBreakKind === 'preroll')) && (
                    <iframe
                      id={`vl-home-yt-${current.id}`}
                      key={`yt-${current.id}`}
                      ref={ytIframeRef}
                      data-vl-muted={isMuted ? 'true' : 'false'}
                      src={buildYouTubeEmbedUrl(extractYouTubeId(current.videoUrl) || '', {
                        autoplay: true,
                        loop: false,
                        controls: true,
                      })}
                      title={current.caption || 'VibeLoop YouTube Broadcast'}
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                      allowFullScreen
                      style={
                        useTvStage
                          ? {
                              position: 'absolute',
                              top: 102,
                              left: 16,
                              width: 'calc(100% - 32px)',
                              height: 460,
                              border: '1px solid #2C3144',
                              borderRadius: '0 0 14px 14px',
                              background: '#000000',
                              visibility: tvAdBreakActive ? 'hidden' : 'visible',
                              zIndex: 12,
                            }
                          : {
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              border: 'none',
                              background: '#000000',
                              visibility: tvAdBreakActive ? 'hidden' : 'visible',
                              zIndex: 12,
                            }
                      }
                    />
                    )}
                  </>
                ) : (
                <video
                  key={current.id}
                  ref={feedVideoRef}
                  src={upgradeToFastStartUrl(current.videoUrl)}
                  poster={current.coverUrl || undefined}
                  preload="auto"
                  playsInline
                  loop={!autoAdvanceNext}
                  autoPlay={!tvAdBreakActive}
                  muted={isMuted}
                  onClick={togglePlayPause}
                  onWaiting={scheduleVideoBuffering}
                  onStalled={scheduleVideoBuffering}
                  onLoadedData={markVideoReady}
                  onCanPlay={markVideoReady}
                  onCanPlayThrough={markVideoReady}
                  onPlaying={markVideoReady}
                  onSeeked={markVideoReady}
                  onPause={clearBufferingIndicator}
                  onEnded={() => {
                    if (autoAdvanceNext) {
                      handleHomeVideoEnded();
                    }
                  }}
                  onLoadedMetadata={(e) => {
                    clearBufferingIndicator();
                    const v = e.currentTarget;
                    lastVideoTimeRef.current = 0;
                    v.playbackRate = Math.min(
                      3,
                      Math.max(0.25, (current.effectsConfig?.playbackRate || 1) * viewerSpeed)
                    );
                    if (v.videoWidth > 0 && v.videoHeight > 0) {
                      setIsNaturalLandscape(v.videoWidth > v.videoHeight);
                    }
                    // Co-Watch URL timestamp (?t=...) takes priority if arriving from a Watch Together link
                    try {
                      if (typeof window !== 'undefined') {
                        const spT = Number(new URLSearchParams(window.location.search).get('t') || 0);
                        if (spT > 0 && Number.isFinite(v.duration) && spT < v.duration - 0.5 && vllockRestoredIdRef.current !== `${current.id}:t`) {
                          v.currentTime = spT;
                          vllockRestoredIdRef.current = `${current.id}:t`;
                          return;
                        }
                      }
                    } catch {}
                    // VLLOCK: Smart Resume & Watch Memory (only for non-movie clips; movies in For You always start cleanly from 0:00 so viewers enjoy the full film!)
                    try {
                      if (!isCurrentMovieOrShow && vllockRestoredIdRef.current !== current.id) {
                        const rawMap = localStorage.getItem('vl_vllock_watch_memory');
                        if (rawMap) {
                          const map = JSON.parse(rawMap) as Record<string, number>;
                          const savedSec = Number(map[current.id] || 0);
                          const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : Number(current.duration || 0);
                          if (savedSec >= 3 && dur > 8 && savedSec < dur - 2.5) {
                            v.currentTime = savedSec;
                            vllockRestoredIdRef.current = current.id;
                          }
                        }
                      }
                    } catch {}
                    // Compute exact Broadcast TV Mid-Roll Ad-Break cue points for the full length of this movie/show
                    const realDur = Number.isFinite(v.duration) && v.duration > 0.5 ? v.duration : Number(current.duration || 24);
                    if (Number.isFinite(v.duration) && v.duration > 0.5) {
                      setClipRealDurationSec(v.duration);
                    }
                    const startAt = Math.max(0, Number(v.currentTime || 0) - Number(current.trimStart || 0));
                    const cues = computeTvMidRollCues(realDur, startAt);
                    setTvAdCuePointsSec(cues);
                    setTvAdCuePcts(cues.map((c) => Math.min(94, Math.max(6, Math.round((c / Math.max(1, realDur)) * 100)))));
                  }}
                  onTimeUpdate={(e) => {
                    const el = e.currentTarget;
                    if (tvAdBreakActive) {
                      if (!el.paused) el.pause();
                      return;
                    }
                    if (!el.paused && el.readyState >= 3) {
                      if (videoBuffering) clearBufferingIndicator();
                      if (!currentVideoReady) setCurrentVideoReady(true);
                    }
                    // VLLOCK: Persist watch timestamp in background (throttled to every 3s so main thread never stutters!)
                    try {
                      if (el.currentTime >= 2 && Math.abs(el.currentTime - lastSavedWatchSecRef.current) >= 3) {
                        lastSavedWatchSecRef.current = el.currentTime;
                        const rawMap = localStorage.getItem('vl_vllock_watch_memory');
                        const map = rawMap ? (JSON.parse(rawMap) as Record<string, number>) : {};
                        map[current.id] = Math.round(el.currentTime * 10) / 10;
                        localStorage.setItem('vl_vllock_watch_memory', JSON.stringify(map));
                      }
                    } catch {}
                    const natDur = Number.isFinite(el.duration) && el.duration > 0.5 ? el.duration : 0;
                    const hasExplicitTrim =
                      Number(current.trimEnd) > 0 &&
                      natDur > 0 &&
                      Number(current.trimEnd) < natDur - 0.5;
                    const tEnd = hasExplicitTrim
                      ? Number(current.trimEnd)
                      : natDur || Number(current.duration) || 1;
                    const tStart = current.trimStart || 0;
                    const loopedNaturally = el.currentTime + 0.4 < lastVideoTimeRef.current;
                    lastVideoTimeRef.current = el.currentTime;
                    if (tStart > 0 && el.currentTime < tStart) el.currentTime = tStart;
                    if (hasExplicitTrim && tEnd > tStart && el.currentTime >= tEnd) {
                      if (autoAdvanceNext && videos.length > 1) {
                        handleHomeVideoEnded();
                        return;
                      }
                      el.currentTime = tStart;
                      if (feedVoiceoverRef.current && current.voiceoverUrl) {
                        feedVoiceoverRef.current.currentTime = 0;
                        if (isPlaying) feedVoiceoverRef.current.play().catch(() => {});
                      }
                    } else if (loopedNaturally) {
                      tvAdFiredSlotsRef.current.clear();
                      tvAdWatchSecRef.current = 0;
                      tvAdBreakCountForMovieRef.current = 0;
                      if (feedVoiceoverRef.current && current.voiceoverUrl) {
                        feedVoiceoverRef.current.currentTime = 0;
                        if (isPlaying) feedVoiceoverRef.current.play().catch(() => {});
                      }
                    }
                    if (natDur > 0.5) {
                      setClipRealDurationSec((prev) => (Math.abs(prev - natDur) >= 0.25 ? natDur : prev));
                    }
                    const curElapsed = Math.max(0, el.currentTime - tStart);
                    setClipElapsedSec((prev) => (Math.abs(curElapsed - prev) >= 0.45 ? curElapsed : prev));
                    const denom = Math.max(0.5, tEnd - tStart);
                    const nextPct = Math.min(100, Math.round(((curElapsed / denom) * 100) * 2) / 2);
                    setProgressPct((prev) => (prev === nextPct ? prev : nextPct));
                  }}
                  style={{
                    ...(useTvStage
                      ? {
                          position: 'absolute',
                          top: 66,
                          left: 16,
                          width: 'calc(100% - 32px)',
                          height: 496,
                          objectFit: videoFit,
                          objectPosition: 'center center',
                          background: '#000000',
                          borderRadius: 14,
                          border: '1px solid #2C3144',
                          cursor: 'pointer',
                        }
                      : videoFit === 'contain'
                      ? {
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                          objectPosition: 'center center',
                          cursor: 'pointer',
                        }
                      : {
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: 'center center',
                          cursor: 'pointer',
                        }),
                    filter: [
                      feedEffectsPreview.cssFilter && feedEffectsPreview.cssFilter !== 'none'
                        ? feedEffectsPreview.cssFilter
                        : '',
                      vl4kEnabled ? 'contrast(1.11) saturate(1.15) brightness(1.03)' : '',
                    ]
                      .filter(Boolean)
                      .join(' ') || 'none',
                    transform: feedEffectsPreview.cssTransform,
                  }}
                />
                )}
                {current.voiceoverUrl && (
                  <audio
                    key={`vo-${current.id}`}
                    ref={feedVoiceoverRef}
                    src={current.voiceoverUrl}
                    muted={isMuted}
                    preload="auto"
                  />
                )}
                {/* Hidden Next-Clip Instant MP4 Preloader (<0.3s zero-blank transition on mobile & desktop!) */}
                {!tvAdBreakActive &&
                  videos.length > 1 &&
                  (() => {
                    const nextVid = videos[(activeIndex + 1) % videos.length];
                    const nextUrl = String(nextVid?.videoUrl || '');
                    const isNativeMp4 =
                      nextUrl &&
                      !extractYouTubeId(nextUrl) &&
                      !/vimeo\.com/i.test(nextUrl);
                    if (!isNativeMp4 || nextVid?.id === current?.id) return null;
                    return (
                      <video
                        key={`preload-next-${nextVid.id}`}
                        data-vl-next-preloader="true"
                        src={upgradeToFastStartUrl(nextUrl)}
                        preload={progressPct >= 55 ? 'auto' : 'metadata'}
                        muted
                        playsInline
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          width: 1,
                          height: 1,
                          opacity: 0,
                          pointerEvents: 'none',
                          left: -9999,
                        }}
                      />
                    );
                  })()}
                {!extractYouTubeId(current.videoUrl) && (
                <div
                  style={
                    useTvStage
                      ? {
                          position: 'absolute',
                          top: 66,
                          left: 16,
                          width: 'calc(100% - 32px)',
                          height: 496,
                          borderRadius: 14,
                          overflow: 'hidden',
                          pointerEvents: 'none',
                          zIndex: 14,
                        }
                      : {
                          position: 'absolute',
                          inset: 0,
                          overflow: 'hidden',
                          pointerEvents: 'none',
                          zIndex: 14,
                        }
                  }
                >
                  <VideoEffectsLayer
                    effectsConfig={activeClipEffectsConfig}
                    filterPreset={current.filterPreset}
                    textOverlay={activeClipTextOverlay}
                    elapsedSec={clipElapsedSec}
                    durationSec={feedClipDurationSec}
                    videoElRef={feedVideoRef}
                  />
                </div>
                )}

                {/* Smooth Shimmer Buffering Frame (eliminates black flash while loading) */}
                {videoBuffering && (
                  <div
                    aria-hidden="true"
                    style={
                      useTvStage
                        ? {
                            position: 'absolute',
                            top: 66,
                            left: 16,
                            width: 'calc(100% - 32px)',
                            height: 496,
                            borderRadius: 14,
                            background: 'linear-gradient(110deg, rgba(16,19,29,0.55) 25%, rgba(116,102,245,0.22) 50%, rgba(16,19,29,0.55) 75%)',
                            zIndex: 16,
                            pointerEvents: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }
                        : {
                            position: 'absolute',
                            inset: 0,
                            background: 'linear-gradient(110deg, rgba(16,19,29,0.55) 25%, rgba(116,102,245,0.22) 50%, rgba(16,19,29,0.55) 75%)',
                            zIndex: 16,
                            pointerEvents: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }
                    }
                  >
                    <span
                      style={{
                        padding: '6px 14px',
                        borderRadius: 999,
                        background: 'rgba(15, 23, 42, 0.78)',
                        border: '1px solid rgba(33, 201, 183, 0.45)',
                        color: '#5EEAD4',
                        fontSize: 11.5,
                        fontWeight: 800,
                      }}
                    >
                      ✨ Optimizing HD Stream…
                    </span>
                  </div>
                )}

                {/* Brief ±10s Seek Visual Badge */}
                {seekOverlayHint && (
                  <div
                    className={useTvStage ? 'vl-tv-seek-badge' : undefined}
                    style={{
                      position: 'absolute',
                      top: useTvStage ? 286 : '45%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      padding: '8px 18px',
                      borderRadius: 999,
                      background: 'rgba(15, 23, 42, 0.85)',
                      border: '1px solid rgba(33, 201, 183, 0.55)',
                      color: '#FAFAFA',
                      fontSize: 16,
                      fontWeight: 900,
                      pointerEvents: 'none',
                      zIndex: 28,
                    }}
                  >
                    {seekOverlayHint}
                  </div>
                )}

                {/* Official VibeLoop TV Network Logo Bug — Always Displayed at the Top-Right Corner on Native Movies */}
                {!vlzenActive && !extractYouTubeId(current.videoUrl) && (
                  <div
                    data-vl-network-logo="true"
                    style={{
                      position: 'absolute',
                      top: useTvStage ? 76 : 12,
                      right: useTvStage ? 28 : 12,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '4px 11px 4px 6px',
                      borderRadius: 999,
                      background: 'rgba(10, 14, 26, 0.80)',
                      border: '1px solid rgba(116, 102, 245, 0.65)',
                      backdropFilter: 'blur(8px)',
                      boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)',
                      pointerEvents: 'none',
                      zIndex: 26,
                    }}
                  >
                    <span
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        background: 'linear-gradient(135deg, #7466F5, #21C9B7)',
                        color: '#FFFFFF',
                        fontSize: 13,
                        fontWeight: 900,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      V
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 900, color: '#FFFFFF', letterSpacing: '0.02em' }}>
                      VibeLoop
                    </span>
                  </div>
                )}

                {/* Optional 5-Second Pre-Break Countdown Notice (Only shown when enabled in Admin Configuration) */}
                {!tvAdBreakActive && preBreakNoticeSec !== null && smartAdCfg.preBreakCountdownEnabled && !extractYouTubeId(current.videoUrl) && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: useTvStage ? 70 : 66,
                      right: useTvStage ? 28 : 14,
                      padding: '5px 12px',
                      borderRadius: 999,
                      background: 'rgba(10, 14, 26, 0.88)',
                      border: '1px solid rgba(251, 191, 36, 0.65)',
                      color: '#FDE68A',
                      fontSize: 11.5,
                      fontWeight: 800,
                      pointerEvents: 'none',
                      zIndex: 29,
                    }}
                  >
                    Ad break starting in {preBreakNoticeSec}s…
                  </div>
                )}

                {/* Non-Intrusive Pause Advertising (Displayed cleanly when viewer pauses a movie; vanishes instantly on Resume!) */}
                {!isPlaying &&
                  !tvAdBreakActive &&
                  smartAdCfg.subscriptionPlan !== 'premium' &&
                  smartAdCfg.pauseAdsEnabled &&
                  activePipProduct &&
                  !extractYouTubeId(current.videoUrl) && (
                    <div
                      data-vl-pause-ad-card="true"
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        position: 'absolute',
                        left: useTvStage ? 28 : 14,
                        right: useTvStage ? 28 : 14,
                        bottom: useTvStage ? 66 : 64,
                        padding: '12px 14px',
                        borderRadius: 14,
                        background: 'rgba(8, 12, 24, 0.94)',
                        border: '1.5px solid rgba(52, 211, 153, 0.7)',
                        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.78)',
                        backdropFilter: 'blur(12px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                        zIndex: 30,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                        {activePipProduct.imageUrl && (
                          <img
                            src={activePipProduct.imageUrl}
                            alt={activePipProduct.title}
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: 10,
                              objectFit: 'contain',
                              background: '#050814',
                              border: '1px solid rgba(255,255,255,0.2)',
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 10, fontWeight: 900, color: '#6EE7B7', letterSpacing: '0.05em' }}>
                            MOVIE PAUSED · SPONSORED ON VIBELOOP &amp; SPHERA BAZAAR
                          </div>
                          <div style={{ fontSize: 13.5, fontWeight: 900, color: '#FFFFFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {activePipProduct.title} — {formatAdPriceLabel(activePipProduct)}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => {
                            recordSmartAdEvent('click', { kind: 'pause', cfg: smartAdCfg });
                            openProductInMarket(activePipProduct);
                          }}
                          style={{
                            padding: '8px 13px',
                            borderRadius: 999,
                            border: 'none',
                            background: 'linear-gradient(135deg, #10B981, #059669)',
                            color: '#042F2E',
                            fontSize: 11.5,
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          ⚡ Get on VibeLoop &amp; Bazaar →
                        </button>
                        <button
                          type="button"
                          onClick={togglePlayPause}
                          style={{
                            padding: '8px 13px',
                            borderRadius: 999,
                            border: '1px solid rgba(255,255,255,0.28)',
                            background: '#1E293B',
                            color: '#FFFFFF',
                            fontSize: 11.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          ▶ Resume Movie
                        </button>
                      </div>
                    </div>
                  )}

                {/* Dedicated right advert rail now hosts full-height non-overlapping product video adverts across both YouTube & Native MP4 stages */}
                {pipCommercialPool.length === 0 && !vlzenActive && !tvAdBreakActive && !extractYouTubeId(current.videoUrl) && smartAdCfg.subscriptionPlan !== 'premium' && activePipCommercial?.videoUrl && activePipProduct && (() => {
                  const isYtStage = false;
                  const wideCard = isYtStage || useTvStage;
                  const priceLabel = `$${Number(activePipProduct.priceUsd || 29.99).toFixed(2)}`;
                  return (
                    <div
                      className="vl-inplayer-corner-ad"
                      data-vl-corner-product-ad="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        recordSmartAdEvent('click', { cfg: smartAdCfg });
                        openProductInMarket(activePipProduct);
                      }}
                      title={`Shop on VibeLoop & Sphera Bazaar: ${activePipProduct.title} (${priceLabel})`}
                      style={
                        isYtStage
                          ? {
                              position: 'fixed',
                              right: 20,
                              bottom: 20,
                              width: 288,
                              borderRadius: 14,
                              overflow: 'hidden',
                              background: '#080D1A',
                              border: '2px solid rgba(52, 211, 153, 0.88)',
                              boxShadow: '0 20px 48px rgba(0, 0, 0, 0.88)',
                              zIndex: 410,
                              cursor: 'pointer',
                            }
                          : {
                              position: 'absolute',
                              top: useTvStage ? 112 : 46,
                              right: useTvStage ? 24 : 12,
                              width: useTvStage ? 272 : 212,
                              borderRadius: 13,
                              overflow: 'hidden',
                              background: '#080D1A',
                              border: '2px solid rgba(52, 211, 153, 0.85)',
                              boxShadow: '0 16px 38px rgba(0, 0, 0, 0.85)',
                              zIndex: 25,
                              cursor: 'pointer',
                            }
                      }
                    >
                      {/* Dedicated Top Header Strip (Never overlaps product image or video!) */}
                      <div
                        className="vl-corner-ad-header"
                        style={{
                          padding: '5px 10px',
                          background: 'linear-gradient(90deg, #065F46, #047857)',
                          borderBottom: '1px solid rgba(110, 231, 183, 0.35)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                        }}
                      >
                        <span
                          className="vl-corner-ad-brand"
                          style={{
                            color: '#ECFDF5',
                            fontSize: wideCard ? 10.5 : 9.5,
                            fontWeight: 900,
                            letterSpacing: '0.04em',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          🛍️ VIBELOOP &amp; BAZAAR
                        </span>
                        <span
                          className="vl-corner-ad-price"
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: '#090D16',
                            border: '1.5px solid #FACC15',
                            color: '#FEF08A',
                            fontSize: wideCard ? 12.5 : 11.5,
                            fontWeight: 900,
                            flexShrink: 0,
                          }}
                        >
                          {priceLabel}
                        </span>
                      </div>

                      {/* Full-Bleed Close-Up Motion Video + Razor-Sharp Studio Product Photo Badge */}
                      <div
                        className="vl-corner-ad-media"
                        style={{
                          position: 'relative',
                          width: '100%',
                          height: wideCard ? 118 : 94,
                          background: '#050814',
                        }}
                      >
                        <video
                          key={`corner-pip-ad-${activePipCommercial.id}`}
                          src={upgradeToFastStartUrl(activePipCommercial.videoUrl)}
                          poster={activePipCommercial.coverUrl || activePipProduct.imageUrl || undefined}
                          autoPlay
                          loop
                          muted
                          playsInline
                          preload="auto"
                          onLoadedData={(e) => {
                            e.currentTarget.muted = true;
                            e.currentTarget.play().catch(() => {});
                          }}
                          onCanPlay={(e) => {
                            e.currentTarget.muted = true;
                            e.currentTarget.play().catch(() => {});
                          }}
                          onPause={(e) => {
                            if (!document.hidden && !e.currentTarget.ended) {
                              e.currentTarget.play().catch(() => {});
                            }
                          }}
                          onError={() => setPipRotationStep((s) => s + 1)}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                            background: '#050814',
                          }}
                        />
                        {activePipProduct.imageUrl && (
                          <img
                            className="vl-corner-ad-cutout"
                            src={activePipProduct.imageUrl}
                            alt={activePipProduct.title}
                            style={{
                              position: 'absolute',
                              left: 8,
                              bottom: 8,
                              width: wideCard ? 54 : 46,
                              height: wideCard ? 54 : 46,
                              borderRadius: 10,
                              objectFit: 'contain',
                              background: '#FFFFFF',
                              padding: 3,
                              border: '2px solid #34D399',
                              boxShadow: '0 8px 20px rgba(0, 0, 0, 0.72)',
                            }}
                          />
                        )}
                      </div>

                      {/* Crystal-Clear Uncut 2-Line Product Name + Bold Buy CTA */}
                      <div
                        className="vl-corner-ad-copy"
                        style={{
                          padding: wideCard ? '9px 11px 10px' : '7px 9px 8px',
                          background: '#080D1A',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div
                          style={{
                            fontSize: wideCard ? 13 : 11.5,
                            fontWeight: 900,
                            color: '#FFFFFF',
                            lineHeight: 1.28,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            textShadow: '0 1px 2px rgba(0,0,0,0.8)',
                          }}
                        >
                          {activePipProduct.title}
                        </div>
                        <div
                          style={{
                            padding: wideCard ? '6px 10px' : '5px 8px',
                            borderRadius: 8,
                            background: 'linear-gradient(135deg, #34D399, #10B981)',
                            color: '#022C22',
                            fontSize: wideCard ? 11.5 : 10.5,
                            fontWeight: 900,
                            textAlign: 'center',
                            letterSpacing: '0.01em',
                          }}
                        >
                          ⚡ Tap to Shop · {priceLabel} →
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* ── FULL-STAGE BROADCAST TV PRODUCT ADVERT BREAK OVERLAY (Unskippable · Plays Full Commercial Duration!) ── */}
                {tvAdBreakActive && (tvAdCurrentCommercial || activePipCommercial) && activeTvAdProduct && (() => {
                  const adClip = tvAdCurrentCommercial || activePipCommercial;
                  const effTotalMs = Math.max(TV_MIDROLL_MIN_MS, tvAdTotalMs);
                  const secsLeft = Math.max(1, Math.ceil(tvAdRemainingMs / 1000));
                  const adProgressPct = Math.min(100, Math.max(0, ((effTotalMs - tvAdRemainingMs) / effTotalMs) * 100));
                  return (
                    <div
                      data-vl-tv-midroll-break="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        openProductInMarket(activeTvAdProduct);
                      }}
                      style={
                        useTvStage
                          ? {
                              position: 'absolute',
                              top: 66,
                              left: 16,
                              width: 'calc(100% - 32px)',
                              height: 496,
                              borderRadius: 14,
                              overflow: 'hidden',
                              border: '2px solid rgba(251, 191, 36, 0.85)',
                              background: '#050814',
                              boxShadow: '0 18px 48px rgba(0, 0, 0, 0.85)',
                              zIndex: 32,
                              cursor: 'pointer',
                            }
                          : {
                              position: 'absolute',
                              inset: 0,
                              overflow: 'hidden',
                              background: '#050814',
                              zIndex: 32,
                              cursor: 'pointer',
                            }
                      }
                    >
                      {adClip.videoUrl ? (
                        <video
                          key={`tv-midroll-${adClip.id}`}
                          ref={tvAdVideoRef}
                          src={upgradeToFastStartUrl(adClip.videoUrl)}
                          poster={adClip.coverUrl || activeTvAdProduct.imageUrl || undefined}
                          autoPlay
                          playsInline
                          loop={false}
                          muted={isMuted}
                          preload="auto"
                          onLoadedMetadata={(e) => {
                            const v = e.currentTarget;
                            try { v.currentTime = 0; } catch {}
                            if (Number.isFinite(v.duration) && v.duration > 0.5) {
                              const fullVideoMs = Math.max(TV_MIDROLL_MIN_MS, Math.round(v.duration * 1000));
                              tvAdMediaDrivenRef.current = true;
                              setTvAdTotalMs(fullVideoMs + 4800);
                              setTvAdRemainingMs(fullVideoMs + 4800);
                            }
                          }}
                          onTimeUpdate={(e) => {
                            if (tvAdPhase !== 'video') return;
                            const v = e.currentTarget;
                            if (Number.isFinite(v.duration) && v.duration > 0.5) {
                              tvAdMediaDrivenRef.current = true;
                            }
                          }}
                          onEnded={() => beginTvAdOutroTag()}
                          onError={() => beginTvAdOutroTag()}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            background: '#050814',
                            display: tvAdPhase === 'outro_tag' ? 'none' : 'block',
                          }}
                        />
                      ) : (
                        tvAdPhase === 'video' && (
                          <VibeLoopStageShowcaseSpot
                            key={`tv-showcase-${adClip.id}`}
                            adClip={adClip}
                            muted={isMuted}
                            active={tvAdPhase === 'video' && isPlaying && !quickBuyProduct && vlView === 'for_you'}
                            onTimeTick={(elapsedMs, totalBodyMs) => {
                              tvAdMediaDrivenRef.current = true;
                              setTvAdTotalMs(totalBodyMs + 4800);
                              setTvAdRemainingMs(Math.max(4800, totalBodyMs - elapsedMs + 4800));
                            }}
                            onEnded={() => beginTvAdOutroTag()}
                          />
                        )
                      )}

                      {tvAdPhase === 'outro_tag' && (
                        <>
                          <audio
                            ref={tvAdTagAudioRef}
                            src={VIBELOOP_SPHERA_TAG_AUDIO_URL}
                            autoPlay
                            muted={isMuted}
                            onEnded={() => finishTvMidRollAdBreak()}
                            onError={() => finishTvMidRollAdBreak()}
                          />
                          <VibeLoopThreeProductOutroGrid
                            podItems={tvAdPodQueueRef.current}
                            fallbackProduct={activeTvAdProduct}
                            supplementalPool={pipCommercialPool}
                            contextText={`${current?.caption || ''} ${(current?.hashtags || []).join(' ')}`}
                            stepOffset={activeIndex * 3 + pipRotationStep}
                            onSelectProduct={(prod) => openProductInMarket(prod)}
                          />
                        </>
                      )}

                      {/* Broadcast Network Top Status Strip */}
                      <div
                        className="vl-ad-break-top vl-ad-break-top-abs"
                        style={{
                          position: 'absolute',
                          top: 10,
                          left: 12,
                          right: 12,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          flexWrap: 'nowrap',
                        }}
                      >
                        <div
                          className="vl-ad-break-pill"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 7,
                            padding: '5px 11px',
                            borderRadius: 999,
                            background: 'rgba(10, 14, 26, 0.86)',
                            border: '1px solid rgba(251, 191, 36, 0.72)',
                            backdropFilter: 'blur(8px)',
                            minWidth: 0,
                            overflow: 'hidden',
                          }}
                        >
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: 999,
                              background: (adClip as any)?.isSimilarProductMatch ? '#10B981' : '#F59E0B',
                              color: (adClip as any)?.isSimilarProductMatch ? '#022C22' : '#090D16',
                              fontSize: 10,
                              fontWeight: 900,
                              letterSpacing: '0.04em',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {(adClip as any)?.isSimilarProductMatch ? 'SIMILAR · BUY OURS · ' : ''}
                            {tvAdPhase === 'outro_tag'
                              ? `${Math.max(1, tvAdPodQueueRef.current.length)} DEALS`
                              : `AD ${Math.min(Math.max(1, tvAdPodQueueRef.current.length), tvAdPodIndexRef.current + 1)}/${Math.max(1, tvAdPodQueueRef.current.length)}`}
                          </span>
                          <span style={{ fontSize: 11.5, fontWeight: 800, color: '#FEF3C7', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            <span className="vl-ad-break-verbose">
                              {(adClip as any)?.isSimilarProductMatch
                                ? `${(adClip as any)?.buyOursPitch || 'Similar item available — Buy Ours on Sphera Bazaar'} · Video in `
                                : 'Get it on VibeLoop & Sphera Bazaar · Continues in '}
                            </span>
                            {secsLeft}s
                          </span>
                        </div>

                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                          {smartAdCfg.allowSkipSelectedAds && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                recordSmartAdEvent('skip', { cfg: smartAdCfg });
                                finishTvMidRollAdBreak();
                              }}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 999,
                                border: '1px solid rgba(255,255,255,0.32)',
                                background: 'rgba(15, 23, 42, 0.86)',
                                color: '#E2E8F0',
                                fontSize: 11,
                                fontWeight: 800,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              Skip ›
                            </button>
                          )}
                          <button
                            type="button"
                            className="vl-ad-sound-btn"
                            data-vl-mute-toggle="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              autoMutedByBrowserRef.current = false;
                              const nextMute = !isMuted;
                              setIsMuted(nextMute);
                              if (feedVideoRef.current) {
                                feedVideoRef.current.volume = 1;
                                feedVideoRef.current.muted = nextMute;
                              }
                              if (tvAdVideoRef.current) {
                                tvAdVideoRef.current.volume = 1;
                                tvAdVideoRef.current.muted = nextMute;
                              }
                              if (tvAdTagAudioRef.current) {
                                tvAdTagAudioRef.current.volume = 1;
                                tvAdTagAudioRef.current.muted = nextMute;
                              }
                            }}
                            style={{
                              padding: '5px 11px',
                              borderRadius: 999,
                              border: isMuted ? '1.5px solid #FBBF24' : '1px solid rgba(255,255,255,0.28)',
                              background: isMuted ? '#F59E0B' : 'rgba(10, 14, 26, 0.82)',
                              color: isMuted ? '#090D16' : '#F8FAFC',
                              fontSize: 11.5,
                              fontWeight: 900,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {isMuted ? '🔇' : '🔊'}
                            <span className="vl-ad-sound-label">{isMuted ? ' Tap for Sound' : ' Sound On'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Shoppable Broadcast Lower-Third Banner (Video phase ONLY so outro grid is 100% unobstructed!) */}
                      {tvAdPhase === 'video' && (
                        <div
                          className="vl-ad-break-bottom vl-ad-break-bottom-abs"
                          style={{
                            position: 'absolute',
                            left: 12,
                            right: 12,
                            bottom: 12,
                            padding: '9px 13px',
                            borderRadius: 14,
                            background: 'rgba(8, 12, 24, 0.90)',
                            border: '1px solid rgba(52, 211, 153, 0.62)',
                            backdropFilter: 'blur(10px)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            flexWrap: 'nowrap',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
                            {activeTvAdProduct.imageUrl && (
                              <img
                                className="vl-ad-break-thumb"
                                src={activeTvAdProduct.imageUrl}
                                alt={activeTvAdProduct.title}
                                style={{
                                  width: 40,
                                  height: 40,
                                  borderRadius: 9,
                                  objectFit: 'contain',
                                  background: '#FFFFFF',
                                  padding: 2,
                                  border: '1px solid rgba(255,255,255,0.22)',
                                  flexShrink: 0,
                                }}
                              />
                            )}
                            <div style={{ minWidth: 0 }}>
                              <div className="vl-ad-break-subtext" style={{ fontSize: 10, fontWeight: 900, color: '#6EE7B7', letterSpacing: '0.04em' }}>
                                {(adClip as any)?.isSimilarProductMatch
                                  ? `✨ SIMILAR TO THIS VIDEO · BUY OURS (${activeTvAdProduct.brand})`
                                  : `AVAILABLE ON VIBELOOP & SPHERA BAZAAR · ${activeTvAdProduct.brand}`}
                              </div>
                              <div
                                className="vl-ad-break-title"
                                style={{
                                  fontSize: 13,
                                  fontWeight: 900,
                                  color: '#FFFFFF',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {activeTvAdProduct.title}
                              </div>
                              <div className="vl-ad-break-subtext" style={{ fontSize: 10.5, fontWeight: 700, color: '#FDE68A' }}>
                                {(adClip as any)?.isSimilarProductMatch
                                  ? (adClip as any)?.buyOursPitch || 'Similar to the item featured here — Buy Ours on Sphera Bazaar'
                                  : 'Get this product today on VibeLoop & Sphera Bazaar'}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            className="vl-ad-break-cta"
                            onClick={(e) => {
                              e.stopPropagation();
                              recordSmartAdEvent('click', { kind: tvAdBreakKind, cfg: smartAdCfg });
                              openProductInMarket(activeTvAdProduct);
                            }}
                            style={{
                              padding: '8px 15px',
                              borderRadius: 999,
                              border: 'none',
                              background: 'linear-gradient(135deg, #10B981, #059669)',
                              color: '#042F2E',
                              fontSize: 12,
                              fontWeight: 900,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                              boxShadow: '0 6px 18px rgba(16, 185, 129, 0.4)',
                            }}
                          >
                            ⚡ <span className="vl-ad-break-verbose">{(adClip as any)?.isSimilarProductMatch ? 'Buy Ours · ' : `${formatAdCtaLabel(activeTvAdProduct).replace(/\s*→$/, '')} · `}</span>{formatAdPriceLabel(activeTvAdProduct)} →
                          </button>
                        </div>
                      )}

                      {/* Live 5-Second Broadcast Ad Progress Bar */}
                      <div
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: 0,
                          height: 5,
                          background: 'rgba(255,255,255,0.18)',
                        }}
                      >
                        <div
                          style={{
                            width: `${adProgressPct}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, #F59E0B, #FBBF24)',
                            transition: 'width 0.1s linear',
                          }}
                        />
                      </div>
                    </div>
                  );
                })()}

                {/* Clean Zero-Clutter Floating Corner Pills: Bottom-Left In-Video Quick Buy + Bottom-Right Next Part ▶ (on native streams only so YouTube iframes have zero overlapping UI) */}
                {!vlzenActive && !tvAdBreakActive && !extractYouTubeId(current.videoUrl) && (
                  <div
                    className={useTvStage ? 'vl-tv-quickbuy-bar' : undefined}
                    style={
                      useTvStage
                        ? {
                            position: 'absolute',
                            top: 516,
                            left: 28,
                            right: 28,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            pointerEvents: 'none',
                            zIndex: 23,
                          }
                        : {
                            position: 'absolute',
                            bottom: 92,
                            left: 12,
                            right: 68,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            pointerEvents: 'none',
                            zIndex: 23,
                          }
                    }
                  >
                    {activeStageLinkedProduct ? (
                      <button
                        type="button"
                        data-vl-invideo-quickbuy="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          openProductInMarket(activeStageLinkedProduct);
                        }}
                        style={{
                          pointerEvents: 'auto',
                          padding: useTvStage ? '5px 12px 5px 6px' : '4px 10px 4px 5px',
                          borderRadius: 999,
                          border: '1.5px solid #34D399',
                          background: 'rgba(11, 18, 32, 0.9)',
                          backdropFilter: 'blur(10px)',
                          boxShadow: '0 6px 20px rgba(16, 185, 129, 0.38)',
                          color: '#F8FAFC',
                          fontSize: useTvStage ? 12 : 11,
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: useTvStage ? 8 : 6,
                          minWidth: 0,
                          maxWidth: useTvStage ? 420 : '100%',
                          flexShrink: 1,
                        }}
                        title={`Quick Buy: Open ${activeStageLinkedProduct.title} directly in VL Market`}
                      >
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: 999,
                            background: 'linear-gradient(135deg, #10B981, #059669)',
                            color: '#041E13',
                            fontSize: useTvStage ? 11.5 : 10.5,
                            fontWeight: 900,
                            letterSpacing: 0.2,
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                        >
                          {resolveAdPillar(activeStageLinkedProduct) === 'bazaar_eat'
                            ? '🍽️ Order Now'
                            : resolveAdPillar(activeStageLinkedProduct) === 'music_books'
                              ? `🎧 ${formatAdCtaLabel(activeStageLinkedProduct).replace(/\s*→$/, '')}`
                              : '⚡ Quick Buy'}
                        </span>
                        <span
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            minWidth: 0,
                          }}
                        >
                          {activeStageLinkedProduct.title.slice(0, useTvStage ? 30 : 20)}
                        </span>
                        <span style={{ color: '#5EEAD4', fontWeight: 900, whiteSpace: 'nowrap', flexShrink: 0 }}>
                          {formatAdPriceLabel(activeStageLinkedProduct)} →
                        </span>
                      </button>
                    ) : (
                      <span />
                    )}

                    {creatorNextPartIdx >= 0 && (
                      <button
                        type="button"
                        data-vl-next-part-btn="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveIndex(creatorNextPartIdx);
                          notify(`▶ Playing next part from @${current.creatorUsername}`);
                        }}
                        style={{
                          pointerEvents: 'auto',
                          padding: '5px 11px',
                          borderRadius: 999,
                          border: '1px solid rgba(116, 102, 245, 0.65)',
                          background: 'rgba(15, 23, 42, 0.78)',
                          backdropFilter: 'blur(8px)',
                          color: '#E0E7FF',
                          fontSize: 11.5,
                          fontWeight: 800,
                          flexShrink: 0,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                        title={`Watch next clip from @${current.creatorUsername}`}
                      >
                        Next Part ▶
                      </button>
                    )}
                  </div>
                )}

                {/* Interactive Hover-Scrub Timeline with Chapter Tooltips (4px -> 8px on hover) */}
                <div
                  className={useTvStage ? 'vl-tv-scrub-timeline' : undefined}
                  data-vl-scrub-timeline="true"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
                    setTimelineHoverPct(pct);
                  }}
                  onMouseLeave={() => setTimelineHoverPct(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (tvAdBreakActive) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                    const dur =
                      feedVideoRef.current && Number.isFinite(feedVideoRef.current.duration) && feedVideoRef.current.duration > 0
                        ? feedVideoRef.current.duration
                        : Number(current.duration || 15);
                    seekVideoToSec(pct * dur);
                  }}
                  style={
                    useTvStage
                      ? {
                          position: 'absolute',
                          top: 554,
                          left: 16,
                          width: 'calc(100% - 32px)',
                          height: timelineHoverPct !== null ? 9 : 5,
                          background: 'rgba(255, 255, 255, 0.16)',
                          borderRadius: '0 0 14px 14px',
                          cursor: 'pointer',
                          zIndex: 24,
                          transition: 'height 0.15s ease',
                        }
                      : {
                          position: 'absolute',
                          bottom: 0,
                          left: 0,
                          right: 0,
                          height: timelineHoverPct !== null ? 8 : 4,
                          background: 'rgba(255, 255, 255, 0.18)',
                          cursor: 'pointer',
                          zIndex: 24,
                          transition: 'height 0.15s ease',
                        }
                  }
                >
                  <div
                    style={{
                      width: `${progressPct}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #7466F5, #21C9B7)',
                      borderRadius: 'inherit',
                      transition: 'width 0.1s linear',
                    }}
                  />
                  {timelineHoverPct !== null && (() => {
                    const dur =
                      feedVideoRef.current && Number.isFinite(feedVideoRef.current.duration) && feedVideoRef.current.duration > 0
                        ? feedVideoRef.current.duration
                        : Number(current.duration || 15);
                    const hoverSec = (timelineHoverPct / 100) * dur;
                    const chapLabel =
                      timelineHoverPct < 33 ? 'Intro Hook' : timelineHoverPct < 66 ? 'Main Breakdown' : 'Key Takeaway';
                    return (
                      <div
                        style={{
                          position: 'absolute',
                          bottom: 14,
                          left: `${Math.max(10, Math.min(90, timelineHoverPct))}%`,
                          transform: 'translateX(-50%)',
                          padding: '3px 8px',
                          borderRadius: 7,
                          background: 'rgba(15, 23, 42, 0.92)',
                          border: '1px solid #34394C',
                          color: '#F8FAFC',
                          fontSize: 10.5,
                          fontWeight: 800,
                          whiteSpace: 'nowrap',
                          pointerEvents: 'none',
                        }}
                      >
                        {formatBroadcastClock(hoverSec)} · {chapLabel}
                      </div>
                    );
                  })()}
                </div>
              </>
            ) : current ? (
              <canvas
                ref={motionCanvasRef}
                width={860}
                height={496}
                onClick={togglePlayPause}
                style={
                  useTvStage
                    ? {
                        position: 'absolute',
                        top: 66,
                        left: 16,
                        width: 'calc(100% - 32px)',
                        height: 496,
                        borderRadius: 14,
                        cursor: 'pointer',
                      }
                    : {
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        cursor: 'pointer',
                      }
                }
              />
            ) : null}

            {/* Double-click Heart Burst */}
            {heartBurst && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                  zIndex: 25,
                  fontSize: 78,
                  color: '#F43F5E',
                  textShadow: '0 6px 24px rgba(244,63,94,0.55)',
                }}
              >
                ♥
              </div>
            )}

            {/* Paused Overlay Indicator */}
            {!isPlaying && current && (
              <div
                onClick={togglePlayPause}
                style={
                  useTvStage
                    ? {
                        position: 'absolute',
                        top: 66,
                        left: 16,
                        right: 16,
                        height: 496,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 15,
                        cursor: 'pointer',
                      }
                    : {
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 15,
                        cursor: 'pointer',
                      }
                }
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 32,
                    background: 'rgba(0,0,0,0.55)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 24,
                  }}
                >
                  ▶
                </div>
              </div>
            )}

            {/* Top In-Stage Active Creator Header (Exact 64px height preserving pixel-locked TV/Mobile stage coordinates!) */}
            <div
              style={{
                position: 'relative',
                zIndex: 20,
                height: 64,
                boxSizing: 'border-box',
                padding: '8px 14px',
                background: 'linear-gradient(to bottom, rgba(0,0,0,0.86), rgba(0,0,0,0.34), transparent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                pointerEvents: tvAdBreakActive ? 'none' : 'auto',
                opacity: tvAdBreakActive ? 0.45 : 1,
              }}
            >
              {(() => {
                const activeUname = String(current?.creatorUsername || 'vibeloop');
                const activeRing = uniqueCreatorRings.find((r) => r.username === activeUname);
                const portraitSrc =
                  activeRing?.avatarUrl ||
                  current?.creatorAvatarUrl ||
                  'https://images.unsplash.com/photo-1531384441138-2736e62e0919?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92';
                return (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: '50%',
                        padding: 2,
                        boxSizing: 'border-box',
                        background: 'linear-gradient(135deg, #21C9B7, #EC4899, #F59E0B)',
                        flexShrink: 0,
                      }}
                    >
                      <img
                        src={portraitSrc}
                        alt={activeUname}
                        onError={(e) => {
                          const img = e.currentTarget as HTMLImageElement;
                          if (activeRing?.fallbackAvatarUrl && img.src !== activeRing.fallbackAvatarUrl) {
                            img.src = activeRing.fallbackAvatarUrl;
                          }
                        }}
                        style={{
                          width: '100%',
                          height: '100%',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          objectPosition: 'center 20%',
                          border: '2px solid #090D16',
                          boxSizing: 'border-box',
                          display: 'block',
                        }}
                      />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13.5,
                          fontWeight: 900,
                          color: '#FFFFFF',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          textShadow: '0 1px 4px rgba(0,0,0,0.85)',
                        }}
                      >
                        {current?.creatorDisplayName || `@${activeUname}`}
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: '#5EEAD4',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        @{activeUname} · Clip {activeIndex + 1} of {videos.length}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {videos.length > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((p) => (p - 1 + videos.length) % videos.length)}
                    title="Previous video (←)"
                    aria-label="Previous video"
                    style={{
                      padding: '5px 11px',
                      borderRadius: 999,
                      border: '1px solid rgba(255,255,255,0.24)',
                      background: 'rgba(16, 19, 29, 0.88)',
                      color: '#FAFAFA',
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ‹ Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((p) => (p + 1) % videos.length)}
                    title="Next video (→)"
                    aria-label="Next video"
                    style={{
                      padding: '5px 11px',
                      borderRadius: 999,
                      border: '1px solid rgba(33, 201, 183, 0.5)',
                      background: 'rgba(16, 19, 29, 0.88)',
                      color: '#5EEAD4',
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Next ›
                  </button>
                </div>
              )}
            </div>

            {current ? (
              <>
                {/* Action Bar: Centered Horizontal Studio Dock in TV 16:9 Mode | Clean 5-Icon Right Rail in 9:16 Mode */}
                <div
                  className={`vl-rail${useTvStage ? ' vl-rail-tv' : ''}`}
                  style={
                    useTvStage
                      ? {
                          position: 'relative',
                          margin: '500px 16px 0',
                          zIndex: 22,
                          padding: '10px 16px 14px',
                          borderRadius: 14,
                          background: '#1C2030',
                          border: '1px solid #2C3144',
                          display: 'flex',
                          flexDirection: 'row',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                        }
                      : {
                          position: 'absolute',
                          right: 10,
                          bottom: 80,
                          zIndex: 22,
                          padding: '8px 6px 10px',
                          borderRadius: 999,
                          background: 'rgba(16, 19, 29, 0.62)',
                          backdropFilter: 'blur(10px)',
                          WebkitBackdropFilter: 'blur(10px)',
                          border: '1px solid rgba(255, 255, 255, 0.14)',
                          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 13,
                        }
                  }
                >
                  {/* 1. Creator Avatar Link + Quick Follow Badge */}
                  <div style={{ position: 'relative', marginBottom: 4 }}>
                    <Link
                      href={`/u/${encodeURIComponent(current.creatorUsername)}`}
                      title={`View @${current.creatorUsername}'s profile`}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        background: '#1C2030',
                        border: `2px solid ${current.creatorAvatarColor || '#A3E635'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: 16,
                        color: '#FAFAFA',
                        textDecoration: 'none',
                        overflow: 'hidden',
                      }}
                    >
                      {current.creatorAvatarUrl ? (
                        <img
                          src={current.creatorAvatarUrl}
                          alt={current.creatorUsername}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        current.creatorUsername[0]?.toUpperCase()
                      )}
                    </Link>
                    {session.user?.id !== current.creatorId && (
                      <button
                        onClick={() => mutateFeed({ action: 'toggle_follow', creatorId: current.creatorId })}
                        style={{
                          position: 'absolute',
                          bottom: -7,
                          left: 12,
                          width: 20,
                          height: 20,
                          borderRadius: 10,
                          border: 'none',
                          background: current.isFollowed ? '#22C55E' : '#7466F5',
                          color: '#FFFFFF',
                          fontWeight: 900,
                          fontSize: 12,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        title="Follow creator"
                      >
                        {current.isFollowed ? '✓' : '+'}
                      </button>
                    )}
                  </div>

                  {/* 2. Like */}
                  <button
                    onClick={() => mutateFeed({ action: 'toggle_like', videoId: current.id })}
                    style={actionIconBtn}
                    aria-label="Like video"
                  >
                    <svg width="25" height="25" viewBox="0 0 24 24" fill={current.likedByViewer ? '#F43F5E' : 'rgba(255,255,255,0.92)'}>
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                    <span style={{ fontSize: 12, fontWeight: 700 }}>{current.likesCount}</span>
                  </button>

                  {/* 3. Comments Bottom Sheet Trigger */}
                  <button
                    type="button"
                    onClick={() => setShowCommentsSheet(true)}
                    style={actionIconBtn}
                    title="Open comments & replies"
                    aria-label="Open comments"
                  >
                    <svg width="23" height="23" viewBox="0 0 24 24" fill="rgba(255,255,255,0.92)">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z" />
                    </svg>
                    <span style={{ fontSize: 12, fontWeight: 700 }}>{current.comments?.length || 0}</span>
                  </button>

                  {/* 4. Bookmark / Save */}
                  <button
                    onClick={() => mutateFeed({ action: 'toggle_bookmark', videoId: current.id })}
                    style={actionIconBtn}
                    aria-label="Save video"
                  >
                    <svg width="23" height="23" viewBox="0 0 24 24" fill={current.bookmarkedByViewer ? '#7466F5' : 'rgba(255,255,255,0.92)'}>
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                    </svg>
                    <span style={{ fontSize: 12, fontWeight: 700 }}>{current.bookmarksCount}</span>
                  </button>

                  {/* 5. Share Clip */}
                  <button
                    onClick={handleShareClip}
                    style={actionIconBtn}
                    title="Share video"
                    aria-label="Share video"
                  >
                    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.92)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="18" cy="5" r="3" />
                      <circle cx="6" cy="12" r="3" />
                      <circle cx="18" cy="19" r="3" />
                      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                    </svg>
                    <span style={{ fontSize: 12, fontWeight: 700 }}>{current.sharesCount || 0}</span>
                  </button>

                  {/* 5a. ✨ Remix This Video in VibeLoop AI Creator Studio */}
                  <button
                    type="button"
                    data-vl-foryou-remix-btn="true"
                    onClick={() => {
                      stageVideoForAiRemix(current);
                      recordViewerWatchTelemetry({
                        video: current,
                        watchSeconds: Math.max(12, clipElapsedSec),
                        durationSeconds: Number(current.duration || 30),
                        remixed: true,
                        syncServer: false,
                      });
                      setVlView('ai_studio');
                      notify('✨ Loaded into AI Creator Studio — customize & produce your remix!');
                    }}
                    style={{
                      ...actionIconBtn,
                      color: '#DDD6FE',
                    }}
                    title="Remix this video in VibeLoop AI Creator Studio"
                    aria-label="Remix video with AI"
                  >
                    <span
                      style={{
                        fontSize: 19,
                        lineHeight: 1,
                        filter: 'drop-shadow(0 0 8px rgba(167, 139, 250, 0.65))',
                      }}
                    >
                      ✨
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#DDD6FE' }}>Remix</span>
                  </button>

                  {/* 5b. Email External Invite (in Widescreen TV Dock) */}
                  {useTvStage && (
                    <button
                      type="button"
                      onClick={() =>
                        setEmailInvitePreset({
                          inviteKind: 'video_watch',
                          entityId: current.id,
                          entityTitle: (current.caption || '').slice(0, 90),
                          targetPath: `/v/${encodeURIComponent(current.id)}`,
                          coverImageUrl: `/api/v1/og/${encodeURIComponent(current.id)}`,
                          senderUsername: current.creatorUsername,
                        })
                      }
                      style={actionIconBtn}
                      title="Send video via Email Invite Card"
                      aria-label="Email Invite"
                    >
                      <span style={{ fontSize: 19, lineHeight: 1 }}>✉️</span>
                      <span style={{ fontSize: 11, fontWeight: 700 }}>Email</span>
                    </button>
                  )}

                  {/* 5b. Live Video Effects Studio Button on Right Rail */}
                  <button
                    type="button"
                    onClick={() => setShowLiveFxDrawer((v) => !v)}
                    style={{
                      ...actionIconBtn,
                      color:
                        showLiveFxDrawer ||
                        (activeClipEffectsConfig.appliedEffects?.length || 0) > 0
                          ? '#21C9B7'
                          : '#FAFAFA',
                    }}
                    title="Open Live Video Effects Studio (Filters, Motion, Mirror Split, VHS 1998, AR Particles, Beauty, AI Backdrops, Stickers & Voice FX)"
                    aria-label="Video Effects Studio"
                  >
                    <span style={{ fontSize: 20, lineHeight: 1 }}>🎨</span>
                    <span style={{ fontSize: 11, fontWeight: 800 }}>
                      FX
                      {(activeClipEffectsConfig.appliedEffects?.length || 0) > 0
                        ? ` (${activeClipEffectsConfig.appliedEffects.length})`
                        : ''}
                    </span>
                  </button>

                  {/* ⋯ More Actions Sheet Trigger (Duet, Tip/Enhance, Creator Profile, Copy Link, Mute/Hide/Report) */}
                  <button
                    type="button"
                    onClick={() => setShowMoreSheet(true)}
                    style={actionIconBtn}
                    title="Clip, creator & safety actions (Duet, Tip, Profile, Copy Link, Mute, Report)"
                    aria-label="More options"
                  >
                    <span style={{ fontSize: 20, lineHeight: 1, fontWeight: 900 }}>⋯</span>
                    <span style={{ fontSize: 11, fontWeight: 700 }}>More</span>
                  </button>

                  {/* Prev / Next Chevrons */}
                  <div style={{ display: 'flex', flexDirection: useTvStage ? 'row' : 'column', gap: 5, pointerEvents: tvAdBreakActive ? 'none' : 'auto', opacity: tvAdBreakActive ? 0.45 : 1 }}>
                    <button
                      onClick={() => { if (!tvAdBreakActive) setActiveIndex((p) => (p - 1 + videos.length) % videos.length); }}
                      style={miniNavBtn}
                      title="Previous video (↑)"
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => { if (!tvAdBreakActive) setActiveIndex((p) => (p + 1 + videos.length) % videos.length); }}
                      style={miniNavBtn}
                      title="Next video (↓)"
                    >
                      ▼
                    </button>
                  </div>
                </div>

                {/* Celebratory Tip Burst */}
                {tipBurst && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '38%',
                      left: 18,
                      right: useTvStage ? 18 : 76,
                      zIndex: 28,
                      padding: '10px 14px',
                      borderRadius: 14,
                      background: 'rgba(9,9,11,0.9)',
                      border: '1px solid #FACC15',
                      color: '#FACC15',
                      fontWeight: 900,
                      fontSize: 13,
                      textAlign: 'center',
                      pointerEvents: 'none',
                      boxShadow: '0 10px 28px rgba(0,0,0,0.6)',
                    }}
                  >
                    {tipBurst}
                  </div>
                )}

                {/* VLREACT: Floating Live Emoji Pulses (Only visible for 1.8s when tapped) */}
                {vlreactBursts.map((b) => (
                  <div
                    key={b.id}
                    style={{
                      position: 'absolute',
                      bottom: 136,
                      left: `${b.leftPct}%`,
                      zIndex: 29,
                      fontSize: 28,
                      pointerEvents: 'none',
                      filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.65))',
                      animation: 'vlreactFloatUp 1.75s ease-out forwards',
                    }}
                  >
                    {b.emoji}
                  </div>
                ))}

                {/* Live Synchronized Auto-Captions (CC) Overlay */}
                {ccEnabled && activeCaptionCue && (
                  <div
                    className={useTvStage ? 'vl-tv-caption-bar' : undefined}
                    style={{
                      position: 'absolute',
                      left: 20,
                      right: useTvStage ? 20 : 76,
                      top: useTvStage ? 482 : undefined,
                      bottom: useTvStage ? undefined : 106,
                      zIndex: 22,
                      display: 'flex',
                      justifyContent: 'center',
                      pointerEvents: 'none',
                    }}
                  >
                    <span
                      style={{
                        padding: '5px 11px',
                        borderRadius: 8,
                        background: 'rgba(9,9,11,0.82)',
                        border: '1px solid rgba(255,255,255,0.14)',
                        color: '#FAFAFA',
                        fontSize: 12,
                        fontWeight: 700,
                        lineHeight: 1.35,
                        textAlign: 'center',
                      }}
                    >
                      {activeCaptionCue.text}
                    </span>
                  </div>
                )}

                {/* Live Stage Video FX Studio Drawer (All 9 Categories: Filters, Motion/VHS/Mirror, AR/Particles, AI/GreenScreen, Beauty, Adjust, Audio/Voice, Stickers & Text, Stage Enhancers) */}
                {showLiveFxDrawer && current && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      left: 12,
                      right: useTvStage ? 12 : 68,
                      bottom: useTvStage ? 148 : 118,
                      maxHeight: 430,
                      overflowY: 'auto',
                      zIndex: 28,
                      padding: 13,
                      borderRadius: 18,
                      background: 'rgba(11, 14, 23, 0.95)',
                      border: '1.5px solid rgba(116, 102, 245, 0.65)',
                      boxShadow: '0 18px 44px rgba(0,0,0,0.85)',
                      backdropFilter: 'blur(14px)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 9,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 900, color: '#5EEAD4' }}>
                          🎨 VibeLoop Live Video FX Studio
                        </div>
                        <div style={{ fontSize: 10.5, color: '#A8AEC2' }}>
                          Tap any effect to apply live on @{current.creatorUsername}&apos;s video
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                        <button
                          type="button"
                          onClick={handleResetLiveStageEffects}
                          style={{
                            padding: '4px 8px',
                            borderRadius: 7,
                            border: '1px solid #34394C',
                            background: '#1C2030',
                            color: '#FDA4AF',
                            fontSize: 10.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          ↺ Reset
                        </button>
                        <button
                          type="button"
                          disabled={savingLiveFx}
                          onClick={handleSaveLiveStageEffects}
                          style={{
                            padding: '4px 9px',
                            borderRadius: 7,
                            border: '1px solid #21C9B7',
                            background: 'rgba(33, 201, 183, 0.2)',
                            color: '#5EEAD4',
                            fontSize: 10.5,
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          {savingLiveFx ? 'Saving…' : '💾 Save FX'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowLiveFxDrawer(false)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#A8AEC2',
                            fontSize: 13,
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    {/* Category Tabs */}
                    <div
                      className="vl-no-scrollbar"
                      style={{
                        display: 'flex',
                        gap: 5,
                        overflowX: 'auto',
                        paddingBottom: 7,
                        marginBottom: 8,
                        borderBottom: '1px solid #262B3D',
                      }}
                    >
                      {(
                        [
                          { id: 'filters', label: '🎬 Filters (11)' },
                          { id: 'motion', label: '⚡ Motion, VHS & Mirror (11)' },
                          { id: 'ar', label: '🎉 AR & Particles (7)' },
                          { id: 'ai', label: '🌆 AI & Green Screen' },
                          { id: 'beauty', label: '✨ Beauty Glow' },
                          { id: 'adjust', label: '🎚 Exposure' },
                          { id: 'audio', label: '🎙 Voice & EQ' },
                          { id: 'stickers', label: '🔥 Stickers (12)' },
                          { id: 'text', label: '🔤 Text Overlay' },
                          { id: 'stage', label: '🚀 Stage 4K/Dub' },
                        ] as const
                      ).map((tab) => {
                        const active = liveFxCategory === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setLiveFxCategory(tab.id)}
                            style={{
                              padding: '5px 9px',
                              borderRadius: 999,
                              border: active ? '1px solid #21C9B7' : '1px solid #34394C',
                              background: active ? 'rgba(33, 201, 183, 0.22)' : '#181C2A',
                              color: active ? '#5EEAD4' : '#D4D4D8',
                              fontSize: 10.5,
                              fontWeight: 800,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Catalog Grid for Filters / Motion / AR / AI / Beauty / Adjust / Audio */}
                    {(['filters', 'motion', 'ar', 'ai', 'beauty', 'adjust', 'audio'] as const).includes(
                      liveFxCategory as any
                    ) && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))',
                            gap: 6,
                          }}
                        >
                          {VIDEO_EFFECTS_CATALOG.filter(
                            (e) =>
                              e.category === liveFxCategory &&
                              e.implementationTier !== 'sdk_roadmap'
                          ).map((eff) => {
                            const applied = activeClipEffectsConfig.appliedEffects?.find(
                              (a) => a.effectId === eff.id && a.enabled
                            );
                            const isVoiceActive =
                              eff.category === 'audio' &&
                              activeClipEffectsConfig.voiceEffectId === eff.id;
                            const isOn = Boolean(applied || isVoiceActive);
                            return (
                              <button
                                key={eff.id}
                                type="button"
                                onClick={() => {
                                  if (eff.category === 'audio') {
                                    // Apply live voice pitch / EQ profile and save voiceEffectId
                                    const nextVoice = isVoiceActive ? null : eff.id;
                                    if (eff.id === 'audio.voice_deep') {
                                      setViewerSpeed(isVoiceActive ? 1 : 0.88);
                                      handleSelectVleqPreset('bass');
                                    } else if (eff.id === 'audio.voice_chipmunk') {
                                      setViewerSpeed(isVoiceActive ? 1 : 1.25);
                                      handleSelectVleqPreset('vocal');
                                    } else if (eff.id === 'audio.voice_robot') {
                                      handleSelectVleqPreset('vocal');
                                    } else if (eff.id === 'audio.voice_echo') {
                                      handleSelectVleqPreset('studio');
                                    }
                                    setLiveFxOverrides((prev) => {
                                      const existingCfg =
                                        prev[current.id]?.effectsConfig ||
                                        current.effectsConfig ||
                                        DEFAULT_VIDEO_EFFECTS_CONFIG;
                                      return {
                                        ...prev,
                                        [current.id]: {
                                          effectsConfig: {
                                            ...existingCfg,
                                            voiceEffectId: nextVoice,
                                          },
                                          textOverlay: activeClipTextOverlay,
                                        },
                                      };
                                    });
                                    notify(
                                      nextVoice
                                        ? `${eff.icon} ${eff.name} Voice FX ON`
                                        : `${eff.icon} ${eff.name} Voice FX OFF`
                                    );
                                    return;
                                  }
                                  handleToggleLiveStageEffect(eff.id);
                                  notify(
                                    isOn
                                      ? `${eff.icon} ${eff.name} turned OFF`
                                      : `${eff.icon} ${eff.name} applied live!`
                                  );
                                }}
                                style={{
                                  padding: '7px 8px',
                                  borderRadius: 10,
                                  border: isOn
                                    ? '1.5px solid #21C9B7'
                                    : '1px solid rgba(255,255,255,0.12)',
                                  background: isOn
                                    ? 'linear-gradient(135deg, rgba(33,201,183,0.24), rgba(116,102,245,0.24))'
                                    : '#161A28',
                                  color: '#FAFAFA',
                                  textAlign: 'left',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 3,
                                }}
                                title={eff.description}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    fontSize: 11,
                                    fontWeight: 800,
                                  }}
                                >
                                  <span>
                                    {eff.icon} {eff.name}
                                  </span>
                                  {isOn && (
                                    <span style={{ color: '#5EEAD4', fontSize: 10 }}>✓</span>
                                  )}
                                </div>
                                <div
                                  style={{
                                    fontSize: 9.5,
                                    color: '#94A3B8',
                                    lineHeight: 1.25,
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                  }}
                                >
                                  {eff.description}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Parameter Controls for Active Effects in this Category */}
                        {VIDEO_EFFECTS_CATALOG.filter(
                          (e) =>
                            e.category === liveFxCategory &&
                            activeClipEffectsConfig.appliedEffects?.some(
                              (a) => a.effectId === e.id && a.enabled
                            )
                        ).map((eff) => {
                          const applied = activeClipEffectsConfig.appliedEffects.find(
                            (a) => a.effectId === eff.id
                          );
                          if (!applied || eff.parameters.length === 0) return null;
                          return (
                            <div
                              key={`param-${eff.id}`}
                              style={{
                                padding: '8px 10px',
                                borderRadius: 10,
                                background: '#141826',
                                border: '1px solid rgba(33, 201, 183, 0.4)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 6,
                              }}
                            >
                              <div style={{ fontSize: 11, fontWeight: 800, color: '#5EEAD4' }}>
                                {eff.icon} Customize {eff.name}
                              </div>
                              {eff.parameters.map((param) => {
                                const val = applied.params[param.key] ?? param.defaultValue;
                                if (param.type === 'slider') {
                                  return (
                                    <div
                                      key={param.key}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: 8,
                                        fontSize: 10.5,
                                      }}
                                    >
                                      <span style={{ color: '#D4D4D8', minWidth: 95 }}>
                                        {param.label}:{' '}
                                        <strong style={{ color: '#5EEAD4' }}>
                                          {val}
                                          {param.unit || ''}
                                        </strong>
                                      </span>
                                      <input
                                        type="range"
                                        min={param.min ?? 0}
                                        max={param.max ?? 100}
                                        step={param.step ?? 1}
                                        value={Number(val)}
                                        onChange={(e) =>
                                          handleToggleLiveStageEffect(eff.id, {
                                            [param.key]: Number(e.target.value),
                                          })
                                        }
                                        style={{ flex: 1, accentColor: '#21C9B7' }}
                                      />
                                    </div>
                                  );
                                }
                                if (param.type === 'select' && param.options) {
                                  return (
                                    <div
                                      key={param.key}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 6,
                                        flexWrap: 'wrap',
                                      }}
                                    >
                                      <span style={{ fontSize: 10.5, color: '#D4D4D8' }}>
                                        {param.label}:
                                      </span>
                                      {param.options.map((opt) => (
                                        <button
                                          key={opt.value}
                                          type="button"
                                          onClick={() =>
                                            handleToggleLiveStageEffect(eff.id, {
                                              [param.key]: opt.value,
                                            })
                                          }
                                          style={{
                                            padding: '3px 8px',
                                            borderRadius: 6,
                                            border:
                                              String(val) === opt.value
                                                ? '1px solid #21C9B7'
                                                : '1px solid #34394C',
                                            background:
                                              String(val) === opt.value
                                                ? 'rgba(33,201,183,0.22)'
                                                : '#1C2030',
                                            color: '#FAFAFA',
                                            fontSize: 10,
                                            fontWeight: 700,
                                            cursor: 'pointer',
                                          }}
                                        >
                                          {opt.label}
                                        </button>
                                      ))}
                                    </div>
                                  );
                                }
                                if (param.type === 'color') {
                                  return (
                                    <div
                                      key={param.key}
                                      style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                                    >
                                      <span style={{ fontSize: 10.5, color: '#D4D4D8' }}>
                                        {param.label}:
                                      </span>
                                      {OVERLAY_COLOR_SWATCHES.map((sw) => (
                                        <button
                                          key={sw}
                                          type="button"
                                          onClick={() =>
                                            handleToggleLiveStageEffect(eff.id, {
                                              [param.key]: sw,
                                            })
                                          }
                                          style={{
                                            width: 18,
                                            height: 18,
                                            borderRadius: 9,
                                            background: sw,
                                            border:
                                              String(val).toUpperCase() === sw
                                                ? '2px solid #FFFFFF'
                                                : '1px solid #34394C',
                                            cursor: 'pointer',
                                          }}
                                        />
                                      ))}
                                    </div>
                                  );
                                }
                                return null;
                              })}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Interactive Stickers Tab */}
                    {liveFxCategory === 'stickers' && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(4, 1fr)',
                          gap: 6,
                        }}
                      >
                        {STICKER_CATALOG.map((stk) => {
                          const isPlaced = activeClipEffectsConfig.stickers?.some(
                            (s) => s.emoji === stk.emoji && s.label === stk.label
                          );
                          return (
                            <button
                              key={stk.id}
                              type="button"
                              onClick={() => {
                                handleToggleLiveStageSticker(stk);
                                notify(
                                  isPlaced
                                    ? `Removed ${stk.emoji} sticker`
                                    : `Placed ${stk.emoji} ${stk.label || ''} sticker on video!`
                                );
                              }}
                              style={{
                                padding: '7px 6px',
                                borderRadius: 10,
                                border: isPlaced
                                  ? '1.5px solid #21C9B7'
                                  : '1px solid rgba(255,255,255,0.12)',
                                background: isPlaced ? 'rgba(33,201,183,0.22)' : '#161A28',
                                color: '#FAFAFA',
                                fontSize: 12,
                                fontWeight: 800,
                                cursor: 'pointer',
                                textAlign: 'center',
                              }}
                            >
                              {stk.emoji} {stk.label ? stk.label : ''}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Timed Headline Text Overlay Tab */}
                    {liveFxCategory === 'text' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <input
                          value={activeClipTextOverlay?.text || ''}
                          onChange={(e) =>
                            handleUpdateLiveStageTextOverlay({ text: e.target.value })
                          }
                          placeholder="Type live headline banner on video (e.g. WAIT FOR THE DROP 🔥)..."
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: 9,
                            border: '1px solid #34394C',
                            background: '#141826',
                            color: '#FAFAFA',
                            fontSize: 11.5,
                            boxSizing: 'border-box',
                          }}
                        />
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 6,
                          }}
                        >
                          <div style={{ display: 'flex', gap: 4 }}>
                            {(['pill', 'neon', 'outline'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleUpdateLiveStageTextOverlay({ style: st })}
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: 6,
                                  border:
                                    (activeClipTextOverlay?.style || 'neon') === st
                                      ? '1px solid #21C9B7'
                                      : '1px solid #34394C',
                                  background: '#1C2030',
                                  color: '#FAFAFA',
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                {st.toUpperCase()}
                              </button>
                            ))}
                          </div>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {(['top', 'center', 'bottom'] as const).map((pos) => (
                              <button
                                key={pos}
                                type="button"
                                onClick={() =>
                                  handleUpdateLiveStageTextOverlay({ position: pos })
                                }
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: 6,
                                  border:
                                    (activeClipTextOverlay?.position || 'top') === pos
                                      ? '1px solid #7466F5'
                                      : '1px solid #34394C',
                                  background: '#1C2030',
                                  color: '#FAFAFA',
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                {pos.toUpperCase()}
                              </button>
                            ))}
                          </div>
                          <div style={{ display: 'flex', gap: 5 }}>
                            {OVERLAY_COLOR_SWATCHES.map((sw) => (
                              <button
                                key={sw}
                                type="button"
                                onClick={() => handleUpdateLiveStageTextOverlay({ color: sw })}
                                style={{
                                  width: 18,
                                  height: 18,
                                  borderRadius: 9,
                                  background: sw,
                                  border:
                                    (activeClipTextOverlay?.color || '#21C9B7') === sw
                                      ? '2px solid #FFF'
                                      : '1px solid #34394C',
                                  cursor: 'pointer',
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Stage Enhancers Tab (VL4K, VLAURA, VLDUB, VLEQ, Speed Ramps) */}
                    {liveFxCategory === 'stage' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => setVl4kEnabled((v) => !v)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              border: vl4kEnabled ? '1px solid #21C9B7' : '1px solid #34394C',
                              background: vl4kEnabled ? 'rgba(33,201,183,0.2)' : '#161A28',
                              color: '#FAFAFA',
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            ✨ VL4K HDR Upscaler ({vl4kEnabled ? 'ON' : 'OFF'})
                          </button>
                          <button
                            type="button"
                            onClick={() => setVlauraEnabled((v) => !v)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              border: vlauraEnabled ? '1px solid #7466F5' : '1px solid #34394C',
                              background: vlauraEnabled ? 'rgba(116,102,245,0.22)' : '#161A28',
                              color: '#FAFAFA',
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            🌈 VLAURA Stage Halo ({vlauraEnabled ? 'ON' : 'OFF'})
                          </button>
                          {(['studio', 'bass', 'vocal'] as const).map((eq) => (
                            <button
                              key={eq}
                              type="button"
                              onClick={() => handleSelectVleqPreset(eq)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: 8,
                                border:
                                  vleqPreset === eq ? '1px solid #21C9B7' : '1px solid #34394C',
                                background:
                                  vleqPreset === eq ? 'rgba(33,201,183,0.2)' : '#161A28',
                                color: '#FAFAFA',
                                fontSize: 11,
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              🎧 VLEQ {eq.toUpperCase()}
                            </button>
                          ))}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 10.5, color: '#A8AEC2', fontWeight: 700 }}>
                            ⏩ Speed Ramp:
                          </span>
                          {[0.5, 0.75, 1, 1.25, 1.5, 2].map((spd) => (
                            <button
                              key={spd}
                              type="button"
                              onClick={() => setViewerSpeed(spd)}
                              style={{
                                padding: '4px 8px',
                                borderRadius: 6,
                                border:
                                  viewerSpeed === spd
                                    ? '1px solid #21C9B7'
                                    : '1px solid #34394C',
                                background:
                                  viewerSpeed === spd ? 'rgba(33,201,183,0.2)' : '#161A28',
                                color: '#FAFAFA',
                                fontSize: 10.5,
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {spd}x
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Phase 3: Interactive Takeaway Card & VLPOLL Drawer Overlay */}
                {showTakeawaysDrawer && current && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      left: 16,
                      right: useTvStage ? 16 : 72,
                      bottom: useTvStage ? 156 : 132,
                      zIndex: 27,
                      padding: 14,
                      borderRadius: 16,
                      background: 'rgba(9, 9, 11, 0.94)',
                      border: '1px solid rgba(33, 201, 183, 0.5)',
                      boxShadow: '0 16px 40px rgba(0,0,0,0.75)',
                      backdropFilter: 'blur(12px)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#21C9B7' }}>
                        📌 {current.takeawayCard?.title || 'Key Takeaways & VLPOLL'}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowTakeawaysDrawer(false)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#A8AEC2',
                          fontSize: 13,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ✕
                      </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {(
                        current.takeawayCard?.bullets || [
                          'Core visual storytelling hook & camera framing',
                          'Step-by-step execution & audio clarity',
                          'Community discussion & key takeaway',
                        ]
                      ).map((item: string, idx: number) => {
                        const chkKey = `${current.id}-${idx}`;
                        const done = Boolean(checkedTakeaways[chkKey]);
                        return (
                          <button
                            key={chkKey}
                            type="button"
                            onClick={() =>
                              setCheckedTakeaways((prev) => ({ ...prev, [chkKey]: !done }))
                            }
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: 8,
                              textAlign: 'left',
                              padding: '6px 8px',
                              borderRadius: 10,
                              border: '1px solid #34394C',
                              background: done ? 'rgba(116, 102, 245,0.12)' : '#1C2030',
                              color: done ? '#7466F5' : '#F4F4F5',
                              fontSize: 12,
                              lineHeight: 1.35,
                              cursor: 'pointer',
                            }}
                          >
                            <span style={{ fontWeight: 900, flexShrink: 0 }}>
                              {done ? '☑' : '☐'}
                            </span>
                            <span style={{ textDecoration: done ? 'line-through' : 'none' }}>
                              {item}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* VLPOLL: Live Interactive Viewer Poll & Flash Question inside Takeaways Drawer */}
                    {(() => {
                      const pollOptions =
                        (current.takeawayCard?.bullets || []).length >= 2
                          ? (current.takeawayCard?.bullets || []).slice(0, 3)
                          : ['Lighting & Framing', 'Audio Clarity', 'Story Pacing'];
                      const votedIdx = vlpollVotes[current.id];
                      const baseWeights = [52, 31, 17];
                      return (
                        <div
                          style={{
                            marginTop: 10,
                            padding: '9px 10px',
                            borderRadius: 12,
                            background: 'rgba(116, 102, 245, 0.1)',
                            border: '1px solid rgba(116, 102, 245, 0.35)',
                          }}
                        >
                          <div
                            style={{
                              fontSize: 11,
                              fontWeight: 900,
                              color: '#C4B5FD',
                              marginBottom: 6,
                              display: 'flex',
                              justifyContent: 'space-between',
                            }}
                          >
                            <span>📊 VLPOLL · Which takeaway helped you most?</span>
                            <span style={{ color: '#A8AEC2', fontWeight: 700 }}>
                              {votedIdx !== undefined ? 'Voted ✓' : 'Tap to vote'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                            {pollOptions.map((opt: string, pIdx: number) => {
                              const isPicked = votedIdx === pIdx;
                              const pct =
                                votedIdx === undefined
                                  ? baseWeights[pIdx] || 20
                                  : isPicked
                                  ? Math.min(84, (baseWeights[pIdx] || 25) + 12)
                                  : Math.max(8, (baseWeights[pIdx] || 20) - 6);
                              return (
                                <button
                                  key={pIdx}
                                  type="button"
                                  onClick={() => {
                                    setVlpollVotes((prev) => ({ ...prev, [current.id]: pIdx }));
                                    notify(`📊 VLPOLL · Vote recorded for Step ${pIdx + 1}!`);
                                  }}
                                  style={{
                                    position: 'relative',
                                    overflow: 'hidden',
                                    padding: '6px 9px',
                                    borderRadius: 8,
                                    border: isPicked
                                      ? '1px solid #21C9B7'
                                      : '1px solid rgba(255,255,255,0.12)',
                                    background: '#141824',
                                    color: '#FAFAFA',
                                    fontSize: 11,
                                    fontWeight: isPicked ? 800 : 600,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    textAlign: 'left',
                                  }}
                                >
                                  {votedIdx !== undefined && (
                                    <span
                                      style={{
                                        position: 'absolute',
                                        left: 0,
                                        top: 0,
                                        bottom: 0,
                                        width: `${pct}%`,
                                        background: isPicked
                                          ? 'rgba(33, 201, 183, 0.22)'
                                          : 'rgba(116, 102, 245, 0.16)',
                                        pointerEvents: 'none',
                                      }}
                                    />
                                  )}
                                  <span style={{ position: 'relative', zIndex: 1 }}>
                                    {isPicked ? '✓ ' : ''}
                                    {opt.slice(0, 44)}
                                  </span>
                                  {votedIdx !== undefined && (
                                    <span
                                      style={{
                                        position: 'relative',
                                        zIndex: 1,
                                        color: isPicked ? '#5EEAD4' : '#C4B5FD',
                                        fontWeight: 900,
                                        marginLeft: 8,
                                      }}
                                    >
                                      {pct}%
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* VLSMART: Ask Noctis AI 3-Question Deep-Dive inside Takeaways Drawer */}
                    {(() => {
                      const smartQas = [
                        {
                          q: `1. What is @${current.creatorUsername}'s core technique here?`,
                          a:
                            current.takeawayCard?.bullets?.[0] ||
                            `Focuses on "${(current.caption || 'visual storytelling').slice(0, 58)}" with clear 3-step pacing and high viewer retention.`,
                        },
                        {
                          q: '2. How can I apply this in my own VibeLoop or ConnectLn broadcast?',
                          a:
                            current.takeawayCard?.bullets?.[1] ||
                            'Open Create or Live TV Studio, frame your key subject in the center, and attach a Takeaway checklist.',
                        },
                        {
                          q: '3. What makes this clip rank high in VLR Resonance?',
                          a: `Strong completion rate (${Math.round((current.completionRate || 0.89) * 100)}%) + verified VLCERT provenance (VLR Score ${current.vlrScore ?? 88}/100).`,
                        },
                      ];
                      return (
                        <div
                          data-vlsmart-box="true"
                          style={{
                            marginTop: 8,
                            padding: '8px 10px',
                            borderRadius: 12,
                            background: 'rgba(33, 201, 183, 0.08)',
                            border: '1px solid rgba(33, 201, 183, 0.35)',
                          }}
                        >
                          <div style={{ fontSize: 11, fontWeight: 900, color: '#5EEAD4', marginBottom: 5 }}>
                            🧠 VLSMART · Ask Noctis AI Deep-Dive Q&amp;A
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {smartQas.map((qa, qIdx) => {
                              const open = vlsmartOpenIdx === qIdx;
                              return (
                                <div key={qIdx}>
                                  <button
                                    type="button"
                                    onClick={() => setVlsmartOpenIdx(open ? null : qIdx)}
                                    style={{
                                      width: '100%',
                                      textAlign: 'left',
                                      padding: '5px 8px',
                                      borderRadius: 7,
                                      border: '1px solid rgba(255,255,255,0.1)',
                                      background: open ? 'rgba(33, 201, 183, 0.18)' : '#141824',
                                      color: '#FAFAFA',
                                      fontSize: 11,
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                    }}
                                  >
                                    <span>{qa.q}</span>
                                    <span style={{ color: '#5EEAD4' }}>{open ? '▲' : '▼'}</span>
                                  </button>
                                  {open && (
                                    <div
                                      style={{
                                        padding: '6px 8px',
                                        fontSize: 11,
                                        color: '#CCFBF1',
                                        lineHeight: 1.4,
                                        background: 'rgba(9, 13, 22, 0.85)',
                                        borderRadius: '0 0 7px 7px',
                                      }}
                                    >
                                      {qa.a}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => {
                          const bullets = current.takeawayCard?.bullets || [
                            'Core visual storytelling hook & camera framing',
                            'Step-by-step execution & audio clarity',
                            'Community discussion & key takeaway',
                          ];
                          const textNotes =
                            `${current.takeawayCard?.title || current.caption} (@${current.creatorUsername} on VibeLoop)\n` +
                            bullets.map((b: string, i: number) => `${i + 1}. ${b}`).join('\n');
                          navigator.clipboard?.writeText(textNotes).catch(() => {});
                          notify('Copied Takeaway Notes to clipboard!');
                        }}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 8,
                          border: '1px solid #34394C',
                          background: '#282D40',
                          color: '#FAFAFA',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        📋 Copy Notes
                      </button>
                      {current.takeawayCard?.ctaUrl && (
                        <a
                          href={current.takeawayCard.ctaUrl}
                          target={current.takeawayCard.ctaUrl.startsWith('http') ? '_blank' : undefined}
                          rel="noopener noreferrer"
                          style={{
                            padding: '6px 10px',
                            borderRadius: 8,
                            background: '#21C9B7',
                            color: '#10131D',
                            fontSize: 11,
                            fontWeight: 800,
                            textDecoration: 'none',
                          }}
                        >
                          {current.takeawayCard.ctaLabel || 'Open Resource →'}
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Bottom Caption + Click-to-Seek Broadcast Scrubber Bar */}
                <div
                  className={`vl-feed-caption-overlay${useTvStage ? ' vl-feed-caption-tv' : ''}`}
                  data-vl-is-product-clip={activeStageLinkedProduct ? 'true' : undefined}
                  style={{
                    position: useTvStage ? 'relative' : 'absolute',
                    left: useTvStage ? undefined : 0,
                    right: useTvStage ? undefined : 0,
                    bottom: useTvStage ? undefined : 0,
                    marginTop: useTvStage ? 6 : undefined,
                    zIndex: 20,
                    display: !useTvStage && tvAdBreakActive ? 'none' : undefined,
                    padding: useTvStage ? '12px 20px 22px' : '28px 76px 22px 16px',
                    background: useTvStage
                      ? 'rgba(9,9,11,0.96)'
                      : 'linear-gradient(to top, rgba(0,0,0,0.94), rgba(0,0,0,0.5), transparent)',
                  }}
                >
                  {/* Phase 3 Pills: Duet Parent Attribution, Video Reply & Interactive Takeaway Trigger */}
                  {(current.duetParent || current.replyToComment || current.takeawayCard) && (
                    <div className="vl-feed-phase3-pills" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                      {current.duetParent && (
                        <button
                          type="button"
                          onClick={() => {
                            const pIdx = videos.findIndex((x) => x.id === current.duetParent.id);
                            if (pIdx >= 0) {
                              setActiveIndex(pIdx);
                            } else {
                              window.location.href = `/?v=${encodeURIComponent(current.duetParent.id)}`;
                            }
                          }}
                          style={{
                            padding: '3px 9px',
                            borderRadius: 999,
                            border: '1px solid rgba(116, 102, 245,0.45)',
                            background: 'rgba(9,9,11,0.82)',
                            color: '#9D95FF',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          🎭 Duet with @{current.duetParent.creatorUsername} → Original
                        </button>
                      )}
                      {current.replyToComment && (
                        <Link
                          href={`/u/${encodeURIComponent(current.replyToComment.authorUsername)}`}
                          style={{
                            padding: '3px 9px',
                            borderRadius: 999,
                            border: '1px solid rgba(33, 201, 183,0.45)',
                            background: 'rgba(9,9,11,0.82)',
                            color: '#21C9B7',
                            fontSize: 11,
                            fontWeight: 800,
                            textDecoration: 'none',
                            maxWidth: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={`Video reply to @${current.replyToComment.authorUsername}: "${current.replyToComment.excerpt}"`}
                        >
                          📹 Reply to @{current.replyToComment.authorUsername}: &ldquo;{current.replyToComment.excerpt.slice(0, 36)}&rdquo;
                        </Link>
                      )}
                      {current.takeawayCard && (
                        <button
                          type="button"
                          onClick={() => setShowTakeawaysDrawer((v) => !v)}
                          style={{
                            padding: '3px 9px',
                            borderRadius: 999,
                            border: '1px solid rgba(33, 201, 183,0.5)',
                            background: showTakeawaysDrawer
                              ? 'rgba(33, 201, 183,0.24)'
                              : 'rgba(9,9,11,0.82)',
                            color: '#21C9B7',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          📌 Takeaways ({current.takeawayCard.bullets?.length || 0})
                        </button>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Link
                      href={`/u/${encodeURIComponent(current.creatorUsername)}`}
                      style={{ fontWeight: 800, fontSize: 16, color: '#FAFAFA', textDecoration: 'none' }}
                    >
                      @{current.creatorUsername}
                    </Link>
                    {session.user?.id !== current.creatorId && (
                      <button
                        type="button"
                        onClick={() =>
                          mutateFeed({ action: 'toggle_follow', creatorId: current.creatorId })
                        }
                        style={{
                          padding: '3px 10px',
                          borderRadius: 999,
                          border: current.isFollowed
                            ? '1px solid #34394C'
                            : '1px solid rgba(255,255,255,0.85)',
                          background: current.isFollowed
                            ? 'rgba(28, 32, 48, 0.85)'
                            : '#FAFAFA',
                          color: current.isFollowed ? '#A8AEC2' : '#10131D',
                          fontSize: 11,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {current.isFollowed ? 'Following' : 'Follow'}
                      </button>
                    )}
                    {useTvStage && current.videoUrl && (
                      <span
                        style={{
                          fontSize: 11,
                          padding: '1px 7px',
                          borderRadius: 6,
                          background: 'rgba(33, 201, 183,0.18)',
                          color: '#21C9B7',
                          fontWeight: 700,
                        }}
                      >
                        📺 Widescreen HD
                      </span>
                    )}
                  </div>
                  <p className="vl-feed-caption-text" style={{ fontSize: 13, color: '#F4F4F5', margin: '4px 0 6px', lineHeight: 1.4 }}>
                    {renderRichCaption(current.caption)}
                  </p>
                  <div style={{ fontSize: 12, color: '#A8AEC2', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        const trackId = current.soundTrack?.id || 'original';
                        const trackTitle = current.soundTrack?.title || 'Original Audio';
                        if (trackId !== 'original') {
                          auditionSoundTrack(trackId);
                        }
                        setVlsSonicModalTrack({
                          id: trackId,
                          title: trackTitle,
                          bpm: current.soundTrack?.bpm,
                        });
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: '#9D95FF',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                      title="VLS · Open VibeLoop Sonic Hub for this audio track"
                    >
                      ♫ VLS · {current.soundTrack?.title || 'Original Audio'}
                      {current.soundTrack?.bpm ? ` (${current.soundTrack.bpm} BPM)` : ''}
                    </button>
                    <span>
                      • {formatBroadcastClock(current.duration || 15)} • {current.viewsCount} views
                    </span>
                  </div>

                  {/* Click-to-Seek Timeline Scrubber Bar + VLCHAP Smart Chapter Markers */}
                  <div
                    data-vlchap-bar="true"
                    onClick={(e) => {
                      const el = feedVideoRef.current;
                      if (!el) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const clickRatio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                      const tStart = current.trimStart || 0;
                      const tEnd = current.trimEnd || el.duration || current.duration || 15;
                      el.currentTime = tStart + clickRatio * Math.max(0.5, tEnd - tStart);
                    }}
                    title="VLCHAP · Click anywhere or tap a chapter dot on the timeline to jump to key moments"
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: 8,
                      background: 'rgba(255,255,255,0.18)',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${progressPct}%`,
                        background: 'linear-gradient(90deg, #7466F5, #21C9B7)',
                        transition: 'width 0.1s linear',
                      }}
                    />
                    {[
                      { pct: 0, label: '1. Intro' },
                      {
                        pct: 30,
                        label:
                          current.takeawayCard?.bullets?.[0]?.slice(0, 28) || '2. Key Point',
                      },
                      {
                        pct: 62,
                        label:
                          current.takeawayCard?.bullets?.[1]?.slice(0, 28) || '3. Core Highlight',
                      },
                      {
                        pct: 86,
                        label:
                          current.takeawayCard?.bullets?.[2]?.slice(0, 28) || '4. Final Takeaway',
                      },
                    ].map((chap) => (
                      <span
                        key={chap.pct}
                        title={`VLCHAP · ${chap.label} (${chap.pct}%)`}
                        style={{
                          position: 'absolute',
                          left: `calc(${chap.pct}% - 4px)`,
                          top: -1,
                          width: 9,
                          height: 9,
                          borderRadius: 999,
                          background: progressPct >= chap.pct ? '#5EEAD4' : '#FAFAFA',
                          border: '1.5px solid #090B12',
                          boxShadow: '0 0 6px rgba(33, 201, 183, 0.8)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div style={{ padding: 36, textAlign: 'center', marginTop: 220 }}>
                <p style={{ fontWeight: 700 }}>No videos matched this filter yet.</p>
                {search ? (
                  <button onClick={() => setSearch('')} style={{ ...primaryBtnStyle, marginTop: 12 }}>
                    Clear Search Filter
                  </button>
                ) : (
                  <button onClick={openStudioModal} style={{ ...primaryBtnStyle, marginTop: 12 }}>
                    + Upload First Video
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Integrated Bottom Player Control Bar (Play/Pause, Timecode, Auto-Scroll Switch, 1.0x Speed, CC, VLPIP, Mute) */}
          {current && (
            <VibeLoopBottomPlayerBar
              isPlaying={isPlaying}
              onTogglePlay={togglePlayPause}
              elapsedSec={clipElapsedSec}
              durationSec={Number(current.duration || 15)}
              autoScroll={autoAdvanceNext}
              onToggleAutoScroll={() => {
                const next = !autoAdvanceNext;
                setAutoAdvanceNext(next);
                notify(
                  next
                    ? '🔄 Auto-Scroll ON — next clip plays automatically when current broadcast ends'
                    : '🔄 Auto-Scroll OFF'
                );
              }}
              viewerSpeed={viewerSpeed}
              onCycleSpeed={() => {
                const speeds = [0.75, 1.0, 1.25, 1.5, 2.0];
                const idx = speeds.findIndex((s) => Math.abs(s - viewerSpeed) < 0.05);
                const nextSpeed = speeds[(idx + 1) % speeds.length];
                setViewerSpeed(nextSpeed);
                notify(`⏩ Playback speed: ${nextSpeed}x`);
              }}
              ccEnabled={ccEnabled}
              onToggleCc={() => setCcEnabled((c) => !c)}
              isMuted={isMuted}
              onToggleMute={() => setIsMuted((m) => !m)}
              onTriggerPip={async () => {
                const vid = feedVideoRef.current;
                if (vid && typeof (vid as any).requestPictureInPicture === 'function') {
                  try {
                    if (document.pictureInPictureElement) {
                      await document.exitPictureInPicture();
                    } else {
                      await (vid as any).requestPictureInPicture();
                      notify('📺 VLPIP · Floating Mini-Player active!');
                    }
                    return;
                  } catch {}
                }
                notify('📺 VLPIP · Floating Mini-Player toggled');
              }}
              useTvStage={useTvStage}
            />
          )}
        </div>
        )}

        {/* Dedicated Full-Height Right Advert Rail beside For You Player (YouTube & Native MP4 · Zero Video Overlap · 100% YouTube-ToS Compliant) */}
        {vlView === 'for_you' &&
          !vlzenActive &&
          current &&
          smartAdCfg.subscriptionPlan !== 'premium' &&
          pipCommercialPool.length > 0 &&
          (() => {
            const sideAds = pickBalancedContextualAdTrio({
              pool: pipCommercialPool,
              contextText: `${current?.caption || ''} ${(current?.hashtags || []).join(' ')}`,
              stepOffset: activeIndex * 3 + pipRotationStep,
              excludeIds: [String(current?.id || '')],
            });
            if (sideAds.length === 0) return null;
            return (
              <VibeLoopSideAdRail
                ads={sideAds}
                isPlaying={true}
                width={340}
                minHeight={useTvStage ? 840 : 700}
                stickyTop={76}
                dataAttrName="data-vl-yt-side-ad-rail"
                onNextBatch={() => setPipRotationStep((s) => s + 3)}
                onSelectAd={(adItem) => {
                  const lp = adItem.linkedProduct;
                  if (!lp?.title) return;
                  const prodObj: any = {
                    ...lp,
                    id: String(lp.id || adItem.id),
                    title: String(lp.title),
                    priceUsd: Number(lp.priceUsd ?? 29.99),
                    imageUrl: String(lp.imageUrl || adItem.coverUrl || ''),
                    ctaText: String(lp.ctaText || 'Quick Buy'),
                    brand: String(lp.brand || 'VibeLoop · Sphera Bazaar'),
                    sku: String(lp.sku || lp.id || 'BZR-LIVE'),
                    fromBusinessLinker: true,
                  };
                  recordSmartAdEvent('click', { cfg: smartAdCfg });
                  openProductInMarket(prodObj);
                }}
              />
            );
          })()}

      </div>

      {/* ================================================================= */}
      {/* CREATOR VIDEO UPLOAD & CAMERA STUDIO MODAL                        */}
      {/* ================================================================= */}
      {showStudio && (
        <CreateFlowModal
          open={showStudio}
          initialDraftId={studioDraftId}
          replyToComment={studioReplyComment}
          onClose={closeStudioModal}
          onPublished={async (bMode) => {
            await loadAll(false);
            setActiveIndex(0);
            notify(
              bMode === 'tv_broadcast'
                ? '📺 TV Broadcast published live in Widescreen 16:9!'
                : 'Video published live to the feed!'
            );
          }}
          onAuditionTrack={auditionSoundTrack}
          notify={notify}
        />
      )}

      {/* ================================================================= */}
      {/* STEP 4A: ⚙ DISPLAY & PLAYBACK SETTINGS SHEET (VIEWER PLAYER ONLY) */}
      {/* ================================================================= */}
      {showPlaybackSheet && current && (
        <div
          style={modalBackdropStyle}
          onClick={() => setShowPlaybackSheet(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Display and playback settings"
        >
          <div
            style={{ ...modalBoxStyle, width: 450 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                  ⚙ Display & Playback Settings
                </h2>
                <div style={{ fontSize: 12, color: '#A8AEC2', marginTop: 2 }}>
                  Customize stage framing, captions, playback speed & auto-advance
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPlaybackSheet(false)}
                style={{
                  background: '#282D40',
                  border: '1px solid #34394C',
                  color: '#FAFAFA',
                  borderRadius: 999,
                  width: 34,
                  height: 34,
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
              >
                ✕
              </button>
            </div>

            {/* 1. Stage Format & Video Framing */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#A8AEC2', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                Stage & Framing
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() =>
                    setStageFormat((prev) =>
                      useTvStage ? 'phone_9_16' : prev === 'phone_9_16' ? 'tv_16_9' : 'tv_16_9'
                    )
                  }
                  style={{
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: useTvStage ? '1px solid #21C9B7' : '1px solid #34394C',
                    background: useTvStage ? 'rgba(33,201,183,0.16)' : '#282D40',
                    color: useTvStage ? '#21C9B7' : '#FAFAFA',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {useTvStage ? '📺 Widescreen TV 16:9' : '📱 Vertical 9:16 Stage'}
                </button>
                <button
                  type="button"
                  onClick={() => setVideoFit((f) => (f === 'cover' ? 'contain' : 'cover'))}
                  style={{
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid #34394C',
                    background: videoFit === 'contain' ? 'rgba(116,102,245,0.14)' : '#282D40',
                    color: '#FAFAFA',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {videoFit === 'contain' ? '⊡ Fit Full Frame' : '⛶ Fill Stage'}
                </button>
                <button
                  type="button"
                  onClick={() => setVlauraEnabled((v) => !v)}
                  style={{
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: vlauraEnabled ? '1px solid #7466F5' : '1px solid #34394C',
                    background: vlauraEnabled ? 'rgba(116,102,245,0.18)' : '#282D40',
                    color: vlauraEnabled ? '#C4B5FD' : '#FAFAFA',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {vlauraEnabled ? '🌈 VLAURA · Cinema Aura: ON' : '🌈 VLAURA · Cinema Aura: OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setVl4kEnabled((v) => !v)}
                  style={{
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: vl4kEnabled ? '1px solid #21C9B7' : '1px solid #34394C',
                    background: vl4kEnabled ? 'rgba(33,201,183,0.16)' : '#282D40',
                    color: vl4kEnabled ? '#5EEAD4' : '#FAFAFA',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {vl4kEnabled ? '✨ VL4K · Crystal Enhancer: ON' : '✨ VL4K · Crystal Enhancer: OFF'}
                </button>
              </div>
            </div>

            {/* 2. Subtitles, Captions & VLDUB Instant Multi-Language Translator */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#A8AEC2', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                Subtitles, Captions &amp; VLDUB Translator
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setCcEnabled((c) => !c)}
                  style={{
                    minHeight: 42,
                    padding: '9px 12px',
                    borderRadius: 12,
                    border: ccEnabled ? '1px solid #7466F5' : '1px solid #34394C',
                    background: ccEnabled ? 'rgba(116,102,245,0.18)' : '#282D40',
                    color: ccEnabled ? '#C4B5FD' : '#FAFAFA',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  {ccEnabled ? '💬 Subtitles (CC): On' : '💬 Subtitles (CC): Off'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !vldubVoiceSpeak;
                    setVldubVoiceSpeak(next);
                    if (next && vldubLang === 'original') {
                      setVldubLang('es');
                      setCcEnabled(true);
                    }
                    notify(
                      next
                        ? '🗣️ VLDUB · Live AI Voice Dubbing ON'
                        : '🗣️ VLDUB · Live AI Voice Dubbing OFF'
                    );
                  }}
                  style={{
                    minHeight: 42,
                    padding: '9px 12px',
                    borderRadius: 12,
                    border: vldubVoiceSpeak ? '1px solid #21C9B7' : '1px solid #34394C',
                    background: vldubVoiceSpeak ? 'rgba(33,201,183,0.16)' : '#282D40',
                    color: vldubVoiceSpeak ? '#5EEAD4' : '#FAFAFA',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  {vldubVoiceSpeak ? '🗣️ VLDUB Voice: ON' : '🗣️ VLDUB Voice: OFF'}
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                {(
                  [
                    { id: 'original', label: '🌐 Orig' },
                    { id: 'es', label: '🇪🇸 ES' },
                    { id: 'fr', label: '🇫🇷 FR' },
                    { id: 'tw', label: '🇬🇭 TWI' },
                    { id: 'sw', label: '🇰🇪 SW' },
                    { id: 'ar', label: '🇸🇦 AR' },
                    { id: 'zh', label: '🇨🇳 ZH' },
                  ] as const
                ).map((lng) => (
                  <button
                    key={lng.id}
                    type="button"
                    onClick={() => {
                      setVldubLang(lng.id);
                      if (lng.id !== 'original') setCcEnabled(true);
                      notify(
                        lng.id === 'original'
                          ? '🌐 VLDUB · Showing original language captions'
                          : `🌐 VLDUB · Instant translation active (${lng.label})`
                      );
                    }}
                    style={{
                      minHeight: 36,
                      padding: '6px 6px',
                      borderRadius: 10,
                      border: vldubLang === lng.id ? '1px solid #21C9B7' : '1px solid #34394C',
                      background: vldubLang === lng.id ? 'rgba(33,201,183,0.18)' : '#282D40',
                      color: vldubLang === lng.id ? '#5EEAD4' : '#FAFAFA',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {lng.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2B. VLEQ · 3D Spatial Audio & Equalizer */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#A8AEC2', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                VLEQ · 3D Spatial Audio &amp; Equalizer
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {(
                  [
                    { id: 'studio', label: '🎧 Studio Clear' },
                    { id: 'bass', label: '🔊 Deep Bass' },
                    { id: 'vocal', label: '🎙️ Vocal Isolate' },
                  ] as const
                ).map((eq) => (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => handleSelectVleqPreset(eq.id)}
                    style={{
                      minHeight: 40,
                      padding: '8px 8px',
                      borderRadius: 11,
                      border: vleqPreset === eq.id ? '1px solid #7466F5' : '1px solid #34394C',
                      background: vleqPreset === eq.id ? 'rgba(116,102,245,0.2)' : '#282D40',
                      color: vleqPreset === eq.id ? '#C4B5FD' : '#FAFAFA',
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {eq.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Playback Speed */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#A8AEC2', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                Playback Speed
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setViewerSpeed(spd)}
                    style={{
                      minHeight: 40,
                      padding: '8px 4px',
                      borderRadius: 10,
                      border: viewerSpeed === spd ? '1px solid #7466F5' : '1px solid #34394C',
                      background: viewerSpeed === spd ? '#7466F5' : '#282D40',
                      color: viewerSpeed === spd ? '#FFFFFF' : '#FAFAFA',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            {/* 4. When Clip Ends */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#A8AEC2', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                When Video Finishes
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setAutoAdvanceNext(false)}
                  style={{
                    minHeight: 42,
                    padding: '9px 12px',
                    borderRadius: 12,
                    border: !autoAdvanceNext ? '1px solid #7466F5' : '1px solid #34394C',
                    background: !autoAdvanceNext ? 'rgba(116,102,245,0.18)' : '#282D40',
                    color: !autoAdvanceNext ? '#C4B5FD' : '#FAFAFA',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  🔁 Loop Current Video
                </button>
                <button
                  type="button"
                  onClick={() => setAutoAdvanceNext(true)}
                  style={{
                    minHeight: 42,
                    padding: '9px 12px',
                    borderRadius: 12,
                    border: autoAdvanceNext ? '1px solid #21C9B7' : '1px solid #34394C',
                    background: autoAdvanceNext ? 'rgba(33,201,183,0.16)' : '#282D40',
                    color: autoAdvanceNext ? '#21C9B7' : '#FAFAFA',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ⏭ Auto-Play Next Clip
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* STEP 4B: ⋯ MORE ACTIONS SHEET (CLIP, CREATOR & SAFETY ONLY)       */}
      {/* ================================================================= */}
      {showMoreSheet && current && (
        <div
          style={modalBackdropStyle}
          onClick={() => setShowMoreSheet(false)}
          role="dialog"
          aria-modal="true"
          aria-label="More options"
        >
          <div
            style={{ ...modalBoxStyle, width: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                  Clip & Creator Actions
                </h2>
                <div style={{ fontSize: 12, color: '#A8AEC2', marginTop: 2 }}>
                  @{current.creatorUsername} • {current.caption?.slice(0, 48) || 'Clip'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMoreSheet(false)}
                style={{
                  background: '#282D40',
                  border: '1px solid #34394C',
                  color: '#FAFAFA',
                  borderRadius: 999,
                  width: 34,
                  height: 34,
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
              >
                ✕
              </button>
            </div>

            {/* 1. Co-Create & Support */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#A8AEC2', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                Create & Interact
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreSheet(false);
                    setVlxCutExtendActive(false);
                    openDuetStudio();
                  }}
                  style={{
                    minHeight: 44,
                    padding: '11px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(33,201,183,0.45)',
                    background: 'rgba(33,201,183,0.14)',
                    color: '#21C9B7',
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  🎭 Duet / Reaction ({current.duetsCount || 0})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMoreSheet(false);
                    setVlxCutExtendActive(true);
                    openDuetStudio();
                    notify('✂️ VLX · Cut & Extend ready — plays 5s lead-in then records your response!');
                  }}
                  style={{
                    minHeight: 44,
                    padding: '11px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(56,189,248,0.45)',
                    background: 'rgba(56,189,248,0.14)',
                    color: '#38BDF8',
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  ✂️ VLX · Cut &amp; Extend (5s + Reply)
                </button>

                {session.user?.id === current.creatorId && (
                  <button
                    type="button"
                    onClick={async () => {
                      setShowMoreSheet(false);
                      await mutateFeed(
                        { action: 'toggle_vlpin', videoId: current.id },
                        current.vlpin
                          ? 'Unpinned from Profile Spotlight'
                          : '📌 VLPIN · Pinned to top of your Profile Spotlight!'
                      );
                    }}
                    style={{
                      minHeight: 44,
                      padding: '11px 12px',
                      borderRadius: 12,
                      border: '1px solid rgba(250,204,21,0.5)',
                      background: 'rgba(250,204,21,0.14)',
                      color: '#FACC15',
                      fontSize: 13,
                      fontWeight: 800,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {current.vlpin ? '📌 VLPIN · Unpin Spotlight' : '📌 VLPIN · Pin to Profile'}
                  </button>
                )}

                {session.user?.id === current.creatorId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreSheet(false);
                      setEnhanceTrackId(current.soundTrack?.id || 'original');
                      setEnhanceTranscript(
                        (current.captions || []).map((c: any) => c.text).join(' ') || current.caption
                      );
                      setEnhanceTakeawayTitle(current.takeawayCard?.title || '');
                      setEnhanceTakeawayBullets((current.takeawayCard?.bullets || []).join('\n'));
                      setEnhanceTakeawayCtaLabel(current.takeawayCard?.ctaLabel || '');
                      setEnhanceTakeawayCtaUrl(current.takeawayCard?.ctaUrl || '');
                      setShowEnhanceModal(true);
                    }}
                    style={{
                      minHeight: 44,
                      padding: '11px 12px',
                      borderRadius: 12,
                      border: '1px solid rgba(116,102,245,0.45)',
                      background: 'rgba(116,102,245,0.16)',
                      color: '#9D95FF',
                      fontSize: 13,
                      fontWeight: 800,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    ✨ Enhance CC & Takeaways
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreSheet(false);
                      if (!session.authenticated) {
                        notify('Sign in first to send creator tips!');
                        return;
                      }
                      setShowTipModal(true);
                    }}
                    style={{
                      minHeight: 44,
                      padding: '11px 12px',
                      borderRadius: 12,
                      border: '1px solid rgba(250,204,21,0.45)',
                      background: 'rgba(250,204,21,0.12)',
                      color: '#FACC15',
                      fontSize: 13,
                      fontWeight: 800,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    ⚡ Send Creator Tip ({current.tipsTotalCoins || 0})
                  </button>
                )}
              </div>
            </div>

            {/* 2. Creator & Clip Shortcuts */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#A8AEC2', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                Creator & Clip Link
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <Link
                  href={`/u/${encodeURIComponent(current.creatorUsername)}`}
                  onClick={() => setShowMoreSheet(false)}
                  style={{
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid #34394C',
                    background: '#282D40',
                    color: '#FAFAFA',
                    fontSize: 12,
                    fontWeight: 800,
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    boxSizing: 'border-box',
                  }}
                >
                  👤 View @{current.creatorUsername}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    const origin =
                      typeof window !== 'undefined' ? window.location.origin : 'https://noctis.social';
                    const clipLink = `${origin}/v/${encodeURIComponent(current.id)}`;
                    navigator.clipboard?.writeText(clipLink).catch(() => {});
                    setShowMoreSheet(false);
                    notify('Direct video link copied to clipboard!');
                  }}
                  style={{
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid #34394C',
                    background: '#282D40',
                    color: '#FAFAFA',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  🔗 Copy Direct Video Link
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreSheet(false);
                    handleToggleVlpip();
                  }}
                  style={{
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(56,189,248,0.45)',
                    background: 'rgba(56,189,248,0.14)',
                    color: '#7DD3FC',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  📺 VLPIP · Floating Mini-Screen
                </button>
                <button
                  type="button"
                  onClick={() => setShowVlcertProof((p) => !p)}
                  style={{
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(34,197,94,0.45)',
                    background: 'rgba(34,197,94,0.14)',
                    color: '#86EFAC',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  🛡️ VLCERT · Verified Proof
                </button>
                <button
                  type="button"
                  disabled={vlclipRecording}
                  onClick={() => {
                    setShowMoreSheet(false);
                    handleCaptureVlclipMoment();
                  }}
                  style={{
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(244,114,182,0.45)',
                    background: 'rgba(244,114,182,0.14)',
                    color: '#F472B6',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  {vlclipRecording ? '⏳ VLCLIP · Capturing...' : '🎞️ VLCLIP · 5s Highlight Clip'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowVlnotesCard((n) => !n)}
                  style={{
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(167,139,250,0.45)',
                    background: 'rgba(167,139,250,0.14)',
                    color: '#C4B5FD',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  📑 VLNOTES · AI Study Sheet
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSaveVldownOffline();
                  }}
                  style={{
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(250,204,21,0.45)',
                    background: 'rgba(250,204,21,0.12)',
                    color: '#FDE047',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                    gridColumn: '1 / -1',
                  }}
                >
                  {vldownSavedIds[current.id]
                    ? '✓ VLDOWN · Saved in Offline Pocket Vault'
                    : '📥 VLDOWN · Save Clip to Offline Pocket Vault'}
                </button>
              </div>
              {showVlnotesCard && (
                <div
                  style={{
                    marginTop: 6,
                    padding: '11px 12px',
                    borderRadius: 12,
                    background: 'rgba(46, 16, 101, 0.32)',
                    border: '1px solid rgba(167, 139, 250, 0.45)',
                    fontSize: 11.5,
                    color: '#EDE9FE',
                    lineHeight: 1.5,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 4,
                    }}
                  >
                    <span style={{ fontWeight: 900, color: '#C4B5FD' }}>
                      📑 VLNOTES · VibeLoop AI Executive Study Sheet
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const summaryDoc = [
                          `VIBELOOP VLNOTES EXECUTIVE STUDY SHEET`,
                          `Clip ID: ${current.id} | Creator: @${current.creatorUsername}`,
                          `Headline: ${current.caption}`,
                          `Duration: ${current.duration || 15}s | VLR Score: ${current.vlrScore ?? 88}/100`,
                          ``,
                          `KEY CHAPTERS & TAKEAWAYS:`,
                          ...(current.takeawayCard?.bullets || [
                            'Core framing & visual storytelling hook',
                            'Actionable step-by-step execution',
                            'Final takeaway & community discussion',
                          ]).map((b: string, i: number) => `  ${i + 1}. ${b}`),
                          ``,
                          `Direct Link: https://noctis.social/v/${current.id}`,
                        ].join('\n');
                        const blob = new Blob([summaryDoc], { type: 'text/plain;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `VLNOTES-${current.creatorUsername}-${current.id}.txt`;
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        setTimeout(() => URL.revokeObjectURL(url), 5000);
                        notify('📑 VLNOTES · Downloaded Study Sheet!');
                      }}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 6,
                        border: '1px solid #A78BFA',
                        background: '#7466F5',
                        color: '#FFFFFF',
                        fontSize: 10.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ⬇ Download Sheet
                    </button>
                  </div>
                  <div>
                    <strong>Topic:</strong> {current.takeawayCard?.title || current.caption?.slice(0, 65)}
                  </div>
                  <div style={{ marginTop: 3 }}>
                    {(current.takeawayCard?.bullets || [
                      '1. Core visual hook & setup',
                      '2. Key step-by-step technique',
                      '3. Final creator takeaway',
                    ])
                      .slice(0, 3)
                      .map((b: string, i: number) => (
                        <div key={i}>• {b}</div>
                      ))}
                  </div>
                </div>
              )}
              {showVlcertProof && (
                <div
                  style={{
                    marginTop: 6,
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'rgba(20, 83, 45, 0.25)',
                    border: '1px solid rgba(34, 197, 94, 0.45)',
                    fontSize: 11.5,
                    color: '#DCFCE7',
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ fontWeight: 900, color: '#4ADE80', marginBottom: 2 }}>
                    🛡️ VLCERT · VibeLoop Verified Authenticity Certificate
                  </div>
                  <div>
                    <strong>Certificate ID:</strong> VLCERT-{String(current.id).toUpperCase()} ·{' '}
                    <strong>Creator:</strong> @{current.creatorUsername}
                  </div>
                  <div>
                    <strong>Provenance:</strong> VibeLoop Studio Verified · Official Watermark Ready ·{' '}
                    <strong>VLR Score:</strong> {current.vlrScore ?? 88}/100
                  </div>
                </div>
              )}
            </div>

            {/* 3. Feed Curation & Safety */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#A8AEC2', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                Feed Curation & Safety
              </div>
              {session.user?.id === current.creatorId ? (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Delete your video from VibeLoop?')) {
                      setShowMoreSheet(false);
                      setActiveIndex(0);
                      mutateFeed({ action: 'delete_video', videoId: current.id }, 'Video deleted');
                    }
                  }}
                  style={{
                    padding: '11px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(251,113,133,0.45)',
                    background: 'rgba(251,113,133,0.12)',
                    color: '#FB7185',
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  🗑 Delete My Video
                </button>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    onClick={async () => {
                      setShowMoreSheet(false);
                      await mutateFeed(
                        { action: 'not_interested', videoId: current.id },
                        'Got it — hidden from your feed'
                      );
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '1px solid #34394C',
                      background: '#282D40',
                      color: '#FAFAFA',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    🙈 Not Interested
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setShowMoreSheet(false);
                      await mutateFeed(
                        { action: 'mute_creator', creatorId: current.creatorId },
                        current.isMutedCreator
                          ? `Unmuted @${current.creatorUsername}`
                          : `Muted @${current.creatorUsername}`
                      );
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '1px solid #34394C',
                      background: '#282D40',
                      color: '#FAFAFA',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {current.isMutedCreator
                      ? `🔊 Unmute @${current.creatorUsername}`
                      : `🔇 Mute @${current.creatorUsername}`}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setShowMoreSheet(false);
                      await mutateFeed(
                        { action: 'hide_creator', creatorId: current.creatorId },
                        `Hidden videos from @${current.creatorUsername}`
                      );
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '1px solid #34394C',
                      background: '#282D40',
                      color: '#FAFAFA',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    🚫 Hide Creator
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreSheet(false);
                      setShowReport(true);
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '1px solid rgba(251,113,133,0.4)',
                      background: 'rgba(251,113,133,0.1)',
                      color: '#FB7185',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    🚩 Report Clip
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* STEP 4: THREADED COMMENTS & @MENTIONS BOTTOM SHEET                */}
      {/* ================================================================= */}
      {showCommentsSheet && current && (
        <div
          style={modalBackdropStyle}
          onClick={() => setShowCommentsSheet(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Comments"
        >
          <div
            style={{ ...modalBoxStyle, width: 480, maxHeight: '82vh', display: 'flex', flexDirection: 'column' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontWeight: 800, fontSize: 16 }}>
                💬 Comments ({current?.comments?.length || 0})
              </span>
              <button
                type="button"
                onClick={() => setShowCommentsSheet(false)}
                style={{
                  background: '#282D40',
                  border: '1px solid #34394C',
                  color: '#FAFAFA',
                  borderRadius: 999,
                  width: 34,
                  height: 34,
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                flex: 1,
                minHeight: 220,
                maxHeight: 380,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                marginBottom: 12,
              }}
            >
              {commentThreads.length === 0 ? (
                <div style={{ color: '#8B91A8', fontSize: 13, textAlign: 'center', marginTop: 72 }}>
                  No comments yet — start the conversation or tag a friend with @username!
                </div>
              ) : (
                commentThreads.map((thread: any) => (
                  <div key={thread.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {renderCommentCard(thread, false, thread.id)}
                    {(thread.replies || []).map((rep: any) => renderCommentCard(rep, true, thread.id))}
                  </div>
                ))
              )}
            </div>

            {/* Quick @mention chip bar */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
              <span style={{ fontSize: 11, color: '#A8AEC2', alignSelf: 'center' }}>Tag:</span>
              {Array.from(
                new Set([
                  current.creatorUsername,
                  ...(current.comments || []).map((c: any) => c.authorUsername),
                ].filter(Boolean))
              )
                .slice(0, 5)
                .map((uname: any) => (
                  <button
                    key={uname}
                    type="button"
                    onClick={() =>
                      setCommentText((prev) =>
                        prev.includes(`@${uname}`) ? prev : `${prev ? `${prev.trim()} ` : ''}@${uname} `
                      )
                    }
                    style={{
                      padding: '3px 8px',
                      borderRadius: 999,
                      border: '1px solid #34394C',
                      background: '#282D40',
                      color: '#21C9B7',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    @{uname}
                  </button>
                ))}
            </div>

            {replyTarget && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '6px 10px',
                  marginBottom: 8,
                  borderRadius: 8,
                  background: 'rgba(116, 102, 245,0.12)',
                  border: '1px solid rgba(116, 102, 245,0.35)',
                  fontSize: 12,
                  color: '#9D95FF',
                }}
              >
                <span>Replying to @{replyTarget.username}</span>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  style={{ background: 'none', border: 'none', color: '#9D95FF', cursor: 'pointer', fontWeight: 800 }}
                >
                  ✕
                </button>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!commentText.trim()) return;
                const ok = await mutateFeed(
                  {
                    action: 'comment',
                    videoId: current.id,
                    body: commentText,
                    parentId: replyTarget?.id || null,
                  },
                  replyTarget ? 'Reply posted!' : 'Comment posted!'
                );
                if (ok) {
                  setCommentText('');
                  setReplyTarget(null);
                }
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
            >
              {!session.authenticated && (
                <input
                  value={guestCommentName}
                  onChange={(e) => setGuestCommentName(e.target.value)}
                  placeholder="Your Name (optional)"
                  style={{
                    padding: '8px 10px',
                    borderRadius: 9,
                    border: '1px solid #34394C',
                    background: '#10131D',
                    color: '#5EEAD4',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                />
              )}
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    const stamp = formatBroadcastClock(clipElapsedSec);
                    setCommentText((prev) => (prev ? `${prev} ${stamp} ` : `${stamp} `));
                  }}
                  title="Insert clickable current video timestamp into your comment"
                  style={{
                    padding: '10px 8px',
                    borderRadius: 10,
                    border: '1px solid #34394C',
                    background: '#1C2030',
                    color: '#5EEAD4',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  ⏱ {formatBroadcastClock(clipElapsedSec)}
                </button>
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    replyTarget
                      ? `Reply to @${replyTarget.username}...`
                      : 'Add a comment or @mention...'
                  }
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid #34394C',
                    background: '#10131D',
                    color: '#FFF',
                    fontSize: 13,
                  }}
                />
                <button
                  type="button"
                  disabled={vlvnUploading}
                  onClick={handleToggleVlvnVoiceNote}
                  title="VLVN · Record a 15-second Voice Note comment"
                  style={{
                    padding: '10px 11px',
                    borderRadius: 10,
                    border: vlvnRecording ? '1px solid #EF4444' : '1px solid rgba(33, 201, 183, 0.5)',
                    background: vlvnRecording ? 'rgba(239, 68, 68, 0.22)' : 'rgba(33, 201, 183, 0.14)',
                    color: vlvnRecording ? '#FCA5A5' : '#5EEAD4',
                    fontSize: 11.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {vlvnUploading ? '⏳' : vlvnRecording ? `⏹ ${vlvnSeconds}s` : '🎙️ VLVN'}
                </button>
                <button type="submit" style={primaryBtnStyle}>
                  Post
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Phase 2: Creator Tip / Supporter Modal */}
      {showTipModal && current && (
        <div style={modalBackdropStyle}>
          <div style={modalBoxStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                Support @{current.creatorUsername} ⚡
              </h2>
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: 'rgba(250,204,21,0.15)',
                  color: '#FACC15',
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                Wallet: {session.profile?.coinBalance ?? 1500} Coins
              </span>
            </div>
            <p style={{ fontSize: 13, color: '#A8AEC2', marginTop: 6 }}>
              Creators receive 90% net revenue share directly in their Creator Studio wallet.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 }}>
              {TIP_TIERS.map((tier) => {
                const active = selectedTipTierId === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTipTierId(tier.id)}
                    style={{
                      padding: '12px 8px',
                      borderRadius: 12,
                      border: active ? '2px solid #7466F5' : '1px solid #34394C',
                      background: active ? 'rgba(116, 102, 245,0.14)' : '#10131D',
                      color: '#FAFAFA',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <span style={{ fontSize: 22 }}>{tier.icon}</span>
                    <span style={{ fontSize: 12, fontWeight: 800 }}>{tier.label}</span>
                    <span style={{ fontSize: 11, color: '#9D95FF', fontWeight: 800 }}>{tier.coins} Coins</span>
                  </button>
                );
              })}
            </div>

            <input
              value={tipNote}
              onChange={(e) => setTipNote(e.target.value)}
              placeholder="Optional supporter message (e.g. Loved this breakdown!)"
              style={modalInputStyle}
            />

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowTipModal(false)} style={secondaryBtnStyle}>
                Cancel
              </button>
              <button
                onClick={async () => {
                  const chosen = TIP_TIERS.find((t) => t.id === selectedTipTierId) || TIP_TIERS[0];
                  const ok = await mutateFeed(
                    {
                      action: 'send_tip',
                      videoId: current.id,
                      tierId: chosen.id,
                      note: tipNote,
                    },
                    `Sent ${chosen.coins} Coins to @${current.creatorUsername}!`
                  );
                  if (ok) {
                    setShowTipModal(false);
                    setTipNote('');
                    setTipBurst(`${chosen.icon} +${chosen.coins} ${chosen.label} Tip Sent!`);
                    setTimeout(() => setTipBurst(null), 2600);
                  }
                }}
                style={primaryBtnStyle}
              >
                Send Tip ⚡
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Phase 2 & 3: Quick Edit CC Captions, Audio & Interactive Takeaway Card Modal for Own Clips */}
      {showEnhanceModal && current && (
        <div style={modalBackdropStyle}>
          <div style={{ ...modalBoxStyle, maxWidth: 480 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
              Enhance Clip: CC, Audio & Takeaways ✨
            </h2>
            <p style={{ fontSize: 13, color: '#A8AEC2', marginTop: 6 }}>
              Update synchronized subtitles, backing audio, or attach an Interactive Takeaway Card.
            </p>

            <div style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ fontSize: 12, color: '#A8AEC2', fontWeight: 600 }}>♫ Backing Audio Track</label>
                {enhanceTrackId !== 'original' && (
                  <button
                    type="button"
                    onClick={() => auditionSoundTrack(enhanceTrackId)}
                    style={{ background: 'none', border: 'none', color: '#9D95FF', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}
                  >
                    ▶ Preview
                  </button>
                )}
              </div>
              <select
                value={enhanceTrackId}
                onChange={(e) => {
                  setEnhanceTrackId(e.target.value);
                  if (e.target.value !== 'original') auditionSoundTrack(e.target.value);
                }}
                style={{ ...modalInputStyle, marginBottom: 0 }}
              >
                {SOUND_LIBRARY.map((trk) => (
                  <option key={trk.id} value={trk.id}>
                    {trk.title} — {trk.artist} {trk.bpm ? `(${trk.bpm} BPM)` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: 12, color: '#A8AEC2', fontWeight: 600 }}>
                Timed Subtitle Script (auto-paced across your {current.duration}s video)
              </label>
              <textarea
                rows={2}
                value={enhanceTranscript}
                onChange={(e) => setEnhanceTranscript(e.target.value)}
                placeholder="Type spoken words to display as synchronized CC subtitles..."
                style={{ ...modalInputStyle, marginTop: 6, marginBottom: 10 }}
              />
            </div>

            <div
              style={{
                padding: 11,
                borderRadius: 12,
                border: '1px solid rgba(33, 201, 183,0.35)',
                background: 'rgba(33, 201, 183,0.05)',
                marginBottom: 14,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 800, color: '#21C9B7', marginBottom: 6 }}>
                📌 Interactive Takeaway Card (Checkable Steps for Viewers)
              </div>
              <input
                value={enhanceTakeawayTitle}
                onChange={(e) => setEnhanceTakeawayTitle(e.target.value)}
                placeholder="Card title (e.g. Key Takeaways & Steps)"
                style={{ ...modalInputStyle, padding: '8px 10px', marginBottom: 6 }}
              />
              <textarea
                rows={3}
                value={enhanceTakeawayBullets}
                onChange={(e) => setEnhanceTakeawayBullets(e.target.value)}
                placeholder={'Enter one step per line (leave blank to remove card):\nStep 1...\nStep 2...'}
                style={{ ...modalInputStyle, padding: '8px 10px', marginBottom: 6 }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 6 }}>
                <input
                  value={enhanceTakeawayCtaLabel}
                  onChange={(e) => setEnhanceTakeawayCtaLabel(e.target.value)}
                  placeholder="Link label (optional)"
                  style={{ ...modalInputStyle, padding: '7px 9px', marginBottom: 0 }}
                />
                <input
                  value={enhanceTakeawayCtaUrl}
                  onChange={(e) => setEnhanceTakeawayCtaUrl(e.target.value)}
                  placeholder="https://... resource URL"
                  style={{ ...modalInputStyle, padding: '7px 9px', marginBottom: 0 }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowEnhanceModal(false)} style={secondaryBtnStyle}>
                Cancel
              </button>
              <button
                onClick={async () => {
                  const takeawayCard = normalizeTakeawayCard({
                    title: enhanceTakeawayTitle,
                    bulletsText: enhanceTakeawayBullets,
                    ctaLabel: enhanceTakeawayCtaLabel,
                    ctaUrl: enhanceTakeawayCtaUrl,
                  });
                  const ok = await mutateFeed(
                    {
                      action: 'update_video_enhancements',
                      videoId: current.id,
                      soundTrackId: enhanceTrackId,
                      transcriptText: enhanceTranscript,
                      takeawayCard,
                    },
                    'Saved CC subtitles, audio & Takeaway Card!'
                  );
                  if (ok) setShowEnhanceModal(false);
                }}
                style={primaryBtnStyle}
              >
                Save Enhancements
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Phase 3 (Sprint 7): Side-by-Side Duet & Pause-to-Comment Reaction Studio Modal */}
      {showDuetModal && current && (
        <div style={modalBackdropStyle}>
          <div style={{ ...modalBoxStyle, maxWidth: 760 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 19, fontWeight: 900 }}>
                  {vlxCutExtendActive
                    ? `✂️ VLX · Cut & Extend Studio — 5s Clip + Response (@${current.creatorUsername})`
                    : `🎭 Duet & Commentary Studio — Remixing @${current.creatorUsername}`}
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#A8AEC2' }}>
                  Stop the clip anytime while recording to make your comment, then click Continue until the video completes!
                </p>
              </div>
              <button onClick={closeDuetStudio} style={secondaryBtnStyle}>
                ✕ Close
              </button>
            </div>

            {/* Layout + Centered Uncropped TV Framing Switcher */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
              {DUET_LAYOUTS.map((opt) => {
                const active = duetLayout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={duetRecording || Boolean(duetPreviewUrl)}
                    onClick={() => setDuetLayout(opt.id)}
                    style={{
                      padding: '8px 11px',
                      borderRadius: 12,
                      border: active ? '2px solid #7466F5' : '1px solid #34394C',
                      background: active ? 'rgba(116, 102, 245,0.14)' : '#10131D',
                      color: active ? '#7466F5' : '#E4E4E7',
                      textAlign: 'left',
                      cursor: duetRecording || duetPreviewUrl ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 800 }}>{opt.label}</div>
                    <div style={{ fontSize: 10, color: '#A8AEC2', marginTop: 2 }}>{opt.description}</div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  const next = duetFrameFit === 'tv_uncropped' ? 'full_bleed' : 'tv_uncropped';
                  setDuetFrameFit(next);
                  duetFrameFitRef.current = next;
                }}
                style={{
                  padding: '8px 11px',
                  borderRadius: 12,
                  border:
                    duetFrameFit === 'tv_uncropped'
                      ? '2px solid #21C9B7'
                      : '1px solid #34394C',
                  background:
                    duetFrameFit === 'tv_uncropped'
                      ? 'rgba(33, 201, 183,0.14)'
                      : '#10131D',
                  color: duetFrameFit === 'tv_uncropped' ? '#21C9B7' : '#E4E4E7',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 800 }}>
                  {duetFrameFit === 'tv_uncropped'
                    ? '📺 Centered TV Boxes (Uncropped)'
                    : '📱 Full-Height Split'}
                </div>
                <div style={{ fontSize: 10, color: '#A8AEC2', marginTop: 2 }}>
                  {duetFrameFit === 'tv_uncropped'
                    ? '100% faces visible in middle'
                    : 'Edge-to-edge split crop'}
                </div>
              </button>
            </div>

            {/* Original Clip Progress + Intermittent Pause Status + Auto-Complete Toggle */}
            {!duetPreviewUrl && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: '7px 12px',
                  borderRadius: 10,
                  background: '#10131D',
                  border: '1px solid #34394C',
                  marginBottom: 10,
                  fontSize: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontWeight: 800,
                      color: duetSourceCompleted
                        ? '#7466F5'
                        : duetSourcePaused
                        ? '#21C9B7'
                        : '#FAFAFA',
                    }}
                  >
                    {duetSourceCompleted
                      ? '✓ Original Video Reached the End! Wrap up your comment & click Finish Duet'
                      : duetSourcePaused
                      ? `⏸ Comment Pause #${Math.max(1, duetPauseCount)} — Speak freely, then click Continue!`
                      : '▶ Original Clip Playing'}
                  </span>
                  <span style={{ color: '#A8AEC2' }}>
                    ({duetSourceProgressSec.toFixed(1)}s / {duetSourceTotalSec.toFixed(1)}s)
                  </span>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#D4D4D8', cursor: 'pointer', fontSize: 11 }}>
                  <input
                    type="checkbox"
                    checked={duetAutoFinishOnEnd}
                    onChange={(e) => {
                      setDuetAutoFinishOnEnd(e.target.checked);
                      duetAutoFinishRef.current = e.target.checked;
                    }}
                  />
                  Auto-stop when clip ends
                </label>
              </div>
            )}

            {duetError && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: 'rgba(244,63,94,0.14)',
                  border: '1px solid rgba(244,63,94,0.4)',
                  color: '#FDA4AF',
                  fontSize: 12,
                  marginBottom: 10,
                }}
              >
                {duetError}
              </div>
            )}

            {/* Hidden mounted media elements feeding the GPU-decoded 30fps compositor canvas */}
            <div
              style={{
                position: 'fixed',
                left: 0,
                bottom: 0,
                width: 24,
                height: 24,
                opacity: 0.01,
                pointerEvents: 'none',
                overflow: 'hidden',
              }}
            >
              <video ref={duetCamVideoRef} muted playsInline autoPlay />
              {current.videoUrl && (
                <video
                  key={duetSessionKey}
                  ref={duetSrcVideoRef}
                  src={duetSrcLock || duetLocalSrcUrl || current.videoUrl}
                  crossOrigin="anonymous"
                  preload="auto"
                  loop={!duetRecording}
                  playsInline
                  autoPlay
                  muted={!duetRecording}
                  onEnded={() => {
                    if (duetRecordingRef.current && !duetCompletionHandledRef.current) {
                      duetCompletionHandledRef.current = true;
                      setDuetSourceCompleted(true);
                      beginDuetOutro();
                    }
                  }}
                />
              )}
            </div>

            {/* Live Composited Canvas OR Recorded MP4 Preview */}
            <div
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                border: duetSourcePaused
                  ? '2px solid #21C9B7'
                  : '1px solid #34394C',
                background: '#050507',
                position: 'relative',
                aspectRatio: '16 / 9',
                maxHeight: 330,
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {duetPreviewUrl ? (
                <video
                  src={duetPreviewUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : (
                <canvas
                  ref={duetCanvasRef}
                  width={1280}
                  height={720}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              )}

              {!duetPreviewUrl && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 12,
                    left: 12,
                    right: 12,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  {duetRecording && !duetSourceCompleted && (
                    <button
                      type="button"
                      onClick={togglePauseDuetSource}
                      style={{
                        padding: '10px 18px',
                        borderRadius: 999,
                        border: duetSourcePaused ? '2px solid #21C9B7' : '1px solid rgba(255,255,255,0.28)',
                        background: duetSourcePaused ? '#21C9B7' : 'rgba(9,9,11,0.88)',
                        color: duetSourcePaused ? '#10131D' : '#FAFAFA',
                        fontWeight: 900,
                        fontSize: 13,
                        cursor: 'pointer',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                      }}
                    >
                      {duetSourcePaused
                        ? '▶ Click to Continue Video'
                        : '⏸ Stop Video & Make Comment'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={toggleDuetRecording}
                    disabled={duetPreparing}
                    style={{
                      padding: '10px 20px',
                      borderRadius: 999,
                      border: 'none',
                      background: duetRecording ? '#F43F5E' : '#7466F5',
                      color: duetRecording ? '#FFF' : '#10131D',
                      fontWeight: 900,
                      fontSize: 13,
                      cursor: 'pointer',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.55)',
                    }}
                  >
                    {duetPreparing
                      ? '⏳ Loading original clip…'
                      : duetRecording
                      ? `■ Finish Duet (${formatBroadcastClock(duetSeconds)})`
                      : '● Start Duet Recording'}
                  </button>
                </div>
              )}
            </div>

            {/* Live On-Screen Comment Callout Bar (Active During Recording / Paused Commentary) */}
            {!duetPreviewUrl && (
              <div
                style={{
                  marginTop: 10,
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                }}
              >
                <input
                  value={duetCommentBanner}
                  onChange={(e) => {
                    setDuetCommentBanner(e.target.value);
                    duetCommentBannerRef.current = e.target.value;
                  }}
                  placeholder="💬 Optional live on-screen comment banner while speaking (stamps directly onto video)..."
                  style={{
                    ...modalInputStyle,
                    padding: '8px 12px',
                    marginBottom: 0,
                    borderColor: duetCommentBanner ? '#21C9B7' : '#34394C',
                  }}
                />
                {duetCommentBanner && (
                  <button
                    type="button"
                    onClick={() => {
                      setDuetCommentBanner('');
                      duetCommentBannerRef.current = '';
                    }}
                    style={{ ...secondaryBtnStyle, padding: '8px 12px', fontSize: 12, whiteSpace: 'nowrap' }}
                  >
                    ✕ Clear Banner
                  </button>
                )}
              </div>
            )}

            {/* Post-Recording Metadata & Publish Controls */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 10, marginTop: 10 }}>
              <div>
                <label style={{ fontSize: 11, color: '#A8AEC2', fontWeight: 700 }}>
                  Duet Caption & #Hashtags
                </label>
                <input
                  value={duetCaption}
                  onChange={(e) => setDuetCaption(e.target.value)}
                  placeholder="Add your reaction caption & #hashtags..."
                  style={{ ...modalInputStyle, padding: '9px 11px', marginTop: 4, marginBottom: 0 }}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, color: '#21C9B7', fontWeight: 700 }}>
                  📌 Optional Takeaway Steps (1 per line)
                </label>
                <input
                  value={duetTakeawayBullets}
                  onChange={(e) => setDuetTakeawayBullets(e.target.value)}
                  placeholder="Optional key note for viewers..."
                  style={{ ...modalInputStyle, padding: '9px 11px', marginTop: 4, marginBottom: 0 }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
              <div>
                {duetPreviewUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(duetPreviewUrl);
                      setDuetPreviewUrl(null);
                      setDuetFile(null);
                      setDuetSeconds(0);
                      setDuetSourcePaused(false);
                      duetSourcePausedRef.current = false;
                      setDuetSourceCompleted(false);
                      duetCompletionHandledRef.current = false;
                      duetProceduralSecRef.current = 0;
                      setDuetSessionKey((k) => k + 1);
                    }}
                    style={secondaryBtnStyle}
                  >
                    ↺ Retake Duet
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={closeDuetStudio} style={secondaryBtnStyle}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!duetFile || duetPublishing}
                  onClick={handlePublishDuet}
                  style={{
                    ...primaryBtnStyle,
                    opacity: !duetFile || duetPublishing ? 0.45 : 1,
                  }}
                >
                  {duetPublishing ? 'Publishing Duet...' : 'Publish Duet to Feed 🎭'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Social Share Sheet Modal (VibeLoop Signature Recorded MP4 Video Attachment) */}
      {showShareModal && current && (() => {
        const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
        const isLocalOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(currentOrigin);
        const publicShareOrigin = isLocalOrigin ? 'https://noctis.social' : currentOrigin;
        const directClipUrl = `${publicShareOrigin}/v/${encodeURIComponent(current.id)}`;
        const isMobileClient =
          typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        const socialTargets = buildSocialShareTargets({
          clipUrl: directClipUrl,
          videoId: current.id,
          creatorUsername: current.creatorUsername,
          caption: current.caption,
          isMobile: isMobileClient,
        });

        const readyMp4File = shareVideoFile || instantMp4FileRef.current;
        const fileSizeMb = readyMp4File
          ? (readyMp4File.size / (1024 * 1024)).toFixed(1)
          : current.sizeBytes
          ? (Number(current.sizeBytes) / (1024 * 1024)).toFixed(1)
          : null;
        const canSkipBakeInstant =
          !hasConfiguredVideoEffects(current) &&
          (Boolean(current.shareMp4Url) ||
            (Number(current.sizeBytes || 0) > 0 &&
              Number(current.sizeBytes || 0) <= 49 * 1024 * 1024 &&
              !String(current.videoUrl || '').toLowerCase().endsWith('.webm') &&
              String(current.mimeType || current.videoUrl || '').toLowerCase().includes('mp4')));

        const renderPlatformIcon = (id: string) => {
          if (id === 'messenger') {
            return (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="#FFF">
                <path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.14.26.35.27.57l.05 1.78c.02.56.6.92 1.11.69l1.99-.88c.17-.08.36-.1.54-.05.91.25 1.88.38 2.9.38 5.64 0 10-4.13 10-9.7C22 6.13 17.64 2 12 2zm5.95 7.57l-2.93 4.65c-.47.74-1.48.92-2.17.4l-2.33-1.75a.6.6 0 0 0-.72 0l-3.15 2.39c-.42.32-.97-.19-.69-.64l2.93-4.65c.47-.74 1.48-.92 2.17-.4l2.33 1.75a.6.6 0 0 0 .72 0l3.15-2.39c.42-.32.97.19.69.64z" />
              </svg>
            );
          }
          if (id === 'whatsapp') {
            return (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="#FFF">
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.83-.11-.42-.13-.97-.31-1.67-.61-2.93-1.27-4.85-4.22-5-4.42-.14-.2-1.19-1.59-1.19-3.03 0-1.44.75-2.15 1.02-2.44.27-.29.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.59.82 2.01.89 2.15.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.02 1.12.99 2.06 1.3 2.35 1.45.29.15.46.12.63-.07.17-.2.73-.85.93-1.14.2-.29.39-.24.66-.15.27.1 1.71.81 2 .95.29.15.49.22.56.34.07.12.07.71-.17 1.39z" />
              </svg>
            );
          }
          if (id === 'facebook') {
            return (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="#FFF">
                <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
              </svg>
            );
          }
          if (id === 'linkedin') {
            return (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#FFF">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            );
          }
          return (
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#FFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
            </svg>
          );
        };

        return (
          <div style={modalBackdropStyle} onClick={closeShareModal}>
            <div
              style={{ ...modalBoxStyle, maxWidth: 500 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                    Share Video — @{current.creatorUsername}
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: '#A8AEC2' }}>
                    Posts your recorded VibeLoop MP4 video directly with its caption and branded frame.
                  </p>
                </div>
                <button
                  onClick={closeShareModal}
                  style={{ ...secondaryBtnStyle, padding: '6px 11px', fontSize: 12 }}
                >
                  ✕
                </button>
              </div>

              {/* Recorded Video Attachment Preview Card */}
              <div
                style={{
                  marginTop: 14,
                  padding: 12,
                  borderRadius: 14,
                  background: '#10131D',
                  border: '1px solid #34394C',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 118,
                    height: 84,
                    borderRadius: 11,
                    overflow: 'hidden',
                    padding: !sharePreviewBlobUrl && shareBorderStyle !== 'none' ? 3 : 0,
                    background:
                      !sharePreviewBlobUrl && shareBorderStyle !== 'none'
                        ? SHARE_BORDER_OPTIONS.find((o) => o.id === shareBorderStyle)?.accentCss ||
                          '#7466F5'
                        : '#000',
                    border: '1px solid #34394C',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxSizing: 'border-box',
                  }}
                >
                  {sharePreviewBlobUrl || current.videoUrl ? (
                    <video
                      src={sharePreviewBlobUrl || current.videoUrl}
                      muted
                      autoPlay
                      loop
                      playsInline
                      style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: !sharePreviewBlobUrl && shareBorderStyle !== 'none' ? 8 : 0,
                        background: '#10131D',
                        objectFit: 'contain',
                        filter: !sharePreviewBlobUrl
                          ? computeCompositePreview(current.effectsConfig, current.filterPreset).cssFilter
                          : undefined,
                      }}
                    />
                  ) : (
                    <span style={{ fontSize: 18, fontWeight: 900, color: '#9D95FF' }}>▶</span>
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#FAFAFA' }}>
                    @{current.creatorUsername}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: '#A8AEC2',
                      marginTop: 2,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {current.caption}
                  </div>
                  {(() => {
                    const fxLabels = summarizeConfiguredEffects(current);
                    if (fxLabels.length === 0) return null;
                    return (
                      <div
                        style={{
                          marginTop: 5,
                          fontSize: 11,
                          color: '#21C9B7',
                          fontWeight: 700,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        ✨ Studio FX: {fxLabels.join(' • ')}
                      </div>
                    );
                  })()}

                  {sharePreparing ? (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize: 11, color: '#FACC15', fontWeight: 700, marginBottom: 4 }}>
                        Baking Border, Studio FX & @{current.creatorUsername} watermark... {sharePrepProgress}%
                      </div>
                      <div
                        style={{
                          height: 5,
                          borderRadius: 999,
                          background: '#2C3144',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${sharePrepProgress}%`,
                            height: '100%',
                            background: '#7466F5',
                            transition: 'width 0.18s linear',
                          }}
                        />
                      </div>
                      {canSkipBakeInstant && (
                        <button
                          type="button"
                          onClick={skipBakeAndUseInstantMp4}
                          style={{
                            marginTop: 6,
                            padding: '3px 8px',
                            borderRadius: 6,
                            border: '1px solid rgba(33, 201, 183, 0.45)',
                            background: 'rgba(33, 201, 183, 0.12)',
                            color: '#21C9B7',
                            fontSize: 10.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          ⚡ Instant MP4 (Skip Frame Bake)
                        </button>
                      )}
                    </div>
                  ) : (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: 'rgba(116, 102, 245,0.14)',
                            border: '1px solid rgba(116, 102, 245,0.4)',
                            color: '#9D95FF',
                            fontSize: 11,
                            fontWeight: 800,
                          }}
                        >
                          {readyMp4File ? (
                            <>
                              ✓ {shareBorderStyle !== 'none' ? 'Framed + ' : ''}
                              {hasConfiguredVideoEffects(current)
                                ? 'Effects Baked MP4 Ready'
                                : 'VibeLoop Branded MP4 Ready'}{' '}
                              {fileSizeMb ? `(${fileSizeMb} MB)` : ''}
                            </>
                          ) : (
                            <>
                              ✓ HD Broadcast Stream Ready {fileSizeMb ? `(${fileSizeMb} MB)` : ''}
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => prepareShareableMp4(current, true, shareBorderStyle)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#A8AEC2',
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          {readyMp4File ? '↻ Re-bake Video' : '↻ Compress < 38 MB MP4'}
                        </button>
                      </div>
                      <div style={{ fontSize: 11, color: '#8B91A8', marginTop: 5 }}>
                        Includes studio border frame, configured FX, voiceover mix, <strong style={{ color: '#D4D4D8' }}>[V] VibeLoop • @{current.creatorUsername}</strong> badge + <strong style={{ color: '#D4D4D8' }}>1.8s Outro Card</strong>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Share Frame Border Style Selector (Baked directly into exported MP4) */}
              <div
                style={{
                  marginTop: 10,
                  padding: '9px 11px',
                  borderRadius: 12,
                  background: '#10131D',
                  border: '1px solid #2C3144',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 7,
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#E4E4E7' }}>
                    🖼 Share Video Border Frame
                  </span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#21C9B7' }}>
                    Crisp frame on white &amp; dark chats
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {SHARE_BORDER_OPTIONS.map((opt) => {
                    const active = shareBorderStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setShareBorderStyle(opt.id);
                          prepareShareableMp4(current, opt.id !== normalizeShareBorderStyle(current.shareBorderStyle), opt.id);
                        }}
                        style={{
                          padding: '5px 9px',
                          borderRadius: 999,
                          border: active ? '1.5px solid #9D95FF' : '1px solid #34394C',
                          background: active ? 'rgba(116, 102, 245, 0.2)' : '#1C2030',
                          color: active ? '#FAFAFA' : '#A8AEC2',
                          fontSize: 11,
                          fontWeight: active ? 800 : 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 3,
                            background: opt.accentCss,
                            border: '1px solid rgba(255,255,255,0.25)',
                            flexShrink: 0,
                          }}
                        />
                        <span>
                          {opt.badge} {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Delivery Mode Selector */}
              <div
                style={{
                  marginTop: 12,
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  padding: 4,
                  borderRadius: 12,
                  background: '#10131D',
                  border: '1px solid #34394C',
                }}
              >
                <button
                  type="button"
                  onClick={() => setShareDeliveryMode('app_video')}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 9,
                    border: 'none',
                    background: shareDeliveryMode === 'app_video' ? '#7466F5' : 'transparent',
                    color: shareDeliveryMode === 'app_video' ? '#10131D' : '#A8AEC2',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  📲 Send Video to App (VibeLoop Direct MP4)
                </button>
                <button
                  type="button"
                  onClick={() => setShareDeliveryMode('web_upload')}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 9,
                    border: 'none',
                    background: shareDeliveryMode === 'web_upload' ? '#7466F5' : 'transparent',
                    color: shareDeliveryMode === 'web_upload' ? '#10131D' : '#A8AEC2',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  💻 Web Tab (Saves MP4 + Opens Site)
                </button>
              </div>

              <div style={{ fontSize: 11, color: '#A8AEC2', marginTop: 8, lineHeight: 1.4 }}>
                {shareDeliveryMode === 'app_video'
                  ? 'Attaches the actual framed .mp4 video file directly into WhatsApp / social apps via your device Share Sheet.'
                  : 'Saves the framed MP4 video to Downloads and opens the platform launcher with your rich playable video card.'}
              </div>

              {/* VLDM: VibeLoop Direct Loop — 1-Tap Send Video to VibeLoop Friend's Inbox */}
              {videos.length > 0 && (
                <div
                  style={{
                    marginTop: 12,
                    padding: '9px 11px',
                    borderRadius: 12,
                    background: '#10131D',
                    border: '1px solid #2C3144',
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#9D95FF', marginBottom: 6 }}>
                    ⚡ VLDM · Direct Loop to VibeLoop Inbox (1-Tap Send)
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {Array.from(
                      new Set(
                        videos
                          .map((v: any) => v.creatorUsername)
                          .filter(Boolean)
                      )
                    )
                      .slice(0, 6)
                      .map((uname: any) => (
                        <button
                          key={uname}
                          type="button"
                          onClick={async () => {
                            await mutateFeed(
                              {
                                action: 'send_vldm',
                                videoId: current.id,
                                recipientUsername: uname,
                              },
                              `⚡ VLDM sent "${current.caption?.slice(0, 28) || 'clip'}" to @${uname}'s Inbox!`
                            );
                          }}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 999,
                            border: '1px solid rgba(116,102,245,0.45)',
                            background: 'rgba(116,102,245,0.14)',
                            color: '#E2E8F0',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          @{uname}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* 5 Social Platforms Row: Messenger, WhatsApp, Facebook, LinkedIn, Instagram */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(5, 1fr)',
                  gap: 10,
                  marginTop: 14,
                  marginBottom: 12,
                }}
              >
                {socialTargets.map((target) => {
                  const badgeBackground =
                    target.id === 'instagram'
                      ? 'linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%)'
                      : target.id === 'messenger'
                      ? 'linear-gradient(135deg, #00B2FF 0%, #006AFF 100%)'
                      : target.color;

                  const captionOnlyText = `${current.caption}\n🎬 @${current.creatorUsername} on VibeLoop`;
                  const cleanText = `${captionOnlyText}\n${directClipUrl}`;
                  const directWebHref = getBrowserPlatformShareUrl(
                    target.id,
                    target.url,
                    cleanText,
                    directClipUrl,
                    captionOnlyText
                  );
                  const isQueued = sharePreparing && queuedShareTarget?.id === target.id;

                  if (shareDeliveryMode === 'web_upload') {
                    const webModeHref =
                      target.id === 'whatsapp' && !isMobileClient
                        ? `whatsapp://send?text=${encodeURIComponent(cleanText)}`
                        : directWebHref;
                    const openInNewTab = !(target.id === 'whatsapp' && !isMobileClient);
                    return (
                      <a
                        key={target.id}
                        href={webModeHref}
                        target={openInNewTab ? '_blank' : undefined}
                        rel={openInNewTab ? 'noopener noreferrer' : undefined}
                        onClick={() => {
                          navigator.clipboard?.writeText(cleanText).catch(() => {});
                          const f = shareVideoFile || instantMp4FileRef.current;
                          const fallbackUrl =
                            sharePreviewBlobUrl ||
                            current.shareMp4Url ||
                            current.videoUrl;
                          const dlName =
                            f?.name || `VibeLoop-@${current.creatorUsername}-${current.id}.mp4`;
                          if (f) {
                            triggerVideoFileDownload(f);
                          } else if (fallbackUrl) {
                            triggerDirectUrlDownload(fallbackUrl, dlName);
                          }
                          closeShareModal();
                          notify(
                            `Opened ${target.label} + saved "${dlName}" — attach/drop the video into ${target.label}!`
                          );
                          logShareEvent(`${target.id}_web_video`);
                        }}
                        style={{
                          background: isQueued ? 'rgba(37, 211, 102, 0.14)' : '#0C0C10',
                          border: isQueued ? '1.5px solid #25D366' : '1px solid #34394C',
                          borderRadius: 14,
                          padding: '12px 6px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 8,
                          cursor: 'pointer',
                          color: '#FAFAFA',
                          textDecoration: 'none',
                        }}
                      >
                        <span
                          style={{
                            width: 46,
                            height: 46,
                            borderRadius: '50%',
                            background: badgeBackground,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 6px 16px rgba(0,0,0,0.35)',
                          }}
                        >
                          {renderPlatformIcon(target.id)}
                        </span>
                        <span style={{ fontSize: 11, fontWeight: 700, textAlign: 'center' }}>
                          {isQueued ? `⏳ ${sharePrepProgress}%` : `${target.label} ↗`}
                        </span>
                      </a>
                    );
                  }

                  const useDirectMp4Slot = Boolean(readyMp4File) && isMobileClient;

                  return (
                    <NativeMp4ShareSlot
                      key={target.id}
                      file={readyMp4File}
                      enabled={useDirectMp4Slot}
                      filesOnly={target.id === 'whatsapp' || target.id === 'messenger'}
                      title={`@${current.creatorUsername} on VibeLoop`}
                      text={captionOnlyText}
                      clipboardText={cleanText}
                      tooltip={`Share MP4 video to ${target.label}`}
                      wrapperStyle={{ display: 'block', width: '100%' }}
                      onShareOpened={({ fileName }) => {
                        setQueuedShareTarget(null);
                        setReadyToSendTarget(null);
                        notify(
                          `OS Share Sheet opened ("${fileName}") — select ${target.label}! (Click again anytime to share again)`
                        );
                        logShareEvent(`${target.id}_video_file`);
                      }}
                      onFallback={() => handleSocialChannelShare(target)}
                    >
                      <button
                        type="button"
                        onClick={() => handleSocialChannelShare(target)}
                        style={{
                          width: '100%',
                          background: isQueued ? 'rgba(37, 211, 102, 0.14)' : '#0C0C10',
                          border: isQueued ? '1.5px solid #25D366' : '1px solid #34394C',
                          borderRadius: 14,
                          padding: '12px 6px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 8,
                          cursor: 'pointer',
                          color: '#FAFAFA',
                        }}
                      >
                        <span
                          style={{
                            width: 46,
                            height: 46,
                            borderRadius: '50%',
                            background: badgeBackground,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 6px 16px rgba(0,0,0,0.35)',
                          }}
                        >
                          {renderPlatformIcon(target.id)}
                        </span>
                        <span style={{ fontSize: 11, fontWeight: 700, textAlign: 'center' }}>
                          {isQueued ? `⏳ ${sharePrepProgress}%` : target.label}
                        </span>
                      </button>
                    </NativeMp4ShareSlot>
                  );
                })}
              </div>

              {queuedShareTarget && sharePreparing && (
                <div
                  style={{
                    marginBottom: 12,
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'rgba(250, 204, 21, 0.08)',
                    border: '1px solid rgba(250, 204, 21, 0.45)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: 11.5, color: '#FDE68A', fontWeight: 700 }}>
                    ⏳ Compressing HD Broadcast into &lt; 38 MB MP4 for {queuedShareTarget.label} ({sharePrepProgress}%)...
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSocialChannelShare(queuedShareTarget, true)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 9,
                      border: '1px solid rgba(37, 211, 102, 0.6)',
                      background: 'rgba(37, 211, 102, 0.18)',
                      color: '#86EFAC',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ⚡ Don&apos;t wait — Save HD MP4 &amp; Open {queuedShareTarget.label} Now ↗
                  </button>
                </div>
              )}

              {readyToSendTarget && !sharePreparing && readyMp4File && (
                <NativeMp4ShareSlot
                  file={readyMp4File}
                  enabled={true}
                  filesOnly={
                    readyToSendTarget.id === 'whatsapp' || readyToSendTarget.id === 'messenger'
                  }
                  title={`@${current.creatorUsername} on VibeLoop`}
                  text={`${current.caption}\n🎬 @${current.creatorUsername} on VibeLoop`}
                  clipboardText={`${current.caption}\n🎬 @${current.creatorUsername} on VibeLoop\n${directClipUrl}`}
                  wrapperStyle={{ display: 'block', width: '100%', marginBottom: 12 }}
                  onShareOpened={({ fileName }) => {
                    notify(
                      `OS Share Sheet opened ("${fileName}") — select ${readyToSendTarget.label}!`
                    );
                    logShareEvent(`${readyToSendTarget.id}_video_file`);
                  }}
                  onShareResolved={() => setReadyToSendTarget(null)}
                  onFallback={() => handleSocialChannelShare(readyToSendTarget)}
                >
                  <button
                    type="button"
                    onClick={() => handleSocialChannelShare(readyToSendTarget)}
                    style={{
                      width: '100%',
                      padding: '11px 14px',
                      borderRadius: 12,
                      border: '1.5px solid #25D366',
                      background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                      color: '#07130B',
                      fontSize: 13,
                      fontWeight: 900,
                      cursor: 'pointer',
                      boxShadow: '0 8px 22px rgba(37, 211, 102, 0.32)',
                    }}
                  >
                    📲 Video Ready! Click to Send MP4 Video to {readyToSendTarget.label}
                  </button>
                </NativeMp4ShareSlot>
              )}

              {/* Helper Note + Direct Desktop Backup */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 12,
                  padding: '7px 10px',
                  borderRadius: 10,
                  background: '#10131D',
                  border: '1px solid #2C3144',
                  fontSize: 11,
                  color: '#94A3B8',
                }}
              >
                <span>
                  🎬 <strong style={{ color: '#25D366' }}>WhatsApp</strong> attaches the{' '}
                  <strong style={{ color: '#E4E4E7' }}>.mp4 video</strong>; Web apps save MP4 + open with playable link.
                </span>
                {!isMobileClient && (
                  <button
                    type="button"
                    onClick={() => {
                      const f = shareVideoFile || instantMp4FileRef.current;
                      const fallbackUrl =
                        sharePreviewBlobUrl || current.shareMp4Url || current.videoUrl;
                      const dlName =
                        f?.name || `VibeLoop-@${current.creatorUsername}-${current.id}.mp4`;
                      const cap = `${current.caption}\n🎬 @${current.creatorUsername} on VibeLoop\n${directClipUrl}`;
                      navigator.clipboard?.writeText(cap).catch(() => {});
                      if (f) {
                        triggerVideoFileDownload(f);
                      } else if (fallbackUrl) {
                        triggerDirectUrlDownload(fallbackUrl, dlName);
                      }
                      setTimeout(() => {
                        launchDesktopAppProtocol(`whatsapp://send?text=${encodeURIComponent(cap)}`);
                      }, 180);
                      closeShareModal();
                      notify(`Saved "${dlName}" + opened WhatsApp Desktop — drag the MP4 from Downloads into your chat!`);
                      logShareEvent('whatsapp_save_and_open');
                    }}
                    style={{
                      background: 'rgba(37, 211, 102, 0.12)',
                      border: '1px solid rgba(37, 211, 102, 0.4)',
                      borderRadius: 6,
                      padding: '4px 8px',
                      color: '#25D366',
                      fontSize: 10.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Save MP4 &amp; Open WhatsApp App ↗
                  </button>
                )}
              </div>

              {/* Save MP4 Video + OS Share Sheet + Copy Player Link Row */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(readyMp4File || current.shareMp4Url || current.videoUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      const dlName =
                        readyMp4File?.name || `VibeLoop-@${current.creatorUsername}-${current.id}.mp4`;
                      if (readyMp4File) {
                        triggerVideoFileDownload(readyMp4File);
                      } else {
                        triggerDirectUrlDownload(
                          current.shareMp4Url || current.videoUrl,
                          dlName
                        );
                      }
                      notify(`Saved ${dlName}!`);
                      logShareEvent('download_mp4');
                    }}
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid #34394C',
                      background: '#282D40',
                      color: '#FAFAFA',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    ⬇ Save MP4 Video
                  </button>
                )}
                {readyMp4File &&
                  typeof navigator !== 'undefined' &&
                  typeof navigator.share === 'function' && (
                    <NativeMp4ShareSlot
                      file={readyMp4File}
                      enabled={true}
                      filesOnly={true}
                      tooltip="Attach MP4 video via OS Share Sheet"
                      onShareOpened={({ attempt, fileName }) => {
                        notify(`Share #${attempt}: OS Share Sheet opened ("${fileName}") — choose any app!`);
                        logShareEvent('os_share_sheet_mp4');
                      }}
                      onFallback={() => {
                        triggerVideoFileDownload(readyMp4File);
                        notify(`Saved "${readyMp4File.name}"!`);
                      }}
                    >
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await tryMainWindowMp4Share({
                            file: readyMp4File,
                            filesOnly: true,
                          });
                          if (res === 'SHARED_OR_OPENED') {
                            notify('OS Share Sheet opened with MP4 video!');
                            logShareEvent('os_share_sheet_mp4');
                          } else if (res !== 'ABORTED') {
                            triggerVideoFileDownload(readyMp4File);
                            notify(`Saved "${readyMp4File.name}"!`);
                          }
                        }}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          border: '1px solid rgba(116, 102, 245, 0.45)',
                          background: 'rgba(116, 102, 245, 0.14)',
                          color: '#C4B5FD',
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        📤 OS Share MP4
                      </button>
                    </NativeMp4ShareSlot>
                  )}
                <button
                  type="button"
                  onClick={() => {
                    closeShareModal();
                    setEmailInvitePreset({
                      inviteKind: 'video_watch',
                      entityTitle: current.caption.slice(0, 90),
                      targetPath: `/v/${encodeURIComponent(current.id)}`,
                      entityId: current.id,
                      coverImageUrl: `/api/v1/og/${encodeURIComponent(current.id)}`,
                      senderUsername: session.profile?.username || current.creatorUsername,
                      senderDisplayName: session.profile?.displayName || `@${current.creatorUsername}`,
                    });
                  }}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: '1px solid rgba(56,189,248,0.5)',
                    background: 'rgba(56,189,248,0.14)',
                    color: '#7DD3FC',
                    fontWeight: 800,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  ✉️ Email Invite
                </button>
                <button
                  type="button"
                  onClick={() => setShowVlqrPass((q) => !q)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid rgba(33,201,183,0.5)',
                    background: 'rgba(33,201,183,0.14)',
                    color: '#5EEAD4',
                    fontWeight: 800,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  📱 VLQR · QR Pass
                </button>
                <button
                  type="button"
                  onClick={handleCopyDirectLink}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: '1px solid #34394C',
                    background: '#10131D',
                    color: '#A8AEC2',
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Copy Link
                </button>
              </div>
              {showVlqrPass && (
                <div
                  data-vlqr-pass="true"
                  style={{
                    marginTop: 10,
                    padding: '12px 14px',
                    borderRadius: 14,
                    background: '#10131D',
                    border: '1.5px solid rgba(33, 201, 183, 0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <div
                    style={{
                      width: 84,
                      height: 84,
                      borderRadius: 10,
                      background: '#FFFFFF',
                      padding: 6,
                      flexShrink: 0,
                      display: 'grid',
                      gridTemplateColumns: 'repeat(7, 1fr)',
                      gridTemplateRows: 'repeat(7, 1fr)',
                      gap: 1.5,
                    }}
                  >
                    {Array.from({ length: 49 }).map((_, idx) => {
                      const r = Math.floor(idx / 7);
                      const c = idx % 7;
                      const isCorner =
                        (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
                      const seedBit = ((current.id.charCodeAt(idx % current.id.length) + idx * 7) % 3) !== 0;
                      const filled = isCorner || seedBit;
                      return (
                        <span
                          key={idx}
                          style={{
                            background: filled ? '#090B12' : 'transparent',
                            borderRadius: 1,
                          }}
                        />
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 11.5, lineHeight: 1.45, color: '#E2E8F0' }}>
                    <div style={{ fontWeight: 900, color: '#5EEAD4', marginBottom: 2 }}>
                      📱 VLQR · VibeLoop · ConnectLn Instant Studio QR Pass
                    </div>
                    <div>
                      Scan or tap to open <strong>@{current.creatorUsername}</strong>&apos;s broadcast on any phone:
                    </div>
                    <div style={{ color: '#9D95FF', fontWeight: 800, marginTop: 2 }}>
                      {directClipUrl}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {socialPublisherCtx && (
        <SocialVideoPublisherModal
          context={socialPublisherCtx}
          onClose={() => setSocialPublisherCtx(null)}
          onNotify={notify}
        />
      )}

      {Boolean(emailInvitePreset) && (
        <EmailInviteModal
          open={Boolean(emailInvitePreset)}
          preset={emailInvitePreset}
          onClose={() => setEmailInvitePreset(null)}
          onNotify={notify}
        />
      )}

      {/* Floating Mini-Player intentionally disabled on tab switch so leaving For You never keeps talking or showing the old video on other tabs */}
      {false && vlView !== 'for_you' &&
        vlView !== 'vl_tube' &&
        vlView !== 'watch_party' &&
        vlView !== 'music_books' &&
        !miniPlayerDismissed &&
        ((current?.videoUrl && !extractYouTubeId(current.videoUrl)) || activePipCommercial?.videoUrl) && (
          <FloatingMiniPlayer
            video={
              current?.videoUrl && !extractYouTubeId(current.videoUrl)
                ? current
                : activePipCommercial
            }
            linkedProduct={
              current?.videoUrl && !extractYouTubeId(current.videoUrl)
                ? activeStageLinkedProduct
                : activePipProduct
            }
          videoIndex={activeIndex}
          totalVideos={videos.length}
          isPlaying={isPlaying}
          isMuted={isMuted}
          startSec={clipElapsedSec}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onToggleMute={() => setIsMuted((m) => !m)}
          onPrevVideo={() => {
            if (videos.length < 2) return;
            setActiveIndex((prev) => {
              for (let step = 1; step <= videos.length; step++) {
                const candidateIdx = (prev - step + videos.length * 10) % videos.length;
                const cand = videos[candidateIdx];
                if (cand?.videoUrl && !extractYouTubeId(cand.videoUrl)) {
                  return candidateIdx;
                }
              }
              return (prev - 1 + videos.length) % videos.length;
            });
            setClipElapsedSec(0);
            setIsPlaying(true);
          }}
          onNextVideo={() => {
            if (videos.length < 2) return;
            setActiveIndex((prev) => {
              for (let step = 1; step <= videos.length; step++) {
                const candidateIdx = (prev + step) % videos.length;
                const cand = videos[candidateIdx];
                if (cand?.videoUrl && !extractYouTubeId(cand.videoUrl)) {
                  return candidateIdx;
                }
              }
              return (prev + 1) % videos.length;
            });
            setClipElapsedSec(0);
            setIsPlaying(true);
          }}
          onExpandToFeed={() => setVlView('for_you')}
          onOpenProduct={openProductInMarket}
          onClose={() => setMiniPlayerDismissed(true)}
        />
      )}

      {/* 2-Tap In-Video Quick-Buy Slide-Over Drawer (video keeps playing!) */}
      <InVideoQuickBuyDrawer
        product={quickBuyProduct}
        onClose={() => setQuickBuyProduct(null)}
        onOpenInMarket={(prodTitle) => {
          const focusPayload = {
            productId: quickBuyProduct?.id || '',
            productTitle: quickBuyProduct?.title || prodTitle,
            query: prodTitle,
          };
          try {
            sessionStorage.setItem('vl_pending_market_focus', JSON.stringify(focusPayload));
          } catch {}
          setVlView('market');
          setTimeout(() => {
            window.dispatchEvent(
              new CustomEvent('vl:market-quick-search', { detail: focusPayload })
            );
          }, 80);
        }}
        onNotify={notify}
      />

      {/* Transparent "Tune My Feed" Algorithm Control Modal */}
      <FeedTunerModal
        open={showFeedTuner}
        prefs={feedTunerPrefs}
        onChange={applyFeedTunerRanking}
        onReset={() => {
          try {
            localStorage.removeItem('vl_watched_clips_v1');
            localStorage.removeItem('vl_session_affinity_v1');
          } catch {}
          applyFeedTunerRanking(DEFAULT_FEED_TUNER_PREFS);
          notify('🎛️ Feed Tuner & session personalization reset to defaults');
        }}
        onClose={() => setShowFeedTuner(false)}
      />

      {/* Smart Ad Placement Engine, Interactive Calculator, Subscription Tiers & Revenue Analytics Modal */}
      {showSmartAdStudioModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(4, 7, 15, 0.86)',
            backdropFilter: 'blur(8px)',
            zIndex: 520,
            overflowY: 'auto',
            padding: '28px 16px 60px',
          }}
          onClick={() => setShowSmartAdStudioModal(false)}
        >
          <div
            style={{ maxWidth: 1080, margin: '0 auto', position: 'relative' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
              <button
                type="button"
                onClick={() => setShowSmartAdStudioModal(false)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 999,
                  border: '1px solid #334155',
                  background: '#1E293B',
                  color: '#F8FAFC',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ✕ Close Ad Engine Console
              </button>
            </div>
            <SmartAdEngineConsole onNotify={notify} />
          </div>
        </div>
      )}

      {/* 1-Click "Watch Together" Co-Watch Sync Modal */}
      <WatchTogetherModal
        open={showWatchTogether}
        video={current}
        elapsedSec={clipElapsedSec}
        roomCode={coWatchRoomCode}
        viewersCount={coWatchViewersCount}
        onTriggerBurst={(em) => {
          handleTriggerVlreact(em);
          broadcastCoWatchState({ burstEmoji: em });
        }}
        onNotify={notify}
        onClose={() => setShowWatchTogether(false)}
      />

      {/* Report Modal */}
      {showReport && current && (
        <div style={modalBackdropStyle}>
          <div style={modalBoxStyle}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
              Report @{current.creatorUsername}
            </h2>
            <p style={{ fontSize: 13, color: '#A8AEC2' }}>
              Flagged clips are sent directly to our Trust & Safety moderation queue.
            </p>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              style={modalInputStyle}
            >
              <option>Inappropriate or unsafe content</option>
              <option>Harassment or abusive behavior</option>
              <option>Spam or misleading metadata</option>
              <option>Copyright / IP violation</option>
            </select>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 16 }}>
              <input
                type="checkbox"
                checked={alsoBlock}
                onChange={(e) => setAlsoBlock(e.target.checked)}
              />
              Also block @{current.creatorUsername} immediately
            </label>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowReport(false)} style={secondaryBtnStyle}>
                Cancel
              </button>
              <button
                onClick={async () => {
                  const ok = await mutateFeed(
                    {
                      action: 'report',
                      targetType: 'video',
                      targetId: current.id,
                      reason: reportReason,
                      alsoBlockCreatorId: alsoBlock ? current.creatorId : undefined,
                    },
                    'Report submitted to Moderation Queue!'
                  );
                  if (ok) setShowReport(false);
                }}
                style={{ ...primaryBtnStyle, background: '#F43F5E', color: '#FFF' }}
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VLP: VibeLoop Instant Pre-Buffer (pre-warms the next 2 clips in the feed for 0ms transitions) */}
      {videos.length > 1 && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            width: 1,
            height: 1,
            opacity: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
            bottom: 0,
            left: 0,
          }}
        >
          {currentVideoReady &&
            [1, 2].map((offset) => {
              const nextVid = videos[(activeIndex + offset) % videos.length];
              if (!nextVid?.videoUrl || nextVid.id === current?.id) return null;
              return (
                <video
                  key={`vlp-${nextVid.id}`}
                  src={nextVid.videoUrl}
                  preload={offset === 1 ? 'auto' : 'metadata'}
                  muted
                  playsInline
                />
              );
            })}
        </div>
      )}

      {/* VLS: VibeLoop Sonic Hub Modal (Audio Track Discovery & 1-Click Reuse) */}
      {vlsSonicModalTrack && (
        <div
          style={modalBackdropStyle}
          onClick={() => setVlsSonicModalTrack(null)}
          role="dialog"
          aria-modal="true"
          aria-label="VLS Sonic Hub"
        >
          <div style={{ ...modalBoxStyle, maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 900, color: '#21C9B7', letterSpacing: 0.6 }}>
                  ♫ VLS · VIBELOOP SONIC HUB
                </div>
                <h2 style={{ margin: '3px 0 0', fontSize: 18, fontWeight: 900 }}>
                  {vlsSonicModalTrack.title}
                  {vlsSonicModalTrack.bpm ? ` (${vlsSonicModalTrack.bpm} BPM)` : ''}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setVlsSonicModalTrack(null)}
                style={secondaryBtnStyle}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 14, marginBottom: 14 }}>
              <button
                type="button"
                onClick={() => {
                  const tid = vlsSonicModalTrack.id;
                  setVlsSonicModalTrack(null);
                  setUploadSoundTrackId(tid);
                  setShowStudio(true);
                  notify(`🎙 Recording new clip with VLS track: ${vlsSonicModalTrack.title}`);
                }}
                style={{ ...primaryBtnStyle, flex: 1 }}
              >
                🎙 Use This VLS Track in New Clip
              </button>
              {vlsSonicModalTrack.id !== 'original' && (
                <button
                  type="button"
                  onClick={() => auditionSoundTrack(vlsSonicModalTrack.id)}
                  style={secondaryBtnStyle}
                >
                  🔊 Preview
                </button>
              )}
            </div>

            <div style={{ fontSize: 12, fontWeight: 800, color: '#A8AEC2', marginBottom: 8 }}>
              Clips using this VLS audio track:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
              {videos
                .filter(
                  (v: any) =>
                    (v.soundTrack?.id || 'original') === vlsSonicModalTrack.id ||
                    (v.soundTrack?.title || 'Original Audio') === vlsSonicModalTrack.title
                )
                .slice(0, 8)
                .map((v: any) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      const idx = videos.findIndex((item: any) => item.id === v.id);
                      if (idx >= 0) setActiveIndex(idx);
                      setVlsSonicModalTrack(null);
                    }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid #34394C',
                      background: '#10131D',
                      color: '#FAFAFA',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 700 }}>
                      @{v.creatorUsername} — {(v.caption || 'Clip').slice(0, 44)}
                    </span>
                    <span style={{ fontSize: 11, color: '#9D95FF', fontWeight: 800 }}>
                      ▶ Watch
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Zero-Clutter Mobile-Only Bottom Nav & PWA 1-Tap Install Bar (hidden completely on desktop >768px) */}
      <nav className="vl-mobile-bottom-nav" aria-label="Mobile Navigation">
        <button
          type="button"
          onClick={() => setVlView('for_you')}
          className={vlView === 'for_you' ? 'vl-mob-btn active' : 'vl-mob-btn'}
        >
          <span>▶</span>
          <span>For You</span>
        </button>
        <button
          type="button"
          onClick={() => setVlView('vl_tube')}
          className={vlView === 'vl_tube' ? 'vl-mob-btn active' : 'vl-mob-btn'}
        >
          <span>📺</span>
          <span>VL Tube</span>
        </button>
        <button
          type="button"
          onClick={() => setShowStudio(true)}
          className="vl-mob-btn vl-mob-create"
        >
          <span>＋</span>
          <span>Create</span>
        </button>
        <button
          type="button"
          onClick={() => setVlView('market')}
          className={vlView === 'market' ? 'vl-mob-btn active' : 'vl-mob-btn'}
        >
          <span>🛍️</span>
          <span>Market</span>
        </button>
        <button
          type="button"
          onClick={() => setVlView('live_hub')}
          className={vlView === 'live_hub' ? 'vl-mob-btn active' : 'vl-mob-btn'}
        >
          <span>📡</span>
          <span>LIVE</span>
        </button>
        {deferredInstallPrompt ? (
          <button
            type="button"
            onClick={async () => {
              try {
                await deferredInstallPrompt.prompt();
                const res = await deferredInstallPrompt.userChoice;
                if (res?.outcome === 'accepted') {
                  notify('📲 VibeLoop installed to your home screen!');
                }
                setDeferredInstallPrompt(null);
              } catch {}
            }}
            className="vl-mob-btn vl-mob-install"
          >
            <span>📲</span>
            <span>Install</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setVlView('explore')}
            className={vlView === 'explore' ? 'vl-mob-btn active' : 'vl-mob-btn'}
          >
            <span>🧭</span>
            <span>Explore</span>
          </button>
        )}
      </nav>

      <style>{`
        .vl-mobile-bottom-nav {
          display: none;
        }
        @media (max-width: 768px) {
          .vl-mobile-bottom-nav {
            position: fixed;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 260;
            display: flex;
            align-items: center;
            justify-content: space-around;
            padding: 6px max(6px, env(safe-area-inset-right, 0px)) calc(6px + env(safe-area-inset-bottom, 0px)) max(6px, env(safe-area-inset-left, 0px));
            background: rgba(12, 15, 24, 0.94);
            -webkit-backdrop-filter: blur(16px);
            backdrop-filter: blur(16px);
            border-top: 1px solid rgba(255, 255, 255, 0.12);
          }
          .vl-mob-btn {
            background: transparent;
            border: none;
            color: #94A3B8;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 2px;
            font-size: 10px;
            font-weight: 800;
            min-height: 44px;
            padding: 4px 6px;
            border-radius: 10px;
            cursor: pointer;
            flex: 1 1 0;
            min-width: 0;
          }
          .vl-mob-btn > span:first-child {
            font-size: 15px;
            line-height: 1;
          }
          .vl-mob-btn > span:last-child {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 100%;
          }
          .vl-mob-btn.active {
            color: #FFFFFF;
          }
          .vl-mob-create {
            background: linear-gradient(135deg, #7466F5, #21C9B7);
            color: #FFFFFF;
            padding: 4px 10px;
            border-radius: 999px;
            flex: 0 0 auto;
          }
          .vl-mob-install {
            color: #34D399;
          }
        }
      `}</style>
    </div>
  );
}

const navItemStyle = (active: boolean): React.CSSProperties => ({
  padding: '11px 14px',
  borderRadius: 12,
  border: 'none',
  textAlign: 'left',
  background: active ? 'rgba(116, 102, 245,0.14)' : 'transparent',
  color: active ? '#7466F5' : '#E4E4E7',
  fontWeight: active ? 800 : 600,
  fontSize: 14,
  cursor: 'pointer',
});

const commentActionBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#A8AEC2',
  fontSize: 11,
  fontWeight: 700,
  cursor: 'pointer',
  padding: 0,
};

const actionIconBtn: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#FFF',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 3,
  cursor: 'pointer',
  padding: 0,
  textShadow: '0 1px 4px rgba(0, 0, 0, 0.9)',
  filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.7))',
};

const miniNavBtn: React.CSSProperties = {
  width: 30,
  height: 26,
  borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.18)',
  background: 'rgba(0,0,0,0.45)',
  color: '#FFF',
  fontSize: 11,
  cursor: 'pointer',
};

const modalBackdropStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.8)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 70,
  padding: 20,
};

const modalBoxStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: 440,
  background: '#1C2030',
  border: '1px solid #34394C',
  borderRadius: 20,
  padding: 24,
};

const modalInputStyle: React.CSSProperties = {
  width: '100%',
  padding: 12,
  borderRadius: 10,
  border: '1px solid #34394C',
  background: '#10131D',
  color: '#FFF',
  fontSize: 13,
  marginBottom: 14,
  boxSizing: 'border-box',
};

const primaryBtnStyle: React.CSSProperties = {
  padding: '10px 16px',
  borderRadius: 10,
  border: 'none',
  background: '#7466F5',
  color: '#FFFFFF',
  fontWeight: 800,
  cursor: 'pointer',
};

const secondaryBtnStyle: React.CSSProperties = {
  padding: '8px 14px',
  borderRadius: 10,
  border: '1px solid #34394C',
  background: '#10131D',
  color: '#E4E4E7',
  cursor: 'pointer',
};
