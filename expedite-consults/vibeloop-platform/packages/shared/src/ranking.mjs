/**
 * SRS Section 6 — Lightweight 100-Point Feed-Ranking Engine
 * Default Weights:
 *  - Watch completion:    30 pts
 *  - Interest relevance:  25 pts
 *  - Engagement:          20 pts
 *  - Freshness:           15 pts
 *  - Discovery diversity: 10 pts
 */

export const DEFAULT_RANKING_WEIGHTS = Object.freeze({
  completion: 30,
  interest: 25,
  engagement: 20,
  freshness: 15,
  diversity: 10,
});

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/**
 * Computes a normalized [0..100] score (or scaled to custom weights) for a candidate video.
 */
export function scoreCandidateVideo(video, viewerContext, weights = DEFAULT_RANKING_WEIGHTS) {
  // 1. Watch Completion (smoothed with Bayesian prior of 0.45 under 20 views)
  const views = Math.max(0, video.viewsCount || 0);
  const smoothedCompletion = (views * (video.completionRate || 0) + 20 * 0.45) / (views + 20);
  const completionNorm = clamp01(smoothedCompletion / 0.85);

  // 2. Interest Relevance (overlap with onboarding + high-completion hashtags)
  const preferredTags = new Set(
    (viewerContext.preferredHashtags || []).map((t) => t.toLowerCase())
  );
  const videoTags = (video.hashtags || []).map((t) => t.toLowerCase());
  let matches = 0;
  for (const tag of videoTags) {
    if (preferredTags.has(tag)) matches += 1;
  }
  const interestNorm = videoTags.length > 0 ? clamp01(matches / Math.min(videoTags.length, 2)) : 0.25;

  // 3. Engagement (likes + 2*comments + 3*bookmarks + 2*shares relative to views)
  const weightedInteractions =
    (video.likesCount || 0) +
    2 * (video.commentsCount || 0) +
    3 * (video.bookmarksCount || 0) +
    2 * (video.sharesCount || 0);
  const engagementNorm = clamp01(weightedInteractions / (Math.max(views, 25) * 0.2));

  // 4. Freshness (36-hour exponential half-life)
  const ageMs = Math.max(0, (viewerContext.nowMs || Date.now()) - new Date(video.publishedAt).getTime());
  const ageHours = ageMs / (1000 * 60 * 60);
  const freshnessNorm = clamp01(Math.pow(2, -ageHours / 36));

  // 5. Discovery Diversity (boost unfamiliar creators not yet seen in session)
  const followedSet = new Set(viewerContext.followedCreatorIds || []);
  const seenCreators = new Set(viewerContext.sessionCreatorIds || []);
  let diversityNorm = 1.0;
  if (followedSet.has(video.creatorId)) diversityNorm = 0.35;
  if (seenCreators.has(video.creatorId)) diversityNorm = 0.15;

  const totalScore =
    weights.completion * completionNorm +
    weights.interest * interestNorm +
    weights.engagement * engagementNorm +
    weights.freshness * freshnessNorm +
    weights.diversity * diversityNorm;

  return {
    score: Number(totalScore.toFixed(2)),
    breakdown: {
      completion: Number((weights.completion * completionNorm).toFixed(2)),
      interest: Number((weights.interest * interestNorm).toFixed(2)),
      engagement: Number((weights.engagement * engagementNorm).toFixed(2)),
      freshness: Number((weights.freshness * freshnessNorm).toFixed(2)),
      diversity: Number((weights.diversity * diversityNorm).toFixed(2)),
    },
  };
}

/**
 * Filters out ineligible, blocked, or removed content (SAFE-02, SAFE-03) and returns ranked feed.
 */
export function rankEligibleFeed(candidates, viewerContext, weights = DEFAULT_RANKING_WEIGHTS) {
  const blockedSet = new Set(viewerContext.blockedUserIds || []);
  const seenVideos = new Set(viewerContext.recentlyWatchedVideoIds || []);

  return candidates
    .filter((v) => {
      if (v.status !== 'published' || v.visibility !== 'public') return false;
      if (blockedSet.has(v.creatorId)) return false;
      if (seenVideos.has(v.id)) return false;
      return true;
    })
    .map((v) => {
      const { score, breakdown } = scoreCandidateVideo(v, viewerContext, weights);
      return { ...v, rankingScore: score, rankingBreakdown: breakdown };
    })
    .sort((a, b) => b.rankingScore - a.rankingScore);
}
