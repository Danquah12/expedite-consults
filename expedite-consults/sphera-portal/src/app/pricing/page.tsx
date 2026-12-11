"use client"

import React, { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  ShieldCheck,
  Sparkles,
  AlertCircle,
} from "lucide-react"
import {
  CONNECTLN_COMMERCIAL_PLANS,
  type ConnectLnCommercialPlan,
} from "@/lib/connectln-plans"

function PricingContent() {
  const searchParams = useSearchParams()
  const checkoutState = searchParams.get("checkout")
  const returnedPlanId = searchParams.get("plan")

  const [interval, setInterval] = useState<"month" | "year">("month")
  const [customerEmail, setCustomerEmail] = useState("")
  const [customerName, setCustomerName] = useState("")
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    type: "success" | "info" | "error"
    message: string
  } | null>(null)
  const [stripeMode, setStripeMode] = useState<"live" | "test" | "unconfigured" | null>(null)

  useEffect(() => {
    fetch("/api/connectin/billing/checkout")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.mode) setStripeMode(d.mode)
      })
      .catch(() => {})
    try {
      const raw = localStorage.getItem("connectln_user") || localStorage.getItem("sphera_user")
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed?.email) setCustomerEmail(parsed.email)
        if (parsed?.name) setCustomerName(parsed.name)
      }
    } catch {}
  }, [])

  const handleCheckout = async (plan: ConnectLnCommercialPlan) => {
    setLoadingPlanId(plan.id)
    setFeedback(null)
    try {
      const res = await fetch("/api/connectin/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: plan.id,
          interval,
          email: customerEmail.trim(),
          name: customerName.trim(),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data?.checkoutUrl) {
        window.location.href = data.checkoutUrl
        return
      }
      if (data?.needsStripeSetup) {
        setFeedback({
          type: "info",
          message:
            data.error ||
            "Stripe checkout is ready to activate — add STRIPE_SECRET_KEY in Vercel to enable instant card checkout. Your request has been logged.",
        })
        return
      }
      setFeedback({
        type: "error",
        message: data?.error || "Could not start Stripe checkout. Please try again.",
      })
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.message || "Network error contacting ConnectLn billing.",
      })
    } finally {
      setLoadingPlanId(null)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-zinc-900">
      <header className="sticky top-0 z-30 border-b border-zinc-200/90 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/connectin"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-zinc-50 hover:bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-800 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to ConnectLn</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              <span>ConnectLn Commercial Plans</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link href="/legal/terms" className="text-zinc-600 hover:text-zinc-950 font-medium">
              Terms
            </Link>
            <Link href="/legal/privacy-policy" className="text-zinc-600 hover:text-zinc-950 font-medium">
              Privacy
            </Link>
            <Link href="/legal/refund-policy" className="text-zinc-600 hover:text-zinc-950 font-medium">
              Refund Policy
            </Link>
            <Link href="/legal/disclaimers" className="text-zinc-600 hover:text-zinc-950 font-medium">
              Disclaimers
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Powered by Stripe · Cancel Anytime · 7-Day Satisfaction Guarantee</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950">
            Plans for Professionals, Specialists &amp; Growing Teams
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
            ConnectLn&rsquo;s core network, messaging, calls, and feed stay free forever. Upgrade for 46-language Noctis live voice translation, all 68 Noctis Frontiers deterministic studios, verified recruiting, promoted jobs, and enclave video sponsorships.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <div className="inline-flex rounded-full border border-zinc-300 bg-white p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setInterval("month")}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  interval === "month"
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-700 hover:text-zinc-950"
                }`}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                onClick={() => setInterval("year")}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  interval === "year"
                    ? "bg-emerald-700 text-white"
                    : "text-zinc-700 hover:text-zinc-950"
                }`}
              >
                Annual Billing (Save ~17%)
              </button>
            </div>
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-center gap-2 max-w-xl mx-auto">
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="Work or personal email for receipt (optional)"
              className="w-full sm:w-80 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600"
            />
            {stripeMode && (
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                  stripeMode === "live"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                    : stripeMode === "test"
                    ? "bg-amber-50 text-amber-800 border-amber-300"
                    : "bg-zinc-100 text-zinc-700 border-zinc-300"
                }`}
              >
                {stripeMode === "live"
                  ? "✓ Stripe Live Ready"
                  : stripeMode === "test"
                  ? "Stripe Test Mode"
                  : "Stripe Key Pending Setup"}
              </span>
            )}
          </div>
        </div>

        {checkoutState === "success" && (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 flex items-start gap-3 text-emerald-950">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold">Payment confirmed — welcome to ConnectLn{returnedPlanId ? ` (${returnedPlanId.replace(/_/g, " ")})` : ""}!</p>
              <p className="text-xs text-emerald-800 mt-0.5">
                Your Stripe receipt has been emailed and your upgraded features are active.
              </p>
            </div>
          </div>
        )}

        {checkoutState === "cancelled" && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-amber-950">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-sm font-medium">
              Checkout was canceled — no charge was made. Select any plan below whenever you&rsquo;re ready.
            </p>
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-2xl border p-4 flex items-start gap-3 text-sm ${
              feedback.type === "error"
                ? "border-rose-300 bg-rose-50 text-rose-950"
                : "border-sky-300 bg-sky-50 text-sky-950"
            }`}
          >
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <p className="font-medium">{feedback.message}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CONNECTLN_COMMERCIAL_PLANS.map((plan) => {
            const isAnnual =
              plan.billingMode === "subscription" &&
              interval === "year" &&
              typeof plan.annualUsd === "number"
            const displayPrice = isAnnual ? plan.annualUsd! : plan.monthlyUsd
            const priceUnit =
              plan.billingMode === "payment"
                ? plan.oneTimeLabel || "one-time"
                : isAnnual
                ? "/ year"
                : "/ month"
            const isLoading = loadingPlanId === plan.id

            return (
              <div
                key={plan.id}
                className={`rounded-2xl border p-6 flex flex-col justify-between gap-6 bg-white shadow-xs ${
                  plan.highlighted
                    ? "border-emerald-500 ring-2 ring-emerald-500/20"
                    : "border-zinc-200/90"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-black text-zinc-950">{plan.name}</h2>
                      <p className="text-xs text-zinc-600 mt-1 leading-relaxed">{plan.tagline}</p>
                    </div>
                    {plan.badge && (
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold border ${
                          plan.highlighted
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                            : "bg-zinc-100 text-zinc-700 border-zinc-200"
                        }`}
                      >
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5 border-y border-zinc-100 py-3">
                    <span className="text-3xl font-black text-zinc-950">${displayPrice}</span>
                    <span className="text-xs font-semibold text-zinc-500">USD {priceUnit}</span>
                  </div>

                  <ul className="space-y-2 text-xs text-zinc-700">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleCheckout(plan)}
                  className={`w-full rounded-xl px-4 py-2.5 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 ${
                    plan.highlighted
                      ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                      : "bg-zinc-900 hover:bg-zinc-800 text-white"
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Opening Stripe Checkout...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>{plan.ctaLabel}</span>
                    </>
                  )}
                </button>
              </div>
            )
          })}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-black text-zinc-950">
              Enterprise Private Enclaves &amp; Sovereign Air-Gap Deployments
            </h3>
            <p className="text-xs text-zinc-600 max-w-2xl">
              Need dedicated hospital BAA/HIPAA hosting, defense contractor air-gap enclaves, union/university networks, or custom Stripe Connect vendor payouts? Contact Expedite Consults, LLC directly.
            </p>
          </div>
          <a
            href="mailto:asiedudanquah@gmail.com?subject=ConnectLn%20Enterprise%20Deployment%20Inquiry"
            className="shrink-0 rounded-xl border border-zinc-300 bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-2.5 text-xs font-bold"
          >
            Contact Enterprise Sales
          </a>
        </div>

        <footer className="border-t border-zinc-200 pt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
          <span>Operated by Expedite Consults, LLC · Secure Checkout via Stripe</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/legal/terms" className="hover:underline">Terms of Service</Link>
            <Link href="/legal/privacy-policy" className="hover:underline">Privacy &amp; SMS Policy</Link>
            <Link href="/legal/refund-policy" className="hover:underline">Refund Policy</Link>
            <Link href="/legal/disclaimers" className="hover:underline">Noctis Disclaimers</Link>
            <Link href="/legal/dmca" className="hover:underline">DMCA</Link>
          </div>
        </footer>
      </main>
    </div>
  )
}

export default function PricingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF7F2]" />}>
      <PricingContent />
    </Suspense>
  )
}
