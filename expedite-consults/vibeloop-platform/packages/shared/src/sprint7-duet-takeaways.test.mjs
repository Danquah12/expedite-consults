import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDuetFrameRects,
  DUET_LAYOUTS,
  normalizeTakeawayCard,
} from './phase3-duet-takeaways.mjs';

test('Phase 3 Duet Studio: computeDuetFrameRects computes side-by-side 50/50 and PiP corner layouts', () => {
  assert.equal(DUET_LAYOUTS.length, 2);

  const split = computeDuetFrameRects('split_50_50', 1280, 720);
  assert.equal(split.layout, 'split_50_50');
  assert.equal(split.cameraRect.x, 0);
  assert.equal(split.cameraRect.width, 638);
  assert.equal(split.sourceRect.x, 642);
  assert.equal(split.sourceRect.width, 638);

  const pip = computeDuetFrameRects('pip_corner', 1280, 720);
  assert.equal(pip.layout, 'pip_corner');
  assert.equal(pip.sourceRect.width, 1280);
  assert.ok(pip.cameraRect.width > 0 && pip.cameraRect.width < 500);
  assert.equal(pip.cameraRect.borderRadius, 18);
});

test('Phase 3 Takeaways: normalizeTakeawayCard parses multi-line bullets and strips unsafe URL schemes', () => {
  const card = normalizeTakeawayCard({
    title: '3 Lighting Checklist Steps',
    bulletsText: '- Place key light at 45 degrees\n• Bounce off white wall\n  Add subtle rim light',
    ctaLabel: 'Lighting Diagram',
    ctaUrl: 'https://vibeloop.app/guides/lighting',
  });

  assert.ok(card);
  assert.equal(card.title, '3 Lighting Checklist Steps');
  assert.deepEqual(card.bullets, [
    'Place key light at 45 degrees',
    'Bounce off white wall',
    'Add subtle rim light',
  ]);
  assert.equal(card.ctaUrl, 'https://vibeloop.app/guides/lighting');

  const blockedScript = normalizeTakeawayCard({
    title: 'Bad Link',
    bullets: ['Step one'],
    ctaUrl: 'javascript:alert(1)',
  });
  assert.equal(blockedScript?.ctaUrl, '');
  assert.equal(blockedScript?.ctaLabel, '');

  assert.equal(normalizeTakeawayCard({ title: 'Empty', bulletsText: '   ' }), null);
});
