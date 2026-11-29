"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Heart,
  MessageSquare,
  Plus,
  X,
  Menu,
  LogOut,
  ArrowRight,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { useMarketplace } from "./MarketplaceProvider";
import { Inquiry, Vehicle, formatCurrency } from "@/lib/types";

export function Navbar() {
  const pathname = usePathname();
  const {
    savedIds,
    compareIds,
    user,
    authModalOpen,
    authMode,
    inquiriesCount,
    toggleSaved,
    openAuthModal,
    closeAuthModal,
    signInUser,
    signOutUser,
  } = useMarketplace();

  const [savedOpen, setSavedOpen] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [savedCars, setSavedCars] = useState<Vehicle[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);

  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const savedRef = useRef<HTMLDivElement>(null);
  const msgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (savedRef.current && !savedRef.current.contains(e.target as Node)) {
        setSavedOpen(false);
      }
      if (msgRef.current && !msgRef.current.contains(e.target as Node)) {
        setMessagesOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!savedOpen) return;
    if (savedIds.length === 0) {
      setSavedCars([]);
      return;
    }
    fetch("/api/cars", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { cars?: Vehicle[] }) => {
        if (Array.isArray(data.cars)) {
          setSavedCars(data.cars.filter((c) => savedIds.includes(c.id)));
        }
      })
      .catch(() => {});
  }, [savedOpen, savedIds]);

  useEffect(() => {
    if (!messagesOpen) return;
    fetch("/api/inquiries", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { inquiries?: Inquiry[] }) => {
        if (Array.isArray(data.inquiries)) {
          setInquiries(data.inquiries);
        }
      })
      .catch(() => {});
  }, [messagesOpen]);

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!authEmail.trim() || !authEmail.includes("@")) {
      setAuthError("Please enter a valid email address.");
      return;
    }
    if (authMode === "join" && !authName.trim()) {
      setAuthError("Please enter your full name.");
      return;
    }
    if (authPassword.trim().length < 4) {
      setAuthError("Password must be at least 4 characters.");
      return;
    }
    const displayName =
      authName.trim() || authEmail.split("@")[0].replace(/[._]/g, " ");
    signInUser({
      name: displayName,
      email: authEmail.trim(),
    });
    setAuthName("");
    setAuthEmail("");
    setAuthPassword("");
  };

  const navLinkClass = (href: string) => {
    const active =
      href === "/" ? pathname === "/" : pathname?.startsWith(href);
    return `text-sm font-semibold transition-colors ${
      active
        ? "text-[#2563EB]"
        : "text-slate-600 hover:text-[#0F172A]"
    }`;
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="hidden sm:block bg-[#071022] text-slate-300 border-b border-slate-800/80">
          <div className="mx-auto flex h-7 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 text-[11px] font-medium">
            <span>USA &amp; Global Smart Car Market · motors.connectln.app</span>
            <div className="flex items-center gap-4">
              <a
                href="mailto:concierge@connectln.app"
                className="hover:text-white transition-colors"
              >
                concierge@connectln.app
              </a>
              <span className="text-slate-600">|</span>
              <a
                href="tel:+13125550192"
                className="hover:text-white transition-colors"
              >
                +1 (312) 555-0192
              </a>
            </div>
          </div>
        </div>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#071022] text-white shadow-sm group-hover:bg-[#2563EB] transition-colors">
              <svg
                viewBox="0 0 36 22"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-7"
              >
                <path
                  d="M3 15.5C3 13 4.4 11.4 7 10.6L11.5 5.4C13 3.7 15.6 3 18.8 3H23.5C26.2 3 28.5 4.4 30.2 7L33 10.4C34.2 11 34.8 12.2 34.8 14V16.5C34.8 17.3 34.1 18 33.2 18H30.5C30.1 15.4 28.2 14 26 14C23.8 14 21.9 15.4 21.5 18H13.5C13.1 15.4 11.2 14 9 14C6.8 14 4.9 15.4 4.5 18H3.8C3.3 18 3 17.6 3 17V15.5Z"
                  fill="currentColor"
                />
                <circle cx="9" cy="17.5" r="2.6" fill="#3B82F6" />
                <circle cx="26" cy="17.5" r="2.6" fill="#3B82F6" />
                <path
                  d="M12.8 6.4H23.4L26.5 9.8H10.8L12.8 6.4Z"
                  fill="#071022"
                  opacity="0.7"
                />
              </svg>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-[15px] font-extrabold tracking-tight text-[#0F172A]">
                CONNECTLN <span className="text-[#2563EB]">MOTORS</span>
              </span>
              <span className="text-[9px] font-bold tracking-[0.18em] text-slate-400 uppercase mt-0.5">
                SMART CAR MARKET
              </span>
            </div>
          </Link>

          {/* Center Navigation */}
          <nav className="hidden md:flex items-center gap-7">
            <Link href="/inventory" className={navLinkClass("/inventory")}>
              Search Used Cars
            </Link>
            <Link href="/great-deals" className={navLinkClass("/great-deals")}>
              Great Deals
            </Link>
            <Link
              href="/compare"
              className={`${navLinkClass("/compare")} inline-flex items-center gap-1.5`}
            >
              <span>Compare</span>
              {compareIds.length > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#2563EB] px-1.5 text-[11px] font-bold text-white">
                  {compareIds.length}
                </span>
              )}
            </Link>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/sell"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-[#0F172A] hover:border-[#2563EB] hover:bg-blue-50/60 hover:text-[#2563EB] transition-colors"
            >
              <Plus className="h-3.5 w-3.5 text-[#2563EB]" />
              Sell Your Car
            </Link>

            {/* Saved Hearts Popover */}
            <div className="relative" ref={savedRef}>
              <button
                type="button"
                onClick={() => {
                  setSavedOpen((p) => !p);
                  setMessagesOpen(false);
                }}
                aria-label="Saved vehicles"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0F172A] transition-colors"
              >
                <Heart
                  className={`h-4 w-4 ${
                    savedIds.length > 0 ? "fill-rose-500 text-rose-500" : ""
                  }`}
                />
                {savedIds.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {savedIds.length}
                  </span>
                )}
              </button>

              {savedOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl z-50">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      Saved Vehicles ({savedIds.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSavedOpen(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {savedCars.length === 0 ? (
                    <div className="py-6 text-center">
                      <p className="text-xs text-slate-500">
                        Tap the heart on any vehicle to bookmark it here.
                      </p>
                      <Link
                        href="/great-deals"
                        onClick={() => setSavedOpen(false)}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                      >
                        Browse Great Deals <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2.5 max-h-72 overflow-y-auto">
                      {savedCars.map((car) => (
                        <div
                          key={car.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
                        >
                          <Link
                            href={`/cars/${car.id}`}
                            onClick={() => setSavedOpen(false)}
                            className="min-w-0 flex-1"
                          >
                            <p className="truncate text-xs font-bold text-[#0F172A] hover:text-[#2563EB]">
                              {car.year} {car.make} {car.model}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatCurrency(car.price)} ·{" "}
                              <span className="text-[#10B981] font-semibold">
                                {car.dealRating}
                              </span>
                            </p>
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleSaved(car.id)}
                            aria-label="Remove saved car"
                            className="p-1 text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Messages Popover */}
            <div className="relative" ref={msgRef}>
              <button
                type="button"
                onClick={() => {
                  setMessagesOpen((p) => !p);
                  setSavedOpen(false);
                }}
                aria-label="Dealer messages"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0F172A] transition-colors"
              >
                <MessageSquare className="h-4 w-4" />
                {inquiriesCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-bold text-white">
                    {inquiriesCount}
                  </span>
                )}
              </button>

              {messagesOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl z-50">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      Dealer Inquiries ({inquiries.length || inquiriesCount})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setMessagesOpen(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-3 space-y-2.5 max-h-80 overflow-y-auto">
                    {inquiries.length === 0 ? (
                      <p className="py-5 text-center text-xs text-slate-500">
                        No dealer inquiries yet. Open any vehicle to contact the seller.
                      </p>
                    ) : (
                      inquiries.map((inq) => (
                        <Link
                          key={inq.id}
                          href={`/cars/${inq.carId}`}
                          onClick={() => setMessagesOpen(false)}
                          className="block rounded-xl border border-slate-100 bg-slate-50/80 p-3 hover:border-blue-200 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-bold text-[#0F172A]">
                              {inq.carTitle}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                inq.status === "Dealer Replied"
                                  ? "bg-[#ECFDF5] text-[#047857]"
                                  : "bg-blue-50 text-[#2563EB]"
                              }`}
                            >
                              {inq.status}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">
                            {inq.message}
                          </p>
                          <p className="mt-1.5 text-[10px] text-slate-400">
                            From {inq.name} · Preferred: {inq.preferredContact}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Auth Actions */}
            {user ? (
              <div className="hidden sm:flex items-center gap-2 pl-1">
                <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white uppercase">
                    {user.name.charAt(0)}
                  </span>
                  <span className="text-xs font-semibold text-[#0F172A] max-w-[100px] truncate">
                    {user.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={signOutUser}
                  title="Sign out"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 pl-1">
                <button
                  type="button"
                  onClick={() => openAuthModal("signin")}
                  className="px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-[#0F172A] transition-colors"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal("join")}
                  className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition-colors"
                >
                  Join
                </button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              aria-label="Toggle navigation menu"
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2.5">
              <Link
                href="/inventory"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Search Used Cars
              </Link>
              <Link
                href="/great-deals"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Great Deals
              </Link>
              <Link
                href="/compare"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span>Compare Vehicles</span>
                {compareIds.length > 0 && (
                  <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-xs font-bold text-white">
                    {compareIds.length}
                  </span>
                )}
              </Link>
              <Link
                href="/sell"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold text-[#0F172A]"
              >
                + Sell Your Car
              </Link>
            </div>
            {!user && (
              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal("signin");
                  }}
                  className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-bold text-slate-700"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal("join");
                  }}
                  className="flex-1 rounded-lg bg-[#2563EB] py-2 text-xs font-bold text-white"
                >
                  Join Free
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Interactive Auth Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#2563EB]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                CONNECTLN MOTORS ACCOUNT
              </span>
              <h2 className="mt-2.5 text-xl font-extrabold text-[#0F172A]">
                {authMode === "join"
                  ? "Create Your ConnectLn Motors Account"
                  : "Welcome Back to ConnectLn Motors"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Sync saved price drops, side-by-side comparisons, and instant dealer quotes.
              </p>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === "join" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              {authError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-[#2563EB] py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700 transition-colors"
              >
                {authMode === "join" ? "Create Free Account" : "Sign In"}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
              {authMode === "join" ? (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => openAuthModal("signin")}
                    className="font-bold text-[#2563EB] hover:underline"
                  >
                    Sign In
                  </button>
                </>
              ) : (
                <>
                  New to ConnectLn Motors?{" "}
                  <button
                    type="button"
                    onClick={() => openAuthModal("join")}
                    className="font-bold text-[#2563EB] hover:underline"
                  >
                    Join Free
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
