import React from "react";
import type { CaseStudy } from "@/lib/types";

interface PortfolioPreviewSvgProps {
  variant: CaseStudy["previewVariant"];
  className?: string;
}

export default function PortfolioPreviewSvg({
  variant,
  className = "h-44 w-full",
}: PortfolioPreviewSvgProps) {
  switch (variant) {
    case "saas-erp":
      return (
        <svg viewBox="0 0 400 210" fill="none" className={className} aria-hidden="true">
          <rect width="400" height="210" rx="12" fill="#0B0F18" />
          <path d="M0 40H400" stroke="#1F2430" strokeWidth="1" />
          <path d="M92 40V210" stroke="#1F2430" strokeWidth="1" />
          {/* Window dots */}
          <circle cx="20" cy="20" r="4" fill="#334155" />
          <circle cx="34" cy="20" r="4" fill="#334155" />
          <circle cx="48" cy="20" r="4" fill="#3B6EF6" />
          <rect x="76" y="13" width="110" height="14" rx="4" fill="#171C28" />
          <rect x="312" y="12" width="70" height="16" rx="8" fill="#1E3A8A" opacity="0.7" />
          {/* Sidebar */}
          <rect x="14" y="56" width="62" height="10" rx="3" fill="#3B6EF6" opacity="0.85" />
          <rect x="14" y="76" width="54" height="8" rx="3" fill="#1F2430" />
          <rect x="14" y="92" width="60" height="8" rx="3" fill="#1F2430" />
          <rect x="14" y="108" width="46" height="8" rx="3" fill="#1F2430" />
          <rect x="14" y="124" width="56" height="8" rx="3" fill="#1F2430" />
          {/* KPI Cards */}
          <rect x="108" y="54" width="84" height="44" rx="8" fill="#131824" stroke="#1F2430" />
          <rect x="118" y="64" width="38" height="6" rx="2" fill="#64748B" />
          <rect x="118" y="76" width="58" height="11" rx="3" fill="#7BA4FF" />
          <rect x="202" y="54" width="84" height="44" rx="8" fill="#131824" stroke="#1F2430" />
          <rect x="212" y="64" width="42" height="6" rx="2" fill="#64748B" />
          <rect x="212" y="76" width="52" height="11" rx="3" fill="#22C55E" />
          <rect x="296" y="54" width="88" height="44" rx="8" fill="#131824" stroke="#1F2430" />
          <rect x="306" y="64" width="48" height="6" rx="2" fill="#64748B" />
          <rect x="306" y="76" width="58" height="11" rx="3" fill="#F8FAFC" />
          {/* Chart Panel */}
          <rect x="108" y="108" width="276" height="88" rx="8" fill="#131824" stroke="#1F2430" />
          <path
            d="M122 174L158 158L196 164L236 138L278 144L320 124L368 128"
            stroke="#3B6EF6"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M122 174L158 158L196 164L236 138L278 144L320 124L368 128V184H122V174Z"
            fill="#3B6EF6"
            fillOpacity="0.14"
          />
          <circle cx="236" cy="138" r="4" fill="#7BA4FF" />
          <circle cx="320" cy="124" r="4" fill="#3B6EF6" />
        </svg>
      );

    case "mobile-fintech":
      return (
        <svg viewBox="0 0 400 210" fill="none" className={className} aria-hidden="true">
          <rect width="400" height="210" rx="12" fill="#0B0F18" />
          <circle cx="200" cy="105" r="88" fill="#3B6EF6" fillOpacity="0.08" />
          {/* Left analytics chip */}
          <rect x="26" y="46" width="112" height="118" rx="10" fill="#131824" stroke="#1F2430" />
          <rect x="38" y="60" width="52" height="7" rx="3" fill="#7BA4FF" />
          <rect x="38" y="76" width="84" height="20" rx="5" fill="#182032" />
          <rect x="38" y="106" width="66" height="6" rx="2" fill="#475569" />
          <rect x="38" y="120" width="84" height="6" rx="2" fill="#334155" />
          <rect x="38" y="138" width="44" height="12" rx="6" fill="#22C55E" fillOpacity="0.25" />
          {/* Phone shell center */}
          <rect x="150" y="16" width="100" height="178" rx="18" fill="#101522" stroke="#3B6EF6" strokeWidth="1.6" />
          <rect x="182" y="24" width="36" height="5" rx="2.5" fill="#1F2430" />
          {/* Virtual Treasury Card */}
          <rect x="162" y="38" width="76" height="46" rx="8" fill="#2563EB" />
          <rect x="170" y="48" width="18" height="12" rx="3" fill="#93C5FD" opacity="0.8" />
          <rect x="170" y="68" width="46" height="6" rx="2" fill="#FFFFFF" opacity="0.85" />
          {/* Biometric & FX list */}
          <rect x="162" y="94" width="76" height="24" rx="6" fill="#171E2E" />
          <circle cx="174" cy="106" r="5" fill="#22C55E" />
          <rect x="185" y="103" width="40" height="6" rx="2" fill="#E2E8F0" />
          <rect x="162" y="124" width="76" height="24" rx="6" fill="#171E2E" />
          <circle cx="174" cy="136" r="5" fill="#7BA4FF" />
          <rect x="185" y="133" width="36" height="6" rx="2" fill="#94A3B8" />
          <rect x="174" y="160" width="52" height="20" rx="10" fill="#3B6EF6" />
          {/* Right FX badge */}
          <rect x="262" y="54" width="112" height="102" rx="10" fill="#131824" stroke="#1F2430" />
          <path d="M276 124L298 106L320 112L356 82" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="276" y="68" width="48" height="7" rx="3" fill="#94A3B8" />
          <rect x="276" y="136" width="68" height="8" rx="3" fill="#334155" />
        </svg>
      );

    case "ai-workflow":
      return (
        <svg viewBox="0 0 400 210" fill="none" className={className} aria-hidden="true">
          <rect width="400" height="210" rx="12" fill="#0B0F18" />
          {/* Subtle circuit grid */}
          <path d="M40 105H360" stroke="#1F2430" strokeDasharray="4 4" />
          <path d="M200 28V182" stroke="#1F2430" strokeDasharray="4 4" />
          {/* Connectors */}
          <path d="M114 70C144 70 144 105 168 105" stroke="#3B6EF6" strokeWidth="2" />
          <path d="M114 140C144 140 144 105 168 105" stroke="#7BA4FF" strokeWidth="2" />
          <path d="M236 105C262 105 262 68 292 68" stroke="#22C55E" strokeWidth="2" />
          <path d="M236 105C262 105 262 142 292 142" stroke="#3B6EF6" strokeWidth="2" />
          {/* Left Nodes */}
          <rect x="26" y="48" width="88" height="44" rx="8" fill="#131824" stroke="#2B3548" />
          <rect x="38" y="60" width="46" height="6" rx="2" fill="#7BA4FF" />
          <rect x="38" y="72" width="62" height="6" rx="2" fill="#475569" />
          <rect x="26" y="118" width="88" height="44" rx="8" fill="#131824" stroke="#2B3548" />
          <rect x="38" y="130" width="52" height="6" rx="2" fill="#93C5FD" />
          <rect x="38" y="142" width="58" height="6" rx="2" fill="#475569" />
          {/* Center LLM Engine Core */}
          <rect x="164" y="68" width="74" height="74" rx="16" fill="#16213E" stroke="#3B6EF6" strokeWidth="2" />
          <circle cx="201" cy="98" r="14" fill="#3B6EF6" fillOpacity="0.25" stroke="#7BA4FF" strokeWidth="1.5" />
          <circle cx="201" cy="98" r="5" fill="#7BA4FF" />
          <rect x="180" y="122" width="42" height="6" rx="3" fill="#E2E8F0" />
          {/* Right Output Nodes */}
          <rect x="292" y="46" width="84" height="44" rx="8" fill="#131824" stroke="#22C55E" strokeOpacity="0.5" />
          <circle cx="306" cy="60" r="4" fill="#22C55E" />
          <rect x="316" y="57" width="44" height="6" rx="2" fill="#E2E8F0" />
          <rect x="302" y="71" width="60" height="6" rx="2" fill="#475569" />
          <rect x="292" y="120" width="84" height="44" rx="8" fill="#131824" stroke="#3B6EF6" strokeOpacity="0.6" />
          <circle cx="306" cy="134" r="4" fill="#3B6EF6" />
          <rect x="316" y="131" width="46" height="6" rx="2" fill="#E2E8F0" />
          <rect x="302" y="145" width="58" height="6" rx="2" fill="#475569" />
        </svg>
      );

    case "ecommerce-headless":
      return (
        <svg viewBox="0 0 400 210" fill="none" className={className} aria-hidden="true">
          <rect width="400" height="210" rx="12" fill="#0B0F18" />
          {/* Browser Frame */}
          <rect x="24" y="20" width="352" height="170" rx="10" fill="#121722" stroke="#1F2430" />
          <path d="M24 46H376" stroke="#1F2430" />
          <rect x="42" y="29" width="54" height="8" rx="3" fill="#3B6EF6" />
          <rect x="286" y="28" width="72" height="10" rx="5" fill="#1E293B" />
          {/* Product grid */}
          <rect x="42" y="60" width="144" height="114" rx="8" fill="#171E2E" stroke="#273248" />
          <rect x="54" y="72" width="120" height="58" rx="6" fill="#2563EB" fillOpacity="0.22" />
          <circle cx="114" cy="101" r="18" fill="#3B6EF6" fillOpacity="0.55" />
          <rect x="54" y="140" width="74" height="7" rx="3" fill="#F8FAFC" />
          <rect x="54" y="153" width="46" height="10" rx="5" fill="#22C55E" fillOpacity="0.3" />
          {/* Right cards */}
          <rect x="198" y="60" width="78" height="52" rx="8" fill="#171E2E" stroke="#1F2430" />
          <rect x="208" y="72" width="58" height="20" rx="4" fill="#3B6EF6" fillOpacity="0.3" />
          <rect x="208" y="98" width="42" height="6" rx="2" fill="#94A3B8" />
          <rect x="284" y="60" width="76" height="52" rx="8" fill="#171E2E" stroke="#1F2430" />
          <rect x="294" y="72" width="56" height="20" rx="4" fill="#7BA4FF" fillOpacity="0.25" />
          <rect x="294" y="98" width="40" height="6" rx="2" fill="#94A3B8" />
          {/* Edge speed bar */}
          <rect x="198" y="122" width="162" height="52" rx="8" fill="#141B29" stroke="#2563EB" strokeOpacity="0.5" />
          <rect x="210" y="134" width="66" height="6" rx="2" fill="#7BA4FF" />
          <rect x="210" y="148" width="136" height="10" rx="5" fill="#1F2937" />
          <rect x="210" y="148" width="112" height="10" rx="5" fill="#22C55E" />
        </svg>
      );

    case "healthcare-portal":
      return (
        <svg viewBox="0 0 400 210" fill="none" className={className} aria-hidden="true">
          <rect width="400" height="210" rx="12" fill="#0B0F18" />
          <rect x="22" y="20" width="356" height="170" rx="10" fill="#121722" stroke="#1F2430" />
          {/* Clinical header */}
          <rect x="38" y="34" width="22" height="22" rx="6" fill="#2563EB" />
          <path d="M49 40V50M44 45H54" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="70" y="38" width="96" height="8" rx="3" fill="#E2E8F0" />
          <rect x="70" y="50" width="60" height="5" rx="2" fill="#64748B" />
          <rect x="292" y="36" width="70" height="18" rx="9" fill="#22C55E" fillOpacity="0.2" />
          {/* ECG telemetry wave */}
          <rect x="38" y="72" width="206" height="102" rx="8" fill="#171E2E" stroke="#1F2430" />
          <path
            d="M52 126H86L98 102L112 146L126 92L140 136L154 122H230"
            stroke="#3B6EF6"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="52" y="84" width="68" height="6" rx="2" fill="#7BA4FF" />
          <rect x="52" y="156" width="96" height="6" rx="2" fill="#475569" />
          {/* Patient queue */}
          <rect x="256" y="72" width="106" height="46" rx="8" fill="#171E2E" stroke="#1F2430" />
          <circle cx="272" cy="95" r="9" fill="#3B6EF6" fillOpacity="0.35" />
          <rect x="288" y="88" width="58" height="6" rx="2" fill="#E2E8F0" />
          <rect x="288" y="99" width="42" height="5" rx="2" fill="#22C55E" />
          <rect x="256" y="128" width="106" height="46" rx="8" fill="#171E2E" stroke="#1F2430" />
          <circle cx="272" cy="151" r="9" fill="#7BA4FF" fillOpacity="0.3" />
          <rect x="288" y="144" width="54" height="6" rx="2" fill="#E2E8F0" />
          <rect x="288" y="155" width="46" height="5" rx="2" fill="#7BA4FF" />
        </svg>
      );

    case "influencer-analytics":
    default:
      return (
        <svg viewBox="0 0 400 210" fill="none" className={className} aria-hidden="true">
          <rect width="400" height="210" rx="12" fill="#0B0F18" />
          <rect x="24" y="20" width="352" height="170" rx="10" fill="#121722" stroke="#1F2430" />
          {/* Top ROAS metric strip */}
          <rect x="40" y="36" width="98" height="44" rx="8" fill="#171E2E" stroke="#2563EB" strokeOpacity="0.45" />
          <rect x="52" y="46" width="44" height="5" rx="2" fill="#94A3B8" />
          <rect x="52" y="58" width="56" height="11" rx="3" fill="#22C55E" />
          <rect x="150" y="36" width="98" height="44" rx="8" fill="#171E2E" stroke="#1F2430" />
          <rect x="162" y="46" width="48" height="5" rx="2" fill="#94A3B8" />
          <rect x="162" y="58" width="58" height="11" rx="3" fill="#7BA4FF" />
          <rect x="260" y="36" width="100" height="44" rx="8" fill="#171E2E" stroke="#1F2430" />
          <rect x="272" y="46" width="46" height="5" rx="2" fill="#94A3B8" />
          <rect x="272" y="58" width="60" height="11" rx="3" fill="#F8FAFC" />
          {/* Bar Chart */}
          <rect x="40" y="92" width="208" height="82" rx="8" fill="#171E2E" stroke="#1F2430" />
          <rect x="58" y="132" width="18" height="30" rx="4" fill="#334155" />
          <rect x="86" y="118" width="18" height="44" rx="4" fill="#3B6EF6" opacity="0.7" />
          <rect x="114" y="124" width="18" height="38" rx="4" fill="#3B6EF6" />
          <rect x="142" y="106" width="18" height="56" rx="4" fill="#7BA4FF" />
          <rect x="170" y="114" width="18" height="48" rx="4" fill="#3B6EF6" />
          <rect x="198" y="100" width="18" height="62" rx="4" fill="#22C55E" />
          {/* Creator Rank */}
          <rect x="260" y="92" width="100" height="82" rx="8" fill="#171E2E" stroke="#1F2430" />
          <circle cx="278" cy="112" r="8" fill="#3B6EF6" />
          <rect x="292" y="109" width="54" height="6" rx="2" fill="#E2E8F0" />
          <circle cx="278" cy="136" r="8" fill="#22C55E" />
          <rect x="292" y="133" width="48" height="6" rx="2" fill="#CBD5E1" />
          <circle cx="278" cy="158" r="8" fill="#7BA4FF" />
          <rect x="292" y="155" width="44" height="6" rx="2" fill="#94A3B8" />
        </svg>
      );
  }
}
