// Serverless Neon Postgres helper for Bazaar storefront visitor, buyer-intent & traffic tracking.
const { neon } = require('@neondatabase/serverless');
const { isOrdersDbConfigured, ensureOrdersTable } = require('./orders');

const ALLOWED_EVENT_TYPES = new Set([
  'page_view',
  'product_view',
  'add_to_cart',
  'buy_now',
  'checkout_open',
  'checkout_submit',
  'checkout_cancelled',
  'purchase_verified',
  'subscription_started',
  'payment_completed'
]);

const PLATFORM_META = {
  bazaar: { label: 'Bazaar', url: 'https://bazaar-standalone.vercel.app' },
  vibeloop: { label: 'VibeLoop · noctis.social', url: 'https://noctis.social' },
  sphera: { label: 'Sphera · ConnectLn', url: 'https://conectln.com' },
  'expedite-consults': { label: 'Expedite Consults', url: 'https://expedite-consults.vercel.app' },
  'noctis-ai': { label: 'Noctis AI', url: 'https://noctis-ai.vercel.app' }
};

function normalizePlatform(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s || s === 'bazaar' || s === 'bazaar-standalone') return 'bazaar';
  if (s === 'vibeloop' || s === 'vibeloop-platform' || s.includes('noctis.social')) return 'vibeloop';
  if (s === 'sphera' || s === 'sphera-portal' || s === 'connectln' || s.includes('conectln')) return 'sphera';
  if (s === 'expedite-consults' || s === 'expedite') return 'expedite-consults';
  if (s === 'noctis-ai' || s === 'noctisai') return 'noctis-ai';
  return 'bazaar';
}

function _getUrl() {
  return (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function isTrackingDbConfigured() {
  return Boolean(_getUrl());
}

function _getSql() {
  if (!globalThis._bzrNeonSql) {
    const url = _getUrl();
    if (!url) throw new Error('DATABASE_URL is not configured.');
    globalThis._bzrNeonSql = neon(url);
  }
  return globalThis._bzrNeonSql;
}

async function ensureTrackingTable() {
  const sql = _getSql();
  if (globalThis._bzrTrackingSchemaReady) return sql;
  await sql`
    CREATE TABLE IF NOT EXISTS bzr_buyer_events (
      id BIGSERIAL PRIMARY KEY,
      platform TEXT NOT NULL DEFAULT 'bazaar',
      session_id TEXT NOT NULL DEFAULT '',
      event_type TEXT NOT NULL,
      product_id TEXT NOT NULL DEFAULT '',
      product_name TEXT NOT NULL DEFAULT '',
      price NUMERIC(10,2) NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT 'Direct',
      referrer TEXT NOT NULL DEFAULT '',
      page_path TEXT NOT NULL DEFAULT '/',
      buyer_email TEXT NOT NULL DEFAULT '',
      meta_json TEXT NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE bzr_buyer_events ADD COLUMN IF NOT EXISTS platform TEXT NOT NULL DEFAULT 'bazaar'`;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_events_created ON bzr_buyer_events (created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_events_type ON bzr_buyer_events (event_type, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_events_platform ON bzr_buyer_events (platform, created_at DESC)`;
  globalThis._bzrTrackingSchemaReady = true;
  return sql;
}

const PREVIEW_HOST_RE = /(?:^|\/\/|@)(?:[a-z0-9-]+-kwesi-asiedus-projects\.vercel\.ap[p]?|(?:bazaar-standalone|vibeloop|sphera-portal|expedite-consults|noctis-ai)-[a-z0-9-]+\.vercel\.ap[p]?|(?:[a-z0-9-]+\.)?vercel\.com)/i;
const BOT_UA_RE = /(?:vercel-screenshot|headlesschrome|puppeteer|playwright|lighthouse|pagespeed|ahrefsbot|semrushbot|mj12bot|dotbot|bytespider|curl\/|python-urllib|go-http-client|bazaar-deliveryhub-verifier)/i;

function isPreviewOrBotRequest({ host = '', origin = '', referrer = '', userAgent = '' } = {}) {
  const hostOrigin = `${host} ${origin}`.toLowerCase();
  if (PREVIEW_HOST_RE.test(hostOrigin)) return true;
  if (PREVIEW_HOST_RE.test(String(referrer || '').toLowerCase())) return true;
  if (BOT_UA_RE.test(String(userAgent || ''))) return true;
  return false;
}

function normalizeSource(rawSource, referrer) {
  const candidate = String(rawSource || '').trim();
  const ref = String(referrer || '').trim();
  const combined = (candidate + ' ' + ref).toLowerCase();

  if (combined.includes('google') || combined.includes('gclid') || combined.includes('srsltid')) {
    return 'Google Shopping';
  }
  if (combined.includes('bing') || combined.includes('msn') || combined.includes('msclkid') || combined.includes('copilot')) {
    return 'Microsoft/Bing';
  }
  if (combined.includes('facebook') || combined.includes('instagram') || combined.includes('fbclid') || combined.includes('fb.') || combined.includes('meta')) {
    return 'Meta (FB/IG)';
  }
  if (combined.includes('pinterest') || combined.includes('epik')) {
    return 'Pinterest';
  }
  if (combined.includes('tiktok') || combined.includes('ttclid')) {
    return 'TikTok';
  }
  if (combined.includes('walmart')) {
    return 'Walmart';
  }
  if (combined.includes('amazon') || combined.includes('amzn')) {
    return 'Amazon';
  }

  if (candidate && candidate.toLowerCase() !== 'direct' && !/vercel\.ap|vercel\.com/i.test(candidate)) {
    return candidate.slice(0, 60);
  }

  if (ref) {
    try {
      const host = new URL(ref).hostname.replace(/^www\./i, '').toLowerCase();
      const isInternalOrPreview =
        !host ||
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === 'bazaar-standalone.vercel.app' ||
        host === 'noctis.social' ||
        host === 'conectln.com' ||
        host === 'sphera-portal.vercel.app' ||
        host === 'expedite-consults.vercel.app' ||
        host === 'expediteconsults.com' ||
        host === 'noctis-ai.vercel.app' ||
        host === 'dstrike.app' ||
        host.endsWith('.vercel.app') ||
        host === 'vercel.com' ||
        host.endsWith('.vercel.com');
      if (!isInternalOrPreview) {
        return host.slice(0, 60);
      }
    } catch (_) {
      // Ignore invalid referrer URLs and fall back to Direct
    }
  }

  return 'Direct';
}

async function recordBuyerEvent(evt) {
  if (!isTrackingDbConfigured()) {
    return { recorded: false, reason: 'db_unconfigured' };
  }
  const eventType = String(evt?.eventType || '').trim();
  if (!ALLOWED_EVENT_TYPES.has(eventType)) {
    throw new Error(`Unsupported buyer event_type: ${eventType}`);
  }

  const sql = await ensureTrackingTable();
  const platform = normalizePlatform(evt.platform);
  const sessionId = String(evt.sessionId || '').trim().slice(0, 80);
  const productId = String(evt.productId || '').trim().slice(0, 100);
  const productName = String(evt.productName || '').trim().slice(0, 180);
  const price = Math.max(0, Number(evt.price) || 0);
  const source = normalizeSource(evt.source, evt.referrer).slice(0, 60);
  const referrer = String(evt.referrer || '').trim().slice(0, 300);
  const pagePath = String(evt.pagePath || '/').trim().slice(0, 200);
  const buyerEmail = String(evt.buyerEmail || '').trim().slice(0, 140);
  let metaJson = '{}';
  try {
    metaJson = JSON.stringify(evt.meta && typeof evt.meta === 'object' ? evt.meta : {}).slice(0, 1000);
  } catch (_) {
    metaJson = '{}';
  }

  await sql`
    INSERT INTO bzr_buyer_events (
      platform, session_id, event_type, product_id, product_name, price,
      source, referrer, page_path, buyer_email, meta_json
    ) VALUES (
      ${platform}, ${sessionId}, ${eventType}, ${productId}, ${productName}, ${price},
      ${source}, ${referrer}, ${pagePath}, ${buyerEmail}, ${metaJson}
    )
  `;

  return { recorded: true, platform };
}

async function getTrackingSummary({ days = 30, limit = 60, platform = 'all' } = {}) {
  const safeDays = Math.max(1, Math.min(365, parseInt(days, 10) || 30));
  const safeLimit = Math.max(1, Math.min(200, parseInt(limit, 10) || 60));
  const rawPlat = String(platform || 'all').trim().toLowerCase();
  const selectedPlatform = rawPlat === 'all' || !rawPlat ? 'all' : normalizePlatform(rawPlat);
  const allFlag = selectedPlatform === 'all';

  if (!isTrackingDbConfigured()) {
    return {
      days: safeDays,
      selectedPlatform,
      platforms: Object.entries(PLATFORM_META).map(([k, v]) => ({
        platform: k,
        label: v.label,
        url: v.url,
        visitors: 0,
        pageViews: 0,
        intentActions: 0,
        checkouts: 0,
        subscriptions: 0
      })),
      funnel: {
        visitors: 0,
        page_view: 0,
        product_view: 0,
        add_to_cart: 0,
        buy_now: 0,
        checkout_open: 0,
        checkout_submit: 0,
        checkout_cancelled: 0,
        purchase_verified: 0,
        subscription_started: 0,
        payment_completed: 0
      },
      sources: [],
      topProducts: [],
      recentEvents: [],
      orderStats: {
        abandonedOrPending: 0,
        received: 0,
        shipped: 0,
        paidCount: 0,
        paidRevenue: 0
      }
    };
  }

  const sql = await ensureTrackingTable();
  if (isOrdersDbConfigured()) {
    await ensureOrdersTable();
  }

  const [funnelRows, sourceRows, productRows, recentRows, platformRows, orderRows, channelOrderRows] = await Promise.all([
    sql`
      SELECT
        COUNT(DISTINCT NULLIF(session_id, ''))::int AS visitors,
        COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_view,
        COUNT(*) FILTER (WHERE event_type = 'product_view')::int AS product_view,
        COUNT(*) FILTER (WHERE event_type = 'add_to_cart')::int AS add_to_cart,
        COUNT(*) FILTER (WHERE event_type = 'buy_now')::int AS buy_now,
        COUNT(*) FILTER (WHERE event_type = 'checkout_open')::int AS checkout_open,
        COUNT(*) FILTER (WHERE event_type = 'checkout_submit')::int AS checkout_submit,
        COUNT(*) FILTER (WHERE event_type = 'checkout_cancelled')::int AS checkout_cancelled,
        COUNT(*) FILTER (WHERE event_type = 'purchase_verified')::int AS purchase_verified,
        COUNT(*) FILTER (WHERE event_type = 'subscription_started')::int AS subscription_started,
        COUNT(*) FILTER (WHERE event_type = 'payment_completed')::int AS payment_completed
      FROM bzr_buyer_events
      WHERE created_at >= NOW() - make_interval(days => ${safeDays})
        AND (${allFlag} OR COALESCE(NULLIF(platform, ''), 'bazaar') = ${selectedPlatform})
        AND LOWER(source) NOT LIKE '%vercel.ap%'
        AND LOWER(source) NOT LIKE '%vercel.com%'
        AND LOWER(referrer) NOT LIKE '%kwesi-asiedus-projects.vercel.app%'
    `,
    sql`
      SELECT
        COALESCE(NULLIF(source, ''), 'Direct') AS source,
        COUNT(*)::int AS events,
        COUNT(DISTINCT NULLIF(session_id, ''))::int AS visitors,
        COUNT(*) FILTER (WHERE event_type IN ('add_to_cart', 'buy_now', 'checkout_open', 'checkout_submit', 'purchase_verified', 'subscription_started', 'payment_completed'))::int AS intent_actions
      FROM bzr_buyer_events
      WHERE created_at >= NOW() - make_interval(days => ${safeDays})
        AND (${allFlag} OR COALESCE(NULLIF(platform, ''), 'bazaar') = ${selectedPlatform})
        AND LOWER(source) NOT LIKE '%vercel.ap%'
        AND LOWER(source) NOT LIKE '%vercel.com%'
        AND LOWER(referrer) NOT LIKE '%kwesi-asiedus-projects.vercel.app%'
      GROUP BY 1
      ORDER BY visitors DESC, events DESC
      LIMIT 15
    `,
    sql`
      SELECT
        product_id,
        product_name,
        COUNT(*) FILTER (WHERE event_type = 'product_view')::int AS views,
        COUNT(*) FILTER (WHERE event_type IN ('add_to_cart', 'buy_now'))::int AS carts,
        COUNT(*) FILTER (WHERE event_type IN ('checkout_submit', 'subscription_started', 'payment_completed'))::int AS checkouts
      FROM bzr_buyer_events
      WHERE created_at >= NOW() - make_interval(days => ${safeDays})
        AND product_name <> ''
        AND (${allFlag} OR COALESCE(NULLIF(platform, ''), 'bazaar') = ${selectedPlatform})
        AND LOWER(source) NOT LIKE '%vercel.ap%'
        AND LOWER(source) NOT LIKE '%vercel.com%'
        AND LOWER(referrer) NOT LIKE '%kwesi-asiedus-projects.vercel.app%'
      GROUP BY product_id, product_name
      ORDER BY (COUNT(*) FILTER (WHERE event_type IN ('add_to_cart', 'buy_now', 'subscription_started', 'payment_completed')) * 3 + COUNT(*) FILTER (WHERE event_type = 'product_view')) DESC
      LIMIT 15
    `,
    sql`
      SELECT
        id, COALESCE(NULLIF(platform, ''), 'bazaar') AS platform,
        session_id, event_type, product_id, product_name, price,
        source, referrer, page_path, buyer_email, meta_json, created_at
      FROM bzr_buyer_events
      WHERE (${allFlag} OR COALESCE(NULLIF(platform, ''), 'bazaar') = ${selectedPlatform})
        AND LOWER(source) NOT LIKE '%vercel.ap%'
        AND LOWER(source) NOT LIKE '%vercel.com%'
        AND LOWER(referrer) NOT LIKE '%kwesi-asiedus-projects.vercel.app%'
      ORDER BY created_at DESC
      LIMIT ${safeLimit}
    `,
    sql`
      SELECT
        COALESCE(NULLIF(platform, ''), 'bazaar') AS platform,
        COUNT(DISTINCT NULLIF(session_id, ''))::int AS visitors,
        COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
        COUNT(*) FILTER (WHERE event_type IN ('add_to_cart', 'buy_now', 'checkout_open', 'checkout_submit', 'purchase_verified', 'subscription_started', 'payment_completed'))::int AS intent_actions,
        COUNT(*) FILTER (WHERE event_type IN ('checkout_submit', 'payment_completed', 'purchase_verified'))::int AS checkouts,
        COUNT(*) FILTER (WHERE event_type = 'subscription_started')::int AS subscriptions
      FROM bzr_buyer_events
      WHERE created_at >= NOW() - make_interval(days => ${safeDays})
        AND LOWER(source) NOT LIKE '%vercel.ap%'
        AND LOWER(source) NOT LIKE '%vercel.com%'
        AND LOWER(referrer) NOT LIKE '%kwesi-asiedus-projects.vercel.app%'
      GROUP BY 1
    `,
    sql`
      SELECT
        COUNT(*) FILTER (WHERE status = 'pending_payment')::int AS abandoned_or_pending,
        COUNT(*) FILTER (WHERE status = 'received')::int AS received,
        COUNT(*) FILTER (WHERE status = 'shipped')::int AS shipped,
        COALESCE(SUM(CASE WHEN status IN ('received', 'shipped') THEN total_paid ELSE 0 END), 0)::float AS paid_revenue
      FROM bzr_orders
    `,
    sql`
      SELECT
        COALESCE(NULLIF(traffic_source, ''), 'Direct') AS source,
        COUNT(*) FILTER (WHERE status IN ('received', 'shipped'))::int AS paid_orders,
        COALESCE(SUM(CASE WHEN status IN ('received', 'shipped') THEN total_paid ELSE 0 END), 0)::float AS revenue
      FROM bzr_orders
      GROUP BY 1
    `
  ]);

  const f = funnelRows[0] || {};
  const o = orderRows[0] || {};
  const receivedCount = Number(o.received || 0);
  const shippedCount = Number(o.shipped || 0);

  const platMap = new Map();
  for (const r of platformRows) {
    platMap.set(r.platform || 'bazaar', {
      visitors: Number(r.visitors || 0),
      pageViews: Number(r.page_views || 0),
      intentActions: Number(r.intent_actions || 0),
      checkouts: Number(r.checkouts || 0),
      subscriptions: Number(r.subscriptions || 0)
    });
  }

  const platforms = Object.entries(PLATFORM_META).map(([key, meta]) => {
    const counts = platMap.get(key) || {
      visitors: 0,
      pageViews: 0,
      intentActions: 0,
      checkouts: 0,
      subscriptions: 0
    };
    return {
      platform: key,
      label: meta.label,
      url: meta.url,
      ...counts
    };
  });

  const channelMap = new Map([
    ['Amazon', { paidOrders: 0, revenue: 0 }],
    ['Walmart', { paidOrders: 0, revenue: 0 }],
    ['Pinterest', { paidOrders: 0, revenue: 0 }],
    ['Google Shopping', { paidOrders: 0, revenue: 0 }],
    ['Meta (FB/IG)', { paidOrders: 0, revenue: 0 }],
    ['TikTok', { paidOrders: 0, revenue: 0 }],
    ['Direct', { paidOrders: 0, revenue: 0 }]
  ]);
  for (const r of (channelOrderRows || [])) {
    const ch = normalizeSource(r.source || 'Direct', '');
    const key = channelMap.has(ch) ? ch : 'Direct';
    const cur = channelMap.get(key);
    cur.paidOrders += Number(r.paid_orders || 0);
    cur.revenue += Number(r.revenue || 0);
  }
  const channelSales = Array.from(channelMap.entries()).map(([channel, st]) => ({
    channel,
    paidOrders: st.paidOrders,
    revenue: Number(st.revenue.toFixed(2))
  }));

  return {
    days: safeDays,
    selectedPlatform,
    platforms,
    channelSales,
    funnel: {
      visitors: Number(f.visitors || 0),
      page_view: Number(f.page_view || 0),
      product_view: Number(f.product_view || 0),
      add_to_cart: Number(f.add_to_cart || 0),
      buy_now: Number(f.buy_now || 0),
      checkout_open: Number(f.checkout_open || 0),
      checkout_submit: Number(f.checkout_submit || 0),
      checkout_cancelled: Number(f.checkout_cancelled || 0),
      purchase_verified: Number(f.purchase_verified || 0),
      subscription_started: Number(f.subscription_started || 0),
      payment_completed: Number(f.payment_completed || 0)
    },
    sources: sourceRows.map(r => ({
      source: r.source || 'Direct',
      events: Number(r.events || 0),
      visitors: Number(r.visitors || 0),
      intentActions: Number(r.intent_actions || 0)
    })),
    topProducts: productRows.map(r => ({
      productId: r.product_id || '',
      productName: r.product_name || '',
      views: Number(r.views || 0),
      carts: Number(r.carts || 0),
      checkouts: Number(r.checkouts || 0)
    })),
    recentEvents: recentRows.map(r => {
      let meta = {};
      try { meta = JSON.parse(r.meta_json || '{}'); } catch (_) { meta = {}; }
      return {
        id: Number(r.id),
        platform: r.platform || 'bazaar',
        sessionId: r.session_id || '',
        eventType: r.event_type,
        productId: r.product_id || '',
        productName: r.product_name || '',
        price: Number(r.price || 0),
        source: r.source || 'Direct',
        pagePath: r.page_path || '/',
        buyerEmail: r.buyer_email || '',
        meta,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : null
      };
    }),
    orderStats: {
      abandonedOrPending: Number(o.abandoned_or_pending || 0),
      received: receivedCount,
      shipped: shippedCount,
      paidCount: receivedCount + shippedCount,
      paidRevenue: Number(o.paid_revenue || 0)
    }
  };
}

module.exports = {
  isTrackingDbConfigured,
  ensureTrackingTable,
  isPreviewOrBotRequest,
  normalizePlatform,
  normalizeSource,
  recordBuyerEvent,
  getTrackingSummary,
  ALLOWED_EVENT_TYPES
};
