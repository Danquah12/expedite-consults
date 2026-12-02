import { get, list, put } from '@vercel/blob'
import { isTrePathPostgresConfigured, pgGetJson, pgPutJson } from './postgresStore.js'

/**
 * TrePath 2.27.0 — Durable Hybrid Persistence Layer (Vercel Private Blob + Neon PostgreSQL)
 * Stores authenticated worker registrations, continuous heartbeat history,
 * durable job queues, raw scanner execution artifacts, and detached Ed25519 bundles.
 */

export function isBlobConfigured(): boolean {
  return Boolean((process.env.BLOB_READ_WRITE_TOKEN || '').trim())
}

export async function readPrivateJson<T>(pathname: string, fallback: T): Promise<T> {
  if (isBlobConfigured()) {
    try {
      const res = await get(pathname, { access: 'private', useCache: false })
      if (res && res.statusCode === 200 && res.stream) {
        const text = await new Response(res.stream).text()
        return JSON.parse(text) as T
      }
    } catch {
      // fall through to Neon PostgreSQL replica
    }
  }
  if (isTrePathPostgresConfigured()) {
    const fromPg = await pgGetJson<T>('blob-mirror', pathname)
    if (fromPg !== null) return fromPg
  }
  return fallback
}

export async function writePrivateJson(pathname: string, data: unknown): Promise<{ pathname: string; url: string } | null> {
  const pgPromise = isTrePathPostgresConfigured() ? pgPutJson('blob-mirror', pathname, data) : Promise.resolve(false)
  if (!isBlobConfigured()) {
    const ok = await pgPromise
    return ok ? { pathname, url: `postgres://trepath_kv_store/${pathname}` } : null
  }
  const body = JSON.stringify(data, null, 2)
  const [blob] = await Promise.all([
    put(pathname, body, {
      access: 'private',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/json'
    }).catch(() => null),
    pgPromise
  ])
  if (blob) return { pathname: blob.pathname, url: blob.url }
  return null
}

export async function writePrivateText(pathname: string, text: string, contentType = 'text/plain; charset=utf-8'): Promise<{ pathname: string; url: string } | null> {
  if (!isBlobConfigured()) return null
  const blob = await put(pathname, text, {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType
  })
  return { pathname: blob.pathname, url: blob.url }
}

export async function readPrivateText(pathname: string): Promise<string | null> {
  if (!isBlobConfigured()) return null
  try {
    const res = await get(pathname, { access: 'private', useCache: false })
    if (!res || res.statusCode !== 200 || !res.stream) return null
    return await new Response(res.stream).text()
  } catch {
    return null
  }
}

export async function listPrivatePrefix(prefix: string) {
  if (!isBlobConfigured()) return []
  try {
    const res = await list({ prefix, limit: 100 })
    return res.blobs || []
  } catch {
    return []
  }
}
