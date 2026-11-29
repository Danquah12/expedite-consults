"use client";

import React, { useState } from "react";
import { Send, Calendar, Tag, CheckCircle2 } from "lucide-react";
import type { DailyLogEntry } from "@/lib/types";

interface LogTodayViewProps {
  initialLogs: DailyLogEntry[];
  siteUrls: string[];
}

export default function LogTodayView({ initialLogs, siteUrls }: LogTodayViewProps) {
  const [logs, setLogs] = useState<DailyLogEntry[]>(initialLogs);
  const [author, setAuthor] = useState("Marcus Vance");
  const [category, setCategory] = useState<DailyLogEntry["category"]>("Ship");
  const [project, setProject] = useState(siteUrls[0] ?? "pulse.connectln.app");
  const [summary, setSummary] = useState("");
  const [impactMetric, setImpactMetric] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author, category, project, summary, impactMetric }),
      });
      if (res.ok) {
        const data = (await res.json()) as { logs: DailyLogEntry[] };
        setLogs(data.logs);
        setSummary("");
        setImpactMetric("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const categoryColor = (cat: DailyLogEntry["category"]) => {
    switch (cat) {
      case "Ship":
        return "border-emerald-500/25 bg-emerald-500/10 text-emerald-400";
      case "Fix":
        return "border-amber-500/25 bg-amber-500/10 text-amber-400";
      case "Infra":
        return "border-purple-500/25 bg-purple-500/10 text-purple-400";
      default:
        return "border-sky-500/25 bg-sky-500/10 text-sky-400";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-50">Log today</h1>
        <p className="mt-1 text-xs text-zinc-400">
          Daily shipping journal across deployments, bug fixes, infrastructure tuning, and client updates.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[#1D2330] bg-[#11151F] p-5 space-y-4 h-fit"
        >
          <h2 className="text-sm font-semibold text-zinc-100">New Daily Entry</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Author</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DailyLogEntry["category"])}
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
              >
                <option value="Ship">Ship</option>
                <option value="Fix">Fix</option>
                <option value="Infra">Infra</option>
                <option value="Client">Client</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">Site / Project</label>
            <select
              value={project}
              onChange={(e) => setProject(e.target.value)}
              className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
            >
              {siteUrls.map((url) => (
                <option key={url} value={url}>
                  {url}
                </option>
              ))}
              <option value="ConnectLn Ecosystem">ConnectLn Ecosystem</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">What shipped or changed?</label>
            <textarea
              required
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g. Fixed 404 link on /careers/legacy-openings and re-ran Lighthouse crawl..."
              className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/40 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">Impact Metric (optional)</label>
            <input
              type="text"
              value={impactMetric}
              onChange={(e) => setImpactMetric(e.target.value)}
              placeholder="e.g. Speed 74 -> 93, 0 broken links"
              className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? "Posting..." : "Post Daily Log"}
          </button>
        </form>

        {/* Feed */}
        <div className="lg:col-span-2 space-y-3">
          {logs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl border border-[#1D2330] bg-[#11151F] p-4 transition-colors hover:border-[#262E3F]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${categoryColor(
                      log.category
                    )}`}
                  >
                    {log.category}
                  </span>
                  <span className="text-xs font-semibold text-zinc-100">{log.project}</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span className="font-mono">{log.date}</span>
                  </span>
                  <span>by {log.author}</span>
                </div>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-zinc-300">{log.summary}</p>

              {log.impactMetric && (
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#262E3F] bg-[#0A0D13] px-2.5 py-1 text-[11px] font-medium text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" />
                  <Tag className="h-3 w-3 text-zinc-500" />
                  <span>{log.impactMetric}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
