"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Menu, X, LogOut, UserCheck } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { SearchModal } from "./SearchModal";
import { useAuth } from "./AuthContext";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Venues", href: "/venues" },
  { label: "Resorts", href: "/resorts" },
  { label: "Vendors", href: "/vendors" },
  { label: "Packages", href: "/packages" },
  { label: "Wedding Planner", href: "/planner" },
  { label: "Offers", href: "/offers" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, openAuthModal, logout } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#1E2A4A]/90 bg-[#070B19]/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3 lg:px-6">
          {/* Logo Badge */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5 group">
            <BrandMark size="md" />
            <div className="leading-none">
              <span className="font-serif-luxury text-xl font-bold tracking-wide text-white group-hover:text-[#F5A623] transition">
                ConnectLn
              </span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.22em] text-[#F5A623]">
                US Ballrooms by ZIP
              </span>
            </div>
          </Link>

          {/* Center Nav Links */}
          <nav className="hidden xl:flex items-center gap-1" aria-label="Main navigation">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition ${
                    active
                      ? "bg-[#131C36] text-[#F5A623]"
                      : "text-slate-300 hover:bg-[#10172C] hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#1E2A4A] bg-[#10172C] text-slate-300 transition hover:border-[#F5A623] hover:text-[#F5A623]"
              aria-label="Open quick search"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              href="/partner"
              className="hidden sm:inline-flex items-center rounded-full border border-[#F5A623]/45 bg-[#10172C] px-3.5 py-1.5 text-xs font-semibold text-[#F5A623] transition hover:bg-[#F5A623]/10"
            >
              Partner With Us
            </Link>

            {user ? (
              <div className="hidden sm:flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                  <UserCheck className="h-3.5 w-3.5" />
                  {user.name.split(" ")[0]}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#1E2A4A] bg-[#10172C] text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300"
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:text-[#F5A623]"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal("register")}
                  className="rounded-full bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-4 py-1.5 text-xs font-bold text-[#070B19] shadow-md shadow-[#F5A623]/25 transition hover:brightness-110"
                >
                  Register
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="inline-flex xl:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#1E2A4A] bg-[#10172C] text-slate-200"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        {mobileOpen && (
          <div className="border-t border-[#1E2A4A] bg-[#0B1022] px-4 py-4 xl:hidden">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                    className={`rounded-xl px-3 py-2 text-xs font-medium ${
                      active
                        ? "bg-[#131C36] text-[#F5A623]"
                        : "bg-[#10172C]/70 text-slate-300"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#1E2A4A] pt-3">
              <Link
                href="/partner"
                onClick={() => setMobileOpen(false)}
                className="rounded-full border border-[#F5A623]/50 px-3.5 py-1.5 text-xs font-semibold text-[#F5A623]"
              >
                Partner With Us
              </Link>
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="rounded-full border border-rose-500/40 px-3.5 py-1.5 text-xs font-semibold text-rose-300"
                >
                  Sign Out ({user.name})
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      openAuthModal("login");
                      setMobileOpen(false);
                    }}
                    className="rounded-full border border-[#1E2A4A] px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      openAuthModal("register");
                      setMobileOpen(false);
                    }}
                    className="rounded-full bg-[#F5A623] px-4 py-1.5 text-xs font-bold text-[#070B19]"
                  >
                    Register
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
