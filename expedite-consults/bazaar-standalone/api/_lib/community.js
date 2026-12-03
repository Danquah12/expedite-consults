// Serverless Neon Postgres helper for Bazaar Customer Reviews, Product Q&A, Order Lookup & Self-Serve Returns.
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

globalThis._bzrCommunityMem = globalThis._bzrCommunityMem || {
  reviews: [],
  qa: [],
  returns: [],
  offers: [],
  alerts: [],
  subscriptions: [],
  giftCards: []
};

function _getUrl() {
  return (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function isCommunityDbConfigured() {
  return Boolean(_getUrl());
}

function _getSql() {
  if (!globalThis._bzrNeonSql) {
    const url = _getUrl();
    if (!url) return null;
    globalThis._bzrNeonSql = neon(url);
  }
  return globalThis._bzrNeonSql;
}

async function ensureCommunityTables() {
  const sql = _getSql();
  if (!sql) return null;
  if (globalThis._bzrCommunitySchemaReady) return sql;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_product_reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
      helpful_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_reviews_prod ON bzr_product_reviews (product_id, created_at DESC)`;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_product_qa (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      question TEXT NOT NULL,
      answer TEXT NOT NULL DEFAULT '',
      answered_by TEXT NOT NULL DEFAULT '',
      answered_at TIMESTAMPTZ NULL,
      helpful_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_qa_prod ON bzr_product_qa (product_id, created_at DESC)`;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_return_requests (
      rma_number TEXT PRIMARY KEY,
      order_number TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      reason TEXT NOT NULL,
      resolution TEXT NOT NULL DEFAULT 'refund',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'approved_label_ready',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_returns_order ON bzr_return_requests (order_number)`;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_product_offers (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL DEFAULT '',
      buyer_name TEXT NOT NULL DEFAULT '',
      buyer_email TEXT NOT NULL DEFAULT '',
      list_price NUMERIC(10,2) NOT NULL DEFAULT 0,
      offer_price NUMERIC(10,2) NOT NULL DEFAULT 0,
      counter_price NUMERIC(10,2) NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      note TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_offers_prod ON bzr_product_offers (product_id, created_at DESC)`;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_price_alerts (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL DEFAULT '',
      current_price NUMERIC(10,2) NOT NULL DEFAULT 0,
      target_price NUMERIC(10,2) NOT NULL DEFAULT 0,
      email TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_alerts_prod ON bzr_price_alerts (product_id, created_at DESC)`;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_subscriptions (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL DEFAULT '',
      unit_price NUMERIC(10,2) NOT NULL DEFAULT 0,
      list_price NUMERIC(10,2) NOT NULL DEFAULT 0,
      qty INTEGER NOT NULL DEFAULT 1,
      interval_key TEXT NOT NULL DEFAULT 'monthly',
      discount_pct INTEGER NOT NULL DEFAULT 10,
      customer_name TEXT NOT NULL DEFAULT '',
      customer_email TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      next_delivery_date TEXT NOT NULL DEFAULT '',
      stripe_subscription_id TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_subs_email ON bzr_subscriptions (customer_email, created_at DESC)`;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_gift_cards (
      code TEXT PRIMARY KEY,
      initial_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
      balance NUMERIC(10,2) NOT NULL DEFAULT 0,
      recipient_name TEXT NOT NULL DEFAULT '',
      recipient_email TEXT NOT NULL DEFAULT '',
      sender_name TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      order_number TEXT NOT NULL DEFAULT '',
      last_redeemed_order TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_gc_email ON bzr_gift_cards (recipient_email, created_at DESC)`;

  globalThis._bzrCommunitySchemaReady = true;
  return sql;
}

function _computeReviewSummary(reviews) {
  const hist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const r of reviews) {
    const k = Math.max(1, Math.min(5, Number(r.rating) || 5));
    hist[k] = (hist[k] || 0) + 1;
    sum += k;
  }
  const count = reviews.length;
  const average = count ? Number((sum / count).toFixed(1)) : 0;
  return { average, count, histogram: hist };
}

async function listProductReviews(productId) {
  const pid = String(productId || '').trim().slice(0, 120);
  if (!pid) return { reviews: [], summary: _computeReviewSummary([]) };

  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      const rows = await sql`
        SELECT id, product_id, author_name, rating, title, body, verified_purchase, helpful_count, created_at
        FROM bzr_product_reviews
        WHERE product_id = ${pid}
        ORDER BY created_at DESC
        LIMIT 80
      `;
      const reviews = rows.map(r => ({
        id: r.id,
        productId: r.product_id,
        authorName: r.author_name,
        rating: Number(r.rating),
        title: r.title || '',
        body: r.body || '',
        verifiedPurchase: Boolean(r.verified_purchase),
        helpfulCount: Number(r.helpful_count || 0),
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString()
      }));
      return { reviews, summary: _computeReviewSummary(reviews) };
    }
  } catch (_) {}

  const mem = globalThis._bzrCommunityMem.reviews.filter(r => r.productId === pid);
  return { reviews: mem, summary: _computeReviewSummary(mem) };
}

async function addProductReview({ productId, authorName, rating, title, body, verifiedPurchase }) {
  const pid = String(productId || '').trim().slice(0, 120);
  const rev = {
    id: 'rev_' + crypto.randomUUID().slice(0, 12),
    productId: pid,
    authorName: String(authorName || 'Bazaar Shopper').trim().slice(0, 60) || 'Bazaar Shopper',
    rating: Math.max(1, Math.min(5, Math.round(Number(rating) || 5))),
    title: String(title || '').trim().slice(0, 120),
    body: String(body || '').trim().slice(0, 1200),
    verifiedPurchase: Boolean(verifiedPurchase),
    helpfulCount: 0,
    createdAt: new Date().toISOString()
  };

  globalThis._bzrCommunityMem.reviews.unshift(rev);
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      await sql`
        INSERT INTO bzr_product_reviews (id, product_id, author_name, rating, title, body, verified_purchase, helpful_count, created_at)
        VALUES (${rev.id}, ${rev.productId}, ${rev.authorName}, ${rev.rating}, ${rev.title}, ${rev.body}, ${rev.verifiedPurchase}, 0, ${rev.createdAt})
      `;
    }
  } catch (_) {}
  return rev;
}

async function voteReviewHelpful(reviewId) {
  const rid = String(reviewId || '').trim().slice(0, 100);
  if (!rid) return 0;
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      const rows = await sql`
        UPDATE bzr_product_reviews
        SET helpful_count = helpful_count + 1
        WHERE id = ${rid}
        RETURNING helpful_count
      `;
      if (rows[0]) return Number(rows[0].helpful_count || 0);
    }
  } catch (_) {}

  const mem = globalThis._bzrCommunityMem.reviews.find(r => r.id === rid);
  if (mem) {
    mem.helpfulCount = (mem.helpfulCount || 0) + 1;
    return mem.helpfulCount;
  }
  return 1;
}

async function listProductQa(productId) {
  const pid = String(productId || '').trim().slice(0, 120);
  if (!pid) return [];
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      const rows = await sql`
        SELECT id, product_id, author_name, question, answer, answered_by, answered_at, helpful_count, created_at
        FROM bzr_product_qa
        WHERE product_id = ${pid}
        ORDER BY created_at DESC
        LIMIT 60
      `;
      return rows.map(q => ({
        id: q.id,
        productId: q.product_id,
        authorName: q.author_name,
        question: q.question,
        answer: q.answer || '',
        answeredBy: q.answered_by || '',
        answeredAt: q.answered_at ? new Date(q.answered_at).toISOString() : null,
        helpfulCount: Number(q.helpful_count || 0),
        createdAt: q.created_at ? new Date(q.created_at).toISOString() : new Date().toISOString()
      }));
    }
  } catch (_) {}
  return globalThis._bzrCommunityMem.qa.filter(q => q.productId === pid);
}

async function addProductQuestion({ productId, authorName, question }) {
  const pid = String(productId || '').trim().slice(0, 120);
  const qa = {
    id: 'qa_' + crypto.randomUUID().slice(0, 12),
    productId: pid,
    authorName: String(authorName || 'Bazaar Shopper').trim().slice(0, 60) || 'Bazaar Shopper',
    question: String(question || '').trim().slice(0, 400),
    answer: '',
    answeredBy: '',
    answeredAt: null,
    helpfulCount: 0,
    createdAt: new Date().toISOString()
  };
  globalThis._bzrCommunityMem.qa.unshift(qa);
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      await sql`
        INSERT INTO bzr_product_qa (id, product_id, author_name, question, created_at)
        VALUES (${qa.id}, ${qa.productId}, ${qa.authorName}, ${qa.question}, ${qa.createdAt})
      `;
    }
  } catch (_) {}
  return qa;
}

async function answerProductQuestion({ qaId, answer, answeredBy }) {
  const id = String(qaId || '').trim().slice(0, 100);
  const ans = String(answer || '').trim().slice(0, 800);
  const by = String(answeredBy || 'Bazaar Seller / Community').trim().slice(0, 60) || 'Bazaar Seller / Community';
  const now = new Date().toISOString();

  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      const rows = await sql`
        UPDATE bzr_product_qa
        SET answer = ${ans}, answered_by = ${by}, answered_at = ${now}
        WHERE id = ${id}
        RETURNING id, product_id, author_name, question, answer, answered_by, answered_at, helpful_count, created_at
      `;
      if (rows[0]) {
        const q = rows[0];
        return {
          id: q.id,
          productId: q.product_id,
          authorName: q.author_name,
          question: q.question,
          answer: q.answer || '',
          answeredBy: q.answered_by || '',
          answeredAt: q.answered_at ? new Date(q.answered_at).toISOString() : now,
          helpfulCount: Number(q.helpful_count || 0),
          createdAt: q.created_at ? new Date(q.created_at).toISOString() : now
        };
      }
    }
  } catch (_) {}

  const mem = globalThis._bzrCommunityMem.qa.find(q => q.id === id);
  if (mem) {
    mem.answer = ans;
    mem.answeredBy = by;
    mem.answeredAt = now;
    return mem;
  }
  return null;
}

async function lookupBuyerOrders({ orderNumber, email }) {
  const ord = String(orderNumber || '').trim();
  const em = String(email || '').trim().toLowerCase();
  if (!ord && !em) return [];

  let matchedOrders = [];
  let returnsMap = new Map();

  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      let rows = [];
      if (ord && em) {
        rows = await sql`
          SELECT * FROM bzr_orders
          WHERE UPPER(order_number) = UPPER(${ord})
             OR LOWER(customer_email) = ${em}
          ORDER BY created_at DESC LIMIT 20
        `;
      } else if (ord) {
        rows = await sql`
          SELECT * FROM bzr_orders
          WHERE UPPER(order_number) = UPPER(${ord})
          ORDER BY created_at DESC LIMIT 20
        `;
      } else {
        rows = await sql`
          SELECT * FROM bzr_orders
          WHERE LOWER(customer_email) = ${em}
          ORDER BY created_at DESC LIMIT 20
        `;
      }

      const retRows = ord
        ? await sql`SELECT * FROM bzr_return_requests WHERE UPPER(order_number) = UPPER(${ord}) ORDER BY created_at DESC`
        : await sql`SELECT * FROM bzr_return_requests WHERE LOWER(customer_email) = ${em} ORDER BY created_at DESC`;

      for (const rr of retRows) {
        const k = String(rr.order_number || '').toUpperCase();
        if (!returnsMap.has(k)) {
          returnsMap.set(k, {
            rmaNumber: rr.rma_number,
            orderNumber: rr.order_number,
            reason: rr.reason,
            resolution: rr.resolution,
            notes: rr.notes || '',
            status: rr.status || 'approved_label_ready',
            createdAt: rr.created_at ? new Date(rr.created_at).toISOString() : null
          });
        }
      }

      matchedOrders = rows.map(r => {
        let items = [];
        try { items = JSON.parse(r.items_json || '[]'); } catch (_) {}
        return {
          orderNumber: r.order_number,
          status: r.status || 'received',
          items: Array.isArray(items) ? items : [],
          subtotal: Number(r.subtotal || 0),
          shippingCost: Number(r.shipping_cost || 0),
          totalPaid: Number(r.total_paid || 0),
          deliveryEstimate: r.delivery_estimate || '',
          carrier: r.carrier || null,
          trackingNumber: r.tracking_number || null,
          createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
          shippedAt: r.shipped_at ? new Date(r.shipped_at).toISOString() : null,
          returnRequest: returnsMap.get(String(r.order_number || '').toUpperCase()) || null
        };
      });
    }
  } catch (_) {}

  for (const mr of globalThis._bzrCommunityMem.returns) {
    const matchOrd = ord && mr.orderNumber.toUpperCase() === ord.toUpperCase();
    const matchEm = em && (mr.customerEmail || '').toLowerCase() === em;
    if ((matchOrd || matchEm) && !returnsMap.has(mr.orderNumber.toUpperCase())) {
      returnsMap.set(mr.orderNumber.toUpperCase(), mr);
    }
  }
  matchedOrders = matchedOrders.map(o => ({
    ...o,
    returnRequest: o.returnRequest || returnsMap.get(String(o.orderNumber || '').toUpperCase()) || null
  }));

  return matchedOrders;
}

async function createReturnRequest({ orderNumber, customerEmail, reason, resolution, notes }) {
  const ord = String(orderNumber || '').trim();
  const rma = `RMA-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const reqObj = {
    rmaNumber: rma,
    orderNumber: ord,
    customerEmail: String(customerEmail || '').trim().toLowerCase(),
    reason: String(reason || 'Item no longer needed').trim().slice(0, 200),
    resolution: String(resolution || 'refund').trim().slice(0, 60),
    notes: String(notes || '').trim().slice(0, 500),
    status: 'approved_label_ready',
    createdAt: new Date().toISOString()
  };

  globalThis._bzrCommunityMem.returns.unshift(reqObj);
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      await sql`
        INSERT INTO bzr_return_requests (rma_number, order_number, customer_email, reason, resolution, notes, status, created_at)
        VALUES (${reqObj.rmaNumber}, ${reqObj.orderNumber}, ${reqObj.customerEmail}, ${reqObj.reason}, ${reqObj.resolution}, ${reqObj.notes}, ${reqObj.status}, ${reqObj.createdAt})
      `;
    }
  } catch (_) {}
  return reqObj;
}

async function submitBestOffer({ productId, productName, buyerName, buyerEmail, listPrice, offerPrice, note }) {
  const pid = String(productId || '').trim().slice(0, 120);
  const lp = Math.max(1, Number(listPrice) || 1);
  const op = Math.max(0.5, Number(offerPrice) || 0.5);
  const pct = op / lp;
  const counterPrice = Number((lp * 0.90).toFixed(2));
  let status = 'declined';
  let message = `Offer is below the seller minimum. Try at least $${counterPrice.toFixed(2)}.`;
  if (pct >= 0.88) {
    status = 'accepted';
    message = `Offer accepted! Click below to check out immediately at $${op.toFixed(2)}.`;
  } else if (pct >= 0.75) {
    status = 'countered';
    message = `Seller countered at $${counterPrice.toFixed(2)} — accept now for instant checkout!`;
  }

  const offer = {
    id: 'off_' + crypto.randomUUID().slice(0, 12),
    productId: pid,
    productName: String(productName || 'Bazaar Item').trim().slice(0, 140),
    buyerName: String(buyerName || 'Bazaar Shopper').trim().slice(0, 60),
    buyerEmail: String(buyerEmail || '').trim().toLowerCase().slice(0, 120),
    listPrice: Number(lp.toFixed(2)),
    offerPrice: Number(op.toFixed(2)),
    counterPrice: status === 'accepted' ? Number(op.toFixed(2)) : counterPrice,
    status,
    note: String(note || '').trim().slice(0, 300),
    message,
    createdAt: new Date().toISOString()
  };

  if (!Array.isArray(globalThis._bzrCommunityMem.offers)) globalThis._bzrCommunityMem.offers = [];
  globalThis._bzrCommunityMem.offers.unshift(offer);
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      await sql`
        INSERT INTO bzr_product_offers (id, product_id, product_name, buyer_name, buyer_email, list_price, offer_price, counter_price, status, note, created_at)
        VALUES (${offer.id}, ${offer.productId}, ${offer.productName}, ${offer.buyerName}, ${offer.buyerEmail}, ${offer.listPrice}, ${offer.offerPrice}, ${offer.counterPrice}, ${offer.status}, ${offer.note}, ${offer.createdAt})
      `;
    }
  } catch (_) {}
  return offer;
}

async function listProductOffers(productId) {
  const pid = String(productId || '').trim().slice(0, 120);
  if (!pid) return { count: 0, recent: [] };
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      const rows = await sql`
        SELECT id, offer_price, counter_price, status, created_at
        FROM bzr_product_offers
        WHERE product_id = ${pid}
        ORDER BY created_at DESC LIMIT 20
      `;
      return {
        count: rows.length,
        recent: rows.map(r => ({
          id: r.id,
          offerPrice: Number(r.offer_price || 0),
          counterPrice: r.counter_price ? Number(r.counter_price) : null,
          status: r.status,
          createdAt: r.created_at ? new Date(r.created_at).toISOString() : null
        }))
      };
    }
  } catch (_) {}
  const mem = (globalThis._bzrCommunityMem.offers || []).filter(o => o.productId === pid);
  return { count: mem.length, recent: mem.slice(0, 20) };
}

async function createPriceAlert({ productId, productName, currentPrice, targetPrice, email }) {
  const pid = String(productId || '').trim().slice(0, 120);
  const cp = Math.max(0, Number(currentPrice) || 0);
  const tp = Math.max(0.5, Number(targetPrice) || 0.5);
  const alert = {
    id: 'alt_' + crypto.randomUUID().slice(0, 12),
    productId: pid,
    productName: String(productName || 'Bazaar Item').trim().slice(0, 140),
    currentPrice: Number(cp.toFixed(2)),
    targetPrice: Number(tp.toFixed(2)),
    email: String(email || '').trim().toLowerCase().slice(0, 120),
    status: 'active',
    createdAt: new Date().toISOString()
  };
  if (!Array.isArray(globalThis._bzrCommunityMem.alerts)) globalThis._bzrCommunityMem.alerts = [];
  globalThis._bzrCommunityMem.alerts.unshift(alert);
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      await sql`
        INSERT INTO bzr_price_alerts (id, product_id, product_name, current_price, target_price, email, status, created_at)
        VALUES (${alert.id}, ${alert.productId}, ${alert.productName}, ${alert.currentPrice}, ${alert.targetPrice}, ${alert.email}, ${alert.status}, ${alert.createdAt})
      `;
    }
  } catch (_) {}
  return alert;
}

async function listPriceAlerts(email) {
  const em = String(email || '').trim().toLowerCase();
  if (!em) return [];
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      const rows = await sql`
        SELECT id, product_id, product_name, current_price, target_price, status, created_at
        FROM bzr_price_alerts
        WHERE LOWER(email) = ${em}
        ORDER BY created_at DESC LIMIT 40
      `;
      return rows.map(r => ({
        id: r.id,
        productId: r.product_id,
        productName: r.product_name,
        currentPrice: Number(r.current_price || 0),
        targetPrice: Number(r.target_price || 0),
        status: r.status,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : null
      }));
    }
  } catch (_) {}
  return (globalThis._bzrCommunityMem.alerts || []).filter(a => (a.email || '').toLowerCase() === em);
}

const SUB_INTERVALS = {
  biweekly: { key: 'biweekly', label: 'Every 2 Weeks', stripeInterval: 'week', intervalCount: 2, days: 14 },
  monthly: { key: 'monthly', label: 'Every Month', stripeInterval: 'month', intervalCount: 1, days: 30 },
  bimonthly: { key: 'bimonthly', label: 'Every 2 Months', stripeInterval: 'month', intervalCount: 2, days: 60 },
  quarterly: { key: 'quarterly', label: 'Every 3 Months', stripeInterval: 'month', intervalCount: 3, days: 90 }
};

function _mapSubRow(r) {
  const ik = SUB_INTERVALS[r.interval_key] ? r.interval_key : 'monthly';
  return {
    id: r.id,
    productId: r.product_id,
    productName: r.product_name,
    unitPrice: Number(r.unit_price || 0),
    listPrice: Number(r.list_price || 0),
    qty: Math.max(1, Number(r.qty || 1)),
    intervalKey: ik,
    intervalLabel: SUB_INTERVALS[ik].label,
    discountPct: Number(r.discount_pct || 10),
    customerName: r.customer_name || '',
    customerEmail: r.customer_email || '',
    status: r.status || 'active',
    nextDeliveryDate: r.next_delivery_date || '',
    stripeSubscriptionId: r.stripe_subscription_id || '',
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null
  };
}

async function createSubscription({
  productId,
  productName,
  listPrice,
  qty = 1,
  intervalKey = 'monthly',
  customerName = '',
  customerEmail = '',
  stripeSubscriptionId = ''
}) {
  const pid = String(productId || '').trim().slice(0, 120);
  const lp = Math.max(0.5, Number(listPrice) || 0.5);
  const spec = SUB_INTERVALS[String(intervalKey || '').trim().toLowerCase()] || SUB_INTERVALS.monthly;
  const discountPct = 10;
  const unitPrice = Number(Math.max(0.5, lp * (1 - discountPct / 100)).toFixed(2));
  const nextDate = new Date(Date.now() + spec.days * 86400000).toISOString().slice(0, 10);
  const sub = {
    id: 'sub_' + crypto.randomUUID().slice(0, 12),
    productId: pid,
    productName: String(productName || 'Bazaar Item').trim().slice(0, 140),
    unitPrice,
    listPrice: Number(lp.toFixed(2)),
    qty: Math.max(1, Math.min(99, parseInt(qty, 10) || 1)),
    intervalKey: spec.key,
    intervalLabel: spec.label,
    discountPct,
    customerName: String(customerName || 'Bazaar Subscriber').trim().slice(0, 80),
    customerEmail: String(customerEmail || '').trim().toLowerCase().slice(0, 120),
    status: 'active',
    nextDeliveryDate: nextDate,
    stripeSubscriptionId: String(stripeSubscriptionId || '').trim().slice(0, 120),
    createdAt: new Date().toISOString()
  };

  if (!Array.isArray(globalThis._bzrCommunityMem.subscriptions)) globalThis._bzrCommunityMem.subscriptions = [];
  globalThis._bzrCommunityMem.subscriptions.unshift(sub);
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      await sql`
        INSERT INTO bzr_subscriptions (
          id, product_id, product_name, unit_price, list_price, qty, interval_key, discount_pct,
          customer_name, customer_email, status, next_delivery_date, stripe_subscription_id, created_at
        ) VALUES (
          ${sub.id}, ${sub.productId}, ${sub.productName}, ${sub.unitPrice}, ${sub.listPrice}, ${sub.qty},
          ${sub.intervalKey}, ${sub.discountPct}, ${sub.customerName}, ${sub.customerEmail}, ${sub.status},
          ${sub.nextDeliveryDate}, ${sub.stripeSubscriptionId}, ${sub.createdAt}
        )
      `;
    }
  } catch (_) {}
  return sub;
}

async function listSubscriptions(email) {
  const em = String(email || '').trim().toLowerCase();
  if (!em) return [];
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      const rows = await sql`
        SELECT id, product_id, product_name, unit_price, list_price, qty, interval_key, discount_pct,
               customer_name, customer_email, status, next_delivery_date, stripe_subscription_id, created_at
        FROM bzr_subscriptions
        WHERE LOWER(customer_email) = ${em}
        ORDER BY created_at DESC LIMIT 50
      `;
      return rows.map(_mapSubRow);
    }
  } catch (_) {}
  return (globalThis._bzrCommunityMem.subscriptions || []).filter(s => (s.customerEmail || '').toLowerCase() === em);
}

async function updateSubscriptionStatus({ id, email = '', status, isAdmin = false }) {
  const sid = String(id || '').trim();
  const nextStatus = String(status || '').trim().toLowerCase();
  const em = String(email || '').trim().toLowerCase();
  if (!sid || !['active', 'paused', 'cancelled'].includes(nextStatus)) return null;

  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      const rows = await sql`
        SELECT id, product_id, product_name, unit_price, list_price, qty, interval_key, discount_pct,
               customer_name, customer_email, status, next_delivery_date, stripe_subscription_id, created_at
        FROM bzr_subscriptions WHERE id = ${sid} LIMIT 1
      `;
      if (rows.length > 0) {
        const storedEmail = String(rows[0].customer_email || '').trim().toLowerCase();
        if (!isAdmin && storedEmail && (!em || em !== storedEmail)) return null;
        await sql`UPDATE bzr_subscriptions SET status = ${nextStatus} WHERE id = ${sid}`;
        const memHit = (globalThis._bzrCommunityMem.subscriptions || []).find(s => s.id === sid);
        if (memHit) memHit.status = nextStatus;
        return _mapSubRow({ ...rows[0], status: nextStatus });
      }
    }
  } catch (_) {}

  const mem = (globalThis._bzrCommunityMem.subscriptions || []).find(s => s.id === sid);
  if (!mem) return null;
  const storedEmail = String(mem.customerEmail || '').trim().toLowerCase();
  if (!isAdmin && storedEmail && (!em || em !== storedEmail)) return null;
  mem.status = nextStatus;
  return mem;
}

function _generateGiftCardCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(12);
  let raw = '';
  for (let i = 0; i < 12; i++) raw += alphabet[bytes[i] % alphabet.length];
  return `BZR-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function _mapGiftCardRow(r) {
  return {
    code: r.code,
    initialAmount: Number(r.initial_amount || 0),
    balance: Number(r.balance || 0),
    recipientName: r.recipient_name || '',
    recipientEmail: r.recipient_email || '',
    senderName: r.sender_name || '',
    message: r.message || '',
    status: r.status || 'active',
    orderNumber: r.order_number || '',
    lastRedeemedOrder: r.last_redeemed_order || '',
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null
  };
}

async function issueGiftCard({
  amount,
  recipientName = '',
  recipientEmail = '',
  senderName = '',
  message = '',
  orderNumber = '',
  code = ''
}) {
  const amt = Number(Math.max(5, Math.min(1000, Number(amount) || 25)).toFixed(2));
  const ord = String(orderNumber || '').trim().slice(0, 80);

  if (ord) {
    try {
      const sql = await ensureCommunityTables();
      if (sql) {
        const existingRows = await sql`
          SELECT code, initial_amount, balance, recipient_name, recipient_email, sender_name, message, status, order_number, last_redeemed_order, created_at
          FROM bzr_gift_cards WHERE order_number = ${ord} LIMIT 1
        `;
        if (existingRows.length > 0) return _mapGiftCardRow(existingRows[0]);
      }
    } catch (_) {}
    const memByOrder = (globalThis._bzrCommunityMem.giftCards || []).find(g => g.orderNumber && g.orderNumber === ord);
    if (memByOrder) return memByOrder;
  }

  const normalizedCode = String(code || '').trim().toUpperCase() || _generateGiftCardCode();
  const card = {
    code: normalizedCode,
    initialAmount: amt,
    balance: amt,
    recipientName: String(recipientName || '').trim().slice(0, 80),
    recipientEmail: String(recipientEmail || '').trim().toLowerCase().slice(0, 120),
    senderName: String(senderName || '').trim().slice(0, 80),
    message: String(message || '').trim().slice(0, 240),
    status: 'active',
    orderNumber: ord,
    lastRedeemedOrder: '',
    createdAt: new Date().toISOString()
  };

  if (!Array.isArray(globalThis._bzrCommunityMem.giftCards)) globalThis._bzrCommunityMem.giftCards = [];
  globalThis._bzrCommunityMem.giftCards.unshift(card);
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      await sql`
        INSERT INTO bzr_gift_cards (
          code, initial_amount, balance, recipient_name, recipient_email, sender_name, message, status, order_number, last_redeemed_order, created_at
        ) VALUES (
          ${card.code}, ${card.initialAmount}, ${card.balance}, ${card.recipientName}, ${card.recipientEmail},
          ${card.senderName}, ${card.message}, ${card.status}, ${card.orderNumber}, ${card.lastRedeemedOrder}, ${card.createdAt}
        )
      `;
    }
  } catch (_) {}
  return card;
}

async function getGiftCard(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return null;
  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      const rows = await sql`
        SELECT code, initial_amount, balance, recipient_name, recipient_email, sender_name, message, status, order_number, last_redeemed_order, created_at
        FROM bzr_gift_cards WHERE UPPER(code) = ${code} LIMIT 1
      `;
      if (rows.length > 0) return _mapGiftCardRow(rows[0]);
    }
  } catch (_) {}
  return (globalThis._bzrCommunityMem.giftCards || []).find(g => (g.code || '').toUpperCase() === code) || null;
}

async function deductGiftCardBalance(rawCode, amountUsd, orderNumber = '') {
  const code = String(rawCode || '').trim().toUpperCase();
  const deduct = Math.max(0, Number(amountUsd) || 0);
  const ord = String(orderNumber || '').trim().slice(0, 80);
  if (!code || deduct <= 0) return null;

  try {
    const sql = await ensureCommunityTables();
    if (sql) {
      const rows = await sql`
        SELECT code, initial_amount, balance, recipient_name, recipient_email, sender_name, message, status, order_number, last_redeemed_order, created_at
        FROM bzr_gift_cards WHERE UPPER(code) = ${code} LIMIT 1
      `;
      if (rows.length > 0) {
        const cur = _mapGiftCardRow(rows[0]);
        if (ord && cur.lastRedeemedOrder === ord) return cur;
        const nextBal = Number(Math.max(0, cur.balance - deduct).toFixed(2));
        const nextStatus = nextBal <= 0.009 ? 'redeemed' : 'active';
        await sql`
          UPDATE bzr_gift_cards
          SET balance = ${nextBal}, status = ${nextStatus}, last_redeemed_order = ${ord}
          WHERE UPPER(code) = ${code}
        `;
        const memHit = (globalThis._bzrCommunityMem.giftCards || []).find(g => (g.code || '').toUpperCase() === code);
        if (memHit) { memHit.balance = nextBal; memHit.status = nextStatus; memHit.lastRedeemedOrder = ord; }
        return { ...cur, balance: nextBal, status: nextStatus, lastRedeemedOrder: ord };
      }
    }
  } catch (_) {}

  const mem = (globalThis._bzrCommunityMem.giftCards || []).find(g => (g.code || '').toUpperCase() === code);
  if (!mem) return null;
  if (ord && mem.lastRedeemedOrder === ord) return mem;
  mem.balance = Number(Math.max(0, mem.balance - deduct).toFixed(2));
  mem.status = mem.balance <= 0.009 ? 'redeemed' : 'active';
  mem.lastRedeemedOrder = ord;
  return mem;
}

module.exports = {
  isCommunityDbConfigured,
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
  getGiftCard,
  deductGiftCardBalance
};
