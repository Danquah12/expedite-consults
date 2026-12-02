/**
 * TrePath 2.27.0 Persistent Neon Serverless PostgreSQL Store.
 * Complements Vercel Private Blob (`blobStore.ts`) with relational persistence
 * for assessments, durable job queues, and owner authorization / domain-proof ledgers.
 */

import { neon, type NeonQueryFunction } from '@neondatabase/serverless'

let cachedSql: NeonQueryFunction<false, false> | null = null
let schemaReady = false

export function isTrePathPostgresConfigured(): boolean {
  return Boolean((process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim())
}

function getSql(): NeonQueryFunction<false, false> | null {
  if (cachedSql) return cachedSql
  const url = (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim()
  if (!url) return null
  cachedSql = neon(url)
  return cachedSql
}

async function ensureTrePathSchema(sql: NeonQueryFunction<false, false>): Promise<void> {
  if (schemaReady) return
  await sql`
    CREATE TABLE IF NOT EXISTS trepath_kv_store (
      namespace TEXT NOT NULL,
      item_key TEXT NOT NULL,
      payload_json JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (namespace, item_key)
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS trepath_assessments (
      scan_id BIGINT PRIMARY KEY,
      lifecycle_status TEXT NOT NULL,
      target_url TEXT NOT NULL,
      overall_risk_index_100 NUMERIC(6,2),
      findings_count INT NOT NULL DEFAULT 0,
      payload_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  schemaReady = true
}

export async function pgPutJson(namespace: string, itemKey: string, value: unknown): Promise<boolean> {
  const sql = getSql()
  if (!sql) return false
  try {
    await ensureTrePathSchema(sql)
    await sql`
      INSERT INTO trepath_kv_store (namespace, item_key, payload_json, updated_at)
      VALUES (${namespace}, ${itemKey}, ${JSON.stringify(value)}::jsonb, NOW())
      ON CONFLICT (namespace, item_key) DO UPDATE SET
        payload_json = EXCLUDED.payload_json,
        updated_at = NOW()
    `
    return true
  } catch (err) {
    console.warn('[trepath-postgres] pgPutJson error:', err)
    return false
  }
}

export async function pgGetJson<T>(namespace: string, itemKey: string): Promise<T | null> {
  const sql = getSql()
  if (!sql) return null
  try {
    await ensureTrePathSchema(sql)
    const rows = (await sql`
      SELECT payload_json FROM trepath_kv_store
      WHERE namespace = ${namespace} AND item_key = ${itemKey}
      LIMIT 1
    `) as Array<{ payload_json: T }>
    return rows[0]?.payload_json ?? null
  } catch {
    return null
  }
}

export async function pgUpsertAssessment(params: {
  scanId: number
  lifecycleStatus: string
  targetUrl: string
  risk100: number | null
  findingsCount: number
  payload: unknown
}): Promise<boolean> {
  const sql = getSql()
  if (!sql) return false
  try {
    await ensureTrePathSchema(sql)
    const raw = JSON.stringify(params.payload)
    // Store summary in Postgres JSONB (keep row under 1.5MB; full report stays in Private Blob)
    const storedPayload = raw.length <= 1_500_000 ? params.payload : {
      scan_id: params.scanId,
      lifecycle_status: params.lifecycleStatus,
      target_url: params.targetUrl,
      overall_risk_index_100: params.risk100,
      findings_count: params.findingsCount,
      blob_externalized: true,
    }
    await sql`
      INSERT INTO trepath_assessments (
        scan_id, lifecycle_status, target_url, overall_risk_index_100, findings_count, payload_json, created_at, updated_at
      ) VALUES (
        ${params.scanId},
        ${params.lifecycleStatus},
        ${params.targetUrl},
        ${params.risk100},
        ${params.findingsCount},
        ${JSON.stringify(storedPayload)}::jsonb,
        NOW(),
        NOW()
      )
      ON CONFLICT (scan_id) DO UPDATE SET
        lifecycle_status = EXCLUDED.lifecycle_status,
        target_url = EXCLUDED.target_url,
        overall_risk_index_100 = EXCLUDED.overall_risk_index_100,
        findings_count = EXCLUDED.findings_count,
        payload_json = EXCLUDED.payload_json,
        updated_at = NOW()
    `
    return true
  } catch (err) {
    console.warn('[trepath-postgres] pgUpsertAssessment error:', err)
    return false
  }
}

export async function pgGetAssessment<T>(scanId: number): Promise<T | null> {
  const sql = getSql()
  if (!sql) return null
  try {
    await ensureTrePathSchema(sql)
    const rows = (await sql`
      SELECT payload_json FROM trepath_assessments WHERE scan_id = ${scanId} LIMIT 1
    `) as Array<{ payload_json: T }>
    return rows[0]?.payload_json ?? null
  } catch {
    return null
  }
}
