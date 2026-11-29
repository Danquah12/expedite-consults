import React from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Award, ShieldCheck, Users } from "lucide-react";

const PARTNERS = [
  {
    name: "Jonathan Mercer",
    role: "Managing Partner — Executive Search",
    bio: "17+ years leading CTO, VP Engineering, and Board-level technology mandates across San Francisco, New York, and London cross-border enterprises.",
    initials: "JM",
    accent: "#2B95D6",
  },
  {
    name: "Rachel Vance, Esq.",
    role: "Partner — US & Global Employment Compliance",
    bio: "Former Employment Counsel guiding 90+ Series A–D and public companies on FLSA, EEOC, WARN Act, ERISA 401(k), and GDPR/CCPA workforce governance.",
    initials: "RV",
    accent: "#14B8A6",
  },
  {
    name: "Daniel Chen",
    role: "Partner — Tech Staffing & Equity Operations",
    bio: "Architect of ConnectLn's Total Rewards & RSU Structuring Desk and multi-country EOR hiring framework across FinTech and Enterprise SaaS.",
    initials: "DC",
    accent: "#38BDF8",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-20">
      <section className="bg-[#0A1324] text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
            ABOUT CONNECTLN TALENT ADVISORY
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight max-w-3xl">
            Partner-Led Precision in Global Tech Talent &amp; Workplace Compliance
          </h1>
          <p className="mt-3 text-base text-slate-300 max-w-2xl leading-relaxed">
            With offices in San Francisco and New York, ConnectLn Talent Advisory bridges the gap
            between high-bar engineering recruitment and rigorous US &amp; global HR governance.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <Award className="h-7 w-7 text-[#0284C7]" />
            <h2 className="mt-4 text-lg font-bold text-[#0F172A]">Managing Partners at the Table</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Every retained search and compliance audit is led directly by managing partners—never
              handed off to junior volume recruiters.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <Users className="h-7 w-7 text-[#0284C7]" />
            <h2 className="mt-4 text-lg font-bold text-[#0F172A]">Built for US &amp; Global Scale</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              From competitive USD + RSU offer design to multi-state tax registrations and European
              EOR onboarding, our playbooks fit modern distributed teams.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <ShieldCheck className="h-7 w-7 text-[#0284C7]" />
            <h2 className="mt-4 text-lg font-bold text-[#0F172A]">Long-Term Retention</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              92% of ConnectLn executive and principal engineering placements remain in seat beyond
              12 months, backed by transparent USD compensation alignment.
            </p>
          </div>
        </div>
      </section>

      {/* Managing Partners */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-14">
        <div className="mb-8">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0284C7]">
            LEADERSHIP
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0A1324]">
            Advisory Partners
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PARTNERS.map((p) => (
            <div
              key={p.name}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-4">
                <svg width="56" height="56" viewBox="0 0 56 56" className="shrink-0">
                  <rect width="56" height="56" rx="14" fill="#0A1324" />
                  <circle cx="44" cy="12" r="4" fill={p.accent} />
                  <text
                    x="28"
                    y="34"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="16"
                    fontWeight="800"
                  >
                    {p.initials}
                  </text>
                </svg>
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">{p.name}</h3>
                  <p className="text-xs font-semibold text-[#0284C7]">{p.role}</p>
                </div>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{p.bio}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Presence Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-14">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0284C7]">
              <MapPin className="h-4 w-4" />
              <span>San Francisco · New York · London · Global Remote Delivery</span>
            </div>
            <h3 className="text-xl font-extrabold text-[#0A1324]">
              Partner with ConnectLn Talent Advisory for your next key hire or compliance milestone
            </h3>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3 text-sm font-bold text-white hover:bg-[#1E293B]"
            >
              Speak with a Partner
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
