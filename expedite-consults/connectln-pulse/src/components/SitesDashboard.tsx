"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  RefreshCw,
  Plus,
  Search,
  ExternalLink,
  Lock,
  ChevronDown,
  ChevronRight,
  Link2Off,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Activity,
  Globe,
  X,
  Sparkles,
  Server,
  ShieldAlert,
} from "lucide-react";
import type { DomainRecord, SiteMonitor } from "@/lib/types";

interface SitesDashboardProps {
  initialSites: SiteMonitor[];
  initialDomains: DomainRecord[];
  initialLastCheckAt: string;
}

function formatUptime(value: number): string {
  return Number.isInteger(value) ? `${value}%` : `${value.toFixed(2)}%`;
}

function getScoreBadgeClasses(score: number): string {
  if (score >= 90) {
    return "border-emerald-500/25 bg-emerald-500/10 text-emerald-400";
  }
  if (score >= 70) {
    return "border-amber-500/25 bg-amber-500/10 text-amber-400";
  }
  return "border-red-500/30 bg-red-500/10 text-red-400";
}

function formatTimeOnly(iso?: string | null): string {
  if (!iso) return "Not yet";
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "Just now";
  }
}

function LatencySparkline({ values, highLatency }: { values: number[]; highLatency: boolean }) {
  const safeValues = values.length > 1 ? values : [values[0] ?? 50, values[0] ?? 50];
  const min = Math.min(...safeValues);
  const max = Math.max(...safeValues);
  const range = Math.max(1, max - min);
  const width = 140;
  const height = 36;
  const points = safeValues
    .map((val, idx) => {
      const x = (idx / (safeValues.length - 1)) * width;
      const y = height - 4 - ((val - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const strokeColor = highLatency ? "#F59E0B" : "#10B981";

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      {safeValues.map((val, idx) => {
        const x = (idx / (safeValues.length - 1)) * width;
        const y = height - 4 - ((val - min) / range) * (height - 8);
        return (
          <circle
            key={idx}
            cx={x}
            cy={y}
            r={idx === safeValues.length - 1 ? 3 : 1.75}
            fill={idx === safeValues.length - 1 ? strokeColor : "#11151F"}
            stroke={strokeColor}
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
}

export default function SitesDashboard({
  initialSites,
  initialDomains,
  initialLastCheckAt,
}: SitesDashboardProps) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [sites, setSites] = useState<SiteMonitor[]>(initialSites);
  const [domains, setDomains] = useState<DomainRecord[]>(initialDomains);
  const [lastCheckAt, setLastCheckAt] = useState<string>(initialLastCheckAt);
  const [search, setSearch] = useState(initialQuery);
  const [filterMode, setFilterMode] = useState<"all" | "healthy" | "issues">("all");
  const [expandedSiteId, setExpandedSiteId] = useState<string | null>(null);
  const [expandedDomainId, setExpandedDomainId] = useState<string | null>(null);
  const [checkingAll, setCheckingAll] = useState(false);
  const [checkingSiteId, setCheckingSiteId] = useState<string | null>(null);
  const [checkingAllDomains, setCheckingAllDomains] = useState(false);
  const [checkingDomainId, setCheckingDomainId] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<{ message: string; isError?: boolean } | null>(null);

  // Add Site Modal state
  const [addSiteOpen, setAddSiteOpen] = useState(false);
  const [newSiteUrl, setNewSiteUrl] = useState("");
  const [newSiteSublabel, setNewSiteSublabel] = useState("");
  const [newSiteProject, setNewSiteProject] = useState("");
  const [newSiteSsl, setNewSiteSsl] = useState("Google Trust Services");
  const [submittingSite, setSubmittingSite] = useState(false);

  // Add Domain Modal state
  const [addDomainOpen, setAddDomainOpen] = useState(false);
  const [newDomainName, setNewDomainName] = useState("");
  const [newDomainRegistrar, setNewDomainRegistrar] = useState("Cloudflare");
  const [newDomainDns, setNewDomainDns] = useState("Cloudflare DNS");
  const [newDomainExpires, setNewDomainExpires] = useState("2027-08-15");
  const [newDomainAutoRenew, setNewDomainAutoRenew] = useState(true);
  const [submittingDomain, setSubmittingDomain] = useState(false);

  useEffect(() => {
    if (initialQuery) {
      setSearch(initialQuery);
    }
  }, [initialQuery]);

  const showToast = (message: string, isError = false) => {
    setStatusToast({ message, isError });
    setTimeout(() => setStatusToast(null), 3600);
  };

  const stats = useMemo(() => {
    const upCount = sites.filter((s) => s.status === "up").length;
    const downCount = sites.filter((s) => s.status === "down").length;
    const liveCount = sites.filter((s) => s.checkSource === "LIVE_CHECK").length;
    const brokenTotal = sites.reduce((acc, s) => acc + s.brokenLinksCount, 0);
    const activeLatencies = sites.filter((s) => s.latencyMs > 0);
    const avgLatency = activeLatencies.length
      ? Math.round(
          activeLatencies.reduce((acc, s) => acc + s.latencyMs, 0) / activeLatencies.length
        )
      : 0;
    return { upCount, downCount, liveCount, brokenTotal, avgLatency };
  }, [sites]);

  const filteredSites = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sites.filter((site) => {
      const matchesSearch =
        !q ||
        site.url.toLowerCase().includes(q) ||
        site.sublabel.toLowerCase().includes(q) ||
        site.projectTag.toLowerCase().includes(q) ||
        site.sslIssuer.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (filterMode === "healthy") {
        return site.status === "up" && site.uptime24h >= 99 && site.brokenLinksCount === 0;
      }
      if (filterMode === "issues") {
        return (
          site.status !== "up" ||
          site.uptime24h < 99 ||
          site.brokenLinksCount > 0 ||
          site.latencyMs > 800
        );
      }
      return true;
    });
  }, [sites, search, filterMode]);

  const handleCheckAll = async () => {
    setCheckingAll(true);
    try {
      const res = await fetch("/api/sites/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          sites: SiteMonitor[];
          lastGlobalCheckAt: string;
          checkedCount: number;
        };
        setSites(data.sites);
        setLastCheckAt(data.lastGlobalCheckAt);
        showToast(`Live check complete across ${data.checkedCount} sites.`);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Live check failed.", true);
      }
    } finally {
      setCheckingAll(false);
    }
  };

  const handleCheckSingle = async (siteId: string, url: string) => {
    setCheckingSiteId(siteId);
    try {
      const res = await fetch("/api/sites/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          sites: SiteMonitor[];
          lastGlobalCheckAt: string;
        };
        setSites(data.sites);
        setLastCheckAt(data.lastGlobalCheckAt);
        showToast(`Live check refreshed for ${url}`);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || `Live check failed for ${url}`, true);
      }
    } finally {
      setCheckingSiteId(null);
    }
  };

  const handleRefreshAllDomains = async () => {
    setCheckingAllDomains(true);
    try {
      const res = await fetch("/api/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "refresh" }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          domains: DomainRecord[];
          checkedCount: number;
        };
        setDomains(data.domains);
        showToast(`Live DNS & SSL check completed for ${data.checkedCount} domains.`);
      } else {
        showToast("Domain live check failed.", true);
      }
    } finally {
      setCheckingAllDomains(false);
    }
  };

  const handleRefreshSingleDomain = async (dom: DomainRecord) => {
    setCheckingDomainId(dom.id);
    try {
      const res = await fetch("/api/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "refresh", id: dom.id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { domains: DomainRecord[] };
        setDomains(data.domains);
        setExpandedDomainId(dom.id);
        showToast(`Verified DNS & TLS records for ${dom.domain}.`);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || `Failed to inspect ${dom.domain}`, true);
      }
    } finally {
      setCheckingDomainId(null);
    }
  };

  const handleAddSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSiteUrl.trim()) return;
    setSubmittingSite(true);
    try {
      const res = await fetch("/api/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: newSiteUrl,
          sublabel: newSiteSublabel,
          projectTag: newSiteProject,
          sslIssuer: newSiteSsl,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { sites: SiteMonitor[]; site: SiteMonitor };
        setSites(data.sites);
        setNewSiteUrl("");
        setNewSiteSublabel("");
        setNewSiteProject("");
        setAddSiteOpen(false);
        showToast(`Added ${data.site.url} with initial live check.`);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Unable to add site URL.", true);
      }
    } finally {
      setSubmittingSite(false);
    }
  };

  const handleDeleteSite = async (site: SiteMonitor) => {
    const res = await fetch(`/api/sites?id=${encodeURIComponent(site.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as { sites: SiteMonitor[] };
      setSites(data.sites);
      if (expandedSiteId === site.id) setExpandedSiteId(null);
      showToast(`Removed ${site.url} from monitoring.`);
    }
  };

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomainName.trim()) return;
    setSubmittingDomain(true);
    try {
      const res = await fetch("/api/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: newDomainName,
          registrar: newDomainRegistrar,
          dnsHost: newDomainDns,
          expiresAt: newDomainExpires,
          autoRenew: newDomainAutoRenew,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { domains: DomainRecord[]; domain: DomainRecord };
        setDomains(data.domains);
        setNewDomainName("");
        setAddDomainOpen(false);
        showToast(`Registered ${data.domain.domain} with live DNS & SSL verification.`);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Invalid domain name.", true);
      }
    } finally {
      setSubmittingDomain(false);
    }
  };

  const handleToggleAutoRenew = async (dom: DomainRecord) => {
    const nextValue = !dom.autoRenew;
    setDomains((prev) =>
      prev.map((item) => (item.id === dom.id ? { ...item, autoRenew: nextValue } : item))
    );
    const res = await fetch("/api/domains", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: dom.id, autoRenew: nextValue }),
    });
    if (res.ok) {
      const data = (await res.json()) as { domains: DomainRecord[] };
      setDomains(data.domains);
      showToast(`${dom.domain} Auto-Renew ${nextValue ? "enabled" : "disabled"}.`);
    }
  };

  const formattedLastCheck = useMemo(() => formatTimeOnly(lastCheckAt), [lastCheckAt]);

  return (
    <div className="space-y-8">
      {/* Toast Notification */}
      {statusToast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border bg-[#11151F] px-4 py-2.5 text-xs font-medium shadow-2xl ${
            statusToast.isError
              ? "border-red-500/40 text-red-300"
              : "border-emerald-500/30 text-emerald-300"
          }`}
        >
          {statusToast.isError ? (
            <ShieldAlert className="h-4 w-4 text-red-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          )}
          <span>{statusToast.message}</span>
        </div>
      )}

      {/* Top Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50">Sites</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {stats.upCount} Up
            </span>
            {stats.downCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-medium text-red-400">
                {stats.downCount} Offline
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
              {stats.liveCount}/{sites.length} LIVE CHECK
            </span>
            {stats.brokenTotal > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-medium text-red-400">
                {stats.brokenTotal} broken links
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Real HTTP probes, TLS/SSL certificate inspection, and DNS telemetry · Avg latency{" "}
            <span className="font-mono text-zinc-200 tabular-nums">{stats.avgLatency} ms</span> · Last
            checked <span className="font-mono text-zinc-300">{formattedLastCheck}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCheckAll}
            disabled={checkingAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262E3F] bg-[#11151F] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-emerald-500/40 hover:bg-[#161B28] hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-emerald-400 ${checkingAll ? "animate-spin" : ""}`} />
            <span>{checkingAll ? "Checking..." : "Run Live Check"}</span>
          </button>

          <button
            type="button"
            onClick={() => setAddSiteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Site</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#1D2330] bg-[#11151F] p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by URL, project tag, or SSL issuer..."
            className="w-full rounded-lg border border-[#1D2330] bg-[#0A0D13] py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#334155] focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              aria-label="Clear filter"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "all", label: `All (${sites.length})` },
              {
                id: "healthy",
                label: `Healthy (${sites.filter((s) => s.status === "up" && s.uptime24h >= 99 && s.brokenLinksCount === 0).length})`,
              },
              {
                id: "issues",
                label: `Attention (${sites.filter((s) => s.status !== "up" || s.uptime24h < 99 || s.brokenLinksCount > 0 || s.latencyMs > 800).length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                filterMode === tab.id
                  ? "bg-[#1A2130] text-zinc-100 border border-[#2B3548]"
                  : "text-zinc-400 hover:text-zinc-200 border border-transparent"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sites Monitoring Table */}
      <div className="overflow-hidden rounded-xl border border-[#1D2330] bg-[#11151F]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#1D2330] bg-[#0D1119] text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                <th className="py-3 pl-4 pr-2 w-8" />
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Site</th>
                <th className="px-3 py-3 text-right">Latency</th>
                <th className="px-3 py-3 text-right">24h Uptime</th>
                <th className="px-3 py-3">SSL / TLS</th>
                <th className="px-3 py-3">Telemetry &amp; Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D2330] text-[13px]">
              {filteredSites.map((site) => {
                const isExpanded = expandedSiteId === site.id;
                const isLow24h = site.uptime24h < 99;
                const isHighLatency = site.latencyMs > 800;
                const isLive = site.checkSource === "LIVE_CHECK";
                const isHttpOnly = site.url.startsWith("http://");
                const sslDays = site.sslDaysLeft ?? site.sslDaysRemaining;
                const hrefUrl = site.url.startsWith("http") ? site.url : `https://${site.url}`;

                return (
                  <React.Fragment key={site.id}>
                    <tr
                      onClick={() => setExpandedSiteId(isExpanded ? null : site.id)}
                      className={`cursor-pointer transition-colors ${
                        isExpanded ? "bg-[#161B28]" : "hover:bg-[#141925]"
                      }`}
                    >
                      {/* Expand Chevron */}
                      <td className="py-3.5 pl-4 pr-2 text-zinc-500">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-zinc-300" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </td>

                      {/* Status Pill + HTTP Code */}
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              site.status === "up"
                                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400"
                                : site.status === "degraded"
                                ? "border-amber-500/25 bg-amber-500/10 text-amber-400"
                                : "border-red-500/30 bg-red-500/10 text-red-400"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                site.status === "up"
                                  ? "bg-emerald-400"
                                  : site.status === "degraded"
                                  ? "bg-amber-400"
                                  : "bg-red-400"
                              }`}
                            />
                            {site.status === "up"
                              ? "Up"
                              : site.status === "degraded"
                              ? "Degraded"
                              : "Offline"}
                          </span>

                          {typeof site.httpStatus === "number" && (
                            <span
                              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                                site.httpStatus < 400
                                  ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-300"
                                  : site.httpStatus < 500
                                  ? "border-amber-500/25 bg-amber-500/10 text-amber-300"
                                  : "border-red-500/30 bg-red-500/10 text-red-300"
                              }`}
                            >
                              HTTP {site.httpStatus}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Site URL & Sublabel */}
                      <td className="px-3 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-zinc-100">{site.url}</span>
                          <a
                            href={hrefUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-zinc-500 hover:text-zinc-200"
                            aria-label={`Open ${site.url}`}
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide ${
                              isLive
                                ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
                                : "border-[#262E3F] bg-[#0A0D13] text-zinc-500"
                            }`}
                          >
                            {isLive ? "LIVE CHECK" : "SEED"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {site.sublabel} · <span className="text-zinc-400">{site.projectTag}</span>
                          {site.lastError ? (
                            <span className="ml-1.5 text-red-400">· {site.lastError}</span>
                          ) : null}
                        </p>
                      </td>

                      {/* Latency */}
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono text-xs tabular-nums">
                        <span
                          className={
                            site.status === "down"
                              ? "text-red-400 font-medium"
                              : isHighLatency
                              ? "rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-400"
                              : site.latencyMs <= 150
                              ? "text-emerald-400 font-medium"
                              : "text-zinc-200"
                          }
                        >
                          {site.latencyMs} ms
                        </span>
                      </td>

                      {/* 24h Uptime */}
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono text-xs tabular-nums">
                        <span
                          className={
                            isLow24h
                              ? "inline-flex items-center rounded-md border border-red-500/30 bg-red-500/10 px-2 py-0.5 font-semibold text-red-400"
                              : "font-medium text-emerald-400"
                          }
                        >
                          {formatUptime(site.uptime24h)}
                        </span>
                      </td>

                      {/* SSL */}
                      <td className="whitespace-nowrap px-3 py-3.5 text-xs text-zinc-300">
                        {isHttpOnly ? (
                          <span className="text-zinc-500">Plain HTTP (Local)</span>
                        ) : sslDays !== null && sslDays > 0 ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Lock
                              className={`h-3 w-3 ${
                                sslDays < 30 ? "text-amber-400" : "text-emerald-400/80"
                              }`}
                            />
                            <span>
                              in {sslDays} days ·{" "}
                              <span className="text-zinc-400">{site.sslIssuer}</span>
                            </span>
                          </span>
                        ) : (
                          <span className="text-zinc-500">{site.sslIssuer}</span>
                        )}
                      </td>

                      {/* Lighthouse & Live Check Action */}
                      <td className="px-3 py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${getScoreBadgeClasses(
                                site.speedScore
                              )}`}
                            >
                              Speed {site.speedScore}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${getScoreBadgeClasses(
                                site.seoScore
                              )}`}
                            >
                              SEO {site.seoScore}
                            </span>
                            {site.brokenLinksCount > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-red-500/35 bg-red-500/15 px-2 py-0.5 text-[11px] font-medium text-red-400">
                                <Link2Off className="h-3 w-3" />
                                {site.brokenLinksCount} broken
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCheckSingle(site.id, site.url);
                            }}
                            disabled={checkingSiteId === site.id}
                            className="inline-flex items-center gap-1 rounded-md border border-[#262E3F] bg-[#0D1119] px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:border-emerald-500/40 hover:text-white disabled:opacity-60"
                          >
                            <RefreshCw
                              className={`h-3 w-3 text-emerald-400 ${
                                checkingSiteId === site.id ? "animate-spin" : ""
                              }`}
                            />
                            <span>{checkingSiteId === site.id ? "Checking..." : "Run Live Check"}</span>
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Expandable Row Audit Drawer */}
                    {isExpanded && (
                      <tr className="bg-[#0D1119]">
                        <td colSpan={7} className="border-t border-[#1D2330] px-6 py-5">
                          <div className="grid gap-6 lg:grid-cols-3">
                            {/* Latency History */}
                            <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-4">
                              <div className="flex items-center justify-between">
                                <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                                  <Activity className="h-3.5 w-3.5 text-emerald-400" />
                                  Recent Probe Latency
                                </span>
                                <span className="font-mono text-xs text-zinc-400 tabular-nums">
                                  Now: {site.latencyMs} ms
                                </span>
                              </div>
                              <div className="mt-3 flex items-center justify-between gap-4">
                                <LatencySparkline
                                  values={site.latencyHistory}
                                  highLatency={isHighLatency}
                                />
                                <div className="text-right font-mono text-[11px] text-zinc-500">
                                  <div>Min: {Math.min(...site.latencyHistory)} ms</div>
                                  <div>Max: {Math.max(...site.latencyHistory)} ms</div>
                                </div>
                              </div>
                              <p className="mt-3 text-[11px] text-zinc-500">
                                Last probed: {formatTimeOnly(site.lastCheckedAt)} ·{" "}
                                {site.sslValidTo ? `TLS valid to ${site.sslValidTo}` : site.sslIssuer}
                              </p>
                            </div>

                            {/* Broken Links & Audit */}
                            <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-4">
                              <div className="flex items-center justify-between">
                                <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                                  {site.brokenLinksCount > 0 || site.status === "down" ? (
                                    <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
                                  ) : (
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                                  )}
                                  HTTP Probe &amp; Link Crawl
                                </span>
                                <span className="font-mono text-[11px] text-zinc-400">
                                  {typeof site.httpStatus === "number"
                                    ? `HTTP ${site.httpStatus}`
                                    : site.status === "down"
                                    ? "OFFLINE"
                                    : "SEED"}
                                </span>
                              </div>

                              {site.lastError && (
                                <p className="mt-2.5 rounded-lg border border-red-500/20 bg-red-500/5 px-2.5 py-1.5 text-xs text-red-300">
                                  {site.lastError}
                                </p>
                              )}

                              {site.brokenLinks.length > 0 ? (
                                <ul className="mt-2.5 space-y-1.5">
                                  {site.brokenLinks.map((bl, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-center justify-between rounded-lg border border-red-500/20 bg-red-500/5 px-2.5 py-1.5 text-xs"
                                    >
                                      <span className="font-mono text-red-300">{bl.path}</span>
                                      <span className="text-[11px] text-zinc-400">
                                        {bl.statusCode} on{" "}
                                        <span className="font-mono text-zinc-300">
                                          {bl.sourcePage}
                                        </span>
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="mt-3 text-xs text-zinc-400">
                                  0 broken internal links flagged. 30d Uptime: {formatUptime(site.uptime30d)}.
                                </p>
                              )}
                            </div>

                            {/* Recommendations + Actions */}
                            <div className="flex flex-col justify-between rounded-xl border border-[#1D2330] bg-[#11151F] p-4">
                              <div>
                                <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                                  Recommendations &amp; Controls
                                </span>
                                <ul className="mt-2.5 space-y-1.5">
                                  {site.recommendations.map((rec, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-2 text-xs text-zinc-300"
                                    >
                                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                                      <span>{rec}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#1D2330] pt-3">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCheckSingle(site.id, site.url);
                                  }}
                                  disabled={checkingSiteId === site.id}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#262E3F] bg-[#161B28] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-emerald-500/40 hover:text-white"
                                >
                                  <RefreshCw
                                    className={`h-3 w-3 text-emerald-400 ${
                                      checkingSiteId === site.id ? "animate-spin" : ""
                                    }`}
                                  />
                                  Run Live Check
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteSite(site);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-red-500/25 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/20"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Remove
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}

              {filteredSites.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-zinc-500">
                    No monitored sites match your current search or filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Domains Table Section */}
      <section id="domains" className="space-y-4 pt-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-zinc-50">Domains, DNS &amp; TLS</h2>
            <p className="text-xs text-zinc-400">
              Live A, MX, and NS DNS record verification alongside real TLS certificate inspection.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefreshAllDomains}
              disabled={checkingAllDomains}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#262E3F] bg-[#11151F] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-emerald-500/40 hover:bg-[#161B28] hover:text-white disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-emerald-400 ${checkingAllDomains ? "animate-spin" : ""}`}
              />
              <span>{checkingAllDomains ? "Inspecting DNS & SSL..." : "Run Live Check"}</span>
            </button>

            <button
              type="button"
              onClick={() => setAddDomainOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#262E3F] bg-[#11151F] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#374151] hover:bg-[#161B28] hover:text-white"
            >
              <Plus className="h-3.5 w-3.5 text-emerald-400" />
              <span>Add Domain</span>
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#1D2330] bg-[#11151F]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#1D2330] bg-[#0D1119] text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <th className="py-3 pl-4 pr-2 w-8" />
                  <th className="px-3 py-3">Domain</th>
                  <th className="px-3 py-3">Live TLS / SSL</th>
                  <th className="px-3 py-3">DNS Records (A / MX / NS)</th>
                  <th className="px-3 py-3">Expires</th>
                  <th className="px-3 py-3 text-right">Auto-Renew &amp; Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2330] text-[13px]">
                {domains.map((dom) => {
                  const isDomExpanded = expandedDomainId === dom.id;
                  const isDomLive = dom.checkSource === "LIVE_CHECK";
                  const aCount = dom.aRecords?.length ?? 0;
                  const mxCount = dom.mxRecords?.length ?? 0;
                  const nsCount = dom.nsRecords?.length ?? 0;

                  return (
                    <React.Fragment key={dom.id}>
                      <tr
                        onClick={() => setExpandedDomainId(isDomExpanded ? null : dom.id)}
                        className={`cursor-pointer transition-colors ${
                          isDomExpanded ? "bg-[#161B28]" : "hover:bg-[#141925]"
                        }`}
                      >
                        <td className="py-3.5 pl-4 pr-2 text-zinc-500">
                          {isDomExpanded ? (
                            <ChevronDown className="h-4 w-4 text-zinc-300" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-2">
                            <Globe className="h-3.5 w-3.5 text-zinc-500" />
                            <span className="font-medium text-zinc-100">{dom.domain}</span>
                            <span
                              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                isDomLive
                                  ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
                                  : "border-[#262E3F] bg-[#0A0D13] text-zinc-500"
                              }`}
                            >
                              {isDomLive ? "LIVE CHECK" : "SEED"}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {dom.registrar} · {dom.dnsHost}
                            {dom.lastVerifiedAt ? ` · Checked ${formatTimeOnly(dom.lastVerifiedAt)}` : ""}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3.5 text-xs text-zinc-300">
                          {typeof dom.sslDaysLeft === "number" ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Lock
                                className={`h-3 w-3 ${
                                  dom.sslDaysLeft < 30 ? "text-amber-400" : "text-emerald-400"
                                }`}
                              />
                              <span>
                                {dom.sslDaysLeft}d ·{" "}
                                <span className="text-zinc-400">{dom.sslIssuer || "Verified"}</span>
                              </span>
                            </span>
                          ) : (
                            <span className="text-zinc-500">
                              {dom.sslIssuer || "Click Run Live Check"}
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          {aCount > 0 || mxCount > 0 || nsCount > 0 ? (
                            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                              <span className="rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-emerald-300">
                                A:{aCount}
                              </span>
                              <span className="rounded border border-sky-500/25 bg-sky-500/10 px-1.5 py-0.5 text-sky-300">
                                MX:{mxCount}
                              </span>
                              <span className="rounded border border-purple-500/25 bg-purple-500/10 px-1.5 py-0.5 text-purple-300">
                                NS:{nsCount}
                              </span>
                              {dom.aRecords?.[0] && (
                                <span className="text-zinc-400">{dom.aRecords[0]}</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-zinc-500">Pending live DNS lookup</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs text-zinc-300 tabular-nums">
                          in {dom.daysRemaining}d{" "}
                          <span className="text-zinc-500">({dom.expiresAt})</span>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleAutoRenew(dom);
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                                dom.autoRenew
                                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                                  : "border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  dom.autoRenew ? "bg-emerald-400" : "bg-amber-400"
                                }`}
                              />
                              {dom.autoRenew ? "Enabled" : "Off"}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRefreshSingleDomain(dom);
                              }}
                              disabled={checkingDomainId === dom.id}
                              className="inline-flex items-center gap-1 rounded-md border border-[#262E3F] bg-[#0D1119] px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-emerald-500/40 hover:text-white disabled:opacity-60"
                            >
                              <RefreshCw
                                className={`h-3 w-3 text-emerald-400 ${
                                  checkingDomainId === dom.id ? "animate-spin" : ""
                                }`}
                              />
                              <span>{checkingDomainId === dom.id ? "Checking..." : "Run Live Check"}</span>
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isDomExpanded && (
                        <tr className="bg-[#0D1119]">
                          <td colSpan={6} className="border-t border-[#1D2330] px-6 py-4">
                            <div className="grid gap-4 md:grid-cols-3">
                              <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-3.5">
                                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                                  <Server className="h-3.5 w-3.5" />
                                  A Records (IPv4)
                                </p>
                                {dom.aRecords && dom.aRecords.length > 0 ? (
                                  <ul className="mt-2 space-y-1 font-mono text-[11px] text-zinc-300">
                                    {dom.aRecords.map((ip) => (
                                      <li key={ip}>{ip}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="mt-2 text-xs text-zinc-500">
                                    No A records resolved yet. Run Live Check to inspect.
                                  </p>
                                )}
                              </div>

                              <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-3.5">
                                <p className="text-xs font-semibold text-sky-300">MX Records (Mail)</p>
                                {dom.mxRecords && dom.mxRecords.length > 0 ? (
                                  <ul className="mt-2 space-y-1 font-mono text-[11px] text-zinc-300">
                                    {dom.mxRecords.map((mx) => (
                                      <li key={mx} className="truncate">
                                        {mx}
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="mt-2 text-xs text-zinc-500">
                                    No MX records resolved or check pending.
                                  </p>
                                )}
                              </div>

                              <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-3.5">
                                <p className="text-xs font-semibold text-purple-300">
                                  NS Records &amp; TLS Expiry
                                </p>
                                {dom.nsRecords && dom.nsRecords.length > 0 ? (
                                  <ul className="mt-2 space-y-1 font-mono text-[11px] text-zinc-300">
                                    {dom.nsRecords.map((ns) => (
                                      <li key={ns} className="truncate">
                                        {ns}
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="mt-2 text-xs text-zinc-500">
                                    No NS records resolved yet.
                                  </p>
                                )}
                                {dom.sslValidTo && (
                                  <p className="mt-2.5 border-t border-[#1D2330] pt-2 text-[11px] text-zinc-400">
                                    TLS valid until <span className="font-mono text-zinc-200">{dom.sslValidTo}</span> ({dom.sslIssuer})
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Add Site Modal */}
      {addSiteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setAddSiteOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#262E3F] bg-[#11151F] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1D2330] pb-3">
              <h3 className="text-sm font-semibold text-zinc-100">Add Site Monitor</h3>
              <button
                type="button"
                onClick={() => setAddSiteOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-[#1D2330] hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSite} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Endpoint URL (HTTPS or localhost:3011–3025)
                </label>
                <input
                  type="text"
                  required
                  value={newSiteUrl}
                  onChange={(e) => setNewSiteUrl(e.target.value)}
                  placeholder="https://vercel.com"
                  className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Service Sublabel
                </label>
                <input
                  type="text"
                  value={newSiteSublabel}
                  onChange={(e) => setNewSiteSublabel(e.target.value)}
                  placeholder="Production Web Endpoint"
                  className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-300">
                    Project Tag
                  </label>
                  <input
                    type="text"
                    value={newSiteProject}
                    onChange={(e) => setNewSiteProject(e.target.value)}
                    placeholder="ConnectLn Core"
                    className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-300">
                    Fallback SSL Label
                  </label>
                  <select
                    value={newSiteSsl}
                    onChange={(e) => setNewSiteSsl(e.target.value)}
                    className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                  >
                    <option value="Google Trust Services">Google Trust Services</option>
                    <option value="Let's Encrypt">Let&apos;s Encrypt</option>
                    <option value="Cloudflare Trust">Cloudflare Trust</option>
                    <option value="DigiCert Inc">DigiCert Inc</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddSiteOpen(false)}
                  className="rounded-lg border border-[#262E3F] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-[#161B28]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingSite}
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  {submittingSite ? "Probing & Adding..." : "Probe & Start Monitoring"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Domain Modal */}
      {addDomainOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setAddDomainOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#262E3F] bg-[#11151F] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1D2330] pb-3">
              <h3 className="text-sm font-semibold text-zinc-100">Add Domain Record</h3>
              <button
                type="button"
                onClick={() => setAddDomainOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-[#1D2330] hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddDomain} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Root Domain
                </label>
                <input
                  type="text"
                  required
                  value={newDomainName}
                  onChange={(e) => setNewDomainName(e.target.value)}
                  placeholder="stripe.com"
                  className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-300">
                    Registrar
                  </label>
                  <input
                    type="text"
                    value={newDomainRegistrar}
                    onChange={(e) => setNewDomainRegistrar(e.target.value)}
                    className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-300">
                    DNS Host
                  </label>
                  <input
                    type="text"
                    value={newDomainDns}
                    onChange={(e) => setNewDomainDns(e.target.value)}
                    className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-300">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={newDomainExpires}
                    onChange={(e) => setNewDomainExpires(e.target.value)}
                    className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                  />
                </div>
                <label className="mt-5 flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDomainAutoRenew}
                    onChange={(e) => setNewDomainAutoRenew(e.target.checked)}
                    className="h-4 w-4 rounded border-[#262E3F] bg-[#0A0D13] accent-emerald-500"
                  />
                  Auto-Renew Enabled
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddDomainOpen(false)}
                  className="rounded-lg border border-[#262E3F] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-[#161B28]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingDomain}
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  {submittingDomain ? "Inspecting & Saving..." : "Inspect & Save Domain"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
