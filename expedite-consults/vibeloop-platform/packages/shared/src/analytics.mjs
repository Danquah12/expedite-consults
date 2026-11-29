/**
 * Sprint 5 — Creator Studio Analytics & Telemetry Calculations (FEED-01, DATA-01, OBS-01)
 */

import { DEFAULT_RANKING_WEIGHTS, scoreCandidateVideo } from './ranking.mjs';

export function computeCreatorAnalytics(videos = [], followersCount = 0, viewerContext = {}) {
  const published = videos.filter((v) => v.status === 'published');
  const totalViews = published.reduce((sum, v) => sum + (v.viewsCount || 0), 0);
  const totalLikes = published.reduce((sum, v) => sum + (v.likesCount || 0), 0);
  const totalComments = published.reduce((sum, v) => sum + (v.commentsCount || 0), 0);
  const totalBookmarks = published.reduce((sum, v) => sum + (v.bookmarksCount || 0), 0);
  const totalShares = published.reduce((sum, v) => sum + (v.sharesCount || 0), 0);

  const avgCompletionPct =
    published.length > 0
      ? Number(
          (
            (published.reduce((sum, v) => sum + (v.completionRate || 0), 0) / published.length) *
            100
          ).toFixed(1)
        )
      : 0;

  const totalInteractions = totalLikes + totalComments + totalBookmarks + totalShares;
  const engagementRatePct =
    totalViews > 0 ? Number(((totalInteractions / totalViews) * 100).toFixed(1)) : 0;

  const scoredVideos = published
    .map((v) => {
      const { score, breakdown } = scoreCandidateVideo(
        v,
        {
          preferredHashtags: viewerContext.preferredHashtags || v.hashtags || [],
          followedCreatorIds: [],
          sessionCreatorIds: [],
          nowMs: viewerContext.nowMs || Date.now(),
        },
        DEFAULT_RANKING_WEIGHTS
      );
      return {
        id: v.id,
        caption: v.caption,
        hashtags: v.hashtags || [],
        duration: v.duration || 15,
        videoUrl: v.videoUrl || null,
        hue1: v.hue1 || 150,
        visibility: v.visibility,
        publishedAt: v.publishedAt,
        viewsCount: v.viewsCount || 0,
        completionPct: Number(((v.completionRate || 0) * 100).toFixed(1)),
        likesCount: v.likesCount || 0,
        commentsCount: v.commentsCount || 0,
        bookmarksCount: v.bookmarksCount || 0,
        sharesCount: v.sharesCount || 0,
        rankingScore: score,
        rankingBreakdown: breakdown,
      };
    })
    .sort((a, b) => b.viewsCount - a.viewsCount || b.rankingScore - a.rankingScore);

  return {
    summary: {
      publishedCount: published.length,
      followersCount,
      totalViews,
      totalLikes,
      totalComments,
      totalBookmarks,
      totalShares,
      avgCompletionPct,
      engagementRatePct,
    },
    topVideo: scoredVideos[0] || null,
    videos: scoredVideos,
  };
}
