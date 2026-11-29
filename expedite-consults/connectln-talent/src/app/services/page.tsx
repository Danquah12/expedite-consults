import React from "react";
import Link from "next/link";
import {
  Code2,
  Award,
  Scale,
  Calculator,
  CheckCircle2,
  ArrowRight,
  Clock,
  ShieldCheck,
} from "lucide-react";

const PRACTICES = [
  {
    id: "tech-staffing",
    badge: "Practice 01",
    title: "Tech & Lateral Staffing",
    subtitle: "Senior IC to Principal Engineering Hiring Across US & Global Hubs",
    description:
      "Sourcing, screening, and closing senior software engineers, staff architects, and product leaders across North America, Europe, and remote hubs.",
    icon: Code2,
    deliverables: [
      "Technical calibration & system-design pre-vetting by domain architects",
      "RSU refresher, sign-on bonus & competing-offer closing strategy",
      "14-day shortlist SLA for San Francisco, New York, Austin, Seattle, London & Remote roles",
      "90-day replacement assurance on every lateral placement",
    ],
  },
  {
    id: "executive-search",
    badge: "Practice 02",
    title: "Retained Executive Search",
    subtitle: "Confidential C-Suite & Global Technology Leadership",
    description:
      "Confidential C-suite recruitment (CTO, VP Eng, CHRO, CFO) conducted directly by managing partners with rigorous executive vetting.",
    icon: Award,
    deliverables: [
      "Direct managing-partner headhunting & discreet market mapping",
      "Structured leadership competency & 360-degree executive referencing",
      "USD base + RSU / option equity benchmarking for Series A–D & public companies",
      "Dedicated executive onboarding check-ins through the first 180 days",
    ],
  },
  {
    id: "employment-advisory",
    badge: "Practice 03",
    title: "Employment Law & Compliance Advisory",
    subtitle: "End-to-End US Federal, State & Global Workforce Governance",
    description:
      "Actionable guidance on FLSA, EEOC, WARN Act, GDPR/CCPA workforce privacy, and multi-jurisdiction global employment compliance.",
    icon: Scale,
    deliverables: [
      "FLSA exempt/non-exempt classification & multi-state wage-and-hour audits",
      "EEOC EEO-1 reporting, state anti-harassment training & WARN Act readiness",
      "401(k) / ERISA fiduciary governance & employee handbook localization",
      "GDPR & CCPA employee data privacy notices, DPAs & DSAR workflows",
    ],
  },
  {
    id: "payroll-equity-ops",
    badge: "Practice 04",
    title: "Global Payroll & Equity Operations",
    subtitle: "USD + RSU Compensation Architecture & EOR Scaling Systems",
    description:
      "Structuring competitive USD base + RSU/option packages, EOR global hiring, and repeatable onboarding systems for scaling teams.",
    icon: Calculator,
    deliverables: [
      "Multi-state US payroll tax nexus registration & W-2/1099 audit readiness",
      "ISO, NSO & RSU equity grant design, 409A coordination & refresh modeling",
      "Employer of Record (EOR) entity setup across UK, EU, Canada & APAC",
      "Repeatable onboarding, HRIS implementation & offboarding SOPs",
    ],
  },
];

export default function ServicesPage() {
  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-20">
      {/* Banner */}
      <section className="bg-[#0A1324] text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
            OUR SERVICES · ADVISORY PRACTICES
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight">
            Focused Recruitment &amp; Global HR Consulting
          </h1>
          <p className="mt-3 text-base text-slate-300 max-w-2xl leading-relaxed">
            Focused recruitment and HR consulting services tailored for US &amp; global high-growth
            enterprises—from Principal Architect searches to multi-jurisdiction FLSA, ERISA, and
            GDPR/CCPA workforce compliance.
          </p>
        </div>
      </section>

      {/* Detailed Practice Cards */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10 space-y-7">
        {PRACTICES.map((practice) => {
          const Icon = practice.icon;
          return (
            <div
              key={practice.id}
              className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-9 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-[#0284C7] ring-1 ring-sky-100">
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="text-xs font-extrabold uppercase tracking-widest text-[#0284C7]">
                    {practice.badge}
                  </span>
                </div>
                <h2 className="text-2xl font-extrabold text-[#0A1324]">{practice.title}</h2>
                <p className="text-sm font-semibold text-slate-500">{practice.subtitle}</p>
                <p className="text-sm text-slate-600 leading-relaxed pt-1">
                  {practice.description}
                </p>
              </div>

              <div className="lg:col-span-7 rounded-xl bg-slate-50 border border-slate-200 p-6 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Key Advisory Deliverables
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {practice.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </section>

      {/* Engagement SLA Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-12">
        <div className="rounded-2xl bg-[#0D1B30] text-white p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <Clock className="h-6 w-6 text-[#38BDF8]" />
              <div>
                <p className="text-sm font-bold">14-Day Shortlist SLA</p>
                <p className="text-xs text-slate-300">For lateral tech mandates</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-emerald-400" />
              <div>
                <p className="text-sm font-bold">100% Multi-Jurisdiction Coverage</p>
                <p className="text-xs text-slate-300">FLSA, EEOC, ERISA, EOR &amp; GDPR/CCPA</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/employer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2B95D6] px-5 py-3 text-sm font-bold text-white hover:bg-[#0284C7] transition-colors"
            >
              Open Employer Console
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/hr-audit"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Run Compliance Audit
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
