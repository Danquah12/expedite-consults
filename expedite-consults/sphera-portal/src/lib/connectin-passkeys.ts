import crypto from "crypto"
import { getAuthSecret, signPayload, verifySignedPayload } from "@/lib/connectin-crypto"
import { firebaseKvGetItem, firebaseKvSetItem } from "@/lib/connectin-firebase-kv"

const PASSKEY_KV_MAP = "connectln_passkeys_v1"

export interface StoredPasskeyRecord {
  credentialId: string
  userId: string
  email: string
  publicKeySpkiBase64: string
  deviceLabel: string
  createdAtIso: string
  lastUsedAtIso?: string
}

interface PasskeyChallengePayload {
  challenge: string
  email?: string
  purpose: "register" | "login"
  expiresAt: number
}

export function createPasskeyChallenge(purpose: "register" | "login", email?: string): {
  challenge: string
  challengeToken: string
} {
  const challenge = crypto.randomBytes(32).toString("base64url")
  const payload: PasskeyChallengePayload = {
    challenge,
    email: email ? email.trim().toLowerCase() : undefined,
    purpose,
    expiresAt: Date.now() + 5 * 60 * 1000,
  }
  return { challenge, challengeToken: signPayload(payload, getAuthSecret()) }
}

export function verifyPasskeyChallenge(
  challengeToken: string,
  expectedPurpose: "register" | "login"
): PasskeyChallengePayload | null {
  const payload = verifySignedPayload<PasskeyChallengePayload>(challengeToken, getAuthSecret())
  if (!payload || payload.purpose !== expectedPurpose) return null
  if (!payload.expiresAt || Date.now() > payload.expiresAt) return null
  return payload
}

export async function saveUserPasskey(record: StoredPasskeyRecord): Promise<void> {
  const emailKey = `email:${record.email.trim().toLowerCase()}`
  const existing =
    (await firebaseKvGetItem<StoredPasskeyRecord[]>(PASSKEY_KV_MAP, emailKey).catch(() => null)) || []
  const next = [record, ...existing.filter((p) => p.credentialId !== record.credentialId)].slice(0, 10)
  await Promise.all([
    firebaseKvSetItem(PASSKEY_KV_MAP, emailKey, next, 365 * 24 * 60 * 60),
    firebaseKvSetItem(PASSKEY_KV_MAP, `cred:${record.credentialId}`, record, 365 * 24 * 60 * 60),
  ])
}

export async function getPasskeysByEmail(email: string): Promise<StoredPasskeyRecord[]> {
  const emailKey = `email:${email.trim().toLowerCase()}`
  return (await firebaseKvGetItem<StoredPasskeyRecord[]>(PASSKEY_KV_MAP, emailKey).catch(() => null)) || []
}

export async function getPasskeyByCredentialId(credentialId: string): Promise<StoredPasskeyRecord | null> {
  if (!credentialId) return null
  return firebaseKvGetItem<StoredPasskeyRecord>(PASSKEY_KV_MAP, `cred:${credentialId}`).catch(() => null)
}
