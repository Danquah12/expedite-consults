"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";
import { evaluateAssessment, SECURITY_CONTROLS } from "@/lib/assessment-engine";
import { AssessmentRecord } from "@/lib/types";
import { ExecutiveSummaryCard } from "./ExecutiveSummaryCard";

const DEFAULT_CONTROLS: Record<string, boolean> = {
  admin_vpn: false,
  mfa_email: false,
  immutable_backups: true,
  dmarc_spf: false,
  vapt_annual: false,
  privacy_consent: false,
  cicd_sast: true,
  edr_logging: true,
};

export function SelfAssessmentTool() {
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [controls, setControls] = useState<Record<string, boolean>>(DEFAULT_CONTROLS);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedRecord, setSavedRecord] = useState<AssessmentRecord | null>(null);

  const liveEvaluation = useMemo(
    () =>
      evaluateAssessment(
        controls,
        organizationName || "Your Organization",
        email
      ),
    [controls, organizationName, email]
  );

  const enabledCount = useMemo(
    () => Object.values(controls).filter(Boolean).length,
    [controls]
  );

  function toggleControl(id: string) {
    setSavedRecord(null);
    setControls((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function resetPreset(mode: "baseline" | "hardened") {
    setSavedRecord(null);
    if (mode === "hardened") {
      const allTrue: Record<string, boolean> = {};
      for (const c of SECURITY_CONTROLS) allTrue[c.id] = true;
      setControls(allTrue);
    } else {
      setControls(DEFAULT_CONTROLS);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationName: organizationName.trim() || "Self-Assessment Organization",
          email: email.trim() || undefined,
          controls,
        }),
      });
      const data = (await res.json()) as {
        assessment?: AssessmentRecord;
        error?: string;
      };
      if (!res.ok || !data.assessment) {
        throw new Error(data.error || "Unable to save assessment.");
      }
      setSavedRecord(data.assessment);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save assessment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="assessment" className="bg-[#07101E] py-20 text-white bg-cyber-grid-subtle">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between pb-10 border-b border-white/10">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
              SECURITY, SOC 2 &amp; GDPR/CCPA READINESS SELF-ASSESSMENT
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Evaluate your 8 core controls in 60 seconds
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Toggle the controls active in your environment today. Your risk
              score, SOC 2 Type II, HIPAA, ISO 27001, PCI DSS &amp; CCPA/GDPR
              readiness posture, and prioritised remediation summary update
              immediately—and you can persist the report for leadership review.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => resetPreset("baseline")}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Typical startup baseline
            </button>
            <button
              type="button"
              onClick={() => resetPreset("hardened")}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-3.5 py-2 text-xs font-medium text-[#38BDF8] hover:bg-[#38BDF8]/20 cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Audit-ready target
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left 7 cols: 8 Interactive Controls + Save form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono uppercase tracking-wider">
                Controls enabled: <strong className="text-white">{enabledCount}/8</strong>
              </span>
              <span className="font-mono">
                Readiness Score:{" "}
                <strong className="text-[#38BDF8]">{liveEvaluation.score}/100</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SECURITY_CONTROLS.map((ctrl) => {
                const active = Boolean(controls[ctrl.id]);
                return (
                  <button
                    key={ctrl.id}
                    type="button"
                    onClick={() => toggleControl(ctrl.id)}
                    className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${
                      active
                        ? "border-emerald-500/40 bg-emerald-500/[0.08]"
                        : "border-white/12 bg-[#0B172A]/85 hover:border-white/25"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                          {ctrl.category}
                        </span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                            active
                              ? "border-emerald-400 bg-emerald-500 text-[#07101E]"
                              : "border-white/25 bg-[#07101E] text-transparent"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-semibold text-white leading-snug">
                        {ctrl.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                        {ctrl.description}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between pt-2 border-t border-white/10 text-[11px] font-mono">
                      <span className="text-slate-400">Weight: {ctrl.weight} pts</span>
                      <span className={active ? "text-emerald-300" : "text-amber-300"}>
                        {active ? "PASS" : `RISK: ${ctrl.missingSeverity.toUpperCase()}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Save Form */}
            <form
              onSubmit={handleSave}
              className="rounded-2xl border border-white/12 bg-[#0B172A]/90 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-white">
                  Save this posture assessment
                </h3>
                <span className="text-xs text-slate-400">
                  Persists to ConnectLn Shield assessment history
                </span>
              </div>

              {error ? (
                <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-sm text-rose-200">
                  {error}
                </div>
              ) : null}

              {savedRecord ? (
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Saved report {savedRecord.id} ({savedRecord.score}/100)
                      </p>
                      <p className="text-xs text-slate-300">
                        Organization: {savedRecord.organizationName} · Status:{" "}
                        {savedRecord.statusBadge}
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/contact#assessments"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8] hover:underline shrink-0"
                  >
                    View saved reports
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Organization name *
                  </label>
                  <input
                    type="text"
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="e.g., Horizon FinServ Corp"
                    className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Work email (optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="security@company.com"
                    className="w-full rounded-lg border border-white/15 bg-[#07101E] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-400">
                  Saved assessments appear in your advisory dashboard for review.
                </p>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] px-5 py-2.5 text-sm font-semibold text-[#07101E] hover:bg-[#5cd0fb] disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save assessment report"}
                </button>
              </div>
            </form>
          </div>

          {/* Right 5 cols: Live Executive Summary Card */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-4">
              <ExecutiveSummaryCard
                findings={liveEvaluation.findings}
                statusLabel={liveEvaluation.statusBadge}
                nextStep={liveEvaluation.nextStep}
                score={liveEvaluation.score}
                organizationName={organizationName || "Self-Assessment Preview"}
                caption="Generated dynamically from your 8 control toggles above."
              />

              <div className="rounded-xl border border-white/10 bg-[#0B172A]/80 p-4 text-xs text-slate-300 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">GDPR &amp; CCPA Privacy Readiness</span>
                  <span className="font-mono font-semibold text-white">
                    {controls.privacy_consent && controls.edr_logging ? "On Track" : "Gaps Detected"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">SOC 2 Type II / HIPAA / ISO 27001 / PCI DSS</span>
                  <span className="font-mono font-semibold text-white">
                    {enabledCount >= 6 ? "Audit Ready Baseline" : "Remediation Needed"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
