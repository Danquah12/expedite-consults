import React, { Suspense } from "react";
import { Briefcase, ShieldCheck } from "lucide-react";
import { readStore } from "@/lib/storage";
import { JobsBoardClient } from "@/components/JobsBoardClient";

export const dynamic = "force-dynamic";

export default async function JobsAbroadPage() {
  const store = await readStore();

  return (
    <div className="bg-[#F8FAFC] min-h-screen">
      {/* Page Header */}
      <section className="bg-gradient-to-r from-[#20409A] to-[#17307A] text-white py-12 border-b border-blue-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-semibold text-amber-300 mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            Certified Global Advisory • License No: US-DOL-2026-88412
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight flex items-center gap-3">
                <Briefcase className="w-8 h-8 text-amber-400 shrink-0" />
                USA &amp; Global Sponsored Careers
              </h1>
              <p className="text-sm sm:text-base text-blue-100 mt-2 max-w-2xl">
                Browse verified visa-sponsored opportunities across the United States, United Kingdom, Germany, Canada, Switzerland, Singapore, Australia, and Ireland. Submit your application for live tracking.
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 text-xs font-semibold text-blue-50 shrink-0">
              {store.jobs.length} Active Mandates • 100% Visa Sponsored
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Suspense
          fallback={
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-sm text-slate-500">
              Loading global career openings...
            </div>
          }
        >
          <JobsBoardClient initialJobs={store.jobs} />
        </Suspense>
      </section>
    </div>
  );
}
