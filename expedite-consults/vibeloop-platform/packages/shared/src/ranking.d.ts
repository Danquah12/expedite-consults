export interface RankingWeights {
  completion: number;
  interest: number;
  engagement: number;
  freshness: number;
  diversity: number;
}

export interface ViewerRankingContext {
  nowMs?: number;
  preferredHashtags?: string[];
  followedCreatorIds?: string[];
  blockedUserIds?: string[];
  recentlyWatchedVideoIds?: string[];
  sessionCreatorIds?: string[];
}

export interface RankableVideo {
  id: string;
  creatorId: string;
  status: string;
  visibility: string;
  hashtags: string[];
  viewsCount: number;
  completionRate: number;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  sharesCount: number;
  publishedAt: string | Date;
}

export const DEFAULT_RANKING_WEIGHTS: Readonly<RankingWeights>;

export function scoreCandidateVideo(
  video: RankableVideo,
  viewerContext: ViewerRankingContext,
  weights?: RankingWeights
): { score: number; breakdown: RankingWeights };

export function rankEligibleFeed<T extends RankableVideo>(
  candidates: T[],
  viewerContext: ViewerRankingContext,
  weights?: RankingWeights
): Array<T & { rankingScore: number; rankingBreakdown: RankingWeights }>;
