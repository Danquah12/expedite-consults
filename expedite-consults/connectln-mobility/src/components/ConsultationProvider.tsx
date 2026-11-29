"use client";

import React, { createContext, useContext, useState } from "react";
import { CheckCircle2, Mail, Phone, Send, ShieldCheck, X } from "lucide-react";
import type { InquiryServiceType } from "@/lib/types";

interface ConsultationModalOptions {
  title?: string;
  defaultService?: InquiryServiceType;
  defaultCountry?: string;
}

interface ConsultationContextValue {
  openModal: (opts?: ConsultationModalOptions) => void;
}

const ConsultationContext = createContext<ConsultationContextValue | null>(null);

export function useConsultationModal(): ConsultationContextValue {
  const ctx = useContext(ConsultationContext);
  if (!ctx) {
    return { openModal: () => {} };
  }
  return ctx;
}

export function ConsultationProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("ConnectLn Live Concierge");
  const [serviceType, setServiceType] = useState<InquiryServiceType>("Live Concierge");
  const [targetCountry, setTargetCountry] = useState("USA");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [referenceId, setReferenceId] = useState("");

  function openModal(opts?: ConsultationModalOptions) {
    setModalTitle(opts?.title ?? "ConnectLn Live Concierge");
    setServiceType(opts?.defaultService ?? "Live Concierge");
    setTargetCountry(opts?.defaultCountry ?? "USA");
    setReferenceId("");
    setError("");
    setIsOpen(true);
  }

  function closeModal() {
    setIsOpen(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!fullName.trim() || !phone.trim()) {
      setError("Please enter your full name and phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType,
          fullName,
          phone,
          email,
          targetCountry,
          message:
            message.trim() ||
            `Requesting instant advisor callback for ${serviceType} (${targetCountry}).`,
        }),
      });
      const data = (await res.json()) as { referenceId?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Submission failed. Please try again.");
      } else {
        setReferenceId(data.referenceId ?? "CLM-INQ-2026-NEW");
      }
    } catch {
      setError("Network error while sending request.");
    } finally {
      setSubmitting(false);
    }
  }

  const mailtoUrl = `mailto:mobility@connectln.app?subject=${encodeURIComponent(
    `${serviceType} Inquiry — ${targetCountry}`
  )}&body=${encodeURIComponent(
    `Hello ConnectLn Global Mobility Desk,\n\nName: ${fullName || "Prospective Client"}\nPhone: ${phone || "N/A"}\nService: ${serviceType}\nTarget Country: ${targetCountry}\nDetails: ${message || "Requesting relocation & visa guidance."}`
  )}`;

  return (
    <ConsultationContext.Provider value={{ openModal }}>
      {children}

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="consult-modal-title"
        >
          <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#20409A] to-[#17307A] px-6 py-5 text-white flex items-start justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300 mb-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  License No: US-DOL-2026-88412
                </div>
                <h2 id="consult-modal-title" className="text-lg font-bold">
                  {modalTitle}
                </h2>
                <p className="text-xs text-blue-100 mt-0.5">
                  Global Mobility Desk: +1 (212) 555-0194 • mobility@connectln.app
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-blue-100 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {referenceId ? (
                <div className="text-center py-4 space-y-4">
                  <div className="mx-auto w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Consultation Logged Successfully
                    </h3>
                    <p className="text-sm text-slate-600 mt-1">
                      Our senior mobility advisor at New York HQ will reach out shortly.
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                      Your Tracking Reference ID
                    </p>
                    <p className="text-xl font-bold text-[#1E3A8A] mt-1 font-mono">
                      {referenceId}
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <a
                      href="tel:+12125550194"
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#17307A] transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      Call +1 (212) 555-0194
                    </a>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-[#D92D20]">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Service Pathway
                      </label>
                      <select
                        value={serviceType}
                        onChange={(e) => setServiceType(e.target.value as InquiryServiceType)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#1E3A8A] focus:outline-none"
                      >
                        <option value="Live Concierge">Live Concierge</option>
                        <option value="Free Visa Assessment">Free Visa Assessment</option>
                        <option value="Jobs Abroad">Global Talent Placement</option>
                        <option value="Study Visa">Study Visa Advisory</option>
                        <option value="Visit Visa">Business &amp; Visit Visa</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Preferred Country
                      </label>
                      <select
                        value={targetCountry}
                        onChange={(e) => setTargetCountry(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#1E3A8A] focus:outline-none"
                      >
                        <option value="USA">United States (USA)</option>
                        <option value="UK">United Kingdom</option>
                        <option value="Germany">Germany</option>
                        <option value="Canada">Canada</option>
                        <option value="Switzerland">Switzerland</option>
                        <option value="Singapore">Singapore</option>
                        <option value="Australia">Australia</option>
                        <option value="Ireland">Ireland</option>
                        <option value="Schengen">Schengen Europe</option>
                        <option value="Japan">Japan</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Jordan Taylor"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (212) 555-0194"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@mobility.connectln.app"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Qualification / Question
                    </label>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share your profession, qualification, or visa query..."
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#17307A] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      {submitting ? "Submitting..." : "Get Reference & Callback"}
                    </button>
                    <a
                      href={mailtoUrl}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D92D20] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#b92217] transition-colors"
                    >
                      <Mail className="w-4 h-4" />
                      Email Desk
                    </a>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </ConsultationContext.Provider>
  );
}
