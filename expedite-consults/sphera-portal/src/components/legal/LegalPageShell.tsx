import React from "react"
import Link from "next/link"
import { ArrowLeft, ShieldCheck } from "lucide-react"

const LEGAL_NAV = [
  { href: "/legal/terms", label: "Terms of Service" },
  { href: "/legal/privacy-policy", label: "Privacy & SMS Policy" },
  { href: "/legal/refund-policy", label: "Refund & Billing Policy" },
  { href: "/legal/disclaimers", label: "Noctis Disclaimers" },
  { href: "/legal/dmca", label: "DMCA & Copyright" },
  { href: "/pricing", label: "Plans & Pricing" },
]

export function LegalPageShell({
  activeHref,
  badge,
  title,
  subtitle,
  lastUpdated = "December 11, 2026",
  children,
}: {
  activeHref: string
  badge: string
  title: string
  subtitle: string
  lastUpdated?: string
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-zinc-900">
      <header className="sticky top-0 z-30 border-b border-zinc-200/90 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/connectin"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-zinc-50 hover:bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-800 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to ConnectLn</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>ConnectLn Trust &amp; Legal Center</span>
            </span>
          </div>
          <nav className="flex flex-wrap items-center gap-1.5">
            {LEGAL_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  activeHref === item.href
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-10 shadow-xs space-y-8">
          <div className="border-b border-zinc-200 pb-6 space-y-2">
            <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              {badge}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950">
              {title}
            </h1>
            <p className="text-sm text-zinc-600 leading-relaxed">{subtitle}</p>
            <p className="text-xs font-medium text-zinc-500 pt-1">
              Operated by <strong>Expedite Consults, LLC</strong> · Effective &amp; Last Updated: {lastUpdated}
            </p>
          </div>

          <div className="space-y-6 text-sm leading-relaxed text-zinc-800">
            {children}
          </div>

          <div className="border-t border-zinc-200 pt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
            <span>© 2026 Expedite Consults, LLC (ConnectLn &amp; Noctis Frontiers). All rights reserved.</span>
            <span>
              Legal &amp; Compliance Contact:{" "}
              <a href="mailto:asiedudanquah@gmail.com" className="font-semibold text-[#0A66C2] hover:underline">
                asiedudanquah@gmail.com
              </a>
            </span>
          </div>
        </div>
      </main>
    </div>
  )
}
