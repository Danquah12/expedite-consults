import React from "react";
import type { CountryCode } from "@/lib/types";

export function ConnectLnCrestLogo({ className = "w-11 h-11" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer shield */}
      <path
        d="M32 4L54 12V30C54 45.2 44.3 55.6 32 60C19.7 55.6 10 45.2 10 30V12L32 4Z"
        fill="#1E3A8A"
      />
      <path
        d="M32 7.5L50.5 14.3V30C50.5 43.1 42.2 52.1 32 56.1C21.8 52.1 13.5 43.1 13.5 30V14.3L32 7.5Z"
        stroke="#F59E0B"
        strokeWidth="1.5"
        strokeOpacity="0.85"
      />
      {/* Globe center */}
      <circle cx="32" cy="28" r="12" fill="#254198" stroke="#FFFFFF" strokeWidth="1.5" />
      <ellipse cx="32" cy="28" rx="6" ry="12" stroke="#93C5FD" strokeWidth="1.2" />
      <path d="M20.5 28H43.5" stroke="#93C5FD" strokeWidth="1.2" />
      <path d="M22.5 22.5H41.5" stroke="#93C5FD" strokeWidth="1" strokeOpacity="0.8" />
      <path d="M22.5 33.5H41.5" stroke="#93C5FD" strokeWidth="1" strokeOpacity="0.8" />
      {/* Crimson wing / ribbon accent */}
      <path
        d="M17 44.5L32 39.5L47 44.5L44 49.5L32 45.5L20 49.5L17 44.5Z"
        fill="#D92D20"
      />
      {/* Laurel star */}
      <path
        d="M32 10L33.2 12.6L36 13L34 15L34.5 17.8L32 16.4L29.5 17.8L30 15L28 13L30.8 12.6L32 10Z"
        fill="#FBBF24"
      />
    </svg>
  );
}

export function CountryFlagBadge({
  country,
  className = "w-7 h-5",
}: {
  country: CountryCode | string;
  className?: string;
}) {
  const baseClass = `inline-block shrink-0 rounded-[3px] overflow-hidden border border-slate-200 shadow-2xs ${className}`;

  switch (country) {
    case "USA":
      return (
        <svg viewBox="0 0 28 20" className={baseClass} aria-label="USA Flag">
          <rect width="28" height="20" fill="#FFFFFF" />
          <rect y="0" width="28" height="2.8" fill="#B22234" />
          <rect y="5.6" width="28" height="2.8" fill="#B22234" />
          <rect y="11.2" width="28" height="2.8" fill="#B22234" />
          <rect y="16.8" width="28" height="3.2" fill="#B22234" />
          <rect width="12.5" height="11.2" fill="#3C3B6E" />
          <circle cx="3.5" cy="3" r="0.7" fill="#FFFFFF" />
          <circle cx="6.5" cy="3" r="0.7" fill="#FFFFFF" />
          <circle cx="9.5" cy="3" r="0.7" fill="#FFFFFF" />
          <circle cx="5" cy="5.6" r="0.7" fill="#FFFFFF" />
          <circle cx="8" cy="5.6" r="0.7" fill="#FFFFFF" />
          <circle cx="3.5" cy="8.2" r="0.7" fill="#FFFFFF" />
          <circle cx="6.5" cy="8.2" r="0.7" fill="#FFFFFF" />
          <circle cx="9.5" cy="8.2" r="0.7" fill="#FFFFFF" />
        </svg>
      );
    case "UK":
      return (
        <svg viewBox="0 0 28 20" className={baseClass} aria-label="UK Flag">
          <rect width="28" height="20" fill="#012169" />
          <path d="M0 0L28 20M28 0L0 20" stroke="#FFFFFF" strokeWidth="3.5" />
          <path d="M0 0L28 20M28 0L0 20" stroke="#C8102E" strokeWidth="1.6" />
          <path d="M14 0V20M0 10H28" stroke="#FFFFFF" strokeWidth="5.2" />
          <path d="M14 0V20M0 10H28" stroke="#C8102E" strokeWidth="3" />
        </svg>
      );
    case "Germany":
      return (
        <svg viewBox="0 0 28 20" className={baseClass} aria-label="Germany Flag">
          <rect width="28" height="6.67" fill="#111827" />
          <rect y="6.67" width="28" height="6.67" fill="#DD0000" />
          <rect y="13.33" width="28" height="6.67" fill="#FFCE00" />
        </svg>
      );
    case "Canada":
      return (
        <svg viewBox="0 0 28 20" className={baseClass} aria-label="Canada Flag">
          <rect width="28" height="20" fill="#FFFFFF" />
          <rect width="7" height="20" fill="#D80621" />
          <rect x="21" width="7" height="20" fill="#D80621" />
          <path
            d="M14 4L15.4 7.5L18.5 7L17 9.8L19 11.4L15.6 12.2L15.8 14.5H14.5V16.5H13.5V14.5H12.2L12.4 12.2L9 11.4L11 9.8L9.5 7L12.6 7.5L14 4Z"
            fill="#D80621"
          />
        </svg>
      );
    case "Switzerland":
      return (
        <svg viewBox="0 0 28 20" className={baseClass} aria-label="Switzerland Flag">
          <rect width="28" height="20" fill="#DA291C" />
          <rect x="12" y="4.5" width="4" height="11" fill="#FFFFFF" />
          <rect x="8.5" y="8" width="11" height="4" fill="#FFFFFF" />
        </svg>
      );
    case "Singapore":
      return (
        <svg viewBox="0 0 28 20" className={baseClass} aria-label="Singapore Flag">
          <rect width="28" height="10" fill="#EF3340" />
          <rect y="10" width="28" height="10" fill="#FFFFFF" />
          <circle cx="7.5" cy="5" r="3.2" fill="#FFFFFF" />
          <circle cx="8.8" cy="5" r="2.7" fill="#EF3340" />
          <circle cx="9.8" cy="3.6" r="0.6" fill="#FFFFFF" />
          <circle cx="11.2" cy="5" r="0.6" fill="#FFFFFF" />
          <circle cx="9.8" cy="6.4" r="0.6" fill="#FFFFFF" />
        </svg>
      );
    case "Ireland":
      return (
        <svg viewBox="0 0 28 20" className={baseClass} aria-label="Ireland Flag">
          <rect width="9.33" height="20" fill="#169B62" />
          <rect x="9.33" width="9.34" height="20" fill="#FFFFFF" />
          <rect x="18.67" width="9.33" height="20" fill="#FF883E" />
        </svg>
      );
    case "Australia":
      return (
        <svg viewBox="0 0 28 20" className={baseClass} aria-label="Australia Flag">
          <rect width="28" height="20" fill="#00008B" />
          <rect width="12" height="9" fill="#012169" />
          <path d="M6 0V9M0 4.5H12" stroke="#FFFFFF" strokeWidth="2.2" />
          <path d="M6 0V9M0 4.5H12" stroke="#C8102E" strokeWidth="1.1" />
          <circle cx="20.5" cy="5.5" r="1.1" fill="#FFFFFF" />
          <circle cx="23.5" cy="9.5" r="1" fill="#FFFFFF" />
          <circle cx="18.5" cy="12" r="1" fill="#FFFFFF" />
          <circle cx="21.5" cy="15.5" r="1.2" fill="#FFFFFF" />
          <circle cx="6" cy="14.5" r="1.7" fill="#FFFFFF" />
        </svg>
      );
    case "Japan":
      return (
        <svg viewBox="0 0 28 20" className={baseClass} aria-label="Japan Flag">
          <rect width="28" height="20" fill="#FFFFFF" />
          <circle cx="14" cy="10" r="5" fill="#BC002D" />
        </svg>
      );
    case "Schengen":
      return (
        <svg viewBox="0 0 28 20" className={baseClass} aria-label="Schengen Europe Flag">
          <rect width="28" height="20" fill="#003399" />
          <circle cx="14" cy="10" r="5.5" stroke="#FFCC00" strokeWidth="1.5" strokeDasharray="1.4 2.2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 28 20" className={baseClass} aria-label="Global Flag">
          <rect width="28" height="20" fill="#1E3A8A" />
          <circle cx="14" cy="10" r="6" stroke="#FFFFFF" strokeWidth="1.3" />
          <path d="M8 10H20M14 4V16" stroke="#FFFFFF" strokeWidth="1" />
        </svg>
      );
  }
}

export function HeroMobilityIllustration() {
  return (
    <svg
      viewBox="0 0 540 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto drop-shadow-sm"
      role="img"
      aria-label="ConnectLn Global Mobility certified talent advisory and visa approval illustration"
    >
      {/* Background architectural card */}
      <rect x="20" y="20" width="500" height="380" rx="28" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
      <circle cx="445" cy="95" r="78" fill="#EFF6FF" />
      <circle cx="110" cy="325" r="62" fill="#FEF2F2" />

      {/* Dotted flight arc */}
      <path
        d="M95 275C165 140 315 90 445 140"
        stroke="#254198"
        strokeWidth="2.2"
        strokeDasharray="6 6"
        strokeLinecap="round"
      />
      {/* Stylized plane */}
      <path
        d="M442 135L462 128L452 146L446 141L438 144L442 135Z"
        fill="#D92D20"
      />

      {/* Central Globe */}
      <circle cx="270" cy="215" r="98" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      <circle cx="270" cy="215" r="82" fill="#1E3A8A" />
      <ellipse cx="270" cy="215" rx="40" ry="82" stroke="#60A5FA" strokeWidth="1.5" strokeOpacity="0.6" />
      <ellipse cx="270" cy="215" rx="68" ry="82" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.35" />
      <path d="M188 215H352" stroke="#60A5FA" strokeWidth="1.5" strokeOpacity="0.6" />
      <path d="M198 175H342" stroke="#60A5FA" strokeWidth="1.2" strokeOpacity="0.45" />
      <path d="M198 255H342" stroke="#60A5FA" strokeWidth="1.2" strokeOpacity="0.45" />

      {/* City nodes on globe */}
      <circle cx="235" cy="182" r="5" fill="#FBBF24" />
      <circle cx="305" cy="196" r="5" fill="#FBBF24" />
      <circle cx="276" cy="242" r="5" fill="#34D399" />

      {/* Top-left Certified Advisory Card */}
      <g>
        <rect x="40" y="54" width="212" height="84" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
        <rect x="56" y="72" width="42" height="42" rx="11" fill="#EFF6FF" />
        <path
          d="M77 83L86 86.5V93C86 98.4 82.1 103.3 77 104.8C71.9 103.3 68 98.4 68 93V86.5L77 83Z"
          fill="#1E3A8A"
        />
        <path d="M73.5 93.5L76 96L81 90.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <text x="110" y="88" fill="#0F172A" fontSize="13" fontWeight="700" fontFamily="sans-serif">
          US-DOL Certified
        </text>
        <text x="110" y="106" fill="#475569" fontSize="10.5" fontWeight="500" fontFamily="sans-serif">
          Global Talent Advisory
        </text>
        <rect x="110" y="114" width="90" height="6" rx="3" fill="#DCFCE7" />
        <rect x="110" y="114" width="74" height="6" rx="3" fill="#16A34A" />
      </g>

      {/* Bottom-right Visa Stamp Card */}
      <g>
        <rect x="296" y="274" width="202" height="96" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
        <rect x="312" y="292" width="44" height="44" rx="12" fill="#FEF2F2" />
        <rect x="324" y="302" width="20" height="24" rx="3" fill="#D92D20" />
        <circle cx="334" cy="312" r="4" fill="#FFFFFF" />
        <rect x="328" y="319" width="12" height="2.5" rx="1.2" fill="#FFFFFF" />
        <text x="368" y="308" fill="#0F172A" fontSize="13" fontWeight="700" fontFamily="sans-serif">
          98% Visa Approval
        </text>
        <text x="368" y="326" fill="#475569" fontSize="10.5" fontWeight="500" fontFamily="sans-serif">
          Work • Study • Visit
        </text>
        <rect x="368" y="338" width="112" height="16" rx="8" fill="#EFF6FF" />
        <text x="378" y="349.5" fill="#1E3A8A" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">
          US · UK · CA · EU · SG
        </text>
      </g>

      {/* Bottom-left Employer Match Pill */}
      <rect x="44" y="292" width="184" height="60" rx="14" fill="#1E3A8A" />
      <circle cx="72" cy="322" r="14" fill="#254198" stroke="#FBBF24" strokeWidth="1.5" />
      <path d="M67 322L70.5 325.5L77.5 318.5" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="96" y="318" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="sans-serif">
        1,200+ Placements
      </text>
      <text x="96" y="335" fill="#BFDBFE" fontSize="10" fontWeight="500" fontFamily="sans-serif">
        USA &amp; Global Roles
      </text>
    </svg>
  );
}
