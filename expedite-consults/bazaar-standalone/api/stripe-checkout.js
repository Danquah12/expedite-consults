// Serverless Stripe Hosted Checkout & verification endpoint for Bazaar.
const Stripe = require('stripe');
const { getOrder, upsertOrder, markPaidReceived } = require('./_lib/orders');
const {
  isEmailConfigured,
  sendOrderReceivedEmail,
  sendOwnerCheckoutStartedAlert,
  sendOwnerOrderPaidAlert,
  sendOwnerLowStockAlert,
  sendSupplierProcurementEmail
} = require('./_lib/email');
const { recordBuyerEvent, normalizeSource } = require('./_lib/tracking');
const { checkCartStock, deductStockForOrder } = require('./_lib/inventory');
const { runOrderSourcing } = require('./_lib/sourcing');
const { isCourierDbConfigured, provisionFoodDeliveryFromOrder } = require('./_lib/courier');
const {
  SUB_INTERVALS,
  createSubscription,
  listSubscriptions,
  issueGiftCard,
  getGiftCard,
  deductGiftCardBalance
} = require('./_lib/community');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const BAZAAR_COUPONS = {
  CLIP10: { pct: 10, label: 'Clipped 10% Storefront Coupon', minSubtotal: 0 },
  WELCOME10: { pct: 10, label: 'Welcome 10% Off', minSubtotal: 0 },
  WINTER15: { pct: 15, label: 'Winter Edit 15% Off ($50+)', minSubtotal: 50 },
  BAZAAR20: { pct: 20, label: 'Bazaar VIP 20% Off ($100+)', minSubtotal: 100 }
};

function _resolveCoupon(rawCode, subtotal = 0) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    return { valid: false, code: '', pct: 0, label: '', discountUsd: 0, reason: 'Enter a promo code.' };
  }
  const rule = BAZAAR_COUPONS[code];
  if (!rule) {
    return { valid: false, code, pct: 0, label: '', discountUsd: 0, reason: `Unknown promo code "${code}".` };
  }
  const sub = Math.max(0, Number(subtotal) || 0);
  if (sub < rule.minSubtotal) {
    return { valid: false, code, pct: 0, label: rule.label, discountUsd: 0, reason: `${code} requires a $${rule.minSubtotal}+ subtotal.` };
  }
  const discountUsd = Number((sub * (rule.pct / 100)).toFixed(2));
  return { valid: true, code, pct: rule.pct, label: rule.label, discountUsd, reason: '' };
}

function _getSecretKey() {
  return (process.env.STRIPE_SECRET_KEY || '').trim();
}

function _getStripe() {
  const key = _getSecretKey();
  if (!key) throw new Error('STRIPE_SECRET_KEY is not configured.');
  if (!globalThis._bzrStripe || globalThis._bzrStripeKey !== key) {
    globalThis._bzrStripe = new Stripe(key);
    globalThis._bzrStripeKey = key;
  }
  return globalThis._bzrStripe;
}

function _readJson(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body || '{}'); } catch (_) { return {}; }
  }
  return req.body;
}

function _resolveReturnOrigin(rawOrigin, req) {
  const candidate = String(rawOrigin || '').trim().replace(/\/+$/, '');
  if (
    candidate &&
    (
      /^https:\/\/(bazaar-standalone\.vercel\.app|noctis\.social|www\.noctis\.social|[\w-]+\.vercel\.app)$/i.test(candidate) ||
      /^http:\/\/localhost:\d+$/i.test(candidate)
    )
  ) {
    return candidate;
  }
  return _getOrigin(req);
}

function _buildFoodProvisionPayload(session, order) {
  const meta = session?.metadata || {};
  const items = Array.isArray(order?.items) ? order.items : [];
  const isFoodOrder =
    meta.provision_delivery === 'true' ||
    meta.order_type === 'bazaar_eat' ||
    items.some((i) => /^eat_/i.test(String(i?.id || ''))) ||
    /bazaar eat/i.test(String(meta.shipping_label || '')) ||
    /bazaar eat/i.test(String(order?.deliveryEstimate || ''));
  if (!isFoodOrder) return null;

  const firstItemName = String(items[0]?.name || '');
  const inferredRestaurant = firstItemName.includes(' — ') ? firstItemName.split(' — ')[0].trim() : '';
  const storeName = String(meta.restaurant_name || inferredRestaurant || 'Bazaar Eat Kitchen').trim();
  const itemsText = items.map((i) => `${i.name || 'Dish'} x${Math.max(1, Number(i.qty) || 1)}`).join(', ');
  const shippingCost = Number(order?.shippingCost || 0);
  return {
    orderNumber: order.orderNumber,
    stripeSessionId: String(session.id || '').trim(),
    storeName,
    pickupAddress: String(meta.pickup_address || storeName).trim(),
    pickupPhone: String(meta.pickup_phone || '').trim(),
    pickupLat: meta.pickup_lat !== undefined && meta.pickup_lat !== '' ? Number(meta.pickup_lat) : null,
    pickupLng: meta.pickup_lng !== undefined && meta.pickup_lng !== '' ? Number(meta.pickup_lng) : null,
    dropoffLat: meta.dropoff_lat !== undefined && meta.dropoff_lat !== '' ? Number(meta.dropoff_lat) : null,
    dropoffLng: meta.dropoff_lng !== undefined && meta.dropoff_lng !== '' ? Number(meta.dropoff_lng) : null,
    itemsText,
    customerName: order.customerName || 'Bazaar Diner',
    customerEmail: order.customerEmail || '',
    customerPhone: String(order.customerPhone || meta.customer_phone || session.customer_details?.phone || '').trim(),
    deliveryAddress: order.shippingAddress || String(meta.shipping_address || '').trim(),
    deliveryFee: shippingCost > 0 ? shippingCost : 4.99
  };
}

function _getOrigin(req) {
  const originHeader = String(req.headers?.origin || '').trim();
  if (originHeader && /^https?:\/\//i.test(originHeader)) {
    return originHeader.replace(/\/+$/, '');
  }
  const host = String(req.headers?.['x-forwarded-host'] || req.headers?.host || 'bazaar-standalone.vercel.app').trim();
  const proto = String(req.headers?.['x-forwarded-proto'] || 'https').split(',')[0].trim();
  return `${proto}://${host}`.replace(/\/+$/, '');
}

async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const action = String(req.query?.action || 'health').trim().toLowerCase();
      const key = _getSecretKey();
      const mode = key.startsWith('sk_live_') ? 'live' : key ? 'sandbox' : 'unconfigured';

      if (action === 'health') {
        return res.status(200).json({
          ok: true,
          stripe_configured: Boolean(key),
          mode
        });
      }

      if (action === 'validate_coupon') {
        const sub = parseFloat(String(req.query?.subtotal || '0').replace(/[$,]/g, '')) || 0;
        return res.status(200).json({ ok: true, ..._resolveCoupon(req.query?.code, sub) });
      }

      if (action === 'validate_gift_card') {
        const rawCode = String(req.query?.code || '').trim().toUpperCase();
        const sub = Math.max(0, parseFloat(String(req.query?.subtotal || '0').replace(/[$,]/g, '')) || 0);
        if (!rawCode) {
          return res.status(200).json({ ok: true, valid: false, code: '', balance: 0, applicableUsd: 0, reason: 'Enter a Bazaar Gift Card code.' });
        }
        const card = await getGiftCard(rawCode);
        if (!card) {
          return res.status(200).json({ ok: true, valid: false, code: rawCode, balance: 0, applicableUsd: 0, reason: `Gift card "${rawCode}" not found.` });
        }
        if (card.status !== 'active' || card.balance <= 0) {
          return res.status(200).json({ ok: true, valid: false, code: card.code, balance: Number(card.balance || 0), applicableUsd: 0, reason: 'This gift card has already been fully redeemed.' });
        }
        const maxApplicable = Math.max(0, Number((sub - 0.50).toFixed(2)));
        const applicableUsd = Number(Math.min(card.balance, maxApplicable).toFixed(2));
        return res.status(200).json({
          ok: true,
          valid: true,
          code: card.code,
          balance: Number(card.balance.toFixed(2)),
          applicableUsd,
          reason: ''
        });
      }

      if (action === 'verify') {
        if (!key) {
          return res.status(503).json({ ok: false, error: 'Stripe is not configured.' });
        }
        const sessionId = String(req.query?.session_id || '').trim();
        if (!sessionId || !sessionId.startsWith('cs_')) {
          return res.status(400).json({ ok: false, error: 'Missing or invalid Stripe session_id.' });
        }
        const stripe = _getStripe();
        const session = await stripe.checkout.sessions.retrieve(sessionId, {
          expand: ['line_items']
        });
        if (!session || (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required')) {
          return res.status(402).json({
            ok: false,
            paid: false,
            payment_status: session ? session.payment_status : 'unknown',
            error: 'Payment has not completed yet.'
          });
        }

        const orderNumber = String(
          session.client_reference_id || session.metadata?.order_number || ('BZR-' + sessionId.slice(-8).toUpperCase())
        ).trim();

        let order = null;
        try {
          order = await getOrder(orderNumber);
        } catch (dbErr) {
          console.warn('[STRIPE VERIFY DB LOOKUP WARN]', dbErr.message);
        }

        if (!order) {
          const lineItems = (session.line_items?.data || []).map(li => ({
            name: String(li.description || 'Bazaar Item'),
            qty: Math.max(1, Number(li.quantity) || 1),
            price: Number(li.amount_subtotal || li.amount_total || 0) / 100 / Math.max(1, Number(li.quantity) || 1)
          }));
          const subtotal = Number(session.amount_subtotal || session.amount_total || 0) / 100;
          const shippingCost = Number(session.total_details?.amount_shipping || 0) / 100;
          const totalPaid = Number(session.amount_total || 0) / 100;
          order = {
            orderNumber,
            customerName: String(session.metadata?.customer_name || session.customer_details?.name || 'Customer').trim(),
            customerEmail: String(session.customer_details?.email || session.customer_email || session.metadata?.customer_email || '').trim(),
            customerPhone: String(session.customer_details?.phone || '').trim(),
            shippingAddress: String(session.metadata?.shipping_address || '').trim(),
            items: lineItems,
            subtotal,
            shippingCost,
            totalPaid,
            deliveryEstimate: String(session.metadata?.delivery_estimate || '').trim(),
            trafficSource: String(session.metadata?.traffic_source || '').trim(),
            status: 'received',
            receivedEmailId: null,
            ownerAlertEmailId: null
          };
          try {
            await upsertOrder(order);
          } catch (dbErr) {
            console.warn('[STRIPE VERIFY DB SAVE WARN]', dbErr.message);
          }
        }

        let emailId = order.receivedEmailId || '';
        if (!emailId && isEmailConfigured() && EMAIL_RE.test(order.customerEmail || '')) {
          try {
            const sent = await sendOrderReceivedEmail(order);
            emailId = sent && sent.id ? String(sent.id) : '';
          } catch (emailErr) {
            console.warn('[STRIPE VERIFY EMAIL WARN]', emailErr.message);
          }
        }

        const wasAlerted = Boolean(order.ownerAlertEmailId);
        let sourcingSummary = null;
        if (!wasAlerted) {
          try {
            sourcingSummary = await runOrderSourcing(order, {
              sendEmailFn: isEmailConfigured() ? sendSupplierProcurementEmail : null
            });
          } catch (srcErr) {
            console.warn('[STRIPE VERIFY SOURCING WARN]', srcErr.message);
          }
        }
        let ownerAlertId = order.ownerAlertEmailId || '';
        if (!ownerAlertId && isEmailConfigured()) {
          try {
            const ownerSent = await sendOwnerOrderPaidAlert(order, sourcingSummary);
            ownerAlertId = ownerSent && ownerSent.id ? String(ownerSent.id) : '';
          } catch (ownerErr) {
            console.warn('[STRIPE VERIFY OWNER ALERT WARN]', ownerErr.message);
          }
        }

        try {
          await markPaidReceived(orderNumber, emailId, ownerAlertId);
        } catch (dbErr) {
          console.warn('[STRIPE VERIFY DB MARK WARN]', dbErr.message);
        }

        try {
          const stockRes = await deductStockForOrder(orderNumber, order.items);
          if (stockRes && stockRes.lowStockAlerts && stockRes.lowStockAlerts.length > 0 && isEmailConfigured()) {
            await sendOwnerLowStockAlert(stockRes.lowStockAlerts, orderNumber);
          }
        } catch (invErr) {
          console.warn('[STRIPE VERIFY INVENTORY DEDUCT WARN]', invErr.message);
        }

        if (!wasAlerted) {
          try {
            await recordBuyerEvent({
              eventType: 'purchase_verified',
              productName: (order.items || []).map(i => i.name).join(', ').slice(0, 140),
              price: order.totalPaid || 0,
              source: order.trafficSource || 'Direct',
              buyerEmail: order.customerEmail || '',
              pagePath: '/checkout/success',
              meta: { orderNumber, mode }
            });
          } catch (trkErr) {
            console.warn('[STRIPE VERIFY TRACK WARN]', trkErr.message);
          }
        }

        let issuedGiftCard = null;
        const gcPurchaseRaw = String(session.metadata?.gc_purchase_json || '').trim();
        if (gcPurchaseRaw) {
          try {
            const gcp = JSON.parse(gcPurchaseRaw);
            if (gcp && Number(gcp.a) >= 5) {
              issuedGiftCard = await issueGiftCard({
                amount: Number(gcp.a),
                recipientName: gcp.rn || '',
                recipientEmail: gcp.re || order.customerEmail || '',
                senderName: gcp.sn || order.customerName || '',
                message: gcp.m || '',
                orderNumber
              });
            }
          } catch (gcErr) {
            console.warn('[STRIPE VERIFY GIFT CARD ISSUE WARN]', gcErr.message);
          }
        }

        const redeemedGcCode = String(session.metadata?.gift_card_code || '').trim().toUpperCase();
        const redeemedGcAmt = Number(session.metadata?.gift_card_applied_usd || 0) || 0;
        if (redeemedGcCode && redeemedGcAmt > 0) {
          try {
            await deductGiftCardBalance(redeemedGcCode, redeemedGcAmt, orderNumber);
          } catch (gcRedeemErr) {
            console.warn('[STRIPE VERIFY GIFT CARD DEDUCT WARN]', gcRedeemErr.message);
          }
        }

        const createdSubscriptions = [];
        const subIntervalKey = String(session.metadata?.sub_interval || '').trim().toLowerCase();
        if (session.mode === 'subscription' || subIntervalKey) {
          try {
            const stripeSubId = String(session.subscription || ('sub_' + sessionId.slice(-10))).trim();
            const existingSubs = order.customerEmail ? await listSubscriptions(order.customerEmail) : [];
            const alreadyRecorded = existingSubs.some(s => s.stripeSubscriptionId && s.stripeSubscriptionId === stripeSubId);
            if (!alreadyRecorded) {
              for (const it of (order.items || [])) {
                const subRec = await createSubscription({
                  productId: it.id || ('sub_item_' + orderNumber),
                  productName: it.name || 'Bazaar Subscription Item',
                  listPrice: Number(((Number(it.price) || 1) / 0.90).toFixed(2)),
                  qty: it.qty || 1,
                  intervalKey: SUB_INTERVALS[subIntervalKey] ? subIntervalKey : 'monthly',
                  customerName: order.customerName || 'Bazaar Subscriber',
                  customerEmail: order.customerEmail || '',
                  stripeSubscriptionId: stripeSubId
                });
                createdSubscriptions.push(subRec);
              }
            }
          } catch (subErr) {
            console.warn('[STRIPE VERIFY SUBSCRIPTION WARN]', subErr.message);
          }
        }

        let deliveryBooking = null;
        const foodProvision = _buildFoodProvisionPayload(session, order);
        if (foodProvision && isCourierDbConfigured()) {
          try {
            deliveryBooking = await provisionFoodDeliveryFromOrder(foodProvision);
          } catch (delivErr) {
            console.warn('[STRIPE VERIFY BAZAAR DELIVERY PROVISION WARN]', delivErr.message);
          }
        }

        return res.status(200).json({
          ok: true,
          paid: true,
          mode,
          email_sent: Boolean(emailId),
          owner_alert_sent: Boolean(ownerAlertId),
          issued_gift_card: issuedGiftCard,
          created_subscriptions: createdSubscriptions,
          delivery_booking: deliveryBooking,
          order: {
            ...order,
            status: order.status === 'shipped' ? 'shipped' : 'received',
            receivedEmailId: emailId || order.receivedEmailId || null,
            ownerAlertEmailId: ownerAlertId || order.ownerAlertEmailId || null
          }
        });
      }

      return res.status(400).json({ ok: false, error: 'Unsupported action' });
    }

    if (req.method === 'POST') {
      const key = _getSecretKey();
      if (!key) {
        return res.status(503).json({
          ok: false,
          code: 'STRIPE_NOT_CONFIGURED',
          error: 'Stripe is not configured yet — add STRIPE_SECRET_KEY in Vercel Environment Variables.'
        });
      }

      const body = _readJson(req);
      const isQuickCheckout = Boolean(body.quickCheckout);
      const customerEmail = String(body.customerEmail || body.email || '').trim();
      if (!isQuickCheckout && !EMAIL_RE.test(customerEmail)) {
        return res.status(400).json({ ok: false, error: 'Enter a valid email address for order confirmation.' });
      }

      const rawItems = Array.isArray(body.items) ? body.items : [];
      if (rawItems.length === 0) {
        return res.status(400).json({ ok: false, error: 'Your cart is empty.' });
      }

      const normalizedItems = [];
      const lineItems = [];
      let subtotal = 0;

      for (const raw of rawItems.slice(0, 40)) {
        const id = String((raw && (raw.id || raw.sku)) || '').trim().slice(0, 100);
        const name = String((raw && raw.name) || 'Bazaar Item').trim().slice(0, 120);
        const qty = Math.max(1, Math.min(99, parseInt(raw && raw.qty, 10) || 1));
        const subscribe = Boolean(raw && raw.subscribe);
        const intervalKey = SUB_INTERVALS[raw && raw.intervalKey] ? String(raw.intervalKey) : 'monthly';
        const baseDollars = parseFloat(String((raw && (subscribe ? (raw.listPrice ?? raw.price) : raw.price)) ?? 0).replace(/[$,]/g, '')) || 0;
        const baseCents = Math.max(50, Math.round(baseDollars * 100));
        const unitCents = subscribe ? Math.max(50, Math.round(baseCents * 0.90)) : baseCents;
        subtotal += (unitCents / 100) * qty;
        normalizedItems.push({ id, name, qty, price: unitCents / 100, subscribe, intervalKey });
        lineItems.push({
          quantity: qty,
          price_data: {
            currency: 'usd',
            unit_amount: unitCents,
            product_data: { name: subscribe ? `${name} (Auto-Deliver · ${SUB_INTERVALS[intervalKey].label})` : name }
          }
        });
      }

      try {
        const stockCheck = await checkCartStock(normalizedItems);
        if (stockCheck && !stockCheck.ok && stockCheck.blocked.length > 0) {
          const first = stockCheck.blocked[0];
          return res.status(409).json({
            ok: false,
            code: 'OUT_OF_STOCK',
            error: `Cannot checkout "${first.name}": ${first.reason}.`,
            blocked: stockCheck.blocked
          });
        }
      } catch (invErr) {
        console.warn('[STRIPE CHECKOUT STOCK GUARD WARN]', invErr.message);
      }

      const subItems = normalizedItems.filter(it => it.subscribe);
      const uniqueSubIntervals = [...new Set(subItems.map(it => it.intervalKey))];
      const isSubscriptionCheckout = Boolean(body.subscriptionMode) || (
        normalizedItems.length > 0 && subItems.length === normalizedItems.length && uniqueSubIntervals.length <= 1
      );
      const subIntervalKey = isSubscriptionCheckout ? (uniqueSubIntervals[0] || 'monthly') : '';
      const subSpec = subIntervalKey ? (SUB_INTERVALS[subIntervalKey] || SUB_INTERVALS.monthly) : null;

      if (isSubscriptionCheckout && subSpec) {
        for (let i = 0; i < lineItems.length; i++) {
          lineItems[i].price_data.recurring = {
            interval: subSpec.stripeInterval,
            interval_count: subSpec.intervalCount
          };
        }
      }

      const isDigitalOnly = Boolean(body.isDigitalOnly) || (
        normalizedItems.length > 0
        && normalizedItems.every(it => /^(ebook_|spoken_|pass_|track_|dig_|svc_|gc_)/i.test(it.id))
      );
      const coupon = _resolveCoupon(body.couponCode, subtotal);
      let discountUsd = 0;
      if (coupon.valid && coupon.pct > 0) {
        let discountedSubtotal = 0;
        for (let i = 0; i < lineItems.length; i++) {
          const origCents = lineItems[i].price_data.unit_amount;
          const nextCents = Math.max(50, Math.round(origCents * (1 - coupon.pct / 100)));
          lineItems[i].price_data.unit_amount = nextCents;
          normalizedItems[i].price = nextCents / 100;
          discountedSubtotal += (nextCents / 100) * lineItems[i].quantity;
        }
        discountUsd = Number(Math.max(0, subtotal - discountedSubtotal).toFixed(2));
        subtotal = Number(discountedSubtotal.toFixed(2));
      }

      let giftCardCode = '';
      let giftCardAppliedUsd = 0;
      const requestedGcCode = String(body.giftCardCode || '').trim().toUpperCase();
      if (!isSubscriptionCheckout && requestedGcCode && subtotal > 0.50) {
        const gcCard = await getGiftCard(requestedGcCode);
        if (gcCard && gcCard.status === 'active' && gcCard.balance > 0) {
          const targetGc = Math.min(gcCard.balance, Math.max(0, subtotal - 0.50));
          if (targetGc > 0) {
            const ratio = Math.max(0, Math.min(1, (subtotal - targetGc) / subtotal));
            let afterGcSubtotal = 0;
            for (let i = 0; i < lineItems.length; i++) {
              const origCents = lineItems[i].price_data.unit_amount;
              const nextCents = Math.max(50, Math.round(origCents * ratio));
              lineItems[i].price_data.unit_amount = nextCents;
              normalizedItems[i].price = nextCents / 100;
              afterGcSubtotal += (nextCents / 100) * lineItems[i].quantity;
            }
            giftCardAppliedUsd = Number(Math.max(0, subtotal - afterGcSubtotal).toFixed(2));
            if (giftCardAppliedUsd > 0) {
              giftCardCode = gcCard.code;
              subtotal = Number(afterGcSubtotal.toFixed(2));
            }
          }
        }
      }

      let gcPurchaseJson = '';
      if (body.giftCardPurchase && typeof body.giftCardPurchase === 'object') {
        const gcpAmt = parseFloat(body.giftCardPurchase.amount);
        if (Number.isFinite(gcpAmt) && gcpAmt >= 5 && gcpAmt <= 1000) {
          const compact = {
            a: Number(gcpAmt.toFixed(2)),
            rn: String(body.giftCardPurchase.recipientName || '').trim().slice(0, 60),
            re: String(body.giftCardPurchase.recipientEmail || '').trim().slice(0, 90),
            sn: String(body.giftCardPurchase.senderName || '').trim().slice(0, 60),
            m: String(body.giftCardPurchase.message || '').trim().slice(0, 140)
          };
          gcPurchaseJson = JSON.stringify(compact).slice(0, 480);
        }
      }

      const isGift = Boolean(body.isGift);
      const giftMessage = String(body.giftMessage || '').trim().slice(0, 240);
      const freeShip = isDigitalOnly || isSubscriptionCheckout;
      const baseShipping = freeShip ? 0 : Math.max(0, Number(body.shippingCost || 0) || 0);
      const localDelivery = freeShip ? 0 : Math.max(0, Number(body.deliveryFee || 0) || 0);
      const combinedShipping = freeShip ? 0 : (baseShipping + localDelivery);
      const shippingCents = Math.round(combinedShipping * 100);
      const shippingLabel = isSubscriptionCheckout
        ? 'Free Auto-Deliver Shipping'
        : isDigitalOnly
          ? (String(body.shippingLabel || '').trim().slice(0, 100) || 'Instant Digital Delivery')
          : (String(body.shippingLabel || '').trim().slice(0, 100)
            || (shippingCents === 0 ? 'Free Standard Shipping' : 'Shipping & Delivery'));
      const totalPaid = Number((subtotal + (shippingCents / 100)).toFixed(2));
      const orderNumber = 'BZR-' + Date.now().toString(36).toUpperCase().slice(-8);
      const customerName = String(body.customerName || 'Customer').trim().slice(0, 120);
      const customerPhone = String(body.customerPhone || '').trim().slice(0, 40);
      const shippingAddress = isDigitalOnly
        ? 'Digital Delivery (Email / Online)'
        : String(body.shippingAddress || '').trim().slice(0, 300);
      const deliveryEstimate = isSubscriptionCheckout
        ? `Auto-Deliver (${subSpec ? subSpec.label : 'Every Month'}) · Free Shipping`
        : isDigitalOnly
          ? (String(body.deliveryEstimate || '').trim().slice(0, 120) || 'Instant digital access after Stripe payment')
          : String(body.deliveryEstimate || '3–5 business days').trim().slice(0, 120);
      const trafficSource = normalizeSource(body.trafficSource || '', req.headers?.referer || '');
      const pendingOrder = {
        orderNumber,
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress,
        items: normalizedItems,
        subtotal,
        shippingCost: shippingCents / 100,
        couponCode: coupon.valid ? coupon.code : '',
        discountAmount: Number((discountUsd + giftCardAppliedUsd).toFixed(2)),
        giftCardCode,
        giftCardAppliedUsd,
        isGift,
        giftMessage,
        totalPaid,
        deliveryEstimate,
        trafficSource,
        status: 'pending_payment'
      };

      try {
        await upsertOrder(pendingOrder);
      } catch (dbErr) {
        console.warn('[STRIPE CREATE DB SAVE WARN]', dbErr.message);
      }

      const checkoutOrigin = _resolveReturnOrigin(body.returnOrigin, req);
      const stripe = _getStripe();
      const mode = key.startsWith('sk_live_') ? 'live' : 'sandbox';
      const isFoodDelivery =
        Boolean(body.provisionDelivery) ||
        String(body.orderType || '').toLowerCase() === 'bazaar_eat' ||
        normalizedItems.some((it) => /^eat_/i.test(it.id)) ||
        /bazaar eat/i.test(shippingLabel);
      const pLatNum = Number(body.pickupLat);
      const pLngNum = Number(body.pickupLng);
      const dLatNum = Number(body.dropoffLat);
      const dLngNum = Number(body.dropoffLng);

      const sessionParams = {
        mode: isSubscriptionCheckout ? 'subscription' : 'payment',
        allow_promotion_codes: true,
        ...(EMAIL_RE.test(customerEmail) ? { customer_email: customerEmail } : {}),
        ...(!isDigitalOnly && (!shippingAddress || isQuickCheckout)
          ? {
              shipping_address_collection: {
                allowed_countries: ['US', 'CA', 'GB', 'AU', 'DE', 'FR', 'NL', 'IE', 'SE', 'GH', 'NG']
              },
              phone_number_collection: { enabled: true }
            }
          : {}),
        client_reference_id: orderNumber,
        line_items: lineItems,
        metadata: {
          order_number: orderNumber,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone.slice(0, 40),
          shipping_address: shippingAddress.slice(0, 450),
          shipping_label: shippingLabel,
          delivery_estimate: deliveryEstimate,
          traffic_source: trafficSource,
          coupon_code: coupon.valid ? coupon.code : '',
          discount_usd: discountUsd ? discountUsd.toFixed(2) : '',
          gift_card_code: giftCardCode,
          gift_card_applied_usd: giftCardAppliedUsd ? giftCardAppliedUsd.toFixed(2) : '',
          gc_purchase_json: gcPurchaseJson,
          sub_interval: subIntervalKey,
          is_gift: isGift ? 'true' : 'false',
          gift_message: giftMessage.slice(0, 240),
          order_type: isFoodDelivery ? 'bazaar_eat' : '',
          provision_delivery: isFoodDelivery ? 'true' : '',
          restaurant_name: String(body.restaurantName || '').trim().slice(0, 120),
          pickup_address: String(body.pickupAddress || '').trim().slice(0, 240),
          pickup_phone: String(body.pickupPhone || '').trim().slice(0, 40),
          pickup_lat: Number.isFinite(pLatNum) && body.pickupLat !== '' && body.pickupLat != null ? String(pLatNum) : '',
          pickup_lng: Number.isFinite(pLngNum) && body.pickupLng !== '' && body.pickupLng != null ? String(pLngNum) : '',
          dropoff_lat: Number.isFinite(dLatNum) && body.dropoffLat !== '' && body.dropoffLat != null ? String(dLatNum) : '',
          dropoff_lng: Number.isFinite(dLngNum) && body.dropoffLng !== '' && body.dropoffLng != null ? String(dLngNum) : ''
        },
        success_url: `${checkoutOrigin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${checkoutOrigin}/?checkout=cancelled&order=${encodeURIComponent(orderNumber)}`
      };
      if (!isSubscriptionCheckout) {
        sessionParams.shipping_options = [
          {
            shipping_rate_data: {
              type: 'fixed_amount',
              fixed_amount: { amount: shippingCents, currency: 'usd' },
              display_name: shippingLabel
            }
          }
        ];
      }
      const session = await stripe.checkout.sessions.create(sessionParams);

      try {
        await recordBuyerEvent({
          sessionId: String(body.sessionId || ''),
          eventType: 'checkout_submit',
          productId: String((rawItems[0] && rawItems[0].id) || ''),
          productName: normalizedItems.map(i => i.name).join(', ').slice(0, 140),
          price: totalPaid,
          source: trafficSource,
          referrer: req.headers?.referer || '',
          buyerEmail: customerEmail,
          pagePath: '/checkout',
          meta: { orderNumber, itemCount: normalizedItems.length }
        });
      } catch (trkErr) {
        console.warn('[STRIPE CREATE TRACK WARN]', trkErr.message);
      }

      if (isEmailConfigured()) {
        try {
          await sendOwnerCheckoutStartedAlert(pendingOrder);
        } catch (ownerErr) {
          console.warn('[STRIPE CREATE OWNER ALERT WARN]', ownerErr.message);
        }
      }

      return res.status(200).json({
        ok: true,
        url: session.url,
        session_id: session.id,
        order_number: orderNumber,
        mode
      });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('[BAZAAR STRIPE CHECKOUT ERROR]', err);
    return res.status(err.statusCode || 500).json({
      ok: false,
      error: err.message || 'Stripe checkout initialization failed.'
    });
  }
}

module.exports = handler;
