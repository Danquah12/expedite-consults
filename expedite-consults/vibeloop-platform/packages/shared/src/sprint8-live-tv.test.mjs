import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLiveTvSlotRects,
  LIVE_TV_LAYOUTS,
  normalizeLowerThird,
} from './phase4-live-tv.mjs';

test('Phase 4 Live TV: computeLiveTvSlotRects centers 16:9 speaker boxes without overlapping lower-thirds', () => {
  assert.equal(LIVE_TV_LAYOUTS.length, 6);

  const splitBoxes = computeLiveTvSlotRects('split_interview', 2, 1280, 720, true);
  assert.equal(splitBoxes.length, 2);
  // Both boxes equal size, non-overlapping, above lower-third zone (720 - 155 = 565)
  assert.equal(splitBoxes[0].width, splitBoxes[1].width);
  assert.equal(splitBoxes[0].height, splitBoxes[1].height);
  assert.ok(splitBoxes[0].x + splitBoxes[0].width < splitBoxes[1].x);
  assert.ok(splitBoxes[0].y + splitBoxes[0].height <= 566);

  const panel3 = computeLiveTvSlotRects('panel_grid', 3, 1280, 720, true);
  assert.equal(panel3.length, 3);

  const panel5 = computeLiveTvSlotRects('panel_grid', 5, 1280, 720, true);
  assert.equal(panel5.length, 5);

  const panel16 = computeLiveTvSlotRects('panel_grid', 16, 1280, 720, true);
  assert.equal(panel16.length, 16);
  assert.ok(panel16.every((b) => b.width > 120 && b.height > 68 && b.y + b.height <= 566));

  const desk = computeLiveTvSlotRects('screen_news_desk', 3, 1280, 720, true);
  assert.equal(desk.length, 3);
  assert.ok(desk[0].width > desk[1].width);

  const fullSlide = computeLiveTvSlotRects('slide_fullscreen', 3, 1280, 720, true);
  assert.equal(fullSlide.length, 3);
  assert.ok(fullSlide[0].width > desk[0].width);

  const cinemaSlide = computeLiveTvSlotRects('slide_cinema', 3, 1920, 1080, false);
  assert.equal(cinemaSlide.length, 1);
  // Verify dead-center horizontal symmetry on 1920x1080 stage
  assert.ok(Math.abs(cinemaSlide[0].x - (1920 - (cinemaSlide[0].x + cinemaSlide[0].width))) <= 2);
});

test('Phase 4 Live TV: normalizeLowerThird sanitizes headlines, badges, and ticker text', () => {
  const cfg = normalizeLowerThird({
    badge: '  press conference ',
    headline: 'Annual Economic Briefing & Media Q&A',
    subline: 'Hosted Live on VibeLoop TV',
    showLowerThird: true,
    showTicker: true,
    tickerText: 'Breaking updates from the press room',
  });
  assert.equal(cfg.badge, 'PRESS CONFERENCE');
  assert.equal(cfg.headline, 'Annual Economic Briefing & Media Q&A');
  assert.equal(cfg.showLowerThird, true);
  assert.equal(cfg.showTicker, true);
});
