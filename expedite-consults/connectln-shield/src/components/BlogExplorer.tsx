"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Search, X } from "lucide-react";
import { AdvisoryArticle, SeverityLevel } from "@/lib/types";
import { useConsultationModal } from "./ConsultationContext";

const CATEGORIES: Array<"All" | AdvisoryArticle["category"]> = [
  "All",
  "GDPR & CCPA",
  "VAPT & AppSec",
  "Cloud & DevSecOps",
  "Incident Response",
];

const SEVERITY_STYLE: Record<SeverityLevel, string> = {
  Critical: "bg-rose-50 text-rose-700 border border-rose-200",
  High: "bg-amber-50 text-amber-700 border border-amber-200",
  Medium: "bg-yellow-50 text-yellow-700 border border-yellow-200",
  Pass: "bg-emerald-50 text-emerald-700 border border-emerald-200",
};

export function BlogExplorer({ articles }: { articles: AdvisoryArticle[] }) {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get("article");
  const { openModal } = useConsultationModal();

  const [category, setCategory] = useState<"All" | AdvisoryArticle["category"]>("All");
  const [query, setQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialSlug);

  const filtered = useMemo(() => {
    return articles.filter((art) => {
      const matchesCat = category === "All" || art.category === category;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        art.title.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [articles, category, query]);

  const activeArticle = useMemo(() => {
    if (!selectedSlug) return filtered[0] ?? null;
    return (
      articles.find((a) => a.slug === selectedSlug) ?? filtered[0] ?? null
    );
  }, [articles, filtered, selectedSlug]);

  return (
    <div className="space-y-8">
      {/* Filter Toolbar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0A192F] text-[#38BDF8]"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search advisories, GDPR, SOC 2, BOLA..."
            className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Main Split View: Article list + Reader */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left List */}
        <div className="lg:col-span-5 space-y-4">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
              No security advisories match your current filter.
            </div>
          ) : (
            filtered.map((art) => {
              const isSelected = activeArticle?.id === art.id;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setSelectedSlug(art.slug)}
                  className={`w-full rounded-2xl border p-5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? "border-[#0284C7] bg-[#F0F9FF]/60 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-[#0A192F] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#38BDF8]">
                      {art.category}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${SEVERITY_STYLE[art.severityTag]}`}
                    >
                      {art.severityTag}
                    </span>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-[#07101E] leading-snug">
                    {art.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-2">
                    {art.summary}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{art.publishedAt}</span>
                    <span>{art.readTime}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Reader */}
        <div className="lg:col-span-7">
          {activeArticle ? (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-[#0A192F] px-3 py-1 font-mono text-xs font-medium text-[#38BDF8]">
                    {activeArticle.category}
                  </span>
                  <span className="text-xs text-slate-500">
                    {activeArticle.publishedAt} · {activeArticle.readTime}
                  </span>
                </div>
                <span
                  className={`rounded-md px-2.5 py-0.5 font-mono text-xs font-semibold ${SEVERITY_STYLE[activeArticle.severityTag]}`}
                >
                  Impact: {activeArticle.severityTag}
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold text-[#07101E] sm:text-3xl leading-tight">
                  {activeArticle.title}
                </h2>
                <p className="mt-2 text-xs font-medium text-slate-500">
                  By <strong className="text-slate-800">{activeArticle.author}</strong> —{" "}
                  {activeArticle.authorRole}
                </p>
                <p className="mt-4 text-base leading-relaxed text-slate-700">
                  {activeArticle.summary}
                </p>
              </div>

              {/* Key Takeaways */}
              <div className="rounded-xl border border-[#38BDF8]/30 bg-[#F0F9FF] p-5">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#0369A1]">
                  Executive Takeaways
                </h3>
                <ul className="mt-3 space-y-2">
                  {activeArticle.keyTakeaways.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2 text-sm text-slate-800"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#0284C7] shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Body Sections */}
              <div className="space-y-5">
                {activeArticle.sections.map((sec) => (
                  <div key={sec.heading}>
                    <h3 className="text-lg font-bold text-[#07101E]">
                      {sec.heading}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {sec.body}
                    </p>
                  </div>
                ))}
              </div>

              {/* Remediation Checklist */}
              <div className="rounded-xl bg-[#07101E] p-5 text-white">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                  Remediation Checklist
                </h3>
                <ul className="mt-3 space-y-2">
                  {activeArticle.remediationChecklist.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-200"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#38BDF8] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">
                    Need help validating these controls in your stack?
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      openModal({
                        serviceFocus:
                          activeArticle.category === "GDPR & CCPA"
                            ? "GDPR & CCPA Privacy Compliance"
                            : "Penetration Testing & VAPT",
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#38BDF8] px-4 py-2 text-xs font-semibold text-[#07101E] hover:bg-[#5cd0fb] cursor-pointer"
                  >
                    Talk to ConnectLn Shield advisory
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ) : null}
        </div>
      </div>
    </div>
  );
}
