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
        if (!session || session.payment_status !== 'paid') {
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

        return res.status(200).json({
          ok: true,
          paid: true,
          mode,
          email_sent: Boolean(emailId),
          owner_alert_sent: Boolean(ownerAlertId),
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
      const customerEmail = String(body.customerEmail || body.email || '').trim();
      if (!EMAIL_RE.test(customerEmail)) {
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
        const unitDollars = parseFloat(String((raw && raw.price) ?? 0).replace(/[$,]/g, '')) || 0;
        const unitCents = Math.max(50, Math.round(unitDollars * 100));
        subtotal += (unitCents / 100) * qty;
        normalizedItems.push({ id, name, qty, price: unitCents / 100 });
        lineItems.push({
          quantity: qty,
          price_data: {
            currency: 'usd',
            unit_amount: unitCents,
            product_data: { name }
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

      const isDigitalOnly = Boolean(body.isDigitalOnly) || (
        normalizedItems.length > 0
        && normalizedItems.every(it => /^(ebook_|spoken_|pass_|track_|dig_|svc_)/i.test(it.id))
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
      const isGift = Boolean(body.isGift);
      const giftMessage = String(body.giftMessage || '').trim().slice(0, 240);
      const baseShipping = isDigitalOnly ? 0 : Math.max(0, Number(body.shippingCost || 0) || 0);
      const localDelivery = isDigitalOnly ? 0 : Math.max(0, Number(body.deliveryFee || 0) || 0);
      const combinedShipping = isDigitalOnly ? 0 : (baseShipping + localDelivery);
      const shippingCents = Math.round(combinedShipping * 100);
      const shippingLabel = isDigitalOnly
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
      const deliveryEstimate = isDigitalOnly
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
        discountAmount: discountUsd,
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

      const origin = _getOrigin(req);
      const stripe = _getStripe();
      const mode = key.startsWith('sk_live_') ? 'live' : 'sandbox';

      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        allow_promotion_codes: true,
        customer_email: customerEmail,
        client_reference_id: orderNumber,
        line_items: lineItems,
        shipping_options: [
          {
            shipping_rate_data: {
              type: 'fixed_amount',
              fixed_amount: { amount: shippingCents, currency: 'usd' },
              display_name: shippingLabel
            }
          }
        ],
        metadata: {
          order_number: orderNumber,
          customer_name: customerName,
          customer_email: customerEmail,
          shipping_address: shippingAddress.slice(0, 500),
          shipping_label: shippingLabel,
          delivery_estimate: deliveryEstimate,
          traffic_source: trafficSource,
          coupon_code: coupon.valid ? coupon.code : '',
          discount_usd: discountUsd ? discountUsd.toFixed(2) : '',
          is_gift: isGift ? 'true' : 'false',
          gift_message: giftMessage.slice(0, 240)
        },
        success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/?checkout=cancelled&order=${encodeURIComponent(orderNumber)}`
      });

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
