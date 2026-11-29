"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Tag, Copy, Check, ArrowRight, Sparkles } from "lucide-react";
import type { Offer } from "@/lib/types";

export function OffersClient({ offers }: { offers: Offer[] }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function copyCode(offer: Offer) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(offer.code).catch(() => undefined);
    }
    setCopiedId(offer.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {offers.map((offer) => (
        <div
          key={offer.id}
          className="flex flex-col justify-between rounded-3xl border border-[#1E2A4A] bg-[#10172C] p-6 transition hover:border-[#F5A623]/60"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5A623] px-3 py-1 text-[11px] font-extrabold text-[#070B19]">
                <Tag className="h-3 w-3" />
                {offer.discountLabel}
              </span>
              <span className="text-[11px] text-slate-400">
                Valid till {offer.validTill}
              </span>
            </div>

            <h2 className="mt-4 font-serif-luxury text-2xl font-bold text-white">
              {offer.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {offer.subtitle}
            </p>

            <div className="mt-4 rounded-xl border border-dashed border-[#F5A623]/50 bg-[#070B19] px-4 py-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                    Privilege Code
                  </span>
                  <span className="font-mono text-sm font-bold text-[#F5B014]">
                    {offer.code}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyCode(offer)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#1E2A4A] bg-[#10172C] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#F5A623]"
                >
                  {copiedId === offer.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#F5A623]" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <ul className="mt-4 space-y-1.5 text-xs text-slate-400">
              <li className="font-semibold text-slate-300">
                Applicable: {offer.applicableOn}
              </li>
              {offer.terms.map((t, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#F5A623]" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            href="/venues/v1"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#F5A623]/50 bg-[#0B1022] px-4 py-2.5 text-xs font-bold text-[#F5A623] transition hover:bg-[#F5A623] hover:text-[#070B19]"
          >
            Apply on Live Calendar
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ))}
    </div>
  );
}
