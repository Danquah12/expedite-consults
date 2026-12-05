// Real VitalRoot Market Live Catalog Adapter (Honey Blends, Herbal Energy, Supplements, Teas & Tonics, Oils & Extracts)
const { filterAndRankProducts } = require('../_lib/search');
const { ORGANIC_MARKET_ITEMS } = require('../_lib/organic-market');
const CATALOG_CACHE_TTL_MS = 30 * 60 * 1000;

let _vitalRootCache = { ts: 0, items: [], subCounts: {} };

const VITAL_ROOT_STORES = [
  {
    id: 'wedderspoon',
    supplier: 'Wedderspoon',
    url: 'https://wedderspoon.com/products.json?limit=250',
    defaultSub: 'honey'
  },
  {
    id: 'beekeepers_naturals',
    supplier: "Beekeeper's Naturals",
    url: 'https://beekeepersnaturals.com/products.json?limit=250',
    defaultSub: 'honey'
  },
  {
    id: 'gaia_herbs',
    supplier: 'Gaia Herbs',
    url: 'https://www.gaiaherbs.com/products.json?limit=250',
    defaultSub: 'supplements'
  },
  {
    id: 'traditional_medicinals',
    supplier: 'Traditional Medicinals',
    url: 'https://www.traditionalmedicinals.com/products.json?limit=250',
    defaultSub: 'teas'
  },
  {
    id: 'banyan_botanicals',
    supplier: 'Banyan Botanicals',
    url: 'https://www.banyanbotanicals.com/products.json?limit=250',
    defaultSub: 'oils'
  },
  {
    id: 'whole_harmony',
    supplier: 'Whole Harmony',
    url: 'https://wholeharmony.com/products.json?limit=250',
    defaultSub: 'teas'
  },
  {
    id: 'kulikuli',
    supplier: 'Kuli Kuli',
    url: 'https://www.kulikulifoods.com/products.json?limit=250',
    defaultSub: 'herbal'
  }
];

const NON_WELLNESS_RE = /gift card|carbon offset|shipping protection|route package|merch|tote bag|\bhat\b|\bcap\b|t-shirt|\bshirt\b|hoodie|apron|ebook|e-book|digital download|mws_fee/i;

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
    .replace(/wedderspoon(?:\.com)?/gi, 'Bazaar VitalRoot')
    .replace(/beekeeper'?s\s*naturals|beekeepersnaturals(?:\.com)?/gi, 'Bazaar VitalRoot')
    .replace(/gaia\s*herbs|gaiaherbs(?:\.com)?/gi, 'Bazaar VitalRoot')
    .replace(/traditional\s*medicinals|traditionalmedicinals(?:\.com)?/gi, 'Bazaar VitalRoot')
    .replace(/banyan\s*botanicals|banyanbotanicals(?:\.com)?/gi, 'Bazaar VitalRoot')
    .replace(/whole\s*harmony|wholeharmony(?:\.com)?/gi, 'Bazaar VitalRoot')
    .replace(/kuli\s*kuli|kulikulifoods(?:\.com)?/gi, 'Bazaar VitalRoot')
    .replace(/\b(printful|wholesale2b|cjdropshipping|doba|fragrancex|turn\s*14)\b/gi, 'Bazaar')
    .trim();
}

function classifyVitalRoot(rawProduct, store) {
  const tagsArr = Array.isArray(rawProduct.tags)
    ? rawProduct.tags
    : String(rawProduct.tags || '').split(',').map(s => s.trim()).filter(Boolean);
  const combined = `${rawProduct.title || ''} ${rawProduct.product_type || ''} ${tagsArr.join(' ')} ${stripHtml(rawProduct.body_html || '')}`.toLowerCase();

  const isHoney = /honey|manuka|mānuka|propolis|royal jelly|bee pollen|hive|nectar|beeswax/i.test(combined) ||
    store.id === 'wedderspoon' ||
    (store.id === 'beekeepers_naturals' && /honey|bee|hive|propolis|royal/i.test(combined));

  const isHerbal = /energy|vitality|adaptogen|ashwagandha|ginseng|maca|rhodiola|cordyceps|shilajit|sea moss|moringa|stamina|focus|brain|adrenal|lion'?s mane|reishi|chaga|tulsi|holy basil|bacopa|brahmi|herbal/i.test(combined);

  const isSupplements = /supplement|capsule|tablet|gumm|phyto-cap|powder|lozenge|vitamin|mineral|immune|immunity|probiotic|digest|gut|sleep|stress|calm|joint|detox|syrup|throat spray|wellness/i.test(combined) ||
    store.id === 'gaia_herbs';

  const isTeas = /tea|tonic|elixir|infusion|chai|chamomile|peppermint|hibiscus|ginger tea|fire cider|beverage|drink|latte|matcha|cider|brew|tisane/i.test(combined) ||
    store.id === 'traditional_medicinals';

  const isOils = /oil|extract|tincture|drop|essential oil|black seed|castor|sesame|massage oil|herbal oil|nasya|balm|salve|concentrate|liquid extract|bitters/i.test(combined);

  let vitaltype = store.defaultSub || 'supplements';
  if (isHoney) vitaltype = 'honey';
  else if (isOils) vitaltype = 'oils';
  else if (isTeas) vitaltype = 'teas';
  else if (isHerbal) vitaltype = 'herbal';
  else if (isSupplements) vitaltype = 'supplements';

  const subTags = new Set(['all', vitaltype]);
  if (isHoney) subTags.add('honey');
  if (isHerbal) subTags.add('herbal');
  if (isSupplements) subTags.add('supplements');
  if (isTeas) subTags.add('teas');
  if (isOils) subTags.add('oils');

  return { vitaltype, sub_tags: [...subTags] };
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
    if (NON_WELLNESS_RE.test(`${raw.title || ''} ${raw.product_type || ''}`)) continue;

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

    const { vitaltype, sub_tags } = classifyVitalRoot(raw, store);
    const cleanTitle = sanitizePublicText(raw.title);
    const rawDesc = sanitizePublicText(stripHtml(raw.body_html || '')).slice(0, 420);
    const description = rawDesc || `${cleanTitle} — curated natural wellness formula from Bazaar VitalRoot.`;
    const sku = String(pricedVariant.sku || `VR-${store.id.slice(0, 3).toUpperCase()}-${raw.id}`);
    const storeOrigin = new URL(store.url).origin;
    const directSourceUrl = raw.handle ? `${storeOrigin}/products/${encodeURIComponent(raw.handle)}` : storeOrigin;

    normalized.push({
      id: `vr_${store.id}_${raw.id}`,
      raw_id: raw.id,
      sku,
      name: cleanTitle,
      title: cleanTitle,
      brand: 'Bazaar VitalRoot',
      storefront_brand: 'Bazaar',
      cat: 'vitalroot',
      category: sanitizePublicText(raw.product_type || '') || 'VitalRoot Natural Wellness',
      vitaltype,
      sub_tags,
      img: images[0],
      image: images[0],
      images,
      price: `$${numericPrice.toFixed(2)}`,
      numeric_price: numericPrice,
      old_price: oldPrice,
      wholesale_cost: Number((numericPrice * 0.58).toFixed(2)),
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

async function getVitalRootCatalog() {
  if (_vitalRootCache.items.length && Date.now() - _vitalRootCache.ts < CATALOG_CACHE_TTL_MS) {
    return _vitalRootCache;
  }

  const settled = await Promise.allSettled(VITAL_ROOT_STORES.map(fetchStoreCatalog));
  const organicVitalBucket = ORGANIC_MARKET_ITEMS
    .filter(p => p.cat === 'vitalroot' || p.organic_dept === 'beauty')
    .map(p => ({ ...p, cat: 'vitalroot' }));
  const buckets = organicVitalBucket.length ? [organicVitalBucket] : [];
  for (const res of settled) {
    if (res.status === 'fulfilled' && Array.isArray(res.value) && res.value.length) {
      buckets.push(res.value);
    }
  }

  if (!buckets.length) {
    throw new Error('All VitalRoot wellness catalog feeds are temporarily unreachable.');
  }

  const interleaved = interleaveStoreBuckets(buckets);
  const subCounts = {
    all: interleaved.length,
    honey: 0,
    herbal: 0,
    supplements: 0,
    teas: 0,
    oils: 0
  };

  for (const item of interleaved) {
    for (const key of Object.keys(subCounts)) {
      if (key !== 'all' && item.sub_tags.includes(key)) {
        subCounts[key]++;
      }
    }
  }

  _vitalRootCache = { ts: Date.now(), items: interleaved, subCounts };
  return _vitalRootCache;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const mode = (req.query?.mode || '').trim().toLowerCase();
      const page = Math.max(parseInt(req.query?.page || '1', 10) || 1, 1);
      const maxLimit = req.query?.feed === '1' ? 1000 : 60;
      const limit = Math.min(Math.max(parseInt(req.query?.limit || '16', 10) || 16, 1), maxLimit);
      const sub = (req.query?.sub || 'all').trim().toLowerCase();
      const q = (req.query?.q || '').trim().toLowerCase();
      const sortParam = (req.query?.sort || 'id:asc').trim().toLowerCase();

      if (mode === 'organic') {
        const deptCounts = { all: ORGANIC_MARKET_ITEMS.length };
        for (const it of ORGANIC_MARKET_ITEMS) {
          const d = it.organic_dept || 'flyer';
          deptCounts[d] = (deptCounts[d] || 0) + 1;
        }
        let orgPool = ORGANIC_MARKET_ITEMS.map(p => ({ ...p, cat: 'organic' }));
        if (sub && sub !== 'all') {
          orgPool = orgPool.filter(p => p.organic_dept === sub || (Array.isArray(p.sub_tags) && p.sub_tags.includes(sub)));
        }
        if (q) {
          orgPool = filterAndRankProducts(orgPool, q, sortParam);
        }
        if (sortParam === 'price:asc') orgPool = [...orgPool].sort((a, b) => (a.numeric_price || 0) - (b.numeric_price || 0));
        else if (sortParam === 'price:desc') orgPool = [...orgPool].sort((a, b) => (b.numeric_price || 0) - (a.numeric_price || 0));
        else if (sortParam === 'name:asc') orgPool = [...orgPool].sort((a, b) => a.name.localeCompare(b.name));
        else if (sortParam === 'name:desc') orgPool = [...orgPool].sort((a, b) => b.name.localeCompare(a.name));
        else if (sortParam === 'id:desc') orgPool = [...orgPool].reverse();

        const totalOrg = orgPool.length;
        const totalOrgPages = Math.max(1, Math.ceil(totalOrg / limit));
        const safeOrgPage = Math.min(page, totalOrgPages);
        const startOrg = (safeOrgPage - 1) * limit;
        const orgProducts = orgPool.slice(startOrg, startOrg + limit);
        res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
        return res.status(200).json({
          ok: true,
          source: 'Bazaar Certified Organic Market (250+ Banned Ingredients)',
          page: safeOrgPage,
          limit,
          total: totalOrg,
          total_pages: totalOrgPages,
          total_catalog: ORGANIC_MARKET_ITEMS.length,
          sub_counts: deptCounts,
          count: orgProducts.length,
          products: orgProducts
        });
      }

      const catalog = await getVitalRootCatalog();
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
        source: 'Bazaar VitalRoot Live Catalog',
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
    return res.status(500).json({ ok: false, message: err.message || 'VitalRoot adapter error' });
  }
};
