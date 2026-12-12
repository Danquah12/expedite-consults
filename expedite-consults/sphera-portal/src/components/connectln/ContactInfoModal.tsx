"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import {
  X,
  Link2,
  Phone,
  MapPin,
  Mail,
  Calendar,
  Pencil,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react"
import {
  buildDisplayProfileUrl,
  buildFullProfileUrl,
  ConnectLnContactInfoRecord,
  ConnectLnPhoneType,
  ConnectLnWebsiteLabel,
  displayWebsiteText,
  normalizeWebsiteHref,
  sanitizeProfileSlug,
} from "@/lib/connectln-contact-info"

interface ContactInfoModalProps {
  open: boolean
  onClose: () => void
  contactInfo: ConnectLnContactInfoRecord
  canEdit: boolean
  isPublicVisitor?: boolean
  onSaved?: (updated: ConnectLnContactInfoRecord) => void
}

export function ContactInfoModal({
  open,
  onClose,
  contactInfo,
  canEdit,
  isPublicVisitor = false,
  onSaved,
}: ContactInfoModalProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Form state
  const [slugInput, setSlugInput] = useState(contactInfo.slug)
  const [websiteUrl, setWebsiteUrl] = useState(contactInfo.websiteUrl)
  const [websiteLabel, setWebsiteLabel] = useState<ConnectLnWebsiteLabel>(contactInfo.websiteLabel)
  const [phone, setPhone] = useState(contactInfo.phone)
  const [phoneType, setPhoneType] = useState<ConnectLnPhoneType>(contactInfo.phoneType)
  const [address, setAddress] = useState(contactInfo.address)
  const [email, setEmail] = useState(contactInfo.email)
  const [birthday, setBirthday] = useState(contactInfo.birthday)
  const [showPhonePublic, setShowPhonePublic] = useState(contactInfo.showPhonePublic !== false)
  const [showEmailPublic, setShowEmailPublic] = useState(contactInfo.showEmailPublic !== false)
  const [showAddressPublic, setShowAddressPublic] = useState(Boolean(contactInfo.showAddressPublic))
  const [showBirthdayPublic, setShowBirthdayPublic] = useState(contactInfo.showBirthdayPublic !== false)

  useEffect(() => {
    setSlugInput(contactInfo.slug)
    setWebsiteUrl(contactInfo.websiteUrl)
    setWebsiteLabel(contactInfo.websiteLabel)
    setPhone(contactInfo.phone)
    setPhoneType(contactInfo.phoneType)
    setAddress(contactInfo.address)
    setEmail(contactInfo.email)
    setBirthday(contactInfo.birthday)
    setShowPhonePublic(contactInfo.showPhonePublic !== false)
    setShowEmailPublic(contactInfo.showEmailPublic !== false)
    setShowAddressPublic(Boolean(contactInfo.showAddressPublic))
    setShowBirthdayPublic(contactInfo.showBirthdayPublic !== false)
    setErrorMsg(null)
    setSaveSuccess(false)
  }, [contactInfo, open])

  useEffect(() => {
    if (!open) {
      setIsEditing(false)
      return
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open) return null

  const fullUrl = buildFullProfileUrl(contactInfo.slug)
  const displayUrl = buildDisplayProfileUrl(contactInfo.slug)
  const websiteHref = normalizeWebsiteHref(contactInfo.websiteUrl)
  const websiteClean = displayWebsiteText(contactInfo.websiteUrl)

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedField(label)
      setTimeout(() => setCopiedField(null), 1800)
    } catch {}
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    const cleanSlug = sanitizeProfileSlug(slugInput)
    if (!cleanSlug || cleanSlug.length < 3) {
      setErrorMsg("Your ConnectLn URL handle must be at least 3 characters (letters, numbers, hyphens).")
      return
    }

    setSaving(true)
    const nextRecord: ConnectLnContactInfoRecord = {
      ...contactInfo,
      slug: cleanSlug,
      websiteUrl: websiteUrl.trim(),
      websiteLabel,
      phone: phone.trim(),
      phoneType,
      address: address.trim(),
      email: email.trim(),
      birthday: birthday.trim(),
      showPhonePublic,
      showEmailPublic,
      showAddressPublic,
      showBirthdayPublic,
      updatedAt: new Date().toISOString(),
    }

    try {
      const res = await fetch("/api/connectin/profile/contact-info", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextRecord),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErrorMsg(data?.error || "Could not save contact info.")
        setSaving(false)
        return
      }
      const savedRecord: ConnectLnContactInfoRecord = data?.contactInfo || nextRecord
      onSaved?.(savedRecord)
      setSaveSuccess(true)
      setIsEditing(false)
      setTimeout(() => setSaveSuccess(false), 2600)
    } catch {
      // Fallback save locally if offline
      onSaved?.(nextRecord)
      setIsEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const shouldShowPhone = Boolean(contactInfo.phone) && (!isPublicVisitor || contactInfo.showPhonePublic !== false)
  const shouldShowEmail = Boolean(contactInfo.email) && (!isPublicVisitor || contactInfo.showEmailPublic !== false)
  const shouldShowAddress = Boolean(contactInfo.address) && (!isPublicVisitor || Boolean(contactInfo.showAddressPublic))
  const shouldShowBirthday = Boolean(contactInfo.birthday) && (!isPublicVisitor || contactInfo.showBirthdayPublic !== false)

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="connectln-contact-info-title"
    >
      <div
        className="w-full sm:max-w-[540px] max-h-[92dvh] rounded-t-2xl sm:rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {isEditing && (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false)
                  setErrorMsg(null)
                }}
                className="h-8 w-8 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                aria-label="Back to contact info"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2
              id="connectln-contact-info-title"
              className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100 truncate"
            >
              {isEditing ? "Edit contact info" : contactInfo.name}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canEdit && !isEditing && (
              <button
                type="button"
                data-testid="contact-info-edit-btn"
                onClick={() => setIsEditing(true)}
                className="h-9 w-9 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-[#0A66C2] transition-colors cursor-pointer"
                title="Edit contact info & custom /in/ URL"
                aria-label="Edit contact info"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              data-testid="contact-info-close-btn"
              onClick={onClose}
              className="h-9 w-9 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              aria-label="Close contact info"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-5">
          {saveSuccess && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 px-3.5 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0" />
              <span>Contact info &amp; public profile URL saved live!</span>
            </div>
          )}

          {isEditing ? (
            <form onSubmit={handleSave} className="space-y-4">
              {errorMsg && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:text-rose-200">
                  {errorMsg}
                </div>
              )}

              {/* Custom Public Profile URL */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0A66C2]" />
                  <span>Your ConnectLn Profile URL</span>
                </label>
                <div className="flex items-center rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 overflow-hidden focus-within:border-[#0A66C2] focus-within:ring-2 focus-within:ring-[#0A66C2]/20">
                  <span className="px-3 py-2.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 border-r border-zinc-200 dark:border-zinc-700 shrink-0 select-none">
                    conectln.com/in/
                  </span>
                  <input
                    type="text"
                    value={slugInput}
                    onChange={(e) => setSlugInput(e.target.value)}
                    placeholder="your-name"
                    className="w-full min-w-0 bg-transparent px-3 py-2.5 text-base sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Live preview: <span className="font-mono text-[#0A66C2] dark:text-sky-400">conectln.com/in/{sanitizeProfileSlug(slugInput) || "..."}</span>
                </p>
              </div>

              {/* Website */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Website</label>
                  <input
                    type="text"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="e.g. expediteconsults.com"
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-base sm:text-sm text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Type</label>
                  <select
                    value={websiteLabel}
                    onChange={(e) => setWebsiteLabel(e.target.value as ConnectLnWebsiteLabel)}
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-base sm:text-sm text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none"
                  >
                    <option value="Company">Company</option>
                    <option value="Personal">Personal</option>
                    <option value="Portfolio">Portfolio</option>
                    <option value="Blog">Blog</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {/* Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. (240) 260-7898"
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-base sm:text-sm text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Type</label>
                  <select
                    value={phoneType}
                    onChange={(e) => setPhoneType(e.target.value as ConnectLnPhoneType)}
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-base sm:text-sm text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none"
                  >
                    <option value="Mobile">Mobile</option>
                    <option value="Work">Work</option>
                    <option value="Home">Home</option>
                  </select>
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-base sm:text-sm text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none"
                />
              </div>

              {/* Address */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Address / Office Location</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Laurel, MD 20724"
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-base sm:text-sm text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none"
                />
              </div>

              {/* Birthday */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Birthday</label>
                <input
                  type="text"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  placeholder="e.g. April 11"
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-base sm:text-sm text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none"
                />
              </div>

              {/* Public Visibility Toggles */}
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 p-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Public `/in/` Page Visibility
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showEmailPublic}
                      onChange={(e) => setShowEmailPublic(e.target.checked)}
                      className="rounded accent-[#0A66C2]"
                    />
                    <span>Show Email</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showPhonePublic}
                      onChange={(e) => setShowPhonePublic(e.target.checked)}
                      className="rounded accent-[#0A66C2]"
                    />
                    <span>Show Phone</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showAddressPublic}
                      onChange={(e) => setShowAddressPublic(e.target.checked)}
                      className="rounded accent-[#0A66C2]"
                    />
                    <span>Show Address</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBirthdayPublic}
                      onChange={(e) => setShowBirthdayPublic(e.target.checked)}
                      className="rounded accent-[#0A66C2]"
                    />
                    <span>Show Birthday</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false)
                    setErrorMsg(null)
                  }}
                  className="rounded-full px-4 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  data-testid="contact-info-save-btn"
                  className="rounded-full bg-[#0A66C2] hover:bg-[#004182] disabled:opacity-60 px-5 py-2 text-xs font-extrabold text-white shadow-xs cursor-pointer transition-colors"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          ) : (
            <>
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-3.5">
                  Contact info
                </h3>

                <div className="space-y-4">
                  {/* 1. Your Profile (ConnectLn /in/<slug>) */}
                  <div className="flex items-start gap-3.5">
                    <div className="mt-0.5 h-6 w-6 rounded-md bg-[#1C1917] dark:bg-zinc-800 border border-[#7C4225]/50 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                      <img
                        src="/brand/connectln-icon-256.png"
                        alt="ConnectLn"
                        className="h-4 w-4 object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                        {canEdit ? "Your profile" : `${contactInfo.name.split(" ")[0]}'s profile`}
                      </p>
                      <div className="mt-1 flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/in/${contactInfo.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid="contact-info-profile-url-link"
                          className="text-sm font-semibold text-[#0A66C2] dark:text-sky-400 hover:underline break-all inline-flex items-center gap-1"
                        >
                          <span>{displayUrl}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleCopy("url", fullUrl)}
                          className="inline-flex items-center gap-1 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 px-2 py-0.5 text-[11px] font-bold text-zinc-700 dark:text-zinc-200 cursor-pointer transition-colors"
                          title="Copy profile link"
                        >
                          {copiedField === "url" ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 2. Website */}
                  {websiteClean && (
                    <div className="flex items-start gap-3.5">
                      <Link2 className="h-5 w-5 text-zinc-600 dark:text-zinc-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                          Website
                        </p>
                        <p className="mt-0.5 text-sm break-all">
                          <a
                            href={websiteHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#0A66C2] dark:text-sky-400 hover:underline"
                          >
                            {websiteClean}
                          </a>{" "}
                          <span className="text-zinc-500 dark:text-zinc-400">
                            ({contactInfo.websiteLabel || "Company"})
                          </span>
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 3. Phone */}
                  {shouldShowPhone && (
                    <div className="flex items-start gap-3.5">
                      <Phone className="h-5 w-5 text-zinc-600 dark:text-zinc-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                          Phone
                        </p>
                        <p className="mt-0.5 text-sm text-zinc-800 dark:text-zinc-200">
                          <a
                            href={`tel:${contactInfo.phone.replace(/[^+\d]/g, "")}`}
                            className="font-semibold hover:text-[#0A66C2] hover:underline"
                          >
                            {contactInfo.phone}
                          </a>{" "}
                          <span className="text-zinc-500 dark:text-zinc-400">
                            ({contactInfo.phoneType || "Mobile"})
                          </span>
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 4. Address */}
                  {shouldShowAddress && (
                    <div className="flex items-start gap-3.5">
                      <MapPin className="h-5 w-5 text-zinc-600 dark:text-zinc-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                          Address
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-[#0A66C2] dark:text-sky-400">
                          {contactInfo.address}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 5. Email */}
                  {shouldShowEmail && (
                    <div className="flex items-start gap-3.5">
                      <Mail className="h-5 w-5 text-zinc-600 dark:text-zinc-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                          Email
                        </p>
                        <div className="mt-0.5 flex items-center gap-2 flex-wrap">
                          <a
                            href={`mailto:${contactInfo.email}`}
                            className="text-sm font-semibold text-[#0A66C2] dark:text-sky-400 hover:underline break-all"
                          >
                            {contactInfo.email}
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopy("email", contactInfo.email)}
                            className="inline-flex items-center gap-1 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 px-2 py-0.5 text-[11px] font-bold text-zinc-600 dark:text-zinc-300 cursor-pointer"
                            title="Copy email address"
                          >
                            {copiedField === "email" ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 6. Birthday */}
                  {shouldShowBirthday && (
                    <div className="flex items-start gap-3.5">
                      <Calendar className="h-5 w-5 text-zinc-600 dark:text-zinc-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                          Birthday
                        </p>
                        <p className="mt-0.5 text-sm text-zinc-700 dark:text-zinc-300">
                          {contactInfo.birthday}
                        </p>
                      </div>
                    </div>
                  )}

                  {canEdit && (!websiteClean || !contactInfo.phone || !contactInfo.birthday) && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A66C2] dark:text-sky-400 hover:underline cursor-pointer pt-1"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Add missing contact details or customize your /in/ URL</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Bottom ConnectLn Pro Profile Boost Card */}
              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Refine your profile with Noctis AI suggestions
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Verified members receive up to 2× more career, client, and business opportunities with a stronger profile and custom ConnectLn URL.
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <div className="flex -space-x-2">
                    <span className="h-6 w-6 rounded-full bg-[#0A66C2] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-zinc-900">
                      KA
                    </span>
                    <span className="h-6 w-6 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-zinc-900">
                      JV
                    </span>
                    <span className="h-6 w-6 rounded-full bg-[#7C4225] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-zinc-900">
                      EM
                    </span>
                  </div>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                    Verified professionals upgrade with ConnectLn Pro
                  </span>
                </div>
                <div className="pt-1 flex items-center gap-3 flex-wrap">
                  <Link
                    href="/pricing"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F8C77E] hover:bg-[#E9B35F] text-zinc-950 font-extrabold text-xs sm:text-sm px-4 py-2 shadow-xs transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Upgrade to ConnectLn Pro</span>
                  </Link>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Easy to start, cancel anytime.
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
