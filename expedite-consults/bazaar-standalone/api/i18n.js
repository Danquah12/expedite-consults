// Global Translation, Live FX Rates & Country Geo-Detection API for Bazaar Standalone

const CACHE = new Map();
const MAX_CACHE = 20000;
let cachedRates = null;
let ratesFetchedAt = 0;

const FALLBACK_RATES = {
  USD: 1, EUR: 0.92, GBP: 0.79, GHS: 11.9, NGN: 1370, CAD: 1.38, AUD: 1.54, NZD: 1.68,
  JPY: 160, CNY: 7.25, HKD: 7.8, TWD: 32.5, KRW: 1390, INR: 84.5, PKR: 278, BDT: 119.5,
  BRL: 5.75, MXN: 20.1, ARS: 1010, COP: 4350, CLP: 970, PEN: 3.76, ZAR: 18.1, KES: 129,
  TZS: 2650, UGX: 3680, RWF: 1370, ETB: 124, EGP: 49.5, MAD: 9.95, XOF: 605, XAF: 605,
  AED: 3.67, SAR: 3.75, QAR: 3.64, KWD: 0.31, BHD: 0.38, OMR: 0.38, JOD: 0.71, ILS: 3.7,
  TRY: 34.5, CHF: 0.88, SEK: 10.7, NOK: 11.0, DKK: 6.88, PLN: 4.02, CZK: 23.4, HUF: 382,
  RON: 4.6, BGN: 1.8, UAH: 41.5, RUB: 98, SGD: 1.34, MYR: 4.45, IDR: 15850, THB: 34.6,
  VND: 25400, PHP: 58.6, JMD: 158, TTD: 6.78, DOP: 60.3, HTG: 131, XCD: 2.7, ZMW: 27.5,
};

function putCache(k, v) {
  if (CACHE.size > MAX_CACHE) {
    let n = 0;
    for (const key of CACHE.keys()) {
      CACHE.delete(key);
      if (++n >= 3000) break;
    }
  }
  CACHE.set(k, v);
}

async function translateViaVibeLoopHub(items, tl) {
  try {
    const r = await fetch('https://noctis.social/api/v1/i18n/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetLang: tl, texts: items }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) return null;
    const d = await r.json();
    if (d?.ok && d?.translations && typeof d.translations === 'object') {
      return d.translations;
    }
  } catch {}
  return null;
}

async function translateSingleFallback(text, tl) {
  try {
    const u = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(text)}`;
    const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(6000) });
    if (r.ok) {
      const d = await r.json();
      if (Array.isArray(d) && typeof d[0] === 'string' && d[0].trim()) return d[0].trim();
    }
  } catch {}
  try {
    const u2 = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${encodeURIComponent(tl)}`;
    const r2 = await fetch(u2, { signal: AbortSignal.timeout(6000) });
    if (r2.ok) {
      const d2 = await r2.json();
      const out = String(d2?.responseData?.translatedText || '').trim();
      if (out && !out.toUpperCase().includes('MYMEMORY WARNING')) return out;
    }
  } catch {}
  return text;
}

async function getRates() {
  if (cachedRates && Date.now() - ratesFetchedAt < 6 * 3600 * 1000) return { rates: cachedRates, live: true };
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(5000) });
    if (r.ok) {
      const d = await r.json();
      if (d?.rates) {
        cachedRates = { ...FALLBACK_RATES, ...d.rates };
        ratesFetchedAt = Date.now();
        return { rates: cachedRates, live: true };
      }
    }
  } catch {}
  return { rates: cachedRates || FALLBACK_RATES, live: Boolean(cachedRates) };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const { rates, live } = await getRates();
    const detectedCountry = String(
      req.headers['x-vercel-ip-country'] || req.headers['cf-ipcountry'] || 'US'
    ).toUpperCase();
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).json({ ok: true, live, detectedCountry, rates });
  }

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const targetLang = String(body.targetLang || 'en').trim();
      const rawTexts = Array.isArray(body.texts)
        ? body.texts.map((t) => String(t ?? '').trim()).filter((t) => t.length > 0 && t.length <= 420).slice(0, 80)
        : [];
      if (targetLang === 'en' || !rawTexts.length) {
        const passthrough = {};
        for (const t of rawTexts) passthrough[t] = t;
        return res.status(200).json({ ok: true, targetLang, translations: passthrough });
      }
      const unique = Array.from(new Set(rawTexts));
      const translations = {};
      const missing = [];
      for (const t of unique) {
        const hit = CACHE.get(`${targetLang}::${t}`);
        if (hit) translations[t] = hit;
        else missing.push(t);
      }
      if (missing.length) {
        const hubMap = await translateViaVibeLoopHub(missing, targetLang);
        if (hubMap) {
          for (const src of missing) {
            const val = hubMap[src] || src;
            translations[src] = val;
            if (val !== src) putCache(`${targetLang}::${src}`, val);
          }
        } else {
          const vals = await Promise.all(missing.map((s) => translateSingleFallback(s, targetLang)));
          for (let i = 0; i < missing.length; i++) {
            translations[missing[i]] = vals[i] || missing[i];
            if (vals[i] && vals[i] !== missing[i]) putCache(`${targetLang}::${missing[i]}`, vals[i]);
          }
        }
      }
      return res.status(200).json({ ok: true, targetLang, translations });
    } catch (e) {
      return res.status(500).json({ ok: false, error: e?.message || 'Translate error', translations: {} });
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
};
