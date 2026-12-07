"use client"

import { useEffect, useState } from "react"
import {
  VIBELOOP_SPONSORED_ITEMS,
  getCachedUnifiedSponsoredCatalog,
  loadUnifiedSponsoredCatalog,
  type VibeLoopSponsoredItem,
} from "@/lib/vibeloop-sponsored-ads"

export function useUnifiedSponsoredCatalog(): VibeLoopSponsoredItem[] {
  const [items, setItems] = useState<VibeLoopSponsoredItem[]>(
    () => getCachedUnifiedSponsoredCatalog() || VIBELOOP_SPONSORED_ITEMS
  )

  useEffect(() => {
    const existing = getCachedUnifiedSponsoredCatalog()
    if (existing) {
      setItems(existing)
      return
    }
    let cancelled = false
    loadUnifiedSponsoredCatalog().then((loaded) => {
      if (!cancelled && loaded.length > 0) {
        setItems(loaded)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  return items
}
