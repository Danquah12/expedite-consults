"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  ShieldCheck,
  ArrowLeft,
  Lock,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Briefcase,
  User,
  Mail,
  Smartphone,
  Search,
  RefreshCw,
  ArrowRight,
  Sparkles,
} from "lucide-react"
import { ConnectInLogo } from "@/components/brand/ConnectInLogo"
import { ALL_PROFESSIONS, findProfessionById } from "@/lib/connectin-professions"
import {
  HANDYMAN_250_FOLDERS,
  HANDYMAN_250_PROFESSIONS,
} from "@/lib/connectin-handyman-250-professions"
import { loadStoredUser, saveStoredUser } from "@/lib/connectin-storage"

interface PortalProfileData {
  id: string
  userId?: string
  name: string
  email: string
  phone?: string
  phoneVerified?: boolean
  avatar?: string
  headline: string
  location: string
  about: string
  profession: string
  professionId: string
  professionCategory?: string
  professionEnclave?: string
  role?: string
  skills?: string[]
}

const QUICK_PROFESSIONS = [
  { id: "carpenter", label: "🔨 Carpenter" },
  { id: "mechanic", label: "🚗 Auto Mechanic" },
  { id: "electrician", label: "⚡ Electrician" },
  { id: "plumber", label: "🔧 Plumber" },
  { id: "hvac_refrigeration_tech", label: "❄️ HVAC Tech" },
  { id: "welder", label: "🔥 Welder" },
  { id: "painter", label: "🎨 Painter" },
  { id: "registered_nurse", label: "🩺 Nurse (RN)" },
  { id: "physician", label: "⚕️ Physician / Doctor" },
  { id: "cybersecurity_architect", label: "🛡️ Cybersecurity" },
  { id: "software_engineer", label: "💻 Software Engineer" },
  { id: "veteran_mos_civilian_operations_leader", label: "🎖️ Veterans" },
]

export default function ConnectLnProfileSettingsPortalPage() {
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState<boolean>(false)
  const [currentProfile, setCurrentProfile] = useState<PortalProfileData | null>(null)
  const [maskedEmail, setMaskedEmail] = useState("")
  const [maskedPhone, setMaskedPhone] = useState("")
  const [canDeliverEmail, setCanDeliverEmail] = useState(false)
  const [canDeliverSms, setCanDeliverSms] = useState(false)

  // Portal Navigation Section (LinkedIn-style separate Preferences Portal)
  const [activeSection, setActiveSection] = useState<"profession" | "identity" | "security">(
    "profession"
  )

  // Editable Draft Fields
  const [draftProfessionId, setDraftProfessionId] = useState("")
  const [profSearch, setProfSearch] = useState("")
  const [draftName, setDraftName] = useState("")
  const [draftHeadline, setDraftHeadline] = useState("")
  const [draftLocation, setDraftLocation] = useState("")
  const [draftAbout, setDraftAbout] = useState("")

  // 2FA Commit State Machine
  const [step, setStep] = useState<"edit" | "verify_2fa" | "committed">("edit")
  const [otpChannel, setOtpChannel] = useState<"all" | "email" | "sms">("all")
  const [otpCode, setOtpCode] = useState("")
  const [otpChallengeToken, setOtpChallengeToken] = useState("")
  const [deliverySummary, setDeliverySummary] = useState("")
  const [isRequestingOtp, setIsRequestingOtp] = useState(false)
  const [isVerifyingCommit, setIsVerifyingCommit] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [commitMessage, setCommitMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch("/api/connectin/auth/profile-change-2fa", {
          cache: "no-store",
        })
        if (cancelled) return
        if (res.status === 401) {
          setAuthenticated(false)
          setLoading(false)
          return
        }
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.ok || !data?.profile) {
          setAuthenticated(false)
          setErrorMessage(data?.error || "Unable to load your ConnectLn account.")
          setLoading(false)
          return
        }
        const p: PortalProfileData = data.profile
        setAuthenticated(true)
        setCurrentProfile(p)
        setMaskedEmail(data.maskedEmail || "")
        setMaskedPhone(data.maskedPhone || "")
        setCanDeliverEmail(Boolean(data.canDeliverEmail))
        setCanDeliverSms(Boolean(data.canDeliverSms))
        if (data.canDeliverEmail && data.canDeliverSms) {
          setOtpChannel("all")
        } else if (data.canDeliverEmail) {
          setOtpChannel("email")
        } else if (data.canDeliverSms) {
          setOtpChannel("sms")
        }

        setDraftProfessionId(p.professionId || "carpenter")
        setDraftName(p.name || "")
        setDraftHeadline(p.headline || "")
        setDraftLocation(p.location || "")
        setDraftAbout(p.about || "")
      } catch {
        if (!cancelled) {
          setErrorMessage("Network error connecting to ConnectLn Profile Settings Portal.")
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const selectedDraftProf = useMemo(
    () => (draftProfessionId ? findProfessionById(draftProfessionId) : undefined),
    [draftProfessionId]
  )

  const filteredProfessions = useMemo(() => {
    const q = profSearch.trim().toLowerCase()
    if (!q) return []
    return ALL_PROFESSIONS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
    ).slice(0, 24)
  }, [profSearch])

  const hasChanges = useMemo(() => {
    if (!currentProfile) return false
    return (
      (draftProfessionId || "") !== (currentProfile.professionId || "") ||
      draftName.trim() !== (currentProfile.name || "").trim() ||
      draftHeadline.trim() !== (currentProfile.headline || "").trim() ||
      draftLocation.trim() !== (currentProfile.location || "").trim() ||
      draftAbout.trim() !== (currentProfile.about || "").trim()
    )
  }, [currentProfile, draftProfessionId, draftName, draftHeadline, draftLocation, draftAbout])

  const handleRequest2FA = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!currentProfile) return
    setErrorMessage(null)
    setIsRequestingOtp(true)
    try {
      const res = await fetch("/api/connectin/auth/profile-change-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "request_otp",
          channel: otpChannel,
          pendingChanges: {
            professionId: draftProfessionId,
            profession: selectedDraftProf?.title || currentProfile.profession,
            name: draftName.trim(),
          },
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Could not send 2FA verification code.")
      }
      setOtpChallengeToken(data.otpChallengeToken || "")
      setDeliverySummary(
        data.deliverySummary || "6-digit 2FA verification code sent to your verified channel."
      )
      setOtpCode("")
      setStep("verify_2fa")
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to send 2FA code.")
    } finally {
      setIsRequestingOtp(false)
    }
  }

  const handleVerifyAndCommit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentProfile) return
    const cleanOtp = otpCode.replace(/\D/g, "").trim()
    if (cleanOtp.length !== 6) {
      setErrorMessage("Please enter all 6 digits of your 2FA security code.")
      return
    }
    setErrorMessage(null)
    setIsVerifyingCommit(true)
    try {
      const res = await fetch("/api/connectin/auth/profile-change-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_and_commit",
          otpCode: cleanOtp,
          otpChallengeToken,
          changes: {
            professionId: draftProfessionId,
            profession: selectedDraftProf?.title || currentProfile.profession,
            professionEnclave:
              selectedDraftProf?.enclaveId || currentProfile.professionEnclave,
            name: draftName.trim(),
            headline: draftHeadline.trim(),
            location: draftLocation.trim(),
            about: draftAbout.trim(),
          },
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.ok || !data?.profile) {
        throw new Error(data?.error || "2FA verification failed. Please check your code.")
      }
      const committed: PortalProfileData = data.profile
      setCurrentProfile(committed)
      setDraftProfessionId(committed.professionId || draftProfessionId)
      setDraftName(committed.name || draftName)
      setDraftHeadline(committed.headline || draftHeadline)
      setDraftLocation(committed.location || draftLocation)
      setDraftAbout(committed.about || draftAbout)
      setCommitMessage(
        data.message ||
          `2FA verified — your profession (${committed.profession}) and profile have been committed.`
      )

      // Persist immediately into client vault & clear stale feed/job/enclave caches so Home, Jobs, Learn & Sidebar immediately switch to the new profession & name
      try {
        const existingLocal = loadStoredUser()
        const didProfessionChange = Boolean(
          committed.professionId && committed.professionId !== existingLocal?.professionId
        )
        saveStoredUser({
          ...(existingLocal || {}),
          id: committed.id || existingLocal?.id || "user_self",
          name: committed.name,
          email: committed.email,
          phone: committed.phone || existingLocal?.phone,
          phoneVerified: Boolean(committed.phone || existingLocal?.phoneVerified),
          headline: committed.headline,
          location: committed.location,
          about: committed.about,
          profession: committed.profession,
          professionId: committed.professionId,
          professionCategory: committed.professionCategory,
          professionEnclave: committed.professionEnclave,
          ...(didProfessionChange ? { experience: [], certifications: [] } : {}),
          skills: (committed.skills || []).map((s: any) =>
            typeof s === "string" ? { name: s, endorsements: 1 } : s
          ),
        } as any)
        window.localStorage.removeItem("connectin_posts_v1")
        if (didProfessionChange) {
          window.localStorage.removeItem("connectln_harvested_media_v1")
          window.localStorage.removeItem("connectin_connections_v1")
          window.localStorage.removeItem("connectin_active_tab_v1")
        }
      } catch {}

      setStep("committed")
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to verify 2FA code.")
    } finally {
      setIsVerifyingCommit(false)
    }
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F4F2EE] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Dedicated Standalone Portal Header (Separate from Main ConnectLn Feed, LinkedIn Preferences Style) */}
      <header className="sticky top-0 z-40 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-3 sm:px-6 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/connectin" className="shrink-0">
              <ConnectInLogo size="sm" showSubtitle={false} />
            </Link>
            <span className="hidden sm:inline-block h-5 w-px bg-zinc-200 dark:bg-zinc-700" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
                Account &amp; Profile Settings Portal
              </p>
              <p className="hidden sm:block text-[10.5px] text-zinc-500 dark:text-zinc-400">
                2-Factor Authenticated Profession &amp; Identity Management
              </p>
            </div>
          </div>

          <Link
            href="/connectin"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 px-3 sm:px-4 py-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-100 transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to ConnectLn</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-3 sm:px-6 py-5 sm:py-8">
        {loading ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 text-center space-y-3">
            <RefreshCw className="h-6 w-6 animate-spin text-[#0A66C2] mx-auto" />
            <p className="text-sm font-bold text-zinc-700 dark:text-zinc-200">
              Loading your secure ConnectLn Profile Settings Portal...
            </p>
          </div>
        ) : !authenticated || !currentProfile ? (
          <div className="mx-auto max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 text-center space-y-4 shadow-xs">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 dark:bg-sky-950/50 text-[#0A66C2]">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
              Sign in required for Profile Settings
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {errorMessage ||
                "To change your registered profession or profile details using 2-Factor Authentication, please sign in to your ConnectLn account first."}
            </p>
            <Link
              href="/connectin-login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0A66C2] hover:bg-[#004182] px-5 py-2.5 text-sm font-bold text-white transition-colors"
            >
              <span>Sign in to ConnectLn</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Left Portal Sidebar (Horizontal Pills on Phones, Vertical Rail on Desktop — LinkedIn Preferences Layout) */}
            <aside className="md:col-span-4 lg:col-span-3 space-y-3">
              {/* Committed Identity Card */}
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-2.5 shadow-2xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-700 shrink-0 bg-sky-100 flex items-center justify-center font-bold text-[#0A66C2]">
                    {currentProfile.avatar ? (
                      <img
                        src={currentProfile.avatar}
                        alt={currentProfile.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (currentProfile.name || "CL").slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
                      {currentProfile.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {maskedEmail || currentProfile.email}
                    </p>
                  </div>
                </div>
                <div className="rounded-xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-800/60 px-3 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0A66C2] dark:text-sky-400">
                    Current Default Profession
                  </p>
                  <p className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5 leading-snug">
                    {currentProfile.profession || "Not set"}
                  </p>
                </div>
              </div>

              {/* Section Navigation */}
              <nav className="flex md:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
                {[
                  {
                    id: "profession" as const,
                    label: "Profession & Career",
                    icon: Briefcase,
                  },
                  {
                    id: "identity" as const,
                    label: "Profile & Bio",
                    icon: User,
                  },
                  {
                    id: "security" as const,
                    label: "2FA Protection",
                    icon: ShieldCheck,
                  },
                ].map((item) => {
                  const Icon = item.icon
                  const active = activeSection === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSection(item.id)}
                      className={`shrink-0 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors cursor-pointer border ${
                        active
                          ? "bg-[#0A66C2] text-white border-[#0A66C2] shadow-2xs"
                          : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="whitespace-nowrap">{item.label}</span>
                    </button>
                  )
                })}
              </nav>
            </aside>

            {/* Right Main Portal Workspace */}
            <section className="md:col-span-8 lg:col-span-9 space-y-4 min-w-0">
              {errorMessage && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* STEP 3: COMMITTED SUCCESS VIEW */}
              {step === "committed" && (
                <div
                  data-testid="profile-2fa-committed-card"
                  className="rounded-2xl border-2 border-emerald-500/40 bg-white dark:bg-zinc-900 p-6 sm:p-8 text-center space-y-4 shadow-sm"
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      2FA Verified &amp; Committed to Account
                    </span>
                    <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
                      Profile &amp; Profession Updated Successfully
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-lg mx-auto">
                      {commitMessage}
                    </p>
                  </div>

                  <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 p-4 max-w-md mx-auto text-left space-y-1.5 text-xs">
                    <p>
                      <span className="text-zinc-500">New Default Profession:</span>{" "}
                      <strong className="text-[#0A66C2] dark:text-sky-400">
                        {currentProfile.profession}
                      </strong>
                    </p>
                    <p>
                      <span className="text-zinc-500">Name:</span>{" "}
                      <strong className="text-zinc-900 dark:text-zinc-100">
                        {currentProfile.name}
                      </strong>
                    </p>
                    <p>
                      <span className="text-zinc-500">Headline:</span>{" "}
                      <span className="text-zinc-700 dark:text-zinc-300">
                        {currentProfile.headline}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                    <a
                      href="/connectin"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#0A66C2] hover:bg-[#004182] px-6 py-2.5 text-sm font-bold text-white transition-colors"
                    >
                      <span>Return to ConnectLn (Home · Jobs · Learn)</span>
                      <ArrowRight className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setStep("edit")
                        setOtpCode("")
                      }}
                      className="w-full sm:w-auto rounded-full border border-zinc-300 dark:border-zinc-700 px-5 py-2.5 text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      Make Another Change
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: 2-FACTOR AUTHENTICATION VERIFICATION GATE */}
              {step === "verify_2fa" && (
                <form
                  onSubmit={handleVerifyAndCommit}
                  data-testid="profile-2fa-verify-form"
                  className="rounded-2xl border-2 border-[#0A66C2]/40 bg-white dark:bg-zinc-900 p-5 sm:p-7 space-y-5 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A66C2]/10 text-[#0A66C2] shrink-0">
                      <KeyRound className="h-5 w-5" />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
                        2-Factor Authentication Required to Commit Changes
                      </h2>
                      <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
                        {deliverySummary}
                      </p>
                    </div>
                  </div>

                  {/* Pending Changes Review Box */}
                  <div className="rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/60 p-4 space-y-2 text-xs">
                    <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#0A66C2] dark:text-sky-300">
                      Review Pending Changes to Commit
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <span className="text-zinc-500 block text-[11px]">Profession:</span>
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {currentProfile.profession || "Unset"} →{" "}
                          <span className="text-[#0A66C2] dark:text-sky-300">
                            {selectedDraftProf?.title || currentProfile.profession}
                          </span>
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[11px]">Display Name:</span>
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {draftName.trim() || currentProfile.name}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 6-Digit OTP Entry */}
                  <div className="space-y-2">
                    <label
                      htmlFor="profile-2fa-otp"
                      className="block text-xs font-bold text-zinc-800 dark:text-zinc-200"
                    >
                      Enter 6-Digit 2FA Verification Code
                    </label>
                    <input
                      id="profile-2fa-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="• • • • • •"
                      className="w-full max-w-xs rounded-xl border-2 border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-4 py-3 text-center text-2xl font-mono font-extrabold tracking-[0.4em] text-zinc-900 dark:text-white focus:border-[#0A66C2] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={isVerifyingCommit || otpCode.length !== 6}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-6 py-2.5 text-xs sm:text-sm font-extrabold text-white transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>
                        {isVerifyingCommit
                          ? "Verifying & Committing..."
                          : "Verify 2FA & Commit Profile Changes"}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={isRequestingOtp}
                      onClick={() => void handleRequest2FA()}
                      className="rounded-full border border-zinc-300 dark:border-zinc-700 px-4 py-2.5 text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      {isRequestingOtp ? "Resending..." : "Resend Code"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStep("edit")
                        setErrorMessage(null)
                      }}
                      className="text-xs font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 px-2 py-1 cursor-pointer"
                    >
                      ← Back to Edit
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 1: PROFILE & PROFESSION EDITOR */}
              {step === "edit" && (
                <form
                  onSubmit={handleRequest2FA}
                  className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-6 space-y-5 shadow-2xs"
                >
                  {activeSection === "profession" && (
                    <div className="space-y-4">
                      <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3">
                        <h1 className="text-lg sm:text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
                          Change Your Default Profession
                        </h1>
                        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
                          Your registered profession automatically defaults on every future login and tailors your <strong>Home</strong>, <strong>Jobs</strong>, and <strong>Learn</strong> content. Changing it here requires 2-Factor Authentication.
                        </p>
                      </div>

                      {/* Quick Select Pills */}
                      <div className="space-y-2">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                          Quick Select Profession
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {QUICK_PROFESSIONS.map((item) => {
                            const active = draftProfessionId === item.id
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  setDraftProfessionId(item.id)
                                  const def = findProfessionById(item.id)
                                  if (def?.defaultHeadline) {
                                    setDraftHeadline(def.defaultHeadline)
                                  }
                                }}
                                className={`rounded-full px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                                  active
                                    ? "bg-[#0A66C2] text-white border-[#0A66C2] shadow-2xs"
                                    : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:border-[#0A66C2]"
                                }`}
                              >
                                {item.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* Search Across All 250+ Professions */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                          Search All {ALL_PROFESSIONS.length} ConnectLn Professions
                        </label>
                        <div className="relative">
                          <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={profSearch}
                            onChange={(e) => setProfSearch(e.target.value)}
                            placeholder="Type e.g. Auto Mechanic, Carpenter, Physician, Electrician, Plumber..."
                            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 pl-9 pr-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none"
                          />
                        </div>
                        {filteredProfessions.length > 0 && (
                          <div className="max-h-48 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-700 divide-y divide-zinc-100 dark:divide-zinc-800">
                            {filteredProfessions.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setDraftProfessionId(p.id)
                                  setProfSearch("")
                                  if (p.defaultHeadline) setDraftHeadline(p.defaultHeadline)
                                }}
                                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-sky-50 dark:hover:bg-sky-950/30 cursor-pointer ${
                                  draftProfessionId === p.id
                                    ? "bg-sky-50 dark:bg-sky-950/40 font-bold text-[#0A66C2]"
                                    : "text-zinc-800 dark:text-zinc-200"
                                }`}
                              >
                                <span className="truncate">{p.title}</span>
                                <span className="text-[10px] text-zinc-500 ml-2 shrink-0">
                                  {p.categoryName}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Full Grouped Dropdown Across 20 Trade Folders & Platform Professions */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="portal-profession-select"
                          className="text-xs font-bold text-zinc-800 dark:text-zinc-200"
                        >
                          Or Browse Full Profession Directory
                        </label>
                        <select
                          id="portal-profession-select"
                          value={draftProfessionId}
                          onChange={(e) => {
                            const nextId = e.target.value
                            setDraftProfessionId(nextId)
                            const def = findProfessionById(nextId)
                            if (def?.defaultHeadline) setDraftHeadline(def.defaultHeadline)
                          }}
                          className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none cursor-pointer"
                        >
                          {HANDYMAN_250_FOLDERS.map((folder) => (
                            <optgroup
                              key={folder.folderId}
                              label={`📂 Folder ${folder.folderNumber}: ${folder.folderName}`}
                            >
                              {folder.roles.map((r) => (
                                <option key={r.id} value={r.id}>
                                  #{r.num} {r.title}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                          <optgroup label="🌐 All Other Platform Professions">
                            {ALL_PROFESSIONS.filter(
                              (p) => !HANDYMAN_250_PROFESSIONS.some((h) => h.id === p.id)
                            ).map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title} ({p.categoryName})
                              </option>
                            ))}
                          </optgroup>
                        </select>
                      </div>
                    </div>
                  )}

                  {activeSection === "identity" && (
                    <div className="space-y-4">
                      <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3">
                        <h1 className="text-lg sm:text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
                          Profile Identity &amp; Bio Settings
                        </h1>
                        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
                          Update your public name, headline, location, and professional summary — verified and committed via 2FA.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                            Full Name
                          </label>
                          <input
                            type="text"
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3.5 py-2.5 text-sm focus:border-[#0A66C2] focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                            Location
                          </label>
                          <input
                            type="text"
                            value={draftLocation}
                            onChange={(e) => setDraftLocation(e.target.value)}
                            placeholder="City, State / Country"
                            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3.5 py-2.5 text-sm focus:border-[#0A66C2] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          Professional Headline
                        </label>
                        <input
                          type="text"
                          value={draftHeadline}
                          onChange={(e) => setDraftHeadline(e.target.value)}
                          placeholder="e.g. ASE Master Auto Mechanic · EV Diagnostics Specialist"
                          className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3.5 py-2.5 text-sm focus:border-[#0A66C2] focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          About / Professional Summary
                        </label>
                        <textarea
                          rows={4}
                          value={draftAbout}
                          onChange={(e) => setDraftAbout(e.target.value)}
                          className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3.5 py-2.5 text-sm focus:border-[#0A66C2] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {activeSection === "security" && (
                    <div className="space-y-4">
                      <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3">
                        <h1 className="text-lg sm:text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
                          2-Factor Authenticated Profile Protection
                        </h1>
                        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
                          ConnectLn locks your registered profession on sign-in so your Home, Jobs, and Learn feeds stay consistent. All profession or profile commits require a verified 6-digit 2FA code on this dedicated portal.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-1">
                          <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                            <Mail className="h-4 w-4 text-[#0A66C2]" />
                            <span>Verified Email Channel</span>
                          </div>
                          <p className="text-xs text-zinc-500">
                            {canDeliverEmail ? maskedEmail : "Not configured"}
                          </p>
                        </div>
                        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-1">
                          <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                            <Smartphone className="h-4 w-4 text-emerald-600" />
                            <span>Verified Mobile SMS Channel</span>
                          </div>
                          <p className="text-xs text-zinc-500">
                            {canDeliverSms ? maskedPhone : "Not configured"}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Shared 2FA Commit Bar at Bottom of Form */}
                  <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-[#0A66C2]" />
                          <span>Send 2FA Security Code Via:</span>
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {canDeliverEmail && canDeliverSms && (
                            <button
                              type="button"
                              onClick={() => setOtpChannel("all")}
                              className={`rounded-full px-3 py-1 text-[11px] font-bold border cursor-pointer ${
                                otpChannel === "all"
                                  ? "bg-[#0A66C2] text-white border-[#0A66C2]"
                                  : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                              }`}
                            >
                              🔔 Email + SMS
                            </button>
                          )}
                          {canDeliverEmail && (
                            <button
                              type="button"
                              onClick={() => setOtpChannel("email")}
                              className={`rounded-full px-3 py-1 text-[11px] font-bold border cursor-pointer ${
                                otpChannel === "email"
                                  ? "bg-[#0A66C2] text-white border-[#0A66C2]"
                                  : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                              }`}
                            >
                              ✉️ Email ({maskedEmail})
                            </button>
                          )}
                          {canDeliverSms && (
                            <button
                              type="button"
                              onClick={() => setOtpChannel("sms")}
                              className={`rounded-full px-3 py-1 text-[11px] font-bold border cursor-pointer ${
                                otpChannel === "sms"
                                  ? "bg-[#0A66C2] text-white border-[#0A66C2]"
                                  : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                              }`}
                            >
                              💬 SMS ({maskedPhone})
                            </button>
                          )}
                        </div>
                      </div>

                      <button
                        type="submit"
                        data-testid="request-profile-2fa-btn"
                        disabled={isRequestingOtp || !hasChanges}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#0A66C2] hover:bg-[#004182] disabled:opacity-50 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-xs transition-colors cursor-pointer shrink-0"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>
                          {isRequestingOtp
                            ? "Sending 2FA Code..."
                            : hasChanges
                              ? "Verify 2FA & Commit Changes"
                              : "Select a Change Above"}
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
