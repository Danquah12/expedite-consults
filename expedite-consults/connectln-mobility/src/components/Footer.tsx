import React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { ConnectLnCrestLogo } from "./BrandVisuals";

export function Footer() {
  return (
    <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand & License */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-3">
              <ConnectLnCrestLogo className="w-11 h-11" />
              <div className="flex flex-col leading-none">
                <span className="text-lg font-extrabold tracking-tight text-white">
                  CONNECTLN
                </span>
                <span className="text-[11px] font-extrabold tracking-[0.22em] text-[#EF4444] uppercase mt-1">
                  GLOBAL MOBILITY
                </span>
              </div>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed">
              Certified global talent &amp; immigration advisory delivering ethical, transparent international placements, university admissions, and visa services across 15+ countries.
            </p>
            <div className="inline-flex items-start gap-2.5 rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-xs">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Certified Global Advisory</p>
                <p className="text-slate-400 mt-0.5">
                  License No: US-DOL-2026-88412
                </p>
              </div>
            </div>
          </div>

          {/* Global Pathways */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">
              Visa &amp; Career Pathways
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/jobs-abroad" className="hover:text-white transition-colors">
                  Global Jobs &amp; Sponsorships
                </Link>
              </li>
              <li>
                <Link href="/study-visa" className="hover:text-white transition-colors">
                  Global Study Visa Guides
                </Link>
              </li>
              <li>
                <Link href="/visit-visa" className="hover:text-white transition-colors">
                  Business &amp; Visit Visas
                </Link>
              </li>
              <li>
                <Link href="/contact#tracker" className="hover:text-white transition-colors">
                  Track Application Status
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Book Free Assessment
                </Link>
              </li>
            </ul>
          </div>

          {/* Destinations */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">
              Key Destinations
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>United States (H-1B, O-1, EB-3, F-1)</li>
              <li>United Kingdom &amp; Ireland</li>
              <li>Germany, Switzerland &amp; Schengen</li>
              <li>Canada (Express Entry &amp; LMIA)</li>
              <li>Singapore, Australia &amp; Japan</li>
            </ul>
          </div>

          {/* Global HQ Contact */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">
              Global Headquarters
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#EF4444] shrink-0 mt-1" />
                <span className="text-slate-400">
                  350 Fifth Avenue, Suite 4210, New York, NY 10118 · Hubs: London, UK · Toronto, Canada · Singapore
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <a href="tel:+12125550194" className="font-semibold text-white hover:underline">
                  +1 (212) 555-0194
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                <a
                  href="mailto:mobility@connectln.app"
                  className="text-slate-300 hover:text-white"
                >
                  mobility@connectln.app
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-7 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} ConnectLn Global Mobility (mobility.connectln.app). All rights reserved.
          </p>
          <p>
            Certified Global Talent &amp; Immigration Advisory (USA &amp; International).
          </p>
        </div>
      </div>
    </footer>
  );
}
