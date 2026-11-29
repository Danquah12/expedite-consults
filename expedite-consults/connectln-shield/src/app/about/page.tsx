import Link from "next/link";
import { ArrowRight, CheckCircle2, Shield, Terminal, Users } from "lucide-react";
import { ConsultationTriggerButton } from "@/components/HomeClientSections";

export default function AboutPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-cyber-grid py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
                ABOUT CONNECTLN SHIELD
              </p>
              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Built by offensive researchers &amp; systems engineers
              </h1>
              <p className="text-lg leading-relaxed text-slate-300">
                Too many organizations receive 150-page automated PDF scans
                nobody can act on. ConnectLn Shield (
                <span className="font-mono text-[#BAE6FD]">shield.connectln.app</span>
                ) pairs manual, attacker-minded security testing with hands-on
                software engineering—so issues are actually fixed, not merely
                listed.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <ConsultationTriggerButton label="Talk to our engineering leads" />
                <Link
                  href="/careers"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white hover:border-[#38BDF8]"
                >
                  Join the team
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Bespoke SVG Defense Lifecycle Graphic */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/12 bg-[#0B172A]/90 p-6 shadow-2xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#38BDF8] mb-4">
                  CONNECTLN SHIELD METHODOLOGY
                </p>
                <svg
                  viewBox="0 0 400 280"
                  className="w-full h-auto"
                  role="img"
                  aria-label="ConnectLn Shield Discover Remediate Harden Monitor Lifecycle"
                >
                  <rect
                    x="6"
                    y="6"
                    width="388"
                    height="268"
                    rx="14"
                    fill="#07101E"
                    stroke="rgba(56,189,248,0.2)"
                  />
                  <circle
                    cx="200"
                    cy="140"
                    r="86"
                    fill="none"
                    stroke="#38BDF8"
                    strokeOpacity="0.3"
                    strokeWidth="2"
                    strokeDasharray="6 6"
                  />
                  <circle cx="200" cy="140" r="38" fill="#0B253B" stroke="#38BDF8" strokeWidth="1.5" />
                  <text x="200" y="137" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">
                    SHIELD
                  </text>
                  <text x="200" y="152" textAnchor="middle" fill="#38BDF8" fontSize="9" fontFamily="monospace">
                    LOOP
                  </text>

                  {/* 4 quadrants */}
                  <rect x="26" y="30" width="128" height="52" rx="8" fill="#0E223A" stroke="#38BDF8" strokeOpacity="0.5" />
                  <text x="40" y="52" fill="#38BDF8" fontSize="10" fontFamily="monospace">01 · DISCOVER</text>
                  <text x="40" y="69" fill="#E2E8F0" fontSize="12" fontWeight="600">Manual VAPT</text>

                  <rect x="246" y="30" width="128" height="52" rx="8" fill="#0E223A" stroke="#38BDF8" strokeOpacity="0.5" />
                  <text x="260" y="52" fill="#38BDF8" fontSize="10" fontFamily="monospace">02 · REMEDIATE</text>
                  <text x="260" y="69" fill="#E2E8F0" fontSize="12" fontWeight="600">Code-Level Fix</text>

                  <rect x="246" y="198" width="128" height="52" rx="8" fill="#0E223A" stroke="#34D399" strokeOpacity="0.5" />
                  <text x="260" y="220" fill="#34D399" fontSize="10" fontFamily="monospace">03 · HARDEN</text>
                  <text x="260" y="237" fill="#E2E8F0" fontSize="12" fontWeight="600">SOC 2 &amp; GDPR</text>

                  <rect x="26" y="198" width="128" height="52" rx="8" fill="#0E223A" stroke="#FBBF24" strokeOpacity="0.5" />
                  <text x="40" y="220" fill="#FBBF24" fontSize="10" fontFamily="monospace">04 · MONITOR</text>
                  <text x="40" y="237" fill="#E2E8F0" fontSize="12" fontWeight="600">24/7 SOC &amp; IR</text>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics / Highlights */}
      <section className="bg-white py-16 text-slate-900 border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
              <p className="font-mono text-3xl font-extrabold text-[#07101E]">&lt; 30m</p>
              <p className="mt-2 text-sm font-semibold text-slate-800">
                Emergency Incident Triage
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Direct ConnectLn 24/7 SOC phone escalation to senior responders.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
              <p className="font-mono text-3xl font-extrabold text-[#07101E]">100%</p>
              <p className="mt-2 text-sm font-semibold text-slate-800">
                Manual Verification
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Every VAPT finding is hand-verified with PoC reproduction steps.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
              <p className="font-mono text-3xl font-extrabold text-[#07101E]">45 Days</p>
              <p className="mt-2 text-sm font-semibold text-slate-800">
                Complimentary Re-Testing
              </p>
              <p className="mt-1 text-xs text-slate-600">
                We verify every patch after your team ships remediation.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
              <p className="font-mono text-3xl font-extrabold text-[#07101E]">US &amp; Global</p>
              <p className="mt-2 text-sm font-semibold text-slate-800">
                SF · NYC · London
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Serving fintech, SaaS, healthcare &amp; enterprise engineering teams.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Principles */}
      <section className="bg-white py-20 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#0284C7]">
              OUR PRINCIPLES
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#07101E]">
              Why engineering &amp; leadership teams choose ConnectLn Shield
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A192F]">
                <Terminal className="h-5 w-5 text-[#38BDF8]" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#07101E]">
                Developer-first findings
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                We write reports for engineers, not shelfware. Every ticket
                includes exact endpoints, payload diffs, and framework-native
                code fixes.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A192F]">
                <Shield className="h-5 w-5 text-[#38BDF8]" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#07101E]">
                US &amp; global regulatory fluency
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                From SOC 2 Type II, HIPAA, and PCI DSS v4.0 to CCPA/CPRA, GDPR,
                and ISO 27001, we map legal obligations cleanly to cloud and
                code controls.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A192F]">
                <Users className="h-5 w-5 text-[#38BDF8]" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#07101E]">
                Dual offense &amp; build DNA
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Because our team builds production software alongside conducting
                penetration tests, our recommendations never ignore velocity or
                architecture trade-offs.
              </p>
            </div>
          </div>

          <div className="mt-14 rounded-2xl bg-[#07101E] p-8 sm:p-10 text-white flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h3 className="text-2xl font-bold">
                Ready to baseline your current posture?
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Try our 8-control Security, SOC 2 &amp; GDPR/CCPA Self-Assessment
                or schedule a scoping call with a principal engineer.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/services#assessment"
                className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] px-5 py-3 text-sm font-semibold text-[#07101E] hover:bg-[#5cd0fb]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Start Self-Assessment
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
