"use client";

import React from "react";
import { ArrowRight, CheckCircle2, Clock, Layers, MapPin, X } from "lucide-react";
import type { CaseStudy } from "@/lib/types";
import PortfolioPreviewSvg from "./PortfolioPreviewSvg";

interface CaseStudyModalProps {
  caseStudy: CaseStudy | null;
  onClose: () => void;
  onStartSimilar: (caseStudy: CaseStudy) => void;
}

export default function CaseStudyModal({
  caseStudy,
  onClose,
  onStartSimilar,
}: CaseStudyModalProps) {
  if (!caseStudy) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#262D3D] bg-[#12151E] p-6 text-slate-100 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 cursor-pointer rounded-lg border border-[#1F2430] bg-[#171B26] p-2 text-slate-400 transition-colors hover:border-[#3B6EF6] hover:text-white"
          aria-label="Close case study details"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-wrap items-center gap-2.5 pr-10">
          <span className="rounded-full border border-[#3B6EF6]/40 bg-[#3B6EF6]/15 px-3 py-1 text-xs font-semibold tracking-wide text-[#7BA4FF]">
            {caseStudy.category}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2430] bg-[#0B0D12] px-3 py-1 text-xs font-medium text-slate-300">
            <Clock className="h-3.5 w-3.5 text-[#3B6EF6]" />
            Delivered in {caseStudy.timeline}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2430] bg-[#0B0D12] px-3 py-1 text-xs font-medium text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-[#22C55E]" />
            {caseStudy.location}
          </span>
          <span className="rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-1 font-mono text-xs font-semibold text-[#4ADE80]">
            {caseStudy.budgetTier} USD
          </span>
        </div>

        <h3
          id="case-study-modal-title"
          className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl"
        >
          {caseStudy.title}
        </h3>
        <p className="mt-1 text-sm font-medium text-slate-400">
          Client: <span className="text-slate-200">{caseStudy.client}</span> &bull;{" "}
          {caseStudy.industry}
        </p>

        <div className="mt-6 overflow-hidden rounded-xl border border-[#1F2430] bg-[#0B0D12] p-2">
          <PortfolioPreviewSvg variant={caseStudy.previewVariant} className="h-52 w-full" />
        </div>

        {/* Measurable KPIs */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {caseStudy.metrics.map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl border border-[#1F2430] bg-[#0B0D12] p-4"
            >
              <div className="text-2xl font-extrabold text-[#7BA4FF]">
                {metric.value}
              </div>
              <div className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">
                {metric.label}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="rounded-xl border border-[#1F2430] bg-[#0E1119] p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Enterprise Challenge
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {caseStudy.challenge}
            </p>
          </div>
          <div className="rounded-xl border border-[#1F2430] bg-[#0E1119] p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#7BA4FF]">
              Engineered Solution
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {caseStudy.solution}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Layers className="h-4 w-4 text-[#3B6EF6]" />
            Architecture Highlights
          </h4>
          <ul className="mt-3 space-y-2">
            {caseStudy.architectureHighlights.map((highlight) => (
              <li
                key={highlight}
                className="flex items-start gap-2.5 text-sm text-slate-300"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#1F2430] pt-5">
          <div className="flex flex-wrap gap-2">
            {caseStudy.techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-md border border-[#1F2430] bg-[#0B0D12] px-2.5 py-1 font-mono text-xs text-slate-300"
              >
                {tech}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onStartSimilar(caseStudy)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3B6EF6] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#2563EB]"
          >
            Scope a Similar Project
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
