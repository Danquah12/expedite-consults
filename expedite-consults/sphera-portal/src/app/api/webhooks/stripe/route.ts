import { NextRequest, NextResponse } from "next/server"
import { applyStripeWebhookToEngagement } from "@/lib/marketplace-milestone-store"
import { notifyDmRecipient } from "@/lib/connectin-dm-notify"

export const dynamic = "force-dynamic"

const OWNER_NOTIFICATION_EMAIL = "asiedudanquah@gmail.com"

export async function POST(req: NextRequest) {
  try {
    const rawText = await req.text()
    let payload: any = {}
    try {
      payload = JSON.parse(rawText)
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 })
    }

    const eventType = String(payload?.type || payload?.eventType || "checkout.session.completed")
    const obj = payload?.data?.object || payload || {}
    const metadata = obj?.metadata || payload?.metadata || {}

    const engagementId = String(
      metadata?.engagementId || payload?.engagementId || "EXP-SOW-17RANSOM"
    ).trim()
    const rawStage = Number(metadata?.milestoneStage || payload?.milestoneStage || 1)
    const paidStage: 1 | 2 | 3 = rawStage === 3 ? 3 : rawStage === 2 ? 2 : 1
    const stripeReference = String(
      obj?.id || payload?.id || `evt_stripe_${paidStage}_${Date.now().toString(36)}`
    )

    const { updated, all } = await applyStripeWebhookToEngagement({
      engagementId,
      paidStage,
      stripeReference,
      eventType,
    })

    if (!updated) {
      return NextResponse.json(
        { ok: false, error: `Engagement ${engagementId} not found` },
        { status: 404 }
      )
    }

    const stageAmount =
      paidStage === 1
        ? updated.m1AmountUsd
        : paidStage === 2
        ? updated.m2AmountUsd
        : updated.m3AmountUsd

    const emailSubject =
      paidStage === 3
        ? `🎉 [Stripe Webhook · 100% Completed & Final Report Unlocked] ${updated.productName} (${updated.engagementId})`
        : `✅ [Stripe Webhook · Stage ${paidStage} Paid → Auto-Advanced to Stage ${updated.currentStage}] ${updated.productName}`

    const emailText = [
      `STRIPE WEBHOOK AUTO-ADVANCEMENT CONFIRMATION (${eventType})`,
      `Engagement ID: ${updated.engagementId}`,
      `Product / Platform: ${updated.productName}`,
      `Client: ${updated.buyerName} (${updated.buyerOrganization}) · ${updated.buyerEmail}`,
      `Stripe Event Reference: ${stripeReference}`,
      ``,
      `💳 MILESTONE PAYMENT CONFIRMED:`,
      `• Stage ${paidStage} Payment Received: $${stageAmount.toLocaleString()} USD`,
      `• Stage 1 (35% Kickoff — $${updated.m1AmountUsd.toLocaleString()}): ${updated.m1Paid ? "✓ PAID" : "Pending"}`,
      `• Stage 2 (30% Midpoint — $${updated.m2AmountUsd.toLocaleString()}): ${updated.m2Paid ? "✓ PAID" : "Pending"}`,
      `• Stage 3 (35% Final Report — $${updated.m3AmountUsd.toLocaleString()}): ${updated.m3Paid ? "✓ PAID" : "Pending"}`,
      ``,
      `🚀 AUTOMATIC WORKFLOW TRANSITION:`,
      `• Updated Status: ${updated.status}`,
      `• Active Stage: Stage ${updated.currentStage} of 3`,
      `• Final Unwatermarked Report Unlocked: ${updated.finalReportUnlocked ? `✓ YES — ${updated.finalReportTitle} (${updated.finalReportUrl})` : "Locked until Stage 3 payment"}`,
    ].join("\n")

    await notifyDmRecipient({
      recipientName: "Kwesi Asiedu (Expedite Consults)",
      recipientEmail: OWNER_NOTIFICATION_EMAIL,
      senderName: "ConnectLn Stripe Webhook Engine",
      senderEmail: OWNER_NOTIFICATION_EMAIL,
      senderHeadline: `Stripe Auto-Advancement · ${updated.engagementId}`,
      subject: emailSubject,
      text: emailText,
      isExternalRecipient: true,
    }).catch(() => null)

    if (
      updated.buyerEmail &&
      updated.buyerEmail.includes("@") &&
      updated.buyerEmail.toLowerCase() !== OWNER_NOTIFICATION_EMAIL
    ) {
      await notifyDmRecipient({
        recipientName: updated.buyerName || "Client",
        recipientEmail: updated.buyerEmail,
        senderName: "Kwesi Asiedu · Expedite Consults, LLC",
        senderEmail: OWNER_NOTIFICATION_EMAIL,
        senderHeadline: "Expedite Consults Milestone Billing & Report Delivery",
        subject: emailSubject,
        text: emailText,
        isExternalRecipient: true,
      }).catch(() => null)
    }

    return NextResponse.json({
      ok: true,
      webhookProcessed: true,
      eventType,
      stripeReference,
      engagement: updated,
      engagements: all,
    })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Webhook processing failed" },
      { status: 500 }
    )
  }
}
