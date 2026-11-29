import React from "react";
import Link from "next/link";
import { CheckCircle2, ArrowRight, Crown, ShieldCheck } from "lucide-react";
import { readStore } from "@/lib/storage";
import { formatUSD } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PackagesPage() {
  const store = await readStore();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5A623]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#F5A623]">
          <Crown className="h-3.5 w-3.5" />
          ALL-INCLUSIVE TIERS
        </span>
        <h1 className="mt-3 font-serif-luxury text-4xl font-bold text-white sm:text-5xl">
          Curated Wedding Function Packages
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400">
          Every package pairs seamlessly with our Live Redlock Calendar. Choose 25% advance deposit or save 5% extra on 100% full payment.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        {store.packages.map((pkg) => (
          <div
            key={pkg.id}
            className={`flex flex-col justify-between rounded-3xl border p-7 ${
              pkg.id === "pkg-gold"
                ? "border-[#F5A623] bg-gradient-to-b from-[#131C36] to-[#10172C] shadow-2xl shadow-[#F5A623]/15"
                : "border-[#1E2A4A] bg-[#10172C]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#F5A623]">
                  {pkg.tier} Tier
                </span>
                {pkg.badge && (
                  <span className="rounded-full bg-[#F5A623] px-3 py-0.5 text-[11px] font-bold text-[#070B19]">
                    {pkg.badge}
                  </span>
                )}
              </div>

              <h2 className="mt-3 font-serif-luxury text-3xl font-bold text-white">
                {pkg.name}
              </h2>
              <p className="mt-1 text-xs text-slate-400">{pkg.idealGuests}</p>

              <div className="mt-5 border-y border-[#1E2A4A] py-4">
                <span className="text-4xl font-extrabold text-white">
                  {formatUSD(pkg.price)}
                </span>
                <span className="ml-2 text-xs text-slate-400">base function package</span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-300">{pkg.summary}</p>

              <ul className="mt-5 space-y-3 text-sm text-slate-200">
                {pkg.inclusions.map((inc, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 space-y-2.5">
              <Link
                href={`/venues/v1?package=${pkg.id}`}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-4 py-3 text-xs font-extrabold text-[#070B19] transition hover:brightness-110"
              >
                Book at The Plaza - New York
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={`/venues/v2?package=${pkg.id}`}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1E2A4A] bg-[#0B1022] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-[#F5A623] hover:text-[#F5A623]"
              >
                Book at Beverly Hills Estate
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#1E2A4A] bg-[#10172C] p-6 sm:flex-row">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-emerald-400" />
          <div>
            <p className="text-sm font-bold text-white">
              Transparent 8.875% Local &amp; Venue Tax Billing
            </p>
            <p className="text-xs text-slate-400">
              Instant USD invoice &amp; ConnectLn Redlock token generated immediately upon deposit lock.
            </p>
          </div>
        </div>
        <Link
          href="/planner"
          className="rounded-xl border border-[#F5A623]/50 px-4 py-2 text-xs font-bold text-[#F5A623] hover:bg-[#F5A623]/10"
        >
          Open Budget Splitter →
        </Link>
      </div>
    </div>
  );
}
