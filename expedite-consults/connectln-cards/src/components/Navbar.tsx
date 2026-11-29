"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { KeepsakeLogo } from "./KeepsakeLogo";
import { useLanguage } from "./LanguageProvider";

export function Navbar() {
  const pathname = usePathname();
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t.nav.cards, match: (p: string) => p === "/" || p.startsWith("/cards") },
    {
      href: "/invitations",
      label: t.nav.invitations,
      match: (p: string) => p.startsWith("/invitations") || p.startsWith("/invite"),
    },
    { href: "/how-it-works", label: t.nav.howItWorks, match: (p: string) => p === "/how-it-works" },
    { href: "/pricing", label: t.nav.pricing, match: (p: string) => p === "/pricing" },
    { href: "/track-order", label: t.nav.trackOrder, match: (p: string) => p === "/track-order" },
    { href: "/email", label: t.nav.sendShare, match: (p: string) => p === "/email" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-[#FAF9F7]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Brand */}
        <Link href="/" className="shrink-0 focus:outline-none">
          <KeepsakeLogo />
        </Link>

        {/* Center: Nav Links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {navLinks.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#EFECE6] text-[#1B2A4A] shadow-xs"
                    : "text-[#5A6475] hover:bg-[#F3F1EC] hover:text-[#1B2A4A]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Language Toggle, Avatar, Primary CTA */}
        <div className="flex items-center gap-2.5">
          <div
            className="inline-flex items-center rounded-full border border-[#D8D0C5] bg-[#F3F1EC] p-0.5 text-xs font-semibold"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded-full px-2.5 py-1 transition-all cursor-pointer ${
                lang === "en"
                  ? "bg-[#1B2A4A] text-white shadow-xs"
                  : "text-[#5A6475] hover:text-[#1B2A4A]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("fr")}
              className={`rounded-full px-2.5 py-1 transition-all cursor-pointer ${
                lang === "fr"
                  ? "bg-[#1B2A4A] text-white shadow-xs"
                  : "text-[#5A6475] hover:text-[#1B2A4A]"
              }`}
            >
              FR
            </button>
          </div>

          <Link
            href="/track-order"
            title="Your Orders & Account"
            className="hidden h-9 w-9 items-center justify-center rounded-full bg-[#1B2A4A] text-xs font-bold text-white ring-2 ring-[#E5E0D8] transition hover:ring-[#B8935A] sm:inline-flex"
          >
            C
          </Link>

          <Link
            href="/cards/golden-harvest"
            className="hidden rounded-full bg-[#1B2A4A] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#121D34] sm:inline-flex"
          >
            {t.nav.sendCard}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E0D8] bg-white text-[#1B2A4A] lg:hidden cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E5E0D8] bg-[#FAF9F7] px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1.5">
            {navLinks.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3.5 py-2 text-sm font-medium ${
                    active
                      ? "bg-[#EFECE6] text-[#1B2A4A]"
                      : "text-[#5A6475] hover:bg-[#F3F1EC]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/cards/golden-harvest"
              onClick={() => setMobileOpen(false)}
              className="mt-1 rounded-full bg-[#1B2A4A] px-4 py-2 text-center text-sm font-semibold text-white"
            >
              {t.nav.sendCard}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
