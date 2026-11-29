import React from "react";
import Link from "next/link";
import { ShieldCheck, TrendingDown, Scale } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#071022] text-slate-300 border-t border-slate-800/80">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="text-base font-extrabold tracking-tight text-white">
                CONNECTLN <span className="text-[#3B82F6]">MOTORS</span>
              </span>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold tracking-widest text-slate-300 uppercase">
                Smart Car Market
              </span>
            </div>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-400">
              ConnectLn Motors analyzes real-time retail market transactions,
              trim specs, and mileage depreciation curves across USA &amp; Global
              markets so every buyer knows the ConnectLn Market Value before
              stepping onto a lot.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
              <span>motors.connectln.app</span>
              <span>·</span>
              <a
                href="mailto:concierge@connectln.app"
                className="text-slate-300 hover:text-white transition-colors"
              >
                concierge@connectln.app
              </a>
              <span>·</span>
              <a
                href="tel:+13125550192"
                className="text-slate-300 hover:text-white transition-colors"
              >
                +1 (312) 555-0192
              </a>
            </div>
            <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                Verified Deal Grading
              </span>
              <span className="inline-flex items-center gap-1.5">
                <TrendingDown className="h-4 w-4 text-[#3B82F6]" />
                Real-Time Market Comps
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Scale className="h-4 w-4 text-[#F59E0B]" />
                Zero Hidden Markups
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Marketplace
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/inventory" className="hover:text-white transition-colors">
                  Search Used Cars
                </Link>
              </li>
              <li>
                <Link href="/great-deals" className="hover:text-white transition-colors">
                  Verified Great Deals
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-white transition-colors">
                  Side-by-Side Compare
                </Link>
              </li>
              <li>
                <Link href="/sell" className="hover:text-white transition-colors">
                  Sell Your Car
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Deal Tiers
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link
                  href="/inventory?dealRating=Great+Deal"
                  className="inline-flex items-center gap-1.5 hover:text-white"
                >
                  <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                  Great Deal (10%+ Below)
                </Link>
              </li>
              <li>
                <Link
                  href="/inventory?dealRating=Good+Deal"
                  className="inline-flex items-center gap-1.5 hover:text-white"
                >
                  <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                  Good Deal (3–9% Below)
                </Link>
              </li>
              <li>
                <Link
                  href="/inventory?dealRating=Fair+Price"
                  className="inline-flex items-center gap-1.5 hover:text-white"
                >
                  <span className="h-2 w-2 rounded-full bg-slate-400" />
                  Fair Price (Market Range)
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} ConnectLn Motors · Smart Car Market. All rights reserved.</p>
          <p>USA &amp; Global · Transparent ConnectLn Market Value intelligence.</p>
        </div>
      </div>
    </footer>
  );
}
