import { NextRequest, NextResponse } from 'next/server';
import { cleanEnv } from '@/lib/veritaslens/alert-delivery';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ExtractionMode = 'full_article' | 'rss_full_content' | 'verified_summary';

interface NoctisReadResponse {
  ok: true;
  url: string;
  resolvedUrl: string;
  domain: string;
  title: string;
  sourceName: string;
  author?: string;
  publishedAt?: string;
  ratingLabel?: string;
  subjectFocus?: string;
  extractionMode: ExtractionMode;
  readTimeMinutes: number;
  wordCount: number;
  keyTakeaways: string[];
  paragraphs: string[];
  notice?: string;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 150;
const readCache = new Map<string, { data: NoctisReadResponse; expiresAt: number }>();

const NAMED_ENTITIES: Record<string, string> = {
  '&apos;': "'",
  '&quot;': '"',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&nbsp;': ' ',
  '&mdash;': '—',
  '&ndash;': '–',
  '&rsquo;': '’',
  '&lsquo;': '‘',
  '&rdquo;': '”',
  '&ldquo;': '“',
  '&hellip;': '…',
  '&copy;': '©',
  '&reg;': '®',
  '&trade;': '™',
  '&bull;': '•',
  '&middot;': '·',
};

function decodeEntities(str: string): string {
  if (!str) return '';
  let out = str;
  for (let i = 0; i < 2; i++) {
    out = out
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
        const code = parseInt(hex, 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : '';
      })
      .replace(/&#(\d+);/g, (_, dec) => {
        const code = parseInt(dec, 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : '';
      })
      .replace(/&[a-z]+;/gi, (ent) => NAMED_ENTITIES[ent.toLowerCase()] ?? ent);
  }
  return out
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .trim();
}

function validatePublicHttpUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, error: 'Invalid article URL.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only HTTP and HTTPS article URLs are supported.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '::1' ||
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('fe80')
  ) {
    return { ok: false, error: 'Private or local network URLs are blocked.' };
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31)
    ) {
      return { ok: false, error: 'Private IP addresses are blocked.' };
    }
  }

  return { ok: true, url: parsed };
}

const BOILERPLATE_PATTERNS = [
  /skip to (main )?content/i,
  /all rights reserved/i,
  /this material may not be published, broadcast/i,
  /©\s*20\d{2}/,
  /cookie (policy|settings|preferences)/i,
  /accept (all )?cookies/i,
  /privacy policy|terms of (use|service)/i,
  /sign up for (our|the) newsletter/i,
  /subscribe (now|today|to continue)/i,
  /follow us on|share this (article|story)/i,
  /open full menu/i,
  /advertisement\b/i,
  /read more from\b/i,
  /donate (today|now) to support/i,
  /a project of the annenberg public policy center/i,
  /it looks like you['’]re using an ad blocker/i,
  /function\s+[a-z0-9_]+\s*\(|document\.body|window\.location/i,
  /^(twitter|facebook|instagram|tumblr|linkedin|email|print|menu|close|search)\b/i,
  /\{[^}]*:[^}]*\}/, // CSS rules leaked into text
  /^\.st\d+/i,
  /fill-rule:|clip-rule:|font-family:/i,
];

function isCleanParagraph(text: string): boolean {
  if (!text) return false;
  if (text.length < 35) return false;
  if (text.length > 2600) return false;
  if (BOILERPLATE_PATTERNS.some((p) => p.test(text))) return false;
  // Require reasonable alpha ratio (filters symbol/code noise)
  const letters = (text.match(/[a-zA-Z]/g) || []).length;
  if (letters / text.length < 0.55) return false;
  // Avoid menu-like chains with very few lowercase words and no sentence punctuation
  if (!/[.!?:"'’”)]/.test(text) && text.length < 95) return false;
  return true;
}

function dedupeParagraphs(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of items) {
    const clean = p.replace(/\s+/g, ' ').trim();
    const key = clean.toLowerCase().slice(0, 120);
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 45) break;
  }
  return out;
}

function splitPlainTextToParagraphs(text: string): string[] {
  if (!text) return [];
  const rawParts = text
    .split(/\n{2,}|\r\n\r\n|\n+/)
    .map((p) => decodeEntities(p.replace(/<[^>]+>/g, ' ')))
    .filter((p) => p.length >= 25);

  const cleaned = rawParts.filter((p) => !BOILERPLATE_PATTERNS.some((rx) => rx.test(p)));
  return dedupeParagraphs(cleaned.length > 0 ? cleaned : rawParts);
}

interface HtmlExtraction {
  title?: string;
  author?: string;
  publishedAt?: string;
  siteName?: string;
  description?: string;
  paragraphs: string[];
}

function parseMetaContent(html: string, attrName: string, attrVal: string): string | undefined {
  const rx1 = new RegExp(
    `<meta[^>]*${attrName}=["']${attrVal}["'][^>]*content=["']([^"']+)["'][^>]*>`,
    'i'
  );
  const rx2 = new RegExp(
    `<meta[^>]*content=["']([^"']+)["'][^>]*${attrName}=["']${attrVal}["'][^>]*>`,
    'i'
  );
  const m = html.match(rx1) || html.match(rx2);
  return m?.[1] ? decodeEntities(m[1]) : undefined;
}

function collectJsonLdNodes(obj: unknown, out: Record<string, unknown>[]) {
  if (!obj) return;
  if (Array.isArray(obj)) {
    for (const item of obj) collectJsonLdNodes(item, out);
    return;
  }
  if (typeof obj === 'object') {
    const rec = obj as Record<string, unknown>;
    out.push(rec);
    if (rec['@graph']) collectJsonLdNodes(rec['@graph'], out);
  }
}

function extractFromHtml(html: string): HtmlExtraction {
  const result: HtmlExtraction = { paragraphs: [] };

  // Meta tags
  result.title =
    parseMetaContent(html, 'property', 'og:title') ||
    parseMetaContent(html, 'name', 'twitter:title') ||
    undefined;
  result.description =
    parseMetaContent(html, 'property', 'og:description') ||
    parseMetaContent(html, 'name', 'description') ||
    undefined;
  result.author =
    parseMetaContent(html, 'name', 'author') ||
    parseMetaContent(html, 'property', 'article:author') ||
    undefined;
  result.publishedAt =
    parseMetaContent(html, 'property', 'article:published_time') ||
    parseMetaContent(html, 'name', 'pubdate') ||
    undefined;
  result.siteName = parseMetaContent(html, 'property', 'og:site_name') || undefined;

  // JSON-LD (NewsArticle / Article / ClaimReview)
  const ldBlocks = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  let ldBodyParagraphs: string[] = [];

  for (const block of ldBlocks) {
    const inner = block.replace(/^<script[^>]*>/i, '').replace(/<\/script>$/i, '').trim();
    if (!inner) continue;
    try {
      const parsed = JSON.parse(inner);
      const nodes: Record<string, unknown>[] = [];
      collectJsonLdNodes(parsed, nodes);
      for (const node of nodes) {
        if (!result.title && typeof node.headline === 'string') {
          result.title = decodeEntities(node.headline);
        }
        if (!result.publishedAt && typeof node.datePublished === 'string') {
          result.publishedAt = node.datePublished;
        }
        if (!result.author && node.author) {
          const authObj = Array.isArray(node.author) ? node.author[0] : node.author;
          if (typeof authObj === 'string') result.author = decodeEntities(authObj);
          else if (authObj && typeof authObj === 'object' && typeof (authObj as { name?: unknown }).name === 'string') {
            result.author = decodeEntities((authObj as { name: string }).name);
          }
        }
        if (typeof node.articleBody === 'string' && node.articleBody.length > 220) {
          const bodyParts = splitPlainTextToParagraphs(node.articleBody);
          if (bodyParts.length > ldBodyParagraphs.length) {
            ldBodyParagraphs = bodyParts;
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  // Strip noisy tags before DOM paragraph extraction
  const sanitized = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<form[\s\S]*?<\/form>/gi, ' ')
    .replace(/<button[\s\S]*?<\/button>/gi, ' ');

  const articleMatch = sanitized.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const mainMatch = sanitized.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const bodyMatch = sanitized.match(/<body[^>]*>([\s\S]*?)<\/body>/i);

  const scopes = [articleMatch?.[1], mainMatch?.[1], bodyMatch?.[1], sanitized].filter(Boolean) as string[];
  let domParagraphs: string[] = [];

  for (const scope of scopes) {
    const blocks = scope.match(/<(?:p|h2|h3|blockquote)(?:\s[^>]*)?>([\s\S]*?)<\/(?:p|h2|h3|blockquote)>/gi) || [];
    const extracted: string[] = [];
    for (const blk of blocks) {
      const text = decodeEntities(blk.replace(/<[^>]+>/g, ' '));
      if (isCleanParagraph(text)) {
        extracted.push(text);
      }
    }
    const deduped = dedupeParagraphs(extracted);
    if (deduped.length >= 3) {
      domParagraphs = deduped;
      break;
    }
    if (deduped.length > domParagraphs.length) {
      domParagraphs = deduped;
    }
  }

  // Prefer richer source between DOM paragraphs and JSON-LD articleBody
  const domLen = domParagraphs.join(' ').length;
  const ldLen = ldBodyParagraphs.join(' ').length;
  result.paragraphs = ldLen > domLen && ldBodyParagraphs.length >= 2 ? ldBodyParagraphs : domParagraphs;

  return result;
}

function buildDeterministicTakeaways(paragraphs: string[], summary: string, title: string): string[] {
  const sourceText = paragraphs.length > 0 ? paragraphs.join(' ') : summary || title;
  const sentences = sourceText
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40 && s.length <= 280);

  const picked: string[] = [];
  const seen = new Set<string>();
  for (const s of sentences) {
    const key = s.toLowerCase().slice(0, 60);
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(s);
    if (picked.length >= 3) break;
  }

  if (picked.length === 0 && title) {
    picked.push(title);
  }
  return picked;
}

async function generateGroundedTakeaways(
  title: string,
  paragraphs: string[],
  summary: string
): Promise<string[]> {
  const deterministic = buildDeterministicTakeaways(paragraphs, summary, title);
  const apiKey = cleanEnv(process.env.OPENAI_API_KEY);
  const combinedText = paragraphs.join('\n\n').slice(0, 5000);
  if (!apiKey || combinedText.length < 350) {
    return deterministic;
  }

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        max_tokens: 240,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are Noctis, an impartial newsroom reader assistant. Write 3 to 4 concise, strictly neutral bullet points summarizing ONLY facts explicitly stated in the provided article text. Do not add speculation, opinions, or partisan framing. Return JSON: {"takeaways":["...","..."]}.',
          },
          {
            role: 'user',
            content: `Headline: ${title}\n\nArticle text:\n${combinedText}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) return deterministic;
    const json = await res.json().catch(() => null);
    const content = json?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') return deterministic;
    const parsed = JSON.parse(content) as { takeaways?: unknown };
    if (Array.isArray(parsed.takeaways)) {
      const clean = parsed.takeaways
        .map((t) => String(t || '').trim())
        .filter((t) => t.length >= 20 && t.length <= 320)
        .slice(0, 4);
      if (clean.length >= 2) return clean;
    }
    return deterministic;
  } catch {
    return deterministic;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const rawUrl = String(body.url || '').trim();
    const inputTitle = decodeEntities(String(body.title || 'Article Brief'));
    const inputSource = decodeEntities(String(body.sourceName || ''));
    const inputPublished = body.publishedAt ? String(body.publishedAt) : undefined;
    const inputSummary = decodeEntities(String(body.summary || ''));
    const ratingLabel = body.ratingLabel ? String(body.ratingLabel) : undefined;
    const subjectFocus = body.subjectFocus ? String(body.subjectFocus) : undefined;
    const fallbackFullText = body.fallbackFullText ? String(body.fallbackFullText) : '';

    if (!rawUrl) {
      return NextResponse.json({ ok: false, error: 'Missing article URL.' }, { status: 400 });
    }

    const urlCheck = validatePublicHttpUrl(rawUrl);
    if (!urlCheck.ok) {
      return NextResponse.json({ ok: false, error: urlCheck.error }, { status: 400 });
    }

    const cacheKey = urlCheck.url.toString();
    const cached = readCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(cached.data, {
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      });
    }

    const isGoogleNewsWrapper = urlCheck.url.hostname.includes('news.google.com');
    let extracted: HtmlExtraction = { paragraphs: [] };
    let resolvedUrl = cacheKey;
    let fetchErrorNotice: string | undefined;

    if (!isGoogleNewsWrapper) {
      try {
        const res = await fetch(cacheKey, {
          redirect: 'follow',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
          },
          signal: AbortSignal.timeout(8000),
        });

        if (res.url) {
          const finalCheck = validatePublicHttpUrl(res.url);
          if (finalCheck.ok) resolvedUrl = finalCheck.url.toString();
        }

        if (res.ok) {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('html') || contentType.includes('xml') || !contentType) {
            const html = (await res.text()).slice(0, 1_200_000);
            extracted = extractFromHtml(html);
          }
        } else {
          fetchErrorNotice = `Publisher returned HTTP ${res.status}; showing verified feed details inside VeritasLens.`;
        }
      } catch (err: any) {
        fetchErrorNotice =
          err?.name === 'AbortError'
            ? 'Publisher took too long to respond; showing verified feed details inside VeritasLens.'
            : 'Publisher restricted direct reading; showing verified feed details inside VeritasLens.';
      }
    } else {
      fetchErrorNotice =
        'This feed item routes through a Google News wrapper, so Noctis is showing the verified feed summary inside VeritasLens.';
    }

    let paragraphs: string[] = [];
    let extractionMode: ExtractionMode = 'verified_summary';
    let notice: string | undefined;

    if (extracted.paragraphs.length >= 2) {
      paragraphs = extracted.paragraphs;
      extractionMode = 'full_article';
    } else {
      const rssParagraphs = splitPlainTextToParagraphs(fallbackFullText);
      if (rssParagraphs.length >= 2 || rssParagraphs.join(' ').length >= 240) {
        paragraphs = rssParagraphs;
        extractionMode = 'rss_full_content';
        notice = fetchErrorNotice;
      } else {
        const summaryFallback = [
          ...splitPlainTextToParagraphs(inputSummary),
          ...splitPlainTextToParagraphs(extracted.description || ''),
        ];
        paragraphs = dedupeParagraphs(summaryFallback);
        if (paragraphs.length === 0) {
          paragraphs = [inputSummary || inputTitle];
        }
        extractionMode = 'verified_summary';
        notice =
          fetchErrorNotice ||
          'Showing the verified report summary right inside VeritasLens (full publisher page unavailable).';
      }
    }

    const finalTitle =
      inputTitle && inputTitle.length >= 12 ? inputTitle : extracted.title || 'Article Brief';
    const domain = (() => {
      try {
        return new URL(resolvedUrl).hostname.replace(/^www\./, '');
      } catch {
        return urlCheck.url.hostname.replace(/^www\./, '');
      }
    })();

    const keyTakeaways = await generateGroundedTakeaways(finalTitle, paragraphs, inputSummary);
    const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
    const readTimeMinutes = Math.max(1, Math.round(wordCount / 220));

    const payload: NoctisReadResponse = {
      ok: true,
      url: cacheKey,
      resolvedUrl,
      domain,
      title: finalTitle,
      sourceName: inputSource || extracted.siteName || domain,
      author: extracted.author,
      publishedAt: inputPublished || extracted.publishedAt,
      ratingLabel,
      subjectFocus,
      extractionMode,
      readTimeMinutes,
      wordCount,
      keyTakeaways,
      paragraphs,
      notice,
    };

    if (readCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = readCache.keys().next().value;
      if (oldestKey) readCache.delete(oldestKey);
    }
    readCache.set(cacheKey, { data: payload, expiresAt: Date.now() + CACHE_TTL_MS });

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (err: any) {
    console.error('[veritaslens/read error]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unable to load article details.' },
      { status: 500 }
    );
  }
}
