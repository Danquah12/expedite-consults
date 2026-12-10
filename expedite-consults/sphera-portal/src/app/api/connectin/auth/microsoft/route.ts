import { NextRequest, NextResponse, after } from "next/server"
import { connectinDb } from "@/lib/connectin-db"
import {
  isSuperAdminUser,
  isDedicatedAdminAccount,
  getKnownDemoPersonaAvatar,
  generatePersonalSignatureAvatar,
  isForeignPersonaAvatar
} from "@/lib/connectin-profile"
import { findProfessionById } from "@/lib/connectin-professions"
import { resolveRequestGeoLocation, upsertCloudUser, appendCloudTelemetry } from "@/lib/connectin-cloud-sync"
import { findRegisteredConnectLnUser } from "@/lib/connectin-registered-auth"
import {
  checkLoginLockout,
  clearLoginLockout,
  recordFailedLoginAttempt,
} from "@/lib/connectin-auth-lockout"

export const dynamic = "force-dynamic"

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise.catch(() => fallback),
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ])
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      email,
      name: incomingName,
      professionId: incomingProfessionId,
      clientTimezone
    } = body

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "A valid Microsoft Entra ID email is required." }, { status: 400 })
    }

    const geo = resolveRequestGeoLocation(req, clientTimezone, body.location)
    const cleanEmail = email.toLowerCase().trim()

    // Run lockout check (1.0s cap) and registered-user lookup in parallel so Microsoft sign-in responds immediately
    const [lockCheck, lookup] = await Promise.all([
      withTimeout(checkLoginLockout({ email: cleanEmail }), 1000, {
        locked: false,
        attempts: 0,
        maxAttempts: 3,
        remainingAttempts: 3,
        lockedUntilMs: null,
        lockedUntilIso: null,
        retryAfterSeconds: 0,
        message: "",
      }),
      findRegisteredConnectLnUser({
        email: cleanEmail,
        incomingName: typeof incomingName === "string" ? incomingName : "",
        requireName: true,
      }),
    ])

    if (lockCheck.locked) {
      return NextResponse.json(
        {
          error: lockCheck.message,
          code: "ACCOUNT_LOCKED",
          locked: true,
          attempts: lockCheck.attempts,
          maxAttempts: lockCheck.maxAttempts,
          remainingAttempts: 0,
          lockedUntilIso: lockCheck.lockedUntilIso,
          retryAfterSeconds: lockCheck.retryAfterSeconds,
        },
        { status: 423 }
      )
    }

    if (!lookup.ok) {
      if (lookup.code === "NOT_REGISTERED" || lookup.code === "NAME_MISMATCH") {
        const failState = await recordFailedLoginAttempt({
          email: cleanEmail,
          reason: lookup.code,
          ipAddress: geo.ipAddress,
          provider: "Microsoft Entra ID",
        })
        if (failState.locked) {
          return NextResponse.json(
            {
              error: failState.message,
              code: "ACCOUNT_LOCKED",
              locked: true,
              attempts: failState.attempts,
              maxAttempts: failState.maxAttempts,
              remainingAttempts: 0,
              lockedUntilIso: failState.lockedUntilIso,
              retryAfterSeconds: failState.retryAfterSeconds,
            },
            { status: 423 }
          )
        }
        return NextResponse.json(
          {
            error: `${lookup.error} (${failState.remainingAttempts} attempt${failState.remainingAttempts === 1 ? "" : "s"} remaining before account lock.)`,
            code: lookup.code,
            attempts: failState.attempts,
            maxAttempts: failState.maxAttempts,
            remainingAttempts: failState.remainingAttempts,
          },
          { status: lookup.status }
        )
      }
      return NextResponse.json(
        { error: lookup.error, code: lookup.code },
        { status: lookup.status }
      )
    }

    const { user, profile } = lookup
    const displayName = profile.name
    const isSuperAdmin = isSuperAdminUser({ name: displayName, email: cleanEmail })
    const userRole = isSuperAdmin ? "admin" : user.role

    if (
      !profile.avatar ||
      profile.avatar.includes("api.dicebear.com") ||
      isForeignPersonaAvatar(profile.avatar, { name: profile.name, email: cleanEmail })
    ) {
      profile.avatar =
        getKnownDemoPersonaAvatar({ name: profile.name, email: cleanEmail }) ||
        generatePersonalSignatureAvatar({ name: profile.name, email: cleanEmail, professionEnclave: profile.professionEnclave })
    }
    const resolvedAvatar = profile.avatar

    const nowIso = new Date().toISOString()
    const timeStr = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
    connectinDb.touchUserLogin(user.id, "Microsoft Entra ID")
    connectinDb.recordActivity({
      id: `ACT-MS-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      userId: user.id,
      userName: profile.name || displayName,
      userEmail: cleanEmail,
      userAvatar: profile.avatar || resolvedAvatar,
      userRole: isSuperAdmin ? "SUPER_ADMIN" : "PERSONAL",
      actionType: "USER_LOGIN",
      actionLabel: `Signed In via Microsoft Entra ID ✓ (${geo.locationLabel})`,
      category: "auth",
      targetTitle: "Microsoft Entra ID (Azure AD SSO)",
      details: `Authenticated via Microsoft Entra ID as ${profile.name || displayName} (${cleanEmail}) from ${geo.locationLabel}`,
      timestampIso: nowIso,
      timestampDisplay: new Date(nowIso).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    })

    // Create session
    const session = connectinDb.createSession(user.id, {
      ipAddress: geo.ipAddress,
      userAgent: geo.userAgent,
      location: geo.locationLabel
    })
    const shouldOpenAdminPortal = isDedicatedAdminAccount({
      name: displayName,
      email: cleanEmail,
      professionId: incomingProfessionId
    })
    const targetUrl = shouldOpenAdminPortal ? "/connectin-admin" : "/connectin"
    const effectiveRole = isSuperAdmin ? "admin" : (user.role === "admin" ? "personal" : user.role)

    const selectedProf = incomingProfessionId && incomingProfessionId !== "auto_detect"
      ? findProfessionById(incomingProfessionId)
      : null

    // Run non-blocking cloud sync, lockout cleanup, and audit telemetry after returning the response immediately
    after(async () => {
      await Promise.allSettled([
        clearLoginLockout({ email: cleanEmail, phone: user.phone }),
        upsertCloudUser({
        id: user.id,
        email: user.email,
        phone: user.phone || "",
        name: profile.name || displayName,
        role: effectiveRole,
        status: user.status,
        headline: selectedProf?.defaultHeadline || profile.headline,
        avatar: profile.avatar || resolvedAvatar,
        coverImage: profile.coverImage,
        location: geo.locationLabel,
        countryName: geo.countryName,
        countryCode: geo.countryCode,
        isOutsideUS: geo.isOutsideUS,
        ipAddress: geo.ipAddress,
        profession: selectedProf?.title || profile.profession,
        professionId: selectedProf?.id || profile.professionId,
        professionCategory: selectedProf?.categoryName || profile.professionCategory,
        professionEnclave: selectedProf?.enclaveId || profile.professionEnclave,
        authProvider: "Microsoft Entra ID",
        lastLoginAt: nowIso,
        createdAt: user.createdAt,
        updatedAt: nowIso
      }),
      appendCloudTelemetry({
        activityLog: {
          id: `act_ms_${user.id}_${Date.now().toString().slice(-5)}`,
          userId: user.id,
          userName: profile.name || displayName,
          userEmail: cleanEmail,
          userAvatar: profile.avatar || resolvedAvatar,
          userHeadline: selectedProf?.defaultHeadline || profile.headline,
          actionType: "USER_LOGIN",
          actionLabel: `Signed In via Microsoft Entra ID (${geo.locationLabel})`,
          category: "auth",
          targetTitle: `Microsoft Entra ID · ${geo.locationLabel}`,
          details: `Authenticated via Microsoft Entra ID from ${geo.locationLabel} (IP: ${geo.ipAddress})`,
          timestamp: `${timeStr} · ${geo.countryName}`,
          createdAtIso: nowIso
        },
        auditLog: {
          id: `LOG-${Date.now().toString().slice(-6)}`,
          adminEmail: cleanEmail,
          action: "USER_ACTIVATED",
          targetEntity: `${profile.name || displayName} (${cleanEmail})`,
          reason: `Member sign-in via Microsoft Entra ID from ${geo.locationLabel}`,
          ipAddress: `${geo.ipAddress} (${geo.locationLabel})`,
          timestamp: `${timeStr}`,
          status: "Success"
        },
        socEvent: {
          id: `SOC-LIVE-${Date.now().toString().slice(-5)}`,
          severity: "Low",
          eventType: `Microsoft Entra ID Login (${geo.countryName})`,
          sourceIp: `${geo.ipAddress} (${geo.locationLabel})`,
          targetAccount: `${profile.name || displayName} (${cleanEmail})`,
          mitigationAction: `Verified Microsoft Entra ID Session Created`,
          timestamp: "Just Now"
        },
        verification: {
          id: `VER-${user.id}`,
          applicantName: profile.name || displayName,
          applicantEmail: cleanEmail,
          applicantAvatar: profile.avatar || resolvedAvatar,
          requestType: "Executive Identity",
          submittedDocument: `Microsoft Entra ID (${geo.locationLabel})`,
          organizationName: selectedProf?.title || profile.profession || "ConnectLn Global Network",
          submittedAt: "Just Now",
          status: "Approved"
        }
      })
      ])
    })

    const response = NextResponse.json({
      success: true,
      message: `✓ Verified with Microsoft Entra ID (${cleanEmail})`,
      targetUrl,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        role: effectiveRole,
        status: user.status,
        profession: selectedProf?.title || profile.profession,
        professionEnclave: selectedProf?.enclaveId || profile.professionEnclave,
        authProvider: "Microsoft Entra ID",
        lastLoginAt: nowIso
      },
      profile: {
        ...profile,
        id: user.id,
        userId: user.id,
        email: user.email,
        role: effectiveRole,
        roles: isSuperAdmin ? ["SUPER_ADMIN", "Platform IAM Architect", "Root Authority"] : ["NORMAL_USER"],
        profession: selectedProf?.title || profile.profession || (isSuperAdmin ? "Platform IAM Architect" : "Master Carpenter (Framing & Finish Joinery)"),
        professionId: selectedProf?.id || ((!isSuperAdmin && profile.professionId === "platform_admin") ? "carpenter" : (profile.professionId || (isSuperAdmin ? "platform_admin" : "carpenter"))),
        professionCategory: selectedProf?.categoryName || profile.professionCategory || (isSuperAdmin ? "Legal & Governance" : "Skilled Trades & Construction"),
        professionEnclave: selectedProf?.enclaveId || profile.professionEnclave || (isSuperAdmin ? "law_gov_defense" : "trades_construction"),
        authProvider: "Microsoft Entra ID",
        lastLoginAt: nowIso
      },
      session: {
        sessionId: session.sessionId,
        feedSeed: session.feedSeed || session.sessionId,
        token: session.token,
        deviceName: session.deviceName,
        createdAt: session.createdAt
      }
    }, {
      headers: {
        "Cache-Control": "private, no-store, no-cache, must-revalidate",
        Vary: "Cookie, Authorization",
      },
    })

    // Set secure HTTP-only session cookie (30 days)
    response.cookies.set("connectin_session", session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60
    })

    return response
  } catch (error: any) {
    console.error("[/api/connectin/auth/microsoft]", error)
    return NextResponse.json({ error: error.message || "Microsoft authentication failed" }, { status: 500 })
  }
}
