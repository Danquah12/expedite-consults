"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, MessageSquare, Phone, X } from "lucide-react";
import { ConnectLnCrestLogo } from "./BrandVisuals";
import { useConsultationModal } from "./ConsultationProvider";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/jobs-abroad", label: "Jobs Abroad" },
  { href: "/study-visa", label: "Study Visa" },
  { href: "/visit-visa", label: "Visit Visa" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const { openModal } = useConsultationModal();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-2xs">
      {/* Subtle Top Regulatory Strip */}
      <div className="bg-[#17307A] text-white text-[11px] py-1.5 px-4 hidden sm:block">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <span className="font-medium text-blue-100">
            Certified Global Talent &amp; Immigration Advisory •{" "}
            <strong className="text-white font-semibold">
              License No: US-DOL-2026-88412
            </strong>
          </span>
          <span className="text-blue-100 truncate">
            New York, NY (Global HQ) · London, UK · Toronto, Canada · Singapore
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Left: Emblem crest + stacked brand */}
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <ConnectLnCrestLogo className="w-11 h-11 transition-transform group-hover:scale-105" />
          <div className="flex flex-col leading-none">
            <span className="text-lg sm:text-[19px] font-extrabold tracking-tight text-[#1E3A8A]">
              CONNECTLN
            </span>
            <span className="text-[11px] font-extrabold tracking-[0.22em] text-[#D92D20] uppercase mt-1">
              GLOBAL MOBILITY
            </span>
          </div>
        </Link>

        {/* Center Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main Navigation">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  active
                    ? "text-[#1E3A8A] bg-blue-50/90"
                    : "text-slate-600 hover:text-[#1E3A8A] hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Phone + Red Live Concierge Button */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <a
            href="tel:+12125550194"
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-800 hover:text-[#1E3A8A] transition-colors px-2 py-1.5"
          >
            <span className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1E3A8A]">
              <Phone className="w-4 h-4" />
            </span>
            <span>+1 (212) 555-0194</span>
          </a>

          <button
            type="button"
            onClick={() =>
              openModal({
                title: "ConnectLn Live Concierge",
                defaultService: "Live Concierge",
              })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#D92D20] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#b92217] transition-all cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Live Concierge</span>
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`block px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                  active
                    ? "bg-blue-50 text-[#1E3A8A]"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
            <a
              href="tel:+12125550194"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-800"
            >
              <Phone className="w-4 h-4 text-[#1E3A8A]" />
              +1 (212) 555-0194
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openModal({
                  title: "ConnectLn Live Concierge",
                  defaultService: "Live Concierge",
                });
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D92D20] px-4 py-2.5 text-sm font-bold text-white"
            >
              <MessageSquare className="w-4 h-4" />
              Live Concierge
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
