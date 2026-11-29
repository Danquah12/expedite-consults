import { NextResponse } from 'next/server';
import { DEFAULT_RANKING_WEIGHTS, rankEligibleFeed } from '@vibeloop/shared';
import { readDbAsync } from '@/lib/server-db';
import { mongoHealthCheck } from '@/lib/mongodb-live';

export const dynamic = 'force-dynamic';

const bootTimestamp = Date.now();

/**
 * Sprint 5 Platform Health, Readiness & Ranking Telemetry Endpoint (OBS-01)
 */
export async function GET() {
  const [db, mongoStatus] = await Promise.all([readDbAsync(), mongoHealthCheck()]);
  const activeUsers = db.users.filter((u) => u.status === 'active').length;
  const publishedVideos = db.videos.filter((v) => v.status === 'published');
  const uploadedMediaCount = publishedVideos.filter((v) => Boolean(v.videoUrl)).length;
  const openReports = db.reports.filter((r) => r.status === 'open').length;

  const leaderboard = rankEligibleFeed(
    publishedVideos,
    {
      preferredHashtags: ['design', 'microlearning', 'filmmaking', 'creators', 'culinary'],
      followedCreatorIds: [],
      blockedUserIds: [],
    },
    DEFAULT_RANKING_WEIGHTS
  )
    .slice(0, 6)
    .map((v: any) => {
      const creator = db.profiles.find((p) => p.userId === v.creatorId);
      return {
        id: v.id,
        caption: v.caption,
        creatorUsername: creator?.username || 'creator',
        viewsCount: v.viewsCount,
        completionPct: Number(((v.completionRate || 0) * 100).toFixed(1)),
        likesCount: v.likesCount,
        rankingScore: v.rankingScore,
        rankingBreakdown: v.rankingBreakdown,
      };
    });

  return NextResponse.json({
    status: 'healthy',
    version: '1.3.0',
    uptimeSeconds: Math.floor((Date.now() - bootTimestamp) / 1000),
    services: {
      database: process.env.DATABASE_URL || process.env.POSTGRES_URL ? 'connected (Neon Postgres)' : 'connected (local/blob)',
      liveMeetingsAndEducationDb: mongoStatus.connected
        ? `connected (MongoDB Atlas: ${mongoStatus.database})`
        : mongoStatus.configured
        ? `degraded (${mongoStatus.error || 'MongoDB unreachable'})`
        : 'fallback (Neon Postgres)',
      mongodbCollections: mongoStatus.collections || null,
      mediaRangeStreaming: 'operational',
      rankingEngine: 'operational (100-pt weighted)',
      moderationQueue: openReports === 0 ? 'clear' : `${openReports} pending`,
    },
    metrics: {
      activeUsers,
      publishedVideos: publishedVideos.length,
      uploadedMediaCount,
      totalComments: db.comments.filter((c) => c.status !== 'removed').length,
      openReports,
      auditLogEntries: db.auditLogs.length,
    },
    leaderboard,
  });
}
