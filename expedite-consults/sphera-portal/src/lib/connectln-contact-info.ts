export type ConnectLnWebsiteLabel = "Company" | "Personal" | "Portfolio" | "Blog" | "Other"
export type ConnectLnPhoneType = "Mobile" | "Work" | "Home"

export interface ConnectLnContactInfoRecord {
  slug: string
  previousSlugs?: string[]
  userKey: string
  userId?: string
  name: string
  headline: string
  avatar: string
  coverImage?: string
  location: string
  profession?: string
  professionEnclave?: string
  about?: string
  skills?: string[]
  connectionsCount?: number
  websiteUrl: string
  websiteLabel: ConnectLnWebsiteLabel
  phone: string
  phoneType: ConnectLnPhoneType
  address: string
  email: string
  birthday: string
  showPhonePublic?: boolean
  showEmailPublic?: boolean
  showAddressPublic?: boolean
  showBirthdayPublic?: boolean
  updatedAt: string
}

export const CONNECTLN_PUBLIC_ORIGIN = "https://conectln.com"
export const CONNECTLN_PUBLIC_HOST_DISPLAY = "conectln.com"
export const CONTACT_INFO_KV_MAP = "connectln_contact_info_by_slug_v1"
export const CONTACT_INFO_USER_INDEX_MAP = "connectln_contact_info_by_user_v1"

/**
 * Normalize a user identifier (email, id, or name) into a consistent storage key.
 */
export function normalizeContactUserKey(input?: {
  email?: string
  userId?: string
  id?: string
  name?: string
}): string {
  const email = String(input?.email || "").trim().toLowerCase()
  if (email && email.includes("@")) return `email:${email}`
  const uid = String(input?.userId || input?.id || "").trim().toLowerCase()
  if (uid) return `id:${uid}`
  const name = String(input?.name || "member")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return `name:${name || "member"}`
}

/**
 * Deterministic 9-character hex suffix matching LinkedIn-style `/in/first-last-87b56b389`.
 */
export function deterministicProfileHash(seed: string): string {
  const clean = String(seed || "connectln-member").toLowerCase().trim()
  let h1 = 0xdeadbeef ^ clean.length
  let h2 = 0x41c6ce57 ^ clean.length
  for (let i = 0; i < clean.length; i++) {
    const ch = clean.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  const hex1 = (h1 >>> 0).toString(16).padStart(8, "0")
  const hex2 = (h2 >>> 0).toString(16).padStart(8, "0")
  return `${hex1}${hex2}`.slice(0, 9)
}

/**
 * Clean user-supplied custom handle into a valid URL slug (`a-z`, `0-9`, `-`, 3..64 chars).
 */
export function sanitizeProfileSlug(raw: string): string {
  const stripped = String(raw || "")
    .trim()
    .replace(/^https?:\/\/(www\.)?(conectln|connectln)\.com\/in\//i, "")
    .replace(/^\/?in\//i, "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
  return stripped
}

/**
 * Base readable name slug (e.g. "Kwesi Asiedu" -> "kwesi-asiedu").
 */
export function buildBaseNameSlug(name?: string): string {
  const base = sanitizeProfileSlug(name || "connectln-member")
  return base.length >= 2 ? base : "connectln-member"
}

/**
 * Deterministic LinkedIn-style default slug (e.g. "kwesi-asiedu-87b56b389").
 */
export function buildDefaultProfileSlug(
  name?: string,
  seed?: string
): string {
  const base = buildBaseNameSlug(name)
  const hash = deterministicProfileHash(seed || name || base)
  return `${base}-${hash}`
}

export function buildFullProfileUrl(slug: string): string {
  const clean = sanitizeProfileSlug(slug) || "member"
  return `${CONNECTLN_PUBLIC_ORIGIN}/in/${clean}`
}

export function buildDisplayProfileUrl(slug: string): string {
  const clean = sanitizeProfileSlug(slug) || "member"
  return `${CONNECTLN_PUBLIC_HOST_DISPLAY}/in/${clean}`
}

export function normalizeWebsiteHref(raw?: string): string {
  const clean = String(raw || "").trim()
  if (!clean) return ""
  if (/^https?:\/\//i.test(clean)) return clean
  return `https://${clean}`
}

export function displayWebsiteText(raw?: string): string {
  return String(raw || "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "")
}

export function buildDefaultContactInfo(user: {
  id?: string
  userId?: string
  name?: string
  email?: string
  phone?: string
  headline?: string
  avatar?: string
  coverImage?: string
  location?: string
  profession?: string
  professionEnclave?: string
  about?: string
  skills?: Array<string | { name: string }>
  connectionsCount?: number
  websiteUrl?: string
  websiteLabel?: ConnectLnWebsiteLabel
  address?: string
  birthday?: string
}): ConnectLnContactInfoRecord {
  const name = (user.name || "ConnectLn Member").trim()
  const email = (user.email || "").trim()
  const isKwesi =
    email.toLowerCase().includes("asiedudanquah") ||
    email.toLowerCase().includes("kasiedu@expedite") ||
    name.toLowerCase() === "kwesi asiedu"

  const seed = email || user.userId || user.id || name
  const defaultSlug = buildDefaultProfileSlug(name, seed)

  const skillList = Array.isArray(user.skills)
    ? user.skills
        .map((s) => (typeof s === "string" ? s : s?.name || ""))
        .filter(Boolean)
        .slice(0, 12)
    : []

  return {
    slug: defaultSlug,
    userKey: normalizeContactUserKey(user),
    userId: user.userId || user.id,
    name,
    headline: user.headline || "Verified Professional on ConnectLn",
    avatar:
      user.avatar ||
      (isKwesi
        ? "/brand/kwesi-avatar.png"
        : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=0a66c2`),
    coverImage:
      user.coverImage ||
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&auto=format&fit=crop&q=80",
    location: user.location || (isKwesi ? "Laurel, Maryland, United States" : "United States"),
    profession: user.profession,
    professionEnclave: user.professionEnclave,
    about: user.about || "",
    skills: skillList,
    connectionsCount: typeof user.connectionsCount === "number" ? user.connectionsCount : 0,
    websiteUrl:
      user.websiteUrl ||
      (isKwesi ? "expediteconsults.com" : ""),
    websiteLabel: user.websiteLabel || "Company",
    phone: user.phone || "",
    phoneType: "Mobile",
    address: user.address || user.location || (isKwesi ? "Laurel, MD 20724" : ""),
    email: email || (isKwesi ? "kasiedu@expediteconsults.com" : ""),
    birthday: user.birthday || "",
    showPhonePublic: Boolean(user.phone),
    showEmailPublic: true,
    showAddressPublic: false,
    showBirthdayPublic: true,
    updatedAt: new Date().toISOString(),
  }
}

export function getContactInfoLocalStorageKey(userKey: string): string {
  return `connectln_contact_info_v1::${userKey}`
}
