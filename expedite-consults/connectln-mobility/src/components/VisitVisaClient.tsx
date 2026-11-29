"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Plane,
  Send,
  ShieldCheck,
} from "lucide-react";
import type { VisitVisaCategory, VisitVisaPackage } from "@/lib/types";
import { CountryFlagBadge } from "./BrandVisuals";

const CATEGORIES: Array<"All" | VisitVisaCategory> = [
  "All",
  "Tourist",
  "Business",
  "Family Visit",
];

export function VisitVisaClient({ packages }: { packages: VisitVisaPackage[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [openChecklistId, setOpenChecklistId] = useState<string>(packages[0]?.id ?? "");

  // Booking Form State
  const [selectedPackage, setSelectedPackage] = useState<string>(
    packages[0]?.country ?? "USA"
  );
  const [visaPurpose, setVisaPurpose] = useState<VisitVisaCategory>("Business");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [travelers, setTravelers] = useState("1 Traveler");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [referenceId, setReferenceId] = useState("");

  const visiblePackages = useMemo(() => {
    if (selectedCategory === "All") return packages;
    return packages.filter((pkg) => pkg.category === selectedCategory);
  }, [packages, selectedCategory]);

  function handleSelectForBooking(pkg: VisitVisaPackage) {
    setSelectedPackage(pkg.country);
    setVisaPurpose(pkg.category);
    document.getElementById("visit-booking-form")?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!fullName.trim() || !phone.trim()) {
      setError("Please enter your full name and phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType: "Visit Visa",
          fullName,
          phone,
          email,
          targetCountry: selectedPackage,
          message: `${visaPurpose} Visit Visa booking for ${selectedPackage} (${travelers}${
            travelDate ? `, target travel: ${travelDate}` : ""
          }). ${notes}`,
          metadata: {
            visaPurpose,
            travelers,
            travelDate: travelDate || "Flexible",
          },
        }),
      });
      const data = (await res.json()) as { referenceId?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to submit visit visa booking.");
      } else {
        setReferenceId(data.referenceId ?? "CLM-INQ-2026-NEW");
      }
    } catch {
      setError("Network error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-12">
      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1E3A8A] text-white"
                    : "bg-white border border-slate-200 text-slate-700 hover:border-blue-300"
                }`}
              >
                {cat === "All" ? "All Visit Visas" : `${cat} Visa`}
              </button>
            );
          })}
        </div>
        <span className="text-xs font-semibold text-slate-500">
          Showing {visiblePackages.length} visa destination packages
        </span>
      </div>

      {/* Package Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visiblePackages.map((pkg) => {
          const isChecklistOpen = openChecklistId === pkg.id;
          return (
            <div
              key={pkg.id}
              className="rounded-2xl bg-white border border-slate-200 p-6 shadow-2xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="inline-flex items-center gap-2.5">
                    <CountryFlagBadge country={pkg.country} />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      {pkg.country}
                    </span>
                  </div>
                  <span className="rounded-full bg-red-50 border border-red-100 px-3 py-1 text-[11px] font-bold text-[#D92D20]">
                    {pkg.category}
                  </span>
                </div>

                <h2 className="text-xl font-bold text-slate-900 leading-snug">
                  {pkg.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1">{pkg.embassyNote}</p>

                <div className="grid grid-cols-2 gap-3 mt-4 rounded-xl bg-slate-50 border border-slate-100 p-3.5 text-xs">
                  <div>
                    <p className="text-slate-500 font-medium">Stay Validity</p>
                    <p className="font-bold text-slate-900 mt-0.5">{pkg.validity}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#1E3A8A]" />
                      Processing Time
                    </p>
                    <p className="font-bold text-slate-900 mt-0.5">
                      {pkg.processingDays}
                    </p>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-slate-200/70 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Advisory Fee</span>
                    <span className="font-extrabold text-[#1E3A8A]">
                      {pkg.consultationFee}
                    </span>
                  </div>
                </div>

                {/* Highlights */}
                <ul className="mt-4 space-y-1.5">
                  {pkg.highlights.map((hl) => (
                    <li
                      key={hl}
                      className="flex items-start gap-2 text-xs text-slate-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>

                {/* Document Checklist Accordion */}
                <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenChecklistId(isChecklistOpen ? "" : pkg.id)
                    }
                    className="w-full px-4 py-2.5 bg-slate-50 flex items-center justify-between text-xs font-bold text-[#1E3A8A] hover:bg-blue-50/60 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5" />
                      Required Document Checklist ({pkg.checklist.length} items)
                    </span>
                    {isChecklistOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                  {isChecklistOpen && (
                    <ul className="p-4 bg-white space-y-2 border-t border-slate-200">
                      {pkg.checklist.map((doc) => (
                        <li
                          key={doc}
                          className="flex items-start gap-2 text-xs text-slate-600"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0 mt-0.5" />
                          <span>{doc}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleSelectForBooking(pkg)}
                  className="w-full rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#17307A] transition-colors cursor-pointer"
                >
                  Book {pkg.country} Visit Visa Assistance
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Visit Visa Booking Form */}
      <section
        id="visit-booking-form"
        className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm max-w-3xl mx-auto"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1E3A8A]">
            <Plane className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Visit Visa Appointment &amp; Filing Request
            </h2>
            <p className="text-xs text-slate-500">
              Dedicated DS-160 &amp; consular slot tracking, cover letters &amp; sponsor checklist review
            </p>
          </div>
        </div>

        {referenceId ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900">
              Visit Visa Booking Logged!
            </h3>
            <p className="text-sm text-slate-600">
              Tracking Reference ID:{" "}
              <strong className="font-mono text-[#1E3A8A]">{referenceId}</strong>
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
              <Link
                href={`/contact?track=${encodeURIComponent(referenceId)}#tracker`}
                className="rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-xs font-bold text-white"
              >
                Track Status Live
              </Link>
              <button
                type="button"
                onClick={() => setReferenceId("")}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-700"
              >
                New Booking
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-[#D92D20]">
                {error}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Destination Country
                </label>
                <select
                  value={selectedPackage}
                  onChange={(e) => setSelectedPackage(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.country}>
                      {p.country} — {p.category}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Visa Category
                </label>
                <select
                  value={visaPurpose}
                  onChange={(e) =>
                    setVisaPurpose(e.target.value as VisitVisaCategory)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="Tourist">Tourist</option>
                  <option value="Business">Business</option>
                  <option value="Family Visit">Family Visit</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Applicant Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Claire Beaumont"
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                  Planned Travel Month
                </label>
                <input
                  type="text"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  placeholder="e.g. January 2027"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  No. of Applicants
                </label>
                <select
                  value={travelers}
                  onChange={(e) => setTravelers(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
                >
                  <option>1 Traveler</option>
                  <option>2 Travelers (Couple / Parents)</option>
                  <option>Family (3–5 Travelers)</option>
                  <option>Corporate Group</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Additional Notes (Invitation / Travel History)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share previous visa stamps, US/UK/Canada host details, or urgent travel dates..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#D92D20] px-5 py-3 text-sm font-bold text-white hover:bg-[#b92217] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Submitting Request..." : "Book Visit Visa Consultation"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
