"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import type { JobPosting } from "@/lib/types";
import { useConsultationModal } from "./ConsultationProvider";
import { CountryFlagBadge } from "./BrandVisuals";
import { ApplyModal } from "./ApplyModal";

export function HeroCtas() {
  const { openModal } = useConsultationModal();

  return (
    <div className="flex flex-wrap items-center gap-3.5 pt-2">
      <Link
        href="/jobs-abroad"
        className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-6 py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#17307A] transition-all"
      >
        <Briefcase className="w-4 h-4" />
        Explore Jobs Abroad
        <ArrowRight className="w-4 h-4" />
      </Link>
      <button
        type="button"
        onClick={() =>
          openModal({
            title: "Free Visa & Career Assessment",
            defaultService: "Free Visa Assessment",
          })
        }
        className="inline-flex items-center gap-2 rounded-xl border border-[#D92D20] bg-white px-6 py-3.5 text-sm font-bold text-[#D92D20] hover:bg-red-50 transition-all cursor-pointer"
      >
        Free Visa Assessment
      </button>
    </div>
  );
}

export function FeaturedJobsGrid({ jobs }: { jobs: JobPosting[] }) {
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {jobs.map((job) => (
          <div
            key={job.id}
            className="group rounded-2xl bg-white border border-slate-200 p-6 shadow-2xs hover:shadow-lg hover:border-blue-200 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="inline-flex items-center gap-2">
                  <CountryFlagBadge country={job.country} />
                  <span className="text-xs font-bold text-slate-700">
                    {job.country}
                  </span>
                </div>
                <span className="rounded-full bg-blue-50 border border-blue-100 px-2.5 py-1 text-[11px] font-bold text-[#1E3A8A]">
                  {job.category}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#1E3A8A] transition-colors leading-snug">
                {job.title}
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-1">
                {job.employer}
              </p>

              <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{job.city}, {job.country}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="font-semibold text-slate-800">{job.salaryDisplay}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                  <span>{job.contractType}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold text-slate-500">
                {job.vacancies} Openings
              </span>
              <button
                type="button"
                onClick={() => setSelectedJob(job)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white hover:bg-[#17307A] transition-colors cursor-pointer"
              >
                Apply Now
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ApplyModal job={selectedJob} onClose={() => setSelectedJob(null)} />
    </>
  );
}
