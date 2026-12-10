import type {
  GroupCallInitialConfig,
  GroupCallInviteeOption,
} from "@/components/connectln/ConnectLnWhatsAppCallModal"

export type SavedGroupCategory = "People" | "Companies" | "Products" | "Communities"

export const SAVED_GROUP_CATEGORY_OPTIONS: Array<{
  id: SavedGroupCategory
  label: string
}> = [
  { id: "People", label: "Direct" },
  { id: "Companies", label: "Recruiters" },
  { id: "Products", label: "Vendors" },
  { id: "Communities", label: "Guilds" },
]

export function inferSavedGroupCategory(group: {
  category?: SavedGroupCategory
  name?: string
}): SavedGroupCategory {
  if (
    group.category === "People" ||
    group.category === "Companies" ||
    group.category === "Products" ||
    group.category === "Communities"
  ) {
    return group.category
  }
  const n = String(group.name || "").toLowerCase()
  if (/\b(recruit|hiring|talent|hr|interview|career)\b/.test(n)) return "Companies"
  if (/\b(vendor|supplier|procure|bazaar|store|market|product|buyer)\b/.test(n)) return "Products"
  if (/\b(guild|community|chapter|association|council|fellow|cohort|network)\b/.test(n)) return "Communities"
  return "People"
}

export function getSavedGroupCategoryLabel(cat?: SavedGroupCategory): string {
  return SAVED_GROUP_CATEGORY_OPTIONS.find((o) => o.id === cat)?.label || "Direct"
}

export interface SavedConnectLnGroup {
  id: string
  name: string
  avatar: string
  category?: SavedGroupCategory
  members: Array<GroupCallInviteeOption & { prettyPhone?: string }>
  defaultMode: "audio" | "video"
  config: GroupCallInitialConfig
  createdAtIso: string
  updatedAtIso: string
  lastUsedAtIso?: string
  createdBy?: string
}

export const SAVED_GROUPS_CHANGED_EVENT = "connectln:saved-groups-changed"
export const SAVED_GROUP_THREAD_PREFIX = "saved_group_thread__"

export function buildSavedGroupThreadId(groupId: string): string {
  return `${SAVED_GROUP_THREAD_PREFIX}${groupId}`
}

export function extractSavedGroupIdFromThreadId(threadId?: string): string | null {
  if (!threadId || !threadId.startsWith(SAVED_GROUP_THREAD_PREFIX)) return null
  return threadId.slice(SAVED_GROUP_THREAD_PREFIX.length) || null
}

export function normalizeGroupUserKey(raw?: string): string {
  return String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9+@._-]/g, "")
    .trim()
}

function getStorageKey(userKey: string): string {
  return `connectln_saved_groups_v1__${normalizeGroupUserKey(userKey) || "default"}`
}

export function loadLocalSavedGroups(userKey: string): SavedConnectLnGroup[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(getStorageKey(userKey))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveLocalSavedGroups(
  userKey: string,
  groups: SavedConnectLnGroup[],
  emitEvent = true
) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(getStorageKey(userKey), JSON.stringify(groups))
    if (emitEvent) {
      window.dispatchEvent(
        new CustomEvent(SAVED_GROUPS_CHANGED_EVENT, {
          detail: { userKey: normalizeGroupUserKey(userKey), groups },
        })
      )
    }
  } catch {}
}

export function mergeSavedGroupsLists(
  a: SavedConnectLnGroup[],
  b: SavedConnectLnGroup[]
): SavedConnectLnGroup[] {
  const map = new Map<string, SavedConnectLnGroup>()
  for (const g of [...a, ...b]) {
    if (!g || !g.id || !g.name) continue
    const prev = map.get(g.id)
    if (!prev || (g.updatedAtIso || "") >= (prev.updatedAtIso || "")) {
      map.set(g.id, g)
    }
  }
  return Array.from(map.values()).sort((x, y) => {
    const tx = y.lastUsedAtIso || y.updatedAtIso || y.createdAtIso || ""
    const ty = x.lastUsedAtIso || x.updatedAtIso || x.createdAtIso || ""
    return tx.localeCompare(ty)
  })
}

export async function fetchCloudSavedGroups(userKey: string): Promise<SavedConnectLnGroup[]> {
  const norm = normalizeGroupUserKey(userKey)
  const local = loadLocalSavedGroups(norm)
  if (!norm) return local
  try {
    const res = await fetch(
      `/api/connectin/comm-state?userKey=${encodeURIComponent(norm)}`,
      { cache: "no-store" }
    )
    if (!res.ok) return local
    const data = await res.json().catch(() => null)
    const cloud: SavedConnectLnGroup[] = Array.isArray(data?.savedGroups)
      ? data.savedGroups
      : []
    const merged = mergeSavedGroupsLists(local, cloud)
    saveLocalSavedGroups(norm, merged, false)
    return merged
  } catch {
    return local
  }
}

export async function upsertSavedGroupPermanently(
  userKey: string,
  group: SavedConnectLnGroup
): Promise<SavedConnectLnGroup[]> {
  const norm = normalizeGroupUserKey(userKey)
  const current = loadLocalSavedGroups(norm)
  // Match by id OR exact case-insensitive name so re-calling "Trellix Group" updates it cleanly instead of duplicating
  const normName = group.name.trim().toLowerCase()
  const existingByName = current.find(
    (g) => g.id !== group.id && g.name.trim().toLowerCase() === normName
  )
  const finalGroup: SavedConnectLnGroup = existingByName
    ? {
        ...group,
        id: existingByName.id,
        createdAtIso: existingByName.createdAtIso || group.createdAtIso,
      }
    : group

  const next = mergeSavedGroupsLists(
    current.filter((g) => g.id !== finalGroup.id),
    [finalGroup]
  )
  saveLocalSavedGroups(norm, next, true)

  if (norm) {
    fetch("/api/connectin/comm-state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "upsert_group",
        userKey: norm,
        group: finalGroup,
      }),
    }).catch(() => {})
  }
  return next
}

export async function deleteSavedGroupPermanently(
  userKey: string,
  groupId: string
): Promise<SavedConnectLnGroup[]> {
  const norm = normalizeGroupUserKey(userKey)
  const current = loadLocalSavedGroups(norm)
  const next = current.filter((g) => g.id !== groupId)
  saveLocalSavedGroups(norm, next, true)

  if (norm) {
    fetch("/api/connectin/comm-state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete_group",
        userKey: norm,
        groupId,
      }),
    }).catch(() => {})
  }
  return next
}
