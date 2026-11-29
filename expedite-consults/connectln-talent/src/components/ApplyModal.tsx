"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  X,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  DollarSign,
} from "lucide-react";
import { formatUsdRange, type Job } from "@/lib/types";

interface ApplyModalProps {
  job: Job | null;
  onClose: () => void;
  onSubmitted?: () => void;
}

export default function ApplyModal({ job, onClose, onSubmitted }: ApplyModalProps) {
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [candidatePhone, setCandidatePhone] = useState("");
  const [currentCity, setCurrentCity] = useState("San Francisco, CA");
  const [experienceYears, setExperienceYears] = useState("8");
  const [currentCompUsd, setCurrentCompUsd] = useState("185000");
  const [expectedCompUsd, setExpectedCompUsd] = useState("225000");
  const [noticePeriodDays, setNoticePeriodDays] = useState("14");
  const [equitySignOnRequested, setEquitySignOnRequested] = useState(true);
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [skills, setSkills] = useState("");
  const [resumeSummary, setResumeSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successEmail, setSuccessEmail] = useState<string | null>(null);

  if (!job) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          jobTitle: job.title,
          company: job.company,
          jobLocation: job.location,
          candidateName,
          candidateEmail,
          candidatePhone,
          currentCity,
          experienceYears: Number(experienceYears),
          currentCompUsd: Number(currentCompUsd),
          expectedCompUsd: Number(expectedCompUsd),
          noticePeriodDays: Number(noticePeriodDays),
          equitySignOnRequested,
          linkedinUrl,
          skills: skills || job.skills.join(", "),
          resumeSummary,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to submit application. Please review your details.");
      } else {
        setSuccessEmail(candidateEmail.trim().toLowerCase());
        onSubmitted?.();
      }
    } catch {
      setError("Network error while submitting application.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1324]/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="bg-[#0A1324] px-6 py-5 text-white flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2B95D6]">
              ConnectLn Talent Advisory Desk · {job.department}
            </span>
            <h3 className="text-xl font-bold mt-1">{job.title}</h3>
            <p className="text-sm text-slate-300 mt-0.5">
              {job.company} · {job.location} ({job.workMode}) ·{" "}
              {formatUsdRange(job.salaryMinUsd, job.salaryMaxUsd)}
            </p>
            {job.applyUrl && (
              <a
                href={job.applyUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#2B95D6]/20 border border-[#2B95D6]/40 px-3 py-1 text-xs font-semibold text-sky-200 hover:bg-[#2B95D6]/35"
              >
                Open Official Employer Listing
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close application modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {successEmail ? (
          <div className="p-8 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <h4 className="text-xl font-bold text-[#0F172A]">Application Submitted Successfully</h4>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Your profile for <span className="font-semibold text-[#0F172A]">{job.title}</span> at{" "}
                <span className="font-semibold text-[#0F172A]">{job.company}</span> has entered our
                ATS pipeline under <span className="font-semibold">{successEmail}</span>.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              {job.applyUrl && (
                <a
                  href={job.applyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
                >
                  Open Official Employer Listing
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              <Link
                href={`/candidate?email=${encodeURIComponent(successEmail)}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2B95D6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0284C7] transition-colors"
              >
                Track Application Live
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to Open Roles
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  placeholder="e.g. Morgan Ellis"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none focus:ring-2 focus:ring-[#2B95D6]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={candidateEmail}
                  onChange={(e) => setCandidateEmail(e.target.value)}
                  placeholder="morgan.ellis@enterprise.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none focus:ring-2 focus:ring-[#2B95D6]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={candidatePhone}
                  onChange={(e) => setCandidatePhone(e.target.value)}
                  placeholder="+1 (415) 555-0194"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none focus:ring-2 focus:ring-[#2B95D6]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current City / Hub
                </label>
                <input
                  type="text"
                  value={currentCity}
                  onChange={(e) => setCurrentCity(e.target.value)}
                  placeholder="San Francisco, CA"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none focus:ring-2 focus:ring-[#2B95D6]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Experience (Yrs)
                </label>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current Base (USD)
                </label>
                <div className="relative">
                  <DollarSign className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="number"
                    min={10000}
                    step={5000}
                    value={currentCompUsd}
                    onChange={(e) => setCurrentCompUsd(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 pl-7 pr-2.5 py-2 text-sm focus:border-[#2B95D6] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Base (USD)
                </label>
                <div className="relative">
                  <DollarSign className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="number"
                    min={10000}
                    step={5000}
                    value={expectedCompUsd}
                    onChange={(e) => setExpectedCompUsd(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 pl-7 pr-2.5 py-2 text-sm focus:border-[#2B95D6] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notice / Availability
                </label>
                <select
                  value={noticePeriodDays}
                  onChange={(e) => setNoticePeriodDays(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-[#2B95D6] focus:outline-none bg-white"
                >
                  <option value="0">Immediate</option>
                  <option value="14">2 Weeks</option>
                  <option value="30">30 Days</option>
                  <option value="60">60 Days (EU/UK)</option>
                </select>
              </div>
            </div>

            {/* Equity & Sign-On Package Toggle */}
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#0284C7] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    Include Sign-On Bonus &amp; Equity / RSU Advisory
                  </p>
                  <p className="text-xs text-slate-600">
                    {job.equitySignOnAvailable
                      ? "Client offers RSU/option refreshers, sign-on bonus, or relocation assistance."
                      : "Flagging compensation preferences helps our partners structure total rewards offers."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={equitySignOnRequested}
                onClick={() => setEquitySignOnRequested((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  equitySignOnRequested ? "bg-[#2B95D6]" : "bg-slate-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    equitySignOnRequested ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Core Skills (comma separated)
                </label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder={job.skills.slice(0, 4).join(", ")}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  LinkedIn / Portfolio URL
                </label>
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/your-profile"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Resume Summary &amp; Key Achievements *
              </label>
              <textarea
                required
                rows={3}
                value={resumeSummary}
                onChange={(e) => setResumeSummary(e.target.value)}
                placeholder="Summarize your architectural scope, team scale, business impact, and relevant global enterprise experience..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none focus:ring-2 focus:ring-[#2B95D6]/20"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2B95D6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0284C7] disabled:opacity-60 transition-colors"
              >
                {submitting ? "Submitting Profile..." : "Submit Application"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
