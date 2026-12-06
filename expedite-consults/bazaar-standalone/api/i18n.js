// Global Translation, Live FX Rates & Country Geo-Detection API for Bazaar Standalone

const CACHE = new Map();
const MAX_CACHE = 20000;
let cachedRates = null;
let ratesFetchedAt = 0;

const ECOMMERCE_GLOSSARY = {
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
    watchlist: 'Lista de Observação'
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
    watchlist: 'Favoritos'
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
    watchlist: 'Liste d\'envies'
  },
  de: {
    condition: 'Zustand',
    'brand new': 'Brandneu',
    'open box': 'Geöffnete Verpackung',
    'certified refurbished': 'Zertifiziert Generalüberholt',
    'threads & fits': 'Mode & Bekleidung',
    'the icebox': 'Schmuck & Uhren',
    'the garage': 'Garage & Auto',
    'the arena': 'Sport & Freizeit',
    'home base': 'Haus & Wohnen',
    'homebase': 'Haus & Wohnen',
    'glow up': 'Schönheit & Pflege',
    'bazaar finds': 'Bazaar Fundstücke',
    'bazaar dept': 'Bazaar Kaufhaus',
    'watch & save': 'Ansehen & Sparen',
    'get it fast': 'Schnelle Lieferung',
    'shop all': 'Alle ansehen',
    'sold & shipped by': 'Verkauf & Versand durch',
    'best match': 'Beste Ergebnisse',
    'all departments': 'Alle Abteilungen',
    'current deals': 'Aktuelle Angebote',
    'winter edit': 'Winter-Kollektion',
    'sign in': 'Anmelden',
    cart: 'Warenkorb',
    saved: 'Gespeichert'
  },
  it: {
    condition: 'Condizione',
    'brand new': 'Nuovo',
    'open box': 'Scatola aperta',
    'certified refurbished': 'Ricondizionato Certificato',
    'threads & fits': 'Moda e Abbigliamento',
    'the icebox': 'Gioielli e Orologi',
    'the garage': 'Garage e Auto',
    'the arena': 'Sport e Tempo Libero',
    'home base': 'Casa e Arredo',
    'homebase': 'Casa e Arredo',
    'glow up': 'Bellezza e Cura',
    'bazaar finds': 'Scoperte Bazaar',
    'watch & save': 'Guarda e Risparmia',
    'get it fast': 'Consegna rapida',
    'shop all': 'Vedi Tutto',
    'sold & shipped by': 'Venduto e spedito da',
    'best match': 'Migliore corrispondenza',
    'all departments': 'Tutti i Reparti',
    'current deals': 'Offerte Attuali',
    'winter edit': 'Edizione Invernale',
    'sign in': 'Accedi',
    cart: 'Carrello',
    saved: 'Salvati'
  },
  ar: {
    condition: 'الحالة',
    'brand new': 'جديد تماماً',
    'threads & fits': 'الأزياء والملابس',
    'the icebox': 'المجوهرات والساعات',
    'the garage': 'السيارات والكراج',
    'home base': 'المنزل والديكور',
    'glow up': 'الجمال والعناية',
    'bazaar finds': 'مختارات بازار',
    'watch & save': 'شاهد ووفر',
    'get it fast': 'توصيل سريع',
    'shop all': 'تسوق الكل',
    'all departments': 'جميع الأقسام',
    cart: 'السلة'
  },
  'zh-CN': {
    condition: '成色 / 状态',
    'brand new': '全新',
    'threads & fits': '潮流服饰',
    'the icebox': '珠宝腕表',
    'the garage': '汽车与车库',
    'home base': '家居生活',
    'glow up': '美妆护肤',
    'bazaar finds': 'Bazaar 精选发现',
    'watch & save': '边看边省',
    'get it fast': '极速达',
    'shop all': '查看全部',
    'all departments': '全部商品分类',
    cart: '购物车'
  },
  ja: {
    condition: '商品の状態',
    'brand new': '新品',
    'threads & fits': 'ファッション・アパレル',
    'the icebox': 'ジュエリー＆時計',
    'the garage': 'ガレージ＆カー用品',
    'home base': 'ホーム＆リビング',
    'glow up': 'ビューティー＆ケア',
    'bazaar finds': 'Bazaar 注目アイテム',
    'watch & save': '動画を見て節約',
    'get it fast': 'スピード配送',
    'shop all': 'すべて見る',
    'all departments': 'すべてのカテゴリー',
    cart: 'カート'
  },
  ko: {
    condition: '상품 상태',
    'brand new': '새 상품',
    'threads & fits': '패션 & 의류',
    'the icebox': '주얼리 & 시계',
    'the garage': '차고 & 자동차',
    'home base': '홈 & 리빙',
    'glow up': '뷰티 & 케어',
    'bazaar finds': 'Bazaar 추천 상품',
    'watch & save': '영상 보고 할인받기',
    'get it fast': '빠른 배송',
    'shop all': '전체 보기',
    'all departments': '전체 카테고리',
    cart: '장바구니'
  },
  hi: {
    condition: 'स्थिति',
    'brand new': 'बिल्कुल नया',
    'threads & fits': 'फ़ैशन और कपड़े',
    'the icebox': 'आभूषण और घड़ियाँ',
    'bazaar finds': 'Bazaar ख़ास खोज',
    'watch & save': 'देखें और बचत करें',
    'get it fast': 'तेज़ डिलीवरी',
    'shop all': 'सभी देखें',
    'all departments': 'सभी विभाग',
    cart: 'कार्ट'
  }
};

function getGlossaryHit(text, targetLang) {
  const lc = String(targetLang || '').trim();
  const base = lc.split('-')[0].toLowerCase();
  const dict = ECOMMERCE_GLOSSARY[lc] || ECOMMERCE_GLOSSARY[base];
  if (!dict) return null;
  return dict[String(text || '').trim().toLowerCase()] || null;
}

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
      if (targetLang === 'en' || targetLang.toLowerCase().startsWith('en-') || !rawTexts.length) {
        const passthrough = {};
        for (const t of rawTexts) passthrough[t] = t;
        return res.status(200).json({ ok: true, targetLang, translations: passthrough });
      }
      const unique = Array.from(new Set(rawTexts));
      const translations = {};
      const missing = [];
      for (const t of unique) {
        const glHit = getGlossaryHit(t, targetLang);
        if (glHit) {
          translations[t] = glHit;
          continue;
        }
        const hit = CACHE.get(`v2::${targetLang}::${t}`);
        if (hit) translations[t] = hit;
        else missing.push(t);
      }
      if (missing.length) {
        const hubMap = await translateViaVibeLoopHub(missing, targetLang);
        if (hubMap) {
          for (const src of missing) {
            const val = hubMap[src] || src;
            translations[src] = val;
            if (val !== src) putCache(`v2::${targetLang}::${src}`, val);
          }
        } else {
          const vals = await Promise.all(missing.map((s) => translateSingleFallback(s, targetLang)));
          for (let i = 0; i < missing.length; i++) {
            translations[missing[i]] = vals[i] || missing[i];
            if (vals[i] && vals[i] !== missing[i]) putCache(`v2::${targetLang}::${missing[i]}`, vals[i]);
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
