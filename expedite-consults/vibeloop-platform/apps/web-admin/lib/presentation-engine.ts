import { upload } from '@vercel/blob/client';
import type {
  AnnotationStroke,
  SlideItem,
  SlideThemeId,
  SlideViewFitMode,
  StoredSlideDeck,
} from './server-db';

export interface SlideRenderViewOptions {
  viewFitMode?: SlideViewFitMode;
  zoom?: number;
  panX?: number;
  panY?: number;
}

export interface ComputedSlideDocRect {
  x: number;
  y: number;
  width: number;
  height: number;
  isPortraitDoc: boolean;
  effectiveFit: 'fit_width' | 'contain';
  canScrollY: boolean;
  canScrollX: boolean;
}

export interface UploadedPresentationAsset {
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface LaserPointerState {
  x: number; // 0..1 normalized within 16:9 slide area
  y: number; // 0..1 normalized within 16:9 slide area
  active: boolean;
  presenterName?: string;
  updatedAt: number;
}

let cachedPresBlobEnabled: boolean | null = null;

async function isPresentationBlobEnabled(): Promise<boolean> {
  if (cachedPresBlobEnabled !== null) return cachedPresBlobEnabled;
  try {
    const res = await fetch('/api/v1/presentations/blob-token', { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      cachedPresBlobEnabled = Boolean(d?.blobEnabled);
      return cachedPresBlobEnabled;
    }
  } catch {}
  cachedPresBlobEnabled = false;
  return false;
}

/**
 * Uploads any presentation file (.pdf, .pptx, .docx, .xlsx, .csv, .png, .jpg, .zip)
 * to Vercel Blob CDN (or local media fallback).
 */
export async function uploadPresentationAsset(
  file: File | Blob,
  roomId: string,
  filenameOverride?: string
): Promise<UploadedPresentationAsset> {
  const fileName =
    filenameOverride || (file as File).name || `presentation-${Date.now()}.bin`;
  const cleanRoom = (roomId || 'hub').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48);

  // Fast single-roundtrip server multipart path for files <= 3.8 MB (e.g. rendered slide JPEGs & handouts)
  if (file.size <= 3.8 * 1024 * 1024) {
    try {
      const fd = new FormData();
      fd.append('roomId', cleanRoom);
      fd.append(
        'file',
        file instanceof File ? file : new File([file], fileName, { type: file.type || 'image/jpeg' })
      );
      const res = await fetch('/api/v1/presentations/blob-token', {
        method: 'POST',
        body: fd,
      });
      if (res.ok) {
        return (await res.json()) as UploadedPresentationAsset;
      }
    } catch {}
  }

  // Direct browser-to-Vercel-Blob multipart streaming for large PDF / PPTX / Video / ZIP decks (up to 250 MB)
  const blobReady = await isPresentationBlobEnabled();
  if (blobReady) {
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 90);
    const blob = await upload(`presentations/${cleanRoom}/${safeName}`, file, {
      access: 'public',
      handleUploadUrl: '/api/v1/presentations/blob-token',
      clientPayload: JSON.stringify({ roomId: cleanRoom }),
      multipart: file.size > 4 * 1024 * 1024,
    });
    return {
      url: blob.url,
      fileName,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
    };
  }

  // Local dev fallback for large files
  const fd = new FormData();
  fd.append('roomId', cleanRoom);
  fd.append(
    'file',
    file instanceof File ? file : new File([file], fileName, { type: file.type || 'application/octet-stream' })
  );
  const res = await fetch('/api/v1/presentations/blob-token', {
    method: 'POST',
    body: fd,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to upload presentation file.');
  }
  return (await res.json()) as UploadedPresentationAsset;
}

async function canvasToUploadedSlideUrl(
  canvas: HTMLCanvasElement,
  roomId: string,
  slideName: string
): Promise<string> {
  // Prefer lossless PNG for razor-sharp small text & tables (zero JPEG blur/chroma ringing);
  // fall back to high-quality 0.95 WebP only if a photographic slide exceeds 3.5 MB.
  const pngName = slideName.replace(/\.(jpe?g|webp|png)$/i, '') + '.png';
  let blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  let uploadName = pngName;
  if (!blob || blob.size > 3.5 * 1024 * 1024) {
    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', 0.95)
    );
    if (webpBlob) {
      blob = webpBlob;
      uploadName = slideName.replace(/\.(jpe?g|webp|png)$/i, '') + '.webp';
    }
  }
  if (!blob) return canvas.toDataURL('image/png');
  try {
    const up = await uploadPresentationAsset(blob, roomId, uploadName);
    return up.url;
  } catch {
    return canvas.toDataURL('image/webp', 0.92);
  }
}

/**
 * Gently trims excessive outer blank paper margins on PDF pages (leaving a clean 28px white border)
 * so text & tables fill maximal centered screen width without cutting off any characters.
 */
function cropPageWhitespaceMargins(srcCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  if (w < 120 || h < 120) return srcCanvas;
  const ctx = srcCanvas.getContext('2d');
  if (!ctx) return srcCanvas;

  try {
    const imgData = ctx.getImageData(0, 0, w, h).data;
    const isContentPixel = (x: number, y: number) => {
      const idx = (y * w + x) * 4;
      const r = imgData[idx];
      const g = imgData[idx + 1];
      const b = imgData[idx + 2];
      return r < 246 || g < 246 || b < 246;
    };

    const maxCropX = Math.floor(w * 0.16);
    const maxCropY = Math.floor(h * 0.14);
    const step = 2;

    let left = 0;
    outerL: for (let x = 0; x < maxCropX; x += step) {
      for (let y = 0; y < h; y += step) {
        if (isContentPixel(x, y)) {
          left = x;
          break outerL;
        }
      }
      left = x;
    }

    let right = w - 1;
    outerR: for (let x = w - 1; x >= w - 1 - maxCropX; x -= step) {
      for (let y = 0; y < h; y += step) {
        if (isContentPixel(x, y)) {
          right = x;
          break outerR;
        }
      }
      right = x;
    }

    let top = 0;
    outerT: for (let y = 0; y < maxCropY; y += step) {
      for (let x = 0; x < w; x += step) {
        if (isContentPixel(x, y)) {
          top = y;
          break outerT;
        }
      }
      top = y;
    }

    let bottom = h - 1;
    outerB: for (let y = h - 1; y >= h - 1 - maxCropY; y -= step) {
      for (let x = 0; x < w; x += step) {
        if (isContentPixel(x, y)) {
          bottom = y;
          break outerB;
        }
      }
      bottom = y;
    }

    const pad = Math.round(Math.max(w, h) * 0.016); // ~36px clean white paper margin
    const cx = Math.max(0, left - pad);
    const cy = Math.max(0, top - pad);
    const cw = Math.min(w - cx, right - cx + 1 + pad);
    const ch = Math.min(h - cy, bottom - cy + 1 + pad);

    if (cw > w * 0.65 && ch > h * 0.65 && (cw < w - 16 || ch < h - 16)) {
      const out = document.createElement('canvas');
      out.width = cw;
      out.height = ch;
      const octx = out.getContext('2d')!;
      octx.fillStyle = '#FFFFFF';
      octx.fillRect(0, 0, cw, ch);
      octx.drawImage(srcCanvas, cx, cy, cw, ch, 0, 0, cw, ch);
      return out;
    }
  } catch {}
  return srcCanvas;
}

const pdfDocPromiseCache = new Map<string, Promise<any>>();
const highDpiPdfPageCache = new Map<string, HTMLCanvasElement>();
const highDpiPdfPageInFlight = new Set<string>();
const legacySidebarStrippedCache = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

/**
 * Live Vector High-DPI Re-Renderer:
 * Whenever an active PDF deck has `sourceFileUrl` (including previously uploaded decks!),
 * renders the requested page directly from vector PDF instructions at 2400px Retina resolution
 * so even 8pt report tables are 100% crisp on screens & projectors.
 */
export function getCachedHighDpiPdfPage(deckId: string, slideIndex: number): HTMLCanvasElement | null {
  return highDpiPdfPageCache.get(`${deckId}:${slideIndex}`) || null;
}

export function ensureHighDpiPdfSlideCanvas(
  deck: StoredSlideDeck | null | undefined,
  slideIndex: number,
  onReady?: () => void
): HTMLCanvasElement | null {
  if (typeof window === 'undefined' || !deck || deck.sourceKind !== 'pdf' || !deck.sourceFileUrl) {
    return null;
  }
  const key = `${deck.id}:${slideIndex}`;
  const hit = highDpiPdfPageCache.get(key);
  if (hit) return hit;
  if (highDpiPdfPageInFlight.has(key)) return null;

  highDpiPdfPageInFlight.add(key);
  const pdfUrl = deck.sourceFileUrl;

  (async () => {
    try {
      let docPromise = pdfDocPromiseCache.get(pdfUrl);
      if (!docPromise) {
        docPromise = (async () => {
          const pdfjs: any = await import('pdfjs-dist');
          if (pdfjs.GlobalWorkerOptions && !pdfjs.GlobalWorkerOptions.workerSrc) {
            pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
          }
          const resp = await fetch(pdfUrl);
          if (!resp.ok) throw new Error('PDF fetch failed');
          const bytes = new Uint8Array(await resp.arrayBuffer());
          return await pdfjs.getDocument({ data: bytes }).promise;
        })();
        pdfDocPromiseCache.set(pdfUrl, docPromise);
      }

      const pdfDoc = await docPromise;
      const pageNum = Math.max(1, Math.min(Number(pdfDoc.numPages) || 1, slideIndex + 1));
      const page = await pdfDoc.getPage(pageNum);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = Math.min(3.4, Math.max(2.0, 2400 / Math.max(baseVp.width, baseVp.height)));
      const vp = page.getViewport({ scale });

      const rawCanvas = document.createElement('canvas');
      rawCanvas.width = Math.max(1, Math.round(vp.width));
      rawCanvas.height = Math.max(1, Math.round(vp.height));
      const rctx = rawCanvas.getContext('2d')!;
      rctx.fillStyle = '#FFFFFF';
      rctx.fillRect(0, 0, rawCanvas.width, rawCanvas.height);
      await page.render({ canvasContext: rctx, viewport: vp }).promise;

      const trimmed = cropPageWhitespaceMargins(rawCanvas);
      if (highDpiPdfPageCache.size >= 18) {
        const oldestKey = highDpiPdfPageCache.keys().next().value;
        if (oldestKey) highDpiPdfPageCache.delete(oldestKey);
      }
      highDpiPdfPageCache.set(key, trimmed);
      onReady?.();
    } catch {
      // Fallback cleanly to stored slide imageUrl if offline or blocked
    } finally {
      highDpiPdfPageInFlight.delete(key);
    }
  })();

  return null;
}

/**
 * Renders every page of a .pdf file at Ultra-Sharp 2400px Retina resolution (lossless PNG)
 * at true cropped page proportions (zero baked dark sidebars!) + extracts Speaker Notes.
 */
export async function parsePdfFileToSlides(
  file: File,
  roomId: string,
  onStatus?: (msg: string) => void
): Promise<{
  title: string;
  slides: SlideItem[];
  sourceAsset: UploadedPresentationAsset | null;
}> {
  onStatus?.('Loading High-DPI PDF slide engine...');
  const pdfjs: any = await import('pdfjs-dist');
  if (pdfjs.GlobalWorkerOptions && !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  }

  const sourceUploadPromise = uploadPresentationAsset(file, roomId, file.name).catch(() => null);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data: bytes });
  const pdfDoc = await loadingTask.promise;
  const pageCount = Math.min(80, Number(pdfDoc.numPages) || 1);

  const rawSlides: Array<{
    idx: number;
    blobUrlPromise: () => Promise<string>;
    title: string;
    notes: string;
  }> = [];

  for (let p = 1; p <= pageCount; p++) {
    onStatus?.(`Rendering crisp Ultra-HD PDF page ${p} of ${pageCount}...`);
    const page = await pdfDoc.getPage(p);
    const baseVp = page.getViewport({ scale: 1 });
    // Render at ~2400px long edge (~240 DPI Retina clarity) so even 8pt report tables are razor-sharp!
    const scale = Math.min(3.4, Math.max(2.0, 2400 / Math.max(baseVp.width, baseVp.height)));
    const vp = page.getViewport({ scale });

    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = Math.max(1, Math.round(vp.width));
    pageCanvas.height = Math.max(1, Math.round(vp.height));
    const pctx = pageCanvas.getContext('2d')!;
    pctx.fillStyle = '#FFFFFF';
    pctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
    await page.render({ canvasContext: pctx, viewport: vp }).promise;

    const crispPageCanvas = cropPageWhitespaceMargins(pageCanvas);

    let extractedText = '';
    try {
      const tc = await page.getTextContent();
      extractedText = (tc?.items || [])
        .map((it: any) => String(it?.str || ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
    } catch {}

    const firstLine = extractedText.slice(0, 84) || `Page ${p}`;
    const pageIndex = p - 1;
    rawSlides.push({
      idx: pageIndex,
      title: firstLine,
      notes: extractedText.slice(0, 900),
      blobUrlPromise: () =>
        canvasToUploadedSlideUrl(crispPageCanvas, roomId, `pdf-slide-${p}.png`),
    });
  }

  // Upload slide JPEGs in parallel batches of 4
  const slides: SlideItem[] = new Array(rawSlides.length);
  for (let i = 0; i < rawSlides.length; i += 4) {
    const batch = rawSlides.slice(i, i + 4);
    onStatus?.(
      `Uploading HD slides ${i + 1}–${Math.min(rawSlides.length, i + 4)} of ${rawSlides.length}...`
    );
    await Promise.all(
      batch.map(async (item) => {
        const imageUrl = await item.blobUrlPromise();
        slides[item.idx] = {
          id: `slide-${item.idx + 1}`,
          index: item.idx,
          kind: 'image',
          title: item.title,
          notes: item.notes,
          imageUrl,
        };
      })
    );
  }

  const sourceAsset = await sourceUploadPromise;
  const cleanTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'PDF Slide Deck';
  return { title: cleanTitle, slides, sourceAsset };
}

function extractXmlParagraphs(xml: string): string[] {
  const paras: string[] = [];
  const pRegex = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g;
  let pm: RegExpExecArray | null;
  while ((pm = pRegex.exec(xml)) !== null) {
    const inner = pm[1];
    const texts: string[] = [];
    const tRegex = /<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g;
    let tm: RegExpExecArray | null;
    while ((tm = tRegex.exec(inner)) !== null) {
      texts.push(
        tm[1]
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
      );
    }
    const line = texts.join('').replace(/\s+/g, ' ').trim();
    if (line) paras.push(line);
  }
  return paras;
}

function parsePptxSlideXml(slideXml: string): {
  title: string;
  subtitle: string;
  bullets: string[];
} {
  let title = '';
  let subtitle = '';
  const bullets: string[] = [];

  const shapeRe = /<p:sp\b[^>]*>([\s\S]*?)<\/p:sp>/g;
  let sm: RegExpExecArray | null;
  while ((sm = shapeRe.exec(slideXml)) !== null) {
    const sp = sm[1];
    const isTitle = /<p:ph\b[^>]*type="(?:title|ctrTitle)"/i.test(sp);
    const isSub = /<p:ph\b[^>]*type="subTitle"/i.test(sp);
    const lines = extractXmlParagraphs(sp);
    if (lines.length === 0) continue;

    if (isTitle && !title) {
      title = lines.join(' — ');
    } else if (isSub && !subtitle) {
      subtitle = lines.join(' · ');
    } else {
      for (const l of lines) {
        if (!title) {
          title = l;
        } else if (l !== title) {
          bullets.push(l);
        }
      }
    }
  }

  // Also extract text inside SmartArt / tables (<a:tc> or fallback <a:p>) if shapes had none
  if (!title && bullets.length === 0) {
    const allLines = extractXmlParagraphs(slideXml);
    if (allLines.length > 0) {
      title = allLines[0];
      bullets.push(...allLines.slice(1, 9));
    }
  }

  return {
    title: title.slice(0, 130),
    subtitle: subtitle.slice(0, 180),
    bullets: bullets.slice(0, 8),
  };
}

function loadBlobAsHtmlImage(blob: Blob): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const u = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(u);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      resolve(null);
    };
    img.src = u;
  });
}

/**
 * Parses a PowerPoint (.pptx) file directly in the browser using JSZip:
 * extracts slide titles, bullet points, embedded slide images/diagrams, and speaker notes,
 * renders crisp 1280x720 16:9 HD slide frames, and uploads the source .pptx for optional handout download.
 */
export async function parsePptxFileToSlides(
  file: File,
  roomId: string,
  theme: SlideThemeId = 'expedite_dark',
  onStatus?: (msg: string) => void
): Promise<{
  title: string;
  slides: SlideItem[];
  sourceAsset: UploadedPresentationAsset | null;
}> {
  onStatus?.('Opening PowerPoint (.pptx) package...');
  const JSZipMod: any = await import('jszip');
  const JSZip = JSZipMod.default || JSZipMod;

  const sourceUploadPromise = uploadPresentationAsset(file, roomId, file.name).catch(() => null);
  const zip = await JSZip.loadAsync(await file.arrayBuffer());

  const slidePaths = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
      const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
      return na - nb;
    })
    .slice(0, 80);

  if (slidePaths.length === 0) {
    throw new Error('No slides found inside this .pptx file.');
  }

  const deckTitle =
    file.name.replace(/\.pptx?$/i, '').replace(/[_-]+/g, ' ').trim() || 'PowerPoint Presentation';

  const uploadTasks: Array<{
    idx: number;
    draftSlide: SlideItem;
    uploadFn: () => Promise<string>;
  }> = [];

  for (let i = 0; i < slidePaths.length; i++) {
    const spath = slidePaths[i];
    const slideNum = Number(spath.match(/slide(\d+)\.xml/i)?.[1] || i + 1);
    onStatus?.(`Extracting PowerPoint slide ${i + 1} of ${slidePaths.length}...`);

    const slideXml = await zip.file(spath)!.async('string');
    const parsed = parsePptxSlideXml(slideXml);

    // Extract Speaker Notes if present
    let speakerNotes = '';
    const notesFile = zip.file(`ppt/notesSlides/notesSlide${slideNum}.xml`);
    if (notesFile) {
      try {
        const notesXml = await notesFile.async('string');
        speakerNotes = extractXmlParagraphs(notesXml)
          .filter((l) => l !== String(slideNum))
          .join('\n')
          .slice(0, 1200);
      } catch {}
    }

    // Check slide relationships for embedded images / charts / screenshots
    let embeddedImg: HTMLImageElement | null = null;
    const relsFile = zip.file(`ppt/slides/_rels/slide${slideNum}.xml.rels`);
    if (relsFile) {
      try {
        const relsXml = await relsFile.async('string');
        const imgTargets: string[] = [];
        const relRe = /Target="([^"]+\.(?:png|jpe?g|webp|gif))"/gi;
        let rm: RegExpExecArray | null;
        while ((rm = relRe.exec(relsXml)) !== null) {
          const rawTarget = rm[1].replace(/^\.\.\//, 'ppt/');
          imgTargets.push(rawTarget.startsWith('ppt/') ? rawTarget : `ppt/slides/${rawTarget}`);
        }
        // Pick the largest embedded image on the slide (avoids tiny corner icons when a full diagram exists)
        let bestBlob: Blob | null = null;
        let bestSize = 0;
        for (const tPath of imgTargets) {
          const zEntry = zip.file(tPath);
          if (zEntry) {
            const b = await zEntry.async('blob');
            if (b.size > bestSize) {
              bestSize = b.size;
              bestBlob = b;
            }
          }
        }
        if (bestBlob) {
          embeddedImg = await loadBlobAsHtmlImage(bestBlob);
        }
      } catch {}
    }

    const slideObj: SlideItem = {
      id: `slide-${i + 1}`,
      index: i,
      kind: 'image',
      title: parsed.title || `${deckTitle} — Slide ${i + 1}`,
      subtitle: parsed.subtitle || undefined,
      badge: i === 0 ? 'PRESENTATION' : `SLIDE ${i + 1} / ${slidePaths.length}`,
      bullets: parsed.bullets,
      notes: speakerNotes,
      imageUrl: null,
    };

    // Render crisp 1920x1080 Full HD slide frame onto canvas (combining text + embedded PowerPoint visual!)
    const c = document.createElement('canvas');
    c.width = 1920;
    c.height = 1080;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (
      embeddedImg &&
      !parsed.title &&
      parsed.bullets.length === 0
    ) {
      // Full-bleed visual slide (common in exported/graphic PowerPoints!)
      ctx.fillStyle = '#0B101E';
      ctx.fillRect(0, 0, 1920, 1080);
      const sc = Math.min(1920 / embeddedImg.naturalWidth, 1080 / embeddedImg.naturalHeight);
      const dw = embeddedImg.naturalWidth * sc;
      const dh = embeddedImg.naturalHeight * sc;
      ctx.drawImage(embeddedImg, (1920 - dw) / 2, (1080 - dh) / 2, dw, dh);
    } else {
      renderComposedSlideToCanvas(
        ctx,
        { x: 0, y: 0, width: 1920, height: 1080 },
        { ...slideObj, kind: 'composed' },
        deckTitle,
        i + 1,
        slidePaths.length,
        theme,
        embeddedImg
      );
    }

    const idxCopy = i;
    uploadTasks.push({
      idx: idxCopy,
      draftSlide: slideObj,
      uploadFn: () => canvasToUploadedSlideUrl(c, roomId, `pptx-slide-${idxCopy + 1}.png`),
    });
  }

  const slides: SlideItem[] = new Array(uploadTasks.length);
  for (let i = 0; i < uploadTasks.length; i += 4) {
    const batch = uploadTasks.slice(i, i + 4);
    onStatus?.(
      `Uploading PowerPoint slides ${i + 1}–${Math.min(uploadTasks.length, i + 4)} of ${uploadTasks.length}...`
    );
    await Promise.all(
      batch.map(async (item) => {
        const url = await item.uploadFn();
        slides[item.idx] = {
          ...item.draftSlide,
          imageUrl: url,
        };
      })
    );
  }

  const sourceAsset = await sourceUploadPromise;
  return { title: deckTitle, slides, sourceAsset };
}

/**
 * Converts 1 or multiple image files (.png, .jpg, .webp) into a multi-slide deck.
 */
export async function parseImageFilesToSlides(
  files: File[],
  roomId: string,
  onStatus?: (msg: string) => void
): Promise<{ title: string; slides: SlideItem[] }> {
  const list = Array.from(files).slice(0, 60);
  const slides: SlideItem[] = new Array(list.length);

  for (let i = 0; i < list.length; i += 4) {
    const batch = list.slice(i, i + 4);
    onStatus?.(`Uploading slide image ${i + 1} of ${list.length}...`);
    await Promise.all(
      batch.map(async (f, offset) => {
        const idx = i + offset;
        const up = await uploadPresentationAsset(f, roomId, f.name);
        slides[idx] = {
          id: `slide-${idx + 1}`,
          index: idx,
          kind: 'image',
          title: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
          notes: '',
          imageUrl: up.url,
        };
      })
    );
  }

  const title =
    list.length === 1
      ? list[0].name.replace(/\.[^.]+$/, '')
      : `Visual Slide Deck (${list.length} Slides)`;
  return { title, slides };
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        let trimmed = rest;
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
          trimmed = trimmed.slice(0, -2);
        }
        lines.push(trimmed === rest ? rest : `${trimmed}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

const THEME_PALETTES: Record<
  SlideThemeId,
  {
    bgStart: string;
    bgEnd: string;
    cardBg: string;
    accent: string;
    badgeBg: string;
    badgeText: string;
    titleColor: string;
    bodyColor: string;
    mutedColor: string;
    gridLine: string;
  }
> = {
  expedite_dark: {
    bgStart: '#040D21',
    bgEnd: '#0B1D3F',
    cardBg: 'rgba(15, 29, 60, 0.78)',
    accent: '#38BDF8',
    badgeBg: 'rgba(56, 189, 248, 0.18)',
    badgeText: '#7DD3FC',
    titleColor: '#FFFFFF',
    bodyColor: '#E2E8F0',
    mutedColor: '#94A3B8',
    gridLine: 'rgba(56, 189, 248, 0.08)',
  },
  academic_slate: {
    bgStart: '#111629',
    bgEnd: '#1E1B4B',
    cardBg: 'rgba(30, 41, 59, 0.78)',
    accent: '#21C9B7',
    badgeBg: 'rgba(33, 201, 183, 0.18)',
    badgeText: '#5EEAD4',
    titleColor: '#F8FAFC',
    bodyColor: '#E2E8F0',
    mutedColor: '#A5B4FC',
    gridLine: 'rgba(165, 180, 252, 0.08)',
  },
  clean_white: {
    bgStart: '#F8FAFC',
    bgEnd: '#EEF2FF',
    cardBg: '#FFFFFF',
    accent: '#4F46E5',
    badgeBg: 'rgba(79, 70, 229, 0.12)',
    badgeText: '#4338CA',
    titleColor: '#0F172A',
    bodyColor: '#1E293B',
    mutedColor: '#64748B',
    gridLine: 'rgba(15, 23, 42, 0.06)',
  },
  chalkboard: {
    bgStart: '#0F291E',
    bgEnd: '#143829',
    cardBg: 'rgba(10, 31, 22, 0.68)',
    accent: '#FACC15',
    badgeBg: 'rgba(250, 204, 21, 0.16)',
    badgeText: '#FDE047',
    titleColor: '#FEFCE8',
    bodyColor: '#ECFDF5',
    mutedColor: '#A7F3D0',
    gridLine: 'rgba(255, 255, 255, 0.07)',
  },
};

/**
 * Renders a composed / educational / whiteboard slide cleanly into `box` at any resolution.
 */
export function renderComposedSlideToCanvas(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; width: number; height: number },
  slide: SlideItem,
  deckTitle: string,
  slideNumber: number,
  totalSlides: number,
  theme: SlideThemeId = 'expedite_dark',
  embeddedSideImg?: HTMLImageElement | null
) {
  const pal = THEME_PALETTES[theme] || THEME_PALETTES.expedite_dark;
  const s = box.width / 1280;

  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.clip();

  const grad = ctx.createLinearGradient(box.x, box.y, box.x + box.width, box.y + box.height);
  grad.addColorStop(0, pal.bgStart);
  grad.addColorStop(1, pal.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(box.x, box.y, box.width, box.height);

  // Subtle academic grid lines (especially helpful on Whiteboard & STEM slides)
  const step = Math.max(20, Math.round(44 * s));
  ctx.strokeStyle = pal.gridLine;
  ctx.lineWidth = Math.max(1, s);
  for (let gx = box.x + step; gx < box.x + box.width; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, box.y);
    ctx.lineTo(gx, box.y + box.height);
    ctx.stroke();
  }
  for (let gy = box.y + step; gy < box.y + box.height; gy += step) {
    ctx.beginPath();
    ctx.moveTo(box.x, gy);
    ctx.lineTo(box.x + box.width, gy);
    ctx.stroke();
  }

  // Top Accent Bar
  ctx.fillStyle = pal.accent;
  ctx.fillRect(box.x, box.y, box.width, Math.max(4, 7 * s));

  const padX = Math.round(64 * s);
  const padY = Math.round(52 * s);

  if (slide.kind === 'whiteboard') {
    ctx.fillStyle = pal.badgeBg;
    ctx.beginPath();
    ctx.roundRect(box.x + padX, box.y + Math.round(28 * s), Math.round(230 * s), Math.round(32 * s), 8 * s);
    ctx.fill();
    ctx.fillStyle = pal.badgeText;
    ctx.font = `800 ${Math.max(10, Math.round(13 * s))}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('📝 LIVE TEACHING WHITEBOARD', box.x + padX + Math.round(12 * s), box.y + Math.round(44 * s));

    ctx.fillStyle = pal.titleColor;
    ctx.font = `900 ${Math.max(14, Math.round(28 * s))}px Inter, system-ui, sans-serif`;
    ctx.fillText(
      slide.title || `Whiteboard ${slideNumber}`,
      box.x + padX + Math.round(248 * s),
      box.y + Math.round(44 * s)
    );

    ctx.fillStyle = pal.mutedColor;
    ctx.font = `700 ${Math.max(10, Math.round(14 * s))}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(
      `${slideNumber} / ${totalSlides}`,
      box.x + box.width - padX,
      box.y + box.height - Math.round(24 * s)
    );
    ctx.restore();
    return;
  }

  // Header Badge + Deck Name
  const badgeText = (slide.badge || `SLIDE ${slideNumber} OF ${totalSlides}`).toUpperCase();
  ctx.font = `800 ${Math.max(9, Math.round(13 * s))}px Inter, system-ui, sans-serif`;
  const bw = Math.min(box.width * 0.45, ctx.measureText(badgeText).width + 26 * s);
  ctx.fillStyle = pal.badgeBg;
  ctx.beginPath();
  ctx.roundRect(box.x + padX, box.y + padY, bw, Math.round(32 * s), 8 * s);
  ctx.fill();

  ctx.fillStyle = pal.badgeText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, box.x + padX + Math.round(13 * s), box.y + padY + Math.round(16 * s));

  const hasSideVisual = Boolean(embeddedSideImg && embeddedSideImg.naturalWidth > 0);
  const textColWidth = hasSideVisual
    ? Math.round((box.width - padX * 2) * 0.56)
    : box.width - padX * 2;

  // Slide Title
  const titleFontPx = Math.max(16, Math.round(((slide.bullets?.length || 0) === 0 && !slide.codeOrFormula ? 52 : 40) * s));
  ctx.fillStyle = pal.titleColor;
  ctx.font = `900 ${titleFontPx}px Inter, system-ui, sans-serif`;
  ctx.textBaseline = 'top';
  const titleLines = wrapCanvasLines(ctx, slide.title || `Slide ${slideNumber}`, textColWidth, 2);
  let cursorY = box.y + padY + Math.round(48 * s);
  for (const tl of titleLines) {
    ctx.fillText(tl, box.x + padX, cursorY);
    cursorY += Math.round(titleFontPx * 1.22);
  }

  if (slide.subtitle) {
    cursorY += Math.round(6 * s);
    const subPx = Math.max(12, Math.round(22 * s));
    ctx.fillStyle = pal.mutedColor;
    ctx.font = `600 ${subPx}px Inter, system-ui, sans-serif`;
    const subLines = wrapCanvasLines(ctx, slide.subtitle, textColWidth, 2);
    for (const sl of subLines) {
      ctx.fillText(sl, box.x + padX, cursorY);
      cursorY += Math.round(subPx * 1.35);
    }
  }

  cursorY += Math.round(18 * s);

  // Bullet Points
  const bullets = slide.bullets || [];
  if (bullets.length > 0) {
    const bulletFontPx = Math.max(12, Math.round((bullets.length > 5 ? 21 : 25) * s));
    ctx.font = `600 ${bulletFontPx}px Inter, system-ui, sans-serif`;
    for (const b of bullets.slice(0, 7)) {
      if (cursorY > box.y + box.height - Math.round(76 * s)) break;
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(
        box.x + padX + Math.round(10 * s),
        cursorY + Math.round(bulletFontPx * 0.58),
        Math.max(3, 5.5 * s),
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.fillStyle = pal.bodyColor;
      const bLines = wrapCanvasLines(ctx, b, textColWidth - Math.round(34 * s), 2);
      for (const bl of bLines) {
        ctx.fillText(bl, box.x + padX + Math.round(28 * s), cursorY);
        cursorY += Math.round(bulletFontPx * 1.36);
      }
      cursorY += Math.round(10 * s);
    }
  }

  // Optional Code / Formula / Callout Box
  if (slide.codeOrFormula && cursorY < box.y + box.height - Math.round(110 * s)) {
    const cardH = Math.min(
      Math.round(180 * s),
      box.y + box.height - Math.round(68 * s) - cursorY
    );
    ctx.fillStyle = pal.cardBg;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.beginPath();
    ctx.roundRect(box.x + padX, cursorY, textColWidth, cardH, 12 * s);
    ctx.fill();
    ctx.stroke();

    const codePx = Math.max(11, Math.round(19 * s));
    ctx.fillStyle = pal.titleColor;
    ctx.font = `600 ${codePx}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    const rawCodeLines = slide.codeOrFormula.split(/\r?\n/).slice(0, 5);
    let cy = cursorY + Math.round(18 * s);
    for (const cl of rawCodeLines) {
      ctx.fillText(cl.slice(0, 74), box.x + padX + Math.round(18 * s), cy);
      cy += Math.round(codePx * 1.4);
    }
  }

  // Embedded Right-Side Diagram / Image (from PPTX or Lesson Slide)
  if (hasSideVisual && embeddedSideImg) {
    const imgZoneX = box.x + padX + textColWidth + Math.round(28 * s);
    const imgZoneY = box.y + padY + Math.round(48 * s);
    const imgZoneW = box.x + box.width - padX - imgZoneX;
    const imgZoneH = box.height - padY * 2 - Math.round(76 * s);
    if (imgZoneW > 40 && imgZoneH > 40) {
      ctx.fillStyle = pal.cardBg;
      ctx.beginPath();
      ctx.roundRect(imgZoneX, imgZoneY, imgZoneW, imgZoneH, 14 * s);
      ctx.fill();

      const scale = Math.min(
        (imgZoneW - 16 * s) / embeddedSideImg.naturalWidth,
        (imgZoneH - 16 * s) / embeddedSideImg.naturalHeight
      );
      const dw = embeddedSideImg.naturalWidth * scale;
      const dh = embeddedSideImg.naturalHeight * scale;
      ctx.drawImage(
        embeddedSideImg,
        imgZoneX + (imgZoneW - dw) / 2,
        imgZoneY + (imgZoneH - dh) / 2,
        dw,
        dh
      );
    }
  }

  // Footer Bar
  const footY = box.y + box.height - Math.round(28 * s);
  ctx.fillStyle = pal.mutedColor;
  ctx.font = `700 ${Math.max(9, Math.round(14 * s))}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(deckTitle.slice(0, 64), box.x + padX, footY);

  ctx.textAlign = 'right';
  ctx.fillText(`Slide ${slideNumber} / ${totalSlides}`, box.x + box.width - padX, footY);

  ctx.restore();
}

function stripLegacyDarkSidebarsIfNeeded(
  img: HTMLImageElement
): HTMLImageElement | HTMLCanvasElement {
  if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) return img;
  const cached = legacySidebarStrippedCache.get(img);
  if (cached) return cached;

  // Only inspect legacy 16:9 1280x720 slide JPEGs that had #0B101E dark sidebars baked around portrait pages
  if (img.naturalWidth !== 1280 || img.naturalHeight !== 720) return img;

  try {
    const tmp = document.createElement('canvas');
    tmp.width = 1280;
    tmp.height = 720;
    const tctx = tmp.getContext('2d');
    if (!tctx) return img;
    tctx.drawImage(img, 0, 0);
    const data = tctx.getImageData(0, 360, 1280, 1).data;
    const isDarkBar = (x: number) => {
      const i = x * 4;
      return data[i] < 24 && data[i + 1] < 28 && data[i + 2] < 45;
    };
    if (!isDarkBar(4) || !isDarkBar(1275)) return img;

    let left = 0;
    while (left < 520 && isDarkBar(left)) left++;
    let right = 1279;
    while (right > 760 && isDarkBar(right)) right--;

    const cw = right - left + 1;
    if (left > 80 && cw >= 360 && cw <= 1100) {
      const cropped = document.createElement('canvas');
      cropped.width = cw;
      cropped.height = 720;
      const cctx = cropped.getContext('2d')!;
      cctx.drawImage(img, left, 0, cw, 720, 0, 0, cw, 720);
      legacySidebarStrippedCache.set(img, cropped);
      return cropped;
    }
  } catch {}
  return img;
}

export function computeSlideDocRect(
  box: { x: number; y: number; width: number; height: number },
  srcW: number,
  srcH: number,
  viewOpts?: SlideRenderViewOptions
): ComputedSlideDocRect {
  const safeW = Math.max(1, srcW);
  const safeH = Math.max(1, srcH);
  const isPortraitDoc = safeH > safeW * 1.04;
  const rawMode = viewOpts?.viewFitMode || 'auto';
  const effectiveFit: 'fit_width' | 'contain' =
    rawMode === 'fit_width'
      ? 'fit_width'
      : rawMode === 'contain'
      ? 'contain'
      : isPortraitDoc
      ? 'fit_width'
      : 'contain';

  const zoom = Math.max(1, Math.min(3.5, Number(viewOpts?.zoom || 1) || 1));
  const panX = Math.max(0, Math.min(1, Number(viewOpts?.panX ?? 0.5)));
  const panY = Math.max(0, Math.min(1, Number(viewOpts?.panY ?? 0)));

  let baseW: number;
  let baseH: number;
  if (effectiveFit === 'fit_width') {
    // Center document across a wide, super-readable reading column (~88–94% of stage width)
    const targetReadableW = Math.min(
      box.width * 0.94,
      isPortraitDoc ? Math.min(box.width * 0.9, box.height * 1.48) : box.width * 0.94
    );
    baseW = Math.max(160, targetReadableW);
    baseH = (safeH / safeW) * baseW;
  } else {
    const padFactor = isPortraitDoc ? 0.97 : 0.99;
    const sc = Math.min((box.width * padFactor) / safeW, (box.height * padFactor) / safeH);
    baseW = safeW * sc;
    baseH = safeH * sc;
  }

  const dw = baseW * zoom;
  const dh = baseH * zoom;
  const canScrollX = dw > box.width + 2;
  const canScrollY = dh > box.height + 2;

  const dx = canScrollX
    ? box.x - (dw - box.width) * panX
    : box.x + (box.width - dw) / 2;
  const dy = canScrollY
    ? box.y - (dh - box.height) * panY
    : box.y + (box.height - dh) / 2;

  return {
    x: dx,
    y: dy,
    width: dw,
    height: dh,
    isPortraitDoc,
    effectiveFit,
    canScrollY,
    canScrollX,
  };
}

/**
 * Draws any SlideItem (image, composed, or whiteboard) + live pen/highlighter strokes + laser pointer
 * inside `box` on a target 2D canvas, centered & sharp with zoom/pan/fit-width support.
 */
export function drawSlideWithAnnotations(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; width: number; height: number },
  deck: StoredSlideDeck,
  slideIndex: number,
  cachedSlideImg: HTMLImageElement | HTMLCanvasElement | null,
  strokes: AnnotationStroke[] = [],
  laser: LaserPointerState | null = null,
  viewOpts?: SlideRenderViewOptions
): ComputedSlideDocRect | null {
  const slides = deck.slides || [];
  const clampedIdx = Math.max(0, Math.min(slides.length - 1, slideIndex));
  const slide = slides[clampedIdx];
  if (!slide) return null;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.width, box.height, 12);
  ctx.clip();

  // Prefer live High-DPI vector-rendered PDF page canvas when available
  const hiDpiPdfCanvas =
    deck.sourceKind === 'pdf' ? getCachedHighDpiPdfPage(deck.id, clampedIdx) : null;
  let activeSource: HTMLImageElement | HTMLCanvasElement | null = hiDpiPdfCanvas || cachedSlideImg;

  if (
    activeSource &&
    typeof (activeSource as HTMLImageElement).naturalWidth === 'number'
  ) {
    activeSource = stripLegacyDarkSidebarsIfNeeded(activeSource as HTMLImageElement);
  }

  const isCanvasSource =
    Boolean(activeSource) &&
    typeof (activeSource as HTMLCanvasElement).width === 'number' &&
    typeof (activeSource as HTMLImageElement).naturalWidth !== 'number';
  const sourceReady = isCanvasSource
    ? (activeSource as HTMLCanvasElement).width > 0 &&
      (activeSource as HTMLCanvasElement).height > 0
    : Boolean(
        activeSource &&
          (activeSource as HTMLImageElement).complete &&
          (activeSource as HTMLImageElement).naturalWidth > 0
      );

  let docRect: ComputedSlideDocRect;

  if (slide.kind === 'image' && activeSource && sourceReady) {
    const srcW = isCanvasSource
      ? (activeSource as HTMLCanvasElement).width
      : (activeSource as HTMLImageElement).naturalWidth;
    const srcH = isCanvasSource
      ? (activeSource as HTMLCanvasElement).height
      : (activeSource as HTMLImageElement).naturalHeight;

    docRect = computeSlideDocRect(box, srcW, srcH, viewOpts);

    // Clean neutral studio backdrop around centered page + crisp paper elevation shadow
    ctx.fillStyle = '#0B101D';
    ctx.fillRect(box.x, box.y, box.width, box.height);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = Math.max(12, Math.round(box.width * 0.015));
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(docRect.x, docRect.y, docRect.width, docRect.height);
    ctx.restore();

    ctx.drawImage(activeSource, docRect.x, docRect.y, docRect.width, docRect.height);

    // Subtle right-edge scroll position indicator when tall document is in Fit-Width / Zoomed mode
    if (docRect.canScrollY) {
      const trackX = box.x + box.width - 10;
      const trackY = box.y + 12;
      const trackH = Math.max(40, box.height - 24);
      const visibleRatio = Math.max(0.12, Math.min(1, box.height / docRect.height));
      const thumbH = Math.max(24, trackH * visibleRatio);
      const panY = Math.max(0, Math.min(1, Number(viewOpts?.panY ?? 0)));
      const thumbY = trackY + (trackH - thumbH) * panY;

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.beginPath();
      ctx.roundRect(trackX, trackY, 5, trackH, 3);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.roundRect(trackX, thumbY, 5, thumbH, 3);
      ctx.fill();
      ctx.restore();
    }
  } else {
    docRect = computeSlideDocRect(box, 1920, 1080, {
      ...viewOpts,
      viewFitMode: 'contain',
    });
    ctx.fillStyle = '#0B101D';
    ctx.fillRect(box.x, box.y, box.width, box.height);
    const embeddedImg =
      !isCanvasSource && activeSource ? (activeSource as HTMLImageElement) : null;
    renderComposedSlideToCanvas(
      ctx,
      {
        x: docRect.x,
        y: docRect.y,
        width: docRect.width,
        height: docRect.height,
      },
      slide,
      deck.title,
      clampedIdx + 1,
      slides.length,
      deck.theme || 'expedite_dark',
      embeddedImg
    );
  }

  // Draw Pen & Highlighter Strokes (normalized 0..1 relative to docRect so annotations track zoom & scroll!)
  for (const stroke of strokes) {
    const pts = stroke.points || [];
    if (pts.length === 0) continue;
    ctx.save();
    ctx.strokeStyle = stroke.color || '#FACC15';
    ctx.fillStyle = stroke.color || '#FACC15';
    ctx.globalAlpha = stroke.tool === 'highlighter' ? 0.38 : 0.96;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const baseW = stroke.tool === 'highlighter' ? 18 : stroke.width || 4.5;
    ctx.lineWidth = Math.max(2, (baseW * docRect.width) / 1280);

    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(
        docRect.x + pts[0].x * docRect.width,
        docRect.y + pts[0].y * docRect.height,
        ctx.lineWidth / 2,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(
        docRect.x + pts[0].x * docRect.width,
        docRect.y + pts[0].y * docRect.height
      );
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(
          docRect.x + pts[i].x * docRect.width,
          docRect.y + pts[i].y * docRect.height
        );
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw Glowing Red Educator Laser Pointer (normalized 0..1 relative to docRect)
  if (laser && laser.active && Date.now() - laser.updatedAt < 4000) {
    const lx = docRect.x + Math.max(0, Math.min(1, laser.x)) * docRect.width;
    const ly = docRect.y + Math.max(0, Math.min(1, laser.y)) * docRect.height;
    const r = Math.max(6, (10 * box.width) / 1280);

    ctx.save();
    const glow = ctx.createRadialGradient(lx, ly, r * 0.2, lx, ly, r * 2.8);
    glow.addColorStop(0, 'rgba(239, 68, 68, 0.95)');
    glow.addColorStop(0.45, 'rgba(248, 113, 113, 0.45)');
    glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, r * 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(lx, ly, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = Math.max(1.5, r * 0.28);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  return docRect;
}

export const STARTER_EDUCATION_TEMPLATES: Array<{
  id: string;
  label: string;
  theme: SlideThemeId;
  title: string;
  slides: Omit<SlideItem, 'id' | 'index'>[];
}> = [
  {
    id: 'lecture_course',
    label: '🎓 Lecture & Training Module (5 Slides)',
    theme: 'academic_slate',
    title: 'Executive Training & Masterclass Module',
    slides: [
      {
        kind: 'composed',
        badge: 'MODULE 1 · LIVE LECTURE',
        title: 'Foundations, Strategy & Practical Implementation',
        subtitle: 'Interactive Live Seminar · Submit Questions Anytime in Live Q&A',
        bullets: [
          'Core principles and real-world architecture overview',
          'Step-by-step live walkthrough and applied case study',
          'Interactive Q&A, downloadable study guide, and action items',
        ],
        notes: 'Welcome everyone, introduce learning goals, and remind attendees they can download handouts in the Materials panel.',
      },
      {
        kind: 'composed',
        badge: 'LEARNING OBJECTIVES',
        title: 'What You Will Master in Today’s Session',
        bullets: [
          'Understand the end-to-end operational workflow and key metrics',
          'Identify common pitfalls and high-leverage optimization points',
          'Apply the framework directly to your team or organization',
        ],
        notes: 'Pause briefly after bullet 2 to check audience familiarity.',
      },
      {
        kind: 'composed',
        badge: 'CORE FRAMEWORK',
        title: '3-Pillar Execution Model',
        bullets: [
          '1. Assessment & Baseline Diagnostics — measure current bottlenecks',
          '2. Structured Rollout — deploy repeatable standards & tooling',
          '3. Continuous Verification — track outcomes & iterate weekly',
        ],
        codeOrFormula: 'Outcome Velocity = (Clarity × Execution Cadence) − Friction',
        notes: 'Use the Laser Pointer or Highlighter to emphasize the formula box at the bottom.',
      },
      {
        kind: 'whiteboard',
        title: 'Live Diagram & Problem-Solving Board',
        notes: 'Select the Pen tool above to sketch live architecture or work through audience examples.',
      },
      {
        kind: 'composed',
        badge: 'KEY TAKEAWAYS & NEXT STEPS',
        title: 'Summary & Open Discussion',
        bullets: [
          'Download today’s slides & worksheet from the Course Materials shelf',
          'Complete the 3-step readiness checklist before next session',
          'Post your questions in the Live Q&A box on the right!',
        ],
        notes: 'Open the floor to remote guest speakers and audience Q&A.',
      },
    ],
  },
  {
    id: 'expedite_briefing',
    label: '🛡️ Expedite Consults Executive Briefing (4 Slides)',
    theme: 'expedite_dark',
    title: 'Expedite Consults LLC — Advisory & Security Briefing',
    slides: [
      {
        kind: 'composed',
        badge: 'EXPEDITE CONSULTS LLC',
        title: 'Strategic Advisory & Cybersecurity Readiness Briefing',
        subtitle: 'Confidential Live Briefing · Interactive Stakeholder Session',
        bullets: [
          'Current risk landscape & compliance posture overview',
          'Priority controls, architecture hardening & governance',
          'Implementation timeline & stakeholder responsibilities',
        ],
        notes: 'Opening remarks and introductions.',
      },
      {
        kind: 'composed',
        badge: 'ASSESSMENT FINDINGS',
        title: 'Key Priorities & Risk Mitigation Controls',
        bullets: [
          'Zero-trust identity & unique cryptographic session enforcement',
          'Continuous monitoring, incident response & audit readiness',
          'Staff training, phishing resilience & operational playbooks',
        ],
        notes: 'Highlight key metrics and invite stakeholder questions.',
      },
      {
        kind: 'whiteboard',
        title: 'Architecture & Workflow Whiteboard',
        notes: 'Draw system boundaries and data flows live.',
      },
      {
        kind: 'composed',
        badge: 'ACTION PLAN',
        title: '30-60-90 Day Execution Roadmap',
        bullets: [
          'Days 1–30: Immediate high-impact security & process quick wins',
          'Days 31–60: Core platform & policy rollout across teams',
          'Days 61–90: Validation, tabletop exercises & executive sign-off',
        ],
        notes: 'Wrap up and review downloadable deliverables.',
      },
    ],
  },
  {
    id: 'whiteboard_pack',
    label: '📝 Blank Classroom Whiteboards (3 Boards)',
    theme: 'chalkboard',
    title: 'Interactive Classroom Whiteboard',
    slides: [
      { kind: 'whiteboard', title: 'Board 1 — Concepts & Definitions', notes: '' },
      { kind: 'whiteboard', title: 'Board 2 — Worked Examples & Diagrams', notes: '' },
      { kind: 'whiteboard', title: 'Board 3 — Student Q&A & Solutions', notes: '' },
    ],
  },
];
