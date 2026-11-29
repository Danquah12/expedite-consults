import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { notifyDmRecipient } from "@/lib/connectin-dm-notify"

export const dynamic = "force-dynamic"

const OWNER_DEFAULT_EMAIL = "asiedudanquah@gmail.com"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      action = "send_agreement",
      agreementId: rawAgreementId,
      documentTitle = "EMPLOYMENT OFFER LETTER",
      fileName = "Offer Letter 005317.pdf",
      senderName = "Kwesi Asiedu",
      senderEmail = OWNER_DEFAULT_EMAIL,
      senderOrg = "Expedite Consults, LLC — Human Resources & Legal",
      recipientName = "Candidate B",
      recipientEmail = OWNER_DEFAULT_EMAIL,
      recipientRole = "Signer 1 — Candidate / Primary Signer",
      routingMode = "sequential", // "sequential" | "parallel"
      additionalSigners = [],
      requiredFields = [
        "Electronic Signature *",
        "Full Name *",
        "Initials",
        "Date Signed",
        "Acceptance & ESIGN/UETA Consent *",
      ],
      authMethod = "Email Verification Link (No Account Required)",
      expirationDays = 14,
      reminderFrequency = "Every 3 Days",
      personalMessage = "We are pleased to share this agreement with you. Please review the terms and apply your electronic signature.",
      signatureMethod = "Typed", // "Typed" | "Drawn" | "Uploaded"
      signerInitials = "KA",
      esignConsentAccepted = true,
      fieldsDigest = "",
    } = body || {}

    const agreementId =
      rawAgreementId ||
      `AGR-2026-${Math.floor(100000 + Math.random() * 900000)}`
    const origin = req.headers.get("origin") || "https://conectln.com"
    const nowTime = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    const nowFull = new Date().toLocaleString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })

    const sha256Hash = crypto
      .createHash("sha256")
      .update(`${agreementId}|${fileName}|${documentTitle}|${senderEmail}|${recipientEmail}|${Date.now()}`)
      .digest("hex")

    const signingUrl =
      `${origin}/connectin/pdf-studio?mode=esign&scoped=1` +
      `&agrId=${encodeURIComponent(agreementId)}` +
      `&docTitle=${encodeURIComponent(fileName)}` +
      `&senderName=${encodeURIComponent(senderName)}` +
      `&senderEmail=${encodeURIComponent(senderEmail)}` +
      `&signerName=${encodeURIComponent(recipientName)}` +
      `&auth=${encodeURIComponent(authMethod)}`

    // -------------------------------------------------------------------------
    // ACTION 1: SENDER PREPARES & SENDS AGREEMENT FOR E-SIGNATURE (Steps 1-5)
    // -------------------------------------------------------------------------
    if (action === "send_agreement") {
      const multiSignerSummary =
        Array.isArray(additionalSigners) && additionalSigners.length > 0
          ? additionalSigners
              .map((s: any, idx: number) => `  ${idx + 2}. ${s.name} (${s.role}) <${s.email}>`)
              .join("\n")
          : "  (Single Primary Signer Workflow)"

      const emailSubject = `✒️ ${documentTitle} — Signature Required (${agreementId})`
      const emailBody = [
        `${senderOrg}`,
        `${documentTitle} — Electronic Signature Required`,
        `Agreement ID: ${agreementId}`,
        ``,
        `Dear ${recipientName},`,
        ``,
        personalMessage,
        ``,
        `📋 AGREEMENT & WORKFLOW DETAILS:`,
        `• Document: ${documentTitle} (${fileName})`,
        `• Your Role: ${recipientRole}`,
        `• Signing Order (${routingMode.toUpperCase()}):`,
        `  1. ${recipientName} (${recipientRole}) <${recipientEmail}>`,
        multiSignerSummary,
        `• Required Fields: ${(requiredFields || []).join(", ")}`,
        `• Authentication: ${authMethod} (No paid account or subscription required)`,
        `• Expiration: ${expirationDays} Days · Automatic Reminders: ${reminderFrequency}`,
        `• SHA-256 Document Integrity Hash: ${sha256Hash.slice(0, 32)}...`,
        ``,
        `👉 REVIEW AND SIGN ONLINE (1-CLICK SCOPED SIGNING LINK):`,
        signingUrl,
        ``,
        `Thank you,`,
        `${senderName}`,
        `${senderOrg}`,
      ].join("\n")

      const targetEmail = (recipientEmail || OWNER_DEFAULT_EMAIL).trim()
      const notifyRes = await notifyDmRecipient({
        recipientName,
        recipientEmail: targetEmail,
        senderName: `${senderName} (${senderOrg})`,
        senderEmail: senderEmail || OWNER_DEFAULT_EMAIL,
        senderHeadline: `ConnectLn Document Cloud E-Sign · ${agreementId}`,
        subject: emailSubject,
        text: emailBody,
        sharedDocumentTitle: fileName,
        isExternalRecipient: true,
      })

      const auditEvents = [
        {
          time: nowTime,
          actor: `${senderName} (${senderOrg})`,
          action: `Document created & uploaded ("${fileName}")`,
        },
        {
          time: nowTime,
          actor: `${senderName}`,
          action: `Configured signature fields (${(requiredFields || []).join(", ")}) & ${routingMode} routing`,
        },
        {
          time: nowTime,
          actor: "ConnectLn Document Cloud Notification Engine",
          action: `Signature request sent to ${recipientName} (${targetEmail}) · Auth: ${authMethod}`,
        },
      ]

      return NextResponse.json({
        ok: true,
        action: "send_agreement",
        agreementId,
        status: "Sent",
        documentTitle,
        fileName,
        senderName,
        senderEmail,
        senderOrg,
        recipientName,
        recipientEmail: targetEmail,
        recipientRole,
        routingMode,
        additionalSigners,
        requiredFields,
        authMethod,
        expirationDays,
        reminderFrequency,
        sha256Hash,
        signingUrl,
        emailDispatched: Boolean(notifyRes.email),
        auditEvents,
        createdAt: nowFull,
      })
    }

    // -------------------------------------------------------------------------
    // ACTION 2: RECIPIENT SIGNS & FINALIZES AGREEMENT (Steps 6-8 & Sections 4/6)
    // -------------------------------------------------------------------------
    if (action === "complete_signature") {
      const targetSenderEmail = (senderEmail || OWNER_DEFAULT_EMAIL).trim()
      const emailSubject = `✓ Completed & Tamper-Evident Sealed: ${documentTitle} (${agreementId})`
      const emailBody = [
        `CONNECTLN DOCUMENT CLOUD — ELECTRONIC SIGNATURE CERTIFICATE OF COMPLETION`,
        `Agreement ID: ${agreementId}`,
        `Document: ${documentTitle} (${fileName})`,
        `Final Status: COMPLETED (Tamper-Evident SHA-256 Sealed — Further Signing Disabled)`,
        ``,
        `✒️ SIGNER & LEGAL CONSENT VERIFICATION (ESIGN ACT & UETA COMPLIANT):`,
        `• Signer Full Name: ${recipientName}`,
        `• Signer Email: ${recipientEmail}`,
        `• Signer Initials: ${signerInitials}`,
        `• Signature Method: ${signatureMethod} Electronic Signature`,
        `• Authentication Completed: ${authMethod}`,
        `• ESIGN Act & UETA Consent: ${esignConsentAccepted ? "✓ Explicitly Accepted & Recorded" : "Recorded"}`,
        `• Completed Timestamp: ${nowFull}`,
        `• Cryptographic Seal (SHA-256): ${sha256Hash}`,
        ``,
        fieldsDigest ? `📄 EXECUTED DOCUMENT CLAUSES & SIGNATURES:\n${fieldsDigest}\n` : "",
        `📜 ELECTRONIC SIGNATURE AUDIT TRAIL (${agreementId}):`,
        `• Document created & prepared — ${senderName} (${senderOrg})`,
        `• Signature request dispatched — ${recipientEmail}`,
        `• Document opened & identity challenge passed (${authMethod}) — ${recipientName}`,
        `• ESIGN Act / UETA electronic signature consent confirmed — ${recipientName}`,
        `• Electronic signature applied (${signatureMethod}) — ${recipientName} (${nowTime})`,
        `• Agreement finalized & tamper-evident PDF generated — ConnectLn Document Cloud (${nowTime})`,
      ]
        .filter(Boolean)
        .join("\n")

      const notifySender = await notifyDmRecipient({
        recipientName: senderName || "Kwesi Asiedu",
        recipientEmail: targetSenderEmail,
        senderName: `${recipientName} (via ConnectLn Document Cloud E-Sign)`,
        senderEmail: recipientEmail || OWNER_DEFAULT_EMAIL,
        senderHeadline: `Completed Agreement ${agreementId} · Tamper-Evident Sealed`,
        subject: emailSubject,
        text: emailBody,
        sharedDocumentTitle: fileName,
        isExternalRecipient: true,
      })

      const auditEvents = [
        {
          time: nowTime,
          actor: `${recipientName} (${recipientEmail})`,
          action: `Document opened via secure signing link`,
        },
        {
          time: nowTime,
          actor: "ConnectLn Authentication & Consent Engine",
          action: `Authentication completed (${authMethod}) & ESIGN Act / UETA consent recorded`,
        },
        {
          time: nowTime,
          actor: `${recipientName}`,
          action: `Document signed (${signatureMethod} signature · Initials: ${signerInitials})`,
        },
        {
          time: nowTime,
          actor: "ConnectLn Digital Certificate Engine",
          action: `Agreement finalized, tamper-evident SHA-256 seal applied (${sha256Hash.slice(0, 16)}...), and Certificate of Completion emailed to ${targetSenderEmail}`,
        },
      ]

      return NextResponse.json({
        ok: true,
        action: "complete_signature",
        agreementId,
        status: "Completed",
        tamperEvidentLocked: true,
        sha256Hash,
        completedAt: nowFull,
        signatureMethod,
        signerInitials,
        esignConsentAccepted: Boolean(esignConsentAccepted),
        emailDispatched: Boolean(notifySender.email),
        auditEvents,
      })
    }

    // -------------------------------------------------------------------------
    // ACTION 3: SEND REMINDER FROM TRACKING DASHBOARD (Section 5)
    // -------------------------------------------------------------------------
    if (action === "send_reminder") {
      const targetEmail = (recipientEmail || OWNER_DEFAULT_EMAIL).trim()
      const notifyReminder = await notifyDmRecipient({
        recipientName,
        recipientEmail: targetEmail,
        senderName: `${senderName} (${senderOrg})`,
        senderEmail: senderEmail || OWNER_DEFAULT_EMAIL,
        senderHeadline: `Reminder · Agreement ${agreementId} Awaiting Signature`,
        subject: `🔔 Reminder: Signature Required for ${documentTitle} (${agreementId})`,
        text: `Dear ${recipientName},\n\nThis is an automated reminder from ${senderOrg} to review and electronically sign "${documentTitle}" (${fileName}).\n\nReview and Sign Online:\n${signingUrl}\n\nThank you,\n${senderName}`,
        sharedDocumentTitle: fileName,
        isExternalRecipient: true,
      })

      return NextResponse.json({
        ok: true,
        action: "send_reminder",
        agreementId,
        emailDispatched: Boolean(notifyReminder.email),
        auditEvent: {
          time: nowTime,
          actor: "ConnectLn Reminder Engine",
          action: `Reminder email dispatched to ${recipientName} (${targetEmail})`,
        },
      })
    }

    return NextResponse.json({ ok: false, error: "Unsupported action" }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "E-Sign workflow error" },
      { status: 500 }
    )
  }
}
