import { RankingBreakdown } from './contracts';

export interface CreatorVideoAnalyticsItem {
  id: string;
  caption: string;
  hashtags: string[];
  duration: number;
  videoUrl: string | null;
  hue1: number;
  visibility: string;
  publishedAt: string;
  viewsCount: number;
  completionPct: number;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  sharesCount: number;
  rankingScore: number;
  rankingBreakdown: RankingBreakdown;
}

export interface CreatorAnalyticsReport {
  summary: {
    publishedCount: number;
    followersCount: number;
    totalViews: number;
    totalLikes: number;
    totalComments: number;
    totalBookmarks: number;
    totalShares: number;
    avgCompletionPct: number;
    engagementRatePct: number;
  };
  topVideo: CreatorVideoAnalyticsItem | null;
  videos: CreatorVideoAnalyticsItem[];
}

export function computeCreatorAnalytics(
  videos?: any[],
  followersCount?: number,
  viewerContext?: { preferredHashtags?: string[]; nowMs?: number }
): CreatorAnalyticsReport;
