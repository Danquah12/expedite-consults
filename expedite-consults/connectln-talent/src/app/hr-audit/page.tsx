"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Scale,
  ArrowRight,
  FileCheck2,
  Building2,
} from "lucide-react";
import type { AuditAnswers, AuditRequest } from "@/lib/types";

interface AuditQuestion {
  key: keyof AuditAnswers;
  title: string;
  statute: string;
  description: string;
  options: { value: string; label: string; points: number; riskFlag?: string }[];
}

const AUDIT_QUESTIONS: AuditQuestion[] = [
  {
    key: "flsaStatus",
    title: "1. FLSA Exempt/Non-Exempt Classification",
    statute: "Fair Labor Standards Act (FLSA) & State Wage-Hour Laws",
    description:
      "Accurate duties-test and salary-basis threshold classification across engineering, product, operations, and hourly staff to eliminate overtime misclassification liability.",
    options: [
      {
        value: "compliant",
        label: "Fully Audited (Duties Test, Salary Basis & Overtime Controls Verified)",
        points: 20,
      },
      {
        value: "partial",
        label: "Salaried staff classified, contractor or state threshold updates pending",
        points: 10,
        riskFlag: "FLSA / State salary-basis gap and 1099 independent contractor misclassification risk",
      },
      {
        value: "non-compliant",
        label: "No formal FLSA classification audit conducted in past 12 months",
        points: 0,
        riskFlag: "Critical: Unaudited FLSA exempt/non-exempt classification and back-pay exposure",
      },
      {
        value: "not-applicable",
        label: "Non-US entity only (Local statutory classification verified)",
        points: 20,
      },
    ],
  },
  {
    key: "eeocStatus",
    title: "2. EEOC & Anti-Harassment Training",
    statute: "Title VII, EEOC EEO-1 Reporting & State Mandates (CA/NY/IL)",
    description:
      "Mandatory state-specific supervisor/employee anti-harassment training, EEO-1 filings (100+ US staff), and documented investigation protocols.",
    options: [
      {
        value: "compliant",
        label: "Fully Compliant (Annual Multi-State Training & EEO-1 Filings Active)",
        points: 20,
      },
      {
        value: "partial",
        label: "Policy handbook active, state-mandated training tracking incomplete",
        points: 10,
        riskFlag: "State-mandated anti-harassment training overdue in CA, NY, or remote hubs",
      },
      {
        value: "non-compliant",
        label: "No structured anti-harassment training or EEOC reporting cadence",
        points: 0,
        riskFlag: "High Risk: Missing mandatory EEOC & state anti-harassment compliance program",
      },
      {
        value: "not-applicable",
        label: "Under state/federal threshold with written policy in place",
        points: 20,
      },
    ],
  },
  {
    key: "erisaStatus",
    title: "3. 401(k) / ERISA & Benefits Administration",
    statute: "ERISA Fiduciary Standards, Form 5500 & ACA Compliance",
    description:
      "Fiduciary governance over 401(k) plans, timely Form 5500 filings, non-discrimination testing, and ACA 1094-C/1095-C reporting.",
    options: [
      {
        value: "compliant",
        label: "Fiduciary Committee Active + Form 5500 & ACA Filings Current",
        points: 20,
      },
      {
        value: "partial",
        label: "Plan active, annual non-discrimination test or fee benchmarking overdue",
        points: 10,
        riskFlag: "401(k) ERISA fiduciary documentation & annual compliance testing gap",
      },
      {
        value: "non-compliant",
        label: "Missing ERISA Summary Plan Descriptions (SPD) or ACA filings",
        points: 0,
        riskFlag: "Critical: ERISA SPD / Form 5500 or ACA employer mandate penalty exposure",
      },
      {
        value: "not-applicable",
        label: "Under 50 FTEs without ERISA group retirement plan",
        points: 20,
      },
    ],
  },
  {
    key: "multiStateEorStatus",
    title: "4. Multi-State Tax & EOR Registration",
    statute: "State Withholding, SUTA Nexus & Global Employer of Record (EOR)",
    description:
      "State income tax withholding, unemployment insurance (SUTA) accounts for remote US employees, and compliant EOR entities for international hires.",
    options: [
      {
        value: "compliant",
        label: "100% Registered Across All Employee States & Global EOR Hubs",
        points: 20,
      },
      {
        value: "partial",
        label: "Primary HQ registered, recent remote state/country hires pending",
        points: 12,
        riskFlag: "Unregistered state payroll tax nexus or cross-border EOR permanent-establishment risk",
      },
      {
        value: "non-compliant",
        label: "Remote staff paid without state withholding or foreign EOR entity",
        points: 0,
        riskFlag: "High Risk: Multi-state tax nexus penalties & foreign contractor misclassification",
      },
    ],
  },
  {
    key: "dataPrivacyStatus",
    title: "5. GDPR & CCPA Employee Data Privacy",
    statute: "EU/UK GDPR Article 13 & California CCPA/CPRA Workforce Rights",
    description:
      "Workforce privacy notices for applicants and employees, vendor DPAs for HRIS/ATS systems, and Data Subject Access Request (DSAR) workflows.",
    options: [
      {
        value: "compliant",
        label: "Workforce Privacy Notices, HRIS DPAs & DSAR SLA Active",
        points: 20,
      },
      {
        value: "partial",
        label: "Customer privacy policy exists, employee/candidate notice not separated",
        points: 10,
        riskFlag: "CCPA/CPRA & GDPR employee privacy notice and HR vendor DPA gap",
      },
      {
        value: "non-compliant",
        label: "No employee/applicant data privacy notice or retention schedule",
        points: 0,
        riskFlag: "Critical: Non-compliant with CCPA/CPRA workforce rights & GDPR transfer rules",
      },
    ],
  },
];

export default function HrAuditPage() {
  const [answers, setAnswers] = useState<AuditAnswers>({
    flsaStatus: "compliant",
    eeocStatus: "partial",
    erisaStatus: "compliant",
    multiStateEorStatus: "partial",
    dataPrivacyStatus: "non-compliant",
  });

  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [employeeCount, setEmployeeCount] = useState("50-200");
  const [city, setCity] = useState("San Francisco, CA");
  const [submitting, setSubmitting] = useState(false);
  const [submittedAudit, setSubmittedAudit] = useState<AuditRequest | null>(null);
  const [recentAudits, setRecentAudits] = useState<AuditRequest[]>([]);

  useEffect(() => {
    fetch("/api/audits", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { audits?: AuditRequest[] }) => {
        if (Array.isArray(data.audits)) {
          setRecentAudits(data.audits);
        }
      })
      .catch(() => {});
  }, []);

  const { score, riskFlags, riskTier } = useMemo(() => {
    let total = 0;
    const flags: string[] = [];

    for (const q of AUDIT_QUESTIONS) {
      const selectedVal = answers[q.key];
      const option = q.options.find((o) => o.value === selectedVal);
      if (option) {
        total += option.points;
        if (option.riskFlag) {
          flags.push(option.riskFlag);
        }
      }
    }

    const tier =
      total >= 85
        ? { label: "Audit Ready", color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200", stroke: "#10B981" }
        : total >= 60
          ? { label: "Moderate Exposure", color: "text-amber-600", bg: "bg-amber-50 border-amber-200", stroke: "#F59E0B" }
          : { label: "High Compliance Risk", color: "text-red-600", bg: "bg-red-50 border-red-200", stroke: "#EF4444" };

    return { score: total, riskFlags: flags, riskTier: tier };
  }, [answers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          contactName,
          contactEmail,
          phone,
          employeeCount,
          city,
          complianceScore: score,
          answers,
          riskFlags,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { audit: AuditRequest };
        setSubmittedAudit(data.audit);
        setRecentAudits((prev) => [data.audit, ...prev]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-20">
      {/* Header */}
      <section className="bg-[#0A1324] text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
              <Scale className="h-4 w-4" />
              US &amp; GLOBAL HR COMPLIANCE DIAGNOSTIC
            </span>
            <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight">
              US &amp; Global HR Compliance Self-Audit
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed">
              Benchmark your organization across FLSA Exempt/Non-Exempt Classification, EEOC &amp;
              Anti-Harassment Training, 401(k)/ERISA Benefits Administration, Multi-State Tax &amp;
              EOR Registration, and GDPR/CCPA Employee Data Privacy to generate an instant readiness
              score.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left 5-Point Questionnaire */}
          <div className="lg:col-span-7 space-y-5">
            {AUDIT_QUESTIONS.map((q) => (
              <div
                key={q.key}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7]">
                    {q.statute}
                  </span>
                  <h2 className="mt-1 text-lg font-bold text-[#0F172A]">{q.title}</h2>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{q.description}</p>
                </div>

                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const selected = answers[q.key] === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-sm cursor-pointer transition-all ${
                          selected
                            ? "border-[#2B95D6] bg-sky-50/70 text-[#0A1324] font-semibold"
                            : "border-slate-200 hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name={q.key}
                            value={opt.value}
                            checked={selected}
                            onChange={() =>
                              setAnswers((prev) => ({
                                ...prev,
                                [q.key]: opt.value,
                              }))
                            }
                            className="h-4 w-4 text-[#2B95D6] focus:ring-[#2B95D6]"
                          />
                          <span className="text-xs sm:text-sm">{opt.label}</span>
                        </div>
                        <span className="text-xs font-bold text-slate-500 shrink-0">
                          {opt.points}/20 pts
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Right Live Score Gauge + Formal Request Form */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sticky top-24 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    LIVE COMPLIANCE SCORE
                  </p>
                  <span
                    className={`mt-1.5 inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-bold ${riskTier.bg} ${riskTier.color}`}
                  >
                    {riskTier.label}
                  </span>
                </div>

                {/* Circular SVG Gauge */}
                <div className="relative h-32 w-32 flex items-center justify-center">
                  <svg className="h-32 w-32 -rotate-90" viewBox="0 0 128 128">
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="10"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke={riskTier.stroke}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute text-center">
                    <span className="text-2xl font-extrabold text-[#0A1324]">{score}%</span>
                  </div>
                </div>
              </div>

              {/* Risk Flags */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Identified Compliance Risk Flags ({riskFlags.length})
                </h3>
                {riskFlags.length === 0 ? (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center gap-2.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Zero critical compliance flags detected across the 5 benchmarks.</span>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {riskFlags.map((flag) => (
                      <li
                        key={flag}
                        className="rounded-xl bg-amber-50/80 border border-amber-200 p-3 flex items-start gap-2 text-xs font-medium text-amber-900"
                      >
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{flag}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Formal Audit Request Form */}
              {submittedAudit ? (
                <div className="rounded-2xl bg-[#0A1324] text-white p-6 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    <ShieldCheck className="h-5 w-5" />
                    <span>Formal Audit Request Logged</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Thank you, <span className="font-semibold text-white">{submittedAudit.contactName}</span>.
                    Our US &amp; Global Employment Compliance partner will reach out to{" "}
                    <span className="font-semibold text-white">{submittedAudit.contactEmail}</span>{" "}
                    within 1 business day with a remediation checklist for{" "}
                    <span className="font-semibold text-white">{submittedAudit.companyName}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedAudit(null)}
                    className="text-xs font-bold text-[#38BDF8] hover:underline cursor-pointer"
                  >
                    Submit another entity audit →
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5 pt-2 border-t border-slate-100">
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    Request Formal Partner-Led HR Audit
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Company Legal Name *"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium focus:border-[#2B95D6] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Your Name & Title *"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium focus:border-[#2B95D6] focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="Work Email *"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium focus:border-[#2B95D6] focus:outline-none"
                    />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone (+1)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium focus:border-[#2B95D6] focus:outline-none"
                    />
                    <select
                      value={employeeCount}
                      onChange={(e) => setEmployeeCount(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option value="1-19">1–19 Employees</option>
                      <option value="20-49">20–49 Employees</option>
                      <option value="50-200">50–200 Employees</option>
                      <option value="201-500">201–500 Employees</option>
                      <option value="500+">500+ Employees</option>
                    </select>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="HQ City (e.g. San Francisco, CA)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2B95D6] px-5 py-3 text-xs font-bold text-white hover:bg-[#0284C7] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? "Submitting Diagnostic..." : "Submit Self-Audit & Request Review"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Recent Audits Persisted Log */}
        {recentAudits.length > 0 && (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-4">
              <FileCheck2 className="h-5 w-5 text-[#0284C7]" />
              <h2 className="text-base font-bold text-[#0F172A]">
                Recent Compliance Diagnostics Logged ({recentAudits.length})
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recentAudits.slice(0, 6).map((aud) => (
                <div
                  key={aud.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                      <Building2 className="h-3.5 w-3.5 text-slate-500" />
                      {aud.companyName}
                    </span>
                    <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-[#0284C7]">
                      {aud.complianceScore}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {aud.city} · {aud.employeeCount} staff ·{" "}
                    <span className="font-semibold text-slate-700">{aud.status}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
