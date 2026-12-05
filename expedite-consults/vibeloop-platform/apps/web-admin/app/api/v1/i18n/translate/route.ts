import { NextRequest, NextResponse } from 'next/server';
import { resolveLanguage, type LanguageSpec } from '@/lib/global-localization';

const SERVER_I18N_CACHE = new Map<string, string>();
const MAX_CACHE_ENTRIES = 30000;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function setCache(key: string, val: string) {
  if (SERVER_I18N_CACHE.size > MAX_CACHE_ENTRIES) {
    let n = 0;
    for (const k of SERVER_I18N_CACHE.keys()) {
      SERVER_I18N_CACHE.delete(k);
      if (++n >= 5000) break;
    }
  }
  SERVER_I18N_CACHE.set(key, val);
}

/**
 * Tier 1: Gemini 2.5 Flash Lite (high-speed batch JSON translation across all 110+ world languages,
 * including African, Asian, Middle Eastern, European & Indigenous scripts, never IP-blocked on Vercel)
 */
async function translateBatchGemini(
  items: string[],
  langSpec: LanguageSpec
): Promise<string[] | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || items.length === 0) return null;

  const prompt =
    `Translate each English UI/commerce string in the JSON array below naturally and concisely into ${langSpec.name} (${langSpec.nativeName}, BCP-47 code: ${langSpec.code}).\n` +
    `Rules:\n` +
    `1. Return ONLY a JSON array of strings of the EXACT same length (${items.length}) in the exact same order.\n` +
    `2. Preserve emojis, arrows (→), symbols, @handles, brand names (VibeLoop, Bazaar, VL), and any 6-digit price placeholder tokens like 880900 exactly unchanged.\n` +
    `3. Keep UI labels concise so buttons and menus stay clean.\n\n` +
    `Input JSON array:\n${JSON.stringify(items)}`;

  for (const model of ['gemini-2.5-flash-lite', 'gemini-2.5-flash']) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(14000),
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!rawText) continue;
      const parsed = JSON.parse(rawText);
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.translations)
        ? parsed.translations
        : null;
      if (arr && arr.length === items.length) {
        return arr.map((v: any, idx: number) => {
          const s = String(v ?? '').trim();
          return s || items[idx];
        });
      }
    } catch {
      // Try next model or fallback tier
    }
  }
  return null;
}

/**
 * Tier 2: Google clients5 endpoint (reliable fallback)
 */
async function translateSingleClients5(text: string, targetLang: string): Promise<string | null> {
  try {
    const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=${encodeURIComponent(
      targetLang
    )}&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && typeof data[0] === 'string' && data[0].trim()) {
      return data[0].trim();
    }
    if (Array.isArray(data?.[0]) && typeof data[0][0] === 'string' && data[0][0].trim()) {
      return data[0][0].trim();
    }
  } catch {}
  return null;
}

/**
 * Tier 3: MyMemory public translation API fallback
 */
async function translateSingleMyMemory(text: string, targetLang: string): Promise<string | null> {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=en|${encodeURIComponent(targetLang)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const data = await res.json();
    const out = String(data?.responseData?.translatedText || '').trim();
    if (out && !out.toUpperCase().includes('MYMEMORY WARNING')) {
      return out;
    }
  } catch {}
  return null;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const langSpec = resolveLanguage(body?.targetLang || 'en');
    const targetLang = langSpec.code;
    const rawTexts: string[] = Array.isArray(body?.texts)
      ? body.texts
          .map((t: any) => String(t ?? '').trim())
          .filter((t: string) => t.length > 0 && t.length <= 420)
          .slice(0, 80)
      : [];

    if (targetLang === 'en' || rawTexts.length === 0) {
      const passthrough: Record<string, string> = {};
      for (const t of rawTexts) passthrough[t] = t;
      return NextResponse.json(
        { ok: true, targetLang, provider: 'passthrough', translations: passthrough },
        { headers: CORS_HEADERS }
      );
    }

    const uniqueTexts = Array.from(new Set(rawTexts));
    const translations: Record<string, string> = {};
    const missing: string[] = [];

    for (const t of uniqueTexts) {
      const hit = SERVER_I18N_CACHE.get(`${targetLang}::${t}`);
      if (hit) {
        translations[t] = hit;
      } else {
        missing.push(t);
      }
    }

    let provider = 'cache';

    if (missing.length > 0) {
      // Split into chunks of 40 for ultra-fast parallel Gemini translation
      const chunks: string[][] = [];
      for (let i = 0; i < missing.length; i += 40) {
        chunks.push(missing.slice(i, i + 40));
      }

      const geminiResults = await Promise.all(
        chunks.map((ch) => translateBatchGemini(ch, langSpec))
      );

      for (let ci = 0; ci < chunks.length; ci++) {
        const ch = chunks[ci];
        const out = geminiResults[ci];
        if (out && out.length === ch.length) {
          provider = 'gemini';
          for (let i = 0; i < ch.length; i++) {
            const src = ch[i];
            const val = out[i] || src;
            translations[src] = val;
            if (val !== src) setCache(`${targetLang}::${src}`, val);
          }
        } else {
          // Fallback to clients5 -> MyMemory for this chunk
          const fallbackOut = await Promise.all(
            ch.map(async (src) => {
              const c5 = await translateSingleClients5(src, targetLang);
              if (c5) {
                provider = 'clients5';
                return c5;
              }
              const mm = await translateSingleMyMemory(src, targetLang);
              if (mm) {
                provider = 'mymemory';
                return mm;
              }
              return src;
            })
          );
          for (let i = 0; i < ch.length; i++) {
            const src = ch[i];
            const val = fallbackOut[i] || src;
            translations[src] = val;
            if (val !== src) setCache(`${targetLang}::${src}`, val);
          }
        }
      }
    }

    return NextResponse.json(
      { ok: true, targetLang, rtl: Boolean(langSpec.rtl), provider, translations },
      {
        headers: {
          ...CORS_HEADERS,
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Translation failed', translations: {} },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
