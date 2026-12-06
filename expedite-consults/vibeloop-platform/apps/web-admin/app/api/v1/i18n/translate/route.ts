import { NextRequest, NextResponse } from 'next/server';
import { resolveLanguage, type LanguageSpec } from '@/lib/global-localization';

const SERVER_I18N_CACHE = new Map<string, string>();
const MAX_CACHE_ENTRIES = 30000;

const ECOMMERCE_GLOSSARY: Record<string, Record<string, string>> = {
  pt: {
    condition: 'Condição',
    'brand new': 'Novo em folha',
    'open box': 'Caixa aberta',
    'certified refurbished': 'Recondicionado Certificado',
    'threads & fits': 'Moda e Roupas',
    'the icebox': 'Joias e Relógios',
    'the garage': 'Automotivo e Garagem',
    'the arena': 'Esportes e Lazer',
    'the vault': 'Colecionáveis e Vault',
    'home base': 'Casa e Decoração',
    'homebase': 'Casa e Decoração',
    'glow up': 'Beleza e Cuidados',
    'sound & motion': 'Áudio e Movimento',
    'bazaar finds': 'Achados Bazaar',
    'bazaar dept': 'Bazaar Departamentos',
    'bazaar live': 'Bazaar Ao Vivo',
    'bazaar eat': 'Bazaar Eat',
    'global roots': 'Global Roots',
    'vitalroot': 'VitalRoot',
    'techvault': 'TechVault',
    'watch & save': 'Assista e Economize',
    'get it fast': 'Entrega rápida',
    'shop all': 'Ver Tudo',
    'pickup — ready tomorrow': 'Retirada — Pronto amanhã',
    'shipping — free delivery': 'Envio — Frete Grátis',
    'sold & shipped by': 'Vendido e entregue por',
    'best match': 'Melhor correspondência',
    'on sale': 'Em oferta',
    'for sale': 'À venda',
    'all departments': 'Todos os Departamentos',
    'current deals': 'Ofertas Atuais',
    'winter edit': 'Edição de Inverno',
    'sign in': 'Entrar',
    'sign out': 'Sair',
    cart: 'Carrinho',
    saved: 'Salvos',
    watchlist: 'Lista de Observação',
  },
  es: {
    condition: 'Condición',
    'brand new': 'Nuevo',
    'open box': 'Caja abierta',
    'certified refurbished': 'Reacondicionado Certificado',
    'threads & fits': 'Moda y Ropa',
    'the icebox': 'Joyería y Relojes',
    'the garage': 'Garaje y Auto',
    'the arena': 'Deportes y Arena',
    'the vault': 'Coleccionables y Bóveda',
    'home base': 'Hogar y Decoración',
    'homebase': 'Hogar y Decoración',
    'glow up': 'Belleza y Cuidado',
    'sound & motion': 'Audio y Movimiento',
    'bazaar finds': 'Hallazgos Bazaar',
    'bazaar dept': 'Bazaar Departamentos',
    'bazaar live': 'Bazaar en Vivo',
    'bazaar eat': 'Bazaar Eat',
    'global roots': 'Global Roots',
    'vitalroot': 'VitalRoot',
    'techvault': 'TechVault',
    'watch & save': 'Mira y Ahorra',
    'get it fast': 'Recíbelo rápido',
    'shop all': 'Ver Todo',
    'pickup — ready tomorrow': 'Retiro — Listo mañana',
    'shipping — free delivery': 'Envío — Entrega Gratis',
    'sold & shipped by': 'Vendido y enviado por',
    'best match': 'Mejor coincidencia',
    'on sale': 'En oferta',
    'for sale': 'En venta',
    'all departments': 'Todos los Departamentos',
    'current deals': 'Ofertas Actuales',
    'winter edit': 'Edición de Invierno',
    'sign in': 'Iniciar sesión',
    'sign out': 'Cerrar sesión',
    cart: 'Carrito',
    saved: 'Guardados',
    watchlist: 'Favoritos',
  },
  fr: {
    condition: 'État',
    'brand new': 'Neuf',
    'open box': 'Boîte ouverte',
    'certified refurbished': 'Reconditionné Certifié',
    'threads & fits': 'Mode et Vêtements',
    'the icebox': 'Bijoux et Montres',
    'the garage': 'Garage et Auto',
    'the arena': 'Sports et Loisirs',
    'the vault': 'Coffre et Collections',
    'home base': 'Maison et Déco',
    'homebase': 'Maison et Déco',
    'glow up': 'Beauté et Soins',
    'sound & motion': 'Audio et Mouvement',
    'bazaar finds': 'Trouvailles Bazaar',
    'bazaar dept': 'Bazaar Grands Magasins',
    'bazaar live': 'Bazaar en Direct',
    'bazaar eat': 'Bazaar Eat',
    'global roots': 'Global Roots',
    'vitalroot': 'VitalRoot',
    'techvault': 'TechVault',
    'watch & save': 'Regarder & Économiser',
    'get it fast': 'Livraison rapide',
    'shop all': 'Tout voir',
    'pickup — ready tomorrow': 'Retrait — Prêt demain',
    'shipping — free delivery': 'Livraison — Gratuite',
    'sold & shipped by': 'Vendu et expédié par',
    'best match': 'Pertinence',
    'on sale': 'En promotion',
    'for sale': 'À vendre',
    'all departments': 'Tous les Rayons',
    'current deals': 'Offres du moment',
    'winter edit': 'Collection Hiver',
    'sign in': 'Connexion',
    'sign out': 'Déconnexion',
    cart: 'Panier',
    saved: 'Enregistrés',
    watchlist: 'Liste d\'envies',
  },
  de: {
    condition: 'Zustand',
    'brand new': 'Brandneu',
    'threads & fits': 'Mode & Bekleidung',
    'the icebox': 'Schmuck & Uhren',
    'bazaar finds': 'Bazaar Fundstücke',
    'watch & save': 'Ansehen & Sparen',
    'get it fast': 'Schnelle Lieferung',
    'all departments': 'Alle Abteilungen',
    cart: 'Warenkorb',
  },
  it: {
    condition: 'Condizione',
    'brand new': 'Nuovo',
    'threads & fits': 'Moda e Abbigliamento',
    'the icebox': 'Gioielli e Orologi',
    'bazaar finds': 'Scoperte Bazaar',
    'watch & save': 'Guarda e Risparmia',
    'get it fast': 'Consegna rapida',
    'all departments': 'Tutti i Reparti',
    cart: 'Carrello',
  },
  ar: {
    condition: 'الحالة',
    'threads & fits': 'الأزياء والملابس',
    'the icebox': 'المجوهرات والساعات',
    'bazaar finds': 'مختارات بازار',
    'watch & save': 'شاهد ووفر',
    'get it fast': 'توصيل سريع',
    'all departments': 'جميع الأقسام',
    cart: 'السلة',
  },
  'zh-CN': {
    condition: '成色 / 状态',
    'threads & fits': '潮流服饰',
    'the icebox': '珠宝腕表',
    'bazaar finds': 'Bazaar 精选发现',
    'watch & save': '边看边省',
    'get it fast': '极速达',
    'all departments': '全部商品分类',
    cart: '购物车',
  },
  ja: {
    condition: '商品の状態',
    'threads & fits': 'ファッション・アパレル',
    'the icebox': 'ジュエリー＆時計',
    'bazaar finds': 'Bazaar 注目アイテム',
    'watch & save': '動画を見て節約',
    'get it fast': 'スピード配送',
    'all departments': 'すべてのカテゴリー',
    cart: 'カート',
  },
  ko: {
    condition: '상품 상태',
    'threads & fits': '패션 & 의류',
    'the icebox': '주얼리 & 시계',
    'bazaar finds': 'Bazaar 추천 상품',
    'watch & save': '영상 보고 할인받기',
    'get it fast': '빠른 배송',
    'all departments': '전체 카테고리',
    cart: '장바구니',
  },
};

function getGlossaryHit(text: string, targetLang: string): string | null {
  const base = String(targetLang || '').split('-')[0].toLowerCase();
  const dict = ECOMMERCE_GLOSSARY[targetLang] || ECOMMERCE_GLOSSARY[base];
  if (!dict) return null;
  return dict[String(text || '').trim().toLowerCase()] || null;
}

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
    `E-Commerce Context Rules (CRITICAL):\n` +
    `1. This is an e-commerce retail marketplace (NOT medical): 'Condition' ALWAYS means item condition (New/Open Box/Refurbished — e.g. Portuguese 'Condição', Spanish 'Condición', French 'État'), NEVER illness/disease ('Doença').\n` +
    `2. 'Threads & Fits' means fashion/clothing apparel (NEVER screw threads). 'The Icebox' means jewelry & watches (NEVER ice chest). 'Watch & Save' means watch videos & save money (NEVER save a file). 'The Garage' means auto & garage gear. 'HomeBase' means home goods.\n` +
    `3. Preserve brand names (VibeLoop, Bazaar, Bazaar Live, Bazaar Dept, Bazaar Eat, Global Roots, VitalRoot, TechVault, VL), emojis, arrows (→), @handles, and any 6-digit price tokens like 880900 unchanged.\n` +
    `4. Return ONLY a JSON array of strings of the EXACT same length (${items.length}) in the exact same order.\n\n` +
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
      const glHit = getGlossaryHit(t, targetLang);
      if (glHit) {
        translations[t] = glHit;
        continue;
      }
      const hit = SERVER_I18N_CACHE.get(`v2::${targetLang}::${t}`);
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
            if (val !== src) setCache(`v2::${targetLang}::${src}`, val);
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
            if (val !== src) setCache(`v2::${targetLang}::${src}`, val);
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
