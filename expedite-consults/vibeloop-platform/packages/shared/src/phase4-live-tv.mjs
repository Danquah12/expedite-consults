/**
 * Phase 4 (Sprint 8) — Live TV News Conference, Remote Guest Interview Studio & Lower-Third Graphics
 */

export const LIVE_TV_LAYOUTS = Object.freeze([
  {
    id: 'split_interview',
    label: '🎙 2-Box TV Interview',
    description: 'Anchor on left and Remote Guest on right in centered 16:9 uncropped TV boxes.',
  },
  {
    id: 'anchor_solo',
    label: '📺 Solo Anchor Desk',
    description: 'Centered widescreen News Anchor desk for opening statements & press briefings.',
  },
  {
    id: 'panel_grid',
    label: '🌐 Multi-Guest Panel (3–16 Live)',
    description: 'Multi-guest roundtable, press panel, or town hall supporting up to 16 live speakers on screen.',
  },
  {
    id: 'screen_news_desk',
    label: '📊 Slide + Speakers',
    description: 'Slide deck, document, or shared screen on left (66%) with Educator & Guests stacked on right.',
  },
  {
    id: 'slide_fullscreen',
    label: '🎓 Full Slide + Educator PiP',
    description: 'Large 82% widescreen classroom slide deck with compact Educator & Guest camera cards.',
  },
  {
    id: 'slide_cinema',
    label: '📖 Centered Full Slide / Document',
    description: '100% centered full-stage slide or document view for maximum text clarity on screens & projectors.',
  },
]);

export const LIVE_TV_BADGES = Object.freeze([
  'LIVE INTERVIEW',
  'PRESS CONFERENCE',
  'CLASSROOM & LECTURE',
  'TRAINING WORKSHOP',
  'BREAKING NEWS',
  'SPECIAL REPORT',
  'TOWN HALL Q&A',
]);

/**
 * Computes safe, centered television speaker box rectangles on a 1280x720 broadcast canvas.
 * Leaves top clearance for the LIVE bug/clock and bottom clearance for Lower-Thirds + News Ticker
 * so no speaker's face or chin is ever covered or cropped.
 */
export function computeLiveTvSlotRects(
  layout = 'split_interview',
  slotCount = 2,
  canvasWidth = 1280,
  canvasHeight = 720,
  reserveLowerThird = true
) {
  const cw = Math.max(640, Number(canvasWidth) || 1280);
  const ch = Math.max(360, Number(canvasHeight) || 720);
  const topPad = Math.round(ch * 0.095); // ~68px at 720p
  const bottomPad = reserveLowerThird ? Math.round(ch * 0.215) : Math.round(ch * 0.085); // ~155px vs ~61px
  const sidePad = Math.round(cw * 0.035); // ~45px
  const gap = Math.round(cw * 0.016); // ~20px

  const availW = cw - sidePad * 2;
  const availH = Math.max(180, ch - topPad - bottomPad);

  const fit16x9Centered = (zoneX, zoneY, zoneW, zoneH) => {
    let w = zoneW;
    let h = Math.round((w * 9) / 16);
    if (h > zoneH) {
      h = zoneH;
      w = Math.round((h * 16) / 9);
    }
    return {
      x: Math.round(zoneX + (zoneW - w) / 2),
      y: Math.round(zoneY + (zoneH - h) / 2),
      width: w,
      height: h,
    };
  };

  if (layout === 'anchor_solo') {
    return [fit16x9Centered(sidePad, topPad, availW, availH)];
  }

  if (layout === 'slide_cinema') {
    const cinemaTop = Math.round(ch * 0.062);
    const cinemaBottom = reserveLowerThird ? Math.round(ch * 0.19) : Math.round(ch * 0.032);
    const cinemaSide = Math.round(cw * 0.024);
    const zoneW = cw - cinemaSide * 2;
    const zoneH = Math.max(220, ch - cinemaTop - cinemaBottom);
    return [
      {
        x: Math.round((cw - zoneW) / 2),
        y: cinemaTop,
        width: zoneW,
        height: zoneH,
      },
    ];
  }

  if (layout === 'slide_fullscreen') {
    const slideTop = Math.round(ch * 0.068);
    const slideBottom = reserveLowerThird ? Math.round(ch * 0.195) : Math.round(ch * 0.038);
    const slideSide = Math.round(cw * 0.024);
    const fullW = cw - slideSide * 2;
    const fullH = Math.max(200, ch - slideTop - slideBottom);
    const leftW = Math.round(fullW * 0.8);
    const rightW = Math.max(150, fullW - leftW - gap);
    const total = Math.max(2, Math.min(9, Number(slotCount) || 2));
    const speakerCount = Math.max(1, total - 1);
    const innerGap = Math.max(8, Math.round(gap * 0.5));
    const cellH = Math.floor((fullH - innerGap * (speakerCount - 1)) / speakerCount);
    const out = [
      {
        x: slideSide,
        y: slideTop,
        width: leftW,
        height: fullH,
      },
    ];
    for (let i = 0; i < speakerCount; i++) {
      out.push(
        fit16x9Centered(
          slideSide + leftW + gap,
          slideTop + i * (cellH + innerGap),
          rightW,
          cellH
        )
      );
    }
    return out;
  }

  if (layout === 'screen_news_desk') {
    const leftW = Math.round(availW * 0.64);
    const rightW = availW - leftW - gap;
    const total = Math.max(2, Math.min(13, Number(slotCount) || 3));
    const speakerCount = Math.max(1, total - 1);
    const cols = speakerCount <= 3 ? 1 : 2;
    const rows = Math.ceil(speakerCount / cols);
    const innerGap = Math.max(8, Math.round(gap * 0.55));
    const cellW = Math.floor((rightW - innerGap * (cols - 1)) / cols);
    const cellH = Math.floor((availH - innerGap * (rows - 1)) / rows);
    const out = [{ x: sidePad, y: topPad, width: leftW, height: availH }];
    for (let i = 0; i < speakerCount; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      out.push(
        fit16x9Centered(
          sidePad + leftW + gap + c * (cellW + innerGap),
          topPad + r * (cellH + innerGap),
          cellW,
          cellH
        )
      );
    }
    return out;
  }

  if (layout === 'panel_grid') {
    const count = Math.max(2, Math.min(16, Number(slotCount) || 3));
    if (count === 2) {
      const boxW = Math.floor((availW - gap) / 2);
      return [
        fit16x9Centered(sidePad, topPad, boxW, availH),
        fit16x9Centered(sidePad + boxW + gap, topPad, boxW, availH),
      ];
    }
    if (count === 3) {
      const colW = Math.floor((availW - gap * 2) / 3);
      return [0, 1, 2].map((idx) =>
        fit16x9Centered(sidePad + idx * (colW + gap), topPad, colW, availH)
      );
    }

    // Dynamic N-Speaker TV Grid (4 to 16 simultaneous live participants!)
    // 4 -> 2x2 | 5..6 -> 3x2 | 7..9 -> 3x3 | 10..12 -> 4x3 | 13..16 -> 4x4
    const cols = count === 4 ? 2 : count <= 9 ? 3 : 4;
    const rows = Math.ceil(count / cols);
    const gridGap = count >= 7 ? Math.max(10, Math.round(gap * 0.6)) : gap;
    const cellW = Math.floor((availW - gridGap * (cols - 1)) / cols);
    const cellH = Math.floor((availH - gridGap * (rows - 1)) / rows);

    const rects = [];
    for (let idx = 0; idx < count; idx++) {
      const row = Math.floor(idx / cols);
      const colInRow = idx % cols;
      const itemsInThisRow = row === rows - 1 ? count - row * cols : cols;
      const rowTotalW = itemsInThisRow * cellW + (itemsInThisRow - 1) * gridGap;
      const rowStartX = sidePad + Math.round((availW - rowTotalW) / 2);
      const zoneX = rowStartX + colInRow * (cellW + gridGap);
      const zoneY = topPad + row * (cellH + gridGap);
      rects.push(fit16x9Centered(zoneX, zoneY, cellW, cellH));
    }
    return rects;
  }

  // Default: 'split_interview' (2-Box centered 16:9 side-by-side TV Interview)
  const boxW = Math.floor((availW - gap) / 2);
  return [
    fit16x9Centered(sidePad, topPad, boxW, availH),
    fit16x9Centered(sidePad + boxW + gap, topPad, boxW, availH),
  ];
}

/**
 * Sanitizes TV Lower-Third Chyron & Scrolling News Ticker state.
 */
export function normalizeLowerThird(raw = {}) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const badgeRaw = String(input.badge || 'LIVE INTERVIEW').trim().toUpperCase().slice(0, 28);
  const headline = String(input.headline || 'VibeLoop Live News Conference & Interview')
    .trim()
    .slice(0, 96);
  const subline = String(input.subline || 'Live Broadcast • Submit Press Questions in Real Time')
    .trim()
    .slice(0, 120);
  const tickerText = String(
    input.tickerText ||
      'LIVE ON VIBELOOP TV • Remote guests can join via studio invite link • Viewers & reporters can send live Q&A questions to the news desk'
  )
    .trim()
    .slice(0, 400);

  return {
    showLowerThird: input.showLowerThird !== false,
    badge: badgeRaw || 'LIVE INTERVIEW',
    headline: headline || 'VibeLoop Live Broadcast',
    subline,
    showTicker: input.showTicker !== false,
    tickerText,
  };
}
