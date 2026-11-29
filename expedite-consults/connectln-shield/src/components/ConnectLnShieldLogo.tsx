import React from "react";

interface ConnectLnShieldLogoProps {
  className?: string;
}

export function ConnectLnShieldLogo({ className = "" }: ConnectLnShieldLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Stylized cyan shield & connected node emblem */}
        <path
          d="M18 3L5 8.5V17.5C5 25.3 10.5 31.8 18 33.5C25.5 31.8 31 25.3 31 17.5V8.5L18 3Z"
          fill="url(#connectlnShieldGrad)"
          fillOpacity="0.18"
          stroke="url(#connectlnShieldGrad)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M18 8.5L10.5 12V17.5C10.5 22.3 13.7 26.5 18 28C22.3 26.5 25.5 22.3 25.5 17.5V12L18 8.5Z"
          fill="url(#connectlnShieldGrad)"
          fillOpacity="0.88"
        />
        <path
          d="M14.5 18L17 20.5L22 15"
          stroke="#07101E"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <defs>
          <linearGradient
            id="connectlnShieldGrad"
            x1="5"
            y1="3"
            x2="31"
            y2="33.5"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#38BDF8" />
            <stop offset="1" stopColor="#22B8CF" />
          </linearGradient>
        </defs>
      </svg>
      <span className="inline-flex items-center gap-2">
        <span className="text-[21px] font-bold tracking-tight text-white lowercase leading-none">
          connectln
        </span>
        <span className="rounded-md border border-[#38BDF8]/40 bg-[#38BDF8]/12 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#38BDF8] leading-none">
          SHIELD
        </span>
      </span>
    </span>
  );
}
