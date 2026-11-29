// Real Wholesale2B API & Datafeed Adapter
const BLOCKED_DOMAINS = [
  'amazon.', 'walmart.', 'target.', 'temu.', 'aliexpress.', 'shein.',
  'homedepot.', 'lowes.', 'costco.', 'bestbuy.', 'ebay.'
];

function isSafeExternalUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!['http:', 'https:'].includes(u.protocol)) return { ok: false, reason: 'Only HTTP/HTTPS URLs are permitted.' };
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' || host.endsWith('.local') ||
      host.startsWith('127.') || host.startsWith('10.') ||
      host.startsWith('192.168.') || host.startsWith('169.254.') || host === '::1'
    ) {
      return { ok: false, reason: 'Private or loopback hostnames are blocked.' };
    }
    if (BLOCKED_DOMAINS.some(d => host.includes(d))) {
      return { ok: false, reason: `Prohibited retail marketplace domain (${host}) under eBay dropshipping policy.` };
    }
    return { ok: true, url: u.toString() };
  } catch (_) {
    return { ok: false, reason: 'Invalid URL format.' };
  }
}

function parseCsvRows(text, maxRows = 100) {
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
  if (rows.length < 2) return [];
  const headers = rows[0].map(h => h.toLowerCase().trim());
  return rows.slice(1).map(vals => {
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = vals[idx] || ''; });
    return obj;
  });
}

function parseXmlItems(text, maxRows = 100) {
  const items = [];
  const blocks = text.match(/<(?:product|item|row)[\s>][\s\S]*?<\/(?:product|item|row)>/gi) || [];
  for (const b of blocks.slice(0, maxRows)) {
    const obj = {};
    const tagRe = /<([a-zA-Z0-9_:-]+)[^>]*>([\s\S]*?)<\/\1>/g;
    let m;
    while ((m = tagRe.exec(b)) !== null) {
      obj[m[1].toLowerCase()] = m[2].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
    }
    if (Object.keys(obj).length) items.push(obj);
  }
  return items;
}

function normalizeRecord(rec, idx) {
  const pick = (...keys) => {
    for (const k of keys) {
      if (rec[k] !== undefined && rec[k] !== '') return rec[k];
    }
    return '';
  };
  const title = pick('title', 'name', 'product_name', 'item_name');
  const sku = pick('sku', 'item_id', 'id', 'mpn', 'upc') || `W2B-${idx + 1}`;
  const cost = parseFloat(String(pick('wholesale_cost', 'cost', 'price', 'dealer_price', 'unit_cost') || '0').replace(/[$,]/g, '')) || 0;
  const ship = parseFloat(String(pick('shipping', 'shipping_cost', 'freight') || '6').replace(/[$,]/g, '')) || 6;
  const img = pick('image', 'image_url', 'img', 'photo', 'picture');
  const rawQty = pick('quantity', 'qty', 'stock', 'inventory');
  const qty = rawQty === '' ? 10 : Math.max(0, parseInt(rawQty, 10) || 0);
  const catRaw = (pick('category', 'cat', 'department') || '').toLowerCase();
  let cat = 'home';
  if (/elec|comp|tech|phone|audio/.test(catRaw)) cat = 'tech';
  else if (/apparel|cloth|fashion|shoe|bag/.test(catRaw)) cat = 'threads';
  else if (/beauty|frag|cosm/.test(catRaw)) cat = 'beauty';
  else if (/auto|car|tool/.test(catRaw)) cat = 'garage';
  else if (/sport|fit|out/.test(catRaw)) cat = 'arena';
  const denom = 1 - 0.18 - 0.24;
  const retail = cost > 0 ? Number((Math.ceil((cost + ship + 0.4) / denom) - 0.01).toFixed(2)) : 0;
  return {
    id: `w2b_${sku.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
    sku,
    name: title || `Wholesale2B Item ${sku}`,
    title: title || `Wholesale2B Item ${sku}`,
    cat,
    category: pick('category', 'cat', 'department') || 'Wholesale',
    wholesale_cost: Number(cost.toFixed(2)),
    shipping_est: Number(ship.toFixed(2)),
    price: retail > 0 ? `$${retail.toFixed(2)}` : '$0.00',
    numeric_price: retail,
    img,
    image: img,
    stock: qty,
    quantity: qty,
    in_stock: qty > 0,
    availability: qty > 0 ? 'in_stock' : 'out_of_stock',
    supplier: 'Wholesale2B',
    platform: 'Wholesale2B',
    verified_real: true
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const configured = Boolean(process.env.WHOLESALE2B_API_KEY || process.env.WHOLESALE2B_FEED_URL);
    return res.status(200).json({
      ok: true,
      adapter: 'wholesale2b',
      configured,
      supports: ['REST API', 'XML Feed', 'CSV Feed'],
      docs: 'https://www.wholesale2b.com',
      message: configured
        ? 'Wholesale2B environment credentials configured.'
        : 'Ready for Wholesale2B API Key & Datafeed URL (CSV / XML / JSON).'
    });
  }

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const apiKey = (body.apiKey || process.env.WHOLESALE2B_API_KEY || '').trim();
      const feedUrl = (body.feedUrl || process.env.WHOLESALE2B_FEED_URL || '').trim();
      const limit = Math.min(Math.max(parseInt(body.limit || '100', 10) || 100, 1), 250);

      if (!feedUrl) {
        return res.status(200).json({
          ok: false,
          configured: false,
          message: 'Enter your Wholesale2B Datafeed URL (CSV, XML, or JSON endpoint) and API Key from your Wholesale2B account to sync real wholesale products, or upload a Wholesale2B CSV directly in the Feed Mapper below.'
        });
      }

      const check = isSafeExternalUrl(feedUrl);
      if (!check.ok) {
        return res.status(400).json({ ok: false, message: check.reason });
      }

      const headers = { 'User-Agent': 'BazaarCommerce/1.0' };
      if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
        headers['X-API-Key'] = apiKey;
      }

      const r = await fetch(check.url, { headers, signal: AbortSignal.timeout(15000) });
      const raw = await r.text();
      if (!r.ok) {
        return res.status(200).json({ ok: false, status: r.status, message: `Wholesale2B endpoint returned HTTP ${r.status}` });
      }

      let records = [];
      const trimmed = raw.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        const parsed = JSON.parse(trimmed);
        records = Array.isArray(parsed) ? parsed : (parsed.products || parsed.items || parsed.data || []);
      } else if (trimmed.startsWith('<')) {
        records = parseXmlItems(trimmed, limit);
      } else {
        records = parseCsvRows(trimmed, limit);
      }

      const products = records
        .slice(0, limit)
        .map((rec, i) => normalizeRecord(rec, i))
        .filter(p => p.name && !/replica|counterfeit/i.test(p.name) && (body.inStockOnly === false || p.stock > 0));

      return res.status(200).json({
        ok: true,
        source: 'Wholesale2B Live Feed',
        count: products.length,
        products
      });
    } catch (err) {
      return res.status(500).json({ ok: false, message: err.message || 'Wholesale2B adapter error' });
    }
  }

  return res.status(405).json({ ok: false, message: 'Method not allowed' });
};
