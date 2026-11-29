import React from "react";

export function ExecutiveHeroGraphic() {
  return (
    <div className="relative w-full max-w-lg mx-auto">
      <div className="absolute -inset-4 bg-[#2B95D6]/15 blur-3xl rounded-full pointer-events-none" />
      <div className="relative rounded-2xl border border-white/15 bg-[#0D1B30]/90 backdrop-blur-md p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <span className="text-xs font-semibold tracking-wider uppercase text-slate-300">
              US &amp; Global Advisory Desk
            </span>
          </div>
          <span className="rounded-full bg-[#2B95D6]/20 border border-[#2B95D6]/40 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
            FY 2026–27 Live
          </span>
        </div>

        {/* Custom Crisp SVG Architecture & Hiring Funnel Visual */}
        <svg
          viewBox="0 0 420 220"
          className="w-full h-auto mt-4"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="ConnectLn Talent Advisory Global Tech Corridor & Compliance Overview"
        >
          <defs>
            <linearGradient id="clCardGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#132542" />
              <stop offset="100%" stopColor="#0A1324" />
            </linearGradient>
            <linearGradient id="clAzure" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2B95D6" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>

          {/* Subtle Grid */}
          <path
            d="M0 44H420 M0 88H420 M0 132H420 M0 176H420 M84 0V220 M168 0V220 M252 0V220 M336 0V220"
            stroke="#FFFFFF"
            strokeOpacity="0.05"
            strokeWidth="1"
          />

          {/* Top Left Stat Box */}
          <rect
            x="10"
            y="12"
            width="192"
            height="84"
            rx="12"
            fill="url(#clCardGrad)"
            stroke="#2B95D6"
            strokeOpacity="0.35"
          />
          <text x="26" y="38" fill="#94A3B8" fontSize="10" fontWeight="600">
            AVG. LATERAL SHORTLIST
          </text>
          <text x="26" y="68" fill="#FFFFFF" fontSize="24" fontWeight="800">
            14 Days
          </text>
          <text x="122" y="68" fill="#34D399" fontSize="11" fontWeight="700">
            RSU &amp; EOR Ready
          </text>

          {/* Top Right Stat Box */}
          <rect
            x="218"
            y="12"
            width="192"
            height="84"
            rx="12"
            fill="url(#clCardGrad)"
            stroke="#FFFFFF"
            strokeOpacity="0.14"
          />
          <text x="234" y="38" fill="#94A3B8" fontSize="10" fontWeight="600">
            GLOBAL HR COMPLIANCE
          </text>
          <text x="234" y="68" fill="#FFFFFF" fontSize="24" fontWeight="800">
            100%
          </text>
          <text x="304" y="68" fill="#38BDF8" fontSize="11" fontWeight="700">
            FLSA · GDPR
          </text>

          {/* Bottom Wide Pipeline Visual */}
          <rect
            x="10"
            y="112"
            width="400"
            height="96"
            rx="12"
            fill="url(#clCardGrad)"
            stroke="#FFFFFF"
            strokeOpacity="0.14"
          />
          <text x="26" y="136" fill="#E2E8F0" fontSize="11" fontWeight="700">
            Active Mandates Across Global Tech Hubs
          </text>

          {/* City Nodes */}
          <line x1="56" y1="168" x2="364" y2="168" stroke="url(#clAzure)" strokeWidth="2.5" strokeDasharray="4 4" />
          <circle cx="56" cy="168" r="7" fill="#2B95D6" />
          <circle cx="158" cy="168" r="7" fill="#14B8A6" />
          <circle cx="260" cy="168" r="7" fill="#38BDF8" />
          <circle cx="364" cy="168" r="7" fill="#2B95D6" />

          <text x="56" y="192" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontWeight="600">
            San Francisco
          </text>
          <text x="158" y="192" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontWeight="600">
            New York
          </text>
          <text x="260" y="192" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontWeight="600">
            Austin
          </text>
          <text x="364" y="192" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontWeight="600">
            London
          </text>
        </svg>

        <div className="mt-4 grid grid-cols-3 gap-3 text-center pt-4 border-t border-white/10">
          <div>
            <p className="text-base font-bold text-white">420+</p>
            <p className="text-[11px] text-slate-400">Tech &amp; CXO Closes</p>
          </div>
          <div>
            <p className="text-base font-bold text-white">$150K–$375K</p>
            <p className="text-[11px] text-slate-400">USD Comp Band</p>
          </div>
          <div>
            <p className="text-base font-bold text-white">92%</p>
            <p className="text-[11px] text-slate-400">12-Mo Retention</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ComplianceShieldSvg() {
  return (
    <svg
      viewBox="0 0 180 180"
      className="w-36 h-36 sm:w-44 sm:h-44 shrink-0"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="shieldFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2B95D6" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      <circle cx="90" cy="90" r="80" fill="#132542" stroke="#2B95D6" strokeOpacity="0.3" strokeWidth="1.5" />
      <circle cx="90" cy="90" r="64" fill="none" stroke="#FFFFFF" strokeOpacity="0.08" strokeDasharray="4 4" />
      <path
        d="M90 28L136 46V86C136 116.5 116.4 142.8 90 152C63.6 142.8 44 116.5 44 86V46L90 28Z"
        fill="url(#shieldFill)"
        stroke="#38BDF8"
        strokeWidth="2.5"
      />
      <path
        d="M72 90L84 102L110 74"
        fill="none"
        stroke="#34D399"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
