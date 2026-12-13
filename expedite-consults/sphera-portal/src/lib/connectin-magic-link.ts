import crypto from "crypto"
import { getAuthSecret, signPayload, verifySignedPayload } from "@/lib/connectin-crypto"
import {
  firebaseKvDeleteItem,
  firebaseKvGetItem,
  firebaseKvSetItem,
} from "@/lib/connectin-firebase-kv"

const MAGIC_LINK_KV_MAP = "connectln_magic_links_v1"
export const MAGIC_LINK_TTL_MS = 10 * 60 * 1000 // 10 minutes
export const MAGIC_LINK_TTL_SEC = 10 * 60

export interface MagicLinkPayload {
  email: string
  nonce: string
  rememberDevice: boolean
  issuedAt: number
  expiresAt: number
}

export async function createMagicLinkToken(params: {
  email: string
  rememberDevice?: boolean
}): Promise<{ token: string; expiresAt: number }> {
  const cleanEmail = params.email.trim().toLowerCase()
  const nonce = crypto.randomBytes(18).toString("hex")
  const now = Date.now()
  const expiresAt = now + MAGIC_LINK_TTL_MS
  const payload: MagicLinkPayload = {
    email: cleanEmail,
    nonce,
    rememberDevice: params.rememberDevice !== false,
    issuedAt: now,
    expiresAt,
  }
  const token = signPayload(payload, getAuthSecret())
  await firebaseKvSetItem(
    MAGIC_LINK_KV_MAP,
    `ml:${nonce}`,
    { email: cleanEmail, used: false, expiresAt },
    MAGIC_LINK_TTL_SEC
  ).catch(() => {})
  return { token, expiresAt }
}

export async function consumeMagicLinkToken(token: string): Promise<MagicLinkPayload | null> {
  if (!token) return null
  const payload = verifySignedPayload<MagicLinkPayload>(token, getAuthSecret())
  if (!payload || !payload.email || !payload.nonce) return null
  if (!payload.expiresAt || Date.now() > payload.expiresAt) return null

  const key = `ml:${payload.nonce}`
  const existing = await firebaseKvGetItem<{ email: string; used: boolean; expiresAt: number }>(
    MAGIC_LINK_KV_MAP,
    key
  ).catch(() => null)
  if (!existing || existing.used) return null

  await firebaseKvSetItem(
    MAGIC_LINK_KV_MAP,
    key,
    { ...existing, used: true },
    60
  ).catch(() => {})
  await firebaseKvDeleteItem(MAGIC_LINK_KV_MAP, key).catch(() => {})
  return payload
}
