"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Sparkles,
  CheckCheck,
  AlertTriangle,
  AlertCircle,
  Info,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import type { NotificationItem } from "@/lib/types";

const NAV_ITEMS = [
  { label: "Overview", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Log today", href: "/log-today" },
  { label: "My tasks", href: "/tasks" },
  { label: "Sites", href: "/sites" },
  { label: "Prospecting", href: "/prospecting" },
  { label: "Marketing", href: "/marketing" },
  { label: "Admin", href: "/admin" },
];

interface NavbarProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onOpenAsk: () => void;
  monitoredCount?: number;
}

export function ConnectLnLogo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="connectlnPulseGrad" x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="50%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#connectlnPulseGrad)" fillOpacity="0.16" />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        stroke="url(#connectlnPulseGrad)"
        strokeOpacity="0.45"
      />
      <path
        d="M5.5 16.5H10L12.5 10.5L16.2 22L19.4 13.2L21.5 16.5H26.5"
        stroke="url(#connectlnPulseGrad)"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="26.5" cy="16.5" r="1.8" fill="#10B981" />
    </svg>
  );
}

export default function Navbar({
  notifications,
  onMarkAllRead,
  onOpenAsk,
  monitoredCount = 15,
}: NavbarProps) {
  const pathname = usePathname();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1D2330] bg-[#0A0D13]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Brand + Nav */}
        <div className="flex items-center gap-6 overflow-x-auto">
          <Link href="/" className="flex shrink-0 items-center gap-2.5 group">
            <ConnectLnLogo />
            <span className="text-sm font-semibold tracking-tight text-zinc-100 group-hover:text-white">
              ConnectLn Pulse
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                    active
                      ? "bg-[#161B28] text-zinc-50 border border-[#262E3F] shadow-xs"
                      : "text-zinc-400 hover:bg-[#11151F] hover:text-zinc-200 border border-transparent"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2.5">
          {/* Ask AI Command Palette Trigger */}
          <button
            type="button"
            onClick={onOpenAsk}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262E3F] bg-[#11151F] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-all hover:border-emerald-500/50 hover:bg-[#161B28] hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            <span>Ask</span>
            <kbd className="hidden sm:inline-block rounded border border-[#262E3F] bg-[#0A0D13] px-1 py-0.5 font-mono text-[10px] text-zinc-500">
              ⌘K
            </kbd>
          </button>

          {/* Notifications Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
              className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[#1D2330] bg-[#11151F] text-zinc-400 transition-colors hover:border-[#262E3F] hover:text-zinc-100"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 font-mono text-[10px] font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[#1D2330] bg-[#11151F] p-3 shadow-2xl shadow-black/60 z-50">
                <div className="mb-2.5 flex items-center justify-between border-b border-[#1D2330] pb-2">
                  <div>
                    <p className="text-xs font-semibold text-zinc-100">Monitor Alerts</p>
                    <p className="text-[11px] text-zinc-500">
                      {unreadCount} unread incident{unreadCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-emerald-400 hover:bg-emerald-500/10"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {notifications.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setNotifOpen(false)}
                      className={`flex items-start gap-2.5 rounded-lg border p-2.5 transition-colors ${
                        item.read
                          ? "border-transparent bg-[#0A0D13]/40 opacity-70 hover:bg-[#161B28]"
                          : "border-[#1D2330] bg-[#161B28]/80 hover:border-[#2B3548]"
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {item.severity === "critical" ? (
                          <AlertCircle className="h-4 w-4 text-red-400" />
                        ) : item.severity === "warning" ? (
                          <AlertTriangle className="h-4 w-4 text-amber-400" />
                        ) : (
                          <Info className="h-4 w-4 text-sky-400" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-medium text-zinc-100">{item.title}</p>
                          <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                            {item.timestamp}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
                          {item.detail}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Avatar Badge */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-label="Account menu"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 via-cyan-500 to-indigo-600 text-xs font-bold text-white ring-1 ring-white/15 transition-transform hover:scale-105"
            >
              C
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#1D2330] bg-[#11151F] p-3 shadow-2xl shadow-black/60 z-50">
                <div className="border-b border-[#1D2330] pb-2.5">
                  <p className="text-xs font-semibold text-zinc-100">ConnectLn Admin</p>
                  <p className="text-[11px] text-zinc-400">admin@connectln.app · US &amp; Global</p>
                </div>
                <div className="mt-2.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between rounded-md bg-[#0A0D13] px-2.5 py-1.5 text-zinc-300">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      Active Monitors
                    </span>
                    <span className="font-mono font-semibold text-emerald-400">
                      {monitoredCount}
                    </span>
                  </div>
                  <Link
                    href="/admin"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-md px-2.5 py-1.5 text-zinc-300 hover:bg-[#161B28] hover:text-white"
                  >
                    Alert Thresholds &amp; Webhooks
                  </Link>
                  <Link
                    href="/sites"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-md px-2.5 py-1.5 text-zinc-300 hover:bg-[#161B28] hover:text-white"
                  >
                    Sites &amp; Domain Registry
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1D2330] bg-[#11151F] text-zinc-300 lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <nav className="border-t border-[#1D2330] bg-[#0A0D13] px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-md px-3 py-2 text-xs font-medium ${
                    active
                      ? "bg-[#161B28] text-white border border-[#262E3F]"
                      : "text-zinc-400 hover:bg-[#11151F] hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
