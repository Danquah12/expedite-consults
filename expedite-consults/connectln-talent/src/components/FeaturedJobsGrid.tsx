"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Briefcase,
  DollarSign,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { formatUsdRange, type Job } from "@/lib/types";
import ApplyModal from "./ApplyModal";

export default function FeaturedJobsGrid({ jobs }: { jobs: Job[] }) {
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {jobs.map((job) => (
          <div
            key={job.id}
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-md hover:border-sky-200 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    {job.department}
                  </span>
                  {job.isLive && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                      LIVE USA · {job.source}
                    </span>
                  )}
                  {job.urgent && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                      <Zap className="h-3 w-3" /> Priority Mandate
                    </span>
                  )}
                </div>
                <span className="text-xs font-semibold text-[#0284C7] bg-sky-50 border border-sky-100 px-2.5 py-1 rounded-full">
                  {job.workMode}
                </span>
              </div>

              <h3 className="mt-3 text-lg font-bold text-[#0F172A] group-hover:text-[#0284C7] transition-colors">
                {job.title}
              </h3>
              <p className="text-sm font-semibold text-slate-600 mt-0.5">{job.company}</p>

              <p className="mt-3 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                {job.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {job.skills.slice(0, 4).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md bg-slate-50 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {job.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                  {job.experienceMin}–{job.experienceMax} yrs
                </span>
                <span className="inline-flex items-center gap-1 text-[#0F172A]">
                  <DollarSign className="h-3.5 w-3.5 text-[#0284C7]" />
                  {formatUsdRange(job.salaryMinUsd, job.salaryMaxUsd)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {job.applyUrl && (
                  <a
                    href={job.applyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2B95D6] transition-colors"
                  >
                    Apply on Employer Site
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedJob(job)}
                  className={
                    job.applyUrl
                      ? "inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#2B95D6] hover:text-[#0284C7] transition-colors cursor-pointer"
                      : "inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2B95D6] transition-colors cursor-pointer"
                  }
                >
                  {job.applyUrl ? "Track in ATS" : "Apply Now"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 text-center">
        <Link
          href="/jobs"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#0F172A] hover:border-[#2B95D6] hover:text-[#0284C7] transition-colors shadow-xs"
        >
          Explore All Open Positions
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <ApplyModal job={selectedJob} onClose={() => setSelectedJob(null)} />
    </>
  );
}
