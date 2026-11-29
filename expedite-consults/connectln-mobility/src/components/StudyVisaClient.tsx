"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Send,
  Sparkles,
} from "lucide-react";
import type { StudyProgram } from "@/lib/types";
import { CountryFlagBadge } from "./BrandVisuals";

const INTAKE_TIMELINE = [
  {
    step: "01",
    title: "Profile & Academic Audit",
    detail: "Transcript evaluation, gap analysis & course-to-career mapping.",
  },
  {
    step: "02",
    title: "University Shortlisting",
    detail: "Apply to 3–5 targeted US, Russell Group, Go8, or EU institutions.",
  },
  {
    step: "03",
    title: "Offer Letter & Scholarships",
    detail: "SOP/LOR review and merit scholarship or assistantship submissions.",
  },
  {
    step: "04",
    title: "Financials, I-20 / GIC / Blocked Account",
    detail: "US I-20 funding verification, Expatrio blocked account, or GIC setup.",
  },
  {
    step: "05",
    title: "Visa Lodgement & Consular Prep",
    detail: "F-1/CAS/LOA/CoE filing, mock interview coaching & biometric booking.",
  },
  {
    step: "06",
    title: "Pre-Departure & Accommodation",
    detail: "Banking setup, student housing, flight briefing & arrival support.",
  },
];

export function StudyVisaClient({ programs }: { programs: StudyProgram[] }) {
  const [selectedId, setSelectedId] = useState<string>(programs[0]?.id ?? "");
  const activeProgram =
    programs.find((p) => p.id === selectedId) ?? programs[0];

  // Eligibility Checker State
  const [qualification, setQualification] = useState("Bachelor's Degree");
  const [percentage, setPercentage] = useState("70-79%");
  const [englishTest, setEnglishTest] = useState("IELTS 6.5 / TOEFL 90+");
  const [preferredCountry, setPreferredCountry] = useState("USA");
  const [budget, setBudget] = useState("$18,000 – $35,000 / yr");
  const [studyGap, setStudyGap] = useState("0 - 2 Years");

  // Inquiry Form State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [targetCountry, setTargetCountry] = useState("USA");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [referenceId, setReferenceId] = useState("");

  const eligibilityResult = useMemo(() => {
    let score = 68;
    if (percentage === "80%+") score += 16;
    else if (percentage === "70-79%") score += 12;
    else if (percentage === "60-69%") score += 6;

    if (englishTest === "IELTS 7.0+ / TOEFL 100+") score += 12;
    else if (englishTest === "IELTS 6.5 / TOEFL 90+") score += 9;
    else if (englishTest === "IELTS 6.0 / PTE 55+") score += 4;
    else score -= 4;

    if (studyGap === "0 - 2 Years") score += 4;
    else if (studyGap === "5+ Years") score -= 6;

    const clamped = Math.max(55, Math.min(99, score));
    const tier =
      clamped >= 86
        ? "High Scholarship & Top-Tier Eligible"
        : clamped >= 74
        ? "Strong Direct Admission Profile"
        : "Eligible via Pathway / Pre-Sessional";

    const recommendedIntake =
      preferredCountry === "USA"
        ? "August (Fall) / January (Spring)"
        : preferredCountry === "Germany"
        ? "October (Winter Intake)"
        : preferredCountry === "Australia"
        ? "February / July Intake"
        : "September / January Intake";

    return { score: clamped, tier, recommendedIntake };
  }, [percentage, englishTest, preferredCountry, studyGap]);

  function handlePrefillInquiry() {
    setTargetCountry(preferredCountry);
    setMessage(
      `Eligibility Checker Result: ${eligibilityResult.score}% (${eligibilityResult.tier}). Qualification: ${qualification} (${percentage}), English: ${englishTest}, Budget: ${budget}, Gap: ${studyGap}. Target Intake: ${eligibilityResult.recommendedIntake}.`
    );
    document.getElementById("study-inquiry-form")?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!fullName.trim() || !phone.trim()) {
      setError("Please provide your full name and phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType: "Study Visa",
          fullName,
          phone,
          email,
          targetCountry,
          message:
            message.trim() ||
            `Study Visa counseling inquiry for ${targetCountry} (${qualification}).`,
          metadata: {
            eligibilityScore: `${eligibilityResult.score}%`,
            qualification,
            englishTest,
          },
        }),
      });
      const data = (await res.json()) as { referenceId?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to submit study visa inquiry.");
      } else {
        setReferenceId(data.referenceId ?? "CLM-INQ-2026-NEW");
      }
    } catch {
      setError("Network error while submitting inquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-14">
      {/* 1. Country Study Guides */}
      <section className="space-y-6">
        <div className="flex flex-wrap gap-2.5">
          {programs.map((prog) => {
            const active = prog.id === activeProgram?.id;
            return (
              <button
                key={prog.id}
                type="button"
                onClick={() => {
                  setSelectedId(prog.id);
                  setTargetCountry(prog.country);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold border transition-all cursor-pointer ${
                  active
                    ? "bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-sm"
                    : "bg-white text-slate-700 border-slate-200 hover:border-blue-300"
                }`}
              >
                <CountryFlagBadge country={prog.country} className="w-5 h-3.5" />
                {prog.country === "USA" ? "USA (F-1 / OPT)" : prog.country}
              </button>
            );
          })}
        </div>

        {activeProgram && (
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-[#20409A] to-[#17307A] px-6 sm:px-8 py-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <CountryFlagBadge country={activeProgram.country} className="w-10 h-7" />
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold">
                    {activeProgram.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
                    {activeProgram.processingWeeks} • Post-Study Work: {activeProgram.postStudyWork}
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-2 text-center shrink-0">
                <p className="text-[11px] uppercase tracking-wider text-blue-100 font-semibold">
                  Visa Approval Rate
                </p>
                <p className="text-xl font-extrabold text-[#FBBF24]">
                  {activeProgram.successRate}
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Tuition Fee Range
                    </p>
                    <p className="text-sm font-bold text-[#1E3A8A] mt-1">
                      {activeProgram.tuitionRange}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Language Requirement
                    </p>
                    <p className="text-sm font-bold text-slate-900 mt-1">
                      {activeProgram.ieltsRequirement}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2.5 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#1E3A8A]" />
                    Featured Partner Universities
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {activeProgram.topUniversities.map((uni) => (
                      <span
                        key={uni}
                        className="rounded-lg bg-blue-50/70 border border-blue-100 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A]"
                      >
                        {uni}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2.5 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#D92D20]" />
                    Upcoming Intakes
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {activeProgram.intakes.map((intake) => (
                      <span
                        key={intake}
                        className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        {intake}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#1E3A8A]" />
                    Country Pathway Advantages
                  </h3>
                  <ul className="space-y-3">
                    {activeProgram.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-slate-700"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setTargetCountry(activeProgram.country);
                    document
                      .getElementById("study-inquiry-form")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="mt-6 w-full rounded-xl bg-[#1E3A8A] px-4 py-3 text-sm font-bold text-white hover:bg-[#17307A] transition-colors cursor-pointer"
                >
                  Apply for {activeProgram.country} Admissions
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. Intake Timeline */}
      <section className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-2xs">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-widest text-[#D92D20]">
            Step-by-Step Roadmap
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 mt-1">
            6-Stage Study Visa &amp; Admission Timeline
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {INTAKE_TIMELINE.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#1E3A8A] text-white text-xs font-extrabold mb-3">
                {item.step}
              </span>
              <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Interactive Eligibility Checker + Inquiry Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Eligibility Checker */}
        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1E3A8A]">
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Interactive Study Visa Eligibility Checker
              </h2>
              <p className="text-xs text-slate-500">
                Instant academic &amp; visa readiness assessment
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Highest Qualification
              </label>
              <select
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option>High School / Diploma</option>
                <option>Bachelor&apos;s Degree</option>
                <option>Master&apos;s / Postgrad</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Academic Score / GPA Equiv.
              </label>
              <select
                value={percentage}
                onChange={(e) => setPercentage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="80%+">80%+ / 3.5+ GPA (Distinction)</option>
                <option value="70-79%">70% – 79% / 3.0–3.4 GPA</option>
                <option value="60-69%">60% – 69% / 2.6–2.9 GPA</option>
                <option value="55-59%">55% – 59% / 2.3–2.5 GPA</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                English Test Score
              </label>
              <select
                value={englishTest}
                onChange={(e) => setEnglishTest(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="IELTS 7.0+ / TOEFL 100+">IELTS 7.0+ / TOEFL 100+</option>
                <option value="IELTS 6.5 / TOEFL 90+">IELTS 6.5 / TOEFL 90+</option>
                <option value="IELTS 6.0 / PTE 55+">IELTS 6.0 / PTE 55+</option>
                <option value="Not Taken Yet">Planning to Take Test</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred Country
              </label>
              <select
                value={preferredCountry}
                onChange={(e) => setPreferredCountry(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.country}>
                    {p.country}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Annual Tuition Budget
              </label>
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option>Under $18,000 / yr (Public / Scholarship)</option>
                <option>$18,000 – $35,000 / yr</option>
                <option>$35,000+ / yr (Sponsored / Self-Funded)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Study / Work Gap
              </label>
              <select
                value={studyGap}
                onChange={(e) => setStudyGap(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="0 - 2 Years">0 – 2 Years</option>
                <option value="3 - 4 Years">3 – 4 Years (With Work Exp)</option>
                <option value="5+ Years">5+ Years</option>
              </select>
            </div>
          </div>

          {/* Result Card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#20409A] to-[#17307A] p-6 text-white space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Sparkles className="w-4 h-4" />
                Live Eligibility Result
              </span>
              <span className="text-2xl font-extrabold text-[#FBBF24]">
                {eligibilityResult.score}%
              </span>
            </div>
            <p className="text-base font-bold">{eligibilityResult.tier}</p>
            <p className="text-xs text-blue-100">
              Recommended Target: <strong>{preferredCountry}</strong> • Best Intake:{" "}
              <strong>{eligibilityResult.recommendedIntake}</strong>
            </p>
            <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-[#FBBF24] rounded-full transition-all duration-300"
                style={{ width: `${eligibilityResult.score}%` }}
              />
            </div>
            <button
              type="button"
              onClick={handlePrefillInquiry}
              className="mt-2 w-full rounded-xl bg-white text-[#1E3A8A] px-4 py-2.5 text-xs font-extrabold hover:bg-blue-50 transition-colors cursor-pointer"
            >
              Prefill Counseling Form with This Assessment
            </button>
          </div>
        </div>

        {/* Study Visa Inquiry Form */}
        <div
          id="study-inquiry-form"
          className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center text-[#D92D20]">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Request Free Study Visa Counseling
              </h2>
              <p className="text-xs text-slate-500">
                Receive university shortlist &amp; scholarship options
              </p>
            </div>
          </div>

          {referenceId ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900">
                Study Inquiry Submitted!
              </h3>
              <p className="text-xs text-slate-600">
                Reference ID:{" "}
                <strong className="font-mono text-[#1E3A8A] text-sm">
                  {referenceId}
                </strong>
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link
                  href={`/contact?track=${encodeURIComponent(referenceId)}#tracker`}
                  className="flex-1 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold text-white"
                >
                  Track Inquiry Status
                </Link>
                <button
                  type="button"
                  onClick={() => setReferenceId("")}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700"
                >
                  Submit Another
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
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Daniel Park"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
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
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@mobility.connectln.app"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Country
                  </label>
                  <select
                    value={targetCountry}
                    onChange={(e) => setTargetCountry(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
                  >
                    {programs.map((p) => (
                      <option key={p.id} value={p.country}>
                        {p.country}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Course Interest &amp; Academic Details
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Preferred course (e.g. MS Computer Science, Nursing, MBA), intake & scores..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-3 text-sm font-bold text-white hover:bg-[#17307A] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submitting ? "Submitting Inquiry..." : "Submit Study Visa Inquiry"}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
