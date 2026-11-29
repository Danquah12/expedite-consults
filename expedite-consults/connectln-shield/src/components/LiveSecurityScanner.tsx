"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  LiveScanResponse,
  ScanFindingStatus,
  ScanGrade,
  ThreatsFeedResponse,
} from "@/lib/types";
import { useConsultationModal } from "./ConsultationContext";

const QUICK_TEST_DOMAINS = ["cloudflare.com", "github.com", "stripe.com"] as const;

function getGradeBadgeStyle(grade: ScanGrade): string {
  if (grade === "A+" || grade === "A") {
    return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
  }
  if (grade === "B") {
    return "border-[#38BDF8]/40 bg-[#38BDF8]/15 text-[#38BDF8]";
  }
  if (grade === "C") {
    return "border-amber-500/40 bg-amber-500/15 text-amber-300";
  }
  return "border-rose-500/40 bg-rose-500/15 text-rose-300";
}

function getScoreStrokeColor(score: number): string {
  if (score >= 85) return "#34D399";
  if (score >= 70) return "#38BDF8";
  if (score >= 50) return "#FBBF24";
  return "#FB7185";
}

function FindingStatusBadge({ status }: { status: ScanFindingStatus }) {
  if (status === "pass") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        Pass
      </span>
    );
  }
  if (status === "warn") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-amber-300">
        <AlertTriangle className="h-3 w-3" />
        Warn
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-rose-300">
      <XCircle className="h-3 w-3" />
      Fail
    </span>
  );
}

function ScoreGauge({ score, grade }: { score: number; grade: ScanGrade }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const strokeColor = getScoreStrokeColor(clamped);

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="8"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-2xl font-bold text-white leading-none">
          {score}
        </span>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
          / 100 · {grade}
        </span>
      </div>
    </div>
  );
}

function formatShortDate(isoOrDate: string | null): string {
  if (!isoOrDate) return "N/A";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function LiveSecurityScanner() {
  const { openModal } = useConsultationModal();

  // Domain scanner state
  const [domainInput, setDomainInput] = useState("cloudflare.com");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<LiveScanResponse | null>(null);

  // CISA KEV threats state
  const [threatsLoading, setThreatsLoading] = useState(true);
  const [threatsError, setThreatsError] = useState<string | null>(null);
  const [threatsData, setThreatsData] = useState<ThreatsFeedResponse | null>(null);

  const runDomainScan = useCallback(async (targetDomain: string) => {
    const trimmed = targetDomain.trim();
    if (!trimmed) {
      setScanError("Enter a public domain name such as cloudflare.com.");
      return;
    }

    setScanning(true);
    setScanError(null);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: trimmed }),
      });

      const data = (await res.json()) as
        | LiveScanResponse
        | { ok: false; error?: string };

      if (!res.ok || !data.ok) {
        throw new Error(
          !data.ok && data.error ? data.error : "Domain scan could not be completed."
        );
      }

      setScanResult(data);
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : "Failed to run live security scan."
      );
    } finally {
      setScanning(false);
    }
  }, []);

  const loadThreatsFeed = useCallback(async () => {
    setThreatsLoading(true);
    setThreatsError(null);
    try {
      const res = await fetch("/api/threats", { cache: "no-store" });
      const data = (await res.json()) as
        | ThreatsFeedResponse
        | { ok: false; error?: string };

      if (!res.ok || !data.ok) {
        throw new Error(
          !data.ok && data.error ? data.error : "Unable to load CISA KEV threat feed."
        );
      }

      setThreatsData(data);
    } catch (err) {
      setThreatsError(
        err instanceof Error ? err.message : "Unable to reach CISA KEV feed."
      );
    } finally {
      setThreatsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadThreatsFeed();
  }, [loadThreatsFeed]);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runDomainScan(domainInput);
  }

  function handleQuickTest(domain: string) {
    setDomainInput(domain);
    void runDomainScan(domain);
  }

  return (
    <section
      id="live-scanner"
      className="bg-[#07101E] py-20 text-white bg-cyber-grid-subtle border-y border-white/10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between pb-10 border-b border-white/10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/30 bg-[#0B253B]/80 px-3 py-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BAE6FD]">
                LIVE TELEMETRY · REAL HTTPS, TLS, DNS &amp; CISA KEV FEED
              </span>
            </div>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Live Domain Security Scanner &amp; US CISA Threat Feed
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-300">
              Run an instant live inspection of any public domain’s HTTPS security
              headers, TLS certificate chain, and SPF/DMARC/MX email defenses—paired
              with the live US CISA Known Exploited Vulnerabilities (KEV) catalog.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              openModal({
                serviceFocus: "Vulnerability Assessment & Penetration Testing",
              })
            }
            className="inline-flex items-center gap-2 self-start rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-5 py-2.5 text-xs font-semibold text-[#38BDF8] transition-colors hover:bg-[#38BDF8]/20 cursor-pointer shrink-0"
          >
            Request full VAPT audit
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Main 12-col Split: Scanner (7 cols) + CISA KEV Feed (5 cols) */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT 7 COLS: LIVE DOMAIN SCANNER */}
          <div className="lg:col-span-7 space-y-6">
            {/* Input & Quick-Test Card */}
            <div className="rounded-2xl border border-white/12 bg-[#0B172A]/95 p-5 sm:p-6 shadow-xl">
              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={domainInput}
                      onChange={(e) => setDomainInput(e.target.value)}
                      placeholder="Enter public domain (e.g., cloudflare.com)"
                      aria-label="Domain to scan"
                      className="w-full rounded-xl border border-white/15 bg-[#07101E] py-3 pl-10 pr-4 font-mono text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={scanning}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#38BDF8] px-6 py-3 text-sm font-semibold text-[#07101E] shadow-[0_0_24px_rgba(56,189,248,0.22)] transition-all hover:bg-[#5cd0fb] disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    {scanning ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Scanning...
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4" />
                        Run Live Scan
                      </>
                    )}
                  </button>
                </div>

                {/* Quick-test domain buttons */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    Quick test:
                  </span>
                  {QUICK_TEST_DOMAINS.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      disabled={scanning}
                      onClick={() => handleQuickTest(sample)}
                      className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors cursor-pointer disabled:opacity-50 ${
                        scanResult?.domain === sample
                          ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                          : "border-white/15 bg-white/[0.04] text-slate-300 hover:border-[#38BDF8]/50 hover:text-white"
                      }`}
                    >
                      {sample}
                    </button>
                  ))}
                  <span className="ml-auto hidden sm:inline font-mono text-[11px] text-slate-500">
                    SSRF-guarded · Port 443 + DNS
                  </span>
                </div>
              </form>

              {scanError ? (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-sm text-rose-200">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  <span>{scanError}</span>
                </div>
              ) : null}
            </div>

            {/* Scanning Spinner State */}
            {scanning && !scanResult ? (
              <div className="rounded-2xl border border-white/12 bg-[#0B172A]/85 p-10 text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#38BDF8]" />
                <p className="mt-3 text-sm font-semibold text-white">
                  Running live HTTPS, TLS &amp; DNS inspection...
                </p>
                <p className="mt-1 font-mono text-xs text-slate-400">
                  Checking HSTS, CSP, X-Frame-Options, X.509 chain, SPF, DMARC &amp; MX
                </p>
              </div>
            ) : null}

            {/* Ready State (before first scan) */}
            {!scanning && !scanResult ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-[#0B172A]/60 p-8 text-center">
                <ShieldCheck className="mx-auto h-9 w-9 text-[#38BDF8]" />
                <h3 className="mt-3 text-base font-semibold text-white">
                  Ready for live external perimeter inspection
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
                  Click{" "}
                  <button
                    type="button"
                    onClick={() => handleQuickTest("cloudflare.com")}
                    className="font-mono text-[#38BDF8] underline underline-offset-2 cursor-pointer"
                  >
                    cloudflare.com
                  </button>
                  ,{" "}
                  <button
                    type="button"
                    onClick={() => handleQuickTest("github.com")}
                    className="font-mono text-[#38BDF8] underline underline-offset-2 cursor-pointer"
                  >
                    github.com
                  </button>
                  , or{" "}
                  <button
                    type="button"
                    onClick={() => handleQuickTest("stripe.com")}
                    className="font-mono text-[#38BDF8] underline underline-offset-2 cursor-pointer"
                  >
                    stripe.com
                  </button>{" "}
                  above — or enter your own company domain to compute a live 0–100 security grade.
                </p>
              </div>
            ) : null}

            {/* Live Scan Results */}
            {scanResult ? (
              <div className="space-y-5">
                {/* Summary Gauge Card */}
                <div className="rounded-2xl border border-white/12 bg-[#0B172A]/95 p-5 sm:p-6 shadow-xl">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-5">
                      <ScoreGauge score={scanResult.score} grade={scanResult.grade} />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#38BDF8]">
                            {scanResult.source}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold ${getGradeBadgeStyle(
                              scanResult.grade
                            )}`}
                          >
                            Grade {scanResult.grade}
                          </span>
                        </div>
                        <h3 className="mt-1 text-xl font-bold text-white font-mono">
                          {scanResult.domain}
                        </h3>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono">
                          <span>
                            HTTP:{" "}
                            <strong className="text-slate-200">
                              {scanResult.httpStatus ?? "Err"}
                            </strong>
                          </span>
                          <span>·</span>
                          <span>
                            Latency:{" "}
                            <strong className="text-slate-200">
                              {scanResult.latencyMs} ms
                            </strong>
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3 text-slate-400" />
                            {new Date(scanResult.scannedAt).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={scanning}
                      onClick={() => void runDomainScan(scanResult.domain)}
                      className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:border-[#38BDF8]/50 hover:text-white cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${scanning ? "animate-spin" : ""}`}
                      />
                      Re-scan
                    </button>
                  </div>

                  {/* 6 Security Header Status Pills */}
                  <div className="mt-6 pt-5 border-t border-white/10">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 mb-3">
                      HTTPS SECURITY HEADERS (6 CHECKS)
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {scanResult.headers.map((header) => (
                        <div
                          key={header.name}
                          className={`rounded-xl border px-3.5 py-2.5 ${
                            header.present
                              ? "border-emerald-500/25 bg-emerald-500/[0.07]"
                              : "border-rose-500/25 bg-rose-500/[0.06]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-white truncate">
                              {header.name}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                                header.present
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : "bg-rose-500/20 text-rose-300"
                              }`}
                            >
                              {header.present ? "Present" : "Missing"}
                            </span>
                          </div>
                          {header.value ? (
                            <p
                              className="mt-1 truncate font-mono text-[10px] text-slate-400"
                              title={header.value}
                            >
                              {header.value}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* TLS Certificate + DNS Email Auth Row */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* TLS Card */}
                  <div className="rounded-2xl border border-white/12 bg-[#0B172A]/95 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-[#38BDF8]" />
                        <h4 className="text-sm font-semibold text-white">
                          TLS Certificate (Port 443)
                        </h4>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                          scanResult.tls.available && scanResult.tls.authorized
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                        }`}
                      >
                        {scanResult.tls.authorized ? "Trusted" : "Issue"}
                      </span>
                    </div>

                    <dl className="space-y-2 text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">Issuer</dt>
                        <dd className="font-mono text-slate-200 text-right truncate max-w-[200px]">
                          {scanResult.tls.issuer ?? "Unavailable"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">Protocol</dt>
                        <dd className="font-mono text-slate-200">
                          {scanResult.tls.protocol ?? "N/A"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">Valid Until</dt>
                        <dd className="font-mono text-slate-200">
                          {formatShortDate(scanResult.tls.validTo)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">Days Remaining</dt>
                        <dd
                          className={`font-mono font-semibold ${
                            scanResult.tls.daysRemaining !== null &&
                            scanResult.tls.daysRemaining >= 14
                              ? "text-emerald-300"
                              : "text-amber-300"
                          }`}
                        >
                          {scanResult.tls.daysRemaining !== null
                            ? `${scanResult.tls.daysRemaining} days`
                            : "N/A"}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* DNS Email Security Card */}
                  <div className="rounded-2xl border border-white/12 bg-[#0B172A]/95 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-[#38BDF8]" />
                        <h4 className="text-sm font-semibold text-white">
                          DNS &amp; Email Auth
                        </h4>
                      </div>
                      <span className="font-mono text-[10px] uppercase text-slate-400">
                        SPF · DMARC · MX
                      </span>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">SPF (v=spf1)</span>
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                            scanResult.dns.spf.present
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {scanResult.dns.spf.present ? "Published" : "Missing"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">DMARC (_dmarc)</span>
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                            scanResult.dns.dmarc.present
                              ? scanResult.dns.dmarc.policy === "reject" ||
                                scanResult.dns.dmarc.policy === "quarantine"
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-amber-500/15 text-amber-300"
                              : "bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          {scanResult.dns.dmarc.present
                            ? `p=${scanResult.dns.dmarc.policy ?? "present"}`
                            : "Missing"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">MX Mail Hosts</span>
                        <span className="font-mono text-slate-200 truncate max-w-[180px]">
                          {scanResult.dns.mx.present
                            ? `${scanResult.dns.mx.hosts.length} (${scanResult.dns.mx.hosts[0].exchange})`
                            : "None"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Detailed Findings List */}
                <div className="rounded-2xl border border-white/12 bg-[#0B172A]/95 p-5">
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <h4 className="text-sm font-semibold text-white">
                      Detailed Findings ({scanResult.findings.length})
                    </h4>
                    <span className="font-mono text-[11px] text-slate-400">
                      Live automated diagnostics
                    </span>
                  </div>
                  <div className="mt-3 max-h-72 overflow-y-auto pr-1 space-y-2">
                    {scanResult.findings.map((finding) => (
                      <div
                        key={finding.id}
                        className="rounded-xl border border-white/8 bg-[#07101E]/85 px-3.5 py-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">
                            {finding.title}
                          </span>
                          <FindingStatusBadge status={finding.status} />
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-slate-400 break-all">
                          {finding.detail}
                        </p>
                        {finding.recommendation ? (
                          <p className="mt-1.5 text-xs text-[#BAE6FD]">
                            Fix: {finding.recommendation}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* RIGHT 5 COLS: LIVE US CISA KEV THREAT FEED */}
          <div className="lg:col-span-5">
            <div className="flex h-full flex-col rounded-2xl border border-white/12 bg-[#0B172A]/95 p-5 sm:p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-rose-400" />
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#38BDF8]">
                      CISA_KEV_LIVE
                    </span>
                  </div>
                  <h3 className="mt-1 text-lg font-bold text-white">
                    US CISA Known Exploited Vulnerabilities
                  </h3>
                  {threatsData ? (
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      Catalog v{threatsData.catalogVersion} · {threatsData.totalCount.toLocaleString()}{" "}
                      active KEVs · Updated {formatShortDate(threatsData.dateReleased)}
                    </p>
                  ) : (
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      Official CISA active exploitation advisory stream
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void loadThreatsFeed()}
                  disabled={threatsLoading}
                  aria-label="Refresh CISA KEV feed"
                  className="rounded-lg border border-white/15 bg-white/[0.04] p-2 text-slate-300 hover:border-[#38BDF8]/50 hover:text-white cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${threatsLoading ? "animate-spin" : ""}`}
                  />
                </button>
              </div>

              <div className="mt-4 flex-1">
                {threatsLoading && !threatsData ? (
                  <div className="space-y-3 py-4">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="animate-pulse rounded-xl border border-white/8 bg-[#07101E]/70 p-3.5 space-y-2"
                      >
                        <div className="h-3.5 w-1/3 rounded bg-white/10" />
                        <div className="h-3 w-4/5 rounded bg-white/10" />
                        <div className="h-2.5 w-2/3 rounded bg-white/5" />
                      </div>
                    ))}
                  </div>
                ) : null}

                {threatsError && !threatsData ? (
                  <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200 space-y-3">
                    <p>{threatsError}</p>
                    <button
                      type="button"
                      onClick={() => void loadThreatsFeed()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry CISA feed
                    </button>
                  </div>
                ) : null}

                {threatsData ? (
                  <div className="max-h-[640px] overflow-y-auto pr-1 space-y-2.5">
                    {threatsData.recentCves.map((cve) => (
                      <article
                        key={cve.cveID}
                        className="rounded-xl border border-white/10 bg-[#07101E]/90 p-3.5 transition-colors hover:border-[#38BDF8]/40"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-300">
                            {cve.cveID}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            Added {cve.dateAdded}
                          </span>
                        </div>
                        <p className="mt-2 text-xs font-semibold text-white leading-snug">
                          {cve.vendorProject} {cve.product} — {cve.vulnerabilityName}
                        </p>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400 line-clamp-3">
                          {cve.shortDescription}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-white/8 font-mono text-[10px]">
                          <span className="text-slate-400">
                            Vendor:{" "}
                            <strong className="text-slate-200">
                              {cve.vendorProject}
                            </strong>
                          </span>
                          <span className="text-amber-300">
                            BOD 22-01 Due: {cve.dueDate}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
