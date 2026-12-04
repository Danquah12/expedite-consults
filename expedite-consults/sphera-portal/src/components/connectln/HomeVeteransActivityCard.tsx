"use client"

import React, { useState } from "react"
import {
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Flag,
  Handshake,
  Shield,
  Sparkles,
  Users,
} from "lucide-react"
import {
  HOME_VETERAN_EVENTS,
  QUICK_MOS_CROSSWALKS,
} from "@/lib/connectln-veterans-home-feed"

interface HomeVeteransActivityCardProps {
  onOpenVeteransHub: () => void
  onFilterToVeteransFeed: () => void
}

type VetHomeTab = "events" | "mos" | "sdvosb" | "benefits"

export function HomeVeteransActivityCard({
  onOpenVeteransHub,
  onFilterToVeteransFeed,
}: HomeVeteransActivityCardProps) {
  const [activeTab, setActiveTab] = useState<VetHomeTab>("events")
  const [rsvpedIds, setRsvpedIds] = useState<Record<string, boolean>>({})

  const toggleRsvp = (id: string) => {
    setRsvpedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <section
      data-testid="home-veterans-activity-card"
      className="rounded-xl border border-emerald-700/35 dark:border-emerald-600/40 bg-gradient-to-br from-[#071a14] via-[#0b231c] to-[#0a1822] text-emerald-50 shadow-sm overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-lg shrink-0">
            🎖️
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-extrabold tracking-tight text-white">
                Veterans &amp; Military Transition Hub
              </h3>
              <span className="rounded-full bg-amber-400/15 border border-amber-400/40 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                DoD SkillBridge · SDVOSB · VetFran
              </span>
            </div>
            <p className="text-[11px] text-emerald-200/80">
              Live Veteran events, instant MOS/AFSC crosswalks, cleared hiring &amp; Veteran-Owned teaming.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="home-veterans-filter-btn"
            onClick={onFilterToVeteransFeed}
            className="rounded-full border border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1 text-[11px] font-bold text-emerald-100 transition-colors cursor-pointer"
          >
            Veterans Feed
          </button>
          <button
            type="button"
            data-testid="home-veterans-hub-btn"
            onClick={onOpenVeteransHub}
            className="inline-flex items-center gap-1 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 px-3 py-1 text-[11px] font-extrabold transition-colors cursor-pointer"
          >
            <span>Open Full Hub</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Sub-Tabs */}
      <div className="px-4 py-2 bg-black/25 border-b border-white/10 flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "events", label: "🎖️ Live Activities (4)" },
            { id: "mos", label: "🔄 MOS / AFSC Translator" },
            { id: "sdvosb", label: "🦅 SDVOSB & VetFran" },
            { id: "benefits", label: "🏛️ GI Bill & COOL" },
          ] as Array<{ id: VetHomeTab; label: string }>
        ).map((tab) => {
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition-colors cursor-pointer ${
                active
                  ? "bg-amber-400/20 text-amber-200 border-amber-400/60"
                  : "bg-white/[0.04] text-emerald-100/80 border-white/10 hover:bg-white/10"
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      <div className="p-3.5">
        {activeTab === "events" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {HOME_VETERAN_EVENTS.map((evt) => {
              const joined = Boolean(rsvpedIds[evt.id])
              return (
                <div
                  key={evt.id}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-3 flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-400/35 px-2 py-0.5 font-bold text-emerald-200">
                        {evt.category}
                      </span>
                      <span className="text-amber-300 font-semibold flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {evt.dateLabel}
                      </span>
                    </div>
                    <h4 className="text-xs font-extrabold text-white leading-snug">
                      {evt.title}
                    </h4>
                    <p className="text-[11px] text-emerald-100/80 leading-relaxed">
                      {evt.highlight}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10 text-[10.5px]">
                    <span className="text-emerald-200/75 flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {evt.attendees + (joined ? 1 : 0)} attending
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleRsvp(evt.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold transition-colors cursor-pointer ${
                        joined
                          ? "bg-emerald-500 text-zinc-950"
                          : "bg-white/10 hover:bg-amber-400 hover:text-zinc-950 text-white"
                      }`}
                    >
                      {joined ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          <span>RSVP&apos;d</span>
                        </>
                      ) : (
                        <span>Join Activity</span>
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {activeTab === "mos" && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {QUICK_MOS_CROSSWALKS.map((item) => (
                <div
                  key={item.code}
                  className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10.5px] font-extrabold text-amber-300">
                      {item.code}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-300">
                      {item.salaryRange}
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-white leading-snug">
                    {item.civilianRole}
                  </p>
                  <p className="text-[10px] text-emerald-200/75">
                    {item.militaryTitle} · {item.funding}
                  </p>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onOpenVeteransHub}
                className="text-[11px] font-bold text-amber-300 hover:underline cursor-pointer"
              >
                Launch Full AI Military Skills Translator &amp; Resume Crosswalk →
              </button>
            </div>
          </div>
        )}

        {activeTab === "sdvosb" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 font-extrabold text-amber-200">
                <Award className="h-4 w-4 text-amber-300" />
                <span>SBA VetCert SDVOSB / VOSB Set-Asides</span>
              </div>
              <p className="text-[11px] text-emerald-100/85 leading-relaxed">
                FAR Part 19.14 sole-source awards up to $5M (services) and $8.5M (manufacturing), plus VA Vets First priority contracting across Cyber, Facilities, MEP &amp; Healthcare IT.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 font-extrabold text-emerald-200">
                <Handshake className="h-4 w-4 text-emerald-300" />
                <span>IFA VetFran Franchise Incentives</span>
              </div>
              <p className="text-[11px] text-emerald-100/85 leading-relaxed">
                10%–50% franchise fee waivers across 650+ veteran-friendly brands paired with SBA 7(a) Veteran Advantage financing and mentorship.
              </p>
            </div>
          </div>
        )}

        {activeTab === "benefits" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            {[
              {
                title: "DoD SkillBridge (180 Days)",
                desc: "Command-approved paid industry fellowships during your final 180 days of active duty.",
              },
              {
                title: "DoD COOL & GI Bill Vouchers",
                desc: "Covers CISSP, PMP, AWS, FAA A&P, OSHA 30, NEC Master Electrician & commercial trade licenses.",
              },
              {
                title: "VA VR&E (Ch. 31) & 10-Pt Pref",
                desc: "Vocational rehabilitation, tool kits, tuition support & USAJOBS 5/10-point federal preference.",
              },
            ].map((b) => (
              <div
                key={b.title}
                className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5 space-y-1"
              >
                <p className="font-extrabold text-amber-300">{b.title}</p>
                <p className="text-emerald-100/80 leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
