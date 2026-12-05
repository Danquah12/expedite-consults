// Real Global Roots Market Live Catalog Adapter (African, Caribbean & International Groceries)
const { filterAndRankProducts } = require('../_lib/search');
const { ORGANIC_MARKET_ITEMS } = require('../_lib/organic-market');
const CATALOG_CACHE_TTL_MS = 30 * 60 * 1000;

let _globalRootsCache = { ts: 0, items: [], subCounts: {} };

const GLOBAL_ROOTS_STORES = [
  {
    id: 'african_dream_foods',
    supplier: 'African Dream Foods',
    url: 'https://africandreamfoods.com/products.json?limit=250',
    defaultRegion: 'african'
  },
  {
    id: 'african_delight_store',
    supplier: 'African Delight Store',
    url: 'https://africandelightstore.com/products.json?limit=250',
    defaultRegion: 'african'
  },
  {
    id: 'all_from_1_supplier',
    supplier: 'All From 1 Supplier',
    url: 'https://allfrom1supplier.com/products.json?limit=250',
    defaultRegion: 'caribbean'
  },
  {
    id: 'mychopchop',
    supplier: 'MyChopChop',
    url: 'https://mychopchop.ca/products.json?limit=250',
    defaultRegion: 'african'
  },
  {
    id: 'bokksu',
    supplier: 'Bokksu Market',
    url: 'https://www.bokksumarket.com/products.json?limit=250',
    defaultRegion: 'asian'
  },
  {
    id: 'diasporaco',
    supplier: 'Diaspora Co.',
    url: 'https://www.diasporaco.com/products.json?limit=250',
    defaultRegion: 'asian'
  },
  {
    id: 'yolele',
    supplier: 'Yolele',
    url: 'https://yolele.com/products.json?limit=250',
    defaultRegion: 'african'
  },
  {
    id: 'loisa',
    supplier: 'Loisa',
    url: 'https://loisa.com/products.json?limit=250',
    defaultRegion: 'caribbean'
  },
  {
    id: 'masienda',
    supplier: 'Masienda',
    url: 'https://masienda.com/products.json?limit=250',
    defaultRegion: 'latin'
  }
];

function stripHtml(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizePublicText(text) {
  return String(text || '')
    .replace(/african\s*dream\s*foods|africandreamfoods\.com/gi, 'Bazaar Global Roots')
    .replace(/african\s*delight\s*store|africandelightstore\.com/gi, 'Bazaar Global Roots')
    .replace(/all\s*from\s*1\s*supplier|allfrom1supplier\.com/gi, 'Bazaar Global Roots')
    .replace(/my\s*chop\s*chop|mychopchop\.ca/gi, 'Bazaar Global Roots')
    .replace(/bokksu\s*market|bokksumarket\.com/gi, 'Bazaar Global Roots')
    .replace(/diaspora\s*co\.?|diasporaco\.com/gi, 'Bazaar Global Roots')
    .replace(/yolele(?:\.com)?/gi, 'Bazaar Global Roots')
    .replace(/loisa(?:\.com)?/gi, 'Bazaar Global Roots')
    .replace(/masienda(?:\.com)?/gi, 'Bazaar Global Roots')
    .replace(/\b(printful|wholesale2b|cjdropshipping|doba|fragrancex|turn\s*14)\b/gi, 'Bazaar')
    .trim();
}

function classifyGlobalRoots(rawProduct, store) {
  const tagsArr = Array.isArray(rawProduct.tags)
    ? rawProduct.tags
    : String(rawProduct.tags || '').split(',').map(s => s.trim()).filter(Boolean);
  const combined = `${rawProduct.title || ''} ${rawProduct.product_type || ''} ${tagsArr.join(' ')} ${stripHtml(rawProduct.body_html || '')}`.toLowerCase();

  const isAfricanMatch = /african|ghana|nigeria|jollof|suya|fufu|egusi|garri|gari|ogbono|plantain|shito|palm|berbere|injera|teff|kenkey|banku|waakye|baobab|moringa|cassava|yam|kuli|chin chin|puff|bissap|sobolo|bonga|stockfish/i.test(combined);
  const isCaribbeanMatch = /caribbean|jamaica|trini|trinidad|jerk|ackee|saltfish|scotch bonnet|sorrel|callaloo|bammy|roti|curry|barfi|guava|tamarind|island|plantain|grace|chief|matouk|walkerg|walkwood/i.test(combined);

  const region = isCaribbeanMatch && !isAfricanMatch
    ? 'caribbean'
    : (isAfricanMatch && !isCaribbeanMatch ? 'african' : store.defaultRegion);

  const isSpices = /spice|seasoning|pepper|curry|suya|berbere|jerk|salt|rub|ginger|turmeric|cinnamon|clove|nutmeg|thyme|chili|chilli|masala|bouillon|maggi|knorr|herb/i.test(combined);
  const isGrains = /flour|rice|grain|fufu|garri|gari|semolina|oat|millet|fonio|sorghum|teff|yam|cassava|beans|lentil|cornmeal|porridge|baking|pasta|noodle|oil|palm oil|dry good|staple|cereal/i.test(combined);
  const isSauces = /sauce|paste|shito|stew|soup|marinade|chutney|ketchup|hot sauce|bbq|peri|piri|tomato|honey|syrup|dressing|condiment|dip|oil/i.test(combined);
  const isSnacks = /snack|sweet|chocolate|cacao|biscuit|cookie|candy|chip|plantain chip|nut|peanut|chin|cake|barfi|bakery|drink|beverage|juice|tea|sorrel|soda|malt|ginger beer|treat/i.test(combined);
  const isHalal = /halal|zabiha|beef|goat|lamb|chicken|meat|poultry|spice|seasoning|rice|tea|oil|date/i.test(combined);
  const isOrganic = /organic|natural|raw|pure|unrefined|wild|herbal|moringa|baobab|shea|cacao|honey|tea|whole/i.test(combined);

  let foodtype = 'grains';
  if (isSpices) foodtype = 'spices';
  else if (isSauces) foodtype = 'sauces';
  else if (isSnacks) foodtype = 'snacks';
  else if (isGrains) foodtype = 'grains';
  else if (isHalal) foodtype = 'halal';
  else if (isOrganic) foodtype = 'organic';

  const subTags = new Set(['all', region]);
  if (isAfricanMatch || store.defaultRegion === 'african') subTags.add('african');
  if (isCaribbeanMatch || store.defaultRegion === 'caribbean') subTags.add('caribbean');
  if (isSpices) subTags.add('spices');
  if (isGrains) subTags.add('grains');
  if (isSauces) subTags.add('sauces');
  if (isSnacks) subTags.add('snacks');
  if (isHalal) subTags.add('halal');
  if (isOrganic) subTags.add('organic');

  return { region, foodtype, sub_tags: [...subTags] };
}

async function fetchStoreCatalog(store) {
  const resp = await fetch(store.url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; BazaarCommerce/1.0)',
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(10000)
  });
  if (!resp.ok) {
    throw new Error(`${store.supplier} HTTP ${resp.status}`);
  }
  const data = await resp.json();
  const rawList = Array.isArray(data.products) ? data.products : [];
  const normalized = [];

  for (const raw of rawList) {
    if (!raw || !raw.title) continue;
    const images = (Array.isArray(raw.images) ? raw.images : [])
      .map(i => (typeof i === 'string' ? i : i?.src))
      .filter(src => typeof src === 'string' && src.startsWith('https://'))
      .slice(0, 8);
    if (!images.length) continue;

    const variants = Array.isArray(raw.variants) ? raw.variants : [];
    const availableVariants = variants.filter(v => v && v.available !== false && parseFloat(v.price || '0') > 0);
    const pricedVariant = availableVariants[0] || variants.find(v => parseFloat(v?.price || '0') > 0);
    if (!pricedVariant) continue;
    const isInStock = availableVariants.length > 0;
    const stockEst = isInStock ? Math.min(50, availableVariants.length * 10) : 0;

    const numericPrice = Number(parseFloat(pricedVariant.price).toFixed(2));
    if (!numericPrice || numericPrice <= 0) continue;

    const compareAt = parseFloat(pricedVariant.compare_at_price || '0') || 0;
    const oldPrice = compareAt > numericPrice ? `$${compareAt.toFixed(2)}` : null;
    const badge = oldPrice ? 'deal' : (images.length > 1 ? 'new' : null);

    const { region, foodtype, sub_tags } = classifyGlobalRoots(raw, store);
    const cleanTitle = sanitizePublicText(raw.title);
    const rawDesc = sanitizePublicText(stripHtml(raw.body_html || '')).slice(0, 420);
    const description = rawDesc || `${cleanTitle} — curated authentic international pantry staple from Bazaar Global Roots.`;
    const sku = String(pricedVariant.sku || `GR-${store.id.slice(0, 3).toUpperCase()}-${raw.id}`);
    const storeOrigin = new URL(store.url).origin;
    const directSourceUrl = raw.handle ? `${storeOrigin}/products/${encodeURIComponent(raw.handle)}` : storeOrigin;

    normalized.push({
      id: `gr_${store.id}_${raw.id}`,
      raw_id: raw.id,
      sku,
      name: cleanTitle,
      title: cleanTitle,
      brand: 'Bazaar Global Roots',
      storefront_brand: 'Bazaar',
      cat: 'pantry',
      category: raw.product_type || 'Global Roots Grocery',
      region,
      foodtype,
      sub_tags,
      img: images[0],
      image: images[0],
      images,
      price: `$${numericPrice.toFixed(2)}`,
      numeric_price: numericPrice,
      old_price: oldPrice,
      wholesale_cost: Number((numericPrice * 0.62).toFixed(2)),
      shipping_est: 5.5,
      badge,
      quantity: stockEst,
      stock: stockEst,
      in_stock: isInStock,
      availability: isInStock ? 'in_stock' : 'out_of_stock',
      variant_count: variants.length || 1,
      supplier: store.supplier,
      platform: 'Bazaar',
      source_url: directSourceUrl,
      description,
      verified_real: true
    });
  }

  return normalized;
}

function interleaveStoreBuckets(buckets) {
  const out = [];
  let idx = 0;
  let added = true;
  while (added) {
    added = false;
    for (const bucket of buckets) {
      if (idx < bucket.length) {
        out.push(bucket[idx]);
        added = true;
      }
    }
    idx++;
  }
  return out;
}

async function getGlobalRootsCatalog() {
  if (_globalRootsCache.items.length && Date.now() - _globalRootsCache.ts < CATALOG_CACHE_TTL_MS) {
    return _globalRootsCache;
  }

  const settled = await Promise.allSettled(GLOBAL_ROOTS_STORES.map(fetchStoreCatalog));
  const organicPantryBucket = ORGANIC_MARKET_ITEMS
    .filter(p => p.cat === 'pantry')
    .map(p => ({ ...p, cat: 'pantry' }));
  const buckets = organicPantryBucket.length ? [organicPantryBucket] : [];
  for (const res of settled) {
    if (res.status === 'fulfilled' && Array.isArray(res.value) && res.value.length) {
      buckets.push(res.value);
    }
  }

  if (!buckets.length) {
    throw new Error('All Global Roots grocery catalog feeds are temporarily unreachable.');
  }

  const interleaved = interleaveStoreBuckets(buckets);
  const subCounts = {
    all: interleaved.length,
    african: 0,
    caribbean: 0,
    spices: 0,
    grains: 0,
    sauces: 0,
    snacks: 0,
    halal: 0,
    organic: 0
  };

  for (const item of interleaved) {
    for (const key of Object.keys(subCounts)) {
      if (key !== 'all' && item.sub_tags.includes(key)) {
        subCounts[key]++;
      }
    }
  }

  _globalRootsCache = { ts: Date.now(), items: interleaved, subCounts };
  return _globalRootsCache;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const page = Math.max(parseInt(req.query?.page || '1', 10) || 1, 1);
      const maxLimit = req.query?.feed === '1' ? 2000 : 48;
      const limit = Math.min(Math.max(parseInt(req.query?.limit || '16', 10) || 16, 1), maxLimit);
      const sub = (req.query?.sub || 'all').trim().toLowerCase();
      const q = (req.query?.q || '').trim().toLowerCase();
      const sortParam = (req.query?.sort || 'id:asc').trim().toLowerCase();

      const catalog = await getGlobalRootsCatalog();
      let pool = catalog.items;

      if (sub && sub !== 'all') {
        pool = pool.filter(p => Array.isArray(p.sub_tags) && p.sub_tags.includes(sub));
      }

      if (q) {
        pool = filterAndRankProducts(pool, q, sortParam);
      }

      if (sortParam === 'price:asc') {
        pool = [...pool].sort((a, b) => (a.numeric_price || 0) - (b.numeric_price || 0));
      } else if (sortParam === 'price:desc') {
        pool = [...pool].sort((a, b) => (b.numeric_price || 0) - (a.numeric_price || 0));
      } else if (sortParam === 'name:asc') {
        pool = [...pool].sort((a, b) => a.name.localeCompare(b.name));
      } else if (sortParam === 'name:desc') {
        pool = [...pool].sort((a, b) => b.name.localeCompare(a.name));
      } else if (sortParam === 'id:desc') {
        pool = [...pool].reverse();
      }

      const total = pool.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      const products = pool.slice(start, start + limit);

      res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
      return res.status(200).json({
        ok: true,
        source: 'Bazaar Global Roots Live Catalog',
        page: safePage,
        limit,
        total,
        total_pages: totalPages,
        total_catalog: catalog.items.length,
        sub_counts: catalog.subCounts,
        count: products.length,
        products
      });
    }

    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message || 'Global Roots adapter error' });
  }
};
