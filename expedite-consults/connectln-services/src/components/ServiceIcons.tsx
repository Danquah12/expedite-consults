import React from "react";
import { ServiceCategory, ServiceIconKey } from "@/lib/types";

export function ConnectLnLogo({
  dark = false,
  size = "md",
}: {
  dark?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const iconDim = size === "sm" ? 30 : size === "lg" ? 42 : 36;
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="connectlnFacetA" x1="4" y1="6" x2="22" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id="connectlnFacetB" x1="20" y1="8" x2="36" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#3B28CC" />
          </linearGradient>
          <linearGradient id="connectlnFacetC" x1="12" y1="12" x2="28" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
        </defs>
        <rect
          x="1.5"
          y="1.5"
          width="37"
          height="37"
          rx="10"
          fill={dark ? "#15234B" : "#EEF4FF"}
          stroke={dark ? "#2E4380" : "#DBEAFE"}
          strokeWidth="1.5"
        />
        {/* Connected geometric C-link emblem */}
        <path
          d="M27.5 13.2A9.2 9.2 0 1 0 27.5 26.8"
          stroke="url(#connectlnFacetA)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <circle cx="27.5" cy="13.2" r="2.6" fill="url(#connectlnFacetC)" />
        <circle cx="27.5" cy="26.8" r="2.6" fill="url(#connectlnFacetB)" />
        <path d="M21 20h10.5" stroke="url(#connectlnFacetB)" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-extrabold tracking-tight ${
            size === "sm" ? "text-sm" : size === "lg" ? "text-lg" : "text-base"
          } ${dark ? "text-white" : "text-[#0D1838]"}`}
        >
          CONNECTLN SERVICES
        </span>
        <span
          className={`text-[9.5px] font-bold tracking-[0.18em] mt-0.5 ${
            dark ? "text-cyan-300/90" : "text-[#2563EB]"
          }`}
        >
          GET WORK DONE
        </span>
      </span>
    </span>
  );
}

export function CategoryGlyph({
  category,
  className = "w-10 h-10",
}: {
  category: ServiceCategory;
  className?: string;
}) {
  switch (category) {
    case "Home Maintenance":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="14" fill="#EFF6FF" />
          <path
            d="M31.5 13.5a6.5 6.5 0 0 0-8.6 8.6L14 31a2.5 2.5 0 0 0 3.5 3.5l8.9-8.9a6.5 6.5 0 0 0 8.6-8.6l-3.2 3.2-3.5-3.5 3.2-3.2Z"
            fill="#2563EB"
          />
          <circle cx="16.2" cy="32.2" r="1.2" fill="#BFDBFE" />
        </svg>
      );
    case "Appliance Services":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="14" fill="#EEF2FF" />
          <rect x="10" y="14" width="28" height="14" rx="4" fill="#3B28CC" />
          <rect x="14" y="22" width="20" height="2.5" rx="1.25" fill="#93C5FD" />
          <circle cx="32.5" cy="18.5" r="1.5" fill="#34D399" />
          <path d="M16 31c0 2.5-2 3.5-2 5m10-5c0 2.5-1.5 3.5-1.5 5m9.5-5c0 2.5-2 3.5-2 5" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "Deep Cleaning":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="14" fill="#ECFEFF" />
          <path d="M24 11l2.6 6.4L33 20l-6.4 2.6L24 29l-2.6-6.4L15 20l6.4-2.6L24 11Z" fill="#0284C7" />
          <path d="M33.5 27l1.4 3.1 3.1 1.4-3.1 1.4-1.4 3.1-1.4-3.1-3.1-1.4 3.1-1.4 1.4-3.1Z" fill="#38BDF8" />
          <circle cx="15" cy="31" r="2.2" fill="#2563EB" />
        </svg>
      );
    case "Salon & Beauty":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="14" fill="#F5F3FF" />
          <circle cx="16.5" cy="30.5" r="4" stroke="#4F46E5" strokeWidth="2.4" />
          <circle cx="29.5" cy="30.5" r="4" stroke="#4F46E5" strokeWidth="2.4" />
          <path d="M19 27.5L30 13M27 27.5L16 13" stroke="#3B28CC" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="23" cy="22" r="1.4" fill="#A5B4FC" />
        </svg>
      );
    case "Home Healthcare":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="14" fill="#ECFDF5" />
          <rect x="13" y="13" width="22" height="22" rx="7" fill="#059669" />
          <path d="M24 18v12M18 24h12" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "Device & IT Setup":
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="14" fill="#EFF6FF" />
          <rect x="12" y="14" width="24" height="16" rx="3" fill="#1E40AF" />
          <rect x="15" y="17" width="18" height="10" rx="1.5" fill="#93C5FD" />
          <path d="M10 33h28l-2 3H12l-2-3Z" fill="#2563EB" />
        </svg>
      );
  }
}

export function ServiceArtwork({
  iconKey,
  className = "w-12 h-12",
}: {
  iconKey: ServiceIconKey;
  className?: string;
}) {
  const palette: Record<ServiceIconKey, { bg: string; primary: string; accent: string }> = {
    plumbing: { bg: "#EFF6FF", primary: "#2563EB", accent: "#60A5FA" },
    electrical: { bg: "#FEF3C7", primary: "#D97706", accent: "#F59E0B" },
    carpentry: { bg: "#FFF7ED", primary: "#C2410C", accent: "#FB923C" },
    ac: { bg: "#EEF2FF", primary: "#3B28CC", accent: "#38BDF8" },
    washer: { bg: "#EFF6FF", primary: "#1D4ED8", accent: "#93C5FD" },
    fridge: { bg: "#ECFEFF", primary: "#0369A1", accent: "#67E8F9" },
    "home-clean": { bg: "#ECFEFF", primary: "#0284C7", accent: "#38BDF8" },
    bathroom: { bg: "#E0F2FE", primary: "#2563EB", accent: "#7DD3FC" },
    sofa: { bg: "#EEF2FF", primary: "#4F46E5", accent: "#A5B4FC" },
    haircut: { bg: "#F5F3FF", primary: "#4F46E5", accent: "#C4B5FD" },
    manicure: { bg: "#FDF2F8", primary: "#BE185D", accent: "#F9A8D4" },
    massage: { bg: "#F5F3FF", primary: "#6D28D9", accent: "#DDD6FE" },
    "blood-test": { bg: "#ECFDF5", primary: "#059669", accent: "#6EE7B7" },
    physio: { bg: "#F0FDF4", primary: "#15803D", accent: "#86EFAC" },
    nursing: { bg: "#ECFDF5", primary: "#047857", accent: "#34D399" },
    wifi: { bg: "#EFF6FF", primary: "#2563EB", accent: "#38BDF8" },
    laptop: { bg: "#EEF2FF", primary: "#1E40AF", accent: "#60A5FA" },
    "smart-tv": { bg: "#EFF6FF", primary: "#3B28CC", accent: "#818CF8" },
  };

  const c = palette[iconKey];

  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect width="56" height="56" rx="16" fill={c.bg} />
      {(iconKey === "plumbing" || iconKey === "bathroom") && (
        <>
          <path d="M16 26h18a4 4 0 0 1 4 4v4h-5v-3H16v-5Z" fill={c.primary} />
          <rect x="21" y="18" width="8" height="4" rx="2" fill={c.accent} />
          <path d="M25 22v4" stroke={c.primary} strokeWidth="3" />
          <path d="M35.5 36.5c0 2.2-2.5 4.5-2.5 4.5s-2.5-2.3-2.5-4.5a2.5 2.5 0 0 1 5 0Z" fill={c.accent} />
        </>
      )}
      {iconKey === "electrical" && (
        <>
          <rect x="16" y="14" width="24" height="28" rx="5" fill={c.primary} />
          <path d="M30 19l-6 9h5l-2 9 7-10h-5l1-8Z" fill="#FEF3C7" />
        </>
      )}
      {iconKey === "carpentry" && (
        <>
          <rect x="15" y="14" width="22" height="28" rx="3" fill={c.primary} />
          <rect x="19" y="18" width="14" height="10" rx="1.5" fill={c.accent} />
          <circle cx="33" cy="29" r="2" fill="#FFF7ED" />
        </>
      )}
      {iconKey === "ac" && (
        <>
          <rect x="11" y="16" width="34" height="15" rx="4" fill={c.primary} />
          <rect x="15" y="25" width="26" height="2.5" rx="1.25" fill={c.accent} />
          <circle cx="39" cy="20.5" r="1.5" fill="#34D399" />
          <path d="M19 35l-2 6m11-6l-1 6m10-6l-2 6" stroke={c.primary} strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {iconKey === "washer" && (
        <>
          <rect x="15" y="12" width="26" height="32" rx="4" fill={c.primary} />
          <circle cx="28" cy="30" r="8" fill="#EFF6FF" stroke={c.accent} strokeWidth="2.5" />
          <path d="M23 30c2-2 3 2 5 0s3 2 5 0" stroke={c.primary} strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="17" r="1.5" fill={c.accent} />
          <circle cx="25" cy="17" r="1.5" fill="#34D399" />
        </>
      )}
      {iconKey === "fridge" && (
        <>
          <rect x="17" y="11" width="22" height="34" rx="4" fill={c.primary} />
          <path d="M17 24h22" stroke="#ECFEFF" strokeWidth="2" />
          <path d="M21 16v4M21 28v7" stroke={c.accent} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {(iconKey === "home-clean" || iconKey === "sofa") && (
        <>
          <path d="M14 27l14-12 14 12v14H14V27Z" fill={c.primary} />
          <path d="M28 20l1.8 4.2L34 26l-4.2 1.8L28 32l-1.8-4.2L22 26l4.2-1.8L28 20Z" fill="#FFFFFF" />
          <circle cx="38" cy="16" r="2.5" fill={c.accent} />
        </>
      )}
      {(iconKey === "haircut" || iconKey === "manicure" || iconKey === "massage") && (
        <>
          <circle cx="28" cy="28" r="13" fill={c.primary} />
          <path d="M28 19l2.4 5.6L36 27l-5.6 2.4L28 35l-2.4-5.6L20 27l5.6-2.4L28 19Z" fill="#FFFFFF" />
          <circle cx="38" cy="18" r="2" fill={c.accent} />
        </>
      )}
      {(iconKey === "blood-test" || iconKey === "physio" || iconKey === "nursing") && (
        <>
          <rect x="15" y="15" width="26" height="26" rx="8" fill={c.primary} />
          <path d="M28 21v14M21 28h14" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="39" cy="17" r="3" fill={c.accent} />
        </>
      )}
      {(iconKey === "wifi" || iconKey === "laptop" || iconKey === "smart-tv") && (
        <>
          <rect x="13" y="16" width="30" height="19" rx="3.5" fill={c.primary} />
          <rect x="16.5" y="19.5" width="23" height="12" rx="1.5" fill={c.accent} />
          <path d="M22 39h12M28 35v4" stroke={c.primary} strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function HeroMarketplaceIllustration() {
  return (
    <svg
      viewBox="0 0 460 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto"
      aria-label="ConnectLn Services verified local service professionals overview"
    >
      <defs>
        <linearGradient id="heroCardGrad" x1="20" y1="20" x2="440" y2="340" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0D1838" />
          <stop offset="55%" stopColor="#211A6E" />
          <stop offset="100%" stopColor="#3B28CC" />
        </linearGradient>
      </defs>

      <rect x="12" y="14" width="436" height="332" rx="28" fill="url(#heroCardGrad)" />
      <circle cx="385" cy="70" r="90" fill="#4F46E5" opacity="0.28" />
      <circle cx="75" cy="295" r="75" fill="#2563EB" opacity="0.22" />

      {/* Top Live Dispatch Badge */}
      <rect x="38" y="38" width="224" height="34" rx="17" fill="#172554" stroke="#3B82F6" strokeOpacity="0.45" />
      <circle cx="58" cy="55" r="5" fill="#34D399" />
      <text x="72" y="59" fill="#E0F2FE" fontSize="12" fontWeight="700" fontFamily="sans-serif">
        148 Verified Pros Online Now
      </text>

      {/* Main Technician Dispatch Card */}
      <rect x="38" y="90" width="384" height="122" rx="18" fill="#FFFFFF" />
      <rect x="56" y="110" width="56" height="56" rx="16" fill="#EFF6FF" />
      {/* Pro Avatar */}
      <circle cx="84" cy="130" r="11" fill="#2563EB" />
      <path d="M68 156c0-8.8 7.2-15 16-15s16 6.2 16 15" fill="#3B28CC" />
      <rect x="74" y="116" width="20" height="5" rx="2.5" fill="#38BDF8" />

      <text x="128" y="128" fill="#0D1838" fontSize="16" fontWeight="800" fontFamily="sans-serif">
        Marcus Vance • Master HVAC Pro
      </text>
      <text x="128" y="149" fill="#475569" fontSize="12.5" fontWeight="500" fontFamily="sans-serif">
        AC Coil &amp; Jet-Pump Tune-Up • 4.95 ★ (418 jobs)
      </text>
      <rect x="128" y="162" width="142" height="24" rx="8" fill="#ECFDF5" />
      <text x="139" y="178" fill="#047857" fontSize="11.5" fontWeight="700" fontFamily="sans-serif">
        ✓ ID &amp; Background Checked
      </text>
      <rect x="278" y="162" width="128" height="24" rx="8" fill="#EEF2FF" />
      <text x="290" y="178" fill="#3B28CC" fontSize="11.5" fontWeight="700" fontFamily="sans-serif">
        Arriving in 32 mins
      </text>

      {/* Bottom Dual Mini Cards */}
      <rect x="38" y="228" width="184" height="92" rx="16" fill="#14224A" stroke="#2D4385" />
      <text x="56" y="256" fill="#93C5FD" fontSize="11" fontWeight="700" fontFamily="sans-serif">
        ON-TIME ARRIVAL
      </text>
      <text x="56" y="282" fill="#FFFFFF" fontSize="20" fontWeight="800" fontFamily="sans-serif">
        $25 Credit
      </text>
      <text x="56" y="302" fill="#CBD5E1" fontSize="11.5" fontFamily="sans-serif">
        Or $25 credit added
      </text>

      <rect x="238" y="228" width="184" height="92" rx="16" fill="#14224A" stroke="#2D4385" />
      <text x="256" y="256" fill="#6EE7B7" fontSize="11" fontWeight="700" fontFamily="sans-serif">
        CONNECTLN GUARANTEE
      </text>
      <text x="256" y="282" fill="#FFFFFF" fontSize="20" fontWeight="800" fontFamily="sans-serif">
        Up to $10,000
      </text>
      <text x="256" y="302" fill="#CBD5E1" fontSize="11.5" fontFamily="sans-serif">
        Damage cover included
      </text>
    </svg>
  );
}
