"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe,
  Link2Off,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import type { ConnectLnDatabase, SiteMonitor } from "@/lib/types";

interface OverviewDashboardProps {
  db: ConnectLnDatabase;
}

export default function OverviewDashboard({ db }: OverviewDashboardProps) {
  const [sites, setSites] = useState<SiteMonitor[]>(db.sites);
  const [checkingAll, setCheckingAll] = useState(false);

  const totalSites = sites.length;
  const upSites = sites.filter((s) => s.status === "up").length;
  const downSites = sites.filter((s) => s.status === "down");
  const healthySites = sites.filter(
    (s) => s.status === "up" && s.uptime24h >= 99 && s.brokenLinksCount === 0
  ).length;
  const liveCheckedSites = sites.filter((s) => s.checkSource === "LIVE_CHECK").length;
  const lowUptimeSites = sites.filter((s) => s.uptime24h < 99);
  const sub100Sites = sites.filter((s) => s.uptime24h < 100);
  const brokenLinkSites = sites.filter((s) => s.brokenLinksCount > 0);
  const httpsSites = sites.filter((s) => s.url.startsWith("https://"));
  const validSslCount = httpsSites.filter(
    (s) => (s.sslDaysLeft ?? s.sslDaysRemaining) > 0 && s.sslIssuer !== "TLS Unavailable"
  ).length;

  const activeLatencySites = sites.filter((s) => s.latencyMs > 0);
  const avgLatency = activeLatencySites.length
    ? Math.round(
        activeLatencySites.reduce((acc, s) => acc + s.latencyMs, 0) / activeLatencySites.length
      )
    : 0;
  const avgSpeed = totalSites
    ? Math.round(sites.reduce((acc, s) => acc + s.speedScore, 0) / totalSites)
    : 0;
  const fastestSite = activeLatencySites.length
    ? activeLatencySites.reduce(
        (min, s) => (s.latencyMs < min.latencyMs ? s : min),
        activeLatencySites[0]
      )
    : null;
  const slowestSite = activeLatencySites.length
    ? activeLatencySites.reduce(
        (max, s) => (s.latencyMs > max.latencyMs ? s : max),
        activeLatencySites[0]
      )
    : null;
  const openTasks = db.tasks.filter((t) => t.status !== "Done");
  const pipelineValue = db.prospects.reduce((acc, p) => acc + p.dealValueUsd, 0);

  const maxLatency = Math.max(...sites.map((s) => s.latencyMs), 100);

  const handleRunLiveCheck = async () => {
    setCheckingAll(true);
    try {
      const res = await fetch("/api/sites/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const data = (await res.json()) as { sites: SiteMonitor[] };
        setSites(data.sites);
      }
    } finally {
      setCheckingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-50">
            ConnectLn Pulse Overview
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Live HTTP, TLS &amp; DNS telemetry across {totalSites} monitored endpoints,{" "}
            {db.domains.length} domains, {db.projects.length} active builds, and outbound growth.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRunLiveCheck}
            disabled={checkingAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262E3F] bg-[#11151F] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-emerald-500/40 hover:bg-[#161B28] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-emerald-400 ${checkingAll ? "animate-spin" : ""}`} />
            <span>{checkingAll ? "Checking..." : "Run Live Check"}</span>
          </button>
          <Link
            href="/log-today"
            className="rounded-lg border border-[#262E3F] bg-[#11151F] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-[#161B28]"
          >
            + Log Today
          </Link>
          <Link
            href="/sites"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
          >
            <span>Open Sites Monitor</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Monitored Sites Up</span>
            <Globe className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-zinc-50 tabular-nums">
              {upSites}/{totalSites}
            </span>
            <span className="text-xs font-medium text-emerald-400">{healthySites} clean SLA</span>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            {liveCheckedSites}/{totalSites} live-verified · {downSites.length} offline
          </p>
        </div>

        <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Fleet Latency &amp; Speed</span>
            <Activity className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-zinc-50 tabular-nums">
              {avgLatency} ms
            </span>
            <span className="rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[11px] text-emerald-400">
              Avg Speed {avgSpeed}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            {fastestSite && slowestSite
              ? `Fastest: ${fastestSite.url} (${fastestSite.latencyMs} ms) · Slowest: ${slowestSite.url} (${slowestSite.latencyMs} ms)`
              : "No active probe latencies"}
          </p>
        </div>

        <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Open Operations Tasks</span>
            <Clock className="h-4 w-4 text-orange-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-zinc-50 tabular-nums">
              {openTasks.length}
            </span>
            <span className="text-xs font-medium text-red-400">
              {openTasks.filter((t) => t.priority === "Urgent").length} urgent
            </span>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            Includes live HTTP/TLS &amp; DNS verification tasks
          </p>
        </div>

        <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Prospecting Pipeline</span>
            <TrendingUp className="h-4 w-4 text-purple-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-zinc-50 tabular-nums">
              ${pipelineValue.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-zinc-400">
              {db.prospects.length} active deals
            </span>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            {db.campaigns.filter((c) => c.status === "Active").length} active outbound campaigns
          </p>
        </div>
      </div>

      {/* Latency Spark Chart + Incidents */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-[#1D2330] bg-[#11151F] p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Response Latency Across All {totalSites} Sites
              </h2>
              <p className="text-xs text-zinc-500">
                Live probe distribution (emerald &lt; 250ms, amber 250–800ms, red offline / &gt; 800ms)
              </p>
            </div>
            <Link href="/sites" className="text-xs font-medium text-emerald-400 hover:underline">
              Inspect table →
            </Link>
          </div>

          <div className="mt-5 space-y-2.5">
            {sites.map((site) => {
              const pct = Math.max(4, Math.round((site.latencyMs / maxLatency) * 100));
              const isDown = site.status === "down";
              const barColor =
                isDown || site.latencyMs > 800
                  ? "bg-red-500"
                  : site.latencyMs > 250
                  ? "bg-amber-400"
                  : "bg-emerald-400";

              return (
                <div key={site.id} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <div className="col-span-5 sm:col-span-5 flex items-center gap-2 min-w-0">
                    <span className="truncate font-medium text-zinc-300">{site.url}</span>
                    <span
                      className={`shrink-0 rounded border px-1 py-0.5 font-mono text-[9px] font-semibold ${
                        site.checkSource === "LIVE_CHECK"
                          ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
                          : "border-[#262E3F] bg-[#0A0D13] text-zinc-500"
                      }`}
                    >
                      {site.checkSource === "LIVE_CHECK" ? "LIVE CHECK" : "SEED"}
                    </span>
                  </div>
                  <div className="col-span-4 sm:col-span-5 h-2 rounded-full bg-[#0A0D13] overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="col-span-3 sm:col-span-2 text-right font-mono text-[11px] text-zinc-300 tabular-nums">
                    {isDown ? "OFFLINE" : `${site.latencyMs} ms`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Attention Queue */}
        <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">Priority Incidents</h2>
            <p className="text-xs text-zinc-500">Immediate triage items from live monitors</p>

            <div className="mt-4 space-y-2.5">
              {downSites.map((site) => (
                <Link
                  key={`down-${site.id}`}
                  href={`/sites?q=${encodeURIComponent(site.url)}`}
                  className="block rounded-lg border border-red-500/25 bg-red-500/5 p-3 hover:bg-red-500/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium text-zinc-100">{site.url}</span>
                    <span className="shrink-0 inline-flex items-center gap-1 rounded bg-red-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-red-400">
                      <AlertTriangle className="h-3 w-3" />
                      OFFLINE
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-400">
                    {site.lastError || "Endpoint unreachable during live check"}
                  </p>
                </Link>
              ))}

              {brokenLinkSites.map((site) => (
                <Link
                  key={`bl-${site.id}`}
                  href={`/sites?q=${encodeURIComponent(site.url)}`}
                  className="block rounded-lg border border-red-500/25 bg-red-500/5 p-3 hover:bg-red-500/10"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-100">{site.url}</span>
                    <span className="inline-flex items-center gap-1 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-medium text-red-400">
                      <Link2Off className="h-3 w-3" />
                      {site.brokenLinksCount} broken links
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-400">
                    {site.brokenLinks.map((b) => b.path).join(", ")}
                  </p>
                </Link>
              ))}

              {(lowUptimeSites.length > 0 ? lowUptimeSites : sub100Sites).map((site) => (
                <Link
                  key={`up-${site.id}`}
                  href={`/sites?q=${encodeURIComponent(site.url)}`}
                  className="block rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 hover:bg-amber-500/10"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-100">{site.url}</span>
                    <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-400">
                      <AlertTriangle className="h-3 w-3" />
                      {site.uptime24h}%
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-400">
                    30d Uptime: {site.uptime30d}% · Latency {site.latencyMs} ms
                  </p>
                </Link>
              ))}

              {downSites.length === 0 &&
                brokenLinkSites.length === 0 &&
                sub100Sites.length === 0 && (
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-300">
                    All {totalSites} monitored endpoints nominal. Run Live Check to refresh telemetry.
                  </div>
                )}
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-[#1D2330] bg-[#0A0D13] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-zinc-300">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                HTTPS TLS Certificates Valid
              </span>
              <span className="font-mono font-semibold text-emerald-400">
                {validSslCount}/{httpsSites.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Open Tasks + Daily Logs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-100">Active Tasks</h2>
            <Link href="/tasks" className="text-xs font-medium text-emerald-400 hover:underline">
              Manage tasks →
            </Link>
          </div>
          <div className="mt-3 divide-y divide-[#1D2330]">
            {openTasks.slice(0, 4).map((task) => (
              <div key={task.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-zinc-200">{task.title}</p>
                  <p className="text-[11px] text-zinc-500">
                    {task.project} · {task.assignee} · Due {task.dueDate}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                    task.priority === "Urgent"
                      ? "border-red-500/30 bg-red-500/10 text-red-400"
                      : task.priority === "High"
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                      : "border-[#262E3F] bg-[#0A0D13] text-zinc-400"
                  }`}
                >
                  {task.priority}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-100">Latest Shipping Logs</h2>
            <Link href="/log-today" className="text-xs font-medium text-emerald-400 hover:underline">
              Add entry →
            </Link>
          </div>
          <div className="mt-3 divide-y divide-[#1D2330]">
            {db.logs.slice(0, 4).map((log) => (
              <div key={log.id} className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    {log.project}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">{log.date}</span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">{log.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
