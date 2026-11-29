"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Globe,
  Layers,
  Loader2,
  Megaphone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { CORE_STACK, ROADMAP_STEPS, SERVICES } from "@/lib/data";
import type {
  CaseStudy,
  DeliveryVelocity,
  PortfolioCategory,
  ProjectComplexity,
  ServiceId,
} from "@/lib/types";
import Navbar from "./Navbar";
import Footer from "./Footer";
import FloatingWidgets from "./FloatingWidgets";
import PortfolioPreviewSvg from "./PortfolioPreviewSvg";
import CaseStudyModal from "./CaseStudyModal";
import ConsultationModal from "./ConsultationModal";

interface HomeClientProps {
  initialCaseStudies: CaseStudy[];
}

const PORTFOLIO_FILTERS: Array<"All" | PortfolioCategory> = [
  "All",
  "Web & SaaS",
  "Mobile Apps",
  "AI & Data",
  "Growth & Marketing",
];

const SERVICE_ICONS: Record<ServiceId, React.ReactNode> = {
  "custom-software": <Code2 className="h-5 w-5" />,
  "mobile-engineering": <Smartphone className="h-5 w-5" />,
  "web-saas": <Globe className="h-5 w-5" />,
  "ai-llm": <Bot className="h-5 w-5" />,
  "digital-marketing": <TrendingUp className="h-5 w-5" />,
  "influencer-campaigns": <Megaphone className="h-5 w-5" />,
};

const COMPLEXITY_USD_TIERS: Record<ProjectComplexity, string> = {
  "Growth MVP": "$15k–$35k",
  "Enterprise Scale": "$35k–$75k",
  "Mission-Critical": "$75k+",
};

export default function HomeClient({ initialCaseStudies }: HomeClientProps) {
  // Modals
  const [consultationModalOpen, setConsultationModalOpen] = useState(false);
  const [selectedCaseStudy, setSelectedCaseStudy] = useState<CaseStudy | null>(null);

  // Portfolio state
  const [activeFilter, setActiveFilter] = useState<"All" | PortfolioCategory>("All");
  const [caseStudies, setCaseStudies] = useState<CaseStudy[]>(initialCaseStudies);
  const [loadingPortfolio, setLoadingPortfolio] = useState(false);

  // Roadmap active step (default 1 = Discovery)
  const [activeStepNumber, setActiveStepNumber] = useState<number>(1);

  // Core stack interactive selection
  const [selectedTechName, setSelectedTechName] = useState<string>(CORE_STACK[0].name);

  // Scope Estimator & Consultation Form state
  const [selectedServiceTitles, setSelectedServiceTitles] = useState<string[]>([
    "Custom Software Development",
    "Web Solutions & SaaS",
  ]);
  const [complexity, setComplexity] = useState<ProjectComplexity>("Enterprise Scale");
  const [velocity, setVelocity] = useState<DeliveryVelocity>("Standard");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [projectBrief, setProjectBrief] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const activeStep = useMemo(
    () =>
      ROADMAP_STEPS.find((step) => step.stepNumber === activeStepNumber) ??
      ROADMAP_STEPS[0],
    [activeStepNumber]
  );

  const selectedTech = useMemo(
    () =>
      CORE_STACK.find((item) => item.name === selectedTechName) ?? CORE_STACK[0],
    [selectedTechName]
  );

  // Scope computation
  const scopeEstimate = useMemo(() => {
    const chosen = SERVICES.filter((s) => selectedServiceTitles.includes(s.title));
    const effective = chosen.length > 0 ? chosen : [SERVICES[0]];

    const rawMin = effective.reduce((sum, s) => sum + s.baseMinUsd, 0);
    const rawMax = effective.reduce((sum, s) => sum + s.baseMaxUsd, 0);
    const rawWeeks = effective.reduce((sum, s) => sum + s.baseWeeks, 0);

    // Multi-service synergy discount when selecting 2+ services
    const bundleFactor = effective.length >= 3 ? 0.86 : effective.length === 2 ? 0.92 : 1;

    const complexityMultiplier =
      complexity === "Growth MVP"
        ? 0.78
        : complexity === "Mission-Critical"
        ? 1.38
        : 1.05;

    const velocityCostFactor = velocity === "Accelerated" ? 1.18 : 1;
    const velocityWeekFactor = velocity === "Accelerated" ? 0.72 : 1;

    const minBudget =
      Math.round((rawMin * bundleFactor * complexityMultiplier * velocityCostFactor) / 500) *
      500;
    const maxBudget =
      Math.round((rawMax * bundleFactor * complexityMultiplier * velocityCostFactor) / 500) *
      500;

    const minWeeks = Math.max(
      3,
      Math.round(rawWeeks * 0.72 * complexityMultiplier * velocityWeekFactor)
    );
    const maxWeeks = Math.max(minWeeks + 2, Math.round(minWeeks * 1.25));

    return {
      budgetRange: `$${minBudget.toLocaleString()} – $${maxBudget.toLocaleString()} USD`,
      tierBadge: COMPLEXITY_USD_TIERS[complexity],
      timelineRange: `${minWeeks}–${maxWeeks} Weeks`,
      serviceCount: effective.length,
    };
  }, [selectedServiceTitles, complexity, velocity]);

  const handleFilterChange = async (category: "All" | PortfolioCategory) => {
    setActiveFilter(category);
    setLoadingPortfolio(true);
    try {
      const query =
        category === "All" ? "" : `?category=${encodeURIComponent(category)}`;
      const res = await fetch(`/api/portfolio${query}`);
      if (res.ok) {
        const data = (await res.json()) as { caseStudies: CaseStudy[] };
        setCaseStudies(data.caseStudies);
      } else {
        setCaseStudies(
          category === "All"
            ? initialCaseStudies
            : initialCaseStudies.filter((item) => item.category === category)
        );
      }
    } catch {
      setCaseStudies(
        category === "All"
          ? initialCaseStudies
          : initialCaseStudies.filter((item) => item.category === category)
      );
    } finally {
      setLoadingPortfolio(false);
    }
  };

  const toggleEstimatorService = (title: string) => {
    setSelectedServiceTitles((prev) => {
      if (prev.includes(title)) {
        return prev.length > 1 ? prev.filter((item) => item !== title) : prev;
      }
      return [...prev, title];
    });
  };

  const handleSelectServiceFromCard = (title: string) => {
    setSelectedServiceTitles((prev) =>
      prev.includes(title) ? prev : [...prev, title]
    );
    const el = document.getElementById("consultation");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleStartSimilarFromCaseStudy = (cs: CaseStudy) => {
    const mapByCategory: Record<PortfolioCategory, string[]> = {
      "Web & SaaS": ["Web Solutions & SaaS", "Custom Software Development"],
      "Mobile Apps": ["Mobile App Engineering", "Custom Software Development"],
      "AI & Data": ["AI & LLM Integration", "Custom Software Development"],
      "Growth & Marketing": [
        "Performance Digital Marketing",
        "Influencer Campaigns",
      ],
    };

    setSelectedServiceTitles(mapByCategory[cs.category]);
    setProjectBrief(
      `Inspired by "${cs.title}": We want to build a similar solution tailored to our organization.`
    );
    setSelectedCaseStudy(null);
    const el = document.getElementById("consultation");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleConsultationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          company,
          phone,
          services: selectedServiceTitles,
          complexity,
          velocity,
          estimatedBudgetRange: scopeEstimate.budgetRange,
          estimatedTimeline: scopeEstimate.timelineRange,
          projectBrief,
          source: "Consultation Form",
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        consultation?: { referenceCode: string };
      };

      if (!response.ok) {
        setSubmitError(data.error ?? "Unable to submit consultation request.");
        return;
      }

      setSubmittedRef(data.consultation?.referenceCode ?? "CL-2026-NEW");
      setFullName("");
      setEmail("");
      setCompany("");
      setPhone("");
      setProjectBrief("");
    } catch {
      setSubmitError("Network error while submitting request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D12] text-slate-100">
      <Navbar onOpenConsultation={() => setConsultationModalOpen(true)} />

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#1F2430] bg-[#0B0D12] bg-obsidian-grid">
        {/* Radial ambient blue glow */}
        <div
          className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[#3B6EF6]/12 blur-[130px]"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-6xl px-4 pb-24 pt-20 text-center sm:px-6 sm:pb-28 sm:pt-24 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#3B6EF6]/35 bg-[#121829] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#7BA4FF] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#3B6EF6]" />
            NEXT-GEN ENGINEERING
          </div>

          <h1 className="mx-auto mt-7 max-w-4xl text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-[68px]">
            Transforming Ideas into{" "}
            <span className="text-[#3B6EF6]">Powerful Digital</span>{" "}
            <span className="text-white">Solutions</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
            Custom Software Development, Mobile Apps, Web Solutions, AI Integration, Digital Marketing, and Influencer Campaigns for the modern enterprise.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#consultation"
              className="inline-flex items-center gap-2 rounded-full bg-[#3B6EF6] px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#3B6EF6]/25 transition-all hover:bg-[#2563EB] hover:shadow-xl hover:shadow-[#3B6EF6]/30"
            >
              Get Free Consultation
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#portfolio"
              className="inline-flex items-center gap-2 rounded-full border border-[#262E3F] bg-[#12151E] px-7 py-3.5 text-sm font-semibold text-slate-200 transition-all hover:border-[#3B6EF6]/60 hover:bg-[#171B26] hover:text-white"
            >
              View Portfolio
            </a>
          </div>

          {/* Trust bar */}
          <div className="mx-auto mt-16 grid max-w-3xl grid-cols-2 gap-4 rounded-2xl border border-[#1F2430] bg-[#12151E]/85 p-5 backdrop-blur-sm sm:grid-cols-4">
            <div>
              <div className="text-2xl font-extrabold text-white">120+</div>
              <div className="mt-0.5 text-xs font-medium text-slate-400">
                Enterprise Shipments
              </div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#7BA4FF]">99.98%</div>
              <div className="mt-0.5 text-xs font-medium text-slate-400">
                Production Uptime SLA
              </div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-white">4.8x</div>
              <div className="mt-0.5 text-xs font-medium text-slate-400">
                Avg. Campaign ROAS
              </div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#22C55E]">24/7</div>
              <div className="mt-0.5 text-xs font-medium text-slate-400">
                Dedicated Cloud Ops
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SERVICES SECTION */}
      <section id="services" className="border-b border-[#1F2430] bg-[#0B0D12] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3B6EF6]">
                ENGINEERING &amp; GROWTH CAPABILITIES
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                End-to-End Digital{" "}
                <span className="text-[#7BA4FF]">Execution</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              Six specialized practice areas working under one roof—click any card to add it directly to your project scope estimate.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((service) => {
              const isSelected = selectedServiceTitles.includes(service.title);
              return (
                <div
                  key={service.id}
                  className={`group flex flex-col justify-between rounded-2xl border p-6 transition-all duration-200 ${
                    isSelected
                      ? "border-[#3B6EF6]/70 bg-[#141A29] shadow-lg shadow-[#3B6EF6]/10"
                      : "border-[#1F2430] bg-[#12151E] hover:border-[#2E384D] hover:bg-[#151924]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#3B6EF6]/30 bg-[#3B6EF6]/12 text-[#7BA4FF]">
                        {SERVICE_ICONS[service.id]}
                      </div>
                      <span className="rounded-full border border-[#1F2430] bg-[#0B0D12] px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-slate-400">
                        {service.accentTag}
                      </span>
                    </div>

                    <h3 className="mt-5 text-xl font-bold text-white">
                      {service.title}
                    </h3>
                    <p className="mt-1.5 text-xs font-semibold text-[#7BA4FF]">
                      {service.tagline}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-slate-400">
                      {service.description}
                    </p>

                    <ul className="mt-5 space-y-2 border-t border-[#1F2430] pt-4">
                      {service.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2 text-xs text-slate-300"
                        >
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#3B6EF6]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#1F2430] pt-4">
                    <span className="font-mono text-xs text-slate-400">
                      Est. {service.baseWeeks} wks+
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectServiceFromCard(service.title)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        isSelected
                          ? "bg-[#3B6EF6] text-white"
                          : "border border-[#273042] bg-[#0B0D12] text-slate-200 hover:border-[#3B6EF6] hover:text-white"
                      }`}
                    >
                      {isSelected ? "In Your Scope" : "Add to Scope"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. PORTFOLIO SHOWCASE */}
      <section id="portfolio" className="border-b border-[#1F2430] bg-[#0E1118] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3B6EF6]">
                SELECTED ENTERPRISE WORK
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Proven Impact Across{" "}
                <span className="text-[#7BA4FF]">Industries</span>
              </h2>
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Portfolio categories">
              {PORTFOLIO_FILTERS.map((category) => {
                const active = activeFilter === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleFilterChange(category)}
                    className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                      active
                        ? "border-[#3B6EF6] bg-[#3B6EF6] text-white shadow-sm shadow-[#3B6EF6]/30"
                        : "border-[#1F2430] bg-[#12151E] text-slate-400 hover:border-slate-600 hover:text-white"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          {loadingPortfolio ? (
            <div className="mt-12 flex h-64 items-center justify-center rounded-2xl border border-[#1F2430] bg-[#12151E]">
              <Loader2 className="h-6 w-6 animate-spin text-[#3B6EF6]" />
            </div>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {caseStudies.map((cs) => (
                <article
                  key={cs.id}
                  onClick={() => setSelectedCaseStudy(cs)}
                  className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-[#1F2430] bg-[#12151E] transition-all duration-200 hover:-translate-y-1 hover:border-[#3B6EF6]/60 hover:shadow-xl hover:shadow-[#3B6EF6]/10"
                >
                  <div>
                    <div className="border-b border-[#1F2430] bg-[#090C13] p-3">
                      <PortfolioPreviewSvg
                        variant={cs.previewVariant}
                        className="h-44 w-full transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>

                    <div className="p-6">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full border border-[#3B6EF6]/35 bg-[#3B6EF6]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#7BA4FF]">
                          {cs.category}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {cs.timeline} &bull; {cs.budgetTier}
                        </span>
                      </div>

                      <h3 className="mt-3.5 text-lg font-bold text-white transition-colors group-hover:text-[#7BA4FF]">
                        {cs.title}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-slate-400">
                        {cs.client} &middot; {cs.location}
                      </p>
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-300">
                        {cs.summary}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[#1F2430] bg-[#0E1118]/70 px-6 py-4">
                    <div className="grid grid-cols-3 gap-2">
                      {cs.metrics.map((metric) => (
                        <div key={metric.label}>
                          <div className="text-sm font-extrabold text-white">
                            {metric.value}
                          </div>
                          <div className="truncate text-[10px] text-slate-400">
                            {metric.label}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#7BA4FF]">
                      <span>Inspect Architecture</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. THE ROADMAP TO SUCCESS (#process) & OUR CORE STACK */}
      <section id="process" className="border-b border-[#1F2430] bg-[#0B0D12] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3B6EF6]">
              DELIVERY METHODOLOGY
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              The Roadmap to{" "}
              <span className="text-[#7BA4FF]">Success</span>
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400 sm:text-base">
              A structured seven-stage engineering lifecycle designed for predictable velocity. Select any milestone below to inspect deliverables.
            </p>
          </div>

          {/* 7-Step Horizontal Connected Timeline */}
          <div className="relative mt-14">
            {/* Subtle connecting horizontal line on desktop */}
            <div
              className="pointer-events-none absolute left-[7%] right-[7%] top-7 hidden h-[2px] bg-gradient-to-r from-[#3B6EF6]/70 via-[#1F2430] to-[#3B6EF6]/70 lg:block"
              aria-hidden="true"
            />

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7 lg:gap-3">
              {ROADMAP_STEPS.map((step) => {
                const isSelected = activeStepNumber === step.stepNumber;
                const isBlueCircle = step.isMilestoneEndpoint || isSelected;

                return (
                  <button
                    key={step.stepNumber}
                    type="button"
                    onClick={() => setActiveStepNumber(step.stepNumber)}
                    className={`group relative flex cursor-pointer flex-col items-center rounded-2xl border p-4 text-center transition-all duration-200 focus:outline-none ${
                      isSelected
                        ? "border-[#3B6EF6]/70 bg-[#131A2B] shadow-lg shadow-[#3B6EF6]/15"
                        : "border-transparent bg-transparent hover:border-[#1F2430] hover:bg-[#12151E]/80"
                    }`}
                    aria-expanded={isSelected}
                  >
                    <div
                      className={`relative z-10 flex h-14 w-14 items-center justify-center rounded-full border-2 text-base font-extrabold transition-all ${
                        isBlueCircle
                          ? "border-[#3B6EF6] bg-[#2563EB] text-white shadow-lg shadow-[#3B6EF6]/35"
                          : "border-[#283044] bg-[#12151E] text-slate-300 group-hover:border-[#3B6EF6]/60 group-hover:text-white"
                      } ${isSelected ? "ring-4 ring-[#3B6EF6]/30 scale-105" : ""}`}
                    >
                      {step.stepNumber}
                    </div>
                    <span className="mt-4 text-sm font-bold text-white">
                      {step.title}
                    </span>
                    <span className="mt-1 text-xs leading-snug text-slate-400">
                      {step.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expanded Step Details Card */}
          <div className="mt-8 rounded-2xl border border-[#253048] bg-[#12151E] p-6 shadow-xl sm:p-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-[#3B6EF6]/20 px-3 py-1 font-mono text-xs font-semibold text-[#7BA4FF]">
                    {activeStep.phaseBadge} &bull; {activeStep.title}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2430] bg-[#0B0D12] px-3 py-1 text-xs font-medium text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-[#3B6EF6]" />
                    Typical Window: {activeStep.duration}
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-bold text-white sm:text-2xl">
                  {activeStep.title}: {activeStep.subtitle}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {activeStep.summary}
                </p>
                <p className="mt-3 text-xs font-medium text-[#7BA4FF]">
                  Key Outcome: <span className="text-slate-200">{activeStep.outcome}</span>
                </p>
              </div>

              <div className="min-w-[280px] rounded-xl border border-[#1F2430] bg-[#0B0D12] p-5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Stage Deliverables
                </div>
                <ul className="mt-3 space-y-2.5">
                  {activeStep.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-200"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* OUR CORE STACK */}
          <div className="mt-20">
            <div className="text-center">
              <h3 className="text-xs font-bold uppercase tracking-[0.28em] text-slate-400">
                OUR CORE STACK
              </h3>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {CORE_STACK.map((tech) => {
                const active = selectedTechName === tech.name;
                return (
                  <button
                    key={tech.name}
                    type="button"
                    onClick={() => setSelectedTechName(tech.name)}
                    className={`cursor-pointer rounded-xl border px-5 py-2.5 text-sm font-semibold transition-all ${
                      active
                        ? "border-[#3B6EF6] bg-[#3B6EF6]/15 text-white shadow-md shadow-[#3B6EF6]/15"
                        : "border-[#1F2430] bg-[#12151E] text-slate-300 hover:border-[#3B6EF6]/50 hover:text-white"
                    }`}
                  >
                    {tech.name}
                  </button>
                );
              })}
            </div>

            {/* Active Tech Capability Strip */}
            <div className="mx-auto mt-6 max-w-4xl rounded-2xl border border-[#1F2430] bg-[#12151E]/90 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2.5">
                    <Cpu className="h-4 w-4 text-[#3B6EF6]" />
                    <span className="text-base font-bold text-white">
                      {selectedTech.name}
                    </span>
                    <span className="rounded-full border border-[#1F2430] bg-[#0B0D12] px-2.5 py-0.5 text-[11px] font-medium text-[#7BA4FF]">
                      {selectedTech.category}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">
                    {selectedTech.useCase}
                  </p>
                </div>

                <div className="shrink-0 rounded-xl border border-[#1F2430] bg-[#0B0D12] px-4 py-3 text-left sm:text-right">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {selectedTech.experience}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#22C55E]">
                    {selectedTech.highlightMetric}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. ABOUT CONNECTLN STUDIO */}
      <section id="about" className="border-b border-[#1F2430] bg-[#0E1118] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3B6EF6]">
                ABOUT CONNECTLN STUDIO
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Built for Enterprises That Refuse{" "}
                <span className="text-[#7BA4FF]">Fragile Software</span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                ConnectLn Studio (<span className="font-mono text-[#7BA4FF]">studio.connectln.app</span>) is a US &amp; global technology and growth consultancy uniting principal software architects, mobile engineers, applied AI specialists, and performance marketers into cohesive product squads across San Francisco, CA &middot; New York, NY &middot; London, UK.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                Unlike traditional outsourcing shops, every engagement is led directly by senior architects—combining rigorous system security, transparent two-week sprint demos, and measurable post-launch acquisition growth. Reach our studio desk directly at{" "}
                <span className="font-mono text-slate-200">studio@connectln.app</span> or{" "}
                <span className="font-mono text-slate-200">+1 (415) 555-0182</span>.
              </p>

              <div className="mt-8 grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-[#1F2430] bg-[#12151E] p-4">
                  <ShieldCheck className="h-5 w-5 text-[#3B6EF6]" />
                  <div className="mt-2.5 text-sm font-bold text-white">
                    Zero-Trust Security
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    OWASP-hardened APIs, encrypted tenant isolation &amp; audit trails.
                  </p>
                </div>
                <div className="rounded-xl border border-[#1F2430] bg-[#12151E] p-4">
                  <Users className="h-5 w-5 text-[#22C55E]" />
                  <div className="mt-2.5 text-sm font-bold text-white">
                    Dedicated Product Pods
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    PM, UI/UX, Full-Stack &amp; QA engineers aligned to your timezone.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[#1F2430] bg-[#12151E] p-6 sm:p-8">
                <div className="flex items-center justify-between border-b border-[#1F2430] pb-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      OPERATIONAL BENCHMARKS
                    </div>
                    <div className="mt-1 text-lg font-bold text-white">
                      Why Enterprises Partner With Us
                    </div>
                  </div>
                  <Zap className="h-6 w-6 text-[#3B6EF6]" />
                </div>

                <div className="mt-6 space-y-5">
                  <div>
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-300">On-Time Milestone Delivery</span>
                      <span className="text-[#7BA4FF]">97%</span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-[#0B0D12]">
                      <div className="h-2 w-[97%] rounded-full bg-[#3B6EF6]" />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-300">Client Multi-Year Retention</span>
                      <span className="text-[#22C55E]">92%</span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-[#0B0D12]">
                      <div className="h-2 w-[92%] rounded-full bg-[#22C55E]" />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-300">Automated Test Coverage Target</span>
                      <span className="text-[#7BA4FF]">90%+</span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-[#0B0D12]">
                      <div className="h-2 w-[90%] rounded-full bg-[#7BA4FF]" />
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F2430] bg-[#0B0D12] p-4 text-xs text-slate-300">
                  <span>Full IP Ownership &amp; Clean Source Handover</span>
                  <span className="rounded-full bg-[#22C55E]/15 px-2.5 py-1 font-semibold text-[#4ADE80]">
                    100% Client IP
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. INTERACTIVE PROJECT SCOPE ESTIMATOR + FREE CONSULTATION FORM */}
      <section id="consultation" className="bg-[#0B0D12] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3B6EF6]">
              PROJECT SCOPE ESTIMATOR &amp; BOOKING
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Estimate Your Roadmap &amp;{" "}
              <span className="text-[#7BA4FF]">Book a Free Consultation</span>
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400">
              Select the services and delivery pace you need to preview an instant budget and timeline range, then submit your brief to our solutions architects.
            </p>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-12">
            {/* Left: Interactive Scope Estimator */}
            <div className="rounded-2xl border border-[#1F2430] bg-[#12151E] p-6 sm:p-8 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-bold text-white">
                  <Layers className="h-5 w-5 text-[#3B6EF6]" />
                  1. Configure Project Scope
                </h3>
                <span className="rounded-full border border-[#1F2430] bg-[#0B0D12] px-3 py-1 font-mono text-xs text-[#7BA4FF]">
                  {scopeEstimate.serviceCount} selected
                </span>
              </div>

              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {SERVICES.map((service) => {
                  const selected = selectedServiceTitles.includes(service.title);
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => toggleEstimatorService(service.title)}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition-all ${
                        selected
                          ? "border-[#3B6EF6] bg-[#3B6EF6]/15 text-white"
                          : "border-[#1F2430] bg-[#0B0D12] text-slate-400 hover:border-slate-600 hover:text-slate-200"
                      }`}
                    >
                      <span className="pr-2">{service.title}</span>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? "border-[#3B6EF6] bg-[#3B6EF6] text-white"
                            : "border-[#2D364A] bg-transparent"
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Complexity Tier */}
              <div className="mt-6">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Architecture Complexity (USD Tiers)
                </label>
                <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                  {(
                    ["Growth MVP", "Enterprise Scale", "Mission-Critical"] as ProjectComplexity[]
                  ).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setComplexity(tier)}
                      className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left transition-all ${
                        complexity === tier
                          ? "border-[#3B6EF6] bg-[#3B6EF6]/15 text-white"
                          : "border-[#1F2430] bg-[#0B0D12] text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <div className="text-xs font-semibold">{tier}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-[#7BA4FF]">
                        {COMPLEXITY_USD_TIERS[tier]}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Delivery Velocity */}
              <div className="mt-6">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Delivery Velocity
                </label>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  {(["Standard", "Accelerated"] as DeliveryVelocity[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setVelocity(mode)}
                      className={`cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                        velocity === mode
                          ? "border-[#3B6EF6] bg-[#3B6EF6]/15 text-white"
                          : "border-[#1F2430] bg-[#0B0D12] text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {mode === "Standard"
                        ? "Standard Sprint Cadence"
                        : "Accelerated Parallel Pods"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Estimator Output */}
              <div className="mt-7 rounded-2xl border border-[#3B6EF6]/40 bg-[#0B0D12] p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7BA4FF]">
                  <Sparkles className="h-4 w-4" />
                  Instant Scope Projection
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-slate-400">
                      Estimated Investment ({scopeEstimate.tierBadge})
                    </div>
                    <div className="mt-1 text-xl font-extrabold text-white sm:text-2xl">
                      {scopeEstimate.budgetRange}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Estimated Timeline</div>
                    <div className="mt-1 text-xl font-extrabold text-[#22C55E] sm:text-2xl">
                      {scopeEstimate.timelineRange}
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-[11px] text-slate-400">
                  Includes Discovery PRD, UI/UX prototyping, QA automation, and cloud launch support. Final fixed-bid proposal delivered after consultation.
                </p>
              </div>
            </div>

            {/* Right: Free Consultation Booking Form */}
            <div className="rounded-2xl border border-[#1F2430] bg-[#12151E] p-6 sm:p-8 lg:col-span-6">
              {submittedRef ? (
                <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#22C55E]/40 bg-[#22C55E]/15 text-[#22C55E]">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="mt-5 text-2xl font-bold text-white">
                    Consultation Request Received
                  </h3>
                  <p className="mt-2 text-sm text-slate-300">
                    Reference Code:{" "}
                    <span className="font-mono font-bold text-[#7BA4FF]">
                      {submittedRef}
                    </span>
                  </p>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
                    We have logged your scope estimate ({scopeEstimate.budgetRange} &bull;{" "}
                    {scopeEstimate.timelineRange}) and assigned a senior solutions architect to respond within 4 business hours.
                  </p>
                  <div className="mt-7 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSubmittedRef(null)}
                      className="cursor-pointer rounded-full bg-[#3B6EF6] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#2563EB]"
                    >
                      Submit Another Brief
                    </button>
                    <Link
                      href="/consultations"
                      className="rounded-full border border-[#1F2430] bg-[#0B0D12] px-6 py-2.5 text-sm font-semibold text-slate-200 hover:border-[#3B6EF6]"
                    >
                      View Inquiries Portal
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConsultationSubmit} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white">
                      2. Schedule Free Consultation
                    </h3>
                    <span className="text-xs font-medium text-[#22C55E]">
                      NDA Protected
                    </span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-300">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Jordan Lee"
                        className="mt-1.5 w-full rounded-xl border border-[#1F2430] bg-[#0B0D12] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B6EF6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300">
                        Work Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="jordan@enterprise.com"
                        className="mt-1.5 w-full rounded-xl border border-[#1F2430] bg-[#0B0D12] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B6EF6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-300">
                        Company / Organization
                      </label>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Horizon Fintech Corp"
                        className="mt-1.5 w-full rounded-xl border border-[#1F2430] bg-[#0B0D12] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B6EF6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (415) 555-0182"
                        className="mt-1.5 w-full rounded-xl border border-[#1F2430] bg-[#0B0D12] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B6EF6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#1F2430] bg-[#0B0D12] px-4 py-3 text-xs text-slate-300">
                    <div className="font-semibold text-[#7BA4FF]">
                      Attached Scope Estimate:
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {selectedServiceTitles.map((s) => (
                        <span
                          key={s}
                          className="rounded-md border border-[#1F2430] bg-[#12151E] px-2 py-0.5 text-[11px] text-slate-200"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 font-mono text-[11px] text-slate-400">
                      {complexity} &bull; {velocity} &bull; {scopeEstimate.budgetRange} (
                      {scopeEstimate.timelineRange})
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Project Brief &amp; Objectives *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={projectBrief}
                      onChange={(e) => setProjectBrief(e.target.value)}
                      placeholder="Tell us about your target product, key technical requirements, or marketing KPIs..."
                      className="mt-1.5 w-full rounded-xl border border-[#1F2430] bg-[#0B0D12] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B6EF6] focus:outline-none"
                    />
                  </div>

                  {submitError && (
                    <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2 text-xs text-red-300">
                      {submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#3B6EF6] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#3B6EF6]/25 transition-all hover:bg-[#2563EB] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting Project Brief...
                      </>
                    ) : (
                      <>
                        Book Free Strategy Consultation
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />
      <FloatingWidgets />

      <CaseStudyModal
        caseStudy={selectedCaseStudy}
        onClose={() => setSelectedCaseStudy(null)}
        onStartSimilar={handleStartSimilarFromCaseStudy}
      />

      <ConsultationModal
        isOpen={consultationModalOpen}
        onClose={() => setConsultationModalOpen(false)}
        preselectedServices={selectedServiceTitles}
      />
    </div>
  );
}
