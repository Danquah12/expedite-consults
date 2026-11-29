"use client"

import React from "react"
import { UserProfile } from "@/lib/connectln-data"
import { ConnectLnBazaarBusinessCenter } from "./bazaar-business/ConnectLnBazaarBusinessCenter"

interface SellerCenterViewProps {
  currentUser: UserProfile
  onNavigateTab: (tab: string) => void
}

export function SellerCenterView({
  onNavigateTab,
}: SellerCenterViewProps) {
  return (
    <div className="mx-auto max-w-7xl pb-24">
      <div className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <ConnectLnBazaarBusinessCenter
          initialSection="home"
          onNavigateConnectLnTab={onNavigateTab}
          onSwitchToServicesConsole={() => onNavigateTab("workbusiness")}
        />
      </div>
    </div>
  )
}
