"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  MapPin,
  Send,
  X,
} from "lucide-react";
import { CareerOpening } from "@/lib/types";

const DEPARTMENTS: Array<"All" | CareerOpening["department"]> = [
  "All",
  "Security Testing",
  "Engineering",
  "GRC & Compliance",
];

export function CareersBoard({
  openings,
  initialApplicationsCount,
}: {
  openings: CareerOpening[];
  initialApplicationsCount: number;
}) {
  const [department, setDepartment] = useState<"All" | CareerOpening["department"]>(
    "All"
  );
  const [drawerRole, setDrawerRole] = useState<CareerOpening | null>(null);
  const [applicationsCount, setApplicationsCount] = useState(
    initialApplicationsCount
  );

  // Application drawer form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (department === "All") return openings;
    return openings.filter((role) => role.department === department);
  }, [openings, department]);

  function openApplyDrawer(role: CareerOpening) {
    setDrawerRole(role);
    setError(null);
    setSubmittedId(null);
  }

  async function handleSubmitApplication(e: React.FormEvent) {
    e.preventDefault();
    if (!drawerRole) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/careers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roleId: drawerRole.id,
          roleTitle: drawerRole.title,
          fullName,
          email,
          phone,
          linkedinUrl,
          portfolioUrl,
          note,
        }),
      });
      const data = (await res.json()) as {
        application?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.application) {
        throw new Error(data.error || "Failed to submit application.");
      }
      setSubmittedId(data.application.id);
      setApplicationsCount((prev) => prev + 1);
      setFullName("");
      setEmail("");
      setPhone("");
      setLinkedinUrl("");
      setPortfolioUrl("");
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Filter + Applications counter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {DEPARTMENTS.map((dept) => {
            const active = department === dept;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => setDepartment(dept)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0A192F] text-[#38BDF8]"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {dept}
              </button>
            );
          })}
        </div>

        <p className="font-mono text-xs text-slate-500">
          {filtered.length} open role{filtered.length === 1 ? "" : "s"} ·{" "}
          {applicationsCount} recent candidate submission
          {applicationsCount === 1 ? "" : "s"}
        </p>
      </div>

      {/* Role Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {filtered.map((role) => (
          <div
            key={role.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-[#38BDF8]/60 hover:shadow-md"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-[#0A192F] px-3 py-1 font-mono text-[11px] font-medium text-[#38BDF8]">
                  {role.department}
                </span>
                <span className="font-mono text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
                  {role.compensation}
                </span>
              </div>

              <h2 className="mt-4 text-xl font-bold text-[#07101E]">
                {role.title}
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#0284C7]" />
                  {role.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5 text-[#0284C7]" />
                  {role.experience}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {role.summary}
              </p>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Key Focus
                </p>
                <ul className="space-y-1.5">
                  {role.responsibilities.slice(0, 2).map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-slate-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#0284C7] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Full-time · Hybrid / Remote (US/Global)
              </span>
              <button
                type="button"
                onClick={() => openApplyDrawer(role)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0A192F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#13294B] cursor-pointer"
              >
                Apply now
                <ArrowRight className="h-3.5 w-3.5 text-[#38BDF8]" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Application Drawer */}
      {drawerRole ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#040914]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="career-drawer-title"
        >
          <div className="relative h-full w-full max-w-lg overflow-y-auto bg-[#0A1628] text-white border-l border-white/15 p-6 sm:p-8 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#38BDF8]">
                  APPLY TO CONNECTLN SHIELD · {drawerRole.department}
                </p>
                <h2
                  id="career-drawer-title"
                  className="mt-1 text-xl font-bold text-white"
                >
                  {drawerRole.title}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {drawerRole.location} · {drawerRole.compensation}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerRole(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close application drawer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Role Requirements preview */}
            <div className="mt-5 rounded-xl border border-white/10 bg-[#07101E] p-4 space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#38BDF8]">
                What we look for
              </p>
              <ul className="space-y-1.5">
                {drawerRole.requirements.map((req) => (
                  <li key={req} className="flex items-start gap-2 text-xs text-slate-300">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#38BDF8] shrink-0" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            {submittedId ? (
              <div className="mt-6 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-5 space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-white">
                      Application received ({submittedId})
                    </h3>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                      Thank you for applying for {drawerRole.title}. Our hiring
                      engineering leads review every submission directly and
                      reply within 5 business days.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerRole(null)}
                  className="rounded-full bg-[#38BDF8] px-5 py-2 text-xs font-semibold text-[#07101E] hover:bg-[#5cd0fb]"
                >
                  Back to open roles
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitApplication} className="mt-6 space-y-4">
                {error ? (
                  <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
                    {error}
                  </div>
                ) : null}

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Full name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jordan Ellis"
                    className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jordan@company.com"
                      className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Phone
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (415) 555-..."
                      className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    LinkedIn profile URL
                  </label>
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    GitHub / HackerOne / Blog (optional)
                  </label>
                  <input
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Why ConnectLn Shield &amp; notable security / engineering work
                  </label>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Share a vulnerability you found, a system you hardened, or relevant certifications..."
                    className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setDrawerRole(null)}
                    className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] px-5 py-2.5 text-xs font-semibold text-[#07101E] hover:bg-[#5cd0fb] disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {submitting ? "Submitting..." : "Submit application"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
