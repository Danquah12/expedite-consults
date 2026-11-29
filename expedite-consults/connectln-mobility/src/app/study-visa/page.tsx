import React from "react";
import { GraduationCap, ShieldCheck } from "lucide-react";
import { readStore } from "@/lib/storage";
import { StudyVisaClient } from "@/components/StudyVisaClient";

export const dynamic = "force-dynamic";

export default async function StudyVisaPage() {
  const store = await readStore();

  return (
    <div className="bg-[#F8FAFC] min-h-screen">
      <section className="bg-gradient-to-r from-[#20409A] to-[#17307A] text-white py-12 border-b border-blue-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-semibold text-amber-300 mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            98% Student Visa Approval • Official University Admissions Desk
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight flex items-center gap-3">
            <GraduationCap className="w-8 h-8 text-amber-400 shrink-0" />
            Global Study Visa &amp; University Pathways
          </h1>
          <p className="text-sm sm:text-base text-blue-100 mt-2 max-w-2xl">
            Explore country-specific admission guides for USA (F-1 / OPT), UK, Canada, Germany, Australia, and Ireland, verify your eligibility score, and connect with our senior counselors.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <StudyVisaClient programs={store.studyPrograms} />
      </section>
    </div>
  );
}
