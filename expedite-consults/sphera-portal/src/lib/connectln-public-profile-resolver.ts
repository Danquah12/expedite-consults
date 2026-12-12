import { connectinDb } from "./connectin-db"
import { pullCloudUsersIntoDb } from "./connectin-cloud-sync"
import { firebaseKvGetItem, firebaseKvListItems } from "./connectin-firebase-kv"
import {
  currentUser as defaultCurrentUser,
  suggestedConnections,
  initialConnectedMembers,
} from "./connectln-data"
import {
  buildBaseNameSlug,
  buildDefaultContactInfo,
  buildDefaultProfileSlug,
  CONTACT_INFO_KV_MAP,
  CONTACT_INFO_USER_INDEX_MAP,
  ConnectLnContactInfoRecord,
  sanitizeProfileSlug,
} from "./connectln-contact-info"

/**
 * Resolves any `/in/[slug]` public profile across:
 * 1. Saved cloud KV Contact Info records (exact custom slug, default slug, or alias redirect)
 * 2. Cloud-synced registered ConnectLn users (MongoDB / Firebase + connectinDb)
 * 3. Built-in ConnectLn executive & directory profiles
 */
export async function resolvePublicProfileBySlug(
  rawSlug: string
): Promise<ConnectLnContactInfoRecord | null> {
  const cleanSlug = sanitizeProfileSlug(rawSlug)
  if (!cleanSlug) return null

  // 1. Direct exact slug match in KV store (MongoDB Atlas + Firebase backup)
  try {
    const direct = await firebaseKvGetItem<ConnectLnContactInfoRecord & { redirectToSlug?: string }>(
      CONTACT_INFO_KV_MAP,
      cleanSlug
    )
    if (direct) {
      if (direct.redirectToSlug && direct.redirectToSlug !== cleanSlug) {
        const redirected = await firebaseKvGetItem<ConnectLnContactInfoRecord>(
          CONTACT_INFO_KV_MAP,
          sanitizeProfileSlug(direct.redirectToSlug)
        )
        if (redirected) return redirected
      }
      if (direct.name) return direct
    }
  } catch {}

  // 2. Scan saved KV records for base-name match (e.g., `/in/kwesi-asiedu` matches saved `kwesi-asiedu-87b56b389`)
  try {
    const allSaved = await firebaseKvListItems<ConnectLnContactInfoRecord>(CONTACT_INFO_KV_MAP)
    const savedMatch = allSaved.find(({ key, data }) => {
      if (!data?.name) return false
      if (key === cleanSlug || data.slug === cleanSlug) return true
      if (Array.isArray(data.previousSlugs) && data.previousSlugs.includes(cleanSlug)) return true
      if (buildBaseNameSlug(data.name) === cleanSlug) return true
      return false
    })
    if (savedMatch?.data) return savedMatch.data
  } catch {}

  // 3. Check cloud-synced registered ConnectLn users
  try {
    await Promise.race([
      pullCloudUsersIntoDb().catch(() => {}),
      new Promise<void>((r) => setTimeout(r, 1500)),
    ])
    const dbUsers = connectinDb.getAllUsersWithProfiles()
    const matchedDbUser = dbUsers.find((u) => {
      const defSlug = buildDefaultProfileSlug(u.name, u.email || u.id || u.name)
      const baseSlug = buildBaseNameSlug(u.name)
      return defSlug === cleanSlug || baseSlug === cleanSlug || sanitizeProfileSlug(u.id) === cleanSlug
    })
    if (matchedDbUser) {
      const dbAny = matchedDbUser as any
      const defaults = buildDefaultContactInfo({
        id: matchedDbUser.id,
        userId: matchedDbUser.id,
        name: matchedDbUser.name,
        email: matchedDbUser.email,
        phone: dbAny.phone,
        headline: matchedDbUser.headline,
        avatar: matchedDbUser.avatar,
        coverImage: dbAny.coverImage,
        location: dbAny.location,
        profession: dbAny.profession,
        professionEnclave: matchedDbUser.professionEnclave,
        about: dbAny.about,
        skills: matchedDbUser.skills,
      })
      // Check if this user has a saved custom contact info entry in user index
      try {
        const indexedSlug = await firebaseKvGetItem<{ slug: string }>(
          CONTACT_INFO_USER_INDEX_MAP,
          defaults.userKey
        )
        if (indexedSlug?.slug) {
          const savedRec = await firebaseKvGetItem<ConnectLnContactInfoRecord>(
            CONTACT_INFO_KV_MAP,
            indexedSlug.slug
          )
          if (savedRec?.name) return savedRec
        }
      } catch {}
      return defaults
    }
  } catch {}

  // 4. Built-in executive & directory members (ensures every ConnectLn member card has a live /in/ URL)
  const directoryPool = [
    {
      id: defaultCurrentUser.id,
      name: defaultCurrentUser.name,
      email: defaultCurrentUser.email || "kasiedu@expediteconsults.com",
      phone: defaultCurrentUser.phone || "",
      headline: defaultCurrentUser.headline,
      avatar: defaultCurrentUser.avatar,
      coverImage: defaultCurrentUser.coverImage,
      location: defaultCurrentUser.location,
      profession: defaultCurrentUser.profession,
      professionEnclave: defaultCurrentUser.professionEnclave,
      about: defaultCurrentUser.about,
      skills: defaultCurrentUser.skills,
      connectionsCount: defaultCurrentUser.connectionsCount,
    },
    ...initialConnectedMembers.map((m) => ({
      id: m.id,
      name: m.name,
      email: `${buildBaseNameSlug(m.name).replace(/-/g, ".")}@conectln.com`,
      headline: m.headline,
      avatar: m.avatar,
      location: m.location || "United States",
      skills: m.capabilities || [],
      connectionsCount: 250,
    })),
    ...suggestedConnections.map((m) => ({
      id: m.id,
      name: m.name,
      email: `${buildBaseNameSlug(m.name).replace(/-/g, ".")}@conectln.com`,
      headline: m.headline,
      avatar: m.avatar,
      location: (m as any).location || "United States",
      skills: m.capabilities || [],
      connectionsCount: 180,
    })),
  ]

  const matchedBuiltIn = directoryPool.find((m) => {
    const defSlug = buildDefaultProfileSlug(m.name, m.email || m.id || m.name)
    const baseSlug = buildBaseNameSlug(m.name)
    const altSeedSlug = buildDefaultProfileSlug(m.name, m.id || m.name)
    return (
      defSlug === cleanSlug ||
      baseSlug === cleanSlug ||
      altSeedSlug === cleanSlug ||
      sanitizeProfileSlug(m.id) === cleanSlug
    )
  })

  if (matchedBuiltIn) {
    return buildDefaultContactInfo(matchedBuiltIn)
  }

  return null
}
