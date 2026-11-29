import React from "react";

export function KeepsakeLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* Crisp Western Navy & Champagne Wax Seal Monogram */}
      <svg
        viewBox="0 0 44 44"
        className={compact ? "h-9 w-9" : "h-10 w-10"}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="logoGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D4B47C" />
            <stop offset="100%" stopColor="#9A7842" />
          </linearGradient>
        </defs>
        <circle
          cx="22"
          cy="22"
          r="20"
          fill="#1B2A4A"
          stroke="url(#logoGold)"
          strokeWidth="1.8"
        />
        <circle
          cx="22"
          cy="22"
          r="15.5"
          fill="none"
          stroke="#B8935A"
          strokeWidth="0.85"
        />
        {/* Stylised Monogram 'CK' */}
        <path
          d="M20.5 16 C16 16, 13.5 18.8, 13.5 22.5 C13.5 26.2, 16 29, 20.5 29"
          fill="none"
          stroke="#FAF9F7"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M24 15.8 L24 29 M30.5 16.2 L24.5 22.2 L30.8 29"
          fill="none"
          stroke="#FAF9F7"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="22" cy="11.5" r="1.6" fill="#B8935A" />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className="text-lg sm:text-xl font-semibold tracking-tight text-[#1B2A4A]"
          style={{ fontFamily: "var(--font-serif), Georgia, serif" }}
        >
          ConnectLn Keepsake
        </span>
        <span className="mt-0.5 text-[9.5px] font-semibold tracking-[0.22em] text-[#7C6239] uppercase">
          CONNECTLN KEEPSAKE · keepsake.connectln.app
        </span>
      </div>
    </div>
  );
}
