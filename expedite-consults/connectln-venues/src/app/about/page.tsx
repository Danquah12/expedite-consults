import React from "react";
import Link from "next/link";
import { ShieldCheck, Crown, CalendarCheck2, Sparkles, ArrowRight } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[#1E2A4A] bg-gradient-to-br from-[#10172C] to-[#070B19] p-8 sm:p-12">
        <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#F5A623]">
          OUR STORY &amp; ARCHITECTURE
        </span>
        <h1 className="mt-3 font-serif-luxury text-4xl font-bold text-white sm:text-5xl">
          Reimagining Luxury Wedding Venue Bookings with Zero Date Conflict
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-300">
          ConnectLn Venues was founded to replace weeks of opaque banquet negotiations and verbal date holds with live inventory, upfront USD &amp; tax clarity, and distributed atomic date locking.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#1E2A4A] bg-[#0B1022] p-5">
            <ShieldCheck className="h-7 w-7 text-emerald-400" />
            <h2 className="mt-3 font-serif-luxury text-xl font-bold text-white">
              ConnectLn Redlock Engine
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Every venue + date slot acquires an atomic lock token during checkout so two couples can never book the same prime wedding date.
            </p>
          </div>

          <div className="rounded-2xl border border-[#1E2A4A] bg-[#0B1022] p-5">
            <Crown className="h-7 w-7 text-[#F5A623]" />
            <h2 className="mt-3 font-serif-luxury text-xl font-bold text-white">
              Verified Estates &amp; Ballrooms
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Every property across New York, Los Angeles, Napa Valley, Asheville, Banff, and Lake Como undergoes a 42-point hospitality &amp; acoustic audit.
            </p>
          </div>

          <div className="rounded-2xl border border-[#1E2A4A] bg-[#0B1022] p-5">
            <CalendarCheck2 className="h-7 w-7 text-sky-400" />
            <h2 className="mt-3 font-serif-luxury text-xl font-bold text-white">
              25% Advance Lock
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Secure your celebration date immediately with a 25% deposit and settle the balance 15 days before your event—or save 5% extra with full pay.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/venues/v1"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-5 py-3 text-xs font-bold text-[#070B19]"
          >
            <Sparkles className="h-4 w-4" />
            Try Live Calendar at The Plaza
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/partner"
            className="inline-flex items-center gap-2 rounded-xl border border-[#1E2A4A] bg-[#0B1022] px-5 py-3 text-xs font-bold text-white hover:border-[#F5A623]"
          >
            Partner Your Venue With Us
          </Link>
        </div>
      </div>
    </div>
  );
}
