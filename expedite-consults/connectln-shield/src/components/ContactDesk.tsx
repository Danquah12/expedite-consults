"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  PhoneCall,
  Send,
  ShieldAlert,
} from "lucide-react";
import { AssessmentRecord, ConsultationRequest } from "@/lib/types";

const SERVICE_OPTIONS = [
  "Managed Cyber Security",
  "Penetration Testing & VAPT",
  "Security Compliance & Audit",
  "GDPR & CCPA Privacy Compliance",
  "Incident Response",
  "DevSecOps & Secure Code Review",
  "Secure Software Engineering",
];

function getStatusClass(status: AssessmentRecord["statusBadge"]) {
  if (status === "Critical Exposure") {
    return "bg-rose-50 text-rose-700 border border-rose-200";
  }
  if (status === "Strong Posture") {
    return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  }
  if (status === "Moderate Risk") {
    return "bg-yellow-50 text-yellow-700 border border-yellow-200";
  }
  return "bg-amber-50 text-amber-700 border border-amber-200";
}

export function ContactDesk({
  initialConsultations,
  initialAssessments,
}: {
  initialConsultations: ConsultationRequest[];
  initialAssessments: AssessmentRecord[];
}) {
  const searchParams = useSearchParams();
  const isUrgentParam = searchParams.get("urgent") === "true";
  const initialServiceParam = searchParams.get("service");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceFocus, setServiceFocus] = useState(
    initialServiceParam && SERVICE_OPTIONS.includes(initialServiceParam)
      ? initialServiceParam
      : isUrgentParam
      ? "Incident Response"
      : "Managed Cyber Security"
  );
  const [urgency, setUrgency] = useState<"Standard" | "Urgent Incident">(
    isUrgentParam ? "Urgent Incident" : "Standard"
  );
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successRecord, setSuccessRecord] = useState<ConsultationRequest | null>(
    null
  );

  const [consultations, setConsultations] =
    useState<ConsultationRequest[]>(initialConsultations);
  const [assessments] = useState<AssessmentRecord[]>(initialAssessments);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessRecord(null);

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
        consultation?: ConsultationRequest;
        error?: string;
      };
      if (!res.ok || !data.consultation) {
        throw new Error(data.error || "Unable to submit consultation request.");
      }

      setSuccessRecord(data.consultation);
      setConsultations((prev) => [data.consultation!, ...prev]);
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
    <div className="space-y-16">
      {/* Main Form + Incident Escalation Card */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left 7 cols: Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5"
          >
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#0284C7]">
                BOOK A CONSULTATION
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#07101E]">
                Tell us what you need protected or built
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Every inquiry goes directly to a ConnectLn Shield security
                architect—never an outsourced call center.
              </p>
            </div>

            {error ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {error}
              </div>
            ) : null}

            {successRecord ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-emerald-950">
                    Request confirmed ({successRecord.id})
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-800">
                    Logged for {successRecord.company} ({successRecord.serviceFocus}) ·
                    Status: {successRecord.status}. It is now visible in the live
                    advisory queue below.
                  </p>
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rachel Kim"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Work email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rachel@company.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Organization / Company
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Northstar Logistics Tech"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (415) 555-..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Practice area
                </label>
                <select
                  value={serviceFocus}
                  onChange={(e) => setServiceFocus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0284C7] focus:bg-white focus:outline-none"
                >
                  {SERVICE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Urgency level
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
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0284C7] focus:bg-white focus:outline-none"
                >
                  <option value="Standard">Standard Consultation</option>
                  <option value="Urgent Incident">Urgent Incident Triage</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Scope, target timeline, or incident details *
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your applications, cloud footprint (AWS/GCP/Azure), compliance timeline (SOC 2, HIPAA, GDPR/CCPA), or active security concern..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs text-slate-500">
                Mutual NDA executed prior to technical architecture sharing.
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-[#0A192F] px-6 py-3 text-sm font-semibold text-white hover:bg-[#13294B] disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-4 w-4 text-[#38BDF8]" />
                {submitting ? "Sending request..." : "Submit consultation request"}
              </button>
            </div>
          </form>
        </div>

        {/* Right 5 cols: 24/7 Incident Hotline & Direct Channels */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-[#38BDF8]/30 bg-[#07101E] p-6 sm:p-7 text-white shadow-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/35 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              CONNECTLN 24/7 SOC HOTLINE
            </div>
            <h3 className="mt-4 text-xl font-bold">
              Dealing with an active breach or ransomware?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Skip the form for immediate containment. Call our Incident
              Response team directly on the ConnectLn 24/7 SOC line for
              sub-30-minute engineer triage.
            </p>
            <div className="mt-5 rounded-xl border border-white/10 bg-[#0B172A] p-4">
              <p className="font-mono text-xs text-slate-400">
                ConnectLn 24/7 SOC Emergency Desk
              </p>
              <a
                href="tel:+14155550199"
                className="mt-1 inline-flex items-center gap-2 text-xl font-extrabold text-[#38BDF8] hover:underline"
              >
                <PhoneCall className="h-5 w-5 text-emerald-400" />
                +1 (415) 555-0199
              </a>
            </div>
            <div className="mt-4 space-y-2 text-xs text-slate-400">
              <p>Direct Advisory Email: security@connectln.app</p>
              <p>Coverage: San Francisco, CA · New York, NY · London, UK · Global</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 space-y-3">
            <h3 className="text-base font-bold text-[#07101E]">
              Want to benchmark your readiness first?
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Run our 8-control Security, SOC 2 &amp; GDPR/CCPA Self-Assessment
              on the Services page to generate an executive summary score before
              our call.
            </p>
            <Link
              href="/services#assessment"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:underline"
            >
              Open Self-Assessment Tool
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Persisted Saved Assessments & Consultation Queue */}
      <div
        id="assessments"
        className="scroll-mt-24 grid grid-cols-1 gap-8 lg:grid-cols-2 border-t border-slate-200 pt-12"
      >
        {/* Saved Self-Assessments */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#0284C7]">
                PERSISTED POSTURE HISTORY
              </p>
              <h3 className="text-xl font-bold text-[#07101E]">
                Saved Self-Assessment Reports ({assessments.length})
              </h3>
            </div>
            <Link
              href="/services#assessment"
              className="text-xs font-semibold text-[#0284C7] hover:underline"
            >
              + New assessment
            </Link>
          </div>

          <div className="space-y-3">
            {assessments.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-[#07101E]">
                      {item.organizationName}
                    </h4>
                    <p className="font-mono text-[11px] text-slate-400">
                      {item.id} · {new Date(item.createdAt).toLocaleDateString("en-US")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#0A192F] px-2.5 py-1 font-mono text-xs font-semibold text-[#38BDF8]">
                      {item.score}/100
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClass(
                        item.statusBadge
                      )}`}
                    >
                      {item.statusBadge}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-600 border-l-2 border-[#38BDF8] pl-3">
                  {item.nextStep}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Consultation Requests */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#0284C7]">
                ADVISORY QUEUE
              </p>
              <h3 className="text-xl font-bold text-[#07101E]">
                Recent Consultation Requests ({consultations.length})
              </h3>
            </div>
            <ClipboardCheck className="h-5 w-5 text-slate-400" />
          </div>

          <div className="space-y-3">
            {consultations.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-[#07101E]">
                      {req.company} — {req.name}
                    </h4>
                    <p className="font-mono text-[11px] text-slate-500">
                      {req.serviceFocus} · {req.id}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {req.urgency === "Urgent Incident" ? (
                      <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                        Urgent Incident
                      </span>
                    ) : null}
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {req.status}
                    </span>
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                  {req.message}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
