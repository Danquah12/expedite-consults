// Serverless Neon Postgres inventory, stock guard, auto-decrement & supplier status helper.
const { neon } = require('@neondatabase/serverless');

const ALLOWED_SOURCES = new Set(['on_hand', 'printful', 'cjdropshipping', 'wholesale2b', 'manual']);

function _getUrl() {
  return (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function isInventoryDbConfigured() {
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

async function ensureInventoryTables() {
  const sql = _getSql();
  if (globalThis._bzrInventorySchemaReady) return sql;
  await sql`
    CREATE TABLE IF NOT EXISTS bzr_inventory (
      sku TEXT PRIMARY KEY,
      product_name TEXT NOT NULL DEFAULT '',
      fulfillment_source TEXT NOT NULL DEFAULT 'on_hand',
      supplier_sku TEXT NOT NULL DEFAULT '',
      on_hand INTEGER NOT NULL DEFAULT 25,
      safety_buffer INTEGER NOT NULL DEFAULT 2,
      low_stock_threshold INTEGER NOT NULL DEFAULT 5,
      paused BOOLEAN NOT NULL DEFAULT FALSE,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS bzr_inventory_deductions (
      order_number TEXT PRIMARY KEY,
      deducted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  globalThis._bzrInventorySchemaReady = true;
  return sql;
}

function _rowToInventory(r) {
  if (!r) return null;
  const onHand = Math.max(0, parseInt(r.on_hand, 10) || 0);
  const safetyBuffer = Math.max(0, parseInt(r.safety_buffer, 10) || 0);
  const lowStockThreshold = Math.max(0, parseInt(r.low_stock_threshold, 10) || 0);
  const paused = Boolean(r.paused);
  const fulfillmentSource = ALLOWED_SOURCES.has(r.fulfillment_source) ? r.fulfillment_source : 'on_hand';
  const sellable = paused ? 0 : Math.max(0, onHand - safetyBuffer);
  const isLowStock = !paused && fulfillmentSource !== 'printful' && onHand <= lowStockThreshold;
  return {
    sku: String(r.sku),
    productName: String(r.product_name || ''),
    fulfillmentSource,
    supplierSku: String(r.supplier_sku || ''),
    onHand,
    safetyBuffer,
    lowStockThreshold,
    paused,
    notes: String(r.notes || ''),
    sellable,
    isLowStock,
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null
  };
}

function getSupplierConnectionStatus() {
  const printfulOk = Boolean((process.env.PRINTFUL_API_KEY || '').trim());
  const cjOk = Boolean(
    (process.env.CJ_ACCESS_TOKEN || '').trim()
    || ((process.env.CJ_EMAIL || '').trim() && (process.env.CJ_API_KEY || '').trim())
  );
  const w2bOk = Boolean((process.env.WHOLESALE2B_FEED_URL || '').trim());
  return {
    printful: {
      configured: printfulOk,
      envVars: ['PRINTFUL_API_KEY'],
      label: 'Printful (POD Auto-Fulfillment)'
    },
    cjdropshipping: {
      configured: cjOk,
      envVars: ['CJ_EMAIL', 'CJ_API_KEY'],
      label: 'CJdropshipping (US Warehouse)'
    },
    wholesale2b: {
      configured: w2bOk,
      envVars: ['WHOLESALE2B_FEED_URL', 'WHOLESALE2B_API_KEY'],
      label: 'Wholesale2B (US Wholesale Feed)'
    }
  };
}

async function listInventory(limit = 200) {
  if (!isInventoryDbConfigured()) return [];
  const sql = await ensureInventoryTables();
  const safeLimit = Math.max(1, Math.min(500, Number(limit) || 200));
  const rows = await sql`
    SELECT * FROM bzr_inventory ORDER BY updated_at DESC LIMIT ${safeLimit}
  `;
  return rows.map(_rowToInventory);
}

async function getInventoryMap() {
  const map = new Map();
  if (!isInventoryDbConfigured()) return map;
  const items = await listInventory(500);
  for (const it of items) {
    if (it && it.sku) map.set(it.sku, it);
  }
  return map;
}

async function upsertInventoryItem(payload) {
  if (!isInventoryDbConfigured()) {
    throw new Error('DATABASE_URL is not configured.');
  }
  const sku = String(payload?.sku || '').trim().slice(0, 120);
  if (!sku) {
    throw new Error('SKU is required.');
  }
  const productName = String(payload?.productName || '').trim().slice(0, 200);
  const rawSource = String(payload?.fulfillmentSource || 'on_hand').trim().toLowerCase();
  const fulfillmentSource = ALLOWED_SOURCES.has(rawSource) ? rawSource : 'on_hand';
  const supplierSku = String(payload?.supplierSku || '').trim().slice(0, 120);
  const onHand = Math.max(0, parseInt(payload?.onHand ?? 25, 10) || 0);
  const safetyBuffer = Math.max(0, parseInt(payload?.safetyBuffer ?? 2, 10) || 0);
  const lowStockThreshold = Math.max(0, parseInt(payload?.lowStockThreshold ?? 5, 10) || 0);
  const paused = Boolean(payload?.paused);
  const notes = String(payload?.notes || '').trim().slice(0, 400);

  const sql = await ensureInventoryTables();
  const rows = await sql`
    INSERT INTO bzr_inventory (
      sku, product_name, fulfillment_source, supplier_sku,
      on_hand, safety_buffer, low_stock_threshold, paused, notes, updated_at
    ) VALUES (
      ${sku}, ${productName}, ${fulfillmentSource}, ${supplierSku},
      ${onHand}, ${safetyBuffer}, ${lowStockThreshold}, ${paused}, ${notes}, NOW()
    )
    ON CONFLICT (sku) DO UPDATE SET
      product_name = COALESCE(NULLIF(EXCLUDED.product_name, ''), bzr_inventory.product_name),
      fulfillment_source = EXCLUDED.fulfillment_source,
      supplier_sku = EXCLUDED.supplier_sku,
      on_hand = EXCLUDED.on_hand,
      safety_buffer = EXCLUDED.safety_buffer,
      low_stock_threshold = EXCLUDED.low_stock_threshold,
      paused = EXCLUDED.paused,
      notes = EXCLUDED.notes,
      updated_at = NOW()
    RETURNING *
  `;
  return _rowToInventory(rows[0]);
}

async function checkCartStock(items) {
  if (!isInventoryDbConfigured() || !Array.isArray(items) || items.length === 0) {
    return { ok: true, blocked: [] };
  }
  const map = await getInventoryMap();
  if (map.size === 0) return { ok: true, blocked: [] };

  const blocked = [];
  for (const it of items) {
    const skuKey = String((it && (it.id || it.sku)) || '').trim();
    if (!skuKey) continue;
    const rec = map.get(skuKey);
    if (!rec) continue;
    const qty = Math.max(1, Number(it && it.qty) || 1);
    if (rec.paused) {
      blocked.push({
        sku: skuKey,
        name: it.name || rec.productName || skuKey,
        reason: 'Currently paused by seller'
      });
    } else if (rec.fulfillmentSource !== 'printful' && rec.sellable < qty) {
      blocked.push({
        sku: skuKey,
        name: it.name || rec.productName || skuKey,
        reason: rec.sellable <= 0 ? 'Out of stock' : `Only ${rec.sellable} left in stock`
      });
    }
  }
  return { ok: blocked.length === 0, blocked };
}

async function deductStockForOrder(orderNumber, items) {
  if (!isInventoryDbConfigured() || !orderNumber || !Array.isArray(items) || items.length === 0) {
    return { deducted: false, lowStockAlerts: [] };
  }
  const sql = await ensureInventoryTables();
  const claimed = await sql`
    INSERT INTO bzr_inventory_deductions (order_number)
    VALUES (${String(orderNumber)})
    ON CONFLICT (order_number) DO NOTHING
    RETURNING order_number
  `;
  if (!claimed || claimed.length === 0) {
    return { deducted: false, lowStockAlerts: [] };
  }

  const lowStockMap = new Map();
  for (const it of items) {
    const skuKey = String((it && (it.id || it.sku)) || '').trim();
    if (!skuKey) continue;
    const qty = Math.max(1, Number(it && it.qty) || 1);
    const updated = await sql`
      UPDATE bzr_inventory
      SET on_hand = GREATEST(0, on_hand - ${qty}),
          updated_at = NOW()
      WHERE sku = ${skuKey}
        AND fulfillment_source <> 'printful'
      RETURNING *
    `;
    if (updated && updated[0]) {
      const row = _rowToInventory(updated[0]);
      if (row.onHand <= row.lowStockThreshold) {
        lowStockMap.set(row.sku, row);
      }
    }
  }

  return { deducted: true, lowStockAlerts: [...lowStockMap.values()] };
}

module.exports = {
  isInventoryDbConfigured,
  ensureInventoryTables,
  getSupplierConnectionStatus,
  listInventory,
  getInventoryMap,
  upsertInventoryItem,
  checkCartStock,
  deductStockForOrder,
  ALLOWED_SOURCES
};
