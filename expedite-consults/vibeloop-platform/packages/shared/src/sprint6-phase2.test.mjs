import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSocialShareTargets,
  computeCreatorEarnings,
  findActiveCaptionCue,
  generateTimedCaptions,
  getSoundTrackById,
} from './phase2-creator.mjs';

test('Phase 2 CC: generateTimedCaptions strips hashtags and builds contiguous timed cues', () => {
  const cues = generateTimedCaptions(
    'Welcome back today we are lighting a studio portrait with one key light #filmmaking #creators',
    12
  );
  assert.equal(cues.length, 3);
  assert.equal(cues[0].startSec, 0);
  assert.equal(cues[2].endSec, 12);
  assert.ok(!cues.some((c) => c.text.includes('#filmmaking')));

  const midCue = findActiveCaptionCue(cues, 5.2);
  assert.equal(midCue?.text, cues[1].text);
});

test('Phase 2 Audio: getSoundTrackById resolves curated track and falls back to original audio', () => {
  const lofi = getSoundTrackById('trk-lofi');
  assert.equal(lofi.title, 'Midnight Study Lo-Fi');
  const fallback = getSoundTrackById('unknown-id');
  assert.equal(fallback.id, 'original');
});

test('Phase 2 Monetization: computeCreatorEarnings calculates 90% creator net share and top supporters', () => {
  const earnings = computeCreatorEarnings([
    { senderId: 'u1', senderUsername: 'maya_motion', coins: 500 },
    { senderId: 'u2', senderUsername: 'studio_nora', coins: 100 },
    { senderId: 'u1', senderUsername: 'maya_motion', coins: 500 },
  ]);

  assert.equal(earnings.grossCoins, 1100);
  assert.equal(earnings.grossUsd, 11.0);
  assert.equal(earnings.netUsd, 9.9);
  assert.equal(earnings.creatorSharePct, 90);
  assert.equal(earnings.topSupporters[0].senderUsername, 'maya_motion');
  assert.equal(earnings.topSupporters[0].totalCoins, 1000);
});

test('Social Share Sheet: buildSocialShareTargets builds Messenger, WhatsApp, Facebook, LinkedIn & Instagram targets', () => {
  const targets = buildSocialShareTargets({
    clipUrl: 'http://localhost:3000/?v=vid-101',
    videoId: 'vid-101',
    creatorUsername: 'alex_builds',
    caption: 'Shot on VibeLoop #creators',
  });

  assert.deepEqual(
    targets.map((t) => t.id),
    ['messenger', 'whatsapp', 'facebook', 'linkedin', 'instagram']
  );
  assert.ok(targets[1].url.startsWith('https://wa.me/?text='));
  assert.ok(targets[2].url.startsWith('https://www.facebook.com/sharer/sharer.php'));
  assert.ok(targets[3].url.startsWith('https://www.linkedin.com/feed/?shareActive=true'));
  assert.ok(targets[4].url.startsWith('https://www.instagram.com/direct/inbox/'));
});
