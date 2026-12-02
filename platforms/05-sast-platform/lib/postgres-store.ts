/**
 * XTRIKE Persistent Neon Serverless PostgreSQL Store.
 * Replaces ephemeral single-instance tmp state with durable relational storage
 * across serverless invocations whenever `DATABASE_URL` is configured.
 */

import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type { PersistentScanJob } from "@/lib/scan-job-store";

let cachedSql: NeonQueryFunction<false, false> | null = null;
let schemaInitialized = false;

export function isPostgresConfigured(): boolean {
  return Boolean((process.env.DATABASE_URL || process.env.POSTGRES_URL || "").trim());
}

function getSqlClient(): NeonQueryFunction<false, false> | null {
  if (cachedSql) return cachedSql;
  const conn = (process.env.DATABASE_URL || process.env.POSTGRES_URL || "").trim();
  if (!conn) return null;
  cachedSql = neon(conn);
  return cachedSql;
}

async function ensureSchema(sql: NeonQueryFunction<false, false>): Promise<void> {
  if (schemaInitialized) return;
  await sql`
    CREATE TABLE IF NOT EXISTS xtrike_scan_jobs (
      job_id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      execution_category TEXT NOT NULL,
      persistence_mode TEXT NOT NULL,
      blob_url TEXT,
      repo_url TEXT,
      files_analyzed INT NOT NULL DEFAULT 0,
      files_eligible INT NOT NULL DEFAULT 0,
      total_findings INT NOT NULL DEFAULT 0,
      payload_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL,
      completed_at TIMESTAMPTZ
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS xtrike_queue_events (
      id BIGSERIAL PRIMARY KEY,
      job_id TEXT NOT NULL,
      topic TEXT NOT NULL,
      message_id TEXT,
      status TEXT NOT NULL,
      detail TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  schemaInitialized = true;
}

export async function upsertScanJobInPostgres(job: PersistentScanJob): Promise<boolean> {
  const sql = getSqlClient();
  if (!sql) return false;
  try {
    await ensureSchema(sql);
    const { fullResult: _omitFullResultForIndex, ...compactJob } = job;
    // Keep up to 1.5MB full payload cleanly inside JSONB (larger bundles live in Vercel Private Blob)
    const serialized = JSON.stringify(job);
    const toStore = serialized.length <= 1_500_000 ? job : compactJob;
    await sql`
      INSERT INTO xtrike_scan_jobs (
        job_id, status, execution_category, persistence_mode, blob_url,
        repo_url, files_analyzed, files_eligible, total_findings,
        payload_json, created_at, updated_at, completed_at
      ) VALUES (
        ${job.jobId},
        ${job.status},
        ${job.executionCategory},
        ${job.persistenceMode},
        ${job.blobUrl || null},
        ${job.request?.repoUrl || job.request?.localRootDir || "attached-workspace"},
        ${job.progress?.filesAnalyzed || 0},
        ${job.progress?.filesEligible || 0},
        ${job.resultSummary?.totalFindings || 0},
        ${JSON.stringify(toStore)}::jsonb,
        ${job.createdAtIso}::timestamptz,
        ${job.updatedAtIso}::timestamptz,
        ${job.completedAtIso ? job.completedAtIso : null}::timestamptz
      )
      ON CONFLICT (job_id) DO UPDATE SET
        status = EXCLUDED.status,
        execution_category = EXCLUDED.execution_category,
        persistence_mode = EXCLUDED.persistence_mode,
        blob_url = EXCLUDED.blob_url,
        files_analyzed = EXCLUDED.files_analyzed,
        files_eligible = EXCLUDED.files_eligible,
        total_findings = EXCLUDED.total_findings,
        payload_json = EXCLUDED.payload_json,
        updated_at = EXCLUDED.updated_at,
        completed_at = EXCLUDED.completed_at
    `;
    return true;
  } catch (err) {
    console.warn("[xtrike-postgres] upsertScanJobInPostgres failed:", err);
    return false;
  }
}

export async function getScanJobFromPostgres(jobId: string): Promise<PersistentScanJob | null> {
  const sql = getSqlClient();
  if (!sql) return null;
  try {
    await ensureSchema(sql);
    const rows = (await sql`
      SELECT payload_json FROM xtrike_scan_jobs WHERE job_id = ${jobId} LIMIT 1
    `) as Array<{ payload_json: PersistentScanJob }>;
    return rows[0]?.payload_json || null;
  } catch {
    return null;
  }
}

export async function listScanJobsFromPostgres(limit = 30): Promise<PersistentScanJob[] | null> {
  const sql = getSqlClient();
  if (!sql) return null;
  try {
    await ensureSchema(sql);
    const safeLimit = Math.max(1, Math.min(100, limit));
    const rows = (await sql`
      SELECT payload_json FROM xtrike_scan_jobs ORDER BY created_at DESC LIMIT ${safeLimit}
    `) as Array<{ payload_json: PersistentScanJob }>;
    return rows.map((r) => {
      const { fullResult: _omit, ...summary } = r.payload_json;
      return summary;
    });
  } catch {
    return null;
  }
}

export async function recordQueueEventInPostgres(params: {
  jobId: string;
  topic: string;
  messageId?: string;
  status: string;
  detail?: string;
}): Promise<void> {
  const sql = getSqlClient();
  if (!sql) return;
  try {
    await ensureSchema(sql);
    await sql`
      INSERT INTO xtrike_queue_events (job_id, topic, message_id, status, detail)
      VALUES (${params.jobId}, ${params.topic}, ${params.messageId || null}, ${params.status}, ${params.detail || null})
    `;
  } catch {
    // non-fatal audit log write
  }
}
