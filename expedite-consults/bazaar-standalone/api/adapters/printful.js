// Real Printful Live Catalog (All 588 Products Paginated + Multi-Angle Product Detail) & Store Adapter
const { filterAndRankProducts } = require('../_lib/search');
const BASE_CACHE_TTL_MS = 30 * 60 * 1000;
const PRICE_CACHE_TTL_MS = 60 * 60 * 1000;

let _baseListCache = { ts: 0, items: [], categoryCounts: {} };
const _variantPriceCache = new Map();
const _detailCache = new Map();

function mapPrintfulCat(typeStr, titleStr) {
  const s = `${typeStr || ''} ${titleStr || ''}`.toLowerCase();
  if (/phone case|laptop|mouse pad|airpod|tech accessory|charger|iphone|samsung|macbook|tablet sleeve/.test(s)) return 'tech';
  if (/car magnet|vanity plate|license plate|utility backpack|utility crossbody|trucker cap|travel mug|stainless steel travel|vacuum insulated|metal sign|die-cut magnet|bumper/.test(s)) return 'garage';
  if (!/\bpet\b/.test(s) && /scrunchie|headband|makeup|cosmetic|toiletry|wash bag|accessory pouch|bath mat|hand towel|beach towel|spa|flip flop|hair/.test(s)) return 'beauty';
  if (/jewelry|necklace|bracelet|earring|ring|watch|sunglass|pin|enamel|charm/.test(s)) return 'icebox';
  if (/mug|pillow|blanket|poster|canvas|wall|towel|apron|coaster|ornament|candle|home|decor|rug|flag|cup|glass|\b(?:bath |door |yoga |desk |mouse )?mat\b/.test(s)) return 'home';
  if (/water bottle|tumbler|sport|duffel|gym|yoga|legging|bikini|swim|jersey|athletic|performance|soccer|football|baseball|basketball|golf/.test(s)) return 'arena';
  if (/sticker|notebook|journal|patch|magnet|greeting|postcard|bookmark|keychain|luggage|art print|framed|puzzle/.test(s)) return 'vault';
  return 'threads';
}

function computeCompliantRetailPrice(wholesaleCost, shippingEst = 5.5, targetMarginPct = 24) {
  const cost = Number(wholesaleCost) || 0;
  const denom = 1 - 0.18 - targetMarginPct / 100; // 15% eBay + 3% ad + target margin
  if (cost <= 0 || denom <= 0.05) return 0;
  const raw = (cost + shippingEst + 0.4) / denom;
  return Number((Math.ceil(raw) - 0.01).toFixed(2));
}

function computeDirectHolidayPrice(wholesaleCost, shippingEst = 5.5, targetMarginPct = 20) {
  const cost = Number(wholesaleCost) || 0;
  const denom = 1 - 0.029 - targetMarginPct / 100; // Stripe 2.9% fee + guaranteed net margin
  if (cost <= 0 || denom <= 0.05) return 0;
  const raw = (cost + shippingEst + 0.30) / denom;
  return Number((Math.ceil(raw) - 0.01).toFixed(2));
}

function scrubBrandCopy(text, fallback = '') {
  return String(text || fallback || '').replace(/printful/gi, 'Bazaar');
}

function mapViewableSides(files) {
  if (!Array.isArray(files) || !files.length) return ['Main Studio View', 'Exterior Detail'];
  const sides = [];
  const add = (label) => { if (label && !sides.includes(label)) sides.push(label); };
  for (const f of files) {
    const t = `${f.type || ''} ${f.title || ''}`.toLowerCase();
    if (/front/.test(t)) add('Front');
    else if (/back/.test(t)) add('Back');
    else if (/sleeve_left|wrist_left|left/.test(t)) add('Left Side');
    else if (/sleeve_right|wrist_right|right/.test(t)) add('Right Side');
    else if (/label_inside|inside/.test(t)) add('Inside');
    else if (/label_outside|outside/.test(t)) add('Outside');
    else if (/default|all/.test(t)) add('Full Exterior / Wrap');
  }
  return sides.length ? sides : ['Front', 'Exterior Detail'];
}

async function fetchJson(url, opts = {}) {
  const r = await fetch(url, {
    ...opts,
    headers: {
      'User-Agent': 'BazaarCommerce/1.0',
      ...(opts.headers || {})
    },
    signal: AbortSignal.timeout(12000)
  });
  const text = await r.text();
  let json = {};
  try { json = JSON.parse(text); } catch (_) { json = { raw: text.slice(0, 300) }; }
  return { ok: r.ok, status: r.status, json };
}

async function getProductMultiAngleDetail(rawId) {
  const key = String(rawId || '').replace(/^pf_live_/i, '').trim();
  if (!key) return null;
  const cached = _detailCache.get(key);
  if (cached && Date.now() - cached.ts < PRICE_CACHE_TTL_MS) return cached.data;

  const det = await fetchJson(`https://api.printful.com/products/${encodeURIComponent(key)}`);
  if (!det.ok || !det.json?.result?.product) return null;

  const p = det.json.result.product;
  const variants = Array.isArray(det.json.result.variants) ? det.json.result.variants : [];
  const inStock = variants.filter(v => v.in_stock !== false && parseFloat(v.price) > 0);
  const pricePool = inStock.length ? inStock : variants.filter(v => parseFloat(v.price) > 0);
  const costs = pricePool.map(v => parseFloat(v.price)).filter(n => !Number.isNaN(n) && n > 0);
  const minCost = costs.length ? Number(Math.min(...costs).toFixed(2)) : null;

  // Build unique color swatches (max 18) & multi-angle/variant gallery (max 16)
  const seenUrls = new Set();
  const gallery = [];
  const pushImg = (url, label, color, colorCode, size, retail) => {
    if (!url || !url.startsWith('http') || seenUrls.has(url) || gallery.length >= 16) return;
    seenUrls.add(url);
    gallery.push({
      url,
      label: label || color || 'Alternate View',
      color: color || '',
      color_code: colorCode || '',
      size: size || '',
      retail_price: retail || null
    });
  };

  const msrpRetail = minCost ? computeCompliantRetailPrice(minCost, 5.5, 24) : null;
  const baseRetail = minCost ? computeDirectHolidayPrice(minCost, 5.5, 20) : null;
  pushImg(p.image, 'Main Studio View', '', '', '', baseRetail);

  const colorMap = new Map();
  const sizeSet = new Set();
  const orderedSizes = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', 'One size'];

  // First pass: one hero photo per distinct color
  for (const v of variants) {
    if (v.size) sizeSet.add(String(v.size).trim());
    const cName = (v.color || '').trim();
    const vCost = parseFloat(v.price);
    const vRetail = !Number.isNaN(vCost) && vCost > 0 ? computeDirectHolidayPrice(vCost, 5.5, 20) : baseRetail;
    if (cName && !colorMap.has(cName) && colorMap.size < 18) {
      colorMap.set(cName, {
        color: cName,
        color_code: v.color_code || '#6b655e',
        image: v.image || p.image,
        wholesale_cost: !Number.isNaN(vCost) ? vCost : minCost,
        retail_price: vRetail
      });
      if (v.image) {
        pushImg(v.image, cName + ' View', cName, v.color_code || '', v.size || '', vRetail);
      }
    }
  }

  // Second pass: add any remaining unique variant photos (different angles / styles / sizes)
  for (const v of variants) {
    if (gallery.length >= 16) break;
    const vCost = parseFloat(v.price);
    const vRetail = !Number.isNaN(vCost) && vCost > 0 ? computeDirectHolidayPrice(vCost, 5.5, 20) : baseRetail;
    if (v.image) {
      const lbl = [v.color, v.size].filter(Boolean).join(' · ') || 'Detail View';
      pushImg(v.image, lbl, v.color || '', v.color_code || '', v.size || '', vRetail);
    }
  }

  const sizes = [...sizeSet].sort((a, b) => {
    const ia = orderedSizes.indexOf(a);
    const ib = orderedSizes.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  const discountPct = (msrpRetail && baseRetail && msrpRetail > baseRetail)
    ? Math.round(((msrpRetail - baseRetail) / msrpRetail) * 100)
    : 20;

  const data = {
    ok: true,
    id: `pf_live_${p.id}`,
    raw_id: p.id,
    name: p.title || p.model || `Product #${p.id}`,
    brand: p.brand && !/printful/i.test(p.brand) ? p.brand : 'Bazaar',
    storefront_brand: 'Bazaar',
    category: p.type_name || p.type || '',
    description: scrubBrandCopy(p.description, p.title).slice(0, 800),
    origin_country: p.origin_country || '',
    avg_fulfillment_time: p.avg_fulfillment_time || null,
    dimensions: p.dimensions || null,
    wholesale_cost: minCost,
    retail_price: baseRetail,
    ebay_list_price: msrpRetail,
    old_price: (msrpRetail && baseRetail && msrpRetail > baseRetail) ? `$${msrpRetail.toFixed(2)}` : (baseRetail ? `$${(baseRetail * 1.25).toFixed(2)}` : null),
    discount_pct: discountPct,
    viewable_sides: mapViewableSides(p.files),
    colors: [...colorMap.values()],
    sizes: sizes.slice(0, 12),
    gallery
  };

  _detailCache.set(key, { ts: Date.now(), data });
  return data;
}

async function getBasePrintfulCatalog() {
  if (_baseListCache.items.length && Date.now() - _baseListCache.ts < BASE_CACHE_TTL_MS) {
    return _baseListCache;
  }
  const listRes = await fetchJson('https://api.printful.com/products');
  if (!listRes.ok || !Array.isArray(listRes.json.result)) {
    throw new Error(listRes.json?.error?.message || `Printful API HTTP ${listRes.status}`);
  }
  const active = listRes.json.result.filter(p => p && p.image && p.image.startsWith('https://') && !p.is_discontinued);
  const counts = { threads: 0, home: 0, tech: 0, arena: 0, vault: 0, icebox: 0, beauty: 0, garage: 0, deals: 0 };

  const normalized = active.map(item => {
    const cat = mapPrintfulCat(item.type_name || item.type, item.title);
    const vc = parseInt(item.variant_count || 1, 10) || 1;
    const badge = vc >= 25 ? 'deal' : (vc >= 10 ? 'new' : null);
    if (counts[cat] !== undefined) counts[cat]++;
    if (badge === 'deal') counts.deals++;
    const prodTitle = item.title || item.model || `Product #${item.id}`;
    const rawBrand = item.brand && !/printful/i.test(item.brand) ? item.brand : 'Bazaar';
    const rawDesc = scrubBrandCopy(item.description, prodTitle).slice(0, 400);
    return {
      raw_id: item.id,
      id: `pf_live_${item.id}`,
      sku: `PF-${item.id}`,
      name: prodTitle,
      title: prodTitle,
      brand: rawBrand,
      storefront_brand: 'Bazaar',
      cat,
      category: item.type_name || item.type || cat,
      img: item.image,
      image: item.image,
      badge,
      quantity: 100,
      stock: 100,
      variant_count: vc,
      supplier: 'Printful',
      platform: 'Bazaar',
      source_url: `https://www.printful.com/custom/product-${item.id}`,
      description: rawDesc,
      verified_real: true
    };
  });

  _baseListCache = { ts: Date.now(), items: normalized, categoryCounts: counts };
  return _baseListCache;
}

async function getVariantPricing(rawId) {
  const cached = _variantPriceCache.get(rawId);
  if (cached && Date.now() - cached.ts < PRICE_CACHE_TTL_MS) return cached;
  try {
    const det = await fetchJson(`https://api.printful.com/products/${rawId}`);
    const variants = Array.isArray(det.json?.result?.variants) ? det.json.result.variants : [];
    const inStock = variants.filter(v => v.in_stock !== false && parseFloat(v.price) > 0);
    const pool = inStock.length ? inStock : variants.filter(v => parseFloat(v.price) > 0);
    const costs = pool.map(v => parseFloat(v.price)).filter(n => !Number.isNaN(n) && n > 0);
    if (!costs.length) return null;
    const minCost = Math.min(...costs);
    const rec = { minCost: Number(minCost.toFixed(2)), variantCount: variants.length || 1, ts: Date.now() };
    _variantPriceCache.set(rawId, rec);
    return rec;
  } catch (_) {
    return null;
  }
}

async function enrichSlicedPage(slice) {
  const out = [];
  for (let i = 0; i < slice.length; i += 8) {
    const chunk = slice.slice(i, i + 8);
    const results = await Promise.allSettled(
      chunk.map(async (item) => {
        const vp = await getVariantPricing(item.raw_id);
        if (!vp || vp.minCost <= 0) {
          return {
            ...item,
            wholesale_cost: null,
            shipping_est: 5.5,
            price: 'Live Quote',
            numeric_price: 0,
            old_price: null
          };
        }
        const msrpPrice = computeCompliantRetailPrice(vp.minCost, 5.5, 24);
        const PF_COMPETITIVE_CAPS = { pf_live_531: 58.99 };
        let directPrice = computeDirectHolidayPrice(vp.minCost, 5.5, 20);
        if (PF_COMPETITIVE_CAPS[item.id] && directPrice > PF_COMPETITIVE_CAPS[item.id]) {
          directPrice = PF_COMPETITIVE_CAPS[item.id];
        }
        const discountPct = (msrpPrice && directPrice && msrpPrice > directPrice)
          ? Math.round(((msrpPrice - directPrice) / msrpPrice) * 100)
          : 20;
        return {
          ...item,
          variant_count: vp.variantCount || item.variant_count,
          wholesale_cost: vp.minCost,
          shipping_est: 5.5,
          ebay_list_price: msrpPrice,
          price: `$${directPrice.toFixed(2)}`,
          numeric_price: directPrice,
          old_price: msrpPrice > directPrice ? `$${msrpPrice.toFixed(2)}` : `$${(directPrice * 1.25).toFixed(2)}`,
          discount_pct: discountPct,
          badge: discountPct >= 15 ? 'deal' : item.badge
        };
      })
    );
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value) out.push(r.value);
    }
  }
  return out;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      // Single-product multi-angle gallery + color/size/side detail lookup
      if (req.query?.id) {
        const detail = await getProductMultiAngleDetail(req.query.id);
        if (!detail) return res.status(404).json({ ok: false, message: 'Product detail not found' });
        res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=7200');
        return res.status(200).json(detail);
      }

      const page = Math.max(parseInt(req.query?.page || '1', 10) || 1, 1);
      const maxLimit = req.query?.feed === '1' ? 1000 : 48;
      const limit = Math.min(Math.max(parseInt(req.query?.limit || '16', 10) || 16, 1), maxLimit);
      const hasOffset = req.query?.offset !== undefined && req.query?.offset !== '';
      const catFilter = (req.query?.cat || '').trim().toLowerCase();
      const q = (req.query?.q || '').trim().toLowerCase();
      const sortParam = (req.query?.sort || 'id:asc').trim().toLowerCase();

      const base = await getBasePrintfulCatalog();
      let pool = base.items;

      if (catFilter === 'deals') {
        pool = pool.filter(p => p.badge === 'deal');
      } else if (catFilter) {
        pool = pool.filter(p => p.cat === catFilter);
      }

      if (q) {
        pool = filterAndRankProducts(pool, q, sortParam);
      }

      if (sortParam === 'name:asc') {
        pool = [...pool].sort((a, b) => a.name.localeCompare(b.name));
      } else if (sortParam === 'name:desc') {
        pool = [...pool].sort((a, b) => b.name.localeCompare(a.name));
      } else if (sortParam === 'id:desc') {
        pool = [...pool].reverse();
      }

      const total = pool.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const start = hasOffset ? Math.max(0, parseInt(req.query.offset, 10) || 0) : (safePage - 1) * limit;
      const sliced = pool.slice(start, start + limit);

      let products = await enrichSlicedPage(sliced);
      if (sortParam === 'price:asc') {
        products.sort((a, b) => (a.numeric_price || 0) - (b.numeric_price || 0));
      } else if (sortParam === 'price:desc') {
        products.sort((a, b) => (b.numeric_price || 0) - (a.numeric_price || 0));
      }

      res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
      return res.status(200).json({
        ok: true,
        source: 'Bazaar Live Catalog',
        page: safePage,
        limit,
        total,
        total_pages: totalPages,
        total_catalog: base.items.length,
        category_counts: base.categoryCounts,
        count: products.length,
        products
      });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const token = (body.apiKey || req.headers['x-printful-token'] || process.env.PRINTFUL_API_KEY || '').trim();
      const action = body.action || 'test_connection';

      if (action === 'test_connection') {
        if (!token) {
          const catRes = await fetchJson('https://api.printful.com/products');
          return res.status(catRes.ok ? 200 : catRes.status).json({
            ok: catRes.ok,
            mode: 'public_catalog',
            message: catRes.ok
              ? `Connected to Printful Public Catalog API (${(catRes.json.result || []).length} live products). Add a Printful Store Bearer token to sync private store templates & push orders.`
              : 'Printful Public API check failed'
          });
        }
        const stRes = await fetchJson('https://api.printful.com/store', {
          headers: { Authorization: `Bearer ${token}` }
        });
        return res.status(stRes.ok ? 200 : stRes.status).json({
          ok: stRes.ok,
          mode: 'authenticated_store',
          store: stRes.json?.result || null,
          error: stRes.ok ? null : (stRes.json?.error?.message || stRes.json?.result || `HTTP ${stRes.status}`)
        });
      }

      if (action === 'sync_store') {
        if (!token) {
          return res.status(200).json({
            ok: false,
            configured: false,
            message: 'Printful Store API Bearer token required to sync custom store products. All 588 public catalog items are paginated live via GET /api/adapters/printful.'
          });
        }
        const spRes = await fetchJson('https://api.printful.com/store/products?limit=40', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!spRes.ok) {
          return res.status(spRes.status).json({
            ok: false,
            message: spRes.json?.error?.message || `Printful Store sync HTTP ${spRes.status}`
          });
        }
        const raw = Array.isArray(spRes.json.result) ? spRes.json.result : [];
        const products = raw.map(p => ({
          id: `pf_store_${p.id}`,
          sku: p.external_id || `PFS-${p.id}`,
          name: p.name,
          title: p.name,
          cat: mapPrintfulCat('', p.name),
          img: p.thumbnail_url || '',
          image: p.thumbnail_url || '',
          price: '$24.99',
          numeric_price: 24.99,
          old_price: '$34.99',
          discount_pct: 29,
          wholesale_cost: 14.0,
          supplier: 'Printful Store',
          platform: 'Bazaar',
          verified_real: true
        })).filter(x => x.img);
        return res.status(200).json({ ok: true, count: products.length, products });
      }

      if (action === 'create_order') {
        if (!token) {
          return res.status(400).json({ ok: false, configured: false, message: 'Printful Store Bearer token is required to create fulfillment orders.' });
        }
        const ordRes = await fetchJson(`https://api.printful.com/orders${body.confirm ? '?confirm=true' : ''}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ recipient: body.recipient, items: body.items })
        });
        return res.status(ordRes.ok ? 200 : ordRes.status).json({
          ok: ordRes.ok,
          order: ordRes.json?.result || null,
          error: ordRes.ok ? null : (ordRes.json?.error?.message || `HTTP ${ordRes.status}`)
        });
      }

      return res.status(400).json({ ok: false, message: `Unknown Printful adapter action: ${action}` });
    }

    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message || 'Printful adapter error' });
  }
};
