// Serverless Stripe webhook handler for Bazaar Checkout completion events.
const Stripe = require('stripe');
const { getOrder, upsertOrder, markPaidReceived } = require('./_lib/orders');
const { isEmailConfigured, sendOrderReceivedEmail, sendOwnerOrderPaidAlert, sendOwnerLowStockAlert, sendSupplierProcurementEmail } = require('./_lib/email');
const { recordBuyerEvent } = require('./_lib/tracking');
const { deductStockForOrder } = require('./_lib/inventory');
const { runOrderSourcing } = require('./_lib/sourcing');
const { isCourierDbConfigured, provisionFoodDeliveryFromOrder } = require('./_lib/courier');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function _readRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
  }
  return Buffer.concat(chunks);
}

async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!secretKey) {
    return res.status(503).json({ ok: false, error: 'STRIPE_SECRET_KEY not configured.' });
  }

  const stripe = new Stripe(secretKey);
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  const rawBody = await _readRawBody(req);

  let event;
  if (webhookSecret) {
    const sig = req.headers['stripe-signature'];
    try {
      event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
    } catch (err) {
      return res.status(400).json({ ok: false, error: `Webhook signature verification failed: ${err.message}` });
    }
  } else {
    try {
      event = JSON.parse(rawBody.toString('utf8') || '{}');
    } catch (err) {
      return res.status(400).json({ ok: false, error: 'Invalid webhook payload' });
    }
  }

  if (event && event.type === 'checkout.session.completed') {
    const session = event.data?.object || {};
    if (session.payment_status === 'paid') {
      const orderNumber = String(
        session.client_reference_id || session.metadata?.order_number || ('BZR-' + String(session.id || '').slice(-8).toUpperCase())
      ).trim();

      let order = null;
      try {
        order = await getOrder(orderNumber);
      } catch (dbErr) {
        console.warn('[STRIPE WEBHOOK DB LOOKUP WARN]', dbErr.message);
      }

      if (!order) {
        const subtotal = Number(session.amount_subtotal || session.amount_total || 0) / 100;
        const shippingCost = Number(session.total_details?.amount_shipping || 0) / 100;
        const totalPaid = Number(session.amount_total || 0) / 100;
        order = {
          orderNumber,
          customerName: String(session.metadata?.customer_name || session.customer_details?.name || 'Customer').trim(),
          customerEmail: String(session.customer_details?.email || session.customer_email || session.metadata?.customer_email || '').trim(),
          customerPhone: String(session.customer_details?.phone || '').trim(),
          shippingAddress: String(session.metadata?.shipping_address || '').trim(),
          items: [{ name: 'Bazaar Marketplace Order', qty: 1, price: subtotal }],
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
          console.warn('[STRIPE WEBHOOK DB SAVE WARN]', dbErr.message);
        }
      }

      let emailId = order.receivedEmailId || '';
      if (!emailId && isEmailConfigured() && EMAIL_RE.test(order.customerEmail || '')) {
        try {
          const sent = await sendOrderReceivedEmail(order);
          emailId = sent && sent.id ? String(sent.id) : '';
        } catch (emailErr) {
          console.warn('[STRIPE WEBHOOK EMAIL WARN]', emailErr.message);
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
          console.warn('[STRIPE WEBHOOK SOURCING WARN]', srcErr.message);
        }
      }
      let ownerAlertId = order.ownerAlertEmailId || '';
      if (!ownerAlertId && isEmailConfigured()) {
        try {
          const ownerSent = await sendOwnerOrderPaidAlert(order, sourcingSummary);
          ownerAlertId = ownerSent && ownerSent.id ? String(ownerSent.id) : '';
        } catch (ownerErr) {
          console.warn('[STRIPE WEBHOOK OWNER ALERT WARN]', ownerErr.message);
        }
      }

      try {
        await markPaidReceived(orderNumber, emailId, ownerAlertId);
      } catch (dbErr) {
        console.warn('[STRIPE WEBHOOK DB MARK WARN]', dbErr.message);
      }

      try {
        const stockRes = await deductStockForOrder(orderNumber, order.items);
        if (stockRes && stockRes.lowStockAlerts && stockRes.lowStockAlerts.length > 0 && isEmailConfigured()) {
          await sendOwnerLowStockAlert(stockRes.lowStockAlerts, orderNumber);
        }
      } catch (invErr) {
        console.warn('[STRIPE WEBHOOK INVENTORY DEDUCT WARN]', invErr.message);
      }

      if (!wasAlerted) {
        try {
          await recordBuyerEvent({
            eventType: 'purchase_verified',
            productName: (order.items || []).map(i => i.name).join(', ').slice(0, 140),
            price: order.totalPaid || 0,
            source: order.trafficSource || 'Direct',
            buyerEmail: order.customerEmail || '',
            pagePath: '/checkout/webhook',
            meta: { orderNumber }
          });
        } catch (trkErr) {
          console.warn('[STRIPE WEBHOOK TRACK WARN]', trkErr.message);
        }
      }

      const meta = session.metadata || {};
      const isFoodOrder =
        meta.provision_delivery === 'true' ||
        meta.order_type === 'bazaar_eat' ||
        (order.items || []).some((i) => /^eat_/i.test(String(i?.id || ''))) ||
        /bazaar eat/i.test(String(meta.shipping_label || '')) ||
        /bazaar eat/i.test(String(order.deliveryEstimate || ''));
      if (isFoodOrder && isCourierDbConfigured()) {
        try {
          const firstItem = String((order.items && order.items[0]?.name) || '');
          const inferredRest = firstItem.includes(' — ') ? firstItem.split(' — ')[0].trim() : '';
          await provisionFoodDeliveryFromOrder({
            orderNumber,
            stripeSessionId: String(session.id || '').trim(),
            storeName: String(meta.restaurant_name || inferredRest || 'Bazaar Eat Kitchen').trim(),
            pickupAddress: String(meta.pickup_address || meta.restaurant_name || 'Bazaar Eat Partner Kitchen').trim(),
            pickupPhone: String(meta.pickup_phone || '').trim(),
            pickupLat: meta.pickup_lat ? Number(meta.pickup_lat) : null,
            pickupLng: meta.pickup_lng ? Number(meta.pickup_lng) : null,
            dropoffLat: meta.dropoff_lat ? Number(meta.dropoff_lat) : null,
            dropoffLng: meta.dropoff_lng ? Number(meta.dropoff_lng) : null,
            itemsText: (order.items || []).map(i => `${i.name} x${i.qty || 1}`).join(', '),
            customerName: order.customerName || 'Bazaar Diner',
            customerEmail: order.customerEmail || '',
            customerPhone: String(order.customerPhone || meta.customer_phone || session.customer_details?.phone || '').trim(),
            deliveryAddress: order.shippingAddress || String(meta.shipping_address || '').trim(),
            deliveryFee: Number(order.shippingCost || 0) > 0 ? Number(order.shippingCost) : 4.99
          });
        } catch (delivErr) {
          console.warn('[STRIPE WEBHOOK BAZAAR DELIVERY WARN]', delivErr.message);
        }
      }
    }
  }

  return res.status(200).json({ received: true });
}

module.exports = handler;
module.exports.config = { api: { bodyParser: false } };
