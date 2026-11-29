"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  MapPin,
  Search,
  ChevronDown,
  Menu,
  X,
  User,
  LogOut,
  Briefcase,
  Building2,
  ClipboardList,
} from "lucide-react";
import { CITIES, CityCode } from "@/lib/types";
import { useServices } from "./ServicesProvider";
import { ConnectLnLogo } from "./ServiceIcons";

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { city, setCity, user, signOut, openAuthModal } = useServices();

  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const cityDropdownRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);

  const activeCity = CITIES.find((c) => c.code === city) ?? CITIES[0];

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target as Node)) {
        setCityMenuOpen(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/services?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/services");
    }
    setMobileMenuOpen(false);
  }

  function handleCitySelect(code: CityCode) {
    setCity(code);
    setCityMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-18 flex items-center justify-between gap-3 lg:gap-5">
          {/* Left: Logo + City Pill */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <Link href="/" className="focus:outline-none">
              <ConnectLnLogo size="md" />
            </Link>

            <div className="relative hidden sm:block" ref={cityDropdownRef}>
              <button
                type="button"
                onClick={() => setCityMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-blue-50/70 hover:border-blue-300 px-3 py-1.5 text-xs font-semibold text-[#0D1838] transition cursor-pointer"
                aria-expanded={cityMenuOpen}
                aria-label="Select city"
              >
                <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{activeCity.label}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {cityMenuOpen && (
                <div className="absolute left-0 mt-2 w-68 rounded-2xl bg-white border border-slate-200 shadow-xl p-2 z-50">
                  <p className="px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    Active Service Cities
                  </p>
                  {CITIES.map((c) => {
                    const selected = c.code === city;
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleCitySelect(c.code)}
                        className={`w-full flex items-start justify-between rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                          selected ? "bg-blue-50 text-[#2563EB]" : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold">{c.label}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {c.neighborhoods.slice(0, 3).join(", ")}
                          </p>
                        </div>
                        <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                          ~{c.avgEtaMins}m
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Center: Search Input */}
          <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='Search "AC repair", "cleaning", "electrician"...'
                className="w-full rounded-full border border-slate-200 bg-slate-50/90 pl-10 pr-4 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/15 transition"
              />
            </div>
          </form>

          {/* Right Navigation & Actions */}
          <nav className="hidden lg:flex items-center gap-5 shrink-0">
            <Link
              href="/services"
              className={`text-sm font-semibold transition ${
                pathname === "/services"
                  ? "text-[#2563EB]"
                  : "text-slate-600 hover:text-[#0D1838]"
              }`}
            >
              Services
            </Link>
            <Link
              href="/partner"
              className={`text-sm font-semibold transition ${
                pathname === "/partner"
                  ? "text-[#2563EB]"
                  : "text-slate-600 hover:text-[#0D1838]"
              }`}
            >
              Become a Pro
            </Link>
            <Link
              href="/customer"
              className={`text-sm font-semibold transition ${
                pathname === "/customer"
                  ? "text-[#2563EB]"
                  : "text-slate-600 hover:text-[#0D1838]"
              }`}
            >
              My Bookings
            </Link>

            {user ? (
              <div className="relative" ref={userDropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-[#0D1838] cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{user.name.split(" ")[0]}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200 shadow-xl p-2 z-50">
                    <div className="px-3 py-2 border-b border-slate-100 mb-1">
                      <p className="text-xs font-bold text-[#0D1838]">{user.name}</p>
                      <p className="text-[11px] text-slate-500 capitalize">{user.role} account</p>
                    </div>
                    <Link
                      href="/customer"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <ClipboardList className="w-4 h-4 text-[#2563EB]" />
                      Customer Hub
                    </Link>
                    <Link
                      href="/partner?tab=dashboard"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Briefcase className="w-4 h-4 text-[#3B28CC]" />
                      Partner Dashboard
                    </Link>
                    <Link
                      href="/enterprise"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Building2 className="w-4 h-4 text-emerald-600" />
                      Enterprise Admin
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        signOut();
                        setUserMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 mt-1"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="text-sm font-semibold text-slate-700 hover:text-[#2563EB] transition cursor-pointer"
              >
                Sign In
              </button>
            )}

            <Link
              href="/services"
              className="inline-flex items-center justify-center rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-5 py-2 text-sm font-bold shadow-xs transition"
            >
              Get Started
            </Link>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="lg:hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden pb-4 pt-2 border-t border-slate-100 space-y-3">
            <form onSubmit={handleSearchSubmit}>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder='Search "AC repair", "cleaning", "electrician"...'
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
            </form>

            <div className="flex flex-wrap gap-2">
              {CITIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setCity(c.code)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                    c.code === city
                      ? "bg-[#2563EB] text-white border-[#2563EB]"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  📍 {c.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
              <Link
                href="/services"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 bg-slate-50 text-[#0D1838]"
              >
                Services Catalog
              </Link>
              <Link
                href="/customer"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 bg-slate-50 text-[#0D1838]"
              >
                Customer Hub
              </Link>
              <Link
                href="/partner"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 bg-slate-50 text-[#0D1838]"
              >
                Become a Pro
              </Link>
              <Link
                href="/enterprise"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 bg-slate-50 text-[#0D1838]"
              >
                Enterprise Admin
              </Link>
            </div>

            <div className="flex items-center gap-2">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    setMobileMenuOpen(false);
                  }}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700"
                >
                  Sign Out ({user.name.split(" ")[0]})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal();
                  }}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700"
                >
                  Sign In
                </button>
              )}
              <Link
                href="/services"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center rounded-xl bg-[#2563EB] py-2.5 text-sm font-bold text-white"
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
