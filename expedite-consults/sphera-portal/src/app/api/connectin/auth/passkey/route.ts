import crypto from "crypto"
import { NextRequest, NextResponse } from "next/server"
import { connectinDb } from "@/lib/connectin-db"
import { createSignedSessionToken, verifySignedSessionToken } from "@/lib/connectin-crypto"
import {
  createPasskeyChallenge,
  getPasskeyByCredentialId,
  getPasskeysByEmail,
  saveUserPasskey,
  verifyPasskeyChallenge,
} from "@/lib/connectin-passkeys"
import { issueTrustedDeviceCookie } from "@/lib/connectin-trusted-device"
import { pullCloudUsersIntoDb, resolveRequestGeoLocation } from "@/lib/connectin-cloud-sync"

export const dynamic = "force-dynamic"

function resolveRpId(req: NextRequest): string {
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "conectln.com").split(":")[0]
  return host === "localhost" ? "localhost" : host.endsWith("conectln.com") ? "conectln.com" : host
}

function parseClientDataJSON(clientDataB64Url: string): { type?: string; challenge?: string; origin?: string } | null {
  try {
    return JSON.parse(Buffer.from(clientDataB64Url, "base64url").toString("utf8"))
  } catch {
    return null
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const action = String(body?.action || "").trim()
    const rpId = resolveRpId(req)

    if (action === "login-options") {
      const email = String(body?.email || "").trim().toLowerCase()
      const { challenge, challengeToken } = createPasskeyChallenge("login", email || undefined)
      const allowCredentials = email
        ? (await getPasskeysByEmail(email)).map((p) => ({ id: p.credentialId, type: "public-key" as const }))
        : []
      return NextResponse.json({ success: true, rpId, challenge, challengeToken, allowCredentials })
    }

    if (action === "login-verify") {
      const { credentialId, clientDataJSON, authenticatorData, signature, challengeToken, rememberDevice = true } = body
      const ch = verifyPasskeyChallenge(String(challengeToken || ""), "login")
      if (!ch) return NextResponse.json({ error: "Passkey challenge expired. Try again." }, { status: 400 })
      const parsed = parseClientDataJSON(String(clientDataJSON || ""))
      if (!parsed || parsed.type !== "webauthn.get" || parsed.challenge !== ch.challenge) {
        return NextResponse.json({ error: "Invalid passkey assertion." }, { status: 401 })
      }
      const record = await getPasskeyByCredentialId(String(credentialId || ""))
      if (!record) {
        return NextResponse.json({ error: "Passkey not recognized. Sign in once with email to register it." }, { status: 404 })
      }

      // Verify WebAuthn ECDSA/RSA signature against stored SPKI public key
      const authDataBuf = Buffer.from(String(authenticatorData || ""), "base64url")
      const clientDataHash = crypto.createHash("sha256").update(Buffer.from(String(clientDataJSON || ""), "base64url")).digest()
      const signedData = Buffer.concat([authDataBuf, clientDataHash])
      const sigBuf = Buffer.from(String(signature || ""), "base64url")
      const pubKey = crypto.createPublicKey({
        key: Buffer.from(record.publicKeySpkiBase64, "base64"),
        format: "der",
        type: "spki",
      })
      const valid = crypto.verify("sha256", signedData, pubKey, sigBuf)
      if (!valid) {
        return NextResponse.json({ error: "Passkey signature verification failed." }, { status: 401 })
      }

      await pullCloudUsersIntoDb().catch(() => [])
      const user = connectinDb.findUserByEmail(record.email)
      if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 })
      const profile = connectinDb.findProfileByUserId(user.id)
      const geo = resolveRequestGeoLocation(req)
      const session = connectinDb.createSession(user.id, {
        ipAddress: geo.ipAddress,
        userAgent: req.headers.get("user-agent") || "Web Browser",
        location: geo.locationLabel,
      })
      const sessionToken = session.token
      const sessionId = session.sessionId

      await saveUserPasskey({ ...record, lastUsedAtIso: new Date().toISOString() }).catch(() => {})

      const res = NextResponse.json({ success: true, sessionId, user, profile })
      res.cookies.set("connectin_session", sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 30 * 24 * 60 * 60,
      })
      if (rememberDevice) {
        await issueTrustedDeviceCookie(res, {
          userId: user.id,
          email: user.email,
          userAgent: req.headers.get("user-agent") || "",
        })
      }
      return res
    }

    if (action === "register-options") {
      const sessionToken = req.cookies.get("connectin_session")?.value
      const session = sessionToken ? verifySignedSessionToken(sessionToken) : null
      if (!session) return NextResponse.json({ error: "Sign in first to add a Passkey." }, { status: 401 })
      const { challenge, challengeToken } = createPasskeyChallenge("register", session.email)
      return NextResponse.json({
        success: true,
        rpId,
        rpName: "ConnectLn",
        userId: Buffer.from(session.userId, "utf8").toString("base64url"),
        userName: session.email,
        userDisplayName: session.profile?.name || session.email,
        challenge,
        challengeToken,
      })
    }

    if (action === "register-verify") {
      const sessionToken = req.cookies.get("connectin_session")?.value
      const session = sessionToken ? verifySignedSessionToken(sessionToken) : null
      if (!session) return NextResponse.json({ error: "Sign in first to add a Passkey." }, { status: 401 })
      const { credentialId, publicKeySpkiBase64, clientDataJSON, challengeToken, deviceLabel } = body
      const ch = verifyPasskeyChallenge(String(challengeToken || ""), "register")
      if (!ch) return NextResponse.json({ error: "Registration challenge expired." }, { status: 400 })
      const parsed = parseClientDataJSON(String(clientDataJSON || ""))
      if (!parsed || parsed.type !== "webauthn.create" || parsed.challenge !== ch.challenge) {
        return NextResponse.json({ error: "Invalid passkey registration." }, { status: 400 })
      }
      if (!credentialId || !publicKeySpkiBase64) {
        return NextResponse.json({ error: "Browser did not return a public key. Try Chrome, Safari, or Edge." }, { status: 400 })
      }
      await saveUserPasskey({
        credentialId: String(credentialId),
        userId: session.userId,
        email: session.email,
        publicKeySpkiBase64: String(publicKeySpkiBase64),
        deviceLabel: String(deviceLabel || "This Device Passkey").slice(0, 60),
        createdAtIso: new Date().toISOString(),
      })
      return NextResponse.json({ success: true, message: "Passkey saved! Next time, sign in instantly with Face ID, Touch ID, or Windows Hello." })
    }

    return NextResponse.json({ error: "Unsupported passkey action." }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Passkey request failed." }, { status: 500 })
  }
}
