"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, Sparkles, X } from "lucide-react";
import { SERVICES } from "@/lib/data";

interface ConsultationModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedServices?: string[];
}

export default function ConsultationModal({
  isOpen,
  onClose,
  preselectedServices,
}: ConsultationModalProps) {
  const [selectedServices, setSelectedServices] = useState<string[]>(
    preselectedServices && preselectedServices.length > 0
      ? preselectedServices
      : ["Custom Software Development"]
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [projectBrief, setProjectBrief] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleService = (title: string) => {
    setSelectedServices((prev) =>
      prev.includes(title)
        ? prev.length > 1
          ? prev.filter((item) => item !== title)
          : prev
        : [...prev, title]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const matched = SERVICES.filter((s) => selectedServices.includes(s.title));
      const minSum = matched.reduce((acc, s) => acc + s.baseMinUsd, 0) || 15000;
      const maxSum = matched.reduce((acc, s) => acc + s.baseMaxUsd, 0) || 35000;
      const weeks = Math.max(4, matched.reduce((acc, s) => acc + s.baseWeeks, 0));

      const response = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          company,
          phone,
          services: selectedServices,
          complexity: "Enterprise Scale",
          velocity: "Standard",
          estimatedBudgetRange: `$${minSum.toLocaleString()} – $${maxSum.toLocaleString()} USD`,
          estimatedTimeline: `${weeks}–${weeks + 3} Weeks`,
          projectBrief,
          source: "Modal Booking",
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        consultation?: { referenceCode: string };
      };

      if (!response.ok) {
        setError(data.error ?? "Unable to submit consultation request.");
        return;
      }

      setSubmittedRef(data.consultation?.referenceCode ?? "CL-2026-NEW");
    } catch {
      setError("Network error while booking consultation. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setSubmittedRef(null);
    setError(null);
    setFullName("");
    setEmail("");
    setCompany("");
    setPhone("");
    setProjectBrief("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consultation-modal-title"
      onClick={resetAndClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#262D3D] bg-[#12151E] p-6 text-slate-100 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={resetAndClose}
          className="absolute right-5 top-5 cursor-pointer rounded-lg border border-[#1F2430] bg-[#171B26] p-2 text-slate-400 transition-colors hover:border-[#3B6EF6] hover:text-white"
          aria-label="Close consultation modal"
        >
          <X className="h-4 w-4" />
        </button>

        {submittedRef ? (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#22C55E]/40 bg-[#22C55E]/15 text-[#22C55E]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-2xl font-bold text-white">
              Consultation Confirmed
            </h3>
            <p className="mt-2 text-sm text-slate-300">
              Reference ID:{" "}
              <span className="font-mono font-semibold text-[#7BA4FF]">
                {submittedRef}
              </span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              A Principal Solutions Architect at ConnectLn Studio will review your brief and send calendar slots within 4 business hours.
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="mt-6 cursor-pointer rounded-full bg-[#3B6EF6] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#2563EB]"
            >
              Return to Overview
            </button>
          </div>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3B6EF6]/35 bg-[#3B6EF6]/12 px-3 py-1 text-xs font-semibold text-[#7BA4FF]">
              <Sparkles className="h-3.5 w-3.5" />
              FREE ARCHITECTURE &amp; GROWTH SESSION
            </span>
            <h3
              id="consultation-modal-title"
              className="mt-3 text-2xl font-bold tracking-tight text-white"
            >
              Book Your Strategy Consultation
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Direct access to senior engineering &amp; digital growth leads at studio.connectln.app.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Focus Areas
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SERVICES.map((service) => {
                    const active = selectedServices.includes(service.title);
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => toggleService(service.title)}
                        className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? "border-[#3B6EF6] bg-[#3B6EF6]/20 text-white"
                            : "border-[#1F2430] bg-[#0B0D12] text-slate-400 hover:border-slate-600 hover:text-slate-200"
                        }`}
                      >
                        {service.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="mt-1.5 w-full rounded-xl border border-[#1F2430] bg-[#0B0D12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B6EF6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="mt-1.5 w-full rounded-xl border border-[#1F2430] bg-[#0B0D12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B6EF6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Company
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="NorthStar Systems Inc."
                    className="mt-1.5 w-full rounded-xl border border-[#1F2430] bg-[#0B0D12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B6EF6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (415) 555-0182"
                    className="mt-1.5 w-full rounded-xl border border-[#1F2430] bg-[#0B0D12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B6EF6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Project Goals &amp; Timeline *
                </label>
                <textarea
                  required
                  rows={3}
                  value={projectBrief}
                  onChange={(e) => setProjectBrief(e.target.value)}
                  placeholder="Briefly describe what you are building, key integrations, or target launch window..."
                  className="mt-1.5 w-full rounded-xl border border-[#1F2430] bg-[#0B0D12] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B6EF6] focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#3B6EF6] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#3B6EF6]/25 transition-all hover:bg-[#2563EB] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Scheduling Consultation...
                  </>
                ) : (
                  "Request Free Consultation"
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
