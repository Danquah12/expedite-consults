import { NextRequest, NextResponse } from "next/server"
import { connectinDb } from "@/lib/connectin-db"
import { createSignedSessionToken } from "@/lib/connectin-crypto"
import { createMagicLinkToken, consumeMagicLinkToken } from "@/lib/connectin-magic-link"
import { sendConnectInMagicLinkEmail } from "@/lib/connectin-email"
import { issueTrustedDeviceCookie } from "@/lib/connectin-trusted-device"
import { checkLoginLockout, clearLoginLockout } from "@/lib/connectin-auth-lockout"
import { pullCloudUsersIntoDb, resolveRequestGeoLocation } from "@/lib/connectin-cloud-sync"

export const dynamic = "force-dynamic"
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function resolveOrigin(req: NextRequest): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "conectln.com"
  const proto = req.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https")
  return `${proto}://${host}`
}

/**
 * POST: Send a 10-minute single-use passwordless magic sign-in link to the user's email.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const email = String(body?.email || "").trim().toLowerCase()
    const rememberDevice = body?.rememberDevice !== false
    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 })
    }

    const lockCheck = await checkLoginLockout({ email })
    if (lockCheck.locked) {
      return NextResponse.json({ error: lockCheck.message, locked: true }, { status: 423 })
    }

    await pullCloudUsersIntoDb().catch(() => [])
    const existing = connectinDb.findUserByEmail(email)
    const displayName = existing
      ? connectinDb.findProfileByUserId(existing.id)?.name || email.split("@")[0]
      : email.split("@")[0]

    const { token, expiresAt } = await createMagicLinkToken({ email, rememberDevice })
    const magicUrl = `${resolveOrigin(req)}/api/connectin/auth/magic-link?token=${encodeURIComponent(token)}`
    const sendRes = await sendConnectInMagicLinkEmail({ toEmail: email, fullName: displayName, magicUrl })

    if (!sendRes.success) {
      return NextResponse.json(
        { error: sendRes.error || "Unable to send sign-in link right now." },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      email,
      expiresAt,
      message: `A 1-click sign-in link has been sent to ${email}. It expires in 10 minutes.`,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Magic link request failed." }, { status: 500 })
  }
}

/**
 * GET: Consume a single-use magic link token, issue session + optional 30-day trusted device cookie, and redirect to /connectin.
 */
export async function GET(req: NextRequest) {
  const origin = resolveOrigin(req)
  const token = String(req.nextUrl.searchParams.get("token") || "").trim()
  const payload = await consumeMagicLinkToken(token)
  if (!payload) {
    return NextResponse.redirect(`${origin}/connectin-login?error=magic_link_expired`)
  }

  await pullCloudUsersIntoDb().catch(() => [])
  let user = connectinDb.findUserByEmail(payload.email)
  if (!user) {
    const cleanName = payload.email.split("@")[0].replace(/[._-]+/g, " ").trim() || "ConnectLn Member"
    const titleName = cleanName.replace(/\b\w/g, (c) => c.toUpperCase())
    const created = connectinDb.createUser(
      {
        email: payload.email,
        phone: "",
        role: "NORMAL_USER",
        status: "ACTIVE",
        passwordHash: "",
        emailVerified: true,
        mfaEnabled: false,
      } as any,
      {
        name: titleName,
        headline: "ConnectLn Verified Member",
        avatar: "",
        coverImage: "",
        location: "United States",
        about: "",
        skills: [],
        connectionsCount: 0,
        followersCount: 0,
        isVerified: true,
      } as any
    )
    user = created.user
  }

  const profile = connectinDb.findProfileByUserId(user.id)
  const geo = resolveRequestGeoLocation(req)
  const session = connectinDb.createSession(user.id, {
    ipAddress: geo.ipAddress,
    userAgent: req.headers.get("user-agent") || "Web Browser",
    location: geo.locationLabel,
  })
  const sessionToken = session.token
  void profile

  await clearLoginLockout({ email: payload.email }).catch(() => {})

  const res = NextResponse.redirect(`${origin}/connectin`)
  res.cookies.set("connectin_session", sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  })
  if (payload.rememberDevice) {
    await issueTrustedDeviceCookie(res, {
      userId: user.id,
      email: user.email,
      userAgent: req.headers.get("user-agent") || "",
    })
  }
  return res
}
