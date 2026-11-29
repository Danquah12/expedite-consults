import { Db, MongoClient, MongoClientOptions } from 'mongodb';
import type {
  LiveRoomMetaSummary,
  LiveRoomPresentationState,
  StoredEducationMaterial,
  StoredSlideDeck,
} from './server-db';

export interface MongoLiveParticipantDoc {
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

export interface MongoLiveQuestionDoc {
  id: string;
  authorName: string;
  organization: string;
  text: string;
  featuredCount: number;
  createdAt: string;
}

export interface MongoLiveCommentDoc {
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

export interface MongoFeedCommentDoc {
  _id: string;
  id: string;
  videoId: string;
  authorId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarColor: string;
  authorAvatarUrl?: string | null;
  parentId: string | null;
  body: string;
  slideBadge?: string | null;
  likesCount?: number;
  likedBy?: string[];
  status: 'visible' | 'removed';
  createdAt: string;
}

export interface MongoLiveRoomDoc {
  _id: string;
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
  lowerThird: {
    showLowerThird: boolean;
    badge: string;
    headline: string;
    subline: string;
    showTicker: boolean;
    tickerText: string;
  };
  featuredQuestionId: string | null;
  featuredCommentId?: string | null;
  publishedVideoId: string | null;
  startedLiveAt: string | null;
  closedAt?: string | null;
  meta?: LiveRoomMetaSummary | null;
  createdAt: string;
  updatedAt: string;
  participants: MongoLiveParticipantDoc[];
  questions: MongoLiveQuestionDoc[];
  comments?: MongoLiveCommentDoc[];
}

interface MongoGlobalCache {
  __vibeloopMongoPromise?: Promise<MongoClient> | null;
  __vibeloopMongoUri?: string;
  __vibeloopMongoIndexesReady?: boolean;
}

const g = globalThis as unknown as MongoGlobalCache;

/**
 * Serverless Connection Pool Configuration for Vercel Functions (iad1) -> MongoDB Atlas M0 (iad1).
 *
 * Rationale per parameter:
 * - maxPoolSize: 5 — Each warm Vercel serverless function instance maintains its own pool;
 *   (5 + 2 monitoring) * 3 replica set members = 21 sockets/instance, keeping burst concurrency
 *   safely within the M0 shared 500-connection ceiling.
 * - minPoolSize: 0 — Allows idle function instances to scale down to 0 open sockets (~1 MB RAM/conn on Atlas).
 * - maxIdleTimeMS: 20_000 — Releases idle pooled sockets after 20s between meeting bursts (10-30s serverless window).
 * - connectTimeoutMS: 5_000 — Same-region (iad1 -> iad1) TCP+TLS handshakes complete in <100ms; 5s fails fast on network issues.
 * - socketTimeoutMS: 25_000 — Ensures short OLTP document reads/upserts never hang sockets indefinitely.
 * - serverSelectionTimeoutMS: 5_000 — Fast replica-set primary election / failover detection.
 */
const SERVERLESS_MONGO_OPTIONS: MongoClientOptions = {
  appName: 'vibeloop-live-meetings',
  maxPoolSize: 5,
  minPoolSize: 0,
  maxIdleTimeMS: 20_000,
  connectTimeoutMS: 5_000,
  socketTimeoutMS: 25_000,
  serverSelectionTimeoutMS: 5_000,
};

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().startsWith('mongodb'));
}

export async function getMongoDb(): Promise<Db | null> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || !uri.startsWith('mongodb')) {
    return null;
  }

  if (!g.__vibeloopMongoPromise || g.__vibeloopMongoUri !== uri) {
    const client = new MongoClient(uri, SERVERLESS_MONGO_OPTIONS);
    g.__vibeloopMongoUri = uri;
    g.__vibeloopMongoPromise = client.connect().catch((err) => {
      g.__vibeloopMongoPromise = null;
      throw err;
    });
  }

  const client = await g.__vibeloopMongoPromise;
  const dbName = (process.env.MONGODB_DB_NAME || 'vibeloop').trim();
  const db = client.db(dbName);

  if (!g.__vibeloopMongoIndexesReady) {
    g.__vibeloopMongoIndexesReady = true;
    // Create minimal query-aligned indexes asynchronously once per warm worker
    Promise.all([
      db
        .collection('live_rooms')
        .createIndex({ status: 1, closedAt: 1, updatedAt: -1 }, { background: true }),
      db
        .collection('education_decks')
        .createIndex({ roomId: 1, updatedAt: -1 }, { background: true }),
      db
        .collection('education_decks')
        .createIndex({ ownerId: 1, updatedAt: -1 }, { background: true }),
      db
        .collection('education_materials')
        .createIndex({ roomId: 1, createdAt: -1 }, { background: true }),
      db
        .collection('feed_comments')
        .createIndex({ videoId: 1, createdAt: 1 }, { background: true }),
    ]).catch(() => {
      g.__vibeloopMongoIndexesReady = false;
    });
  }

  return db;
}

export async function mongoHealthCheck(): Promise<{
  configured: boolean;
  connected: boolean;
  database: string;
  collections?: {
    liveRooms: number;
    educationDecks: number;
    educationMaterials: number;
    activePresentations: number;
  };
  error?: string;
}> {
  const dbName = (process.env.MONGODB_DB_NAME || 'vibeloop').trim();
  if (!isMongoConfigured()) {
    return { configured: false, connected: false, database: dbName };
  }
  try {
    const db = await getMongoDb();
    if (!db) return { configured: true, connected: false, database: dbName };
    await db.command({ ping: 1 });
    const [liveRooms, educationDecks, educationMaterials, activePresentations] = await Promise.all([
      db.collection('live_rooms').estimatedDocumentCount(),
      db.collection('education_decks').estimatedDocumentCount(),
      db.collection('education_materials').estimatedDocumentCount(),
      db.collection('live_room_presentations').estimatedDocumentCount(),
    ]);
    return {
      configured: true,
      connected: true,
      database: db.databaseName,
      collections: {
        liveRooms,
        educationDecks,
        educationMaterials,
        activePresentations,
      },
    };
  } catch (err: any) {
    return {
      configured: true,
      connected: false,
      database: dbName,
      error: err?.message ? String(err.message).slice(0, 160) : 'MongoDB ping failed',
    };
  }
}

// ==================== 1. LIVE MEETINGS & STUDIO ROOMS (Co-Located Document Model) ====================

export async function mongoGetLiveRoom(roomId: string): Promise<MongoLiveRoomDoc | null> {
  const clean = String(roomId || '').trim();
  if (!clean) return null;
  const db = await getMongoDb();
  if (!db) return null;
  const doc = await db.collection<MongoLiveRoomDoc>('live_rooms').findOne({ _id: clean });
  return doc || null;
}

export async function mongoUpsertLiveRoom(
  room: Omit<MongoLiveRoomDoc, '_id'>
): Promise<MongoLiveRoomDoc | null> {
  const clean = String(room.id || '').trim();
  if (!clean) return null;
  const db = await getMongoDb();
  if (!db) return null;

  // Enforce bounded embedded arrays (< 16 MB BSON limit best practice)
  const boundedParticipants = Array.isArray(room.participants)
    ? room.participants.slice(0, 32)
    : [];
  const boundedQuestions = Array.isArray(room.questions)
    ? room.questions.slice(0, 80)
    : [];
  const boundedComments = Array.isArray(room.comments)
    ? room.comments.slice(0, 150)
    : [];

  const docToSet = {
    id: clean,
    hostUserId: room.hostUserId || null,
    hostUsername: room.hostUsername || 'studio_anchor',
    hostDisplayName: room.hostDisplayName || 'Studio Anchor',
    hostPeerId: room.hostPeerId || null,
    title: room.title || 'Live News Conference & Exclusive Interview',
    status: room.status || 'rehearsal',
    layout: room.layout || 'split_interview',
    lowerThird: room.lowerThird,
    featuredQuestionId: room.featuredQuestionId || null,
    featuredCommentId: room.featuredCommentId || null,
    publishedVideoId: room.publishedVideoId || null,
    startedLiveAt: room.startedLiveAt || null,
    closedAt: room.closedAt ?? null,
    updatedAt: room.updatedAt || new Date().toISOString(),
    participants: boundedParticipants,
    questions: boundedQuestions,
    comments: boundedComments,
    ...(room.meta ? { meta: room.meta } : {}),
  };

  await db.collection<MongoLiveRoomDoc>('live_rooms').updateOne(
    { _id: clean },
    {
      $set: docToSet,
      $setOnInsert: {
        createdAt: room.createdAt || new Date().toISOString(),
      },
    },
    { upsert: true }
  );

  return {
    _id: clean,
    createdAt: room.createdAt || docToSet.updatedAt,
    ...docToSet,
  };
}

export async function mongoListLiveRooms(limit = 24): Promise<MongoLiveRoomDoc[] | null> {
  const db = await getMongoDb();
  if (!db) return null;
  const docs = await db
    .collection<MongoLiveRoomDoc>('live_rooms')
    .find({})
    .sort({ updatedAt: -1 })
    .limit(Math.min(60, Math.max(1, limit)))
    .toArray();
  return docs;
}

export async function mongoSetRoomClosedState(
  roomId: string,
  closed: boolean
): Promise<string | null> {
  const clean = String(roomId || '').trim();
  if (!clean) return null;
  const db = await getMongoDb();
  if (!db) return null;

  const nowIso = new Date().toISOString();
  if (closed) {
    await db.collection<MongoLiveRoomDoc>('live_rooms').updateOne(
      { _id: clean },
      {
        $set: {
          id: clean,
          status: 'ended',
          closedAt: nowIso,
          hostPeerId: null,
          participants: [],
          updatedAt: nowIso,
        },
        $setOnInsert: {
          hostUserId: null,
          hostUsername: 'studio_anchor',
          hostDisplayName: 'Studio Anchor',
          title: 'Live Broadcast',
          layout: 'split_interview',
          lowerThird: {
            showLowerThird: true,
            badge: 'LIVE INTERVIEW',
            headline: 'Live Broadcast',
            subline: '',
            showTicker: true,
            tickerText: '',
          },
          featuredQuestionId: null,
          publishedVideoId: null,
          startedLiveAt: null,
          questions: [],
          createdAt: nowIso,
        },
      },
      { upsert: true }
    );
    return nowIso;
  } else {
    await db.collection<MongoLiveRoomDoc>('live_rooms').updateOne(
      { _id: clean },
      { $set: { closedAt: null, updatedAt: nowIso } }
    );
    return null;
  }
}

export async function mongoGetRoomClosedAt(roomId: string): Promise<string | null | undefined> {
  const clean = String(roomId || '').trim();
  if (!clean) return null;
  const db = await getMongoDb();
  if (!db) return undefined;
  const doc = await db
    .collection<MongoLiveRoomDoc>('live_rooms')
    .findOne({ _id: clean }, { projection: { closedAt: 1 } });
  return doc?.closedAt || null;
}

export async function mongoListClosedRoomIds(): Promise<Set<string> | null> {
  const db = await getMongoDb();
  if (!db) return null;
  const docs = await db
    .collection<MongoLiveRoomDoc>('live_rooms')
    .find({ closedAt: { $ne: null } }, { projection: { _id: 1, closedAt: 1 } })
    .sort({ updatedAt: -1 })
    .limit(200)
    .toArray();
  const set = new Set<string>();
  for (const d of docs) {
    if (d._id && d.closedAt) set.add(String(d._id));
  }
  return set;
}

export async function mongoSaveRoomMeta(meta: LiveRoomMetaSummary): Promise<boolean> {
  const clean = String(meta.roomId || '').trim();
  if (!clean) return false;
  const db = await getMongoDb();
  if (!db) return false;
  await db.collection<MongoLiveRoomDoc>('live_rooms').updateOne(
    { _id: clean },
    {
      $set: {
        id: clean,
        meta,
        updatedAt: meta.updatedAt || new Date().toISOString(),
      },
      $setOnInsert: {
        hostUserId: null,
        hostUsername: meta.hostUsername || 'studio_anchor',
        hostDisplayName: meta.hostDisplayName || 'Studio Anchor',
        hostPeerId: null,
        title: meta.title || 'Live News Conference & Exclusive Interview',
        status: 'rehearsal',
        layout: (meta.layout as any) || 'split_interview',
        lowerThird: {
          showLowerThird: true,
          badge: meta.badge || 'LIVE INTERVIEW',
          headline: meta.title || 'Live Broadcast',
          subline: meta.subline || '',
          showTicker: true,
          tickerText: '',
        },
        featuredQuestionId: null,
        publishedVideoId: null,
        startedLiveAt: null,
        closedAt: null,
        participants: [],
        questions: [],
        createdAt: meta.updatedAt || new Date().toISOString(),
      },
    },
    { upsert: true }
  );
  return true;
}

export async function mongoGetRoomMeta(
  roomId: string
): Promise<LiveRoomMetaSummary | null | undefined> {
  const clean = String(roomId || '').trim();
  if (!clean) return null;
  const db = await getMongoDb();
  if (!db) return undefined;
  const doc = await db.collection<MongoLiveRoomDoc>('live_rooms').findOne(
    { _id: clean },
    {
      projection: {
        meta: 1,
        id: 1,
        title: 1,
        lowerThird: 1,
        hostUsername: 1,
        hostDisplayName: 1,
        layout: 1,
        updatedAt: 1,
      },
    }
  );
  if (!doc) return null;
  if (doc.meta) return doc.meta;
  return {
    roomId: clean,
    title: doc.title,
    badge: doc.lowerThird?.badge || 'LIVE INTERVIEW',
    subline: doc.lowerThird?.subline || '',
    hostUsername: doc.hostUsername,
    hostDisplayName: doc.hostDisplayName,
    layout: doc.layout,
    updatedAt: doc.updatedAt,
  };
}

// ==================== 2. SLIDE DECKS (PDF, PPTX, IMAGES & WHITEBOARD BUILDER) ====================

type MongoDeckDoc = StoredSlideDeck & { _id: string };

export async function mongoSaveEducationDeck(deck: StoredSlideDeck): Promise<boolean> {
  const db = await getMongoDb();
  if (!db) return false;
  const boundedSlides = Array.isArray(deck.slides) ? deck.slides.slice(0, 160) : [];
  const doc: MongoDeckDoc = {
    ...deck,
    _id: deck.id,
    slides: boundedSlides,
  };
  await db
    .collection<MongoDeckDoc>('education_decks')
    .replaceOne({ _id: deck.id }, doc, { upsert: true });
  return true;
}

export async function mongoGetEducationDeckById(
  deckId: string
): Promise<StoredSlideDeck | null | undefined> {
  const clean = String(deckId || '').trim();
  if (!clean) return null;
  const db = await getMongoDb();
  if (!db) return undefined;
  const doc = await db.collection<MongoDeckDoc>('education_decks').findOne({ _id: clean });
  if (!doc) return null;
  const { _id, ...rest } = doc;
  return rest;
}

export async function mongoListEducationDecks(params: {
  roomId?: string | null;
  ownerId?: string | null;
  limit?: number;
}): Promise<StoredSlideDeck[] | null> {
  const db = await getMongoDb();
  if (!db) return null;
  const limit = Math.min(50, Math.max(1, params.limit || 20));

  let filter: Record<string, any> = {};
  if (params.roomId && params.ownerId) {
    filter = { $or: [{ roomId: params.roomId }, { ownerId: params.ownerId }] };
  } else if (params.roomId) {
    filter = { roomId: params.roomId };
  } else if (params.ownerId) {
    filter = { ownerId: params.ownerId };
  }

  const docs = await db
    .collection<MongoDeckDoc>('education_decks')
    .find(filter)
    .sort({ updatedAt: -1 })
    .limit(limit)
    .toArray();

  return docs.map(({ _id, ...rest }) => rest);
}

export async function mongoDeleteEducationDeck(deckId: string): Promise<boolean> {
  const clean = String(deckId || '').trim();
  if (!clean) return false;
  const db = await getMongoDb();
  if (!db) return false;
  await db.collection<MongoDeckDoc>('education_decks').deleteOne({ _id: clean });
  return true;
}

// ==================== 3. COURSE HANDOUTS & EDUCATION MATERIALS ====================

type MongoMaterialDoc = StoredEducationMaterial & { _id: string };

export async function mongoSaveEducationMaterial(mat: StoredEducationMaterial): Promise<boolean> {
  const db = await getMongoDb();
  if (!db) return false;
  const doc: MongoMaterialDoc = { ...mat, _id: mat.id };
  await db
    .collection<MongoMaterialDoc>('education_materials')
    .replaceOne({ _id: mat.id }, doc, { upsert: true });
  return true;
}

export async function mongoListEducationMaterials(
  roomId: string
): Promise<StoredEducationMaterial[] | null> {
  const clean = String(roomId || '').trim();
  if (!clean) return [];
  const db = await getMongoDb();
  if (!db) return null;
  const docs = await db
    .collection<MongoMaterialDoc>('education_materials')
    .find({ roomId: clean })
    .sort({ createdAt: -1 })
    .limit(60)
    .toArray();
  return docs.map(({ _id, ...rest }) => rest);
}

export async function mongoDeleteEducationMaterial(materialId: string): Promise<boolean> {
  const clean = String(materialId || '').trim();
  if (!clean) return false;
  const db = await getMongoDb();
  if (!db) return false;
  await db.collection<MongoMaterialDoc>('education_materials').deleteOne({ _id: clean });
  return true;
}

// ==================== 4. LIVE STAGE PRESENTATION, ZOOM, PAN & WHITEBOARD STROKES ====================

type MongoPresentationDoc = LiveRoomPresentationState & { _id: string };

export async function mongoSaveLiveRoomPresentation(
  state: LiveRoomPresentationState
): Promise<boolean> {
  const clean = String(state.roomId || '').trim();
  if (!clean) return false;
  const db = await getMongoDb();
  if (!db) return false;
  const doc: MongoPresentationDoc = {
    ...state,
    _id: clean,
    roomId: clean,
    updatedAt: state.updatedAt || new Date().toISOString(),
  };
  await db
    .collection<MongoPresentationDoc>('live_room_presentations')
    .replaceOne({ _id: clean }, doc, { upsert: true });
  return true;
}

export async function mongoGetLiveRoomPresentation(
  roomId: string
): Promise<LiveRoomPresentationState | null | undefined> {
  const clean = String(roomId || '').trim();
  if (!clean) return null;
  const db = await getMongoDb();
  if (!db) return undefined;
  const doc = await db
    .collection<MongoPresentationDoc>('live_room_presentations')
    .findOne({ _id: clean });
  if (!doc) return null;
  const { _id, ...rest } = doc;
  return rest;
}

// ==================== 5. FEED & RECORDED BROADCAST COMMENTS (Zero-Contention Atomic Collection) ====================

export async function mongoInsertFeedComment(
  comment: Omit<MongoFeedCommentDoc, '_id'>
): Promise<boolean> {
  const db = await getMongoDb();
  if (!db) return false;
  const doc: MongoFeedCommentDoc = {
    ...comment,
    _id: comment.id,
    likesCount: comment.likesCount || 0,
    likedBy: Array.isArray(comment.likedBy) ? comment.likedBy : [],
  };
  await db
    .collection<MongoFeedCommentDoc>('feed_comments')
    .replaceOne({ _id: comment.id }, doc, { upsert: true });
  return true;
}

export async function mongoListFeedCommentsForVideos(
  videoIds?: string[]
): Promise<MongoFeedCommentDoc[] | null> {
  const db = await getMongoDb();
  if (!db) return null;
  const filter: Record<string, any> =
    Array.isArray(videoIds) && videoIds.length > 0
      ? { videoId: { $in: videoIds }, status: { $ne: 'removed' } }
      : { status: { $ne: 'removed' } };
  const docs = await db
    .collection<MongoFeedCommentDoc>('feed_comments')
    .find(filter)
    .sort({ createdAt: 1 })
    .limit(2500)
    .toArray();
  return docs;
}

export async function mongoDeleteFeedComment(
  commentId: string,
  requesterId: string
): Promise<boolean> {
  const clean = String(commentId || '').trim();
  if (!clean) return false;
  const db = await getMongoDb();
  if (!db) return false;
  const res = await db
    .collection<MongoFeedCommentDoc>('feed_comments')
    .updateOne(
      { _id: clean, authorId: requesterId },
      { $set: { status: 'removed' } }
    );
  return res.modifiedCount > 0;
}

export async function mongoToggleLikeFeedComment(
  commentId: string,
  actorKey: string
): Promise<{ liked: boolean; likesCount: number } | null> {
  const clean = String(commentId || '').trim();
  if (!clean || !actorKey) return null;
  const db = await getMongoDb();
  if (!db) return null;
  const col = db.collection<MongoFeedCommentDoc>('feed_comments');
  const existing = await col.findOne({ _id: clean });
  if (!existing) return null;
  const likedBy = Array.isArray(existing.likedBy) ? existing.likedBy : [];
  const already = likedBy.includes(actorKey);
  const nextLikedBy = already
    ? likedBy.filter((x) => x !== actorKey)
    : [...likedBy.slice(-500), actorKey];
  const nextCount = Math.max(0, nextLikedBy.length);
  await col.updateOne(
    { _id: clean },
    { $set: { likedBy: nextLikedBy, likesCount: nextCount } }
  );
  return { liked: !already, likesCount: nextCount };
}

// ==================== 6. CORE APP_STATE MIRROR IN MONGODB ATLAS ====================

export interface MongoAppStateDoc {
  _id: string;
  version: number;
  updatedAt: string;
  data: any;
}

export async function mongoGetAppState(): Promise<{ data: any; version: number } | null> {
  try {
    const db = await getMongoDb();
    if (!db) return null;
    const doc = await db.collection<MongoAppStateDoc>('app_state').findOne({ _id: 'primary' });
    if (!doc || !doc.data) return null;
    return { data: doc.data, version: Number(doc.version || 1) };
  } catch {
    return null;
  }
}

export async function mongoSaveAppState(data: any, version: number): Promise<boolean> {
  try {
    const db = await getMongoDb();
    if (!db) return false;
    const doc: MongoAppStateDoc = {
      _id: 'primary',
      version: Number(version || 1),
      updatedAt: new Date().toISOString(),
      data,
    };
    await db
      .collection<MongoAppStateDoc>('app_state')
      .replaceOne({ _id: 'primary' }, doc, { upsert: true });
    return true;
  } catch {
    return false;
  }
}

// ==================== 7. USER REGISTRY IN MONGODB ATLAS ====================

export interface MongoRegistryUserDoc {
  _id: string; // normalized email
  email: string;
  usernameKey: string;
  data: any;
  createdAt: string;
  updatedAt: string;
}

export async function mongoRegistryFindByEmail(emailKey: string): Promise<any | null> {
  try {
    const db = await getMongoDb();
    if (!db || !emailKey) return null;
    const doc = await db.collection<MongoRegistryUserDoc>('registry_users').findOne({ _id: emailKey });
    return doc?.data || null;
  } catch {
    return null;
  }
}

export async function mongoRegistryUsernameTaken(uKey: string): Promise<boolean | null> {
  try {
    const db = await getMongoDb();
    if (!db || !uKey) return null;
    const doc = await db
      .collection<MongoRegistryUserDoc>('registry_users')
      .findOne({ usernameKey: uKey }, { projection: { _id: 1 } });
    return Boolean(doc);
  } catch {
    return null;
  }
}

export async function mongoRegistryUpsertUser(
  emailKey: string,
  uKey: string,
  user: any
): Promise<{ ok: true } | { ok: false; reason: 'email_taken' | 'username_taken' } | null> {
  try {
    const db = await getMongoDb();
    if (!db) return null;
    const col = db.collection<MongoRegistryUserDoc>('registry_users');
    const clash = await col.findOne({ $or: [{ _id: emailKey }, { usernameKey: uKey }] });
    if (clash) {
      if (clash._id === emailKey) return { ok: false, reason: 'email_taken' };
      return { ok: false, reason: 'username_taken' };
    }
    const now = new Date().toISOString();
    const doc: MongoRegistryUserDoc = {
      _id: emailKey,
      email: emailKey,
      usernameKey: uKey,
      data: { ...user, email: emailKey },
      createdAt: user.createdAt || now,
      updatedAt: now,
    };
    await col.replaceOne({ _id: emailKey }, doc, { upsert: true });
    return { ok: true };
  } catch {
    return null;
  }
}

export async function mongoRegistryUpdateUser(emailKey: string, uKey: string, user: any): Promise<boolean> {
  try {
    const db = await getMongoDb();
    if (!db) return false;
    const now = new Date().toISOString();
    const doc: MongoRegistryUserDoc = {
      _id: emailKey,
      email: emailKey,
      usernameKey: uKey,
      data: { ...user, email: emailKey, updatedAt: now },
      createdAt: user.createdAt || now,
      updatedAt: now,
    };
    await db
      .collection<MongoRegistryUserDoc>('registry_users')
      .replaceOne({ _id: emailKey }, doc, { upsert: true });
    return true;
  } catch {
    return false;
  }
}

export async function mongoRegistryExportAll(): Promise<any[] | null> {
  try {
    const db = await getMongoDb();
    if (!db) return null;
    const docs = await db
      .collection<MongoRegistryUserDoc>('registry_users')
      .find({})
      .sort({ createdAt: 1 })
      .limit(2000)
      .toArray();
    return docs.map((d) => d.data).filter(Boolean);
  } catch {
    return null;
  }
}


