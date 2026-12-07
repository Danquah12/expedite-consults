import { NextRequest, NextResponse } from "next/server"
import { connectinDb } from "@/lib/connectin-db"
import {
  pullCloudUsersIntoDb,
  upsertCloudUser,
  removeStaleCloudUserKey,
  recordGlobalUserActivity,
} from "@/lib/connectin-cloud-sync"
import { auth } from "@/auth"
import { createDynamicOTP, validateOTP } from "@/lib/connectin-otp"
import { sendConnectInOTPEmail } from "@/lib/connectin-email"
import { sendConnectInSMS } from "@/lib/connectin-sms"
import { findProfessionById, findEnclaveById } from "@/lib/connectin-professions"
import { registerWhatsAppMemberNumber } from "@/lib/connectin-whatsapp-directory"
import { isSuperAdminUser } from "@/lib/connectin-profile"
import {
  normalizeInternationalPhone,
  formatInternationalPhonePretty,
  looksLikeInternationalPhone,
} from "@/lib/connectin-international-phones"

export const dynamic = "force-dynamic"
export const revalidate = 0

function isDeliverableEmail(raw?: string): boolean {
  const s = String(raw || "").trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return false
  if (
    s.endsWith("@connectin.app") ||
    s.endsWith("@connectin.phone") ||
    s.endsWith("@conectln.com") ||
    s.endsWith(".conectln.com")
  ) {
    return false
  }
  return true
}

function maskEmail(email?: string): string {
  const s = String(email || "").trim()
  const at = s.indexOf("@")
  if (at <= 1) return s ? "***" : ""
  return `${s.slice(0, 2)}***${s.slice(at)}`
}

function maskPhone(phone?: string): string {
  const digits = String(phone || "").replace(/[^\d]/g, "")
  if (digits.length < 4) return ""
  return `•••-•••-${digits.slice(-4)}`
}

async function resolveAuthenticatedUser(req: NextRequest) {
  // Fast-path: check signed connectin_session cookie first (< 5ms, never overwrites newly signed profile edits)
  let token = req.cookies.get("connectin_session")?.value
  if (!token) {
    const authHeader = req.headers.get("authorization")
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim()
    }
  }

  if (token) {
    const session = connectinDb.findSessionByToken(token)
    if (session) {
      const user = connectinDb.findUserById(session.userId)
      if (user) {
        const profile = connectinDb.findProfileByUserId(user.id)
        if (profile) {
          return { user, profile, session }
        }
      }
    }
  }

  await Promise.race([
    pullCloudUsersIntoDb().catch(() => {}),
    new Promise((r) => setTimeout(r, 1500)),
  ])

  try {
    const nextAuthSession = await auth()
    if (nextAuthSession?.user?.email) {
      const email = nextAuthSession.user.email.toLowerCase().trim()
      const user = connectinDb.findUserByEmail(email)
      const profile = user ? connectinDb.findProfileByUserId(user.id) : undefined
      if (user && profile) {
        return { user, profile, session: null }
      }
    }
  } catch {
    // non-fatal
  }

  return null
}

export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveAuthenticatedUser(req)
    if (!resolved) {
      return NextResponse.json(
        {
          ok: false,
          authenticated: false,
          error: "Please sign in to ConnectLn to access the 2FA Profile Settings Portal.",
        },
        { status: 401 }
      )
    }

    const { user, profile } = resolved
    const canDeliverEmail = isDeliverableEmail(user.email)
    const cleanPhone =
      user.phone && looksLikeInternationalPhone(user.phone) ? normalizeInternationalPhone(user.phone) : ""
    const canDeliverSms = Boolean(cleanPhone)
    const isAdmin = isSuperAdminUser({ name: profile.name, email: user.email })

    return NextResponse.json(
      {
        ok: true,
        authenticated: true,
        canDeliverEmail,
        canDeliverSms,
        maskedEmail: canDeliverEmail ? maskEmail(user.email) : "",
        maskedPhone: cleanPhone ? maskPhone(cleanPhone) : "",
        prettyPhone: cleanPhone ? formatInternationalPhonePretty(cleanPhone) : "",
        profile: {
          id: user.id,
          userId: user.id,
          name: profile.name,
          email: user.email,
          phone: cleanPhone,
          phoneVerified: Boolean(cleanPhone),
          avatar: profile.avatar,
          headline: profile.headline || "",
          location: profile.location || "",
          about: profile.about || "",
          profession: profile.profession || "",
          professionId: profile.professionId || "",
          professionCategory: profile.professionCategory || "",
          professionEnclave: profile.professionEnclave || "",
          role: isAdmin ? "admin" : user.role || "personal",
          skills: Array.isArray(profile.skills) ? profile.skills : [],
        },
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    )
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to load profile settings." },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const resolved = await resolveAuthenticatedUser(req)
    if (!resolved) {
      return NextResponse.json(
        {
          ok: false,
          authenticated: false,
          error: "Authentication required. Please sign in to ConnectLn first.",
        },
        { status: 401 }
      )
    }

    const { user, profile } = resolved
    const body = await req.json().catch(() => ({}))
    const action = String(body?.action || "").trim()

    const canDeliverEmail = isDeliverableEmail(user.email)
    const cleanPhone =
      user.phone && looksLikeInternationalPhone(user.phone) ? normalizeInternationalPhone(user.phone) : ""
    const otpTargetKey = `profile_change:${(user.email || user.id).toLowerCase().trim()}`

    // STEP 1: Issue & deliver 6-digit 2FA OTP to user's verified email / mobile phone
    if (action === "request_otp") {
      const requestedChannel = String(body?.channel || "all").toLowerCase()
      const channel: "email" | "sms" | "all" =
        requestedChannel === "email" && canDeliverEmail
          ? "email"
          : requestedChannel === "sms" && cleanPhone
            ? "sms"
            : "all"

      if (!canDeliverEmail && !cleanPhone) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Your account does not have a deliverable email or mobile number on file for 2FA verification.",
          },
          { status: 400 }
        )
      }

      const { code, challengeToken } = createDynamicOTP(otpTargetKey, 10)
      if (cleanPhone) {
        connectinDb.setOTP(cleanPhone, code, 10)
      }
      if (canDeliverEmail) {
        connectinDb.setOTP(user.email.toLowerCase().trim(), code, 10)
      }

      const deliveredChannels: string[] = []
      const pendingProfTitle = String(body?.pendingChanges?.profession || "").trim()
      const pendingHeadline = pendingProfTitle
        ? `Profile & Profession Update → ${pendingProfTitle}`
        : "Profile Settings Update"

      const deliveryOps: Promise<void>[] = []

      if ((channel === "email" || channel === "all") && canDeliverEmail) {
        deliveryOps.push(
          sendConnectInOTPEmail({
            toEmail: user.email,
            fullName: profile.name,
            code,
            action: "login_2fa",
          })
            .then((r) => {
              if (r?.success) deliveredChannels.push(`Email (${maskEmail(user.email)})`)
            })
            .catch(() => {})
        )
      }

      if ((channel === "sms" || channel === "all") && cleanPhone) {
        deliveryOps.push(
          sendConnectInSMS({
            toPhone: cleanPhone,
            code,
            fullName: `${profile.name} (${pendingHeadline})`,
            channel: "sms",
          })
            .then((r) => {
              if (r?.success) deliveredChannels.push(`SMS (${maskPhone(cleanPhone)})`)
            })
            .catch(() => {})
        )
      }

      await Promise.race([
        Promise.allSettled(deliveryOps),
        new Promise((r) => setTimeout(r, 4500)),
      ])

      const deliverySummary =
        deliveredChannels.length > 0
          ? `6-digit 2FA verification code sent via ${deliveredChannels.join(" & ")}.`
          : `6-digit 2FA verification code dispatched to your verified ${
              canDeliverEmail ? `email (${maskEmail(user.email)})` : `phone (${maskPhone(cleanPhone)})`
            }.`

      return NextResponse.json({
        ok: true,
        otpChallengeToken: challengeToken,
        deliveredChannels,
        deliverySummary,
        maskedEmail: canDeliverEmail ? maskEmail(user.email) : "",
        maskedPhone: cleanPhone ? maskPhone(cleanPhone) : "",
        expiresInMinutes: 10,
      })
    }

    // STEP 2: Verify 6-digit 2FA OTP and permanently commit profile & profession changes
    if (action === "verify_and_commit") {
      const otpCode = String(body?.otpCode || "").trim()
      const otpChallengeToken = String(body?.otpChallengeToken || "").trim()
      const changes = body?.changes || {}

      if (!/^\d{6}$/.test(otpCode)) {
        return NextResponse.json(
          {
            ok: false,
            code: "INVALID_OTP",
            error: "Please enter the 6-digit 2FA verification code sent to your email or phone.",
          },
          { status: 400 }
        )
      }

      let isValid = await validateOTP(otpTargetKey, otpCode, otpChallengeToken || undefined)
      if (!isValid && cleanPhone) {
        isValid = await validateOTP(cleanPhone, otpCode)
      }
      if (!isValid && canDeliverEmail) {
        isValid = await validateOTP(user.email.toLowerCase().trim(), otpCode)
      }

      if (!isValid) {
        return NextResponse.json(
          {
            ok: false,
            code: "INVALID_OTP",
            error: "Invalid or expired 6-digit 2FA code. Please check your message or request a new code.",
          },
          { status: 400 }
        )
      }

      const prevProfession = profile.profession || ""
      const prevName = profile.name || ""
      const prevHeadline = (profile.headline || "").trim()
      const prevAbout = (profile.about || "").trim()
      const nextProfIdRaw = String(changes?.professionId || "").trim()
      const profDef = nextProfIdRaw ? findProfessionById(nextProfIdRaw) : undefined
      const enclaveDef = profDef
        ? findEnclaveById(profDef.enclaveId)
        : changes?.professionEnclave
          ? findEnclaveById(String(changes.professionEnclave))
          : undefined

      const nextName = String(changes?.name || "").trim()
      const nextHeadline = String(changes?.headline || "").trim()
      const nextLocation = String(changes?.location || "").trim()
      const nextAbout = String(changes?.about || "").trim()

      if (nextName && nextName.length >= 2) {
        profile.name = nextName
      }

      const professionChanged = Boolean(
        profDef &&
          (profDef.id !== profile.professionId ||
            profDef.title.toLowerCase() !== prevProfession.toLowerCase())
      )

      const userCustomizedHeadline = Boolean(nextHeadline && nextHeadline !== prevHeadline)
      const userCustomizedAbout = Boolean(nextAbout && nextAbout !== prevAbout)

      if (profDef) {
        profile.profession = profDef.title
        profile.professionId = profDef.id
        profile.professionCategory = profDef.categoryName
        profile.professionEnclave = profDef.enclaveId
        if (professionChanged && !userCustomizedHeadline) {
          profile.headline =
            profDef.defaultHeadline || `${profDef.title} · Verified ConnectLn Member`
        } else if (userCustomizedHeadline) {
          profile.headline = nextHeadline
        } else if (!profile.headline) {
          profile.headline =
            profDef.defaultHeadline || `${profDef.title} · Verified ConnectLn Member`
        }
        if (professionChanged && profDef.typicalSkills && profDef.typicalSkills.length > 0) {
          profile.skills = profDef.typicalSkills
        }
      } else {
        if (changes?.profession && String(changes.profession).trim()) {
          profile.profession = String(changes.profession).trim()
        }
        if (nextHeadline) {
          profile.headline = nextHeadline
        }
      }

      if (nextLocation) {
        profile.location = nextLocation
      }
      if (professionChanged && profDef && !userCustomizedAbout) {
        profile.about = `Verified ${profDef.title} operating within the ${
          enclaveDef?.name || "ConnectLn"
        } Enclave.`
      } else if (nextAbout) {
        profile.about = nextAbout
      }

      const nowIso = new Date().toISOString()
      const ipAddress =
        (req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "127.0.0.1")
          .split(",")[0]
          .trim()

      // Commit permanently across Cloud Users (MongoDB Atlas), Calling Directory, and Audit Log
      await Promise.allSettled([
        prevName && prevName.trim().toLowerCase() !== profile.name.trim().toLowerCase()
          ? removeStaleCloudUserKey(user.email, prevName, profile.name, user.id)
          : Promise.resolve(),
        upsertCloudUser({
          id: user.id,
          email: user.email,
          phone: cleanPhone || user.phone || "",
          name: profile.name,
          role: user.role,
          status: user.status,
          headline: profile.headline,
          avatar: profile.avatar,
          coverImage: profile.coverImage,
          location: profile.location || "United States",
          profession: profile.profession,
          professionId: profile.professionId,
          professionCategory: profile.professionCategory,
          professionEnclave: profile.professionEnclave,
          authProvider: "2FA Profile Settings Portal",
          lastLoginAt: nowIso,
          createdAt: user.createdAt || nowIso,
          updatedAt: nowIso,
        }),
        cleanPhone
          ? registerWhatsAppMemberNumber({
              phone: cleanPhone,
              name: profile.name,
              email: user.email,
              avatar: profile.avatar,
              headline: profile.headline,
              verifiedBy2FA: true,
            })
          : Promise.resolve(null),
        recordGlobalUserActivity({
          id: `act_prof2fa_${user.id}_${Date.now().toString().slice(-5)}`,
          userId: user.id,
          userName: profile.name,
          userEmail: user.email,
          userAvatar: profile.avatar,
          userRole: String(user.role || "personal").toUpperCase(),
          actionType: "PROFILE_UPDATED",
          actionLabel: professionChanged
            ? `2FA Committed Profession Change (${prevProfession || "Previous"} → ${profile.profession})`
            : "2FA Committed Profile Settings Update",
          category: "profile",
          targetTitle: `${profile.profession} · 2FA Verified`,
          details: `Verified 2FA profile commit from ${ipAddress}`,
          timestampIso: nowIso,
        }),
      ])

      // Issue refreshed HTTP-only session cookie with the newly committed profession & profile
      const refreshedSession = connectinDb.createSession(user.id, {
        ipAddress,
        userAgent: req.headers.get("user-agent") || "ConnectLn Profile Portal",
        location: profile.location || "United States",
      })

      const isAdmin = isSuperAdminUser({ name: profile.name, email: user.email })
      const committedProfile = {
        ...profile,
        id: user.id,
        userId: user.id,
        email: user.email,
        phone: cleanPhone || user.phone || "",
        phoneVerified: Boolean(cleanPhone || user.phone),
        role: isAdmin ? "admin" : user.role || "personal",
        roles: isAdmin ? ["SUPER_ADMIN"] : ["NORMAL_USER"],
      }

      const res = NextResponse.json({
        ok: true,
        committed: true,
        message: `✓ 2FA verified! Your profile & profession (${profile.profession}) have been permanently committed and will default on every future login.`,
        profile: committedProfile,
      })

      res.cookies.set("connectin_session", refreshedSession.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 30 * 24 * 60 * 60,
      })

      return res
    }

    return NextResponse.json({ ok: false, error: "Unsupported action." }, { status: 400 })
  } catch (err: any) {
    console.error("[profile-change-2fa] error:", err)
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to process 2FA profile change." },
      { status: 500 }
    )
  }
}
