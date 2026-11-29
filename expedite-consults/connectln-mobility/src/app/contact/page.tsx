import React, { Suspense } from "react";
import { PhoneCall, ShieldCheck } from "lucide-react";
import { ContactClient } from "@/components/ContactClient";

export const dynamic = "force-dynamic";

export default function ContactPage() {
  return (
    <div className="bg-[#F8FAFC] min-h-screen">
      <section className="bg-gradient-to-r from-[#20409A] to-[#17307A] text-white py-12 border-b border-blue-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-semibold text-amber-300 mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            License No: US-DOL-2026-88412 • New York, NY (Global HQ)
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight flex items-center gap-3">
            <PhoneCall className="w-8 h-8 text-amber-400 shrink-0" />
            Contact Us &amp; Live Status Tracker
          </h1>
          <p className="text-sm sm:text-base text-blue-100 mt-2 max-w-2xl">
            Reach our New York Global HQ or regional hubs in London, Toronto, and Singapore for talent placement, study admissions, or visa filing—and track your application live.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Suspense
          fallback={
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-sm text-slate-500">
              Loading contact center &amp; status tracker...
            </div>
          }
        >
          <ContactClient />
        </Suspense>
      </section>
    </div>
  );
}
