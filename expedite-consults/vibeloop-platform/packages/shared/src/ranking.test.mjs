import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RANKING_WEIGHTS, scoreCandidateVideo, rankEligibleFeed } from './ranking.mjs';

const NOW = new Date('2026-11-13T16:00:00Z').getTime();

test('DEFAULT_RANKING_WEIGHTS sums to 100 points per SRS Section 6', () => {
  const sum = Object.values(DEFAULT_RANKING_WEIGHTS).reduce((a, b) => a + b, 0);
  assert.equal(sum, 100);
});

test('rankEligibleFeed excludes blocked users, non-public videos, and held moderation items', () => {
  const candidates = [
    {
      id: 'v-good-edu',
      creatorId: 'u-teacher',
      status: 'published',
      visibility: 'public',
      hashtags: ['design', 'microlearning'],
      viewsCount: 400,
      completionRate: 0.88,
      likesCount: 95,
      commentsCount: 14,
      bookmarksCount: 30,
      sharesCount: 10,
      publishedAt: '2026-11-13T12:00:00Z',
    },
    {
      id: 'v-blocked',
      creatorId: 'u-blocked',
      status: 'published',
      visibility: 'public',
      hashtags: ['design'],
      viewsCount: 900,
      completionRate: 0.95,
      likesCount: 400,
      commentsCount: 40,
      bookmarksCount: 80,
      sharesCount: 20,
      publishedAt: '2026-11-13T15:00:00Z',
    },
    {
      id: 'v-held-moderation',
      creatorId: 'u-other',
      status: 'held_for_review',
      visibility: 'public',
      hashtags: ['design'],
      viewsCount: 100,
      completionRate: 0.9,
      likesCount: 50,
      commentsCount: 5,
      bookmarksCount: 5,
      sharesCount: 2,
      publishedAt: '2026-11-13T15:00:00Z',
    },
  ];

  const ranked = rankEligibleFeed(candidates, {
    nowMs: NOW,
    preferredHashtags: ['design', 'microlearning'],
    blockedUserIds: ['u-blocked'],
  });

  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].id, 'v-good-edu');
  assert.ok(ranked[0].rankingScore > 75, `Expected high score, got ${ranked[0].rankingScore}`);
});

test('scoreCandidateVideo rewards higher completion & matching onboarding interests', () => {
  const ctx = { nowMs: NOW, preferredHashtags: ['coding', 'indiebuilders'] };

  const highMatch = scoreCandidateVideo(
    {
      id: 'v1',
      creatorId: 'c1',
      status: 'published',
      visibility: 'public',
      hashtags: ['coding', 'indiebuilders'],
      viewsCount: 250,
      completionRate: 0.9,
      likesCount: 50,
      commentsCount: 10,
      bookmarksCount: 15,
      sharesCount: 5,
      publishedAt: '2026-11-13T14:00:00Z',
    },
    ctx
  );

  const lowMatch = scoreCandidateVideo(
    {
      id: 'v2',
      creatorId: 'c2',
      status: 'published',
      visibility: 'public',
      hashtags: ['unrelated'],
      viewsCount: 250,
      completionRate: 0.25,
      likesCount: 5,
      commentsCount: 0,
      bookmarksCount: 0,
      sharesCount: 0,
      publishedAt: '2026-11-08T14:00:00Z',
    },
    ctx
  );

  assert.ok(highMatch.score > lowMatch.score);
});
