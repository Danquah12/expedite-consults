"use client";

import { useState } from "react";
import { Check, CheckCircle2, Flame, Loader2, Sparkles, X } from "lucide-react";
import {
  COACHING_PLANS,
  computePlanPricing,
  formatUsd,
  type CoachingPlan,
} from "@/lib/plans";
import type { BillingCycle, Enrollment } from "@/lib/types";

export default function PricingSection() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [selectedPlan, setSelectedPlan] = useState<CoachingPlan | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [goal, setGoal] = useState("Fat Loss & Body Transformation");
  const [startDate, setStartDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmedEnrollment, setConfirmedEnrollment] =
    useState<Enrollment | null>(null);

  const openModal = (plan: CoachingPlan) => {
    setSelectedPlan(plan);
    setConfirmedEnrollment(null);
    setErrorMsg("");
  };

  const closeModal = () => {
    setSelectedPlan(null);
    setErrorMsg("");
  };

  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          planId: selectedPlan.id,
          billingCycle,
          goal,
          startDate,
        }),
      });
      const data = (await res.json()) as {
        enrollment?: Enrollment;
        error?: string;
      };
      if (!res.ok || !data.enrollment) {
        setErrorMsg(data.error ?? "Failed to submit enrollment.");
        return;
      }
      setConfirmedEnrollment(data.enrollment);
      setName("");
      setPhone("");
      setEmail("");
    } catch {
      setErrorMsg("Network error while enrolling. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="pricing" className="bg-white py-20 text-slate-900 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-red-600 ring-1 ring-red-200">
            <Sparkles className="h-3.5 w-3.5" />
            Coaching Investments
          </span>
          <h2 className="mt-4 font-display text-4xl font-bold uppercase tracking-tight text-slate-950 sm:text-5xl">
            Choose Your <span className="text-[#DC2626]">Transformation</span>{" "}
            Tier
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Zero guesswork, transparent USD pricing, and science-backed
            accountability tailored to your schedule.
          </p>

          {/* Monthly vs Quarterly Toggle */}
          <div className="mt-8 inline-flex items-center rounded-full border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                billingCycle === "monthly"
                  ? "bg-slate-950 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("quarterly")}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
                billingCycle === "quarterly"
                  ? "bg-[#DC2626] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              Quarterly
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  billingCycle === "quarterly"
                    ? "bg-white/20 text-white"
                    : "bg-red-100 text-red-700"
                }`}
              >
                Save 15%
              </span>
            </button>
          </div>
        </div>

        {/* 3 Tier Cards */}
        <div className="mt-14 grid gap-8 lg:grid-cols-3 lg:items-stretch">
          {COACHING_PLANS.map((plan) => {
            const pricing = computePlanPricing(plan, billingCycle);
            const isPopular = Boolean(plan.popular);

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col justify-between rounded-3xl p-8 transition-transform duration-200 hover:-translate-y-1 ${
                  isPopular
                    ? "bg-[#07070A] text-white shadow-[0_28px_60px_-15px_rgba(220,38,38,0.38)] ring-2 ring-[#EF4444]"
                    : "border border-slate-200 bg-slate-50/70 text-slate-900 shadow-sm"
                }`}
              >
                {plan.badge && (
                  <div
                    className={`absolute -top-3.5 left-8 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider ${
                      isPopular
                        ? "bg-[#EF4444] text-white shadow-lg"
                        : "bg-slate-900 text-white"
                    }`}
                  >
                    {isPopular && <Flame className="h-3.5 w-3.5" />}
                    {plan.badge}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-2xl font-bold uppercase tracking-tight">
                      {plan.name}
                    </h3>
                    <span
                      className={`text-xs font-semibold ${
                        isPopular ? "text-red-400" : "text-slate-500"
                      }`}
                    >
                      {plan.turnaround}
                    </span>
                  </div>
                  <p
                    className={`mt-2 text-sm leading-relaxed ${
                      isPopular ? "text-zinc-300" : "text-slate-600"
                    }`}
                  >
                    {plan.tagline}
                  </p>

                  <div className="mt-6 flex items-baseline gap-2">
                    <span className="font-display text-5xl font-bold tracking-tight">
                      {formatUsd(pricing.effectiveMonthlyUsd)}
                    </span>
                    <span
                      className={`text-sm font-medium ${
                        isPopular ? "text-zinc-400" : "text-slate-500"
                      }`}
                    >
                      /mo
                    </span>
                  </div>

                  {billingCycle === "quarterly" ? (
                    <p
                      className={`mt-1.5 text-xs font-semibold ${
                        isPopular ? "text-red-400" : "text-red-600"
                      }`}
                    >
                      Billed {formatUsd(pricing.totalUsd)} quarterly — You save{" "}
                      {formatUsd(pricing.savingsUsd)}
                    </p>
                  ) : (
                    <p
                      className={`mt-1.5 text-xs ${
                        isPopular ? "text-zinc-400" : "text-slate-500"
                      }`}
                    >
                      Flexible month-to-month, cancel anytime
                    </p>
                  )}

                  <ul className="mt-7 space-y-3.5">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-3 text-sm"
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            isPopular
                              ? "bg-red-500/20 text-red-400"
                              : "bg-red-100 text-red-600"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                        <span
                          className={
                            isPopular ? "text-zinc-200" : "text-slate-700"
                          }
                        >
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => openModal(plan)}
                  className={`mt-8 w-full rounded-xl px-5 py-3.5 text-sm font-bold transition ${
                    isPopular
                      ? "crimson-cta-glow bg-[#DC2626] text-white hover:bg-[#EF4444]"
                      : "bg-slate-950 text-white hover:bg-[#DC2626]"
                  }`}
                >
                  Enroll Now in {plan.name}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Enroll Now Modal */}
      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="enroll-modal-title"
        >
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-[#0D0D12] p-6 text-white shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close enrollment modal"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            {confirmedEnrollment ? (
              <div className="py-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3
                  id="enroll-modal-title"
                  className="mt-4 font-display text-3xl font-bold uppercase"
                >
                  Enrollment Received!
                </h3>
                <p className="mt-2 text-sm text-zinc-300">
                  Welcome to ConnectLn FitCoach,{" "}
                  <span className="font-semibold text-white">
                    {confirmedEnrollment.name}
                  </span>
                  . Your{" "}
                  <span className="text-red-400">
                    {confirmedEnrollment.planName}
                  </span>{" "}
                  onboarding packet will arrive via email &amp; SMS within 2
                  hours.
                </p>
                <div className="mt-5 rounded-xl border border-white/10 bg-black/40 p-4 text-left text-xs text-zinc-300">
                  <div className="flex justify-between py-1">
                    <span className="text-zinc-400">Enrollment ID</span>
                    <span className="font-mono font-semibold text-white">
                      {confirmedEnrollment.id}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-zinc-400">Billing Cycle</span>
                    <span className="capitalize text-white">
                      {confirmedEnrollment.billingCycle}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-zinc-400">Plan Amount</span>
                    <span className="font-bold text-red-400">
                      {formatUsd(confirmedEnrollment.amountUsd)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="mt-6 w-full rounded-xl bg-[#DC2626] px-5 py-3 text-sm font-bold text-white hover:bg-[#EF4444]"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <span className="text-xs font-bold uppercase tracking-widest text-red-400">
                  Start Your Coaching Journey
                </span>
                <h3
                  id="enroll-modal-title"
                  className="mt-1 font-display text-3xl font-bold uppercase"
                >
                  Enroll in {selectedPlan.name}
                </h3>
                <p className="mt-1 text-sm text-zinc-400">
                  {billingCycle === "quarterly"
                    ? `Quarterly Billing — ${formatUsd(
                        computePlanPricing(selectedPlan, "quarterly").totalUsd
                      )} (15% savings applied)`
                    : `Monthly Billing — ${formatUsd(
                        selectedPlan.monthlyPriceUsd
                      )}/month`}
                </p>

                <form onSubmit={handleEnrollSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Jordan Carter"
                      className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm text-white outline-none focus:border-red-500"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Phone / SMS
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (512) 555-0199"
                        className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm text-white outline-none focus:border-red-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm text-white outline-none focus:border-red-500"
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Primary Goal
                      </label>
                      <input
                        type="text"
                        required
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm text-white outline-none focus:border-red-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Preferred Start Date
                      </label>
                      <input
                        type="date"
                        required
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm text-white outline-none focus:border-red-500"
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <p className="rounded-lg bg-red-500/15 px-3 py-2 text-xs text-red-300">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="crimson-cta-glow inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#EF4444] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Confirming Enrollment...
                      </>
                    ) : (
                      `Confirm ${selectedPlan.name} Enrollment`
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
