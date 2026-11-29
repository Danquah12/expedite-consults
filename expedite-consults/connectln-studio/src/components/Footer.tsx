import React from "react";
import Link from "next/link";
import { Globe, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { ClMonogram } from "./Navbar";

export default function Footer() {
  return (
    <footer className="border-t border-[#1F2430] bg-[#080A0E] text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3">
              <ClMonogram className="h-9 w-9" />
              <div className="leading-none">
                <div className="text-sm font-extrabold tracking-[0.05em] text-white">
                  CONNECTLN
                </div>
                <div className="mt-1 text-[10px] font-semibold tracking-[0.18em] text-[#7BA4FF]">
                  STUDIO
                </div>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Enterprise software engineering, cross-platform mobile apps, AI workflow systems, and high-ROAS digital growth campaigns engineered for modern US &amp; global organizations.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-[#3B6EF6]" />
                studio.connectln.app
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#3B6EF6]" />
                studio@connectln.app
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-[#3B6EF6]" />
                +1 (415) 555-0182
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" />
                SOC2-Aligned Delivery
              </span>
            </div>
            <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-[#7BA4FF]" />
              San Francisco, CA &middot; New York, NY &middot; London, UK
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-200">
              Capabilities
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/#services" className="hover:text-[#7BA4FF]">
                  Custom Software
                </Link>
              </li>
              <li>
                <Link href="/#services" className="hover:text-[#7BA4FF]">
                  Mobile Engineering
                </Link>
              </li>
              <li>
                <Link href="/#services" className="hover:text-[#7BA4FF]">
                  AI &amp; LLM Integration
                </Link>
              </li>
              <li>
                <Link href="/#services" className="hover:text-[#7BA4FF]">
                  Growth &amp; Influencers
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-200">
              Company
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/#portfolio" className="hover:text-[#7BA4FF]">
                  Case Studies
                </Link>
              </li>
              <li>
                <Link href="/#process" className="hover:text-[#7BA4FF]">
                  Delivery Roadmap
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-[#7BA4FF]">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/#consultation" className="hover:text-[#7BA4FF]">
                  Free Consultation
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#1F2430] pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} ConnectLn Studio. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <span>HQ &amp; Hubs: San Francisco, CA &middot; New York, NY &middot; London, UK</span>
            <Link
              href="/consultations"
              className="text-slate-500 underline decoration-slate-700 underline-offset-4 transition-colors hover:text-[#7BA4FF]"
            >
              Inquiries Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
