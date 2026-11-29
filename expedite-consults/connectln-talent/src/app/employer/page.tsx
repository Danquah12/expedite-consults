"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Users,
  PlusCircle,
  CheckCircle2,
  ShieldCheck,
  BarChart3,
  DollarSign,
  Clock,
  MapPin,
  Save,
} from "lucide-react";
import {
  APPLICATION_STAGES,
  formatUsd,
  formatUsdRange,
  type ApplicationStage,
  type CandidateApplication,
  type Job,
  type WorkMode,
} from "@/lib/types";

export default function EmployerConsolePage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"pipeline" | "post" | "roles">("pipeline");

  // Pipeline Filters
  const [filterJobId, setFilterJobId] = useState("all");
  const [filterStage, setFilterStage] = useState("all");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");

  // Post New Job State
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [department, setDepartment] = useState("Engineering");
  const [location, setLocation] = useState("San Francisco, CA");
  const [workMode, setWorkMode] = useState<WorkMode>("Hybrid");
  const [experienceMin, setExperienceMin] = useState("6");
  const [experienceMax, setExperienceMax] = useState("10");
  const [salaryMinUsd, setSalaryMinUsd] = useState("175000");
  const [salaryMaxUsd, setSalaryMaxUsd] = useState("230000");
  const [equitySignOnAvailable, setEquitySignOnAvailable] = useState(true);
  const [urgent, setUrgent] = useState(true);
  const [skills, setSkills] = useState("");
  const [description, setDescription] = useState("");
  const [postingJob, setPostingJob] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        fetch("/api/jobs", { cache: "no-store" }),
        fetch("/api/applications", { cache: "no-store" }),
      ]);
      const jobsData = (await jobsRes.json()) as { jobs?: Job[] };
      const appsData = (await appsRes.json()) as { applications?: CandidateApplication[] };

      const loadedJobs = Array.isArray(jobsData.jobs) ? jobsData.jobs : [];
      const loadedApps = Array.isArray(appsData.applications) ? appsData.applications : [];

      setJobs(loadedJobs);
      setApplications(loadedApps);

      const drafts: Record<string, string> = {};
      for (const app of loadedApps) {
        drafts[app.id] = app.notes;
      }
      setNotesDraft(drafts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const handleStageUpdate = async (appId: string, newStage: ApplicationStage) => {
    setSavingId(appId);
    try {
      const res = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: appId,
          stage: newStage,
          notes: notesDraft[appId],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { application: CandidateApplication };
        setApplications((prev) =>
          prev.map((a) => (a.id === appId ? data.application : a))
        );
        showToast(`Moved ${data.application.candidateName} to ${newStage}`);
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNotes = async (appId: string) => {
    setSavingId(appId);
    try {
      const res = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: appId,
          notes: notesDraft[appId] ?? "",
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { application: CandidateApplication };
        setApplications((prev) =>
          prev.map((a) => (a.id === appId ? data.application : a))
        );
        showToast("Recruiter notes saved");
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostingJob(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          company,
          department,
          location,
          workMode,
          experienceMin: Number(experienceMin),
          experienceMax: Number(experienceMax),
          salaryMinUsd: Number(salaryMinUsd),
          salaryMaxUsd: Number(salaryMaxUsd),
          equitySignOnAvailable,
          urgent,
          skills,
          description,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { job: Job };
        setJobs((prev) => [data.job, ...prev]);
        setTitle("");
        setCompany("");
        setSkills("");
        setDescription("");
        setActiveTab("roles");
        showToast(`Published mandate: ${data.job.title}`);
      }
    } finally {
      setPostingJob(false);
    }
  };

  const filteredApplications = useMemo(() => {
    return applications.filter((a) => {
      if (filterJobId !== "all" && a.jobId !== filterJobId) return false;
      if (filterStage !== "all" && a.stage !== filterStage) return false;
      return true;
    });
  }, [applications, filterJobId, filterStage]);

  const stageCounts = useMemo(() => {
    const counts: Record<ApplicationStage, number> = {
      Applied: 0,
      Screening: 0,
      "Technical Interview": 0,
      Offer: 0,
      Hired: 0,
      Rejected: 0,
    };
    for (const app of applications) {
      counts[app.stage] = (counts[app.stage] || 0) + 1;
    }
    return counts;
  }, [applications]);

  const equityPackageCount = applications.filter((a) => a.equitySignOnRequested).length;

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-20">
      {/* Console Header */}
      <section className="bg-[#0A1324] text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
              EMPLOYER ATS CONSOLE
            </p>
            <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight">
              Hiring Pipeline &amp; Mandate Management
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">
              Review shortlisted profiles, advance interview stages, coordinate RSU/sign-on offers,
              and publish new roles directly to the ConnectLn Talent Advisory board.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("pipeline")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === "pipeline"
                  ? "bg-[#2B95D6] text-white"
                  : "bg-white/10 text-slate-200 hover:bg-white/15"
              }`}
            >
              <Users className="h-4 w-4" />
              Applicant Pipeline ({applications.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("post")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === "post"
                  ? "bg-[#2B95D6] text-white"
                  : "bg-white/10 text-slate-200 hover:bg-white/15"
              }`}
            >
              <PlusCircle className="h-4 w-4" />
              Post New Job
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("roles")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === "roles"
                  ? "bg-[#2B95D6] text-white"
                  : "bg-white/10 text-slate-200 hover:bg-white/15"
              }`}
            >
              <Briefcase className="h-4 w-4" />
              Active Roles ({jobs.length})
            </button>
          </div>
        </div>
      </section>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-[#0A1324] border border-[#2B95D6]/50 px-4 py-3 text-sm font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* Funnel KPIs + Analytics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Mandates
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[#0A1324]">{jobs.length}</p>
            <p className="mt-1 text-xs text-slate-500">Across US &amp; global hubs</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Applicants
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[#0A1324]">{applications.length}</p>
            <p className="mt-1 text-xs text-emerald-600 font-semibold">
              {stageCounts["Technical Interview"] + stageCounts.Offer} in Tech / Offer
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Offers &amp; Hires
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[#0284C7]">
              {stageCounts.Offer + stageCounts.Hired}
            </p>
            <p className="mt-1 text-xs text-slate-500">Active closing stage</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              RSU / Sign-On Packages
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[#0A1324]">{equityPackageCount}</p>
            <p className="mt-1 text-xs text-slate-500">Equity &amp; relocation advisory</p>
          </div>
        </div>

        {/* Hiring Funnel Analytics Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#0284C7]" />
              <h2 className="text-sm font-bold text-[#0F172A]">
                Live Hiring Funnel Distribution
              </h2>
            </div>
            <span className="text-xs text-slate-500">Real-time ATS stage breakdown</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            {APPLICATION_STAGES.map((stage) => {
              const count = stageCounts[stage];
              const pct =
                applications.length > 0 ? Math.round((count / applications.length) * 100) : 0;
              return (
                <div
                  key={stage}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                    <span className="truncate">{stage}</span>
                    <span>{count}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        stage === "Rejected"
                          ? "bg-red-400"
                          : stage === "Offer" || stage === "Hired"
                            ? "bg-emerald-500"
                            : "bg-[#2B95D6]"
                      }`}
                      style={{ width: `${Math.max(pct, count > 0 ? 15 : 0)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">{pct}% of pipeline</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* TAB 1: Applicant Pipeline */}
        {activeTab === "pipeline" && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={filterJobId}
                  onChange={(e) => setFilterJobId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#2B95D6] focus:outline-none"
                >
                  <option value="all">All Job Mandates ({jobs.length})</option>
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} — {j.company}
                    </option>
                  ))}
                </select>

                <select
                  value={filterStage}
                  onChange={(e) => setFilterStage(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#2B95D6] focus:outline-none"
                >
                  <option value="all">All ATS Stages</option>
                  {APPLICATION_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Showing {filteredApplications.length} applicants
              </span>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                Loading ATS applicants...
              </div>
            ) : filteredApplications.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                No candidates match the selected role or pipeline stage filter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredApplications.map((app) => (
                  <div
                    key={app.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-lg font-bold text-[#0F172A]">
                            {app.candidateName}
                          </h3>
                          <span className="text-xs font-medium text-slate-500">
                            {app.candidateEmail} · {app.candidatePhone}
                          </span>
                          {app.equitySignOnRequested && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              <ShieldCheck className="h-3 w-3" /> RSU &amp; Sign-On Requested
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-[#0284C7]">
                          {app.jobTitle} · <span className="text-slate-600">{app.company}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label className="text-xs font-bold text-slate-500">Stage:</label>
                        <select
                          value={app.stage}
                          disabled={savingId === app.id}
                          onChange={(e) =>
                            void handleStageUpdate(app.id, e.target.value as ApplicationStage)
                          }
                          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0F172A] focus:border-[#2B95D6] focus:outline-none"
                        >
                          {APPLICATION_STAGES.map((stage) => (
                            <option key={stage} value={stage}>
                              {stage}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {app.currentCity}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                        {app.experienceYears} Yrs Exp
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <DollarSign className="h-3.5 w-3.5 text-[#0284C7]" />
                        Current: {formatUsd(app.currentCompUsd)} → Target:{" "}
                        {formatUsd(app.expectedCompUsd)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        Availability:{" "}
                        {app.noticePeriodDays === 0 ? "Immediate" : `${app.noticePeriodDays} Days`}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">{app.resumeSummary}</p>

                    <div className="flex flex-wrap gap-1.5">
                      {app.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-slate-50 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                      <input
                        type="text"
                        value={notesDraft[app.id] ?? app.notes}
                        onChange={(e) =>
                          setNotesDraft((prev) => ({ ...prev, [app.id]: e.target.value }))
                        }
                        placeholder="Add panel feedback or RSU / sign-on package notes..."
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-700 focus:border-[#2B95D6] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={savingId === app.id}
                        onClick={() => void handleSaveNotes(app.id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E293B] cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" />
                        Save Note
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Post New Job */}
        {activeTab === "post" && (
          <form
            onSubmit={handleCreateJob}
            className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs space-y-5 max-w-3xl"
          >
            <div>
              <h2 className="text-xl font-bold text-[#0F172A]">Publish New Hiring Mandate</h2>
              <p className="text-sm text-slate-600 mt-1">
                New openings go live immediately on the ConnectLn Job Board and Featured preview.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Role Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Principal Platform Engineer"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hiring Company *
                </label>
                <input
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. FinFlow Global"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none"
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Executive">Executive</option>
                  <option value="Product">Product</option>
                  <option value="Data & AI">Data &amp; AI</option>
                  <option value="Infrastructure">Infrastructure</option>
                  <option value="Security">Security</option>
                  <option value="People & Compliance">People &amp; Compliance</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Location
                </label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#2B95D6] focus:outline-none"
                >
                  <option value="San Francisco, CA">San Francisco, CA</option>
                  <option value="New York, NY">New York, NY</option>
                  <option value="Austin, TX">Austin, TX</option>
                  <option value="Seattle, WA">Seattle, WA</option>
                  <option value="Boston, MA">Boston, MA</option>
                  <option value="London, UK">London, UK</option>
                  <option value="Remote (US/Global)">Remote (US/Global)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Work Mode
                </label>
                <select
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-[#2B95D6] focus:outline-none"
                >
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                  <option value="Onsite">Onsite</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Min Exp (Yrs)
                </label>
                <input
                  type="number"
                  value={experienceMin}
                  onChange={(e) => setExperienceMin(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Max Exp (Yrs)
                </label>
                <input
                  type="number"
                  value={experienceMax}
                  onChange={(e) => setExperienceMax(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Min Base (USD)
                </label>
                <input
                  type="number"
                  step={5000}
                  value={salaryMinUsd}
                  onChange={(e) => setSalaryMinUsd(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Max Base (USD)
                </label>
                <input
                  type="number"
                  step={5000}
                  value={salaryMaxUsd}
                  onChange={(e) => setSalaryMaxUsd(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Required Skills (comma separated)
              </label>
              <input
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="Go, Kubernetes, Distributed Systems, PostgreSQL"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Role Overview &amp; Mandate Scope *
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe technical architecture, leadership span, reporting line, and key milestones..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={equitySignOnAvailable}
                  onChange={(e) => setEquitySignOnAvailable(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#2B95D6]"
                />
                Include RSU Equity &amp; Sign-On Package
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={urgent}
                  onChange={(e) => setUrgent(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#2B95D6]"
                />
                Mark as Priority Mandate
              </label>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={postingJob}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2B95D6] px-6 py-3 text-sm font-bold text-white hover:bg-[#0284C7] disabled:opacity-60 cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" />
                {postingJob ? "Publishing Mandate..." : "Publish Role to Job Board"}
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: Active Roles Directory */}
        {activeTab === "roles" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {jobs.map((job) => {
              const count = applications.filter((a) => a.jobId === job.id).length;
              return (
                <div
                  key={job.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex items-start justify-between gap-4"
                >
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7]">
                      {job.department} · {job.workMode}
                    </span>
                    <h3 className="text-base font-bold text-[#0F172A] mt-1">{job.title}</h3>
                    <p className="text-xs font-semibold text-slate-600">
                      {job.company} · {job.location} · {formatUsdRange(job.salaryMinUsd, job.salaryMaxUsd)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterJobId(job.id);
                      setActiveTab("pipeline");
                    }}
                    className="shrink-0 rounded-lg bg-slate-100 hover:bg-sky-50 hover:text-[#0284C7] px-3 py-2 text-xs font-bold text-[#0F172A] transition-colors cursor-pointer"
                  >
                    {count} Applicants →
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
