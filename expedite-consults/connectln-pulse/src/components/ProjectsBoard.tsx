"use client";

import React, { useState } from "react";
import { Plus, ExternalLink, Layers, CheckCircle2, Clock, AlertCircle, X } from "lucide-react";
import type { ProjectStage, StudioProject } from "@/lib/types";

interface ProjectsBoardProps {
  initialProjects: StudioProject[];
}

const STAGES: ProjectStage[] = ["Discovery", "Building", "QA & Audit", "Live"];

export default function ProjectsBoard({ initialProjects }: ProjectsBoardProps) {
  const [projects, setProjects] = useState<StudioProject[]>(initialProjects);
  const [stageFilter, setStageFilter] = useState<ProjectStage | "All">("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [client, setClient] = useState("");
  const [domainUrl, setDomainUrl] = useState("");
  const [summary, setSummary] = useState("");

  const filtered =
    stageFilter === "All" ? projects : projects.filter((p) => p.stage === stageFilter);

  const handleStageChange = async (projectId: string, stage: ProjectStage) => {
    const progress =
      stage === "Live" ? 100 : stage === "QA & Audit" ? 88 : stage === "Building" ? 65 : 30;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, stage, progress, launchReadiness: stage === "Live" ? "Ready" : p.launchReadiness }
          : p
      )
    );
    const res = await fetch("/api/state", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateProjectStage", projectId, stage, progress }),
    });
    if (res.ok) {
      const data = (await res.json()) as { projects: StudioProject[] };
      setProjects(data.projects);
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await fetch("/api/state", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "addProject",
        project: { name, client, domainUrl, summary, stage: "Discovery", progress: 25 },
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { projects: StudioProject[] };
      setProjects(data.projects);
      setName("");
      setClient("");
      setDomainUrl("");
      setSummary("");
      setModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-50">Projects</h1>
          <p className="mt-1 text-xs text-zinc-400">
            Active ConnectLn Ecosystem builds, progress velocity, and global production readiness.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          <Plus className="h-3.5 w-3.5" />
          New Project
        </button>
      </div>

      {/* Stage Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(["All", ...STAGES] as const).map((stage) => (
          <button
            key={stage}
            type="button"
            onClick={() => setStageFilter(stage)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              stageFilter === stage
                ? "border-[#2B3548] bg-[#161B28] text-zinc-50"
                : "border-transparent text-zinc-400 hover:bg-[#11151F] hover:text-zinc-200"
            }`}
          >
            {stage}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((proj) => (
          <div
            key={proj.id}
            className="flex flex-col justify-between rounded-xl border border-[#1D2330] bg-[#11151F] p-5 transition-colors hover:border-[#2B3548]"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400">
                    <Layers className="h-3 w-3 text-purple-400" />
                    {proj.client}
                  </span>
                  <h3 className="mt-1 text-sm font-semibold text-zinc-100">{proj.name}</h3>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                    proj.launchReadiness === "Ready"
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400"
                      : proj.launchReadiness === "Needs Fixes"
                      ? "border-amber-500/25 bg-amber-500/10 text-amber-400"
                      : "border-sky-500/25 bg-sky-500/10 text-sky-400"
                  }`}
                >
                  {proj.launchReadiness === "Ready" ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : proj.launchReadiness === "Needs Fixes" ? (
                    <AlertCircle className="h-3 w-3" />
                  ) : (
                    <Clock className="h-3 w-3" />
                  )}
                  {proj.launchReadiness}
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">{proj.summary}</p>
            </div>

            <div className="mt-5 space-y-3 border-t border-[#1D2330] pt-3.5">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-zinc-400">Build Progress</span>
                  <span className="font-mono font-medium text-zinc-200 tabular-nums">
                    {proj.progress}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A0D13]">
                  <div
                    className={`h-full rounded-full ${
                      proj.progress === 100 ? "bg-emerald-400" : "bg-orange-400"
                    }`}
                    style={{ width: `${proj.progress}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <a
                  href={`https://${proj.domainUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 truncate text-[11px] text-emerald-400 hover:underline"
                >
                  <span className="truncate">{proj.domainUrl}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>

                <select
                  value={proj.stage}
                  onChange={(e) => handleStageChange(proj.id, e.target.value as ProjectStage)}
                  className="rounded-md border border-[#262E3F] bg-[#0A0D13] px-2 py-1 text-[11px] text-zinc-200 focus:outline-none"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#262E3F] bg-[#11151F] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1D2330] pb-3">
              <h3 className="text-sm font-semibold text-zinc-100">Create ConnectLn Project</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-[#1D2330]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddProject} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Project name (e.g. ConnectLn Cloud Edge)"
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <input
                type="text"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="Client or business unit"
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <input
                type="text"
                value={domainUrl}
                onChange={(e) => setDomainUrl(e.target.value)}
                placeholder="Deployment URL (e.g. cloud.connectln.app)"
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Scope & launch targets..."
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#262E3F] px-3.5 py-2 text-xs text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
