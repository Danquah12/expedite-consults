"use client"

import React, { useState } from "react"
import Link from "next/link"
import {
  CheckCircle2,
  MapPin,
  Copy,
  Check,
  MessageSquare,
  UserPlus,
  Globe,
  ShieldCheck,
  ExternalLink,
  Share2,
} from "lucide-react"
import {
  buildDisplayProfileUrl,
  buildFullProfileUrl,
  ConnectLnContactInfoRecord,
  displayWebsiteText,
  normalizeWebsiteHref,
} from "@/lib/connectln-contact-info"
import { ContactInfoModal } from "./ContactInfoModal"

interface PublicProfileClientProps {
  profile: ConnectLnContactInfoRecord
}

export function PublicProfileClient({ profile }: PublicProfileClientProps) {
  const [contactOpen, setContactOpen] = useState(false)
  const [copiedUrl, setCopiedUrl] = useState(false)

  const fullUrl = buildFullProfileUrl(profile.slug)
  const displayUrl = buildDisplayProfileUrl(profile.slug)
  const websiteHref = normalizeWebsiteHref(profile.websiteUrl)
  const websiteText = displayWebsiteText(profile.websiteUrl)

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl)
      setCopiedUrl(true)
      setTimeout(() => setCopiedUrl(false), 2000)
    } catch {}
  }

  return (
    <div className="min-h-dvh bg-[#FAF7F2] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Clean Top Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-[#E7E2DA] dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 h-14 flex items-center justify-between gap-3">
          <Link href="/connectin" className="flex items-center gap-2 shrink-0">
            <div className="h-8 w-8 rounded-lg bg-[#1C1917] border border-[#7C4225]/50 flex items-center justify-center overflow-hidden shadow-2xs">
              <img
                src="/brand/connectln-icon-256.png"
                alt="ConnectLn"
                className="h-5 w-5 object-contain"
              />
            </div>
            <span className="font-black text-base tracking-tight text-[#0B1F3A] dark:text-white">
              ConnectLn
            </span>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/pricing"
              className="hidden sm:inline-flex items-center rounded-full border border-emerald-300/80 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-900 transition-colors"
            >
              Plans
            </Link>
            <Link
              href="/connectin-login"
              className="rounded-full border border-[#0A66C2] px-3.5 py-1.5 text-xs font-bold text-[#0A66C2] hover:bg-blue-50 dark:text-sky-400 dark:border-sky-500 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/connectin"
              className="rounded-full bg-[#0A66C2] hover:bg-[#004182] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-colors"
            >
              Open App
            </Link>
          </div>
        </div>
      </header>

      {/* Main Public Profile Content */}
      <main className="mx-auto max-w-5xl px-3.5 sm:px-6 py-5 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Primary Profile Column */}
          <div className="lg:col-span-8 space-y-5">
            {/* Hero Profile Card */}
            <section className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
              {/* Cover Banner */}
              <div className="relative h-32 sm:h-44 w-full bg-gradient-to-r from-[#0B1F3A] via-[#0A66C2] to-indigo-700 overflow-hidden">
                {profile.coverImage && (
                  <img
                    src={profile.coverImage}
                    alt=""
                    className="h-full w-full object-cover opacity-75"
                  />
                )}
              </div>

              {/* Avatar + Identity */}
              <div className="px-4 sm:px-6 pb-6">
                <div className="flex items-end justify-between gap-3 -mt-12 sm:-mt-16 mb-3">
                  <div className="relative h-24 w-24 sm:h-32 sm:w-32 rounded-2xl border-4 border-white dark:border-zinc-900 bg-white shadow-lg overflow-hidden shrink-0">
                    <img
                      src={
                        profile.avatar ||
                        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(profile.name)}&backgroundColor=0a66c2`
                      }
                      alt={profile.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 px-3 py-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700 dark:text-emerald-400">Link Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Share Profile</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950 dark:text-white">
                      {profile.name}
                    </h1>
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-2.5 py-0.5 text-xs font-bold text-[#0A66C2] dark:text-sky-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Verified</span>
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-semibold text-zinc-800 dark:text-zinc-200 leading-snug">
                    {profile.headline}
                  </p>

                  {/* Location + Clickable Contact Info Link (Exact LinkedIn Pattern) */}
                  <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 pt-0.5">
                    {profile.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                        <span>{profile.location}</span>
                      </span>
                    )}
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      data-testid="public-profile-contact-info-btn"
                      onClick={() => setContactOpen(true)}
                      className="font-bold text-[#0A66C2] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      Contact info
                    </button>
                  </div>

                  {websiteText && (
                    <div className="pt-0.5">
                      <a
                        href={websiteHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#0A66C2] dark:text-sky-400 hover:underline"
                      >
                        <Globe className="h-3.5 w-3.5 shrink-0" />
                        <span>{websiteText}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                  )}

                  {typeof profile.connectionsCount === "number" && profile.connectionsCount > 0 && (
                    <p className="text-xs sm:text-sm font-bold text-[#0A66C2] dark:text-sky-400">
                      {profile.connectionsCount.toLocaleString()} connections
                    </p>
                  )}

                  {/* Primary Action Row */}
                  <div className="flex flex-wrap items-center gap-2 pt-3">
                    <Link
                      href={`/connectin?tab=network`}
                      className="rounded-full bg-[#0A66C2] hover:bg-[#004182] px-5 py-2 text-xs sm:text-sm font-extrabold text-white inline-flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>Connect on ConnectLn</span>
                    </Link>
                    <Link
                      href={`/connectin?tab=messaging`}
                      className="rounded-full border border-[#0A66C2] text-[#0A66C2] dark:text-sky-400 dark:border-sky-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span>Message</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setContactOpen(true)}
                      className="rounded-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 px-4 py-2 text-xs sm:text-sm font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer transition-colors"
                    >
                      Contact info
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* About Section */}
            {profile.about && (
              <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-xs space-y-2.5">
                <h2 className="text-lg font-extrabold text-zinc-950 dark:text-white">About</h2>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                  {profile.about}
                </p>
              </section>
            )}

            {/* Verified Skills */}
            {profile.skills && profile.skills.length > 0 && (
              <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-xs space-y-3">
                <h2 className="text-lg font-extrabold text-zinc-950 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#0A66C2]" />
                  <span>Verified Skills &amp; Specialties</span>
                </h2>
                <div className="flex flex-wrap gap-2">
                  {profile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-1 text-xs font-bold text-zinc-800 dark:text-zinc-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar: Public Profile & URL Card (Matching Screenshot Right Rail!) */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-zinc-950 dark:text-white">
                  Public profile &amp; URL
                </h2>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="text-xs font-bold text-[#0A66C2] dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedUrl ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <p className="text-xs font-mono text-zinc-600 dark:text-zinc-300 break-all bg-zinc-50 dark:bg-zinc-800/70 rounded-xl px-3 py-2 border border-zinc-200 dark:border-zinc-700">
                {displayUrl}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Verified ConnectLn identity page. Share this URL on resumes, email signatures, and business cards.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-xs space-y-3">
              <h2 className="text-sm font-extrabold text-zinc-950 dark:text-white">
                Join {profile.name.split(" ")[0]} on ConnectLn
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Claim your own verified <span className="font-mono text-[#0A66C2]">conectln.com/in/</span> URL, message professionals directly, and showcase real proof of work.
              </p>
              <Link
                href="/connectin-login"
                className="w-full inline-flex items-center justify-center rounded-full bg-[#0A66C2] hover:bg-[#004182] px-4 py-2 text-xs font-extrabold text-white transition-colors"
              >
                Create Free ConnectLn Profile
              </Link>
            </div>
          </aside>
        </div>
      </main>

      {/* Clean Legal Footer */}
      <footer className="border-t border-[#E7E2DA] dark:border-zinc-800 mt-10 py-6 px-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
        <div className="mx-auto max-w-5xl flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <span className="font-bold text-zinc-700 dark:text-zinc-300">ConnectLn © {new Date().getFullYear()}</span>
          <Link href="/pricing" className="hover:underline">Pricing</Link>
          <Link href="/legal/terms" className="hover:underline">Terms</Link>
          <Link href="/legal/privacy-policy" className="hover:underline">Privacy</Link>
          <Link href="/legal/refund-policy" className="hover:underline">Refunds</Link>
        </div>
      </footer>

      <ContactInfoModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        contactInfo={profile}
        canEdit={false}
        isPublicVisitor={true}
      />
    </div>
  )
}
