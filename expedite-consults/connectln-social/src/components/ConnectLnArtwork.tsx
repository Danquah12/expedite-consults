"use client";

import React from "react";
import type { MediaKind, UserProfile } from "@/lib/types";

export function ConnectLnLogo({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="ConnectLn Social Logo"
      className="shrink-0"
    >
      {/* Rounded Geometric Emblem Frame */}
      <rect
        x="2.5"
        y="2.5"
        width="35"
        height="35"
        rx="10"
        fill="#EFF6FF"
        stroke="#DBEAFE"
        strokeWidth="1.4"
      />
      {/* Interlocking Geometric Arc & Network Nodes */}
      <path
        d="M25.5 11.5C22.4 8.9 17.5 9 14.3 11.9C11.1 14.8 10.7 19.7 13.4 23.2C15.9 26.5 20.6 27.4 24.4 25.3"
        stroke="#2563EB"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M19.5 14.5V27.5H28"
        stroke="#1D4ED8"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Connection Nodes */}
      <circle cx="26" cy="12" r="3" fill="#EF4444" />
      <circle cx="19.5" cy="14.5" r="2.6" fill="#2563EB" />
      <circle cx="28" cy="27.5" r="2.6" fill="#1D4ED8" />
    </svg>
  );
}

export function VerifiedBadge({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Verified account"
      className="inline-block shrink-0"
    >
      <circle cx="10" cy="10" r="9" fill="#2563EB" />
      <path
        d="M6.4 10.3L8.8 12.7L13.8 7.5"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const AVATAR_THEMES: Record<
  UserProfile["avatarVariant"],
  {
    bgStart: string;
    bgEnd: string;
    skin: string;
    hair: string;
    shirt: string;
    glasses?: boolean;
    longHair?: boolean;
  }
> = {
  alex: {
    bgStart: "#DBEAFE",
    bgEnd: "#BFDBFE",
    skin: "#F2C6A0",
    hair: "#27272A",
    shirt: "#1E3A8A",
    glasses: false,
  },
  maya: {
    bgStart: "#FCE7F3",
    bgEnd: "#FBCFE8",
    skin: "#E8BC98",
    hair: "#1C1917",
    shirt: "#2563EB",
    longHair: true,
  },
  john: {
    bgStart: "#E2E8F0",
    bgEnd: "#CBD5E1",
    skin: "#E8B896",
    hair: "#57534E",
    shirt: "#334155",
  },
  sarah: {
    bgStart: "#E0E7FF",
    bgEnd: "#C7D2FE",
    skin: "#F5D0B5",
    hair: "#7C2D12",
    shirt: "#0F172A",
    longHair: true,
    glasses: true,
  },
  elena: {
    bgStart: "#FEF3C7",
    bgEnd: "#FDE68A",
    skin: "#DFAA82",
    hair: "#292524",
    shirt: "#DC2626",
    longHair: true,
  },
  alexchen: {
    bgStart: "#DCFCE7",
    bgEnd: "#BBF7D0",
    skin: "#EFC49E",
    hair: "#18181B",
    shirt: "#0F766E",
    glasses: true,
  },
  david: {
    bgStart: "#F1F5F9",
    bgEnd: "#E2E8F0",
    skin: "#EABFA0",
    hair: "#09090B",
    shirt: "#1D4ED8",
  },
};

export function UserAvatar({
  variant,
  name,
  size = 40,
  className = "",
}: {
  variant: UserProfile["avatarVariant"];
  name: string;
  size?: number;
  className?: string;
}) {
  const theme = AVATAR_THEMES[variant] ?? AVATAR_THEMES.alex;
  const gradId = `avatar-grad-${variant}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={name}
      className={`shrink-0 rounded-full ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={theme.bgStart} />
          <stop offset="100%" stopColor={theme.bgEnd} />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="32" fill={`url(#${gradId})`} />

      {/* Back Hair for long-hair variants */}
      {theme.longHair && (
        <path
          d="M17 28C17 18 23.5 12 32 12C40.5 12 47 18 47 28V45H17V28Z"
          fill={theme.hair}
        />
      )}

      {/* Shoulders / Shirt */}
      <path
        d="M12 62C14 50 22 45 32 45C42 45 50 50 52 62H12Z"
        fill={theme.shirt}
      />

      {/* Neck */}
      <rect x="27" y="38" width="10" height="10" rx="4" fill={theme.skin} />

      {/* Face */}
      <circle cx="32" cy="29" r="12" fill={theme.skin} />

      {/* Top Hair */}
      <path
        d="M20 27C20 19.5 25.2 15 32 15C38.8 15 44 19.5 44 27C42 23 38.2 21.5 32 21.5C25.8 21.5 22 23 20 27Z"
        fill={theme.hair}
      />

      {/* Eyes */}
      <circle cx="27.5" cy="29.5" r="1.4" fill="#1E293B" />
      <circle cx="36.5" cy="29.5" r="1.4" fill="#1E293B" />

      {/* Subtle Glasses */}
      {theme.glasses && (
        <g stroke="#334155" strokeWidth="1.4">
          <rect x="23.8" y="26.5" width="7.4" height="5.5" rx="2" fill="none" />
          <rect x="32.8" y="26.5" width="7.4" height="5.5" rx="2" fill="none" />
          <line x1="31.2" y1="29" x2="32.8" y2="29" />
        </g>
      )}

      {/* Smile */}
      <path
        d="M28.5 34.5C29.8 35.8 34.2 35.8 35.5 34.5"
        stroke="#7C2D12"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

export function PostMediaArtwork({ kind }: { kind: MediaKind }) {
  if (kind === "desk-setup") {
    return (
      <svg
        viewBox="0 0 800 450"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto block bg-[#F1F5F9]"
        role="img"
        aria-label="Minimalist neural interface desk setup with studio monitor, dev kit box, ConnectLn mug, succulent plant, and studio headphones"
      >
        <defs>
          <linearGradient id="wallGrad" x1="0" y1="0" x2="800" y2="330" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="60%" stopColor="#EEF2F6" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
          <linearGradient id="sunBeam" x1="120" y1="0" x2="540" y2="340" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="deskTop" x1="0" y1="320" x2="0" y2="450" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F3ECE1" />
            <stop offset="100%" stopColor="#E4D7C5" />
          </linearGradient>
          <linearGradient id="screenGlow" x1="250" y1="75" x2="560" y2="255" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>

        {/* Studio Wall */}
        <rect width="800" height="325" fill="url(#wallGrad)" />
        {/* Window Sunbeam */}
        <polygon points="80,0 380,0 620,325 220,325" fill="url(#sunBeam)" />

        {/* Subtle Wall Frame */}
        <rect x="64" y="54" width="110" height="140" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <rect x="78" y="68" width="82" height="112" rx="2" fill="#F8FAFC" />
        <circle cx="119" cy="116" r="24" fill="#DBEAFE" />
        <path d="M98 148L119 112L140 148H98Z" fill="#2563EB" opacity="0.8" />

        {/* Minimalist Oak Desk */}
        <rect y="320" width="800" height="130" fill="url(#deskTop)" />
        <line x1="0" y1="320" x2="800" y2="320" stroke="#D5C4AE" strokeWidth="2" />

        {/* Desk Mat */}
        <rect x="190" y="335" width="420" height="90" rx="12" fill="#E2E8F0" opacity="0.7" />

        {/* Studio Monitor Stand */}
        <path d="M385 268H415L424 334H376L385 268Z" fill="#CBD5E1" />
        <rect x="352" y="330" width="96" height="8" rx="4" fill="#94A3B8" />

        {/* Ultrawide Studio Monitor */}
        <rect x="232" y="64" width="336" height="206" rx="12" fill="#0F172A" />
        <rect x="242" y="74" width="316" height="184" rx="6" fill="url(#screenGlow)" />

        {/* Monitor UI: Neural Interface Telemetry */}
        <rect x="256" y="88" width="108" height="16" rx="4" fill="#1E293B" />
        <circle cx="268" cy="96" r="3.5" fill="#2563EB" />
        <rect x="278" y="93" width="70" height="6" rx="3" fill="#94A3B8" />

        {/* Latency Badge on Monitor */}
        <rect x="478" y="88" width="66" height="18" rx="9" fill="#1D4ED8" opacity="0.85" />
        <text x="511" y="100" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">
          6.4 ms
        </text>

        {/* Neural Waveform */}
        <path
          d="M256 172C274 172 280 132 296 132C312 132 318 206 334 206C350 206 356 144 374 144C392 144 398 188 416 188C434 188 440 124 458 124C476 124 482 198 500 198C518 198 524 162 542 162"
          stroke="#38BDF8"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M256 182C276 182 286 154 304 154C322 154 330 194 348 194C366 194 374 158 394 158C414 158 422 184 440 184C458 184 468 148 486 148C504 148 518 176 542 176"
          stroke="#2563EB"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Monitor Grid Lines */}
        <line x1="256" y1="224" x2="542" y2="224" stroke="#334155" strokeWidth="1" />
        <rect x="256" y="232" width="84" height="10" rx="3" fill="#334155" />
        <rect x="350" y="232" width="110" height="10" rx="3" fill="#1E293B" />

        {/* Low-profile Wireless Keyboard */}
        <rect x="304" y="352" width="192" height="44" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <rect x="314" y="360" width="172" height="8" rx="2" fill="#E2E8F0" />
        <rect x="314" y="372" width="172" height="8" rx="2" fill="#E2E8F0" />
        <rect x="344" y="384" width="112" height="6" rx="2" fill="#CBD5E1" />

        {/* Neural Interface Dev Kit Box (Left-Center) */}
        <g>
          <rect x="90" y="294" width="144" height="72" rx="10" fill="#0F172A" />
          <rect x="96" y="300" width="132" height="60" rx="7" fill="#1E293B" stroke="#334155" strokeWidth="1.2" />
          <circle cx="116" cy="322" r="7" fill="#2563EB" />
          <circle cx="116" cy="322" r="3" fill="#93C5FD" />
          <text x="132" y="325" fill="#F8FAFC" fontSize="10" fontWeight="700" letterSpacing="0.8">
            NEURAL KIT
          </text>
          <text x="132" y="339" fill="#94A3B8" fontSize="8" fontWeight="600">
            DEV EDITION v2.4
          </text>
          {/* Braided Cable to Monitor */}
          <path d="M234 330C258 330 272 315 280 270" stroke="#475569" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>

        {/* ConnectLn Coffee Mug (Left) */}
        <g>
          <path d="M262 325C272 325 274 345 262 345" stroke="#CBD5E1" strokeWidth="4" fill="none" />
          <rect x="234" y="316" width="30" height="36" rx="5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="249" cy="328" r="3.2" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.2" />
          <circle cx="252" cy="326" r="1.1" fill="#EF4444" />
          <text
            x="249"
            y="341"
            textAnchor="middle"
            fill="#1D4ED8"
            fontSize="5.1"
            fontWeight="800"
            letterSpacing="-0.2"
          >
            ConnectLn
          </text>
          {/* Steam */}
          <path d="M244 308C242 302 246 298 244 292" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
          <path d="M254 310C252 304 256 300 254 294" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
        </g>

        {/* Ceramic Succulent Planter (Right) */}
        <g>
          <path d="M620 302H664L658 342H626L620 302Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <ellipse cx="642" cy="302" rx="22" ry="5" fill="#E2E8F0" />
          <path d="M642 302C634 284 622 278 618 286C626 292 632 298 642 302Z" fill="#16A34A" />
          <path d="M642 302C650 284 662 278 666 286C658 292 652 298 642 302Z" fill="#22C55E" />
          <path d="M642 302C638 276 642 264 642 264C642 264 646 276 642 302Z" fill="#15803D" />
          <path d="M642 302C630 278 628 268 634 268C638 278 640 290 642 302Z" fill="#4ADE80" />
          <path d="M642 302C654 278 656 268 650 268C646 278 644 290 642 302Z" fill="#16A34A" />
        </g>

        {/* Studio Over-Ear Headphones (Right Foreground) */}
        <g>
          <path
            d="M542 350C542 325 562 308 584 308C606 308 626 325 626 350"
            stroke="#1E293B"
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
          <rect x="534" y="346" width="18" height="32" rx="9" fill="#0F172A" />
          <rect x="616" y="346" width="18" height="32" rx="9" fill="#0F172A" />
          <rect x="539" y="352" width="6" height="20" rx="3" fill="#475569" />
          <rect x="623" y="352" width="6" height="20" rx="3" fill="#475569" />
        </g>
      </svg>
    );
  }

  if (kind === "ux-system") {
    return (
      <svg
        viewBox="0 0 800 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto block bg-[#F8FAFC]"
        role="img"
        aria-label="Design system tokens and spring physics interactive card diagram"
      >
        <rect width="800" height="400" fill="#F8FAFC" />
        {/* Subtle Dot Grid */}
        <pattern id="dotGrid" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="#CBD5E1" />
        </pattern>
        <rect width="800" height="400" fill="url(#dotGrid)" />

        {/* Left Token Card */}
        <rect x="64" y="56" width="310" height="288" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
        <text x="92" y="96" fill="#0F172A" fontSize="16" fontWeight="700">
          Motion Curve · Spring 120Hz
        </text>
        <text x="92" y="118" fill="#64748B" fontSize="12">
          stiffness: 420 · damping: 32 · mass: 0.8
        </text>
        <path
          d="M92 276C136 276 154 152 198 152C232 152 246 184 276 174C302 166 322 170 344 170"
          stroke="#2563EB"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="198" cy="152" r="6" fill="#EF4444" />
        <line x1="92" y1="276" x2="344" y2="276" stroke="#CBD5E1" strokeWidth="1.5" />

        {/* Right Component Spec Card */}
        <rect x="414" y="56" width="322" height="288" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
        <text x="444" y="96" fill="#0F172A" fontSize="16" fontWeight="700">
          Color & Surface Tokens
        </text>
        <rect x="444" y="124" width="64" height="64" rx="12" fill="#2563EB" />
        <rect x="522" y="124" width="64" height="64" rx="12" fill="#0F172A" />
        <rect x="600" y="124" width="64" height="64" rx="12" fill="#EF4444" />
        <rect x="444" y="216" width="246" height="44" rx="22" fill="#2563EB" />
        <text x="567" y="243" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700">
          Primary Action · 40% Faster
        </text>
        <rect x="444" y="280" width="160" height="12" rx="6" fill="#E2E8F0" />
        <rect x="444" y="302" width="110" height="10" rx="5" fill="#F1F5F9" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 800 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto block bg-[#FEF3C7]"
      role="img"
      aria-label="Sunlit Lisbon terrace overlooking the Tagus river with laptop and espresso"
    >
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="260" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#FEF3C7" />
        </linearGradient>
      </defs>
      <rect width="800" height="400" fill="url(#skyGrad)" />
      {/* Sun */}
      <circle cx="630" cy="86" r="40" fill="#FDE047" opacity="0.85" />
      {/* Tagus River */}
      <rect y="200" width="800" height="75" fill="#38BDF8" opacity="0.45" />
      {/* Terracotta Rooftops */}
      <polygon points="0,280 120,220 240,280" fill="#EA580C" opacity="0.8" />
      <polygon points="180,285 320,230 460,285" fill="#C2410C" opacity="0.75" />
      <polygon points="480,280 620,225 760,280" fill="#EA580C" opacity="0.8" />
      {/* Terrace Table */}
      <rect y="280" width="800" height="120" fill="#F8FAFC" />
      <line x1="0" y1="280" x2="800" y2="280" stroke="#CBD5E1" strokeWidth="3" />
      {/* Sleek Laptop */}
      <polygon points="240,340 460,340 440,220 260,220" fill="#334155" />
      <rect x="268" y="230" width="164" height="100" rx="4" fill="#EFF6FF" />
      <rect x="220" y="340" width="260" height="14" rx="6" fill="#94A3B8" />
      {/* Espresso Cup */}
      <rect x="540" y="305" width="38" height="32" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <ellipse cx="559" cy="340" rx="28" ry="6" fill="#E2E8F0" />
    </svg>
  );
}
