/**
 * Phase 3 (Sprint 7) — Side-by-Side Duet / Reaction Studio & Interactive Takeaway Cards
 */

export const DUET_LAYOUTS = Object.freeze([
  {
    id: 'split_50_50',
    label: '◫ Split-Screen (50/50)',
    description: 'Your camera on the left, original creator clip side-by-side on the right.',
  },
  {
    id: 'pip_corner',
    label: '❐ Reaction PiP',
    description: 'Full original clip with your live reaction camera floating in the corner.',
  },
]);

/**
 * Computes exact pixel rectangles for compositing camera + source clip onto a canvas.
 */
export function computeDuetFrameRects(
  layout = 'split_50_50',
  canvasWidth = 1280,
  canvasHeight = 720
) {
  const cw = Math.max(320, Number(canvasWidth) || 1280);
  const ch = Math.max(240, Number(canvasHeight) || 720);

  if (layout === 'pip_corner') {
    const pipW = Math.round(cw * 0.28);
    const pipH = Math.round(ch * 0.36);
    const margin = Math.round(cw * 0.025);
    return {
      layout: 'pip_corner',
      sourceRect: { x: 0, y: 0, width: cw, height: ch },
      cameraRect: {
        x: margin,
        y: ch - pipH - margin,
        width: pipW,
        height: pipH,
        borderRadius: 18,
      },
    };
  }

  const halfW = Math.floor(cw / 2);
  return {
    layout: 'split_50_50',
    cameraRect: { x: 0, y: 0, width: halfW - 2, height: ch, borderRadius: 0 },
    sourceRect: { x: halfW + 2, y: 0, width: cw - halfW - 2, height: ch },
  };
}

/**
 * Validates and sanitizes an Interactive Takeaway Card attached to a video.
 * Returns null if no meaningful bullets/title are provided, and blocks unsafe URL schemes.
 */
export function normalizeTakeawayCard(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const rawBullets = Array.isArray(raw.bullets)
    ? raw.bullets
    : typeof raw.bulletsText === 'string'
    ? raw.bulletsText.split(/\r?\n/)
    : [];

  const bullets = rawBullets
    .map((b) =>
      String(b || '')
        .replace(/^[\s•\-*✓☑]+/, '')
        .trim()
        .slice(0, 140)
    )
    .filter(Boolean)
    .slice(0, 6);

  const title = String(raw.title || '')
    .trim()
    .slice(0, 80);

  const ctaLabel = String(raw.ctaLabel || '')
    .trim()
    .slice(0, 40);
  const candidateUrl = String(raw.ctaUrl || '').trim();
  const safeUrl =
    candidateUrl && (/^https?:\/\//i.test(candidateUrl) || candidateUrl.startsWith('/'))
      ? candidateUrl.slice(0, 300)
      : '';

  if (bullets.length === 0 && !safeUrl) {
    return null;
  }

  return {
    title: title || 'Key Takeaways & Steps',
    bullets,
    ctaLabel: safeUrl ? ctaLabel || 'Open Resource →' : '',
    ctaUrl: safeUrl,
  };
}
