'use client';

/**
 * Unified HTML5 <video> Freeze & Stall Auto-Recovery Engine
 *
 * Prevents browser H.264 decoder stalls and mid-stream buffer freezes on both
 * main stage videos and commercials across Chrome, Safari, iOS, Android & Edge:
 *  - Stage 1 (soft nudge after ~2.4s stall): micro-seeks +0.06s & resumes `.play()`.
 *  - Stage 2 (hard recover after ~5.2s stall): reloads stream cleanly & restores timestamp.
 *  - Stage 3 (unrecoverable after ~8.5s stall): invokes `onUnrecoverableStall()` so an ad
 *    or stuck clip never locks the player indefinitely.
 */
export interface VideoFreezeWatchdogOptions {
  /** Return false when video is intentionally paused, hidden, or inactive */
  shouldBePlaying: () => boolean;
  /** Optional callback when video stays frozen past max recovery attempts (e.g. finish stuck ad) */
  onUnrecoverableStall?: () => void;
  /** Keep element muted when recovering (e.g. muted side-rail cards) */
  forceMuted?: boolean;
  /** Polling interval in ms (default 1200ms) */
  checkIntervalMs?: number;
  /** Soft nudge threshold in ms (default 2400ms) */
  softNudgeMs?: number;
  /** Hard reload threshold in ms (default 5200ms) */
  hardReloadMs?: number;
  /** Give-up callback threshold in ms (default 8500ms) */
  giveUpMs?: number;
}

export function attachVideoFreezeWatchdog(
  getVideoEl: () => HTMLVideoElement | null,
  options: VideoFreezeWatchdogOptions
): () => void {
  const {
    shouldBePlaying,
    onUnrecoverableStall,
    forceMuted = false,
    checkIntervalMs = 1200,
    softNudgeMs = 2400,
    hardReloadMs = 5200,
    giveUpMs = 8500,
  } = options;

  let lastSrc = '';
  let lastTime = -1;
  let stagnantSinceMs = 0;
  let recoveryStage = 0;

  const timer = window.setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) {
      stagnantSinceMs = 0;
      return;
    }
    const el = getVideoEl();
    if (!el || !shouldBePlaying()) {
      stagnantSinceMs = 0;
      recoveryStage = 0;
      return;
    }
    const curSrc = el.currentSrc || el.getAttribute('src') || '';
    if (!curSrc) return;

    if (curSrc !== lastSrc) {
      lastSrc = curSrc;
      lastTime = el.currentTime || 0;
      stagnantSinceMs = 0;
      recoveryStage = 0;
      return;
    }

    if (el.ended) {
      stagnantSinceMs = 0;
      recoveryStage = 0;
      return;
    }

    const now = performance.now();
    const curTime = Number(el.currentTime || 0);
    const advanced = Math.abs(curTime - lastTime) >= 0.04;

    if (advanced && !el.paused) {
      lastTime = curTime;
      stagnantSinceMs = 0;
      recoveryStage = 0;
      return;
    }

    if (stagnantSinceMs === 0) {
      stagnantSinceMs = now;
      return;
    }

    const stuckForMs = now - stagnantSinceMs;

    if (stuckForMs >= giveUpMs && recoveryStage >= 2) {
      stagnantSinceMs = now;
      if (onUnrecoverableStall) {
        onUnrecoverableStall();
      } else {
        // Loop back cleanly to start if looping ambient clip
        try {
          if (forceMuted) el.muted = true;
          el.currentTime = 0;
          el.play().catch(() => {});
        } catch {}
        recoveryStage = 0;
      }
      return;
    }

    if (stuckForMs >= hardReloadMs && recoveryStage < 2) {
      recoveryStage = 2;
      const resumeAt = Number.isFinite(curTime) && curTime > 0.25 ? curTime : 0;
      try {
        if (forceMuted) el.muted = true;
        const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0;
        const safeResume = dur > 0 ? Math.min(Math.max(0, dur - 0.5), resumeAt) : resumeAt;
        el.load();
        if (safeResume > 0.2) {
          el.currentTime = safeResume;
        }
        el.play().catch(() => {
          el.muted = true;
          el.play().catch(() => {});
        });
      } catch {}
      return;
    }

    if (stuckForMs >= softNudgeMs && recoveryStage < 1) {
      recoveryStage = 1;
      try {
        if (forceMuted) el.muted = true;
        const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0;
        if (el.readyState >= 2 && dur > 0.5 && curTime < dur - 0.35) {
          el.currentTime = Math.min(dur - 0.2, curTime + 0.06);
        }
        el.play().catch(() => {
          el.muted = true;
          el.play().catch(() => {});
        });
      } catch {}
    }
  }, checkIntervalMs);

  return () => {
    window.clearInterval(timer);
  };
}
