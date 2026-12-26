import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { del as delBlob, list as listBlobs, put as putBlob } from '@vercel/blob';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import {
  CaptionCue,
  generateTimedCaptions,
  getSoundTrackById,
  normalizeEmail,
  normalizeUsername,
  rankEligibleFeed,
  TakeawayCardData,
  usernameKey,
  validateProfilePatch,
  validateRegistrationInput,
} from '@vibeloop/shared';
import type { VideoEffectsConfig, VideoFilterPreset } from './video-effects';
import { BAZAAR_CATALOG_VIDEOS } from './bazaar-catalog-videos';
import { OMNI_WAVE2_VIDEOS } from './omni-wave2-videos';
import { OMNI_WAVE3_VIDEOS } from './omni-wave3-videos';
import { YOUTUBE_PRODUCT_SHOWCASE_VIDEOS } from './youtube-product-showcase-videos';
import { OMNI_WAVE6_ALL_PILLARS_VIDEOS } from './omni-wave6-all-pillars-videos';
import { OMNI_WAVE7_VL_MARKET_VIDEOS } from './omni-wave7-vl-market-videos';
import { KLING_WAVE8_VL_MARKET_VIDEOS } from './kling-wave8-vl-market-videos';
import { KLING_WAVE9_VL_MARKET_VIDEOS } from './kling-wave9-vl-market-videos';
import { EATS_WAVE4_VIDEOS } from './eats-wave4-videos';
import { ORGANIC_WAVE5_VIDEOS } from './organic-wave5-videos';
import { EXCITING_CINEMA_CATALOG } from './exciting-cinema-catalog';
import { VL_TUBE_CURATED_PACK } from './vl-tube-curated-pack';
import { GLOBAL_CURRENT_MOVIES_PACK } from './global-current-movies-pack';
import { FASTSTART_VIDEO_UPGRADES } from './faststart-video-upgrades';
import {
  mongoDeleteEducationDeck,
  mongoDeleteEducationMaterial,
  mongoGetAppState,
  mongoGetEducationDeckById,
  mongoGetLiveRoomPresentation,
  mongoGetRoomClosedAt,
  mongoGetRoomMeta,
  mongoListClosedRoomIds,
  mongoListEducationDecks,
  mongoListEducationMaterials,
  mongoRegistryExportAll,
  mongoRegistryFindByEmail,
  mongoRegistryUpdateUser,
  mongoRegistryUpsertUser,
  mongoRegistryUsernameTaken,
  mongoSaveAppState,
  mongoSaveEducationDeck,
  mongoSaveEducationMaterial,
  mongoSaveLiveRoomPresentation,
  mongoSaveRoomMeta,
  mongoSetRoomClosedState,
} from './mongodb-live';

const DATA_DIR = process.env.VERCEL
  ? join(tmpdir(), 'vibeloop-data')
  : existsSync(join(process.cwd(), 'vibeloop-platform'))
  ? join(process.cwd(), 'vibeloop-platform', '.data')
  : join(process.cwd(), '.data');
export const UPLOADS_DIR = join(DATA_DIR, 'uploads');
const DB_FILE = join(DATA_DIR, 'dev-db.json');
const SESSION_SECRET = process.env.SUPABASE_JWT_SECRET || 'vibeloop-sprint2-local-hmac-secret-2026';
export const SESSION_COOKIE_NAME = 'vibeloop_session';

export interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  role: 'user' | 'moderator' | 'admin';
  status: 'active' | 'suspended' | 'pending_deletion' | 'deleted';
  emailVerified: boolean;
  verificationCode?: string;
  resetCode?: string;
  createdAt: string;
  deletedAt?: string;
}

export interface StoredProfile {
  userId: string;
  username: string;
  displayName: string;
  bio: string;
  avatarColor: string;
  avatarUrl?: string | null;
  privacy: 'public' | 'private';
  onboardingTags: string[];
  notInterestedVideoIds?: string[];
  hiddenCreatorIds?: string[];
  mutedCreatorIds?: string[];
  followersCount: number;
  followingCount: number;
  coinBalance?: number;
  updatedAt: string;
}

export interface StoredVideo {
  id: string;
  creatorId: string;
  caption: string;
  hashtags: string[];
  visibility: 'public' | 'followers_only' | 'private';
  status: 'published' | 'unpublished' | 'held_for_review' | 'removed';
  duration: number;
  videoUrl?: string | null;
  shareMp4Url?: string | null;
  shareWatermarkVersion?: number;
  shareBorderStyle?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  trimStart?: number;
  trimEnd?: number;
  coverUrl?: string | null;
  coverTimeSec?: number;
  filterPreset?: VideoFilterPreset;
  effectsConfig?: VideoEffectsConfig | null;
  textOverlay?: {
    text: string;
    style: 'pill' | 'neon' | 'outline';
    position: 'top' | 'center' | 'bottom';
    color: string;
  } | null;
  voiceoverUrl?: string | null;
  voiceoverVolume?: number;
  originalVolume?: number;
  soundTrackId?: string;
  captions?: CaptionCue[];
  duetOfVideoId?: string | null;
  duetLayout?: 'split_50_50' | 'pip_corner' | null;
  replyToComment?: {
    commentId: string;
    authorUsername: string;
    excerpt: string;
  } | null;
  broadcastMode?: 'short' | 'segment' | 'tv_broadcast';
  duetsCount?: number;
  takeawayCard?: TakeawayCardData | null;
  linkedProduct?: {
    id: string;
    title: string;
    priceUsd: number;
    imageUrl: string;
    ctaText?: string;
    brand?: string;
    sku?: string;
    buyUrl?: string;
  } | null;
  hue1: number;
  hue2: number;
  viewsCount: number;
  completionRate: number;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  sharesCount: number;
  publishedAt: string;
}

export interface StoredDraft {
  id: string;
  creatorId: string;
  caption: string;
  spokenTranscript: string;
  visibility: 'public' | 'followers_only' | 'private';
  broadcastMode: 'short' | 'segment' | 'tv_broadcast';
  duration: number;
  videoUrl: string;
  mimeType?: string | null;
  sizeBytes?: number | null;
  trimStart: number;
  trimEnd: number;
  coverUrl?: string | null;
  coverTimeSec?: number;
  filterPreset?: VideoFilterPreset;
  effectsConfig?: VideoEffectsConfig | null;
  textOverlay?: {
    text: string;
    style: 'pill' | 'neon' | 'outline';
    position: 'top' | 'center' | 'bottom';
    color: string;
  } | null;
  voiceoverUrl?: string | null;
  voiceoverVolume?: number;
  originalVolume?: number;
  soundTrackId?: string;
  takeawayCard?: TakeawayCardData | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredPlaylist {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  videoIds: string[];
  visibility: 'public' | 'private';
  createdAt: string;
  updatedAt: string;
}

export const PODCAST_CATEGORIES = [
  'Tech & AI',
  'News & Politics',
  'Culture & Music',
  'Business & Startups',
  'Education',
  'Comedy & Lifestyle',
] as const;

export type PodcastCategory = (typeof PODCAST_CATEGORIES)[number];

export interface StoredPodcastChapter {
  timeSec: number;
  title: string;
}

export interface StoredPodcastComment {
  id: string;
  authorId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarColor: string;
  body: string;
  createdAt: string;
}

export interface StoredPodcastEpisode {
  id: string;
  creatorId: string;
  creatorUsername: string;
  creatorDisplayName: string;
  creatorAvatarColor: string;
  creatorAvatarUrl?: string | null;
  showTitle: string;
  episodeNumber: number;
  title: string;
  description: string;
  category: PodcastCategory;
  mediaKind: 'audio' | 'video';
  mediaUrl?: string | null;
  shareMp4Url?: string | null;
  shareSizeBytes?: number | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  coverUrl?: string | null;
  accentHue: number;
  durationSec: number;
  chapters: StoredPodcastChapter[];
  playsCount: number;
  likesCount: number;
  likedByUserIds: string[];
  comments: StoredPodcastComment[];
  publishedAt: string;
  updatedAt: string;
}

export type InviteKind =
  | 'platform_join'
  | 'live_tv_guest'
  | 'live_tv_watch'
  | 'video_watch'
  | 'podcast_episode';

export type InviteTemplateTone = 'vip_invite' | 'press_briefing' | 'creator_collab';

export type EmailProviderType =
  | 'gmail_smtp'
  | 'custom_smtp'
  | 'resend'
  | 'sendgrid'
  | 'brevo'
  | 'webhook';

export interface StoredEmailProviderSettings {
  ownerId: string;
  provider: EmailProviderType;
  apiKey: string;
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  webhookUrl?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  updatedAt: string;
}

export interface StoredEmailInvite {
  id: string;
  code: string;
  batchId: string;
  senderId: string | null;
  senderUsername: string;
  senderDisplayName: string;
  senderAvatarColor: string;
  senderEmail?: string | null;
  recipientEmail?: string | null;
  recipientName?: string | null;
  inviteKind: InviteKind;
  templateTone: InviteTemplateTone;
  subject: string;
  headline: string;
  personalMessage: string;
  targetPath: string;
  targetLabel: string;
  entityId?: string | null;
  coverImageUrl?: string | null;
  deliveryChannel: 'copied_rich' | 'copied_text' | 'mail_client' | 'sent_api' | 'created';
  providerUsed?: string | null;
  providerMessageId?: string | null;
  providerEvent?: string | null;
  deliveryError?: string | null;
  status: 'sent' | 'opened' | 'rsvp_yes' | 'accepted' | 'revoked';
  opensCount: number;
  firstOpenedAt?: string | null;
  rsvpName?: string | null;
  rsvpEmail?: string | null;
  rsvpNote?: string | null;
  rsvpAt?: string | null;
  acceptedByUserId?: string | null;
  acceptedByUsername?: string | null;
  acceptedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SlideThemeId = 'expedite_dark' | 'academic_slate' | 'clean_white' | 'chalkboard';

export interface SlideItem {
  id: string;
  index: number;
  kind: 'image' | 'composed' | 'whiteboard';
  title: string;
  subtitle?: string;
  badge?: string;
  bullets?: string[];
  notes?: string;
  imageUrl?: string | null;
  codeOrFormula?: string;
}

export interface StoredSlideDeck {
  id: string;
  roomId?: string | null;
  ownerId?: string | null;
  ownerName: string;
  title: string;
  sourceKind: 'pdf' | 'pptx' | 'images' | 'builder';
  sourceFileUrl?: string | null;
  sourceFileName?: string | null;
  allowDownload: boolean;
  theme: SlideThemeId;
  slides: SlideItem[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredEducationMaterial {
  id: string;
  roomId: string;
  ownerId?: string | null;
  uploadedBy: string;
  title: string;
  description?: string;
  category: 'slide_deck' | 'study_guide' | 'worksheet' | 'dataset' | 'reference_link';
  fileUrl: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface AnnotationStrokePoint {
  x: number; // Normalized 0..1 relative to slide rect
  y: number; // Normalized 0..1 relative to slide rect
}

export interface AnnotationStroke {
  id: string;
  tool: 'pen' | 'highlighter';
  color: string;
  width: number;
  points: AnnotationStrokePoint[];
}

export type SlideLayoutMode = 'slide_cinema' | 'slide_fullscreen' | 'screen_news_desk';
export type SlideViewFitMode = 'auto' | 'fit_width' | 'contain';

export interface LiveRoomPresentationState {
  roomId: string;
  presentingActive: boolean;
  allowGuestPresent: boolean;
  presenterRole: 'host' | 'guest';
  presenterName: string;
  activeDeck: StoredSlideDeck | null;
  currentSlideIndex: number;
  slideLayoutMode: SlideLayoutMode;
  viewFitMode?: SlideViewFitMode;
  zoom?: number;
  panX?: number;
  panY?: number;
  strokesBySlide: Record<number, AnnotationStroke[]>;
  updatedAt: string;
}

export interface DevDatabase {
  users: StoredUser[];
  profiles: StoredProfile[];
  videos: StoredVideo[];
  prunedUnavailableVideoIds?: string[];
  drafts?: StoredDraft[];
  playlists?: StoredPlaylist[];
  podcastEpisodes?: StoredPodcastEpisode[];
  emailInvites?: StoredEmailInvite[];
  emailSettings?: Record<string, StoredEmailProviderSettings>;
  follows: Array<{ followerId: string; followedId: string }>;
  likes: Array<{ userId: string; videoId: string }>;
  bookmarks: Array<{ userId: string; videoId: string }>;
  comments: Array<{
    id: string;
    videoId: string;
    authorId: string;
    authorUsername?: string;
    authorDisplayName?: string;
    authorAvatarColor?: string;
    authorAvatarUrl?: string | null;
    parentId?: string | null;
    body: string;
    slideBadge?: string | null;
    likesCount?: number;
    likedBy?: string[];
    status?: 'visible' | 'removed';
    createdAt: string;
  }>;
  notifications?: Array<{
    id: string;
    recipientId: string;
    actorId: string | null;
    type: 'like' | 'comment' | 'reply' | 'mention' | 'follow' | 'tip' | 'duet' | 'moderation_notice';
    entityId?: string;
    message: string;
    readAt?: string | null;
    createdAt: string;
  }>;
  tips?: Array<{
    id: string;
    senderId: string;
    recipientId: string;
    videoId?: string;
    tierId: string;
    coins: number;
    note?: string;
    createdAt: string;
  }>;
  blocks: Array<{ blockerId: string; blockedId: string }>;
  reports: Array<{
    id: string;
    reporterId: string;
    targetType: 'video' | 'comment' | 'user';
    targetId: string;
    reason: string;
    status: 'open' | 'resolved_removed' | 'resolved_restricted' | 'dismissed';
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    actorId: string;
    actorHandle: string;
    action: string;
    resourceType: string;
    resourceId: string;
    reason: string;
    createdAt: string;
  }>;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  return derived.length === keyBuf.length && timingSafeEqual(derived, keyBuf);
}

export interface SessionClaims {
  sid: string;
  iat: number;
  sub: string;
  role: string;
  email?: string;
  username?: string;
  displayName?: string;
  avatarColor?: string;
}

const localRevokedSessionIds = new Set<string>();

export function createSessionToken(
  userId: string,
  role: string,
  meta?: {
    email?: string;
    username?: string;
    displayName?: string;
    avatarColor?: string;
    sid?: string;
  }
): string {
  const iat = Date.now();
  const exp = iat + 7 * 24 * 60 * 60 * 1000; // 7-day session expiration (AUTH-02)
  const sid = meta?.sid || `sess_${randomUUID()}_${randomBytes(16).toString('hex')}`;
  const payload = Buffer.from(
    JSON.stringify({
      sid,
      iat,
      sub: userId,
      role,
      email: meta?.email,
      username: meta?.username,
      displayName: meta?.displayName,
      avatarColor: meta?.avatarColor,
      exp,
    })
  ).toString('base64url');
  const sig = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function createSignedPayload(data: Record<string, any>, ttlMs = 30 * 60 * 1000): string {
  const payload = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + ttlMs })).toString('base64url');
  const sig = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySignedPayload<T = any>(token?: string | null): T | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export function verifySessionToken(token?: string | null): SessionClaims | null {
  const parsed = verifySignedPayload<any>(token);
  if (!parsed?.sub) return null;
  const sid =
    typeof parsed.sid === 'string' && parsed.sid
      ? parsed.sid
      : `legacy_${createHmac('sha256', SESSION_SECRET).update(String(token)).digest('hex').slice(0, 24)}`;
  if (localRevokedSessionIds.has(sid)) return null;
  return {
    sid,
    iat: Number(parsed.iat || 0),
    sub: parsed.sub,
    role: parsed.role || 'user',
    email: parsed.email,
    username: parsed.username,
    displayName: parsed.displayName,
    avatarColor: parsed.avatarColor,
  };
}

/**
 * Ensures an HMAC-authenticated user & profile exist on the current serverless worker instance,
 * strictly isolated by unique `session.sub` so two users can never share or collide on an account.
 */
export function ensureSessionAccount(
  db: DevDatabase,
  session?: SessionClaims | null
): { user: StoredUser; profile: StoredProfile } | null {
  if (!session?.sub) return null;
  let user = db.users.find((u) => u.id === session.sub);
  let profile = db.profiles.find((p) => p.userId === session.sub);
  const now = new Date().toISOString();
  let mutated = false;

  if (!user) {
    const candidateEmail = session.email
      ? normalizeEmail(session.email)
      : `creator-${session.sub.slice(0, 8)}@vibeloop.app`;
    const emailTakenByOther = db.users.some(
      (u) => u.id !== session.sub && normalizeEmail(u.email) === candidateEmail
    );
    user = {
      id: session.sub,
      email: emailTakenByOther
        ? `user-${session.sub.slice(0, 12)}@vibeloop.app`
        : candidateEmail,
      passwordHash: '',
      role: session.role === 'admin' || session.role === 'moderator' ? session.role : 'user',
      status: 'active',
      emailVerified: true,
      createdAt: now,
    };
    db.users.push(user);
    mutated = true;
  }

  if (!profile) {
    const baseHandle =
      session.username ||
      (user.email ? user.email.split('@')[0].replace(/[^a-zA-Z0-9_.]/g, '') : '') ||
      `creator_${session.sub.slice(0, 6)}`;
    let safeHandle = baseHandle.slice(0, 28) || `creator_${session.sub.slice(0, 6)}`;
    if (
      db.profiles.some(
        (p) => p.userId !== session.sub && p.username.toLowerCase() === safeHandle.toLowerCase()
      )
    ) {
      safeHandle = `${safeHandle.slice(0, 22)}_${session.sub.slice(0, 5)}`;
    }
    profile = {
      userId: session.sub,
      username: safeHandle,
      displayName: session.displayName || safeHandle || 'Creator',
      bio: '',
      avatarColor: session.avatarColor || '#7466F5',
      privacy: 'public',
      onboardingTags: ['design', 'microlearning', 'filmmaking'],
      followersCount: 0,
      followingCount: 0,
      coinBalance: 1500,
      updatedAt: now,
    };
    db.profiles.push(profile);
    mutated = true;
  }

  if (mutated) {
    try {
      writeDb(db);
    } catch {}
  }

  if (user.status !== 'active') return null;
  return { user, profile };
}

function createInitialSeed(): DevDatabase {
  const uAdmin = '00000000-0000-4000-8000-000000000001';
  const uAlex = '00000000-0000-4000-8000-000000000002';
  const uMaya = '00000000-0000-4000-8000-000000000003';
  const uNora = '00000000-0000-4000-8000-000000000004';
  const uKenji = '00000000-0000-4000-8000-000000000005';
  const now = new Date().toISOString();

  return {
    users: [
      {
        id: uAdmin,
        email: 'admin@vibeloop.app',
        passwordHash: hashPassword('AdminPass99'),
        role: 'admin',
        status: 'active',
        emailVerified: true,
        createdAt: now,
      },
      {
        id: uAlex,
        email: 'alex@vibeloop.app',
        passwordHash: hashPassword('CreatorPass99'),
        role: 'user',
        status: 'active',
        emailVerified: true,
        createdAt: now,
      },
      {
        id: uMaya,
        email: 'maya@vibeloop.app',
        passwordHash: hashPassword('CreatorPass99'),
        role: 'user',
        status: 'active',
        emailVerified: true,
        createdAt: now,
      },
      {
        id: uNora,
        email: 'nora@vibeloop.app',
        passwordHash: hashPassword('CreatorPass99'),
        role: 'user',
        status: 'active',
        emailVerified: true,
        createdAt: now,
      },
      {
        id: uKenji,
        email: 'kenji@vibeloop.app',
        passwordHash: hashPassword('CreatorPass99'),
        role: 'user',
        status: 'active',
        emailVerified: true,
        createdAt: now,
      },
    ],
    profiles: [
      {
        userId: uAdmin,
        username: 'staff_admin',
        displayName: 'VibeLoop Trust & Safety',
        bio: 'Platform operations & community safety moderator.',
        avatarColor: '#A3E635',
        avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=180&q=80',
        privacy: 'public',
        onboardingTags: ['microlearning', 'design', 'filmmaking'],
        followersCount: 0,
        followingCount: 0,
        updatedAt: now,
      },
      {
        userId: uAlex,
        username: 'alex_builds',
        displayName: 'Alex Rivera',
        bio: 'Building short-form creative tech & community stories.',
        avatarColor: '#A3E635',
        avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
        privacy: 'public',
        onboardingTags: ['design', 'microlearning', 'filmmaking', 'culinary'],
        followersCount: 0,
        followingCount: 0,
        updatedAt: now,
      },
      {
        userId: uMaya,
        username: 'maya_motion',
        displayName: 'Maya Lin',
        bio: 'Cinematographer • 60s lighting & storytelling lessons.',
        avatarColor: '#22D3EE',
        avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
        privacy: 'public',
        onboardingTags: ['filmmaking', 'cinematic'],
        followersCount: 0,
        followingCount: 0,
        updatedAt: now,
      },
      {
        userId: uNora,
        username: 'studio_nora',
        displayName: 'Nora Vance',
        bio: 'Product Designer sharing bite-sized UI/UX teardowns.',
        avatarColor: '#8B5CF6',
        avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
        privacy: 'public',
        onboardingTags: ['design', 'microlearning'],
        followersCount: 0,
        followingCount: 0,
        updatedAt: now,
      },
      {
        userId: uKenji,
        username: 'chef_kenji',
        displayName: 'Kenji Sato',
        bio: '45-second weeknight pantry meals & knife skills.',
        avatarColor: '#F43F5E',
        avatarUrl: 'https://images.unsplash.com/photo-1507591064344-4c6ce005b128?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
        privacy: 'public',
        onboardingTags: ['culinary', 'microlearning'],
        followersCount: 0,
        followingCount: 0,
        updatedAt: now,
      },
    ],
    videos: [
      {
        id: 'vid-101',
        creatorId: uMaya,
        caption: '3 smartphone lighting tricks that instantly upgrade your 9:16 clips #filmmaking #behindthescenes',
        hashtags: ['filmmaking', 'behindthescenes'],
        visibility: 'public',
        status: 'published',
        duration: 38,
        hue1: 198,
        hue2: 278,
        viewsCount: 0,
        completionRate: 0,
        likesCount: 0,
        commentsCount: 2,
        bookmarksCount: 0,
        sharesCount: 0,
        publishedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
      },
      {
        id: 'vid-102',
        creatorId: uKenji,
        caption: 'Crispy 45-second chili garlic noodles from pantry staples #culinary #microlearning',
        hashtags: ['culinary', 'microlearning'],
        visibility: 'public',
        status: 'published',
        duration: 45,
        hue1: 16,
        hue2: 342,
        viewsCount: 0,
        completionRate: 0,
        likesCount: 0,
        commentsCount: 0,
        bookmarksCount: 0,
        sharesCount: 0,
        publishedAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
      },
      {
        id: 'vid-103',
        creatorId: uNora,
        caption: 'Designing thumb-friendly mobile navigation in under 60 seconds #design #microlearning',
        hashtags: ['design', 'microlearning'],
        visibility: 'public',
        status: 'published',
        duration: 52,
        hue1: 152,
        hue2: 215,
        viewsCount: 0,
        completionRate: 0,
        likesCount: 0,
        commentsCount: 0,
        bookmarksCount: 0,
        sharesCount: 0,
        publishedAt: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
      },
    ],
    follows: [
      { followerId: uAlex, followedId: uMaya },
      { followerId: uAlex, followedId: uNora },
    ],
    likes: [{ userId: uAlex, videoId: 'vid-102' }],
    bookmarks: [{ userId: uAlex, videoId: 'vid-101' }],
    comments: [
      {
        id: 'c-1',
        videoId: 'vid-101',
        authorId: uNora,
        body: 'Bouncing a desk lamp off a white wall works every single time!',
        createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
      },
      {
        id: 'c-2',
        videoId: 'vid-101',
        authorId: uMaya,
        body: '100% — soft diffused key light with zero gear budget.',
        createdAt: new Date(Date.now() - 1800 * 1000).toISOString(),
      },
    ],
    blocks: [],
    reports: [
      {
        id: 'rep-901',
        reporterId: uNora,
        targetType: 'video',
        targetId: 'vid-102',
        reason: 'Automated check: verify recipe safety disclaimer',
        status: 'open',
        createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      },
    ],
    auditLogs: [
      {
        id: 'aud-1',
        actorId: uAdmin,
        actorHandle: '@staff_admin',
        action: 'approve',
        resourceType: 'video',
        resourceId: 'vid-101',
        reason: 'Initial creator seed verification passed',
        createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
      },
    ],
  };
}

const REAL_HUMAN_COMMUNITY_ROSTER: Array<{
  userId: string;
  username: string;
  displayName: string;
  bio: string;
  avatarColor: string;
  avatarUrl: string;
}> = [
  {
    userId: '00000000-0000-4000-8000-000000000101',
    username: 'kwame_mensah',
    displayName: 'Kwame Mensah',
    bio: 'Accra & NYC tech founder reviewing everyday gadgets.',
    avatarColor: '#21C9B7',
    avatarUrl: 'https://images.unsplash.com/photo-1531384441138-2736e62e0919?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000102',
    username: 'amara.okafor',
    displayName: 'Amara Okafor',
    bio: 'Clean skincare, wellness routines & home living.',
    avatarColor: '#EC4899',
    avatarUrl: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000103',
    username: 'david_chen',
    displayName: 'David Chen',
    bio: 'Desk setups, cameras & creative workflow gear.',
    avatarColor: '#38BDF8',
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000104',
    username: 'elena.rossi',
    displayName: 'Elena Rossi',
    bio: 'Mediterranean pantry staples & home espresso.',
    avatarColor: '#F59E0B',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000105',
    username: 'marcus_cole',
    displayName: 'Marcus Cole',
    bio: 'Audio engineer, vinyl collector & travel carry.',
    avatarColor: '#10B981',
    avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000106',
    username: 'sophia.bennett',
    displayName: 'Sophia Bennett',
    bio: 'Weekend travel bags, books & outdoor runs.',
    avatarColor: '#8B5CF6',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000107',
    username: 'kofi_asante',
    displayName: 'Kofi Asante',
    bio: 'Fitness nutrition, morning runs & recovery.',
    avatarColor: '#22D3EE',
    avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000108',
    username: 'nia.williams',
    displayName: 'Nia Williams',
    bio: 'Natural hair care, botanical teas & cozy spaces.',
    avatarColor: '#F43F5E',
    avatarUrl: 'https://images.unsplash.com/photo-1534751516642-a1af1ef26a56?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000109',
    username: 'lucas_silva',
    displayName: 'Lucas Silva',
    bio: 'Specialty coffee roasts & outdoor photography.',
    avatarColor: '#A3E635',
    avatarUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000110',
    username: 'priya.patel',
    displayName: 'Priya Patel',
    bio: 'Holistic nutritionist & organic market finds.',
    avatarColor: '#EC4899',
    avatarUrl: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000111',
    username: 'daniel_osei',
    displayName: 'Daniel Osei',
    bio: 'Smart home lighting, productivity & architecture.',
    avatarColor: '#21C9B7',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000112',
    username: 'hannah.brooks',
    displayName: 'Hannah Brooks',
    bio: 'Minimalist kitchenware & sourdough baking.',
    avatarColor: '#F59E0B',
    avatarUrl: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000113',
    username: 'omar_hassan',
    displayName: 'Omar Hassan',
    bio: 'Street food tours, spices & family recipes.',
    avatarColor: '#7466F5',
    avatarUrl: 'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000114',
    username: 'chloe.dubois',
    displayName: 'Chloe Dubois',
    bio: 'Interior styling, ceramics & sustainable fashion.',
    avatarColor: '#8B5CF6',
    avatarUrl: 'https://images.unsplash.com/photo-1554151228-14d9def656e4?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000115',
    username: 'samuel_boateng',
    displayName: 'Samuel Boateng',
    bio: 'Live music producer & studio gear reviews.',
    avatarColor: '#10B981',
    avatarUrl: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000116',
    username: 'grace.kim',
    displayName: 'Grace Kim',
    bio: 'Matcha rituals, stationery & daily vlogs.',
    avatarColor: '#22D3EE',
    avatarUrl: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000117',
    username: 'mateo_vargas',
    displayName: 'Mateo Vargas',
    bio: 'Trail running, camping gear & documentary film.',
    avatarColor: '#F43F5E',
    avatarUrl: 'https://images.unsplash.com/photo-1542909168-82c3e7fdca5c?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000118',
    username: 'amina.diallo',
    displayName: 'Amina Diallo',
    bio: 'Artisan textiles, shea botanicals & design.',
    avatarColor: '#EC4899',
    avatarUrl: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000119',
    username: 'ethan_walker',
    displayName: 'Ethan Walker',
    bio: 'Everyday carry, leather goods & woodworking.',
    avatarColor: '#38BDF8',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
  {
    userId: '00000000-0000-4000-8000-000000000120',
    username: 'zara.osei',
    displayName: 'Zara Osei',
    bio: 'Plant-based chef, herbal wellness & books.',
    avatarColor: '#A3E635',
    avatarUrl: 'https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  },
];

// Stylized neon/monochrome portraits that looked AI-generated and must always be upgraded to real daylight human photos
const RETIRED_SYNTHETIC_LOOK_PHOTO_IDS = [
  '1534528741775-53994a69daeb',
  '1517841905240-472988babdf9',
  '1539571696357-5a69c17a67c6',
  '1524504388940-b1c1722653e1',
];

function isRetiredSyntheticLookAvatar(url?: string | null): boolean {
  if (!url) return true;
  if (url.includes('w=180') || url.includes('w=256')) return true;
  return RETIRED_SYNTHETIC_LOOK_PHOTO_IDS.some((id) => url.includes(id));
}

function getDefaultCreatorAvatarUrl(username: string): string {
  const key = String(username || 'creator').toLowerCase().replace(/^@/, '');
  const rosterHit = REAL_HUMAN_COMMUNITY_ROSTER.find((r) => r.username.toLowerCase() === key);
  if (rosterHit) return rosterHit.avatarUrl;
  const CURATED_AVATARS: Record<string, string> = {
    kasiedu: 'https://images.unsplash.com/photo-1552058544-f2b08422138a?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    maya_motion: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    studio_nora: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    chef_kenji: 'https://images.unsplash.com/photo-1507591064344-4c6ce005b128?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    alex_builds: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    staff_admin: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    dr_kwame_ai: 'https://images.unsplash.com/photo-1531384441138-2736e62e0919?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    david_cloudops: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    elena_finlab: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    marcus_sound: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    zara_architect: 'https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    jordan_kicks: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    sofia_style: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    bazaar_official: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
    sphera_bazaar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
  };
  if (CURATED_AVATARS[key]) return CURATED_AVATARS[key];
  const PORTRAIT_POOL = REAL_HUMAN_COMMUNITY_ROSTER.map((r) => r.avatarUrl);
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return PORTRAIT_POOL[hash % PORTRAIT_POOL.length];
}

function getDefaultCreatorAvatarColor(username: string, existing?: string | null): string {
  if (existing && existing.trim() && existing !== '#1C2030') return existing;
  const COLORS = ['#21C9B7', '#7466F5', '#F43F5E', '#A3E635', '#22D3EE', '#F59E0B', '#EC4899', '#8B5CF6'];
  let hash = 0;
  const key = String(username || 'creator').toLowerCase();
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 33 + key.charCodeAt(i)) >>> 0;
  }
  return COLORS[hash % COLORS.length];
}

function isSyntheticStressTestEntry(username?: string | null, caption?: string | null): boolean {
  const u = String(username || '').trim();
  const c = String(caption || '').trim();
  if (/^st_\d+/i.test(u) || /^stress_test/i.test(u)) return true;
  if (/^stress\s+\d+$/i.test(c)) return true;
  return false;
}

function normalizeLoadedDb(parsed: DevDatabase): DevDatabase {
  if (!Array.isArray(parsed.notifications)) {
    parsed.notifications = [];
  }
  if (!Array.isArray(parsed.tips)) {
    parsed.tips = [];
  }
  if (!Array.isArray(parsed.drafts)) {
    parsed.drafts = [];
  }
  if (!Array.isArray(parsed.playlists)) {
    parsed.playlists = [];
  }

  // Filter out automated synthetic stress-test accounts (`@st_37894_*`, caption `"stress 37894"`) so they don't pollute the creator ring strip
  const stressUserIds = new Set<string>();
  for (const p of parsed.profiles) {
    if (isSyntheticStressTestEntry(p.username, null)) {
      stressUserIds.add(p.userId);
    }
  }
  if (stressUserIds.size > 0 || parsed.videos.some((v) => isSyntheticStressTestEntry(null, v.caption))) {
    parsed.videos = parsed.videos.filter(
      (v) => !stressUserIds.has(v.creatorId) && !isSyntheticStressTestEntry(null, v.caption)
    );
  }

  // Ensure all 20 diverse real-human community creators exist in users & profiles
  const nowIso = new Date().toISOString();
  const existingUserIds = new Set(parsed.users.map((u) => u.id));
  const existingProfileUserIds = new Set(parsed.profiles.map((p) => p.userId));
  for (const member of REAL_HUMAN_COMMUNITY_ROSTER) {
    if (!existingUserIds.has(member.userId)) {
      parsed.users.push({
        id: member.userId,
        email: `${member.username.replace(/[^a-z0-9]/gi, '.')}@vibeloop.app`,
        passwordHash: '',
        role: 'user',
        status: 'active',
        emailVerified: true,
        createdAt: nowIso,
      });
      existingUserIds.add(member.userId);
    }
    if (!existingProfileUserIds.has(member.userId)) {
      parsed.profiles.push({
        userId: member.userId,
        username: member.username,
        displayName: member.displayName,
        bio: member.bio,
        avatarColor: member.avatarColor,
        avatarUrl: member.avatarUrl,
        coinBalance: 1500,
        privacy: 'public',
        onboardingTags: ['community', 'lifestyle'],
        followersCount: 420,
        followingCount: 68,
        updatedAt: nowIso,
      });
      existingProfileUserIds.add(member.userId);
    }
  }

  for (const p of parsed.profiles) {
    if (typeof p.coinBalance !== 'number') {
      p.coinBalance = 1500;
    }
    if (isRetiredSyntheticLookAvatar(p.avatarUrl)) {
      p.avatarUrl = getDefaultCreatorAvatarUrl(p.username);
    }
    p.avatarColor = getDefaultCreatorAvatarColor(p.username, p.avatarColor);
    if (!Array.isArray(p.notInterestedVideoIds)) p.notInterestedVideoIds = [];
    if (!Array.isArray(p.hiddenCreatorIds)) p.hiddenCreatorIds = [];
    if (!Array.isArray(p.mutedCreatorIds)) p.mutedCreatorIds = [];
  }

  // Upgrade legacy bokeh/placeholder/missing-URL clips to real 720p HD MP4 video streams
  const LEGACY_VIDEO_UPGRADES: Record<
    string,
    { videoUrl: string; coverUrl: string; caption?: string; hashtags?: string[]; duration?: number }
  > = {
    'vid-sample-1171': {
      videoUrl: 'https://assets.mixkit.co/videos/40031/40031-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=640&q=80',
      caption: 'Neon Studio Choreography & RGB Key-Light Framing ✨ #filmmaking #music #dance #design',
      hashtags: ['filmmaking', 'music', 'dance', 'design'],
      duration: 28,
    },
    'vid-101': {
      videoUrl: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=640&q=80',
      caption: 'Sintel — Official Open Movie HD Cinema Trailer & 3-Point Lighting Breakdown 🎬 #filmmaking #cinematic #behindthescenes',
      hashtags: ['filmmaking', 'cinematic', 'behindthescenes'],
      duration: 52,
    },
    'vid-102': {
      videoUrl: 'https://assets.mixkit.co/videos/42466/42466-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=640&q=80',
      caption: 'Executive Chef Gourmet Plating & Crispy 45-Second Chili Garlic Noodles 🍳 #culinary #food #chef #microlearning',
      hashtags: ['culinary', 'food', 'chef', 'microlearning'],
      duration: 32,
    },
    'vid-103': {
      videoUrl: 'https://assets.mixkit.co/videos/308/308-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=640&q=80',
      caption: 'Designing Thumb-Friendly Mobile Interfaces & Full-Stack AI Coding Flow 💻 #design #tech #ai #microlearning',
      hashtags: ['design', 'tech', 'ai', 'microlearning'],
      duration: 30,
    },
    'vid-sample-34563': {
      videoUrl: 'https://assets.mixkit.co/videos/4344/4344-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=640&q=80',
      caption: 'Live DJ Festival Set & Spatial Audio Mastering at Midnight 🎧 #music #audio #dj #nightlife',
      hashtags: ['music', 'audio', 'dj', 'nightlife'],
      duration: 26,
    },
    'vid-sample-4881': {
      videoUrl: 'https://assets.mixkit.co/videos/43548/43548-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1517649763962-0c623266013b?auto=format&fit=crop&w=640&q=80',
      caption: 'Explosive Court Crossover & 60fps Basketball Footwork Breakdown 🏀 #sports #basketball #athlete #training',
      hashtags: ['sports', 'basketball', 'athlete', 'training'],
      duration: 24,
    },
    'vid-sample-1166': {
      videoUrl: 'https://assets.mixkit.co/videos/44472/44472-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=640&q=80',
      caption: 'Golden Hour Coastal Adventure & Sunset Travel B-Roll 🌊 #travel #ocean #dailylife #cinematic',
      hashtags: ['travel', 'ocean', 'dailylife', 'cinematic'],
      duration: 25,
    },
    'vid-sample-4120': {
      videoUrl: 'https://media.w3.org/2010/05/bunny/trailer.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=640&q=80',
      caption: 'Big Buck Bunny — Open Studio Animation & Comedy Short 🐰😂 #comedy #animation #funny #filmmaking',
      hashtags: ['comedy', 'animation', 'funny', 'filmmaking'],
      duration: 33,
    },
    'vid-726': {
      videoUrl: 'https://assets.mixkit.co/videos/34487/34487-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=640&q=80',
    },
  };

  for (const v of parsed.videos) {
    const upg = LEGACY_VIDEO_UPGRADES[v.id];
    if (upg) {
      v.videoUrl = upg.videoUrl;
      v.coverUrl = upg.coverUrl;
      if (upg.caption) v.caption = upg.caption;
      if (upg.hashtags) v.hashtags = upg.hashtags;
      if (upg.duration) v.duration = upg.duration;
    } else if (!v.videoUrl) {
      v.videoUrl = 'https://assets.mixkit.co/videos/41576/41576-720.mp4';
    }
  }

  // Ensure curated starter showcase videos exist so For You & Explore always play rich, real HD videos out of the box
  const uAlex = parsed.users.find((u) => u.email === 'alex@vibeloop.app')?.id || '00000000-0000-4000-8000-000000000002';
  const uMaya = parsed.users.find((u) => u.email === 'maya@vibeloop.app')?.id || '00000000-0000-4000-8000-000000000003';
  const uNora = parsed.users.find((u) => u.email === 'nora@vibeloop.app')?.id || '00000000-0000-4000-8000-000000000004';
  const uKenji = parsed.users.find((u) => u.email === 'kenji@vibeloop.app')?.id || '00000000-0000-4000-8000-000000000005';
  const diverseCreatorPool: string[] = [
    uAlex,
    uMaya,
    uNora,
    uKenji,
    ...REAL_HUMAN_COMMUNITY_ROSTER.map((r) => r.userId),
  ];

  const STARTER_SHOWCASE_VIDEOS: Array< Partial<StoredVideo> & { id: string; creatorId: string; caption: string; videoUrl: string } > = [
    // 1. High-Energy Music, Dance & Street Culture
    {
      id: 'vid-starter-01',
      creatorId: uMaya,
      caption: 'Afrobeats & Neon Studio Dance Challenge — Full 30s Choreography 🔥💃 #dance #music #afrobeats #viral',
      hashtags: ['dance', 'music', 'afrobeats', 'viral'],
      videoUrl: 'https://assets.mixkit.co/videos/40031/40031-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=640&q=80',
      duration: 28,
      hue1: 315,
      hue2: 245,
      viewsCount: 14820,
      completionRate: 0.96,
      likesCount: 4842,
      bookmarksCount: 912,
      sharesCount: 495,
      soundTrackId: 'trk-cyber',
    },
    {
      id: 'vid-starter-02',
      creatorId: uNora,
      caption: 'Live Midnight DJ Drop & Crowd Bass Reaction in the Club 🎧🔊 #music #dj #nightlife #audio',
      hashtags: ['music', 'dj', 'nightlife', 'audio'],
      videoUrl: 'https://assets.mixkit.co/videos/4344/4344-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=640&q=80',
      duration: 28,
      hue1: 268,
      hue2: 198,
      viewsCount: 9910,
      completionRate: 0.94,
      likesCount: 3540,
      bookmarksCount: 728,
      sharesCount: 342,
      soundTrackId: 'trk-cyber',
    },
    {
      id: 'vid-starter-03',
      creatorId: uMaya,
      caption: 'Freestyle Street Dance Cypher under City Lights ⚡🕺 #dance #streetculture #hiphop #music',
      hashtags: ['dance', 'streetculture', 'hiphop', 'music'],
      videoUrl: 'https://assets.mixkit.co/videos/40032/40032-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=640&q=80',
      duration: 26,
      hue1: 285,
      hue2: 210,
      viewsCount: 8420,
      completionRate: 0.93,
      likesCount: 2980,
      bookmarksCount: 640,
      sharesCount: 290,
      soundTrackId: 'trk-cyber',
    },

    // 2. Comedy Sketches, Relatable POVs & Street Interviews
    {
      id: 'vid-starter-04',
      creatorId: uAlex,
      caption: 'Street Trivia Challenge: Name 3 Countries in 5 Seconds to Win $50! 🎤😂 #comedy #streetinterview #trivia #viral',
      hashtags: ['comedy', 'streetinterview', 'trivia', 'viral'],
      videoUrl: 'https://assets.mixkit.co/videos/48883/48883-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=640&q=80',
      duration: 29,
      hue1: 38,
      hue2: 330,
      viewsCount: 19240,
      completionRate: 0.97,
      likesCount: 6420,
      bookmarksCount: 1240,
      sharesCount: 820,
      soundTrackId: 'trk-lofi',
    },
    {
      id: 'vid-starter-05',
      creatorId: uNora,
      caption: 'POV: When the client asks for "one tiny change" at 4:59 PM on Friday 😭💻 #comedy #pov #worklife #funny',
      hashtags: ['comedy', 'pov', 'worklife', 'funny'],
      videoUrl: 'https://assets.mixkit.co/videos/48884/48884-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=640&q=80',
      duration: 27,
      hue1: 42,
      hue2: 315,
      viewsCount: 12650,
      completionRate: 0.95,
      likesCount: 4190,
      bookmarksCount: 880,
      sharesCount: 510,
      soundTrackId: 'trk-lofi',
    },
    {
      id: 'vid-starter-06',
      creatorId: uNora,
      caption: '🐰 Big Buck Bunny (Full 9:57 Uncut Open Studio Animated Comedy Feature) 😂🎬 #comedy #animation #shortmovie #cinema #movies',
      hashtags: ['comedy', 'animation', 'shortmovie', 'cinema', 'movies'],
      videoUrl: 'https://archive.org/download/BigBuckBunny_124/Content%2Fbig_buck_bunny_720p_surround.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_09_big_buck_bunny.jpg',
      duration: 597,
      hue1: 38,
      hue2: 320,
      viewsCount: 38480,
      completionRate: 0.98,
      likesCount: 11640,
      bookmarksCount: 2810,
      sharesCount: 1485,
      soundTrackId: 'original',
    },

    // 3. Fast-Cut Food, Street Food & ASMR Cooking
    {
      id: 'vid-starter-07',
      creatorId: uKenji,
      caption: 'ASMR Sizzling Wok: 45-Second Crispy Chili Garlic Street Noodles 🍜🔥 #culinary #food #asmr #streetfood',
      hashtags: ['culinary', 'food', 'asmr', 'streetfood'],
      videoUrl: 'https://assets.mixkit.co/videos/42466/42466-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=640&q=80',
      duration: 30,
      hue1: 18,
      hue2: 342,
      viewsCount: 16120,
      completionRate: 0.96,
      likesCount: 5190,
      bookmarksCount: 1430,
      sharesCount: 610,
      soundTrackId: 'trk-acoustic',
    },
    {
      id: 'vid-starter-08',
      creatorId: uKenji,
      caption: 'Late-Night Smash Burger & Melted Cheddar Pull in 30 Seconds 🍔🧀 #culinary #food #recipe #cooking',
      hashtags: ['culinary', 'food', 'recipe', 'cooking'],
      videoUrl: 'https://assets.mixkit.co/videos/42465/42465-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=640&q=80',
      duration: 28,
      hue1: 24,
      hue2: 348,
      viewsCount: 10840,
      completionRate: 0.94,
      likesCount: 3820,
      bookmarksCount: 920,
      sharesCount: 340,
      soundTrackId: 'trk-acoustic',
    },
    {
      id: 'vid-starter-09',
      creatorId: uKenji,
      caption: 'Barista Pour-Over & Espresso Crema Close-Up ☕✨ #culinary #coffee #asmr #dailylife',
      hashtags: ['culinary', 'coffee', 'asmr', 'dailylife'],
      videoUrl: 'https://assets.mixkit.co/videos/4752/4752-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=640&q=80',
      duration: 25,
      hue1: 28,
      hue2: 205,
      viewsCount: 8740,
      completionRate: 0.92,
      likesCount: 2890,
      bookmarksCount: 670,
      sharesCount: 215,
      soundTrackId: 'trk-acoustic',
    },

    // 4. Tech Unboxings, Gadget Hacks & AI Demos
    {
      id: 'vid-starter-10',
      creatorId: uAlex,
      caption: 'Unboxing the 2026 Dual-Screen Creator Desk & Wireless Mic Rig 📦🎙️ #tech #unboxing #gadgets #setup',
      hashtags: ['tech', 'unboxing', 'gadgets', 'setup'],
      videoUrl: 'https://assets.mixkit.co/videos/308/308-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=640&q=80',
      duration: 27,
      hue1: 188,
      hue2: 242,
      viewsCount: 13290,
      completionRate: 0.94,
      likesCount: 4680,
      bookmarksCount: 1145,
      sharesCount: 464,
      soundTrackId: 'trk-lofi',
    },
    {
      id: 'vid-starter-11',
      creatorId: uAlex,
      caption: '3 AI Coding & Voice Tools That Feel Illegal to Know 🤖⚡ #tech #ai #coding #hacks',
      hashtags: ['tech', 'ai', 'coding', 'hacks'],
      videoUrl: 'https://assets.mixkit.co/videos/1222/1222-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=640&q=80',
      duration: 29,
      hue1: 195,
      hue2: 255,
      viewsCount: 17540,
      completionRate: 0.96,
      likesCount: 5920,
      bookmarksCount: 1680,
      sharesCount: 740,
      soundTrackId: 'trk-cyber',
    },
    {
      id: 'vid-starter-12',
      creatorId: uMaya,
      caption: 'Sintel — Official Open Movie HD Cinema Trailer & Visual Effects Breakdown 🎬 #filmmaking #cinematic #animation',
      hashtags: ['filmmaking', 'cinematic', 'animation'],
      videoUrl: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=640&q=80',
      duration: 52,
      hue1: 215,
      hue2: 278,
      viewsCount: 14820,
      completionRate: 0.95,
      likesCount: 4842,
      bookmarksCount: 912,
      sharesCount: 395,
      soundTrackId: 'original',
    },

    // 5. Sports Highlights, Fitness & Trick Shots
    {
      id: 'vid-starter-13',
      creatorId: uAlex,
      caption: 'Ankle-Breaker Crossover & 60fps Court Step-Back Trick Shot 🏀🔥 #sports #basketball #trickshot #athlete',
      hashtags: ['sports', 'basketball', 'trickshot', 'athlete'],
      videoUrl: 'https://assets.mixkit.co/videos/43548/43548-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1517649763962-0c623266013b?auto=format&fit=crop&w=640&q=80',
      duration: 24,
      hue1: 145,
      hue2: 210,
      viewsCount: 11640,
      completionRate: 0.94,
      likesCount: 3990,
      bookmarksCount: 790,
      sharesCount: 318,
      soundTrackId: 'trk-cyber',
    },
    {
      id: 'vid-starter-14',
      creatorId: uAlex,
      caption: 'High-Intensity Sprint & Explosive Stadium Workout Routine ⚡🏃 #sports #fitness #training #workout',
      hashtags: ['sports', 'fitness', 'training', 'workout'],
      videoUrl: 'https://assets.mixkit.co/videos/43549/43549-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=640&q=80',
      duration: 26,
      hue1: 138,
      hue2: 198,
      viewsCount: 9120,
      completionRate: 0.92,
      likesCount: 3140,
      bookmarksCount: 620,
      sharesCount: 240,
      soundTrackId: 'trk-cyber',
    },
    {
      id: 'vid-starter-15',
      creatorId: uAlex,
      caption: 'Game-Day Sideline Highlights & Stadium Crowd Energy 🏆⚽ #sports #highlights #gameday #live',
      hashtags: ['sports', 'highlights', 'gameday', 'live'],
      videoUrl: 'https://assets.mixkit.co/videos/43550/43550-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=640&q=80',
      duration: 27,
      hue1: 152,
      hue2: 220,
      viewsCount: 8890,
      completionRate: 0.91,
      likesCount: 2940,
      bookmarksCount: 540,
      sharesCount: 195,
      soundTrackId: 'trk-cinematic',
    },

    // 6. Satisfying Visuals, Travel & Luxury Lifestyle
    {
      id: 'vid-starter-16',
      creatorId: uMaya,
      caption: 'Golden Hour Coastal Cliff Drive & Sunset Ocean POV 🌊🌅 #travel #luxury #dailylife #wanderlust',
      hashtags: ['travel', 'luxury', 'dailylife', 'wanderlust'],
      videoUrl: 'https://assets.mixkit.co/videos/44472/44472-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=640&q=80',
      duration: 28,
      hue1: 175,
      hue2: 240,
      viewsCount: 12450,
      completionRate: 0.95,
      likesCount: 4320,
      bookmarksCount: 980,
      sharesCount: 410,
      soundTrackId: 'trk-cinematic',
    },
    {
      id: 'vid-starter-17',
      creatorId: uAlex,
      caption: 'Penthouse Founder Routine & 55-Company Creator Commerce Playbook 🏙️💼 #business #luxury #founder #strategy',
      hashtags: ['business', 'luxury', 'founder', 'strategy'],
      videoUrl: 'https://assets.mixkit.co/videos/41576/41576-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=640&q=80',
      duration: 29,
      hue1: 210,
      hue2: 260,
      viewsCount: 10180,
      completionRate: 0.93,
      likesCount: 3520,
      bookmarksCount: 775,
      sharesCount: 296,
      soundTrackId: 'trk-cinematic',
    },
    {
      id: 'vid-starter-18',
      creatorId: uNora,
      caption: 'Oddly Satisfying Studio Craft, Precision UX Design & Time-Lapse Build 🎨✨ #design #satisfying #education #microlearning',
      hashtags: ['design', 'satisfying', 'education', 'microlearning'],
      videoUrl: 'https://assets.mixkit.co/videos/34487/34487-720.mp4',
      coverUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=640&q=80',
      duration: 31,
      hue1: 195,
      hue2: 162,
      viewsCount: 11750,
      completionRate: 0.94,
      likesCount: 3890,
      bookmarksCount: 890,
      sharesCount: 334,
      soundTrackId: 'trk-lofi',
    },
    {
      id: 'vid-new-arrival-sphera-01',
      creatorId: uMaya,
      caption: 'NEW ARRIVAL ✨ SPHERA-BAZAAR 2026 Creator Studio Gear Drop — 4K Camera, 32-Bit Wireless Mic & LED Aura! Tap Quick-Buy below to shop with VLEF Express 🛍️🎬 #newarrival #spherabazaar #creatorgear #vlmarket #shoppable',
      hashtags: ['newarrival', 'spherabazaar', 'creatorgear', 'vlmarket', 'shoppable'],
      videoUrl: '/media/new-arrival-sphera-bazaar-1080p.mp4',
      coverUrl: '/media/new-arrival-sphera-bazaar-cover.jpg',
      duration: 10,
      hue1: 174,
      hue2: 248,
      viewsCount: 24680,
      completionRate: 0.98,
      likesCount: 6420,
      bookmarksCount: 1480,
      sharesCount: 790,
      soundTrackId: 'original',
    },
    {
      id: 'vid-new-arrival-kling4-01',
      creatorId: uNora,
      caption: 'NEW ARRIVAL (Kling 4.0 Cut) 🎬 SPHERA-BAZAAR 4K Creator Camera, Emerald LED Studio Mic & Bi-Color Key Light! Tap Quick-Buy for VLEF Express 🛍️✨ #newarrival #spherabazaar #kling4 #creatorgear #vlmarket',
      hashtags: ['newarrival', 'spherabazaar', 'kling4', 'creatorgear', 'vlmarket'],
      videoUrl: '/media/new-arrival-kling4-sphera-bazaar.mp4',
      coverUrl: '/media/new-arrival-kling4-cover.jpg',
      duration: 10,
      hue1: 162,
      hue2: 262,
      viewsCount: 19420,
      completionRate: 0.97,
      likesCount: 5180,
      bookmarksCount: 1120,
      sharesCount: 640,
      soundTrackId: 'original',
    },
    {
      id: 'vid-new-arrival-4scene-01',
      creatorId: uAlex,
      caption: 'NEW ARRIVAL (4-Scene Studio Commercial) ✨ Full SPHERA-BAZAAR 2026 Gear Drop — 4K Camera, 32-Bit Mic, LED Aura & Bundle Finale with Original Synth Score 🎬🔊 #newarrival #spherabazaar #creatorgear #vlmarket',
      hashtags: ['newarrival', 'spherabazaar', 'creatorgear', 'vlmarket'],
      videoUrl: '/media/new-arrival-4scene-1080p.mp4',
      coverUrl: '/media/new-arrival-4scene-cover.jpg',
      duration: 14,
      hue1: 184,
      hue2: 256,
      viewsCount: 16240,
      completionRate: 0.96,
      likesCount: 4410,
      bookmarksCount: 980,
      sharesCount: 512,
      soundTrackId: 'original',
    },
    // VibeLoop Originals 100-Clip Milestone Pack (10 Full-Motion 1080p AI Videos With Native Stereo Sound)
    {
      id: 'vid-vl100-01',
      creatorId: uAlex,
      caption: 'Holographic AI Creator Smart Desk Tour — Ultrawide Telemetry, Mechanical Audio & Neon Studio Strips 💻✨ #tech #ai #setup #creatorgear #vibeloop',
      hashtags: ['tech', 'ai', 'setup', 'creatorgear', 'vibeloop'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_01_ai_desk.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_01_ai_desk.jpg',
      duration: 10,
      hue1: 192,
      hue2: 264,
      viewsCount: 18420,
      completionRate: 0.97,
      likesCount: 5310,
      bookmarksCount: 1290,
      sharesCount: 615,
      soundTrackId: 'original',
    },
    {
      id: 'vid-vl100-02',
      creatorId: uMaya,
      caption: 'Autonomous Matte-Carbon 4K Cinema Drone Blue-Hour Rooftop Takeoff over City Skyline 🚁🌃 #drone #tech #cinematic #filmmaking',
      hashtags: ['drone', 'tech', 'cinematic', 'filmmaking'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_02_cinema_drone.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_02_cinema_drone.jpg',
      duration: 10,
      hue1: 205,
      hue2: 165,
      viewsCount: 15890,
      completionRate: 0.96,
      likesCount: 4620,
      bookmarksCount: 980,
      sharesCount: 510,
      soundTrackId: 'original',
    },
    {
      id: 'vid-vl100-03',
      creatorId: uNora,
      caption: 'Levitating Matte-Titanium Studio Headphones — Acoustic Soundwave Reveal & Audiophile Bass Drop 🎧🔊 #audio #headphones #creatorgear #newarrival',
      hashtags: ['audio', 'headphones', 'creatorgear', 'newarrival'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_03_studio_headphones.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_03_studio_headphones.jpg',
      duration: 10,
      hue1: 175,
      hue2: 42,
      viewsCount: 17210,
      completionRate: 0.97,
      likesCount: 4980,
      bookmarksCount: 1140,
      sharesCount: 540,
      soundTrackId: 'original',
    },
    {
      id: 'vid-vl100-04',
      creatorId: uMaya,
      caption: 'Midnight Neon Club DJ Drop — Live Laser Sweep & Afrobeats House Bass Reaction 🔥🎧 #dj #music #afrobeats #nightlife #live',
      hashtags: ['dj', 'music', 'afrobeats', 'nightlife', 'live'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_04_neon_dj_drop.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_04_neon_dj_drop.jpg',
      duration: 10,
      hue1: 312,
      hue2: 176,
      viewsCount: 22940,
      completionRate: 0.98,
      likesCount: 6840,
      bookmarksCount: 1490,
      sharesCount: 820,
      soundTrackId: 'original',
    },
    {
      id: 'vid-vl100-05',
      creatorId: uMaya,
      caption: 'Golden-Hour Rooftop Dance Cypher — Synchronized Afrobeats & Hip-Hop Footwork Over Downtown Skyline 🕺🌇 #dance #music #afrobeats #viral',
      hashtags: ['dance', 'music', 'afrobeats', 'viral'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_05_rooftop_dance.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_05_rooftop_dance.jpg',
      duration: 10,
      hue1: 34,
      hue2: 265,
      viewsCount: 21350,
      completionRate: 0.97,
      likesCount: 6290,
      bookmarksCount: 1320,
      sharesCount: 760,
      soundTrackId: 'original',
    },
    {
      id: 'vid-vl100-06',
      creatorId: uNora,
      caption: 'Late-Night Neo-Soul Electric Keys & Vintage Tube Synth Session in the Studio 🎹✨ #music #neosoul #studio #piano #audio',
      hashtags: ['music', 'neosoul', 'studio', 'piano', 'audio'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_06_studio_keys.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_06_studio_keys.jpg',
      duration: 10,
      hue1: 32,
      hue2: 215,
      viewsCount: 16480,
      completionRate: 0.96,
      likesCount: 4890,
      bookmarksCount: 1210,
      sharesCount: 495,
      soundTrackId: 'original',
    },
    {
      id: 'vid-vl100-07',
      creatorId: uKenji,
      caption: 'Blazing Night-Market Chili-Garlic Wok Noodles — High-Flame Sizzle & Street Food ASMR 🍜🔥 #food #cooking #streetfood #culinary #asmr',
      hashtags: ['food', 'cooking', 'streetfood', 'culinary', 'asmr'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_07_wok_noodles.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_07_wok_noodles.jpg',
      duration: 10,
      hue1: 24,
      hue2: 8,
      viewsCount: 23810,
      completionRate: 0.98,
      likesCount: 7120,
      bookmarksCount: 1840,
      sharesCount: 890,
      soundTrackId: 'original',
    },
    {
      id: 'vid-vl100-08',
      creatorId: uKenji,
      caption: 'Golden Sunrise Espresso Pull & Silky Rosetta Latte Art — Pure Morning Cafe ASMR ☕✨ #coffee #latteart #asmr #culinary #morning',
      hashtags: ['coffee', 'latteart', 'asmr', 'culinary', 'morning'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_08_espresso_art.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_08_espresso_art.jpg',
      duration: 10,
      hue1: 36,
      hue2: 22,
      viewsCount: 19650,
      completionRate: 0.97,
      likesCount: 5840,
      bookmarksCount: 1520,
      sharesCount: 640,
      soundTrackId: 'original',
    },
    {
      id: 'vid-vl100-09',
      creatorId: uAlex,
      caption: 'Emerald Coastal Cliffs & Turquoise Ocean Waves at Golden Sunrise — 1080p Aerial Escape 🌊☀️ #travel #nature #drone #ocean #cinematic',
      hashtags: ['travel', 'nature', 'drone', 'ocean', 'cinematic'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_09_coastal_sunrise.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_09_coastal_sunrise.jpg',
      duration: 10,
      hue1: 172,
      hue2: 44,
      viewsCount: 20490,
      completionRate: 0.97,
      likesCount: 6110,
      bookmarksCount: 1680,
      sharesCount: 720,
      soundTrackId: 'original',
    },
    {
      id: 'vid-vl100-10',
      creatorId: uAlex,
      caption: 'Matte-Emerald Electric Hypercar Gliding Through Rain-Slicked Midnight Glass Tunnel ⚡🏎️ #cars #luxury #architecture #ev #cinematic',
      hashtags: ['cars', 'luxury', 'architecture', 'ev', 'cinematic'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_10_electric_hypercar.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-originals/vl100_10_electric_hypercar.jpg',
      duration: 10,
      hue1: 162,
      hue2: 198,
      viewsCount: 24180,
      completionRate: 0.98,
      likesCount: 7390,
      bookmarksCount: 1910,
      sharesCount: 940,
      soundTrackId: 'original',
    },
    // Kling 4.0 Photorealistic Full-Motion Cinema Product Commercials (Linked 1-to-1 to VL Market & SPHERA-BAZAAR)
    {
      id: 'vid-kling-prod-01',
      creatorId: uMaya,
      caption: '🎧 SLYR® Pro Wireless — Midnight Club DJ Cinema Edition ($124.99 on VibeLoop Market & SPHERA-BAZAAR) 🔥 Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #kling4 #shoppable #tech',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'kling4', 'shoppable', 'tech'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_01_slyr_headset.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_01_slyr_headset.jpg',
      duration: 10,
      hue1: 186,
      hue2: 38,
      viewsCount: 28450,
      completionRate: 0.99,
      likesCount: 8420,
      bookmarksCount: 2140,
      sharesCount: 1120,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'st_skullcandy_7390752505913',
        title: 'SLYR® Pro Wireless',
        priceUsd: 124.99,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/slyr_headset.jpg',
        ctaText: 'Quick Buy',
        brand: 'Skullcandy',
        sku: 'ST_SKULLCANDY_7390752505913',
      },
    },
    {
      id: 'vid-kling-prod-02',
      creatorId: uNora,
      caption: '⌨️ Bazaar F6 Ultra SE Wireless Custom Mechanical Keypad — Neon Creator Desk Cut ($34.99 on VibeLoop Market & SPHERA-BAZAAR) ✨ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #kling4 #shoppable #tech',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'kling4', 'shoppable', 'tech'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_02_f6_keypad.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_02_f6_keypad.jpg',
      duration: 10,
      hue1: 204,
      hue2: 282,
      viewsCount: 24910,
      completionRate: 0.98,
      likesCount: 7310,
      bookmarksCount: 1890,
      sharesCount: 940,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'st_keychron_9568230899801',
        title: 'Bazaar F6 Ultra SE Wireless Custom Mechanical Keypad - KAZ Edition',
        priceUsd: 34.99,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/f6_keypad.jpg',
        ctaText: 'Quick Buy',
        brand: 'Bazaar',
        sku: 'ST_KEYCHRON_9568230899801',
      },
    },
    {
      id: 'vid-kling-prod-03',
      creatorId: uAlex,
      caption: "🧥 Men's 5-Zone Heated Tech Fleece Jacket — Skyline Rooftop Cinema Cut ($159.99 on VibeLoop Market & SPHERA-BAZAAR) ⚡ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #kling4 #shoppable #threads",
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'kling4', 'shoppable', 'threads'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_03_heated_jacket.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_03_heated_jacket.jpg',
      duration: 10,
      hue1: 215,
      hue2: 32,
      viewsCount: 22380,
      completionRate: 0.98,
      likesCount: 6840,
      bookmarksCount: 1620,
      sharesCount: 810,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'st_ororo_8860412444854',
        title: "Men's 5-Zone Heated Tech Fleece Jacket (Apparel Only)",
        priceUsd: 159.99,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/heated_jacket.jpg',
        ctaText: 'Quick Buy',
        brand: 'ORORO',
        sku: 'ST_ORORO_8860412444854',
      },
    },
    {
      id: 'vid-kling-prod-04',
      creatorId: uKenji,
      caption: '🍫 Chocoluv Assorted Ghanaian Chocolate Variety Pack (6 Bars) — Artisan Cinema Cut ($25.99 on VibeLoop Market & SPHERA-BAZAAR) ✨ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #kling4 #shoppable #pantry',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'kling4', 'shoppable', 'pantry'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_04_chocoluv_ghana.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_04_chocoluv_ghana.jpg',
      duration: 10,
      hue1: 34,
      hue2: 14,
      viewsCount: 26190,
      completionRate: 0.99,
      likesCount: 7980,
      bookmarksCount: 2030,
      sharesCount: 1050,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'gr_african_delight_store_15573298118892',
        title: 'Chocoluv Assorted Chocolate Variety Pack — 6 Ghanaian Bars',
        priceUsd: 25.99,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/chocoluv_pack.jpg',
        ctaText: 'Quick Buy',
        brand: 'African Delight Store',
        sku: 'GR_AFRICAN_DELIGHT_STORE_15573298118892',
      },
    },
    {
      id: 'vid-kling-prod-05',
      creatorId: uMaya,
      caption: '🏈 Custom All-Over Print American Football Jersey — Stadium Tunnel Walkout Cut ($55.99 on VibeLoop Market & SPHERA-BAZAAR) 🔥 Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #kling4 #shoppable #arena',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'kling4', 'shoppable', 'arena'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_05_football_jersey.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-products/kling4_05_football_jersey.jpg',
      duration: 10,
      hue1: 158,
      hue2: 44,
      viewsCount: 25410,
      completionRate: 0.98,
      likesCount: 7620,
      bookmarksCount: 1940,
      sharesCount: 980,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'pf_live_918',
        title: 'All-Over Print American Football Jersey',
        priceUsd: 55.99,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/football_jersey.jpg',
        ctaText: 'Quick Buy',
        brand: 'Bazaar Print Studio',
        sku: 'PF_LIVE_918',
      },
    },
    // Gemini Omni 1.2 Flash 1080p Watermark-Free Flagship Cinema Product Commercials (10 Departments)
    {
      id: 'vid-omni-prod-01',
      creatorId: uAlex,
      caption: '⚡ Bazaar 100W Charging Station (6-in-1) — Obsidian Studio Desk 1080p Cinema Cut ($49.90 on VibeLoop Market & SPHERA-BAZAAR) 🔌 Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #tech',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', 'tech'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p01_sharge_100w.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p01_sharge_100w.jpg',
      duration: 10,
      hue1: 174,
      hue2: 36,
      viewsCount: 27420,
      completionRate: 0.99,
      likesCount: 8190,
      bookmarksCount: 2080,
      sharesCount: 1040,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'st_sharge_8673405829371',
        title: 'Bazaar 100W Charging Station (6-in-1)',
        priceUsd: 49.9,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p01_sharge_100w.jpg',
        ctaText: 'Quick Buy',
        brand: 'Sharge',
        sku: 'ST_SHARGE_8673405829371',
      },
    },
    {
      id: 'vid-omni-prod-02',
      creatorId: uNora,
      caption: '🍵 Bazaar × Smith Teamaker — Companion Tea Set Gift Set (1080p Morning Cinema Cut · $66.00 on VibeLoop Market & SPHERA-BAZAAR) ✨ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #pantry',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', 'pantry'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p02_companion_tea.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p02_companion_tea.jpg',
      duration: 10,
      hue1: 38,
      hue2: 148,
      viewsCount: 24890,
      completionRate: 0.98,
      likesCount: 7450,
      bookmarksCount: 1860,
      sharesCount: 910,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'st_kinto_10305748697136',
        title: 'Bazaar x Smith Teamaker — Companion Tea Set Gift Set',
        priceUsd: 66.0,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p02_companion_tea.jpg',
        ctaText: 'Quick Buy',
        brand: 'Kinto',
        sku: 'ST_KINTO_10305748697136',
      },
    },
    {
      id: 'vid-omni-prod-03',
      creatorId: uKenji,
      caption: '🔥 African Ghost Pepper Hot Sauce — Night-Market Open-Flame 1080p Cinema Cut ($9.95 on VibeLoop Market & SPHERA-BAZAAR) 🌶️ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #pantry',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', 'pantry'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p03_ghost_pepper.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p03_ghost_pepper.jpg',
      duration: 10,
      hue1: 12,
      hue2: 42,
      viewsCount: 29110,
      completionRate: 0.99,
      likesCount: 8920,
      bookmarksCount: 2290,
      sharesCount: 1210,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'gr_african_dream_foods_8321505132859',
        title: 'African Ghost Pepper Hot Sauce',
        priceUsd: 9.95,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p03_ghost_pepper.jpg',
        ctaText: 'Quick Buy',
        brand: 'African Dream Foods',
        sku: 'GR_AFRICAN_DREAM_FOODS_8321505132859',
      },
    },
    {
      id: 'vid-omni-prod-04',
      creatorId: uMaya,
      caption: '🕯️ Parks Project Zion Candle — Twilight Penthouse 1080p Cinema Cut ($34.95 on VibeLoop Market & SPHERA-BAZAAR) ✨ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #home',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', 'home'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p04_zion_candle.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p04_zion_candle.jpg',
      duration: 10,
      hue1: 32,
      hue2: 248,
      viewsCount: 23740,
      completionRate: 0.98,
      likesCount: 7040,
      bookmarksCount: 1790,
      sharesCount: 880,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'st_homesick_10314153820222',
        title: 'Parks Project Zion Candle',
        priceUsd: 34.95,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p04_zion_candle.jpg',
        ctaText: 'Quick Buy',
        brand: 'Homesick',
        sku: 'ST_HOMESICK_10314153820222',
      },
    },
    {
      id: 'vid-omni-prod-05',
      creatorId: uNora,
      caption: '🌿 Hair Gloss & Growth Bundle — Sunlit Botanical Glasshouse 1080p Cinema Cut ($86.97 on VibeLoop Market & SPHERA-BAZAAR) ✨ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #vitalroot',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', 'vitalroot'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p05_hair_gloss.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p05_hair_gloss.jpg',
      duration: 10,
      hue1: 146,
      hue2: 46,
      viewsCount: 25680,
      completionRate: 0.98,
      likesCount: 7780,
      bookmarksCount: 1960,
      sharesCount: 950,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'vr_banyan_botanicals_8495444099291',
        title: 'Hair Gloss & Growth Bundle',
        priceUsd: 86.97,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p05_hair_gloss.jpg',
        ctaText: 'Quick Buy',
        brand: 'Banyan Botanicals',
        sku: 'VR_BANYAN_BOTANICALS_8495444099291',
      },
    },
    {
      id: 'vid-omni-prod-06',
      creatorId: uAlex,
      caption: '💈 Bold Fortune Classic Beard Bundle — Luxury Grooming Lounge 1080p Cinema Cut ($119.85 on VibeLoop Market & SPHERA-BAZAAR) ✨ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #beauty',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', 'beauty'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p06_beard_bundle.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p06_beard_bundle.jpg',
      duration: 10,
      hue1: 162,
      hue2: 28,
      viewsCount: 24150,
      completionRate: 0.98,
      likesCount: 7210,
      bookmarksCount: 1810,
      sharesCount: 890,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'st_beardbrand_15302781993330',
        title: 'Bold Fortune Classic Beard Bundle',
        priceUsd: 119.85,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p06_beard_bundle.jpg',
        ctaText: 'Quick Buy',
        brand: 'Beardbrand',
        sku: 'ST_BEARDBRAND_15302781993330',
      },
    },
    {
      id: 'vid-omni-prod-07',
      creatorId: uKenji,
      caption: '🏕️ Original Puffy Blanket — Starry Mountain Campfire 1080p Cinema Cut ($99.95 on VibeLoop Market & SPHERA-BAZAAR) 🔥 Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #home',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', 'home'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p07_puffy_blanket.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p07_puffy_blanket.jpg',
      duration: 10,
      hue1: 242,
      hue2: 28,
      viewsCount: 26340,
      completionRate: 0.99,
      likesCount: 8010,
      bookmarksCount: 2040,
      sharesCount: 1020,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'st_rumpl_15060354761067',
        title: 'Original Puffy Blanket - Cold Growth',
        priceUsd: 99.95,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p07_puffy_blanket.jpg',
        ctaText: 'Quick Buy',
        brand: 'Rumpl',
        sku: 'ST_RUMPL_15060354761067',
      },
    },
    {
      id: 'vid-omni-prod-08',
      creatorId: uMaya,
      caption: '💻 Slim Wireless Keypad — Sunset Glass Studio 1080p Cinema Cut ($39.99 on VibeLoop Market & SPHERA-BAZAAR) ✨ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #tech',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', 'tech'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p08_slim_keypad.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p08_slim_keypad.jpg',
      duration: 10,
      hue1: 196,
      hue2: 34,
      viewsCount: 22980,
      completionRate: 0.98,
      likesCount: 6890,
      bookmarksCount: 1710,
      sharesCount: 840,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'st_satechi_15558155862104',
        title: 'Slim Wireless Keypad',
        priceUsd: 39.99,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p08_slim_keypad.jpg',
        ctaText: 'Quick Buy',
        brand: 'Satechi',
        sku: 'ST_SATECHI_15558155862104',
      },
    },
    {
      id: 'vid-omni-prod-09',
      creatorId: uNora,
      caption: '🧶 CozyChic Lite® Ribbed Cardigan — Golden-Hour Coastal Terrace 1080p Cinema Cut ($155.00 on VibeLoop Market & SPHERA-BAZAAR) ✨ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #threads',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', 'threads'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p09_cozychic_cardigan.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p09_cozychic_cardigan.jpg',
      duration: 10,
      hue1: 328,
      hue2: 38,
      viewsCount: 25120,
      completionRate: 0.98,
      likesCount: 7540,
      bookmarksCount: 1920,
      sharesCount: 930,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'st_barefootdreams_8156289138781',
        title: 'CozyChic Lite® Cotton Ribbed Heart Button Cardigan',
        priceUsd: 155.0,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p09_cozychic_cardigan.jpg',
        ctaText: 'Quick Buy',
        brand: 'Barefoot Dreams',
        sku: 'ST_BAREFOOTDREAMS_8156289138781',
      },
    },
    {
      id: 'vid-omni-prod-10',
      creatorId: uAlex,
      caption: '🍯 USDA Certified Organic Mānuka Honey Drops — Sunlit Meadow 1080p Cinema Cut ($10.99 on VibeLoop Market & SPHERA-BAZAAR) ✨ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #vitalroot',
      hashtags: ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', 'vitalroot'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p10_manuka_honey.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p10_manuka_honey.jpg',
      duration: 10,
      hue1: 44,
      hue2: 142,
      viewsCount: 24610,
      completionRate: 0.99,
      likesCount: 7490,
      bookmarksCount: 1870,
      sharesCount: 920,
      soundTrackId: 'original',
      linkedProduct: {
        id: 'vr_wedderspoon_10198545334519',
        title: 'USDA Certified Organic Mānuka Honey Drops | Honey',
        priceUsd: 10.99,
        imageUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p10_manuka_honey.jpg',
        ctaText: 'Quick Buy',
        brand: 'Wedderspoon',
        sku: 'VR_WEDDERSPOON_10198545334519',
      },
    },
    // Official CC-BY Open Short Movies & 3–5 Minute Cinema Episodes (Hosted permanently on Vercel Blob with full orchestral/cinema audio)
    {
      id: 'vid-movie-01',
      creatorId: uMaya,
      caption: '🎬 Tears of Steel (Full 12:14 Uncut 1080p Sci-Fi Movie) — Cyberpunk Robot Battle & VFX Blockbuster 🤖⚡ #cinema #scifi #shortmovie #vfx #movies',
      hashtags: ['cinema', 'scifi', 'shortmovie', 'vfx', 'movies'],
      videoUrl: 'https://archive.org/download/Tears-of-Steel/tears_of_steel_1080p.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_01_tears_of_steel.jpg',
      duration: 734,
      hue1: 198,
      hue2: 245,
      viewsCount: 41420,
      completionRate: 0.98,
      likesCount: 13120,
      bookmarksCount: 3410,
      sharesCount: 1940,
      soundTrackId: 'original',
    },
    {
      id: 'vid-movie-02',
      creatorId: uNora,
      caption: '🕵️ Agent 327: Operation Barbershop (Full 3:30 Short Film) — High-Octane Spy Action 🎬🔥 #animation #action #shortmovie #cinema',
      hashtags: ['animation', 'action', 'shortmovie', 'cinema'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_02_agent_327.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_02_agent_327.jpg',
      duration: 210,
      hue1: 24,
      hue2: 215,
      viewsCount: 29850,
      completionRate: 0.98,
      likesCount: 8640,
      bookmarksCount: 2190,
      sharesCount: 1180,
      soundTrackId: 'original',
    },
    {
      id: 'vid-movie-03',
      creatorId: uAlex,
      caption: '🌲 Sprite Fright (5-Min Feature Cut) — Enchanted Forest Animated Comedy-Thriller 🎬✨ #animation #comedy #shortmovie #cinema',
      hashtags: ['animation', 'comedy', 'shortmovie', 'cinema'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_03_sprite_fright.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_03_sprite_fright.jpg',
      duration: 300,
      hue1: 142,
      hue2: 278,
      viewsCount: 27640,
      completionRate: 0.97,
      likesCount: 8050,
      bookmarksCount: 1980,
      sharesCount: 1090,
      soundTrackId: 'original',
    },
    {
      id: 'vid-movie-04',
      creatorId: uKenji,
      caption: '✈️ Wing It! (Full 3:35 Short Film) — Wild Backyard Flying Machine Animated Comedy 😂🎬 #animation #comedy #shortmovie #family',
      hashtags: ['animation', 'comedy', 'shortmovie', 'family'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_04_wing_it.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_04_wing_it.jpg',
      duration: 215,
      hue1: 42,
      hue2: 196,
      viewsCount: 26410,
      completionRate: 0.98,
      likesCount: 7890,
      bookmarksCount: 1910,
      sharesCount: 1010,
      soundTrackId: 'original',
    },
    {
      id: 'vid-movie-05',
      creatorId: uMaya,
      caption: '🦙 Caminandes 2: Gran Dillama (Full 2:15 Short Film) — Patagonia Animated Comedy 😂🎬 #animation #comedy #shortmovie',
      hashtags: ['animation', 'comedy', 'shortmovie'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_05_gran_dillama.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_05_gran_dillama.jpg',
      duration: 135,
      hue1: 28,
      hue2: 184,
      viewsCount: 25920,
      completionRate: 0.97,
      likesCount: 7620,
      bookmarksCount: 1840,
      sharesCount: 970,
      soundTrackId: 'original',
    },
    {
      id: 'vid-movie-06',
      creatorId: uNora,
      caption: '🌀 Cosmos Laundromat (Full 12:11 Uncut Director’s Edition) — Award-Winning Surreal Animated Cinema 🎬✨ #animation #cinema #shortmovie #movies',
      hashtags: ['animation', 'cinema', 'shortmovie', 'movies'],
      videoUrl: 'https://archive.org/download/cosmos-laundromat-first-cycle/Cosmos%20Laundromat%20-%20First%20Cycle.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_06_cosmos_laundromat.jpg',
      duration: 731,
      hue1: 262,
      hue2: 192,
      viewsCount: 34780,
      completionRate: 0.97,
      likesCount: 10340,
      bookmarksCount: 2790,
      sharesCount: 1510,
      soundTrackId: 'original',
    },
    {
      id: 'vid-movie-07',
      creatorId: uAlex,
      caption: '⚙️ Elephants Dream — Surreal Steampunk Sci-Fi Open Movie 🎬🌌 #scifi #animation #shortmovie #cinema #movies',
      hashtags: ['scifi', 'animation', 'shortmovie', 'cinema', 'movies'],
      videoUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_07_elephants_dream.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_07_elephants_dream.jpg',
      duration: 300,
      hue1: 215,
      hue2: 288,
      viewsCount: 23940,
      completionRate: 0.96,
      likesCount: 6980,
      bookmarksCount: 1680,
      sharesCount: 860,
      soundTrackId: 'original',
    },
    {
      id: 'vid-movie-08',
      creatorId: uMaya,
      caption: '🐉 Sintel (Full 14:48 Uncut Dragon Fantasy Movie) — Epic Dragon Quest & Cavern Battle Masterpiece ⚔️🎬 #fantasy #dragon #shortmovie #cinema #movies',
      hashtags: ['fantasy', 'dragon', 'shortmovie', 'cinema', 'movies'],
      videoUrl: 'https://archive.org/download/Sintel/sintel-2048-stereo_512kb.mp4',
      coverUrl: 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-open-movies-v2/movie_08_sintel_dragon.jpg',
      duration: 888,
      hue1: 18,
      hue2: 242,
      viewsCount: 53280,
      completionRate: 0.99,
      likesCount: 17640,
      bookmarksCount: 4580,
      sharesCount: 2620,
      soundTrackId: 'original',
    },
    ...EXCITING_CINEMA_CATALOG.map((ec, ecIdx) => ({
      id: ec.id,
      creatorId: diverseCreatorPool[(ecIdx * 5 + 3) % diverseCreatorPool.length] || uMaya,
      caption: ec.caption,
      hashtags: ec.hashtags,
      videoUrl: ec.videoUrl,
      coverUrl: ec.coverUrl,
      duration: ec.duration,
      hue1: ec.hue1,
      hue2: ec.hue2,
      viewsCount: ec.viewsCount,
      completionRate: 0.98,
      likesCount: ec.likesCount,
      bookmarksCount: ec.bookmarksCount,
      sharesCount: ec.sharesCount,
      soundTrackId: 'original',
    })),
  ];

  for (let i = 0; i < STARTER_SHOWCASE_VIDEOS.length; i++) {
    const sv = STARTER_SHOWCASE_VIDEOS[i];
    const spreadCreatorId = diverseCreatorPool[(i * 7 + 1) % diverseCreatorPool.length] || sv.creatorId;
    const existing = parsed.videos.find((v) => v.id === sv.id);
    const pubIso = new Date(Date.now() - (i + 1) * 18 * 60 * 1000).toISOString();
    if (!existing) {
      parsed.videos.unshift({
        id: sv.id,
        creatorId: spreadCreatorId,
        caption: sv.caption,
        hashtags: sv.hashtags || ['creators'],
        visibility: 'public',
        status: 'published',
        videoUrl: sv.videoUrl,
        coverUrl: sv.coverUrl,
        duration: sv.duration || 30,
        hue1: sv.hue1 || 210,
        hue2: sv.hue2 || 270,
        viewsCount: sv.viewsCount || 2400,
        completionRate: sv.completionRate || 0.92,
        likesCount: sv.likesCount || 950,
        commentsCount: 2,
        bookmarksCount: sv.bookmarksCount || 210,
        sharesCount: sv.sharesCount || 85,
        soundTrackId: sv.soundTrackId || 'original',
        linkedProduct: sv.linkedProduct || null,
        publishedAt: pubIso,
      });
    } else {
      existing.creatorId = spreadCreatorId;
      existing.videoUrl = sv.videoUrl;
      existing.coverUrl = sv.coverUrl;
      existing.caption = sv.caption;
      existing.hashtags = sv.hashtags || existing.hashtags;
      if (sv.duration) existing.duration = sv.duration;
      if (sv.linkedProduct) existing.linkedProduct = sv.linkedProduct;
    }
  }

  // Remove legacy static PowerPoint bullet-slide clips (vid-bzr-*), burnt-in blurry text zoom slides (vid-org-w5-*, vid-eats-w4-*),
  // synthetic pre-seeded AI-human clips (vid-orig-01..10), and unavailable/geo-blocked/grim-news synced YouTube entries
  // so every single video on For You, VL Tube, and Watch Party is playable, crystal-clear HD entertainment!
  const KNOWN_UNAVAILABLE_SYNC_IDS = new Set<string>([
    'vid-gsync-yt-fdCI-diekTk', 'vid-gsync-yt-ghvK_nt2jzY', 'vid-gsync-yt-garcBG_CsvE', 'vid-gsync-yt-uWA0Gj5xWtU',
    'vid-gsync-yt-Vj0TSNDi8X4', 'vid-gsync-yt-d9D_Xpouijo', 'vid-gsync-yt-_nOWrLOeIn8', 'vid-gsync-yt-WLuAcSSD27o',
    'vid-gsync-yt-i1KFW4g2B0s', 'vid-gsync-yt-LqYZKaR1wDY', 'vid-gsync-yt-H-GiK4F_xCk', 'vid-gsync-yt-fo2loVjIOo8',
    'vid-gsync-yt-xdfYZJv9aC8', 'vid-gsync-yt-enMd9UmfgMs', 'vid-gsync-yt-Tgq7N6BQAgc', 'vid-gsync-yt-zA3HRHwvyCs',
    'vid-gsync-yt-BX4CsQriD5w', 'vid-gsync-yt-gqbJo-s-ACA', 'vid-gsync-yt-SO6UKu0ZHlQ', 'vid-gsync-yt-3A99cGcFqO8',
    'vid-gsync-yt-gjFqRfWjjgs', 'vid-gsync-yt-kzkwFZHzJXU', 'vid-gsync-yt-Vfk03FtM6hM', 'vid-gsync-yt-oz48cs_qjIo',
    'vid-gsync-yt-wXUyzbejHGo', 'vid-gsync-yt-mcGvKAnfiQQ', 'vid-gsync-yt-0XYOHuNRMtY', 'vid-gsync-yt-AEInDLBvMrs',
    'vid-gsync-yt-HwMFWq00I3c', 'vid-gsync-yt-IRXCFa0CD2A', 'vid-gsync-yt-63jcB2kw42M', 'vid-gsync-yt-klWHGH1SJ6U',
    'vid-gsync-yt-EnEKA6woHDI', 'vid-gsync-yt-gnOz3uwHzr4', 'vid-gsync-yt-wgS0V2onsnM', 'vid-gsync-yt-3tocI4AAtwA',
    'vid-gsync-yt-Gz9cDznQXMc', 'vid-gsync-yt-_uA1Bq_UzMY', 'vid-gsync-yt-lRu8AAGFZCg', 'vid-gsync-yt-vNmY9LYkXBc',
    'vid-gsync-yt-nkGKlqKzTew', 'vid-gsync-yt-fNh2P2hizig', 'vid-gsync-yt-d0o6Nw5yyM0', 'vid-gsync-yt-ItpQLkTGUys',
    'vid-gsync-yt-l_jCyPu8z1c', 'vid-gsync-yt-R19FrlmQu7I', 'vid-gsync-yt-MwE11N1h9ck', 'vid-gsync-yt-iANr1dUTdTs',
    'vid-gsync-yt-dywz4VdhIzE', 'vid-gsync-yt-JhJzaksfcwU', 'vid-gsync-yt-tJO7awAtQHA', 'vid-gsync-yt-1NlRtQtbwc0',
    'vid-gsync-yt-DKa_4mCIa5w',
  ]);
  const dynamicPrunedIds = new Set<string>(
    Array.isArray(parsed.prunedUnavailableVideoIds) ? parsed.prunedUnavailableVideoIds : []
  );
  parsed.videos = parsed.videos.filter((v) => {
    const vid = String(v?.id || '');
    if (
      vid.startsWith('vid-bzr-') ||
      vid.startsWith('vid-org-w5-') ||
      vid.startsWith('vid-eats-w4-') ||
      /^vid-orig-\d{2}-/.test(vid) ||
      KNOWN_UNAVAILABLE_SYNC_IDS.has(vid) ||
      dynamicPrunedIds.has(vid)
    ) {
      return false;
    }
    if (vid.startsWith('vid-gsync-yt-')) {
      const metaText = `${String((v as any)?.syncChannel || '')} ${String(v?.caption || '')}`;
      if (/Ani-One Asia|Muse Asia|Arise News|ARISE Global|Channels Television/i.test(metaText)) {
        return false;
      }
    }
    return true;
  });

  // Distribute clean 1080p full-motion Gemini Omni commercials across all 24 real human community creators!
  const existingById = new Map(parsed.videos.map((v) => [v.id, v]));
  const allOmniWaveVideos = [...OMNI_WAVE2_VIDEOS, ...OMNI_WAVE3_VIDEOS];
  for (let i = 0; i < allOmniWaveVideos.length; i++) {
    const wv = allOmniWaveVideos[i];
    const assignedCreatorId = diverseCreatorPool[i % diverseCreatorPool.length] || uMaya;
    const priceFmt = `$${Number(wv.priceUsd).toFixed(2)}`;
    const isEat = wv.brand === 'BAZAAR EAT';
    const isOrganic = wv.brand === 'GreenLeaf Organic Market' || wv.category === 'organic';
    const caption = isEat
      ? `🍽️ ${wv.title} — Fresh Local Delivery (${priceFmt} on Bazaar Eat & VibeLoop) ✨ Tap 🍽️ Order below! #bazaareat #food #restaurant #shoppable #vltube`
      : isOrganic
        ? `🌿 ${wv.title} — Certified Organic · 250+ Banned Ingredients (${priceFmt} on Bazaar & VibeLoop Market) ✨ Tap 🌿 Shop Organic below! #organicmarket #certifiedorganic #cleaningredients #shoppable #vltube`
        : `🎬 ${wv.title} — 1080p Cinema Drop (${priceFmt} on VibeLoop Market & SPHERA-BAZAAR) ✨ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #${wv.category}`;
    const linkedProduct = {
      id: wv.productId,
      title: wv.title,
      priceUsd: wv.priceUsd,
      imageUrl: wv.productImageUrl || wv.coverUrl,
      ctaText: isEat ? 'Order Fresh' : isOrganic ? 'Shop Organic' : 'Quick Buy',
      brand: wv.brand,
      sku: wv.productId.toUpperCase(),
    };
    const existing = existingById.get(wv.id);
    if (!existing) {
      const pubIso = new Date(Date.now() - (i + 5) * 14 * 60 * 1000).toISOString();
      const created: StoredVideo = {
        id: wv.id,
        creatorId: assignedCreatorId,
        caption,
        hashtags: isEat
          ? ['bazaareat', 'food', 'restaurant', 'shoppable', 'vltube']
          : isOrganic
            ? ['organicmarket', 'certifiedorganic', 'cleaningredients', 'shoppable', 'vltube']
            : ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', wv.category],
        visibility: 'public',
        status: 'published',
        videoUrl: wv.videoUrl,
        coverUrl: wv.coverUrl,
        duration: isEat || isOrganic ? 9 : 10,
        hue1: wv.hue1,
        hue2: wv.hue2,
        viewsCount: 19400 + ((i * 521) % 12000),
        completionRate: 0.98,
        likesCount: 5400 + ((i * 193) % 3400),
        commentsCount: 0,
        bookmarksCount: 1320 + ((i * 71) % 900),
        sharesCount: 640 + ((i * 43) % 520),
        soundTrackId: 'original',
        linkedProduct,
        publishedAt: pubIso,
      };
      parsed.videos.push(created);
      existingById.set(wv.id, created);
    } else {
      existing.creatorId = assignedCreatorId;
      existing.videoUrl = wv.videoUrl;
      existing.coverUrl = wv.coverUrl;
      existing.caption = caption;
      existing.duration = isEat ? 9 : 10;
      existing.linkedProduct = linkedProduct;
      existing.soundTrackId = 'original';
    }
  }

  // Register Live-Verified YouTube Product Reviews, Unboxings & Gear Demos paired with OUR closest Sphera Bazaar SKUs ("Buy Ours")
  for (let i = 0; i < YOUTUBE_PRODUCT_SHOWCASE_VIDEOS.length; i++) {
    const yp = YOUTUBE_PRODUCT_SHOWCASE_VIDEOS[i];
    const assignedCreatorId = diverseCreatorPool[(i + 7) % diverseCreatorPool.length] || uMaya;
    const caption = `🛍️ ${yp.title} — ${yp.buyOursPitch} ${yp.hashtags.map((h) => `#${h}`).join(' ')}`;
    const videoUrl = `https://www.youtube.com/watch?v=${yp.ytId}`;
    const coverUrl = `https://i.ytimg.com/vi/${yp.ytId}/hqdefault.jpg`;
    const existing = existingById.get(yp.id);
    if (!existing) {
      const pubIso = new Date(Date.now() - (i + 3) * 28 * 60 * 1000).toISOString();
      const created: StoredVideo = {
        id: yp.id,
        creatorId: assignedCreatorId,
        caption,
        hashtags: yp.hashtags,
        visibility: 'public',
        status: 'published',
        videoUrl,
        coverUrl,
        duration: yp.duration,
        hue1: 215,
        hue2: 160,
        viewsCount: yp.viewsCount,
        completionRate: 0.94,
        likesCount: yp.likesCount,
        commentsCount: 0,
        bookmarksCount: Math.round(yp.likesCount * 0.14),
        sharesCount: Math.round(yp.likesCount * 0.08),
        soundTrackId: 'original',
        linkedProduct: yp.linkedProduct,
        publishedAt: pubIso,
      };
      parsed.videos.push(created);
      existingById.set(yp.id, created);
    } else {
      existing.caption = caption;
      existing.videoUrl = videoUrl;
      existing.coverUrl = coverUrl;
      existing.linkedProduct = yp.linkedProduct;
    }
  }

  // Register Wave 6 All-Pillars + Wave 7 VL Market + Wave 8 & Wave 9 Kling 4.0 Flash Full-Motion AI Video Commercials
  const allWave6And7Commercials = [
    ...OMNI_WAVE6_ALL_PILLARS_VIDEOS,
    ...OMNI_WAVE7_VL_MARKET_VIDEOS,
    ...KLING_WAVE8_VL_MARKET_VIDEOS,
    ...KLING_WAVE9_VL_MARKET_VIDEOS,
  ];
  for (let i = 0; i < allWave6And7Commercials.length; i++) {
    const w6 = allWave6And7Commercials[i];
    const assignedCreatorId = diverseCreatorPool[(i + 11) % diverseCreatorPool.length] || uMaya;
    const isEat = w6.pillar === 'bazaar_eat';
    const isMb = w6.pillar === 'music_books';
    const isOrganic = w6.subCategory === 'organic_market' || w6.brand.toLowerCase().includes('organic');
    const priceFmt = w6.priceDisplay || (isMb ? 'Free Stream' : `$${Number(w6.priceUsd || 29.99).toFixed(2)}`);
    const caption = isEat
      ? `🍽️ ${w6.title} — Fresh Local Delivery (${priceFmt} on Bazaar Eat & VibeLoop) ✨ Tap 🍽️ Order below! #bazaareat #food #restaurant #shoppable #vltube`
      : isMb
        ? `🎧 ${w6.title} — (${priceFmt} on VibeLoop Music & Books) ✨ Tap below to Listen or Read Free! #musicandbooks #audiobooks #books #music #vltube`
        : isOrganic
          ? `🌿 ${w6.title} — Certified Organic (${priceFmt} on Bazaar & VibeLoop Market) ✨ Tap 🌿 Shop below! #organicmarket #certifiedorganic #shoppable #vltube`
          : `🎬 ${w6.title} — (${priceFmt} on VibeLoop Market & ${w6.brand}) ✨ Tap ⚡ Quick Buy below! #newarrival #vibeloopmarket #spherabazaar #shoppable #${w6.subCategory.replace(/[^a-z0-9]/gi, '')}`;
    const hashtags = isEat
      ? ['bazaareat', 'food', 'restaurant', 'shoppable', 'vltube']
      : isMb
        ? ['musicandbooks', 'audiobooks', 'books', 'music', 'vltube']
        : isOrganic
          ? ['organicmarket', 'certifiedorganic', 'shoppable', 'vltube']
          : ['newarrival', 'vibeloopmarket', 'spherabazaar', 'shoppable', 'vltube'];
    const linkedProduct: any = {
      id: w6.productId,
      title: w6.title,
      priceUsd: Number(w6.priceUsd || 0),
      priceDisplay: priceFmt,
      isFreeMedia: Boolean(w6.isFreeMedia),
      imageUrl: w6.productImageUrl || w6.coverUrl,
      ctaText: w6.ctaText,
      brand: w6.brand,
      pillarBadge: w6.pillarBadge,
      sku: String(w6.productId || w6.id).toUpperCase(),
      adPillar: w6.pillar,
      ...(w6.musicBooksTab ? { musicBooksTab: w6.musicBooksTab } : {}),
      ...(w6.musicBooksItemId ? { musicBooksItemId: w6.musicBooksItemId } : {}),
      ...(w6.musicBooksQuery ? { musicBooksQuery: w6.musicBooksQuery } : {}),
      ...(w6.eatKitchenName ? { eatKitchenName: w6.eatKitchenName } : {}),
    };
    const existing = existingById.get(w6.id);
    if (!existing) {
      const pubIso = new Date(Date.now() - (i + 2) * 11 * 60 * 1000).toISOString();
      const created: StoredVideo = {
        id: w6.id,
        creatorId: assignedCreatorId,
        caption,
        hashtags,
        visibility: 'public',
        status: 'published',
        videoUrl: w6.videoUrl,
        coverUrl: w6.coverUrl || w6.productImageUrl,
        duration: w6.duration || 10,
        hue1: 162,
        hue2: 38,
        viewsCount: 21400 + ((i * 613) % 14000),
        completionRate: 0.99,
        likesCount: 5900 + ((i * 211) % 3600),
        commentsCount: 0,
        bookmarksCount: 1480 + ((i * 79) % 940),
        sharesCount: 710 + ((i * 47) % 560),
        soundTrackId: 'original',
        linkedProduct,
        publishedAt: pubIso,
      };
      parsed.videos.push(created);
      existingById.set(w6.id, created);
    } else {
      existing.creatorId = assignedCreatorId;
      existing.videoUrl = w6.videoUrl;
      existing.coverUrl = w6.coverUrl || w6.productImageUrl;
      existing.caption = caption;
      existing.hashtags = hashtags;
      existing.duration = w6.duration || 10;
      existing.linkedProduct = linkedProduct;
      existing.soundTrackId = 'original';
    }
  }

  // Register Curated Widescreen VL Tube Movies, Music, AI/Tech & Culinary Pack (45 verified HD streams)
  for (let i = 0; i < VL_TUBE_CURATED_PACK.length; i++) {
    const tv = VL_TUBE_CURATED_PACK[i];
    const assignedTubeCreatorId = diverseCreatorPool[(i + 7) % diverseCreatorPool.length] || uNora;
    const tagList = Array.from(new Set(['vltube', tv.category, ...tv.tags]));
    const caption = `📺 ${tv.title} · ${tv.authorName} ${tagList.map((t) => `#${t}`).join(' ')}`;
    const existing = existingById.get(tv.id);
    if (!existing) {
      const pubIso = new Date(Date.now() - (i + 90) * 18 * 60 * 1000).toISOString();
      const created: StoredVideo = {
        id: tv.id,
        creatorId: assignedTubeCreatorId,
        caption,
        hashtags: tagList,
        visibility: 'public',
        status: 'published',
        videoUrl: tv.videoUrl,
        coverUrl: tv.coverUrl,
        duration: tv.duration,
        hue1: 210,
        hue2: 348,
        viewsCount: 28500 + ((i * 937) % 45000),
        completionRate: 0.94,
        likesCount: 6200 + ((i * 311) % 8500),
        commentsCount: 0,
        bookmarksCount: 1650 + ((i * 89) % 1400),
        sharesCount: 780 + ((i * 53) % 690),
        soundTrackId: 'original',
        publishedAt: pubIso,
      };
      parsed.videos.push(created);
      existingById.set(tv.id, created);
    } else {
      existing.creatorId = assignedTubeCreatorId;
      existing.videoUrl = tv.videoUrl;
      existing.coverUrl = tv.coverUrl;
      existing.caption = caption;
      existing.duration = tv.duration;
      existing.hashtags = tagList;
    }
  }

  // Register & Front-Load 42 Live-Verified Current (2025-2026) Global Full-Length Movies & Studio Theatrical Previews
  // (Hollywood Full Movies, Nollywood & Ghana 2026 Hits, Bollywood/Pan-India 4K, East Asia ENGSUB Action/Sci-Fi, Feature Docs & IMAX Previews)
  const globalMoviesNewFront: StoredVideo[] = [];
  for (let i = 0; i < GLOBAL_CURRENT_MOVIES_PACK.length; i++) {
    const gm = GLOBAL_CURRENT_MOVIES_PACK[i];
    const assignedMovieCreatorId = diverseCreatorPool[(i + 3) % diverseCreatorPool.length] || uNora;
    const pairedOmni = allOmniWaveVideos[i % Math.max(1, allOmniWaveVideos.length)];
    const linkedProduct = pairedOmni
      ? {
          id: pairedOmni.productId,
          title: pairedOmni.title,
          priceUsd: pairedOmni.priceUsd,
          imageUrl: pairedOmni.productImageUrl || pairedOmni.coverUrl,
          ctaText: 'Quick Buy',
          brand: pairedOmni.brand || 'VibeLoop · Sphera Bazaar',
          sku: String(pairedOmni.productId || pairedOmni.id).toUpperCase(),
        }
      : null;
    const tagList = Array.from(
      new Set(['vltube', 'globalsync', '2026cinema', 'movies', gm.bucket, ...gm.tags])
    );
    const badgePrefix = gm.isFullMovie ? '🎬 FULL MOVIE · ' : '🍿 2026 CINEMA · ';
    const caption = `${badgePrefix}${gm.title} (${gm.regionLabel} · ${gm.studio}) ${tagList
      .map((t) => `#${t}`)
      .join(' ')}`;
    const videoUrl = `https://www.youtube.com/watch?v=${gm.ytId}`;
    const coverUrl = `https://i.ytimg.com/vi/${gm.ytId}/hqdefault.jpg`;
    const existing = existingById.get(gm.id);
    if (!existing) {
      const created: StoredVideo = {
        id: gm.id,
        creatorId: assignedMovieCreatorId,
        caption,
        hashtags: tagList,
        visibility: 'public',
        status: 'published',
        broadcastMode: 'tv_broadcast',
        videoUrl,
        coverUrl,
        duration: gm.durationSec,
        hue1: 214,
        hue2: 162,
        viewsCount: gm.viewsCount,
        completionRate: 0.96,
        likesCount: Math.max(1800, Math.round(gm.viewsCount * 0.032)),
        commentsCount: 0,
        bookmarksCount: Math.max(420, Math.round(gm.viewsCount * 0.008)),
        sharesCount: Math.max(190, Math.round(gm.viewsCount * 0.004)),
        soundTrackId: 'original',
        linkedProduct,
        publishedAt: gm.publishedAt,
      };
      globalMoviesNewFront.push(created);
      existingById.set(gm.id, created);
    } else {
      existing.creatorId = assignedMovieCreatorId;
      existing.videoUrl = videoUrl;
      existing.coverUrl = coverUrl;
      existing.caption = caption;
      existing.duration = gm.durationSec;
      existing.hashtags = tagList;
      existing.linkedProduct = linkedProduct;
      existing.publishedAt = gm.publishedAt;
    }
  }
  if (globalMoviesNewFront.length > 0) {
    parsed.videos.unshift(...globalMoviesNewFront);
  }
  // Note: Static PowerPoint slide clips (BAZAAR_CATALOG_VIDEOS / vid-bzr-*) are intentionally excluded from video feeds
  // so only crystal-clear, full-motion HD videos play across For You, VL Tube, Watch Party, and Ad Rails.
  // Automatically upgrade any silent stock Mixkit or sample-* MP4 to its mastered 48kHz stereo Blob MP4
  const SILENT_MP4_AUDIO_UPGRADES: Record<string, string> = {
    'https://assets.mixkit.co/videos/40031/40031-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_40031_afrobeats_dance.mp4',
    'https://assets.mixkit.co/videos/4344/4344-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_4344_midnight_dj.mp4',
    'https://assets.mixkit.co/videos/40032/40032-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_40032_street_cypher.mp4',
    'https://assets.mixkit.co/videos/48883/48883-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_48883_street_trivia.mp4',
    'https://assets.mixkit.co/videos/48884/48884-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_48884_client_pov.mp4',
    'https://assets.mixkit.co/videos/42466/42466-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_42466_sizzling_wok.mp4',
    'https://assets.mixkit.co/videos/42465/42465-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_42465_smash_burger.mp4',
    'https://assets.mixkit.co/videos/4752/4752-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_4752_barista_coffee.mp4',
    'https://assets.mixkit.co/videos/308/308-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_308_creator_desk.mp4',
    'https://assets.mixkit.co/videos/1222/1222-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_1222_ai_coding.mp4',
    'https://assets.mixkit.co/videos/43548/43548-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_43548_basketball.mp4',
    'https://assets.mixkit.co/videos/43549/43549-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_43549_stadium_sprint.mp4',
    'https://assets.mixkit.co/videos/43550/43550-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_43550_sideline_hype.mp4',
    'https://assets.mixkit.co/videos/44472/44472-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_44472_coastal_sunset.mp4',
    'https://assets.mixkit.co/videos/41576/41576-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_41576_penthouse_founder.mp4',
    'https://assets.mixkit.co/videos/34487/34487-720.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/mixkit_34487_studio_craft.mp4',
    'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/videos/sample-1164.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/sample_1164_golden_waves.mp4',
    'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/videos/sample-4832.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/sample_4832_city_walk.mp4',
    'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/videos/sample-24071.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/sample_24071_office_window.mp4',
    'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/videos/sample-39767.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/sample_39767_family_trail.mp4',
    'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/videos/sample-4115.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/sample_4115_alpine_clouds.mp4',
    'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/videos/sample-45905.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/sample_45905_drone_mine.mp4',
    'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/videos/sample-1181.mp4': 'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-audio-v1/sample_1181_spring_blossoms.mp4',
  };

  for (let vIdx = 0; vIdx < parsed.videos.length; vIdx++) {
    const v = parsed.videos[vIdx];
    const vidStr = String(v.id || '');
    if (vidStr.startsWith('vid-gsync-') && diverseCreatorPool.length > 0) {
      let idHash = 0;
      for (let c = 0; c < vidStr.length; c++) {
        idHash = (idHash * 31 + vidStr.charCodeAt(c)) >>> 0;
      }
      v.creatorId = diverseCreatorPool[(idHash + vIdx) % diverseCreatorPool.length];
    }
    if (v.videoUrl && SILENT_MP4_AUDIO_UPGRADES[v.videoUrl]) {
      v.videoUrl = SILENT_MP4_AUDIO_UPGRADES[v.videoUrl];
    }
    if (v.videoUrl && FASTSTART_VIDEO_UPGRADES[v.videoUrl]) {
      v.videoUrl = FASTSTART_VIDEO_UPGRADES[v.videoUrl];
    }
    if (!v.soundTrackId) {
      v.soundTrackId =
        v.id === 'vid-101'
          ? 'trk-cinematic'
          : v.id === 'vid-102'
          ? 'trk-acoustic'
          : v.id === 'vid-103'
          ? 'trk-lofi'
          : 'original';
    }
    if (!Array.isArray(v.captions)) {
      v.captions = generateTimedCaptions(v.caption, v.duration || 15);
    }
    if (typeof v.duetsCount !== 'number') {
      v.duetsCount = 0;
    }
    if (v.takeawayCard === undefined) {
      if (v.id === 'vid-101') {
        v.takeawayCard = {
          title: '3-Point Smartphone Lighting Checklist',
          bullets: [
            'Place key lamp 45° off-axis above eye level',
            'Bounce harsh desk LED off a white wall for soft diffusion',
            'Add a warm back-corner accent lamp for depth separation',
          ],
          ctaLabel: 'Explore #filmmaking Clips →',
          ctaUrl: '/discover?q=%23filmmaking',
        };
      } else if (v.id === 'vid-102') {
        v.takeawayCard = {
          title: '45-Second Chili Garlic Noodle Ingredients',
          bullets: [
            '2 tbsp minced garlic + 1 tbsp chili crisp in hot neutral oil',
            '1 tbsp light soy sauce + 1 tsp black vinegar',
            'Toss boiled noodles with 2 tbsp starchy noodle water',
          ],
          ctaLabel: 'More #culinary Recipes →',
          ctaUrl: '/discover?q=%23culinary',
        };
      } else if (v.id === 'vid-new-arrival-sphera-01' || v.id === 'vid-new-arrival-kling4-01' || v.id === 'vid-new-arrival-4scene-01') {
        v.takeawayCard = {
          title: 'SPHERA-BAZAAR 2026 New Arrival Bundle',
          bullets: [
            '4K Mirrorless Creator Camera with fast prime optics',
            '32-Bit Wireless Broadcast Microphone Kit with AI noise isolation',
            'Bi-Color Studio LED Aura Panel + 3-Axis Gimbal — ships VLEF Express',
          ],
          ctaLabel: 'Shop New Arrival on VL Market →',
          ctaUrl: '/?view=market',
        };
      } else if (v.id === 'vid-103') {
        v.takeawayCard = {
          title: 'Thumb-Friendly Mobile UI Rules',
          bullets: [
            'Keep primary actions inside the bottom 35% thumb arc',
            'Minimum 44×44px touch targets with 8px spacing',
            'Move destructive controls out of one-handed swipe paths',
          ],
          ctaLabel: 'Browse #design Teardowns →',
          ctaUrl: '/discover?q=%23design',
        };
      }
    }
  }
  return parsed;
}

function getCloudDbBlobPath(): string {
  const tok = process.env.BLOB_READ_WRITE_TOKEN || '';
  const sig = createHmac('sha256', SESSION_SECRET).update(tok).digest('hex').slice(0, 28);
  return `_state/vibeloop-db-${sig}.json`;
}

function getCloudDbVersionPrefix(): string {
  return getCloudDbBlobPath().replace(/\.json$/, '/v-');
}

/* ============================================================================================
 * POSTGRES (Neon) — primary data store when DATABASE_URL is set
 * --------------------------------------------------------------------------------------------
 *  app_state(id=1, data jsonb, version)  → whole feed DB with COMPARE-AND-SWAP saves (no lost updates)
 *  registry_users                         → one row per account, UNIQUE email + UNIQUE username
 *  registry_journal                       → append-only backup log of account events
 * Falls back to Vercel Blob / local files when DATABASE_URL is not configured.
 * ========================================================================================== */
let _sql: NeonQueryFunction<false, false> | null | undefined;
let _neonCircuitDownUntil = 0;

function isNeonHealthy(): boolean {
  return Date.now() >= _neonCircuitDownUntil;
}

function markNeonUnhealthy(cooldownMs = 90_000) {
  _neonCircuitDownUntil = Date.now() + cooldownMs;
  _schemaReady = null;
}

function withFastTimeout<T>(promise: Promise<T>, ms = 1400): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('DB_FAST_TIMEOUT')), ms);
    promise.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      }
    );
  });
}

function getSql(): NeonQueryFunction<false, false> | null {
  if (!isNeonHealthy()) return null;
  if (_sql !== undefined) return _sql;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  _sql = url ? neon(url) : null;
  return _sql;
}
let _schemaReady: Promise<void> | null = null;
function ensureSchema(): Promise<void> {
  const sql = getSql();
  if (!sql) return Promise.resolve();
  if (!_schemaReady) {
    _schemaReady = withFastTimeout(
      (async () => {
        await Promise.all([
          sql`CREATE TABLE IF NOT EXISTS app_state (
            id int PRIMARY KEY, data jsonb NOT NULL, version bigint NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS registry_users (
            email text PRIMARY KEY, username_key text NOT NULL UNIQUE, data jsonb NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS registry_journal (
            id bigserial PRIMARY KEY, event text NOT NULL, email text NOT NULL, data jsonb NOT NULL, at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS video_drafts (
            id text PRIMARY KEY, creator_id text NOT NULL, data jsonb NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS playlists (
            id text PRIMARY KEY, creator_id text NOT NULL, data jsonb NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS podcast_episodes (
            id text PRIMARY KEY, creator_id text NOT NULL, category text NOT NULL DEFAULT 'Tech & AI', data jsonb NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS email_invites (
            id text PRIMARY KEY, code text NOT NULL UNIQUE, sender_id text, recipient_email text, data jsonb NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS email_settings (
            owner_id text PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS auth_sessions (
            sid text PRIMARY KEY, user_id text NOT NULL, email text NOT NULL DEFAULT '', username text NOT NULL DEFAULT '',
            ip_hash text, ua_hash text, created_at timestamptz NOT NULL DEFAULT now(),
            expires_at timestamptz NOT NULL, revoked_at timestamptz)`,
          sql`CREATE TABLE IF NOT EXISTS live_room_closures (
            room_id text PRIMARY KEY, closed_at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS education_decks (
            id text PRIMARY KEY, room_id text, owner_id text, data jsonb NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS education_materials (
            id text PRIMARY KEY, room_id text NOT NULL, owner_id text, data jsonb NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS live_room_presentations (
            room_id text PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`,
          sql`CREATE TABLE IF NOT EXISTS live_rooms_meta (
            room_id text PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`,
        ]);
      })(),
      1400
    ).catch((e) => {
      markNeonUnhealthy();
      throw e;
    });
  }
  return _schemaReady;
}

function setDbMeta(db: DevDatabase, meta: DbMeta) {
  Object.defineProperty(db, '__meta', { value: meta, enumerable: false, writable: true, configurable: true });
}

/** One-time bootstrap: newest feed DB saved in Vercel Blob (so nothing is lost when switching to Postgres). */
async function loadLatestBlobDb(): Promise<DevDatabase | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  try {
    const basePath = getCloudDbBlobPath();
    const { blobs } = await listBlobs({ prefix: basePath.replace(/\.json$/, ''), limit: 200 });
    const versions = blobs
      .filter((b) => b.pathname.startsWith(getCloudDbVersionPrefix()))
      .sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
    const entry = versions[0] || blobs.find((b) => b.pathname === basePath);
    if (!entry) return null;
    const data = await fetchJson<DevDatabase>(entry.url);
    return data ? normalizeLoadedDb(data) : null;
  } catch {
    return null;
  }
}

async function readDbPg(sql: NeonQueryFunction<false, false>): Promise<DevDatabase> {
  await ensureSchema();
  let rows = (await sql`SELECT data, version FROM app_state WHERE id = 1`) as any[];
  if (!rows.length) {
    const initial = (await loadLatestBlobDb()) || createInitialSeed();
    await sql`INSERT INTO app_state (id, data, version) VALUES (1, ${JSON.stringify(initial)}::jsonb, 1) ON CONFLICT (id) DO NOTHING`;
    rows = (await sql`SELECT data, version FROM app_state WHERE id = 1`) as any[];
  }
  const parsed = normalizeLoadedDb(rows[0].data as DevDatabase);
  setDbMeta(parsed, { seen: new Set(), baseKeys: snapshotKeys(parsed), version: Number(rows[0].version) });
  try {
    writeDb(parsed); // local mirror for same-instance helpers
  } catch {}
  return parsed;
}

async function writeDbPg(sql: NeonQueryFunction<false, false>, db: DevDatabase): Promise<void> {
  await ensureSchema();
  const meta: DbMeta = (db as any).__meta || { seen: new Set<string>(), baseKeys: {} };
  for (let attempt = 0; attempt < 40; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 15 + Math.random() * 60)); // jitter under heavy contention
    if (meta.version === undefined) {
      const cur = (await sql`SELECT data, version FROM app_state WHERE id = 1`) as any[];
      if (cur.length) {
        mergeFromOther(db, normalizeLoadedDb(cur[0].data as DevDatabase), meta);
        meta.version = Number(cur[0].version);
      } else {
        await sql`INSERT INTO app_state (id, data, version) VALUES (1, ${JSON.stringify(db)}::jsonb, 1) ON CONFLICT (id) DO NOTHING`;
        meta.version = 1;
        setDbMeta(db, meta);
        return;
      }
    }
    // Compare-and-swap: only succeeds if nobody saved since we read (version unchanged)
    const res = (await sql`UPDATE app_state SET data = ${JSON.stringify(db)}::jsonb, version = version + 1, updated_at = now()
      WHERE id = 1 AND version = ${meta.version} RETURNING version`) as any[];
    if (res.length) {
      meta.version = Number(res[0].version);
      setDbMeta(db, meta);
      return;
    }
    // Someone else saved first → merge their new rows into ours and retry
    const cur = (await sql`SELECT data, version FROM app_state WHERE id = 1`) as any[];
    mergeFromOther(db, normalizeLoadedDb(cur[0].data as DevDatabase), meta);
    meta.version = Number(cur[0].version);
  }
  throw new Error('Could not save after several retries — please try again.');
}

export function readDb(): DevDatabase {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(DB_FILE)) {
    const seed = createInitialSeed();
    writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  const parsed = JSON.parse(readFileSync(DB_FILE, 'utf8')) as DevDatabase;
  return normalizeLoadedDb(parsed);
}

let _memDbCache: { db: DevDatabase; at: number } | null = null;
let _memDbInFlight: Promise<DevDatabase> | null = null;
const MEM_DB_TTL_MS = 4500;

async function readDbAsyncUncached(): Promise<DevDatabase> {
  const sql = getSql();
  if (sql) {
    try {
      const db = await withFastTimeout(readDbPg(sql), 1500);
      const mMeta: DbMeta = (db as any).__meta || {};
      mongoSaveAppState(db, mMeta.version || 1).catch(() => {});
      return db;
    } catch {
      markNeonUnhealthy();
      // Fallback to MongoDB Atlas app_state mirror or Vercel Blob when Neon compute is sleeping/transient
    }
  }
  const mongoState = await withFastTimeout(mongoGetAppState(), 1400).catch(() => null);
  if (mongoState && mongoState.data) {
    const parsed = normalizeLoadedDb(mongoState.data as DevDatabase);
    setDbMeta(parsed, { seen: new Set(), baseKeys: snapshotKeys(parsed), version: mongoState.version });
    try {
      writeDb(parsed);
    } catch {}
    return parsed;
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return readDb();
  }
  try {
    // The blob CDN ignores query strings and caches overwritten URLs, so every save is written
    // to a brand-new pathname. list() is strongly consistent, so the newest version always wins.
    const basePath = getCloudDbBlobPath();
    const { blobs } = await withFastTimeout(
      listBlobs({ prefix: basePath.replace(/\.json$/, ''), limit: 200 }),
      1600
    );
    const versions = blobs
      .filter((b) => b.pathname.startsWith(`${getCloudDbVersionPrefix()}`))
      .sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
    const legacy = blobs.find((b) => b.pathname === basePath);
    const entry = versions[0] || legacy;
    if (entry) {
      const res = await withFastTimeout(fetch(entry.url, { cache: 'no-store' }), 1600);
      if (res.ok) {
        const parsed = normalizeLoadedDb((await res.json()) as DevDatabase);
        // Remember which version we read + the rows it contained (used to merge on save)
        Object.defineProperty(parsed, '__meta', {
          value: { seen: new Set(versions.map((v) => v.pathname)), baseKeys: snapshotKeys(parsed) } as DbMeta,
          enumerable: false,
          writable: true,
          configurable: true,
        });
        writeDb(parsed);
        mongoSaveAppState(parsed, versions.length || 1).catch(() => {});
        return parsed;
      }
    }
    if (blobs.length === 0) {
      const initial = readDb();
      writeDbAsync(initial).catch(() => {});
      return initial;
    }
  } catch {
    // Transient error: fall back to the local copy without overwriting the cloud DB
  }
  const fallbackDb = readDb();
  mongoSaveAppState(fallbackDb, 1).catch(() => {});
  return fallbackDb;
}

export async function readDbAsync(): Promise<DevDatabase> {
  if (_memDbCache && Date.now() - _memDbCache.at < MEM_DB_TTL_MS) {
    return _memDbCache.db;
  }
  if (_memDbInFlight) {
    return _memDbInFlight;
  }
  _memDbInFlight = readDbAsyncUncached()
    .then((db) => {
      _memDbCache = { db, at: Date.now() };
      _memDbInFlight = null;
      return db;
    })
    .catch((err) => {
      _memDbInFlight = null;
      throw err;
    });
  return _memDbInFlight;
}

export function pushNotification(
  db: DevDatabase,
  entry: {
    recipientId: string;
    actorId: string | null;
    type: 'like' | 'comment' | 'reply' | 'mention' | 'follow' | 'tip' | 'duet' | 'moderation_notice';
    entityId?: string;
    message: string;
  }
) {
  if (entry.actorId && entry.recipientId === entry.actorId) return;
  if (!Array.isArray(db.notifications)) db.notifications = [];
  db.notifications.unshift({
    id: randomUUID(),
    recipientId: entry.recipientId,
    actorId: entry.actorId,
    type: entry.type,
    entityId: entry.entityId,
    message: entry.message,
    readAt: null,
    createdAt: new Date().toISOString(),
  });
}

export function writeDb(db: DevDatabase): void {
  _memDbCache = { db, at: Date.now() };
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

export async function writeDbAsync(db: DevDatabase): Promise<void> {
  _memDbCache = { db, at: Date.now() };
  writeDb(db);
  const meta0: DbMeta = (db as any).__meta || { seen: new Set<string>(), baseKeys: {} };
  await mongoSaveAppState(db, (meta0.version || 1) + 1).catch(() => {});
  const pg = getSql();
  if (pg) {
    try {
      await withFastTimeout(writeDbPg(pg, db), 1800);
      return;
    } catch {
      markNeonUnhealthy();
      // Neon transient error: already persisted to MongoDB Atlas app_state & fall through to Vercel Blob backup
    }
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;

  // Optimistic-concurrency save: if another request saved a newer version since we read, MERGE its
  // new rows (new videos, users, comments, likes…) into ours instead of overwriting them, then
  // re-check after writing so a simultaneous save can never silently drop a freshly posted video.
  const meta: DbMeta = (db as any).__meta || { seen: new Set<string>(), baseKeys: {} };
  const prefix = getCloudDbVersionPrefix();
  let myPath = '';
  for (let attempt = 0; attempt < 4; attempt++) {
    let mergedSomething = false;
    try {
      const { blobs } = await listBlobs({ prefix, limit: 200 });
      const unseen = blobs
        .filter((b) => b.pathname.startsWith(prefix) && !meta.seen.has(b.pathname) && b.pathname !== myPath)
        .sort((a, b) => (a.pathname < b.pathname ? -1 : 1));
      for (const v of unseen) {
        const other = await fetchJson<DevDatabase>(v.url);
        meta.seen.add(v.pathname);
        if (other) {
          mergeFromOther(db, normalizeLoadedDb(other), meta);
          mergedSomething = true;
        }
      }
    } catch {
      // if listing fails we still write below (best effort)
    }
    if (attempt > 0 && !mergedSomething) break; // verified: nobody slipped in after our last save

    myPath = `${prefix}${ts14()}-${randomBytes(3).toString('hex')}.json`;
    await putBlob(myPath, JSON.stringify(db), {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    meta.seen.add(myPath);
  }
  setDbMeta(db, meta);

  // Best-effort cleanup of older versions (keep the newest 12)
  try {
    const { blobs } = await listBlobs({ prefix, limit: 200 });
    const old = blobs
      .sort((a, b) => (a.pathname < b.pathname ? 1 : -1))
      .slice(12)
      .map((b) => b.url);
    if (old.length > 0) await delBlob(old);
  } catch {
    // Non-fatal
  }
}

// ---- merge helpers for the optimistic-concurrency save above ----
interface DbMeta {
  seen: Set<string>;
  baseKeys: Record<string, Set<string>>;
  version?: number;
}
const MERGE_COLLECTIONS: Array<[string, (x: any) => string]> = [
  ['users', (x) => x.id],
  ['profiles', (x) => x.userId],
  ['videos', (x) => x.id],
  ['drafts', (x) => x.id],
  ['playlists', (x) => x.id],
  ['podcastEpisodes', (x) => x.id],
  ['emailInvites', (x) => x.id],
  ['follows', (x) => `${x.followerId}|${x.followedId}`],
  ['likes', (x) => `${x.userId}|${x.videoId}`],
  ['bookmarks', (x) => `${x.userId}|${x.videoId}`],
  ['comments', (x) => x.id],
  ['notifications', (x) => x.id],
  ['tips', (x) => x.id],
  ['blocks', (x) => `${x.blockerId}|${x.blockedId}`],
  ['reports', (x) => x.id],
  ['auditLogs', (x) => x.id],
];

function snapshotKeys(db: DevDatabase): Record<string, Set<string>> {
  const out: Record<string, Set<string>> = {};
  for (const [name, keyFn] of MERGE_COLLECTIONS) {
    const arr = (db as any)[name];
    out[name] = new Set(Array.isArray(arr) ? arr.map(keyFn) : []);
  }
  return out;
}

/** Adds rows another writer created since our base snapshot; rows we deleted stay deleted. */
function mergeFromOther(db: DevDatabase, other: DevDatabase, meta: DbMeta) {
  for (const [name, keyFn] of MERGE_COLLECTIONS) {
    const theirs = (other as any)[name];
    if (!Array.isArray(theirs)) continue;
    let mine = (db as any)[name];
    if (!Array.isArray(mine)) {
      mine = [];
      (db as any)[name] = mine;
    }
    const have = new Set<string>(mine.map(keyFn));
    const base = meta.baseKeys[name] || (meta.baseKeys[name] = new Set<string>());
    for (const row of theirs) {
      const k = keyFn(row);
      if (!have.has(k) && !base.has(k)) {
        mine.push(row);
        have.add(k);
      }
      base.add(k);
    }
  }
}

export function isUsernameAvailable(db: DevDatabase, candidate: string, excludeUserId?: string): boolean {
  const cleaned = normalizeUsername(candidate);
  if (!/^[a-zA-Z0-9_.]{3,30}$/.test(cleaned)) return false;
  const key = usernameKey(cleaned);
  return !db.profiles.some(
    (p) => usernameKey(p.username) === key && p.userId !== excludeUserId
  );
}

/* ============================================================================================
 * DURABLE USER REGISTRY + BACKUP JOURNAL
 * --------------------------------------------------------------------------------------------
 * The shared feed DB is a single JSON document, so two simultaneous saves can overwrite each other.
 * Accounts must never be lost that way, so every account lives in its OWN immutable files:
 *   _users/<sig>/e-<emailHash>/v-<ts>.json   → account versions (newest wins; password changes add a version)
 *   _users/<sig>/n-<usernameHash>.json       → atomic username claim (create-only → no duplicate handles)
 *   _backup/<sig>/<ts>-<event>-<hash>.json   → append-only backup journal of every register/reset/import
 * Local dev (no Blob token) uses .data/user-registry.json + .data/backups/.
 * ========================================================================================== */

export interface RegistryUser {
  id: string;
  email: string;
  passwordHash: string;
  role: 'user' | 'moderator' | 'admin';
  status: 'active' | 'suspended' | 'pending_deletion' | 'deleted';
  emailVerified: boolean;
  username: string;
  displayName: string;
  avatarColor: string;
  createdAt: string;
  updatedAt: string;
}

const hashId = (s: string) =>
  createHmac('sha256', SESSION_SECRET).update(String(s).trim().toLowerCase()).digest('hex').slice(0, 32);

function registryRoot(): string {
  const tok = process.env.BLOB_READ_WRITE_TOKEN || '';
  const sig = createHmac('sha256', SESSION_SECRET).update(tok).digest('hex').slice(0, 24);
  return `_users/${sig}`;
}
function backupRoot(): string {
  return registryRoot().replace(/^_users\//, '_backup/');
}
const ts14 = () => String(Date.now()).padStart(14, '0');
const REGISTRY_FILE = join(DATA_DIR, 'user-registry.json');
const BACKUP_DIR = join(DATA_DIR, 'backups');

function localRegistryRead(): Record<string, RegistryUser> {
  try {
    if (existsSync(REGISTRY_FILE)) return JSON.parse(readFileSync(REGISTRY_FILE, 'utf8'));
  } catch {}
  return {};
}
function localRegistryWrite(map: Record<string, RegistryUser>) {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(REGISTRY_FILE, JSON.stringify(map, null, 2), 'utf8');
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function registryFindByEmail(email: string): Promise<RegistryUser | null> {
  const key = normalizeEmail(email);
  if (!key) return null;
  const mongoUser = await mongoRegistryFindByEmail(key);
  if (mongoUser) return mongoUser as RegistryUser;
  const pg = getSql();
  if (pg) {
    try {
      await ensureSchema();
      const rows = (await pg`SELECT data FROM registry_users WHERE email = ${key}`) as any[];
      if (rows.length) {
        const found = rows[0].data as RegistryUser;
        mongoRegistryUpdateUser(key, usernameKey(found.username), found).catch(() => {});
        return found;
      }
    } catch {
      // Fallback to Blob / local when Neon is unreachable
    }
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return localRegistryRead()[key] || null;
  }
  try {
    const { blobs } = await listBlobs({ prefix: `${registryRoot()}/e-${hashId(key)}/`, limit: 200 });
    const newest = blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1))[0];
    if (!newest) return null;
    const blobUser = await fetchJson<RegistryUser>(newest.url);
    if (blobUser) {
      mongoRegistryUpdateUser(key, usernameKey(blobUser.username), blobUser).catch(() => {});
    }
    return blobUser;
  } catch {
    return null;
  }
}

export async function registryUsernameTaken(username: string): Promise<boolean> {
  const key = usernameKey(normalizeUsername(username));
  const mongoTaken = await mongoRegistryUsernameTaken(key);
  if (mongoTaken === true) return true;
  const pg = getSql();
  if (pg) {
    try {
      await ensureSchema();
      const rows = (await pg`SELECT 1 FROM registry_users WHERE username_key = ${key} LIMIT 1`) as any[];
      if (rows.length > 0) return true;
    } catch {
      // Fallback to Blob / local when Neon is unreachable
    }
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Object.values(localRegistryRead()).some((u) => usernameKey(u.username) === key);
  }
  try {
    const { blobs } = await listBlobs({ prefix: `${registryRoot()}/n-${hashId(key)}`, limit: 5 });
    return blobs.length > 0;
  } catch {
    return false;
  }
}

/** Appends an immutable record to the backup journal (never throws). */
export async function registryJournal(event: string, user: RegistryUser): Promise<void> {
  try {
    const safe = event.replace(/[^a-z_]/gi, '');
    const pg = getSql();
    if (pg) {
      try {
        await ensureSchema();
        await pg`INSERT INTO registry_journal (event, email, data) VALUES (${safe}, ${normalizeEmail(user.email)}, ${JSON.stringify(user)}::jsonb)`;
        return;
      } catch {}
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      if (!existsSync(BACKUP_DIR)) mkdirSync(BACKUP_DIR, { recursive: true });
      writeFileSync(
        join(BACKUP_DIR, `${ts14()}-${safe}-${hashId(user.email).slice(0, 8)}.json`),
        JSON.stringify(user, null, 2),
        'utf8'
      );
      return;
    }
    await putBlob(
      `${backupRoot()}/${ts14()}-${safe}-${hashId(user.email).slice(0, 12)}-${randomBytes(2).toString('hex')}.json`,
      JSON.stringify({ event: safe, at: new Date().toISOString(), user }),
      { access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: false }
    );
  } catch {
    // backup failures must never block sign-in
  }
}

/**
 * Atomically creates an account. Email and username are claimed with create-only writes, so two people
 * can never register the same email/handle even if they submit at the same instant.
 */
export async function registryCreate(
  user: RegistryUser
): Promise<{ ok: true } | { ok: false; reason: 'email_taken' | 'username_taken' }> {
  const emailKey = normalizeEmail(user.email);
  const ukey = usernameKey(user.username);

  // 1. Primary Store: MongoDB Atlas (`registry_users`)
  const mongoRes = await mongoRegistryUpsertUser(emailKey, ukey, user);
  if (mongoRes && !mongoRes.ok) {
    return mongoRes;
  }

  // 2. Secondary Mirror: Neon Postgres (best effort, never blocks registration if Neon is sleeping)
  const pg = getSql();
  if (pg) {
    try {
      await ensureSchema();
      const clash = (await pg`SELECT email, username_key FROM registry_users WHERE email = ${emailKey} OR username_key = ${ukey}`) as any[];
      if (clash.some((r) => r.email === emailKey)) return { ok: false, reason: 'email_taken' };
      if (clash.length) return { ok: false, reason: 'username_taken' };
      await pg`INSERT INTO registry_users (email, username_key, data) VALUES (${emailKey}, ${ukey}, ${JSON.stringify({ ...user, email: emailKey })}::jsonb)`;
      await registryJournal('register', user);
      return { ok: true };
    } catch (e: any) {
      if (String(e?.code) === '23505' || /duplicate key|unique/i.test(String(e?.message))) {
        return /username_key/i.test(String(e?.message) + String(e?.constraint))
          ? { ok: false, reason: 'username_taken' }
          : { ok: false, reason: 'email_taken' };
      }
      // If MongoDB Atlas succeeded, return ok immediately even when Neon throws NeonDbError!
      if (mongoRes?.ok) {
        await registryJournal('register', user);
        return { ok: true };
      }
    }
  }

  if (mongoRes?.ok) {
    await registryJournal('register', user);
    return { ok: true };
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    const map = localRegistryRead();
    if (map[emailKey]) return { ok: false, reason: 'email_taken' };
    if (Object.values(map).some((u) => usernameKey(u.username) === usernameKey(user.username))) {
      return { ok: false, reason: 'username_taken' };
    }
    map[emailKey] = user;
    localRegistryWrite(map);
    await registryJournal('register', user);
    return { ok: true };
  }

  const root = registryRoot();
  const nameClaim = `${root}/n-${hashId(usernameKey(user.username))}.json`;
  try {
    await putBlob(nameClaim, JSON.stringify({ userId: user.id, username: user.username }), {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: false,
    });
  } catch (e: any) {
    if (/already exists/i.test(String(e?.message))) return { ok: false, reason: 'username_taken' };
    throw e;
  }
  try {
    await putBlob(`${root}/e-${hashId(emailKey)}/v-${'0'.repeat(14)}-init.json`, JSON.stringify(user), {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: false,
    });
  } catch (e: any) {
    try {
      await delBlob(`${root}/n-${hashId(usernameKey(user.username))}.json`);
    } catch {}
    if (/already exists/i.test(String(e?.message))) return { ok: false, reason: 'email_taken' };
    throw e;
  }
  await registryJournal('register', user);
  return { ok: true };
}

/** Saves a new version of an existing account (password reset, status change, profile rename). */
export async function registryUpdate(user: RegistryUser, event = 'update'): Promise<void> {
  const next = { ...user, updatedAt: new Date().toISOString() };
  const emailKey = normalizeEmail(next.email);
  await mongoRegistryUpdateUser(emailKey, usernameKey(next.username), next).catch(() => {});
  const pg = getSql();
  if (pg) {
    try {
      await ensureSchema();
      await pg`UPDATE registry_users SET data = ${JSON.stringify(next)}::jsonb, updated_at = now() WHERE email = ${emailKey}`;
    } catch {}
  } else if (!process.env.BLOB_READ_WRITE_TOKEN) {
    const map = localRegistryRead();
    map[emailKey] = next;
    localRegistryWrite(map);
  } else {
    try {
      await putBlob(
        `${registryRoot()}/e-${hashId(emailKey)}/v-${ts14()}-${randomBytes(3).toString('hex')}.json`,
        JSON.stringify(next),
        { access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: false }
      );
    } catch {}
  }
  await registryJournal(event, next);
}

/** Ensures a legacy account (created before the registry existed) is also stored in the registry. */
export async function registryAdoptLegacy(user: StoredUser, profile?: StoredProfile | null): Promise<void> {
  const existing = await registryFindByEmail(user.email);
  if (existing) return;
  const now = new Date().toISOString();
  const rec: RegistryUser = {
    id: user.id,
    email: normalizeEmail(user.email),
    passwordHash: user.passwordHash,
    role: user.role,
    status: user.status,
    emailVerified: user.emailVerified,
    username: profile?.username || normalizeEmail(user.email).split('@')[0],
    displayName: profile?.displayName || profile?.username || 'Creator',
    avatarColor: profile?.avatarColor || '#A3E635',
    createdAt: user.createdAt || now,
    updatedAt: now,
  };
  const res = await registryCreate(rec);
  if (!res.ok && res.reason === 'username_taken') {
    const emailKey = normalizeEmail(rec.email);
    await mongoRegistryUpdateUser(emailKey, `${usernameKey(rec.username)}~${rec.id}`, rec).catch(() => {});
  }
}

/** Full export of every registered account (newest version of each). */
export async function registryExportAll(): Promise<RegistryUser[]> {
  const merged = new Map<string, RegistryUser>();
  const mongoAll = await mongoRegistryExportAll();
  if (Array.isArray(mongoAll)) {
    for (const u of mongoAll) {
      if (u?.email) merged.set(normalizeEmail(u.email), u as RegistryUser);
    }
  }
  const pg = getSql();
  if (pg) {
    try {
      await ensureSchema();
      const rows = (await pg`SELECT data FROM registry_users ORDER BY created_at`) as any[];
      for (const r of rows) {
        const u = r?.data as RegistryUser | undefined;
        if (u?.email && !merged.has(normalizeEmail(u.email))) {
          merged.set(normalizeEmail(u.email), u);
        }
      }
    } catch {}
  }
  if (merged.size > 0) return Array.from(merged.values());
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Object.values(localRegistryRead());
  }
  const out: RegistryUser[] = [];
  try {
    const { blobs } = await listBlobs({ prefix: `${registryRoot()}/e-`, limit: 1000 });
    const newestByEmail = new Map<string, { pathname: string; url: string }>();
    for (const b of blobs) {
      const folder = b.pathname.split('/').slice(0, -1).join('/');
      const cur = newestByEmail.get(folder);
      if (!cur || cur.pathname < b.pathname) newestByEmail.set(folder, b);
    }
    for (const b of newestByEmail.values()) {
      const u = await fetchJson<RegistryUser>(b.url);
      if (u) out.push(u);
    }
  } catch {}
  return out;
}

/** Make sure the feed DB knows about a registry account (user + profile rows). Returns true if changed. */
export function syncRegistryUserIntoDb(db: DevDatabase, reg: RegistryUser): boolean {
  let changed = false;
  let user = db.users.find((u) => u.id === reg.id || normalizeEmail(u.email) === normalizeEmail(reg.email));
  if (!user) {
    db.users.push({
      id: reg.id,
      email: reg.email,
      passwordHash: reg.passwordHash,
      role: reg.role,
      status: reg.status,
      emailVerified: reg.emailVerified,
      createdAt: reg.createdAt,
    });
    changed = true;
  } else if (user.passwordHash !== reg.passwordHash || user.status !== reg.status) {
    user.passwordHash = reg.passwordHash;
    user.status = reg.status;
    changed = true;
  }
  const uid = user?.id || reg.id;
  if (!db.profiles.some((p) => p.userId === uid)) {
    db.profiles.push({
      userId: uid,
      username: reg.username,
      displayName: reg.displayName,
      bio: '',
      avatarColor: reg.avatarColor || '#7466F5',
      privacy: 'public',
      onboardingTags: ['design', 'microlearning', 'filmmaking'],
      followersCount: 0,
      followingCount: 0,
      coinBalance: 1500,
      updatedAt: new Date().toISOString(),
    });
    changed = true;
  }
  return changed;
}

// ---- Best-effort brute-force protection (per server instance) ----
const loginFailures = new Map<string, { count: number; first: number }>();
export function loginThrottled(key: string): boolean {
  const e = loginFailures.get(key);
  if (!e) return false;
  if (Date.now() - e.first > 10 * 60 * 1000) {
    loginFailures.delete(key);
    return false;
  }
  return e.count >= 8;
}
export function recordLoginFailure(key: string) {
  const e = loginFailures.get(key);
  if (!e || Date.now() - e.first > 10 * 60 * 1000) loginFailures.set(key, { count: 1, first: Date.now() });
  else e.count += 1;
}
export function clearLoginFailures(key: string) {
  loginFailures.delete(key);
}

export function buildFeedForViewer(
  db: DevDatabase,
  viewerId: string | null,
  mode: 'for_you' | 'following',
  searchQuery = ''
) {
  const viewerProfile = viewerId ? db.profiles.find((p) => p.userId === viewerId) : null;
  const followedIds = viewerId
    ? db.follows.filter((f) => f.followerId === viewerId).map((f) => f.followedId)
    : [];
  const blockedIds = viewerId
    ? db.blocks
        .filter((b) => b.blockerId === viewerId || b.blockedId === viewerId)
        .map((b) => (b.blockerId === viewerId ? b.blockedId : b.blockerId))
    : [];
  const notInterestedVideoIds = new Set(viewerProfile?.notInterestedVideoIds || []);
  const hiddenCreatorIds = new Set(viewerProfile?.hiddenCreatorIds || []);
  const mutedCreatorIds = new Set(viewerProfile?.mutedCreatorIds || []);

  let pool = db.videos.filter(
    (v) =>
      v.status === 'published' &&
      !isSyntheticStressTestEntry(
        db.profiles.find((p) => p.userId === v.creatorId)?.username,
        v.caption
      ) &&
      !blockedIds.includes(v.creatorId) &&
      (Boolean(searchQuery.trim()) ||
        v.creatorId === viewerId ||
        (!notInterestedVideoIds.has(v.id) && !hiddenCreatorIds.has(v.creatorId)))
  );

  if (mode === 'following') {
    pool = pool.filter(
      (v) =>
        (followedIds.includes(v.creatorId) || v.creatorId === viewerId) &&
        (v.visibility === 'public' || v.visibility === 'followers_only')
    );
  } else {
    pool = pool.filter((v) => v.visibility === 'public');
  }

  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase().replace(/^[@#]/, '');
    pool = pool.filter((v) => {
      const creator = db.profiles.find((p) => p.userId === v.creatorId);
      const track = getSoundTrackById(v.soundTrackId || 'original');
      return (
        v.caption.toLowerCase().includes(q) ||
        v.hashtags.some((h) => h.toLowerCase().includes(q)) ||
        creator?.username.toLowerCase().includes(q) ||
        creator?.displayName.toLowerCase().includes(q) ||
        track.title.toLowerCase().includes(q)
      );
    });
  }

  const baseRanked =
    mode === 'for_you'
      ? rankEligibleFeed(pool, {
          preferredHashtags: viewerProfile?.onboardingTags || ['design', 'microlearning', 'filmmaking'],
          followedCreatorIds: followedIds,
          blockedUserIds: blockedIds,
        })
      : pool.map((v) => ({ ...v, rankingScore: 100 }));

  // Surface the signed-in creator's freshly recorded/uploaded clips first, followed by starter showcase HD videos
  const isStarterShowcase = (v: any) => String(v.id || '').startsWith('vid-starter-');
  const ranked =
    mode === 'for_you'
      ? [
          ...(viewerId
            ? baseRanked
                .filter((v) => v.creatorId === viewerId && Boolean(v.videoUrl) && !isStarterShowcase(v))
                .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
            : []),
          ...baseRanked
            .filter((v) => isStarterShowcase(v))
            .sort((a, b) => String(a.id).localeCompare(String(b.id))),
          ...baseRanked.filter(
            (v) =>
              !isStarterShowcase(v) &&
              !(viewerId && v.creatorId === viewerId && Boolean(v.videoUrl))
          ),
        ]
      : baseRanked;

  return ranked.map((v) => {
    const creator = db.profiles.find((p) => p.userId === v.creatorId);
    const soundTrack = getSoundTrackById(v.soundTrackId || 'original');
    const tipsTotalCoins = (db.tips || [])
      .filter((t) => t.videoId === v.id)
      .reduce((sum, t) => sum + (t.coins || 0), 0);

    const comments = db.comments
      .filter((c) => c.videoId === v.id && c.status !== 'removed')
      .map((c) => {
        const author = db.profiles.find((p) => p.userId === c.authorId);
        return {
          ...c,
          parentId: c.parentId || null,
          authorUsername: author?.username || c.authorUsername || 'guest',
          authorDisplayName: author?.displayName || c.authorDisplayName || 'Guest Viewer',
          authorAvatarColor: author?.avatarColor || c.authorAvatarColor || '#7466F5',
          authorAvatarUrl: author?.avatarUrl || c.authorAvatarUrl || null,
          likesCount: typeof c.likesCount === 'number' ? c.likesCount : (c.likedBy || []).length,
        };
      });

    const parentVid = v.duetOfVideoId
      ? db.videos.find((pv) => pv.id === v.duetOfVideoId)
      : null;
    const parentCreator = parentVid
      ? db.profiles.find((p) => p.userId === parentVid.creatorId)
      : null;

    return {
      ...v,
      soundTrack,
      captions: v.captions || [],
      takeawayCard: v.takeawayCard || null,
      duetsCount: v.duetsCount || 0,
      duetParent: parentVid
        ? {
            id: parentVid.id,
            caption: parentVid.caption,
            creatorUsername: parentCreator?.username || 'creator',
          }
        : null,
      tipsTotalCoins,
      creatorUsername: creator?.username || 'creator',
      creatorDisplayName: creator?.displayName || 'Creator',
      creatorAvatarColor: getDefaultCreatorAvatarColor(
        creator?.username || 'creator',
        creator?.avatarColor
      ),
      creatorAvatarUrl:
        creator?.avatarUrl || getDefaultCreatorAvatarUrl(creator?.username || 'creator'),
      isFollowed: viewerId ? followedIds.includes(v.creatorId) : false,
      isMutedCreator: mutedCreatorIds.has(v.creatorId),
      likedByViewer: viewerId ? db.likes.some((l) => l.userId === viewerId && l.videoId === v.id) : false,
      bookmarkedByViewer: viewerId
        ? db.bookmarks.some((b) => b.userId === viewerId && b.videoId === v.id)
        : false,
      comments,
    };
  });
}

export async function listUserPlaylists(
  db: DevDatabase,
  creatorId: string,
  includePrivate = true
): Promise<StoredPlaylist[]> {
  const sql = getSql();
  let items: StoredPlaylist[] = [];
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM playlists WHERE creator_id = ${creatorId} ORDER BY updated_at DESC LIMIT 50`) as any[];
      items = rows.map((r) => r.data as StoredPlaylist);
    } catch {}
  }
  if (items.length === 0) {
    items = (db.playlists || [])
      .filter((p) => p.creatorId === creatorId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }
  return includePrivate ? items : items.filter((p) => p.visibility === 'public');
}

export async function saveUserPlaylist(
  db: DevDatabase,
  playlist: StoredPlaylist
): Promise<StoredPlaylist> {
  if (!Array.isArray(db.playlists)) db.playlists = [];
  const idx = db.playlists.findIndex((p) => p.id === playlist.id && p.creatorId === playlist.creatorId);
  if (idx >= 0) {
    db.playlists[idx] = playlist;
  } else {
    db.playlists.unshift(playlist);
  }
  await writeDbAsync(db);
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      await sql`INSERT INTO playlists (id, creator_id, data, created_at, updated_at)
        VALUES (${playlist.id}, ${playlist.creatorId}, ${JSON.stringify(playlist)}::jsonb, ${playlist.createdAt}::timestamptz, ${playlist.updatedAt}::timestamptz)
        ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at
        WHERE playlists.creator_id = ${playlist.creatorId}`;
    } catch {}
  }
  return playlist;
}

export async function deleteUserPlaylist(
  db: DevDatabase,
  creatorId: string,
  playlistId: string
): Promise<boolean> {
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const res = (await sql`DELETE FROM playlists WHERE id = ${playlistId} AND creator_id = ${creatorId} RETURNING id`) as any[];
      if (res.length > 0) return true;
    } catch {}
  }
  if (!Array.isArray(db.playlists)) return false;
  const before = db.playlists.length;
  db.playlists = db.playlists.filter((p) => !(p.id === playlistId && p.creatorId === creatorId));
  if (db.playlists.length !== before) {
    await writeDbAsync(db);
    return true;
  }
  return false;
}

export async function listUserDrafts(db: DevDatabase, userId: string): Promise<StoredDraft[]> {
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM video_drafts WHERE creator_id = ${userId} ORDER BY updated_at DESC LIMIT 50`) as any[];
      if (rows.length > 0) return rows.map((r) => r.data as StoredDraft);
    } catch {}
  }
  return (db.drafts || [])
    .filter((d) => d.creatorId === userId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export async function getUserDraft(
  db: DevDatabase,
  userId: string,
  draftId: string
): Promise<StoredDraft | null> {
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM video_drafts WHERE id = ${draftId} AND creator_id = ${userId} LIMIT 1`) as any[];
      if (rows.length) return rows[0].data as StoredDraft;
    } catch {}
  }
  return (db.drafts || []).find((d) => d.id === draftId && d.creatorId === userId) || null;
}

export async function saveUserDraft(db: DevDatabase, draft: StoredDraft): Promise<StoredDraft> {
  if (!Array.isArray(db.drafts)) db.drafts = [];
  const idx = db.drafts.findIndex((d) => d.id === draft.id && d.creatorId === draft.creatorId);
  if (idx >= 0) {
    db.drafts[idx] = draft;
  } else {
    db.drafts.unshift(draft);
  }
  await writeDbAsync(db);
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      await sql`INSERT INTO video_drafts (id, creator_id, data, created_at, updated_at)
        VALUES (${draft.id}, ${draft.creatorId}, ${JSON.stringify(draft)}::jsonb, ${draft.createdAt}::timestamptz, ${draft.updatedAt}::timestamptz)
        ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at
        WHERE video_drafts.creator_id = ${draft.creatorId}`;
    } catch {}
  }
  return draft;
}

export async function deleteUserDraft(
  db: DevDatabase,
  userId: string,
  draftId: string
): Promise<boolean> {
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const res = (await sql`DELETE FROM video_drafts WHERE id = ${draftId} AND creator_id = ${userId} RETURNING id`) as any[];
      if (res.length > 0) return true;
    } catch {}
  }
  if (!Array.isArray(db.drafts)) return false;
  const before = db.drafts.length;
  db.drafts = db.drafts.filter((d) => !(d.id === draftId && d.creatorId === userId));
  if (db.drafts.length !== before) {
    await writeDbAsync(db);
    return true;
  }
  return false;
}

function createDefaultPodcastEpisodes(): StoredPodcastEpisode[] {
  const now = Date.now();
  return [
    {
      id: 'pod-ep-101',
      creatorId: 'usr-admin-1',
      creatorUsername: 'staff_admin',
      creatorDisplayName: 'VibeLoop Editorial Desk',
      creatorAvatarColor: '#7466F5',
      showTitle: 'VibeLoop Briefing Room',
      episodeNumber: 14,
      title: 'The Future of Creator Television, Live Press Rooms & Independent Media',
      description:
        'How independent anchors, educators, and creators are combining short-form social feeds, 4-hour Live TV broadcasts, and long-form podcasts on one unified stage.',
      category: 'News & Politics',
      mediaKind: 'audio',
      mediaUrl: null,
      accentHue: 252,
      durationSec: 1840,
      chapters: [
        { timeSec: 0, title: 'Cold Open & Headlines' },
        { timeSec: 210, title: 'Why Creators Are Launching Own Networks' },
        { timeSec: 780, title: 'Live Guest Dial-In & Press Q&A Breakdown' },
        { timeSec: 1420, title: 'Listener Questions & Closing' },
      ],
      playsCount: 1284,
      likesCount: 214,
      likedByUserIds: [],
      comments: [
        {
          id: 'pcom-1',
          authorId: 'usr-creator-2',
          authorUsername: 'studio_nora',
          authorDisplayName: 'Nora Vance',
          authorAvatarColor: '#21C9B7',
          body: 'Having Live TV, short clips, and full podcast episodes in one studio workflow is a game changer.',
          createdAt: new Date(now - 3600_000 * 5).toISOString(),
        },
      ],
      publishedAt: new Date(now - 3600_000 * 8).toISOString(),
      updatedAt: new Date(now - 3600_000 * 5).toISOString(),
    },
    {
      id: 'pod-ep-102',
      creatorId: 'usr-creator-1',
      creatorUsername: 'maya_motion',
      creatorDisplayName: 'Maya Lin',
      creatorAvatarColor: '#F59E0B',
      showTitle: 'Creative Signal Podcast',
      episodeNumber: 28,
      title: 'Building a One-Person Production Studio: Mic Setup, Lighting & Storytelling',
      description:
        'A practical walkthrough of affordable dynamic microphones, room acoustics, lighting framing for video podcasts, and structuring episodes that keep listeners hooked.',
      category: 'Education',
      mediaKind: 'audio',
      mediaUrl: null,
      accentHue: 36,
      durationSec: 2190,
      chapters: [
        { timeSec: 0, title: 'Intro: Audio First Mindset' },
        { timeSec: 340, title: 'USB vs XLR Dynamic Mics Under $150' },
        { timeSec: 1050, title: 'Framing Video Podcasts in Small Rooms' },
        { timeSec: 1760, title: 'Publishing Clips to Grow Your Show' },
      ],
      playsCount: 942,
      likesCount: 168,
      likedByUserIds: [],
      comments: [],
      publishedAt: new Date(now - 3600_000 * 22).toISOString(),
      updatedAt: new Date(now - 3600_000 * 22).toISOString(),
    },
    {
      id: 'pod-ep-103',
      creatorId: 'usr-creator-2',
      creatorUsername: 'studio_nora',
      creatorDisplayName: 'Nora Vance',
      creatorAvatarColor: '#21C9B7',
      showTitle: 'Shipped & Scaled',
      episodeNumber: 9,
      title: 'AI Agents, Multimodal Video Tools & What Founders Should Build Next',
      description:
        'Deep dive into real-time AI dubbing, studio visual effects pipelines, and sustainable monetization models for creator-led startups.',
      category: 'Tech & AI',
      mediaKind: 'audio',
      mediaUrl: null,
      accentHue: 174,
      durationSec: 2640,
      chapters: [
        { timeSec: 0, title: 'State of Multimodal AI' },
        { timeSec: 520, title: 'Browser-Native Media Pipelines' },
        { timeSec: 1480, title: 'Founder Playbook & Q&A' },
      ],
      playsCount: 1530,
      likesCount: 289,
      likedByUserIds: [],
      comments: [],
      publishedAt: new Date(now - 3600_000 * 38).toISOString(),
      updatedAt: new Date(now - 3600_000 * 38).toISOString(),
    },
  ];
}

export async function listPodcastEpisodes(
  db: DevDatabase,
  viewerId?: string | null,
  filters?: { category?: string; mediaKind?: string; q?: string }
): Promise<Array<StoredPodcastEpisode & { likedByViewer: boolean }>> {
  const sql = getSql();
  let items: StoredPodcastEpisode[] = [];

  if (sql) {
    try {
      await ensureSchema();
      let rows = (await sql`SELECT data FROM podcast_episodes ORDER BY created_at DESC LIMIT 120`) as any[];
      if (rows.length === 0) {
        const defaults = createDefaultPodcastEpisodes();
        for (const ep of defaults) {
          await sql`INSERT INTO podcast_episodes (id, creator_id, category, data, created_at, updated_at)
            VALUES (${ep.id}, ${ep.creatorId}, ${ep.category}, ${JSON.stringify(ep)}::jsonb, ${ep.publishedAt}::timestamptz, ${ep.updatedAt}::timestamptz)
            ON CONFLICT (id) DO NOTHING`;
        }
        rows = (await sql`SELECT data FROM podcast_episodes ORDER BY created_at DESC LIMIT 120`) as any[];
      }
      items = rows.map((r) => r.data as StoredPodcastEpisode);
      if (items.length > 0) {
        db.podcastEpisodes = items;
        mongoSaveAppState(db, 1).catch(() => {});
      }
    } catch {
      // Fallback to MongoDB Atlas / DevDatabase podcastEpisodes
    }
  }
  if (items.length === 0) {
    if (!Array.isArray(db.podcastEpisodes) || db.podcastEpisodes.length === 0) {
      db.podcastEpisodes = createDefaultPodcastEpisodes();
      try {
        await writeDbAsync(db);
      } catch {}
    }
    items = [...(db.podcastEpisodes || [])].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
  }

  if (filters?.category && filters.category !== 'all') {
    items = items.filter((e) => e.category === filters.category);
  }
  if (filters?.mediaKind && filters.mediaKind !== 'all') {
    items = items.filter((e) => e.mediaKind === filters.mediaKind);
  }
  if (filters?.q && filters.q.trim()) {
    const q = filters.q.trim().toLowerCase();
    items = items.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.showTitle.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.creatorUsername.toLowerCase().includes(q) ||
        e.creatorDisplayName.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
    );
  }

  return items.map((ep) => ({
    ...ep,
    chapters: Array.isArray(ep.chapters) ? ep.chapters : [],
    comments: Array.isArray(ep.comments) ? ep.comments : [],
    likedByUserIds: Array.isArray(ep.likedByUserIds) ? ep.likedByUserIds : [],
    likedByViewer: Boolean(viewerId && (ep.likedByUserIds || []).includes(viewerId)),
  }));
}

export async function savePodcastEpisode(
  db: DevDatabase,
  episode: StoredPodcastEpisode
): Promise<StoredPodcastEpisode> {
  if (!Array.isArray(db.podcastEpisodes)) db.podcastEpisodes = createDefaultPodcastEpisodes();
  const idx = db.podcastEpisodes.findIndex((e) => e.id === episode.id);
  if (idx >= 0) {
    db.podcastEpisodes[idx] = episode;
  } else {
    db.podcastEpisodes.unshift(episode);
  }
  await writeDbAsync(db);
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      await sql`INSERT INTO podcast_episodes (id, creator_id, category, data, created_at, updated_at)
        VALUES (${episode.id}, ${episode.creatorId}, ${episode.category}, ${JSON.stringify(episode)}::jsonb, ${episode.publishedAt}::timestamptz, ${episode.updatedAt}::timestamptz)
        ON CONFLICT (id) DO UPDATE SET category = EXCLUDED.category, data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
    } catch {}
  }
  return episode;
}

export async function getPodcastEpisodeById(
  db: DevDatabase,
  episodeId: string
): Promise<StoredPodcastEpisode | null> {
  const cleanId = String(episodeId || '').trim();
  if (!cleanId) return null;
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM podcast_episodes WHERE id = ${cleanId} LIMIT 1`) as any[];
      if (rows.length) return rows[0].data as StoredPodcastEpisode;
    } catch {}
  }
  if (!Array.isArray(db.podcastEpisodes) || db.podcastEpisodes.length === 0) {
    db.podcastEpisodes = createDefaultPodcastEpisodes();
  }
  return db.podcastEpisodes.find((e) => e.id === cleanId) || null;
}

export async function mutatePodcastEpisode(
  db: DevDatabase,
  episodeId: string,
  mutator: (ep: StoredPodcastEpisode) => StoredPodcastEpisode | null
): Promise<StoredPodcastEpisode | null> {
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM podcast_episodes WHERE id = ${episodeId} LIMIT 1`) as any[];
      if (rows.length) {
        const current = rows[0].data as StoredPodcastEpisode;
        const updated = mutator({
          ...current,
          chapters: Array.isArray(current.chapters) ? current.chapters : [],
          comments: Array.isArray(current.comments) ? current.comments : [],
          likedByUserIds: Array.isArray(current.likedByUserIds) ? current.likedByUserIds : [],
        });
        if (!updated) return null;
        updated.updatedAt = new Date().toISOString();
        await sql`UPDATE podcast_episodes SET data = ${JSON.stringify(updated)}::jsonb, updated_at = now() WHERE id = ${episodeId}`;
        return updated;
      }
    } catch {}
  }
  if (!Array.isArray(db.podcastEpisodes) || db.podcastEpisodes.length === 0) {
    db.podcastEpisodes = createDefaultPodcastEpisodes();
  }
  const idx = db.podcastEpisodes.findIndex((e) => e.id === episodeId);
  if (idx < 0) return null;
  const updated = mutator(db.podcastEpisodes[idx]);
  if (!updated) return null;
  updated.updatedAt = new Date().toISOString();
  db.podcastEpisodes[idx] = updated;
  await writeDbAsync(db);
  return updated;
}

export async function deletePodcastEpisode(
  db: DevDatabase,
  actorId: string,
  isAdmin: boolean,
  episodeId: string
): Promise<boolean> {
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const res = isAdmin
        ? ((await sql`DELETE FROM podcast_episodes WHERE id = ${episodeId} RETURNING id`) as any[])
        : ((await sql`DELETE FROM podcast_episodes WHERE id = ${episodeId} AND creator_id = ${actorId} RETURNING id`) as any[]);
      if (res.length > 0) return true;
    } catch {}
  }
  if (!Array.isArray(db.podcastEpisodes)) return false;
  const before = db.podcastEpisodes.length;
  db.podcastEpisodes = db.podcastEpisodes.filter(
    (e) => !(e.id === episodeId && (isAdmin || e.creatorId === actorId))
  );
  if (db.podcastEpisodes.length !== before) {
    await writeDbAsync(db);
    return true;
  }
  return false;
}

/* ============================================================================================
 * EMAIL INVITE & EXTERNAL OUTREACH INFRASTRUCTURE (Neon Postgres + DevDatabase Fallback)
 * ========================================================================================== */

export function generateInviteCode(): string {
  const alphabet = '23456789abcdefghjkmnpqrstuvwxyz';
  const bytes = randomBytes(8);
  let out = 'vl-';
  for (let i = 0; i < 8; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export async function saveEmailInvites(
  db: DevDatabase,
  invites: StoredEmailInvite[]
): Promise<StoredEmailInvite[]> {
  if (!invites.length) return [];
  if (!Array.isArray(db.emailInvites)) db.emailInvites = [];
  for (const inv of invites) {
    const idx = db.emailInvites.findIndex((x) => x.id === inv.id || x.code === inv.code);
    if (idx >= 0) {
      db.emailInvites[idx] = inv;
    } else {
      db.emailInvites.unshift(inv);
    }
  }
  await writeDbAsync(db);
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      for (const inv of invites) {
        await sql`INSERT INTO email_invites (id, code, sender_id, recipient_email, data, created_at, updated_at)
          VALUES (${inv.id}, ${inv.code}, ${inv.senderId}, ${inv.recipientEmail || null}, ${JSON.stringify(inv)}::jsonb, ${inv.createdAt}::timestamptz, ${inv.updatedAt}::timestamptz)
          ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
      }
    } catch {}
  }
  return invites;
}

export async function getEmailInviteByCode(
  db: DevDatabase,
  code: string
): Promise<StoredEmailInvite | null> {
  const clean = String(code || '').trim().toLowerCase();
  if (!clean) return null;
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM email_invites WHERE code = ${clean} LIMIT 1`) as any[];
      if (rows.length) return rows[0].data as StoredEmailInvite;
    } catch {}
  }
  return (db.emailInvites || []).find((x) => x.code.toLowerCase() === clean) || null;
}

export async function mutateEmailInviteByCode(
  db: DevDatabase,
  code: string,
  mutator: (inv: StoredEmailInvite) => StoredEmailInvite | null
): Promise<StoredEmailInvite | null> {
  const clean = String(code || '').trim().toLowerCase();
  if (!clean) return null;
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM email_invites WHERE code = ${clean} LIMIT 1`) as any[];
      if (rows.length) {
        const current = rows[0].data as StoredEmailInvite;
        const updated = mutator({ ...current });
        if (!updated) return null;
        updated.updatedAt = new Date().toISOString();
        await sql`UPDATE email_invites SET data = ${JSON.stringify(updated)}::jsonb, updated_at = now() WHERE code = ${clean}`;
        return updated;
      }
    } catch {}
  }
  if (!Array.isArray(db.emailInvites)) return null;
  const idx = db.emailInvites.findIndex((x) => x.code.toLowerCase() === clean);
  if (idx < 0) return null;
  const updated = mutator({ ...db.emailInvites[idx] });
  if (!updated) return null;
  updated.updatedAt = new Date().toISOString();
  db.emailInvites[idx] = updated;
  await writeDbAsync(db);
  return updated;
}

export async function listEmailInvitesForSender(
  db: DevDatabase,
  senderId: string | null,
  limit = 80
): Promise<StoredEmailInvite[]> {
  const sql = getSql();
  if (sql && senderId) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM email_invites WHERE sender_id = ${senderId} ORDER BY created_at DESC LIMIT ${limit}`) as any[];
      if (rows.length > 0) return rows.map((r) => r.data as StoredEmailInvite);
    } catch {}
  }
  if (!senderId) return [];
  return (db.emailInvites || [])
    .filter((x) => x.senderId === senderId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}

export async function getEmailProviderSettings(
  db: DevDatabase,
  ownerId: string
): Promise<StoredEmailProviderSettings | null> {
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM email_settings WHERE owner_id IN (${ownerId}, 'platform_default') ORDER BY CASE WHEN owner_id = ${ownerId} THEN 0 ELSE 1 END LIMIT 1`) as any[];
      if (rows.length) return rows[0].data as StoredEmailProviderSettings;
    } catch {}
  }
  const map = db.emailSettings || {};
  return map[ownerId] || map['platform_default'] || null;
}

export async function saveEmailProviderSettings(
  db: DevDatabase,
  ownerId: string,
  settings: StoredEmailProviderSettings | null
): Promise<void> {
  if (!db.emailSettings) db.emailSettings = {};
  if (!settings) {
    delete db.emailSettings[ownerId];
  } else {
    db.emailSettings[ownerId] = settings;
  }
  await writeDbAsync(db);
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      if (!settings) {
        await sql`DELETE FROM email_settings WHERE owner_id = ${ownerId}`;
        return;
      }
      await sql`INSERT INTO email_settings (owner_id, data, updated_at)
        VALUES (${ownerId}, ${JSON.stringify(settings)}::jsonb, now())
        ON CONFLICT (owner_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
    } catch {}
  }
}

export async function registerActiveSession(params: {
  sid: string;
  userId: string;
  email: string;
  username: string;
  ip?: string;
  userAgent?: string;
}): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  try {
    await ensureSchema();
    const ipHash = params.ip ? hashId(params.ip) : null;
    const uaHash = params.userAgent ? hashId(params.userAgent) : null;
    const expIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await withFastTimeout(
      sql`INSERT INTO auth_sessions (sid, user_id, email, username, ip_hash, ua_hash, expires_at)
        VALUES (${params.sid}, ${params.userId}, ${normalizeEmail(params.email)}, ${params.username}, ${ipHash}, ${uaHash}, ${expIso}::timestamptz)
        ON CONFLICT (sid) DO NOTHING`,
      1200
    );
  } catch {
    // Non-fatal if DB connection is unavailable in local dev
  }
}

export async function revokeActiveSession(sid?: string | null): Promise<void> {
  if (!sid) return;
  localRevokedSessionIds.add(sid);
  const sql = getSql();
  if (!sql) return;
  try {
    await ensureSchema();
    await sql`UPDATE auth_sessions SET revoked_at = now() WHERE sid = ${sid}`;
  } catch {}
}

export async function verifyActiveSessionAsync(
  token?: string | null
): Promise<SessionClaims | null> {
  const claims = verifySessionToken(token);
  if (!claims) return null;
  if (localRevokedSessionIds.has(claims.sid)) return null;
  const sql = getSql();
  if (sql && claims.sid.startsWith('sess_')) {
    try {
      await ensureSchema();
      const rows = (await withFastTimeout(
        sql`SELECT user_id, revoked_at, expires_at FROM auth_sessions WHERE sid = ${claims.sid} LIMIT 1`,
        900
      )) as any[];
      if (rows.length > 0) {
        const row = rows[0];
        if (row.revoked_at) {
          localRevokedSessionIds.add(claims.sid);
          return null;
        }
        if (row.user_id && String(row.user_id) !== claims.sub) {
          return null;
        }
      }
    } catch {
      markNeonUnhealthy();
    }
  }
  return claims;
}

const localClosedRooms = new Map<string, string>();

export async function setLiveRoomClosedState(roomId: string, closed: boolean): Promise<string | null> {
  const clean = String(roomId || '').trim();
  if (!clean) return null;
  const nowIso = new Date().toISOString();
  if (closed) {
    localClosedRooms.set(clean, nowIso);
  } else {
    localClosedRooms.delete(clean);
  }

  // Primary Store: MongoDB Atlas (`live_rooms` co-located document)
  try {
    const mongoClosedAt = await mongoSetRoomClosedState(clean, closed);
    if (mongoClosedAt !== null || !closed) {
      return closed ? mongoClosedAt || nowIso : null;
    }
  } catch {}

  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      if (closed) {
        await sql`INSERT INTO live_room_closures (room_id, closed_at) VALUES (${clean}, ${nowIso}::timestamptz)
          ON CONFLICT (room_id) DO UPDATE SET closed_at = EXCLUDED.closed_at`;
        return nowIso;
      } else {
        await sql`DELETE FROM live_room_closures WHERE room_id = ${clean}`;
        return null;
      }
    } catch {}
  }
  return closed ? nowIso : null;
}

export async function getLiveRoomClosedAt(roomId: string): Promise<string | null> {
  const clean = String(roomId || '').trim();
  if (!clean) return null;

  try {
    const mongoRes = await mongoGetRoomClosedAt(clean);
    if (mongoRes !== undefined) {
      if (mongoRes) return mongoRes;
    }
  } catch {}

  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT closed_at FROM live_room_closures WHERE room_id = ${clean} LIMIT 1`) as any[];
      if (rows.length > 0 && rows[0].closed_at) {
        return new Date(rows[0].closed_at).toISOString();
      }
      return null;
    } catch {}
  }
  return localClosedRooms.get(clean) || null;
}

export async function listClosedLiveRoomIds(): Promise<Set<string>> {
  const out = new Set<string>(localClosedRooms.keys());
  try {
    const mongoIds = await withFastTimeout(mongoListClosedRoomIds(), 900);
    if (mongoIds) {
      mongoIds.forEach((id) => out.add(id));
    }
  } catch {}
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await withFastTimeout(
        sql`SELECT room_id FROM live_room_closures ORDER BY closed_at DESC LIMIT 200`,
        900
      )) as any[];
      for (const r of rows) {
        if (r?.room_id) out.add(String(r.room_id));
      }
    } catch {
      markNeonUnhealthy();
    }
  }
  return out;
}

const localDecksStore = new Map<string, StoredSlideDeck>();
const localMaterialsStore = new Map<string, StoredEducationMaterial>();
const localRoomPresentations = new Map<string, LiveRoomPresentationState>();

export async function saveEducationDeck(deck: StoredSlideDeck): Promise<StoredSlideDeck> {
  localDecksStore.set(deck.id, deck);
  let savedToMongo = false;
  try {
    savedToMongo = await mongoSaveEducationDeck(deck);
  } catch {}
  if (!savedToMongo) {
    const sql = getSql();
    if (sql) {
      try {
        await ensureSchema();
        await sql`INSERT INTO education_decks (id, room_id, owner_id, data, created_at, updated_at)
          VALUES (${deck.id}, ${deck.roomId || null}, ${deck.ownerId || null}, ${JSON.stringify(deck)}::jsonb, ${deck.createdAt}::timestamptz, ${deck.updatedAt}::timestamptz)
          ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
      } catch {}
    }
  }
  return deck;
}

export async function getEducationDeckById(deckId: string): Promise<StoredSlideDeck | null> {
  const clean = String(deckId || '').trim();
  if (!clean) return null;

  try {
    const mongoDeck = await mongoGetEducationDeckById(clean);
    if (mongoDeck) return mongoDeck;
  } catch {}

  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM education_decks WHERE id = ${clean} LIMIT 1`) as any[];
      if (rows.length > 0) {
        const legacyDeck = rows[0].data as StoredSlideDeck;
        // Transparent one-time backfill into MongoDB Atlas so existing decks migrate seamlessly!
        mongoSaveEducationDeck(legacyDeck).catch(() => {});
        return legacyDeck;
      }
    } catch {}
  }
  return localDecksStore.get(clean) || null;
}

export async function listEducationDecks(params: {
  roomId?: string | null;
  ownerId?: string | null;
  limit?: number;
}): Promise<StoredSlideDeck[]> {
  const limit = Math.min(50, Math.max(1, params.limit || 20));
  const mergedMap = new Map<string, StoredSlideDeck>();

  try {
    const mongoDecks = await mongoListEducationDecks({ ...params, limit });
    if (Array.isArray(mongoDecks)) {
      for (const d of mongoDecks) {
        if (d?.id) mergedMap.set(d.id, d);
      }
    }
  } catch {}

  const sql = getSql();
  if (sql && mergedMap.size < limit) {
    try {
      await ensureSchema();
      let rows: any[] = [];
      if (params.roomId && params.ownerId) {
        rows = (await sql`SELECT data FROM education_decks
          WHERE room_id = ${params.roomId} OR owner_id = ${params.ownerId}
          ORDER BY updated_at DESC LIMIT ${limit}`) as any[];
      } else if (params.roomId) {
        rows = (await sql`SELECT data FROM education_decks
          WHERE room_id = ${params.roomId}
          ORDER BY updated_at DESC LIMIT ${limit}`) as any[];
      } else if (params.ownerId) {
        rows = (await sql`SELECT data FROM education_decks
          WHERE owner_id = ${params.ownerId}
          ORDER BY updated_at DESC LIMIT ${limit}`) as any[];
      } else {
        rows = (await sql`SELECT data FROM education_decks ORDER BY updated_at DESC LIMIT ${limit}`) as any[];
      }
      for (const r of rows) {
        const d = r?.data as StoredSlideDeck | undefined;
        if (d?.id && !mergedMap.has(d.id)) {
          mergedMap.set(d.id, d);
          mongoSaveEducationDeck(d).catch(() => {});
        }
      }
    } catch {}
  }

  if (mergedMap.size > 0) {
    return Array.from(mergedMap.values())
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
      .slice(0, limit);
  }

  return Array.from(localDecksStore.values())
    .filter(
      (d) =>
        (!params.roomId && !params.ownerId) ||
        (params.roomId && d.roomId === params.roomId) ||
        (params.ownerId && d.ownerId === params.ownerId)
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit);
}

export async function deleteEducationDeck(deckId: string): Promise<boolean> {
  const clean = String(deckId || '').trim();
  if (!clean) return false;
  localDecksStore.delete(clean);
  try {
    await mongoDeleteEducationDeck(clean);
  } catch {}
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      await sql`DELETE FROM education_decks WHERE id = ${clean}`;
    } catch {}
  }
  return true;
}

export async function saveEducationMaterial(
  mat: StoredEducationMaterial
): Promise<StoredEducationMaterial> {
  localMaterialsStore.set(mat.id, mat);
  let savedToMongo = false;
  try {
    savedToMongo = await mongoSaveEducationMaterial(mat);
  } catch {}
  if (!savedToMongo) {
    const sql = getSql();
    if (sql) {
      try {
        await ensureSchema();
        await sql`INSERT INTO education_materials (id, room_id, owner_id, data, created_at)
          VALUES (${mat.id}, ${mat.roomId}, ${mat.ownerId || null}, ${JSON.stringify(mat)}::jsonb, ${mat.createdAt}::timestamptz)
          ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`;
      } catch {}
    }
  }
  return mat;
}

export async function listEducationMaterials(roomId: string): Promise<StoredEducationMaterial[]> {
  const clean = String(roomId || '').trim();
  if (!clean) return [];
  const merged = new Map<string, StoredEducationMaterial>();

  try {
    const mongoMats = await mongoListEducationMaterials(clean);
    if (Array.isArray(mongoMats)) {
      for (const m of mongoMats) {
        if (m?.id) merged.set(m.id, m);
      }
    }
  } catch {}

  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM education_materials WHERE room_id = ${clean} ORDER BY created_at DESC LIMIT 60`) as any[];
      for (const r of rows) {
        const m = r?.data as StoredEducationMaterial | undefined;
        if (m?.id && !merged.has(m.id)) {
          merged.set(m.id, m);
          mongoSaveEducationMaterial(m).catch(() => {});
        }
      }
    } catch {}
  }

  if (merged.size > 0) {
    return Array.from(merged.values()).sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );
  }

  return Array.from(localMaterialsStore.values())
    .filter((m) => m.roomId === clean)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteEducationMaterial(materialId: string): Promise<boolean> {
  const clean = String(materialId || '').trim();
  if (!clean) return false;
  localMaterialsStore.delete(clean);
  try {
    await mongoDeleteEducationMaterial(clean);
  } catch {}
  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      await sql`DELETE FROM education_materials WHERE id = ${clean}`;
    } catch {}
  }
  return true;
}

export async function saveLiveRoomPresentation(
  state: LiveRoomPresentationState
): Promise<LiveRoomPresentationState> {
  localRoomPresentations.set(state.roomId, state);
  let savedToMongo = false;
  try {
    savedToMongo = await mongoSaveLiveRoomPresentation(state);
  } catch {}
  if (!savedToMongo) {
    const sql = getSql();
    if (sql) {
      try {
        await ensureSchema();
        await sql`INSERT INTO live_room_presentations (room_id, data, updated_at)
          VALUES (${state.roomId}, ${JSON.stringify(state)}::jsonb, now())
          ON CONFLICT (room_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
      } catch {}
    }
  }
  return state;
}

export async function getLiveRoomPresentation(
  roomId: string
): Promise<LiveRoomPresentationState | null> {
  const clean = String(roomId || '').trim();
  if (!clean) return null;

  try {
    const mongoPres = await mongoGetLiveRoomPresentation(clean);
    if (mongoPres) return mongoPres;
  } catch {}

  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM live_room_presentations WHERE room_id = ${clean} LIMIT 1`) as any[];
      if (rows.length > 0) {
        const legacyPres = rows[0].data as LiveRoomPresentationState;
        mongoSaveLiveRoomPresentation(legacyPres).catch(() => {});
        return legacyPres;
      }
    } catch {}
  }
  return localRoomPresentations.get(clean) || null;
}

export interface LiveRoomMetaSummary {
  roomId: string;
  title: string;
  badge: string;
  subline: string;
  hostUsername: string;
  hostDisplayName: string;
  layout: string;
  updatedAt: string;
}

const localLiveRoomsMeta = new Map<string, LiveRoomMetaSummary>();

export async function saveLiveRoomMeta(meta: LiveRoomMetaSummary): Promise<void> {
  const clean = String(meta.roomId || '').trim();
  if (!clean) return;
  localLiveRoomsMeta.set(clean, meta);
  let savedToMongo = false;
  try {
    savedToMongo = await mongoSaveRoomMeta(meta);
  } catch {}
  if (!savedToMongo) {
    const sql = getSql();
    if (sql) {
      try {
        await ensureSchema();
        await sql`INSERT INTO live_rooms_meta (room_id, data, updated_at)
          VALUES (${clean}, ${JSON.stringify(meta)}::jsonb, now())
          ON CONFLICT (room_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
      } catch {}
    }
  }
}

export async function getLiveRoomMeta(roomId: string): Promise<LiveRoomMetaSummary | null> {
  const clean = String(roomId || '').trim();
  if (!clean) return null;

  try {
    const mongoMeta = await mongoGetRoomMeta(clean);
    if (mongoMeta) return mongoMeta;
  } catch {}

  const sql = getSql();
  if (sql) {
    try {
      await ensureSchema();
      const rows = (await sql`SELECT data FROM live_rooms_meta WHERE room_id = ${clean} LIMIT 1`) as any[];
      if (rows.length > 0) {
        const legacyMeta = rows[0].data as LiveRoomMetaSummary;
        mongoSaveRoomMeta(legacyMeta).catch(() => {});
        return legacyMeta;
      }
    } catch {}
  }
  return localLiveRoomsMeta.get(clean) || null;
}

export {
  normalizeEmail,
  normalizeUsername,
  usernameKey,
  validateProfilePatch,
  validateRegistrationInput,
  randomUUID,
};
