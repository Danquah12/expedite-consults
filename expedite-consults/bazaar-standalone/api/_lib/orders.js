// Serverless Neon Postgres helper for Bazaar order persistence & email audit trail.
const { neon } = require('@neondatabase/serverless');

function _getUrl() {
  return (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function isOrdersDbConfigured() {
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

async function ensureOrdersTable() {
  const sql = _getSql();
  if (globalThis._bzrOrdersSchemaReady) return sql;
  await sql`
    CREATE TABLE IF NOT EXISTS bzr_orders (
      order_number TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL DEFAULT '',
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL DEFAULT '',
      shipping_address TEXT NOT NULL DEFAULT '',
      items_json TEXT NOT NULL DEFAULT '[]',
      subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
      shipping_cost NUMERIC(10,2) NOT NULL DEFAULT 0,
      total_paid NUMERIC(10,2) NOT NULL DEFAULT 0,
      delivery_estimate TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'received',
      carrier TEXT NULL,
      tracking_number TEXT NULL,
      received_email_id TEXT NULL,
      shipped_email_id TEXT NULL,
      owner_alert_email_id TEXT NULL,
      traffic_source TEXT NOT NULL DEFAULT '',
      fulfillment_provider TEXT NULL,
      fulfillment_external_id TEXT NULL,
      fulfillment_status TEXT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      shipped_at TIMESTAMPTZ NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE bzr_orders ADD COLUMN IF NOT EXISTS owner_alert_email_id TEXT NULL`;
  await sql`ALTER TABLE bzr_orders ADD COLUMN IF NOT EXISTS traffic_source TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE bzr_orders ADD COLUMN IF NOT EXISTS fulfillment_provider TEXT NULL`;
  await sql`ALTER TABLE bzr_orders ADD COLUMN IF NOT EXISTS fulfillment_external_id TEXT NULL`;
  await sql`ALTER TABLE bzr_orders ADD COLUMN IF NOT EXISTS fulfillment_status TEXT NULL`;
  globalThis._bzrOrdersSchemaReady = true;
  return sql;
}

function _rowToOrder(r) {
  if (!r) return null;
  let items = [];
  try {
    items = JSON.parse(r.items_json || '[]');
  } catch (_) {
    items = [];
  }
  return {
    orderNumber: r.order_number,
    customerName: r.customer_name || '',
    customerEmail: r.customer_email,
    customerPhone: r.customer_phone || '',
    shippingAddress: r.shipping_address || '',
    items: Array.isArray(items) ? items : [],
    subtotal: Number(r.subtotal || 0),
    shippingCost: Number(r.shipping_cost || 0),
    totalPaid: Number(r.total_paid || 0),
    deliveryEstimate: r.delivery_estimate || '',
    status: r.status || 'received',
    carrier: r.carrier || null,
    trackingNumber: r.tracking_number || null,
    receivedEmailId: r.received_email_id || null,
    shippedEmailId: r.shipped_email_id || null,
    ownerAlertEmailId: r.owner_alert_email_id || null,
    trafficSource: r.traffic_source || '',
    fulfillmentProvider: r.fulfillment_provider || null,
    fulfillmentExternalId: r.fulfillment_external_id || null,
    fulfillmentStatus: r.fulfillment_status || null,
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
    shippedAt: r.shipped_at ? new Date(r.shipped_at).toISOString() : null,
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null
  };
}

async function getOrder(orderNumber) {
  if (!isOrdersDbConfigured()) return null;
  const sql = await ensureOrdersTable();
  const rows = await sql`
    SELECT * FROM bzr_orders WHERE order_number = ${String(orderNumber)} LIMIT 1
  `;
  return _rowToOrder(rows[0]);
}

async function upsertOrder(order) {
  if (!isOrdersDbConfigured()) return null;
  const sql = await ensureOrdersTable();
  const itemsJson = JSON.stringify(order.items || []);
  const trafficSource = String(order.trafficSource || '').trim().slice(0, 80);
  const now = new Date().toISOString();
  const rows = await sql`
    INSERT INTO bzr_orders (
      order_number, customer_name, customer_email, customer_phone,
      shipping_address, items_json, subtotal, shipping_cost, total_paid,
      delivery_estimate, status, traffic_source, created_at, updated_at
    ) VALUES (
      ${order.orderNumber}, ${order.customerName || ''}, ${order.customerEmail},
      ${order.customerPhone || ''}, ${order.shippingAddress || ''}, ${itemsJson},
      ${Number(order.subtotal || 0)}, ${Number(order.shippingCost || 0)}, ${Number(order.totalPaid || 0)},
      ${order.deliveryEstimate || ''}, ${order.status || 'received'}, ${trafficSource}, ${now}, ${now}
    )
    ON CONFLICT (order_number) DO UPDATE SET
      customer_name = COALESCE(NULLIF(EXCLUDED.customer_name, ''), bzr_orders.customer_name),
      customer_email = EXCLUDED.customer_email,
      customer_phone = COALESCE(NULLIF(EXCLUDED.customer_phone, ''), bzr_orders.customer_phone),
      shipping_address = COALESCE(NULLIF(EXCLUDED.shipping_address, ''), bzr_orders.shipping_address),
      items_json = CASE WHEN EXCLUDED.items_json <> '[]' THEN EXCLUDED.items_json ELSE bzr_orders.items_json END,
      subtotal = CASE WHEN EXCLUDED.subtotal > 0 THEN EXCLUDED.subtotal ELSE bzr_orders.subtotal END,
      shipping_cost = CASE WHEN EXCLUDED.shipping_cost > 0 THEN EXCLUDED.shipping_cost ELSE bzr_orders.shipping_cost END,
      total_paid = CASE WHEN EXCLUDED.total_paid > 0 THEN EXCLUDED.total_paid ELSE bzr_orders.total_paid END,
      delivery_estimate = COALESCE(NULLIF(EXCLUDED.delivery_estimate, ''), bzr_orders.delivery_estimate),
      traffic_source = COALESCE(NULLIF(EXCLUDED.traffic_source, ''), bzr_orders.traffic_source),
      updated_at = ${now}
    RETURNING *
  `;
  return _rowToOrder(rows[0]);
}

async function markReceivedEmailSent(orderNumber, emailId) {
  if (!isOrdersDbConfigured()) return null;
  const sql = await ensureOrdersTable();
  const now = new Date().toISOString();
  await sql`
    UPDATE bzr_orders
    SET received_email_id = ${String(emailId || '')}, updated_at = ${now}
    WHERE order_number = ${String(orderNumber)}
  `;
}

async function markShipped(orderNumber, { carrier, trackingNumber, emailId }) {
  if (!isOrdersDbConfigured()) return null;
  const sql = await ensureOrdersTable();
  const now = new Date().toISOString();
  await sql`
    UPDATE bzr_orders
    SET status = 'shipped',
        carrier = ${String(carrier || '')},
        tracking_number = ${String(trackingNumber || '')},
        shipped_email_id = ${String(emailId || '')},
        shipped_at = ${now},
        updated_at = ${now}
    WHERE order_number = ${String(orderNumber)}
  `;
}

async function markPaidReceived(orderNumber, emailId, ownerAlertEmailId) {
  if (!isOrdersDbConfigured()) return null;
  const sql = await ensureOrdersTable();
  const now = new Date().toISOString();
  await sql`
    UPDATE bzr_orders
    SET status = CASE WHEN status = 'shipped' THEN 'shipped' ELSE 'received' END,
        received_email_id = COALESCE(NULLIF(${String(emailId || '')}, ''), received_email_id),
        owner_alert_email_id = COALESCE(NULLIF(${String(ownerAlertEmailId || '')}, ''), owner_alert_email_id),
        updated_at = ${now}
    WHERE order_number = ${String(orderNumber)}
  `;
}

async function markOwnerAlertSent(orderNumber, ownerAlertEmailId) {
  if (!isOrdersDbConfigured() || !ownerAlertEmailId) return null;
  const sql = await ensureOrdersTable();
  const now = new Date().toISOString();
  await sql`
    UPDATE bzr_orders
    SET owner_alert_email_id = ${String(ownerAlertEmailId)}, updated_at = ${now}
    WHERE order_number = ${String(orderNumber)}
  `;
}

async function markFulfillmentSubmitted(orderNumber, { provider, externalId, status }) {
  if (!isOrdersDbConfigured()) return null;
  const sql = await ensureOrdersTable();
  const now = new Date().toISOString();
  await sql`
    UPDATE bzr_orders
    SET fulfillment_provider = ${String(provider || '')},
        fulfillment_external_id = ${String(externalId || '')},
        fulfillment_status = ${String(status || 'submitted')},
        updated_at = ${now}
    WHERE order_number = ${String(orderNumber)}
  `;
}

async function listOrders(limit = 50) {
  if (!isOrdersDbConfigured()) return [];
  const sql = await ensureOrdersTable();
  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
  const rows = await sql`
    SELECT * FROM bzr_orders ORDER BY created_at DESC LIMIT ${safeLimit}
  `;
  return rows.map(_rowToOrder);
}

module.exports = {
  isOrdersDbConfigured,
  ensureOrdersTable,
  getOrder,
  listOrders,
  upsertOrder,
  markReceivedEmailSent,
  markPaidReceived,
  markOwnerAlertSent,
  markFulfillmentSubmitted,
  markShipped
};
