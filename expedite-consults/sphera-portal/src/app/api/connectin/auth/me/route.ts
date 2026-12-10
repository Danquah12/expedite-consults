import { NextRequest, NextResponse, after } from "next/server"
import { connectinDb } from "@/lib/connectin-db"
import { upsertCloudUser, removeStaleCloudUserKey } from "@/lib/connectin-cloud-sync"
import { registerWhatsAppMemberNumber } from "@/lib/connectin-whatsapp-directory"
import { auth } from "@/auth"
import { isSuperAdminUser } from "@/lib/connectin-profile"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  try {
    // 1. Fast-path: check custom cryptographically signed connectin_session cookie or Authorization Bearer header FIRST (< 5ms, zero network waits)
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
          const activeSessions = connectinDb.getUserSessions(user.id)
          const isSuperAdmin = isSuperAdminUser({ name: profile?.name, email: user.email })
          const effectiveRole = isSuperAdmin ? "admin" : (user.role === "admin" ? "personal" : user.role)

          return NextResponse.json(
            {
              authenticated: true,
              user: {
                id: user.id,
                email: user.email,
                phone: user.phone || "",
                phoneVerified: Boolean(user.phone),
                role: effectiveRole,
                status: user.status
              },
              profile: profile ? {
                ...profile,
                phone: user.phone || (profile as any).phone || "",
                phoneVerified: Boolean(user.phone),
                role: effectiveRole,
                roles: isSuperAdmin ? ["SUPER_ADMIN", "Platform IAM Architect", "Root Authority"] : ["NORMAL_USER"]
              } : profile,
              session: {
                sessionId: session.sessionId,
                feedSeed: session.feedSeed || session.sessionId,
                deviceName: session.deviceName,
                ipAddress: session.ipAddress,
                location: session.location,
                createdAt: session.createdAt
              },
              activeSessions
            },
            {
              headers: {
                "Cache-Control": "private, no-store, no-cache, must-revalidate",
                Vary: "Cookie, Authorization",
              },
            }
          )
        }
      }
    }

    // 2. Check NextAuth OAuth session (Google / Microsoft Entra ID) only if a NextAuth session cookie is present (capped at 1.5s)
    const hasNextAuthCookie = Boolean(
      req.cookies.get("authjs.session-token")?.value ||
        req.cookies.get("__Secure-authjs.session-token")?.value ||
        req.cookies.get("next-auth.session-token")?.value ||
        req.cookies.get("__Secure-next-auth.session-token")?.value
    )
    if (hasNextAuthCookie) {
      try {
        const nextAuthSession = await Promise.race([
          auth(),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
        ])
        if (nextAuthSession?.user?.email) {
        const email = nextAuthSession.user.email.toLowerCase().trim()
        const provider = (nextAuthSession.user as any).provider || "oauth"
        let user = connectinDb.findUserByEmail(email)
        let profile = user ? connectinDb.findProfileByUserId(user.id) : undefined

        if (!user || !profile) {
          const defaultName = nextAuthSession.user.name || email.split("@")[0]
          const created = connectinDb.createUser(
            {
              email,
              role: "personal",
              status: "Active",
              mfaEnabled: true,
              mfaChannel: "email"
            },
            {
              name: defaultName,
              headline: `${provider === "microsoft-entra-id" ? "Microsoft Entra ID Verified Identity" : "Google Workspace Verified Identity"} · ConnectLn Member`,
              avatar: nextAuthSession.user.image || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(defaultName)}&backgroundColor=0a66c2`,
              coverImage: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=1200&auto=format&fit=crop&q=80",
              location: "United States · Cryptographically Verified",
              about: `Verified member authenticated via ${provider === "microsoft-entra-id" ? "Microsoft Entra ID" : "Google"} OAuth 2.0 infrastructure.`,
              skills: [],
              clearanceLevel: provider === "microsoft-entra-id" ? "Enterprise Clearance (Level 3)" : "Standard Verified Identity (Level 2)",
              fido2MfaVerified: true,
              cryptoVerificationBadge: provider === "microsoft-entra-id" ? "0xENTRA_ID_OAUTH2_ACTIVE" : "0xGOOGLE_OAUTH2_ACTIVE",
              skillMatrixScore: 50.0,
              connectionsCount: 0,
              followersCount: 0,
              profileViews: 0,
              postImpressions: 0
            }
          )
          user = created.user
          profile = created.profile
        }

        const ipAddress = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "127.0.0.1"
        const session = connectinDb.createSession(user.id, {
          ipAddress: Array.isArray(ipAddress) ? ipAddress[0] : ipAddress.split(",")[0],
          userAgent: req.headers.get("user-agent") || "OAuth Client",
          location: "United States · Cryptographic Enclave"
        })

        const res = NextResponse.json(
          {
            authenticated: true,
            user: {
              id: user.id,
              email: user.email,
              phone: user.phone,
              role: user.role,
              status: user.status
            },
            profile,
            session: {
              sessionId: session.sessionId,
              feedSeed: session.feedSeed || session.sessionId,
              deviceName: session.deviceName,
              ipAddress: session.ipAddress,
              location: session.location,
              createdAt: session.createdAt
            },
            activeSessions: connectinDb.getUserSessions(user.id)
          },
          {
            headers: {
              "Cache-Control": "private, no-store, no-cache, must-revalidate",
              Vary: "Cookie, Authorization",
            },
          }
        )

        res.cookies.set("connectin_session", session.token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 30 * 24 * 60 * 60
        })

        return res
        }
      } catch (authErr) {
        console.warn("[/api/connectin/auth/me] NextAuth check notice:", authErr)
      }
    }

    return NextResponse.json({ authenticated: false }, { status: 401 })
  } catch (error: any) {
    console.error("[/api/connectin/auth/me]", error)
    return NextResponse.json({ error: "Session verification failed" }, { status: 500 })
  }
}

/**
 * PATCH /api/connectin/auth/me
 * Persists inline profile edits (name, headline, location, about, avatar, coverImage) from the Profile tab
 * into the active server session cookie + Cloud User directory so changes survive page reloads & never revert.
 * (Profession changes remain locked to the 2FA Profile Settings Portal at /connectin/profile-settings.)
 */
export async function PATCH(req: NextRequest) {
  try {
    let token = req.cookies.get("connectin_session")?.value
    if (!token) {
      const authHeader = req.headers.get("authorization")
      if (authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.slice(7).trim()
      }
    }
    if (!token) {
      return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 })
    }

    const session = connectinDb.findSessionByToken(token)
    if (!session) {
      return NextResponse.json({ ok: false, error: "Session expired" }, { status: 401 })
    }
    const user = connectinDb.findUserById(session.userId)
    const profile = user ? connectinDb.findProfileByUserId(user.id) : undefined
    if (!user || !profile) {
      return NextResponse.json({ ok: false, error: "Profile not found" }, { status: 404 })
    }

    const body = await req.json().catch(() => ({}))
    const prevName = profile.name || ""
    const nextName = typeof body?.name === "string" ? body.name.trim() : ""
    const nextHeadline = typeof body?.headline === "string" ? body.headline.trim() : ""
    const nextLocation = typeof body?.location === "string" ? body.location.trim() : ""
    const nextAbout = typeof body?.about === "string" ? body.about.trim() : ""
    const nextAvatar = typeof body?.avatar === "string" ? body.avatar.trim() : ""
    const nextCover = typeof body?.coverImage === "string" ? body.coverImage.trim() : ""

    if (nextName && nextName.length >= 2) profile.name = nextName
    if (nextHeadline) profile.headline = nextHeadline
    if (nextLocation) profile.location = nextLocation
    if (nextAbout) profile.about = nextAbout
    if (nextAvatar && !nextAvatar.startsWith("data:")) profile.avatar = nextAvatar
    if (nextCover && !nextCover.startsWith("data:")) profile.coverImage = nextCover

    const ipAddress =
      (req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "127.0.0.1")
        .split(",")[0]
        .trim()
    const refreshedSession = connectinDb.createSession(user.id, {
      ipAddress,
      userAgent: req.headers.get("user-agent") || "ConnectLn Web",
      location: profile.location || "United States",
    })

    const nowIso = new Date().toISOString()
    after(async () => {
      await Promise.allSettled([
        prevName && prevName.trim().toLowerCase() !== profile.name.trim().toLowerCase()
          ? removeStaleCloudUserKey(user.email, prevName, profile.name, user.id)
          : Promise.resolve(),
        upsertCloudUser({
          id: user.id,
          email: user.email,
          phone: user.phone || "",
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
          authProvider: "Profile Update",
          lastLoginAt: nowIso,
          createdAt: user.createdAt || nowIso,
          updatedAt: nowIso,
        }).catch(() => {}),
        user.phone
          ? registerWhatsAppMemberNumber({
              phone: user.phone,
              name: profile.name,
              email: user.email,
              avatar: profile.avatar,
              headline: profile.headline,
              verifiedBy2FA: true,
            }).catch(() => null)
          : Promise.resolve(null),
      ])
    })

    const isSuperAdmin = isSuperAdminUser({ name: profile.name, email: user.email })
    const effectiveRole = isSuperAdmin ? "admin" : user.role === "admin" ? "personal" : user.role

    const res = NextResponse.json({
      ok: true,
      profile: {
        ...profile,
        id: user.id,
        userId: user.id,
        email: user.email,
        phone: user.phone || "",
        phoneVerified: Boolean(user.phone),
        role: effectiveRole,
        roles: isSuperAdmin ? ["SUPER_ADMIN"] : ["NORMAL_USER"],
      },
    })
    res.cookies.set("connectin_session", refreshedSession.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    })
    return res
  } catch (error: any) {
    console.error("[PATCH /api/connectin/auth/me]", error)
    return NextResponse.json({ ok: false, error: "Failed to save profile update" }, { status: 500 })
  }
}
