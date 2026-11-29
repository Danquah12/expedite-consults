import React from "react";
import Link from "next/link";
import { ConnectLnLogo } from "./Navbar";
import { MapPin, Mail, Phone, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-[#0A1324] text-slate-300 border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <ConnectLnLogo dark />
            <p className="text-sm text-slate-400 leading-relaxed">
              Boutique executive search, senior engineering recruitment, and US &amp; global HR
              compliance advisory for Series A–D enterprises and multinational tech organizations.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-emerald-400 font-medium">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>FLSA, EEOC &amp; GDPR/CCPA Ready</span>
            </div>
          </div>

          {/* Advisory Practice */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-white mb-4">
              Practice Areas
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/services" className="hover:text-white transition-colors">
                  Tech &amp; Lateral Staffing
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-white transition-colors">
                  Retained Executive Search
                </Link>
              </li>
              <li>
                <Link href="/hr-audit" className="hover:text-white transition-colors">
                  Employment Law &amp; Compliance Advisory
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-white transition-colors">
                  Global Payroll &amp; Equity Operations
                </Link>
              </li>
            </ul>
          </div>

          {/* Portals */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-white mb-4">
              Portals &amp; Tools
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/jobs" className="hover:text-white transition-colors">
                  Open Tech &amp; Leadership Roles
                </Link>
              </li>
              <li>
                <Link href="/candidate" className="hover:text-white transition-colors">
                  Candidate Status Tracker
                </Link>
              </li>
              <li>
                <Link href="/employer" className="hover:text-white transition-colors">
                  Employer ATS Console
                </Link>
              </li>
              <li>
                <Link href="/hr-audit" className="hover:text-white transition-colors">
                  US &amp; Global HR Self-Audit
                </Link>
              </li>
            </ul>
          </div>

          {/* US Headquarters */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-white mb-4">
              US &amp; Global Headquarters
            </h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#2B95D6] shrink-0 mt-0.5" />
                <span>
                  548 Market Street, Suite 4200, San Francisco, CA 94104 · 350 Fifth Ave, New York, NY
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#2B95D6] shrink-0" />
                <a href="mailto:advisory@connectln.app" className="hover:text-white transition-colors">
                  advisory@connectln.app
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#2B95D6] shrink-0" />
                <span>+1 (415) 890-4200</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-7 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} ConnectLn Talent Advisory LLC. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <span>San Francisco · New York · Austin · London</span>
            <Link href="/about" className="hover:text-white transition-colors">
              About ConnectLn
            </Link>
            <Link href="/contact" className="hover:text-white transition-colors">
              Contact Advisory
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
