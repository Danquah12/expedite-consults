"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Search,
  Globe,
  CheckSquare,
  AlertTriangle,
  Link2Off,
  ArrowRight,
  X,
  Shield,
} from "lucide-react";
import type { ConnectLnDatabase } from "@/lib/types";

interface AskModalProps {
  open: boolean;
  onClose: () => void;
  db: ConnectLnDatabase | null;
}

const QUICK_QUERIES = [
  { label: "Sites below 100% uptime", query: "uptime" },
  { label: "Broken links audit", query: "broken" },
  { label: "Highest latency (>100ms)", query: "slow" },
  { label: "Expiring SSL & domains", query: "ssl" },
  { label: "Urgent open tasks", query: "urgent" },
];

export default function AskModal({ open, onClose, db }: AskModalProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery("");
    }
  }, [open]);

  const answerSummary = useMemo(() => {
    if (!db) return null;
    const q = query.trim().toLowerCase();

    const sub100Sites = db.sites.filter((s) => s.uptime24h < 100);
    const brokenLinkSites = db.sites.filter((s) => s.brokenLinksCount > 0);
    const slowSites = [...db.sites].filter((s) => s.latencyMs > 100).sort((a, b) => b.latencyMs - a.latencyMs);
    const urgentTasks = db.tasks.filter((t) => t.status !== "Done" && (t.priority === "Urgent" || t.priority === "High"));
    const disabledAutoRenew = db.domains.filter((d) => !d.autoRenew);

    if (!q) {
      return {
        headline: `Monitoring ${db.sites.length} ConnectLn properties & ${db.domains.length} domains`,
        bullets: [
          `${db.sites.length - sub100Sites.length}/${db.sites.length} sites holding 100% 24h uptime; ${sub100Sites.length} edge services above 99.8%.`,
          `${brokenLinkSites.reduce((acc, s) => acc + s.brokenLinksCount, 0)} broken links detected (${brokenLinkSites.map((s) => s.url).join(", ") || "none"}).`,
          `${urgentTasks.length} high/urgent operational tasks pending across ConnectLn Ecosystem projects.`,
        ],
      };
    }

    if (q.includes("uptime") || q.includes("down") || q.includes("99")) {
      return {
        headline: `${sub100Sites.length} sites below 100% 24h uptime`,
        bullets: sub100Sites.length
          ? sub100Sites.map(
              (s) => `${s.url} — 24h: ${s.uptime24h}%, 30d: ${s.uptime30d}%, Latency: ${s.latencyMs} ms`
            )
          : [`All ${db.sites.length} ConnectLn sites are holding 100% 24h uptime.`],
      };
    }

    if (q.includes("broken") || q.includes("404") || q.includes("link")) {
      return {
        headline: `${brokenLinkSites.length} site(s) have broken links`,
        bullets: brokenLinkSites.flatMap((s) =>
          s.brokenLinks.map((bl) => `${s.url}${bl.path} (${bl.statusCode} on ${bl.sourcePage})`)
        ),
      };
    }

    if (q.includes("slow") || q.includes("latency") || q.includes("speed") || q.includes("ms")) {
      return {
        headline: `${slowSites.length} sites above 100 ms latency`,
        bullets: slowSites.slice(0, 5).map(
          (s) => `${s.url} — ${s.latencyMs} ms (Lighthouse Speed ${s.speedScore})`
        ),
      };
    }

    if (q.includes("ssl") || q.includes("domain") || q.includes("renew")) {
      const soonestSsl = [...db.sites]
        .filter((s) => s.url.startsWith("https://"))
        .sort((a, b) => (a.sslDaysLeft ?? a.sslDaysRemaining) - (b.sslDaysLeft ?? b.sslDaysRemaining))
        .slice(0, 3);
      return {
        headline: `SSL & Domain Renewal Watch`,
        bullets: [
          ...soonestSsl.map(
            (s) => `${s.url} — SSL expires in ${s.sslDaysLeft ?? s.sslDaysRemaining} days (${s.sslIssuer})`
          ),
          ...disabledAutoRenew.map((d) => `Domain ${d.domain} has Auto-Renew OFF (expires ${d.expiresAt})`),
        ],
      };
    }

    if (q.includes("task") || q.includes("urgent") || q.includes("todo")) {
      return {
        headline: `${urgentTasks.length} urgent/high priority tasks`,
        bullets: urgentTasks.map((t) => `[${t.priority}] ${t.title} — ${t.assignee} (${t.status})`),
      };
    }

    return null;
  }, [db, query]);

  const matchedSites = useMemo(() => {
    if (!db) return [];
    const q = query.trim().toLowerCase();
    if (!q) return db.sites.slice(0, 5);
    return db.sites.filter(
      (s) =>
        s.url.toLowerCase().includes(q) ||
        s.sublabel.toLowerCase().includes(q) ||
        s.projectTag.toLowerCase().includes(q) ||
        s.sslIssuer.toLowerCase().includes(q)
    );
  }, [db, query]);

  const matchedTasks = useMemo(() => {
    if (!db) return [];
    const q = query.trim().toLowerCase();
    if (!q) return db.tasks.filter((t) => t.status !== "Done").slice(0, 3);
    return db.tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.project.toLowerCase().includes(q) ||
        t.priority.toLowerCase().includes(q)
    );
  }, [db, query]);

  const matchedDomains = useMemo(() => {
    if (!db) return [];
    const q = query.trim().toLowerCase();
    if (!q) return db.domains.slice(0, 3);
    return db.domains.filter(
      (d) =>
        d.domain.toLowerCase().includes(q) ||
        d.registrar.toLowerCase().includes(q) ||
        d.dnsHost.toLowerCase().includes(q)
    );
  }, [db, query]);

  if (!open) return null;

  const navigate = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-16 sm:pt-24 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#262E3F] bg-[#11151F] shadow-2xl shadow-black/80"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-[#1D2330] px-4 py-3.5">
          <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask ConnectLn Pulse AI about sites, broken links, SSL, tasks, or domains..."
            className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-[#1D2330] hover:text-zinc-200"
            aria-label="Close Ask modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Prompts */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#1D2330] bg-[#0A0D13]/60 px-4 py-2.5">
          {QUICK_QUERIES.map((chip) => (
            <button
              key={chip.query}
              type="button"
              onClick={() => setQuery(chip.query)}
              className="rounded-full border border-[#262E3F] bg-[#11151F] px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:border-emerald-500/40 hover:text-white"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="max-h-[60vh] space-y-4 overflow-y-auto p-4">
          {answerSummary && (
            <div className="rounded-xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/5 via-cyan-500/5 to-transparent p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{answerSummary.headline}</span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {answerSummary.bullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-zinc-300">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Sites matches */}
          {matchedSites.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Monitored Sites
                </span>
                <button
                  type="button"
                  onClick={() => navigate("/sites")}
                  className="text-[11px] text-emerald-400 hover:underline"
                >
                  View all {db?.sites.length} sites →
                </button>
              </div>
              <div className="space-y-1">
                {matchedSites.slice(0, 6).map((site) => (
                  <button
                    key={site.id}
                    type="button"
                    onClick={() => navigate(`/sites?q=${encodeURIComponent(site.url)}`)}
                    className="flex w-full items-center justify-between rounded-lg border border-transparent px-3 py-2 text-left transition-colors hover:border-[#262E3F] hover:bg-[#161B28]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Globe className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-zinc-100">{site.url}</p>
                        <p className="truncate text-[11px] text-zinc-500">{site.sublabel}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {site.brokenLinksCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-medium text-red-400">
                          <Link2Off className="h-2.5 w-2.5" />
                          {site.brokenLinksCount} broken
                        </span>
                      )}
                      {site.uptime24h < 100 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-400">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          {site.uptime24h}%
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                        {site.latencyMs} ms
                      </span>
                      <ArrowRight className="h-3 w-3 text-zinc-600" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tasks matches */}
          {matchedTasks.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Tasks
                </span>
                <button
                  type="button"
                  onClick={() => navigate("/tasks")}
                  className="text-[11px] text-emerald-400 hover:underline"
                >
                  Open My tasks →
                </button>
              </div>
              <div className="space-y-1">
                {matchedTasks.slice(0, 4).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => navigate("/tasks")}
                    className="flex w-full items-center justify-between rounded-lg border border-transparent px-3 py-2 text-left transition-colors hover:border-[#262E3F] hover:bg-[#161B28]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckSquare className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span className="truncate text-xs text-zinc-200">{task.title}</span>
                    </div>
                    <span className="shrink-0 rounded border border-[#262E3F] bg-[#0A0D13] px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                      {task.priority}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Domains matches */}
          {matchedDomains.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Domains
                </span>
              </div>
              <div className="space-y-1">
                {matchedDomains.slice(0, 4).map((dom) => (
                  <button
                    key={dom.id}
                    type="button"
                    onClick={() => navigate("/sites#domains")}
                    className="flex w-full items-center justify-between rounded-lg border border-transparent px-3 py-2 text-left transition-colors hover:border-[#262E3F] hover:bg-[#161B28]"
                  >
                    <div className="flex items-center gap-2.5">
                      <Shield className="h-3.5 w-3.5 text-cyan-400" />
                      <span className="text-xs font-medium text-zinc-200">{dom.domain}</span>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-400">
                      {dom.registrar} · {dom.daysRemaining}d
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedSites.length === 0 && matchedTasks.length === 0 && matchedDomains.length === 0 && !answerSummary && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Search className="h-6 w-6 text-zinc-600" />
              <p className="mt-2 text-xs text-zinc-400">No telemetry or tasks matched &ldquo;{query}&rdquo;.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#1D2330] bg-[#0A0D13] px-4 py-2 text-[11px] text-zinc-500">
          <span>Tip: Press Esc to close</span>
          <span>ConnectLn Pulse Live Telemetry Index</span>
        </div>
      </div>
    </div>
  );
}
