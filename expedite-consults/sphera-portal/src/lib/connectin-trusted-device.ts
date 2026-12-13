import crypto from "crypto"
import type { NextRequest, NextResponse } from "next/server"
import { getAuthSecret, signPayload, verifySignedPayload } from "@/lib/connectin-crypto"
import {
  firebaseKvDeleteItem,
  firebaseKvGetItem,
  firebaseKvSetItem,
} from "@/lib/connectin-firebase-kv"

export const TRUSTED_DEVICE_COOKIE = "connectin_trusted_device"
export const TRUSTED_DEVICE_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
export const TRUSTED_DEVICE_TTL_SEC = 30 * 24 * 60 * 60
const TRUSTED_DEVICE_KV_MAP = "connectln_trusted_devices_v1"

export interface TrustedDevicePayload {
  userId: string
  email: string
  deviceId: string
  uaHash: string
  issuedAt: number
  expiresAt: number
}

interface TrustedDeviceRecord {
  deviceId: string
  userId: string
  email: string
  uaHash: string
  issuedAt: number
  expiresAt: number
}

function hashUserAgent(ua: string): string {
  return crypto
    .createHash("sha256")
    .update(String(ua || "unknown").slice(0, 240))
    .digest("hex")
    .slice(0, 16)
}

function isSecureCookie(): boolean {
  return process.env.NODE_ENV === "production"
}

export async function issueTrustedDeviceCookie(
  res: NextResponse,
  params: { userId: string; email: string; userAgent?: string }
): Promise<string> {
  const now = Date.now()
  const deviceId = crypto.randomBytes(16).toString("hex")
  const cleanEmail = String(params.email || "").trim().toLowerCase()
  const uaHash = hashUserAgent(params.userAgent || "")
  const payload: TrustedDevicePayload = {
    userId: String(params.userId),
    email: cleanEmail,
    deviceId,
    uaHash,
    issuedAt: now,
    expiresAt: now + TRUSTED_DEVICE_TTL_MS,
  }
  const token = signPayload(payload, getAuthSecret())

  const record: TrustedDeviceRecord = {
    deviceId,
    userId: payload.userId,
    email: cleanEmail,
    uaHash,
    issuedAt: now,
    expiresAt: payload.expiresAt,
  }
  await firebaseKvSetItem(TRUSTED_DEVICE_KV_MAP, `dev:${deviceId}`, record, TRUSTED_DEVICE_TTL_SEC).catch(
    () => {}
  )

  res.cookies.set(TRUSTED_DEVICE_COOKIE, token, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: TRUSTED_DEVICE_TTL_SEC,
  })
  return deviceId
}

export async function verifyTrustedDeviceRequest(
  req: NextRequest,
  expectedEmail?: string
): Promise<TrustedDevicePayload | null> {
  const raw = req.cookies.get(TRUSTED_DEVICE_COOKIE)?.value
  if (!raw) return null
  const payload = verifySignedPayload<TrustedDevicePayload>(raw, getAuthSecret())
  if (!payload) return null
  if (!payload.expiresAt || Date.now() > payload.expiresAt) return null
  if (expectedEmail) {
    const norm = expectedEmail.trim().toLowerCase()
    if (norm && payload.email.toLowerCase() !== norm) return null
  }
  const ua = req.headers.get("user-agent") || ""
  if (payload.uaHash && ua && hashUserAgent(ua) !== payload.uaHash) {
    return null
  }
  // Confirm server-side device record hasn't been revoked (fail-open only if KV times out briefly so UX stays fast)
  const record = await Promise.race([
    firebaseKvGetItem<TrustedDeviceRecord>(TRUSTED_DEVICE_KV_MAP, `dev:${payload.deviceId}`).catch(
      () => undefined
    ),
    new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 800)),
  ])
  if (record === null) return null // explicitly revoked / missing
  return payload
}

export async function revokeTrustedDeviceRequest(
  req: NextRequest,
  res: NextResponse
): Promise<void> {
  const raw = req.cookies.get(TRUSTED_DEVICE_COOKIE)?.value
  if (raw) {
    const payload = verifySignedPayload<TrustedDevicePayload>(raw, getAuthSecret())
    if (payload?.deviceId) {
      await firebaseKvDeleteItem(TRUSTED_DEVICE_KV_MAP, `dev:${payload.deviceId}`).catch(() => {})
    }
  }
  res.cookies.set(TRUSTED_DEVICE_COOKIE, "", {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  })
}
