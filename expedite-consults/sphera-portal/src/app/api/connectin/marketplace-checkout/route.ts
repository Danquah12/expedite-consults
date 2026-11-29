import { NextRequest, NextResponse } from "next/server"
import { notifyDmRecipient } from "@/lib/connectin-dm-notify"

export const dynamic = "force-dynamic"

const OWNER_NOTIFICATION_EMAIL = "asiedudanquah@gmail.com"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      productId = "prod_expedite",
      productName = "Expedite Consults Enterprise Solution",
      vendorName = "Expedite Consults, LLC",
      totalPriceUsd = 10000,
      buyerName = "",
      buyerEmail = "",
      buyerOrganization = "",
      buyerPhone = "",
      setupScopeNotes = "",
      milestoneStage = 1, // 1 (35% Kickoff), 2 (30% Midpoint), 3 (35% Final Report Delivery)
      sowSignedBy = "",
      sowSignedAt = "",
      midpointChecklistCompleted = false,
      pricingTierCategory = "DAST / SAST / PenTest & Vulnerability Assessment ($10,000 Standard)",
    } = body || {}

    const cleanTotal = Math.max(100, Number(totalPriceUsd) || 10000)
    const m1Amount = Math.round(cleanTotal * 0.35 * 100) / 100
    const m2Amount = Math.round(cleanTotal * 0.30 * 100) / 100
    const m3Amount = Math.round((cleanTotal - m1Amount - m2Amount) * 100) / 100

    const activeStageAmount =
      milestoneStage === 2 ? m2Amount : milestoneStage === 3 ? m3Amount : m1Amount
    const activeStageLabel =
      milestoneStage === 2
        ? "Milestone 2 (30% Midpoint Implementation & Draft Review)"
        : milestoneStage === 3
        ? "Milestone 3 (35% Final Report & Deliverable Sign-Off)"
        : "Milestone 1 (35% Kickoff & Expedite Consults Guided Setup)"

    const engagementId = `EXP-SOW-${Date.now().toString(36).toUpperCase()}`
    const origin = req.headers.get("origin") || "https://conectln.com"
    const hostedInvoicePreviewUrl = `${origin}/connectin?tab=marketplace&stripeMilestone=invoice&engId=${engagementId}&stage=${milestoneStage}`

    // 1. If STRIPE_SECRET_KEY is configured in environment, create a live Stripe Checkout Session
    // with customer_creation="always" and setup_future_usage="off_session" for seamless Stage 2 (30%) & Stage 3 (35%) invoicing
    let stripeCheckoutUrl: string | null = null
    const stripeKey = (process.env.STRIPE_SECRET_KEY || "").trim()
    if (stripeKey && stripeKey.startsWith("sk_")) {
      try {
        const params = new URLSearchParams()
        params.append("mode", "payment")
        params.append("customer_creation", "always")
        params.append("payment_intent_data[setup_future_usage]", "off_session")
        params.append("success_url", `${origin}/connectin?tab=marketplace&stripeMilestone=success&engId=${engagementId}&stage=${milestoneStage}`)
        params.append("cancel_url", `${origin}/connectin?tab=marketplace&stripeMilestone=cancelled`)
        if (buyerEmail) params.append("customer_email", buyerEmail)
        params.append("line_items[0][quantity]", "1")
        params.append("line_items[0][price_data][currency]", "usd")
        params.append("line_items[0][price_data][unit_amount]", String(Math.round(activeStageAmount * 100)))
        params.append(
          "line_items[0][price_data][product_data][name]",
          `${productName} — ${activeStageLabel}`
        )
        params.append(
          "line_items[0][price_data][product_data][description]",
          `Expedite Consults Guided Setup & Report Delivery (${engagementId}). Total Contract: $${cleanTotal.toLocaleString()} (35% Kickoff $${m1Amount.toLocaleString()} / 30% Midpoint $${m2Amount.toLocaleString()} / 35% Final Report $${m3Amount.toLocaleString()}).`
        )
        params.append("metadata[engagementId]", engagementId)
        params.append("metadata[productId]", productId)
        params.append("metadata[milestoneStage]", String(milestoneStage))
        params.append("metadata[totalContractUsd]", String(cleanTotal))
        params.append("metadata[pricingTierCategory]", String(pricingTierCategory))
        params.append("metadata[sowSignedBy]", String(sowSignedBy || buyerName || "Verified Signer"))
        params.append("metadata[midpointChecklistCompleted]", String(Boolean(midpointChecklistCompleted)))

        const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params.toString(),
        })
        if (stripeRes.ok) {
          const stripeData = await stripeRes.json()
          if (stripeData?.url) {
            stripeCheckoutUrl = stripeData.url
          }
        }
      } catch (e) {
        console.warn("[MarketplaceStripe] Stripe API fallback:", e)
      }
    }

    // 2. Dispatch real email notification to Owner (asiedudanquah@gmail.com) AND Buyer via Resend
    const emailSubject = `💳 [Expedite Consults Market · ${activeStageLabel}] ${productName} ($${activeStageAmount.toLocaleString()} / Total $${cleanTotal.toLocaleString()})`
    const emailBody = [
      `EXPEDITE CONSULTS MARKETPLACE — GUIDED SETUP & 3-STAGE STRIPE MILESTONE ENGAGEMENT`,
      `Engagement Reference: ${engagementId}`,
      `Product / Solution: ${productName} (${vendorName})`,
      `Recommended Tier Category: ${pricingTierCategory}`,
      ``,
      `👤 CLIENT / BUYER DETAILS:`,
      `• Name: ${buyerName || "Prospective Client"}`,
      `• Organization: ${buyerOrganization || "Enterprise Client"}`,
      `• Email: ${buyerEmail || "Not provided"}`,
      `• Phone: ${buyerPhone || "Not provided"}`,
      `• Setup & Final Report Scope: ${setupScopeNotes || "Standard Expedite Consults Guided Setup & Executive Report Delivery"}`,
      ``,
      `✒️ DELIVERABLE GATES & STATEMENT OF WORK (SOW) AUDIT:`,
      `• Gate 1 (SOW E-Signature): ${sowSignedBy ? `Signed by ${sowSignedBy} (${sowSignedAt || "Certified in ConnectLn"})` : "Ready for 1-Click E-Sign"}`,
      `• Gate 2 (Midpoint Environment & Draft Telemetry Walkthrough): ${midpointChecklistCompleted ? "✓ Completed & Verified" : "Pending Midpoint Walkthrough"}`,
      `• Gate 3 (Certified Final Executive Report Release): ${milestoneStage === 3 ? "✓ Stage 3 Triggered — Final Unwatermarked Executive Report Unlocked" : "Watermarked Preview Active (Unlocks on Stage 3 Payment)"}`,
      ``,
      `💳 3-STAGE STRIPE MILESTONE PAYMENT SCHEDULE (35% / 30% / 35% — Customer Off-Session Setup Enabled):`,
      `• Total Contract Price: $${cleanTotal.toLocaleString()} USD`,
      `  1. Milestone 1 (35% Upfront Kickoff & Expedite Consults Setup): $${m1Amount.toLocaleString()} USD ${milestoneStage === 1 ? "← [ACTIVE STAGE]" : "✓"}`,
      `  2. Milestone 2 (30% Midpoint Implementation & Draft Review): $${m2Amount.toLocaleString()} USD ${milestoneStage === 2 ? "← [ACTIVE STAGE]" : ""}`,
      `  3. Milestone 3 (35% Final Balance Upon Report Delivery): $${m3Amount.toLocaleString()} USD ${milestoneStage === 3 ? "← [ACTIVE STAGE]" : ""}`,
      ``,
      `Stripe Payment & Hosted Invoice Link (Card + ACH Supported): ${stripeCheckoutUrl || hostedInvoicePreviewUrl}`,
      `Next Action: Expedite Consults implementation team will coordinate setup and provision the Stripe Milestone Invoice for ${activeStageLabel} ($${activeStageAmount.toLocaleString()} USD).`,
    ].join("\n")

    const ownerNotify = await notifyDmRecipient({
      recipientName: "Kwesi Asiedu (Expedite Consults)",
      recipientEmail: OWNER_NOTIFICATION_EMAIL,
      senderName: buyerName || "ConnectLn Marketplace Client",
      senderEmail: buyerEmail || OWNER_NOTIFICATION_EMAIL,
      senderHeadline: `${buyerOrganization || "Marketplace Buyer"} · ${productName}`,
      subject: emailSubject,
      text: emailBody,
      isExternalRecipient: true,
    })

    let buyerEmailSent = false
    if (
      buyerEmail &&
      buyerEmail.includes("@") &&
      buyerEmail.trim().toLowerCase() !== OWNER_NOTIFICATION_EMAIL
    ) {
      const buyerNotify = await notifyDmRecipient({
        recipientName: buyerName || "Client",
        recipientEmail: buyerEmail.trim(),
        senderName: "Kwesi Asiedu · Expedite Consults, LLC",
        senderEmail: OWNER_NOTIFICATION_EMAIL,
        senderHeadline: "Principal Solutions Architect · Expedite Consults Guided Setup",
        subject: `✓ Expedite Consults Setup & 35%/30%/35% Stripe Milestone Schedule: ${productName}`,
        text: emailBody,
        isExternalRecipient: true,
      })
      buyerEmailSent = Boolean(buyerNotify.email)
    }

    return NextResponse.json({
      ok: true,
      engagementId,
      productName,
      totalPriceUsd: cleanTotal,
      pricingTierCategory,
      milestones: {
        m1_kickoff_35: m1Amount,
        m2_midpoint_30: m2Amount,
        m3_delivery_35: m3Amount,
      },
      activeStage: milestoneStage,
      activeStageLabel,
      activeStageAmount,
      stripeCheckoutUrl,
      hostedInvoicePreviewUrl,
      customerOffSessionSetupEnabled: true,
      sowSignedBy: sowSignedBy || buyerName || "Verified Signer",
      midpointChecklistCompleted: Boolean(midpointChecklistCompleted),
      finalReportUnlocked: milestoneStage === 3,
      ownerEmailDispatched: Boolean(ownerNotify.email),
      ownerEmailTarget: OWNER_NOTIFICATION_EMAIL,
      buyerEmailDispatched: buyerEmailSent,
    })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to initiate milestone checkout" },
      { status: 500 }
    )
  }
}
