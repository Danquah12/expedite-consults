import { NextRequest, NextResponse } from "next/server"
import { firebaseKvGetItem, firebaseKvSetItem } from "@/lib/connectin-firebase-kv"
import {
  buildDefaultContactInfo,
  CONTACT_INFO_KV_MAP,
  CONTACT_INFO_USER_INDEX_MAP,
  ConnectLnContactInfoRecord,
  normalizeContactUserKey,
  sanitizeProfileSlug,
} from "@/lib/connectln-contact-info"
import { resolvePublicProfileBySlug } from "@/lib/connectln-public-profile-resolver"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const slugParam = searchParams.get("slug") || ""
    const emailParam = searchParams.get("email") || ""
    const userIdParam = searchParams.get("userId") || ""
    const nameParam = searchParams.get("name") || ""

    if (slugParam.trim()) {
      const resolved = await resolvePublicProfileBySlug(slugParam)
      if (!resolved) {
        return NextResponse.json({ error: "Profile not found" }, { status: 404 })
      }
      return NextResponse.json(
        { success: true, contactInfo: resolved },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      )
    }

    const userKey = normalizeContactUserKey({
      email: emailParam,
      userId: userIdParam,
      name: nameParam,
    })

    const indexed = await firebaseKvGetItem<{ slug: string }>(
      CONTACT_INFO_USER_INDEX_MAP,
      userKey
    )
    if (indexed?.slug) {
      const saved = await firebaseKvGetItem<ConnectLnContactInfoRecord>(
        CONTACT_INFO_KV_MAP,
        indexed.slug
      )
      if (saved?.name) {
        return NextResponse.json(
          { success: true, contactInfo: saved },
          { headers: { "Cache-Control": "no-store, max-age=0" } }
        )
      }
    }

    const fallback = buildDefaultContactInfo({
      id: userIdParam,
      userId: userIdParam,
      email: emailParam,
      name: nameParam || "ConnectLn Member",
    })
    return NextResponse.json(
      { success: true, contactInfo: fallback, isDefault: true },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load contact info" },
      { status: 500 }
    )
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const userKey = normalizeContactUserKey({
      email: body.userEmail || body.email,
      userId: body.userId || body.id,
      name: body.name,
    })

    const requestedSlug = sanitizeProfileSlug(body.slug || "")
    if (!requestedSlug || requestedSlug.length < 3) {
      return NextResponse.json(
        { error: "Profile URL handle must be at least 3 letters or numbers." },
        { status: 400 }
      )
    }

    // Check if another user already owns this custom slug
    const existingOwner = await firebaseKvGetItem<ConnectLnContactInfoRecord & { redirectToSlug?: string }>(
      CONTACT_INFO_KV_MAP,
      requestedSlug
    )
    if (
      existingOwner &&
      !existingOwner.redirectToSlug &&
      existingOwner.userKey &&
      existingOwner.userKey !== userKey
    ) {
      return NextResponse.json(
        { error: `conectln.com/in/${requestedSlug} is already taken. Try adding numbers or your specialty.` },
        { status: 409 }
      )
    }

    // Check previous slug for this user so old shared links redirect seamlessly
    const prevIndex = await firebaseKvGetItem<{ slug: string }>(
      CONTACT_INFO_USER_INDEX_MAP,
      userKey
    )
    const previousSlugs = new Set<string>(
      Array.isArray(existingOwner?.previousSlugs) ? existingOwner.previousSlugs : []
    )
    if (prevIndex?.slug && prevIndex.slug !== requestedSlug) {
      previousSlugs.add(prevIndex.slug)
    }

    const record: ConnectLnContactInfoRecord = {
      slug: requestedSlug,
      previousSlugs: Array.from(previousSlugs).slice(-5),
      userKey,
      userId: body.userId || body.id || undefined,
      name: String(body.name || "ConnectLn Member").trim().slice(0, 120),
      headline: String(body.headline || "Verified Professional on ConnectLn").trim().slice(0, 240),
      avatar: String(body.avatar || "").trim().slice(0, 250000),
      coverImage: String(body.coverImage || "").trim().slice(0, 250000),
      location: String(body.location || "").trim().slice(0, 160),
      profession: body.profession ? String(body.profession).trim().slice(0, 120) : undefined,
      professionEnclave: body.professionEnclave ? String(body.professionEnclave).trim().slice(0, 80) : undefined,
      about: body.about ? String(body.about).trim().slice(0, 2000) : undefined,
      skills: Array.isArray(body.skills)
        ? body.skills.map((s: any) => String(typeof s === "string" ? s : s?.name || "").trim()).filter(Boolean).slice(0, 15)
        : undefined,
      connectionsCount: typeof body.connectionsCount === "number" ? body.connectionsCount : undefined,
      websiteUrl: String(body.websiteUrl || "").trim().slice(0, 240),
      websiteLabel: (["Company", "Personal", "Portfolio", "Blog", "Other"].includes(body.websiteLabel)
        ? body.websiteLabel
        : "Company") as ConnectLnContactInfoRecord["websiteLabel"],
      phone: String(body.phone || "").trim().slice(0, 40),
      phoneType: (["Mobile", "Work", "Home"].includes(body.phoneType)
        ? body.phoneType
        : "Mobile") as ConnectLnContactInfoRecord["phoneType"],
      address: String(body.address || "").trim().slice(0, 200),
      email: String(body.email || "").trim().slice(0, 160),
      birthday: String(body.birthday || "").trim().slice(0, 60),
      showPhonePublic: body.showPhonePublic !== false,
      showEmailPublic: body.showEmailPublic !== false,
      showAddressPublic: Boolean(body.showAddressPublic),
      showBirthdayPublic: body.showBirthdayPublic !== false,
      updatedAt: new Date().toISOString(),
    }

    await firebaseKvSetItem(CONTACT_INFO_KV_MAP, requestedSlug, record)
    await firebaseKvSetItem(CONTACT_INFO_USER_INDEX_MAP, userKey, {
      slug: requestedSlug,
      updatedAt: record.updatedAt,
    })

    // Keep old slug pointing to new slug so previously shared links never 404
    if (prevIndex?.slug && prevIndex.slug !== requestedSlug) {
      await firebaseKvSetItem(CONTACT_INFO_KV_MAP, prevIndex.slug, {
        redirectToSlug: requestedSlug,
        userKey,
        updatedAt: record.updatedAt,
      })
    }

    return NextResponse.json({ success: true, contactInfo: record })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to save contact info" },
      { status: 500 }
    )
  }
}
