import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  GraduationCap,
  HeadphonesIcon,
  Plane,
  ShieldCheck,
  Star,
  Trophy,
} from "lucide-react";
import { readStore } from "@/lib/storage";
import { CountryFlagBadge, HeroMobilityIllustration } from "@/components/BrandVisuals";
import { FeaturedJobsGrid, HeroCtas } from "@/components/HomeClientSections";

export const dynamic = "force-dynamic";

const HIGHLIGHT_CARDS = [
  {
    title: "Dedicated Support",
    description:
      "Personal mobility coordinators from initial credential review to post-landing orientation.",
    icon: HeadphonesIcon,
  },
  {
    title: "Verified Employers",
    description:
      "Every US and international job mandate is pre-vetted with direct employer sponsorship letters.",
    icon: Building2,
  },
  {
    title: "Fast Processing",
    description:
      "Streamlined credential evaluation, consular scheduling, and work authorization filings without delays.",
    icon: Clock,
  },
  {
    title: "End-to-End Guidance",
    description:
      "Offer verification, language prep referrals, visa filing, relocation logistics, and pre-departure briefing.",
    icon: Compass,
  },
];

const TESTIMONIALS = [
  {
    name: "Elena Vance",
    role: "Cloud Platform Architect • New York, USA",
    country: "USA",
    quote:
      "ConnectLn Global Mobility guided me from my technical interview to my H-1B petition approval and New York relocation in 6 weeks. Complete transparency at every milestone.",
  },
  {
    name: "Hannah O'Connor",
    role: "Registered Acute Nurse • NHS Berkshire, UK",
    country: "UK",
    quote:
      "Their London and New York specialists verified my NHS Certificate of Sponsorship and managed my Health & Care Visa filing with weekly live status updates.",
  },
  {
    name: "Lucas Meyer",
    role: "MSc Robotics • TU Munich, Germany",
    country: "Germany",
    quote:
      "From Uni-Assist documentation to German blocked account setup and student residence visa approval, ConnectLn made my public university admission seamless.",
  },
];

export default async function HomePage() {
  const store = await readStore();
  const featuredJobs = store.jobs.filter((j) => j.featured).slice(0, 6);

  return (
    <div className="bg-white">
      {/* 1. Executive Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-white to-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-200/80 px-3.5 py-1.5 text-xs font-bold text-[#1E3A8A]">
                <ShieldCheck className="w-4 h-4 text-[#D92D20]" />
                <span>Certified Global Advisory • License No: US-DOL-2026-88412</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-slate-900 tracking-tight leading-[1.15]">
                USA &amp; Global Talent Mobility &amp;{" "}
                <span className="text-[#1E3A8A]">Visa Advisory</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Trusted by professionals, students, and families worldwide for ethical US &amp; international placements, top-tier university admissions, and high-approval business &amp; visit visas.
              </p>

              <HeroCtas />

              {/* KPI Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-slate-200/80">
                <div>
                  <p className="text-2xl font-extrabold text-[#1E3A8A]">1,200+</p>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    Global Clients
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-[#1E3A8A]">15+</p>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    Countries Covered
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-[#D92D20]">98%</p>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    Visa Approval
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900">US-DOL</p>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    Certified Advisory
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroMobilityIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* 2. ConnectLn Trust Section */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#D92D20] mb-2">
              Why ConnectLn Global Mobility
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Certified Global Integrity &amp; Proven Relocation Results
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Column: 3 Crisp Feature Rows */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-5">
              {/* Row 1 */}
              <div className="flex items-start gap-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs hover:border-blue-200 transition-colors">
                <div className="w-14 h-14 shrink-0 rounded-xl border border-slate-200 bg-[#F8FAFC] flex items-center justify-center text-[#1E3A8A]">
                  <BadgeCheck className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Official License
                  </h3>
                  <p className="text-sm font-semibold text-[#1E3A8A] mt-1">
                    License No: US-DOL-2026-88412
                  </p>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Certified Global Talent &amp; Immigration Advisory (USA &amp; International)
                  </p>
                </div>
              </div>

              {/* Row 2 */}
              <div className="flex items-start gap-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs hover:border-blue-200 transition-colors">
                <div className="w-14 h-14 shrink-0 rounded-xl border border-slate-200 bg-[#F8FAFC] flex items-center justify-center text-[#1E3A8A]">
                  <Award className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Verified Expertise
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    Certified mobility specialists with extensive US &amp; international placement experience and proven track record
                  </p>
                </div>
              </div>

              {/* Row 3 */}
              <div className="flex items-start gap-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs hover:border-blue-200 transition-colors">
                <div className="w-14 h-14 shrink-0 rounded-xl border border-slate-200 bg-[#F8FAFC] flex items-center justify-center text-[#1E3A8A]">
                  <FileCheck2 className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Transparent Process
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    Clear documentation, honest guidance, and regular updates throughout your global relocation journey
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Rich Royal-Blue Rounded Card */}
            <div className="lg:col-span-5 flex">
              <div className="w-full rounded-2xl bg-gradient-to-br from-[#20409A] to-[#17307A] p-8 sm:p-10 text-white shadow-xl flex flex-col justify-center items-center text-center relative overflow-hidden">
                {/* Subtle radial highlight */}
                <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />
                <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />

                <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mb-6 shadow-inner">
                  <Trophy className="w-8 h-8 text-[#FBBF24]" />
                </div>

                <h3 className="text-2xl font-extrabold tracking-tight">
                  Award Winning Service
                </h3>

                <p className="text-sm sm:text-base text-blue-100 leading-relaxed mt-3 max-w-sm">
                  Recognized for excellence in international talent placement and global visa services with industry-leading approval rates
                </p>

                <div className="mt-7 pt-6 border-t border-white/15 w-full flex flex-col items-center">
                  <div className="flex items-center gap-1.5 mb-2" aria-label="5 out of 5 stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className="w-5 h-5 text-[#FBBF24] fill-[#FBBF24]"
                      />
                    ))}
                  </div>
                  <p className="text-sm font-bold text-white">
                    4.9/5 rating from 1,200+ global clients
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3. 4 Elevated Highlight Icon Cards Below */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-10">
            {HIGHLIGHT_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1E3A8A] mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {card.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Featured Jobs Abroad Preview Grid */}
      <section className="py-16 bg-[#F8FAFC] border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#D92D20]">
                <Briefcase className="w-3.5 h-3.5" />
                Live Employer Mandates
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                Featured Global Career Opportunities
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Direct visa-sponsored international vacancies verified under US &amp; international compliance standards.
              </p>
            </div>
            <Link
              href="/jobs-abroad"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-[#1E3A8A] hover:border-[#1E3A8A] transition-colors shrink-0"
            >
              View All {store.jobs.length} Openings
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <FeaturedJobsGrid jobs={featuredJobs} />
        </div>
      </section>

      {/* 5. Study & Visit Visa Quick Pathways */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Study Visa Pathway */}
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-100 px-3 py-1.5 text-xs font-bold text-[#1E3A8A] mb-4">
                  <GraduationCap className="w-4 h-4" />
                  Global Education Advisory
                </div>
                <h3 className="text-2xl font-extrabold text-slate-900">
                  Study Visa Pathways for 2027 Intakes
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  University shortlisting, F-1/I-20 &amp; blocked account guidance, SOP crafting, and scholarship advisory for top destinations.
                </p>
                <div className="flex flex-wrap gap-2.5 mt-5">
                  {(["USA", "UK", "Canada", "Germany", "Australia", "Ireland"] as const).map(
                    (c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-2 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        <CountryFlagBadge country={c} className="w-5 h-3.5" />
                        {c}
                      </span>
                    )
                  )}
                </div>
              </div>
              <div className="mt-7 pt-5 border-t border-slate-200/80 flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Includes Interactive Eligibility Checker
                </span>
                <Link
                  href="/study-visa"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#17307A]"
                >
                  Explore Study Visas
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Visit Visa Pathway */}
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-red-50 border border-red-100 px-3 py-1.5 text-xs font-bold text-[#D92D20] mb-4">
                  <Plane className="w-4 h-4" />
                  Business, Tourist &amp; Family Visit
                </div>
                <h3 className="text-2xl font-extrabold text-slate-900">
                  Hassle-Free Visit Visa Documentation
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Complete DS-160 &amp; consular slot booking, invitation cover letters, financial review, and mock interviews.
                </p>
                <div className="flex flex-wrap gap-2.5 mt-5">
                  {(["USA", "Schengen", "UK", "Canada", "Japan", "Singapore"] as const).map(
                    (c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-2 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        <CountryFlagBadge country={c} className="w-5 h-3.5" />
                        {c}
                      </span>
                    )
                  )}
                </div>
              </div>
              <div className="mt-7 pt-5 border-t border-slate-200/80 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1E3A8A]" />
                  Priority USA B1/B2 &amp; Global Visa Advisory
                </span>
                <Link
                  href="/visit-visa"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D92D20] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#b92217]"
                >
                  Explore Visit Visas
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Client Testimonials */}
      <section className="py-16 bg-[#F8FAFC] border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-[#1E3A8A]">
              Client Stories
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Rated 4.9/5 Across 1,200+ Global Clients
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((item) => (
              <div
                key={item.name}
                className="rounded-2xl bg-white border border-slate-200 p-6 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className="w-4 h-4 text-[#FBBF24] fill-[#FBBF24]"
                        />
                      ))}
                    </div>
                    <CountryFlagBadge country={item.country} className="w-6 h-4" />
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <p className="text-sm font-bold text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
