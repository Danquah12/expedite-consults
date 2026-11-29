import React from "react";
import Link from "next/link";
import { ShieldCheck, Sparkles, PhoneCall, Mail, Globe } from "lucide-react";
import { BrandMark } from "./BrandMark";

export function Footer() {
  return (
    <footer className="border-t border-[#1E2A4A] bg-[#050814] text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <BrandMark size="md" />
              <div>
                <span className="font-serif-luxury text-xl font-bold text-white">
                  ConnectLn Venues
                </span>
                <span className="block text-[10px] uppercase tracking-[0.2em] text-[#F5A623]">
                  US Ballrooms by ZIP Code
                </span>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              America&apos;s premier grand ballroom discovery and atomic date-locking platform—search by US ZIP code so no celebration date is ever double-booked.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              Protected by ConnectLn Redlock Slot Engine
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-white">
              Explore Curations
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/venues" className="hover:text-[#F5A623] transition">Verified Wedding Venues</Link></li>
              <li><Link href="/resorts" className="hover:text-[#F5A623] transition">Destination Resorts</Link></li>
              <li><Link href="/vendors" className="hover:text-[#F5A623] transition">Elite Wedding Vendors</Link></li>
              <li><Link href="/packages" className="hover:text-[#F5A623] transition">Turnkey Packages</Link></li>
              <li><Link href="/planner" className="hover:text-[#F5A623] transition">Budget &amp; Checklist Planner</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-white">
              Top US ZIP Hubs
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/venues?zip=10019&radius=100" className="hover:text-[#F5A623] transition">New York · ZIP 10019</Link></li>
              <li><Link href="/venues?zip=90210&radius=100" className="hover:text-[#F5A623] transition">Beverly Hills · ZIP 90210</Link></li>
              <li><Link href="/venues?zip=60603&radius=100" className="hover:text-[#F5A623] transition">Chicago · ZIP 60603</Link></li>
              <li><Link href="/venues?zip=33140&radius=100" className="hover:text-[#F5A623] transition">Miami Beach · ZIP 33140</Link></li>
              <li><Link href="/venues?zip=75202&radius=100" className="hover:text-[#F5A623] transition">Dallas · ZIP 75202</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-white">
              Concierge &amp; Partners
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2">
                <PhoneCall className="h-4 w-4 text-[#F5A623]" />
                +1 (310) 555-0188
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#F5A623]" />
                concierge@connectln.app
              </li>
              <li className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#F5A623]" />
                venues.connectln.app
              </li>
              <li className="pt-2">
                <Link
                  href="/partner"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5A623]/40 bg-[#10172C] px-4 py-2 text-xs font-semibold text-[#F5A623] hover:bg-[#F5A623]/10 transition"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  List Your Property
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#1E2A4A] pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} ConnectLn Venues LLC. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/offers" className="hover:text-slate-300">Seasonal Offers</Link>
            <Link href="/blog" className="hover:text-slate-300">Wedding Journal</Link>
            <Link href="/about" className="hover:text-slate-300">About</Link>
            <Link href="/contact" className="hover:text-slate-300">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
