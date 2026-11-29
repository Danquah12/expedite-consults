"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, LockKeyhole, ShieldAlert } from "lucide-react";
import { evaluateAssessment, SECURITY_CONTROLS } from "@/lib/assessment-engine";
import { useConsultationModal } from "./ConsultationContext";
import { ExecutiveSummaryCard } from "./ExecutiveSummaryCard";

export function HeroButtons() {
  const { openModal } = useConsultationModal();

  return (
    <div className="mt-8 flex flex-wrap items-center gap-4">
      <button
        type="button"
        onClick={() => openModal()}
        className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] px-6 py-3.5 text-sm font-semibold text-[#07101E] shadow-[0_0_28px_rgba(56,189,248,0.28)] transition-all hover:bg-[#5cd0fb] hover:translate-y-[-1px] cursor-pointer"
      >
        Book a free consultation
        <ArrowRight className="h-4 w-4" />
      </button>
      <Link
        href="/services"
        className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.03] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-[#38BDF8]/60 hover:bg-white/[0.08]"
      >
        Explore our services
      </Link>
    </div>
  );
}

export function ConsultationTriggerButton({
  label = "Speak with a security architect",
  serviceFocus,
  variant = "primary",
}: {
  label?: string;
  serviceFocus?: string;
  variant?: "primary" | "outline";
}) {
  const { openModal } = useConsultationModal();

  if (variant === "outline") {
    return (
      <button
        type="button"
        onClick={() => openModal({ serviceFocus })}
        className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8] cursor-pointer"
      >
        {label}
        <ArrowRight className="h-4 w-4" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => openModal({ serviceFocus })}
      className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] px-6 py-3 text-sm font-semibold text-[#07101E] transition-colors hover:bg-[#5cd0fb] cursor-pointer"
    >
      {label}
      <ArrowRight className="h-4 w-4" />
    </button>
  );
}

const TEASER_CONTROL_IDS = [
  "admin_vpn",
  "mfa_email",
  "dmarc_spf",
  "immutable_backups",
];

export function PostureTeaserSection() {
  const [controls, setControls] = useState<Record<string, boolean>>({
    admin_vpn: false,
    mfa_email: false,
    dmarc_spf: false,
    immutable_backups: true,
    vapt_annual: true,
    privacy_consent: false,
    cicd_sast: true,
    edr_logging: true,
  });

  const teaserControls = useMemo(
    () => SECURITY_CONTROLS.filter((c) => TEASER_CONTROL_IDS.includes(c.id)),
    []
  );

  const preview = useMemo(
    () => evaluateAssessment(controls, "Your Organization (Live Preview)"),
    [controls]
  );

  function toggleControl(id: string) {
    setControls((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section className="bg-[#F8FAFC] py-20 border-y border-slate-200/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          {/* Left: Interactive toggles */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#0284C7]">
                INTERACTIVE POSTURE CHECK
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#07101E] sm:text-4xl">
                How exposed is your business today?
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Toggle your current security controls below to preview how
                ConnectLn Shield scores risk and prioritizes urgent fixes before
                a SOC 2 audit or attacker finds them.
              </p>
            </div>

            <div className="space-y-3">
              {teaserControls.map((ctrl) => {
                const enabled = Boolean(controls[ctrl.id]);
                return (
                  <button
                    key={ctrl.id}
                    type="button"
                    onClick={() => toggleControl(ctrl.id)}
                    className={`w-full flex items-start justify-between gap-4 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                      enabled
                        ? "border-emerald-200 bg-white shadow-sm"
                        : "border-slate-200 bg-white/80 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          enabled
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300 bg-slate-50 text-transparent"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#07101E]">
                          {ctrl.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {ctrl.description}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                        enabled
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {enabled ? "Active" : "Missing"}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                href="/services#assessment"
                className="inline-flex items-center gap-2 rounded-full bg-[#0A192F] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#13294B]"
              >
                Launch full 8-control SOC 2 &amp; GDPR/CCPA Assessment
                <ArrowRight className="h-4 w-4 text-[#38BDF8]" />
              </Link>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <LockKeyhole className="h-3.5 w-3.5 text-slate-400" />
                Saveable executive report included
              </span>
            </div>
          </div>

          {/* Right: Live updating Executive Summary */}
          <div className="lg:col-span-6">
            <div className="relative">
              <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <ShieldAlert className="h-4 w-4 text-[#0284C7]" />
                  Live risk simulation
                </span>
                <span className="font-mono">
                  Posture Score: <strong className="text-[#07101E]">{preview.score}%</strong>
                </span>
              </div>
              <ExecutiveSummaryCard
                findings={preview.findings.slice(0, 5)}
                statusLabel={preview.statusBadge}
                nextStep={preview.nextStep}
                score={preview.score}
                caption="Updates live as you toggle controls. Run the full 8-control assessment on Services to save your report."
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
