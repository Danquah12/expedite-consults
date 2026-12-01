import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizeLowerThird, LowerThirdConfig } from '@vibeloop/shared';
import {
  getLiveRoomClosedAt,
  getLiveRoomMeta,
  listClosedLiveRoomIds,
  randomUUID,
  readDbAsync,
  saveLiveRoomMeta,
  SESSION_COOKIE_NAME,
  setLiveRoomClosedState,
  verifySessionToken,
} from '@/lib/server-db';
import {
  mongoGetLiveRoom,
  mongoListLiveRooms,
  mongoUpsertLiveRoom,
} from '@/lib/mongodb-live';

export const dynamic = 'force-dynamic';

export interface LiveParticipant {
  peerId: string;
  role: 'host' | 'guest' | 'viewer';
  displayName: string;
  titleRole: string;
  admitted: boolean;
  mutedByHost: boolean;
  cameraEnabled: boolean;
  micEnabled: boolean;
  lastSeenAt: number;
}

export interface LiveQuestion {
  id: string;
  authorName: string;
  organization: string;
  text: string;
  featuredCount: number;
  createdAt: string;
}

export interface LiveComment {
  id: string;
  authorId?: string | null;
  authorName: string;
  authorHandle?: string | null;
  authorRole: 'host' | 'guest' | 'viewer';
  avatarColor?: string;
  parentId?: string | null;
  body: string;
  slideIndex?: number | null;
  slideTitle?: string | null;
  reactions?: Record<string, number>;
  createdAt: string;
}

export interface SignalEnvelope {
  seq: number;
  roomId: string;
  fromPeerId: string;
  toPeerId: string;
  kind: 'offer' | 'answer' | 'ice' | 'request_program' | 'renegotiate';
  payload: any;
  createdAt: number;
}

export interface LiveRoomRecord {
  id: string;
  hostUserId: string | null;
  hostUsername: string;
  hostDisplayName: string;
  hostPeerId: string | null;
  title: string;
  status: 'rehearsal' | 'live' | 'ended';
  layout:
    | 'split_interview'
    | 'anchor_solo'
    | 'panel_grid'
    | 'screen_news_desk'
    | 'slide_fullscreen'
    | 'slide_cinema';
  lowerThird: LowerThirdConfig;
  featuredQuestionId: string | null;
  featuredCommentId?: string | null;
  publishedVideoId: string | null;
  startedLiveAt: string | null;
  closedAt?: string | null;
  /** Link-only event: hidden from public live lists and the feed; anyone with the link can watch */
  isPrivate?: boolean;
  createdAt: string;
  updatedAt: string;
  participants: LiveParticipant[];
  questions: LiveQuestion[];
  comments: LiveComment[];
}

interface LiveMemoryStore {
  rooms: Map<string, LiveRoomRecord>;
  signals: SignalEnvelope[];
  nextSeq: number;
  loadedFromDisk: boolean;
}

const DATA_DIR = process.env.VERCEL
  ? join(tmpdir(), 'vibeloop-data')
  : existsSync(join(process.cwd(), 'vibeloop-platform'))
  ? join(process.cwd(), 'vibeloop-platform', '.data')
  : join(process.cwd(), '.data');
const LIVE_FILE = join(DATA_DIR, 'live-rooms.json');

const globalAny = globalThis as unknown as { __vibeloopLiveStore?: LiveMemoryStore };

function syncFromDisk(store: LiveMemoryStore) {
  try {
    if (existsSync(LIVE_FILE)) {
      const parsed = JSON.parse(readFileSync(LIVE_FILE, 'utf8'));
      if (Array.isArray(parsed?.rooms)) {
        for (const r of parsed.rooms) {
          if (r && r.id && !store.rooms.has(r.id)) {
            store.rooms.set(r.id, {
              ...r,
              participants: Array.isArray(r.participants) ? r.participants : [],
              questions: Array.isArray(r.questions) ? r.questions : [],
              comments: Array.isArray(r.comments) ? r.comments : [],
            });
          }
        }
      }
    }
  } catch {
    // Ignore transient read race
  }
}

function getStore(): LiveMemoryStore {
  if (!globalAny.__vibeloopLiveStore) {
    globalAny.__vibeloopLiveStore = {
      rooms: new Map<string, LiveRoomRecord>(),
      signals: [],
      nextSeq: 1,
      loadedFromDisk: false,
    };
  }
  const store = globalAny.__vibeloopLiveStore;
  if (!store.loadedFromDisk) {
    store.loadedFromDisk = true;
    syncFromDisk(store);
  }
  return store;
}

function persistRooms(store: LiveMemoryStore) {
  try {
    if (!existsSync(DATA_DIR)) {
      mkdirSync(DATA_DIR, { recursive: true });
    }
    const roomsList = Array.from(store.rooms.values()).slice(-30);
    writeFileSync(LIVE_FILE, JSON.stringify({ rooms: roomsList }, null, 2), 'utf8');
  } catch {
    // Non-fatal persistence error
  }
}

/**
 * Ensures any valid room ID (`tv-XXXX` or custom slug) is available on any serverless worker instance,
 * preventing cold-instance 404s on Vercel Serverless / Fluid Compute.
 */
function ensureRoom(
  store: LiveMemoryStore,
  roomId: string,
  seed: {
    hostUserId?: string | null;
    hostUsername?: string;
    hostDisplayName?: string;
    title?: string;
    badge?: string;
    layout?: string;
    subline?: string;
    tickerText?: string;
    isPrivate?: boolean;
  } = {}
): LiveRoomRecord {
  const cleanId = String(roomId || '').trim().slice(0, 64);
  if (!store.rooms.has(cleanId)) {
    syncFromDisk(store);
  }
  const existing = store.rooms.get(cleanId);
  if (existing) {
    return existing;
  }

  const hostUsername = seed.hostUsername || 'studio_anchor';
  const hostDisplayName = seed.hostDisplayName || 'Studio Anchor';
  const title =
    String(seed.title || '').trim().slice(0, 96) ||
    'Live News Conference & Exclusive Interview';
  const presetLayout: LiveRoomRecord['layout'] = [
    'split_interview',
    'anchor_solo',
    'panel_grid',
    'screen_news_desk',
    'slide_fullscreen',
    'slide_cinema',
  ].includes(String(seed.layout || ''))
    ? (seed.layout as LiveRoomRecord['layout'])
    : 'split_interview';

  const nowIso = new Date().toISOString();
  const lowerThird = normalizeLowerThird({
    badge: seed.badge || 'LIVE INTERVIEW',
    headline: title,
    subline:
      seed.subline ||
      `Hosted on VibeLoop TV • Dial-in Guests & Live Press Q&A`,
    tickerText:
      seed.tickerText ||
      `LIVE ON VIBELOOP TV • ${title} • Reporters and viewers can submit questions in the Live Press Q&A box`,
    showLowerThird: true,
    showTicker: true,
  });

  const created: LiveRoomRecord = {
    id: cleanId,
    hostUserId: seed.hostUserId || null,
    hostUsername,
    hostDisplayName,
    hostPeerId: null,
    title,
    status: 'rehearsal',
    layout: presetLayout,
    lowerThird,
    featuredQuestionId: null,
    featuredCommentId: null,
    publishedVideoId: null,
    startedLiveAt: null,
    isPrivate: seed.isPrivate === true,
    createdAt: nowIso,
    updatedAt: nowIso,
    participants: [],
    questions: [
      {
        id: 'q-welcome',
        authorName: 'Press Desk',
        organization: 'VibeLoop Newsroom',
        text: 'Welcome to the broadcast! What is the headline takeaway for viewers tuning in today?',
        featuredCount: 0,
        createdAt: nowIso,
      },
    ],
    comments: [],
  };

  store.rooms.set(cleanId, created);
  persistRooms(store);
  return created;
}

function pruneStale(store: LiveMemoryStore, room?: LiveRoomRecord) {
  const now = Date.now();
  if (store.signals.length > 0) {
    store.signals = store.signals.filter((s) => now - s.createdAt < 60_000);
  }
  const targetRooms = room ? [room] : Array.from(store.rooms.values());
  for (const r of targetRooms) {
    r.participants = r.participants.filter((p) => now - p.lastSeenAt < 25_000);
    if (r.hostPeerId && !r.participants.some((p) => p.peerId === r.hostPeerId)) {
      const nextHost = r.participants.find((p) => p.role === 'host');
      r.hostPeerId = nextHost ? nextHost.peerId : null;
    }
  }
}

function serializeRoomSummary(r: LiveRoomRecord) {
  const guestsCount = r.participants.filter((p) => p.role === 'guest' && p.admitted).length;
  const viewersCount = r.participants.filter((p) => p.role === 'viewer').length;
  return {
    id: r.id,
    title: r.title,
    status: r.status,
    layout: r.layout,
    hostUsername: r.hostUsername,
    hostDisplayName: r.hostDisplayName,
    hostPeerId: r.hostPeerId,
    lowerThird: r.lowerThird,
    guestsCount,
    viewersCount,
    questionsCount: r.questions.length,
    commentsCount: Array.isArray(r.comments) ? r.comments.length : 0,
    publishedVideoId: r.publishedVideoId,
    startedLiveAt: r.startedLiveAt,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

async function hydrateAndEnsureRoom(
  store: LiveMemoryStore,
  roomId: string,
  seed: Parameters<typeof ensureRoom>[2] = {}
): Promise<LiveRoomRecord> {
  const cleanId = String(roomId || '').trim().slice(0, 64);
  try {
    const mongoDoc = await mongoGetLiveRoom(cleanId);
    if (mongoDoc) {
      const { _id, meta: _meta, ...rest } = mongoDoc;
      const hydrated: LiveRoomRecord = {
        ...rest,
        id: cleanId,
        participants: Array.isArray(rest.participants) ? rest.participants : [],
        questions: Array.isArray(rest.questions) ? rest.questions : [],
        comments: Array.isArray(rest.comments) ? rest.comments : [],
      };
      store.rooms.set(cleanId, hydrated);
      return hydrated;
    }
  } catch {}
  return ensureRoom(store, cleanId, seed);
}

async function persistRoomEverywhere(store: LiveMemoryStore, room: LiveRoomRecord): Promise<void> {
  store.rooms.set(room.id, room);
  persistRooms(store);
  try {
    await mongoUpsertLiveRoom(room);
  } catch {}
}

export async function GET(req: NextRequest) {
  const store = getStore();
  const { searchParams } = new URL(req.url);
  const roomId = searchParams.get('roomId');
  const peerId = searchParams.get('peerId');
  const since = Number(searchParams.get('since') || 0);

  if (!roomId) {
    pruneStale(store);
    const [mongoRooms, closedIds] = await Promise.all([
      Promise.race([
        mongoListLiveRooms(24),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 900)),
      ]).catch(() => null),
      listClosedLiveRoomIds().catch(() => new Set<string>()),
    ]);
    try {
      if (Array.isArray(mongoRooms)) {
        for (const mr of mongoRooms) {
          if (mr?.id && !store.rooms.has(mr.id)) {
            const { _id, meta: _meta, ...rest } = mr;
            store.rooms.set(mr.id, {
              ...rest,
              participants: Array.isArray(rest.participants) ? rest.participants : [],
              questions: Array.isArray(rest.questions) ? rest.questions : [],
              comments: Array.isArray(rest.comments) ? rest.comments : [],
            });
          } else if (mr?.id) {
            const cached = store.rooms.get(mr.id)!;
            if (String(mr.updatedAt || '') > String(cached.updatedAt || '')) {
              const { _id, meta: _meta, ...rest } = mr;
              store.rooms.set(mr.id, {
                ...rest,
                participants: Array.isArray(rest.participants) ? rest.participants : [],
                questions: Array.isArray(rest.questions) ? rest.questions : [],
                comments: Array.isArray(rest.comments) ? rest.comments : [],
              });
            }
          }
        }
      }
    } catch {}

    pruneStale(store);
    const all = Array.from(store.rooms.values())
      .filter((r) => !r.isPrivate)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const activeRooms = all
      .filter(
        (r) =>
          !r.closedAt &&
          !closedIds.has(r.id) &&
          (r.status === 'live' || (r.status === 'rehearsal' && r.participants.length > 0))
      )
      .map(serializeRoomSummary);
    const recentRooms = all.slice(0, 12).map(serializeRoomSummary);
    return NextResponse.json({ activeRooms, recentRooms });
  }

  const room = await hydrateAndEnsureRoom(store, roomId, {
    title: searchParams.get('title') || undefined,
    badge: searchParams.get('badge') || undefined,
    layout: searchParams.get('layout') || undefined,
  });

  const [persistedClosedAt, savedMeta] = await Promise.all([
    getLiveRoomClosedAt(roomId),
    getLiveRoomMeta(roomId),
  ]);
  if (savedMeta) {
    if (room.hostUsername === 'studio_anchor' && savedMeta.hostUsername) {
      room.hostUsername = savedMeta.hostUsername;
    }
    if (room.hostDisplayName === 'Studio Anchor' && savedMeta.hostDisplayName) {
      room.hostDisplayName = savedMeta.hostDisplayName;
    }
    if (
      room.title === 'Live News Conference & Exclusive Interview' &&
      savedMeta.title
    ) {
      room.title = savedMeta.title;
      room.lowerThird = normalizeLowerThird({
        ...room.lowerThird,
        badge: savedMeta.badge || room.lowerThird.badge,
        headline: savedMeta.title,
        subline: savedMeta.subline || room.lowerThird.subline,
      });
    }
  }
  if (persistedClosedAt) {
    room.status = 'ended';
    room.closedAt = persistedClosedAt;
  }

  if (peerId) {
    const me = room.participants.find((p) => p.peerId === peerId);
    if (me) {
      me.lastSeenAt = Date.now();
    }
  }

  pruneStale(store, room);

  const inbox = peerId
    ? store.signals.filter(
        (s) => s.roomId === roomId && s.toPeerId === peerId && s.seq > since
      )
    : [];
  const cursor =
    inbox.length > 0 ? inbox[inbox.length - 1].seq : Math.max(since, store.nextSeq - 1);

  const featuredQuestion = room.featuredQuestionId
    ? room.questions.find((q) => q.id === room.featuredQuestionId) || null
    : null;
  const featuredComment = room.featuredCommentId
    ? (room.comments || []).find((c) => c.id === room.featuredCommentId) || null
    : null;

  return NextResponse.json(
    {
      room: {
        ...room,
        comments: Array.isArray(room.comments) ? room.comments : [],
        featuredQuestion,
        featuredComment,
      },
      signals: inbox,
      cursor,
    },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}

export async function POST(req: NextRequest) {
  const store = getStore();
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '');

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  let sessionUsername: string | undefined;
  let sessionDisplayName: string | undefined;
  if (session) {
    sessionUsername = session.username;
    sessionDisplayName = session.displayName || session.username;
    if (!sessionUsername) {
      const db = await readDbAsync();
      const prof = db.profiles.find((p) => p.userId === session.sub);
      if (prof) {
        sessionUsername = prof.username;
        sessionDisplayName = prof.displayName || prof.username;
      }
    }
  }

  if (action === 'create_room') {
    const roomCode = 'tv-' + randomBytes(3).toString('hex');
    const room = ensureRoom(store, roomCode, {
      hostUserId: session?.sub || null,
      hostUsername: sessionUsername || 'studio_anchor',
      hostDisplayName: sessionDisplayName || 'Studio Anchor',
      title: body.title,
      badge: body.badge,
      layout: body.layout,
      subline: body.subline,
      tickerText: body.tickerText,
      isPrivate: body.isPrivate === true,
    });

    await persistRoomEverywhere(store, room);
    await saveLiveRoomMeta({
      roomId: room.id,
      title: room.title,
      badge: room.lowerThird?.badge || 'LIVE INTERVIEW',
      subline: room.lowerThird?.subline || '',
      hostUsername: room.hostUsername,
      hostDisplayName: room.hostDisplayName,
      layout: room.layout,
      updatedAt: room.updatedAt,
    });

    return NextResponse.json({
      created: true,
      room,
      guestInvitePath: `/live/${room.id}?role=guest`,
      watchPath: `/live/${room.id}`,
    });
  }

  const roomId = String(body.roomId || '').trim();
  if (!roomId) {
    return NextResponse.json({ error: 'Missing roomId.' }, { status: 400 });
  }

  const room = await hydrateAndEnsureRoom(store, roomId, {
    hostUserId: session?.sub || null,
    hostUsername: sessionUsername,
    hostDisplayName: sessionDisplayName,
    title: body.title,
    badge: body.badge,
    layout: body.layout,
    subline: body.subline,
    tickerText: body.tickerText,
  });

  if (action === 'join_room') {
    const peerId = String(body.peerId || '').trim() || `peer-${randomUUID().slice(0, 8)}`;
    const hostCurrentlyActive = room.participants.some(
      (p) => p.role === 'host' && p.peerId !== peerId && Date.now() - p.lastSeenAt < 25_000
    );
    const differentLoggedInUser =
      Boolean(room.hostUserId) && Boolean(session?.sub) && room.hostUserId !== session!.sub;
    const reqRole: 'host' | 'guest' | 'viewer' =
      body.role === 'host'
        ? differentLoggedInUser && hostCurrentlyActive
          ? 'viewer'
          : 'host'
        : body.role === 'guest'
        ? 'guest'
        : 'viewer';
    const displayName =
      String(body.displayName || '').trim().slice(0, 48) ||
      (reqRole === 'host' ? room.hostDisplayName : reqRole === 'guest' ? 'Special Guest' : 'Viewer');
    const titleRole =
      String(body.titleRole || '').trim().slice(0, 48) ||
      (reqRole === 'host'
        ? 'Host / Anchor'
        : reqRole === 'guest'
        ? 'Live Guest'
        : 'Audience');

    pruneStale(store, room);

    const existing = room.participants.find((p) => p.peerId === peerId);
    if (existing) {
      existing.role = reqRole;
      existing.displayName = displayName;
      existing.titleRole = titleRole;
      existing.cameraEnabled = body.cameraEnabled !== false;
      existing.micEnabled = body.micEnabled !== false;
      existing.lastSeenAt = Date.now();
    } else {
      room.participants.push({
        peerId,
        role: reqRole,
        displayName,
        titleRole,
        admitted: true,
        mutedByHost: false,
        cameraEnabled: body.cameraEnabled !== false,
        micEnabled: body.micEnabled !== false,
        lastSeenAt: Date.now(),
      });
    }

    if (reqRole === 'host') {
      room.hostPeerId = peerId;
      room.closedAt = null;
      if (room.status === 'ended') {
        room.status = 'rehearsal';
      }
      await setLiveRoomClosedState(roomId, false);
      if (sessionUsername) room.hostUsername = sessionUsername;
      if (displayName) room.hostDisplayName = displayName;
      await saveLiveRoomMeta({
        roomId: room.id,
        title: room.title,
        badge: room.lowerThird?.badge || 'LIVE INTERVIEW',
        subline: room.lowerThird?.subline || '',
        hostUsername: room.hostUsername,
        hostDisplayName: room.hostDisplayName,
        layout: room.layout,
        updatedAt: new Date().toISOString(),
      });
    }

    room.updatedAt = new Date().toISOString();
    await persistRoomEverywhere(store, room);
    return NextResponse.json({
      joined: true,
      peerId,
      cursor: Math.max(0, store.nextSeq - 1),
      room,
    });
  }

  if (action === 'leave_room') {
    const peerId = String(body.peerId || '');
    room.participants = room.participants.filter((p) => p.peerId !== peerId);
    if (room.hostPeerId === peerId) {
      const nextHost = room.participants.find((p) => p.role === 'host');
      room.hostPeerId = nextHost ? nextHost.peerId : null;
    }
    room.updatedAt = new Date().toISOString();
    await persistRoomEverywhere(store, room);
    return NextResponse.json({ left: true });
  }

  if (action === 'close_room') {
    const closedAt = await setLiveRoomClosedState(roomId, true);
    room.status = 'ended';
    room.closedAt = closedAt || new Date().toISOString();
    room.participants = [];
    room.hostPeerId = null;
    room.updatedAt = new Date().toISOString();
    await persistRoomEverywhere(store, room);
    return NextResponse.json({ closed: true, room });
  }

  if (action === 'update_participant_media') {
    const peerId = String(body.peerId || '');
    const p = room.participants.find((item) => item.peerId === peerId);
    if (p) {
      if (typeof body.cameraEnabled === 'boolean') p.cameraEnabled = body.cameraEnabled;
      if (typeof body.micEnabled === 'boolean') p.micEnabled = body.micEnabled;
      if (typeof body.displayName === 'string' && body.displayName.trim()) {
        p.displayName = body.displayName.trim().slice(0, 48);
      }
      if (typeof body.titleRole === 'string' && body.titleRole.trim()) {
        p.titleRole = body.titleRole.trim().slice(0, 48);
      }
      p.lastSeenAt = Date.now();
    }
    return NextResponse.json({ ok: true });
  }

  if (action === 'moderate_guest') {
    const targetPeerId = String(body.targetPeerId || '');
    const target = room.participants.find((p) => p.peerId === targetPeerId);
    if (target) {
      if (typeof body.admitted === 'boolean') target.admitted = body.admitted;
      if (typeof body.mutedByHost === 'boolean') target.mutedByHost = body.mutedByHost;
      room.updatedAt = new Date().toISOString();
    }
    return NextResponse.json({ ok: true, room });
  }

  if (action === 'signal') {
    const fromPeerId = String(body.fromPeerId || '');
    const toPeerId = String(body.toPeerId || '');
    const kind = body.kind as SignalEnvelope['kind'];
    if (!fromPeerId || !toPeerId || !kind) {
      return NextResponse.json({ error: 'Invalid WebRTC signal envelope.' }, { status: 400 });
    }
    const sender = room.participants.find((p) => p.peerId === fromPeerId);
    if (sender) sender.lastSeenAt = Date.now();

    const env: SignalEnvelope = {
      seq: store.nextSeq++,
      roomId,
      fromPeerId,
      toPeerId,
      kind,
      payload: body.payload ?? null,
      createdAt: Date.now(),
    };
    store.signals.push(env);
    return NextResponse.json({ sent: true, seq: env.seq });
  }

  if (action === 'update_graphics') {
    if (
      body.layout &&
      [
        'split_interview',
        'anchor_solo',
        'panel_grid',
        'screen_news_desk',
        'slide_fullscreen',
        'slide_cinema',
      ].includes(body.layout)
    ) {
      room.layout = body.layout;
    }
    if (body.title && String(body.title).trim()) {
      room.title = String(body.title).trim().slice(0, 96);
    }
    if (body.lowerThird && typeof body.lowerThird === 'object') {
      room.lowerThird = normalizeLowerThird({
        ...room.lowerThird,
        ...body.lowerThird,
      });
    }
    if (body.status && ['rehearsal', 'live', 'ended'].includes(body.status)) {
      if (body.status === 'live' && !room.startedLiveAt) {
        room.startedLiveAt = new Date().toISOString();
      }
      room.status = body.status;
    }
    if (body.featuredQuestionId !== undefined) {
      room.featuredQuestionId = body.featuredQuestionId ? String(body.featuredQuestionId) : null;
      if (room.featuredQuestionId) room.featuredCommentId = null;
    }
    if (body.featuredCommentId !== undefined) {
      room.featuredCommentId = body.featuredCommentId ? String(body.featuredCommentId) : null;
      if (room.featuredCommentId) room.featuredQuestionId = null;
    }
    if (body.publishedVideoId) {
      room.publishedVideoId = String(body.publishedVideoId);
    }
    room.updatedAt = new Date().toISOString();
    await persistRoomEverywhere(store, room);
    return NextResponse.json({ updated: true, room });
  }

  if (action === 'add_live_comment') {
    const text = String(body.body || body.text || '').trim().slice(0, 400);
    if (!text) {
      return NextResponse.json({ error: 'Please enter a comment.' }, { status: 400 });
    }
    if (!Array.isArray(room.comments)) room.comments = [];

    // Idempotency guard if client pre-generated an ID for instant DataChannel broadcast
    const incomingId = body.id ? String(body.id).slice(0, 48) : `lc-${randomUUID().slice(0, 10)}`;
    const existing = room.comments.find((c) => c.id === incomingId);
    if (existing) {
      return NextResponse.json({ created: true, comment: existing, room });
    }

    const authorRole: 'host' | 'guest' | 'viewer' =
      body.authorRole === 'host' || body.authorRole === 'guest' ? body.authorRole : 'viewer';
    const authorName =
      String(body.authorName || sessionDisplayName || sessionUsername || '').trim().slice(0, 42) ||
      (authorRole === 'host' ? 'Host' : authorRole === 'guest' ? 'Guest Speaker' : 'Live Viewer');
    const authorHandle = sessionUsername
      ? `@${sessionUsername.replace(/^@/, '')}`
      : body.authorHandle
      ? String(body.authorHandle).slice(0, 34)
      : null;

    const comment: LiveComment = {
      id: incomingId,
      authorId: session?.sub || (body.authorId ? String(body.authorId).slice(0, 48) : null),
      authorName,
      authorHandle,
      authorRole,
      avatarColor: String(body.avatarColor || session?.avatarColor || '#7466F5').slice(0, 20),
      parentId: body.parentId ? String(body.parentId).slice(0, 48) : null,
      body: text,
      slideIndex:
        typeof body.slideIndex === 'number' && Number.isFinite(body.slideIndex)
          ? Math.max(0, Math.floor(body.slideIndex))
          : null,
      slideTitle: body.slideTitle ? String(body.slideTitle).trim().slice(0, 72) : null,
      reactions: {},
      createdAt: new Date().toISOString(),
    };

    room.comments.push(comment);
    if (room.comments.length > 150) {
      room.comments = room.comments.slice(-150);
    }
    room.updatedAt = comment.createdAt;
    await persistRoomEverywhere(store, room);
    return NextResponse.json({ created: true, comment, room });
  }

  if (action === 'react_live_comment') {
    const commentId = String(body.commentId || '').trim();
    const emoji = String(body.emoji || '👍').trim().slice(0, 8);
    if (!Array.isArray(room.comments)) room.comments = [];
    const target = room.comments.find((c) => c.id === commentId);
    if (!target) {
      return NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
    }
    if (!target.reactions) target.reactions = {};
    target.reactions[emoji] = Math.min(999, (target.reactions[emoji] || 0) + 1);
    room.updatedAt = new Date().toISOString();
    await persistRoomEverywhere(store, room);
    return NextResponse.json({ ok: true, comment: target });
  }

  if (action === 'delete_live_comment') {
    const commentId = String(body.commentId || '').trim();
    if (!Array.isArray(room.comments)) room.comments = [];
    room.comments = room.comments.filter((c) => c.id !== commentId);
    if (room.featuredCommentId === commentId) {
      room.featuredCommentId = null;
    }
    room.updatedAt = new Date().toISOString();
    await persistRoomEverywhere(store, room);
    return NextResponse.json({ deleted: true, room });
  }

  if (action === 'submit_question') {
    const text = String(body.text || '').trim().slice(0, 220);
    if (!text) {
      return NextResponse.json({ error: 'Please enter a question.' }, { status: 400 });
    }
    const authorName = String(body.authorName || '').trim().slice(0, 40) || 'Audience Member';
    const organization = String(body.organization || '').trim().slice(0, 40) || 'Live Q&A';
    const q: LiveQuestion = {
      id: 'q-' + randomUUID().slice(0, 8),
      authorName,
      organization,
      text,
      featuredCount: 0,
      createdAt: new Date().toISOString(),
    };
    room.questions.unshift(q);
    room.questions = room.questions.slice(0, 80);
    room.updatedAt = new Date().toISOString();
    await persistRoomEverywhere(store, room);
    return NextResponse.json({ submitted: true, question: q });
  }

  return NextResponse.json({ error: `Unknown live action: ${action}` }, { status: 400 });
}
