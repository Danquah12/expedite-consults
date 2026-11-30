import { NextRequest, NextResponse } from "next/server"
import { notifyDmRecipient } from "@/lib/connectin-dm-notify"
import {
  applyStripeWebhookToEngagement,
  loadMilestoneEngagements,
  saveMilestoneEngagements,
  upsertMilestoneEngagement,
  type MilestoneEngagementRecord,
} from "@/lib/marketplace-milestone-store"

export const dynamic = "force-dynamic"

const OWNER_NOTIFICATION_EMAIL = "asiedudanquah@gmail.com"

export async function GET() {
  try {
    const engagements = await loadMilestoneEngagements()
    return NextResponse.json({
      ok: true,
      engagements,
    })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to load milestone engagements" },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      action = "trigger_stripe_webhook",
      engagementId = "",
      targetStage = 2,
      finalReportTitle = "",
      finalReportUrl = "",
      finalReportSummary = "",
      unlockNow = false,
    } = body || {}

    if (action === "trigger_stripe_webhook") {
      const stage: 1 | 2 | 3 = targetStage === 3 ? 3 : targetStage === 2 ? 2 : 1
      const { updated, all } = await applyStripeWebhookToEngagement({
        engagementId,
        paidStage: stage,
        stripeReference: `evt_stripe_live_${stage}_${Date.now().toString(36)}`,
        eventType: stage === 3 ? "payment_intent.succeeded" : "checkout.session.completed",
      })
      return NextResponse.json({
        ok: true,
        action,
        engagement: updated,
        engagements: all,
      })
    }

    const list = await loadMilestoneEngagements()
    const target = list.find((e) => e.engagementId === engagementId) || list[0]
    if (!target) {
      return NextResponse.json({ ok: false, error: "Engagement not found" }, { status: 404 })
    }

    if (action === "send_stage_invoice") {
      const stage: 1 | 2 | 3 = targetStage === 3 ? 3 : targetStage === 2 ? 2 : 1
      const amount =
        stage === 1
          ? target.m1AmountUsd
          : stage === 2
          ? target.m2AmountUsd
          : target.m3AmountUsd
      const label =
        stage === 2
          ? "Stage 2 (30% Midpoint Implementation & Draft Review)"
          : stage === 3
          ? "Stage 3 (35% Final Balance & Unwatermarked Report Release)"
          : "Stage 1 (35% Kickoff & Guided Setup)"
      const invoiceUrl = `https://conectln.com/connectin?tab=marketplace&stripeMilestone=invoice&engId=${target.engagementId}&stage=${stage}`
      const timestamp = new Date().toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })

      await notifyDmRecipient({
        recipientName: target.buyerName || "Client",
        recipientEmail: target.buyerEmail || OWNER_NOTIFICATION_EMAIL,
        senderName: "Kwesi Asiedu · Expedite Consults, LLC",
        senderEmail: OWNER_NOTIFICATION_EMAIL,
        senderHeadline: `Stripe Milestone Billing · ${target.engagementId}`,
        subject: `💳 Stripe Milestone Invoice Ready — ${label} ($${amount.toLocaleString()}): ${target.productName}`,
        text: [
          `Hello ${target.buyerName || "Valued Client"},`,
          ``,
          `Your Stripe Milestone Invoice for ${label} on "${target.productName}" (${target.engagementId}) is ready:`,
          `• Milestone Amount Due: $${amount.toLocaleString()} USD`,
          `• Total Contract Value: $${target.totalPriceUsd.toLocaleString()} USD (35% / 30% / 35%)`,
          `• Pay Online via Stripe: ${invoiceUrl}`,
          ``,
          stage === 3
            ? `As soon as Stage 3 ($${amount.toLocaleString()}) is completed, our Stripe webhook automatically unlocks your unwatermarked Final Executive Report (${target.finalReportTitle}).`
            : `Once paid, our Stripe webhook automatically advances your engagement to the next stage.`,
        ].join("\n"),
        isExternalRecipient: true,
      }).catch(() => null)

      const updated: MilestoneEngagementRecord = {
        ...target,
        currentStage: stage,
        hostedInvoicePreviewUrl: invoiceUrl,
        updatedAt: new Date().toISOString(),
        webhookAuditTrail: [
          {
            timestamp,
            event: "invoice.sent",
            stage,
            amountUsd: amount,
            stripeReference: `inv_stage_${stage}_${Date.now().toString(36)}`,
            detail: `Dispatched ${label} ($${amount.toLocaleString()}) Stripe payment link to ${target.buyerEmail}`,
          },
          ...(target.webhookAuditTrail || []),
        ],
      }
      const nextList = list.map((e) => (e.engagementId === updated.engagementId ? updated : e))
      await saveMilestoneEngagements(nextList)
      return NextResponse.json({
        ok: true,
        action,
        engagement: updated,
        engagements: nextList,
      })
    }

    if (action === "upload_final_report") {
      const timestamp = new Date().toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
      const updated: MilestoneEngagementRecord = {
        ...target,
        finalReportTitle: finalReportTitle.trim() || target.finalReportTitle,
        finalReportUrl: finalReportUrl.trim() || target.finalReportUrl,
        finalReportSummary: finalReportSummary.trim() || target.finalReportSummary,
        finalReportUnlocked: Boolean(unlockNow) || target.finalReportUnlocked,
        status:
          Boolean(unlockNow) || target.m3Paid
            ? "Completed & Report Delivered"
            : target.status,
        updatedAt: new Date().toISOString(),
        webhookAuditTrail: [
          {
            timestamp,
            event: unlockNow ? "report.unlocked_and_delivered" : "report.staged",
            stage: 3,
            amountUsd: target.m3AmountUsd,
            stripeReference: `rep_${Date.now().toString(36)}`,
            detail: unlockNow
              ? `Final Report "${finalReportTitle || target.finalReportTitle}" unlocked & delivered to ${target.buyerEmail}`
              : `Final Report "${finalReportTitle || target.finalReportTitle}" uploaded and staged for Stage 3 unlock`,
          },
          ...(target.webhookAuditTrail || []),
        ],
      }
      const nextList = list.map((e) => (e.engagementId === updated.engagementId ? updated : e))
      await saveMilestoneEngagements(nextList)
      return NextResponse.json({
        ok: true,
        action,
        engagement: updated,
        engagements: nextList,
      })
    }

    return NextResponse.json({ ok: false, error: "Unsupported action" }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to update milestone engagement" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      engagementId: existingEngagementId = "",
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

    const engagementId =
      existingEngagementId.trim() || `EXP-SOW-${Date.now().toString(36).toUpperCase()}`
    const origin = req.headers.get("origin") || "https://conectln.com"
    const hostedInvoicePreviewUrl = `${origin}/connectin?tab=marketplace&stripeMilestone=invoice&engId=${engagementId}&stage=${milestoneStage}`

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

    const nowIso = new Date().toISOString()
    const newRecord: MilestoneEngagementRecord = {
      engagementId,
      productId,
      productName,
      vendorName,
      pricingTierCategory,
      totalPriceUsd: cleanTotal,
      m1AmountUsd: m1Amount,
      m2AmountUsd: m2Amount,
      m3AmountUsd: m3Amount,
      m1Paid: milestoneStage > 1,
      m2Paid: milestoneStage > 2,
      m3Paid: false,
      currentStage: milestoneStage === 3 ? 3 : milestoneStage === 2 ? 2 : 1,
      status:
        milestoneStage === 3
          ? "Stage 3: Report Ready (Awaiting 35% Final Balance)"
          : milestoneStage === 2
          ? "Stage 2: In Implementation (Awaiting 30% Midpoint)"
          : "Stage 1: Awaiting 35% Kickoff",
      buyerName: buyerName || "Enterprise Client",
      buyerEmail: buyerEmail || OWNER_NOTIFICATION_EMAIL,
      buyerOrganization: buyerOrganization || "Enterprise Organization",
      buyerPhone: buyerPhone || "+1 (240) 260-7898",
      setupScopeNotes:
        setupScopeNotes ||
        "Expedite Consults Guided Setup, Midpoint Environment Verification & Certified Executive Report Delivery.",
      sowSignedBy: sowSignedBy || buyerName || "Verified Signer",
      sowSignedAt:
        sowSignedAt ||
        new Date().toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }),
      midpointChecklistCompleted: Boolean(midpointChecklistCompleted),
      finalReportUnlocked: false,
      finalReportTitle: `${productName} — Certified Executive Assessment & Implementation Report (PDF)`,
      finalReportUrl: "https://conectln.com/connectin?tab=pdfstudio",
      finalReportSummary:
        "Executive architecture findings, remediation verification matrix, and SHA-256 certified compliance report.",
      stripeCheckoutUrl,
      hostedInvoicePreviewUrl,
      createdAt: nowIso,
      updatedAt: nowIso,
      webhookAuditTrail: [
        {
          timestamp: new Date().toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          }),
          event: "engagement.created",
          stage: milestoneStage === 3 ? 3 : milestoneStage === 2 ? 2 : 1,
          amountUsd: activeStageAmount,
          stripeReference: `chk_${engagementId}`,
          detail: `Initiated ${activeStageLabel} ($${activeStageAmount.toLocaleString()} USD) & SOW signed by ${sowSignedBy || buyerName || "Client"}`,
        },
      ],
    }

    const allEngagements = await upsertMilestoneEngagement(newRecord)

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
      engagement: newRecord,
      engagements: allEngagements,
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
