"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

export function ConnectLnLogo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 group shrink-0">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-[#0A1324] shadow-sm ring-1 ring-slate-200/60 group-hover:ring-[#2B95D6]/60 transition-all">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12.5 5.5C8.9 5.5 6 8.4 6 12C6 15.6 8.9 18.5 12.5 18.5"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M14.5 6.5V17.5H19.5"
            stroke="#2B95D6"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18.5" cy="6.5" r="2.1" fill="#14B8A6" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`text-[19px] font-extrabold tracking-tight ${
            dark ? "text-white" : "text-[#0A1324]"
          }`}
        >
          Connect<span className="text-[#0284C7]">Ln</span>
        </span>
        <span
          className={`text-[9.5px] font-bold tracking-[0.2em] uppercase mt-0.5 ${
            dark ? "text-slate-400" : "text-slate-500"
          }`}
        >
          TALENT ADVISORY
        </span>
      </div>
    </Link>
  );
}

const NAV_LINKS = [
  { label: "Services", href: "/services" },
  { label: "Search Jobs", href: "/jobs" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200 shadow-[0_1px_3px_rgba(10,19,36,0.04)]">
      {/* Top Executive Utility Strip */}
      <div className="bg-[#0A1324] text-slate-300 text-xs border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="font-medium text-slate-200 tracking-wide">
              ConnectLn Talent | Tech Staffing, Executive Search &amp; Global HR Compliance
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-300 font-medium">
            <span>San Francisco, CA · New York, NY · advisory@connectln.app</span>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <ConnectLnLogo />

          {/* Center Nav Links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm font-semibold transition-colors ${
                    active
                      ? "text-[#0284C7]"
                      : "text-slate-600 hover:text-[#0A1324]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden lg:flex items-center gap-2.5">
            <Link
              href="/candidate"
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                pathname === "/candidate"
                  ? "border-[#0284C7] text-[#0284C7] bg-sky-50"
                  : "border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              Candidate Login
            </Link>
            <Link
              href="/employer"
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#0F172A] text-white hover:bg-[#1E293B] transition-colors shadow-xs"
            >
              Employer Console
            </Link>
            <Link
              href="/hr-audit"
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#2B95D6] text-white hover:bg-[#0284C7] transition-colors shadow-xs"
            >
              Request HR Audit
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center rounded-lg p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-2 rounded-lg text-sm font-semibold ${
                  pathname === link.href
                    ? "bg-sky-50 text-[#0284C7]"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            <Link
              href="/candidate"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center px-4 py-2.5 rounded-lg text-sm font-semibold border border-slate-200 text-slate-800 hover:bg-slate-50"
            >
              Candidate Login
            </Link>
            <Link
              href="/employer"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#0F172A] text-white"
            >
              Employer Console
            </Link>
            <Link
              href="/hr-audit"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#2B95D6] text-white"
            >
              Request HR Audit
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
