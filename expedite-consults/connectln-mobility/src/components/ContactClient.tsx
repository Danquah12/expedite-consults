"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Clock,
  FileSearch,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import type { InquiryServiceType, JobApplication, VisaInquiry } from "@/lib/types";

const SAMPLE_REFS = [
  "CLM-APP-2026-1041",
  "CLM-APP-2026-1042",
  "CLM-INQ-2026-3012",
  "CLM-INQ-2026-3013",
];

export function ContactClient() {
  const searchParams = useSearchParams();
  const initialTrack = searchParams.get("track") ?? "";

  // Inquiry Form State
  const [serviceType, setServiceType] = useState<InquiryServiceType>("General");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [targetCountry, setTargetCountry] = useState("USA");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [submittedRef, setSubmittedRef] = useState("");

  // Live Tracker State
  const [trackQuery, setTrackQuery] = useState(initialTrack);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [inquiries, setInquiries] = useState<VisaInquiry[]>([]);
  const [loadingTracker, setLoadingTracker] = useState(true);
  const [trackerTab, setTrackerTab] = useState<"all" | "applications" | "inquiries">("all");

  const fetchTracker = useCallback(async (queryText: string) => {
    setLoadingTracker(true);
    try {
      const qs = queryText.trim() ? `?q=${encodeURIComponent(queryText.trim())}` : "";
      const [appRes, inqRes] = await Promise.all([
        fetch(`/api/applications${qs}`),
        fetch(`/api/inquiries${qs}`),
      ]);
      const appData = (await appRes.json()) as { applications?: JobApplication[] };
      const inqData = (await inqRes.json()) as { inquiries?: VisaInquiry[] };
      setApplications(appData.applications ?? []);
      setInquiries(inqData.inquiries ?? []);
    } catch {
      // keep existing state on transient error
    } finally {
      setLoadingTracker(false);
    }
  }, []);

  useEffect(() => {
    fetchTracker(initialTrack);
  }, [fetchTracker, initialTrack]);

  async function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!fullName.trim() || !phone.trim()) {
      setFormError("Full name and phone number are required.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType,
          fullName,
          phone,
          email,
          targetCountry,
          message,
        }),
      });
      const data = (await res.json()) as { referenceId?: string; error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Unable to submit inquiry.");
      } else {
        const ref = data.referenceId ?? "";
        setSubmittedRef(ref);
        setTrackQuery(ref);
        await fetchTracker(ref);
      }
    } catch {
      setFormError("Network error while sending inquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleTrackerSearch(e: React.FormEvent) {
    e.preventDefault();
    fetchTracker(trackQuery);
  }

  const showApps = trackerTab === "all" || trackerTab === "applications";
  const showInqs = trackerTab === "all" || trackerTab === "inquiries";

  return (
    <div className="space-y-14">
      {/* Top Grid: Global HQ Details + Direct Inquiry Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: New York Global HQ & Certification */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-gradient-to-br from-[#20409A] to-[#17307A] p-7 text-white shadow-lg space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-bold text-amber-300">
              <BadgeCheck className="w-4 h-4" />
              Certified Global Talent &amp; Immigration Advisory
            </div>

            <div>
              <h2 className="text-2xl font-extrabold">
                New York Global HQ
              </h2>
              <p className="text-sm text-blue-100 mt-1">
                USA &amp; International Mobility &amp; Visa Advisory Center
              </p>
            </div>

            <div className="rounded-xl bg-white/10 border border-white/15 p-4 text-xs space-y-1">
              <p className="uppercase tracking-wider text-blue-100 font-semibold">
                Official Advisory License
              </p>
              <p className="text-sm font-extrabold font-mono text-[#FBBF24]">
                US-DOL-2026-88412
              </p>
              <p className="text-blue-100">
                Certified Global Talent &amp; Immigration Advisory (USA &amp; International)
              </p>
            </div>

            <div className="space-y-3.5 text-sm pt-1">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">ConnectLn Global Mobility</p>
                  <p className="text-blue-100 text-xs leading-relaxed mt-0.5">
                    350 Fifth Avenue, Suite 4210, New York, NY 10118
                  </p>
                  <p className="text-blue-200 text-[11px] mt-1">
                    Global Hubs: London, UK · Toronto, Canada · Singapore
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-emerald-300 shrink-0" />
                <div>
                  <a
                    href="tel:+12125550194"
                    className="font-bold hover:underline"
                  >
                    +1 (212) 555-0194
                  </a>
                  <p className="text-xs text-blue-100">Direct Mobility &amp; Visa Desk</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-blue-200 shrink-0" />
                <div>
                  <a
                    href="mailto:mobility@connectln.app"
                    className="font-semibold hover:underline"
                  >
                    mobility@connectln.app
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-blue-200 shrink-0" />
                <p className="text-xs text-blue-100">
                  Monday – Friday: 8:30 AM – 6:30 PM EST
                </p>
              </div>
            </div>

            <a
              href="tel:+12125550194"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-3 text-sm font-bold text-white hover:bg-[#059669] transition-colors"
            >
              <Phone className="w-4 h-4" />
              Call New York Global HQ
            </a>
          </div>
        </div>

        {/* Right: Contact Inquiry Form */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
          <h2 className="text-2xl font-extrabold text-slate-900">
            Send an Inquiry to Our Advisory Desk
          </h2>
          <p className="text-sm text-slate-600 mt-1 mb-6">
            Receive an instant reference number and track your inquiry status live below.
          </p>

          {submittedRef ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900">
                Inquiry Registered Successfully
              </h3>
              <p className="text-sm text-slate-600">
                Reference ID:{" "}
                <strong className="font-mono text-[#1E3A8A]">{submittedRef}</strong>
              </p>
              <p className="text-xs text-slate-500">
                We have loaded your live record in the Status Tracker below.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedRef("");
                  setMessage("");
                }}
                className="rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Submit Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleInquirySubmit} className="space-y-4">
              {formError && (
                <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-[#D92D20]">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Service Required
                  </label>
                  <select
                    value={serviceType}
                    onChange={(e) =>
                      setServiceType(e.target.value as InquiryServiceType)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="General">General Advisory</option>
                    <option value="Jobs Abroad">Global Talent / Visa-Sponsored Careers</option>
                    <option value="Study Visa">Study Visa Counseling</option>
                    <option value="Visit Visa">Business / Tourist / Family Visa</option>
                    <option value="Free Visa Assessment">Free Visa Eligibility Check</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Preferred Country
                  </label>
                  <select
                    value={targetCountry}
                    onChange={(e) => setTargetCountry(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="USA">United States (USA)</option>
                    <option value="UK">United Kingdom</option>
                    <option value="Germany">Germany</option>
                    <option value="Canada">Canada</option>
                    <option value="Switzerland">Switzerland</option>
                    <option value="Singapore">Singapore</option>
                    <option value="Australia">Australia</option>
                    <option value="Ireland">Ireland</option>
                    <option value="Schengen">Schengen Europe</option>
                    <option value="Japan">Japan</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (212) 555-0194"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@mobility.connectln.app"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Message / Requirements
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your career background, target intake, or visa query..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-3 text-sm font-bold text-white hover:bg-[#17307A] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submitting ? "Sending Inquiry..." : "Submit Inquiry & Generate Tracking ID"}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Live Application & Inquiry Status Tracker */}
      <section
        id="tracker"
        className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1E3A8A]">
              <FileSearch className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Live Application &amp; Inquiry Status Tracker
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Search by Reference ID (e.g. CLM-APP-2026-1041), Email, or Phone Number
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setTrackQuery("");
              fetchTracker("");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 self-start md:self-auto cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Show All Recent Records
          </button>
        </div>

        {/* Search Bar + Quick Test Chips */}
        <div className="space-y-3">
          <form onSubmit={handleTrackerSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                placeholder="Enter Reference ID, Name, Email, or Phone..."
                className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#1E3A8A] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#17307A] transition-colors cursor-pointer"
            >
              Track Status
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">Quick Demo IDs:</span>
            {SAMPLE_REFS.map((ref) => (
              <button
                key={ref}
                type="button"
                onClick={() => {
                  setTrackQuery(ref);
                  fetchTracker(ref);
                }}
                className="rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-[#1E3A8A] px-2.5 py-1 font-mono font-semibold text-slate-700 transition-colors cursor-pointer"
              >
                {ref}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 border-b border-slate-200 pb-3">
          {(
            [
              { id: "all", label: `All (${applications.length + inquiries.length})` },
              { id: "applications", label: `Job Applications (${applications.length})` },
              { id: "inquiries", label: `Visa Inquiries (${inquiries.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTrackerTab(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                trackerTab === tab.id
                  ? "bg-[#1E3A8A] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Results */}
        {loadingTracker ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Fetching live records from ConnectLn Global Mobility registry...
          </div>
        ) : applications.length === 0 && inquiries.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No matching applications or inquiries found for &ldquo;{trackQuery}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {showApps &&
              applications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                        <Briefcase className="w-3.5 h-3.5" />
                        Job Application
                      </span>
                      <p className="text-sm font-mono font-extrabold text-slate-900 mt-0.5">
                        {app.referenceId}
                      </p>
                    </div>
                    <span className="rounded-full bg-blue-100 text-[#1E3A8A] px-3 py-1 text-[11px] font-bold">
                      {app.status}
                    </span>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-slate-900">{app.jobTitle}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Applicant: <strong>{app.fullName}</strong> • {app.country}
                    </p>
                  </div>

                  <div className="rounded-lg bg-white border border-slate-200/80 p-3 text-xs text-slate-600">
                    <span className="font-bold text-slate-800">Advisor Update: </span>
                    {app.advisorNote}
                  </div>
                </div>
              ))}

            {showInqs &&
              inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D92D20]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {inq.serviceType}
                      </span>
                      <p className="text-sm font-mono font-extrabold text-slate-900 mt-0.5">
                        {inq.referenceId}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-[11px] font-bold">
                      {inq.status}
                    </span>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {inq.fullName} — {inq.targetCountry}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                      {inq.message}
                    </p>
                  </div>

                  <div className="rounded-lg bg-white border border-slate-200/80 p-3 text-xs text-slate-600">
                    <span className="font-bold text-slate-800">Counselor Note: </span>
                    {inq.advisorNote}
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}
