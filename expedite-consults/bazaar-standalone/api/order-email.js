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
const {
  listProductReviews,
  addProductReview,
  voteReviewHelpful,
  listProductQa,
  addProductQuestion,
  answerProductQuestion,
  lookupBuyerOrders,
  createReturnRequest,
  submitBestOffer,
  listProductOffers,
  createPriceAlert,
  listPriceAlerts,
  SUB_INTERVALS,
  createSubscription,
  listSubscriptions,
  updateSubscriptionStatus,
  issueGiftCard,
  getGiftCard
} = require('./_lib/community');
const {
  MODEL_ID: VIDEO_MODEL_ID,
  isGeminiVideoConfigured,
  isBlobConfigured,
  getMergedVideoMap,
  getProductVideo,
  startGeminiProductVideo,
  pollGeminiProductVideo
} = require('./_lib/videos');
const {
  listUserListings,
  createUserListing,
  deleteUserListing,
  findProductImagesAndSuggestions
} = require('./_lib/seller-listings');
const {
  listEatKitchens,
  addEatKitchen,
  removeEatKitchen,
  getRouteSteps,
  suggestUsAddresses
} = require('./_lib/eats');
const {
  discoverLocalPlaces,
  addLocalLocation
} = require('./_lib/global-places');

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
      if (action === 'reviews') {
        const productId = String(req.query?.product_id || '').trim();
        if (!productId) return res.status(400).json({ ok: false, error: 'Missing product_id.' });
        const data = await listProductReviews(productId);
        return res.status(200).json({ ok: true, product_id: productId, ...data });
      }
      if (action === 'qa') {
        const productId = String(req.query?.product_id || '').trim();
        if (!productId) return res.status(400).json({ ok: false, error: 'Missing product_id.' });
        const questions = await listProductQa(productId);
        return res.status(200).json({ ok: true, product_id: productId, questions });
      }
      if (action === 'order_lookup') {
        const orderNumber = String(req.query?.order_number || '').trim();
        const email = String(req.query?.email || '').trim().toLowerCase();
        if (!orderNumber && (!email || !EMAIL_RE.test(email))) {
          return res.status(400).json({ ok: false, error: 'Enter an order number or valid email address.' });
        }
        const orders = await lookupBuyerOrders({ orderNumber, email });
        return res.status(200).json({ ok: true, orders });
      }
      if (action === 'offers') {
        const productId = String(req.query?.product_id || '').trim();
        if (!productId) return res.status(400).json({ ok: false, error: 'Missing product_id.' });
        const offerSummary = await listProductOffers(productId);
        return res.status(200).json({ ok: true, product_id: productId, ...offerSummary });
      }
      if (action === 'price_alerts') {
        const email = String(req.query?.email || '').trim().toLowerCase();
        if (!email || !EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: 'Valid email is required.' });
        const alerts = await listPriceAlerts(email);
        return res.status(200).json({ ok: true, alerts });
      }
      if (action === 'subscriptions') {
        const email = String(req.query?.email || '').trim().toLowerCase();
        if (!email || !EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: 'Valid email is required.' });
        const subscriptions = await listSubscriptions(email);
        return res.status(200).json({ ok: true, subscriptions });
      }
      if (action === 'gift_card_balance') {
        const code = String(req.query?.code || '').trim().toUpperCase();
        if (!code) return res.status(400).json({ ok: false, error: 'Gift card code is required.' });
        const card = await getGiftCard(code);
        if (!card) {
          return res.status(200).json({ ok: true, found: false, error: 'Gift card code not found.' });
        }
        return res.status(200).json({
          ok: true,
          found: true,
          card: {
            code: card.code,
            initialAmount: card.initialAmount,
            balance: card.balance,
            status: card.status,
            recipientName: card.recipientName,
            createdAt: card.createdAt
          }
        });
      }
      if (action === 'product_videos') {
        const { staticMap, genMap, merged } = await getMergedVideoMap();
        return res.status(200).json({
          ok: true,
          configured: isGeminiVideoConfigured(),
          blob_configured: isBlobConfigured(),
          model: VIDEO_MODEL_ID,
          default_duration: 15,
          prebuilt_count: Object.keys(staticMap).length,
          generated_count: Object.keys(genMap).length,
          total_videos: Object.keys(merged).length,
          generated_videos: genMap
        });
      }
      if (action === 'product_video') {
        const productId = String(req.query?.product_id || '').trim();
        if (!productId) return res.status(400).json({ ok: false, error: 'Missing product_id.' });
        const video = await getProductVideo(productId);
        return res.status(200).json({ ok: true, product_id: productId, video });
      }
      if (action === 'poll_product_video') {
        const id = String(req.query?.id || '').trim();
        if (!id) return res.status(400).json({ ok: false, error: 'Missing generation id.' });
        try {
          const pollOut = await pollGeminiProductVideo({
            interactionId: id,
            productId: String(req.query?.product_id || '').trim(),
            productName: String(req.query?.product_name || '').trim(),
            duration: parseInt(req.query?.duration, 10) || 15,
            aspectRatio: String(req.query?.aspect_ratio || '16:9'),
            resolution: String(req.query?.resolution || '720p'),
            coverUrl: String(req.query?.cover_url || '')
          });
          return res.status(200).json(pollOut);
        } catch (vidErr) {
          return res.status(vidErr.statusCode || 500).json({ ok: false, error: vidErr.message || 'Error polling video status.' });
        }
      }
      if (action === 'user_listings') {
        res.setHeader('Cache-Control', 'no-store');
        const listings = await listUserListings({
          cat: String(req.query?.cat || '').trim(),
          q: String(req.query?.q || '').trim(),
          sellerEmail: String(req.query?.seller_email || '').trim(),
          limit: parseInt(req.query?.limit, 10) || 100
        });
        return res.status(200).json({ ok: true, count: listings.length, listings });
      }
      if (action === 'my_location') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'private, no-store, max-age=0');
        const safeDecode = (v) => {
          const s = String(v || '').trim();
          if (!s) return '';
          try { return decodeURIComponent(s); } catch (_) { return s; }
        };
        const h = req.headers || {};
        const lat = parseFloat(String(h['x-vercel-ip-latitude'] || ''));
        const lng = parseFloat(String(h['x-vercel-ip-longitude'] || ''));
        const city = safeDecode(h['x-vercel-ip-city']);
        const region = safeDecode(h['x-vercel-ip-country-region']);
        const country = safeDecode(h['x-vercel-ip-country']).toUpperCase();
        const rawPostal = safeDecode(h['x-vercel-ip-postal-code']);
        const zip = country === 'US' || !country
          ? rawPostal.replace(/\D+/g, '').slice(0, 5)
          : rawPostal;
        const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
        const label = [city, region, zip, country && country !== 'US' ? country : ''].filter(Boolean).join(', ');
        return res.status(200).json({
          ok: true,
          detected: hasCoords || Boolean(zip || city),
          lat: hasCoords ? lat : null,
          lng: hasCoords ? lng : null,
          city,
          region,
          zip,
          postal: zip,
          country,
          distanceUnit: ['US', 'GB'].includes(country) ? 'mi' : (country ? 'km' : 'mi'),
          label,
          source: 'vercel_geo'
        });
      }
      if (action === 'address_suggest') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
        const h = req.headers || {};
        let sLat = req.query?.lat != null ? req.query.lat : null;
        let sLng = req.query?.lng != null ? req.query.lng : null;
        if (sLat == null || sLng == null) {
          const hLat = parseFloat(String(h['x-vercel-ip-latitude'] || ''));
          const hLng = parseFloat(String(h['x-vercel-ip-longitude'] || ''));
          if (Number.isFinite(hLat) && Number.isFinite(hLng) && !(hLat === 0 && hLng === 0)) {
            sLat = hLat;
            sLng = hLng;
          }
        }
        const out = await suggestUsAddresses({
          q: String(req.query?.q || '').trim(),
          lat: sLat,
          lng: sLng,
          country: String(req.query?.country || safeDecode(h['x-vercel-ip-country']) || '').trim().toUpperCase(),
          limit: parseInt(req.query?.limit, 10) || 6
        });
        return res.status(200).json(out);
      }
      if (action === 'route_steps') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'private, no-store, max-age=0');
        const safeDecode = (v) => {
          const s = String(v || '').trim();
          if (!s) return '';
          try { return decodeURIComponent(s); } catch (_) { return s; }
        };
        const destination = String(req.query?.destination || '').trim();
        const destName = String(req.query?.destName || destination).trim();
        if (!destination && !destName) {
          return res.status(400).json({ ok: false, error: 'destination query parameter is required.' });
        }
        let origin = String(req.query?.origin || '').trim();
        let originLat = req.query?.originLat != null ? req.query.originLat : null;
        let originLng = req.query?.originLng != null ? req.query.originLng : null;
        const h = req.headers || {};
        if (!origin && originLat == null && originLng == null) {
          const hLat = parseFloat(String(h['x-vercel-ip-latitude'] || ''));
          const hLng = parseFloat(String(h['x-vercel-ip-longitude'] || ''));
          if (Number.isFinite(hLat) && Number.isFinite(hLng) && !(hLat === 0 && hLng === 0)) {
            originLat = hLat;
            originLng = hLng;
            origin = [safeDecode(h['x-vercel-ip-city']), safeDecode(h['x-vercel-ip-country-region']), safeDecode(h['x-vercel-ip-postal-code'])].filter(Boolean).join(', ');
          }
        }
        const routeOut = await getRouteSteps({
          origin,
          originLat,
          originLng,
          destination,
          destName,
          destLat: req.query?.destLat != null ? req.query.destLat : null,
          destLng: req.query?.destLng != null ? req.query.destLng : null,
          mode: String(req.query?.mode || 'driving').trim(),
          country: String(req.query?.country || safeDecode(h['x-vercel-ip-country']) || '').trim().toUpperCase(),
          unit: String(req.query?.unit || '').trim().toLowerCase()
        });
        return res.status(200).json(routeOut);
      }
      if (action === 'eats_catalog') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
        const h = req.headers || {};
        const safeHdr = (v) => { try { return decodeURIComponent(String(v || '').trim()); } catch (_) { return String(v || '').trim(); } };
        const out = await listEatKitchens({
          zip: String(req.query?.zip || '').trim(),
          location: String(req.query?.location || '').trim(),
          country: String(req.query?.country || safeHdr(h['x-vercel-ip-country']) || '').trim().toUpperCase(),
          lat: req.query?.lat != null ? req.query.lat : null,
          lng: req.query?.lng != null ? req.query.lng : null,
          venue: String(req.query?.venue || 'all').trim(),
          cuisine: String(req.query?.cuisine || 'all').trim(),
          q: String(req.query?.q || '').trim()
        });
        return res.status(200).json({ ok: true, source: 'Bazaar Eat', ...out });
      }
      if (action === 'local_places') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
        const h = req.headers || {};
        const safeHdr = (v) => { try { return decodeURIComponent(String(v || '').trim()); } catch (_) { return String(v || '').trim(); } };
        const out = await discoverLocalPlaces({
          vertical: String(req.query?.vertical || 'all').trim(),
          query: String(req.query?.location || req.query?.q || '').trim(),
          postal: String(req.query?.zip || req.query?.postal || '').trim(),
          country: String(req.query?.country || safeHdr(h['x-vercel-ip-country']) || 'US').trim().toUpperCase(),
          lat: req.query?.lat != null && req.query?.lat !== '' ? Number(req.query.lat) : null,
          lng: req.query?.lng != null && req.query?.lng !== '' ? Number(req.query.lng) : null,
          radiusKm: Number(req.query?.radiusKm) || 15
        });
        return res.status(200).json(out);
      }
      return res.status(400).json({ ok: false, error: 'Unsupported action' });
    }

    if (req.method === 'POST') {
      const body = _readJson(req);
      const action = String(body.action || '').trim().toLowerCase();

      if (action === 'add_review') {
        const productId = String(body.productId || '').trim();
        const rating = Math.round(Number(body.rating) || 0);
        const title = String(body.title || '').trim();
        const revBody = String(body.body || '').trim();
        if (!productId) return res.status(400).json({ ok: false, error: 'Missing productId.' });
        if (rating < 1 || rating > 5) return res.status(400).json({ ok: false, error: 'Rating must be between 1 and 5.' });
        if (!title && revBody.length < 4) return res.status(400).json({ ok: false, error: 'Enter a headline or short review.' });
        const session = _parseSessionFromReq(req);
        let verifiedPurchase = Boolean(session);
        const buyerEmail = String(body.customerEmail || '').trim().toLowerCase();
        if (!verifiedPurchase && buyerEmail && EMAIL_RE.test(buyerEmail)) {
          const pastOrders = await lookupBuyerOrders({ email: buyerEmail }).catch(() => []);
          verifiedPurchase = pastOrders.length > 0;
        }
        const review = await addProductReview({
          productId,
          authorName: body.authorName || 'Bazaar Shopper',
          rating,
          title: title || revBody.slice(0, 60),
          body: revBody || title,
          verifiedPurchase
        });
        return res.status(201).json({ ok: true, review });
      }

      if (action === 'helpful_review') {
        const reviewId = String(body.reviewId || '').trim();
        if (!reviewId) return res.status(400).json({ ok: false, error: 'Missing reviewId.' });
        const helpfulCount = await voteReviewHelpful(reviewId);
        return res.status(200).json({ ok: true, helpfulCount });
      }

      if (action === 'add_question') {
        const productId = String(body.productId || '').trim();
        const question = String(body.question || '').trim();
        if (!productId) return res.status(400).json({ ok: false, error: 'Missing productId.' });
        if (question.length < 5) return res.status(400).json({ ok: false, error: 'Please enter a complete question.' });
        const qa = await addProductQuestion({
          productId,
          authorName: body.authorName || 'Bazaar Shopper',
          question
        });
        return res.status(201).json({ ok: true, qa });
      }

      if (action === 'answer_question') {
        const qaId = String(body.qaId || '').trim();
        const answer = String(body.answer || '').trim();
        if (!qaId || answer.length < 2) return res.status(400).json({ ok: false, error: 'Missing qaId or answer.' });
        const qa = await answerProductQuestion({
          qaId,
          answer,
          answeredBy: body.answeredBy || 'Bazaar Seller / Community'
        });
        return res.status(200).json({ ok: true, qa });
      }

      if (action === 'request_return') {
        const orderNumber = String(body.orderNumber || '').trim();
        const reason = String(body.reason || '').trim();
        if (!orderNumber || !reason) return res.status(400).json({ ok: false, error: 'Order number and return reason are required.' });
        const returnRequest = await createReturnRequest({
          orderNumber,
          customerEmail: body.customerEmail || '',
          reason,
          resolution: body.resolution || 'refund',
          notes: body.notes || ''
        });
        return res.status(201).json({ ok: true, returnRequest });
      }

      if (action === 'make_offer') {
        const productId = String(body.productId || '').trim();
        const listPrice = parseFloat(body.listPrice);
        const offerPrice = parseFloat(body.offerPrice);
        if (!productId || !Number.isFinite(listPrice) || listPrice <= 0 || !Number.isFinite(offerPrice) || offerPrice <= 0) {
          return res.status(400).json({ ok: false, error: 'Valid productId, listPrice, and offerPrice are required.' });
        }
        const offer = await submitBestOffer({
          productId,
          productName: body.productName || 'Bazaar Item',
          buyerName: body.buyerName || 'Bazaar Shopper',
          buyerEmail: body.buyerEmail || '',
          listPrice,
          offerPrice,
          note: body.note || ''
        });
        return res.status(201).json({ ok: true, offer });
      }

      if (action === 'set_price_alert') {
        const productId = String(body.productId || '').trim();
        const targetPrice = parseFloat(body.targetPrice);
        if (!productId || !Number.isFinite(targetPrice) || targetPrice <= 0) {
          return res.status(400).json({ ok: false, error: 'Valid productId and targetPrice are required.' });
        }
        const alert = await createPriceAlert({
          productId,
          productName: body.productName || 'Bazaar Item',
          currentPrice: parseFloat(body.currentPrice) || targetPrice,
          targetPrice,
          email: body.email || ''
        });
        return res.status(201).json({ ok: true, alert });
      }

      if (action === 'create_subscription') {
        const productId = String(body.productId || '').trim();
        const listPrice = parseFloat(body.listPrice);
        const customerEmail = String(body.customerEmail || body.email || '').trim().toLowerCase();
        if (!productId || !Number.isFinite(listPrice) || listPrice <= 0 || !EMAIL_RE.test(customerEmail)) {
          return res.status(400).json({ ok: false, error: 'Valid productId, listPrice, and customerEmail are required.' });
        }
        const subscription = await createSubscription({
          productId,
          productName: body.productName || 'Bazaar Item',
          listPrice,
          qty: parseInt(body.qty, 10) || 1,
          intervalKey: SUB_INTERVALS[body.intervalKey] ? body.intervalKey : 'monthly',
          customerName: body.customerName || 'Bazaar Subscriber',
          customerEmail
        });
        return res.status(201).json({ ok: true, subscription });
      }

      if (action === 'update_subscription') {
        const id = String(body.id || '').trim();
        const status = String(body.status || '').trim().toLowerCase();
        if (!id || !['active', 'paused', 'cancelled'].includes(status)) {
          return res.status(400).json({ ok: false, error: 'Provide subscription id and valid status (active, paused, or cancelled).' });
        }
        const session = _parseSessionFromReq(req);
        const subscription = await updateSubscriptionStatus({
          id,
          email: body.email || session?.email || '',
          status,
          isAdmin: Boolean(session && session.role === 'admin')
        });
        if (!subscription) {
          return res.status(404).json({ ok: false, error: 'Subscription not found or unauthorized.' });
        }
        return res.status(200).json({ ok: true, subscription });
      }

      if (action === 'issue_gift_card') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
        const amount = parseFloat(body.amount);
        if (!Number.isFinite(amount) || amount < 5 || amount > 1000) {
          return res.status(400).json({ ok: false, error: 'Gift card amount must be between $5 and $1,000.' });
        }
        const card = await issueGiftCard({
          amount,
          recipientName: body.recipientName || '',
          recipientEmail: body.recipientEmail || '',
          senderName: body.senderName || '',
          message: body.message || '',
          orderNumber: body.orderNumber || ''
        });
        return res.status(201).json({ ok: true, card });
      }

      if (action === 'generate_product_video') {
        const productId = String(body.productId || '').trim();
        const productName = String(body.productName || '').trim();
        const customPrompt = String(body.prompt || body.customPrompt || '').trim();
        if (!productName && customPrompt.length < 4) {
          return res.status(400).json({ ok: false, error: 'Provide productName or a descriptive custom prompt.' });
        }
        if (!isGeminiVideoConfigured()) {
          return res.status(503).json({
            ok: false,
            code: 'GEMINI_NOT_CONFIGURED',
            error: 'Add GEMINI_API_KEY in Bazaar Vercel Environment Variables to generate new 15s Gemini AI commercials.'
          });
        }
        try {
          const started = await startGeminiProductVideo({
            productId: productId || ('custom_' + Date.now().toString(36)),
            productName: productName || 'Bazaar Featured Product',
            price: String(body.price || ''),
            category: String(body.category || ''),
            imageUrl: String(body.imageUrl || ''),
            duration: parseInt(body.duration, 10) || 15,
            aspectRatio: String(body.aspectRatio || '16:9'),
            resolution: String(body.resolution || '720p'),
            withSound: body.withSound !== false,
            customPrompt
          });
          return res.status(started.status === 'completed' ? 200 : 201).json(started);
        } catch (vidErr) {
          return res.status(vidErr.statusCode || 500).json({ ok: false, error: vidErr.message || 'Failed to start Gemini AI video generation.' });
        }
      }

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

      if (action === 'find_product_image') {
        const description = String(body.description || '').trim();
        const title = String(body.title || '').trim();
        if (description.length < 3 && title.length < 3) {
          return res.status(400).json({ ok: false, error: 'Please describe your product first (at least a few words).' });
        }
        const out = await findProductImagesAndSuggestions({
          description,
          title,
          category: String(body.category || '').trim(),
          generateAi: Boolean(body.generateAi)
        });
        return res.status(200).json({ ok: true, ...out });
      }

      if (action === 'create_user_listing') {
        const description = String(body.description || '').trim();
        const title = String(body.title || '').trim();
        const price = Number(body.price || 0);
        const sellerEmail = String(body.sellerEmail || '').trim().toLowerCase();
        if (description.length < 3 && title.length < 3) {
          return res.status(400).json({ ok: false, error: 'Enter a product description or title.' });
        }
        if (!Number.isFinite(price) || price < 1 || price > 25000) {
          return res.status(400).json({ ok: false, error: 'Enter a valid price between $1 and $25,000.' });
        }
        if (!EMAIL_RE.test(sellerEmail)) {
          return res.status(400).json({ ok: false, error: 'Enter a valid seller email for order & shipping alerts.' });
        }
        const product = await createUserListing({
          title,
          description,
          category: String(body.category || '').trim(),
          condition: String(body.condition || '').trim(),
          price,
          quantity: parseInt(body.quantity, 10) || 1,
          imageUrl: String(body.imageUrl || '').trim(),
          imageSource: String(body.imageSource || 'auto').trim(),
          gallery: Array.isArray(body.gallery) ? body.gallery : [],
          sellerName: String(body.sellerName || '').trim(),
          sellerEmail,
          payoutMethod: String(body.payoutMethod || 'bank_ach').trim(),
          payoutHandle: String(body.payoutHandle || '').trim(),
          fulfillmentMode: 'bazaar_consignment'
        });
        return res.status(200).json({ ok: true, listing: product, product });
      }

      if (action === 'delete_user_listing') {
        const id = String(body.id || '').trim();
        const sellerEmail = String(body.sellerEmail || '').trim().toLowerCase();
        const session = _parseSessionFromReq(req);
        const isAdmin = Boolean(session && session.role === 'admin');
        if (!isAdmin && !EMAIL_RE.test(sellerEmail)) {
          return res.status(400).json({ ok: false, error: 'Seller email is required to manage this listing.' });
        }
        const out = await deleteUserListing({ id, sellerEmail, isAdmin });
        if (!out.ok) {
          return res.status(404).json({ ok: false, error: out.error || 'Listing not found.' });
        }
        return res.status(200).json({ ok: true, id: out.id });
      }

      if (action === 'eats_add_kitchen') {
        const auth = _requireAdmin(req);
        if (!auth.ok) {
          return res.status(auth.status).json({ ok: false, error: auth.error });
        }
        const name = String(body.name || '').trim();
        const address = String(body.address || '').trim();
        if (!name || !address || !Array.isArray(body.menu) || body.menu.length === 0) {
          return res.status(400).json({ ok: false, error: 'Kitchen name, address, and at least one menu item are required.' });
        }
        const kitchen = await addEatKitchen(body);
        return res.status(200).json({ ok: true, kitchen });
      }

      if (action === 'eats_submit_kitchen') {
        const name = String(body.name || '').trim();
        const address = String(body.address || '').trim();
        const contactEmail = String(body.contactEmail || '').trim().toLowerCase();
        const rawMenu = Array.isArray(body.menu) ? body.menu : [];
        const cleanMenu = rawMenu
          .filter(m => m && String(m.item || '').trim().length >= 2)
          .slice(0, 8)
          .map(m => ({
            item: String(m.item).trim(),
            price: String(m.price || `$${Math.max(4, Number(m.numPrice || 14)).toFixed(0)}`),
            numPrice: Math.max(4, Number(m.numPrice ?? parseFloat(String(m.price || '14').replace(/[^0-9.]/g, ''))) || 14),
            desc: String(m.desc || 'Prepared fresh to order').trim(),
            img: String(m.img || '').trim()
          }));
        if (name.length < 2 || address.length < 4) {
          return res.status(400).json({ ok: false, error: 'Kitchen name and street address are required.' });
        }
        if (!EMAIL_RE.test(contactEmail)) {
          return res.status(400).json({ ok: false, error: 'Valid contact email is required for kitchen order alerts.' });
        }
        if (!cleanMenu.length) {
          return res.status(400).json({ ok: false, error: 'Add at least 1 signature dish with name and price.' });
        }
        const kitchen = await addEatKitchen({ ...body, name, address, contactEmail, menu: cleanMenu });
        return res.status(200).json({ ok: true, kitchen });
      }

      if (action === 'eats_delete_kitchen') {
        const id = String(body.id || '').trim();
        const contactEmail = String(body.contactEmail || '').trim().toLowerCase();
        const session = _parseSessionFromReq(req);
        const isAdmin = Boolean(session && session.role === 'admin');
        if (!isAdmin && !EMAIL_RE.test(contactEmail)) {
          return res.status(400).json({ ok: false, error: 'Contact email required to pause/remove kitchen.' });
        }
        const out = await removeEatKitchen({ id, contactEmail, isAdmin });
        if (!out.ok) return res.status(404).json({ ok: false, error: out.error || 'Kitchen not found.' });
        return res.status(200).json({ ok: true, id: out.id });
      }

      if (action === 'add_local_location') {
        const name = String(body.name || '').trim();
        const vertical = String(body.vertical || 'department_store').trim().toLowerCase();
        const city = String(body.city || '').trim();
        const countryCode = String(body.country_code || body.countryCode || 'US').trim().toUpperCase();
        if (name.length < 2 || (!city && !body.address)) {
          return res.status(400).json({ ok: false, error: 'Name and city or address are required.' });
        }
        const location = await addLocalLocation({ ...body, name, vertical, city, country_code: countryCode });
        return res.status(200).json({ ok: true, location });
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
