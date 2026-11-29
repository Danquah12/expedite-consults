const { neon } = require('@neondatabase/serverless');
const { BUILTIN_SUPPLIERS } = require('../_lib/sourcing');

// Server-side Distributor CSV / XML Feed Importer (SSRF + Retail Arbitrage Guarded)
// Also hosts ?mode=market for Bazaar Business Seller Center (/api/business-market)
const BLOCKED_DOMAINS = [
  'amazon.', 'walmart.', 'target.', 'temu.', 'aliexpress.', 'shein.',
  'homedepot.', 'lowes.', 'costco.', 'bestbuy.', 'ebay.'
];

globalThis._bzrBizListingsMem = globalThis._bzrBizListingsMem || [];

function _getBizDbSql() {
  const url = (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
  if (!url) return null;
  if (!globalThis._bzrNeonSqlBiz) globalThis._bzrNeonSqlBiz = neon(url);
  return globalThis._bzrNeonSqlBiz;
}

async function _ensureBizListingsTable() {
  const sql = _getBizDbSql();
  if (!sql) return null;
  if (!globalThis._bzrBizTableReady) {
    await sql`
      CREATE TABLE IF NOT EXISTS bzr_business_listings (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    globalThis._bzrBizTableReady = true;
  }
  return sql;
}

async function _loadBizListings() {
  try {
    const sql = await _ensureBizListingsTable();
    if (!sql) return [...globalThis._bzrBizListingsMem];
    const rows = await sql`SELECT payload FROM bzr_business_listings ORDER BY created_at DESC LIMIT 250`;
    return rows.map(r => (typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload)).filter(Boolean);
  } catch (_) {
    return [...globalThis._bzrBizListingsMem];
  }
}

async function _saveBizListings(items) {
  const list = Array.isArray(items) ? items : [items];
  for (const it of list) {
    if (!it || !it.id) continue;
    globalThis._bzrBizListingsMem = [it, ...globalThis._bzrBizListingsMem.filter(x => x.id !== it.id)].slice(0, 250);
    try {
      const sql = await _ensureBizListingsTable();
      if (sql) {
        await sql`
          INSERT INTO bzr_business_listings (id, payload, created_at)
          VALUES (${String(it.id)}, ${JSON.stringify(it)}::jsonb, NOW())
          ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload
        `;
      }
    } catch (_) {}
  }
}

function _buildBizCompanies() {
  const cats = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  return (BUILTIN_SUPPLIERS || []).map((s, idx) => ({
    id: s.id || `bzr_sup_${idx}`,
    name: s.supplierName || 'Bazaar Partner',
    cat: cats[idx % cats.length],
    catName: 'Bazaar Global Supply Network',
    products: s.skuPattern || 'Verified Wholesale Catalog',
    url: s.sourceUrl || 'https://bazaar-standalone.vercel.app',
    protocols: ['REST API', 'JSON Feed'],
    priority: idx < 8 ? idx + 1 : null,
    priorityReason: `${s.city ? `${s.city}, ${s.countryCode || 'US'}` : (s.countryCode || 'Global')} · ${s.handlingDays || 2}-day handling`,
    estCatalog: 1200 + (idx * 350)
  }));
}

function validatePublicHttpUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!['http:', 'https:'].includes(u.protocol)) return { ok: false, reason: 'Only HTTP/HTTPS URLs are allowed.' };
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' || host.endsWith('.local') ||
      host.startsWith('127.') || host.startsWith('10.') ||
      host.startsWith('192.168.') || host.startsWith('169.254.') || host === '::1'
    ) {
      return { ok: false, reason: 'Private or loopback addresses are blocked.' };
    }
    return { ok: true, url: u };
  } catch (_) {
    return { ok: false, reason: 'Invalid URL.' };
  }
}

const SYNC_STORE_MAP = {
  keychron: 'https://www.keychron.com',
  satechi: 'https://satechi.net',
  brooklinen: 'https://www.brooklinen.com',
  ororo: 'https://www.ororowear.com',
  homesick: 'https://homesick.com',
  kingofchristmas: 'https://www.kingofchristmas.com',
  barefootdreams: 'https://www.barefootdreams.com',
  rumpl: 'https://www.rumpl.com',
  quadlock: 'https://www.quadlockcase.com',
  sharge: 'https://sharge.com'
};

function _extractMetaTag(html, prop) {
  const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, 'i');
  const m = html.match(re1) || html.match(re2);
  return m ? m[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim() : '';
}

function _parseJsonLdProduct(html) {
  const scripts = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const s of scripts) {
    try {
      const data = JSON.parse(s[1].trim());
      const items = Array.isArray(data) ? data : (data['@graph'] || [data]);
      for (const item of items) {
        if (!item) continue;
        const type = String(item['@type'] || '');
        if (type.toLowerCase().includes('product')) {
          const offer = Array.isArray(item.offers) ? item.offers[0] : item.offers;
          const imgs = Array.isArray(item.image) ? item.image : (item.image ? [item.image] : []);
          return {
            title: item.name || '',
            description: item.description || '',
            sku: item.sku || item.mpn || '',
            brand: typeof item.brand === 'object' ? (item.brand?.name || '') : (item.brand || ''),
            priceUsd: offer && offer.price ? parseFloat(String(offer.price).replace(/[^0-9.]/g, '')) : 0,
            images: imgs.map(x => (typeof x === 'string' ? x : (x?.url || ''))).filter(Boolean)
          };
        }
      }
    } catch (_) {}
  }
  return null;
}

async function handleMarketMode(req, res) {
  if (req.method === 'GET') {
    const sellerListings = await _loadBizListings();
    const companies = _buildBizCompanies();
    return res.status(200).json({ ok: true, sellerListings, companies });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const action = String(body.action || '').trim();

  if (action === 'create_listing') {
    const title = String(body.title || '').trim();
    if (!title) return res.status(400).json({ ok: false, error: 'Please enter a product title.' });
    const category = String(body.category || 'Creator Gear').trim();
    const priceUsd = Math.max(1, Number(parseFloat(String(body.priceUsd || '49')) || 49));
    const origUsd = Math.max(priceUsd, Number(parseFloat(String(body.origUsd || priceUsd * 1.25)) || priceUsd * 1.25));
    const specs = String(body.specs || 'Verified seller item listed via Bazaar Business Seller Center.').trim();
    const rawImg = String(body.imageUrl || '').trim();
    const imageUrl = (rawImg.startsWith('http') || rawImg.startsWith('data:image/'))
      ? rawImg
      : 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=640&q=80';
    const companyPartner = String(body.companyPartner || '').trim();
    const rawProductUrl = String(body.productUrl || '').trim();
    const productUrl = rawProductUrl.startsWith('http') ? rawProductUrl : 'https://bazaar-standalone.vercel.app/';
    const sku = String(body.sku || `BZR-SEL-${Date.now().toString().slice(-5)}`).trim();
    const discountPct = origUsd > priceUsd ? Math.max(5, Math.round(((origUsd - priceUsd) / origUsd) * 100)) : 0;

    const listing = {
      id: `bzr-sel-${Date.now().toString(36)}`,
      title,
      brand: companyPartner || '@bazaar_seller',
      sku,
      retailer: companyPartner ? `${companyPartner} · Bazaar Seller` : 'Bazaar Seller',
      retailerColor: '#0D9488',
      sourceType: 'seller',
      sellerUsername: 'bazaar_seller',
      sellerDisplayName: 'Bazaar Seller',
      category,
      priceUsd: Number(priceUsd.toFixed(2)),
      origUsd: Number(origUsd.toFixed(2)),
      discountPct,
      coinsPrice: Math.round(priceUsd * 50),
      rating: '5.0 ★',
      reviewsCount: 'New Seller Listing',
      badge: 'Bazaar Seller Listing',
      imageUrl,
      productUrl,
      specs,
      createdAt: new Date().toISOString()
    };

    await _saveBizListings([listing]);
    return res.status(200).json({ ok: true, listing, message: `Listed "${listing.title}" on Bazaar Shop & Bazaar Market!` });
  }

  if (action === 'import_url') {
    const check = validatePublicHttpUrl(String(body.url || '').trim());
    if (!check.ok) return res.status(400).json({ ok: false, error: check.reason });
    const u = check.url;
    let fetchUrl = u.toString();
    if (u.hostname.toLowerCase() === 'bazaar-standalone.vercel.app') {
      const qp = u.searchParams.get('product');
      if (qp) fetchUrl = `https://bazaar-standalone.vercel.app/p/${encodeURIComponent(qp)}`;
    }

    if (!u.pathname.endsWith('.json') && /\/products\/[^/]+/i.test(u.pathname)) {
      try {
        const cleanPath = u.pathname.replace(/\/+$/, '');
        const jr = await fetch(`${u.origin}${cleanPath}.json`, {
          headers: { 'User-Agent': 'BazaarBusinessImporter/1.0', Accept: 'application/json' },
          signal: AbortSignal.timeout(8000)
        });
        if (jr.ok) {
          const jd = await jr.json();
          const sp = jd && jd.product;
          if (sp && sp.title) {
            const firstVar = Array.isArray(sp.variants) ? sp.variants[0] : null;
            const priceUsd = firstVar && firstVar.price ? parseFloat(firstVar.price) : 49;
            const imgs = (Array.isArray(sp.images) ? sp.images.map(i => i.src) : []).filter(Boolean);
            return res.status(200).json({
              ok: true,
              product: {
                title: sp.title,
                category: sp.product_type || 'Retail Merchandise',
                priceUsd: priceUsd > 0 ? priceUsd : 49,
                brand: sp.vendor || u.hostname,
                productUrl: fetchUrl,
                sku: firstVar?.sku || `IMP-${String(sp.id || Date.now()).slice(-6)}`,
                images: imgs,
                description: String(sp.body_html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 320),
                sourceHost: u.hostname
              },
              message: `Imported "${sp.title}" from ${u.hostname}`
            });
          }
        }
      } catch (_) {}
    }

    const r = await fetch(fetchUrl, {
      headers: { 'User-Agent': 'BazaarBusinessImporter/1.0', Accept: 'text/html,application/xhtml+xml' },
      signal: AbortSignal.timeout(10000)
    });
    if (!r.ok) return res.status(400).json({ ok: false, error: `Target URL returned HTTP ${r.status}` });
    const html = (await r.text()).slice(0, 800000);
    const ld = _parseJsonLdProduct(html);
    const ogTitle = _extractMetaTag(html, 'og:title');
    const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = (ld?.title || ogTitle || (titleTagMatch ? titleTagMatch[1].trim() : '') || u.hostname).slice(0, 140);
    const ogImage = _extractMetaTag(html, 'og:image');
    const ogDesc = _extractMetaTag(html, 'og:description') || _extractMetaTag(html, 'description');
    const priceMeta = _extractMetaTag(html, 'product:price:amount') || _extractMetaTag(html, 'og:price:amount');
    const priceUsd = ld?.priceUsd || parseFloat(priceMeta) || 49;
    const images = [...(ld?.images || []), ...(ogImage ? [ogImage] : [])].filter((v, i, a) => v && a.indexOf(v) === i);
    return res.status(200).json({
      ok: true,
      product: {
        title,
        category: 'Retail Merchandise',
        priceUsd: priceUsd > 0 ? priceUsd : 49,
        brand: ld?.brand || u.hostname.replace(/^www\./, ''),
        productUrl: fetchUrl,
        sku: ld?.sku || `IMP-${Date.now().toString(36).toUpperCase()}`,
        images,
        description: String(ld?.description || ogDesc || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 320),
        sourceHost: u.hostname
      },
      message: `Imported "${title}" from ${u.hostname}`
    });
  }

  if (action === 'sync_store') {
    const platform = String(body.platform || 'Keychron').trim();
    const limit = Math.min(Math.max(parseInt(body.limit || '10', 10) || 10, 1), 50);
    const custom = String(body.customStoreUrl || '').trim();
    let baseOrigin = '';
    if (custom) {
      const check = validatePublicHttpUrl(custom.startsWith('http') ? custom : `https://${custom}`);
      if (!check.ok) return res.status(400).json({ ok: false, error: check.reason });
      baseOrigin = check.url.origin;
    } else {
      const key = platform.toLowerCase().replace(/[^a-z0-9]/g, '');
      baseOrigin = SYNC_STORE_MAP[key] || Object.entries(SYNC_STORE_MAP).find(([k]) => key.includes(k))?.[1] || 'https://www.keychron.com';
    }

    const r = await fetch(`${baseOrigin}/products.json?limit=${limit}`, {
      headers: { 'User-Agent': 'BazaarBusinessSync/1.0', Accept: 'application/json' },
      signal: AbortSignal.timeout(12000)
    });
    if (!r.ok) return res.status(400).json({ ok: false, error: `Store sync failed (HTTP ${r.status})` });
    const data = await r.json();
    const rawProds = Array.isArray(data?.products) ? data.products : [];
    const created = rawProds.slice(0, limit).map((sp, i) => {
      const v = Array.isArray(sp.variants) ? sp.variants[0] : null;
      const priceUsd = Math.max(1, parseFloat(v?.price || '49') || 49);
      const cmp = parseFloat(v?.compare_at_price || '0') || 0;
      const origUsd = cmp > priceUsd ? cmp : Number((priceUsd * 1.2).toFixed(2));
      const img = (Array.isArray(sp.images) && sp.images[0]?.src) || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=640&q=80';
      return {
        id: `bzr-sync-${sp.id || i}-${Date.now().toString(36)}`,
        title: String(sp.title || 'Synced Product').slice(0, 140),
        brand: sp.vendor || platform,
        sku: v?.sku || `SYN-${sp.id || i}`,
        retailer: `${platform} · Bazaar Sync`,
        retailerColor: '#0D9488',
        sourceType: 'seller',
        sellerUsername: 'bazaar_seller',
        sellerDisplayName: platform,
        category: sp.product_type || 'Synced Catalog',
        priceUsd: Number(priceUsd.toFixed(2)),
        origUsd: Number(origUsd.toFixed(2)),
        discountPct: origUsd > priceUsd ? Math.round(((origUsd - priceUsd) / origUsd) * 100) : 0,
        coinsPrice: Math.round(priceUsd * 50),
        rating: '4.9 ★',
        reviewsCount: 'Live Store Sync',
        badge: 'Synced Store Listing',
        imageUrl: img,
        productUrl: sp.handle ? `${baseOrigin}/products/${sp.handle}` : baseOrigin,
        specs: String(sp.body_html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 260) || `Synced from ${platform}`,
        createdAt: new Date().toISOString()
      };
    });

    await _saveBizListings(created);
    const sellerListings = await _loadBizListings();
    return res.status(200).json({ ok: true, syncedCount: created.length, sellerListings, message: `Synced ${created.length} live items from ${platform}!` });
  }

  if (action === 'bulk_import') {
    const raw = String(body.csvText || '').trim();
    if (!raw) return res.status(400).json({ ok: false, error: 'Empty catalog payload.' });
    let items = [];
    if (raw.startsWith('[') || raw.startsWith('{')) {
      const parsed = JSON.parse(raw);
      items = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.products) ? parsed.products : [parsed]);
    } else {
      const { headers, rows } = parseCsvMatrix(raw, 150);
      const lowerH = headers.map(h => h.toLowerCase().trim());
      items = rows.map(row => {
        const obj = {};
        lowerH.forEach((h, idx) => { obj[h] = row[idx] || ''; });
        return obj;
      });
    }
    const created = items.slice(0, 150).map((it, idx) => {
      const title = String(it.title || it.name || it.product || it.product_name || '').trim();
      if (!title) return null;
      const priceUsd = Math.max(1, parseFloat(String(it.priceusd || it.price || '29.99').replace(/[^0-9.]/g, '')) || 29.99);
      const origUsd = Number((priceUsd * 1.2).toFixed(2));
      const img = String(it.imageurl || it.image || it.img || '').trim();
      return {
        id: `bzr-csv-${Date.now().toString(36)}-${idx}`,
        title: title.slice(0, 140),
        brand: String(it.brand || it.vendor || 'Bazaar Seller').trim(),
        sku: String(it.sku || `CSV-${Date.now().toString().slice(-4)}-${idx}`).trim(),
        retailer: 'Bazaar Bulk Import',
        retailerColor: '#0D9488',
        sourceType: 'seller',
        sellerUsername: 'bazaar_seller',
        sellerDisplayName: 'Bazaar Seller',
        category: String(it.category || it.product_type || 'General Merchandise').trim(),
        priceUsd: Number(priceUsd.toFixed(2)),
        origUsd,
        discountPct: 17,
        coinsPrice: Math.round(priceUsd * 50),
        rating: '4.9 ★',
        reviewsCount: 'Bulk Import',
        badge: 'Bulk Catalog Import',
        imageUrl: img.startsWith('http') ? img : 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=640&q=80',
        productUrl: String(it.producturl || it.url || 'https://bazaar-standalone.vercel.app/'),
        specs: String(it.description || it.specs || 'Imported via Bazaar Business CSV/JSON bulk tool').slice(0, 260),
        createdAt: new Date().toISOString()
      };
    }).filter(Boolean);

    await _saveBizListings(created);
    const sellerListings = await _loadBizListings();
    return res.status(200).json({ ok: true, importedCount: created.length, updatedCount: 0, sellerListings, message: `Imported ${created.length} products into Bazaar Shop!` });
  }

  return res.status(400).json({ ok: false, error: `Unsupported market action: ${action}` });
}

function validateFeedUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!['http:', 'https:'].includes(u.protocol)) return { ok: false, reason: 'Only HTTP/HTTPS feed URLs are allowed.' };
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' || host.endsWith('.local') ||
      host.startsWith('127.') || host.startsWith('10.') ||
      host.startsWith('192.168.') || host.startsWith('169.254.') || host === '::1'
    ) {
      return { ok: false, reason: 'Private or loopback addresses are blocked.' };
    }
    if (BLOCKED_DOMAINS.some(d => host.includes(d))) {
      return { ok: false, reason: `Blocked retail marketplace domain (${host}) under eBay dropshipping compliance.` };
    }
    return { ok: true, url: u.toString() };
  } catch (_) {
    return { ok: false, reason: 'Invalid feed URL.' };
  }
}

function parseCsvMatrix(text, maxRows = 150) {
  const rows = [];
  let row = [], cell = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1];
    if (ch === '"') {
      if (inQuotes && next === '"') { cell += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      row.push(cell.trim()); cell = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && next === '\n') i++;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = []; cell = '';
      if (rows.length >= maxRows + 1) break;
    } else {
      cell += ch;
    }
  }
  if (cell.length || row.length) {
    row.push(cell.trim());
    if (row.some(Boolean)) rows.push(row);
  }
  if (!rows.length) return { headers: [], rows: [] };
  return { headers: rows[0], rows: rows.slice(1, maxRows + 1) };
}

function parseXmlMatrix(text, maxRows = 150) {
  const blocks = text.match(/<(?:product|item|row|entry)[\s>][\s\S]*?<\/(?:product|item|row|entry)>/gi) || [];
  const objects = [];
  const headerSet = new Set();
  for (const b of blocks.slice(0, maxRows)) {
    const obj = {};
    const tagRe = /<([a-zA-Z0-9_:-]+)[^>]*>([\s\S]*?)<\/\1>/g;
    let m;
    while ((m = tagRe.exec(b)) !== null) {
      const k = m[1].trim();
      headerSet.add(k);
      obj[k] = m[2].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
    }
    if (Object.keys(obj).length) objects.push(obj);
  }
  const headers = [...headerSet];
  const rows = objects.map(o => headers.map(h => o[h] || ''));
  return { headers, rows };
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.query?.mode === 'market' || String(req.url || '').includes('mode=market')) {
    try {
      return await handleMarketMode(req, res);
    } catch (err) {
      return res.status(500).json({ ok: false, error: err?.message || 'Bazaar Business market handler error' });
    }
  }
  if (req.method !== 'POST') return res.status(405).json({ ok: false, message: 'Use POST with { feedUrl }' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const feedUrl = (body.feedUrl || '').trim();
    const maxRows = Math.min(Math.max(parseInt(body.maxRows || '150', 10) || 150, 1), 300);

    const check = validateFeedUrl(feedUrl);
    if (!check.ok) return res.status(400).json({ ok: false, message: check.reason });

    const r = await fetch(check.url, {
      headers: { 'User-Agent': 'BazaarCommerceFeedImporter/1.0' },
      signal: AbortSignal.timeout(15000)
    });
    if (!r.ok) return res.status(400).json({ ok: false, message: `Remote feed returned HTTP ${r.status}` });

    const text = (await r.text()).slice(0, 4 * 1024 * 1024);
    const trimmed = text.trim();
    let format = 'csv';
    let parsed;
    if (trimmed.startsWith('<')) {
      format = 'xml';
      parsed = parseXmlMatrix(trimmed, maxRows);
    } else {
      parsed = parseCsvMatrix(trimmed, maxRows);
    }

    return res.status(200).json({
      ok: true,
      format,
      headers: parsed.headers,
      rows: parsed.rows,
      totalRows: parsed.rows.length
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message || 'Feed import failed' });
  }
};
