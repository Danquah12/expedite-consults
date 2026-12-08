import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webAdminDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(webAdminDir, '../..');
const rootNodeModules = path.resolve(repoRoot, '..');
const require = createRequire(import.meta.url);
const esbuild = require(path.join(rootNodeModules, 'node_modules/esbuild'));

const tmpOut = path.join(os.tmpdir(), `smart-ad-engine-test-${Date.now()}.mjs`);
await esbuild.build({
  entryPoints: [path.join(webAdminDir, 'lib/smart-ad-engine.ts')],
  outfile: tmpOut,
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: ['node20'],
});

const engine = await import(pathToFileURL(tmpOut).href);
fs.unlinkSync(tmpOut);

const {
  applyPlanToSmartAdConfig,
  canTransitionAdState,
  computeSmartMidRollScheduleSec,
  DEFAULT_SMART_AD_CONFIG,
  evaluateMidRollCue,
  SUBSCRIPTION_AD_PLANS,
  summarizeSmartAdDiagnostics,
} = engine;

// 1. Subscription plan preservation (all 6 plans)
assert.equal(SUBSCRIPTION_AD_PLANS.length, 6, 'Should define all 6 subscription plans');

const planExpectations = {
  free: { intervalMinutes: 10, maxBreakSeconds: 60, maxAdsPerBreak: 3, adFree: false },
  basic: { intervalMinutes: 15, maxBreakSeconds: 60, maxAdsPerBreak: 3, adFree: false },
  recommended_default: { intervalMinutes: 10, maxBreakSeconds: 60, maxAdsPerBreak: 3, adFree: false },
  standard: { intervalMinutes: 20, maxBreakSeconds: 60, maxAdsPerBreak: 3, adFree: false },
  plus: { intervalMinutes: 25, maxBreakSeconds: 45, maxAdsPerBreak: 3, adFree: false },
  premium: { intervalMinutes: 0, maxBreakSeconds: 0, maxAdsPerBreak: 0, adFree: true },
};

for (const [planId, exp] of Object.entries(planExpectations)) {
  const cfg = applyPlanToSmartAdConfig(DEFAULT_SMART_AD_CONFIG, planId);
  if (exp.adFree) {
    assert.equal(cfg.subscriptionPlan, 'premium');
    assert.equal(cfg.preRollEnabled, false);
    assert.equal(cfg.pauseAdsEnabled, false);
    assert.equal(cfg.maxBreakSeconds, 0);
    assert.equal(cfg.maxAdsPerBreak, 0);
    assert.equal(cfg.preloadLeadSeconds, 0);
    assert.equal(cfg.maxSceneDelaySeconds, 0);
  } else {
    assert.equal(cfg.subscriptionPlan, planId);
    assert.equal(cfg.intervalMinutes, exp.intervalMinutes);
    assert.equal(cfg.maxBreakSeconds, exp.maxBreakSeconds);
    assert.equal(cfg.preloadLeadSeconds, 30);
    assert.ok(cfg.maxSceneDelaySeconds <= 5, 'Scene delay cap must be <= 5s');
  }
}

// 2. Mid-roll cue schedule generation
const stdCfg = applyPlanToSmartAdConfig(DEFAULT_SMART_AD_CONFIG, 'standard');
const cues120 = computeSmartMidRollScheduleSec(7200, stdCfg); // 120 min
assert.deepEqual(cues120, [1200, 2400, 3600, 4800, 6000], 'Standard 120-min movie cues at 20/40/60/80/100m, zero post-roll');
assert.ok(!cues120.includes(0), 'Never place mid-roll at 0:00');
assert.ok(cues120.every((c) => 7200 - c >= 25), 'Never place mid-roll in final 25s');

const premCfg = applyPlanToSmartAdConfig(DEFAULT_SMART_AD_CONFIG, 'premium');
assert.deepEqual(computeSmartMidRollScheduleSec(7200, premCfg), [], 'Premium must produce zero mid-roll cues');

// 3. Playback-position cue evaluation (T-30s preload, exact trigger, rewind dedup, balanced forward-seek)
const completed = new Set();

const beforePreload = evaluateMidRollCue({
  currentTimeSec: 1165,
  durationSec: 7200,
  scheduleSec: cues120,
  completedCues: completed,
  preloadLeadSec: 30,
  lastPlaybackSec: 1164,
  msSinceLastBreak: 1_200_000,
  seekCatchUpCooldownSec: 180,
});
assert.equal(beforePreload.action, 'none');

const atPreload = evaluateMidRollCue({
  currentTimeSec: 1170,
  durationSec: 7200,
  scheduleSec: cues120,
  completedCues: completed,
  preloadLeadSec: 30,
  lastPlaybackSec: 1169,
  msSinceLastBreak: 1_200_000,
  seekCatchUpCooldownSec: 180,
});
assert.equal(atPreload.action, 'preload');
assert.equal(atPreload.cueSec, 1200);
assert.equal(atPreload.isCatchUp, false);

const atCue = evaluateMidRollCue({
  currentTimeSec: 1200.2,
  durationSec: 7200,
  scheduleSec: cues120,
  completedCues: completed,
  preloadLeadSec: 30,
  lastPlaybackSec: 1199.5,
  msSinceLastBreak: 1_200_000,
  seekCatchUpCooldownSec: 180,
});
assert.equal(atCue.action, 'trigger');
assert.equal(atCue.cueSec, 1200);

// Rewind after completing 1200s cue must NOT duplicate the break
completed.add(1200);
const afterRewind = evaluateMidRollCue({
  currentTimeSec: 1198,
  durationSec: 7200,
  scheduleSec: cues120,
  completedCues: completed,
  preloadLeadSec: 30,
  lastPlaybackSec: 1205,
  msSinceLastBreak: 30_000,
  seekCatchUpCooldownSec: 180,
});
assert.equal(afterRewind.action, 'none', 'Rewinding past completed cue must not re-trigger');
assert.equal(afterRewind.cueSec, 2400);

// Balanced forward seek: jump from 21m (1260s) -> 65m (3900s) passing 2400 and 3600
// When >= cooldown elapsed since last break: skips 2400, catches up once on 3600 via immediate trigger
const seekCatchUp = evaluateMidRollCue({
  currentTimeSec: 3900,
  durationSec: 7200,
  scheduleSec: cues120,
  completedCues: new Set([1200]),
  preloadLeadSec: 30,
  lastPlaybackSec: 1260,
  msSinceLastBreak: 240_000,
  seekCatchUpCooldownSec: 180,
});
assert.equal(seekCatchUp.action, 'trigger');
assert.equal(seekCatchUp.cueSec, 3600);
assert.deepEqual(seekCatchUp.skippedCues, [2400]);
assert.equal(seekCatchUp.isCatchUp, true);

// 3b. 3-Product Pod Selection (preroll & midroll both advertise 3 distinct platform products)
const mockPool = [1, 2, 3, 4, 5].map((n) => ({
  id: `vid-omni-w3-0${n}`,
  videoUrl: `https://example.com/ad${n}.mp4`,
  duration: 12,
  linkedProduct: { id: `prod-${n}`, title: `VibeLoop Product ${n}`, priceUsd: 29.99 + n },
}));
const prePod = engine.selectDynamicAdPod({
  pool: mockPool,
  currentMovie: { id: 'vid-movie-01', caption: 'Sci-Fi Tech', hashtags: ['tech'] },
  kind: 'preroll',
  cfg: DEFAULT_SMART_AD_CONFIG,
});
const midPod = engine.selectDynamicAdPod({
  pool: mockPool,
  currentMovie: { id: 'vid-movie-01', caption: 'Sci-Fi Tech', hashtags: ['tech'] },
  kind: 'midroll',
  cfg: DEFAULT_SMART_AD_CONFIG,
});
assert.equal(prePod.length, 3, 'Pre-roll pod must advertise 3 distinct platform products');
assert.equal(midPod.length, 3, 'Mid-roll pod must advertise 3 distinct platform products');

// Balanced forward seek within 180s cooldown: skips BOTH passed cues without firing
const seekWithinCooldown = evaluateMidRollCue({
  currentTimeSec: 3900,
  durationSec: 7200,
  scheduleSec: cues120,
  completedCues: new Set([1200]),
  preloadLeadSec: 30,
  lastPlaybackSec: 1260,
  msSinceLastBreak: 45_000,
  seekCatchUpCooldownSec: 180,
});
assert.equal(seekWithinCooldown.action, 'none');
assert.equal(seekWithinCooldown.cueSec, 4800);
assert.deepEqual(seekWithinCooldown.skippedCues, [2400, 3600]);
assert.equal(seekWithinCooldown.isCatchUp, false);

// 4. Deterministic State Machine transitions
assert.equal(canTransitionAdState('IDLE', 'SCHEDULED'), true);
assert.equal(canTransitionAdState('SCHEDULED', 'FETCHING'), true);
assert.equal(canTransitionAdState('FETCHING', 'PRELOADING'), true);
assert.equal(canTransitionAdState('PRELOADING', 'READY'), true);
assert.equal(canTransitionAdState('READY', 'PLAYING'), true);
assert.equal(canTransitionAdState('PLAYING', 'COMPLETED'), true);
assert.equal(canTransitionAdState('COMPLETED', 'RESUME'), true);
assert.equal(canTransitionAdState('RESUME', 'IDLE'), true);
assert.equal(canTransitionAdState('PRELOADING', 'TIMEOUT'), true);
assert.equal(canTransitionAdState('TIMEOUT', 'FALLBACK'), true);
assert.equal(canTransitionAdState('FALLBACK', 'SKIPPED'), true);
assert.equal(canTransitionAdState('PLAYING', 'PRELOADING'), false, 'Cannot overlap preload while playing');
assert.equal(canTransitionAdState('IDLE', 'PLAYING'), false, 'Cannot jump directly from IDLE to PLAYING');
assert.equal(canTransitionAdState('READY', 'READY'), false, 'Self-transition rejected');

// 5. Diagnostics aggregation
const summary = summarizeSmartAdDiagnostics([
  {
    id: '1', videoId: 'v1', kind: 'midroll', playerMode: 'native',
    scheduledCueSec: 1200, actualPlaybackSec: 1200.2,
    requestTimestamp: '', preloadStartTimestamp: '', preloadReadyTimestamp: '', adStartTimestamp: '',
    readinessStatus: 'ready', startupLatencyMs: 95, sceneDelayMs: 200, bufferingMs: 0, resumeLatencyMs: 110,
    fallbackUsed: false, finalState: 'RESUME', spotCount: 2, totalAdSec: 35,
  },
  {
    id: '2', videoId: 'v1', kind: 'midroll', playerMode: 'native',
    scheduledCueSec: 2400, actualPlaybackSec: 2401.0,
    requestTimestamp: '', preloadStartTimestamp: '', preloadReadyTimestamp: '', adStartTimestamp: '',
    readinessStatus: 'fallback', startupLatencyMs: 205, sceneDelayMs: 1000, bufferingMs: 40, resumeLatencyMs: 190,
    fallbackUsed: true, finalState: 'FALLBACK', spotCount: 1, totalAdSec: 20,
  },
  {
    id: '3', videoId: 'v1', kind: 'midroll', playerMode: 'native',
    scheduledCueSec: 3600, actualPlaybackSec: 3600.0,
    requestTimestamp: '', preloadStartTimestamp: null, preloadReadyTimestamp: null, adStartTimestamp: null,
    readinessStatus: 'skipped', startupLatencyMs: null, sceneDelayMs: 0, bufferingMs: 0, resumeLatencyMs: null,
    fallbackUsed: true, finalState: 'SKIPPED', spotCount: 0, totalAdSec: 0,
  },
]);
assert.equal(summary.totalBreaks, 3);
assert.equal(summary.completedBreaks, 1);
assert.equal(summary.avgStartupLatencyMs, 150);
assert.equal(summary.avgResumeLatencyMs, 150);
assert.equal(summary.avgSceneDelayMs, 400);
assert.equal(summary.preloadHitRatePct, 33.3);
assert.equal(summary.fallbackRatePct, 66.7);
assert.equal(summary.skipRatePct, 33.3);

console.log('ALL SMART AD ENGINE TESTS PASSED (plans=6, state-machine, cue-eval, diagnostics)');
