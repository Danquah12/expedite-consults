"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Filter,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import type { CountryCode, JobCategory, JobPosting } from "@/lib/types";
import { CountryFlagBadge } from "./BrandVisuals";
import { ApplyModal } from "./ApplyModal";

const COUNTRIES: Array<"All" | CountryCode> = [
  "All",
  "USA",
  "UK",
  "Germany",
  "Canada",
  "Switzerland",
  "Singapore",
  "Australia",
  "Ireland",
];

const CATEGORIES: Array<"All" | JobCategory> = [
  "All",
  "Healthcare",
  "Engineering",
  "Hospitality",
  "IT",
  "Skilled Trades",
];

const CURRENCIES = ["All", "USD", "EUR", "GBP", "CAD"] as const;

export function JobsBoardClient({ initialJobs }: { initialJobs: JobPosting[] }) {
  const searchParams = useSearchParams();
  const initialCountry = searchParams.get("country") ?? "All";

  const [jobs, setJobs] = useState<JobPosting[]>(initialJobs);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<string>(initialCountry);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedCurrency, setSelectedCurrency] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"featured" | "salary">("featured");
  const [activeJob, setActiveJob] = useState<JobPosting | null>(null);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  // Employer Job Mandate Modal
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newEmployer, setNewEmployer] = useState("");
  const [newCountry, setNewCountry] = useState<CountryCode>("USA");
  const [newCity, setNewCity] = useState("");
  const [newCategory, setNewCategory] = useState<JobCategory>("Engineering");
  const [newCurrency, setNewCurrency] = useState<JobPosting["currency"]>("USD");
  const [newSalary, setNewSalary] = useState("");
  const [postingJob, setPostingJob] = useState(false);
  const [postError, setPostError] = useState("");

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = jobs.filter((job) => {
      if (selectedCountry !== "All" && job.country !== selectedCountry) return false;
      if (selectedCategory !== "All" && job.category !== selectedCategory) return false;
      if (selectedCurrency !== "All" && job.currency !== selectedCurrency) return false;
      if (q) {
        const hay = `${job.title} ${job.employer} ${job.city} ${job.country} ${job.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "salary") {
      return [...list].sort((a, b) => b.salaryMonthlyNumeric - a.salaryMonthlyNumeric);
    }
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [jobs, searchQuery, selectedCountry, selectedCategory, selectedCurrency, sortBy]);

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    setPostError("");
    if (!newTitle.trim() || !newEmployer.trim() || !newSalary.trim()) {
      setPostError("Job title, employer name, and salary display are required.");
      return;
    }

    setPostingJob(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          employer: newEmployer,
          country: newCountry,
          city: newCity || "Major Metro",
          category: newCategory,
          currency: newCurrency,
          salaryDisplay: newSalary,
        }),
      });
      const data = (await res.json()) as { job?: JobPosting; error?: string };
      if (!res.ok || !data.job) {
        setPostError(data.error ?? "Failed to post job.");
      } else {
        setJobs((prev) => [data.job!, ...prev]);
        setPostModalOpen(false);
        setNewTitle("");
        setNewEmployer("");
        setNewCity("");
        setNewSalary("");
      }
    } catch {
      setPostError("Network error while creating job.");
    } finally {
      setPostingJob(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Filter & Search Panel */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search role, skill, employer, or city (e.g. Cloud, Nurse, New York, Munich)..."
              className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <select
              aria-label="Filter by Category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "All" ? "All Categories" : cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Currency"
              value={selectedCurrency}
              onChange={(e) => setSelectedCurrency(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur === "All" ? "All Currencies" : `Currency: ${cur}`}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort openings"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "featured" | "salary")}
              className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
            >
              <option value="featured">Sort: Featured Mandates</option>
              <option value="salary">Sort: Highest Package</option>
            </select>
          </div>
        </div>

        {/* Country Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 mr-1">
              <Filter className="w-3.5 h-3.5" />
              Country:
            </span>
            {COUNTRIES.map((country) => {
              const active = selectedCountry === country;
              return (
                <button
                  key={country}
                  type="button"
                  onClick={() => setSelectedCountry(country)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1E3A8A] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {country !== "All" && (
                    <CountryFlagBadge country={country} className="w-4 h-3" />
                  )}
                  {country}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setPostModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#1E3A8A] hover:bg-blue-50 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Employer: Post Mandate
          </button>
        </div>
      </div>

      {/* Result Count */}
      <div className="flex items-center justify-between text-sm text-slate-600">
        <p>
          Showing <strong className="text-slate-900">{filteredJobs.length}</strong> verified international positions
        </p>
        {(selectedCountry !== "All" ||
          selectedCategory !== "All" ||
          selectedCurrency !== "All" ||
          searchQuery) && (
          <button
            type="button"
            onClick={() => {
              setSelectedCountry("All");
              setSelectedCategory("All");
              setSelectedCurrency("All");
              setSearchQuery("");
            }}
            className="text-xs font-bold text-[#D92D20] hover:underline cursor-pointer"
          >
            Reset All Filters
          </button>
        )}
      </div>

      {/* Job Cards */}
      {filteredJobs.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center">
          <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900">
            No matching positions found
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Try clearing a filter or contact our New York mobility desk for upcoming mandates.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredJobs.map((job) => {
            const expanded = expandedJobId === job.id;
            return (
              <div
                key={job.id}
                className="rounded-2xl bg-white border border-slate-200 p-6 shadow-2xs hover:shadow-md hover:border-blue-200 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="inline-flex items-center gap-2">
                      <CountryFlagBadge country={job.country} />
                      <span className="text-xs font-bold text-slate-700">
                        {job.country}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-xs font-medium text-slate-500">
                        {job.vacancies} Vacancies
                      </span>
                    </div>
                    <span className="rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-[11px] font-bold text-[#1E3A8A]">
                      {job.category}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 leading-snug">
                    {job.title}
                  </h3>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 mt-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>{job.employer}</span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl bg-slate-50 border border-slate-100 p-3.5 text-xs">
                    <div className="flex items-center gap-2 text-slate-700">
                      <MapPin className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                      <span>{job.city}, {job.country}</span>
                    </div>
                    <div className="flex items-center gap-2 font-bold text-emerald-700">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{job.salaryDisplay}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600 sm:col-span-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                      <span>
                        {job.contractType} • Exp: {job.experienceRequired}
                      </span>
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="font-bold text-slate-900 mb-1.5">
                          Employer Benefits
                        </p>
                        <ul className="space-y-1 text-slate-600 list-disc pl-4">
                          {job.benefits.map((b) => (
                            <li key={b}>{b}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 mb-1.5">
                          Key Requirements
                        </p>
                        <ul className="space-y-1 text-slate-600 list-disc pl-4">
                          {job.requirements.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedJobId(expanded ? null : job.id)
                    }
                    className="text-xs font-bold text-slate-600 hover:text-[#1E3A8A] cursor-pointer"
                  >
                    {expanded ? "Hide Eligibility & Benefits" : "View Eligibility & Benefits"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveJob(job)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#17307A] transition-colors cursor-pointer"
                  >
                    Apply Now
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Candidate Apply Modal */}
      <ApplyModal job={activeJob} onClose={() => setActiveJob(null)} />

      {/* Employer Mandate Modal */}
      {postModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-[#1E3A8A] px-6 py-4 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Post Global Employer Mandate</h3>
              <button
                type="button"
                onClick={() => setPostModalOpen(false)}
                className="rounded-lg p-1 text-blue-100 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateJob} className="p-6 space-y-4">
              {postError && (
                <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-[#D92D20]">
                  {postError}
                </p>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Job Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Principal Systems Engineer"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Employer / Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={newEmployer}
                  onChange={(e) => setNewEmployer(e.target.value)}
                  placeholder="e.g. Apex Meridian Corp."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Country
                  </label>
                  <select
                    value={newCountry}
                    onChange={(e) => setNewCountry(e.target.value as CountryCode)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {COUNTRIES.filter((c) => c !== "All").map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="e.g. New York, NY"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as JobCategory)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {CATEGORIES.filter((c) => c !== "All").map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Currency
                  </label>
                  <select
                    value={newCurrency}
                    onChange={(e) =>
                      setNewCurrency(e.target.value as JobPosting["currency"])
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {CURRENCIES.filter((c) => c !== "All").map((cur) => (
                      <option key={cur} value={cur}>
                        {cur}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Salary Package Display *
                </label>
                <input
                  type="text"
                  required
                  value={newSalary}
                  onChange={(e) => setNewSalary(e.target.value)}
                  placeholder="e.g. $120,000 - $145,000 / yr"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPostModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={postingJob}
                  className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-bold text-white hover:bg-[#17307A] disabled:opacity-60"
                >
                  {postingJob ? "Publishing..." : "Publish Mandate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
