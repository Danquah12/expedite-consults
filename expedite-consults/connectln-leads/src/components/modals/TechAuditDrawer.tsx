"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Globe,
  Loader2,
  Mail,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import type { CrmLead } from "@/lib/types";

interface TechAuditDrawerProps {
  lead: CrmLead | null;
  analyzing: boolean;
  auditError?: string | null;
  onClose: () => void;
  onReanalyze: (lead: CrmLead, customDomain?: string) => void;
  onApplyPitchToNotes: (lead: CrmLead, pitch: string) => void;
}

export function TechAuditDrawer({
  lead,
  analyzing,
  auditError,
  onClose,
  onReanalyze,
  onApplyPitchToNotes,
}: TechAuditDrawerProps) {
  const [domainInput, setDomainInput] = useState("");

  useEffect(() => {
    if (lead) {
      setDomainInput(lead.techAudit?.domain || lead.website || "");
    }
  }, [lead]);

  if (!lead) return null;

  const audit = lead.techAudit;
  const isStandalone = lead.id === "__standalone__";
  const isLiveAudit = audit?.auditSource === "LIVE_AUDIT";
  const overallScore = audit?.score ?? audit?.seoScore ?? 0;

  function handleCustomDomainSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!lead) return;
    const target = domainInput.trim();
    if (!target) return;
    onReanalyze(lead, target);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl border-l border-slate-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-emerald-300">
                  <Sparkles className="h-3 w-3" />
                  LIVE DOMAIN AUDIT
                </span>
                {audit && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isLiveAudit
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-slate-700 text-slate-200"
                    }`}
                  >
                    {isLiveAudit ? "Live HTTP + DNS" : "Curated Fallback"}
                  </span>
                )}
              </div>
              <h3 className="mt-1.5 text-base font-bold text-white">
                {lead.businessName}
              </h3>
              <p className="text-xs text-slate-300">
                {audit?.domain || lead.website || "Enter any domain below to run a live scan"}
                {lead.city ? ` · ${lead.city}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close audit drawer"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Custom Domain Audit Bar */}
        <form
          onSubmit={handleCustomDomainSubmit}
          className="border-b border-slate-200 bg-slate-50 px-6 py-3"
        >
          <label
            htmlFor="custom-domain-audit-input"
            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            Audit Any Live Domain (HTTP, Tech Stack, MX, SPF &amp; DMARC)
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                id="custom-domain-audit-input"
                type="text"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                placeholder="e.g. stripe.com, vercel.com, or https://example.org"
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <button
              type="submit"
              disabled={analyzing || !domainInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer"
            >
              {analyzing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              Run Live Audit
            </button>
          </div>
          {auditError && (
            <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{auditError}</span>
            </div>
          )}
        </form>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {analyzing ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-emerald-600 mb-3" />
              <p className="text-sm font-semibold text-slate-800">
                Running live HTTP probe, tech stack fingerprint &amp; DNS MX/SPF/DMARC lookup...
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Inspecting {domainInput || lead.website || lead.businessName}
              </p>
            </div>
          ) : audit ? (
            <>
              {/* Live Website Metadata & Telemetry */}
              <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-white space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    <Activity className="h-3.5 w-3.5" />
                    Live Website &amp; HTTP Telemetry
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        audit.httpStatus && audit.httpStatus < 400
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-slate-800 text-slate-300 border border-slate-700"
                      }`}
                    >
                      {audit.httpStatus ? `HTTP ${audit.httpStatus}` : "HTTP N/A"}
                    </span>
                    <span className="rounded-full bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
                      {audit.latencyMs !== null && audit.latencyMs !== undefined
                        ? `${audit.latencyMs} ms`
                        : "Latency N/A"}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                    Detected Page &lt;title&gt;
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    {audit.title || "No live HTML <title> captured"}
                  </p>
                  {audit.description && (
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed line-clamp-3">
                      {audit.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Score Gauges */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                    <span>Digital &amp; Deliverability Score</span>
                    <span
                      className={
                        overallScore >= 70
                          ? "text-[#10B981]"
                          : overallScore >= 45
                          ? "text-[#EA580C]"
                          : "text-[#DC2626]"
                      }
                    >
                      {overallScore}/100
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        overallScore >= 70
                          ? "bg-[#10B981]"
                          : overallScore >= 45
                          ? "bg-[#EA580C]"
                          : "bg-[#DC2626]"
                      }`}
                      style={{ width: `${overallScore}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                    <span>Response / Mobile Speed</span>
                    <span
                      className={
                        audit.mobileScore >= 70
                          ? "text-[#10B981]"
                          : audit.mobileScore >= 40
                          ? "text-[#EA580C]"
                          : "text-[#DC2626]"
                      }
                    >
                      {audit.mobileScore}/100
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        audit.mobileScore >= 70
                          ? "bg-[#10B981]"
                          : audit.mobileScore >= 40
                          ? "bg-[#EA580C]"
                          : "bg-[#DC2626]"
                      }`}
                      style={{ width: `${audit.mobileScore}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* DNS Email & Deliverability Verification */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Mail className="h-3.5 w-3.5 text-emerald-600" />
                    DNS Mail &amp; Deliverability
                  </span>
                  <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    {audit.mailProvider || "No MX Host Detected"}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                      audit.hasSpf
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {audit.hasSpf ? (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    SPF {audit.hasSpf ? "Verified" : "Missing"}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                      audit.hasDmarc
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {audit.hasDmarc ? (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    DMARC {audit.hasDmarc ? "Verified" : "Missing"}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                      audit.sslEnabled
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {audit.sslEnabled ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    {audit.sslEnabled ? "HTTPS / SSL Active" : "No HTTPS"}
                  </span>
                </div>

                {audit.mxRecords && audit.mxRecords.length > 0 && (
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      MX Records
                    </p>
                    {audit.mxRecords.slice(0, 3).map((mx) => (
                      <div
                        key={`${mx.priority}-${mx.exchange}`}
                        className="flex items-center justify-between text-[11px] text-slate-700 font-mono"
                      >
                        <span className="truncate">{mx.exchange}</span>
                        <span className="ml-2 shrink-0 text-slate-400">
                          pri {mx.priority}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Stack Summary */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Detected Tech Stack
                  </span>
                  <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
                    Est. Deal: {audit.estimatedDealValue}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Globe className="h-4 w-4 text-slate-400" />
                  {audit.cmsPlatform}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(audit.techStack && audit.techStack.length > 0
                    ? audit.techStack
                    : audit.detectedTools
                  ).map((tool) => (
                    <span
                      key={tool}
                      className="rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                    >
                      {tool}
                    </span>
                  ))}
                  {audit.techStack &&
                    audit.techStack.length === 0 &&
                    audit.detectedTools.length === 0 && (
                      <span className="text-xs text-slate-400">
                        No known CMS or analytics signatures detected.
                      </span>
                    )}
                </div>
              </div>

              {/* Tracking Signals */}
              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Technical &amp; Marketing Signals
                </h4>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {[
                    { label: "SSL Certificate", ok: audit.sslEnabled },
                    { label: "Google Analytics", ok: audit.hasGoogleAnalytics },
                    { label: "Meta Pixel", ok: audit.hasMetaPixel },
                    { label: "Schema Markup", ok: audit.hasSchemaMarkup },
                  ].map((sig) => (
                    <div
                      key={sig.label}
                      className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 border border-slate-100"
                    >
                      {sig.ok ? (
                        <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-[#DC2626] shrink-0" />
                      )}
                      <span className="font-medium text-slate-700">
                        {sig.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommendations / Revenue Gaps */}
              <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#EA580C] mb-2.5">
                  <AlertTriangle className="h-4 w-4" />
                  Actionable Recommendations
                </h4>
                <ul className="space-y-2">
                  {(audit.recommendations && audit.recommendations.length > 0
                    ? audit.recommendations
                    : audit.criticalGaps
                  ).map((gap) => (
                    <li
                      key={gap}
                      className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#EA580C] shrink-0" />
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Recommended Pitch */}
              <div className="rounded-xl border border-blue-200 bg-[#EFF6FF]/60 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#2563EB] mb-1.5">
                  Recommended Agency Pitch
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {audit.recommendedPitch}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {!isStandalone && (
                    <button
                      type="button"
                      onClick={() => onApplyPitchToNotes(lead, audit.recommendedPitch)}
                      className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition cursor-pointer"
                    >
                      Copy Pitch to Call Notes
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onReanalyze(lead, domainInput.trim() || undefined)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    Re-run Live Scan
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-14 px-6 text-center">
              <Globe className="h-8 w-8 text-emerald-600 mb-2.5" />
              <p className="text-sm font-semibold text-slate-800">
                Enter any public domain above to run a live audit
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-sm">
                Inspects real HTTP response status, latency, page title, tech stack, MX mail host, and SPF/DMARC DNS records.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
