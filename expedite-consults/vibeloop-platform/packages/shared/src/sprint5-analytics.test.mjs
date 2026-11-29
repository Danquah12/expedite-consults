import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCreatorAnalytics } from './analytics.mjs';

test('DATA-01 & FEED-01: computeCreatorAnalytics aggregates views, completion, engagement, and 100-pt breakdown', () => {
  const nowIso = new Date().toISOString();
  const report = computeCreatorAnalytics(
    [
      {
        id: 'vid-a',
        caption: 'Lighting setup #filmmaking',
        hashtags: ['filmmaking'],
        status: 'published',
        visibility: 'public',
        duration: 20,
        viewsCount: 200,
        completionRate: 0.9,
        likesCount: 30,
        commentsCount: 5,
        bookmarksCount: 10,
        sharesCount: 5,
        publishedAt: nowIso,
      },
      {
        id: 'vid-removed',
        caption: 'Removed clip',
        hashtags: ['test'],
        status: 'removed',
        visibility: 'public',
        viewsCount: 999,
        completionRate: 1,
        publishedAt: nowIso,
      },
    ],
    1420,
    { preferredHashtags: ['filmmaking'] }
  );

  assert.equal(report.summary.publishedCount, 1);
  assert.equal(report.summary.totalViews, 200);
  assert.equal(report.summary.avgCompletionPct, 90);
  assert.equal(report.summary.engagementRatePct, 25);
  assert.equal(report.topVideo?.id, 'vid-a');
  assert.ok(report.topVideo.rankingScore > 70);
});

test('computeCreatorAnalytics handles new creators with zero published videos gracefully', () => {
  const report = computeCreatorAnalytics([], 5);
  assert.equal(report.summary.publishedCount, 0);
  assert.equal(report.summary.totalViews, 0);
  assert.equal(report.summary.engagementRatePct, 0);
  assert.equal(report.topVideo, null);
});
