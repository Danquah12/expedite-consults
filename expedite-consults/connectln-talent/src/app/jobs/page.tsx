"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  MapPin,
  Briefcase,
  DollarSign,
  ShieldCheck,
  Zap,
  SlidersHorizontal,
  ArrowRight,
  ExternalLink,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { formatUsd, formatUsdRange, type Job } from "@/lib/types";
import ApplyModal from "@/components/ApplyModal";

interface JobsMeta {
  totalLive: number;
  totalDirect: number;
  sources: string[];
  fetchedAt: string;
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [meta, setMeta] = useState<JobsMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("all");
  const [department, setDepartment] = useState("all");
  const [workMode, setWorkMode] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [expRange, setExpRange] = useState("all");
  const [minComp, setMinComp] = useState(0);
  const [equitySignOnOnly, setEquitySignOnOnly] = useState(false);

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const fetchJobs = async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const url = forceRefresh ? "/api/jobs?refresh=1" : "/api/jobs";
      const res = await fetch(url, { cache: "no-store" });
      const data = (await res.json()) as { jobs?: Job[]; meta?: JobsMeta };
      setJobs(Array.isArray(data.jobs) ? data.jobs : []);
      if (data.meta) setMeta(data.meta);
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void fetchJobs(false);
  }, []);

  const locations = useMemo(() => {
    const set = new Set(jobs.map((j) => j.location));
    return ["all", ...Array.from(set).sort()];
  }, [jobs]);

  const departments = useMemo(() => {
    const set = new Set(jobs.map((j) => j.department));
    return ["all", ...Array.from(set).sort()];
  }, [jobs]);

  const sources = useMemo(() => {
    const set = new Set(
      jobs.map((j) => j.source || "Employer Direct").filter(Boolean)
    );
    return ["all", ...Array.from(set)];
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (job.status !== "Active") return false;

      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const matches =
          job.title.toLowerCase().includes(q) ||
          job.company.toLowerCase().includes(q) ||
          job.location.toLowerCase().includes(q) ||
          job.description.toLowerCase().includes(q) ||
          job.skills.some((s) => s.toLowerCase().includes(q));
        if (!matches) return false;
      }

      if (location !== "all" && job.location !== location) return false;
      if (department !== "all" && job.department !== department) return false;
      if (workMode !== "all" && job.workMode !== workMode) return false;
      if (
        sourceFilter !== "all" &&
        (job.source || "Employer Direct") !== sourceFilter
      ) {
        return false;
      }
      if (minComp > 0 && job.salaryMaxUsd < minComp) return false;
      if (equitySignOnOnly && !job.equitySignOnAvailable) return false;

      if (expRange === "0-5" && job.experienceMin > 5) return false;
      if (expRange === "6-10" && (job.experienceMax < 6 || job.experienceMin > 10)) return false;
      if (expRange === "11+" && job.experienceMax < 11) return false;

      return true;
    });
  }, [jobs, query, location, department, workMode, sourceFilter, minComp, equitySignOnOnly, expRange]);

  const resetFilters = () => {
    setQuery("");
    setLocation("all");
    setDepartment("all");
    setWorkMode("all");
    setSourceFilter("all");
    setExpRange("all");
    setMinComp(0);
    setEquitySignOnOnly(false);
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-20">
      {/* Dark Executive Page Banner */}
      <section className="bg-[#0A1324] text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
                CONNECTLN TALENT NETWORK
              </p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight">
                Live Real Jobs Across the USA
              </h1>
              <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl">
                Real-time verified US job openings streamed directly from employer Greenhouse boards
                (Stripe, Airbnb, Cloudflare, Datadog, Databricks, Coinbase, Figma), Jobicy USA, and Remotive USA.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-300 bg-white/5 border border-white/10 rounded-xl px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span>
                  {filteredJobs.length} Live USA Openings
                  {meta?.sources?.length ? ` · ${meta.sources.join(" + ")}` : ""}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void fetchJobs(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2B95D6] px-4 py-3 text-xs font-bold text-white hover:bg-[#0284C7] disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                {refreshing ? "Refreshing..." : "Refresh Live Jobs"}
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-8 relative">
            <Search className="h-5 w-5 text-slate-400 absolute left-4 top-3.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by role title, skill (e.g. Go, React, FLSA, Kubernetes), or company..."
              className="w-full rounded-xl bg-white text-[#0F172A] pl-12 pr-4 py-3.5 text-sm font-medium placeholder:text-slate-400 shadow-lg focus:outline-none focus:ring-2 focus:ring-[#2B95D6]"
            />
          </div>
        </div>
      </section>

      {/* Main Filter + Board Layout */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Filter Sidebar */}
          <aside className="lg:col-span-3 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5 sticky top-24">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                  <SlidersHorizontal className="h-4 w-4 text-[#0284C7]" />
                  <span>Refine Mandates</span>
                </div>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Location
                </label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-[#2B95D6] focus:outline-none"
                >
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc === "all" ? "All US Cities & Remote USA" : loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Live Feed Source
                </label>
                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-[#2B95D6] focus:outline-none"
                >
                  {sources.map((src) => (
                    <option key={src} value={src}>
                      {src === "all" ? "All Live US Feeds" : src}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Department / Practice
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-[#2B95D6] focus:outline-none"
                >
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept === "all" ? "All Departments" : dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Work Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {["all", "Hybrid", "Remote", "Onsite"].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setWorkMode(mode)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                        workMode === mode
                          ? "bg-[#0F172A] text-white border-[#0F172A]"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {mode === "all" ? "Any Mode" : mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Experience Level
                </label>
                <select
                  value={expRange}
                  onChange={(e) => setExpRange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-[#2B95D6] focus:outline-none"
                >
                  <option value="all">Any Seniority</option>
                  <option value="0-5">Mid-Level (0–5 yrs)</option>
                  <option value="6-10">Senior / Staff (6–10 yrs)</option>
                  <option value="11+">Principal / CXO (11+ yrs)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Min USD Base Ceiling
                  </label>
                  <span className="text-xs font-bold text-[#0284C7]">
                    {minComp === 0 ? "Any USD" : `${formatUsd(minComp)}+`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={325000}
                  step={25000}
                  value={minComp}
                  onChange={(e) => setMinComp(Number(e.target.value))}
                  className="w-full accent-[#2B95D6]"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>Any</span>
                  <span>$175K</span>
                  <span>$325K+</span>
                </div>
              </div>

              <label className="flex items-center gap-2.5 pt-2 border-t border-slate-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={equitySignOnOnly}
                  onChange={(e) => setEquitySignOnOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#2B95D6] focus:ring-[#2B95D6]"
                />
                <span className="text-xs font-semibold text-slate-700">
                  RSU Equity &amp; Sign-On Package Included
                </span>
              </label>
            </div>
          </aside>

          {/* Job List */}
          <div className="lg:col-span-9 space-y-4">
            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                Loading active mandates...
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
                <p className="text-base font-bold text-[#0F172A]">No matching mandates found</p>
                <p className="text-sm text-slate-600">
                  Try widening your USD salary range, clearing city filters, or searching another skill.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2B95D6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0284C7]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              filteredJobs.map((job) => (
                <article
                  key={job.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-md hover:border-sky-200 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                          {job.department}
                        </span>
                        <span className="rounded-md bg-sky-50 border border-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-[#0284C7]">
                          {job.workMode}
                        </span>
                        {job.isLive && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                            LIVE USA · {job.source}
                          </span>
                        )}
                        {job.urgent && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                            <Zap className="h-3 w-3" /> Priority Hiring
                          </span>
                        )}
                        {job.equitySignOnAvailable && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <ShieldCheck className="h-3 w-3" /> RSU &amp; Sign-On Supported
                          </span>
                        )}
                      </div>

                      <h2 className="text-xl font-bold text-[#0F172A] pt-1">{job.title}</h2>
                      <p className="text-sm font-semibold text-slate-600">{job.company}</p>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <div className="inline-flex items-center gap-1 text-base font-extrabold text-[#0A1324]">
                        <DollarSign className="h-4 w-4 text-[#0284C7]" />
                        {formatUsdRange(job.salaryMinUsd, job.salaryMaxUsd)}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {job.salaryDisclosed || job.salaryMaxUsd > 0
                          ? "Annual USD Compensation"
                          : `Posted ${new Date(job.postedAt).toLocaleDateString("en-US")}`}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">{job.description}</p>

                  {job.responsibilities.length > 0 && (
                    <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600">
                      {job.responsibilities.slice(0, 2).map((resp) => (
                        <li key={resp} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#2B95D6] shrink-0" />
                          <span>{resp}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    {job.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {job.location}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Briefcase className="h-4 w-4 text-slate-400" />
                        {job.experienceMin}–{job.experienceMax} Years Exp
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {job.applyUrl && (
                        <a
                          href={job.applyUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 rounded-xl bg-[#2B95D6] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0284C7] transition-colors shadow-xs"
                        >
                          Apply Directly
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedJob(job)}
                        className={
                          job.applyUrl
                            ? "inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:border-[#2B95D6] hover:text-[#0284C7] transition-colors cursor-pointer"
                            : "inline-flex items-center gap-2 rounded-xl bg-[#2B95D6] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0284C7] transition-colors shadow-xs cursor-pointer"
                        }
                      >
                        {job.applyUrl ? "Track in ATS" : "Apply With Advisory Support"}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </div>

      <ApplyModal job={selectedJob} onClose={() => setSelectedJob(null)} />
    </div>
  );
}
