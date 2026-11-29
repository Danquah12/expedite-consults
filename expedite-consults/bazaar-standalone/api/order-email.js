// Serverless transactional order email, owner alert & buyer tracking endpoint for Bazaar.
const {
  isOrdersDbConfigured,
  getOrder,
  listOrders,
  upsertOrder,
  markReceivedEmailSent,
  markOwnerAlertSent,
  markFulfillmentSubmitted,
  markShipped
} = require('./_lib/orders');
const {
  isEmailConfigured,
  getFromEmail,
  getOwnerAlertEmail,
  sendOrderReceivedEmail,
  sendOrderShippedEmail,
  sendOwnerOrderPaidAlert,
  sendOwnerTestAlert,
  sendSupplierProcurementEmail
} = require('./_lib/email');
const {
  recordBuyerEvent,
  getTrackingSummary,
  normalizePlatform,
  normalizeSource,
  isPreviewOrBotRequest,
  ALLOWED_EVENT_TYPES
} = require('./_lib/tracking');
const {
  listInventory,
  upsertInventoryItem,
  getInventoryMap,
  getSupplierConnectionStatus
} = require('./_lib/inventory');
const {
  resolveBuyerLocation,
  findClosestSuppliersForItem,
  scoreStoreCandidate,
  verifyProductOnSupplierSite,
  buildCheapestWholesaleLinks,
  buildCatalogSourcingList,
  buildProfitAnalyticsSummary,
  buildOrderItemRecommendations,
  listCustomSuppliers,
  upsertSupplierSource,
  listOutreachLogs,
  recordOutreachEntry,
  runOrderSourcing
} = require('./_lib/sourcing');
const { _test: { verifySessionToken } } = require('./auth');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function _parseSessionFromReq(req) {
  const raw = req.headers?.cookie || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === 'bzr_session') {
      const token = decodeURIComponent(part.slice(idx + 1).trim());
      return verifySessionToken(token);
    }
  }
  return null;
}

function _requireAdmin(req) {
  const session = _parseSessionFromReq(req);
  if (!session) {
    return { ok: false, status: 401, error: 'Admin sign-in required.' };
  }
  if (session.role !== 'admin') {
    return { ok: false, status: 403, error: 'Admin authorization required to manage shipments.' };
  }
  return { ok: true, session };
}

function _readJson(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body || '{}'); } catch (_) { return {}; }
  }
  return req.body;
}

function _normalizeItems(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  return raw.slice(0, 40).map(it => ({
    name: String((it && it.name) || 'Bazaar Item').slice(0, 120),
    qty: Math.max(1, Math.min(999, Number(it && it.qty) || 1)),
    price: parseFloat(String((it && it.price) ?? 0).replace(/[$,]/g, '')) || 0
  }));
}

const ALLOWED_BEACON_ORIGINS = new Set([
  'https://bazaar-standalone.vercel.app',
  'https://noctis.social',
  'https://www.noctis.social',
  'https://conectln.com',
  'https://www.conectln.com',
  'https://sphera-portal.vercel.app',
  'https://expedite-consults.vercel.app',
  'https://www.expediteconsults.com',
  'https://expediteconsults.com',
  'https://noctis-ai.vercel.app',
  'https://www.dstrike.app',
  'https://dstrike.app'
]);

async function handler(req, res) {
  const reqOrigin = String(req.headers?.origin || '').trim().replace(/\/+$/, '');
  if (ALLOWED_BEACON_ORIGINS.has(reqOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', reqOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const action = String(req.query?.action || 'health').trim().toLowerCase();
      if (action === 'health') {
        return res.status(200).json({
          ok: true,
          email_configured: isEmailConfigured(),
          from_email: getFromEmail(),
          owner_alert_email: getOwnerAlertEmail(),
          db_configured: isOrdersDbConfigured()
        });
      }
      if (action === 'list') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
        const orders = await listOrders(50);
        return res.status(200).json({ ok: true, orders });
      }
      if (action === 'tracking') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
        const days = Math.max(1, Math.min(365, Number(req.query?.days) || 30));
        const limit = Math.max(1, Math.min(200, Number(req.query?.limit) || 60));
        const platform = String(req.query?.platform || 'all').trim();
        const summary = await getTrackingSummary({ days, limit, platform });
        return res.status(200).json({
          ok: true,
          owner_alert_email: getOwnerAlertEmail(),
          email_configured: isEmailConfigured(),
          db_configured: isOrdersDbConfigured(),
          ...summary
        });
      }
      if (action === 'inventory') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
        const items = await listInventory(200);
        return res.status(200).json({
          ok: true,
          db_configured: isOrdersDbConfigured(),
          items,
          suppliers: getSupplierConnectionStatus()
        });
      }
      if (action === 'sourcing') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
        const [suppliers, outreach, orders] = await Promise.all([
          listCustomSuppliers(200).catch(() => []),
          listOutreachLogs(80).catch(() => []),
          listOrders(40).catch(() => [])
        ]);
        let catalogItems = [];
        try {
          const { getFeedItems } = require('./product-feed');
          catalogItems = await Promise.race([
            getFeedItems(),
            new Promise(resolve => setTimeout(() => resolve([]), 6000))
          ]);
        } catch (_) {}
        const strategy = ['balanced', 'max_profit', 'fastest'].includes(req.query?.strategy)
          ? req.query.strategy
          : 'balanced';
        const catalogSources = buildCatalogSourcingList(catalogItems, suppliers);
        const profitAnalytics = buildProfitAnalyticsSummary(catalogSources, orders, suppliers);
        const orderRecommendations = await buildOrderItemRecommendations(
          orders,
          catalogSources,
          suppliers,
          outreach,
          { strategy }
        ).catch(() => null);
        return res.status(200).json({
          ok: true,
          owner_alert_email: getOwnerAlertEmail(),
          catalogSources,
          profitAnalytics,
          orderRecommendations,
          suppliers,
          outreach,
          orders
        });
      }
      return res.status(400).json({ ok: false, error: 'Unsupported action' });
    }

    if (req.method === 'POST') {
      const body = _readJson(req);
      const action = String(body.action || '').trim().toLowerCase();

      if (action === 'inventory_upsert') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
        const item = await upsertInventoryItem(body);
        return res.status(200).json({ ok: true, item });
      }

      if (action === 'fulfill_order') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
        const orderNumber = String(body.orderNumber || '').trim();
        const provider = String(body.provider || '').trim().toLowerCase();
        if (!orderNumber || (provider !== 'printful' && provider !== 'cjdropshipping')) {
          return res.status(400).json({ ok: false, error: 'Provide orderNumber and valid provider (printful or cjdropshipping).' });
        }
        const order = await getOrder(orderNumber);
        if (!order) {
          return res.status(404).json({ ok: false, error: `Order #${orderNumber} not found.` });
        }

        const rawAddr = String(order.shippingAddress || '').split(',').map(s => s.trim()).filter(Boolean);
        let address1 = rawAddr[0] || '';
        let city = rawAddr[1] || '';
        let stateCode = rawAddr[2] || '';
        let zip = rawAddr[3] || '';
        if (rawAddr.length === 3 && /\s+\d{5}/.test(rawAddr[2])) {
          const m = rawAddr[2].match(/^([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)$/);
          if (m) {
            stateCode = m[1].toUpperCase();
            zip = m[2];
          }
        }
        stateCode = String(stateCode || '').toUpperCase().slice(0, 2);
        const invMap = await getInventoryMap().catch(() => new Map());
        const overrideVariant = String(body.variantId || '').trim();

        if (provider === 'printful') {
          const pfToken = (process.env.PRINTFUL_API_KEY || '').trim();
          if (!pfToken) {
            return res.status(400).json({
              ok: false,
              code: 'PRINTFUL_NOT_CONFIGURED',
              error: 'Add PRINTFUL_API_KEY in Vercel Environment Variables to submit Printful fulfillment orders.'
            });
          }
          const pfItems = [];
          for (const it of (order.items || [])) {
            const skuKey = String((it && (it.id || it.sku)) || '').trim();
            const rec = invMap.get(skuKey);
            const rawVar = overrideVariant || (rec && rec.supplierSku) || '';
            if (!rawVar) continue;
            const qty = Math.max(1, Number(it.qty) || 1);
            if (rawVar.startsWith('sync:')) {
              pfItems.push({ sync_variant_id: Number(rawVar.slice(5)) || rawVar.slice(5), quantity: qty });
            } else if (/^\d+$/.test(rawVar) && Number(rawVar) >= 100000000) {
              pfItems.push({ sync_variant_id: Number(rawVar), quantity: qty });
            } else if (/^\d+$/.test(rawVar)) {
              pfItems.push({ variant_id: Number(rawVar), quantity: qty });
            } else {
              pfItems.push({ external_variant_id: rawVar, quantity: qty });
            }
          }
          if (pfItems.length === 0) {
            return res.status(400).json({
              ok: false,
              error: 'No Printful Variant ID is mapped for this order. Save the Printful variant_id in Inventory & Fulfillment (or pass variantId).'
            });
          }
          const confirm = Boolean(body.confirm);
          const pfResp = await fetch(`https://api.printful.com/orders${confirm ? '?confirm=true' : ''}`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${pfToken}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              external_id: orderNumber,
              recipient: {
                name: order.customerName || 'Bazaar Customer',
                address1,
                city,
                state_code: stateCode,
                country_code: 'US',
                zip,
                email: order.customerEmail || '',
                phone: order.customerPhone || ''
              },
              items: pfItems
            }),
            signal: AbortSignal.timeout(15000)
          });
          const pfJson = await pfResp.json().catch(() => ({}));
          if (!pfResp.ok || !pfJson.result) {
            return res.status(400).json({
              ok: false,
              error: pfJson.error?.message || pfJson.result || `Printful order failed (HTTP ${pfResp.status})`
            });
          }
          const externalId = String(pfJson.result.id || '');
          const fStatus = confirm ? 'submitted' : 'draft';
          await markFulfillmentSubmitted(orderNumber, { provider: 'printful', externalId, status: fStatus });
          return res.status(200).json({
            ok: true,
            provider: 'printful',
            external_id: externalId,
            status: fStatus,
            order_number: orderNumber
          });
        }

        // provider === 'cjdropshipping'
        let cjToken = (process.env.CJ_ACCESS_TOKEN || '').trim();
        const cjEmail = (process.env.CJ_EMAIL || '').trim();
        const cjKey = (process.env.CJ_API_KEY || '').trim();
        if (!cjToken && cjEmail && cjKey) {
          const authResp = await fetch('https://developers.cjdropshipping.com/api2.0/v1/authentication/getAccessToken', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: cjEmail, password: cjKey, apiKey: cjKey }),
            signal: AbortSignal.timeout(12000)
          });
          const authJson = await authResp.json().catch(() => ({}));
          cjToken = authJson.data?.accessToken || '';
        }
        if (!cjToken) {
          return res.status(400).json({
            ok: false,
            code: 'CJ_NOT_CONFIGURED',
            error: 'Add CJ_EMAIL + CJ_API_KEY (or CJ_ACCESS_TOKEN) in Vercel Environment Variables to submit CJdropshipping US orders.'
          });
        }
        const cjProducts = [];
        for (const it of (order.items || [])) {
          const skuKey = String((it && (it.id || it.sku)) || '').trim();
          const rec = invMap.get(skuKey);
          const vid = overrideVariant || (rec && rec.supplierSku) || '';
          if (vid) cjProducts.push({ vid, quantity: Math.max(1, Number(it.qty) || 1) });
        }
        if (cjProducts.length === 0) {
          return res.status(400).json({
            ok: false,
            error: 'No CJdropshipping Variant ID (vid) is mapped for this order. Save it in Inventory & Fulfillment first.'
          });
        }
        const cjResp = await fetch('https://developers.cjdropshipping.com/api2.0/v1/shopping/order/createOrderV2', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'CJ-Access-Token': cjToken
          },
          body: JSON.stringify({
            orderNumber,
            shippingZip: zip,
            shippingCountryCode: 'US',
            shippingCountry: 'United States',
            shippingProvince: stateCode,
            shippingCity: city,
            shippingAddress: address1,
            shippingCustomerName: order.customerName || 'Bazaar Customer',
            shippingPhone: order.customerPhone || '',
            email: order.customerEmail || '',
            fromCountryCode: 'US',
            logisticName: 'USPS',
            products: cjProducts
          }),
          signal: AbortSignal.timeout(15000)
        });
        const cjJson = await cjResp.json().catch(() => ({}));
        if (!cjJson.result) {
          return res.status(400).json({
            ok: false,
            error: cjJson.message || `CJdropshipping order failed (HTTP ${cjResp.status})`
          });
        }
        const cjId = String(cjJson.data?.orderId || cjJson.data?.orderNum || 'submitted');
        await markFulfillmentSubmitted(orderNumber, { provider: 'cjdropshipping', externalId: cjId, status: 'submitted' });
        return res.status(200).json({
          ok: true,
          provider: 'cjdropshipping',
          external_id: cjId,
          status: 'submitted',
          order_number: orderNumber
        });
      }

      if (action === 'track_event') {
        const eventType = String(body.eventType || '').trim();
        if (!ALLOWED_EVENT_TYPES.has(eventType)) {
          return res.status(400).json({ ok: false, error: 'Unsupported eventType.' });
        }
        const referrer = body.referrer || req.headers?.referer || '';
        if (isPreviewOrBotRequest({
          host: req.headers?.['x-forwarded-host'] || req.headers?.host || '',
          origin: req.headers?.origin || '',
          referrer,
          userAgent: req.headers?.['user-agent'] || ''
        })) {
          return res.status(200).json({ ok: true, recorded: false, filtered: true });
        }
        const source = normalizeSource(body.source || '', referrer);
        const platform = normalizePlatform(body.platform || '');
        const result = await recordBuyerEvent({
          platform,
          sessionId: body.sessionId,
          eventType,
          productId: body.productId,
          productName: body.productName,
          price: body.price,
          source,
          referrer,
          pagePath: body.pagePath || '/',
          buyerEmail: body.buyerEmail || '',
          meta: body.meta
        });
        return res.status(200).json({ ok: true, recorded: Boolean(result && result.recorded) });
      }

      if (action === 'test_owner_alert') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
        if (!isEmailConfigured()) {
          return res.status(503).json({
            ok: false,
            code: 'EMAIL_NOT_CONFIGURED',
            error: 'Email infrastructure is not configured yet — add RESEND_API_KEY in Vercel Environment Variables.'
          });
        }
        const sent = await sendOwnerTestAlert();
        return res.status(200).json({
          ok: true,
          to: getOwnerAlertEmail(),
          email_id: sent && sent.id ? String(sent.id) : ''
        });
      }

      if (action === 'sourcing_upsert_supplier') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
        const supplier = await upsertSupplierSource(body);
        return res.status(200).json({ ok: true, supplier });
      }

      if (action === 'sourcing_find_and_contact') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
        let targetOrder = null;
        if (body.orderNumber) {
          targetOrder = await getOrder(String(body.orderNumber).trim());
        }
        const shippingAddress = String(body.shippingAddress || targetOrder?.shippingAddress || '').trim();
        const item = {
          id: String(body.sku || targetOrder?.items?.[0]?.id || '').trim(),
          name: String(body.itemName || targetOrder?.items?.[0]?.name || 'Bazaar Product').trim(),
          qty: Math.max(1, Number(body.qty || targetOrder?.items?.[0]?.qty || 1)),
          price: Number(body.price || targetOrder?.items?.[0]?.price || 0)
        };
        const [buyerGeo, customSuppliers, feedItems] = await Promise.all([
          resolveBuyerLocation(shippingAddress),
          listCustomSuppliers(200).catch(() => []),
          (async () => {
            try {
              const { getFeedItems } = require('./product-feed');
              return await Promise.race([
                getFeedItems(),
                new Promise(resolve => setTimeout(() => resolve([]), 3000))
              ]);
            } catch (_) {
              return [];
            }
          })()
        ]);
        const sortBy = ['cheapest', 'recommended', 'shortest'].includes(body.sortBy) ? body.sortBy : 'shortest';
        const strategy = ['balanced', 'max_profit', 'fastest'].includes(body.strategy)
          ? body.strategy
          : (sortBy === 'cheapest' ? 'max_profit' : (sortBy === 'shortest' ? 'fastest' : 'balanced'));
        const skuLow = item.id.toLowerCase();
        const nameLow = item.name.toLowerCase();
        const matchedCatalog = (Array.isArray(feedItems) ? feedItems : []).find(c => {
          const cid = String(c.id || '').trim().toLowerCase();
          const ctitle = String(c.title || '').trim().toLowerCase();
          return (skuLow && cid === skuLow) || (nameLow && ctitle === nameLow);
        }) || null;
        const retailPrice = Math.max(0, Number(body.retailPrice || item.price || matchedCatalog?.price || 0) || 0);
        const wholesaleCost = Math.max(0, Number(matchedCatalog?.wholesale_cost || 0) || 0);
        const directUrl = String(body.directUrl || matchedCatalog?.source_url || '').trim();
        const ranked = findClosestSuppliersForItem(item, buyerGeo, customSuppliers, { sortBy, strategy, retailPrice, wholesaleCost, directUrl });
        const cheapestWholesaleLinks = buildCheapestWholesaleLinks(item.name, item.id);
        const liveCheck = await verifyProductOnSupplierSite({
          sku: item.id,
          itemName: item.name,
          directUrl,
          supplierBaseUrl: ranked.bestMatch?.sourceUrl || ''
        });
        const resolvedBuyUrl = liveCheck.directBuyUrl || directUrl || ranked.bestMatch?.sourceUrl || '';
        let bestMatchOut = ranked.bestMatch ? { ...ranked.bestMatch, sourceUrl: resolvedBuyUrl } : null;
        if (bestMatchOut) {
          const updatedScore = scoreStoreCandidate(bestMatchOut, {
            strategy,
            liveCheck,
            hasDirectProductPage: Boolean(directUrl)
          });
          bestMatchOut = { ...bestMatchOut, ...updatedScore };
        }
        const altsOut = (ranked.alternatives || []).map((alt, idx) => {
          if (idx === 0 && bestMatchOut) return bestMatchOut;
          return idx === 0 && directUrl ? { ...alt, sourceUrl: directUrl } : alt;
        });

        let emailed = false;
        let emailId = '';
        if (body.sendEmail) {
          const toEmail = String(body.supplierEmail || ranked.bestMatch?.contactEmail || '').trim();
          const supplierName = String(body.supplierName || ranked.bestMatch?.supplierName || 'Supplier').trim();
          if (!EMAIL_RE.test(toEmail)) {
            return res.status(400).json({ ok: false, error: 'Enter a valid supplier contact email to send.' });
          }
          if (!isEmailConfigured()) {
            return res.status(503).json({ ok: false, error: 'Email service (RESEND_API_KEY) is not configured.' });
          }
          const syntheticOrder = targetOrder || {
            orderNumber: String(body.orderNumber || 'MANUAL-SRC').trim(),
            customerName: String(body.customerName || 'Bazaar Customer').trim(),
            customerPhone: String(body.customerPhone || '').trim(),
            shippingAddress: shippingAddress || buyerGeo.label,
            trafficSource: String(body.channel || 'Direct'),
            deliveryEstimate: 'Standard Tracked Shipping'
          };
          const sent = await sendSupplierProcurementEmail({
            toEmail,
            supplierName,
            order: syntheticOrder,
            item,
            distanceMiles: ranked.bestMatch?.distanceMiles || 0,
            buyerLocation: buyerGeo.label
          });
          emailed = true;
          emailId = sent && sent.id ? String(sent.id) : '';
          await recordOutreachEntry({
            orderNumber: syntheticOrder.orderNumber,
            channel: syntheticOrder.trafficSource || 'Direct',
            sku: item.id,
            itemName: item.name,
            qty: item.qty,
            buyerLocation: buyerGeo.label,
            supplierName,
            supplierEmail: toEmail,
            supplierLocation: ranked.bestMatch?.supplierLocation || '',
            sourceUrl: resolvedBuyUrl,
            distanceMiles: ranked.bestMatch?.distanceMiles || 0,
            estimatedDays: ranked.bestMatch?.estimatedDays || '',
            outreachStatus: 'emailed_supplier',
            emailId
          }).catch(() => {});
        }

        return res.status(200).json({
          ok: true,
          buyerGeo,
          item,
          order: targetOrder,
          sortBy,
          strategy,
          retailPrice,
          cheapestWholesaleLinks,
          bestMatch: bestMatchOut,
          recommendedStore: bestMatchOut,
          alternatives: altsOut,
          liveCheck,
          directBuyUrl: resolvedBuyUrl,
          emailed,
          email_id: emailId
        });
      }

      if (action === 'record_channel_sale') {
        const hookSecret = (process.env.CHANNEL_WEBHOOK_SECRET || '').trim();
        const headerSecret = String(req.headers?.['x-bazaar-channel-secret'] || '').trim();
        const isWebhookAuthed = Boolean(hookSecret && headerSecret && headerSecret === hookSecret);
        if (!isWebhookAuthed) {
          const auth = _requireAdmin(req);
          if (!auth.ok) {
            return res.status(auth.status).json({ ok: false, error: auth.error });
          }
        }
        const channel = normalizeSource(String(body.channel || 'Direct'), '');
        const orderNumber = String(body.orderNumber || ('MKT-' + Date.now().toString(36).toUpperCase())).trim().slice(0, 60);
        const customerName = String(body.customerName || 'Marketplace Buyer').trim().slice(0, 120);
        const customerEmail = String(body.customerEmail || '').trim().slice(0, 160);
        const customerPhone = String(body.customerPhone || '').trim().slice(0, 40);
        const shippingAddress = String(body.shippingAddress || '').trim().slice(0, 300);
        const items = _normalizeItems(body.items);
        if (items.length === 0) {
          return res.status(400).json({ ok: false, error: 'Include at least one item in items[].' });
        }
        const computedSub = items.reduce((s, it) => s + (Number(it.price || 0) * Math.max(1, Number(it.qty) || 1)), 0);
        const totalPaid = Number(body.totalPaid ?? computedSub) || computedSub;

        const orderObj = {
          orderNumber,
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          items,
          subtotal: computedSub,
          shippingCost: Math.max(0, totalPaid - computedSub),
          totalPaid,
          deliveryEstimate: `${channel} Marketplace Fulfillment`,
          trafficSource: channel,
          status: 'received'
        };
        await upsertOrder(orderObj);
        await recordBuyerEvent({
          platform: 'bazaar',
          eventType: 'purchase_verified',
          productId: String(body.items?.[0]?.id || ''),
          productName: items.map(i => i.name).join(', ').slice(0, 140),
          price: totalPaid,
          source: channel,
          buyerEmail: customerEmail,
          pagePath: '/channel-sale',
          meta: { orderNumber, channel }
        }).catch(() => {});

        const sourcingSummary = await runOrderSourcing(orderObj, {
          sendEmailFn: isEmailConfigured() ? sendSupplierProcurementEmail : null
        }).catch(() => null);

        let ownerAlertId = '';
        if (isEmailConfigured()) {
          try {
            const sent = await sendOwnerOrderPaidAlert(orderObj, sourcingSummary);
            ownerAlertId = sent && sent.id ? String(sent.id) : '';
            if (ownerAlertId) await markOwnerAlertSent(orderNumber, ownerAlertId).catch(() => {});
          } catch (_) {}
        }

        return res.status(200).json({
          ok: true,
          order: orderObj,
          channel,
          sourcing: sourcingSummary,
          owner_alert_sent: Boolean(ownerAlertId)
        });
      }

      if (action !== 'order_received' && action !== 'order_shipped') {
        return res.status(400).json({ ok: false, error: 'Unsupported action.' });
      }

      if (action === 'order_shipped') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
      }

      if (!isEmailConfigured()) {
        return res.status(503).json({
          ok: false,
          code: 'EMAIL_NOT_CONFIGURED',
          error: 'Email infrastructure is not configured yet — add RESEND_API_KEY in Vercel Environment Variables.'
        });
      }

      const orderNumber = String(body.orderNumber || ('BZR-' + Date.now().toString(36).toUpperCase().slice(-8))).trim();
      let existing = null;
      try {
        existing = await getOrder(orderNumber);
      } catch (dbErr) {
        console.warn('[BAZAAR ORDER DB LOOKUP WARN]', dbErr.message);
      }

      const customerEmail = String(body.to || body.customerEmail || (existing && existing.customerEmail) || '').trim();
      if (!EMAIL_RE.test(customerEmail)) {
        return res.status(400).json({ ok: false, error: 'Enter a valid recipient email address.' });
      }

      const items = _normalizeItems(body.items);
      const mergedItems = items.length > 0 ? items : (existing && existing.items) || [];
      const subtotal = Number(body.subtotal ?? (existing && existing.subtotal) ?? 0) || 0;
      const shippingCost = Number(body.shippingCost ?? (existing && existing.shippingCost) ?? 0) || 0;
      const totalPaid = Number(body.totalPaid ?? (existing && existing.totalPaid) ?? (subtotal + shippingCost)) || 0;

      const order = {
        orderNumber,
        customerName: String(body.customerName || (existing && existing.customerName) || 'Customer').trim(),
        customerEmail,
        customerPhone: String(body.customerPhone || (existing && existing.customerPhone) || '').trim(),
        shippingAddress: String(body.shippingAddress || (existing && existing.shippingAddress) || '').trim(),
        items: mergedItems,
        subtotal,
        shippingCost,
        totalPaid,
        deliveryEstimate: String(body.deliveryEstimate || (existing && existing.deliveryEstimate) || '').trim(),
        status: action === 'order_shipped' ? 'shipped' : 'received'
      };

      const force = Boolean(body.force);

      if (action === 'order_received') {
        if (existing && existing.receivedEmailId && !force) {
          return res.status(200).json({
            ok: true,
            email_sent: true,
            already_sent: true,
            email_id: existing.receivedEmailId,
            order_number: orderNumber,
            to: customerEmail
          });
        }
        try {
          await upsertOrder(order);
        } catch (dbErr) {
          console.warn('[BAZAAR ORDER DB SAVE WARN]', dbErr.message);
        }
        const sent = await sendOrderReceivedEmail(order);
        const emailId = sent && sent.id ? String(sent.id) : '';
        try {
          await markReceivedEmailSent(orderNumber, emailId);
        } catch (dbErr) {
          console.warn('[BAZAAR ORDER DB MARK WARN]', dbErr.message);
        }
        if (!existing || !existing.ownerAlertEmailId || force) {
          try {
            const ownerSent = await sendOwnerOrderPaidAlert(order);
            if (ownerSent && ownerSent.id) {
              await markOwnerAlertSent(orderNumber, ownerSent.id);
            }
          } catch (ownerErr) {
            console.warn('[BAZAAR ORDER OWNER ALERT WARN]', ownerErr.message);
          }
        }
        return res.status(200).json({
          ok: true,
          email_sent: true,
          email_id: emailId,
          order_number: orderNumber,
          to: customerEmail
        });
      }

      // action === 'order_shipped'
      const carrier = String(body.carrier || (existing && existing.carrier) || 'Bazaar Express Fulfillment').trim();
      const trackingSlug = orderNumber.replace(/[^A-Z0-9]/gi, '').slice(-6) || 'ORDER';
      const trackingNumber = String(
        body.trackingNumber || (existing && existing.trackingNumber) || `BZRTRK-${trackingSlug}-${Math.floor(1000 + Math.random() * 9000)}`
      ).trim();

      if (existing && existing.shippedEmailId && !force) {
        return res.status(200).json({
          ok: true,
          email_sent: true,
          already_sent: true,
          email_id: existing.shippedEmailId,
          order_number: orderNumber,
          tracking_number: trackingNumber,
          carrier,
          to: customerEmail
        });
      }

      try {
        await upsertOrder(order);
      } catch (dbErr) {
        console.warn('[BAZAAR ORDER DB SAVE WARN]', dbErr.message);
      }

      const shippedOrder = {
        ...order,
        carrier,
        trackingNumber,
        eta: String(body.eta || order.deliveryEstimate || '').trim()
      };
      const sent = await sendOrderShippedEmail(shippedOrder);
      const emailId = sent && sent.id ? String(sent.id) : '';
      try {
        await markShipped(orderNumber, { carrier, trackingNumber, emailId });
      } catch (dbErr) {
        console.warn('[BAZAAR ORDER DB SHIP MARK WARN]', dbErr.message);
      }
      return res.status(200).json({
        ok: true,
        email_sent: true,
        email_id: emailId,
        order_number: orderNumber,
        tracking_number: trackingNumber,
        carrier,
        to: customerEmail
      });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('[BAZAAR ORDER EMAIL ERROR]', err);
    return res.status(err.statusCode || 500).json({
      ok: false,
      error: err.message || 'Failed to send order notification email.'
    });
  }
}

module.exports = handler;
