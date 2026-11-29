"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[#1E2634]/80 bg-[#070B10]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/15 via-[#11161F] to-fuchsia-500/15 shadow-[0_0_20px_rgba(34,211,238,0.16)] transition-transform group-hover:scale-[1.03]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="magnetLogoGrad"
                  x1="3"
                  y1="3"
                  x2="21"
                  y2="21"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="55%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#E879F9" />
                </linearGradient>
              </defs>
              <path
                d="M7 5v6a5 5 0 0 0 10 0V5"
                stroke="url(#magnetLogoGrad)"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M5 5h4M15 5h4"
                stroke="#2DD4BF"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="7" cy="19" r="1.4" fill="#22D3EE" />
              <circle cx="17" cy="19" r="1.4" fill="#E879F9" />
              <path
                d="M10.5 19h3"
                stroke="url(#magnetLogoGrad)"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-white">
            ConnectLn <span className="text-cyan-400">OpenIndex</span>
          </span>
        </Link>

        <nav className="flex items-center gap-6">
          <Link
            href="/search"
            className={`text-sm font-medium transition-colors ${
              pathname === "/search"
                ? "text-cyan-300"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Explore
          </Link>
          <Link
            href="/about"
            className={`text-sm font-medium transition-colors ${
              pathname === "/about"
                ? "text-cyan-300"
                : "text-slate-300 hover:text-white"
            }`}
          >
            About
          </Link>
        </nav>
      </div>
    </header>
  );
}
