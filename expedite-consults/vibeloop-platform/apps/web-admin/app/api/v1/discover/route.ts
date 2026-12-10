import { NextRequest, NextResponse } from 'next/server';
import { AUDIENCE_PILLARS } from '@vibeloop/shared';
import { readDbAsync, SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/server-db';
import {
  applyUniqueSessionHeadersAndCookie,
  permuteItemsForSession,
  resolveRequestViewerSession,
} from '@/lib/session-feed-permutation';

export const dynamic = 'force-dynamic';

/**
 * Discover & search (DISC-01): ranked, paginated results across videos, creators and hashtags.
 * Every number comes from real stored activity — nothing is invented.
 *   GET /api/v1/discover?q=&type=all|videos|creators|hashtags&pillar=&cursor=0&limit=12
 */

/** Relevance of `text` for query `q` (0 = no match). */
function relevance(text: string, q: string): number {
  const t = (text || '').toLowerCase();
  if (!q || !t) return 0;
  if (t === q) return 100;
  if (t.startsWith(q)) return 75;
  if (t.split(/[^a-z0-9_]+/).some((w) => w.startsWith(q))) return 55;
  if (t.includes(q)) return 30;
  return 0;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') || '').trim().toLowerCase().replace(/^[@#]/, '');
  const type = ['all', 'videos', 'creators', 'hashtags'].includes(sp.get('type') || '')
    ? (sp.get('type') as 'all' | 'videos' | 'creators' | 'hashtags')
    : 'all';
  const pillarFilter = sp.get('pillar') || 'all';
  const cursor = Math.max(0, parseInt(sp.get('cursor') || '0', 10) || 0);
  const limit = Math.min(48, Math.max(1, parseInt(sp.get('limit') || '12', 10) || 12));

  const session = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  const viewerSession = resolveRequestViewerSession(req, session);
  const db = await readDbAsync();
  const viewerId = session?.sub || null;

  const blockedIds = viewerId
    ? db.blocks
        .filter((b) => b.blockerId === viewerId || b.blockedId === viewerId)
        .map((b) => (b.blockerId === viewerId ? b.blockedId : b.blockerId))
    : [];
  const followedSet = new Set(
    viewerId ? db.follows.filter((f) => f.followerId === viewerId).map((f) => f.followedId) : []
  );

  const publicVideos = db.videos.filter(
    (v) => v.status === 'published' && v.visibility === 'public' && !blockedIds.includes(v.creatorId)
  );
  const profileById = new Map(db.profiles.map((p) => [p.userId, p]));
  const videosByCreator = new Map<string, number>();
  for (const v of publicVideos) videosByCreator.set(v.creatorId, (videosByCreator.get(v.creatorId) || 0) + 1);

  const pillarTagSet =
    pillarFilter !== 'all'
      ? new Set<string>(AUDIENCE_PILLARS.find((p) => p.id === pillarFilter)?.tags || [])
      : null;

  // ---- Hashtags (trending = most used across real published videos) ----
  const tagCounts = new Map<string, { tag: string; count: number; pillar: string }>();
  for (const p of AUDIENCE_PILLARS) for (const t of p.tags) tagCounts.set(t, { tag: t, count: 0, pillar: p.id });
  for (const v of publicVideos) {
    for (const raw of v.hashtags || []) {
      const t = raw.toLowerCase();
      const ex = tagCounts.get(t);
      if (ex) ex.count += 1;
      else tagCounts.set(t, { tag: t, count: 1, pillar: 'communities' });
    }
  }
  const allTags = Array.from(tagCounts.values()).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  const trendingTags = allTags.filter((t) => t.count > 0).slice(0, 14);
  let hashtags = allTags;
  if (pillarFilter !== 'all') hashtags = hashtags.filter((h) => h.pillar === pillarFilter);
  if (q) {
    hashtags = hashtags
      .map((h) => ({ ...h, rel: relevance(h.tag, q) }))
      .filter((h) => h.rel > 0)
      .sort((a, b) => b.rel - a.rel || b.count - a.count);
  }

  // ---- Creators ----
  const activeUserIds = new Set(db.users.filter((u) => u.status === 'active' && u.role === 'user').map((u) => u.id));
  const userCreatedAt = new Map(db.users.map((u) => [u.id, u.createdAt]));
  const mapCreator = (p: (typeof db.profiles)[number], rel = 0) => ({
    userId: p.userId,
    username: p.username,
    displayName: p.displayName,
    bio: p.bio,
    avatarColor: p.avatarColor || '#7466F5',
    avatarUrl: p.avatarUrl || null,
    followersCount: p.followersCount,
    videosCount: videosByCreator.get(p.userId) || 0,
    isFollowed: followedSet.has(p.userId),
    isSelf: p.userId === viewerId,
    rel,
  });
  let creators = db.profiles
    .filter((p) => activeUserIds.has(p.userId) && !blockedIds.includes(p.userId))
    .map((p) => {
      const rel = q
        ? Math.max(relevance(p.username, q), relevance(p.displayName, q), relevance(p.bio, q) * 0.5)
        : 1;
      return mapCreator(p, rel);
    })
    .filter((c) => c.rel > 0)
    .sort((a, b) => b.rel - a.rel || b.followersCount - a.followersCount || b.videosCount - a.videosCount);

  // ---- Videos (search = relevance then recency; browse = real engagement then recency) ----
  const engagement = (v: (typeof publicVideos)[number]) =>
    (v.viewsCount || 0) + (v.likesCount || 0) * 3 + (v.commentsCount || 0) * 5 + (v.sharesCount || 0) * 5;
  let videoRows = publicVideos
    .filter((v) => !pillarTagSet || (v.hashtags || []).some((t) => pillarTagSet.has(t.toLowerCase())))
    .map((v) => {
      const creator = profileById.get(v.creatorId);
      let rel = 1;
      if (q) {
        rel = Math.max(
          (v.hashtags || []).some((t) => t.toLowerCase() === q) ? 90 : 0,
          (v.hashtags || []).some((t) => t.toLowerCase().startsWith(q)) ? 70 : 0,
          relevance(v.caption, q),
          relevance(creator?.username || '', q) * 0.8,
          relevance(creator?.displayName || '', q) * 0.6
        );
      }
      return { v, rel, creator };
    })
    .filter((x) => x.rel > 0)
    .sort(
      (a, b) =>
        b.rel - a.rel ||
        engagement(b.v) - engagement(a.v) ||
        new Date(b.v.publishedAt).getTime() - new Date(a.v.publishedAt).getTime()
    );

  const totals = { videos: videoRows.length, creators: creators.length, hashtags: hashtags.length };

  const toVideo = ({ v, creator }: { v: any; creator: any }) => ({
    ...v,
    creatorUsername: creator?.username || 'creator',
    creatorDisplayName: creator?.displayName || 'Creator',
    creatorAvatarUrl: creator?.avatarUrl || null,
  });

  // ---- Page the active list ----
  if (!q && videoRows.length > 1) {
    videoRows = permuteItemsForSession(
      videoRows,
      viewerSession.viewerKey,
      `vl-discover-${pillarFilter}-v1`
    );
  }
  let pagedVideos: any[] = [];
  let pagedCreators = creators;
  let nextCursor: number | null = null;
  if (type === 'videos' || type === 'all') {
    pagedVideos = videoRows.slice(cursor, cursor + limit).map(toVideo);
    if (cursor + limit < videoRows.length) nextCursor = cursor + limit;
  }
  if (type === 'creators') {
    pagedCreators = creators.slice(cursor, cursor + limit);
    if (cursor + limit < creators.length) nextCursor = cursor + limit;
  } else if (type === 'all') {
    pagedCreators = creators.slice(0, 6);
  } else if (type === 'videos' || type === 'hashtags') {
    pagedCreators = [];
  }
  const pagedTags = type === 'hashtags' ? hashtags.slice(0, 80) : hashtags.slice(0, 14);

  // ---- New Creator Spotlight: newest accounts that have actually published something (browse mode only) ----
  const spotlight = q
    ? []
    : db.profiles
        .filter(
          (p) =>
            activeUserIds.has(p.userId) &&
            !blockedIds.includes(p.userId) &&
            p.userId !== viewerId &&
            (videosByCreator.get(p.userId) || 0) > 0
        )
        .sort(
          (a, b) =>
            new Date(userCreatedAt.get(b.userId) || 0).getTime() -
            new Date(userCreatedAt.get(a.userId) || 0).getTime()
        )
        .slice(0, 8)
        .map((p) => mapCreator(p));

  // ---- "Try these instead" when a search finds nothing ----
  const nothingFound = Boolean(q) && totals.videos === 0 && totals.creators === 0 && totals.hashtags === 0;
  const suggestions = nothingFound
    ? {
        hashtags: trendingTags.slice(0, 8),
        creators: db.profiles
          .filter((p) => activeUserIds.has(p.userId) && (videosByCreator.get(p.userId) || 0) > 0)
          .sort((a, b) => b.followersCount - a.followersCount)
          .slice(0, 6)
          .map((p) => mapCreator(p)),
      }
    : null;

  return applyUniqueSessionHeadersAndCookie(
    NextResponse.json({
      sessionId: viewerSession.sessionId,
      q,
      type,
      pillars: AUDIENCE_PILLARS,
      trending: trendingTags,
      hashtags: pagedTags,
      creators: pagedCreators,
      videos: pagedVideos,
      spotlight,
      totals,
      nextCursor,
      suggestions,
    }),
    viewerSession
  );
}
