"use client"

import React, { useState, useEffect, useMemo } from "react"
import {
  Bookmark,
  Users,
  Hash,
  Calendar,
  ChevronDown,
  ChevronUp,
  Plus,
  TrendingUp,
  Award,
  FolderKanban,
  ShoppingBag,
  Briefcase,
  GraduationCap,
  Star,
  DollarSign,
  BarChart3,
  Sparkles,
  ShieldCheck,
  Flame,
  ExternalLink,
  SlidersHorizontal,
  Pin,
  Check,
  Volume2,
  Mic
} from "lucide-react"
import { UserProfile } from "@/lib/connectln-data"
import { playHumanVoiceTag, recordRealHumanVoiceTag } from "@/lib/connectin-voice-tag"
import { isSuperAdminUser, computeProfileStrength, generatePersonalSignatureAvatar } from "@/lib/connectin-profile"
import { findEnclaveById, findProfessionById, ALL_PROFESSIONS, ProfessionDefinition } from "@/lib/connectin-professions"
import { useLanguage } from "@/context/LanguageContext"
import { TradeEnclaveWidgets } from "@/components/connectln/TradeEnclaveWidgets"
import { getProfileTailoredAnalytics, syncLiveUserTelemetryFromCloud } from "@/lib/connectin-analytics"
import { Settings as SettingsGearIcon } from "lucide-react"
import { SettingsModal, SettingsShortcut } from "@/components/connectln/SettingsModal"

/**
 * Items that live in the Settings modal instead of the crowded sidebar:
 *  - account/identity, billing/payouts and privileged admin items (by id)
 *  - every external "live app" (any shortcut that opens a url) -> Connected Apps
 */
const SETTINGS_ACCOUNT_IDS = new Set(['auth_gate', 'accountsecurity'])
const SETTINGS_BILLING_IDS = new Set(['wallet'])
const SETTINGS_ADMIN_IDS = new Set(['adminiam'])
const isSettingsOnlyShortcut = (s: any) =>
  !!s.url ||
  SETTINGS_ACCOUNT_IDS.has(s.id) ||
  SETTINGS_BILLING_IDS.has(s.id) ||
  SETTINGS_ADMIN_IDS.has(s.id)

const VALID_SIDEBAR_TABS = new Set([
  'accountsecurity','adminiam','advisory','aiagents','bounties','careersuite','code','collaboration',
  'company','compensation','ecosystem','events','guilds','home','jobs','labs','launchpad','learning',
  'marketplace','media','mentorship','messaging','missions','network','notifications','peerreview',
  'procurement','profile','pulserooms','sellercenter','startups','trustcenter','vibe','vibecomms',
  'watercooler','wallet'
])

/** Maps any sidebar shortcut id to a tab that actually renders, so no menu item opens a blank view. */
function resolveSidebarTab(id: string): string {
  if (VALID_SIDEBAR_TABS.has(id)) return id
  if (/(rfp|sam_gov|cmmc|osha|haccp|procure|subcontract)/.test(id)) return 'procurement'
  if (/(shift|apprentice|call_sheet|chair|beo|schedule)/.test(id)) return 'jobs'
  if (/(curriculum|sat_act|rubric|grant)/.test(id)) return 'learning'
  if (/(ledger|dcf|lbo|edgar|cap_rate|mls|pos_|food_costing|grain|lumber|livestock|color_ratio|lut_)/.test(id)) return 'marketplace'
  if (/(clinical|protocol|hipaa|surgical|esi_|va_navigator)/.test(id)) return 'guilds'
  return 'labs'
}

interface LeftSidebarProfileProps {
  user: UserProfile
  onViewProfile: () => void
  onSelectTag: (tag: string) => void
  onNavigateTab?: (tab: string) => void
  onOpenIDModal?: () => void
  onOpenInboundBountiesModal?: () => void
  onOpenAuthModal?: () => void
  onOpenAnalytics?: (tab: 'viewers' | 'reach' | 'discoveries') => void
}

export function LeftSidebarProfile({
  user,
  onViewProfile,
  onSelectTag,
  onNavigateTab,
  onOpenIDModal,
  onOpenInboundBountiesModal,
  onOpenAuthModal,
  onOpenAnalytics
}: LeftSidebarProfileProps) {
  const [isRecentExpanded, setIsRecentExpanded] = useState(true)
  const [isAllToolsExpanded, setIsAllToolsExpanded] = useState(false)
  const [isMobileProfileToolsOpen, setIsMobileProfileToolsOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isCustomizingCenter, setIsCustomizingCenter] = useState(false)
  const [customProfessionId, setCustomProfessionId] = useState<string>("")
  const [pinnedIds, setPinnedIds] = useState<string[]>([])
  const [professionFilterQuery, setProfessionFilterQuery] = useState("")
  const [telemetryTick, setTelemetryTick] = useState(0)
  const [isRecordingVoiceTag, setIsRecordingVoiceTag] = useState(false)
  const [availabilityStatus, setAvailabilityStatus] = useState<'#READY · Open for Work' | '#TEAMING · Building a Team' | '#MENTOR · Open to Advise' | '#FOCUSED · On a Project'>('#READY · Open for Work')
  const { t } = useLanguage()

  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const savedStatus = localStorage.getItem(`connectin_availability_v1__${(user.name || 'default').toLowerCase()}`)
      if (
        savedStatus === '#READY · Open for Work' ||
        savedStatus === '#TEAMING · Building a Team' ||
        savedStatus === '#MENTOR · Open to Advise' ||
        savedStatus === '#FOCUSED · On a Project'
      ) {
        setAvailabilityStatus(savedStatus)
      } else if (savedStatus?.startsWith('#SCO')) {
        setAvailabilityStatus('#TEAMING · Building a Team')
      } else if (savedStatus?.startsWith('#FAC') || savedStatus === 'Looking for Projects') {
        setAvailabilityStatus('#MENTOR · Open to Advise')
      } else if (savedStatus?.startsWith('#LOCK') || savedStatus === 'Booked') {
        setAvailabilityStatus('#FOCUSED · On a Project')
      } else {
        setAvailabilityStatus('#READY · Open for Work')
      }
    } catch {}
  }, [user?.name])

  const cycleAvailabilityStatus = () => {
    const order: Array<'#READY · Open for Work' | '#TEAMING · Building a Team' | '#MENTOR · Open to Advise' | '#FOCUSED · On a Project'> = [
      '#READY · Open for Work',
      '#TEAMING · Building a Team',
      '#MENTOR · Open to Advise',
      '#FOCUSED · On a Project'
    ]
    const next = order[(order.indexOf(availabilityStatus) + 1) % order.length]
    setAvailabilityStatus(next)
    const haloCode = next.startsWith('#TEAMING') ? 'SCO' : next.startsWith('#MENTOR') ? 'FAC' : next.startsWith('#FOCUSED') ? 'LOCK' : 'AFT'
    try {
      localStorage.setItem(`connectin_availability_v1__${(user.name || 'default').toLowerCase()}`, next)
      localStorage.setItem(`connectln_halo_v1__${(user.name || 'default').toLowerCase()}`, haloCode)
      window.dispatchEvent(new Event("connectln-job-status-updated"))
      window.dispatchEvent(new Event("connectln-halo-updated"))
      fetch('/api/connectin/sovereign-suite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'set_halo', actorName: user.name, halo: haloCode }),
      }).catch(() => {})
    } catch {}
  }

  useEffect(() => {
    if (typeof window === "undefined") return
    const handleUpdate = () => setTelemetryTick(v => v + 1)
    window.addEventListener("connectln-telemetry-updated", handleUpdate)
    if (user?.name) {
      syncLiveUserTelemetryFromCloud(user.name).then(() => setTelemetryTick(v => v + 1)).catch(() => {})
    }
    const timer = setInterval(() => {
      if (document.hidden) return
      if (user?.name) {
        syncLiveUserTelemetryFromCloud(user.name).then(() => setTelemetryTick(v => v + 1)).catch(() => {})
      }
    }, 60000)
    return () => {
      window.removeEventListener("connectln-telemetry-updated", handleUpdate)
      clearInterval(timer)
    }
  }, [user?.name])

  const isAdminUser = isSuperAdminUser(user)
  const userStorageKey = `connectin_cmd_center_${(user.email || user.name || 'default').toLowerCase().replace(/[^a-z0-9]/g, '_')}`

  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const savedProf = localStorage.getItem(`${userStorageKey}_prof`)
      const savedPins = localStorage.getItem(`${userStorageKey}_pins`)
      if (savedProf) setCustomProfessionId(savedProf)
      else setCustomProfessionId("")
      if (savedPins) setPinnedIds(JSON.parse(savedPins))
      else setPinnedIds([])
    } catch {}
  }, [userStorageKey, user.profession])

  // Match the logged-in user's individual profession to a specific ProfessionDefinition
  const matchedProfession: ProfessionDefinition | undefined = useMemo(() => {
    if (customProfessionId) {
      const found = findProfessionById(customProfessionId)
      if (found) return found
    }
    if (user.professionId) {
      const byId = findProfessionById(user.professionId)
      if (byId) return byId
    }
    const rawProf = (user.profession || "").trim().toLowerCase()
    const rawHeadline = (user.headline || "").trim().toLowerCase()

    if (rawProf) {
      // 1. Exact ID or title match
      const exact = ALL_PROFESSIONS.find(
        p => p.id.toLowerCase() === rawProf || p.title.toLowerCase() === rawProf
      )
      if (exact) return exact

      // 2. Substring match on title
      const sub = ALL_PROFESSIONS.find(
        p => p.title.toLowerCase().includes(rawProf) || rawProf.includes(p.id.replace(/_/g, ' '))
      )
      if (sub) return sub
    }

    // 3. Keyword overlap scoring across title + typicalSkills + categoryName
    const searchTokens = `${rawProf} ${rawHeadline}`
      .split(/[^a-z0-9]+/)
      .filter(tok => tok.length >= 3 && !['and', 'the', 'for', 'senior', 'lead', 'master', 'certified', 'verified', 'specialist'].includes(tok))

    const candidatePool = user.professionEnclave
      ? ALL_PROFESSIONS.filter(p => p.enclaveId === user.professionEnclave)
      : ALL_PROFESSIONS

    let bestMatch: ProfessionDefinition | undefined = candidatePool[0]
    let bestScore = -1
    for (const prof of candidatePool) {
      const haystack = `${prof.id} ${prof.title} ${prof.categoryName} ${prof.typicalSkills.join(' ')}`.toLowerCase()
      let score = 0
      for (const tok of searchTokens) {
        if (haystack.includes(tok)) score += 2
      }
      if (score > bestScore) {
        bestScore = score
        bestMatch = prof
      }
    }
    return bestMatch
  }, [customProfessionId, user.profession, user.headline, user.professionEnclave])

  const effectiveEnclaveId = matchedProfession?.enclaveId || user.professionEnclave || (isAdminUser ? 'law_gov_defense' : 'trades_construction')
  const enclaveInfo = findEnclaveById(effectiveEnclaveId)
  const displayProfessionTitle = matchedProfession?.title || user.profession || 'Verified Specialist'

  // Enclave-Segregated Command Center Workspace Tools (Strict Need-to-Know)
  const getShortcutsForEnclave = () => {
    const adminShortcuts = isAdminUser ? [
      { id: 'adminiam', label: '🛡️ Admin IAM Console', badge: 'Privileged', isCore: true },
      { id: 'auth_gate', label: '🔑 Switch Persona / Role', badge: 'Enclaves', isCore: true }
    ] : []

    if (effectiveEnclaveId === 'trades_construction') {
      return [
        ...adminShortcuts,
        { id: 'skillhands', label: '🛠️ SkillHands Trade Hub', badge: 'Live App', url: 'https://skillhands-client.vercel.app' },
        { id: 'desknote', label: '📓 DeskNote Field Notebook', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'vibetok_trades', label: '🎥 Noctis Trade Videos', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
        { id: 'bazaar_trades', label: '🛍️ Bazaar Trade Market', badge: 'Commerce', url: 'https://bazaar-standalone.vercel.app' },
        { id: 'blueprints', label: '📐 Blueprint & CAD Specs', badge: 'Active' },
        { id: 'joinery_calc', label: '🪚 Compound Miter & Joinery Calc', badge: 'Precision' },
        { id: 'lumber_index', label: '🌲 Lumber Market Futures', badge: 'Live Data' },
        { id: 'subcontractor_rfp', label: '📋 Subcontractor Job Board', badge: '8 Bids' },
        { id: 'osha_locker', label: '🦺 OSHA Safety & Toolbox Talks', badge: 'OSHA 30' },
        { id: 'wallet', label: '💳 Trade Escrow & Draws', badge: '$18,400' },
        { id: 'guilds', label: '🔨 Master Craftsman Guild', badge: 'Active' },
        { id: 'jobs', label: '💼 Subcontractor Bids', badge: '4 Status' },
        { id: 'accountsecurity', label: '🔐 Safety & FIDO2 Identity', badge: 'FIDO2' }
      ]
    }

    if (effectiveEnclaveId === 'automotive_mechanics') {
      return [
        ...adminShortcuts,
        { id: 'desknote_auto', label: '📓 DeskNote Diagnostic Logs', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'skillhands_auto', label: '🛠️ SkillHands Auto Techs', badge: 'Live App', url: 'https://skillhands-client.vercel.app' },
        { id: 'vibetok_auto', label: '🎥 Noctis Auto Masterclasses', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
        { id: 'diagnostic_scanner', label: '📟 Snap-On ZEUS+ Diagnostic Hub', badge: 'CAN-FD' },
        { id: 'can_oscilloscope', label: '⚡ OBD-II PicoScope & Bus Waveforms', badge: '4-Channel' },
        { id: 'oem_wiring', label: '📋 Mitchell 1 & ALLDATA Schematics', badge: 'ProDemand' },
        { id: 'ev_lockout', label: '🔋 800V High-Voltage LOTO Protocol', badge: 'NFPA 70E' },
        { id: 'fmcsa_fleet', label: '🚛 Cummins & Detroit Diesel Fleet Log', badge: 'FMCSA DOT' },
        { id: 'guilds', label: '🔧 ASE Master Technicians Guild', badge: 'L1 Advanced' },
        { id: 'wallet', label: '💳 Shop ROs & Flat-Rate Draws', badge: '$12,850' },
        { id: 'accountsecurity', label: '🔐 Shop Lockout & FIDO2 Auth', badge: 'FIDO2' }
      ]
    }

    if (effectiveEnclaveId === 'healthcare_medicine') {
      return [
        ...adminShortcuts,
        { id: 'vibetok_med', label: '🎥 Noctis Grand Rounds Video', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
        { id: 'desknote_med', label: '📓 DeskNote Clinical Notes', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'esi_trauma', label: '🩺 Level 1 Trauma Triage & ESI', badge: 'TNCC Ready' },
        { id: 'surgical_roster', label: '🔪 OR Schedule & Instrument Packs', badge: 'OR Suite' },
        { id: 'shifts', label: '🕒 Nurse Shift & Locum Exchange', badge: 'Hospital' },
        { id: 'hipaa_consults', label: '🏥 HIPAA Encrypted Consults', badge: 'BAA Verified' },
        { id: 'protocols', label: '📋 Critical Care ICU Protocols', badge: 'Evidence' },
        { id: 'clinical_trials', label: '📑 Clinical Trials & PubMed', badge: 'PubMed' },
        { id: 'guilds', label: '🩺 Nursing & Medical Staff Guild', badge: 'Active' },
        { id: 'wallet', label: '💳 Locum Tenens Disbursements', badge: '$14,200' },
        { id: 'accountsecurity', label: '🔐 HIPAA FIDO2 Passkeys', badge: 'Compliant' }
      ]
    }

    if (effectiveEnclaveId === 'tech_cybersecurity') {
      return [
        ...adminShortcuts,
        { id: 'aagiis_rmf', label: '🛡️ Aagiis — DoD RMF & DCSA NISP', badge: 'DoDI 8510.01', url: 'https://aagiis.com/' },
        { id: 'expedite_strike_engine', label: '🎯 EXPEDITE STRIKE™ DAST Engine', badge: '/engine', url: 'https://11-dast-security-platform.vercel.app/engine' },
        { id: 'dast_platform', label: '🌐 11-DAST Platform Landing', badge: 'Landing', url: 'https://11-dast-security-platform.vercel.app' },
        { id: 'dstrike_main', label: '⚡ DSTRIKE Main App', badge: 'dstrike.app', url: 'https://dstrike.app' },
        { id: 'dstrike_noctis', label: '🔮 DSTRIKE Prediction Desk', badge: '/noctis', url: 'https://dstrike.app/noctis' },
        { id: 'expedite_official', label: '🏛️ Expedite Consults Official', badge: 'Portal', url: 'https://www.expediteconsults.com' },
        { id: 'sphera_launchpad', label: '🚀 Sphera Production Launchpad', badge: 'Launchpad', url: 'https://sphera-portal.vercel.app' },
        { id: 'desknote_cyber', label: '📓 DeskNote Pentest Notebook', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'exploit_platform', label: '🕸️ 14-Exploitability Attack Graph', badge: 'Live Graph', url: 'https://14-exploitability-platform.vercel.app' },
        { id: 'malware_platform', label: '🔬 16-Malware Analysis Sandbox', badge: 'Live Sandbox', url: 'https://16-malware-analysis-platform.vercel.app' },
        { id: 'ransomware_platform', label: '☣️ 17-Ransomware Recovery Console', badge: 'Live Recovery', url: 'https://17-ransomware-recovery-platform.vercel.app' },
        { id: 'cloud_cspm', label: '☁️ 19-Cloud Security CSPM', badge: 'Live CSPM', url: 'https://19-cloud-security-platform.vercel.app' },
        { id: 'careerorbit_cyber', label: '🪐 CareerOrbit Cyber Passport', badge: 'Live Orbit', url: 'https://careerorbit-standalone.vercel.app' },
        { id: 'vibetok_cyber', label: '🎥 Noctis Cyber Labs', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
        { id: 'bounties', label: '🏆 High-Severity Bug Bounties', badge: '$25K-$50K' },
        { id: 'guilds', label: '🛡️ OSCP/CRTO Red Team Guild', badge: 'Classified' },
        { id: 'wallet', label: '💳 Bounty Escrow & Retainers', badge: '$38,500' },
        { id: 'accountsecurity', label: '🔐 Hardware FIDO2 / YubiKey CAC', badge: 'Strict' }
      ]
    }

    if (effectiveEnclaveId === 'law_gov_defense') {
      return [
        ...adminShortcuts,
        { id: 'aegis_rmf', label: '🛡️ Aagiis — DoD RMF & DCSA NISP', badge: 'DoDI 8510.01', url: 'https://aagiis.com/' },
        { id: 'expedite_strike_gov', label: '🎯 EXPEDITE STRIKE™ DAST Engine', badge: '/engine', url: 'https://11-dast-security-platform.vercel.app/engine' },
        { id: 'dstrike_gov', label: '⚡ DSTRIKE & Noctis Desk', badge: 'dstrike.app', url: 'https://dstrike.app/noctis' },
        { id: 'expedite_advisory', label: '🏛️ Expedite Consults Official', badge: 'Advisory', url: 'https://www.expediteconsults.com' },
        { id: 'sphera_gov', label: '🚀 Sphera Production Launchpad', badge: 'Launchpad', url: 'https://sphera-portal.vercel.app' },
        { id: 'threat_modeling', label: '📐 15-Threat Modeling Suite', badge: 'Live STRIDE', url: 'https://15-threat-modeling-platform.vercel.app' },
        { id: 'secrets_vault', label: '🔐 07-Secrets Detection Platform', badge: 'Live Secrets', url: 'https://07-secrets-platform.vercel.app' },
        { id: 'sam_gov', label: '🏛️ Federal SAM.gov RFP Feed', badge: 'SAM.gov' },
        { id: 'cmmc_audit', label: '🛡️ CMMC 2.0 Audit Workspace', badge: 'Level 3' },
        { id: 'procurement', label: '🏢 Defense Procurement', badge: '$2.4M Spend' },
        { id: 'guilds', label: '⚖️ Cleared Counsel Enclave', badge: 'TS/SCI' },
        { id: 'wallet', label: '💳 Retainers & Escrow', badge: '$45,000' },
        { id: 'accountsecurity', label: '🔐 Top Secret CAC / Passkeys', badge: 'FIDO2' }
      ]
    }

    if (effectiveEnclaveId === 'finance_accounting') {
      return [
        ...adminShortcuts,
        { id: 'dstrike_fin', label: '🔮 DSTRIKE Noctis Prediction Desk', badge: '/noctis', url: 'https://dstrike.app/noctis' },
        { id: 'desknote_fin', label: '📓 DeskNote Audit & Ledger Notes', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'gaap_ledger', label: '📑 GAAP Ledger Reconciler', badge: 'GAAP Ready' },
        { id: 'dcf_engine', label: '📈 Valuation DCF Engine', badge: 'Realtime' },
        { id: 'edgar_feed', label: '🏛️ SEC EDGAR 10-K Stream', badge: 'EDGAR Live' },
        { id: 'lbo_matrix', label: '💼 LBO & Sensitivity Matrix', badge: 'Financial' },
        { id: 'guilds', label: '📊 Fiduciary CPA Guild', badge: 'AICPA' },
        { id: 'wallet', label: '💳 Treasury & Disbursements', badge: '$124,500' },
        { id: 'accountsecurity', label: '🔐 SEC Compliant FIDO2 Auth', badge: 'FIDO2' }
      ]
    }

    if (effectiveEnclaveId === 'agriculture_natural_resources') {
      return [
        ...adminShortcuts,
        { id: 'desknote_ag', label: '📓 DeskNote Field Notebook', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'skillhands_ag', label: '🛠️ SkillHands Agronomy Hub', badge: 'Live App', url: 'https://skillhands-client.vercel.app' },
        { id: 'vibetok_ag', label: '🎥 Noctis Ag & Farming', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
        { id: 'soil_iot', label: '🌱 Soil Sensor IoT & Irrigation', badge: 'Telemetry' },
        { id: 'livestock_matrix', label: '🐄 Livestock Genetics & Feed Ratios', badge: 'Precision' },
        { id: 'aquaculture_tank', label: '🐟 Aquaculture Telemetry & DO', badge: 'Water Temp' },
        { id: 'grain_futures', label: '🌾 Chicago Board of Trade Futures', badge: 'CBOT Live' },
        { id: 'guilds', label: '🚜 American Farm Bureau Guild', badge: 'Active' },
        { id: 'wallet', label: '💳 Crop Proceeds & USDA Draws', badge: '$28,400' },
        { id: 'accountsecurity', label: '🔐 Farm IoT & FIDO2 Identity', badge: 'Secure' }
      ]
    }

    if (effectiveEnclaveId === 'personal_services_wellness') {
      return [
        ...adminShortcuts,
        { id: 'bazaar_beauty', label: '🛍️ Bazaar Grooming Market', badge: 'Live Shop', url: 'https://bazaar-standalone.vercel.app' },
        { id: 'vibetok_wellness', label: '🎥 Noctis Grooming & Fitness', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
        { id: 'desknote_client', label: '📓 DeskNote Client Formula Ledger', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'chair_booking', label: '💈 Chair & Studio Calendar', badge: 'Square Sync' },
        { id: 'strength_biomech', label: '🏋️ 1RM & Biomechanics Calc', badge: 'Kinematics' },
        { id: 'color_ratio', label: '🎨 Color Formulation Matrix', badge: 'Olaplex/Gold' },
        { id: 'guilds', label: '✂️ Master Barbers & Trainers Guild', badge: 'NSCA/Barber' },
        { id: 'wallet', label: '💳 Service Tips & Weekly Payouts', badge: '$5,920' },
        { id: 'accountsecurity', label: '🔐 Client Records Privacy FIDO2', badge: 'FIDO2' }
      ]
    }

    if (effectiveEnclaveId === 'culinary_hospitality_events') {
      return [
        ...adminShortcuts,
        { id: 'bazaar_food', label: '🛍️ Bazaar Wholesale Pantry', badge: 'Wholesale', url: 'https://bazaar-standalone.vercel.app' },
        { id: 'vibetok_culinary', label: '🎥 Noctis Culinary Masterclasses', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
        { id: 'desknote_kitchen', label: '📓 DeskNote Kitchen Prep Logs', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'beo_manager', label: '📋 Banquet Event Orders (BEO)', badge: '14 Events' },
        { id: 'food_costing', label: '🍳 Food Cost & Portion Yield Calc', badge: 'Prime Cost' },
        { id: 'haccp_log', label: '🌡️ HACCP Critical Cold-Chain Log', badge: 'FDA ServSafe' },
        { id: 'guilds', label: '🍷 ACF Master Chefs & Planners Guild', badge: 'Executive' },
        { id: 'wallet', label: '💳 Catering Deposits & Banquet Draws', badge: '$22,600' },
        { id: 'accountsecurity', label: '🔐 Venue FIDO2 Passkeys', badge: 'FIDO2' }
      ]
    }

    if (effectiveEnclaveId === 'commerce_small_business') {
      return [
        ...adminShortcuts,
        { id: 'bazaar_commerce', label: '🛍️ Bazaar Merchant Storefront', badge: 'Storefront', url: 'https://bazaar-standalone.vercel.app' },
        { id: 'desknote_crm', label: '📓 DeskNote Client CRM Ledger', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'vibetok_retail', label: '🎥 Noctis Merchant Academy', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
        { id: 'mls_feed', label: '🏡 Live MLS Property Stream', badge: 'MLS Direct' },
        { id: 'cap_rate', label: '📊 Commercial Cap Rate & NOI Calc', badge: 'Yield' },
        { id: 'pos_reconciler', label: '💳 Clover / Shopify POS Sync', badge: 'Realtime' },
        { id: 'guilds', label: '🤝 National Realtors & Merchants Guild', badge: 'NAR Member' },
        { id: 'wallet', label: '💳 Escrow Commissions & Draws', badge: '$34,750' },
        { id: 'accountsecurity', label: '🔐 Title & Wire FIDO2 Verification', badge: 'Encrypted' }
      ]
    }

    if (effectiveEnclaveId === 'creative_media_arts') {
      return [
        ...adminShortcuts,
        { id: 'vibetok_creative', label: '🎥 Noctis Creator Hub', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
        { id: 'desknote_script', label: '📓 DeskNote Storyboard & Script', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'careerorbit_creative', label: '🪐 CareerOrbit Artist Passport', badge: 'Live Orbit', url: 'https://careerorbit-standalone.vercel.app' },
        { id: 'atmos_desk', label: '🎧 Dolby Atmos Stems & Mixing Desk', badge: '7.1.4 Surround' },
        { id: 'lut_manager', label: '🎞️ ARRI / RED RAW LUT & Grade Lab', badge: 'DaVinci' },
        { id: 'call_sheets', label: '🎬 SAG-AFTRA Call Sheets & Crew', badge: 'Production' },
        { id: 'guilds', label: '🎨 Grammy & Directors Guild Circle', badge: 'ASCAP/BMI' },
        { id: 'wallet', label: '💳 Royalties & Sync Licensing', badge: '$16,800' },
        { id: 'accountsecurity', label: '🔐 Copyright & Media Passkeys', badge: 'FIDO2' }
      ]
    }

    if (effectiveEnclaveId === 'education_workforce') {
      return [
        ...adminShortcuts,
        { id: 'vibetok_edu', label: '🎥 Noctis Educational Video Hub', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
        { id: 'desknote_tutor', label: '📓 DeskNote Student Diagnostic Logs', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'careerorbit_apprentice', label: '🪐 CareerOrbit Apprenticeship Track', badge: 'Live Orbit', url: 'https://careerorbit-standalone.vercel.app' },
        { id: 'sat_act_rubric', label: '📚 SAT/ACT & Diagnostic Rubric', badge: 'College Board' },
        { id: 'apprentice_hours', label: '⏱️ OJT Apprenticeship Hours Log', badge: 'DoL Certified' },
        { id: 'curriculum_engine', label: '📝 Bloom Taxonomy Lesson Planner', badge: 'Pedagogy' },
        { id: 'guilds', label: '🎓 National Educators & Tutors Guild', badge: 'Accredited' },
        { id: 'wallet', label: '💳 Student Stipends & Tutoring Draws', badge: '$7,450' },
        { id: 'accountsecurity', label: '🔐 FERPA Compliant FIDO2 Auth', badge: 'FIDO2' }
      ]
    }

    if (effectiveEnclaveId === 'community_civic_security') {
      return [
        ...adminShortcuts,
        { id: 'desknote_civic', label: '📓 DeskNote Incident Log & Post Orders', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
        { id: 'careerorbit_vet', label: '🪐 CareerOrbit Veteran Transition Hub', badge: 'Live Orbit', url: 'https://careerorbit-standalone.vercel.app' },
        { id: 'vibetok_security', label: '🎥 Noctis Physical Security Labs', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
        { id: 'perimeter_threat', label: '🛡️ Perimeter Access & Threat Matrix', badge: 'CCTV/Access' },
        { id: 'va_navigator', label: '🎖️ VA Benefits & SkillBridge Stream', badge: 'Veterans' },
        { id: 'grant_allocations', label: '🤝 501(c)(3) Donor & Grant Ledger', badge: 'Guidestar' },
        { id: 'guilds', label: '⚔️ Veterans & First Responders Guild', badge: 'Honorary' },
        { id: 'wallet', label: '💳 Civic Grants & Security Retainers', badge: '$19,300' },
        { id: 'accountsecurity', label: '🔐 Defense / Security Passkeys', badge: 'FIDO2' }
      ]
    }

    // Default: Software Engineering & Cloud Infrastructure
    return [
      ...adminShortcuts,
      { id: 'aagiis_dev', label: '🛡️ Aagiis — DoD RMF & DCSA NISP', badge: 'DoDI 8510.01', url: 'https://aagiis.com/' },
      { id: 'expedite_strike_dev', label: '🎯 EXPEDITE STRIKE™ DAST Engine', badge: '/engine', url: 'https://11-dast-security-platform.vercel.app/engine' },
      { id: 'dstrike_dev', label: '⚡ DSTRIKE & Noctis Desk', badge: 'dstrike.app', url: 'https://dstrike.app' },
      { id: 'desknote_dev', label: '📓 DeskNote Dev Notebook', badge: 'Live App', url: 'https://desk-note-lime.vercel.app/' },
      { id: 'expedite_portal_dev', label: '🏛️ Expedite Consults Portal', badge: 'Official', url: 'https://www.expediteconsults.com' },
      { id: 'sphera_portal_dev', label: '🚀 Sphera Production Launchpad', badge: 'Launchpad', url: 'https://sphera-portal.vercel.app' },
      { id: 'sast_platform', label: '🔍 05-SAST Static Code Analyzer', badge: 'Live SAST', url: 'https://05-sast-platform.vercel.app' },
      { id: 'sca_platform', label: '📦 06-SCA AI-BOM Dependency Guard', badge: 'Live SCA', url: 'https://06-sca-platform.vercel.app' },
      { id: 'iac_platform', label: '☁️ 10-IaC Terraform Guard', badge: 'Live IaC', url: 'https://10-iac-security-platform.vercel.app' },
      { id: 'api_platform', label: '⚡ 12-API Security Shield', badge: 'Live API', url: 'https://12-api-security-platform.vercel.app' },
      { id: 'integration_bus', label: '🌐 18-Unified Integration Bus', badge: 'Live Bus', url: 'https://18-unified-integration-layer.vercel.app' },
      { id: 'careerorbit', label: '🪐 CareerOrbit Skill Passport', badge: 'Live Orbit', url: 'https://careerorbit-standalone.vercel.app' },
      { id: 'vibetok_dev', label: '🎥 Noctis Dev Masterclasses', badge: 'Live Hub', url: 'https://vibetok-learning-hub.vercel.app' },
      { id: 'labs', label: '🧪 Proof of Work Sandbox', badge: 'Sub-4ms' },
      { id: 'code', label: '🧑‍💻 ConnectLn Code Repos', badge: '3 Repos' },
      { id: 'guilds', label: '⚡ Systems Architects Guild', badge: 'Active' },
      { id: 'wallet', label: '💳 Dev Pay & Invoicing', badge: '$9,430' },
      { id: 'accountsecurity', label: '🔐 Security & Passkeys', badge: 'FIDO2' }
    ]
  }

  const allEnclaveShortcuts = getShortcutsForEnclave()

  // Items surfaced in the Settings modal (moved out of the sidebar to keep it uncluttered)
  const toSettingsItem = (s: any): SettingsShortcut => ({
    id: s.id,
    label: s.label,
    badge: s.badge,
    url: s.url,
    description: s.description,
  })
  const settingsAccountItems = allEnclaveShortcuts.filter((s: any) => SETTINGS_ACCOUNT_IDS.has(s.id)).map(toSettingsItem)
  const settingsBillingItems = allEnclaveShortcuts.filter((s: any) => SETTINGS_BILLING_IDS.has(s.id)).map(toSettingsItem)
  const settingsAdminItems = allEnclaveShortcuts.filter((s: any) => SETTINGS_ADMIN_IDS.has(s.id)).map(toSettingsItem)
  const settingsConnectedApps = allEnclaveShortcuts.filter((s: any) => !!s.url).map(toSettingsItem)

  /** Single place that knows how to open any shortcut (sidebar rows and Settings rows share it). */
  const activateShortcut = (ws: { id: string; url?: string; targetTab?: string }) => {
    if (ws.url) {
      window.open(ws.url, '_blank', 'noopener,noreferrer')
    } else if (ws.id === 'auth_gate' && onOpenAuthModal) {
      onOpenAuthModal()
    } else if (ws.id === 'inbound_bounty' && onOpenInboundBountiesModal) {
      onOpenInboundBountiesModal()
    } else if (onNavigateTab) {
      onNavigateTab(resolveSidebarTab(ws.targetTab || ws.id))
    } else {
      onViewProfile()
    }
  }

  // Build individual profession-specific tools from matchedProfession.tools + enclave shortcuts
  const { primaryShortcuts, extraShortcuts, allCustomizableShortcuts } = useMemo(() => {
    const roleTools = (matchedProfession?.tools || []).map((tool, idx) => ({
      id: `prof_tool_${matchedProfession?.id || 'role'}_${idx}`,
      label: `${tool.icon} ${tool.name}`,
      badge: tool.badge || 'Role Tool',
      description: tool.description,
      isRoleSpecific: true,
      targetTab: 'learning'
    }))

    // Merge role-specific tools at the top (after any Super Admin shortcuts), avoiding duplicates
    // Account, billing, admin and external-app shortcuts now live in the Settings modal,
    // so the sidebar only carries day-to-day workspace tools.
    const nonAdminEnclaveItems = allEnclaveShortcuts.filter((s: any) => !isSettingsOnlyShortcut(s))

    // Pick the most relevant enclave items for this specific profession
    const profKeywords = `${matchedProfession?.title || ''} ${(matchedProfession?.typicalSkills || []).join(' ')}`.toLowerCase()
    const scoredEnclaveItems = [...nonAdminEnclaveItems].sort((a, b) => {
      const aMatch = profKeywords.split(/\s+/).some(w => w.length > 3 && a.label.toLowerCase().includes(w)) ? 1 : 0
      const bMatch = profKeywords.split(/\s+/).some(w => w.length > 3 && b.label.toLowerCase().includes(w)) ? 1 : 0
      return bMatch - aMatch
    })

    const combined = [...roleTools, ...scoredEnclaveItems]

    // If user has custom pinned tool IDs, show those first
    if (pinnedIds.length > 0) {
      const pinned = combined.filter(item => pinnedIds.includes(item.id))
      const unpinned = combined.filter(item => !pinnedIds.includes(item.id))
      return {
        primaryShortcuts: pinned.length > 0 ? pinned : combined.slice(0, 6),
        extraShortcuts: pinned.length > 0 ? unpinned : combined.slice(6),
        allCustomizableShortcuts: combined
      }
    }

    // Default focused view: Top 3 high-signal tools by default so the sidebar stays calm and uncluttered
    const defaultCount = 3
    return {
      primaryShortcuts: combined.slice(0, defaultCount),
      extraShortcuts: combined.slice(defaultCount),
      allCustomizableShortcuts: combined
    }
  }, [matchedProfession, allEnclaveShortcuts, pinnedIds, isAdminUser])

  const handleSelectCustomProfession = (profId: string) => {
    setCustomProfessionId(profId)
    setPinnedIds([])
    try {
      if (profId) {
        localStorage.setItem(`${userStorageKey}_prof`, profId)
      } else {
        localStorage.removeItem(`${userStorageKey}_prof`)
      }
      localStorage.removeItem(`${userStorageKey}_pins`)
    } catch {}
  }

  const handleTogglePin = (toolId: string) => {
    setPinnedIds(prev => {
      const base = prev.length > 0 ? prev : primaryShortcuts.map(s => s.id)
      const next = base.includes(toolId)
        ? base.filter(id => id !== toolId)
        : [...base, toolId]
      try {
        localStorage.setItem(`${userStorageKey}_pins`, JSON.stringify(next))
      } catch {}
      return next
    })
  }

  // Enclave-Segregated Recent & Followed Groups
  const getRecentItemsForEnclave = () => {
    if (effectiveEnclaveId === 'trades_construction') {
      return [
        { type: 'group', name: 'Master Heavy Timber & Finish Carpenters Guild', icon: Users },
        { type: 'group', name: 'Commercial General Contractors & Superintendents', icon: Users },
        { type: 'hashtag', name: 'CarpentryCraft', icon: Hash },
        { type: 'hashtag', name: 'TimberFraming', icon: Hash },
        { type: 'hashtag', name: 'LumberMarket', icon: Hash },
        { type: 'event', name: 'International Woodworking Fair (IWF) 2026', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'automotive_mechanics') {
      return [
        { type: 'group', name: 'ASE Master Technicians & CAN-Bus Diagnosticians', icon: Users },
        { type: 'group', name: 'Heavy Diesel Fleet & 800V EV Specialist Network', icon: Users },
        { type: 'hashtag', name: 'OBD2Diagnostics', icon: Hash },
        { type: 'hashtag', name: 'DieselFleetTech', icon: Hash },
        { type: 'hashtag', name: 'EVHighVoltage', icon: Hash },
        { type: 'event', name: 'Heavy Duty Aftermarket Week (HDAW) 2026', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'healthcare_medicine') {
      return [
        { type: 'group', name: 'Emergency & Critical Care Trauma Nurses (CCRN/TNCC)', icon: Users },
        { type: 'group', name: 'American College of Surgeons & Interventionalists', icon: Users },
        { type: 'hashtag', name: 'TraumaNursing', icon: Hash },
        { type: 'hashtag', name: 'OrthopedicSurgery', icon: Hash },
        { type: 'hashtag', name: 'ClinicalTrials', icon: Hash },
        { type: 'event', name: 'Emergency Nurses Association (ENA) Annual 2026', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'tech_cybersecurity') {
      return [
        { type: 'group', name: 'Offensive Security (OSCP/CRTO) Red Team Guild', icon: Users },
        { type: 'group', name: 'Critical Infrastructure SCADA/ICS Cyber Defense', icon: Users },
        { type: 'hashtag', name: 'RedTeaming', icon: Hash },
        { type: 'hashtag', name: 'OTSecurity', icon: Hash },
        { type: 'hashtag', name: 'MalwareAnalysis', icon: Hash },
        { type: 'event', name: 'DEF CON 34 & Black Hat USA 2026', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'law_gov_defense') {
      return [
        { type: 'group', name: 'Cleared Defense Contractors & CMMC Leaders', icon: Users },
        { type: 'group', name: 'Corporate Counsel & Federal Bar Association', icon: Users },
        { type: 'hashtag', name: 'DefenseIntelligence', icon: Hash },
        { type: 'hashtag', name: 'CMMC', icon: Hash },
        { type: 'event', name: 'DoD SAM.gov Defense Contracting Summit', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'finance_accounting') {
      return [
        { type: 'group', name: 'AICPA Corporate Controllers & CPAs', icon: Users },
        { type: 'group', name: 'Private Equity & Valuation Modeling Circle', icon: Users },
        { type: 'hashtag', name: 'GAAPAudits', icon: Hash },
        { type: 'hashtag', name: 'PrivateEquity', icon: Hash },
        { type: 'event', name: 'Global CFO & Treasury Conference 2026', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'agriculture_natural_resources') {
      return [
        { type: 'group', name: 'Regenerative Agriculture & Precision Farming Network', icon: Users },
        { type: 'group', name: 'Commercial Apiary & Honey Producers Guild', icon: Users },
        { type: 'hashtag', name: 'PrecisionFarming', icon: Hash },
        { type: 'hashtag', name: 'SoilHealth', icon: Hash },
        { type: 'hashtag', name: 'Aquaculture', icon: Hash },
        { type: 'event', name: 'Commodity Classic & World Ag Expo 2026', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'personal_services_wellness') {
      return [
        { type: 'group', name: 'Master Barber Alliance & Textured Hair Artists', icon: Users },
        { type: 'group', name: 'NSCA Strength Coaches & Sports Kinesiologists', icon: Users },
        { type: 'hashtag', name: 'MasterBarber', icon: Hash },
        { type: 'hashtag', name: 'FitnessCoaching', icon: Hash },
        { type: 'hashtag', name: 'Cosmetology', icon: Hash },
        { type: 'event', name: 'International Salon & Spa Expo 2026', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'culinary_hospitality_events') {
      return [
        { type: 'group', name: 'Executive Chefs & Catering Operations Directors', icon: Users },
        { type: 'group', name: 'Luxury Wedding Service & Hospitality Guild', icon: Users },
        { type: 'hashtag', name: 'CateringLogistics', icon: Hash },
        { type: 'hashtag', name: 'HospitalityLeadership', icon: Hash },
        { type: 'hashtag', name: 'CulinaryArts', icon: Hash },
        { type: 'event', name: 'National Restaurant Association (NRA) Show 2026', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'commerce_small_business') {
      return [
        { type: 'group', name: 'National Association of Realtors (NAR) Commercial Circle', icon: Users },
        { type: 'group', name: 'Independent Boutique Retailers & Merchants Coalition', icon: Users },
        { type: 'hashtag', name: 'CommercialRealEstate', icon: Hash },
        { type: 'hashtag', name: 'RetailCommerce', icon: Hash },
        { type: 'hashtag', name: 'SmallBusinessGrowth', icon: Hash },
        { type: 'event', name: 'National Retail Federation (NRF) Big Show 2026', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'creative_media_arts') {
      return [
        { type: 'group', name: 'Audio Engineering Society (AES) & Record Producers', icon: Users },
        { type: 'group', name: 'American Society of Cinematographers & Visual Artists', icon: Users },
        { type: 'hashtag', name: 'MusicProduction', icon: Hash },
        { type: 'hashtag', name: 'Cinematography', icon: Hash },
        { type: 'hashtag', name: 'CreativeDesign', icon: Hash },
        { type: 'event', name: 'NAB Show & NAMM Music Convention 2026', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'education_workforce') {
      return [
        { type: 'group', name: 'National Tutoring Association & STEM Mentors', icon: Users },
        { type: 'group', name: 'Vocational Trade School Educators & OJT Coordinators', icon: Users },
        { type: 'hashtag', name: 'VocationalTraining', icon: Hash },
        { type: 'hashtag', name: 'WorkforceDevelopment', icon: Hash },
        { type: 'hashtag', name: 'STEMMentorship', icon: Hash },
        { type: 'event', name: 'ACTE CareerTech Vision Conference 2026', icon: Calendar }
      ]
    }

    if (effectiveEnclaveId === 'community_civic_security') {
      return [
        { type: 'group', name: 'Military Veterans in Corporate Leadership (VFW/SVA)', icon: Users },
        { type: 'group', name: 'ASIS Physical Security & Asset Protection Professionals', icon: Users },
        { type: 'hashtag', name: 'VeteranMentorship', icon: Hash },
        { type: 'hashtag', name: 'AssetProtection', icon: Hash },
        { type: 'hashtag', name: 'CivicAction', icon: Hash },
        { type: 'event', name: 'Global Security Exchange (GSX) & Veterans Gala 2026', icon: Calendar }
      ]
    }

    return [
      { type: 'group', name: 'AI & Zero Trust Cybersecurity Architects', icon: Users },
      { type: 'group', name: 'Next.js & React Core Engineering', icon: Users },
      { type: 'hashtag', name: 'CloudSecurity', icon: Hash },
      { type: 'hashtag', name: 'AgenticAI', icon: Hash },
      { type: 'event', name: 'Global Enterprise Cloud Summit 2026', icon: Calendar }
    ]
  }

  const recentItems = getRecentItemsForEnclave()
  const visibleShortcuts = isAllToolsExpanded
    ? [...primaryShortcuts, ...extraShortcuts]
    : primaryShortcuts

  const filteredProfessionsForPicker = useMemo(() => {
    const q = professionFilterQuery.trim().toLowerCase()
    const enclaveProfs = ALL_PROFESSIONS.filter(p => p.enclaveId === effectiveEnclaveId)
    if (!q) return enclaveProfs
    return ALL_PROFESSIONS.filter(
      p =>
        p.title.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.typicalSkills.some(s => s.toLowerCase().includes(q))
    ).slice(0, 25)
  }, [professionFilterQuery, effectiveEnclaveId])

  return (
    <aside className="space-y-3">
      {/* Profile & Personal Command Center Card */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        {/* Cover Banner */}
        <div className="relative h-10 md:h-16 w-full bg-gradient-to-r from-[#0A66C2] via-sky-600 to-indigo-700">
          {user.coverImage && (
            <img
              src={user.coverImage}
              alt="Cover"
              className="h-full w-full object-cover opacity-60"
            />
          )}
        </div>

        {/* Avatar & User Details — LinkedIn Left-Aligned Identity Layout & Typography */}
        <div className="relative px-3.5 md:px-4 pb-3 md:pb-3.5 pt-0 text-left">
          <div className="-mt-6 md:-mt-9 mb-2 md:mb-2.5 flex items-end justify-between gap-2">
            <div
              onClick={onViewProfile}
              className={`relative h-12 w-12 md:h-[72px] md:w-[72px] shrink-0 cursor-pointer rounded-full bg-white shadow-sm transition-transform hover:scale-[1.02] ${
                availabilityStatus.startsWith('#TEAMING')
                  ? 'ring-3 ring-amber-500 border-2 border-white dark:border-zinc-900'
                  : availabilityStatus.startsWith('#MENTOR')
                  ? 'ring-3 ring-indigo-500 border-2 border-white dark:border-zinc-900'
                  : availabilityStatus.startsWith('#READY')
                  ? 'ring-3 ring-emerald-600 border-2 border-white dark:border-zinc-900'
                  : 'ring-2 ring-zinc-500 border-2 border-white dark:border-zinc-900'
              }`}
            >
              <img
                src={
                  user.avatar ||
                  generatePersonalSignatureAvatar({
                    name: user.name || "ConnectLn Member",
                    email: (user as any)?.email || "",
                    professionEnclave: user.professionEnclave,
                  })
                }
                alt={user.name}
                className="h-full w-full rounded-full object-cover"
              />
              <span
                title={`${user.name} · Online`}
                className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full flex items-center justify-center"
              >
                <span className="relative h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-zinc-900 online-dot-blink" />
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onViewProfile}
                className="md:hidden rounded-full border border-[#0A66C2]/30 bg-sky-50/90 dark:bg-sky-950/50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#0A66C2] dark:text-sky-300 leading-4 cursor-pointer"
              >
                View Profile
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  cycleAvailabilityStatus()
                }}
                title={`${availabilityStatus} — Click to switch (#READY, #TEAMING, #MENTOR, #FOCUSED)`}
                style={{
                  backgroundColor: availabilityStatus.startsWith('#FOCUSED')
                    ? '#3F3F46'
                    : availabilityStatus.startsWith('#TEAMING')
                    ? '#D97706'
                    : availabilityStatus.startsWith('#MENTOR')
                    ? '#4F46E5'
                    : '#057642',
                  color: '#FFFFFF',
                  fontWeight: 700,
                }}
                className="rounded-full px-2.5 py-0.5 text-[10.5px] leading-4 shadow-2xs transition-opacity hover:opacity-95 cursor-pointer"
              >
                {availabilityStatus.split(' · ')[0]}
              </button>
            </div>
          </div>

          <div className="block w-full text-left">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onViewProfile}
                className="group inline-flex items-center gap-1.5 text-left focus:outline-none cursor-pointer min-w-0"
              >
                <h2 className="font-semibold text-[#191919] text-[18px] leading-[1.25] group-hover:underline dark:text-zinc-100 truncate">
                  {user.name}
                </h2>
                <ShieldCheck className="h-4 w-4 text-[#666666] dark:text-zinc-300 shrink-0" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  void playHumanVoiceTag({
                    userName: user.name || 'Kwesi Asiedu',
                    userHeadline: user.headline,
                  })
                }}
                className="h-5 w-5 rounded-full hover:bg-blue-50 dark:hover:bg-blue-950/60 inline-flex items-center justify-center text-[#0A66C2] dark:text-sky-400 transition-colors cursor-pointer shrink-0"
                title={`VOICE-TAG (Human Voice) — Hear ${user.name}'s name pronunciation`}
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={isRecordingVoiceTag}
                onClick={async (e) => {
                  e.stopPropagation()
                  setIsRecordingVoiceTag(true)
                  await recordRealHumanVoiceTag(user.name || 'Kwesi Asiedu', 4000)
                  setIsRecordingVoiceTag(false)
                }}
                className={`h-5 w-5 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isRecordingVoiceTag
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                }`}
                title={
                  isRecordingVoiceTag
                    ? 'Recording your real voice now (4s)...'
                    : 'Record your own real human voice (4s)'
                }
              >
                <Mic className="h-3 w-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={onViewProfile}
              className="block w-full text-left focus:outline-none cursor-pointer"
            >
              <p
                style={{ fontWeight: 400 }}
                className="mt-1 text-[12px] text-[#191919] leading-[1.35] line-clamp-2 dark:text-zinc-200"
              >
                {user.headline}
              </p>
              {user.location && (
                <p
                  style={{ fontWeight: 400 }}
                  className="mt-1 text-[12px] text-[#666666] leading-[1.33] truncate dark:text-zinc-400"
                >
                  {user.location}
                </p>
              )}
            </button>
          </div>

          {/* Ultra-Clean 1-Line Role & Matching Jobs Row */}
          <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 text-[11.5px]">
            <button
              type="button"
              onClick={onViewProfile}
              className="font-semibold text-[#191919] dark:text-zinc-200 hover:underline flex items-center gap-1 truncate cursor-pointer"
              title={displayProfessionTitle}
            >
              <span className="shrink-0">{enclaveInfo?.icon || '🔨'}</span>
              <span className="truncate">{displayProfessionTitle}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab && onNavigateTab('jobs')}
              className="font-semibold text-[#0A66C2] dark:text-sky-400 hover:underline shrink-0 cursor-pointer"
            >
              Jobs →
            </button>
          </div>
        </div>

        {/* LinkedIn-Style Analytics Rows (12px Semibold Label on Left, Accent Count on Right) */}
        {(() => {
          const sidebarAnalytics = getProfileTailoredAnalytics(user)
          const strength = isAdminUser
            ? Math.min(100, Math.max(92, user.profileStrength || computeProfileStrength(user)))
            : Math.min(100, user.profileStrength && user.profileStrength > 0 ? user.profileStrength : computeProfileStrength(user))
          return (
            <div
              className={`${
                isMobileProfileToolsOpen ? "block" : "hidden md:block"
              } border-t border-zinc-200/80 dark:border-zinc-800/80 px-4 py-2.5 space-y-1.5`}
            >
              <button
                type="button"
                onClick={() => onOpenAnalytics ? onOpenAnalytics('viewers') : onViewProfile()}
                className="flex w-full items-center justify-between py-0.5 text-[12px] hover:underline cursor-pointer"
                title="SPOTLIGHT — People who visited your profile"
              >
                <span className="font-semibold text-[#666666] dark:text-zinc-400">
                  SPOTLIGHT · Profile Visitors
                </span>
                <span className="font-semibold text-[#0A66C2] dark:text-sky-400">
                  {sidebarAnalytics.effectiveProfileViews.toLocaleString()}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAnalytics ? onOpenAnalytics('reach') : onViewProfile()}
                className="flex w-full items-center justify-between py-0.5 text-[12px] hover:underline cursor-pointer"
                title="SPARK — Story & Post Reach"
              >
                <span className="font-semibold text-[#666666] dark:text-zinc-400">
                  SPARK · Story &amp; Post Reach
                </span>
                <span className="font-semibold text-[#0A66C2] dark:text-sky-400">
                  {sidebarAnalytics.effectiveTotalReach.toLocaleString()}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAnalytics ? onOpenAnalytics('discoveries') : onViewProfile()}
                className="flex w-full items-center justify-between py-0.5 text-[12px] hover:underline cursor-pointer"
                title="CIRCLE — Times you appeared in member searches"
              >
                <span className="font-semibold text-[#666666] dark:text-zinc-400">
                  CIRCLE · Search Matches
                </span>
                <span className="font-semibold text-[#0A66C2] dark:text-sky-400">
                  {sidebarAnalytics.effectiveDiscoveries.toLocaleString()}
                </span>
              </button>

              <div
                onClick={() => onNavigateTab && onNavigateTab('missions')}
                className="flex items-center justify-between gap-2 pt-1 cursor-pointer group"
                title="View Career Progression & Profile Strength"
              >
                <div className="flex-1 h-1.5 rounded-full bg-zinc-200/80 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0A66C2] transition-all duration-500"
                    style={{ width: `${strength}%` }}
                  />
                </div>
                <span className="text-[12px] font-semibold text-[#666666] dark:text-zinc-400 group-hover:text-[#191919] shrink-0">
                  {strength}%
                </span>
              </div>
            </div>
          )
        })()}

        {/* Mobile-Only Compact Toggle for Command Center & Recent/Followed so Profile Card fits cleanly above the feed */}
        <button
          type="button"
          onClick={() => setIsMobileProfileToolsOpen((prev) => !prev)}
          className="md:hidden flex w-full items-center justify-between border-t border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/60 px-4 py-2 text-[11.5px] font-bold text-[#0A66C2] dark:text-sky-400 cursor-pointer"
        >
          <span>
            {isMobileProfileToolsOpen
              ? "Hide Command Tools & Recent"
              : `Command Tools (${extraShortcuts.length + primaryShortcuts.length}) & Recent`}
          </span>
          {isMobileProfileToolsOpen ? (
            <ChevronUp className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" />
          )}
        </button>

        {/* Streamlined Workspace Shortcuts (Top 3 + Expandable Drawer) */}
        <div
          className={`${
            isMobileProfileToolsOpen ? "block" : "hidden md:block"
          } border-t border-zinc-100 p-2.5 text-xs dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-900/40 space-y-1.5`}
        >
          <div className="flex items-center justify-between gap-1 px-1">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
              {t("personal_command_center", "Command Center")}
            </span>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="rounded-md p-1 text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                title="Settings: account, connected apps, billing & payouts"
                aria-label="Settings"
              >
                <SettingsGearIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsCustomizingCenter(!isCustomizingCenter)}
                className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
                  isCustomizingCenter
                    ? "bg-[#0A66C2] text-white"
                    : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
                title="Customize shortcuts for your profession"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>{isCustomizingCenter ? "Done" : "Edit"}</span>
              </button>
            </div>
          </div>

          {/* Inline Profession & Tool Pin Customizer Drawer */}
          {isCustomizingCenter && (
            <div className="mx-1 rounded-xl border border-[#0A66C2]/30 bg-white dark:bg-zinc-900 p-2.5 space-y-2.5 shadow-sm">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  1. Tailor to Your Exact Profession
                </label>
                <input
                  type="text"
                  value={professionFilterQuery}
                  onChange={(e) => setProfessionFilterQuery(e.target.value)}
                  placeholder="Search 170+ professions (e.g. Nurse, Electrician, IAM, CPA)..."
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2 py-1 text-[11px] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#0A66C2]"
                />
                <select
                  value={matchedProfession?.id || ""}
                  onChange={(e) => handleSelectCustomProfession(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-1 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-[#0A66C2]"
                >
                  {filteredProfessionsForPicker.map((prof) => (
                    <option key={prof.id} value={prof.id}>
                      {prof.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    2. Pin Your Top Tools
                  </label>
                  {pinnedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPinnedIds([])
                        try { localStorage.removeItem(`${userStorageKey}_pins`) } catch {}
                      }}
                      className="text-[10px] font-semibold text-[#0A66C2] hover:underline cursor-pointer"
                    >
                      Reset Default
                    </button>
                  )}
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                  {allCustomizableShortcuts.map((item) => {
                    const activeSet = pinnedIds.length > 0 ? pinnedIds : primaryShortcuts.map(s => s.id)
                    const isPinned = activeSet.includes(item.id)
                    return (
                      <button
                        key={item.id + item.label}
                        type="button"
                        onClick={() => handleTogglePin(item.id)}
                        className={`flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-[11px] border transition-colors cursor-pointer ${
                          isPinned
                            ? "border-[#0A66C2]/40 bg-blue-50/60 dark:bg-blue-950/30 text-zinc-900 dark:text-zinc-100 font-semibold"
                            : "border-zinc-200/60 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                        }`}
                      >
                        <span className="truncate pr-2">{item.label}</span>
                        <span className="shrink-0 flex items-center gap-1 text-[9px] font-bold">
                          {isPinned ? (
                            <span className="text-[#0A66C2] dark:text-sky-400 flex items-center gap-0.5">
                              <Check className="h-3 w-3" /> Pinned
                            </span>
                          ) : (
                            <span className="text-zinc-400">+ Pin</span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Focused Role-Specific Shortcuts List */}
          <div className="space-y-0.5">
            {visibleShortcuts.map((ws: any) => (
              <button
                key={ws.id + ws.label}
                onClick={() => activateShortcut(ws)}
                title={ws.description || ws.label}
                className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs text-zinc-700 hover:bg-white hover:shadow-xs dark:text-zinc-300 dark:hover:bg-zinc-800 transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="font-semibold truncate group-hover:text-[#0A66C2]">{ws.label}</span>
                </div>
                {ws.url ? (
                  <ExternalLink className="h-3 w-3 text-zinc-400 group-hover:text-[#0A66C2] shrink-0" />
                ) : (
                  <span className="text-[11px] text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">→</span>
                )}
              </button>
            ))}
          </div>

          {/* Expand / Collapse Extra Enclave Tools Toggle */}
          {extraShortcuts.length > 0 && (
            <button
              type="button"
              onClick={() => setIsAllToolsExpanded(!isAllToolsExpanded)}
              className="mt-1 flex w-full items-center justify-center gap-1 rounded-lg py-1 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-[#0A66C2] transition-colors cursor-pointer"
            >
              {isAllToolsExpanded ? (
                <>
                  <span>Show Less</span>
                  <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  <span>View all tools ({extraShortcuts.length + primaryShortcuts.length})</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Discover & Recent Groups */}
      <div
        className={`${
          isMobileProfileToolsOpen ? "block" : "hidden md:block"
        } md:sticky md:top-18 rounded-xl border border-zinc-200 bg-white p-3 shadow-xs dark:border-zinc-800 dark:bg-zinc-900`}
      >
        <div className="flex items-center justify-between pb-1.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {t("recent_followed", "Recent & Followed")}
          </p>
          <button
            onClick={() => setIsRecentExpanded(!isRecentExpanded)}
            className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
          >
            {isRecentExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {isRecentExpanded && (
          <div className="space-y-0.5 text-xs">
            {recentItems.slice(0, 4).map((item, idx) => {
              const Icon = item.icon
              return (
                <button
                  key={idx}
                  onClick={() => onSelectTag && onSelectTag(item.name)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <Icon className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                  <span className="truncate">{item.name}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {isSettingsOpen && (
        <SettingsModal
          open={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          user={user}
          isAdmin={isAdminUser}
          connectedApps={settingsConnectedApps}
          accountItems={settingsAccountItems}
          billingItems={settingsBillingItems}
          adminItems={settingsAdminItems}
          onActivate={activateShortcut}
          onOpenIDModal={onOpenIDModal}
        />
      )}
    </aside>
  )
}
