import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  GitBranch,
  Lock,
  PhoneCall,
  Server,
} from "lucide-react";
import { ExecutiveSummaryCard } from "@/components/ExecutiveSummaryCard";
import {
  ConsultationTriggerButton,
  HeroButtons,
  PostureTeaserSection,
} from "@/components/HomeClientSections";
import { LiveSecurityScanner } from "@/components/LiveSecurityScanner";
import { ServiceIcon } from "@/components/ServiceIcon";
import { readStore } from "@/lib/storage";
import { AssessmentFinding } from "@/lib/types";

export const dynamic = "force-dynamic";

const HERO_ILLUSTRATIVE_FINDINGS: AssessmentFinding[] = [
  {
    id: "hero-1",
    label: "Admin panel exposed to the internet",
    severity: "Critical",
    recommendation: "Restrict the admin panel behind VPN or zero-trust access.",
  },
  {
    id: "hero-2",
    label: "MFA missing on 4 email accounts",
    severity: "High",
    recommendation: "Enforce MFA on all executive and admin mailboxes.",
  },
  {
    id: "hero-3",
    label: "DMARC policy not enforced",
    severity: "Medium",
    recommendation: "Transition DMARC from p=none to p=reject.",
  },
  {
    id: "hero-4",
    label: "Backups restored successfully",
    severity: "Pass",
    recommendation: "Immutable snapshots verified.",
  },
];

export default async function HomePage() {
  const store = await readStore();
  const services = store.services;
  const recentArticles = store.articles.slice(0, 3);

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-cyber-grid text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            {/* Left column */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/30 bg-[#0B253B]/80 px-3.5 py-1.5">
                <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BAE6FD]">
                  CYBER SECURITY PLATFORM · SERVING ENTERPRISES ACROSS THE USA &amp; GLOBALLY
                </span>
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                Protect your business.{" "}
                <span className="block text-[#38BDF8]">
                  Build software that stays secure.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                We find and fix the weaknesses attackers look for — in your
                network, cloud and applications — and engineer new software with
                security built in from the first line of code.
              </p>

              <HeroButtons />

              {/* Bottom incident helpline */}
              <div className="mt-8 inline-flex flex-wrap items-center gap-2.5 rounded-xl border border-white/10 bg-[#0B172A]/80 px-4 py-2.5 text-sm">
                <span className="text-slate-300">
                  Dealing with an incident right now?
                </span>
                <a
                  href="tel:+14155550199"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#38BDF8] hover:underline"
                >
                  <PhoneCall className="h-4 w-4 text-emerald-400" />
                  ConnectLn 24/7 SOC +1 (415) 555-0199
                </a>
              </div>
            </div>

            {/* Right column: Executive Summary Glass Card */}
            <div className="lg:col-span-6">
              <ExecutiveSummaryCard
                findings={HERO_ILLUSTRATIVE_FINDINGS}
                statusLabel="Action needed"
                nextStep="Next step: restrict the admin panel to VPN and enforce MFA this week."
                caption="Illustrative example of the findings summary in our reports."
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. WHAT WE PROTECT — Cyber Security (Crisp Pure White) */}
      <section className="bg-white py-20 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#0284C7]">
                WHAT WE PROTECT
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#07101E] sm:text-4xl">
                Cyber Security
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Cyber security solutions that find the weaknesses before attackers
                do, close them, and keep watch so the next one is caught early.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0369A1] shrink-0"
            >
              All services
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <Link
                key={service.slug}
                href={`/services#${service.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all hover:border-[#38BDF8]/60 hover:shadow-[0_14px_34px_-12px_rgba(7,16,30,0.12)]"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A192F] shadow-sm transition-transform group-hover:scale-105">
                    <ServiceIcon
                      iconKey={service.iconKey}
                      className="h-5 w-5 text-[#38BDF8]"
                    />
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-[#07101E] group-hover:text-[#0284C7] transition-colors">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {service.shortDescription}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7]">
                  Learn more
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. LIVE DOMAIN SECURITY SCANNER & US CISA KEV FEED */}
      <LiveSecurityScanner />

      {/* 4. INTERACTIVE POSTURE SELF-ASSESSMENT TEASER */}
      <PostureTeaserSection />

      {/* 4. SECURE SOFTWARE ENGINEERING SHOWCASE */}
      <section className="bg-[#07101E] py-20 text-white bg-cyber-grid-subtle">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            {/* Left column */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
                  SECURE SOFTWARE ENGINEERING
                </p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Software engineered with security built into every layer
                </h2>
                <p className="mt-3 text-base leading-relaxed text-slate-300">
                  Beyond testing existing systems, ConnectLn Shield partners with
                  CTOs and product leaders to architect and ship high-assurance
                  web platforms, APIs, and SOC 2 / GDPR-compliant customer portals.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#0B172A]/85 p-4">
                  <Lock className="h-5 w-5 text-[#38BDF8]" />
                  <h3 className="mt-2.5 text-sm font-semibold text-white">
                    Zero-Trust Auth &amp; Tenant Isolation
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Strict RBAC, short-lived signed tokens, and repository-enforced
                    tenant scoping to prevent BOLA/IDOR.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B172A]/85 p-4">
                  <GitBranch className="h-5 w-5 text-[#38BDF8]" />
                  <h3 className="mt-2.5 text-sm font-semibold text-white">
                    Hardened CI/CD Release Gates
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Automated SAST, secret scanning, container signing, and
                    dependency SBOMs on every pull request.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B172A]/85 p-4">
                  <Server className="h-5 w-5 text-[#38BDF8]" />
                  <h3 className="mt-2.5 text-sm font-semibold text-white">
                    Encrypted Data &amp; Audit Trails
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Field-level KMS encryption, PII-scrubbed telemetry, and
                    tamper-evident audit trails ready for SOC 2 &amp; ISO 27001.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B172A]/85 p-4">
                  <Cpu className="h-5 w-5 text-[#38BDF8]" />
                  <h3 className="mt-2.5 text-sm font-semibold text-white">
                    Threat-Modeled Architecture
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Payment flows, webhooks, and admin operations verified
                    against attacker abuse cases before launch.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <ConsultationTriggerButton
                  label="Discuss a secure build"
                  serviceFocus="Secure Software Engineering"
                />
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-200 hover:text-[#38BDF8]"
                >
                  See our engineering methodology
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Right column: Bespoke SVG Security-by-Design Architecture Blueprint */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-white/12 bg-[#0B172A]/95 p-6 shadow-2xl">
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#38BDF8]">
                      REFERENCE ARCHITECTURE
                    </p>
                    <h3 className="text-base font-semibold text-white">
                      ConnectLn Shield Security-by-Design Pipeline
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    OWASP ASVS L2
                  </span>
                </div>

                <div className="mt-5">
                  <svg
                    viewBox="0 0 560 320"
                    className="w-full h-auto"
                    role="img"
                    aria-label="ConnectLn Shield Security-by-Design Pipeline Architecture Diagram"
                  >
                    <defs>
                      <linearGradient id="pipeGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
                        <stop offset="100%" stopColor="#22B8CF" stopOpacity="0.9" />
                      </linearGradient>
                    </defs>

                    {/* Background grid accents */}
                    <rect
                      x="8"
                      y="8"
                      width="544"
                      height="304"
                      rx="14"
                      fill="#07101E"
                      stroke="rgba(56,189,248,0.18)"
                    />

                    {/* Connecting arrows */}
                    <path
                      d="M158 88 L202 88 M358 88 L402 88 M280 128 L280 176 M158 228 L202 228 M358 228 L402 228"
                      stroke="url(#pipeGrad)"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />

                    {/* Node 1: Edge & WAF */}
                    <rect x="24" y="44" width="134" height="86" rx="10" fill="#0E223A" stroke="#38BDF8" strokeOpacity="0.45" />
                    <text x="36" y="68" fill="#38BDF8" fontSize="10" fontFamily="monospace">01 · EDGE</text>
                    <text x="36" y="88" fill="#FFFFFF" fontSize="13" fontWeight="700">Zero-Trust Edge</text>
                    <text x="36" y="106" fill="#94A3B8" fontSize="10">WAF · mTLS · VPN Gate</text>

                    {/* Node 2: Auth & API */}
                    <rect x="202" y="44" width="156" height="86" rx="10" fill="#0E223A" stroke="#38BDF8" strokeOpacity="0.65" />
                    <text x="216" y="68" fill="#38BDF8" fontSize="10" fontFamily="monospace">02 · IDENTITY</text>
                    <text x="216" y="88" fill="#FFFFFF" fontSize="13" fontWeight="700">Scoped API Guard</text>
                    <text x="216" y="106" fill="#94A3B8" fontSize="10">FIDO2 · RBAC · Anti-BOLA</text>

                    {/* Node 3: App Core */}
                    <rect x="402" y="44" width="134" height="86" rx="10" fill="#0E223A" stroke="#22B8CF" strokeOpacity="0.45" />
                    <text x="414" y="68" fill="#38BDF8" fontSize="10" fontFamily="monospace">03 · RUNTIME</text>
                    <text x="414" y="88" fill="#FFFFFF" fontSize="13" fontWeight="700">Hardened Core</text>
                    <text x="414" y="106" fill="#94A3B8" fontSize="10">DTOs · Strict CSP</text>

                    {/* Node 4: CI/CD Gate */}
                    <rect x="24" y="184" width="134" height="86" rx="10" fill="#0B192E" stroke="#34D399" strokeOpacity="0.45" />
                    <text x="36" y="208" fill="#34D399" fontSize="10" fontFamily="monospace">04 · DEVSECOPS</text>
                    <text x="36" y="228" fill="#FFFFFF" fontSize="13" fontWeight="700">CI/CD Security</text>
                    <text x="36" y="246" fill="#94A3B8" fontSize="10">SAST · Secrets · SBOM</text>

                    {/* Node 5: Encrypted Vault */}
                    <rect x="202" y="184" width="156" height="86" rx="10" fill="#0B192E" stroke="#38BDF8" strokeOpacity="0.45" />
                    <text x="216" y="208" fill="#38BDF8" fontSize="10" fontFamily="monospace">05 · DATA &amp; PRIVACY</text>
                    <text x="216" y="228" fill="#FFFFFF" fontSize="13" fontWeight="700">GDPR &amp; Vault</text>
                    <text x="216" y="246" fill="#94A3B8" fontSize="10">KMS · Immutable Backup</text>

                    {/* Node 6: 24/7 Watch */}
                    <rect x="402" y="184" width="134" height="86" rx="10" fill="#0B192E" stroke="#FBBF24" strokeOpacity="0.45" />
                    <text x="414" y="208" fill="#FBBF24" fontSize="10" fontFamily="monospace">06 · SOC WATCH</text>
                    <text x="414" y="228" fill="#FFFFFF" fontSize="13" fontWeight="700">SIEM &amp; IR Ready</text>
                    <text x="414" y="246" fill="#94A3B8" fontSize="10">365d Logs · EDR Alerts</text>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. RECENT SECURITY ADVISORIES (White) */}
      <section className="bg-white py-20 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#0284C7]">
                RESEARCH &amp; ADVISORIES
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#07101E]">
                Practical guidance from the field
              </h2>
            </div>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0369A1]"
            >
              Read all advisories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {recentArticles.map((article) => (
              <Link
                key={article.id}
                href={`/blog?article=${article.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-[#38BDF8]/60 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-[#0A192F] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#38BDF8]">
                      {article.category}
                    </span>
                    <span className="text-slate-500">{article.readTime}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#07101E] group-hover:text-[#0284C7] transition-colors leading-snug">
                    {article.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {article.summary}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between pt-4 border-t border-slate-100 text-xs text-slate-500">
                  <span>{article.author}</span>
                  <span className="font-semibold text-[#0284C7] inline-flex items-center gap-1">
                    Read advisory <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
