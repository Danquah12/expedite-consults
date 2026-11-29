import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Code2,
  Award,
  Scale,
  Calculator,
  CheckCircle2,
  Building2,
  Cpu,
  Landmark,
  HeartPulse,
  Globe2,
} from "lucide-react";
import { fetchLiveUsJobs } from "@/lib/live-us-jobs";
import { readStore } from "@/lib/storage";
import FeaturedJobsGrid from "@/components/FeaturedJobsGrid";
import { ExecutiveHeroGraphic, ComplianceShieldSvg } from "@/components/HeroGraphics";

export const dynamic = "force-dynamic";

const CORE_SERVICES = [
  {
    title: "Tech & Lateral Staffing",
    description:
      "Sourcing, screening, and closing senior software engineers, staff architects, and product leaders across North America, Europe, and remote hubs.",
    icon: Code2,
  },
  {
    title: "Retained Executive Search",
    description:
      "Confidential C-suite recruitment (CTO, VP Eng, CHRO, CFO) conducted directly by managing partners with rigorous executive vetting.",
    icon: Award,
  },
  {
    title: "Employment Law & Compliance Advisory",
    description:
      "Actionable guidance on FLSA, EEOC, WARN Act, GDPR/CCPA workforce privacy, and multi-jurisdiction global employment compliance.",
    icon: Scale,
  },
  {
    title: "Global Payroll & Equity Operations",
    description:
      "Structuring competitive USD base + RSU/option packages, EOR global hiring, and repeatable onboarding systems for scaling teams.",
    icon: Calculator,
  },
];

const CLIENT_INDUSTRIES = [
  {
    name: "FinTech & Payments",
    detail: "Real-time clearing rails, institutional treasury & regulatory tech",
    icon: Landmark,
  },
  {
    name: "Enterprise SaaS & Cloud",
    detail: "B2B product engineering, SRE/FinOps & global GTM leadership",
    icon: Building2,
  },
  {
    name: "AI & DeepTech",
    detail: "Applied GenAI, data science directors & foundational ML teams",
    icon: Cpu,
  },
  {
    name: "Healthtech & Biotech",
    detail: "HIPAA-aligned operations, clinical platforms & people compliance",
    icon: HeartPulse,
  },
  {
    name: "Global Distributed Enterprises",
    detail: "Cross-border US/UK/EU expansion, EOR setup & CHRO mandates",
    icon: Globe2,
  },
];

export default async function HomePage() {
  const [liveFeed, store] = await Promise.all([
    fetchLiveUsJobs(),
    Promise.resolve(readStore()),
  ]);
  const directJobs = store.jobs
    .filter((j) => j.status === "Active")
    .map((j) => ({ ...j, source: j.source || "Employer Direct" }));
  const featuredJobs = [...directJobs, ...liveFeed.jobs].slice(0, 6);

  return (
    <div>
      {/* Midnight Executive Navy Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0A1324] via-[#0D1B30] to-[#0A1324] text-white">
        {/* Subtle radial azure ambient light */}
        <div
          className="pointer-events-none absolute -top-28 -right-28 h-96 w-96 rounded-full bg-[#2B95D6]/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#0284C7]/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#2B95D6]/35 bg-[#2B95D6]/10 px-3.5 py-1.5 text-xs font-bold tracking-[0.14em] uppercase text-sky-300">
                <span>Live Verified US Openings · San Francisco · New York · Austin · Seattle · Remote USA</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
                Executive Tech Staffing &amp;{" "}
                <span className="text-[#38BDF8]">Global HR Compliance</span> Built for Scale
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                ConnectLn Talent Advisory partners with US &amp; global high-growth enterprises to
                close Principal Engineers, C-suite leaders, and bulletproof FLSA, EEOC, ERISA, and
                GDPR/CCPA workforce compliance frameworks.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/employer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2B95D6] px-6 py-3.5 text-sm font-bold text-white shadow-[0_0_25px_rgba(43,149,214,0.45)] hover:bg-[#0284C7] transition-all"
                >
                  Hire With Us
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/jobs"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 backdrop-blur-md px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/15 transition-all"
                >
                  Browse Open Positions
                </Link>
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  USD Base + RSU Equity Structuring
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Partner-Led Retained Search
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  US &amp; Global EOR Compliance
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <ExecutiveHeroGraphic />
            </div>
          </div>
        </div>
      </section>

      {/* OUR SERVICES — What We Do */}
      <section className="py-18 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0284C7]">
              OUR SERVICES
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0A1324]">
              What We Do
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Focused recruitment and HR consulting services tailored for US &amp; global
              high-growth enterprises.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CORE_SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <div
                  key={service.title}
                  className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs hover:shadow-md hover:border-sky-200 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-[#0284C7] ring-1 ring-sky-100">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-[#0F172A] leading-snug">
                      {service.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                      {service.description}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <Link
                      href="/services"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0284C7] hover:text-[#0A1324] transition-colors"
                    >
                      Explore Practice
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Open Positions */}
      <section className="py-18 bg-[#F8FAFC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0284C7]">
                ACTIVE MANDATES
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1324]">
                Featured Open Positions
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Vetted leadership and engineering mandates across North America, Europe, and
                global remote hubs with transparent USD compensation bands.
              </p>
            </div>
            <Link
              href="/candidate"
              className="text-sm font-semibold text-[#0284C7] hover:underline shrink-0"
            >
              Already applied? Track status →
            </Link>
          </div>

          <FeaturedJobsGrid jobs={featuredJobs} />
        </div>
      </section>

      {/* US & Global Compliance Readiness Banner */}
      <section className="py-16 bg-white border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-r from-[#0A1324] via-[#0D1B30] to-[#132542] p-8 sm:p-12 text-white shadow-xl flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-7 max-w-3xl">
              <ComplianceShieldSvg />
              <div className="space-y-3">
                <span className="inline-flex items-center rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  US &amp; Global HR Readiness Check
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Are Your Workforce Policies Ready for Multi-State &amp; Global Audits?
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Run our interactive 5-point self-audit covering FLSA Exempt/Non-Exempt
                  Classification, EEOC &amp; Anti-Harassment Training, 401(k)/ERISA Benefits
                  Administration, Multi-State Tax &amp; EOR Registration, and GDPR/CCPA Employee
                  Data Privacy.
                </p>
              </div>
            </div>

            <div className="shrink-0 w-full lg:w-auto flex flex-col sm:flex-row lg:flex-col gap-3">
              <Link
                href="/hr-audit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2B95D6] px-6 py-3.5 text-sm font-bold text-white shadow-lg hover:bg-[#0284C7] transition-colors"
              >
                Start Free HR Compliance Audit
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-white/10 transition-colors"
              >
                Book Advisory Consultation
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Client Industries */}
      <section className="py-18 bg-[#F8FAFC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0284C7]">
              SECTOR SPECIALIZATION
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1324]">
              Industries We Advise
            </h2>
            <p className="mt-2.5 text-base text-slate-600">
              Deep domain networks across venture-backed disruptors and multinational technology
              enterprises.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {CLIENT_INDUSTRIES.map((sector) => {
              const Icon = sector.icon;
              return (
                <div
                  key={sector.name}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-sky-200 transition-colors"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-[#0A1324]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-[#0F172A]">{sector.name}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{sector.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
