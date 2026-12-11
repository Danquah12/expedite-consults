import { NextRequest, NextResponse } from "next/server"
import { getCommercialPlanById } from "@/lib/connectln-plans"
import { notifyDmRecipient } from "@/lib/connectin-dm-notify"

export const dynamic = "force-dynamic"

const OWNER_EMAIL = "asiedudanquah@gmail.com"

export async function GET() {
  const stripeKey = (process.env.STRIPE_SECRET_KEY || "").trim()
  return NextResponse.json({
    ok: true,
    stripeConfigured: stripeKey.startsWith("sk_"),
    mode: stripeKey.startsWith("sk_live_")
      ? "live"
      : stripeKey.startsWith("sk_test_")
      ? "test"
      : "unconfigured",
  })
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const planId = String(body?.planId || "").trim()
    const interval: "month" | "year" = body?.interval === "year" ? "year" : "month"
    const customerEmail = String(body?.email || "").trim()
    const customerName = String(body?.name || "").trim()
    const enclaveNote = String(body?.enclave || "").trim()

    const plan = getCommercialPlanById(planId)
    if (!plan) {
      return NextResponse.json(
        { ok: false, error: `Unknown planId: ${planId}` },
        { status: 400 }
      )
    }

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "https://conectln.com"
    const stripeKey = (process.env.STRIPE_SECRET_KEY || "").trim()

    // If STRIPE_SECRET_KEY is not yet configured in Vercel, notify the owner and return clean setup guidance
    if (!stripeKey.startsWith("sk_")) {
      const amountUsd =
        plan.billingMode === "subscription" && interval === "year" && plan.annualUsd
          ? plan.annualUsd
          : plan.monthlyUsd
      await notifyDmRecipient({
        recipientName: "Kwesi Asiedu (ConnectLn Billing)",
        recipientEmail: OWNER_EMAIL,
        senderName: customerName || "ConnectLn Upgrade Lead",
        senderEmail: customerEmail || OWNER_EMAIL,
        senderHeadline: `Upgrade Request · ${plan.name}`,
        subject: `💳 ConnectLn Upgrade Interest: ${plan.name} ($${amountUsd}${plan.billingMode === "subscription" ? `/${interval}` : " one-time"})`,
        text: [
          `A user clicked Checkout on https://conectln.com/pricing:`,
          `• Plan: ${plan.name} (${plan.id})`,
          `• Amount: $${amountUsd} USD (${plan.billingMode === "subscription" ? `per ${interval}` : "one-time"})`,
          `• Customer Name: ${customerName || "Not provided"}`,
          `• Customer Email: ${customerEmail || "Not provided"}`,
          enclaveNote ? `• Target Enclave: ${enclaveNote}` : "",
          ``,
          `To enable instant automated Stripe Hosted Checkout, add STRIPE_SECRET_KEY in Vercel Project Settings → Environment Variables.`,
        ]
          .filter(Boolean)
          .join("\n"),
        isExternalRecipient: true,
      }).catch(() => null)

      return NextResponse.json(
        {
          ok: false,
          needsStripeSetup: true,
          planId: plan.id,
          planName: plan.name,
          error:
            "Stripe live checkout is almost ready! Add STRIPE_SECRET_KEY in Vercel environment variables to activate instant card checkout. Your upgrade request has been sent to the ConnectLn billing desk.",
        },
        { status: 503 }
      )
    }

    const useAnnual =
      plan.billingMode === "subscription" && interval === "year" && typeof plan.annualUsd === "number"
    const configuredPriceId = useAnnual
      ? (plan.envPriceAnnualKey ? process.env[plan.envPriceAnnualKey] : "")?.trim()
      : (process.env[plan.envPriceMonthlyKey] || "").trim()
    const unitAmountCents = Math.round((useAnnual ? plan.annualUsd! : plan.monthlyUsd) * 100)

    const params = new URLSearchParams()
    params.set("mode", plan.billingMode)
    params.set(
      "success_url",
      `${origin}/pricing?checkout=success&plan=${encodeURIComponent(plan.id)}&session_id={CHECKOUT_SESSION_ID}`
    )
    params.set("cancel_url", `${origin}/pricing?checkout=cancelled&plan=${encodeURIComponent(plan.id)}`)
    params.set("allow_promotion_codes", "true")
    params.set("billing_address_collection", "auto")
    if (customerEmail && customerEmail.includes("@")) {
      params.set("customer_email", customerEmail)
    }
    params.set("metadata[planId]", plan.id)
    params.set("metadata[planName]", plan.name)
    params.set("metadata[interval]", plan.billingMode === "subscription" ? interval : "one_time")
    if (customerName) params.set("metadata[customerName]", customerName)
    if (enclaveNote) params.set("metadata[enclave]", enclaveNote)

    if (configuredPriceId && configuredPriceId.startsWith("price_")) {
      params.set("line_items[0][price]", configuredPriceId)
      params.set("line_items[0][quantity]", "1")
    } else {
      params.set("line_items[0][quantity]", "1")
      params.set("line_items[0][price_data][currency]", "usd")
      params.set("line_items[0][price_data][unit_amount]", String(unitAmountCents))
      params.set("line_items[0][price_data][product_data][name]", plan.name)
      params.set("line_items[0][price_data][product_data][description]", plan.tagline)
      if (plan.billingMode === "subscription") {
        params.set("line_items[0][price_data][recurring][interval]", useAnnual ? "year" : "month")
      }
    }

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    })

    const data = await stripeRes.json().catch(() => ({}))
    if (!stripeRes.ok || !data?.url) {
      return NextResponse.json(
        {
          ok: false,
          error: data?.error?.message || "Stripe could not create a checkout session.",
        },
        { status: stripeRes.status || 502 }
      )
    }

    return NextResponse.json({
      ok: true,
      sessionId: data.id,
      checkoutUrl: data.url,
    })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Billing checkout error" },
      { status: 500 }
    )
  }
}
