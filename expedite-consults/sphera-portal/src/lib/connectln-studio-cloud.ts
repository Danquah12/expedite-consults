import type { StudioCloudModuleName } from "@/app/api/connectin/studio-state/route"

export interface StudioCloudUserLike {
  email?: string
  id?: string
  name?: string
}

export function getStudioUserKey(user?: StudioCloudUserLike | null): string {
  const email = (user?.email || "").trim().toLowerCase()
  const id = (user?.id || "").trim().toLowerCase()
  const name = (user?.name || "").trim().toLowerCase()
  return email || id || name || "guest"
}

const MODULE_LOCAL_PREFIX: Record<StudioCloudModuleName, string> = {
  docs: "connectln_studio_docs_v1:",
  workbooks: "connectln_studio_sheets_v1:",
  decks: "connectln_studio_slides_v1:",
  sign: "connectln_power_sign_v1:",
  invoices: "connectln_power_invoice_v1:",
  ledger: "connectln_power_ledger_v1:",
  boards: "connectln_power_boards_v1:",
  forms: "connectln_power_forms_v1:",
}

const debounceTimers = new Map<string, ReturnType<typeof setTimeout>>()
const recentHandoffLocks = new Map<string, number>()

export function pushStudioModuleCloud(
  user: StudioCloudUserLike | null | undefined,
  module: StudioCloudModuleName,
  data: unknown,
  immediate = false
): void {
  if (typeof window === "undefined") return
  const userKey = getStudioUserKey(user)
  const timerKey = `${userKey}::${module}`
  const existing = debounceTimers.get(timerKey)
  if (existing) clearTimeout(existing)

  if (immediate) {
    debounceTimers.delete(timerKey)
    recentHandoffLocks.set(timerKey, Date.now() + 60000)
    recentHandoffLocks.set(`*::${module}`, Date.now() + 60000)
    fetch("/api/connectin/studio-state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userKey, module, data }),
    }).catch(() => {})
    return
  }

  const handle = setTimeout(() => {
    debounceTimers.delete(timerKey)
    fetch("/api/connectin/studio-state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userKey, module, data }),
    }).catch(() => {})
  }, 900)

  debounceTimers.set(timerKey, handle)
}

export async function hydrateStudioModulesFromCloud(
  user?: StudioCloudUserLike | null
): Promise<boolean> {
  if (typeof window === "undefined") return false
  const userKey = getStudioUserKey(user)
  try {
    const res = await fetch(`/api/connectin/studio-state?userKey=${encodeURIComponent(userKey)}`, {
      cache: "no-store",
    })
    if (!res.ok) return false
    const json = await res.json().catch(() => null)
    const modules = json?.modules
    if (!modules || typeof modules !== "object") return false

    let updated = false
    for (const [mod, prefix] of Object.entries(MODULE_LOCAL_PREFIX) as Array<
      [StudioCloudModuleName, string]
    >) {
      const timerKey = `${userKey}::${mod}`
      // Never overwrite a module that has an in-flight local save or a recent PDF Studio handoff lock
      if (debounceTimers.has(timerKey)) continue
      const lockUntil = Math.max(
        recentHandoffLocks.get(timerKey) || 0,
        recentHandoffLocks.get(`*::${mod}`) || 0
      )
      if (Date.now() < lockUntil) continue

      const cloudVal = modules[mod]
      if (!Array.isArray(cloudVal) || cloudVal.length === 0) continue
      const lsKey = `${prefix}${userKey}`
      const currentRaw = sessionStorage.getItem(lsKey) || localStorage.getItem(lsKey)

      let mergedArr = cloudVal
      if (currentRaw) {
        try {
          const localArr = JSON.parse(currentRaw)
          if (Array.isArray(localArr) && localArr.length > 0) {
            const byId = new Map<string, any>()
            for (const item of cloudVal) {
              if (item && typeof item.id === "string") byId.set(item.id, item)
            }
            const localFirst: any[] = []
            const seenIds = new Set<string>()
            for (const localItem of localArr) {
              if (!localItem || typeof localItem.id !== "string") continue
              seenIds.add(localItem.id)
              const cloudItem = byId.get(localItem.id)
              if (!cloudItem) {
                localFirst.push(localItem)
              } else {
                const localTs = Date.parse(localItem.updatedAt || "") || 0
                const cloudTs = Date.parse(cloudItem.updatedAt || "") || 0
                localFirst.push(localTs >= cloudTs ? localItem : cloudItem)
              }
            }
            for (const cloudItem of cloudVal) {
              if (cloudItem && typeof cloudItem.id === "string" && !seenIds.has(cloudItem.id)) {
                localFirst.push(cloudItem)
              }
            }
            mergedArr = localFirst
          }
        } catch {
          mergedArr = cloudVal
        }
      }

      // Always keep any active PDF Studio handoff document/workbook/deck at index 0
      try {
        const g = globalThis as unknown as {
          __connectlnStudioHandoffStore?: {
            doc?: any
            workbook?: any
            deck?: any
            activeDocId?: string
            activeWorkbookId?: string
            activeDeckId?: string
          }
        }
        const mem = g.__connectlnStudioHandoffStore
        const handoffKey =
          mod === "docs"
            ? "connectln_studio_handoff_doc_v1"
            : mod === "workbooks"
            ? "connectln_studio_handoff_workbook_v1"
            : mod === "decks"
            ? "connectln_studio_handoff_deck_v1"
            : ""
        let handoffItem =
          mod === "docs"
            ? mem?.doc
            : mod === "workbooks"
            ? mem?.workbook
            : mod === "decks"
            ? mem?.deck
            : null
        if (!handoffItem && handoffKey) {
          const hRaw = sessionStorage.getItem(handoffKey) || localStorage.getItem(handoffKey)
          if (hRaw) handoffItem = JSON.parse(hRaw)
        }
        if (handoffItem && typeof handoffItem.id === "string") {
          mergedArr = [handoffItem, ...mergedArr.filter((x: any) => x?.id !== handoffItem.id)]
        }
      } catch {
        // ignore
      }

      const serialized = JSON.stringify(mergedArr)
      if (currentRaw !== serialized) {
        try {
          sessionStorage.setItem(lsKey, serialized)
        } catch {}
        try {
          localStorage.setItem(lsKey, serialized)
        } catch {}
        updated = true
      }
    }
    return updated
  } catch {
    return false
  }
}
