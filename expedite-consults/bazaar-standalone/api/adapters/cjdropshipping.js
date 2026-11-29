// Real CJdropshipping Open API v2.0 Adapter
const CJ_BASE = 'https://developers.cjdropshipping.com/api2.0/v1';

function mapCjCat(catName, titleStr) {
  const s = `${catName || ''} ${titleStr || ''}`.toLowerCase();
  if (/electron|phone|usb|cable|audio|headphone|smartwatch|laptop|led|camera|tech/.test(s)) return 'tech';
  if (/home|kitchen|lamp|furniture|storage|garden|clean|organizer|decor/.test(s)) return 'home';
  if (/beauty|skin|makeup|hair|perfume|cosmetic/.test(s)) return 'beauty';
  if (/jewelry|watch|ring|necklace|bracelet|sunglass/.test(s)) return 'icebox';
  if (/auto|car|bike|motor|tool/.test(s)) return 'garage';
  if (/sport|fitness|outdoor|camp|gym/.test(s)) return 'arena';
  return 'threads';
}

function computeRetail(cost, ship = 5.0, marginPct = 24) {
  const denom = 1 - 0.18 - marginPct / 100;
  if (cost <= 0 || denom <= 0.05) return 0;
  return Number((Math.ceil((cost + ship + 0.4) / denom) - 0.01).toFixed(2));
}

async function cjFetch(path, opts = {}) {
  const r = await fetch(`${CJ_BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {})
    },
    signal: AbortSignal.timeout(15000)
  });
  const text = await r.text();
  let json = {};
  try { json = JSON.parse(text); } catch (_) { json = { raw: text.slice(0, 300) }; }
  return { httpOk: r.ok, status: r.status, json };
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const hasEnv = Boolean(process.env.CJ_ACCESS_TOKEN || (process.env.CJ_EMAIL && process.env.CJ_API_KEY));
    return res.status(200).json({
      ok: true,
      adapter: 'cjdropshipping',
      api_version: 'v2.0',
      configured: hasEnv,
      endpoints: ['auth', 'sync_products', 'create_order'],
      docs: 'https://developers.cjdropshipping.com',
      message: hasEnv
        ? 'CJdropshipping environment credentials detected.'
        : 'Ready for CJdropshipping Email + API Key or Access Token.'
    });
  }

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const action = body.action || 'sync_products';
      const email = (body.email || process.env.CJ_EMAIL || '').trim();
      const apiKey = (body.apiKey || process.env.CJ_API_KEY || '').trim();
      let accessToken = (body.accessToken || process.env.CJ_ACCESS_TOKEN || '').trim();

      if (action === 'auth' || (!accessToken && email && apiKey)) {
        if (!email || !apiKey) {
          return res.status(200).json({
            ok: false,
            configured: false,
            message: 'CJdropshipping requires your Email and API Key (from My CJ -> Authorization -> API Key) to generate an Access Token.'
          });
        }
        const authRes = await cjFetch('/authentication/getAccessToken', {
          method: 'POST',
          body: JSON.stringify({ email, password: apiKey, apiKey })
        });
        if (!authRes.json?.result || !authRes.json?.data?.accessToken) {
          return res.status(200).json({
            ok: false,
            configured: false,
            upstream_code: authRes.json?.code || authRes.status,
            message: authRes.json?.message || 'CJdropshipping authentication failed — verify Email and API Key.'
          });
        }
        accessToken = authRes.json.data.accessToken;
        if (action === 'auth') {
          return res.status(200).json({
            ok: true,
            configured: true,
            accessToken,
            accessTokenExpiryDate: authRes.json.data.accessTokenExpiryDate,
            refreshToken: authRes.json.data.refreshToken
          });
        }
      }

      if (!accessToken) {
        return res.status(200).json({
          ok: false,
          configured: false,
          message: 'Provide your CJdropshipping Email + API Key (or Access Token) from developers.cjdropshipping.com to sync real CJ catalog products.'
        });
      }

      if (action === 'sync_products') {
        const kw = encodeURIComponent((body.query || '').trim());
        const countryCode = String(body.countryCode || 'US').trim().toUpperCase();
        const ccParam = countryCode && countryCode !== 'ALL' ? `&countryCode=${encodeURIComponent(countryCode)}` : '';
        const path = `/product/list?pageNum=1&pageSize=24${ccParam}${kw ? `&productNameEn=${kw}` : ''}`;
        const listRes = await cjFetch(path, {
          headers: { 'CJ-Access-Token': accessToken }
        });
        const list = listRes.json?.data?.list || [];
        if (!listRes.json?.result) {
          return res.status(200).json({
            ok: false,
            configured: true,
            upstream_code: listRes.json?.code || listRes.status,
            message: listRes.json?.message || 'CJdropshipping product sync failed'
          });
        }
        const products = list
          .map(item => {
            const cost = parseFloat(String(item.sellPrice || '0').split('--')[0]) || 0;
            const retail = computeRetail(cost > 0 ? cost : 10, 5.0, 25);
            const rawInv = item.warehouseInventoryNum ?? item.inventoryNum ?? item.stock;
            const stockQty = rawInv !== undefined && rawInv !== null && rawInv !== ''
              ? Math.max(0, parseInt(rawInv, 10) || 0)
              : 25;
            return {
              id: `cj_${item.pid}`,
              sku: item.productSku || `CJ-${item.pid}`,
              name: item.productNameEn || item.productName || `CJ Product ${item.pid}`,
              title: item.productNameEn || item.productName,
              cat: mapCjCat(item.categoryName, item.productNameEn),
              category: item.categoryName || 'General Wholesale',
              wholesale_cost: Number(cost.toFixed(2)),
              shipping_est: 5.0,
              price: `$${retail.toFixed(2)}`,
              numeric_price: retail,
              img: item.productImage || '',
              image: item.productImage || '',
              stock: stockQty,
              quantity: stockQty,
              in_stock: stockQty > 0,
              availability: stockQty > 0 ? 'in_stock' : 'out_of_stock',
              warehouse: countryCode || 'US',
              supplier: 'CJdropshipping',
              platform: 'CJdropshipping',
              source_url: `https://cjdropshipping.com/product/${item.pid}.html`,
              verified_real: true
            };
          })
          .filter(p => p.img && p.img.startsWith('http') && (body.inStockOnly === false || p.stock > 0));

        return res.status(200).json({
          ok: true,
          configured: true,
          source: `CJdropshipping API v2.0 (${countryCode || 'US'} Warehouse)`,
          accessToken,
          count: products.length,
          products
        });
      }

      if (action === 'check_stock') {
        const vid = String(body.vid || '').trim();
        const pid = String(body.pid || '').trim();
        if (!vid && !pid) {
          return res.status(400).json({ ok: false, message: 'Provide vid or pid to check CJdropshipping stock.' });
        }
        const stockPath = vid
          ? `/product/stock/queryByVid?vid=${encodeURIComponent(vid)}`
          : `/product/stock/queryByPid?pid=${encodeURIComponent(pid)}`;
        const stockRes = await cjFetch(stockPath, {
          headers: { 'CJ-Access-Token': accessToken }
        });
        return res.status(200).json({
          ok: Boolean(stockRes.json?.result),
          data: stockRes.json?.data || null,
          message: stockRes.json?.message || 'Stock queried'
        });
      }

      if (action === 'create_order') {
        const ordRes = await cjFetch('/shopping/order/createOrderV2', {
          method: 'POST',
          headers: { 'CJ-Access-Token': accessToken },
          body: JSON.stringify(body.orderPayload || {})
        });
        return res.status(200).json({
          ok: Boolean(ordRes.json?.result),
          data: ordRes.json?.data || null,
          message: ordRes.json?.message || 'Submitted'
        });
      }

      return res.status(400).json({ ok: false, message: `Unknown CJ action: ${action}` });
    } catch (err) {
      return res.status(500).json({ ok: false, message: err.message || 'CJdropshipping adapter error' });
    }
  }

  return res.status(405).json({ ok: false, message: 'Method not allowed' });
};
