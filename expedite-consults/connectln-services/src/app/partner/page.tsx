"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Briefcase,
  CheckCircle2,
  ShieldCheck,
  DollarSign,
  Play,
  Check,
  UserCheck,
  Clock,
  MapPin,
} from "lucide-react";
import {
  BookingRecord,
  CITIES,
  CityCode,
  formatUsd,
  PartnerApplication,
  SERVICE_CATEGORIES,
  ServiceCategory,
} from "@/lib/types";
import { useServices } from "@/components/ServicesProvider";

function PartnerPortalContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { city: globalCity, notify } = useServices();

  const initialTab = searchParams.get("tab") === "dashboard" ? "dashboard" : "apply";
  const [activeTab, setActiveTab] = useState<"apply" | "dashboard">(initialTab);

  // Onboarding form state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [appCity, setAppCity] = useState<CityCode>(globalCity);
  const [category, setCategory] = useState<ServiceCategory>("Appliance Services");
  const [experienceYears, setExperienceYears] = useState(4);
  const [bio, setBio] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedPartner, setSubmittedPartner] = useState<PartnerApplication | null>(null);

  // Dashboard state
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);
  const [dashCityFilter, setDashCityFilter] = useState<"ALL" | CityCode>("ALL");

  useEffect(() => {
    setActiveTab(searchParams.get("tab") === "dashboard" ? "dashboard" : "apply");
  }, [searchParams]);

  const loadJobs = useCallback(async () => {
    setLoadingJobs(true);
    try {
      const res = await fetch("/api/bookings");
      const data = (await res.json()) as { bookings?: BookingRecord[] };
      if (data.bookings) setBookings(data.bookings);
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  function switchTab(tab: "apply" | "dashboard") {
    setActiveTab(tab);
    router.replace(tab === "dashboard" ? "/partner?tab=dashboard" : "/partner");
  }

  async function handleApplicationSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          city: appCity,
          category,
          experienceYears,
          bio,
        }),
      });
      const data = (await res.json()) as { partner?: PartnerApplication; error?: string };
      if (!res.ok || !data.partner) {
        notify(data.error || "Unable to submit application");
        return;
      }
      setSubmittedPartner(data.partner);
      notify(`Application ${data.partner.partnerCode} submitted!`);
      setFullName("");
      setPhone("");
      setEmail("");
      setBio("");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleJobAction(id: string, action: "accept" | "start" | "complete") {
    setBusyJobId(id);
    try {
      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      if (res.ok) {
        const msgMap = {
          accept: "Job accepted! Customer notified.",
          start: "Job marked In Progress.",
          complete: "Job completed & payout queued!",
        };
        notify(msgMap[action]);
        await loadJobs();
      }
    } finally {
      setBusyJobId(null);
    }
  }

  const visibleJobs = bookings.filter((b) =>
    dashCityFilter === "ALL" ? true : b.city === dashCityFilter
  );
  const completedCount = visibleJobs.filter((b) => b.status === "Completed").length;
  const completedRevenue = visibleJobs
    .filter((b) => b.status === "Completed")
    .reduce((sum, b) => sum + Math.round(b.amount * 0.82), 0);

  return (
    <div className="bg-[#F8FAFC] flex-1">
      {/* Header */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#3B28CC]">
                ConnectLn Partner Network
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1838] mt-1">
                {activeTab === "apply"
                  ? "Become a Verified ConnectLn Pro"
                  : "Partner Operations & Job Dispatch"}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Earn up to $6,500/month with weekly payouts, zero lead-bidding fees, and guaranteed slots.
              </p>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 self-start">
              <button
                type="button"
                onClick={() => switchTab("apply")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeTab === "apply"
                    ? "bg-white text-[#0D1838] shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Become a Pro
              </button>
              <button
                type="button"
                onClick={() => switchTab("dashboard")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeTab === "dashboard"
                    ? "bg-[#2563EB] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Partner Dashboard
              </button>
            </div>
          </div>
        </div>
      </section>

      {activeTab === "apply" ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Benefits */}
            <div className="lg:col-span-5 space-y-5">
              <div className="connectln-promo-gradient rounded-3xl p-7 text-white space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-cyan-200">
                  <Briefcase className="w-3.5 h-3.5" />
                  ZERO COMMISSION ON FIRST 10 JOBS
                </div>
                <h2 className="text-2xl font-extrabold">Why Pros Choose ConnectLn</h2>
                <ul className="space-y-3 text-sm text-indigo-100">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                    <span>Instant neighborhood job matching across NYC, ATX, SFO, and LDN.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                    <span>Keep 82%–88% of every booking with automated Tuesday direct deposit payouts.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                    <span>Free ConnectLn Pro kit, safety insurance &amp; $10,000 liability shield.</span>
                  </li>
                </ul>
                <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
                  <p className="text-xs text-indigo-200">Average Full-Time Partner Earnings</p>
                  <p className="text-2xl font-extrabold mt-0.5">$5,800 – $8,200 / mo</p>
                </div>
              </div>
            </div>

            {/* Right Onboarding Form */}
            <div className="lg:col-span-7">
              {submittedPartner ? (
                <div className="rounded-3xl bg-white border border-emerald-200 p-8 space-y-5 shadow-sm">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center">
                    <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                  </div>
                  <div>
                    <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                      {submittedPartner.partnerCode}
                    </span>
                    <h2 className="text-2xl font-extrabold text-[#0D1838] mt-3">
                      Application Received, {submittedPartner.fullName}!
                    </h2>
                    <p className="text-sm text-slate-600 mt-1.5">
                      Your profile for <strong>{submittedPartner.category}</strong> in{" "}
                      <strong>{submittedPartner.city}</strong> is now in the Enterprise Admin verification
                      queue. Identity &amp; background screening completes within 24 hours.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setSubmittedPartner(null)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Submit Another Application
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab("dashboard")}
                      className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-[#1D4ED8]"
                    >
                      Open Partner Dashboard
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleApplicationSubmit}
                  className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4"
                >
                  <h2 className="text-xl font-extrabold text-[#0D1838]">
                    Partner Onboarding Application
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Jordan Taylor"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mobile Number
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (212) 555-0160"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="jordan@connectln.app"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Operating City
                      </label>
                      <select
                        value={appCity}
                        onChange={(e) => setAppCity(e.target.value as CityCode)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:border-[#2563EB] focus:outline-none"
                      >
                        {CITIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Primary Service Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:border-[#2563EB] focus:outline-none"
                      >
                        {SERVICE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Years of Experience
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={35}
                        required
                        value={experienceYears}
                        onChange={(e) => setExperienceYears(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Skills, Tools &amp; Certifications
                    </label>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Describe your trade licenses, toolkits, and neighborhoods covered..."
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>

                  <div className="rounded-xl bg-blue-50/70 border border-blue-100 px-4 py-3 flex items-center gap-2.5 text-xs text-slate-700">
                    <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
                    By submitting, you consent to government ID verification and ConnectLn background screening.
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-[#2563EB] hover:bg-[#3B28CC] disabled:opacity-60 text-white py-3 text-sm font-extrabold transition cursor-pointer"
                  >
                    {submitting ? "Submitting Application..." : "Submit Pro Application"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          {/* Partner KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Active Queue
              </p>
              <p className="text-2xl font-extrabold text-[#0D1838] mt-1">
                {
                  visibleJobs.filter(
                    (b) => b.status !== "Completed" && b.status !== "Cancelled"
                  ).length
                }{" "}
                Jobs
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Completed Payouts (82% Share)
              </p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1 inline-flex items-center gap-1">
                <DollarSign className="w-5 h-5" />
                {completedRevenue.toLocaleString("en-US")}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Completed Jobs
              </p>
              <p className="text-2xl font-extrabold text-[#2563EB] mt-1">{completedCount}</p>
            </div>
          </div>

          {/* City Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDashCityFilter("ALL")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                dashCityFilter === "ALL"
                  ? "bg-[#0D1838] text-white border-[#0D1838]"
                  : "bg-white text-slate-600 border-slate-200"
              }`}
            >
              All Cities
            </button>
            {CITIES.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setDashCityFilter(c.code)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                  dashCityFilter === c.code
                    ? "bg-[#2563EB] text-white border-[#2563EB]"
                    : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Incoming Customer Bookings */}
          <div className="space-y-3">
            {loadingJobs ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-sm text-slate-500">
                Loading dispatch queue...
              </div>
            ) : (
              visibleJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">
                        {job.bookingCode}
                      </span>
                      <span className="text-xs font-bold text-[#2563EB]">{job.city}</span>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {job.status}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-[#0D1838]">
                      {job.serviceTitle} — {job.customerName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                        {job.date} at {job.timeSlot}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {job.address}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right mr-2">
                      <p className="text-xs text-slate-400">Your Payout</p>
                      <p className="text-base font-extrabold text-[#0D1838]">
                        {formatUsd(Math.round(job.amount * 0.82))}
                      </p>
                    </div>

                    {job.status === "Confirmed" && (
                      <button
                        type="button"
                        disabled={busyJobId === job.id}
                        onClick={() => handleJobAction(job.id, "accept")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Accept Job
                      </button>
                    )}

                    {(job.status === "Partner Assigned" || job.status === "Delayed") && (
                      <button
                        type="button"
                        disabled={busyJobId === job.id}
                        onClick={() => handleJobAction(job.id, "start")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B28CC] hover:bg-indigo-800 text-white text-xs font-bold cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Start Job
                      </button>
                    )}

                    {job.status === "In Progress" && (
                      <button
                        type="button"
                        disabled={busyJobId === job.id}
                        onClick={() => handleJobAction(job.id, "complete")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Complete Job
                      </button>
                    )}

                    {job.status === "Completed" && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl">
                        <CheckCircle2 className="w-4 h-4" />
                        Settled
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export default function PartnerPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-sm font-semibold text-slate-500">
          Loading Partner Portal...
        </div>
      }
    >
      <PartnerPortalContent />
    </Suspense>
  );
}
