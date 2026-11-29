"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, PhoneCall, ShieldAlert, X } from "lucide-react";
import { useConsultationModal } from "./ConsultationContext";

const SERVICE_OPTIONS = [
  "Managed Cyber Security",
  "Penetration Testing & VAPT",
  "Security Compliance & Audit",
  "GDPR & CCPA Privacy Compliance",
  "Incident Response",
  "DevSecOps & Secure Code Review",
  "Secure Software Engineering",
];

export function ConsultationModal() {
  const { isOpen, defaultService, defaultUrgency, closeModal } =
    useConsultationModal();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceFocus, setServiceFocus] = useState(defaultService);
  const [urgency, setUrgency] = useState<"Standard" | "Urgent Incident">(
    defaultUrgency
  );
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    setServiceFocus(defaultService);
    setUrgency(defaultUrgency);
    setError(null);
    setSubmittedId(null);
  }, [defaultService, defaultUrgency, isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          company,
          phone,
          serviceFocus,
          urgency,
          message,
        }),
      });
      const data = (await res.json()) as {
        consultation?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.consultation) {
        throw new Error(data.error || "Unable to submit request.");
      }

      setSubmittedId(data.consultation.id);
      setName("");
      setEmail("");
      setCompany("");
      setPhone("");
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040914]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consultation-modal-title"
    >
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-[#0A1628] text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between border-b border-white/10 px-6 py-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#38BDF8]">
              ConnectLn Shield Security Advisory
            </p>
            <h2
              id="consultation-modal-title"
              className="mt-1 text-xl font-bold text-white"
            >
              Book a free security consultation
            </h2>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submittedId ? (
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <h3 className="font-semibold text-white">
                  Consultation request logged ({submittedId})
                </h3>
                <p className="mt-1 text-sm text-slate-300">
                  A ConnectLn Shield principal security engineer will reply
                  within 4 business hours (or under 30 minutes for urgent
                  incidents).
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link
                href="/contact"
                onClick={closeModal}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#38BDF8] hover:underline"
              >
                View request &amp; incident desk on Contact page
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full bg-[#38BDF8] px-5 py-2 text-sm font-semibold text-[#07101E] hover:bg-[#5cd0fb]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#38BDF8]/25 bg-[#0E223A] px-4 py-2.5 text-xs">
              <span className="flex items-center gap-2 text-slate-200">
                <ShieldAlert className="h-4 w-4 text-[#38BDF8]" />
                Active incident? ConnectLn 24/7 SOC{" "}
                <strong className="text-white">+1 (415) 555-0199</strong>
              </span>
              <a
                href="tel:+14155550199"
                className="inline-flex items-center gap-1 font-semibold text-[#38BDF8] hover:underline"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                Urgent line
              </a>
            </div>

            {error ? (
              <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-sm text-rose-200">
                {error}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Your name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Daniel Brooks"
                  className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Work email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="daniel@company.com"
                  className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Company / Organization
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Acme FinTech Corp"
                  className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (415) 555-..."
                  className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Primary focus
                </label>
                <select
                  value={serviceFocus}
                  onChange={(e) => setServiceFocus(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
                >
                  {SERVICE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Priority
                </label>
                <select
                  value={urgency}
                  onChange={(e) =>
                    setUrgency(
                      e.target.value === "Urgent Incident"
                        ? "Urgent Incident"
                        : "Standard"
                    )
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
                >
                  <option value="Standard">Standard Consultation</option>
                  <option value="Urgent Incident">Urgent Security Incident</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Scope or security concern *
              </label>
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your web app, cloud environment, SOC 2 / GDPR audit deadline, or incident details..."
                className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link
                href="/contact"
                onClick={closeModal}
                className="text-xs text-slate-400 hover:text-[#38BDF8] transition-colors"
              >
                Or open full Contact &amp; Assessment page →
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] px-5 py-2.5 text-sm font-semibold text-[#07101E] transition-colors hover:bg-[#5cd0fb] disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Request consultation"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
