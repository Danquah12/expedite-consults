"use client"

import React, { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import { Loader2, ArrowRight, UserPlus, CheckCircle2, AlertCircle, X } from "lucide-react"
import { saveStoredUser, saveStoredSessionRoute, getDefaultPortraitForUser, trackUserActivity } from "@/lib/connectin-storage"
import { issueFreshClientSession } from "@/lib/connectln-session-feed"
import { mintFreshConnectLnSession } from "@/lib/connectln-session"
import { isSuperAdminUser, isDedicatedAdminAccount, isExactKwesiUser, isForeignPersonaAvatar, generatePersonalSignatureAvatar, resolveDisplayName } from "@/lib/connectin-profile"

interface MicrosoftAuthModalProps {
  isOpen: boolean
  onClose: () => void
  initialEmail?: string
  initialName?: string
  professionId?: string
  onSuccess?: (user: any) => void
  onSwitchToRegister?: () => void
}

interface SessionMsAccount {
  email: string
  name: string
  workspace: string
  avatar: string
  isCurrent?: boolean
}

const MICROSOFT_SESSION_ACCOUNTS_KEY = "connectln_microsoft_session_accounts_v1"

function readMicrosoftSessionAccounts(): SessionMsAccount[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.sessionStorage.getItem(MICROSOFT_SESSION_ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item: any) => item && typeof item.email === "string" && item.email.includes("@"))
      .slice(0, 3)
      .map((item: any) => {
        const cleanEmail = String(item.email).toLowerCase().trim()
        const cleanName = String(item.name || "").trim() || resolveDisplayName("", cleanEmail)
        return {
          email: cleanEmail,
          name: cleanName,
          workspace: cleanEmail.includes("expedite-consults")
            ? "Expedite Consults Entra ID"
            : "Work or school account",
          avatar:
            typeof item.avatar === "string" && item.avatar.trim()
              ? item.avatar
              : generatePersonalSignatureAvatar({ name: cleanName, email: cleanEmail }),
          isCurrent: true,
        }
      })
  } catch {
    return []
  }
}

function saveMicrosoftSessionAccount(account: SessionMsAccount): SessionMsAccount[] {
  if (typeof window === "undefined") return []
  try {
    const existing = readMicrosoftSessionAccounts()
    const cleanEmail = account.email.toLowerCase().trim()
    const next = [
      { ...account, email: cleanEmail, isCurrent: true },
      ...existing.filter((item) => item.email !== cleanEmail),
    ].slice(0, 3)
    window.sessionStorage.setItem(MICROSOFT_SESSION_ACCOUNTS_KEY, JSON.stringify(next))
    return next
  } catch {
    return []
  }
}

function removeMicrosoftSessionAccount(emailToRemove: string): SessionMsAccount[] {
  if (typeof window === "undefined") return []
  try {
    const cleanTarget = emailToRemove.toLowerCase().trim()
    const next = readMicrosoftSessionAccounts().filter((item) => item.email !== cleanTarget)
    window.sessionStorage.setItem(MICROSOFT_SESSION_ACCOUNTS_KEY, JSON.stringify(next))
    return next
  } catch {
    return []
  }
}

export function MicrosoftAuthModal({
  isOpen,
  onClose,
  initialEmail = "",
  initialName = "",
  professionId = "auto_detect",
  onSuccess,
  onSwitchToRegister
}: MicrosoftAuthModalProps) {
  const [isUsingCustom, setIsUsingCustom] = useState(false)
  const [customName, setCustomName] = useState("")
  const [customEmail, setCustomEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isAccountLocked, setIsAccountLocked] = useState(false)
  const [successNotice, setSuccessNotice] = useState<string | null>(null)
  const [sessionAccounts, setSessionAccounts] = useState<SessionMsAccount[]>([])

  // Load ONLY accounts authenticated during this active browser session
  useEffect(() => {
    if (!isOpen) return
    setSessionAccounts(readMicrosoftSessionAccounts())
    setIsUsingCustom(false)
    setErrorMessage(null)
    setIsAccountLocked(false)
    setSuccessNotice(null)
    setSelectedEmail(null)
  }, [isOpen])

  const activeEmailClean = initialEmail.trim().toLowerCase()
  const activeNameClean = initialName.trim()
  const hasPrefilled = activeEmailClean.includes("@")
  const prefilledName = activeNameClean
    ? activeNameClean
    : isExactKwesiUser({ email: activeEmailClean })
    ? "Kwesi Asiedu"
    : resolveDisplayName("", activeEmailClean)

  const rawAccounts: SessionMsAccount[] = [
    ...(hasPrefilled
      ? [
          {
            email: activeEmailClean,
            name: prefilledName,
            workspace: activeEmailClean.includes("expedite-consults")
              ? "Expedite Consults Entra ID"
              : "Work or school account",
            avatar: generatePersonalSignatureAvatar({ name: prefilledName, email: activeEmailClean }),
            isCurrent: true,
          },
        ]
      : []),
    ...sessionAccounts,
  ]

  const seenEmails = new Set<string>()
  const accounts = rawAccounts.filter((acc) => {
    const emailKey = acc.email.toLowerCase().trim()
    if (!emailKey || seenEmails.has(emailKey)) return false
    seenEmails.add(emailKey)
    return true
  })

  const showCustomForm = isUsingCustom || accounts.length === 0

  const handleSelectAccount = async (accountEmail: string, accountName?: string) => {
    setIsLoading(true)
    setSelectedEmail(accountEmail)
    setErrorMessage(null)
    setIsAccountLocked(false)
    setSuccessNotice(`Authenticating with Microsoft Entra ID...`)

    try {
      const cleanName = (accountName || "").replace(/\s*\([^)]*\)/g, "").trim()
      const authCtrl = new AbortController()
      const authTimer = window.setTimeout(() => authCtrl.abort(), 12000)
      let res: Response
      try {
        res = await fetch("/api/connectin/auth/microsoft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: authCtrl.signal,
          body: JSON.stringify({
            email: accountEmail,
            name: cleanName,
            professionId: professionId !== "auto_detect" ? professionId : undefined
          })
        })
      } finally {
        window.clearTimeout(authTimer)
      }

      const data = await res.json()
      if (!res.ok) {
        if (res.status === 423 || data?.code === "ACCOUNT_LOCKED" || data?.locked) {
          setIsAccountLocked(true)
        }
        throw new Error(data.error || "Microsoft authentication failed")
      }

      const rawProfile = data.profile || data.user
      const finalName = rawProfile?.name || cleanName || resolveDisplayName("", accountEmail)
      const safeAvatar = (rawProfile?.avatar && !isForeignPersonaAvatar(rawProfile.avatar, { name: finalName, email: accountEmail }))
        ? rawProfile.avatar
        : getDefaultPortraitForUser({ name: finalName, email: accountEmail, professionEnclave: rawProfile?.professionEnclave } as any)

      const isAdmin = isSuperAdminUser({ name: finalName, email: accountEmail })
      const shouldOpenAdminPortal = isDedicatedAdminAccount({
        name: finalName,
        email: accountEmail,
        professionId: professionId !== "auto_detect" ? professionId : undefined
      })

      const nowIso = new Date().toISOString()
      const profileToSave = {
        ...rawProfile,
        id: data.user?.id || rawProfile?.userId || rawProfile?.id || `USR-MS-${Date.now().toString(36).toUpperCase()}`,
        userId: data.user?.id || rawProfile?.userId || rawProfile?.id,
        name: finalName,
        email: accountEmail,
        avatar: safeAvatar,
        role: isAdmin ? "admin" : "personal",
        roles: isAdmin ? ["SUPER_ADMIN"] : ["NORMAL_USER"],
        authProvider: "Microsoft Entra ID",
        lastLoginAt: nowIso
      }
      const targetTab = shouldOpenAdminPortal ? "adminiam" : "home"
      const targetUrl = shouldOpenAdminPortal ? "/connectin-admin" : "/connectin"

      saveStoredUser(profileToSave)
      saveStoredSessionRoute(targetTab, "personal")
      issueFreshClientSession({
        sessionId: data?.session?.sessionId,
        feedSeed: data?.session?.feedSeed,
        userId: profileToSave.id,
        email: accountEmail,
        createdAt: data?.session?.createdAt,
      })
      mintFreshConnectLnSession(accountEmail || profileToSave.id, data?.session?.sessionId)
      if (typeof window !== "undefined") {
        localStorage.removeItem("connectin_posts_v1")
      }
      setSessionAccounts(
        saveMicrosoftSessionAccount({
          email: accountEmail,
          name: finalName,
          workspace: accountEmail.includes("expedite-consults")
            ? "Expedite Consults Entra ID"
            : "Work or school account",
          avatar: safeAvatar,
          isCurrent: true,
        })
      )
      trackUserActivity({
        actionType: "USER_LOGIN",
        actionLabel: "Signed In via Microsoft Entra ID ✓",
        category: "auth",
        targetTitle: "Microsoft Entra ID",
        details: `Authenticated via Microsoft Entra ID as ${finalName} (${accountEmail})`,
        user: profileToSave as any
      })
      if (typeof window !== "undefined") {
        localStorage.removeItem("connectin_is_signed_out")
        localStorage.setItem("connectin_verified", "true")
        sessionStorage.setItem("connectin_authenticated", "true")
      }

      // Sync user profile in background without blocking sign-in redirect
      void fetch("/api/connectin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify(profileToSave)
      }).catch(() => {})

      setSuccessNotice(`✓ Verified as ${profileToSave.name}! Launching ConnectLn...`)

      if (onSuccess) {
        onSuccess(profileToSave)
      }

      window.location.replace(targetUrl)
    } catch (err: any) {
      setIsLoading(false)
      setSelectedEmail(null)
      setErrorMessage(err.message || "Could not complete Microsoft authentication.")
      setSuccessNotice(null)
    }
  }

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (customName.trim().length < 2) {
      setErrorMessage("Please enter your registered full name (at least 2 characters).")
      return
    }
    if (!customEmail.trim() || !customEmail.includes("@")) {
      setErrorMessage("Please enter a valid work or school email address.")
      return
    }
    handleSelectAccount(customEmail.trim().toLowerCase(), customName.trim())
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isLoading && onClose()}>
      <DialogContent className="w-[calc(100vw-20px)] sm:w-full max-w-[420px] p-0 overflow-hidden rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl max-h-[90dvh] flex flex-col mx-auto my-auto">
        <div className="p-4 sm:p-6 pb-3 sm:pb-4 border-b border-zinc-100 dark:border-zinc-800/80 text-center relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-full p-2 transition-colors disabled:opacity-50 touch-manipulation"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex justify-center mb-3">
            <svg className="h-7 w-7" viewBox="0 0 21 21">
              <rect x="1" y="1" width="9" height="9" fill="#f25022" />
              <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
              <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
              <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
            </svg>
          </div>

          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Sign in with Microsoft
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {showCustomForm ? (
              <>
                Sign in with your Microsoft Entra ID account to continue to{" "}
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">ConnectLn</span>
              </>
            ) : (
              <>
                Pick your session account to continue to{" "}
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">ConnectLn</span>
              </>
            )}
          </p>
        </div>

        <div className="px-4 sm:px-6 pt-2 sm:pt-3">
          {isAccountLocked && errorMessage && (
            <div
              data-testid="sso-account-locked-banner"
              role="alert"
              className="rounded-2xl bg-red-950/95 border border-red-500/60 p-3.5 text-xs text-red-100 space-y-1.5 mb-3 shadow-md"
            >
              <p className="font-extrabold text-red-200 flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                <span>Account Locked</span>
              </p>
              <p className="text-[11px] leading-relaxed text-red-100/90">
                {errorMessage}
              </p>
            </div>
          )}

          {errorMessage && !isAccountLocked && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-700 dark:text-rose-300 space-y-2 mb-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
              {onSwitchToRegister && (
                <button
                  type="button"
                  onClick={onSwitchToRegister}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer"
                >
                  <span>Create a ConnectLn Account →</span>
                </button>
              )}
            </div>
          )}

          {successNotice && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2 mb-3">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 animate-pulse" />
              <span className="font-medium">{successNotice}</span>
            </div>
          )}
        </div>

        <div className="p-3.5 sm:p-6 pt-1 sm:pt-2 space-y-2 max-h-[55dvh] overflow-y-auto">
          {!showCustomForm ? (
            <>
              {accounts.map((acc) => {
                const isSelected = selectedEmail === acc.email
                return (
                  <div
                    key={acc.email}
                    className={`w-full rounded-2xl border transition-all flex items-center justify-between gap-2 pr-2 ${
                      isSelected
                        ? "border-[#00a4ef] bg-sky-50/50 dark:bg-sky-950/30 ring-2 ring-[#00a4ef]/30"
                        : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-850"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectAccount(acc.email, acc.name)}
                      disabled={isLoading}
                      className="flex-1 text-left p-3 sm:p-3.5 flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60 min-h-[56px] active:scale-[0.99] touch-manipulation min-w-0"
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <img
                          src={acc.avatar}
                          alt={acc.name}
                          className="h-9 w-9 sm:h-10 sm:w-10 rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="font-semibold text-xs text-zinc-900 dark:text-zinc-100 truncate">
                              {acc.name}
                            </p>
                            <span className="text-[9px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 px-1.5 py-0.2 rounded-full">
                              This session
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500 truncate">
                            {acc.email}
                          </p>
                          <p className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5">
                            {acc.workspace}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-zinc-400">
                        {isSelected ? (
                          <Loader2 className="h-4 w-4 animate-spin text-[#00a4ef]" />
                        ) : (
                          <ArrowRight className="h-4 w-4" />
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSessionAccounts(removeMicrosoftSessionAccount(acc.email))
                      }}
                      disabled={isLoading}
                      title="Forget from this session"
                      className="h-7 w-7 rounded-full text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )
              })}

              <button
                type="button"
                onClick={() => {
                  setIsUsingCustom(true)
                  setErrorMessage(null)
                  setIsAccountLocked(false)
                }}
                disabled={isLoading}
                className="w-full text-left p-3 sm:p-3.5 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 hover:border-[#00a4ef] hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-all flex items-center gap-3 cursor-pointer text-xs font-semibold text-zinc-700 dark:text-zinc-300 min-h-[50px] active:scale-[0.98] touch-manipulation"
              >
                <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-500 shrink-0">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div>
                  <p>Use another Microsoft account</p>
                  <p className="text-[10px] font-normal text-zinc-400">Sign in with any registered Microsoft 365 or Entra ID</p>
                </div>
              </button>
            </>
          ) : (
            <form onSubmit={handleCustomSubmit} className="space-y-3 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Registered Full Name *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="Enter your registered full name"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent p-3 text-base sm:text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#00a4ef]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Enter your Microsoft or Corporate Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@company.com"
                  value={customEmail}
                  onChange={(e) => {
                    setCustomEmail(e.target.value)
                    if (isAccountLocked) setIsAccountLocked(false)
                  }}
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent p-3 text-base sm:text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#00a4ef]"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                {accounts.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsUsingCustom(false)
                      setErrorMessage(null)
                      setIsAccountLocked(false)
                    }}
                    className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 font-medium px-2 sm:px-3 py-2 cursor-pointer touch-manipulation"
                  >
                    ← Back
                  </button>
                ) : (
                  <span className="text-[11px] text-zinc-400">
                    Registered members only
                  </span>
                )}

                <button
                  type="submit"
                  disabled={isLoading || isAccountLocked || customName.trim().length < 2 || !customEmail.trim()}
                  className="rounded-full bg-[#00a4ef] hover:bg-[#0086c4] text-white px-5 py-2.5 text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all min-h-[44px] active:scale-[0.98] touch-manipulation"
                >
                  {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  <span>{isAccountLocked ? "Account Locked" : isLoading ? "Signing in..." : "Continue"}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="p-3 sm:p-4 bg-zinc-50 dark:bg-zinc-950 border-t border-zinc-100 dark:border-zinc-800/80 text-[10px] text-zinc-400 dark:text-zinc-500 text-center leading-relaxed shrink-0">
          <p>
            Connected via Microsoft Entra ID SSO. Governed by zero-trust enclave policies.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
