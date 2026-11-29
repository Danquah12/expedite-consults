"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  UserCheck,
  Mail,
  LogOut,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Briefcase,
  MapPin,
  DollarSign,
  RefreshCw,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { ACTIVE_PIPELINE_STAGES, formatUsd, type CandidateApplication } from "@/lib/types";

function CandidatePortalContent() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";

  const [signedInEmail, setSignedInEmail] = useState<string>(initialEmail);
  const [emailInput, setEmailInput] = useState<string>(initialEmail || "candidate@connectln.app");
  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [loading, setLoading] = useState(false);

  const loadApplications = useCallback(async (email: string) => {
    if (!email) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/applications?email=${encodeURIComponent(email)}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as { applications?: CandidateApplication[] };
      setApplications(Array.isArray(data.applications) ? data.applications : []);
    } catch {
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (signedInEmail) {
      void loadApplications(signedInEmail);
    }
  }, [signedInEmail, loadApplications]);

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim().toLowerCase();
    if (cleaned) {
      setSignedInEmail(cleaned);
    }
  };

  const handleDemoLogin = () => {
    setEmailInput("candidate@connectln.app");
    setSignedInEmail("candidate@connectln.app");
  };

  const primaryProfile = applications[0];

  const getStageBadgeColor = (stage: CandidateApplication["stage"]) => {
    switch (stage) {
      case "Offer":
      case "Hired":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Technical Interview":
        return "bg-sky-50 text-[#0284C7] border-sky-200";
      case "Screening":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Rejected":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-20">
      {/* Header Banner */}
      <section className="bg-[#0A1324] text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
              CANDIDATE PORTAL
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
              Application Status &amp; Equity Offer Tracker
            </h1>
            <p className="mt-2 text-sm text-slate-300 max-w-xl">
              Track your live ATS interview stage, partner panel notes, and RSU / sign-on package
              progress in real time.
            </p>
          </div>
          {signedInEmail && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void loadApplications(signedInEmail)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                Refresh Status
              </button>
              <button
                type="button"
                onClick={() => {
                  setSignedInEmail("");
                  setApplications([]);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Switch Candidate
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8">
        {!signedInEmail ? (
          <div className="max-w-lg mx-auto rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-[#0284C7] mb-4">
              <UserCheck className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-[#0F172A]">Sign In to Candidate Portal</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Enter the email address used on your job application, or launch the seeded demo profile
              to inspect live ATS stages.
            </p>

            <form onSubmit={handleSignIn} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Candidate Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="candidate@connectln.app"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-[#2B95D6] focus:outline-none focus:ring-2 focus:ring-[#2B95D6]/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0F172A] px-5 py-3 text-sm font-bold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
              >
                Access My Applications
              </button>
            </form>

            <div className="mt-5 pt-5 border-t border-slate-100">
              <button
                type="button"
                onClick={handleDemoLogin}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-50 border border-sky-200 px-4 py-2.5 text-xs font-bold text-[#0284C7] hover:bg-sky-100 transition-colors cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                One-Click Demo Sign-In (candidate@connectln.app)
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Profile & Skills Summary */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0A1324] text-white font-bold text-lg">
                    {(primaryProfile?.candidateName || signedInEmail).charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#0F172A]">
                      {primaryProfile?.candidateName || "Registered Candidate"}
                    </h2>
                    <p className="text-xs font-medium text-slate-500">{signedInEmail}</p>
                  </div>
                </div>

                {primaryProfile ? (
                  <div className="mt-5 pt-5 border-t border-slate-100 space-y-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <MapPin className="h-4 w-4" /> Current Hub
                      </span>
                      <span className="font-semibold text-[#0F172A]">
                        {primaryProfile.currentCity}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <Briefcase className="h-4 w-4" /> Experience
                      </span>
                      <span className="font-semibold text-[#0F172A]">
                        {primaryProfile.experienceYears} Years
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <DollarSign className="h-4 w-4" /> Target Base
                      </span>
                      <span className="font-semibold text-[#0F172A]">
                        {formatUsd(primaryProfile.expectedCompUsd)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <Clock className="h-4 w-4" /> Availability
                      </span>
                      <span className="font-semibold text-[#0F172A]">
                        {primaryProfile.noticePeriodDays === 0
                          ? "Immediate"
                          : `${primaryProfile.noticePeriodDays} Days`}
                      </span>
                    </div>

                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Verified Skills
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from(new Set(applications.flatMap((a) => a.skills))).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md bg-slate-50 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-slate-500">
                    Submit your first application on the job board to populate your executive profile.
                  </p>
                )}

                <div className="mt-6">
                  <Link
                    href="/jobs"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2B95D6] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0284C7] transition-colors"
                  >
                    Browse More Mandates
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </aside>

            {/* Live Application Tracker */}
            <div className="lg:col-span-8 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#0F172A]">
                  Active Applications ({applications.length})
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  Stages sync live with Employer ATS Console
                </span>
              </div>

              {loading ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                  Fetching your live pipeline status...
                </div>
              ) : applications.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
                  <p className="text-base font-bold text-[#0F172A]">
                    No applications found for {signedInEmail}
                  </p>
                  <p className="text-sm text-slate-600">
                    Apply to an open role on our job board or use the demo account{" "}
                    <span className="font-semibold">candidate@connectln.app</span>.
                  </p>
                  <div className="flex justify-center gap-3 pt-2">
                    <Link
                      href="/jobs"
                      className="rounded-lg bg-[#2B95D6] px-4 py-2 text-xs font-bold text-white"
                    >
                      Search Open Roles
                    </Link>
                    <button
                      type="button"
                      onClick={handleDemoLogin}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Load Demo Profile
                    </button>
                  </div>
                </div>
              ) : (
                applications.map((app) => {
                  const stageIdx = ACTIVE_PIPELINE_STAGES.indexOf(app.stage);
                  return (
                    <div
                      key={app.id}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStageBadgeColor(
                                app.stage
                              )}`}
                            >
                              {app.stage}
                            </span>
                            {app.equitySignOnRequested && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                <ShieldCheck className="h-3 w-3" /> RSU &amp; Sign-On Requested
                              </span>
                            )}
                          </div>
                          <h3 className="mt-2 text-lg font-bold text-[#0F172A]">{app.jobTitle}</h3>
                          <p className="text-sm font-semibold text-slate-600">{app.company}</p>
                        </div>
                        <div className="text-xs text-slate-500 sm:text-right">
                          <p>Applied: {new Date(app.appliedAt).toLocaleDateString("en-US")}</p>
                          <p className="mt-0.5">
                            Updated: {new Date(app.updatedAt).toLocaleDateString("en-US")}
                          </p>
                        </div>
                      </div>

                      {/* 5-Step Pipeline Stepper */}
                      {app.stage === "Rejected" ? (
                        <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-700 font-medium">
                          Mandate closed for this profile. ConnectLn Talent Advisory will notify you
                          for matching leadership roles.
                        </div>
                      ) : (
                        <div className="pt-1">
                          <div className="grid grid-cols-5 gap-2">
                            {ACTIVE_PIPELINE_STAGES.map((step, idx) => {
                              const completed = stageIdx >= idx;
                              const isCurrent = stageIdx === idx;
                              return (
                                <div key={step} className="space-y-2">
                                  <div
                                    className={`h-2 rounded-full transition-colors ${
                                      completed ? "bg-[#2B95D6]" : "bg-slate-200"
                                    }`}
                                  />
                                  <div className="flex items-center gap-1">
                                    {completed && (
                                      <CheckCircle2
                                        className={`h-3.5 w-3.5 shrink-0 ${
                                          isCurrent ? "text-[#0284C7]" : "text-emerald-500"
                                        }`}
                                      />
                                    )}
                                    <span
                                      className={`text-[11px] leading-tight font-semibold ${
                                        isCurrent
                                          ? "text-[#0284C7]"
                                          : completed
                                            ? "text-[#0F172A]"
                                            : "text-slate-400"
                                      }`}
                                    >
                                      {step}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Advisory Notes */}
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700">
                        <span className="font-bold text-[#0F172A]">Advisory Desk Update: </span>
                        {app.notes}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CandidatePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-slate-500">
          Loading Candidate Portal...
        </div>
      }
    >
      <CandidatePortalContent />
    </Suspense>
  );
}
