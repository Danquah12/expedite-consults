'use client';

export interface VibeLoopBrandedShareMeta {
  title: string;
  subtitle?: string;
  badgeText?: string;
  creatorUsername: string;
  creatorDisplayName?: string;
  description?: string;
  publicLink: string;
  durationSec?: number;
  ogCardUrl?: string;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length >= maxLines) {
          lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, -1)}…`;
          return lines;
        }
      }
      current = word;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function formatSecLabel(sec?: number): string {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (!s) return 'HD Stream';
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function cleanPublicConnectLink(rawLink: string): string {
  try {
    const u = new URL(rawLink);
    u.searchParams.delete('card');
    u.searchParams.delete('tpl');
    u.searchParams.delete('watch');
    return u.toString();
  } catch {
    return String(rawLink || 'https://noctis.social').replace(/[?&](card|tpl|watch)=[^&]+/g, '');
  }
}

export function buildShareableWatchUrl(rawLink: string): string {
  const clean = cleanPublicConnectLink(rawLink);
  try {
    const u = new URL(clean);
    u.searchParams.set('watch', '1');
    return u.toString();
  } catch {
    return `${clean}${clean.includes('?') ? '&' : '?'}watch=1`;
  }
}

export function drawOfficialVibeLoopCornerWatermark(
  ctx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  creatorUsername: string,
  extraInsetPx = 0
) {
  const ui = Math.max(0.68, Math.min(1.35, Math.min(cw, ch) / 720));
  const cleanHandle = `@${String(creatorUsername || 'vibeloop').replace(/^@/, '').slice(0, 20)}`;
  const brandTitle = 'VibeLoop · ConnectLn';

  ctx.save();
  ctx.font = `900 ${Math.round(15 * ui)}px Inter, system-ui, sans-serif`;
  const brandW = ctx.measureText(brandTitle).width;
  ctx.font = `800 ${Math.round(11.5 * ui)}px Inter, system-ui, sans-serif`;
  const handleW = ctx.measureText(cleanHandle).width;

  const iconS = Math.round(32 * ui);
  const iconGap = Math.round(5 * ui);
  const padX = Math.round(11 * ui);
  const gap = Math.round(8 * ui);
  const bw = Math.round(padX + iconS * 2 + iconGap + gap + Math.max(brandW, handleW) + padX + 4 * ui);
  const bh = Math.round(52 * ui);
  const margin = Math.round(20 * ui) + extraInsetPx;
  const bx = cw - bw - margin;
  const by = margin;

  ctx.fillStyle = 'rgba(10, 14, 26, 0.84)';
  ctx.strokeStyle = 'rgba(116, 102, 245, 0.86)';
  ctx.lineWidth = Math.max(1.5, 1.8 * ui);
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, Math.round(14 * ui));
  ctx.fill();
  ctx.stroke();

  // [V] VibeLoop emblem
  const ix = bx + padX;
  const iy = by + Math.round((bh - iconS) / 2);
  const lg = ctx.createLinearGradient(ix, iy, ix + iconS, iy + iconS);
  lg.addColorStop(0, '#7466F5');
  lg.addColorStop(1, '#21C9B7');
  ctx.fillStyle = lg;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = Math.max(1, 1.3 * ui);
  ctx.beginPath();
  ctx.roundRect(ix, iy, iconS, iconS, Math.round(9 * ui));
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(19 * ui)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('V', ix + iconS / 2, iy + iconS / 2 + Math.round(1 * ui));

  // [C] ConnectLn emblem
  const cx = ix + iconS + iconGap;
  const cg = ctx.createLinearGradient(cx, iy, cx + iconS, iy + iconS);
  cg.addColorStop(0, '#0A66C2');
  cg.addColorStop(1, '#DFB063');
  ctx.fillStyle = cg;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = Math.max(1, 1.3 * ui);
  ctx.beginPath();
  ctx.roundRect(cx, iy, iconS, iconS, Math.round(9 * ui));
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(18 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillText('C', cx + iconS / 2, iy + iconS / 2 + Math.round(1 * ui));

  const tx = cx + iconS + gap;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(15 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillText(brandTitle, tx, by + Math.round(bh * 0.46));

  ctx.fillStyle = '#5EEAD4';
  ctx.font = `800 ${Math.round(11.5 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillText(cleanHandle, tx, by + Math.round(bh * 0.80));
  ctx.restore();
}

/**
 * Draws the 1080x1080 BIG SQUARE VibeLoop Executive Share Card:
 * - Zone 1: Giant [V⚡] VIBELOOP Brand Header
 * - Zone 2: Circular Blue-Ringed Speaker Portrait + Full Broadcast Headline Card
 * - Zone 3: Dual Midnight Navy Panels (Electric-Blue Signal Chart + Gold/Blue Info Bars)
 * - Zone 4: Full-Width "LINK TO CONNECT" Banner with the complete connect URL written ON the card!
 */
export function drawVibeLoopShareCardToCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  meta: VibeLoopBrandedShareMeta
) {
  const uiX = w / 1200;
  const uiY = uiX;
  const ui = Math.min(uiX, uiY);

  const cleanHandle = meta.creatorUsername.replace(/^@/, '') || 'vibeloop';
  const displayName = meta.creatorDisplayName || cleanHandle;
  const initials = displayName.slice(0, 2).toUpperCase();
  const durStr = formatSecLabel(meta.durationSec);
  const cleanTitle =
    String(meta.title || 'VibeLoop Official Broadcast')
      .replace(/#[a-z0-9_]+/gi, '')
      .replace(/^📺\s*/u, '')
      .trim() || meta.title;
  const connectUrl = cleanPublicConnectLink(meta.publicLink);

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = Math.max(2, 4 * ui);
  ctx.strokeRect(2 * ui, 2 * ui, w - 4 * ui, h - 4 * ui);
  // Center the 1200x630 layout vertically inside the square canvas (no stretching)
  ctx.translate(0, Math.max(0, (h - 630 * uiY) / 2));
  const padX = 28 * uiX;
  const innerW = w - padX * 2;

  // ZONE 1: Official [V⚡] VIBELOOP Brand Header
  const embS = 64 * ui;
  const embX = 330 * uiX;
  const embY = 18 * uiY;

  ctx.fillStyle = '#0B1320';
  ctx.beginPath();
  ctx.roundRect(embX, embY, embS, embS, 16 * ui);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(40 * ui)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('V', embX + embS * 0.46, embY + embS * 0.54);

  ctx.fillStyle = '#0A66FF';
  ctx.beginPath();
  ctx.moveTo(embX + embS * 0.56, embY + embS * 0.52);
  ctx.lineTo(embX + embS * 0.9, embY + embS * 0.22);
  ctx.lineTo(embX + embS * 0.74, embY + embS * 0.62);
  ctx.lineTo(embX + embS * 0.9, embY + embS * 0.62);
  ctx.lineTo(embX + embS * 0.48, embY + embS * 1.04);
  ctx.lineTo(embX + embS * 0.62, embY + embS * 0.68);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const wmX = embX + embS + 16 * uiX;
  ctx.font = `900 ${Math.round(46 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#0B1320';
  ctx.fillText('VIBE', wmX, embY + 46 * uiY);
  const vibeW = ctx.measureText('VIBE').width;
  ctx.fillStyle = '#0A66FF';
  ctx.fillText('L', wmX + vibeW, embY + 46 * uiY);
  const lW = ctx.measureText('L').width;
  ctx.fillStyle = '#0B1320';
  ctx.fillText('OOP', wmX + vibeW + lW, embY + 46 * uiY);

  ctx.font = `800 ${Math.round(11.5 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#475569';
  ctx.fillText('VIBELOOP · CONNECTLN 360 UNIVERSE OFFICIAL BROADCAST', wmX, embY + 63 * uiY);

  // Official [C] ConnectLn Badge in Top-Right Header Corner of Share Card
  const clX = w - padX - 185 * uiX;
  const clY = embY + 10 * uiY;
  ctx.fillStyle = '#0B1320';
  ctx.strokeStyle = '#0A66C2';
  ctx.lineWidth = 2 * ui;
  ctx.beginPath();
  ctx.roundRect(clX, clY, 185 * uiX, 46 * uiY, 12 * ui);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0A66C2';
  ctx.beginPath();
  ctx.roundRect(clX + 8 * uiX, clY + 7 * uiY, 32 * ui, 32 * ui, 8 * ui);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(19 * ui)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', clX + 8 * uiX + 16 * ui, clY + 7 * uiY + 17 * ui);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(16 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillText('ConnectLn', clX + 47 * uiX, clY + 25 * uiY);
  ctx.fillStyle = '#DFB063';
  ctx.font = `800 ${Math.round(9.5 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillText('VERIFIED NETWORK', clX + 47 * uiX, clY + 38 * uiY);

  // ZONE 2: Circular Portrait + Full Headline Card
  const z2Y = 96 * uiY;
  const circleCx = padX + 88 * uiX;
  const circleCy = z2Y + 66 * uiY;
  const circleR = 60 * ui;

  ctx.save();
  ctx.beginPath();
  ctx.arc(circleCx, circleCy, circleR, 0, Math.PI * 2);
  ctx.clip();
  const pg = ctx.createLinearGradient(circleCx - circleR, circleCy - circleR, circleCx + circleR, circleCy + circleR);
  pg.addColorStop(0, '#0B1320');
  pg.addColorStop(1, '#1E293B');
  ctx.fillStyle = pg;
  ctx.fillRect(circleCx - circleR, circleCy - circleR, circleR * 2, circleR * 2);
  ctx.fillStyle = '#38BDF8';
  ctx.font = `900 ${Math.round(40 * ui)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials, circleCx, circleCy - 2 * uiY);
  ctx.restore();

  ctx.strokeStyle = '#0A66FF';
  ctx.lineWidth = 5 * ui;
  ctx.beginPath();
  ctx.arc(circleCx, circleCy, circleR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0B1320';
  ctx.font = `900 ${Math.round(13.5 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillText(`@${cleanHandle.slice(0, 20)}`, circleCx, z2Y + 146 * uiY);

  const hcX = padX + 196 * uiX;
  const hcW = innerW - 196 * uiX;
  const hcH = 146 * uiY;
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#BFDBFE';
  ctx.lineWidth = 2 * ui;
  ctx.beginPath();
  ctx.roundRect(hcX, z2Y, hcW, hcH, 16 * ui);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  const badgeStr = (meta.badgeText || `▶ HD BROADCAST · ${durStr}`).toUpperCase();
  ctx.font = `900 ${Math.round(12 * ui)}px Inter, system-ui, sans-serif`;
  const bW = ctx.measureText(badgeStr).width + 24 * uiX;
  ctx.fillStyle = '#0A66FF';
  ctx.beginPath();
  ctx.roundRect(hcX + 20 * uiX, z2Y + 14 * uiY, bW, 24 * uiY, 7 * ui);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(badgeStr, hcX + 32 * uiX, z2Y + 30 * uiY);

  const tFont = cleanTitle.length > 52 ? 24 : 29;
  ctx.font = `900 ${Math.round(tFont * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#0B1320';
  const tLines = wrapCanvasText(ctx, cleanTitle, hcW - 40 * uiX, 2);
  let ty = z2Y + 68 * uiY;
  for (const ln of tLines) {
    ctx.fillText(ln, hcX + 20 * uiX, ty);
    ty += (tFont + 5) * uiY;
  }

  ctx.font = `800 ${Math.round(14.5 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#334155';
  const subLn =
    wrapCanvasText(ctx, `${meta.subtitle || 'VibeLoop Studio'} · @${cleanHandle}`, hcW - 40 * uiX, 1)[0] || '';
  ctx.fillText(subLn, hcX + 20 * uiX, z2Y + hcH - 16 * uiY);

  // ZONE 3: Dual Midnight Navy Executive Panels
  const z3Y = 256 * uiY;
  const z3H = 232 * uiY;
  const gap = 18 * uiX;
  const colW = (innerW - gap) / 2;

  ctx.fillStyle = '#08101E';
  ctx.fillRect(padX, z3Y, colW, z3H);
  ctx.fillStyle = '#0A66FF';
  ctx.fillRect(padX, z3Y, colW, 6 * uiY);

  ctx.font = `900 ${Math.round(10.5 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#60A5FA';
  ctx.fillText('VIBELOOP HD BROADCAST STREAM', padX + 20 * uiX, z3Y + 24 * uiY);

  ctx.font = `900 ${Math.round(16 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${displayName.slice(0, 22)} (@${cleanHandle.slice(0, 16)})`, padX + 20 * uiX, z3Y + 46 * uiY);

  const pts = [
    [0.06, 0.88],
    [0.22, 0.66],
    [0.36, 0.76],
    [0.53, 0.44],
    [0.69, 0.24],
    [0.83, 0.36],
    [0.95, 0.12],
  ];
  const chTop = z3Y + 62 * uiY;
  const chH = 114 * uiY;
  ctx.strokeStyle = '#0A66FF';
  ctx.lineWidth = 5 * ui;
  ctx.beginPath();
  pts.forEach(([px, py], idx) => {
    const x = padX + px * colW;
    const y = chTop + py * chH;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  pts.forEach(([px, py], idx) => {
    const x = padX + px * colW;
    const y = chTop + py * chH;
    ctx.fillStyle = idx === pts.length - 1 ? '#0A66FF' : '#08101E';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3 * ui;
    ctx.beginPath();
    ctx.arc(x, y, 5.5 * ui, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.fillStyle = '#0A66FF';
  ctx.beginPath();
  ctx.roundRect(padX + 20 * uiX, z3Y + z3H - 40 * uiY, colW - 40 * uiX, 28 * uiY, 8 * ui);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(12 * ui)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('▶ OFFICIAL VIBELOOP BROADCAST', padX + colW / 2, z3Y + z3H - 21 * uiY);
  ctx.textAlign = 'left';

  const c2X = padX + colW + gap;
  ctx.fillStyle = '#08101E';
  ctx.fillRect(c2X, z3Y, colW, z3H);
  ctx.fillStyle = '#DFB063';
  ctx.fillRect(c2X, z3Y, colW, 6 * uiY);

  const rows = [
    { label: 'HOST', value: `@${cleanHandle}`, pct: 0.86 },
    { label: 'PROGRAM', value: (meta.subtitle || 'VibeLoop Studio').slice(0, 34), pct: 0.72 },
    { label: 'BROADCAST', value: cleanTitle.slice(0, 34), pct: 0.9 },
    { label: 'DURATION & CHAT', value: `${durStr} · Live Comments Open`, pct: 0.68 },
  ];
  rows.forEach((r, idx) => {
    const isBlue = idx % 2 === 0;
    const ry = z3Y + 14 * uiY + idx * 52 * uiY;
    const barW = colW - 40 * uiX;
    const bx = c2X + 20 * uiX;

    ctx.font = `900 ${Math.round(9.5 * ui)}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = isBlue ? '#60A5FA' : '#FCD34D';
    ctx.fillText(r.label, bx, ry + 9 * uiY);

    ctx.fillStyle = '#1C2638';
    ctx.beginPath();
    ctx.roundRect(bx, ry + 13 * uiY, barW, 30 * uiY, 6 * ui);
    ctx.fill();

    ctx.fillStyle = isBlue ? '#0A66FF' : '#DFB063';
    ctx.beginPath();
    ctx.roundRect(bx, ry + 13 * uiY, barW * r.pct, 30 * uiY, 6 * ui);
    ctx.fill();

    ctx.font = `900 ${Math.round(13 * ui)}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = isBlue ? '#FFFFFF' : '#08101E';
    ctx.fillText(r.value, bx + 12 * uiX, ry + 33 * uiY);
  });

  // ZONE 4: Full-Width Clickable Connect Banner
  const z4Y = 502 * uiY;
  const z4H = 104 * uiY;
  ctx.fillStyle = '#08101E';
  ctx.strokeStyle = '#0A66FF';
  ctx.lineWidth = 3 * ui;
  ctx.beginPath();
  ctx.roundRect(padX, z4Y, innerW, z4H, 14 * ui);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 ${Math.round(12 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#DFB063';
  ctx.fillText('🔗 LINK TO CONNECT & WATCH ON VIBELOOP:', padX + 20 * uiX, z4Y + 24 * uiY);

  ctx.textAlign = 'right';
  ctx.font = `800 ${Math.round(11 * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#93C5FD';
  ctx.fillText('OPEN IN ANY PHONE OR COMPUTER BROWSER', padX + innerW - 20 * uiX, z4Y + 24 * uiY);
  ctx.textAlign = 'left';

  const urlBoxY = z4Y + 36 * uiY;
  const urlBoxH = 54 * uiY;
  ctx.fillStyle = '#0E1C36';
  ctx.strokeStyle = '#3B82F6';
  ctx.lineWidth = 2 * ui;
  ctx.beginPath();
  ctx.roundRect(padX + 18 * uiX, urlBoxY, innerW - 36 * uiX, urlBoxH, 10 * ui);
  ctx.fill();
  ctx.stroke();

  const urlFont = connectUrl.length > 48 ? 20 : 25;
  ctx.font = `900 ${Math.round(urlFont * ui)}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(connectUrl.slice(0, 62), padX + 34 * uiX, urlBoxY + 35 * uiY);

  const pillW = 132 * uiX;
  const pillH = 34 * uiY;
  const pillX = padX + innerW - 34 * uiX - pillW;
  const pillY = urlBoxY + (urlBoxH - pillH) / 2;
  ctx.fillStyle = '#DFB063';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 999);
  ctx.fill();
  ctx.fillStyle = '#08101E';
  ctx.font = `900 ${Math.round(13 * ui)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('CONNECT →', pillX + pillW / 2, pillY + 22 * uiY);
  ctx.textAlign = 'left';

  ctx.restore();
}

export async function renderVibeLoopShareCardPng(
  meta: VibeLoopBrandedShareMeta,
  fileNameBase = 'VibeLoop-Square-Card'
): Promise<{ file: File; dataUrl: string; blob: Blob } | null> {
  if (typeof document === 'undefined') return null;
  const cleanName = `${fileNameBase.replace(/\.(png|mp4)$/i, '')}.png`;

  if (meta.ogCardUrl) {
    try {
      const bustUrl = `${meta.ogCardUrl}${meta.ogCardUrl.includes('?') ? '&' : '?'}card=sq7`;
      const res = await fetch(bustUrl);
      if (res.ok && (res.headers.get('content-type') || '').includes('image/')) {
        const blob = await res.blob();
        if (blob.size > 1500) {
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || ''));
            reader.readAsDataURL(blob);
          });
          const file = new File([blob], cleanName, { type: 'image/png', lastModified: Date.now() });
          return { file, dataUrl, blob };
        }
      }
    } catch {}
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    drawVibeLoopShareCardToCanvas(ctx, 1080, 1080, meta);
    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!blob) return null;
    const file = new File([blob], cleanName, { type: 'image/png', lastModified: Date.now() });
    return { file, dataUrl, blob };
  } catch {
    return null;
  }
}

/**
 * Generates a 1-page Interactive Clickable 1080x1080 Square PDF Card where 100% of the card surface
 * ([0 0 1080 1080]) is a live clickable hyperlink to `connectUrl`!
 */
export async function buildClickableCardPdfFile(
  cardDataUrl: string,
  connectUrl: string,
  fileNameBase = 'VibeLoop-Clickable-Card'
): Promise<File | null> {
  if (typeof document === 'undefined' || !cardDataUrl) return null;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = cardDataUrl;
    });
    const pw = 1080;
    const ph = 1080;
    const c = document.createElement('canvas');
    c.width = pw;
    c.height = ph;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pw, ph);
    ctx.drawImage(img, 0, 0, pw, ph);

    const jpegDataUrl = c.toDataURL('image/jpeg', 0.9);
    const b64 = jpegDataUrl.split(',')[1] || '';
    const binStr = atob(b64);
    const jpgBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) jpgBytes[i] = binStr.charCodeAt(i);

    const enc = new TextEncoder();
    const safeUri = connectUrl.replace(/[()\\]/g, (m) => `\\${m}`);
    const contentStream = `q\n${pw} 0 0 ${ph} 0 0 cm\n/Im0 Do\nQ\n`;

    const parts: Uint8Array[] = [];
    const offsets: number[] = [0];
    let pos = 0;
    const pushStr = (s: string) => {
      const b = enc.encode(s);
      parts.push(b);
      pos += b.byteLength;
    };
    const pushBytes = (b: Uint8Array) => {
      parts.push(b);
      pos += b.byteLength;
    };

    pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');
    offsets[1] = pos;
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    offsets[2] = pos;
    pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    offsets[3] = pos;
    pushStr(
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R /Annots [6 0 R] >>\nendobj\n`
    );
    offsets[4] = pos;
    pushStr(
      `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pw} /Height ${ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpgBytes.byteLength} >>\nstream\n`
    );
    pushBytes(jpgBytes);
    pushStr('\nendstream\nendobj\n');
    offsets[5] = pos;
    pushStr(
      `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
    );
    offsets[6] = pos;
    pushStr(
      `6 0 obj\n<< /Type /Annot /Subtype /Link /Rect [0 0 ${pw} ${ph}] /Border [0 0 0] /A << /Type /Action /S /URI /URI (${safeUri}) >> >>\nendobj\n`
    );

    const xrefStart = pos;
    pushStr('xref\n0 7\n0000000000 65535 f \n');
    for (let i = 1; i <= 6; i++) {
      pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

    const pdfName = `${fileNameBase.replace(/\.(pdf|png|mp4)$/i, '')}.pdf`;
    return new File(parts as BlobPart[], pdfName, {
      type: 'application/pdf',
      lastModified: Date.now(),
    });
  } catch {
    return null;
  }
}

export async function copyVisualCardImageToClipboard(
  pngBlobOrFile: Blob | File | null,
  fallbackUrl: string
): Promise<'IMAGE_COPIED' | 'LINK_COPIED'> {
  if (
    pngBlobOrFile &&
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof (window as any).ClipboardItem !== 'undefined'
  ) {
    try {
      const pngBlob =
        pngBlobOrFile.type === 'image/png'
          ? pngBlobOrFile
          : new Blob([pngBlobOrFile], { type: 'image/png' });
      const item = new (window as any).ClipboardItem({ 'image/png': pngBlob });
      await navigator.clipboard.write([item]);
      return 'IMAGE_COPIED';
    } catch {}
  }
  if (typeof navigator !== 'undefined') {
    await navigator.clipboard?.writeText(fallbackUrl).catch(() => {});
  }
  return 'LINK_COPIED';
}

export async function bakeVibeLoopBrandedMp4(opts: {
  mediaUrl: string;
  meta: VibeLoopBrandedShareMeta;
  dlFileName: string;
  onProgress?: (pct: number) => void;
}): Promise<File | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
    return null;
  }

  const mimeCandidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm',
  ];
  const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
  if (!chosenMime) return null;

  let localBlobUrl: string | null = null;
  let audioCtx: AudioContext | null = null;
  const vid = document.createElement('video');
  vid.crossOrigin = 'anonymous';
  vid.playsInline = true;
  vid.preload = 'auto';

  try {
    opts.onProgress?.(8);
    const res = await fetch(opts.mediaUrl);
    if (!res.ok) return null;
    const srcBlob = await res.blob();
    localBlobUrl = URL.createObjectURL(srcBlob);
    vid.src = localBlobUrl;

    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Video load timeout')), 12000);
      vid.onloadedmetadata = () => {
        clearTimeout(t);
        resolve();
      };
      vid.onerror = () => {
        clearTimeout(t);
        reject(new Error('Video decode error'));
      };
    });

    const isPortrait = (vid.videoHeight || 720) > (vid.videoWidth || 1280);
    const cw = isPortrait ? 720 : 1280;
    const ch = isPortrait ? 1280 : 720;

    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const stream = canvas.captureStream(30);
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (AC) {
      audioCtx = new AC();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume().catch(() => {});
      }
      const dest = audioCtx.createMediaStreamDestination();
      const mediaNode = audioCtx.createMediaElementSource(vid);
      mediaNode.connect(dest);
      for (const track of dest.stream.getAudioTracks()) {
        stream.addTrack(track);
      }
    }

    const durSec = Math.min(240, Math.max(2, Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 30));
    const targetBits = Math.min(2_200_000, Math.max(550_000, Math.floor((34 * 8 * 1024 * 1024) / durSec)));

    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream, {
      mimeType: chosenMime,
      videoBitsPerSecond: targetBits,
      audioBitsPerSecond: 128_000,
    });
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const OUTRO_MS = 2000;
    vid.currentTime = 0;
    await vid.play();

    await new Promise<void>((resolve) => {
      let outroStart = 0;
      let timer: ReturnType<typeof setInterval> | null = null;
      const startedAt = performance.now();

      rec.onstop = () => {
        if (timer) clearInterval(timer);
        resolve();
      };
      vid.onended = () => {
        if (!outroStart) outroStart = performance.now();
      };
      rec.start(250);

      timer = setInterval(() => {
        const now = performance.now();
        const elapsedSec = (now - startedAt) / 1000;
        if (!outroStart && (vid.ended || elapsedSec >= durSec + 1.5)) {
          outroStart = now;
          vid.pause();
        }

        if (outroStart) {
          const outroElapsed = now - outroStart;
          opts.onProgress?.(Math.min(99, 92 + Math.round((outroElapsed / OUTRO_MS) * 7)));
          drawVibeLoopShareCardToCanvas(ctx, cw, ch, opts.meta);
          if (outroElapsed >= OUTRO_MS) {
            if (timer) clearInterval(timer);
            if (rec.state === 'recording') rec.stop();
          }
          return;
        }

        opts.onProgress?.(Math.min(91, 10 + Math.round((Math.min(vid.currentTime || elapsedSec, durSec) / durSec) * 81)));

        ctx.fillStyle = '#070B19';
        ctx.fillRect(0, 0, cw, ch);
        if (vid.videoWidth > 0 && vid.videoHeight > 0) {
          const scale = Math.min(cw / vid.videoWidth, ch / vid.videoHeight);
          const dw = vid.videoWidth * scale;
          const dh = vid.videoHeight * scale;
          ctx.drawImage(vid, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
        }

        drawOfficialVibeLoopCornerWatermark(ctx, cw, ch, opts.meta.creatorUsername);
      }, 33);
    });

    const isMp4 = chosenMime.toLowerCase().includes('mp4');
    const outType = isMp4 ? 'video/mp4' : 'video/webm';
    const outExt = isMp4 ? 'mp4' : 'webm';
    const outBlob = new Blob(chunks, { type: outType });
    if (outBlob.size === 0) return null;
    const finalName = `${opts.dlFileName.replace(/\.(mp4|webm)$/i, '')}.${outExt}`;
    opts.onProgress?.(100);
    return new File([outBlob], finalName, { type: outType, lastModified: Date.now() });
  } catch {
    return null;
  } finally {
    try {
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
    } catch {}
    if (localBlobUrl) URL.revokeObjectURL(localBlobUrl);
    if (audioCtx) {
      audioCtx.close().catch(() => {});
    }
  }
}
