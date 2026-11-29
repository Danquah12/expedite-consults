"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

interface NavbarProps {
  onOpenConsultation?: () => void;
}

export function ClMonogram({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="clBlueGrad" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B6EF6" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="40" height="40" rx="11" fill="url(#clBlueGrad)" />
      <rect
        x="2.75"
        y="2.75"
        width="38.5"
        height="38.5"
        rx="10.25"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.5"
      />
      {/* Architectural C */}
      <path
        d="M20.2 15.4C19.2 14.5 17.8 14 16.2 14C12.9 14 10.5 16.6 10.5 21.5C10.5 26.4 12.9 29 16.2 29C17.8 29 19.2 28.5 20.2 27.6"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Architectural L */}
      <path
        d="M24.8 14.2V29H32.5"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32.5" cy="14.5" r="1.5" fill="#93C5FD" />
    </svg>
  );
}

const NAV_LINKS = [
  { label: "Services", href: "/#services" },
  { label: "Portfolio", href: "/#portfolio" },
  { label: "Process", href: "/#process" },
  { label: "About", href: "/#about" },
];

export default function Navbar({ onOpenConsultation }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleCtaClick = () => {
    setMobileOpen(false);
    if (onOpenConsultation) {
      onOpenConsultation();
      return;
    }
    const target = document.getElementById("consultation");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    } else {
      window.location.href = "/#consultation";
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#D8DDE6] bg-[#EEF0F4]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-3 focus:outline-none"
          aria-label="ConnectLn Studio Home"
        >
          <ClMonogram className="h-10 w-10 transition-transform duration-200 group-hover:scale-105" />
          <div className="flex flex-col leading-none">
            <span className="text-[15px] font-extrabold tracking-[0.04em] text-[#0F172A]">
              CONNECTLN
            </span>
            <span className="mt-1 text-[10px] font-bold tracking-[0.18em] text-[#475569]">
              STUDIO
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-[14px] font-semibold text-[#334155] transition-colors hover:text-[#2563EB]"
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={handleCtaClick}
            className="cursor-pointer rounded-full bg-[#2563EB] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm shadow-[#2563EB]/25 transition-all hover:bg-[#3B6EF6] hover:shadow-md hover:shadow-[#3B6EF6]/30 active:scale-[0.98]"
          >
            Get Free Consultation
          </button>
        </nav>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white/80 p-2 text-slate-700 md:hidden"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-[#F3F4F6] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200/70 hover:text-[#2563EB]"
              >
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={handleCtaClick}
              className="mt-1 w-full cursor-pointer rounded-full bg-[#2563EB] px-5 py-2.5 text-center text-sm font-semibold text-white shadow-sm"
            >
              Get Free Consultation
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
